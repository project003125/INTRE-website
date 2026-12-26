/* Reading aids for the carbon research modules. All section addresses are native links. */
(() => {
  'use strict';
  const main = document.getElementById('main-content');
  const rail = main.querySelector('.chapter-line');
  const track = rail.querySelector('.chapter-track');
  const links = Array.from(track.children).filter(link => !link.hasAttribute('data-chapter-page'));
  const headings = links.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('.site-nav');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let pending = false;

  function fadeEdges() {
    track.classList.toggle('more-left', track.scrollLeft > 1);
    track.classList.toggle('more-right', track.scrollWidth - track.scrollLeft > track.clientWidth + 1);
  }
  function measure() {
    const height = Math.ceil(header.getBoundingClientRect().height);
    main.style.setProperty('--bar-height', height + 'px');
    fadeEdges();
    schedule();
  }
  function trackReading() {
    pending = false;
    const edge = header.getBoundingClientRect().bottom + rail.offsetHeight + 32;
    let active = 0;
    headings.forEach((h, i) => {
      if (h.getBoundingClientRect().top <= edge) active = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      const hashIndex = links.findIndex(link => link.hash === location.hash);
      active = hashIndex > active ? hashIndex : links.length - 1;
    }
    if (current === active) return;
    if (current >= 0) links[current].removeAttribute('aria-current');
    current = active;
    const link = links[active];
    link.setAttribute('aria-current', 'location');
    if (track.scrollWidth > track.clientWidth) {
      const center = link.offsetLeft + link.offsetWidth / 2;
      track.scrollTo({left: center - track.clientWidth / 2, behavior: reduced.matches ? 'instant' : 'smooth'});
    }
  }
  function schedule() {
    if (!pending) requestAnimationFrame(trackReading);
    pending = true;
  }
  measure();
  track.addEventListener('scroll', fadeEdges, {passive:true});
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('hashchange', schedule);
  window.addEventListener('resize', measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(main);
  }

  const matrix = main.querySelector('#matrix');
  if (matrix) {
    const cells = Array.from(matrix.querySelectorAll('.mx-cell'));
    const labels = matrix.querySelectorAll('.mx-label');
    const detail = matrix.querySelector('figcaption a');
    function select(cell) {
      const index = cells.indexOf(cell);
      const label = cell.getAttribute('aria-label');
      const [module, ...parts] = label.split(' ',1)[0].split('-');
      const code = parts.join('-');
      cells.forEach(button => {
        button.setAttribute('aria-pressed', String(button === cell));
        button.tabIndex = button === cell ? 0 : -1;
      });
      labels.forEach((axis, i) => axis.classList.toggle('marked',
        i === index % 7 + 1 || i === Math.floor(index / 7) + 8));
      detail.href = module.toLowerCase() + '/#' + code.toLowerCase();
      detail.querySelector('strong').textContent = module + '-' + code;
      detail.querySelector('span').textContent = label.slice(label.indexOf(' ') + 1);
    }
    matrix.addEventListener('click', e => {
      if (cells.includes(e.target)) select(e.target);
    });
    matrix.addEventListener('keydown', e => {
      const index = cells.indexOf(e.target);
      if (index < 0) return;
      const moves = {ArrowRight:1, ArrowLeft:-1, ArrowUp:-7, ArrowDown:7};
      if (!(e.key in moves)) return;
      e.preventDefault();
      const cell = cells[index + moves[e.key]];
      if (cell) {
        select(cell);
        cell.focus();
      }
    });
    select(matrix.querySelector('[aria-pressed="true"]'));
  }

  // The first diagram is off screen when the visitor changes the ferry conditions.
  const crossing = main.querySelector('#crossing');
  if (crossing) {
    const comparison = main.querySelector('.comparison');
    const chart = crossing.querySelector('svg').cloneNode(true);
    chart.querySelector('defs').remove();
    chart.querySelector('title').remove();
    chart.removeAttribute('aria-labelledby');
    chart.setAttribute('aria-hidden', 'true');
    const label = chart.querySelector('#sailing');
    label.classList.add('sailing');
    label.removeAttribute('id');
    const frame = document.createElement('div');
    frame.className = 'river inset-river';
    frame.append(chart);
    comparison.querySelector('fieldset').after(frame);
    function sync() {
      frame.dataset.case = crossing.dataset.case;
      label.textContent = crossing.querySelector('#sailing').textContent;
    }
    sync();
    main.querySelector('#variants').addEventListener('change', sync);
  }

  // Preserve the original table whenever grouped rows or columns need comparison.
  main.querySelectorAll('table.table').forEach(table => {
    if (!table.tHead || table.tHead.rows.length !== 1 || table.querySelector('[rowspan],[colspan]')) return;
    const headers = Array.from(table.tHead.rows[0].cells, cell => cell.textContent.trim());
    const rows = Array.from(table.tBodies).flatMap(body => Array.from(body.rows));
    if (headers.length < 3 || headers.includes('') || rows.some(row => row.cells.length !== headers.length)) return;
    rows.forEach(row => Array.from(row.cells).forEach((cell,i) => {
      cell.dataset.field = headers[i];
    }));
    table.classList.add('field-rows');
  });
})();
