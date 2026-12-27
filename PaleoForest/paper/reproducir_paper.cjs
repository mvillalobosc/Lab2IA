// Repite bajo Node.js (18 o posterior) el pipeline topológico de PaleoForest (runPipelineAsync de js/app.js)
// sobre los seis casos del catálogo y escribe un JSON con las cifras de las tablas del paper y los
// cuatro apéndices (app1.csv a app4.txt) en la carpeta del JSON de salida.
// Uso desde la raíz de PaleoForest: node paper/reproducir_paper.cjs . paper/resultados.json
// Escribe resultados.json y app1.csv, app2.csv, app3.csv y app4.txt (apéndices del manuscrito) junto al JSON.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const home = path.resolve(process.argv[2]);
const out = process.argv[3];
const read = rel => fs.readFileSync(path.join(home, rel), 'utf8');
global.window = global;
for (const f of ['js/pipeline.js', 'js/nexus.js', 'js/cases.js', 'data/cases.js', 'data/arackar/dataset.js'])
  vm.runInThisContext(read(f), { filename: f });

const METHOD_KEYS = ['PAM', 'K-Means', 'FANNY', 'CLARA', 'SOM'];
const median = a => { const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r3 = x => Math.round(x * 1000) / 1000;

function bipCounts(trees, taxa) {
  const idx = Object.create(null); taxa.forEach((t, i) => idx[t] = i);
  const n = taxa.length, words = (n >> 5) + 1;
  const counts = new Map(); const perTree = [];
  for (const tr of trees) {
    const seen = new Set();
    for (const bs of bipartitions(tr, idx)) seen.add(canonicalKey(bs, words, n));
    perTree.push(seen);
    for (const k of seen) counts.set(k, (counts.get(k) || 0) + 1);
  }
  return { counts, perTree };
}

function analyse(key, opts = {}) {
  const data = PFCases.data(key, 'es');
  const taxa = data.taxa;
  let newicks = data.newicks.slice();
  let trees = newicks.map(parseNewick);
  // consenso anexado al final (misma regla que la app)
  const found = findConsensusTrees(trees, taxa);
  const consensusExcluded = found.length;
  if (found.length) { const keep = trees.map((_, i) => i).filter(i => found.indexOf(i) < 0); trees = keep.map(i => trees[i]); newicks = keep.map(i => newicks[i]); }
  // parsimonia
  const ordered0 = (data.ordered || []).slice();
  const cfg = { ordered: opts.baseOne ? ordered0.map(i => i - 1).filter(i => i >= 0) : ordered0, inactive: data.inactive || [], weights: data.weights || {}, costs: {}, base: 0, gapAsState: false, nst: data.nst || 8 };
  const scorer = PFMakeTreeScorer(data.matrix, cfg);
  const pars = trees.map(scorer);
  const best = Math.min(...pars);
  const notMP = pars.map((v, i) => v > best ? i : -1).filter(i => i >= 0);
  let origIndex = trees.map((_, i) => i);
  if (opts.optimalOnly && notMP.length) { origIndex = origIndex.filter(i => pars[i] === best); trees = origIndex.map(i => trees[i]); newicks = origIndex.map(i => newicks[i]); }
  const n = trees.length;
  // RF
  const D = roundMatrix2(rfMatrix(trees, taxa));
  const E = euclideanFromRows(D);
  const off = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off.push(D[i][j]);
  const distinct = new Set(trees.map(t => [...cladeKeys(t, Object.fromEntries(taxa.map((x, i) => [x, i])))].sort().join('|'))).size;
  const proj = pcaRows(D, 2);
  // agrupamiento
  const rows = [];
  const push = (method, labels) => rows.push({ method, k: new Set(labels).size, _labels: labels, Dunn: dunn(D, labels), Connectivity: connectivity(D, labels), Silhouette: silhouette(D, labels) });
  const kmax = Math.min(15, Math.max(2, Math.min(30, n - 1)));
  for (let k = 2; k <= Math.min(kmax, n - 1); k++) {
    for (const m of METHOD_KEYS) {
      if (m === 'PAM') push('PAM', pam(E, k).clustering);
      else if (m === 'K-Means') push('K-Means', kmeans(D, k));
      else if (m === 'FANNY') push('FANNY', fanny(E, k, 1.1).clustering);
      else if (m === 'CLARA') push('CLARA', clara(D, k, E).clustering);
      else if (m === 'SOM') push('SOM', somClusters(D, k));
    }
  }
  if (n >= 5) { const lb = dbscan(E, dbscanEps(E, 4), 5); rows.push({ method: 'DBSCAN', k: new Set(lb).size, _labels: lb, Dunn: 0, Connectivity: connectivity(D, lb), Silhouette: silhouette(D, lb) }); }
  if (n >= 3) push('MST-kNN', mstknn(E));
  const hv = hypervolume(rows); rows.forEach((r, i) => r.ConHyp = hv[i]);
  const sorted = rows.slice().sort((a, b) => b.ConHyp - a.ConHyp);
  const bestRow = sorted[0];
  const sameKey = l => l.join(',');
  const tiedTop = sorted.filter(r => Math.abs(r.ConHyp - bestRow.ConHyp) < 1e-9);
  const samePartition = tiedTop.every(r => sameKey(relabel(r._labels)) === sameKey(relabel(bestRow._labels)));
  // medoides
  const means = D.map(r => r.reduce((a, b) => a + b, 0) / r.length);
  const gmin = Math.min(...means);
  const gmTies = means.map((m, i) => Math.abs(m - gmin) < 1e-12 ? i : -1).filter(i => i >= 0);
  const gm = generalMedoid(D);
  const labels = bestRow._labels;
  const groups = {}; labels.forEach((l, i) => (groups[l] = groups[l] || []).push(i));
  const cm = {};
  for (const l of Object.keys(groups).sort((a, b) => a - b)) {
    const pts = groups[l];
    const wm = pts.map(p => pts.reduce((s, q) => s + D[p][q], 0) / pts.length);
    const mn = Math.min(...wm);
    cm[l] = { size: pts.length, medoids: pts.filter((p, i) => Math.abs(wm[i] - mn) < 1e-12).map(p => origIndex[p] + 1), meanWithin: mn };
  }
  // consenso y soporte
  const { counts } = bipCounts(trees, taxa);
  const perTree = bipartitions(trees[0], Object.fromEntries(taxa.map((x, i) => [x, i]))).length;
  let strict = 0, major = 0; for (const c of counts.values()) { if (c === n) strict++; if (c > n / 2) major++; }
  const mt = nodeSupport(parseNewick(newicks[gm]), trees, taxa);
  // Soporte de los nodos internos del medoide, sin contar la raíz (cuya frecuencia es trivialmente 1): así el número de nodos coincide con el de biparticiones no triviales.
  const sup = []; (function rec(nd) { if (!nd.children.length) return; if (nd !== mt) sup.push(nd.support); nd.children.forEach(rec); })(mt);
  const medoidKeys = new Set([...cladeKeys(trees[gm], Object.fromEntries(taxa.map((x, i) => [x, i])))]);
  // ¿todas las biparticiones del consenso estricto están en el medoide? (por construcción sí si freq = n)
  const unordScorer = PFMakeTreeScorer(data.matrix, { ...cfg, ordered: [] });
  const tntText = key === 'arackar' ? (() => { const b = fs.readFileSync(path.join(home, 'examples/Arackar_licanantay/matrix.tnt')); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (_) { return new TextDecoder('windows-1252').decode(b); } })() : window.PFSamples[key].tnt;
  const ccode0 = PFImport.matrix(tntText, 'es', 0).ordered || [];
  const ccode1 = ccode0.map(i => i - 1).filter(i => i >= 0);
  const s0 = PFMakeTreeScorer(data.matrix, { ...cfg, ordered: ccode0 }), s1 = PFMakeTreeScorer(data.matrix, { ...cfg, ordered: ccode1 });
  const app1 = trees.map((t, i) => ({ tree: origIndex[i] + 1, L_reported: pars[origIndex[i]], L_ccode_from_one: s1(t), L_ccode_from_zero: s0(t), L_unordered: unordScorer(t), optimal: pars[origIndex[i]] === best ? 'yes' : 'no' }));
  const app2 = sorted.map((r, i) => ({ rank: i + 1, method: r.method, k: r.k, Dunn: r.Dunn, Connectivity: r.Connectivity, Silhouette: r.Silhouette, hypervolume: r.ConHyp }));
  const app3 = trees.map((t, i) => { const l = labels[i]; const pts = groups[l]; const w = pts.reduce((s2, q) => s2 + D[i][q], 0) / pts.length; return { tree: origIndex[i] + 1, cluster: l, mean_within_cluster: w, mean_to_all: means[i], cluster_medoid: cm[l].medoids.includes(origIndex[i] + 1) ? (cm[l].medoids.length > 1 ? 'tied' : 'yes') : 'no', global_medoid: i === gm ? 'yes' : 'no' }; });
  const nwk = idx => { const tr = nodeSupport(parseNewick(newicks[idx]), trees, taxa); (function rec(nd) { if (nd.children.length) { nd.name = String(Math.round(nd.support * 1000) / 10); nd.children.forEach(rec); } })(tr); return PFImport.serialize(tr); };
  const app4 = [{ role: 'global medoid', tree: origIndex[gm] + 1, newick: nwk(gm) }];
  for (const l of Object.keys(cm)) for (const m of cm[l].medoids) app4.push({ role: 'cluster ' + l + ' medoid' + (cm[l].medoids.length > 1 ? ' (tied)' : ''), tree: m, newick: nwk(origIndex.indexOf(m - 1)) });
  return {
    app1, app2, app3, app4,
    key, name: data.name, nTaxa: taxa.length, nChar: data.nchar || Object.values(data.matrix)[0].length,
    orderedDeclared: cfg.ordered.length, treesInFile: data.newicks.length, consensusExcluded,
    parsBest: best, parsRange: [Math.min(...pars), Math.max(...pars)], suboptimal: notMP.length, analysed: n, distinct,
    bipPerTree: perTree, strict, major, meanRF: r3(off.reduce((a, b) => a + b, 0) / off.length), minRF: Math.min(...off), maxRF: Math.max(...off),
    pcaPct: proj.pct ? (() => { const tot = proj.pct.reduce((a, b) => a + b, 0); return proj.pct.slice(0, 2).map(x => Math.round(x / tot * 1000) / 10); })() : null, pcaRaw: proj.pct ? proj.pct.slice(0, 3) : null,
    parsUnordered: (() => { const sc = PFMakeTreeScorer(data.matrix, { ...cfg, ordered: [] }); const v = trees.map(sc); return [Math.min(...v), Math.max(...v)]; })(),
    selected: { method: bestRow.method, k: bestRow.k, Dunn: r3(bestRow.Dunn), Connectivity: Math.round(bestRow.Connectivity * 100) / 100, Silhouette: r3(bestRow.Silhouette), ConHyp: r3(bestRow.ConHyp) },
    tiedTop: tiedTop.map(r => r.method + ' k=' + r.k), samePartition,
    runnersUp: sorted.slice(1, 3).map(r => ({ method: r.method, k: r.k, ConHyp: r3(r.ConHyp) })),
    clusterSizes: Object.values(cm).map(c => c.size),
    globalMedoid: origIndex[gm] + 1, globalMedoidMean: r3(means[gm]), globalTies: gmTies.map(i => origIndex[i] + 1),
    clusterMedoids: cm,
    support: { nodes: sup.length, mean: Math.round(sup.reduce((a, b) => a + b, 0) / sup.length * 1000) / 10, median: Math.round(median(sup) * 1000) / 10, full: sup.filter(s => s >= 1 - 1e-9).length, below50: sup.filter(s => s < 0.5).length },
    candidates: rows.length,
    ranking: sorted.slice(0, 8).map(r => ({ method: r.method, k: r.k, Dunn: r3(r.Dunn), Connectivity: Math.round(r.Connectivity * 100) / 100, Silhouette: r3(r.Silhouette), ConHyp: r3(r.ConHyp) }))
  };
}

const results = {};
const t0 = Date.now();
for (const key of ['arackar', 'burkesuchus', 'chilesaurus', 'gonkoken', 'stegouros', 'stegouros-f']) {
  const t = Date.now();
  results[key] = analyse(key, key === 'chilesaurus' ? { optimalOnly: true, baseOne: true } : {});
  results[key].seconds = Math.round((Date.now() - t) / 100) / 10;
  console.log(key, results[key].analysed, 'árboles ·', results[key].selected.method, 'k=' + results[key].selected.k, 'hv', results[key].selected.ConHyp, '· medoide', results[key].globalMedoid, '·', results[key].seconds, 's');
}
results['chilesaurus-all'] = analyse('chilesaurus', { baseOne: true });
results['arackar-base1'] = analyse('arackar', { baseOne: true });
results['chilesaurus-dist'] = analyse('chilesaurus', { optimalOnly: true });
console.log('chilesaurus-all', results['chilesaurus-all'].analysed, results['chilesaurus-all'].selected.method, 'k=' + results['chilesaurus-all'].selected.k);
fs.writeFileSync(out, JSON.stringify(results, null, 1));
// apéndices
const order = ['arackar', 'burkesuchus', 'chilesaurus', 'gonkoken', 'stegouros', 'stegouros-f'];
const label = { arackar: 'Arackar', burkesuchus: 'Burkesuchus', chilesaurus: 'Chilesaurus (16 optimal)', gonkoken: 'Gonkoken', stegouros: 'Stegouros (Riguetti et al. 2022 matrix)', 'stegouros-f': 'Stegouros (Frauenfelder et al. 2022 matrix)' };
const csv = (rows, cols) => cols.join(',') + '\n' + rows.map(r => cols.map(c => r[c]).join(',')).join('\n') + '\n';
const a1 = [], a2 = [], a3 = [], a4 = [];
for (const k of order) { const R = results[k]; const src = k === 'chilesaurus' ? results['chilesaurus-all'] : R; src.app1.forEach(r => a1.push({ dataset: label[k].replace(' (16 optimal)', ''), ...r })); R.app2.forEach(r => a2.push({ dataset: label[k], ...r })); R.app3.forEach(r => a3.push({ dataset: label[k], ...r })); R.app4.forEach(r => a4.push({ dataset: label[k], ...r })); }
const dir = path.dirname(out);
fs.writeFileSync(path.join(dir, 'app1.csv'), csv(a1, ['dataset', 'tree', 'L_reported', 'L_ccode_from_one', 'L_ccode_from_zero', 'L_unordered', 'optimal']));
fs.writeFileSync(path.join(dir, 'app2.csv'), csv(a2, ['dataset', 'rank', 'method', 'k', 'Dunn', 'Connectivity', 'Silhouette', 'hypervolume']));
fs.writeFileSync(path.join(dir, 'app3.csv'), csv(a3, ['dataset', 'tree', 'cluster', 'mean_within_cluster', 'mean_to_all', 'cluster_medoid', 'global_medoid']));
fs.writeFileSync(path.join(dir, 'app4.txt'), a4.map(r => '# ' + r.dataset + ' · ' + r.role + ' · tree ' + r.tree + '\n' + r.newick + '\n').join('\n'));
console.log('total', Math.round((Date.now() - t0) / 1000), 's');
