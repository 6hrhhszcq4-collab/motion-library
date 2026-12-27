// 扫描 动效/ 文件夹 —— 这是动效库唯一的内容源。
//   ｜动效/
//   ｜  ├─ 加载/               ← 文件夹名 = 分类显示名
//   ｜  │  ├─ 分类.json        ← 可选: id / en / order / tagline / description
//   ｜  │  └─ loader-spinner/  ← 一个动效 = 一个文件夹
//   ｜  │     ├─ motion.json   ← 元数据与说明
//   ｜  │     ├─ demo.html     ← 可直接粘贴的 HTML 片段
//   ｜  │     ├─ README.md     ← 给人 / 给 AI 的详细解释(可选但建议)
//   ｜  │     ├─ style.css     ← 可选: 该动效专属样式
//   ｜  │     └─ script.js     ← 可选: 该动效专属脚本
// 以 . 或 _ 开头的文件夹会被忽略(可用来放模板和草稿)。
import fs from 'node:fs';
import path from 'node:path';

const IGNORE = (name) => name.startsWith('.') || name.startsWith('_');
const RECIPE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_ORDER = 9999;

function readJson(file, rel) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`JSON 解析失败: ${rel} — ${error.message}`);
  }
}

function asNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function recipeDependencies(recipe) {
  const css = ['motion/tokens.css', 'motion/motion.css'];
  if (recipe.style) css.push(recipe.style);
  const js = [];
  if (recipe.needsJs) js.push('motion/motion.js');
  if (recipe.script) js.push(recipe.script);
  return { css, js };
}

