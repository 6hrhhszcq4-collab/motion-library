// 扫描 动效/ 文件夹并生成 gallery / material 页面、registry.json、snippets 与 AI-INDEX.md。
// 运行: node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanLibrary, recipeDependencies } from './scan-library.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));
const write = (rel, content) => {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
};

const springs = readJson('tokens/material-springs.json');
const curves = readJson('tokens/spring-curves.json');
const easing = readJson('tokens/material-easing-duration.json');
const catalogMeta = readJson('library.json');
const scan = scanLibrary(root);
if (scan.errors.length) {
  throw new Error(`动效文件夹扫描失败:\n  - ${scan.errors.join('\n  - ')}`);
}
for (const warning of scan.warnings) console.warn(`提示: ${warning}`);
const categories = scan.categories;
const recipes = scan.recipes;

const themeIcons = {
  sun: `<svg class="ml-theme-toggle__icon ml-theme-toggle__icon--sun" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.3"></circle>
      <g class="ml-theme-toggle__rays">
        <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"></path>
      </g>
    </svg>`,
  moon: `<svg class="ml-theme-toggle__icon ml-theme-toggle__icon--moon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.3 14.4A8.6 8.6 0 0 1 9.6 3.7a8.6 8.6 0 1 0 10.7 10.7Z"></path>
    </svg>`,
};

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const escAttr = (value) => esc(value).replaceAll('"', '&quot;');

/* ------------------------------ 校验(扫描器已做结构与 id 校验) ------------------------------ */

const categoryIds = new Set(categories.map((category) => category.id));
for (const recipe of recipes) {
  if (!categoryIds.has(recipe.category)) throw new Error(`配方 ${recipe.id} 的分类不存在: ${recipe.category}`);
}

const curveById = new Map(curves.curves.map((curve) => [curve.id, curve]));
const categoryById = new Map(categories.map((category) => [category.id, category]));
const recipesByCategory = new Map(
  categories.map((category) => [category.id, recipes.filter((recipe) => recipe.category === category.id)]),
);
const jsCount = recipes.filter((recipe) => recipe.needsJs).length;

/* ------------------------------ snippets ------------------------------ */

const snippetsDir = path.join(root, 'snippets');
fs.mkdirSync(snippetsDir, { recursive: true });
for (const old of fs.readdirSync(snippetsDir)) {
  if (old.endsWith('.html')) fs.rmSync(path.join(snippetsDir, old), { force: true });
}

for (const recipe of recipes) {
  const deps = [...recipe.dependencies.css, ...recipe.dependencies.js].join(' + ');
  const comment = `<!-- 动效库 · ${recipe.id} · ${recipe.name}\n     依赖: ${deps}\n     ${recipe.summary}\n-->\n`;
  write(`snippets/${recipe.id}.html`, `${comment}${recipe.html}\n`);
}

/* ------------------------------ registry ------------------------------ */

const registryRecipes = recipes.map((recipe) => {
  const category = categoryById.get(recipe.category);
  return {
    id: recipe.id,
    name: recipe.name,
    category: recipe.category,
    categoryLabel: category.label,
    folder: recipe.folder,
    readme: recipe.readme,
    style: recipe.style,
    script: recipe.script,
    hint: recipe.hint || '',
    size: recipe.size,
    summary: recipe.summary,
    bestFor: recipe.bestFor,
    tags: recipe.tags,
    needsJs: recipe.needsJs,
    dependencies: {
      ...recipeDependencies(recipe),
      note: 'motion/tokens.css 会自动 @import 同目录的 spring-tokens.css。',
    },
    snippet: `snippets/${recipe.id}.html`,
    preview: `index.html#${recipe.id}`,
    html: recipe.html,
    params: recipe.params,
    extras: recipe.extras || [],
    visual: recipe.visual || null,
    a11y: recipe.a11y,
    reducedMotion: recipe.reduced,
    source: recipe.source,
  };
});

