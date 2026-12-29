'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.window=global;
for(const src of ['js/pipeline.js','js/geoscale.js','js/chile-ages.js','js/cases.js','data/cases.js','data/arackar/dataset.js']){
 vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',src),'utf8'),{filename:src});
}
const targets={
 "nematherium": ["Nematherium_sp.", 19.8, 18], "catonyx": ["Catonyx_sp.", 0.129, 0.0117], "otaria": ["Otaria_flavescens", 0.00654, 0.00562], "eohyrax": ["Eohyrax", 45, 38], "notostylops": ["Notostylops", 45, 38], "medinae": ["Megatherium_medinae", 0.129, 0.0117], "domeykodactylus": ["Domeykodactylus_ceciliae", 143.1, 100.5], "caragua-croft": ["Caragua_New_Taxon", 15, 9],
 pelagornis:['Pelagornis_chilensis',11.63,5.333],
 "pseudoglyptodon":["Pseudoglyptodon_sp.", 33.6, 31.3],
 "antepithecus":["SGOPV_3604", 41.7, 39],
 "pseudhyrax":["Pseudhyrax", 33.6, 31.3],
 "protarchaeohyrax":["Protarchaeohyrax", 33.6, 31.3],
 "protypotherium":["Protypotherium", 17.7, 16.4],
 "interatherium":["Interatherium", 19, 15.97],
 "hapalops":["Hapalops_sp.", 19, 15.97],
 "hegetotherium":["Hegetotherium", 19, 15.97],

 "muizoni":["Spheniscus_muizoni", 11.63, 5.333],
 "magellanicus":["Spheniscus_magellanicus", 0.00654, 0.00562],
 "patagonicus":["Aptenodytes_patagonicus", 0.005895, 0.00521],
 "humboldti":["Spheniscus_humboldti", 0.00422, 0.00414],
 "cinerea":["Procellaria_cinerea", 0.00654, 0.00562],
 "exulans":["Diomedea_exulans", 0.00654, 0.00562],
 "papua":["Pygoscelis_papua", 0.00654, 0.00562],
 "muraenosaurus":["Muraenosaurus", 161.5, 154.8],
 "temnodontosaurus":["Temnodontosaurus_spp", 201.4, 192.9],

 myobradypterygius:['Myobradypterygius_CPAP_2011_0019',137.05,125.77],
 gondwananectes:['MUHNCAL_20173',170.9,168.2],
 glossotherium:['Glossotherium_robustum',0.012975,0.012700],
 metriorhynchus:['M._casamequelai',165.3,161.5],
 varasichthys:['Varasichthys',161.5,154.8],
 domeykos:['Domeykos',161.5,154.8],
 protoclupea:['Protoclupea',161.5,154.8],
 carolomartini:['Thalassocnus_carolomartini',5.333,2.58],
 hadrokirus:['Hadrokirus_martini',8,5],
 eudyptes:['Eudyptes_calauina',3.6,2.58],
 grandis:['Pygoscelis_grandis',5.333,3.6],
 urbinai:['Spheniscus_urbinai',15.98,5.333],
 megaramphus:['Spheniscus_megaramphus',11.63,5.333],
 calderensis:['Pygoscelis_calderensis',11.63,5.333],
 schilensis:['Spheniscus_chilensis',3.6,2.58]
};
for(const key of Object.keys(targets))assert(PFCases.get(key),key);
for(const item of PFCases.entries){
 const d=PFCases.data(item.key,'es'), key=item.source||item.key;
 const initial=structuredClone(d.ages);
 for(const [name,age] of Object.entries(d.ages))if(/^PF-(CL|REF) estimate/.test(age.source))delete d.ages[name];
 const old=structuredClone(d.ages),added=PFChile.apply(d.taxa,d.ages,key);
 assert.deepEqual(structuredClone(d.ages),initial,item.key);
 assert.deepEqual(PFChile.apply(d.taxa,d.ages,key),[]);
 for(const tx of Object.keys(old))assert.deepEqual(d.ages[tx],old[tx]);
 for(const tx of added){
  const a=d.ages[tx];assert(a.fad>=a.lad && a.lad>=0 && /^PF-(CL|REF) estimate \|/.test(a.source));
 }
 const focal=PFCases.focal(d), target=targets[item.key.replace(/-cole$/,'')];
 if(target){
  const a=PFChile.lookup(focal,d.taxa);
  assert.equal(focal,target[0],item.key);
  assert.deepEqual([focal,a.fad,a.lad],target,item.key);
  if(item.key!=='myobradypterygius')assert.equal(PFChile.lookup(item.name),a,item.name);
  assert(a.context && a.reference && a.source.startsWith('PF-CL estimate |'));
  if(item.key==='metriorhynchus'){
   // The exact PBDB match agrees with the local Callovian interval.
   assert.deepEqual([old[focal].fad,old[focal].lad],[165.3,161.5]);
   const restored={};
   PFChile.apply(d.taxa,restored,key);
   assert.equal(restored[focal].source,a.source);
  }else assert.equal(d.ages[focal].source,a.source);
 }
 if(item.key!=='kaikaifilu')assert(d.ages[focal],item.key+' '+focal);
 else assert(d.ages[focal].source.startsWith('PF-REF estimate |'));
 if(item.key==='smilodon'||item.key==='mylodon')assert.equal(d.ages[focal].reference.split(' ')[0],'10.1111/ecog.01606');
 if(item.key==='myobradypterygius'){
  assert.equal(d.ages.Myobradypterygius_hauthali.fad,125.77);
  assert.equal(PFChile.lookup('Myobradypterygius_hauthali'),undefined);
 }
 if(item.key==='piscophoca')assert.match(d.ages[focal].source,/^PF-REF estimate .*72218/);
 if(item.key==='smilodon')assert.equal(d.ages.Smilodon_fatalis,undefined);
 for(const age of Object.values(d.ages)) assert(!/wikipedia|mindat|christies/i.test(age.source));
 console.log(item.key,added.length,added.join(', '));
}
assert.equal(PFChile.lookup('Aristonectes_parvidens'),undefined);
assert.equal(PFChile.lookup('Pygoscelis_adeliae'),undefined);
assert.equal(PFChile.lookup('Spheniscus_mendiculus'),undefined);
assert.equal(PFChile.lookup('Thalassocnus_littoralis'),undefined);
assert.equal(PFChile.lookup('Protoclupea sp.'),undefined);
assert.equal(PFChile.lookup('Eudyptes_kalaoina'),PFChile.lookup('Eudyptes_calauina'));
assert.equal(PFChile.lookup('SGO PV 2'),PFChile.lookup('Glossotherium robustum'));
assert.equal(PFChile.lookup('Chilesaurus sp. 2'),undefined);
assert.equal(PFChile.lookup('Chilesaurus diegosuarezi').fad,149.2);
assert.equal(PFChile.lookup('CPAP 2011-0019').lad,125.77);
const user={Chilesaurus:{fad:140,lad:139,source:'manual'}};
assert.deepEqual(PFChile.apply(['Chilesaurus','Other'],user),[]);
assert.equal(user.Chilesaurus.source,'manual');
