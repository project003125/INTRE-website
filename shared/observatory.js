(() => {
  const figure = document.querySelector('.atlas-figure');
  const img = figure.querySelector('img');
  const mesh = figure.querySelector('.triangles');
  const range = figure.querySelector('input[type=range]');
  const controls = figure.querySelectorAll('button');
  const caption = figure.querySelector('figcaption span');
  const original = caption.textContent;
  const label = img.alt.split(' · ')[0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = mesh ? [img, mesh] : [img];
  const sources = layers.map(layer => layer.src);
  let request = 0;

  function compare() {
    figure.style.setProperty('--split', range.value + '%');
    range.setAttribute('aria-valuetext', '表面 ' + range.value + '%，网格 ' + (100 - range.value) + '%');
  }
  function enableComparison() {
    if (!range) return;
    compare();
    range.hidden = false;
    figure.classList.add('ready');
  }
  function showError() {
    caption.textContent = '视图加载失败，请重试';
    caption.classList.add('error');
  }
  if (range) {
    range.addEventListener('input', compare);
    Promise.all(layers.map(layer => layer.decode())).then(() => {
      if (!request) enableComparison();
    }).catch(() => { if (!request) showError(); });
  }

  // Decode both projections before swapping so the anatomical labels and
  // the divider always belong to the same view, even after rapid clicks.
  controls.forEach((button, index) => button.addEventListener('click', async () => {
    const current = ++request;
    figure.setAttribute('aria-busy', 'true');
    try {
      const next = await Promise.all(sources.map(async source => {
        const image = new Image();
        image.src = source.replace('0.webp', index + '.webp');
        await image.decode();
        return image;
      }));
      if (request !== current) return;
      caption.textContent = original;
      caption.classList.remove('error');
      layers.forEach((layer,i) => { layer.src = next[i].src; });
      img.alt = label + ' · ' + button.textContent;
      figure.dataset.view = index;
      enableComparison();
      controls.forEach(item => item.setAttribute('aria-pressed', item === button));
      const panel = figure.querySelector('.specimen') || img;
      if (!reduced.matches && panel.animate) panel.animate([{opacity:.6},{opacity:1}], {duration:240});
    } catch {
      if (request === current) showError();
    } finally {
      if (request === current) figure.removeAttribute('aria-busy');
    }
  }));

  drawSky(document.querySelector('.atlas'));

  // A quiet background behind the plate. Positions are decorative, not data.
  function drawSky(host) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'atlas-sky';
    host.prepend(canvas);
    const red = document.body.dataset.domain === 'silicon';
    const tint = red ? '#ff9fa7' : '#84bcff';
    const pearl = red ? '#ffe9e7' : '#ddecff';
    let stars, width, height, visible = true, frame = 0, last = 0, elapsed = 0;

    function size() {
      width = host.clientWidth;
      height = host.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      let seed = 4206;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const count = Math.min(510, Math.max(95, Math.round(width * height / 3560)));
      stars = Array.from({length:count}, (_,i) => {
        const u = random(), v = random();
        const clear = width <= 800 ? v < .45 : u < .44 && v > .1 && v < .7;
        return {
          x: u * width, y: v * height, phase: 6.28 * random(),
          period: .28 + random() * .52, bright: i % 15 === 0,
          r: .42 + random() ** 3 * .85, strength: clear ? .48 : 1
        };
      });
      paint();
    }

    function paint() {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const {x, y, phase, period, r, bright, strength} = star;
        const a = phase + elapsed * period;
        star.u = x + 14 * Math.sin(.17 * a);
        star.v = y + 10 * Math.cos(.26 * a);
        const alpha = (.39 + .25 * Math.sin(a)) * strength;
        if (bright) {
          ctx.fillStyle = tint;
          ctx.globalAlpha = alpha * .13;
          ctx.beginPath();
          ctx.arc(star.u,star.v,3.6,0,Math.PI*2);
          ctx.fill();
        }
        ctx.fillStyle = bright || r > .9 ? pearl : tint;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(star.u,star.v,bright ? 1.35 : r,0,Math.PI*2);
        ctx.fill();
      }
      // Sparse, very faint links echo the earlier constellation without crossing the model.
      ctx.strokeStyle = tint;
      ctx.lineWidth = .7;
      for (let i=0; i<stars.length; i+=4) {
        for (let j=0; j<i; j+=4) {
          const a = stars[i], b = stars[j];
          const d = (a.u-b.u)**2 + (a.v-b.v)**2;
          if (d>135**2) continue;
          ctx.globalAlpha = .15*(1-d/135**2)*a.strength*b.strength;
          ctx.beginPath();
          ctx.moveTo(a.u,a.v);
          ctx.lineTo(b.u,b.v);
          ctx.stroke();
        }
      }
    }
    function animate(now) {
      if (now - last >= 50) {
        elapsed += Math.min(100, now-last) / 1000;
        last = now;
        paint();
      }
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(animate);
    }
    size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(host);
    else window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(host);
    }
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    sync();
  }
})();
