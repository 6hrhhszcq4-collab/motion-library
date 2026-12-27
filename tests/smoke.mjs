// Browser smoke test: open the generated gallery from disk, verify every recipe
// renders, previews are present and one real interaction works.
// Run: npm install && npx playwright install chromium && npm run test:smoke
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));

async function loadPlaywright() {
  const candidates = [];
  if (process.env.ML_PLAYWRIGHT) candidates.push(pathToFileURL(path.resolve(process.env.ML_PLAYWRIGHT)).href);
  candidates.push('playwright-core', 'playwright');
  let lastError = null;
  for (const candidate of candidates) {
    try { return await import(candidate); } catch (error) { lastError = error; }
  }
  throw new Error(`Cannot load Playwright (${lastError?.message}). Run: npm install && npx playwright install chromium`);
}
const pw = await loadPlaywright();
const chromium = pw.chromium || pw.default?.chromium;
if (!chromium) throw new Error('Playwright module has no chromium export');

const edgeCandidates = [
  process.env.ML_EDGE,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const edgePath = edgeCandidates.find((candidate) => fs.existsSync(candidate));
const browser = await chromium.launch({ ...(edgePath ? { executablePath: edgePath } : {}), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

let passed = 0;
let failed = 0;
function ok(name, condition, detail = '') {
  if (condition) { passed += 1; console.log(`PASS  ${name}`); }
  else { failed += 1; console.error(`FAIL  ${name}${detail ? ' :: ' + detail : ''}`); }
}

await page.goto(pathToFileURL(path.join(root, 'index.html')).href, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(800);

const info = await page.evaluate(() => ({
  recipes: document.querySelectorAll('.recipe').length,
  cardsWithStage: [...document.querySelectorAll('.recipe')].filter((card) => card.querySelector('.recipe__stage')).length,
  title: document.title,
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  hasPlayground: !!document.querySelector('#cat-playground'),
  hasBtnLike: !!document.querySelector('#button-like [data-ml-like]'),
}));
ok('gallery loads the expected recipe count', info.recipes === registry.recipes.length, `${info.recipes}/${registry.recipes.length}`);
ok('every recipe card has a live stage', info.cardsWithStage === registry.recipes.length);
ok('playground category is present', info.hasPlayground);
ok('document title is descriptive', /动效库|Motion/i.test(info.title), info.title);
ok('desktop layout has no horizontal overflow', info.scrollWidth <= info.innerWidth + 1, `${info.scrollWidth}/${info.innerWidth}`);

const previews = await page.evaluate((ids) => ids.map((id) => ({ id, poster: !!document.querySelector(`.recipe[data-recipe="${id}"] .recipe__stage`) })), registry.recipes.map((recipe) => recipe.id));
ok('all registry ids are present in the page', previews.every((entry) => entry.poster));
ok('all preview files exist on disk', registry.recipes.every((recipe) => fs.existsSync(path.join(root, recipe.visual.poster)) && fs.existsSync(path.join(root, recipe.visual.storyboard))));
ok('all preview manifests list frames', registry.recipes.every((recipe) => recipe.visual.frames.length >= 2));

// Real interaction: like button.
if (info.hasBtnLike) {
  await page.locator('#button-like').scrollIntoViewIfNeeded();
  const before = await page.locator('#button-like [data-ml-like]').getAttribute('aria-pressed');
  await page.locator('#button-like [data-ml-like]').click();
  await page.waitForTimeout(180);
  const after = await page.locator('#button-like [data-ml-like]').getAttribute('aria-pressed');
  ok('like button toggles aria-pressed', before === 'false' && after === 'true', `${before} → ${after}`);
}

// Real interaction: music player tonearm rest/play, pause and track switching with the center label.
if ((await page.locator('#music-player [data-ml-player]').count()) > 0) {
  await page.locator('#music-player').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const readPlayer = () => page.evaluate(() => {
    const player = document.querySelector('#music-player [data-ml-player]');
    const vinyl = player.querySelector('.ml-vinyl');
    const arm = player.querySelector('.ml-vinyl__arm');
    const vr = vinyl.getBoundingClientRect();
    const cs = getComputedStyle(arm);
    const m = new DOMMatrixReadOnly(cs.transform === 'none' ? undefined : cs.transform);
    const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat);
    // The stylus head is at the left end of the arm; measure it against the fixed vinyl circle.
    const tip = new DOMPoint(-ox, arm.offsetHeight / 2 - oy).matrixTransform(m);
    const tipX = vr.left + arm.offsetLeft + ox + tip.x;
    const tipY = vr.top + arm.offsetTop + oy + tip.y;
    const cx = vr.left + vr.width / 2;
    const cy = vr.top + vr.height / 2;
    return {
      playing: player.getAttribute('data-ml-playing'),
      outsideBy: Math.round((Math.hypot(tipX - cx, tipY - cy) - vr.width / 2) * 10) / 10,
      title: player.querySelector('[data-ml-player-title]').textContent,
      total: player.querySelector('[data-ml-player-duration]').textContent,
      current: player.querySelector('[data-ml-player-current]').textContent,
      label: vinyl.style.getPropertyValue('--ml-vinyl-label').trim(),
    };
  });
  const rest = await readPlayer();
  ok('music player rests with the stylus outside the disc', rest.playing === 'false' && rest.outsideBy > 0, JSON.stringify(rest));
  await page.locator('#music-player [data-ml-player-toggle]').click();
  await page.waitForTimeout(700);
  const playing = await readPlayer();
  ok('playing drops the stylus onto the disc', playing.playing === 'true' && playing.outsideBy < -5, JSON.stringify(playing));
  await page.locator('#music-player [data-ml-player-next]').click();
  await page.waitForTimeout(260);
  const next = await readPlayer();
  ok('next track changes title, duration and vinyl center label', next.title === '雾中慢车' && next.total === '0:58' && next.current === '0:00' && next.label !== rest.label, JSON.stringify(next));
  await page.locator('#music-player [data-ml-player-toggle]').click();
  await page.waitForTimeout(700);
  const parked = await readPlayer();
  ok('pausing parks the stylus outside again', parked.playing === 'false' && parked.outsideBy > 0, JSON.stringify(parked));
}

ok('no console errors or page errors', errors.length === 0, errors.slice(0, 5).join(' | '));

await browser.close();
console.log(`\nSmoke: ${passed} passed, ${failed} failed.`);
if (failed) process.exit(1);
