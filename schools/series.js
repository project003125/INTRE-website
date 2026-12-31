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
  const school = id('es-school'), op = id('es-op'), find = id('es-find'), type = id('mr-type');
  const modes = all('.mr-tabs button');
  const rows = all('[data-direct]');
  const originalCaption = id('mr-caption')?.textContent;
  let mode = 0;

  // One hit per technique row per column. The raw views intentionally retain disputed codes.
  function includes(row, operation) {
    if (!operation) return true;
    if (mode === 0) return row.dataset.direct.split(' ').includes(operation);
    return row.dataset.main.includes(operation) || (mode === 2 && row.dataset.aux.includes(operation));
  }
  function drawMap(index) {
    mode = index;
    modes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === mode)));
    id('mr-scope').textContent = modes[mode].textContent;
    id('mr-caption').textContent = [
      originalCaption,
      '按初始编码的主操作计数，包含有争议的配对。展开记录可查看判断理由。',
      '同时统计主操作和辅助操作。部分辅助操作只是预期变化，不能据此认定组合已经发生。'
    ][mode];
    for (const cell of all('.es-map [data-op]')) {
      const {school: group, op: operation} = cell.dataset;
      const hits = rows.filter(r => r.parentElement.dataset.group === group && includes(r, operation)).length;
      cell.hidden = !hits;
      cell.nextElementSibling.hidden = !!hits;
      cell.textContent = hits;
      cell.classList.toggle('es-deep', hits >= 5);
      cell.style.setProperty('--level', Math.min(72, hits * 12) + '%');
      cell.setAttribute('aria-label', school.options[Number(group)+1].text + ' ' + operation + ' ' + hits + ' 条');
    }
  }
  function apply() {
    let count = 0;
    const term = find.value.trim().toLowerCase();
    for (const group of all('[data-group]')) {
      const show = !school.value || school.value === group.dataset.group;
      const items = [...group.querySelectorAll('[data-direct]')];
      for (const row of items) {
        const match = type.value === '拒配提示' ? row.textContent.includes('拒配：') :
          !type.value || row.dataset.kind === type.value;
        row.hidden = !show || !match || !includes(row, op.value) ||
          !row.textContent.toLowerCase().includes(term);
        if (!row.hidden) count++;
      }
      const hits = items.filter(row => !row.hidden).length;
      group.hidden = !hits;
      group.querySelector('summary span').textContent = hits + ' 条';
      group.open = hits > 0 && !!(school.value || op.value || term || type.value);
    }
    filters.querySelector('output').textContent = count ? count + ' / ' + rows.length + ' 条' : '无匹配，请重置';
  }
  function reset(group = '', operation = '') {
    school.value = group;
    op.value = operation;
    type.value = find.value = '';
    for (const row of rows) row.open = false;
    apply();
  }
  if (filters) {
    filters.hidden = false;
    document.querySelector('.mr-tabs').hidden = false;
    modes.forEach((button, i) => button.addEventListener('click', () => {
      drawMap(i);
      reset();
    }));
    drawMap(0);
    apply();
    filters.addEventListener('input', apply);
    id('es-reset').addEventListener('click', () => reset());
    for (const link of all('.es-map a')) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        reset(link.dataset.school, link.dataset.op);
        const first = rows.find(row => !row.hidden);
        if (first) first.open = true;
        filters.scrollIntoView({block:'start'});
        school.focus({preventScroll:true});
      });
    }
  }

  function followAnchor() {
    const target = id(location.hash.slice(1));
    if (!target) return;
    if (target.hasAttribute('data-group')) {
      reset(target.dataset.group);
      target.querySelector('details').open = true;
    } else if (target.hasAttribute('data-direct')) {
      reset(target.parentElement.dataset.group);
      target.open = true;
    } else if (target.matches('details')) {
      target.open = true;
    } else if (target.matches('.es-panel,.mr-example') && target.id) {
      document.querySelector('[aria-controls="' + target.id + '"]').click();
    } else return;
    requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#tech-"]');
    if (link && link.hash === location.hash) followAnchor();
  });
  window.addEventListener('hashchange', followAnchor);
  followAnchor();
})();
