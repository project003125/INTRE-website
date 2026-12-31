// The comparison, source rows and limitations remain readable without scripts.
(() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const id = name => document.getElementById(name);

  for (const group of all('.es-switch')) {
    const buttons = [...group.querySelectorAll('button')];
    function show(current) {
      for (const button of buttons) {
        const active = button === current;
        id(button.getAttribute('aria-controls')).hidden = !active;
        button.setAttribute('aria-pressed', String(active));
      }
    }
    for (const button of buttons) button.addEventListener('click', () => show(button));
    show(buttons[0]);
    group.hidden = false;
  }

  const quiz = document.querySelector('.es-quiz');
  if (quiz) {
    quiz.hidden = false;
    quiz.addEventListener('click', event => {
      if (!event.target.matches('button')) return;
      for (const button of quiz.children) {
        button.setAttribute('aria-pressed', String(button === event.target));
      }
      const answer = id('es-answer');
      answer.querySelector('summary').textContent = event.target === quiz.lastElementChild
        ? '判断正确，代码不足以区分两者' : '这是一种可能，还有另一种';
      answer.open = true;
      answer.querySelector('summary').focus();
    });
  }

  const filters = document.querySelector('.es-filters');
  const school = id('es-school'), op = id('es-op'), find = id('es-find');
  function apply() {
    let count = 0;
    const term = find.value.trim().toLowerCase();
    for (const group of all('[data-group]')) {
      const show = !school.value || school.value === group.dataset.group;
      const rows = [...group.querySelectorAll('details')];
      for (const row of rows) {
        const main = row.dataset.main.split('（')[0];
        row.hidden = !show || !main.includes(op.value) ||
          !row.textContent.toLowerCase().includes(term);
        if (!row.hidden) count++;
      }
      const hits = rows.filter(row => !row.hidden).length;
      group.hidden = !hits;
      group.querySelector('summary span').textContent = hits + ' 条';
      group.open = hits > 0 && !!(school.value || op.value || term);
    }
    filters.querySelector('output').textContent = count ? count + ' / 59 条' : '无匹配，请重置';
  }
  function reset(group = '', operation = '') {
    school.value = group;
    op.value = operation;
    find.value = '';
    apply();
  }
  if (filters) {
    filters.hidden = false;
    apply();
    filters.addEventListener('input', apply);
    id('es-reset').addEventListener('click', () => reset());
    for (const link of all('.es-map a')) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const { school, op } = link.dataset;
        reset(school, op);
        const first = document.querySelector('[data-group]:not([hidden]) details:not([hidden])');
        if (first) first.open = true;
        filters.scrollIntoView({block:'start'});
        id('es-school').focus({preventScroll:true});
      });
    }
  }

  function followAnchor() {
    const target = id(location.hash.slice(1));
    if (!target) return;
    if (target.hasAttribute('data-group')) {
      reset(target.dataset.group);
      target.querySelector('details').open = true;
    } else if (target.matches('details')) {
      target.open = true;
    } else if (target.matches('.es-panel')) {
      document.querySelector('[aria-controls="' + target.id + '"]').click();
    } else return;
    requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
  window.addEventListener('hashchange', followAnchor);
  followAnchor();
})();
