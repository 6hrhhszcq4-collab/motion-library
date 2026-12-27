/* Fluent 展开详情 · Expander（fluent-expander）
 * 原生经典脚本，IIFE 包裹，无第三方依赖。
 */
(function () {
  'use strict';

  if (window.FluentExpander && window.FluentExpander.__bound) {
    window.FluentExpander.init();
    return;
  }

  function closest(node, selector) {
    if (!node || node.nodeType !== 1) return null;
    return typeof node.closest === 'function' ? node.closest(selector) : null;
  }

  function setOpen(root, open) {
    var trigger = root.querySelector('[data-fexp-trigger]');
    var region = root.querySelector('[data-fexp-region]');
    if (!trigger || !region) return;
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    root.setAttribute('data-open', open ? 'true' : 'false');
    region.inert = !open;
    if (open) region.removeAttribute('aria-hidden');
    else region.setAttribute('aria-hidden', 'true');
  }

  function init(root) {
    if (!root || root.__fexpReady) return;
    root.__fexpReady = true;
    var trigger = root.querySelector('[data-fexp-trigger]');
    // aria-expanded 是状态源；据此同步 data-open、inert 与 aria-hidden。
    setOpen(root, Boolean(trigger && trigger.getAttribute('aria-expanded') === 'true'));
  }

  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-fexp]')).forEach(init);
  }

  document.addEventListener('click', function (event) {
    var trigger = closest(event.target, '[data-fexp-trigger]');
    if (!trigger) return;
    var root = closest(trigger, '[data-fexp]');
    if (!root || !root.contains(trigger)) return;
    var open = trigger.getAttribute('aria-expanded') === 'true';
    setOpen(root, !open);
  });

  window.FluentExpander = { __bound: true, init: initAll };

  initAll();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  }
})();
