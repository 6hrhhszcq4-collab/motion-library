# 迷你音乐播放器

> 动效 id：`music-player` · 分类：音乐播放器 · 动效库 v1.0.0

把黑胶唱片、均衡器、播放/暂停切换、模拟进度和「喜欢」装进同一张卡片。点击播放,它们一起醒来。

## 什么时候用

- 完整展示一组音乐播放器动效
- 音乐 App、播客、电台的「正在播放」卡片
- 作为组合其他单件的参考样板

## HTML 片段（demo.html）

```html
<section class="ml-player" data-ml-player data-ml-playing="false" data-ml-duration="42" data-ml-progress="0" aria-label="音乐播放器动效示例">
  <div class="ml-player__art">
    <div class="ml-vinyl" role="img" aria-label="黑胶唱片">
      <span class="ml-vinyl__disc"><span class="ml-vinyl__label"></span></span>
      <span class="ml-vinyl__arm"></span>
    </div>
  </div>
  <div class="ml-player__main">
    <div class="ml-player__head">
      <span class="ml-player__eyebrow">NOW PLAYING · 01</span>
      <span class="ml-equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    </div>
    <h3 class="ml-player__title">霓虹潮汐</h3>
    <p class="ml-player__artist">Lumen Club · 夜间电台</p>
    <div class="ml-player__progress" data-ml-player-progress role="progressbar" aria-label="播放进度" aria-valuemin="0" aria-valuemax="42" aria-valuenow="0">
      <div class="ml-player__track"><span class="ml-player__fill"></span></div>
      <div class="ml-player__times"><span data-ml-player-current>0:00</span><span data-ml-player-duration>0:42</span></div>
    </div>
    <div class="ml-player__controls">
      <button class="ml-playpause ml-player__toggle" type="button" data-ml-player-toggle aria-pressed="false" aria-label="播放" data-ml-label-play="播放" data-ml-label-pause="暂停">
      <span class="ml-playpause__glyph" aria-hidden="true">
        <span class="ml-playpause__play"></span>
        <span class="ml-playpause__bars"><i></i><i></i></span>
      </span>
      </button>
      <button class="ml-like" type="button" aria-pressed="false" aria-label="喜欢这首歌" data-ml-like>
      <span class="ml-like__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 20.4 4.6 13.4C-.8 8.2 4.6.7 10.4 5.8L12 7.2l1.6-1.4c5.8-5.1 11.2 2.4 5.8 7.6z"></path></svg>
      </span>
      <span class="ml-like__count" data-ml-like-count>128</span>
      </button>
    </div>
  </div>
</section>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `data-ml-duration` | `42` | 模拟进度条总时长(秒)。 |
| `data-ml-progress` | `0` | 模拟进度初始位置(秒)。 |
| `--ml-player-fill` | `0%` | 由脚本写入的进度填充比例。 |

## 补充说明

- 点击播放键后,根节点 data-ml-playing 变为 true,唱片旋转、均衡器跳动、进度与时间前进。
- 当前是视觉演示用的模拟时间线;接入真实音频时,在 audio 的 play/pause/timeupdate 事件里同步 data-ml-playing 与 --ml-player-fill 即可。
- 按钮和进度条的可访问名称、aria-pressed、aria-valuenow 由脚本同步。

## 无障碍

播放键 label 随状态切换;进度条 role="progressbar" 的 aria-valuenow 每秒更新;喜欢按钮自带 aria-pressed。

## 减弱动效

唱片、均衡器与图标不做循环或弹簧动画;进度条仍按时间更新但不带流光。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#music-player)

## 来源

原创组合;组件本身(均衡器、唱片、按钮)都在本库内可单独复用。
