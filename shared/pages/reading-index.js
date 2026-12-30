// A disclosure of real links. The reading page keeps its own hash and selection logic.
window.IntreIndex = function ({host, name, kind, items, beforeOpen, choose}) {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'ri-trigger ri-' + kind;
  trigger.id = 'ri-' + kind;
  trigger.setAttribute('aria-expanded', 'false');
  trigger.innerHTML = '<span></span><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>';
  const panel = document.createElement('nav');
  panel.id = trigger.id + '-links';
  panel.setAttribute('aria-label', name);
  panel.className = 'ri-links ri-' + kind;
  panel.hidden = true;
  trigger.setAttribute('aria-controls', panel.id);
  const links = items.map(({title, code, href}, i) => {
    const link = document.createElement('a');
    link.href = href;
    const number = document.createElement('small');
    number.textContent = code || "";
    const text = document.createElement('span');
    text.textContent = title;
    if (code) link.append(number);
    link.append(text);
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
      close(true);
      if (choose) {
        e.preventDefault();
        choose(i);
      }
    });
    panel.append(link);
    return link;
  });
  host.append(panel);
  let active = -1;
  function update(index, label) {
    links[active]?.removeAttribute('aria-current');
    active = index;
    links[index]?.setAttribute('aria-current', 'location');
    trigger.firstElementChild.textContent = label;
    trigger.setAttribute('aria-label', name + '，当前为' + label);
  }
  function close(restore) {
    if (panel.hidden) return;
    trigger.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    if (restore) trigger.focus({preventScroll:true});
  }
  function open(keyboard) {
    beforeOpen?.();
    const edge = host.getBoundingClientRect().bottom;
    const height = window.visualViewport?.height || innerHeight;
    panel.style.removeProperty('--ri-space');
    panel.hidden = false;
    const room = panel.offsetHeight;
    // On a small screen the trigger may be just above the bottom edge.
    if (height - edge - 16 < room) {
      window.scrollBy({top:Math.min(edge - 50, room + edge + 16 - height),behavior:'instant'});
    }
    const space = height - host.getBoundingClientRect().bottom - 12;
    panel.style.setProperty('--ri-space', Math.max(80, space) + 'px');
    trigger.setAttribute('aria-expanded', 'true');
    const item = links[active] || links[0];
    panel.scrollTop = item.offsetTop - (panel.clientHeight - item.offsetHeight) / 2;
    if (keyboard) item.focus({preventScroll:true});
  }
  trigger.addEventListener('click', e => panel.hidden ? open(!e.detail) : close(false));
  function outside(e) {
    if (!panel.hidden && !panel.contains(e.target) && !trigger.contains(e.target)) close(false);
  }
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('focusin', outside);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) {
      e.preventDefault();
      close(true);
    } else if (e.target === trigger && ['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      open(true);
    } else if (panel.contains(e.target)) {
      const i = links.indexOf(e.target);
      const two = kind === 'topics' && getComputedStyle(panel).gridTemplateColumns.split(' ').length === 2;
      const step = two ? 2 : 1;
      const target = {ArrowDown:i === 0 ? 1 : i + step,ArrowUp:i - step,
        ArrowRight:i + 1,ArrowLeft:i - 1,Home:0,End:links.length - 1}[e.key];
      if (typeof target === 'number') {
        e.preventDefault();
        links[Math.max(0, Math.min(links.length - 1, target))].focus();
      }
    }
  });
  let viewport = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== viewport) close(false);
    viewport = window.innerWidth;
  });
  window.addEventListener('pagehide', () => close(false));
  window.addEventListener('hashchange', () => close(false));
  return {trigger,update,close};
};
