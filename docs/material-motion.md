# Material Motion 规范速查

> 配套页面：[material.html](../material.html) · 官方原始参数：[tokens/material-springs.json](../tokens/material-springs.json)、[tokens/material-easing-duration.json](../tokens/material-easing-duration.json) · 来源与许可：[sources-and-licenses.md](sources-and-licenses.md)
>
> 核对日期：2026-12-25。参数版本：androidx Compose Material3 `41.1.19` 的 `ExpressiveMotionTokens` / `StandardMotionTokens`，以及 Material Web `v0_192` 的 motion tokens。

## 1. 名称与两代体系

- **大体系**：Material Motion，属于 **Material Design**（现在叫 **Material 3**）。
- **曲线体系**：motion system，用 `easing`（缓动曲线）+ `duration`（时长）描述动作；官方现在把它作为 fallback 与部分转场的实现。
- **物理体系**：**motion physics system（动效物理系统）**，M3 Expressive 引入，用弹簧的阻尼比和刚度描述动作。
- **两套预设方案**：`expressive`（M3 Expressive 推荐的主力方案，活泼、有弹性）与 `standard`（克制、线性感更强）。
- **两种动效类型**：**Spatial（空间）** 与 **Effects（效果）**；**三种速度**：`fast` / `default` / `slow`。

## 2. 弹簧参数（官方原始值）

弹簧由 **damping ratio（阻尼比 ζ）** 与 **stiffness（刚度 k）** 定义，质量 `m = 1`。

- `damping = 1.0`：临界阻尼，**不会过冲**；`damping < 1`：欠阻尼，会回弹。
- **Spatial**：位置、尺寸、圆角、形状等会改变边界或形状的属性；允许过冲与回弹。
- **Effects**：颜色、透明度等不改变边界的属性；两套方案的 Effects damping 都是 `1.0`，**绝不过冲**。

### Expressive

| 速度 | 类型 | damping | stiffness | Compose token | Web 派生时长 / 过冲（非官方） |
| --- | --- | --- | --- | --- | --- |
| fast | spatial | 0.6 | 800 | SpringFastSpatial | 390ms / 过冲 9.46% |
| fast | effects | 1.0 | 3800 | SpringFastEffects | 150ms / 不过冲 |
| default | spatial | 0.8 | 380 | SpringDefaultSpatial | 460ms / 过冲 1.52% |
| default | effects | 1.0 | 1600 | SpringDefaultEffects | 240ms / 不过冲 |
| slow | spatial | 0.8 | 200 | SpringSlowSpatial | 640ms / 过冲 1.52% |
| slow | effects | 1.0 | 800 | SpringSlowEffects | 330ms / 不过冲 |

### Standard

| 速度 | 类型 | damping | stiffness | Compose token | Web 派生时长 / 过冲（非官方） |
| --- | --- | --- | --- | --- | --- |
| fast | spatial | 0.9 | 1400 | SpringFastSpatial | 230ms / 过冲 0.15% |
| fast | effects | 1.0 | 3800 | SpringFastEffects | 150ms / 不过冲 |
| default | spatial | 0.9 | 700 | SpringDefaultSpatial | 320ms / 过冲 0.15% |
| default | effects | 1.0 | 1600 | SpringDefaultEffects | 240ms / 不过冲 |
| slow | spatial | 0.9 | 300 | SpringSlowSpatial | 490ms / 过冲 0.15% |
| slow | effects | 1.0 | 800 | SpringSlowEffects | 330ms / 不过冲 |

使用建议（来自 androidx `MotionScheme.kt` 注释与 `material-components-android/docs/theming/Motion.md`）：

- **Expressive**：M3 Expressive 推荐用于大多数场景，尤其是关键交互、主角时刻与突出组件。
- **Standard**：实用型、重复出现的交互，线性感更强。
- **speed**：fast 用于开关、按钮等小组件；default 是最常用的常规速度；slow 用于大面积变化、底部弹层/导航抽屉与全屏转场。

## 3. Web 等效时长与 `linear()` 的派生方法

弹簧没有固定时长，而 CSS 的 transition / animation 需要 `duration` 与 `timing-function`。本库这样做：

1. 把弹簧看作质量 `m = 1` 的单自由度系统，初始位移与速度都为 0，施加单位阶跃输入。
2. 用解析阶跃响应得到位移 `x(t)` 与速度 `v(t)`：

   ```text
   ω = √k

   欠阻尼 (ζ < 1):
     x(t) = 1 - e^(-ζωt) · [cos(ωd·t) + ζ/√(1-ζ²) · sin(ωd·t)]
     ωd = ω · √(1-ζ²)

   临界阻尼 (ζ = 1):
     x(t) = 1 - e^(-ωt) · (1 + ωt)
   ```

