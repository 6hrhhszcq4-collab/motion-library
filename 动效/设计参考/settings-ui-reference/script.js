/* Fluent 设置面板 · 云母导航（fluent-settings-pane）
 * 原生经典脚本，IIFE 包裹，无第三方依赖。
 * 自动初始化页面内所有 [data-f2sp]；动态插入的实例可调用 window.Fluent2Settings.init()。
 */
(function () {
  'use strict';

  var ROOT_SELECTOR = '[data-f2sp]';
  var ENTER_CLASS = 'f2sp__panel--enter';
  var LEAVE_CLASS = 'f2sp__panel--leave';
  var INSTANT_CLASS = 'f2sp__thumb--instant';
  var reduceQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // 脚本被重复引入时只初始化一次，不重复绑定全局监听。
  if (window.Fluent2Settings && window.Fluent2Settings.__bound) {
    window.Fluent2Settings.init();
    return;
  }

  function toArray(list) {
    return Array.prototype.slice.call(list);
  }

  function closest(node, selector) {
    if (!node || node.nodeType !== 1) return null;
    return typeof node.closest === 'function' ? node.closest(selector) : null;
  }

  function allRoots() {
    return toArray(document.querySelectorAll(ROOT_SELECTOR));
  }

  function tabsOf(root) {
    return toArray(root.querySelectorAll('[role="tab"]'));
  }

  function activeTab(root) {
    return root.querySelector('[role="tab"][aria-selected="true"]');
  }

  function panelOf(root, tab) {
    if (!tab) return null;
    var id = tab.getAttribute('aria-controls');
    if (!id) return null;
    var panels = toArray(root.querySelectorAll('[role="tabpanel"]'));
    for (var i = 0; i < panels.length; i += 1) {
      if (panels[i].id === id) return panels[i];
    }
    return null;
  }

  function motionAllowed(root) {
    return root.getAttribute('data-f2sp-motion') !== 'off' && !(reduceQuery && reduceQuery.matches);
  }

  function tabBox(root, tab) {
    var nav = root.querySelector('.f2sp__nav');
    if (!nav || !tab) return '';
    var navRect = nav.getBoundingClientRect();
    var tabRect = tab.getBoundingClientRect();
    return [
      tabRect.left - navRect.left,
      tabRect.top - navRect.top,
      tabRect.width,
      tabRect.height
    ].map(function (value) { return value.toFixed(3); }).join(',');
  }

  function animationMs(element, fallback) {
    var raw = '';
    try {
      raw = window.getComputedStyle(element).animationDuration || '';
    } catch (error) {
      return fallback;
    }
    var first = raw.split(',')[0].trim();
    var value = parseFloat(first);
    if (!isFinite(value)) return fallback;
    return /ms\s*$/.test(first) ? value : value * 1000;
  }

  function clearTimers(root) {
    if (root.__f2spTimer) {
      window.clearTimeout(root.__f2spTimer);
      root.__f2spTimer = 0;
    }
    if (root.__f2spEnterTimer) {
      window.clearTimeout(root.__f2spEnterTimer);
      root.__f2spEnterTimer = 0;
    }
  }

  function cancelPending(root) {
    root.__f2spToken = (root.__f2spToken || 0) + 1;
    clearTimers(root);
  }

  /* 把指示条移到当前选中的 tab；animate=false 用于初始化与尺寸变化。 */
  function moveIndicator(root, animate) {
    var nav = root.querySelector('.f2sp__nav');
    var thumb = nav ? nav.querySelector('.f2sp__thumb') : null;
    var tab = activeTab(root);
    if (!nav || !thumb || !tab) return;
    var navRect = nav.getBoundingClientRect();
    var listRect = tab.getBoundingClientRect();
    if (!listRect.width || !listRect.height) return;
    var left = +(listRect.left - navRect.left).toFixed(3);
    var top = +(listRect.top - navRect.top).toFixed(3);
    var width = +listRect.width.toFixed(3);
    var height = +listRect.height.toFixed(3);
    root.__f2spBox = [left, top, width, height].map(function (value) { return value.toFixed(3); }).join(',');

    if (animate) {
      if (thumb.classList.contains(INSTANT_CLASS)) {
        thumb.classList.remove(INSTANT_CLASS);
        void thumb.offsetWidth;
      }
    } else {
      thumb.classList.add(INSTANT_CLASS);
    }

    thumb.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
    thumb.style.width = width + 'px';
    thumb.style.height = height + 'px';

    if (!animate) {
      // 强制刷新一次样式，再从下一帧恢复过渡。
      void thumb.offsetWidth;
      if (thumb.__f2spRestore) window.cancelAnimationFrame(thumb.__f2spRestore);
      thumb.__f2spRestore = window.requestAnimationFrame(function () {
        thumb.__f2spRestore = 0;
        thumb.classList.remove(INSTANT_CLASS);
      });
    }
  }

  /* 立刻把内容区对齐到 aria-selected（关闭动画或系统减弱动效时使用）。 */
  function settle(root) {
    cancelPending(root);
    var target = panelOf(root, activeTab(root));
    toArray(root.querySelectorAll('[role="tabpanel"]')).forEach(function (panel) {
      panel.hidden = panel !== target;
      panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
    });
  }

  /* 切换分区：指示条滑移；旧页快退 100ms，新页缓入 250ms。 */
  function selectTab(root, tab, options) {
    options = options || {};
    var tabs = tabsOf(root);
    if (tabs.indexOf(tab) === -1) return;
    var previous = activeTab(root);
    if (previous === tab) return;
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      item.tabIndex = selected ? 0 : -1;
    });
    if (options.focus !== false) tab.focus();
    moveIndicator(root, true);

    var target = panelOf(root, tab);
    var panels = toArray(root.querySelectorAll('[role="tabpanel"]'));
    if (!target) return;
    var visible = panels.filter(function (panel) { return !panel.hidden; });
    var old = visible.length ? visible[0] : null;

    cancelPending(root);
    if (!motionAllowed(root) || !old || old === target) {
      panels.forEach(function (panel) {
        panel.hidden = panel !== target;
        panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      });
      return;
    }

    var token = root.__f2spToken;
    panels.forEach(function (panel) {
      if (panel !== old && panel !== target) {
        panel.hidden = true;
        panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      }
    });

    old.classList.remove(ENTER_CLASS, LEAVE_CLASS);
    void old.offsetWidth; // 连点同一个旧页时也重新开始退出动画
    old.classList.add(LEAVE_CLASS);

    var leaveMs = Math.max(0, Math.min(2000, animationMs(old, 100)));
    root.__f2spTimer = window.setTimeout(function () {
      root.__f2spTimer = 0;
      if (root.__f2spToken !== token) return;
      old.hidden = true;
      old.classList.remove(LEAVE_CLASS);

      target.hidden = false;
      target.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      void target.offsetWidth; // 重新触发进入动画
      target.classList.add(ENTER_CLASS);

      var enterMs = Math.max(0, Math.min(2000, animationMs(target, 250)));
      root.__f2spEnterTimer = window.setTimeout(function () {
        root.__f2spEnterTimer = 0;
        if (root.__f2spToken !== token) return;
        target.classList.remove(ENTER_CLASS);
      }, enterMs + 30);
    }, leaveMs);
  }

  function updateStatus(root) {
    var status = root.querySelector('[data-f2sp-status]');
    if (!status) return;
    var appOn = root.getAttribute('data-f2sp-motion') !== 'off';
    if (!appOn) {
      status.textContent = '动画效果已关闭，切换将立即完成';
    } else if (reduceQuery && reduceQuery.matches) {
      status.textContent = '系统已启用减少动态效果，切换将立即完成';
    } else {
      status.textContent = '动画效果已开启';
    }
  }

  /* 从根元素的 data 属性同步两个开关的初始状态。 */
  function syncToggles(root) {
    toArray(root.querySelectorAll('[data-f2sp-toggle]')).forEach(function (control) {
      var kind = control.getAttribute('data-f2sp-toggle');
      if (kind === 'motion') {
        control.setAttribute('aria-checked', root.getAttribute('data-f2sp-motion') === 'off' ? 'false' : 'true');
      } else if (kind === 'translucency') {
        control.setAttribute('aria-checked', root.getAttribute('data-f2sp-translucency') === 'off' ? 'false' : 'true');
      }
    });
  }

  function setToggle(root, control) {
    var kind = control.getAttribute('data-f2sp-toggle');
    var next = control.getAttribute('aria-checked') !== 'true';
    control.setAttribute('aria-checked', next ? 'true' : 'false');
    if (kind === 'translucency') {
      root.setAttribute('data-f2sp-translucency', next ? 'on' : 'off');
    } else if (kind === 'motion') {
      root.setAttribute('data-f2sp-motion', next ? 'on' : 'off');
      if (!next) settle(root);
      // 从关闭切回开启时，若还有残留类名也一并清掉。
      if (next) {
        var active = panelOf(root, activeTab(root));
        toArray(root.querySelectorAll('[role="tabpanel"]')).forEach(function (panel) {
          panel.hidden = panel !== active;
          panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
        });
      }
      updateStatus(root);
    }
  }

  function selectAccent(root, swatch, focus) {
    var swatches = toArray(root.querySelectorAll('[data-f2sp-swatch]'));
    if (swatches.indexOf(swatch) === -1) return;
    swatches.forEach(function (item) {
      var selected = item === swatch;
      item.setAttribute('aria-checked', selected ? 'true' : 'false');
      item.tabIndex = selected ? 0 : -1;
    });
    var color = swatch.getAttribute('data-f2sp-swatch');
    if (color) root.style.setProperty('--f2-accent', color);
    if (focus) swatch.focus();
  }

  function init(root) {
    if (!root || root.__f2spReady) return;
    root.__f2spReady = true;

    syncToggles(root);
    updateStatus(root);

    // 可见面板以 aria-selected 为准，修正手写标记可能留下的不一致。
    var target = panelOf(root, activeTab(root));
    if (target) {
      toArray(root.querySelectorAll('[role="tabpanel"]')).forEach(function (panel) {
        panel.hidden = panel !== target;
        panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      });
    }
    moveIndicator(root, false);

    if (typeof window.ResizeObserver === 'function') {
      var observer = new ResizeObserver(function () {
        if (root.__f2spMeasure) return;
        root.__f2spMeasure = window.requestAnimationFrame(function () {
          root.__f2spMeasure = 0;
          var tab = activeTab(root);
          // 只有当前 tab 的几何位置/尺寸真的变了才重排，避免内容高度变化打断滑移。
          if (tab && tabBox(root, tab) !== root.__f2spBox) moveIndicator(root, false);
        });
      });
      observer.observe(root);
      root.__f2spResizeObserver = observer;
    }
  }

  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    toArray(host.querySelectorAll(ROOT_SELECTOR)).forEach(init);
  }

  function refreshAfterFonts() {
    allRoots().forEach(function (root) {
      var tab = activeTab(root);
      if (tab && tabBox(root, tab) !== root.__f2spBox) moveIndicator(root, false);
    });
  }

  /* ------------------------------ 事件委托 ------------------------------ */

  document.addEventListener('click', function (event) {
    var target = event.target;
    var root = closest(target, ROOT_SELECTOR);
    if (!root) return;

    var tab = closest(target, '[role="tab"]');
    if (tab && root.contains(tab)) {
      selectTab(root, tab);
      return;
    }

    var toggle = closest(target, '[data-f2sp-toggle]');
    if (toggle && root.contains(toggle)) {
      setToggle(root, toggle);
      return;
    }

    var swatch = closest(target, '[data-f2sp-swatch]');
    if (swatch && root.contains(swatch)) selectAccent(root, swatch, false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var target = event.target;
    var root = closest(target, ROOT_SELECTOR);
    if (!root) return;
    var key = event.key;

    var tab = closest(target, '[role="tab"]');
    if (tab && root.contains(tab)) {
      var tabs = tabsOf(root);
      var index = tabs.indexOf(tab);
      if (index === -1) return;
      var nextTab = -1;
      if (key === 'ArrowDown' || key === 'ArrowRight') nextTab = (index + 1) % tabs.length;
      else if (key === 'ArrowUp' || key === 'ArrowLeft') nextTab = (index - 1 + tabs.length) % tabs.length;
      else if (key === 'Home') nextTab = 0;
      else if (key === 'End') nextTab = tabs.length - 1;
      if (nextTab !== -1) {
        event.preventDefault();
        selectTab(root, tabs[nextTab], { focus: true });
      }
      return;
    }

    var swatch = closest(target, '[data-f2sp-swatch]');
    if (swatch && root.contains(swatch)) {
      var swatches = toArray(root.querySelectorAll('[data-f2sp-swatch]'));
      var current = swatches.indexOf(swatch);
      if (current === -1) return;
      var nextSwatch = -1;
      if (key === 'ArrowRight' || key === 'ArrowDown') nextSwatch = (current + 1) % swatches.length;
      else if (key === 'ArrowLeft' || key === 'ArrowUp') nextSwatch = (current - 1 + swatches.length) % swatches.length;
      else if (key === 'Home') nextSwatch = 0;
      else if (key === 'End') nextSwatch = swatches.length - 1;
      if (nextSwatch !== -1) {
        event.preventDefault();
        selectAccent(root, swatches[nextSwatch], true);
      }
    }
  });

  function handleReduceChange() {
    allRoots().forEach(function (root) {
      updateStatus(root);
      if (reduceQuery.matches) settle(root);
    });
  }

  if (reduceQuery) {
    if (typeof reduceQuery.addEventListener === 'function') reduceQuery.addEventListener('change', handleReduceChange);
    else if (typeof reduceQuery.addListener === 'function') reduceQuery.addListener(handleReduceChange);
  }

  window.Fluent2Settings = { __bound: true, init: initAll };

  initAll();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); refreshAfterFonts(); });
  }
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(refreshAfterFonts);
  }
  window.addEventListener('load', refreshAfterFonts);
})();
