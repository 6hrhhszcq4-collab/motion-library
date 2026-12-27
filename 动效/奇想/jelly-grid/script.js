/* 奇想 · 果冻方格 (jelly-grid)
 * 一块 9×5 的软糖格子：指针靠近时被吸过去，离开后弹回；点击会弹出一圈波浪。
 * 不使用任何库；刷新时由脚本生成格子。
 */
(function () {
  'use strict';

  var reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return Boolean(reducedQuery && reducedQuery.matches); }

  function initJelly(root) {
    if (root.__mlJelly) return;
    root.__mlJelly = true;
    var grid = root.querySelector('.ml-jelly__grid');
    if (!grid) return;
    var cols = Math.max(3, Math.min(16, Number(root.getAttribute('data-cols')) || 9));
    var rows = Math.max(2, Math.min(10, Number(root.getAttribute('data-rows')) || 5));
    root.style.setProperty('--jelly-cols', String(cols));
    root.style.setProperty('--jelly-rows', String(rows));

    var cells = [];
    grid.innerHTML = '';
    for (var r = 0; r < rows; r += 1) {
      for (var c = 0; c < cols; c += 1) {
        var cell = document.createElement('span');
        cell.className = 'ml-jelly__cell';
        var tone = Math.floor(((c / Math.max(1, cols - 1)) * 0.62 + (r / Math.max(1, rows - 1)) * 0.38) * 3.999);
        cell.setAttribute('data-tone', String(Math.max(0, Math.min(3, tone))));
        cell.setAttribute('aria-hidden', 'true');
        grid.appendChild(cell);
        cells.push(cell);
      }
    }

    var raf = 0;
    var last = null;
    var waveTimer = 0;

    function reset() {
      for (var i = 0; i < cells.length; i += 1) cells[i].style.transform = '';
    }

    function applyPointer() {
      raf = 0;
      if (!last) return;
      var rect = root.getBoundingClientRect();
      var x = last.clientX - rect.left;
      var y = last.clientY - rect.top;
      var radius = rect.width / cols * 2.15;
      for (var i = 0; i < cells.length; i += 1) {
        var cell = cells[i];
        var cr = cell.getBoundingClientRect();
        var dx = x - (cr.left + cr.width / 2 - rect.left);
        var dy = y - (cr.top + cr.height / 2 - rect.top);
        var distance = Math.hypot(dx, dy);
        if (distance > radius * 1.65) {
          cell.style.transform = '';
          continue;
        }
        var falloff = Math.exp(-(distance * distance) / (radius * radius) * 1.15);
        var shift = falloff * 0.27;
        cell.style.transform =
          'translate(' + (dx * shift).toFixed(2) + 'px,' + (dy * shift).toFixed(2) + 'px) ' +
          'scale(' + (1 + falloff * 0.24).toFixed(3) + ') ' +
          'rotate(' + ((dx - dy) * falloff * 0.024).toFixed(2) + 'deg)';
      }
    }

    function onMove(event) {
      if (reduced()) return;
      last = event;
      if (!raf) raf = window.requestAnimationFrame(applyPointer);
    }

    function onLeave() {
      last = null;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      reset();
    }

    function onDown(event) {
      if (reduced()) return;
      var rect = root.getBoundingClientRect();
      var x = event.clientX - rect.left;
      var y = event.clientY - rect.top;
      grid.classList.remove('is-waving');
      void grid.offsetWidth;
      for (var i = 0; i < cells.length; i += 1) {
        var cr = cells[i].getBoundingClientRect();
        var dx = x - (cr.left + cr.width / 2 - rect.left);
        var dy = y - (cr.top + cr.height / 2 - rect.top);
        var d = Math.hypot(dx, dy);
        cells[i].style.setProperty('--jelly-delay', Math.round(d * 1.15) + 'ms');
        cells[i].style.setProperty('--jelly-rot', ((dx + dy) >= 0 ? 1 : -1) * (3 + Math.min(4, d * 0.02)) + 'deg');
      }
      grid.classList.add('is-waving');
      window.clearTimeout(waveTimer);
      waveTimer = window.setTimeout(function () {
        grid.classList.remove('is-waving');
      }, 1400);
    }

    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointercancel', onLeave);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('dragstart', function (event) { event.preventDefault(); });
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-jelly]');
    for (var i = 0; i < roots.length; i += 1) initJelly(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
