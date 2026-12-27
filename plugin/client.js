/* 动效库 · DeepSeek Harness 客户端面板（纯浏览器模块，由窗口的 __ModuleLoader__ 加载）。
 * 注册两处：sidebar.panellist 的「动效库」入口（代码评审与演示文稿之间），
 * 以及 main 的同名 key 整页面板。所有预览用 sandbox iframe + srcdoc 呈现：
 * 动效自己的 CSS / JS 不进入宿主文档，主题由 data-ds-dark-theme 同步到 iframe 的 data-theme。 */
window.__ModuleLoader__.load({
  id: 'dsh-motion-library',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const SLOT_ID = 'motion-library';
    const SIDEBAR_ORDER = 30;
    const DATA_URL = 'api/motion-library/data';

    /* ------------------------------ 文案 ------------------------------ */

    const TEXT = {
      zh: {
        label: '动效库',
        sidebar: '动效库',
        eyebrow: 'MOTION LIBRARY',
        title: '动效库',
        lead: (recipes, categories) => `给界面恰到好处的动，也给 AI 现成可用的代码。${recipes} 个配方 · ${categories} 个分类 · 零第三方依赖。`,
        loading: '正在读取动效库…',
        errorTitle: '读取动效库失败',
        retry: '重试',
        refresh: '刷新',
        updated: (value) => `更新于 ${value}`,
        all: '全部',
        searchPlaceholder: '搜索名字、标签或使用场景…',
        searchLabel: '搜索动效',
        totalLine: (n) => `共 ${n} 个配方 · 纯 CSS 与原生 JS，无依赖`,
        showingLine: (n, q) => `当前显示 ${n} 个配方${q ? ` · 搜索「${q}」` : ''}`,
        noResults: '没有匹配的动效',
        noResultsHint: '换一个关键词，或清除筛选再试试。',
        clearFilters: '清除筛选',
        copy: '复制代码',
        copied: '已复制 ✓',
        copyFailed: '复制失败',
        copiedAria: '已复制',
        copyFailedAria: '复制失败',
        copiedLive: (name) => `已复制「${name}」的 HTML 代码。`,
        copyFailedLive: (name) => `复制「${name}」的 HTML 代码失败，请展开「参数与代码」手动复制。`,
        category: '分类：',
        showCode: '参数与代码',
        hideCode: '收起代码',
        preview: '动效预览',
        deps: '依赖',
        params: '可调参数',
        noParams: '没有记录可调参数。直接使用 HTML 片段即可。',
        a11y: '无障碍',
        reduced: '减弱动效',
        source: '来源',
        readme: 'README',
        footerHint: '让 AI 加新动效：在对话里说「把刚才这个动效加入动效库」，它会调用 motion_add 并自动重建校验。',
        footerMeta: (version, updated) => `本地动效库 v${version} · ${updated}`,
        refreshFailed: '刷新失败，仍显示上次读取的数据：',
        styleOnly: 'CSS only',
        usesJs: 'CSS + JS',
      },
      en: {
        label: 'Motion library',
        sidebar: 'Motion library',
        eyebrow: 'MOTION LIBRARY',
        title: 'Motion library',
        lead: (recipes, categories) => `Well-timed motion for interfaces, ready-made code for AI. ${recipes} recipes · ${categories} categories · no third-party dependencies.`,
        loading: 'Reading the motion library…',
        errorTitle: 'Could not load the motion library',
        retry: 'Retry',
        refresh: 'Refresh',
        updated: (value) => `Updated ${value}`,
        all: 'All',
        searchPlaceholder: 'Search names, tags, or use cases…',
        searchLabel: 'Search motions',
        totalLine: (n) => `${n} recipes · pure CSS and vanilla JS, no dependencies`,
        showingLine: (n, q) => `Showing ${n} recipe${n === 1 ? '' : 's'}${q ? ` · searching “${q}”` : ''}`,
        noResults: 'No matching motions',
        noResultsHint: 'Try another keyword, or clear the filters.',
        clearFilters: 'Clear filters',
        copy: 'Copy code',
        copied: 'Copied ✓',
        copyFailed: 'Copy failed',
        copiedAria: 'Copied',
        copyFailedAria: 'Copy failed',
        copiedLive: (name) => `Copied the HTML code for “${name}”.`,
        copyFailedLive: (name) => `Could not copy the HTML code for “${name}”. Open Details & code to copy it manually.`,
        category: 'Category: ',
        showCode: 'Details & code',
        hideCode: 'Hide details',
        preview: 'Motion preview',
        deps: 'Dependencies',
        params: 'Parameters',
        noParams: 'No tunable parameters recorded. Use the HTML snippet as is.',
        a11y: 'Accessibility',
        reduced: 'Reduced motion',
        source: 'Source',
        readme: 'README',
        footerHint: 'To add a motion with AI, say “add this motion to the motion library”. It calls motion_add, then rebuilds and verifies.',
        footerMeta: (version, updated) => `Local motion library v${version} · ${updated}`,
        refreshFailed: 'Refresh failed; showing the last loaded data: ',
        styleOnly: 'CSS only',
        usesJs: 'CSS + JS',
      },
    };

    function langOf(locale) {
      try {
        return String(locale?.getSnapshot?.().active || '').toLowerCase().startsWith('en') ? 'en' : 'zh';
      } catch {
        return 'zh';
      }
    }

    function useLang(locale) {
      const [lang, setLang] = useState(() => langOf(locale));
      useEffect(() => {
        if (!locale?.subscribe) {
          setLang(langOf(locale));
          return undefined;
        }
        const update = () => setLang(langOf(locale));
        update();
        const off = locale.subscribe(update);
        return typeof off === 'function' ? off : undefined;
      }, [locale]);
      return lang;
    }

    /* ------------------------------ 预览文档 ------------------------------ */

    const FRAME_FIX_CSS = [
      'html,body{height:auto!important;min-height:0!important;background:transparent!important;overflow:hidden!important}',
      'body.g-body{margin:0!important;min-height:0!important;overflow:hidden!important;background:transparent!important}',
      'body.g-body::before{display:none!important}',
      '.recipe{margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;min-height:0!important}',
      '.recipe .recipe__stage{border-bottom:0!important}',
    ].join('\n');

    function escapeHtml(value) {
      return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
    }

    function buildSrcDoc(data, recipe, dark) {
      const assets = data.assets || {};
      const css = (recipe.dependencies?.css || []).map((rel) => assets[rel] || '').join('\n');
      const js = (recipe.dependencies?.js || []).map((rel) => assets[rel] || '').join('\n;\n');
      const hint = recipe.hint ? `<p class="recipe__hint">${escapeHtml(recipe.hint)}</p>` : '';
      const categoryClass = String(recipe.category || '').replace(/[^\w\u3400-\u9fff-]/g, '-');
      const sizeClass = ['sm', 'md', 'lg'].includes(recipe.size) ? recipe.size : 'md';
      const theme = dark ? 'dark' : 'light';
      return [
        '<!doctype html>',
        `<html lang="zh-CN" data-theme="${theme}">`,
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="color-scheme" content="light dark">',
        '<style>',
        css.replace(/<\/style/gi, '<\\/style'),
        '</style>',
        '<style>',
        (assets['assets/gallery.css'] || '').replace(/<\/style/gi, '<\\/style'),
        '</style>',
        '<style>',
        FRAME_FIX_CSS,
        '</style>',
        '</head>',
        '<body class="g-body">',
        `<article class="recipe recipe--${sizeClass} recipe--${categoryClass}">`,
        '<div class="recipe__stage">',
        hint,
        recipe.html,
        '</div>',
        '</article>',
        '<script>',
        js.replace(/<\/script/gi, '<\\/script'),
        '<\/script>',
        '<script>',
        '(function () {',
        `  var id = ${JSON.stringify(recipe.id)};`,
        '  var scheduled = 0;',
        '  function report() {',
        '    var stage = document.querySelector(".recipe__stage");',
        '    if (!stage) return;',
        '    var height = Math.ceil(stage.getBoundingClientRect().height);',
        '    if (height > 0) parent.postMessage({ __motionLibraryFrame: true, id: id, height: height }, "*");',
        '  }',
        '  function schedule() {',
        '    if (scheduled) return;',
        '    scheduled = requestAnimationFrame(function () { scheduled = 0; report(); });',
        '  }',
        '  if (window.ResizeObserver) {',
        '    try { new ResizeObserver(schedule).observe(document.documentElement); } catch (error) {}',
        '    try { new ResizeObserver(schedule).observe(document.body); } catch (error) {}',
        '  }',
        '  window.addEventListener("load", schedule);',
        '  if (document.readyState === "complete") schedule();',
        '  setTimeout(schedule, 60);',
        '  setTimeout(schedule, 420);',
        '})();',
        '<\/script>',
        '</body>',
        '</html>',
      ].join('\n');
    }

    const srcDocCache = new Map();
    function srcDocFor(data, recipe, dark) {
      const key = `${data.revision || data.updated || ''}|${dark ? 'dark' : 'light'}|${recipe.id}`;
      let doc = srcDocCache.get(key);
      if (doc === undefined) {
        doc = buildSrcDoc(data, recipe, dark);
        if (srcDocCache.size > 120) srcDocCache.clear();
        srcDocCache.set(key, doc);
      }
      return doc;
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch { /* 回退到 execCommand */ }
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '0';
        area.style.left = '-9999px';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
      } catch {
        return false;
      }
    }

    /* ------------------------------ 样式 ------------------------------ */

    const CSS = `
.mlp {
  --mlp-bg: var(--dsw-alias-bg-base, #faf9f7);
  --mlp-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --mlp-surface-2: var(--dsw-alias-bg-layer-2, #f4f2ee);
  --mlp-text: var(--dsw-alias-label-primary, #17181c);
  --mlp-muted: var(--dsw-alias-label-secondary, #686c78);
  --mlp-border: var(--dsw-alias-border-l1, rgba(22, 24, 30, 0.10));
  --mlp-border-2: var(--dsw-alias-border-l2, rgba(22, 24, 30, 0.18));
  --mlp-accent: var(--dsw-alias-brand-primary, #4d5bd9);
  --mlp-danger: var(--dsw-alias-state-error-primary, #b42318);
  position: relative;
  height: 100%;
  min-height: 0;
  overflow: auto;
  padding: calc(26px + var(--dsh-frame-top-clearance, 0px)) 34px 42px max(34px, var(--dsh-frame-leading-clearance, 0px));
  color: var(--mlp-text);
  background:
    radial-gradient(900px 380px at 95% -8%, color-mix(in srgb, var(--mlp-accent) 9%, transparent), transparent 70%),
    radial-gradient(700px 320px at 0% 0%, color-mix(in srgb, #f0683f 5%, transparent), transparent 70%),
    var(--mlp-bg);
  font-family: var(--dsh-font-family-content, "Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif);
  font-size: 14px;
  line-height: 1.6;
  box-sizing: border-box;
  container-type: inline-size;
  container-name: mlp;
}
.mlp *, .mlp *::before, .mlp *::after { box-sizing: border-box; }
.mlp button, .mlp input { font: inherit; color: inherit; }
.mlp code { font-family: ui-monospace, "Cascadia Mono", "Cascadia Code", Consolas, monospace; }
.mlp-inner { max-width: 1500px; margin: 0 auto; }
.mlp-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding: 8px 0 22px; }
.mlp-heading { min-width: 0; }
.mlp-eyebrow { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; color: var(--mlp-muted); font-size: 10.5px; font-weight: 650; letter-spacing: 0.16em; }
.mlp-pulse { width: 7px; height: 7px; border-radius: 50%; background: #f0683f; box-shadow: 0 0 0 4px color-mix(in srgb, #f0683f 18%, transparent); flex: none; }
.mlp-title-row { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.mlp-title { margin: 0; font-size: 32px; line-height: 1.2; font-weight: 680; letter-spacing: -0.03em; }
.mlp-version { padding: 2px 8px; border: 1px solid var(--mlp-border); border-radius: 999px; background: var(--mlp-surface-2); color: var(--mlp-muted); font-family: ui-monospace, Consolas, monospace; font-size: 10.5px; line-height: 1.5; }
.mlp-lead { margin: 10px 0 0; max-width: 74ch; color: var(--mlp-muted); font-size: 13px; line-height: 1.7; }
.mlp-head-side { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; flex: none; }
.mlp-updated { color: var(--mlp-muted); font-size: 11.5px; white-space: nowrap; }
.mlp-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid var(--mlp-border); border-radius: 9px; padding: 6px 12px; background: var(--mlp-surface); color: var(--mlp-text); font-size: 12.5px; font-weight: 550; line-height: 1.5; cursor: pointer; }
.mlp-button:hover { background: var(--mlp-surface-2); border-color: var(--mlp-border-2); }
.mlp-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding-top: 16px; border-top: 1px solid var(--mlp-border); }
.mlp-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.mlp-chip { display: inline-flex; align-items: center; gap: 7px; border: 1px solid var(--mlp-border); border-radius: 999px; padding: 6px 12px; background: var(--mlp-surface); color: var(--mlp-text); font-size: 12.5px; font-weight: 550; line-height: 1.5; cursor: pointer; white-space: nowrap; }
.mlp-chip:hover { background: var(--mlp-surface-2); border-color: var(--mlp-border-2); }
.mlp-chip[aria-pressed="true"] { background: var(--mlp-text); border-color: var(--mlp-text); color: var(--mlp-bg); }
.mlp-chip-count { font-size: 11px; opacity: 0.62; font-variant-numeric: tabular-nums; }
.mlp-search { display: flex; align-items: center; gap: 8px; width: min(340px, 100%); min-width: 220px; padding: 0 11px; border: 1px solid var(--mlp-border); border-radius: 11px; background: var(--mlp-surface); color: var(--mlp-muted); }
.mlp-search:focus-within { border-color: var(--mlp-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--mlp-accent) 14%, transparent); }
.mlp-search svg { flex: none; }
.mlp-search input { flex: 1; min-width: 0; border: 0; outline: 0; padding: 9px 0; background: transparent; color: var(--mlp-text); font-size: 13px; }
.mlp-search input::placeholder { color: var(--mlp-muted); opacity: 0.85; }
.mlp-status { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 15px 0 13px; color: var(--mlp-muted); font-size: 12px; }
.mlp-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 12px 0; padding: 9px 12px; border: 1px solid color-mix(in srgb, var(--mlp-danger) 35%, var(--mlp-border)); border-radius: 10px; color: var(--mlp-danger); font-size: 12.5px; }
.mlp-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-flow: dense; gap: 20px; align-items: start; }
.mlp-card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid var(--mlp-border); border-radius: 18px; background: var(--mlp-surface); transition: border-color 0.2s ease; }
.mlp-card:hover { border-color: color-mix(in srgb, var(--mlp-accent) 32%, var(--mlp-border)); }
.mlp-card--sm { grid-column: span 6; }
.mlp-card--md { grid-column: span 6; }
.mlp-card--lg { grid-column: span 12; }
.mlp-card--open { grid-column: 1 / -1; }
.mlp-stage { position: relative; border-bottom: 1px solid var(--mlp-border); background: var(--mlp-surface-2); }
.mlp-frame { display: block; width: 100%; border: 0; background: transparent; }
.mlp-body { display: flex; flex: 1; flex-direction: column; min-width: 0; padding: 16px 18px 18px; }
.mlp-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.mlp-id { overflow: hidden; padding: 2px 7px; border-radius: 6px; background: var(--mlp-surface-2); color: var(--mlp-muted); font-size: 11px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
.mlp-kind { flex: none; padding: 2px 7px; border: 1px solid var(--mlp-border); border-radius: 999px; color: var(--mlp-muted); font-family: ui-monospace, Consolas, monospace; font-size: 10px; line-height: 1.5; letter-spacing: 0.05em; text-transform: uppercase; }
.mlp-kind--js { border-color: color-mix(in srgb, var(--mlp-accent) 30%, var(--mlp-border)); background: color-mix(in srgb, var(--mlp-accent) 8%, transparent); color: var(--mlp-accent); }
.mlp-name { margin: 10px 0 5px; font-size: 18px; line-height: 1.35; font-weight: 650; letter-spacing: -0.012em; text-wrap: balance; }
.mlp-summary { margin: 0; color: var(--mlp-muted); font-size: 13px; line-height: 1.7; }
.mlp-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 14px; padding-top: 13px; border-top: 1px solid var(--mlp-border); }
.mlp-btn { appearance: none; border: 1px solid var(--mlp-border); border-radius: 9px; padding: 5px 11px; background: var(--mlp-surface); color: var(--mlp-text); font-size: 12px; font-weight: 550; line-height: 1.5; cursor: pointer; }
.mlp-btn:hover { background: var(--mlp-surface-2); border-color: var(--mlp-border-2); }
.mlp .mlp-btn--primary { background: var(--mlp-text); border-color: var(--mlp-text); color: var(--mlp-bg) !important; }
.mlp .mlp-btn--primary:hover { background: var(--mlp-text); opacity: 0.86; }
.mlp-cat { margin-left: auto; color: var(--mlp-muted); font-size: 12px; white-space: nowrap; }
.mlp-btn:focus-visible, .mlp-chip:focus-visible, .mlp-button:focus-visible, .mlp-search input:focus-visible, .mlp-pre:focus-visible { outline: 2px solid var(--mlp-accent); outline-offset: 2px; }
.mlp-details { display: flex; flex-direction: column; gap: 10px; min-width: 0; margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--mlp-border); }
.mlp-deps { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--mlp-muted); font-size: 11px; }
.mlp-dep { max-width: 100%; padding: 2px 6px; border-radius: 6px; background: var(--mlp-surface-2); font-size: 10.5px; overflow-wrap: anywhere; }
.mlp-label { color: var(--mlp-muted); font-size: 11px; font-weight: 650; letter-spacing: 0.04em; }
.mlp-pre { margin: 0; max-height: 280px; overflow: auto; padding: 12px; border: 1px solid var(--mlp-border); border-radius: 10px; background: var(--mlp-surface-2); font: 11.5px/1.65 ui-monospace, "Cascadia Mono", Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; }
.mlp-params { display: flex; flex-direction: column; gap: 5px; font-size: 12px; }
.mlp-param { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.mlp-param code { padding: 1px 5px; border-radius: 5px; background: var(--mlp-surface-2); font-size: 11px; overflow-wrap: anywhere; }
.mlp-param-default { color: var(--mlp-muted); font-family: ui-monospace, Consolas, monospace; font-size: 11px; overflow-wrap: anywhere; }
.mlp-param-desc { color: var(--mlp-muted); font-size: 12px; }
.mlp-note { display: flex; flex-direction: column; gap: 4px; margin: 0; color: var(--mlp-muted); font-size: 12px; line-height: 1.7; }
.mlp-empty { padding: 52px 20px; border: 1px dashed var(--mlp-border); border-radius: 18px; text-align: center; color: var(--mlp-muted); }
.mlp-empty h2 { margin: 0 0 6px; color: var(--mlp-text); font-size: 18px; font-weight: 650; }
.mlp-empty p { margin: 0 0 14px; font-size: 12.5px; }
.mlp-loading { display: flex; align-items: center; gap: 10px; padding: 46px 0; color: var(--mlp-muted); font-size: 13px; }
.mlp-spinner { width: 18px; height: 18px; border: 2px solid var(--mlp-border-2); border-top-color: var(--mlp-accent); border-radius: 50%; animation: mlp-spin 0.8s linear infinite; flex: none; }
@keyframes mlp-spin { to { transform: rotate(360deg); } }
.mlp-foot { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 26px; padding-top: 14px; border-top: 1px solid var(--mlp-border); color: var(--mlp-muted); font-size: 12px; line-height: 1.7; }
.mlp-foot code { padding: 1px 5px; border-radius: 5px; background: var(--mlp-surface-2); }
.mlp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@container mlp (max-width: 860px) {
  .mlp-card--sm, .mlp-card--md, .mlp-card--lg, .mlp-card--open { grid-column: span 12; }
  .mlp-head { flex-direction: column; align-items: flex-start; }
  .mlp-head-side { flex-direction: row; align-items: center; }
  .mlp-title { font-size: 26px; }
}
@media (max-width: 700px) {
  .mlp { padding-left: 16px; padding-right: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .mlp *, .mlp *::before, .mlp *::after { transition: none !important; animation: none !important; }
}
`;

    /* ------------------------------ 组件 ------------------------------ */

    function MotionIcon({ size = 20 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, focusable: false,
      },
      h('path', {
        d: 'M18 5.5a12.5 12.5 0 1 0 12.5 12.5',
        stroke: 'currentColor', strokeWidth: 2.8, strokeLinecap: 'round',
      }),
      h('circle', { cx: 18, cy: 18, r: 4.2, fill: '#f0683f' }));
    }

    function useDarkDocument() {
      const [dark, setDark] = useState(() => typeof document !== 'undefined' && document.body.hasAttribute('data-ds-dark-theme'));
      useEffect(() => {
        const body = document.body;
        const sync = () => setDark(body.hasAttribute('data-ds-dark-theme'));
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] });
        return () => observer.disconnect();
      }, []);
      return dark;
    }

    function ParamsList({ recipe, t }) {
      if (!recipe.params || !recipe.params.length) {
        return h('p', { className: 'mlp-note' }, t.noParams);
      }
      return h('div', { className: 'mlp-params' },
        h('span', { className: 'mlp-label' }, t.params),
        recipe.params.map((param) => h('div', { className: 'mlp-param', key: param.name },
          h('code', null, param.name),
          h('span', { className: 'mlp-param-default' }, param.default),
          h('span', { className: 'mlp-param-desc' }, param.desc))));
    }

    function RecipeCard({ recipe, data, dark, lang, height, categoryName, copied, onCopy }) {
      const t = TEXT[lang] || TEXT.zh;
      const [open, setOpen] = useState(false);
      const srcDoc = useMemo(() => srcDocFor(data, recipe, dark), [data, recipe, dark]);
      const fallbackHeight = recipe.size === 'lg' ? 320 : recipe.size === 'md' ? 260 : 230;
      return h('article', { className: `mlp-card mlp-card--${recipe.size}${open ? ' mlp-card--open' : ''}`, 'data-motion-id': recipe.id },
        h('div', { className: 'mlp-stage' },
          h('iframe', {
            className: 'mlp-frame',
            title: `${t.preview}：${recipe.name}`,
            sandbox: 'allow-scripts',
            loading: 'lazy',
            srcDoc,
            style: { height: `${height || fallbackHeight}px` },
          })),
        h('div', { className: 'mlp-body' },
          h('div', { className: 'mlp-meta' },
            h('code', { className: 'mlp-id' }, recipe.id),
            h('span', { className: `mlp-kind${recipe.needsJs ? ' mlp-kind--js' : ''}` }, recipe.needsJs ? t.usesJs : t.styleOnly)),
          h('h2', { className: 'mlp-name' }, recipe.name),
          h('p', { className: 'mlp-summary' }, recipe.summary),
          h('div', { className: 'mlp-actions' },
            h('button', {
              type: 'button', className: 'mlp-btn mlp-btn--primary',
              onClick: () => onCopy(recipe),
              'aria-label': `${copied === true ? t.copiedAria : copied === false ? t.copyFailedAria : t.copy}：${recipe.name}`,
            }, copied === true ? t.copied : copied === false ? t.copyFailed : t.copy),
            h('button', {
              type: 'button', className: 'mlp-btn',
              'aria-expanded': open,
              'aria-controls': `mlp-details-${recipe.id}`,
              'aria-label': `${open ? t.hideCode : t.showCode}：${recipe.name}`,
              onClick: () => setOpen((value) => !value),
            }, open ? t.hideCode : t.showCode),
            h('span', { className: 'mlp-cat' }, `${t.category}${categoryName || recipe.categoryLabel}`)),
          open ? h('div', { className: 'mlp-details', id: `mlp-details-${recipe.id}` },
            h('div', { className: 'mlp-deps' },
              h('span', { className: 'mlp-label' }, t.deps),
              [...(recipe.dependencies?.css || []), ...(recipe.dependencies?.js || [])].map((dep) => h('code', { className: 'mlp-dep', key: dep }, dep))),
            h('pre', { className: 'mlp-pre', tabIndex: 0 }, h('code', null, recipe.html)),
            h(ParamsList, { recipe, t }),
            recipe.a11y ? h('p', { className: 'mlp-note' }, h('span', { className: 'mlp-label' }, t.a11y), recipe.a11y) : null,
            recipe.reducedMotion ? h('p', { className: 'mlp-note' }, h('span', { className: 'mlp-label' }, t.reduced), recipe.reducedMotion) : null,
            recipe.source ? h('p', { className: 'mlp-note' }, h('span', { className: 'mlp-label' }, t.source), recipe.source) : null,
            recipe.readme ? h('p', { className: 'mlp-note' }, h('span', { className: 'mlp-label' }, t.readme), h('code', null, recipe.readme)) : null,
          ) : null,
        ));
    }

    const MemoRecipeCard = React.memo(RecipeCard);

    function MotionLibraryPanel({ locale }) {
      const lang = useLang(locale);
      const t = TEXT[lang] || TEXT.zh;
      const dark = useDarkDocument();
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState('');
      const [reloadKey, setReloadKey] = useState(0);
      const etagRef = useRef('');
      const [active, setActive] = useState('all');
      const [query, setQuery] = useState('');
      const [heights, setHeights] = useState({});
      const [copyState, setCopyState] = useState(null);
      const copyTimer = useRef(0);

      const reload = useCallback(() => {
        etagRef.current = '';
        setReloadKey((value) => value + 1);
      }, []);

      useEffect(() => {
        let alive = true;
        const controller = new AbortController();
        const url = new URL(DATA_URL, document.baseURI).href;

        async function load() {
          try {
            const headers = {};
            if (etagRef.current) headers['if-none-match'] = etagRef.current;
            const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', headers, signal: controller.signal });
            if (!alive) return;
            if (response.status === 304) {
              setLoading(false);
              return;
            }
            let payload = null;
            try { payload = await response.json(); } catch { /* 下面统一报错 */ }
            if (!response.ok || !payload || payload.ok === false) {
              throw new Error(payload?.error || `HTTP ${response.status}`);
            }
            etagRef.current = response.headers.get('etag') || payload.revision || '';
            setData(payload);
            setError('');
            setLoading(false);
          } catch (err) {
            if (!alive || err?.name === 'AbortError') return;
            setError(err instanceof Error ? err.message : String(err));
            setLoading(false);
          }
        }

        load();
        const tick = () => { if (document.visibilityState !== 'hidden') load(); };
        const timer = window.setInterval(tick, 6000);
        document.addEventListener('visibilitychange', tick);
        return () => {
          alive = false;
          controller.abort();
          window.clearInterval(timer);
          document.removeEventListener('visibilitychange', tick);
        };
      }, [reloadKey]);

      useEffect(() => {
        function onMessage(event) {
          const message = event.data;
          if (!message || message.__motionLibraryFrame !== true) return;
          if (typeof message.id !== 'string' || !Number.isFinite(message.height)) return;
          const next = Math.max(120, Math.min(720, Math.round(message.height)));
          setHeights((prev) => (prev[message.id] === next ? prev : { ...prev, [message.id]: next }));
        }
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
      }, []);

      useEffect(() => () => { window.clearTimeout(copyTimer.current); }, []);

      const copyRecipe = useCallback(async (recipe) => {
        const ok = await copyText(recipe.html);
        setCopyState({ id: recipe.id, ok, name: recipe.name });
        window.clearTimeout(copyTimer.current);
        copyTimer.current = window.setTimeout(() => setCopyState(null), ok ? 1600 : 2400);
      }, []);

      const categories = data?.categories || [];
      const recipes = data?.recipes || [];

      // registry.recipes 按分类名的拼音排序；面板的「全部」按 分类顺序（加载 → … → 奇想）展示。
      const orderedRecipes = useMemo(() => {
        const order = new Map(categories.map((category, index) => [category.id, index]));
        return [...recipes].sort((a, b) => (order.get(a.category) ?? 999) - (order.get(b.category) ?? 999));
      }, [recipes, categories]);

      const categoryDisplay = useMemo(() => {
        const map = new Map();
        for (const category of categories) {
          map.set(category.id, lang === 'en' && category.en ? category.en : category.label);
        }
        return map;
      }, [categories, lang]);

      const effectiveActive = active === 'all' || categories.some((category) => category.id === active) ? active : 'all';

      const visible = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const terms = needle.split(/\s+/).filter(Boolean);
        return orderedRecipes.filter((recipe) => {
          if (effectiveActive !== 'all' && recipe.category !== effectiveActive) return false;
          if (!terms.length) return true;
          const haystack = [recipe.id, recipe.name, recipe.summary, recipe.categoryLabel, ...(recipe.tags || []), ...(recipe.bestFor || [])]
            .join(' ').toLowerCase();
          return terms.every((term) => haystack.includes(term));
        });
      }, [orderedRecipes, effectiveActive, query]);

      if (!data) {
        return h('section', { className: 'mlp', 'aria-label': t.label },
          h('style', null, CSS),
          h('div', { className: 'mlp-inner' },
            loading
              ? h('div', { className: 'mlp-loading', role: 'status' }, h('span', { className: 'mlp-spinner', 'aria-hidden': true }), t.loading)
              : h('div', { className: 'mlp-empty', role: 'alert' },
                h('h2', null, t.errorTitle),
                h('p', null, error || '—'),
                h('button', { type: 'button', className: 'mlp-button', onClick: reload }, t.retry))));
      }

      const total = recipes.length;
      const clearFilters = () => { setActive('all'); setQuery(''); };
      const searchIcon = h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, focusable: false },
        h('circle', { cx: 11, cy: 11, r: 6.5, stroke: 'currentColor', strokeWidth: 1.8 }),
        h('path', { d: 'm16 16 4.5 4.5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }));

      return h('section', { className: 'mlp', 'aria-label': t.label },
        h('style', null, CSS),
        h('span', { className: 'mlp-sr', role: 'status', 'aria-live': 'polite' },
          copyState ? (copyState.ok ? t.copiedLive(copyState.name) : t.copyFailedLive(copyState.name)) : ''),
        h('div', { className: 'mlp-inner' },
          h('header', { className: 'mlp-head' },
            h('div', { className: 'mlp-heading' },
              h('p', { className: 'mlp-eyebrow' }, h('span', { className: 'mlp-pulse', 'aria-hidden': true }), t.eyebrow),
              h('div', { className: 'mlp-title-row' },
                h('h1', { className: 'mlp-title' }, t.title),
                h('span', { className: 'mlp-version' }, `v${data.version || ''}`)),
              h('p', { className: 'mlp-lead' }, t.lead(total, categories.length))),
            h('div', { className: 'mlp-head-side' },
              h('span', { className: 'mlp-updated' }, t.updated(data.updated || '')),
              h('button', { type: 'button', className: 'mlp-button', onClick: reload, title: data.root || '' }, t.refresh))),
          error ? h('div', { className: 'mlp-banner', role: 'alert' },
            h('span', null, `${t.refreshFailed}${error}`),
            h('button', { type: 'button', className: 'mlp-button', onClick: reload }, t.retry)) : null,
          h('div', { className: 'mlp-toolbar' },
            h('div', { className: 'mlp-chips', role: 'group', 'aria-label': t.label },
              h('button', {
                type: 'button', className: 'mlp-chip', 'aria-pressed': effectiveActive === 'all',
                onClick: () => setActive('all'),
              }, t.all, h('span', { className: 'mlp-chip-count' }, total)),
              categories.map((category) => h('button', {
                type: 'button', key: category.id, className: 'mlp-chip',
                'aria-pressed': effectiveActive === category.id,
                onClick: () => setActive(category.id),
              }, categoryDisplay.get(category.id) || category.label, h('span', { className: 'mlp-chip-count' }, category.count ?? 0)))),
            h('label', { className: 'mlp-search' },
              searchIcon,
              h('input', {
                type: 'search', value: query, 'aria-label': t.searchLabel, placeholder: t.searchPlaceholder,
                onChange: (event) => setQuery(event.target.value),
              }))),
          h('div', { className: 'mlp-status' },
            h('span', { role: 'status', 'aria-live': 'polite' },
              effectiveActive === 'all' && !query.trim() ? t.totalLine(total) : t.showingLine(visible.length, query.trim())),
            query.trim() || effectiveActive !== 'all' ? h('button', { type: 'button', className: 'mlp-button', onClick: clearFilters }, t.clearFilters) : null),
          visible.length
            ? h('div', { className: 'mlp-grid' },
              visible.map((recipe) => h(MemoRecipeCard, {
                key: recipe.id,
                recipe,
                data,
                dark,
                lang,
                height: heights[recipe.id],
                categoryName: categoryDisplay.get(recipe.category) || recipe.categoryLabel,
                copied: copyState && copyState.id === recipe.id ? copyState.ok : null,
                onCopy: copyRecipe,
              })))
            : h('div', { className: 'mlp-empty' },
              h('h2', null, t.noResults),
              h('p', null, t.noResultsHint),
              h('button', { type: 'button', className: 'mlp-button', onClick: clearFilters }, t.clearFilters)),
          h('footer', { className: 'mlp-foot' },
            h('span', null, t.footerHint),
            h('span', null, t.footerMeta(data.version || '', data.updated || '')))));
    }

    /* ------------------------------ 入口 ------------------------------ */

    function apply(ctx) {
      let locale;
      try { locale = ctx.get?.('locale') || ctx.locale; } catch { locale = ctx.locale; }

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: SLOT_ID,
        inject: () => ({ locale }),
      }, MotionLibraryPanel));

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: SLOT_ID,
        order: SIDEBAR_ORDER,
        label: () => (langOf(locale) === 'en' ? TEXT.en.sidebar : TEXT.zh.sidebar),
      }, MotionIcon));
    }

    return { inject: ['slots'], apply };
  },
});
