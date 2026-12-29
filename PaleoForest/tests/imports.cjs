/* Ejecutar con Node.js 18 o posterior: node tests/imports.cjs */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const dir = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(dir, rel), 'utf8');
global.window = global;
for (const file of ['js/pipeline.js', 'js/search.js', 'data/arackar/dataset.js']) {
  vm.runInThisContext(read(file), {filename: file});
}

function bundled() {
  const expected = {
    Domeykodactylus_ceciliae:[132,220,32,50,0],
    Megatherium_medinae:[18,34,2,300,0],
    Pelagornis_chilensis:[39,297,64,1,0],
    Pelagornis_Musser:[41,719,3,3,0],
    Goeppertella_taverai:[72,51,11,100,0],
    Lyreidus:[56,72,0,45,0],
    Homocopris_torulosus:[110,205,0,50,0],
    Eudyptes_calauina:[70,254,36,100,0],
    Hadrokirus_martini:[31,85,3,100,0],
    Pygoscelis_calderensis:[72,281,0,100,0],
    Stegouros_elengassen:[75,383,21,100,71],
    Stegouros_Frauenfelder:[66,190,0,100,58],
    Gonkoken_nanoi:[77,365,0,6,77],
    Arackar_licanantay: [88, 405, 24, 97, 77],
    Burkesuchus_mallingrandensis: [111, 448, 0, 100, 87],
    Chilesaurus_diegosuarezi: [62, 412, 34, 100, 0]
  };
  for (const name of fs.readdirSync(path.join(dir, 'examples'))) {
    const file = s => 'examples/' + name + '/' + s;
    const has = s => fs.existsSync(path.join(dir, file(s)));
    if (!has('matrix.tnt')) continue;
    const data = PFImport.matrix(read(file('matrix.tnt')), 'es');
    const {taxa, matrix, nchar, ordered} = data;
    const ages = has('ages.csv') ? PFImport.ages(read(file('ages.csv')), taxa) : {};
    const newicks = has('trees.nwk') ? PFImport.trees(read(file('trees.nwk')), taxa) : [];
    if (has('trees.tre')) {
      const tre = PFImport.trees(read(file('trees.tre')), taxa);
      assert.deepEqual(tre, newicks, 'TRE y Newick deben identificar las mismas topologías');
    }
    const shape = [taxa.length, nchar, ordered.length, newicks.length, Object.keys(ages).length];
    if (expected[name]) assert.deepEqual(shape, expected[name]);
    const pack = PFSearch.packData(matrix, taxa, data);
    const full = PFSearch.packData(matrix, taxa, {...data, stripUninformative: false});
    const rnd = PFSearch.mulberry32(23);
    for (let i = 0; i < 4; i++) {
      const tree = PFSearch.randomTree(taxa.length, rnd);
      const result = PFSearch.scoreFull(tree, pack);
      assert.equal(result, PFSearch.scoreFull(tree, full));
      const nw = PFSearch.toNewick(tree, taxa), parsed = parseNewick(nw);
      assert.equal(result, parsimonyScoreEx(parsed, matrix, data));
      const rooted = parseNewick(PFRootNewick(nw, taxa[i]));
      assert.equal(rooted.children[0].name, taxa[i]);
      assert.equal(rfMatrix([parsed,rooted], taxa)[0][1], 0);
      assert.equal(result, parsimonyScoreEx(rooted, matrix, data));
    }
    console.log(name, shape.join(' / '));
  }
  // La selección de caracteres de referencia en dataset.js es distinta al
  // ccode del archivo TNT. Validar aquí el ejemplo integrado, sin reemplazarlo.
  const {newicks, taxa, matrix} = PF_DATA;
  const trees = newicks.map(parseNewick);
  assert.deepEqual(findConsensusTrees(trees, taxa), [96]);
  trees.pop();
  assert.deepEqual(new Set(trees.map(t => parsimonyScoreEx(t, matrix, PF_DATA))), new Set([1322]));
  const D = rfMatrix(trees, taxa), groups = fanny(euclideanFromRows(D), 3, 1.1).clustering;
  assert.equal(generalMedoid(D) + 1, 92);
  assert.deepEqual(Object.values(clusterMedoids(D, groups)).map(i => i + 1), [90, 63, 72]);
}

