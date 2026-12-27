# Changelog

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
