// Node.js 18+. Etiquetas NEXUS y descripciones de las matrices incluidas.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['js/pipeline','js/nexus','js/interchange','data/arackar/dataset','data/cases'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'),{filename:f});
function verify(mx){
  const nx=PFExchange.exportNexus(mx);
  assert.match(nx,/CHARSTATELABELS/);
  const back=PFExchange.matrix(nx,'es');
  assert.deepEqual(back.cnames,mx.cnames);
  assert.deepEqual(back.taxa,mx.taxa);
  for(const tx of mx.taxa)assert.deepEqual(back.matrix[tx],mx.matrix[tx].map(v=>v.replace(/\s+/g,"")));
  assert.deepEqual(back.warnings,[]);
  assert.equal(PFExchange.exportNexus(back),nx);
  return nx;
}
for(const key of ['arackar',...Object.keys(PFSamples)]){
  const sample=PFSamples[key];
  const mx=key==='arackar'?PF_DATA:{...PFImport.matrix(sample.tnt,'es'),cnames:sample.cnames};
  assert.equal(mx.cnames.length,mx.matrix[mx.taxa[0]].length);
  const nx=verify(mx);
  if(['smilodon','mylodon','arackar'].includes(key))assert.match(nx,/\n    1 '[^\n]+' \/ '[^\n]+' '[^\n]+'/);
  if(key==='mylodon'){
    assert.ok(nx.includes("5 'Inclination of teeth: (0) teeth implanted vertically; (0)"));
    assert.ok(nx.includes("101 'Nasal width' / 'uniform along entire length' _ 'expands"));
  }
  console.log(key,mx.cnames.length,'OK');
}
const parse=labels=>PFNexus.read(`#NEXUS
BEGIN DATA;
DIMENSIONS NTAX=2 NCHAR=4;
FORMAT DATATYPE=STANDARD SYMBOLS="0 1 2";
${labels};
MATRIX
A 0(12)0?
B 011-
;
END;`,'en');
const mx=parse(`CHARSTATELABELS
  1 [foo] 'O''Brien, / [a]; _' / 'a 1' 'b/2' 'c,d', 2 / _ 'ojo',
  4 punta_del_hueso / ausente presente,`);
assert.deepEqual(mx.cnames,["O'Brien, / [a]; _: (0) a 1; (1) b/2; (2) c,d",'(1) ojo','','punta del hueso: (0) ausente; (1) presente']);
verify(mx);
const legacy=parse("CHARLABELS uno _ tres; STATELABELS 1 x y, 2 'a_b' _ z");
assert.deepEqual(legacy.cnames,['uno: (0) x; (1) y','(0) a_b; (2) z','tres','']);
verify(legacy);
for(const invalid of ['0 a','5 a','1 x, 1 y','2 a b','3 x / a b c d']){
  assert.throws(()=>parse('CHARSTATELABELS '+invalid),/CHARSTATELABELS/);
}
console.log('OK · CHARSTATELABELS / CHARLABELS / STATELABELS');
