(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const atlas = document.querySelector('.atlas');
  if (atlas) drawSky(atlas);

  const figure = document.querySelector('.anatomy');
  if (!figure) return;
  const orbitMode = figure.hasAttribute('data-brain-orbit');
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
  let request = 0;
  function projection(index) {
    if (cache.has(index)) return cache.get(index);
    const pair = Promise.all(sources.map(async source => {
      const image = new Image();
      image.src = source.replace('-0.svg', '-' + index + '.svg');
      await image.decode();
      return image;
    }));
    cache.set(index, pair);
    pair.catch(() => cache.delete(index));
    return pair;
  }

  function compare() {
    figure.style.setProperty('--split', range.value + '%');
    figure.dispatchEvent(new CustomEvent('atlas:split'));
    const layer = orbitMode ? '纤维' : '网格';
    splitLabel.textContent = '表面 ' + range.value + '%  ·  ' + layer + ' ' + (100 - range.value) + '%';
    range.setAttribute('aria-valuetext', '表面 ' + range.value + '%，' + layer + ' ' + (100 - range.value) + '%');
  }
  function paintPair(index, pair) {
    layers.forEach((layer, i) => {
      if (layer.src !== pair[i].src) layer.src = pair[i].src;
    });
    layers[0].alt = label + ' · ' + controls[index].textContent;
    figure.dataset.view = index;
    figure.dataset.resolution = 'vector';
    figure.dispatchEvent(new CustomEvent('atlas:projection', {detail: {index, images: pair}}));
    range.hidden = false;
    figure.classList.add('ready');
    caption.textContent = original;
    caption.classList.remove('error');
    controls.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
  }
  async function select(index) {
    const current = ++request;
    const changing = Number(figure.dataset.view) !== index;
    figure.setAttribute('aria-busy', 'true');
    const waiting = setTimeout(() => {
      if (current === request) caption.textContent = '正在加载' + controls[index].textContent + '图…';
    }, 240);
    try {
      const pair = await projection(index);
      if (request !== current) return;
      paintPair(index, pair);
      if (changing && !reduced.matches && panel.animate) {
        panel.getAnimations().forEach(animation => animation.cancel());
        panel.animate([{opacity:.8,scale:'.99'},{opacity:1,scale:'1'}], {duration:170,easing:'ease-out'});
      }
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
  if (!orbitMode) controls.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
  });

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

  if (orbitMode) {
    range.hidden = false;
    figure.classList.add('ready');
  } else select(0);

  // Separate the fixed sky from the moving current. Both are decorative.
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

    const starsOnly = !!host.querySelector('.state-map');
    let lastSize;
    function watchSize() {
      paint();
      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(paint);
        observer.observe(main);
        // On wide screens the frame stops growing before the sky does.
        if (!starsOnly) observer.observe(host);
      } else window.addEventListener('resize', paint);
    }
    // The carbon instrument owns its animation and pause control.
    if (starsOnly) return watchSize();

    const river = canvas.cloneNode();
    const flow = river.getContext('2d');
    if (!flow) return;
    canvas.after(river);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'sky-toggle';
    toggle.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="rest" d="M5 4h3v12H5zM12 4h3v12h-3z"/><path class="play" d="M6 3 17 10 6 17Z"/></svg>';
    host.prepend(toggle);
    let frame = 0, previous = 0, time = 0, visible = true, draw;
    let stopped = false;
    try { stopped = localStorage.getItem('intre-sky') === 'paused'; } catch {}
    function tick(now) {
      const dt = now - previous;
      if (dt >= 1000/60 - 1) {
        time += Math.min(dt, 65)/1000;
        previous = now;
        draw(time);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      const paused = stopped || reduced.matches;
      toggle.hidden = reduced.matches;
      toggle.title = paused ? '播放星河' : '暂停星河';
      toggle.setAttribute('aria-label', toggle.title);
      toggle.classList.toggle('is-paused', paused);
      host.classList.toggle('sky-paused', paused);
      if (!paused && visible && !document.hidden && draw) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    toggle.addEventListener('click', () => {
      stopped = !stopped;
      try { localStorage.setItem('intre-sky', stopped ? 'paused' : 'flow'); } catch {}
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(main);
    }

    function paint() {
      const w = host.clientWidth, h = main.offsetHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 2, 3200/w);
      const narrow = starsOnly ? w <= 800 : matchMedia('(max-width: 800px)').matches;
      const sizeKey = [w,h,ratio,narrow].join('/');
      if (sizeKey === lastSize) return;
      lastSize = sizeKey;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      let seed = 4206;
      const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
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

      if (starsOnly) return;

      // Keep the bends in the space between the wordmark and the instrument.
      // Each cubic control carries x, y and the local half-width of the stream.
      const rect=main.getBoundingClientRect();
      const gap=rect.left+.44*rect.width;
      const seam=(main.querySelector('.atlas-copy').getBoundingClientRect().bottom
        - rect.top + 14)/h;
      const bend=Math.min(rect.width*.048,h*.102);
      const upper=Math.max(gap-bend, rect.left+Math.min(500,w*.298)+rect.width*.052)/w;
      const lower=(gap+bend)/w;
      // Let the silicon layers read through the tighter mobile curve.
      canvas.style.opacity=narrow ? '.57' : '1';
      river.style.opacity=narrow ? '.74' : '1';
      const knots = narrow ? [
        [-.12,.82,1.5], [.16,.79,.92], [.59,.74,.68], [.59,seam+.19,.58],
        [.59,seam+.08,.5], [.12,seam+.135,.48], [.12,seam+.063,.45],
        [.12,seam-.032,.38], [.74,seam+.05,.75], [.89,seam-.07,.81],
        [1.02,seam-.17,.86], [1.02,.12,1.1], [.83,-.07,1.65]
      ] : [
        [-.06,.883,1.28], [.14,.979,1.08], [lower,.964,1], [lower,.714,.65],
        [lower,.56,.45], [upper,.433,.46], [upper,.295,.58],
        [upper,.036,.84], [.71,.008,.95], [1.06,.08,1.44]
      ];
      const breadth = Math.min(h*.091,w*(narrow ? .062 : .051),82);
      // Resample by distance so a particle moves at constant speed around a bend.
      const spine = [];
      let length = 0;
      for (let i=0; i<knots.length-1; i+=3) {
        for (let j=i ? 1 : 0; j<=240; j++) {
          const t=j/240, u=1-t;
          const cubic = k => u**3*knots[i][k] + 3*u*u*t*knots[i+1][k]
            + 3*u*t*t*knots[i+2][k] + t**3*knots[i+3][k];
          const x=w*cubic(0), y=h*cubic(1), radius=breadth*cubic(2);
          const prev=spine[spine.length-1];
          if (prev) length += Math.hypot(x-prev.x,y-prev.y);
          spine.push({x,y,radius,length});
        }
      }
      const path = [];
      const steps = Math.ceil(length/2);
      for (let j=0, i=1; j<=steps; j++) {
        const distance=length*j/steps;
        while (i<spine.length-1 && spine[i].length<distance) i++;
        const a=spine[i-1], b=spine[i], ds=b.length-a.length;
        const t=(distance-a.length)/ds;
        const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t;
        const width=a.radius+(b.radius-a.radius)*t;
        path.push({x,y,width,
          twist:Math.sin(j/steps*13),fold:Math.cos(j/steps*17+.5)});
      }
      for (let j=0; j<=steps; j++) {
        const a=path[Math.max(0,j-2)], b=path[Math.min(steps,j+2)];
        const scale=path[j].width/Math.hypot(b.x-a.x,b.y-a.y);
        path[j].nx=(a.y-b.y)*scale;
        path[j].ny=(b.x-a.x)*scale;
      }
      // Three sheets interlace. A dark gap between the warm and cool strands
      // stays visible even in the still frame used for reduced motion.
      const colors=['#ffbd70','#ff5269','#fa78b3'];
      function sample(p,lane,band) {
        const d=lane + (band===0 ? .43*p.twist : band===1 ? -.48*p.twist : .77*p.fold);
        return [p.x+d*p.nx,p.y+d*p.ny];
      }
      function sprite(color,core) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=64;
        const brush=tile.getContext('2d');
        const halo=brush.createRadialGradient(32,32,0,32,32,32);
        halo.addColorStop(0,core ? '#fffcdf' : color);
        halo.addColorStop(.11,color+(core ? 'ef' : 'cc'));
        halo.addColorStop(.38,color+'47');
        halo.addColorStop(1,color+'00');
        brush.fillStyle=halo;
        brush.fillRect(0,0,64,64);
        return tile;
      }
      const fog=['#ff4b0f','#fd002d','#bd0468'].map(c=>sprite(c,false));
      const lights=colors.map(c=>sprite(c,true));
      const scatter=()=>rand()+rand()+rand()-1.5;
      // Bake diffuse clouds, fine filaments and granular star clusters once.
      for (let i=0;i<steps*2;i++) {
        const p=path[Math.floor(rand()*steps)], band=i%3;
        const [x,y]=sample(p,scatter()*.9,band);
        const r=(.24+rand()**2*1.8)*p.width;
        ctx.globalAlpha=(.049+rand()*.048)*Math.min(1,31/r);
        ctx.drawImage(fog[band],x-r,y-r,r*2,r*2);
      }
      ctx.globalCompositeOperation='lighter';
      for (let i=0;i<86;i++) {
        const band=i%3, offset=scatter()*(i<65 ? .48 : 1.22);
        const phase=rand()*6.28, pitch=7+rand()*7;
        ctx.strokeStyle=colors[band];
        ctx.lineWidth=.36+rand()*.53;
        ctx.globalAlpha=i%13===0 ? .51/(1+Math.abs(offset)) : .04+.09*rand();
        ctx.beginPath();
        for (let j=0;j<=steps;j+=2) {
          const lane=offset+(.085+.25*Math.abs(offset))*Math.sin(phase+pitch*j/steps);
          const [x,y]=sample(path[j],lane,band);
          ctx.lineTo(x,y);
        }
        ctx.stroke();
        if (i%13===0) {
          for (const width of [3,7,15]) {
            ctx.globalAlpha=.34/(width*(1+Math.abs(offset)));
            ctx.lineWidth=width;
            ctx.stroke();
          }
        }
      }
      // Concentrate small dust clouds at irregular intervals along the arms.
      for (let i=0;i<steps/4;i++) {
        const band=i%3, middle=Math.floor(rand()*steps), lane=scatter()*1.7;
        for (let j=0;j<14;j++) {
          const p=path[Math.min(steps,Math.max(0,middle+Math.round(scatter()*11)))];
          const [x,y]=sample(p,lane+scatter()*.33,band);
          const r=1+rand()**3*9;
          ctx.globalAlpha=.09+rand()*.22;
          ctx.drawImage(lights[band],x-r,y-r,r*2,r*2);
        }
      }
      const grains=Math.min(53000,steps*(narrow ? 15 : 41));
      for (let i=0;i<grains;i++) {
        const band=i%3, p=path[Math.floor(rand()*steps)];
        const lane=scatter()*(.32+rand()**2*3.15);
        const [x,y]=sample(p,lane,band);
        const size=rand()**7*1.23;
        ctx.fillStyle=i%5 ? colors[band] : light;
        ctx.globalAlpha=(.19+rand()*.57)*(1-Math.min(.8,Math.abs(lane)*.5));
        ctx.fillRect(x+rand()*2,y+rand()*2,.46+size,.46+size);
      }
      ctx.globalCompositeOperation='source-over';

      const density=Math.min(1.5,ratio);
      river.width=Math.round(w*density);
      river.height=Math.round(h*density);
      flow.setTransform(density,0,0,density,0,0);
      // Interpolate both the head and the tail. Stepping whole samples here
      // makes the slower sparks judder on high-density screens.
      function position(pos,s) {
        const j=Math.floor(pos), t=pos-j;
        const [x0,y0]=sample(path[j],s.lane,s.band);
        const [x1,y1]=sample(path[j+1],s.lane,s.band);
        return [x0+(x1-x0)*t,y0+(y1-y0)*t];
      }
      const stars=Array.from({length:Math.min(1450,steps)},(_,i)=>{
        const depth=rand()**2;
        return {start:rand(), speed:(narrow ? 16 : 30)*(1+depth*2.6),
          lane:scatter()*(i%17 ? 1.8 : .85),band:i%3,phase:rand()*6.28,
          size:.63+depth*1.24,bright:i%17===0,trail:i%85===0};
      });
      draw = seconds => {
        flow.clearRect(0,0,w,h);
        flow.globalCompositeOperation='lighter';
        flow.fillStyle=light;
        for (const s of stars) {
          const pos=((s.start+seconds*s.speed/length)%1)*steps;
          const [x,y]=position(pos,s);
          const pulse=.67+.31*Math.sin(seconds*(1.2+s.size)+s.phase);
          flow.globalAlpha=pulse;
          if (s.bright) {
            const r=(s.trail ? 18 : 8)*pulse+3;
            if (s.trail) {
              const stride=narrow ? 1.6 : 3.6;
              flow.strokeStyle=colors[s.band];
              let tx=x, ty=y;
              for (let k=1;k<=10 && pos>=k*stride;k++) {
                const [px,py]=position(pos-k*stride,s);
                flow.beginPath();
                flow.moveTo(tx,ty);
                flow.lineTo(px,py);
                flow.lineWidth=1.95-k*.17;
                flow.globalAlpha=pulse*(1-k*.095);
                flow.stroke();
                tx=px;
                ty=py;
              }
              flow.globalAlpha=pulse*.74;
              flow.fillRect(x-r*.58,y-.35,r*1.16,.7);
              flow.fillRect(x-.35,y-r*.38,.7,r*.76);
            }
            flow.globalAlpha=pulse;
            flow.drawImage(lights[s.band],x-r,y-r,2*r,2*r);
          }
          const size=s.trail ? 2.2 : s.size;
          flow.fillRect(x-size/2,y-size/2,size,size);
        }
      };
      draw(time);
    }
    watchSize();
    sync();
  }
})();
