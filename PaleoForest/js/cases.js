/* Shared catalogue, in-memory sample loader & case selector. */
(function(){
'use strict';
const pick=(lang,es,en,pt)=>lang==='pt'?pt:lang==='en'?en:es;
const cases=[
 ['arackar','Arackar licanantay','Arackar_licanantay','Atacama','Rubilar-Rogers et al. (2021)','10.1016/j.cretres.2021.104802',88,405,96,88],
 ['stegouros','Stegouros elengassen','Stegouros_elengassen','Magallanes','Riguetti et al. (2022)','10.1038/s41598-022-15535-6',75,383,100,71],
 ['gonkoken','Gonkoken nanoi','Gonkoken_nanoi','Magallanes','Alarcón-Muñoz et al. (2023)','10.1126/sciadv.adg2456',77,365,6,77],
 ['chilesaurus','Chilesaurus diegosuarezi','Chilesaurus_diegosuarezi','Aysén','Novas et al. (2015)','10.1038/nature14307',62,412,100,0],
 ['burkesuchus','Burkesuchus mallingrandensis','Burkesuchus_mallingrandensis','Aysén','Novas et al. (2021)','10.1038/s41598-021-93994-z',111,448,100,111],
 ['stegouros-f','Stegouros elengassen','Stegouros_Frauenfelder','Magallanes','Frauenfelder et al. (2022)','10.3389/feart.2022.803505',66,190,100,58],
 ['atacamatitan','Atacamatitan chilensis','Atacamatitan_chilensis','Antofagasta','Rubilar-Rogers y Gutstein (2012)','10.54830/bmnhn.v61.2012.162',34,364,100,0],
 ['orretherium','Orretherium tzen','Orretherium_tzen','Magallanes','Martinelli et al. (2021)','10.1038/s41598-021-87245-4',59,321,36,0],
 ['aristonectes','Aristonectes quiriquinensis','Aristonectes_quiriquinensis','Biobío','Sachs et al. (2024)','10.3389/feart.2024.1341470',130,270,100,0],
 ['aristonectes-o','Aristonectes quiriquinensis','Aristonectes_Otero','Biobío','Otero et al. (2014)','10.1080/02724634.2013.780953',23,90,54,0],
 ['notiomastodon','Notiomastodon platensis','Notiomastodon_platensis','Centro y sur','Mothé et al. (2016)','10.1371/journal.pone.0147009',8,24,1,0],
 ['gondwananectes','Gondwananectes osvaldoi','Gondwananectes_osvaldoi','Antofagasta','Otero et al. (2026)','10.1002/spp2.70068',130,290,100,0],
 ['wunyelfia','Wunyelfia maulensis','Wunyelfia_maulensis','Maule','Otero y Soto-Acuña (2021)','10.1016/j.cretres.2020.104651',88,270,100,0],
 ['myobradypterygius','Myobradypterygius hauthali','Myobradypterygius_CPAP_2011_0019','Magallanes','Campos et al. (2024)','10.1016/j.cretres.2023.105818',54,130,100,0],
 ['kaikaifilu','Kaikaifilu hervei','Kaikaifilu_hervei','Antártica','Otero et al. (2017)','10.1016/j.cretres.2016.11.002',43,131,60,0]
].map(([key,name,path,region,ref,doi,nt,nc,tr,ages])=>({key,name,path,region,ref,doi,nt,nc,tr,ages}));
const get=k=>cases.find(d=>d.key===k);
const img=k=>`<span class="specimen ${k.split('-')[0]}" aria-hidden="true"></span>`;
function data(k,lang){
 const c=get(k);if(!c)return;
 if(k==='arackar') return structuredCopy(window.PF_DATA);
 const r=window.PFSamples[k];
 const mat=PFImport.matrix(r.tnt,lang), taxa=mat.taxa;
 const ages=r.csv?PFImport.ages(r.csv,taxa,lang):{};
 const newicks=PFImport.trees(r.nwk,taxa,lang);
 if(taxa.length!==c.nt || mat.nchar!==c.nc || newicks.length!==c.tr || Object.keys(ages).length!==c.ages) throw Error('Datos / Data · '+c.name);
 const name=c.name+(cases.filter(a=>a.name===c.name).length>1?' · '+c.ref.split(' ')[0]:'');
 return {...mat,polymorphs:r.polymorphs||{},name,key:k,ages,newicks,nTaxa:taxa.length,nTrees:newicks.length,group:c.ref,
    ...(r.run?{cfg:{...r.run.cfg,threads:1},run:r.run,parsRef:r.run.best,parsRefSrc:'PaleoForest'}:{})};
}
function structuredCopy(v){return JSON.parse(JSON.stringify(v))}
function list(l){
 return `<div class="casegrid">${cases.filter(c=>!c.key.includes('-')).map(c=>`<button class="casebox" data-case="${c.key}">${img(c.key)}<span class="caseword"><i>${c.name.replace(' ','<br>')}</i><small>${c.region}</small></span><span class="case-up">↗</span></button>`).join('')}</div>`;
}
function note(c,l){
 const t=(...a)=>pick(l,...a);
 const run=window.PFSamples?.[c.key]?.run;
 let msg='';
 if(c.key==='arackar') msg=t('Se excluye el consenso final de los 97 árboles. La matriz integrada conserva el ajuste de 24 caracteres ordenados del proyecto original (1322 pasos). El ccode del TNT de origen difiere.','The last of 97 trees is a consensus and is excluded. The built-in matrix retains the original project’s 24 ordered characters (1322 steps). The source TNT ccode differs.','O último dos 97 é um consenso e fica excluído. A matriz integrada mantém os 24 caracteres ordenados do projeto original (1322 passos). O ccode do TNT de origem é diferente.');
 if(c.key==='stegouros') msg=t('Matriz de Soto-Acuña ampliada con Jakapil. Se aplican los 21 caracteres ordenados del suplemento. La figura 5 indica 1267 pasos y la figura suplementaria 6 indica 1268.','Soto-Acuña matrix expanded with Jakapil. The 21 ordered characters follow the supplement. Figure 5 reports 1267 steps and supplementary figure 6 reports 1268.','Matriz de Soto-Acuña ampliada com Jakapil. Segue os 21 caracteres ordenados do suplemento. A figura 5 indica 1267 passos e a figura suplementar 6 indica 1268.');
 if(c.key==='stegouros-f') msg=t('Matriz de Soto-Acuña ampliada con SAMA P40536. Pesos iguales y caracteres no ordenados. El texto informa 693 pasos y la figura 8 indica 696.','Soto-Acuña matrix expanded with SAMA P40536. Equal weights, unordered characters. The text reports 693 steps and figure 8 reports 696.','Matriz de Soto-Acuña ampliada com SAMA P40536. Pesos iguais e caracteres não ordenados. O texto informa 693 passos e a figura 8 indica 696.');
 if(c.key==='gonkoken') msg=t('Matriz S1 y edades S8. Todos los caracteres tienen el mismo peso y son no ordenados. El artículo informa 1335 pasos, seis árboles sin colapsar y cuatro al colapsar ramas de longitud cero.','S1 matrix and S8 ages. Equal weights and unordered characters. The paper reports 1335 steps, six trees before collapsing zero-length branches and four afterwards.','Matriz S1 e idades S8. Pesos iguais e caracteres não ordenados. O artigo informa 1335 passos, seis árvores sem colapso e quatro após colapsar ramos de comprimento zero.');
 if(c.key==='atacamatitan') msg=t('Matriz de Curry Rogers (2005) modificada por Rubilar-Rogers (2008), transcrita del apéndice escaneado de su tesis doctoral. Pesos iguales y caracteres no ordenados. Atacamatitan tiene 28 de 364 caracteres codificados. El artículo de 2012 informa 100 árboles de 811 pasos en PAUP.','Curry Rogers (2005) matrix modified by Rubilar-Rogers (2008), transcribed from the scanned appendix of his doctoral thesis. Equal weights, unordered characters. Atacamatitan has 28 of 364 characters coded. The 2012 paper reports 100 trees of 811 steps in PAUP.','Matriz de Curry Rogers (2005) modificada por Rubilar-Rogers (2008), transcrita do apêndice digitalizado da sua tese de doutorado. Pesos iguais e caracteres não ordenados. Atacamatitan tem 28 de 364 caracteres codificados. O artigo de 2012 informa 100 árvores de 811 passos no PAUP.');
 if(c.key==='orretherium') msg=t('Matriz del suplemento 2 de Martinelli et al. (2021), que amplía la matriz de Rougier et al. Se aplican los 47 caracteres ordenados del ccode del archivo (el texto del artículo lista 48). El artículo informa 12 árboles de 1196 pasos en TNT tras colapsar ramas de longitud cero; sin colapsar se obtienen 36.','Supplementary Data 2 matrix of Martinelli et al. (2021), which expands the Rougier et al. matrix. The 47 ordered characters of the file ccode are applied (the paper text lists 48). The paper reports 12 trees of 1196 steps in TNT after collapsing zero-length branches; without collapsing there are 36.','Matriz do suplemento 2 de Martinelli et al. (2021), que amplia a matriz de Rougier et al. Aplicam-se os 47 caracteres ordenados do ccode do arquivo (o texto do artigo lista 48). O artigo informa 12 árvores de 1196 passos no TNT após colapsar ramos de comprimento zero; sem colapsar obtêm-se 36.');
 if(c.key==='aristonectes') msg=t('Matriz de Benson y Druckenmiller (2014) ampliada por Sachs et al. (2024), tomada de su hoja de datos 1. Se aplican los 67 caracteres ordenados del ccode. El artículo informa 46 árboles de 2085 pasos con pesos iguales en TNT, que crecen a 200000 tras el intercambio TBR.','Benson and Druckenmiller (2014) matrix expanded by Sachs et al. (2024), taken from their Data Sheet 1. The 67 ordered characters of the ccode are applied. The paper reports 46 trees of 2085 steps under equal weights in TNT, growing to 200,000 after TBR swapping.','Matriz de Benson e Druckenmiller (2014) ampliada por Sachs et al. (2024), tomada da sua folha de dados 1. Aplicam-se os 67 caracteres ordenados do ccode. O artigo informa 46 árvores de 2085 passos com pesos iguais no TNT, que crescem a 200000 após o rearranjo TBR.');
 if(c.key==='notiomastodon') msg=t('Matriz del apéndice S1 de Mothé, Ferretti y Avilla (2016) para los gonfoterios trilofodontes no amebelodontinos. Pesos iguales y caracteres no ordenados. El artículo informa un solo árbol de 32 pasos por enumeración implícita en TNT (IC 0,781; IR 0,8). Notiomastodon tiene registros en Chile desde Los Vilos hasta Pilauco.','S1 Appendix matrix of Mothé, Ferretti and Avilla (2016) for non-amebelodontine trilophodont gomphotheres. Equal weights, unordered characters. The paper reports a single tree of 32 steps by implicit enumeration in TNT (CI 0.781; RI 0.8). Notiomastodon is recorded in Chile from Los Vilos to Pilauco.','Matriz do apêndice S1 de Mothé, Ferretti e Avilla (2016) para os gonfotérios trilofodontes não amebelodontíneos. Pesos iguais e caracteres não ordenados. O artigo informa uma única árvore de 32 passos por enumeração implícita no TNT (IC 0,781; IR 0,8). Notiomastodon tem registros no Chile de Los Vilos a Pilauco.');
 if(c.key==='gondwananectes') msg=t('Matriz del apéndice S3 de Otero et al. (2026), depositada en MorphoBank (P6082): la de O’Gorman et al. (2024), derivada de Benson y Druckenmiller (2014), con 20 caracteres nuevos. Pesos iguales y caracteres no ordenados. El holotipo figura como MUHNCAL 20173. El artículo informa 4 árboles de 1993 pasos en TNT (IC 0,221; IR 0,681).','Appendix S3 matrix of Otero et al. (2026), deposited in MorphoBank (P6082): the O’Gorman et al. (2024) matrix, derived from Benson and Druckenmiller (2014), with 20 new characters. Equal weights, unordered characters. The holotype appears as MUHNCAL 20173. The paper reports 4 trees of 1993 steps in TNT (CI 0.221; RI 0.681).','Matriz do apêndice S3 de Otero et al. (2026), depositada no MorphoBank (P6082): a de O’Gorman et al. (2024), derivada de Benson e Druckenmiller (2014), com 20 caracteres novos. Pesos iguais e caracteres não ordenados. O holótipo aparece como MUHNCAL 20173. O artigo informa 4 árvores de 1993 passos no TNT (IC 0,221; IR 0,681).');
 if(c.key==='wunyelfia') msg=t('Matriz del archivo suplementario de Otero y Soto-Acuña (2021), que amplía la de Benson y Druckenmiller (2014). Pesos iguales y caracteres no ordenados. El holotipo SGO.PV.6507 se etiqueta aquí Wunyelfia maulensis. El artículo informa más de 10500 árboles de 1551 pasos (IC 0,27; IR 0,65) con los 88 taxones y 1152 de 1511 al retirar cinco taxones inestables.','Supplementary matrix of Otero and Soto-Acuña (2021), which expands Benson and Druckenmiller (2014). Equal weights, unordered characters. The holotype SGO.PV.6507 is labelled Wunyelfia maulensis here. The paper reports over 10,500 trees of 1551 steps (CI 0.27; RI 0.65) with all 88 taxa and 1152 of 1511 after removing five unstable taxa.','Matriz do arquivo suplementar de Otero e Soto-Acuña (2021), que amplia a de Benson e Druckenmiller (2014). Pesos iguais e caracteres não ordenados. O holótipo SGO.PV.6507 é rotulado aqui Wunyelfia maulensis. O artigo informa mais de 10500 árvores de 1551 passos (IC 0,27; IR 0,65) com os 88 táxons e 1152 de 1511 ao retirar cinco táxons instáveis.');
 if(c.key==='myobradypterygius') msg=t('Matriz TNT suplementaria de Campos et al. (2024) con los ejemplares argentinos (Myobradypterygius hauthali) y el chileno CPAP 2011-0019 del glaciar Tyndall como terminales separados. Pesos iguales y caracteres no ordenados. El artículo informa 6 árboles de 591 pasos (IC 0,259; IR 0,566) con 1000 réplicas y TBR en TNT.','Supplementary TNT matrix of Campos et al. (2024) with the Argentine specimens (Myobradypterygius hauthali) and the Chilean specimen CPAP 2011-0019 from the Tyndall Glacier as separate terminals. Equal weights, unordered characters. The paper reports 6 trees of 591 steps (CI 0.259; RI 0.566) with 1000 replicates and TBR in TNT.','Matriz TNT suplementar de Campos et al. (2024) com os espécimes argentinos (Myobradypterygius hauthali) e o chileno CPAP 2011-0019 do glaciar Tyndall como terminais separados. Pesos iguais e caracteres não ordenados. O artigo informa 6 árvores de 591 passos (IC 0,259; IR 0,566) com 1000 réplicas e TBR no TNT.');
 if(c.key==='kaikaifilu') msg=t('Mosasaurio de la isla Seymour (Antártica) descrito por un equipo chileno. Matriz del suplemento III de Otero et al. (2017): la de Jiménez-Huidobro y Caldwell (2016) más SGO.PV.6509, etiquetado aquí Kaikaifilu hervei. Pesos iguales y caracteres no ordenados. El artículo usó pesos implicados (un árbol de 260 pasos) y un bootstrap cuyo cladograma mide 466 pasos; no informa el largo con pesos iguales, así que los 427 pasos de esta corrida no tienen cifra publicada con qué compararse.','Mosasaur from Seymour Island (Antarctica) described by a Chilean team. Supplementary Data III matrix of Otero et al. (2017): Jiménez-Huidobro and Caldwell (2016) plus SGO.PV.6509, labelled Kaikaifilu hervei here. Equal weights, unordered characters. The paper used implied weighting (one tree of 260 steps) and a bootstrap whose cladogram has 466 steps; it does not report the equal-weights length, so the 427 steps of this run have no published figure to compare with.','Mosassauro da ilha Seymour (Antártica) descrito por uma equipe chilena. Matriz do suplemento III de Otero et al. (2017): a de Jiménez-Huidobro e Caldwell (2016) mais SGO.PV.6509, rotulado aqui Kaikaifilu hervei. Pesos iguais e caracteres não ordenados. O artigo usou pesos implicados (uma árvore de 260 passos) e um bootstrap cujo cladograma mede 466 passos; não informa o comprimento com pesos iguais, então os 427 passos desta corrida não têm cifra publicada para comparar.');
 if(c.key==='aristonectes-o') msg=t('Matriz original de la descripción de la especie: la de O’Keefe y Street (2009) con nueve taxones añadidos y cinco caracteres modificados, tomada del suplemento del artículo. Pesos iguales y caracteres no ordenados. El artículo informa 6 árboles de 254 pasos en TNT (IC 0,52; IR 0,68) tras colapsar ramas de longitud cero; sin colapsar se obtienen 54.','Original matrix of the species description: O’Keefe and Street (2009) with nine added taxa and five modified characters, taken from the paper supplement. Equal weights, unordered characters. The paper reports 6 trees of 254 steps in TNT (CI 0.52; RI 0.68) after collapsing zero-length branches; without collapsing there are 54.','Matriz original da descrição da espécie: a de O’Keefe e Street (2009) com nove táxons adicionados e cinco caracteres modificados, tomada do suplemento do artigo. Pesos iguais e caracteres não ordenados. O artigo informa 6 árvores de 254 passos no TNT (IC 0,52; IR 0,68) após colapsar ramos de comprimento zero; sem colapsar obtêm-se 54.');
 if(c.key==='chilesaurus'||c.key==='burkesuchus') msg=t('Archivos de la carpeta de ejemplos original. Se aplica el ccode incluido en la matriz. La referencia corresponde a la descripción de la especie.','Files from the original examples folder. The ccode in the matrix is applied. The reference is the description of the species.','Arquivos dos exemplos originais. Aplica-se o ccode da matriz. A referência é a descrição da espécie.');
 if(c.key.startsWith('stegouros'))msg+=' '+t('Rangos de PaleoDB para','PaleoDB ranges for','Intervalos do PaleoDB para')+' '+c.ages+'/'+c.nt+' '+t('taxones, sin imputación.','taxa, with no imputation.','táxons, sem imputação.');
 const how=run?`<p class="run-note"><b>PaleoForest · ${run.best} ${t('pasos','steps','passos')}</b> · ${run.cfg.mode} · ${t('semilla','seed','semente')} ${run.cfg.seed} · ${run.cfg.replicates} ${t('réplicas','replicates','réplicas')}. ${t('Árboles recalculados localmente.','Trees computed locally.','Árvores recalculadas localmente.')} ${run.truncated?t('Muestra limitada a 100 topologías.','Sample capped at 100 topologies.','Amostra limitada a 100 topologias.'):''}</p>`:'';
 return `<p>${msg}</p>${how}<a class="case-ref" href="https://doi.org/${c.doi}" target="_blank" rel="noopener">${c.ref} ↗</a>`
}
function show(k,l,target,cb){
 const t=(...a)=>pick(l,...a);
 const d=document.createElement('dialog');d.className='pf-dialog';d.setAttribute('aria-labelledby','case-title');
 document.body.append(d);
 d.onclose=()=>d.remove();
 d.onclick=e=>{if(e.target===d)d.close()};
 function draw(k){
  const c=get(k);
  const variants=cases.filter(a=>a.name===c.name);
  const st=k.startsWith('stegouros'), multi=variants.length>1;
  const stats=[[c.nt,t('Taxones','Taxa','Táxons')],[c.nc,t('Caracteres','Characters','Caracteres')],[c.tr,t('Árboles','Trees','Árvores')],[c.ages||'—',t('Edades','Ages','Idades')]];
  d.innerHTML=`<div class="pf-inner">
    <button class="close-pf" aria-label="${t('Cerrar','Close','Fechar')}">×</button>
    <div class="case-head">${img(k)}<div><span class="eyebrow">${c.region} · Chile</span><h2 id="case-title">${c.name}</h2></div></div>
    ${multi?`<label class="case-lab">${t('Matriz publicada','Published matrix','Matriz publicada')}<select id="variant">${variants.map(a=>`<option value="${a.key}" ${a.key===k?'selected':''}>${a.ref} · ${a.nt} × ${a.nc}</option>`).join('')}</select></label>`:''}
    <div class="case-stats">${stats.map(([n,w])=>`<div><strong>${n}</strong>${w}</div>`).join('')}</div>
    <div class="case-info">${note(c,l)}
    ${st?`<details><summary>${t('Estudio original de 2021','Original study from 2021','Estudo original de 2021')}</summary><p>${t('Las cinco matrices TNT originales están en Dryad. Puedes abrirlas por separado en Inferencia. Este selector incluye dos ampliaciones de 2022.','Dryad holds the five original TNT matrices. Open them separately in Inference. This selector includes two extensions from 2022.','As cinco matrizes TNT originais estão no Dryad. Abra cada uma em Inferência. Este seletor inclui duas ampliações de 2022.')}</p><a target="_blank" rel="noopener" href="https://doi.org/10.5061/dryad.pk0p2ngpj">Soto-Acuña et al. · Dryad ↗</a></details>`:''}</div>
    <div class="case-actions">${target!=='forest'?`<button class="btn" id="fromMatrix">${t('Abrir matriz','Open matrix','Abrir matriz')} →</button>`:''}
    ${target!=='matrix'?`<button class="btn ${target==='forest'?'':'ghost'}" id="fromTrees">${t('Analizar árboles','Analyze trees','Analisar árvores')} →</button>`:''}</div></div>`;
  d.querySelector('.close-pf').onclick=()=>d.close();
  const v=d.querySelector('#variant');
  if(v)v.onchange=()=>{draw(v.value);d.querySelector('#variant').focus()};
  const go=where=>{d.close(); if(cb)cb(k);else location.href=(where==='matrix'?'inferencia':'pipeline')+'.html?example='+encodeURIComponent(k)};
  if(d.querySelector('#fromMatrix'))d.querySelector('#fromMatrix').onclick=()=>go('matrix');
  if(d.querySelector('#fromTrees'))d.querySelector('#fromTrees').onclick=()=>go('forest');
 }
 draw(k);d.showModal();
}
function wire(el,l,target,cb){
 el.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>show(b.dataset.case,l,target,cb))
}
function shelf(l){
 return `<section class="pf-shelf"><div class="pf-shelf-head"><h2>${pick(l,'Fósiles de Chile','Fossils of Chile','Fósseis do Chile')}</h2><span>${pick(l,'Elige una especie para empezar','Choose a species to start','Escolha uma espécie para começar')}</span></div>${list(l)}</section>`
}
async function identify(raw,file){
 if(!globalThis.crypto?.subtle || !file)return '';
 const a=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
 const matched=DRY_FILES[a];if(!matched)return '';
 return 'Stegouros elengassen · Soto-Acuña et al. (2021) · Dryad · '+matched+' · SHA-256 ✓';
}
const DRY_FILES={"34184a3288530d093b301274d88f0fab4cc0168d7e74f350822d75f0dc985d56":"Arbour_et_al_2016.tnt","26bfcb9e9c7966a05cc67eac1d4d091d09964080d01fd2c165197acfd4d85b01":"Han_et_al_2017.tnt","7c65771f5d2a0dbb784a06202d3d41a9ab651f098173dffaad2739bf596aaa73":"Loewen___Kirkland_2013.tnt","f84bdf7ade58ef48237c316dcd97205b2f88c1823787e139475d659d110769d2":"Norman_2020.tnt","f2eb1489881f997cc4c9d49eece3b80e849d3a8458c9fa1338829120336ca094":"Raven___Maidment_2018.tnt"};
window.PFCases={get,cases,data,note,show,list,wire,shelf,pick,img,identify};
})();
