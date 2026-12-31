// A reading path is a shareable URL. The four case comparisons lead to specific
// tests. Other E07 records can be audited without assigning them a DMD mechanism.
(() => {
  const root = document.querySelector('main.es-page');
  if (!root) return;
  const $ = s => root.querySelector(s);
  const all = s => [...root.querySelectorAll(s)];
  const audit = root.classList.contains('es-8');
  const forecast = root.classList.contains('es-9');
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const link = (href, text, cls) => {
    const a = el('a', text, cls);
    a.href = href;
    return a;
  };
  const choices = {9:'P1', 1:'P4', 5:'P2a', 7:'P1'};
  const names = forecast ? JSON.parse($('#jr-names').textContent) : {};
  const bank = audit ? JSON.parse($('#jr-bank').textContent) : {};
  const seeds = [...all('[data-trail]'), ...all('.es-route a')].map(a => [a,a.getAttribute('href')]);
  const incoming = new URL(location.href).searchParams;
  const valid = (s, options, fallback) => options.includes(s) ? s : fallback;
  const numbers = Array.from({length:59},(_,i)=>String(i+1));
  const tech = valid(incoming.get('tech'),numbers,'9');
  const known = k => Object.hasOwn(choices,k);
  const tests = ['P1','P2a','P4'];
  const state = {
    tech, view:known(tech) ? tech : '9',
    probe:valid(incoming.get('probe'),['0','1','2'],'0'),
    pred:valid(incoming.get('pred'),tests,choices[tech] || 'P1'),
    derive:'0',path:'0',control:'0',outP1:'0',outP2a:'0',outP4:'0'
  };
  function draw(key) {
    for (const bar of all('[data-choice="'+key+'"]')) {
      for (const b of bar.children) b.setAttribute('aria-pressed',String(b.dataset.id === state[key]));
      bar.hidden = false;
    }
    for (const node of all('[data-pane="'+key+'"]')) node.hidden = node.dataset.id !== state[key];
  }
  function updateLinks(write, carry = write) {
    const own = new URL(location.href);
    const params = new URLSearchParams();
    if (carry || incoming.has('tech') || incoming.has('probe') || incoming.has('pred')) {
      for (const k of ['tech','probe','pred']) {
        params.set(k,state[k]);
        own.searchParams.set(k,state[k]);
      }
    }
    if (write) history.replaceState(history.state,'',own);
    for (const [a,base] of seeds) {
      if (params.size === 0 || a.getAttribute('aria-current') === 'page') continue;
      const dest = new URL(base,location.href);
      for (const [k,v] of params) dest.searchParams.set(k,v);
      if (a.closest('.jr-foot')) {
        dest.searchParams.set('tech',state.view);
        dest.searchParams.set('pred',choices[state.view]);
      }
      if (a.closest('#jr-findings')) {
        dest.searchParams.set('pred',choices[state.tech] || 'P1');
      }
      if (!dest.hash && dest.pathname.endsWith('/schools/')) {
        dest.hash = known(state.tech) ? 'bridge' : 'tech-'+state.tech;
      }
      a.href = dest.href;
    }
  }
  function recordReview() {
    const item = bank[state.tech];
    $('#jr-claims').hidden = $('#jr-findings').hidden = !!item;
    $('.jr-context').hidden = !!item;
    $('.jr-band span:last-child').textContent = item ? 'E07 · 技术记录' : '刘宇辰 · 虚构教学案例';
    const holder = $('#jr-record-review');
    const extra = $('#jr-other');
    extra.hidden = holder.hidden = !item;
    for (const btn of all('[data-choice="view"] button')) {
      btn.setAttribute('aria-pressed',String(state.tech === btn.dataset.id));
    }
    if (!item) return;
    const [title,action,condition,review,note,loss] = item;
    extra.replaceChildren(el('small','由 E07 第 '+state.tech+' 条带入 · '+title),el('h2',action));
    const [q,detail] = [
      ['排斥度　/　什么情况应当暂缓推断？',review],
      ['生成闭包　/　从做法到改变，缺少什么步骤？',condition],
      ['碰撞　/　换个解释，哪些差异仍要单列？',loss]
    ][Number(state.probe)];
    const next = el('div','','jr-links');
    next.append(link('./#tech-'+state.tech,'← 回查'+title),
      link('predictions.html?tech='+state.tech+'&probe='+state.probe+'#DMD','换个例子看 DMD →','jr-button'));
    holder.replaceChildren(el('small',q),el('b',detail),el('p','还需补记　'+note),
      el('p','本条核查的是操作与推断之间的距离。接下来换用刘宇辰的反复思索，看看能怎样提出新的预测。','es-note'),next);
  }
  function updateCarry() {
    const [name,question] = names[state.tech];
    $('#jr-source').textContent = known(state.tech) ? '沿着「'+name+'」继续问' : '来自「'+name+'」· 换一个案例';
    $('#jr-question').textContent = question || '回到刘宇辰。感官投入和思索中断能分开测吗？';
    $('#jr-control').textContent = state.control==='1' ? '安静休息' : '同等负荷的心算';
    $('#jr-lab-source').textContent = 'DMD　/　'+(known(state.tech) ? name+' · '+['什么会推翻它？','中间缺哪一步？','还有别的解释吗？'][Number(state.probe)] : '从'+name+'换到刘宇辰的反复思索');
    $('#jr-lab-clue').textContent = question || '能将注意转向与反复思索的中断分开测吗？';
    $('#jr-go').textContent = '检验 '+state.pred+' →';
  }
  function choose(key,value) {
    state[key] = value;
    draw(key);
    if (key === 'view') {
      state.tech = value;
      state.probe = '0';
      state.pred = choices[value];
      draw('probe');
    }
    if (audit) recordReview();
    if (forecast) updateCarry();
    if (['view','probe','pred'].includes(key)) updateLinks(true);
  }
  for (const bar of all('[data-choice]')) {
    const key = bar.dataset.choice;
    draw(key);
    bar.addEventListener('click',event => {
      const b = event.target.closest('button');
      if (b) choose(key,b.dataset.id);
    });
  }
  // The matrix links still open each source example when scripting is off.
  function setupMatrix() {
    const cells = all('[data-cell]');
    const panel = $('#jr-inspector');
    const details = panel.querySelector('div');
    const focus = (cell, jump) => {
      const [row,col] = cell.dataset.cell.split('-');
      const source = $('#reason-'+row+'-'+col);
      const title = $('#test-'+row+' summary b').textContent;
      for (const a of cells) a.setAttribute('aria-pressed',String(a===cell));
      details.replaceChildren(el('small',source.querySelector('small').textContent),
        el('h3',title),el('b',cell.textContent),el('p',source.lastChild.textContent),
        link('#test-'+row,'查看原例和全部三问 ↓'));
      if (jump && matchMedia('(max-width: 900px)').matches) panel.scrollIntoView({block:'start'});
    };
    for (const c of cells) {
      c.setAttribute('role','button');
      c.setAttribute('aria-controls','jr-inspector');
      c.addEventListener('click',e=>{
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); focus(c,true);
      });
      c.addEventListener('keydown',e=>{
        if (e.key===' ') {e.preventDefault(); c.click();}
      });
    }
    panel.hidden = false;
    focus(cells[0],false);
  }
  function setupComparison() {
    const library = $('#jr-library');
    const methods = new Map(all('[data-method]').map(r=>[r.dataset.method,r]));
    const selectors = all('.jr-method select');
    selectors[0].value = ({1:'cbt',5:'ba',7:'act',9:'mind'})[state.tech] || 'mind';
    selectors[1].value = 'dmd';
    const drawTable = () => {
      const records = selectors.map(field=>methods.get(field.value));
      for (const i of [0,1]) {
        for (const option of selectors[i].options) option.disabled = option.value === selectors[1-i].value;
        selectors[i].parentElement.hidden = false;
      }
      const output = $('#jr-table');
      output.replaceChildren();
      for (let i=0;i<5;i++) {
        const row = el('div','','jr-diff');
        const fields = records.map(r=>r.querySelectorAll('.jr-line')[i]);
        row.append(el('small',fields[0].firstElementChild.textContent));
        for (const field of fields) row.append(el('div',field.lastElementChild.textContent));
        output.append(row);
      }
      const foot = el('div','','jr-diff');
      for (const item of records) {
        const a = item.querySelector('a').cloneNode(true);
        foot.append(a);
      }
      output.append(foot);
    };
    for (const select of selectors) select.addEventListener('change',drawTable);
    drawTable();
    library.hidden = true;
  }
  if (audit) {
    recordReview();
    setupMatrix();
  } else if (forecast) {
    updateCarry();
    setupComparison();
    for (const a of all('[data-try]')) a.addEventListener('click',()=>choose('pred',a.dataset.try));
  }
  if (!audit && !forecast) {
    for (const btn of all('.xp-buttons button')) btn.addEventListener('click',()=>{
      const a = document.getElementById(btn.getAttribute('aria-controls')).querySelector('.lens-more a');
      state.tech = a.hash.slice(6);
      if (known(state.tech)) choose('view',state.tech);
      else updateLinks(true);
    });
  }
  function follow() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (forecast && target.id.startsWith('DMD-') && tests.includes(target.id.slice(4))) {
      state.pred = target.id.slice(4);
      draw('pred');
      updateCarry();
      updateLinks(false,true);
    }
    if (target.matches('[data-direct]')) {
      state.tech=target.id.slice(5);
      if (known(state.tech)) {
        state.view=state.tech;
        state.pred=choices[state.tech];
        draw('view');
      }
      updateLinks(false,true);
    }
    if (target.closest('details')) {
      for (let det=target.closest('details');det;det=det.parentElement.closest('details')) det.open=true;
      requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
    }
  }
  root.addEventListener('click',e=>{
    const a = e.target.closest('a[href^="#"]');
    if (a && a.hash===location.hash && !a.dataset.cell) follow();
  });
  window.addEventListener('hashchange',follow);
  updateLinks(false);
  follow();
})();
