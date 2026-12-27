# 设置 · UI 设计参考

> 动效 id：`settings-ui-reference` · 分类：设计参考 · 尺寸：lg（整行） · 需要 JS

一整套可操作的 Windows 11 / Fluent 2 风格「设置」界面参考。它不是要单独拿走的一个按钮，而是一张可以照着做、可以点开体验的 UI 设计参考页：左侧是带滑动选中指示块的设置导航，右侧是「个性化 / 辅助功能 / 关于」三个分区，云母底纹、轻亚克力内容层、主题色色板、开关、页签转场和动效规格曲线都放在同一张卡里。

## 里面有什么

| 分区 | 内容 | 可交互的动效 |
| --- | --- | --- |
| 左侧导航 | 头像与本地账户占位、三个分区 tab、底部 Fluent 2 · Motion 小标 | 选中指示块 300ms 滑到新分区，左缘强调色短杠跟随；未选中项有 150ms 悬停浮层 |
| 个性化 | 云母桌面预览、5 个主题色圆点（蓝 / 紫 / 青 / 绿 / 玫红）、「透明效果」开关 | 选色时 `--f2-accent` 以 250ms 平滑过渡，桌面预览、指示短杠、开关、状态点一起变色；关闭透明效果后云母底纹 200ms 淡出、内容层变为纯色底面 |
| 辅助功能 | 「动画效果」开关、跟随系统减弱动效的提示卡、读屏状态区 | 关闭动画效果后，指示块瞬移、面板同步切换，不添加任何动画类；重新开启后恢复滑移与进退场 |
| 关于 | 三条动效规格：选中指示条、内容进入、内容退出，每条附 mini 贝塞尔曲线与 token 名 | 静态说明；作为设计参考的 token 速查 |

## Fluent 2 的落点

- **材质与层级**：云母（Mica）渐变底 + 半透明亚克力内容层，细边框、柔和阴影与内高光；浅色与深色两套变量；选中项用一块白色 / 提亮的圆角滑块托起，并在左缘放一条 3px 的强调色短杠（窄容器里转成 18×3 的底部短横）。
- **字体**：Segoe UI Variable 字族，中文回退到微软雅黑 UI / 苹方；分区标题 24px / 600，行标题 13px / 600，正文与说明分层清楚。
- **克制的运动**：所有过渡都由用户操作触发，没有自动循环；不使用 Material 3 弹簧，不做夸张回弹。分区切换按「旧页快退 → 新页缓入」串行，指示块只用水平或垂直位移。
- **主题色**：在根容器上注册了 `@property --f2-accent`，所以 CSS 渐变、开关轨道与状态点都能跟着色板一起平滑变色；不支持 `@property` 的旧浏览器仍能正确换色，只是颜色跳变。

| 动作 | 时长 | 曲线 | cubic-bezier |
| --- | --- | --- | --- |
| 选中指示块位移 / 尺寸 | `300ms`（durationSlow） | `curveDecelerateMid` | `cubic-bezier(0, 0, 0, 1)` |
| 旧面板退出 | `100ms`（durationFaster） | `curveAccelerateMax` | `cubic-bezier(0.9, 0.1, 1, 0.2)` |
| 新面板进入 | `250ms`（durationGentle） | `curveDecelerateMax` | `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| 强调色过渡 | `250ms` | `curveDecelerateMid` | `cubic-bezier(0, 0, 0, 1)` |
| 云母透明度 / 内容底色 | `200ms`（durationNormal） | `curveDecelerateMid` | `cubic-bezier(0, 0, 0, 1)` |
| 开关 thumb / 色板对勾 | `200ms` | `curveDecelerateMax` | `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| 悬停与按下底色 | `150ms`（durationFast） | `curveDecelerateMid` | `cubic-bezier(0, 0, 0, 1)` |

