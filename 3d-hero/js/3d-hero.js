const root = document.documentElement;
const body = document.body;
const acts = [...document.querySelectorAll('.act')];
const railLinks = [...document.querySelectorAll('.act-rail a')];
const progressFill = document.querySelector('#progress-fill');
const params = new URLSearchParams(location.search);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let activeAct = 1;
let sceneController;
let progress = 0;

// 深链保持期：#act-N 直开时，锚点平滑滚动（html{scroll-behavior:smooth}）落位前，
// 滚动同步会在 scrollY≈0 时抢跑改写当前幕与 hash（实测 #act-3 被改写为 #act-1）。
// 保持期内抑制 rAF/load 滚动同步；由用户手势、hashchange 或落位后的滚动事件解除。
let deepLinkHold = false;
let deepLinkAct = 0;
function releaseDeepLinkHold() {
  deepLinkHold = false;
  deepLinkAct = 0;
}

function setActiveAct(number, updateHash = true) {
  if (number === activeAct && body.dataset.active) return;
  activeAct = number;
  body.dataset.active = String(number);
  railLinks.forEach((link, index) => {
    if (index + 1 === number) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
  if (updateHash && location.hash !== `#act-${number}`) {
    history.replaceState(null, '', `#act-${number}`);
  }
  sceneController?.setAct(number);
}

function readProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  if (progressFill) progressFill.style.transform = `scaleX(${progress})`;
  sceneController?.setProgress(progress);
}

function syncActiveFromScroll() {
  if (deepLinkHold) return;
  const probe = scrollY + Math.min(innerHeight * 0.34, 340);
  let number = 1;
  acts.forEach((act, index) => {
    if (act.getBoundingClientRect().top + scrollY <= probe) number = index + 1;
  });
  setActiveAct(number);
  readProgress();
}

const initTime = performance.now();
let scrollPending = false;
window.addEventListener('scroll', () => {
  if (deepLinkHold && performance.now() - initTime > 1200) releaseDeepLinkHold();
  if (scrollPending) return;
  scrollPending = true;
  requestAnimationFrame(() => {
    scrollPending = false;
    syncActiveFromScroll();
  });
}, { passive: true });
['wheel', 'touchstart'].forEach(event =>
  window.addEventListener(event, releaseDeepLinkHold, { passive: true, once: true }));

window.addEventListener('hashchange', () => {
  const match = location.hash.match(/^#act-([1-4])$/);
  if (match) {
    releaseDeepLinkHold();
    setActiveAct(Number(match[1]), false);
    readProgress();
  }
});
window.addEventListener('resize', readProgress, { passive: true });

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  releaseDeepLinkHold();
  if (/^[1-4]$/.test(event.key)) {
    event.preventDefault();
    document.querySelector(`#act-${event.key}`).scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  if (event.key === 'Escape') clearDetail();
});

const nodes = [...document.querySelectorAll('[data-node]')];
const nodeByIndex = new Map(nodes.map(link => [Number(link.dataset.node), link]));
const nodeGrid = document.querySelector('#node-grid');
const detailEmpty = document.querySelector('#detail-empty');
const detailContent = document.querySelector('#detail-content');
const detailCode = document.querySelector('#detail-code');
const detailTitle = document.querySelector('#detail-title');
const detailDesc = document.querySelector('#detail-desc');
const detailMarkers = document.querySelector('#detail-markers');
const subdimNames = ['调度资源', '基底资源', '前台调度', '后台调度', '规则结构', '连接结构', '序列结构'];
const legacyTerms = [['描述性资源', '调度资源'], ['基础资源', '基底资源'], ['前向处理', '前台调度'], ['后向处理', '后台调度'], ['资源策略', '规则结构'], ['核心策略', '连接结构'], ['系统策略', '序列结构']];
let pinnedNode = null;

function renderDetail(data, index) {
  const moduleName = window.INTRE_MODULES[Math.floor(index / 7)];
  const glossaryText = text => legacyTerms.reduce((value, [legacy, current]) => value.replaceAll(legacy, current), text);
  detailCode.textContent = `${data.code}`;
  detailTitle.textContent = `${moduleName} × ${subdimNames[index % 7]}`;
  detailDesc.textContent = glossaryText(data.desc);
  const markers = Array.isArray(data.markers) ? data.markers : String(data.markers || '').split('、').filter(Boolean);
  detailMarkers.replaceChildren(...markers.map(marker => {
    const span = document.createElement('span');
    span.textContent = marker;
    return span;
  }));
  detailEmpty.hidden = true;
  detailContent.hidden = false;
}

// 十字聚焦：data-node 按模块列优先编号（0-6 = M1 的七个子维），列 = floor(n/7)、行 = n%7
function setCrosshair(index) {
  if (!nodeGrid) return;
  if (index === null || index === undefined) {
    nodeGrid.classList.remove('has-focus');
    nodes.forEach(node => node.classList.remove('is-col', 'is-row'));
    return;
  }
  const col = Math.floor(index / 7);
  const row = index % 7;
  nodeGrid.classList.add('has-focus');
  nodes.forEach(node => {
    const n = Number(node.dataset.node);
    node.classList.toggle('is-col', Math.floor(n / 7) === col);
    node.classList.toggle('is-row', n % 7 === row);
  });
}

function showDetail(link, pin = false) {
  const index = Number(link.dataset.node);
  const data = window.INTRE_NODES?.[index];
  if (!data) return;
  if (pin) pinnedNode = link;
  nodes.forEach(node => node.classList.toggle('is-active', node === link));
  setCrosshair(index);
  renderDetail(data, index);
}

function showDetailByIndex(index, pin = false) {
  const link = nodeByIndex.get(index);
  if (!link) return;
  showDetail(link, pin);
  if (pin && matchMedia('(max-width: 760px)').matches) {
    document.querySelector('#node-detail').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
  }
}

function clearDetail() {
  pinnedNode = null;
  nodes.forEach(node => node.classList.remove('is-active'));
  setCrosshair(null);
  detailContent.hidden = true;
  detailEmpty.hidden = false;
}

nodes.forEach(link => {
  link.addEventListener('mouseenter', () => { if (!pinnedNode) showDetail(link); });
  link.addEventListener('mouseleave', () => pinnedNode ? showDetail(pinnedNode) : clearDetail());
  link.addEventListener('focus', () => showDetail(link));
  link.addEventListener('click', event => {
    if (!window.INTRE_NODES) return;
    event.preventDefault();
    showDetail(link, true);
    if (matchMedia('(max-width: 760px)').matches) {
      document.querySelector('#node-detail').scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }
  });
});
document.querySelector('#detail-close').addEventListener('click', clearDetail);

function setTextMode(label) {
  body.classList.add('no-webgl');
  document.querySelector('#render-status').textContent = label;
}

async function initScene() {
  if (params.has('no3d')) {
    body.classList.add('force-text');
    document.querySelector('#render-status').textContent = 'TEXT';
    const toggle = document.querySelector('#text-mode');
    if (toggle) {
      toggle.textContent = '3D 模式';
      toggle.href = location.pathname + location.hash;
    }
    return;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) throw new Error('WebGL unavailable');
    const { createHeroScene } = await import('./brain-scene.js?v=20261119a');
    sceneController = createHeroScene(document.querySelector('#scene'), {
      lite: params.has('lite'),
      reducedMotion,
      onContextLost: () => setTextMode('TEXT'),
      onNodeHover: index => {
        if (pinnedNode) return;
        if (index === null) clearDetail();
        else showDetailByIndex(index);
      },
      onNodePick: index => showDetailByIndex(index, true)
    });
    sceneController.setAct(activeAct);
    sceneController.setProgress(progress);
    document.querySelector('#render-status').textContent = params.has('lite') ? 'LITE' : '3D';
  } catch (error) {
    console.warn('3D 场景不可用，已切换文字模式。');
    setTextMode('TEXT');
  }
}

const initialHash = location.hash.match(/^#act-([1-4])$/);
if (initialHash) {
  deepLinkHold = true;
  deepLinkAct = Number(initialHash[1]);
  setActiveAct(deepLinkAct, false);
} else {
  setActiveAct(1, false);
}
readProgress();
initScene();
requestAnimationFrame(() => { if (!deepLinkHold) syncActiveFromScroll(); });
window.addEventListener('load', () => { if (!deepLinkHold) syncActiveFromScroll(); });
