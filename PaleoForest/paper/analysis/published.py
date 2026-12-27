"""Focal comparisons for the three pre-existing tree files. Run after check.py."""
from check import BASE,PATHS,parse,clusters,read,save
rows=[]
def report(key,group,condition,ids,pool,match):
    hits=[i for i in ids if match(pool[i-1])]
    rows.append([key,group,condition,len(hits),len(ids),' '.join(map(str,hits))])
for key in ['Arackar','Burkesuchus','Chilesaurus']:
    text=(BASE/'examples'/PATHS[key]/'trees.nwk').read_text()
    pool=[clusters(parse(x)) for x in text.splitlines()]
    ids=list(range(1,97 if key=='Arackar' else 101))
    if key=='Arackar':
        pair={'Arackar','Isisaurus_colberti'}
        report(key,'preset','Rapetosaurus + (Arackar + Isisaurus)',ids,pool,
               lambda d: pair in d and pair|{'Rapetosaurus_krausei'} in d)
    elif key=='Burkesuchus':
        def burke(d):
            names={'Gracilisuchus','Notosuchus','Burkesuchus','Theriosuchus','Crocodylus'}
            target=[names-{'Gracilisuchus'},names-{'Gracilisuchus','Notosuchus'},{'Theriosuchus','Crocodylus'}]
            return all(c in {a & names for a in d} for c in target)
        report(key,'all','Gracilisuchus (Notosuchus (Burkesuchus (Theriosuchus Crocodylus)))',ids,pool,burke)
        # Concha-Toro et al. (2026), results and figures 11 and 12.
        # Treat each named group as an exclusive rooted clade.
        for label, tips in [
          ('Coringasuchus + Armadillosuchus + Caryonosuchus',{'Coringasuchus','Armadillosuchus','Caryonosuchus'}),
          ('Coringasuchus + Llanosuchus + Notosuchus',{'Coringasuchus','Llanosuchus','Notosuchus'}),
          ('Caipirasuchus trio',{'Caipirasuchus.stenognathus','Caipirasuchus.paulistanus','Caipirasuchus.montealtensis'})]:
            report(key,'all',label,ids,pool,lambda d: tips in d)
    else:
        def chile(d):
            names={'Ceratosaurus','Allosaurus','Chilesaurus'}
            return {'Allosaurus','Chilesaurus'} in {a & names for a in d}
        report(key,'all','Ceratosaurus (Allosaurus Chilesaurus)',ids,pool,chile)
        for r in read('rarefaction.csv'):
            report(key,r[0],'Ceratosaurus (Allosaurus Chilesaurus)',list(map(int,r[2].split())),pool,chile)
save('published.csv','dataset group relationship matches total tree_ids',rows)

# Additional checks against the cluster medoids reported in Concha-Toro et al.
# Count the two terminal edges and each internal edge separating the pair.
# In these files both terminals lie inside the ingroup with a fixed outgroup.
assignments=read('assignments.csv')
rows=[]
for key in ['Arackar','Burkesuchus']:
    text=(BASE/'examples'/PATHS[key]/'trees.nwk').read_text().splitlines()
    for rec in assignments:
        if rec[0]!=key: continue
        idx=int(rec[1])
        d=clusters(parse(text[idx-1]))
        if key=='Arackar':
            pair={'Trigonosaurus_pricei','Tapuiasaurus_macedoi'}
            assert pair <= set().union(*d)
            edges=2+sum(len(pair.intersection(c))==1 for c in d)
            assert (edges==2)==(pair in d)
            rows.append([key,idx,rec[2],rec[5],rec[6],edges,int(pair in d),'','',''])
        else:
            a={'Coringasuchus','Armadillosuchus','Caryonosuchus'}
            b={'Coringasuchus','Llanosuchus','Notosuchus'}
            c={'Caipirasuchus.stenognathus','Caipirasuchus.paulistanus','Caipirasuchus.montealtensis'}
            rows.append([key,idx,rec[2],rec[5],rec[6],'','',int(a in d),int(b in d),int(c in d)])
assert len(rows)==196
save('comparison2026.csv','dataset tree cluster cluster_medoid global_medoid Trigonosaurus_Tapuiasaurus_edges Trigonosaurus_Tapuiasaurus_sisters Coringasuchus_Armadillosuchus_Caryonosuchus Coringasuchus_Llanosuchus_Notosuchus Caipirasuchus_trio',rows)
