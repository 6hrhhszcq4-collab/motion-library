# 环形加载

> 动效 id：`loader-spinner` · 分类：加载 · 动效库 v1.0.0

Material 3 风格的不确定进度环:整体旋转,弧线同时伸缩,像一次平稳的呼吸。

## 什么时候用

- 页面、卡片的短时加载
- 按钮内加载状态
- 不确定何时结束的等待

## HTML 片段（demo.html）

```html
<svg class="ml-spinner" viewBox="0 0 48 48" role="progressbar" aria-label="加载中">
  <circle class="ml-spinner__track" cx="24" cy="24" r="20"></circle>
  <circle class="ml-spinner__arc" cx="24" cy="24" r="20"></circle>
</svg>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-spinner-size` | `44px` | 整体直径。 |
| `--ml-spinner-width` | `4` | SVG 描边宽度。 |
| `--ml-spinner-color` | `var(--ml-color-primary)` | 圆环颜色。 |
| `--ml-spinner-duration` | `1.4s` | 旋转一圈与弧线伸缩的周期。 |

## 无障碍

SVG 带 role="progressbar" 与 aria-label="加载中";请按场景换成更具体的文案。

## 减弱动效

停止旋转,弧线改为 2.4s 的明暗呼吸,加载状态仍然可见。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#loader-spinner)

## 来源

原创实现,样式参考 Material 3 CircularProgressIndicator 的旋转 + 伸缩结构。
