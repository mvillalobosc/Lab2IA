"""Post hoc checks of published focal relationships in the twelve saved searches.
Run from analysis/ using Python 3.10 or later. No additional packages needed.
Input Newicks are the supplied unlabelled binary trees without branch lengths.
"""
import csv
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent
REPLICATES = BASE / "replicates"
OUTPUT = BASE / "results"

# Each descendant set identifies a rooted clade in the supplied taxon sample.
def clades(line):
    stack, seen, nodes = [], set(), set()
    for t in re.findall(r'[()]|[^(),;\s]+', line):
        if t == '(':
            stack.append([])
        elif t == ')':
            children = stack.pop()
            assert len(children) == 2
            node = frozenset.union(*children)
            nodes.add(node)
            if stack:
                stack[-1].append(node)
        else:
            assert t not in seen and ':' not in t
            seen.add(t)
            stack[-1].append(frozenset([t]))
    assert not stack and node == seen
    return node, nodes

# Deleting terminals and suppressing unary nodes induces exactly these clades.
def prune(nodes, excluded):
    return {c-excluded for c in nodes if len(c-excluded) >= 2}

def gonkoken(nodes):
    # Alarcón-Muñoz et al. (2023), Fig. 5. Identify the sampled hadrosaurid
    # crown by the MRCA of Hadrosaurus and Edmontosaurus. Check the sequence
    # of immediate sisters along the stem, not merely a sister in a pruned tree.
    anchor = {'Hadrosaurus_foulkii', 'Edmontosaurus_regalis'}
    crown = min((c for c in nodes if anchor <= c), key=len)
    stem = ['Lophorhothon_atopus', 'Huehuecanauhtlus_tiquichensis',
            'Gonkoken_nanoi', 'Eotrachodon_orientalis']
    sequence = not crown.intersection(stem)
    for taxon in stem:
        crown = crown | {taxon}
        sequence = sequence and crown in nodes
    south = {'Kelumapusaura_machi','Huallasaurus_australis',
             'Bonapartesaurus_rionegrensis','Secernosaurus_koerneri'}
    north = {'Rhinorex_condrupus','Gryposaurus_latidens','Gryposaurus_notabilis',
             'Gryposaurus_monumentensis','Kritosaurus_navajovius'}
    return {'stem_order_Fig5':sequence, 'Austrokritosauria':south in nodes,
            'sister_to_Kritosaurini':all(c in nodes for c in [south,north,south|north])}

ST = 'Stegouros_elengassen'
K = 'Kunbarrasaurus_ieversi'
A = 'Antarctopelta_oliveroi'
S = 'SAMA_P40536'
P = {ST,K,A}

def riguetti(nodes):
    # Compare the two distinct placements separately (Riguetti et al. 2022).
    anky = P | {'Gargoyleosaurus_parkpinorum','Euoplocephalus_tutus','Pinacosaurus_grangeri'}
    steg = {'Stegosaurus_stenops_','Hesperosaurus_mjosi','Huayangosaurus_taibaii','Isaberrysaura_mollensis'}
    jak = {'Jakapil_kaniukura'}
    return {'parankylosaur_trio':P in nodes,
            'Jakapil_sister_Ankylosauria':anky in nodes and anky|jak in nodes,
            'Jakapil_sister_Eurypoda':all(c in nodes for c in [anky,steg,anky|steg,anky|steg|jak]),
            'Stegouros_Kunbarrasaurus_pair':{ST,K} in nodes,
            'Stegouros_Antarctopelta_pair':{ST,A} in nodes}

# Frauenfelder et al. (2022), Results, Fig. 8B. The species spelled
# Donyangopelta in the text is labelled Dongyangopelta in the data matrix.
WILDCARDS = {'Ahshislepelta_minor','Denversaurus_schlessmani','Dongyangopelta_yangyanensis',
             'Hylaeosaurus_armatus','Sauroplites_scutiger','Taohelong_jinchengensis',
             'Zhejiangosaurus_lishuiensis'}

def frauenfelder(nodes):
    assert WILDCARDS <= max(nodes,key=len)
    reduced = prune(nodes,WILDCARDS)
    other = {'Cedarpelta_bilbeyhallorum','Chuanqilong_chaoyangensis','Liaoningosaurus_paradoxus'}
    return {'parankylosaur_quartet_full':P|{S} in nodes,
            'parankylosaur_quartet_reduced':P|{S} in reduced,
            'Cedarpelta_Chuanqilong_Liaoningosaurus_reduced':other in reduced,
            'Stegouros_SAMA_pair_reduced':{ST,S} in reduced,
            'Stegouros_Antarctopelta_pair_reduced':{ST,A} in reduced,
            'Antarctopelta_SAMA_pair_reduced':{A,S} in reduced}


AT = 'Atacamatitan_chilensis'
SN = 'SNGM1'
CORE = {SN,'Malawisaurus','Nemegtosaurus','Rapetosaurus'}

def atacamatitan(nodes):
    # Rubilar-Rogers and Gutstein (2012) describe polytomies for both Chilean
    # specimens. Record the immediate sister group of Atacamatitan in each
    # binary tree: the smallest clade containing it, minus the taxon itself.
    sister = min((c for c in nodes if AT in c and len(c) > 1), key=len) - {AT}
    pair = min((c for c in nodes if {AT,SN} <= c), key=len)
    return {'sister_is_core_four':sister == CORE,
            'sister_is_core_plus_Aegyptosaurus':sister == CORE|{'Aegyptosaurus'},
            'sister_contains_SNGM1':SN in sister,
            'sister_has_at_most_five_taxa':len(sister) <= 5,
            'Atacamatitan_SNGM1_clade_at_most_seven_taxa':len(pair) <= 7,
            'sister_has_at_least_twenty_taxa':len(sister) >= 20}

def main():
    rows = []
    for k, seeds, test in [('G',[1,2,3],gonkoken),('R',[1,2,3],riguetti),('F',[17,18,19],frauenfelder),('A',[2,3,4],atacamatitan)]:
        sample = None
        for seed in seeds:
            p = REPLICATES / f'{k}{seed}.nwk'
            cfg = json.loads(p.with_suffix('.json').read_text())
            values = []
            for line in p.read_text().splitlines():
                if not line.strip():
                    continue
                tips,nodes = clades(line)
                if sample is None:
                    sample = tips
                assert sample == tips
                values.append(test(nodes))
            assert len(values) == cfg['count'] and cfg['seed'] == seed
            for label in values[0]:
                count = sum(v[label] for v in values)
                rows.append((k,seed,cfg['best'],label,count,len(values),count==len(values)))
    OUTPUT.mkdir(exist_ok=True)
    with (OUTPUT/'focal.csv').open('w',encoding='utf-8',newline='') as f:
        w = csv.writer(f,lineterminator='\n')
        w.writerow(['dataset','seed','steps','relationship','matches','retained','unanimous'])
        w.writerows(rows)

if __name__ == '__main__':
    main()
