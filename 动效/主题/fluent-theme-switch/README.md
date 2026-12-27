# Fluent 明暗切换 · 云母过渡

> 动效 id：`fluent-theme-switch` · 分类：主题 · 尺寸：md · 需要 JS

一个 **单独的昼夜场景开关**：整块蓝粉白昼预览就是一个 `role="switch"` 按钮，直接落在舞台上，没有外层云母托盘、标题或说明行。点击场景或右下角的迷你开关：蓝粉花瓣过渡为深蓝紫夜空，星点浮现，月牙从上方轻落到位；角标从「浅色模式」变为「深色模式」，右下角 thumb 滑到右侧。再点一次回到白昼。

> **关于「微软自己的切换动画」**：公开的 Fluent 2 文档与 Windows 11 常规行为里没有可核实的官方深色切换过渡规范（主题更换通常是颜色 token 直接替换）。本组件是 **原创的 Fluent 风格过渡，不是微软官方动画或复刻**。

## 可复用 HTML

```html
<div class="ftheme" data-ftheme data-mode="light" data-ftheme-motion="on" style="--ftheme-accent:#0078d4">
  <button class="ftheme__switch" type="button" role="switch" aria-checked="false" aria-label="深色模式" data-ftheme-switch>
    <span class="ftheme__scene ftheme__scene--day" aria-hidden="true"></span>
    <span class="ftheme__scene ftheme__scene--night" aria-hidden="true">
      <span class="ftheme__moon"></span>
      <span class="ftheme__stars"></span>
    </span>
    <span class="ftheme__badge" data-ftheme-badge aria-hidden="true">浅色模式</span>
    <span class="ftheme__track" aria-hidden="true"><span class="ftheme__thumb"></span></span>
  </button>
</div>
```

## 动效

| 动作 | 时长 | 曲线 |
| --- | --- | --- |
| 夜幕淡入（整块背景由昼转夜）与月牙落位 | `320ms`（配方自选，介于 durationSlow / Slower 之间） | `curveDecelerateMax` `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| 右下角轨道与 thumb | `200ms`（durationNormal） | decelerateMid / decelerateMax |
| 悬停 / 按下 | 由 `opacity` 过渡（320ms） | decelerateMax |

全部视觉（花瓣、星点、月牙、颜色渐变）都是 CSS；没有图片、壁纸、字体文件或第三方动画库。时长 320ms 不是官方 token 数值；200ms 与曲线参考 Fluent UI React v9。

## 可调参数

`--ftheme-accent`（`#0078d4`，开启时的迷你开关填充） · `--ftheme-max-width`（`460px`） · `--ftheme-duration`（`320ms`，夜幕 / 月牙 / 角标过渡） · `--ftheme-switch-duration`（`200ms`，轨道 / thumb） · `data-ftheme-motion`（`on`；设 `off` 全部即时）。

## 接入与无障碍

- 依赖：`motion/tokens.css` → `motion/motion.css` → `动效/主题/fluent-theme-switch/style.css`；JS：`motion/motion.js` → `动效/主题/fluent-theme-switch/script.js`。样式脚本自包含，可只引本组件两文件。
- 脚本自动初始化 `[data-ftheme]`；动态插入可调用 `window.FluentThemeSwitch.init()`。无固定 id，可同页多实例。
- **`aria-checked` 是唯一状态源**；脚本据此同步根容器 `data-mode="light|dark"` 与角标文字。默认深色把 `aria-checked` 设为 `"true"`。
- 整块场景是原生 `<button type="button" role="switch" aria-label="深色模式">`，Enter / Space 与点击都可切换；花瓣、星月、角标全部 `aria-hidden`；2px 强调色焦点外框（`outline-offset: 3px`）；高对比白色文字始终位于深色 / 彩色场景上。
- 组件只切换自身场景的明暗，**不读写 `html` 的 `data-theme`**，不会改宿主其他区域；接入站点时请在自己的回调里同步全局主题。
- `prefers-reduced-motion: reduce` 或 `data-ftheme-motion="off"` 时所有过渡即时完成：夜空、月牙与角标直接到位。

## 文件

`motion.json` · `demo.html` · `style.css` · `script.js` · `README.md`（均在 `动效/主题/fluent-theme-switch/`）

[registry.json](../../../registry.json) · [AI-INDEX.md](../../../AI-INDEX.md) · [画廊](../../../index.html#fluent-theme-switch)
