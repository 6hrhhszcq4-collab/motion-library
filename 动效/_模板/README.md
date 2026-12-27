# 我的动效 / My Effect

> 这是一个模板（`_模板` 以 `_` 开头，不会被扫描进画廊）。复制整个文件夹到某个分类下并把文件夹名改成小写英文 slug，例如：

```text
动效/奇想/my-first-effect/
```

把这里的内容改成你的动效：

- `motion.json`：名字、说明、标签、参数、无障碍、减弱动效、来源。
- `demo.html`：卡片中实时渲染的 HTML；里面用你自己的 `data-ml-*` 属性与类前缀。
- `style.css`：可选；会被自动加入画廊 `<head>`。
- `script.js`：可选；有它时 `needsJs` 自动为 true，会被自动加入画廊页面底部。
- 这个 `README.md`：解释它是什么、怎么动、怎么用、有什么限制。

## 实现自己的动效时

- 记得处理 `prefers-reduced-motion: reduce`（静态结果 / 直接切换）。
- 视觉装饰 `aria-hidden`；真正的文字和按钮保持可读可点。
- 不要把临时文件、备份或大图留在动效文件夹里；要保留的素材放 `动效/<分类>/<id>/` 内并写进说明。
- 保存后，如果你用 `node tools/serve.mjs` / `tools/preview.ps1` 预览，页面会自动刷新并出现你的新卡片。
