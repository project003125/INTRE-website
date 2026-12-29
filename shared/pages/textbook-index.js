// Keep the part index in sync for anchor jumps, scrolling and restored positions.
(function () {
  const links = Array.from(document.querySelectorAll('.book-parts a'));
  const parts = links.map(link => document.getElementById(link.hash.slice(1)));
  const rail = document.querySelector('.book-parts');
  const directory = rail.closest('.book-directory');
  const items = links.map((a,i) => {
    const heading = parts[i].querySelector('h2').cloneNode(true);
    heading.querySelector('small').remove();
    const code = heading.querySelector('span')?.textContent || a.querySelector('span').textContent;
    const title = a.textContent.replace(a.querySelector('span').textContent, '').trim();
    return {href:a.hash, code, title};
  });
  const picker = window.IntreIndex({
    host:directory, name:'全书目录', kind:'parts', items,
    beforeOpen:() => { directory.querySelector('.book-intro').open = false; }
  });
  rail.after(picker.trigger);
  let current, pending;
  function update() {
    pending = false;
    let active = 0;
    const top = parseFloat(getComputedStyle(parts[0]).scrollMarginTop) + 16;
    parts.forEach((part, i) => {
      if (part.getBoundingClientRect().top <= top) active = i;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) active = parts.length - 1;
    if (current === links[active]) return;
    const item = items[active];
    picker.update(active, item.code + ' · ' + item.title);
    if (current) current.removeAttribute('aria-current');
    current = links[active];
    current.setAttribute('aria-current', 'location');
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  update();
})();
