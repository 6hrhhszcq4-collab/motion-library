// 动效库公开 SDK / CLI 回归测试：纯 Node、零外网、不写入真实库（add 只测无效输入）。
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { API_VERSION, MotionLibraryError, createMotionLibrary, defaultLibraryRoot } from '../api/motion-library.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(ROOT, 'tools', 'motion.mjs');

let passed = 0;
let failed = 0;

function ok(condition, label, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS ${label}`);
  } else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function samePath(a, b) {
  const left = path.resolve(String(a));
  const right = path.resolve(String(b));
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right;
}

const hasChinese = (text) => /[\u3400-\u9fff]/.test(String(text || ''));

// 默认 root 的断言不应被外部环境变量干扰；子进程也清掉 MOTION_LIBRARY_ROOT。
const savedEnvRoot = process.env.MOTION_LIBRARY_ROOT;
delete process.env.MOTION_LIBRARY_ROOT;
const cliEnv = { ...process.env };
delete cliEnv.MOTION_LIBRARY_ROOT;

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    env: cliEnv,
    input: options.input,
    timeout: 120000,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function exitInfo(result) {
  return `status=${result.status} signal=${result.signal} error=${result.error?.message || ''} stderr=${JSON.stringify(String(result.stderr || '').slice(0, 240))}`;
}

function parseJson(result, label) {
  try {
    return JSON.parse(result.stdout);
  } catch (error) {
    ok(false, `${label}：stdout 是合法 JSON`, `解析失败：${error.message}；stdout 前缀=${JSON.stringify(String(result.stdout || '').slice(0, 160))}`);
    return null;
  }
}

// ---------------------------------------------------------------- SDK 断言

ok(API_VERSION === '1.0.0', "API_VERSION 为 '1.0.0'", `实际 ${API_VERSION}`);
ok(typeof defaultLibraryRoot() === 'string' && samePath(defaultLibraryRoot(), ROOT), 'defaultLibraryRoot() 指向仓库根目录', `actual=${defaultLibraryRoot()} expected=${ROOT}`);

let lib = null;
try {
  lib = await createMotionLibrary();
  ok(true, '默认 createMotionLibrary() 可加载');
} catch (error) {
  ok(false, '默认 createMotionLibrary() 可加载', error instanceof Error ? error.message : String(error));
}

if (lib) {
  ok(lib.apiVersion === API_VERSION && typeof lib.apiVersion === 'string', '实例 apiVersion 与导出 API_VERSION 一致', `apiVersion=${lib.apiVersion}`);
  ok(samePath(lib.root, ROOT), '实例 root 为仓库根目录', `root=${lib.root}`);
  const methodNames = ['readRegistry', 'revision', 'getData', 'search', 'get', 'preview', 'readVisualImage', 'add'];
  const missingMethods = methodNames.filter((name) => typeof lib[name] !== 'function');
  ok(missingMethods.length === 0, '实例透传 service 全部方法', missingMethods.length ? `缺少 ${missingMethods.join(', ')}` : '');
  ok(typeof MotionLibraryError === 'function', '额外导出 MotionLibraryError 类', `实际类型 ${typeof MotionLibraryError}`);

  let registry = null;
  try {
    registry = lib.readRegistry();
    ok(Array.isArray(registry.recipes) && registry.recipes.length >= 35, 'registry.recipes 至少 35 个', `实际 ${registry.recipes?.length}`);
    ok(Array.isArray(registry.categories) && registry.categories.length >= 1, 'registry.categories 为数组');

    const all = lib.search({ limit: 50 });
    ok(all.ok === true, 'search({limit:50}).ok 为 true');
    ok(all.total === registry.recipes.length, 'search({limit:50}).total 等于 registry.recipes.length', `total=${all.total} recipes=${registry.recipes.length}`);
    ok(all.items.length === all.returned && all.returned === Math.min(30, all.total), 'search 的 returned / items 按服务上限 30 裁剪', `returned=${all.returned} items=${all.items.length} total=${all.total}`);
    ok(all.items.some((item) => item.hasVisual === true), 'search 结果含 hasVisual=true 的条目');

    const hit = lib.search({ query: '摆锤' });
    ok(hit.items.some((item) => item.id === 'pendulum-switch'), "search({query:'摆锤'}) 命中 pendulum-switch", `ids=${hit.items.map((item) => item.id).join(',')}`);
    const tagged = hit.items.find((item) => item.id === 'pendulum-switch');
    ok(Boolean(tagged?.hasVisual), '摆锤命中条目 hasVisual 为 true');
    ok(tagged?.category === 'playground' && Boolean(tagged?.categoryLabel), 'search 条目带 category 与 categoryLabel');
  } catch (error) {
    ok(false, 'registry / search 调用不抛错', error instanceof Error ? error.message : String(error));
  }

  try {
    const got = lib.get({ id: 'button-ripple' });
    ok(got.ok === true && got.recipe?.id === 'button-ripple', "get({id:'button-ripple'}) 返回该配方");
    ok(typeof got.recipe?.html === 'string' && got.recipe.html.includes('data-ml-ripple'), 'button-ripple 的 html 含 data-ml-ripple');
    ok(Array.isArray(got.recipe?.dependencies?.js) && got.recipe.dependencies.js.includes('motion/motion.js'), 'button-ripple 的 dependencies.js 包含 motion/motion.js');
    ok(typeof got.recipe?.readmeText === 'string' && got.recipe.readmeText.length > 0, 'get 返回 readmeText');
    ok(typeof got.libraryRoot === 'string' && samePath(got.libraryRoot, ROOT), 'get 返回 libraryRoot');
  } catch (error) {
    ok(false, 'get(button-ripple) 调用不抛错', error instanceof Error ? error.message : String(error));
  }

  try {
    const preview = lib.preview({ id: 'pendulum-switch' });
    ok(preview.ok === true && preview.id === 'pendulum-switch', "preview({id:'pendulum-switch'}) 返回该配方");
    ok(typeof preview.visual?.poster === 'string' && preview.visual.poster.length > 0, 'preview 返回 visual.poster');
    ok(typeof preview.visual?.storyboard === 'string' && preview.visual.storyboard.length > 0, 'preview 返回 visual.storyboard');
    ok(Array.isArray(preview.visual?.frames) && preview.visual.frames.length >= 2, 'preview 返回多帧 frames', `frames=${preview.visual?.frames?.length ?? 0}`);
    ok(
      Array.isArray(preview.visual?.frames) && preview.visual.frames.every((frame) => typeof frame.label === 'string' && frame.label && typeof frame.caption === 'string' && frame.caption),
      'preview 每帧都有 label 与 caption',
    );

    const posterBytes = lib.readVisualImage(preview.visual.poster);
    ok(
      Buffer.isBuffer(posterBytes) && posterBytes.length > 8
        && posterBytes[0] === 0x89 && posterBytes[1] === 0x50 && posterBytes[2] === 0x4e && posterBytes[3] === 0x47,
      'readVisualImage(poster) 返回 PNG 字节（89 50 4E 47）',
    );
    const storyboardBytes = lib.readVisualImage(preview.visual.storyboard);
    ok(
      Buffer.isBuffer(storyboardBytes) && storyboardBytes.length > 8
        && storyboardBytes[0] === 0x89 && storyboardBytes[1] === 0x50 && storyboardBytes[2] === 0x4e && storyboardBytes[3] === 0x47,
      'readVisualImage(storyboard) 返回 PNG 字节（89 50 4E 47）',
    );
  } catch (error) {
    ok(false, 'preview / readVisualImage 调用不抛错', error instanceof Error ? error.message : String(error));
  }

  let missingPreviewThrew = false;
  let missingPreviewMessage = '';
  try {
    lib.preview({ id: '__no_such_recipe__' });
  } catch (error) {
    missingPreviewThrew = true;
    missingPreviewMessage = error instanceof Error ? error.message : String(error);
  }
  ok(missingPreviewThrew, '未知 id 的 preview 会抛错');
  ok(hasChinese(missingPreviewMessage) && missingPreviewMessage.includes('没有找到'), '未知 id 的 preview 错误信息为中文且说明未找到', missingPreviewMessage.slice(0, 300));

  try {
    const explicit = await createMotionLibrary({ root: ROOT });
    ok(typeof explicit.search === 'function' && samePath(explicit.root, ROOT), 'createMotionLibrary({root}) 接受显式 root');
  } catch (error) {
    ok(false, 'createMotionLibrary({root}) 接受显式 root', error instanceof Error ? error.message : String(error));
  }

  const badRoot = path.join(ROOT, 'tests', '__missing_motion_library_root__');
  let badRootError = null;
  try {
    await createMotionLibrary({ root: badRoot });
  } catch (error) {
    badRootError = error;
  }
  ok(badRootError instanceof Error, '错误 options.root 会抛错');
  const badRootMessage = badRootError instanceof Error ? badRootError.message : '';
  ok(badRootMessage.includes('找不到动效库核心服务') && hasChinese(badRootMessage), '错误 root 抛出中文错误', badRootMessage.slice(0, 300));
  ok(
    badRootMessage.includes(path.resolve(badRoot)) && badRootMessage.includes('library.js'),
    '错误 root 的信息包含 root 与查找过的路径',
    badRootMessage.slice(0, 500),
  );
}

// ---------------------------------------------------------------- CLI 断言

{
  const result = runCli(['info', '--json']);
  ok(result.status === 0, 'CLI `info --json` 退出码 0', exitInfo(result));
  ok(String(result.stderr).trim() === '', 'CLI `info --json` 成功时 stderr 为空', String(result.stderr).slice(0, 200));
  const data = parseJson(result, 'CLI `info --json`');
  if (data) {
    ok(data.apiVersion === API_VERSION, 'CLI `info --json` 含 apiVersion', `实际 ${data.apiVersion}`);
    ok(typeof data.name === 'string' && data.name.length > 0 && typeof data.version === 'string' && data.version.length > 0, 'CLI `info --json` 含 name 与 version');
    ok(typeof data.updated === 'string' && data.updated.length > 0, 'CLI `info --json` 含 updated 日期', `实际 ${data.updated}`);
    ok(data.counts && data.counts.recipes >= 35, 'CLI `info --json` counts.recipes >= 35', JSON.stringify(data.counts));
    ok(
      Array.isArray(data.categories) && data.categories.length >= 1
        && data.categories.every((category) => category && typeof category.id === 'string' && typeof category.label === 'string' && typeof category.count === 'number'),
      'CLI `info --json` categories 为 {id,label,count} 数组',
    );
    ok(Array.isArray(data.recipes) === false && data.assets === undefined, 'CLI `info --json` 为摘要（不含 recipes / assets）');
    ok(typeof data.root === 'string' && samePath(data.root, ROOT), 'CLI `info --json` root 为仓库根', `root=${data.root}`);
  }
}

{
  const result = runCli(['search', '摆锤', '--json']);
  ok(result.status === 0, 'CLI `search 摆锤 --json` 退出码 0', exitInfo(result));
  const data = parseJson(result, 'CLI `search 摆锤 --json`');
  if (data) {
    ok(data.ok === true && data.total >= 1 && data.returned >= 1, 'CLI search --json 返回 ok/total/returned', JSON.stringify({ ok: data.ok, total: data.total, returned: data.returned }));
    const item = Array.isArray(data.items) ? data.items.find((entry) => entry.id === 'pendulum-switch') : null;
    ok(Boolean(item), 'CLI search 摆锤 命中 pendulum-switch');
    ok(item?.hasVisual === true && item?.category === 'playground', 'CLI search 摆锤 条目带 hasVisual 与 category');
  }
}

{
  const result = runCli(['search', '按钮', '--category=buttons', '--limit=3', '--json']);
  ok(result.status === 0, 'CLI search 带 --category / --limit 退出码 0', exitInfo(result));
  const data = parseJson(result, 'CLI `search 按钮 --category=buttons --limit=3 --json`');
  if (data) {
    ok(Array.isArray(data.items) && data.items.length === 3 && data.returned === 3, 'CLI search --limit=3 限制返回 3 条', `items=${data.items?.length} returned=${data.returned}`);
    ok(data.items.every((item) => item.category === 'buttons'), 'CLI search --category=buttons 只返回 buttons 分类');
  }
}

{
  const result = runCli(['preview', 'pendulum-switch', '--json']);
  ok(result.status === 0, 'CLI `preview pendulum-switch --json` 退出码 0', exitInfo(result));
  const data = parseJson(result, 'CLI `preview pendulum-switch --json`');
  if (data) {
    ok(data.ok === true && data.id === 'pendulum-switch', 'CLI preview --json 返回配方预览');
    ok(typeof data.visual?.poster === 'string' && typeof data.visual?.storyboard === 'string', 'CLI preview --json 含 poster / storyboard');
    ok(Array.isArray(data.visual?.frames) && data.visual.frames.length >= 2, 'CLI preview --json 含多帧 frames');
    ok(
      typeof data.posterPath === 'string' && path.isAbsolute(data.posterPath) && samePath(data.posterPath, path.join(ROOT, data.visual?.poster || '')),
      'CLI preview --json 顶层 posterPath 为绝对路径',
      `posterPath=${data.posterPath}`,
    );
    ok(
      typeof data.storyboardPath === 'string' && path.isAbsolute(data.storyboardPath) && samePath(data.storyboardPath, path.join(ROOT, data.visual?.storyboard || '')),
      'CLI preview --json 顶层 storyboardPath 为绝对路径',
      `storyboardPath=${data.storyboardPath}`,
    );
    ok(
      Boolean(data.visual) && !Object.prototype.hasOwnProperty.call(data.visual, 'posterPath') && !Object.prototype.hasOwnProperty.call(data.visual, 'storyboardPath'),
      'CLI preview --json 不改动 visual（绝对路径只在顶层）',
    );
  }
}

{
  const result = runCli(['get', 'button-ripple', '--json']);
  ok(result.status === 0, 'CLI `get button-ripple --json` 退出码 0', exitInfo(result));
  const data = parseJson(result, 'CLI `get button-ripple --json`');
  if (data) {
    ok(data.ok === true && data.recipe?.id === 'button-ripple', 'CLI get --json 返回 recipe');
    ok(typeof data.recipe?.html === 'string' && data.recipe.html.includes('data-ml-ripple'), 'CLI get --json 的 recipe.html 含 data-ml-ripple');
    ok(Array.isArray(data.recipe?.dependencies?.js) && data.recipe.dependencies.js.includes('motion/motion.js'), 'CLI get --json 的 dependencies.js 包含 motion/motion.js');
    ok(typeof data.recipe?.readmeText === 'string' && data.recipe.readmeText.length > 0, 'CLI get --json 含 readmeText');
  }
}

{
  const result = runCli(['--help']);
  ok(result.status === 0, 'CLI `--help` 退出码 0', exitInfo(result));
  const text = String(result.stdout || '');
  ok(text.includes('用法') && text.includes('info') && text.includes('search') && text.includes('add'), 'CLI `--help` 打印中文用法与命令列表');
  ok(text.includes('--json') && text.includes('退出码') && text.includes('motion_add'), 'CLI `--help` 说明 --json、add 输入与退出码');
  ok(String(result.stderr).trim() === '', 'CLI `--help` 不写 stderr');

  const empty = runCli([]);
  ok(empty.status === 0 && String(empty.stdout || '').includes('用法'), 'CLI 无参数打印用法且退出码 0', exitInfo(empty));
  const help = runCli(['help']);
  ok(help.status === 0 && String(help.stdout || '').includes('用法'), 'CLI `help` 子命令打印用法且退出码 0', exitInfo(help));
}

{
  const result = runCli(['no-such-command']);
  ok(result.status !== 0 && result.status !== null, 'CLI 未知命令非 0 退出', exitInfo(result));
  ok(String(result.stderr || '').includes('未知命令'), 'CLI 未知命令在 stderr 写中文错误', String(result.stderr).slice(0, 200));
  ok(String(result.stdout || '').trim() === '', 'CLI 未知命令 stdout 为空');
}

{
  const result = runCli(['get']);
  ok(result.status !== 0 && result.status !== null, 'CLI `get` 缺少 id 非 0 退出', exitInfo(result));
  ok(String(result.stderr || '').includes('需要') && String(result.stderr || '').includes('用法'), 'CLI `get` 缺少 id 在 stderr 给出错误与用法', String(result.stderr).slice(0, 200));
}

{
  const result = runCli(['info', '--no-such-option']);
  ok(result.status !== 0 && result.status !== null, 'CLI 未知选项非 0 退出', exitInfo(result));
  ok(String(result.stderr || '').includes('错误'), 'CLI 未知选项在 stderr 写错误信息', String(result.stderr).slice(0, 200));
  ok(String(result.stdout || '').trim() === '', 'CLI 未知选项 stdout 为空');
}

{
  const result = runCli(['info', '--category=loading']);
  ok(result.status !== 0 && result.status !== null, 'CLI 在非 search 命令上使用 --category 非 0 退出', exitInfo(result));
  ok(String(result.stderr || '').includes('仅用于 search'), 'CLI 非 search 命令误用 --category 时给出说明', String(result.stderr).slice(0, 200));
}

{
  const before = lib ? lib.readRegistry().recipes.length : -1;
  const result = runCli(['add', '-', '--json'], { input: '{ this is not valid json' });
  ok(result.status !== 0 && result.status !== null, 'CLI `add -` 无效 stdin JSON 非 0 退出', exitInfo(result));
  ok(String(result.stderr || '').includes('JSON') && String(result.stderr || '').includes('解析'), 'CLI add 无效 JSON 在 stderr 报解析错误', String(result.stderr).slice(0, 240));
  let stdoutPure = String(result.stdout || '').trim() === '';
  if (!stdoutPure) {
    try {
      JSON.parse(result.stdout);
      stdoutPure = true;
    } catch {
      stdoutPure = false;
    }
  }
  ok(stdoutPure, 'CLI add 失败时 stdout 为空或合法 JSON（不混入提示文字）', JSON.stringify(String(result.stdout || '').slice(0, 160)));
  if (lib) {
    const after = lib.readRegistry().recipes.length;
    ok(after === before, 'CLI add 无效 stdin JSON 不改变配方数', `before=${before} after=${after}`);
  }

  const missingFile = runCli(['add', path.join('tests', '__no_such_payload__.json')]);
  ok(missingFile.status !== 0 && missingFile.status !== null, 'CLI `add` 不存在的 payload 文件非 0 退出', exitInfo(missingFile));
  ok(String(missingFile.stderr || '').includes('读取'), 'CLI add 文件不存在在 stderr 写读取错误', String(missingFile.stderr).slice(0, 200));
}

// ---------------------------------------------------------------- CLI 人类可读输出

{
  const result = runCli(['info']);
  ok(
    result.status === 0 && String(result.stdout || '').includes('API 版本') && String(result.stdout || '').includes(API_VERSION)
      && String(result.stdout || '').includes('加载') && String(result.stdout || '').includes('配方数'),
    'CLI `info` 人类输出含名称、版本、API 版本、数量与分类',
    exitInfo(result),
  );
}

{
  const result = runCli(['search', '摆锤']);
  const text = String(result.stdout || '');
  ok(
    result.status === 0 && text.includes('pendulum-switch') && text.includes('摆锤切屏') && text.includes('奇想')
      && text.includes('有真实预览图') && text.includes('摘要') && text.includes('标签'),
    'CLI `search 摆锤` 人类输出含 id、名称、分类、真实预览标记、摘要与标签',
    exitInfo(result),
  );
}

{
  const result = runCli(['get', 'button-ripple']);
  const text = String(result.stdout || '');
  ok(
    result.status === 0 && text.includes('```html') && text.includes('data-ml-ripple') && text.includes('motion/motion.js')
      && text.includes('无障碍') && text.includes('来源') && text.includes('参数'),
    'CLI `get button-ripple` 人类输出含 fenced HTML、依赖、参数、无障碍与来源',
    exitInfo(result),
  );
}

{
  const result = runCli(['preview', 'pendulum-switch']);
  const text = String(result.stdout || '');
  ok(
    result.status === 0 && text.includes('关键帧') && text.includes(' 1. [初始') && text.includes('封面图：')
      && text.includes('分镜图：') && text.includes(path.join('动效', '奇想', 'pendulum-switch', 'preview', 'poster.png')),
    'CLI `preview pendulum-switch` 人类输出含每帧编号/label、封面与分镜绝对路径',
    exitInfo(result),
  );
}

// ---------------------------------------------------------------- 汇总

if (savedEnvRoot !== undefined) process.env.MOTION_LIBRARY_ROOT = savedEnvRoot;
if (failed > 0) {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = 1;
} else {
  console.log(`\n${passed} checks passed`);
}
