"""Independent checks for the seven fixed PaleoForest 2.1 examples.
Run python check.py after node reproduce.cjs . results. Python 3.10+ and NumPy.
The parsers here deliberately target only the syntax of the supplied matrices and trees.
"""
from pathlib import Path
from collections import Counter
from functools import lru_cache
from itertools import combinations
from math import comb, floor
import statistics as st
import csv, json, re
import numpy as np

BASE = Path(__file__).resolve().parent
OUT = BASE/'results'
OUT.mkdir(exist_ok=True)
PATHS = dict(Arackar='Arackar_licanantay',Burkesuchus='Burkesuchus_mallingrandensis',
             Chilesaurus='Chilesaurus_diegosuarezi',Gonkoken='Gonkoken_nanoi',
             Stegouros_R='Stegouros_elengassen',Stegouros_F='Stegouros_Frauenfelder',
             Atacamatitan='Atacamatitan_chilensis')
def save(name,cols,rows):
    with (OUT/name).open('w',newline='',encoding='utf-8') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(cols.split())
        w.writerows(rows)
def read(name):
    with (OUT/name).open(encoding='utf-8') as f:
        return list(csv.reader(f))[1:]
def parse(s,names=None):
    stack=[]
    for t in re.findall(r'[()]|[^(),;\s*]+',s.strip()):
        if t=='(': stack.append([])
        elif t==')':
            node=tuple(stack.pop())
            if stack: stack[-1].append(node)
        else: stack[-1].append(names[int(t)] if names else t)
    assert not stack
    return node
def clusters(tree):
    allc=set()
    def visit(x):
        if isinstance(x,str):return frozenset([x])
        c=frozenset.union(*(visit(k) for k in x))
        allc.add(c)
        return c
    allc.remove(visit(tree))
    return frozenset(allc)
def matrix(text):
    m=re.search(r"(?m)^'*(\d+)\s+(\d+)\s*$",text)
    nc,nt=map(int,m.groups())
    rows={}
    for line in text[m.end():].splitlines():
        if not line.strip() or line.lstrip().startswith('&'):continue
        name,chars=line.split(None,1)
        chars="".join(chars.split())
        cells=re.findall(r'\[\d+\]|[0-9?-]',chars)
        assert len(cells)==nc,(name,len(cells),nc)
        rows[name.strip("'")]=[z.strip('[]') for z in cells]
        if len(rows)==nt:break
    assert len(rows)==nt
    match=re.search(r'(?i)\bccode\s+([^;]+);',text)
    ordered=[]
    if match:
        block=match[1].strip()
        if '[/1' in block:
            pairs=re.findall(r'([+-])\[/1\s+(\d+)',block)
            assert [int(i) for _,i in pairs]==list(range(nc))
            ordered=[int(i) for sign,i in pairs if sign=='+']
        elif block.startswith('+'):
            for val in re.findall(r'\d+(?:\.\d+)?',block):
                bounds=list(map(int,val.split('.')))
                ordered.extend(range(bounds[0],bounds[-1]+1))
        else: assert block.startswith('-')
    return rows,ordered
def sankoff(rows,trees,order):
    # Minimum costs conditional on each ancestral state. Ordered multistate
    # observations span the interval [min,max], as in the software.
    n=len(next(iter(rows.values())))
    q=1+max(int(d) for row in rows.values() for cell in row for d in cell if d.isdigit())
    z=np.arange(q,dtype=np.int32)
    diff=np.abs(z[:,None]-z[None,:])
    cost=np.where(np.isin(np.arange(n),order)[:,None,None],diff,(diff>0).astype(np.int32))
    tips={}
    for name,row in rows.items():
        a=np.full((n,q),100000,dtype=np.int32)
        for i,s in enumerate(row):
            if s in ('?','-'):a[i]=0
            else:
                v=list(map(int,s))
                if i in order:a[i,min(v):max(v)+1]=0
                else:a[i,v]=0
        tips[name]=a
    @lru_cache(None)
    def down(x):
        if isinstance(x,str):return tips[x]
        assert len(x)==2
        return sum((down(y)[:,None,:]+cost).min(axis=2) for y in x)
    lengths=[int(down(t).min(axis=1).sum()) for t in trees]
    down.cache_clear()
    return lengths
def measures(pool):
    m=len(pool)
    f=Counter(c for s in pool for c in s)
    strict={c for c,count in f.items() if count==m}
    maj={c for c,count in f.items() if count*2>m}
    return f,strict,maj
