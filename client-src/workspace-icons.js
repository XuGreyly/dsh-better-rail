/**
 * Workspace-row icon decoration. The sidebar's workspace rows have no icon
 * slot, so a configured Lucide icon replaces the row glyph in place:
 * - native WorkspaceBrowser rows expose the folder cell as
 *   `span[class*="slot"][class*="folder"]`;
 * - dsh-better-workspace rows expose `span.bw-row-icon`.
 * Only rows whose host matches are touched; the host's own children are
 * hidden with CSS and restored when the icon is cleared.
 */
function (ctx, shared, React) {
  void ctx;
  void React;

  const HOST_ATTR = "data-dbr-folder-host";
  const COLOR_ATTR = "data-dbr-color-host";
  const SIG_ATTR = "data-dbr-icon-sig";
  const ICON_CLASS = "dbr-workspace-icon";
  const TEXT_ATTR = "data-dbr-icon-text";

  function hostOf(row) {
    if (!row || !row.querySelector) return null;
    const native = row.querySelector('span[class*="slot"][class*="folder"]');
    if (native) return { node: native, foreign: false };
    const better = row.querySelector("span.bw-row-icon");
    if (better) return { node: better, foreign: true };
    return null;
  }

  function iconFor(workspaceId, config, foreign) {
    const entry = config.projects ? config.projects[workspaceId] : null;
    const color = entry && entry.color ? entry.color : "";
    let name = entry && entry.icon ? entry.icon : null;
    if (!name && !foreign && config.projectIcon && config.projectIcon.replaceDefaultIcon !== false) {
      name = config.projectIcon.defaultIcon || "folder";
    }
    if (!name && !color) return null;
    if (!name && foreign) return null;
    return { name, color };
  }

  function clearHost(host) {
    host.removeAttribute(HOST_ATTR);
    host.removeAttribute(COLOR_ATTR);
    host.removeAttribute(SIG_ATTR);
    host.removeAttribute(TEXT_ATTR);
    host.style.removeProperty("color");
    const existing = host.querySelector(":scope > ." + ICON_CLASS);
    if (existing) existing.remove();
  }

  /** Remove icons we mounted directly in the row (native rows, any theme). */
  function clearRowIcons(row) {
    if (!row || !row.querySelectorAll) return;
    for (const node of row.querySelectorAll(`:scope > .${ICON_CLASS}`)) node.remove();
  }

  function clearPainted(row, host) {
    if (host) clearHost(host);
    clearRowIcons(row);
  }

  /**
   * Mount the icon for a native DSH row as a sibling of the folder cell.
   *
   * Theme plugins restyle the host sidebar and may hide that cell entirely
   * (dsh-claude-style sets `display:none` on the row-folder part). An icon
   * placed inside the cell disappears with it, so native rows carry the icon
   * as the cell's previous sibling instead, and our stylesheet hides the
   * native cell through HOST_ATTR="sibling".
   */
  function nativeIconNode(row) {
    return row.querySelector(`:scope > .${ICON_CLASS}`);
  }

  function mountNativeIcon(row, host) {
    let node = nativeIconNode(row);
    if (!node) {
      node = document.createElement("span");
      node.className = ICON_CLASS;
      if (host.parentElement) host.parentElement.insertBefore(node, host);
      else row.appendChild(node);
    }
    return node;
  }

  function paintHost(row, config) {
    const workspaceId = (row.getAttribute("data-row-key") || "").slice("workspace:".length);
    if (!workspaceId) return;
    const found = hostOf(row);
    if (!found) return;
    const host = found.node;
    const icon = iconFor(workspaceId, config, found.foreign);
    if (!icon) {
      if (
        host.hasAttribute(HOST_ATTR)
        || host.hasAttribute(COLOR_ATTR)
        || host.hasAttribute(SIG_ATTR)
        || nativeIconNode(row)
      ) {
        clearPainted(row, host);
      }
      return;
    }
    const signature = icon.name
      ? `${icon.name}|${icon.color}|${config.projectIcon.size}|${config.projectIcon.strokeWidth}`
      : `color-only|${icon.color}`;

    if (!icon.name && icon.color) {
      // Keep the native glyph visible and tint its color only.
      if (host.getAttribute(SIG_ATTR) === signature && host.hasAttribute(COLOR_ATTR)) return;
      host.removeAttribute(HOST_ATTR);
      clearRowIcons(row);
      const existingIcon = host.querySelector(":scope > ." + ICON_CLASS);
      if (existingIcon) existingIcon.remove();
      host.setAttribute(COLOR_ATTR, "1");
      host.setAttribute(SIG_ATTR, signature);
      host.setAttribute(TEXT_ATTR, `|${icon.color}`);
      host.style.color = icon.color;
      return;
    }

    let node;
    if (found.foreign) {
      node = host.querySelector(":scope > ." + ICON_CLASS);
      if (node && node.getAttribute(SIG_ATTR) === signature) return;
    } else {
      node = nativeIconNode(row);
      if (node && node.getAttribute(SIG_ATTR) === signature) {
        host.removeAttribute(COLOR_ATTR);
        host.style.removeProperty("color");
        host.setAttribute(HOST_ATTR, "sibling");
        return;
      }
    }

    const body = shared.iconBody(icon.name);
    if (!body) {
      shared.ensureBodies([icon.name]);
      return;
    }
    const svg = shared.createSvgElement(
      body,
      config.projectIcon.size,
      config.projectIcon.strokeWidth,
      icon.color,
    );
    if (!svg) return;

    // Drop any stale copy from a previous mode or icon before reusing the node.
    for (const stale of row.querySelectorAll(`.${ICON_CLASS}`)) {
      if (stale !== node) stale.remove();
    }
    host.removeAttribute(COLOR_ATTR);
    host.style.removeProperty("color");
    if (found.foreign) {
      host.setAttribute(HOST_ATTR, "1");
      if (!node) {
        node = document.createElement("span");
        node.className = ICON_CLASS;
        host.appendChild(node);
      }
    } else {
      host.setAttribute(HOST_ATTR, "sibling");
      node = mountNativeIcon(row, host);
    }
    node.setAttribute(SIG_ATTR, signature);
    node.setAttribute(TEXT_ATTR, `${icon.name}|${icon.color}`);
    node.replaceChildren(svg);
  }

  function paintAll() {
    const rail = shared.getState();
    if (!rail.loaded) return;
    if (!rail.config.projectIcon || rail.config.projectIcon.enabled === false) {
      clearAll();
      return;
    }
    const rows = document.querySelectorAll('[role="treeitem"][data-row-key^="workspace:"]');
    for (const row of rows) {
      try {
        paintHost(row, rail.config);
      } catch (error) {
        console.warn("[dsh-better-rail] workspace icon paint failed", error);
      }
    }
  }

  function clearAll() {
    for (const node of document.querySelectorAll(`.${ICON_CLASS}`)) node.remove();
    for (const host of document.querySelectorAll(`[${HOST_ATTR}], [${COLOR_ATTR}]`)) clearHost(host);
  }

  function install() {
    const view = document.defaultView;
    if (!document.body || !view || !view.MutationObserver) return function noop() {};
    let scheduled = false;
    let closed = false;
    let observer = null;
    let observedRoot = null;

    const schedule = () => {
      if (closed || scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        if (!closed) paintAll();
      });
    };

    function observe() {
      const root = document.querySelector("[data-sidebar-scrollport]") || document.body;
      if (observer && root === observedRoot) return;
      if (observer) observer.disconnect();
      observedRoot = root;
      observer = new view.MutationObserver(() => schedule());
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "data-row-key"],
      });
      schedule();
    }

    const onStore = () => schedule();
    const unsubscribe = shared.subscribe(onStore);
    observe();
    const retry = window.setInterval(() => {
      if (closed) return;
      const target = document.querySelector("[data-sidebar-scrollport]") || document.body;
      if (target !== observedRoot) observe();
    }, 2000);

    return function uninstall() {
      closed = true;
      window.clearInterval(retry);
      if (observer) observer.disconnect();
      observer = null;
      try {
        unsubscribe();
      } catch {
        /* already gone */
      }
      clearAll();
    };
  }

  let stop = null;
  try {
    stop = install();
  } catch (error) {
    console.warn("[dsh-better-rail] workspace icon decoration failed", error);
  }

  return function cleanupWorkspaceIcons() {
    if (typeof stop === "function") {
      const fn = stop;
      stop = null;
      try {
        fn();
      } catch (error) {
        console.warn("[dsh-better-rail] workspace icon cleanup failed", error);
      }
    }
  };
}
