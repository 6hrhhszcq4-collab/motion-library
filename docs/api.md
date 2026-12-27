# 公开 API：Node SDK / CLI / HTTP

> **API 合同 `1.0.0`** · 动效库 `1.2.1` · DSH 插件 `0.3.1` · Node.js 22+（当前在 Node 26 上验证）
>
> 机器可读 schema：[api/openapi.yaml](../api/openapi.yaml) ｜ 项目主页：[README.md](../README.md) ｜ 变更记录：[CHANGELOG.md](../CHANGELOG.md)

动效库的公开 API 把 DSH 插件的四个能力——**search / preview / get / add**——开放给任何 Node 程序、命令行与 HTTP 客户端。它**不需要安装或运行 DeepSeek Harness**，也没有任何 npm 运行时依赖；Node SDK、CLI 与 HTTP 服务都调用仓库里同一份核心 `plugin/lib/library.js`。

- **search**：按关键词 / 分类 / 条数查找配方，返回 id、名称、摘要、标签、适用场景与是否有真实预览。
- **preview**：返回配方登记的真实封面 + 关键帧分镜的元数据（每帧 label / caption），并通过 SDK 或 HTTP 直接读取 PNG 字节。
- **get**：返回完整配方：HTML、按顺序的 CSS/JS 依赖、可调参数、无障碍与减弱动效说明、README 文本、来源。
- **add**：把新配方写入 `动效/<分类>/<id>/`，重建索引、校验，并自动用真实浏览器抓取 UI 预览，再重建 / 再校验。

## 目录

