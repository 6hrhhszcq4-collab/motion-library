// 动效库本地预览服务器(零依赖)。
// 默认监听 动效/ 等源文件夹：新增 / 修改一个动效文件夹 → 自动重建 → 已打开的预览页自动刷新。
// 同时提供公开的本地 HTTP API（/api/*，文档见 docs/api.md）：读端点始终开启，写端点默认关闭（加 --api-write 开启）。
// 用法: node tools/serve.mjs [port] [--no-watch] [--api-write]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const noWatch = args.includes('--no-watch');
const apiWrite = args.includes('--api-write');
const port = Number(args.find((arg) => /^\d+$/.test(arg)) || process.env.ML_PORT || 8765);
const host = '127.0.0.1';
const buildScript = path.join(root, 'tools', 'build.mjs');
const watchDirs = ['动效', 'src', 'motion', 'tokens', 'assets'].map((name) => path.join(root, name));

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

/* ------------------------------ 公共 API 模块 ------------------------------ */

// 预览服务器与 SDK / CLI 共用 api/motion-library.mjs，避免各自维护一套读库逻辑。
// 这里用动态 import：模块缺失或损坏时打印清楚的中文错误后退出，而不是甩出一大段堆栈。
const apiModuleFile = path.join(root, 'api', 'motion-library.mjs');
let motion;
try {
  const apiModule = await import(pathToFileURL(apiModuleFile).href);
  if (!apiModule || typeof apiModule.createMotionLibrary !== 'function') {
    throw new Error('模块没有导出 createMotionLibrary()');
  }
  motion = await apiModule.createMotionLibrary({ root });
  for (const method of ['readRegistry', 'search', 'get', 'preview', 'readVisualImage', 'add']) {
    if (!motion || typeof motion[method] !== 'function') {
      throw new Error(`createMotionLibrary() 返回的对象缺少 ${method}() 方法`);
    }
  }
} catch (error) {
  console.error(`[api] 无法加载公共 API 模块 ${apiModuleFile}: ${error instanceof Error ? error.message : String(error)}`);
  console.error('[api] 请确认仓库完整（api/motion-library.mjs 应随项目一起提供），然后重新启动预览服务器。');
  process.exit(1);
}

/* ------------------------------ 热刷新 ------------------------------ */

