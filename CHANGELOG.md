# Changelog

## 2026-12-27 — v1.2.1 / plugin 0.3.1

### Music player fixes & AI metadata guidance

- **Vinyl tonearm fixed**: the rest / play angles were semantically reversed
  (rest `-34deg` parked the stylus deeper into the disc than play `-8deg`) and
  the transition listed a second duration where the timing function belongs.
  Now the arm rests clearly outside the disc (`--ml-vinyl-arm-rest: 6deg`),
  swings the stylus onto the grooves while playing (`--ml-vinyl-arm-play: -30deg`)
  with the expressive spring token, and returns outside on pause.
- **Mini player playlist + changing center label**: the demo now embeds a
  three-track fictional playlist (`data-ml-player-tracks` JSON) and adds
  previous / next buttons. Switching tracks updates title, artist, duration,
  eyebrow, progress reset, vinyl `aria-label` and the record's center label
  (`--ml-vinyl-label`), which stays overridable for album art. Removing the
  playlist (or leaving one track) hides the buttons and keeps single-track mode.
- **AI search metadata guidance**: `motion_search` / `motion_add` descriptions
  and the plugin system prompt now state which fields search matches (id, name,
  summary, category, tags, bestFor), that `summary` is a required plain-language
  explanation, and strongly recommend bilingual `tags` + `bestFor` when adding.
  `docs/api.md`, `AGENTS.md` and `api/openapi.yaml` carry the same guidance.
- **Previews & tests**: recaptured `music-vinyl` and `music-player` posters and
  storyboards; `tests/smoke.mjs` gains four regression checks (now 14) for
  stylus rest/play/pause geometry, track switching and center-label changes.
- **Versions**: library `1.2.0 → 1.2.1`, DSH plugin `0.3.0 → 0.3.1`; API contract
  stays `1.0.0`.
- **CI**: the first v1.2.1 GitHub Actions run (Ubuntu + Node 22 + Chromium,
  run 52087014156) passed check, plugin tools, public API tests and the
  14-check browser smoke.

## 2026-12-27 — v1.2.0 / plugin 0.3.0

### Public API layer: Node SDK / CLI / HTTP (API contract 1.0.0)

- Any Node program, shell user, or HTTP client can now do the same four things
  as the DSH plugin — **search / preview / get / add** — without DeepSeek
  Harness. The API layer dynamically loads the same `plugin/lib/library.js` core
  used by the plugin; it is not a second implementation.
- **Node SDK** (`api/motion-library.mjs`): `createMotionLibrary()`,
  `API_VERSION = '1.0.0'`, `defaultLibraryRoot`, and the service methods
  `readRegistry`, `revision`, `getData`, `search`, `get`, `preview`,
  `readVisualImage`, `add`. `root` defaults to the API module's parent directory
  and can be overridden with `{ root }` or `MOTION_LIBRARY_ROOT`.
- **CLI** (`tools/motion.mjs`, zero dependencies, Node 22+): `info`, `search`,
  `get`, `preview`, `add` (JSON file or stdin `-`), `--json`, `--help`/`-h`;
  errors go to stderr with a non-zero exit code.
- **HTTP API** (`tools/serve.mjs`, default `http://127.0.0.1:8765`): read-only
  `GET /api`, `/api/motions` (query / category / limit), `/api/motions/{id}`,
  `/api/motions/{id}/preview`, `/api/motions/{id}/poster.png` and
  `/storyboard.png`, with CORS `*`, OPTIONS and uniform JSON errors.
  `POST /api/motions` is **off by default** and only enabled by `--api-write`
  on server start (403 otherwise); it requires `application/json`, body ≤ 2 MiB,
  and returns 201 with the add result.
- **Docs & schema**: new Chinese guide `docs/api.md` and `api/openapi.yaml`
  (OpenAPI 3.0.3, API version 1.0.0); README and plugin README point to them.
