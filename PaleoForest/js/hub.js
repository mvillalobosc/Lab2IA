(function(){
'use strict';
const $=s=>document.querySelector(s);
let lang='es';try{lang=localStorage.getItem('pf_lang')||'es'}catch{}
if(!['en','pt','es'].includes(lang))lang='es';
const t=(...a)=>PFCases.pick(lang,...a);
const icon=body=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const arrow=icon('<path d="M4 12h16m-6-6 6 6-6 6"/>');
const book=icon('<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>');
const help=icon('<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.3c-1 .8-2 1-2 2.7m0 2.7h.01"/>');
const globe=icon('<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>');
function diagram(i){
 let g='';
 if(i===1){
  g='<path d="M4 79h13V34h19M17 79v45h40M36 14v41m0-41h30M36 55h21M57 99v50m0-50h9M57 149h9M36 34h-1M57 43v24m0-24h9M57 67h9M57 124h9" fill="none" stroke="#377567" stroke-width="1.9"/>';
  const rows=['01002','01210','102?0','1101?','11?12','20112'];
  [14,43,67,99,124,149].forEach((y,n)=>{
   g+=`<circle cx="66" cy="${y}" r="3" fill="#34715f"/>`;
   [...rows[n]].forEach((s,j)=>{
    const h=+s===1?'#b6d2c0': +s===2?'#4c8770':s==='?'?'#f7f5e9':'#e2ede5';
    g+=`<rect x="${76+j*22}" y="${y-10}" width="19" height="20" rx="3" fill="${h}"/><text x="${85.5+j*22}" y="${y+4.3}" font-size="13" font-family="monospace" fill="${s==='2'?'white':'#326657'}" text-anchor="middle">${s}</text>`
   });
  });
 }else{
  g='<path d="M8 77H182M98 5V157" stroke="#d3c1ab" stroke-dasharray="3 4"/>';
  let n=83;const r=()=>((n=n*16807%2147483647)/2147483647);
  for(const [x,y,a,b,col] of [[59,46,51,-24,'#478477'],[144,69,47,46,'#cf773e'],[69,122,50,13,'#ba9437']]){
   g+=`<g transform="translate(${x},${y}) rotate(${b})" fill="${col}"><ellipse rx="${a}" ry="26" fill-opacity=".085" stroke="${col}" stroke-width="1.2" stroke-opacity=".8"/>`;
   for(let j=0;j<24;j++){
    const th=r()*2*Math.PI, rad=Math.sqrt(r())*.93;
    const cx=Math.cos(th)*rad*a,cy=Math.sin(th)*rad*25;
    if(Math.hypot(cx,cy)>7)g+=`<circle cx="${cx}" cy="${cy}" r="${2.1+r()*1.6}" opacity="${.56+.43*r()}"/>`;
   }
   g+=`<circle r="6" stroke="#fff" stroke-width="2"/></g>`;
  }
 }
 return `<svg class="diagram" aria-hidden="true" viewBox="0 0 196 164">${g}</svg>`;
}
function render(){
 const H=I18N_HUB[lang],L=I18N[lang];
 document.documentElement.lang=lang;
 $('#brand').innerHTML=logoSVG()+'<span class="pf-logo">PaleoForest</span><span class="uni">DIINF · USACH</span>';
 $('#langs').innerHTML=`<button class="toplink" id="guide">${help}<span>${t('Guía rápida','Quick guide','Guia rápido')}</span></button>
 <a href="#foot" class="toplink" id="refs">${book}<span>${t('Referencias','References','Referências')}</span></a>
 <label class="langselect">${globe}<select aria-label="${t('Idioma','Language','Idioma')}">${['es','en','pt'].map(l=>`<option value="${l}" ${l===lang?'selected':''}>${l.toUpperCase()}</option>`).join('')}</select></label>`;
 $('.langselect select').onchange=e=>{lang=e.target.value;try{localStorage.setItem('pf_lang',lang)}catch{}render()};
 document.querySelectorAll('.toplink').forEach(b=>b.setAttribute('aria-label',b.textContent.trim()));
 $('#guide').onclick=()=>{const d=document.createElement('dialog');d.className='pf-dialog';document.body.append(d);
  d.innerHTML=`<div class="pf-inner"><button class="close-pf" aria-label="${L.close||'Cerrar'}">×</button><h2>${t('Cómo empezar','Getting started','Como começar')}</h2>
   ${H.hubFlow.map(([a,b],i)=>`<div class="guide-line"><b>0${i+1} · ${a}</b><p>${b}</p></div>`).join('')}
   <p>${t('Puedes comenzar con una matriz TNT o NEXUS o con tus propios árboles. Para probar ambos módulos, elige una especie y abre su matriz. En Resultados, envía los árboles al segundo módulo.','Start with a TNT or NEXUS matrix or your own trees. To try both modules, choose a species and open its matrix. In Results, send the trees to the second module.','Comece com uma matriz TNT ou NEXUS ou com suas árvores. Para testar os dois módulos, selecione uma espécie e abra sua matriz. Em Resultados, envie as árvores ao segundo módulo.')}</p>
   <button class="btn" id="try" style="margin-top:20px">${t('Elegir una especie','Choose a species','Escolher uma espécie')} ${arrow}</button></div>`;
  d.onclose=()=>d.remove();d.querySelector('.close-pf').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};
  d.querySelector('#try').onclick=()=>{d.close();$('.spec-controls input').focus()};d.showModal()};
 const one=t('Edita una matriz de caracteres y busca los árboles más parsimoniosos.','Edit a character matrix and search for the most parsimonious trees.','Edite uma matriz de caracteres e busque as árvores mais parcimoniosas.');
 const two=t('Compara árboles, identifica grupos y explora su distribución en el tiempo.','Compare trees, identify clusters and explore their distribution through time.','Compare árvores, identifique grupos e explore sua distribuição no tempo.');
 const module=(i,h,desc,action,url)=>`<a href="${url}" class="portal p${i}"><div class="portal-text"><div class="modno">${t('Módulo','Module','Módulo')} 0${i}</div><h2>${h}</h2><p>${desc}</p><span class="go-mod">${action} ${arrow}</span></div>${diagram(i)}</a>`;
 $('#main').innerHTML=`<section class="atlas"><div class="atlas-art" aria-hidden="true"></div><div class="intro">
 <h1>${t('Filogenia <i>morfológica</i>','Morphological <i>phylogenetics</i>','Filogenia <i>morfológica</i>')}</h1>
 <p>${t('Explora el parentesco entre especies fósiles, desde la matriz de caracteres hasta el paisaje de árboles.','Explore relationships among fossil species, from a character matrix to a landscape of trees.','Explore o parentesco entre espécies fósseis, da matriz de caracteres à paisagem de árvores.')}</p></div></section>
 <div class="portals">${module(1,H.m1Name,one,t('Abrir inferencia','Open inference','Abrir inferência'),'inferencia.html')}
 ${module(2,H.m2Name,two,t('Explorar paisajes','Explore landscapes','Explorar paisagens'),'pipeline.html')}</div>
 ${PFCases.shelf(lang)}`;
 PFCases.wire($('#main'),lang);
 $('#foot').innerHTML=PFCite.footerHTML(lang);
 PFCite.wireFooter($('#foot'),txt=>PFUI.copy(txt,H.copied||L.copied||'✓',m=>{const e=document.createElement('div');e.className='pf-flash';e.textContent=m;document.body.append(e);setTimeout(()=>e.remove(),2200)}));
}
render();
})();