const registry = {
  schemaVersion: 1,
  name: catalogMeta.name,
  englishName: catalogMeta.englishName,
  version: catalogMeta.version,
  updated: catalogMeta.updated,
  description: catalogMeta.description,
  generatedBy: 'tools/build.mjs',
  counts: {
    recipes: recipes.length,
    categories: categories.length,
    jsRecipes: jsCount,
    cssOnlyRecipes: recipes.length - jsCount,
    springs: springs.springs.length,
    easings: easing.easings.length,
    durations: easing.durations.length,
  },
  usage: {
    styles: ['motion/tokens.css', 'motion/motion.css'],
    script: 'motion/motion.js',
    dependencies: '每个配方实际需要的全部文件见该配方的 dependencies.css / dependencies.js,顺序即引入顺序。',
    scriptNote: '纯 CSS 配方不需要 motion.js;带专属 style.css / script.js 的奇想配方会额外列出。脚本用 defer 加载。',
    theme: '默认浅色。给 <html> 或任意祖先设置 data-theme="dark" 即可切到内置深色变量。主题开关配方需要在 <html> 上切换 data-theme。',
    reduceMotion: '所有配方都处理了 prefers-reduced-motion: reduce。',
    steps: [
      '按 category / tags / bestFor 在 recipes 中选型,记住 id。',
      '按该配方的 dependencies.css 与 dependencies.js 顺序引入(基础 CSS + 需要时 motion.js + 可选专属 style.css / script.js)。',
      '把 html 原样放进页面,或复制 snippets/<id>.html。',
      '用 params 里的 CSS 变量调整颜色、尺寸;不要改配色以外的结构。',
      '同一页面重复使用含 id 的配方时,先改成唯一的 id 并同步 aria-controls / data-ml-expand-open。',
    ],
  },
  tokens: {
    springs: 'tokens/material-springs.json',
    springCurves: 'tokens/spring-curves.json',
    easingAndDuration: 'tokens/material-easing-duration.json',
    css: 'motion/tokens.css',
    springCss: 'motion/spring-tokens.css',
    note: 'springs 是官方原始参数;springCurves 的 durationMs / linear 是本库派生的 Web 等效值。',
  },
  references: {
    gallery: 'index.html',
    materialSpec: 'material.html',
    materialSpecMarkdown: 'docs/material-motion.md',
    aiIndex: 'AI-INDEX.md',
    contentSource: '动效/',
    howToAdd: '动效/README.md',
    sourcesAndLicenses: 'docs/sources-and-licenses.md',
    verification: 'docs/verification.md',
  },
  categories: categories.map((category) => ({
    id: category.id,
    index: category.index,
    label: category.label,
    en: category.en,
    tagline: category.tagline,
    description: category.description,
    folder: category.dir,
    count: recipesByCategory.get(category.id).length,
  })),
  recipes: registryRecipes,
};

write('registry.json', `${JSON.stringify(registry, null, 2)}\n`);

/* ------------------------------ gallery ------------------------------ */

function renderCard(recipe) {
  const hint = recipe.hint ? `<p class="recipe__hint">${esc(recipe.hint)}</p>` : '';
  const badge = recipe.needsJs ? 'CSS + JS' : 'CSS only';
  const badgeClass = recipe.needsJs ? 'recipe__badge recipe__badge--js' : 'recipe__badge';
  const params = recipe.params
    .map(
      (param) =>
        `<li><code>${esc(param.name)}</code><span class="param-list__default">${esc(param.default)}</span><p>${esc(param.desc)}</p></li>`,
    )
    .join('');
  const extras = recipe.extras && recipe.extras.length
    ? `<ul class="recipe__extras">${recipe.extras.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`
    : '';
  const deps = [...recipe.dependencies.css, ...recipe.dependencies.js].join(' + ');

  return `<article class="recipe recipe--${recipe.size} recipe--${recipe.category}" id="${recipe.id}" data-recipe="${recipe.id}" data-category="${recipe.category}">
  <div class="recipe__stage">
    ${hint}
    ${recipe.html}
  </div>
  <div class="recipe__body">
    <div class="recipe__meta">
      <code class="recipe__id">${recipe.id}</code>
      <span class="${badgeClass}">${badge}</span>
    </div>
    <h3 class="recipe__name">${esc(recipe.name)}</h3>
    <p class="recipe__summary">${esc(recipe.summary)}</p>
    <div class="recipe__actions">
      <button class="g-copy" type="button" data-copy-recipe="${recipe.id}" aria-label="复制${escAttr(recipe.name)}的 HTML 片段">复制代码</button>
      <details class="recipe__details">
        <summary>参数与代码</summary>
        <div class="recipe__details-body">
          <p class="recipe__deps"><span>依赖</span> ${esc(deps)}</p>
          <pre class="code-block" tabindex="0"><code id="code-${recipe.id}">${esc(recipe.html)}</code></pre>
          <ul class="param-list">${params}</ul>
          ${extras}
          <p class="recipe__source">${esc(recipe.source)}</p>
        </div>
      </details>
    </div>
  </div>
</article>`;
}