> 时长与曲线取自 Fluent UI React v9 的 motion tokens；把哪一个 token 用在哪一处，以及 250ms 的强调色过渡，是本参考页的设计选择，并非官方 Windows 设置应用的逐像素或逐帧复刻。注册的 `@property` 颜色过渡、色板与可切换的动画开关也是本配方新增的演示性设计。

## HTML 结构

完整可复制片段见本目录 `demo.html`（也可用 `motion_get` 取回）。整体是一个 `[data-f2sp]` 根容器，里面依次是：

```text
.f2sp[data-f2sp]                 云母底卡片
├─ .f2sp__mica                   装饰性云母底纹层
└─ .f2sp__shell                  响应式栅格：208px 侧栏 + 内容
   ├─ .f2sp__rail
   │  ├─ .f2sp__profile           头像 / 林夏 / 本地账户（示例身份）
   │  ├─ .f2sp__nav[role=tablist] 三个 tab + .f2sp__thumb 指示块
   │  └─ .f2sp__rail-foot
   └─ .f2sp__content
      └─ .f2sp__panels
         ├─ #f2sp-panel-personal  role=tabpanel
         ├─ #f2sp-panel-access    role=tabpanel，初始 hidden
         └─ #f2sp-panel-about     role=tabpanel，初始 hidden
```

- 片段中的 `id`（`f2sp-tab-personal` / `f2sp-panel-personal` 等）是固定示例。**本配方设计为一张整页参考卡**，一页放一个实例即可；若要复制多份，必须把所有 `f2sp-*` 的 id 与 `aria-controls` / `aria-labelledby` 改成唯一值。
- 图标全部是内联 SVG，示例数据与「林夏 / 本地账户」均为虚构占位，不连接任何系统设置或真实账户。

## 依赖与接入

- **CSS**（按 registry）：`motion/tokens.css` → `motion/motion.css` → `动效/设计参考/settings-ui-reference/style.css`。
- **JS**（按 registry，`defer`）：`motion/motion.js` → `动效/设计参考/settings-ui-reference/script.js`。
- 样式与脚本都是 `.f2sp` / `[data-f2sp]` 自包含的，不引公共运行时也能独立工作。脚本加载后自动初始化所有 `[data-f2sp]` 根容器，动态插入后可调用 `window.Fluent2Settings.init()`。
- 深色模式：祖先设 `data-theme="dark"`（画廊与 DSH 主题面板会自动设置），或给 `.f2sp` 自身设 `data-theme="dark"`。
- 响应式：组件根是容器查询容器，宽度 ≤ `700px` 时左侧栏变为顶部三等分导航、强调短杠转成底部横线；≤ `520px` 时「主题色」行改为上下排布；≤ `460px` 再收紧内边距、标题与桌面预览高度。
- 根容器初始状态：`data-f2sp-motion="on"`、`data-f2sp-translucency="on"`；脚本会按这两个属性同步「动画效果」与「透明效果」开关的 `aria-checked`。

## 可调参数

| 名称 | 默认值 | 说明 |
| --- | --- | --- |
| `--f2-accent` | `#0078d4` | 强调色：选中短杠、开关开启色、状态点、桌面预览与头像渐变都会跟随。可用 `style="--f2-accent:#8764b8"` 指定，也可点色板直接改。 |
| `--f2-max-width` | `900px` | 参考卡最大宽度；低于它时随容器流式收缩。 |
| `data-f2sp-motion` | `on` | 根容器属性；设为 `off` 时指示块、面板、色板、开关的颜色与位移全部即时完成——对应「动画效果」开关关闭后的状态。 |
| `data-f2sp-translucency` | `on` | 根容器属性；设为 `off` 时隐藏云母底纹、内容层改用纯色底面——对应「透明效果」开关关闭后的状态。 |

