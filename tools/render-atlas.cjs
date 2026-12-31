// Vector projections for the carbon portal. Run node tools/render-atlas.cjs 0 (also 1, 2).
// Based on the original INTRE offline atlas lighting and camera.
// Allen Human Reference Atlas 3D (2020), HuBMAP CCF, CC BY 4.0.
// See 3d-hero/assets/brain-anatomy.LICENSE.txt for credit and source.

const path = require('node:path');
const fs = require('node:fs');
const data = fs.readFileSync(__dirname + '/../3d-hero/assets/brain-anatomy.bin');
const view = Number(process.argv[2] || 0);
const dir = path.join(__dirname,'../assets');
if (![0,1,2].includes(view) || !dir) throw new Error('Provide a view (0 lateral, 1 superior, 2 anterior)');
const size = 2880;
const samples = 152;
const clamp = x => Math.min(1, Math.max(0,x));
const PI = Math.PI;

const coords = [], indices = [], component = [];
for (let n=0, offset=16; n<data.readUInt32LE(12); n++) {
  const nv=data.readUInt32LE(offset+16), ni=data.readUInt32LE(offset+20);
  const base=coords.length/3;
  offset+=24;
  for (let i=0; i<nv*3; i++, offset+=4) coords.push(data.readFloatLE(offset));
  for (let i=0; i<ni; i++, offset+=4) indices.push(base+data.readUInt32LE(offset));
  for (let i=0; i<nv; i++) component.push(n);
}
const vertexCount=coords.length/3;
const p=new Float32Array(coords);
const tri=new Uint32Array(indices);
const array=()=>new Float32Array(vertexCount);
const normal=new Float32Array(p.length);

// Suppress decimation facets without displacing small folds.
function smooth(q, weight) {
  const total=new Float32Array(q.length), degree=array();
  for(let t=0; t<tri.length; t+=3) {
    for(let j=0; j<3; j++) {
      const a=tri[t+j], b=tri[t+(j+1)%3], c=tri[t+(j+2)%3];
      degree[a]+=2;
      for(let k=0;k<3;k++) total[a*3+k]+=q[b*3+k]+q[c*3+k];
    }
  }
  for(let i=0;i<vertexCount;i++) if(degree[i]) {
    for(let k=3*i;k<3*i+3;k++) q[k]+=weight*(total[k]/degree[i]-q[k]);
  }
}
for(let i=0; i<3; i++){ smooth(p,.48); smooth(p,-.25); }

// Orthographic camera, model space +Y superior, +Z anterior.
const [yaw,elevation,roll,magnification] = [[1.38,.065,.026,.548],[PI,PI/2,0,.507],[0,.04,0,.57]][view];
const sin=Math.sin,cos=Math.cos;
for(let i=0;i<p.length;i+=3) {
  const x=p[i], y=p[i+1], z=p[i+2];
  const u=x*cos(yaw)-z*sin(yaw), w=z*cos(yaw)+x*sin(yaw);
  const v=y*cos(elevation)-w*sin(elevation);
  p[i]=u*cos(roll)-v*sin(roll);
  p[i+1]=u*sin(roll)+v*cos(roll);
  p[i+2]=w*cos(elevation)+y*sin(elevation);
}
for(let i=0;i<tri.length;i+=3) {
  const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3;
  const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
  const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];
  const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
  const s=1/Math.max(.000001,Math.hypot(nx,ny,nz));
  for(const j of [a,b,c]) {
    normal[j]+=nx*s;
    normal[j+1]+=ny*s;
    normal[j+2]+=nz*s;
  }
}
smooth(normal,.32);
for(let i=0;i<p.length;i+=3){
  const s=1/(Math.hypot(normal[i],normal[i+1],normal[i+2])||1);
  normal[i]*=s;normal[i+1]*=s;normal[i+2]*=s;
}

// Orthographic z-buffer shared by the light and camera passes.
const X=array(),Y=array(),Z=array();
function raster(width, depth, image) {
  depth.fill(-4);
  for(let i=0;i<tri.length;i+=3) {
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    const x=X[a], y=Y[a], z=Z[a];
    const xMin=Math.max(0,Math.ceil(Math.min(x,X[b],X[c]))), xMax=Math.min(width-1,Math.floor(Math.max(x,X[b],X[c])));
    const yMin=Math.max(0,Math.ceil(Math.min(y,Y[b],Y[c]))), yMax=Math.min(width-1,Math.floor(Math.max(y,Y[b],Y[c])));
    const u=X[b]-x,v=Y[b]-y,s=X[c]-x,t=Y[c]-y,det=u*t-v*s;
    if(!det || xMin>xMax || yMin>yMax) continue;
    for(let py=yMin;py<=yMax;py++) for(let px=xMin;px<=xMax;px++) {
      const f=((px-x)*t-(py-y)*s)/det, g=(u*(py-y)-v*(px-x))/det;
      if(f<0||g<0||f+g>1)continue;
      const j=py*width+px;
      const d=z+(Z[b]-z)*f+(Z[c]-z)*g;
      if(d<=depth[j]) continue;
      depth[j]=d;
      if(image) shade(image,j,a,b,c,1-f-g,f,g,d,px,py);
    }
  }
}

