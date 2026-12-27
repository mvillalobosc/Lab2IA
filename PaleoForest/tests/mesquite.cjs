// Ejecutar con Node 18 o superior.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
global.window=global;
for(const f of ['pipeline','nexus','interchange'])vm.runInThisContext(read('js/'+f+'.js'));
function same(x,y,extras=[]){
 for(const k of ['taxa','matrix','ordered','weights','inactive',...extras])
   assert.deepEqual(JSON.parse(JSON.stringify(x[k])),JSON.parse(JSON.stringify(y[k])),k);
}
for(const [stem,original] of [['Gonkoken_nanoi','S1.nex'],['Stegouros_Frauenfelder','Soto.nex'],['Stegouros_elengassen'],['Arackar_licanantay'],['Chilesaurus_diegosuarezi'],['Burkesuchus_mallingrandensis']]){
 const src='examples/'+stem+'/';
 const m=PFImport.matrix(read(src+'matrix.tnt'),'es');
 const mx=original?PFExchange.matrix(read(src+original),'es'):m;
 same(m,mx);
 const forest=PFImport.trees(read(src+'trees.nwk'),mx.taxa,'es');
 const tnt=PFExchange.tntTrees(mx,forest);
 const backTNT=PFImport.trees(tnt,mx.taxa,'es');
 const ast=tree=>PFImport.serialize(PFImport.newick(tree));
 assert.deepEqual(backTNT.map(ast),forest.map(ast));
 const nx=PFExchange.exportNexus(mx,forest);
 const back=PFNexus.read(nx,'es');
 same(mx,back,original?['polymorphs']:[]);
 assert.equal((nx.match(/ TREE pf_/g)||[]).length,forest.length);
 if(original==='Soto.nex')assert.equal(Object.values(back.polymorphs).reduce((n,v)=>n+Object.keys(v).length,0),6);
 console.log(stem, m.taxa.length,m.nchar,forest.length,'OK');
}
const source=`#NEXUS
BEGIN DATA;
DIMENSIONS NTAX=4 NCHAR=6;
FORMAT DATATYPE=STANDARD SYMBOLS="012" MISSING=? GAP=-;
MATRIX
 'O''Brien A' 00(12)100
 B_B 01{01}1?0
 C 110001
 D 10-0?1
;
END;
BEGIN ASSUMPTIONS;
TYPESET * selected = ord: 2 4, unord: 1 3 5-6;
WTSET * selected = 2: 1, 0.5: 2-3, 1: 4-6;
EXSET * masked = 5;
END;`;
const m=PFNexus.read(source,'es');
assert.deepEqual(m.ordered,[1,3]);
assert.deepEqual(m.inactive,[4]);
assert.deepEqual(m.weights,{0:2,1:0.5,2:0.5});
assert.equal(m.polymorphs["O'Brien A"][2],'12');
same(m,PFNexus.read(PFExchange.exportNexus(m),'es'),['polymorphs']);
for(const lang of ['es','en','pt']){
 for(const [a,b] of [['NCHAR=6','NCHAR=10'],['STANDARD','DNA'],['STANDARD','STANDARD INTERLEAVE'],['B_B','C'],['2 4','2 8']]){
   assert.throws(()=>PFNexus.read(source.replace(a,b),lang));
 }
}
console.log('OK · NEXUS / TNT · estados, pesos, exclusiones y errores');
