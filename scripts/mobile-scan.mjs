/**
 * 全站移动端扫描（2026-12-09）
 *   node scripts/mobile-scan.mjs [--width=390]
 *
 * 对引 brand.css 的全部核心页逐一按手机宽度渲染，只采数字不截图：
 * 页面横向溢出、>0.5vw 的内容外溢、<11px 正文、<40px 触控目标、首屏标题尺寸。
 * 输出按「问题条数」排序的清单，落到 .screenshots/m/scan-<w>.json。
 */
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = 'D:/INTRE/-website';
const OUT = 'D:/INTRE/.screenshots/m';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PROFILE = process.env.TEMP + '/intre-scan';
const PORT = 9377;
const W = Number((process.argv.find((a) => a.startsWith('--width=')) || '').split('=')[1] || 390);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* 收集页面：引 shared/brand.css、不在下划线目录、不是 partial */
const pages = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (/^[_.]|node_modules|vendor|assets|tools/.test(e.name)) continue;
      walk(p);
    } else if (e.name.endsWith('.html')) {
      const t = readFileSync(p, 'utf8');
      if (!/brand\.css/.test(t)) continue;
      pages.push(relative(ROOT, p).replace(/\\/g, '/'));
    }
  }
})(ROOT);

console.log('页面数：' + pages.length + '，宽度 ' + W);

rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${PROFILE}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });

let ws;
for (let i = 0; i < 60; i++) {
  try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {}
  await wait(300);
}
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); } });
await new Promise((r) => ws.addEventListener('open', r));
const send = (m, p = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
await send('Page.enable'); await send('Runtime.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded',()=>{const k=()=>{document.querySelectorAll('.intre-gate').forEach(n=>n.remove());document.documentElement.style.overflow='';if(document.body)document.body.style.overflow='';};k();setTimeout(k,250);setTimeout(k,800);});` });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: 844, deviceScaleFactor: 1, mobile: true });

const Q = String.raw`(() => {
  const vw = innerWidth;
  const vis = (el) => { const c = getComputedStyle(el); if (c.display === 'none' || c.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const nm = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : '');
  /* 祖先里有人负责滚动/裁切，就不是页面级溢出（表格横滑、代码块横滑、KaTeX 的绝对定位 MathML 副本都属此类） */
  const boxed = (el) => {
    let p = el.parentElement, guard = 0;
    while (p && guard++ < 12) {
      const c = getComputedStyle(p);
      if (/auto|scroll|hidden|clip/.test(c.overflowX) || c.position === 'absolute' || c.position === 'fixed') return true;
      p = p.parentElement;
    }
    return false;
  };
  let bleed = 0, bleedWorst = null;
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el) || boxed(el)) continue;
    const r = el.getBoundingClientRect();
    const over = Math.max(r.right - vw, -r.left);
    if (over > 2 && over > bleed) { bleed = over; bleedWorst = nm(el); }
  }
  let tinyBody = 0;
  for (const el of document.querySelectorAll('p, li, td')) {
    if (!vis(el) || (el.textContent || '').trim().length < 12) continue;
    if (el.querySelector('p, li, div')) continue;
    if (parseFloat(getComputedStyle(el).fontSize) < 11) tinyBody++;
  }
  let smallTap = 0;
  for (const el of document.querySelectorAll('a, button, summary')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 40 && r.height < 40) smallTap++;
    else if (r.height < 32) smallTap++;
  }
  const h1 = document.querySelector('h1');
  const h1r = h1 ? h1.getBoundingClientRect() : null;
  const de = document.documentElement;
  return JSON.stringify({
    docW: de.scrollWidth, hScroll: de.scrollWidth > vw + 1, docH: de.scrollHeight,
    bleed: Math.round(bleed), bleedEl: bleedWorst,
    tinyBody, smallTap,
    h1: h1 ? { fs: getComputedStyle(h1).fontSize, w: Math.round(h1r.width), h: Math.round(h1r.height), lines: Math.round(h1r.height / parseFloat(getComputedStyle(h1).lineHeight || 1)) } : null,
  });
})()`;

const rows = [];
for (const rel of pages) {
  let m;
  try {
    await send('Page.navigate', { url: 'file:///' + ROOT + '/' + rel });
    await wait(1100);
    const r = await send('Runtime.evaluate', { expression: Q, returnByValue: true });
    m = JSON.parse(r.result.value);
  } catch (err) {
    m = { error: String(err).slice(0, 60) };
  }
  rows.push({ page: rel, ...m });
  const flag = m.hScroll ? '  ‼横滚' : '';
  const b = m.bleed > 2 ? `  bleed ${m.bleed} ${m.bleedEl}` : '';
  console.log(`${rel}  docW=${m.docW}${flag}${b}  tiny=${m.tinyBody} tap=${m.smallTap} h1=${m.h1 ? m.h1.fs : '—'}`);
}
edge.kill();

rows.sort((a, b) => (b.bleed || 0) - (a.bleed || 0) || (b.tinyBody || 0) - (a.tinyBody || 0));
writeFileSync(`${OUT}/scan-${W}.json`, JSON.stringify(rows, null, 1), 'utf8');

const bad = rows.filter((r) => r.hScroll || r.bleed > 4 || r.tinyBody > 0);
console.log('\n有问题页：' + bad.length + ' / ' + rows.length + '  → ' + OUT + '/scan-' + W + '.json');
for (const r of bad.slice(0, 20)) console.log(`  ${r.page}  docW=${r.docW} bleed=${r.bleed}(${r.bleedEl || '-'}) tiny=${r.tinyBody} tap=${r.smallTap}`);
