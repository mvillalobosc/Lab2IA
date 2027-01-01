'use strict';
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const repo=path.resolve(process.env.PF_ROOT||path.join(__dirname,'..','..'));
const outDir=path.join(__dirname,'deep'); fs.mkdirSync(outDir,{recursive:true});
global.window=global;
vm.runInThisContext(fs.readFileSync(path.join(repo,'js/pipeline.js'),'utf8'),{filename:'pipeline.js'});
require(path.join(repo,'js/search.js'));
async function main(){
  const key=process.argv[2]||'F';
  const folders={G:'Gonkoken_nanoi', R:'Stegouros_elengassen', F:'Stegouros_Frauenfelder', A:'Atacamatitan_chilensis'};
  const base=path.join(repo,'examples',folders[key])+'/';
  const meta=JSON.parse(fs.readFileSync(base+'info.json','utf8'));
  const seed=Number(process.argv[3]||meta.cfg.seed), reps=Number(process.argv[4]||200), hold=Number(process.argv[5]||1000), rit=Number(process.argv[6]||20), tag=process.argv[7]||'deep';
  const {taxa,matrix,ordered,inactive,weights}=PFImport.matrix(fs.readFileSync(base+'matrix.tnt','utf8'),'en');
  const config={ordered,inactive,weights,stripUninformative:false};
  const data=PFSearch.packData(matrix,taxa,config);
  const cfg={...meta.cfg,mode:'TBR',seed,replicates:reps,hold,ratchetIter:rit};
  const t0=Date.now(); let last=0;
  const out=await PFSearch.searchMPA(data,{...cfg,onProgress:(p)=>{const s=(Date.now()-t0)/1000; if(s-last>30){last=s; fs.appendFileSync(`${outDir}/log_${key}${seed}_${tag}.txt`,JSON.stringify({s:Math.round(s),...p})+'\n');}}});
  const trees=out.trees.map(t=>PFRootNewick(PFSearch.toNewick(t,taxa),meta.outgroup));
  const secs=(Date.now()-t0)/1000;
  fs.writeFileSync(`${outDir}/${key}${seed}_${tag}.nwk`,trees.map(v=>v.replace(/;?$/,';')).join('\n')+'\n');
  fs.writeFileSync(`${outDir}/${key}${seed}_${tag}.json`,JSON.stringify({key,seed,cfg,best:out.best,count:trees.length,truncated:out.truncated,secs,log:out.log},null,1)+'\n');
  console.log(key,seed,'best',out.best,'trees',trees.length,'truncated',out.truncated,'secs',secs);
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
