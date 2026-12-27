# 卡片展开 · 容器变换

> 动效 id：`card-expand` · 分类：界面切换 · 动效库 v1.0.0

一张卡片在点击后展开成详情层:同一个小卡片变成大面板,内容位置连续,视线不用重新寻找。

## 什么时候用

- 列表卡片 → 详情页
- 专辑封面 → 播放详情
- 任何「从这一块展开」的体验

## HTML 片段（demo.html）

```html
<div class="ml-expand" data-ml-expand>
  <article class="ml-expand-card" data-ml-expand-card>
    <div class="ml-expand-art ml-expand-card__art" aria-hidden="true"></div>
    <div class="ml-expand-card__body">
      <p class="ml-expand-card__eyebrow">FEATURED · 01</p>
      <h3 class="ml-expand-card__title">夜航电台</h3>
      <p class="ml-expand-card__text">给深夜留一束不吵的光。</p>
      <button class="ml-button ml-button--outline ml-button--small" type="button" data-ml-expand-open="ml-expand-demo-detail">展开卡片</button>
    </div>
  </article>
  <div class="ml-expand-detail" id="ml-expand-demo-detail" data-ml-expand-detail hidden>
    <div class="ml-expand-detail__backdrop" data-ml-expand-close></div>
    <div class="ml-expand-detail__panel" data-ml-expand-panel role="dialog" aria-modal="true" aria-labelledby="ml-expand-demo-title" tabindex="-1">
      <button class="ml-expand-detail__close" type="button" data-ml-expand-close aria-label="关闭详情">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"></path></svg>
      </button>
      <div class="ml-expand-art ml-expand-detail__art" aria-hidden="true"></div>
      <p class="ml-expand-card__eyebrow">FEATURED · 01</p>
      <h3 class="ml-expand-detail__title" id="ml-expand-demo-title">夜航电台</h3>
      <p class="ml-expand-detail__lead">给深夜留一束不吵的光。</p>
      <p class="ml-expand-detail__text">一张为夜晚准备的概念歌单:低速的鼓点、远处的合成器,还有一点点海风。十二首歌,陪你从午夜走到天亮。</p>
      <ul class="ml-expand-detail__tags">
        <li>夜晚</li>
        <li>电台</li>
        <li>轻电子</li>
      </ul>
    </div>
  </div>
</div>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | 容器形变的缓动。 |

## 补充说明

- data-ml-expand-open="<详情容器 id>" 指向要展开的详情层;data-ml-expand-card 是形态的起点,data-ml-expand-panel 是终点。
- 优先用 View Transitions API 让卡片快照形变到面板;不支持时降级为从下向上的弹簧淡入。
- 同页面需要多个可展开卡片时,请复制片段并保证每个详情层的 id 唯一。

## 无障碍

详情层 role="dialog" + aria-modal="true" + aria-labelledby;打开后聚焦面板,Tab 在面板内循环,Esc / 点击遮罩 / 关闭按钮都可关闭,关闭后焦点回到触发按钮。

## 减弱动效

跳过形变与淡入,立即显示或隐藏详情层。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#card-expand)

## 来源

原创网页实现,思路参考 Material 3 的 container transform 模式;形变使用浏览器原生 View Transitions API。