function formats() {
  const sample = "xread\n'Example'\n3 3\n'A a' 0[0 1]?\nB 0 0 -\n'O''Brien' 123;\nccode -[/1 0.2 +[/2 1 ] 2;";
  const m = PFImport.matrix(sample, 'en');
  assert.deepEqual(m.taxa, ['A a','B',"O'Brien"]);
  assert.deepEqual(m.matrix['A a'], ['0','01','?']);
  assert.deepEqual(m.ordered, [1]);
  assert.deepEqual(m.inactive, [2]);
  assert.deepEqual(m.weights, {1:2});
  assert.deepEqual(PFImport.ccode('ccode +1.3 -2 /0.5 3;', 3, 1), {ordered:[0,2],inactive:[],weights:{2:0.5}});
  assert.throws(() => PFImport.ccode('ccode + 1.99999999999999999;', 3));
  for (const bad of [sample.replace('[0 1]', '[01'), sample.replace('B 0 0 -','B 0 -'), sample.replace('3 3', '3 4'), sample.replace('B 0 0 -',"'A a' 0 0 -")]) {
    assert.throws(() => PFImport.matrix(bad));
  }
  const newicks = PFImport.trees("[metadata]\n('A a':1.5,\n(B[&x=1]:1e-6,'O''Brien')99);(B,('A a','O''Brien'));", m.taxa);
  assert.equal(newicks.length, 2);
  assert.equal(parseNewick(newicks[0]).children[1].children[0].branch, '1e-6');
  assert.deepEqual(PFImport.taxa(newicks[0]), m.taxa);
  assert.deepEqual(PFImport.trees("tread 'Trees' (0 (1 2))* (1 (0 2)); proc/;", m.taxa), ["('A a',(B,'O''Brien'));","(B,('A a','O''Brien'));"]);
  assert.deepEqual(PFImport.trees('((A,B),C);((C,B),A);', null), ['((A,B),C);','((C,B),A);']);
  assert.deepEqual(PFImport.trees('(0 (1 2));', []), ['(0,(1,2));']);
  for (const bad of ['(A,,C);','(A,B;', '(A,B))','(A,A);', "('A,B);", '(A:xxx,B);', '(A,B);(A,C);', '(A,B,C);(A,B);', 'A', '(A,[x B)']) {
    assert.throws(() => PFImport.trees(bad, null, 'pt'));
  }
  assert.throws(() => PFImport.trees('(0 (1 3));', m.taxa, 'en'), /Unknown taxon/);
  const csv = '\ufeffTIPS;FIRST;LAST;SOURCE\n"A a";20,5;18;"R. ""Smith""; 2026"\nB;12.3;0;\n';
  const ages = PFImport.ages(csv, m.taxa);
  assert.equal(ages['A a'].fad, 20.5);
  assert.equal(ages['A a'].source, 'R. "Smith"; 2026');
  assert.equal(ages.B.lad, 0);
  assert.equal(PFImport.ages('taxon,fad,lad\nA,20,3').A.fad, 20);
  for (const line of ['B;20;;','B;-5;1;','B;12X;4;', 'B;12;20;', 'Q;12;2;', 'B;11;0;\nB;9;7;']) {
    assert.throws(() => PFImport.ages('TIPS;FIRST;LAST;SOURCE\n' + line, m.taxa));
  }
}

