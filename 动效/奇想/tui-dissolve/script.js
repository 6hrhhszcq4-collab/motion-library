/* 奇想 · TUI 溶解 (tui-dissolve)
 * 前景是 Canvas 画出来的「普通 GUI 工作台」，背景是原创的 80×24 终端示例快照。
 * 切换时前景按方向一列列像素化溶解（有序抖动 + 位置偏置），先露出 TUI。
 */
(function () {
  'use strict';

  var BAYER = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function prefersReduced() { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function hash(x, y) {
    var n = Math.imul(x + 7, 374761393) ^ Math.imul(y + 13, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function rr(ctx, x, y, w, h, radius) {
    var r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function paintGui(ctx, w, h) {
    var sidebar = clamp(w * 0.2, 92, 196);
    var mainX = sidebar + Math.max(14, w * 0.025);
    var mainW = w - mainX - Math.max(14, w * 0.025);
    var sans = '"Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif';

    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, w, h);

    // 深色侧边栏
    ctx.fillStyle = '#15182a';
    ctx.fillRect(0, 0, sidebar, h);
    var pad = Math.max(11, sidebar * 0.14);
    ctx.fillStyle = '#7687ff';
    ctx.beginPath();
    ctx.arc(pad + 10, 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.font = '700 14px ' + sans;
    ctx.textBaseline = 'middle';
    ctx.fillText('Orbit', pad + 27, 29);
    ctx.fillStyle = 'rgba(255,255,255,.38)';
    ctx.font = '8px ui-monospace, Consolas, monospace';
    ctx.fillText('CAMPUS DESK', pad + 27, 42);

    var nav = ['总览', '学生', '班级', '课程', '成绩', '设置'];
    for (var i = 0; i < nav.length; i += 1) {
      var ny = 66 + i * 34;
      if (i === 0) {
        ctx.fillStyle = 'rgba(118,135,255,.22)';
        rr(ctx, pad - 4, ny - 2, sidebar - pad * 2 + 8, 27, 8);
        ctx.fill();
      }
      ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,.55)';
      ctx.font = (i === 0 ? '600 ' : '500 ') + '11px ' + sans;
      ctx.fillText(nav[i], pad + 2, ny + 11);
      ctx.fillStyle = i === 0 ? '#98a6ff' : 'rgba(255,255,255,.22)';
      ctx.beginPath();
      ctx.arc(sidebar - pad - 3, ny + 11, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    rr(ctx, pad - 4, h - 42, sidebar - pad * 2 + 8, 26, 9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = '10px ' + sans;
    ctx.fillText('林老师 · 管理员', pad + 4, h - 29);

    // 顶栏
    var top = Math.max(14, h * 0.055);
    ctx.fillStyle = '#1a1b22';
    ctx.font = '700 ' + Math.max(14, Math.min(21, w * 0.022)) + 'px ' + sans;
    ctx.fillText('学务总览', mainX, top + 12);
    ctx.fillStyle = '#777b87';
    ctx.font = '9.5px ' + sans;
    ctx.fillText('2026 春季学期 · 第 12 周', mainX, top + 31);
    var btnW = Math.min(88, mainW * 0.25);
    ctx.fillStyle = '#4858ef';
    rr(ctx, mainX + mainW - btnW, top + 2, btnW, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 9.5px ' + sans;
    ctx.textAlign = 'center';
    ctx.fillText('+ 新建记录', mainX + mainW - btnW / 2, top + 15);
    ctx.textAlign = 'start';

    // 三张 KPI 卡片
    var statsY = top + 48;
    var gap = 10;
    var cardW = (mainW - gap * 2) / 3;
    var cardH = 62;
    var stats = [['在册学生', '14', '#5968ff'], ['班级', '3', '#0e9d7c'], ['成绩记录', '112', '#f0683f']];
    for (var s = 0; s < 3; s += 1) {
      var sx = mainX + s * (cardW + gap);
      ctx.fillStyle = '#fdfbf7';
      rr(ctx, sx, statsY, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26,27,34,.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = stats[s][2];
      ctx.beginPath();
      ctx.arc(sx + 13, statsY + 17, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#737782';
      ctx.font = '9px ' + sans;
      ctx.fillText(stats[s][0], sx + 23, statsY + 17);
      ctx.fillStyle = '#1a1b22';
      ctx.font = '740 ' + Math.max(18, Math.min(25, cardW * 0.22)) + 'px ' + sans;
      ctx.fillText(stats[s][1], sx + 13, statsY + 42);
    }

    // 柱状图卡片
    var chartY = statsY + cardH + 12;
    var chartH = h - chartY - Math.max(16, h * 0.055);
    var chartW = mainW * 0.6 - 5;
    if (chartH < 40) chartH = 40;
    ctx.fillStyle = '#fdfbf7';
    rr(ctx, mainX, chartY, chartW, chartH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(26,27,34,.08)';
    ctx.stroke();
    ctx.fillStyle = '#1a1b22';
    ctx.font = '650 10.5px ' + sans;
    ctx.fillText('本周出勤', mainX + 14, chartY + 17);
    var bars = [0.42, 0.6, 0.5, 0.78, 0.66, 0.9, 0.55, 0.72, 0.84, 0.62, 0.76, 0.68];
    var barGap = 4;
    var plotX = mainX + 14;
    var plotY = chartY + 28;
    var plotW = chartW - 28;
    var plotH = Math.max(10, chartH - 42);
    var bw = Math.max(2, (plotW - barGap * (bars.length - 1)) / bars.length);
    for (var b = 0; b < bars.length; b += 1) {
      var bh = plotH * bars[b];
      var grad = ctx.createLinearGradient(0, plotY + plotH - bh, 0, plotY + plotH);
      grad.addColorStop(0, '#5d6bff');
      grad.addColorStop(1, '#b7c0ff');
      ctx.fillStyle = grad;
      rr(ctx, plotX + b * (bw + barGap), plotY + plotH - bh, bw, bh, Math.min(3, bw / 2));
      ctx.fill();
    }

    // 右侧动态卡片
    var asideX = mainX + chartW + 10;
    var asideW = mainW - chartW - 10;
    if (asideW > 40) {
      ctx.fillStyle = '#fdfbf7';
      rr(ctx, asideX, chartY, asideW, chartH, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26,27,34,.08)';
      ctx.stroke();
      ctx.fillStyle = '#1a1b22';
      ctx.font = '650 10.5px ' + sans;
      ctx.fillText('最近动态', asideX + 13, chartY + 17);
      var dots = ['#5968ff', '#ff8a5c', '#0e9d7c'];
      for (var k = 0; k < 3; k += 1) {
        var ry = chartY + 34 + k * 28;
        ctx.fillStyle = dots[k];
        ctx.globalAlpha = 0.2;
        ctx.beginPath();
        ctx.arc(asideX + 21, ry + 7, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = dots[k];
        ctx.beginPath();
        ctx.arc(asideX + 21, ry + 7, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2a2c36';
        ctx.font = '600 9px ' + sans;
        ctx.fillText(k === 0 ? '成绩已更新' : k === 1 ? '新增学籍' : '班级调整', asideX + 36, ry + 4);
        ctx.fillStyle = '#8b8e99';
        ctx.font = '8.5px ' + sans;
        ctx.fillText(k === 0 ? '刚刚 · 4 门课程' : k === 1 ? '3 分钟前 · 张伟' : '昨天 · 计科2401', asideX + 36, ry + 15);
      }
      if (chartH > 134) {
        var tagY = chartY + chartH - 30;
        ctx.fillStyle = 'rgba(89,104,255,.1)';
        rr(ctx, asideX + 13, tagY, Math.min(asideW - 26, 88), 20, 8);
        ctx.fill();
        ctx.fillStyle = '#5968ff';
        ctx.font = '600 8.5px ' + sans;
        ctx.fillText('查看全部 12 条 →', asideX + 20, tagY + 10);
      }
    }
  }

  function initDui(root) {
    if (root.__mlDui) return;
    root.__mlDui = true;
    var stage = root.querySelector('.ml-tuid__stage');
    var canvas = root.querySelector('.ml-tuid__gui');
    var toggle = root.querySelector('[data-ml-tuid-toggle]');
    var dirButton = root.querySelector('[data-ml-tuid-direction]');
    var label = root.querySelector('[data-ml-tuid-label]');
    var sr = root.querySelector('[data-ml-tuid-sr]');
    if (!stage || !canvas || !canvas.getContext || !toggle) return;

    var ctx = canvas.getContext('2d');
    var state = {
      w: 0, h: 0, dpr: 1, block: 9, cols: 0, rows: 0,
      thresholds: null, cache: null, progress: 0, target: 0,
      direction: root.getAttribute('data-direction') === 'down' ? 'down' : 'up',
      showingTui: false, anim: 0, raf: 0, start: 0, from: 0,
    };

    function buildThresholds() {
      var cols = Math.ceil(state.w / state.block);
      var rows = Math.ceil(state.h / state.block);
      var thresholds = new Float32Array(cols * rows);
      for (var y = 0; y < rows; y += 1) {
        for (var x = 0; x < cols; x += 1) {
          var bias = state.direction === 'up' ? 1 - (y + 0.5) / rows : (y + 0.5) / rows;
          var threshold = bias * 0.62 + ((BAYER[y & 7][x & 7] + 0.5) / 64) * 0.36 + (hash(x, y) - 0.5) * 0.04;
          thresholds[y * cols + x] = clamp(threshold, 0.001, 0.999);
        }
      }
      state.thresholds = thresholds;
      state.cols = cols;
      state.rows = rows;
    }

    function buildCache() {
      var cache = document.createElement('canvas');
      cache.width = Math.round(state.w * state.dpr);
      cache.height = Math.round(state.h * state.dpr);
      var cctx = cache.getContext('2d');
      cctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      paintGui(cctx, state.w, state.h);
      state.cache = cache;
    }

    function measure() {
      var rect = stage.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return false;
      state.w = rect.width;
      state.h = rect.height;
      state.dpr = Math.min(2, window.devicePixelRatio || 1);
      var pw = Math.round(rect.width * state.dpr);
      var ph = Math.round(rect.height * state.dpr);
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      buildCache();
      buildThresholds();
      return true;
    }

    function render(progress) {
      if (!state.cache) return;
      var w = state.w;
      var h = state.h;
      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(state.cache, 0, 0, w, h);
      if (progress > 0) {
        var b = state.block;
        var cols = state.cols;
        var rows = state.rows;
        for (var y = 0; y < rows; y += 1) {
          for (var x = 0; x < cols; x += 1) {
            if (state.thresholds[y * cols + x] <= progress) {
              ctx.clearRect(x * b, y * b, b, b);
            }
          }
        }
      }
      ctx.restore();
    }

    function updateUi() {
      state.showingTui = state.target >= 0.5;
      root.setAttribute('data-ml-tuid-state', state.showingTui ? 'tui' : 'gui');
      if (label) label.textContent = state.showingTui ? 'TUI · 青禾学务台' : 'GUI · 学务工作台';
      toggle.textContent = state.showingTui ? '恢复 GUI' : '溶解，露出 TUI';
      toggle.setAttribute('aria-pressed', String(state.showingTui));
      toggle.disabled = false;
      if (dirButton) {
        var text = state.direction === 'up' ? '方向：从下到上 ↑' : '方向：从上到下 ↓';
        dirButton.textContent = text;
        dirButton.setAttribute('aria-label', '切换溶解方向，当前' + (state.direction === 'up' ? '从下到上' : '从上到下'));
      }
      if (sr) {
        sr.textContent = state.showingTui
          ? '当前显示：青禾学务台的 TUI 终端界面（原创的 80×24 虚构示例快照，演示数据）。按「恢复 GUI」可重新显示图形界面。'
          : '当前显示：学务工作台的浅色图形界面。按「溶解，露出 TUI」可让界面' + (state.direction === 'up' ? '从下到上' : '从上到下') + '逐渐溶解，露出下面的 TUI。';
      }
    }

    function jumpTo(target) {
      state.target = target;
      state.progress = target;
      render(target);
      updateUi();
    }

    function animateTo(target) {
      if (prefersReduced()) {
        jumpTo(target);
        return;
      }
      if (state.raf) window.cancelAnimationFrame(state.raf);
      state.target = target;
      state.from = state.progress;
      state.start = performance.now();
      toggle.disabled = true;
      root.setAttribute('data-ml-tuid-state', 'dissolving');
      var duration = 860 + Math.abs(target - state.from) * 360;
      function tick(now) {
        var t = clamp((now - state.start) / duration, 0, 1);
        state.progress = state.from + (target - state.from) * easeInOutCubic(t);
        render(state.progress);
        if (t < 1) {
          state.raf = window.requestAnimationFrame(tick);
        } else {
          state.raf = 0;
          state.progress = target;
          updateUi();
        }
      }
      state.raf = window.requestAnimationFrame(tick);
    }

    toggle.addEventListener('click', function () {
      if (state.raf) return;
      animateTo(state.target >= 0.5 ? 0 : 1);
    });

    if (dirButton) {
      dirButton.addEventListener('click', function () {
        if (state.raf) return;
        state.direction = state.direction === 'up' ? 'down' : 'up';
        root.setAttribute('data-direction', state.direction);
        buildThresholds();
        if (state.progress > 0 && state.progress < 1) render(state.progress);
        updateUi();
      });
    }

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        if (state.raf) return;
        var oldW = state.w;
        var oldH = state.h;
        if (!measure()) return;
        if (Math.abs(oldW - state.w) >= 1 || Math.abs(oldH - state.h) >= 1) render(state.progress);
      });
      ro.observe(stage);
    } else {
      window.addEventListener('resize', function () { if (measure()) render(state.progress); });
    }

    if (measure()) {
      render(0);
      updateUi();
    }
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-tuid]');
    for (var i = 0; i < roots.length; i += 1) initDui(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
