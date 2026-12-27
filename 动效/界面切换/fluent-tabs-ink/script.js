/* Fluent 标签页 · 滑动指示条（fluent-tabs-ink）
 * 原生经典脚本，IIFE 包裹，无第三方依赖。
 * 自动初始化页面内所有 [data-ftabs]；动态插入的实例可调用 window.FluentTabs.init()。
 */
(function () {
  'use strict';

  var ROOT_SELECTOR = '[data-ftabs]';
  var LIST_SELECTOR = '[data-ftabs-list]';
  var ENTER_CLASS = 'ftabs__panel--enter';
  var LEAVE_CLASS = 'ftabs__panel--leave';
  var INSTANT_CLASS = 'ftabs__ink--instant';
  var reduceQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // 同一脚本被重复引入时只初始化一次。
  if (window.FluentTabs && window.FluentTabs.__bound) {
    window.FluentTabs.init();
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
    var panels = toArray(root.querySelectorAll('.ftabs__panel'));
    for (var i = 0; i < panels.length; i += 1) {
      if (panels[i].id === id) return panels[i];
    }
    return null;
  }

  function motionAllowed(root) {
    return root.getAttribute('data-ftabs-motion') !== 'off' && !(reduceQuery && reduceQuery.matches);
  }

  /* 当前 tab 在 TabList 里的相对左缘与宽度（保留小数，三列等分时也完全对齐）。 */
  function tabBox(root, tab) {
    var list = root.querySelector(LIST_SELECTOR);
    if (!list || !tab) return '';
    var listRect = list.getBoundingClientRect();
    var tabRect = tab.getBoundingClientRect();
    return [(tabRect.left - listRect.left).toFixed(3), tabRect.width.toFixed(3)].join(',');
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
    if (root.__ftabsTimer) {
      window.clearTimeout(root.__ftabsTimer);
      root.__ftabsTimer = 0;
    }
    if (root.__ftabsEnterTimer) {
      window.clearTimeout(root.__ftabsEnterTimer);
      root.__ftabsEnterTimer = 0;
    }
  }

  function cancelPending(root) {
    root.__ftabsToken = (root.__ftabsToken || 0) + 1;
    clearTimers(root);
  }

  /* 把短墨条移到当前 tab 的正下方中央；animate=false 用于初始化和尺寸变化。 */
  function moveInk(root, animate) {
    var list = root.querySelector(LIST_SELECTOR);
    var ink = list ? list.querySelector('.ftabs__ink') : null;
    var tab = activeTab(root);
    if (!list || !ink || !tab) return;
    var listRect = list.getBoundingClientRect();
    var tabRect = tab.getBoundingClientRect();
    var inkWidth = ink.getBoundingClientRect().width;
    if (!tabRect.width || !inkWidth) return;

    root.__ftabsBox = tabBox(root, tab);
    var x = +(tabRect.left - listRect.left + (tabRect.width - inkWidth) / 2).toFixed(3);

    if (animate) {
      if (ink.classList.contains(INSTANT_CLASS)) {
        ink.classList.remove(INSTANT_CLASS);
        void ink.offsetWidth;
      }
    } else {
      ink.classList.add(INSTANT_CLASS);
    }

    ink.style.transform = 'translate3d(' + x + 'px,0,0)';

    if (!animate) {
      void ink.offsetWidth; // 让无过渡的位置先生效，再从下一帧恢复过渡
      if (ink.__ftabsRestore) window.cancelAnimationFrame(ink.__ftabsRestore);
      ink.__ftabsRestore = window.requestAnimationFrame(function () {
        ink.__ftabsRestore = 0;
        ink.classList.remove(INSTANT_CLASS);
      });
    }
  }

  /* 不带动画，立刻把内容区对齐到 aria-selected。 */
  function settle(root) {
    cancelPending(root);
    var target = panelOf(root, activeTab(root));
    toArray(root.querySelectorAll('.ftabs__panel')).forEach(function (panel) {
      panel.hidden = panel !== target;
      panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
    });
  }

  /* 切换标签：墨条滑移；旧面板快退 100ms，新面板缓入 250ms。 */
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
    moveInk(root, true);

    var target = panelOf(root, tab);
    var panels = toArray(root.querySelectorAll('.ftabs__panel'));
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

    var token = root.__ftabsToken;
    panels.forEach(function (panel) {
      if (panel !== old && panel !== target) {
        panel.hidden = true;
        panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      }
    });

    old.classList.remove(ENTER_CLASS, LEAVE_CLASS);
    void old.offsetWidth; // 连点时重新触发退出动画
    old.classList.add(LEAVE_CLASS);

    var leaveMs = Math.max(0, Math.min(2000, animationMs(old, 100)));
    root.__ftabsTimer = window.setTimeout(function () {
      root.__ftabsTimer = 0;
      if (root.__ftabsToken !== token) return;

      old.hidden = true;
      old.classList.remove(LEAVE_CLASS);
      target.hidden = false;
      target.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      void target.offsetWidth; // 重新触发进入动画
      target.classList.add(ENTER_CLASS);

      var enterMs = Math.max(0, Math.min(2000, animationMs(target, 250)));
      root.__ftabsEnterTimer = window.setTimeout(function () {
        root.__ftabsEnterTimer = 0;
        if (root.__ftabsToken !== token) return;
        target.classList.remove(ENTER_CLASS);
      }, enterMs + 30);
    }, leaveMs);
  }

  function init(root) {
    if (!root || root.__ftabsReady) return;
    root.__ftabsReady = true;

    // 可见面板以 aria-selected 为准，修正手写标记可能留下的不一致。
    var target = panelOf(root, activeTab(root));
    if (target) {
      toArray(root.querySelectorAll('.ftabs__panel')).forEach(function (panel) {
        panel.hidden = panel !== target;
        panel.classList.remove(ENTER_CLASS, LEAVE_CLASS);
      });
    }
    moveInk(root, false);

    if (typeof window.ResizeObserver === 'function') {
      var observer = new ResizeObserver(function () {
        if (root.__ftabsMeasure) return;
        root.__ftabsMeasure = window.requestAnimationFrame(function () {
          root.__ftabsMeasure = 0;
          var tab = activeTab(root);
          // 只有当前 tab 的横向几何变化才重排，避免面板高度变化打断滑移。
          if (tab && tabBox(root, tab) !== root.__ftabsBox) moveInk(root, false);
        });
      });
      observer.observe(root);
      root.__ftabsResizeObserver = observer;
    }
  }

  function initAll(scope) {
    var host = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    toArray(host.querySelectorAll(ROOT_SELECTOR)).forEach(init);
  }

  function refreshInk() {
    allRoots().forEach(function (root) {
      var tab = activeTab(root);
      if (tab && tabBox(root, tab) !== root.__ftabsBox) moveInk(root, false);
    });
  }

  /* ------------------------------ 事件委托 ------------------------------ */

  document.addEventListener('click', function (event) {
    var tab = closest(event.target, '[role="tab"]');
    if (!tab) return;
    var root = closest(tab, ROOT_SELECTOR);
    if (root && root.contains(tab)) selectTab(root, tab);
  });

  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var tab = closest(event.target, '[role="tab"]');
    if (!tab) return;
    var root = closest(tab, ROOT_SELECTOR);
    if (!root || !root.contains(tab)) return;
    var tabs = tabsOf(root);
    var index = tabs.indexOf(tab);
    if (index === -1) return;

    var key = event.key;
    var next = -1;
    if (key === 'ArrowRight' || key === 'ArrowDown') next = (index + 1) % tabs.length;
    else if (key === 'ArrowLeft' || key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = tabs.length - 1;
    if (next === -1) return;

    event.preventDefault();
    selectTab(root, tabs[next], { focus: true });
  });

  function handleReduceChange() {
    if (reduceQuery && reduceQuery.matches) {
      allRoots().forEach(settle);
    }
  }

  if (reduceQuery) {
    if (typeof reduceQuery.addEventListener === 'function') reduceQuery.addEventListener('change', handleReduceChange);
    else if (typeof reduceQuery.addListener === 'function') reduceQuery.addListener(handleReduceChange);
  }

  window.FluentTabs = { __bound: true, init: initAll };

  initAll();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); refreshInk(); });
  }
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(refreshInk);
  }
  window.addEventListener('load', refreshInk);
})();
