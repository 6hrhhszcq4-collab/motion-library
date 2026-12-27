# Fluent 文本框 · 浮动标签

> `fluent-textbox` · 表单

一个 Fluent 2 风格单行文本框：聚焦时标签上浮，底部强调色线从中心展开；有内容时淡入清除按钮，删除时线收回、标签落回。

## 怎么用

把 `demo.html` 放进页面，并按 `registry.json` 里该配方的 `dependencies` 引入对应 CSS / JS。

```html
<div class="ftb" data-ftb data-filled="false" style="--ftb-accent:#0078d4">
  <input class="ftb__input" id="ftb-input" type="text" inputmode="email" autocomplete="off" spellcheck="false" placeholder=" " data-ftb-input>
  <label class="ftb__label" for="ftb-input">邮箱地址</label>
  <span class="ftb__line" aria-hidden="true"></span>
  <button class="ftb__clear" type="button" tabindex="-1" aria-label="清除输入" data-ftb-clear>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
  </button>
</div>
```

## 可调参数

- `--ftb-accent`（默认 `#0078d4`）：聚焦时强调线、浮动标签与光标的强调色。
- `--ftb-width`（默认 `280px`）：文本框最大宽度。
- `--ftb-duration`（默认 `180ms`）：标签上浮、下划线与清除按钮的出现时长。

## 无障碍与减弱动效

原生 input + 可见 label（for/id 绑定），聚焦时标签上浮且变强调色，下划线扩展作为清晰焦点指示；清除按钮是原生 button、aria-label="清除输入"，空值时 tabindex=-1 且不可点，有值时进入 Tab 顺序；清除后输入框重新获得焦点；装饰性下划线与图标 aria-hidden。

prefers-reduced-motion: reduce 时标签上浮、下划线展开与清除按钮的过渡即时完成，功能与焦点行为不变。

## 来源

原创 Fluent 2 风格单行文本框，非微软官方；浮动标签、聚焦强调线与清除按钮的动效节奏参考 Fluent 2 表单控件与 Fluent UI React v9 motion tokens（durationFast–Normal，curveDecelerateMax/Mid）。
