// Ejecutar con Node.js 18 o posterior. Oráculos independientes, datos sintéticos y matrices integradas.
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
global.window=global;
for(const name of ['js/pipeline','js/search','js/nexus','js/interchange','js/mk','js/cases','data/arackar/dataset','data/cases']){
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),{filename:name});
}
const close=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps,a+' != '+b);
const random=PFSearch.mulberry32(103);
const taxa=['a','b','c','d','e'];
const matrix=(cols,tx=taxa)=>Object.fromEntries(tx.map((t,i)=>[t,cols.map(c=>c[i])]));
const toFlat=(tree,tx)=>{
  const flat=PFSearch.newTree(tx.length);
  let next=tx.length;
  function visit(node){
    if(!node.children.length)return tx.indexOf(node.name);
    assert.equal(node.children.length,2);
    const i=next++;
    flat.left[i]=visit(node.children[0]);flat.right[i]=visit(node.children[1]);
    flat.up[flat.left[i]]=flat.up[flat.right[i]]=i;
    return i;
  }
  flat.root=visit(tree);
  return flat;
};

// Sankoff explícito, sin máscaras ni orden de reducción por pares.
// Wagner usa intervalos cerrados para las celdas con estados múltiples.
function dp(tree,m,c,ordered,gap=false,nst=8){
  const states=Array.from({length:nst+Number(gap)},(_,i)=>i);
  function rec(node){
    if(!node.children.length){
      const value=m[node.name][c];
      if(value==='?' || (value==='-'&&!gap))return states.map(()=>0);
      const allowed=value==='-'?[nst]:[...value].map(x=>parseInt(x,36));
      const min=Math.min(...allowed),max=Math.max(...allowed);
      return states.map(s=>(ordered?s>=min&&s<=max:allowed.includes(s))?0:Infinity);
    }
    const children=node.children.map(rec);
    return states.map(s=>children.reduce((sum,v)=>sum+Math.min(...v.map((x,t)=>x+
      (ordered?Math.abs(t-s):Number(s!==t)))),0));
  }
  return Math.min(...rec(tree));
}
const shapes=['(a,b,c,d,e);','(e,d,c,b,a);','(a,(b,c,d),e);','((a,b),(c,d,e));','(((b,a),e),c,d);'];
const symbols=['0','1','2','3','?','-','01','12','13','012'];
let tested=0;
for(const gapAsState of [false,true])for(const ordered of [false,true]){
  for(let n=0;n<100;n++){
    const m=matrix([taxa.map(()=>symbols[Math.floor(random()*symbols.length)])]);
    const opts={ordered:ordered?[0]:[],gapAsState};
    for(const nw of shapes){
      const t=parseNewick(nw), expected=dp(t,m,0,ordered,gapAsState);
      assert.equal(parsimonyScoreEx(t,m,opts),expected);
      assert.equal(parsimonyScore(t,m,opts.ordered,8,gapAsState),expected);
      tested++;
    }
    const flat=PFSearch.randomTree(5,random), t=parseNewick(PFSearch.toNewick(flat,taxa));
    const d=PFSearch.packData(m,taxa,opts);
    assert.equal(PFSearch.scoreFull(flat,d),dp(t,m,0,ordered,gapAsState));
  }
}
console.log('OK ·',tested,'pruebas de politomías y 400 árboles binarios contra Sankoff');

