/* Quick inspection of the actual stored topology, independent of the clustering workflow. */
(() => {
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 function put(parent,name,attributes,text){
  const n=document.createElementNS(NS,name);
  for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);
  if(text!=null)n.textContent=text;
  parent.append(n);
  return n;
 }
 function open(key,lang,reference=false){
  const t=(...a)=>PFCases.pick(lang,...a);
  const c=PFCases.get(key), data=PFCases.data(key,lang);
  const focus=PFCases.focal(data);
  const nwks=reference?PFImport.trees(PFSamples[c.source||key].reference,data.taxa,lang):data.newicks;
  const parsed=nwks.map(nw=>parseNewick(nw));
  const skip=new Set(findConsensusTrees(parsed,data.taxa));
  const trees=parsed.filter((n,i)=>!skip.has(i));
  if(!trees.length||trees.length!==(reference?1:c.tr))throw Error(c.name+' · '+t('Faltan árboles','Missing trees','Faltam árvores'));
  const d=document.createElement('dialog');
  d.className='pf-dialog quick-tree';
  d.setAttribute('aria-label',t('Árboles de ','Trees for ','Árvores de ')+c.name);
  d.innerHTML=`<section>
   <div class="quick-head">
    <div><p class="eyebrow">${reference?t('Árbol depositado · ','Deposited tree · ','Árvore depositada · '):''}${c.ref} · ${c.nt} ${t('taxones','taxa','táxons')}</p><h2>${PFCases.title(c,lang)}</h2></div>
    <button class="close-pf" type="button" aria-label="${t('Cerrar','Close','Fechar')}">×</button>
   </div>
   <div class="quick-controls">
    <div class="tree-pages">
     ${trees.length>1?`<button type="button" class="prev-tree" aria-label="${t('Anterior','Previous','Anterior')}">‹</button>
      <select aria-label="${t('Árbol','Tree','Árvore')}">${trees.map((_,i)=>`<option value="${i}">${t('Árbol','Tree','Árvore')} ${i+1} / ${trees.length}</option>`).join('')}</select>
      <button type="button" class="next-tree" aria-label="${t('Siguiente','Next','Seguinte')}">›</button>`:`<b>${reference?'MorphWWilaru':t('Árbol único','Single tree','Árvore única')}</b>`}
    </div>
    <button type="button" class="locate-tree">◎ ${t('Ubicar taxón','Locate taxon','Localizar táxon')}</button>
   </div>
   <div class="quick-scroll" tabindex="0"></div>
   <div class="tree-foot"><span>${t('Cladograma sin escala temporal','Cladogram without a time scale','Cladograma sem escala temporal')}</span><button type="button" class="tree-back">${t('Volver a la ficha','Back to profile','Voltar à ficha')}</button></div>
  </section>`;
  const q=s=>d.querySelector(s);
  document.body.append(d);
  d.onclose=()=>d.remove();
  d.onclick=e=>{if(e.target===d)d.close()};
  q('.tree-back').onclick=q('.close-pf').onclick=()=>d.close();
  d.showModal();
  const box=q('.quick-scroll'),select=q('select');
  let pos=0,target;
  function center(){
   box.scrollTop=target.y-box.clientHeight/2;
   box.scrollLeft=Math.max(0,target.x-box.clientWidth*.4);
  }
  function draw(i){
   pos=(i+trees.length)%trees.length;
   if(select)select.value=pos;
   const root=trees[pos], terminals=[];
   let depth=1;
   function measure(n,l){
    n.level=l;
    if(!n.children.length){
     n.y=18+terminals.length*24;
     terminals.push(n);
     depth=Math.max(depth,l);
     if(n.name===focus)target=n;
     return;
    }
    n.children.forEach(child=>measure(child,l+1));
    n.y=(n.children[0].y+n.children[n.children.length-1].y)/2;
   }
   measure(root,0);
   const right=Math.max(195,Math.min(470,box.clientWidth*.53),depth*8);
   const fmt=n=>n.name.replaceAll('_',' ');
   const width=Math.max(box.clientWidth-1,right+Math.max(...terminals.map(n=>fmt(n).length))*7.5+40);
   const height=terminals.length*24+12;
   box.replaceChildren();
   const svg=put(box,'svg',{width,height,'aria-label':c.name+' · '+(pos+1)+' / '+trees.length});
   put(svg,'rect',{x:1,y:target.y-11,width:width-3,height:22,rx:5,fill:'#d5f0e2'});
   function branch(n,parent){
    const internal=n.children.length>0, active=!internal&&n.name===focus;
    n.x=internal?15+(right-15)*n.level/depth:right;
    if(parent)put(svg,'path',{d:`M${parent.x} ${n.y}H${n.x}`,stroke:active?'#11644d':'#759787','stroke-width':active?2.5:1.2});
    if(internal){
     put(svg,'path',{d:`M${n.x} ${n.children[0].y}V${n.children[n.children.length-1].y}`,stroke:'#759787','stroke-width':1.2});
     n.children.forEach(child=>branch(child,n));
    }else{
     put(svg,'circle',{cx:n.x,cy:n.y,r:active?4:2.6,fill:active?'#11644d':'#759787'});
     put(svg,'text',{x:n.x+10,y:n.y+4.5,class:'tlabel'+(active?' tree-target':''),'data-name':n.name,fill:active?'#0b4d3c':'#263f34','font-size':13,'font-style':'italic','font-weight':active?750:400},fmt(n));
    }
   }
   branch(root,null);
   PFCases.treeLinks(box,data,lang);
   const label=box.querySelector('.tree-target');
   if(label.dataset.read===key){
    label.removeAttribute('data-read');
    label.onclick=()=>d.close();
    label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();d.close()}};
   }
   center();
  }
  q('.locate-tree').onclick=center;
  if(select){
    q('.prev-tree').onclick=()=>draw(pos-1);
    q('.next-tree').onclick=()=>draw(pos+1);
    select.onchange=()=>draw(+select.value);
  }
  draw(0);
 }
 window.PFViewer={open};
})();
