# HANDOFF — dsh-better-rail 移植交接

> 交接对象：接手这个移植的 agent（例如 agy / Gemini）。
> 目标：把 `D:\ai_hub\AGY-Plugins\plugins\agy-better-rail` 的能力移植成 DSH 插件，
> 并在**不碰用户正在使用的 desktop 实例**的前提下完成验证。
> 本文件写于 2026-12-13 01:45（Asia/Shanghai）。

---

## 0. 先读这一段：事故复盘与硬性约束

### 已发生的事故

- 2026-12-12 17:32:30Z（本地 01:32）`plugin_manager install_bundle` 把本插件装进了用户的
  `desktop` profile，`application: applied`。
- 01:33:22 本地，插件客户端写出 `recent.collapsed: true`，说明界面已经渲染并处理了点击。
- 01:35:14 本地，DSH **Host 进程异常退出**（`shell pid 3040`）。崩溃日志：
  `C:\Users\XuGreyly\AppData\Roaming\@deepseek-ai\dsh-desktop\logs\crash-2026-12-12T17-35-14-894Z-host.log`
  - `source: host`，`phase: running`，`dsh desktop host exited with 4294930435`（`0xFFFF7003`）
  - `--- renderer console (error level) ---` 为 **空**
  - 同一时间点，前一个 agent 正在通过 `127.0.0.1:9230` 的
    `dsh-experimental-inspector`（Host 进程的 CDP target）探测 Electron 内部对象
    （`process._linkedBinding(...)`）。崩溃时间与该探测重合，**最可能的直接触发因素是这次
    Host Inspector 探测**；但没有 100% 证据，不能完全排除插件 Host 代码。
- 事故后应用以新端口（58186）重启；`dsh-better-rail` 已用 `plugin_manager remove_bundle`
  从 profile 移除。当前 profile 里没有它的 bundle 行，也没有 `cordis.patch.yml` 行。
- `~/.dsh/dsh-better-rail/config.json` 仍在（用户数据，未删）。

### 硬性约束（不要违反）

1. **禁止在用户的 `desktop` profile / 正在使用的 DSH 窗口上安装、刷新或探测。**
   只能在临时 profile 或临时实例里验证；重新装回 desktop 之前必须得到用户明确同意。
2. **禁止使用 `dsh-experimental-inspector` / CDP 去探测 Host 的 Electron 内部对象**，
   尤其不要调用 `process._linkedBinding`。事故很可能由此触发。
3. 不要把本插件与用户的 `dsh-workspace-icons`、`dsh-better-workspace`、`dsh-better-workspace`
   的配置互相改写；不要写 profile 的 `cordis.patch.yml` 来“修”插件。安装/移除只走
   `plugin_manager`。
4. 视觉验证前先完成 Host/单元测试；客户端改动后必须重新 `node scripts/build-client.mjs`，
   `client.js` 是生成物，不要手改。

---

## 1. 当前交付状态

| 项目 | 状态 |
| --- | --- |
| 源码目录 | `D:\ai_hub\DSH-Plugins\dsh-better-rail` |
| Host 单测 | **18/18 通过**（`node tests/host.test.mjs`；注意沙箱里 `node --test` 会 spawn EPERM） |
| 构建 | `node scripts/build-client.mjs` 通过，`client.js` 约 83 KB |
| 语法检查 | `node --check client.js`、`node --check index.js` 通过 |
| Host 实机验证 | 事故前在 57213 端口验证过：`/state` 200，`totalIcons: 2275`，默认配置正确 |
| 客户端实机验证 | 事故前客户端已加载并渲染（用户折叠「最近」被写入配置）；**没有完成视觉/交互验收** |
| desktop profile | **已移除**（无 bundle 行、无 patch 行；仅保留 package.json 依赖已被 remove 掉） |
| 用户配置 | `~/.dsh/dsh-better-rail/config.json` 保留 |
| 未完成 | 隔离环境视觉验收、设置页/图标选择器/右键菜单/会话图标的实际点击验证 |

---

## 2. 移植目标与功能规格

原插件 `agy-better-rail` 通过 Sidecar + CDP 向 Antigravity 注入 DOM；本移植改为
**原生 DSH bundle**：Host 提供配置/图标 API，Client 注册真实 slot。

### 2.1 「最近」对话栏