// Enumeración de las 15 topologías sin raíz de cinco taxones.
// Cada una queda determinada por dos cerezas disjuntas y una punta central.
const trees=[];
for(const mid of taxa){
  const [a,...others]=taxa.filter(t=>t!==mid);
  for(const b of others){
    const pair=others.filter(t=>t!==b);
    trees.push(parseNewick('('+mid+',((' +a+','+b+'),('+pair.join(',')+')));'));
  }
}
const m=matrix(['00110','00112','21121',['01','1','0','1','0'],['12','1','0','1','0'],'0?111','1-001']);
const opts={ordered:[1,4],weights:{2:1.5},inactive:[5]};
const oracle=trees.map(tree=>m.a.reduce((total,_,i)=>total+(i===5?0:dp(tree,m,i,opts.ordered.includes(i))*(opts.weights[i]??1)),0));
const data=PFSearch.packData(m,taxa,opts);
const result=PFSearch.searchMP(data,{mode:'TBR',seed:27,replicates:4,ratchetIter:1,hold:100});
assert.equal(result.best,Math.min(...oracle));
const best=trees.filter((tree,i)=>oracle[i]===result.best);
assert.equal(result.trees.length,best.length);
const got=result.trees.map(t=>parseNewick(PFSearch.toNewick(t,taxa)));
assert.ok(best.every(tree=>got.some(g=>rfMatrix([tree,g],taxa)[0][1]===0)));
const sameTree=[parseNewick('(a,(b,(c,d)));'),parseNewick('((a,b),(c,d));')];
const support=nodeSupport(sameTree[0],sameTree,['a','b','c','d']);
assert.equal(support.children[1].support,1);
assert.equal(support.children[1].children[1].support,1);
const dist=rfMatrix(trees,taxa);
for(let i=0;i<trees.length;i++){
  const cherries=t=>t.children[1].children.map(n=>leaves(n).sort().join());
  const a=cherries(trees[i]);
  for(let j=0;j<trees.length;j++)assert.equal(dist[i][j],1-cherries(trees[j]).filter(x=>a.includes(x)).length/2);
}
const ambiguous=matrix([['0','1','0','1','02'],['0','1','0','1','12']]);
const split=parseNewick('((a,b),((c,d),e));');
close(parsimonyScoreEx(split,ambiguous,{ordered:[1],implied:3}),0.5);
console.log('OK · TBR y distancias RF de las 15 topologías sin raíz de cinco taxones');

// La raíz binaria representa el punto medio de una arista sin raíz.
// El modelo Mk debe dar la misma probabilidad tras cambiar esa arista.
const four=taxa.slice(0,4), flat=toFlat(parseNewick('((a,b),(c,d));'),four);
const rotated=toFlat(parseNewick('(a,(b,(c,d)));'),four);
const ln=(t,p,v)=>PFMk.treeLnL(t,p,0.35,v,new Float64Array(256));
let total=0;
for(let i=1;i<15;i++){
  const chars=PFMk.packMk(matrix([i.toString(2).padStart(4,'0')],four),four);
  total+=Math.exp(ln(flat,chars,true));
  close(ln(flat,chars,true),ln(rotated,chars,true));
}
close(total,1);
const partial=PFMk.packMk(matrix([['0','01','?','?']],four),four);
close(Math.exp(ln(flat,partial,true)),0.5);
const nine=[...'012345678'];
const wide=PFMk.packMk(matrix([nine],nine),nine);
assert.ok(Number.isFinite(PFMk.optLnL(PFSearch.ladderTree(nine.length),wide).lnL));
console.log('OK · Mk/Mkv, normalización, raíz, datos ambiguos y nueve estados');

const line=[0,1,2,10,11,12], D=line.map(x=>line.map(y=>Math.abs(x-y)));
const pamFit=pam(D,2);
assert.deepEqual([...pamFit.medoids].sort(),[1,4]);
close(dunn(D,pamFit.clustering),4);
assert.equal(connectivity(D,pamFit.clustering,1),0);
assert.ok(silhouette(D,pamFit.clustering)>0.8);
const dup=pam([[0,0,0],[0,0,0],[0,0,0]],3);
assert.equal(new Set(dup.clustering).size,3);
for(let trial=0;trial<20;trial++){
  const x=Array.from({length:14},()=>[random(),random()]);
  const E=euclideanFromRows(x),med=pam(E,3).medoids;
  const cost=chosen=>E.reduce((total,row)=>total+Math.min(...chosen.map(i=>row[i])),0);
  for(const j of med)for(let c=0;c<x.length;c++)if(!med.includes(c)){
    assert.ok(cost(med.map(i=>i===j?c:i))>=cost(med)-1e-10);
  }
}
const coords=classicalMDS(D,2), projected=euclideanFromRows(coords);
for(let i=0;i<D.length;i++)for(let j=0;j<D.length;j++)close(D[i][j],projected[i][j],1e-7);
const cycle=[[0,1,2,1],[1,0,1,2],[2,1,0,1],[1,2,1,0]];
const proj=classicalMDS(cycle,3);
close(proj.reduce((sum,row)=>sum+row[2]**2,0),0);
console.log('OK · PAM, intercambios, índices y proyección MDS con valor propio negativo');

