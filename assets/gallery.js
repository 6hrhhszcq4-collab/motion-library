/* ==========================================================================
   动效库 · 画廊交互(仅预览页使用)
   分类筛选、复制代码片段、Toast 提示。
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var toastEl = doc.getElementById('g-toast');
  var toastTimer = 0;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* ------------------------------ 分类筛选 ------------------------------ */

  var chips = Array.prototype.slice.call(doc.querySelectorAll('.g-chip[data-filter]'));
  var sections = Array.prototype.slice.call(doc.querySelectorAll('.cat[data-category]'));
  var allRecipes = Array.prototype.slice.call(doc.querySelectorAll('.recipe'));
  var statusEl = doc.getElementById('filter-status');

  function applyFilter(filter) {
    var shown = 0;
    for (var i = 0; i < chips.length; i += 1) {
      chips[i].setAttribute('aria-pressed', String(chips[i].getAttribute('data-filter') === filter));
    }
    for (var j = 0; j < sections.length; j += 1) {
      var section = sections[j];
      var visible = filter === 'all' || section.getAttribute('data-category') === filter;
      section.hidden = !visible;
      if (visible) shown += section.querySelectorAll('.recipe').length;
    }
    if (statusEl) {
      if (filter === 'all') {
        statusEl.textContent = '共 ' + allRecipes.length + ' 个配方 · 纯 CSS 与原生 JS，无依赖';
      } else {
        var active = chips.filter(function (chip) { return chip.getAttribute('data-filter') === filter; })[0];
        var label = active ? active.textContent.replace(/\s*\d+\s*$/, '').trim() : filter;
        statusEl.textContent = label + ' · ' + shown + ' 个配方（点击「全部」查看所有）';
      }
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      applyFilter(chip.getAttribute('data-filter') || 'all');
    });
  });

  /* ------------------------------ 复制代码 ------------------------------ */

  function fallbackCopy(text) {
    var area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    area.style.opacity = '0';
    doc.body.appendChild(area);
    area.focus();
    area.select();
    var ok = false;
    try {
      ok = doc.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    if (area.parentNode) area.parentNode.removeChild(area);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return fallbackCopy(text); },
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  var copyTimers = new WeakMap();

  doc.addEventListener('click', function (event) {
    var target = event.target instanceof Element ? event.target : null;
    var button = target && target.closest('[data-copy-recipe]');
    if (!button) return;
    var id = button.getAttribute('data-copy-recipe');
    var codeEl = id ? doc.getElementById('code-' + id) : null;
    if (!codeEl) return;
    var text = codeEl.textContent;
    var originalLabel = button.getAttribute('data-label-original');
    if (!originalLabel) {
      originalLabel = button.textContent;
      button.setAttribute('data-label-original', originalLabel);
    }
    copyText(text).then(function (ok) {
      if (ok) {
        button.textContent = '已复制 ✓';
        button.setAttribute('data-copied', 'true');
        showToast('已复制「' + id + '」的 HTML 片段');
      } else {
        button.textContent = '请手动选中代码';
        button.removeAttribute('data-copied');
        showToast('浏览器拒绝了剪贴板访问，请展开「参数与代码」手动复制');
      }
      window.clearTimeout(copyTimers.get(button));
      copyTimers.set(button, window.setTimeout(function () {
        button.textContent = originalLabel;
        button.removeAttribute('data-copied');
      }, 1800));
    });
  });
})();
