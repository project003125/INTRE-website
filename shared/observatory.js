(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  drawSky(document.querySelector('.atlas'));

  const figure = document.querySelector('.anatomy');
  if (!figure) return;
  const panel = figure.querySelector('.specimen');
  const layers = [...panel.querySelectorAll('img')];
  const sources = layers.map(layer => layer.src);
  const range = panel.querySelector('input');
  const controls = [...figure.querySelectorAll('figcaption button')];
  const caption = figure.querySelector('.compare-hint');
  const original = caption.textContent;
  const label = layers[0].alt.split(' · ')[0];
  const splitLabel = document.createElement('span');
  splitLabel.className = 'split-label';
  splitLabel.setAttribute('aria-hidden', 'true');
  panel.append(splitLabel);

  // Never mix angles or resolutions across the wipe. Cache decoded pairs and
  // discard failed promises so that a later selection can retry.
  const cache = new Map();
  const best = new Map();
  let request = 0, upgradeTimer;
  function projection(index, width) {
    const key = index + '/' + width;
    if (cache.has(key)) return cache.get(key);
    const pair = Promise.all(sources.map(async source => {
      const image = new Image();
      const suffix = width === 1440 ? '' : '-' + width;
      if (width > 384) image.fetchPriority = 'low';
      const version = width === 1440 && source.includes('cortex-') ? '?v=3' : '';
      image.src = source.replace('0-384.webp', index + suffix + '.webp' + version);
      await image.decode();
      return image;
    })).then(images => {
      if ((best.get(index)?.width || 0) < width) best.set(index, {width, images});
      return best.get(index);
    });
    cache.set(key, pair);
    pair.catch(() => cache.delete(key));
    return pair;
  }

  function compare() {
    figure.style.setProperty('--split', range.value + '%');
    splitLabel.textContent = '表面 ' + range.value + '%  ·  网格 ' + (100 - range.value) + '%';
    range.setAttribute('aria-valuetext', '表面 ' + range.value + '%，网格 ' + (100 - range.value) + '%');
  }
  function paintPair(index, pair) {
    layers.forEach((layer, i) => {
      if (layer.src !== pair.images[i].src) layer.src = pair.images[i].src;
    });
    layers[0].alt = label + ' · ' + controls[index].textContent;
    figure.dataset.view = index;
    figure.dataset.resolution = pair.width;
    range.hidden = false;
    figure.classList.add('ready');
    caption.textContent = original;
    caption.classList.remove('error');
    controls.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
  }
  function sharpen(index, current) {
    if (navigator.connection?.saveData || !figure.getClientRects().length) return;
    const pixels = panel.clientWidth * devicePixelRatio;
    const width = pixels > 800 ? 1440 : 800;
    if (best.get(index)?.width >= width) return;
    projection(index, width).then(pair => {
      if (current === request) paintPair(index, pair);
    }).catch(() => { /* The complete preview remains usable offline. */ });
  }
  async function select(index) {
    const current = ++request;
    clearTimeout(upgradeTimer);
    const changing = Number(figure.dataset.view) !== index;
    figure.setAttribute('aria-busy', 'true');
    const waiting = setTimeout(() => {
      if (current === request) caption.textContent = '正在加载' + controls[index].textContent + '图…';
    }, 240);
    try {
      const pair = best.get(index) || await projection(index, 384)
        .catch(() => projection(index, 800))
        .catch(() => projection(index, 1440));
      if (request !== current) return;
      paintPair(index, pair);
      if (changing && !reduced.matches && panel.animate) {
        panel.getAnimations().forEach(animation => animation.cancel());
        panel.animate([{opacity:.8,scale:'.99'},{opacity:1,scale:'1'}], {duration:170,easing:'ease-out'});
      }
      upgradeTimer = setTimeout(() => sharpen(index, current), 240);
    } catch {
      if (request !== current) return;
      caption.textContent = '视图加载失败，请重试';
      caption.classList.add('error');
    } finally {
      clearTimeout(waiting);
      if (request === current) figure.removeAttribute('aria-busy');
    }
  }
  range.addEventListener('input', compare);
  compare();
  controls.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    if (index) projection(index, 384);
  });
  select(0);
  window.addEventListener('resize', () => {
    clearTimeout(upgradeTimer);
    if (!figure.hasAttribute('aria-busy')) {
      upgradeTimer = setTimeout(() => sharpen(Number(figure.dataset.view), request), 240);
    }
  }, {passive:true});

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