内部时长变量（`--f2-slide: 300ms`、`--f2-leave: 100ms`、`--f2-enter: 250ms`、`--f2-normal: 200ms`、`--f2-fast: 150ms`、`--f2-accent-fade: 250ms`）与三条曲线（`--f2-ease-decel-mid` / `--f2-ease-decel-max` / `--f2-ease-accel-max`）可在 `.f2sp` 上覆盖；面板进退场的脚本计时会读取实际计算后的 `animationDuration`，不是写死的。

## 交互与细节

- **分区切换**：点 tab 或按键盘 `← / → / ↑ / ↓` 循环切换，`Home / End` 跳首尾；焦点跟随选中项，roving tabindex。指示块的位置与高度由脚本读取 tab 的真实几何，用 3 位小数定位；`ResizeObserver` 只在当前 tab 的横向位置或尺寸真的变化（断点切换、容器缩放）时无动画地重新落位，内容高度变化不会打断滑移。
- **面板进退场**：旧面板先以 100ms 淡出上移 5px、期间保持隐藏；随后新面板显示并以 250ms 从下方 8px 缓入。快速连点用 token 让旧计时器失效，只保留最后一轮；`prefers-reduced-motion` 或组件内关闭动画效果时直接同步切换、不添加动画类。
- **主题色色板**：`role="radiogroup"` + 三个以上 `role="radio"` 按钮；左右方向键循环选择，`Home / End` 跳首尾，选中项 `tabindex=0`，其他 `-1`。选中对勾以 0.5→1 缩放淡入。颜色过渡用注册的 `@property --f2-accent` 驱动。
- **两个开关**：整行都是原生 `button role="switch"`，Space / Enter 触发；「透明效果」只淡出云母底纹并换纯色底，不移动任何布局；「动画效果」关闭时脚本立即收敛到当前 `aria-selected` 面板，并通过 `role="status"` 隐藏区域播报状态。
- **跟随系统**：`matchMedia('(prefers-reduced-motion: reduce)')` 在点击时实时判断；运行中系统偏好切到 reduce 时也会立即收敛。应用内开关保持原状态，仅系统偏好优先。
- **色板对勾**：选中时缩放淡入（`opacity: 0 → 1`、`scale(0.5) → 1`）；色板按钮悬停 `scale(1.08)`、按下 `scale(0.94)`。

## 无障碍

- **标签页**：完整 `tablist / tab / tabpanel` 语义，`aria-selected`、`aria-controls`、`aria-labelledby` 齐全；roving tabindex，方向键、Home、End 可用，焦点随选中移动并落在新 tab 上。
- **色板**：`radiogroup`，每个色块有中文 `aria-label`（蓝色 / 紫色 / 青色 / 绿色 / 玫红色）；键盘方向键可循环，焦点外框用主题墨色（不是强调色），在任意色块上都清楚可见。
- **开关**：原生 `button role="switch"` + `aria-checked`；状态文案、隐藏的 `role="status"` 区域同步更新「动画效果已开启 / 已关闭，切换将立即完成 / 系统已启用减少动态效果，切换将立即完成」。
- **焦点外框**：2px 强调色 `outline`，`outline-offset` 按控件取 1–3px；色板与开关有各自清晰的焦点样式。
- **装饰**：桌面预览、头像、图标、指示块均为 `aria-hidden`；侧栏导航的 `aria-label="设置分区"` 与各面板的 `aria-labelledby` 提供读屏上下文。非活动面板使用 `hidden` 真正移出 Tab 顺序。
- **对比度**：浅色主题正文 `#565656` 位于近白 / 浅云母上，深色主题 `#b8b9be` 位于深灰上；标题与说明在两种主题下均使用高对比中性色。主要操作文字在 12px 以上，装饰性小标与脚注为 9.5–11px。

## 减弱动效与透明效果

- **减弱动效**：`prefers-reduced-motion: reduce` 时所有 transition / animation 时长压到 0.001ms；面板进退场动画直接禁用；脚本在点击时检测偏好并跳过动画类与计时器。动画效果开关关闭时同理，且 `settle()` 会取消可能挂起的计时器。
- **透明效果**：关闭时 `.f2sp__mica` 透明度从 1 过渡到 0（200ms），内容层背景渐变为纯色 `var(--f2-base)`，并移除 `backdrop-filter`；阴影与层级仍保留。深色与浅色主题各有自己的纯色底。

