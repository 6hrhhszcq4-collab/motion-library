# 钟摆波 Pendulum-Wave

> id: `pendulum-wave` · 分类：奇想 · 原创实验 · Canvas 2D 物理玩具

15 个长度略有不同的彩色钟摆从同一起点甩出。因为周期各不相同，它们慢慢错开、排出一道没有人指挥的波。

## 物理在哪儿

每个摆都是单摆的小角度近似：

```text
θ(t) = A · cos(ω·t)
ω = √(g / L) × 归一化
```

- 从左到右，绳长 `L` 从最长逐渐缩短到约 70%（`0.86 → 0.70 × Lmax`）。
- 摆长越短，频率越快。它们全部从 `θ(0)=A`（最右端同一相位）出发，最初像一堵整齐的斜线；随着相位差累积，慢慢变成交错摆动的波。
- 振幅 `A = 0.34 rad`；角频率整体缩放为 `2.35·√(Lmax/L)`，让节奏适合桌面观看，而不是真的在地球重力下晃很久。
- 每帧绘制：顶部横梁、从轴到摆球的细绳（0.56 透明度）、带白色高光的彩色摆球，以及轴点。
- 颜色、摆数量、画布尺寸都从属性 / CSS 变量读取。

## 用法

```html
<div class="ml-pendulum" data-ml-pendulum data-count="15"
     role="img" aria-label="一排周期略有不同的彩色钟摆，慢慢错开形成波浪">
  <canvas class="ml-pendulum__canvas" aria-hidden="true"></canvas>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/pendulum-wave/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/pendulum-wave/script.js" defer></script>
```

- `data-count`：钟摆数量（5–25，默认 15）。
- `--ml-pendulum-height` / `--ml-pendulum-height-mobile`：画布高度。
- `--ml-pendulum-c1` ~ `--ml-pendulum-c4`：四个颜色，按索引循环。
- 它只是一个会动的装饰；若要暂停，从 DOM 移除节点即可（没有全局控制器）。

## 无障碍与减弱动效

- 容器 `role="img"` + `aria-label` 描述它是什么；画布 `aria-hidden="true"`。
- 纯装饰，不进入 Tab 顺序，无交互，不承载信息。
- `prefers-reduced-motion: reduce`：不运行 rAF，直接画一个物理上已经错开的中段静态帧（约 4.5 秒处）。
- 不在视口内时自动暂停，不会在后台持续耗电。

## 来源

原创配方（本项目）。单摆近似 + Canvas 2D；没有外部物理引擎，也没有第三方代码。