def fmt(ids):return ' '.join(map(str,ids))
def distchecks(key,trees,ids,labels,rows):
    # One fixed outgroup. Difference of clade sets removes the shared ingroup.
    data={i:clusters(trees[i-1]) for i in ids}
    assert len(set(data.values()))==len(data)
    n=len(data[ids[0]])+2
    total=len(data)
    f,strict,maj=measures(list(data.values()))
    count={(i,j):len(a-b) for i,a in data.items() for j,b in data.items()}
    q={(i,j):floor(v/(n-3)*100+0.5) for (i,j),v in count.items()}
    for g in [0]+sorted(set(labels)):
        members=[i for i,group in zip(ids,labels) if not g or group==g]
        def calc(d):
            costs={i:sum(d[i,j] for j in members) for i in members}
            return [i for i in members if costs[i]==min(costs.values())],costs
        rounded,r=calc(q)
        exact,u=calc(count)
        assert rounded==[int(t[1]) for t in rows if int(t[1]) in members and t[5 if g else 6]!='no']
        ties.append([key,g or 'global',len(members),fmt(rounded),fmt(exact),rounded==exact])
        for i in members:
            distances.append([key,g or 'global',i,r[i],u[i],n-3,i in rounded,i in exact])
        if not g:
            a=[q[i,j]/100 for i,j in combinations(ids,2)]
            b=[count[i,j]/(n-3) for i,j in combinations(ids,2)]
            for i in rounded:
                freq=[100*f[c]/total for c in data[i]]
                stats.append([key,len(ids),len(strict),len(maj),i,st.mean(a),st.mean(b),min(a),max(a),
                              st.mean(freq),st.median(freq),sum(v<50 for v in freq),sum(v==50 for v in freq),
                              r[i]/(100*(total-1)),data[i]==maj])
    return strict
def projected(tree):
    names={'Marasuchus','Chilesaurus','Ceratosaurus','Allosaurus'}
    def rec(t):
        if isinstance(t,str):return t if t in names else ''
        keep=sorted(filter(bool,map(rec,t)),key=lambda x:(len(x),x))
        return ('('+','.join(keep)+')') if len(keep)>1 else ''.join(keep)
    return rec(tree)+';'
def distribution(forest, m):
    """Count all size-m subsets by their number of strict consensus clades.

    The key for each state is the bitset of clades common to an entire subset.
    Each new tree is either skipped or intersected with an existing state.
    Descending subset sizes enforce sampling without replacement.
    """
    index = {c: i for i, c in enumerate(frozenset.union(*forest))}
    dp = [Counter() for _ in range(m + 1)]
    dp[0][(1 << len(index)) - 1] = 1
    for tr in forest:
        mask = sum(1 << index[c] for c in tr)
        for n in range(m, 0, -1):
            for prev, count in dp[n - 1].items():
                dp[n][mask & prev] += count
    totals = Counter()
    for mask, number in dp[m].items():
        totals[mask.bit_count()] += number
    assert sum(totals.values()) == comb(len(forest), m)
    return totals


def rarefaction(trees,subsets):
    data=[clusters(t) for t in trees]
    f,common,_=measures(data)
    table=[]; supports=[]; intersection=[]; distribution_rows=[]
    assert len(trees)==100
    for key,ids in subsets.items():
        m=len(ids)
        _,strict,_=measures([data[i-1] for i in ids])
        intersection.append(strict)
        expected=sum(comb(k,m) for k in f.values())/comb(100,m)
        four=Counter(projected(trees[i-1]) for i in ids)
        assert len(four)==1
        sister={min((c for c in data[i-1] if 'Chilesaurus' in c),key=len)-{'Chilesaurus'} for i in ids}
        assert len(sister)==1
        group=next(iter(sister))
        table.append([key,m,fmt(ids),len(strict),expected,next(iter(four)),len(group),fmt(sorted(group))])
        sizes=distribution(data,m)
        den=comb(len(data),m)
        assert sum(k*v for k,v in sizes.items())==sum(comb(k,m) for k in f.values())
        for k,v in sorted(sizes.items()):
            distribution_rows.append([key,m,k,v,den,v/den])
    for c in sorted(f,key=lambda c:(len(c),sorted(c))):
        supports.append([len(c),fmt(sorted(c)),f[c],c in common,c in intersection[0],c in intersection[1]])
    print('Clades shared by both filtered consensus trees:',len(set.intersection(*intersection)))
    save('rarefaction.csv','scenario m ids strict expected induced_tree sister_size sister_taxa',table)
    save('subsets.csv','scenario m strict subsets total proportion',distribution_rows)
    save('clades.csv','tips taxa count_all strict_all strict_native strict_shift',supports)