// Integrate a broad overhead softbox and a cool backlight over the visible
// hemisphere at every vertex, accounting for self-shadow inside the sulci.
const access=array(), key=array(), edge=array(), sky=array();
const res=768, zoom=res*.49;
const shadow=new Float32Array(res*res);
for(let k=0;k<samples;k++){
  const v=1-2*(k+.5)/samples,r=Math.sqrt(1-v*v),phi=k*2.39996323;
  const u=r*cos(phi),w=r*sin(phi);
  for(let j=0;j<vertexCount;j++){
    const x=p[3*j],y=p[3*j+1],z=p[3*j+2];
    X[j]=res/2+zoom*(w*x-u*z)/r;
    Y[j]=res/2+zoom*(y*r-v*(u*x+w*z)/r);
    Z[j]=x*u+y*v+z*w;
  }
  raster(res,shadow);
  const primary=Math.max(0,-.55*u+.74*v+.37*w)**5;
  const rim=Math.max(0,.77*u+.18*v-.61*w)**7;
  for(let j=0;j<vertexCount;j++){
    const nx=normal[j*3],ny=normal[j*3+1],nz=normal[j*3+2];
    const dot=nx*u+ny*v+nz*w;
    if(dot<=0) continue;
    const x=Math.round(X[j]+1.2*(w*nx-u*nz)/r);
    const y=Math.round(Y[j]+1.2*(ny*r-v*(u*nx+w*nz)/r));
    if(shadow[x+y*res] > Z[j]+.004) continue;
    const weight=dot*4/samples;
    access[j]+=weight;
    key[j]+=primary*weight*3.5;
    edge[j]+=rim*weight*4.5;
    sky[j]+=(v*.5+.5)*weight;
  }
}
function shade(image,j,a,b,c,f,g,h,z,px,py){
  const x=px/size-.5, y=.5-py/size;
  const ao=clamp(access[a]*f+access[b]*g+access[c]*h);
  const k=key[a]*f+key[b]*g+key[c]*h;
  const e=edge[a]*f+edge[b]*g+edge[c]*h;
  const s=sky[a]*f+sky[b]*g+sky[c]*h;
  const nx=normal[3*a]*f+normal[3*b]*g+normal[3*c]*h;
  const ny=normal[3*a+1]*f+normal[3*b+1]*g+normal[3*c+1]*h;
  const nz=normal[3*a+2]*f+normal[3*b+2]*g+normal[3*c+2]*h;
  const fresnel=Math.pow(1-clamp(Math.abs(nz)),2.8);
  const spec=Math.max(0,-.341*nx+.457*ny+.82*nz)**14;
  const l=clamp(.58*k+.10*ao+.13*s+.15*spec*ao+.13*y-.09*x+.05*z);
  const light=clamp(l**.83);
  const blue=clamp(.92*e+.20*fresnel*ao);
  // Fine parallel bands follow the projected surface. They convey form,
  // not scan slices, measurements, or functional activity.
  const rim = Math.pow(1-Math.abs(nz),1.5)*(.24+.76*ao);
  tone[j]=clamp(.44*light+.25*ao+.45*rim+.42*blue);
  exposure[j]=clamp(.105+.63*light+.22*blue+.20*ao);
}
const minX=Math.min(...X.map((_,i)=>p[i*3])),maxX=Math.max(...X.map((_,i)=>p[i*3]));
const minY=Math.min(...Y.map((_,i)=>p[i*3+1])),maxY=Math.max(...Y.map((_,i)=>p[i*3+1]));
for(let j=0;j<vertexCount;j++){
  X[j]=size*(.5+magnification*(p[j*3]-(minX+maxX)*.5));
  Y[j]=size*(.5-magnification*(p[j*3+1]-(minY+maxY)*.5));
  Z[j]=p[j*3+2];
}
const depth = new Float32Array(size*size);
const tone = new Float32Array(depth.length);
const exposure = new Float32Array(depth.length);
raster(size,depth,true);

