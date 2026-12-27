# 涟漪按钮

> 动效 id：`button-ripple` · 分类：按钮 · 动效库 v1.0.0

从指尖落下的位置扩散出一圈光,配合按下时的弹簧回缩,把点击做实。

## 什么时候用

- 主要操作按钮
- 表单提交
- 任何需要明确按压反馈的按钮

## HTML 片段（demo.html）

```html
<button class="ml-button" type="button" data-ml-ripple>开始创作</button>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-button-bg` | `var(--ml-color-primary)` | 按钮底色。 |
| `--ml-button-fg` | `var(--ml-color-on-primary)` | 文字与图标颜色。 |
| `--ml-ripple-color` | `currentColor` | 涟漪颜色。 |

## 无障碍

保留原生 <button> 与可见文字;有 focus-visible 焦点圈;涟漪容器带 aria-hidden。

## 减弱动效

不生成涟漪,保留按下回缩与焦点样式。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#button-ripple)

## 来源

原创实现,参考 Material Ripple / state layer 的按压反馈思路。
