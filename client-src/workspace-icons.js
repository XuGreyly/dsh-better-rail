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

  function paintHost(row, config) {
    const workspaceId = (row.getAttribute("data-row-key") || "").slice("workspace:".length);
    if (!workspaceId) return;
    const found = hostOf(row);
    if (!found) return;
    const host = found.node;
    const icon = iconFor(workspaceId, config, found.foreign);
    if (!icon) {
      if (host.hasAttribute(HOST_ATTR) || host.hasAttribute(COLOR_ATTR)) clearHost(host);
      return;
    }
    if (!icon.name && icon.color) {
      // Keep the native glyph visible and tint its color only.
      const signature = `color-only|${icon.color}`;
      if (host.getAttribute(SIG_ATTR) === signature && host.hasAttribute(COLOR_ATTR)) return;
      host.removeAttribute(HOST_ATTR);
      const existingIcon = host.querySelector(":scope > ." + ICON_CLASS);
      if (existingIcon) existingIcon.remove();
      host.setAttribute(COLOR_ATTR, "1");
      host.setAttribute(SIG_ATTR, signature);
      host.setAttribute(TEXT_ATTR, `|${icon.color}`);
      host.style.color = icon.color;
      return;
    }
    const size = config.projectIcon.size;
    const strokeWidth = config.projectIcon.strokeWidth;
    const signature = `${icon.name}|${icon.color}|${size}|${strokeWidth}`;
    const existing = host.querySelector(":scope > ." + ICON_CLASS);
    if (existing && host.getAttribute(SIG_ATTR) === signature) return;
    const body = shared.iconBody(icon.name);
    if (!body) {
      shared.ensureBodies([icon.name]);
      return;
    }
    host.removeAttribute(COLOR_ATTR);
    host.style.removeProperty("color");
    const svg = shared.createSvgElement(body, size, strokeWidth, icon.color);
    if (!svg) return;
    host.setAttribute(HOST_ATTR, "1");
    host.setAttribute(SIG_ATTR, signature);
    host.setAttribute(TEXT_ATTR, `${icon.name}|${icon.color}`);
    let node = existing;
    if (!node) {
      node = document.createElement("span");
      node.className = ICON_CLASS;
      host.appendChild(node);
    }
    node.replaceChildren(svg);
  }

  function paintAll() {
    const rail = shared.getState();
    if (!rail.loaded) return;
    const rows = document.querySelectorAll('[role="treeitem"][data-row-key^="workspace:"]');
    for (const row of rows) {
      try {
        paintHost(row, rail.config);
      } catch (error) {
        console.warn("[dsh-better-rail] workspace icon paint failed", error);
      }
    }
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
      const hosts = document.querySelectorAll(`[${HOST_ATTR}], [${COLOR_ATTR}]`);
      for (const host of hosts) clearHost(host);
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
