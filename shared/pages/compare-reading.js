(() => {
  const box = document.querySelector('.reading-menu');
  if (!box) return;
  const nav = document.querySelector('.site-nav');
  const links = [...box.querySelectorAll('a')];
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  const label = box.querySelector('.place');
  function measure() {
    document.documentElement.style.setProperty('--dual-top', Math.ceil(nav.getBoundingClientRect().height) + 'px');
    mark();
  }
  let active = -2;
  function mark() {
    let last = -1;
    const edge = Math.max(nav.offsetHeight + 85, innerHeight * .3);
    sections.forEach((el, i) => { if (el.getBoundingClientRect().top <= edge) last = i; });
    if (last === active) return;
    active = last;
    links.forEach((a, i) => i === last ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
    label.textContent = last < 0 ? box.dataset.title : links[last].textContent;
  }
  box.addEventListener('click', e => {
    if (e.target.closest('a')) box.open = false;
  });
  document.addEventListener('click', e => { if (!box.contains(e.target)) box.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary').focus(); }
  });
  box.addEventListener('toggle', () => {
    if (!box.open) return;
    const item = links[active];
    if (item) box.querySelector('.outline').scrollTop = Math.max(0, item.offsetTop - 54);
  });
  document.querySelectorAll('a.jump').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    box.open = true;
    box.querySelector('summary').focus({preventScroll:true});
  }));
  new ResizeObserver(measure).observe(nav);
  window.addEventListener('scroll',mark,{passive:true});
  measure();
})();

(() => {
  const nav = document.querySelector('.jumpmap');
  if (!nav) return;
  const caption = nav.querySelector('.mapcaption');
  const baseText = caption.textContent;
  function describe(el) {
    caption.textContent = el && el.matches('a') ? el.getAttribute('aria-label') : baseText;
  }
  nav.addEventListener('pointerover', e => describe(e.target));
  nav.addEventListener('pointerleave', () => describe(document.activeElement.closest('.jumpmap a')));
  nav.addEventListener('focusin', e => describe(e.target));
  nav.addEventListener('focusout', e => describe(e.relatedTarget && e.relatedTarget.closest('.jumpmap a')));
})();

(() => {
  const all = Array.from(document.querySelectorAll('.evidence'));
  const button = document.querySelector('.study-switch');
  if (!button || !all.length) return;
  button.hidden = false;
  function update(){
    const full = all.every(el => el.open);
    button.textContent = full ? '收起全部' : '展开全部';
  }
  for(const el of all) el.addEventListener('toggle',update);
  button.addEventListener('click',()=>{
    const open = !all.every(el=>el.open);
    all.forEach(el=>el.open=open);
    update();
  });
  function reveal(){
    const target = document.getElementById(location.hash.slice(1));
    const block = target && target.closest('details.evidence');
    if(!block) return;
    block.open = true;
    requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
  }
  addEventListener('hashchange',reveal);
  addEventListener('load',reveal);
  let previous;
  addEventListener('beforeprint',()=>{
    if(previous) return;
    previous = all.map(el=>el.open);
    all.forEach(el=>el.open=true);
  });
  addEventListener('afterprint',()=>{
    if(!previous) return;
    all.forEach((el,i)=>el.open=previous[i]);
    previous = undefined;
  });
  reveal();
  update();
})();
