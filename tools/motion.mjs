#!/usr/bin/env node
// 动效库命令行：基于公开 Node SDK（api/motion-library.mjs），零依赖，不访问网络。
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { API_VERSION, createMotionLibrary } from '../api/motion-library.mjs';

const USAGE = `动效库 CLI（motion-library）

用法：
  node tools/motion.mjs <command> [args] [--json]

命令：
  info                         查看库名称、版本、更新日期、配方/分类数量与分类列表
  search [terms...]            按关键词搜索或列出配方；可用 --category=<分类> 与 --limit=<N>
  get <id>                     查看配方完整资料（依赖顺序、参数、无障碍、来源、README、HTML）
  preview <id>                 查看真实预览：封面/分镜绝对路径与每帧编号、label、caption
  add <payload.json | ->       从 UTF-8 JSON 文件或标准输入导入新配方（字段同 DSH 的 motion_add）
  help, --help, -h             显示本帮助

选项：
  --json                       stdout 只输出合法 JSON（失败时 stdout 为空，错误写到 stderr）
  --category=<分类>            search 专用：按分类 id、中文名或英文名过滤
  --limit=<N>                  search 专用：返回条数，整数 1-30；省略默认 10
  -h, --help                   显示本帮助

示例：
  node tools/motion.mjs info
  node tools/motion.mjs search 摆锤
  node tools/motion.mjs search 按钮 --category=buttons --limit=5 --json
  node tools/motion.mjs get button-ripple
  node tools/motion.mjs get button-ripple --json
  node tools/motion.mjs preview pendulum-switch --json
  node tools/motion.mjs add ./payload.json
  Get-Content ./payload.json -Raw | node tools/motion.mjs add -
  node tools/motion.mjs add - < payload.json        # bash / zsh

add 的输入是 UTF-8 JSON 对象，字段与 DSH 的 motion_add 相同：
  必填：category, id, name, summary, demoHtml
  可选：css, js, readme, tags, bestFor, extras, params, hint, a11y, reducedMotion, source, size, order, needsJs
  add 会真实写入动效库、重建并自动抓取 UI 预览，可能较慢；失败会回滚。

退出码：
  0  成功（含无参数、--help）
  1  用法错误、输入无效或操作失败（错误信息写到 stderr）
`;

const HELP_COMMANDS = new Set(['help', '--help', '-h']);

function printUsage() {
  process.stdout.write(`${USAGE}\n`);
}

function writeJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function fail(message, hint) {
  process.stderr.write(`错误：${message}\n`);
  if (hint) process.stderr.write(`${hint}\n`);
  process.exitCode = 1;
}

function parseCli(argv, command) {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        json: { type: 'boolean', default: false },
        category: { type: 'string' },
        limit: { type: 'string' },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (error) {
    fail(`参数解析失败（${command}）：${error instanceof Error ? error.message : String(error)}`, '运行 node tools/motion.mjs --help 查看用法。');
    return null;
  }
}

function parseLimit(raw) {
  if (raw === undefined) return { value: undefined };
  const text = String(raw).trim();
  if (!/^\d+$/.test(text)) return { error: '--limit 必须是 1-30 的整数。' };
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1 || value > 30) return { error: '--limit 必须是 1-30 的整数。' };
  return { value };
}

function listOrNone(items, emptyText = '（无）') {
  return Array.isArray(items) && items.length ? items : emptyText;
}

async function commandInfo(values) {
  const lib = await createMotionLibrary();
  const registry = lib.readRegistry();
  const categories = registry.categories.map((category) => ({ id: category.id, label: category.label, count: category.count }));
  if (values.json) {
    writeJson({
      apiVersion: lib.apiVersion,
      name: registry.name,
      englishName: registry.englishName,
      version: registry.version,
      updated: registry.updated,
      counts: registry.counts,
      categories,
      root: lib.root,
    });
    return;
  }
  const counts = registry.counts || {};
  const lines = [];
  lines.push(`${registry.name}${registry.englishName ? `（${registry.englishName}）` : ''} v${registry.version}`);
  lines.push(`更新日期：${registry.updated || '未知'}`);
  let countLine = `配方数：${registry.recipes.length}；分类数：${registry.categories.length}`;
  if (counts.jsRecipes !== undefined) countLine += `；需要 JS：${counts.jsRecipes}`;
  if (counts.cssOnlyRecipes !== undefined) countLine += `；纯 CSS：${counts.cssOnlyRecipes}`;
  lines.push(countLine);
  lines.push(`API 版本：${lib.apiVersion}`);
  lines.push(`库根目录：${lib.root}`);
  lines.push('分类：');
  for (const category of categories) lines.push(`  - ${category.label}（${category.id}）：${category.count} 个`);
  process.stdout.write(`${lines.join('\n')}\n`);
}

