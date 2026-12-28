(() => {
  const area = document.querySelector('#specimen'), lens = document.getElementById('lens'), inner = document.getElementById('innerBrain');
  const home = document.getElementById('lensHome');
  let x = 393, y = 158, held = null;
  function position(nx,ny) {
    x = Math.min(454,Math.max(175,nx)); y = Math.min(267,Math.max(113,ny));
    lens.setAttribute('transform','translate('+x+' '+y+')');
    inner.setAttribute('x',(107-x)*1.4); inner.setAttribute('y',(-7-y)*1.4);
  }
  function move(e) {
    const local = new DOMPoint(e.clientX,e.clientY).matrixTransform(area.getScreenCTM().inverse());
    position(local.x,local.y);
  }
  area.addEventListener('pointerdown',e=>{
    if (e.pointerType!=='mouse' && !e.target.closest('#lens')) return;
    area.setPointerCapture(e.pointerId); held=e.pointerId; move(e);
  });
  area.addEventListener('pointermove',e=>{ if (held===e.pointerId) move(e); });
  area.addEventListener('lostpointercapture',()=>{held=null});
  let sample=0;
  const views=[[393,158],[257,138],[221,196],[331,245]];
  home.addEventListener('click',()=>{sample=(sample+1)%views.length;position(...views[sample])});
  home.addEventListener('keydown',e=>{
    const delta = {ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[e.key];
    if(!delta)return;
    e.preventDefault();
    position(x+delta[0],y+delta[1]);
  });
  position(393,158);
  area.addEventListener('dblclick',()=>position(393,158));
  const links = Array.from(document.querySelectorAll('.rv-toc a'));
  let current;
  function mark() {
    let active;
    for(const link of links) if(document.querySelector(link.hash).getBoundingClientRect().top < 200)active=link;
    if(scrollY + innerHeight + 2 >= document.documentElement.scrollHeight)active=links.at(-1);
    if (active===current) return;
    current=active;
    for(const link of links) if(link===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  }
  window.addEventListener('scroll',mark,{passive:true}); window.addEventListener('resize',mark); mark();
})();