- 位置：侧栏 foot、Settings 上方（`sidebar.footer.action`），只在宽侧栏渲染。
- 标题 `最近` / `Recent`，点击折叠/展开；折叠状态持久化。
- 列表：跨工作区会话，按 `updatedAt` 倒序；显示相对时间（刚/Xm/Xh/Xd/MM-DD）、运行中的点。
- 上限 1–100，默认 50；超过 20 条时先显示 20，点「显示更多 (+20)」递增，折叠/改上限后重置。
- 点击行调用 `ctx.get('uiWorkspace').openSession(sessionId)`，无整页刷新。
- 可选：每行显示所属项目图标（尺寸/透明度/描边可调）。
- 数据过滤：排除 archived、blank、`origin: 'subagent'`、有 `parentId` 的会话；没有工作区归属的
  会话仍显示，只是没有项目图标。

### 2.2 项目图标

- 离线 Lucide 全量目录（2,275 个）；中/英/别名/多词搜索（`火箭`、`数据库`、`文件夹 代码`、
  `terminal`）。
- 每个工作区可设置 icon + color；颜色有 10 个预设、跟随主题、原生取色器、`#HEX` 输入。
- 全局图标尺寸 10–24px、描边 0.75–3。
- 「统一替换默认项目图标」开启后，未单独设置图标的工作区也用默认 `folder`。
- 显示位置：
  1. 原生侧栏工作区行：DOM 装饰 `span[class*="slot"][class*="folder"]`（DSH 没有工作区 icon slot）。
  2. `dsh-better-workspace` 的行：装饰 `span.bw-row-icon`；**只覆盖用户显式设置过的工作区**。
  3. 会话行：开启「显示对话图标」后，注册在 `sidebar.session.row.leading` 的 16px seat；
     只对显式设置过图标的工作区显示。
  4. 「最近」栏行。

### 2.3 设置入口

- **Settings → 侧栏增强**（`settings.section` + `settings.section.icon`），完整设置页。
- 「最近」标题行齿轮 → 浮动设置对话框（`shell.overlay`）。
- 工作区右键菜单「图标与外观…」（`contextMenus.register({ target: 'workspace' })`）。

---

## 3. 代码结构

```
dsh-better-rail/
├── index.js                     # Host：配置、目录、REST 路由、诊断
├── client.js                    # 生成物：浏览器侧单文件入口（勿手改）
├── data/lucide-catalog.json     # 2,275 个 Lucide 图标 + featured + aliases（约 544 KB）
├── client-src/
│   ├── shared.js                # 状态 store、API、图标缓存、locale、recent 派生、IconGlyph
│   ├── recent.js                # sidebar.footer.action + 工作区右键菜单
│   ├── settings.js              # 设置页/浮动对话框/图标选择器/Recent 设置
│   ├── session-icons.js         # sidebar.session.row.leading
│   ├── workspace-icons.js       # 工作区行 DOM 装饰（原生 + bw）
│   ├── styles.js                # 全部 dbr- 前缀样式（主题 token）
│   ├── dict.json                # 客户端 zh/en 词典
├── scripts/build-client.mjs     # client-src → client.js
├── tests/host.test.mjs          # 18 项 Host 测试
├── docs/DETAIL.md / DETAIL.zh.md + preview*.svg
├── locale/en.json / zh.json     # Plugin Manager 展示元数据
├── icon.svg
├── cordis.patch.yml             # 插入 dsh-better-rail 行
└── package.json                 # dsh.bundle.patch + dsh.client（platform web, immediately）
```

### Host（`index.js`）

- 数据目录：`process.env.DSH_HOME || ~/.dsh` + `/dsh-better-rail`；原子写（tmp + rename）。
- API：
  - `GET /api/dsh-better-rail/state` → `{config, mtime, iconBodies, totalIcons, corrupted}`
  - `GET /api/dsh-better-rail/health` → 插件版本、配置数、**最近客户端诊断事件**
  - `POST /api/dsh-better-rail/client/report` → 客户端心跳/渲染/错误上报（信任头）
  - `PUT /api/dsh-better-rail/config` → 整段合并保存（信任头）
  - `GET /api/dsh-better-rail/icons/search?q=&limit=&offset=`
  - `GET /api/dsh-better-rail/icons/get?names=a,b`
- 变更请求校验：loopback + `x-dsh-better-rail: 1` + 同源（`sec-fetch-site`/`origin`）。
- 路由用 `ctx.effect(() => ctx.webServer.register({ kind: 'exact', path, handler }), label)` 注册。
- 配置 schema 见 README 的 Configuration 段；`version: 1`。
- 诊断只存在内存，重启即清空；用于隔离环境验收，不承担业务逻辑。

### Client 加载与构建

