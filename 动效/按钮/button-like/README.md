# 点赞按钮

> 动效 id：`button-like` · 分类：按钮 · 动效库 v1.0.0

心心填色、轻轻回弹,再扩散一圈细环;计数自动 +1 / -1,取消时也收得干净。

## 什么时候用

- 内容点赞、收藏
- 音乐播放器里的「喜欢」
- 需要即时情绪反馈的开关

## HTML 片段（demo.html）

```html
<button class="ml-like" type="button" aria-pressed="false" aria-label="喜欢" data-ml-like>
  <span class="ml-like__icon" aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M12 20.4 4.6 13.4C-.8 8.2 4.6.7 10.4 5.8L12 7.2l1.6-1.4c5.8-5.1 11.2 2.4 5.8 7.6z"></path></svg>
  </span>
  <span class="ml-like__count" data-ml-like-count>128</span>
</button>
```

## 可调参数

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--ml-like-color` | `var(--ml-like-color)` | 已喜欢状态的颜色。 |

## 无障碍

aria-pressed 表达开关状态;aria-label="喜欢";数字来自可见文本,自动递增/递减。可在按钮文案里提供具体对象名。

## 减弱动效

不播放回弹与圆环,只切换填充色、aria-pressed 和计数。

## 依赖与接入

- CSS：`motion/tokens.css` + `motion/motion.css`；`tokens.css` 会自动引入 `motion/spring-tokens.css`。
- JS：`motion/motion.js`（`defer`）。
- 完整仓库索引：[registry.json](../../../registry.json) · 画廊预览：[index.html](../../../index.html#button-like)

## 来源

原创配方。
