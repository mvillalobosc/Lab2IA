// The same labels must be available on cards and after manual matrix imports.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
const read=p=>{
  const b=fs.readFileSync(path.join(__dirname,'..',p));
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}
  catch{return new TextDecoder('windows-1252').decode(b)}
};
for(const f of ['js/pipeline','js/nexus','js/interchange','js/cases','js/species','data/arackar/dataset','data/cases'])
 vm.runInThisContext(read(f+'.js'),{filename:f});
assert.deepEqual(Object.keys(PFSpecies).sort(),PFCases.items.map(c=>c.key).sort());
let covered=0;
for(const c of PFCases.cases){
 const folder='examples/'+c.path+'/';
 const source=read(folder+'matrix.tnt'),raw=PFImport.matrix(source,'es');
 const mx=PFExchange.matrix(source,'es');
 assert.equal(mx.exampleKey,c.key);
 assert.deepEqual(mx.matrix,raw.matrix);
 assert.deepEqual(mx.ordered,raw.ordered);
 const expected=read(folder+'characters.txt').split(/\r?\n/).filter(l=>/^\d+\t/.test(l)).map(l=>l.split('\t')[2].trim());
 assert.equal(expected.length,c.nc);
 assert.deepEqual(mx.cnames,expected);
 const partial={...mx,cnames:['Custom label']};
 PFExchange.attachLabels(partial,'es');
 assert.equal(partial.cnames[0],'Custom label');
 assert.deepEqual(partial.cnames.slice(1),mx.cnames.slice(1));
 const blank={...mx,cnames:[]};
 const back=PFExchange.matrix(PFExchange.exportNexus(blank),'es');
 assert.deepEqual(back.cnames,mx.cnames);
 const modified=structuredClone(raw);
 delete modified.cnames;
 const row=modified.matrix[mx.taxa[0]];
 row[0]=(row[0]==='0'?'1':'0');
 PFExchange.attachLabels(modified,'es');
 assert.equal(modified.cnames,undefined);
 assert.equal(modified.exampleKey,undefined);
 covered+=expected.length;
}
assert.equal(PFCases.items.length,39);
assert.equal(PFCases.cases.length,27);
assert.equal(covered,5445);
assert.equal(PFCases.entries.length,44);
for(const c of PFCases.entries){
 assert.ok(PFCases.img(c.key));
 assert.ok(!PFCases.link(c).includes('/null'));
 const d=PFCases.data(c.key,'es'),tx=PFCases.focal(d);
 const n=d.matrix[tx].filter(PFCases.observed).length;
 const first=d.matrix[tx].findIndex(PFCases.observed);
 if(c.row)assert.equal(tx,c.row);
 const counts={calderensis:8,schilensis:69,grandis:33,urbinai:149,megaramphus:133,eudyptes:55,hadrokirus:46,'grandis-cole':35,'urbinai-cole':126,'megaramphus-cole':55};
 if(counts[c.key])assert.equal(n,counts[c.key],c.name);
 const texts=PFSpecies[c.key.split('-')[0]];
 assert.equal(texts.length,3);
 assert.ok(texts.every(t=>t.length>35));
 assert.ok(first>=0 && n>0 && d.cnames[first]);
 if(c.key==='arackar'){
  assert.equal(tx,'Arackar');assert.equal(n,83);assert.equal(first+1,156);
  assert.equal(PFCases.readState(d,first,tx,'es'),'1 · present');
  assert.equal(read('data/arackar/characters.txt'),read('examples/Arackar_licanantay/characters.txt'));
 }
}
console.log('OK ·',PFCases.items.length,'fichas,',PFCases.cases.length,'matrices,',covered,'descripciones al importar TNT y NEXUS');