function calculations() {
  // Igual topología sin raíz. La máscara final de una palabra completa no
  // puede añadir bits fantasma cuando hay 32 o 64 taxones.
  for (const n of [31,32,33,64]) {
    const taxa = Array.from({length: n}, (_,i) => 't' + i);
    const rest = taxa.slice(2).join(',');
    const a = parseNewick('((t0,t1),' + rest + ');');
    const b = parseNewick('(t0,t1,(' + rest + '));');
    assert.equal(rfMatrix([a,b], taxa)[0][1], 0);
  }
  assert.throws(() => rfMatrix([parseNewick('(A,B);')], ['A','C']));
  assert.throws(() => rfMatrix([parseNewick('(A,B);')], ['A','B','C']));
  assert.throws(() => PFSearch.packData({A:['0'], B:[]}, ['A','B']));
  const tiny = [[0,1],[1,0]];
  assert.throws(() => pam(tiny, 3));
  assert.equal(connectivity(tiny, [1,1]), 0);
  assert.equal(silhouette(tiny, [1,1]), 0);
  assert.equal(dunn(tiny, [1,1]), 0);
  assert.deepEqual(classicalMDS(tiny), classicalMDS(tiny));
  assert.deepEqual(pcaRows([[0]]).scores, [[0,0]]);
  const worker = {importScripts(){}, self:{}, PFSearch};
  vm.runInNewContext(read('js/search-worker.js'), worker);
  const taxa = ['Taxon 1', "O'Brien", 'C,C', 'D'], labels = Object.fromEntries(taxa.map((t,i)=>[t,i]));
  const source = PFSearch.toNewick(PFSearch.ladderTree(4), taxa);
  assert.equal(PFSearch.toNewick(worker.toFlat(source, labels, 4), taxa), source);
  const rerooted = PFRootNewick("(('Taxon 1':1,'O''Brien':2):3,('C,C':4,D:5):6);", "O'Brien");
  assert.equal(rerooted, "('O''Brien':1,('Taxon 1':1,('C,C':4,D:5):9):1);");
  assert.throws(() => PFRootNewick(source, 'X', 'en'), /Missing outgroup/);
}

function customScoring() {
  const taxa = ['A','B','C','D'];
  const matrix = {A:['0','0'],B:['0','1'],C:['1','0'],D:['1','1']};
  const costs = {0:[[0,3],[3,0]]};
  const a = parseNewick('((A,B),(C,D));'), b = parseNewick('((A,C),(B,D));');
  assert.deepEqual([a,b].map(PFMakeTreeScorer(matrix, {costs})), [5,7]);
  assert.equal(parsimonyScoreEx(a, matrix, {costs}), 5);
  assert.equal(parsimonyScoreEx(b, matrix, {costs, weights:{0:2}, inactive:[1]}), 12);
  assert.equal(parsimonyScoreEx(a, matrix, {implied:3}), 0.25);
  for (const options of [{costs}, {implied:3}]) {
    const score = PFMakeTreeScorer(matrix, options);
    const pack = PFSearch.packData(matrix, taxa, options);
    const rnd = PFSearch.mulberry32(42);
    for (let i = 0; i < 15; i++) {
      const tree = PFSearch.randomTree(4, rnd), nw = PFSearch.toNewick(tree, taxa);
      const before = PFSearch.scoreFull(tree, pack);
      assert.equal(score(parseNewick(nw)), before);
      assert.equal(score(parseNewick(PFRootNewick(nw, taxa[i % 4]))), before);
    }
    assert.throws(() => score(parseNewick('(A,B,C,D);')), {code:'PF_UNSUPPORTED'});
  }
  assert.throws(() => PFMakeTreeScorer(matrix, {costs, implied:3}), {code:'PF_UNSUPPORTED'});
}

(async () => {
  assert.equal(await PFImport.text(new Blob(['árbol'])), 'árbol');
  assert.equal(await PFImport.text(new Blob([Uint8Array.from([225,114,98,111,108])])), 'árbol');
  bundled(); formats(); calculations(); customScoring();
  console.log('OK · Importación, parsimonia, RF, agrupamiento y manejo de entradas no válidas');
})().catch(e => { console.error(e); process.exitCode = 1; });