function renderCategory(category) {
  const items = recipesByCategory.get(category.id);
  return `<section class="cat cat--${category.id}" id="cat-${category.id}" data-category="${category.id}" aria-labelledby="cat-title-${category.id}">
  <header class="cat__head">
    <span class="cat__index" aria-hidden="true">${category.index}</span>
    <div class="cat__intro">
      <p class="cat__en">${esc(category.en)}</p>
      <h2 class="cat__title" id="cat-title-${category.id}">${esc(category.tagline)}</h2>
      <p class="cat__desc">${esc(category.description)}</p>
    </div>
    <span class="cat__count"><strong>${String(items.length).padStart(2, '0')}</strong> 个配方</span>
  </header>
  <div class="recipe-grid">
    ${items.map(renderCard).join('\n    ')}
  </div>
</section>`;
}

const chips = categories
  .map(
    (category) =>
      `<button class="g-chip" type="button" data-filter="${category.id}" aria-pressed="false">${esc(category.label)} <span>${recipesByCategory.get(category.id).length}</span></button>`,
  )
  .join('\n          ');

function fill(template, replacements) {
  let output = template;
  for (const [key, value] of Object.entries(replacements)) {
    output = output.replaceAll(`{{${key}}}`, String(value));
  }
  const left = [...output.matchAll(/\{\{([A-Z0-9_]+)\}\}/g)].map((match) => match[1]);
  if (left.length) throw new Error(`模板里还有未替换的占位符: ${[...new Set(left)].join(', ')}`);
  return output;
}

const heroCurve = curveById.get('expressive-default-spatial');
const recipeStyles = recipes
  .filter((recipe) => recipe.style)
  .map((recipe) => `  <link rel="stylesheet" href="${escAttr(recipe.style)}">`)
  .join('\n');
const recipeScripts = recipes
  .filter((recipe) => recipe.script)
  .map((recipe) => `  <script src="${escAttr(recipe.script)}" defer></script>`)
  .join('\n');
const galleryHtml = fill(read('src/gallery.template.html'), {
  VERSION: catalogMeta.version,
  UPDATED: catalogMeta.updated,
  SUN_ICON: themeIcons.sun,
  MOON_ICON: themeIcons.moon,
  TOTAL_RECIPES: recipes.length,
  TOTAL_CATEGORIES: categories.length,
  TOTAL_SPRINGS: springs.springs.length,
  TOTAL_EASINGS: easing.easings.length,
  TOTAL_DURATIONS: easing.durations.length,
  HERO_MS: `${heroCurve.durationMs}ms`,
  RECIPE_STYLES: recipeStyles,
  RECIPE_SCRIPTS: recipeScripts,
  CATEGORY_CHIPS: chips,
  CATALOG: categories.map(renderCategory).join('\n\n'),
});
write('index.html', galleryHtml);

/* ------------------------------ material.html ------------------------------ */

function renderSpringCell(curve) {
  const overshoot = curve.overshootPercent > 0 ? `过冲 ${curve.overshootPercent}%` : '不过冲';
  return `<td>
              <div class="g-token-cell">
                <span class="g-pill">damping ${curve.dampingRatio.toFixed(1)}</span>
                <span class="g-pill">stiffness ${curve.stiffness}</span>
                <span class="g-derive">Web 派生 ${curve.durationMs}ms · ${overshoot}</span>
              </div>
            </td>`;
}

function renderSpringTable(scheme) {
  const schemeMeta = springs.schemes.find((item) => item.id === scheme.id);
  const rows = springs.speeds
    .map((speed) => {
      const spatial = curves.curves.find(
        (curve) => curve.scheme === scheme.id && curve.speed === speed.id && curve.type === 'spatial',
      );
      const effects = curves.curves.find(
        (curve) => curve.scheme === scheme.id && curve.speed === speed.id && curve.type === 'effects',
      );
      return `<tr>
            <th scope="row">
              <span class="g-speed">${speed.label}</span>
              <small>${esc(speed.useCase)}</small>
            </th>
            ${renderSpringCell(spatial)}
            ${renderSpringCell(effects)}
          </tr>`;
    })
    .join('\n          ');

  return `<div class="g-spec-card g-spring-card">
        <div class="g-spec-card__head">
          <h3>${schemeMeta.label}</h3>
          <span>${esc(schemeMeta.summary)}</span>
        </div>
        <div class="g-table-scroll">
          <table class="g-table g-table--springs">
            <thead>
              <tr>
                <th scope="col">速度</th>
                <th scope="col">Spatial · 空间 <small>damping / stiffness</small></th>
                <th scope="col">Effects · 效果 <small>damping / stiffness</small></th>
              </tr>
            </thead>
            <tbody>
          ${rows}
            </tbody>
          </table>
        </div>
      </div>`;
}

