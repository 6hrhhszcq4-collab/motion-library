// 动效库静态一致性检查(不启动浏览器)。
// 运行: node tools/check.mjs [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanLibrary, recipeDependencies } from './scan-library.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exists = (rel) => fs.existsSync(path.join(root, rel));
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

let total = 0;
let failed = 0;
function ok(name, condition, detail = '') {
  total += 1;
  if (!condition) {
    failed += 1;
    console.error(`FAIL  ${name}${detail ? ' :: ' + detail : ''}`);
  } else if (process.argv.includes('--verbose')) {
    console.log(`PASS  ${name}`);
  }
}

/* ------------------------------ 必需文件 ------------------------------ */
const required = [
  'README.md', 'AI-INDEX.md', 'index.html', 'material.html', 'registry.json', 'library.json',
  'motion/tokens.css', 'motion/spring-tokens.css', 'motion/motion.css', 'motion/motion.js',
  'assets/gallery.css', 'assets/gallery.js', 'assets/favicon.svg',
  'tokens/material-springs.json', 'tokens/material-easing-duration.json', 'tokens/spring-curves.json',
  'docs/material-motion.md', 'docs/sources-and-licenses.md', 'docs/verification.md',
  'docs/previews/home-light.png', 'docs/previews/home-dark.png',
  'tools/generate-tokens.mjs', 'tools/build.mjs', 'tools/scan-library.mjs', 'tools/serve.mjs',
  'tools/preview.ps1', 'tools/check.mjs',
  'src/gallery.template.html', 'src/material.template.html',
  '动效/README.md', '动效/奇想/分类.json', '动效/_模板/motion.json', '动效/_模板/demo.html',
];
for (const rel of required) ok(`必需文件存在: ${rel}`, exists(rel));
ok('旧的手写 catalog 已移除(内容源只有 动效/ 文件夹)', !exists('src/catalog.mjs'));

/* ------------------------------ 扫描内容源 ------------------------------ */
const scan = scanLibrary(root);
ok('动效/ 扫描无错误', scan.errors.length === 0, scan.errors.join(' | '));
const library = readJson('library.json');
const registry = readJson('registry.json');
const indexHtml = read('index.html');
const materialHtml = read('material.html');
const aiIndex = read('AI-INDEX.md');
const recipes = scan.recipes;
const categories = scan.categories;
const categoryById = new Map(categories.map((category) => [category.id, category]));
const recipesByCategory = new Map(categories.map((category) => [category.id, recipes.filter((recipe) => recipe.category === category.id)]));

ok('扫描到至少 25 个动效 / 6 个分类', recipes.length >= 25 && categories.length >= 6, `${recipes.length} / ${categories.length}`);
ok('奇想分类存在且文件夹名就是分类名', categories.some((category) => category.label === '奇想' && category.id === 'playground'));
ok('奇想分类保留至少 9 个原创实验', (recipesByCategory.get('playground')?.length ?? 0) >= 9, String(recipesByCategory.get('playground')?.length));
const expectedPlayground = ['tri-shard', 'tri-emblem', 'jelly-grid', 'type-flip', 'tape-peel', 'dither-dissolve', 'tui-dissolve', 'pendulum-wave', 'pendulum-switch'];
const presentPlayground = new Set(recipesByCategory.get('playground')?.map((r) => r.id) || []);
ok('奇想 9 个基线动效 id 仍在（之后可继续新增）', expectedPlayground.every((id) => presentPlayground.has(id)));
ok('原有 5 个分类保留至少 16 个日常配方', categories.filter((c) => c.id !== 'playground').reduce((sum, c) => sum + c.recipes.length, 0) >= 16);
ok('所有动效 id 唯一', new Set(recipes.map((r) => r.id)).size === recipes.length);
ok('所有分类至少有一个动效', categories.every((c) => c.recipes.length > 0));
ok('每个动效文件夹都有 README.md', recipes.every((r) => r.readme && exists(r.readme)));
ok('模板文件夹 _模板 未被扫描', !recipes.some((r) => r.id === '_模板' || r.folder.includes('_模板')));
ok('所有新增奇想动效都有专属脚本和样式', recipes.filter((r) => r.category === 'playground').every((r) => r.style && r.script && exists(r.style) && exists(r.script)));
ok('分类文件夹名 = 显示名', categories.every((c) => c.dir === `动效/${c.label}` && fs.statSync(path.join(root, c.dir)).isDirectory()));
ok('分类 id 唯一', new Set(categories.map((c) => c.id)).size === categories.length);
const exp = categories.find((c) => c.id === 'playground');
ok('奇想分类元数据来自 分类.json 且 name 由文件夹提供', exp && exp.en === 'Playground' && exp.order === 6 && exp.dir === '动效/奇想');

