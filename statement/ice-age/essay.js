const contentsMenu = document.querySelector('.rail details');
const compactView = matchMedia('(max-width:960px)');
function layoutContents(){contentsMenu.open = !compactView.matches}
layoutContents();
compactView.addEventListener('change',layoutContents);
contentsMenu.addEventListener('click',e=>{if(compactView.matches && e.target.closest('a')) contentsMenu.open=false});
const links = Array.from(document.querySelectorAll('.toc a'));
if (links.length) {
 const sections = links.map(a => document.querySelector(a.hash));
 function highlight() {
  let current = 0;
  sections.forEach((s,i) => {if(s && s.getBoundingClientRect().top < 150) current = i});
  links.forEach((a,i) => i === current ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
 }
 addEventListener('scroll',highlight,{passive:true});
 highlight();
}
