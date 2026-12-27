// 从官方弹簧参数派生 CSS 可用的 linear() 曲线与等效时长。
// 运行: node tools/generate-tokens.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputPath = path.join(root, 'tokens', 'material-springs.json');
const cssPath = path.join(root, 'motion', 'spring-tokens.css');
const curvesPath = path.join(root, 'tokens', 'spring-curves.json');

const TOLERANCE = 0.001;
const SAMPLES = 72;
const MAX_TIME = 4;
const SCAN_STEP = 0.00025;
const SCAN_DURATION_MS_STEP = 10;

const springs = JSON.parse(fs.readFileSync(inputPath, 'utf8'));

const round = (value, digits = 4) => Number(value.toFixed(digits));
const cssNumber = (value) => {
  const rounded = round(value);
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

function response(t, damping, omega) {
  if (damping < 1) {
    const rootTerm = Math.sqrt(1 - damping * damping);
    const damped = omega * rootTerm;
    return 1 - Math.exp(-damping * omega * t) * (Math.cos(damped * t) + (damping / rootTerm) * Math.sin(damped * t));
  }
  // 本库的 Effects 弹簧全部是临界阻尼 (damping = 1.0)。
  return 1 - Math.exp(-omega * t) * (1 + omega * t);
}

function velocity(t, damping, omega) {
  if (damping < 1) {
    const rootTerm = Math.sqrt(1 - damping * damping);
    return Math.exp(-damping * omega * t) * (omega / rootTerm) * Math.sin(omega * rootTerm * t);
  }
  return Math.exp(-omega * t) * omega * omega * t;
}

function analyse(spring) {
  const { damping, stiffness } = spring;
  if (!(damping > 0) || !(stiffness > 0)) {
    throw new Error(`非法弹簧参数: ${spring.id}`);
  }

  const omega = Math.sqrt(stiffness);
  let lastOutside = 0;
  for (let t = 0; t <= MAX_TIME; t += SCAN_STEP) {
    const outside =
      Math.abs(response(t, damping, omega) - 1) > TOLERANCE ||
      Math.abs(velocity(t, damping, omega)) > TOLERANCE * omega;
    if (outside) lastOutside = t;
  }
  if (lastOutside >= MAX_TIME - SCAN_STEP) {
    throw new Error(`弹簧在 ${MAX_TIME}s 内没有稳定: ${spring.id}`);
  }

  const durationMs = Math.ceil((lastOutside * 1000) / SCAN_DURATION_MS_STEP) * SCAN_DURATION_MS_STEP;
  const duration = durationMs / 1000;
  const stops = [];
  let peak = 0;

  for (let i = 0; i <= SAMPLES; i += 1) {
    const t = (duration * i) / SAMPLES;
    const value = i === SAMPLES ? 1 : response(t, damping, omega);
    peak = Math.max(peak, value);
    stops.push(cssNumber(value));
  }

  // 用更密的采样估算 linear() 对真实阶跃响应的最大误差。
  let maxError = 0;
  for (let i = 0; i <= 1000; i += 1) {
    const t = (duration * i) / 1000;
    const pos = (t / duration) * SAMPLES;
    const index = Math.min(Math.floor(pos), SAMPLES - 1);
    const fraction = pos - index;
    const a = round(response((duration * index) / SAMPLES, damping, omega));
    const b = round(response((duration * (index + 1)) / SAMPLES, damping, omega));
    const approximated = a + (b - a) * fraction;
    maxError = Math.max(maxError, Math.abs(approximated - response(t, damping, omega)));
  }

  return {
    durationMs,
    linear: `linear(${stops.join(', ')})`,
    overshootPercent: round(Math.max(0, peak - 1) * 100, 2),
    maxApproximationError: round(maxError, 5),
  };
}

const curves = springs.springs.map((spring) => {
  const analysis = analyse(spring);
  return {
    id: spring.id,
    scheme: spring.scheme,
    speed: spring.speed,
    type: spring.type,
    dampingRatio: spring.damping,
    stiffness: spring.stiffness,
    ...analysis,
  };
});

const cssLines = [
  '/* 本文件由 tools/generate-tokens.mjs 自动生成,请勿手改。 */',
  '/* 原始弹簧参数: tokens/material-springs.json;等价时长与 linear() 为派生值。 */',
  '/* 派生方法: 单位阶跃响应, mass=1, 稳定容差 0.001, 时长向上取整到 10ms。 */',
  ':root {',
];
for (const curve of curves) {
  cssLines.push(`  --ml-spring-${curve.id}-duration: ${curve.durationMs}ms;`);
  cssLines.push(`  --ml-spring-${curve.id}-ease: ${curve.linear};`);
}
cssLines.push('}', '');

fs.mkdirSync(path.dirname(curvesPath), { recursive: true });
fs.mkdirSync(path.dirname(cssPath), { recursive: true });
fs.writeFileSync(
  curvesPath,
  `${JSON.stringify(
    {
      generated: true,
      generatedBy: 'tools/generate-tokens.mjs',
      source: 'tokens/material-springs.json',
      method: {
        model: '质量 m=1 的单自由度弹簧,初位移 0、初速度 0,单位阶跃响应',
        formula: 'x(t) = 1 - e^(-ζωt) * (cos(ωd t) + ζ/√(1-ζ²) * sin(ωd t)),ω = √k,ωd = ω√(1-ζ²)',
        settlingTolerance: TOLERANCE,
        durationRule: '最后一次超出容差的时刻向上取整到 10ms',
        linearSamples: SAMPLES,
        note: '这些是 Web/CSS 的等效派生值,不是 Google 官方发布的数值。',
      },
      curves,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

fs.writeFileSync(cssPath, `${cssLines.join('\n')}`, 'utf8');

console.log(`已生成 ${curves.length} 组弹簧曲线 -> ${path.relative(root, cssPath)}`);
console.table(
  curves.map((curve) => ({
    id: curve.id,
    duration: `${curve.durationMs}ms`,
    overshoot: `${curve.overshootPercent}%`,
    maxError: curve.maxApproximationError,
  })),
);