// 所有动效文件夹里的经典脚本语法有效
const scriptFiles = ['motion/motion.js', 'assets/gallery.js', ...recipes.map((r) => r.script).filter(Boolean)];
for (const rel of scriptFiles) {
  let valid = true;
  let message = '';
  try { new Function(read(rel)); } catch (error) { valid = false; message = error.message; }
  ok(`脚本语法有效: ${rel}`, valid, message);
}

/* ------------------------------ 官方弹簧参数 ------------------------------ */
const springs = readJson('tokens/material-springs.json');
const curves = readJson('tokens/spring-curves.json');
const easing = readJson('tokens/material-easing-duration.json');
const tokensCss = read('motion/tokens.css');
const springCss = read('motion/spring-tokens.css');

const EXPECTED = {
  'expressive-fast-spatial': [0.6, 800], 'expressive-fast-effects': [1.0, 3800],
  'expressive-default-spatial': [0.8, 380], 'expressive-default-effects': [1.0, 1600],
  'expressive-slow-spatial': [0.8, 200], 'expressive-slow-effects': [1.0, 800],
  'standard-fast-spatial': [0.9, 1400], 'standard-fast-effects': [1.0, 3800],
  'standard-default-spatial': [0.9, 700], 'standard-default-effects': [1.0, 1600],
  'standard-slow-spatial': [0.9, 300], 'standard-slow-effects': [1.0, 800],
};
ok('官方弹簧共 12 组 / 两套方案 / 3 速度 × 2 类型', springs.springs.length === 12 && springs.schemes.length === 2 && springs.speeds.length === 3 && springs.types.length === 2);
for (const spring of springs.springs) {
  const expected = EXPECTED[spring.id];
  ok(`官方弹簧参数未漂移: ${spring.id}`, Boolean(expected) && spring.damping === expected[0] && spring.stiffness === expected[1], JSON.stringify([spring.damping, spring.stiffness]));
}
ok('官方参数来源带提交号与 Apache-2.0', springs.sources.every((s) => /^[0-9a-f]{40}$/.test(s.commit) && s.license === 'Apache-2.0'));
ok('派生曲线共 12 条', curves.curves.length === 12);
const curveById = new Map(curves.curves.map((c) => [c.id, c]));
for (const spring of springs.springs) {
  const curve = curveById.get(spring.id);
  ok(`派生曲线参数一致: ${spring.id}`, Boolean(curve) && curve.dampingRatio === spring.damping && curve.stiffness === spring.stiffness);
  if (!curve) continue;
  ok(`派生时长 10ms 整数倍: ${spring.id}`, Number.isInteger(curve.durationMs) && curve.durationMs > 0 && curve.durationMs % 10 === 0);
  ok(`派生 linear() 首尾: ${spring.id}`, curve.linear.startsWith('linear(0,') && curve.linear.endsWith('1)'));
  ok(`spring CSS duration 一致: ${spring.id}`, springCss.includes(`--ml-spring-${spring.id}-duration: ${curve.durationMs}ms;`));
  ok(`spring CSS ease 一致: ${spring.id}`, springCss.includes(`--ml-spring-${spring.id}-ease: ${curve.linear};`));
}
ok('Effects 阻尼比均为 1 且不过冲', curves.curves.filter((c) => c.type === 'effects').every((c) => c.dampingRatio === 1 && c.overshootPercent === 0));
ok('expressive / standard 各 6 条派生曲线', curves.curves.filter((c) => c.scheme === 'expressive').length === 6 && curves.curves.filter((c) => c.scheme === 'standard').length === 6);

/* ------------------------------ 缓动与时长 ------------------------------ */
ok('缓动 10 条 / 时长 16 个', easing.easings.length === 10 && easing.durations.length === 16);
ok('缓动 CSS 变量写入 tokens.css', easing.easings.every((e) => tokensCss.includes(`${e.cssVar}: ${e.value};`)));
ok('时长 CSS 变量写入 tokens.css', easing.durations.every((d) => tokensCss.includes(`${d.cssVar}: ${d.ms}ms;`)));
ok('tokens.css 引入 spring-tokens.css', tokensCss.includes('@import url("./spring-tokens.css")'));
ok('时长从 50ms 到 1000ms', easing.durations[0].ms === 50 && easing.durations[easing.durations.length - 1].ms === 1000);

