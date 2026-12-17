// Two readings of one geometry. Three observations converge on a state.
(() => {
  const canvas = document.querySelector('.hero-canvas');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const hero = canvas.parentElement;
  const plate = document.createElement('canvas');
  const ink = plate.getContext('2d');
  const red = document.body.dataset.domain==='silicon';
  const blue = red ? '#ffa7a3' : '#8bc8ff';
  const pearl = red ? '#ffe8d4' : '#def3ff';
  const brass = '#ffce7b';
  const tau = Math.PI*2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let w,h,dpr,stars,orbits,seed,frame,visible=true,time=0,prev=0;
  const roll = () => (seed=seed*16807%2147483647)/2147483647;
  const normal = () => Math.sqrt(-2*Math.log(roll()))*Math.cos(roll()*tau);

  function arc(p,x,y,r,alpha,color,aspect=1,tilt=0) {
    p.beginPath();
    p.ellipse(x,y,r,r*aspect,tilt,0,tau);
    p.strokeStyle=color;
    p.globalAlpha=alpha;
    p.stroke();
  }
  function dot(p,x,y,r,color,alpha) {
    p.fillStyle=color;
    p.globalAlpha=alpha;
    p.beginPath();
    p.arc(x,y,r,0,tau);
    p.fill();
  }
  function instrument(x,y,r,triangle) {
    const p=ink;
    orbits.push({x,y,r,triangle});
    p.save();p.translate(x,y);p.lineWidth=.85;
    arc(p,0,0,r,.34,blue);
    arc(p,0,0,r*.91,.25,brass);
    arc(p,0,0,r*.63,.22,blue);
    p.setLineDash([2,6]);arc(p,0,0,r*1.26,.31,blue);p.setLineDash([]);
    for(let i=0;i<144;i++) {
      p.fillStyle=i%6?blue:brass;p.globalAlpha=i%6? .24:.68;
      p.fillRect(0,r*.918,1,r*(i%6? .023:.063));p.rotate(tau/144);
    }
    if(triangle) {
      for(let j=0;j<2;j++) {
        p.beginPath();
        for(let i=0;i<3;i++){
          const a=(i/3-.25)*tau,z=r*(.91-j*.28);
          p.lineTo(z*Math.cos(a),z*Math.sin(a));
        }
        p.closePath();p.strokeStyle=j?blue:brass;p.globalAlpha=.42;p.stroke();
      }
    } else {
      arc(p,0,0,r*.24,.54,brass);
      arc(p,0,0,r*.29,.4,blue);
      arc(p,0,0,r*.91,.42,brass,.34,-.65);
    }
    p.rotate(-.39);
    arc(p,0,0,r*1.94,.36,blue,.29);
    arc(p,0,0,r*1.87,.24,blue,.29);
    for(let i=0;i<(w>=760 ? 380 : 80);i++) {
      const t=tau*roll(),rad=r*(1.9+normal()*.072);
      dot(p,rad*Math.cos(t),rad*.29*Math.sin(t),.24+roll()*.68,roll()<.22?brass:pearl,.06+roll()*.25);
    }
    dot(p,0,0,1.4,brass,.64);
    p.restore();
  }

  // Three paths meet on the near arc, then continue as one gold trace.
  function signal({x,y,r,triangle}) {
    const phase=(time/6.4+(triangle ? .68 : .18))%1;
    const strength=Math.min(1,phase*9,(1-phase)*9);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.39);
    if(triangle) ctx.scale(-1,-1);
    for(const lane of [-1,1,0]) {
      for(let i=20;i>=0;i--) {
        const t=phase-i*.004;
        if(t<0 || (lane && t>=.55)) continue;
        const a=2.91-2.68*t;
        const separation=Math.max(0,1-t/.55);
        const px=r*1.94*Math.cos(a);
        const py=r*(.563*Math.sin(a)+lane*.27*separation*separation);
        const alpha=strength*(lane ? Math.min(1,separation*4) : 1);
        const tint=lane ? blue : (t<.55 ? pearl : brass);
        if(i===0) {
          dot(ctx,px,py,4,tint,.09*alpha);
          dot(ctx,px,py,t<.55 ? 1.15 : 1.65,tint,.82*alpha);
        } else {
          dot(ctx,px,py,.78,tint,.36*alpha*(1-i/21));
        }
      }
    }
    ctx.restore();
  }
  function size() {
    seed=682;
    w=hero.clientWidth; h=hero.clientHeight;
    if (!w||!h) return;
    dpr=Math.min(2,devicePixelRatio||1);
    for(const p of [ink,ctx]) {
      p.canvas.width=Math.round(w*dpr);p.canvas.height=Math.round(h*dpr);
      p.setTransform(dpr,0,0,dpr,0,0);
    }
    const wide=w>=760, span=Math.min(w*.096,h*.19);
    for(let i=0;i<w*h/2150;i++){
      const x=roll()*w,y=roll()*h;
      const a=Math.min(1,.08+Math.abs(x/w-.5)*1.95);
      dot(ink,x,y,.22+roll()**3*.86,roll()<.25?brass:pearl,(.16+roll()*.34)*a);
    }
    orbits=[];
    instrument(w*(wide? .123:.046),h*(wide? .53:.57),span,false);
    instrument(w*(wide? .877:.954),h*(wide? .32:.19),span,true);
    // A shallow celestial arc frames the number band.
    const r=Math.max(w*1.43,h*1.5);
    for(let i=0;i<4;i++) arc(ink,w/2,h*.785+r+i*i*3.1,r,i===0? .27:.11,i===0?brass:blue);
    for(let i=0;i<Math.min(920,w*.68);i++){
      const x=(roll()-.5)*w;
      const y=h*.785+r-Math.sqrt(r*r-x*x)+normal()*12;
      dot(ink,w/2+x,y,roll()*.93,i%7===0?brass:blue,roll()*.27);
    }
    stars=Array.from({length:Math.min(70,Math.max(16,Math.round(w*h/17700)))},()=>({
      x:roll()*w,y:roll()*h,r:.48+roll()*.74,s:roll()*tau,k:.54+roll()*.48
    }));
    draw();
  }
  function draw() {
    if (!w||!h) return;
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,w,h);
    ctx.globalAlpha=.76;
    ctx.drawImage(plate,0,0,w,h);
    orbits.forEach(signal);
    for(const s of stars) {
      const t=s.s+time*s.k;
      s.u=s.x+25*Math.sin(t*.34);s.v=s.y+18*Math.cos(t*.39);
      const edge=Math.min(1,Math.abs(s.u/w-.5)*2.25);
      const alpha=(.36+.17*Math.sin(t*1.75))*edge*edge;
      dot(ctx,s.u,s.v,s.r,pearl,alpha);
    }
  }
  function loop(now) {
    if(now-prev>=32) {time+=Math.min(100,now-prev)/1000; prev=now; draw();}
    frame=requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if(visible&&!document.hidden&&!reduced.matches) frame=requestAnimationFrame(loop);
  }
  size();
  if('ResizeObserver' in window) new ResizeObserver(size).observe(hero);
  else addEventListener('resize',size);
  if('IntersectionObserver' in window) new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(hero);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  sync();
})();
