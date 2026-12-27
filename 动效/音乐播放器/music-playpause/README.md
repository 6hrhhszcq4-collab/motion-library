# 播放 / 暂停切换

> 动效 id：`music-playpause` · 分类：音乐播放器 · 动效库 v1.0.0

播放三角与暂停双柱在弹簧里交替位置,大小和角度一起呼吸,一次点击就有回应。

## 什么时候用

- 音频、视频播放器的播放键
- 语音消息、播客控制条
- 任何播放/暂停切换按钮

## HTML 片段（demo.html）

```html
<button class="ml-playpause" type="button" aria-pressed="false" aria-label="播放" data-ml-player-toggle data-ml-label-play="播放" data-ml-label-pause="暂停">
  <span class="ml-playpause__glyph" aria-hidden="true">
        <span class="ml-playpause__play"></span>
        <span class="ml-playpause__bars"><i></i><i></i></span>
      </span>
</button>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-playpause-size` | `56px` | 按钮直径。 |
| `--ml-playpause-bg` | `var(--ml-color-primary)` | 按钮底色。 |
| `--ml-playpause-fg` | `var(--ml-color-on-primary)` | 图标颜色。 |

## 补充说明

- 单独使用时点击会切换自己的 aria-pressed、图标和 aria-label。
- 放进 [data-ml-player] 容器后,点击会切换播放器的 data-ml-playing,并同步所有播放键。

## 无障碍

原生 button + aria-pressed;data-ml-label-play / data-ml-label-pause 让 aria-label 在「播放」「暂停」间切换。

## 减弱动效

图标瞬切,不做旋转与缩放过渡。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#music-playpause)

## 来源

原创配方。
