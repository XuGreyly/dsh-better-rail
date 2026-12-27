# dsh-better-rail

**A collapsible Recent section and full Lucide project icons for the DeepSeek Harness sidebar.**

Ported from [`agy-better-rail`](https://github.com/XuGreyly/agy-better-rail) (Antigravity sidecar + CDP injection) to a native DSH bundle: the Host serves the offline Lucide catalog and persists configuration; the Client registers real slots instead of injecting DOM.

## Features

- **Collapsible Workspaces & attached Recent section** — makes the native `工作区` / `Workspaces` header collapsible (persisted across reloads, while automatically showing search results when inline search expands) and mounts the `最近` / `Recent` section directly underneath Workspaces inside the sidebar scrollport as one unified vertical list. Collapsed and expanded states follow the native section rhythm; a gear on the header (or a right-click on it) opens the settings dialog.
  - Cross-workspace conversations sorted by last activity, with a running dot and relative time; a click opens the session without reloading the page.
  - Configurable maximum (1–100, default 50). Above 20 rows the list starts at 20 and reveals 20 more per click; collapsing or changing the limit resets the page.
  - Optionally shows each conversation's project icon.
- **Project icons** — the complete offline Lucide catalog (2,275 icons) with Chinese / English / alias / multi-word search (for example `火箭`, `数据库`, `文件夹 代码`, `terminal`).
  - Per-workspace icon and color (10 presets, theme default, native color picker, `#HEX` input).
  - Global icon size (10–24 px) and stroke width (0.75–3).
  - "Unify default project icons" makes workspaces without their own icon use the default `folder` glyph.
- **Where icons appear**
  - Sidebar workspace rows: a configured icon replaces the row's folder glyph. This works with the shipped workspace browser and with `dsh-better-workspace` rows; only workspaces you explicitly configure are overridden there.
  - The Recent list rows (with **Show conversation icons** on). Session rows inside the Workspaces tree stay plain.
- **Settings** — a full page in **Settings → Better rail** (with its own navigation icon) and the floating dialog opened from the Recent header or a workspace's *Icon & appearance…* context-menu entry.

Everything is local. The plugin reads workspace ids/titles and session metadata already present in the Web client; it never uploads anything and never writes to another plugin's configuration.

## Install

```sh
dsh plugin --profile <profile> add <this directory>
```

Or in the app: **Plugins → Add plugin**, pick this directory, enable **Better rail**, and refresh once after the first install. A Desktop-managed profile installs through the in-app Plugin Manager.

The Host half stores configuration in `~/.dsh/dsh-better-rail/config.json` (or `$DSH_HOME/dsh-better-rail/config.json`) using atomic writes.

## Usage

- **Recent section**: click the `最近` / `Recent` title to fold; hover the title for the gear to configure it, or right-click the title.
- **Project icons**: **Settings → Better rail → Project icons**, choose a workspace, then pick an icon, a color, and optionally the global size/stroke. Alternatively right-click a workspace and choose **图标与外观…** / **Icon & appearance…**.
- **Reset one workspace**: the **还原** / **Reset** button clears its icon and color.
- **Hide the section**: **Recent** tab → **Enable the Recent section** off.

## Configuration

```jsonc
{
  "version": 1,
  "projects": {
    "<workspaceId>": { "icon": "rocket", "color": "#3b82f6" }
  },
  "projectIcon": {
    "enabled": true,
    "size": 16,
    "strokeWidth": 2.25,
    "replaceDefaultIcon": true,
    "defaultIcon": "folder"
  },
  "workspaces": {
    "collapsed": false
  },
  "recent": {
    "enabled": true,
    "collapsed": false,
    "limit": 50,
    "showIcon": false,
    "iconOpacity": 0.6,
    "iconSaturation": 1,
    "iconBrightness": 1,
    "iconSize": 10,
    "iconStrokeWidth": 2.75,
    "textColor": null
  }
}
```

The local HTTP API is served under `/api/dsh-better-rail` (`/state`, `/health`, `/config`, `/icons/search`, `/icons/get`, `/client/report`). Mutating requests require the loopback + same-origin trust header; the plugin registers them as disposal-scoped `webServer` routes. `/health` includes the latest client diagnostic event (render/heartbeat/error reports), which is useful when verifying an installation without browser control.

## Compatibility and limits

- Requires DSH `>= 0.2.2-rc.1 <0.5.0-0` (tested on 0.3.0-rc.5 and 0.4.0-rc.1) and uses the `sidebar.footer.action`, `settings.section`, `settings.section.icon`, `shell.overlay`, and workspace context-menu extension points.
- Settings open in two shared layouts: **Settings → 侧栏增强** and a **modeless floating panel** from the Recent gear (or `图标与外观…` in a workspace's context menu). The floating panel has no full-window backdrop, so the OS window title bar and minimize/maximize/close buttons keep working and you can interact with the sidebar live. By default it opens at a fixed docked spot beside the right edge of the sidebar (top ~18% of viewport height, height ~62%). Drag its title bar to move it or drag **any edge (top, bottom, left, right)** or corner to resize it; the last position and size are saved in `localStorage` and reused on every open until you move it again. Switching tabs never moves or resizes it. Double-click the title bar or click `复位` to restore the default docked position; `Esc`, `×`, or clicking the gear again closes it.
- Workspace-row icons can be switched off globally with `projectIcon.enabled`. They are a DOM decoration because DSH exposes no workspace icon slot; on native rows the icon is mounted as a sibling of the folder cell so theme plugins that hide the folder cell (`dsh-claude-style`) do not hide it too. `dsh-better-workspace`'s `span.bw-row-icon` is supported as well.
- Recent conversation titles default to `recent.textColor: null` (follow the theme) and can be overridden with any preset or hex color; the color is set inline so theme link rules cannot recolor them.
- The Recent section is built from the client's session and workspace snapshots. Archived sessions, blank sessions, and subagent children are excluded. A session that belongs to no workspace still appears, without a project icon.
- The section renders only in the expanded sidebar (wide mode), matching its footer seat.

## Development

```sh
node scripts/build-client.mjs   # client-src → client.js
node --check client.js
node tests/host.test.mjs        # Host tests in this sandbox; `npm test` uses node --test
```

`client-src/` holds the browser sources (`shared.js`, `workspace-icons.js`, `workspace-collapse.js`, `recent.js`, `settings.js`, `styles.js`, `dict.json`); `client.js` is generated and must not be edited by hand.

## License

MIT. The bundled [Lucide](https://lucide.dev/) icon geometry is licensed under the ISC License.
