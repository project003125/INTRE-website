(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  drawSky(document.querySelector('.atlas'));

  const figure = document.querySelector('.atlas-figure');
  if (!figure) return;
  const img = figure.querySelector('img');
  const mesh = figure.querySelector('.triangles');
  const range = figure.querySelector('input[type=range]');
  const controls = figure.querySelectorAll('figcaption button');
  const caption = figure.querySelector('.compare-hint');
  const original = caption.textContent;
  const label = img.alt.split(' · ')[0];
  const layers = mesh ? [img, mesh] : [img];
  const sources = layers.map(layer => layer.src);
  let request = 0;
  const cache = new Map();
  const splitLabel = document.createElement('span');
  splitLabel.className = 'split-label';
  splitLabel.setAttribute('aria-hidden', 'true');
  figure.querySelector('.specimen')?.append(splitLabel);

  // Decode on intent, never download every angle on first paint.
  function projection(index) {
    if (!cache.has(index)) {
      const pair = Promise.all(sources.map(async source => {
        const image = new Image();
        image.src = source.replace('0.webp', index + '.webp');
        await image.decode();
        return image;
      }));
      cache.set(index, pair);
      pair.catch(() => cache.delete(index));
    }
    return cache.get(index);
  }
  controls.forEach((button, index) => {
    const prepare = () => {
      if (button.getAttribute('aria-pressed') !== 'true' && !navigator.connection?.saveData) projection(index);
    };
    button.addEventListener('pointerenter', prepare);
    button.addEventListener('focus', prepare);
  });

  function compare() {
    figure.style.setProperty('--split', range.value + '%');
    splitLabel.textContent = '表面 ' + range.value + '%  ·  网格 ' + (100 - range.value) + '%';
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

  // Swap only when both projections for the requested view have decoded.
  controls.forEach((button, index) => button.addEventListener('click', async () => {
    if (!figure.hasAttribute('aria-busy') && figure.classList.contains('ready') &&
        !caption.classList.contains('error') && button.getAttribute('aria-pressed') === 'true') return;
    const current = ++request;
    figure.setAttribute('aria-busy', 'true');
    try {
      const next = await projection(index);
      if (request !== current) return;
      caption.textContent = original;
      caption.classList.remove('error');
      layers.forEach((layer,i) => { layer.src = next[i].src; });
      img.alt = label + ' · ' + button.textContent;
      figure.dataset.view = index;
      enableComparison();
      controls.forEach(item => item.setAttribute('aria-pressed', item === button));
      const panel = figure.querySelector('.specimen') || img;
      if (!reduced.matches && panel.animate) {
        panel.getAnimations().forEach(animation => animation.cancel());
        panel.animate([{opacity:.68,scale:'.98'},{opacity:1,scale:'1'}], {duration:260,easing:'ease-out'});
      }
    } catch {
      if (request === current) showError();
    } finally {
      if (request === current) figure.removeAttribute('aria-busy');
    }
  }));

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
    // Reuse one soft halo across the brighter stars.
    const halo = document.createElement('canvas');
    halo.width = halo.height = 32;
    const glow = halo.getContext('2d');
    const gradient = glow.createRadialGradient(16,16,0,16,16,16);
    gradient.addColorStop(0, pearl);
    gradient.addColorStop(.25, tint + '80');
    gradient.addColorStop(1, tint + '00');
    glow.fillStyle = gradient;
    glow.fillRect(0,0,32,32);
    let stars, pairs, width, height, visible = true, frame = 0, last = 0, elapsed = 0;

    function size() {
      width = host.clientWidth;
      height = host.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      let seed = 4206;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const count = Math.min(780, Math.max(145, Math.round(width * height / 2300)));
      stars = Array.from({length:count}, (_,i) => {
        const u = random(), v = random();
        const clear = width <= 800 ? v < .45 : u < .44 && v > .1 && v < .7;
        return {
          x: u * width, y: v * height, phase: 6.28 * random(),
          period: .44 + random() * .8, bright: i % 13 === 0,
          r: .48 + random() ** 3 * .86, strength: clear ? .36 : 1
        };
      });
      // Max displacement is bounded. Only test nearby pairs on each frame.
      pairs = [];
      for (let i = 0; i < stars.length; i += 5) {
        for (let j = 0; j < i; j += 5) {
          const a = stars[i], b = stars[j];
          if ((a.x-b.x)**2 + (a.y-b.y)**2 < 185**2) pairs.push([a,b]);
        }
      }
      paint();
    }

    function paint() {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const {x, y, phase, period, r, bright, strength} = star;
        const a = phase + elapsed * period;
        star.u = x + (12 + 5 * r) * Math.sin(.19 * a);
        star.v = y + (8 + 4 * r) * Math.cos(.29 * a);
        const alpha = (.46 + .29 * Math.sin(a)) * strength;
        if (bright) {
          const radius = 4 + r * 2 + 2 * alpha;
          ctx.globalAlpha = alpha * .65;
          ctx.drawImage(halo, star.u-radius, star.v-radius, 2*radius, 2*radius);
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
      for (const [a,b] of pairs) {
        const d = (a.u-b.u)**2 + (a.v-b.v)**2;
        if (d>135**2) continue;
        ctx.globalAlpha = .18*(1-d/135**2)*a.strength*b.strength;
        ctx.beginPath();
        ctx.moveTo(a.u,a.v);
        ctx.lineTo(b.u,b.v);
        ctx.stroke();
      }
    }
    function animate(now) {
      if (now - last >= 32) {
        elapsed += Math.min(100, now-last) / 1000;
        last = now;
        paint();
      }
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame);
      host.classList.toggle('sky-paused', !visible || document.hidden);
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
