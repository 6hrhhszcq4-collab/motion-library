# 黑胶唱片

> 动效 id：`music-vinyl` · 分类：音乐播放器 · 动效库 v1.0.0

唱片匀速旋转,唱臂在播放时轻轻落到盘面,暂停时留在一个自然的半途。

## 什么时候用

- 音乐播放器的封面区
- 播客、电台类产品
- 唱片、专辑主题的活动页面

## HTML 片段（demo.html）

```html
<div class="ml-vinyl" role="img" aria-label="旋转的黑胶唱片" data-ml-playing="true">
  <span class="ml-vinyl__disc"><span class="ml-vinyl__label"></span></span>
  <span class="ml-vinyl__arm"></span>
</div>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-vinyl-size` | `180px` | 唱片直径。 |
| `--ml-vinyl-duration` | `16s` | 旋转一圈的时间。 |
| `--ml-vinyl-label` | `内置眩彩渐变` | 唱片中心的标签配色,可换成单色或渐变。 |
| `--ml-vinyl-arm-rest / --ml-vinyl-arm-play` | `-34deg / -8deg` | 唱臂停靠与播放角度。 |

## 补充说明

- 纯 CSS。data-ml-playing="true" 时旋转并放下唱臂;改成 "false" 暂停。
- 在 .ml-player 里由父级 data-ml-playing 同步控制,无需自己的属性。
- 把中心标签换成专辑封面时,可用 background-image 覆盖 --ml-vinyl-label。

## 无障碍

独立使用时 role="img" + aria-label;装饰性场景可改为 aria-hidden="true"。

## 减弱动效

唱片不旋转,唱臂不做过渡。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#music-vinyl)

## 来源

原创配方。
