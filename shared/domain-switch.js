/* ============================================================================
   shared/domain-switch.js — 双域标记（v2 静态胶囊版 · 2026-12-01）
   归属：27 号工程 INSP；依据 DR-2026-09-21-27-INSP-004。

   v1 由本脚本在 DOMContentLoaded 后向 .site-nav 注入切换胶囊——首帧后插控件
   造成两处跨页跳动：移动端胶囊独占一行把顶栏撑高、桌面端胶囊凭空出现。
   v2 起胶囊静态化进 69 个带 .site-nav 的页面（首帧即在，零位移），
   本脚本只剩两件不碰布局的事：
   ① 给 body 打 data-domain（components.css 硅基域正文配色选择器依赖）；
   ② 兜底校正静态胶囊的 aria-current（防个别旧副本页漏标）。
   ============================================================================ */
(function () {
  'use strict';

  var CARBON = '碳基 · 心理科学域';
  var SILICON = '硅基 · 人工智能域';

  function isSiliconPath() {
    return /(^|\/)silicon(\/|$)/.test(location.pathname.replace(/\/index\.html$/, ''));
  }

  function init() {
    var domain = isSiliconPath() ? 'silicon' : 'carbon';
    document.body.setAttribute('data-domain', domain);

    var current = domain === 'silicon' ? SILICON : CARBON;
    var links = document.querySelectorAll('.domain-switch a');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.getAttribute('aria-label') === current) {
        a.setAttribute('aria-current', 'page');
      } else if (a.getAttribute('aria-current') === 'page') {
        a.removeAttribute('aria-current');
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
