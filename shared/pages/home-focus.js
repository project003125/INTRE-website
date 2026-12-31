// Enhance the desktop navigation only. Mobile keeps its direct module grid.
(() => {
  const nav = document.querySelector('.site-nav .nav-links');
  if (!nav) return;
  const wide = matchMedia('(min-width:1081px)');
  const modules = [...nav.querySelectorAll(':scope > a[data-module]')];
  const resources = [...nav.children].filter(a => ['downloads/', 'glossary/'].includes(a.getAttribute('href')));
  const groups = [];

  function group(label, links) {
    if (!links.length) return;
    const details = document.createElement('details');
    details.className = 'home-menu';
    const summary = document.createElement('summary');
    summary.textContent = label;
    const list = document.createElement('div');
    links[0].before(details);
    details.append(summary, list);
    list.append(...links);
    groups.push(details);
    details.addEventListener('toggle', () => {
      if (details.open) closeOthers(details);
    });
    details.addEventListener('focusout', event => {
      if (event.relatedTarget && !details.contains(event.relatedTarget)) details.open = false;
    });
    details.addEventListener('keydown', event => {
      if (event.key === 'Escape' && details.open) {
        event.preventDefault();
        details.open = false;
        summary.focus();
      }
    });
  }

  function closeOthers(current) {
    for (const menu of groups) if (menu !== current) menu.open = false;
  }
  function layout() {
    if (wide.matches) {
      group('研究体系', modules);
      group('资源', resources);
    } else {
      for (const menu of groups) menu.replaceWith(...menu.querySelectorAll('a'));
      groups.length = 0;
    }
  }
  document.addEventListener('click', event => closeOthers(event.target.closest('.home-menu')));
  wide.addEventListener('change', layout);
  layout();
})();
