# 像素溶解 Dither-Dissolve

> id: `dither-dissolve` · 分类：奇想 · 原创实验 · Canvas 2D + 有序抖动

两个完全由代码画出来的像素场景——暖色的黄昏 **DUSK** 与冷色的夜潮 **TIDE**。点一下按钮，整幅图以 8×8 Bayer 抖动的顺序，一块一块像素地溶解成另一幅。

## 两个场景是什么

- **DUSK · A**：紫红到橙黄的渐变天空、右上一轮太阳与柔光、几颗用哈希确定的星星、两层深紫色山丘。
- **TIDE · B**：深蓝到青绿的夜海天空、偏左的浅青月亮、星星、三层用正弦曲线推出来的波浪与浪尖高光。
- 两者都是逐像素计算 RGB，不加载任何图片。画布内部宽度约等于 CSS 宽度 / 4–6px，所以放大后每个色块就是一颗像素。

## 溶解怎么算

```text
Bayer 8×8 阈值 b ∈ [0,1]
threshold = 0.8·b + 0.2·(0.55·x + 0.45·y)
若 threshold ≤ progress 则显示 B 的像素，否则显示 A 的像素
```

`progress` 由 `easeInOutCubic` 从 0 推到 1（约 0.9–1.1s）。加了一点左上→右下的位置偏置，避免溶解看起来完全是规则的格子。再点一次就反向溶回 A。

## 用法

```html
<div class="ml-dither" data-ml-dither>
  <div class="ml-dither__frame">
    <canvas class="ml-dither__canvas" role="img" aria-label="像素溶解示例"></canvas>
    <div class="ml-dither__bar">
      <span class="ml-dither__label" data-ml-dither-label>DUSK · A</span>
      <button class="ml-dither__btn" type="button" data-ml-dither-toggle>溶解 → TIDE</button>
    </div>
  </div>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/dither-dissolve/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/dither-dissolve/script.js" defer></script>
```

- 画布高度：`--ml-dither-height`（250px）/ `--ml-dither-height-mobile`（268px）。
- 换你自己的两张图：把 `sceneA(x,y,w,h)` 与 `sceneB(x,y,w,h)` 的返回颜色改成从 `ImageData` 取样即可；抖动与按钮逻辑通用。
- 如果只想要静态像素风背景，把按钮删掉，画布会停在 A。

## 无障碍与减弱动效

- 画布 `role="img"` + 描述性 `aria-label`，描述「亮/暗两个场景」而不是把动画当作唯一信息。
- 标签 `DUSK · A` 与按钮文字会随状态改变；按钮设置 `aria-pressed`。
- `prefers-reduced-motion: reduce`：不做逐帧溶解，点按钮立即切换，文字同步更新。

## 来源

原创配方（本项目）。场景、抖动矩阵与像素渲染都是手写；没有使用外部图片、贴图或第三方库。
