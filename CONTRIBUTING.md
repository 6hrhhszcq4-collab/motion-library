# Contributing to Motion Library

Thanks for considering a contribution! This project is small and opinionated:
**every recipe must actually run, look good, and be safe and usable by everyone.**

## Ways to contribute

- Add a new recipe (best!) — one folder under `动效/<分类>/<id>/`.
- Improve an existing recipe's accessibility, reduced-motion behavior, or docs.
- Fix a bug in the gallery, build/check tools, preview generator, or DSH plugin.
- Improve documentation, examples, or English copy.
- Report issues with platform/browser specifics (please include OS, browser, Node,
  and exact commands).

## Adding a recipe

1. Copy `动效/_模板/` to `动效/<分类>/<your-slug>/` (or create a new category
   folder; the folder name is the display label; slug rules: `a-z`, `0-9`, `-`).
2. Edit:
   - `motion.json` — name, summary, tags, bestFor, params, a11y, reduced,
     source; optional size/order/hint/extras;
   - `demo.html` — the actual copy-pasteable HTML; use a unique class prefix
     (prefer `ml-` + your own name) and keep any `data-ml-*` hooks;
   - `README.md` — explain what it is, how it works, how to use and tune it;
   - optional `style.css` / `script.js` — scripts must be plain classic scripts
     (no imports/exports), wrapped in an IIFE, using event delegation or scoped
     to your own root element.
3. Requirements:
   - Handle `prefers-reduced-motion: reduce` with an instant/static result.
   - Use native `button`/semantic controls with visible text or `aria-label`;
     decorative visuals `aria-hidden`. Keep keyboard operability.
   - No autoplay audio, no external network requests at runtime, no tracking.
   - Only original code, text, SVG and artwork — or assets with a compatible
     license and explicit attribution. No Microsoft/Google logos or copied UI
     assets. Names/numbers/records must be fictional.
4. Generate previews (needed for quality; optional for initial Draft PR):
   ```bash
   npm install
   npx playwright install chromium    # first time
   node tools/capture-previews.mjs --only=<your-id> --auto
   ```
   `--auto` performs a generic interaction and captures 4 frames. If your
   recipe needs precise choreography (drag, pointer trail, multi-step state),
   add a manual `scenarios['<your-id>']` entry in
   `tools/capture-previews.mjs`.
5. Run:
   ```bash
   node tools/build.mjs
   node tools/check.mjs
   npm run test:plugin
   npm run test:smoke
   ```
6. Commit only source and generated files (`snippets/`, `registry.json`,
   `index.html`, `material.html`, `AI-INDEX.md`, preview PNGs/manifests). Do not
   commit `.run/`, `node_modules/`, personal screenshots, or logs.

A pull request that adds a recipe should include: the folder, its README, its
preview files, regenerated indexes, and a brief note on what it is and why it is
different from existing recipes. Maintainers review for visual quality, motion
behavior, accessibility, originality, and safety before merging.

## Review and acceptance checklist

- [ ] `node tools/build.mjs` and `node tools/check.mjs` pass.
- [ ] All existing tests pass; add a test for a new behavior/tool.
- [ ] All animations work in light **and** dark themes where relevant.
- [ ] `prefers-reduced-motion: reduce` handled (manual spot check).
- [ ] Keyboard and focus states are usable; no focus trap except modals for
      which Escape / close focus-return is implemented.
- [ ] No layout overflow at 390 px wide and 1440 px desktop.
- [ ] No console errors, no external network requests at runtime.
- [ ] Source/license is clear and compatible; no copied Microsoft/Google assets.
- [ ] The storyboard accurately represents what the recipe does.

## Development notes

- **Do not edit generated files by hand:** `registry.json`, `AI-INDEX.md`,
  `index.html`, `material.html`, `snippets/**`, `motion/spring-tokens.css`,
  `tokens/spring-curves.json`. They come from `node tools/build.mjs` /
  `node tools/generate-tokens.mjs`.
- The library is the repository root; the DSH plugin is `plugin/`.
- Preview capture and Playwright are dev-only. The runtime is zero-dependency.
- The preview capture blocks HTTP(S) requests. Please do not add runtime
  external dependencies (fonts, JS CDNs, images) to recipes; if something needs
  to be embedded, use inline data/assets with a compatible license.

## Licensing of contributions

By contributing you agree that:

- code contributions (tools, runtime, plugin, recipe HTML/CSS/JS, tests) are
  licensed under the repository's **MIT License** (`LICENSE`);
- documentation, descriptions, and generated preview images are licensed under
  **CC BY 4.0** (`LICENSE-DOCS.md`);
- you have the right to submit the material and it does not infringe third-party
  rights. If you include any third-party material, add attribution to
  `THIRD_PARTY_NOTICES.md` and the recipe README.

We recommend a Developer Certificate of Origin sign-off (`git commit -s`) but do
not require it for small typo fixes. Be kind; see `CODE_OF_CONDUCT.md`.

## Security and privacy

Never include secrets, API keys, personal data, phone numbers, school records,
or screenshots of a real person's screen in a recipe or preview. Report security
issues privately first — see `SECURITY.md`.
