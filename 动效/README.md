# 动效/ —— 扫描文件夹式内容源

这是动效库**唯一的内容源**。你不需要改任何数组、注册表或页面：**往文件夹里放东西，就是往库里加动效**。

```
动效/
├─ README.md               ← 本文件
├─ _模板/                  ← 以 _ 开头的文件夹会被扫描器忽略，可复制它来新建动效
├─ 加载/                   ← 文件夹名 = 分类显示名(直接显示在画廊筛选和标题上)
│  ├─ 分类.json            ← 可选:分类 id / en / order / tagline / description
│  └─ loader-spinner/      ← 一个动效 = 一个文件夹,文件夹名 = 动效 id
│     ├─ motion.json       ← 必填:名字、说明、标签、参数……
│     ├─ demo.html         ← 必填:可直接粘贴的 HTML 片段
│     ├─ README.md         ← 推荐:给人和 AI 看的详细解释
│     ├─ style.css         ← 可选:这个动效专属样式
│     └─ script.js         ← 可选:这个动效专属脚本
├─ 按钮/
├─ 主题/
├─ 界面切换/
├─ 音乐播放器/
└─ 奇想/                   ← 原创实验
   ├─ 分类.json
   ├─ tri-shard/
   ├─ tri-emblem/
   ├─ jelly-grid/
   ├─ type-flip/
   ├─ tape-peel/
   ├─ dither-dissolve/
   ├─ tui-dissolve/
   ├─ pendulum-wave/
   └─ pendulum-switch/
```

## 新增一个动效(30 秒)

1. 选一个分类文件夹，例如 `动效/奇想/`；没有合适分类就新建一个文件夹，**文件夹的名字就是分类名**。
2. 在分类里新建一个**小写英文 slug** 文件夹，例如 `动效/奇想/my-first-effect/`（可以复制 `动效/_模板/` 改名）。
3. 至少写两个文件：
   - `motion.json`：见下方字段说明；
   - `demo.html`：一块可以直接放进页面的 HTML 片段（每个动效只有一个根容器比较省心）。
4. 需要专属样式 / 脚本就加 `style.css` / `script.js`；**脚本存在时 `needsJs` 自动视为 true**，不用手动改。
5. 写 `README.md` 解释它是什么、怎么用、什么时候用。画廊的「参数与代码」里有它的参数、说明和来源；详细的就在这个 README。
6. 保存即可：

- 用 `node tools/serve.mjs`（或 `tools/preview.ps1`）打开的预览页会**自动重建并刷新**。已经打开的窗口无需手动操作；服务器终端会打印 `[watch] ✓ ... → 已通知 N 个预览页刷新`。
- 如果构建出错，预览页底部会出现红褐色的提示条，修好后会自动消失并刷新。
- 只用 `node tools/build.mjs` 手动构建也可以，刷新浏览器后能看到新卡片。

### 真实预览（让 AI 也看得见）

每个动效文件夹里还可以有一个 `preview/` 目录：

```text
动效/<分类>/<id>/preview/
├─ poster.png       ← 封面：最能代表该动效的一帧真实截图
├─ storyboard.png   ← 关键帧分镜：2~5 帧真实截图 + 每帧动作说明（1320px 宽）
└─ manifest.json    ← 生成时间、POSTER 帧号、各帧的 label / caption
```

