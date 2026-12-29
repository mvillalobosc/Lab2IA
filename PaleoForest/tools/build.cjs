// Node.js 18+. Reconstruye los dos recursos locales. No recalcula árboles.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const home = path.resolve(__dirname,'..');
const read = rel => {
  const bytes = fs.readFileSync(path.join(home,rel));
  try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch (_) { return new TextDecoder('windows-1252').decode(bytes); }
};
global.window = global;
for (const f of ['js/pipeline.js','js/nexus.js','js/cases.js']) vm.runInThisContext(read(f),{filename:f});

const samples = window.PFSamples = {};
const runFields = ['cfg','nTax','nChar','ordered','unique','truncated','best','scores','log'];
for (const sample of PFCases.cases) {
  // Arackar usa la matriz y la configuración de referencia en data/arackar/.
  if (sample.key === 'arackar') {
    // Arackar vive en data/arackar/dataset.js (tools/prep.py); el bloque cnames
    // de su TNT se añade al final de ese archivo para que la ficha muestre
    // el nombre y los estados de cada carácter.
    const cn = PFImport.matrix(read('examples/' + sample.path + '/matrix.tnt'), 'es').cnames;
    assert.equal(cn.length,sample.nc);
    assert.ok(cn.every(label=>label.trim()));
    const dsPath = 'data/arackar/dataset.js';
    let ds = read(dsPath).replace(/\n\/\* cnames \*\/[^\n]*\n?$/, '\n');
    if (cn) ds = ds.replace(/\s*$/, '\n') + '/* cnames */ window.PF_DATA.cnames=' + JSON.stringify(cn) + ';\n';
    // Read the dated subset directly from its audited CSV on every build.
    const rows=read('examples/'+sample.path+'/ages.csv');
    assert.equal(rows,read('data/arackar/ages.csv'));
    const snapshot={window:{}};
    vm.runInNewContext(ds,snapshot);
    const current=snapshot.window.PF_DATA;
    current.ages=PFImport.ages(rows,current.taxa,'es');
    assert.equal(Object.keys(current.ages).length,sample.ages);
    const headerDS=ds.split('window.PF_DATA=')[0];
    delete current.cnames;
    ds=headerDS+'window.PF_DATA='+JSON.stringify(current)+';\n/* cnames */ window.PF_DATA.cnames='+JSON.stringify(cn)+';\n';
    fs.writeFileSync(dsPath, ds);
    // Export the same numbered list as for all other examples. Order flags
    // here describe the embedded study, whose ccode differs from the TNT.
    const scope={window:{}};
    vm.runInNewContext(ds,scope);
    const ord=new Set(scope.window.PF_DATA.ordered);
    const list=cn.map((label,i)=>{
      const type=ord.has(i)?'ordered':/\([2-9]\)/.test(label)?'multistate':'binary';
      return [i+1,type,label].join('\t');
    });
    const header=[
     '# Arackar licanantay. Rubilar-Rogers et al. (2021). https://doi.org/10.1016/j.cretres.2021.104802',
     '# Definiciones del bloque cnames de matrix.tnt. Numeración desde 1, como en la interfaz.',
     '# La columna de tipo sigue los 24 caracteres ordenados del ejemplo integrado. Véase METODOS.md.'
    ];
    const text=header.concat(list).join('\n')+'\n';
    fs.writeFileSync(path.join(home,'examples',sample.path,'characters.txt'),text);
    fs.writeFileSync(path.join(home,'data/arackar/characters.txt'),text);
    continue;
  }
  const dir = 'examples/' + sample.path + '/';
  const info = JSON.parse(read(dir + 'info.json'));
  const tnt = read(dir + 'matrix.tnt');
  const csv = sample.ages ? read(dir + 'ages.csv') : '';
  const nwk = read(dir + 'trees.nwk');
  const item = samples[sample.key] = {tnt,csv,nwk};
  // characters.txt: una línea por carácter, «número<TAB>tipo<TAB>definición con estados»;
  // las líneas que empiezan con # son comentarios. Se embebe como lista de cadenas.
  if (fs.existsSync(dir + 'characters.txt')) {
    const lines = read(dir + 'characters.txt').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'));
    const cn = [];
    for (const l of lines) {
      const m = l.match(/^(\d+)\t([^\t]*)\t(.*)$/);
      assert.ok(m, dir + 'characters.txt · línea sin formato: ' + l.slice(0, 40));
      assert.equal(+m[1], cn.length + 1, dir + 'characters.txt · numeración');
      cn.push(m[3].trim()==='-'?'':m[3].trim());
    }
    item.cnames = cn;
    assert.equal(cn.length, PFImport.matrix(tnt,'es').nchar, dir + 'characters.txt · número de caracteres');
  }
  if (['stegouros','stegouros-f','gonkoken','atacamatitan','orretherium','aristonectes','notiomastodon','gondwananectes','wunyelfia','myobradypterygius','kaikaifilu','aristonectes-o','chilestylops','archaeotypotherium','johnbell','altitypotherium','thalassocnus','atacamichthys','caragua','mylodon','smilodon','hadrokirus','eudyptes','calderensis','goeppertella','lyreidus','homocopris','pelagornis','pelagornis-musser','domeykodactylus','medinae'].includes(sample.key)) {
    for (const field of runFields) assert.ok(Object.hasOwn(info,field),dir + 'info.json · ' + field);
    item.run = Object.fromEntries(runFields.map(k=>[k,info[k]]));
  }
  const original={domeykodactylus:'matrix.nex',medinae:'matrix.nex',pelagornis:'matrix.nex','pelagornis-musser':'matrix.nex',homocopris:'matrix.nex',lyreidus:'matrix.nex',hadrokirus:'matrix.nex',eudyptes:'matrix.nex',calderensis:'matrix.nex',atacamichthys:'matrix.nex',gonkoken:'S1.nex','stegouros-f':'Soto.nex'}[sample.key];
  if(original){
    const m=PFNexus.read(read(dir+original),'es'), t=PFImport.matrix(tnt,'es');
    for(const k of ['matrix','taxa','weights','ordered','inactive'])assert.deepEqual(JSON.parse(JSON.stringify(m[k])),JSON.parse(JSON.stringify(t[k])),dir+' · '+k);
    item.polymorphs=m.polymorphs;
  }
  const data = PFCases.data(sample.key,'es');
  assert.deepEqual(PFImport.trees(read(dir + 'trees.tre'),data.taxa,'es'),data.newicks,dir + 'TRE y NWK no coinciden');
  if(info.reference?.file){
    item.reference = read(dir+info.reference.file);
    const refs=PFImport.trees(item.reference,data.taxa,'es');
    assert.equal(refs.length,1);
    assert.deepEqual(PFImport.trees(read(dir+'autores.tre'),data.taxa,'es'),refs);
    assert.equal(PFMakeTreeScorer(data.matrix,data)(parseNewick(refs[0])),info.reference.localSteps);
  }
  if (item.run) {
    assert.equal(data.nTrees,info.unique);
    assert.equal(data.nTaxa,info.nTax);
    assert.equal(data.nchar,info.nChar);
    assert.deepEqual(data.ordered,info.ordered);
    const score = PFMakeTreeScorer(data.matrix,data);
    const values = [...new Set(data.newicks.map(parseNewick).map(score))];
    assert.deepEqual(values,info.scores,dir + 'Puntajes no reproducibles');
    assert.equal(values[0],info.best);
  }
  console.log(sample.key, '·',data.nTaxa,'taxones ·',data.nTrees,'árboles');
}
const loader = /importScripts\('search\.js'\);/;
const worker = read('js/search-worker.js');
assert.ok(loader.test(worker),'Revise la ruta del motor en search-worker.js');
const source = read('js/search.js') + '\n' + worker.replace(loader,'');
new vm.Script(source, {filename:'local-worker.js'});
fs.mkdirSync(path.join(home,'data'),{recursive:true});
fs.writeFileSync(path.join(home,'data/cases.js'),'window.PFSamples='+JSON.stringify(samples)+';\n');
fs.writeFileSync(path.join(home,'js/local-worker.js'),'/* Local worker · see tools/build.cjs */\nwindow.PFWorkerSource='+JSON.stringify(source)+';\n');
console.log('Listos · data/cases.js · js/local-worker.js');
