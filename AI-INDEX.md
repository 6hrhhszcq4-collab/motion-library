# AI-INDEX · 动效库复用指引

> 给人看的预览: [index.html](index.html)。机器可读索引: [registry.json](registry.json)。规范来源: [docs/material-motion.md](docs/material-motion.md)。版本 v1.2.1,更新于 2026-12-27。

## 内容源:扫描 动效/ 文件夹

从 v1.1.0 起,唯一内容源是 `动效/` 文件夹,不是任何手写的 catalog 数组:

- `动效/<分类>/` —— **文件夹名就是分类显示名**(加载、按钮、主题、界面切换、音乐播放器、奇想)。分类可选的 `分类.json` 里放 `id` / `en` / `order` / `tagline` / `description`。
- `动效/<分类>/<动效 id>/` —— 一个动效一个文件夹,文件夹名就是 `id`(小写英文 slug)。里面必须有 `motion.json` 与 `demo.html`,建议有 `README.md`(详细解释),还可以有专属的 `style.css` 与 `script.js`。
- 以 `.` 或 `_` 开头的文件夹会被忽略(可做模板/草稿)。`node tools/build.mjs` 会扫描文件夹并重建全部索引与页面;`node tools/serve.mjs` 会监听改动并自动重建 + 让已打开的预览页自动刷新。
- 每个配方的 `registry.json` 条目里都有 `folder`、`readme` 与准确的 `dependencies.css` / `dependencies.js`,照顺序引入即可。
- 有真实预览的配方在 `registry.json` 里还有 `visual` 字段:`visual.poster` 是封面截图,`visual.storyboard` 是带动作说明的关键帧分镜,`visual.frames` 列出每一帧的标签与说明。文件在 `动效/<分类>/<id>/preview/` 下;把新动效的预览放进该目录(可选 `manifest.json`)即可被扫描器收录。AI 通过插件查阅时,`motion_preview` 与 `motion_get` 会把这两张图作为图像直接返回,不只是文字摘要。

## 先读这里(给 AI 的 4 步)

1. **选型**:在下面的速查表按需求/关键词找配方 `id`;更细的 `tags`、`bestFor`、`params` 在 `registry.json` 的 `recipes[]` 里,或直接打开 `动效/<分类>/<id>/README.md`。
2. **引入依赖**:按该配方的 `dependencies.css` / `dependencies.js` 顺序引入。日常配方通常只需要 `motion/tokens.css` + `motion/motion.css`,需要交互时再加 `motion/motion.js(defer)`;奇想配方可能额外需要 `动效/奇想/<id>/style.css` 与 `script.js`。`tokens.css` 会自动引入 `spring-tokens.css`。
3. **复制片段**:把 `registry.json` 里该配方的 `html`,或 `snippets/<id>.html` 的正文,原样放进页面。示例内容(文案、图标)可按需替换,保留 `class`、`data-ml-*`、`aria-*` 与 `role`。
4. **微调**:只通过 `params` 里的 CSS 变量改颜色、尺寸、时长。需要新动效时优先组合已有配方,而不是重写。

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<script src="motion/motion.js" defer></script>
```

**重要约定**

- 类名都以 `ml-` 开头;唯一通用名是脚本生成的 `.ml-ripple`。
- 默认浅色;在 `<html>`(或任意祖先)设置 `data-theme="dark"` 可启用内置深色变量。使用主题开关时,脚本会在 `<html>` 上切换这个属性。
- 想持久化主题:在任意一个 `[data-ml-theme-toggle]` 上加 `data-ml-theme-persist`;脚本读写 `localStorage["ml-theme"]`。首屏不闪请参照 `index.html` 在 `<head>` 里先读这个键。
- 改内容去 `动效/<分类>/<id>/`(motion.json / demo.html / README.md / style.css / script.js),不要手改 `motion/motion.css` 等运行时或生成物;`motion/spring-tokens.css`、`tokens/spring-curves.json`、`index.html`、`material.html`、`registry.json`、`snippets/`、`AI-INDEX.md` 由脚本生成。
- 所有配方都处理了 `prefers-reduced-motion: reduce`;不要删掉那段 CSS。
- 同一页重复使用带 `id` 的配方(标签页、卡片展开)时,必须把 id 改成唯一值,并同步 `aria-controls` / `aria-labelledby` / `data-ml-expand-open`。
- 本库没有音频播放功能:音乐播放器配方里的播放/暂停是视觉与状态演示,进度由脚本按 `data-ml-duration` 模拟。接真实音频时在 audio 事件里同步 `data-ml-playing` 与 `--ml-player-fill`。
- 官方参数请引用 `tokens/material-springs.json` 与 `tokens/material-easing-duration.json`;`tokens/spring-curves.json` 的 `durationMs` 与 `linear` 是派生值,不要把派生值说成 Google 官方数据。

## 配方速查表

| # | 分类 | id | 名称 | 典型场景 | 依赖 |
| --- | --- | --- | --- | --- | --- |
| 01 | 按钮 | `button-arrow` | 箭头滑移按钮 | 查看详情、下一步、阅读全文 | CSS only |
| 02 | 按钮 | `button-like` | 点赞按钮 | 内容点赞、收藏 | CSS + JS |
| 03 | 按钮 | `button-ripple` | 涟漪按钮 | 主要操作按钮 | CSS + JS |
| 04 | 按钮 | `fluent-command-bar` | Fluent 命令栏 · 溢出展开 | 工具栏里的次要命令收纳 | CSS + JS |
| 05 | 按钮 | `fluent-toggle-switch` | Fluent 开关 · ToggleSwitch | 设置列表里的即时布尔开关 | CSS + JS |
| 06 | 表单 | `fluent-slider` | Fluent 滑块 · 界面缩放 | 界面缩放、音量、亮度等连续数值设置 | CSS + JS |
| 07 | 表单 | `fluent-textbox` | Fluent 文本框 · 浮动标签 | 登录、设置、邀请等单行输入框 | CSS + JS |
| 08 | 加载 | `fluent-loading-button` | Fluent 加载按钮 · 保存状态 | 提交表单 / 保存设置的主操作按钮 | CSS + JS |
| 09 | 加载 | `loader-dots` | 三点脉冲 | 小按钮、输入框内的等待 | CSS only |
| 10 | 加载 | `loader-linear` | 不确定进度条 | 页面顶部或卡片顶部的加载指示 | CSS only |
| 11 | 加载 | `loader-ripple` | 涟漪加载 | AI 思考、语音输入等待 | CSS only |
| 12 | 加载 | `loader-skeleton` | 骨架屏微光 | 卡片、列表首次加载 | CSS only |
| 13 | 加载 | `loader-spinner` | 环形加载 | 页面、卡片的短时加载 | CSS only |
| 14 | 界面切换 | `card-expand` | 卡片展开 · 容器变换 | 列表卡片 → 详情页 | CSS + JS |
| 15 | 界面切换 | `fluent-expander` | Fluent 展开详情 · Expander | 交付说明、账单或设置里的查看详情 | CSS + JS |
| 16 | 界面切换 | `fluent-tabs-ink` | Fluent 标签页 · 滑动指示条 | 同层内容的视图分区：概览 / 动态 / 文件 | CSS + JS |
| 17 | 界面切换 | `tabs-fade-through` | 淡出淡入切换 | 一级页面、底部导航的 Tab | CSS + JS |
| 18 | 界面切换 | `tabs-shared-axis` | 共享轴切换 | 向导、步骤、分页 | CSS + JS |
| 19 | 界面切换 | `win-snap-layouts` | Windows 贴靠布局 · Snap Layouts | Windows 11 风格的窗口整理 / 多任务布局选择 | CSS + JS |
| 20 | 奇想 | `dither-dissolve` | 像素溶解 | 作品图 / 专题封面之间的切换 | CSS + JS |
| 21 | 奇想 | `jelly-grid` | 果冻方格 | 作品集、工作室首页的交互背景 | CSS + JS |
| 22 | 奇想 | `pendulum-switch` | 摆锤切屏 | 两个界面的主题切换、模式切换（白天 / 夜间） | CSS + JS |
| 23 | 奇想 | `pendulum-wave` | 钟摆波 | 创作者主页、播客片尾的「放空」装饰 | CSS + JS |
| 24 | 奇想 | `tape-peel` | 胶带撕开 | 公告、彩蛋、隐藏菜单的揭示 | CSS + JS |
| 25 | 奇想 | `tri-emblem` | 三角徽记 | 奇思妙想的独立产品加载页 | CSS + JS |
| 26 | 奇想 | `tri-shard` | 三角裂幕 | 落地页 / 产品发布的整屏开场 | CSS + JS |
| 27 | 奇想 | `tui-dissolve` | TUI 溶解 | 给 CLI / TUI / 极客工具切换「普通界面」模式 | CSS + JS |
| 28 | 奇想 | `type-flip` | 活字翻牌 | 品牌 / 个人主页的大标题 | CSS + JS |
| 29 | 设计参考 | `settings-ui-reference` | 设置 · UI 设计参考 | 设计评审时演示 Windows 11 / Fluent 2 风格的设置界面质感 | CSS + JS |
| 30 | 音乐播放器 | `music-equalizer` | 均衡器律动 | 播放器中的播放指示 | CSS only |
| 31 | 音乐播放器 | `music-player` | 迷你音乐播放器 | 完整展示一组音乐播放器动效 | CSS + JS |
| 32 | 音乐播放器 | `music-playpause` | 播放 / 暂停切换 | 音频、视频播放器的播放键 | CSS + JS |
| 33 | 音乐播放器 | `music-vinyl` | 黑胶唱片 | 音乐播放器的封面区 | CSS only |
| 34 | 主题 | `fluent-theme-switch` | Fluent 明暗切换 · 云母过渡 | 想用克制过渡替代主题闪切的 Web 应用 | CSS + JS |
| 35 | 主题 | `theme-toggle` | 明暗主题 · 圆形揭示 | 站点或应用的深色/浅色切换 | CSS + JS |

## 配方详情(含可复制片段)

### 01 · 加载 Loading

> 环形、点阵、进度条、骨架屏与扩散涟漪。给不确定的等待一个清晰的进行时。

#### `fluent-loading-button` — Fluent 加载按钮 · 保存状态

一个 Fluent 2 风格的主按钮状态机：点击保存后图标变成旋转细环与「正在保存…」，约 1.2 秒后变绿显示对勾与「已保存」，再自动回到空闲；含读屏状态与减弱动效。

- **何时用**:提交表单 / 保存设置的主操作按钮;用单个按钮呈现默认、忙碌、成功三态的 Fluent 2 风格反馈;需要 aria-busy、role=status 与加载期间不丢焦点的按钮
- **关键词**:加载、loading、button、按钮、loading button、提交、保存、成功、spinner、Fluent 2、Fluent、微软、Windows 11、云母
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/加载/fluent-loading-button/style.css + motion/motion.js + 动效/加载/fluent-loading-button/script.js
- **源文件夹**:[`动效/加载/fluent-loading-button/`](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/fluent-loading-button/README.md)
- **片段文件**:[snippets/fluent-loading-button.html](snippets/fluent-loading-button.html) · 预览:[index.html#fluent-loading-button](index.html#fluent-loading-button)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/fluent-loading-button/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/fluent-loading-button/preview/storyboard.png) · 共 4 帧

```html
<div class="flb" data-flb data-flb-state="idle" style="--flb-accent:#0078d4">
  <button class="flb__button" type="button" data-flb-button aria-busy="false">
    <span class="flb__icon" aria-hidden="true">
      <svg class="flb__glyph flb__glyph--save" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M5 4.5h11.3L20 8.2v11.3H5Z"/><path d="M8.2 4.5v5.2h7V4.5M8.2 19.5v-5.7h7.6v5.7"/></svg>
      <span class="flb__spinner"></span>
      <svg class="flb__glyph flb__glyph--check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M5 12.6l4.3 4.3L19 7.2"/></svg>
    </span>
    <span class="flb__label" data-flb-label>保存更改</span>
  </button>
  <p class="flb__sr" role="status" aria-live="polite" data-flb-status></p>
</div>
```

- **可调参数**:`--flb-accent`(默认 `#0078d4`):空闲 / 加载中的按钮填充色，也用于托盘底纹。;`--flb-ok`(默认 `#107c10`):成功状态的语义绿。;`--flb-min-width`(默认 `172px`):按钮最小宽度；给最长文案留出稳定空间，避免状态切换时跳宽。
- **无障碍**:原生 button[type=button] 支持 Enter / Space，完整文案为可访问名称；loading 时 aria-busy=true，忙碌与成功使用 aria-disabled=true 保留焦点并拦截重复点击；隐藏 role=status aria-live=polite 播报正在保存与已保存；2px 主题对比焦点外框；图标与 spinner 对读屏隐藏。
- **减弱动效**:prefers-reduced-motion: reduce 时按钮 / 图标 / spinner 过渡压缩到 0.001ms，按下不再位移，spinner 停止旋转（保留静态细环），状态文字与读屏播报继续推进；本地加载 / 成功计时保留。
- **补充说明**:根容器 [data-flb]，状态由 data-flb-state 的 idle / loading / success 驱动；脚本自动初始化所有实例，动态插入后可调用 window.FluentLoadingButton.init()。 加载与成功为本地定时模拟（LOADING_MS = 1200、SUCCESS_MS = 1400，可在 script.js 顶部修改），不发送网络请求、不保存数据。 忙碌与成功使用 aria-disabled 而非原生 disabled，保持键盘焦点；脚本会忽略忙碌 / 成功期间的再次点击。 带视觉隐藏的 role=status 区域播报状态；未使用固定 id，同页可多实例，每个实例计时器独立。 若接入真实异步请求，可保留 CSS，自行管理 data-flb-state、文案与 ARIA，再用自己的 Promise 驱动状态切换。
- **来源说明**:原创 Fluent 2 风格加载按钮，非微软官方，未复制 Fluent UI 源码；按钮比例、状态反馈与时长参考 Fluent 2 Design 与 Fluent UI React v9 motion tokens。加载 / 成功仅为本地状态演示，不代表真实网络请求。

#### `loader-dots` — 三点脉冲

三个圆点错峰上浮,轻盈、紧凑,适合空间很小的加载提示。

- **何时用**:小按钮、输入框内的等待;聊天里「正在输入」;与其他文案并排的轻量加载
- **关键词**:加载、loading、dots、三点、脉冲、等待
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/加载/loader-dots/`](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-dots/README.md)
- **片段文件**:[snippets/loader-dots.html](snippets/loader-dots.html) · 预览:[index.html#loader-dots](index.html#loader-dots)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-dots/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-dots/preview/storyboard.png) · 共 3 帧

```html
<span class="ml-dots" role="status" aria-label="加载中">
  <i></i><i></i><i></i>
