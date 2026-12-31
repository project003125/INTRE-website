// The query in a shared glossary link seeds the local filter.
(() => {
  const input = document.getElementById('glossary-q');
  if (!input) return;
  const count = document.getElementById('glossary-count');
  const categories = document.querySelector('.glossary-content .folio-jumps');
  const clear = document.getElementById('glossary-clear');
  const template = document.getElementById('glossary-empty-template');
  template.replaceWith(template.content);
  const empty = document.getElementById('glossary-empty');
  const initial = new URL(location.href).searchParams.get('q');
  if (initial) input.value = initial;

  // Match typographic separators and half-/full-width input. Only fold
  // separators between letters or digits, so GATE+ and GATE− stay distinct.
  const normalize = value => value.normalize('NFKC').toLowerCase().trim()
    .replace(/[‐‑‒–—−﹣]/g, '-').replace(/\s+/g, ' ');
  const compact = text => text.replace(/([a-z0-9])(?: *- *| +)(?=[a-z0-9])/g, '$1');

  const groups = [...document.querySelectorAll('.term-grid')].map(grid => {
    const section = [grid];
    let previous = grid.previousElementSibling;
    while (previous?.matches('p')) {
      section.push(previous);
      previous = previous.previousElementSibling;
    }
    if (previous?.matches('.section-heading')) section.push(previous);
    const terms = [...grid.querySelectorAll('.term-item')].map(element => {
      const text = normalize(element.textContent);
      return { element, text, key: compact(text) };
    });
    return { section, terms };
  });

  function filter() {
    const query = normalize(input.value);
    const key = compact(query);
    let total = 0;
    clear.hidden = !input.value;
    categories.hidden = Boolean(query);
    for (const { section, terms } of groups) {
      let matches = 0;
      for (const { element, text, key: termKey } of terms) {
        const show = !query || text.includes(query) || termKey.includes(key);
        element.hidden = !show;
        if (show) matches++;
      }
      for (const element of section) element.hidden = !matches;
      total += matches;
    }
    count.textContent = query ? (total ? total + ' 条' : '未找到') : '';
    empty.hidden = !query || total > 0;
  }

  function edit() {
    // Do not leave a stale deep link that reapplies a cleared filter on reload.
    // Text typed by the reader stays in the page, out of the address bar.
    if (initial && input.value !== initial && location.protocol !== 'file:') {
      const url = new URL(location.href);
      if (url.searchParams.has('q')) {
        url.searchParams.delete('q');
        history.replaceState(history.state, '', url.href);
      }
    }
    filter();
  }
  input.addEventListener('input', edit);
  function clearFilter() {
    input.value = '';
    edit();
    input.focus();
  }
  clear.addEventListener('click', clearFilter);
  empty.querySelector('button').addEventListener('click', clearFilter);
  window.addEventListener('pageshow', filter);
  filter();
})();
