# Fluent 命令栏 · 溢出展开

> `fluent-command-bar` · 按钮

一个可展开的 Fluent 2 命令栏：点 ⋯ 后，复制、固定、删除三个命令依次滑出，按钮错峰淡入；再点收起，只留下一个更多按钮。

## 怎么用

把 `demo.html` 放进页面，并按 `registry.json` 里该配方的 `dependencies` 引入对应 CSS / JS。

```html
<div class="fcb" data-fcb data-open="false" style="--fcb-accent:#0078d4">
  <button class="fcb__more" type="button" aria-expanded="false" aria-controls="fcb-actions" aria-label="更多命令" data-fcb-toggle>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg>
  </button>
  <div class="fcb__actions" id="fcb-actions" inert data-fcb-actions>
    <button class="fcb__item" type="button" data-fcb-item style="--i:0" aria-label="复制">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span>复制</span>
    </button>
    <button class="fcb__item" type="button" data-fcb-item style="--i:1" aria-label="固定">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4h6l-1 6 3 3H7l3-3-1-6Z"/><path d="M12 13v7"/></svg><span>固定</span>
    </button>
    <button class="fcb__item fcb__item--danger" type="button" data-fcb-item style="--i:2" aria-label="删除">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V5h6v2M6 7l1 12h10l1-12M10 11v5M14 11v5"/></svg><span>删除</span>
    </button>
  </div>
</div>
```

## 可调参数

- `--fcb-accent`（默认 `#0078d4`）：更多按钮展开时的强调色与焦点外框。

## 无障碍与减弱动效

原生 button；更多按钮带 aria-expanded、aria-controls、aria-label="更多命令"；命令按钮带可见文案与可访问名称；方向键/Enter/Space 为原生按钮行为，Tab 可依次访问；关闭时 actions 为 inert；Esc 关闭并把焦点还给更多按钮；2px 强调色焦点外框；图标 aria-hidden。

prefers-reduced-motion: reduce 或 data-fcb-motion="off" 时宽度、位移、透明度与错峰延迟都压到即时；命令照常显示 / 隐藏，ARIA 与 inert 状态不变。

## 来源

原创 Fluent 2 风格命令栏，非微软官方；展开节奏、圆角与错峰动画参考 Fluent 2 与 Fluent UI React v9 motion tokens（200–300ms curveDecelerateMax）。