/* ------------------------------ registry 与生成物 ------------------------------ */
ok('registry 版本与 library.json 一致', registry.version === library.version && /^\d+\.\d+\.\d+$/.test(registry.version), `${registry.version} / ${library.version}`);
ok('motion.js 导出版本与 library.json 一致', read('motion/motion.js').includes(`version: '${library.version}'`), library.version);
if (exists('package.json')) {
  const rootPackage = readJson('package.json');
  ok('library.json 与 package.json 版本一致', library.version === rootPackage.version, `${library.version} / ${rootPackage.version}`);
}
ok('registry 配方 id 与扫描一致', JSON.stringify(registry.recipes.map((r) => r.id)) === JSON.stringify(recipes.map((r) => r.id)));
ok('registry 分类与扫描一致', JSON.stringify(registry.categories.map((c) => [c.id, c.label, c.count])) === JSON.stringify(categories.map((c) => [c.id, c.label, c.count])));
const jsCount = recipes.filter((r) => r.needsJs).length;
ok('registry 计数正确', registry.counts.recipes === recipes.length && registry.counts.categories === categories.length && registry.counts.jsRecipes === jsCount && registry.counts.cssOnlyRecipes === recipes.length - jsCount && registry.counts.springs === 12 && registry.counts.easings === 10 && registry.counts.durations === 16, JSON.stringify(registry.counts));
ok('registry 含 奇想 分类', registry.categories.some((c) => c.label === '奇想' && c.id === 'playground' && c.folder === '动效/奇想'));

for (const [name, content] of [['index.html', indexHtml], ['material.html', materialHtml], ['AI-INDEX.md', aiIndex]]) {
  ok(`无未替换占位符: ${name}`, !/\{\{[A-Z0-9_]+\}\}/.test(content));
}
const snippetFiles = fs.readdirSync(path.join(root, 'snippets')).filter((f) => f.endsWith('.html'));
ok('snippets 数量与扫描一致', snippetFiles.length === recipes.length && recipes.every((r) => snippetFiles.includes(`${r.id}.html`)));

for (const recipe of recipes) {
  const reg = registry.recipes.find((r) => r.id === recipe.id);
  const label = recipe.id;
  ok(`registry 条目存在: ${label}`, Boolean(reg));
  if (!reg) continue;
  ok(`字段完整: ${label}`, Boolean(reg.name && reg.summary && reg.html && reg.snippet && reg.preview && reg.a11y && reg.reducedMotion && reg.source && reg.folder && reg.readme));
  ok(`registry html 与文件夹 demo.html 一致: ${label}`, reg.html === recipe.html);
  ok(`依赖与扫描一致: ${label}`, JSON.stringify(reg.dependencies.css) === JSON.stringify(recipeDependencies(recipe).css) && JSON.stringify(reg.dependencies.js) === JSON.stringify(recipeDependencies(recipe).js));
  ok(`needsJs 与扫描一致: ${label}`, reg.needsJs === recipe.needsJs);
  ok(`源文件夹存在: ${label}`, fs.statSync(path.join(root, reg.folder)).isDirectory());
  ok(`README 存在: ${label}`, Boolean(reg.readme) && exists(reg.readme));
  ok(`片段文件与 html 一致: ${label}`, exists(reg.snippet) && read(reg.snippet).includes(reg.html));
  ok(`画廊锚点/卡片存在: ${label}`, indexHtml.includes(`id="${recipe.id}"`) && indexHtml.includes(`data-recipe="${recipe.id}"`));
  ok(`AI-INDEX 收录: ${label}`, aiIndex.includes('`' + recipe.id + '`'));
  for (const dep of [...reg.dependencies.css, ...reg.dependencies.js]) ok(`依赖文件存在: ${label} → ${dep}`, exists(dep));
  ok(`片段预览链接正确: ${label}`, reg.preview === `index.html#${recipe.id}`);
  ok(`可调参数字段已记录: ${label}`, Array.isArray(reg.params));
  ok(`visual 字段与扫描一致: ${label}`, JSON.stringify(reg.visual ?? null) === JSON.stringify(recipe.visual ?? null));
  if (recipe.visual) {
    for (const [kind, rel] of [['poster', recipe.visual.poster], ['storyboard', recipe.visual.storyboard]]) {
      if (!rel) continue;
      const file = path.join(root, rel);
      const present = fs.existsSync(file) && fs.statSync(file).isFile() && fs.statSync(file).size > 2000;
      let png = false;
      if (present) {
        const head = fs.readFileSync(file).subarray(0, 8);
        png = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      }
      ok(`真实预览图有效: ${label} → ${kind}`, present && png, rel);
    }
    ok(`预览分镜有动作说明: ${label}`, Array.isArray(recipe.visual.frames) && recipe.visual.frames.length >= 2 && recipe.visual.frames.every((f) => f.label && f.caption));
    ok(`AI-INDEX 含视觉预览链接: ${label}`, aiIndex.includes('视觉预览(真实截图)') && aiIndex.includes(encodeURI(recipe.visual.poster)));
  }
}
const visualCount = recipes.filter((r) => r.visual).length;
ok('视觉预览覆盖至少 35 个基线配方', visualCount >= 35, String(visualCount));