const clients = new Set();

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data || {})}\n\n`;
  for (const res of clients) {
    try { res.write(payload); } catch (error) { clients.delete(res); }
  }
}

const liveScript = `(function () {
  if (!window.EventSource) return;
  var source = new EventSource('/__events');
  var box = null;
  function overlay(text) {
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;padding:12px 16px;border-radius:14px;background:#2a1420;color:#ffd7dc;font:12px/1.7 ui-monospace,Consolas,monospace;box-shadow:0 16px 40px rgba(0,0,0,.45);white-space:pre-wrap';
      document.body.appendChild(box);
    }
    box.textContent = text;
  }
  source.addEventListener('reload', function () { location.reload(); });
  source.addEventListener('build-error', function (event) {
    try { var data = JSON.parse(event.data); overlay('动效库重建失败（修好后会自动刷新）：\\n' + data.message); }
    catch (error) { overlay('动效库重建失败，请查看预览服务器日志。'); }
  });
  source.addEventListener('build-ok', function () { if (box) box.remove(); });
})();\n`;

let building = false;
let pending = false;
let debounce = 0;
let lastBuildStarted = 0;

function runBuild(reason) {
  return new Promise((resolve) => {
    const started = Date.now();
    lastBuildStarted = started;
    console.log(`[watch] ${new Date().toLocaleTimeString()} 检测到改动 (${reason || '文件变化'}),重新扫描 动效/ ...`);
    const child = spawn(process.execPath, [buildScript], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
    child.on('error', (error) => {
      console.error('[watch] 无法启动构建:', error.message);
      broadcast('build-error', { message: error.message });
      resolve();
    });
    child.on('close', (code) => {
      const elapsed = Date.now() - started;
      if (code === 0) {
        const summary = stdout.trim().split('\n').filter(Boolean).slice(-1)[0] || '构建完成';
        console.log(`[watch] ✓ ${summary} (${elapsed}ms) → 已通知 ${clients.size} 个预览页刷新`);
        broadcast('reload', { at: Date.now() });
        broadcast('build-ok', { at: Date.now() });
      } else {
        console.error(`[watch] ✗ 构建失败 (exit ${code}):\n${(stderr || stdout).trim()}`);
        broadcast('build-error', { message: (stderr || stdout || ' build failed').trim().slice(0, 600) });
      }
      resolve();
    });
  });
}

async function rebuild(reason) {
  if (building) { pending = true; return; }
  building = true;
  try { await runBuild(reason); } finally { building = false; }
  if (pending) {
    pending = false;
    scheduleRebuild('排队中的改动');
  }
}

function scheduleRebuild(reason) {
  clearTimeout(debounce);
  debounce = setTimeout(() => { rebuild(reason); }, 220);
}

function startWatcher() {
  if (noWatch) {
    console.log('热扫描已关闭 (--no-watch)。');
    return;
  }
  let watched = 0;
  for (const dir of watchDirs) {
    if (!fs.existsSync(dir)) continue;
    try {
      const watcher = fs.watch(dir, { recursive: true }, (eventType, filename) => {
        if (filename && String(filename).includes('spring-tokens.css')) return;
        scheduleRebuild(filename ? `${path.basename(dir)}/${filename}` : path.basename(dir));
      });
      watcher.on('error', (error) => console.error(`[watch] ${path.basename(dir)} 监听出错: ${error.message}`));
      watched += 1;
    } catch (error) {
      console.error(`[watch] 无法监听 ${dir}: ${error.message}`);
    }
  }
  console.log(`热扫描已开启：监听 ${watched} 个源文件夹 (${watchDirs.map((dir) => path.basename(dir)).join('、')})。`);
  console.log('往 动效/<分类>/<新 id>/ 放入 motion.json + demo.html(+ README.md / style.css / script.js) 并保存，已打开的预览页会自动刷新。');
}

/* ------------------------------ HTTP 公共工具 ------------------------------ */

// 所有 /api 响应（含错误、图片、204）都带 no-store 与 CORS；只有 /api 前缀的路径进入 API 路由。
const API_HEADERS = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
};
const API_WRITE_DISABLED = '写接口默认关闭。请用 node tools/serve.mjs 8765 --api-write 启动本地服务后再调用 POST /api/motions。';
const API_UNKNOWN_ENDPOINT = 'Unknown API endpoint';
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const RECIPE_ID_PATTERN = /^[a-z0-9-]+$/;

class ApiProblem extends Error {
  constructor(statusCode, message, headers) {
    super(message);
    this.name = 'ApiProblem';
    this.statusCode = statusCode;
    this.headers = headers || {};
  }
}

function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

function errorMessage(error, fallback = '服务器内部错误。') {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}

function sendJson(response, status, payload, headers) {
  if (response.headersSent) {
    try { response.end(); } catch (error) { /* 连接已断开 */ }
    return;
  }
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    ...API_HEADERS,
    ...(headers || {}),
  });
  response.end(body);
}

function sendApiError(response, status, message, headers) {
  sendJson(response, status, { ok: false, error: message }, headers);
}

function sendPng(response, bytes) {
  if (response.headersSent) {
    try { response.end(); } catch (error) { /* 连接已断开 */ }
    return;
  }
  const image = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  response.writeHead(200, {
    'Content-Type': 'image/png',
    'Content-Length': image.length,
    ...API_HEADERS,
  });
  response.end(image);
}

function sendNoContent(response) {
  response.writeHead(204, {
    ...API_HEADERS,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
  });
  response.end();
}

/* ------------------------------ HTTP API 处理 ------------------------------ */

async function readLibraryRegistry() {
  const registry = await motion.readRegistry();
  if (!registry || !Array.isArray(registry.recipes)) {
    throw new Error('registry.json 缺少 recipes 数组。');
  }
  return registry;
}

function findRecipe(registry, id) {
  return registry.recipes.find((recipe) => recipe && recipe.id === id);
}

function invalidIdProblem(id) {
  return new ApiProblem(404, `无效的动效 id「${id}」：id 只能包含小写英文、数字和连字符。`);
}

function missingRecipeProblem(id) {
  return new ApiProblem(404, `没有找到 id 为「${id}」的动效。可以先用 GET /api/motions?query=关键词 搜索。`);
}

/** GET /api：API 自描述（不暴露服务器绝对路径）。 */
async function describeApi() {
  const registry = await readLibraryRegistry();
  return {
    ok: true,
    name: 'Motion Library API',
    apiVersion: motion.apiVersion || '1.0.0',
    libraryVersion: registry.version,
    description: registry.description,
    counts: registry.counts,
    docs: 'docs/api.md',
    endpoints: {
      search: '/api/motions?query={q}&category={category}&limit={1-30}',
      get: '/api/motions/{id}',
      preview: '/api/motions/{id}/preview',
      poster: '/api/motions/{id}/poster.png',
      storyboard: '/api/motions/{id}/storyboard.png',
      add: 'POST /api/motions',
    },
    writeEnabled: apiWrite,
  };
}

/** GET /api/motions?query=&category=&limit=，q 是 query 的别名；非数字 limit 交回 service 的默认值。 */
async function searchMotions(url) {
  const params = url.searchParams;
  const query = params.get('query') || params.get('q') || '';
  const category = params.get('category') || '';
  const rawLimit = params.get('limit');
  let limit;
  if (rawLimit !== null && rawLimit.trim() !== '') {
    const parsed = Number(rawLimit);
    if (Number.isFinite(parsed)) limit = parsed;
  }
  return motion.search({ query, category, limit });
}

/** GET /api/motions/:id：只返回 recipe，绝不带出 libraryRoot。 */
async function readRecipe(id) {
  if (!RECIPE_ID_PATTERN.test(id)) throw invalidIdProblem(id);
  const registry = await readLibraryRegistry();
  if (!findRecipe(registry, id)) throw missingRecipeProblem(id);
  let value;
  try {
    value = await motion.get({ id });
  } catch (error) {
    const message = errorMessage(error);
    if (/没有找到|not found/i.test(message)) throw new ApiProblem(404, message);
    throw error;
  }
  if (!value || value.ok !== true || !value.recipe) {
    const message = value && typeof value.error === 'string' && value.error ? value.error : `没有找到 id 为「${id}」的动效。`;
    throw new ApiProblem(404, message);
  }
  return { ok: true, recipe: value.recipe };
}

/** GET /api/motions/:id/preview：返回视觉元数据与固定的图片 URL。 */
async function readPreview(id) {
  if (!RECIPE_ID_PATTERN.test(id)) throw invalidIdProblem(id);
  const registry = await readLibraryRegistry();
  const recipe = findRecipe(registry, id);
  if (!recipe) throw missingRecipeProblem(id);
  if (!recipe.visual || !recipe.visual.poster) {
    throw new ApiProblem(409, `动效「${recipe.name}」(${id}) 还没有真实预览图。可以先 GET /api/motions/${id} 获取 HTML/CSS/JS 与 README。`);
  }
  let value;
  try {
    value = await motion.preview({ id });
  } catch (error) {
    const message = errorMessage(error);
    if (/没有找到|not found/i.test(message)) throw new ApiProblem(404, message);
    if (/还没有真实预览图|no preview/i.test(message)) throw new ApiProblem(409, message);
    throw error;
  }
  if (!value || value.ok !== true) {
    const message = value && typeof value.error === 'string' && value.error ? value.error : `动效「${recipe.name}」(${id}) 还没有真实预览图。`;
    throw new ApiProblem(409, message);
  }
  const visual = value.visual || recipe.visual;
  if (!visual || !visual.poster) {
    throw new ApiProblem(409, `动效「${recipe.name}」(${id}) 还没有真实预览图。`);
  }
  return {
    ok: true,
    id: value.id || recipe.id,
    name: value.name || recipe.name,
    categoryLabel: value.categoryLabel || recipe.categoryLabel,
    summary: value.summary || recipe.summary,
    visual,
    posterUrl: `/api/motions/${id}/poster.png`,
    storyboardUrl: visual.storyboard ? `/api/motions/${id}/storyboard.png` : null,
  };
}

/** GET /api/motions/:id/poster.png 与 /storyboard.png：经 service 校验后读取 registry 登记的 PNG 字节。 */
async function readVisualPng(id, slot) {
  if (!RECIPE_ID_PATTERN.test(id)) throw invalidIdProblem(id);
  const registry = await readLibraryRegistry();
  const recipe = findRecipe(registry, id);
  if (!recipe) throw missingRecipeProblem(id);
  const visual = recipe.visual || {};
  const rel = slot === 'poster' ? visual.poster : visual.storyboard;
  const label = slot === 'poster' ? '封面图' : '关键帧分镜';
  if (!rel) {
    throw new ApiProblem(404, `动效「${recipe.name}」(${id}) 没有${label}（尚未生成真实预览）。`);
  }
  let bytes;
  try {
    bytes = await motion.readVisualImage(rel);
  } catch (error) {
    const message = errorMessage(error);
    if (/非法的预览图路径|未登记|读取预览图失败|越界/.test(message)) throw new ApiProblem(404, message);
    throw error;
  }
  if (!bytes || !bytes.length) {
    throw new ApiProblem(404, `动效「${recipe.name}」(${id}) 的${label}文件为空或不存在。`);
  }
  return Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
}

/** 读取请求体；超过上限立刻以 413 结束（剩余数据继续被丢弃，响应仍能送达客户端）。 */
function readRequestBody(request, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    request.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        chunks.length = 0;
        fail(new ApiProblem(413, `请求体超过 ${Math.round(limit / 1024 / 1024)} MiB 上限。`));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    });
    request.on('error', (error) => fail(new ApiProblem(400, `读取请求体失败：${errorMessage(error, '连接中断')}`)));
    request.on('aborted', () => fail(new ApiProblem(400, '请求已中止。')));
  });
}

/** 导入失败的 HTTP 状态：校验类错误 400，内部错误 500。 */
function addErrorStatus(error) {
  const explicit = Number(error && (error.statusCode || error.status));
  if (explicit === 400 || explicit === 409 || explicit === 413 || explicit === 415 || explicit === 422) return explicit;
  const name = String((error && error.name) || '');
  const message = errorMessage(error, '');
  if (name === 'MotionLibraryError' || name === 'ValidationError') return 400;
  if (/导入已撤销|已回滚|缺少必填|必须|过长|已经存在|已存在|不能|只能|无效|非法|冲突|不支持|上限/.test(message)) return 400;
  return 500;
}

/** POST /api/motions：仅 --api-write 时可用；service.add 自身带校验与回滚。 */
async function addMotion(request) {
  if (!apiWrite) throw new ApiProblem(403, API_WRITE_DISABLED);
  const contentType = String(request.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw new ApiProblem(415, 'Content-Type 必须是 application/json。');
  }
  const raw = await readRequestBody(request, MAX_BODY_BYTES);
  let body;
  try {
    body = JSON.parse(raw.toString('utf8'));
  } catch (error) {
    throw new ApiProblem(400, '请求体不是合法的 JSON。');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiProblem(400, '请求体必须是 JSON 对象，包含 id、name、summary、category、demoHtml 等字段。');
  }
  let value;
  try {
    value = await motion.add(body);
  } catch (error) {
    const status = addErrorStatus(error);
    if (status >= 500) console.error('[api] 导入时发生内部错误:', error);
    throw new ApiProblem(status, errorMessage(error, '导入失败。'));
  }
  if (value && value.ok === false) {
    const message = typeof value.error === 'string' && value.error ? value.error : '导入失败。';
    throw new ApiProblem(400, message);
  }
  return value;
}

/** 解析 /api 之后的路径段；每段单独 decode，坏编码返回 400。 */
function splitApiSegments(url) {
  const pathname = url.pathname;
  if (pathname === '/api') return [];
  const rawSegments = pathname.slice('/api/'.length).split('/');
  return rawSegments.map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch (error) {
      throw new ApiProblem(400, '请求路径包含无效的 URL 编码。');
    }
  });
}

function resolveApiRoute(segments) {
  if (segments.length === 0) return { kind: 'index', allow: 'GET, OPTIONS' };
  if (segments[0] !== 'motions') return { kind: 'unknown' };
  if (segments.length === 1) return { kind: 'collection', allow: 'GET, POST, OPTIONS' };
  if (segments.length === 2) return { kind: 'get', id: segments[1], allow: 'GET, OPTIONS' };
  if (segments.length === 3 && segments[2] === 'preview') return { kind: 'preview', id: segments[1], allow: 'GET, OPTIONS' };
  if (segments.length === 3 && segments[2] === 'poster.png') return { kind: 'poster', id: segments[1], allow: 'GET, OPTIONS' };
  if (segments.length === 3 && segments[2] === 'storyboard.png') return { kind: 'storyboard', id: segments[1], allow: 'GET, OPTIONS' };
  return { kind: 'unknown' };
}

async function routeApi(request, response, url) {
  const method = String(request.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    // 预检覆盖全部 /api/*（包括写端点），即使写模式关闭也返回同样的 CORS 能力。
    sendNoContent(response);
    return;
  }
  const segments = splitApiSegments(url);
  const route = resolveApiRoute(segments);
  if (route.kind === 'unknown') throw new ApiProblem(404, API_UNKNOWN_ENDPOINT);

  if (route.kind === 'collection' && method === 'POST') {
    const result = await addMotion(request);
    sendJson(response, 201, result === undefined ? { ok: true } : result);
    return;
  }
  if (method !== 'GET') {
    throw new ApiProblem(405, `该接口不支持 ${method} 方法，请使用 ${route.allow.replace(', OPTIONS', '')}。`, { Allow: route.allow });
  }

  if (route.kind === 'index') {
    sendJson(response, 200, await describeApi());
    return;
  }
  if (route.kind === 'collection') {
    sendJson(response, 200, await searchMotions(url));
    return;
  }
  if (route.kind === 'get') {
    sendJson(response, 200, await readRecipe(route.id));
    return;
  }
  if (route.kind === 'preview') {
    sendJson(response, 200, await readPreview(route.id));
    return;
  }
  if (route.kind === 'poster') {
    sendPng(response, await readVisualPng(route.id, 'poster'));
    return;
  }
  if (route.kind === 'storyboard') {
    sendPng(response, await readVisualPng(route.id, 'storyboard'));
    return;
  }
  throw new ApiProblem(404, API_UNKNOWN_ENDPOINT);
}

async function handleApi(request, response, url) {
  try {
    await routeApi(request, response, url);
  } catch (error) {
    if (response.headersSent) {
      try { response.end(); } catch (endError) { /* 连接已断开 */ }
      return;
    }
    if (error instanceof ApiProblem) {
      sendApiError(response, error.statusCode, error.message, error.headers);
      return;
    }
    console.error('[api] 请求处理失败:', error);
    sendApiError(response, 500, `服务器内部错误：${errorMessage(error)}`);
  }
}

/* ------------------------------ HTTP 静态文件 ------------------------------ */

function injectLive(html) {
  return html.replace('</body>', '<script src="/__live.js"></script>\n</body>');
}

function handleStatic(request, response, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (error) {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Bad request');
    return;
  }
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const target = path.resolve(root, '.' + pathname);
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Forbidden');
    return;
  }
  let file = target;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found: ' + pathname);
    return;
  }
  const ext = path.extname(file).toLowerCase();
  if (ext === '.html' && !noWatch) {
    const html = injectLive(fs.readFileSync(file, 'utf8'));
    response.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : html);
    return;
  }
  response.writeHead(200, {
    'Content-Type': mime[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  fs.createReadStream(file).pipe(response);
}

const server = http.createServer((request, response) => {
  let url;
  try {
    url = new URL(request.url || '/', 'http://' + host + ':' + port);
  } catch (error) {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Bad request');
    return;
  }

  // 只有 /api 与 /api/* 进入 API 路由；其他路径（含 /__events、/__live.js）保持原有静态预览行为。
  if (isApiPath(url.pathname)) {
    handleApi(request, response, url).catch((error) => {
      console.error('[api] 未捕获的 API 错误:', error);
      if (!response.headersSent) sendApiError(response, 500, '服务器内部错误。');
      else { try { response.end(); } catch (endError) { /* 连接已断开 */ } }
    });
    return;
  }

  try {
    if (url.pathname === '/__events') {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      response.write('retry: 600\n\n');
      response.write(': connected\n\n');
      clients.add(response);
      request.on('close', () => clients.delete(response));
      return;
    }
    if (url.pathname === '/__live.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(liveScript);
      return;
    }
    handleStatic(request, response, url);
  } catch (error) {
    if (response.headersSent) {
      try { response.end(); } catch (endError) { /* 连接已断开 */ }
      return;
    }
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Server error: ' + error.message);
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`端口 ${port} 已被占用。换一个端口: node tools/serve.mjs ${port + 1}`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`动效库预览已启动: http://${host}:${port}/`);
  console.log(`HTTP API 已就绪: http://${host}:${port}/api`);
  console.log(apiWrite
    ? '写模式已开启 (--api-write)：POST /api/motions 可导入新动效（会写入 动效/ 并重建）。'
    : '写模式已关闭：仅提供只读 API；加 --api-write 可启用 POST /api/motions。');
  if (!noWatch) startWatcher();
  console.log('按 Ctrl+C 停止。');
});
