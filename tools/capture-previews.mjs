// 真实运行截图 → 每个配方 preview/poster.png + preview/storyboard.png + preview/manifest.json
// 开发期脚本：需要 Playwright（见根目录 package.json 的 devDependencies）。
// 默认使用 Playwright 自带的 Chromium；Windows 上若装了 Edge 也可用 ML_EDGE 指定可执行文件。
// 生成后库本身仍是零依赖。
// 用法：
//   node tools/capture-previews.mjs [--only=id1,id2]
// 依赖解析：npm install 后的 node_modules；也可用 ML_PLAYWRIGHT 指定模块入口。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.env.ML_LIBRARY_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workDir = process.env.ML_PREVIEW_WORK || path.join(root, '.run', 'previews-work');
let chromium;
const playwrightCandidates = [];
if (process.env.ML_PLAYWRIGHT) playwrightCandidates.push(pathToFileURL(path.resolve(process.env.ML_PLAYWRIGHT)).href);
playwrightCandidates.push('playwright-core', 'playwright');
let playwrightError = null;
for (const candidate of playwrightCandidates) {
  try {
    ({ chromium } = await import(candidate));
    playwrightError = null;
    break;
  } catch (error) {
    playwrightError = error;
  }
}
if (!chromium) {
  console.error('无法加载 Playwright。请在仓库根目录运行 `npm install`，然后 `npx playwright install chromium`（或用 ML_PLAYWRIGHT 指定 playwright / playwright-core 的 index.mjs）。');
  console.error('原始错误:', playwrightError?.message || 'unknown');
  process.exit(1);
}
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice('--only='.length).split(',').filter(Boolean) : null;
const autoMode = process.argv.includes('--auto');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
const byId = new Map(registry.recipes.map((r) => [r.id, r]));
const rawAsset = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const springCss = rawAsset('motion/spring-tokens.css');
const baseCss = rawAsset('motion/tokens.css').replace(/@import\s+url\((["'])\.\/spring-tokens\.css\1\)\s*;?/g, springCss)
  + '\n' + rawAsset('motion/motion.css') + '\n' + rawAsset('assets/gallery.css');
const motionJs = rawAsset('motion/motion.js');
const harnessFile = path.join(root, '.run', 'preview-harness.html');
const CARD_WIDTH = { sm: 397, md: 607, lg: 1238 };
let cdp = null;

async function captureStage({ page, card }) {
  const box = await card.locator('.recipe__stage').first().boundingBox();
  if (!box) throw new Error('找不到 .recipe__stage');
  const result = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: false,
    clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: box.width, height: box.height, scale: 1 },
  });
  return Buffer.from(result.data, 'base64');
}

function buildHarness(recipe) {
  const style = recipe.style ? rawAsset(recipe.style) : '';
  const script = recipe.script ? rawAsset(recipe.script) : '';
  const hint = recipe.hint ? `<p class="recipe__hint">${recipe.hint.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>` : '';
  const safeCss = `${baseCss}\n${style}\n#preview-root{width:${CARD_WIDTH[recipe.size] || 607}px;margin:0 auto;}`.replace(/<\/style/gi, '<\\/style');
  const safeJs = `${motionJs}\n${script}`.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<script>try{localStorage.removeItem('ml-theme');}catch(e){}</script>
<style>html,body{margin:0;padding:0;}#preview-root{padding:0;}</style>
<style>${safeCss}</style></head>
<body class="g-body">
<div id="preview-root">
<article class="recipe recipe--${recipe.size} recipe--${recipe.category}" id="${recipe.id}" data-recipe="${recipe.id}" data-category="${recipe.category}">
  <div class="recipe__stage">${hint}${recipe.html}</div>
</article>
</div>
<script>${safeJs}</script>
</body></html>`;
}

const F = (label, caption, more = {}) => ({ label, caption, ...more });
const click = (sel) => async ({ card }) => {
  const loc = card.locator(sel).first();
  await loc.scrollIntoViewIfNeeded();
  await loc.click();
};
const hover = (sel) => async ({ card }) => { await card.locator(sel).first().hover(); };
const press = (key) => async ({ page }) => { await page.keyboard.press(key); };
const jsClick = (sel) => async ({ page, id }) => {
  await page.evaluate(({ id, sel }) => {
    const el = document.querySelector(`#${CSS.escape(id)} ${sel}`);
    if (!el) throw new Error('jsClick: not found ' + sel);
    el.click();
  }, { id, sel });
};
const setAttr = (sel, attr, value) => async ({ page, id }) => {
  await page.evaluate(({ id, sel, attr, value }) => {
    const el = document.querySelector(`#${CSS.escape(id)} ${sel}`);
    if (!el) throw new Error('setAttr: not found ' + sel);
    el.setAttribute(attr, value);
  }, { id, sel, attr, value });
};
const waitState = (sel, attr, value, timeout = 6000) => async ({ page, id }) => {
  await page.waitForFunction(({ id, sel, attr, value }) => {
    const el = document.querySelector(`#${CSS.escape(id)} ${sel}`);
    return Boolean(el) && el.getAttribute(attr) === value;
  }, { id, sel, attr, value }, { timeout });
};
const setRange = (sel, value) => async ({ card }) => {
  await card.locator(sel).first().evaluate((el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
};

async function shotExpand({ page, card }) {
  const panel = card.locator('[data-ml-expand-panel]').first();
  const box = await panel.boundingBox();
  if (!box) return page.screenshot();
  const vp = page.viewportSize();
  const margin = 26;
  const x = Math.max(0, box.x - margin);
  const y = Math.max(0, box.y - margin);
  return page.screenshot({
    clip: { x, y, width: Math.min(vp.width - x, box.width + margin * 2), height: Math.min(vp.height - y, box.height + margin * 2) },
  });
}

async function startTapeDrag({ page, card }) {
  const box = await card.locator('.ml-tape__handle').first().boundingBox();
  if (!box) throw new Error('找不到胶带圆扣');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 95, box.y + box.height / 2 - 95, { steps: 12 });
}
async function releaseMouse({ page }) { await page.mouse.up(); }

const scenarios = {
  /* ------------------------------ 加载 ------------------------------ */
  'loader-dots': { poster: 1, frames: [
    F('三点 · 第一拍', '三个圆点错峰上浮，第一个最先抬起。', { wait: 0 }),
    F('三点 · 第二拍', '波峰依次向右传递，弧线轻起轻落。', { wait: 320 }),
    F('三点 · 第三拍', '循环回到起点。', { wait: 320 }),
  ]},
  'loader-linear': { poster: 1, frames: [
    F('进度条 · 第一拍', '两段光条在轨道里错峰穿行。', { wait: 0 }),
    F('进度条 · 第二拍', '光条向右滑动并错开。', { wait: 420 }),
    F('进度条 · 第三拍', '左端重新进入下一轮。', { wait: 420 }),
  ]},
  'loader-ripple': { poster: 1, frames: [
    F('涟漪 · 第一拍', '三圈同心圆从中心扩散。', { wait: 0 }),
    F('涟漪 · 第二拍', '外圈变大、变淡。', { wait: 450 }),
    F('涟漪 · 第三拍', '内圈接上，像声纳一样循环。', { wait: 450 }),
  ]},
  'loader-skeleton': { poster: 1, frames: [
    F('骨架屏 · 第一拍', '几条灰色占位块，内容尚未到达。', { wait: 0 }),
    F('骨架屏 · 第二拍', '一抹高光从左侧扫入。', { wait: 450 }),
    F('骨架屏 · 第三拍', '高光扫向右侧，保持版面稳定。', { wait: 450 }),
  ]},
  'loader-spinner': { poster: 1, frames: [
    F('进度环 · 第一拍', '整体旋转，弧线开始伸长。', { wait: 0 }),
    F('进度环 · 第二拍', '弧线拉长并继续转动。', { wait: 320 }),
    F('进度环 · 第三拍', '弧线收回、再进入下一圈。', { wait: 320 }),
  ]},
  'fluent-loading-button': { poster: 2, frames: [
    F('空闲', '「保存更改」主按钮，等待点击。', { wait: 0 }),
    F('正在保存', '点击后图标变为旋转细环，副文案「正在保存，请稍候」。', { action: click('[data-flb-button]'), wait: 0, after: waitState('[data-flb-root]', 'data-flb-state', 'loading') }),
    F('已保存', '约 1.2 秒后变为绿色对勾与「已保存」。', { action: waitState('[data-flb-root]', 'data-flb-state', 'success') }),
    F('自动回到空闲', '再停留一会儿自动复原，可再次保存。', { action: waitState('[data-flb-root]', 'data-flb-state', 'idle') }),
  ]},

  /* ------------------------------ 按钮 ------------------------------ */
  'button-arrow': { poster: 1, frames: [
    F('默认', '按钮右侧是一枚箭头。', { wait: 0 }),
    F('悬停 / 聚焦', '旧箭头滑出，新箭头从另一侧滑入并停稳。', { action: hover('.ml-arrow-button'), wait: 360 }),
  ]},
  'button-like': { poster: 1, frames: [
    F('初始', '空心爱心，计数 128。', { wait: 0 }),
    F('刚按下', '心形填色、回弹，细环向外扩散，计数 +1。', { action: click('[data-ml-like]'), wait: 110 }),
    F('已喜欢', '动画收束，爱心保持填色，计数稳定。', { wait: 520 }),
    F('取消喜欢', '再点一下，颜色与计数一起收回。', { action: click('[data-ml-like]'), wait: 520 }),
  ]},
  'button-ripple': { poster: 1, frames: [
    F('初始', '一枚普通主按钮。', { wait: 0 }),
    F('刚点击', '涟漪从指针落点生成，按钮同时轻微回缩。', { action: click('.ml-button'), wait: 10 }),
    F('涟漪扩散', '圆形光晕向外扩张。', { wait: 250 }),
    F('结束', '涟漪淡出，按钮回弹归位。', { wait: 500 }),
  ]},
  'fluent-command-bar': { poster: 1, frames: [
    F('收起', '命令栏只剩一个「⋯」更多按钮。', { wait: 0 }),
    F('展开', '点 ⋯：复制、固定、删除三个命令错峰滑出。', { action: click('[data-fcb-toggle]'), wait: 420 }),
    F('悬停命令', '鼠标移到命令上，出现 Fluent 的高亮底板。', { action: hover('[data-fcb-item]'), wait: 260 }),
  ]},
  'fluent-toggle-switch': { poster: 0, frames: [
    F('开启', '胶囊轨道为强调色，thumb 在右侧，状态「已开启」。', { wait: 0 }),
    F('切换中', '点击整行：thumb 沿轨道滑向另一侧。', { action: click('[data-ftsw-control]'), wait: 70 }),
    F('关闭', '轨道变中性色，thumb 到左侧，状态「已关闭」。', { wait: 330 }),
    F('再次开启', '再点一下，200ms 后回到开启状态。', { action: click('[data-ftsw-control]'), wait: 330 }),
  ]},

  /* ------------------------------ 表单 ------------------------------ */
  'fluent-slider': { poster: 1, frames: [
    F('125% · 默认', '滑块停在中间，强调色进度条填充到 thumb。', { wait: 0 }),
    F('160% · 调大', '数值变为 160%：进度条伸长、thumb 与数字同步。', { action: setRange('[data-fsl-input]', 160), wait: 300 }),
    F('90% · 调小', '向左调到 90%：轨道填充与数值一起退回。', { action: setRange('[data-fsl-input]', 90), wait: 320 }),
  ]},
  'fluent-textbox': { poster: 2, frames: [
    F('空 · 静息', '标签停在输入框内，底线收起。', { wait: 0 }),
    F('聚焦', '点输入框：标签上浮，强调色底线从中心展开。', { action: click('[data-ftb-input]'), wait: 260 }),
    F('输入内容', '输入邮箱后文字出现，右侧淡入清除按钮。', { action: async ({ page }) => { await page.keyboard.type('hello@studio.design', { delay: 8 }); }, wait: 380 }),
    F('清除', '点清除：文字消失，清除按钮淡出，底线收回。', { action: click('[data-ftb-clear]'), wait: 360 }),
  ]},

  /* ------------------------------ 主题 ------------------------------ */
  'fluent-theme-switch': { poster: 1, frames: [
    F('白昼 · 默认', '蓝粉渐变的白昼场景，右下角开关在左侧。', { wait: 0 }),
    F('点击后', '开关拨向右侧；天空从蓝粉过渡到深蓝紫，星点出现。', { action: click('[data-ftheme-switch]'), wait: 500 }),
    F('再点回到白昼', '渐变反向，月牙退场、白昼重现。', { action: click('[data-ftheme-switch]'), wait: 520 }),
  ]},
  'theme-toggle': { poster: 1, frames: [
    F('浅色 · 默认', '太阳图标、浅色页面。', { wait: 0 }),
    F('切到深色', '点击后从按钮位置圆形揭示出深色主题；月亮接替太阳。', { action: jsClick('[data-ml-theme-toggle]'), wait: 950 }),
    F('切回浅色', '再点一下，圆形揭示反向收回浅色主题。', { action: jsClick('[data-ml-theme-toggle]'), wait: 950 }),
  ]},

  /* ------------------------------ 界面切换 ------------------------------ */
  'card-expand': { poster: 1, frames: [
    F('卡片', '一张「夜航电台」推荐卡，带「展开卡片」按钮。', { wait: 0 }),
    F('展开后', '点击：小卡片连续放大成居中的详情面板，背景变暗、焦点移入面板。', { action: click('[data-ml-expand-open]'), wait: 700, shot: shotExpand }),
    F('Esc 关闭', '按 Esc：详情收回卡片，焦点回到触发按钮。', { action: press('Escape'), wait: 420 }),
  ]},
  'fluent-expander': { poster: 2, frames: [
    F('收起', '标题行 + chevron 向下，详情隐藏。', { wait: 0 }),
    F('展开中', '点击标题：chevron 翻转，内容从 0 高度平滑展开。', { action: click('[data-fexp-trigger]'), wait: 130 }),
    F('已展开', '详情完整显示并淡入。', { wait: 430 }),
    F('再次收起', '再点一次平滑收起。', { action: click('[data-fexp-trigger]'), wait: 380 }),
  ]},
  'fluent-tabs-ink': { poster: 2, frames: [
    F('概览 · 默认', '短墨条位于「概览」下方。', { wait: 0 }),
    F('切换中', '点「活动」：墨条开始滑向新标签，旧面板快退。', { action: click('#ftabs-tab-activity'), wait: 115 }),
    F('活动标签', '墨条停在新位置，新面板内容淡入。', { wait: 480 }),
    F('文件标签', '再点「文件」：墨条继续滑动。', { action: click('#ftabs-tab-files'), wait: 480 }),
  ]},
  'tabs-fade-through': { poster: 2, frames: [
    F('标签 1 · 默认', '第一页内容可见。', { wait: 0 }),
    F('离场', '点第二个标签：旧内容先淡出并缩小。', { action: click('#ft-tab-2'), wait: 120 }),
    F('新内容登场', '新内容再淡入放大，两者不同时出现。', { wait: 700 }),
    F('第三个标签', '再切到第三页：同样先退后进。', { action: click('#ft-tab-3'), wait: 700 }),
  ]},
  'tabs-shared-axis': { poster: 2, frames: [
    F('标签 1 · 默认', '第一页内容可见。', { wait: 0 }),
    F('前进', '点第二个标签：新页从右滑入，旧页向左退场。', { action: click('#sa-tab-2'), wait: 380 }),
    F('继续前进', '点第三个标签，继续沿同一条轴向前。', { action: click('#sa-tab-3'), wait: 380 }),
    F('返回', '点回第一个标签：方向反过来。', { action: click('#sa-tab-1'), wait: 380 }),
  ]},
  'win-snap-layouts': { poster: 2, frames: [
    F('初始 · 叠放', '三扇小窗错落叠在一块小桌面上。', { wait: 0 }),
    F('选择布局', '点右上角贴靠按钮：弹出毛玻璃布局选择器，有三栏并排 / 一主两副 / 还原叠放。', { action: click('[data-wsn-toggle]'), wait: 380 }),
    F('三栏并排', '选「三栏并排」：三扇窗平滑归位到等宽三栏。', { action: click('[data-wsn-option="tri"]'), wait: 650 }),
    F('一主两副', '再选「一主两副」：左侧大窗 + 右侧上下两小窗。', { action: async (ctx) => { await jsClick('[data-wsn-toggle]')(ctx); await ctx.page.waitForTimeout(300); await jsClick('[data-wsn-option="main"]')(ctx); }, wait: 1200 }),
  ]},

  /* ------------------------------ 设计参考 ------------------------------ */
  'settings-ui-reference': { poster: 0, frames: [
    F('个人设置 · 默认', 'Windows 11 / Fluent 2 风格：云母侧栏、滑动选中指示块、主题色与设置内容。', { wait: 0 }),
    F('主题色：紫', '点紫色色板：强调色与选中的指示块同步变为紫色。', { action: click('[data-f2sp-swatch="#8764b8"]'), wait: 380 }),
    F('辅助功能页', '点侧栏「辅助功能」：选中指示块滑到新项，右侧内容切换。', { action: click('#f2sp-tab-access'), wait: 520 }),
    F('关于页', '点侧栏「关于」：新的设置分区与动效规格内容。', { action: click('#f2sp-tab-about'), wait: 520 }),
  ]},

  /* ------------------------------ 音乐播放器 ------------------------------ */
  'music-equalizer': { poster: 1, frames: [
    F('均衡器 · 第一拍', '四根小柱各自呼吸。', { wait: 0 }),
    F('均衡器 · 第二拍', '柱高错开，暗示正在播放。', { wait: 280 }),
    F('均衡器 · 第三拍', '继续律动。', { wait: 280 }),
  ]},
  'music-player': { poster: 1, frames: [
    F('静息 · 唱针在外', '还没播放：唱片停着，唱针停在唱片外侧，均衡器静止，进度 0:00。', { wait: 0 }),
    F('播放中', '点播放：唱针从外侧落到盘面，黑胶转起来、均衡器跳动、播放键变为暂停，进度开始前进。', { action: click('[data-ml-player-toggle]'), wait: 900 }),
    F('进度前进', '时间与进度条继续推进。', { wait: 900 }),
    F('切到下一首', '点「下一首」：歌名、歌手、时长和唱片中心标签一起换成第二首「雾中慢车」，进度归零后继续播放。', { action: click('[data-ml-player-next]'), wait: 600 }),
    F('喜欢这首歌', '点爱心：填色回弹，喜欢计数 +1。', { action: click('.ml-like'), wait: 450 }),
  ]},
  'music-playpause': { poster: 1, frames: [
    F('播放 · 默认', '三角播放图标与「播放」标签。', { wait: 0 }),
    F('已切换为暂停', '点击：三角与双柱在弹簧里交替，标签变为「暂停」。', { action: click('[data-ml-player-toggle]'), wait: 480 }),
    F('再切回播放', '再点一下回到播放。', { action: click('[data-ml-player-toggle]'), wait: 480 }),
  ]},
  'music-vinyl': { poster: 1, frames: [
    F('静息 · 唱针在外', '不播放时：唱片停住，唱针停在唱片外侧。', { action: setAttr('.ml-vinyl', 'data-ml-playing', 'false'), wait: 900 }),
    F('播放 · 唱针落到盘面', '播放时：唱针从外侧摆到盘面上，唱片开始旋转。', { action: setAttr('.ml-vinyl', 'data-ml-playing', 'true'), wait: 900 }),
    F('继续匀速旋转', '唱片标签与高光继续转过一个角度。', { wait: 420 }),
  ]},

  /* ------------------------------ 奇想 ------------------------------ */
  'dither-dissolve': { poster: 0, frames: [
    F('DUSK · A', '暖色黄昏：渐变天空、太阳、山丘与星星，由代码绘制。', { wait: 0 }),
    F('溶解中 · 抖动', '点按钮：8×8 Bayer 有序抖动的像素块开始吞噬画面。', { action: click('[data-ml-dither-toggle]'), wait: 280 }),
    F('溶解中段', 'DUSK 与 TIDE 的像素块交错。', { wait: 230 }),
    F('TIDE · B', '冷色夜潮：月亮、海浪与星点完整出现；再点可溶回。', { wait: 1000 }),
  ]},
  'jelly-grid': { poster: 1, frames: [
    F('静息', '9×5 彩色果冻方格。', { wait: 0 }),
    F('指针靠近', '指针滑到中间：附近格子被吸过去，鼓起、旋转，颜色交错。', { action: async ({ card, page }) => { const b = await card.locator('.ml-jelly').first().boundingBox(); await page.mouse.move(b.x + b.width * 0.42, b.y + b.height * 0.45); }, wait: 350 }),
    F('按一下', '点击：从落点弹出一圈波浪。', { action: async ({ page }) => { await page.mouse.down(); await page.mouse.up(); }, wait: 140 }),
    F('波浪扩散', '外圈格子依次回弹。', { wait: 320 }),
  ]},
  'pendulum-switch': { poster: 2, frames: [
    F('初始 · 学务总览', '摆锤整条线停在画面外，当前只显示暖色界面 A。', { wait: 0 }),
    F('摆入中 · 右→左', '点击：一条长线从右上方顶边进入，圆锤挂在靠下处；线的左边仍是 A，右边已露出 B。', { action: click('[data-ml-pswing-toggle]'), wait: 270 }),
    F('扫过舞台中段', '线继续向左：左侧保留原画面，右侧新画面继续扩大。', { wait: 250 }),
    F('摆出后 · 夜间实验场', '线从左上方离开，B 完整显示；下一次点击会用同一条线从左往右摆回 A。', { wait: 900 }),
  ]},
  'pendulum-wave': { poster: 1, frames: [
    F('钟摆波 · 第一拍', '15 个彩色钟摆从同一起点甩出。', { wait: 0 }),
    F('钟摆波 · 第二拍', '周期不同，摆动开始错开。', { wait: 500 }),
    F('钟摆波 · 第三拍', '错开越来越明显，形成波浪。', { wait: 500 }),
    F('钟摆波 · 第四拍', '波峰与波谷沿着一排钟摆流动。', { wait: 500 }),
  ]},
  'tape-peel': { poster: 2, frames: [
    F('封着', '暖色便笺盖住底下内容，右下角有可拖动的圆扣。', { wait: 0 }),
    F('拖动中', '抓住圆扣往左上拖：纸角折回来，底下深色内容露出一角。', { action: startTapeDrag, wait: 180 }),
    F('松手撕开', '拖过一半松手：整张纸继续撕走，露出完整底层内容与「贴回去」按钮。', { action: releaseMouse, wait: 850 }),
  ]},
  'tri-emblem': { poster: 0, frames: [
    F('徽记循环 · 第一拍', '36 个小三角在飞回、拼合、呼吸、散开之间循环（3 秒一轮）；这是循环中的一帧。', { wait: 0 }),
    F('徽记循环 · 第二拍', '观察碎片的位置与整体三角徽记的大小变化。', { wait: 620 }),
    F('徽记循环 · 第三拍', '呼吸时徽记整体有节奏地放大缩小；散开时碎片向四周离开。', { wait: 620 }),
    F('徽记循环 · 第四拍', '然后再次飞回拼合。它是一个不太安静的加载指示器。', { wait: 620 }),
  ]},
  'tri-shard': { poster: 0, frames: [
    F('初始 · 马赛克', '一整面彩色玻璃三角拼图，由抖动的三角网格组成。', { wait: 0 }),
    F('飞回拼合', '点「重播」：碎片从四周飞回、严丝合缝地拼好。', { action: click('[data-trishard-replay]'), wait: 500 }),
    F('绷住', '拼合完成后短暂停留，蓄力。', { wait: 230 }),
    F('向外抽拉', '从中心把整面玻璃向外抽拉、撕开，露出下面的内容。', { wait: 360 }),
    F('打开完成', '玻璃完全抽走，底层界面可见；点「全屏拉开」可在整个页面再做一次。', { wait: 800 }),
  ]},
  'tui-dissolve': { poster: 0, frames: [
    F('GUI · 学务工作台', '浅色的「学务工作台」界面：侧栏、KPI 与柱状图。底下藏着 TUI。', { wait: 0 }),
    F('溶解中 · 前段', '点「溶解，露出 TUI」：从下到上，像素块开始消失。', { action: click('[data-ml-tuid-toggle]'), wait: 300 }),
    F('溶解中 · 后段', '更多的浅色 GUI 变成像素粉尘，底下的终端文字露出来。', { wait: 280 }),
    F('TUI · 青禾学务台', '完整露出深色终端：原创的 80×24 虚构示例快照；再点可恢复 GUI。', { wait: 780 }),
  ]},
  'type-flip': { poster: 0, frames: [
    F('入场 · 翻牌', '标题拆成字砖：从背面依次翻入，「翻一句」按钮在下方。', { wait: 900 }),
    F('悬停 · 字砖抬起', '鼠标划过字砖：当前抬起，邻居跟着点头。', { action: hover('.ml-typeflip__tile'), wait: 360 }),
    F('翻走', '点「翻一句」：整排字砖依次翻转离场。', { action: jsClick('[data-typeflip-next]'), wait: 360 }),
    F('下一句', '新一句逐字翻入、停稳。', { wait: 1700 }),
  ]},
};

// Some ids use a root data attribute on a different element; allow the state probe to use the card itself.
for (const id of Object.keys(scenarios)) {
  for (const frame of scenarios[id].frames) {
    if (frame.after) frame.action = frame.after;
  }
}
scenarios['fluent-loading-button'].frames[1].action = async (ctx) => {
  await click('[data-flb-button]')(ctx);
  await waitState('[data-flb]', 'data-flb-state', 'loading')(ctx);
  await ctx.page.waitForTimeout(80);
};
scenarios['fluent-loading-button'].frames[2].action = waitState('[data-flb]', 'data-flb-state', 'success');
scenarios['fluent-loading-button'].frames[3].action = waitState('[data-flb]', 'data-flb-state', 'idle');

fs.mkdirSync(workDir, { recursive: true });

const edgeCandidates = [
  process.env.ML_EDGE,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const edgePath = edgeCandidates.find((candidate) => fs.existsSync(candidate));
const browser = await chromium.launch({ ...(edgePath ? { executablePath: edgePath } : {}), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
// 预览页面只使用内联的本地素材；生成预览时禁止任何外部网络请求，避免不信任的示例脚本外联。
await context.route(/^https?:\/\//i, (route) => route.abort());
const page = await context.newPage();
const sheetPage = await context.newPage();
cdp = await context.newCDPSession(page);
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

function esc(v) {
  return String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function makeStoryboard(recipe, frames, posterIndex) {
  const parts = frames.map((frame, index) => `
    <figure style="margin:0;background:#fffdf9;border:1px solid #dcd5c7;border-radius:18px;overflow:hidden;box-shadow:0 12px 30px rgba(48,38,20,.08);display:flex;flex-direction:column;">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:11px 16px 8px;gap:12px;">
        <div style="display:flex;align-items:center;gap:9px;min-width:0;">
          <span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#1d1b16;color:#fff;font-size:12px;font-weight:700;">${index + 1}</span>
          <strong style="font-size:15px;line-height:1.2;color:#1d1b16;font-weight:700;">${esc(frame.label)}</strong>
        </div>
        ${index === posterIndex ? '<span style="flex:none;padding:2px 8px;border-radius:999px;background:#ffe4b8;color:#6b3d00;font-size:11px;font-weight:700;letter-spacing:.04em;">POSTER</span>' : ''}
      </div>
      <div style="margin:0 12px;border-radius:11px;overflow:hidden;background:#efebe2;display:flex;align-items:center;justify-content:center;min-height:120px;">
        <img src="data:image/png;base64,${frame.buffer.toString('base64')}" style="display:block;width:100%;height:auto;max-height:355px;object-fit:contain;" alt="${esc(frame.label)}" />
      </div>
      <figcaption style="padding:10px 16px 14px;font-size:12.5px;line-height:1.6;color:#625b4d;">${esc(frame.caption)}</figcaption>
    </figure>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#f1ede4;}*{box-sizing:border-box;}body{font-family:'Segoe UI','Microsoft YaHei UI','Microsoft YaHei',sans-serif;color:#1d1b16;}</style></head><body>
    <div style="width:1320px;padding:26px 30px 28px;">
      <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:24px;border-bottom:1px solid #d5cec0;padding-bottom:14px;">
        <div>
          <div style="font-family:Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:.16em;color:#9a641c;">MOTION LIBRARY · KEYFRAME STORYBOARD</div>
          <h1 style="margin:6px 0 0;font-size:30px;line-height:1.15;letter-spacing:-.02em;font-weight:760;">${esc(recipe.name)}</h1>
        </div>
        <div style="text-align:right;font-family:Consolas,monospace;font-size:12px;color:#625b4d;line-height:1.65;">
          <div><strong style="color:#1d1b16;">${esc(recipe.id)}</strong> · ${esc(recipe.categoryLabel)}</div>
          <div>真实运行截图 · 共 ${frames.length} 帧 · 按 1 → ${frames.length} 阅读</div>
        </div>
      </div>
      <p style="margin:12px 0 16px;font-size:14px;line-height:1.7;color:#3d382f;max-width:1200px;">${esc(recipe.summary)}</p>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;">${parts}</div>
      <div style="margin-top:14px;padding-top:10px;border-top:1px solid #d5cec0;display:flex;justify-content:space-between;font-size:11px;color:#817766;gap:20px;">
        <span>每一帧都来自真实页面（${esc(recipe.name)} · ${esc(recipe.id)}）；POSTER 帧是该配方的封面预览。</span>
        <span>动效库 · 供 AI 与设计者判断「长什么样、怎么动」</span>
      </div>
    </div></body></html>`;
  await sheetPage.setViewportSize({ width: 1320, height: 900 });
  await sheetPage.setContent(html, { waitUntil: 'load' });
  await sheetPage.waitForTimeout(120);
  const buffer = await sheetPage.screenshot({ fullPage: true, animations: 'disabled' });
  const height = await sheetPage.evaluate(() => document.documentElement.scrollHeight);
  return { buffer, width: 1320, height };
}

const targets = only || [...byId.keys()];
const missingIds = targets.filter((id) => !byId.has(id));
if (missingIds.length) throw new Error(`registry 里没有这些 id: ${missingIds.join(', ')}`);
const missingScenarios = targets.filter((id) => !scenarios[id]);
if (missingScenarios.length && !autoMode) throw new Error(`缺少预览场景: ${missingScenarios.join(', ')}（新配方请加 --auto 使用自动 UI 操作）`);
const extra = Object.keys(scenarios).filter((id) => !byId.has(id));
if (extra.length) console.log('注意：场景里有、registry 里没有的 id（可能是旧配方）:', extra.join(', '));
let okCount = 0;
const failures = [];
const generated = [];

/**
 * 没有人工场景的新配方：自动从真实 DOM 里找一个主控件，按类型做通用操作。
 *   - tab 组：点第二个标签（看切换）
 *   - 文本框：聚焦并输入（看浮动标签/清除按钮）
 *   - range：调到约 72%（看数值同步）
 *   - 其他按钮/开关：真实点击一次（看展开/切换/加载）
 *   - 只有纯自动动画时：不加操作，按时间抓 4 帧
 * 帧说明保持通用、不编造具体效果；真正的总结/参数仍来自 motion.json 与 README。
 */
async function buildAutoScenario({ page, card, id }) {
  let info = null;
  try {
    info = await card.evaluate((root) => {
      const isVisible = (el) => {
        if (!el || el.closest('[hidden]')) return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false;
        const r = el.getBoundingClientRect();
        return r.width > 4 && r.height > 4;
      };
      const all = Array.from(root.querySelectorAll('button, summary, input, select, textarea, [role="button"], [role="switch"], [role="tab"], [role="radio"], [role="checkbox"], [role="menuitemradio"], [tabindex="0"]'));
      const uniq = all.filter((el, index) => all.indexOf(el) === index && isVisible(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true');
      const tabs = uniq.filter((el) => el.getAttribute('role') === 'tab');
      const textTypes = new Set(['text', 'email', 'search', 'url', 'tel', 'password', 'number']);
      const isTextField = (el) => el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && textTypes.has((el.getAttribute('type') || 'text').toLowerCase()));
      const isRange = (el) => el.tagName === 'INPUT' && (el.getAttribute('type') || '').toLowerCase() === 'range';
      let primary = tabs.length > 1 ? tabs[1] : null;
      if (!primary) primary = uniq.find((el) => el.tagName === 'BUTTON' || el.tagName === 'SUMMARY' || ['button', 'switch', 'checkbox', 'radio', 'menuitemradio'].includes(el.getAttribute('role') || '')) || null;
      if (!primary) primary = uniq.find((el) => isTextField(el)) || uniq.find((el) => isRange(el)) || uniq[0] || null;
      if (!primary) return null;
      let hoverTarget = primary;
      if (isTextField(primary) || isRange(primary)) hoverTarget = uniq.find((el) => el.tagName === 'BUTTON') || primary;
      primary.setAttribute('data-ml-autopilot', 'primary');
      hoverTarget.setAttribute('data-ml-autopilot-hover', 'hover');
      const name = (primary.getAttribute('aria-label') || primary.textContent || primary.getAttribute('placeholder') || primary.tagName).replace(/\s+/g, ' ').trim().slice(0, 30) || primary.tagName;
      return {
        kind: isTextField(primary) ? 'text' : isRange(primary) ? 'range' : (primary.getAttribute('role') === 'tab' ? 'tab' : primary.tagName === 'SUMMARY' ? 'summary' : 'button'),
        tag: primary.tagName,
        name,
      };
    });
  } catch (error) {
    info = null;
  }
  if (!info) {
    return { poster: 1, frames: [
      F('自动预览 · 第一拍', '没有发现可操作的可见控件：这是一段按时间运行的动画。真实页面加载后的第一帧。', { wait: 0 }),
      F('自动预览 · 第二拍', '约 0.4 秒后的画面，观察图形/文字的位置、颜色或大小变化。', { wait: 400 }),
      F('自动预览 · 第三拍', '再看下一拍；这是真实运行截图，不是手绘示意。', { wait: 400 }),
      F('自动预览 · 第四拍', '若动效是循环的，这一帧对应下一段循环。', { wait: 400 }),
    ] };
  }
  const targetSel = '[data-ml-autopilot="primary"]';
  const hoverSel = '[data-ml-autopilot-hover="hover"]';
  const frames = [];
  frames.push(F('初始', '初始状态（真实页面加载后的第一帧）。', { wait: 0 }));
  frames.push(F('悬停 / 指针靠近', `把指针移到「${info.name}」上，看有没有悬停或聚焦反馈。`, {
    action: async ({ card }) => { try { await card.locator(hoverSel).first().hover({ timeout: 1500 }); } catch { /* 悬停失败时继续截图 */ } },
    wait: 320,
  }));
  if (info.kind === 'text') {
    frames.push(F('聚焦并输入', '让输入框获得焦点并输入一段文字，观察标签、底线或清除按钮的变化。', {
      action: async ({ page, card }) => {
        try { await card.locator(targetSel).first().focus(); await page.keyboard.type('Hello 动效', { delay: 12 }); } catch { /* 忽略 */ }
      },
      wait: 350,
    }));
  } else if (info.kind === 'range') {
    frames.push(F('拖动滑块', '把滑块调到约四分之三的位置，看填充、圆点/thumb 和数值是否同步。', {
      action: async ({ card }) => {
        try {
          await card.locator(targetSel).first().evaluate((el) => {
            const min = Number(el.min || 0);
            const max = Number(el.max || 100);
            el.value = String(min + (max - min) * 0.72);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          });
        } catch { /* 忽略 */ }
      },
      wait: 350,
    }));
  } else {
    frames.push(F('点击主控件', `点击「${info.name}」之后，观察界面里的反应（展开、切换、加载、过渡等）。`, {
      action: async ({ card }) => {
        try { await card.locator(targetSel).first().evaluate((el) => el.click()); } catch { /* 忽略 */ }
      },
      wait: 260,
    }));
  }
  frames.push(F('稍后', '等待动画继续或收束后的一帧，观察布局、颜色、数量和位置的变化。', { wait: 950 }));
  return { poster: 2, frames };
}

for (const id of targets) {
  const recipe = byId.get(id);
  let scenario = scenarios[id];
  const startedAt = Date.now();
  process.stdout.write(`\n▶ ${id} (${recipe.categoryLabel}) ... `);
  try {
    fs.mkdirSync(path.dirname(harnessFile), { recursive: true });
    fs.writeFileSync(harnessFile, buildHarness(recipe), 'utf8');
    await page.goto(`${pathToFileURL(harnessFile).href}?v=${Date.now()}`, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(650);
    await page.mouse.move(1, 1);
    const card = page.locator(`#${id}`);
    await card.waitFor({ state: 'visible', timeout: 10000 });
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(180);
    if (!scenario) {
      scenario = await buildAutoScenario({ page, card, id });
      if (process.env.ML_PREVIEW_DEBUG && scenario) console.log('\n   [auto scenario] ' + scenario.frames.map((f) => f.label).join(' → '));
    }
    if (!scenario || !Array.isArray(scenario.frames) || !scenario.frames.length) throw new Error('没有可用的预览场景（人工场景或自动场景都为空）');
    const frames = [];
    for (const f of scenario.frames) {
      const frameStarted = Date.now();
      if (f.action) await f.action({ page, card, id });
      const afterAction = Date.now();
      if (f.wait) await page.waitForTimeout(f.wait);
      const beforeShot = Date.now();
      const shot = f.shot || captureStage;
      const buffer = await shot({ page, card, id });
      if (process.env.ML_PREVIEW_DEBUG) console.log(`\n   frame ${frames.length + 1}: action ${afterAction - frameStarted}ms, wait ${beforeShot - afterAction}ms, shot ${Date.now() - beforeShot}ms, total ${Date.now() - frameStarted}ms`);
      const tempFile = path.join(workDir, `${id}--${String(frames.length + 1).padStart(2, '0')}.png`);
      fs.writeFileSync(tempFile, buffer);
      frames.push({ label: f.label, caption: f.caption, buffer, file: tempFile });
    }
    const posterIndex = Math.max(0, Math.min(frames.length - 1, scenario.poster ?? 0));
    const posterBuffer = frames[posterIndex].buffer;
    const sheet = await makeStoryboard(recipe, frames, posterIndex);
    const outDir = path.join(root, recipe.folder, 'preview');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'poster.png'), posterBuffer);
    fs.writeFileSync(path.join(outDir, 'storyboard.png'), sheet.buffer);
    const manifest = {
      generator: 'tools/capture-previews.mjs',
      generatedAt: new Date().toISOString(),
      poster: { file: 'poster.png', frame: posterIndex + 1, ...pngSize(posterBuffer) },
      storyboard: { file: 'storyboard.png', width: sheet.width, height: sheet.height },
      frames: frames.map((f) => ({ label: f.label, caption: f.caption })),
    };
    fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    okCount += 1;
    generated.push(id);
    console.log(`✓ ${frames.length} 帧 → poster ${pngSize(posterBuffer).width}×${pngSize(posterBuffer).height}, storyboard ${sheet.width}×${sheet.height}, ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
  } catch (error) {
    failures.push({ id, error: error instanceof Error ? error.stack || error.message : String(error) });
    console.log(`✗ ${error instanceof Error ? error.message : String(error)}`);
    try { await page.screenshot({ path: path.join(workDir, `${id}--FAILED.png`) }); } catch { /* ignore */ }
  }
}

if (errors.length) console.log(`\n控制台/页面错误 ${errors.length} 条:\n${[...new Set(errors)].slice(0, 20).join('\n')}`);
fs.writeFileSync(path.join(workDir, 'run-result.json'), `${JSON.stringify({ at: new Date().toISOString(), okCount, generated, failures, errors: [...new Set(errors)] }, null, 2)}\n`, 'utf8');
await browser.close();
console.log(`\n完成 ${okCount}/${targets.length} 个配方；失败 ${failures.length} 个。`);
if (failures.length) process.exitCode = 1;
