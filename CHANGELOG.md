# Changelog

## 0.3.1 — 2026-12-27

DSH 0.4 compatibility.

- **Widened `engines.dsh`.** The range is now `>=0.2.2-rc.1 <0.5.0-0` (it was `>=0.2.2-rc.1 <0.4.0-0`, which made DSH `0.4.0-rc.1` refuse the plugin with `incompatible-version`).
- **Verified against DSH 0.4.0-rc.1.** The upgrade guides list no breaking change for the surfaces this plugin uses, and the packaged client still carries the sidebar markers (`data-sidebar-scrollport`, `data-sidebar-workspace-header`, `data-sidebar-list-area`, `data-row-key="workspace:…"` / `"session:…"`, the folder cell inside workspace rows), the slots (`sidebar.footer.action`, `settings.section`, `settings.section.icon`, `shell.overlay`, `contextMenu.icon`), the standard hooks (`useSessions`, `useWorkspaces`, `useSessionStatus`, `usePanelInfo`), the theme tokens and `webServer.register`. `WorkspaceView.sessionIds` and `archivedSessionIds` still exist, so the Recent list and workspace icons keep working unchanged.

## 0.3.0 — 2026-12-27

Settings UI redesign and a modeless, draggable floating settings panel.

- **Fixed: window could not be moved while settings were open.** The floating settings dialog used a full-window transparent backdrop (`inset: 0`) that covered the Windows caption strip and swallowed its drag and click events. The panel is now non-modal (no backdrop at all) and sits below the caption height (`--dsh-windows-titlebar-height`), and carries `-webkit-app-region: no-drag`, so the DSH window, its minimize/maximize/close buttons, and the sidebar remain fully interactive while settings are open.
- **Fixed dock placement, remembered position & 8-direction resize.** The floating panel opens at a fixed dock beside the right edge of the sidebar (top ~18% of viewport height, height ~62%, width 480px, never below the OS caption strip), independent of where it was clicked. Dragging the title bar or resizing saves the position and size (in `localStorage`), and every reopen — and every switch between `项目图标` and `最近栏` — keeps them fixed. Resize by dragging **any edge (top, bottom, left, right) or corner**, or double-click the bottom-right corner to reset the size. Double-click the title bar or click 「复位」 to restore the default dock; a compact top segmented switch replaces the left navigation rail. Clicking the Recent gear again, pressing `Esc`, or clicking `×` closes it.
- **Pinned live preview.** The Recent preview card stays pinned at the top of the pane while you adjust sliders, and uses a realistic sample title colored by `recent.textColor`.
- **Grouped icon appearance.** Tone presets, saturation/brightness/opacity, and size/stroke sliders are grouped cleanly; double-click any slider, value, or limit field to restore its default.
- **Workspace icon switch.** New `projectIcon.enabled` (default true) with a Project icons switch; off restores native workspace rows while keeping your saved icons and colors.
- **Recent text color.** New `recent.textColor` (hex, default null = follow the theme) with preset swatches, a native picker, and a hex field. Applied inline on Recent rows so theme link-color rules (`dsh-claude-style` styles `a`) no longer override it.

## 0.2.1 — 2026-12-27

Workspace-row icons now stay visible alongside theme plugins that hide the host's native folder cell.

- **Theme compatibility.** `dsh-claude-style` sets `display:none` on the sidebar tree's native folder cell, which also hid the Lucide icon mounted inside it. On native DSH rows the icon is now mounted beside that cell (as its previous sibling) and the cell itself is hidden by our own stylesheet, so it no longer depends on the host's visibility rules. `dsh-better-workspace` rows keep their in-cell behavior.

## 0.2.0 — 2026-12-13

DSH 0.3 compatibility plus the icon-appearance work from `agy-better-rail`.

- **DSH 0.3 support.** `engines.dsh` is now `>=0.2.2-rc.1 <0.4.0-0` (it was `>=0.2.2-rc.1 <0.3.0-0`, which refused DSH `0.3.0-rc.1` with `incompatible-version`). Every extension point the plugin uses still exists in 0.3.0-rc.1.
- **Icon tone controls.** New `recent.iconSaturation` (0–2, default 1) and `recent.iconBrightness` (0.2–2, default 1), applied as one `filter: saturate() brightness()` on the Recent-row icons.
- **Settings UI.** Live preview card (single row plus a multi-color swatch strip), four tone presets (Default / Soft / Mono / Vivid), double-click any slider or value to restore that item's default, and a Reset button for the whole appearance group.
- **Icons.** `rocket` and `terminal` join the always-loaded core set, matching `agy-better-rail`.
- **Fix.** The native-row click fallback used `data-session-id`, which no longer exists in the 0.3.0 client. It now tries `data-row-key="session:<id>"` first and only then the old attribute.

## 0.1.0 — 2026-12-13

First release: a port of `agy-better-rail` from an Antigravity sidecar with CDP injection to a native DSH bundle.

- Collapsible Workspaces header with the Recent section mounted below it in one scrollport.
- Cross-workspace recent conversations, running dot, relative time, click-to-open without a reload, and 1–100 rows with 20-row paging.
- Offline Lucide catalog (2,275 icons) with Chinese, English, alias, and multi-word search; per-workspace icon and color.
- Host HTTP API with loopback + same-origin trust checks, atomic JSON persistence, and client diagnostics exposed on `/health`.
