#!/usr/bin/env node
/**
 * INTRE 样式合规自检（2026-12-09）
 *
 * 分两级：
 *   error  字号没走令牌 —— 会直接破坏字号台阶，必须改
 *   warn   颜色/圆角/!important 用了字面量 —— 债务，按批次清偿，不拦提交
 *
 * 用法：
 *   node scripts/style-audit.mjs           # 有 error 时退出码 1
 *   node scripts/style-audit.mjs --warn    # 只报告，永远退出 0
 *   node scripts/style-audit.mjs --json    # 机器可读
 *
 * 不计入：
 *   - shared/vendor/**（第三方）
 *   - @media print 整段（印刷用 pt，另一套介质）
 *   - 装饰巨字（≥ 48px 或 ≥ 3rem）与极小字（≤ 8px，图形内标签）
 *   - clamp() / calc() / em / % 等相对值
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIR = 'shared';
const TOKEN_FILES = new Set(['shared/brand.css', 'shared/domain-switch.css']);
const RADIUS_OK = new Set([0, 2, 4, 8, 16, 20, 24, 999]);
const WARN_ONLY = process.argv.includes('--warn');
const AS_JSON = process.argv.includes('--json');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === 'vendor') continue;
      walk(p, out);
    } else if (name.endsWith('.css')) out.push(p);
  }
  return out;
}

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/** 「@media print」到同层 } 的行区间 */
function printBlock(lines, re = /@media[^{]*print/) {
  const flags = new Array(lines.length).fill(false);
  let depth = 0;
  let printDepth = -1;
  lines.forEach((text, i) => {
    if (printDepth === -1 && re.test(text)) printDepth = depth + 1;
    depth += (text.match(/\{/g) || []).length - (text.match(/\}/g) || []).length;
    if (printDepth !== -1 && depth < printDepth) printDepth = -1;
    flags[i] = printDepth !== -1;
  });
  return flags;
}

const findings = [];

for (const file of walk(join(ROOT, SCAN_DIR))) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const isToken = TOKEN_FILES.has(rel);
  const lines = stripComments(readFileSync(file, 'utf8')).split('\n');
  const inPrint = printBlock(lines);
  const inMotion = printBlock(lines, /prefers-reduced-motion/);

  lines.forEach((text, i) => {
    if (inPrint[i]) return;
    const n = i + 1;

    const fs = text.match(/font-size\s*:\s*([^;]+);/);
    if (fs) {
      const v = fs[1].trim();
      const relativeVal = /var\(|clamp\(|calc\(|inherit|unset|revert/.test(v) || /(em|%|pt|vw|vh|ch|ex)\s*$/i.test(v.replace(/\s*!important/, ''));
      if (!relativeVal) {
        const px = parseFloat((/^(-?[\d.]+)px/.exec(v) || [])[1]);
        const rem = parseFloat((/^(-?[\d.]+)rem/.exec(v) || [])[1]);
        const display = (px >= 48) || (rem >= 3) || (px <= 8);
        if (!display) findings.push({ rel, n, level: 'error', rule: 'font-size 字面量', text: text.trim() });
      }
    }

    if (!isToken) {
      /* var(--token, #fallback) 里的 fallback 是「组件不依赖外部令牌」的保险，不算散落色值 */
      let bare = text;
      for (let k = 0; k < 3; k++) bare = bare.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
      /* 令牌定义必须有值（--x:#hex），只审计「使用」：把自定义属性赋值整段剥掉再找色值 */
      const useOnly = bare.replace(/--[\w-]+\s*:\s*[^;}]+/g, '');
      if (/#[0-9a-fA-F]{3,8}\b/.test(useOnly) && !/url\(|filter:|mask|clip-path/i.test(text)) {
        findings.push({ rel, n, level: 'warn', rule: 'hex 颜色字面量', text: text.trim() });
      }
    }

    const br = text.match(/border-radius\s*:\s*([^;]+);/);
    if (br && !/var\(|50%|inherit/.test(br[1])) {
      const m = /^([\d.]+)px/.exec(br[1].trim());
      if (m && !RADIUS_OK.has(parseFloat(m[1]))) {
        findings.push({ rel, n, level: 'warn', rule: 'border-radius 不在台阶', text: text.trim() });
      }
    }

    if (/!important/.test(text) && !/^@/.test(text.trim()) && !inMotion[i]) {
      findings.push({ rel, n, level: 'warn', rule: '!important', text: text.trim() });
    }
  });
}

const errors = findings.filter((f) => f.level === 'error');
const warns = findings.filter((f) => f.level === 'warn');

if (AS_JSON) {
  console.log(JSON.stringify({ errors: errors.length, warnings: warns.length, findings }, null, 2));
  process.exit(errors.length && !WARN_ONLY ? 1 : 0);
}

const group = (list) => {
  const m = new Map();
  for (const f of list) {
    if (!m.has(f.rule)) m.set(f.rule, []);
    m.get(f.rule).push(f);
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
};

const fileCount = walk(join(ROOT, SCAN_DIR)).length;
console.log(`\nINTRE 样式合规自检 · ${fileCount} 个 CSS 文件\n${'─'.repeat(58)}`);
console.log(`error ${errors.length} · warn ${warns.length}`);

/* 按层拆账：共享层（所有人共用的件）与页面皮肤（一页一件的色盘）标准不同 */
const isSkin = (rel) => /^shared\/pages\//.test(rel);   /* pages/ 下都是一页一件的皮肤，标准不同于公共件 */
const split = (list) => {
  const sharedN = list.filter((f) => !isSkin(f.rel)).length;
  return `共享层 ${sharedN} · 页面皮肤 ${list.length - sharedN}`;
};
for (const [rule, list] of group(warns)) {
  console.log(`   ${rule.padEnd(18)} ${split(list)}`);
}
console.log('');
for (const [rule, list] of group(errors)) {
  console.log(`\n✖ ${rule} · ${list.length} 处（必须改）`);
  for (const f of list) console.log(`   ${f.rel}:${f.n}  ${f.text}`);
}
for (const [rule, list] of group(warns)) {
  console.log(`\n△ ${rule} · ${list.length} 处（批次债）`);
  for (const f of list.slice(0, 5)) console.log(`   ${f.rel}:${f.n}  ${f.text}`);
  if (list.length > 5) console.log(`   …另有 ${list.length - 5} 处`);
}
console.log(`\n${'─'.repeat(58)}`);
console.log(errors.length ? '✖ 字号未收口，请改用 var(--text-*)。' : '✔ 字号全量走令牌。');
process.exit(errors.length && !WARN_ONLY ? 1 : 0);
