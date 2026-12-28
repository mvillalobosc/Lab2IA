(function(){
'use strict';
async function copy(text,ok,cb){
 try{await navigator.clipboard.writeText(text);cb(ok);return}catch{}
 const e=document.createElement('textarea');e.style='position:fixed;opacity:0';e.value=text;document.body.append(e);e.select();
 let done=false;try{done=document.execCommand('copy')}catch{}e.remove();
 if(done)cb(ok);else window.prompt(PFCases.pick(document.documentElement.lang,'Copiar','Copy','Copiar'),text);
}
function lang(){try{return ['es','en','pt'].includes(localStorage.getItem('pf_lang'))?localStorage.getItem('pf_lang'):'es'}catch{return 'es'}}
window.PFUI={copy,lang};
const parent=document.getElementById('steps');
if(!parent)return;
const update=()=>{
 document.querySelectorAll('.helpbtn').forEach(b=>{if(b.textContent.trim())b.setAttribute('aria-label',b.textContent.trim())});
 const on=parent.querySelector('.on');
 if(!on)return;
 on.setAttribute('aria-current','step');
 if(on.offsetLeft+on.offsetWidth-parent.scrollLeft>parent.clientWidth||on.offsetLeft<parent.scrollLeft)parent.scrollLeft=on.offsetLeft-(parent.clientWidth-on.offsetWidth)/2;
};
new MutationObserver(update).observe(parent,{childList:true});
addEventListener('resize',update);
const ls=document.querySelector('#langs');
new MutationObserver(()=>ls.querySelectorAll('button.lang').forEach(b=>{
 const code=b.getAttribute('lang')||['es','en','pt'][Array.from(ls.querySelectorAll('.lang')).indexOf(b)];
 if(b.textContent!==code.toUpperCase())b.textContent=code.toUpperCase();
 b.setAttribute('aria-pressed',String(b.classList.contains('on')));
})).observe(ls,{childList:true});
let first=true;
document.addEventListener('pf:inference-ready',e=>{
 const l=e.detail.lang, root=document.querySelector('#main .wrap');
 if(!root)return;
 const choose=(k,view)=>{
   PFEditor.loadExample(PFCases.data(k,l));
   if(view==='chars'){
     document.querySelector('#mx-view [data-v=chars]')?.click();
     document.querySelector('.viewbar')?.scrollIntoView({block:'start'});
   }
 };
 const h=root.querySelector('.vh');
 if(h){h.className='matrix-title';h.innerHTML=`<small class="eyebrow">${I18N_HUB[l].m1Name}</small>${I18N_INF[l].mx_h}`}
 root.insertAdjacentHTML('beforeend',PFCases.shelf(l));
 PFCases.wire(root,l,'matrix',choose);
 document.querySelector('#ex').onclick=()=>{root.querySelector('.spec-controls input').focus();root.querySelector('.pf-shelf').scrollIntoView({block:'start'})};
 if(first){
  first=false;const k=new URLSearchParams(location.search).get('example');
  if(PFCases.get(k))queueMicrotask(()=>choose(k,new URLSearchParams(location.search).get('view')));
 }
});
})();