- `client.js` 由 `window.__ModuleLoader__.load({ id: 'dsh-better-rail', factory(require) {...} })`
  注册；factory 里 `require('react')`，**不是 ESM、没有 import/export、不能用 JSX**。
- `scripts/build-client.mjs` 把 `shared.js`（函数体）、`styles.js`（返回 CSS 字符串的函数体）、
  `dict.json` 和四个模块函数内联进单文件。
- 插件模块返回 `{ name, inject: ['slots','locale'], apply }`；`apply` 内：
  `registerLocale` → `injectStyles` → `start` → 四个模块 → `ctx.effect` 清理。
- 模块级 cleanup 必须幂等；`shared.stop()` 移除样式与监听。

### 关键 slot / API 事实（DSH 0.2.2-rc.5）

| 用途 | 扩展点 | owner props / 说明 |
| --- | --- | --- |
| Recent 栏 | `sidebar.footer.action`（list） | `{ wide }` |
| 会话行图标 | `sidebar.session.row.leading`（list） | `{ sessionId }`；仅 idle 且未归档行挂载 |
| 设置页 | `settings.section` / `settings.section.icon`（list） | `label` 函数、`inject` 提供 `t` |
| 浮动对话框 | `shell.overlay`（list） | 全窗口覆盖层；根层 `pointer-events: none`，子元素 auto |
| 工作区右键 | `ctx.get('contextMenus').register({ target: 'workspace' })` | `resolve` 返回 `{ id, label, run }` |
| 打开会话 | `ctx.get('uiWorkspace').openSession(sessionId)` | 无整页刷新 |
| 全局 hook | `useSessions`、`useSessionStatus`、`useWorkspaces`、`usePanelInfo` | 由 ui-session / ui-workspace / ui-layout 的 `provideRoot` 提供，所有 slot props 可用 |

> 注意：`dsh.client.inject` 只是加载顺序元数据，不保证 apply 顺序；slot 用
> `ctx.slots.inject(name, () => ctx.slots.register({...}, Component))` 等待声明。

---

## 4. 已知风险 / 需要接手者重点看的点

1. **视觉验收完全没做**：Recent 栏在 footer 的实际高度、是否挤压会话列表、对话框定位、
   滚动条、深浅主题、窄窗口都未截图确认。
2. **`client.js` 构建时序**：最后几次改动（诊断上报、hook 顺序修复）后已重新构建；
   今后任何 `client-src/` 改动必须重新 build，否则运行的是旧代码。
3. **Hook 顺序**：`recent.js` 的 `RecentSection` 曾在 early return 之后调用 `useMemo`，已修复为
   所有 hooks 在 return 之前。改这个组件时不要重新引入条件 hook。
4. **全局标准 hooks 的可用性**：`RecentSection` 直接调用 `props.useSessions/useWorkspaces/usePanelInfo`，
   在 rc.5 的 web profile 中可用；若目标 DSH 版本缺少某个 provider，会抛错导致 slot 条目崩溃。
   可考虑加 defensive fallback（但不能条件调用 hook）。
5. **工作区行 DOM 装饰**：
   - 原生选择器 `span[class*="slot"][class*="folder"]` 依赖 DSH 的 CSS Module 类名片段；
     上游 DOM 改动会导致图标不显示。
   - bw 选择器 `span.bw-row-icon`；配置了图标就会覆盖 bw 自己的 glyph，**只在用户显式设置时发生**，
     但仍需确认产品语义可接受。
   - MutationObserver 挂在 `[data-sidebar-scrollport]` 上，缺失时退到 `body` 并每 2 秒重试。
   - 隐藏 host 子元素用 CSS `[data-dbr-folder-host] > :not(.dbr-workspace-icon)`；
     卸载/清空时必须恢复，测试时重点看“清空图标后原生 folder 是否回来”。
6. **右键菜单**：只在 `contextMenus` 服务可用时注册；若用户装了替换侧栏的插件（如 bw），
   该插件是否打开官方的 workspace 菜单决定条目是否可见。bw 当前在 desktop profile 是
   **disabled** 的，事故前看到的是原生 WorkspaceBrowser。
7. **会话图标**：只在 `recent.showIcon === true` 且该工作区有显式图标时显示；leading seat
   在运行中/待交互/新消息等状态会被宿主状态点占用，这是预期行为。
8. **保存竞态**：`shared.flushSave` 用 `dirty` 标记防止旧响应覆盖新编辑；改这里时保留该逻辑。
9. **诊断上报**：`/client/report` 是三秒节流的 fire-and-forget；`/health.client` 可用于隔离
   验证“Recent 是否真的 render 且有非零 rect”。它不参与业务；如果不想要，可以移除，但
   建议保留到验收完成。
