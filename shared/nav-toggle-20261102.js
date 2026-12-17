// ------------------------------------------------------------------
// 夜间模式开关（2026-11-01）
// 开关位：html[data-theme="light"|"dark"]；视觉规则在 components.css 末段。
// 默认日间；用户点选后写入 localStorage（intre-theme）覆盖默认值。
// ------------------------------------------------------------------
// ------------------------------------------------------------------
// 站点主题（2026-11-29 主理令）：只保留夜间模式；日夜切换开关整体取消。
// 开关位 html[data-theme="dark"] 恒设，不再注入 .theme-toggle，也不再读 localStorage 旧值
// （旧值若为 light 会把站点拉回浅色，故一律不读）。
// ------------------------------------------------------------------
(function() {
    'use strict';
    // 2026-12-01 主理令：碳基域改米白纸面（蓝骨架），硅基域仍锁夜间。
    // 两域共用本脚本，故按 body[data-domain] 分派主题位；无标记的旧页仍落夜间。
    var _d = document.body ? document.body.getAttribute('data-domain') : null;
    var _html = document.documentElement;
    _html.setAttribute('data-theme', _d === 'carbon' ? 'light' : 'dark');

    // 2026-12-02 主理令：碳基域「A1 白天 + B4 夜间」双档。
    // 夜间不是暗色版式，是把纸与墨整体调暗一档（html.dim，令牌在 domain-switch.css），
    // 所以组件规则一条不改。默认 A1（白天）——不再跟随系统外观，避免手机夜间模式一进来就是 B4；
    // 手动选择记在 localStorage(intre-paper)，导航条上的 A1/B4 胶囊由本文件注入（见 injectPaper）。
    if (_d !== 'carbon') return;
    var KEY = 'intre-paper';   // 'day' | 'dim'；默认 'day'
    function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function current() { return read() === 'dim' ? 'dim' : 'day'; }
    function syncButtons() {
        var btns = document.querySelectorAll('.paper-toggle [data-paper]');
        for (var i = 0; i < btns.length; i++) {
            var on = btns[i].getAttribute('data-paper') === current();
            btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
        }
    }
    function apply() {
        _html.classList.toggle('dim', current() === 'dim');
        syncButtons();
        syncThemeColor();
    }
    // 手机浏览器地址栏跟随纸色（日间 A1 / 夜间 B4），避免白条压着米黄纸
    function syncThemeColor() {
        var meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) return;
        meta.setAttribute('content', current() === 'dim' ? '#C9BCA3' : '#F4ECD8');
    }
    function injectPaper() {
        var nav = document.querySelector('.site-nav .nav-container');
        if (!nav || nav.querySelector('.paper-toggle')) { syncButtons(); return; }
        var wrap = document.createElement('div');
        wrap.className = 'paper-toggle';
        wrap.setAttribute('role', 'group');
        wrap.setAttribute('aria-label', '纸色：日间 / 夜间');
        // 只用图形：太阳＝日间，月牙＝夜间。文字留给 aria-label 与 tooltip（读屏照样读得到）。
        // 14px 下细描边会糊成一团，故日心与月牙用实心、只给太阳光芒留描边。
        var ICON_SUN = '<svg viewBox="0 0 24 24" class="pt-ico" aria-hidden="true" focusable="false">' +
            '<circle cx="12" cy="12" r="3.6" fill="currentColor"/>' +
            '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
            '<path d="M12 3.1v1.9M12 19v1.9M3.1 12h1.9M19 12h1.9M5.7 5.7l1.35 1.35M16.95 16.95l1.35 1.35M18.3 5.7l-1.35 1.35M7.05 16.95L5.7 18.3"/></g></svg>';
        var ICON_MOON = '<svg viewBox="0 0 24 24" class="pt-ico" aria-hidden="true" focusable="false">' +
            '<path d="M20.4 15A8.6 8.6 0 0 1 9 3.6 8.4 8.4 0 1 0 20.4 15z" fill="currentColor"/></svg>';
        wrap.innerHTML =
            '<button type="button" data-paper="day" aria-label="日间" title="日间 · A1 Kindle 米黄 #F4ECD8">' + ICON_SUN + '</button>' +
            '<button type="button" data-paper="dim" aria-label="夜间" title="夜间 · B4 褪光米黄 #C9BCA3">' + ICON_MOON + '</button>';
        wrap.addEventListener('click', function (e) {
            var b = e.target && e.target.closest ? e.target.closest('[data-paper]') : null;
            if (!b) return;
            window.INTRE.setPaper(b.getAttribute('data-paper'));
        });
        // 桌面：挂在导航条最右端（域名胶囊的 margin-right:auto 会把导航项推到右侧，
        // 胶囊紧随其后 = 右上角工具位）；窄屏靠 CSS order 挪到汉堡左边。
        var anchor = nav.querySelector('.nav-links') || nav.querySelector('.domain-switch') || nav.querySelector('.nav-logo');
        if (anchor && anchor.parentNode === nav) {
            nav.insertBefore(wrap, anchor.nextSibling);
        } else {
            nav.appendChild(wrap);
        }
        apply();
    }
    // 控制台可切换：INTRE.setPaper('day'|'dim')
    window.INTRE = window.INTRE || {};
    window.INTRE.setPaper = function (v) {
        try { localStorage.setItem(KEY, v === 'dim' ? 'dim' : 'day'); } catch (e) {}
        apply();
        return current();
    };
    apply();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectPaper);
    } else {
        injectPaper();
    }
})();
// 多页之间保持同步：另一个标签页改了纸色，本页跟着变
window.addEventListener('storage', function (e) {
    if (e && e.key === 'intre-paper' && document.body &&
        document.body.getAttribute('data-domain') === 'carbon') {
        document.documentElement.classList.toggle('dim', e.newValue === 'dim');
    }
});

