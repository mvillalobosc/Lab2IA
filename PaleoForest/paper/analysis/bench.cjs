/* Timing of the tree-set summary for large sets: RF matrix, rounding, global
   medoid, and the candidate partitions of reproduce.cjs (PAM, k-means, FANNY,
   CLARA, SOM for 2..15 groups, DBSCAN, MST-kNN). Single thread.
   Usage: node bench.cjs <trees.nwk> <n1,n2,...> [dir with js/]  -> results/bench.csv (appends) */
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.resolve(process.argv[4]||path.join(__dirname,'..','..'));
global.window=global;
vm.runInThisContext(fs.readFileSync(path.join(root,'js/pipeline.js'),'utf8'),{filename:'pipeline.js'});
const all=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(l=>l.trim()).map(parseNewick);
const taxa=leaves(all[0]);
const out=path.join(__dirname,'results/bench.csv');
if(!fs.existsSync(out)) fs.writeFileSync(out,'file,trees,taxa,rf_s,candidates_s,total_s,rss_mb,global_medoid\n');
function candidates(D){
  const E=euclideanFromRows(D), rows=[];
  function add(method,target,labels){rows.push({method,target,k:new Set(labels).size,Dunn:method==='DBSCAN'?0:dunn(D,labels),Connectivity:connectivity(D,labels,10),Silhouette:silhouette(D,labels)});}
  for(let s=2;s<=Math.min(15,D.length-1);++s){add('PAM',s,pam(E,s).clustering);add('K-Means',s,kmeans(D,s,50));add('FANNY',s,fanny(E,s,1.1,300).clustering);add('CLARA',s,clara(D,s,E).clustering);add('SOM',s,somClusters(D,s,1000));}
  if(D.length>=5) add('DBSCAN','',dbscan(E,dbscanEps(E,4),5));
  if(D.length>=3) add('MST-kNN','',mstknn(E));
  return rows;
}
for(const n of process.argv[3].split(',').map(Number)){
  const tr=all.slice(0,n); if(tr.length<n){console.log('only',tr.length,'trees');break;}
  const t0=Date.now(); const D=roundMatrix2(rfMatrix(tr,taxa)); const t1=Date.now();
  const g=generalMedoid(D); candidates(D); const t2=Date.now();
  const rss=Math.round(process.memoryUsage().rss/1048576);
  const row=[path.basename(process.argv[2]),n,taxa.length,((t1-t0)/1000).toFixed(1),((t2-t1)/1000).toFixed(1),((t2-t0)/1000).toFixed(1),rss,g].join(',');
  console.log(row); fs.appendFileSync(out,row+'\n');
}
