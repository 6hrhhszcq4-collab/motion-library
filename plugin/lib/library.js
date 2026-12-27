// 动效库的宿主侧读写层：读取 registry.json、组装面板数据、提供三个 AI 操作的实现。
// 这里不依赖 DSH 的任何包，方便独立测试；插件入口 index.js 只负责注册。
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';

const RECIPE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CATEGORY_LABEL = /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,23}$/u;
const SIZES = new Set(['sm', 'md', 'lg']);
const MAX_DEMO = 300000;
const MAX_CODE = 200000;
const MAX_README = 120000;
const GENERATED_FILES = ['registry.json', 'index.html', 'material.html', 'AI-INDEX.md'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class MotionLibraryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MotionLibraryError';
  }
}

const normalize = (value) => String(value || '').trim().toLowerCase();

function requiredText(value, field, max) {
  if (typeof value !== 'string' || !value.trim()) throw new MotionLibraryError(`缺少必填字段 ${field}。`);
  const text = value.trim();
  if (text.length > max) throw new MotionLibraryError(`${field} 过长（上限 ${max} 字符）。`);
  return text;
}

function optionalText(value, field, max) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new MotionLibraryError(`${field} 必须是字符串。`);
  const text = value.trim();
  if (text.length > max) throw new MotionLibraryError(`${field} 过长（上限 ${max} 字符）。`);
  return text;
}

function stringList(value, field, maxItems = 24) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new MotionLibraryError(`${field} 必须是字符串数组。`);
  if (value.length > maxItems) throw new MotionLibraryError(`${field} 最多 ${maxItems} 项。`);
  return value.map((item) => String(item).trim()).filter(Boolean).slice(0, maxItems);
}

function paramList(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new MotionLibraryError('params 必须是 { name, default, desc } 数组。');
  if (value.length > 24) throw new MotionLibraryError('params 最多 24 项。');
  return value.map((item, index) => {
    if (!item || typeof item !== 'object') throw new MotionLibraryError(`params[${index}] 必须是对象。`);
    return {
      name: String(item.name ?? '').trim().slice(0, 120),
      default: String(item.default ?? '').trim().slice(0, 200),
      desc: String(item.desc ?? '').trim().slice(0, 300),
    };
  }).filter((item) => item.name);
}

function asLimit(value, fallback = 10) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(1, Math.min(30, Math.trunc(number)));
}

function summarizeProcess(result) {
  const text = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();
  return text.length > 1800 ? text.slice(-1800) : text || `退出码 ${result.code}`;
}

function defaultReadme(meta) {
  const params = meta.params.length
    ? `\n## 可调参数\n\n${meta.params.map((p) => `- \`${p.name}\`（默认 \`${p.default}\`）：${p.desc}`).join('\n')}\n`
    : '';
  return [
    `# ${meta.name}`,
    '',
    `> \`${meta.id}\` · ${meta.categoryLabel}`,
    '',
    meta.summary,
    '',
    '## 怎么用',
    '',
    '把 `demo.html` 放进页面，并按 `registry.json` 里该配方的 `dependencies` 引入对应 CSS / JS。',
    '',
    '```html',
    meta.demoHtml,
    '```',
    params,
    '## 无障碍与减弱动效',
    '',
    meta.a11y,
    '',
    meta.reduced,
    '',
    '## 来源',
    '',
    meta.source,
    '',
  ].join('\n');
}

/**
 * @param {{ root: string }} options
 */
