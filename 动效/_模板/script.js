/* 可选。文件夹里有 script.js 时，扫描器会自动把 needsJs 视为 true 并把本文件引入画廊。
 * 模板本身不需要 JS，这个文件可以删掉；下面是一段最小的交互骨架：
 *
 * (function () {
 *   'use strict';
 *   document.addEventListener('click', function (event) {
 *     var root = event.target instanceof Element ? event.target.closest('[data-ml-my-effect]') : null;
 *     if (!root) return;
 *     // 在这里操作 root 里的元素
 *   });
 * })();
 */
