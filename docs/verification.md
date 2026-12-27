# Verification & known limitations

This is a concise record of what has been actually run for this public-release
snapshot. Commands are run from the repository root unless noted.

## Environment used for this snapshot

- Windows; Node.js `v26.13.1`.
- Microsoft Edge `159.0.4402.78` via Playwright `1.66.1` for preview capture and
  the real DSH plugin session checks. Chromium via Playwright is the fallback on
  other platforms and in CI.
- `node tools/check.mjs`: static and structural checks (see below).

The Linux/Chromium GitHub Actions workflow (`.github/workflows/ci.yml`) has also
run successfully on Ubuntu + Node 22 + Playwright Chromium; see the Actions tab
of the public repository (<https://github.com/6hrhhszcq4-collab/motion-library/actions>).

## Results at a glance

| Check | Result |
| --- | --- |
| Recipes / categories | 35 / 8 |
| Static consistency (`node tools/check.mjs`) | 982 checks passed |
| Preview generation (`node tools/capture-previews.mjs`) | 35 / 35 recipes, 0 failures, 0 page / console errors |
| Preview assets | Every recipe has `preview/poster.png`, `preview/storyboard.png`, `preview/manifest.json`; 70 PNGs, about 10.2 MB |
| Keyframes per recipe | 2–5 real frames, each with a short action caption |
| Plugin tools | `motion_search`, `motion_preview`, `motion_get`, `motion_add`; four tools, no runtime dependencies; 18 checks passed (`tests/plugin-tools.mjs`) |
| Prompt injection | Observed in a real DSH session; prints current recipe / category counts dynamically and the lookup workflow |
| AI image visibility | `motion_preview` and `motion_get` returned real `image` attachment content blocks (posters + storyboards) in a live session |
| Public API layer | Node SDK (`api/motion-library.mjs`), CLI (`tools/motion.mjs`), HTTP API (`tools/serve.mjs` `/api/*`); same `library.js` core as the plugin, no DSH or npm runtime dependency; `API_VERSION = '1.0.0'` |
| SDK / CLI tests (`node tests/api.mjs`) | 88 checks passed |
| HTTP API tests (`node tests/http-api.mjs`) | 53 checks passed (default read-only server + opt-in `--api-write` server) |
| OpenAPI (`api/openapi.yaml`) | Parsed as YAML; OpenAPI 3.0.3, 6 paths, 13 operations, 62 `$ref`s resolved, 16 component schemas |
| Browser smoke (`node tests/smoke.mjs`) | 14 checks passed — 35 recipes, previews present, like interaction, music-player tonearm rest / play / pause and track-switch + center-label regressions, no console/page errors |
| Versions | library `1.2.1`, DSH plugin `0.3.1`, public API contract `1.0.0` |
| GitHub Actions CI | `CI` workflow on Ubuntu + Node 22 + Playwright Chromium for v1.2.0 (commit `0b1ad87`): **success** — `npm run check`, `npm run test:plugin`, `npm run test:api` and `npm run test:smoke` all passed ([run 52085012512](https://github.com/6hrhhszcq4-collab/motion-library/actions/runs/52085012512)) |
| GitHub Actions CI (v1.2.1) | `CI` workflow on Ubuntu + Node 22 + Playwright Chromium for v1.2.1 (commit `4384412`): **success** — all four steps passed, including the 14-check browser smoke with the music-player regressions ([run 52087014156](https://github.com/6hrhhszcq4-collab/motion-library/actions/runs/52087014156)) |

## What was verified in detail

### 1. Folder-scanned content

- `动效/` is the only content source. Each `动效/<分类>/<id>/` folder contains
  `motion.json`, `demo.html`, `README.md`, optional `style.css` / `script.js`,
  and an optional `preview/` directory.
- `tools/serve.mjs` (local preview) watches source folders, rebuilds on change
  and reloads open pages through SSE. This was tested by adding and removing a
  temporary recipe: counts moved from 35 to 36 and back, new card appeared /
  disappeared automatically, and a newly created category folder appeared under
  its folder name.
- The old hand-written catalog module was removed; no generated file is edited
  by hand. Generated files are rebuilt by `tools/build.mjs`.
- `file://index.html` also works for browsing without a server.

### 2. Preview generation

- For each recipe an isolated harness HTML is created with the real tokens,
  runtime CSS/JS, the recipe's own CSS/JS and its real `demo.html` snippet. The
  harness is opened from a local file, never sends external network requests,
  and is discarded after capture.
- Scenarios use real interactions (hover, click, keyboard input, range set,
  drag) or wait for time-based animations. Screenshots are taken through CDP
  `Page.captureScreenshot` so CSS/JS animations are not advanced or awaited by
  the screenshot call. Frames are composed into a 1320 px wide storyboard with
  numbered labels and captions.
- 35/35 scenario captures completed. The first pass revealed timing / harness
  issues (screenshots lagging behind fast animations, blank canvas due to capture
  settings, menu left open in one state); these were fixed, and all manual
  scenarios were reviewed for frame/action consistency.
- The `tui-dissolve` terminal text in this public distribution is an original
  80×24 fictional sample generated by `tools/make-tui-snapshot.mjs`; its preview
  was regenerated from that replacement snapshot. No external terminal-tool
  source or captured snapshot is included.

### 3. AI-visible previews in the DSH plugin

- `motion_search` results include a `有真实预览图` flag (backed by
  `hasVisual` in the structured result).
- `motion_preview { id }` resolves the recipe's `visual` metadata, reads the
  registered PNG files, stores them through the DSH attachments service with
  `saveImage(...)`, and its `output.render` emits `{ type: 'image', attachment }`
  blocks. In a live session the returned message contained the cover image and
  the keyframe storyboard as real images for `pendulum-switch`,
  `fluent-loading-button`, and the temporary selftest recipe below.
- `motion_get { id }` returns the same images after the complete HTML,
  dependency list, params, accessibility/reduced-motion notes and README.
- If no preview exists for a recipe the plugin says so explicitly instead of
  inventing an image. If the session has no attachments service, it falls back
  to giving image paths (usable with a file/image reader).

### 4. Automatic preview for new recipes (`motion_add`)

- After the core import + rebuild + check pass, `motion_add` runs
  `tools/capture-previews.mjs --only=<new-id> --auto`, rebuilds again and runs the
  checks again. It returns `preview: { generated, poster, storyboard, frames,
  checkTotal }` or `preview: { generated: false, error }`.
- `--auto` discovers visible controls inside the real DOM: a tab group's second
  tab, a text field (focus + type), a range input (set to ~72%), or another
  button / switch (click); with no visible controls it captures four timed
  frames. The frame labels/captions are deliberately generic and never claim
  details not present in the recipe metadata.
- **Live end-to-end check:** a temporary recipe `selftest-auto-preview-pulse`
  (a button-driven colour-change orb with CSS + JS) was imported with
  `motion_add`. Result: 36 recipes / 8 categories, 994 static checks passed,
  `preview.generated = true`, 4-frame storyboard generated automatically. Its
  poster (frame 3) and storyboard were then fetched with `motion_preview` and
  showed the orange orb before the click and the teal orb + changed button label
  after it. The temporary folder was removed, the library rebuilt and checked:
  back to 35 recipes, 35 with `visual`, checks passed, no leftovers. (The
  v1.2.0 snapshot with the public API, extra docs and tests reports 982
  checks.)
- Preview failure is non-fatal: the preview directory is removed, a rebuild is
  attempted for consistency, and the import still succeeds with a warning in
  `preview.error`. This failure path is covered by code review of the guarded
  try/catch; it was not forced in a live run because preview generation
  succeeded locally.

### 5. Prompt injection

- The plugin registers a `systemPrompt` section named `motion-library:guide`
  (order 3300, built dynamically). The injected text states that the local
  motion library is available, lists current category/recipe counts, explains
  the four tools, and instructs the model to use `motion_search` →
  `motion_preview` → `motion_get` and to *look at the real screenshots before
  choosing*.
- This section was observed added to a live DSH session after reloading the
  plugin. Its recipe count changed from 35 to 36 during the import selftest and
  back to 35 after cleanup, confirming that counts are read from the current
  registry rather than hard-coded.

### 6. Packaging and portability of this public snapshot

- Root layout: the library lives at the repository root; the DSH plugin is in
  `plugin/`, with `libraryRoot: '..'`. Package manifest: `dsh-motion-library`
  v0.3.1 (MIT). No runtime dependencies.
- Current versions: library / root `package.json` `1.2.1`, DSH plugin `0.3.1`,
  public API contract `1.0.0`. `tools/check.mjs` now verifies that
  `library.json`, `package.json`, `registry.json` and `motion/motion.js`
  (`window.MotionLibrary.version`) agree instead of hard-coding a version.
- Development dependencies are declared in root `package.json` (Playwright);
  preview capture uses Playwright's Chromium by default, optionally Edge on
  Windows or a path set with `ML_EDGE`. `ML_PLAYWRIGHT` can point to a local
  Playwright module entry for offline development.
- Preview generation blocks `http(s)` requests from the isolated capture
  context; recipes should not depend on network resources.
- `docs/verification.md` and other public docs avoid personal machine paths;
  tooling resolves the library root from its own location or relative config.
- `tests/plugin-tools.mjs` (Node, fake attachment saver), `tests/api.mjs`
  (Node SDK + CLI), `tests/http-api.mjs` (real local HTTP server) and
  `tests/smoke.mjs` (browser gallery smoke) belong to this repo. They are
  runnable with `npm run test:plugin`, `npm run test:api` and
  `npm run test:smoke`; `npm test` runs check → plugin → API → smoke. See the
  README.

### 7. Public API layer (Node SDK / CLI / HTTP)

- `api/motion-library.mjs` exposes `createMotionLibrary({ root })`,
  `API_VERSION = '1.0.0'`, `defaultLibraryRoot()` and the shared service
  (`readRegistry`, `revision`, `getData`, `search`, `get`, `preview`,
  `readVisualImage`, `add`). It dynamically imports the same
  `plugin/lib/library.js` core the DSH plugin uses (candidate order:
  `<root>/plugin`, sibling `../动效库插件`, `../plugin`); it requires no DSH
  and no npm packages. Root priority: `options.root` → `MOTION_LIBRARY_ROOT` →
  the repository root containing `api/`.
- `node tests/api.mjs` — **88 checks passed**: `API_VERSION`, root resolution
  (explicit, environment, default, wrong root), service methods and error
  types, search/get/preview/readVisualImage with PNG signatures, error paths,
  plus CLI `info / search / get / preview` in `--json` and human form,
  `--help`/`help`, invalid commands and options, and invalid `add` input
  (stdin/file) returning non-zero without changing the library.
- Manual CLI run: `node tools/motion.mjs search 摆锤` returns
  `pendulum-switch` with its real-preview flag; `get button-ripple` prints CSS
  and JS dependency order, accessibility notes and the fenced HTML; `preview
  pendulum-switch` prints numbered frame captions and absolute poster /
  storyboard paths.
- `node tests/http-api.mjs` — **53 checks passed**: spawns the real
  `tools/serve.mjs` on free ports with `--no-watch` (one instance with
  `--api-write`, one without). Covers `GET /api` (exact endpoints map,
  `writeEnabled`), search (`query` / `q`, category, limit handling), get,
  preview (unknown id → 404, no real preview → 409), poster/storyboard PNG
  responses, `OPTIONS` → 204 + CORS, `405` + `Allow`, wrong `Content-Type` →
  415, body > 2 MiB → 413, invalid JSON or `{}` → 400, write-disabled → 403,
  and unchanged recipe counts after rejected writes. Servers are killed in
  `finally`; no `serve.mjs` process is left behind.
- `api/openapi.yaml` (941 lines) parses as YAML and validates as OpenAPI 3.0.3:
  6 paths, 13 operations with unique `operationId`s, 62 `$ref`s resolved,
  16 component schemas; `info.version` is `1.0.0`.
- The automated API tests intentionally do not run a successful `add` against
  the real library (it writes recipes and may launch a browser). In a
  disposable copy, a successful add without Playwright returned `ok: true` with
  `preview.generated: false`; `/preview` on a recipe without a real preview
  returned 409; a duplicate id was rejected with counts unchanged. The normal
  preview generation and the core add/rollback path are shared with the DSH
  `motion_add` tested in section 4.

### 8. v1.2.1 music-player fixes and AI metadata guidance

- **Tonearm semantics fixed.** Previously `rest = -34deg` parked the stylus deeper
  into the record than `play = -8deg`, and the transition put a second duration
  where the timing function belongs. The arm now rests clearly outside the disc
  (`--ml-vinyl-arm-rest: 6deg`), swings onto the disc while playing
  (`--ml-vinyl-arm-play: -30deg`, expressive spring token) and returns outside on
  pause. `music-vinyl` preview was recaptured as rest → landed → spinning.
- **Mini player playlist + center label.** `music-player` now embeds a 3-track
  fictional playlist (`data-ml-player-tracks` JSON) and previous / next buttons.
  Switching tracks updates title, artist, duration, eyebrow, progress reset,
  `aria-label` and the record's center label (`--ml-vinyl-label`), while playback
  keeps running. `music-player` preview was recaptured as rest → play → progress
  → next track → like (5 frames).
- **Regression checks added** to `tests/smoke.mjs` (now 14): at rest the stylus
  tip is outside the disc radius by 12.3 px (on a 75 px radius); playing moves it
  inside by 24.1 px; next track changes title, duration (`0:42 → 0:58`),
  progress reset and label gradient; pausing returns the tip outside by 12.3 px.
- **AI metadata guidance**: `motion_search` / `motion_add` schemas and the plugin
  system prompt now state which fields search matches and require a clear
  `summary` while strongly recommending `tags` + `bestFor`; `docs/api.md`,
  `AGENTS.md` and OpenAPI carry the same guidance and the `按钮` search example.

## Known limitations

- Headless previews show a finite number of keyframes. They describe the look
  and main states, but the full motion is best seen in `index.html` or the live
  DSH panel.
- Automatic preview scenes are generic heuristics. Canvas-first, pointer-only
  or highly custom controls may need a manual `scenarios[id]` entry for a useful
  storyboard.
- No audio is included; music player recipes animate a simulated timeline.
- Browser coverage: modern Chromium engines were tested. View Transitions API
  and CSS `linear()` spring easing degrade or are skipped where unsupported;
  there is no old-browser compatibility matrix.
- `motion_add` writes and runs local HTML/CSS/JS in the preview browser. Use it
  with recipes you trust; preview capture is sandboxed in a fresh browser
  context with external HTTP requests blocked, but this is not a full security
  boundary for hostile code. The gallery iframe is sandboxed with
  `allow-scripts` and without same-origin access.
- The DSH plugin intentionally declares **no `engines.dsh`** (and no DSH peer
  dependencies), so it is accepted on any DSH version. Verified loading and
  `motion_search` / `motion_preview` on DSH `0.4.0-rc.1` after removing the old
  `engines.dsh` gate that had blocked it on that release. It uses only basic
  tools / slots / systemPrompt / attachments surfaces with optional-service
  fallbacks; a future breaking change to those core APIs could still require a
  code update.
- Cross-platform testing beyond Ubuntu Chromium CI and Windows Edge is limited;
  please report issues on other platforms.
- The public HTTP API is local-only by design: it binds `127.0.0.1`, has no
  authentication, sends `Access-Control-Allow-Origin: *`, and keeps
  `POST /api/motions` off unless the server is started with `--api-write`.
  Never expose the port. The SDK, CLI and HTTP API are repository-path tools
  (not a published npm package) and require Node 22+; the shared core's error
  text may still mention DSH tool names.
- Automated API tests cover invalid `add` input only, not a successful write to
  the real library. Successful add without preview was checked in a disposable
  copy; preview success/failure inside `add` shares the plugin's tested core.
