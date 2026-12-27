/* Vary only the master seed. Node.js 24, no packages. Run: node seeds.cjs R 2
   Keys G, R, F, A. Original seeds 1, 1, 17, 2. Extra seeds 2, 3; 18, 19; or 3, 4 for A.
   With no arguments run all twelve searches sequentially. */
'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
process.chdir(__dirname);
global.window=global;
vm.runInThisContext(fs.readFileSync('js/pipeline.js','utf8'),{filename:'pipeline.js'});
require('./js/search.js');
const folders={G:'Gonkoken_nanoi', R:'Stegouros_elengassen', F:'Stegouros_Frauenfelder', A:'Atacamatitan_chilensis'};
async function run(key,seed){
  const base='examples/'+folders[key]+'/';
  const meta=JSON.parse(fs.readFileSync(base+'info.json','utf8'));
  const {taxa,matrix,ordered,inactive,weights}=PFImport.matrix(fs.readFileSync(base+'matrix.tnt','utf8'),'en');
  const config={ordered,inactive,weights,stripUninformative:false};
  const data=PFSearch.packData(matrix,taxa,config);
  const out=await PFSearch.searchMPA(data,{...meta.cfg,seed});
  const trees=out.trees.map(t=>PFRootNewick(PFSearch.toNewick(t,taxa),meta.outgroup));
  const score=PFMakeTreeScorer(matrix,config);
  const idx=Object.fromEntries(taxa.map((t,i)=>[t,i]));
  function getKeys(trees){
    return trees.map(t=>[...cladeKeys(parseNewick(t),idx)].sort().join('|')).sort();
  }
  assert(trees.every(t=>score(parseNewick(t))===out.best));
  assert.equal(new Set(getKeys(trees)).size,trees.length);
  if(seed===meta.cfg.seed){
    const original=PFImport.trees(fs.readFileSync(base+'trees.nwk','utf8'),taxa,'en');
    assert.deepEqual(getKeys(trees),getKeys(original));
    assert.equal(out.best,meta.best);
  }
  const stem='replicates/'+key+seed;
  fs.mkdirSync('replicates',{recursive:true});
  fs.writeFileSync(stem+'.nwk',trees.map(v=>v.replace(/;?$/,';')).join('\n')+'\n');
  fs.writeFileSync(stem+'.json',JSON.stringify({key,seed,best:out.best,count:trees.length,truncated:out.truncated},null,2)+'\n');
  console.log(key,seed,out.best,trees.length,out.truncated);
}
async function main(){
  if(process.argv[2]) return run(process.argv[2],Number(process.argv[3]));
  for(const key of Object.keys(folders))for(let i=0;i<3;i++)await run(key,(key==='F'?17:key==='A'?2:1)+i);
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
