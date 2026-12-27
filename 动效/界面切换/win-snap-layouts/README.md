# Windows 贴靠布局 · Snap Layouts

> `win-snap-layouts` · 界面切换

一块 Windows 11 风格的小桌面：点右上角贴靠按钮弹出毛玻璃布局选择器，选「三栏并排」或「一主两副」，三扇小窗会平滑归位到各自分屏，选「还原叠放」回到错落叠放。

## 怎么用

把 `demo.html` 放进页面，并按 `registry.json` 里该配方的 `dependencies` 引入对应 CSS / JS。

```html
<div class="wsn" data-wsn data-layout="stack" data-wsn-open="false" role="group" aria-label="Windows 贴靠布局演示" style="--wsn-accent:#0078d4">
  <div class="wsn__desk">
    <span class="wsn__bloom wsn__bloom--a" aria-hidden="true"></span>
    <span class="wsn__bloom wsn__bloom--b" aria-hidden="true"></span>

    <div class="wsn__win wsn__win--a" aria-hidden="true">
      <span class="wsn__win-title"><i class="wsn__ico wsn__ico--a"></i>文件</span>
      <span class="wsn__lines"><i></i><i></i><i></i></span>
    </div>
    <div class="wsn__win wsn__win--b" aria-hidden="true">
      <span class="wsn__win-title"><i class="wsn__ico wsn__ico--b"></i>笔记</span>
      <span class="wsn__lines"><i></i><i></i><i></i></span>
    </div>
    <div class="wsn__win wsn__win--c" aria-hidden="true">
      <span class="wsn__win-title"><i class="wsn__ico wsn__ico--c"></i>照片</span>
      <span class="wsn__lines"><i></i><i></i><i></i></span>
    </div>

    <button class="wsn__launcher" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="wsn-menu" aria-label="贴靠布局" data-wsn-toggle>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 5v14"/></svg>
    </button>

    <div class="wsn__menu" id="wsn-menu" role="menu" aria-label="选择贴靠布局" data-wsn-menu inert>
      <button class="wsn__option" type="button" role="menuitemradio" aria-checked="false" aria-label="三栏并排" data-wsn-option="tri">
        <span class="wsn__mini wsn__mini--tri" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
      <button class="wsn__option" type="button" role="menuitemradio" aria-checked="false" aria-label="一主两副" data-wsn-option="main">
        <span class="wsn__mini wsn__mini--main" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
      <button class="wsn__option" type="button" role="menuitemradio" aria-checked="true" aria-label="还原叠放" data-wsn-option="stack">
        <span class="wsn__mini wsn__mini--stack" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
    </div>
  </div>
</div>
```

## 可调参数

- `--wsn-accent`（默认 `#0078d4`）：保留的强调色变量（当前主要用于声明主题强调）。
- `--wsn-max-width`（默认 `380px`）：小桌面最大宽度；窗口布局用百分比与 calc 自适应。

## 无障碍与减弱动效

贴靠按钮与每个布局选项都是原生 button，分别带 aria-label；菜单 role=menu，选项 role=menuitemradio 且 aria-checked 实时标记当前布局；aria-expanded/aria-controls 完整；键盘方向键、Home/End、Esc 可完整操作，关闭时菜单 inert；两个交互控件都有高对比白色焦点外框；窗口内容对读屏隐藏。

prefers-reduced-motion: reduce 或 data-wsn-motion="off" 时菜单弹入与三窗归位的过渡压缩到即时，布局切换和焦点 / ARIA 状态照常。

## 来源

原创 Windows 11 风格 Snap Layouts 小桌面交互，非微软官方、不含 Windows 壁纸或系统图标；320ms curveDecelerateMax / 220ms 菜单弹入等节奏参考 Fluent UI React v9 motion tokens 与 Windows 11 贴靠布局观感。
