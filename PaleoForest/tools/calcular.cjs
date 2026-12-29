// Node 18+. Repite en memoria la búsqueda documentada, sin escribir archivos.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const home = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(home, rel), 'utf8');
global.window = global;
for (const f of ['js/pipeline.js','js/cases.js']) vm.runInThisContext(read(f), {filename:f});
require('../js/search.js');

async function main(key, option) {
  if (!['gonkoken','stegouros','stegouros-f','atacamatitan','orretherium','aristonectes','notiomastodon','gondwananectes','wunyelfia','myobradypterygius','kaikaifilu','aristonectes-o','chilestylops','archaeotypotherium','johnbell','altitypotherium','thalassocnus','atacamichthys','caragua','mylodon','smilodon','hadrokirus','eudyptes','calderensis','goeppertella','lyreidus','homocopris','pelagornis','pelagornis-musser','domeykodactylus','medinae'].includes(key) ||
      (option && option !== '--solo-verificar') || process.argv.length > 4) {
    throw new Error('Uso · node tools/calcular.cjs gonkoken | stegouros | stegouros-f | atacamatitan | orretherium | aristonectes | notiomastodon | gondwananectes | wunyelfia | myobradypterygius | kaikaifilu | aristonectes-o | chilestylops | archaeotypotherium | johnbell | altitypotherium | thalassocnus | atacamichthys | caragua | mylodon | smilodon | hadrokirus | eudyptes | calderensis | goeppertella | lyreidus | homocopris | pelagornis | pelagornis-musser | medinae | domeykodactylus [--solo-verificar]');
  }
  const sample = PFCases.get(key);
  const dir = 'examples/' + sample.path + '/';
  const info = JSON.parse(read(dir + 'info.json'));
  const {taxa,matrix,nchar,ordered,inactive,weights} = PFImport.matrix(read(dir + 'matrix.tnt'),'es');
  assert.equal(taxa.length,info.nTax);
  assert.equal(nchar,info.nChar);
  assert.deepEqual(ordered,info.ordered);
  const config = {ordered,inactive,weights,stripUninformative:false};
  const expected = PFImport.trees(read(dir + 'trees.nwk'), taxa, 'es');
  assert.deepEqual(PFImport.trees(read(dir + 'trees.tre'),taxa,'es'),expected,'Los archivos TRE y NWK no coinciden');
  // Equivalencia exacta por biparticiones, independiente de la rotación de
  // las ramas y del orden de los árboles. No se usa la RF redondeada.
  const index = Object.fromEntries(taxa.map((name,i)=>[name,i]));
  const keys = trees => trees.map(tree => [...cladeKeys(tree,index)].sort().join('|')).sort();
  const score = PFMakeTreeScorer(matrix,config);
  const verify = entries => {
    const trees = entries.map(parseNewick);
    const scores = [...new Set(trees.map(score))];
    assert.deepEqual(scores,info.scores,'Puntajes distintos a los registrados');
    assert.equal(scores[0],info.best);
    assert.equal(trees.length,info.unique);
    const signatures = keys(trees);
    assert.equal(new Set(signatures).size,info.unique,'Topologías duplicadas');
    return signatures;
  };
  const stored = verify(expected);
  console.log(sample.name, sample.ref, '·', info.cfg.mode, '· semilla', info.cfg.seed);
  if (option === '--solo-verificar') {
    console.log('Archivos verificados ·', stored.length, 'árboles ·', info.best, 'pasos');
    return;
  }
  const start = performance.now();
  const data = PFSearch.packData(matrix,taxa,config);
  const result = await PFSearch.searchMPA(data,{
    ...info.cfg,
    onProgress: p => { if (p.finished) console.log('Réplica',p.rep+1,'/',info.cfg.replicates,'· mejor puntaje',p.best); }
  });
  assert.equal(result.best,info.best);
  assert.equal(result.unique,info.unique);
  assert.equal(result.truncated,info.truncated);
  const nw = result.trees.map(t => PFRootNewick(PFSearch.toNewick(t,taxa),info.outgroup));
  const generated = verify(nw);
  assert.ok(stored.every((value,i) => value === generated[i]), 'Las topologías difieren del conjunto guardado');
  console.log('Verificado ·', result.unique, 'árboles ·',result.best,'pasos ·',((performance.now()-start)/1000).toFixed(1),'s');
  if (result.truncated) console.log('Se alcanzó el límite de almacenamiento. La verificación solo cubre la muestra guardada.');
}

// MessageChannel mantiene vivo el proceso Node después de la búsqueda.
main(process.argv[2], process.argv[3]).then(
  () => process.stdout.write('', () => process.exit(0)),
  error => process.stderr.write(error.message + '\n', () => process.exit(1))
);