def seedchecks(key,folder,rows,ordered,original):
    code={'Stegouros_R':'R','Stegouros_F':'F','Gonkoken':'G','Atacamatitan':'A'}[key]
    baseline=set(map(clusters,original))
    blocks=[]
    for path in sorted((BASE/'replicates').glob(code+'*.json')):
        meta=json.loads(path.read_text())
        trees=list(map(parse,path.with_suffix('.nwk').read_text().splitlines()))
        assert set(sankoff(rows,trees,ordered))=={meta['best']}
        found=set(map(clusters,trees))
        assert len(found)==len(trees)==meta['count']
        _,strict,maj=measures(found)
        denom=len(rows)-3
        mean=st.mean(len(a-b)/denom for a,b in combinations(found,2)) if len(found)>1 else ''
        cl=list(map(clusters,trees))
        scores=[sum(len(a-b) for b in cl) for a in cl]
        representatives=[i for i,v in enumerate(scores) if v==min(scores)]
        assert len(representatives)==1
        blocks.append((meta['seed'],found,strict,maj,cl[representatives[0]]))
        runs.append([key,meta['seed'],meta['best'],len(found),meta['truncated'],len(found&baseline),len(strict),len(maj),mean,representatives[0]+1])
    assert len(blocks)==3
    shared=len(set.intersection(*(t[2] for t in blocks)))
    for (i,a,s,m,g),(j,b,t,n,h) in combinations(blocks,2):
        overlap.append([key,i,j,len(a&b),len(s&t),len(m&n),shared,len(g-h),denom,len(g-h)/denom])

if __name__=='__main__':
    overlap=[];ties=[];distances=[];stats=[];runs=[];scoring=[];chars=[]
    memberships=read('assignments.csv') if (OUT/'assignments.csv').exists() else []
    for key,sub in PATHS.items():
        folder=BASE/'examples'/sub
        text=(folder/'matrix.tnt').read_bytes().decode('latin-1')
        rows,ordered=matrix(text)
        trees=list(map(parse,(folder/'trees.nwk').read_text().splitlines()))
        if key=='Arackar':
            consensus=trees.pop()
            assert clusters(consensus)==measures(list(map(clusters,trees)))[1]
        shifted=[i-1 for i in ordered]
        assert all(i>=0 for i in shifted)
        project=[14,61,100,102,109,115,127,132,135,136,166,179,195,256,259,276,277,278,279,299,303,346,352,354] if key=='Arackar' else ordered
        cells=[s for row in rows.values() for s in row]
        chars.append([key,len(rows),len(cells)//len(rows),cells.count('?'),cells.count('-'),sum(len(c)>1 for c in cells),fmt(ordered),fmt(shifted),fmt(project)])
        scores={tuple(o):sankoff(rows,trees,o) for o in (project,ordered,shifted,[])}
        p,a,b,c=[scores[tuple(o)] for o in (project,ordered,shifted,[])]
        print(key,[(min(v),max(v),v.count(min(v))) for v in (p,a,b,c)],flush=True)
        for i,values in enumerate(zip(p,a,b,c),1):scoring.append([key,i,*values])
        groups={key:list(range(1,len(trees)+1))}
        best=lambda v:[i for i,s in enumerate(v,1) if s==min(v)]
        if key=='Arackar':groups['Arackar_native']=best(a)
        if key=='Chilesaurus':
            block=re.search(r"(?i)\btread\s+'8 trees'([^;]+)",text)[1]
            embedded=[clusters(parse(t,list(rows))) for t in block.split('*') if t.strip()]
            assert len(embedded)==8 and set(embedded)=={clusters(trees[i-1]) for i in best(a)}
            assert best(b)==best(c) and set(best(a)).isdisjoint(best(b))
            groups={'Chilesaurus_8':best(a),'Chilesaurus_16':best(b)}
            rarefaction(trees,groups)
            groups['Chilesaurus_100']=list(range(1,101))
        for name,ids in groups.items():
            mat=[x for x in memberships if x[0]==name]
            if memberships:
                assert list(map(lambda r:int(r[1]),mat))==ids,(name,ids,mat[:1])
                distchecks(name,trees,ids,[int(x[2]) for x in mat],mat)
        if key in ('Stegouros_R','Stegouros_F','Gonkoken','Atacamatitan'):seedchecks(key,folder,rows,ordered,trees)
    native=read('scores.csv')
    assert len(native)==len(scoring)==602
    for j,(key,i,project,a,b,c) in zip(native,scoring):
        assert j[:5]==[key,str(i),str(a),str(b),str(c)]
        if key=='Arackar':assert int(j[5])==project
    assert len(memberships)==693 and len(runs)==12
    save('sankoff.csv' ,'dataset tree project native shift unordered',scoring)
    save('characters.csv','dataset taxa characters unknown gaps sets ordered_native ordered_shift ordered_project',chars)
    save('seeds.csv','dataset seed steps trees capped shared_with_original strict majority mean_RF_unrounded medoid_full_RF_in_seed_file',runs)
    save('overlap.csv','dataset seed1 seed2 same_trees shared_strict shared_majority strict_all_runs half_RF_medoid denominator RF_medoid',overlap)
    if memberships:
        save('ties.csv','scenario cluster n rounded_RF full_RF unchanged',ties)
        save('sums.csv','scenario cluster tree sum_hundredths sum_half_RF denominator rounded_medoid full_medoid',distances)
        save('checks.csv','scenario trees strict majority medoid mean_rounded mean_raw min max freq_mean freq_median below50 equal50 medoid_mean_others equals_majority',stats)
    print('All independent checks passed for the available files.')
