// 给 Agent 的三个工具：motion_search / motion_get / motion_add。
// 只使用 DSH 的 ToolDefinition 形状（name / description / parameters / output / execute），
// 不导入 DSH 内部包，安装时不需要额外依赖。
import { MotionLibraryError } from './library.js';

const OUTPUT_SCHEMA = { type: 'object', additionalProperties: true };

function oneText(text) {
  return [{ type: 'text', text }];
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 把配方的真实预览 PNG 保存为 DSH 图片附件，并把附件引用放进结构化返回值。
 * render 再把它投射为 [{type:'text'},{type:'image',attachment}] 内容块，模型就能真正看到画面。
 * 没有附件服务时降级为只给出图片路径（模型可自行 read_image）。
 */
async function attachPreviewImages(value, service, getAttachments) {
  const target = value && value.recipe ? value.recipe : value;
  const visual = target && target.visual;
  if (!value || !value.ok || !visual) return value;
  const attachments = typeof getAttachments === 'function' ? getAttachments() : undefined;
  const previewImages = [];
  for (const kind of ['poster', 'storyboard']) {
    const rel = visual[kind];
    if (!rel) continue;
    const entry = {
      kind,
      path: rel,
      label: kind === 'poster' ? '封面预览（POSTER 帧）' : `关键帧分镜（${visual.frames?.length || 0} 帧）`,
    };
    if (!attachments || typeof attachments.saveImage !== 'function') {
      entry.note = '当前会话没有可用的图片附件服务；可直接用 read_image 读取 path。';
      previewImages.push(entry);
      continue;
    }
    try {
      const data = service.readVisualImage(rel);
      const ref = await attachments.saveImage({ data: new Uint8Array(data), mediaType: 'image/png', name: `${target.id}-${kind}.png` });
      entry.attachment = {
        attachmentId: ref.attachmentId,
        mediaType: ref.mediaType,
        bytes: ref.bytes,
        width: ref.width,
        height: ref.height,
        ...(ref.name === undefined ? {} : { name: ref.name }),
      };
      entry.width = ref.width;
      entry.height = ref.height;
    } catch (error) {
      entry.error = `预览图转交失败：${messageOf(error)}`;
    }
    previewImages.push(entry);
  }
  return { ...value, previewImages };
}

/** 把 previewImages 里的附件引用变成真正的图片内容块，插在主文本之后。 */
function previewBlocks(value) {
  const blocks = [];
  for (const entry of value.previewImages || []) {
    if (!entry.attachment) continue;
    const size = entry.width ? ` · ${entry.width}×${entry.height}px` : '';
    blocks.push({ type: 'text', text: `【${entry.label}${size}】` });
    blocks.push({ type: 'image', attachment: entry.attachment });
  }
  return blocks;
}

function renderSearch(value) {
  if (!value.ok) return oneText(value.error || '搜索失败。');
  if (!value.items.length) {
    return oneText('没有匹配的动效。可以换一个关键词或去掉分类筛选；也可以先 motion_search 不带参数列出全部。');
  }
  const lines = value.items.map((item) => {
    const tags = item.tags.length ? ` · 标签：${item.tags.join('、')}` : '';
    const visual = item.hasVisual ? ' · 有真实预览图' : '';
    return `- **${item.id}** · ${item.name} · ${item.categoryLabel}${visual}\n  ${item.summary}${tags}`;
  });
  return oneText([
    `共找到 ${value.total} 个匹配，显示前 ${value.returned} 个（用 motion_get 取完整代码）：`,
    '',
    ...lines,
  ].join('\n'));
}

function renderGet(value) {
  if (!value.ok) return oneText(value.error || '读取失败。');
  const r = value.recipe;
  const lines = [
    `# ${r.name}（${r.id}）`,
    '',
    `分类：${r.categoryLabel} · 尺寸：${r.size} · JS：${r.needsJs ? '需要' : '不需要'}`,
    `摘要：${r.summary}`,
  ];
  if (r.hint) lines.push(`触发：${r.hint}`);
  if (r.bestFor?.length) lines.push(`适用场景：${r.bestFor.join('；')}`);
  if (r.tags?.length) lines.push(`标签：${r.tags.join('、')}`);
  if (r.visual && r.visual.poster) {
    lines.push('', '## 实际预览图', `封面（POSTER 帧）与关键帧分镜（共 ${r.visual.frames?.length || 0} 帧）附在这条结果的文字之后，是真实页面的截图。`);
    r.visual.frames?.forEach((frame, index) => lines.push(`${index + 1}. **${frame.label}** — ${frame.caption}`));
  }
  lines.push(
    '',
    '## 可复用 HTML',
    '',
    '```html',
    r.html,
    '```',
    '',
    '## 依赖（按此顺序引入）',
    `CSS：${(r.dependencies?.css || []).join(' → ')}`,
    `JS：${(r.dependencies?.js || []).length ? r.dependencies.js.join(' → ') : '无'}`,
  );
  if (r.dependencies?.note) lines.push(`说明：${r.dependencies.note}`);
  if (r.params?.length) {
    lines.push('', '## 可调参数');
    for (const p of r.params) lines.push(`- \`${p.name}\`（默认 \`${p.default}\`）：${p.desc}`);
  }
  if (r.a11y) lines.push('', '## 无障碍', r.a11y);
  if (r.reducedMotion) lines.push('', '## 减弱动效', r.reducedMotion);
  if (r.extras?.length) lines.push('', '## 接入提示', ...r.extras.map((e) => `- ${e}`));
  if (r.source) lines.push('', '## 来源', r.source);
  if (r.readmeText) {
    lines.push('', '## README', r.readmeText.length > 12000 ? `${r.readmeText.slice(0, 12000)}\n…（已截断）` : r.readmeText);
  }
  return [...oneText(lines.join('\n')), ...previewBlocks(value)];
}

function renderPreview(value) {
  if (!value.ok) return oneText(value.error || '读取预览失败。');
  const visual = value.visual;
  const lines = [
    `# ${value.name}（${value.id}）· 真实预览`,
    '',
    `分类：${value.categoryLabel}`,
    `摘要：${value.summary}`,
    '',
    `下面附有封面（POSTER 帧）与 ${visual.frames?.length || 0} 帧关键帧分镜（真实页面截图）；按编号 1 → ${visual.frames?.length || 0} 阅读可理解它怎么动。`,
  ];
  visual.frames?.forEach((frame, index) => lines.push(`${index + 1}. **${frame.label}** — ${frame.caption}`));
  const missing = (value.previewImages || []).filter((entry) => !entry.attachment);
  if (missing.length) {
    lines.push('', `注意：${missing.map((entry) => `${entry.path}${entry.error ? `（${entry.error}）` : ''}`).join('；')} 未能作为图像返回；请看图路径或在左侧「动效库」面板里查看。`);
  }
  return [...oneText(lines.join('\n')), ...previewBlocks(value)];
}

function renderAdd(value) {
  if (!value.ok) return oneText(value.error || '导入失败。');
  const previewLine = value.preview?.generated
    ? `自动 UI 预览：已生成（封面 + ${value.preview.frames} 帧关键帧分镜），现在可用 motion_preview { id: "${value.id}" } 让 AI 直接看见。`
    : `自动 UI 预览：未生成${value.preview?.error ? ` — ${String(value.preview.error).slice(0, 600)}` : ''}。配方本身已成功导入；可检查本机 Playwright/Edge 后手动运行 tools/capture-previews.mjs --only=${value.id} --auto，再 motion_preview 看图。`;
  return oneText([
    value.message,
    '',
    `id：${value.id} · 分类：${value.category}${value.createdCategory ? '（新建分类）' : ''}`,
    `目录：${value.folder}`,
    `文件：${value.files.join('、')}`,
    `当前库：${value.recipeCount} 个配方 / ${value.categoryCount} 个分类${value.checkTotal ? ` · 静态检查 ${value.checkTotal} 项通过` : ''}`,
    previewLine,
    '',
    '打开左侧「动效库」面板即可看到新卡片；也可以让用户用文字描述触发场景，你来选它。',
  ].join('\n'));
}

export function buildTools(service, options = {}) {
  const getAttachments = typeof options.getAttachments === 'function' ? options.getAttachments : () => undefined;
  return [
    {
      name: 'motion_search',
      description: '在本地「动效库」中查找可复用的网页动效配方。关键词会匹配 id、名称、摘要、分类、标签与适用场景（空格分隔多个词要求全部命中）；返回 id、名称、摘要、标签、适用场景与是否有预览。下一步先用 motion_preview 看真实截图/关键帧分镜，再用 motion_get 拿完整 HTML/CSS/JS。新增动效用 motion_add。',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '关键词（中英文均可），例如 加载、按钮、涟漪、stagger、转场。会匹配 id、名称、摘要、分类、标签与适用场景；空格分隔多个词时要求全部命中。' },
          category: { type: 'string', description: '可选分类筛选：加载 / 按钮 / 主题 / 界面切换 / 音乐播放器 / 奇想；也接受分类 id（如 loading、buttons）或英文名。' },
          limit: { type: 'integer', description: '返回条数，1-30，默认 10。' },
        },
        additionalProperties: false,
      },
      output: { schema: OUTPUT_SCHEMA, render: (_args, value) => renderSearch(value) },
      async execute(args) {
        try {
          return service.search(args);
        } catch (error) {
          return { ok: false, error: messageOf(error) };
        }
      },
    },
    {
      name: 'motion_get',
      description: '按 id 从本地动效库取一个配方的完整资料与真实预览图：可直接粘贴的 HTML、依赖的 CSS/JS 路径、可调参数、无障碍与减弱动效说明、README，并附封面与关键帧分镜图像（若有）。只想先看长相可用 motion_preview。只读。',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '动效 id，例如 loader-spinner、button-ripple、card-expand（先用 motion_search 查）。' },
        },
        required: ['id'],
        additionalProperties: false,
      },
      output: { schema: OUTPUT_SCHEMA, render: (_args, value) => renderGet(value) },
      async execute(args) {
        try {
          const value = service.get(args);
          return await attachPreviewImages(value, service, getAttachments);
        } catch (error) {
          return { ok: false, error: messageOf(error) };
        }
      },
    },
    {
      name: 'motion_preview',
      description: '看一个动效的真实封面截图与关键帧分镜（图像直接返回给 AI）。先用 motion_search 找到 id；比较候选用它先看图，再用 motion_get 取完整 HTML/CSS/JS。只读。',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '动效 id，例如 pendulum-switch、loader-spinner（先用 motion_search 查）。' },
        },
        required: ['id'],
        additionalProperties: false,
      },
      output: { schema: OUTPUT_SCHEMA, render: (_args, value) => renderPreview(value) },
      async execute(args) {
        try {
          const value = service.preview(args);
          return await attachPreviewImages(value, service, getAttachments);
        } catch (error) {
          return { ok: false, error: messageOf(error) };
        }
      },
    },
    {
      name: 'motion_add',
      description: '向本地动效库导入一个新动效：写入 动效/<分类>/<id>/（motion.json、demo.html、README.md，可带 style.css / script.js），自动重建并校验；随后自动用本机浏览器运行该动效、抓封面与关键帧分镜作为真实 UI 预览，再重建校验，让 AI 能立刻看见新动效。核心导入失败会回滚；预览是增强项，失败只给警告并保留已校验通过的配方。注意：summary 是必填的基本文本解释（是什么、什么时候用）；为了让其他 AI 能搜到，请同时填写中英文 tags 与 bestFor（可选但强烈建议）——搜索会匹配 id、名称、摘要、分类、tags 与 bestFor。',
      parameters: {
        type: 'object',
        properties: {
          category: { type: 'string', description: '已有分类名（加载 / 按钮 / 主题 / 界面切换 / 音乐播放器 / 奇想）或分类 id；也可以是新分类的显示名（最多 24 字，不含路径分隔符）。' },
          id: { type: 'string', description: '全局唯一的动效 id：小写英文 slug，仅 a-z、0-9 与连字符（如 jelly-card）。' },
          name: { type: 'string', description: '动效中文名，显示在卡片标题。' },
          summary: { type: 'string', description: '必填：一句话说明它是什么、什么时候用（会显示在搜索结果里，并被搜索匹配）。' },
          demoHtml: { type: 'string', description: '可直接粘贴的 HTML 片段（一个根容器最省心）；只放 HTML，样式放 css、脚本放 js。' },
          css: { type: 'string', description: '可选：这个动效专属的 style.css 全文（类名建议带自己的前缀，避免全局污染）。' },
          js: { type: 'string', description: '可选：专属 script.js 全文（经典脚本，不要用 import/export；用 IIFE 包裹）。' },
          readme: { type: 'string', description: '可选：详细说明 Markdown；省略时自动按摘要和代码生成基础 README。' },
          tags: { type: 'array', items: { type: 'string' }, description: '强烈建议填写（数组）：中英文关键词，如 加载、loading、spinner；motion_search 会匹配标签。' },
          bestFor: { type: 'array', items: { type: 'string' }, description: '强烈建议填写（数组）：适用场景列表；motion_search 会匹配适用场景。' },
          extras: { type: 'array', items: { type: 'string' }, description: '可选：接入提示列表。' },
          params: {
            type: 'array',
            description: '可选：可调 CSS 变量 / 数据属性列表。',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: '变量名或属性名，如 --my-color。' },
                default: { type: 'string', description: '默认值。' },
                desc: { type: 'string', description: '作用说明。' },
              },
              required: ['name'],
              additionalProperties: false,
            },
          },
          hint: { type: 'string', description: '可选：卡片左上角的触发提示，如「悬停 / 点击」。' },
          a11y: { type: 'string', description: '可选：无障碍说明；省略用默认说明。' },
          reducedMotion: { type: 'string', description: '可选：prefers-reduced-motion: reduce 时的行为；省略用默认说明。' },
          source: { type: 'string', description: '可选：来源 / 原创说明；省略写「由 AI via DeepSeek Harness 动效库插件导入」。' },
          size: { type: 'string', enum: ['sm', 'md', 'lg'], description: '可选：卡片宽度，sm（1/3 行）、md（1/2 行，默认）或 lg（整行）。' },
          order: { type: 'number', description: '可选：同分类内的排序，数字越小越靠前。' },
          needsJs: { type: 'boolean', description: '可选：即使没有专属 js 也要引入 motion/motion.js 时设为 true。' },
        },
        required: ['category', 'id', 'name', 'summary', 'demoHtml'],
        additionalProperties: false,
      },
      output: { schema: OUTPUT_SCHEMA, render: (_args, value) => renderAdd(value) },
      async execute(args) {
        try {
          return await service.add(args);
        } catch (error) {
          return { ok: false, error: error instanceof MotionLibraryError ? error.message : messageOf(error) };
        }
      },
    },
  ];
}
