# Motion Library · 动效库

> **A local, AI-readable motion library (v1.2.0): 35 web motion recipes in 8 categories, every one with real screenshots and a keyframe storyboard so an AI can see how it looks and moves — not just read a label. The same search / preview / get / add capabilities are exposed to any Node program through the public API (Node SDK / CLI / HTTP), and an optional DeepSeek Harness plugin brings them into DSH.**

一套可扫描、可校验、可复现的网页动效库：原生 HTML + CSS + 少量 JS，运行时零第三方依赖。每个配方都是一个文件夹；公开 API（Node SDK / CLI / HTTP）让任意 Node 程序搜索、查看真实预览、取代码并导入新动效；可选的 DeepSeek Harness 插件把同一套能力带进 DSH 的侧栏画廊与 Agent 工具。

[![CI](https://github.com/6hrhhszcq4-collab/motion-library/actions/workflows/ci.yml/badge.svg)](https://github.com/6hrhhszcq4-collab/motion-library/actions/workflows/ci.yml) [![Version: 1.2.0](https://img.shields.io/badge/version-1.2.0-blue.svg)](CHANGELOG.md) [![API: v1.0.0](https://img.shields.io/badge/API-v1.0.0-2ea44f.svg)](docs/api.md) [![License: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE) [![Docs: CC BY 4.0](https://img.shields.io/badge/docs%20%26%20previews-CC%20BY%204.0-orange.svg)](LICENSE-DOCS.md)

**GitHub:** <https://github.com/6hrhhszcq4-collab/motion-library>

<!-- 截图：docs/previews/home-light.png 由本仓库的 index.html 生成。 -->

![动效库画廊（浅色）](docs/previews/home-light.png)

## 里面有什么

| 分类 | 配方 | 数量 |
| --- | --- | --- |
| 加载 | 环形加载、三点脉冲、涟漪加载、不确定进度条、骨架屏微光、Fluent 加载按钮 | 6 |
| 按钮 | 涟漪按钮、箭头滑移按钮、点赞按钮、Fluent 命令栏、Fluent 开关 | 5 |
| 主题 | 明暗主题 · 圆形揭示、Fluent 明暗切换 · 云母过渡 | 2 |
| 界面切换 | 淡出淡入、共享轴、卡片展开、Fluent 展开详情、Fluent 标签页、Windows 贴靠布局 | 6 |
| 音乐播放器 | 均衡器律动、黑胶唱片、播放/暂停切换、迷你音乐播放器 | 4 |
| **奇想** | 三角裂幕、三角徽记、果冻方格、活字翻牌、胶带撕开、像素溶解、TUI 溶解、钟摆波、摆锤切屏 | 9 |
| 表单 | Fluent 滑块、Fluent 文本框 | 2 |
| 设计参考 | 设置 · UI 设计参考 | 1 |

- **全部 35 个配方都有真实预览**：`preview/poster.png`（封面）与 `preview/storyboard.png`（2–5 帧关键帧分镜，带动作说明）。
- 每个配方都有可复制 HTML、CSS 变量、无障碍说明、减弱动效行为、来源与 README。
- **Material 规范**：12 组 M3 Expressive 官方弹簧（damping / stiffness）、10 条缓动、16 个时长 token、四种转场模式与术语表；入口见 [material.html](material.html) 与 [docs/material-motion.md](docs/material-motion.md)。
- **公开 API**：Node SDK（`api/motion-library.mjs`）、CLI（`tools/motion.mjs`）与本地 HTTP（`tools/serve.mjs` 的 `/api/*`）复用同一套 DSH 插件核心，不装 DSH 也能 search / preview / get / add；详见 [docs/api.md](docs/api.md)。
- 机器可读索引：[registry.json](registry.json)；给 AI 的速查：[AI-INDEX.md](AI-INDEX.md)。

## 给 AI 的眼睛：真实预览

只看「加载按钮」三个字，AI 不知道它长什么样、怎么动。所以每个配方包含：

```text
动效/<分类>/<id>/
├─ motion.json          # 名字、说明、标签、参数、无障碍、来源
├─ demo.html            # 可直接粘贴的 HTML 片段
├─ README.md            # 详细解释
├─ style.css            # 可选：专属样式
├─ script.js            # 可选：专属脚本
└─ preview/
   ├─ poster.png        # 封面（POSTER 帧）
   ├─ storyboard.png    # 1320px 宽的关键帧分镜，2–5 帧真实截图 + 每帧说明
   └─ manifest.json     # 生成信息、POSTER 帧号、各帧 label/caption
```

- `tools/capture-previews.mjs` 用 Playwright 把配方单独加载到隔离 harness，实际点击、悬停、输入或等待，再用 CDP 即时抓帧、拼成带说明的分镜。**不是手绘图，也不是从设计稿导出的占位图。**
- `registry.json` 的每个配方有 `visual: { poster, storyboard, posterFrame, frames }`；`AI-INDEX.md` 也列出了每份预览链接。
- 自动模式（`--auto`）能为刚加入、还没有人工场景的动效生成一份通用预览：自动找主要控件（标签页、按钮、开关、输入框、滑块）或对纯动画按时间抓帧。
- 预览是可选产物：没有预览的配方仍可构建、搜索、复用；现有 35 个已全部补齐。

## 30 秒开始

### 1. 直接看画廊

```bash
git clone <this-repo> motion-library
cd motion-library
# 随便用浏览器打开 index.html 即可看所有动效（file:// 可用）；要自动重建/热刷新：
node tools/serve.mjs 8765        # → http://127.0.0.1:8765/
node tools/build.mjs             # 重新扫描 动效/ → registry / index / AI-INDEX / snippets
node tools/check.mjs             # 静态一致性检查
```

需要 **Node.js 22+**（与 DeepSeek Harness 当前要求一致）。运行画廊本身不需要 npm install、不需要构建工具。

### 2. 把动效放进你的页面

```html
<!-- 1. 基础样式 + 运行时；完整的依赖顺序以 registry.json 的 dependencies 为准 -->
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<script src="motion/motion.js" defer></script>

<!-- 2. 粘贴配方片段，例如 snippets/button-ripple.html 的正文 -->
<button class="ml-button" type="button" data-ml-ripple>开始创作</button>
```

- 纯 CSS 配方（加载、均衡器、黑胶等）不需要 `motion.js`；奇想配方通常会另外引入自己的 `style.css` / `script.js`，`registry.json` 会准确列出。
- `motion/tokens.css` 会自动 `@import` 同目录的 `spring-tokens.css`。默认浅色；在 `<html>` 或任意祖先设 `data-theme="dark"` 启用内置深色变量。
- 用 `params` 里的 CSS 变量调颜色、尺寸、时长；保留 `data-ml-*` 属性、ARIA 与 `prefers-reduced-motion` 处理。
- 同一页重复使用带 `id` 的配方（tabs、card-expand）时，把 id 改成唯一值并同步 `aria-controls` / `data-ml-expand-open` 等。
- 音乐播放器是视觉模拟时间线，不含音频。

### 3. （可选）接入 DeepSeek Harness 插件

`plugin/` 里是 DSH 插件 `dsh-motion-library`（版本 0.3.0，无运行时依赖），与公开 API 共用 `plugin/lib/library.js` 核心。它**不声明 `engines.dsh` 上限，也不声明 `@deepseek-ai/dsh*` peerDependencies**——按 DSH 文档，无这两类声明即可在任意 DSH 版本加载；当前已在 DSH `0.4.0-rc.1` 实测。插件只用基础的 tools / slots / systemPrompt / attachments 接口，并对可选服务做了降级：

- 左侧新增「动效库」实时画廊（懒加载 iframe、搜索、筛选、复制代码、参数查看）。
- **开局提示词注入**：告诉每次会话「本机有一个动效库、有哪些工具、先 search → preview → get」。
- 四个 Agent 工具：
  - `motion_search`：按关键词/分类找候选，标注是否有真实预览；
  - `motion_preview`：返回封面 + 关键帧分镜的**图像内容块**（经 DSH attachments 保存后直接交给模型）；
  - `motion_get`：返回完整 HTML/依赖/参数/可读说明/README，并附同一组预览图；
  - `motion_add`：把新动效写入 `动效/<分类>/<id>/`，自动重建、校验，随后自动跑 UI 预览、再校验，新配方立刻可被 `motion_preview` 看见。
- 安装（本地目录方式）：

  ```text
  plugin_manager action=install_bundle target=<repo>/plugin
  ```

  详见 [plugin/README.md](plugin/README.md)。

## 公开 API：Node SDK / CLI / HTTP

同一套「搜索 → 看预览 → 取代码 → 导入」能力不只属于 DSH：`api/motion-library.mjs`（Node SDK）、`tools/motion.mjs`（CLI）与 `tools/serve.mjs` 的 `/api/*`（HTTP）都动态加载 `plugin/lib/library.js` 这份核心，**不需要 DeepSeek Harness，也不需要 npm install**（Node.js 22+；自动预览仍需要 Playwright + Chromium/Edge）。

给 AI 编码代理的精简入口（优先 CLI、规则与安全边界）见 [AGENTS.md](AGENTS.md)。

```bash
# CLI：搜索 / 看预览 / 取完整配方
node tools/motion.mjs search 摆锤 --category=奇想
node tools/motion.mjs preview pendulum-switch
node tools/motion.mjs get pendulum-switch --json

# HTTP：默认只读；启动后打开 http://127.0.0.1:8765/api
node tools/serve.mjs 8765 --no-watch
curl "http://127.0.0.1:8765/api/motions?query=%E6%91%86%E9%94%A4&limit=5"
```

```js
// Node SDK（ESM，从仓库根目录运行）
import { createMotionLibrary, API_VERSION } from './api/motion-library.mjs';
const motion = await createMotionLibrary();          // 或 { root: '/abs/path/to/motion-library' }
const hits = motion.search({ query: '摆锤', category: '奇想', limit: 5 });
const full = motion.get({ id: 'pendulum-switch' });  // recipe.html / dependencies / params / visual / readmeText
const png = motion.readVisualImage(motion.preview({ id: 'pendulum-switch' }).visual.poster); // Buffer
```

- **HTTP 默认只读**：`POST /api/motions` 只有启动时加 `--api-write` 才启用；服务固定绑定 `127.0.0.1`，CORS 为 `*`、无鉴权，不要把端口暴露到局域网/公网。
- **写操作慢但完整**：`add`（CLI / HTTP / SDK）会写内容源 → 构建 → 校验 → 自动抓真实 UI 预览 → 再构建校验；核心导入失败回滚，预览失败只警告。
- 完整端点、错误格式、`add` 字段、回滚语义与安全说明见 **[docs/api.md](docs/api.md)**；机器可读格式见 **[api/openapi.yaml](api/openapi.yaml)**（API 合同 `API_VERSION = '1.0.0'`，与库版本 `1.2.0` 独立）。

## 文件夹就是内容源

```text
motion-library/
├─ 动效/                    ★ 内容源：分类文件夹 → 动效文件夹
│  ├─ README.md             # 怎么加动效、字段说明、自动加载原理
│  ├─ _模板/                # 以 _ 开头，不会被扫描；复制它来新建
│  ├─ 加载/  按钮/  主题/  界面切换/  音乐播放器/  表单/  设计参考/  奇想/
│  └─ <分类>/<id>/          # motion.json + demo.html + README.md + 可选 css/js + preview/
├─ motion/                  # 可复用运行时（tokens / spring-tokens / motion.css / motion.js）
├─ tokens/                  # Material 官方弹簧 / 缓动时长源数据 + 派生曲线
├─ assets/                  # 画廊样式、图标（仅预览页使用）
├─ src/                     # 画廊与规范页模板
├─ tools/                   # scan-library / build / check / serve / motion(CLI) / capture-previews / generate-tokens / make-tui-snapshot
├─ snippets/                # 每个配方一个可粘贴 HTML（生成物）
├─ docs/                    # 规范说明、公开 API 文档、来源与许可、验证记录、预览图
├─ api/                     # 公开 API：Node SDK（motion-library.mjs）与 OpenAPI 3.0.3（openapi.yaml）
├─ plugin/                  # DeepSeek Harness 适配：服务端工具 + React 侧栏画廊 + 技能；公开 API 复用 lib/library.js 核心
├─ tests/                   # 插件工具单测 + SDK/HTTP API 测试 + 浏览器冒烟
├─ registry.json / AI-INDEX.md / index.html / material.html   # 生成物
├─ LICENSE (MIT) · LICENSE-DOCS.md (CC BY 4.0) · THIRD_PARTY_NOTICES.md
└─ package.json             # 开发期依赖（Playwright）与脚本
```

**新增一个动效**：复制 [`动效/_模板/`](动效/_模板/) 到某个分类里，把文件夹名改成小写英文 slug，改 `motion.json`、`demo.html`、`README.md`（需要时加 `style.css` / `script.js`），保存并重建。完整字段见 [`动效/README.md`](动效/README.md)；贡献流程与质量线见 [CONTRIBUTING.md](CONTRIBUTING.md)。

### 实时加载与校验

- `tools/serve.mjs` 用 `fs.watch({ recursive: true })` 监听 `动效/`、`src/`、`motion/`、`tokens/`、`assets/`；变化后防抖 220ms 自动 `build.mjs`，并通过 SSE 让打开的本地页面自动刷新。
- `tools/build.mjs` 从文件夹扫描生成 `snippets/`、`registry.json`、`index.html`、`material.html`、`AI-INDEX.md`。
- `tools/check.mjs` 校验结构、参数、计数、依赖、链接与预览（当前检查项以 `npm run check` 输出为准）。
- 没有手写 catalog 数组：`动效/` 是唯一内容源。新分类只需新建文件夹，文件夹名即分类显示名；`分类.json` 只放 `id / en / order / tagline / description`。

## 生成与维护预览

```bash
npm install
npx playwright install chromium    # 首次需要；也可在 Windows 上用 ML_EDGE 指定 Edge 路径
npm run capture                    # 重新生成全部预览（35 个；约 2 分钟）
node tools/capture-previews.mjs --only=pendulum-switch
node tools/capture-previews.mjs --only=<new-id> --auto   # 没有人工场景时自动找控件抓帧
node tools/make-tui-snapshot.mjs   # 重新生成 tui-dissolve 的 80×24 原创示例快照
node tools/check.mjs
```

- 每个配方的操作场景（点击/悬停/拖动/等待/每帧文案）写在 `tools/capture-previews.mjs` 顶部的 `scenarios`；要精确控制新动效的分镜就加一条。
- 自动模式生成的分镜使用通用说明，不会假装知道每个动效的最佳镜头；失败时会清理半成品并给出原因。
- 预览生成器不启动任何外部网络请求；所有 CSS/JS 都内联在隔离页面里，运行完即弃。
- 预览脚本默认用 Playwright 的 Chromium；在 Windows 上如果找到 Edge 或设置了 `ML_EDGE` 会用 Edge。`ML_PLAYWRIGHT` 可指定 Playwright 模块入口。

## 测试

```bash
npm run check          # 静态一致性 + 预览文件存在性/PNG 签名等
npm run test:plugin    # 插件 library/tools 的纯 Node 单测（fake attachments，验证返回图像内容块）
npm run test:api       # 公开 API 的 Node SDK + HTTP 接口测试（纯 Node，不需要浏览器）
npm run test:smoke     # 浏览器冒烟：file:// 打开画廊、数量、核心预览与交互
npm test               # 依次运行 check → test:plugin → test:api → test:smoke
```

GitHub Actions 在 Ubuntu + Node 22 + Chromium 上运行 `check`、插件单测、公开 API 测试与浏览器冒烟（见 `.github/workflows/ci.yml`）。本地主要验证环境是 Windows；跨平台靠 Chromium 路径回退与 CI 保证。

## 来源、许可与边界

- **代码**（运行时、工具、插件、每个配方的 HTML/CSS/JS）：[MIT](LICENSE)。
- **文档、预览图、生成的索引页面**：[CC BY 4.0](LICENSE-DOCS.md)，署名 **Motion Library contributors**。
- **Material 动效参数**：`damping` / `stiffness` / cubic-bezier / duration 数值来自 Google 的 Apache-2.0 仓库（固定提交号与链接见 [docs/sources-and-licenses.md](docs/sources-and-licenses.md)），派生值不是官方数字；许可全文见 [LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt)。本项目非 Google 官方，无关联。
- **Fluent / Windows 风格示例**：均为原创 CSS/JS 实现，不含 Microsoft 素材、图标字体或源码；是非官方示例。相关商标归 Microsoft。
- **TUI 快照**：`tui-dissolve` 的 80×24 终端文本是项目原创虚构演示数据（`tools/make-tui-snapshot.mjs`），不含任何外部工具的源码或快照。
- **开发依赖**：Playwright（Apache-2.0）仅用于预览与测试；axe-core（MPL-2.0）仅用于本地无障碍审计；都不随运行时分发。详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

### 已知限制

- 部分转场（View Transitions API、`linear()` 弹簧）需要较新的浏览器；不支持时会降级。没有做 old-browser 专项兼容矩阵。
- 奇想配方里有 Canvas、拖拽和指针交互；预览分镜只反映抓到的关键帧，真正的体验请打开 `index.html` 或面板实时查看。
- 自动预览为通用启发式：全屏 Canvas、手势或高度定制控件可能只抓到初始/普通点击帧；给 `scenarios` 补人工场景可得到更准确的分镜。
- 音乐播放器仅视觉模拟，不包含音频。
- DSH 插件不设版本门禁（不写 `engines.dsh`、无 DSH peerDependencies），最新实测于 DSH `0.4.0-rc.1`；若未来 DSH 改动基础工具/插槽 API，画廊或某些增强功能可能需要适配（工具本身有可选降级）。
- 预览/截图与完整浏览器测试在 Windows + Microsoft Edge / Chromium（Playwright 1.66）上验证；GitHub Actions CI 已在 Ubuntu + Node 22 + Playwright Chromium 上通过。其他平台欢迎反馈。
- 公开 API 的 HTTP 写端点（`POST /api/motions`）默认关闭，必须在启动服务时加 `--api-write`；服务只绑定 `127.0.0.1`、无鉴权且 CORS 为 `*`，只在本机可信环境使用，不要通过反向代理或端口转发暴露。
- 公开 API 的合同版本以 `API_VERSION`（当前 `1.0.0`）/ 响应里的 `apiVersion` 为准，与库版本独立；OpenAPI 文件是参考描述。`add` 只新增配方，不能修改或删除已有配方；跨进程不共享写队列，避免并发写入。

## 参与

欢迎提交新动效、修 bug、翻译文档或改进插件。请先读 [CONTRIBUTING.md](CONTRIBUTING.md)（尤其是来源与原创要求）、[SECURITY.md](SECURITY.md) 与 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。这是一个人维护的早期项目：每条配方都必须能实际运行、有 README、有可访问性与减弱动效处理，并尽量带真实预览。

---

*英文简介：Motion Library is an AI-readable collection of original web motion recipes. Every recipe ships with a real keyframe storyboard. A public API (Node SDK / CLI / HTTP) exposes search, preview, get and add to any Node program; an optional DeepSeek Harness plugin brings the same core into DSH. Code is MIT-licensed; docs and preview images are CC BY 4.0. Material motion values are attributed to Google's Apache-2.0 repositories; all examples and TUI demo data are fictional.*
