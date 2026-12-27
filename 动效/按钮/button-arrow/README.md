# 箭头滑移按钮

> 动效 id：`button-arrow` · 分类：按钮 · 动效库 v1.0.0

悬停或聚焦时,旧箭头滑出、新箭头从另一侧滑入,暗示「继续前进」。

## 什么时候用

- 查看详情、下一步、阅读全文
- 卡片或首屏的行动号召
- 悬停细节的轻量加分项

## HTML 片段（demo.html）

```html
<button class="ml-button ml-button--outline ml-arrow-button" type="button">
  <span>查看详情</span>
  <span class="ml-arrow-button__icons" aria-hidden="true">
    <svg viewBox="0 0 20 20"><path d="M3.5 10h12.5M11 4.5l5.5 5.5L11 15.5"></path></svg>
    <svg viewBox="0 0 20 20"><path d="M3.5 10h12.5M11 4.5l5.5 5.5L11 15.5"></path></svg>
  </span>
</button>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-button-bg` | `var(--ml-color-surface)` | 按钮底色。 |
| `--ml-button-fg` | `var(--ml-color-ink)` | 文字与箭头颜色。 |

## 无障碍

两层箭头都在 aria-hidden 容器内,读屏只读按钮文字;悬停效果在 focus-visible 时同样触发。

## 减弱动效

所有过渡缩短为 1ms,箭头直接切换位置。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#button-arrow)

## 来源

原创配方。
