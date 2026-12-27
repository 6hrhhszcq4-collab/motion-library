/* 奇想 · 三角徽记 (tri-emblem)
 * 一堆小三角形飞回来，拼成一个会呼吸的大三角徽记，停一会儿又散开。
 * 纯 Canvas 2D；只在视口内运行。
 */
(function () {
  'use strict';
  if (!window.HTMLCanvasElement) return;

  var CYCLE = 3000;
  var N = 6;
  var instances = [];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function easeOutBack(t) {
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function create(root) {
    var canvas = root.querySelector('.ml-emblem__canvas');
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    var colors = ['#5c6bff', '#ff8a69', '#ffd27a'];
    var state = { w: 0, h: 0, dpr: 1, tris: [], inView: false, raf: 0, t0: 0, reduced: prefersReducedMotion(), staticPhase: 0.5 };

    function readColors() {
      var cs = getComputedStyle(root);
      colors = [
        cs.getPropertyValue('--ml-emblem-c1').trim() || '#5c6bff',
        cs.getPropertyValue('--ml-emblem-c2').trim() || '#ff8a69',
        cs.getPropertyValue('--ml-emblem-c3').trim() || '#ffd27a',
      ];
    }

    function geometry() {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return false;
      state.w = rect.width;
      state.h = rect.height;
      state.dpr = Math.min(2, window.devicePixelRatio || 1);
      var pw = Math.round(rect.width * state.dpr);
      var ph = Math.round(rect.height * state.dpr);
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      return true;
    }

    function build() {
      var w = state.w;
      var h = state.h;
      var size = Math.min(w, h) * 0.72;
      var triangleHeight = size * Math.sqrt(3) / 2;
      var cx = w / 2;
      var top = (h - triangleHeight) / 2;
      var pts = [];
      var r, c;
      for (r = 0; r <= N; r += 1) {
        for (c = 0; c <= r; c += 1) {
          pts.push({
            x: cx + (c - r / 2) * (size / N),
            y: top + (r / N) * triangleHeight,
          });
        }
      }
      function point(rr, cc) { return pts[rr * (rr + 1) / 2 + cc]; }
      var tris = [];
      var rng = (function (seed) {
        var a = seed >>> 0;
        return function () {
          a |= 0; a = (a + 0x6d2b79f5) | 0;
          var t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      })(73);

      function add(p0, p1, p2, row) {
        var gx = (p0.x + p1.x + p2.x) / 3;
        var gy = (p0.y + p1.y + p2.y) / 3;
        var angle = rng() * Math.PI * 2;
        var radius = Math.max(w, h) * (0.45 + rng() * 0.45);
        var band = row < 2 ? 2 : row < 4 ? 0 : 1;
        tris.push({
          v: [{ x: p0.x - gx, y: p0.y - gy }, { x: p1.x - gx, y: p1.y - gy }, { x: p2.x - gx, y: p2.y - gy }],
          gx: gx, gy: gy,
          color: colors[band],
          scatterX: Math.cos(angle) * radius,
          scatterY: Math.sin(angle) * radius,
          rot: (rng() * 2 - 1) * 2.0,
          delay: (row / N) * 0.085 + rng() * 0.045,
          phase: (row / N) * 4.2 + gx / Math.max(1, w) * 2.2,
        });
      }

      for (r = 0; r < N; r += 1) {
        for (c = 0; c <= r; c += 1) {
          add(point(r, c), point(r + 1, c), point(r + 1, c + 1), r);
        }
        for (c = 0; c < r; c += 1) {
          add(point(r, c), point(r, c + 1), point(r + 1, c + 1), r);
        }
      }
      state.tris = tris;
    }

    function draw(phase) {
      var w = state.w;
      var h = state.h;
      var ctx2 = ctx;
      ctx2.save();
      ctx2.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx2.clearRect(0, 0, w, h);
      ctx2.translate(w / 2, h / 2);
      var holdSway = 0;
      var holdScale = 1;
      if (phase >= 0.36 && phase < 0.69) {
        var hp = (phase - 0.36) / 0.33;
        holdSway = Math.sin(hp * Math.PI * 2) * 0.055;
        holdScale = 1 + Math.sin(hp * Math.PI) * 0.025;
      }
      ctx2.rotate(holdSway);
      ctx2.scale(holdScale, holdScale);
      ctx2.translate(-w / 2, -h / 2);
      for (var i = 0; i < state.tris.length; i += 1) {
        var t = state.tris[i];
        var dx = 0, dy = 0, rot = 0, sc = 0.88, alpha = 1, pulse = 1;
        if (phase < 0.36) {
          var local = clamp((phase - t.delay) / 0.24, 0, 1);
          var k = easeOutBack(local);
          dx = t.scatterX * (1 - k);
          dy = t.scatterY * (1 - k);
          rot = t.rot * (1 - k);
          sc = 0.88 * (0.55 + 0.45 * k);
          alpha = local > 0 ? 1 : 0;
        } else if (phase < 0.69) {
          var hp2 = (phase - 0.36) / 0.33;
          pulse = 1 + Math.max(0, Math.sin(hp2 * Math.PI * 4 - t.phase)) * 0.09;
        } else if (phase < 0.95) {
          var leave = (phase - 0.69) / 0.26;
          var kl = easeInCubic(clamp(leave - t.delay * 0.3, 0, 1));
          dx = t.scatterX * kl;
          dy = t.scatterY * kl;
          rot = t.rot * kl;
          sc = 0.88 * (1 + 0.1 * kl);
          alpha = 1 - kl * kl;
        } else {
          alpha = 0;
        }
        if (alpha <= 0) continue;
        ctx2.save();
        ctx2.globalAlpha = alpha;
        ctx2.translate(t.gx + dx, t.gy + dy);
        ctx2.rotate(rot);
        ctx2.scale(sc * pulse, sc * pulse);
        ctx2.beginPath();
        ctx2.moveTo(t.v[0].x, t.v[0].y);
        ctx2.lineTo(t.v[1].x, t.v[1].y);
        ctx2.lineTo(t.v[2].x, t.v[2].y);
        ctx2.closePath();
        ctx2.fillStyle = t.color;
        ctx2.fill();
        ctx2.restore();
      }
      ctx2.restore();
    }

    function easeInCubic(t) { return t * t * t; }

    function start() {
      if (state.inView || state.reduced) return;
      state.inView = true;
      state.t0 = performance.now();
      root.setAttribute('data-ml-triemblem-state', 'running');
      state.raf = window.requestAnimationFrame(loop);
    }

    function stop() {
      state.inView = false;
      if (state.raf) window.cancelAnimationFrame(state.raf);
      state.raf = 0;
      root.setAttribute('data-ml-triemblem-state', state.reduced ? 'static' : 'paused');
    }

    function loop(now) {
      if (!state.inView) return;
      var phase = ((now - state.t0) % CYCLE) / CYCLE;
      draw(phase);
      state.raf = window.requestAnimationFrame(loop);
    }

    function refresh() {
      readColors();
      if (!geometry()) return;
      build();
      if (state.reduced) {
        stop();
        root.setAttribute('data-ml-triemblem-state', 'static');
        draw(state.staticPhase);
      } else if (state.inView) {
        state.t0 = performance.now();
      } else {
        draw(state.staticPhase);
      }
    }

    readColors();
    refresh();

    if ('IntersectionObserver' in window && !state.reduced) {
      var io = new IntersectionObserver(function (entries) {
        for (var j = 0; j < entries.length; j += 1) {
          if (entries[j].isIntersecting) start();
          else stop();
        }
      }, { threshold: 0.05 });
      io.observe(root);
    } else if (!state.reduced) {
      start();
    }

    window.addEventListener('resize', refresh);
    if (typeof MutationObserver === 'function') {
      var mo = new MutationObserver(function () {
        readColors();
        build();
        if (state.reduced || !state.inView) draw(state.staticPhase);
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    return { refresh: refresh };
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-triemblem]');
    for (var i = 0; i < roots.length; i += 1) {
      if (roots[i].__mlEmblem) continue;
      roots[i].__mlEmblem = true;
      var inst = create(roots[i]);
      if (inst) instances.push(inst);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
