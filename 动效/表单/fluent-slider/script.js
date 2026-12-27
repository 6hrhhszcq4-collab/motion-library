/* Fluent 滑块 · 界面缩放（fluent-slider）— 原生经典脚本，无第三方依赖。 */
(function () {
  'use strict';
  if (window.FluentSlider && window.FluentSlider.__bound) { window.FluentSlider.init(); return; }
  function closest(node, sel) { if (!node || node.nodeType !== 1) return null; return typeof node.closest === 'function' ? node.closest(sel) : null; }
  function sync(root) {
    var input = root.querySelector('[data-fsl-input]');
    var output = root.querySelector('[data-fsl-value]');
    if (!input) return;
    var min = Number(input.min) || 0;
    var max = Number(input.max) || 100;
    var value = Number(input.value);
    var pct = max === min ? 0 : (value - min) / (max - min) * 100;
    root.style.setProperty('--fsl-value', Math.max(0, Math.min(100, pct)).toFixed(2) + '%');
    if (output) output.textContent = input.value + '%';
  }
  function init(root) {
    if (!root || root.__fslReady) return;
    root.__fslReady = true;
    sync(root);
  }
  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-fsl]')).forEach(init);
  }
  document.addEventListener('input', function (event) {
    var root = closest(event.target, '[data-fsl]');
    if (root) sync(root);
  });
  window.FluentSlider = { __bound: true, init: initAll };
  initAll();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initAll(); });
})();
