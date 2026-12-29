// Preserve a shareable topic even if the essay is opened in another tab.
(() => {
  const topic = new URLSearchParams(location.search).get('from');
  const route = /^topic-[1-9]\d*$/.test(topic) ? '#' + topic : '#contents';
  const key = 'intre.statement.';
  for (const link of document.querySelectorAll('[data-collection], .site-nav a.active[href="./"]')) {
    link.href = './' + route;
    link.addEventListener('click', e => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      try {
        const pos = JSON.parse(sessionStorage.getItem(key + 'position'));
        if (pos?.path === location.pathname && route === (pos.id === '0' ? '#contents' : '#topic-' + pos.id)) {
          sessionStorage.setItem(key + 'return', JSON.stringify({...pos, route}));
        }
      } catch {}
    });
  }
})();
