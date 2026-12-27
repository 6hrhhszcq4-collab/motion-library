/* Fluent 加载按钮 · 保存状态（fluent-loading-button）
 * 原生经典脚本，IIFE 包裹，无第三方依赖。
 * 加载与成功状态为本地定时模拟，不发送任何网络请求。
 */
(function () {
  'use strict';

  var LOADING_MS = 1200;
  var SUCCESS_MS = 1400;

  if (window.FluentLoadingButton && window.FluentLoadingButton.__bound) {
    window.FluentLoadingButton.init();
    return;
  }

  function closest(node, selector) {
    if (!node || node.nodeType !== 1) return null;
    return typeof node.closest === 'function' ? node.closest(selector) : null;
  }

  function parts(root) {
    return {
      button: root.querySelector('[data-flb-button]'),
      label: root.querySelector('[data-flb-label]'),
      status: root.querySelector('[data-flb-status]')
    };
  }

  function render(root, state) {
    var p = parts(root);
    if (!p.button || !p.label) return;
    root.setAttribute('data-flb-state', state);
    if (state === 'loading') {
      p.button.setAttribute('aria-busy', 'true');
      p.button.setAttribute('aria-disabled', 'true');
      p.label.textContent = '正在保存…';
    } else if (state === 'success') {
      p.button.setAttribute('aria-busy', 'false');
      p.button.setAttribute('aria-disabled', 'true');
      p.label.textContent = '已保存';
    } else {
      p.button.setAttribute('aria-busy', 'false');
      p.button.removeAttribute('aria-disabled');
      p.label.textContent = '保存更改';
    }
  }

  function clearTimer(root) {
    if (root.__flbTimer) {
      window.clearTimeout(root.__flbTimer);
      root.__flbTimer = 0;
    }
  }

  function start(root) {
    if (root.getAttribute('data-flb-state') !== 'idle') return;
    clearTimer(root);
    var p = parts(root);
    render(root, 'loading');
    if (p.status) p.status.textContent = '正在保存，请稍候。';
    root.__flbTimer = window.setTimeout(function () {
      if (!root.isConnected) { clearTimer(root); return; }
      render(root, 'success');
      if (p.status) p.status.textContent = '已保存。';
      root.__flbTimer = window.setTimeout(function () {
        root.__flbTimer = 0;
        if (!root.isConnected) return;
        render(root, 'idle');
        if (p.status) p.status.textContent = '';
      }, SUCCESS_MS);
    }, LOADING_MS);
  }

  function init(root) {
    if (!root || root.__flbReady) return;
    root.__flbReady = true;
    render(root, 'idle');
  }

  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    Array.prototype.slice.call(host.querySelectorAll('[data-flb]')).forEach(init);
  }

  document.addEventListener('click', function (event) {
    var button = closest(event.target, '[data-flb-button]');
    if (!button) return;
    var root = closest(button, '[data-flb]');
    if (root && root.contains(button)) start(root);
  });

  window.FluentLoadingButton = { __bound: true, init: initAll };

  initAll();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  }
})();
