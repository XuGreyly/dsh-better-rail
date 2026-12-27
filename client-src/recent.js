function (ctx, shared, React, ReactDOM) {
  const h = React.createElement;
  const STEP = shared.RECENT_PAGE_STEP;
  const MOUNT_ATTR = "data-dbr-recent-mount";
  const REGION_ATTR = "data-dbr-region";
  const ATTACHED_ATTR = "data-dbr-recent-attached";
  const UNIFIED_SCROLL_ATTR = "data-dbr-unified-scroll";
  const WS_ROOT_ATTR = "data-dbr-ws-root";

  function findSidebarRegion() {
    if (typeof document === "undefined") return null;
    const header = document.querySelector("[data-sidebar-workspace-header]");
    if (!header || !header.parentElement) return null;
    const wsRoot = header.parentElement;
    const scrollport = header.closest("[data-sidebar-scrollport]");
    if (!scrollport) return null;
    let regionArea = wsRoot;
    while (regionArea && regionArea.parentElement && regionArea.parentElement !== scrollport) {
      regionArea = regionArea.parentElement;
    }
    if (!regionArea || regionArea.parentElement !== scrollport) return null;
    return { regionArea, scrollport, wsRoot };
  }

  function openSession(sessionId) {
    try {
      const api = ctx.get ? ctx.get("uiWorkspace") : null;
      if (api && typeof api.openSession === "function") {
        api.openSession(sessionId);
        return true;
      }
    } catch (error) {
      console.warn("[dsh-better-rail] openSession failed", error);
    }
    return false;
  }

  /**
   * Fallback when the uiWorkspace service is unavailable: click the native
   * sidebar row. DSH 0.3 marks virtualized rows with `data-row-key`
   * (`session:<id>`); `data-session-id` was removed after 0.2.x, so both are
   * tried and a missing marker is not an error.
   */
  function clickNativeRow(sessionId) {
    const selectors = [
      `[data-row-key="session:${sessionId}"]`,
      `[data-session-id="${sessionId}"]`,
    ];
    for (const selector of selectors) {
      try {
        const node = document.querySelector(selector);
        if (node && typeof node.click === "function") {
          node.click();
          return true;
        }
      } catch {
        /* an id that breaks the selector just falls through */
      }
    }
    return false;
  }

  function RecentRow(props) {
    const row = props.row;
    const config = props.config;
    const current = props.current;
    const zh = props.zh;
    const iconName = config.recent.showIcon ? shared.projectIconName(row.workspaceId) || "message-square" : null;
    const color = config.recent.showIcon ? shared.projectColor(row.workspaceId) : "";
    const relTime = shared.formatRelativeTime(row.updatedAt, zh);
    const running = props.liveRunning === undefined ? row.running : props.liveRunning;
    const tooltip = row.workspaceTitle ? `${row.title} (${row.workspaceTitle})` : row.title;
    return h(
      "a",
      {
        className: "dbr-recent-item",
        href: "#",
        title: tooltip,
        "data-active": row.id === current ? "true" : "false",
        style: {
          color: config.recent.textColor || "var(--dsw-alias-label-primary)",
          textDecoration: "none",
        },
        onClick: (event) => {
          event.preventDefault();
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          if (!openSession(row.id)) {
            clickNativeRow(row.id);
          }
        },
      },
      iconName
        ? h(
          "span",
          { className: "dbr-recent-icon" },
          h(shared.IconGlyph, {
            name: iconName,
            size: config.recent.iconSize,
            strokeWidth: config.recent.iconStrokeWidth,
            color: color || undefined,
            opacity: config.recent.iconOpacity,
            filter: shared.iconFilter(config.recent.iconSaturation, config.recent.iconBrightness),
          }),
        )
        : null,
      h("span", { className: "dbr-recent-title" }, row.title),
      h(
        "span",
        { className: "dbr-recent-meta" },
        running ? h("span", { className: "dbr-recent-running", "aria-hidden": "true" }) : null,
        relTime ? h("span", { className: "dbr-recent-time" }, relTime) : null,
      ),
    );
  }

  function noopUsePanelInfo() {
    return null;
  }

  function LiveRecentRow(props) {
    const status = props.useSessionStatus((map) => map.get(props.row.id));
    const live = status ? status.running : undefined;
    return h(RecentRow, Object.assign({}, props, { liveRunning: live }));
  }

  function RecentSectionBody(props) {
    const rail = shared.useRailState();
    const config = rail.config;
    const rc = config.recent;
    const sessions = props.useSessions((value) => value);
    const workspaces = props.useWorkspaces((value) => value);
    const usePanelInfo = props.hasPanel ? props.usePanelInfo : noopUsePanelInfo;
    const activePanel = usePanelInfo((info) => (info ? info.activePanelId : null));
    const [cap, setCap] = React.useState(STEP);
    const [, setTick] = React.useState(0);

    React.useEffect(() => {
      const timer = window.setInterval(() => setTick((value) => value + 1), 60_000);
      return () => window.clearInterval(timer);
    }, []);

    React.useEffect(() => {
      setCap(STEP);
    }, [rc.collapsed, rc.limit]);

    const rows = React.useMemo(
      () => shared.buildRecentRows(sessions, workspaces),
      [sessions, workspaces],
    );
    const collapsed = Boolean(rc.collapsed);
    const rootRef = React.useRef(null);
    const canPortal = Boolean(ReactDOM && typeof ReactDOM.createPortal === "function");
    const [portalMount, setPortalMount] = React.useState(null);
    const [fallbackInline, setFallbackInline] = React.useState(!canPortal);
    const active = Boolean(props.wide && rc.enabled !== false);

    React.useLayoutEffect(() => {
      if (!active || !canPortal || typeof document === "undefined") {
        setPortalMount(null);
        return;
      }

      let currentMount = null;
      let currentRegion = null;
      let currentScrollport = null;
      let currentWsRoot = null;
      let fallbackTimer = null;
      let observer = null;

      const clearMarkers = () => {
        if (currentMount && currentMount.parentElement) currentMount.remove();
        if (currentRegion) currentRegion.removeAttribute(REGION_ATTR);
        if (currentScrollport) currentScrollport.removeAttribute(UNIFIED_SCROLL_ATTR);
        if (currentWsRoot) currentWsRoot.removeAttribute(ATTACHED_ATTR);
        currentMount = null;
        currentRegion = null;
        currentScrollport = null;
        currentWsRoot = null;
      };

      const attach = () => {
        const found = findSidebarRegion();
        if (!found) return false;
        const { regionArea, scrollport, wsRoot } = found;
        if (currentRegion && currentRegion !== regionArea) {
          clearMarkers();
        }
        currentRegion = regionArea;
        if (currentScrollport && currentScrollport !== scrollport) {
          currentScrollport.removeAttribute(UNIFIED_SCROLL_ATTR);
        }
        currentScrollport = scrollport;
        if (currentWsRoot && currentWsRoot !== wsRoot) {
          currentWsRoot.removeAttribute(ATTACHED_ATTR);
        }
        currentWsRoot = wsRoot;

        regionArea.setAttribute(REGION_ATTR, "1");
        scrollport.setAttribute(UNIFIED_SCROLL_ATTR, "1");
        wsRoot.setAttribute(WS_ROOT_ATTR, "1");
        wsRoot.setAttribute(ATTACHED_ATTR, "1");

        let mount = regionArea.querySelector(`:scope > [${MOUNT_ATTR}="1"]`);
        if (!mount) {
          mount = document.createElement("div");
          mount.className = "dbr-recent-mount";
          mount.setAttribute(MOUNT_ATTR, "1");
          regionArea.appendChild(mount);
        } else if (regionArea.lastElementChild !== mount) {
          regionArea.appendChild(mount);
        }
        currentMount = mount;
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        setFallbackInline(false);
        setPortalMount((prev) => (prev === mount ? prev : mount));
        return true;
      };

      const attachedNow = attach();
      if (!attachedNow) {
        fallbackTimer = window.setTimeout(() => {
          fallbackTimer = null;
          if (!attach()) setFallbackInline(true);
        }, 1200);
      }

      const view = document.defaultView;
      if (view && view.MutationObserver && document.body) {
        observer = new view.MutationObserver(() => {
          if (!currentMount || !currentMount.isConnected || !currentWsRoot || !currentWsRoot.isConnected) {
            attach();
          } else if (currentRegion && currentRegion.lastElementChild !== currentMount) {
            currentRegion.appendChild(currentMount);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
      }

      return () => {
        if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
        if (observer) observer.disconnect();
        clearMarkers();
        setPortalMount(null);
      };
    }, [active, canPortal]);

    React.useEffect(() => {
      if (!active) return;
      const element = rootRef.current;
      if (!element) return;
      shared.reportClient("recent-render", {
        rows: rows.length,
        collapsed,
        attached: Boolean(portalMount),
        rect: shared.rectOf(element),
        parent: shared.rectOf(element.parentElement),
        viewport: { width: window.innerWidth, height: window.innerHeight },
      });
    }, [rows.length, collapsed, active, portalMount]);

    if (!active) return null;
    if (canPortal && !portalMount && !fallbackInline) return null;

    const slice = shared.computeSlice(rows.length, rc.limit, cap);
    const visible = slice.shown > 0 ? rows.slice(0, slice.shown) : [];
    const current = activePanel === null || activePanel === undefined
      ? Object.values(sessions.byId || {}).find((session) => ((session.retainedBy || {}).mainView || 0) > 0)?.id
      : undefined;
    const zh = shared.isZh();

    const header = h(
      "div",
      {
        className: "dbr-recent-head",
        onContextMenu: (event) => {
          event.preventDefault();
          event.stopPropagation();
          shared.openDialog("recent", null, { x: event.clientX, y: event.clientY });
        },
      },
      h(
        "button",
        {
          type: "button",
          className: "dbr-recent-toggle",
          "aria-expanded": collapsed ? "false" : "true",
          onClick: () => shared.setRecent({ collapsed: !collapsed }),
        },
        h("span", { className: "dbr-recent-label" }, shared.t("recent.title")),
        h(
          "span",
          { className: "dbr-recent-chevron", "aria-hidden": "true" },
          h(shared.IconGlyph, { name: "chevron-right", size: 12, strokeWidth: 2.25 }),
        ),
      ),
      h(
        "button",
        {
          type: "button",
          className: "dbr-recent-gear",
          title: shared.t("recent.settings"),
          "aria-label": shared.t("recent.settings"),
          onClick: (event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            shared.toggleDialog("recent", null, { x: rect.right, y: rect.top - 6 });
          },
        },
        h(shared.IconGlyph, { name: "settings", size: 13, strokeWidth: 2 }),
      ),
    );

    const children = [header];
    if (!collapsed) {
      const hasStatusHook = typeof props.useSessionStatus === "function";
      const list = visible.length === 0
        ? h("div", { className: "dbr-recent-empty" }, shared.t("recent.empty"))
        : visible.map((row) => (hasStatusHook
          ? h(LiveRecentRow, {
            key: row.id,
            row,
            config,
            current,
            zh,
            useSessionStatus: props.useSessionStatus,
          })
          : h(RecentRow, {
            key: row.id,
            row,
            config,
            current,
            zh,
          })));
      const more = slice.hasMore
        ? h(
          "button",
          {
            type: "button",
            className: "dbr-recent-more",
            onClick: () => setCap(Math.min(rc.limit, cap + STEP)),
          },
          shared.t("recent.showMore", { n: slice.nextStep }),
        )
        : null;
      children.push(h("div", { className: "dbr-recent-list" }, list, more));
    }

    const sectionNode = h(
      "div",
      {
        ref: rootRef,
        className: "dbr-recent",
        "data-dbr-collapsed": collapsed ? "true" : "false",
        "data-dbr-attached": portalMount ? "true" : "false",
        "data-dbr-rail": "1",
        "data-better-rail": "recent",
        "data-rows": String(rows.length),
        "data-visible-rows": String(visible.length),
      },
      children,
    );

    if (canPortal && portalMount && portalMount.isConnected) {
      return ReactDOM.createPortal(sectionNode, portalMount);
    }
    return sectionNode;
  }

  function RecentSection(props) {
    if (typeof props.useSessions !== "function" || typeof props.useWorkspaces !== "function") {
      return null;
    }
    const hasPanel = typeof props.usePanelInfo === "function";
    return h(RecentSectionBody, Object.assign({}, props, {
      key: hasPanel ? "panel" : "no-panel",
      hasPanel,
    }));
  }

  function registerRecent() {
    return ctx.slots.inject("sidebar.footer.action", () => ctx.slots.register({
      name: "sidebar.footer.action",
      id: "dsh-better-rail.recent",
      order: 200,
      locale: shared.NS,
    }, RecentSection));
  }

  function MenuPaletteIcon() {
    return h(shared.IconGlyph, { name: "palette", size: 15, strokeWidth: 1.85 });
  }

  function registerMenuIcon() {
    return ctx.slots.inject("contextMenu.icon", () => ctx.slots.register({
      name: "contextMenu.icon",
      key: "dsh-better-rail.palette",
    }, MenuPaletteIcon));
  }

  function menuActionFor(target) {
    return [{
      id: "dsh-better-rail.project-appearance",
      label: shared.t("menu.projectAppearance"),
      icon: { key: "dsh-better-rail.palette" },
      run: () => shared.openDialog("project", target.workspaceId),
    }];
  }

  function registerMenus() {
    const contribution = {
      id: "dsh-better-rail.project-appearance",
      target: "workspace",
      order: 250,
      resolve: (target) => menuActionFor(target),
    };
    let activeDispose = null;
    let closed = false;
    const withdraw = () => {
      if (typeof activeDispose === "function") {
        const fn = activeDispose;
        activeDispose = null;
        try {
          fn();
        } catch {
          /* already withdrawn */
        }
      }
    };
    const attach = (menus) => {
      if (closed || !menus || typeof menus.register !== "function") return;
      withdraw();
      try {
        const off = menus.register(contribution);
        activeDispose = typeof off === "function" ? off : null;
      } catch (error) {
        console.warn("[dsh-better-rail] workspace menu registration failed", error);
      }
    };
    let fork = null;
    if (typeof ctx.inject === "function") {
      try {
        fork = ctx.inject(["contextMenus"], (scope) => {
          attach(scope.contextMenus || (scope.get && scope.get("contextMenus")));
          if (typeof scope.on === "function") {
            scope.on("dispose", withdraw);
          }
        });
      } catch (error) {
        console.warn("[dsh-better-rail] contextMenus injection failed", error);
      }
    } else {
      attach(ctx.get ? ctx.get("contextMenus") : null);
    }
    return function cleanupMenus() {
      closed = true;
      withdraw();
      if (fork && typeof fork.dispose === "function") {
        try {
          fork.dispose();
        } catch {
          /* already disposed */
        }
        fork = null;
      }
    };
  }

  const cleanups = [];
  try {
    const dispose = registerRecent();
    if (typeof dispose === "function") cleanups.push(dispose);
  } catch (error) {
    console.warn("[dsh-better-rail] recent section registration failed", error);
  }
  try {
    const disposeIcon = registerMenuIcon();
    if (typeof disposeIcon === "function") cleanups.push(disposeIcon);
  } catch (error) {
    console.warn("[dsh-better-rail] workspace menu icon registration failed", error);
  }
  try {
    cleanups.push(registerMenus());
  } catch (error) {
    console.warn("[dsh-better-rail] workspace menu setup failed", error);
  }

  return function cleanupRecent() {
    for (const dispose of cleanups) {
      try {
        dispose();
      } catch (error) {
        console.warn("[dsh-better-rail] cleanup failed", error);
      }
    }
    cleanups.length = 0;
  };
}
