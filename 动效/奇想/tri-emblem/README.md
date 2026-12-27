# 三角徽记 Tri-Emblem

> id: `tri-emblem` · 分类：奇想 · 原创实验 · Canvas 2D

36 个小三角形从四周飞回来，拼成一个会呼吸的三角徽记，停一会儿又散开。一个不太安分的加载指示器。

## 几何与节奏

- 6 阶三角形网格：21 个正三角 + 15 个倒三角 = 36 片。它们共用同一个网格，飞入后严丝合缝（每片缩到 0.88，留下细缝）。
- 3 秒一个循环：
  - 0%–36%：由下往上错峰的 `easeOutBack`，碎片从随机方向飞回，带一点回弹；
  - 36%–69%：整体轻轻左右摇摆 ±3°，每片三角形按相位依次鼓起，像在读一个波；
  - 69%–95%：向随机方向散开并淡出；
  - 95%–100%：留白一瞬，再从头开始。
- 颜色来自三组从 CSS 读出的颜色：`--ml-emblem-c1` / `-c2` / `-c3`；会随深浅主题更新。
- 只在画布进入视口时循环；离开视口就暂停并以静态帧停住。

## 用法

```html
<div class="ml-emblem" role="status" data-ml-triemblem>
  <canvas class="ml-emblem__canvas" aria-hidden="true"></canvas>
  <span class="ml-emblem__label">加载中…</span>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/tri-emblem/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/tri-emblem/script.js" defer></script>
```

- 大小用 `--ml-emblem-size`（默认 170px）。
- 配色用 `--ml-emblem-c1`、`--ml-emblem-c2`、`--ml-emblem-c3`。
- 把可见的加载文字换成你的业务文案（如「正在生成…」）即可，它同时也是读屏器读到的内容。

## 无障碍与减弱动效

- 容器 `role="status"`；画布 `aria-hidden="true"`；可见文字「加载中…」就是无障碍名称。
- `prefers-reduced-motion: reduce` 时不循环，只绘制一个静态的、拼好的徽记。
- 没有焦点和交互陷阱：它只是一个状态指示器。

## 来源

原创配方（本项目）。无外部库、无 Google 素材；实现位于 `script.js`（三角网格 + Canvas 2D + IntersectionObserver）。