// Shared navigation toggle script (M4)
// Replaces inline onclick handlers with accessible JS
// v2.4.3 — 断点回退 768px（P2-6a 修正：959px 导致平板横排导航折叠为汉堡菜单）
// v2.4.4 — 断点改 1080px：768–1080 横排导航折行后被导航高度裁掉（顶到 nav 上沿），
//          与 components.css 的遮罩/两行制规则保持同一条线
(function() {
    var MOBILE_MQ = '(max-width: 1080px)';
    function isMobile() {
        return window.matchMedia(MOBILE_MQ).matches;
    }

    function setMenuState(menu, button, isOpen) {
        menu.classList.toggle('open', isOpen);
        if (!isOpen) menu.querySelectorAll('details[open]').forEach(item => item.open = false);
        button.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        // 仅移动端管理 aria-hidden；桌面端导航恒可见，不设此属性
        if (isMobile()) {
            menu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        } else {
            menu.removeAttribute('aria-hidden');
        }
    }

    function getMenuItems(menu) {
        return Array.from(menu.querySelectorAll('summary, a')).filter(item => item.getClientRects().length);
    }

    function trapFocus(event, menu) {
        if (event.key !== 'Tab') return;
        var items = getMenuItems(menu);
        if (items.length === 0) return;

        var first = items[0];
        var last = items[items.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    document.addEventListener('DOMContentLoaded', function() {
        var toggles = document.querySelectorAll('.nav-toggle');
        toggles.forEach(function(button) {
            var menuId = button.getAttribute('aria-controls') || 'nav-menu';
            var menu = document.getElementById(menuId);
            if (!menu) return;

            // 不再设 role="menu" / role="menuitem"：
            // 导航链接使用原生 <nav> + <a> 语义即可，menu 角色要求方向键焦点协议

            // 初始化 aria-hidden：仅移动端
            setMenuState(menu, button, menu.classList.contains('open'));

            button.addEventListener('click', function(event) {
                event.stopPropagation();
                var opening = !menu.classList.contains('open');
                setMenuState(menu, button, opening);
                if (opening && isMobile()) {
                    var items = getMenuItems(menu);
                    if (items.length > 0) items[0].focus();
                }
            });

            menu.addEventListener('click', function(event) {
                if (event.target && event.target.closest('a')) {
                    setMenuState(menu, button, false);
                }
            });

            document.addEventListener('keydown', function(event) {
                if (event.key === 'Escape' && menu.classList.contains('open')) {
                    setMenuState(menu, button, false);
                    button.focus();
                }
                if (menu.classList.contains('open')) {
                    trapFocus(event, menu);
                }
            });

            document.addEventListener('click', function(event) {
                if (!menu.classList.contains('open')) return;
                if (menu.contains(event.target) || button.contains(event.target)) return;
                setMenuState(menu, button, false);
            });
        });

        // 视口切换时清理：从移动端切到桌面端，移除 aria-hidden
        window.matchMedia(MOBILE_MQ).addEventListener('change', function() {
            if (!isMobile()) {
                toggles.forEach(function(button) {
                    var menuId = button.getAttribute('aria-controls') || 'nav-menu';
                    var menu = document.getElementById(menuId);
                    if (menu) {
                        menu.removeAttribute('aria-hidden');
                        menu.classList.remove('open');
                        button.setAttribute('aria-expanded', 'false');
                    }
                });
            }
        });
    });
})();

// ------------------------------------------------------------------
// v2.5 顶部阅读进度条（rAF 节流；纯装饰性读数，无障碍中性）
// 样式在 shared/components.css 的 .scroll-progress；无 JS 时不渲染。
// ------------------------------------------------------------------
(function() {
    'use strict';
    if (!document.body) return;
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    var ticking = false;
    function update() {
        ticking = false;
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = 'scaleX(' + p + ')';
    }
    window.addEventListener('scroll', function() {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(update);
        }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
})();

// ------------------------------------------------------------------
// v2.5.1 移动端表格滑动提示：仅当 .table-responsive 实际横向溢出时
// 标注 .is-scrollable（配合 components.css 的条件显示），resize 时复扫。
// ------------------------------------------------------------------
(function() {
    'use strict';
    function scan() {
        var els = document.querySelectorAll('.table-responsive');
        for (var i = 0; i < els.length; i++) {
            var el = els[i];
            var scrollable = el.scrollWidth - el.clientWidth > 4;
            el.classList.toggle('is-scrollable', scrollable);
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scan);
    } else {
        scan();
    }
    window.addEventListener('resize', scan);
    // 字体晚到／转屏后溢出状态会变，补 load 与 orientationchange 复扫，提示不失真
    window.addEventListener('load', scan);
    window.addEventListener('orientationchange', scan);
})();

// Group the six carbon research links while preserving their original URLs.
(() => {
 const nav=document.querySelector('.site-nav .nav-links');
 if(!nav)return;
 const links=Array.from(nav.querySelectorAll(':scope > a')).slice(0,6);
 if(links.map(a=>a.textContent.trim()).join(' ')!=='PMFS PSCE UPLP UNIP UBMP REVER')return;
   const menu=document.createElement('details');
   menu.className='research-menu';
   menu.innerHTML='<summary>研究模块</summary><div></div>';
   const names=['状态语法','仿真引擎','语义端口','神经端口','行为端口','伦理护栏'];
   links.forEach((a,i)=>{
     const desc=document.createElement('span');desc.textContent=names[i];a.append(desc);menu.lastChild.append(a);
   });
   if(menu.querySelector('a.active'))menu.firstChild.className='active';
   nav.prepend(menu);
   document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
   document.addEventListener('focusin',e=>{if(!menu.contains(e.target))menu.open=false});
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&menu.open){menu.open=false;menu.firstChild.focus();e.stopImmediatePropagation()}
   },true);
 })();
