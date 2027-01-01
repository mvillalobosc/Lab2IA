'use strict';
// Ejecutar con node tests/sources.cjs. No requiere red, navegador ni dependencias.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');

const noop = () => {};
const dom = {
  readyState:'loading', addEventListener:noop, querySelector:noop, getElementById:noop,
  createElement:()=>({}), head:{appendChild:noop}
};
let payload;
const ctx = vm.createContext({
  document:dom, addEventListener:noop, PFUI:{lang:()=> 'es'}, PFCases:{pick:(_,es)=>es},
  fetch:async()=>({ok:true,json:async()=>payload})
});
for (const file of ['geoscale','pipeline','i18n','paleodb','macrostrat']) {
  vm.runInContext(read(file),ctx,{filename:file+'.js'});
}
// El módulo no expone el estado de la interfaz. Inspeccionarlo solo en esta VM.
vm.runInContext(read('app').replace(/\}\)\(\);\s*$/, `
  toast = render = closeModal = () => {};
  openModal = (title,body) => { modalBk = globalThis.fakeModal; modalBk.content=body; };
  globalThis.test = {S, queryPBDB, openStrat, agesToCSV, ageSource, setAge};
})();`),ctx,{filename:'app.js'});
const {PBDB,PFMacro,PFImport,test} = ctx;
const tx = 'Prueba_uno';
const rec = {taxon_name:'Prueba uno',taxon_no:123,reference_no:9,orig_no:'111',accepted_no:'123',
             firstapp_max_ma:'12.30',lastapp_min_ma:'0',family:'Ejemplo'};
const unit = {unit_name:'Unidad',unit_id:12,strat_name_id:44,col_id:5,refs:[91,92],b_age:'1e1',t_age:'0'};
const lookup = async (...records) => {
  payload={records};
  return (await PBDB.lookup([tx]))[0];
};
const units = (...data) => {
  payload={success:{data}};
  return PFMacro.findUnit('Unidad');
};
const noopButton = {onclick:null};
const status = {isConnected:true,querySelector:()=>noopButton};
const {S} = test;
S.data={taxa:[tx],ages:{[tx]:{fad:24,lad:10,diet:'herbivore'}}};
const query = (...records)=>{
  payload={records};
  return test.queryPBDB([tx],status,noop);
};
const checkCSV = (src,pattern) => {
  const data=PFImport.ages(test.agesToCSV(),[tx],'es')[tx];
  assert.equal(test.ageSource(data),src);
  assert.equal(data.diet,'herbivore');
  assert.match(data.source,pattern);
  assert.equal(data.source,S.data.ages[tx].source);
};
(async()=>{
  const bad = ['', ' ', null, undefined, NaN, Infinity, 'NaN', '1e999', '1e', '12.3 Ma',
    '12xyz', '0x10', -1, '-0.2', true, false, [3], {}];
  for(const value of bad) {
    for (const [first,last] of [[value,0],[15,value]]) {
      assert.equal((await lookup({...rec,firstapp_max_ma:first,lastapp_min_ma:last})).status,'notfound');
      assert.equal((await units({...unit,b_age:first,t_age:last})).length,0);
    }
  }
  assert.equal((await lookup({...rec,firstapp_max_ma:1,lastapp_min_ma:2})).status,'notfound');
  assert.equal((await units({...unit,b_age:1,t_age:2})).length,0);
  assert.equal((await lookup({...rec,firstapp_max_ma:'',max_ma:23,min_ma:1})).status,'notfound');
  assert.equal((await lookup({taxon_name:'PRUEBA UNO',max_ma:0,min_ma:0})).status,'found');
  assert.equal((await lookup({...rec,taxon_name:' '})).status,'notfound');
  assert.equal((await units({...unit,unit_name:''})).length,0);
  const genus = {...rec,taxon_name:'Prueba',taxon_no:42};
  const other = {...rec,taxon_no:567,reference_no:11};
  for (const records of [[genus],[{...rec,taxon_name:'Prueba una'}],[rec,other]]) {
    const res=await lookup(...records);
    assert.equal(res.status,'ambiguous');
    assert.equal(res.candidates.length,records.length);
  }
  // Una coincidencia exacta única gana sobre las parciales (el género, o un
  // nombre a pocas letras): antes bastaba una parcial para declarar ambiguo y
  // los géneros terminados en -saurus quedaban casi todos sin edad.
  for (const records of [[genus,rec],[{...rec,taxon_name:'Prueba dos',taxon_no:9},rec]]) {
    const res=await lookup(...records);
    assert.equal(res.status,'found');
    assert.equal(res.taxon_no,'123');
  }
  assert.equal((await lookup(...Array(10).fill(rec))).candidates.length,10);
  assert.equal((await units(unit,unit,{...unit,unit_id:63})).length,2);
  const initial = S.data.ages[tx];
  assert.equal(test.setAge(tx,1,2,'manual'),false);
  assert.equal(test.setAge(tx,1,NaN,'manual'),false);
  await query(genus);
  assert.equal(S.data.ages[tx],initial);
  await query(rec);
  assert.equal(S.data.ages[tx].fad,12.3);
  assert.equal(S.data.ages[tx].lad,0);
  assert.equal(S.data.ages[tx].family,'Ejemplo');
  checkCSV('pbdb',/taxon_no=123.*orig_no=111.*accepted_no=123.*reference_no=9/);
  const exact = S.data.ages[tx];
  await query(rec,other);
  assert.equal(S.data.ages[tx],exact);
  const card={style:{},querySelectorAll:()=>[]};
  const pick={dataset:{i:'0',j:'1'},closest:()=>card};
  ctx.fakeModal={querySelectorAll:()=>[pick]};
  noopButton.onclick();
  assert.match(ctx.fakeModal.content,/taxon_no=567/);
  pick.onclick();
  checkCSV('pbdb',/taxon_no=567.*reference_no=11/);
  const selected=S.data.ages[tx];
  const chooseUnit={dataset:{pick:'0'}};
  const fields={'#ms-tx':{value:tx},'#ms-q':{value:'Unidad'},'#ms-go':{},
    '#ms-out':{isConnected:true,querySelectorAll:()=>[chooseUnit]}};
  ctx.fakeModal={querySelector:sel=>fields[sel]};
  test.openStrat();
  payload={success:{data:[unit]}};
  await fields['#ms-go'].onclick();
  assert.equal(S.data.ages[tx],selected);
  assert.match(fields['#ms-out'].innerHTML,/unit_id=12/);
  chooseUnit.onclick();
  assert.equal(S.data.ages[tx].fad,10);
  checkCSV('strat',/unit_id=12.*strat_name_id=44.*col_id=5.*refs=91,92/);
  console.log('OK · PaleoDB y Macrostrat con respuestas simuladas, elección, edades, dieta y trazabilidad CSV');
})().catch(e=>{console.error(e);process.exitCode=1});
