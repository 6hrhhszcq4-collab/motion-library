/* 奇想 · 活字翻牌 (type-flip)
 * 把一句标题拆成一块块活字字砖：依次从背面翻出来，悬停时轻轻抬起；
 * 按「翻一句」整排翻走，再翻出下一句。
 */
(function () {
  'use strict';

  function initTypeflip(root) {
    if (root.__mlTypeflip) return;
    var tilesEl = root.querySelector('.ml-typeflip__tiles');
    var srEl = root.querySelector('.ml-typeflip__sr');
    var button = root.querySelector('[data-typeflip-next]');
    if (!tilesEl || !srEl) return;
    root.__mlTypeflip = true;

    var raw = root.getAttribute('data-phrases') || srEl.textContent || '';
    var phrases = raw.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!phrases.length) phrases = ['动效，要有脾气。'];
    var index = 0;
    var busy = false;
    var timers = [];

    function clearTimers() {
      for (var i = 0; i < timers.length; i += 1) window.clearTimeout(timers[i]);
      timers = [];
    }

    function setBusy(v) {
      busy = v;
      root.setAttribute('data-ml-typeflip-state', v ? 'flipping' : 'idle');
      if (button) button.disabled = v;
    }

    function buildTiles(text) {
      tilesEl.innerHTML = '';
      var chars = Array.from(text);
      var accentUsed = false;
      for (var i = 0; i < chars.length; i += 1) {
        var ch = chars[i];
        var tile = document.createElement('span');
        tile.className = 'ml-typeflip__tile';
        if (/\s/.test(ch)) {
          tile.classList.add('ml-typeflip__tile--gap');
          tile.setAttribute('aria-hidden', 'true');
        } else {
          var tone = !accentUsed ? 'accent' : 'paper';
          accentUsed = true;
          tile.setAttribute('data-tone', tone);
          tile.textContent = ch;
        }
        tile.style.setProperty('--i', String(i));
        tile.style.setProperty('--i-delay', Math.min(i * 48, 480) + 'ms');
        tile.style.setProperty('--i-delay-out', Math.min(i * 26, 300) + 'ms');
        tilesEl.appendChild(tile);
      }
      srEl.textContent = text;
      if (tilesEl.classList.contains('is-leaving')) tilesEl.classList.remove('is-leaving');
      tilesEl.classList.remove('is-entering');
      void tilesEl.offsetWidth;
      if (!prefersReduced()) tilesEl.classList.add('is-entering');
      var cleanup = window.setTimeout(function () {
        tilesEl.classList.remove('is-entering');
      }, 1000);
      timers.push(cleanup);
    }

    function prefersReduced() {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function next() {
      if (busy) return;
      clearTimers();
      index = (index + 1) % phrases.length;
      if (prefersReduced()) {
        buildTiles(phrases[index]);
        return;
      }
      setBusy(true);
      tilesEl.classList.remove('is-entering');
      tilesEl.classList.add('is-leaving');
      var chars = Array.from(phrases[index === 0 ? phrases.length - 1 : index - 1] || '');
      var outMs = 300 + Math.min(chars.length * 26, 300) + 30;
      timers.push(window.setTimeout(function () {
        buildTiles(phrases[index]);
        setBusy(false);
      }, outMs));
    }

    function onEnter(event) {
      if (prefersReduced()) return;
      if (tilesEl.classList.contains('is-entering') || tilesEl.classList.contains('is-leaving')) return;
      var tile = event.target instanceof Element ? event.target.closest('.ml-typeflip__tile') : null;
      if (!tile) return;
      tile.classList.add('is-peeking');
    }

    function onLeave(event) {
      var tile = event.target instanceof Element ? event.target.closest('.ml-typeflip__tile') : null;
      if (tile) tile.classList.remove('is-peeking');
    }

    tilesEl.addEventListener('pointerenter', onEnter, true);
    tilesEl.addEventListener('pointerleave', onLeave, true);
    if (button) button.addEventListener('click', next);
    buildTiles(phrases[index]);
    setBusy(false);
    root.setAttribute('data-ml-typeflip-state', 'idle');
  }

  document.addEventListener('click', function (event) {
    var target = event.target instanceof Element ? event.target.closest('[data-typeflip-next]') : null;
    if (target) {
      var root = target.closest('[data-ml-typeflip]');
      if (root && !root.__mlTypeflip) initTypeflip(root);
    }
  });

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-typeflip]');
    for (var i = 0; i < roots.length; i += 1) initTypeflip(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
