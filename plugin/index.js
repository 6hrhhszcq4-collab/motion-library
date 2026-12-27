// DeepSeek Harness 插件（宿主侧）：把本地动效库接进来。
//   1. 注册三个 Agent 工具：motion_search / motion_get / motion_add
//   2. 注册只读数据路由 /api/motion-library/data，供侧边栏画廊面板读取
//   3. 注册 motion-library 技能，教 Agent 何时以及怎样查阅、导入动效
// 不依赖任何 DSH 内部包；关闭插件后这些注册会自动撤销，库文件不受影响。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLibraryService } from './lib/library.js';
import { buildTools } from './lib/tools.js';

export const name = 'motion-library';
export const inject = ['tools'];

const pluginDir = path.dirname(fileURLToPath(import.meta.url));

function readSkill() {
  const file = path.join(pluginDir, 'skills', 'motion-library', 'SKILL.md');
  const normalized = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*\n?/.exec(normalized);
  if (!match) throw new Error('SKILL.md 缺少 frontmatter');
  let skillName = '';
  let description = '';
  for (const rawLine of match[1].split('\n')) {
    const kv = /^([A-Za-z][A-Za-z0-9_-]*):[ \t]*(.*)$/.exec(rawLine.trim());
    if (!kv) continue;
    const value = kv[2].trim().replace(/^"(.*)"$/s, '$1').trim();
    if (kv[1] === 'name') skillName = value;
    else if (kv[1] === 'description') description = value;
  }
  const content = normalized.slice(match[0].length).trimStart();
  if (!skillName || !description || !content) throw new Error('SKILL.md 的 name / description / 正文不能为空');
  return { name: skillName, description, content, resourceBase: { kind: 'directory', path: path.dirname(file) }, source: 'runtime' };
}