- 扫描器发现 `preview/poster.png` 时，会自动把 `visual: { poster, storyboard, posterFrame, frames }` 写进 `registry.json` 的该配方条目和 `AI-INDEX.md`；`storyboard.png` 存在才会填 `storyboard`。
- DSH 插件里的 `motion_search` 会给有预览的条目标注「有真实预览图」；`motion_preview { id }` 与 `motion_get { id }` 会把这两张图作为真正的 **image 内容块**返回给模型。这样 AI 先看见长相与关键帧，再选型/写代码。
- 预览是**可选**的：没有 `preview/` 的配方照样能扫描、构建、搜索、复用；只是模型看不到图。现有 35 个配方已经全部补齐。
- **DSH 插件自动预览**：通过插件 `motion_add` 导入的新动效会在重建、校验后自动运行 `node tools/capture-previews.mjs --only=<id> --auto`，再重建、校验一次；成功时新配方立刻有 `preview/poster.png` 与分镜，可用 `motion_preview` 直接看。`--auto` 自动找主要控件（按钮/开关/标签/输入框/滑块）做通用操作；纯自动动画按时间抓 4 帧。
- 重新生成（开发期，需要 `playwright-core` 与本机 Edge）：

  ```powershell
  node tools\capture-previews.mjs                 # 全部配方
  node tools\capture-previews.mjs --only=pendulum-switch,loader-spinner
  node tools\build.mjs                            # 把 visual 写进 registry / AI-INDEX
  ```

  脚本默认把中间文件写到项目的 `.run\previews-work\`；每个配方的操作场景（点击/悬停/等待/帧说明）在脚本顶部的 `scenarios` 里，可按需调整。

> 扫描器会忽略以 `.` 或 `_` 开头的文件夹（模板、草稿、备份放这里就不会被当成正式动效）。
> 动效 id 必须全局唯一，并且只包含小写字母、数字和连字符 `-`；分类文件夹名可以随意用中文。

## `motion.json` 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 卡片标题 / 中文名字。 |
| `summary` | 是 | 一句话说明（画廊卡片摘要、AI-INDEX）。 |
| `size` | 否 | 卡片宽度：`sm`(4/12)、`md`(6/12)、`lg`(12/12)。默认 `md`。 |
| `order` | 否 | 同分类内的排序，越小越靠前；默认 9999（按名字排序）。 |
| `hint` | 否 | 卡片左上角的小提示（告诉用户怎么触发）。 |
| `bestFor` | 否 | 字符串数组：什么时候用。 |
| `tags` | 否 | 字符串数组：关键词（中文 / English），AI 选型用。 |
| `needsJs` | 否 | 脚本是否存在时自动 true；已有的日常配方显式写了 true。 |
| `params` | 否 | `[{ name, default, desc }]`，可调 CSS 变量 / 数据属性。 |
| `extras` | 否 | 字符串数组：实现细节、接入说明。 |
| `a11y` | 否 | 无障碍说明。 |
| `reduced` | 否 | `prefers-reduced-motion: reduce` 时的行为。 |
| `source` | 否 | 来源 / 原创说明。 |

`分类.json`（可选）字段：`id`（HTML id / data-filter 用的 slug；不填就用文件夹名）、`en`（英文眉题）、`order`（分类排序）、`tagline`（分类大标题）、`description`（分类说明）。**别把 `label` 写进分类 JSON：显示名永远取自文件夹名。**

## 样式与脚本怎么进入页面

- `demo.html` 会按 `motion.json` 的 `order` 直接插进画廊对应分类的卡片里。
- 有 `style.css` / `script.js` 的动效会被自动列入 `index.html` 的 `<head>`（CSS）与 `<body>` 末尾（`defer` JS），顺序在基础 `motion/motion.css` / `motion/motion.js` 之后。
- `registry.json` 会为每个动效给出准确的 `dependencies.css` 与 `dependencies.js`，AI 复用某个动效时照单全引即可。
- 已有的 16 个日常配方仍使用公共的 `motion/motion.css` + `motion/motion.js`，没有各自的 style/script；奇想类通常是自带 CSS + JS 的自包含文件夹。
- 避免全局污染：新动效的类名请用你自己的前缀，脚本包在 IIFE 里；事件最好用 `data-ml-*` 选择器委托或只绑在自己的根节点。
- 无障碍：给视觉装饰 `aria-hidden`，交互控件用原生 `button` 并带可见文字 / `aria-label`；动效在 `prefers-reduced-motion: reduce` 时要有静态或即时结果。

## 自动加载的原理(想改工具时看)

- `tools/scan-library.mjs`：`scanLibrary(root)` 扫描 `动效/`，返回 `{ categories, recipes, errors, warnings }`；`recipeDependencies(recipe)` 给出依赖列表。
- `tools/build.mjs`：调用扫描器，生成 `snippets/<id>.html`、`registry.json`、`index.html`、`material.html`、`AI-INDEX.md`。
- `tools/serve.mjs`：在本地服务器里 `fs.watch(..., { recursive: true })` 监听 `动效 / src / motion / tokens / assets`，防抖 220ms 后启动 `node tools/build.mjs`；成功后通过 SSE (`/__events`) 发 `reload`，并注入 `/__live.js` 到本地 HTML 页面；失败时发 `build-error` 显示提示条。
- `tools/check.mjs`：重新扫描并与生成物逐项比对，确保没有手改生成物、漏了 README、坏链接或 token 漂移。

> 静态托管 (没有 Node 服务器) 时没有热刷新，但生成出来的 `index.html`、`registry.json`、`snippets/` 等依然是完整可用的；`file://` 直接打开也能预览。
