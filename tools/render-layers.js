// Project one silicon surface in oblique or plan view. Canvas units are CSS pixels.
// Offline only. Use renderLayer(1..3, false|true) in Chromium; save the returned WebP
// as assets/silicon-r{level}[-plan].webp. Black is transparent in screen blending.
function renderLayer(level, plan) {
  const canvas = document.createElement('canvas');
  const scale = 2.5, w = plan ? 352 : 456, h = plan ? 352 : 240;
  canvas.width = w*scale; canvas.height = h*scale;
  const c = canvas.getContext('2d');
  c.fillStyle='#000'; c.fillRect(0,0,canvas.width,canvas.height);
  c.scale(scale,scale);
  c.translate(w/2,h/2);
  c.lineJoin = c.lineCap = 'round';
  let seed = 152 * level;
  const rand = () => (seed = seed*16807%2147483647)/2147483647;
  const tau = Math.PI*2;
  const project = (x,y,z=0) => plan ? [146*x,146*y] : [104*(x-y),40*(x+y)-z];
  const color = ['','#ff8055','#ff3257','#ff738f'][level];
  const lit = ['','#ffe4ab','#ffdee4','#ffe5f5'][level];
  function poly(points,ink,alpha,pen=0) {
    c.beginPath();
    for (const q of points) c.lineTo(...q);
    c.globalAlpha = alpha;
    if (pen) {
      c.strokeStyle = ink; c.lineWidth=pen; c.stroke();
    } else {
      c.fillStyle = ink; c.fill();
    }
  }
  function line(a,b,ink,alpha,pen=.6) { poly([a,b],ink,alpha,pen); }
  function light([x,y],r,ink,a,ratio=1) {
    c.save(); c.translate(x,y); c.scale(1,ratio);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,ink); g.addColorStop(.32,ink+'77'); g.addColorStop(1,ink+'00');
    c.fillStyle=g; c.globalAlpha=a; c.fillRect(-r,-r,2*r,2*r); c.restore();
  }
  function dot([x,y],radius,ink,a=1) {
    c.beginPath(); c.arc(x,y,radius,0,tau); c.fillStyle=ink; c.globalAlpha=a; c.fill();
  }
  function flare(p,r=1) {
    light(p,12*r,color,.9); light(p,5*r,lit,.86);
    light(p,15*r,lit,.63,.055); dot(p,r,'#ffffff');
  }
  function path(fn,n=72) { return Array.from({length:n+1},(_,i)=>fn(i/n)); }
  function ring(x,y,z,r,ink,a,pen) {
    poly(path(t=>project(x+r*Math.cos(t*tau),y+r*Math.sin(t*tau),z)),ink,a,pen);
  }
  function square(s,z,cut=.05) {
    const t=s-cut;
    return [[-s,-t],[-t,-s],[t,-s],[s,-t],[s,t],[t,s],[-t,s],[-s,t],[-s,-t]].map(([x,y])=>project(x,y,z));
  }
  function slab(s,z,depth,fill) {
    const base=square(s,z-depth),top=square(s,z);
    if(!plan) {
      for (let i=3;i<8;i++) {
        poly([base[i],base[i+1],top[i+1],top[i]],i%2?'#ff6580':i===4?'#571324':'#902439',.9);
      }
      for(let j=1;j<=depth;j+=3) poly(square(s,z-j),color,.38,.6);
      poly(base,lit,.72,.75);
    }
    poly(top,fill,.98);
    poly(top,color,.95,1.25); poly(top,lit,.9,.48);
  }
  c.globalCompositeOperation='lighter';
  light([0,4],225,color,.14,plan?1:.49);
  c.globalCompositeOperation='source-over';
  const glass=c.createLinearGradient(-130,-92,78,101);
  glass.addColorStop(0,'#6f263b');glass.addColorStop(.32,'#270c1a');
  glass.addColorStop(.74,'#4a0a20');glass.addColorStop(1,'#a02243');
  slab(1,0,level===1?12:7,glass);
  c.globalCompositeOperation='lighter';
  for(let i=-23;i<=23;i++) {
    const x=i/24;
    for(const flip of [true,false]) {
      const q=y=>flip?project(x,y):project(y,x);
      line(q(-.96),q(.96),color,i%4===0?.31:.13,.48);
      for(const d of [-1,1]) line(q(.97*d),q((i%4===0?.933:.953)*d),lit,.78,.65);
    }
  }
  for(let i=0;i<640;i++) {
    const x=rand()*1.9-.95,y=rand()*1.9-.95;
    dot(project(x,y),.2+rand()*.5,lit,rand()*.55);
  }
  poly(square(.913,0),lit,.38,.56);
  for(const p of square(1,0).slice(0,8)) light(p,15,color,.58);
  for(const sign of [-1,1]) {
    for(const flip of [-1,1]) {
      const q=project(.93*sign,.93*flip);
      flare(q,.74);
      const m=project(.99*sign,0);
      light(m,60,color,.16,.44);
    }
  }
  if(level===1) {
    // Copper traces terminate at four pin banks around a raised die.
    for(let axis=0;axis<4;axis++) {
      const at=(u,v,z=0)=>project(...[[u,v],[-v,u],[-u,-v],[v,-u]][axis],z);
      for(let n=-17;n<=17;n++) {
        const y=n*.022, exit=y*2.25;
        const k=.47+rand()*.12;
        const p=at(.86+rand()*.06,exit);
        const bend=at(k+Math.abs(exit-y)*.56,exit);
        poly([at(.4,y),at(k,y),bend,p],color,.44+rand()*.47,.8);
        line(at(.39,y),at(.465,y),lit,.9,1.35);
        dot(p,.95,lit,.75);
        if(rand()<.15)flare(bend,.72);
      }
    }
    c.globalCompositeOperation='source-over';
    slab(.415,12,12,'#401322');slab(.355,17,5,'#220912');
    c.globalCompositeOperation='lighter';
    for(let k=0;k<4;k++)poly(square(.346-.018*k,17),lit,.62,.65);
    for(let x=-6;x<6;x++)for(let y=-6;y<6;y++) {
      const at=(i,j)=>project(i*.043,j*.043,18);
      poly([at(x,y),at(x+.88,y),at(x+.88,y+.88),at(x,y+.88)],rand()<.7?color:lit,.16+rand()*.65);
    }
    light(project(0,0,18),88,color,.68,plan?1:.53);
    flare(project(.28,-.28,17),1.15);
  }
  if(level===2) {
    // Linked modules around the system's active dispatch point.
    const nodes=Array.from({length:6},(_,i)=>[.742*Math.cos(tau*i/6+.22),.742*Math.sin(tau*i/6+.22)]);
    const hub=project(0,0,9);
    light(hub,156,color,.58,plan?1:.43);
    for(const radius of [.285,.535,.74,.86])ring(0,0,0,radius,color,.85,.82);
    nodes.forEach(([x,y],i)=>{
      for(const [u,v] of [nodes[(i+1)%6],nodes[(i+2)%6],[0,0]]) {
        const edge=t=>project(x+(u-x)*t,y+(v-y)*t,6+Math.sin(Math.PI*t)*(u?13:29));
        poly(path(edge),color,.32,2.2);
        poly(path(edge),lit,u?.56:.97,.81);
        flare(edge(.2+rand()*.6),.79);
      }
      ring(x,y,0,.135,lit,.8,.84);
      ring(x,y,0,.106,color,1,2);
      const n=project(x,y,6);
      light(n,26,color,.94);dot(n,4,color);
      flare(n,2.05);
    });
    for(let i=0;i<6;i++)ring(0,0,2*i,.185,color,.82,1.23);
    ring(0,0,12,.152,lit,1,1.2);
    light(hub,38,color,.95); flare(hub,3);
  }
  if(level===3) {
    // A continuous family of curves for the observable output.
    for(let i=0;i<=52;i++) {
      const offset=i/52-.5;
      const wave=t=>{
        const lobe=Math.sin(t*Math.PI);
        const q=(t-.5)*1.58;
        const ripple=Math.sin(t*tau*2.1+offset*2.8);
        const v=(offset*.7+ripple*.235)*lobe;
        return plan?project(q,v*1.63):project(q+v,-q+v,3+lobe*(31-16*ripple+offset*18));
      };
      const strip=path(wave,145);
      poly(strip,color,.54,.55);
      if(i%6===0)poly(strip,lit,.84,.77);
      for(let j=0;j<15;j++) {
        const [x,y]=wave(rand());
        dot([x+(rand()-.5)*7,y+rand()*13-7],rand()*.9,lit,.9);
      }
      if(i%8===0) flare(wave(rand()),1.1);
    }
    for(let i=-17;i<=17;i++){
      const u=i*.043;
      line(project(u,-u),project(u,-u,4+13*Math.cos(u*7)**2),lit,.6,.7);
    }
    light([0,plan?0:-25],150,color,.27,plan?1:.42);
  }
  return canvas.toDataURL('image/webp',.89);
}
