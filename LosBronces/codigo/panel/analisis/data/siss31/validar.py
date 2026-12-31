from pathlib import Path
from collections import Counter,defaultdict
import json
BASE=Path(__file__).resolve().parent
d=json.loads((BASE.parent/'minsal31.json').read_text())
groups={'siss':'SISS','aa':'SISS - Aguas Andinas','esval':'SISS - ESVAL','coopagua':'SISS - Coopagua'}
units_by_key=defaultdict(set)
for key,v in groups.items():
 a=json.loads((BASE/(key+'.json')).read_text())
 rows=a['filas']
 included=Counter();deis=Counter()
 for i,j,mark,num,lim in d['R']:
  m=d['M'][i]
  if m[-1]!=v:continue
  para,fr,un,mat=d['S'][j][:4]
  if para=='pH':para='pH (laboratorio)'
  fr={'disuelta':'disuelto','no especificada':'no indicada'}.get(fr,fr)
  mat='Agua potable' if mat=='Agua potable' else 'Agua cruda'
  units_by_key[key,para,fr,mat].add(un)
  deis[(m[6],para,fr,mat,un,['=','<','>'][mark],round((num if num is not None else lim),8),m[4] if key=='siss' else '')]+=1
 for r in rows:
  un=r['unidad']
  val=r['valor'] if r['marca']=='=' else r['limite']
  if not r['unidad_original'] and un not in units_by_key[key,r['parametro'],r['fraccion'],r['matriz']]:
   print('unit not direct',key,r['muestra'],r['parametro'],r['fraccion'])
  included[(r['fecha'],r['parametro'],r['fraccion'],r['matriz'],un,r['marca'],round(val,8),r['comuna'] if key=='siss' else '')]+=1
 print(key,'total',included.total(),'DEIS',deis.total(),'overlap',(included&deis).total(),'only sheets',(included-deis).total(),'only DEIS',(deis-included).total())
 print('only sheets dates',dict(Counter(k[0] for k in (included-deis).elements())))
 print('only DEIS',list((deis-included).items())[:4])
 print('counts',Counter((r['fecha'],r['matriz'],r['marca']) for r in rows if r['fecha']>='2026-12-28'))
 print('Traces Mn',Counter((r['fecha'],r['original']) for r in rows if r['parametro']=='Manganeso' and r['fraccion']=='total' and r['fecha']>='2026-12-28' and r['matriz']=='Agua potable'))
 print('uniq with loc',sum(len({(r['lugar'],r['fecha'],r['hora']) for r in rows if r['muestra']==mid})>1 for mid in {r['muestra'] for r in rows}))
