// Reader furniture only. sidebar.js owns chapter data and section anchors.
(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const title = document.querySelector('.chapter-title');
    const bar = document.querySelector('.page-header-inner');
    const trail = document.querySelector('.breadcrumb');
    if (!title || !bar || !trail) return;

    // Keep the full chapter title as one accessible heading.
    const prefix = title.textContent.match(/^(第\d+章|附录[A-Q])\s/);
    if (prefix && title.firstChild.nodeType === Node.TEXT_NODE && title.firstChild.data.startsWith(prefix[0])) {
      const label = document.createElement('span');
      label.className = 'folio-label';
      label.textContent = prefix[0];
      title.firstChild.deleteData(0, prefix[0].length);
      // Keep the two halves of a short title together when the line wraps.
      if (title.childNodes.length === 1 && title.textContent.includes('：')) {
        const rest = title.firstChild.splitText(title.textContent.indexOf('：') + 1);
        const unit = document.createElement('span');
        unit.className = 'folio-unit';
        title.append(unit);
        unit.append(rest);
      }
      title.prepend(label);
    }

    const wide = matchMedia('(min-width:960px)');
    function placeTrail() {
      if (wide.matches) bar.prepend(trail);
      else bar.parentElement.before(trail);
    }
    placeTrail();
    wide.addEventListener('change', placeTrail);

    // Reuse the complete section names; the narrow header only abbreviates the trigger.
    const links = [...document.querySelectorAll('#tocSidebarList a')];
    if (!links.length) return;
    const sections = links.map(link => document.getElementById(link.hash.slice(1)));
    const picker = window.IntreIndex({
      host:bar, name:'本页目录', kind:'sections',
      items:links.map(a => {
        const label = a.title || a.textContent.trim();
        const parts = label.match(/^((?:[A-Q]|\d+)(?:\.\d+)+)\s+(.+)$/);
        return {href:a.hash, code:parts ? parts[1] : '·',
          title:parts ? parts[2] : label};
      })
    });
    bar.querySelector('.back-link').after(picker.trigger);
    picker.update(-1, '本页目录');
    let current = 0;
    let pending = false;
    function sync() {
      pending = false;
      if (wide.matches) return;
      const limit = bar.getBoundingClientRect().bottom + 32;
      let active = 0;
      sections.forEach((heading, i) => {
        if (heading.getBoundingClientRect().top <= limit) active = i + 1;
      });
      if (active !== current) {
        current = active;
        picker.update(active - 1, active ? links[active-1].title : '本页目录');
      }
    }
    function schedule() {
      if (!pending) requestAnimationFrame(sync);
      pending = true;
    }
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    sync();
  });
})();
