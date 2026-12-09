#!/usr/bin/env node
/**
 * INTRE 站点清单器（2026-12-09）
 *
 *   node scripts/inventory.mjs            # 人读摘要
 *   node scripts/inventory.mjs --json     # 机器读（写进设计系统用）
 *   node scripts/inventory.mjs --md       # Markdown 表格
 *
 * 出五张表：
 *   1 页面分层   —— 核心页 / 独立子站 / 重定向存根 / 实验区
 *   2 样式依赖   —— 每个 CSS 被多少页引用（谁是公共件、谁是一页私用）
 *   3 类名覆盖   —— CSS 定义 vs HTML 使用：孤儿（定义了没人用）、未定义（用了没定义）
 *   4 inline 热点 —— 排除 KaTeX 渲染产物后的手写内联样式
 *   5 规范豁免   —— 公式渲染器指纹，不计入
 *
 * 不含：3d-hero、vendor、_star-lab、archive、tools/partials（片段不是页面）
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = /(^|\\)(3d-hero|vendor|_star-lab|archive|node_modules)(\\|$)/;
const SKIP_FILE = /(^|\\)tools\\partials(\\|$)/;
const LAB = /(^|\\)(_[^\\]+|rct4-lab|rct4-visual-diagnosis|intre-site-audit)(\\|$)|^assets\\og-/;
const AS_JSON = process.argv.includes('--json');
const AS_MD = process.argv.includes('--md');

/* KaTeX 渲染产物指纹：手改无效，下次渲染会重写 */
const GENERATED_INLINE = [
  /^display: table-cell; white-space: nowrap; line-height: 1\.5; max-width: 200px; text-align: center;$/,
  /^display: table; white-space: break-spaces; line-height: 1\.5; max-width: 200px; text-align: center; width: 200px;$/,
  /^stroke-width: \d+(\.\d+)?; stroke-dasharray: 1, 0;$/,
];

function walk(dir, filter, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git') continue;
    const p = join(dir, name);
    const rel = relative(ROOT, p);
    if (statSync(p).isDirectory()) {
      if (SKIP.test(rel)) continue;
      walk(p, filter, out);
    } else if (filter.test(name) && !SKIP_FILE.test(rel)) out.push(p);
  }
  return out;
}

const relOf = (p) => relative(ROOT, p).replace(/\\/g, '/');
const cssFiles = walk(ROOT, /\.css$/).map(relOf).filter((f) => !/^shared\/fonts/.test(f));
const htmlFiles = walk(ROOT, /\.html$/).map(relOf);

/* ---------- 1. 类名定义源：shared CSS + vendor（只读，不审计） ---------- */
const defined = new Map();
const collectClasses = (css, tag) => {
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
    const c = m[1];
    if (!defined.has(c)) defined.set(c, []);
    if (!defined.get(c).includes(tag)) defined.get(c).push(tag);
  }
};
for (const f of cssFiles) collectClasses(readFileSync(join(ROOT, f), 'utf8'), f);
/* vendor 是第三方，只当「定义源」查，不算债 */
function vendorCss(dir = join(ROOT, 'shared', 'vendor'), out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) vendorCss(p, out);
    else if (name.endsWith('.css')) out.push(p);
  }
  return out;
}
for (const p of vendorCss()) collectClasses(readFileSync(p, 'utf8'), 'vendor');

/* ---------- 2. HTML 里用了什么，并按层归类 ---------- */
const used = new Map();
const pages = [];
for (const f of htmlFiles) {
  const html = readFileSync(join(ROOT, f), 'utf8');
  const cls = new Set();
  for (const m of html.matchAll(/class\s*=\s*"([^"]*)"/g)) {
    for (const c of m[1].split(/\s+/)) if (/^[A-Za-z][A-Za-z0-9_-]*$/.test(c)) cls.add(c);
  }
  for (const m of html.matchAll(/classList\.(?:add|toggle|remove)\('([\w-]+)'/g)) cls.add(m[1]);

  const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  for (const block of styleBlocks) collectClasses(block, `<style>${f}`);

  const css = [...html.matchAll(/<link[^>]+href="([^"]+\.css[^"]*)"/g)].map((m) => m[1].split('?')[0]);
  const js = [...html.matchAll(/<script[^>]+src="([^"]+\.js[^"]*)"/g)].map((m) => m[1].split('?')[0]);

  const inlineAll = [...html.matchAll(/\sstyle\s*=\s*"([^"]*)"/g)].map((m) => m[1]);
  const generated = inlineAll.filter((v) => GENERATED_INLINE.some((re) => re.test(v.trim()))).length;
  const inline = inlineAll.length - generated;

  const isStub = /http-equiv="refresh"/i.test(html);
  const isLab = LAB.test(f);
  const hasBrand = css.some((h) => /brand\.css/.test(h));
  const layer = isStub ? 'stub' : isLab ? 'lab' : hasBrand ? 'core' : 'standalone';

  pages.push({
    file: f,
    title: (/<title>([^<]*)<\/title>/.exec(html) || [, f])[1].trim(),
    layer,
    css,
    js,
    inline,
    inlineGenerated: generated,
    styleBlock: styleBlocks.reduce((a, s) => a + s.length, 0),
    classes: cls.size,
  });
  for (const c of cls) {
    if (!used.has(c)) used.set(c, new Set());
    used.get(c).add(f);
  }
}