10. **测试命令**：当前沙箱里 `node --test tests/*.test.mjs` 会 `spawn EPERM`；
    用 `node tests/host.test.mjs` 直接跑。package.json 的 `npm test` 仍写的是 `node --test`，
    在正常机器上可用。
11. **本地化**：客户端词典在 `client-src/dict.json`，通过 `ctx.locale.register(NS, {zh,en})`；
    Plugin Manager 的标题/描述在 `locale/*.json`。两套都改了才算完整。
12. **图片资源**：`docs/preview.svg` 是无文字示意图，`icon.svg` 是 36×36 的侧栏/时钟图形；
    未在 Plugin Manager 里看过实际渲染。

---

## 5. 隔离验证方案（不要用用户的 desktop）

### 5.1 推荐：临时 profile + `dsh web`

先确认 CLI 语法（不同 0.2.2-rc.x 版本参数可能略有差异）：

```sh
# 找到 dsh CLI：DSH_INSTALL_DIR 指向 .../app.asar/dsh/node_modules/@deepseek-ai/dsh
dsh --help
dsh plugin --help
dsh web --help
```

创建临时 profile（示例名 `better-rail-test`），只装 web 所需 bundle 与本插件，然后单独起一个
端口，用普通浏览器（或 Playwright/CDP）打开：

```sh
dsh plugin --profile better-rail-test add @deepseek-ai/dsh-web-app
dsh plugin --profile better-rail-test add D:\ai_hub\DSH-Plugins\dsh-better-rail
dsh --profile better-rail-test web --port 58333
```

> 具体命令以 `dsh --help` / `dsh web --help` 为准。桌面版 CLI 可能拒绝写 Electron 管理的
> profile；临时 profile 应可用。若只能起桌面实例，**不要动用户当前窗口**，另开一个带独立
> `--user-data-dir`/profile 的实例，并先确认单实例锁不会复用现有窗口。

验收顺序：

1. `/api/dsh-better-rail/state` 200、`totalIcons: 2275`。
2. Plugin Manager 里出现 **Better rail / 侧栏增强**，标题、描述、详情图、图标正确。
3. 宽侧栏底部出现「最近 / Recent」标题；折叠/展开；折叠后刷新页面状态保持。
4. `/api/dsh-better-rail/health` 的 `client.event` 包含 `client-start` 和
   `recent-render`；`recent-render.data.rect.width/height > 0`，`parent` 在侧栏底部。
5. 列表中会话按时间倒序；运行中的会话有脉动点；点击行切换会话；「显示更多」每次 +20。
6. 设置 → 侧栏增强：切换 tab；搜索 `火箭` / `rocket` / `文件夹 代码`；选图标、改颜色、
   调尺寸/描边；清空图标后原生 folder 恢复。
7. 开启「显示对话图标」：会话行 leading seat 出现所属项目图标；关掉后消失。
8. 右键工作区 → 「图标与外观…」打开对话框并预选该工作区。
9. 深浅主题、窄窗口（侧栏仍宽时）、折叠侧栏（Recent 应隐藏）。
10. 浏览器 console 无 error；`/health.clientEvents` 里没有 `client-error` / `client-rejection`。

### 5.2 回装 desktop（仅在用户明确同意后）

- 先备份 `C:\Users\XuGreyly\.dsh\profiles\desktop\package.json` 与 `cordis.patch.yml`。
- 用 `plugin_manager install_bundle`（用户手动在 Plugins 页面安装也可以），不要手写 profile。
- 安装后让用户刷新页面（Ctrl+R）；**不要**用 Host Inspector 验证。
- 用 `/health` 的客户端诊断 + 用户确认来完成验收；失败就 `remove_bundle` 回滚并报告。

---

## 6. 剩余工作清单（建议顺序）

1. 在临时 profile 完成第 5.1 节的 1–10 项，修掉发现的问题。
2. 重点决策：bw 行的图标覆盖是否保留（当前只在用户显式设置时覆盖）。
3. 给 `RecentSection` 加上“provider 缺失时不崩”的防护（保持 hooks 无条件调用）。
4. 补一个客户端 DOM/组件级测试（可选）：至少测试 `buildRecentRows`、`computeSlice`、
   `formatRelativeTime` 的纯逻辑；目前这些逻辑没有单测。
5. 复核 `settings.section` 的 `label`/`inject` 形状是否与目标 DSH 版本一致（参照
   `dsh-workspace-icons` 的注册写法）。