## 验证

此前在 Edge 无头环境对本配方做了 **56 项**自动验证（含逐帧采样与截图目视检查），覆盖：

- 初始 / 交换三个分区：指示块与选中 tab 的偏差 < 0.1px；逐帧采样到指示块经过中间位置、旧面板先淡出且新面板此时仍隐藏、随后新面板淡入；快速连点后只显示最后一页且类名清理干净。
- 鼠标悬停、移出、真实点击；键盘方向键（上下左右）、Home、End、roving tabindex；焦点落到新 tab。
- 色板键盘切换：采样到 `--f2-accent` 的中间色，最终到 `rgb(135, 100, 184)`；短杠 / 背景 / 状态点同步；方向键可循环回默认蓝。
- 透明效果开关：真实点击后 `data-f2sp-translucency="off"`、云母 opacity 从 1 渐到 0，内容层变纯色后 `backdrop-filter` 为 none；再次点击恢复。
- 动画效果开关：关闭后同一 tick 内完成面板切换、不添加动画类、读屏状态更新；重新开启后恢复滑移（采样到中间位置与最终位置）。
- 深色主题：按钮 / 内容 / 文字变量切换；浅深色多张截图目视检查。
- 容器宽度从桌面 900px 到 644 / 424 / 324px：顶部三等分导航、强调短杠转横向、色板行堆叠；无横向溢出、三段 tab 文字不裁切；三个分区面板在各宽度下高度一致。
- `prefers-reduced-motion: reduce`（重载后与运行中切换）：状态同步、没有动画类、过渡时长压到即时；应用内「动画效果」开关仍可独立操作。
- 全程无未捕获异常。

> 56 项来自本配方独立 harness 的验证；入库后的最终计数与逐配方静态检查以库的 `tools/check.mjs` 为准。

## 来源与边界

- **原创设计参考**：整体布局、云母底纹、桌面预览、色板、开关与说明页均为本配方原创实现；不是微软官方 Windows「设置」应用，也不含其源码、图标、壁纸或字体文件。
- **参考**：[Fluent 2 Design principles](https://fluent2.microsoft.design/design-principles/)、[Fluent 2 Motion](https://fluent2.microsoft.design/motion/)、[Fluent UI React v9 Motion tokens](https://storybooks.fluentui.dev/react//llms/motion-tokens.txt)。Fluent / Fluent 2 / Windows 11 为其各自权利人的商标。
- **字体与图标**：只声明系统字体栈；所有图标是内联 SVG，桌面预览是纯 CSS 渐变与花瓣形状，没有使用 Windows 壁纸或 Fluent 图标库文件。
- **示例数据**：「林夏」「本地账户」及桌面预览文案均为虚构演示内容；三个分区里的开关只影响本组件内部演示状态，不写入系统设置、不连接账户、不发起网络请求。
- **已知边界**：没有 View Transitions / 跨页面共享元素；`@property` 未获支持的浏览器上强调色是即时跳变而非渐变；本配方定位为整页设计参考，不要不读说明就当作单一 `button` 式的原子控件复用。

## 文件

```text
动效/设计参考/settings-ui-reference/
├─ motion.json   ← 元数据：名称、摘要、参数、无障碍、来源
├─ demo.html     ← 完整可操作参考页的 HTML 片段
├─ style.css     ← 云母底纹、布局、色板、开关、过渡与减弱动效
├─ script.js     ← 分区切换、指示块定位、色板、开关、读屏状态
└─ README.md     ← 本文件
```

相关入口：[registry.json](../../../registry.json) · [AI-INDEX.md](../../../AI-INDEX.md) · [画廊预览](../../../index.html#settings-ui-reference)
