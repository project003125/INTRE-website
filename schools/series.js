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
  // A candidate belongs to the original row, even if a later reading suggests a different target.
  const scope = ['原始映射','语法审查','严格审查'];
  const allowed = {GATE:['DSP-F','DSP-B','STR-S'], MODULATE:['RES-D'], ALIGN:['STR-R'], RELINK:['STR-C']};
  const names = {GATE:'门控', MODULATE:'调制', ALIGN:'校准', RELINK:'重联'};
  const titles = ['','具身','认知','意志','情绪','言语','行为'];
  const axes = {'DSP-F':'前台进程','DSP-B':'后台进程','STR-S':'已有序列的启动','RES-D':'当下可用的资源','STR-R':'判断规则','STR-C':'线索与反应的联结'};
  const reasons = {'情境记录':'先记录外部安排或互动，个体变化要另查。','竞争解释':'几种解释尚无法区分。','暂不判定':'缺少足以定位直接操作的步骤。'};
  const groupName = g => school.options[Number(g)+1].text;
  const groupOf = row => row.parentElement.dataset.group;
  const make = (tag, content, cls) => {
    const el = document.createElement(tag);
    if (content) el.textContent = content;
    if (cls) el.className = cls;
    return el;
  };
  function recordLink(row, label) {
    const a = make('a',label || row.id.slice(5).padStart(2,'0') + '　' + row.dataset.short + ' ↗');
    a.href = '#' + row.id;
    return a;
  }
  const candidates = new Map();
  const cross = new Map();
  let mode = 0;
  for (const row of rows) {
    const chain = [...row.querySelectorAll('.mr-chain code')].map(c => c.textContent.split('（')[0]);
    const pairs = row.dataset.pairs.split(' ').map(item => {
      const [signed, axis] = item.split(':');
      const operation = signed.replace(/[+−]/g,'');
      const coord = operation + ':' + axis;
      const label = signed + ' → ' + (axis.endsWith('?') ? '未单列靶点' : axis);
      const slot = axis.slice(3);
      let error = '';
      if (axis.endsWith('?')) error = '辅助项没列出自己的靶点，不能借用主栏坐标。';
      else if (axis.startsWith('S-P')) error = '互动或关系安排缺少个体模块，不能直接记作个体操作。';
      else if (!allowed[operation].includes(slot)) error = names[operation] + '只接受 ' + allowed[operation].join('、') + '，不能直接指向 ' + slot + '。';
      const auxiliary = row.dataset.aux.includes(operation) &&
        (!row.dataset.main.includes(operation) || row.dataset.aux.includes(axis));
      const delayed = auxiliary && row.dataset.aux.includes('后续变化');
      const part = delayed ? '候选后续变化' : auxiliary ? '辅助项' :
        row.id === 'tech-49' ? '主项，配对未明' : '主项';
      const directionChange = chain.some(code => code.replace(/[+−]/g,'') === operation + ' ' + axis);
      const strictError = error || (delayed ? '这是要追踪的后续变化，不能由当场的反应推出。' : '') || reasons[row.dataset.kind] ||
        (directionChange && !chain.includes(signed + ' ' + axis) ? '具体步骤的方向与初始编码相反。' : '') ||
        (chain.includes(signed + ' ' + axis) ? '' : '具体步骤支持的操作、方向或靶点不同。另见记录中的步骤分析。');
      const pair = {row,operation,coord,label,error,strictError,part};
      if (!error) {
        if (!cross.has(coord)) cross.set(coord,[]);
        cross.get(coord).push(pair);
      }
      return pair;
    });
    candidates.set(row,pairs);
  }
  const pass = (p, stage) => stage === 0 || !(stage === 1 ? p.error : p.strictError);
  function includes(row, operation, stage = mode) {
    return !operation || candidates.get(row).some(p => p.operation === operation && pass(p,stage));
  }
  function condition(row) {
    return row.querySelector('.mr-chain + p').textContent.replace(/^判读条件\s*/, '');
  }
  function activate(buttons,current) {
    for (const b of buttons) b.setAttribute('aria-pressed',String(b === current));
  }
  function setLens(current) {
    activate(lenses,current);
    for (const button of lenses) id(button.getAttribute('aria-controls')).hidden = current !== button;
  }
  const lenses = all('.xp-buttons button');
  const picker = id('xp-coord');
  function describe(key) {
    const [opName,axis] = key.split(':');
    return names[opName] + ' · ' + titles[axis[1]] + '模块的' + axes[axis.slice(3)];
  }
  function displayCard(card, pairs, selectedRow) {
    const group = groupName(groupOf(pairs[0].row));
    const hdr = make('div',null,'xp-card-head');
    const body = make('div');
    hdr.append(make('h3',group));
    function show(p) {
      const {row, label, strictError} = p;
      const loss = row.querySelectorAll('.xp-loss p');
      const dl = make('dl');
      for (const [key,val] of [
        ['原来的解释',row.querySelector('.xp-theory').textContent],
        ['具体做法',row.querySelector('.xp-action span').textContent],
        ['共同表达',label + '（' + p.part + '）。' + loss[0].textContent],
        ['还需记录',loss[1].textContent],
        ['难以表达',loss[2].textContent]
      ]) dl.append(make('dt',key),make('dd',val));
      body.replaceChildren(dl,make('div',strictError ? '严格审查未计入　' + strictError : '严格审查保留　' + condition(row),'xp-verdict'),recordLink(row,'核对第 ' + row.id.slice(5) + ' 条依据 ↗'));
    }
    if (pairs.length > 1) {
      const choose = make('select');
      choose.setAttribute('aria-label',group + '，选择技术');
      for (const p of pairs) choose.add(new Option(p.row.dataset.short,p.row.id));
      choose.addEventListener('change',() => show(pairs[choose.selectedIndex]));
      hdr.append(choose);
    } else hdr.append(make('b',pairs[0].row.dataset.short));
    card.append(hdr,body);
    const current = pairs.find(p => p.row === selectedRow) || pairs[0];
    if (hdr.querySelector('select')) hdr.querySelector('select').value = current.row.id;
    show(current);
  }
  function compare(key, selectedRow) {
    picker.value = key;
    const presetButtons = all('[data-coord]');
    activate(presetButtons,presetButtons.find(b => b.dataset.coord === key));
    id('xp-expression').textContent = key.replace(':',' → ');
    id('xp-focus').textContent = describe(key);
    const cards = id('xp-cards');
    cards.replaceChildren();
    const list = cross.get(key);
    // Start the relationship comparison with transference, acceptance, validation and EMDR.
    const order = key === 'RELINK:M4-STR-C' ? '3628041579' : '0123456789';
    const first = selectedRow ? groupOf(selectedRow) : '';
    for (const group of first + order.replace(first,'')) {
      const pairs = list.filter(p => groupOf(p.row) === group);
      if (!pairs.length) continue;
      const card = make('article',null,'xp-card');
      displayCard(card,pairs,selectedRow);
      cards.append(card);
    }
    id('xp-stat').textContent = cards.childElementCount + ' 个流派 · ' + list.length + ' 条候选记录';
  }
  const cells = all('.es-map [data-op]');
  let selected = cells.find(cell => cell.dataset.school === '3' && cell.dataset.op === 'RELINK');
  function matching(cell) {
    return rows.filter(row => groupOf(row) === cell.dataset.school && includes(row,cell.dataset.op,0));
  }
  function inspect(cell) {
    selected = cell;
    for (const a of cells) a.setAttribute('aria-pressed',String(a === selected));
    const {school:g,op:opName} = cell.dataset;
    const sample = matching(cell);
    const count = sample.filter(row => includes(row,opName)).length;
    id('xp-head').replaceChildren(make('strong',groupName(g) + ' · ' + names[opName]),
      make('div',scope[mode] + '　计入 ' + count + ' 条　排除 ' + (sample.length - count) + ' 条'));
    const list = id('xp-cells');
    list.replaceChildren();
    if (!sample.length) {
      const link = make('a','查阅本流派全部记录 ↗');
      link.href = '#school-' + g;
      list.append(make('p','原始记录没有列出这类操作。空白只表示这批材料中没有记录，不能推断该流派不会使用。'),link);
    }
    for (const row of sample) {
      const entry = make('div',null,'xp-entry');
      entry.append(recordLink(row));
      for (const p of candidates.get(row).filter(p => p.operation === opName)) {
        const kept = pass(p,mode);
        const verdict = make('div',(kept ? '计入　' : '排除　') + p.label,kept ? 'xp-yes' : 'xp-no');
        const why = mode === 0 ? '初始编码 · ' + p.part + '。' :
          (mode === 1 ? p.error || '操作与坐标类别相符，尚未核查实际步骤。' :
            p.strictError || '直接步骤与初始方向、靶点一致。');
        entry.append(verdict,make('p',why));
        if (!p.error) {
          const back = make('a','从这个坐标反查 ↑','xp-ref');
          back.href = '#reverse';
          back.addEventListener('click',() => compare(p.coord,row));
          entry.append(back);
        }
      }
      entry.append(make('p',condition(row),'xp-detail'));
      list.append(entry);
    }
    list.scrollTop = 0;
  }
  function drawMap(stage) {
    mode = stage;
    activate(modes,modes[mode]);
    id('mr-scope').textContent = scope[mode];
    id('mr-caption').textContent = [
      '计入初始编码的主项和辅助项，包括有争议的配对和预期结果。',
      '只看操作与直接靶点是否相配，暂不判断步骤是否发生。',
      '再看具体步骤。外部情境、预期结果和未决解释不计入。'
    ][mode];
    for (const cell of cells) {
      const sample = matching(cell);
      const {op:operation,school:g} = cell.dataset;
      const count = at => sample.filter(r => includes(r,operation,at)).length;
      const hits = count(stage);
      const was = stage ? count(stage-1) : hits;
      cell.classList.toggle('xp-changed',hits !== was);
      cell.classList.toggle('es-deep',hits >= 5);
      cell.classList.toggle('xp-empty',!hits);
      cell.style.setProperty('--level', Math.min(72,hits * 12) + '%');
      cell.textContent = hits || '—';
      cell.setAttribute('aria-label',groupName(g) + ' ' + operation + ' ' + hits + ' 条' + (hits !== was ? '，上一级 ' + was + ' 条' : ''));
    }
    inspect(selected);
    apply();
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
    document.querySelector('.xp-buttons').hidden = false;
    lenses.forEach(b => b.addEventListener('click', () => setLens(b)));
    setLens(lenses[0]);
    for (const key of [...cross.keys()].sort()) {
      picker.add(new Option(key.replace(':',' → ') + '　' + describe(key),key));
    }
    picker.addEventListener('change',() => compare(picker.value));
    for (const button of all('[data-coord]')) {
      button.addEventListener('click',() => compare(button.dataset.coord));
    }
    id('xp-example').addEventListener('click',() => compare('RELINK:M4-STR-C'));
    compare('RELINK:M4-STR-C');
    document.querySelector('.xp-reverse').hidden = false;
    filters.hidden = false;
    document.querySelector('.mr-tabs').hidden = false;
    id('xp-inspect').hidden = false;
    modes.forEach((button, i) => button.addEventListener('click', () => drawMap(i)));
    drawMap(0);
    filters.addEventListener('input', apply);
    id('es-reset').addEventListener('click', () => reset());
    for (const link of cells) {
      link.setAttribute('role','button');
      link.setAttribute('aria-controls','xp-inspect');
      link.addEventListener('keydown', ev => {
        if (ev.key === ' ') {ev.preventDefault(); link.click();}
      });
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        inspect(link);
        if (matchMedia('(max-width: 900px)').matches) {
          id('xp-inspect').scrollIntoView({block:'start'});
          id('xp-cells').focus({preventScroll:true});
        }
      });
    }
  }

  function followAnchor() {
    const target = id(location.hash.slice(1));
    if (!target) return;
    if (target.matches('.xp-lens')) {
      setLens(lenses.find(b => b.getAttribute('aria-controls') === target.id));
    } else if (target.hasAttribute('data-group')) {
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
    const link = e.target.closest('a[href^="#tech-"], a[href^="#school-"]:not([data-op])');
    if (link && link.hash === location.hash) followAnchor();
  });
  window.addEventListener('hashchange', followAnchor);
  followAnchor();
})();
