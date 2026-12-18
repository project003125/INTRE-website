// Shared reading preference. Keep the original storage values across releases.
(() => {
    const root = document.documentElement;
    const domain = document.body.dataset.domain;
    if (domain !== 'carbon' && domain !== 'silicon') {
        root.dataset.theme = 'dark';
        return;
    }
    const colors = domain === 'silicon'
        ? { day: '#faf2ef', night: '#1d1016' }
        : { day: '#f5f7fb', night: '#0d1725' };
    const key = 'intre-paper';
    const meta = document.querySelector('meta[name="theme-color"]');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'reading-mode';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-label', '夜间模式');
    toggle.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <g class="mode-sun">
          <circle cx="12" cy="12" r="4.3" fill="currentColor" stroke="none"/>
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>
        </g>
        <g class="mode-moon" fill="currentColor" stroke="none">
          <path d="M11 2.6a9.5 9.5 0 1 0 10.4 11A8.2 8.2 0 0 1 11 2.6Z"/>
          <path d="M17 2l.95 3.05L21 6l-3.05.95L17 10l-.95-3.05L13 6l3.05-.95Z"/>
        </g>
      </svg>`;
    function read() {
        try { return localStorage.getItem(key); } catch { return null; }
    }
    function apply(value) {
        const night = value === 'dim';
        root.dataset.theme = night ? 'dark' : 'light';
        if (meta) meta.content = night ? colors.night : colors.day;
        toggle.setAttribute('aria-checked', String(night));
        return night ? 'dim' : 'day';
    }
    window.INTRE = window.INTRE || {};
    window.INTRE.setPaper = value => {
        const mode = apply(value);
        try { localStorage.setItem(key, mode); } catch { /* session-only mode */ }
        return mode;
    };
    toggle.addEventListener('click', () => {
        window.INTRE.setPaper(root.dataset.theme === 'dark' ? 'day' : 'dim');
    });
    apply(read());
    document.querySelector('.site-nav .nav-links')?.after(toggle);
    window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) apply(read());
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) apply(read());
    });
})();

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
