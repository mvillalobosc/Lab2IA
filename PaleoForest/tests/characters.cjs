// Ejecutar con node tests/characters.cjs. Usa el exportador real sin inicializar la interfaz.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>{
  const buf=fs.readFileSync(path.join(__dirname,'..',p));
  try { return new TextDecoder('utf-8',{fatal:true}).decode(buf); }
  catch { return new TextDecoder('windows-1252').decode(buf); }
};
global.window=global;
for(const f of ['js/cases.js','js/pipeline.js','js/interchange.js','data/cases.js','data/arackar/dataset.js'])
  vm.runInThisContext(read(f),{filename:f});
const inf=read('js/inferencia.js');
const model=inf.slice(inf.indexOf('function emptyMx('), inf.indexOf('const initialConfig'));
const {makeMatrix,tntString,loadTNT}=vm.runInThisContext(
  "(function(){const S={lang:'es'};"+model+";return {makeMatrix,tntString,loadTNT};})()"
);
function check(data) {
  const mx=makeMatrix(data), text=tntString(mx);
  const back=loadTNT(text.replace(/\n/g,'\r\n'),mx.name);
  for(const key of ['taxa','matrix','ordered','inactive','weights','cnames'])assert.deepEqual(back[key],mx[key],key);
  assert.deepEqual(back.cnames,data.cnames);
  assert.equal(tntString(back),text);
  return text;
}
// Compara cada lista con el paquete integrado y con los dos lectores de TNT.
const folders=fs.readdirSync(path.join(__dirname,'..','examples'),{withFileTypes:true}).filter(entry=>entry.isDirectory());
const counts={Arackar_licanantay:405,Mylodon_darwinii:383,Smilodon_populator:50};
let checked=0;
for(const {name:folder} of folders) {
  const base='examples/'+folder+'/';
  if(!fs.existsSync(path.join(__dirname,'..',base+'matrix.tnt')))continue;
  const source=read(base+'matrix.tnt'), raw=PFImport.matrix(source,'es');
  const arackar=folder==='Arackar_licanantay';
  const names=arackar?PF_DATA.cnames:Object.values(PFSamples).find(item=>item.tnt===source)?.cnames;
  const hasList=fs.existsSync(path.join(__dirname,'..',base+'characters.txt'));
  assert.ok(hasList || raw.cnames, folder);
  const original=hasList?read(base+'characters.txt').split(/\r?\n/).filter(l=>/^\d+\t/.test(l))
    .map(l=>l.split('\t')[2].trim()).map(x=>x==='-'?'':x):raw.cnames;
  assert.ok(names,folder+' · ejecute node tools/build.cjs antes de la prueba');
  assert.equal(names.length,raw.nchar,folder);
  assert.deepEqual(names,original,folder);
  const n=names.filter(Boolean).length;
  assert.equal(n,raw.nchar,folder);
  if(counts[folder]){assert.equal(n,counts[folder]);delete counts[folder];}
  const text=check(arackar?PF_DATA:{...raw,name:folder,cnames:names});
  assert.equal(PFImport.matrix(text.split('proc/;')[0]).cnames.filter(Boolean).length,n);
  console.log(folder,n,'descripciones sin pérdida');
  checked+=n;
}
assert.deepEqual(counts,{});
console.log('TNT · Total de descripciones verificadas',checked);
const base=PFImport.matrix('xread\n6 2\nA 010001\nB 111000; ccode + 0.2 ] 3 /4 5;','es');
const text=check({...base,name:'Prueba',cnames:[
  'Cráneo_mandibular: (0) débil; (1) fuerte [A; B]',
  '', 'ccode: (0) sí; (1) no', "Molar_2; borde {óseo} de O’Brien",
  'Cúspide: (0) baja; (0) alta', "Fosa: (0) 'pequeña'; (1) óptima"
]});
assert.match(text,/\{2 ccode sí no;/);
assert.equal(PFImport.matrix(text.replace('Cráneo_mandibular','Nuevo')).cnames[0].split(':')[0],'Nuevo');
assert.equal(PFImport.matrix(text.replace(/PF-CNAME-1 0 \S+ /,'PF-CNAME-1 0 % ')).cnames[0].split(':')[0],'Cráneo mandibular');
assert.equal(PFImport.matrix('xread\n1 1\na 0;cnames {0 Test chico grande;;ccode + 0;').cnames[0],'Test: (0) chico; (1) grande');
console.log('TNT · puntuación, espacios, tildes, estados, ediciones externas y metadatos incompletos OK');

const readState=PFCases.readState;
const state=(key,i,code)=>readState({cnames:PFSamples[key].cnames,matrix:{a:{[i-1]:code}}},i-1,'a');
assert.equal(state('gonkoken',348,'1'),'1 · angular');
assert.equal(state('mylodon',299,'0'),'0 · < 0.80');
assert.equal(state('mylodon',175,'1'),'1 · weakly developed');
assert.equal(state('mylodon',338,'0'),'0 · present');
assert.equal(state('mylodon',339,'0'),'0 · absent');
assert.equal(state('mylodon',5,'0'),'0 · Sin definición verificada');
assert.equal(state('mylodon',101,'1'),'1 · Sin definición verificada');
assert.equal(state('mylodon',1,'?'),'? · Sin dato');
assert.equal(state('mylodon',1,'-'),'– · No aplicable');
assert.match(state('smilodon',1,'02'),/^0 · .+ \/ 2 · straight$/);
console.log('OK · Lectura por taxón de estados simples, múltiples, faltantes y ambiguos');
