// Each view includes the assumptions and prediction for one condition.
document.querySelectorAll('.scene').forEach(scene => {
  const buttons = [...scene.querySelectorAll('[data-choice]')];
  function choose(index) {
    buttons.forEach((button, j) => {
      button.setAttribute('aria-pressed', String(j === index));
      document.getElementById(button.getAttribute('aria-controls')).hidden = j !== index;
    });
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => choose(i)));
  choose(0);
});
