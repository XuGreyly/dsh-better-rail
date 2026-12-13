/**
 * Collapsible Workspaces section controller.
 *
 * Decorates DSH's native `[data-sidebar-workspace-header]` with a React-safe
 * toggle attribute (`data-dbr-ws-toggle` + CSS `::after` chevron) and toggles
 * `data-dbr-ws-collapsed` on the WorkspaceBrowser root. No foreign DOM children
 * are inserted inside React-managed nodes, and expanding inline search keeps
 * the list area visible so search results always show.
 */
function (ctx, shared, React, ReactDOM) {
  void ctx;
  void React;
  void ReactDOM;

  const ROOT_ATTR = "data-dbr-ws-root";
  const HEADER_ATTR = "data-dbr-ws-header";
  const TOGGLE_ATTR = "data-dbr-ws-toggle";
  const COLLAPSED_ATTR = "data-dbr-ws-collapsed";

  function toggleWorkspaces() {
    const rail = shared.getState();
    const collapsed = Boolean(rail.config && rail.config.workspaces && rail.config.workspaces.collapsed);
    shared.setWorkspaces({ collapsed: !collapsed });
  }

  function install() {
    const view = document.defaultView;
    if (!document.body || !view || !view.MutationObserver) return function noop() {};

    let closed = false;
    let scheduled = false;
    let observer = null;
    let observedRoot = null;
    let boundHeader = null;
    let boundLabel = null;

    function onHeaderClick(event) {
      if (!boundHeader) return;
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      if (boundHeader.querySelector('[class*="searchExpanded"]')) return;
      if (target.closest("button, input, a, [role='menu']")) return;
      const hit = target === boundHeader || Boolean(target.closest(`[${TOGGLE_ATTR}="1"]`));
      if (!hit) return;
      event.preventDefault();
      toggleWorkspaces();
    }

    function onLabelKeyDown(event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (boundHeader && boundHeader.querySelector('[class*="searchExpanded"]')) return;
      event.preventDefault();
      event.stopPropagation();
      toggleWorkspaces();
    }

    function detachHeader() {
      if (boundHeader) {
        boundHeader.removeEventListener("click", onHeaderClick);
        boundHeader.removeAttribute(HEADER_ATTR);
        boundHeader.removeAttribute(COLLAPSED_ATTR);
        const root = boundHeader.parentElement;
        if (root) {
          root.removeAttribute(ROOT_ATTR);
          root.removeAttribute(COLLAPSED_ATTR);
        }
        boundHeader = null;
      }
      if (boundLabel) {
        boundLabel.removeEventListener("keydown", onLabelKeyDown);
        boundLabel.removeAttribute(TOGGLE_ATTR);
        boundLabel.removeAttribute(COLLAPSED_ATTR);
        boundLabel.removeAttribute("role");
        boundLabel.removeAttribute("tabindex");
        boundLabel.removeAttribute("aria-expanded");
        boundLabel.removeAttribute("title");
        boundLabel = null;
      }
    }

    function sync() {
      if (closed) return;
      const header = document.querySelector("[data-sidebar-workspace-header]");
      if (!header || !header.parentElement) {
        detachHeader();
        return;
      }
      const wsRoot = header.parentElement;
      const label = header.querySelector('span[class*="sectionLabel"]');
      const rail = shared.getState();
      const collapsed = Boolean(rail.config && rail.config.workspaces && rail.config.workspaces.collapsed);
      const collapsedStr = collapsed ? "true" : "false";

      if (boundHeader !== header) {
        detachHeader();
        boundHeader = header;
        boundHeader.addEventListener("click", onHeaderClick);
      }

      if (wsRoot.getAttribute(ROOT_ATTR) !== "1") wsRoot.setAttribute(ROOT_ATTR, "1");
      if (wsRoot.getAttribute(COLLAPSED_ATTR) !== collapsedStr) wsRoot.setAttribute(COLLAPSED_ATTR, collapsedStr);
      if (header.getAttribute(HEADER_ATTR) !== "1") header.setAttribute(HEADER_ATTR, "1");
      if (header.getAttribute(COLLAPSED_ATTR) !== collapsedStr) header.setAttribute(COLLAPSED_ATTR, collapsedStr);

      if (boundLabel !== label) {
        if (boundLabel) {
          boundLabel.removeEventListener("keydown", onLabelKeyDown);
          boundLabel.removeAttribute(TOGGLE_ATTR);
          boundLabel.removeAttribute(COLLAPSED_ATTR);
          boundLabel.removeAttribute("role");
          boundLabel.removeAttribute("tabindex");
          boundLabel.removeAttribute("aria-expanded");
          boundLabel.removeAttribute("title");
        }
        boundLabel = label || null;
        if (boundLabel) boundLabel.addEventListener("keydown", onLabelKeyDown);
      }

      if (boundLabel) {
        const hint = collapsed ? shared.t("workspaces.expand") : shared.t("workspaces.collapse");
        if (boundLabel.getAttribute(TOGGLE_ATTR) !== "1") boundLabel.setAttribute(TOGGLE_ATTR, "1");
        if (boundLabel.getAttribute(COLLAPSED_ATTR) !== collapsedStr) {
          boundLabel.setAttribute(COLLAPSED_ATTR, collapsedStr);
        }
        if (boundLabel.getAttribute("role") !== "button") boundLabel.setAttribute("role", "button");
        if (boundLabel.getAttribute("tabindex") !== "0") boundLabel.setAttribute("tabindex", "0");
        if (boundLabel.getAttribute("aria-expanded") !== (collapsed ? "false" : "true")) {
          boundLabel.setAttribute("aria-expanded", collapsed ? "false" : "true");
        }
        if (boundLabel.getAttribute("title") !== hint) boundLabel.setAttribute("title", hint);
      }
    }

    const schedule = () => {
      if (closed || scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        if (!closed) sync();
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
      });
      schedule();
    }

    const unsubscribe = shared.subscribe(() => schedule());
    observe();
    const retry = window.setInterval(() => {
      if (closed) return;
      const target = document.querySelector("[data-sidebar-scrollport]") || document.body;
      if (target !== observedRoot) observe();
      else sync();
    }, 1500);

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
      detachHeader();
      for (const el of document.querySelectorAll(`[${ROOT_ATTR}]`)) {
        el.removeAttribute(ROOT_ATTR);
        el.removeAttribute(COLLAPSED_ATTR);
      }
    };
  }

  let stop = null;
  try {
    stop = install();
  } catch (error) {
    console.warn("[dsh-better-rail] workspace collapse setup failed", error);
  }

  return function cleanupWorkspaceCollapse() {
    if (typeof stop === "function") {
      const fn = stop;
      stop = null;
      try {
        fn();
      } catch (error) {
        console.warn("[dsh-better-rail] workspace collapse cleanup failed", error);
      }
    }
  };
}
