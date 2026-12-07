// ------------------------------------------------------------------
// 【已停用 · 2026-12-07】本站 0 个页面引用本文件，现行版本是 shared/nav-toggle-20261102.js
// （含纸色双档 html.dim 与 A1/B4 胶囊注入）。本文件仅留档，勿再挂到页面。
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
    document.documentElement.setAttribute('data-theme', _d === 'carbon' ? 'light' : 'dark');
})();

// Shared navigation toggle script (M4)
// Replaces inline onclick handlers with accessible JS
// v2.4.3 — 断点回退 768px（P2-6a 修正：959px 导致平板横排导航折叠为汉堡菜单）
(function() {
    var MOBILE_MQ = '(max-width: 768px)';
    function isMobile() {
        return window.matchMedia(MOBILE_MQ).matches;
    }

    function setMenuState(menu, button, isOpen) {
        menu.classList.toggle('open', isOpen);
        button.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        // 仅移动端管理 aria-hidden；桌面端导航恒可见，不设此属性
        if (isMobile()) {
            menu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        } else {
            menu.removeAttribute('aria-hidden');
        }
    }

    function getMenuItems(menu) {
        return Array.from(menu.querySelectorAll('a'));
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
