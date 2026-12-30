// Preserve the source rows, math, links and identifiers in both reading modes.
(() => {
  const narrow = matchMedia('(max-width:760px)');
  const tables = new Map();
  const controls = new WeakMap();
  const icon = d => '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  function setup(t) {
    if (tables.has(t) || t.matches('.compare-table') ||
        t.closest('.katex,.sheet,.spec-body,.impact-matrix-wrap,.chapter[hidden]') ||
        t.parentElement.nodeName !== 'DIV' || !t.parentElement.matches('.table-wrap,.table-responsive,.table-scroll,.vx-wrap')) return;
    const head = t.tHead;
    const body = t.tBodies[0];
    if (!body || !head || head.rows.length !== 1 || t.tBodies.length !== 1 ||
        t.tFoot || t.querySelector('table,button,input,td[data-label]') ||
        getComputedStyle(t).display === 'block') return;
    const labels = Array.from(head.rows[0].cells,c=>c.textContent.trim());
    const n = labels.length;
    const rows = [...body.rows];
    if (n < 2 || !rows.length || labels.some(label=>!label)) return;
    // Spanning or irregular rows must keep their original column associations.
    if (t.querySelector('[rowspan],[colspan]') || rows.some(r=>r.cells.length!==n)) {
      if (n >= 3 && !t.querySelector('[rowspan]:not(:first-child)')) t.parentNode.classList.add('rd-groups');
      return;
    }
    const weight = s => s.replace(/[\u0000-\u007f]{2}/g,'x').length;
    const max = labels.map((label,i)=>Math.max(weight(label),...rows.map(r=>weight(r.cells[i].textContent.trim()))));
    const longest = Math.max(...max);
    const dense = n >= 4 || (n===3 && longest>=13) || (n===2 && longest>45 && max[0]>10);
    const box = t.parentElement;
    const reading = dense && rows.length <= 18 && (n>=4 || longest>=22);
    const widths = max.map((len,i)=> i===0 ? Math.min(110,Math.max(68,len*15+22)) :
      Math.max(90,Math.min(len*15+28, len>24 ? 236 : 178)));
    if (!dense) {
      t.style.setProperty('--rd-span','0px');
      if (n===2) head.rows[0].cells[0].style.setProperty('--rd-col',Math.max(25,Math.min(47,max[0]*5+12))+'%');
    }
    const stacked = labels.slice(1).some(s=>weight(s)>4) || max.slice(1).some(len=>len>34);
    const item = {box,t,dense,reading,labels,rows,stacked,widths};
    tables.set(t,item);
    if (!dense) return;
    const bar = document.createElement('div');
    bar.className = 'rd-choices';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','表格阅读方式');
    bar.innerHTML = '<button type="button">'+icon('M3 4h14M3 10h9M3 16h14')+'逐行</button><button type="button">'+icon('M2.5 3.5h15v13h-15z M2.5 8h15 M9 8v8')+'对照</button><span aria-hidden="true">左右滑动</span>';
    box.before(bar);
    item.bar = bar;
    const [read,compare] = bar.querySelectorAll('button');
    function choose(mode) {
      if (mode===item.reading) return;
      const top = bar.getBoundingClientRect().top;
      item.reading = mode;
      render(item);
      // A change in table height must not move the controls under the sticky menu.
      window.scrollBy({top:bar.getBoundingClientRect().top-top,behavior:'instant'});
    }
    read.addEventListener('click',()=>choose(true));
    compare.addEventListener('click',()=>choose(false));
    controls.set(box,item);
    observer?.observe(box);
  }
  function overflow(item) {
    const {box,bar,reading,t,widths} = item;
    // A complete comparison column must fit beside the frozen row name.
    const available = box.clientWidth;
    if (available && available!==item.available && !reading && narrow.matches) {
      item.available = available;
      const first = Math.min(widths[0],Math.floor(available*.36));
      const cols = widths.map((w,i)=>i ? Math.min(w,available-first-6) : first);
      const basis = cols.reduce((a,b)=>a+b);
      t.style.setProperty('--rd-span',basis+'px');
      t.style.setProperty('--rd-first',first+'px');
      Array.from(t.tHead.rows[0].cells).forEach((c,i)=>{
        c.style.setProperty('--rd-col',cols[i]/basis*100+'%');
      });
    }
    const wide = narrow.matches && !reading && box.scrollWidth>box.clientWidth+2;
    bar.classList.toggle('rd-more',wide);
    if (wide && !box.hasAttribute('tabindex')) {
      box.tabIndex=0;
      box.dataset.rdTab='';
    } else if (!wide && box.hasAttribute('data-rd-tab')) {
      box.removeAttribute('tabindex');
      delete box.dataset.rdTab;
    }
  }
  const observer = window.ResizeObserver && new ResizeObserver(entries=>{
    for(const e of entries) overflow(controls.get(e.target));
  });
  function render(item) {
    const {t,box,bar,reading,dense,labels,rows} = item;
    box.classList.toggle('rd-table',narrow.matches);
    if (!dense) return;
    if (!item.ready) {
      rows.forEach(row=>[...row.cells].forEach((c,i)=>{
        c.dataset.rdLabel=labels[i];
        if (i>0 && item.stacked) c.classList.add('rd-long');
      }));
      item.ready = true;
    }
    box.classList.toggle('rd-rows',reading && narrow.matches);
    bar.children[0].setAttribute('aria-pressed',String(reading));
    bar.children[1].setAttribute('aria-pressed',String(!reading));
    box.scrollLeft=0;
    overflow(item);
  }
  function update() {
    if (narrow.matches) {
      const visible = desk ? '.page-wrap.active .chapter.active table,.page-wrap.active[data-page="index"] table' : 'table';
      document.querySelectorAll(visible).forEach(setup);
    }
    tables.forEach(item=>{if (!desk || item.t.offsetWidth) render(item)});
  }
  const desk = document.body.matches('[data-edition="desk"]');
  if (desk) {
    const changes = new MutationObserver(update);
    document.querySelectorAll('.page-wrap,.page-wrap .chapter').forEach(el=>
      changes.observe(el,{attributes:true,attributeFilter:['class']}));
  }
  narrow.addEventListener('change',update);
  if (document.readyState==='complete') update();
  else window.addEventListener('DOMContentLoaded',update,{once:true});
})();

