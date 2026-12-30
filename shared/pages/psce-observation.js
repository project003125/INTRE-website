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
 const pics = [];
 const paths = [...scene.querySelectorAll('#links path')];
 const ports = paths.map(p => p.getAttribute('stroke'));
 let mode=0, selected=-1, split=205, ready=false, time=motion.matches?2.91:.62, seed, tracks=[], stars=[],
     ratio=1, layer, sky, inner, skin, kind, edgeDust=[];
const beat=5.6;
const clamp=n=>Math.min(1,Math.max(0,n));
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const TAU=Math.PI*2,blue='#62baff',ice='#a7ebff',teal='#4ff3eb',violet='#aa9dff',white='#ecfcff',sprites={};
function spark(c,x,y,r,col,a){
 if(a<.005)return;
 if(!sprites[col]){const pad=document.createElement('canvas');pad.width=pad.height=96;let g=pad.getContext('2d'),f=g.createRadialGradient(48,48,0,48,48,48);
 for(let [n,h] of [[0,'#ffffff'],[.095,white],[.15,col+'d0'],[.29,col+'68'],[.59,col+'22'],[1,col+'00']])f.addColorStop(n,h);g.fillStyle=f;g.fillRect(0,0,96,96);sprites[col]=pad}
 c.globalAlpha=Math.min(a,1);c.drawImage(sprites[col],x-r,y-r,2*r,2*r);c.globalAlpha=1
}
function pad(){let el=document.createElement('canvas');el.width=cv.width;el.height=cv.height;let c=el.getContext('2d');c.setTransform(ratio,0,0,ratio,38*ratio,75*ratio);return c}
function cosmos(){
 seed=12389;stars=[];sky=pad();let c=sky;
 for(let i=0;i<575;i++){let x=rnd()*1000-38,y=rnd()*650-75,s=rnd(),a=(x<-55?.29:.52)*rnd();c.fillStyle=i%2?'#99caff':'#ddedff';c.globalAlpha=a;c.beginPath();c.arc(x,y,.25+.97*s**4,0,TAU);c.fill();c.globalAlpha=1;if(s>.962)stars.push([x,y,2+rnd()*6,rnd()*6,a])}
 c.save();c.translate(250,250);c.strokeStyle='#598bb4';c.globalAlpha=.43;c.lineWidth=.75;c.beginPath();c.arc(0,0,251,0,TAU);c.stroke();c.beginPath();for(let i=0;i<200;i++){c.rotate(TAU/200);c.moveTo(256,0);c.lineTo(i%5?259:263,0)}c.stroke();c.restore()
}

