// Pure Node tests for the DSH plugin service & tools. No browser or DSH runtime required.
// Run: node tests/plugin-tools.mjs  (or npm run test:plugin)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createLibraryService, MotionLibraryError } from '../plugin/lib/library.js';
import { buildTools } from '../plugin/lib/tools.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const service = createLibraryService({ root });
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));

let passed = 0;
function ok(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    console.error(`FAIL  ${name}${detail ? ' :: ' + detail : ''}`);
    process.exitCode = 1;
  }
}

ok('registry has recipes', registry.recipes.length >= 35, String(registry.recipes.length));
ok('every recipe has visual preview paths', registry.recipes.every((recipe) => recipe.visual && recipe.visual.poster && recipe.visual.storyboard));
ok('every recipe has multi-frame storyboard captions', registry.recipes.every((recipe) => recipe.visual && recipe.visual.frames.length >= 2 && recipe.visual.frames.every((frame) => frame.label && frame.caption)));

// Fake attachment store: records calls and returns the shape DSH attachments.saveImage() returns.
const saved = [];
const fakeAttachments = {
  async saveImage({ data, mediaType, name }) {
    if (mediaType !== 'image/png') throw new Error('expected PNG');
    if (!Buffer.isBuffer(data) && !(data instanceof Uint8Array)) throw new Error('expected Uint8Array data');
    if (data[0] !== 0x89 || data[1] !== 0x50 || data[2] !== 0x4e || data[3] !== 0x47) throw new Error('not a PNG signature');
    const width = Buffer.from(data).readUInt32BE(16);
    const height = Buffer.from(data).readUInt32BE(20);
    const ref = {
      attachmentId: `sha256:${createHash('sha256').update(data).digest('hex')}`,
      mediaType,
      bytes: data.byteLength,
      width,
      height,
      ...(name ? { name } : {}),
    };
    saved.push(ref);
    return ref;
  },
};

const tools = buildTools(service, { getAttachments: () => fakeAttachments });
const tool = Object.fromEntries(tools.map((entry) => [entry.name, entry]));
ok('four tools are registered', tools.length === 4 && ['motion_search', 'motion_preview', 'motion_get', 'motion_add'].every((name) => tool[name]));

// search
const searchValue = await tool.motion_search.execute({ limit: 50 });
const searchText = tool.motion_search.output.render({}, searchValue)[0].text;
ok('search reports the whole library total (capped at 30 items)', searchValue.ok && searchValue.total === registry.recipes.length && searchValue.items.length === Math.min(30, registry.recipes.length), `${searchValue.total}/${registry.recipes.length}, items=${searchValue.items.length}`);
ok('search marks visual previews', searchValue.items.every((item) => item.hasVisual) && searchText.includes('有真实预览图'));
const queryValue = await tool.motion_search.execute({ query: '摆锤' });
ok('Chinese query finds pendulum-switch', queryValue.items.some((item) => item.id === 'pendulum-switch'));

// preview
saved.length = 0;
const previewValue = await tool.motion_preview.execute({ id: 'pendulum-switch' });
const previewBlocks = tool.motion_preview.output.render({ id: 'pendulum-switch' }, previewValue);
const previewText = previewBlocks[0].text;
const previewImages = previewBlocks.filter((block) => block.type === 'image');
ok('motion_preview returns metadata + real image blocks', previewValue.ok && previewImages.length === 2, `images=${previewImages.length}`);
ok('motion_preview attaches poster and storyboard to the store', saved.length === 2 && saved.every((ref) => ref.attachmentId.startsWith('sha256:') && ref.width > 100 && ref.height > 100));
ok('image attachment refs are plain serialisable objects', previewImages.every((block) => block.attachment && typeof block.attachment.attachmentId === 'string' && typeof block.attachment.width === 'number' && block.attachment.mediaType === 'image/png'));
ok('motion_preview text includes frame labels/captions', previewText.includes('摆入中') && previewText.includes('夜间实验场') && previewText.includes('关键帧分镜'));

// get
saved.length = 0;
const getValue = await tool.motion_get.execute({ id: 'button-ripple' });
const getBlocks = tool.motion_get.output.render({ id: 'button-ripple' }, getValue);
const getImages = getBlocks.filter((block) => block.type === 'image');
ok('motion_get returns full recipe plus preview images', getValue.ok && getBlocks[0].text.includes('## 可复用 HTML') && getBlocks[0].text.includes('motion/tokens.css') && getImages.length === 2 && saved.length === 2);
ok('motion_get html/dependencies match the registry', getValue.recipe.html.includes('data-ml-ripple') && getValue.recipe.dependencies.js.includes('motion/motion.js'));

// fallback without attachments
const toolsNoAttachments = buildTools(service, { getAttachments: () => undefined });
const previewNoAttach = await toolsNoAttachments.find((entry) => entry.name === 'motion_preview').execute({ id: 'loader-spinner' });
const blocksNoAttach = toolsNoAttachments.find((entry) => entry.name === 'motion_preview').output.render({}, previewNoAttach);
ok('no attachment service falls back to paths without throwing', previewNoAttach.ok && blocksNoAttach.every((block) => block.type === 'text') && previewNoAttach.previewImages.every((entry) => entry.note));

// errors and boundaries
const missing = await tool.motion_preview.execute({ id: 'does-not-exist' });
ok('unknown recipe returns an explanatory error', missing.ok === false && /没有找到/.test(missing.error));
let rejectedTraversal = false;
try { service.readVisualImage('../secrets.png'); } catch (error) { rejectedTraversal = error instanceof MotionLibraryError; }
ok('preview image reader rejects out-of-contract paths', rejectedTraversal);
const publicRecipe = registry.recipes[0];
const previewPath = service.readVisualImage(publicRecipe.visual.poster);
ok('registered preview can be read as PNG bytes', previewPath.length > 2000 && previewPath[0] === 0x89 && previewPath[1] === 0x50);

// dynamic counts
const refreshed = service.readRegistry();
ok('service revision reflects registry mtime', typeof service.revision() === 'string' && refreshed.recipes.length === registry.recipes.length);

console.log(`\n${passed} checks passed (plugin tools).`);
if (process.exitCode) process.exit(process.exitCode);
