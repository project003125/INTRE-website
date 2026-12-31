/**
 * INTRE 移动端显示比例诊断（2026-12-09）
 *
 *   node scripts/mobile-audit.mjs             # 全部页面 × 三档宽度
 *   node scripts/mobile-audit.mjs --only=index --width=390
 *
 * 走 CDP 的 Emulation.setDeviceMetricsOverride，真正按 360/390/414 CSS 像素渲染并 @2x 截图，
 * 不依赖 Edge 的最小窗口宽度（headless 下 --window-size=390 会被撑到 500，之前踩过）。
 *
 * 采集：横向溢出元素、<12px 文本、<40px 触控目标、首屏与卡片的关键盒模型、表格溢出。
 */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'D:/INTRE/-website';
const OUT = 'D:/INTRE/.screenshots/m';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PROFILE = process.env.TEMP + '/intre-mobile-profile';
const PORT = 9333;

const PAGES = [
  ['home', 'index.html'],
  ['read', '03-a-07/read.html'],
  ['textbook', 'textbook/ch01.html'],
  ['pmfs', 'pmfs/index.html'],
  ['framework', 'framework-summary/index.html'],
  ['glossary', 'glossary/index.html'],
  ['verify', 'verify/01-substitution.html'],
  ['schools', 'schools/'],
  ['schools-audit', 'schools/audit.html'],
  ['schools-predictions', 'schools/predictions.html'],
  ['psce', 'psce/'],
  ['compare', 'compare/index.html'],
];

const WIDTHS = [360, 390, 414];
const argOnly = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1];
const argW = (process.argv.find((a) => a.startsWith('--width=')) || '').split('=')[1];

/* ---------- CDP ---------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endpoint() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await wait(300);
  }
  throw new Error('Edge 调试端口未就绪');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    } else if (msg.method) events.push(msg);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const i = ++id;
      pending.set(i, { resolve, reject });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  return { send, events, open: new Promise((r) => ws.addEventListener('open', r)) };
}

/* ---------- 页面内测量 ---------- */
const MEASURE = String.raw`(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const de = document.documentElement;
  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (c.length) s += '.' + c.join('.');
    return s;
  };
  const seen = new Set();
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  const overflow = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) {
      const key = sel(el) + Math.round(r.right);
      if (seen.has(key)) continue;
      seen.add(key);
      overflow.push({ el: sel(el), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) });
    }
  }
  overflow.sort((a, b) => b.right - a.right);

  const smallText = [];
  const fsCount = {};
  for (const el of document.querySelectorAll('p,li,td,th,span,a,div,figcaption,small,blockquote')) {
    const t = (el.textContent || '').trim();
    if (t.length < 4) continue;
    if (el.querySelector('p,li,div')) continue;
    if (!visible(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    fsCount[fs] = (fsCount[fs] || 0) + 1;
    if (fs < 12) smallText.push({ el: sel(el), fs, sample: t.slice(0, 18) });
  }

  const smallTap = [];
  for (const el of document.querySelectorAll('a,button,summary,[role="button"],input[type="checkbox"]')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) smallTap.push({ el: sel(el), w: Math.round(r.width), h: Math.round(r.height) });
  }

  const box = (q) => {
    const el = document.querySelector(q);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, lh: cs.lineHeight, top: Math.round(r.top) };
  };

  const tables = [...document.querySelectorAll('table')].map((t) => {
    const r = t.getBoundingClientRect();
    const p = t.parentElement.getBoundingClientRect();
    return { w: Math.round(r.width), pw: Math.round(p.width), over: r.width > p.width + 1 };
  });

  return JSON.stringify({
    vw, vh, docW: de.scrollWidth, docH: de.scrollHeight,
    hScroll: de.scrollWidth > vw + 1,
    overflow: overflow.slice(0, 10),
    overflowCount: overflow.length,
    smallText: smallText.slice(0, 8),
    smallTextCount: smallText.length,
    fontSizes: fsCount,
    smallTap: smallTap.slice(0, 8),
    smallTapCount: smallTap.length,
    key: {
      nav: box('.site-nav'), h1: box('h1'), heroTitle: box('.hero-title'),
      heroStats: box('.hero-stats'), statCard: box('.stat-card'), card: box('.card'),
      sectionHead: box('.section-head'), infoBox: box('.info-box'),
      tocRail: box('.toc-rail'), tocFab: box('.toc-fab'), cta: box('.cta-section'),
      docH: de.scrollHeight,
    },
    tables,
  });
})()`;

/* ---------- 主流程 ---------- */
rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const edge = spawn(EDGE, [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--disable-gpu', '--hide-scrollbars',
  `--user-data-dir=${PROFILE}`, '--no-first-run', '--no-default-browser-check',
  '--force-device-scale-factor=2', 'about:blank',
], { stdio: 'ignore' });

const report = [];
let cdp;
try {
  const url = await endpoint();
  cdp = connect(url);
  await cdp.open;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');

  /* 阅读须知兜底：任何页面都先把它摘掉，再看真实排版 */
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      const kill = () => {
        document.querySelectorAll('.intre-gate').forEach((n) => n.remove());
        document.documentElement.style.overflow = '';
        if (document.body) document.body.style.overflow = '';
      };
      document.addEventListener('DOMContentLoaded', () => { kill(); setTimeout(kill, 200); setTimeout(kill, 800); setTimeout(kill, 1600); });
    })();`,
  });

  for (const [name, rel] of PAGES) {
    if (argOnly && name !== argOnly) continue;
    for (const w of (argW ? [Number(argW)] : WIDTHS)) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: w, height: 844, deviceScaleFactor: 2, mobile: true,
        screenWidth: w, screenHeight: 844,
      });
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const before = cdp.events.length;
      await cdp.send('Page.navigate', { url: 'file:///' + ROOT + '/' + rel });
      for (let i = 0; i < 40; i++) {
        if (cdp.events.slice(before).some((e) => e.method === 'Page.loadEventFired')) break;
        await wait(100);
      }
      await wait(900);
      await cdp.send('Runtime.evaluate', { expression: 'window.scrollTo(0,0)' });
      await wait(200);
      const m = await cdp.send('Runtime.evaluate', { expression: MEASURE, returnByValue: true });
      const data = JSON.parse(m.result.value);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = `${OUT}/${name}-${w}.png`;
      writeFileSync(file, Buffer.from(shot.data, 'base64'));
      report.push({ page: name, width: w, file, ...data });
      console.log(`${name}@${w}  docW=${data.docW} hScroll=${data.hScroll} overflow=${data.overflowCount} smallText=${data.smallTextCount} smallTap=${data.smallTapCount}`);
    }
  }
} finally {
  edge.kill();
}

writeFileSync(OUT + '/report.json', JSON.stringify(report, null, 2), 'utf8');
console.log('\n报告：' + OUT + '/report.json');