3. **duration**：以 0.25ms 步长扫描，直到位移误差 `|x(t) - 1| ≤ 0.001` 且速度误差 `|v(t)| ≤ 0.001·ω`；取最后一次超出容差的时刻，向上取整到 10ms。
4. **easing**：在 `[0, duration]` 等距采样 **72** 个点（含起点 0 与终点 1），写成 CSS `linear()`，直接保留过冲与回弹。
5. 把每个派生值与解析解在 1000 个点上比较；最大插值误差约 0.0027（占单位行程的 0.27%），详情见 `tokens/spring-curves.json` 的 `maxApproximationError`。

> ⚠️ 原始 `damping` / `stiffness` 才是 Google 官方数值。`durationMs`、`linear()`、过冲百分比都是本库的**派生值**，不是官方发布的数字。生成脚本：`tools/generate-tokens.mjs`。

生成的 CSS 变量（位于 `motion/spring-tokens.css`）：

```css
--ml-spring-{scheme}-{speed}-{type}-duration  /* 例如 390ms */
--ml-spring-{scheme}-{speed}-{type}-ease      /* linear(...) */
```

例如 `--ml-spring-expressive-fast-spatial-duration` 与 `--ml-spring-expressive-fast-spatial-ease`。

## 4. 曲线动效：缓动与时长 token

