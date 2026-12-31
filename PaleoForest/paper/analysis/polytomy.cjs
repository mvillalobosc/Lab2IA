/* Scores the multifurcating trees in results/polytomy_trees.csv with the
   PaleoForest scorer (js/pipeline.js) and writes results/polytomy_js.csv.
   Run: node polytomy.cjs <dir containing js/ and examples/>  (default ../..) */
'use strict';
const fs=require('node:fs'), path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..','..'));
global.window=global;
vm.runInThisContext(fs.readFileSync(path.join(root,'js/pipeline.js'),'utf8'),{filename:'pipeline.js'});
const folders={Arackar:'Arackar_licanantay',Burkesuchus:'Burkesuchus_mallingrandensis',Chilesaurus:'Chilesaurus_diegosuarezi',
  Gonkoken:'Gonkoken_nanoi',Stegouros_R:'Stegouros_elengassen',Stegouros_F:'Stegouros_Frauenfelder',Atacamatitan:'Atacamatitan_chilensis'};
const lines=fs.readFileSync(path.join(__dirname,'results/polytomy_trees.csv'),'utf8').trim().split('\n').slice(1);
const scorers={};
const out=['set,tree,javascript,maxdegree'];
for(const line of lines){
  const [key,label,deg,...rest]=line.split(',');
  const nw=rest.join(',').replace(/^"|"$/g,'');
  if(!scorers[key]){
    const txt=fs.readFileSync(path.join(root,'examples',folders[key],'matrix.tnt'),'utf8');
    const {matrix,ordered,inactive,weights}=PFImport.matrix(txt,'en');
    scorers[key]=PFMakeTreeScorer(matrix,{ordered,inactive,weights});
  }
  const tree=parseNewick(nw);
  out.push([key,label,scorers[key](tree),maxDegree(tree)].join(','));
}
fs.writeFileSync(path.join(__dirname,'results/polytomy_js.csv'),out.join('\n')+'\n');
console.log(out.length-1,'trees scored');
