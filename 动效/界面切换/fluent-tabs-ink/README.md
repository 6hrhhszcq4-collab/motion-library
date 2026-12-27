# Fluent 标签页 · 滑动指示条

> 动效 id：`fluent-tabs-ink` · 分类：界面切换 · 尺寸：md · 需要 JS

一个 **单独的 Fluent 2 风格 Tabs 组件**：透明根容器直接落在舞台上，只有一条标签栏（三个等宽标签 + 32×3px 短墨条）和一块内容面板，没有外层云母托盘或演示说明。

点击标签或按 ← → 时，短墨条用 300ms 滑到新标签正下方；旧面板 100ms 淡出上移并隐藏，新面板 250ms 从下方 8px 淡入；连点只保留最后一次切换。

## 可复用 HTML

```html
<div class="ftabs" data-ftabs data-ftabs-motion="on" style="--ft-accent:#0078d4">
  <div class="ftabs__list" role="tablist" aria-label="项目视图" data-ftabs-list>
    <button class="ftabs__tab" type="button" role="tab" id="ftabs-tab-overview" aria-controls="ftabs-panel-overview" aria-selected="true" tabindex="0">概览</button>
    <button class="ftabs__tab" type="button" role="tab" id="ftabs-tab-activity" aria-controls="ftabs-panel-activity" aria-selected="false" tabindex="-1">动态</button>
    <button class="ftabs__tab" type="button" role="tab" id="ftabs-tab-files" aria-controls="ftabs-panel-files" aria-selected="false" tabindex="-1">文件</button>
    <span class="ftabs__ink" aria-hidden="true"></span>
  </div>
  <div class="ftabs__surface">
    <section class="ftabs__panel" id="ftabs-panel-overview" role="tabpanel" aria-labelledby="ftabs-tab-overview">
      <p class="ftabs__eyebrow">Overview</p>
      <h3 class="ftabs__title">把进展摊开来看</h3>
      <p class="ftabs__body">设计、开发与测试共用一条时间线；本周完成 6 项，还有 3 项在推进。</p>
      <p class="ftabs__meta"><span class="ftabs__dot" aria-hidden="true"></span>本周进度 <strong>68%</strong></p>
    </section>
    <section class="ftabs__panel" id="ftabs-panel-activity" role="tabpanel" aria-labelledby="ftabs-tab-activity" hidden>
      <p class="ftabs__eyebrow">Activity</p>
      <h3 class="ftabs__title">每一次改动都有迹可循</h3>
      <p class="ftabs__body">最近 24 小时新增了 4 条评审意见，2 个议题已解决，1 个等你确认。</p>
      <p class="ftabs__meta"><span class="ftabs__dot" aria-hidden="true"></span>最新动态 · 10 分钟前</p>
    </section>
    <section class="ftabs__panel" id="ftabs-panel-files" role="tabpanel" aria-labelledby="ftabs-tab-files" hidden>
      <p class="ftabs__eyebrow">Files</p>
      <h3 class="ftabs__title">需要的那份，就在手边</h3>
      <p class="ftabs__body">3 份文档、2 个原型和本周的会议记录，都按项目收在同一个文件夹里。</p>
      <p class="ftabs__meta"><span class="ftabs__dot" aria-hidden="true"></span>最近编辑 · 刚刚</p>
    </section>
  </div>
</div>
```

## 动效

| 动作 | 时长 | 曲线 |
| --- | --- | --- |
| 墨条水平滑移 | `300ms`（durationSlow） | `curveDecelerateMid` `cubic-bezier(0, 0, 0, 1)` |
| 旧面板退出（上移 5px） | `100ms`（durationFaster） | `curveAccelerateMax` `cubic-bezier(0.9, 0.1, 1, 0.2)` |
| 新面板进入（自下 8px） | `250ms`（durationGentle） | `curveDecelerateMax` `cubic-bezier(0.1, 0.9, 0.2, 1)` |
| 悬停 / 按下 | `150ms`（durationFast） | `curveDecelerateMid` |

墨条只做 `translate3d(x,0,0)`，宽度固定 32px；面板进退场串行，不会同时显示两页。token 参考 Fluent UI React v9，实现为原创、非微软官方。

## 可调参数

`--ft-accent`（`#0078d4`，墨条与圆点） · `--ft-max-width`（`560px`） · `--ft-indicator-duration`（`300ms`） · `--ft-panel-exit`（`100ms`；脚本读取实际计算时长） · `--ft-panel-enter`（`250ms`；脚本读取实际计算时长） · `data-ftabs-motion`（`on`；设为 `off` 时全部即时）。

## 接入与无障碍

- 依赖：`motion/tokens.css` → `motion/motion.css` → `动效/界面切换/fluent-tabs-ink/style.css`；JS：`motion/motion.js` → `动效/界面切换/fluent-tabs-ink/script.js`。样式与脚本自包含。
- 脚本自动初始化 `[data-ftabs]`；动态插入可调用 `window.FluentTabs.init()`。多实例时把 `ftabs-tab-*` / `ftabs-panel-*` 的 id 改成唯一并同步 `aria-controls` / `aria-labelledby`。
- 深色主题：祖先或根容器设 `data-theme="dark"`。
- 标准 `tablist / tab / tabpanel` 与 roving tabindex；`← → ↑ ↓` 循环、`Home / End` 跳转，焦点随选中；原生 button 支持 Enter/Space；2px 强调色焦点外框；装饰性墨条与圆点 `aria-hidden`。
- `prefers-reduced-motion: reduce` 或 `data-ftabs-motion="off"` 时脚本直接同步切换面板、不添加进退场类，CSS 过渡压到 0.001ms；运行中系统偏好改变会立即收敛。

## 文件

`motion.json` · `demo.html` · `style.css` · `script.js` · `README.md`（均在 `动效/界面切换/fluent-tabs-ink/`）

[registry.json](../../../registry.json) · [AI-INDEX.md](../../../AI-INDEX.md) · [画廊](../../../index.html#fluent-tabs-ink)
