# 三点脉冲

> 动效 id：`loader-dots` · 分类：加载 · 动效库 v1.0.0

三个圆点错峰上浮,轻盈、紧凑,适合空间很小的加载提示。

## 什么时候用

- 小按钮、输入框内的等待
- 聊天里「正在输入」
- 与其他文案并排的轻量加载

## HTML 片段（demo.html）

```html
<span class="ml-dots" role="status" aria-label="加载中">
  <i></i><i></i><i></i>
</span>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-dots-size` | `10px` | 单个圆点的直径。 |
| `--ml-dots-gap` | `6px` | 圆点间距。 |
| `--ml-dots-color` | `var(--ml-color-primary)` | 圆点颜色。 |
| `--ml-dots-duration` | `1.05s` | 单次脉冲周期。 |

## 无障碍

role="status" + aria-label="加载中";若旁边已有可见的加载文案,可把 aria-label 改成相同文字。

## 减弱动效

停止上浮,三点以较低亮度静态显示。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#loader-dots)

## 来源

原创配方。
