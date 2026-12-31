// Carbon home: the cortex and fibres are illustrative. Only L1 evidence goes to L2.
(() => {
 const figure = document.querySelector('.anatomy');
 const scene = figure?.querySelector('.port-scene');
 const cv = scene?.querySelector('.state-flow');
 const ctx = cv?.getContext('2d');
 if (!ctx) return;
 const panel = cv.parentElement;
 const slider = panel.querySelector('input');
 const host = figure.closest('.atlas');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 let cortex, mask;
 const paths = [...scene.querySelectorAll('#links path')];
 const ports = paths.map(p => p.getAttribute('stroke'));
 let mode=0, selected=-1, split=205, ready=false, time=motion.matches?2.47:.62, seed, groups=[],
     ratio=1, zoom=false, sky, inner, skin, light;
const PI=Math.PI, cos=Math.cos, sin=Math.sin, accent='#8de3ff';
const blue='#62baff', ice='#a7ebff', teal='#4ff3eb', violet='#aa9dff';
const white='#f1fdff';
const TAU=2*PI;
const clamp=n=>Math.min(1,Math.max(0,n));
const bell=(x,w)=>Math.exp(-(x*x)/(w*w));
const sourcePaths=[...scene.querySelectorAll('#sources path')];
let back;
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const sprites={};
function spark(c,x,y,r,col,a){
 if(a<.005)return;
 if(!sprites[col]){
  const pad=document.createElement('canvas');pad.width=pad.height=96;
  let g=pad.getContext('2d'),f=g.createRadialGradient(48,48,0,48,48,48);
  for(let [n,h] of [[0,'#ffffff'],[.07,white],[.135,col+'d0'],[.29,col+'68'],[.59,col+'22'],[1,col+'00']])f.addColorStop(n,h);
  g.fillStyle=f;g.fillRect(0,0,96,96);sprites[col]=pad;
 }
 c.globalAlpha=clamp(a);c.drawImage(sprites[col],x-r,y-r,2*r,2*r);c.globalAlpha=1
}
function sceneTransform(c) {
 c.setTransform(ratio,0,0,ratio,zoom ? 0 : 38*ratio,zoom ? 0 : 75*ratio);
}
function orbit(c,x,y,rx,ry,t,color,alpha,w=1,from=0,to=TAU){
 c.beginPath();c.ellipse(x,y,rx,ry,t,from,to);c.lineWidth=w;c.strokeStyle=color;c.globalAlpha=clamp(alpha);c.stroke();c.globalAlpha=1;
}
function ring(c,x,y,r,...args){orbit(c,x,y,r,r,0,...args)}
function line(c,pts,color,a,w){
 c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.globalAlpha=clamp(a);
 for(let [x,y] of pts)c.lineTo(x,y);
 c.stroke();c.globalAlpha=1
}
function dot(c,x,y,r,col,alpha=1){
 c.fillStyle=col;c.globalAlpha=clamp(alpha);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=1
}
function star(c,x,y,r,col,alpha){
 spark(c,x,y,r*2.1,col,alpha*.65);
 c.fillStyle=white;c.globalAlpha=alpha;c.beginPath();
 for(let j=0;j<8;j++){let s=j%2?.15*r:r*1.16;c.lineTo(x+cos(j*PI/4)*s,y+sin(j*PI/4)*s)}
 c.fill();c.globalAlpha=1
}

// Keep orbits behind the transparent mesh. The home page already paints
// a full-width star field; only the local dust and the instrument belong here.
function cosmos(){
 if(zoom){back=null;return}
 if(!sky){
  sky=document.createElement('canvas');
  sky.className='psce-orbits';sky.setAttribute('aria-hidden','true');
  scene.prepend(sky)
 }
 sky.width=cv.width;sky.height=cv.height;
 const c=sky.getContext('2d');
 c.scale(ratio,ratio);seed=84131;
   for(let j=0;j<4700;j++){
    let x=rnd()*1250-125,y=556-.54*x+(rnd()+rnd()+rnd()-1.5)*142;
    if(x>580 && x<730)continue;
    dot(c,x,y,.15+.58*rnd(),rnd()>.35?'#9abfff':'#8de3ff',rnd()*.46);
   }
   for(let [x,y,r] of [[92,111,5],[485,535,6],[813,107,3],[136,562,3],[340,32,3],[888,563,5],[54,429,3]])star(c,x,y,r,accent,.85)
 c.save();c.translate(288,325);
 ring(c,0,0,251,accent,.29,.8);
  orbit(c,0,0,296,128,-.84,accent,.58,.65);
  orbit(c,0,0,299,132,-.84,'#9a98f2',.45,.55);
  orbit(c,0,0,270,244,.82,'#cdb9fb',.28,.75);
  for(let u of [.15,3.29,3.91,5.9]){
   let x=296*cos(u),y=128*sin(u);
   star(c,x*cos(.84)+y*sin(.84),y*cos(.84)-x*sin(.84),u===3.29?6:4,accent,.95);
  }
  for(let i=0;i<2800;i++){
   let a=rnd()*TAU,r=251+(rnd()+rnd()-1)*20;
   dot(c,r*cos(a),r*sin(a),.17+.52*rnd(),i%2?accent:'#a3baff',rnd()*.59)
  }
 let count=120;
 for(let i=0;i<count;i++){
   c.rotate(TAU/count);
   if(i%5===0)line(c,[[0,255],[0,i%5?258:264]],accent,i%5?.24:.5,i%5?.65:1);
 }
 c.restore();
}
// Side projection only. Until both local assets are ready, use the
// existing animated sketch, also used if the browser cannot load the plate.
const tractPlate=new Image();
let fibrePaths=null;
tractPlate.src='assets/psce-fibres.webp?v=177b155858';
Promise.all([
 tractPlate.decode(),
 fetch('assets/psce-fibres.json?v=b1351388d3').then(response=>{
  if(!response.ok)throw new Error('Fibre paths unavailable');
  return response.json()
 })
]).then(([,data])=>{
 fibrePaths=data;
 if(ready && mode===0)render(true)
}).catch(()=>{fibrePaths=null});
function tractField(){
 inner.save();
 inner.imageSmoothingQuality='high';
 inner.drawImage(tractPlate,0,0,500,500);
 inner.restore();
 const tones=fibrePaths.map(([rgb])=>'#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join(''));
 fibrePaths.forEach(([rgb,power,lines],i)=>{
  const strands=lines.map((p,j)=>{
    const xy=strand(p.map(([x,y])=>[x*.1,y*.1]),0,0);
    const n=xy.length-1,visibility=new Float32Array(n+1);
    for(let k=0;k<=n;k++){
     const u=k*(p.length-1)/n,q=Math.min(p.length-2,Math.floor(u));
     visibility[k]=.01*(p[q][2]+(p[q+1][2]-p[q][2])*(u-q));
    }
    return {xy,visibility,n,lag:randOffset(i*41+j*7),phase:randOffset(i*17+j*43+1),col:tones[i]};
  });
  groups.push({optical:true,surface:false,strands,power,offset:randOffset(61*i+4),period:4.7+2.7*randOffset(i+14)})
 });
 // Preserve the original independent random sequence of the surface highlights.
 seed=1882810391
}
function randOffset(k){return ((k+.5)*.61803398875)%1}
function silkPulse(c,g){
 const u=time/g.period+g.offset;
 for(let j=0;j<g.strands.length;j++){
  const {xy,n,visibility,lag,phase,col}=g.strands[j];
  const clock=u-lag*.102,run=(clock-Math.floor(clock))*1.32;
  const head=run*n;
  const span=Math.min(67,n*.28)*(1.1-.34*phase);
  function wave(h,extent,strength,leader){
   const start=Math.max(0,Math.floor(h-extent)),end=Math.min(n,Math.ceil(h));
   if(end<=start)return;
   for(let k=start;k<end;k+=4){
    const m=Math.min(k+4,end);
    const v=clamp((h-k)/extent);
    const fade=clamp(k/16)*clamp((n-k)/16)*visibility[k];
    const amp=fade*strength*(1-v)**1.45*clamp((h-k)/3);
    if(amp<.014||xy[k][0]<split-8)continue;
    c.beginPath();c.moveTo(...xy[k]);c.lineTo(...xy[m]);
    c.lineWidth=leader?3.1:1.7;c.strokeStyle=col;c.globalAlpha=.27*amp;c.stroke();
    c.lineWidth=leader?1.13:.66;c.strokeStyle=v<.23?ice:col;c.globalAlpha=amp;c.stroke()
   }
   if(h>=n||h<1)return;
   const ix=Math.floor(h),a=xy[ix],b=xy[ix+1],x=a[0]+(b[0]-a[0])*(h-ix),y=a[1]+(b[1]-a[1])*(h-ix);
   if(x<split-13)return;
   const light=visibility[ix]*strength*clamp(h/16)*clamp((n-h)/18);
   if(leader&&j%3===0)spark(c,x,y,11,col,light*.93);
   else glow(c,x,y,leader?6:3.5,col,light*.57)
  }
  wave(head,span,Math.min(.99,g.power*(.84+.15*phase)),true);
  wave((time*(29+phase*23)+lag*n)%n,span*.52,g.power*.56,false);
 }
 c.globalAlpha=1
}
function plane(old) {
 const size = Math.round(500 * ratio);
 const c = old || document.createElement('canvas').getContext('2d');
 if (c.canvas.width !== size || c.canvas.height !== size) {
  c.canvas.width = c.canvas.height = size;
 }
 c.setTransform(size / 500, 0, 0, size / 500, 0, 0);
 c.clearRect(0, 0, 500, 500);
 return c;
}

// Resample a Catmull–Rom strand at unit arc length. Positions between these
// samples are interpolated at draw time, even for very slow surface traces.
function strand(points, across, jitter) {
 const p = points.map(([x,y,dx=0,dy=0]) => [
  x + dx*across + jitter*(rnd()-.5), y + dy*across + jitter*(rnd()-.5)
 ]);
 const xy = [p[0]];
 let last = p[0], length = 0;
 for (let i=0; i<p.length-1; i++) {
  const a=p[i-1] || p[i], b=p[i], d=p[i+1], e=p[i+2] || d;
  const steps = 8 + Math.ceil(Math.hypot(d[0]-b[0],d[1]-b[1])*.36);
  for (let k=1; k<=steps; k++) {
   const t=k/steps, u=t*t;
   const next=[0,1].map(h => b[h] + .5*((d[h]-a[h])*t +
    (2*a[h]-5*b[h]+4*d[h]-e[h])*u + (3*(b[h]-d[h])+e[h]-a[h])*u*t));
   const dx=next[0]-last[0], dy=next[1]-last[1], ds=Math.hypot(dx,dy);
   while (xy.length<=length+ds) {
    const f=(xy.length-length)/ds;
    xy.push([last[0]+dx*f,last[1]+dy*f]);
   }
   length+=ds;
   last=next;
  }
 }
 return xy;
}

// Fade out short sections at each end. A screen-space gradient would
// dim both ends of a looping fibre where the two ends meet.
function trace(c,xy,lo,hi) {
 c.beginPath();
 c.moveTo(...xy[lo]);
 for (let k=lo+3;k<hi;k+=3) c.lineTo(...xy[k]);
 c.lineTo(...xy[hi]);
}

// Each bundle owns a clock. "depth" controls contrast, width and speed
// in the flow, not an anatomical claim. The outer observation clock is separate.
function bundle(points, count, color, depth, travel, offset, side=0) {
 const surface=count===1, c=surface ? skin : inner;
 const period=side ? (mode===1 ? travel+3.1 : 7.45) : travel+2.15+rnd()*1.9;
 const group={surface, travel, offset, side, depth, color, strands:[],
              period, focus:.35+.36*rnd()};
 const fine = surface ? .85 : .6;
 for (let i=0; i<count; i++) {
  const f=surface ? 0 : (i+.06+.88*rnd())/count*2-1;
  const xy=strand(points,f,surface ? 0 : 3.6);
  const near=surface || i%5===2 || i%13===0;
  const weight=depth*(near ? 1 : .43+.37*rnd())*(1-.36*Math.abs(f));
  const col=surface ? ice : i%9===0 ? ice : i%4===1 ? blue : color;
  const width=fine+weight*(near ? .56 : .27);
  const s={xy, col, f, weight, width, near, surface, phase:rnd(), lag:rnd()*.09,
           speed:(surface ? 25 : 34)*(1+.55*rnd())*(.76+.45*weight)};
  group.strands.push(s);
  // Source-over on the cached base limits exposure at dense crossings.
  const n=xy.length-1;
  const fade=Math.round(Math.min(n*.18,28+s.phase*39));
  c.strokeStyle=col;
  if (near) {
   trace(c,xy,fade>>1,n-(fade>>1));
   c.lineWidth=surface ? 5 : 3.6;
   c.globalAlpha=weight*.076;
   c.stroke();
  }
  const opacity=weight*(surface ? .51 : .48);
  trace(c,xy,fade,n-fade);
  c.lineWidth=width;
  c.globalAlpha=opacity;
  c.stroke();
  for (let k=0; k<6; k++) {
   const lo=Math.round(fade*k/6), hi=Math.round(fade*(k+1)/6);
   c.globalAlpha=opacity*(k+.5)/6;
   trace(c,xy,lo,hi); c.stroke();
   trace(c,xy,n-hi,n-lo); c.stroke();
  }
 }
 c.globalAlpha=1;
 groups.push(group);
}

function interior() {
 if (mode===0) {
  // Profile: receding fan, long outer sweep, rising stem, nested arcs.
  bundle([[277,304,0,9],[359,246,7,17],[413,201,13,26],[441,156,14,37]],17,blue,.48,3.1,1.8);
  bundle([[422,329,22,-14],[402,258,24,-6],[376,183,14,-12],[309,118,5,-16],
   [221,89,-6,-18],[139,110,-23,-28],[76,171,-33,-43]],24,violet,.69,4.85,1.75);
  bundle([[338,424,13,3],[304,406,6,11],[303,380,5,5],[360,345,13,7],
   [401,307,12,14],[428,257,9,29]],12,blue,.44,3.55,3.0);
  bundle([[165,330,-7,13],[235,342,5,10],[327,319,3,13],[380,281,18,12],
   [414,207,17,8]],15,'#66bfff',.62,3.6,.65);
  bundle([[267,440,9,0],[270,384,6,0],[254,315,8,1],[258,245,14,0],
   [278,187,38,6],[318,117,77,22],[355,87,60,30]],24,blue,.79,4.2,.35);
  bundle([[74,281,-19,-10],[97,232,-35,-17],[183,185,0,-8],[258,189,14,-8],
   [290,223,12,-6],[239,272,0,-7],[134,326,9,-19]],18,'#88d8ff',.76,4.6,2.9);
  bundle([[134,324,7,10],[190,324,8,16],[267,298,5,14],[349,251,14,11],
   [351,197,19,-7],[290,151,9,-21],[197,144,-7,-24],[108,177,-25,-32],
   [48,242,-13,-14]],38,teal,1,5.9,2.02);
 } else if (mode===1) {
  // The two fans lead in turn. A transverse wave can cross the midline.
  bundle([[100,192,11,25],[158,216,6,27],[210,244,0,12],[250,246,0,9],
   [297,240,0,11],[343,204,-8,17],[392,193,-14,31]],16,ice,.69,3.9,1.3);
  for (const side of [-1,1]) {
   const pair=(p,n,c,d,t,o)=>bundle(p.map(([x,y,w=0,h=0])=>[250+side*x,y,side*w,h]),n,c,d,t,o,side);
   pair([[1,249,0,11],[43,240,2,11],[83,215,4,18],[120,203,12,19],
    [149,237,-5,30],[163,241,0,28],[157,158,0,30]],14,blue,.5,3.85,3.2);
   pair([[0,302,0,10],[37,322,2,8],[67,374,11,6],[74,403,16,9],
    [58,438,22,0]],16,'#7fcaff',.66,3.15,.45);
   pair([[0,270,0,15],[43,277,1,14],[81,305,4,22],[116,330,9,28],
    [137,323,12,29],[152,294,15,26]],23,violet,.83,3.5,1.23);
   pair([[0,245,0,17],[36,234,1,20],[69,183,8,25],[81,130,14,23],
    [103,116,10,20],[117,147,12,21],[144,216,8,26]],30,teal,.92,4.6,2.68);
  }
 } else {
  // Front: the paired stems rise first; lateral branches follow in waves.
  for (const side of [-1,1]) {
   const pair=(p,n,c,d,t,o)=>bundle(p.map(([x,y,w=0,h=0])=>[250+side*x,y,side*w,h]),n,c,d,t,o,side);
   pair([[15,371,0,6],[48,338,6,1],[103,325,2,10],[151,283,10,29],
    [177,172,14,36],[169,140,10,24]],14,blue,.53,4.2,1.1);
   pair([[1,257,0,14],[56,269,1,12],[97,299,9,13],[140,303,19,17],
    [158,270,12,36]],18,violet,.75,3.05,.85);
   pair([[6,440,5,7],[14,392,10,0],[18,315,13,3],[33,259,16,8],
    [66,208,27,19],[96,152,42,30],[96,95,53,29],[80,72,38,21]],30,'#84ccff',.86,4.9,1.68);
   pair([[12,314,4,0],[39,273,10,5],[94,250,0,14],[145,224,11,22],
    [164,177,10,26],[134,119,12,24]],20,teal,.94,3.65,.17);
  }
 }
}

function prepare() {
 groups=[];seed=101+mode;
 skin=plane(skin);
 inner=plane(inner);
 light=plane(light);
 const detailed=mode===0 && !!fibrePaths;
 panel.classList.toggle('has-fibres',detailed);
 if(detailed)tractField();else interior();
 if(mode===0){
 const folds=[
 [[40,269],[45,235],[71,213],[118,230],[143,251],[179,261],[212,257],[247,246],[279,247],[310,235],[349,232],[382,238],[415,271],[410,310],[397,337],[365,351]],
 [[124,279],[92,255],[94,229],[72,205],[94,175],[104,153],[147,136],[153,112],[189,102],[222,88],[260,83],[282,96],[308,58]],
 [[121,229],[132,207],[161,196],[181,178],[207,174],[236,158],[254,151],[257,121],[281,102]],
 [[214,257],[226,218],[232,166]],[[247,246],[264,220],[276,179],[302,142],[309,116],[337,100],[340,71]],
 [[305,235],[310,186],[331,162],[350,141],[370,134],[375,109],[365,80]],
 [[164,357],[199,364],[226,350],[251,346],[268,333],[293,338],[322,322],[372,325],[405,308],[435,291],[453,257],[463,201]],
 [[416,273],[437,252],[450,240],[454,187],[446,165],[435,157],[406,143]],
 [[276,419],[280,400],[300,392],[329,401],[375,407],[408,398],[422,375]],
 [[47,207],[69,179],[97,138],[141,114],[165,96],[215,77],[250,72],[291,84]] ];

 folds.forEach((p,i)=>bundle(p,1,i%2?ice:teal,.8,3.5+(i%4)*.52,i*1.71));
 }else{
 // Trace the curved valleys on the two other surface renders, in local image coordinates.
 let grooves=mode===1?[
 [[8,82],[45,80],[71,99],[90,144],[134,155],[157,194],[146,222],[106,238],[93,274],[73,295],[18,294]],
 [[46,49],[61,69],[61,100],[44,117],[58,149],[87,170],[78,189],[49,202],[30,240],[15,250]],
 [[13,149],[37,148],[58,161],[56,179],[38,195]],
 [[140,121],[125,168],[129,193],[102,207],[92,232],[64,246],[66,271]],
 [[151,218],[166,244],[158,276],[147,318],[104,340],[73,339],[54,353],[23,351],[6,364]],
 [[90,281],[112,293],[127,305],[124,324],[111,354],[77,376],[55,405],[10,413]],
 [[9,321],[41,318],[55,328],[71,332],[95,319]],
 [[48,435],[88,407],[103,387],[138,369],[147,344]]
 ]:[
 [[6,171],[45,173],[70,159],[78,130],[67,101],[87,75]],
 [[10,214],[56,204],[88,206],[111,179],[145,180],[160,158],[151,121]],
 [[5,272],[31,256],[69,256],[103,230],[147,226],[172,202],[179,174]],
 [[22,50],[45,77],[39,106],[53,131],[46,151]],
 [[103,90],[97,118],[114,154],[109,181],[93,214]],
 [[30,304],[83,309],[101,287],[139,264],[152,229],[178,215]],
 [[186,250],[177,292],[147,323],[109,338],[92,374],[65,384]],
 [[34,408],[79,396],[103,377],[136,376],[145,359]]
 ];
 for(let side of [-1,1])grooves.forEach((p,i)=>bundle(p.map(([x,y])=>[250+side*x,y]),1,i%2?ice:teal,.8,3.2+(i%4)*.46,i*1.63,side));
 }
 // Keep the two SVGs in the DOM at native display resolution. Only the
 // lighting is animated. Cache one silhouette instead of repainting vector
 // paths for every frame of the moving light.
 mask=plane(mask);
 mask.drawImage(cortex,0,0,500,500);
 for (const c of [inner,skin]) {
  c.globalCompositeOperation='destination-in';
  c.drawImage(mask.canvas,0,0,500,500);
  c.globalCompositeOperation='source-over';
 }
}

// Soft, coloured falloff without the white star core of the PSCE indicators.
const glows=new Map();
function glow(c,x,y,r,col,a) {
 if (a<.008) return;
 let el=glows.get(col);
 if (!el) {
  el=document.createElement('canvas');
  el.width=el.height=96;
  const g=el.getContext('2d'), gradient=g.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,col);
  gradient.addColorStop(.32,col+'82');
  gradient.addColorStop(.68,col+'1c');
  gradient.addColorStop(1,col+'00');
  g.fillStyle=gradient;
  g.fillRect(0,0,96,96);
  glows.set(col,el);
 }
 c.globalAlpha=a;
 c.drawImage(el,x-r,y-r,r*2,r*2);
 c.globalAlpha=1;
}

// Use fractional endpoints so the faint, slow currents also glide on zoom.
function trail(c,s,pos,len,power,main) {
 const path=s.xy, n=path.length-1;
 const a=power*clamp(pos/24)*clamp((n-pos)/28);
 if (a<.022) return;
 const i=Math.floor(pos), f=pos-i, p=path[i], q=path[i+1];
 const x=p[0]+(q[0]-p[0])*f, y=p[1]+(q[1]-p[1])*f;
 // Skip strokes entirely on the hidden side of the wipe.
 if (s.surface ? x>split+len+14 : x<split-len-14) return;
 const width=s.width*(main ? 1.24 : .81);
 function stroke(distance,w,alpha,color) {
  const start=Math.max(0,pos-distance), j=Math.floor(start), frac=start-j;
  const b=path[j], e=path[j+1];
  c.beginPath();
  c.moveTo(b[0]+(e[0]-b[0])*frac,b[1]+(e[1]-b[1])*frac);
  for (let k=j+3;k<i;k+=4) c.lineTo(path[k][0],path[k][1]);
  c.lineTo(x,y);
  c.lineWidth=w;
  c.strokeStyle=color;
  c.globalAlpha=alpha;
  c.stroke();
 }
 if (main) {
  stroke(len*.83,width*3.7,a*.105,s.col);
  stroke(len,width*.58,a*.33,s.col);
 }
 stroke(len*.58,width,a*.54,s.col);
 stroke(len*.22,width*(main ? 1.15 : .9),a*.68,main && s.near ? ice : s.col);
 if (main) {
  glow(c,x,y,s.near ? 15 : 9,s.col,a*.56);
  if (s.near) spark(c,x,y,11,ice,a*.86);
 } else {
  if (s.near) {
   spark(c,x,y,8,s.col,a*.86);
  } else if (a>.22) spark(c,x,y,4.6,s.col,a*.74);
 }
 c.globalAlpha=1;
}

function flow(c,g) {
 if(g.optical)return silkPulse(c,g);
 const {surface,depth,side,travel,offset,period,strands}=g;
 // The top view gently alternates the leading side. In front the delay is
 // smaller so the two halves share a rise without being a mirror image.
 const lead=side*(mode===1 ? .63 : .19)*Math.sin(time*.52+offset);
 const clock=time+offset+lead;
 const u=(clock%period)/travel;
 const sweep=u-.052*Math.sin(TAU*u);
 const focus=g.focus+.1*Math.sin(clock*.73);
 const activity=bell(sweep-focus,.092);
 const middle=strands[strands.length>>1];
 if (sweep>0 && sweep<1) {
  const [x,y]=middle.xy[Math.floor(sweep*(middle.xy.length-1))];
  glow(c,x,y,surface ? 24 : 34,g.color,depth*.26*Math.sin(PI*sweep));
 }
 if (activity>.025) {
  const p=middle.xy[Math.floor(focus*(middle.xy.length-1))];
  glow(c,p[0],p[1],surface ? 35 : 43,g.color,activity*depth*(surface ? .28 : .42));
 }
 for (let i=0;i<strands.length;i++) {
  const s=strands[i], n=s.xy.length-1;
  // Low-contrast advection is always present beneath the travelling front.
  const phase=TAU*s.phase;
  const drift=s.speed*(time+.36*Math.sin(time*.69+phase));
  const spacing=n/Math.max(1,Math.round(n/(surface ? 115 : 138)));
  const base=(n+s.phase*spacing+drift)%spacing;
  for (let k=base;k<n;k+=spacing) {
   const amp=.78+.22*Math.cos(k*.031-time*1.27+phase);
   trail(c,s,k,surface ? 38 : 25+21*s.phase,amp*s.weight*(surface ? .93 : .76),false);
  }
  // Narrow streams between main pulses keep the deep fibres alive in
  // the interval when the main front is behind the comparison divider.
  if (!surface && s.near) {
   const ripple=(time*(.82+depth*.38)+s.phase*.58+offset)/(travel*.85);
   const v=ripple-Math.floor(ripple);
   const surge=.62+.3*Math.sin(phase+time*1.5);
   trail(c,s,n*v,Math.min(n*.27,51),s.weight*surge,true);
  }
  if (u>1.4) continue;
  // A curved front, a trailing echo and a delayed response in nearby fibres.
  const lag=.055*s.f*s.f+.028*s.f+s.lag;
  const head=(sweep-lag)*n;
  const tail=Math.min(n*.28,travel*12)*(1.16-.38*s.phase);
  const energy=s.weight*(surface ? 1 : .83)*(.82+.18*Math.sin(phase+time*.87));
  if (surface || i%3!==0) {
   trail(c,s,head,tail,energy,true);
  } else {
   // Keep the echo short enough to fade to zero before the next cycle.
   const echo=Math.min(n*.105,22+15*s.phase);
   trail(c,s,head-echo,tail*.72,energy*.74,true);
  }
  if (!surface && i%4===1) {
   const flash=bell(sweep-focus-.085*Math.abs(s.f)-s.lag,.05);
   if (flash>.035) {
    const site=s.xy[Math.floor((focus+s.f*.025)*n)];
    glow(c,site[0],site[1],17,s.col,.53*flash*s.weight);
   }
  }
 }
}
function drawBrain(c) {
 // The divider clips both the static image and the moving field. The mask
 // is applied after the glow, so even the ends of bright trails stay inside.
 const size=inner.canvas.width, cut=size*split/500;
 if (split>0) c.drawImage(skin.canvas,0,0,cut,size,0,0,split,500);
 if (split<500) c.drawImage(inner.canvas,cut,0,size-cut,size,split,0,500-split,500);
 const fx=light;
 fx.clearRect(0,0,500,500);
 fx.save();
 // Composite each highlight before adding the field to the base. Additive
 // accumulation between strands would turn dense crossings solid white.
 fx.globalCompositeOperation='source-over';
 fx.lineCap='round';fx.lineJoin='round';
 for (const surface of [true,false]) {
  const left=surface ? 0 : split, width=surface ? split : 500-split;
  if (!width) continue;
  fx.save();
  fx.beginPath();fx.rect(left,0,width,500);fx.clip();
  for (const g of groups) if (surface===g.surface) flow(fx,g);
  fx.restore();
 }
 fx.globalCompositeOperation='destination-in';
 fx.drawImage(mask.canvas,0,0,500,500);
 fx.restore();
 c.save();
 c.globalCompositeOperation='lighter';
 c.globalAlpha=mode===0 && fibrePaths ? .48 : .91;
 c.drawImage(fx.canvas,0,0,500,500);
 c.restore();
}

const sample=p=>{
 const n=Math.ceil(p.getTotalLength());
 return Array.from({length:n+1},(_,i)=>{let {x,y}=p.getPointAtLength(i);return [x-480,y]});
};
const source=sourcePaths.map(sample), routes=paths.map(sample);
function filament(p,u,d){
 const j=Math.round(clamp(u)*(p.length-1)),[x,y]=p[j],[a,b]=p[Math.max(0,j-2)],[m,n]=p[Math.min(p.length-1,j+2)];
 const t=Math.atan2(n-b,m-a);
 return [x-d*sin(t),y+d*cos(t),t];
}
function makeLight(){
 back=document.createElement('canvas');back.width=cv.width;back.height=cv.height;
 const c=back.getContext('2d');
 c.scale(ratio,ratio);c.globalCompositeOperation='lighter';seed=5051;
 for(let i=0;i<3;i++){
  let col=ports[i],x=654,y=135+190*i;
  glow(c,x,y,85,col,.29);
  ring(c,x,y,29,col,.08,6);
  {
   const state=seed;
   spark(c,x-20.5,y-20.5,15,col,.94);
   for(let k=0;k<244;k++){
    const a=rnd()*TAU,r=30+9*rnd()**2;
    dot(c,x+r*cos(a),y+r*sin(a),.19+rnd()**3*.56,k%5===1?ice:col,.15+rnd()*.58)
   }
   seed=state
  }
  for(let p of [source[i],routes[i]]){
   let input=p===source[i];
    line(c,p,col,.03,7);
    for(let j=0;j<(input?270:850);j++){
     let u=rnd(),d=(rnd()+rnd()-1)*(1+sin(PI*u)**.7*16);
     const [a,b]=filament(p,u,d);
     dot(c,a,b,.16+rnd()**3*.68,col,.18+rnd()*.6);
    }
    for(let j of [-1,1]){
     const pts=p.map((_,k)=>{let u=k/(p.length-1);return filament(p,u,j*sin(PI*u)*5.9)});
     line(c,pts,col,.47,.64);
    }
  }
 }
 c.save();c.translate(880,325);
 {
  glow(c,0,0,145,'#48a5ff',.34);
  glow(c,-35,-42,85,ports[0],.42);glow(c,24,43,80,ports[2],.31);
  for(let j=0;j<3;j++){
   const col=ports[j],start=PI*1.04+j*TAU/3;
   const point=(u,v)=>{
    const t=start+u*2.54;
    const r=53+12*sin(PI*u)*sin(TAU*u+v*3.75)+v*4.2;
    return [r*cos(t),r*sin(t)]
   };
   for(let k=0;k<20;k++){
    let pts=[];
    for(let l=0;l<=108;l++)pts.push(point(l/108,k/19));
    line(c,pts,col,k%6?.10:.31,k%6?.55:.92)
   }
   for(let k=0;k<695;k++){
    let [x,y]=point(rnd(),rnd());
    dot(c,x+6*(rnd()-.5),y+6*(rnd()-.5),.12+rnd()**3*.86,k%4?col:white,.28+rnd()*.56)
   }
  }
  for(let k=0;k<2330;k++){
   const a=rnd()*TAU,r=49+rnd()**1.35*35;
   dot(c,r*cos(a),r*sin(a),.12+rnd()**3*.75,sin(a+.82)<0?accent:'#cbbdff',rnd()*.82)
  }
  for(let [x,y,r,col] of [[-35,-42,27,ports[0]],[50,22,18,ports[1]],[-41,36,15,ports[2]]])spark(c,x,y,r,col,.97);
 }
 c.restore()
}
function signals(c){
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 for(let i=0;i<3;i++){
  let col=ports[i],scale=selected<0||i===selected?1:.18;
  let [sx,sy]=source[i][0];
  ring(c,sx,sy,3.45,col,.84*scale,1);
  dot(c,sx,sy,1.4,col,scale);
  spark(c,sx,sy,12,col,scale*.68);
  for(let p of [source[i],routes[i]]){
   let input=source[i]===p;
   let [a,b,t]=filament(p,input?.62:.68,0);
   c.save();c.translate(a,b);c.rotate(t);let s=input?3.45:4.7;
   line(c,[[-s,-s*.86],[.45,0],[-s,s*.86]],col,scale*.98,1.55);
   c.restore();
   let u=((time*.32+i*.217+(input?.5:0))%1);
   const [x,y]=filament(p,u,0),power=Math.max(0,sin(PI*u))**.56*scale;
   {
    for(let j=0;j<9;j++){
     const end=Math.floor(u*(p.length-1))-j*4;
     if(end<1)break;
     line(c,p.slice(Math.max(0,end-4),end+1),col,power*(1-j/9)*.58,1.8);
    }
    spark(c,x,y,input?9:15,col,power);
    if(!input)star(c,x,y,3,col,power);
   }
  }
  {
   let angle=time*.34+TAU*i/3;
   spark(c,880+67*cos(angle),325+67*sin(angle),9,col,.78);
   {
    star(c,880+66*cos(angle),325+66*sin(angle),2.6+.7*cos(2*time+i),col,.85);
    const b=time*.45+i*2.6;
    spark(c,654+34*cos(b),135+190*i+34*sin(b),7,col,.72)
   }
  }
 }
 c.restore()
}

function paint(){
 if(!ready)return;
 let c=ctx;
 c.resetTransform();
 c.clearRect(0,0,cv.width,cv.height);
 if(!zoom){
  c.globalAlpha=selected>=0?.36:1;
  c.drawImage(back,0,0);c.globalAlpha=1;
  c.save();c.scale(ratio,ratio);signals(c);c.restore()
 }
 sceneTransform(c);
 drawBrain(c);

 let fade=c.createLinearGradient(0,0,0,500);fade.addColorStop(0,'#a4dcff00');fade.addColorStop(.17,'#c1eaffce');fade.addColorStop(.84,'#caeaffce');fade.addColorStop(1,'#a4dcff00');c.fillStyle=fade;c.fillRect(split-.55,0,1.1,500);
 if(split>30&&split<470){
  let y=250+167*Math.sin(time*.71);
  spark(c,split,y,13,accent,.78)
 }
}

 const viewer = figure.querySelector('.plate-viewer');
 const toggle = document.createElement('button');
 toggle.type = 'button';
 toggle.className = 'sky-toggle';
 toggle.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="rest" d="M5 4h3v12H5zM12 4h3v12h-3z"/><path class="play" d="M6 3 17 10 6 17Z"/></svg>';
 host.prepend(toggle);
 let visible = true, stopped = false, previous = 0, frame = 0;
 try {stopped = localStorage.getItem('intre-sky') === 'paused'} catch {}
 // Aim for 60 Hz on capable displays. Use a rolling budget with hysteresis
 // so slower renderers can settle at 30 Hz without changing animation speed.
 const step=1000/60;
 let interval=step, next=0, start=0, samples=0, callbacks=0, spent=0;
 function tick(now) {
   callbacks++;
   if (now>=next-1) {
     const elapsed=now-previous;
     const speed = selected < 0 && !viewer.open ? .76 : 1;
     time+=Math.max(0,Math.min(elapsed,100))*.001*speed;
     previous=now;
     next=Math.max(next+interval,now+interval*.5);
     const begin=performance.now();
     paint();
     spent+=performance.now()-begin;
     samples++;
     const windowMs=now-start;
     if (windowMs>=1800) {
       if (interval===step && (samples*1000/windowMs<44 || spent/samples>14)) interval=step*2;
       else if (interval>step && callbacks*1000/windowMs>52 && spent/samples<9) interval=step;
       start=now;
       spent=samples=callbacks=0;
     }
   }
   frame=requestAnimationFrame(tick);
 }
 function sync(){
   cancelAnimationFrame(frame);
   const paused=motion.matches||stopped;
   toggle.hidden=motion.matches;
   toggle.title=paused?'播放观测动效':'暂停观测动效';
   toggle.setAttribute('aria-label',toggle.title);
   toggle.classList.toggle('is-paused',paused);
   if(!paused && visible && !document.hidden && ready){
     previous=start=next=performance.now();
     spent=samples=callbacks=0;
     frame=requestAnimationFrame(tick)
   }
 }
 function render(rebuild=false){
   if(!ready)return;
   // The dialog only displays the 500 × 500 specimen, not the PSCE chart.
   // Bound only the animation buffers, never the SVG anatomy.
   const pixels=panel.getBoundingClientRect().width*(devicePixelRatio||1);
   const scale=Math.min(viewer.open?5:3,Math.max(1,Math.ceil(pixels/125)/4));
   if(scale!==ratio||zoom!==viewer.open||(!viewer.open&&!sky)){
     zoom=viewer.open;
     ratio=scale;
     cv.width=Math.round((zoom ? 500 : 1000)*ratio);
     cv.height=Math.round((zoom ? 500 : 650)*ratio);
     cosmos();if(!zoom)makeLight();rebuild=true
   }
   if(rebuild)prepare();
   paint()
 }
 function moveCut(){
   split=Number(slider.value)*5;
   if(ready)paint()
 }
 figure.addEventListener('atlas:projection',({detail})=>{
   const rebuild=!ready||mode!==detail.index||cortex!==detail.images[0];
   mode=detail.index;
   cortex=detail.images[0];
   split=Number(slider.value)*5;
   ready=true;
   render(rebuild);
   panel.classList.add('flow-active');
   sync()
 });
 figure.addEventListener('atlas:split',moveCut);
 const portLinks=[...scene.querySelectorAll('#ports .hot')];
 function portOpacity(i){
   portLinks.forEach((link,k)=>link.style.opacity=i<0||i===k?'1':'.58')
 }
 function highlight(i){
   selected=i;
   paths.forEach((path,j)=>{
     const on=i<0||i===j;
     path.style.opacity=on?'.92':'.17';
     sourcePaths[j].style.opacity=on?'.65':'.12'
   });
   portOpacity(i);
   paint()
 }
 portLinks.forEach((link,i)=>{
   link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')highlight(i)});
   link.addEventListener('pointerleave',()=>highlight(-1));
   link.addEventListener('focus',()=>highlight(i));
   link.addEventListener('blur',()=>highlight(-1))
 });
 highlight(-1);
 toggle.addEventListener('click',()=>{
   stopped=!stopped;
   try {localStorage.setItem('intre-sky',stopped?'paused':'flow')} catch {}
   sync()
 });
 motion.addEventListener('change',sync);
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window){
   new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(host)
 }
 if('ResizeObserver' in window)new ResizeObserver(()=>render()).observe(cv);
 window.addEventListener('resize',()=>render());
 viewer.addEventListener('close',()=>requestAnimationFrame(()=>render()));
 sync()
})();