</span>
```

- **可调参数**:`--ml-dots-size`(默认 `10px`):单个圆点的直径。;`--ml-dots-gap`(默认 `6px`):圆点间距。;`--ml-dots-color`(默认 `var(--ml-color-primary)`):圆点颜色。;`--ml-dots-duration`(默认 `1.05s`):单次脉冲周期。
- **无障碍**:role="status" + aria-label="加载中";若旁边已有可见的加载文案,可把 aria-label 改成相同文字。
- **减弱动效**:停止上浮,三点以较低亮度静态显示。
- **来源说明**:原创配方。

#### `loader-linear` — 不确定进度条

两段光条在轨道里错峰穿行,不知道要等多久时,先让人知道系统在动。

- **何时用**:页面顶部或卡片顶部的加载指示;列表刷新;文件处理等不确定任务
- **关键词**:加载、loading、progress、进度条、线性、不确定进度
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/加载/loader-linear/`](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-linear/README.md)
- **片段文件**:[snippets/loader-linear.html](snippets/loader-linear.html) · 预览:[index.html#loader-linear](index.html#loader-linear)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-linear/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-linear/preview/storyboard.png) · 共 3 帧

```html
<div class="ml-linear-progress" role="progressbar" aria-label="加载中"></div>
```

- **可调参数**:`--ml-linear-width`(默认 `240px`):轨道宽度。;`--ml-linear-height`(默认 `4px`):轨道高度。;`--ml-linear-color`(默认 `var(--ml-color-primary)`):进度条颜色。
- **无障碍**:role="progressbar" + aria-label="加载中";确定进度时请改用原生 <progress> 或设置 aria-valuenow。
- **减弱动效**:停用循环动画,两段光条静止成一个稳定的进度占位。
- **来源说明**:原创实现,结构参考 Material LinearProgressIndicator 的不确定性进度条。

#### `loader-ripple` — 涟漪加载

三圈同心涟漪依次扩散,像声纳,也像一次安静的思考。

- **何时用**:AI 思考、语音输入等待;需要更柔和气质的加载场景;较大的空状态占位
- **关键词**:加载、loading、ripple、涟漪、声纳、AI、等待
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/加载/loader-ripple/`](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-ripple/README.md)
- **片段文件**:[snippets/loader-ripple.html](snippets/loader-ripple.html) · 预览:[index.html#loader-ripple](index.html#loader-ripple)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-ripple/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-ripple/preview/storyboard.png) · 共 3 帧

```html
<span class="ml-ripple-loader" role="status" aria-label="加载中">
  <i></i><i></i><i></i>
</span>
```

- **可调参数**:`--ml-ripple-loader-size`(默认 `72px`):外圈直径。;`--ml-ripple-loader-color`(默认 `var(--ml-color-primary)`):涟漪颜色。
- **无障碍**:role="status" + aria-label="加载中"。
- **减弱动效**:涟漪改为三圈静态的同心环,不扩散。
- **来源说明**:原创配方。

#### `loader-skeleton` — 骨架屏微光

几条灰色占位块上,一抹微光缓缓扫过。内容还没到,布局已经先站好了。

- **何时用**:卡片、列表首次加载;在内容到达前稳定布局;与真实内容形状接近的占位
- **关键词**:加载、loading、skeleton、骨架屏、shimmer、占位
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/加载/loader-skeleton/`](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-skeleton/README.md)
- **片段文件**:[snippets/loader-skeleton.html](snippets/loader-skeleton.html) · 预览:[index.html#loader-skeleton](index.html#loader-skeleton)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-skeleton/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-skeleton/preview/storyboard.png) · 共 3 帧

```html
<div class="ml-skeleton" role="status" aria-label="内容加载中">
  <span class="ml-skeleton__line ml-skeleton__line--title"></span>
  <span class="ml-skeleton__line"></span>
  <span class="ml-skeleton__line" style="width: 92%"></span>
  <span class="ml-skeleton__line ml-skeleton__line--short"></span>
</div>
```

- **可调参数**:`--ml-skeleton-width`(默认 `280px`):骨架屏最大宽度。;`--ml-skeleton-gap`(默认 `10px`):行间距。;`--ml-skeleton-line-height`(默认 `12px`):普通行高。
- **无障碍**:容器 role="status" + aria-label="内容加载中";加载完成后用真实内容替换并移除 status。
- **减弱动效**:去掉流光,保留静态的灰色占位条。
- **来源说明**:原创配方。

#### `loader-spinner` — 环形加载

Material 3 风格的不确定进度环:整体旋转,弧线同时伸缩,像一次平稳的呼吸。

- **何时用**:页面、卡片的短时加载;按钮内加载状态;不确定何时结束的等待
- **关键词**:加载、loading、spinner、转圈、进度环、等待
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/加载/loader-spinner/`](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-spinner/README.md)
- **片段文件**:[snippets/loader-spinner.html](snippets/loader-spinner.html) · 预览:[index.html#loader-spinner](index.html#loader-spinner)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-spinner/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%8A%A0%E8%BD%BD/loader-spinner/preview/storyboard.png) · 共 3 帧

```html
<svg class="ml-spinner" viewBox="0 0 48 48" role="progressbar" aria-label="加载中">
  <circle class="ml-spinner__track" cx="24" cy="24" r="20"></circle>
  <circle class="ml-spinner__arc" cx="24" cy="24" r="20"></circle>
</svg>
```

- **可调参数**:`--ml-spinner-size`(默认 `44px`):整体直径。;`--ml-spinner-width`(默认 `4`):SVG 描边宽度。;`--ml-spinner-color`(默认 `var(--ml-color-primary)`):圆环颜色。;`--ml-spinner-duration`(默认 `1.4s`):旋转一圈与弧线伸缩的周期。
- **无障碍**:SVG 带 role="progressbar" 与 aria-label="加载中";请按场景换成更具体的文案。
- **减弱动效**:停止旋转,弧线改为 2.4s 的明暗呼吸,加载状态仍然可见。
- **来源说明**:原创实现,样式参考 Material 3 CircularProgressIndicator 的旋转 + 伸缩结构。

### 02 · 按钮 Buttons

> 按压涟漪、箭头滑移、点赞回弹。反馈明确,但不过分抢戏。

#### `button-arrow` — 箭头滑移按钮

悬停或聚焦时,旧箭头滑出、新箭头从另一侧滑入,暗示「继续前进」。

- **何时用**:查看详情、下一步、阅读全文;卡片或首屏的行动号召;悬停细节的轻量加分项
- **关键词**:按钮、button、arrow、箭头、悬停、hover、滑移、CTA
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/按钮/button-arrow/`](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-arrow/README.md)
- **片段文件**:[snippets/button-arrow.html](snippets/button-arrow.html) · 预览:[index.html#button-arrow](index.html#button-arrow)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-arrow/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-arrow/preview/storyboard.png) · 共 2 帧

```html
<button class="ml-button ml-button--outline ml-arrow-button" type="button">
  <span>查看详情</span>
  <span class="ml-arrow-button__icons" aria-hidden="true">
    <svg viewBox="0 0 20 20"><path d="M3.5 10h12.5M11 4.5l5.5 5.5L11 15.5"></path></svg>
    <svg viewBox="0 0 20 20"><path d="M3.5 10h12.5M11 4.5l5.5 5.5L11 15.5"></path></svg>
  </span>
</button>
```

- **可调参数**:`--ml-button-bg`(默认 `var(--ml-color-surface)`):按钮底色。;`--ml-button-fg`(默认 `var(--ml-color-ink)`):文字与箭头颜色。
- **无障碍**:两层箭头都在 aria-hidden 容器内,读屏只读按钮文字;悬停效果在 focus-visible 时同样触发。
- **减弱动效**:所有过渡缩短为 1ms,箭头直接切换位置。
- **来源说明**:原创配方。

#### `button-like` — 点赞按钮

心心填色、轻轻回弹,再扩散一圈细环;计数自动 +1 / -1,取消时也收得干净。

- **何时用**:内容点赞、收藏;音乐播放器里的「喜欢」;需要即时情绪反馈的开关
- **关键词**:按钮、button、like、点赞、喜欢、heart、收藏、toggle
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/按钮/button-like/`](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-like/README.md)
- **片段文件**:[snippets/button-like.html](snippets/button-like.html) · 预览:[index.html#button-like](index.html#button-like)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-like/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-like/preview/storyboard.png) · 共 4 帧

```html
<button class="ml-like" type="button" aria-pressed="false" aria-label="喜欢" data-ml-like>
  <span class="ml-like__icon" aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M12 20.4 4.6 13.4C-.8 8.2 4.6.7 10.4 5.8L12 7.2l1.6-1.4c5.8-5.1 11.2 2.4 5.8 7.6z"></path></svg>
  </span>
  <span class="ml-like__count" data-ml-like-count>128</span>
</button>
```

- **可调参数**:`--ml-like-color`(默认 `var(--ml-like-color)`):已喜欢状态的颜色。
- **无障碍**:aria-pressed 表达开关状态;aria-label="喜欢";数字来自可见文本,自动递增/递减。可在按钮文案里提供具体对象名。
- **减弱动效**:不播放回弹与圆环,只切换填充色、aria-pressed 和计数。
- **来源说明**:原创配方。

#### `button-ripple` — 涟漪按钮

从指尖落下的位置扩散出一圈光,配合按下时的弹簧回缩,把点击做实。

- **何时用**:主要操作按钮;表单提交;任何需要明确按压反馈的按钮
- **关键词**:按钮、button、ripple、涟漪、点击、按压、反馈
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/按钮/button-ripple/`](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-ripple/README.md)
- **片段文件**:[snippets/button-ripple.html](snippets/button-ripple.html) · 预览:[index.html#button-ripple](index.html#button-ripple)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-ripple/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/button-ripple/preview/storyboard.png) · 共 4 帧

```html
<button class="ml-button" type="button" data-ml-ripple>开始创作</button>
```

- **可调参数**:`--ml-button-bg`(默认 `var(--ml-color-primary)`):按钮底色。;`--ml-button-fg`(默认 `var(--ml-color-on-primary)`):文字与图标颜色。;`--ml-ripple-color`(默认 `currentColor`):涟漪颜色。
- **无障碍**:保留原生 <button> 与可见文字;有 focus-visible 焦点圈;涟漪容器带 aria-hidden。
- **减弱动效**:不生成涟漪,保留按下回缩与焦点样式。
- **来源说明**:原创实现,参考 Material Ripple / state layer 的按压反馈思路。

#### `fluent-command-bar` — Fluent 命令栏 · 溢出展开

一个可展开的 Fluent 2 命令栏：点 ⋯ 后，复制、固定、删除三个命令依次滑出，按钮错峰淡入；再点收起，只留下一个更多按钮。

- **何时用**:工具栏里的次要命令收纳;列表项 / 卡片的行内操作：复制、固定、删除
- **关键词**:按钮、command bar、commandbar、命令栏、工具栏、溢出、更多、操作、Fluent 2、Fluent、Windows 11、展开、stagger
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/按钮/fluent-command-bar/style.css + motion/motion.js + 动效/按钮/fluent-command-bar/script.js
- **源文件夹**:[`动效/按钮/fluent-command-bar/`](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/fluent-command-bar/README.md)
- **片段文件**:[snippets/fluent-command-bar.html](snippets/fluent-command-bar.html) · 预览:[index.html#fluent-command-bar](index.html#fluent-command-bar)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/fluent-command-bar/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/fluent-command-bar/preview/storyboard.png) · 共 3 帧

```html
<div class="fcb" data-fcb data-open="false" style="--fcb-accent:#0078d4">
  <button class="fcb__more" type="button" aria-expanded="false" aria-controls="fcb-actions" aria-label="更多命令" data-fcb-toggle>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg>
  </button>
  <div class="fcb__actions" id="fcb-actions" inert data-fcb-actions>
    <button class="fcb__item" type="button" data-fcb-item style="--i:0" aria-label="复制">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span>复制</span>
    </button>
    <button class="fcb__item" type="button" data-fcb-item style="--i:1" aria-label="固定">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4h6l-1 6 3 3H7l3-3-1-6Z"/><path d="M12 13v7"/></svg><span>固定</span>
    </button>
    <button class="fcb__item fcb__item--danger" type="button" data-fcb-item style="--i:2" aria-label="删除">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V5h6v2M6 7l1 12h10l1-12M10 11v5M14 11v5"/></svg><span>删除</span>
    </button>
  </div>
</div>
```

- **可调参数**:`--fcb-accent`(默认 `#0078d4`):更多按钮展开时的强调色与焦点外框。
- **无障碍**:原生 button；更多按钮带 aria-expanded、aria-controls、aria-label="更多命令"；命令按钮带可见文案与可访问名称；方向键/Enter/Space 为原生按钮行为，Tab 可依次访问；关闭时 actions 为 inert；Esc 关闭并把焦点还给更多按钮；2px 强调色焦点外框；图标 aria-hidden。
- **减弱动效**:prefers-reduced-motion: reduce 或 data-fcb-motion="off" 时宽度、位移、透明度与错峰延迟都压到即时；命令照常显示 / 隐藏，ARIA 与 inert 状态不变。
- **补充说明**:根容器 [data-fcb]；aria-expanded / data-open 同步，actions 关闭时 inert；动态插入可调用 window.FluentCommandBar.init()。 点 ⋯ 展开：宽度 260ms，命令按钮错峰（每项 45ms）滑入淡入；再点、Esc、点击外部或点任一命令都会收起。 多个实例时请修改 aria-controls 与 actions 的 id（示例 fcb-actions）避免重复。
- **来源说明**:原创 Fluent 2 风格命令栏，非微软官方；展开节奏、圆角与错峰动画参考 Fluent 2 与 Fluent UI React v9 motion tokens（200–300ms curveDecelerateMax）。

#### `fluent-toggle-switch` — Fluent 开关 · ToggleSwitch

一个 Fluent 2 风格的设置行开关：整行可点，胶囊轨道与 12px thumb 在 200ms 内滑到另一侧，状态文字同步切换；支持键盘与减弱动效。

- **何时用**:设置列表里的即时布尔开关;专注模式 / 自动更新 / 透明效果等开关项;需要完整 role=switch 语义与键盘操作的 Fluent 2 风格控件
- **关键词**:按钮、button、switch、toggle、toggleswitch、Fluent 2、Fluent、微软、Windows 11、开关、切换、滑动、云母
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/按钮/fluent-toggle-switch/style.css + motion/motion.js + 动效/按钮/fluent-toggle-switch/script.js
- **源文件夹**:[`动效/按钮/fluent-toggle-switch/`](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/fluent-toggle-switch/README.md)
- **片段文件**:[snippets/fluent-toggle-switch.html](snippets/fluent-toggle-switch.html) · 预览:[index.html#fluent-toggle-switch](index.html#fluent-toggle-switch)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/fluent-toggle-switch/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E6%8C%89%E9%92%AE/fluent-toggle-switch/preview/storyboard.png) · 共 4 帧

```html
<div class="ftsw" data-ftsw data-ftsw-motion="on" style="--ftsw-accent:#0078d4">
  <button class="ftsw__control" type="button" role="switch" aria-checked="true" aria-label="专注模式" data-ftsw-control>
    <span class="ftsw__label">专注模式</span>
    <span class="ftsw__track" aria-hidden="true"><span class="ftsw__thumb"></span></span>
  </button>
  <span class="ftsw__sr" role="status" data-ftsw-state>已开启</span>
</div>
```

- **可调参数**:`--ftsw-accent`(默认 `#0078d4`):开启状态与状态点使用的强调色。;`--ftsw-max-width`(默认 `440px`):整行卡片的宽度上限；空间不足时随容器流式收缩。;`--ftsw-duration`(默认 `200ms`):thumb 位移与颜色过渡时长。;`data-ftsw-motion`(默认 `on`):设为 off 时 CSS 层的过渡全部即时完成。
- **无障碍**:整行是原生 button[role=switch] 并带 aria-label；aria-checked 实时同步；Enter / Space 原生触发；可见状态文字为 aria-hidden 避免重复播报；2px 强调色焦点外框；装饰性轨道与圆点隐藏。
- **减弱动效**:prefers-reduced-motion: reduce 时过渡时长压到 0.001ms，thumb 立即到位，状态切换仍正确；根容器 data-ftsw-motion="off" 也可强制即时。
- **补充说明**:根容器 [data-ftsw] 即全部范围；脚本自动初始化页面内所有实例，动态插入后可调用 window.FluentSwitch.init()。 aria-checked 是唯一状态源：初始化时脚本据此同步可见的状态文字（已开启 / 已关闭）。 支持同页多个实例：无固定 id，每个实例独立切换；深色模式用祖先或根容器的 data-theme=dark。 动画完全由 CSS 承担（200ms thumb 位移、颜色与状态点同步），脚本只负责状态与文案；不需要计时器。
- **来源说明**:原创 Fluent 2 风格开关，非微软官方，未复制 Fluent UI 源码；40×20 轨道、12px thumb 与 durationNormal 200ms / curveDecelerateMax 等节奏参考 Fluent UI React v9 与 Fluent 2 设计资料。

### 03 · 主题 Theme

> 日月图标弹簧切换,再加一个从指尖扩散的圆形揭示,让换肤成为值得期待的小事。

#### `fluent-theme-switch` — Fluent 明暗切换 · 云母过渡

整块昼夜场景就是按钮：点击后蓝粉白昼渐变为深蓝紫夜空，星点浮现、月牙轻落到位，右下角迷你开关同步滑到右侧；原创 Fluent 风格，非微软官方动画。

- **何时用**:想用克制过渡替代主题闪切的 Web 应用;需要展示浅色 / 深色外观切换的演示或设置面板;想要独立自包含的 Fluent 2 风格主题切换组件
- **关键词**:主题、theme、theme switch、dark mode、light mode、深色模式、明暗切换、暗色、云母、Fluent 2、Fluent、微软、Windows 11、原创动画
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/主题/fluent-theme-switch/style.css + motion/motion.js + 动效/主题/fluent-theme-switch/script.js
- **源文件夹**:[`动效/主题/fluent-theme-switch/`](%E5%8A%A8%E6%95%88/%E4%B8%BB%E9%A2%98/fluent-theme-switch/README.md)
- **片段文件**:[snippets/fluent-theme-switch.html](snippets/fluent-theme-switch.html) · 预览:[index.html#fluent-theme-switch](index.html#fluent-theme-switch)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E4%B8%BB%E9%A2%98/fluent-theme-switch/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E4%B8%BB%E9%A2%98/fluent-theme-switch/preview/storyboard.png) · 共 3 帧

```html
<div class="ftheme" data-ftheme data-mode="light" data-ftheme-motion="on" style="--ftheme-accent:#0078d4">
  <button class="ftheme__switch" type="button" role="switch" aria-checked="false" aria-label="深色模式" data-ftheme-switch>
    <span class="ftheme__scene ftheme__scene--day" aria-hidden="true"></span>
    <span class="ftheme__scene ftheme__scene--night" aria-hidden="true">
      <span class="ftheme__moon"></span>
      <span class="ftheme__stars"></span>
    </span>
    <span class="ftheme__badge" data-ftheme-badge aria-hidden="true">浅色模式</span>
    <span class="ftheme__track" aria-hidden="true"><span class="ftheme__thumb"></span></span>
  </button>
</div>
```

- **可调参数**:`--ftheme-accent`(默认 `#0078d4`):开关开启时的强调色。;`--ftheme-max-width`(默认 `460px`):卡片最大宽度；更窄时随容器收缩，≤380px 进入紧凑排版。;`--ftheme-duration`(默认 `320ms`):整卡夜色遮罩、夜幕、月牙、文字与边框的过渡时长。;`--ftheme-switch-duration`(默认 `200ms`):开关 thumb 位移与轨道颜色时长。;`data-ftheme-motion`(默认 `on`):设为 off 时所有过渡立即完成。
- **无障碍**:开关是原生 button[role=switch] 并带 aria-label="深色模式"，aria-checked 实时同步；Enter / Space 原生触发；预览、花瓣、星月、角标整体 aria-hidden；2px 强调色焦点外框（开关有独立 44×36 点击框）；昼夜文字均使用高对比中性色并通过 320ms 颜色过渡衔接。
- **减弱动效**:prefers-reduced-motion: reduce 时所有颜色、透明度与位移过渡都压缩到 0.001ms，夜色与白昼直接切换、月牙即现，状态与角标仍正确；根容器 data-ftheme-motion="off" 同样即时。
- **补充说明**:根容器 [data-ftheme]；aria-checked 是唯一状态源，脚本据此同步 data-mode（light/dark）与预览角标；无固定 id，可同页多实例。 组件只切换自身卡片的明暗，不改 html 的 data-theme，也不影响宿主其他区域；接入真实站点时请在自己的状态回调里同步全局主题。 原创动画声明：公开 Fluent 2 文档与 Windows 11 常规行为中没有可核实的官方深色切换过渡；本组件为原创 Fluent 风格实现，不是微软官方动画或复刻。 静态初始化后自动运行所有实例，动态插入可调用 window.FluentThemeSwitch.init()；深色模式颜色不依赖宿主 data-theme，由根容器 data-mode 控制。
- **来源说明**:原创 Fluent 2 风格明暗切换动画，非微软官方，未复制 Fluent UI / Windows 源码；公开 Fluent 2 文档未见官方深色切换过渡规范。320ms 为配方自选，200ms/150ms 与曲线参考 Fluent UI React v9 motion tokens 与 Fluent 2 Design。

#### `theme-toggle` — 明暗主题 · 圆形揭示

太阳与月亮在按钮里弹簧交替;整个页面从点击位置圆形揭开新主题,像拉开一扇窗。

- **何时用**:站点或应用的深色/浅色切换;设置页的主题开关;想给换肤一点仪式感的场景
- **关键词**:主题、theme、dark、light、暗色、深色、浅色、明暗、view-transition、圆形揭示、toggle
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/主题/theme-toggle/`](%E5%8A%A8%E6%95%88/%E4%B8%BB%E9%A2%98/theme-toggle/README.md)
- **片段文件**:[snippets/theme-toggle.html](snippets/theme-toggle.html) · 预览:[index.html#theme-toggle](index.html#theme-toggle)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E4%B8%BB%E9%A2%98/theme-toggle/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E4%B8%BB%E9%A2%98/theme-toggle/preview/storyboard.png) · 共 3 帧

```html
<button class="ml-theme-toggle" type="button" data-ml-theme-toggle aria-pressed="false" aria-label="切换深浅色主题">
    <svg class="ml-theme-toggle__icon ml-theme-toggle__icon--sun" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.3"></circle>
      <g class="ml-theme-toggle__rays">
        <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"></path>
      </g>
    </svg>
    <svg class="ml-theme-toggle__icon ml-theme-toggle__icon--moon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.3 14.4A8.6 8.6 0 0 1 9.6 3.7a8.6 8.6 0 1 0 10.7 10.7Z"></path>
    </svg>
</button>
```

- **可调参数**:`--ml-theme-toggle-size`(默认 `46px`):按钮直径。;`--ml-ease-emphasized`(默认 `cubic-bezier(0.2, 0, 0, 1)`):圆形揭示的缓动。
- **无障碍**:aria-pressed 随主题同步;aria-label 使用静态的「切换深浅色主题」;日月图标 aria-hidden。
- **减弱动效**:跳过 View Transition 与旋转缩放,直接切换主题和图标。
- **补充说明**:点击后脚本把 <html> 的 data-theme 设成 dark 或 light;请用 [data-theme="dark"] 定义你的暗色变量,本库默认调色板已内置一套。 想记住用户选择:在任意一个开关上加 data-ml-theme-persist;脚本会读写 localStorage 的 ml-theme 键。 圆形揭示使用 View Transitions API;不支持或 prefers-reduced-motion 时直接切换主题。
- **来源说明**:原创配方;View Transitions API 圆形揭示为通用 Web 技术,Material 3 的 easing token 用于曲线。

### 04 · 界面切换 Transitions

> 把 Material 的三种代表性转场做成网页配方:淡出淡入、共享轴与容器变换。

#### `card-expand` — 卡片展开 · 容器变换

一张卡片在点击后展开成详情层:同一个小卡片变成大面板,内容位置连续,视线不用重新寻找。

- **何时用**:列表卡片 → 详情页;专辑封面 → 播放详情;任何「从这一块展开」的体验
- **关键词**:界面切换、transition、container transform、容器变换、shared element、卡片展开、详情、view-transition、modal
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/界面切换/card-expand/`](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/card-expand/README.md)
- **片段文件**:[snippets/card-expand.html](snippets/card-expand.html) · 预览:[index.html#card-expand](index.html#card-expand)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/card-expand/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/card-expand/preview/storyboard.png) · 共 3 帧

```html
<div class="ml-expand" data-ml-expand>
  <article class="ml-expand-card" data-ml-expand-card>
    <div class="ml-expand-art ml-expand-card__art" aria-hidden="true"></div>
    <div class="ml-expand-card__body">
      <p class="ml-expand-card__eyebrow">FEATURED · 01</p>
      <h3 class="ml-expand-card__title">夜航电台</h3>
      <p class="ml-expand-card__text">给深夜留一束不吵的光。</p>
      <button class="ml-button ml-button--outline ml-button--small" type="button" data-ml-expand-open="ml-expand-demo-detail">展开卡片</button>
    </div>
  </article>
  <div class="ml-expand-detail" id="ml-expand-demo-detail" data-ml-expand-detail hidden>
    <div class="ml-expand-detail__backdrop" data-ml-expand-close></div>
    <div class="ml-expand-detail__panel" data-ml-expand-panel role="dialog" aria-modal="true" aria-labelledby="ml-expand-demo-title" tabindex="-1">
      <button class="ml-expand-detail__close" type="button" data-ml-expand-close aria-label="关闭详情">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"></path></svg>
      </button>
      <div class="ml-expand-art ml-expand-detail__art" aria-hidden="true"></div>
      <p class="ml-expand-card__eyebrow">FEATURED · 01</p>
      <h3 class="ml-expand-detail__title" id="ml-expand-demo-title">夜航电台</h3>
      <p class="ml-expand-detail__lead">给深夜留一束不吵的光。</p>
      <p class="ml-expand-detail__text">一张为夜晚准备的概念歌单:低速的鼓点、远处的合成器,还有一点点海风。十二首歌,陪你从午夜走到天亮。</p>
      <ul class="ml-expand-detail__tags">
        <li>夜晚</li>
        <li>电台</li>
        <li>轻电子</li>
      </ul>
    </div>
  </div>
</div>
```

- **可调参数**:`--ml-ease-emphasized`(默认 `cubic-bezier(0.2, 0, 0, 1)`):容器形变的缓动。
- **无障碍**:详情层 role="dialog" + aria-modal="true" + aria-labelledby;打开后聚焦面板,Tab 在面板内循环,Esc / 点击遮罩 / 关闭按钮都可关闭,关闭后焦点回到触发按钮。
- **减弱动效**:跳过形变与淡入,立即显示或隐藏详情层。
- **补充说明**:data-ml-expand-open="<详情容器 id>" 指向要展开的详情层;data-ml-expand-card 是形态的起点,data-ml-expand-panel 是终点。 优先用 View Transitions API 让卡片快照形变到面板;不支持时降级为从下向上的弹簧淡入。 同页面需要多个可展开卡片时,请复制片段并保证每个详情层的 id 唯一。
- **来源说明**:原创网页实现,思路参考 Material 3 的 container transform 模式;形变使用浏览器原生 View Transitions API。

#### `fluent-expander` — Fluent 展开详情 · Expander

一张 Fluent 2 风格的展开详情卡：点标题后 chevron 翻转，内容从 0 高度以 300ms 平滑展开并淡入；支持键盘、inert 与减弱动效。

- **何时用**:交付说明、账单或设置里的查看详情;默认收起次要说明、按需展开的详情卡;需要平滑高度动画与完整 aria-expanded 语义的 Fluent 2 风格组件
- **关键词**:界面切换、expander、accordion、disclosure、details、展开、详情、折叠、Fluent 2、Fluent、微软、Windows 11、云母、chevron
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/界面切换/fluent-expander/style.css + motion/motion.js + 动效/界面切换/fluent-expander/script.js
- **源文件夹**:[`动效/界面切换/fluent-expander/`](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/fluent-expander/README.md)
- **片段文件**:[snippets/fluent-expander.html](snippets/fluent-expander.html) · 预览:[index.html#fluent-expander](index.html#fluent-expander)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/fluent-expander/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/fluent-expander/preview/storyboard.png) · 共 4 帧

```html
<div class="fexp" data-fexp data-fexp-motion="on">
  <button class="fexp__head" type="button" id="fexp-trigger" aria-expanded="false" aria-controls="fexp-panel" data-fexp-trigger>
    <span class="fexp__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M7 3.5h7.2L19 8.3v12.2H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z"/><path d="M14 3.7v4.8h4.7M9 12.3h5.3M9 16h3.5"/></svg>
    </span>
    <span class="fexp__titles">
      <span class="fexp__title">交付说明</span>
      <span class="fexp__subtitle">格式、字体与授权范围</span>
    </span>
    <span class="fexp__chevron" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M6 9.5l6 6 6-6"/></svg>
    </span>
  </button>

  <div class="fexp__region" id="fexp-panel" role="region" aria-label="交付说明详情" data-fexp-region inert aria-hidden="true">
    <div class="fexp__clip">
      <div class="fexp__body">
        <div class="fexp__body-inner">
          <p class="fexp__text">包含 3 个页面、深浅两套配色和间距标注。</p>
          <ul class="fexp__tags" aria-label="包含内容">
            <li>3 个页面</li>
            <li>深浅两套</li>
            <li>间距标注</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</div>
```

- **可调参数**:`--fexp-accent`(默认 `#0078d4`):文档图标与其淡底的强调色。;`--fexp-max-width`(默认 `480px`):卡片最大宽度；空间不足时随容器收缩。;`--fexp-duration`(默认 `300ms`):高度展开 / 收起、chevron 旋转与内容位移的时长。;`data-fexp-motion`(默认 `on`):设为 off 时所有过渡即时完成。
- **无障碍**:触发区是原生 button，带 aria-expanded 与 aria-controls；内容区 role=region 并有 aria-label；Enter / Space 可开合；收起后内容区为 inert + aria-hidden=true 且高度为 0，移出焦点和读屏顺序；2px 强调色焦点外框；装饰性图标 aria-hidden。
- **减弱动效**:prefers-reduced-motion: reduce 时高度、chevron 旋转、内容淡入位移全部即时完成，aria-expanded、inert、aria-hidden 仍同步；根容器 data-fexp-motion="off" 同样即时。
- **补充说明**:根容器 [data-fexp]；脚本自动初始化页面内所有实例，动态插入后可调用 window.FluentExpander.init()。 状态源是触发按钮的 aria-expanded；脚本据此同步根容器 data-open、内容区 inert 与 aria-hidden。 多个实例时，把内容区 id（示例 fexp-panel）与按钮 aria-controls 成对改为唯一值；脚本通过 aria-controls 找区域，不依赖固定 id。 高度用 CSS grid-template-rows: 0fr → 1fr 过渡（300ms curveDecelerateMax），无需写死像素；如浏览器过旧只会失去平滑高度变化，开合照常。
- **来源说明**:原创 Fluent 2 风格 Expander，非微软官方，未复制 Fluent UI 源码；300ms curveDecelerateMax、150ms 悬停等节奏参考 Fluent UI React v9 motion tokens 与 Fluent 2 设计资料。

#### `fluent-tabs-ink` — Fluent 标签页 · 滑动指示条

一个可独立复用的 Fluent 2 风格标签页组件：短墨条平滑滑到选中标签下方，旧面板快退、新面板缓入；内置键盘操作与减弱动效。

- **何时用**:同层内容的视图分区：概览 / 动态 / 文件;带 Fluent 2 / Windows 11 风格的设置页与仪表盘二级导航;需要滑动指示条与面板转场的一体化 Tabs 组件
- **关键词**:界面切换、tabs、tablist、tabpanel、Fluent 2、Fluent、微软、Windows 11、微软风格、滑动指示条、墨条、指示器、标签页、亚克力、云母、UI 组件
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/界面切换/fluent-tabs-ink/style.css + motion/motion.js + 动效/界面切换/fluent-tabs-ink/script.js
- **源文件夹**:[`动效/界面切换/fluent-tabs-ink/`](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/fluent-tabs-ink/README.md)
- **片段文件**:[snippets/fluent-tabs-ink.html](snippets/fluent-tabs-ink.html) · 预览:[index.html#fluent-tabs-ink](index.html#fluent-tabs-ink)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/fluent-tabs-ink/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/fluent-tabs-ink/preview/storyboard.png) · 共 4 帧

```html
<div class="ftabs" data-ftabs data-ftabs-motion="on" style="--ft-accent:#0078d4">
  <div class="ftabs__list" role="tablist" aria-label="项目视图" data-ftabs-list>
    <button class="ftabs__tab" type="button" role="tab" id="ftabs-tab-overview" aria-controls="ftabs-panel-overview" aria-selected="true" tabindex="0">概览</button>
    <button class="ftabs__tab" type="button" role="tab" id="ftabs-tab-activity" aria-controls="ftabs-panel-activity" aria-selected="false" tabindex="-1">动态</button>
    <button class="ftabs__tab" type="button" role="tab" id="ftabs-tab-files" aria-controls="ftabs-panel-files" aria-selected="false" tabindex="-1">文件</button>
    <span class="ftabs__ink" aria-hidden="true"></span>
  </div>

  <div class="ftabs__surface">
    <section class="ftabs__panel" id="ftabs-panel-overview" role="tabpanel" aria-labelledby="ftabs-tab-overview">
      <p class="ftabs__eyebrow">Overview</p>
      <h3 class="ftabs__title">把进展摊开来看</h3>
      <p class="ftabs__body">设计、开发与测试共用一条时间线；本周完成 6 项，还有 3 项在推进。</p>
      <p class="ftabs__meta"><span class="ftabs__dot" aria-hidden="true"></span>本周进度 <strong>68%</strong></p>
    </section>

    <section class="ftabs__panel" id="ftabs-panel-activity" role="tabpanel" aria-labelledby="ftabs-tab-activity" hidden>
      <p class="ftabs__eyebrow">Activity</p>
      <h3 class="ftabs__title">每一次改动都有迹可循</h3>
      <p class="ftabs__body">最近 24 小时新增了 4 条评审意见，2 个议题已解决，1 个等你确认。</p>
      <p class="ftabs__meta"><span class="ftabs__dot" aria-hidden="true"></span>最新动态 · 10 分钟前</p>
    </section>

    <section class="ftabs__panel" id="ftabs-panel-files" role="tabpanel" aria-labelledby="ftabs-tab-files" hidden>
      <p class="ftabs__eyebrow">Files</p>
      <h3 class="ftabs__title">需要的那份，就在手边</h3>
      <p class="ftabs__body">3 份文档、2 个原型和本周的会议记录，都按项目收在同一个文件夹里。</p>
      <p class="ftabs__meta"><span class="ftabs__dot" aria-hidden="true"></span>最近编辑 · 刚刚</p>
    </section>
  </div>
</div>
```

- **可调参数**:`--ft-accent`(默认 `#0078d4`):强调色：短墨条与面板内的小标记。;`--ft-max-width`(默认 `560px`):组件最大宽度；容器不足时随宽度流式收缩。;`--ft-indicator-duration`(默认 `300ms`):短墨条滑移时长（默认 durationSlow）。;`--ft-panel-exit`(默认 `100ms`):旧面板退出时长；脚本按实际计算值决定新面板何时出场。;`--ft-panel-enter`(默认 `250ms`):新面板进入时长；脚本按实际计算值清理动画类。;`data-ftabs-motion`(默认 `on`):设为 off 时墨条瞬移、面板同步切换，不播放动效。
- **无障碍**:标准 tablist / tab / tabpanel 语义；roving tabindex，← → ↑ ↓ 循环、Home / End 跳转，焦点随选中移动；原生 button 支持 Enter / Space；键盘焦点时显示 2px 强调色外框；非活动面板用 hidden 移出 Tab 顺序；墨条、圆点为 aria-hidden。
- **减弱动效**:prefers-reduced-motion: reduce 时不播放墨条过渡与面板进退动画，面板同步切换；运行中系统偏好改变也会立即收敛。data-ftabs-motion="off" 可强制即时模式。
- **补充说明**:根容器 [data-ftabs] 即组件的全部范围；脚本自动初始化页面内所有实例，动态插入后可调用 window.FluentTabs.init()。 指示条是 32×3px 的强调色短线，只通过 transform 水平位移；ResizeObserver 在容器宽度变化时无动画地重新居中。 切换时旧面板先以 100ms 淡出并上移 5px、期间保持隐藏，随后新面板用 250ms 从下方 8px 淡入；连点用 token 取消旧计时器。 复制多个实例时，把 ftabs-tab-* 与 ftabs-panel-* 的 id 改为唯一，并同步 aria-controls / aria-labelledby。 深色配色通过祖先或根容器的 data-theme=dark 启用；样式与脚本自包含，不依赖公共运行时。 面板最小高度 124px 是为示例文案调的：560→284px 容器宽度下三个面板同高；换成更长的内容会自动撑开。
- **来源说明**:原创 Fluent 2 风格组件实现，非微软官方；动效时长与缓动参考 Fluent UI React v9 的 motion tokens（durationSlow/Gentle/Faster/Fast 与 curveDecelerateMid/DecelerateMax/AccelerateMax）。

#### `tabs-fade-through` — 淡出淡入切换

离场的内容先淡出并缩小,新内容再淡入放大登场。两者不同时出现,适合没有强关联的页面。

- **何时用**:一级页面、底部导航的 Tab;彼此没有直接关联的内容;轮播式的内容卡片
- **关键词**:界面切换、transition、tabs、fade through、淡出淡入、页面切换、标签页
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/界面切换/tabs-fade-through/`](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/tabs-fade-through/README.md)
- **片段文件**:[snippets/tabs-fade-through.html](snippets/tabs-fade-through.html) · 预览:[index.html#tabs-fade-through](index.html#tabs-fade-through)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/tabs-fade-through/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/tabs-fade-through/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-tabs" data-ml-tabs data-ml-transition="fade-through">
  <div class="ml-tabs__list" role="tablist" aria-label="界面切换示例">
    <button class="ml-tab" type="button" role="tab" id="ft-tab-1" aria-selected="true" aria-controls="ft-panel-1" tabindex="0">发现</button>
    <button class="ml-tab" type="button" role="tab" id="ft-tab-2" aria-selected="false" aria-controls="ft-panel-2" tabindex="-1">动态</button>
    <button class="ml-tab" type="button" role="tab" id="ft-tab-3" aria-selected="false" aria-controls="ft-panel-3" tabindex="-1">收藏</button>
  </div>
  <div class="ml-tabs__panels">
    <section class="ml-tab-panel" id="ft-panel-1" role="tabpanel" aria-labelledby="ft-tab-1">
      <p class="ml-panel-kicker">01 · 发现</p>
      <h3>今天,换一种节奏</h3>
      <p>从你最近的收藏里挑出 12 首适合傍晚的歌,让歌单跟着心情转弯。</p>
    </section>
    <section class="ml-tab-panel" id="ft-panel-2" role="tabpanel" aria-labelledby="ft-tab-2" data-tone="amber" hidden>
      <p class="ml-panel-kicker">02 · 动态</p>
      <h3>新声音,刚刚抵达</h3>
      <p>你关注的 3 位音乐人发布了新作品,第一首已经在路上。</p>
    </section>
    <section class="ml-tab-panel" id="ft-panel-3" role="tabpanel" aria-labelledby="ft-tab-3" data-tone="mint" hidden>
      <p class="ml-panel-kicker">03 · 收藏</p>
      <h3>把喜欢的留在这里</h3>
      <p>收藏、下载和最近播放,都在这一屏里安静地排好队。</p>
    </section>
  </div>
</div>
```

- **可调参数**:`--ml-tabs-min-height`(默认 `190px`):面板区域最小高度,避免切换时页面跳动。;`--ml-tab-panel-height`(默认 `170px`):单个面板最小高度。
- **无障碍**:完整 tablist / tab / tabpanel 语义;aria-selected、roving tabindex;方向键、Home、End 补全键盘操作。
- **减弱动效**:不播放淡出、缩放动画,直接显示目标面板。
- **来源说明**:原创网页实现,转场节奏参考 Material 3 的 fade through 模式(退场 100ms、入场 200ms)。

#### `tabs-shared-axis` — 共享轴切换

新页面从行进方向滑入,旧页面向相反方向退场。有前后顺序的内容,用它才不迷路。

- **何时用**:向导、步骤、分页;有层级或前后关系的页面;同等级 Tab 之间的左右切换
- **关键词**:界面切换、transition、tabs、shared axis、共享轴、滑动、页面切换、标签页
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/界面切换/tabs-shared-axis/`](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/tabs-shared-axis/README.md)
- **片段文件**:[snippets/tabs-shared-axis.html](snippets/tabs-shared-axis.html) · 预览:[index.html#tabs-shared-axis](index.html#tabs-shared-axis)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/tabs-shared-axis/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/tabs-shared-axis/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-tabs" data-ml-tabs data-ml-transition="shared-axis-x">
  <div class="ml-tabs__list" role="tablist" aria-label="界面切换示例">
    <button class="ml-tab" type="button" role="tab" id="sa-tab-1" aria-selected="true" aria-controls="sa-panel-1" tabindex="0">发现</button>
    <button class="ml-tab" type="button" role="tab" id="sa-tab-2" aria-selected="false" aria-controls="sa-panel-2" tabindex="-1">动态</button>
    <button class="ml-tab" type="button" role="tab" id="sa-tab-3" aria-selected="false" aria-controls="sa-panel-3" tabindex="-1">收藏</button>
  </div>
  <div class="ml-tabs__panels">
    <section class="ml-tab-panel" id="sa-panel-1" role="tabpanel" aria-labelledby="sa-tab-1">
      <p class="ml-panel-kicker">01 · 发现</p>
      <h3>今天,换一种节奏</h3>
      <p>从你最近的收藏里挑出 12 首适合傍晚的歌,让歌单跟着心情转弯。</p>
    </section>
    <section class="ml-tab-panel" id="sa-panel-2" role="tabpanel" aria-labelledby="sa-tab-2" data-tone="amber" hidden>
      <p class="ml-panel-kicker">02 · 动态</p>
      <h3>新声音,刚刚抵达</h3>
      <p>你关注的 3 位音乐人发布了新作品,第一首已经在路上。</p>
    </section>
    <section class="ml-tab-panel" id="sa-panel-3" role="tabpanel" aria-labelledby="sa-tab-3" data-tone="mint" hidden>
      <p class="ml-panel-kicker">03 · 收藏</p>
      <h3>把喜欢的留在这里</h3>
      <p>收藏、下载和最近播放,都在这一屏里安静地排好队。</p>
    </section>
  </div>
</div>
```

- **可调参数**:`--ml-tabs-min-height`(默认 `190px`):面板区域最小高度。;`--ml-tab-panel-height`(默认 `170px`):单个面板最小高度。
- **无障碍**:同淡出淡入:完整 ARIA 标签页语义与键盘支持;方向由目标 Tab 相对当前 Tab 的位置自动判断。
- **减弱动效**:不播放滑动与淡入淡出,直接切换面板。
- **来源说明**:原创网页实现,转场思路参考 Material 3 的 shared axis (X) 模式;曲线与时长 token 来自 Material Web。

#### `win-snap-layouts` — Windows 贴靠布局 · Snap Layouts

一块 Windows 11 风格的小桌面：点右上角贴靠按钮弹出毛玻璃布局选择器，选「三栏并排」或「一主两副」，三扇小窗会平滑归位到各自分屏，选「还原叠放」回到错落叠放。

- **何时用**:Windows 11 风格的窗口整理 / 多任务布局选择;需要让平铺面板以曲线缓出归位的场景
- **关键词**:界面切换、snap layouts、贴靠、贴靠布局、Windows 11、窗口、多任务、分屏、Fluent、Fluent 2、布局、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/界面切换/win-snap-layouts/style.css + motion/motion.js + 动效/界面切换/win-snap-layouts/script.js
- **源文件夹**:[`动效/界面切换/win-snap-layouts/`](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/win-snap-layouts/README.md)
- **片段文件**:[snippets/win-snap-layouts.html](snippets/win-snap-layouts.html) · 预览:[index.html#win-snap-layouts](index.html#win-snap-layouts)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/win-snap-layouts/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E7%95%8C%E9%9D%A2%E5%88%87%E6%8D%A2/win-snap-layouts/preview/storyboard.png) · 共 4 帧

```html
<div class="wsn" data-wsn data-layout="stack" data-wsn-open="false" role="group" aria-label="Windows 贴靠布局演示" style="--wsn-accent:#0078d4">
  <div class="wsn__desk">
    <span class="wsn__bloom wsn__bloom--a" aria-hidden="true"></span>
    <span class="wsn__bloom wsn__bloom--b" aria-hidden="true"></span>

    <div class="wsn__win wsn__win--a" aria-hidden="true">
      <span class="wsn__win-title"><i class="wsn__ico wsn__ico--a"></i>文件</span>
      <span class="wsn__lines"><i></i><i></i><i></i></span>
    </div>
    <div class="wsn__win wsn__win--b" aria-hidden="true">
      <span class="wsn__win-title"><i class="wsn__ico wsn__ico--b"></i>笔记</span>
      <span class="wsn__lines"><i></i><i></i><i></i></span>
    </div>
    <div class="wsn__win wsn__win--c" aria-hidden="true">
      <span class="wsn__win-title"><i class="wsn__ico wsn__ico--c"></i>照片</span>
      <span class="wsn__lines"><i></i><i></i><i></i></span>
    </div>

    <button class="wsn__launcher" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="wsn-menu" aria-label="贴靠布局" data-wsn-toggle>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 5v14"/></svg>
    </button>

    <div class="wsn__menu" id="wsn-menu" role="menu" aria-label="选择贴靠布局" data-wsn-menu inert>
      <button class="wsn__option" type="button" role="menuitemradio" aria-checked="false" aria-label="三栏并排" data-wsn-option="tri">
        <span class="wsn__mini wsn__mini--tri" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
      <button class="wsn__option" type="button" role="menuitemradio" aria-checked="false" aria-label="一主两副" data-wsn-option="main">
        <span class="wsn__mini wsn__mini--main" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
      <button class="wsn__option" type="button" role="menuitemradio" aria-checked="true" aria-label="还原叠放" data-wsn-option="stack">
        <span class="wsn__mini wsn__mini--stack" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
    </div>
  </div>
</div>
```

- **可调参数**:`--wsn-accent`(默认 `#0078d4`):保留的强调色变量（当前主要用于声明主题强调）。;`--wsn-max-width`(默认 `380px`):小桌面最大宽度；窗口布局用百分比与 calc 自适应。
- **无障碍**:贴靠按钮与每个布局选项都是原生 button，分别带 aria-label；菜单 role=menu，选项 role=menuitemradio 且 aria-checked 实时标记当前布局；aria-expanded/aria-controls 完整；键盘方向键、Home/End、Esc 可完整操作，关闭时菜单 inert；两个交互控件都有高对比白色焦点外框；窗口内容对读屏隐藏。
- **减弱动效**:prefers-reduced-motion: reduce 或 data-wsn-motion="off" 时菜单弹入与三窗归位的过渡压缩到即时，布局切换和焦点 / ARIA 状态照常。
- **补充说明**:根容器 [data-wsn] 内的桌面本身就是组件；右上角贴靠按钮展开毛玻璃菜单（aria-haspopup=menu / aria-expanded / aria-controls），选项为 menuitemradio 且 aria-checked 跟随当前布局。 三种布局：tri 三栏并排、main 一主两副、stack 错落叠放（初始）；切换时三扇小窗的 left/top/width/height 以 320ms curveDecelerateMax 归位，菜单 220ms 自右上角 scale(.92)+translateY(-6px) 弹入。 键盘：Tab 到贴靠按钮后 Enter/Space 开合；菜单内 ←→↑↓ 与 Home/End 移动焦点，Enter/Space 应用并关闭；Esc 关闭并把焦点还给贴靠按钮；点外部关闭。 小窗为 aria-hidden 的视觉装饰；桌面固定的示例窗口仅用于演示布局，不控制真实应用窗口。多个实例时修改菜单 id（示例 wsn-menu）与 aria-controls。
- **来源说明**:原创 Windows 11 风格 Snap Layouts 小桌面交互，非微软官方、不含 Windows 壁纸或系统图标；320ms curveDecelerateMax / 220ms 菜单弹入等节奏参考 Fluent UI React v9 motion tokens 与 Windows 11 贴靠布局观感。

### 05 · 音乐播放器 Music

> 均衡器、旋转黑胶、播放/暂停图标切换,以及一套组合好的迷你播放器。

#### `music-equalizer` — 均衡器律动

四根小柱各自呼吸,安静地告诉眼睛「此刻正在播放」。

- **何时用**:播放器中的播放指示;歌单里正在播放的那一行;声音类产品的状态装饰
- **关键词**:音乐、music、equalizer、均衡器、EQ、播放中、音频
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/音乐播放器/music-equalizer/`](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-equalizer/README.md)
- **片段文件**:[snippets/music-equalizer.html](snippets/music-equalizer.html) · 预览:[index.html#music-equalizer](index.html#music-equalizer)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-equalizer/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-equalizer/preview/storyboard.png) · 共 3 帧

```html
<span class="ml-equalizer" role="img" aria-label="音频均衡器" data-ml-playing="true">
  <i></i><i></i><i></i><i></i>
</span>
```

- **可调参数**:`--ml-eq-height`(默认 `24px`):整体高度。;`--ml-eq-bar-width`(默认 `4px`):单柱宽度。;`--ml-eq-color`(默认 `var(--ml-color-primary)`):柱体颜色。
- **无障碍**:独立使用时 role="img" + aria-label;装饰性场景请把 aria-label 去掉并加 aria-hidden="true"。
- **减弱动效**:静止为高低错落的几根柱,不循环跳动;暂停时更低。
- **补充说明**:纯 CSS。把 data-ml-playing 改成 "false" 即可暂停并收回低柱。 在 .ml-player 里不需要自己的 data-ml-playing,父级播放状态会自动控制。
- **来源说明**:原创配方。

#### `music-player` — 迷你音乐播放器

把会换标签的黑胶唱片、均衡器、播放/暂停切换、模拟进度和「喜欢」装进同一张卡片。点击播放，唱针落到盘面；点上一首/下一首换歌，唱片中心标签跟着变。

- **何时用**:完整展示一组音乐播放器动效;音乐 App、播客、电台的「正在播放」卡片（含多曲目切换）;作为组合其他单件的参考样板
- **关键词**:音乐、music、player、播放器、迷你播放器、正在播放、now playing、进度条、歌单、playlist、切歌、上一首、下一首、track
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/音乐播放器/music-player/`](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-player/README.md)
- **片段文件**:[snippets/music-player.html](snippets/music-player.html) · 预览:[index.html#music-player](index.html#music-player)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-player/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-player/preview/storyboard.png) · 共 5 帧

```html
<section class="ml-player" data-ml-player data-ml-playing="false" data-ml-duration="42" data-ml-progress="0" aria-label="音乐播放器动效示例">
  <script type="application/json" data-ml-player-tracks>
    [
      {
        "title": "霓虹潮汐",
        "artist": "Lumen Club · 夜间电台",
        "duration": 42,
        "label": "conic-gradient(from 210deg, #ffb35c, #ff5f8f, #6c6bff, #32d4c4, #ffb35c)"
      },
      {
        "title": "雾中慢车",
        "artist": "低空飞行 · 清晨频道",
        "duration": 58,
        "label": "conic-gradient(from 40deg, #5cc8ff, #4e7bff, #7a5cff, #9ad9ff, #5cc8ff)"
      },
      {
        "title": "薄荷卫星",
        "artist": "纸月亮 · 周末精选",
        "duration": 37,
        "label": "conic-gradient(from 120deg, #8ff0c0, #2fc7a4, #6ad6ff, #b5f28a, #8ff0c0)"
      }
    ]
  </script>
  <div class="ml-player__art">
    <div class="ml-vinyl" role="img" aria-label="黑胶唱片 · 霓虹潮汐">
      <span class="ml-vinyl__disc"><span class="ml-vinyl__label"></span></span>
      <span class="ml-vinyl__arm"></span>
    </div>
  </div>
  <div class="ml-player__main">
    <div class="ml-player__head">
      <span class="ml-player__eyebrow" data-ml-player-eyebrow>NOW PLAYING · 01</span>
      <span class="ml-equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    </div>
    <h3 class="ml-player__title" data-ml-player-title aria-live="polite">霓虹潮汐</h3>
    <p class="ml-player__artist" data-ml-player-artist>Lumen Club · 夜间电台</p>
    <div class="ml-player__progress" data-ml-player-progress role="progressbar" aria-label="播放进度" aria-valuemin="0" aria-valuemax="42" aria-valuenow="0">
      <div class="ml-player__track"><span class="ml-player__fill"></span></div>
      <div class="ml-player__times"><span data-ml-player-current>0:00</span><span data-ml-player-duration>0:42</span></div>
    </div>
    <div class="ml-player__controls">
      <button class="ml-player__nav" type="button" data-ml-player-prev aria-label="上一首" title="上一首">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"></path></svg>
      </button>
      <button class="ml-playpause ml-player__toggle" type="button" data-ml-player-toggle aria-pressed="false" aria-label="播放" data-ml-label-play="播放" data-ml-label-pause="暂停">
      <span class="ml-playpause__glyph" aria-hidden="true">
        <span class="ml-playpause__play"></span>
        <span class="ml-playpause__bars"><i></i><i></i></span>
      </span>
      </button>
      <button class="ml-player__nav" type="button" data-ml-player-next aria-label="下一首" title="下一首">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"></path></svg>
      </button>
      <button class="ml-like" type="button" aria-pressed="false" aria-label="喜欢这首歌" data-ml-like>
      <span class="ml-like__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 20.4 4.6 13.4C-.8 8.2 4.6.7 10.4 5.8L12 7.2l1.6-1.4c5.8-5.1 11.2 2.4 5.8 7.6z"></path></svg>
      </span>
      <span class="ml-like__count" data-ml-like-count>128</span>
      </button>
    </div>
  </div>
</section>
```

- **可调参数**:`data-ml-player-tracks`(默认 `内嵌 3 首示例曲目`):内嵌 JSON 歌单（title / artist / duration / label）；2 首以上时显示上一首 / 下一首，并随当前曲目切换唱片中心标签。删掉这段或只留 1 首即回到单曲模式。;`data-ml-duration`(默认 `42`):单曲模式下模拟进度条总时长(秒)；有歌单时改用每首歌的 duration。;`data-ml-progress`(默认 `0`):模拟进度初始位置(秒)。;`--ml-player-fill`(默认 `0%`):由脚本写入的进度填充比例。;`--ml-vinyl-label`(默认 `第一首的渐变`):唱片中心标签背景（可换成专辑封面图）；有歌单时由当前曲目的 label 字段覆盖。
- **无障碍**:播放键 label 随状态切换;进度条 role="progressbar" 的 aria-valuenow 每秒更新;喜欢按钮自带 aria-pressed;上一首 / 下一首带 aria-label;歌曲标题带 aria-live="polite"。
- **减弱动效**:唱片不旋转、唱臂不做过渡,均衡器与图标不做循环或弹簧动画;进度条仍按时间更新但不带流光。
- **补充说明**:点击播放键后,根节点 data-ml-playing 变为 true:唱针落到盘面、黑胶转起来、均衡器跳动、进度与时间前进;暂停时唱针回到唱片外侧。 点「上一首 / 下一首」切歌:标题、歌手、总时长、进度归零与唱片中心标签一起更新;播放中切歌会继续播放。 歌单写在 player 内部的 <script type="application/json" data-ml-player-tracks> 中（title / artist / duration / label）；删掉它则隐藏切歌按钮。 当前是视觉演示用的模拟时间线;接入真实音频时,在 audio 的 play/pause/timeupdate 事件里同步 data-ml-playing 与 --ml-player-fill 即可。 按钮和进度条的可访问名称、aria-pressed、aria-valuenow 由脚本同步。
- **来源说明**:原创组合;组件本身(均衡器、唱片、按钮)都在本库内可单独复用。

#### `music-playpause` — 播放 / 暂停切换

播放三角与暂停双柱在弹簧里交替位置,大小和角度一起呼吸,一次点击就有回应。

- **何时用**:音频、视频播放器的播放键;语音消息、播客控制条;任何播放/暂停切换按钮
- **关键词**:音乐、music、play、pause、播放、暂停、button、toggle
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + motion/motion.js
- **源文件夹**:[`动效/音乐播放器/music-playpause/`](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-playpause/README.md)
- **片段文件**:[snippets/music-playpause.html](snippets/music-playpause.html) · 预览:[index.html#music-playpause](index.html#music-playpause)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-playpause/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-playpause/preview/storyboard.png) · 共 3 帧

```html
<button class="ml-playpause" type="button" aria-pressed="false" aria-label="播放" data-ml-player-toggle data-ml-label-play="播放" data-ml-label-pause="暂停">
  <span class="ml-playpause__glyph" aria-hidden="true">
        <span class="ml-playpause__play"></span>
        <span class="ml-playpause__bars"><i></i><i></i></span>
      </span>
</button>
```

- **可调参数**:`--ml-playpause-size`(默认 `56px`):按钮直径。;`--ml-playpause-bg`(默认 `var(--ml-color-primary)`):按钮底色。;`--ml-playpause-fg`(默认 `var(--ml-color-on-primary)`):图标颜色。
- **无障碍**:原生 button + aria-pressed;data-ml-label-play / data-ml-label-pause 让 aria-label 在「播放」「暂停」间切换。
- **减弱动效**:图标瞬切,不做旋转与缩放过渡。
- **补充说明**:单独使用时点击会切换自己的 aria-pressed、图标和 aria-label。 放进 [data-ml-player] 容器后,点击会切换播放器的 data-ml-playing,并同步所有播放键。
- **来源说明**:原创配方。

#### `music-vinyl` — 黑胶唱片

唱片匀速旋转；不播放时唱臂停在唱片外侧，播放时轻轻落到盘面，暂停时再回到外侧。

- **何时用**:音乐播放器的封面区;播客、电台类产品;唱片、专辑主题的活动页面
- **关键词**:音乐、music、vinyl、黑胶、唱片、专辑、旋转、唱臂、唱针
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css
- **源文件夹**:[`动效/音乐播放器/music-vinyl/`](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-vinyl/README.md)
- **片段文件**:[snippets/music-vinyl.html](snippets/music-vinyl.html) · 预览:[index.html#music-vinyl](index.html#music-vinyl)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-vinyl/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E9%9F%B3%E4%B9%90%E6%92%AD%E6%94%BE%E5%99%A8/music-vinyl/preview/storyboard.png) · 共 3 帧

```html
<div class="ml-vinyl" role="img" aria-label="旋转的黑胶唱片" data-ml-playing="true">
  <span class="ml-vinyl__disc"><span class="ml-vinyl__label"></span></span>
  <span class="ml-vinyl__arm"></span>
</div>
```

- **可调参数**:`--ml-vinyl-size`(默认 `180px`):唱片直径。;`--ml-vinyl-duration`(默认 `16s`):旋转一圈的时间。;`--ml-vinyl-label`(默认 `内置眩彩渐变`):唱片中心的标签配色,可换成单色、渐变或专辑封面图。;`--ml-vinyl-arm-rest / --ml-vinyl-arm-play`(默认 `6deg / -30deg`):唱臂停靠（唱片外侧）与播放（落到盘面）角度。
- **无障碍**:独立使用时 role="img" + aria-label;装饰性场景可改为 aria-hidden="true"。
- **减弱动效**:唱片不旋转,唱臂直接停在停靠或播放位置,不做过渡。
- **补充说明**:纯 CSS。data-ml-playing="true" 时旋转并把唱臂落到盘面；改成 "false" 暂停，唱臂回到唱片外侧。 在 .ml-player 里由父级 data-ml-playing 同步控制,无需自己的属性。 把中心标签换成专辑封面时,可用 background-image 覆盖 --ml-vinyl-label；切换歌曲时改这个变量即可换标签（迷你播放器的歌单会自动切换）。
- **来源说明**:原创配方。

### 06 · 奇想 Playground

> 这一栏收的是古怪的视觉实验：三角裂幕、果冻、翻牌、撕胶带、像素溶解、TUI 溶解、钟摆波与摆锤切屏。适配场景很窄，被记住的机会很大。

#### `dither-dissolve` — 像素溶解

两个用代码画出来的像素场景：暖色的黄昏 DUSK 与冷色的夜潮 TIDE。点一下，8×8 有序抖动的像素块把整幅画一块块溶解成另一幅。

- **何时用**:作品图 / 专题封面之间的切换;独立游戏、复古网页、CRT 主题的转场;把「两种状态」的对比做成一个有质感的按钮
- **关键词**:奇想、playground、像素、pixel、抖动、dither、溶解、dissolve、canvas、复古、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/dither-dissolve/style.css + motion/motion.js + 动效/奇想/dither-dissolve/script.js
- **源文件夹**:[`动效/奇想/dither-dissolve/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/dither-dissolve/README.md)
- **片段文件**:[snippets/dither-dissolve.html](snippets/dither-dissolve.html) · 预览:[index.html#dither-dissolve](index.html#dither-dissolve)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/dither-dissolve/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/dither-dissolve/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-dither" data-ml-dither>
  <div class="ml-dither__frame">
    <canvas class="ml-dither__canvas" role="img" aria-label="像素溶解示例：暖色黄昏 DUSK 与冷色夜潮 TIDE 两个由代码画出的像素场景"></canvas>
    <div class="ml-dither__bar">
      <span class="ml-dither__label" data-ml-dither-label>DUSK · A</span>
      <button class="ml-dither__btn" type="button" data-ml-dither-toggle>溶解 → TIDE</button>
    </div>
  </div>
</div>
```

- **可调参数**:`--ml-dither-height`(默认 `250px`):像素画布的高度。;`--ml-dither-height-mobile`(默认 `268px`):≤600px 宽时的高度。
- **无障碍**:画布 role="img" + 描述性 aria-label；状态标签与按钮文字始终可见；按钮有 focus-visible 与 aria-pressed；像素变化不是唯一的信息来源。
- **减弱动效**:不做逐帧溶解：点按钮立即切换到另一幅画，标签和按钮文字立即更新。
- **补充说明**:两个场景都是逐像素算出来的：DUSK 有渐变天空、太阳、星星、山丘；TIDE 有夜海、月亮、三层波浪。没有加载任何图片。 溶解用 8×8 Bayer 矩阵做阈值：threshold = (Bayer/63)*0.8 + 0.2*(横向/纵向位置)；progress 从 0 到 1 时，像素依次从 A 换成 B。 内部画布像素块约 3–6 个 CSS 像素大小，CSS 用 image-rendering: pixelated 放大，保留像素硬边。 按钮带 aria-pressed；标签 DUSK · A / TIDE · B 会跟着场景切换。
- **来源说明**:原创配方；Canvas 2D + 程序生成的场景 + Bayer 有序抖动；无外部图片。

#### `jelly-grid` — 果冻方格

一块彩色软糖方格。指针滑过时，附近的格子会被吸过去、鼓起、轻轻旋转；按一下，一圈波浪从落点弹开。

- **何时用**:作品集、工作室首页的交互背景;404 / 空状态，让人愿意多停两秒;产品发布页上的「摸一下」彩蛋
- **关键词**:奇想、playground、果冻、jelly、方格、grid、指针、pointer、交互、弹跳、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/jelly-grid/style.css + motion/motion.js + 动效/奇想/jelly-grid/script.js
- **源文件夹**:[`动效/奇想/jelly-grid/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/jelly-grid/README.md)
- **片段文件**:[snippets/jelly-grid.html](snippets/jelly-grid.html) · 预览:[index.html#jelly-grid](index.html#jelly-grid)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/jelly-grid/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/jelly-grid/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-jelly" data-ml-jelly data-cols="9" data-rows="5" role="img" aria-label="一块会随指针流动的果冻方格，按一下会弹起一圈彩色波浪">
  <div class="ml-jelly__grid" aria-hidden="true"></div>
</div>
```

- **可调参数**:`--ml-jelly-c1`(默认 `var(--ml-color-primary)`):蓝色系格子。;`--ml-jelly-c2`(默认 `var(--ml-color-accent)`):橙色系格子。;`--ml-jelly-c3`(默认 `#ffd06b`):黄色系格子。;`--ml-jelly-c4`(默认 `var(--ml-color-mint)`):绿色系格子。
- **无障碍**:容器 role="img" + aria-label 描述这块方格的交互；纯装饰性的格子本身 aria-hidden，不进入 Tab 顺序，也不会劫持键盘。
- **减弱动效**:所有指针跟随与波浪动画停用，只留下一张静止的彩色方格图。
- **补充说明**:data-cols / data-rows 控制网格尺寸（默认 9 × 5），格子由脚本生成，不需要手写 45 个元素。 指针移动用 requestAnimationFrame 合并；transform 使用 --ml-spring-expressive-fast-spatial-* 的弹簧回弹。 触摸屏上按一下同样会弹起波浪；简单点击不会产生任何业务副作用。
- **来源说明**:原创配方；DOM 网格 + CSS transform + 指针对应的 rAF 合并。

#### `pendulum-switch` — 摆锤切屏

一条大摆锤的长线从画面外摆进来，整条线就是画面的分界：线的一侧是原画面，另一侧已经是新画面。线从右往左摆过去，左旧右新；下一次再从左边摆回来，右旧左新。上面只看得见一条长线，靠下才挂着一颗圆锤。

- **何时用**:两个界面的主题切换、模式切换（白天 / 夜间）;产品故事里的「换个视角」章节过渡;给 tab / 卡片切换加一个有物理感的偏爱动作
- **关键词**:奇想、playground、摆锤、pendulum、切屏、切换、transitions、斜线、物理、wipe、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/pendulum-switch/style.css + motion/motion.js + 动效/奇想/pendulum-switch/script.js
- **源文件夹**:[`动效/奇想/pendulum-switch/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/pendulum-switch/README.md)
- **片段文件**:[snippets/pendulum-switch.html](snippets/pendulum-switch.html) · 预览:[index.html#pendulum-switch](index.html#pendulum-switch)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/pendulum-switch/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/pendulum-switch/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-pswing" data-ml-pswing data-current="a">
  <div class="ml-pswing__stage">
    <section class="ml-pswing__screen ml-pswing__screen--a is-current" data-screen="a">
      <div class="ml-pswing__ui">
        <p class="ml-pswing__kicker">CAMPUS DESK · A</p>
        <div class="ml-pswing__head">
          <h4 class="ml-pswing__title">学务总览</h4>
          <span class="ml-pswing__pill">上午 09:30</span>
        </div>
        <p class="ml-pswing__sub">今天有两件事，值得先看一眼。</p>
        <div class="ml-pswing__metrics">
          <div><span>出勤率</span><strong>92%</strong></div>
          <div><span>待办</span><strong>04</strong></div>
          <div><span>新消息</span><strong>3</strong></div>
        </div>
        <ul class="ml-pswing__list">
          <li><i></i><span>08:30</span><p>高等数学 · A201</p><em>已签到</em></li>
          <li><i></i><span>10:00</span><p>光影交互实验 · 创客空间</p><em>待出发</em></li>
          <li><i></i><span>14:30</span><p>班级读书会 · 图书馆</p><em>可旁听</em></li>
        </ul>
      </div>
    </section>
    <section class="ml-pswing__screen ml-pswing__screen--b" data-screen="b" aria-hidden="true">
      <div class="ml-pswing__ui">
        <p class="ml-pswing__kicker">NIGHT LAB · B</p>
        <div class="ml-pswing__head">
          <h4 class="ml-pswing__title">夜间实验场</h4>
          <span class="ml-pswing__pill">19:00 开放</span>
        </div>
        <p class="ml-pswing__sub">把灯调暗，让灵感变得显眼。</p>
        <div class="ml-pswing__metrics">
          <div><span>在线</span><strong>26</strong></div>
          <div><span>实验</span><strong>07</strong></div>
          <div><span>灵感</span><strong>9</strong></div>
        </div>
        <ul class="ml-pswing__list">
          <li><i></i><span>19:30</span><p>光影交互实验</p><em>有声音</em></li>
          <li><i></i><span>20:15</span><p>声音装置开放麦</p><em>可试玩</em></li>
          <li><i></i><span>21:00</span><p>自由创作时间</p><em>还没结束</em></li>
        </ul>
      </div>
    </section>
    <div class="ml-pswing__line" aria-hidden="true">
      <span class="ml-pswing__bob"></span>
    </div>
    <button class="ml-pswing__btn" type="button" data-ml-pswing-toggle>摆到 B</button>
  </div>
  <p class="ml-pswing__sr" data-ml-pswing-sr aria-live="polite">当前显示：学务总览。点击「摆到 B」或舞台，大摆锤会从右往左扫过；摆锤左边保持原画面，右边换成夜间实验场。</p>
</div>
```

- **可调参数**:`--ml-pswing-height`(默认 `330px`):预览舞台高度；摆动几何按实际宽高自动计算。;`--ml-pswing-height-mobile`(默认 `310px`):≤600px 宽时的舞台高度。
- **无障碍**:屏幕里的两套界面都是真实 DOM 文本，非当前画面 aria-hidden；按钮是原生 button，带动态文字与 aria-label，:focus-visible 清晰；舞台点击是额外便利，键盘用按钮。另有 aria-live 的状态句说明当前显示哪一屏、线条哪边是旧的哪边是新的。
- **减弱动效**:无摆动动画：点按钮 / 舞台立即切换界面并更新文案，摆锤保持在画面外。
- **补充说明**:大摆锤是一整条长线：悬挂点在舞台上方的画面外，所以静止时看不见它；点击后线从右侧(或左侧)的顶边进入，扫过整块舞台，再从另一侧顶边出去。圆锤挂在线的靠下位置。 每次摆动是半周期单摆：θ(t) = 起始角 · cos(π·t)，约 1150ms。线的方程过悬挂点 (px, pivotY)，方向 (sinθ, cosθ)。 分界不是圆锤的横坐标，而是整条线：对每个舞台像素算 f = (x−px)·cosθ − (y−pivotY)·sinθ。从右往左摆时保留 f≤0（线的左侧）作为原画面；从左往右摆时保留 f≥0（线的右侧）。用矩形与半平面求交出多边形，写进旧画面的 clip-path，新画面就在另一侧露出来。 方向会自动交替：第一次右→左，摆锤停在左侧画面外，此时已经切到新画面；再点一下，摆锤就从左→右摆回来，切回上一个画面。不用复位。 摆锤位置与角度完全由脚本按舞台宽高算出并写入 --ps-* 变量；摆完后旧画面切走、新画面成为当前，摆锤刚好停在下一摆的起点(画面外)。 点击整个舞台或右下角按钮都可以触发；摆动期间按钮禁用并忽略重复点击。
- **来源说明**:原创配方；DOM 界面层 + 整条摆锤线 + 半平面裁剪(clip-path) + 半周期单摆几何。

#### `pendulum-wave` — 钟摆波

15 个长度略有不同的彩色钟摆从同一起点甩出。因为周期各不相同，它们慢慢错开、排出一道没有人指挥的波。

- **何时用**:创作者主页、播客片尾的「放空」装饰;数据/物理主题的可视化章节头;给长时间停留的页面一块活的背景
- **关键词**:奇想、playground、钟摆、pendulum、波、wave、物理、physics、canvas、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/pendulum-wave/style.css + motion/motion.js + 动效/奇想/pendulum-wave/script.js
- **源文件夹**:[`动效/奇想/pendulum-wave/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/pendulum-wave/README.md)
- **片段文件**:[snippets/pendulum-wave.html](snippets/pendulum-wave.html) · 预览:[index.html#pendulum-wave](index.html#pendulum-wave)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/pendulum-wave/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/pendulum-wave/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-pendulum" data-ml-pendulum data-count="15" role="img" aria-label="一排周期略有不同的彩色钟摆，从同一起点甩出，慢慢错开形成波浪">
  <canvas class="ml-pendulum__canvas" aria-hidden="true"></canvas>
</div>
```

- **可调参数**:`--ml-pendulum-height`(默认 `232px`):画布高度。;`--ml-pendulum-height-mobile`(默认 `210px`):≤600px 宽时的高度。;`--ml-pendulum-c1 ~ c4`(默认 `primary / accent / mint / #ffd27a`):四个摆球的颜色，按索引循环。
- **无障碍**:容器 role="img" + aria-label 描述这是「一排周期不同的钟摆」；画布 aria-hidden，纯装饰，不进入 Tab 顺序。
- **减弱动效**:不摆动：直接画一个已经错开的中段静态帧（约 4.5 秒处）。
- **补充说明**:data-count 控制钟摆数量（默认 15，范围 5–25）；每增加一个，摆会变细、间距变窄。 每个摆的绳长依次缩短（Lmax 的 86% → 70%），角频率 ω = 2.35·√(Lmax/L)，振幅 0.34 rad；从同一相位出发，波是它们自己走出来的，不是画出来的。 只在进入视口时用 requestAnimationFrame 摆动；离开视口就暂停在那一帧，不耗电。 换主题时会重新读取 --ml-pendulum-c* 与 --ml-color-ink 并重绘。
- **来源说明**:原创配方；Canvas 2D 单摆小角度近似 + IntersectionObserver。

#### `tape-peel` — 胶带撕开

一张暖色便笺盖住下面的内容。抓住右下角的圆扣往左上拖，纸角会折回来、露出底下的一角；松手过了一半，整张纸就被撕走。

- **何时用**:公告、彩蛋、隐藏菜单的揭示;手账 / 拼贴 / 杂志风页面的局部互动;「别急着点开」这种带一点淘气的邀请
- **关键词**:奇想、playground、胶带、tape、撕开、peel、拖拽、drag、卡片、揭示、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/tape-peel/style.css + motion/motion.js + 动效/奇想/tape-peel/script.js
- **源文件夹**:[`动效/奇想/tape-peel/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tape-peel/README.md)
- **片段文件**:[snippets/tape-peel.html](snippets/tape-peel.html) · 预览:[index.html#tape-peel](index.html#tape-peel)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tape-peel/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tape-peel/preview/storyboard.png) · 共 3 帧

```html
<div class="ml-tape" data-ml-tape>
  <div class="ml-tape__stage">
    <div class="ml-tape__under">
      <p class="ml-tape__kicker">UNDER THE TAPE</p>
      <h4 class="ml-tape__title">被你发现了。</h4>
      <p class="ml-tape__text">胶带撕开，底下是另一张纸：一句没来得及说出口的话，或者一个藏着的小彩蛋。</p>
    </div>
    <div class="ml-tape__sheet">
      <span class="ml-tape__tape-strip" aria-hidden="true"></span>
      <p class="ml-tape__kicker">STICKY NOTE · 01</p>
      <h4 class="ml-tape__title">别急着读完。</h4>
      <p class="ml-tape__text">右下角有一枚圆扣。抓住它，往左上拖，把这张纸角掀起来。</p>
    </div>
    <div class="ml-tape__fold" aria-hidden="true"></div>
    <button class="ml-tape__handle" type="button" aria-label="拖住右下角，撕开便笺">撕开</button>
    <button class="ml-tape__toggle" type="button" data-ml-tape-toggle>撕开看看</button>
  </div>
</div>
```

- **可调参数**:`--ml-tape-height`(默认 `252px`):预览舞台高度。;`--ml-tape-height-mobile`(默认 `270px`):≤600px 宽时的舞台高度。
- **无障碍**:「撕开看看 / 贴回去」是原生按钮，带 focus-visible；圆扣也有 aria-label。底层内容一直在 DOM 里，读屏器可在撕开后（或任何时候）读到；没有键盘陷阱。
- **减弱动效**:移除所有过渡，点击直接切换撕开 / 贴回，拖动不再生效。
- **补充说明**:右下角圆扣支持指针拖动：进度按 (起点X - 当前X + 起点Y - 当前Y) / (高度 × 1.12) 计算；也可以在任意位置点「撕开看看」自动撕。 撕开的视觉由三件事叠加：便笺的 clip-path 被斜线切掉、一枚被折回来的三角形折页，以及底下的深色内容层。 松手时：进度 ≥ 0.42 就继续撕到底并显示「贴回去」；否则弹回原位。 用 pointer capture，指针移出舞台也能继续拖动；触屏上圆扣设置了 touch-action: none。
- **来源说明**:原创配方；DOM 分层 + clip-path 斜切 + 折角三角形 + 指针拖拽。

#### `tri-emblem` — 三角徽记

36 个小三角形从四周飞回，拼成一个会呼吸、会闪光的大三角徽记，停一会儿又散开——一个不太安分的加载指示器。

- **何时用**:奇思妙想的独立产品加载页;AI 生成、渲染等待时的居中指示;把「加载」当作品牌记忆点的小彩蛋
- **关键词**:奇想、playground、三角、triangle、加载、loading、spinner、徽记、拼合、canvas、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/tri-emblem/style.css + motion/motion.js + 动效/奇想/tri-emblem/script.js
- **源文件夹**:[`动效/奇想/tri-emblem/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tri-emblem/README.md)
- **片段文件**:[snippets/tri-emblem.html](snippets/tri-emblem.html) · 预览:[index.html#tri-emblem](index.html#tri-emblem)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tri-emblem/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tri-emblem/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-emblem" role="status" data-ml-triemblem>
  <canvas class="ml-emblem__canvas" aria-hidden="true"></canvas>
  <span class="ml-emblem__label">加载中…</span>
</div>
```

- **可调参数**:`--ml-emblem-size`(默认 `170px`):徽记画布的边长。;`--ml-emblem-c1`(默认 `var(--ml-color-primary)`):主色：中段三角形。;`--ml-emblem-c2`(默认 `var(--ml-color-accent)`):辅色：底部三角形。;`--ml-emblem-c3`(默认 `#ffd27a`):亮色：顶部三片三角形。
- **无障碍**:容器 role="status"，画布 aria-hidden="true"，旁边有可见的文字「加载中…」供读屏器读出。
- **减弱动效**:不循环播放：只画好一个静态的拼合态徽记，文字保持可读。
- **补充说明**:几何结构是 6 阶三角网格：21 个正三角 + 15 个倒三角，共 36 个小三角形。 只在进入视口时循环播放；离开视口自动暂停，不浪费电量。 换主题时脚本会读取新的 --ml-emblem-c* 并立即重绘。
- **来源说明**:原创配方；Canvas 2D 三角网格 + 视口 IntersectionObserver。

#### `tri-shard` — 三角裂幕

一整面彩色玻璃被切成三角色块：先让碎片飞回来拼好，再从中心把整面玻璃向外抽拉、撕开，露出下面的内容。

- **何时用**:落地页 / 产品发布的整屏开场;把「加载完成 → 进入内容」做成一个有仪式感的瞬间;作品集、活动页、主题章节的入口
- **关键词**:奇想、playground、三角、triangle、碎片、shard、拼合、加载、入场、全屏过渡、canvas、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/tri-shard/style.css + motion/motion.js + 动效/奇想/tri-shard/script.js
- **源文件夹**:[`动效/奇想/tri-shard/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tri-shard/README.md)
- **片段文件**:[snippets/tri-shard.html](snippets/tri-shard.html) · 预览:[index.html#tri-shard](index.html#tri-shard)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tri-shard/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tri-shard/preview/storyboard.png) · 共 5 帧

```html
<div class="ml-tri" data-ml-trishard data-palette="prism" data-seed="11">
  <div class="ml-tri__stage">
    <div class="ml-tri__content">
      <p class="ml-tri__eyebrow">TRI-SHARD · PLAYGROUND 01</p>
      <h4 class="ml-tri__title">三角裂幕</h4>
      <p class="ml-tri__lead">一整面彩色玻璃，被一条看不见的裂缝重新排好，再一把拉开。</p>
    </div>
    <div class="ml-tri__backdrop" aria-hidden="true"></div>
    <canvas class="ml-tri__canvas" aria-hidden="true"></canvas>
    <div class="ml-tri__controls">
      <button class="ml-tri__btn" type="button" data-trishard-replay>重播</button>
      <button class="ml-tri__btn ml-tri__btn--ghost" type="button" data-trishard-full>全屏拉开</button>
    </div>
  </div>
</div>
```

- **可调参数**:`--ml-tri-height`(默认 `clamp(235px, 27vw, 300px)`):预览舞台高度。;`--ml-tri-height-mobile`(默认 `265px`):≤600px 宽时的舞台高度。;`--ml-tri-radius`(默认 `22px`):舞台圆角。
- **无障碍**:画布 aria-hidden；揭示后的标题、说明和按钮都是真实 DOM 文本；两个操作是原生 button 并有 focus-visible 焦点圈。静态马赛克不承载信息，文字始终在读屏树里。
- **减弱动效**:不绘制、不播放任何三角动画：隐藏画布即显示内容；全屏拉开不执行。按钮保留，可直接看到结果内容。
- **补充说明**:data-palette 可选 prism / ocean / ember；data-seed 是随机种子。 「全屏拉开」会在 body 上临时创建 .ml-tri-veil 遮罩，拼合 → 短停 → 整个抽开；完成后自动移除并解除滚动锁定。 Canvas 只在动画期间 requestAnimationFrame；静止时是一张画好的马赛克，离开视口不会耗电。 每个三角形都用同一个抖动的三角网格生成，所以色块是严丝合缝拼接的，不是散落的随机三角形。 要当整屏入场遮罩用：把 .ml-tri__stage 换成 position:fixed; inset:0; z-index 高的容器，或直接用「全屏拉开」模式。
- **来源说明**:原创实现：抖动的三角网格 + Canvas 2D 物理轨迹。没有使用 Material 参数，也没有外部依赖。

#### `tui-dissolve` — TUI 溶解

一块浅色的「学务工作台」图形界面，按你选的方向（从下到上 / 从上到下）像像素粉尘一样逐渐溶解，露出底下的青禾学务台 TUI 终端。还能再溶回来。

- **何时用**:给 CLI / TUI / 极客工具切换「普通界面」模式;终端主题产品、开发者工具的彩蛋式过渡;把 boring 的「切换视图」做成一个记得住的瞬间
- **关键词**:奇想、playground、TUI、终端、terminal、溶解、dissolve、像素、pixel、方向、canvas、终端快照、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/tui-dissolve/style.css + motion/motion.js + 动效/奇想/tui-dissolve/script.js
- **源文件夹**:[`动效/奇想/tui-dissolve/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tui-dissolve/README.md)
- **片段文件**:[snippets/tui-dissolve.html](snippets/tui-dissolve.html) · 预览:[index.html#tui-dissolve](index.html#tui-dissolve)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tui-dissolve/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/tui-dissolve/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-tuid" data-ml-tuid data-direction="up">
  <div class="ml-tuid__stage">
    <div class="ml-tuid__tui" aria-hidden="true">
      <pre class="ml-tuid__screen">┌─ 青禾学务台 · QINGHE STUDY DESK ─────────────────────────────────────────────┐
│ 2026 秋季学期 · 第 12 周    终端工作区    只读演示版 v2.3                    │
├─ 今日概览 ───────────────────────────────────────────────────────────────────┤
│ 班级 03    课程 04    学分 16    学生 42    教师 06    教室 12               │
│ 今日出勤 96%    本月均分 84.6    待办 02    新消息 05                        │
├─ 课表速览 · 星期一 ──────────────────────────────────────────────────────────┤
│ 08:30  数据结构      明理楼 A-201   已签到                                   │
│ 10:10  交互设计      明理楼 B-108   进行中                                   │
│ 14:00  概率统计      求是楼 C-305   待开始                                   │
│ 16:30  创意编程      创客间 02      可选                                     │
├─ 快捷入口 ───────────────────────────────────────────────────────────────────┤
│ [1] 学籍名单    [2] 课程表    [3] 成绩单    [4] 教室借用                     │
│ [5] 教学通知    [6] 待办      [7] 帮助目录    [q] 退出                       │
├─ 最近通知 ───────────────────────────────────────────────────────────────────┤
│ ● 教务办 · 选课调整窗口开放至周五 18:00，请在课程表里确认。                  │
│ ● 教学组 · 实验三报告提交时间改为下周一下午，请相互转告。                    │
│ ○ 图书馆 · 四楼讨论间今晚 20:00 后仍可预约，最多 6 人。                      │
├─ 终端提示 ───────────────────────────────────────────────────────────────────┤
│ 输入 help 查看全部命令；直接输入编号可切换页面；Esc 收起当前面板。           │
│ 所有姓名、数字与记录均为本项目虚构的 DEMO 数据，不读取真实教务系统。         │
├─ 输入 ───────────────────────────────────────────────────────────────────────┤
│ student › █                                                                  │
│ ● 状态: 在线 · 内存演示表 · 不写磁盘             DEMO ONLY · 20:26           │
└──────────────────────────────────────────────────────────────────────────────┘</pre>
    </div>
    <canvas class="ml-tuid__gui" aria-hidden="true"></canvas>
    <div class="ml-tuid__bar">
      <span class="ml-tuid__label" data-ml-tuid-label>GUI · 学务工作台</span>
      <div class="ml-tuid__actions">
        <button class="ml-tuid__btn" type="button" data-ml-tuid-direction>方向：从下到上 ↑</button>
        <button class="ml-tuid__btn ml-tuid__btn--primary" type="button" data-ml-tuid-toggle>溶解，露出 TUI</button>
      </div>
    </div>
  </div>
  <p class="ml-tuid__sr" data-ml-tuid-sr aria-live="polite">当前显示：学务工作台的浅色图形界面。按「溶解，露出 TUI」可让界面从下到上逐渐溶解，露出下面的 TUI。</p>
</div>
```

- **可调参数**:`--ml-tuid-height`(默认 `clamp(360px, 37vw, 430px)`):舞台高度（终端画面与 GUI 都画在这里面）。;`--ml-tuid-height-mobile`(默认 `330px`):≤700px 宽时的舞台高度。
- **无障碍**:画布和 TUI 快照都 aria-hidden；状态用 .ml-tuid__sr（aria-live=polite）通过文字描述「当前是 GUI / TUI」以及方向，按钮文字同步变化；两个按钮都是原生 button，带 focus-visible，切换时按钮会禁用防止连点。
- **减弱动效**:不播放逐帧溶解：点切换立即显示目标状态，文字与 aria-live 同步更新。
- **补充说明**:data-direction 可取 up（从下到上溶解，底部先露出 TUI）或 down（从上到下）；舞台上的按钮也可以实时切换。 底层 TUI 是一段 80×24 的原创虚构终端示例，由 tools/make-tui-snapshot.mjs 生成；所有姓名、课程与数字均为本项目演示数据。 前景 GUI 是 Canvas 手绘的「学务总览」工作台：侧边栏、三张 KPI 卡、柱状图与动态列表，全部是程序绘制。 溶解算法：以 9px 方块为单位，按方向给每一行一个位置偏置，加上 8×8 Bayer 阈值和少量哈希抖动；progress 达到阈值就清除该块 GUI。反向恢复时按相反顺序重新出现。 想换成自己的界面：保留 .ml-tuid__stage / .ml-tuid__tui / .ml-tuid__gui / 控制按钮的结构即可；把你的真实页面截图或 DOM 画面作为前景，把这个机制套上去。
- **来源说明**:原创配方；前景 GUI 绘制、Bayer 阈值擦除、方向切换与 80×24 终端示例快照都是本项目原创实现，快照数据全部虚构。

#### `type-flip` — 活字翻牌

把一句标题拆成一块块活字字砖：入场时依次从背面翻出来，悬停时当前字砖抬起、邻居跟着点头；按「翻一句」，整排翻走再翻出下一句。

- **何时用**:品牌 / 个人主页的大标题;章节头、标语轮换、季节性文案;给「一句话」加一点值得玩味的性格
- **关键词**:奇想、playground、活字、翻牌、标题、文字、type、flip、3d、原创
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/奇想/type-flip/style.css + motion/motion.js + 动效/奇想/type-flip/script.js
- **源文件夹**:[`动效/奇想/type-flip/`](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/type-flip/README.md)
- **片段文件**:[snippets/type-flip.html](snippets/type-flip.html) · 预览:[index.html#type-flip](index.html#type-flip)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/type-flip/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E5%A5%87%E6%83%B3/type-flip/preview/storyboard.png) · 共 4 帧

```html
<div class="ml-typeflip" data-ml-typeflip data-phrases="动效，要有脾气。|把字翻个面。|灵感，翻页就来。" role="group" aria-label="活字翻牌标题示例">
  <p class="ml-typeflip__sr">动效，要有脾气。</p>
  <div class="ml-typeflip__tiles" aria-hidden="true"></div>
  <button class="ml-typeflip__btn" type="button" data-typeflip-next>翻一句</button>
</div>
```

- **可调参数**:`--ml-tile-w`(默认 `clamp(38px, 4.8vw, 50px)`):单个字砖的宽度（高为宽度的 1.12 倍）。
- **无障碍**:可见文字放在 .ml-typeflip__sr（1px 隐藏但仍可读），字砖 aria-hidden；按钮有可读文字「翻一句」和 focus-visible；禁用时是原生 disabled。
- **减弱动效**:不做 3D 翻转、不显示悬停位移与错峰动画，只立即切换文字。
- **补充说明**:data-phrases 用 | 分隔多句文案；第一句显示在 .ml-typeflip__sr 里作为无脚本兜底。 每个字砖的翻转延迟按索引错开（入场 48ms/字，退场 26ms/字）；翻完前按钮暂时禁用，防止连点。 装饰性的字砖 aria-hidden；真正读给读屏器的是 .ml-typeflip__sr，换句时同步更新。
- **来源说明**:原创配方；DOM 字砖 + CSS 3D transform / perspective。

### 07 · 设计参考 Design Reference

> 收整页的 Fluent 2 风格界面参考：云母设置页、侧栏导航、主题色板与开关协同运动，用来对照实际产品里的材质、层级与节奏。

#### `settings-ui-reference` — 设置 · UI 设计参考

整套 Windows 11 / Fluent 2 风格的设置界面参考：云母侧栏与滑动选中指示块、云母桌面预览、五色主题色板、透明与动画效果开关、动效规格页都在一张可操作的卡片里。

- **何时用**:设计评审时演示 Windows 11 / Fluent 2 风格的设置界面质感;需要整页布局、主题色板、开关与分区页签的综合动效参考;参考云母材质、浅深色变量与 Fluent UI motion token 的落地方式
- **关键词**:设计参考、UI 设计参考、设置、Settings、Fluent 2、Fluent、微软、Windows 11、云母、Mica、亚克力、主题色、色板、开关、标签页、动效规范
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/设计参考/settings-ui-reference/style.css + motion/motion.js + 动效/设计参考/settings-ui-reference/script.js
- **源文件夹**:[`动效/设计参考/settings-ui-reference/`](%E5%8A%A8%E6%95%88/%E8%AE%BE%E8%AE%A1%E5%8F%82%E8%80%83/settings-ui-reference/README.md)
- **片段文件**:[snippets/settings-ui-reference.html](snippets/settings-ui-reference.html) · 预览:[index.html#settings-ui-reference](index.html#settings-ui-reference)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E8%AE%BE%E8%AE%A1%E5%8F%82%E8%80%83/settings-ui-reference/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E8%AE%BE%E8%AE%A1%E5%8F%82%E8%80%83/settings-ui-reference/preview/storyboard.png) · 共 4 帧

```html
<section class="f2sp" data-f2sp data-f2sp-motion="on" data-f2sp-translucency="on" aria-label="Fluent 2 风格设置面板">
  <span class="f2sp__mica" aria-hidden="true"></span>
  <div class="f2sp__shell">

  <aside class="f2sp__rail">
    <div class="f2sp__profile">
      <span class="f2sp__avatar" aria-hidden="true">林</span>
      <span class="f2sp__profile-copy">
        <span class="f2sp__profile-name">林夏</span>
        <span class="f2sp__profile-meta">本地账户</span>
      </span>
    </div>

    <div class="f2sp__nav" role="tablist" aria-label="设置分区" aria-orientation="vertical" data-f2sp-tabs>
      <span class="f2sp__thumb" aria-hidden="true"></span>
      <button class="f2sp__tab" type="button" role="tab" id="f2sp-tab-personal" aria-controls="f2sp-panel-personal" aria-selected="true" tabindex="0">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.6-3.2 2 2 0 0 1 1.6-3.2H18a3 3 0 0 0 3-3.1A9 9 0 0 0 12 3Z"/><circle cx="7.7" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="10.2" cy="7.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.7" cy="7.5" r="1" fill="currentColor" stroke="none"/></svg>
        <span>个性化</span>
      </button>
      <button class="f2sp__tab" type="button" role="tab" id="f2sp-tab-access" aria-controls="f2sp-panel-access" aria-selected="false" tabindex="-1">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="2"/><path d="M5 9.5c2.2.8 4.5 1.2 7 1.2s4.8-.4 7-1.2M12 10.7v4.6M8.3 20.5l3.7-5.2 3.7 5.2"/></svg>
        <span>辅助功能</span>
      </button>
      <button class="f2sp__tab" type="button" role="tab" id="f2sp-tab-about" aria-controls="f2sp-panel-about" aria-selected="false" tabindex="-1">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.2M12 7.7v.2"/></svg>
        <span>关于</span>
      </button>
    </div>

    <p class="f2sp__rail-foot"><span class="f2sp__foot-mark" aria-hidden="true"></span>Fluent 2 · Motion</p>
  </aside>

  <div class="f2sp__content">
    <div class="f2sp__panels">
      <section class="f2sp__panel" id="f2sp-panel-personal" role="tabpanel" aria-labelledby="f2sp-tab-personal">
        <header class="f2sp__head">
          <p class="f2sp__eyebrow">个性化</p>
          <h3 class="f2sp__title">为桌面换一种心情</h3>
        </header>

        <div class="f2sp__hero" aria-hidden="true">
          <span class="f2sp__hero-chip">Windows 11 · Mica</span>
          <div class="f2sp__glass">
            <span class="f2sp__glass-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" focusable="false"><path d="M11.4 3.6c.7 4.8 2.4 6.5 7.2 7.2-4.8.7-6.5 2.4-7.2 7.2-.7-4.8-2.4-6.5-7.2-7.2 4.8-.7 6.5-2.4 7.2-7.2Z"/><path d="M18 16.2c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9Z" stroke-width="1.3"/></svg>
            </span>
            <span class="f2sp__glass-copy">
              <strong>云母</strong>
              <small>桌面材质预览</small>
            </span>
          </div>
        </div>

        <div class="f2sp__rows">
          <div class="f2sp__row f2sp__row--accent">
            <div class="f2sp__row-copy">
              <h4 class="f2sp__row-title" id="f2sp-accent-label">主题色</h4>
              <p class="f2sp__row-desc">让强调色点亮指示条、开关与桌面预览。</p>
            </div>
            <div class="f2sp__swatches" role="radiogroup" aria-labelledby="f2sp-accent-label" data-f2sp-swatches>
              <button class="f2sp__swatch" type="button" role="radio" aria-checked="true" aria-label="蓝色" tabindex="0" data-f2sp-swatch="#0078d4" style="--f2-swatch:#0078d4">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.3 4.3L19 7.2"/></svg>
              </button>
              <button class="f2sp__swatch" type="button" role="radio" aria-checked="false" aria-label="紫色" tabindex="-1" data-f2sp-swatch="#8764b8" style="--f2-swatch:#8764b8">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.3 4.3L19 7.2"/></svg>
              </button>
              <button class="f2sp__swatch" type="button" role="radio" aria-checked="false" aria-label="青色" tabindex="-1" data-f2sp-swatch="#038387" style="--f2-swatch:#038387">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.3 4.3L19 7.2"/></svg>
              </button>
              <button class="f2sp__swatch" type="button" role="radio" aria-checked="false" aria-label="绿色" tabindex="-1" data-f2sp-swatch="#107c10" style="--f2-swatch:#107c10">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.3 4.3L19 7.2"/></svg>
              </button>
              <button class="f2sp__swatch" type="button" role="radio" aria-checked="false" aria-label="玫红色" tabindex="-1" data-f2sp-swatch="#e3008c" style="--f2-swatch:#e3008c">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.3 4.3L19 7.2"/></svg>
              </button>
            </div>
          </div>

          <button class="f2sp__row f2sp__row--setting" type="button" role="switch" aria-checked="true" data-f2sp-toggle="translucency">
            <span class="f2sp__setting-copy">
              <span class="f2sp__setting-title">透明效果</span>
              <span class="f2sp__setting-desc">保留云母底纹；关闭后改用纯色底面。</span>
            </span>
            <span class="f2sp__switch" aria-hidden="true"><span class="f2sp__switch-thumb"></span></span>
          </button>
        </div>
      </section>

      <section class="f2sp__panel" id="f2sp-panel-access" role="tabpanel" aria-labelledby="f2sp-tab-access" hidden>
        <header class="f2sp__head">
          <p class="f2sp__eyebrow">辅助功能</p>
          <h3 class="f2sp__title">让动效更合你的节奏</h3>
          <p class="f2sp__lead">关闭动画效果，指示条与内容会立即到位；每个设置仍然可用。</p>
        </header>

        <div class="f2sp__rows">
          <button class="f2sp__row f2sp__row--setting" type="button" role="switch" aria-checked="true" data-f2sp-toggle="motion">
            <span class="f2sp__setting-copy">
              <span class="f2sp__setting-title">动画效果</span>
              <span class="f2sp__setting-desc">开启后，切换分区时会播放短促的过渡。</span>
            </span>
            <span class="f2sp__switch" aria-hidden="true"><span class="f2sp__switch-thumb"></span></span>
          </button>
        </div>

        <p class="f2sp__note">
          <span class="f2sp__note-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.2M12 7.7v.2"/></svg>
          </span>
          <span><strong>跟随系统</strong>当系统开启「减少动态效果」时，本组件也会改用即时切换。</span>
        </p>
        <p class="f2sp__sr" role="status" data-f2sp-status>动画效果已开启</p>
      </section>

      <section class="f2sp__panel" id="f2sp-panel-about" role="tabpanel" aria-labelledby="f2sp-tab-about" hidden>
        <header class="f2sp__head">
          <p class="f2sp__eyebrow">关于</p>
          <h3 class="f2sp__title">短促、连续、有目的</h3>
          <p class="f2sp__lead">云母材质、层级与克制的过渡，共同组成 Fluent 2 的手感。</p>
        </header>

        <ul class="f2sp__specs" aria-label="本配方使用的动效参数">
          <li class="f2sp__spec">
            <span class="f2sp__spec-copy">
              <span class="f2sp__spec-name">选中指示条</span>
              <span class="f2sp__spec-token">300 ms · curveDecelerateMid</span>
            </span>
            <svg class="f2sp__curve" viewBox="0 0 96 36" aria-hidden="true" focusable="false"><path class="f2sp__curve-base" d="M2 34H94"/><path class="f2sp__curve-line" d="M2 34C2 34 2 2 94 2"/></svg>
          </li>
          <li class="f2sp__spec">
            <span class="f2sp__spec-copy">
              <span class="f2sp__spec-name">内容进入</span>
              <span class="f2sp__spec-token">250 ms · curveDecelerateMax</span>
            </span>
            <svg class="f2sp__curve" viewBox="0 0 96 36" aria-hidden="true" focusable="false"><path class="f2sp__curve-base" d="M2 34H94"/><path class="f2sp__curve-line" d="M2 34C11.2 5.2 20.4 2 94 2"/></svg>
          </li>
          <li class="f2sp__spec">
            <span class="f2sp__spec-copy">
              <span class="f2sp__spec-name">内容退出</span>
              <span class="f2sp__spec-token">100 ms · curveAccelerateMax</span>
            </span>
            <svg class="f2sp__curve" viewBox="0 0 96 36" aria-hidden="true" focusable="false"><path class="f2sp__curve-base" d="M2 34H94"/><path class="f2sp__curve-line" d="M2 34C84.8 30.8 94 27.6 94 2"/></svg>
          </li>
        </ul>

        <p class="f2sp__fineprint">动效 token 参考 Fluent UI React v9；本配方为原创、非微软官方的交互演示。</p>
      </section>
    </div>
  </div>
  </div>
</section>
```

- **可调参数**:`--f2-accent`(默认 `#0078d4`):强调色：选中短杠、开关开启色、状态点、桌面预览与头像渐变跟随；可点色板或用内联 style 修改。;`--f2-max-width`(默认 `900px`):参考卡最大宽度；低于它时随容器流式收缩。;`data-f2sp-motion`(默认 `on`):设为 off 时指示块、面板、色板、开关过渡全部即时完成，对应动画效果开关关闭。;`data-f2sp-translucency`(默认 `on`):设为 off 时隐藏云母底纹、内容层改纯色底面并移除 backdrop-filter，对应透明效果开关关闭。
- **无障碍**:完整 tablist / tab / tabpanel 语义与 roving tabindex，←→↑↓ 循环、Home / End，焦点随选中移动。主题色为 radiogroup / radio，方向键循环，选中项 tabindex=0，键盘焦点用墨色外框。两个设置项为原生 button[role=switch]，aria-checked 同步；隐藏的 role=status 区域播报动画效果状态，并跟随系统 prefers-reduced-motion。装饰性预览、头像、图标、指示块均 aria-hidden；非活动面板用 hidden 移出 Tab 顺序。
- **减弱动效**:prefers-reduced-motion: reduce 时所有过渡压缩到 0.001ms、面板进退场动画禁用；脚本实时检测偏好并直接 settle。应用内关闭动画效果同样即时且取消挂起计时器；关闭透明效果只淡出云母底纹并移除 backdrop-filter。
- **补充说明**:根容器 [data-f2sp] 即整张参考卡；设计为单页一个实例，复制多份时必须改所有 f2sp-* id 与 aria-controls / aria-labelledby。 脚本加载后自动初始化页面内所有实例，动态插入后可调用 window.Fluent2Settings.init()；动画效果与透明效果开关会同步根容器 data 属性。 主题色用注册的 @property --f2-accent 平滑过渡 250ms；色板蓝 / 紫 / 青 / 绿 / 玫红，键盘方向键与 Home / End 循环。 指示块 300ms 滑移；旧面板 100ms 退出后新面板 250ms 进入；连点用 token 取消旧计时器；ResizeObserver 只在当前 tab 的几何变化时重排。 示例身份“林夏 / 本地账户”为虚构数据；三个分区中的开关只影响组件自身状态，不写入系统设置、不联网。
- **来源说明**:原创 Fluent 2 风格设置界面参考，非微软官方 Windows 设置应用，未复制其源码、壁纸或图标；时长与缓动参考 Fluent UI React v9 motion tokens 与 Fluent 2 Design。示例身份与数据均为虚构。

### 08 · 表单 Forms

> 收 Fluent 2 风格的表单输入控件：浮动标签的文本框、会随拖动亮起的滑块，以及更多聚焦、选择与数值反馈的小交互。

#### `fluent-slider` — Fluent 滑块 · 界面缩放

一个 Fluent 2 风格的滑块：强调色进度条随原生 range 拖动实时填充，thumb 在悬停与拖动时放大并浮出一圈柔光，数值输出同步更新。

- **何时用**:界面缩放、音量、亮度等连续数值设置;需要原生 range 可访问性与 Fluent 2 风格进度的滑块
- **关键词**:表单、滑块、slider、range、拖动、progress、界面缩放、音量、Fluent 2、Fluent、Windows 11、输入
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/表单/fluent-slider/style.css + motion/motion.js + 动效/表单/fluent-slider/script.js
- **源文件夹**:[`动效/表单/fluent-slider/`](%E5%8A%A8%E6%95%88/%E8%A1%A8%E5%8D%95/fluent-slider/README.md)
- **片段文件**:[snippets/fluent-slider.html](snippets/fluent-slider.html) · 预览:[index.html#fluent-slider](index.html#fluent-slider)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E8%A1%A8%E5%8D%95/fluent-slider/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E8%A1%A8%E5%8D%95/fluent-slider/preview/storyboard.png) · 共 3 帧

```html
<div class="fsl" data-fsl style="--fsl-accent:#0078d4; --fsl-value:50%">
  <div class="fsl__head">
    <span class="fsl__label" aria-hidden="true">界面缩放</span>
    <span class="fsl__value" aria-hidden="true" data-fsl-value>125%</span>
  </div>
  <input class="fsl__input" type="range" min="75" max="175" step="5" value="125" aria-label="界面缩放" data-fsl-input>
  <div class="fsl__ends" aria-hidden="true"><span>75%</span><span>175%</span></div>
</div>
```

- **可调参数**:`--fsl-accent`(默认 `#0078d4`):进度段、thumb 环与焦点外框的强调色。;`--fsl-width`(默认 `300px`):滑块整体最大宽度。;`--fsl-value`(默认 `50%`):由脚本根据当前值写入的进度百分比（0–100%），一般不用手改。
- **无障碍**:原生 input[type=range]，aria-label="界面缩放"，min 75 / max 175 / step 5 / value 125；键盘方向键、PageUp / PageDown、Home / End 均为浏览器原生行为；可见的标签与值由 aria-hidden 避免重复，读屏直接从 range 获得名称与当前值；2px 强调色 focus-visible 外框；无跳焦或自定义拖拽劫持。
- **减弱动效**:prefers-reduced-motion: reduce 时 thumb 的放大与柔光过渡压缩为即时，拖动与数值同步不受影响。
- **补充说明**:根容器 [data-fsl]；无需 id 与关联 for，同页可多个实例；动态插入可调用 window.FluentSlider.init()。 原生 input[type=range]：拖动、点击轨道、←→↑↓、Home / End 全部原生可用；input 事件只负责同步 --fsl-value 与右上角百分比输出。 Windows 11 / Fluent 2 风格：4px 圆角轨道，18px 强调色环 thumb；悬停 scale 1.12 并浮出 5px 柔光，拖动时 scale 1.22 与 7px 柔光。
- **来源说明**:原创 Fluent 2 / Windows 11 风格滑块，非微软官方；4px 轨道、强调色环 thumb、悬停与拖动放大节奏参考 Fluent UI React v9 Slider 与 Windows 11 控件观感，时长取自 durationFast 150ms 与 durationNormal 180ms。

#### `fluent-textbox` — Fluent 文本框 · 浮动标签

一个 Fluent 2 风格单行文本框：聚焦时标签上浮，底部强调色线从中心展开；有内容时淡入清除按钮，删除时线收回、标签落回。

- **何时用**:登录、设置、邀请等单行输入框;需要浮动标签与聚焦强调线的 Fluent 2 风格表单控件
- **关键词**:表单、输入、文本框、textbox、text field、input、浮动标签、floating label、清除、Fluent 2、Fluent、Windows 11、聚焦
- **依赖(按顺序)**:motion/tokens.css + motion/motion.css + 动效/表单/fluent-textbox/style.css + motion/motion.js + 动效/表单/fluent-textbox/script.js
- **源文件夹**:[`动效/表单/fluent-textbox/`](%E5%8A%A8%E6%95%88/%E8%A1%A8%E5%8D%95/fluent-textbox/README.md)
- **片段文件**:[snippets/fluent-textbox.html](snippets/fluent-textbox.html) · 预览:[index.html#fluent-textbox](index.html#fluent-textbox)
- **视觉预览(真实截图)**:[封面图](%E5%8A%A8%E6%95%88/%E8%A1%A8%E5%8D%95/fluent-textbox/preview/poster.png) · [关键帧分镜](%E5%8A%A8%E6%95%88/%E8%A1%A8%E5%8D%95/fluent-textbox/preview/storyboard.png) · 共 4 帧

```html
<div class="ftb" data-ftb data-filled="false" style="--ftb-accent:#0078d4">
  <input class="ftb__input" id="ftb-input" type="text" inputmode="email" autocomplete="off" spellcheck="false" placeholder=" " data-ftb-input>
  <label class="ftb__label" for="ftb-input">邮箱地址</label>
  <span class="ftb__line" aria-hidden="true"></span>
  <button class="ftb__clear" type="button" tabindex="-1" aria-label="清除输入" data-ftb-clear>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
  </button>
</div>
```

- **可调参数**:`--ftb-accent`(默认 `#0078d4`):聚焦时强调线、浮动标签与光标的强调色。;`--ftb-width`(默认 `280px`):文本框最大宽度。;`--ftb-duration`(默认 `180ms`):标签上浮、下划线与清除按钮的出现时长。
- **无障碍**:原生 input + 可见 label（for/id 绑定），聚焦时标签上浮且变强调色，下划线扩展作为清晰焦点指示；清除按钮是原生 button、aria-label="清除输入"，空值时 tabindex=-1 且不可点，有值时进入 Tab 顺序；清除后输入框重新获得焦点；装饰性下划线与图标 aria-hidden。
- **减弱动效**:prefers-reduced-motion: reduce 时标签上浮、下划线展开与清除按钮的过渡即时完成，功能与焦点行为不变。
- **补充说明**:根容器 [data-ftb]；有内容时 data-filled=true，清除按钮显示并可 Tab 聚焦；动态插入可调用 window.FluentTextbox.init()。 聚焦时标签上浮 + 底部 2px 强调线从中心 scaleX(0→1) 展开；有内容时清除按钮以 scale(.6→1) 淡入。 多个实例时需修改 label 的 for 与 input 的 id（示例 ftb-input）保持唯一；输入事件使用委托，不依赖固定 id。
- **来源说明**:原创 Fluent 2 风格单行文本框，非微软官方；浮动标签、聚焦强调线与清除按钮的动效节奏参考 Fluent 2 表单控件与 Fluent UI React v9 motion tokens（durationFast–Normal，curveDecelerateMax/Mid）。

## 相关文件

| 文件 | 作用 |
| --- | --- |
| [index.html](index.html) | 可交互的画廊,可筛选、复制代码、切换主题。 |
| [material.html](material.html) | Material 规范的可视化速查页。 |
| [registry.json](registry.json) | 机器可读的完整索引,包含全部 html、参数、a11y 与来源。 |
| [motion/tokens.css](motion/tokens.css) | 缓动、时长、浅深色调色板;引入 spring-tokens.css。 |
| [motion/spring-tokens.css](motion/spring-tokens.css) | 自动生成的 12 组弹簧 `--ml-spring-*-ease` 与 `-duration`。 |
| [motion/motion.css](motion/motion.css) | 全部组件样式与减弱动效规则。 |
| [motion/motion.js](motion/motion.js) | 交互运行时;暴露 `window.MotionLibrary`。 |
| [动效/README.md](动效/README.md) | 文件夹内容源说明:新增一个自己的动效文件夹要放什么。 |
| [动效/奇想/](动效/奇想/) | 奇想分类:原创实验动效,每个文件夹自带 README、样式与脚本。 |
| [docs/material-motion.md](docs/material-motion.md) | Material 动效术语、参数、派生方法与来源的 Markdown 说明。 |
| [docs/sources-and-licenses.md](docs/sources-and-licenses.md) | 来源、提交号、Apache-2.0 许可与使用边界。 |

### JS 扩展点(可选)

`window.MotionLibrary` 提供:

- `MotionLibrary.spring("expressive-default-spatial")`:返回 `{ duration, easing }`,可直接传给 Web Animations API(`el.animate(..., { ...MotionLibrary.spring(...) })`)。
- `MotionLibrary.refresh(scope)`:为动态插入的 `[data-ml-tabs]` / `[data-ml-player]` 初始化交互(其余交互使用事件委托,不需要刷新)。
- `MotionLibrary.prefersReducedMotion()`:当前是否处于减弱动效模式。
- `MotionLibrary.version`:运行时版本。

```js
const spec = MotionLibrary.spring("expressive-default-spatial");
card.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], spec);
```