const springTables = springs.schemes.map(renderSpringTable).join('\n      ');

const easingRows = easing.easings
  .map(
    (item) => `<tr>
              <th scope="row">
                <code>${item.cssVar}</code>
                <small>${item.materialToken}</small>
              </th>
              <td><code>${item.value}</code></td>
              <td>${esc(item.use)}</td>
            </tr>`,
  )
  .join('\n              ');

const durationGrid = `<div class="g-duration-grid">
          ${easing.durations
            .map(
              (item) =>
                `<div class="g-duration"><span>${item.id}</span><strong>${item.ms}<small>ms</small></strong><code>${item.cssVar}</code></div>`,
            )
            .join('\n          ')}
        </div>`;

const materialHtml = fill(read('src/material.template.html'), {
  VERSION: catalogMeta.version,
  UPDATED: catalogMeta.updated,
  SUN_ICON: themeIcons.sun,
  MOON_ICON: themeIcons.moon,
  TOTAL_SPRINGS: springs.springs.length,
  TOTAL_EASINGS: easing.easings.length,
  TOTAL_DURATIONS: easing.durations.length,
  SPRING_TABLES: springTables,
  EASING_ROWS: easingRows,
  DURATION_GRID: durationGrid,
});
write('material.html', materialHtml);

/* ------------------------------ AI-INDEX.md ------------------------------ */

