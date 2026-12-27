# AGENTS.md · 给 AI 编码助手的动效库使用入口

本仓库是 **Motion Library（动效库）v1.2.1**：35 个原生 HTML/CSS/JS 动效配方，每个都有真实封面与关键帧分镜。**本库开放了可直接调用的公开 API**——Node SDK、CLI 与本地 HTTP API，都不依赖 DeepSeek Harness，也不需要 `npm install`（Node.js 22+）。

> 要给页面加动效时：**先搜库 → 看图 → 取完整配方 → 复制/适配**。不要只凭名字或摘要猜效果，也不要为了"用上动效库"而强行加动效。

## 最快路径：直接调用接口

### CLI（推荐）

```bash
node tools/motion.mjs search 加载              # 搜索；默认每页 10 条，可用 --limit=1..30
node tools/motion.mjs preview pendulum-switch  # 看真实封面与分镜（返回绝对路径，用看图工具打开）
node tools/motion.mjs get pendulum-switch      # 完整配方：HTML、依赖顺序、参数、无障碍、README
node tools/motion.mjs info --json              # 库/API 版本、数量、分类
```

- 给程序或 AI 读取时加 `--json`：成功时 stdout 只有合法 JSON，失败时错误在 stderr 且退出码非 0。
- `get --json` 返回 `recipe`：`html` 是完整可复制的 HTML 片段；`dependencies.css` / `dependencies.js` 是**按顺序**需要引入的依赖；`params`、`a11y`、`reducedMotion`、`readmeText` 同样在返回里。
- `preview --json` 在顶层提供 `posterPath`、`storyboardPath` 两个绝对路径（以及 `visual.frames` 每帧的标签与说明）。
- `add` 用 JSON 文件或 `-`（stdin）导入新配方，例如 `node tools/motion.mjs add recipe.json`。

### Node SDK

```js
import { createMotionLibrary } from './api/motion-library.mjs';

const motion = await createMotionLibrary();           // 默认本仓库根；也可 { root: '/abs/path/to/motion-library' }
const hits = motion.search({ query: '摆锤', limit: 5 });
const { recipe } = motion.get({ id: 'pendulum-switch' });  // recipe.html / dependencies / params / visual / readmeText
const preview = motion.preview({ id: 'pendulum-switch' });
const png = motion.readVisualImage(preview.visual.poster); // Buffer（PNG）
await motion.add({ category: '加载', id: 'my-loader', name: '我的加载', summary: '…', demoHtml: '…' });
```

- 根目录优先级：`createMotionLibrary({ root })` → 环境变量 `MOTION_LIBRARY_ROOT` → `api/` 的父目录。
- 一个进程内 `add` 串行；不要并发写库。核心服务与 DSH 插件工具是同一份 `plugin/lib/library.js`。

### HTTP API

```bash
node tools/serve.mjs 8765 --no-watch              # 默认只读 API；启动日志会打印 http://127.0.0.1:8765/api
curl "http://127.0.0.1:8765/api"
curl "http://127.0.0.1:8765/api/motions?query=%E6%91%86%E9%94%A4&limit=5"
curl "http://127.0.0.1:8765/api/motions/pendulum-switch"
curl "http://127.0.0.1:8765/api/motions/pendulum-switch/preview"
curl -o poster.png "http://127.0.0.1:8765/api/motions/pendulum-switch/poster.png"
# 写端点默认关闭；要导入新配方必须显式开启，且只在本机使用时才开启：
node tools/serve.mjs 8765 --no-watch --api-write
```

- 只读端点始终可用：`GET /api`、`GET /api/motions?query=&category=&limit=`、`GET /api/motions/{id}`、`GET /api/motions/{id}/preview`、`…/poster.png`、`…/storyboard.png`。
- `POST /api/motions`（`Content-Type: application/json`，请求体 ≤ 2 MiB）仅在 `--api-write` 时启用，成功返回 201 与导入结果；否则 403。未知 id 返回 404；配方存在但没有真实预览时 `/preview` 返回 409。
- 完整端点、响应字段、错误码与 `add` 字段见 [docs/api.md](docs/api.md)；机器可读合同见 [api/openapi.yaml](api/openapi.yaml)（API 合同 `1.0.0`）；也可直接看 `node tools/serve.mjs` 启动后的 `GET /api` 自描述。