- **Versions**: library `1.1.0 → 1.2.0` (`library.json`, root `package.json`;
  package scripts add `api`, `motion`, `test:api`); DSH plugin `0.2.0 → 0.3.0`
  (still no `engines.dsh` gate and no `@deepseek-ai/dsh*` peer dependencies).
  The API contract version (`API_VERSION = '1.0.0'`) is versioned independently
  from the library and plugin releases.
- **Tests / CI**: new `tests/api.mjs` and `tests/http-api.mjs`, run via
  `npm run test:api`; `npm test` now runs `check` → `test:plugin` → `test:api` →
  `test:smoke`; GitHub Actions adds the API step after the plugin unit test
  (Node 22, Playwright install retained for preview/smoke tests). The first
  v1.2.0 CI run (Ubuntu + Node 22 + Chromium, run 52085012512) passed all four
  steps, including the public API tests.
- **AI entry point**: new repository-root `AGENTS.md` gives a fresh AI coding
  agent the shortest CLI / SDK / HTTP path and the rules, without reading the
  whole README. `tools/check.mjs` no longer hard-codes a library version: it
  checks `library.json`, `package.json`, `registry.json` and
  `motion/motion.js` agree, and now reports 982 checks.

## 2026-12-27 — first public-release snapshot

- Public GitHub repository created at
  <https://github.com/6hrhhszcq4-collab/motion-library>. First GitHub Actions CI
  run on Ubuntu + Node 22 + Playwright Chromium passed all steps
  (`check`, plugin tools unit test, browser smoke test).
- DSH plugin needs no `engines.dsh` gate: it loads on any DSH version and was
  verified on `0.4.0-rc.1`.

### Library

- **35 original recipes** in 8 categories: loading (6), buttons (5), theme (2),
  transitions (6), music player (4), 奇想 / playground (9), forms (2), design
  reference (1).
- Every recipe has a real `preview/poster.png`, `preview/storyboard.png`
  (2–5 frames with captions) and `preview/manifest.json`.
- New `tools/capture-previews.mjs`: isolated harness + CDP frame capture;
  manual scenarios for all 35; `--auto` generic interaction fallback for new
  recipes; blocks external HTTP(S) requests during capture.
- `tools/make-tui-snapshot.mjs` generates `tui-dissolve`'s original fictional
  80×24 terminal sample.
- Folder-scanned content source (`动效/<分类>/<id>/`), auto rebuild & live
  reload (`tools/serve.mjs`), static checks (`tools/check.mjs`).
- MIT license for code, CC BY 4.0 for docs & preview images; Apache-2.0
  attribution for Material motion values; trademarks disclaimed.
- Public docs: new README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, sanitized
  verification and third-party notices.

### DSH plugin (`dsh-motion-library` 0.2.0)

- `motion_preview` tool: returns real poster + storyboard images as DSH image
  content blocks; `motion_get` attaches the same images.
- `motion_search` flags recipes with previews.
- `motion_add` automatically captures a real UI preview after importing a new
  recipe, then rebuilds and checks again; preview failures degrade to a warning.
- System prompt section `motion-library:guide` (dynamic recipe/category counts,
  tool descriptions, search → preview → get guidance).
- Gallery panel follows DSH light/dark theme; sandboxed iframe previews.
- Public snapshot decoupled from any personal directory/layout: plugin lives in
  `plugin/` with `libraryRoot: '..'`; renamed from `@local/dsh-motion-library` to
  `dsh-motion-library`.
- Root `package.json` + `tests/` + GitHub Actions CI.

### Earlier internal milestones (summarized)

- v1.1.0 — folder-scanned content, 奇想 category with 9 experimental recipes
  (including the line-boundary pendulum switch), hot reload, TUI dissolve.
- Earlier v1.0.0 — Material motion reference (12 springs, 10 easings,
  16 durations), initial 16 motion recipes and gallery.

See [docs/verification.md](docs/verification.md) for the detailed test record
and known limitations.
