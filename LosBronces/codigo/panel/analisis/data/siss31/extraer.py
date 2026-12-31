"""Extrae las cuatro planillas SISS de la edición del 31 de diciembre. Sin conexiones de red."""
from pathlib import Path
import openpyxl, json, hashlib, re, collections, datetime
from openpyxl.utils import get_column_letter
BASE=Path(__file__).resolve().parent
URL='https://www.siss.gob.cl/589/w3-article-24075.html'
DEIS='https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html#evento'
files=re.findall(r'href="(articles-24075_Datos[^"]+)"',(BASE.parent/'siss31.html').read_text(encoding='utf-8', errors='replace'))
names={'SISS':'SISS','AA':'Aguas Cordillera','Esval':'ESVAL','Coopagua':'Coopagua'}
params={'Cl Residual':'Cloro residual','Cloro libre residual':'Cloro residual','SO4 (mg/L)':'Sulfato','TDS':'Sólidos disueltos totales','Sulfatos':'Sulfato','Mn Total':'Manganeso','Fe total':'Hierro','Fe':'Hierro','Cu Total':'Cobre'}
unit={'pH (terreno)':'unidad de pH','pH (laboratorio)':'unidad de pH','Conductividad':'µS/cm','Turbiedad':'NTU'}
def read_num(x):
 z=str(x).strip().replace(' ','').replace(',','.')
 if z.startswith('<'):return '<',None,float(z[1:])
 return '=',float(z),None
def add(dt,hh,loc,com,reg,mat,mid,lab,vo,uo,sheet,cell):
 if dt<'2026-11-25' or dt>'2026-12-31':return
 if vo=='' or vo is None:missing.append([sheet,cell]);return
 pr=params.get(lab,re.sub(r' (?:total|disuelto).*','',lab,flags=re.I))
 assert pr in ('Cloro residual','Manganeso','Hierro','Arsénico','Cadmio','Sulfato','Cobre','Sólidos disueltos totales',*unit),pr
 fr='total' if 'total' in lab.lower() else 'disuelto' if 'disuelto' in lab else 'no indicada' if pr in ('Arsénico','Cadmio','Hierro','Cobre') else 'no aplica'
 mark,value,lim=read_num(vo)
 un=unit.get(pr,'mg/L')
 origin='Planilla' if uo else 'DEIS · misma serie SISS'
 if k=='Esval' and lab=='Fe':origin='DEIS · unidad del hierro en ESVAL. La fracción de esta contramuestra no se indica.'
 if uo:assert {'mg/l':'mg/L','mg/L':'mg/L','UNT':'NTU','NTU':'NTU','uS/cm':'µS/cm'}[uo]==un
 rows.append(dict(fecha=dt,hora=hh,lugar=loc,comuna=com,region=reg,matriz=mat,muestra=str(mid),parametro=pr,fraccion=fr,unidad=un,unidad_original=uo,origen_unidad=origin,valor=value,marca=mark,limite=lim,original=vo,hoja=sheet,celda=cell,parametro_original=lab))
def ptap(s):
 data=list(s.values)
 raw=s.title=='Agua Cruda'
 for i,r in enumerate(data,1):
  if r[1]:
   header=r
   dt='2026-12-'+r[1][:2]
   reg='Metropolitana' if 'Metropolitana' in r[1] else 'Valparaíso'
   continue
  if not r[2]:continue
  for j in range(3 if raw else 4,len(r)):
   if not header[j] or 'CUMPLE' in header[j]:continue
   loc=header[j].replace('\n',' ')
   if 'Vitacura' in loc:loc='Red de Vitacura'
   if 'RED San Antonio' in loc:loc='Red de San Antonio'
   if 'Red Santo Domingo' in loc:loc='Red de Santo Domingo'
   com={'Río San Francisco':'Lo Barnechea','Entrada PTAP San Enrique':'Las Condes','Entrada PTAP San Antonio':'Lo Barnechea','Captación PTAP San Juan':'San Antonio','Bocatoma 1 PTAP Coopagua':'Santo Domingo','Salida PTAP San Antonio':'Lo Barnechea','Salida PTAP Padre Hurtado':'La Reina','Red de Vitacura':'Vitacura','Red de San Antonio':'San Antonio','Red de Santo Domingo':'Santo Domingo'}[loc]
   lab=r[2]
   uo=('mg/L' if 'mg/L' in r[3] else 'NTU' if 'NTU' in r[3] else None) if not raw else None
   mid='SISS-'+dt+'-'+('C' if raw else 'P')+'-'+reg[0]+get_column_letter(j+1)
   add(dt,'',loc,com,reg,'Agua cruda' if raw else 'Agua potable',mid,lab,r[j],uo,s.title,get_column_letter(j+1)+str(i))
