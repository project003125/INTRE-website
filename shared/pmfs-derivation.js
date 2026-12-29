// PMFS · 状态与操作。两个矩阵共用首屏坐标与释义。
(() => {
  'use strict';
  const root = document.getElementById('deduce');
  const $ = s => root.querySelector(s);
  const all = s => Array.from(root.querySelectorAll(s));

  const views = all('[data-tab]');
  for (const view of views) {
    view.addEventListener('click', () => {
      for (const item of views) {
        const active = view === item;
        item.setAttribute('aria-pressed', String(active));
        document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
      }
    });
  }

  const examples = {
    b: ['RES-B　基底资源', '长期积累的校对能力要跨次观察。四类算子都不能直接改变基底资源。'],
    m: [$('.readout b').textContent, $('.readout > span').textContent],
    g: ['GATE　↔　DSP-F、DSP-B、STR-S 激活面', '门控可切换前台或后台进程，也可启停既有序列。暂停复核不会改写复核步骤。'],
    d: ['DSP-F　↔　GATE', '从有意识地核对排版，切换到逐字查错。门控决定哪一项进程在运行。'],
    f: ['DSP-B　↔　GATE', '遇到熟悉的句式就自动跳读。若要抑制这一自动进程，门控对应后台调度。'],
    s: ['STR-S 激活面　↔　GATE', '可以暂停或重新启动既有的复核流程。修改步骤的先后要求涉及规则校准，能否独立执行新序列还要另验。'],
    a: ['STR-R　↔　ALIGN', '从“见疑立即查”改为“先标记，通读后再查”，改变的是决定何时查证的规则。'],
    r: ['STR-C　↔　RELINK', '若红色批注总让人联想到“被否定”，重联针对这层联系。一次停笔不足以确认这种联结。']
  };
  // 从门控反查三个靶点。从单一靶点出发时只强调它自己的连线。
  const gates = ['d', 'f', 's'];
  function trace(key) {
    const op = gates.includes(key) ? 'g' : key;
    const selected = id => id === key || (key === 'g' && gates.includes(id));
    for (const el of all('[data-point]')) {
      el.setAttribute('aria-pressed', selected(el.dataset.point));
    }
    for (const wire of all('[data-wire]')) {
      const active = selected(wire.dataset.wire);
      wire.classList.toggle('traced', active);
      if (active) wire.parentNode.append(wire);
    }
    for (const el of all('[data-op]')) {
      el.setAttribute('aria-pressed', op === el.dataset.op);
    }
    $('.readout b').textContent = examples[key][0];
    $('.readout > span').textContent = examples[key][1];
  }
  for (const el of all('[data-point], [data-op]')) {
    el.addEventListener('click', () => trace(el.dataset.point || el.dataset.op));
  }
  trace('m');

  const hero = document.getElementById('matrix');
  const cells = Array.from(hero.querySelectorAll('.mx-cell'));
  const grid = $('.grid');
  const rows = [], cols = [], points = [];
  let row, col;
  function choose(r, c, sync = true) {
    row = r;
    col = c;
    const index = r * 7 + c;
    rows.forEach((b, i) => b.setAttribute('aria-pressed', i === r));
    cols.forEach((b, i) => b.setAttribute('aria-pressed', i === c));
    points.forEach((b, i) => {
      b.classList.toggle('cross', Math.floor(i / 7) === r || i % 7 === c);
      b.setAttribute('aria-pressed', i === index);
      b.tabIndex = i === index ? 0 : -1;
    });
    const label = cells[index].getAttribute('aria-label');
    const cut = label.indexOf(' ');
    $('.result code').textContent = label.slice(0, cut);
    $('.result > span').textContent = label.slice(cut + 1);
    if (sync && !cells[index].matches('[aria-pressed=true]')) cells[index].click();
  }
  function add(cls, text, label, fn) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = cls;
    button.textContent = text;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', fn);
    grid.append(button);
    return button;
  }
  ['调度','基底','前台','后台','规则','连接','序列'].forEach((name, j) => {
    cols.push(add('col', name, '选择' + name + '列', () => choose(row, j)));
  });
  ['具身','认知','意志','情绪','言语','行为'].forEach((name, i) => {
    rows.push(add('r', 'M' + (i + 1) + ' ' + name, '选择' + name + '模块', () => choose(i, col)));
    for (let j = 0; j < 7; j++) {
      const label = cells[7 * i + j].getAttribute('aria-label');
      const cell = add('pt', '', label, () => choose(i, j));
      points.push(cell);
      cell.addEventListener('keydown', e => {
        const delta = {ArrowUp:[-1,0], ArrowDown:[1,0], ArrowLeft:[0,-1], ArrowRight:[0,1]}[e.key];
        if (!delta) return;
        e.preventDefault();
        choose((i + delta[0] + 6) % 6, (j + delta[1] + 7) % 7);
        points[row * 7 + col].focus();
      });
    }
  });
  function readHero() {
    const index = cells.findIndex(el => el.matches('[aria-pressed=true]'));
    if (index >= 0 && index !== row * 7 + col) choose(Math.floor(index / 7), index % 7, false);
  }
  hero.addEventListener('click', readHero);
  hero.addEventListener('keydown', readHero);
  readHero();
  all('td').forEach((td, i) => td.dataset.label = ['解释','区分','坐标','算子'][i % 4]);
})();
