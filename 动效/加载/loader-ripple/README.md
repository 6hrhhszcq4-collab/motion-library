# 涟漪加载

> 动效 id：`loader-ripple` · 分类：加载 · 动效库 v1.0.0

三圈同心涟漪依次扩散,像声纳,也像一次安静的思考。

## 什么时候用

- AI 思考、语音输入等待
- 需要更柔和气质的加载场景
- 较大的空状态占位

## HTML 片段（demo.html）

```html
<span class="ml-ripple-loader" role="status" aria-label="加载中">
  <i></i><i></i><i></i>
</span>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-ripple-loader-size` | `72px` | 外圈直径。 |
| `--ml-ripple-loader-color` | `var(--ml-color-primary)` | 涟漪颜色。 |

## 无障碍

role="status" + aria-label="加载中"。

## 减弱动效

涟漪改为三圈静态的同心环,不扩散。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#loader-ripple)

## 来源

原创配方。
