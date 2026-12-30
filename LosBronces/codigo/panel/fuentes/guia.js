function mapaFauna(extras,plates){
'use strict'
const root=document.getElementById('af-guia'),datos=window.BIO,lang=document.getElementById('idioma');
if(!root||!datos||document.getElementById('mapocho-fauna'))return;
const section=document.createElement('div');section.id='mapocho-fauna';section.className='lb-blq';section.setAttribute('translate','no');root.prepend(section);
const t=(es,en,pt)=>({en,pt})[lang?.value]||es;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;');
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const get=q=>section.querySelector(q);
const ix=new Map();
const names={ 'sarconesiosis magellanica':'sarconesiopsis magellanica','turdus falklandii':'turdus falcklandii','tachycineta meyeni':'tachycineta leucopyga','agelaius thilius':'agelasticus thilius','sturnella loyca':'leistes loyca','anas cyanoptera':'spatula cyanoptera','canis lupus familiaris':'canis familiaris','equus ferus caballus':'equus caballus','scytalopus magellanicus fuscus':'scytalopus fuscus' };
// Solo equivalencias del inventario, nunca usar el nombre común como identificador.
const canon=new Map(datos.taxa.map(r=>[norm(r.n),r.n]));
for(const r of datos.taxa)if(r.alias)names[norm(r.alias)]=norm(r.n);
function add(n,c,g,refs,rank,alias){
 let key=norm(n).replace(/\u200b/g,'').replace(/ indet\.?$/,'').replace(/sp\. (\d)/,'sp.$1');
 key=names[key]||key;
 if(!key)return;
 if(g==='algae')g='plant';
 if(!['bird','fish','mammal','amph','reptile','insect','invert','shell','plant'].includes(g))g='invert';
 if(!ix.has(key))ix.set(key,{n:canon.get(key)||n,c,g,refs:[],rank,terms:[]});
 const r=ix.get(key);
 if(!r.c)r.c=c;
 if(!r.rank)r.rank=rank;
 r.terms.push(n,c,alias);
 for(const ref of refs){
  const same=r.refs.find(a=>a.url===ref.url&&a.zone===ref.zone&&(!ref.original?a.place===ref.place&&a.year===ref.year:true));
  if(!same)r.refs.push(ref);
  else if(ref.original&&ref.place&&!same.place.includes(ref.place))same.place=[same.place,ref.place].filter(Boolean).join(' · ');
 }
}
for(let [n,c,g,src,rank,other] of extras.rows)add(n,c,g,src.map(k=>{let [zone,place,year,label,url,type]=extras.sources[k];return {zone,place,year,label,url:extras.urls[url],type}}),rank,other);
for(let r of datos.taxa){
 const ref=[];
 for(let key of r.s||[]){
 let rec=datos.refs[key];if(!rec)continue;
 let [label,url]=rec,zone=/^r\d/.test(key)||['vit','mma','paper'].includes(key)?'R':
  /^e\d/.test(key)||['plan','marsh'].includes(key)?'E':
  ['shorebird','beach','bay','rock','ecim','book','kelp','grazers'].includes(key)||r.locality?'C':r.z;
 const place=(zone==='R'?(r.p||[]).map(i=>datos.stations[i-1]?.name).filter(Boolean).join(' · '):r.locality)||'';
 ref.push({zone,place,label,url,year:'',type:'',original:true})
 }
 add(r.n,r.c,r.g,ref,/\bsp\.|\bindet\.|\bspp\./.test(r.n)?'group':'',[r.order,r.alias].join(' '));
}
const records=[...ix.values()];
const tipos=()=>({
 'Pesca recreativa':t('Pesca recreativa','Recreational fishing','Pesca recreativa'),
 'Registro en terreno':t('Registro en terreno','Field observation','Observação em campo'),
 'Referencia bibliográfica':t('Referencia bibliográfica','Literature reference','Referência bibliográfica'),
 'Cámaras trampa':t('Cámaras trampa','Camera traps','Armadilhas fotográficas'),
 'Revisión de eBird':t('Revisión de eBird','eBird review','Revisão do eBird'),
 'Antecedente bibliográfico':t('Antecedente bibliográfico','Literature record','Registro bibliográfico'),
 'Muestreo del estudio':t('Muestreo del estudio','Field survey','Amostragem do estudo'),
 'Antecedente regional':t('Antecedente regional','Regional reference','Referência regional'),
 'Estudio de la reserva':t('Estudio de la reserva','Reserve survey','Estudo da reserva'),
 'Guía de la reserva':t('Guía de la reserva','Reserve guide','Guia da reserva')
});
const sel={category:'',zone:'',query:'',current:0,page:0};
const groups=()=>({bird:t('Aves','Birds','Aves'),fish:t('Peces','Fish','Peixes'),mammal:t('Mamíferos','Mammals','Mamíferos'),amph:t('Anfibios','Amphibians','Anfíbios'),reptile:t('Reptiles','Reptiles','Répteis'),insect:t('Insectos','Insects','Insetos'),invert:t('Otros invertebrados','Other invertebrates','Outros invertebrados'),shell:t('Mariscos','Shellfish','Mariscos'),plant:t('Plantas y algas','Plants and algae','Plantas e algas')});
const zoneNames=()=>({R:t('Río Mapocho','Mapocho River','Rio Mapocho'),T:t('Precordillera y cabeceras','Foothills and headwaters','Pré-cordilheira e cabeceiras'),M:t('Maipo y afluentes','Maipo and tributaries','Maipo e afluentes'),E:t('Humedal y estuario','Wetland and estuary','Área úmida e estuário'),C:t('Costa y mar','Coast and sea','Litoral e mar')});
const link=(url,label)=>/^https?:\/\//.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:esc(label);
const visibles=x=>x.refs.filter(r=>!sel.zone||r.zone.includes(sel.zone));
const matches=()=>records.map((x,i)=>({x,i})).filter(({x})=>(!sel.category||x.g===sel.category)&&visibles(x).length&&(!sel.query||norm([x.n,x.c,x.terms.join(' '),groups()[x.g],...visibles(x).map(r=>[r.place,r.label,r.year].join(' '))].join(' ')).includes(norm(sel.query))));
function update(){
 let hits=matches(),len=hits.length,per=8;sel.page=Math.min(sel.page,Math.max(0,Math.ceil(len/per)-1));
 let part=hits.slice(sel.page*per,(sel.page+1)*per);
 if(!part.some(({i})=>i===sel.current))sel.current=part[0]?.i??-1;
 let x=records[sel.current];
 const gs=groups(),zs=zoneNames();
 for(const b of section.querySelectorAll('[data-fgroup]'))b.setAttribute('aria-pressed',String(sel.category===b.dataset.fgroup));
 get('.fa-total').textContent=len?`${sel.page*per+1}–${sel.page*per+part.length} ${t('de','of','de')} ${len}`:t('Sin coincidencias','No matching names','Sem resultados');
 get('.fa-csv').disabled=!len;
 get('.fa-prev').disabled=sel.page===0;get('.fa-next').disabled=(sel.page+1)*per>=len;
 get('.fa-list').innerHTML=part.map(({x:r,i})=>`<button type="button" data-find="${i}" aria-pressed="${i===sel.current}">${window.FotosCuenca.mini(r.n)}<span>${esc(r.c||r.n)}</span><small>${esc(r.c?r.n:gs[r.g])}</small></button>`).join('');
 if(matchMedia('(max-width:720px)').matches){
   const lista=get('.fa-list'),actual=lista.querySelector('[aria-pressed=true]');
   if(actual)lista.scrollLeft+=actual.getBoundingClientRect().left-lista.getBoundingClientRect().left-(lista.clientWidth-actual.offsetWidth)/2;
 }
 const detail=get('.fa-detail');
 if(!x&&sel.zone==='R'&&/truch|trout|trut/.test(norm(sel.query))){
   detail.innerHTML='<p>'+t('Hay un antecedente histórico de pesca de truchas en el Mapocho sin identificación de especie. Selecciona todos los sectores para consultar las fichas del Maipo y la precordillera.','A historical reference to trout fishing in the Mapocho gives no species. Select all areas to see Maipo and foothill records.','Uma referência histórica à pesca de trutas no Mapocho não informa a espécie. Selecione todos os setores para ver as fichas do Maipo e da pré-cordilheira.')+' '+link(extras.historia.url,extras.historia.label)+'</p>';return
 }
 if(!x){detail.innerHTML='<p>'+t('Prueba otro nombre o quita los filtros.','Try another name or clear filters.','Tente outro nome ou remova os filtros.')+'</p>';return}
 let rank=x.rank==='fam'?t('Familia','Family','Família'):x.rank==='morph'?t('Morfotipo','Morphotype','Morfotipo'):x.rank==='group'?t('Grupo','Group','Grupo'):x.rank==='sub'?t('Subespecie','Subspecies','Subespécie'):'';
 let caption=x.n==='Salmo trutta'?t('La campaña de 2023 registró un ejemplar en Las Melosas, aguas arriba de la confluencia con el Mapocho. El antecedente del Molina proviene de pesca recreativa.','One fish was recorded at Las Melosas in 2023, upstream of the Mapocho confluence. The Molina reference is from recreational fishing.','Um exemplar foi registrado em Las Melosas em 2023, a montante da confluência com o Mapocho. A referência do Molina é de pesca recreativa.'):x.n==='Oncorhynchus mykiss'?t('El estudio de 2012 reporta una captura en el Maipo alto. La tesis menciona su distribución precordillerana.','The 2012 survey records an upper Maipo catch. The thesis discusses foothill distribution.','O estudo de 2012 registrou uma captura no alto Maipo. A tese discute sua distribuição pré-cordilheirana.'):x.n==='Percichthys trucha'?t('La perca trucha es un pez nativo distinto de las truchas café y arcoíris.','This native perch is distinct from brown and rainbow trout.','Essa perca nativa é diferente da truta-marrom e da truta-arco-íris.'):'';
 let refs=visibles(x);
 if(sel.zone&&['Salmo trutta','Oncorhynchus mykiss'].includes(x.n))caption='';
 let listing=refs.map(r=>`<li><strong>${esc(r.place||r.zone.split('').map(k=>zs[k]||'').filter(Boolean).join(' · '))}</strong>${r.year?' · '+esc(r.year):''}<br><small>${r.type?esc(tipos()[r.type]||r.type)+' · ':''}${link(r.url,r.label)}</small></li>`).join('');
 detail.innerHTML=`<div class="fa-over">${gs[x.g]}${rank?' · '+rank:''}</div><h3>${esc(x.c||x.n)}</h3>${x.c?`<em>${esc(x.n)}</em>`:''}${window.FotosCuenca.figura(x.n)}${caption?`<p>${caption}</p>`:''}<ul>${listing}</ul>${['Salmo trutta','Oncorhynchus mykiss'].includes(x.n)?'<p class="fa-note">'+t('En el Mapocho hay un antecedente histórico de pesca de truchas. No identifica la especie ni el tramo.','A historical account of trout fishing in the Mapocho specifies neither species nor reach.','Um relato histórico de pesca de trutas no Mapocho não identifica a espécie nem o trecho.')+' '+link(extras.historia.url,extras.historia.label)+'</p>':''}`;
}
function draw(){
 const gs=groups(),zs=zoneNames(),cnt=records.filter(x=>x.g!=='plant').length;
 section.innerHTML=`<div class="fa-top"><div><div class="fa-over">${t('Guía de campo','Field guide','Guia de campo')} · Mapocho / Maipo</div><h3>${t('Seres vivos de la cuenca','Life in the basin','Seres vivos da bacia')}</h3></div><div class="fa-actions"><button class="fa-csv" type="button">↓ CSV</button><button type="button" class="fa-reset">${t('Ver todo','Show all','Ver tudo')}</button></div></div>
 <p>${t(`${cnt} fichas de fauna y ${records.length-cnt} de plantas y algas. Incluyen familias y grupos sin identificación de especie. La presencia en la cuenca no confirma daño por el derrame.`,`${cnt} animal and ${records.length-cnt} plant and algae entries, including families and unidentified groups. Presence alone cannot establish spill impacts.`,`${cnt} fichas de fauna e ${records.length-cnt} de plantas e algas. Incluem famílias e grupos sem espécie identificada. A presença não comprova dano pelo derramamento.`)}</p>
 <div class="fa-grid">${Object.keys(gs).map((k,i)=>`<button type="button" data-fgroup="${k}"><i style="background-position:${(i%3)*50}% ${Math.floor(i/3)*50}%" aria-hidden="true"></i><span>${gs[k]}</span><small>${records.filter(x=>x.g===k).length}</small></button>`).join('')}</div>
 <div class="fa-tools"><input type="search" aria-label="${t('Nombre o lugar','Name or place','Nome ou local')}" placeholder="${t('Buscar trucha, bagrecito, El Monte…','Search names and places…','Buscar nomes e locais…')}"><select aria-label="${t('Sector','Area','Setor')}"><option value="">${t('Todos los sectores','All areas','Todos os setores')}</option>${Object.entries(zs).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
 <div class="fa-body"><div><div class="fa-nav"><button class="fa-prev" type="button" aria-label="${t('Anterior','Previous','Anterior')}">←</button><span class="fa-total" aria-live="polite"></span><button type="button" class="fa-next" aria-label="${t('Siguiente','Next','Seguinte')}">→</button></div><div class="fa-list"></div></div><article class="fa-detail" aria-live="polite"></article></div>
 <div class="fa-foot">${t('Las imágenes ilustran los organismos. Las marcadas «Ejemplo del grupo» muestran un organismo de referencia y no identifican la especie observada en la cuenca.','Images illustrate the organisms. Those marked “Group example” do not identify the species observed in the basin.','As imagens ilustram os organismos. As marcadas «Exemplo do grupo» não identificam a espécie observada na bacia.')} <button type="button" data-go-cases>${t('Ver reportes','View reports','Ver relatos')} ↓</button></div>${window.FotosCuenca.notas()}`;
 get('input').value=sel.query;get('select').value=sel.zone;
 get('input').oninput=e=>{sel.query=e.target.value;sel.page=0;sel.current=-1;update()};
 get('select').onchange=e=>{sel.zone=e.target.value;sel.page=0;sel.current=-1;update()};
 update()
}
section.addEventListener('click',ev=>{
 let b=ev.target.closest('button');if(!b||!section.contains(b)||b.hasAttribute('data-ver-foto'))return;
 if(b.hasAttribute('data-fc-lic')){window.FotosCuenca.descargar();return}
 if(b.classList.contains('fa-csv')){
   const rows=matches().flatMap(({x})=>visibles(x).map(r=>({taxon:x.n,nombre:x.c,grupo:groups()[x.g],sector:r.zone.split('').map(k=>zoneNames()[k]).join(' · '),lugar:r.place,periodo:r.year,tipo:r.type,fuente:r.label,url:r.url})));
   if(rows.length)window.bajarCSV('guia_cuenca',rows);
   return
 }
 if(b.hasAttribute('data-go-cases')){window.panelNavigate('af-registros',true,true);return}
 if(b.hasAttribute('data-find')){sel.current=+b.dataset.find;update();get('[data-find="'+sel.current+'"]')?.focus({preventScroll:true});
  if(matchMedia('(max-width:720px)').matches&&ev.detail)get('.fa-nav').scrollIntoView({block:'start'});
  return}
 if(b.classList.contains('fa-reset')){Object.assign(sel,{query:'',category:'',zone:'',current:0,page:0});draw();get('input').focus({preventScroll:true});return}
 if(b.hasAttribute('data-fgroup')){sel.category=sel.category===b.dataset.fgroup?'':b.dataset.fgroup;sel.page=0;sel.query='';get('input').value='';sel.current=-1}
 if(b.classList.contains('fa-prev'))sel.page=Math.max(0,sel.page-1);
 if(b.classList.contains('fa-next'))sel.page++;
 update();
 if(b.hasAttribute('data-fgroup')&&matchMedia('(max-width:720px)').matches&&ev.detail)get('.fa-tools').scrollIntoView({block:'start'});
});
window.FichaGuia={
 vista:()=>({especie:records[sel.current]?.n,sector:sel.zone,grupo:sel.category}),
 abrir:({especie,sector,grupo})=>{
  const i=records.findIndex(r=>r.n===especie);if(i<0)return;
  sel.category=grupo===records[i].g?grupo:'';
  sel.zone=Object.hasOwn(zoneNames(),sector)&&records[i].refs.some(r=>r.zone.includes(sector))?sector:'';
  sel.query='';sel.current=i;sel.page=Math.floor(matches().findIndex(h=>h.i===i)/8);draw()
 }
};
section.style.setProperty('--fg-plates','url("'+plates+'")');lang?.addEventListener('change',draw);draw()
}
mapaFauna(/*GUIA_CUENCA*/null,'assets/grupos.webp');
