/* 奇想 · 像素溶解 (dither-dissolve)
 * 两个用代码画出来的像素场景：暖色黄昏 DUSK 与冷色夜潮 TIDE。
 * 点按钮时用 8×8 Bayer 有序抖动，让像素块从 A 溶解到 B（也可反向）。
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

  var SKY_A = [[0, [34, 17, 78]], [0.34, [139, 45, 119]], [0.55, [245, 110, 107]], [0.68, [255, 199, 132]], [1, [255, 226, 176]]];
  var SKY_B = [[0, [3, 11, 34]], [0.35, [8, 40, 68]], [0.6, [13, 86, 107]], [0.72, [47, 165, 150]], [1, [190, 255, 223]]];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function prefersReduced() { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  function sampleStops(stops, t) {
    var tt = clamp(t, 0, 1);
    for (var i = 0; i < stops.length - 1; i += 1) {
      if (tt <= stops[i + 1][0]) {
        var f = (tt - stops[i][0]) / Math.max(0.0001, stops[i + 1][0] - stops[i][0]);
        var a = stops[i][1];
        var b = stops[i + 1][1];
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      }
    }
    return stops[stops.length - 1][1];
  }

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function hash(x, y) {
    var n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function sceneA(x, y, w, h) {
    var u = x / Math.max(1, w - 1);
    var v = y / Math.max(1, h - 1);
    var c = sampleStops(SKY_A, v / 0.72);
    var dx = (u - 0.72) * (w / h);
    var dy = v - 0.31;
    var d = Math.hypot(dx, dy);
    var sun = 0.14;
    if (d < sun) c = mix(c, [255, 242, 200], smooth(clamp((sun - d) / 0.025, 0, 1)));
    else if (d < sun * 2.3) c = mix(c, [255, 211, 145], 0.32 * (1 - (d - sun) / (sun * 1.3)));
    if (v < 0.44 && d > sun * 1.2 && hash(x, y) > 0.9962) c = mix(c, [255, 244, 214], 0.85);
    var hill1 = 0.68 + 0.042 * Math.sin(u * 5.2 + 1.1) - 0.028 * Math.cos(u * 2.4);
    if (v > hill1) {
      var depth = clamp((v - hill1) / 0.15, 0, 1);
      c = mix([80, 36, 112], [43, 19, 69], depth);
    }
    var hill2 = 0.82 + 0.05 * Math.sin(u * 6.3 + 2.2);
    if (v > hill2) c = mix([36, 17, 59], [20, 10, 38], clamp((v - hill2) / 0.12, 0, 1));
    return c;
  }

  function sceneB(x, y, w, h) {
    var u = x / Math.max(1, w - 1);
    var v = y / Math.max(1, h - 1);
    var c = sampleStops(SKY_B, v / 0.76);
    var dx = (u - 0.28) * (w / h);
    var dy = v - 0.3;
    var d = Math.hypot(dx, dy);
    var moon = 0.105;
    if (d < moon) c = mix(c, [224, 255, 241], smooth(clamp((moon - d) / 0.02, 0, 1)));
    else if (d < moon * 2.6) c = mix(c, [135, 236, 214], 0.3 * (1 - (d - moon) / (moon * 1.6)));
    if (v < 0.42 && d > moon * 1.3 && hash(x + 31, y + 17) > 0.9958) c = mix(c, [214, 252, 244], 0.9);
    var wave1 = 0.63 + 0.03 * Math.sin(u * 11 + 0.6) + 0.012 * Math.sin(u * 23 + 1.1);
    if (v > wave1) {
      c = mix([13, 94, 110], [8, 57, 83], clamp((v - wave1) / 0.16, 0, 1));
      if (v < wave1 + 0.012) c = mix(c, [140, 242, 217], 0.55);
    }
    var wave2 = 0.74 + 0.036 * Math.sin(u * 9 + 2.2);
    if (v > wave2) {
      c = mix([8, 54, 82], [5, 29, 55], clamp((v - wave2) / 0.15, 0, 1));
      if (v < wave2 + 0.01) c = mix(c, [92, 208, 205], 0.5);
    }
    var wave3 = 0.85 + 0.045 * Math.sin(u * 12 + 0.3);
    if (v > wave3) c = mix([4, 24, 47], [2, 13, 29], clamp((v - wave3) / 0.1, 0, 1));
    return c;
  }

  function initDither(root) {
    if (root.__mlDither) return;
    root.__mlDither = true;
    var canvas = root.querySelector('.ml-dither__canvas');
    var toggle = root.querySelector('[data-ml-dither-toggle]');
    var label = root.querySelector('[data-ml-dither-label]');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var state = { w: 0, h: 0, a: null, b: null, thresholds: null, image: null, progress: 0, target: 0, showingB: false, raf: 0, start: 0, from: 0 };

    function build() {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 16 || rect.height < 16) return false;
      var pixel = Math.max(3, Math.round(Math.sqrt((rect.width * rect.height) / 11500)));
      var w = Math.max(48, Math.round(rect.width / pixel));
      var h = Math.max(24, Math.round(rect.height / pixel));
      state.w = w;
      state.h = h;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      var a = new Uint8ClampedArray(w * h * 4);
      var b = new Uint8ClampedArray(w * h * 4);
      var thresholds = new Float32Array(w * h);
      for (var y = 0; y < h; y += 1) {
        for (var x = 0; x < w; x += 1) {
          var i = (y * w + x) * 4;
          var ca = sceneA(x, y, w, h);
          var cb = sceneB(x, y, w, h);
          a[i] = ca[0]; a[i + 1] = ca[1]; a[i + 2] = ca[2]; a[i + 3] = 255;
          b[i] = cb[0]; b[i + 1] = cb[1]; b[i + 2] = cb[2]; b[i + 3] = 255;
          var bias = 0.2 * ((x / Math.max(1, w - 1)) * 0.55 + (y / Math.max(1, h - 1)) * 0.45);
          thresholds[y * w + x] = (BAYER[y & 7][x & 7] / 63) * 0.8 + bias;
        }
      }
      state.a = a;
      state.b = b;
      state.thresholds = thresholds;
      state.image = ctx.createImageData(w, h);
      return true;
    }

    function render(progress) {
      if (!state.a) return;
      var w = state.w;
      var h = state.h;
      var out = state.image.data;
      var a = state.a;
      var b = state.b;
      var th = state.thresholds;
      var p = clamp(progress, 0, 1);
      for (var i = 0, n = w * h; i < n; i += 1) {
        var k = i * 4;
        var src = p >= 1 || th[i] <= p ? b : a;
        out[k] = src[k];
        out[k + 1] = src[k + 1];
        out[k + 2] = src[k + 2];
        out[k + 3] = 255;
      }
      ctx.putImageData(state.image, 0, 0);
    }

    function updateUi() {
      state.showingB = state.target >= 0.5;
      root.setAttribute('data-ml-dither-state', state.showingB ? 'b' : 'a');
      if (label) label.textContent = state.showingB ? 'TIDE · B' : 'DUSK · A';
      if (toggle) {
        toggle.textContent = state.showingB ? '← 溶回 DUSK' : '溶解 → TIDE';
        toggle.disabled = false;
        toggle.setAttribute('aria-pressed', String(state.showingB));
      }
    }

    function animate() {
      if (prefersReduced()) {
        state.progress = state.target;
        render(state.progress);
        updateUi();
        return;
      }
      state.from = state.progress;
      state.start = performance.now();
      if (state.raf) window.cancelAnimationFrame(state.raf);
      if (toggle) toggle.disabled = true;
      root.setAttribute('data-ml-dither-state', 'dissolving');
      var duration = 880 + Math.abs(state.target - state.from) * 260;
      function tick(now) {
        var t = clamp((now - state.start) / duration, 0, 1);
        state.progress = state.from + (state.target - state.from) * easeInOutCubic(t);
        render(state.progress);
        if (t < 1) {
          state.raf = window.requestAnimationFrame(tick);
        } else {
          state.raf = 0;
          state.progress = state.target;
          updateUi();
        }
      }
      state.raf = window.requestAnimationFrame(tick);
    }

    function onToggle() {
      if (state.raf) return;
      state.target = state.target >= 0.5 ? 0 : 1;
      animate();
    }

    if (toggle) toggle.addEventListener('click', onToggle);

    function rebuild() {
      if (!build()) return;
      render(state.progress);
      updateUi();
    }

    rebuild();
    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        if (state.raf) return;
        rebuild();
      });
      ro.observe(canvas);
    }
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-dither]');
    for (var i = 0; i < roots.length; i += 1) initDither(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
