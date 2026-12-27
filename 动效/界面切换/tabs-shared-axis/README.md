# 共享轴切换

> 动效 id：`tabs-shared-axis` · 分类：界面切换 · 动效库 v1.0.0

新页面从行进方向滑入,旧页面向相反方向退场。有前后顺序的内容,用它才不迷路。

## 什么时候用

- 向导、步骤、分页
- 有层级或前后关系的页面
- 同等级 Tab 之间的左右切换

## HTML 片段（demo.html）

```html
<div class="ml-tabs" data-ml-tabs data-ml-transition="shared-axis-x">
  <div class="ml-tabs__list" role="tablist" aria-label="界面切换示例">
    <button class="ml-tab" type="button" role="tab" id="sa-tab-1" aria-selected="true" aria-controls="sa-panel-1" tabindex="0">发现</button>
    <button class="ml-tab" type="button" role="tab" id="sa-tab-2" aria-selected="false" aria-controls="sa-panel-2" tabindex="-1">动态</button>
    <button class="ml-tab" type="button" role="tab" id="sa-tab-3" aria-selected="false" aria-controls="sa-panel-3" tabindex="-1">收藏</button>
  </div>
  <div class="ml-tabs__panels">
    <section class="ml-tab-panel" id="sa-panel-1" role="tabpanel" aria-labelledby="sa-tab-1">
      <p class="ml-panel-kicker">01 · 发现</p>
      <h3>今天,换一种节奏</h3>
      <p>从你最近的收藏里挑出 12 首适合傍晚的歌,让歌单跟着心情转弯。</p>
    </section>
    <section class="ml-tab-panel" id="sa-panel-2" role="tabpanel" aria-labelledby="sa-tab-2" data-tone="amber" hidden>
      <p class="ml-panel-kicker">02 · 动态</p>
      <h3>新声音,刚刚抵达</h3>
      <p>你关注的 3 位音乐人发布了新作品,第一首已经在路上。</p>
    </section>
    <section class="ml-tab-panel" id="sa-panel-3" role="tabpanel" aria-labelledby="sa-tab-3" data-tone="mint" hidden>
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
| `--ml-tabs-min-height` | `190px` | 面板区域最小高度。 |
| `--ml-tab-panel-height` | `170px` | 单个面板最小高度。 |

## 无障碍

同淡出淡入:完整 ARIA 标签页语义与键盘支持;方向由目标 Tab 相对当前 Tab 的位置自动判断。

## 减弱动效

不播放滑动与淡入淡出,直接切换面板。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#tabs-shared-axis)

## 来源

原创网页实现,转场思路参考 Material 3 的 shared axis (X) 模式;曲线与时长 token 来自 Material Web。
