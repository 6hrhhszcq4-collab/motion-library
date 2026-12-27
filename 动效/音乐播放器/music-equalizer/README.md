# 均衡器律动

> 动效 id：`music-equalizer` · 分类：音乐播放器 · 动效库 v1.0.0

四根小柱各自呼吸,安静地告诉眼睛「此刻正在播放」。

## 什么时候用

- 播放器中的播放指示
- 歌单里正在播放的那一行
- 声音类产品的状态装饰

## HTML 片段（demo.html）

```html
<span class="ml-equalizer" role="img" aria-label="音频均衡器" data-ml-playing="true">
  <i></i><i></i><i></i><i></i>
</span>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-eq-height` | `24px` | 整体高度。 |
| `--ml-eq-bar-width` | `4px` | 单柱宽度。 |
| `--ml-eq-color` | `var(--ml-color-primary)` | 柱体颜色。 |

## 补充说明

- 纯 CSS。把 data-ml-playing 改成 "false" 即可暂停并收回低柱。
- 在 .ml-player 里不需要自己的 data-ml-playing,父级播放状态会自动控制。

## 无障碍

独立使用时 role="img" + aria-label;装饰性场景请把 aria-label 去掉并加 aria-hidden="true"。

## 减弱动效

静止为高低错落的几根柱,不循环跳动;暂停时更低。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：不需要。纯 CSS 配方。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#music-equalizer)

## 来源

原创配方。
