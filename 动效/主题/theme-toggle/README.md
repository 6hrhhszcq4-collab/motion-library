# 明暗主题 · 圆形揭示

> 动效 id：`theme-toggle` · 分类：主题 · 动效库 v1.0.0

太阳与月亮在按钮里弹簧交替;整个页面从点击位置圆形揭开新主题,像拉开一扇窗。

## 什么时候用

- 站点或应用的深色/浅色切换
- 设置页的主题开关
- 想给换肤一点仪式感的场景

## HTML 片段（demo.html）

```html
<button class="ml-theme-toggle" type="button" data-ml-theme-toggle aria-pressed="false" aria-label="切换深浅色主题">
    <svg class="ml-theme-toggle__icon ml-theme-toggle__icon--sun" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.3"></circle>
      <g class="ml-theme-toggle__rays">
        <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"></path>
      </g>
    </svg>
    <svg class="ml-theme-toggle__icon ml-theme-toggle__icon--moon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.3 14.4A8.6 8.6 0 0 1 9.6 3.7a8.6 8.6 0 1 0 10.7 10.7Z"></path>
    </svg>
</button>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-theme-toggle-size` | `46px` | 按钮直径。 |
| `--ml-ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | 圆形揭示的缓动。 |

## 补充说明

- 点击后脚本把 <html> 的 data-theme 设成 dark 或 light;请用 [data-theme="dark"] 定义你的暗色变量,本库默认调色板已内置一套。
- 想记住用户选择:在任意一个开关上加 data-ml-theme-persist;脚本会读写 localStorage 的 ml-theme 键。
- 圆形揭示使用 View Transitions API;不支持或 prefers-reduced-motion 时直接切换主题。

## 无障碍

aria-pressed 随主题同步;aria-label 使用静态的「切换深浅色主题」;日月图标 aria-hidden。

## 减弱动效

跳过 View Transition 与旋转缩放,直接切换主题和图标。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#theme-toggle)

## 来源

原创配方;View Transitions API 圆形揭示为通用 Web 技术,Material 3 的 easing token 用于曲线。
