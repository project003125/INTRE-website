(() => {
 const canvas=document.querySelector('.hero-canvas');
 if(!canvas?.getContext('2d'))return;
 const ctx=canvas.getContext('2d'), cache=document.createElement('canvas'), pen=cache.getContext('2d');
 const red=document.body.dataset.domain==='silicon';
 const tone=red?'#ff9993':'#77baff', light=red?'#ffe2da':'#d8ebff', gold='#ffcf80';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const hero=canvas.parentElement;
 hero.dataset.sky='a';
 const tau=Math.PI*2;
 let w,h,seed,stars,unit,frame,now=0,prev=0,visible=true;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 function dot(p,x,y,r,c,a){
   p.globalAlpha=a;p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,tau);p.fill();
 }
 function star(p,x,y,r,c,a){
   const glow=p.createRadialGradient(x,y,0,x,y,r*6);
   glow.addColorStop(0,c+'88');glow.addColorStop(.29,c+'30');glow.addColorStop(1,c+'00');
   dot(p,x,y,r*6,glow,a);dot(p,x,y,r,c,a);
   if(r>1.45){
     p.fillStyle=c;p.globalAlpha=a*.56;
     p.fillRect(x-.35,y-r*4,.7,r*8);p.fillRect(x-r*3,y-.35,r*6,.7);
   }
 }
 function constellation(pts,lines){
   const xy=pts.map(([x,y])=>[x*w,y*h]);
   pen.lineWidth=.85;pen.strokeStyle=tone;pen.globalAlpha=.42;
   pen.beginPath();
   lines.forEach(path=>path.forEach((j,i)=>i?pen.lineTo(...xy[j]):pen.moveTo(...xy[j])));
   pen.stroke();
   xy.forEach(([x,y],i)=>stars.push({x,y,r:(i===2?2:i%3?1.15:1.55)*unit,c:i===2?gold:light,f:rand()*tau}));
 }
 function size(){
   w=hero.clientWidth;h=hero.clientHeight;if(!w||!h)return;
   const d=Math.min(2,devicePixelRatio||1);
   for(const p of [pen,ctx]){
     p.canvas.width=Math.round(w*d);p.canvas.height=Math.round(h*d);p.setTransform(d,0,0,d,0,0);
   }
   unit=w<760?.76:1;seed=425;stars=[];
   for(let i=0;i<w*h/2500;i++){
     const t=rand(),x=t*w,y=rand()*h,a=(.12+.63*rand())*Math.min(1,.05+Math.abs(t-.5)*2.1);
     dot(pen,x,y,.32+.85*rand()**2,rand()<.12?gold:light,a);
     if(i%20===0&&Math.abs(t-.5)>.23)stars.push({x,y,drift:true,r:unit*(.68+rand()*.59),c:light,f:rand()*tau});
   }

     const span=w<760?.63:1;
     constellation([[.012,.37],[.072,.32],[.126,.41],[.199,.35],[.228,.21],[.158,.17],[.091,.55],[.166,.63]].map(([x,y])=>[x*span,y]),[[0,1,2,3,4,5],[2,6,7]]);
     constellation([[.756,.31],[.821,.24],[.875,.29],[.954,.145],[.976,.38],[.915,.47],[.841,.54]].map(([x,y])=>[1-(1-x)*span,y]),[[0,1,2,3],[2,5,4],[5,6]]);

   draw();
 }
 function draw(){
   if(!w||!h)return;
   ctx.clearRect(0,0,w,h);ctx.globalAlpha=1;ctx.drawImage(cache,0,0,w,h);
   for(const s of stars)star(ctx,s.x+(s.drift?9*Math.sin(s.f+now*.47):0),s.y+(s.drift?6*Math.cos(s.f+now*.56):0),s.r,s.c,.76+.23*Math.sin(now*1.8+s.f));
 }
 function loop(t){
   if(t-prev>32){now+=Math.min(100,t-prev)/1000;prev=t;draw()}
   frame=requestAnimationFrame(loop);
 }
 function sync(){
   cancelAnimationFrame(frame);
   if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(loop);
 }
 new ResizeObserver(size).observe(hero);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(hero);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);size();sync();
})();