const aiLines = [];
aiLines.push('# AI-INDEX · 动效库复用指引');
aiLines.push('');
aiLines.push(`> 给人看的预览: [index.html](index.html)。机器可读索引: [registry.json](registry.json)。规范来源: [docs/material-motion.md](docs/material-motion.md)。版本 v${catalogMeta.version},更新于 ${catalogMeta.updated}。`);
aiLines.push('');
aiLines.push('## 内容源:扫描 动效/ 文件夹');
aiLines.push('');
aiLines.push('从 v1.1.0 起,唯一内容源是 `动效/` 文件夹,不是任何手写的 catalog 数组:');
aiLines.push('');
aiLines.push('- `动效/<分类>/` —— **文件夹名就是分类显示名**(加载、按钮、主题、界面切换、音乐播放器、奇想)。分类可选的 `分类.json` 里放 `id` / `en` / `order` / `tagline` / `description`。');
aiLines.push('- `动效/<分类>/<动效 id>/` —— 一个动效一个文件夹,文件夹名就是 `id`(小写英文 slug)。里面必须有 `motion.json` 与 `demo.html`,建议有 `README.md`(详细解释),还可以有专属的 `style.css` 与 `script.js`。');
aiLines.push('- 以 `.` 或 `_` 开头的文件夹会被忽略(可做模板/草稿)。`node tools/build.mjs` 会扫描文件夹并重建全部索引与页面;`node tools/serve.mjs` 会监听改动并自动重建 + 让已打开的预览页自动刷新。');
aiLines.push('- 每个配方的 `registry.json` 条目里都有 `folder`、`readme` 与准确的 `dependencies.css` / `dependencies.js`,照顺序引入即可。');
aiLines.push('- 有真实预览的配方在 `registry.json` 里还有 `visual` 字段:`visual.poster` 是封面截图,`visual.storyboard` 是带动作说明的关键帧分镜,`visual.frames` 列出每一帧的标签与说明。文件在 `动效/<分类>/<id>/preview/` 下;把新动效的预览放进该目录(可选 `manifest.json`)即可被扫描器收录。AI 通过插件查阅时,`motion_preview` 与 `motion_get` 会把这两张图作为图像直接返回,不只是文字摘要。');
aiLines.push('');
aiLines.push('## 先读这里(给 AI 的 4 步)');
aiLines.push('');
aiLines.push('1. **选型**:在下面的速查表按需求/关键词找配方 `id`;更细的 `tags`、`bestFor`、`params` 在 `registry.json` 的 `recipes[]` 里,或直接打开 `动效/<分类>/<id>/README.md`。');
aiLines.push('2. **引入依赖**:按该配方的 `dependencies.css` / `dependencies.js` 顺序引入。日常配方通常只需要 `motion/tokens.css` + `motion/motion.css`,需要交互时再加 `motion/motion.js(defer)`;奇想配方可能额外需要 `动效/奇想/<id>/style.css` 与 `script.js`。`tokens.css` 会自动引入 `spring-tokens.css`。');
aiLines.push('3. **复制片段**:把 `registry.json` 里该配方的 `html`,或 `snippets/<id>.html` 的正文,原样放进页面。示例内容(文案、图标)可按需替换,保留 `class`、`data-ml-*`、`aria-*` 与 `role`。');
aiLines.push('4. **微调**:只通过 `params` 里的 CSS 变量改颜色、尺寸、时长。需要新动效时优先组合已有配方,而不是重写。');
aiLines.push('');
aiLines.push('```html');
aiLines.push('<link rel="stylesheet" href="motion/tokens.css">');
aiLines.push('<link rel="stylesheet" href="motion/motion.css">');
aiLines.push('<script src="motion/motion.js" defer></script>');
aiLines.push('```');
aiLines.push('');
aiLines.push('**重要约定**');
aiLines.push('');
aiLines.push('- 类名都以 `ml-` 开头;唯一通用名是脚本生成的 `.ml-ripple`。');
aiLines.push('- 默认浅色;在 `<html>`(或任意祖先)设置 `data-theme="dark"` 可启用内置深色变量。使用主题开关时,脚本会在 `<html>` 上切换这个属性。');
aiLines.push('- 想持久化主题:在任意一个 `[data-ml-theme-toggle]` 上加 `data-ml-theme-persist`;脚本读写 `localStorage["ml-theme"]`。首屏不闪请参照 `index.html` 在 `<head>` 里先读这个键。');
aiLines.push('- 改内容去 `动效/<分类>/<id>/`(motion.json / demo.html / README.md / style.css / script.js),不要手改 `motion/motion.css` 等运行时或生成物;`motion/spring-tokens.css`、`tokens/spring-curves.json`、`index.html`、`material.html`、`registry.json`、`snippets/`、`AI-INDEX.md` 由脚本生成。');
aiLines.push('- 所有配方都处理了 `prefers-reduced-motion: reduce`;不要删掉那段 CSS。');
aiLines.push('- 同一页重复使用带 `id` 的配方(标签页、卡片展开)时,必须把 id 改成唯一值,并同步 `aria-controls` / `aria-labelledby` / `data-ml-expand-open`。');
aiLines.push('- 本库没有音频播放功能:音乐播放器配方里的播放/暂停是视觉与状态演示,进度由脚本按 `data-ml-duration` 模拟。接真实音频时在 audio 事件里同步 `data-ml-playing` 与 `--ml-player-fill`。');
aiLines.push('- 官方参数请引用 `tokens/material-springs.json` 与 `tokens/material-easing-duration.json`;`tokens/spring-curves.json` 的 `durationMs` 与 `linear` 是派生值,不要把派生值说成 Google 官方数据。');
aiLines.push('');
aiLines.push('## 配方速查表');
aiLines.push('');
aiLines.push('| # | 分类 | id | 名称 | 典型场景 | 依赖 |');
aiLines.push('| --- | --- | --- | --- | --- | --- |');
recipes.forEach((recipe, index) => {
  const category = categoryById.get(recipe.category);
  aiLines.push(
    `| ${String(index + 1).padStart(2, '0')} | ${category.label} | \`${recipe.id}\` | ${recipe.name} | ${recipe.bestFor[0]} | ${recipe.needsJs ? 'CSS + JS' : 'CSS only'} |`,
  );
});
aiLines.push('');
aiLines.push('## 配方详情(含可复制片段)');
aiLines.push('');
for (const category of categories) {
  aiLines.push(`### ${category.index} · ${category.label} ${category.en}`);
  aiLines.push('');
  aiLines.push(`> ${category.description}`);
  aiLines.push('');
  for (const recipe of recipesByCategory.get(category.id)) {
    aiLines.push(`#### \`${recipe.id}\` — ${recipe.name}`);
    aiLines.push('');
    aiLines.push(recipe.summary);
    aiLines.push('');
    aiLines.push(`- **何时用**:${recipe.bestFor.join(';')}`);
    aiLines.push(`- **关键词**:${recipe.tags.join('、')}`);
    aiLines.push(`- **依赖(按顺序)**:${[...recipe.dependencies.css, ...recipe.dependencies.js].join(' + ')}`);
    aiLines.push(`- **源文件夹**:[\`${recipe.folder}/\`](${encodeURI(recipe.folder)}/README.md)${recipe.readme ? '' : '(暂无 README)'}`);
    aiLines.push(`- **片段文件**:[snippets/${recipe.id}.html](snippets/${recipe.id}.html) · 预览:[index.html#${recipe.id}](index.html#${recipe.id})`);
    if (recipe.visual) {
      const posterLink = `[封面图](${encodeURI(recipe.visual.poster)})`;
      const storyLink = recipe.visual.storyboard ? ` · [关键帧分镜](${encodeURI(recipe.visual.storyboard)})` : '';
      aiLines.push(`- **视觉预览(真实截图)**:${posterLink}${storyLink} · 共 ${recipe.visual.frames.length} 帧`);
    }
    aiLines.push('');
    aiLines.push('```html');
    aiLines.push(recipe.html);
    aiLines.push('```');
    aiLines.push('');
    aiLines.push(`- **可调参数**:${recipe.params.map((param) => `\`${param.name}\`(默认 \`${param.default}\`):${param.desc}`).join(';')}`);
    aiLines.push(`- **无障碍**:${recipe.a11y}`);
    aiLines.push(`- **减弱动效**:${recipe.reduced}`);
    if (recipe.extras && recipe.extras.length) {
      aiLines.push(`- **补充说明**:${recipe.extras.join(' ')}`);
    }
    aiLines.push(`- **来源说明**:${recipe.source}`);
    aiLines.push('');
  }
}
aiLines.push('## 相关文件');
aiLines.push('');
aiLines.push('| 文件 | 作用 |');
aiLines.push('| --- | --- |');
aiLines.push('| [index.html](index.html) | 可交互的画廊,可筛选、复制代码、切换主题。 |');
aiLines.push('| [material.html](material.html) | Material 规范的可视化速查页。 |');
aiLines.push('| [registry.json](registry.json) | 机器可读的完整索引,包含全部 html、参数、a11y 与来源。 |');
aiLines.push('| [motion/tokens.css](motion/tokens.css) | 缓动、时长、浅深色调色板;引入 spring-tokens.css。 |');
aiLines.push('| [motion/spring-tokens.css](motion/spring-tokens.css) | 自动生成的 12 组弹簧 `--ml-spring-*-ease` 与 `-duration`。 |');
aiLines.push('| [motion/motion.css](motion/motion.css) | 全部组件样式与减弱动效规则。 |');
aiLines.push('| [motion/motion.js](motion/motion.js) | 交互运行时;暴露 `window.MotionLibrary`。 |');
aiLines.push('| [动效/README.md](动效/README.md) | 文件夹内容源说明:新增一个自己的动效文件夹要放什么。 |');
aiLines.push('| [动效/奇想/](动效/奇想/) | 奇想分类:原创实验动效,每个文件夹自带 README、样式与脚本。 |');
aiLines.push('| [docs/material-motion.md](docs/material-motion.md) | Material 动效术语、参数、派生方法与来源的 Markdown 说明。 |');
aiLines.push('| [docs/sources-and-licenses.md](docs/sources-and-licenses.md) | 来源、提交号、Apache-2.0 许可与使用边界。 |');
aiLines.push('');
aiLines.push('### JS 扩展点(可选)');
aiLines.push('');
aiLines.push('`window.MotionLibrary` 提供:');
aiLines.push('');
aiLines.push('- `MotionLibrary.spring("expressive-default-spatial")`:返回 `{ duration, easing }`,可直接传给 Web Animations API(`el.animate(..., { ...MotionLibrary.spring(...) })`)。');
aiLines.push('- `MotionLibrary.refresh(scope)`:为动态插入的 `[data-ml-tabs]` / `[data-ml-player]` 初始化交互(其余交互使用事件委托,不需要刷新)。');
aiLines.push('- `MotionLibrary.prefersReducedMotion()`:当前是否处于减弱动效模式。');
aiLines.push('- `MotionLibrary.version`:运行时版本。');
aiLines.push('');
aiLines.push('```js');
aiLines.push('const spec = MotionLibrary.spring("expressive-default-spatial");');
aiLines.push('card.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], spec);');
aiLines.push('```');
aiLines.push('');

write('AI-INDEX.md', `${aiLines.join('\n')}\n`);

/* ------------------------------ 汇总 ------------------------------ */

console.log(`已生成 registry.json、index.html、material.html、AI-INDEX.md 与 ${recipes.length} 个 snippets`);
console.log(`配方 ${recipes.length} 个(${jsCount} 个需要 JS,${recipes.length - jsCount} 个纯 CSS),分类 ${categories.length} 个,弹簧 ${springs.springs.length} 组`);
