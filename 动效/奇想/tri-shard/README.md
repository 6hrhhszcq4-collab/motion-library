# 三角裂幕 Tri-Shard

> id: `tri-shard` · 分类：奇想 · 原创实验 · Canvas 2D

一整面彩色玻璃被切成三角色块。先让碎片从四面飞回来拼好，再从中心把整面玻璃向外抽拉、撕开，露出下面的页面。

## 它怎么动

1. **拼合**：三角形从屏幕外的随机方向飞回，带一点回弹地落到自己的位置，拼成一张没有缝隙的马赛克（约 0.76s）。
2. **绷住**：短暂停顿约 0.26s，让眼睛记住这面完整的彩色玻璃。
3. **抽开**：每片先向内吸一口气（约 16% 的时间），再加速朝远离中心的方向被拽出屏幕；飞行中各自旋转 0～40°、放大 5%～17%。越靠外的碎片越晚起步，营造从中心「拉开一整面幕」的层次。

随机来自 `data-seed` 的种子 PRNG：顶点会抖动，但依然共用同一个三角网格，所以永远严丝合缝；颜色沿一条渐变带取样，再加一点随机明度扰动。

## 怎么用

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

需要引入的文件（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/tri-shard/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/tri-shard/script.js" defer></script>
```

- `data-palette`：`prism`（默认）/ `ocean` / `ember`。
- `data-seed`：数字，决定构图；连续点「重播」会换种子，所以每次拉开的构图都略有不同。
- 「重播」：拼合 → 绷住 → 拉开；在预览舞台内进行。
- 「全屏拉开」：临时在 `body` 上创建一个 `.ml-tri-veil` 遮罩，覆盖整个视口，把整屏拼好再抽开，露出当前页面。完成后自动移除、解除滚动锁定。
- 只想当加载完成后进入内容的遮罩：让 `.ml-tri__stage` 铺满你的容器（或自己写一个 `position: fixed; inset: 0` 的版本，参考 `openVeil` 函数），内容放在 `.ml-tri__content` 里。
- 不需要 `data-palette` 之外的配置。舞台圆角用 `--ml-tri-radius`，高度用 `--ml-tri-height`。

## 无障碍与减弱动效

- 画布 `aria-hidden="true"`；真正的内容是 DOM 里的标题、说明与按钮，始终在读屏树里。
- 操作使用原生 `button`，有 `:focus-visible` 焦点圈。
- `prefers-reduced-motion: reduce` 时：画布立即隐藏显示内容，「全屏拉开」不执行，不播放任何位移/旋转。

## 性能

- 只在动画进行时 `requestAnimationFrame`；静止时是一张已经画好的马赛克。
- 设备像素比封顶 2；三角数量按面积自动计算（约 100–160 片）。
- 窗口尺寸改变时只针对预览画布重新布局；正在播放时不会强行打断。

## 来源

原创实现（本项目）。不依赖外部库，没有使用 Google 的代码或素材；`style.css` 自己声明了 `.ml-tri-*` 的全部样式。核心是抖动的三角网格 + Canvas 2D 轨迹与 Canvas 裁剪。
