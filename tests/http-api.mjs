// Pure Node tests for the public HTTP API exposed by tools/serve.mjs.
// 启动真实预览服务器子进程（--no-watch --api-write），用 Node 内置 fetch 逐项断言；不联网、不依赖测试框架。
// Run: node tests/http-api.mjs
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const servePath = path.join(root, 'tools', 'serve.mjs');

const servers = [];
let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
    return true;
  }
  failed += 1;
  const extra = detail ? ` :: ${String(detail).replace(/\s+/g, ' ').slice(0, 400)}` : '';
  console.error(`FAIL  ${name}${extra}`);
  return false;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = address && typeof address === 'object' ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

function startServer(port, extraArgs) {
  const child = spawn(process.execPath, [servePath, String(port), '--no-watch', ...extraArgs], {
    cwd: root,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const server = { child, port, base: `http://127.0.0.1:${port}`, output: '' };
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => { server.output += chunk; });
  child.stderr.on('data', (chunk) => { server.output += chunk; });
  child.on('error', (error) => { server.output += `\n[spawn error] ${error.message}`; });
  servers.push(server);
  return server;
}

async function waitForApi(server, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = '';
  while (Date.now() < deadline) {
    if (server.child.exitCode !== null || server.child.signalCode) {
      throw new Error(`服务器提前退出 (exit ${server.child.exitCode}, signal ${server.child.signalCode})：\n${server.output}`);
    }
    try {
      const response = await fetch(`${server.base}/api`, { signal: AbortSignal.timeout(1500) });
      await response.arrayBuffer();
      if (response.status === 200) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  throw new Error(`等待 ${server.base}/api 就绪超时 (${timeoutMs}ms，最后错误: ${lastError})：\n${server.output}`);
}

async function stopServer(server) {
  const { child } = server;
  if (child.exitCode !== null || child.signalCode) return;
  const closed = new Promise((resolve) => child.once('close', resolve));
  try { child.kill(); } catch (error) { /* 可能已经退出 */ }
  const finished = await Promise.race([
    closed.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), 3000)),
  ]);
  if (!finished && child.exitCode === null) {
    try { child.kill('SIGKILL'); } catch (error) { /* 可能已经退出 */ }
    await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 1500))]);
  }
}

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch (error) {
    body = { ok: false, error: `not JSON: ${text.slice(0, 200)}` };
  }
  return { response, body, text };
}

async function requestPng(url) {
  const response = await fetch(url);
  const bytes = Buffer.from(await response.arrayBuffer());
  return { response, bytes, contentType: response.headers.get('content-type') || '' };
}

function isPng(bytes) {
  return bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
}