export function createLibraryService({ root }) {
  const libraryRoot = path.resolve(root);
  const registryFile = path.join(libraryRoot, 'registry.json');
  const libraryDir = path.join(libraryRoot, '动效');
  const toolsDir = path.join(libraryRoot, 'tools');
  let queue = Promise.resolve();

  function ensureRoot() {
    if (!fs.existsSync(registryFile)) {
      throw new MotionLibraryError(`找不到动效库索引：${registryFile}。请检查插件配置 libraryRoot，或先在动效库目录运行 node tools/build.mjs。`);
    }
    if (!fs.existsSync(libraryDir)) {
      throw new MotionLibraryError(`找不到动效内容源目录：${libraryDir}。`);
    }
  }

  function readRegistry() {
    ensureRoot();
    try {
      const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
      if (!registry || !Array.isArray(registry.recipes) || !Array.isArray(registry.categories)) {
        throw new Error('registry.json 缺少 recipes / categories 数组');
      }
      return registry;
    } catch (error) {
      throw new MotionLibraryError(`registry.json 无法读取：${error instanceof Error ? error.message : String(error)}`);
    }
  }

  function revision() {
    ensureRoot();
    const stat = fs.statSync(registryFile);
    return `"${stat.mtimeMs.toString(36)}-${stat.size.toString(36)}"`;
  }

  function readAsset(rel) {
    try {
      return fs.readFileSync(path.join(libraryRoot, rel), 'utf8');
    } catch {
      return '';
    }
  }

  /** 面板需要的全部静态资源。tokens.css 的 @import 在数据里内联处理，避免 srcdoc 的相对路径失效。 */
  function collectAssets(registry) {
    const assets = {};
    const want = new Set(['assets/gallery.css', 'motion/tokens.css']);
    for (const recipe of registry.recipes) {
      for (const rel of [...(recipe.dependencies?.css || []), ...(recipe.dependencies?.js || [])]) want.add(rel);
    }
    const springCss = readAsset('motion/spring-tokens.css');
    for (const rel of want) {
      let text = readAsset(rel);
      if (rel === 'motion/tokens.css') {
        text = text.replace(/@import\s+url\((["'])\.\/spring-tokens\.css\1\)\s*;?/g, springCss);
      }
      assets[rel] = text;
    }
    return assets;
  }

  function getData() {
    const registry = readRegistry();
    return {
      ok: true,
      revision: revision(),
      root: libraryRoot,
      name: registry.name,
      englishName: registry.englishName,
      version: registry.version,
      updated: registry.updated,
      counts: registry.counts,
      categories: registry.categories,
      recipes: registry.recipes,
      assets: collectAssets(registry),
    };
  }

  function search(args = {}) {
    const registry = readRegistry();
    const query = normalize(args.query);
    const categoryArg = normalize(args.category);
    const limit = asLimit(args.limit, 10);
    const categoryMap = new Map(registry.categories.map((c) => [c.id, c]));
    let pool = registry.recipes;

    if (categoryArg) {
      const hits = registry.categories.filter((c) => {
        const names = [c.id, c.label, c.en].map(normalize).filter(Boolean);
        return names.some((name) => name === categoryArg || name.includes(categoryArg));
      });
      const ids = new Set(hits.map((c) => c.id));
      pool = pool.filter((r) => ids.has(r.category));
    }

    const tokens = query.split(/\s+/).filter(Boolean);
    if (tokens.length) {
      pool = pool.filter((r) => {
        const hay = [r.id, r.name, r.summary, r.categoryLabel, ...(r.tags || []), ...(r.bestFor || [])]
          .join(' ').toLowerCase();
        return tokens.every((token) => hay.includes(token));
      });
    }

    const score = (r) => {
      if (!tokens.length) return 0;
      let total = 0;
      for (const token of tokens) {
        if (normalize(r.id) === token || normalize(r.name) === token) total += 100;
        if (normalize(r.id).includes(token)) total += 20;
        if (normalize(r.name).includes(token)) total += 12;
        if ((r.tags || []).some((tag) => normalize(tag) === token)) total += 8;
        else if ((r.tags || []).some((tag) => normalize(tag).includes(token))) total += 3;
        if ((r.bestFor || []).some((use) => normalize(use).includes(token))) total += 2;
        if (normalize(r.summary).includes(token)) total += 1;
      }
      return total;
    };

    const sorted = [...pool].sort((a, b) => score(b) - score(a) || normalize(a.id).localeCompare(normalize(b.id)));
    return {
      ok: true,
      total: sorted.length,
      returned: Math.min(sorted.length, limit),
      items: sorted.slice(0, limit).map((r) => {
        const cat = categoryMap.get(r.category);
        return {
          id: r.id,
          name: r.name,
          category: r.category,
          categoryLabel: r.categoryLabel,
          en: cat?.en || '',
          summary: r.summary,
          tags: (r.tags || []).slice(0, 8),
          bestFor: (r.bestFor || []).slice(0, 3),
          size: r.size,
          needsJs: Boolean(r.needsJs),
          hasVisual: Boolean(r.visual),
        };
      }),
    };
  }

  function get(args = {}) {
    const id = requiredText(args.id, 'id', 80);
    const registry = readRegistry();
    const recipe = registry.recipes.find((r) => r.id === id);
    if (!recipe) {
      throw new MotionLibraryError(`没有找到 id 为「${id}」的动效。可以先用 motion_search 按关键词或分类查找。`);
    }
    let readmeText = '';
    if (recipe.readme) {
      try {
        readmeText = fs.readFileSync(path.join(libraryRoot, recipe.readme), 'utf8');
        if (readmeText.length > 16000) readmeText = `${readmeText.slice(0, 16000)}\n\n[README 已截断，完整内容见 ${recipe.readme}]`;
      } catch {
        readmeText = '';
      }
    }
    return { ok: true, libraryRoot, recipe: { ...recipe, readmeText } };
  }

  /** 只看外观：返回某一配方的 visual 元数据（封面、关键帧分镜与每帧说明）。 */
  function preview(args = {}) {
    const id = requiredText(args.id, 'id', 80);
    const registry = readRegistry();
    const recipe = registry.recipes.find((r) => r.id === id);
    if (!recipe) {
      throw new MotionLibraryError(`没有找到 id 为「${id}」的动效。可以先用 motion_search 按关键词或分类查找。`);
    }
    if (!recipe.visual || !recipe.visual.poster) {
      throw new MotionLibraryError(`动效「${recipe.name}」(${id}) 还没有真实预览图。可以先用 motion_get 看 HTML/CSS/JS、参数与 README，或在左侧「动效库」面板里实时预览。`);
    }
    return {
      ok: true,
      id: recipe.id,
      name: recipe.name,
      categoryLabel: recipe.categoryLabel,
      summary: recipe.summary,
      visual: recipe.visual,
    };
  }

  /** 读取 registry 已登记的预览 PNG 字节；只允许 visual.poster / visual.storyboard 指向的文件。 */
  function readVisualImage(rel) {
    if (typeof rel !== 'string' || !/^动效\/.+\/preview\/(?:poster|storyboard)\.png$/.test(rel)) {
      throw new MotionLibraryError('非法的预览图路径。');
    }
    const registry = readRegistry();
    const known = registry.recipes.some((r) => r.visual && (r.visual.poster === rel || r.visual.storyboard === rel));
    if (!known) throw new MotionLibraryError(`预览图未登记在 registry.visual 中：${rel}`);
    const abs = path.resolve(libraryRoot, rel);
    const relative = path.relative(libraryRoot, abs);
    if (relative.startsWith('..') || path.isAbsolute(relative)) throw new MotionLibraryError('预览图路径越界。');
    try {
      return fs.readFileSync(abs);
    } catch (error) {
      throw new MotionLibraryError(`读取预览图失败：${rel}（${error instanceof Error ? error.message : String(error)}）`);
    }
  }

  function runNodeScript(file, args = [], timeoutMs = 60000) {
    return new Promise((resolve) => {
      const env = { ...process.env };
      if (process.versions && process.versions.electron) env.ELECTRON_RUN_AS_NODE = '1';
      execFile(process.execPath, [file, ...args], {
        cwd: libraryRoot,
        env,
        timeout: timeoutMs,
        windowsHide: true,
        maxBuffer: 4 * 1024 * 1024,
      }, (error, stdout, stderr) => {
        resolve({
          ok: !error,
          code: error ? (error.code ?? 1) : 0,
          stdout: String(stdout || '').trim(),
          stderr: String(stderr || '').trim(),
        });
      });
    });
  }

  function snapshotGenerated() {
    const snapshot = { files: {}, snippets: {} };
    for (const rel of GENERATED_FILES) {
      const file = path.join(libraryRoot, rel);
      if (fs.existsSync(file)) snapshot.files[rel] = fs.readFileSync(file);
    }
    const snippetsDir = path.join(libraryRoot, 'snippets');
    if (fs.existsSync(snippetsDir)) {
      for (const name of fs.readdirSync(snippetsDir)) {
        if (!name.endsWith('.html')) continue;
        snapshot.snippets[name] = fs.readFileSync(path.join(snippetsDir, name));
      }
    }
    return snapshot;
  }

  function restoreGenerated(snapshot) {
    for (const [rel, bytes] of Object.entries(snapshot.files)) {
      try { fs.writeFileSync(path.join(libraryRoot, rel), bytes); } catch { /* 恢复尽力而为 */ }
    }
    const snippetsDir = path.join(libraryRoot, 'snippets');
    try {
      fs.mkdirSync(snippetsDir, { recursive: true });
      for (const name of fs.readdirSync(snippetsDir)) {
        if (name.endsWith('.html') && !Object.prototype.hasOwnProperty.call(snapshot.snippets, name)) {
          fs.rmSync(path.join(snippetsDir, name), { force: true });
        }
      }
      for (const [name, bytes] of Object.entries(snapshot.snippets)) {
        fs.writeFileSync(path.join(snippetsDir, name), bytes);
      }
    } catch { /* 恢复尽力而为 */ }
  }

  function enqueue(task) {
    const run = queue.then(task, task);
    queue = run.then(() => undefined, () => undefined);
    return run;
  }

  async function addUnsafe(args = {}) {
    const registry = readRegistry();
    const id = requiredText(args.id, 'id', 48);
    if (!RECIPE_ID.test(id)) {
      throw new MotionLibraryError('id 必须是小写英文 slug，只能含 a-z、0-9 和连字符，例如 card-flip。');
    }
    if (registry.recipes.some((r) => r.id === id)) {
      throw new MotionLibraryError(`动效 id「${id}」已经存在；请换一个 id，或先修改已有动效。`);
    }
    const name = requiredText(args.name, 'name', 80);
    const summary = requiredText(args.summary, 'summary', 400);
    const demoHtml = requiredText(args.demoHtml, 'demoHtml', MAX_DEMO);
    const css = optionalText(args.css, 'css', MAX_CODE);
    const js = optionalText(args.js, 'js', MAX_CODE);
    const hint = optionalText(args.hint, 'hint', 120);
    const a11y = optionalText(args.a11y, 'a11y', 1000) || '交互控件使用原生语义，装饰性动画对读屏隐藏。';
    const reduced = optionalText(args.reducedMotion, 'reducedMotion', 1000) || '在 prefers-reduced-motion: reduce 下直接显示最终状态。';
    const source = optionalText(args.source, 'source', 400) || '由 AI 通过 DeepSeek Harness 动效库插件导入。';
    const size = args.size === undefined || args.size === null || args.size === '' ? 'md' : String(args.size);
    if (!SIZES.has(size)) throw new MotionLibraryError("size 只能是 'sm'、'md' 或 'lg'。");
    const tags = stringList(args.tags, 'tags');
    const bestFor = stringList(args.bestFor, 'bestFor');
    const extras = stringList(args.extras, 'extras');
    const params = paramList(args.params);
    const order = args.order === undefined || args.order === null || args.order === '' ? null : Number(args.order);
    if (order !== null && !Number.isFinite(order)) throw new MotionLibraryError('order 必须是数字。');

    const categoryInput = requiredText(args.category, 'category', 24).trim();
    const existing = registry.categories.find((c) => c.id === categoryInput || c.label === categoryInput || normalize(c.en) === normalize(categoryInput));
    let categoryLabel;
    let createdCategory = false;
    if (existing) {
      categoryLabel = existing.label;
    } else {
      if (!CATEGORY_LABEL.test(categoryInput)) {
        throw new MotionLibraryError('新分类名称只能包含中英文、数字、空格、下划线和连字符，长度 1-24；不能带路径分隔符或以点 / 下划线开头。');
      }
      if (registry.categories.some((c) => normalize(c.label) === normalize(categoryInput) || normalize(c.id) === normalize(categoryInput))) {
        throw new MotionLibraryError(`分类「${categoryInput}」的名称或 id 与已有分类冲突，请换一个名字。`);
      }
      categoryLabel = categoryInput;
      createdCategory = true;
    }
    if (categoryLabel === '奇想' && (!css || !js)) {
      throw new MotionLibraryError('「奇想」分类的动效按库规则必须同时提供 css 和 js，请补齐后再导入。');
    }

    const readmeInput = optionalText(args.readme, 'readme', MAX_README);
    const meta = {
      name,
      summary,
      size,
      ...(order !== null ? { order } : {}),
      ...(hint ? { hint } : {}),
      ...(bestFor.length ? { bestFor } : {}),
      ...(tags.length ? { tags } : {}),
      needsJs: Boolean(js) || args.needsJs === true,
      ...(params.length ? { params } : {}),
      ...(extras.length ? { extras } : {}),
      a11y,
      reduced,
      source,
    };
    const readme = readmeInput
      ? `${readmeInput}\n`
      : defaultReadme({ id, name, summary, categoryLabel, demoHtml, params, a11y, reduced, source });

    const categoryDir = path.join(libraryDir, categoryLabel);
    const recipeDir = path.join(categoryDir, id);
    if (fs.existsSync(recipeDir)) {
      throw new MotionLibraryError(`目标文件夹已存在：${recipeDir}`);
    }

    const snapshot = snapshotGenerated();
    try {
      fs.mkdirSync(recipeDir, { recursive: true });
      fs.writeFileSync(path.join(recipeDir, 'motion.json'), `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
      fs.writeFileSync(path.join(recipeDir, 'demo.html'), `${demoHtml}\n`, 'utf8');
      fs.writeFileSync(path.join(recipeDir, 'README.md'), readme, 'utf8');
      if (css) fs.writeFileSync(path.join(recipeDir, 'style.css'), `${css}\n`, 'utf8');
      if (js) fs.writeFileSync(path.join(recipeDir, 'script.js'), `${js}\n`, 'utf8');

      const build = await runNodeScript(path.join(toolsDir, 'build.mjs'));
      if (!build.ok) {
        throw new MotionLibraryError(`导入已撤销：重新构建失败。\n${summarizeProcess(build)}`);
      }
      // 动效库的预览服务 (serve.mjs) 可能正在 fs.watch 同一目录：它会在我们写入后
      // 防抖 220ms 再跑一次 build，正好与紧接的 check 重叠。短暂等待并把 check
      // 重试几次，让那边的构建写完；只有持续失败才回滚。
      let check = { ok: false, stdout: '', stderr: '' };
      for (let attempt = 0; attempt < 4; attempt += 1) {
        await sleep(attempt === 0 ? 700 : 600);
        check = await runNodeScript(path.join(toolsDir, 'check.mjs'));
        if (check.ok) break;
      }
      if (!check.ok) {
        throw new MotionLibraryError(`导入已撤销：构建后的静态检查未通过。\n${summarizeProcess(check)}`);
      }

      const nextRegistry = readRegistry();
      const created = nextRegistry.recipes.find((r) => r.id === id);
      if (!created) throw new MotionLibraryError('导入已撤销：构建完成但 registry.json 里没有出现新配方。');
      const files = ['motion.json', 'demo.html', 'README.md', ...(css ? ['style.css'] : []), ...(js ? ['script.js'] : [])];
      let preview = { generated: false };
      let finalRegistry = nextRegistry;
      let finalCheckTotal = Number((/检查通过:\s*(\d+)/.exec(check.stdout) || [])[1] || 0);

      // 新动效自动跑一遍 UI 预览：隔离 harness → 自动操作控件 → 抓帧 → 拼分镜 → 重建/校验。
      // 预览是增强项；失败不撤销已经通过的导入，而是清理半成品、返回 preview.error。
      try {
        const captureScript = path.join(toolsDir, 'capture-previews.mjs');
        if (!fs.existsSync(captureScript)) throw new Error('找不到 tools/capture-previews.mjs');
        const capture = await runNodeScript(captureScript, [`--only=${id}`, '--auto'], 180000);
        if (!capture.ok) throw new Error(`自动 UI 预览生成失败：\n${summarizeProcess(capture)}`);
        const rebuilt = await runNodeScript(path.join(toolsDir, 'build.mjs'));
        if (!rebuilt.ok) throw new Error(`自动预览后的重建失败：\n${summarizeProcess(rebuilt)}`);
        let recheck = { ok: false, stdout: '', stderr: '' };
        for (let attempt = 0; attempt < 3; attempt += 1) {
          await sleep(attempt === 0 ? 350 : 500);
          recheck = await runNodeScript(path.join(toolsDir, 'check.mjs'));
          if (recheck.ok) break;
        }
        if (!recheck.ok) throw new Error(`自动预览后的静态检查未通过：\n${summarizeProcess(recheck)}`);
        finalRegistry = readRegistry();
        const refreshed = finalRegistry.recipes.find((r) => r.id === id);
        if (!refreshed?.visual?.poster) throw new Error('自动预览已运行，但新配方的 registry.visual 仍为空。');
        finalCheckTotal = Number((/检查通过:\s*(\d+)/.exec(recheck.stdout) || [])[1] || finalCheckTotal);
        preview = {
          generated: true,
          poster: refreshed.visual.poster,
          storyboard: refreshed.visual.storyboard || null,
          frames: refreshed.visual.frames?.length || 0,
          checkTotal: finalCheckTotal,
        };
        files.push('preview/poster.png', 'preview/storyboard.png', 'preview/manifest.json');
      } catch (previewError) {
        try { fs.rmSync(path.join(recipeDir, 'preview'), { recursive: true, force: true }); } catch { /* 清理尽力而为 */ }
        try { await runNodeScript(path.join(toolsDir, 'build.mjs')); } catch { /* 尽量恢复一致状态 */ }
        preview = { generated: false, error: previewError instanceof Error ? previewError.message : String(previewError) };
      }

      return {
        ok: true,
        id,
        name,
        category: categoryLabel,
        folder: path.relative(libraryRoot, recipeDir).replaceAll('\\', '/'),
        files,
        createdCategory,
        recipeCount: finalRegistry.recipes.length,
        categoryCount: finalRegistry.categories.length,
        checkTotal: preview.generated ? preview.checkTotal : finalCheckTotal,
        preview,
        message: preview.generated
          ? `已导入「${name}」（${id}）到「${categoryLabel}」分类，并自动生成真实 UI 预览：封面 + ${preview.frames} 帧关键帧分镜；重新构建、校验通过。`
          : `已导入「${name}」（${id}）到「${categoryLabel}」分类，并重新构建、校验通过；但自动 UI 预览未能生成（不影响配方本身）。`,
      };
    } catch (error) {
      try { fs.rmSync(recipeDir, { recursive: true, force: true }); } catch { /* 回滚尽力而为 */ }
      if (createdCategory) {
        try {
          if (fs.existsSync(categoryDir) && fs.readdirSync(categoryDir).length === 0) fs.rmdirSync(categoryDir);
        } catch { /* 回滚尽力而为 */ }
      }
      restoreGenerated(snapshot);
      throw error instanceof MotionLibraryError ? error : new MotionLibraryError(`导入失败，已回滚：${error instanceof Error ? error.message : String(error)}`);
    }
  }

  function add(args = {}) {
    return enqueue(() => addUnsafe(args));
  }

  return { root: libraryRoot, readRegistry, revision, getData, search, get, preview, readVisualImage, add };
}
