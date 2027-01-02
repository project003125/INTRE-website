import * as T from 'three';


// Keep scene units independent of the plate and the device pixel ratio.
// The illustrations use unlit, display-referred ink colours in custom shaders.
const pi = Math.PI, tau = 2*pi;
const {sin, cos} = Math;
function randomStream(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}
function geometry(positions, attributes = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  for (const [name, [values, size]] of Object.entries(attributes))
    g.setAttribute(name, new T.Float32BufferAttribute(values,size));
  return g;
}
const transform = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);';
function shader(uniforms, vertexShader, fragmentShader, extra={}) {
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...extra});
}

// I. Follow the parallel-transport frame of a closed trefoil. The engraving
// and the travelling highlights are parameterised in the same tube coordinates.
function opening({group, uniforms}) {
  class Path extends T.Curve {
    getPoint(u, p=new T.Vector3()) {
      const a=tau*u;
      return p.set(sin(a)+2*sin(2*a), cos(a)-2*cos(2*a), -1.32*sin(3*a)).multiplyScalar(.247);
    }
  }
  const path = new Path();
  const tube = new T.TubeGeometry(path,512,.212,84,true);
  const material = shader(uniforms, `
    varying vec2 param;
    varying vec3 n;
    varying float depth;
    void main(){
      param=uv;
      n=normalMatrix*normal;
      vec4 p=modelViewMatrix*vec4(position,1.);
      depth=p.z+4.;
      gl_Position=projectionMatrix*p;
    }`, `
    varying vec2 param;
    varying vec3 n;
    varying float depth;
    uniform float time;
    float line(float x,float thickness) {
      float pixel=max(fwidth(x),.001);
      return 1.-smoothstep(thickness,thickness+pixel*.76,abs(fract(x+.5)-.5));
    }
    void main(){
      vec3 dir=normalize(n);
      float view=max(0.,dir.z);
      float u=param.x;
      float v=param.y+.033*sin(18.85*u+time*.25)+u*2.;
      float vein=line(v*62.,.034);
      float thread=line(v*15.,.021);
      float crosshatch=line(u*210.,.01);
      float l=.5+.5*dot(dir,normalize(vec3(-.38,.8,.4)));
      float flow=pow(.5+.5*cos(6.283*(u*4.-time*.19+v*.0)),14.);
      float rim=pow(1.-view,2.8);
      float lit=(.32+.72*l)*(.74+.48*depth);
      vec3 dye=mix(vec3(.09,.32,1.),vec3(.28,.87,1.),l*l);
      vec3 c=vec3(.012,.051,.135)+dye*lit*(.19+.71*vein+.15*thread+.085*crosshatch);
      c+=vec3(.49,.83,1.)*(rim*.5+thread*flow*.78+vein*.28*flow)*lit;
      gl_FragColor=vec4(c,1.);
    }`);
  const knot=new T.Mesh(tube,material);
  knot.rotation.z=.35;
  knot.position.y=.042;
  group.add(knot);
  // A sparse outer bundle with a narrow air gap to the continuous surface.
  const wires=[];
  for(let j=0;j<19;j++){
    const phase=tau*j/19, radius=.231+.018*sin(phase*3);
    let prev;
    for(let i=0;i<=512;i++) {
      const u=i/512, v=phase-2*tau*u-.16*sin(3*tau*u);
      const point=path.getPointAt(u)
        .addScaledVector(tube.normals[i],radius*cos(v))
        .addScaledVector(tube.binormals[i],radius*sin(v));
      if(prev) wires.push(...prev,...point.toArray());
      prev=point.toArray();
    }
  }
  knot.add(new T.LineSegments(geometry(wires),new T.LineBasicMaterial({color:0x65c8ff,transparent:true,opacity:.37})));
}

