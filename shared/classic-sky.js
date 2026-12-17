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
  // Each layer uses the same fraction of its classic particle count.
  const count = n => Math.round(n*.8);
  let w,h,dpr,stars,links,seed,frame,visible=true,time=0,prev=0;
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
    for(let i=0;i<count(w>=760 ? 1700 : 260);i++) {
      const t=tau*roll(),rad=r*(1.9+normal()*.072);
      dot(p,rad*Math.cos(t),rad*.29*Math.sin(t),.24+roll()*.68,roll()<.22?brass:pearl,.09+roll()*.42);
    }
    for(const t of (triangle?[.37,2.25,3.98,5.51]:[.78,2.08,3.54,4.88])) glint(p,r*1.94*Math.cos(t),r*.563*Math.sin(t),1.35,brass,.92);
    glint(p,0,0,2.1,brass,1);
    p.restore();
  }
  function size() {
    seed=1687;
    w=hero.clientWidth; h=hero.clientHeight;
    if (!w||!h) return;
    dpr=Math.min(2,devicePixelRatio||1);
    for(const p of [ink,ctx]) {
      p.canvas.width=Math.round(w*dpr);p.canvas.height=Math.round(h*dpr);
      p.setTransform(dpr,0,0,dpr,0,0);
    }

    const wide=w>=760, span=Math.min(w*.096,h*.19);
    // One open diagonal: small grains concentrate in two loose outer fans.
    const grains=count(w*h/780);
    for(let i=0;i<grains;i++){
      let u=roll(),v=roll();
      if(i%3===0){
        const right=i%2===0;
        u=(right ? 1 : 0)+(right ? -1 : 1)*roll()*.37;
        v=(right ? .47 : .12)+.66*Math.abs(u-.5)+normal()*.105;
        v=(v+1)%1;
      }
      const edge=Math.min(1,.22+Math.abs(u-.5)*1.8);
      dot(ink,u*w,v*h,.22+roll()**3*.86,roll()<.25?brass:pearl,(.23+roll()*.55)*edge);
    }
    // Pull the charts outward on tablets; on phones align them to the text
    // rather than the viewport, so wrapped lines don't push the stars over it.
    const inset=wide ? Math.min(.123,.055+Math.max(0,w-760)*.000095) : 0;
    const title=hero.querySelector('.hero-title');
    const stats=hero.querySelector('.hero-stats');
    const top=hero.getBoundingClientRect().top;
    const leftY=wide ? h*.53 : stats.getBoundingClientRect().top-top-Math.min(12,span*.23);
    const rightY=wide ? h*.30 : title.getBoundingClientRect().top-top+title.offsetHeight*.14;
    instrument(w*inset-(wide?0:span*.1),leftY,span,false);
    instrument(w*(1-inset)+(wide?0:span*.28),rightY,span,true);

    // Keep the low horizon behind the data cards.
    const r=Math.max(w*1.43,h*1.5);
    for(let i=0;i<4;i++) arc(ink,w/2,h*.785+r+i*i*3.1,r,i===0? .27:.11,i===0?brass:blue);
    for(let i=0;i<count(4400);i++){
      const x=(roll()-.5)*w;
      const y=h*.785+r-Math.sqrt(r*r-x*x)+normal()*12;
      dot(ink,w/2+x,y,roll()*.93,i%7===0?brass:blue,roll()*.43);
    }

    // Two asymmetric constellations frame the title. Keep the knots connected
    // as they drift instead of drawing a net between all nearby stars.
    stars=[]; links=[];
    function chain(points) {
      let last=null;
      for(const [u,v,hub=false] of points){
        const star={x:w*u,y:h*v,r:hub?1.48:.77+roll()*.55,hub,s:roll()*tau};
        if(last)links.push([last,star]);
        stars.push(star);
        last=star;
      }
    }
    if(wide){
      chain([[.008,.183],[.062,.147],[.113,.172,true],[.153,.071],[.201,.094],[.282,.052]]);
      chain([[.031,.306],[.081,.27],[.071,.222],[.157,.279,true],[.194,.231]]);
      links.push([stars[2],stars[8]]);
      chain([[.767,.645],[.792,.559],[.851,.602,true],[.937,.488],[.971,.521]]);
      chain([[.885,.734],[.893,.635],[.942,.611,true],[.982,.54]]);
      links.push([stars[13],stars[17]]);
      chain([[.636,.041],[.702,.088,true],[.749,.05],[.784,.096]]);
    }else{
      chain([[.005,.06],[.093,.084,true],[.056,.173],[.097,.248],[.043,.305]]);
      chain([[.564,.012],[.66,.036,true],[.77,.014],[.916,.078]]);
      chain([[.964,.288],[.913,.346],[.973,.399,true],[.938,.474],[.994,.526]]);
    }
    const n=count(Math.min(175,Math.max(36,Math.round(w*h/7900))));
    // Jittered cells leave room between field stars at every aspect ratio.
    const remaining=n-stars.length;
    const cols=Math.max(1,Math.round(Math.sqrt(remaining*w/h)));
    const rows=Math.ceil(remaining/cols);
    for(let i=0;i<remaining;i++){
      const u=((i%cols)+.1+roll()*.8)/cols;
      const v=(Math.floor(i/cols)+.1+roll()*.8)/rows;
      stars.push({x:u*w,y:v*h,r:.55+roll()*1.08,s:tau*roll(),hub:false});
    }
    draw();
  }
  function draw(){
    if(!w||!h)return;
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(plate,0,0,w,h);
    const drift=Math.min(1,w/1000);
    for(const s of stars){
      const t=time*.52+s.s;
      s.u=s.x+13*drift*Math.sin(t);
      s.v=s.y+9*drift*Math.cos(.76*t);
      const edge=Math.min(1,.18+Math.abs(s.u/w-.5)*1.95);
      s.alpha=s.hub ? .81+.16*Math.sin(2*t) : edge*(.65+.26*Math.sin(2.4*t));
    }
    ctx.lineWidth=.9;
    ctx.strokeStyle=blue;
    for(const [a,b] of links){
      ctx.globalAlpha=.14+.1*Math.min(a.alpha,b.alpha);
      ctx.beginPath();ctx.moveTo(a.u,a.v);ctx.lineTo(b.u,b.v);ctx.stroke();
    }
    for(const s of stars){
      if(s.hub)glint(ctx,s.u,s.v,s.r,brass,s.alpha);
      else dot(ctx,s.u,s.v,s.r,pearl,s.alpha);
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
