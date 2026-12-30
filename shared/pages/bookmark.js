// Only track local indexes that lack a reader of their own.
(() => {
  const selectors = [
    '#rail .toc','#tocSidebarList:has(a[data-target])','nav.topics', '.field-index', '.statement-list:has(hr)', '.folio-jumps', '.chip-nav', '.gd-index-nav', '.section-links',
    'nav[aria-label="本文目录"]', 'nav[aria-label="主题目录"]', 'details.topics nav',
    '#sidebar-index'
  ];
  const groups = [...document.querySelectorAll(selectors.join(','))].map(nav => {
    const list = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
      link, target:document.getElementById(decodeURIComponent(link.hash.slice(1)))
    })).filter(entry => entry.target);
    return {nav,list};
  }).filter(group => group.list.length);
  if (groups.length) {
    let queued = false;
    function track() {
      queued = false;
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const edge = Math.max(120, innerHeight * .24);
      for (const group of groups) {
        const {nav,list} = group;
        let next = list[0];
        for (const entry of list) {
          const y = entry.target.getBoundingClientRect().top;
          if (y <= edge) next = entry;
        }
        if (atEnd) {
          const deep = list.find(({link,target}) => link.hash === location.hash &&
            target.getBoundingClientRect().top >= 0 && target.getBoundingClientRect().top < innerHeight);
          next = deep || list[list.length - 1];
        }
        if (group.current === next) continue;
        if (nav.matches('#tocSidebarList,#rail .toc')) {
          group.current?.link.classList.remove('active');
          next.link.classList.add('active');
        }
        group.current?.link.removeAttribute('aria-current');
        next.link.setAttribute('aria-current','location');
        group.current = next;
        if (getComputedStyle(nav).position !== 'sticky' || nav.clientHeight >= nav.scrollHeight) continue;
        const box = nav.getBoundingClientRect(), item = next.link.getBoundingClientRect();
        if (item.top < box.top || item.bottom > box.bottom) nav.scrollTop += item.top - box.top - nav.clientHeight / 2;
      }
    }
    function schedule() {
      if (!queued) requestAnimationFrame(track);
      queued = true;
    }
    window.addEventListener('scroll',schedule,{passive:true});
    for (const event of ['load','resize','pageshow','hashchange']) window.addEventListener(event,schedule);
    track();
  }

  const rail = document.querySelector('#rail');
  const toggle = document.querySelector('#tocBtn');
  if (rail && toggle) {
    const update = () => {
      const open = rail.classList.contains('open');
      const active = rail.querySelector('a.active');
      if (open && active) rail.scrollTop = active.offsetTop - rail.clientHeight / 2;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.title = open ? '收起目次' : '打开目次';
      toggle.setAttribute('aria-label',toggle.title);
    };
    new MutationObserver(update).observe(rail,{attributes:true,attributeFilter:['class']});
    update();
  }

  // Keep one link list across breakpoints so each chapter retains its destination.
  const lecture = document.querySelector('nav.dots');
  const nav = lecture || document.querySelector('.study-body .study-index[aria-label="专题章节"]');
  if (!nav) return;
  const current = () => nav.querySelector(lecture ? 'a.on' : 'a[aria-current="page"]');
  const narrow = matchMedia(lecture ? '(max-width:1100px)' : '(max-width:830px)');
  const home = document.createComment('chapter navigation');
  nav.before(home);
  const picker = document.createElement('details');
  picker.className = 'chapter-picker';
  const summary = document.createElement('summary');
  const number = document.createElement('span');
  if (lecture) {
    picker.classList.add('lecture-index','wrap');
    number.textContent = '五幕';
    nav.addEventListener('click', e => {
      if (e.target.closest('a') && !e.ctrlKey && !e.metaKey && !e.shiftKey) picker.open = false;
    });
  } else {
    const code = current()?.querySelector('span')?.textContent;
    number.textContent = code ? '第 ' + Number(code) + ' 章' : '';
  }
  summary.append(lecture ? '章节目录' : '专题目录', number);
  picker.append(summary);
  picker.addEventListener('toggle', () => {
    const active = current();
    if (picker.open && active) {
      const box = nav.getBoundingClientRect();
      nav.scrollTop += active.getBoundingClientRect().top - box.top - (nav.clientHeight-active.offsetHeight)/2;
    }
  });
  if (lecture) {
    document.addEventListener('pointerdown', e => {
      if (picker.open && !picker.contains(e.target)) picker.open = false;
    });
    document.addEventListener('focusin', e => {
      if (picker.open && !picker.contains(e.target)) picker.open = false;
    });
  }
  picker.addEventListener('keydown', e => {
    if (e.key === 'Escape' && picker.open) {
      picker.open = false;
      summary.focus({preventScroll:true});
    }
  });
  function placeIndex() {
    if (narrow.matches) {
      if (lecture) document.querySelector('header.hero').after(picker);
      else nav.before(picker);
      picker.append(nav);
    } else if (picker.isConnected) {
      home.after(nav);
      picker.remove();
      picker.open = false;
    }
  }
  narrow.addEventListener('change',placeIndex);
  placeIndex();
})();