function halo(c,x,y,r,col,a){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.42,col+'77');g.addColorStop(1,col+'00');
 c.fillStyle=g;c.globalAlpha=clamp(a);c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1
}
function flare(c,x,y,r,col,a){
 spark(c,x,y,r,col,a);
 c.fillStyle=white;c.globalAlpha=clamp(a*.7);
 c.fillRect(x-r*.52,y-.36,r*1.04,.72);c.fillRect(x-.36,y-r*.67,.72,1.34*r);c.globalAlpha=1
}
// Each control point describes the centre and the local spread of the bundle.
// Resample by arc length so the stars slow only slightly on tight curves.
function bundle(points,count,color,alpha,speed,spacing,jitter=1,delay=0){
 let c=layer;
 for(let i=0;i<count;i++){
 let f=(i+.5)/count*2-1,v=(rnd()-.5)*jitter;
 let p=points.map(([x,y,a=0,b=0])=>[x+a*f+v*2+(rnd()-.5)*jitter,y+b*f+v*3+(rnd()-.5)*jitter]);
 let xy=[p[0]],length=0,prev=p[0];c.beginPath();c.moveTo(...prev);
 for(let j=0;j<p.length-1;j++){
 let a=p[j-1]||p[j],b=p[j],d=p[j+1],e=p[j+2]||d;
 let n=8+Math.ceil(Math.hypot(d[0]-b[0],d[1]-b[1])*.42);
 for(let k=1;k<=n;k++){
 let t=k/n,u=t*t,w=t*u;
 let z=[0,1].map(h=>b[h]+.5*((d[h]-a[h])*t+(2*a[h]-5*b[h]+4*d[h]-e[h])*u+(3*(b[h]-d[h])+e[h]-a[h])*w));
 let ds=Math.hypot(z[0]-prev[0],z[1]-prev[1]);
 while(xy.length<=length+ds){let m=(xy.length-length)/ds;xy.push([prev[0]+(z[0]-prev[0])*m,prev[1]+(z[1]-prev[1])*m])}
 length+=ds;prev=z;c.lineTo(...z)
 }}

 let col=i%9===0?ice:color;
 let a=alpha*(.45+.7*rnd())*(1-.52*Math.abs(f));
 let w=.35+.72*rnd();
 c.strokeStyle=col;
 if(kind==='arc'){
  // Separate the faint far strands from a smaller number of crisp highlights.
  a*=i%6===0?1.42:i%3===0?1.04:.71;
  w*=i%6===0?1.22:.94;
 }
 if(i%4===0){
  c.globalAlpha=a*.098;c.lineWidth=4.5;c.stroke();
 }
 c.globalAlpha=clamp(a);c.lineWidth=w;c.stroke();c.globalAlpha=1;
 let dust=[];
 for(let z=0;z<length/spacing;z++){
 let l=rnd();dust.push({at:rnd()*length,b:l>.9?.95:l>.68?.55:.2,r:l>.9?6+rnd()*8:2+rnd()*4})}
 tracks.push({xy,col,speed:speed*(.76+.42*rnd()),dust,delay,phase:f,kind,ordinal:i,offset:rnd()})
 }}
