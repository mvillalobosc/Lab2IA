/*
 * Recalculate scores, summaries, candidate partitions, ties and annotated trees.
 * Node.js 18+, no npm packages. Run with a trusted PaleoForest 2.1 source tree.
 * Usage: node reproduce.cjs . ./results
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const base = path.resolve(process.argv[2] || __dirname);
const dest = path.resolve(process.argv[3] || 'results');
const hashes = [];
function read(file) {
  const buf = fs.readFileSync(path.join(base, file));
  hashes.push([file, createHash('sha256').update(buf).digest('hex')]);
  try { return new TextDecoder('utf-8',{fatal:true}).decode(buf); }
  catch (_) { return new TextDecoder('windows-1252').decode(buf); }
}
vm.runInThisContext(read('js/pipeline.js'), {filename:'js/pipeline.js'});
const files = {
  Arackar:'Arackar_licanantay', Burkesuchus:'Burkesuchus_mallingrandensis',
  Chilesaurus:'Chilesaurus_diegosuarezi', Gonkoken:'Gonkoken_nanoi',
  Stegouros_R:'Stegouros_elengassen', Stegouros_F:'Stegouros_Frauenfelder',
  Atacamatitan:'Atacamatitan_chilensis'
};
const scores = [], rankings = [], assignments = [], summaries = [], medoids = [], nwk = [], sets = [];
const sum = a => a.reduce((s,x) => s+x,0);
const minima = a => {
  const m = Math.min(...a);
  return a.flatMap((x,i) => x === m ? [i] : []);
};
const canonical = labels => relabel(labels).join('|');
const status = (i,ties) => ties.includes(i) ? (ties.length===1 ? 'yes':'tied') : 'no';
const key = (t,index) => [...cladeKeys(t,index)].sort().join(';');
const csv = cell => /[",\n\r]/.test(String(cell)) ? '"'+String(cell).replace(/"/g,'""')+'"' : String(cell);
function table(file,header,rows) {
  for (const row of rows) assert.equal(row.length,header.length,file);
  fs.writeFileSync(path.join(dest,file),[header,...rows].map(r=>r.map(csv).join(',')).join('\n')+'\n');
}
function candidates(D) {
  // Same function calls and order as runPipelineAsync in js/app.js.
  const E = euclideanFromRows(D), rows = [];
  function add(method,target,labels,seed='') {
    const k = new Set(labels).size;
    rows.push({method,target,seed,k,labels,
      Dunn:method==='DBSCAN' ? 0 : dunn(D,labels),
      Connectivity:connectivity(D,labels,10), Silhouette:silhouette(D,labels)});
  }
  for (let s=2; s<=Math.min(15,D.length-1); ++s) {
    add('PAM',s,pam(E,s).clustering);
    add('K-Means',s,kmeans(D,s,50));
    add('FANNY',s,fanny(E,s,1.1,300).clustering);
    add('CLARA',s,clara(D,s,E).clustering,2+s);
    add('SOM',s,somClusters(D,s,1000),2+s);
  }
  if (D.length>=5) add('DBSCAN','',dbscan(E,dbscanEps(E,4),5));
  if (D.length>=3) add('MST-kNN','',mstknn(E));
  const hv = hypervolume(rows);
  rows.forEach((row,i)=>row.hv=hv[i]);
  return rows.sort((a,b)=>b.hv-a.hv);
}
function describe(name,m,trees,ids) {
  const T=ids.length, n=m.taxa.length;
  const tr=ids.map(i=>trees[i]), D=rfMatrix(tr,m.taxa);
  const rows=candidates(D), best=rows[0], tied=rows.filter(x=>x.hv===best.hv);
  const num=i=>ids[i]+1;
  const groups=[...new Set(best.labels)].sort((a,b)=>a-b);
  const members=groups.map(g=>best.labels.flatMap((v,i)=>v===g?[i]:[]));
  const index = Object.fromEntries(m.taxa.map((x,i)=>[x,i]));
  // All trees in each analysis have one fixed terminal as sister to the ingroup.
  const outgroup=tr[0].children.find(x=>!x.children.length)?.name;
  assert.ok(outgroup);
  assert.ok(tr.every(t=>t.children.some(x=>x.name===outgroup)));
  const clades=tr.map(t=>cladeKeys(t,index));
  assert.ok(clades.every(c=>c.size===n-2));
  const freq = new Map();
  for (const c of clades) for (const k of c) freq.set(k,(freq.get(k)||0)+1);
  const strict=[...freq.values()].filter(v=>v===T).length;
  const majSet=[...freq.keys()].filter(k=>freq.get(k)>T/2);
  const majObserved=clades.some(c=>c.size===majSet.length && majSet.every(k=>c.has(k)));
  const dist=D.flatMap((row,i)=>Array.from(row.slice(0,i)));
  const pct=pcaRows(D,2).pct;
  // Exact ties on rounded distances, counted in integer hundredths.
  const I=D.map(row=>Array.from(row,d=>Math.round(d*100)));
  const globalSums=I.map(sum), globalTies=minima(globalSums);
  const clusterSums=I.map((row,i)=>sum(row.map((d,j)=>best.labels[i]===best.labels[j]?d:0)));
  const clusterTies=members.map(M=>minima(M.map(j=>clusterSums[j])).map(x=>M[x]));
  const selected=generalMedoid(D), selectedCM=clusterMedoids(D,best.labels);
  assert.ok(globalTies.includes(selected));
  assert.ok(clusterTies.every((tie,x)=>tie.includes(selectedCM[groups[x]])));
  for(const [i,r] of rows.entries()){
    rankings.push([name,i+1,r.method,r.k,r.Dunn,r.Connectivity,r.Silhouette,r.hv,
      r.target,r.seed,r.method==='DBSCAN'?r.labels.filter(x=>!x).length:'',
      r.hv===best.hv,canonical(r.labels)===canonical(best.labels),r.labels.join(' ')]);
  }
  for(let i=0;i<T;i++) {
    const j=groups.indexOf(best.labels[i]), size=members[j].length;
    assignments.push([name,num(i),best.labels[i],clusterSums[i]/(100*size),globalSums[i]/(100*T),
      status(i,clusterTies[j]),status(i,globalTies),
      size===1?'':clusterSums[i]/(100*(size-1)),globalSums[i]/(100*(T-1))]);
  }
  summaries.push([name,n,T,outgroup,new Set(tr.map(t=>key(t,index))).size,n-2,strict,majSet.length,majObserved,
    sum(dist)/dist.length,Math.min(...dist),Math.max(...dist),pct[0],pct[1],sum(pct),
    rows.length,tied.map(x=>x.method).join(' '),best.k,best.Dunn,best.Connectivity,best.Silhouette,best.hv,
    members.map(M=>M.length).join(' '),globalTies.map(num).join(' '),
    clusterTies.map(t=>t.map(num).join(' ')).join(' | '),num(selected),
    groups.map(g=>num(selectedCM[g])).join(' ')]);
  function emit(i,role,N,roleTies) {
    const tree=nodeSupport(tr[i],tr,m.taxa), support=[];
    function encode(node,root=false) {
      if (!node.children.length) return PFImport.serialize(node).replace(/;$/,'');
      if (!root) support.push(node.support);
      const suffix=root?'':String(Math.round(1000*node.support)/10);
      return '('+node.children.map(x=>encode(x)).join(',')+')'+suffix;
    }
    const text=encode(tree,true)+';';
    assert.equal(key(parseNewick(text),index),key(tr[i],index));
    support.sort((a,b)=>a-b);
    const L=support.length;
    assert.equal(L,n-2);
    assert.deepEqual(support,[...clades[i]].map(k=>freq.get(k)/T).sort((a,b)=>a-b));
    const mean=sum(support)/L, median=(support[Math.floor((L-1)/2)]+support[Math.floor(L/2)])/2;
    const total=role==='global'?globalSums[i]:clusterSums[i];
    nwk.push(text);
    medoids.push([name,role,num(i),roleTies.length,N,total/(100*N),N===1?'':total/(100*(N-1)),
      mean,median,support.filter(x=>x===1).length,support.filter(x=>x<0.5).length,
      support.filter(x=>x===0.5).length,nwk.length]);
  }
  for (const i of globalTies) emit(i,'global',T,globalTies);
  clusterTies.forEach((tie,j)=>tie.forEach(i=>emit(i,'cluster_'+groups[j],members[j].length,tie)));
  console.log(name,'n='+T,'strict='+strict,'majority='+majSet.length,'winner='+tied.map(x=>x.method).join('/'),
    'k='+best.k,'HV='+best.hv,'GM='+globalTies.map(num).join('/'),'CM='+clusterTies.map(t=>t.map(num).join('/')).join(';'));
}
for (const [name,dir] of Object.entries(files)) {
  const raw=read('examples/'+dir+'/matrix.tnt'), m=PFImport.matrix(raw,'en');
  const nw=PFImport.trees(read('examples/'+dir+'/trees.nwk'),m.taxa,'en');
  const trees=nw.map(parseNewick), ignored=findConsensusTrees(trees,m.taxa);
  assert.deepEqual(ignored,name==='Arackar'?[96]:[]);
  const ids=trees.flatMap((t,i)=>ignored.includes(i)?[]:[i]);
  assert.deepEqual(ids,ids.map((_,i)=>i)); // usable trees precede any consensus
  const run=ordered=>ids.map(i=>parsimonyScoreEx(trees[i],m.matrix,{...m,ordered}));
  const native=run(m.ordered), unordered=m.ordered.length?run([]):native;
  // Shift *only* the indices declared ordered. Do not reinterpret the full
  // zero-based ccode block (which can itself contain character zero).
  const shiftedList=m.ordered.map(c=>c-1);
  assert.ok(shiftedList.every(c=>c>=0));
  const shifted=m.ordered.length?run(shiftedList):native;
  let built=null;
  if(name==='Arackar'){
    const text=read('data/arackar/dataset.js');
    const sandbox={window:{}}; vm.runInNewContext(text,sandbox); const example=JSON.parse(JSON.stringify(sandbox.window.PF_DATA)); // the file may append fields after the JSON literal (2.2+)
    assert.deepEqual(example.ordered,m.ordered.map((x,i)=>x+(i<10?1:0)));
    built=run(example.ordered);
  }
  let embedded=[];
  if(name==='Chilesaurus') {
    const index=Object.fromEntries(m.taxa.map((x,i)=>[x,i]));
    const signatures=trees.map(t=>key(t,index));
    const saved=PFImport.trees(raw.match(/\btread\b[^;]*;/i)[0],m.taxa,'en');
    embedded=saved.map(nw=>signatures.indexOf(key(parseNewick(nw),index))).sort((a,b)=>a-b);
    assert.deepEqual(embedded,minima(native));
    assert.deepEqual(minima(shifted),minima(unordered));
  }
  for (const i of ids) scores.push([name,i+1,native[i],shifted[i],unordered[i],built?built[i]:'',
    native[i]===Math.min(...native),shifted[i]===Math.min(...shifted),unordered[i]===Math.min(...unordered),
    name==='Chilesaurus'?embedded.includes(i):'']);
  if (name==='Chilesaurus') {
    sets.push(['Chilesaurus_8',m,trees,minima(native)],['Chilesaurus_16',m,trees,minima(shifted)],
              ['Chilesaurus_100',m,trees,ids]);
  } else {
    sets.push([name,m,trees,ids]);
    if(name==='Arackar') sets.push(['Arackar_native',m,trees,minima(native)]);
  }
}
for(const item of sets) describe(...item);
fs.mkdirSync(dest,{recursive:true});
table('scores.csv',['dataset','tree','native','shifted','unordered','arackar_preset','min_native','min_shifted','min_unordered','in_embedded_tread'],scores);
table('partitions.csv',['dataset','rank','method','realized_k','dunn','connectivity','silhouette','hypervolume','input_k_or_som_side','seed','noise_count','top_score','matches_selected','labels_in_tree_order'],rankings);
table('assignments.csv',['dataset','tree','cluster','mean_within_incl_self','mean_global_incl_self','cluster_medoid','global_medoid','mean_within_excl_self','mean_global_excl_self'],assignments);
table('summary.csv',['dataset','taxa','trees','outgroup','unique','nonroot_clades','strict','majority','majority_tree_observed','mean_rf','min_rf','max_rf','pc1_pct','pc2_pct','pc12_pct','candidates','winning_methods','k','dunn','connectivity','silhouette','hypervolume','sizes','global_ties','cluster_ties','app_global','app_cluster'],summaries);
table('medoids.csv',['dataset','role','tree','tied_count','group_size','mean_rf_incl_self','mean_rf_excl_self','mean_frequency','median_frequency','unanimous','below_half','exactly_half','newick_line'],medoids);
fs.writeFileSync(path.join(dest,'medoids.nwk'),nwk.join('\n')+'\n');
table('inputs.csv',['file','sha256'],hashes);
// Diagnostic comparison to the 97-record summary, including the final
// multifurcating strict consensus. No parsimony score is computed for it.
{
  const raw=fs.readFileSync(path.join(base,'examples/Arackar_licanantay/trees.nwk'),'utf8');
  const all=raw.trim().split(/\r?\n/).map(parseNewick);
  const D=rfMatrix(all,leaves(all[0]));
  assert.equal(all.length,97);
  assert.ok(D[96].slice(0,96).every(v=>v===.16));
  const ranked=candidates(D);
  table('diagnostic97.csv',['rank','method','k','dunn','connectivity','silhouette','hypervolume','sizes','global','cluster_medoids','labels'],
    ranked.map((r,k)=>{
      const groups=[...new Set(r.labels)].sort((a,b)=>a-b);
      const members=groups.map(g=>r.labels.flatMap((l,i)=>g===l?[i]:[]));
      const meds=members.map(a=>minima(a.map(i=>sum(a.map(j=>Math.round(D[i][j]*100))))).map(v=>a[v]+1).join(' '));
      return [k+1,r.method,r.k,r.Dunn,r.Connectivity,r.Silhouette,r.hv,members.map(x=>x.length).join(' '),
        generalMedoid(D)+1,meds.join(' | '),r.labels.join(' ')];
    }));
}
