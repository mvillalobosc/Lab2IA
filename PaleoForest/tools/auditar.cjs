// Node 18+ · Solo lectura salvo --exportar, que regenera los TSV de auditoría.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
const home=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(home,file),'utf8');
for(const id of ['js/pipeline','js/nexus','js/interchange','js/cases','js/chile-ages','js/species','js/evidence','data/arackar/dataset','data/cases'])vm.runInThisContext(read(id+'.js'),{filename:id});
const all=[['Matriz','Referencia','Nombre en la matriz','Uso','Caracteres','Con dato','Desconocidos','Inaplicables','Sin definición (carácter=estado)','Desde (Ma)','Hasta (Ma)','Fuente de la edad','Fuente del estudio','Carpeta','Número de fila','Árboles de análisis','Procedencia de los árboles','Pasos de los árboles de análisis','Límite de almacenamiento alcanzado']];
assert.deepEqual(Object.keys(PFEvidence).sort(),PFCases.items.map(x=>x.key).sort());
for(const c of PFCases.items){
 const e=PFEvidence[c.key];
 assert(e.nota.length>60&&e.nivel&&new URL(e.url).protocol==='https:',c.key);
 assert((window.PFFindings?.[c.key]?.texts||PFSpecies[c.key])?.length===3,c.key);
}
const issues=[['Matriz','Carácter (desde 1)','Estado','Filas afectadas','Filas del catálogo afectadas','Rótulo en la aplicación']];
const profiles=[['Ficha','Clave','Referencia','Carpeta','Fila','Terminales','Caracteres','Con dato','Con dato activo','Celdas con algún estado sin definición','Árboles de análisis','Desde (Ma)','Hasta (Ma)','Fuente de edad','Fuente del estudio','Nivel de identificación','Revisión','Fuente del registro']];
let rows=0,cells=0,scored=0,columns=0,trees=0,bad=0,badFocal=0,unknown=0,na=0,blank=0,ntaxa=new Set(),byCol=new Set(),nOrderedHoles=0,holesIn=new Set();
for (const c of PFCases.cases){
 const d=PFCases.data(c.key,'es'),off=new Set(d.inactive||[]),ordered=new Set(d.ordered||[]),missing=new Map();
 const focuses=new Set(PFCases.entries.filter(e=>(e.source||e.key)===c.key).map(e=>PFCases.focal({...d,key:e.key})));
 assert.equal(d.cnames.length,c.nc);
 const di=path.join(home,'examples',c.path);
 assert(fs.existsSync(path.join(di,'matrix.tnt')));
 const info=JSON.parse(read('examples/'+c.path+'/info.json'));
 const parsed=d.newicks.map(parseNewick),skip=new Set(findConsensusTrees(parsed,d.taxa));
 const forest=parsed.filter((_,i)=>!skip.has(i));
 assert.equal(forest.length,c.tr);
 const points=[...new Set(forest.map(PFMakeTreeScorer(d.matrix,d)))].sort((a,b)=>a-b);
 if(info.generate){assert.deepEqual(points,info.scores);assert.equal(info.unique,forest.length)}
 const method=info.generate?'Estimación local · '+info.cfg.mode+' · semilla '+info.cfg.seed+' · '+info.cfg.replicates+' réplicas':'Archivos heredados del proyecto';
 const cutoff=info.generate?(info.truncated?'Sí':'No'):'Sin registro';
 const labels=read('examples/'+c.path+'/characters.txt').split(/\r?\n/).filter(s=>/^\d+\t/.test(s)).map(s=>s.split('\t')[2].trim());
 assert.deepEqual(labels,d.cnames);
 columns+=d.cnames.length;trees+=c.tr;
 assert.equal(new Set(d.taxa).size,d.taxa.length);
 assert.equal(d.taxa.length,c.nt);
 assert.equal(d.newicks.length,c.tr+(c.key==='arackar'?1:0));
 for(const [position,tx] of d.taxa.entries()){
  const gaps=[],a=d.ages[tx];
  if(a)assert(Number.isFinite(a.fad)&&Number.isFinite(a.lad)&&a.fad>=a.lad&&a.lad>=0&&a.source?.trim(),c.key+' / '+tx);
  const vals=d.matrix[tx];assert.equal(vals.length,c.nc);
  rows++;ntaxa.add(tx);let count=0;
  for(const [i,code] of vals.entries()){
   cells++;
   if(code==='?'){unknown++;continue}
   if(code==='-'){na++;continue}
   assert(PFCases.observed(code));count++;scored++;
   const parts=[...code.replace(/\s+/g,'')];
   const nums=parts.map(n=>parseInt(n,36));
   if(!off.has(i)&&ordered.has(i)&&Math.max(...nums)-Math.min(...nums)+1>new Set(nums).size){nOrderedHoles++;holesIn.add(c.key)}
   let incomplete=false;
   for(const v of new Set(parts)){
    if(!PFCases.readState({matrix:{test:{[i]:v}},cnames:d.cnames},i,'test','es').includes('Sin definición verificada'))continue;
    gaps.push((i+1)+'='+v);incomplete=true;const id=i+'-'+v;
    if(!missing.has(id))missing.set(id,{i,v,n:0,tips:[]});
    const m=missing.get(id);m.n++;if(focuses.has(tx))m.tips.push(tx);
   }
   if(incomplete){bad++;if(focuses.has(tx))badFocal++;byCol.add(c.key+'-'+i)}
  }
  if(!count)blank++;
  all.push([c.key,c.ref,tx,focuses.has(tx)?'Ficha':'Comparación',vals.length,count,vals.filter(k=>k==='?').length,vals.filter(k=>k==='-').length,gaps.join(', '),a?.fad??'',a?.lad??'',a?.source||'',PFCases.link(c),c.path,position+1,c.tr,method,points.join(', '),cutoff]);
 }
 for(const {i,v,n,tips} of [...missing.values()].sort((a,b)=>a.i-b.i))issues.push([c.key,i+1,v,n,tips.join(', '),d.cnames[i]]);
}
for(const c of PFCases.entries){
 const d=PFCases.data(c.key,'es'),tx=PFCases.focal(d),row=d.matrix[tx],a=d.ages[tx],off=new Set(d.inactive||[]);
 const scored=row.filter(PFCases.observed).length;
 const missing=row.filter((v,i)=>PFCases.observed(v)&&PFCases.readState(d,i,tx,'es').includes('Sin definición verificada')).length;
 assert.ok(a&&a.fad>=a.lad&&a.lad>=0,'Edad de '+c.key);
 assert(scored&&c.tr&&PFCases.img(c.key));
 const ev=PFEvidence[c.key.split('-')[0]];
 assert(new URL(PFCases.link(c)).protocol==='https:');
 assert(all.some(r=>r[2]===tx&&r[13]===c.path&&r[3]==='Ficha'));
 profiles.push([c.name,c.key,c.ref,c.path,tx,c.nt,c.nc,scored,row.filter((v,i)=>!off.has(i)&&PFCases.observed(v)).length,missing,c.tr,a.fad,a.lad,a.source,PFCases.link(c),ev.nivel,ev.nota,ev.url]);
}
const snap={cards:PFCases.items.length,studies:PFCases.cases.length,choices:profiles.length-1,trees,columns,rows,uniqueRowLabels:ntaxa.size,blank,cells,scored,unknown,na,bad,badFocal,affectedColumns:byCol.size,undefinedPairs:issues.length-1,nOrderedHoles,holesIn:[...holesIn]};
const selections=all.slice(1).filter(x=>x[3]==='Ficha');
assert.equal(selections.length,profiles.length-1);
assert.equal(blank,0);
assert.equal(issues.slice(1).reduce((sum,i)=>sum+Number(i[3]),0),all.slice(1).reduce((sum,r)=>sum+(r[8]?r[8].split(', ').length:0),0));
const intervals=all.slice(1).filter(x=>x[9]!=='').length;
const disputed=new Set(profiles.slice(1).filter(x=>x[9]>0).map(x=>x[0])).size;
Object.assign(snap,{intervals,disputed});
console.log(JSON.stringify(snap));
assert.equal(cells,scored+unknown+na);
if(process.argv.includes('--exportar')){
 for(const [filename,table] of [['COBERTURA_260.tsv',profiles],['ESTADOS_260.tsv',issues],['FILAS_260.tsv',all]]){
  const clean=v=>String(v).replace(/[\r\n\t]+/g,' ').trim();
  fs.writeFileSync(path.join(home,filename),'\uFEFF'+table.map(r=>r.map(clean).join('\t')).join('\n')+'\n');
 }
 const json=JSON.stringify({profiles:profiles.slice(1),all:all.slice(1),issues:issues.slice(1),snap}).replace(/</g,'\\u003c');
 fs.writeFileSync(path.join(home,'Auditoria_PaleoForest_260.html'),read('tools/informe.html').replace('/*DATOS*/null',()=>json));
}