// Reuse the research page's own scroll tracking and anchors.
(() => {
  const track = document.querySelector('#main-content .chapter-line .chapter-track');
  if (!track) return;
  const rail = track.parentElement;
  const trigger = document.createElement('button');
  const narrow = matchMedia('(max-width:760px)');
  trigger.type = 'button';
  trigger.className = 'rd-index';
  trigger.innerHTML = '<strong></strong><span>本页目录</span>';
  track.id ||= 'rd-chapters';
  trigger.setAttribute('aria-controls',track.id);
  trigger.setAttribute('aria-expanded','false');
  track.before(trigger);
  function sync() {
    const current = track.querySelector('a[aria-current]') || track.querySelector('a');
    trigger.firstChild.textContent = current?.textContent.trim().replace(/^[0-9]{2}\s*/,'') || '导读';
  }
  sync();
  new MutationObserver(sync).observe(track,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  function close() {trigger.setAttribute('aria-expanded','false')}
  function open() {
    const room = innerHeight - rail.getBoundingClientRect().bottom;
    if (room < Math.min(280,innerHeight*.46)) {
      const top = parseFloat(getComputedStyle(rail).top) || 0;
      window.scrollBy({top:rail.getBoundingClientRect().top-top,behavior:'instant'});
    }
    trigger.setAttribute('aria-expanded','true');
    const link = track.querySelector('[aria-current]');
    track.scrollTop = link ? link.offsetTop - (track.clientHeight-link.offsetHeight)/2 : 0;
  }
  trigger.addEventListener('click',()=>trigger.getAttribute('aria-expanded')==='true' ? close() : open());
  rail.addEventListener('click',e=>{if (e.target.closest('a')) close()});
  document.addEventListener('pointerdown',e=>{if (!rail.contains(e.target)) close()});
  document.addEventListener('focusin',e=>{if (!rail.contains(e.target)) close()});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && trigger.getAttribute('aria-expanded')==='true') {
      close();
      trigger.focus({preventScroll:true});
    }
  });
  narrow.addEventListener('change',close);
})();