export function scanLibrary(root) {
  const libraryRel = '动效';
  const libraryDir = path.join(root, libraryRel);
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(libraryDir) || !fs.statSync(libraryDir).isDirectory()) {
    throw new Error('找不到内容源文件夹: 动效/');
  }

  const categories = [];
  const recipes = [];
  const seenCategoryIds = new Set();
  const seenRecipeIds = new Set();

  const categoryEntries = fs.readdirSync(libraryDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !IGNORE(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));

  for (const categoryEntry of categoryEntries) {
    const label = categoryEntry.name;
    const categoryDir = path.join(libraryDir, label);
    const categoryRel = `${libraryRel}/${label}`;
    let categoryMeta = {};
    const categoryMetaPath = path.join(categoryDir, '分类.json');
    if (fs.existsSync(categoryMetaPath)) {
      categoryMeta = readJson(categoryMetaPath, `${categoryRel}/分类.json`);
    }
    const categoryId = String(categoryMeta.id || label);
    if (seenCategoryIds.has(categoryId)) {
      errors.push(`分类 id 重复: ${categoryId}（${categoryRel}）`);
    }
    seenCategoryIds.add(categoryId);

    const category = {
      id: categoryId,
      label,
      en: categoryMeta.en || '',
      order: asNumber(categoryMeta.order, DEFAULT_ORDER),
      tagline: categoryMeta.tagline || '',
      description: categoryMeta.description || '',
      dir: categoryRel,
      recipes: [],
    };

    const recipeEntries = fs.readdirSync(categoryDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !IGNORE(entry.name));

    for (const recipeEntry of recipeEntries) {
      const id = recipeEntry.name;
      const recipeDir = path.join(categoryDir, id);
      const recipeRel = `${categoryRel}/${id}`;
      const metaFile = path.join(recipeDir, 'motion.json');
      const demoFile = path.join(recipeDir, 'demo.html');

      if (!RECIPE_ID.test(id)) {
        errors.push(`动效文件夹名必须是小写英文 slug（a-z、0-9、-）: ${recipeRel}`);
        continue;
      }
      if (seenRecipeIds.has(id)) {
        errors.push(`动效 id 重复: ${id}（${recipeRel} 与另一个分类里的同名文件夹）`);
        continue;
      }
      if (!fs.existsSync(metaFile) || !fs.existsSync(demoFile)) {
        errors.push(`缺少 motion.json 或 demo.html: ${recipeRel}`);
        continue;
      }
      if (fs.existsSync(path.join(recipeDir, 'script.js')) && !fs.existsSync(path.join(recipeDir, 'README.md'))) {
        warnings.push(`建议补一个 README.md 来解释这个动效: ${recipeRel}`);
      }

      let meta;
      try {
        meta = readJson(metaFile, `${recipeRel}/motion.json`);
      } catch (error) {
        errors.push(error.message);
        continue;
      }

      const html = fs.readFileSync(demoFile, 'utf8').replace(/\r\n/g, '\n').trimEnd();
      if (!html.trim()) {
        errors.push(`demo.html 为空: ${recipeRel}`);
        continue;
      }
      if (typeof meta.name !== 'string' || !meta.name.trim()) {
        errors.push(`motion.json 缺少 name: ${recipeRel}`);
        continue;
      }

      const hasStyle = fs.existsSync(path.join(recipeDir, 'style.css'));
      const hasScript = fs.existsSync(path.join(recipeDir, 'script.js'));
      const hasReadme = fs.existsSync(path.join(recipeDir, 'README.md'));
      const needsJs = Boolean(meta.needsJs) || hasScript;
      // 可选的真实预览：preview/poster.png（封面）与 preview/storyboard.png（关键帧分镜）。
      // 缺失时 AI 仍可用文字/代码选型；有预览时插件会把图片作为图像内容直接交给模型。
      const previewDir = path.join(recipeDir, 'preview');
      let visual = null;
      if (fs.existsSync(path.join(previewDir, 'poster.png'))) {
        let previewManifest = {};
        try {
          previewManifest = JSON.parse(fs.readFileSync(path.join(previewDir, 'manifest.json'), 'utf8'));
        } catch (error) {
          warnings.push(`preview/manifest.json 无法解析（仍会使用 poster.png）: ${recipeRel} — ${error.message}`);
        }
        const storyboardFile = path.join(previewDir, 'storyboard.png');
        visual = {
          poster: `${recipeRel}/preview/poster.png`,
          storyboard: fs.existsSync(storyboardFile) ? `${recipeRel}/preview/storyboard.png` : null,
          posterFrame: Number.isInteger(previewManifest.poster?.frame) ? previewManifest.poster.frame : null,
          frames: Array.isArray(previewManifest.frames)
            ? previewManifest.frames.map((frame) => ({ label: String(frame?.label || ''), caption: String(frame?.caption || '') }))
            : [],
        };
      }

      const recipe = {
        ...meta,
        id,
        name: meta.name.trim(),
        summary: String(meta.summary || '').trim(),
        category: categoryId,
        categoryLabel: label,
        order: asNumber(meta.order, DEFAULT_ORDER),
        size: ['sm', 'md', 'lg'].includes(meta.size) ? meta.size : 'md',
        hint: typeof meta.hint === 'string' ? meta.hint : '',
        bestFor: Array.isArray(meta.bestFor) ? meta.bestFor : [],
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        needsJs,
        params: Array.isArray(meta.params) ? meta.params : [],
        extras: Array.isArray(meta.extras) ? meta.extras : [],
        a11y: String(meta.a11y || ''),
        reduced: String(meta.reduced || ''),
        source: String(meta.source || ''),
        html,
        folder: recipeRel,
        readme: hasReadme ? `${recipeRel}/README.md` : null,
        style: hasStyle ? `${recipeRel}/style.css` : null,
        script: hasScript ? `${recipeRel}/script.js` : null,
        dependencies: null,
        visual,
      };
      recipe.dependencies = recipeDependencies(recipe);

      if (!recipe.summary) warnings.push(`motion.json 缺少 summary，画廊卡片会没有说明: ${recipeRel}`);

      seenRecipeIds.add(id);
      category.recipes.push(recipe);
      recipes.push(recipe);
    }

    category.recipes.sort(
      (a, b) => a.order - b.order || a.name.localeCompare(b.name, 'zh-Hans-CN'),
    );
    categories.push(category);
  }

  categories.sort(
    (a, b) => a.order - b.order || a.label.localeCompare(b.label, 'zh-Hans-CN'),
  );
  categories.forEach((category, index) => {
    category.index = String(index + 1).padStart(2, '0');
    category.count = category.recipes.length;
  });

  if (!categories.length) errors.push('动效/ 下没有任何分类文件夹');

  return { libraryRel, categories, recipes, errors, warnings };
}
