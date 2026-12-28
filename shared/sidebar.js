/**
 * INTRE Textbook Sidebar Navigation Component
 * Provides: left chapter sidebar, mobile drawer, breadcrumb
 * Depends on: brand.css design tokens
 */
(function () {
  'use strict';

  /* ================================================================
     Chapter Data
     [section, filename, shortTitle]
     ================================================================ */
  var CHAPTERS = [
    ['第一篇 范式与合法性', 'ch01.html', '1 双范式总览'],
    ['第一篇 范式与合法性', 'ch02.html', '2 三层定位'],
    ['第一篇 范式与合法性', 'ch03.html', '3 框架总览'],
    ['第一篇 范式与合法性', 'ch04.html', '4 范式边界'],
    ['第二篇 状态与操作语法', 'ch05.html', '5 状态坐标系'],
    ['第二篇 状态与操作语法', 'ch06.html', '6 观测与测量'],
    ['第二篇 状态与操作语法', 'ch07.html', '7 环境与动力学'],
    ['第二篇 状态与操作语法', 'ch08.html', '8 G-M-A-R'],
    ['第二篇 状态与操作语法', 'ch09.html', '9 D-R-S 序列'],
    ['第二篇 状态与操作语法', 'ch10.html', '10 流派与空位'],
    ['第三篇 本体与感知', 'ch11.html', '11 PMFS'],
    ['第三篇 本体与感知', 'ch12.html', '12 PSCE 总览'],
    ['第三篇 本体与感知', 'ch13.html', '13 语义感知'],
    ['第三篇 本体与感知', 'ch14.html', '14 行为测量'],
    ['第三篇 本体与感知', 'ch15.html', '15 神经接口'],
    ['第四篇 计算引擎', 'ch16.html', '16 L2 状态估计'],
    ['第四篇 计算引擎', 'ch17.html', '17 L3 动力学'],
    ['第四篇 计算引擎', 'ch18.html', '18 L4 规划'],
    ['第四篇 计算引擎', 'ch19.html', '19 L5 执行'],
    ['第四篇 计算引擎', 'ch20.html', '20 临床走查'],
    ['第五篇 对接、伦理与跨学科', 'ch21.html', '21 神经对接'],
    ['第五篇 对接、伦理与跨学科', 'ch22.html', '22 REVER'],
    ['第五篇 对接、伦理与跨学科', 'ch23.html', '23 心理 AI 与学科'],
    ['第六篇 方法学与未来', 'ch24.html', '24 研究方法'],
    ['第六篇 方法学与未来', 'ch25.html', '25 未来方向'],
    ['附录', 'app-a.html', 'A 42子维度'],
    ['附录', 'app-b.html', 'B G-M-A-R速查'],
    ['附录', 'app-c.html', 'C PSCE 六级速查'],
    ['附录', 'app-d.html', 'D REVER审计'],
    ['附录', 'app-e.html', 'E 流派映射'],
    ['附录', 'app-f.html', 'F 逻辑指纹'],
    ['附录', 'app-g.html', 'G 术语对照'],
    ['附录', 'app-h.html', 'H 替代与压力测试'],
    ['附录', 'app-i.html', 'I 家教案例'],
    ['附录', 'app-j.html', 'J PCUI规范'],
    ['附录', 'app-k.html', 'K PSA依赖'],
    ['附录', 'app-l.html', 'L 架构速查'],
    ['附录', 'app-m.html', 'M 数学速成'],
    ['附录', 'app-n.html', 'N 概念速查'],
    ['附录', 'app-o.html', 'O 双范式对照'],
    ['附录', 'app-p.html', 'P 参数台账'],
    ['附录', 'app-q.html', 'Q 端口映射']
  ];

  /* ================================================================
     Helpers
     ================================================================ */
  function getCurrentPage() {
    var path = window.location.pathname;
    var file = path.split('/').pop() || 'ch01.html';
    return file.split('?')[0]; // strip query string
  }

  function findChapter(file) {
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (CHAPTERS[i][1] === file) return CHAPTERS[i];
    }
    return null;
  }

  /* ================================================================
     Auto-hide button on scroll
     Hides button when scrolling down, shows when scrolling up.
     ================================================================ */
  function autoHideOnScroll(btn) {
    if (!btn) return;
    var lastScrollY = 0;
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var currentY = window.pageYOffset || document.documentElement.scrollTop;
        if (currentY > 400) {
          if (currentY > lastScrollY + 10) {
            btn.classList.add('btn-hidden');
          } else if (currentY < lastScrollY - 10) {
            btn.classList.remove('btn-hidden');
          }
        } else {
          btn.classList.remove('btn-hidden');
        }
        lastScrollY = currentY;
        ticking = false;
      });
    }, { passive: true });
  }

  /* ================================================================
     Desktop Sidebar (left, chapter navigation)
     Fixed position, 264px, visible at >= 1200px.
     Hidden below 1200px (mobile uses the bottom drawer).
     ================================================================ */
  function chapterCode(shortTitle, isAppendix) {
    var raw = shortTitle.split(' ')[0];
    if (isAppendix) return raw;
    return raw.length < 2 ? '0' + raw : raw;
  }

  function chapterLabel(shortTitle) {
    var parts = shortTitle.split(' ');
    return parts.slice(1).join(' ');
  }

  function buildChapterSidebar() {
    var currentPage = getCurrentPage();

    var nav = document.createElement('nav');
    nav.className = 'textbook-sidebar';
    nav.id = 'chapterNav';
    nav.setAttribute('aria-label', '章节目录');

    var chapterCount = CHAPTERS.filter(function (ch) { return !ch[1].startsWith('app-'); }).length;
    var appendixCount = CHAPTERS.length - chapterCount;

    var head = document.createElement('div');
    head.className = 'textbook-sidebar-head';
    head.innerHTML = '<div class="ts-eyebrow">INTRE · 导论教材</div>' +
      '<div class="ts-title">功能状态心理学</div>' +
      '<div class="ts-sub">' + chapterCount + ' 章正文 · ' + appendixCount + ' 篇附录</div>';
    nav.appendChild(head);

    var list = document.createElement('div');
    list.className = 'chapter-nav-list';

    var lastSection = '';
    CHAPTERS.forEach(function (ch) {
      // Section header
      if (ch[0] !== lastSection) {
        lastSection = ch[0];
        var sec = document.createElement('div');
        sec.className = 'chapter-nav-section';
        sec.setAttribute('role', 'presentation');
        sec.textContent = lastSection;
        list.appendChild(sec);
      }

      // Chapter link
      var a = document.createElement('a');
      a.className = 'chapter-nav-link';
      if (ch[1] === currentPage) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      a.href = ch[1];
      a.innerHTML = '<span class="chapter-nav-code">' + chapterCode(ch[2], ch[1].startsWith('app-')) +
        '</span><span class="chapter-nav-text">' + chapterLabel(ch[2]) + '</span>';
      list.appendChild(a);
    });

    nav.appendChild(list);
    document.body.insertBefore(nav, document.body.firstChild);
    function revealChapter() {
      var current = nav.querySelector('[aria-current="page"]');
      if (!current || !nav.clientHeight) return;
      var top = current.getBoundingClientRect().top - nav.getBoundingClientRect().top;
      if (top < 0 || top + current.offsetHeight > nav.clientHeight) {
        nav.scrollTop += top - nav.clientHeight / 2;
      }
    }
    revealChapter();
    window.matchMedia('(min-width: 1200px)').addEventListener('change', revealChapter);
  }

  /* ================================================================
     Mobile Drawer (bottom sheet)
     Open from the chapter header.
     Bottom sheet with chapter list.
     Closes on selection or outside click.
     ================================================================ */
  function buildMobileDrawer() {
    var currentPage = getCurrentPage();

    // Overlay
    var overlay = document.createElement('div');
    overlay.className = 'textbook-sidebar-overlay';
    overlay.id = 'sidebarOverlay';

    // Drawer
    var drawer = document.createElement('div');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.inert = true;
    drawer.className = 'textbook-sidebar-drawer';
    drawer.id = 'sidebarDrawer';
    drawer.setAttribute('aria-label', '章节目录');

    // Drag handle
    var handle = document.createElement('div');
    handle.className = 'textbook-sidebar-handle';
    drawer.appendChild(handle);

    // Header
    var header = document.createElement('div');
    header.className = 'textbook-sidebar-drawer-header';
    var title = document.createElement('span');
    title.className = 'textbook-sidebar-drawer-title';
    title.textContent = '章节目录';
    var closeBtn = document.createElement('button');
    closeBtn.className = 'textbook-sidebar-close';
    closeBtn.setAttribute('aria-label', '关闭目录');
    closeBtn.innerHTML = '&times;';
    header.appendChild(title);
    header.appendChild(closeBtn);
    drawer.appendChild(header);

    // Chapter list
    var list = document.createElement('div');
    list.className = 'textbook-sidebar-drawer-list';

    var lastSection = '';
    CHAPTERS.forEach(function (ch) {
      if (ch[0] !== lastSection) {
        lastSection = ch[0];
        var sec = document.createElement('div');
        sec.className = 'textbook-sidebar-drawer-section';
        sec.textContent = lastSection;
        list.appendChild(sec);
      }

      var a = document.createElement('a');
      a.className = 'textbook-sidebar-drawer-link';
      if (ch[1] === currentPage) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      a.href = ch[1];
      a.innerHTML = '<span class="chapter-nav-code">' + chapterCode(ch[2], ch[1].startsWith('app-')) +
        '</span><span class="chapter-nav-text">' + chapterLabel(ch[2]) + '</span>';
      a.addEventListener('click', closeDrawer);
      list.appendChild(a);
    });

    drawer.appendChild(list);

    // Chapter picker
    var fab = document.createElement('button');
    fab.className = 'textbook-sidebar-toggle';
    fab.id = 'sidebarToggle';
    fab.setAttribute('aria-label', '打开章节目录');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'sidebarDrawer');
    fab.innerHTML = '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4.6C8.6 3.6 6.8 3.1 5 3.1H3.4v12.2H5c1.8 0 3.6.5 5 1.5 1.4-1 3.2-1.5 5-1.5h1.6V3.1H15c-1.8 0-3.6.5-5 1.5Z" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M10 4.6v12.2" stroke="currentColor" stroke-width="1.25"/></svg><span class="textbook-sidebar-toggle-label">全书章节</span>';

    // Append to body
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);
    var bar = document.querySelector('.page-header-inner');
    (bar || document.body).appendChild(fab);

    // Event handlers
    function openDrawer() {
      drawer.inert = false;
      drawer.classList.add('open');
      overlay.classList.add('show');
      fab.setAttribute('aria-expanded', 'true');
      document.body.classList.add('sidebar-open');

      var activeLink = drawer.querySelector('[aria-current="page"]');
      if (activeLink) drawer.scrollTop = activeLink.offsetTop - drawer.clientHeight / 2;
      (activeLink || closeBtn).focus({ preventScroll: true });
    }

    function closeDrawer() {
      drawer.inert = true;
      drawer.classList.remove('open');
      overlay.classList.remove('show');
      fab.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('sidebar-open');
      fab.focus({ preventScroll: true });
    }

    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
      }
      if (e.key !== 'Tab') return;
      var last = list.lastElementChild;
      if (e.shiftKey && e.target === closeBtn) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault();
        closeBtn.focus();
      }
    });
    window.matchMedia('(min-width: 1200px)').addEventListener('change', function (e) {
      if (e.matches && drawer.classList.contains('open')) closeDrawer();
    });

    fab.addEventListener('click', function () {
      if (drawer.classList.contains('open')) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    closeBtn.addEventListener('click', closeDrawer);
    overlay.addEventListener('click', closeDrawer);

  }

  /* ================================================================
     Breadcrumb Navigation
     Adds breadcrumb at top of chapter pages: 教材 > 第N章 标题
     ================================================================ */
  function buildBreadcrumb() {
    var currentPage = getCurrentPage();
    var chapter = findChapter(currentPage);
    if (!chapter) return;

    // Extract chapter number and title from shortTitle like "1 范式演变"
    var parts = chapter[2].split(' ');
    var num = parts[0];
    var title = parts.slice(1).join(' ');

    // Determine prefix: chapters use "第N章", appendices use the letter
    var isAppendix = currentPage.startsWith('app-');
    var chapterLabel = isAppendix ? '附录 ' + num : '第' + num + '章';

    var nav = document.createElement('nav');
    nav.className = 'breadcrumb';
    nav.setAttribute('aria-label', '面包屑导航');

    var ol = document.createElement('ol');
    ol.className = 'breadcrumb-list';

    // Home
    var liHome = document.createElement('li');
    liHome.className = 'breadcrumb-item';
    var aHome = document.createElement('a');
    aHome.href = '../';
    aHome.textContent = '首页';
    liHome.appendChild(aHome);
    ol.appendChild(liHome);

    // Textbook
    var liTextbook = document.createElement('li');
    liTextbook.className = 'breadcrumb-item';
    var aTextbook = document.createElement('a');
    aTextbook.href = 'index.html';
    aTextbook.textContent = '教材';
    liTextbook.appendChild(aTextbook);
    ol.appendChild(liTextbook);

    // Current chapter
    var liCurrent = document.createElement('li');
    liCurrent.className = 'breadcrumb-item breadcrumb-current';
    liCurrent.setAttribute('aria-current', 'page');
    liCurrent.textContent = chapterLabel + ' ' + title;
    ol.appendChild(liCurrent);

    nav.appendChild(ol);

    // Insert after the nav bar, before page-header
    var pageHeader = document.querySelector('.page-header');
    if (pageHeader) {
      pageHeader.parentNode.insertBefore(nav, pageHeader);
    } else {
      // Fallback: insert after the main nav
      var mainNav = document.querySelector('nav:not(.textbook-sidebar):not(.toc-sidebar--left)');
      if (mainNav && mainNav.nextSibling) {
        mainNav.parentNode.insertBefore(nav, mainNav.nextSibling);
      }
    }
  }

  /* ================================================================
     Page TOC Sidebar (right panel — per-page headings)
     Built from H2/H3 in .textbook-content
     ================================================================ */
  function buildPageToc() {
    var sidebar = document.getElementById('tocSidebar');
    var toggleBtn = document.getElementById('tocToggleBtn');
    var closeBtn = document.getElementById('tocCloseBtn');
    var overlay = document.getElementById('tocOverlay');
    var list = document.getElementById('tocSidebarList');

    if (!sidebar || !list) return;

    function isDesktop() { return window.innerWidth >= 960; }

    var headings = document.querySelectorAll('.textbook-content h2, .textbook-content h3');

    // Page-level heading block (mirrors the chapter sidebar head)
    var pageLabel = document.querySelector('.page-label');
    var head = document.createElement('div');
    head.className = 'toc-side-head';
    head.innerHTML = '<div class="toc-eyebrow">本页</div>' +
      '<div class="toc-side-title">' + (getCurrentPage().startsWith('app-') ? '附录目录' : '本章目录') + '</div>' +
      '<div class="toc-side-sub">' + (pageLabel ? pageLabel.textContent.trim() + ' · ' : '') +
      headings.length + ' 节</div>';
    sidebar.insertBefore(head, list);

    headings.forEach(function (h, i) {
      var id = 's' + i;
      if (!h.id) h.id = id;
      var link = document.createElement('a');
      link.href = '#' + h.id;
      link.className = 'toc-item';
      if (h.tagName === 'H2') link.classList.add('toc-h2');
      var full = h.textContent.trim();
      var numbered = full.match(/^((?:\d+|[A-Q])\.\d+(?:\.\d+)*)\s+(.+)$/);
      link.title = full;
      link.setAttribute('aria-label', full);
      if (numbered) {
        var code = document.createElement('b');
        code.textContent = numbered[1];
        link.appendChild(code);
        var label = document.createElement('span');
        var shortName = numbered[2].split('：')[0];
        label.textContent = h.dataset.toc || (shortName.length >= 3 ? shortName : numbered[2]);
        link.appendChild(label);
        if (h.firstChild.nodeType === Node.TEXT_NODE && h.firstChild.data.startsWith(numbered[1])) {
          var number = document.createElement('span');
          number.className = 'section-no';
          number.textContent = numbered[1];
          h.firstChild.deleteData(0, numbered[1].length);
          h.prepend(number);
        }
      } else {
        link.textContent = full;
      }
      link.onclick = function (e) {
        e.preventDefault();
        document.getElementById(h.id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        if (!isDesktop()) closeToc();
      };
      list.appendChild(link);
    });

    function openToc() {
      sidebar.classList.add('open');
      if (isDesktop()) return;
      if (overlay) overlay.classList.add('show');
      document.body.classList.add('toc-open');
      if (toggleBtn) {
        toggleBtn.classList.add('is-open');
        toggleBtn.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i> 关闭';
      }
      // Scroll active link into view
      var activeLink = sidebar.querySelector('.toc-item.active');
      if (activeLink) {
        setTimeout(function() { activeLink.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }, 100);
      }
    }

    function closeToc() {
      sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('show');
      document.body.classList.remove('toc-open');
      if (toggleBtn) {
        toggleBtn.classList.remove('is-open');
        toggleBtn.innerHTML = '<i class="fas fa-list" aria-hidden="true"></i> 目录';
      }
    }

    if (toggleBtn) toggleBtn.onclick = function () {
      if (sidebar.classList.contains('open')) closeToc(); else openToc();
    };
    if (closeBtn) closeBtn.onclick = closeToc;
    if (overlay) overlay.onclick = closeToc;

    // 移动端滚动时自动收起目录浮动按钮（桌面按钮隐藏，监听无副作用）
    if (toggleBtn) autoHideOnScroll(toggleBtn);

    // Swipe down to close on mobile
    var touchStartY = 0;
    var touchCurrentY = 0;
    sidebar.addEventListener('touchstart', function(e) {
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    sidebar.addEventListener('touchmove', function(e) {
      touchCurrentY = e.touches[0].clientY;
      if (isDesktop()) return;
      var diff = touchCurrentY - touchStartY;
      if (diff > 0) {
        sidebar.style.transform = 'translateY(' + diff + 'px)';
      }
    }, { passive: true });
    sidebar.addEventListener('touchend', function() {
      if (isDesktop()) return;
      var diff = touchCurrentY - touchStartY;
      if (diff > 80) {
        closeToc();
      }
      sidebar.style.transform = '';
      touchStartY = 0;
      touchCurrentY = 0;
    }, { passive: true });

    // Escape key to close
    document.addEventListener('keydown', function(e) {
      if (!isDesktop() && e.key === 'Escape' && sidebar.classList.contains('open')) {
        closeToc();
        if (toggleBtn) toggleBtn.focus();
      }
    });

    // Auto-open on desktop (toggle button is hidden at ≥960px)
    if (isDesktop()) openToc();

    // React to viewport resize across the 960px breakpoint
    var wasDesktop = isDesktop();
    window.addEventListener('resize', function () {
      var nowDesktop = isDesktop();
      if (nowDesktop && !wasDesktop) { closeToc(); openToc(); wasDesktop = true; }
      else if (!nowDesktop && wasDesktop) { closeToc(); wasDesktop = false; }
    });

    // A heading above the viewport is still current until the next section begins.
    var current, pending;
    function updateSection() {
      pending = false;
      var index = 0;
      headings.forEach(function (h, i) {
        if (h.getBoundingClientRect().top <= 120) index = i;
      });
      var next = list.children[index];
      if (!next || next === current) return;
      if (current) {
        current.classList.remove('active');
        current.removeAttribute('aria-current');
      }
      current = next;
      current.classList.add('active');
      current.setAttribute('aria-current', 'location');
    }
    function scheduleUpdate() {
      if (!pending) requestAnimationFrame(updateSection);
      pending = true;
    }
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    updateSection();
  }

  /* ================================================================
     Init
     ================================================================ */
  function init() {
    document.body.classList.add('book-reader');
    buildChapterSidebar();
    buildMobileDrawer();
    buildBreadcrumb();
    buildPageToc();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