来源为 [material-web v0_192 的 `_md-sys-motion.scss`](https://github.com/material-components/material-web/blob/60c0cfa58ad135c189cb0fa95c5f2744499f0327/tokens/versions/v0_192/_md-sys-motion.scss)。共 **10 条缓动**、**16 个时长**。

### Easing

| CSS 变量 | 值 | 用途 |
| --- | --- | --- |
| `--ml-ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | 通用强调曲线，起止都在屏内。 |
| `--ml-ease-emphasized-accelerate` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | 强调型退场。 |
| `--ml-ease-emphasized-decelerate` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | 强调型入场。 |
| `--ml-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | 实用型，起止都在屏内。 |
| `--ml-ease-standard-accelerate` | `cubic-bezier(0.3, 0, 1, 1)` | 实用型退场。 |
| `--ml-ease-standard-decelerate` | `cubic-bezier(0, 0, 0, 1)` | 实用型入场。 |
| `--ml-ease-legacy` | `cubic-bezier(0.4, 0, 0.2, 1)` | 旧版 FastOutSlowIn，兼容旧实现。 |
| `--ml-ease-legacy-accelerate` | `cubic-bezier(0.4, 0, 1, 1)` | 旧版退场。 |
| `--ml-ease-legacy-decelerate` | `cubic-bezier(0, 0, 0.2, 1)` | 旧版入场。 |
| `--ml-ease-linear` | `cubic-bezier(0, 0, 1, 1)` | 匀速：加载、进度等持续运动。 |

### Duration

| CSS 变量 | 毫秒 | CSS 变量 | 毫秒 |
| --- | --- | --- | --- |
| `--ml-duration-short1` | 50 | `--ml-duration-medium1` | 250 |
| `--ml-duration-short2` | 100 | `--ml-duration-medium2` | 300 |
| `--ml-duration-short3` | 150 | `--ml-duration-medium3` | 350 |
| `--ml-duration-short4` | 200 | `--ml-duration-medium4` | 400 |
| `--ml-duration-long1` | 450 | `--ml-duration-extra-long1` | 700 |
| `--ml-duration-long2` | 500 | `--ml-duration-extra-long2` | 800 |
| `--ml-duration-long3` | 550 | `--ml-duration-extra-long3` | 900 |
| `--ml-duration-long4` | 600 | `--ml-duration-extra-long4` | 1000 |

官方提示：动作跨越的面积越大，时长应越长（小型组件 → 全屏/环境动效）。

### 平台差异提示

Android Material Components 的 `Motion.md` 里，部分同名属性的默认曲线与 Web token 不同：例如 `motionEasingEmphasizedInterpolator` 在 Android 使用一条 path 曲线，`motionEasingStandardInterpolator` 默认是 FastOutSlowIn。**本库统一采用 Material Web v0_192 的 CSS 值，不混用 Android 默认值。** 如果目标平台是 Android 原生，请以 androidx / MDC 源码为准。

## 5. 四种转场模式（transition patterns）

| 模式 | 中文 | 用来做什么 | 本库对应配方 |
| --- | --- | --- | --- |
| Container transform | 容器变换 | 一个容器元素变形成另一个，建立两者之间的可见联系；卡片 → 详情页、封面 → 播放页。 | [`card-expand`](../snippets/card-expand.html) |
| Shared axis | 共享轴 | 有空间或导航关系的内容沿同一 X / Y 轴进出；向导、分页、同级 Tab。 | [`tabs-shared-axis`](../snippets/tabs-shared-axis.html) |
| Fade through | 淡出淡入 | 旧内容先淡出并缩小，新内容再淡入放大，两者不同时出现；关联不强的顶层页面切换。 | [`tabs-fade-through`](../snippets/tabs-fade-through.html) |
| Fade | 淡入淡出 | 屏幕内元素的出现或消失；dialog、menu、snackbar、FAB。 | 未单独做配方，可用 CSS `opacity` 实现。 |

定义参考 Material Design 官方过渡模式文档与 MDC-Android `Motion.md`。本库的三个转场配方是**面向 Web 的原创实现**（View Transitions API + Web Animations API），不是 Android 库源码的移植。

## 6. 本库配方实际用到的 token

| 配方 | 用到的动效 token / 参数 |
| --- | --- |
| `button-ripple` | 按压缩放用 `--ml-spring-expressive-fast-spatial-*`；涟漪扩散用 `--ml-ease-emphasized-decelerate`，640ms。 |
| `button-arrow` | 箭头滑移用 `--ml-spring-expressive-fast-spatial-*`。 |
| `button-like` | 回弹为配方自带的 `cubic-bezier(0.34, 1.56, 0.64, 1)`；外圈用 `--ml-ease-emphasized-decelerate`。 |
| `theme-toggle` | 日月切换用 `--ml-spring-expressive-fast-spatial-*`；圆形揭示用 `--ml-ease-emphasized`，520ms。 |
| `tabs-fade-through` | 退场 `--ml-duration-short2`（100ms）+ `--ml-ease-emphasized-accelerate`；入场 `--ml-duration-short4`（200ms）+ `--ml-ease-emphasized-decelerate`；缩放 0.92；共 300ms。 |
| `tabs-shared-axis` | 退场 200ms + `--ml-ease-emphasized-accelerate`；入场 `--ml-duration-medium2`（300ms）+ `--ml-ease-standard`，延迟 30ms；位移 ±28/32px。 |
| `card-expand` | View Transitions 共享元素组 480ms + `--ml-ease-emphasized`；降级入场用 `--ml-spring-expressive-default-spatial-*`；退场 180ms + `--ml-ease-emphasized-accelerate`。 |
| `music-playpause` | 图标切换用 `--ml-spring-expressive-fast-spatial-*`。 |
| `music-vinyl` | 唱片 16s 匀速旋转；唱臂落下用 `--ml-spring-expressive-default-spatial-*`，700ms。 |
| `music-equalizer` | 配方自带的交替循环（各柱 640–900ms）。 |
| `music-player` | 组合上述音乐配方；进度条按 `data-ml-duration` 模拟推进。 |
| 加载类 | 旋转、脉冲、涟漪、骨架屏是配方自带的循环；弧线伸缩与进度条快慢变化借助 `--ml-ease-emphasized`。 |

> 加载类与音乐类的“持续循环”没有固定的 Material 官方时长，文件里已注明为原创配方节奏，不应当作 Google 参数引用。

## 7. 来源

- 官方文档：[Motion — How it works](https://m3.material.io/styles/motion/overview/how-it-works)、[Motion — Specs](https://m3.material.io/styles/motion/overview/specs)、[Easing and duration — tokens & specs](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)、[Transition patterns](https://m3.material.io/styles/motion/transitions/transition-patterns)
- 参数源码（Apache-2.0）：[`ExpressiveMotionTokens.kt`](https://github.com/androidx/androidx/blob/76990c62ac531d3642e624e35eeadfe2298505b7/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt)、[`StandardMotionTokens.kt`](https://github.com/androidx/androidx/blob/76990c62ac531d3642e624e35eeadfe2298505b7/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt)、[`MotionScheme.kt`](https://github.com/androidx/androidx/blob/160825094a81825468a95b115bfb1b541e549856/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt)
- 曲线 token（Apache-2.0）：[`_md-sys-motion.scss` v0_192](https://github.com/material-components/material-web/blob/60c0cfa58ad135c189cb0fa95c5f2744499f0327/tokens/versions/v0_192/_md-sys-motion.scss)
- 使用指导（Apache-2.0）：[`docs/theming/Motion.md`](https://github.com/material-components/material-components-android/blob/ed6c81bd5a5cbdfc0374725ac1b8a37850969bf9/docs/theming/Motion.md)

完整的许可说明、提交号与“用了什么 / 没用什么”见 [sources-and-licenses.md](sources-and-licenses.md)。
