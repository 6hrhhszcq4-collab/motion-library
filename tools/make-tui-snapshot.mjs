// 生成 tui-dissolve 使用的原创 80×24 终端示例快照，并写回该配方的 demo.html。
// 全部文字、姓名、课程与数字均为本项目虚构的 DEMO 数据，不来自任何外部工具或真实教务系统。
// 用法: node tools/make-tui-snapshot.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const demoFile = path.join(root, '动效', '奇想', 'tui-dissolve', 'demo.html');

/** 终端显示宽度：CJK / 全角字符按 2 列，组合字符按 0 列，其余按 1 列。 */
function charWidth(ch) {
  const cp = ch.codePointAt(0);
  if (cp === 0) return 0;
  if (cp < 32 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if ((cp >= 0x0300 && cp <= 0x036f) || (cp >= 0x200b && cp <= 0x200f) || (cp >= 0xfe00 && cp <= 0xfe0f)) return 0;
  if (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf && cp !== 0x303f) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1faff) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  ) return 2;
  return 1;
}
function width(text) {
  let total = 0;
  for (const ch of text) total += charWidth(ch);
  return total;
}
function padEnd(text, target) {
  return text + ' '.repeat(Math.max(0, target - width(text)));
}
const W = 80;
const line = (text) => '│ ' + padEnd(text, W - 4) + ' │';
const border = (title, left = '├', right = '┤') => {
  const prefix = title ? `─ ${title} ` : '─ '.repeat(0);
  const fill = '─'.repeat(Math.max(0, W - 2 - width(prefix)));
  return left + prefix + fill + right;
};
const top = (title) => border(title, '┌', '┐');
const bottom = () => border('', '└', '┘');

const lines = [
  top('青禾学务台 · QINGHE STUDY DESK'),
  line('2026 秋季学期 · 第 12 周    终端工作区    只读演示版 v2.3'),
  border('今日概览'),
  line('班级 03    课程 04    学分 16    学生 42    教师 06    教室 12'),
  line('今日出勤 96%    本月均分 84.6    待办 02    新消息 05'),
  border('课表速览 · 星期一'),
  line('08:30  数据结构      明理楼 A-201   已签到'),
  line('10:10  交互设计      明理楼 B-108   进行中'),
  line('14:00  概率统计      求是楼 C-305   待开始'),
  line('16:30  创意编程      创客间 02      可选'),
  border('快捷入口'),
  line('[1] 学籍名单    [2] 课程表    [3] 成绩单    [4] 教室借用'),
  line('[5] 教学通知    [6] 待办      [7] 帮助目录    [q] 退出'),
  border('最近通知'),
  line('● 教务办 · 选课调整窗口开放至周五 18:00，请在课程表里确认。'),
  line('● 教学组 · 实验三报告提交时间改为下周一下午，请相互转告。'),
  line('○ 图书馆 · 四楼讨论间今晚 20:00 后仍可预约，最多 6 人。'),
  border('终端提示'),
  line('输入 help 查看全部命令；直接输入编号可切换页面；Esc 收起当前面板。'),
  line('所有姓名、数字与记录均为本项目虚构的 DEMO 数据，不读取真实教务系统。'),
  border('输入'),
  line('student › █'),
  line('● 状态: 在线 · 内存演示表 · 不写磁盘             DEMO ONLY · 20:26'),
  bottom(),
];

if (lines.length !== 24) throw new Error(`快照应为 24 行，当前 ${lines.length}`);
for (const [index, text] of lines.entries()) {
  if (width(text) !== W) throw new Error(`第 ${index + 1} 行宽度应为 ${W}，当前 ${width(text)}：${text}`);
}
const snapshot = lines.join('\n');
if (snapshot.includes('</pre>')) throw new Error('快照中不能出现 </pre>');
const demo = fs.readFileSync(demoFile, 'utf8');
const updated = demo.replace(/(<pre class="ml-tuid__screen">)[\s\S]*?(<\/pre>)/, `$1${snapshot}$2`);
if (updated === demo) throw new Error('没有找到 <pre class="ml-tuid__screen">…</pre>，demo.html 未修改');
fs.writeFileSync(demoFile, updated, 'utf8');
fs.writeFileSync(path.join(path.dirname(demoFile), 'tui-snapshot-80x24.txt'), `${snapshot}\n`, 'utf8');
console.log(`已生成 ${lines.length} 行 × ${W} 列原创 TUI 快照并写回 ${path.relative(root, demoFile)}；备用文本在同目录 tui-snapshot-80x24.txt。`);
