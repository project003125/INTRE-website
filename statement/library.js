// The static HTML is the complete, unfiltered index. An essay can belong to several topics.
(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const entries = all('#essay-list li');
  const topics = all('.topic-links a');
  const headings = all('.topic-note');
  const questions = one('#questions');
  const preface = one('#preface');
  const collection = one('.collection');
  const toggle = one('#summary-switch');
  const header = one('.site-nav');
  const counts = new Map();
  const matches = (entry, id) => id === '0' || entry.dataset.topics.split(' ').includes(id);
  const route = id => id === '0' ? '#contents' : '#topic-' + id;
  const storage = 'intre.statement.';
  function read(key) {
    try { return JSON.parse(sessionStorage.getItem(storage + key)); } catch { return null; }
  }
  function store(key, value) {
    try { sessionStorage.setItem(storage + key, JSON.stringify(value)); } catch {}
  }
  let current;
  for (const a of topics) {
    const id = a.dataset.topic;
    a.href = route(id);
    const count = entries.filter(entry => matches(entry, id)).length;
    counts.set(id, count);
    const total = document.createElement('small');
    total.textContent = count;
    total.setAttribute('aria-label', count + ' 篇');
    a.append(total);
  }
  const picker = window.IntreIndex?.({
    host:one('.collection-heading'), kind:'topics', name:'选择主题',
    items:topics.map(a => ({
      title:a.querySelector('span').textContent,
      code:a.querySelector('em')?.textContent || '', href:a.hash
    })),
    choose:index => choose(topics[index].dataset.topic)
  });
  if (picker) {
    one('#collection-name').append(picker.trigger);
    collection.classList.add('has-picker');
  }
  function compact(on) {
    collection.classList.toggle('compact', on);
    toggle.setAttribute('aria-expanded', String(!on));
    toggle.querySelector('span').textContent = on ? '显示摘要' : '收起摘要';
    store('compact', on);
  }
  compact(read('compact') === true);
  toggle.hidden = false;
  toggle.addEventListener('click', () => compact(!collection.classList.contains('compact')));

  function render(id) {
    current = id;
    const selected = topics.find(a => a.dataset.topic === id);
    const label = selected.querySelector('span').textContent;
    for (const a of topics) {
      if (a === selected) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    picker?.update(topics.indexOf(selected), label);
    one('#collection-name strong').textContent = label;
    one('#collection-size').textContent = counts.get(id) + ' 篇';
    for (const note of headings) note.hidden = note.id !== route(id).slice(1);
    for (const entry of entries) {
      entry.hidden = !matches(entry, id);
      const a = entry.querySelector('a');
      const url = new URL(a.href);
      if (id === '0') url.searchParams.delete('from');
      else url.searchParams.set('from', 'topic-' + id);
      a.href = url;
      // Secondary topics show the original subject of the essay as well.
      const topic = entry.querySelector('.entry-topic');
      if (topic) topic.hidden = id === entry.dataset.topics.split(' ')[0];
    }
    one('.empty-topic').hidden = counts.get(id) > 0;
    for (const node of all('.topic-extra, .topic-quote')) node.hidden = node.dataset.for !== id;
    const prompts = all('#questions li');
    for (const li of prompts) {
      li.hidden = id !== '0' && li.dataset.for !== id;
      const a = li.querySelector('a');
      a.href = route(li.dataset.for);
      a.hidden = id !== '0';
    }
    questions.hidden = !prompts.some(node => !node.hidden);
    questions.open = !questions.hidden && id !== '0';
    document.title = (id === '0' ? '' : label + ' · ') + '自述 · 慧执 INTRE';
  }
  function measure() {
    collection.style.setProperty('--nav-edge', Math.ceil(header.getBoundingClientRect().bottom) + 'px');
  }
  measure();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(header);
  else window.addEventListener('resize', measure);
  function align() {
    measure();
    collection.scrollIntoView({block:'start', behavior:'instant'});
  }
  function snapshot() {
    return { id:current, y:window.scrollY, width:window.innerWidth, intro:preface.open, questions:questions.open };
  }
  function remember() {
    history.replaceState({...history.state, shelf:snapshot()}, '');
  }
  function choose(id) {
    const previous = collection.getBoundingClientRect().top;
    if (id !== current || location.hash !== route(id)) {
      remember();
      history.pushState(null, '', route(id));
      render(id);
    }
    if (previous < header.getBoundingClientRect().bottom || previous > innerHeight * .55) align();
  }
  function normalClick(e) {
    return e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  }
  collection.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || !normalClick(e)) return;
    if (a.matches('.topic-links a, #questions a')) {
      e.preventDefault();
      choose(a.dataset.topic || a.closest('li').dataset.for);
    } else if (a.matches('.essay-link, .infinite')) {
      remember();
      store('position', {...snapshot(), path:new URL(a.href).pathname});
    }
  });
  function followLocation(saved) {
    const topic = topics.find(a => a.hash === location.hash);
    const anchor = document.getElementById(location.hash.slice(1));
    const id = topic ? topic.dataset.topic : '0';
    picker?.close(false);
    if (current !== id) render(id);
    if (saved && saved.id === id) {
      preface.open = saved.intro;
      questions.open = saved.questions;
      if (saved.width === innerWidth) window.scrollTo({top:saved.y, behavior:'instant'});
      else align();
    } else if (anchor && preface.contains(anchor)) {
      preface.open = true;
      anchor.scrollIntoView({block:'start',behavior:'instant'});
    } else if (anchor === questions) {
      questions.open = true;
      questions.scrollIntoView({block:'start',behavior:'instant'});
    } else if (topic || anchor === collection) {
      align();
    }
  }
  // The back button uses history.state. An explicit return link gets a one-use bookmark.
  const back = read('return');
  store('return', null);
  const saved = back && back.route === location.hash ? back : history.state?.shelf;
  followLocation(saved);
  window.addEventListener('pageshow', () => {
    if (saved && !history.state?.shelf) history.replaceState({...history.state, shelf:saved}, '');
    if (history.state?.shelf) followLocation(history.state.shelf);
    else if (location.hash.startsWith('#topic-')) align();
  });
  window.addEventListener('popstate', event => followLocation(event.state?.shelf));
  window.addEventListener('hashchange', () => {
    if (!history.state?.shelf) followLocation();
  });
})();
