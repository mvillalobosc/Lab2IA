// Verificación independiente de los puntajes de Thalassocnus mediante Fitch.
// Enumera todos los árboles binarios no enraizados con nueve terminales.
// Uso: node verificar.cjs (sin dependencias)
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const rows=fs.readFileSync(__dirname+'/matrix.tnt','utf8').trim().split(/\r?\n/).slice(3,12).map(row=>row.trim().split(/\s+/));
const n=rows.length, nchar=33;
const states=rows.map(([taxon,s])=>{
  assert.equal(s.length,nchar);
  return Uint8Array.from(s, c=>c==='?'?7:1<<Number(c));
});
// Se enraíza en la arista del terminal 0. Cada bipartición se usa una
// sola vez porque se exige que el bit menor pertenezca al primer hijo.
function *enumerate(mask){
  const first=mask&-mask;
  if(mask===first){
    const i=Math.log2(first);
    yield {states:states[i],score:0,tree:rows[i][0]}; return;
  }
  const others=mask^first;
  for(let sub=others;sub;sub=(sub-1)&others){
    for(const left of enumerate(mask^sub)){
      for(const right of enumerate(sub))yield combine(left,right);
    }
  }
}
function combine(a,b) {
  const states=new Uint8Array(nchar);
  let score=a.score+b.score;
  for(let i=0;i<nchar;i++){
    const common=a.states[i]&b.states[i];
    if(!common)score++;
    states[i]=common||(a.states[i]|b.states[i]);
  }
  return {states,score,tree:'('+a.tree+','+b.tree+')'};
}
let best=Infinity,count=0,solutions=[];
const outgroup=enumerate(1).next().value;
for(const ingroup of enumerate((1<<n)-2)){
  const {tree,score}=combine(outgroup,ingroup);
  count++;
  if(score<best){best=score;solutions=[]}
  if(score===best)solutions.push(tree+';');
}
console.log({count,best,solutions});
assert.equal(count,135135);assert.equal(best,45);assert.equal(solutions.length,2);
