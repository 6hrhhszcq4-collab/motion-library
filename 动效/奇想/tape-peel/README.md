# 胶带撕开 Tape-Peel

> id: `tape-peel` · 分类：奇想 · 原创实验 · 拖拽揭示

一张用胶带贴住的暖色便笺盖着下面的内容。右下角有一枚圆扣——抓住了，往左上拉，纸角会像被掀起一样折回来，露出下面的深色一角；松手时如果已经过了一半，整张纸就被撕走。

## 它怎么动

- 下层是深色内容（`.ml-tape__under`），上层是带横线纹理的暖色便笺（`.ml-tape__sheet`）。
- 拖动右下角圆扣时，脚本按指针位移算出 `progress`（0→1），然后：
  - 便笺的 `clip-path` 变成五边形：`(0,0) → (w,0) → (w, h-p) → (w-p, h) → (0,h)`。`p = progress × (w + h + 8)`，所以撕到 1 时整张便笺正好被斜线切光；
  - 右下角出现一枚 `<div class="ml-tape__fold">`，尺寸为 `p × p`，用 `clip-path: polygon(0 0, 100% 0, 0 100%)` 画成被折回来的三角形，带背面的渐变与阴影；
  - `progress > 0.82` 时便笺淡出，`progress > 0.999` 时露出完整底层。
- 松手：`progress ≥ 0.42` 续撕到底（约 560ms `easeInOutCubic`），否则用 420ms 弹回。
- 点「撕开看看」自动撕到 100%；再点「贴回去」回到密封状态。
- 圆扣用 `setPointerCapture`，指针移出舞台也能继续拖；`touch-action: none` 让触屏能拖。

## 用法

```html
<div class="ml-tape" data-ml-tape>
  <div class="ml-tape__stage">
    <div class="ml-tape__under">
      <p class="ml-tape__kicker">UNDER THE TAPE</p>
      <h4 class="ml-tape__title">被你发现了。</h4>
      <p class="ml-tape__text">胶带撕开，底下是另一张纸……</p>
    </div>
    <div class="ml-tape__sheet">
      <span class="ml-tape__tape-strip" aria-hidden="true"></span>
      <p class="ml-tape__kicker">STICKY NOTE · 01</p>
      <h4 class="ml-tape__title">别急着读完。</h4>
      <p class="ml-tape__text">右下角有一枚圆扣。抓住它，往左上拖。</p>
    </div>
    <div class="ml-tape__fold" aria-hidden="true"></div>
    <button class="ml-tape__handle" type="button" aria-label="拖住右下角，撕开便笺">撕开</button>
    <button class="ml-tape__toggle" type="button" data-ml-tape-toggle>撕开看看</button>
  </div>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/tape-peel/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/tape-peel/script.js" defer></script>
```

- 舞台高度：`--ml-tape-height`（桌面 252px）/ `--ml-tape-height-mobile`（≤600px 时 270px）。
- 便笺和底层的文字、颜色都写在 `style.css` 里，可按自身品牌替换。
- 如果只想要「按一下自动撕」而无拖拽：删掉 `.ml-tape__handle` 按钮即可，脚本会自动跳过拖动逻辑。

## 无障碍与减弱动效

- 「撕开看看 / 贴回去」是原生按钮，有 `:focus-visible` 轮廓；圆扣也有 `aria-label`。
- 底层内容始终在 DOM 里，不会因为被盖住就从读屏树里消失。
- 键盘用户用「撕开看看」即可完成全部揭示流程，不依赖拖动。
- `prefers-reduced-motion: reduce`：点击直接切换、无过渡；拖动无效，只保留按钮。

## 来源

原创配方（本项目）。视觉用 DOM + `clip-path` + 折角三角形 + 指针事件；没有图片或第三方库。