// March interpolated level sets, then simplify in projection space. The
// depth buffer determines visibility only; the output contains paths only.
function contours(values, width, threshold, tolerance) {
  const links = new Map(), points = new Map();
  for(let y=0;y<width-1;y++) for(let x=0;x<width-1;x++){
    const i=y*width+x;
    const a=values[i], b=values[i+1], c=values[i+width+1], d=values[i+width];
    if(Math.min(a,b,c,d)>=threshold || Math.max(a,b,c,d)<threshold) continue;
    const edges=[];
    function cross(id,lo,hi,u,v,dx,dy){
      if((lo<threshold)===(hi<threshold)) return;
      const f=(threshold-lo)/(hi-lo);
      points.set(id,[(u+f*dx+.5)*size/width,(v+f*dy+.5)*size/width]);
      edges.push(id);
    }
    cross(i*2,a,b,x,y,1,0);
    cross(i*2+3,b,c,x+1,y,0,1);
    cross((i+width)*2,d,c,x,y+1,1,0);
    cross(i*2+1,a,d,x,y,0,1);
    for(let k=0;k<edges.length;k+=2){
      const p=edges[k], q=edges[k+1];
      if(!links.has(p)) links.set(p,[]);
      if(!links.has(q)) links.set(q,[]);
      links.get(p).push(q);
      links.get(q).push(p);
    }
  }
  let out='';
  for(const start of links.keys()){
    let id=start;
    const loop=[];
    while(links.has(id)){
      loop.push(points.get(id));
      const [a,b]=links.get(id);
      links.delete(id);
      id=links.has(a)?a:b;
    }
    if(loop.length<6) continue;
    loop.push(loop[0]);
    const keep=[];
    function simplify(i,j){
      const [x,y]=loop[i], dx=loop[j][0]-x, dy=loop[j][1]-y;
      let max=tolerance*tolerance, best;
      for(let k=i+1;k<j;k++){
        const u=loop[k][0]-x, v=loop[k][1]-y;
        const t=clamp((dx*u+dy*v)/(dx*dx+dy*dy||1));
        const d=(u-t*dx)**2+(v-t*dy)**2;
        if(d>max){max=d;best=k;}
      }
      if(best){simplify(i,best);simplify(best,j);}
      else keep.push(loop[i].map(Math.round));
    }
    simplify(0,loop.length-1);
    if(keep.length>=3) out+='M'+keep.join(' ')+'Z';
  }
  return out;
}

function average(field, step) {
  const w=size/step, result=new Float32Array(w*w);
  for(let i=0;i<field.length;i++){
    const j=Math.floor(i/(size*step))*w+Math.floor(i%size/step);
    result[j]+=field[i]/(step*step);
  }
  return result;
}
const outline=contours(average(exposure,2),size/2,.026,1.2);
const header=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
<!-- Allen Human Reference Atlas 3D (2020), HuBMAP CCF, CC BY 4.0. INTRE projection. See ../3d-hero/assets/brain-anatomy.LICENSE.txt -->
<clipPath id="brain"><path fill-rule="evenodd" clip-rule="evenodd" d="${outline}"/></clipPath>
<g clip-path="url(#brain)" fill-rule="evenodd">\n`;
const color=(r,g,b)=>'rgb('+[r,g,b].map(Math.round).join(',')+')';
function relief(field, count, palette) {
  let svg=header+`<rect width="100%" height="100%" fill="${palette(0)}"/>\n`;
  const values=average(field,4);
  for(let k=1;k<=count;k++){
    const d=contours(values,size/4,(k-.5)/count,2.35);
    if(d) svg+=`<path fill="${palette(k/count)}" d="${d}"/>\n`;
  }
  return svg;
}
let cortex=relief(tone,24,t=>color(6+51*t,19+126*t,42+213*t));
let mesh=relief(exposure,9,t=>color(5+14*t,12+48*t,26+88*t));

// Trace actual projected triangle edges. Test subsegments against the
// front-most surface so the opposite hemisphere doesn't show through.
const lines=Array(12).fill(''), seen=new Set();
for(let i=0;i<tri.length;i++){
  const a=tri[i], b=tri[i%3===2?i-2:i+1];
  const key=Math.min(a,b)*vertexCount+Math.max(a,b);
  if(seen.has(key)) continue;
  seen.add(key);
  const dx=X[b]-X[a],dy=Y[b]-Y[a],dz=Z[b]-Z[a];
  const n=Math.ceil(Math.hypot(dx,dy)/2);
  const point=t=>[Math.round(X[a]+dx*t),Math.round(Y[a]+dy*t)];
  let start=-1, sum=0;
  for(let k=0;k<=n;k++){
    const t=(k+.5)/n;
    const [x,y]=point(t), j=y*size+x;
    if(k<n && depth[j]>-4 && depth[j]<=Z[a]+t*dz+.012){
      if(start<0)start=k;
      sum+=exposure[j];
    } else if(start>=0){
      const bucket=Math.round(clamp(sum/(k-start))*11);
      lines[bucket]+='M'+point(start/n)+' '+point(k/n);
      start=-1;sum=0;
    }
  }
}
mesh+='<g fill="none" stroke-linecap="round" stroke-width="2.45">\n';
lines.forEach((d,i)=>{
  const v=i/11;
  mesh+=`<path stroke="${color(13+103*v,29+196*v,48+207*v)}" d="${d}"/>\n`;
});
mesh+='</g>';
// Parallel bands follow the same projected folds as the original illustration.
const waves=new Float32Array(depth.length);
for(let i=0;i<waves.length;i++) if(depth[i]>-4)
  waves[i]=Math.cos(2*PI*((.5-Math.floor(i/size)/size)*77+depth[i]*15));
cortex+=`<path fill="#99eaff" opacity=".16" d="${contours(average(waves,2),size/2,.76,1.4)}"/>\n`;
for(const [name,svg] of Object.entries({cortex,mesh}))
  fs.writeFileSync(path.join(dir,name+'-'+view+'.svg'),svg+'</g></svg>\n');
