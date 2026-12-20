const $=s=>document.querySelector(s),modal=$('dialog'),entries=JSON.parse($('#records').textContent);
function openNote(n){
 const item=entries[n];$('#key').textContent=item.key;$('#subject').textContent=item.label;$('#origin').textContent=item.brief;
 const base=entries[0];
 $('#more').open=false;
 $('#reason').textContent=item.reason||'';
 $('#writing').textContent=item.writing||base.writing;
 $('#extra').textContent=[item.edit,item.history].filter(Boolean).join(' ');
 $('#decision').textContent='归属　'+(item.verify||base.verify)+'\n立场　'+(item.stance||base.stance)+'\n本版文字　'+base.wording;
 const ref=$('.ref');ref.replaceChildren();if(item.url){let a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='查阅《资本论》原文 ↗';ref.appendChild(a)}
 modal.showModal();modal.scrollTop=0
}
document.querySelectorAll('[data-entry]').forEach(e=>e.addEventListener('click',()=>openNote(+e.dataset.entry)));
$('.close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target!==modal)return;const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()};
function mode(off){document.body.classList.toggle('hide',off);$('#mode').textContent=off?'显示上标':'隐藏上标';$('#mode').setAttribute('aria-pressed',String(off))}
try{mode(sessionStorage.getItem('intreStatementHide')==='1')}catch{}
$('#mode').onclick=()=>{let off=!document.body.classList.contains('hide');mode(off);try{sessionStorage.setItem('intreStatementHide',off?'1':'0')}catch{}};
const nav=$('nav'),current=$('[aria-current]');if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=current.offsetLeft-nav.clientWidth/2+current.offsetWidth/2;
function progress(){let h=document.documentElement.scrollHeight-innerHeight;$('#bar').style.width=(h>0?Math.min(100,100*scrollY/h):100)+'%'}
addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);progress();
