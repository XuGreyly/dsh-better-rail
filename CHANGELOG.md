# Changelog

## 0.2.2 — 2026-12-27

- **Workspace icon switch.** New `projectIcon.enabled` (default true) turns the workspace-row Lucide icons on or off from the Project icons tab; off restores the host's native workspace rows (the theme still decides how those look).
- **Recent text color.** New `recent.textColor` (hex, default null = follow the theme) with preset swatches, a native picker, and a hex field in the Recent settings. The color is applied as an inline style on each Recent row, so a theme's global anchor color (`dsh-claude-style` restyles `a`) no longer overrides it.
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
