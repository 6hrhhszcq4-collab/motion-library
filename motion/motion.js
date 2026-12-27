/* ==========================================================================
   动效库 · 运行时(无依赖,经典脚本,可 file:// 直接打开)
   职责:涟漪、点赞、明暗主题圆形揭示、标签页切换、容器展开、播放器状态。
   纯 CSS 的加载动效不需要本文件。
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var hasViewTransition = typeof doc.startViewTransition === 'function';
  var FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';
  var THEME_KEY = 'ml-theme';

  function prefersReducedMotion() {
    return Boolean(reduceQuery && reduceQuery.matches);
  }

  function readCss(name, el) {
    return getComputedStyle(el || root).getPropertyValue(name).trim();
  }

  function tokenMs(name, fallback) {
    var value = parseFloat(readCss(name));
    return Number.isFinite(value) ? value : fallback;
  }

  function asElement(target) {
    return target instanceof Element ? target : null;
  }

  function setLabel(button, pressed) {
    var play = button.getAttribute('data-ml-label-play');
    var pause = button.getAttribute('data-ml-label-pause');
    if (play && pause) button.setAttribute('aria-label', pressed ? pause : play);
  }

  /* ------------------------------------------------------------------------
     1. 按钮涟漪
     ------------------------------------------------------------------------ */
  function spawnRipple(button, clientX, clientY) {
    if (prefersReducedMotion() || button.disabled) return;
    var rect = button.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var localX = clientX - rect.left;
    var localY = clientY - rect.top;
    var radius = Math.hypot(Math.max(localX, rect.width - localX), Math.max(localY, rect.height - localY));
    var size = Math.ceil(radius * 2);
    var ripple = doc.createElement('span');
    ripple.className = 'ml-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    ripple.style.left = localX + 'px';
    ripple.style.top = localY + 'px';
    button.appendChild(ripple);
    var remove = function () {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    };
    ripple.addEventListener('animationend', remove, { once: true });
    window.setTimeout(remove, 900);
  }

  doc.addEventListener('pointerdown', function (event) {
    var target = asElement(event.target);
    var button = target && target.closest('[data-ml-ripple]');
    if (!button || event.button !== 0) return;
    spawnRipple(button, event.clientX, event.clientY);
  });

  // 键盘触发（detail 为 0）时在按钮中心补一次涟漪。
  doc.addEventListener('click', function (event) {
    if (event.detail !== 0) return;
    var target = asElement(event.target);
    var button = target && target.closest('[data-ml-ripple]');
    if (!button) return;
    var rect = button.getBoundingClientRect();
    spawnRipple(button, rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  /* ------------------------------------------------------------------------
     2. 点赞
     ------------------------------------------------------------------------ */
  var likeTimers = new WeakMap();

  function toggleLike(button) {
    var next = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(next));

    var countEl = button.querySelector('[data-ml-like-count]');
    if (countEl && !button.dataset.mlBaseCount) {
      var initial = Number(countEl.textContent.replace(/[^\d.-]/g, ''));
      button.dataset.mlBaseCount = String(Number.isFinite(initial) ? initial : 0);
    }
    if (countEl && button.dataset.mlBaseCount) {
      countEl.textContent = String(Number(button.dataset.mlBaseCount) + (next ? 1 : 0));
    }

    if (prefersReducedMotion()) return;
    button.classList.remove('is-bursting');
    // 强制重排,让同一个按钮连续点击时动画能够重新开始。
    void button.offsetWidth;
    button.classList.add('is-bursting');
    window.clearTimeout(likeTimers.get(button));
    likeTimers.set(button, window.setTimeout(function () {
      button.classList.remove('is-bursting');
    }, 600));
  }

  doc.addEventListener('click', function (event) {
    var target = asElement(event.target);
    var button = target && target.closest('[data-ml-like]');
    if (button) toggleLike(button);
  });

  /* ------------------------------------------------------------------------
     3. 明暗主题
     ------------------------------------------------------------------------ */
  function storedTheme() {
    try {
      var value = window.localStorage.getItem(THEME_KEY);
      return value === 'dark' || value === 'light' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function persistTheme(theme) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      // 隐私模式或被禁用时,只切换当前页面,不持久化。
    }
  }

  function isDarkTheme() {
    return root.getAttribute('data-theme') === 'dark';
  }

  function syncThemeToggles() {
    var dark = isDarkTheme();
    var toggles = doc.querySelectorAll('[data-ml-theme-toggle]');
    for (var i = 0; i < toggles.length; i += 1) toggles[i].setAttribute('aria-pressed', String(dark));
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    syncThemeToggles();
  }

  function hasPersistentToggle() {
    return Boolean(doc.querySelector('[data-ml-theme-toggle][data-ml-theme-persist]'));
  }

  function toggleTheme(button, event) {
    var next = isDarkTheme() ? 'light' : 'dark';
    var persist = hasPersistentToggle();
    var commit = function () {
      applyTheme(next);
      if (persist) persistTheme(next);
    };

    if (prefersReducedMotion() || !hasViewTransition) {
      commit();
      return;
    }

    var rect = button.getBoundingClientRect();
    var x = Number.isFinite(event.clientX) && (event.clientX !== 0 || event.clientY !== 0)
      ? event.clientX
      : rect.left + rect.width / 2;
    var y = Number.isFinite(event.clientY) && (event.clientX !== 0 || event.clientY !== 0)
      ? event.clientY
      : rect.top + rect.height / 2;
    x = Math.max(0, Math.min(window.innerWidth, x));
    y = Math.max(0, Math.min(window.innerHeight, y));

    var transition;
    try {
      transition = doc.startViewTransition(commit);
    } catch (error) {
      commit();
      return;
    }

    transition.ready.then(function () {
      var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        {
          duration: 520,
          easing: readCss('--ml-ease-emphasized') || 'cubic-bezier(0.2, 0, 0, 1)',
          fill: 'both',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    }).catch(function () {});
    transition.finished.catch(function () {});
  }

  doc.addEventListener('click', function (event) {
    var target = asElement(event.target);
    var button = target && target.closest('[data-ml-theme-toggle]');
    if (button) toggleTheme(button, event);
  });

  function initTheme() {
    if (hasPersistentToggle()) {
      var stored = storedTheme();
      if (!root.hasAttribute('data-theme') && stored) applyTheme(stored);
      else syncThemeToggles();
      return;
    }
    syncThemeToggles();
  }

  /* ------------------------------------------------------------------------
     4. 标签页切换（fade through / shared axis）
     ------------------------------------------------------------------------ */
  var enhancedTabs = new WeakSet();

  function finishPanels(panels, activeIndex) {
    for (var i = 0; i < panels.length; i += 1) {
      panels[i].hidden = i !== activeIndex;
      panels[i].style.opacity = '';
      panels[i].style.transform = '';
      panels[i].style.zIndex = '';
    }
  }

  function setupTabs(tabsRoot) {
    var tablist = tabsRoot.querySelector('[role="tablist"]');
    var tabs = Array.prototype.slice.call(tabsRoot.querySelectorAll('[role="tab"]'))
      .filter(function (tab) { return tab.closest('[data-ml-tabs]') === tabsRoot; });
    var panels = tabs.map(function (tab) {
      return doc.getElementById(tab.getAttribute('aria-controls') || '');
    });

    if (!tablist || !tabs.length || panels.some(function (panel) { return !panel; })) return;

    var mode = tabsRoot.getAttribute('data-ml-transition') === 'shared-axis-x' ? 'shared-axis-x' : 'fade-through';
    var current = 0;
    for (var i = 0; i < tabs.length; i += 1) {
      if (tabs[i].getAttribute('aria-selected') === 'true') current = i;
    }
    var generation = 0;
    var animations = [];

    function cancelAnimations() {
      for (var j = 0; j < animations.length; j += 1) {
        try { animations[j].cancel(); } catch (error) { /* 已结束的动画无需处理 */ }
      }
      animations = [];
    }

    function setSelected(index, focus) {
      for (var j = 0; j < tabs.length; j += 1) {
        var selected = j === index;
        tabs[j].setAttribute('aria-selected', String(selected));
        tabs[j].setAttribute('tabindex', selected ? '0' : '-1');
      }
      if (focus) tabs[index].focus();
    }

    function show(index, options) {
      options = options || {};
      index = Math.max(0, Math.min(tabs.length - 1, index));
      if (index === current) {
        setSelected(index, Boolean(options.focus));
        return;
      }

      var wasAnimating = animations.length > 0;
      cancelAnimations();
      var previousIndex = current;
      current = index;
      var generationNow = ++generation;
      setSelected(index, Boolean(options.focus));

      if (wasAnimating || prefersReducedMotion()) {
        finishPanels(panels, index);
        return;
      }

      var outPanel = panels[previousIndex];
      var inPanel = panels[index];
      var direction = index > previousIndex ? 1 : -1;

      for (var j = 0; j < panels.length; j += 1) {
        panels[j].hidden = j !== previousIndex && j !== index;
        panels[j].style.opacity = '';
        panels[j].style.transform = '';
        panels[j].style.zIndex = '';
      }

      var easeOut = readCss('--ml-ease-emphasized-accelerate') || 'cubic-bezier(0.3, 0, 0.8, 0.15)';
      var easeIn = readCss('--ml-ease-emphasized-decelerate') || 'cubic-bezier(0.05, 0.7, 0.1, 1)';

      if (mode === 'shared-axis-x') {
        inPanel.hidden = false;
        inPanel.style.zIndex = '1';
        outPanel.style.zIndex = '0';
        var outAnimation = outPanel.animate(
          [
            { opacity: 1, transform: 'translateX(0)' },
            { opacity: 0, transform: 'translateX(' + (direction * -28) + 'px)' },
          ],
          { duration: 200, easing: easeOut, fill: 'both' },
        );
        var inAnimation = inPanel.animate(
          [
            { opacity: 0, transform: 'translateX(' + (direction * 32) + 'px)' },
            { opacity: 1, transform: 'translateX(0)' },
          ],
          { duration: tokenMs('--ml-duration-medium2', 300), easing: readCss('--ml-ease-standard') || easeIn, fill: 'both', delay: 30 },
        );
        animations = [outAnimation, inAnimation];
        outAnimation.finished.then(function () {
          if (generationNow !== generation) return;
          outPanel.hidden = true;
        }).catch(function () {});
        Promise.allSettled([outAnimation.finished, inAnimation.finished]).then(function () {
          if (generationNow !== generation) return;
          animations = [];
          cancelAnimations();
          finishPanels(panels, index);
        });
        return;
      }

      // fade through: 先淡出缩小,再淡入放大。
      inPanel.hidden = true;
      var outMs = tokenMs('--ml-duration-short2', 100);
      var inMs = tokenMs('--ml-duration-short4', 200);
      var fadeOut = outPanel.animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(0.92)' },
        ],
        { duration: outMs, easing: easeOut, fill: 'both' },
      );
      animations = [fadeOut];
      fadeOut.finished.then(function () {
        if (generationNow !== generation) return;
        fadeOut.cancel();
        outPanel.hidden = true;
        inPanel.hidden = false;
        var fadeIn = inPanel.animate(
          [
            { opacity: 0, transform: 'scale(0.92)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: inMs, easing: easeIn, fill: 'both' },
        );
        animations = [fadeIn];
        fadeIn.finished.then(function () {
          if (generationNow !== generation) return;
          animations = [];
          cancelAnimations();
          finishPanels(panels, index);
        }).catch(function () {});
      }).catch(function () {});
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { show(index, { focus: false }); });
    });

    tablist.addEventListener('keydown', function (event) {
      var target = asElement(event.target);
      var tab = target && target.closest('[role="tab"]');
      if (!tab || tab.closest('[data-ml-tabs]') !== tabsRoot) return;
      var index = tabs.indexOf(tab);
      if (index < 0) return;
      var next = null;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      show(next, { focus: true });
    });

    setSelected(current, false);
    finishPanels(panels, current);
  }

  function initTabs(tabsRoot) {
    if (enhancedTabs.has(tabsRoot)) return;
    enhancedTabs.add(tabsRoot);
    setupTabs(tabsRoot);
  }

  /* ------------------------------------------------------------------------
     5. 卡片展开（容器变换）
     ------------------------------------------------------------------------ */
  var expandStates = new WeakMap();
  var SHARED_NAME = 'ml-expand-shared';

  function getExpandState(detail) {
    var state = expandStates.get(detail);
    if (!state) {
      state = {};
      expandStates.set(detail, state);
    }
    return state;
  }

  function getExpandParts(detail) {
    var wrapper = detail.closest('[data-ml-expand]') || doc;
    var card = wrapper.querySelector('[data-ml-expand-card]');
    var panel = detail.querySelector('[data-ml-expand-panel]') || detail.querySelector('[role="dialog"]') || detail;
    return { card: card, panel: panel };
  }

  function getFocusable(panel) {
    return Array.prototype.slice.call(panel.querySelectorAll(FOCUSABLE)).filter(function (el) {
      return el.getClientRects().length > 0;
    });
  }

  function restoreFocus(state) {
    var previous = state.lastFocus;
    state.lastFocus = null;
    if (previous && typeof previous.focus === 'function') {
      try { previous.focus({ preventScroll: true }); } catch (error) { /* 旧节点可能已被移除 */ }
    }
  }

  function clearExpandInlineStyles(card, panel) {
    if (card) {
      card.style.removeProperty('view-transition-name');
      card.style.removeProperty('visibility');
    }
    if (panel) panel.style.removeProperty('view-transition-name');
    root.classList.remove('ml-expand-lock');
  }

  function openExpand(detail, trigger) {
    if (!detail.hidden) return;
    var parts = getExpandParts(detail);
    var card = parts.card;
    var panel = parts.panel;
    var state = getExpandState(detail);
    state.lastFocus = trigger || doc.activeElement;
    if (state.keyHandler) doc.removeEventListener('keydown', state.keyHandler);
    state.keyHandler = function (event) {
      if (detail.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeExpand(detail);
        return;
      }
      if (event.key !== 'Tab') return;
      var items = getFocusable(panel);
      if (!items.length) {
        event.preventDefault();
        panel.focus();
        return;
      }
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && (doc.activeElement === first || doc.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    doc.addEventListener('keydown', state.keyHandler);
    root.classList.add('ml-expand-lock');

    var focusPanel = function () {
      if (!detail.hidden) {
        try { panel.focus({ preventScroll: true }); } catch (error) { /* 无可聚焦面板时忽略 */ }
      }
    };

    if (hasViewTransition && !prefersReducedMotion()) {
      if (card) card.style.viewTransitionName = SHARED_NAME;
      try {
        var openTransition = doc.startViewTransition(function () {
          detail.hidden = false;
          if (panel) panel.style.viewTransitionName = SHARED_NAME;
          if (card) {
            card.style.viewTransitionName = 'none';
            card.style.visibility = 'hidden';
          }
          window.setTimeout(focusPanel, 0);
        });
        openTransition.finished.then(function () {
          if (panel) panel.style.removeProperty('view-transition-name');
        }).catch(function () {});
        return;
      } catch (error) {
        if (card) {
          card.style.removeProperty('view-transition-name');
          card.style.removeProperty('visibility');
        }
        if (panel) panel.style.removeProperty('view-transition-name');
      }
    }

    detail.hidden = false;
    window.setTimeout(focusPanel, 0);
    if (prefersReducedMotion()) return;

    var backdrop = detail.querySelector('.ml-expand-detail__backdrop');
    var animations = [];
    if (backdrop) {
      animations.push(backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 240,
        easing: readCss('--ml-ease-standard') || 'ease',
        fill: 'both',
      }));
    }
    animations.push(panel.animate(
      [
        { opacity: 0, transform: 'translateY(16px) scale(0.92)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ],
      {
        duration: tokenMs('--ml-spring-expressive-default-spatial-duration', 460),
        easing: readCss('--ml-spring-expressive-default-spatial-ease') || 'ease',
        fill: 'both',
      },
    ));
    Promise.allSettled(animations.map(function (animation) { return animation.finished; })).then(function () {
      animations.forEach(function (animation) { try { animation.cancel(); } catch (error) { /* noop */ } });
    });
  }

  function closeExpand(detail) {
    if (detail.hidden) return;
    var parts = getExpandParts(detail);
    var card = parts.card;
    var panel = parts.panel;
    var state = getExpandState(detail);
    if (state.keyHandler) {
      doc.removeEventListener('keydown', state.keyHandler);
      state.keyHandler = null;
    }

    var cleanup = function () {
      detail.hidden = true;
      clearExpandInlineStyles(card, panel);
      restoreFocus(state);
    };

    if (hasViewTransition && !prefersReducedMotion()) {
      if (panel) panel.style.viewTransitionName = SHARED_NAME;
      try {
        var closeTransition = doc.startViewTransition(function () {
          detail.hidden = true;
          if (panel) panel.style.removeProperty('view-transition-name');
          if (card) {
            card.style.visibility = '';
            card.style.viewTransitionName = SHARED_NAME;
          }
          root.classList.remove('ml-expand-lock');
        });
        closeTransition.finished.catch(function () {}).finally(function () {
          clearExpandInlineStyles(card, panel);
          restoreFocus(state);
        });
        return;
      } catch (error) {
        if (panel) panel.style.removeProperty('view-transition-name');
        if (card) card.style.removeProperty('view-transition-name');
      }
    }

    if (prefersReducedMotion()) {
      cleanup();
      return;
    }

    var backdrop = detail.querySelector('.ml-expand-detail__backdrop');
    var animations = [];
    if (backdrop) {
      animations.push(backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 180,
        easing: readCss('--ml-ease-emphasized-accelerate') || 'ease',
        fill: 'both',
      }));
    }
    animations.push(panel.animate(
      [
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(12px) scale(0.95)' },
      ],
      {
        duration: 180,
        easing: readCss('--ml-ease-emphasized-accelerate') || 'ease',
        fill: 'both',
      },
    ));
    Promise.allSettled(animations.map(function (animation) { return animation.finished; })).then(function () {
      animations.forEach(function (animation) { try { animation.cancel(); } catch (error) { /* noop */ } });
      cleanup();
    });
  }

  doc.addEventListener('click', function (event) {
    var target = asElement(event.target);
    if (!target) return;
    var closeTrigger = target.closest('[data-ml-expand-close]');
    if (closeTrigger) {
      var detail = closeTrigger.closest('[data-ml-expand-detail]');
      if (detail) {
        event.preventDefault();
        closeExpand(detail);
      }
      return;
    }
    var openTrigger = target.closest('[data-ml-expand-open]');
    if (!openTrigger) return;
    var id = openTrigger.getAttribute('data-ml-expand-open');
    var targetDetail = id ? doc.getElementById(id) : null;
    if (targetDetail && targetDetail.hasAttribute('data-ml-expand-detail')) {
      event.preventDefault();
      openExpand(targetDetail, openTrigger);
    }
  });

  /* ------------------------------------------------------------------------
     6. 音乐播放器（播放状态、同步控件、模拟进度）
     ------------------------------------------------------------------------ */
  var playerStates = new WeakMap();

  function formatTime(seconds) {
    var safe = Math.max(0, Math.floor(seconds));
    var minutes = Math.floor(safe / 60);
    var rest = safe % 60;
    return minutes + ':' + (rest < 10 ? '0' : '') + rest;
  }

  // 读取播放器内嵌的歌单：<script type="application/json" data-ml-player-tracks> 或根节点 data-ml-tracks。
  function readPlayerTracks(player) {
    var node = player.querySelector('script[type="application/json"][data-ml-player-tracks]');
    var raw = node ? node.textContent : player.getAttribute('data-ml-tracks');
    if (!raw) return [];
    var list;
    try {
      list = JSON.parse(raw);
    } catch (error) {
      return [];
    }
    if (!Array.isArray(list)) return [];
    var tracks = [];
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) continue;
      var seconds = Number(item.duration);
      tracks.push({
        title: item.title.trim(),
        artist: typeof item.artist === 'string' ? item.artist.trim() : '',
        duration: Number.isFinite(seconds) && seconds > 0 ? seconds : 0,
        label: typeof item.label === 'string' ? item.label.trim() : '',
      });
    }
    return tracks;
  }

  function initPlayer(player) {
    if (playerStates.has(player)) return playerStates.get(player);

    var duration = parseFloat(player.getAttribute('data-ml-duration'));
    if (!Number.isFinite(duration) || duration <= 0) duration = 42;
    var initial = parseFloat(player.getAttribute('data-ml-progress'));
    if (!Number.isFinite(initial)) initial = 0;

    var state = {
      duration: duration,
      elapsed: Math.max(0, Math.min(duration, initial)),
      raf: 0,
      last: 0,
      playing: false,
      trackIndex: 0,
      setPlaying: null,
      setTrack: null,
    };
    playerStates.set(player, state);

    var currentEl = player.querySelector('[data-ml-player-current]');
    var totalEl = player.querySelector('[data-ml-player-duration]');
    var progressEl = player.querySelector('[data-ml-player-progress]');
    var tracks = readPlayerTracks(player);
    var trackIndex = 0;
    if (tracks.length) {
      var wantedTrack = parseInt(player.getAttribute('data-ml-track'), 10);
      if (Number.isFinite(wantedTrack)) trackIndex = ((wantedTrack % tracks.length) + tracks.length) % tracks.length;
    }
    var eyebrowEl = player.querySelector('[data-ml-player-eyebrow]');
    var titleEl = player.querySelector('[data-ml-player-title]');
    var artistEl = player.querySelector('[data-ml-player-artist]');
    var vinylEl = player.querySelector('.ml-vinyl');
    var prevButtons = player.querySelectorAll('[data-ml-player-prev]');
    var nextButtons = player.querySelectorAll('[data-ml-player-next]');
    var hasPlaylist = tracks.length > 1;
    for (var p = 0; p < prevButtons.length; p += 1) prevButtons[p].hidden = !hasPlaylist;
    for (var q = 0; q < nextButtons.length; q += 1) nextButtons[q].hidden = !hasPlaylist;

    if (progressEl) progressEl.setAttribute('aria-valuemin', '0');

    function setTotal(seconds) {
      if (totalEl) totalEl.textContent = formatTime(seconds);
      if (progressEl) progressEl.setAttribute('aria-valuemax', String(Math.round(seconds)));
    }

    function render() {
      var percent = Math.max(0, Math.min(100, (state.elapsed / state.duration) * 100));
      player.style.setProperty('--ml-player-fill', percent.toFixed(2) + '%');
      if (currentEl) currentEl.textContent = formatTime(state.elapsed);
      if (progressEl) progressEl.setAttribute('aria-valuenow', String(Math.floor(state.elapsed)));
    }

    function syncPressed() {
      var buttons = player.querySelectorAll('[data-ml-player-toggle]');
      for (var i = 0; i < buttons.length; i += 1) {
        buttons[i].setAttribute('aria-pressed', String(state.playing));
        setLabel(buttons[i], state.playing);
      }
      var children = player.querySelectorAll('[data-ml-playing]');
      for (var j = 0; j < children.length; j += 1) {
        children[j].setAttribute('data-ml-playing', String(state.playing));
      }
    }

    function stopClock() {
      if (state.raf) window.cancelAnimationFrame(state.raf);
      state.raf = 0;
    }

    function tick(now) {
      if (!state.playing) return;
      if (!state.last) state.last = now;
      var delta = Math.min(0.25, (now - state.last) / 1000);
      state.last = now;
      state.elapsed += delta;
      if (state.elapsed >= state.duration) {
        state.elapsed = state.duration;
        render();
        state.setPlaying(false);
        return;
      }
      render();
      state.raf = window.requestAnimationFrame(tick);
    }

    // 应用歌单中的某一首：同步标题、歌手、总时长与唱片中心标签（--ml-vinyl-label）。
    function applyTrack(index, resetProgress) {
      if (!tracks.length) return;
      trackIndex = ((index % tracks.length) + tracks.length) % tracks.length;
      var track = tracks[trackIndex];
      state.trackIndex = trackIndex;
      if (eyebrowEl) {
        var number = trackIndex + 1;
        eyebrowEl.textContent = 'NOW PLAYING · ' + (number < 10 ? '0' + number : String(number));
      }
      if (titleEl) titleEl.textContent = track.title;
      if (artistEl) artistEl.textContent = track.artist;
      if (vinylEl) {
        if (track.label) vinylEl.style.setProperty('--ml-vinyl-label', track.label);
        vinylEl.setAttribute('aria-label', '黑胶唱片 · ' + track.title);
      }
      if (track.duration > 0) {
        state.duration = track.duration;
        setTotal(state.duration);
      }
      if (resetProgress) state.elapsed = 0;
      state.elapsed = Math.max(0, Math.min(state.duration, state.elapsed));
      render();
    }

    state.setPlaying = function (next) {
      next = Boolean(next);
      if (state.playing === next) {
        syncPressed();
        return;
      }
      state.playing = next;
      player.setAttribute('data-ml-playing', String(next));
      syncPressed();
      if (next) {
        if (state.elapsed >= state.duration - 0.01) state.elapsed = 0;
        state.last = 0;
        stopClock();
        state.raf = window.requestAnimationFrame(tick);
      } else {
        stopClock();
        state.last = 0;
      }
      render();
    };

    state.setTrack = function (index) {
      if (!tracks.length) return;
      applyTrack(index, true);
      state.last = 0;
      stopClock();
      if (state.playing) state.raf = window.requestAnimationFrame(tick);
    };

    setTotal(state.duration);
    if (tracks.length) applyTrack(trackIndex, false);
    state.playing = player.getAttribute('data-ml-playing') === 'true';
    player.setAttribute('data-ml-playing', String(state.playing));
    syncPressed();
    render();
    if (state.playing) state.raf = window.requestAnimationFrame(tick);
    return state;
  }

  doc.addEventListener('click', function (event) {
    var target = asElement(event.target);
    if (!target) return;
    var nav = target.closest('[data-ml-player-prev], [data-ml-player-next]');
    if (nav) {
      var navPlayer = nav.closest('[data-ml-player]');
      if (navPlayer) {
        var navState = initPlayer(navPlayer);
        if (navState.setTrack) navState.setTrack(navState.trackIndex + (nav.hasAttribute('data-ml-player-next') ? 1 : -1));
      }
      return;
    }
    var button = target.closest('[data-ml-player-toggle]');
    if (!button) return;
    var player = button.closest('[data-ml-player]');
    if (player) {
      var state = initPlayer(player);
      state.setPlaying(!state.playing);
      return;
    }
    var pressed = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!pressed));
    setLabel(button, !pressed);
  });

  /* ------------------------------------------------------------------------
     7. 启动与公开 API
     ------------------------------------------------------------------------ */
  function refresh(scope) {
    scope = scope || doc;
    var tabs = scope.querySelectorAll('[data-ml-tabs]');
    for (var i = 0; i < tabs.length; i += 1) initTabs(tabs[i]);
    var players = scope.querySelectorAll('[data-ml-player]');
    for (var j = 0; j < players.length; j += 1) initPlayer(players[j]);
    syncThemeToggles();
  }

  function boot() {
    initTheme();
    refresh(doc);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.MotionLibrary = {
    version: '1.2.1',
    refresh: refresh,
    prefersReducedMotion: prefersReducedMotion,
    /**
     * 读取派生弹簧的 WAAPI 参数:
     * MotionLibrary.spring('expressive-default-spatial') -> { duration, easing }
     */
    spring: function (name) {
      var id = String(name || '').replace(/^--ml-spring-/, '').replace(/-ease$|-duration$/, '');
      var easing = readCss('--ml-spring-' + id + '-ease');
      if (!easing) return null;
      return { duration: tokenMs('--ml-spring-' + id + '-duration', 400), easing: easing };
    },
  };
})();
