// Keep the downloadable calculation script and its input intact.
(() => {
  const metric = document.querySelector('#metric');
  const label = metric.labels[0];
  const group = document.createElement('fieldset');
  group.className = 'metric-options';
  const legend = document.createElement('legend');
  legend.textContent = label.textContent;
  group.append(legend);
  const radios = Array.from(metric.options, option => {
    const item = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'check-metric';
    radio.value = option.value;
    radio.checked = option.selected;
    radio.addEventListener('change', () => {
      metric.value = radio.value;
      metric.dispatchEvent(new Event('change'));
    });
    item.append(radio, option.text);
    group.append(item);
    return radio;
  });
  function sync() {
    group.disabled = metric.disabled;
    radios.forEach(radio => { radio.checked = radio.value === metric.value; });
  }
  label.hidden = metric.hidden = true;
  metric.after(group);
  new MutationObserver(sync).observe(metric, {attributes:true, attributeFilter:['disabled']});
  window.addEventListener('pageshow', sync);
  metric.addEventListener('change', sync);
  sync();
})();
