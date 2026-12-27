# 淡出淡入切换

> 动效 id：`tabs-fade-through` · 分类：界面切换 · 动效库 v1.0.0

离场的内容先淡出并缩小,新内容再淡入放大登场。两者不同时出现,适合没有强关联的页面。

## 什么时候用

- 一级页面、底部导航的 Tab
- 彼此没有直接关联的内容
- 轮播式的内容卡片

## HTML 片段（demo.html）

```html
<div class="ml-tabs" data-ml-tabs data-ml-transition="fade-through">
  <div class="ml-tabs__list" role="tablist" aria-label="界面切换示例">
    <button class="ml-tab" type="button" role="tab" id="ft-tab-1" aria-selected="true" aria-controls="ft-panel-1" tabindex="0">发现</button>
    <button class="ml-tab" type="button" role="tab" id="ft-tab-2" aria-selected="false" aria-controls="ft-panel-2" tabindex="-1">动态</button>
    <button class="ml-tab" type="button" role="tab" id="ft-tab-3" aria-selected="false" aria-controls="ft-panel-3" tabindex="-1">收藏</button>
  </div>
  <div class="ml-tabs__panels">
    <section class="ml-tab-panel" id="ft-panel-1" role="tabpanel" aria-labelledby="ft-tab-1">
      <p class="ml-panel-kicker">01 · 发现</p>
      <h3>今天,换一种节奏</h3>
      <p>从你最近的收藏里挑出 12 首适合傍晚的歌,让歌单跟着心情转弯。</p>
    </section>
    <section class="ml-tab-panel" id="ft-panel-2" role="tabpanel" aria-labelledby="ft-tab-2" data-tone="amber" hidden>
      <p class="ml-panel-kicker">02 · 动态</p>
      <h3>新声音,刚刚抵达</h3>
      <p>你关注的 3 位音乐人发布了新作品,第一首已经在路上。</p>
    </section>
    <section class="ml-tab-panel" id="ft-panel-3" role="tabpanel" aria-labelledby="ft-tab-3" data-tone="mint" hidden>
      <p class="ml-panel-kicker">03 · 收藏</p>
      <h3>把喜欢的留在这里</h3>
      <p>收藏、下载和最近播放,都在这一屏里安静地排好队。</p>
    </section>
  </div>
</div>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-tabs-min-height` | `190px` | 面板区域最小高度,避免切换时页面跳动。 |
| `--ml-tab-panel-height` | `170px` | 单个面板最小高度。 |

## 无障碍

完整 tablist / tab / tabpanel 语义;aria-selected、roving tabindex;方向键、Home、End 补全键盘操作。

## 减弱动效

不播放淡出、缩放动画,直接显示目标面板。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#tabs-fade-through)

## 来源

原创网页实现,转场节奏参考 Material 3 的 fade through 模式(退场 100ms、入场 200ms)。
