# Fluent 展开详情 · Expander

> 动效 id：`fluent-expander` · 分类：界面切换 · 尺寸：md · 需要 JS

一个 **独立的 Fluent 2 展开详情控件**：一行「交付说明」+ 右侧 chevron 直接落在舞台上，没有外层托盘或渐变卡。点击标题或按 Space，chevron 翻转 180°，详情区在 300ms 内从 0 高度平滑展开并淡入；再点收起。面板本身只有一个紧凑的浅亚克力圆角底。

## 可复用 HTML

```html
<div class="fexp" data-fexp data-fexp-motion="on">
  <button class="fexp__head" type="button" id="fexp-trigger" aria-expanded="false" aria-controls="fexp-panel" data-fexp-trigger>
    <span class="fexp__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M7 3.5h7.2L19 8.3v12.2H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z"/><path d="M14 3.7v4.8h4.7M9 12.3h5.3M9 16h3.5"/></svg>
    </span>
    <span class="fexp__titles">
      <span class="fexp__title">交付说明</span>
      <span class="fexp__subtitle">格式、字体与授权范围</span>
    </span>
    <span class="fexp__chevron" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M6 9.5l6 6 6-6"/></svg>
    </span>
  </button>

  <div class="fexp__region" id="fexp-panel" role="region" aria-label="交付说明详情" data-fexp-region inert aria-hidden="true">
    <div class="fexp__clip">
      <div class="fexp__body">
        <div class="fexp__body-inner">
          <p class="fexp__text">包含 3 个页面、深浅两套配色和间距标注。</p>
          <ul class="fexp__tags" aria-label="包含内容">
            <li>3 个页面</li>
            <li>深浅两套</li>
            <li>间距标注</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</div>
```

## 动效

| 动作 | 时长 | 曲线 |
| --- | --- | --- |
| 高度开合 / chevron 旋转 / 内容位移 | `300ms`（durationSlow） | `curveDecelerateMax` `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| 内容淡入 | 220ms，延迟 40ms | `curveDecelerateMid` `cubic-bezier(0, 0, 0, 1)` |
| 头部悬停 / 按下底色 | `150ms`（durationFast） | `curveDecelerateMid` |

高度用 `grid-template-rows: 0fr → 1fr` 过渡，无需写死像素。时长与曲线参考 Fluent UI React v9；实现为原创、非微软官方。

## 可调参数

`--fexp-accent`（`#0078d4`，文档图标淡底与 focus 色） · `--fexp-max-width`（`420px`） · `--fexp-duration`（`300ms`，高度 / chevron / 位移） · `data-fexp-motion`（`on`；设 `off` 全部即时）。

## 接入与无障碍

- 依赖：`motion/tokens.css` → `motion/motion.css` → `动效/界面切换/fluent-expander/style.css`；JS：`motion/motion.js` → `动效/界面切换/fluent-expander/script.js`。样式与脚本自包含。
- 自动初始化 `[data-fexp]`；动态插入可调用 `window.FluentExpander.init()`。
- 状态源是触发按钮的 `aria-expanded`；脚本据此同步根容器 `data-open`、内容区 `inert` 与 `aria-hidden`。默认展开把 `aria-expanded` 改为 `"true"`。
- 多个实例时把 `id="fexp-panel"` 与 `aria-controls` 成对改为唯一值；脚本通过 `aria-controls` 找区域。
- 原生 `button`，Enter / Space 可开合；收起后内容区高度为 0 且 `inert` + `aria-hidden="true"`；2px 强调色焦点外框；深色主题用祖先或自身的 `data-theme="dark"`。
- `prefers-reduced-motion: reduce` 或 `data-fexp-motion="off"` 时高度、旋转、淡入全部即时，但可访问性状态照常同步。

## 文件

`motion.json` · `demo.html` · `style.css` · `script.js` · `README.md`（均在 `动效/界面切换/fluent-expander/`）

[registry.json](../../../registry.json) · [AI-INDEX.md](../../../AI-INDEX.md) · [画廊](../../../index.html#fluent-expander)