// The native fragment jump can precede the final row layout and web fonts.
(() => {
  const fragment = location.hash;
  if (!fragment || !matchMedia('(max-width:760px)').matches ||
      !document.querySelector('main.textbook-content') ||
      performance.getEntriesByType('navigation')[0]?.type==='back_forward') return;
  const cancel = new AbortController();
  function align() {
    if (!cancel.signal.aborted && location.hash===fragment) {
      document.querySelector(':target')?.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  const observer = window.ResizeObserver && new ResizeObserver(align);
  function stop() {
    cancel.abort();
    observer?.disconnect();
  }
  for (const type of ['pointerdown','wheel','touchstart','keydown','hashchange']) {
    window.addEventListener(type,stop,{once:true,passive:true,signal:cancel.signal});
  }
  window.addEventListener('load',()=>{
    if (cancel.signal.aborted) return;
    observer?.observe(document.querySelector('main.textbook-content'));
    document.fonts.ready.then(()=>requestAnimationFrame(align));
    setTimeout(stop,2200);
  },{once:true});
})();


// Keep the actual vector in its styling context, including live state and SVG references.
(() => {
  const narrow = matchMedia('(max-width:760px)');
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const diagrams = document.querySelectorAll('.river>svg,.spark>svg,figure>svg[aria-labelledby~="plotTitle"],.study-figure>svg,.scene .view>svg,.port-chart>svg');
  if (!diagrams.length) return;
  function open(svg,trigger) {
    const parent = svg.parentElement;
    const port = parent.matches('.port-chart');
    const dialog = document.createElement('dialog');
    dialog.className='rd-viewer';
    dialog.setAttribute('aria-label',svg.getAttribute('aria-label') || '图示详情');
    dialog.innerHTML = '<div class="rd-tools"><button type="button" aria-label="缩小">−</button><button type="button" aria-label="适应屏幕">适宽</button><button type="button" aria-label="放大">＋</button><button type="button" autofocus>关闭</button></div><div class="rd-pan"><div class="rd-image"></div></div>';
    const pan = dialog.lastChild;
    const mount = pan.firstChild;
    const [minus,fit,plus,close] = dialog.querySelectorAll('button');
    const slot = document.createElement('div');
    const rect = svg.getBoundingClientRect();
    slot.style.cssText='width:100%;height:'+rect.height+'px;margin:'+getComputedStyle(svg).margin;
    const dark = parent.matches('.port-chart,.study-figure,.view') || document.body.dataset.edition==='math';
    dialog.style.setProperty('--rd-sheet',dark ? (parent.matches('.study-figure,.view') ? '#310e1b' : '#091832') :
      parent.matches('.spark') ? getComputedStyle(parent).backgroundColor : 'var(--rd-paper)');
    dialog.style.setProperty('--rd-drawing',getComputedStyle(parent).color);
    if (port) mount.classList.add('port-chart');
    (port ? parent.parentNode : parent).append(dialog);
    svg.replaceWith(slot);
    mount.append(svg);
    const steps=[1,1.5,2,3,4];
    let step=parent.matches('.spark') ? 4 : 2;
    function zoom(to) {
      const x=(pan.scrollLeft+pan.clientWidth/2)/pan.scrollWidth;
      const y=(pan.scrollTop+pan.clientHeight/2)/pan.scrollHeight;
      step=Math.max(0,Math.min(steps.length-1,to));
      mount.style.setProperty('--rd-zoom',steps[step]*100+'%');
      minus.disabled = !step;
      plus.disabled = step===steps.length-1;
      pan.scrollTo({left:x*pan.scrollWidth-pan.clientWidth/2,top:y*pan.scrollHeight-pan.clientHeight/2,behavior:'instant'});
    }
    function dismiss() {dialog.close()}
    plus.onclick=()=>zoom(step+1);
    minus.onclick=()=>zoom(step-1);
    fit.onclick=()=>zoom(0);
    close.onclick=dismiss;
    dialog.addEventListener('close',()=>{
      narrow.removeEventListener('change',dismiss);
      slot.replaceWith(svg);
      dialog.remove();
      trigger.focus({preventScroll:true});
    },{once:true});
    narrow.addEventListener('change',dismiss);
    dialog.showModal();
    zoom(step);
    pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)/2;
    pan.scrollTop=(pan.scrollHeight-pan.clientHeight)/2;
  }
  diagrams.forEach(svg=>{
    const trigger=document.createElement('button');
    trigger.className='rd-expand';
    trigger.type='button';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.innerHTML='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 6V2h4m4 0h4v4M2 10v4h4m4 0h4v-4"/></svg>放大图示';
    (svg.closest('a') || svg).after(trigger);
    trigger.onclick=()=>open(svg,trigger);
  });
})();
