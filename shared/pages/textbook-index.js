// Keep the part index in sync for anchor jumps, scrolling and restored positions.
(function () {
  const links = Array.from(document.querySelectorAll('.book-parts a'));
  const parts = links.map(link => document.getElementById(link.hash.slice(1)));
  const rail = document.querySelector('.book-parts');
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', '跳转到篇或附录');
  parts.forEach((part, i) => {
    const heading = part.querySelector('h2').cloneNode(true);
    heading.querySelector('small').remove();
    const title = Array.from(heading.childNodes, node => node.textContent).join(' · ');
    picker.add(new Option(title, links[i].hash));
  });
  picker.addEventListener('change', () => {
    document.querySelector('.book-intro').open = false;
    if (location.hash !== picker.value) location.hash = picker.value;
    else document.querySelector(picker.value).scrollIntoView();
  });
  rail.append(picker);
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
    picker.selectedIndex = active;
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