async function commandSearch(positionals, values) {
  const limit = parseLimit(values.limit);
  if (limit.error) {
    fail(limit.error, '运行 node tools/motion.mjs --help 查看用法。');
    return;
  }
  const query = positionals.join(' ').trim();
  const category = values.category === undefined ? undefined : String(values.category).trim();
  const lib = await createMotionLibrary();
  const args = { query };
  if (category) args.category = category;
  if (limit.value !== undefined) args.limit = limit.value;
  const result = lib.search(args);

  if (values.json) {
    writeJson(result);
    return;
  }
  const lines = [];
  const scope = category ? `；分类：${category}` : '';
  lines.push(`${query ? `搜索「${query}」` : '全部动效'}${scope}：共 ${result.total} 条，显示 ${result.returned} 条。`);
  if (!result.items.length) {
    lines.push('没有匹配的动效。可以换关键词，或去掉 --category 再试。');
  }
  for (const item of result.items) {
    lines.push('');
    lines.push(`${item.id} · ${item.name}（${item.categoryLabel} / ${item.category}） · ${item.hasVisual ? '有真实预览图' : '无真实预览图'}`);
    lines.push(`  摘要：${item.summary}`);
    const tags = listOrNone(item.tags);
    lines.push(`  标签：${Array.isArray(tags) ? tags.join('、') : tags}`);
  }
  process.stdout.write(`${lines.join('\n')}\n`);
}

async function commandGet(positionals, values) {
  if (positionals.length !== 1) {
    fail(positionals.length === 0 ? 'get 需要一个配方 id。' : `get 只接受一个配方 id，收到 ${positionals.length} 个参数。`, '用法：node tools/motion.mjs get <id> [--json]');
    return;
  }
  const id = positionals[0];
  const lib = await createMotionLibrary();
  const result = lib.get({ id });
  if (values.json) {
    writeJson(result);
    return;
  }
  const recipe = result.recipe;
  const lines = [];
  lines.push(`${recipe.name}（${recipe.id}）`);
  lines.push(`分类：${recipe.categoryLabel}（${recipe.category}）`);
  lines.push(`摘要：${recipe.summary}`);
  lines.push(`尺寸：${recipe.size || 'md'}；需要 JS：${recipe.needsJs ? '是' : '否'}`);
  if (recipe.hint) lines.push(`交互提示：${recipe.hint}`);
  if (Array.isArray(recipe.bestFor) && recipe.bestFor.length) {
    lines.push('适用场景：');
    for (const use of recipe.bestFor) lines.push(`  - ${use}`);
  }
  if (Array.isArray(recipe.tags) && recipe.tags.length) lines.push(`标签：${recipe.tags.join('、')}`);

  const css = recipe.dependencies?.css || [];
  const js = recipe.dependencies?.js || [];
  lines.push('');
  lines.push(`CSS 依赖（按顺序，${css.length} 个）：${css.length ? '' : '（无）'}`);
  css.forEach((dep, index) => lines.push(`  ${index + 1}. ${dep}`));
  lines.push(`JS 依赖（按顺序，${js.length} 个）：${js.length ? '' : '（无）'}`);
  js.forEach((dep, index) => lines.push(`  ${index + 1}. ${dep}`));
  if (recipe.dependencies?.note) lines.push(`依赖说明：${recipe.dependencies.note}`);

  lines.push('');
  lines.push('参数：');
  if (Array.isArray(recipe.params) && recipe.params.length) {
    for (const param of recipe.params) lines.push(`  - ${param.name}（默认：${param.default || '空'}）：${param.desc || ''}`);
  } else {
    lines.push('  （无）');
  }
  lines.push('');
  lines.push(`无障碍：${recipe.a11y || '（未提供）'}`);
  lines.push(`减弱动效：${recipe.reducedMotion || '（未提供）'}`);
  lines.push(`来源：${recipe.source || '（未提供）'}`);

  if (recipe.readme) {
    lines.push('');
    lines.push(`简介 / README（${recipe.readme}）：`);
    lines.push(recipe.readmeText ? String(recipe.readmeText).trimEnd() : '（README 文件为空或无法读取）');
  }

  lines.push('');
  lines.push('HTML：');
  lines.push('```html');
  lines.push(String(recipe.html || '').replace(/\s+$/, ''));
  lines.push('```');
  process.stdout.write(`${lines.join('\n')}\n`);
}

