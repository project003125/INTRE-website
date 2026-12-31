/* 全站检索浮窗 · 全站共享组件（2026-12-01）
   自注入 DOM / CSS：页面只需引 glossary-data.js + 本文件；
   索引 shared/search-index.js 由 tools/build-search-index.py 生成，首次检索时懒加载。
   收起态整枚可拖；展开态标题条 / 面板空白可拖（移动端仅标题条，避免抢滚动）。 */
(function () {
  var self = document.currentScript;
  if (!self) return;
  var base = self.src.replace(/[^/]*$/, '');          // …/shared/
  var root = base.replace(/shared\/$/, '');            // …/INTRE-website/

  var CSS_V = 'b6b67738';
  var INDEX_V = '343e9e43';                            // 与 tools/build-search-index.py 的输出同期

  var terms = window.INTRE_GLOSSARY || [];
  var index = null, indexLoading = false, indexFailed = false;

  // ---- 样式 ----
  if (!document.getElementById('gxStyle')) {
    var link = document.createElement('link');
    link.id = 'gxStyle';
    link.rel = 'stylesheet';
    link.href = base + 'glossary-dock.css?v=' + CSS_V;
    document.head.appendChild(link);
  }

  // ---- 索引 ----
  function loadIndex() {
    if (index || indexLoading) return;
    indexLoading = true;
    indexFailed = false;
    var s = document.createElement('script');
    s.src = base + 'search-index.js?v=' + INDEX_V;
    s.onload = s.onerror = function () {
      index = window.INTRE_SEARCH;
      indexLoading = false;
      indexFailed = !index;
      s.remove();
      if (dock.dataset.open === 'true' && norm(search.value)) {
        clearTimeout(timer);
        timer = null;
        run();
      }
    };
    document.head.appendChild(s);
  }

  // ---- 工具 ----
  function norm(s) { return (s || '').toLowerCase().replace(/[\s\u3000]+/g, ' ').trim(); }
  function trim(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function hl(text, q) {
    var raw = String(text || '');
    if (!q) return esc(raw);
    var i = raw.toLowerCase().indexOf(q);
    if (i < 0) return esc(raw);
    return esc(raw.slice(0, i)) + '<mark>' + esc(raw.slice(i, i + q.length)) + '</mark>' + esc(raw.slice(i + q.length));
  }
  function pageText() {
    var main = document.querySelector('main') || document.body;
    return norm(main.innerText || main.textContent || '');
  }
  function countHits(hay, needle) {
    if (!needle) return 0;
    var n = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
    return n;
  }
  function pageTerms() {
    var hay = pageText(), list = [];
    terms.forEach(function (t) {
      var key = norm(t.k);
      if (key.length < 2 || /^[dlfxpner]$/.test(key)) return;
      var c = countHits(hay, key);
      if (c > 0) list.push({ t: t, c: c });
    });
    list.sort(function (x, y) { return y.c - x.c; });
    return list.slice(0, 8).map(function (x) { return x.t; });
  }
  var CORE = ['算子', 'GATE', 'MODULATE', 'ALIGN', 'RELINK', 'M-R-D-S', 'STR-R', 'S-P'];
  function fallbackTerms() {
    return CORE.map(function (k) {
      for (var i = 0; i < terms.length; i++) if (terms[i].k === k) return terms[i];
      return null;
    }).filter(Boolean);
  }
  var ENTRIES = [
    { t: 'PMFS · 元语言', u: 'pmfs/index.html' },
    { t: 'ETFS · 转译语言', u: 'etfs/index.html' },
    { t: '教材全文', u: 'textbook/index.html' },
    { t: '对比与学习', u: 'compare/index.html' },
    { t: '完整术语表', u: 'glossary/' }
  ];

  // ---- DOM ----
  var dock = document.createElement('aside');
  dock.className = 'gx-dock';
  dock.id = 'gxDock';
  dock.setAttribute('data-open', 'false');
  dock.setAttribute('aria-label', '全站检索');
  dock.innerHTML =
    '<button class="gx-tab" id="gxTab" type="button" aria-expanded="false" aria-controls="gxPanel" aria-label="全站检索">' +
      '<svg class="gx-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<circle class="gx-lens" cx="10.4" cy="10.4" r="6.3"></circle>' +
        '<path class="gx-handle" d="M15.2 15.2 19.8 19.8"></path>' +
      '</svg>' +
      '<span class="gx-sr">全站检索</span>' +
    '</button>' +
    '<div class="gx-panel" id="gxPanel" role="region" aria-label="全站检索面板">' +
      '<div class="gx-head">' +
        '<span class="gx-title">全站检索<span class="gx-move-note"> · 可拖动</span></span>' +
        '<kbd class="gx-kbd">⌘K</kbd>' +
        '<button class="gx-close" type="button" aria-label="收起">×</button>' +
      '</div>' +
      '<div class="gx-field">' +
        '<svg class="gx-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.4"></circle><path d="M12.8 12.8 17 17"></path></svg>' +
        '<input class="gx-search" type="search" autocomplete="off" spellcheck="false" ' +
          'placeholder="搜术语、页面、章节…" aria-label="全站检索" aria-controls="gxResults" aria-autocomplete="list">' +
      '</div>' +
      '<div class="gx-results" id="gxResults" role="listbox" aria-live="polite"></div>' +
      '<div class="gx-foot"><span class="gx-hint">↑↓ 选择 · ↵ 打开 · Esc 关闭</span>' +
        '<a class="gx-more" href="' + root + 'glossary/' + '">术语表 →</a></div>' +
    '</div>';
  document.body.appendChild(dock);

  var tab = dock.querySelector('.gx-tab');
  var panel = dock.querySelector('.gx-panel');
  var closeBtn = dock.querySelector('.gx-close');
  var search = dock.querySelector('.gx-search');
  var results = dock.querySelector('.gx-results');
  var hint = dock.querySelector('.gx-hint');
  var KEY = 'intre-gx-dock';
  var TOUCH = !!(window.matchMedia && (matchMedia('(hover:none)').matches || matchMedia('(max-width:560px)').matches));
  var HINT_IDLE = TOUCH ? '拖动标题可移位' : '↑↓ 选择 · ↵ 打开 · Esc 关闭';

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && typeof saved === 'object') return saved;
    } catch (e) { /* Storage may be unavailable. */ }
    return {};
  }
  function save(p) { var s = load(); for (var k in p) s[k] = p[k]; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  // ---- 检索 ----
  function scoreTerm(t, q) {
    var k = norm(t.k), a = norm(t.a), d = norm(t.d);
    if (k === q) return 120;
    if (k.indexOf(q) === 0) return 100;
    if (k.indexOf(q) >= 0) return 85;
    if (a.indexOf(q) >= 0) return 55;
    if (d.indexOf(q) >= 0) return 40;
    return 0;
  }
  function searchAll(q) {
    var out = { terms: [], pages: [], secs: [] };
    terms.forEach(function (t) {
      var s = scoreTerm(t, q);
      if (s) out.terms.push({ t: t, s: s });
    });
    out.terms.sort(function (a, b) { return b.s - a.s || a.t.k.length - b.t.k.length; });

    if (index) {
      index.pages.forEach(function (p) {
        var tt = norm(p.t), ss = norm(p.s);
        var s = 0;
        if (tt === q) s = 95;
        else if (tt.indexOf(q) === 0) s = 80;
        else if (tt.indexOf(q) >= 0) s = 65;
        else if (ss.indexOf(q) >= 0) s = 35;
        if (s) out.pages.push({ p: p, s: s });
      });
      out.pages.sort(function (a, b) { return b.s - a.s; });

      index.secs.forEach(function (x) {
        var h = norm(x.h), tx = norm(x.x);
        var s = 0;
        if (h === q) s = 90;
        else if (h.indexOf(q) >= 0) s = 70;
        else if (tx.indexOf(q) >= 0) s = 45 + Math.min(10, countHits(tx, q) * 2);
        if (s) out.secs.push({ x: x, s: s });
      });
      out.secs.sort(function (a, b) { return b.s - a.s; });
    }
    return out;
  }

  function secHref(x) {
    var url = root + x.u;
    if (x.a) return url + x.a;
    if (x.h) return url + '?gx=' + encodeURIComponent(x.h);
    return url;
  }

  // 无 id 的章节用 ?gx=标题 定位：落地页按标题文字滚动并短暂高亮。
  // 字体未就绪时前文塌缩、标题位置是错的，直接 scrollIntoView 会停在页首
  // （实测目标在 2000px 开外而 scrollY=0）。等 load＋fonts.ready ＋两帧后再滚，
  // 并保留页面上其他查询参数（只删 gx）。
  function jumpToHeading() {
    var m = /[?&]gx=([^&#]+)/.exec(location.search);
    if (!m) return;
    var rawGx = m[1].replace(/\+/g, ' ');
    var want;
    try {
      want = norm(decodeURIComponent(rawGx));
    } catch (err) {
      want = norm(rawGx);   // 非法百分号编码时退回原文，避免 URIError 让整段脚本中断
    }
    if (!want) return;
    var started = false;
    var go = function () {
      if (started) return;
      started = true;
      var hs = document.querySelectorAll('h1, h2, h3, h4');
      function titleOf(h) { return norm(h.textContent).replace(/\s/g, ''); }
      want = want.replace(/\s/g, '');
      var hit = null, i;
      for (i = 0; i < hs.length; i++) { if (titleOf(hs[i]) === want) { hit = hs[i]; break; } }
      if (!hit) for (i = 0; i < hs.length; i++) { if (titleOf(hs[i]).indexOf(want) >= 0) { hit = hs[i]; break; } }
      if (!hit) return;
      // 页面 CSS 若为 scroll-behavior:smooth，scrollIntoView 会进入平滑动画，
      // 紧随其后的 replaceState 会掐断动画弹回页首（实测 y 恒为 0）——
      // 滚动期间临时改回 auto，保证一步到位
      for (var node = hit.parentElement; node; node = node.parentElement) {
        if (node.tagName === 'DETAILS') node.open = true;
      }
      hit.classList.add('gx-hit');
      var html = document.documentElement;
      var prevBehavior = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      try { hit.scrollIntoView({ block: 'start' }); } catch (err) { hit.scrollIntoView(); }
      html.style.scrollBehavior = prevBehavior;
      setTimeout(function () { hit.classList.remove('gx-hit'); }, 2400);
      try {
        var u = new URL(location.href);
        u.searchParams.delete('gx');
        history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams : '') + u.hash);
      } catch (err) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e2) {} }
    };
    var scheduled = false;
    var schedule = function () {
      if (scheduled) return;
      scheduled = true;
      if (document.fonts && document.fonts.ready && document.fonts.status !== 'loaded') {
        document.fonts.ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(go); }); });
        setTimeout(go, 1500);   // fonts.ready 挂起也不放弃跳转
      } else {
        requestAnimationFrame(function () { requestAnimationFrame(go); });
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
  }

  function groupEl(title, count) {
    var g = document.createElement('div');
    g.className = 'gx-group';
    g.innerHTML = '<p class="gx-group-t">' + esc(title) + '<span>' + count + '</span></p>';
    return g;
  }
  function linkEl(href, cls) {
    var a = document.createElement('a');
    a.className = cls || 'gx-item';
    a.href = href;
    return a;
  }

  var flat = [];   // 键盘导航的条目
  function addItem(parent, a) {
    parent.appendChild(a);
    a.setAttribute('role', 'option');
    a.tabIndex = -1;
    flat.push(a);
  }

  function renderEmpty() {
    results.replaceChildren();
    results.scrollTop = 0;
    search.removeAttribute('aria-activedescendant');
    active = -1;
    flat = [];

    var g2 = groupEl('快捷入口', ENTRIES.length);
    var ul2 = document.createElement('ul'); ul2.className = 'gx-list';
    ENTRIES.forEach(function (e) {
      var li = document.createElement('li');
      var a = linkEl(root + e.u, 'gx-row gx-row-entry');
      a.innerHTML = '<span class="gx-entry">' + esc(e.t) + '</span><span class="gx-arrow">→</span>';
      addItem(li, a);
      ul2.appendChild(li);
    });
    g2.appendChild(ul2);
    results.appendChild(g2);

    var list = pageTerms();
    if (list.length < 4) list = Array.from(new Set(list.concat(fallbackTerms())));
    list = list.slice(0, 6);
    var g = groupEl('本页常用术语', list.length);
    var ul = document.createElement('ul'); ul.className = 'gx-list';
    list.forEach(function (t) {
      var li = document.createElement('li');
      var a = linkEl(root + 'glossary/?q=' + encodeURIComponent(t.k), 'gx-row');
      a.innerHTML = '<span class="gx-term">' + esc(t.k) + '</span>' +
        '<span class="gx-def">' + esc(trim(t.d || '', 88)) + '</span>';
      addItem(li, a);
      ul.appendChild(li);
    });
    g.appendChild(ul);
    results.appendChild(g);
    hint.textContent = HINT_IDLE;
    paintActive();
  }

  function renderSearch(q) {
    var r = searchAll(q);
    results.replaceChildren();
    results.scrollTop = 0;
    search.removeAttribute('aria-activedescendant');
    active = -1;
    flat = [];
    var total = r.terms.length + r.pages.length + r.secs.length;

    if (!total) {
      results.innerHTML = '<p class="gx-empty">没有匹配「' + esc(trim(q, 24)) + '」，换个词试试。</p>';
      hint.textContent = '索引已收录 ' + (index ? index.pages.length : 0) + ' 页 · ' + terms.length + ' 条术语';
      return;
    }

    if (r.terms.length) {
      var g = groupEl('术语', r.terms.length);
      var ul = document.createElement('ul'); ul.className = 'gx-list';
      r.terms.slice(0, 5).forEach(function (o) {
        var li = document.createElement('li');
        var a = linkEl(root + 'glossary/?q=' + encodeURIComponent(o.t.k), 'gx-row');
        a.innerHTML = '<span class="gx-term">' + hl(o.t.k, q) + '</span>' +
          '<span class="gx-def">' + hl(trim(o.t.d || '', 92), q) + '</span>';
        addItem(li, a); ul.appendChild(li);
      });
      g.appendChild(ul); results.appendChild(g);
    }

    if (r.pages.length) {
      var gp = groupEl('页面', r.pages.length);
      var ulp = document.createElement('ul'); ulp.className = 'gx-list';
      r.pages.slice(0, 4).forEach(function (o) {
        var li = document.createElement('li');
        var a = linkEl(root + o.p.u, 'gx-row gx-row-page');
        a.innerHTML = '<span class="gx-page-t">' + hl(o.p.t || o.p.u, q) + '</span>' +
          '<span class="gx-page-s">' + hl(trim(o.p.s || '', 72), q) + '</span>';
        addItem(li, a); ulp.appendChild(li);
      });
      gp.appendChild(ulp); results.appendChild(gp);
    }

    if (r.secs.length) {
      var gs = groupEl('章节', r.secs.length);
      var uls = document.createElement('ul'); uls.className = 'gx-list';
      r.secs.slice(0, 6).forEach(function (o) {
        var li = document.createElement('li');
        var a = linkEl(secHref(o.x), 'gx-row gx-row-sec');
        a.innerHTML = '<span class="gx-sec-h">' + hl(o.x.h || o.x.t, q) + '</span>' +
          '<span class="gx-sec-x">' + hl(trim(o.x.x, 84), q) + '</span>' +
          '<span class="gx-sec-p">' + esc(trim(o.x.t || o.x.u, 26)) + '</span>';
        addItem(li, a); uls.appendChild(li);
      });
      gs.appendChild(uls); results.appendChild(gs);
    }

    hint.textContent = '共 ' + total + ' 条 · ' + (TOUCH ? '点按打开' : '↑↓ 选择 · ↵ 打开');
    paintActive();
  }

  var active = -1;
  function paintActive() {
    flat.forEach(function (a, i) { a.classList.toggle('is-active', i === active); a.setAttribute('aria-selected', String(i === active)); });
    if (active >= 0 && flat[active]) {
      search.setAttribute('aria-activedescendant', 'gx-opt-' + active);
      flat[active].id = 'gx-opt-' + active;
      flat[active].scrollIntoView({ block: 'nearest' });
    } else {
      search.removeAttribute('aria-activedescendant');
    }
  }
  function moveActive(d) {
    if (!flat.length) return;
    active = active < 0 && d < 0 ? flat.length - 1 : (active + d + flat.length) % flat.length;
    paintActive();
  }

  var timer, composing = false, pendingEnter = false;
  function run() {
    var q = norm(search.value);
    if (!q) { renderEmpty(); fit(); return; }
    renderSearch(q);
    if (indexLoading) hint.textContent = '正在加载页面和章节…';
    if (indexFailed) {
      hint.textContent = '仅可搜索术语 · ';
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'gx-retry';
      retry.textContent = '重试加载';
      retry.onclick = function () { loadIndex(); run(); search.focus(); };
      hint.appendChild(retry);
    }
    if (pendingEnter && !indexLoading) {
      pendingEnter = false;
      if (flat.length && !indexFailed) flat[0].click();
    }
    fit();
  }
  search.addEventListener('compositionstart', function () { composing = true; });
  search.addEventListener('compositionend', function () { composing = false; scheduleSearch(); });
  function scheduleSearch() {
    pendingEnter = false;
    clearTimeout(timer);
    timer = setTimeout(function () { timer = null; run(); }, 70);
  }
  search.addEventListener('input', scheduleSearch);
  search.addEventListener('keydown', function (e) {
    if (composing || e.isComposing || e.keyCode === 229) return;
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    if (timer) { clearTimeout(timer); timer = null; run(); }
    if (e.key === 'Enter' && indexLoading && norm(search.value) && !flat.length) {
      e.preventDefault();
      pendingEnter = true;
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
    else if (e.key === 'Enter') {
      var a = active >= 0 ? flat[active] : flat[0];
      if (a) { e.preventDefault(); a.click(); }
    }
  });
  dock.addEventListener('click', function (e) {
    if (e.target.closest('a') && !e.metaKey && !e.ctrlKey && !e.shiftKey) setOpen(false, false);
  });
  results.addEventListener('mousemove', function (e) {
    var a = e.target.closest('.gx-row');
    if (!a) return;
    var i = flat.indexOf(a);
    if (i >= 0 && i !== active) { active = i; paintActive(); }
  });

  // ---- 开合 ----
  function setOpen(on, focus) {
    if (on) {
      document.querySelector('.site-nav .nav-toggle[aria-expanded=true]')?.click();
      document.querySelector('#toc-fab[aria-expanded=true]')?.click();
    }
    var wasClosed = dock.getAttribute('data-open') !== 'true';
    var tr = (on && wasClosed) ? dock.getBoundingClientRect() : null;
    dock.setAttribute('data-open', on ? 'true' : 'false');
    tab.setAttribute('aria-expanded', on ? 'true' : 'false');
    dock.style.transform = '';
    if (on) dock.classList.remove('gx-away');
    if (on) {
      // 拖过位置的浮标：让面板向左侧展开，右缘贴住图标，避免从图标往右顶出屏幕
      if (tr && dock.style.left && window.innerWidth > 760) {
        var w = Math.min(440, window.innerWidth * 0.94);
        place(tr.right - w, tr.top);
      }
      loadIndex();
      run();
    } else {
      pendingEnter = false;
      clearTimeout(timer);
      timer = null;
    }
    if (!on && window.innerWidth <= 760 && document.querySelector('.site-nav')) {
      ['left','right','top','bottom'].forEach(function (key) { dock.style[key] = ''; });
    }
    if (on && focus) search.focus({ preventScroll: true });
    if (window.innerWidth > 760) save({ open: on });
  }
  var viewport = window.visualViewport;
  function syncViewport() {
    if (!viewport || window.innerWidth > 760 || viewport.scale !== 1) return;
    dock.style.setProperty('--gx-visible', Math.max(160, viewport.height - 20) + 'px');
    dock.style.setProperty('--gx-bottom', Math.max(10, window.innerHeight - viewport.offsetTop - viewport.height + 10) + 'px');
  }
  viewport?.addEventListener('resize', syncViewport);
  viewport?.addEventListener('scroll', syncViewport);
  function fit() {
    syncViewport();
    if (!dock.offsetWidth || !dock.offsetHeight) return;   // 样式未生效时量尺是垃圾，不动作，等 load 后的 applySaved 兜底
    dock.style.transform = '';
    var r = dock.getBoundingClientRect();
    var dx = Math.min(0, window.innerWidth - 8 - r.right);
    var dy = Math.min(0, window.innerHeight - 8 - r.bottom);
    if (dx < 0 || dy < 0) dock.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }

  function place(left, top) {
    var w = dock.offsetWidth, h = dock.offsetHeight;
    if (!w || !h) return;   // 未样式化时不落位不落盘，等 cssReady 后的 applySaved 重做
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
    dock.style.left = left + 'px';
    dock.style.top = top + 'px';
    dock.style.right = 'auto';
    dock.style.bottom = 'auto';
    save({ left: left, top: top });
  }

  var s = load();
  function applySaved() {
    if (window.innerWidth <= 760 || typeof s.left !== 'number' || typeof s.top !== 'number') return;
    place(s.left, s.top);
    if (dock.getAttribute('data-open') === 'true') fit();
  }
  // 样式表是异步注入的：样式未生效时 fit/place 量到的都是文档流坐标，
  // 会把浮窗平移出视口（实测 y≈-8993px）。初始定位与开合恢复等样式就绪再做；
  // 就绪前整枚隐藏，避免未样式化的闪现。
  function whenCssReady(cb) {
    var link = document.getElementById('gxStyle');
    var done = function () {
      dock.style.visibility = '';
      requestAnimationFrame(function () { requestAnimationFrame(cb); });
    };
    if (!link) return done();
    if (link.sheet) return done();
    var fired = false;
    var once = function () { if (fired) return; fired = true; done(); };
    link.addEventListener('load', once);
    link.addEventListener('error', once);
    setTimeout(once, 1200);   // 兜底：样式异常也不永久挂起
  }
  dock.style.visibility = 'hidden';
  whenCssReady(function () {
    applySaved();
    setOpen(window.innerWidth > 760 && s.open === true, false);
  });
  function dismissNarrowSearch() {
    if (window.innerWidth <= 760 && dock.getAttribute('data-open') === 'true') setOpen(false, false);
  }
  document.addEventListener('pointerdown', function (event) {
    if (!dock.contains(event.target)) dismissNarrowSearch();
  }, true);
  window.addEventListener('pagehide', dismissNarrowSearch);
  window.addEventListener('load', applySaved);

  var shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
  dock.querySelector('.gx-kbd').textContent = shortcut;
  tab.title = document.querySelector('#searchOverlay') ? '全站检索' : '全站检索（' + shortcut + '）';

  var lastDragEnd = 0;
  tab.addEventListener('click', function (e) {
    if (e.detail && Date.now() - lastDragEnd < 320) { e.preventDefault(); return; }
    setOpen(dock.getAttribute('data-open') !== 'true', true);
  });
  closeBtn.addEventListener('click', function () { setOpen(false, false); tab.focus(); });

  // ---- 全局快捷键 ----
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || composing || document.querySelector('.intre-gate, dialog[open]')) return;
    var open = dock.getAttribute('data-open') === 'true';
    if (e.key === 'Escape' && open) { setOpen(false, false); tab.focus(); return; }
    // The comparison reader has its own full-text index and shortcut.
    if (!open && document.querySelector('#searchOverlay')) return;
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (open) { search.focus(); search.select(); } else setOpen(true, true);
      return;
    }
    if (e.key === '/' && !open) {
      var tag = (document.activeElement || {}).tagName || '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (document.activeElement || {}).isContentEditable) return;
      e.preventDefault();
      setOpen(true, true);
    }
  });

  // ---- 拖动：收起态整枚；展开态标题条 + 非交互空白（触摸仅标题条） ----
  var drag = null;
  function draggableFrom(target, pointerType) {
    var open = dock.getAttribute('data-open') === 'true';
    if (!open) return tab.contains(target) || target === tab;
    if (pointerType === 'touch') return !!target.closest('.gx-head') && !target.closest('button');
    if (target.closest('a, input, button, .gx-results')) return false;
    return true;
  }
  dock.addEventListener('pointerdown', function (e) {
    if (e.button != null && e.button !== 0) return;
    if (!draggableFrom(e.target, e.pointerType)) return;
    if (window.innerWidth <= 760 && document.querySelector('.site-nav') && dock.dataset.open === 'false') return;
    var isOpen = dock.getAttribute('data-open') === 'true';
    if (dock.style.transform) {
      var r0 = dock.getBoundingClientRect();
      dock.style.transform = '';
      place(r0.left, r0.top);
    }
    var r = dock.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, moved: false, id: e.pointerId, tab: !isOpen };
    try { dock.setPointerCapture(e.pointerId); } catch (err) {}
  });
  dock.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 5) return;
      drag.moved = true;
      dock.classList.add('gx-dragging');
      tab.classList.toggle('gx-dragging', drag.tab);
    }
    place(drag.l + dx, drag.t + dy);
    e.preventDefault();
  });
  function endDrag(e) {
    if (!drag) return;
    var moved = drag.moved, fromTab = drag.tab, wasOpen = dock.getAttribute('data-open') === 'true';
    drag = null;
    dock.classList.remove('gx-dragging');
    tab.classList.remove('gx-dragging');
    if (e && e.pointerId != null) { try { dock.releasePointerCapture(e.pointerId); } catch (err) {} }
    if (moved) {
      lastDragEnd = Date.now();
      if (wasOpen) fit();
    } else if (fromTab && !wasOpen && e.type !== 'pointercancel') {
      // 指针捕获后 click 的目标会变成 dock，标签的 click 收不到，这里按“轻点”处理
      lastDragEnd = Date.now();
      setOpen(true, true);
    }
  }
  dock.addEventListener('pointerup', endDrag);
  dock.addEventListener('pointercancel', endDrag);

  // 双击标题条 → 回到默认右下角
  dock.querySelector('.gx-head').addEventListener('dblclick', function (e) {
    if (e.target.closest('.gx-close')) return;
    ['left', 'top', 'right', 'bottom', 'transform'].forEach(function (k) { dock.style[k] = ''; });
    save({ left: null, top: null });
    if (dock.getAttribute('data-open') === 'true') fit();
  });

  // 键盘微调：标签聚焦后方向键移动（Shift 加速 48px）
  tab.addEventListener('keydown', function (e) {
    var map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    var d = map[e.key];
    if (!d || (window.innerWidth <= 760 && document.querySelector('.site-nav')) || dock.getAttribute('data-open') === 'true') return;
    var step = e.shiftKey ? 48 : 12;
    var r = dock.getBoundingClientRect();
    place(r.left + d[0] * step, r.top + d[1] * step);
    e.preventDefault();
  });

  // 视口变化后把浮窗拉回可视范围
  var rsT;
  window.addEventListener('resize', function () {
    clearTimeout(rsT);
    rsT = setTimeout(function () {
      if (window.innerWidth <= 760 && document.querySelector('.site-nav')) {
        ['left','right','top','bottom','transform'].forEach(function (key) { dock.style[key] = ''; });
        return;
      }
      if (dock.getAttribute('data-open') === 'true') { fit(); return; }
      if (window.innerWidth > 760) dock.classList.remove('gx-away');
      if (!dock.style.left) return;
      var r = dock.getBoundingClientRect();
      place(r.left, r.top);
    }, 120);
  });

  // 窄屏阅读时让位：向下滚动收起，回滚或到页底再出现（面板展开时不打扰）
  var lastY = window.pageYOffset || 0;
  var narrow = window.matchMedia ? matchMedia('(max-width:760px)') : { matches: false };
  window.addEventListener('scroll', function () {
    if (!narrow.matches || document.querySelector('.site-nav') || dock.getAttribute('data-open') === 'true' || dock.classList.contains('gx-dragging')) return;
    var y = window.pageYOffset || 0, dy = y - lastY;
    lastY = y;
    var atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 8;
    if (y < 140 || atEnd) { dock.classList.remove('gx-away'); return; }
    if (dy > 6) dock.classList.add('gx-away');
    else if (dy < -6) dock.classList.remove('gx-away');
  }, { passive: true });

  // 缩写与日期里的连字符不是断行点：A-B-C、2026-11-22 包成不可折行的片段，
  // 避免行尾断成「G-M- / A-R」或「2026-11- / 22」
  function keepHyphenTokens(rootEl) {
    if (!rootEl || !document.createTreeWalker) return;
    var src = '(?:[A-Z]{1,4}(?:-[A-Z0-9]{1,4}){1,4}|\\d{4}-\\d{1,2}-\\d{1,2})';
    var reTest = new RegExp(src);
    var re = new RegExp(src, 'g');
    var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null), node, nodes = [];
    while ((node = walker.nextNode())) {
      var p = node.parentNode;
      if (p && (p.closest('svg,button,dialog,.nw') || /^(SCRIPT|STYLE|CODE|PRE|KBD|TEXTAREA|svg)$/i.test(p.nodeName))) continue;
      if (reTest.test(node.nodeValue)) nodes.push(node);
    }
    nodes.forEach(function (n) {
      var text = n.nodeValue, last = 0, m, frag = document.createDocumentFragment();
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var sp = document.createElement('span');
        sp.className = 'nw';
        sp.textContent = m[0];
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (!last) return;
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }
  // Only touch article text, never injected controls, dialogs or archived markup.
  keepHyphenTokens(document.querySelector('main'));

  jumpToHeading();
})();
