# 骨架屏微光

> 动效 id：`loader-skeleton` · 分类：加载 · 动效库 v1.0.0

几条灰色占位块上,一抹微光缓缓扫过。内容还没到,布局已经先站好了。

## 什么时候用

- 卡片、列表首次加载
- 在内容到达前稳定布局
- 与真实内容形状接近的占位

## HTML 片段（demo.html）

```html
<div class="ml-skeleton" role="status" aria-label="内容加载中">
  <span class="ml-skeleton__line ml-skeleton__line--title"></span>
  <span class="ml-skeleton__line"></span>
  <span class="ml-skeleton__line" style="width: 92%"></span>
  <span class="ml-skeleton__line ml-skeleton__line--short"></span>
</div>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-skeleton-width` | `280px` | 骨架屏最大宽度。 |
| `--ml-skeleton-gap` | `10px` | 行间距。 |
| `--ml-skeleton-line-height` | `12px` | 普通行高。 |

## 无障碍

容器 role="status" + aria-label="内容加载中";加载完成后用真实内容替换并移除 status。

## 减弱动效

去掉流光,保留静态的灰色占位条。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#loader-skeleton)

## 来源

原创配方。