// II. A set of three stream surfaces that converge on a single sampling plane.
function channels({group, uniforms}, lite) {
  const rand=randomStream(615), pos=[], info=[], dots=[], ids=[];
  const count=lite ? 48:90;
  for(let k=0;k<3;k++) for(let j=0;j<count;j++) {
    const v=j/count, a=v*tau, start=(rand()-.5)*.17;
    const point = u => {
      const s=1-u, x=-.96+1.75*u+start*s*s;
      const spread=.064+.17*s*s;
      const phi=a+u*5+k*1.9;
      return [
        x, (1-k)*.55*(1-u*u*(3-2*u)) + spread*cos(phi) + .16*sin(7*u+1.4*k)*sin(pi*u) + .092*sin(9*u-1.6),
        .25*sin(4.8*u+k*2.1)*sin(pi*u)+spread*sin(phi)+.14* (1-k)*s
      ];
    };
    let prev=point(0);
    const steps=lite?64:112;
    for(let i=1;i<=steps;i++){
      const next=point(i/steps);
      pos.push(...prev,...next);
      info.push(k,v,(i-1)/steps,k,v,i/steps);
      if(i%6===1) {
        const u=i/steps;
        dots.push(next[0],next[1]+(rand()-.5)*.23*(1-u),next[2]);
        ids.push(k,v,u);
      }
      prev=next;
    }
  }
  const shaderFor = points=>shader(uniforms, `
    attribute vec3 mark;
    uniform float time, pixelRatio;
    varying vec3 m;
    void main(){
      m=mark;
      vec3 p=position;
      p.y+=sin(3.14*m.z)*.045*sin(7.*m.z+time*.68+m.x*1.7);
      gl_PointSize=pixelRatio*(1.3+1.2*m.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`, `
    varying vec3 m;
    uniform float time, channel;
    void main(){
      vec3 dye=m.x<.5 ? vec3(.23,.86,.89) : m.x<1.5 ? vec3(.25,.54,1.) : vec3(.65,.61,1.);
      float pulse=pow(.5+.5*cos(6.283*(m.z*2.-time*.33+m.y*.57)),18.);
      float selected=channel<0.||abs(channel-m.x)<.01 ? 1. : .095;
      float alpha=(.45+.55*sin(m.z*2.8))*selected*(.35+.55*pulse);
      gl_FragColor=vec4(dye+vec3(.35,.22,.1)*pulse,alpha*${points?'1.':'0.74'});
    }`, {transparent:true,depthWrite:false});
  group.add(new T.LineSegments(geometry(pos,{mark:[info,3]}),shaderFor(false)));
  group.add(new T.Points(geometry(dots,{mark:[ids,3]}),shaderFor(true)));
  const grid=[], corners=[];
  for(let i=-3;i<=3;i++) {
    grid.push(.8,i*.083,-.25,.8,i*.083,.25,.8,-.25,i*.083,.8,.25,i*.083);
    for(let j=-3;j<=3;j++) corners.push(.8,i*.083,j*.083);
  }
  group.add(new T.LineSegments(geometry(grid),new T.LineBasicMaterial({color:0x65bcff,transparent:true,opacity:.36})));
  group.add(new T.Points(geometry(corners),new T.PointsMaterial({color:0xc1e9ff,size:.012})));
}