const exported=PFExchange.exportNexus({taxa,matrix:m,...opts},['((a:1,b:2)91:3,(c,d,e));']);
assert.ok(exported.includes("('a':1,'b':2)'91':3"));
const nx=PFNexus.read(exported);
assert.deepEqual({...nx.matrix},m);
for(const field of ['weights','inactive','ordered'])assert.deepEqual(nx[field],opts[field]);
for(const c of PFCases.cases){
  if(c.key==='arackar')continue;
  const src=PFSamples[c.key], d=PFCases.data(c.key,'es');
  if(src.run)assert.equal(PFExchange.match(PFImport.matrix(src.tnt),'es')?.key,c.key);
  const t=parseNewick(d.newicks[0]);
  const cols=d.matrix[d.taxa[0]].length;
  for(const i of new Set([0,Math.floor(cols/2),cols-1,...d.ordered.slice(0,2)])){
    const ord=d.ordered.includes(i);
    assert.equal(charSteps(t,d.matrix,i,ord,d.nst||8,false),dp(t,d.matrix,i,ord,false,d.nst||8),c.key+' '+(i+1));
  }
}
console.log('OK · Intercambio de rótulos, longitudes, configuración y muestra de caracteres de las matrices TNT');

// Verificación completa optativa con programación dinámica de Sankoff.
// Se suministran al oráculo solo los estados y los costes, nunca el puntaje esperado.
function exhaustiveScores() {
  let count=0,analysis=0,cells=0;
  for(const c of PFCases.cases) {
    const d=PFCases.data(c.key,'es'), tx=d.taxa, size=tx.length;
    const index=new Map(tx.map((s,i)=>[s,i]));
    const ord=new Set(d.ordered), inactive=new Set(d.inactive), characters=[];
    for(let i=0;i<d.matrix[tx[0]].length;i++){
      if(inactive.has(i))continue;
      const ordered=ord.has(i), weight=d.weights?.[i]??1;
      const tips=tx.map(name=>[...d.matrix[name][i]].map(a=>parseInt(a,36)).filter(Number.isFinite));
      const states=[...new Set(tips.flat())].sort((a,b)=>a-b);
      const n=states.length;
      if(n<2)continue;
      const cost=states.map(a=>states.map(b=>ordered?Math.abs(a-b):Number(a!==b)));
      const v=new Float64Array(n*size*2);
      tips.forEach((tip,t)=>{
        if(!tip.length)return;
        for(let j=0;j<n;j++){
          let can=tip.includes(states[j]);
          if(ordered)can=states[j]>=Math.min(...tip)&&states[j]<=Math.max(...tip);
          v[t*n+j]=can?0:Infinity;
        }
      });
      characters.push({n,cost,v,weight,i,ordered});
    }
    function score(tree){
      const links=[];
      function walk(node) {
        if(!node.children.length)return index.get(node.name);
        return size+links.push(node.children.map(walk))-1;
      }
      const root=walk(tree);
      let total=0;
      for(const {v,n,cost,weight,i,ordered} of characters) {
        for(let x=0;x<links.length;x++){
          const children=links[x], base=(size+x)*n;
          for(let a=0;a<n;a++) {
            let sum=0;
            const row=cost[a];
            for(let j=0;j<children.length;j++){
              const offset=children[j]*n;
              let best=Infinity;
              for(let b=0;b<n;b++)best=Math.min(best,row[b]+v[offset+b]);
              sum+=best;
            }
            v[base+a]=sum;
          }
        }
        let best=Infinity;
        for(let j=0;j<n;j++)best=Math.min(best,v[root*n+j]);
        assert.equal(best,charSteps(tree,d.matrix,i,ordered,d.nst||8,false),c.key+' · '+(i+1));
        total+=weight*best;
      }
      return total;
    }
    const scorer=PFMakeTreeScorer(d.matrix,d);
    const trees=d.newicks.map(parseNewick);
    analysis+=trees.length-findConsensusTrees(trees,tx).length;
    if(PFSamples[c.key]?.reference)trees.push(parseNewick(PFSamples[c.key].reference));
    for(const t of trees){
      close(scorer(t),score(t));
      count++;cells+=characters.length;
    }
  }
  console.log('OK · Sankoff independiente en',count,'árboles,',analysis,'de análisis y',cells,'evaluaciones de carácter variable');
}
if(process.argv.includes('--completa'))exhaustiveScores();
