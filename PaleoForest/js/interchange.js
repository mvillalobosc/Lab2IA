/* Matrix exchange. NEXUS characters start at 1. Editor indices start at 0. */
(function(){
'use strict';
function quote(tx){return "'"+tx.replaceAll("'","''")+"'"}
// Interpret only unambiguous numbered state definitions. In particular, keep
// repeated state numbers in the original text instead of silently renumbering.
function description(text){
 const raw={name:text,states:[]};
 const parts=text.split(/(?:^|: |; )\((\d{1,2})\) /);
 if(parts.length===1 || parts.length!==1+2*(text.match(/\(\d{1,2}\)/g)||[]).length)return raw;
 const name=parts[0], states=[];
 for(let i=1;i<parts.length;i+=2){
   const index=Number(parts[i]);
   if(index<states.length||index>31||String(index)!==parts[i]||!parts[i+1])return raw;
   while(states.length<index)states.push('');
   states.push(parts[i+1]);
 }
 const suffix=states.map((label,i)=>label?'('+i+') '+label:'').filter(Boolean).join('; ');
 return (name?name+': ':'')+suffix===text?{name,states}:raw;
}
function ranges(xs){
  let parts=[];
  for(let i=0;i<xs.length;){
    const a=xs[i++]+1;
    while(i<xs.length && xs[i]===xs[i-1]+1)i++;
    const b=xs[i-1]+1;
    parts.push(a===b?String(a):a+'-'+b);
  }
  return parts.join(' ');
}
function exportNexus(m,newicks=[]){
 const cols=Array.from({length:m.matrix[m.taxa[0]].length},(_,i)=>i);
 const ord=new Set(m.ordered), off=new Set(m.inactive);
 const groups=new Map();
 let max=1;
 const rows=m.taxa.map(tx=>{
    const cells=m.matrix[tx].map((v,i)=>{
      if(v==='-'||v==='?')return v;
      const compact=v.replace(/\s+/g,"");
      for(const c of compact)max=Math.max(max,parseInt(c,36));
      const token=compact.toUpperCase();
      if(compact.length===1)return token;
      return m.polymorphs?.[tx]?.[i]===v?'('+token+')':'{'+token+'}';
    });
    return '    '+quote(tx)+'  '+cells.join('');
 });
 const labels=[], used=new Set();
 for(const c of cols){
   const text=m.cnames?.[c];
   if(!text)continue;
   let {name,states}=description(text);
   // A short heading can recur for different characters. Use the full
   // description for these homonyms, retaining the separate state labels.
   if(name && used.has(name.toLowerCase()))name=text;
   if(name)used.add(name.toLowerCase());
   max=Math.max(max,states.length-1);
   labels.push('    '+(c+1)+(name?' '+quote(name):'')+
     (states.length?' / '+states.map(s=>s?quote(s):'_').join(' '):''));
 }
 const symbols=Array.from({length:max+1},(_,i)=>i.toString(36).toUpperCase()).join(' ');
 const lines=['#NEXUS','[PaleoForest]'];
 if(Object.keys(m.costs||{}).length)lines.push('[Sankoff cost tables are external to this file. See the PaleoForest JSON project.]');
 if(m.gapAsState)lines.push('[Gaps treated as a separate state by PaleoForest. Restore the setting from the JSON project.]');
 lines.push('BEGIN TAXA;','  DIMENSIONS NTAX='+m.taxa.length+';','  TAXLABELS',...m.taxa.map(tx=>'    '+quote(tx)),'  ;','END;','',
   'BEGIN CHARACTERS;', '  DIMENSIONS NCHAR='+cols.length+';', '  FORMAT DATATYPE=STANDARD GAP=- MISSING=? SYMBOLS="'+symbols+'";',
   ...(labels.length?['  CHARSTATELABELS',labels.join(',\n')+';']:[]),
   '  MATRIX',...rows,'  ;','END;','','BEGIN ASSUMPTIONS;');
 const type=['unord','ord'].map((label,i)=>{
   const cs=cols.filter(c=>ord.has(c)===!!i);
   return cs.length?label+': '+ranges(cs):'';
 }).filter(Boolean);
 lines.push('  TYPESET * PFTypes = '+type.join(', ')+';');
 for(const c of cols){
   const w=m.weights?.[c]??1;
   if(!groups.has(w))groups.set(w,[]);
   groups.get(w).push(c);
 }
 if(groups.size>1||!groups.has(1))lines.push('  WTSET * PFWeights = '+Array.from(groups,([w,xs])=>w+': '+ranges(xs)).join(', ')+';');
 if(off.size)lines.push('  EXSET * PFInactive = '+ranges(cols.filter(c=>off.has(c)))+';');
 lines.push('END;');
 if(newicks.length){
   // Quote taxa even when they contain underscores. Avoid Newick / NEXUS space conversion.
   const render=node=>{
     let text=node.children.length?'('+node.children.map(render).join(',')+')':quote(node.name);
     if(node.children.length && node.name)text+=quote(node.name);
     if(node.branch!=null)text+=':'+node.branch;
     return text;
   };
   lines.push('','BEGIN TREES;');
   newicks.forEach((text,i)=>lines.push('  TREE pf_'+(i+1)+' = [&U] '+render(PFImport.newick(text))+';'));
   lines.push('END;');
 }
 return lines.join('\n')+'\n';
}
// Annotations depend on the actual rows and columns, not the file name,
// tree search settings, character weights or existence of a precomputed run.
function attachLabels(mx,lang){
 if(!window.PFCases || !mx?.taxa?.length)return mx;
 const n=mx.matrix[mx.taxa[0]].length;
 const compact=v=>String(v).replace(/\s+/g,'');
 for(const c of PFCases.cases){
   if(c.nt!==mx.taxa.length||c.nc!==n)continue;
   const sample=window.PFSamples?.[c.key];
   const src=c.key==='arackar'?window.PF_DATA:sample&&PFImport.matrix(sample.tnt,lang);
   if(!src||!src.taxa.every((tx,i)=>mx.taxa[i]===tx&&mx.matrix[tx]?.length===n&&
      mx.matrix[tx].every((v,j)=>compact(v)===compact(src.matrix[tx][j]))))continue;
   const prior=PFCases.get(mx.exampleKey);
   if(!prior||prior.source!==c.key)mx.exampleKey=c.key;
   const labels=sample?.cnames||src.cnames;
   if(labels)mx.cnames=labels.map((s,i)=>mx.cnames?.[i]?.trim()?mx.cnames[i]:s);
   break;
 }
 return mx;
}
function matrix(raw,lang,base=0){
 if(!/^\s*#NEXUS\b/i.test(raw))return attachLabels(PFImport.matrix(raw,lang,base),lang);
 const data=PFNexus.read(raw,lang);
 data.format='NEXUS';
 return attachLabels(data,lang);
}
function tntTrees(m,trees){
 const ids=new Map(m.taxa.map((tx,i)=>[tx,i]));
 function render(node){
  if(node.children.length)return '('+node.children.map(render).join(' ')+')';
  if(!ids.has(node.name))throw new Error('TNT · '+node.name);
  return ids.get(node.name);
 }
 return "tread 'PaleoForest'\n"+trees.map(t=>render(PFImport.newick(t))).join(' *\n')+"\n;\nproc/;\n";
}
// Attach the reproducible preset only if the taxa, their order, the cells and all
// active settings match a supplied matrix. A matching filename is insufficient.
function match(mx,l){
 if(!window.PFSamples||!window.PFCases||mx.gapAsState||Object.keys(mx.costs||{}).length)return null;
 const n=mx.matrix[mx.taxa[0]].length;
 for(const c of PFCases.cases){
  if(!PFSamples[c.key]?.run||c.nt!==mx.taxa.length||c.nc!==n)continue;
  const src=PFImport.matrix(PFSamples[c.key].tnt,l);
  if(!src.taxa.every((tx,i)=>mx.taxa[i]===tx&&mx.matrix[tx]?.length===n&&mx.matrix[tx].every((v,j)=>v===src.matrix[tx][j])))continue;
  const same=(a,b)=>{const set=new Set(a);return set.size===b.length&&b.every(x=>set.has(x))};
  if(!same(mx.ordered,src.ordered)||!same(mx.inactive,src.inactive))continue;
  if(!mx.matrix[mx.taxa[0]].every((_,i)=>(mx.weights?.[i]??1)===(src.weights[i]??1)))continue;
  return c;
 }
 return null;
}
window.PFExchange={attachLabels,matrix,exportNexus,tntTrees,match};
})();
