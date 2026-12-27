/* Fluent 明暗切换 · 云母过渡（fluent-theme-switch）
 * 原创的 Fluent 2 风格主题切换；原生经典脚本，IIFE 包裹，无第三方依赖。
 */
(function () {
  'use strict';

  if (window.FluentThemeSwitch && window.FluentThemeSwitch.__bound) {
    window.FluentThemeSwitch.init();
    return;
  }

  function closest(node, selector) {
    if (!node || node.nodeType !== 1) return null;
    return typeof node.closest === 'function' ? node.closest(selector) : null;
  }

  function render(root) {
    var control = root.querySelector('[data-ftheme-switch]');
    if (!control) return;
    var dark = control.getAttribute('aria-checked') === 'true';
    root.setAttribute('data-mode', dark ? 'dark' : 'light');
    var badge = root.querySelector('[data-ftheme-badge]');
    if (badge) badge.textContent = dark ? '深色模式' : '浅色模式';
  }

  function init(root) {
    if (!root || root.__fthemeReady) return;
    root.__fthemeReady = true;
    // 以 aria-checked 为状态源，同步 data-mode 与预览角标。
    render(root);
  }

  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-ftheme]')).forEach(init);
  }

  document.addEventListener('click', function (event) {
    var control = closest(event.target, '[data-ftheme-switch]');
    if (!control) return;
    var root = closest(control, '[data-ftheme]');
    if (!root || !root.contains(control)) return;
    var next = control.getAttribute('aria-checked') !== 'true';
    control.setAttribute('aria-checked', next ? 'true' : 'false');
    render(root);
  });

  window.FluentThemeSwitch = { __bound: true, init: initAll };

  initAll();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  }
})();
