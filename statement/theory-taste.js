// The theory table shares one set of source cells across the two table views.
(() => {
  const bar = document.getElementById('theory-modes');
  const box = document.getElementById('theory-comparison');
  const example = document.getElementById('dmd-example');
  const table = box.querySelector('table');
  const buttons = bar.querySelectorAll('button');
  const labels = Array.from(table.tHead.rows[0].cells, cell => cell.textContent);
  for (const row of table.tBodies[0].rows) {
    for (const cell of row.cells) {
      if (!cell.cellIndex) continue;
      cell.dataset.rdLabel = labels[cell.cellIndex];
      cell.classList.add('rd-long');
    }
  }
  const narrow = matchMedia('(max-width:760px)');
  let view = narrow.matches ? 'rows' : 'compare';
  function render() {
    box.hidden = view === 'example';
    example.hidden = !box.hidden;
    box.classList.toggle('rd-table', narrow.matches);
    box.classList.toggle('rd-rows', view === 'rows');
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    const scroll = narrow.matches && view === 'compare' && box.scrollWidth > box.clientWidth;
    bar.classList.toggle('rd-more', scroll);
    if (scroll) box.tabIndex = 0;
    else box.removeAttribute('tabindex');
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    if (view === button.dataset.view) return;
    const top = bar.getBoundingClientRect().top;
    view = button.dataset.view;
    render();
    box.scrollLeft = 0;
    window.scrollBy({top:bar.getBoundingClientRect().top - top, behavior:'instant'});
  }));
  function followLink() {
    const target = document.getElementById(location.hash.slice(1));
    if (target && example.contains(target)) view = 'example';
    else if (target === box && view === 'example') view = narrow.matches ? 'rows' : 'compare';
    else return;
    render();
    bar.scrollIntoView({behavior:'instant'});
  }
  bar.hidden = false;
  render();
  followLink();
  window.addEventListener('hashchange', followLink);
  window.addEventListener('resize', render);
})();
