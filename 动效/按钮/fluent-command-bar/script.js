/* Fluent 命令栏 · 溢出展开（fluent-command-bar）— 原生经典脚本，无第三方依赖。 */
(function () {
  'use strict';
  if (window.FluentCommandBar && window.FluentCommandBar.__bound) { window.FluentCommandBar.init(); return; }
  function closest(node, sel) { if (!node || node.nodeType !== 1) return null; return typeof node.closest === 'function' ? node.closest(sel) : null; }
  function roots() { return Array.prototype.slice.call(document.querySelectorAll('[data-fcb]')); }
  function setOpen(root, open) {
    root.setAttribute('data-open', open ? 'true' : 'false');
    var btn = root.querySelector('[data-fcb-toggle]');
    var actions = root.querySelector('[data-fcb-actions]');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (actions) actions.inert = !open;
  }
  function init(root) {
    if (!root || root.__fcbReady) return;
    root.__fcbReady = true;
    setOpen(root, root.getAttribute('data-open') === 'true');
  }
  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-fcb]')).forEach(init);
  }
  document.addEventListener('click', function (event) {
    var target = event.target;
    var root = closest(target, '[data-fcb]');
    if (root) {
      if (closest(target, '[data-fcb-toggle]')) {
        setOpen(root, root.getAttribute('data-open') !== 'true');
        return;
      }
      if (closest(target, '[data-fcb-item]')) {
        setOpen(root, false);
        var btn = root.querySelector('[data-fcb-toggle]');
        if (btn) btn.focus();
        return;
      }
    }
    roots().forEach(function (item) { if (item !== root && item.getAttribute('data-open') === 'true') setOpen(item, false); });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var root = closest(event.target, '[data-fcb]');
    if (!root) root = roots().filter(function (r) { return r.getAttribute('data-open') === 'true'; })[0];
    if (!root || root.getAttribute('data-open') !== 'true') return;
    setOpen(root, false);
    var btn = root.querySelector('[data-fcb-toggle]');
    if (btn) btn.focus();
    event.preventDefault();
  });
  window.FluentCommandBar = { __bound: true, init: initAll };
  initAll();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initAll(); });
})();
