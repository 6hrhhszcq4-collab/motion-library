/* Windows 贴靠布局 · Snap Layouts（win-snap-layouts）— 原生经典脚本，无第三方依赖。 */
(function () {
  'use strict';
  if (window.FluentSnapLayouts && window.FluentSnapLayouts.__bound) { window.FluentSnapLayouts.init(); return; }
  function closest(node, sel) { if (!node || node.nodeType !== 1) return null; return typeof node.closest === 'function' ? node.closest(sel) : null; }
  function roots() { return Array.prototype.slice.call(document.querySelectorAll('[data-wsn]')); }
  function options(root) { return Array.prototype.slice.call(root.querySelectorAll('[data-wsn-option]')); }
  function setOpen(root, open) {
    root.setAttribute('data-wsn-open', open ? 'true' : 'false');
    var btn = root.querySelector('[data-wsn-toggle]');
    var menu = root.querySelector('[data-wsn-menu]');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (menu) menu.inert = !open;
  }
  function setLayout(root, layout) {
    if (layout !== 'tri' && layout !== 'main' && layout !== 'stack') return;
    root.setAttribute('data-layout', layout);
    options(root).forEach(function (opt) {
      opt.setAttribute('aria-checked', opt.getAttribute('data-wsn-option') === layout ? 'true' : 'false');
    });
  }
  function init(root) {
    if (!root || root.__wsnReady) return;
    root.__wsnReady = true;
    var layout = root.getAttribute('data-layout');
    if (layout !== 'tri' && layout !== 'main') layout = 'stack';
    setLayout(root, layout);
    setOpen(root, false);
  }
  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-wsn]')).forEach(init);
  }
  document.addEventListener('click', function (event) {
    var target = event.target;
    var root = closest(target, '[data-wsn]');
    if (root) {
      if (closest(target, '[data-wsn-toggle]')) {
        setOpen(root, root.getAttribute('data-wsn-open') !== 'true');
        return;
      }
      var opt = closest(target, '[data-wsn-option]');
      if (opt) {
        var btn = root.querySelector('[data-wsn-toggle]');
        setLayout(root, opt.getAttribute('data-wsn-option'));
        if (btn) btn.focus();
        setOpen(root, false);
        return;
      }
    }
    roots().forEach(function (item) { if (item !== root && item.getAttribute('data-wsn-open') === 'true') setOpen(item, false); });
  });
  document.addEventListener('keydown', function (event) {
    var root = closest(event.target, '[data-wsn]');
    if (!root) return;
    var open = root.getAttribute('data-wsn-open') === 'true';
    if (!open) return;
    if (event.key === 'Escape') {
      setOpen(root, false);
      var btn = root.querySelector('[data-wsn-toggle]');
      if (btn) btn.focus();
      event.preventDefault();
      return;
    }
    var opt = closest(event.target, '[data-wsn-option]');
    if (!opt) return;
    var opts = options(root);
    var i = opts.indexOf(opt);
    var next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % opts.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1 + opts.length) % opts.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = opts.length - 1;
    if (next === -1) return;
    event.preventDefault();
    opts[next].focus();
  });
  window.FluentSnapLayouts = { __bound: true, init: initAll };
  initAll();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initAll(); });
})();
