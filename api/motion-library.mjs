// 动效库公开 Node SDK 入口：不依赖 DSH，与 DSH 插件共用 plugin/lib/library.js 的同一套 service。
// 支持 OSS 布局（<root>/plugin/lib/library.js）与运行时布局（<root>/../动效库插件/lib/library.js）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const API_VERSION = '1.0.0';

// 在 createMotionLibrary() 加载核心后指向核心导出的 MotionLibraryError；加载前为 null。
export let MotionLibraryError = null;

const CORE_RELATIVE_PATHS = [
  ['plugin', 'lib', 'library.js'],
  ['..', '动效库插件', 'lib', 'library.js'],
  ['..', 'plugin', 'lib', 'library.js'],
];

/** 默认库根目录：api/ 的父目录（本仓库根目录）。 */
export function defaultLibraryRoot() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
}

function resolveRoot(options) {
  const optRoot = options && typeof options === 'object' ? options.root : undefined;
  const configured = String(optRoot || process.env.MOTION_LIBRARY_ROOT || '').trim();
  return configured ? path.resolve(configured) : defaultLibraryRoot();
}

function findCoreFile(root) {
  const tried = [];
  for (const relative of CORE_RELATIVE_PATHS) {
    const candidate = path.resolve(root, ...relative);
    tried.push(candidate);
    try {
      if (fs.statSync(candidate).isFile()) return { file: candidate, tried };
    } catch {
      // 这个候选位置不存在，继续找下一个。
    }
  }
  return { file: null, tried };
}

/**
 * 创建独立的动效库服务实例。
 * @param {{ root?: string }} [options] root 优先于环境变量 MOTION_LIBRARY_ROOT，最后回退到默认库根目录。
 * @returns {Promise<{ apiVersion: string, root: string, readRegistry: Function, revision: Function,
 *   getData: Function, search: Function, get: Function, preview: Function, readVisualImage: Function, add: Function }>}
 */
export async function createMotionLibrary(options = {}) {
  const root = resolveRoot(options);
  const { file, tried } = findCoreFile(root);
  if (!file) {
    throw new Error(
      `找不到动效库核心服务（library.js）。当前 root：${root}\n`
      + `已查找：\n${tried.map((candidate) => `  - ${candidate}`).join('\n')}\n`
      + '请把 root 指向动效库根目录（含 registry.json 与 plugin/），或设置 options.root / 环境变量 MOTION_LIBRARY_ROOT。',
    );
  }

  let core;
  try {
    core = await import(pathToFileURL(file).href);
  } catch (error) {
    throw new Error(`加载动效库核心服务失败：${file}\n${error instanceof Error ? error.message : String(error)}`);
  }
  if (!core || typeof core.createLibraryService !== 'function') {
    throw new Error(`动效库核心服务格式不符：${file} 没有导出 createLibraryService 函数。`);
  }

  MotionLibraryError = typeof core.MotionLibraryError === 'function' ? core.MotionLibraryError : null;
  const service = core.createLibraryService({ root });
  return { apiVersion: API_VERSION, ...service };
}