def suppliers(s,k):
 for i,r in enumerate(list(s.values)[1:],2):
  if not r[0]: continue
  if k=='Esval':
   clr=s.title=='CLR'
   d=r[3] if clr else r[5]
   v=r[4] if clr else r[8]
   lab='Cl Residual' if clr else r[7]
   uo='mg/L' if lab=='SO4 (mg/L)' else None
   service=r[1] if clr else r[2]
   com=service if service in ['San Antonio','Cartagena','El Quisco','El Tabo','Algarrobo'] else ''
   loc='Red de '+service
   cell=('E' if clr else 'I')+str(i)
  else:
   d=r[2]
   lab,v,uo=r[6:9]
   com={'LBAR':'Lo Barnechea','LCON':'Las Condes','VITA':'Vitacura','Santo Domingo':'Santo Domingo'}[r[5]]
   loc='Red de '+com
   cell='H'+str(i)
  if isinstance(d,str):
   d=datetime.datetime.strptime(d.strip(),'%d-%m-%Y' if len(d.strip())==10 else '%d-%m-%Y %H:%M')
  hh=d.strftime('%H:%M') if d.hour or d.minute else ''
  add(d.date().isoformat(),hh,loc,com,'Metropolitana' if k=='AA' else 'Valparaíso','Agua potable',r[0],lab,v,uo,s.title,cell)
for k,provider in names.items():
 rows=[];missing=[]
 link=next(f for f in files if 'Datos'+k+'.xlsx' in f)
 f=BASE.parent/link.split('?')[0]
 doc=openpyxl.load_workbook(f,read_only=True,data_only=True)
 for sheet in doc:
  if k=='SISS':ptap(sheet)
  else:suppliers(sheet,k)
 rows.sort(key=lambda r:(r['fecha'],r['hora'],r['lugar'],r['muestra'],r['parametro'],r['fraccion']))
 assert len(set((q['hoja'],q['celda']) for q in rows))==len(rows)
 assert len(set((q['muestra'],q['parametro'],q['fraccion']) for q in rows))==len(rows)
 info=dict(fuente='Superintendencia de Servicios Sanitarios',prestador=provider,url=URL,url_xlsx=URL.rsplit('/',1)[0]+'/'+link,archivo=f.name,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),publicado='2026-12-31',consultado='2026-12-31',desde=rows[0]['fecha'],hasta=rows[-1]['fecha'],resultados=len(rows),muestras=len({r['muestra'] for r in rows}),sin_resultado=missing,unidades_deis=DEIS,nota='Resultados preliminares del 25 de noviembre en adelante. La fecha identifica la toma de muestra. Los valores con signo menor se conservan como límites. Las unidades ausentes en la planilla se contrastaron con las series del DEIS. No sumar a DEIS ni al parte diario. Las direcciones de red se presentan por localidad.'+(' La clave de muestra SISS identifica cada columna y jornada. Las comunas de los puntos se tomaron del DEIS. La entrada PTAP San Antonio corresponde a sondajes en Lo Barnechea.' if k=='SISS' else ''),filas=rows)
 (BASE/(k.lower()+'.json')).write_text(json.dumps(info,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
 print(k,len(rows),info['muestras'],info['desde'],info['hasta'],missing,collections.Counter(r['fecha'] for r in rows if r['fecha']>='2026-12-28'))
