// INTRE silicon research diagrams. Geometry illustrates relationships, not measurements.
(() => {
  const host = document.querySelector('.study-figure');
  if (!host) return;
  const svg = host.querySelector('svg');
  const buttons = [...host.querySelectorAll('button')];
  const domain = document.body.dataset.study;
  const ns = 'http://www.w3.org/2000/svg';
  const add = (parent, tag, attrs) => {
    const el = document.createElementNS(ns, tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  };
  const line = (g,d,opacity=1,weight=1,attrs={}) => add(g,'path',{d,opacity,'stroke-width':weight,...attrs});
  const circle = (g,x,y,r,opacity=1,attrs={}) => add(g,'circle',{cx:x,cy:y,r,opacity,...attrs});
  const dot = (g,x,y,r=4) => {
    circle(g,x,y,r*4,.6,{fill:'url(#halo)',stroke:'none'});
    circle(g,x,y,r,1,{fill:'#ffeccd',stroke:'#ffad97'});
  };
  const groups = buttons.map((_,i)=>add(svg,'g',{class:'trace trace-'+i}));
  const tau = Math.PI*2;
  const path = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n).map(v=>v.toFixed(1)).join(' ')).join(' L');
  const wave = (g,n,fn,opacity,weight) => line(g,'M'+path(n,fn),opacity,weight);
  const label = (g,x,y,t) => {
    add(g,'text',{x,y,'text-anchor':'middle',stroke:'none',fill:'currentColor'}).textContent=t;
  };
  const under = svg.querySelector('.underlay');
  // Calibrated frame and a subdued fixed starfield.
  let seed = 31;
  for(let i=0;i<116;i++){
    seed=seed*16807%2147483647;
    const x=seed%562+9;
    seed=seed*16807%2147483647;
    circle(under,x,seed%300+10,i%9===0?1.2:.75,.5,{fill:'currentColor',stroke:'none'});
  }
  for(const x of [12,568]) for(const y of [14,306]) line(under,'M'+(x-5)+' '+y+'h10m-5 -5v10',.63);
  const pulse = (g,d) => line(g,d,1,2.7,{class:'impulse','stroke-dasharray':'7 113','stroke-linecap':'round'});
  if(domain==='core'){
    // Three parallel surfaces in a shared perspective.
    groups.forEach((g,i)=>{
      const y=83+i*79;
      const f=(u,v)=>[287+(u-v)*179,y+(u+v-1)*65-33*Math.exp(-18*((u-.4)**2+(v-.47)**2))*Math.cos((u-v)*5)];
      for(let k=0;k<=22;k++){
        wave(g,38,t=>f(t,k/22),.64,.9);
        wave(g,38,t=>f(k/22,t),.39,.8);
      }
      line(g,'M108 '+y+'l179 65 179 -65 -179 -65z',.88,1.4);
      line(g,'M466 '+y+'h32',.88);
      dot(g,466,y,3);label(g,521,y+6,buttons[i].dataset.symbol);
    });
    for(const x of [108,287,466]) line(under,'M'+x+' 82v161',.7,1,{'stroke-dasharray':'3 5'});
  } else if(domain==='aose'){
    // Routing paths on a control board.
    groups.forEach((g,i)=>{
      const x=56+i*156,y=i===0||i===3?116:46;
      const sign=i<2?1:-1;
      const lead='M'+(x+32*sign)+' '+(y+16)+'H'+(x+68*sign)+'L'+(x+100*sign)+' '+(y+48)+'H290V158';
      line(g,lead,.9,1.8);pulse(g,lead);
      for(let k=0;k<5;k++){
        const sx=x+sign*(k-2)*9;
        const sy=y+32;
        line(g,'M'+sx+' '+sy+'V'+(220+k*7)+'l'+(sign*26)+' 26H'+(290-sign*(16+k*10))+'v-31',.65);
        circle(g,sx,sy,2);circle(g,290-sign*(16+k*10),215+k*7,2.2);
      }
      add(g,'rect',{x:x-31,y:y-31,width:62,height:62,rx:10,fill:'#230f1b','stroke-width':1.7});
      label(g,x,y+7,buttons[i].dataset.symbol);dot(g,x+32*sign,y+16,3);
    });
    const chip=add(svg,'g',{stroke:'#ff999b',fill:'#2a101c'});
    for(let k=0;k<5;k++)add(chip,'rect',{x:226+7*k,y:107+7*k,width:128-14*k,height:104-14*k,rx:10-k,opacity:.85});
    label(chip,290,166,'OS');dot(chip,290,108);
  } else if(domain==='icce'){
    // Overlapping fields of access.
    const centers=[[218,193],[290,117],[362,193]];
    groups.forEach((g,i)=>{
      const [cx,cy]=centers[i];
      for(let j=0;j<21;j++){
        wave(g,112,t=>{
          const a=t*tau,r=98+Math.cos(3*a+j*.1)*10;
          return [cx+r*Math.cos(a+.023*j)*(1-j*.013),cy+r*Math.sin(a+.023*j)];
        },.22+j*.019,1);
      }
      dot(g,cx,cy);label(g,cx,cy+29,'0'+(i+1));
      line(g,'M'+cx+' '+cy+'L290 168',.7,1.5);
    });
    dot(svg,290,168,7);
  } else if(domain==='isce'){
    // Paired helices, with three selectable correspondences.
    const f=(t,j,k=0)=>[43+494*t,160+(88+k)*Math.sin(t*tau*1.5+(j?Math.PI:0)+k*.017)];
    for(let j=0;j<2;j++)for(let k=-10;k<=10;k++)
      wave(under,90,t=>f(t,j,k*1.3),.5,1.1);
    groups.forEach((g,i)=>{
      for(let k=1;k<24;k++){
        const t=(i+k/24)/3;
        line(g,'M'+f(t,0).join(' ')+'L'+f(t,1).join(' '),.25+.65*Math.sin(Math.PI*k/24),1.2);
      }
      const [x]=(f((i+.5)/3,0));
      dot(g,x,72);dot(g,x,248);label(g,x,44,buttons[i].dataset.symbol);
      for(let j=0;j<2;j++)wave(g,56,t=>f((t+i)/3,j),1,2);
    });
  } else if(domain==='sipe'){
    // Separate channels with a common observation window.
    for(let k=0;k<29;k++)line(under,'M'+(66+k*16)+' 27v266',.21,.65);
    add(under,'rect',{x:250,y:17,width:108,height:282,fill:'currentColor','fill-opacity':.07,stroke:'currentColor','stroke-dasharray':'3 5'});
    groups.forEach((g,i)=>{
      const y=72+i*88;
      label(g,36,y+6,buttons[i].dataset.symbol);
      line(g,'M66 '+y+'H524',.54,1,{'stroke-dasharray':'4 6'});
      const f=(t,k)=>{
        const x=66+t*458,dx=x-300;
        const a=i===0?Math.sin(t*29):i===1?Math.sin(t*61)*Math.cos(t*11):Math.sin(t*22)*Math.sin(t*37);
        return [x,y+(.21+.85*Math.exp(-(dx**2)/5900))*(28+k)*a+k*.6];
      };
      for(let k=-9;k<=9;k++)wave(g,220,t=>f(t,k),k===0?1:.45,k===0?2:.8);
      dot(g,...f(238/458,0),4);
    });
  } else {
    // Observation boundary and samples outside the current classification.
    for(let r=38;r<=135;r+=32)circle(under,290,160,r,.66);
    for(let k=0;k<96;k++) {
      const a=tau*k/96, c=Math.cos(a),s=Math.sin(a),r=k%4?141:147;
      line(under,'M'+(290+c*136)+' '+(160+s*136)+'L'+(290+c*r)+' '+(160+s*r),.76);
    }
    groups.forEach((g,i)=>{
      const a=tau*i/3-1.05;
      for(let k=0;k<19;k++){
        const angle=a+(k-9)*.065,r=132-k%3;
        line(g,'M290 160L'+(290+r*Math.cos(angle))+' '+(160+r*Math.sin(angle)),k/27,.95);
      }
      for(let k=0;k<9;k++){
        const angle=a+Math.sin(k*4)*.82,r=36+(k*47)%101;
        const x=290+r*Math.cos(angle),y=160+r*Math.sin(angle);
        if(k%4===0)dot(g,x,y,3.5);else circle(g,x,y,2.5,.85);
      }
      label(g,[470,470,97][i],[69,265,166][i],'0'+(i+1));
    });
    dot(svg,290,160,5);
  }
  const examples = [...host.querySelectorAll('.study-reading')];
  function show(i) {
    buttons.forEach((button,k)=>{
      button.setAttribute('aria-pressed', String(i===k));
      groups[k].classList.toggle('lit',k===i);
      examples[k].hidden = k!==i;
    });
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>show(i)));
  show(0);
  host.classList.add('drawn');
  const links = [...document.querySelectorAll('.study-index a')];
  const sections = links.map(a=>document.querySelector(a.hash));
  let queued=false, previous;
  function track() {
    queued=false;
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight-2;
    const next = end ? links.length-1 : sections.reduce((cur,s,i)=>s.getBoundingClientRect().top<=innerHeight*.31 ? i : cur,0);
    if (previous===next) return;
    previous=next;
    const item=links[next], list=item.parentElement;
    if (list.scrollHeight > list.clientHeight) {
      const top=item.offsetTop;
      if (top < list.scrollTop || top + item.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop=top-list.clientHeight/2;
      }
    }
    links.forEach((link,i)=>i===next?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(track)}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('load',schedule);
  track();
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    host.classList.toggle('paused',!entry.isIntersecting);
  }).observe(host);
})();