export function apply(ctx, config = {}) {
  const warn = (message) => {
    try { ctx.logger?.warn?.(message); } catch { /* 告警失败不影响宿主 */ }
  };

  const libraryRoot = typeof config?.libraryRoot === 'string' && config.libraryRoot.trim()
    ? path.resolve(pluginDir, config.libraryRoot)
    : path.resolve(pluginDir, '..');
  const service = createLibraryService({ root: libraryRoot });

  try {
    if (!fs.existsSync(path.join(libraryRoot, 'registry.json'))) {
      warn(`[motion-library] 没找到动效库索引：${path.join(libraryRoot, 'registry.json')}。请检查插件配置 libraryRoot。`);
    }
  } catch { /* 只是启动提示 */ }

  /* ------------------------------ Agent 工具 ------------------------------ */
  const getAttachments = () => {
    try { return typeof ctx.get === 'function' ? ctx.get('attachments') : ctx.attachments; } catch { return undefined; }
  };
  const toolOptions = { getAttachments };
  const registerTools = () => {
    for (const tool of buildTools(service, toolOptions)) {
      try {
        const dispose = ctx.tools.register(tool);
        if (typeof dispose === 'function' && typeof ctx.effect === 'function') {
          ctx.effect(() => dispose);
        }
      } catch (error) {
        warn(`[motion-library] 工具 ${tool.name} 注册失败：${error instanceof Error ? error.message : String(error)}`);
      }
    }
  };
  if (ctx.tools && typeof ctx.tools.register === 'function') registerTools();
  else if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (scope) => {
      for (const tool of buildTools(service, toolOptions)) {
        try {
          const dispose = scope.tools.register(tool);
          if (typeof dispose === 'function' && typeof scope.effect === 'function') scope.effect(() => dispose);
        } catch (error) {
          warn(`[motion-library] 工具 ${tool.name} 注册失败：${error instanceof Error ? error.message : String(error)}`);
        }
      }
    });
  }

  /* ------------------------------ 面板数据路由 ------------------------------ */
  async function handleData(request) {
    const baseHeaders = { 'cache-control': 'no-store' };
    try {
      if (request.method !== 'GET') {
        return new Response(JSON.stringify({ ok: false, error: 'method not allowed' }), {
          status: 405,
          headers: { ...baseHeaders, allow: 'GET', 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const current = service.revision();
      const ifNoneMatch = request.headers.get('if-none-match');
      if (ifNoneMatch && ifNoneMatch === current) {
        return new Response(null, { status: 304, headers: { ...baseHeaders, etag: current } });
      }
      const data = service.getData();
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: { ...baseHeaders, 'content-type': 'application/json; charset=utf-8', etag: data.revision },
      });
    } catch (error) {
      return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }), {
        status: 500,
        headers: { ...baseHeaders, 'content-type': 'application/json; charset=utf-8' },
      });
    }
  }

  const registerRoute = (scope) => {
    try {
      const pending = scope.connection.fetch.register({
        path: '/api/motion-library/data',
        methods: ['GET'],
        requestBody: 'buffered',
        fetch: handleData,
      });
      let disposed = false;
      let dispose = null;
      Promise.resolve(pending).then((fn) => {
        if (typeof fn !== 'function') return;
        if (disposed) { try { fn(); } catch { /* 已卸载 */ } }
        else dispose = fn;
      }).catch((error) => warn(`[motion-library] 数据路由注册失败：${error instanceof Error ? error.message : String(error)}`));
      if (typeof scope.effect === 'function') {
        scope.effect(() => () => {
          disposed = true;
          try { dispose?.(); } catch { /* 忽略 */ }
        });
      }
    } catch (error) {
      warn(`[motion-library] 数据路由注册失败：${error instanceof Error ? error.message : String(error)}`);
    }
  };

  if (typeof ctx.inject === 'function') {
    ctx.inject(['connection'], registerRoute);
  } else if (ctx.connection?.fetch?.register) {
    registerRoute(ctx);
  } else {
    warn('[motion-library] 当前宿主没有 connection 服务，侧边栏画廊无法取数（AI 工具仍可用）。');
  }

  /* ------------------------------ 技能 ------------------------------ */
  if (typeof ctx.inject === 'function') {
    ctx.inject(['skills'], (scope) => {
      try {
        const skill = readSkill();
        if (typeof scope.effect === 'function') scope.effect(() => scope.skills.register(skill));
        else scope.skills.register(skill);
      } catch (error) {
        warn(`[motion-library] 技能注册失败：${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }

  /* ------------------------------ 开局提示词 ------------------------------ */
  // 每次组装系统提示时都会带上这一段：AI 不用先发现技能/工具，也知道这里有用户自己的本地动效库可查可用。
  function buildPromptGuide() {
    let inventory = '本机用户自建的网页动效库。';
    try {
      const registry = service.readRegistry();
      const cats = registry.categories.map((category) => `${category.label} ${category.count}`).join('、');
      inventory = `本机用户自建的「动效库」已接入本会话：${registry.recipes.length} 个原生 HTML/CSS/JS 配方，分类有 ${cats}。`;
    } catch { /* 库暂时不可读时仍告诉模型工具入口 */ }
    return [
      '## 本机动效库（用户已安装的 DeepSeek Harness 插件）',
      inventory,
      '左侧导航的「动效库」面板是用户看的实时画廊；你可以直接调用这些工具：',
      '- `motion_search`：按关键词/分类查候选（关键词匹配 id、名称、摘要、分类、标签与适用场景），返回 id、摘要、标签和是否有预览。',
      '- `motion_preview`：按 id 看真实封面截图与关键帧分镜，图片会作为图像直接返回给你。**选型前先看图，不要只凭文字猜长相。**',
      '- `motion_get`：取一个配方的完整 HTML、CSS/JS 依赖顺序、参数、无障碍与减弱动效说明，也会附上预览图。',
      '- `motion_add`：用户要收藏/新写一个动效时，把它导入本机库并自动重建校验；随后会自动运行新动效、生成真实 UI 预览（封面 + 关键帧分镜）再校验，让新配方也能立刻被看见。导入时请把 summary 写清（是什么、什么时候用），并尽量带上中英文 tags 与 bestFor，方便其他 AI 搜到。',
      '当任务需要加载态、按钮反馈、主题/页面切换、播放器、表单或奇想动效时，先查这个库再动手：通常顺序是 `motion_search` → `motion_preview` → `motion_get`。复用代码时照 `dependencies` 顺序引入，并保留无障碍与 `prefers-reduced-motion` 行为。',
    ].join('\n');
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['systemPrompt'], (scope) => {
      try {
        const register = () => scope.systemPrompt.section({
          name: 'motion-library:guide',
          order: 3300,
          text: () => buildPromptGuide(),
        });
        if (typeof scope.effect === 'function') scope.effect(register);
        else register();
      } catch (error) {
        warn(`[motion-library] 系统提示注入失败：${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }
}
