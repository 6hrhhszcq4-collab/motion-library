// 动效库本地预览服务器(零依赖)。
// 默认监听 动效/ 等源文件夹：新增 / 修改一个动效文件夹 → 自动重建 → 已打开的预览页自动刷新。
// 用法: node tools/serve.mjs [port] [--no-watch]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const noWatch = args.includes('--no-watch');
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

/* ------------------------------ HTTP ------------------------------ */

function injectLive(html) {
  return html.replace('</body>', '<script src="/__live.js"></script>\n</body>');
}

const server = http.createServer((request, response) => {
  try {
    const url = new URL(request.url || '/', 'http://' + host + ':' + port);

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
  } catch (error) {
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
  if (!noWatch) startWatcher();
  console.log('按 Ctrl+C 停止。');
});