// Sample the silhouette once per viewpoint. No paths traverse the background.
const edgeCache=[];
function findEdge(m){
 if(edgeCache[m])return edgeCache[m];
 const tmp=document.createElement('canvas');tmp.width=tmp.height=250;
 const mask=tmp.getContext('2d');mask.drawImage(pics[m*2],0,0,250,250);
 let rgba;
 try { rgba=mask.getImageData(0,0,250,250).data; }
 catch { return []; } // Local file previews may restrict pixel reads.
 let points=[];
 for(let j=0;j<58;j++){
   let a=(j+rnd())*TAU/58,dx=Math.cos(a),dy=Math.sin(a);
   if(dx>.95)continue;
   for(let r=124;r>40;r--){
     let x=Math.floor(125+r*dx),y=Math.floor(125+r*dy);
     if(rgba[(250*y+x)*4+3]>100){
       points.push({x:x*2,y:y*2,dx,dy,age:rnd(),life:6+rnd()*7,dist:25+rnd()*47,r:2.3+rnd()*4.5});
       break
     }
   }
 }
 return edgeCache[m]=points
}
function drift(c,t,hue){
 const wave=Math.exp(-(((t-4.24)/.84)**2));
 for(let p of edgeDust){
   let u=(p.age+time/p.life)%1;
   let d=1+p.dist*(u*.64+u*u*.36),side=6*Math.sin(u*5+p.age*9);
   let x=p.x+d*p.dx-side*p.dy,y=p.y+d*p.dy+side*p.dx;
   let alpha=Math.sin(Math.PI*u)**.8*(1-u)*(.66+.31*wave);
   spark(c,x,y,p.r,p.age>.65?hue:blue,alpha);
   c.globalAlpha=alpha;c.fillStyle=ice;c.fillRect(x-.6,y-.6,1.2,1.2);c.globalAlpha=1;
 }
}
function prepare(){
 edgeDust=findEdge(mode);
 tracks=[];seed=101;
 inner=pad();layer=inner;kind='arc';layer.globalCompositeOperation='lighter';
 if(mode===0){
 bundle([[86,361,5,11],[156,335,9,20],[267,298,5,14],[349,251,14,11],[351,197,19,-7],[290,151,9,-21],[197,144,-7,-24],[108,177,-25,-32],[48,242,-13,-14]],39,teal,.45,51,75,2);
 bundle([[134,326,9,-19],[239,272,0,-7],[290,223,12,-6],[258,189,14,-8],[183,185,0,-8],[97,232,-35,-17],[74,281,-19,-10]],19,ice,.42,39,69,1.3);
 bundle([[266,441,14,0],[270,384,8,0],[254,315,9,1],[258,245,17,0],[278,187,43,6],[318,117,85,22],[355,87,58,38]],26,blue,.45,35,82,1.5);
 bundle([[287,312,-3,-10],[380,228,5,13],[441,156,12,28]],22,blue,.32,55,54,2);
 bundle([[410,336,35,-12],[398,264,24,-6],[375,186,12,-12],[309,118,5,-15],[221,89,-6,-18],[139,110,-23,-28],[76,171,-33,-43]],23,violet,.48,41,71,1);
 bundle([[166,334,-7,13],[235,342,5,10],[327,319,3,13],[380,281,18,12],[414,207,17,8]],14,'#76bcff',.41,37,72,1.5);
 }else if(mode===1){
 for(let s of [-1,1]){
 let pair=(p,n,c,a,speed,sp)=>bundle(p.map(([x,y,w=0,h=0])=>[250+s*x,y,s*w,h]),n,c,a,speed,sp,1.3,s===1?.55:0);
 pair([[0,245,0,19],[36,234,1,20],[69,183,8,25],[91,130,18,30],[115,114,18,27],[131,147,18,32],[147,210,10,46]],34,teal,.34,36,60);
 pair([[0,244,0,11],[43,240,2,11],[83,215,4,18],[120,203,12,19],[165,238,-5,34],[191,246,0,34],[211,190,0,30]],16,blue,.24,48,72);
 pair([[0,270,0,15],[43,277,1,14],[81,305,4,22],[116,330,9,28],[137,323,12,29],[152,294,15,26]],31,violet,.43,32,54);
 pair([[0,305,0,6],[37,322,2,3],[67,374,11,6],[74,403,16,9],[58,438,22,0]],16,ice,.32,34,56);
 }

 }else{
 for(let s of [-1,1]){
 let pair=(p,n,c,a,speed,sp)=>bundle(p.map(([x,y,w=0,h=0])=>[250+s*x,y,s*w,h]),n,c,a,speed,sp,1.3);
 pair([[4,445,5,2],[12,392,7,0],[15,315,10,3],[33,259,16,8],[66,208,27,19],[96,152,42,30],[96,95,53,29],[80,72,38,21]],39,ice,.35,40,64);
 pair([[12,314,4,0],[39,273,10,5],[94,250,0,14],[145,224,11,22],[164,177,10,26],[134,119,12,24]],20,teal,.47,45,53);
 pair([[1,257,0,14],[56,269,1,12],[97,299,9,13],[140,303,19,17],[158,270,12,36]],21,violet,.37,32,58);
 pair([[15,371,0,6],[48,338,6,1],[103,325,2,10],[151,283,10,29],[193,172,14,36],[202,150,10,24]],14,blue,.26,40,54);

 }
 }
 // Fibres are occluded at the silhouette. The hub connection is a separate layer.
 layer.globalCompositeOperation='destination-in';layer.drawImage(pics[mode*2],0,0,500,500);
 layer.globalCompositeOperation='source-over';
 skin=pad();layer=skin;kind='groove';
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

 folds.forEach((p,i)=>bundle(p,1,i%2?ice:teal,.57,29+i%3*4,56,.1));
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
 for(let side of [-1,1])grooves.forEach((p,i)=>bundle(p.map(([x,y])=>[250+side*x,y]),1,i%2?ice:teal,.57,25+i%4*4,45,.1));
 }
 layer.globalCompositeOperation='destination-in';layer.drawImage(pics[mode*2],0,0,500,500);
}
const sourcePaths=[...scene.querySelectorAll('#sources path')];
function samplePath(path){
 const n=Math.ceil(path.getTotalLength());
 return Array.from({length:n+1},(_,i)=>{
  let p=path.getPointAtLength(i);return [p.x-518,p.y-75]
 })
}
const routes=paths.map(samplePath),inputs=sourcePaths.map(samplePath);
const current=()=>selected;
const X=842,Y=250,PI=Math.PI;
function ring(c,x,y,r,col,a,w=1,from=0,to=TAU){
 if(a<=.001)return;
 c.beginPath();c.arc(x,y,r,from,to);c.lineWidth=w;c.strokeStyle=col;c.globalAlpha=clamp(a);c.stroke();c.globalAlpha=1
}
function line(c,points,col,a,w){
 if(a<=.001)return;
 c.beginPath();c.strokeStyle=col;c.globalAlpha=clamp(a);c.lineWidth=w;
 for(let [x,y] of points)c.lineTo(x,y);
 c.stroke();c.globalAlpha=1
}
const bell=(x,w)=>Math.exp(-(x*x)/(w*w));
// Separate running neural activity from the sampling and estimation clock.
// The observation marks originate on the perimeter, without direct anatomical leads.
function packet(c,p,i,u,col,power,small=false){
 const n=p.length-1,j=Math.floor(n*u),size=small?.73:1;
 if(j<0||j>n+40)return;
 let point=m=>p[Math.min(n,Math.max(0,m))];
 let amp=power*clamp((n+39-j)/38)*clamp((j+1)/8);
 if(i===0){
  for(let [offset,len] of [[0,16],[23,11],[40,5]]){
   let k=j-Math.round(offset*size);
   if(k<0||k>n+len)continue;
   ribbon(c,p,Math.max(0,k-Math.round(len*size)),Math.min(n,k),col,3.1*size,amp);
   spark(c,...point(k),11*size,col,amp)
  }
 }else if(i===1){
  for(let d of [0,18]){
   let k=j-Math.round(d*size);
   if(k<0||k>n)continue;
   let [x,y]=point(k);spark(c,x,y,16*size,col,amp);
   ring(c,x,y,4*size,col,amp,1.5*size);
   line(c,[[x-3*size,y-3*size],[x,y],[x-3*size,y+3*size]],white,.92*amp,1.7*size)
  }
 }else{
  let q=[[0,0],[-6,0],[-10,5],[-15,-10],[-20,10],[-25,-4],[-29,0],[-36,0]];
  let shape=q.map(([d,h])=>{
   let k=j+Math.round(d*size),[x,y]=point(k),[a,b]=point(k-1),[e,f]=point(k+1);
   return [x-(f-b)*h*.5*size,y+(e-a)*h*.5*size]
  });
  line(c,shape,col,amp,2.4*size);spark(c,...point(j-Math.round(15*size)),18*size,col,amp)
 }
}
function arrow(c,path,at,col,amp,size=1){
 let k=Math.round((path.length-1)*at),[x,y]=path[k],[a,b]=path[k-2];
 c.save();c.translate(x,y);c.rotate(Math.atan2(y-b,x-a));c.scale(size,size);
 line(c,[[-6,-4],[0,0],[-6,4]],col,amp,1.8);c.restore()
}

