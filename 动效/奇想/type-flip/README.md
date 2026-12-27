# 活字翻牌 Type-Flip

> id: `type-flip` · 分类：奇想 · 原创实验 · CSS 3D 字砖

把一句标题拆成一块块活字字砖：入场时它们依次从背面翻出来；悬停时当前字砖抬起、邻居轻轻点头；按「翻一句」，整排字砖翻走，再翻出下一句。

## 它怎么动

- 每个字符是一块独立的字砖（`.ml-typeflip__tile`），共用一个 `perspective: 760px` 的三维舞台。
- 入场：每块字砖 `rotateX(-92deg) → 12deg → 0deg`，按索引每隔 48ms 错峰，带轻微下落到位的弹性；首字使用主色渐变，其余是纸面卡片。
- 悬停：当前字砖 `translateY(-6px) rotate(-2.5deg) scale(1.06)`，紧挨着的下一块轻轻下沉、反向旋转，像被碰了一下。
- 翻面：所有字砖按索引 26ms 错峰 `rotateX(0 → 88deg)` 并上移淡出（约 300ms + 错峰），然后替换文案、重新入场。翻面期间按钮禁用。
- 文案来自 `data-phrases`，用 `|` 分隔，循环播放。

## 用法

```html
<div class="ml-typeflip" data-ml-typeflip
     data-phrases="动效，要有脾气。|把字翻个面。|灵感，翻页就来。"
     role="group" aria-label="活字翻牌标题示例">
  <p class="ml-typeflip__sr">动效，要有脾气。</p>
  <div class="ml-typeflip__tiles" aria-hidden="true"></div>
  <button class="ml-typeflip__btn" type="button" data-typeflip-next>翻一句</button>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/type-flip/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/type-flip/script.js" defer></script>
```

- 字砖大小：`--ml-tile-w`（默认 `clamp(38px, 4.8vw, 50px)`）。
- 不想要「翻一句」按钮时，可以只保留字砖区，JS 仍会在入场时播放翻牌。
- 文案中的空格会变成窄的空字砖；标点也会占一块字砖，这是活字的趣味。

## 无障碍与减弱动效

- 屏幕阅读器读到的是 `.ml-typeflip__sr` 里的真实文案；装饰字砖全部 `aria-hidden="true"`，换句时同步更新隐藏文案。
- 字砖不进入 Tab 顺序；唯一的控件是原生按钮「翻一句」，禁用状态也是原生 `disabled`。
- `prefers-reduced-motion: reduce`：不加翻入/翻出类，悬停位移禁用，直接切换文字。

## 来源

原创配方（本项目）。DOM 字砖 + CSS 3D transform / perspective；没有使用第三方文字动画库。