## 取到配方后怎么用

1. 把 `recipe.html`（或对应 `snippets/<id>.html`）放进页面，元素 `id` 建议保持稳定，替换成你自己的文案/图标。
2. 按 `dependencies.css`、`dependencies.js` 的**原顺序**引入运行时；注意 `motion/tokens.css` 通过 `@import` 引入同目录的 `spring-tokens.css`。配方不依赖构建工具或第三方动画库。
3. 保留 `prefers-reduced-motion` 行为、无障碍属性（`aria-*`、原生控件、可见焦点）与事件委托逻辑；调色/调时长优先使用返回的 `params` / CSS 变量。
4. 如果目标是别的项目，把所需的 `motion/` 运行时文件和配方片段一起拷过去；本库的 `tools/` 不是运行时的依赖。

## 新增或导入动效

- 内容源只有一个：`动效/<分类>/<id>/`（`motion.json`、`demo.html`、`README.md`，可选 `style.css`、`script.js`、`preview/`）。**不要手改生成物**：`registry.json`、`index.html`、`material.html`、`AI-INDEX.md`、`snippets/` 由 `node tools/build.mjs` 生成。
- 用接口导入：DSH 中可用 `motion_add`；独立环境用 `node tools/motion.mjs add <payload.json>`、SDK `motion.add(payload)`，或 `POST /api/motions`（需 `--api-write`）。导入会写库 → 构建 → 校验 → 自动抓真实 UI 预览 → 再校验；失败回滚，预览失败只警告。
- `add` 必填字段：`category`、`id`、`name`、`summary`、`demoHtml`；常用可选字段：`css`、`js`、`readme`、`params`、`tags`、`bestFor`、`hint`、`a11y`、`reducedMotion`、`source`、`needsJs` 等（详见 [docs/api.md](docs/api.md)）。`id` 只能是小写英文、数字、连字符；`奇想` 分类必须同时带 CSS 与 JS。
- 为了其他 AI 能搜到：`summary` 必填，要写清「是什么 + 什么时候用」；同时填写中英文 `tags`（如 加载、loading、spinner）与 `bestFor`（适用场景）。`search` 的 `query` 会匹配 id、name、summary、分类、tags、bestFor（空格分词、全部命中，不是语义检索）；只看某个分类时再加 `category`。
- 只贡献原创代码、文案与虚构演示数据；不要写入密钥、个人路径或真实个人/学务信息。

## 边界与安全

- HTTP 服务固定绑定 `127.0.0.1`，无鉴权且 `Access-Control-Allow-Origin: *`；**写模式默认关闭**，开启后写完即停，绝不要把端口暴露到局域网/公网。
- 只读 API 不修改库；`add` 只新增（重复 id 报错），没有 update/delete 接口。
- 自动预览需要 Playwright + Chromium（Windows 也可用 Edge）；不安装浏览器时 `add` 仍会成功，但 `preview.generated` 为 `false`，此时 `/preview` 为 409。
- 手动改过 `动效/` 后运行 `node tools/build.mjs`；或让 `serve.mjs` 保持监听（不加 `--no-watch`）自动重建。`node tools/check.mjs` 做全库一致性校验。

## 更多文档

- [README.md](README.md)：项目总览、安装、测试与全部脚本。
- [docs/api.md](docs/api.md)：SDK / HTTP / CLI 完整参考、`add` 字段、错误码、安全与限制。
- [api/openapi.yaml](api/openapi.yaml)：OpenAPI 3.0.3 描述。
- [plugin/README.md](plugin/README.md)：可选的 DeepSeek Harness 插件（四个工具 `motion_search / motion_preview / motion_get / motion_add` 与侧边栏画廊）。
- 入口文件：[api/motion-library.mjs](api/motion-library.mjs)、[tools/motion.mjs](tools/motion.mjs)、[tools/serve.mjs](tools/serve.mjs)。
