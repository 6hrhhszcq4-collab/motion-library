# dsh-motion-library

The optional **DeepSeek Harness** plugin for [Motion Library](../README.md). It adds
a live gallery to the sidebar and gives agents four tools so they can **see** a
motion before choosing it, fetch its code, or import a new one with a generated
UI preview.

> **Not using DSH?** The same search / preview / get / add core is available
> without DeepSeek Harness through the **HTTP API / CLI / Node SDK**:
> see [`../docs/api.md`](../docs/api.md) and
> [`../api/openapi.yaml`](../api/openapi.yaml).

- Package name: `dsh-motion-library` (v0.3.0, MIT)
- DSH compatibility: **open-ended by design** — `package.json` declares no
  `engines.dsh` and no `@deepseek-ai/dsh*` peer dependencies, so DSH loads the
  plugin on any DSH version (per DSH's `dsh-version` rule). Tested on
  `0.4.0-rc.1`; no version-gate edits should be needed on future upgrades. Only
  basic documented surfaces are used (tools, slots, systemPrompt, attachments),
  with optional-service fallbacks. A future breaking change to those core APIs
  could still degrade the gallery/tools; the release notes will call that out.
- No runtime dependencies. The preview generator's Playwright dependency is
  development-only and lives in the repository root `package.json`.
- The library root is the repository root: `cordis.patch.yml` sets
  `libraryRoot: '..'`. `index.js` also falls back to the parent of `plugin/`.

## Install

From a local clone of the repository, install the plugin directory with DSH's
plugin manager (UI: **Plugins → Add plugin → local directory**):

```text
plugin_manager action=install_bundle target=<path-to-repo>/plugin
```

For development with a linked directory, restart/reload the bundle after
changing Host or Client files. Uninstalling the bundle leaves the library files
untouched.

## What it adds

### Sidebar gallery

- A `motion-library` entry in `sidebar.panellist` (order 30) and a matching
  `main` panel.
- Lazy-loaded sandboxed iframe previews, category chips, search, copy HTML, and
  an expandable "parameters & code" section.
- Theme follows DSH light/dark; the panel polls a cheap ETag endpoint and can be
  refreshed manually.
- Client code lives in `client.js`; Host route `/api/motion-library/data` is
  registered through `connection.fetch.register`.

### Tools for the agent

| Tool | Purpose |
| --- | --- |
| `motion_search` | Find recipes by `query` / `category` / `limit`; returns id, name, summary, tags, best-for, and a visual-preview flag. |
| `motion_preview` | Return the **real cover image and keyframe storyboard as image content blocks**, plus every frame's label and action caption. Use this before choosing a recipe. |
| `motion_get` | Return one recipe's full HTML, ordered CSS/JS dependencies, params, accessibility & reduced-motion notes, README — and the same preview images. |
| `motion_add` | Import a new recipe: validate → write `动效/<分类>/<id>/` → build → check → **automatically capture a real UI preview** (`--auto`) → build/check again. Core import failures roll back; preview failure is reported as a warning and does not discard the valid recipe. |

#### How the images reach the model

`motion_preview` / `motion_get` read the recipe's registered
`visual.poster` and `visual.storyboard` PNGs, store them via
`ctx.get('attachments').saveImage({ data, mediaType: 'image/png', name })`,
and `output.render` emits standard DSH content blocks:

```js
[
  { type: 'text', text: '…summary, frame labels & captions…' },
  { type: 'text', text: '【封面预览（POSTER 帧） · 605×405px】' },
  { type: 'image', attachment: { attachmentId, mediaType, bytes, width, height, name } },
  { type: 'text', text: '【关键帧分镜（4 帧） · 1320×1142px】' },
  { type: 'image', attachment: { … } },
]
```

If the session has no attachment service the tools still return the image paths
with a note; a recipe without previews gets an explicit "no preview yet"
message (never an invented image).

#### Automatic preview for newly imported recipes

After a successful `motion_add`, the service runs:

```text
node tools/capture-previews.mjs --only=<id> --auto
node tools/build.mjs
node tools/check.mjs
```

`--auto` drives the real DOM in an isolated browser page: it finds visible
controls and does a generic action (second tab for tab groups, focus + type for
text fields, set to ~72% for range sliders, click for buttons/switches), or
captures four timed frames if there are no controls. The storyboard labels are
generic on purpose; the result is `preview.generated=true` with the poster path,
storyboard path, frame count and updated check count. If Playwright/Chromium is
not available, or capture fails, the partial `preview/` directory is removed and
the import result explains the problem in `preview.error`; the recipe itself
stays.

`tools/capture-previews.mjs` lives at the repository root because it is useful
standalone too. For more accurate frames on a specific recipe, add a manual
`scenarios[id]` entry and run with `--only=<id>`.

### Prompt injection

On every system-prompt assembly the Host plugin registers a section
`motion-library:guide` (order `3300`). Its text is built from the current
registry: recipe count, categories, the four tools, and the recommended flow
**`motion_search` → `motion_preview` → `motion_get`**, with an explicit warning
to look at the real screenshots before choosing. This makes a new session aware
of the library even before the `motion-library` skill is loaded. The count is
dynamic (it changed during an import test and returned to the baseline after
cleanup).

### Skill

`skills/motion-library/SKILL.md` is registered as the `motion-library` skill: it
teaches the search → preview → get → reuse flow, import rules, and boundaries.

## Library layout expected by the plugin

The plugin assumes the parent directory is a Motion Library checkout generated by
`tools/build.mjs`:

```text
<motion-library>/            ← libraryRoot ('..' from plugin/)
├─ registry.json             # generated index
├─ 动效/<分类>/<id>/          # content source
├─ tools/build.mjs           # rebuild
├─ tools/check.mjs           # static validation
└─ tools/capture-previews.mjs # real UI preview generation (--auto supported)
```

`motion_add` only writes inside `动效/` and generated files; it runs only the
library's own `tools/*.mjs` scripts with `process.execPath` (or Electron with
`ELECTRON_RUN_AS_NODE=1`). It is serialized so simultaneous imports cannot race.
Preview runs are performed in an isolated Playwright context; HTTP(S) requests
are blocked during capture.