// III. Index order is module-major, as in the original 42 records.
function lattice(plate) {
  const {scene,group}=plate;
  const vertices=[], nodes=[];
  for(let col=0;col<6;col++) for(let row=0;row<7;row++) {
    vertices.push(new T.Vector3((col-2.5)*.304,(3-row)*.207,.18*cos(col*.98+row*.38)+.04*sin(row)));
  }
  const edges=[];
  vertices.forEach((p,i)=>{
    for(const j of [i%7<6?i+1:-1,i+7]) if(vertices[j]) edges.push(...p.toArray(),...vertices[j].toArray());
  });
  const grid=new T.LineSegments(geometry(edges),new T.LineBasicMaterial({color:0x519ddd,transparent:true,opacity:.62}));
  group.add(grid);
  const bead=new T.SphereGeometry(.041,24,16);
  const paints=[0x4f9dff,0x89ccff,0x4cced8,0x72a8ff,0x8a9cff,0x55bdef].map(color=>new T.MeshPhongMaterial({color,shininess:24,specular:0x91c9ff}));
  const active=new T.MeshBasicMaterial({color:0xe2ffff});
  const muted=new T.MeshPhongMaterial({color:0x18416f});
  for(let i=0;i<vertices.length;i++){
    const node=new T.Mesh(bead,paints[Math.floor(i/7)]);
    node.position.copy(vertices[i]);
    nodes.push(node);
    group.add(node);
  }
  const ring=new T.Mesh(new T.RingGeometry(.073,.079,48),new T.MeshBasicMaterial({color:0x82eeff,side:T.DoubleSide}));
  ring.visible=false;
  group.add(ring);
  const light=new T.DirectionalLight(0xd4edff,2.4);
  light.position.set(-2,5,3);
  scene.add(light,new T.HemisphereLight(0xd6ecff,0x0e335c,1.15));
  plate.select = index=>{
    for(let i=0;i<42;i++) {
      const axis = index===-1 || i%7===index%7 || Math.floor(i/7)===Math.floor(index/7);
      nodes[i].material=i===index?active:axis?paints[Math.floor(i/7)]:muted;
      nodes[i].scale.setScalar(i===index?1.24:axis?1:.72);
    }
    ring.visible=index>=0;
    if(ring.visible) ring.position.copy(vertices[index]);
  };
  plate.pick = (x,y,w,h)=>{
    let result=null, limit=Math.max(14,Math.min(30,w*.045));
    vertices.forEach((v,i)=>{
      const p=v.clone().applyMatrix4(group.matrixWorld).project(plate.camera);
      const d=Math.hypot((p.x+1)*w/2-x,(1-p.y)*h/2-y);
      if(d<limit) {limit=d; result=i;}
    });
    return result;
  };
}

