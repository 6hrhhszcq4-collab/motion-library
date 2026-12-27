# TUI 溶解 TUI-Dissolve

> id: `tui-dissolve` · 分类：奇想 · 原创实验 · Canvas 2D + 原创 80×24 终端快照

一块浅色的「学务工作台」图形界面，按你选的方向——**从下到上**或**从上到下**——像像素粉尘一样逐渐溶解，露出底下的 **青禾学务台 TUI 终端**。还可以再溶回 GUI。

## 它怎么动

- **前景**是一张用 Canvas 手绘的普通 GUI 工作台：深色侧边栏、三张 KPI 卡片（14 / 3 / 112）、本周出勤柱状图、最近动态列表；整体是很日常的浅色管理后台，用来和 TUI 形成反差。
- **底层**是原创的 80 列 × 24 行终端示例快照：「青禾学务台」的虚构界面，所有姓名、课程、班级与数字均为本项目演示数据；文本由 `tools/make-tui-snapshot.mjs` 生成，同时存为同目录的 `tui-snapshot-80x24.txt`。快照以等宽 `<pre>` 放在 `.ml-tuid__tui` 里。
- 点「溶解，露出 TUI」后：
  - Canvas 在每一帧先画出完整 GUI，然后把「满足阈值」的 9px 方块用 `clearRect` 清掉，下面带扫描线纹理的 TUI 就一块块露出来；
  - 阈值 = `方向偏置 × 0.62 + (8×8 Bayer 阈值 + 0.5)/64 × 0.36 + 哈希抖动 × 0.04`；
  - 「从下到上」时，底行的位置偏置最小、最先被清掉，溶解前沿逐渐向上爬；「从上到下」反过来；
  - 进度用 `easeInOutCubic` 推进，约 0.9–1.2 秒；擦除纹理带有 Bayer 的规则颗粒感，不会像简单的线性渐变那样平滑。
- 再点「恢复 GUI」，可逆序把 GUI 溶回来。
- 「方向」按钮只在切换时重算阈值数组，不重画缓存；下次溶解按新方向。
- 移动端用容器单位（`cqw`）同时缩小 80 列终端字号和宽高，不会把 TUI 挤出屏幕。

## 用法

```html
<div class="ml-tuid" data-ml-tuid data-direction="up">
  <div class="ml-tuid__stage">
    <div class="ml-tuid__tui" aria-hidden="true">
      <pre class="ml-tuid__screen"><!-- 你的 TUI 快照：80 列 × 24 行文本 --></pre>
    </div>
    <canvas class="ml-tuid__gui" aria-hidden="true"></canvas>
    <div class="ml-tuid__bar">
      <span class="ml-tuid__label" data-ml-tuid-label>GUI · 学务工作台</span>
      <div class="ml-tuid__actions">
        <button class="ml-tuid__btn" type="button" data-ml-tuid-direction>方向：从下到上 ↑</button>
        <button class="ml-tuid__btn ml-tuid__btn--primary" type="button" data-ml-tuid-toggle>溶解，露出 TUI</button>
      </div>
    </div>
  </div>
  <p class="ml-tuid__sr" data-ml-tuid-sr aria-live="polite">当前显示：学务工作台的浅色图形界面……</p>
</div>
```

引入（顺序）：

```html
<link rel="stylesheet" href="motion/tokens.css">
<link rel="stylesheet" href="motion/motion.css">
<link rel="stylesheet" href="动效/奇想/tui-dissolve/style.css">
<script src="motion/motion.js" defer></script>
<script src="动效/奇想/tui-dissolve/script.js" defer></script>
```

- `data-direction="up"`：从下到上；`data-direction="down"`：从上到下。可在运行时用「方向」按钮切换。
- 舞台高度：`--ml-tuid-height` / `--ml-tuid-height-mobile`。
- 想把前景换成你自己的界面：目前前景由 `paintGui(ctx, w, h)` 绘制。你可以改成 `drawImage` 你自己的截图，或把真实 DOM 页面用 html2canvas 之类转成位图（额外依赖，不在本库内），擦除与按钮逻辑不用变。
- 想换 TUI 内容：把 `.ml-tuid__screen` 里的文本换掉，或用你自己的 TUI 截图做底。保持 80×24 左右的等宽文本会最好看；`.ml-tuid__stage` 的 `container-type: inline-size` 会让字号随容器缩放。

## 关于终端快照

- 快照是本项目自己编写的 **原创虚构文本**，不是任何外部工具的截图或输出，也没有来自任何真实教务系统的数据；所有姓名、课程、数字都是演示内容。
- 想换文案：修改 `tools/make-tui-snapshot.mjs` 后重新运行（会校验 80 列 × 24 行并写回 `demo.html`），或直接替换 `<pre class="ml-tuid__screen">` 里的文本。

## 无障碍与减弱动效

- 前景画布与背景 TUI 快照都 `aria-hidden="true"`（它们是视觉演示）。
- `.ml-tuid__sr` 带 `aria-live="polite"`，用一句话说明当前显示的是 GUI 还是 TUI，以及方向；切换后立即更新。
- 两个按钮是原生 `button`，文字随状态变化；溶解中按钮会原生 `disabled` 防止连点；`:focus-visible` 清晰可见。
- `prefers-reduced-motion: reduce`：不做逐帧擦除，点按钮即切换到目标状态，`aria-live` 同步。

## 来源

- 前景 GUI、Bayer 擦除、方向切换与可逆动画：本项目原创。
- TUI 快照：本项目原创的虚构 80×24 示例文本，由 `tools/make-tui-snapshot.mjs` 生成；数据全部为演示用途。
- 没有使用外部图片或第三方动画库。
