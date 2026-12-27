# 摆锤切屏 Pendulum-Switch

> id: `pendulum-switch` · 分类：奇想 · 原创实验 · 整线分界 + 物理摆动 + 界面揭示

点击舞台或右下角按钮，一条**大摆锤的长线**从画面外摆进来。上面只看得见一条线，靠下才挂着一颗圆锤。**整条线就是画面的分界**：线的这一侧还是原画面，另一侧已经换成新画面。它从右边摆进来、往左边摆出去，摆过去就切好了；再点一下，又从左边摆回来。

## 它怎么动

1. 舞台里叠着两个完整的界面：**A · 学务总览**（暖色上午）与 **B · 夜间实验场**（深色夜间）。静止时只显示当前界面，另一个 `aria-hidden`。
2. 大摆锤的悬挂点在舞台**上方的画面外**。所以静止时你看不见它——它停在舞台侧边之外；点击后，长线从顶边的右侧进入，扫过整块舞台（线经过竖直→斜向的过程），从顶边另一侧出去。圆锤在线的靠下位置（竖直时大约在舞台 80% 高度），悬挂点本身也在画面外，不会看到轴。
3. 摆动是半周期单摆：

   ```text
   θ(t) = 起始角 · cos(π·t)        // t ∈ [0,1]，约 1150ms
   起始角：右→左时 +θmax；左→右时 −θmax
   ```

   `θmax = atan(0.54·w / py)`，`py ≈ 0.24·h` 是悬挂点高于舞台顶边的距离；这个值保证摆到两端时**整条线都在舞台外**，不会留下一根尾巴。
4. **整条线是分界**：线过悬挂点 `(px, pivotY) = (w/2, −py)`，方向 `(sinθ, cosθ)`；法向 `(cosθ, −sinθ)`。对舞台上的点 `(x,y)` 算
   `f = (x−px)·cosθ − (y−pivotY)·sinθ`。
   - 从右往左摆：线的左侧是原画面 → 保留 `f ≤ 0`；右侧 `f > 0` 显示新画面。
   - 从左往右摆：线的右侧是原画面 → 保留 `f ≥ 0`；左侧 `f < 0` 显示新画面。
   把舞台矩形与对应半平面求交（Sutherland–Hodgman，最多 5 个顶点），写进旧画面的 `clip-path: polygon(...)`。**没有用圆锤的 x 坐标**——分界就是那条斜线本身。
5. 摆锤运动方向交替：第一次**右 → 左**（线的左边旧、右边新）；摆完后摆锤刚好停在左侧画面外，此时新界面已经是当前界面。再次点击就**左 → 右**（线的右边旧、左边新），切回上一个界面。不需要把摆锤传回起点。
6. 摆动期间旧画面被半平面逐渐裁掉，新画面在另一侧露出；结束后切换当前/目标界面、更新按钮文字与 `aria-live`。摆动中按钮禁用，重复点击会被忽略。
7. 点击舞台任意处或右下角按钮都能触发；键盘用按钮即可。

## 用法

```html
<div class="ml-pswing" data-ml-pswing data-current="a">
  <div class="ml-pswing__stage">
    <section class="ml-pswing__screen ml-pswing__screen--a is-current" data-screen="a">
      <div class="ml-pswing__ui">…你的第一个界面…</div>
    </section>
    <section class="ml-pswing__screen ml-pswing__screen--b" data-screen="b" aria-hidden="true">
      <div class="ml-pswing__ui">…你的第二个界面…</div>
    </section>
    <div class="ml-pswing__line" aria-hidden="true">
      <span class="ml-pswing__bob"></span>
    </div>
    <button class="ml-pswing__btn" type="button" data-ml-pswing-toggle>摆到 B</button>
  </div>
  <p class="ml-pswing__sr" data-ml-pswing-sr aria-live="polite">当前显示：…</p>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/pendulum-switch/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/pendulum-switch/script.js" defer></script>
```

- 两块界面：`.ml-pswing__screen--a` 与 `--b`，初始给 `a` 加 `is-current`、`b` 加 `aria-hidden="true"`；脚本按当前状态切换 `is-current` / `is-next`。
- 界面里的文字是真实 DOM；把每个屏幕的标题放在 `.ml-pswing__title` 里，脚本会拿它来组装按钮 `aria-label` 与状态句。
- 摆锤线的几何全部由脚本按舞台实际宽高算好写进 `--ps-*` 自定义属性：`--ps-pivot-x/y`（悬挂点，y 为负，在舞台上方）、`--ps-ray`（线长）、`--ps-angle`（CSS 旋转角）、`--ps-bob` / `--ps-bob-l`（圆锤大小与在线上位置）。
- 舞台高度用 `--ml-pswing-height` / `--ml-pswing-height-mobile`。
- 若只想点击按钮切换而不让整块舞台可点，把 `stage.addEventListener('click', swing)` 删掉即可。

## 无障碍与减弱动效

- 两套界面都是真实 DOM；非当前画面 `aria-hidden="true"`，不参与读屏。
- 唯一可聚焦的控件是原生 `<button>`：动态 `aria-label`、`:focus-visible`、禁用态；舞台点击只是给指针用户的额外便利。
- `.ml-pswing__sr` 设有 `aria-live="polite"`，切换后播报当前显示哪一屏、下一次摆的方向、线条哪边是旧画面哪边是新画面。
- `prefers-reduced-motion: reduce`：不播放摆动，点击立即切换两块界面的显示与文案；摆锤保持在画面外。

## 尺寸与兼容

- 设计宽度最大 480px；高度 330px（≤600px 宽时 310px）。在 md 卡片中居中；390px 宽的手机上也按几何计算摆入/摆出，不会露尾巴。
- 只依赖 CSS transform、clip-path 与原生 JS；无 Canvas、无第三方库、无图片。
- `ResizeObserver` 只在空闲时重新计算几何并让摆锤保持在下一摆的起点；摆动中忽略缩放，避免半途跳变。

## 来源

原创配方（本项目）。半周期单摆角度、整条线的半平面裁剪与摆锤视觉均为手写；没有使用外部库或素材。
