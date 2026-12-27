---
name: motion-library
description: 查阅本机动效库里的网页动效配方（加载、按钮、转场、音乐播放器、主题切换、奇想实验等），把配方代码复用到页面里，或用 motion_add 把新写的动效导入动效库。当用户说「找个加载动效」「用动效库里的…」「把这个动效加入动效库」时使用。
---

# 动效库（Motion Library）

这是用户本机的网页动效库，DeepSeek Harness 插件把它接进了侧边栏和 Agent 工具。它不依赖第三方动画库，配方是原生的 HTML + CSS + 少量 JS。

- **查阅**用 `motion_search` / `motion_preview` / `motion_get`。只读，不修改任何文件。
- **导入**用 `motion_add`。它会写入内容源、重建、校验；失败自动回滚。
- 内容源是 `动效/<分类>/<id>/`，包含 `motion.json`、`demo.html`、`README.md`，可选 `style.css` / `script.js`。不要手改 `registry.json`、`index.html`、`AI-INDEX.md`、`snippets/` 这些生成物。
- 每个配方还有可选的真实预览 `preview/poster.png`（封面）与 `preview/storyboard.png`（带动作说明的关键帧分镜）。`motion_search` 会标注「有真实预览图」；`motion_preview` 与 `motion_get` 会把这两张图作为真正的图像内容返回，AI 不只是读文字描述。

## 一、先找，再亲眼看，再取，再复用

1. 用 `motion_search` 找候选：可传 `query`（关键词，中英文皆可）、`category`（如 加载 / 按钮 / 主题 / 界面切换 / 音乐播放器 / 奇想 / 表单 / 设计参考）、`limit`。不确定时先不带参数列出一部分；结果里「有真实预览图」的条目可以看图。
2. 对候选（尤其「奇想」、交互或视觉主导的配方）调用 `motion_preview`：返回真实封面截图与按 1→N 排列的关键帧分镜（附每帧动作说明），图像会直接进入你的上下文。**不要只凭名字、摘要或标签就选型**：先看它到底长什么样、怎么动，再决定。候选多时可以只对最像的两三个调用。
3. 选定后用 `motion_get` 拿完整资料：HTML 片段、CSS / JS 依赖、可调参数、无障碍与减弱动效说明、README；它也会附带同一组预览图。若只要外观，不用每次 `motion_get`。
4. 复用时照 `motion_get` 返回的 `dependencies` 顺序引入 CSS / JS，把 `html` 原样放进页面，再用 `params` 里的 CSS 变量微调。纯 CSS 配方不需要 `motion/motion.js`；需要 JS 的配方再引入它和自己的 `script.js`。
5. 同页多次复用带 `data-ml-*` 或 `id` 的配方时，检查 id 是否需要改成唯一值，并同步 `aria-controls` / `aria-labelledby` 等属性。保留 `prefers-reduced-motion` 行为与无障碍属性。

不要凭空改配方名字或结构；如果用户的页面已有同名类或全局样式，给配方一个局部容器，并说明需要覆盖的 CSS 变量。

## 二、导入新动效

当用户要把一个新动效收进库，或你刚写好的动效应沉淀成可复用配方时，调用 `motion_add`：

必需字段：`category`、`id`、`name`、`summary`、`demoHtml`。常用可选字段：`css`、`js`、`readme`、`tags`、`bestFor`、`hint`、`params`、`a11y`、`reducedMotion`、`source`、`size`（sm / md / lg）、`order`。

- `id` 是全局唯一的小写英文 slug（a-z、0-9、-），例如 `card-flip`。先 `motion_search` 或检查不要与现有 id 冲突。
- `category` 用已有分类名（加载 / 按钮 / 主题 / 界面切换 / 音乐播放器 / 奇想）或分类 id；要新建分类就传一个新的显示名（≤24 字，不能含路径分隔符）。
- `demoHtml` 只放 HTML；样式放 `css`，脚本放 `js`。脚本用经典脚本（IIFE 包裹，不要 import / export），类名用自己动效的前缀，避免污染页面。
- 新增「奇想」分类的动效按库规则必须同时提供 `css` 和 `js`。
- 有可调变量就写进 `params`（`{ name, default, desc }`），并写清 `a11y` / `reducedMotion`；`readme` 不提供时会自动生成一份基础说明。
- `motion_add` 成功后，新卡片会出现在左侧「动效库」面板；面板最多约 6 秒自动刷新，也可点右上角「刷新」立刻更新。
- **自动 UI 预览**：`motion_add` 重建/校验通过后，会自动在隔离页面里加载新动效，自动发现并操作主要控件（按钮/开关/标签/输入框/滑块；纯自动动画则按时间抓帧），生成 `preview/poster.png`、`preview/storyboard.png` 与 `manifest.json`，再重建校验。结果里的 `preview.generated=true` 表示成功，随后可直接调用 `motion_preview { id }` 看图确认；若本机缺少 Playwright/Edge 等原因失败，配方仍导入成功，但会返回 `preview.error`，不要把它说成已有预览。自动分镜的说明是通用措辞，更具体的行为以摘要/README 为准。
- 失败时代码已回滚，动效库保持原样；把 `motion_add` 返回的错误读清楚再修，不要绕过去直接改 `registry.json`。

## 三、边界

- 工具只读写本机这个动效库目录，不联网。
- 预览在沙箱 iframe 里，配方脚本拿不到 Harness 页面的 DOM。
- 只想看或复用现有配方时不要调用 `motion_add`；不要为了试工具无意义地新增配方。
- `motion_preview` 只读取已登记的 `preview/poster.png` 与 `preview/storyboard.png`；若某配方没有真实预览，工具会明确说明，此时可以看 `motion_get` 的代码/说明，或让用户在左侧「动效库」面板实时查看，不要编造预览图。
- 自动预览遵循通用控件启发式，不保证抓住每个动效最精彩的一帧；如果生成的分镜不够准确，可在面板实时确认观感，或维护者给 `tools/capture-previews.mjs` 的 `scenarios` 加一条人工场景后用 `--only=<id>` 重跑。