6. 复核详情页 `meta.detail` 指向的 SVG 在 Plugin Manager 中的实际显示。
7. 用户验收后再决定是否把 `HANDOFF.md` 排除在打包 `files` 之外（当前未列入 `files`）。

---

## 7. 常用命令

```sh
cd D:\ai_hub\DSH-Plugins\dsh-better-rail

node scripts/build-client.mjs     # 重建 client.js
node --check client.js
node --check index.js
node tests/host.test.mjs          # 18 项 Host 测试（沙箱内用这个，不用 node --test）

# 只读检查
curl http://127.0.0.1:<port>/api/dsh-better-rail/state
curl http://127.0.0.1:<port>/api/dsh-better-rail/health
```

安装/移除只走 `plugin_manager`：

- `install_bundle` target = `D:\ai_hub\DSH-Plugins\dsh-better-rail`
- `remove_bundle` target = `dsh-better-rail`

---

## 8. 原插件对照（供功能核对）

原仓库：`D:\ai_hub\AGY-Plugins\plugins\agy-better-rail`

| 原能力 | 本移植对应 |
| --- | --- |
| 2,275 Lucide 离线 + 中英搜索 | `data/lucide-catalog.json` + `LucideCatalog.search` |
| 单项目改色 / 全局尺寸描边 | `config.projects` + `config.projectIcon` |
| 最近栏（折叠、分页、相对时间、运行点） | `client-src/recent.js` |
| 最近栏左侧对话图标（透明度/大小/粗细） | `config.recent.showIcon/iconOpacity/iconSize/iconStrokeWidth` |
| 右键「图标与外观…」浮层 | `contextMenus` + `shell.overlay` 对话框 |
| Sidecar HTTP API | Host `index.js` 的 `/state`、`/config`、`/icons/*` |
| CDP 注入 / 虚拟列表追加 | 原生 slot（footer/leading/settings/overlay）+ 工作区行 DOM 装饰 |
| 原 `recent.json` 兜底数据源 | 不需要：直接用 DSH client 的 session/workspace 快照 |

---

## 9. 联系人/上下文

- 用户：XuGreyly；原插件作者也是 XuGreyly。
- 事故前验证端口：57213（已重启为 58186，当前 desktop 实例未加载本插件）。
- 崩溃日志：见第 0 节路径；renderer 无 error 日志。
- 本文件不随 npm 包发布（`package.json` 的 `files` 未包含 `HANDOFF.md`）。

---

## 10. 0.3.0-rc.1 适配（v0.2.0，2026-12-13）

### 改动

- `engines.dsh` 由 `>=0.2.2-rc.1 <0.3.0-0` 放宽为 `>=0.2.2-rc.1 <0.4.0-0`，这是被 `incompatible-version` 拒绝的唯一原因。
- 最近栏图标外观与 AGY 原版对齐：新增 `recent.iconSaturation`（0–2，默认 1）与 `recent.iconBrightness`（0.2–2，默认 1），通过一条 `filter: saturate() brightness()` 生效；设置页加入实时预览卡、四档色调预设（标准/柔和/单色/鲜明）、双击滑块或数值恢复单项默认、整组「还原外观」。
- `CORE_UI_ICONS` 增加 `rocket`、`terminal`（与 AGY 的 `CORE_UI_ICONS` 对齐）。
- 最近栏点击的原生兜底由 `data-session-id` 改为 `data-row-key="session:<id>"`：0.3.0 的 asar 里已经没有 `data-session-id`（`data-row-key` 仍在，虚拟列表用它做行标识）。

### 已核对 0.3.0-rc.1 仍存在的扩展点（在 app.asar 中检索）

`sidebar.footer.action`、`sidebar.session.row.leading`、`settings.section`、`settings.section.icon`、`shell.overlay`、`contextMenu.icon`、`data-sidebar-scrollport`、`data-sidebar-workspace-header`、`data-row-key`、`uiWorkspace`、`openSession`。安装包里没有 `docs/upgrade-guide`，所以升级指南无法对照，判断依据是打包产物里的这些标识。

### 仍未验证

- 没有在真实页面里点过：实时预览、预设 pill、双击复位、Recent 折叠与「显示更多」。
- 工作区行图标仍是 DOM 装饰（`span[class*="slot"][class*="folder"]`）。0.3.0 的工作区行标记未逐一核对，若图标不出现，先看这条选择器。
- 尚未装回 desktop profile（安装后需用户刷新页面，用 `/health` 的 `client-render` / `recent-render` 事件验收）。