async function commandPreview(positionals, values) {
  if (positionals.length !== 1) {
    fail(positionals.length === 0 ? 'preview 需要一个配方 id。' : `preview 只接受一个配方 id，收到 ${positionals.length} 个参数。`, '用法：node tools/motion.mjs preview <id> [--json]');
    return;
  }
  const id = positionals[0];
  const lib = await createMotionLibrary();
  const result = lib.preview({ id });
  const visual = result.visual || {};
  const posterPath = visual.poster ? path.resolve(lib.root, visual.poster) : null;
  const storyboardPath = visual.storyboard ? path.resolve(lib.root, visual.storyboard) : null;

  if (values.json) {
    writeJson({ ...result, posterPath, storyboardPath });
    return;
  }
  const lines = [];
  lines.push(`${result.name}（${result.id}）`);
  lines.push(`分类：${result.categoryLabel}`);
  lines.push(`摘要：${result.summary}`);
  const frames = Array.isArray(visual.frames) ? visual.frames : [];
  lines.push('');
  lines.push(`关键帧（${frames.length} 帧）：`);
  if (!frames.length) lines.push('  （没有帧说明）');
  frames.forEach((frame, index) => {
    lines.push(`  ${index + 1}. [${frame.label || '未命名'}] ${frame.caption || ''}`.trimEnd());
  });
  lines.push('');
  lines.push(`封面图：${posterPath || '（无）'}`);
  lines.push(`分镜图：${storyboardPath || '（无）'}`);
  process.stdout.write(`${lines.join('\n')}\n`);
}

function readPayload(source) {
  let text;
  try {
    text = source === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(path.resolve(process.cwd(), source), 'utf8');
  } catch (error) {
    throw new Error(`无法读取 ${source === '-' ? '标准输入' : source}：${error instanceof Error ? error.message : String(error)}`);
  }
  text = text.replace(/^\uFEFF/, '');
  let payload;
  try {
    payload = JSON.parse(text);
  } catch (error) {
    throw new Error(`JSON 解析失败：${error instanceof Error ? error.message : String(error)}`);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('输入必须是 JSON 对象（字段与 DSH 的 motion_add 相同）。');
  }
  return payload;
}

async function commandAdd(positionals, values) {
  if (positionals.length !== 1) {
    fail(positionals.length === 0 ? 'add 需要一个 payload JSON 文件路径，或用 - 从标准输入读取。' : `add 只接受一个参数（<payload.json | ->），收到 ${positionals.length} 个。`, '用法：node tools/motion.mjs add <payload.json | -> [--json]');
    return;
  }
  const source = positionals[0];
  let payload;
  try {
    payload = readPayload(source);
  } catch (error) {
    fail(`读取导入内容失败：${error instanceof Error ? error.message : String(error)}`, 'add 的输入必须是 UTF-8 编码的 JSON 对象；字段同 DSH 的 motion_add。');
    return;
  }

  const lib = await createMotionLibrary();
  const result = await lib.add(payload);
  if (values.json) {
    writeJson(result);
    return;
  }
  const lines = [];
  lines.push(result.message || `已导入 ${result.id || payload.id || ''}`);
  lines.push(`id：${result.id}；名称：${result.name}；分类：${result.category}${result.createdCategory ? '（新建分类）' : ''}`);
  if (result.folder) lines.push(`目录：${path.resolve(lib.root, result.folder)}`);
  if (Array.isArray(result.files) && result.files.length) lines.push(`文件：${result.files.join('、')}`);
  const preview = result.preview || {};
  if (preview.generated) {
    lines.push(`UI 预览：已生成（封面：${preview.poster || '无'}；分镜：${preview.storyboard || '无'}；${preview.frames ?? 0} 帧）`);
  } else {
    lines.push(`UI 预览：未生成${preview.error ? `（${preview.error}）` : ''}`);
  }
  if (result.recipeCount !== undefined) lines.push(`配方总数：${result.recipeCount}；分类总数：${result.categoryCount ?? '未知'}`);
  if (result.checkTotal !== undefined) lines.push(`检查通过项：${result.checkTotal}`);
  process.stdout.write(`${lines.join('\n')}\n`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    printUsage();
    return;
  }
  const [command, ...rest] = argv;
  if (HELP_COMMANDS.has(command)) {
    printUsage();
    return;
  }
  if (command.startsWith('-')) {
    fail(`未知选项：${command}`, '运行 node tools/motion.mjs --help 查看用法。');
    return;
  }

  const parsed = parseCli(rest, command);
  if (!parsed) return;
  const { values, positionals } = parsed;
  if (values.help) {
    printUsage();
    return;
  }
  if (command !== 'search' && (values.category !== undefined || values.limit !== undefined)) {
    const bad = [values.category !== undefined ? '--category' : '', values.limit !== undefined ? '--limit' : ''].filter(Boolean).join('、');
    fail(`选项 ${bad} 仅用于 search 命令。`, '运行 node tools/motion.mjs --help 查看用法。');
    return;
  }

  switch (command) {
    case 'info':
      if (positionals.length) {
        fail(`info 不接受额外参数：${positionals.join(' ')}`, '用法：node tools/motion.mjs info [--json]');
        return;
      }
      await commandInfo(values);
      return;
    case 'search':
      await commandSearch(positionals, values);
      return;
    case 'get':
      await commandGet(positionals, values);
      return;
    case 'preview':
      await commandPreview(positionals, values);
      return;
    case 'add':
      await commandAdd(positionals, values);
      return;
    default:
      fail(`未知命令：${command}`, '可用命令：info、search、get、preview、add、help。运行 node tools/motion.mjs --help 查看完整用法。');
  }
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
