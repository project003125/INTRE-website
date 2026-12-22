(() => {
  const figure = document.querySelector('.strata');
  const planes = [...figure.querySelectorAll('.plane')];
  const views = [...figure.querySelectorAll('[data-mode]')];
  const reading = figure.querySelector('#layer-reading');
  const prompts = {
    1: '生成摘要时，芯片执行了哪些运算？',
    2: reading.lastChild.textContent.trim(),
    3: '摘要里写清了谁负责、何时交付吗？'
  };
  let selected = figure.querySelector('.plane[aria-pressed=true]');
  let view = figure.dataset.view;
  let pending = 0;
  let requestedView = view;
  let requestedPlane = selected;
  const plan = new Image();
  plan.alt = '';
  plan.className = 'plan-art';

  // Keep the last valid projection visible during a slow download.
  async function show(plane, mode) {
    const id = ++pending;
    requestedPlane = plane;
    requestedView = mode;
    const layer = plane.dataset.layer;
    if (mode === 'plan') {
      const image = new Image();
      image.src = plane.querySelector('img').src.replace('.webp','-plan.webp');
      figure.setAttribute('aria-busy','true');
      try {
        await image.decode();
      } catch {
        if (id !== pending) return;
        figure.removeAttribute('aria-busy');
        requestedView = view;
        requestedPlane = selected;
        reading.textContent = '俯视图加载失败，请重试。';
        return;
      }
      if (id !== pending) return;
      plan.src = image.src;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && plan.animate) {
        plan.animate([{opacity:.35},{opacity:1}], {duration:230,easing:'ease-out'});
      }
      figure.querySelector('.strata-stage').append(plan);
    } else {
      plan.remove();
    }
    figure.removeAttribute('aria-busy');
    selected = plane;
    view = mode;
    figure.dataset.view = view;
    planes.forEach(p => p.setAttribute('aria-pressed',p === plane));
    views.forEach(v => v.setAttribute('aria-pressed',v.dataset.mode === view));
    const code = document.createElement('b');
    code.textContent = 'R' + layer;
    reading.replaceChildren(code,' ' + prompts[layer]);
  }
  planes.forEach(plane => {
    plane.disabled = false;
    plane.addEventListener('click', () => show(plane, requestedView));
  });
  views.forEach(button => button.addEventListener('click', () => show(requestedPlane, button.dataset.mode)));
  figure.querySelector('.strata-views').hidden = false;
  figure.querySelector('.plane-hint').hidden = false;
})();
