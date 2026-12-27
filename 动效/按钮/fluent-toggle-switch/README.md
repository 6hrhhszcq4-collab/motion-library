# Fluent 开关 · ToggleSwitch

> 动效 id：`fluent-toggle-switch` · 分类：按钮 · 尺寸：md · 需要 JS

一个 **单独的 Fluent 2 开关控件**：标签「专注模式」+ 40×20 胶囊轨道直接落在库的舞台上，没有自己的托盘、标题说明或卡片底。点击整行或按 Space 切换，thumb 在 200ms 内滑行 20px，轨道与状态点同步换色。

## 什么时候用

即时生效的布尔值：专注模式、透明效果、自动更新、实验开关。需要等待提交的动作请用 `fluent-loading-button`。

## 可复用 HTML

```html
<div class="ftsw" data-ftsw data-ftsw-motion="on" style="--ftsw-accent:#0078d4">
  <button class="ftsw__control" type="button" role="switch" aria-checked="true" aria-label="专注模式" data-ftsw-control>
    <span class="ftsw__label">专注模式</span>
    <span class="ftsw__track" aria-hidden="true"><span class="ftsw__thumb"></span></span>
  </button>
  <span class="ftsw__sr" role="status" data-ftsw-state>已开启</span>
</div>
```

## 动效

| 动作 | 时长 | 曲线 |
| --- | --- | --- |
| thumb 位移 | `200ms`（durationNormal） | `curveDecelerateMax` `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| 轨道 / thumb 颜色 | `200ms`（durationNormal） | `curveDecelerateMid` `cubic-bezier(0, 0, 0, 1)` |
| 悬停/按下浮层 | `150ms`（durationFast） | `curveDecelerateMid` |

Fluent 开关的尺寸比例（40×20 轨道、12px thumb、3px 内边距）与 motion token 参考 Fluent UI React v9；具体实现为原创、非微软官方。

## 可调参数

| 名称 | 默认值 | 说明 |
| --- | --- | --- |
| `--ftsw-accent` | `#0078d4` | 开启状态的强调色。 |
| `--ftsw-max-width` | `440px` | 控件最大宽度。 |
| `--ftsw-duration` | `200ms` | thumb 位移与颜色过渡时长。 |
| `data-ftsw-motion` | `on` | 设为 `off` 时过渡全部即时。 |

## 接入

- 依赖：`motion/tokens.css` → `motion/motion.css` → `动效/按钮/fluent-toggle-switch/style.css`；JS：`motion/motion.js` → `动效/按钮/fluent-toggle-switch/script.js`（`defer`）。样式与脚本自包含。
- 脚本自动初始化 `[data-ftsw]`，动态插入可调用 `window.FluentSwitch.init()`。
- **`aria-checked` 是唯一状态源**；脚本据其同步隐藏的状态播报文字。默认关闭请把 `aria-checked` 设为 `"false"`。
- 无固定 id，同页可多个实例；深色由祖先或自身的 `data-theme="dark"` 启用。

## 无障碍与减弱动效

原生 `button[role=switch]` + `aria-label`，Enter/Space 原生触发；隐藏的 `role="status"` 播报已开启/已关闭；2px 强调色焦点外框；轨道、thumb 对读屏隐藏。`prefers-reduced-motion: reduce` 或 `data-ftsw-motion="off"` 时过渡时长压到 0.001ms，状态切换仍正确。

## 文件

`motion.json` · `demo.html` · `style.css` · `script.js` · `README.md`（均在 `动效/按钮/fluent-toggle-switch/`）

[registry.json](../../../registry.json) · [AI-INDEX.md](../../../AI-INDEX.md) · [画廊](../../../index.html#fluent-toggle-switch)
