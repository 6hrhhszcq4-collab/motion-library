# Fluent 加载按钮 · 保存状态

> 动效 id：`fluent-loading-button` · 分类：加载 · 尺寸：md · 需要 JS

一个 **单独的 Fluent 2 主按钮状态机**，直接落在库的舞台上：没有自带托盘、描述或卡片底。点击「保存更改」→ 图标变旋转细环、文案「正在保存…」→ 约 1.2s 后变绿显示对勾与「已保存」→ 约 1.4s 后回到可再次点击的空闲态。

> 状态为本地定时模拟，不发送网络请求、不保存数据。

## 可复用 HTML

```html
<div class="flb" data-flb data-flb-state="idle" style="--flb-accent:#0078d4">
  <button class="flb__button" type="button" data-flb-button aria-busy="false">
    <span class="flb__icon" aria-hidden="true">
      <svg class="flb__glyph flb__glyph--save" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M5 4.5h11.3L20 8.2v11.3H5Z"/><path d="M8.2 4.5v5.2h7V4.5M8.2 19.5v-5.7h7.6v5.7"/></svg>
      <span class="flb__spinner"></span>
      <svg class="flb__glyph flb__glyph--check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M5 12.6l4.3 4.3L19 7.2"/></svg>
    </span>
    <span class="flb__label" data-flb-label>保存更改</span>
  </button>
  <p class="flb__sr" role="status" aria-live="polite" data-flb-status></p>
</div>
```

## 状态机

| `data-flb-state` | 文案 | 图标 | `aria-busy` | `aria-disabled` | 读屏状态 |
| --- | --- | --- | --- | --- | --- |
| `idle` | 保存更改 | 软盘 | `false` | 无 | 空 |
| `loading` | 正在保存… | 旋转细环 | `true` | `true` | 正在保存，请稍候。 |
| `success` | 已保存 | 对勾 | `false` | `true` | 已保存。 |

忙碌 / 成功时再点会被忽略。成功后停留 `SUCCESS_MS` 自动回到空闲。`script.js` 顶部的 `LOADING_MS = 1200`、`SUCCESS_MS = 1400` 可按需修改。按钮最小宽度由 `--flb-min-width`（默认 `172px`）固定，文案变化不跳宽。

## 动效

填充色 180ms `curveDecelerateMax`（成功切到 `--flb-ok` `#107c10`）；图标交叉淡入 160ms、缩放 180ms；按下下沉 1px / 120ms；spinner 760ms 线性旋转。按钮整体 40px 高、4px 圆角、14px/600 白字，参考 Fluent 2 主按钮，非微软官方。

## 可调参数

`--flb-accent`（默认 `#0078d4`，空闲 / 加载中的填充） · `--flb-ok`（`#107c10`，成功绿） · `--flb-min-width`（`172px`，最小宽度）。

## 接入与无障碍

- 依赖：`motion/tokens.css` → `motion/motion.css` → `动效/加载/fluent-loading-button/style.css`；JS：`motion/motion.js` → `动效/加载/fluent-loading-button/script.js`。样式脚本自包含。
- 自动初始化 `[data-flb]`；动态插入可调用 `window.FluentLoadingButton.init()`。无固定 id，可同页多实例。
- 原生 `button`；加载中 `aria-busy="true"`，忙碌与成功使用 `aria-disabled="true"` 保留焦点并拦截重复点击；隐藏的 `role="status"` 区域播报进度；键盘焦点用主题对比 2px 外框（`outline-offset: 2px`）；图标与 spinner 为 `aria-hidden`。
- 深色主题通过祖先或自身的 `data-theme="dark"` 启用，仅影响焦点外框与按钮阴影等，按钮填充色不变。
- `prefers-reduced-motion: reduce` 时过渡压缩到 0.001ms、按下不位移、spinner 停转（保留静态细环），本地状态计时照旧、读屏播报继续。

接入真实异步请求时，可保留 CSS，自行管理 `data-flb-state`、文案与 ARIA，并用 Promise 驱动状态切换。

## 文件

`motion.json` · `demo.html` · `style.css` · `script.js` · `README.md`（均在 `动效/加载/fluent-loading-button/`）

[registry.json](../../../registry.json) · [AI-INDEX.md](../../../AI-INDEX.md) · [画廊](../../../index.html#fluent-loading-button)
