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
 ['kaikaifilu','Kaikaifilu hervei','Kaikaifilu_hervei','Antártica','Otero et al. (2017)','10.1016/j.cretres.2016.11.002',43,131,60,0],
 ['chilestylops','Chilestylops davidsoni','Chilestylops_davidsoni','O’Higgins','Bradham et al. (2015)','10.1206/3841.1',6,6,3,0],
 ['archaeotypotherium','Archaeotypotherium tinguiriricaense','Archaeotypotherium_tinguiriricaense','O’Higgins','Croft et al. (2003)','10.5962/bhl.title.5264',8,22,4,0],
 ['johnbell','Johnbell hatcheri','Johnbell_hatcheri','O’Higgins','Hitz et al. (2006)','10.1206/0003-0082(2006)3520[1:NBITNM]2.0.CO;2',21,43,100,0],
 ['altitypotherium','Altitypotherium chucalensis','Altitypotherium_chucalensis','Arica y Parinacota','Croft et al. (2004)','10.3158/0096-2651(2004)50[1:NALOTE]2.0.CO;2',18,33,9,0],
 ['thalassocnus','Thalassocnus natans','Thalassocnus_natans','Atacama','de Muizon et al. (2003)','10.1671/2361-13',9,33,2,0],
 ['atacamichthys','Atacamichthys greeni','Atacamichthys_greeni','Antofagasta','Arratia et al. (2021)',null,35,130,6,0],
 ['caragua','Caraguatypotherium munozi','Caraguatypotherium_munozi','Arica y Parinacota','Flynn et al. (2005)','10.1016/j.jsames.2004.06.007',15,32,81,0],
 ['mylodon','Mylodon darwinii','Mylodon_darwinii','Magallanes','Boscaini et al. (2019)','10.1111/zsc.12376',40,383,100,0],
 ['smilodon','Smilodon populator','Smilodon_populator','Centro y sur','Christiansen (2013)','10.1111/cla.12008',22,50,100,0],
 ['eudyptes','Eudyptes calauina','Eudyptes_calauina','Valparaíso','Chávez Hoffmeister et al. (2014)','10.1371/journal.pone.0090043',70,254,100,0],
 ['hadrokirus','Hadrokirus martini','Hadrokirus_martini','Atacama','Dewaele et al. (2017)','10.7717/peerj.3316',31,85,100,0],
 ['calderensis','Pygoscelis calderensis','Pygoscelis_calderensis','Atacama','Cole et al. (2022)','10.1038/s41467-022-31508-9',72,281,100,0]
].map(([key,name,path,region,ref,doi,nt,nc,tr,ages])=>({key,name,path,region,ref,doi,nt,nc,tr,ages}));
// Species have their own illustrations. A second study can share a species,
// and several species may be represented by different rows of the same study.
const aliases=[
 ['ignigena','Ignigena minisculus','johnbell'],
 ['santiagorothia','Santiagorothia chiliensis','johnbell'],
 ['paucidens','Altitypotherium paucidens','altitypotherium'],
 ['eotypotherium','Eotypotherium chico','altitypotherium'],
 ['glossotherium','Glossotherium robustum','mylodon','La Araucanía'],
 ['metriorhynchus','Metriorhynchus casamiquelai','burkesuchus','Antofagasta','M._casamequelai'],
 ['varasichthys','Varasichthys ariasi','atacamichthys','Antofagasta','Varasichthys'],
 ['domeykos','Domeykos profetaensis','atacamichthys','Antofagasta','Domeykos'],
 ['protoclupea','Protoclupea','atacamichthys','Antofagasta','Protoclupea'],
 ['carolomartini','Thalassocnus carolomartini','thalassocnus','Coquimbo'],
 ['grandis','Pygoscelis grandis','eudyptes','Atacama'],
 ['urbinai','Spheniscus urbinai','eudyptes','Atacama'],
 ['megaramphus','Spheniscus megaramphus','eudyptes','Atacama'],
 ['schilensis','Spheniscus chilensis','calderensis','Antofagasta'],
 ['grandis-cole','Pygoscelis grandis','calderensis','Atacama'],
 ['urbinai-cole','Spheniscus urbinai','calderensis','Atacama'],
 ['megaramphus-cole','Spheniscus megaramphus','calderensis','Atacama']
].map(([key,name,source,region,row])=>{
 const base=cases.find(c=>c.key===source);
 return {...base,key,name,source,region:region||base.region,row};
});
const entries=[...cases,...aliases];
const items=entries.filter(c=>!c.key.includes('-')).sort((a,b)=>a.name.localeCompare(b.name,'es'));
const get=k=>cases.find(d=>d.key===k)||aliases.find(d=>d.key===k);
get('atacamichthys').url='https://www.researchgate.net/publication/355820022_The_intriguing_Atacamichthys_fish_from_the_Middle_Jurassic_of_Chile_-_an_amiiform_or_a_teleosteomorph';
const link=c=>c.url||get(c.source)?.url||'https://doi.org/'+c.doi;
const plates={
 tierra:['arackar','stegouros','gonkoken','chilesaurus','burkesuchus','atacamatitan'],
 mar:['aristonectes','myobradypterygius','kaikaifilu','gondwananectes','wunyelfia','atacamichthys'],
 mamiferos:['notiomastodon','orretherium','chilestylops','archaeotypotherium','johnbell','altitypotherium'],
 fauna:['glossotherium','metriorhynchus','varasichthys','domeykos','protoclupea','carolomartini'],
 aves:['eudyptes','grandis','urbinai','megaramphus','calderensis','schilensis'],
 nuevos:['thalassocnus','caragua','ignigena','santiagorothia','paucidens','eotypotherium']
};
const art=new Map();
for(const [sheet,ids] of Object.entries(plates)) ids.forEach((key,i)=>{
 const x=key==='atacamatitan'?616:i%2*627;
 const y=[0,418,836][Math.floor(i/2)];
 art.set(key,{sheet,x,y});
});
art.set('hadrokirus',{sheet:'hadrokirus'});
art.set('mylodon',{sheet:'patagonia',row:0});
art.set('smilodon',{sheet:'patagonia',row:1});
function img(k){
 const key=k.split('-')[0], a=art.get(key);
 if(!a)return '';
 if(a.sheet==='hadrokirus')return `<span class="specimen" aria-hidden="true"><span style="background-image:url('assets/hadrokirus.png');background-position:center;background-size:contain;aspect-ratio:3/2"></span></span>`;
 if(a.sheet==='aves')return `<span class="specimen specimen-bird" aria-hidden="true"><span style="background-image:url('assets/aves.png');background-position:${a.x?100:0}% ${100*a.y/836}%;background-size:200% 300%;aspect-ratio:1"></span></span>`;
 if(a.sheet==='patagonia')return `<span class="specimen" aria-hidden="true"><span style="background-image:url('assets/patagonia.png');background-position:50% ${100*a.row}%;background-size:100% 200%;aspect-ratio:3/2"></span></span>`;
 const w=key==='atacamatitan'?638:key==='burkesuchus'?616:627;
 return `<span class="specimen" aria-hidden="true"><span style="background-image:url('assets/${a.sheet}.png');background-position:${100*a.x/(1254-w)}% ${100*a.y/836}%;background-size:${125400/w}% 300%;aspect-ratio:${w}/418"></span></span>`;
}
const groups=[
 ['Dinosaurios','Dinosaurs','Dinossauros'],['Crocodiliformes','Crocodyliforms','Crocodiliformes'],
 ['Reptiles marinos','Marine reptiles','Répteis marinhos'],['Mamíferos','Mammals','Mamíferos'],['Peces','Fish','Peixes'],['Aves','Birds','Aves']
];
function group(k){
 k=k.split('-')[0];
 if(plates.aves.includes(k))return 5;
 if(['burkesuchus','metriorhynchus'].includes(k))return 1;
 if(['atacamichthys','varasichthys','domeykos','protoclupea'].includes(k))return 4;
 return plates.tierra.includes(k)?0:plates.mar.includes(k)?2:3;
}
function region(c,l){
 if(c.key==='kaikaifilu')return pick(l,'Isla Seymour · Antártica','Seymour Island · Antarctica','Ilha Seymour · Antártica');
 if(c.key==='notiomastodon')return pick(l,'Centro y sur de Chile','Central and southern Chile','Centro e sul do Chile');
 return c.region;
}
function data(k,lang){
 const c=get(k);if(!c)return;
 if(k==='arackar') return structuredCopy(window.PF_DATA);
 const r=window.PFSamples[c.source||k];
 const mat=PFImport.matrix(r.tnt,lang), taxa=mat.taxa;
 const ages=r.csv?PFImport.ages(r.csv,taxa,lang):{};
 const newicks=PFImport.trees(r.nwk,taxa,lang);
 if(taxa.length!==c.nt || mat.nchar!==c.nc || newicks.length!==c.tr || Object.keys(ages).length!==c.ages) throw Error('Datos / Data · '+c.name);
 window.PFChile?.apply(taxa,ages,c.source||k);
 const name=c.name+(entries.filter(a=>a.name===c.name).length>1?' · '+c.ref.split(' ')[0]:'');
 return {...mat,polymorphs:r.polymorphs||{},cnames:r.cnames||mat.cnames||[],name,key:k,ages,newicks,nTaxa:taxa.length,nTrees:newicks.length,group:c.ref,
    ...(r.run?{cfg:{...r.run.cfg,threads:1},run:r.run,parsRef:r.run.best,parsRefSrc:'PaleoForest'}:{})};
}
function focal(mx){
  const c=get(mx.exampleKey||mx.key);
  if(!c)return mx.taxa[0];
  const norm=s=>String(s).trim().toLowerCase().replace(/[ _.-]+/g,'');
  const codes={gondwananectes:'MUHNCAL_20173', myobradypterygius:'Myobradypterygius_CPAP_2011_0019'};
  const candidates=[c.row,codes[c.key],c.name,c.name.split(' ')[0]].filter(Boolean);
  for(const a of candidates){
    const tx=mx.taxa.find(t=>norm(t)===norm(a));
    if(tx)return tx;
  }
  return mx.taxa[0];
}
function readState(mx,c,tx,lang='es'){
  const trChar=(...args)=>pick(lang,...args);
  const code=String(mx.matrix[tx][c]).replace(/\s+/g,'');
  if(code==='?')return '? · '+trChar('Sin dato','Unknown','Sem dado');
  if(code==='-')return '– · '+trChar('No aplicable','Inapplicable','Não aplicável');
  const labels=new Map();
  // Some source lists put the index after each label or omit punctuation.
  // Normalize only for the readout. Preserve the transcription when saving.
  const readable=(mx.cnames?.[c]||'')
    .replace(/: (present|absent) \(0\); (present|absent) \(1\)(?= \[|$)/i,': (0) $1; (1) $2')
    .replace(/[.,]\s+\(0\) /,': (0) ')
    .replace(/\(0\) absent \(1\) /,'(0) absent; (1) ');
  for(const m of readable.matchAll(/(?:^|[:;])\s*\(([0-9]+)\)\s*([\s\S]*?)(?=;\s*\([0-9]+\)|$)/g)){
    const i=+m[1];
    labels.set(i,labels.has(i)?'':m[2].trim());
  }
  return [...code].map(v=>{
    const el=labels.get(parseInt(v,36));
    return v+' · '+(el && el!=='-'?el:trChar('Sin definición verificada','Definition unverified','Sem definição verificada'));
  }).join(' / ');
}
function observed(v){return !!v&&v!=='?'&&v!=='-'}
function structuredCopy(v){return JSON.parse(JSON.stringify(v))}
function list(l){
 const t=(...a)=>pick(l,...a);
 return `<div class="casegrid">${items.map(c=>`<button type="button" class="casebox" data-case="${c.key}" data-group="${group(c.key)}">
 <span class="plate">${img(c.key)}</span>
 <span class="caseword"><i>${c.name}</i><small>${region(c,l)}</small></span><span class="case-up" aria-hidden="true">↗</span></button>`).join('')}</div>
 <p class="no-fossils" hidden>${t('Sin coincidencias.','No matches.','Nenhum resultado.')}</p>`;
}
function note(c,l){
 const t=(...a)=>pick(l,...a);
 const run=window.PFSamples?.[c.source||c.key]?.run;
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
 if(c.key==='chilestylops') msg=t('Notostilópido de la fauna de Tinguiririca (Oligoceno temprano). Matriz del apéndice de Bradham et al. (2015), transcrita del texto: 6 taxones y 6 caracteres, pesos iguales y no ordenados, Oldfieldthomasia como grupo externo. El artículo informa 3 árboles de 8 pasos (IC 0,875; IR 0,8) con búsqueda de ramificación y acotamiento en PAUP.','Notostylopid from the Tinguiririca Fauna (early Oligocene). Appendix matrix of Bradham et al. (2015), transcribed from the text: 6 taxa and 6 characters, equal weights, unordered, Oldfieldthomasia as outgroup. The paper reports 3 trees of 8 steps (CI 0.875; RI 0.8) with a branch-and-bound search in PAUP.','Notostilopídeo da fauna de Tinguiririca (Oligoceno inicial). Matriz do apêndice de Bradham et al. (2015), transcrita do texto: 6 táxons e 6 caracteres, pesos iguais e não ordenados, Oldfieldthomasia como grupo externo. O artigo informa 3 árvores de 8 passos (IC 0,875; IR 0,8) com busca de ramificação e poda no PAUP.');
 if(c.key==='archaeotypotherium') msg=t('Arqueohirácido de la fauna de Tinguiririca. Matriz de la Tabla 8 de Croft et al. (2003), leída de la página escaneada: 8 taxones y 22 caracteres craneodentales, con los caracteres 1, 15 y 19 ordenados (los multiestado sin asterisco) y Oldfieldthomasia como grupo externo. El artículo informa 4 árboles de 36 pasos (IC 0,78; IR 0,76) por búsqueda exhaustiva en PAUP.','Archaeohyracid from the Tinguiririca Fauna. Table 8 matrix of Croft et al. (2003), read from the scanned page: 8 taxa and 22 craniodental characters, with characters 1, 15 and 19 ordered (the multistate ones without asterisk) and Oldfieldthomasia as outgroup. The paper reports 4 trees of 36 steps (CI 0.78; RI 0.76) by exhaustive search in PAUP.','Arqueohirácido da fauna de Tinguiririca. Matriz da Tabela 8 de Croft et al. (2003), lida da página digitalizada: 8 táxons e 22 caracteres craniodentais, com os caracteres 1, 15 e 19 ordenados (os multiestado sem asterisco) e Oldfieldthomasia como grupo externo. O artigo informa 4 árvores de 36 passos (IC 0,78; IR 0,76) por busca exaustiva no PAUP.');
 if(c.key==='johnbell') msg=t('Interatérido basal de la fauna de Tinguiririca. Matriz del Apéndice 1 de Hitz et al. (2006), leída de la imagen de la tabla: 21 taxones y 43 caracteres dentales y craneales, pesos iguales y no ordenados, Colbertia como grupo externo. Incluye también los taxones chilenos Ignigena minisculus, Santiagorothia chiliensis y el ejemplar SGOPV 3604. El artículo informa 623 árboles de 70 pasos (IC 0,74; IR 0,86) con PAUP; aquí se guardan 100 de ellos.','Basal interatheriid from the Tinguiririca Fauna. Appendix 1 matrix of Hitz et al. (2006), read from the table image: 21 taxa and 43 dental and cranial characters, equal weights, unordered, Colbertia as outgroup. It also includes the Chilean taxa Ignigena minisculus, Santiagorothia chiliensis and specimen SGOPV 3604. The paper reports 623 trees of 70 steps (CI 0.74; RI 0.86) with PAUP; 100 of them are stored here.','Interaterídeo basal da fauna de Tinguiririca. Matriz do Apêndice 1 de Hitz et al. (2006), lida da imagem da tabela: 21 táxons e 43 caracteres dentários e cranianos, pesos iguais e não ordenados, Colbertia como grupo externo. Inclui também os táxons chilenos Ignigena minisculus, Santiagorothia chiliensis e o espécime SGOPV 3604. O artigo informa 623 árvores de 70 passos (IC 0,74; IR 0,86) com PAUP; 100 delas ficam guardadas aqui.');
 if(c.key==='altitypotherium') msg=t('Mesotérido de la fauna de Chucal (Mioceno temprano, altiplano de Arica). Matriz de la Tabla 8 de Croft et al. (2004), leída de la página escaneada: 18 taxones y 33 caracteres craneodentales, pesos iguales y no ordenados (el análisis que los autores prefieren), Archaeohyracidae como grupo externo; incluye también Altitypotherium paucidens y Eotypotherium chico, de Chucal. El artículo informa 9 árboles igualmente parsimoniosos con PAUP 3.1.1, los mismos 9 que recupera PaleoForest; la longitud publicada (93 pasos en el texto, 82 en la figura) cuenta los 11 polimorfismos como pasos dentro del taxón, mientras que PaleoForest los trata como incertidumbre y obtiene 85.','Mesotheriid from the Chucal Fauna (early Miocene, Arica altiplano). Table 8 matrix of Croft et al. (2004), read from the scanned page: 18 taxa and 33 craniodental characters, equal weights, unordered (the analysis the authors favour), Archaeohyracidae as outgroup; it also includes Altitypotherium paucidens and Eotypotherium chico from Chucal. The paper reports 9 equally parsimonious trees with PAUP 3.1.1, the same 9 that PaleoForest recovers; the published length (93 steps in the text, 82 in the figure) counts the 11 polymorphisms as within-taxon steps, whereas PaleoForest treats them as uncertainty and obtains 85.','Mesoterídeo da fauna de Chucal (Mioceno inicial, altiplano de Arica). Matriz da Tabela 8 de Croft et al. (2004), lida da página digitalizada: 18 táxons e 33 caracteres craniodentais, pesos iguais e não ordenados (a análise preferida pelos autores), Archaeohyracidae como grupo externo; inclui também Altitypotherium paucidens e Eotypotherium chico, de Chucal. O artigo informa 9 árvores igualmente parcimoniosas com o PAUP 3.1.1, as mesmas 9 que o PaleoForest recupera; o comprimento publicado (93 passos no texto, 82 na figura) conta os 11 polimorfismos como passos dentro do táxon, enquanto o PaleoForest os trata como incerteza e obtém 85.');
 if(c.key==='chilesaurus'||c.key==='burkesuchus') msg=t('Archivos de la carpeta de ejemplos original. Se aplica el ccode incluido en la matriz. La referencia corresponde a la descripción de la especie.','Files from the original examples folder. The ccode in the matrix is applied. The reference is the description of the species.','Arquivos dos exemplos originais. Aplica-se o ccode da matriz. A referência é a descrição da espécie.');
 if(c.key.startsWith('stegouros'))msg+=' '+t('Rangos de PaleoDB para','PaleoDB ranges for','Intervalos do PaleoDB para')+' '+c.ages+'/'+c.nt+' '+t('taxones, sin imputación.','taxa, with no imputation.','táxons, sem imputação.');
 if(c.source) msg=t('La fila','Row','A linha')+' <strong>'+(c.row||c.name.replaceAll(' ','_'))+'</strong> '+t('pertenece a la misma matriz que','belongs to the same matrix as','pertence à mesma matriz de')+' <i>'+get(c.source).name+'</i>. '+t('Se conservan todos los taxones y árboles del estudio.','All study taxa and trees are retained.','Todos os táxons e árvores do estudo são mantidos.');
 if(c.key==='thalassocnus')msg=t('Perezoso acuático registrado en la Formación Bahía Inglesa. La matriz del apéndice 2 usa material peruano. Una búsqueda exhaustiva confirma dos árboles de 45 pasos. La figura 5 informa 46 y la diferencia sigue abierta.','Aquatic sloth recorded in the Bahía Inglesa Formation. Appendix 2 uses Peruvian material. An exhaustive search confirms two trees of 45 steps. Figure 5 reports 46. The difference remains unresolved.','Preguiça aquática registrada na Formação Bahía Inglesa. O apêndice 2 usa material peruano. A busca exaustiva confirma duas árvores de 45 passos. A figura 5 indica 46. A diferença continua em aberto.')+' <a target="_blank" rel="noopener" href="https://doi.org/10.7717/peerj.19897">Valenzuela-Toro et al. (2025) ↗</a>';
 if(c.key==='atacamichthys')msg=t('Pez jurásico de Quebrada del Profeta. Se incluyen las 35 filas del apéndice 2, con Birgeria como grupo externo. Los seis árboles de 354 pasos difieren del árbol de 349 pasos publicado con Birgeria y Polypterus.','Jurassic fish from Quebrada del Profeta. All 35 rows of Appendix 2 are included with Birgeria as outgroup. The six 354-step trees differ from the published 349-step tree with Birgeria and Polypterus.','Peixe jurássico de Quebrada del Profeta. Incluem-se as 35 linhas do apêndice 2, com Birgeria como grupo externo. As seis árvores de 354 passos diferem da árvore publicada de 349 passos com Birgeria e Polypterus.');
 if(c.key==='smilodon')msg=t('Felino dientes de sable del Pleistoceno, con registros en el centro y sur de Chile. Matriz de Christiansen (2013) descargada de MorphoBank (proyecto 681, matriz 1583): 22 taxones y 50 caracteres craneomandibulares y dentales, pesos iguales y no ordenados, Canis lupus como grupo externo. Incluye Smilodon fatalis y S. populator. PaleoForest obtiene 117 pasos y llena el tope de 100 árboles; la comparación con el largo publicado queda pendiente hasta revisar el texto del artículo. El archivo characters.txt trae el nombre de cada carácter y sus estados, tal como los registra MorphoBank.','Pleistocene sabre-toothed cat, recorded in central and southern Chile. Matrix of Christiansen (2013) downloaded from MorphoBank (project 681, matrix 1583): 22 taxa and 50 craniomandibular and dental characters, equal weights, unordered, Canis lupus as outgroup. It includes Smilodon fatalis and S. populator. PaleoForest obtains 117 steps and fills the 100-tree cap; the comparison with the published length is pending until the article text is checked. The characters.txt file gives the name of every character and its states as recorded in MorphoBank.','Felino dentes-de-sabre do Pleistoceno, com registros no centro e sul do Chile. Matriz de Christiansen (2013) baixada do MorphoBank (projeto 681, matriz 1583): 22 táxons e 50 caracteres craniomandibulares e dentários, pesos iguais e não ordenados, Canis lupus como grupo externo. Inclui Smilodon fatalis e S. populator. O PaleoForest obtém 117 passos e preenche o limite de 100 árvores; a comparação com o comprimento publicado fica pendente até revisar o texto do artigo. O arquivo characters.txt traz o nome de cada caráter e seus estados tal como o MorphoBank os registra.');
 if(c.key==='mylodon')msg=t('Perezoso terrestre del Pleistoceno, conocido en Chile por la Cueva del Milodón (Última Esperanza). Matriz del Apéndice S3 de Boscaini et al. (2019), transcrita del PDF: 40 taxones y 383 caracteres (286 craneodentales de Gaudin 2004 y 97 postcraneales nuevos), con los 99 caracteres marcados como ordenados en el Apéndice S7 y Pholidota como grupo externo. El artículo informa 87 árboles con TNT y 1157 pasos para el consenso estricto, indicando 110 caracteres ordenados; con los 99 marcados en el apéndice PaleoForest obtiene 1147 pasos y llena el tope de 100 árboles. El archivo characters.txt de la carpeta trae la definición y los estados de cada carácter.','Pleistocene ground sloth, known in Chile from Cueva del Milodón (Última Esperanza). Appendix S3 matrix of Boscaini et al. (2019), transcribed from the PDF: 40 taxa and 383 characters (286 craniodental from Gaudin 2004 and 97 new postcranial), with the 99 characters marked as ordered in Appendix S7 and Pholidota as outgroup. The paper reports 87 trees with TNT and 1157 steps for the strict consensus, stating 110 ordered characters; with the 99 marked in the appendix PaleoForest obtains 1147 steps and fills the 100-tree cap. The characters.txt file in the folder gives the definition and states of every character.','Preguiça terrestre do Pleistoceno, conhecida no Chile pela Cueva del Milodón (Última Esperanza). Matriz do Apêndice S3 de Boscaini et al. (2019), transcrita do PDF: 40 táxons e 383 caracteres (286 craniodentais de Gaudin 2004 e 97 pós-cranianos novos), com os 99 caracteres marcados como ordenados no Apêndice S7 e Pholidota como grupo externo. O artigo informa 87 árvores com TNT e 1157 passos para o consenso estrito, indicando 110 caracteres ordenados; com os 99 marcados no apêndice o PaleoForest obtém 1147 passos e preenche o limite de 100 árvores. O arquivo characters.txt da pasta traz a definição e os estados de cada caráter.');
 if(c.key==='caragua')msg=t('Mesotérido de Caragua. Tabla 5 con 16 caracteres ordenados. Se conserva el estado 3 del carácter 9 en M. pachygnathum pese a que la tabla 4 solo enumera 0 a 2. Con un grupo externo se obtienen 81 árboles de 80 pasos. El artículo informa 63 de 88 pasos.','Mesotheriid from Caragua. Table 5 with 16 ordered characters. State 3 for character 9 in M. pachygnathum is retained although Table 4 lists only 0 to 2. Using one outgroup yields 81 trees of 80 steps. The paper reports 63 of 88 steps.','Mesoterídeo de Caragua. Tabela 5 com 16 caracteres ordenados. Mantém-se o estado 3 do caráter 9 em M. pachygnathum embora a tabela 4 liste apenas 0 a 2. Um grupo externo gera 81 árvores de 80 passos. O artigo indica 63 de 88 passos.');
 const source=c.source||c.key;
 const extra={
  eudyptes:t('Se analizaron las 254 columnas morfológicas. El estudio informa 802 pasos. Aquí los 63 polimorfismos se tratan como conjuntos de estados permitidos y el resultado es de 739 pasos.','The analysis uses the 254 morphological columns. The study reports 802 steps. Treating 63 polymorphisms as sets of allowed states yields 739 steps here.','Foram analisadas as 254 colunas morfológicas. O estudo relata 802 passos. Aqui os 63 polimorfismos são conjuntos de estados possíveis e o resultado é de 739 passos.'),
  calderensis:t('Se usaron los 281 caracteres morfológicos de Cole et al. Los árboles se calcularon por parsimonia y las edades se consultan por separado.','The trees use parsimony on 281 morphological characters from Cole et al. Ages are handled separately.','As árvores usam parcimônia com os 281 caracteres morfológicos de Cole et al. As idades são tratadas à parte.'),
  hadrokirus:t('La matriz comparativa de fócidos incluye 85 caracteres y tres de ellos son ordenados. Los 254 pasos coinciden con el resultado publicado.','The comparative seal matrix contains 85 characters, three of them ordered. The 254 steps match the published score.','A matriz comparativa de focídeos contém 85 caracteres, três deles ordenados. Os 254 passos coincidem com o resultado publicado.')
 };
 if(c.key==='calderensis')msg=t('Solo 8 de los 281 caracteres tienen datos para esta especie. Su posición en el árbol es incierta.','Only 8 of 281 characters are scored for this species. Its placement in the tree is uncertain.','Apenas 8 dos 281 caracteres têm dados para a espécie. Sua posição na árvore é incerta.');
 if(c.key==='carolomartini')msg+=' '+t('La atribución de los restos de Coquimbo es tentativa. La matriz se basa en material peruano.','The identification in Coquimbo is tentative. The matrix uses Peruvian material.','A identificação em Coquimbo é provisória. A matriz usa material peruano.');
 if(c.source==='atacamichthys')msg+=' '+t('La matriz identifica esta fila a nivel de género.','The matrix identifies this row at genus level.','A matriz identifica esta linha no nível de gênero.');
 if(c.key==='metriorhynchus')msg+=' '+t('Se conserva la grafía de la fila original.','The original row spelling is retained.','A grafia da linha original foi mantida.');
 if(extra[source])msg+=(msg?' ':'')+extra[source];
 const how=run?`<p class="run-note"><b>PaleoForest · ${run.best} ${t('pasos','steps','passos')}</b> · ${run.cfg.mode} · ${t('semilla','seed','semente')} ${run.cfg.seed} · ${run.cfg.replicates} ${t('réplicas','replicates','réplicas')}. ${t('Árboles recalculados localmente.','Trees computed locally.','Árvores recalculadas localmente.')} ${run.truncated?t('Muestra limitada a 100 topologías.','Sample capped at 100 topologies.','Amostra limitada a 100 topologias.'):''}</p>`:'';
 return `<p>${msg}</p>${how}<a class="case-ref" href="${link(c)}" target="_blank" rel="noopener">${c.ref} ↗</a>`
}
function show(k,l,target,cb){
 const t=(...a)=>pick(l,...a);
 const d=document.createElement('dialog');d.className='pf-dialog specimen-dialog';d.setAttribute('aria-labelledby','case-title');
 document.body.append(d);
 d.onclose=()=>d.remove();
 d.onclick=e=>{if(e.target===d)d.close()};
 function draw(k){
  const c=get(k);
  const variants=entries.filter(a=>a.name===c.name);
  const st=k.startsWith('stegouros'), multi=variants.length>1;
  const refAge=PFChile.lookup(c.name)||PFChile.estimate(c.name.replaceAll(' ','_'),[],k);
  const rangeHint=!c.ages&&refAge?`<p class="case-ref-age">≈ ${refAge.fad}–${refAge.lad} Ma · ${t('Edad estimada para el árbol temporal','Estimated range for the time tree','Intervalo estimado para a árvore temporal')}<br>${refAge.context}</p>`:'';
  const r=window.PFSamples?.[c.source||k];
  const m=k==='arackar'?window.PF_DATA:PFImport.matrix(r.tnt,l);
  const tx=m.taxa, ages=r?.csv?PFImport.ages(r.csv,tx,l):{};
  const estimateCount=k==='arackar'?0:PFChile.apply(tx,ages,c.source||k).length;
  const names=r?.cnames||m.cnames||[];
  const described=names.filter(x=>x?.trim()).length;
  const focalTx=focal({taxa:tx,key:k}),scored=m.matrix[focalTx].filter(observed).length;
  const text=window.PFSpecies?.[variants[0]?.key]||window.PFSpecies?.[k];
  const stats=[[c.nt,t('Taxones','Taxa','Táxons')],[c.nc,t('Caracteres','Characters','Caracteres')],[c.tr,t('Árboles','Trees','Árvores')],[c.ages+estimateCount||'—',t('Edades','Ages','Idades')]];
  d.innerHTML=`<div class="pf-inner">
    <button class="close-pf" aria-label="${t('Cerrar','Close','Fechar')}">×</button>
    <div class="case-head">${img(k)}<div><span class="eyebrow">${region(c,l)}</span><h2 id="case-title">${c.name}</h2></div></div>
    ${text?`<p class="species-summary">${t(...text)}</p>`:''}
    ${multi?`<label class="case-lab">${t('Matriz publicada','Published matrix','Matriz publicada')}<select id="variant">${variants.map(a=>`<option value="${a.key}" ${a.key===k?'selected':''}>${a.ref} · ${a.nt} × ${a.nc}</option>`).join('')}</select></label>`:''}
    <div class="case-stats">${stats.map(([n,w])=>`<div><strong>${n}</strong>${w}</div>`).join('')}</div>
    <div class="case-observations">
      <button type="button" class="case-characters" id="fromChars">${t('Ver caracteres y estados','View characters and states','Ver caracteres e estados')} →</button>
      <span>${scored} ${t('con dato para este taxón','scored for this taxon','com dado para este táxon')} · ${described}/${c.nc} ${t('con descripción','described','com descrição')}</span>
    </div>
    <div class="case-info">${rangeHint}${note(c,l)}
    ${st?`<details><summary>${t('Estudio original de 2021','Original study from 2021','Estudo original de 2021')}</summary><p>${t('Las cinco matrices TNT originales están en Dryad. Puedes abrirlas por separado en Inferencia. Este selector incluye dos ampliaciones de 2022.','Dryad holds the five original TNT matrices. Open them separately in Inference. This selector includes two extensions from 2022.','As cinco matrizes TNT originais estão no Dryad. Abra cada uma em Inferência. Este seletor inclui duas ampliações de 2022.')}</p><a target="_blank" rel="noopener" href="https://doi.org/10.5061/dryad.pk0p2ngpj">Soto-Acuña et al. · Dryad ↗</a></details>`:''}</div>
    <div class="case-actions">${target!=='forest'?`<button class="btn ${target==='matrix'?'':'ghost'}" id="fromMatrix">${t('Abrir matriz','Open matrix','Abrir matriz')} →</button>`:''}
    ${target!=='matrix'?`<button class="btn" id="fromTrees">${t('Analizar árboles','Analyze trees','Analisar árvores')} →</button>`:''}</div></div>`;
  d.querySelector('.close-pf').onclick=()=>d.close();
  const v=d.querySelector('#variant');
  if(v)v.onchange=()=>{draw(v.value);d.querySelector('#variant').focus()};
  const go=where=>{
   const href=(where==='matrix'?'inferencia':'pipeline')+'.html?example='+encodeURIComponent(k);
   if(target==='preview'){window.open(href,'_blank','noopener');return;}
   d.close(); if(cb)cb(k);else location.href=href;
  };
  if(d.querySelector('#fromChars'))d.querySelector('#fromChars').onclick=()=>{
   const href='inferencia.html?example='+encodeURIComponent(k)+'&view=chars';
   if(target==='forest'||target==='preview'){window.open(href,'_blank','noopener');return;}
   d.close(); if(cb)cb(k,'chars');else location.href=href;
  };
  if(d.querySelector('#fromMatrix'))d.querySelector('#fromMatrix').onclick=()=>go('matrix');
  if(d.querySelector('#fromTrees'))d.querySelector('#fromTrees').onclick=()=>go('forest');
 }
 draw(k);d.showModal();
}
function wire(el,l,target,cb){
 for(const root of el.querySelectorAll('.pf-shelf')){
  const search=root.querySelector('input'),filter=root.querySelector('select');
  const clean=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const update=()=>{
   let n=0;
   for(const b of root.querySelectorAll('[data-case]')){
    const c=get(b.dataset.case),g=group(c.key);
    b.hidden=!clean([c.name,region(c,l),pick(l,...groups[g]),g===5?'pingüinos penguins pinguins':c.key==='hadrokirus'?'foca seal':c.key==='metriorhynchus'?'reptiles marinos marine reptiles répteis marinhos':''].join(' ')).includes(clean(search.value))||
     !(filter.value==='all'||filter.value===String(g));
    if(!b.hidden)n++;
   }
   root.querySelector('output').textContent=n+' / '+items.length;
   root.querySelector('.no-fossils').hidden=!!n;
  };
  search.oninput=filter.onchange=update;
 }
 el.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>show(b.dataset.case,l,target,cb))
}
function shelf(l){
 const t=(...a)=>pick(l,...a);
 const placeholder=t('Buscar especie o región','Find species or region','Buscar espécie ou região');
 return `<section class="pf-shelf" id="fosiles"><div class="pf-shelf-head"><h2>${t('Fósiles de Chile y la Antártica','Fossils of Chile and Antarctica','Fósseis do Chile e da Antártica')}</h2><output aria-live="polite">${items.length} / ${items.length}</output>
 <div class="spec-controls"><input type="search" placeholder="${placeholder}" aria-label="${placeholder}"><select aria-label="${t('Filtrar especies','Filter species','Filtrar espécies')}"><option value="all">${t('Todos los grupos','All groups','Todos os grupos')}</option>${groups.map((g,i)=>`<option value="${i}">${t(...g)}</option>`).join('')}</select></div></div>
 ${list(l)}<p class="illustration-note">${t('Reconstrucciones artísticas sin escala común. Los colores y las partes que no se conservaron son interpretaciones.','Artistic reconstructions at different scales. Colours and unpreserved features are interpretive.','Reconstruções artísticas em escalas diferentes. Cores e partes não preservadas são interpretativas.')}</p></section>`
}
async function identify(raw,file){
 if(!globalThis.crypto?.subtle || !file)return '';
 const a=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
 const matched=DRY_FILES[a];if(!matched)return '';
 return 'Stegouros elengassen · Soto-Acuña et al. (2021) · Dryad · '+matched+' · SHA-256 ✓';
}
const DRY_FILES={"34184a3288530d093b301274d88f0fab4cc0168d7e74f350822d75f0dc985d56":"Arbour_et_al_2016.tnt","26bfcb9e9c7966a05cc67eac1d4d091d09964080d01fd2c165197acfd4d85b01":"Han_et_al_2017.tnt","7c65771f5d2a0dbb784a06202d3d41a9ab651f098173dffaad2739bf596aaa73":"Loewen___Kirkland_2013.tnt","f84bdf7ade58ef48237c316dcd97205b2f88c1823787e139475d659d110769d2":"Norman_2020.tnt","f2eb1489881f997cc4c9d49eece3b80e849d3a8458c9fa1338829120336ca094":"Raven___Maidment_2018.tnt"};
window.PFCases={focal,readState,observed,get,items,link,art,cases,entries,data,note,show,list,wire,shelf,pick,img,identify};
})();