async function main() {
  /* ------------------------- 写模式服务器（--api-write） ------------------------- */
  const writePort = await getFreePort();
  const writeServer = startServer(writePort, ['--api-write']);
  await waitForApi(writeServer);
  const base = writeServer.base;

  check(
    '启动日志打印预览地址、API base 与写模式状态',
    writeServer.output.includes('预览已启动') && writeServer.output.includes(`${base}/api`) && writeServer.output.includes('写模式已开启'),
    writeServer.output,
  );

  // 1. GET /api
  const index = await requestJson(`${base}/api`);
  check(
    'GET /api 返回 200 JSON ok=true',
    index.response.status === 200 && (index.response.headers.get('content-type') || '').includes('application/json') && index.body.ok === true,
    `${index.response.status} ${index.response.headers.get('content-type')}`,
  );
  check(
    'GET /api 响应带 CORS * 与 Cache-Control: no-store',
    index.response.headers.get('access-control-allow-origin') === '*' && index.response.headers.get('cache-control') === 'no-store',
    `cors=${index.response.headers.get('access-control-allow-origin')} cache=${index.response.headers.get('cache-control')}`,
  );
  check(
    'GET /api 字段齐全（name/apiVersion/libraryVersion/description/counts/docs）',
    index.body.name === 'Motion Library API'
      && typeof index.body.apiVersion === 'string' && index.body.apiVersion.length > 0
      && typeof index.body.libraryVersion === 'string' && index.body.libraryVersion.length > 0
      && typeof index.body.description === 'string' && index.body.description.length > 0
      && Boolean(index.body.counts) && typeof index.body.counts === 'object'
      && index.body.docs === 'docs/api.md',
    index.text.slice(0, 240),
  );
  check('GET /api counts.recipes >= 35', Boolean(index.body.counts) && index.body.counts.recipes >= 35, JSON.stringify(index.body.counts));
  check(
    'GET /api writeEnabled=true 且 endpoints 字段精确',
    index.body.writeEnabled === true
      && JSON.stringify(index.body.endpoints) === JSON.stringify({
        search: '/api/motions?query={q}&category={category}&limit={1-30}',
        get: '/api/motions/{id}',
        preview: '/api/motions/{id}/preview',
        poster: '/api/motions/{id}/poster.png',
        storyboard: '/api/motions/{id}/storyboard.png',
        add: 'POST /api/motions',
      }),
    JSON.stringify(index.body.endpoints),
  );
  const countBefore = index.body.counts ? index.body.counts.recipes : -1;

  // 2. GET /api/motions
  const search = await requestJson(`${base}/api/motions?query=${encodeURIComponent('摆锤')}&limit=5`);
  check(
    'GET /api/motions?query=摆锤&limit=5 返回 200 且形状为 ok/total/returned/items',
    search.response.status === 200 && search.body.ok === true
      && typeof search.body.total === 'number' && typeof search.body.returned === 'number' && Array.isArray(search.body.items),
    search.text.slice(0, 240),
  );
  check(
    '搜索 total>=1、returned<=5 且与 items 长度一致',
    typeof search.body.total === 'number' && search.body.total >= 1 && Array.isArray(search.body.items) && search.body.items.length <= 5 && search.body.returned === search.body.items.length,
    `total=${search.body.total} returned=${search.body.returned} items=${search.body.items && search.body.items.length}`,
  );
  const pendulumItem = Array.isArray(search.body.items) ? search.body.items.find((item) => item.id === 'pendulum-switch') : undefined;
  check(
    '搜索结果含 pendulum-switch 且 hasVisual=true',
    Boolean(pendulumItem) && pendulumItem.hasVisual === true,
    JSON.stringify(Array.isArray(search.body.items) ? search.body.items.map((item) => item.id) : search.body.items),
  );
  const alias = await requestJson(`${base}/api/motions?q=${encodeURIComponent('摆锤')}&limit=5`);
  check(
    'q 可作为 query 的别名',
    alias.response.status === 200 && alias.body.ok === true && Array.isArray(alias.body.items) && alias.body.items.some((item) => item.id === 'pendulum-switch'),
    alias.text.slice(0, 240),
  );
  const badLimit = await requestJson(`${base}/api/motions?limit=not-a-number`);
  check(
    '非数字 limit 不报错并回退默认值',
    badLimit.response.status === 200 && badLimit.body.ok === true && Array.isArray(badLimit.body.items) && badLimit.body.items.length <= 10,
    `${badLimit.response.status} ${badLimit.text.slice(0, 160)}`,
  );
  const categorySearch = await requestJson(`${base}/api/motions?category=${encodeURIComponent('奇想')}&limit=30`);
  check(
    'category 过滤可用（奇想）',
    categorySearch.response.status === 200 && categorySearch.body.ok === true && categorySearch.body.total >= 1
      && Array.isArray(categorySearch.body.items) && categorySearch.body.items.every((item) => item.categoryLabel === '奇想'),
    `${categorySearch.response.status} ${categorySearch.text.slice(0, 160)}`,
  );

  // 3. GET /api/motions/:id
  const get = await requestJson(`${base}/api/motions/pendulum-switch`);
  check(
    'GET /api/motions/pendulum-switch 返回 200 且只有 ok/recipe（无 libraryRoot）',
    get.response.status === 200 && get.body.ok === true && Boolean(get.body.recipe) && typeof get.body.recipe === 'object' && !('libraryRoot' in get.body) && !('libraryRoot' in get.body.recipe),
    `${get.response.status} ${get.text.slice(0, 200)}`,
  );
  const recipe = get.body.recipe || {};
  check('recipe.html 含 data-ml-pswing', typeof recipe.html === 'string' && recipe.html.includes('data-ml-pswing'), typeof recipe.html);
  check(
    'recipe.dependencies.css 含 motion/motion.css',
    Array.isArray(recipe.dependencies && recipe.dependencies.css) && recipe.dependencies.css.includes('motion/motion.css'),
    JSON.stringify(recipe.dependencies),
  );
  check(
    'recipe 含 readmeText 与 visual',
    typeof recipe.readmeText === 'string' && recipe.readmeText.length > 0 && Boolean(recipe.visual) && typeof recipe.visual.poster === 'string' && Array.isArray(recipe.visual.frames),
    `readme=${typeof recipe.readmeText} visual=${Boolean(recipe.visual)}`,
  );

  // 4. GET /api/motions/:id/preview
  const preview = await requestJson(`${base}/api/motions/pendulum-switch/preview`);
  const visual = preview.body.visual || {};
  check(
    'GET preview 返回 200 且字段齐全（id/name/categoryLabel/summary/visual）',
    preview.response.status === 200 && preview.body.ok === true && preview.body.id === 'pendulum-switch'
      && typeof preview.body.name === 'string' && typeof preview.body.categoryLabel === 'string'
      && typeof preview.body.summary === 'string' && Boolean(preview.body.visual) && typeof preview.body.visual === 'object',
    `${preview.response.status} ${preview.text.slice(0, 200)}`,
  );
  check('preview.visual.frames.length >= 2', Array.isArray(visual.frames) && visual.frames.length >= 2, `frames=${visual.frames && visual.frames.length}`);
  check(
    'preview.posterUrl 与 storyboardUrl 正确',
    preview.body.posterUrl === '/api/motions/pendulum-switch/poster.png' && preview.body.storyboardUrl === '/api/motions/pendulum-switch/storyboard.png',
    `${preview.body.posterUrl} | ${preview.body.storyboardUrl}`,
  );
  check(
    'preview.visual 带 poster/storyboard/frames',
    typeof visual.poster === 'string' && typeof visual.storyboard === 'string' && Array.isArray(visual.frames) && visual.frames.every((frame) => frame && frame.label && frame.caption),
    JSON.stringify(Object.keys(visual)),
  );

  // 5. 图片端点
  const poster = await requestPng(`${base}/api/motions/pendulum-switch/poster.png`);
  check(
    'poster.png 返回 200 + image/png',
    poster.response.status === 200 && poster.contentType.toLowerCase().includes('image/png'),
    `${poster.response.status} ${poster.contentType}`,
  );
  check(
    'poster.png 是 PNG 签名（89 50 4E 47）、>2000 bytes 且 Content-Length 正确',
    isPng(poster.bytes) && poster.bytes.length > 2000 && Number(poster.response.headers.get('content-length')) === poster.bytes.length,
    `bytes=${poster.bytes.length} content-length=${poster.response.headers.get('content-length')}`,
  );
  check(
    'poster.png 同样带 CORS 与 no-store',
    poster.response.headers.get('access-control-allow-origin') === '*' && poster.response.headers.get('cache-control') === 'no-store',
    `cors=${poster.response.headers.get('access-control-allow-origin')} cache=${poster.response.headers.get('cache-control')}`,
  );
  const posterWithQuery = await requestPng(`${base}/api/motions/pendulum-switch/poster.png?x=1&cacheBust=2`);
  check(
    'poster.png 不受 query 影响',
    posterWithQuery.response.status === 200 && isPng(posterWithQuery.bytes) && Buffer.compare(poster.bytes, posterWithQuery.bytes) === 0,
    `${posterWithQuery.response.status} bytes=${posterWithQuery.bytes.length}`,
  );
  const storyboard = await requestPng(`${base}/api/motions/pendulum-switch/storyboard.png`);
  check(
    'storyboard.png 返回 200 + image/png，PNG 签名且 >2000 bytes',
    storyboard.response.status === 200 && storyboard.contentType.toLowerCase().includes('image/png') && isPng(storyboard.bytes) && storyboard.bytes.length > 2000,
    `${storyboard.response.status} ${storyboard.contentType} bytes=${storyboard.bytes.length}`,
  );

  // 6. 错误与路由
  const missing = await requestJson(`${base}/api/motions/nope`);
  check(
    '未知 id 返回 404 JSON ok=false + 中文错误',
    missing.response.status === 404 && (missing.response.headers.get('content-type') || '').includes('application/json')
      && missing.body.ok === false && typeof missing.body.error === 'string' && missing.body.error.length > 0,
    `${missing.response.status} ${missing.text.slice(0, 160)}`,
  );
  const missingPreview = await requestJson(`${base}/api/motions/nope/preview`);
  check('未知 id 的 preview 返回 404 JSON', missingPreview.response.status === 404 && missingPreview.body.ok === false, `${missingPreview.response.status} ${missingPreview.text.slice(0, 120)}`);
  const missingPoster = await requestJson(`${base}/api/motions/nope/poster.png`);
  check('未知 id 的 poster 返回 404 JSON', missingPoster.response.status === 404 && missingPoster.body.ok === false, `${missingPoster.response.status} ${missingPoster.text.slice(0, 120)}`);
  const missingStoryboard = await requestJson(`${base}/api/motions/nope/storyboard.png`);
  check('未知 id 的 storyboard 返回 404 JSON', missingStoryboard.response.status === 404 && missingStoryboard.body.ok === false, `${missingStoryboard.response.status} ${missingStoryboard.text.slice(0, 120)}`);
  const traversal = await requestJson(`${base}/api/motions/${encodeURIComponent('../../registry.json')}`);
  check('路径穿越 id 返回 404 JSON', traversal.response.status === 404 && traversal.body.ok === false, `${traversal.response.status} ${traversal.text.slice(0, 120)}`);
  const badEncoding = await fetch(`${base}/api/motions/%E0%A4%A`);
  const badEncodingBody = await badEncoding.json().catch(() => null);
  check('坏 URL 编码返回 400 JSON', badEncoding.status === 400 && Boolean(badEncodingBody) && badEncodingBody.ok === false, `${badEncoding.status}`);
  const unknown = await requestJson(`${base}/api/unknown`);
  check(
    'GET /api/unknown 返回 404 JSON {"ok":false,"error":"Unknown API endpoint"}',
    unknown.response.status === 404 && unknown.body.ok === false && unknown.body.error === 'Unknown API endpoint',
    `${unknown.response.status} ${unknown.text.slice(0, 160)}`,
  );
  const unknownSub = await requestJson(`${base}/api/motions/pendulum-switch/other.png`);
  check('未知子资源返回 404 JSON', unknownSub.response.status === 404 && unknownSub.body.ok === false, `${unknownSub.response.status} ${unknownSub.text.slice(0, 120)}`);
  const methodNotAllowed = await requestJson(`${base}/api/motions/pendulum-switch`, { method: 'PUT' });
  check(
    '不支持的方法返回 405 JSON 与 Allow 头',
    methodNotAllowed.response.status === 405 && methodNotAllowed.body.ok === false && (methodNotAllowed.response.headers.get('allow') || '').includes('GET'),
    `${methodNotAllowed.response.status} allow=${methodNotAllowed.response.headers.get('allow')} ${methodNotAllowed.text.slice(0, 120)}`,
  );
  const options = await fetch(`${base}/api/motions`, { method: 'OPTIONS' });
  await options.arrayBuffer();
  check(
    'OPTIONS /api/* 返回 204 与 CORS 预检头',
    options.status === 204
      && options.headers.get('access-control-allow-origin') === '*'
      && (options.headers.get('access-control-allow-methods') || '').includes('POST')
      && (options.headers.get('access-control-allow-methods') || '').includes('GET')
      && (options.headers.get('access-control-allow-headers') || '').toLowerCase().includes('content-type')
      && options.headers.get('access-control-max-age') === '600',
    `${options.status} methods=${options.headers.get('access-control-allow-methods')} headers=${options.headers.get('access-control-allow-headers')} max-age=${options.headers.get('access-control-max-age')}`,
  );

  // 静态预览行为保持不变
  const home = await fetch(`${base}/`);
  const homeText = await home.text();
  check(
    '静态首页仍可访问（/）且未被当作 API',
    home.status === 200 && (home.headers.get('content-type') || '').includes('text/html') && /<html[\s>]/i.test(homeText),
    `${home.status} ${home.headers.get('content-type')}`,
  );
  const live = await fetch(`${base}/__live.js`);
  const liveText = await live.text();
  check('SSE 客户端脚本 /__live.js 仍可访问', live.status === 200 && liveText.includes('EventSource') && liveText.includes('/__events'), `${live.status}`);
  const staticRegistry = await fetch(`${base}/registry.json`);
  await staticRegistry.arrayBuffer();
  check('静态 registry.json 仍可访问', staticRegistry.status === 200 && (staticRegistry.headers.get('content-type') || '').includes('application/json'), `${staticRegistry.status}`);
  // SSE 端点不会主动结束：拿到响应头后立刻取消读取，避免连接挂住测试进程。
  let eventsStatus = 0;
  let eventsType = '';
  let eventsError = '';
  const eventsController = new AbortController();
  const eventsTimer = setTimeout(() => eventsController.abort(), 1500);
  try {
    const events = await fetch(`${base}/__events`, { signal: eventsController.signal });
    eventsStatus = events.status;
    eventsType = events.headers.get('content-type') || '';
    if (events.body) await events.body.cancel().catch(() => {});
  } catch (error) {
    eventsError = error instanceof Error ? error.message : String(error);
  } finally {
    clearTimeout(eventsTimer);
  }
  check(
    '/__events 仍返回 SSE 流',
    eventsStatus === 200 && eventsType.includes('text/event-stream'),
    `${eventsStatus} ${eventsType} ${eventsError}`.trim(),
  );

  // 7. 写端点（--api-write）
  const emptyPost = await requestJson(`${base}/api/motions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  check(
    'POST /api/motions 空对象 {} 返回 400 JSON ok=false',
    emptyPost.response.status === 400 && emptyPost.body.ok === false && typeof emptyPost.body.error === 'string' && /缺少必填字段/.test(emptyPost.body.error),
    `${emptyPost.response.status} ${emptyPost.text.slice(0, 160)}`,
  );
  const afterEmpty = await requestJson(`${base}/api`);
  check(
    '失败导入后库未改变（counts.recipes 前后一致）',
    Boolean(afterEmpty.body.counts) && afterEmpty.body.counts.recipes === countBefore && afterEmpty.body.writeEnabled === true,
    `${countBefore} -> ${afterEmpty.body.counts && afterEmpty.body.counts.recipes}`,
  );
  const badJson = await requestJson(`${base}/api/motions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });
  check('POST 非法 JSON 返回 400 JSON', badJson.response.status === 400 && badJson.body.ok === false && typeof badJson.body.error === 'string', `${badJson.response.status} ${badJson.text.slice(0, 120)}`);
  const arrayBody = await requestJson(`${base}/api/motions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '[]',
  });
  check('POST 非对象 JSON 返回 400 JSON', arrayBody.response.status === 400 && arrayBody.body.ok === false, `${arrayBody.response.status} ${arrayBody.text.slice(0, 120)}`);
  const wrongType = await requestJson(`${base}/api/motions`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: '{}',
  });
  check('POST 非 application/json 返回 415 JSON', wrongType.response.status === 415 && wrongType.body.ok === false, `${wrongType.response.status} ${wrongType.text.slice(0, 120)}`);
  const oversized = await requestJson(`${base}/api/motions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: `{"id":"oversized-test","padding":"${'x'.repeat(2 * 1024 * 1024)}"}`,
  });
  check('POST 超过 2 MiB 请求体返回 413 JSON', oversized.response.status === 413 && oversized.body.ok === false, `${oversized.response.status} ${oversized.text.slice(0, 120)}`);
  const afterAll = await requestJson(`${base}/api`);
  check(
    '非法/超限 POST 后库仍未改变',
    Boolean(afterAll.body.counts) && afterAll.body.counts.recipes === countBefore,
    `${countBefore} -> ${afterAll.body.counts && afterAll.body.counts.recipes}`,
  );

  /* ------------------------- 只读服务器（默认，不带 --api-write） ------------------------- */
  const readPort = await getFreePort();
  const readServer = startServer(readPort, []);
  await waitForApi(readServer);
  const readBase = readServer.base;
  check('默认启动时日志显示写模式已关闭', readServer.output.includes('写模式已关闭') && readServer.output.includes(`${readBase}/api`), readServer.output);
  const readIndex = await requestJson(`${readBase}/api`);
  check(
    '只读服务器 GET /api 返回 writeEnabled=false',
    readIndex.response.status === 200 && readIndex.body.ok === true && readIndex.body.writeEnabled === false && Boolean(readIndex.body.endpoints) && typeof readIndex.body.endpoints.get === 'string',
    readIndex.text.slice(0, 200),
  );
  const denied = await requestJson(`${readBase}/api/motions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  check(
    '写模式关闭时 POST /api/motions 返回 403 JSON 与约定错误信息',
    denied.response.status === 403 && denied.body.ok === false
      && denied.body.error === '写接口默认关闭。请用 node tools/serve.mjs 8765 --api-write 启动本地服务后再调用 POST /api/motions。',
    `${denied.response.status} ${denied.text.slice(0, 200)}`,
  );
  check(
    '403 响应同样带 JSON Content-Type、CORS 与 no-store',
    (denied.response.headers.get('content-type') || '').includes('application/json')
      && denied.response.headers.get('access-control-allow-origin') === '*'
      && denied.response.headers.get('cache-control') === 'no-store',
    `${denied.response.headers.get('content-type')} cors=${denied.response.headers.get('access-control-allow-origin')}`,
  );
  const readSearch = await requestJson(`${readBase}/api/motions?limit=1`);
  check('写模式关闭时读端点仍可用', readSearch.response.status === 200 && readSearch.body.ok === true && Array.isArray(readSearch.body.items) && readSearch.body.items.length === 1, `${readSearch.response.status} ${readSearch.text.slice(0, 120)}`);
  const readPoster = await requestPng(`${readBase}/api/motions/pendulum-switch/poster.png`);
  check('写模式关闭时图片端点仍可用', readPoster.response.status === 200 && isPng(readPoster.bytes), `${readPoster.response.status}`);
  const readAfterDenied = await requestJson(`${readBase}/api`);
  check(
    '只读服务器拒绝 POST 后库未改变',
    Boolean(readAfterDenied.body.counts) && readAfterDenied.body.counts.recipes === countBefore,
    `${countBefore} -> ${readAfterDenied.body.counts && readAfterDenied.body.counts.recipes}`,
  );
}

let unexpected = null;
try {
  await main();
} catch (error) {
  unexpected = error;
  failed += 1;
  console.error(`FAIL  测试执行中断 :: ${error instanceof Error ? error.stack || error.message : String(error)}`);
} finally {
  await Promise.all(servers.map((server) => stopServer(server)));
}

if (unexpected || failed > 0 || passed === 0) {
  console.error(`\n${failed} check(s) failed (${passed} passed).`);
  process.exit(1);
}
console.log(`\n${passed} checks passed`);
