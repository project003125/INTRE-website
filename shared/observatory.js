(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  drawSky(document.querySelector('.atlas'));

  const figure = document.querySelector('.anatomy');
  if (!figure) return;
  const panel = figure.querySelector('.specimen');
  const layers = [...panel.querySelectorAll('img')];
  const sources = layers.map(layer => layer.src);
  const range = panel.querySelector('input');
  const controls = [...figure.querySelectorAll('figcaption [role=group] button')];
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
    const width = viewer?.open || pixels > 800 ? 1440 : 800;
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
  window.addEventListener('resize', () => {
    clearTimeout(upgradeTimer);
    if (!figure.hasAttribute('aria-busy')) {
      upgradeTimer = setTimeout(() => sharpen(Number(figure.dataset.view), request), 240);
    }
  }, {passive:true});

  // Move the live comparison into the dialog so angle, split and decoded
  // images stay identical. Keep the original caption's space while open.
  const viewer = figure.querySelector('.plate-viewer');
  const expand = figure.querySelector('.plate-open');
  if (viewer?.showModal && expand) {
    const bar = expand.parentElement;
    const stage = viewer.querySelector('.plate-stage');
    const tools = viewer.querySelector('.plate-tools');
    const scene = panel.parentElement;
    expand.hidden = false;
    expand.addEventListener('click', () => {
      bar.style.minHeight = bar.offsetHeight + 'px';
      stage.append(panel);
      tools.append(controls[0].parentElement, caption);
      viewer.showModal();
      sharpen(Number(figure.dataset.view), request);
    });
    viewer.querySelector('button').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const box = viewer.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) viewer.close();
    });
    viewer.addEventListener('close', () => {
      scene.prepend(panel);
      expand.before(controls[0].parentElement, caption);
      bar.style.removeProperty('min-height');
      expand.focus({ preventScroll: true });
    });
  }

  select(0);

  // A static, seeded field. The streamlines are decorative, not measured data.
  // Only redraw after a change of size, never while the reader is scrolling.
  function drawSky(host) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'atlas-sky';
    host.prepend(canvas);
    const red = document.body.dataset.domain === 'silicon';
    const ice = red ? '#ff9d9e' : '#90cfff';
    const light = red ? '#fff1e7' : '#e4f4ff';
    const beam = red ? '#ff4060' : '#379bff';
    const main = host.querySelector('.atlas-main');

    function paint() {
      const w = host.clientWidth, h = main.offsetHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 2, 3200/w);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      let seed = 4206;
      const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const narrow = w <= 800;
      const count = Math.min(2100, Math.round(w * h / 720));
      function star(x, y, r, strength) {
        ctx.globalAlpha = strength;
        if (r > 1.47 && strength > .42) {
          const flare = ctx.createRadialGradient(x,y,0,x,y,6*r);
          flare.addColorStop(0,light);
          flare.addColorStop(.10,ice + '77');
          flare.addColorStop(1,beam + '00');
          ctx.fillStyle = flare;
          ctx.fillRect(x-6*r,y-6*r,12*r,12*r);
          ctx.fillStyle = light;
          ctx.fillRect(x-.35,y-3*r,.7,6*r);
          ctx.fillRect(x-3*r,y-.35,6*r,.7);
        }
        ctx.fillStyle = r > .85 ? light : ice;
        ctx.beginPath();
        ctx.arc(x,y,r,0,Math.PI*2);
        ctx.fill();
      }
      for (let i=0; i<count; i++) {
        const u = rand(), v = rand();
        const clear = narrow ? v < .43 : u < .44 && u > .05 && v > .1 && v < .84;
        star(u*w,v*h,.25 + 1.3*rand()**9,(.22+.66*rand()) * (clear ? .27 : 1));
      }

      // A family of tangent curves passes behind the two instruments.
      function point(t, offset) {
        const y = narrow
          ? .59 + .18*Math.cos(t*3.6) + offset*(.045 + .14*t)
          : 1.02 - .92*t + .17*Math.sin(5.7*t) + offset*(.04 + .17*t);
        return y*h;
      }
      ctx.lineWidth = .72;
      for (let i=0; i<32; i++) {
        const offset = (i-15)/14;
        ctx.beginPath();
        for (let j=0; j<=160; j++) {
          const t = j/160;
          ctx.lineTo(t*w,point(t,offset));
        }
        ctx.strokeStyle = i%7 ? beam : ice;
        ctx.globalAlpha = (i%7 ? .13 : .31) * (1-.62*Math.abs(offset));
        ctx.stroke();
      }
      const grains = Math.min(18000,w*11);
      for (let i=0; i<grains; i++) {
        const t = rand();
        const spread = (rand()+rand()+rand()-1.5);
        const y = point(t,spread*.85)+spread*rand()*h*.13;
        const r = rand()**4;
        ctx.fillStyle = i%4 ? ice : light;
        ctx.globalAlpha = (.18+.67*r)*(1-Math.min(1,Math.abs(spread)));
        ctx.fillRect(w*t,y,.45+r,.45+r);
      }
    }
    paint();
    if ('ResizeObserver' in window) new ResizeObserver(paint).observe(main);
    else window.addEventListener('resize', paint);
  }
})();
