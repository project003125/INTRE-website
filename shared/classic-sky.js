// Classic edition: keep the original circle, triangle and drifting constellation.
// The engraved tracks are cached; only the bright stars and links are animated.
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
  let w,h,dpr,stars,seed,frame,visible=true,time=0,prev=0;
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
  function glint(p,x,y,r,color,alpha) {
    const aura=p.createRadialGradient(x,y,0,x,y,r*9);
    aura.addColorStop(0,color+'bd');aura.addColorStop(.3,color+'33');aura.addColorStop(1,color+'00');
    p.globalAlpha=alpha; p.fillStyle=aura;
    p.fillRect(x-r*9,y-r*9,18*r,18*r);
    p.fillStyle=color;
    p.fillRect(x-.35,y-5*r,.7,10*r);p.fillRect(x-4*r,y-.35,8*r,.7);
    dot(p,x,y,r,pearl,alpha);
  }
  function instrument(x,y,r,triangle) {
    const p=ink;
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
    for(let i=0;i<(w>=760 ? 1700 : 260);i++) {
      const t=tau*roll(),rad=r*(1.9+normal()*.072);
      dot(p,rad*Math.cos(t),rad*.29*Math.sin(t),.24+roll()*.68,roll()<.22?brass:pearl,.09+roll()*.42);
    }
    for(const t of [.54,2.56,3.87,5.05]) glint(p,r*1.94*Math.cos(t),r*.563*Math.sin(t),1.35,brass,.92);
    glint(p,0,0,2.1,brass,1);
    p.restore();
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
    for(let i=0;i<w*h/780;i++){
      const x=roll()*w,y=roll()*h;
      const a=Math.min(1,.26+Math.abs(x/w-.5)*1.65);
      dot(ink,x,y,.22+roll()**3*.86,roll()<.25?brass:pearl,(.23+roll()*.55)*a);
    }
    instrument(w*(wide? .123:0),h*(wide? .53:.57),span,false);
    instrument(w*(wide? .877:1),h*(wide? .32:.19),span,true);
    // A shallow celestial arc frames the number band.
    const r=Math.max(w*1.43,h*1.5);
    for(let i=0;i<4;i++) arc(ink,w/2,h*.785+r+i*i*3.1,r,i===0? .27:.11,i===0?brass:blue);
    for(let i=0;i<4400;i++){
      const x=(roll()-.5)*w;
      const y=h*.785+r-Math.sqrt(r*r-x*x)+normal()*12;
      dot(ink,w/2+x,y,roll()*.93,i%7===0?brass:blue,roll()*.43);
    }
    stars=Array.from({length:Math.min(175,Math.max(36,Math.round(w*h/7900)))},(_,i)=>({
      x:roll()*w,y:roll()*h,r:.55+roll()*1.08,s:roll()*tau,k:.21+roll()*.32,hub:i%9===0
    }));
    draw();
  }
  function draw() {
    if (!w||!h) return;
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(plate,0,0,w,h);
    for(const s of stars) {
      const t=s.s+time*s.k;
      s.u=s.x+25*Math.sin(t*.34);s.v=s.y+18*Math.cos(t*.39);
      s.alpha=(.62+.32*Math.sin(t*1.75))*Math.min(1,.3+Math.abs(s.u/w-.5)*1.85);
    }
    ctx.lineWidth=.85;
    for(let i=0;i<stars.length;i++){
      const a=stars[i];
      for(let j=0;j<i;j++){
        const b=stars[j],dx=a.u-b.u,dy=a.v-b.v,d=dx*dx+dy*dy;
        if(d>15129)continue;
        ctx.globalAlpha=(1-d/15129)*a.alpha*(w>760 ? .31 : .16);
        ctx.strokeStyle=blue; ctx.beginPath();ctx.moveTo(a.u,a.v);ctx.lineTo(b.u,b.v);ctx.stroke();
        if(red&&a.hub){
          const t=.5+.5*Math.sin(time+a.s);
          dot(ctx,a.u-dx*t,a.v-dy*t,1,brass,a.alpha*.72);
        }
      }
      if(a.hub) glint(ctx,a.u,a.v,a.r,brass,a.alpha);
      else dot(ctx,a.u,a.v,a.r,pearl,a.alpha);
    }
  }
  function loop(now) {
    if(now-prev>=50) {time+=Math.min(100,now-prev)/1000; prev=now; draw();}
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
