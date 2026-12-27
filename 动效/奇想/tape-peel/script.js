/* 奇想 · 胶带撕开 (tape-peel)
 * 一张贴着胶带的便笺盖住下面的内容。拖住右下角的圆扣往回拉，
 * 纸角会被掀起（clip-path + 折回来的三角形），松手后超过一半就整张撕走。
 */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function prefersReduced() { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  function initTape(root) {
    if (root.__mlTape) return;
    root.__mlTape = true;
    var stage = root.querySelector('.ml-tape__stage');
    var sheet = root.querySelector('.ml-tape__sheet');
    var fold = root.querySelector('.ml-tape__fold');
    var under = root.querySelector('.ml-tape__under');
    var handle = root.querySelector('.ml-tape__handle');
    var toggle = root.querySelector('[data-ml-tape-toggle]');
    if (!stage || !sheet || !fold || !toggle) return;

    var W = 0, H = 0, progress = 0;
    var raf = 0;
    var drag = null;

    function measure() {
      var rect = stage.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return;
      W = rect.width;
      H = rect.height;
      apply(progress);
    }

    function apply(value) {
      progress = clamp(value, 0, 1);
      var p = progress * (W + H + 8);
      sheet.style.clipPath = 'polygon(0 0, 100% 0, 100% calc(100% - ' + p.toFixed(2) + 'px), calc(100% - ' + p.toFixed(2) + 'px) 100%, 0 100%)';
      sheet.style.pointerEvents = progress >= 0.999 ? 'none' : '';
      sheet.style.opacity = String(progress > 0.82 ? Math.max(0, 1 - (progress - 0.82) / 0.18) : 1);
      fold.style.width = p.toFixed(2) + 'px';
      fold.style.height = p.toFixed(2) + 'px';
      var foldFade = clamp(p / 26, 0, 1) * clamp((1 - progress) / 0.26, 0, 1);
      fold.style.opacity = String(foldFade);
      if (handle) {
        handle.style.opacity = String(clamp(1 - progress * 2.2, 0, 1));
        handle.style.pointerEvents = progress > 0.36 ? 'none' : 'auto';
      }
      if (toggle) toggle.textContent = progress >= 0.999 ? '贴回去' : '撕开看看';
      root.setAttribute('data-ml-tape-state', progress >= 0.999 ? 'peeled' : progress > 0.001 ? 'peeling' : 'sealed');
      if (under) under.style.pointerEvents = progress >= 0.999 ? 'auto' : 'none';
    }

    function stopAnim() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }

    function animateTo(target, duration) {
      stopAnim();
      if (prefersReduced()) {
        apply(target);
        return;
      }
      var from = progress;
      var start = performance.now();
      var ms = duration || Math.min(680, 240 + Math.abs(target - from) * 430);
      function tick(now) {
        var t = clamp((now - start) / ms, 0, 1);
        var e = target < from ? easeOutCubic(t) : easeInOutCubic(t);
        apply(from + (target - from) * e);
        if (t < 1) raf = window.requestAnimationFrame(tick);
        else raf = 0;
      }
      raf = window.requestAnimationFrame(tick);
    }

    function open() { animateTo(1, prefersReduced() ? 0 : 560); }
    function close() { animateTo(0, prefersReduced() ? 0 : 420); }

    if (handle) {
      handle.addEventListener('pointerdown', function (event) {
        if (prefersReduced()) {
          open();
          return;
        }
        event.preventDefault();
        stopAnim();
        drag = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          base: progress,
        };
        try { handle.setPointerCapture(event.pointerId); } catch (error) { /* 旧浏览器忽略 */ }
        root.setAttribute('data-ml-tape-dragging', 'true');
      });
      handle.addEventListener('pointermove', function (event) {
        if (!drag || event.pointerId !== drag.id) return;
        var denom = Math.max(120, H * 1.12);
        var delta = (drag.startX - event.clientX + drag.startY - event.clientY) / denom;
        apply(drag.base + delta);
      });
      var endDrag = function (event) {
        if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.id)) return;
        drag = null;
        root.removeAttribute('data-ml-tape-dragging');
        if (progress >= 0.42) animateTo(1);
        else animateTo(0);
      };
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
      handle.addEventListener('lostpointercapture', function () {
        if (drag) endDrag({});
      });
    }

    toggle.addEventListener('click', function () {
      if (progress >= 0.999) close();
      else open();
    });

    window.addEventListener('resize', function () {
      if (drag) return;
      measure();
    });
    measure();
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-tape]');
    for (var i = 0; i < roots.length; i += 1) initTape(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
