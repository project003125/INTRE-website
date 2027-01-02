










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
