/* Fluent 文本框 · 浮动标签（fluent-textbox）— 原生经典脚本，无第三方依赖。 */
(function () {
  'use strict';
  if (window.FluentTextbox && window.FluentTextbox.__bound) { window.FluentTextbox.init(); return; }
  function closest(node, sel) { if (!node || node.nodeType !== 1) return null; return typeof node.closest === 'function' ? node.closest(sel) : null; }
  function sync(root) {
    var input = root.querySelector('[data-ftb-input]');
    var clear = root.querySelector('[data-ftb-clear]');
    if (!input) return;
    var filled = input.value.length > 0;
    root.setAttribute('data-filled', filled ? 'true' : 'false');
    if (clear) clear.tabIndex = filled ? 0 : -1;
  }
  function init(root) {
    if (!root || root.__ftbReady) return;
    root.__ftbReady = true;
    sync(root);
  }
  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-ftb]')).forEach(init);
  }
  document.addEventListener('input', function (event) {
    var root = closest(event.target, '[data-ftb]');
    if (root) sync(root);
  });
  document.addEventListener('click', function (event) {
    var clear = closest(event.target, '[data-ftb-clear]');
    if (!clear) return;
    var root = closest(clear, '[data-ftb]');
    if (!root) return;
    var input = root.querySelector('[data-ftb-input]');
    if (!input) return;
    input.value = '';
    sync(root);
    input.focus();
  });
  window.FluentTextbox = { __bound: true, init: initAll };
  initAll();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initAll(); });
})();
