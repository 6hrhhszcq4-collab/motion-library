/* Fluent 开关 · ToggleSwitch（fluent-toggle-switch）
 * 原生经典脚本，IIFE 包裹，无第三方依赖。
 */
(function () {
  'use strict';

  if (window.FluentSwitch && window.FluentSwitch.__bound) {
    window.FluentSwitch.init();
    return;
  }

  function closest(node, selector) {
    if (!node || node.nodeType !== 1) return null;
    return typeof node.closest === 'function' ? node.closest(selector) : null;
  }

  function sync(root) {
    var control = root.querySelector('[data-ftsw-control]');
    if (!control) return;
    var on = control.getAttribute('aria-checked') === 'true';
    var state = root.querySelector('[data-ftsw-state]');
    if (state) state.textContent = on ? '已开启' : '已关闭';
  }

  function init(root) {
    if (!root || root.__ftswReady) return;
    root.__ftswReady = true;
    // 以 aria-checked 为唯一状态源，修正可能不一致的初始文案。
    sync(root);
  }

  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-ftsw]')).forEach(init);
  }

  document.addEventListener('click', function (event) {
    var control = closest(event.target, '[data-ftsw-control]');
    if (!control) return;
    var root = closest(control, '[data-ftsw]');
    if (!root || !root.contains(control)) return;
    var next = control.getAttribute('aria-checked') !== 'true';
    control.setAttribute('aria-checked', next ? 'true' : 'false');
    sync(root);
  });

  window.FluentSwitch = { __bound: true, init: initAll };

  initAll();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  }
})();
