/* 奇想 · 三角裂幕 (tri-shard)
 * 无需依赖。用 Canvas 2D 把屏幕切成严丝合缝的三角形色块，
 * 先让碎片飞入拼合，再从中心把它们抽拉出屏幕，露出下面的内容。
 */
(function () {
  'use strict';
  if (!window.HTMLCanvasElement) return;

  var PALETTES = {
    prism: ['#4859ff', '#7d5cff', '#e558b8', '#ff7b76', '#ffc46b'],
    ocean: ['#075c7a', '#0aa6a6', '#56e0bd', '#d8f3a3', '#ffe08a'],
    ember: ['#4a155e', '#a82372', '#f34f63', '#ff8a5c', '#ffd27a'],
  };
  var ENGINES = new WeakMap();
  var seq = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    var value = hex.replace('#', '');
    return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
  }

  function samplePalette(stops, position, rng) {
    var p = clamp(position, 0, 0.9999) * (stops.length - 1);
    var i = Math.floor(p);
    var f = p - i;
    var a = hexToRgb(stops[i]);
    var b = hexToRgb(stops[i + 1]);
    var jitter = (rng() - 0.5) * 16;
    return 'rgb(' + [0, 1, 2].map(function (k) {
      return Math.round(clamp(a[k] + (b[k] - a[k]) * f + jitter, 0, 255));
    }).join(',') + ')';
  }

  function easeOutBack(t) {
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function makeEngine(options) {
    var stage = options.stage || null;
    var canvas = options.canvas;
    var ctx = canvas.getContext('2d');
    var backdrop = options.backdrop || null;
    var paletteName = options.palette || 'prism';
    var palette = PALETTES[paletteName] || PALETTES.prism;
    var seedBase = options.seed || 1;
    var targetTriangles = options.targetTriangles || 116;
    var state = {
      w: 0, h: 0, dpr: 1, triangles: [],
      phase: 'mosaic', anim: null, raf: 0, replayCount: 0, observer: null,
    };

    function geometry() {
      var rect = canvas.getBoundingClientRect();
      var w = rect.width;
      var h = rect.height;
      if (w < 8 || h < 8) return false;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      state.w = w;
      state.h = h;
      state.dpr = dpr;
      var pixelWidth = Math.round(w * dpr);
      var pixelHeight = Math.round(h * dpr);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      return true;
    }

    function build() {
      var w = state.w;
      var h = state.h;
      var rng = mulberry32(seedBase + state.replayCount * 7919);
      var cell = Math.sqrt((w * h) / (targetTriangles / 2));
      var cols = clamp(Math.round(w / cell), 4, 18);
      var rows = clamp(Math.round(h / cell), 3, 12);
      var points = [];
      var r, c;
      for (r = 0; r <= rows; r += 1) {
        for (c = 0; c <= cols; c += 1) {
          var x = (c / cols) * w;
          var y = (r / rows) * h;
          if (c > 0 && c < cols) x += (rng() - 0.5) * 0.6 * (w / cols);
          if (r > 0 && r < rows) y += (rng() - 0.5) * 0.6 * (h / rows);
          points.push({ x: x, y: y });
        }
      }
      var origin = { x: w * 0.5, y: h * 0.52 };
      var maxRadius = Math.max(30, Math.hypot(Math.max(origin.x, w - origin.x), Math.max(origin.y, h - origin.y)));
      var triangles = [];
      var step = 0.6 + (w / cols + h / rows) * 0.002;
      for (r = 0; r < rows; r += 1) {
        for (c = 0; c < cols; c += 1) {
          var tl = points[r * (cols + 1) + c];
          var tr = points[r * (cols + 1) + c + 1];
          var br = points[(r + 1) * (cols + 1) + c + 1];
          var bl = points[(r + 1) * (cols + 1) + c];
          var pair = rng() < 0.5 ? [[tl, tr, br], [tl, br, bl]] : [[tl, tr, bl], [tr, br, bl]];
          for (var k = 0; k < 2; k += 1) {
            var tri = pair[k];
            var cx = (tri[0].x + tri[1].x + tri[2].x) / 3;
            var cy = (tri[0].y + tri[1].y + tri[2].y) / 3;
            var nx = cx / w;
            var ny = cy / h;
            var colorT = clamp(0.16 + nx * 0.5 + (1 - ny) * 0.3 + (rng() - 0.5) * 0.16, 0, 1);
            var angle = Math.atan2(cy - origin.y, cx - origin.x) + (rng() - 0.5) * 0.55;
            var dist = Math.hypot(w, h) * 1.12 + rng() * 180;
            var scatterAngle = rng() * Math.PI * 2;
            var scatterDist = Math.max(w, h) * (0.5 + rng() * 0.45);
            triangles.push({
              v: tri.map(function (p) { return { x: p.x - cx, y: p.y - cy }; }),
              cx: cx, cy: cy,
              fill: samplePalette(palette, colorT, rng),
              dirX: Math.cos(angle), dirY: Math.sin(angle),
              dist: dist,
              delay: (Math.hypot(cx - origin.x, cy - origin.y) / maxRadius) * 0.22 + rng() * 0.09,
              duration: 0.48 + rng() * 0.2,
              rot: (rng() * 2 - 1) * 0.7,
              scaleUp: 0.05 + rng() * 0.12,
              scatterX: Math.cos(scatterAngle) * scatterDist,
              scatterY: Math.sin(scatterAngle) * scatterDist,
              scatterRot: (rng() * 2 - 1) * 1.6,
              scatterScale: 0.52 + rng() * 0.22,
              assembleDelay: rng() * 0.22,
              assembleDuration: 0.46 + rng() * 0.16,
              step: step + rng() * step * 0.3,
            });
          }
        }
      }
      state.triangles = triangles;
    }

    function paint(offsetX, offsetY, rotation, scale, alpha) {
      for (var i = 0; i < state.triangles.length; i += 1) {
        var t = state.triangles[i];
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(t.cx + offsetX, t.cy + offsetY);
        ctx.rotate(rotation);
        ctx.scale(scale, scale);
        ctx.beginPath();
        ctx.moveTo(t.v[0].x, t.v[0].y);
        ctx.lineTo(t.v[1].x, t.v[1].y);
        ctx.lineTo(t.v[2].x, t.v[2].y);
        ctx.closePath();
        ctx.fillStyle = t.fill;
        ctx.fill();
        ctx.restore();
      }
    }

    function clearCanvas() {
      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, state.w, state.h);
      ctx.restore();
    }

    function drawMosaic() {
      clearCanvas();
      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      for (var i = 0; i < state.triangles.length; i += 1) {
        var t = state.triangles[i];
        ctx.save();
        ctx.translate(t.cx, t.cy);
        ctx.scale(0.982, 0.982);
        ctx.beginPath();
        ctx.moveTo(t.v[0].x, t.v[0].y);
        ctx.lineTo(t.v[1].x, t.v[1].y);
        ctx.lineTo(t.v[2].x, t.v[2].y);
        ctx.closePath();
        ctx.fillStyle = t.fill;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    function setBackdrop(alpha) {
      if (backdrop) backdrop.style.opacity = String(alpha);
    }

    function setStateText(phase) {
      state.phase = phase;
      if (stage) stage.setAttribute('data-ml-trishard-state', phase);
    }

    function stop() {
      if (state.raf) window.cancelAnimationFrame(state.raf);
      state.raf = 0;
      state.anim = null;
    }

    function finishOpen() {
      clearCanvas();
      canvas.style.opacity = '0';
      setBackdrop(0);
      state.anim = null;
      state.raf = 0;
      setStateText('open');
      if (options.onDone) options.onDone();
    }

    function frame(now) {
      var anim = state.anim;
      if (!anim) return;
      var t = (now - anim.start) / 1000;
      var assembleEnd = anim.assembleMs / 1000;
      var holdEnd = assembleEnd + anim.holdMs / 1000;
      var openEnd = holdEnd + anim.openMs / 1000;
      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, state.w, state.h);
      ctx.restore();
      clearCanvas();

      if (t < assembleEnd) {
        if (state.phase !== 'assembling') setStateText('assembling');
        var assembleSec = assembleEnd;
        setBackdrop(1);
        canvas.style.opacity = String(1);
        ctx.save();
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        for (var i = 0; i < state.triangles.length; i += 1) {
          var ta = state.triangles[i];
          var local = clamp((t - ta.assembleDelay * assembleSec) / (ta.assembleDuration * assembleSec * 0.9), 0, 1);
          var k = easeOutBack(local);
          var dx = ta.scatterX * (1 - k);
          var dyN = ta.scatterY * (1 - k);
          var rot = ta.scatterRot * (1 - k);
          var scale = 1 + (ta.scatterScale - 1) * (1 - k);
          ctx.save();
          ctx.globalAlpha = 1;
          ctx.translate(ta.cx + dx, ta.cy + dyN);
          ctx.rotate(rot);
          ctx.scale(scale * 0.982, scale * 0.982);
          ctx.beginPath();
          ctx.moveTo(ta.v[0].x, ta.v[0].y);
          ctx.lineTo(ta.v[1].x, ta.v[1].y);
          ctx.lineTo(ta.v[2].x, ta.v[2].y);
          ctx.closePath();
          ctx.fillStyle = ta.fill;
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else if (t < holdEnd) {
        setStateText('mosaic');
        setBackdrop(1);
        canvas.style.opacity = '1';
        drawMosaic();
      } else if (t < openEnd) {
        if (state.phase !== 'opening') setStateText('opening');
        canvas.style.opacity = '1';
        var openT = t - holdEnd;
        var openNormalized = openT / (anim.openMs / 1000);
        var fade = clamp(openT / 0.22, 0, 1);
        setBackdrop(1 - fade * fade * (3 - 2 * fade));
        ctx.save();
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        for (var j = 0; j < state.triangles.length; j += 1) {
          var tb = state.triangles[j];
          var lt = clamp((openNormalized - tb.delay) / tb.duration, 0, 1);
          var off = 0;
          var rotB = 0;
          var scaleB = 0.982;
          if (lt > 0) {
            if (lt < 0.16) {
              var ant = lt / 0.16;
              off = -4.5 * ant;
              rotB = -tb.rot * 0.05 * ant;
              scaleB = 0.982 * (1 - 0.025 * ant);
            } else {
              var p = (lt - 0.16) / 0.84;
              var pull = p * p * p;
              off = -4.5 + (tb.dist + 4.5) * pull;
              rotB = tb.rot * (0.05 + pull);
              scaleB = 0.982 * (1 + tb.scaleUp * pull);
            }
          }
          ctx.save();
          ctx.globalAlpha = lt >= 1 ? 0 : 1;
          ctx.translate(tb.cx + tb.dirX * off, tb.cy + tb.dirY * off);
          ctx.rotate(rotB);
          ctx.scale(scaleB, scaleB);
          ctx.beginPath();
          ctx.moveTo(tb.v[0].x, tb.v[0].y);
          ctx.lineTo(tb.v[1].x, tb.v[1].y);
          ctx.lineTo(tb.v[2].x, tb.v[2].y);
          ctx.closePath();
          ctx.fillStyle = tb.fill;
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else {
        finishOpen();
        return;
      }
      state.raf = window.requestAnimationFrame(frame);
    }

    function play() {
      if (prefersReducedMotion()) {
        clearCanvas();
        canvas.style.opacity = '0';
        setBackdrop(0);
        setStateText('open');
        if (options.onDone) options.onDone();
        return;
      }
      stop();
      state.phase = 'assembling';
      if (stage) stage.setAttribute('data-ml-trishard-state', 'assembling');
      canvas.style.opacity = '1';
      setBackdrop(1);
      if (backdrop) backdrop.style.transition = 'none';
      state.anim = {
        start: performance.now(),
        assembleMs: options.assembleMs || 760,
        holdMs: options.holdMs || 260,
        openMs: options.openMs || 980,
      };
      state.raf = window.requestAnimationFrame(frame);
    }

    function replay() {
      if (state.anim) return;
      state.replayCount += 1;
      if (state.phase === 'open' || state.phase === 'mosaic' || !state.triangles.length) {
        resize(true);
        build();
      }
      play();
    }

    function resize(force) {
      var previousW = state.w;
      var previousH = state.h;
      if (!geometry()) return;
      if (!force && Math.abs(previousW - state.w) < 1 && Math.abs(previousH - state.h) < 1) return;
      if (state.anim) {
        stop();
        if (stage) stage.setAttribute('data-ml-trishard-state', 'mosaic');
      }
      build();
      if (!state.anim && state.phase !== 'open') {
        canvas.style.opacity = '1';
        setBackdrop(1);
        drawMosaic();
      }
    }

    function showMosaic() {
      geometry();
      build();
      canvas.style.opacity = '1';
      setBackdrop(1);
      drawMosaic();
      setStateText('mosaic');
    }

    if (typeof ResizeObserver === 'function') {
      state.observer = new ResizeObserver(function () {
        if (state.anim) return;
        var oldW = state.w;
        var oldH = state.h;
        if (!geometry()) return;
        if (Math.abs(oldW - state.w) < 1 && Math.abs(oldH - state.h) < 1) return;
        build();
        if (state.phase !== 'open') drawMosaic();
      });
      state.observer.observe(canvas);
    } else {
      window.addEventListener('resize', function () {
        if (state.phase === 'mosaic') resize(true);
      });
    }

    return {
      showMosaic: showMosaic,
      replay: replay,
      play: play,
      resize: resize,
      isBusy: function () { return Boolean(state.anim); },
      getState: function () { return state.phase; },
    };
  }

  function openVeil(root, engine) {
    if (prefersReducedMotion() || document.querySelector('.ml-tri-veil')) return;
    var paletteName = root.getAttribute('data-palette') || 'prism';
    var seed = (Number(root.getAttribute('data-seed')) || 1) + 101 + (seq += 1);
    var veil = document.createElement('div');
    veil.className = 'ml-tri-veil';
    veil.setAttribute('aria-hidden', 'true');
    veil.innerHTML = '<div class="ml-tri-veil__backdrop"></div><canvas class="ml-tri-veil__canvas"></canvas>';
    document.body.appendChild(veil);
    document.documentElement.classList.add('ml-tri-lock');
    var canvas = veil.querySelector('.ml-tri-veil__canvas');
    var backdrop = veil.querySelector('.ml-tri-veil__backdrop');
    var finish = function () {
      document.documentElement.classList.remove('ml-tri-lock');
      if (veil.parentNode) veil.parentNode.removeChild(veil);
    };
    var veilEngine = makeEngine({
      canvas: canvas,
      backdrop: backdrop,
      palette: paletteName,
      seed: seed,
      targetTriangles: Math.min(160, Math.max(100, Math.round((window.innerWidth * window.innerHeight) / 9000))),
      assembleMs: 560,
      holdMs: 180,
      openMs: 900,
      onDone: finish,
    });
    veilEngine.resize(true);
    if (!veilEngine.getState || window.innerWidth < 10) {
      finish();
      return;
    }
    // 先把整屏拼好 → 短暂停留 → 抽开。整屏遮罩自身没有内容，抽开后露出画廊。
    var buildMosaic = function () {
      veilEngine.resize(true);
      veilEngine.play();
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildMosaic, buildMosaic);
    else buildMosaic();
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-trishard]');
    for (var i = 0; i < roots.length; i += 1) {
      var root = roots[i];
      if (ENGINES.has(root)) continue;
      var canvas = root.querySelector('.ml-tri__canvas');
      var backdrop = root.querySelector('.ml-tri__backdrop');
      if (!canvas || !canvas.getContext) continue;
      var engine = makeEngine({
        stage: root,
        canvas: canvas,
        backdrop: backdrop,
        palette: root.getAttribute('data-palette') || 'prism',
        seed: Number(root.getAttribute('data-seed')) || 11,
        targetTriangles: 116,
      });
      ENGINES.set(root, engine);
      engine.resize(true);
      engine.showMosaic();
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    var replay = target.closest('[data-trishard-replay]');
    var full = target.closest('[data-trishard-full]');
    if (replay || full) {
      var root = target.closest('[data-ml-trishard]');
      var engine = root ? ENGINES.get(root) : null;
      if (!engine) return;
      event.preventDefault();
      if (replay) engine.replay();
      else openVeil(root, engine);
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
