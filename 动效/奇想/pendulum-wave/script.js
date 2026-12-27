/* 奇想 · 钟摆波 (pendulum-wave)
 * 一排长度略有差异的钟摆，从同一起点甩出。因为周期不同，它们会自己排出波浪。
 * 物理只是简单的单摆小角度近似：θ(t) = A·cos(√(g/L)·t)。
 */
(function () {
  'use strict';
  if (!window.HTMLCanvasElement) return;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function prefersReduced() { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  function initPendulum(root) {
    if (root.__mlPendulum) return;
    root.__mlPendulum = true;
    var canvas = root.querySelector('.ml-pendulum__canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var count = clamp(Number(root.getAttribute('data-count')) || 15, 5, 25);
    var palette = [];
    var w = 0, h = 0, dpr = 1, raf = 0, inView = false, elapsed = 4.5, last = 0;
    var geometry = { pivotY: 0, left: 0, right: 0, lengths: [], omegas: [] };
    var reduced = prefersReduced();

    function readPalette() {
      var cs = getComputedStyle(root);
      palette = [
        cs.getPropertyValue('--ml-pendulum-c1').trim() || '#5968ff',
        cs.getPropertyValue('--ml-pendulum-c2').trim() || '#ff8a69',
        cs.getPropertyValue('--ml-pendulum-c3').trim() || '#2cc6a8',
        cs.getPropertyValue('--ml-pendulum-c4').trim() || '#ffd27a',
      ];
      var ink = cs.getPropertyValue('--ml-color-ink').trim() || '#222222';
      var line = cs.getPropertyValue('--ml-color-line').trim() || 'rgba(0,0,0,.12)';
      palette.ink = ink;
      palette.line = line;
    }

    function measure() {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return false;
      w = rect.width;
      h = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var pw = Math.round(w * dpr);
      var ph = Math.round(h * dpr);
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      return true;
    }

    function buildGeometry() {
      var pad = Math.max(18, w * 0.04);
      var pivotY = Math.max(20, h * 0.12);
      var bottom = h - Math.max(18, h * 0.1);
      var maxL = Math.max(40, bottom - pivotY);
      var lengths = [];
      var omegas = [];
      for (var i = 0; i < count; i += 1) {
        var f = i / Math.max(1, count - 1);
        var len = maxL * (0.86 - f * 0.16);
        lengths.push(len);
        omegas.push(2.35 * Math.sqrt(maxL / len));
      }
      geometry = { pivotY: pivotY, left: pad, right: w - pad, lengths: lengths, omegas: omegas };
    }

    function draw(time) {
      if (!w || !h) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var g = geometry;
      var span = g.right - g.left;
      var step = span / count;
      var bobR = clamp(w / 86, 6.5, 10);
      var amp = 0.34;

      // 顶部横梁
      ctx.strokeStyle = palette.ink;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(g.left - 8, g.pivotY);
      ctx.lineTo(g.right + 8, g.pivotY);
      ctx.stroke();
      ctx.globalAlpha = 1;

      for (var i = 0; i < count; i += 1) {
        var px = g.left + step * (i + 0.5);
        var angle = amp * Math.cos(g.omegas[i] * time);
        var len = g.lengths[i];
        var bx = px + Math.sin(angle) * len;
        var by = g.pivotY + Math.cos(angle) * len;
        var color = palette[i % 4];

        // 细绳
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.56;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(px, g.pivotY);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // 摆球
        ctx.globalAlpha = 0.98;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(bx, by, bobR, 0, Math.PI * 2);
        ctx.fill();
        // 高光
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - bobR * 0.3, by - bobR * 0.34, bobR * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // 轴点
        ctx.fillStyle = palette.ink;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(px, g.pivotY, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    function stop() {
      inView = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }

    function frame(now) {
      if (!inView) return;
      if (last) elapsed += Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(elapsed);
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (inView || reduced) return;
      inView = true;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }

    readPalette();
    if (measure()) buildGeometry();
    draw(elapsed);

    if (reduced) {
      root.setAttribute('data-ml-pendulum-state', 'static');
    } else if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var j = 0; j < entries.length; j += 1) {
          if (entries[j].isIntersecting) start();
          else stop();
        }
      }, { threshold: 0.05 });
      io.observe(root);
    } else {
      start();
    }

    window.addEventListener('resize', function () {
      if (!measure()) return;
      buildGeometry();
      draw(elapsed);
    });

    if (typeof MutationObserver === 'function') {
      var mo = new MutationObserver(function () {
        readPalette();
        draw(elapsed);
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-pendulum]');
    for (var i = 0; i < roots.length; i += 1) initPendulum(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
