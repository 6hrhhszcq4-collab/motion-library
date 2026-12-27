# 果冻方格 Jelly-Grid

> id: `jelly-grid` · 分类：奇想 · 原创实验 · 指针交互

一块彩色的软糖方格。鼠标滑过时，附近的格子被吸过去、鼓起、轻轻旋转；松手或离开又弹回。按一下，一圈波浪从落点弹开。

## 它怎么动

- 默认 9 × 5 共 45 个圆角格子；颜色从左上（蓝）沿对角线过渡到右下（橙、绿、黄）。
- 指针移动时，脚本用 `requestAnimationFrame` 合并事件，计算每个格子到指针的距离与指数衰减：
  - 靠近指针的格子沿指针方向位移并放大最多约 24%；
  - 位移方向交叉产生最多约 2° 的旋转；
  - 离开影响半径的格子回到无变换。
- 格子自身的 `transform` 使用 M3 Expressive 的 fast spatial 弹簧曲线（带一点过冲），所以回弹会有果冻的滞后感。
- `pointerdown` 时按距离给每个格子算不同的 `animation-delay`，从落点扩散出一圈「鼓起—缩小—回弹」的波浪。

## 用法

```html
<div class="ml-jelly" data-ml-jelly data-cols="9" data-rows="5" role="img" aria-label="会随指针流动的果冻方格">
  <div class="ml-jelly__grid" aria-hidden="true"></div>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/jelly-grid/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/jelly-grid/script.js" defer></script>
```

- `data-cols` / `data-rows`：3–16 列、2–10 行；默认 9×5。
- `--ml-jelly-c1` ~ `--ml-jelly-c4`：四档颜色。
- 容器宽度由父级决定；默认最大宽度 480px。

## 无障碍与减弱动效

- `role="img"` + `aria-label` 说明这是一个可互动的装饰；格子本身 `aria-hidden`。
- 不进入键盘 Tab 顺序，不承载信息或操作。
- `prefers-reduced-motion: reduce` 时：不监听指针跟随效果、不播放波浪，保留静止的彩色方格。

## 来源

原创配方（本项目）。DOM 网格、CSS 变量与 Canvas 无关；没有引入外部动画库或图片。
