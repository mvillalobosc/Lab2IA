"""Independent scoring of multifurcating trees.
Builds, for each of the seven fixed examples, the strict and majority-rule
consensus of the primary tree set, plus trees with randomly collapsed internal
nodes, and scores them by dynamic programming (Sankoff) over nodes of any
degree. Run python polytomy.py build, then node polytomy.cjs, then
python polytomy.py compare. Python 3.10+ and NumPy.
"""
from pathlib import Path
from collections import Counter
from functools import lru_cache
import csv, json, random, sys
import numpy as np
from check import BASE, OUT, PATHS, parse, matrix, read, save

EX = BASE.parent.parent/'examples'

def consensus(clades_list, threshold):
    """Clades present in at least threshold * len(trees) of the trees."""
    m = len(clades_list)
    f = Counter(c for s in clades_list for c in s)
    return {c for c, n in f.items() if n > threshold * m - 1e-9} if threshold == 1 else {c for c, n in f.items() if 2 * n > m}

def tree_from_clades(clades, taxa, root):
    """Rooted tree (nested tuples) from a compatible set of clades."""
    ingroup = frozenset(t for t in taxa if t != root)
    def build(s):
        kids = [c for c in clades if c < s]
        maximal = [c for c in kids if not any(c < d for d in kids)]
        covered = frozenset().union(*maximal) if maximal else frozenset()
        parts = [build(c) for c in maximal] + sorted(s - covered)
        return tuple(parts) if len(parts) > 1 else parts[0]
    return (root, build(ingroup))

def to_newick(t):
    return t if isinstance(t, str) else '(' + ','.join(to_newick(k) for k in t) + ')'

def collapse(t, rnd, p):
    """Randomly collapse internal nodes (not the root) with probability p."""
    def rec(x, top):
        if isinstance(x, str): return [x]
        kids = []
        for k in x: kids.extend(rec(k, False))
        if not top and rnd.random() < p: return kids
        return [tuple(kids)]
    out = rec(t, True)
    return out[0] if len(out) == 1 else tuple(out)

def clusters_any(tree):
    allc = set()
    def visit(x):
        if isinstance(x, str): return frozenset([x])
        c = frozenset.union(*(visit(k) for k in x)); allc.add(c); return c
    allc.remove(visit(tree)); return allc

def sankoff_any(rows, order, trees):
    n = len(next(iter(rows.values())))
    q = 1 + max(int(d) for row in rows.values() for cell in row for d in cell if d.isdigit())
    z = np.arange(q, dtype=np.int32)
    diff = np.abs(z[:, None] - z[None, :])
    cost = np.where(np.isin(np.arange(n), order)[:, None, None], diff, (diff > 0).astype(np.int32))
    tips = {}
    for name, row in rows.items():
        a = np.full((n, q), 100000, dtype=np.int32)
        for i, s in enumerate(row):
            if s in ('?', '-'): a[i] = 0
            else:
                v = list(map(int, s))
                if i in order: a[i, min(v):max(v) + 1] = 0
                else: a[i, v] = 0
        tips[name] = a
    @lru_cache(None)
    def down(x):
        if isinstance(x, str): return tips[x]
        return sum((down(y)[:, None, :] + cost).min(axis=2) for y in x)   # any number of children
    out = [int(down(t).min(axis=1).sum()) for t in trees]
    down.cache_clear(); return out

def build():
    rnd = random.Random(2026)
    rows_out = []
    for key, folder in PATHS.items():
        text = (EX/folder/'matrix.tnt').read_bytes().decode('latin-1')
        rows, ordered = matrix(text)
        trees = [parse(l) for l in (EX/folder/'trees.nwk').read_text().splitlines() if l.strip()]
        # primary subsets as in the paper
        if key == 'Arackar': trees = trees[:96]
        if key == 'Chilesaurus': trees = [trees[i - 1] for i in (1, 2, 3, 4, 42, 43, 44, 45)]
        root = trees[0][0] if isinstance(trees[0][0], str) else trees[0][1]
        taxa = sorted(rows)
        cl = [clusters_any(t) for t in trees]
        cands = [('strict', tree_from_clades(consensus(cl, 1), taxa, root)),
                 ('majority', tree_from_clades(consensus(cl, 0.5), taxa, root))]
        for i in range(5):
            t = trees[rnd.randrange(len(trees))]
            cands.append((f'collapsed{i + 1}', collapse(t, rnd, 0.3)))
        for label, t in cands:
            deg = max(len(x) for x in _nodes(t))
            rows_out.append([key, label, deg, to_newick(t) + ';'])
    save('polytomy_trees.csv', 'set tree maxdegree newick', rows_out)
    print(len(rows_out), 'trees written')

def _nodes(t):
    if isinstance(t, str): return []
    out = [t]
    for k in t: out.extend(_nodes(k))
    return out

def compare():
    trees = read('polytomy_trees.csv')
    js = {(r[0], r[1]): int(r[2]) for r in read('polytomy_js.csv')}
    out = []; bad = 0
    for key, folder in PATHS.items():
        rows, ordered = matrix((EX/folder/'matrix.tnt').read_bytes().decode('latin-1'))
        mine = [r for r in trees if r[0] == key]
        py = sankoff_any(rows, ordered, [parse(r[3]) for r in mine])
        for r, p in zip(mine, py):
            j = js[(key, r[1])]
            out.append([key, r[1], r[2], p, j, p == j]); bad += p != j
    save('polytomy.csv', 'set tree maxdegree python javascript agree', out)
    print(len(out), 'trees compared,', bad, 'disagreements')

if __name__ == '__main__':
    {'build': build, 'compare': compare}[sys.argv[1]]()