/* ---------- 3. 汇总 ---------- */
const cssUsage = new Map();
for (const p of pages) {
  for (const href of p.css) {
    const norm = href.startsWith('/')
      ? href.replace(/^\/INTRE-website\//, '')
      : relOf(join(ROOT, dirname(p.file), href));
    if (!cssUsage.has(norm)) cssUsage.set(norm, new Set());
    cssUsage.get(norm).add(p.file);
  }
}

const orphans = [...defined.keys()].filter((c) => !used.has(c));
/* 孤儿分两种：自家样式里定义了没人用（真债），第三方图标没用上（正常） */
const orphanOwn = orphans.filter((c) => defined.get(c).some((f) => f !== 'vendor' && !/^<style>/.test(f)));
const GENERATED_CLASS = /^(flowchart|flowchart-v2|nodes|edgePaths|edgeLabels|clusters|arrowMarkerPath|label-container|nodeLabel|lbl|default|basic)$/;
const undefinedRaw = [...used.keys()].filter((c) => !defined.has(c));
const undefinedCls = undefinedRaw.filter((c) => !GENERATED_CLASS.test(c));
const undefinedGenerated = undefinedRaw.filter((c) => GENERATED_CLASS.test(c));
/* 用了但没有任何样式的类：不是错误，是「钩子类」（JS 挂载点 / 语义容器） */
const hooks = undefinedCls.filter((c) => !/^fa-/.test(c));
const missingIcons = undefinedCls.filter((c) => /^fa-/.test(c));
const sharedTop = [...used.entries()].filter(([, s]) => s.size >= 3).sort((a, b) => b[1].size - a[1].size);
const real = pages.filter((p) => p.layer !== 'stub' && p.layer !== 'lab');

if (AS_JSON) {
  console.log(JSON.stringify({
    counts: {
      pages: pages.length,
      real: real.length,
      core: pages.filter((p) => p.layer === 'core').length,
      standalone: pages.filter((p) => p.layer === 'standalone').length,
      stub: pages.filter((p) => p.layer === 'stub').length,
      lab: pages.filter((p) => p.layer === 'lab').length,
      css: cssFiles.length,
      definedClasses: defined.size,
      usedClasses: used.size,
      orphans: orphans.length,
      orphanOwn: orphanOwn.length,
      undefinedCls: undefinedCls.length,
      inline: pages.reduce((n, p) => n + p.inline, 0),
      inlineGenerated: pages.reduce((n, p) => n + p.inlineGenerated, 0),
      styleBlocks: pages.reduce((n, p) => n + p.styleBlock, 0),
    },
    pages: pages.map((p) => ({ file: p.file, layer: p.layer, styleBlock: p.styleBlock, inline: p.inline, css: p.css.length })),
    standalone: pages.filter((p) => p.layer === 'standalone').map((p) => p.file),
    cssUsage: Object.fromEntries([...cssUsage].map(([k, v]) => [k, v.size])),
    inlineHot: [...pages].sort((a, b) => b.inline - a.inline).slice(0, 12).map((p) => [p.file, p.inline]),
    orphans,
    undefinedCls,
    sharedTop: sharedTop.slice(0, 40).map(([c, s]) => [c, s.size]),
  }, null, 2));
  process.exit(0);
}

if (AS_MD) {
  console.log('| 页面 | 层 | inline | CSS |');
  console.log('| --- | --- | --- | --- |');
  for (const p of real.sort((a, b) => b.inline - a.inline).filter((p) => p.inline > 0)) {
    console.log(`| \`${p.file}\` | ${p.layer} | ${p.inline} | ${p.css.length} |`);
  }
  process.exit(0);
}

const n = (k) => pages.filter((p) => p.layer === k).length;
console.log(`\nINTRE 站点清单 · ${pages.length} 个 HTML / ${real.length} 个真页面 / ${cssFiles.length} 个 CSS / ${defined.size} 个类名\n${'─'.repeat(62)}`);
console.log(`核心 ${n('core')} · 独立子站 ${n('standalone')} · 存根 ${n('stub')} · 实验区 ${n('lab')}`);
console.log(`公共类（≥3 页）${sharedTop.length} · 孤儿 ${orphans.length}（自家样式 ${orphanOwn.length}） · 钩子类 ${hooks.length} · 缺图标 ${missingIcons.length}`);
console.log(`页内 <style> ${Math.round(pages.reduce((a, p) => a + p.styleBlock, 0) / 1024)} KB · 手写 inline style ${pages.reduce((a, p) => a + p.inline, 0)} 条 · 公式产物 ${pages.reduce((a, p) => a + p.inlineGenerated, 0)} 条（豁免）`);

console.log('\n■ 独立子站（未引 brand.css，自带一套样式）');
for (const p of pages.filter((x) => x.layer === 'standalone')) {
  console.log(`   ${p.file}  → ${p.css.join(' ')}`);
}

console.log('\n■ 样式依赖（被多少页引用，前 14）');
for (const [f, set] of [...cssUsage].sort((a, b) => b[1].size - a[1].size).slice(0, 14)) {
  console.log(`   ${String(set.size).padStart(3)} 页  ${f}`);
}

console.log('\n■ 手写 inline style 最多（前 10）');
for (const p of [...real].sort((a, b) => b.inline - a.inline).slice(0, 10)) {
  console.log(`   ${String(p.inline).padStart(4)} 条  ${p.file}`);
}

console.log('\n■ 未定义类（HTML 用了 CSS 没有，前 30）');
console.log('   ' + undefinedCls.slice(0, 30).join(' · '));

const orphanByFile = new Map();
for (const c of orphans) for (const f of defined.get(c)) orphanByFile.set(f, (orphanByFile.get(f) || 0) + 1);
console.log('\n■ 孤儿类最多的文件（定义了没人用）');
for (const [f, k] of [...orphanByFile].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
  console.log(`   ${String(k).padStart(3)} 个  ${f}`);
}
console.log(`\n${'─'.repeat(62)}\n`);