- [为什么不是「仅展示」](#为什么不是仅展示)
- [架构](#架构)
- [快速开始](#快速开始)
- [Node SDK](#node-sdk)
- [HTTP API](#http-api)
- [CLI](#cli)
- [add：字段、自动预览与回滚](#add字段自动预览与回滚)
- [版本兼容](#版本兼容)
- [安全说明](#安全说明)
- [已知限制](#已知限制)
- [测试与 CI](#测试与-ci)

## 为什么不是「仅展示」

- 这套 API 不是静态画廊外面再包一层只读 JSON。它复用了 DSH 插件一直在用的核心 `plugin/lib/library.js`：`search` 的关键词拆词 / 过滤 / 评分排序、`get` 的完整配方与依赖顺序、`preview` 的 `registry.visual` 元数据、`add` 的校验 / 构建 / 校验 / 预览 / 回滚，都是**同一份实现**。
- `add` 是真正的写操作：写入内容源文件夹，运行 `tools/build.mjs`、`tools/check.mjs` 与 `tools/capture-previews.mjs --only=<id> --auto`，成功后新配方就能被 `search` / `preview` / `get` 看到。它不是 mock，也不是只写入 JSON 而不落地。
- 预览返回的是**真实截图字节**（`image/png`），不是占位图或手绘描述；`preview` 给出的每一帧都有实际动作抓取时记录的 `label` 与 `caption`。
- 文档给出的 HTTP / CLI / SDK 结果是机器可直接消费的稳定信封：JSON 响应统一带 `ok`，错误统一 `{ "ok": false, "error": "..." }` + HTTP 状态码；CLI 的 `--json` 让 stdout 只输出合法 JSON，可直接接 `jq` 或脚本。

## 架构

```text
 ┌───────────────────────┐
 │ Node 程序（ESM import） │──┐
 ├───────────────────────┤  │
 │ CLI: tools/motion.mjs │──┼──▶ api/motion-library.mjs
 ├───────────────────────┤  │    createMotionLibrary() / API_VERSION /
 │ HTTP: tools/serve.mjs │──┘    defaultLibraryRoot()
 │       (/api/*)        │                 │ 动态 import（按顺序查找核心）
 └───────────────────────┘                 ▼
                              plugin/lib/library.js
                              createLibraryService({ root })
                              readRegistry / revision / getData /
                              search / get / preview / readVisualImage /
                              add（同一 service 实例内串行队列）
                                             │ 读写
              ┌──────────────────────────────┼──────────────────────────────┐
              ▼                              ▼                              ▼
      registry.json                动效/<分类>/<id>/            tools/build.mjs
      （生成索引）                  motion.json / demo.html /     tools/check.mjs
                                   README.md / style.css /       tools/capture-previews.mjs
                                   script.js / preview/*.png     （add 时调用）
```

- **Node SDK** 直接调用核心：`createMotionLibrary()` 会按顺序查找 `<root>/plugin/lib/library.js`、`<root>/../动效库插件/lib/library.js`、`<root>/../plugin/lib/library.js`，动态 `import` 后调用 `createLibraryService({ root })`。因此公开 API 与 DSH 插件共享同一套读库 / 写库行为，不是第二套实现。
- **CLI** 本身只是 `api/motion-library.mjs` 的薄封装：它不直接读写文件，也不另写搜索逻辑。
- **HTTP 服务** `tools/serve.mjs` 在原有本地预览（画廊 / 热刷新 / 静态文件）之上，动态加载同一个 SDK 并挂载 `/api` 与 `/api/*`；`/api` 的响应不暴露服务器绝对路径（`GET /api/motions/{id}` 不含 `libraryRoot`）。非 `/api` 路径仍按原来的方式提供画廊与静态资源。
- **root（库根目录）** 的解析顺序：`createMotionLibrary({ root })` > 环境变量 `MOTION_LIBRARY_ROOT` > 默认值 `defaultLibraryRoot()`（`api/` 的父目录，即本仓库根）。root 必须指向包含 `registry.json`、`动效/` 与核心 / 工具脚本的动效库目录。

> **依赖说明**：这里的「不依赖 DSH」指不需要 DSH 运行时、不需要 `@deepseek-ai/dsh*` 包、不需要安装 npm 依赖。Node SDK 仍然通过动态 `import` 使用仓库里的 `plugin/lib/library.js`（以及 `add` 时的 `tools/*.mjs`），所以请保留 `plugin/` 与 `tools/` 目录。

## 快速开始

前置条件：

- 仓库已克隆到本地；命令都在**仓库根目录**执行。
- **Node.js 22+**；SDK / CLI / HTTP 本身零依赖，不需要 `npm install`。
- 仅 `add` 的自动 UI 预览需要 Playwright + Chromium（或在 Windows 上使用 Edge）；其余读写能力不要求浏览器。

```bash
# 1) Node SDK
node --input-type=module -e "import('./api/motion-library.mjs').then(async ({createMotionLibrary})=>{const m=await createMotionLibrary();console.log(m.apiVersion, m.search({query:'摆锤',limit:3}).items.map(x=>x.id));})"

# 2) CLI
node tools/motion.mjs info
node tools/motion.mjs search 摆锤 --category=奇想 --limit=5
node tools/motion.mjs preview pendulum-switch

# 3) HTTP（默认只读；--api-write 才开启 POST）
node tools/serve.mjs 8765 --no-watch
# 另一个终端：
curl http://127.0.0.1:8765/api
curl --get http://127.0.0.1:8765/api/motions --data-urlencode "query=摆锤" --data-urlencode "limit=5"
```

也可以在仓库根用 npm 脚本（`--` 之后的参数会传给脚本）：

```bash
npm run motion -- info
npm run motion -- search 摆锤 --json
npm run api                       # = node tools/serve.mjs 8765
```

## Node SDK

### 导入与创建

```js
// 从仓库根目录运行的 ESM 代码（或把路径换成绝对路径 / file URL）
import { createMotionLibrary, API_VERSION, defaultLibraryRoot } from './api/motion-library.mjs';

const motion = await createMotionLibrary();                      // 默认 root = 仓库根目录
// const motion = await createMotionLibrary({ root: '/abs/path/to/motion-library' });
// 也可以设置环境变量 MOTION_LIBRARY_ROOT=/abs/path/to/motion-library

console.log(API_VERSION);        // '1.0.0'
console.log(typeof defaultLibraryRoot); // 'function'
console.log(motion.apiVersion, motion.root); // '1.0.0' + 解析后的绝对路径
```

- `defaultLibraryRoot()` 是一个**函数**，返回 `api/` 的父目录（仓库根）。
- `createMotionLibrary(options?)` 是异步的（内部动态 `import` 核心）。`options.root` 优先于 `MOTION_LIBRARY_ROOT`，两者都没有时使用 `defaultLibraryRoot()`。
- 找不到核心、核心无法加载或格式不符时，`createMotionLibrary()` 会 `reject` 一个错误，错误信息列出尝试过的路径。
- 核心导出的 `MotionLibraryError` 也可从 SDK 模块作为具名导出取得（在首次成功 `createMotionLibrary()` 之后可用；失败时其值为 `null`）。业务校验错误通常是 `MotionLibraryError`，未知内部错误可能是普通 `Error`。

### 返回对象与方法

`createMotionLibrary()` 返回 `{ apiVersion, root, ...service }`，其中 service 来自 `plugin/lib/library.js` 的 `createLibraryService({ root })`：

| 成员 | 同步/异步 | 说明 |
| --- | --- | --- |
| `apiVersion` | 属性 `'1.0.0'` | API 合同版本；与库版本（`registry.version`）、插件版本相互独立。 |
| `root` | 属性 string | 解析后的库根目录绝对路径。 |
| `readRegistry()` | 同步 | 读取并解析 `<root>/registry.json`；缺失 / 损坏时抛错。 |
| `revision()` | 同步 | 基于 `registry.json` 的 mtime / 大小生成的变动令牌（字符串，适合当缓存 / ETag 使用）。 |
| `getData()` | 同步 | 侧栏画廊使用的完整数据：`{ ok, revision, root, name, englishName, version, updated, counts, categories, recipes, assets }`。 |
| `search(args)` | 同步 | `args: { query?, category?, limit? }`；返回 `{ ok, total, returned, items }`。 |
| `get({ id })` | 同步 | 返回 `{ ok, libraryRoot, recipe }`；`recipe` 含 `html`、`dependencies`、`params`、`visual`、`readmeText` 等。 |
| `preview({ id })` | 同步 | 返回 `{ ok, id, name, categoryLabel, summary, visual }`；配方无真实预览时抛 `MotionLibraryError`。 |
| `readVisualImage(rel)` | 同步 | 传入 `visual.poster` / `visual.storyboard` 的相对路径，返回 PNG `Buffer`；只允许 registry 已登记的预览图。 |
| `add(args)` | **异步** | 导入新配方（字段见 [add 章节](#add字段自动预览与回滚)）；返回 `Promise<结果对象>`。 |

### search

```js
const result = motion.search({ query: '摆锤', category: '奇想', limit: 5 });
// { ok: true, total: 1, returned: 1, items: [ { id: 'pendulum-switch', … } ] }
```

- `query`：按空白拆成多个词，**所有词都要命中**（不区分大小写）；在 `id`、`name`、`summary`、`categoryLabel`、`tags`、`bestFor` 中查找。
- `category`：可用分类 id（`playground`）、中文显示名（`奇想`）或英文名（`Playground`）；不区分大小写，支持子串匹配（`buttons`、`按钮`、`Buttons` 都可以）。
- `limit`：默认 `10`；服务端会截断为 `1–30` 的整数（传入非数字时回退默认值）。注意 **CLI 的 `--limit` 更严格**：必须是 `1–30` 的整数，否则报错。
- 排序：命中 `id` / `name` 越精确分越高，其后是 `tags`、`bestFor`、`summary`；同分按 id 字母序。
- 返回的 `items` 每项固定包含：`id`、`name`、`category`、`categoryLabel`、`en`、`summary`、`tags`（最多 8 项）、`bestFor`（最多 3 项）、`size`、`needsJs`、`hasVisual`。
- 未命中时仍是 `ok: true`，`total: 0`、`items: []`，不是错误。
- 例：`query: "按钮"` 会命中所有在 id / 名称 / 摘要 / 分类 / 标签 / 适用场景里出现「按钮」的配方，可能跨分类（按钮分类的配方，加上其它提到「按钮」的配方）；想只搜按钮分类用 `{ query: "按钮", category: "按钮" }`。这是关键词子串匹配（不区分大小写），不是语义 / 向量检索。

### get

```js
const full = motion.get({ id: 'pendulum-switch' });
full.ok;                    // true
full.libraryRoot;           // 库根目录绝对路径（HTTP 端点不返回此字段）
full.recipe.id;             // 'pendulum-switch'
full.recipe.html;           // 可直接粘贴的 HTML 片段
full.recipe.dependencies;   // { css: [...按顺序], js: [...按顺序], note: '...' }
full.recipe.params;         // [{ name, default, desc }]
full.recipe.visual;         // { poster, storyboard, posterFrame, frames: [{ label, caption }] }
full.recipe.readmeText;     // README 全文；超过 16000 字符时截断并附说明
```

- 未知 `id` 会抛 `MotionLibraryError`（HTTP 中映射为 404）。
- `recipe` 来自 registry，常见字段：`id`、`name`、`category`、`categoryLabel`、`summary`、`folder`、`readme`、`style`、`script`、`hint`、`size`、`bestFor`、`tags`、`needsJs`、`dependencies`、`snippet`、`preview`、`html`、`params`、`extras`、`visual`、`a11y`、`reducedMotion`、`source`，以及 SDK 额外附加的 `readmeText`。
- `dependencies.css` / `dependencies.js` 的顺序就是页面里应引入的顺序；`motion/tokens.css` 会自动 `@import` 同目录的 `spring-tokens.css`。

### preview 与 readVisualImage

```js
const preview = motion.preview({ id: 'pendulum-switch' });
// { ok: true, id, name, categoryLabel, summary, visual }
preview.visual.poster;      // '动效/奇想/pendulum-switch/preview/poster.png'（相对库根）
preview.visual.storyboard;  // '动效/奇想/pendulum-switch/preview/storyboard.png'（可能为 null）
preview.visual.posterFrame; // 封面取自第几帧（数字）
preview.visual.frames;      // [{ label, caption }, …]

const png = motion.readVisualImage(preview.visual.poster); // Buffer，PNG 字节
const storyboardPng = motion.readVisualImage(preview.visual.storyboard);
```

- `visual` 里的路径都是**相对库根**的 POSIX 风格路径（`/` 分隔）。要得到绝对路径请自行 `path.resolve(motion.root, rel)`（CLI 的 `preview` 已经帮你计算）。
- `readVisualImage(rel)` 只接受 registry 中某个配方的 `visual.poster` 或 `visual.storyboard`：路径需匹配 `动效/<…>/preview/(poster|storyboard).png` 且已登记，否则抛错。这避免了任意文件读取。
- 配方没有 `visual.poster` 时 `preview()` 抛 `MotionLibraryError`（HTTP 映射为 409；见 [HTTP API](#http-api)）。

### add

```js
const result = await motion.add({
  category: '加载',
  id: 'my-effect',
  name: '我的新加载动效',
  summary: '一句说明它是什么、适合什么时候用。',
  demoHtml: '<div class="ml-my-loader" role="status">加载中</div>',
  css: '.ml-my-loader { /* … */ }',
  js: '',
});
console.log(result.ok, result.id, result.preview.generated);
```

`add` 的字段、写入流程、回滚与返回值见 [add：字段、自动预览与回滚](#add字段自动预览与回滚)。同一个 service 实例内的 `add` 调用会排队串行，避免互相覆盖；不同进程 / 不同 service 实例之间不共享队列。

## HTTP API

### 启动

```bash
node tools/serve.mjs [port] [--no-watch] [--api-write]
```

| 参数 | 说明 |
| --- | --- |
| `port` | 端口；默认 `8765`，也可用环境变量 `ML_PORT`。 |
| `--no-watch` | 关闭对 `动效/` 等源目录的监听 / 自动重建（只提供现有的静态预览与 API 读取）。 |
| `--api-write` | 启用写端点 `POST /api/motions`。**默认关闭**。 |

- 服务**只监听 `127.0.0.1`**（本机回环），不监听局域网 / 公网地址。
- 默认地址：<http://127.0.0.1:8765>，API 根：<http://127.0.0.1:8765/api>。
- 同一个端口同时提供原有的画廊 / 静态预览；`/api` 与 `/api/*` 进入 API 路由，其余路径保持原有行为。
- 如果 `api/motion-library.mjs`（公共 API 模块）缺失或损坏，`serve.mjs` 会打印中文错误并以非 0 退出码退出，不会只启动一个没有 API 的半残服务。

### 通用约定

- **JSON**：除 PNG 图片与 `OPTIONS` 外，所有响应都是 `Content-Type: application/json; charset=utf-8`。
- **CORS**：所有 `/api` / `/api/*` 响应（包括错误、图片、204）都带 `Access-Control-Allow-Origin: *` 与 `Cache-Control: no-store`。
- **OPTIONS**：对任意 `/api` 或 `/api/*` 路径的 `OPTIONS` 预检统一返回 **204**（无响应体，即使路径未知或写模式关闭），并带：
  - `Access-Control-Allow-Origin: *`
  - `Access-Control-Allow-Methods: GET, POST, OPTIONS`
  - `Access-Control-Allow-Headers: Content-Type`
  - `Access-Control-Max-Age: 600`
- **405**：已知路径收到不支持的方法时返回 `{ "ok": false, "error": "..." }`，并带 `Allow` 头（如 `Allow: GET, OPTIONS`）。
- **未知 `/api` 路径**：返回 404 JSON（`{ "ok": false, "error": "Unknown API endpoint" }`）。
- **id 规则**：GET 路径里的 id 只接受由小写英文、数字与连字符组成的字符串；不符合的 id 返回 404（错误信息会说明 id 规则），不会进入任何文件路径。POST 请求体里的 id 规则相同，但校验失败返回 400。
- **错误 JSON**：`{ "ok": false, "error": "<可读的中文错误信息>" }`。

### 端点总表

| 方法 | 路径 | 说明 | 成功状态 / 响应 |
| --- | --- | --- | --- |
| GET | `/api` | API 自描述与端点目录 | 200 JSON，见下 |
| GET | `/api/motions?query=&category=&limit=` | 搜索；`q` 是 `query` 的别名 | 200；与 `service.search` 相同：`{ ok, total, returned, items }` |
| GET | `/api/motions/{id}` | 完整配方（不含 `libraryRoot`） | 200；`{ ok: true, recipe }` |
| GET | `/api/motions/{id}/preview` | 真实预览元数据 + 图片 URL | 200；`{ ok, id, name, categoryLabel, summary, visual, posterUrl, storyboardUrl }` |
| GET | `/api/motions/{id}/poster.png` | 封面 PNG 字节 | 200 `image/png` |
| GET | `/api/motions/{id}/storyboard.png` | 关键帧分镜 PNG 字节 | 200 `image/png` |
| POST | `/api/motions` | 导入新配方（**需 `--api-write`**） | 201；`motion.add` 的结果对象 |
| OPTIONS | `/api` 与任意 `/api/*` | CORS 预检 | 204（无响应体，带 CORS 头） |

所有 GET 端点同时支持 `OPTIONS` 预检。`/api/motions` 还支持 `POST`；其他已知路径的非 GET 方法返回 405（响应带 `Allow`）；未知路径返回 404（`OPTIONS` 除外，统一返回 204）。

### GET /api：服务发现

```bash
curl http://127.0.0.1:8765/api
```

```json
{
  "ok": true,
  "name": "Motion Library API",
  "apiVersion": "1.0.0",
  "libraryVersion": "1.2.1",
  "description": "一套给 AI 直接复用的 Web 动效库：…",
  "counts": {
    "recipes": 35,
    "categories": 8,
    "jsRecipes": 27,
    "cssOnlyRecipes": 8,
    "springs": 12,
    "easings": 10,
    "durations": 16
  },
  "docs": "docs/api.md",
  "endpoints": {
    "search": "/api/motions?query={q}&category={category}&limit={1-30}",
    "get": "/api/motions/{id}",
    "preview": "/api/motions/{id}/preview",
    "poster": "/api/motions/{id}/poster.png",
    "storyboard": "/api/motions/{id}/storyboard.png",
    "add": "POST /api/motions"
  },
  "writeEnabled": false
}
```

- 示例中的计数是当前库（v1.2.1）的值，会随内容变化：`counts` 与 `description` 直接取自 `registry.json`；`libraryVersion` 是 `registry.version`（当前 `1.2.1`）；`writeEnabled` 反映本次启动是否带 `--api-write`。
- `docs` 指向仓库里的 `docs/api.md`（本文件）；`endpoints` 的值是路径模板，客户端可据此发现入口；`{q}` 表示关键词，`{category}` 表示分类，`{1-30}` 表示 `limit` 的取值范围。
- 该响应不包含服务器绝对路径。`apiVersion` 是客户端做兼容判断的字段。

### GET /api/motions：搜索

查询参数：

| 参数 | 说明 |
| --- | --- |
| `query` | 关键词；空白分隔多个词，所有词都要命中。 |
| `q` | `query` 的别名（两者都传时 `query` 优先）。 |
| `category` | 分类 id / 中文名 / 英文名（如 `playground` / `奇想` / `Playground`）。 |
| `limit` | 返回条数，服务端截断到 `1–30`；缺省 `10`；非数字视为未传（用默认值）。 |

```bash
# 中文参数请 URL 编码；curl 的 --data-urlencode 会自动处理
curl --get http://127.0.0.1:8765/api/motions \
  --data-urlencode "query=摆锤" \
  --data-urlencode "category=奇想" \
  --data-urlencode "limit=5"
```

```json
{
  "ok": true,
  "total": 1,
  "returned": 1,
  "items": [
    {
      "id": "pendulum-switch",
      "name": "摆锤切屏",
      "category": "playground",
      "categoryLabel": "奇想",
      "en": "Playground",
      "summary": "一条大摆锤的长线从画面外摆进来，整条线就是画面的分界：…",
      "tags": ["奇想", "playground", "摆锤", "pendulum", "切屏", "切换", "transitions", "斜线"],
      "bestFor": ["两个界面的主题切换、模式切换（白天 / 夜间）", "…"],
      "size": "md",
      "needsJs": true,
      "hasVisual": true
    }
  ]
}
```

（示例中 `summary` 与 `bestFor` 有截断；实际返回完整字符串，`tags` 最多 8 项、`bestFor` 最多 3 项。）响应结构与 `service.search` 完全一致。

### GET /api/motions/{id}：完整配方

```bash
curl http://127.0.0.1:8765/api/motions/pendulum-switch
curl http://127.0.0.1:8765/api/motions/does-not-exist
```

```json
{
  "ok": true,
  "recipe": {
    "id": "pendulum-switch",
    "name": "摆锤切屏",
    "category": "playground",
    "categoryLabel": "奇想",
    "summary": "一条大摆锤的长线从画面外摆进来，…",
    "html": "<div class=\"ml-pswing\" data-ml-pswing data-current=\"a\">…</div>",
    "dependencies": {
      "css": ["motion/tokens.css", "motion/motion.css", "动效/奇想/pendulum-switch/style.css"],
      "js": ["motion/motion.js", "动效/奇想/pendulum-switch/script.js"],
      "note": "motion/tokens.css 会自动 @import 同目录的 spring-tokens.css。"
    },
    "params": [
      { "name": "--ml-pswing-height", "default": "330px", "desc": "预览舞台高度；摆动几何按实际宽高自动计算。" }
    ],
    "visual": {
      "poster": "动效/奇想/pendulum-switch/preview/poster.png",
      "storyboard": "动效/奇想/pendulum-switch/preview/storyboard.png",
      "posterFrame": 3,
      "frames": [{ "label": "初始 · 学务总览", "caption": "…" }]
    },
    "readmeText": "# 摆锤切屏\n\n…"
  }
}
```

- 与 SDK 的 `motion.get()` 相比，HTTP 响应**只返回 `{ ok, recipe }`，不包含 `libraryRoot`**（不暴露服务器绝对路径）。
- `recipe` 内容与 `motion.get()` 的 `recipe` 相同：包含 `html`、`dependencies`、`params`、`visual`、`readmeText` 等全部字段；`readmeText` 超过 16000 字符时会被截断并附说明。
- 示例中的 `html`、`summary`、`frames`、`readmeText` 有省略。
- **错误**：未知 id 或不符合 id 规则的 id → `404 { "ok": false, "error": "…" }`。

### GET /api/motions/{id}/preview：预览元数据

```bash
curl http://127.0.0.1:8765/api/motions/pendulum-switch/preview
```

```json
{
  "ok": true,
  "id": "pendulum-switch",
  "name": "摆锤切屏",
  "categoryLabel": "奇想",
  "summary": "一条大摆锤的长线从画面外摆进来，…",
  "visual": {
    "poster": "动效/奇想/pendulum-switch/preview/poster.png",
    "storyboard": "动效/奇想/pendulum-switch/preview/storyboard.png",
    "posterFrame": 3,
    "frames": [
      { "label": "初始 · 学务总览", "caption": "摆锤整条线停在画面外，当前只显示暖色界面 A。" },
      { "label": "摆入中 · 右→左", "caption": "点击：一条长线从右上方顶边进入，圆锤挂在靠下处；…" }
    ]
  },
  "posterUrl": "/api/motions/pendulum-switch/poster.png",
  "storyboardUrl": "/api/motions/pendulum-switch/storyboard.png"
}
```

- `posterUrl` / `storyboardUrl` 是站内绝对路径（以 `/api/...` 开头），可直接拼到服务地址后下载；没有分镜时 `storyboardUrl` 为 `null`。
- **状态码（当前实现）**：
  - 未知 id / 非法 id：`404`。
  - 配方存在但没有 `visual.poster`（尚未生成真实预览）：**`409`**，`{ "ok": false, "error": "动效「…」… 还没有真实预览图。…" }`。
- 当前库的 35 个配方都有真实预览，所以正常请求都会返回 200。

### GET poster.png / storyboard.png：图片字节

```bash
curl -o poster.png http://127.0.0.1:8765/api/motions/pendulum-switch/poster.png
curl -o storyboard.png http://127.0.0.1:8765/api/motions/pendulum-switch/storyboard.png
```

- 成功：`200`，`Content-Type: image/png`，响应体就是 registry 登记的原始 PNG 字节（封面是各配方自己的截图尺寸；分镜约 1320px 宽）。同时带 CORS 与 `Cache-Control: no-store`。
- **错误**：
  - 未知 / 非法 id → `404`。
  - 配方没有该图片（无 `visual.poster` / `visual.storyboard`，或文件为空 / 不存在）→ `404`。
  - 图片路径未登记、越界或读取失败 → `404`（经 `readVisualImage` 校验，不会读取任意文件）。
- 图片只在 registry 已登记时才可读取；不支持通过 query 指定任意路径。

### POST /api/motions：导入新配方

**默认关闭**。只有服务启动时带 `--api-write` 才可用；否则返回 `403`：

```json
{ "ok": false, "error": "写接口默认关闭。请用 node tools/serve.mjs 8765 --api-write 启动本地服务后再调用 POST /api/motions。" }
```

请求要求：

- `Content-Type` 必须包含 `application/json`（否则 `415`）。
- 请求体必须是合法 JSON **对象**（数组 / 标量 / 非法 JSON → `400`）。
- 请求体最大 **2 MiB**（超过 → `413`）。
- JSON 字段与 `motion.add` / DSH 的 `motion_add` 相同（必填 `category`、`id`、`name`、`summary`、`demoHtml`；可选字段见 [add 字段表](#add字段自动预览与回滚)）。
- 检查顺序：先检查 `--api-write`（403），再检查 `Content-Type`（415），再读请求体（413），再解析 JSON（400），最后交给 `motion.add` 做字段校验与导入（校验 / 导入错误通常 400；无法归类的内部错误 500）。

```bash
# 需先用 node tools/serve.mjs 8765 --api-write 启动
curl -X POST http://127.0.0.1:8765/api/motions \
  -H "Content-Type: application/json" \
  --data-binary @payload.json
```

成功返回 **201**，响应体就是 `motion.add` 的结果（示例只列关键字段；完整字段见 [add 返回值](#返回值)）：

```json
{
  "ok": true,
  "id": "my-effect",
  "name": "我的新加载动效",
  "category": "加载",
  "folder": "动效/加载/my-effect",
  "createdCategory": false,
  "preview": {
    "generated": true,
    "poster": "动效/加载/my-effect/preview/poster.png",
    "storyboard": "动效/加载/my-effect/preview/storyboard.png",
    "frames": 4
  }
}
```

- 自动预览失败时仍是 **201** 且 `ok: true`，但 `preview.generated` 为 `false` 并带 `preview.error`；配方本身已成功导入。
- 核心导入失败会回滚并返回 `400`（校验 / 构建 / 校验失败等）或 `500`（内部错误），响应体为 `{ "ok": false, "error": "…" }`。

**Windows PowerShell**（`Invoke-RestMethod`，可选；Windows PowerShell 5.1 读取 UTF-8 JSON 时建议显式按 UTF-8 取字节，避免中文被按系统代码页重新编码）：

```powershell
$base = 'http://127.0.0.1:8765'

# GET（中文查询用 EscapeDataString 编码）
Invoke-RestMethod "$base/api/motions?query=$([uri]::EscapeDataString('摆锤'))&limit=5"

# 下载封面
Invoke-WebRequest "$base/api/motions/pendulum-switch/poster.png" -OutFile poster.png

# POST（需 --api-write 启动）
$bytes = [System.Text.Encoding]::UTF8.GetBytes((Get-Content .\payload.json -Raw -Encoding UTF8))
Invoke-RestMethod -Method Post -Uri "$base/api/motions" -ContentType 'application/json' -Body $bytes
```

> 说明：在 Windows PowerShell 5.1 里 `curl` 是 `Invoke-WebRequest` 的别名；上面的 `curl` 示例面向真实 curl（Windows 10+ 自带 `curl.exe`，也可在 PowerShell 7 / Git Bash 中使用）。

**Node `fetch`**（Node 22+ 自带）：

```js
const base = 'http://127.0.0.1:8765';

// 搜索
const res = await fetch(`${base}/api/motions?query=${encodeURIComponent('摆锤')}&limit=5`);
if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
const { items, total } = await res.json();
console.log(total, items.map((item) => item.id));

// 读取预览与 PNG
const previewRes = await fetch(`${base}/api/motions/pendulum-switch/preview`);
const preview = await previewRes.json();
const pngRes = await fetch(`${base}${preview.posterUrl}`);
const png = Buffer.from(await pngRes.arrayBuffer());   // 与 SDK readVisualImage 相同字节

// 写入（服务需以 --api-write 启动）
const addRes = await fetch(`${base}/api/motions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    category: '加载',
    id: 'my-effect',
    name: '我的新加载动效',
    summary: '一句说明它是什么、适合什么时候用。',
    demoHtml: '<div class="ml-my-loader" role="status">加载中</div>',
  }),
});
const added = await addRes.json();
if (addRes.status !== 201 || !added.ok) throw new Error(`${addRes.status} ${added.error}`);
console.log(added.id, added.preview);
```

> 写操作会真实写入并重建、自动抓预览，可能较慢（自动预览捕获超时 180 秒）；请给 `fetch` 留足够时间，不要在浏览器里用同步阻塞 API。

### 错误格式与状态码

所有 JSON 错误都是同一种信封：

```json
{ "ok": false, "error": "没有找到 id 为「does-not-exist」的动效。…" }
```

| HTTP 状态 | 触发场景（当前实现） |
| --- | --- |
| `400` | `POST` 请求体不是合法 JSON / 不是 JSON 对象；`/api` 路径 URL 编码无效；`add` 的字段校验或导入失败（缺少必填字段、id 非法、id 已存在、分类名非法、`size` 非法、奇想分类缺少 css/js、大小超限等）；构建 / 静态检查失败导致的导入回滚也以 400 返回。 |
| `403` | 未以 `--api-write` 启动服务时调用 `POST /api/motions`。 |
| `404` | 未知 / 非法 id；不存在的 `poster.png` / `storyboard.png`；未知 `/api` 路径；未登记的预览图路径；配方没有对应图片。 |
| `405` | 已知路径使用了不支持的方法（例如 `POST /api/motions/pendulum-switch` 或 `DELETE /api`）；响应带 `Allow` 头。 |
| `409` | 配方存在但 `GET /api/motions/{id}/preview` 尚无真实预览图（例如新配方自动预览失败）。 |
| `413` | `POST` 请求体超过 2 MiB。 |
| `415` | `POST` 的 `Content-Type` 不是 `application/json`。 |
| `500` | 未预期的内部错误（例如核心 / 磁盘异常）。 |
| `204` | 仅 `OPTIONS` 预检成功（无响应体）。 |

- `405` 的 `Allow` 头示例：对 `/api/motions/pendulum-switch` 发 `POST` 时返回 `Allow: GET, OPTIONS`。
- 读取类端点（`GET` / `OPTIONS`）无论是否带 `--api-write` 都可用；写端点关闭时 `POST /api/motions` 返回 403，`OPTIONS` 预检仍返回 204，`GET` 端点不受影响。
- 错误信息是给人看的中文文本，**不要**用 error 文本做程序判断；请使用 HTTP 状态码与 `ok` 字段（SDK 中用抛出的异常）。

## CLI

`tools/motion.mjs` 是零依赖的命令行入口（Node 22+），基于 `api/motion-library.mjs`，用当前工作目录无关的模块位置找到仓库根。**不需要全局安装**，从仓库根（或任意目录指定脚本路径）调用：

```bash
node tools/motion.mjs <command> [args] [--json]
# 或者
npm run motion -- <command> [args]
```

### 命令表

| 命令 | 说明 | 人类输出 | `--json` 输出（stdout 只有一个 JSON 值） |
| --- | --- | --- | --- |
| `info` | 查看库名称、英文名、版本、更新日期、配方 / 分类数量、分类列表、API 版本与库根目录。 | 多行文本：`name（englishName） vX.Y.Z`、更新日期、配方数、分类数、需要 JS / 纯 CSS 数量、API 版本、库根目录、分类列表（label（id）：N 个）。 | `{ apiVersion, name, englishName, version, updated, counts, categories: [{ id, label, count }], root }` |
| `search [terms...]` | 按关键词搜索；位置参数以空格拼成 `query`（如 `search 摆锤 切屏` → `摆锤 切屏`）。不带 terms 时列出（受 limit 限制的）全部配方。`--category=<分类>` 按分类过滤；`--limit=<N>` 限制条数（**必须是 1–30 的整数**）。 | 头部「搜索「…」/ 全部动效；分类：…：共 N 条，显示 M 条」，每条列 id、名称、分类、是否有真实预览图、摘要、标签；无结果时提示换关键词。 | 与 `service.search` 相同：`{ ok, total, returned, items }`（字段见上）。 |
| `get <id>` | 查看一个配方的完整资料。 | 名称、分类、摘要、尺寸、是否需要 JS、提示、适用场景、标签；CSS / JS 依赖（按顺序）、参数、无障碍、减弱动效、来源；README 文本；HTML 片段（代码块）。 | 与 SDK `get()` 相同：`{ ok, libraryRoot, recipe }`。 |
| `preview <id>` | 查看真实预览：封面 / 分镜的**绝对路径**与每帧说明。 | 名称、分类、摘要、关键帧列表（编号、`[label] caption`）、封面图绝对路径、分镜图绝对路径。 | `{ ok, id, name, categoryLabel, summary, visual, posterPath, storyboardPath }`；`posterPath` / `storyboardPath` 是绝对路径（没有分镜时 `storyboardPath` 为 `null`）。配方没有真实预览时命令报错并以退出码 1 结束（stdout 不输出 JSON）。 |
| `add <payload.json \| ->` | 从 UTF-8 JSON 文件或标准输入（`-`）读取导入载荷，字段与 `motion.add` 相同。会真实写入并重建、自动抓 UI 预览，**可能较慢**。 | 结果 message、id、名称、分类（是否新建）、目录绝对路径、写入文件、UI 预览是否生成、配方 / 分类总数、检查通过项数。 | `motion.add` 的完整结果对象（见下节）。 |
| `help` / `--help` / `-h` | 显示帮助。 | 帮助文本（用法、命令、选项、示例、字段、退出码）。 | 仍为帮助文本（帮助不走 JSON）；无参数调用同样打印帮助并以 0 退出。 |

### 选项与行为

- 选项必须写在命令之后（例如 `node tools/motion.mjs search 摆锤 --category=奇想 --limit=5 --json`）。
- `--json`：stdout 只输出一个合法 JSON（2 空格缩进）；**失败时 stdout 为空，错误写到 stderr**，退出码非 0。
- `--category=<分类>` / `--limit=<N>` 只用于 `search`；其他命令带上会报错。
- 退出码：`0` 成功（包括 `--help` / 无参数时的帮助）；`1` 用法错误、输入无效或操作失败（错误信息写 stderr）。搜索无结果仍是成功（退出码 0）。
- 配方没有登记真实预览时，`preview <id>`（不论是否带 `--json`）会报错并以退出码 1 结束；`--json` 成功输出中 `posterPath` 必有值，`storyboardPath` 在无分镜时为 `null`。
- `add` 的载荷：用 `-` 表示从标准输入读取；自动去掉 UTF-8 BOM；必须是 JSON 对象。标准输入 / 文件读取失败、JSON 解析失败都是退出码 1。
- CLI 通过 SDK 的默认 root 解析库（`MOTION_LIBRARY_ROOT` 环境变量生效）；`info` 会打印当前库根目录。

### 示例

```bash
# 信息
node tools/motion.mjs info
node tools/motion.mjs info --json

# 搜索（分类可用 loading / 加载 / Loading）
node tools/motion.mjs search 摆锤
node tools/motion.mjs search 按钮 --category=buttons --limit=5 --json

# 获取与预览
node tools/motion.mjs get button-ripple
node tools/motion.mjs get button-ripple --json
node tools/motion.mjs preview pendulum-switch
node tools/motion.mjs preview pendulum-switch --json

# 导入（bash / zsh）
node tools/motion.mjs add ./payload.json
node tools/motion.mjs add ./payload.json --json
node tools/motion.mjs add - < payload.json

# 导入（Windows PowerShell）
Get-Content .\payload.json -Raw -Encoding UTF8 | node tools/motion.mjs add -
```

`payload.json` 示例：

```json
{
  "category": "加载",
  "id": "my-effect",
  "name": "我的新加载动效",
  "summary": "一句说明它是什么、适合什么时候用。",
  "demoHtml": "<div class=\"ml-my-loader\" role=\"status\">加载中</div>",
  "css": ".ml-my-loader { /* … */ }",
  "js": "",
  "tags": ["加载", "示例"],
  "bestFor": ["示例场景"],
  "hint": "悬停 / 点击体验",
  "a11y": "使用 role=\"status\"，装饰性动画对读屏隐藏。",
  "reducedMotion": "在 prefers-reduced-motion: reduce 下直接显示最终状态。",
  "source": "原创示例"
}
```

`preview --json` 的 `visual` 路径是相对库根的，另外附带的 `posterPath` / `storyboardPath` 是解析到库根后的绝对路径（`storyboardPath` 可为 `null`）——脚本里要直接打开图片时使用后者。

## add：字段、自动预览与回滚

`add` 是 SDK（`await motion.add(payload)`）、CLI（`add <payload.json | ->`）与 HTTP（`POST /api/motions`）共用的同一个实现：`plugin/lib/library.js` 的 `addUnsafe()`。三者字段完全相同（HTTP / CLI 仅负责读取输入再传给 core）。

### 请求字段表

| 字段 | 必填 | 类型 | 约束与说明 |
| --- | --- | --- | --- |
| `category` | 是 | string | 1–24 字符。优先匹配已有分类的 id / 中文显示名 / 英文名（不区分大小写）；不存在时按新分类名创建（不能以点或下划线开头、不能含路径分隔符；只能中英文、数字、空格、下划线、连字符）。`奇想` 分类要求同时提供 `css` 与 `js`。 |
| `id` | 是 | string | 最长 48 字符；只能是小写英文、数字与连字符的 slug（`^[a-z0-9]+(?:-[a-z0-9]+)*$`）；全库唯一，已存在则报错（不会覆盖）。 |
| `name` | 是 | string | 最长 80 字符。 |
| `summary` | 是 | string | 最长 400 字符，不能为空。**给其他 AI 看的基本文本解释**：一句话说明它是什么、适合什么时候用；会显示在搜索结果里并参与关键词匹配。 |
| `demoHtml` | 是 | string | 最长 300000 字符；可直接粘贴的 HTML 片段。 |
| `css` | 否 | string | 最长 200000 字符；写入 `style.css`。 |
| `js` | 否 | string | 最长 200000 字符；写入 `script.js`，并自动令 `needsJs: true`。 |
| `readme` | 否 | string | 最长 120000 字符；不传则自动生成基础 README。 |
| `tags` | 否（强烈建议） | string[] | 最多 24 项；中英文关键词，供其他 AI 用 `search` 检索（如 加载、loading、spinner、按钮）；空项会被过滤。 |
| `bestFor` | 否（强烈建议） | string[] | 最多 24 项；适用场景列表，`search` 会匹配。 |
| `extras` | 否 | string[] | 最多 24 项；额外实现说明。 |
| `params` | 否 | object[] | 最多 24 项，每项 `{ name, default, desc }`；`name` ≤120、`default` ≤200、`desc` ≤300 字符；没有 `name` 的项会被丢弃。 |
| `hint` | 否 | string | 最长 120 字符；卡片上的交互提示。 |
| `a11y` | 否 | string | 最长 1000 字符；缺省时写入库的默认无障碍说明。 |
| `reducedMotion` | 否 | string | 最长 1000 字符；写入 `motion.json` 的 `reduced` 字段；缺省时写入库的默认减弱动效说明。 |
| `source` | 否 | string | 最长 400 字符；缺省时由核心写入默认来源说明（当前为「由 AI 通过 DeepSeek Harness 动效库插件导入。」；公开 API 调用建议显式传入）。 |
| `size` | 否 | `"sm" \| "md" \| "lg"` | 卡片宽度，默认 `"md"`。 |
| `order` | 否 | number | 同分类内的排序权重；省略则不写。 |
| `needsJs` | 否 | boolean | 提供 `js` 时自动为 `true`；也可显式传 `true`。 |

> 约束数字来自当前核心（`plugin/lib/library.js`）。HTTP 另有请求体 2 MiB 上限；`params` 中不符合对象形状的项会报错。

> **给其他 AI 的文本元数据**：`summary` 是硬性必填，不能为空；只填 `summary` 也能被搜到（名称、摘要、分类都参与匹配）。但要让其他 AI 用「加载 / spinner / 按钮 / 弹窗」这类词准确找到它，**请同时提供中英文 `tags` 与 `bestFor`**。当前核心把 `tags` / `bestFor` 作为可选字段以保持向后兼容，插件工具 `motion_add` 的字段说明与系统提示词已明确要求 AI 填写；公开 API 文档（本文件）、OpenAPI 与仓库根 `AGENTS.md` 也有同样的指引。

### 写入与自动预览流程

`add` 在一个串行队列里执行，步骤：

1. **校验**字段、id 唯一性、分类合法性；如果分类不存在，记录 `createdCategory: true`。
2. **快照**生成物（`registry.json`、`index.html`、`material.html`、`AI-INDEX.md` 与 `snippets/*.html`），用于失败时回滚。
3. **写内容源**：创建 `动效/<分类>/<id>/`，写入 `motion.json`、`demo.html`、`README.md`（及可选的 `style.css`、`script.js`）。请求里的 `reducedMotion` 在 `motion.json` 中存为 `reduced`。
4. 运行 `node tools/build.mjs` → 重建 registry / 画廊 / AI-INDEX / snippets。
5. 运行 `node tools/check.mjs`，短暂等待并最多尝试 4 次（首次约 700ms、之后约 600ms，避免与正在运行的预览服务器 `fs.watch` 触发的自动重建重叠）。持续失败则回滚。
6. 确认 `registry.json` 里已出现新配方（否则回滚）。
7. **自动抓真实 UI 预览**：运行 `node tools/capture-previews.mjs --only=<id> --auto`（超时 180 秒；隔离浏览器页面按真实 DOM 自动找控件操作 / 抓帧；阻断外部 HTTP(S) 请求），然后再次 `build.mjs`，并再次 `check.mjs`（短暂等待、最多尝试 3 次）。
8. 如果新配方的 `registry.visual.poster` 存在，则返回 `preview.generated: true` 及 preview 信息；否则走预览失败处理。

**预览失败不等于导入失败**：若 Playwright / Chromium 不可用、捕获失败、预览后重建 / 校验失败或 `visual` 仍为空：

- 删除该配方目录下的 `preview/` 半成品；
- 尝试再跑一次 `build.mjs` 让索引保持一致；
- 配方本身保留（它已经通过校验），返回 `ok: true`，`preview: { generated: false, error: "<原因>" }`；
- CLI 仍以 0 退出，并在人类输出里提示「UI 预览：未生成（原因）」；HTTP 仍是 201。

**核心导入失败会回滚**（校验失败、写文件失败、构建失败、校验失败、新配方没有进入 registry 等）：

- 删除 `动效/<分类>/<id>/`；
- 如果本次新建了分类且分类目录已空，则删除该分类目录；
- 用之前的快照恢复生成物（恢复失败时尽力而为）；
- 抛出错误：SDK 的 Promise reject；CLI 打印错误到 stderr 并以 1 退出；HTTP 返回 400（可识别的校验 / 导入错误）或 500（内部错误）。

> 自动预览是一个通用启发式：它优先找标签页、按钮、开关、输入框、滑块等可见控件并做通用交互，否则按时间抓 4 帧。想要更准确的分镜，可在 `tools/capture-previews.mjs` 的 `scenarios` 里补人工场景后用 `node tools/capture-previews.mjs --only=<id>` 重新抓取。

### 返回值

成功结果示例（仅列关键字段；数字会随库状态变化）：

```json
{
  "ok": true,
  "id": "my-effect",
  "name": "我的新加载动效",
  "category": "加载",
  "folder": "动效/加载/my-effect",
  "files": [
    "motion.json",
    "demo.html",
    "README.md",
    "style.css",
    "preview/poster.png",
    "preview/storyboard.png",
    "preview/manifest.json"
  ],
  "createdCategory": false,
  "recipeCount": 36,
  "categoryCount": 8,
  "checkTotal": 1000,
  "preview": {
    "generated": true,
    "poster": "动效/加载/my-effect/preview/poster.png",
    "storyboard": "动效/加载/my-effect/preview/storyboard.png",
    "frames": 4,
    "checkTotal": 1000
  },
  "message": "已导入「我的新加载动效」（my-effect）到「加载」分类，并自动生成真实 UI 预览：封面 + 4 帧关键帧分镜；重新构建、校验通过。"
}
```

| 字段 | 说明 |
| --- | --- |
| `ok` | 成功导入恒为 `true`（即使预览失败）。 |
| `id` / `name` / `category` | 新配方的 id、名称、最终分类显示名（如 `加载`）。 |
| `folder` | 相对库根的配方目录（POSIX 分隔符），如 `动效/加载/my-effect`。 |
| `files` | 本次写入的文件列表（`motion.json`、`demo.html`、`README.md`，按需包含 `style.css` / `script.js`；预览成功时另含 `preview/poster.png`、`preview/storyboard.png`、`preview/manifest.json`）。 |
| `createdCategory` | 是否新建了分类。 |
| `recipeCount` / `categoryCount` | 导入后的配方数 / 分类数（来自最新 registry）。 |
| `checkTotal` | 最后一次通过校验的检查项数（预览成功时用预览后那次校验的计数）。**具体数字随库变化，不要写死在代码或文档里。** |
| `preview` | 预览成功：`{ generated: true, poster, storyboard, frames, checkTotal }`；预览失败：`{ generated: false, error }`。 |
| `message` | 给人类看的中文总结（预览失败时会说明「自动 UI 预览未能生成（不影响配方本身）」）。 |

> 示例中的 `recipeCount`、`checkTotal` 等数字只是示意；实际值以响应为准（每次在 `动效/` 里增删内容、改动检查项都会变化）。

## 版本兼容

- **API 合同版本**：`API_VERSION = '1.0.0'`。同一值出现在：
  - SDK 具名导出 `API_VERSION` 与 `createMotionLibrary()` 返回对象的 `apiVersion`；
  - `GET /api` 响应的 `apiVersion`；
  - CLI `info --json` 的 `apiVersion`；
  - OpenAPI 文档 `api/openapi.yaml` 的 `info.version`。
- **库版本**：当前 `1.2.1`（`library.json` / 根 `package.json` / `registry.json` 的 `version`），可通过 `GET /api` 的 `libraryVersion`、CLI `info` 的 `version`、SDK 的 `readRegistry().version` 获取。它随内容与功能发布变化。
- **DSH 插件版本**：当前 `0.3.1`（`plugin/package.json`），仍不声明 `engines.dsh` 上限、不声明 `@deepseek-ai/dsh*` peerDependencies；插件与公开 API 共用 `plugin/lib/library.js`，但两者的版本号独立。
- **独立演进**：API 合同版本与库版本解耦；`docs/api.md` 与 `api/openapi.yaml` 描述 API `1.0.0`。SDK / HTTP / CLI 的响应新增字段属于向后兼容扩展；客户端应容忍额外字段，并用 `apiVersion` 判断主版本。
- **同一核心**：DSH 插件工具（`motion_search` / `motion_preview` / `motion_get` / `motion_add`）与公开 API 调用同一个 `createLibraryService`；例如 SDK `get()` 返回的 `{ ok, libraryRoot, recipe }` 包含 `libraryRoot`，而 HTTP `GET /api/motions/{id}` 为了不暴露服务器绝对路径只返回 `{ ok, recipe }`。其余数据字段同源。
- **旧式运行布局兼容**：SDK 查找核心的顺序为 `<root>/plugin/lib/library.js` → `<root>/../动效库插件/lib/library.js` → `<root>/../plugin/lib/library.js`。公开文档默认使用仓库布局 `<root>/plugin/lib/library.js`。

## 安全说明

公开 API 的目标是**本机可信环境**，不是多用户网络服务：

- **仅本机绑定**：`tools/serve.mjs` 固定监听 `127.0.0.1`，不提供修改监听地址的参数；请勿用反向代理、端口转发或容器端口映射把它暴露到局域网 / 公网。
- **写默认关闭**：`POST /api/motions` 只有在启动时加 `--api-write` 才启用，默认只读（`GET` / `OPTIONS` 始终可用）；`GET /api` 的 `writeEnabled` 可供客户端 / UI 判断当前是否可写。
- **无鉴权 + CORS `*`**：API 没有 token / 登录 / CSRF 机制，且 `Access-Control-Allow-Origin: *` 允许任意网页跨域读取。**启用 `--api-write` 时，任何能访问本机回环地址的网页都可能尝试 POST 新配方**（现代浏览器的私有网络访问策略可能额外限制，但不应依赖它）。只在信任本机运行内容时开启写模式；写完即停服务，或不浏览不可信网页时再开启。
- **写入范围**：`add` 的校验由核心完成（id slug、分类名、字段长度、奇想分类必须带 css/js 等）；核心只把配方写到 `<root>/动效/<分类>/<id>/`，并运行仓库内的 `tools/build.mjs`、`tools/check.mjs`、`tools/capture-previews.mjs`。它不会删除 / 覆盖已有配方（id 冲突会报错）；回滚会删除自己新建的配方目录并恢复生成物快照。
- **只读图片**：`poster.png` / `storyboard.png` 与 `readVisualImage(rel)` 只读取 registry 已登记的 `visual.poster` / `visual.storyboard` 路径，拒绝其他路径；HTTP 还会校验 id 为小写字母数字连字符。
- **数据暴露**：`GET /api/motions/{id}` 会返回完整 HTML、README 文本、`params` / `dependencies` 与来源说明；不要往配方 README / 内容里放密钥。GET 端点与静态预览服务都在本地回环上，未做访问控制。
- **静态服务同端口**：`serve.mjs` 同时是动效库的静态文件服务（`index.html`、预览图、`motion/` 等）；它不是只暴露 `/api`，所以仍然只应在本机使用。
- **自动预览的外部请求隔离**：自动预览在隔离的浏览器页面中运行，捕获期间阻断外部 HTTP(S) 请求；配方依赖的外部 CDN / 图片不会在自动预览中被加载，也不会被缓存回库。但配方 HTML 若含外链，用户自己在浏览器打开画廊时仍可能请求这些外部资源——发布配方前请自行检查。
- **不要提交敏感信息**：`add` 的内容会落盘并进入构建物 / 快照；公开仓库场景请遵守 [CONTRIBUTING.md](../CONTRIBUTING.md) 与来源 / 许可要求。

## 已知限制

- **仅本地、单用户**：没有鉴权、TLS、限流或并发写锁。同一 service 实例内 `add` 串行；不同 SDK 实例 / 多个 CLI 进程 / 多个 HTTP 进程之间不共享队列，避免并发 `add`。
- **只增不改**：`add` 只能导入新配方（未提供 update / delete API，也没有编辑端点）；重复 id 会报错。删改请直接编辑 `动效/` 并运行 `node tools/build.mjs`。
- **HTTP 仅本机**：不可配置监听地址（固定 `127.0.0.1`）、写默认关闭；跨域读取默认开放（见安全说明）。
- **索引可能滞后**：search / get / preview 读取的是 `registry.json`。如果手动改了 `动效/` 等源文件但没有重建，API 返回的是旧索引；运行 `node tools/build.mjs`，或让 `serve.mjs` 保持监听（不要加 `--no-watch`）以在文件变化后自动重建。`--no-watch` 只关闭监听，不会阻止你手动构建。
- **搜索是关键词匹配**：拆词后 AND 匹配 + 简单评分，不做语义 / 向量 / 模糊纠错；`items` 里 `tags` 最多 8 项、`bestFor` 最多 3 项（完整内容用 `get`）。
- **预览只来自 registry**：配方没有登记的真实预览时，SDK `preview()` 抛错（HTTP 409），图片端点 404；当前 35 个配方全部有真实预览，但新导入配方如果自动预览失败就会处于该状态。
- **自动预览需要浏览器且较慢**：依赖 Playwright + Chromium（或 Windows 上可用的 Edge / `ML_EDGE`）；`--auto` 是通用启发式，复杂 Canvas / 指针手势可能只抓到初始帧；捕获超时为 180 秒。预览失败只警告、不撤销导入。
- **不是 npm 包**：根 `package.json` 是 `private: true`，没有 `bin` 字段，不发布到 npm，也不提供全局命令；请通过仓库路径 `node tools/motion.mjs` 或 `import './api/motion-library.mjs'` 使用。
- **不提供画廊之外的 Web UI**：公开 API 只提供 JSON 与 PNG；可视化画廊仍是仓库的 `index.html` / `material.html`（由 `serve.mjs` 提供静态访问）。
- **OpenAPI 是参考描述**：`api/openapi.yaml` 与本文档描述 API `1.0.0` 的契约；具体行为以带版本的 `API_VERSION` 与实现为准。当前 `GET /api/motions/{id}/preview` 对「无真实预览」返回 **409**（未知 id 仍为 404）；这属于当前实现的细节，已如实写入本文与 OpenAPI。
- **Windows**：路径与命令示例主要面向在仓库根运行的 Node；PowerShell 5.1 的中文编码 / `curl` 别名差异见 HTTP 示例备注。跨平台核心逻辑只使用 Node 内置模块，CI 在 Ubuntu + Node 22 上运行。

## 测试与 CI

根目录的 npm 脚本（Node 22+）：

```bash
npm run check          # 静态一致性 + 预览文件存在性 / PNG 签名等；含 library.json 与 package.json 版本一致性
npm run test:plugin    # DSH 插件核心 / 工具纯 Node 单测（fake attachments）
npm run test:api       # 公开 API 测试：node tests/api.mjs && node tests/http-api.mjs（纯 Node，不需要浏览器）
npm run test:smoke     # 浏览器冒烟测试（画廊、预览、交互）
npm test               # 依次运行 check → test:plugin → test:api → test:smoke
```

- `tests/api.mjs` 覆盖 Node SDK（`API_VERSION`、`createMotionLibrary` 的 root 解析、`search` / `get` / `preview` / `readVisualImage`、错误路径）与 CLI 的 `info` / `search` / `get` / `preview` / 帮助 / 无效输入与退出码（`add` 只测无效输入，不写入真实库）；`tests/http-api.mjs` 启动本地 `serve.mjs` 实例（`--no-watch`，分别验证默认只读与 `--api-write`），覆盖只读端点、错误码、CORS / OPTIONS 与写模式下的校验 / 拒绝（非法 POST 后库不变）。
- 这些 API 测试本身不需要浏览器；CI（`.github/workflows/ci.yml`）仍安装 Playwright Chromium，供 `test:smoke` 与预览捕获使用。CI 步骤顺序：`check` → `test:plugin` → `test:api` → `test:smoke`，运行环境 Ubuntu + Node 22。
- `npm run build` 从 `动效/` 重建 `registry.json` / `index.html` / `material.html` / `AI-INDEX.md` / `snippets/`；不要手改生成物。
- 本地预览与 CLI / HTTP 可以同时运行：`serve.mjs` 的监听会在源文件变化后自动重建，`add` 内部的重试机制用于吸收与其重叠的构建。

## 相关文件

- [api/motion-library.mjs](../api/motion-library.mjs)：Node SDK 入口（`createMotionLibrary`、`API_VERSION`、`defaultLibraryRoot`、`MotionLibraryError`）。
- [api/openapi.yaml](../api/openapi.yaml)：OpenAPI 3.0.3 描述（`info.version: 1.0.0`，`servers: http://127.0.0.1:8765`）。
- [tools/motion.mjs](../tools/motion.mjs)：零依赖 CLI。
- [tools/serve.mjs](../tools/serve.mjs)：本地画廊 + `/api` HTTP 服务（`--no-watch`、`--api-write`）。
- [plugin/lib/library.js](../plugin/lib/library.js)：SDK / CLI / HTTP / DSH 插件共用的核心服务。
- [tools/build.mjs](../tools/build.mjs)、[tools/check.mjs](../tools/check.mjs)、[tools/capture-previews.mjs](../tools/capture-previews.mjs)：`add` 调用的构建 / 校验 / 自动预览脚本。
- [README.md](../README.md)、[plugin/README.md](../plugin/README.md)：项目与 DSH 插件说明。
