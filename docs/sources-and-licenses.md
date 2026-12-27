# 来源与许可

核对于 2026-12-25。下面的提交号是当时读取到的 GitHub `HEAD`/文件最新提交；链接固定到具体提交，避免上游更新后参数漂移。

## 1. Google 官方文档（仅作术语与模式参考）

| 文档 | 用到的内容 |
| --- | --- |
| [Material Design 3 — Motion: How it works](https://m3.material.io/styles/motion/overview/how-it-works) | Motion physics system、expressive / standard 两套方案、Spatial 与 Effects 的区分、速度的使用建议 |
| [Material Design 3 — Motion: Specs](https://m3.material.io/styles/motion/overview/specs) | Spring composite tokens、Web 弹簧曲线转换的说明 |
| [Material Design 3 — Easing and duration: tokens & specs](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs) | 曲线动效的 easing / duration token 体系 |
| [Material Design 3 — Transition patterns](https://m3.material.io/styles/motion/transitions/transition-patterns) | Container transform、Shared axis、Fade through、Fade 四种模式 |

这些网页的正文、截图、演示视频没有整段复制进本库。`docs/material-motion.md` 与 `material.html` 里的中文说明是本库自己写的摘要，链接指向原文供核对。

## 2. Google 开源仓库（Apache-2.0）

| 仓库与文件 | 版本 / 提交 | 用途 |
| --- | --- | --- |
| [androidx/androidx — ExpressiveMotionTokens.kt](https://github.com/androidx/androidx/blob/76990c62ac531d3642e624e35eeadfe2298505b7/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt) | VERSION 41.1.19；commit `76990c62ac531d3642e624e35eeadfe2298505b7` | Expressive 6 组 damping / stiffness 数值 |
| [androidx/androidx — StandardMotionTokens.kt](https://github.com/androidx/androidx/blob/76990c62ac531d3642e624e35eeadfe2298505b7/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt) | VERSION 41.1.19；commit `76990c62ac531d3642e624e35eeadfe2298505b7` | Standard 6 组 damping / stiffness 数值 |
| [androidx/androidx — MotionScheme.kt](https://github.com/androidx/androidx/blob/160825094a81825468a95b115bfb1b541e549856/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt) | commit `160825094a81825468a95b115bfb1b541e549856` | expressive / standard 方案定位；Spatial 用于形状/边界变化、Effects 用于颜色/透明度等不改变边界的属性 |
| [material-components/material-web — `tokens/versions/v0_192/_md-sys-motion.scss`](https://github.com/material-components/material-web/blob/60c0cfa58ad135c189cb0fa95c5f2744499f0327/tokens/versions/v0_192/_md-sys-motion.scss) | Material 3 v0_192；commit `60c0cfa58ad135c189cb0fa95c5f2744499f0327` | 10 条缓动 cubic-bezier 与 16 个 duration 数值 |
| [material-components/material-web — `tokens/_md-sys-motion.scss`](https://github.com/material-components/material-web/blob/fb6798bc02409eb79b0f8f988825efe570f803bc/tokens/_md-sys-motion.scss) | version pointer；commit `fb6798bc02409eb79b0f8f988825efe570f803bc` | 确认当时指向 v0_192 |
| [material-components/material-components-android — `docs/theming/Motion.md`](https://github.com/material-components/material-components-android/blob/ed6c81bd5a5cbdfc0374725ac1b8a37850969bf9/docs/theming/Motion.md) | commit `ed6c81bd5a5cbdfc0374725ac1b8a37850969bf9` | 弹簧 token 的使用场景、四种转场模式概览、曲线系统在 Android 侧的默认值（仅作差异提示） |

这些仓库的代码许可为 **Apache License 2.0**：<https://www.apache.org/licenses/LICENSE-2.0>。版权归原作者（Google / The Android Open Source Project 等）所有。

### 我们具体用了什么

- **参数数值**：上述源码里的 `damping`、`stiffness`、cubic-bezier 系数与毫秒数字，存入 `tokens/material-springs.json` 与 `tokens/material-easing-duration.json`，并注明来源与提交号。
- **命名与术语**：Spatial、Effects、Expressive、Standard、Fast / Default / Slow、Container transform、Shared axis、Fade through、Fade、easing / duration token 等。
- **模式定义**：四种转场模式的语义与适用场景；这些是设计规范层面的想法，本库用自己的话重新表述。
- **派生计算**：`tokens/spring-curves.json` 与 `motion/spring-tokens.css` 里的等效时长、`linear()` 曲线、过冲百分比由本库脚本从官方 damping / stiffness 推导，**不是** Google 发布的数值。

### 我们没用什么

- 没有整段复制 Google 的 Kotlin / SCSS / Java 源码到项目中。
- 没有复制官方文档的正文、图片、视频或演示页。
- 没有使用 Google 的 Logo 作为本库的品牌标识；本库的图标、插画、配色、页面布局、CSS 与 JS 实现均为本项目原创（或通用 CSS / Web 标准写法）。

> Material、Material Design、Material 3、Google 是 Google LLC 的商标。本项目是非官方的学习与复用工具，与 Google 没有关联，也不代表其认可或背书。

## 3. 本库原创部分

- `motion/motion.css`、`motion/motion.js`、`assets/gallery.css`、`assets/gallery.js`、`src/*.template.html`、`tools/*`、`tests/*` 与 35 个配方（16 个日常配方 + 9 个奇想 + 10 个 Fluent / Windows 风格示例）。
- `动效/` 文件夹扫描式内容源与全部配方的 HTML、示例文案、SVG 图标、交互逻辑；其中**奇想** 9 个（`tri-shard`、`tri-emblem`、`jelly-grid`、`type-flip`、`tape-peel`、`dither-dissolve`、`tui-dissolve`、`pendulum-wave`、`pendulum-switch`）全部是本项目原创实现，没有图片素材，没有第三方动画库。Fluent / Windows 风格示例是原创 CSS/JS，不包含 Microsoft 的源码、图标字体或图片。
- 页面视觉设计、示例曲目「霓虹潮汐 / Lumen Club」与示例文案（均为虚构）。
- `tokens/spring-curves.json` 与 `motion/spring-tokens.css` 的派生算法（`tools/generate-tokens.mjs`）。
- `tools/scan-library.mjs`、`tools/build.mjs`、`tools/check.mjs`、`tools/serve.mjs` 的文件夹扫描、热刷新与一致性检查实现。

示例内容（曲名、艺人名、电台名、数字）都是展示用的虚构内容，不指向真实作品或人物。

### TUI 示例快照（仅 `tui-dissolve`）

- `动效/奇想/tui-dissolve/demo.html` 里 `.ml-tuid__screen` 的 80 列 × 24 行终端文本，是**本项目原创的虚构示例**，由 `tools/make-tui-snapshot.mjs` 生成；所有姓名、班级、课程与数字均为演示数据，不来自任何真实教务系统或第三方工具。
- 没有嵌入任何外部项目的源码、截图或输出；`tui-dissolve` 的前景 GUI、溶解算法、交互代码与快照文本都是本项目原创。
- 想替换内容：修改 `tools/make-tui-snapshot.mjs` 后重新运行（会校验 80 列 × 24 行并写回 demo.html），或直接替换 `<pre class="ml-tuid__screen">` 里的文本。

## 4. 参考的 Web 标准

- CSS `linear()` easing function（用于把弹簧响应写成 CSS 缓动）。
- View Transitions API（主题圆形揭示、容器变换）。
- Web Animations API（标签页与降级转场的动画）。
- `prefers-reduced-motion` 媒体查询、ARIA tabs / dialog / progressbar 模式。

这些是浏览器标准能力，不属于第三方库；本库运行时**零第三方依赖**。

## 5. 第三方工具（仅测试时使用，不随库分发）

- Playwright 与 `playwright-core`（Apache-2.0）：在开发环境驱动 Chromium 或本机 Microsoft Edge 做截图与交互验证，不属于项目运行时依赖。通过仓库 `package.json` 的 devDependencies 安装。
- axe-core（MPL-2.0）：可访问性扫描，仅测试使用。

它们只用于开发和测试，不会被 `index.html`、`motion/` 或任何配方在运行时引用。

## 6. 若你要再分发

代码以 [MIT](../LICENSE) 许可；文档与预览图以 [CC BY 4.0](../LICENSE-DOCS.md) 许可。再分发时请保留本文件、[THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) 与 [material-motion.md](material-motion.md) 中的来源说明，以及 `LICENSES/Apache-2.0.txt`。如果未来把 Google 的源码片段直接内联进本库，还需要按 Apache-2.0 附上相应版权与许可声明；当前版本没有内联这些源码。