const playgroundIds = recipesByCategory.get('playground').map((r) => r.id);
for (const id of playgroundIds) {
  ok(`奇想卡片应用了专属 CSS 与脚本: ${id}`, indexHtml.includes(`动效/奇想/${id}/style.css`) && indexHtml.includes(`动效/奇想/${id}/script.js`));
  ok(`奇想片段头部声明了脚本: ${id}`, read(`snippets/${id}.html`).includes(`动效/奇想/${id}/script.js`));
  ok(`奇想 README 已生成在文件夹里: ${id}`, exists(`动效/奇想/${id}/README.md`));
}
ok('奇想分类区块存在', indexHtml.includes('id="cat-playground"') && indexHtml.includes('data-filter="playground"'));
ok('画廊卡片数与扫描一致、筛选含 奇想', (indexHtml.match(/class="recipe /g) || []).length === recipes.length && indexHtml.includes(`奇想 <span>${recipesByCategory.get('playground')?.length ?? 0}</span>`));

ok('material.html 收录两组弹簧表', (materialHtml.match(/g-spring-card/g) || []).length === 2);
ok('material.html 的派生时长与 JSON 一致', curves.curves.every((c) => materialHtml.includes(`${c.durationMs}ms`)));
ok('material.html 含全部缓动与时长 token', easing.easings.every((e) => materialHtml.includes(e.cssVar)) && easing.durations.every((d) => materialHtml.includes(d.cssVar)));
ok('material.html 含 4 个转场模式与术语表', (materialHtml.match(/class="g-pattern[ "]/g) || []).length === 4 && materialHtml.includes('Motion physics system'));

/* ------------------------------ 文档与本地链接 ------------------------------ */
function checkLocalLinks(file, regex, label) {
  if (!exists(file)) return;
  const content = read(file);
  const baseDir = path.dirname(path.join(root, file));
  const missing = [];
  for (const match of content.matchAll(regex)) {
    let href = match[1];
    if (!href) continue;
    if (href.startsWith('<') && href.endsWith('>')) href = href.slice(1, -1);
    if (href.startsWith('#') || /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(href)) continue;
    const clean = href.split('#')[0].split('?')[0];
    if (!clean) continue;
    let decoded = clean;
    try { decoded = decodeURIComponent(clean); } catch (error) { /* 保持原样 */ }
    const target = path.resolve(baseDir, decoded);
    if (!fs.existsSync(target)) missing.push(href);
  }
  ok(`${file} 的${label}本地目标均存在`, missing.length === 0, [...new Set(missing)].join(', '));
}
checkLocalLinks('index.html', /(?:href|src)="([^"]+)"/g, ' href/src ');
checkLocalLinks('material.html', /(?:href|src)="([^"]+)"/g, ' href/src ');

function walkDocs(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === '.run') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkDocs(full, acc);
    else if (entry.name.endsWith('.md')) acc.push(full);
  }
  return acc;
}
const mdFiles = walkDocs(root).map((file) => path.relative(root, file).replaceAll('\\', '/'));
for (const md of mdFiles) checkLocalLinks(md, /\]\(([^)\s]+)\)/g, ' Markdown 链接 ');
ok('registry.references 指向的文件/文件夹都存在', Object.values(registry.references).every((rel) => exists(rel)));
ok('tokens.css 的 @import 目标存在', exists('motion/spring-tokens.css'));

/* ------------------------------ 结果 ------------------------------ */
if (scan.warnings.length) {
  console.log(`\n提示 ${scan.warnings.length} 条:`);
  for (const warning of scan.warnings) console.log('  - ' + warning);
}
if (failed) {
  console.error(`\n检查未通过: ${failed}/${total} 项失败`);
  process.exitCode = 1;
} else {
  console.log(`检查通过: ${total} 项全部通过`);
}
