(()=>{
const $=s=>document.querySelector(s),modal=$('#act-note'),entries=JSON.parse($('#records').textContent);
function openNote(n){
 const item=entries[n];$('#key').textContent=item.key;$('#subject').textContent=item.label;$('#origin').textContent=item.brief;
 const base=entries[0];
 $('#more').open=false;
 $('#reason').textContent=item.reason||'';
 $('#writing').textContent=item.writing||base.writing;
 $('#extra').textContent=[item.edit,item.history].filter(Boolean).join(' ');
 $('#decision').textContent='归属　'+(item.verify||base.verify)+'\n立场　'+(item.stance||base.stance)+'\n本版文字　'+(item.wording||base.wording);
 const ref=$('#act-note .ref');ref.replaceChildren();if(item.url){let a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=item.linkLabel?item.linkLabel+' ↗':'查阅《资本论》原文 ↗';ref.appendChild(a)}
 modal.showModal();modal.scrollTop=0
}
document.querySelectorAll('[data-entry]').forEach(e=>e.addEventListener('click',()=>openNote(+e.dataset.entry)));
$('#act-note .close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target!==modal)return;const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()};
function mode(off){document.body.classList.toggle('hide',off);$('#mode').textContent=off?'显示上标':'隐藏上标';$('#mode').setAttribute('aria-pressed',String(off))}
try{mode(sessionStorage.getItem('intreStatementHide')==='1')}catch{}
$('#mode').onclick=()=>{let off=!document.body.classList.contains('hide');mode(off);try{sessionStorage.setItem('intreStatementHide',off?'1':'0')}catch{}};
const menu=$('#statement-menu');
menu.addEventListener('click', e => {
 if(e.target.closest('a') && !e.ctrlKey && !e.metaKey && !e.shiftKey) menu.open=false;
});
menu.addEventListener('toggle', () => {
 if(!menu.open || innerWidth>760) return;
 const panel=menu.querySelector('.statement-list');
 const room=innerHeight-panel.getBoundingClientRect().bottom-14;
 if(room<0) window.scrollBy({top:-room,behavior:'instant'});
});
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}
});
})();