// Six modules, seven dimensions each. Marks are illustrative, never measured values.
function estimateDial(c,t,impact){
 const tint=selected<0?ice:ports[selected], settled=clamp((t-3.72)/1.68);
 c.save();c.translate(X,Y);
 halo(c,0,0,117,tint,.11+.14*impact);
 c.save();c.globalCompositeOperation='source-over';
 let field=c.createRadialGradient(0,0,20,0,0,65);
 field.addColorStop(0,'#041228');field.addColorStop(.67,'#0b2846');field.addColorStop(1,'#061427');
 c.fillStyle=field;c.beginPath();c.arc(0,0,63,0,TAU);c.fill();c.restore();
 ring(c,0,0,63,tint,.49,1);
 ring(c,0,0,39,tint,.3,.9);
 for(let j=0;j<6;j++){
  const a=-PI/2+j*TAU/6,step=TAU/6;
  const u=clamp((t-3.72-j*.075)/.98),lift=(u>0&&u<1)?Math.sin(PI*u):0;
  ring(c,0,0,54.5,tint,.33+.4*lift,4,a+.055,a+step-.055);
  ring(c,0,0,54.5,tint,.66+.32*lift,1.15,a+.055,a+step-.055);
  for(let k=0;k<7;k++){
   const i=j*7+k,angle=a+(k+.5)*step/7,x=Math.cos(angle),y=Math.sin(angle);
   const r=67,outer=r+(k===3?9:4.8)+2.8*lift;
   line(c,[[r*x,r*y],[outer*x,outer*y]],tint,.64+.35*lift,k===3?1.9:1.45);
  }
 }
 for(let k=0;k<3;k++){
  const col=ports[k],a=PI+(1-k)*.82,on=selected<0||selected===k?1:.17;
  ring(c,0,0,63,col,on*.91,2.25,a-.25,a+.25);
  spark(c,63*Math.cos(a),63*Math.sin(a),10+19*impact,col,on*(.55+.45*impact));
  const points=[];
  for(let j=0;j<=96;j++){
   const phi=TAU*j/96;
   const r=45+(2+impact*2)*Math.sin(phi*3+time*1.4+k*TAU/3)+1.4*Math.sin(phi*6-time*.9);
   points.push([r*Math.cos(phi),r*Math.sin(phi)])
  }
  line(c,points,col,on*(.41+.34*impact),1.15);
  if(settled>0&&settled<1){
   const b=a+settled*TAU*.62;
   ring(c,0,0,54.5,col,on*Math.sin(PI*settled)*.74,2,b-.47,b);
   spark(c,54*Math.cos(b),54*Math.sin(b),10,col,on*Math.sin(PI*settled))
  }
 }
 if(settled>0&&settled<1)ring(c,0,0,39+settled*47,tint,.62*(1-settled)**2,1.2);
 c.restore()
}
function playSignals(c){
 let t=cycle(),focus=current(),impact=bell(t-3.92,.38);
 c.save();c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='lighter';
 for(let i=0;i<3;i++){
  let active=focus<0||focus===i,scale=active?1:.09;
  let col=ports[i],x=616,y=60+i*190,route=routes[i],input=inputs[i];
  let enter=1.41+.13*i,fire=bell(t-enter,.33);
  let start=.05+.13*i,end=3.78;
  const [sx,sy]=input[0];
  spark(c,sx,sy,11,col,scale*(.64+.33*bell(t-start,.25)));
  ring(c,sx,sy,3.3,col,.86*scale,1);
  // Three separate examples are emitted, encoded, then combined only at the right-hand sphere.
  for(let j=0;j<5;j++){
   let u=(t/beat*3+j*.2+.07*i)%1,k=Math.round(u*(input.length-1));
   let [a,b]=input[k];spark(c,a,b+Math.sin(TAU*u)*(j-2)*2.6,6.5,col,scale*Math.sin(PI*u)*.76)
  }
  packet(c,input,i,(t-start)/(enter-start),col,scale,true);
  spark(c,x,y,85,col,scale*(.34+.57*fire));
  let angle=TAU*(time*.12+i*.3);
  ring(c,x,y,33.5,col,scale*(.53+.42*fire),1.1,angle,angle+1.95);
  if(t>enter&&t<enter+1){let u=t-enter;ring(c,x,y,30+u*19,col,scale*(1-u)**2,1.5)}
  line(c,route,col,.11*scale,6);
  let go=enter+.22+(i===1?.25:0);
  packet(c,route,i,(t-go)/(end-go),col,scale);
  for(let p=0;p<2;p++){
   let u=(t*2/beat+p*.5+.07*i)%1,j=Math.round(u*(route.length-1));
   let a=scale*Math.sin(PI*u)*((t>=go&&t<end)?.41:.92);
   ribbon(c,route,Math.max(0,j-13),j,col,2,a*.71);spark(c,...route[j],10.5,col,a)
  }
  arrow(c,input,.64,col,.65*scale,.87);
  arrow(c,route,.8,col,.95*scale,1.08);
 }
 estimateDial(c,t,impact);
 c.restore()
}
let pulseOrigin=0;
function cycle(){return (time-pulseOrigin+beat)%beat}
function ribbon(c,xy,tail,head,color,width,alpha){
 if(head<=tail||alpha<.008)return;
 c.globalAlpha=clamp(alpha);c.lineWidth=width;c.strokeStyle=color;c.beginPath();
 c.moveTo(...xy[tail]);for(let j=tail+4;j<head;j+=4)c.lineTo(...xy[j]);c.lineTo(...xy[head]);c.stroke();c.globalAlpha=1
}
function paint(){
 if(!ready)return;
 let c=ctx;
 c.setTransform(ratio,0,0,ratio,38*ratio,75*ratio);c.clearRect(-38,-75,1001,651);
 function lay(p){c.drawImage(p.canvas,-38,-75,1000,650)}
 lay(sky);
 for(let [x,y,r,ph,a] of stars)spark(c,x,y,r,blue,a*(.51+.28*Math.sin(time*.48+ph)));
 c.save();c.lineCap='round';c.globalCompositeOperation='lighter';
 drift(c,time%6.6,ice);
 function dust(tr){
   let {xy,col,speed,dust,delay,phase,kind,ordinal}=tr;
   let n=xy.length,isArc=kind==='arc',fold=kind==='groove';
   for(let {at,b,r} of dust){
    let q=(at+(time-delay+8)*speed)%n,j=Math.floor(q),[x,y]=xy[j];
    let a=Math.min(1,q/15,(n-q)/19)*(.78+.22*Math.sin(at+time*1.25));
    if(isArc){
      a*=x<split?.07:mode===2?.68:.84;
      if(mode===1)a*=.7+.35*Math.cos(TAU*(time/5-q/440-delay/5));
      if(mode===0&&y>390&&x>225&&x<310)a*=clamp((445-y)/50)
    }
    if(fold){
     a*=clamp((split-x)/9);
     if(a<.02)continue;
     let tint=col;
     ribbon(c,xy,Math.max(0,j-14),j,tint,1.1,a*.69);
     spark(c,x,y,5+9*b,tint,a*.87);
     continue
    }
    if(a<.02)continue;
    if(b>.36){
      ribbon(c,xy,Math.max(0,j-8),j,col,.94,a*b*.56);
      if(b>.86&&ordinal%4===0)flare(c,x,y,1.2*r,col,b*a);
      else spark(c,x,y,r,col,b*a)
    }else{c.fillStyle=ice;c.globalAlpha=a*.8;c.fillRect(x-.67,y-.67,1.34,1.34);c.globalAlpha=1}
   }
 }

 c.restore();
 let idx=mode*2;
 function region(left,draw){
   c.save();c.beginPath();c.rect(left?0:split,0,left?split:500-split,500);c.clip();draw();c.restore()
 }
 region(true,()=>{c.globalAlpha=.94;c.drawImage(pics[idx],0,0,500,500)});
 region(false,()=>{c.globalAlpha=.71;c.drawImage(pics[idx+1],0,0,500,500)});
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 region(true,()=>{c.globalAlpha=.115;lay(inner);c.globalAlpha=.87;lay(skin)});
 c.save();c.beginPath();c.rect(split,-15,550-split,540);c.clip();c.globalAlpha=mode===2?.78:.97;lay(inner);c.restore();
 for(let tr of tracks)if(tr.kind==='arc'||tr.kind==='groove')dust(tr);

 // Faint autonomous waves travel along each bundle, without a return path from the estimate.
 for(let {xy,kind,col,ordinal,offset} of tracks){
   if(ordinal%4!==0)continue;
   const n=xy.length-1,groove=kind==='groove';
   const u=(time/(groove?4.8:4.25)+offset*.54+ordinal*.048)%1;
   let j=Math.floor(n*u),[x,y]=xy[j];
   let a=Math.sin(PI*u)*clamp((groove?split-x:x-split)/14)*(groove?.83:mode===2?.53:.72);
   if(a>0){
    let k=Math.min(39,Math.floor(n*.17));
    ribbon(c,xy,Math.max(0,j-k),j,col,1.25,a*.6);
    if(ordinal%12===0)flare(c,x,y,groove?12:15,col,a*.8);
    else spark(c,x,y,11,col,a*.8)
   }
 }
 c.restore();
 if (!viewer.open) playSignals(c);
 let fade=c.createLinearGradient(0,0,0,500);fade.addColorStop(0,'#a4dcff00');fade.addColorStop(.17,'#c1eaffce');fade.addColorStop(.84,'#caeaffce');fade.addColorStop(1,'#a4dcff00');c.fillStyle=fade;c.fillRect(split-.55,0,1.1,500);
 if(split>30&&split<470){
  let y=250+161*Math.sin(time*.79);
  spark(c,split,y,16,ice,.66)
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
 function tick(now){
   const dt=now-previous;
   if(dt>=30){time+=Math.min(dt,100)/1000;previous=now;paint()}
   frame=requestAnimationFrame(tick)
 }
 function sync(){
   cancelAnimationFrame(frame);
   const paused=motion.matches||stopped;
   toggle.hidden=motion.matches;
   toggle.title=paused?'播放观测动效':'暂停观测动效';
   toggle.setAttribute('aria-label',toggle.title);
   toggle.classList.toggle('is-paused',paused);
   if(!paused && visible && !document.hidden && ready){
     previous=performance.now();
     frame=requestAnimationFrame(tick)
   }
 }
 function render(rebuild=false){
   if(!ready)return;
   const scale=Math.min(2,Math.max(.75,Math.round(cv.clientWidth*devicePixelRatio/250)/4));
   if(scale!==ratio||!sky){
     ratio=scale;cv.width=Math.round(1000*ratio);cv.height=Math.round(650*ratio);
     cosmos();rebuild=true
   }
   if(rebuild)prepare();
   paint()
 }
 function moveCut(){
   split=Number(slider.value)*5;
   if(ready)paint()
 }
 figure.addEventListener('atlas:projection',({detail})=>{
   const rebuild=!ready||mode!==detail.index;
   mode=detail.index;
   pics[mode*2]=detail.images[0];pics[mode*2+1]=detail.images[1];
   split=Number(slider.value)*5;
   ready=true;
   render(rebuild);
   panel.classList.add('flow-active');
   sync()
 });
 figure.addEventListener('atlas:split',moveCut);
 function highlight(i){
   selected=i;
   paths.forEach((path,j)=>{
     const on=i<0||i===j;
     path.style.opacity=on?'.9':'.18';
     sourcePaths[j].style.opacity=on?'.49':'.1'
   });
   if(i>=0 && !stopped && !motion.matches)pulseOrigin=time-.18;
   paint()
 }
 scene.querySelectorAll('#ports .hot').forEach((link,i)=>{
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
 else window.addEventListener('resize',()=>render());
 viewer.addEventListener('close',()=>render());
 sync()
})();
