"""Focal relationships and overlap for the intensive searches of matrix F (deep/)."""
from pathlib import Path
from collections import Counter
import json, csv
from focal import clades as newick, frauenfelder, prune, WILDCARDS
BASE=Path(__file__).resolve().parent
rows=[]; sets={}
for stem in ['F17_deep','F18_deep','F17_r1000','F18_r1000']:
    meta=json.load(open(BASE/'deep'/(stem+'.json')))
    trees=[l for l in (BASE/'deep'/(stem+'.nwk')).read_text().splitlines() if l.strip()]
    keys=set(); cnt=Counter(); strict=None; red=None
    for t in trees:
        node,nodes=newick(t)
        keys.add(frozenset(nodes))
        for k,v in frauenfelder(nodes).items(): cnt[k]+=bool(v)
        strict=nodes if strict is None else strict&nodes
    sets[stem]=keys
    rows.append([stem,meta['seed'],meta['best'],len(trees),len(keys),meta['truncated'],round(meta['secs']),len(strict)]+[cnt[k] for k in ['parankylosaur_quartet_reduced','Stegouros_SAMA_pair_reduced','Stegouros_Antarctopelta_pair_reduced','Antarctopelta_SAMA_pair_reduced','Cedarpelta_Chuanqilong_Liaoningosaurus_reduced']])
# overlap with each other and with the 698-step runs
for stem in ['F17','F18','F19']:
    trees=[l for l in (BASE/'replicates'/(stem+'.nwk')).read_text().splitlines() if l.strip()]
    sets[stem]={frozenset(newick(t)[1]) for t in trees}
ov=[[a,b,len(sets[a]&sets[b])] for a in ['F17_deep','F18_deep','F17_r1000','F18_r1000'] for b in sets if b!=a]
with open(BASE/'results/deep.csv','w',newline='') as f:
    w=csv.writer(f,lineterminator='\n'); w.writerow('run seed steps trees distinct truncated seconds strict_clades quartet_reduced Stegouros_SAMA Stegouros_Antarctopelta Antarctopelta_SAMA Cedarpelta_group'.split()); w.writerows(rows)
with open(BASE/'results/deep_overlap.csv','w',newline='') as f:
    w=csv.writer(f,lineterminator='\n'); w.writerow(['run','other','shared_topologies']); w.writerows(ov)
for r in rows: print(r)
for o in ov: print(o)
