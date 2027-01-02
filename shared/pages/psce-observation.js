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

 const paths = [...scene.querySelectorAll('#links path')];
 const ports = paths.map(p => p.getAttribute('stroke'));
 let selected=-1, split=205, ready=false, time=motion.matches?2.47:.62, seed,
     ratio=1, zoom=false, sky;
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
 if(draw3d){
   const tilt=pitch+.12*(1-Math.min(1,Math.abs(pitch)/1.45))*sin(2*(origin-yaw));
   draw3d(yaw,tilt,time)
 }

 let fade=c.createLinearGradient(0,0,0,500);fade.addColorStop(0,'#a4dcff00');fade.addColorStop(.17,'#c1eaffce');fade.addColorStop(.84,'#caeaffce');fade.addColorStop(1,'#a4dcff00');c.fillStyle=fade;if(split>0&&split<500)c.fillRect(split-.55,0,1.1,500);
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
 // Aim for 30 Hz on capable displays. Use a rolling budget with hysteresis
 // so slower renderers can settle at 15 Hz without changing animation speed.
 const step=1000/30;
 let interval=step, next=0, start=0, samples=0, callbacks=0, spent=0;
 function tick(now) {
   callbacks++;
   if (now>=next-1) {
     const elapsed=now-previous;
     const speed = selected < 0 && !viewer.open ? .76 : 1;
     if(!motion.matches && !stopped)time+=Math.min(elapsed,100)*.001*speed;
     if(turning && draw3d && !drag && !sliding && now>resumeAfter){
       yaw-=Math.min(elapsed,250)*.001*TAU/36*Math.min(1,(now-resumeAfter)/850)
     }
     previous=now;
     next=Math.max(next+interval,now+interval*.5);
     const begin=performance.now();
     paint();
     spent+=performance.now()-begin;
     samples++;
     const windowMs=now-start;
     if (windowMs>=1800) {
       if (interval===step && (samples*1000/windowMs<23 || spent/samples>28)) interval=step*2;
       else if (interval>step && callbacks*1000/windowMs>52 && spent/samples<16) interval=step;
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
   toggle.title=paused?'播放光流':'暂停光流';
   toggle.setAttribute('aria-label',toggle.title);
   toggle.classList.toggle('is-paused',paused);
   if((!paused || (turning && draw3d)) && (visible || viewer.open) && !document.hidden && ready){
     previous=start=next=performance.now();
     spent=samples=callbacks=0;
     frame=requestAnimationFrame(tick)
   }
 }
 function render(){
   if(!ready)return;
   // The dialog only displays the 500 × 500 specimen, not the PSCE chart.
   const pixels=panel.getBoundingClientRect().width*(devicePixelRatio||1);
   const scale=Math.min(viewer.open?5:3,Math.max(1,Math.ceil(pixels/125)/4));
   if(scale!==ratio||zoom!==viewer.open||(!viewer.open&&!sky)){
     zoom=viewer.open;
     ratio=scale;
     cv.width=Math.round((zoom ? 500 : 1000)*ratio);
     cv.height=Math.round((zoom ? 500 : 650)*ratio);
     const size=Math.min(1240,Math.round(580*ratio));
     if(surface3d.width!==size)surface3d.width=surface3d.height=size;
     cosmos();if(!zoom)makeLight()
   }

   paint()
 }
 function moveCut(){
   const next=Number(slider.value)*5;
   if(!sliding && (next===0||next===500))rememberCut();
   if(next!==split)resumeAfter=performance.now()+2500;
   split=next;
   const edge=split===0||split===500;
   panel.classList.toggle('edgeview',edge);
   inspect.title=edge?'恢复上次的皮层与纤维比例':'查看完整脑内纤维';
   inspect.textContent=edge?'对照':'纤维';
   if(ready)paint()
 }
 figure.addEventListener('atlas:split',moveCut);
// Colin 27, Allen and HCP1065 (Yeh 2022). Sources, licenses and changes
// are included in assets/psce-atlas/NOTICE.txt. Both fallback images use
// the same camera as the first frame of the live comparison.
function decodeMesh(buf){
 const nv=buf.getUint32(0,true),ni=buf.getUint32(4,true),cere=buf.getUint32(8,true),stem=buf.getUint32(12,true);
 const verts=new Float32Array(nv*11),ind=new Uint32Array(ni);
 for(let i=0;i<nv;i++){
  const k=16+i*13;
  for(let j=0;j<3;j++){
   verts[i*11+j]=buf.getInt16(k+j*2,true)/31000;
   verts[i*11+3+j]=buf.getInt8(k+6+j)/127;
   verts[i*11+6+j]=buf.getInt8(k+10+j)/127;
  }
  verts[i*11+9]=buf.getUint8(k+9)/255;
  verts[i*11+10]=i<cere?0:i<stem?1:2;
 }
 let k0=16+nv*13,base=0;
 for(let j=0;j<ni;j++){
  let octet,step=0,v=0;
  do {octet=buf.getUint8(k0++);v|=(octet&127)<<step;step+=7} while(octet&128);
  base+=(v>>>1)^-(v&1);
  ind[j]=base;
 }
 if(k0!==buf.byteLength)throw Error('Mesh index data mismatch');
 return {verts,ind,ni};
}
function viewBasis(angle,tilt){
  const cy=cos(angle),sy=sin(angle),ce=cos(tilt),se=sin(tilt);
  const cc=cos(.129),sn=sin(.129);
  const basis=[cy,-se*sy,ce*sy,sy*sn,ce*cc+se*cy*sn,se*cc-ce*cy*sn,-sy*cc,ce*sn-se*cy*cc,se*sn+ce*cy*cc];
 return basis;
}
function createOrbit(gl, buf, tracks){
 const surface=surface3d;
 const header=`#version 300 es
 precision highp float;
 precision highp sampler3D;
 uniform mat3 basis;
 uniform float cut,scale,seconds;
 vec4 project(vec3 p){return vec4(p.xy*1.08,-p.z*.89,1.);}
 `;
 function make(v,f){
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const s=gl.createShader(type);gl.shaderSource(s,header+code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const p={program,vao:gl.createVertexArray()};
  for(const key of ['basis','cut','scale','seconds','volume','noiseTex','pixels','pial'])p[key]=gl.getUniformLocation(program,key);
  gl.bindVertexArray(p.vao);
  return p;
 }
 function buffer(data,layout,idx){
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  let count=layout.reduce((s,n)=>s+n,0),offset=0;
  layout.forEach((n,i)=>{
   gl.vertexAttribPointer(i,n,gl.FLOAT,false,4*count,4*offset);gl.enableVertexAttribArray(i);offset+=n
  });
  const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
 }
 const shell=make(`
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec3 bent;
  layout(location=3) in vec2 tissue;
  out vec3 n,local,b;
  out vec2 soft;
  void main(){
   n=basis*normal;b=basis*bent;soft=tissue;local=pos;
   gl_Position=project(basis*pos);
  }`,`
  in vec3 n,local,b;
  in vec2 soft;
  uniform sampler2D volume,pial;
  uniform sampler3D noiseTex;
  uniform vec2 pixels;
  out vec4 ink;
  vec3 grain(vec3 p){return texture(noiseTex,p).rgb-.5;}
  float sat(float x){return clamp(x,0.,1.);}
  void main(){
   vec3 N=normalize(n),P=basis*local;
   float ao=sat(soft.x);
   vec3 wash=grain(local*.35);
   vec3 fine=grain(local*1.74+wash*.009);
   vec3 micro=grain(local*4.63);
   vec3 L=normalize(vec3(-.59,.79,.36));
   vec3 sideL=normalize(vec3(.83,.37,-.58));
   vec3 coldL=normalize(vec3(-.62,-.44,-.35));
   vec3 V=vec3(0.,0.,1.);
   float fleck=wash.x*.15+fine.y*.118+micro.z*.16;
   vec3 norm=normalize(N+basis*(.133*wash+.107*fine+.158*micro));
   vec3 bounce=normalize(b+.16*N);
   float edge=pow(1.-sat(abs(N.z)),2.4);
   float illum=sat((dot(norm,L)+.23)*.79);
   float shape=sat(1.32*dot(b,L)+.12*ao+.07);
   float back=sat(dot(norm,sideL)*.86+.14);
   float kick=sat(dot(norm,coldL)*.84+.15);
   float light=.091*ao+.33*shape+.39*illum*pow(ao,.65)+.055*sat(P.y+.32)*ao;
   float rim=pow(back,2.4)*(.65*ao+.35*sat(dot(bounce,sideL)))+.37*kick*kick*ao;
   float gloss=pow(sat(dot(norm,normalize(L+V))),48.);
   float sheen=pow(sat(dot(norm,normalize(sideL+V))),48.);
   float crests=0.;
   float shadow=1.;
   if(soft.y>.5 && soft.y<1.5){
     float lobes=local.y*78.+local.z*17.-local.x*local.x*36.+2.57*sin(local.z*10.+local.x*3.)+.51*sin(local.x*14.+local.z*34.)+.58*wash.z+.24*sin(local.y*66.+local.x*27.);
     float atten=1.-smoothstep(.25,.87,fwidth(lobes));
     float trace=.5+.5*cos(lobes*6.283);
     shadow=1.-(.28+.18*wash.y)*pow(trace,3.8)*atten;
     crests=.10*sin(6.283*lobes)*atten;
   }
   float amp=sat(light*(1.+fleck*.60)+.038*P.z);
   float broad=pow(sat(dot(norm,normalize(L+V))),9.);
   float glint=pow(sat(dot(norm,normalize(L+V))),180.);
   float frontEdge=pow(1.-sat(abs(norm.z)),3.);
   float scatter=pow(ao,.7);
   vec3 shade=mix(vec3(.012,.037,.089),vec3(.047,.181,.376),pow(amp,.74));
   shade+=vec3(.073,.252,.438)*amp+vec3(.08,.104,.145)*amp*amp;
   shade+=vec3(.014,.048,.103)*scatter+vec3(.051,.07,.088)*wash.y*ao;
   shade+=vec3(.22,.46,.63)*rim+vec3(.18,.38,.51)*(.75*edge+.25*frontEdge)*scatter;
   shade+=vec3(.31,.37,.41)*(.31*gloss+.37*sheen+.18*broad)*ao;
   shade+=vec3(.41,.53,.68)*glint*(.31+.91*fine.y)*ao;
   shade+=vec3(.055,.12,.17)*pow(sat(dot(norm,normalize(coldL+V))),30.)*scatter;
   shade*=shadow+crests;
   float backSide=1.-smoothstep(-.24,.0,local.x);
   vec2 uv=vec2(-local.z*.982+local.y*.128+abs(local.x)*.138,
      -local.y*.978-local.z*.109+abs(local.x)*.136);
   uv=uv*.54+.50+.0046*wash.xy+.0011*fine.zx+backSide*(.042*wash.xy+vec2(-.045,.036));
   float cap=texture(pial,uv).r;
   float flank=texture(pial,uv+vec2(.00072,.00121)).r-texture(pial,uv-vec2(.00072,.00121)).r;
   float amount=(.18+scatter*.82)*(1.-smoothstep(.2,.6,soft.y))*smoothstep(.07,.29,abs(local.x));
   shade+=.61*amount*(vec3(.13,.19,.23)*flank*(.3+amp)-shade*cap*.33+vec3(.0,.042,.089)*cap);
   if(gl_FragCoord.x>cut){
     vec2 uv=gl_FragCoord.xy*pixels;
     vec2 dx=vec2(pixels.x,0.),dy=vec2(0.,pixels.y);
     vec3 t=texture(volume,uv).rgb;
     vec3 glow=(texture(volume,uv+dx*1.85).rgb+texture(volume,uv-dx*1.85).rgb+
       texture(volume,uv+dy*1.85).rgb+texture(volume,uv-dy*1.85).rgb)*.25;
     vec3 base=vec3(.012,.042,.097)+shade*vec3(.14,.18,.21);
     base+=vec3(.11,.30,.38)*(edge*(.39+.61*ao)+rim*.68);
     shade=base+(1.-base)*(t*1.04+glow*.075);
   }
   ink=vec4(shade,1.);
  }`);
 const {verts,ind,ni}=decodeMesh(buf);
 buffer(verts,[3,3,3,2],ind);
 let seed=5737;
 function next(){seed=seed*16807%2147483647;return seed/2147483647}
 const noise=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,noise);
 const sizeN=52,grit=Uint8Array.from({length:sizeN**3*4},()=>next()*256);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,sizeN,sizeN,sizeN,0,gl.RGBA,gl.UNSIGNED_BYTE,grit);
 gl.generateMipmap(gl.TEXTURE_3D);
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.activeTexture(gl.TEXTURE0);

 // Curved surface markings, drawn in model coordinates. Illustrative only.
 function paintVessels(){
  const canv=document.createElement('canvas');canv.width=canv.height=1536;
  const ctx=canv.getContext('2d'),s=1536/700;
  ctx.fillStyle='#000';ctx.fillRect(0,0,1536,1536);
  ctx.lineCap=ctx.lineJoin='round';ctx.scale(s,s);
  let rs=317121;
  function rand(){rs=rs*16807%2147483647;return rs/2147483647}
  function strand(nodes,d,lvl){
   let dist=0,off=[0],steps=[];
   for(let i=1;i<nodes.length;i++){
    let [x,y]=nodes[i-1],[xx,yy]=nodes[i];
    dist+=Math.hypot(xx-x,yy-y);off.push(dist)
   }
   const phase=rand()*10, f=rand()*1.1+.64;
   let j=0;
   for(let t=0;t<dist;t+=1.6){
    while(t>off[j+1])j++;
    const h=(t-off[j])/(off[j+1]-off[j]);
    const cur=a=>{
     const p0=nodes[Math.max(0,j-1)][a],p1=nodes[j][a],p2=nodes[j+1][a],p3=nodes[Math.min(nodes.length-1,j+2)][a];
     return p1+.5*h*(p2-p0+h*(2*p0-5*p1+4*p2-p3+h*(3*(p1-p2)+p3-p0)))
    };
    const amp=Math.min(1,t/13)*Math.min(1,d*.9);
    steps.push([cur(0)+amp*(1.37*sin(phase+t*.34*f)+.54*cos(t*.89)+3.1*sin(t*.122+phase)),
      cur(1)+amp*(1.6*cos(t*.28*f)+.66*sin(t*.59+phase)+2.1*cos(t*.133*f))])
   }
   for(let k=1;k<steps.length;k++){
    let u=k/steps.length;
    const a=Math.floor(Math.min(1,.63+.21*d)*Math.pow(1-u,.25)*242);
    ctx.strokeStyle='rgb('+a+','+a+','+a+')';ctx.lineWidth=d*(1.-.74*u)+.21;
    ctx.beginPath();ctx.moveTo(...steps[k-1]);ctx.lineTo(...steps[k]);ctx.stroke();
   }
   if(!lvl)return;
   const step=Math.max(8,Math.floor(18/d**.36));
   for(let k=step;k<steps.length-6;k+=Math.ceil(step*(.8+.8*rand()))){
    const [x,y]=steps[k],[x0,y0]=steps[k-4],u=k/steps.length;
    let a=Math.atan2(y-y0,x-x0)+(rand()<.5?-1:1)*(.35+.93*rand());
    let len=(.33+.6*rand())*(1.1-.58*u)*(lvl===2?72:29);
    const nodes=[[x,y]];
    for(let r=0;r<6;r++){
     a+=.9*(rand()-.5);
     nodes.push([nodes[r][0]+len/6*cos(a),nodes[r][1]+len/6*sin(a)])
    }
    strand(nodes,d*(.38+.19*rand())*(1-.38*u),lvl-1)
   }
  }
  for(const track of [
   [2.52,[182,422],[225,429],[263,408],[315,389],[341,375],[382,371],[422,343],[440,322],[482,314],[509,278],[540,267],[554,206]],
   [1.81,[254,410],[245,379],[234,353],[189,349],[160,316],[149,265],[122,226]],
   [1.51,[196,420],[150,386],[116,376],[89,322],[47,318]],
   [1.72,[309,394],[290,363],[283,328],[259,296],[243,254],[255,223],[207,182],[190,130]],
   [2.04,[351,369],[349,337],[363,292],[356,258],[374,216],[369,178],[353,135],[330,81]],
   [1.72,[409,351],[445,355],[482,337],[526,344],[561,312],[625,296],[662,284]],
   [1.63,[328,389],[313,421],[342,460],[392,470],[432,490],[477,472],[518,473]],
   [1.41,[412,355],[454,373],[506,366],[545,397],[622,432]],
   [1.44,[258,413],[248,450],[222,473],[204,520],[225,555]],
   [1.48,[338,160],[315,184],[272,184],[234,165],[178,174],[130,164]],
   [1.24,[457,92],[429,158],[441,219],[420,249],[404,292]],
   [1.51,[294,84],[275,110],[214,131],[148,175],[89,200]],
   [1.33,[511,133],[496,188],[516,201],[509,228],[497,236]]
  ])strand(track.slice(1),track[0],2);
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,canv);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0)
 }
 paintVessels();


 // Each pair of vertices spans a camera-facing section of a thin cylinder.
 // Tangents and distance stay in atlas space, even during manual rotation.
 const yarn=make(`
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 tangent;
  layout(location=2) in vec4 info;
  uniform float current;
  out vec3 silk;
  out vec3 section;
  out vec2 wave;
  void main(){
   vec3 q=basis*pos;
   vec3 T=basis*tangent;
   vec2 side=vec2(-T.y,T.x)*inversesqrt(max(dot(T.xy,T.xy),.001));
   float edge=(gl_VertexID&1)==0?-1.:1.;
   float taper=.23+.77*smoothstep(0.,.065,min(info.x,1.-info.x));
   float front=smoothstep(-.4,.54,q.z);
   vec3 d=tangent*tangent;
   vec3 dye=d.x*vec3(1.,.065,.14)+d.z*vec3(.035,.94,.36)+d.y*vec3(.10,.30,1.);
   vec3 key=normalize(vec3(-.42,.68,.62));
   float spec=pow(max(0.,1.-pow(abs(dot(T,normalize(key+vec3(0,0,1)))),2.)),18.);
   float sky=.77+.23*smoothstep(-.55,.5,q.y);
   float value=(.17+.86*front)*(.51+.53*info.y)*sky;
   silk=(sqrt(dye)*.18+.82*dye)*value+vec3(.12,.14,.19)*spec*value;
   section=vec3(edge,dot(side,key.xy),front);
   float radius=max(.52/scale,.61+.45*info.y)*taper;
   gl_Position=project(q);
   if(current>.5){
     radius=max(2.9/scale,4.3)*taper;
     gl_Position.z-=.033;
   }
   gl_Position.xy+=side*edge*radius*(2./635.);
   wave=vec2(info.z,info.w);
  }`,`
   in vec3 silk;
   in vec3 section;
   in vec2 wave;
   uniform float current;
   out vec4 ink;
   void main(){
    float x=section.x;
    float arc=sqrt(max(0.,1.-x*x));
    if(current<.5){
     float k=max(0.,section.y*x+.62*arc);
     float gloss=pow(max(0.,.88*arc+section.y*x*.45),10.);
     ink=vec4(silk*(.31+.39*arc+.50*k)+vec3(.13,.15,.19)*gloss,1.);
    }else{
     // A purely illustrative white core with a cyan afterglow. Its phase
     // advances in arc length, not in point count or screen coordinates.
     float offset=fract(wave.y*19.13+seconds*(.24+.12*wave.y)-wave.x*.68+.20)-.20;
     float head=exp(-offset*offset*2100.);
     float tail=smoothstep(-.018,.012,offset)*exp(-max(offset,0.)*14.);
     float radial=exp(-x*x*2.9);
     vec3 energy=vec3(.21,.73,1.)*radial*(.65*head+.61*tail)
                +vec3(.92,1.,1.)*exp(-x*x*24.)*(head+.55*tail);
     ink=vec4(energy*(.34+.61*section.z),0.);
    }
   }`);
 const current=gl.getUniformLocation(yarn.program,'current');
 let n=0,total=0;
 for(let i=0;i<tracks.byteLength;){
  const k=tracks.getUint8(i);n++;total+=k;i+=3*k+5;
 }
 const paths=new Float32Array(total*20),idx=new Uint32Array(total*2+n);
 const sparks=[];
 let cursor=0,ix=0;
 for(let i=0;i<tracks.byteLength;){
  const count=tracks.getUint8(i++);i++; // skip bundle ID
  let x=tracks.getInt16(i,true),y=tracks.getInt16(i+2,true),z=tracks.getInt16(i+4,true);i+=6;
  const phase=next(),energy=next(),lit=next()<.026;
  let distance=0;
  for(let j=0;j<count;j++){
   if(j){x+=tracks.getInt8(i++);y+=tracks.getInt8(i++);z+=tracks.getInt8(i++)}
   const k=(cursor+j)*20;
   paths[k]=-x/32*.00915;paths[k+1]=(z/32-10.4)*.0094;paths[k+2]=(y/32+18.5)*.00878;
   if(j)distance+=Math.hypot(paths[k]-paths[k-20],paths[k+1]-paths[k-19],paths[k+2]-paths[k-18]);
   paths[k+6]=j/(count-1);paths[k+7]=energy;paths[k+8]=distance;paths[k+9]=phase;
   const v=2*(cursor+j);
   idx[ix++]=v;idx[ix++]=v+1;
   if(lit)sparks.push(v,v+1);
  }
  for(let j=0;j<count;j++){
   const k=(cursor+j)*20;
   const a=j?k-20:k,b=j+1<count?k+20:k;
   const dx=paths[b]-paths[a],dy=paths[b+1]-paths[a+1],dz=paths[b+2]-paths[a+2];
   const len=Math.hypot(dx,dy,dz)||1;
   paths[k+3]=dx/len;paths[k+4]=dy/len;paths[k+5]=dz/len;
   paths.copyWithin(k+10,k,k+10);
  }
  cursor+=count;idx[ix++]=0xffffffff;
  if(lit)sparks.push(0xffffffff);
 }
 const elements=new Uint32Array(idx.length+sparks.length);
 elements.set(idx);elements.set(sparks,idx.length);
 buffer(paths,[3,3,4],elements);
 const frame=gl.createFramebuffer(),resolve=gl.createFramebuffer(),colour=gl.createRenderbuffer();
 const depth=gl.createRenderbuffer();
 const tex=gl.createTexture();
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES).find(n=>n<=4)||0;
 let prev=0;
 function resizeLayer(size){
  gl.bindRenderbuffer(gl.RENDERBUFFER,colour);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,size,size);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,colour);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,size,size);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Fibre depth attachment unavailable');
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,resolve);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  prev=size
 }
 const pointCount=idx.length;
 function paintAngle(angle,tilt,t){
  const basis=viewBasis(angle,tilt);
  const size=surface.width;
  if(size!==prev)resizeLayer(size);
  gl.viewport(0,0,size,size);
  function bind(p){
   gl.useProgram(p.program);gl.bindVertexArray(p.vao);
   gl.uniformMatrix3fv(p.basis,false,basis);
   gl.uniform1f(p.cut,size*split/500);
   gl.uniform1f(p.seconds,t);
   gl.uniform1f(p.scale,size/635);
  }
  if(split<500){
   gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.BLEND);
   bind(yarn);
   gl.uniform1f(current,0);
   gl.drawElements(gl.TRIANGLE_STRIP,pointCount,gl.UNSIGNED_INT,0);
   if(!motion.matches){
    gl.uniform1f(current,1);
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawElements(gl.TRIANGLE_STRIP,sparks.length,gl.UNSIGNED_INT,idx.byteLength);
    gl.depthMask(true);gl.disable(gl.BLEND);
   }
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve);
   gl.blitFramebuffer(0,0,size,size,0,0,size,size,gl.COLOR_BUFFER_BIT,gl.NEAREST)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  bind(shell);gl.uniform1i(shell.volume,0);gl.uniform1i(shell.noiseTex,1);gl.uniform1i(shell.pial,2);
  gl.uniform2f(shell.pixels,1/size,1/size);
  gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_INT,0);
 }
 return paintAngle
}



 // Remember the last comparison, not intermediate frames on a trip to an edge.
 const surface3d=panel.querySelector('.brain-orbit');
 const spin=figure.querySelector('[data-rotate]');
 const reset=figure.querySelector('[data-profile]');
 const inspect=figure.querySelector('[data-fibres]');
 const caption=figure.querySelector('.compare-hint');
 const origin=1.43, inclination=.137;
 let yaw=origin, pitch=inclination, drag=null, sliding=null, resumeAfter=0;
 let draw3d=null, turning=!motion.matches && !stopped;
 let savedCut=Number(slider.defaultValue);
 function rememberCut(){
   if(split>0 && split<500)savedCut=split/5
 }
 function setCut(value){
   slider.value=value;
   slider.dispatchEvent(new Event('input'))
 }
 inspect.addEventListener('click',()=>{
   setCut(split===0||split===500?savedCut:0)
 });
 function markState(){
   spin.setAttribute('aria-pressed',turning);
   spin.textContent=turning?'暂停旋转':'自动旋转';
 }
 function restore(){
   yaw=origin;pitch=inclination;resumeAfter=performance.now()+3500;
   paint();sync()
 }
 function switchOrbit(){
   turning=!turning;resumeAfter=0;markState();sync()
 }
 reset.addEventListener('click',()=>{
   setCut(Number(slider.defaultValue));
   rememberCut();
   restore()
 });
 spin.addEventListener('click',switchOrbit);
 function moveOrbit(dx,dy){
   yaw+=dx;pitch=Math.max(-1.48,Math.min(1.52,pitch+dy));
   resumeAfter=performance.now()+4600;paint()
 }
 surface3d.addEventListener('pointerdown',e=>{
   if(!draw3d||!e.isPrimary||e.button!==0||sliding||drag)return;
   surface3d.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY};
   surface3d.classList.add('moving')
 });
 surface3d.addEventListener('pointermove',e=>{
   if(drag?.id!==e.pointerId)return;
   moveOrbit((drag.x-e.clientX)*4.2/surface3d.clientWidth,(e.clientY-drag.y)*3.1/surface3d.clientHeight);
   drag.x=e.clientX;drag.y=e.clientY
 });
 function endDrag(e){
   if(drag?.id!==e.pointerId)return;
   drag=null;surface3d.classList.remove('moving');
   resumeAfter=performance.now()+4500
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
   surface3d.addEventListener(type,endDrag)
 }
 surface3d.addEventListener('keydown',e=>{
   const keys={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
   if(e.key in keys){e.preventDefault();moveOrbit(...keys[e.key])}
   if(e.key==='Home'){e.preventDefault();restore()}
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)switchOrbit()}
 });
 // Keep touch input off the native range thumb: some browsers seek to zero
 // on contact even if pointerdown is cancelled. The range still handles
 // keyboard input, assistive technology and clicks on the static track.
 const grip=panel.querySelector('.cut');
 slider.addEventListener('pointerdown',e=>{
   if(e.isPrimary&&e.button===0&&!drag&&!sliding){
     rememberCut();
     sliding={id:e.pointerId,manual:false}
   }
 });
 grip.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||drag||sliding)return;
   rememberCut();
   const box=panel.getBoundingClientRect();
   const handle=grip.querySelector('svg').getBoundingClientRect();
   const offset=e.clientX-handle.left-handle.width/2;
   sliding={id:e.pointerId,left:box.left,width:box.width,start:e.clientX,offset,manual:true};
   e.preventDefault();
   grip.setPointerCapture(e.pointerId);
   slider.focus({preventScroll:true})
 });
 function moveSlide(e){
   if(!sliding?.manual||sliding.id!==e.pointerId)return;
   const {left,width,start,offset}=sliding;
   if(!sliding.moved && Math.abs(e.clientX-start)<2)return;
   sliding.moved=true;
   // The grip is inset at the ends. Track its centre on the actual image,
   // not a shortened range that changes on every new drag.
   const x=e.clientX-left;
   const fraction=x<=0?0:x>=width?1:clamp((x-offset)/width);
   const value=Math.round(100*fraction);
   if(value!==Number(slider.value))setCut(value)
 }
 grip.addEventListener('pointermove',moveSlide);
 grip.addEventListener('pointerup',moveSlide);
 function endSlide(e){
   if(sliding?.id!==e.pointerId)return;
   sliding=null;resumeAfter=performance.now()+2500
 }
 grip.addEventListener('lostpointercapture',endSlide);
 slider.addEventListener('lostpointercapture',endSlide);
 window.addEventListener('pointerup',endSlide);
 window.addEventListener('pointercancel',endSlide);
 function cancelGestures(){
   if(drag)endDrag({pointerId:drag.id});
   if(sliding)endSlide({pointerId:sliding.id})
 }
 viewer.addEventListener('close',cancelGestures);
 window.addEventListener('blur',cancelGestures);
 function fallback(){
   draw3d=null;drag=null;sliding=null;
   surface3d.classList.remove('moving');
   figure.classList.remove('orbit-ready');
   surface3d.tabIndex=-1;
   caption.textContent='拖动对照皮层与纤维';
   sync()
 }

 // Software renderer for WebGL-disabled browsers. Use the same atlas and
 // orientation as the GPU pipeline, with a bounded pixel budget.
 function softwareOrbit(buf,tracks){
   const {verts,ind}=decodeMesh(buf);
   const layer=document.createElement('canvas');
   layer.className='brain-orbit';
   layer.setAttribute('aria-hidden','true');
   layer.style.pointerEvents='none';
   const out=layer.getContext('2d');
   const size=layer.width=layer.height=512,mid=size/2,scale=size*.54;
   const frame=out.createImageData(size,size),rgb=frame.data;
   const zbuf=new Float32Array(size*size),points=new Float32Array(verts.length/11*4);
   const lines=[],lights=[];
   for(let i=0,n=0;i<tracks.byteLength;n++){
     const count=tracks.getUint8(i++);i++;
     let x=tracks.getInt16(i,true),y=tracks.getInt16(i+2,true),z=tracks.getInt16(i+4,true);i+=6;
     const path=new Float32Array(count*3);
     for(let j=0;j<count;j++){
       if(j){x+=tracks.getInt8(i++);y+=tracks.getInt8(i++);z+=tracks.getInt8(i++)}
       path[3*j]=-x/32*.00915;path[3*j+1]=(z/32-10.4)*.0094;path[3*j+2]=(y/32+18.5)*.00878;
     }
     if(n%3===0)lines.push(path);
     if(n%57===0)lights.push(path);
   }
   let oldYaw,oldPitch,oldCut;
   function raster(m,cut){
     rgb.fill(0);zbuf.fill(-2);
     for(let i=0,k=0;i<verts.length;i+=11,k+=4){
       const x=verts[i],y=verts[i+1],z=verts[i+2],a=verts[i+3],b=verts[i+4],c=verts[i+5];
       points[k]=mid+scale*(x*m[0]+y*m[3]+z*m[6]);
       points[k+1]=mid-scale*(x*m[1]+y*m[4]+z*m[7]);
       points[k+2]=x*m[2]+y*m[5]+z*m[8];
       const nx=a*m[0]+b*m[3]+c*m[6],ny=a*m[1]+b*m[4]+c*m[7],nz=a*m[2]+b*m[5]+c*m[8];
       const ao=Math.sqrt(verts[i+9]),diff=Math.max(0,.21-.5*nx+.66*ny+.34*nz);
       points[k+3]=(.22+.68*diff+.33*(1-Math.abs(nz))**3)*ao;
     }
     for(let j=0;j<ind.length;j+=3){
       const a=ind[j]*4,b=ind[j+1]*4,c=ind[j+2]*4;
       const x=points[a],y=points[a+1],u=points[b]-x,v=points[b+1]-y,w=points[c]-x,h=points[c+1]-y;
       const det=u*h-v*w;
       if(det>=-.00001)continue;
       const x0=Math.max(0,Math.ceil(x+Math.min(0,u,w))),x1=Math.min(size-1,x+Math.max(0,u,w));
       const y0=Math.max(0,Math.ceil(y+Math.min(0,v,h))),y1=Math.min(size-1,y+Math.max(0,v,h));
       for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
         const t=((px-x)*h-(py-y)*w)/det,r=((py-y)*u-(px-x)*v)/det,l=1-t-r;
         if(t<0||r<0||l<0)continue;
         const p=py*size+px,z=l*points[a+2]+t*points[b+2]+r*points[c+2];
         if(z<=zbuf[p])continue;
         zbuf[p]=z;
         const d=(l*points[a+3]+t*points[b+3]+r*points[c+3])*(px<cut?1:.27);
         rgb[4*p]=4+55*d;rgb[4*p+1]=11+138*d;rgb[4*p+2]=26+238*d;rgb[4*p+3]=255;
       }
     }
     if(cut>=size)return;
     zbuf.fill(-2);
     for(const path of lines){
       let x0,y0,z0;
       for(let i=0;i<path.length;i+=3){
         const x=path[i],y=path[i+1],z=path[i+2];
         const X=mid+scale*(x*m[0]+y*m[3]+z*m[6]),Y=mid-scale*(x*m[1]+y*m[4]+z*m[7]),Z=x*m[2]+y*m[5]+z*m[8];
         if(i&&Math.max(X,x0)>=cut){
           const steps=Math.ceil(Math.max(Math.abs(X-x0),Math.abs(Y-y0)));
           const a=Math.abs(x-path[i-3]),b=Math.abs(y-path[i-2]),c=Math.abs(z-path[i-1]);
           const gain=165*(.57+.73*Z)/(Math.hypot(a,b,c)||1);
           for(let k=0;k<steps;k++){
             const f=k/steps,px=Math.round(x0+f*(X-x0)),py=Math.round(y0+f*(Y-y0)),p=py*size+px;
             const depth=z0+f*(Z-z0);
             if(px<cut||px>=size||py<0||py>=size||!rgb[p*4+3]||depth<=zbuf[p])continue;
             zbuf[p]=depth;rgb[p*4]=18+a*gain;rgb[p*4+1]=29+(.91*c+.18*b)*gain;rgb[p*4+2]=50+(.96*b+.33*c)*gain;
           }
         }
         x0=X;y0=Y;z0=Z;
       }
     }
   }
   function draw(angle,tilt,t){
     const m=viewBasis(angle,tilt),cut=Math.round(split*size/500);
     if(angle!==oldYaw||tilt!==oldPitch||cut!==oldCut){
       raster(m,cut);oldYaw=angle;oldPitch=tilt;oldCut=cut;
     }
     out.putImageData(frame,0,0);
     if(motion.matches||cut>=size)return;
     out.save();out.beginPath();out.rect(cut,0,size-cut,size);out.clip();
     out.globalCompositeOperation='source-atop';out.lineCap='round';
     for(let i=0;i<lights.length;i++){
       const p=lights[i],n=p.length/3-1,head=((t*.34+i*.618034)%1)*1.3-.1;
       let lastX,lastY;
       for(let k=0;k<=8;k++){
         const u=(head-.012*k)*n;
         if(u<0||u>=n)continue;
         const j=Math.floor(u)*3,f=u-Math.floor(u);
         const x=p[j]*(1-f)+p[j+3]*f,y=p[j+1]*(1-f)+p[j+4]*f,z=p[j+2]*(1-f)+p[j+5]*f;
         const X=mid+scale*(x*m[0]+y*m[3]+z*m[6]),Y=mid-scale*(x*m[1]+y*m[4]+z*m[7]);
         if(lastX!==undefined&&x*m[2]+y*m[5]+z*m[8]>-.07){
           out.beginPath();out.moveTo(lastX,lastY);out.lineTo(X,Y);
           out.globalAlpha=(1-k/9)*.45;out.lineWidth=4;out.strokeStyle='#36caff';out.stroke();
           out.globalAlpha=1-k/9;out.lineWidth=1.6;out.strokeStyle='#efffff';out.stroke();
         }
         lastX=X;lastY=Y;
       }
     }
     out.restore();
   }
   surface3d.after(layer);
   return draw;
 }
 let layers,software=false,loading=false;
 async function readLayer(url,size){
   for(let attempt=0;attempt<3;attempt++){
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000+attempt*15000);
     try{
       const response=await fetch(url,{signal:controller.signal,cache:attempt?'reload':'default',priority:'high'});
       if(!response.ok)throw Error('Atlas unavailable');
       const data=await response.arrayBuffer();
       if(data.byteLength!==size)throw Error('Incomplete atlas');
       return new DataView(data);
     }catch(error){if(attempt===2)throw error}
     finally{clearTimeout(timer)}
   }
 }
 function activate(draw){
   draw3d=draw;surface3d.tabIndex=0;
   caption.textContent='拖动旋转 · 纤维光流为示意';
   markState();render();figure.classList.add('orbit-ready');sync();
 }
 function useSoftware(){
   if(!layers||software)return;
   software=true;
   surface3d.style.opacity='0';
   activate(softwareOrbit(...layers));
 }
 async function startModel(){
   if(loading||draw3d)return;
   loading=true;
   caption.textContent='正在载入三维脑图谱…';
   try{
     layers=await Promise.all([
       readLayer('assets/psce-atlas/cortex.bin?v=074662b90b',2671063),
       readLayer('assets/psce-atlas/tracts.bin?v=c689f37ef6',833222)
     ]);
     try{
       const gl=surface3d.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
       if(gl&&!gl.isContextLost()){activate(createOrbit(gl,...layers));return}
     }catch(error){console.warn('Atlas WebGL',error)}
     useSoftware();
   }catch(error){
     console.warn('Atlas loading',error);fallback();
     caption.textContent='三维加载未完成 · 点纤维重试';
   }finally{loading=false}
 }
 inspect.addEventListener('click',()=>{if(!draw3d&&!loading)startModel()});
 window.addEventListener('online',startModel);
 surface3d.addEventListener('webglcontextlost',e=>{e.preventDefault();useSoftware()});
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
 motion.addEventListener('change',()=>{turning=!motion.matches && !stopped;markState();paint();sync()});
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window){
   new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(host)
 }
 if('ResizeObserver' in window)new ResizeObserver(()=>render()).observe(cv);
 window.addEventListener('resize',()=>render());
 viewer.addEventListener('close',()=>requestAnimationFrame(()=>{render();sync()}));
 viewer.addEventListener('toggle',()=>{render();sync()});
 ready=true;
 panel.classList.add('flow-active');
 render();sync();
 startModel()
})();
