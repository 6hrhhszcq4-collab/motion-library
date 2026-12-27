# Fluent 滑块 · 界面缩放

> `fluent-slider` · 表单

一个 Fluent 2 风格的滑块：强调色进度条随原生 range 拖动实时填充，thumb 在悬停与拖动时放大并浮出一圈柔光，数值输出同步更新。

## 怎么用

把 `demo.html` 放进页面，并按 `registry.json` 里该配方的 `dependencies` 引入对应 CSS / JS。

```html
<div class="fsl" data-fsl style="--fsl-accent:#0078d4; --fsl-value:50%">
  <div class="fsl__head">
    <span class="fsl__label" aria-hidden="true">界面缩放</span>
    <span class="fsl__value" aria-hidden="true" data-fsl-value>125%</span>
  </div>
  <input class="fsl__input" type="range" min="75" max="175" step="5" value="125" aria-label="界面缩放" data-fsl-input>
  <div class="fsl__ends" aria-hidden="true"><span>75%</span><span>175%</span></div>
</div>
```

## 可调参数

- `--fsl-accent`（默认 `#0078d4`）：进度段、thumb 环与焦点外框的强调色。
- `--fsl-width`（默认 `300px`）：滑块整体最大宽度。
- `--fsl-value`（默认 `50%`）：由脚本根据当前值写入的进度百分比（0–100%），一般不用手改。

## 无障碍与减弱动效

原生 input[type=range]，aria-label="界面缩放"，min 75 / max 175 / step 5 / value 125；键盘方向键、PageUp / PageDown、Home / End 均为浏览器原生行为；可见的标签与值由 aria-hidden 避免重复，读屏直接从 range 获得名称与当前值；2px 强调色 focus-visible 外框；无跳焦或自定义拖拽劫持。

prefers-reduced-motion: reduce 时 thumb 的放大与柔光过渡压缩为即时，拖动与数值同步不受影响。

## 来源

原创 Fluent 2 / Windows 11 风格滑块，非微软官方；4px 轨道、强调色环 thumb、悬停与拖动放大节奏参考 Fluent UI React v9 Slider 与 Windows 11 控件观感，时长取自 durationFast 150ms 与 durationNormal 180ms。
