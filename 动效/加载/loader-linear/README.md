# 不确定进度条

> 动效 id：`loader-linear` · 分类：加载 · 动效库 v1.0.0

两段光条在轨道里错峰穿行,不知道要等多久时,先让人知道系统在动。

## 什么时候用

- 页面顶部或卡片顶部的加载指示
- 列表刷新
- 文件处理等不确定任务

## HTML 片段（demo.html）

```html
<div class="ml-linear-progress" role="progressbar" aria-label="加载中"></div>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-linear-width` | `240px` | 轨道宽度。 |
| `--ml-linear-height` | `4px` | 轨道高度。 |
| `--ml-linear-color` | `var(--ml-color-primary)` | 进度条颜色。 |

## 无障碍

role="progressbar" + aria-label="加载中";确定进度时请改用原生 <progress> 或设置 aria-valuenow。

## 减弱动效

停用循环动画,两段光条静止成一个稳定的进度占位。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#loader-linear)

## 来源

原创实现,结构参考 Material LinearProgressIndicator 的不确定性进度条。