// IV. Two passes on the Allen mesh: the etched shell sets the silhouette,
// then model-space fibre tangents are mapped to the three legend colours.
// HCP842 group tractography. Visual alignment only. See white-matter/NOTICE.txt.
function relief(buffer, start, count, length) {
  const p=new Float32Array(buffer,start,3*count);
  const tri=new Uint32Array(buffer,start+p.byteLength,length);
  const neighbors=new Float32Array(p.length), degree=new Float32Array(count);
  for(let pass=0;pass<4;pass++) {
    neighbors.fill(0);
    degree.fill(0);
    for(let t=0;t<length;t+=3) for(let k=0;k<3;k++){
      const a=tri[t+k], b=tri[t+(k+1)%3], c=tri[t+(k+2)%3];
      degree[a]+=2;
      for(let j=0;j<3;j++) neighbors[3*a+j]+=p[3*b+j]+p[3*c+j];
    }
    for(let i=0;i<p.length;i++) {
      const d=degree[Math.floor(i/3)];
      neighbors[i]=d ? neighbors[i]/d-p[i] : 0;
      if(pass<3) p[i]+=neighbors[i]*(pass===1?-.25:.48);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setIndex(new T.BufferAttribute(tri,1));
  g.computeVertexNormals();
  const n=g.attributes.normal.array;
  const occlusion=new Float32Array(count);
  for(let i=0;i<count;i++) {
    const k=3*i;
    occlusion[i]=n[k]*neighbors[k]+n[k+1]*neighbors[k+1]+n[k+2]*neighbors[k+2];
  }
  g.setAttribute('fold',new T.BufferAttribute(occlusion,1));
  return g;
}
async function anatomy(plate,lite) {
  const {group,uniforms}=plate;
  const file=await fetch(new URL('../assets/brain-anatomy.bin',import.meta.url));
  if(!file.ok) throw Error('Atlas unavailable');
  const buffer=await file.arrayBuffer(), data=new DataView(buffer);
  const surface=shader(uniforms,`
    attribute float fold;
    varying vec3 n,local;
    varying float depth,cavity;
    void main(){
      n=normalMatrix*normal;
      local=position;
      cavity=fold;
      vec4 p=modelViewMatrix*vec4(position,1.);
      depth=p.z+4.;
      gl_Position=projectionMatrix*p;
    }`,`
    varying vec3 n,local;
    varying float depth,cavity;
    uniform float seam,pixelRatio;
    void main(){
      vec3 normal=normalize(n);
      float light=clamp(.48+.52*dot(normal,normalize(vec3(-.32,.76,.57))),0.,1.);
      float rim=pow(1.-abs(normal.z),2.);
      float relief=clamp(.73+depth*.45-68.*cavity,.23,1.);
      float band=local.y*57.+local.z*6.+local.x*3.;
      float stripe=(1.-smoothstep(.06,.06+fwidth(band)*.68,abs(fract(band)-.5)))*(1.-smoothstep(.12,.85,fwidth(band)));
      float tone=relief*(.18+.75*light);
      vec3 base=vec3(.019,.06,.139)+tone*vec3(.10,.39,.76);
      vec3 ink=base+vec3(.19,.37,.47)*(rim*.93+stripe*.63)*relief+vec3(.04,.14,.24)*max(0.,normal.y)*light;
      float dx=(gl_FragCoord.x-seam)/pixelRatio;
      vec3 inner=vec3(.012,.032,.08)+ink*(.28+.25*rim)+stripe*vec3(.012,.042,.075);
      vec3 color=mix(ink,inner,smoothstep(-.6,.6,dx));
      color+=vec3(.35,.55,.74)*(1.-smoothstep(.0,1.,abs(dx)));
      gl_FragColor=vec4(color,1.);
    }`,{
    side:T.DoubleSide, stencilWrite:true, stencilRef:1,
    stencilFunc:T.AlwaysStencilFunc, stencilZPass:T.ReplaceStencilOp
  });
  for(let i=0,offset=16;i<data.getUint32(12,true);i++){
    const nv=data.getUint32(offset+16,true),ni=data.getUint32(offset+20,true);
    offset+=24;
    const g=relief(buffer,offset,nv,ni);
    group.add(new T.Mesh(g,surface));
    offset+=(3*nv+ni)*4;
  }
  const tracks=await fetch(new URL('../../white-matter/hcp842.bin',import.meta.url));
  if(!tracks.ok)throw Error('Tract atlas unavailable');
  const raw=new Int16Array(await tracks.arrayBuffer());
  const samples=42;
  if(raw.length!==9540*samples*3)throw Error('Invalid tract data');
  const pos=[],vector=[],marks=[],indices=[],rng=randomStream(842);
  for(let n=0;n<raw.length;n+=samples*3*(lite?2:1)){
    const start=pos.length/3,energy=rng();
    for(let i=0;i<samples;i++){
      const j=n+i*3,a=i?j-3:j,b=i+1<samples?j+3:j;
      pos.push(raw[j]*.000046,raw[j+2]*.000046+.018,raw[j+1]*.000046);
      vector.push(raw[b]-raw[a],raw[b+2]-raw[a+2],raw[b+1]-raw[a+1]);
      marks.push(energy,i/(samples-1));
      if(i)indices.push(start+i-1,start+i);
    }
  }
  const g=geometry(pos,{direction:[vector,3],mark:[marks,2]});
  g.setIndex(indices);
  const silk=shader(uniforms,`
    attribute vec3 direction;
    attribute vec2 mark;
    varying vec3 dye;
    varying float shade;
    void main(){
      vec3 t=normalize(direction);vec3 d=t*t;
      dye=d.x*vec3(1.,.13,.23)+d.z*vec3(.09,.95,.48)+d.y*vec3(.18,.37,1.);
      vec4 p=modelViewMatrix*vec4(position,1.);
      shade=(.60+.38*mark.x)*(.52+.48*sin(mark.y*3.14159));
      dye*=clamp(.76+(p.z+4.)*.72,.24,1.15);
      gl_Position=projectionMatrix*p;
    }`,`
    varying vec3 dye;
    varying float shade;
    uniform float seam;
    void main(){
      if(gl_FragCoord.x<seam+1.) discard;
      gl_FragColor=vec4(dye,shade);
    }`,{
    transparent:true,depthTest:true,depthWrite:true,stencilWrite:true,
    stencilRef:1,stencilFunc:T.EqualStencilFunc,stencilWriteMask:0
  });
  const fibers=new T.LineSegments(g,silk);
  fibers.onBeforeRender=renderer=>renderer.clearDepth();
  fibers.renderOrder=2;
  group.add(fibers);
  plate.ready=true;
}

function makePlate(index, element, lite) {
  const scene=new T.Scene(), group=new T.Group();
  scene.add(group);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.z=4;
  const uniforms={time:{value:0},pixelRatio:{value:1},channel:{value:-1},seam:{value:0}};
  const plate={index,scene,group,camera,uniforms,element,ready:index!==3,x:0,y:0,cut:.56};
  if(index===0) opening(plate);
  if(index===1) channels(plate,lite);
  if(index===2) lattice(plate);
  return plate;
}
function draw(renderer,plate,box,elapsed) {
  const {camera,group,uniforms,index}=plate;
  const {left,top,width,height}=box;
  const ratio=renderer.getPixelRatio();
  const bottom=renderer.domElement.height/ratio-top-height;
  renderer.setViewport(left,bottom,width,height);
  renderer.setScissor(left,bottom,width,height);
  const size=Math.max([2.13,2.3,2.03,2.01][index]/width,[2.04,1.82,1.62,1.84][index]/height);
  camera.right=width*size*.5; camera.left=-camera.right;
  camera.top=height*size*.5; camera.bottom=-camera.top;
  camera.updateProjectionMatrix();
  const t=elapsed;
  uniforms.time.value=t;
  uniforms.pixelRatio.value=ratio;
  uniforms.seam.value=(left+width*plate.cut)*ratio;
  const sway=sin(t*.31);
  const pitch=[.13*cos(t*.26),-.12,-.28,.095][index];
  const yaw=[.22*sway,-.34+.075*sway,-.29+.12*sway,-1.38+.16*sin(t*.24)][index];
  group.rotation.set(pitch+plate.x,yaw+plate.y,0,'XYZ');
  renderer.render(plate.scene,camera);
}

// A single transparent drawing buffer keeps the four figures tied to the
// actual article flow even when two plates share the screen.
export function createHeroScene(canvas, options) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,stencil:true});
  // A still scene can have only one frame. Clear to transparent before the first render.
  renderer.setClearColor(0,0);
  renderer.autoClear=false;
  const plates=Array.from(document.querySelectorAll('.visual'),(el,i)=>makePlate(i,el,options.lite));
  let elapsed=0,frame=0,then=0,dirty=true,lost=false;
  let paused=options.reducedMotion;
  let visible=[],width=0,height=0;
  const slider=document.querySelector('#cut');
  function schedule(){
    if(!frame&&!document.hidden&&!lost) frame=requestAnimationFrame(tick);
  }
  function invalidate() {
    dirty=true;
    schedule();
  }
  function measure() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w!==width || h!==height) {
      width=w; height=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,options.lite?1:1.75));
      renderer.setSize(width,height,false);
    }
    visible=[];
    for(const plate of plates){
      plate.box=plate.element.getBoundingClientRect();
      if(plate.ready&&plate.box.top<h&&plate.box.bottom>0)visible.push(plate);
    }
  }
  function tick(now) {
    frame=0;
    if(document.hidden||lost)return;
    if(dirty || now-then >= (options.lite?40:30)) {
      if(!paused)elapsed+=Math.min(now-then,65)/1000;
      then=now;
      if(dirty)measure();
      dirty=false;
      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissorTest(true);
      for(const plate of visible) draw(renderer,plate,plate.box,elapsed);
    }
    if(!paused&&visible.length)schedule();
  }
  function setPaused(value) {
    paused=value;
    document.body.classList.toggle('paused',paused);
    document.querySelectorAll('.motion').forEach(button=>{
      button.title=paused?'播放动画':'暂停动画';
      button.setAttribute('aria-label',button.title);
    });
    invalidate();
  }
  function cut() {
    plates[3].cut=Number(slider.value)/100;
    slider.setAttribute('aria-valuetext','皮层 '+slider.value+'%，纤维 '+(100-slider.value)+'%');
    invalidate();
  }
  slider.addEventListener('input',cut);
  cut();
  const observer=new ResizeObserver(invalidate);
  observer.observe(document.body);
  for(const plate of plates) {
    const el=plate.element;
    const parent=el.parentElement;
    observer.observe(el);
    let start=null, lastPick=null;
    function reset() {
      plate.x=plate.y=0;
      if(plate.index===3){slider.value=56;cut();}
      invalidate();
    }
    parent.querySelector('.reset').addEventListener('click',reset);
    parent.querySelector('.motion').addEventListener('click',()=>setPaused(!paused));
    el.addEventListener('keydown',event=>{
      if(event.key==='Home')reset();
      else if(event.key==='ArrowLeft')plate.y-=.16;
      else if(event.key==='ArrowRight')plate.y+=.16;
      else if(event.key==='ArrowUp')plate.x-=.16;
      else if(event.key==='ArrowDown')plate.x+=.16;
      else return;
      event.preventDefault();
      invalidate();
    });
    function pick(e) {
      const r=el.getBoundingClientRect();
      return plate.pick(e.clientX-r.left,e.clientY-r.top,r.width,r.height);
    }
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      el.setPointerCapture(e.pointerId);
      start={x:e.clientX,y:e.clientY,ax:plate.x,ay:plate.y,dragged:false};
    });
    el.addEventListener('pointermove',e=>{
      if(!e.isPrimary)return;
      if(start) {
        const dx=e.clientX-start.x,dy=e.clientY-start.y;
        if(Math.hypot(dx,dy)>4)start.dragged=true;
        if(!start.dragged)return;
        const speed=4.6/el.clientWidth;
        plate.x=start.ax+dy*speed;
        plate.y=start.ay+dx*speed;
        invalidate();
      }else if(plate.pick&&e.pointerType!=='touch') {
        const index=pick(e);
        if(lastPick!==index) {
          lastPick=index;
          el.style.cursor=index==null?'':'pointer';
          options.onNodeHover(index);
        }
      }
    });
    el.addEventListener('pointerup',e=>{
      if(!start||!e.isPrimary)return;
      if(plate.pick&&!start.dragged) {
        const index=pick(e);
        if(index!==null)options.onNodePick(index);
      }
      start=null;
    });
    el.addEventListener('lostpointercapture',()=>{start=null;});
    el.addEventListener('pointerleave',()=>{
      if(plate.pick) {lastPick=null; options.onNodeHover(null);}
    });
  }
  document.querySelectorAll('.channel-links a').forEach((link,i)=>{
    for(const type of ['mouseenter','focus','mouseleave','blur'])link.addEventListener(type,()=>{
      plates[1].uniforms.channel.value=(type==='mouseenter'||type==='focus')?i:-1;
      invalidate();
    });
  });
  window.addEventListener('resize',invalidate);
  window.addEventListener('scroll',invalidate,{passive:true});
  document.addEventListener('visibilitychange',invalidate);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>setPaused(e.matches));
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    options.onContextLost();
  });
  setPaused(paused);
  plates.slice(0,3).forEach(p=>p.element.parentElement.classList.add('live'));
  anatomy(plates[3],options.lite).then(()=>{
    plates[3].element.parentElement.classList.add('live');
    invalidate();
  }).catch(()=>{
    plates[3].element.parentElement.querySelector('.tools').hidden=true;
    plates[3].element.removeAttribute('tabindex');
  });
  return {setHover(index){plates[2].select(index);invalidate();}};
}

// Generate the stills directly from these scenes for no-WebGL and no-JS readers.
export async function renderStill(index) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,stencil:true});
  renderer.setSize(1440,1200);
  const plate=makePlate(index,null,false);
  if(index===3)await anatomy(plate,false);
  draw(renderer,plate,{left:0,top:0,width:1440,height:1200},0);
  const image=renderer.domElement.toDataURL('image/webp',.94);
  renderer.dispose();
  renderer.forceContextLoss();
  return image;
}
