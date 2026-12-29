// Every catalogue selection must resolve to a scored row present in every tree.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

global.window = global;
for (const src of ['js/pipeline.js', 'js/geoscale.js', 'js/chile-ages.js',
                   'js/cases.js', 'data/cases.js', 'data/arackar/dataset.js']) {
  vm.runInThisContext(fs.readFileSync(path.resolve(__dirname, '..', src), 'utf8'), {filename:src});
}

const keys = new Set(PFCases.entries.map(c => c.key));
assert.ok(keys.size > 0);
assert.equal(keys.size, PFCases.entries.length, 'Claves de análisis repetidas');
for (const card of PFCases.items) {
  assert.ok(keys.has(card.key), card.key + ' · ficha sin análisis');
}
const counts = new Map();
let total = 0, leavesChecked = 0;
for (const c of PFCases.entries) {
  const data = PFCases.data(c.key, 'es');
  assert.ok(data && data.newicks.length > 0, c.key + ' · faltan árboles');
  assert.equal(data.newicks.length, data.nTrees, c.key);
  const focal = PFCases.focal(data);
  if (c.row) assert.equal(focal, c.row, c.key);
  assert.equal(PFCases.profile(focal, data)?.key, c.key, c.key + ' · la fila abre otra ficha');
  assert.ok(data.matrix[focal]?.some(PFCases.observed), c.key + ' · fila sin datos');
  const taxa = new Set(data.taxa);
  assert.equal(taxa.size, c.nt, c.key);
  assert.equal(taxa.size, data.taxa.length, c.key + ' · taxón duplicado');
  assert.deepEqual(new Set(Object.keys(data.matrix)), taxa, c.key + ' · matrices y taxones distintos');
  assert.ok(taxa.has(focal), c.key + ' · falta el taxón focal');
  const trees = data.newicks.map(parseNewick);
  for (const [i, tree] of trees.entries()) {
    const label = c.key + ' · árbol ' + (i + 1);
    const tips = leaves(tree);
    assert.equal(tips.filter(t => t === focal).length, 1, label + ' · ' + focal);
    assert.equal(tips.length, taxa.size, label + ' · número de hojas');
    assert.deepEqual(new Set(tips), taxa, label + ' · etiquetas ausentes, repetidas o ajenas');
    leavesChecked += tips.length;
  }
  // A TNT file may include a final consensus. Validate its tips above but do
  // not count it as an additional tree available for comparative analyses.
  const usable = trees.length - findConsensusTrees(trees, data.taxa).length;
  assert.ok(usable > 0, c.key + ' · sin árboles al excluir el consenso');
  assert.equal(usable, c.tr, c.key + ' · recuento mostrado en la ficha');
  const source = c.source || c.key;
  if (counts.has(source)) assert.equal(counts.get(source), usable, c.key);
  counts.set(source, usable);
  total += trees.length;
}
const independent = [...counts.values()].reduce((n,v) => n + v, 0);
assert.equal(independent,2407);
const pel=PFCases.data('pelagornis-musser','es');
const author=PFImport.trees(PFSamples['pelagornis-musser'].reference,pel.taxa,'es');
assert.equal(author.length,1);
assert.deepEqual(leaves(parseNewick(author[0])).sort(),[...pel.taxa].sort());
assert.equal(PFMakeTreeScorer(pel.matrix,pel)(parseNewick(author[0])),2853);
assert.equal(pel.matrix.Pelagornis_chilensis[423],'3');
assert.match(PFCases.readState(pel,423,'Pelagornis_chilensis','es'),/Sin definición verificada/i);
console.log('OK ·', keys.size, 'selecciones,', counts.size, 'matrices,', independent,
  'árboles de análisis sin repetir matrices,', total, 'árboles leídos,', leavesChecked, 'hojas verificadas');