## Files

```text
plugin/
├─ package.json          # name/version/license/engines; exports Host & Client
├─ cordis.patch.yml      # inserts the motion-library row (libraryRoot: '..')
├─ index.js              # Host apply: tools, prompt section, data route, skill
├─ lib/library.js        # registry read, search/get/preview/add, build/check, rollback
├─ lib/tools.js          # four tool definitions + image content-block projection
├─ client.js             # sidebar entry + gallery panel (React via DSH loader)
├─ skills/motion-library/SKILL.md
├─ locale/{zh,en}.json   # plugin manager title & description
├─ icon.svg              # icon
├─ docs/                 # panel screenshots
├─ LICENSE               # MIT (same as repository root)
└─ README.md
```

## Tests

The root `package.json` provides:

```bash
npm install
npm run test:plugin     # pure Node tests of library service + fake attachments
npm run test:api        # pure Node tests of the public Node SDK and HTTP API
npm run test:smoke      # browser gallery smoke; needs Chromium via Playwright
```

The earlier in-place `selftest.mjs` of the personal environment was removed in
this public snapshot; see `tests/plugin-tools.mjs` for the maintained unit test
(including a fake attachment store that verifies returned image blocks).

## Configuration

`cordis.patch.yml` inserts:

```yaml
- insert:
    - id: motion-library
      name: 'dsh-motion-library'
      config:
        libraryRoot: '..'
```

`libraryRoot` is resolved relative to the plugin directory. Change it only if
you relocate the library or plugin; the default layout needs no edit.

## Known limitations

- Prompt injection is always on in this version (useful in the standard setup;
  a future release may expose an opt-out config).
- Auto-preview is a generic UI heuristic; complex Canvas/pointer interactions
  may need a manual preview scenario. It requires Playwright + Chromium (or Edge
  on Windows) available to the library's `tools/capture-previews.mjs`.
- `motion_add` cannot remove a recipe; use version control / the filesystem for
  deletions. `motion_add` preview failures are warnings, not rollbacks.
- The plugin's gallery panel has been exercised inside DSH during development;
  automated coverage in this public snapshot focuses on the Node tool layer and
  the library browser smoke test.
- DSH plugin APIs may change between DSH releases. This plugin deliberately
  omits the `engines.dsh` upper gate and uses only basic surfaces, so minor
  releases should keep loading it; a breaking change to the core tool/slot
  contracts may require a code update.

## License

MIT © Motion Library contributors. See [`LICENSE`](LICENSE) and the root
[`LICENSE`](../LICENSE).
