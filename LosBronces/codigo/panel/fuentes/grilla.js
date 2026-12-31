// Resultados puntuales. Las fuentes nuevas son solo de lectura y no recalibran el río.
(()=>{
'use strict';
const D=window.__DATOS, G=/*MUESTRAS_GRILLA*/null;
if(!D||!G)return;
const root=document.getElementById('grilla-mediciones'), idioma=document.getElementById('idioma');
const t=(es,en,pt)=>({en,pt})[idioma?.value]||es;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const link=(url,name)=>/^https?:\/\//.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`:esc(name);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const unidades={}, etiquetas={}, secciones={}, origenes={};
const unidad=param=>Object.hasOwn(unidades,param)?unidades[param]:param==='ce'?'µS/cm':param==='ph'?'':param==='temp'?'°C':param==='id115'?'mV':'mg/L';
const nombres=()=>({
 mn:t('Manganeso total','Total manganese','Manganês total'), cu:t('Cobre total','Total copper','Cobre total'),
 so4:t('Sulfato','Sulfate','Sulfato'), ph:'pH', ce:t('Conductividad','Conductivity','Condutividade'),
 mn_dis:t('Manganeso disuelto','Dissolved manganese','Manganês dissolvido'), cu_dis:t('Cobre disuelto','Dissolved copper','Cobre dissolvido'),
 id115:t('Potencial redox','Redox potential','Potencial redox'),od:t('Oxígeno disuelto','Dissolved oxygen','Oxigênio dissolvido'),
 sdt:t('Sólidos disueltos totales','Total dissolved solids','Sólidos dissolvidos totais'),temp:t('Temperatura','Temperature','Temperatura'),
 mn_inf:t('Manganeso sin fracción indicada','Manganese, fraction unspecified','Manganês sem fração informada'),
 al:t('Aluminio total','Total aluminium','Alumínio total'),as:t('Arsénico total','Total arsenic','Arsênio total'),
 cd:t('Cadmio total','Total cadmium','Cádmio total'),fe:t('Hierro total','Total iron','Ferro total'),
 mo:t('Molibdeno total','Total molybdenum','Molibdênio total'),ni:t('Níquel total','Total nickel','Níquel total'),
 pb:t('Plomo total','Total lead','Chumbo total'),zn:t('Zinc total','Total zinc','Zinco total'),
 turb:t('Turbiedad','Turbidity','Turbidez'),caudal:t('Caudal','Flow','Vazão'),...etiquetas
});
const sectores=()=>({rio:t('De la mina al mar','Mine to sea','Da mina ao mar'),
 afluentes:t('Afluentes y controles','Tributaries and controls','Afluentes e controles'),
 canales:t('Canales','Canals','Canais'),otros:t('Otros puntos','Other sites','Outros pontos'),
 sensor:t('Sensor DGA','DGA sensor','Sensor DGA'),
 ciudadano:t('Observatorio Ciudadano','Community monitoring','Observatório Cidadão'),
 apr:t('DGA · Agua potable rural','DGA · Rural drinking water','DGA · Água potável rural'),...secciones});
// Orden geográfico, nunca por intensidad. Un afluente conserva su propia fila.
const tramos=[
 ['FPN','San Francisco frente a la planta'],['VERT','Vertedero 2950'],['SF-VTO','Túnel Ortiga'],
 ['V1','Ventana 1'],['PICH','Aguas abajo de Los Piches'],['V4','Ventana 4'],
 ['SF-PMS','Paso Marchant'],['ENT','Entrada minera'],['DIS','Confluencia La Disputada'],
 ['CDIS','Camino La Disputada'],['SF-AYL','Antes de Yerba Loca'],['FAR','Camino a Farellones'],
 ['COR','Corral Quemado'],['MOL','Antes del Molina'],['RM-LA','Junta Molina'],['LA','Los Almendros'],
 ['ENR','Aguas arriba de San Enrique'],['CAP','Captación San Enrique'],['BAJ','Camino El Bajo'],
 ['ARR','El Arrayán'],['HUA','Las Hualtatas'],['FAM','Parque de la Familia'],['COL','Después de Colina'],
 ['ZAN','Zanjón de la Aguada'],['MON','El Monte'],['CAB','Cabimbao'],['GAL','Puente Lo Gallardo'],
 ['MAR','Desembocadura del Maipo'],['OCE','Mar frente a la desembocadura']
];
const puntos=new Map(tramos), extra=new Map([
 ['VEG','Vega Dolores'],['PLO','Estero El Plomo'],['PLOM','Estero Plomito'],['DOL','Estero Dolores'],
 ['PLD','Plomito y Dolores'],['DOLE','Dolores antes del Plomo'],['VAL','Quebrada Valenzuela'],['VAL2','Punto 2 Valenzuela'],
 ['PIC','Quebrada Los Piches'],['YL-ASF','Yerba Loca'],['MOLI','Río Molina'],['MONT','La Montosa'],['MANZ','Manzanito']
]);
const clavesSMA={'SF-FPN':'FPN','Estero San Francisco En Vertedero 2950':'VERT','Estero San Francisco en Ventana 1 (Entrada Tunel)':'V1',
 'Aguas abajo quebrada Los Piches':'PICH','Estero San Francisco en Ventana 4 (Salida Tunel)':'V4',
 'Aguas arriba planta San Enrique':'ENR','Vega Dolores Km 42':'VEG','Estero El Plomo antes Estero Dolores':'PLO',
 'Estero Dolores antes Estero Plomo':'DOLE','Punto 2 Quebrada Valenzuela':'VAL2','Quebrada Valenzuela antes Estero San Francisco':'VAL',
 'Quebrada Los Piches antes Estero San Francisco':'PIC'};
const desde=D.cronologia.map(r=>r.fecha).sort()[0],obs=D.observaciones_territoriales;
const coord=new Map(D.mapa_puntos.map(r=>[r.id,r]));
// Ubicación de referencia de la estación 187 en data/dga_visor/crudo/meta.json.
coord.set('MON',{lat:-33.68163,lon:-70.97464});
for(const [k,v] of Object.entries(G.estaciones))coord.set(clavesSMA[k]||k,v);
for(const [k,v] of Object.entries({CAP:'Captación San Enrique',CDIS:'Río San Francisco en camino La Disputada',
 BAJ:'Río Mapocho en camino El Bajo 17300',FAR:'Río San Francisco en camino a Farellones 40601',
 ARR:'Río Mapocho en El Arrayán',FAM:'Río Mapocho en el Parque de la Familia'})){
 const ref=obs.find(o=>o.lugar===v);if(ref)coord.set(k,ref)
}
const muestras=[],estaciones=new Map();
function registrar(punto,nombre,hora,param,resultado,lab,url,fuente,tipo,sector,original,xy){
 const valor=String(resultado??'').trim();
 if(!/^[<>]?\s*-?\d+(?:[.,]\d+)?(?:e[-+]?\d+)?$/i.test(valor)||!hora||hora<desde)return;
 const lugar=puntos.get(punto)||extra.get(punto)||nombre;
 const geo=xy||coord.get(punto);
 sector=sector||(puntos.has(punto)?'rio':extra.has(punto)?'afluentes':'otros');
 estaciones.set(punto,{punto,lugar,sector});
 muestras.push({punto,lugar,t:hora,param,valor,lab,url,fuente,tipo,sector,original:original||nombre,
  lat:geo?.lat??null,lon:geo?.lon??null,dia:hora.slice(0,10),v:Number(valor.replace(/^[<>]\s*/,'').replace(',','.')),marca:/^[<>]/.test(valor)?valor[0]:''});
}
for(const [nombre,hora,doc,param,valor,informe,terreno] of G.sma){
 const id=clavesSMA[nombre]||nombre;
 registrar(id,nombre,hora,param,valor,terreno?'Anglo American':'ETFA · Anglo American',G.documentos[doc]||G.ficha,
 'SNIFA '+doc+(informe?' · '+informe:''),terreno?'campo':'lab');
}
const codigo=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const canal=n=>n.replace(/^.*?canal\s+/i,'').replace(/\s*(\(.+|,.*)$/,'').trim().replace(/^COLINA EN COMPUERTA VARGAS$/,'Colina en Compuerta Vargas');
const claveDGA=r=>{
 if(r.ambito==='canal')return 'canal-'+codigo(canal(r.lugar));
 if(r.punto)return r.punto==='DGA-LA'?'LA':r.punto;
 const n=norm(r.lugar);
 return [[/plomito[-\/]dolores/,'PLD'],[/plomito/,'PLOM'],[/estero dolores/,'DOL'],[/disputada/,'DIS'],
  [/yerba loca/,'YL-ASF'],[/molina/,'MOLI'],[/manzanito/,'MANZ'],[/montosa/,'MONT'],[/zanjon/,'ZAN'],
  [/el monte/,'MON'],[/gallardo/,'GAL']].find(([pat])=>pat.test(n))?.[1]||'dga-'+codigo(r.lugar);
};
const paramDGA={'Manganeso (Mn)':'mn','Cobre (Cu)':'cu','Manganeso disuelto':'mn_dis','Cobre disuelto':'cu_dis',
 'Sulfato (SO₄²⁻)':'so4','pH':'ph','Conductividad':'ce','Aluminio (Al)':'al','Arsénico (As)':'as','Cadmio (Cd)':'cd',
 'Hierro (Fe)':'fe','Molibdeno (Mo)':'mo','Níquel (Ni)':'ni','Plomo (Pb)':'pb','Zinc (Zn)':'zn'};
Object.assign(paramDGA,{'Temperatura':'temp','Turbiedad':'turb','Oxígeno disuelto (mg/L)':'od'});
Object.assign(unidades,{turb:'NTU',caudal:'m³/s'});
function nuevo(nombre,u){
 const par='u-'+codigo(nombre+' '+u);
 etiquetas[par]=nombre+(u?' · '+u:'');
 unidades[par]=u;
 return par;
}
const informesDGA=new Map(D.muestras_dga.filter(r=>['rio','canal','apr'].includes(r.ambito)).map(r=>[[r.informe,r.t,r.lugar].join('|'),r]));
for(const r of D.dga_parametros){
 const hora=r.fecha+'T'+r.hora,meta=informesDGA.get([r.informe,hora,r.lugar].join('|'));
 if(!meta||hora<desde)continue;
 const param=paramDGA[r.parametro]||nuevo(r.parametro,r.unidad);
 const id=claveDGA(meta),esCanal=meta.ambito==='canal';
 const geo=obs.find(o=>o.lugar===r.lugar&&o.tipo==='lab'&&o.fecha===r.fecha);
 registrar(id,esCanal?canal(r.lugar):r.lugar,hora,param,r.resultado,'Laboratorio Ambiental DGA',r.url,
  'DGA '+r.informe,/terreno/i.test(r.grupo)?'campo':'lab',esCanal?'canales':meta.ambito==='apr'?'apr':null,r.lugar,geo);
}
for(const {t:h,ph,ce_uScm:ce,temperatura_C,turbiedad_NTU,q_m3s} of D.dga_publica)for(const [par,v] of [['ph',ph],['ce',ce],['temp',temperatura_C],['turb',turbiedad_NTU],['caudal',q_m3s]]){
 registrar('DGA-SENSOR',G.sensor.estacion,h,par,v,'DGA',G.sensor.url_dga,G.sensor.codigo_bna,'sensor','sensor',null,coord.get('LA'));
}
// Evitamos duplicar resultados DGA que otra entidad transcribió y evitamos tratar
// informes sin fecha de toma, máximos diarios y muestras potables como tomas del río.
const T=D.mediciones_terceros;
for(const fila of T.filas){
 const r=Object.fromEntries(T.columnas.map((c,i)=>[c,fila[i]]));
 if(!r.fecha||!['rio','canal','mar'].includes(r.matriz)||r.confiabilidad==='baja'||/^Laboratorio Ambiental DGA/.test(r.institucion))continue;
 if(!r.hora&&/bocatoma San Enrique|máximo del día|del periodo/i.test(r.lugar+' '+r.nota))continue;
 const p=r.parametro, sinFrac=!['ph','ce','so4'].includes(p)&&!r.fraccion;
 const param=sinFrac?p+'_inf':r.fraccion==='disuelto'?p+'_dis':p;
 if(!Object.hasOwn(nombres(),param))continue;
 const ca=r.matriz==='canal', lugar=ca?canal(r.lugar):r.lugar;
 const id=ca?'canal-'+codigo(lugar):[
   [/camino la disputada/,'CDIS'],[/camino a farellones/,'FAR'],[/camino el bajo/,'BAJ'],[/camino.*corral quemado|en corral quemado/,'COR'],
   [/en entrada minera/,'ENT'],[/san francisco antes del estero yerba loca/,'SF-AYL'],[/san francisco antes del rio molina/,'MOL'],
   [/^estero yerba loca/,'YL-ASF'],[/^rio molina/,'MOLI'],[/los almendros/,'LA'],[/bocatoma san enrique/,'CAP'],
   [/^agua de mar/,'OCE']].find(([pat])=>pat.test(norm(lugar)))?.[1]||'otra-'+codigo(lugar);
 const corto=/^P\d\/M\d/.test(lugar)?lugar.split(',')[0]+' · Maipo':lugar;
 const institucion=r.institucion.split(/\s*\(/)[0];
 registrar(id,corto,r.fecha+(r.hora?'T'+r.hora:''),param,r.valor===0?0:r.valor||(r.limite_deteccion?'<' + r.limite_deteccion:''),
  institucion,r.url,'',r.confiabilidad==='alta'?'otra':'cita',ca?'canales':null,r.lugar);
}
for(const r of D.contraste_mn){
 const id=({'Camino La Disputada':'CDIS','Camino El Bajo':'BAJ','Las Mercedes':'canal-las-mercedes','El Arrayán':'ARR','Parque de la Familia':'FAM'})[r.sitio];
 if(!id||r.mn_mg_L==null||muestras.some(o=>o.punto===id&&o.dia===r.fecha&&o.param==='mn'&&o.v===r.mn_mg_L))continue;
 // La publicación no distingue la fracción en todas las fuentes.
 const total=D.prensa.some(o=>o.fecha===r.fecha&&o.mn===r.mn_mg_L&&/concentraciones totales/i.test(o.nota));
 const param=r.fuente.includes('AirTestLab')||total?'mn':'mn_inf';
 registrar(id,r.sitio,r.fecha,param,r.mn_mg_L,r.fuente,r.url,'','cita',id.startsWith('canal-')?'canales':null);
}
for(const r of D.prensa.filter(o=>o.mn!=null&&o.lugar.includes('Los Almendros')&&/^Mn total/.test(o.nota))){
 const hora=r.quien.match(/\d\d:\d\d/)?.[0];
 registrar('LA',r.lugar,r.fecha+(hora?'T'+hora:''),'mn',r.mn,r.quien.split(',')[0],r.url,r.fuente,'cita');
}
for(const r of obs.filter(o=>o.tipo==='puntual'&&o.lugar==='Captación San Enrique'&&o.hora&&o.MnP!=null)){
 const h=r.fecha+'T'+r.hora;
 if(!muestras.some(m=>m.punto==='CAP'&&m.t===h&&m.param==='mn_inf'))registrar('CAP',r.lugar,h,'mn_inf',r.MnP,r.fuente,r.url,'','cita');
}
for(const reporte of [...(D.estado_oficial?.reportes_previos||[]),D.estado_oficial?.reporte_anterior,D.estado_oficial?.reporte]){
 if(reporte?.mn_mg_L==null)continue;
 const h=reporte.fecha+'T'+reporte.hora;
 if(!muestras.some(m=>m.punto==='CAP'&&m.t===h&&m.v===reporte.mn_mg_L))registrar('CAP',reporte.lugar,h,'mn_inf',reporte.mn_mg_L,reporte.quien,reporte.fuentes[0].url,'Reporte Mapocho','oficial');
}
// Las mismas muestras pueden reaparecer en series de otras instituciones.
// Cada colección tiene un selector propio y no se suma a las demás.
for(const o of D.observatorio_local){
 const descripcion=o.lugar+' · '+o.matriz;
 const id='ocd-'+codigo(descripcion);
 for(const par of ['ph','ce','sdt','temp','turb']){
  if(o[par]==null)continue;
  registrar(id,descripcion,o.fecha+'T'+o.hora,par,o[par],o.fuente,o.url,o.folio+(o.aprox?' · Fecha aproximada':''),'campo','ciudadano',o.nota);
 }
}
origenes.ciudadano=D.observatorio_local[0].url;
const V=D.vigilancia;
const matrices={'Agua potable':'potable','Superficial / riego':'superficial','Subterránea':'subterranea','Agua de mar':'mar'};
const claveAgua=(par,fr,u)=>{
 const m=({'Manganeso':'mn','Cobre':'cu','Hierro':'fe','Aluminio':'al','Arsénico':'as','Plomo':'pb','Zinc':'zn','Molibdeno':'mo','Cadmio':'cd','Níquel':'ni'})[par];
 if(m&&u==='mg/L'&&fr==='total')return m;
 if(['mn','cu'].includes(m)&&u==='mg/L'&&/^disuelt/.test(fr))return m+'_dis';
 if(m==='mn'&&u==='mg/L'&&/^no (especificada|indicada)/.test(fr))return 'mn_inf';
 if(par==='pH')return 'ph';
 if(par==='Sulfato'&&u==='mg/L')return 'so4';
 return nuevo(par+(fr&&fr!=='no aplica'?' · '+fr:''),u)
};
for(const [i,j,k,v,l] of V.R){
 const [entidad,id,punto,region,comuna,lugar,dia,organismo]=V.M[i];
 const [par,fr,u,mat]=V.S[j];
 const sec='deis-'+matrices[mat];
 secciones[sec]='DEIS · '+mat;
 origenes[sec]=V.url;
 registrar(sec+'-'+entidad+'-'+punto,comuna+' · '+lugar,dia,claveAgua(par,fr,u),k===0?v:(k===1?'<':'>')+l,organismo,V.url,'DEIS · '+id,'registro',sec,lugar+' · '+mat+' · '+region);
}
for(const src of D.sanitarias){
 for(const f of src.filas){
  const sec='siss-'+codigo(src.prestador+' '+f.matriz);
  secciones[sec]=src.prestador+' · '+f.matriz;
  origenes[sec]=src.url_xlsx;
  const nombre=f.lugar.includes(f.comuna)?f.lugar:[f.comuna,f.lugar].filter(Boolean).join(' · ');
  const clave=claveAgua(f.parametro,f.fraccion,f.unidad);
  const ref=[f.hoja,f.celda].join(' · ');
  registrar(sec+'-'+codigo(nombre),nombre,f.fecha+(f.hora?'T'+f.hora:''),clave,f.marca==='='?f.valor:f.marca+f.limite,src.prestador,src.url_xlsx,ref,'registro',sec,
    [f.matriz,f.muestra,f.origen_unidad].filter(Boolean).join(' · '));
 }
}
const disponibles=new Map();
for(const m of muestras){
 const cod=m.sector+'|'+m.dia;
 if(!disponibles.has(cod))disponibles.set(cod,new Set());
 disponibles.get(cod).add(m.param);
}
const hoy=muestras.reduce((f,o)=>o.dia>f?o.dia:f,desde),calendario=[];
for(let x=new Date(desde+'T00:00Z');x.toISOString().slice(0,10)<=hoy;x.setUTCDate(x.getUTCDate()+1))calendario.push(x.toISOString().slice(0,10));
const orden=[...puntos.keys(),...extra.keys()],filas=[...estaciones.values()].sort((a,b)=>{
 const i=orden.indexOf(a.punto),j=orden.indexOf(b.punto);
 return i===j?a.lugar.localeCompare(b.lugar,'es'):i-j
});
const usos=()=>({
 nch1333:t('Riego · NCh 1333','Irrigation · NCh 1333','Irrigação · NCh 1333'),
 abrevadero:t('Bebida animal · NCh 1333','Livestock · NCh 1333','Dessedentação animal · NCh 1333'),
 vida:t('Vida acuática · largo plazo','Aquatic life · long term','Vida aquática · longo prazo'),
 vida_corto:t('Vida acuática · corto plazo','Aquatic life · short term','Vida aquática · curto prazo'),
 sin:t('Solo presencia de datos','Availability only','Apenas disponibilidade')
});
const estado={sector:'rio',parametro:'mn',uso:'nch1333',punto:'RM-LA',dia:''};
function referencias(p,sector){
 if(['apr','ciudadano'].includes(sector)||Object.hasOwn(secciones,sector))return {sin:null};
 const ids=(p==='mn_dis'?['vida','vida_corto']:['nch1333','abrevadero',...(['ph','cu'].includes(p)?['vida']:[])]);
 const dict={};
 for(const k of ids){
  const ref=D.excedencias.find(r=>r.param===(p==='mn_dis'?'mn':p)&&r.umbral_id===k&&/^verificado/.test(r.estado));
  if(!ref)continue;
  const topes=String(ref.limite).split(/[–]| a /).map(Number);
  if(topes.every(Number.isFinite)&&(p==='ph'?topes.length===2&&topes[0]<topes[1]:topes.length===1&&topes[0]>0))dict[k]=topes;
 }
 dict.sin=null;return dict
}
const ultima=q=>muestras.filter(q).reduce((a,b)=>b.t>a?b.t:a,'');
const cortes=[ultima(r=>r.fuente.startsWith('SNIFA ')),ultima(r=>r.fuente.startsWith('DGA ')),ultima(r=>r.tipo==='sensor')];
let dias,porFecha,ultimoDia,celdas,lista,limite,activa,params,escala,rotulos;
const acotar=(s,op)=>typeof s==='string'&&Object.hasOwn(op,s)?s:Object.keys(op)[0];
function preparar(obj){
 const sector=acotar(obj.sector,sectores());
 const incluidas=muestras.filter(r=>r.sector===sector);
 params=Object.fromEntries(Object.entries(nombres()).filter(([p])=>incluidas.some(o=>o.param===p)));
 const parametro=acotar(obj.parametro,params),refs=referencias(parametro,sector);
 const uso=acotar(obj.uso,refs);
 limite=refs[uso];
 lista=filas.filter(r=>r.sector===sector);
 celdas=new Map();
 porFecha=new Map(calendario.map(d=>[d,new Set()]));
 for(const m of incluidas){
  if(m.param!==parametro)continue;
  const key=m.punto+'|'+m.dia;
  if(!celdas.has(key))celdas.set(key,[]);
  celdas.get(key).push(m);
  porFecha.get(m.dia)?.add(m.punto);
 }
 ultimoDia=calendario.findLast(d=>porFecha.get(d).size)||hoy;
 const filtro=calendario.includes(obj.filtro)?obj.filtro:'';
 const solo=obj.solo==='1'?'1':'0';
 dias=filtro?[filtro]:calendario;
 if(solo==='1')lista=lista.filter(o=>dias.some(d=>porFecha.get(d).has(o.punto)));
 const dia=filtro||(dias.includes(obj.dia)?obj.dia:ultimoDia), sitios=porFecha.get(dia);
 const existe=lista.some(o=>o.punto===obj.punto);
 const punto=existe&&(obj.dia===dia||sitios.has(obj.punto))?obj.punto:
    sitios.has('RM-LA')?'RM-LA':lista.find(o=>sitios.has(o.punto))?.punto||lista[0]?.punto||'';
 Object.assign(estado,{punto,dia,sector,parametro,uso,filtro,solo});
 escala=limite?crearEscala():[];
 rotulos={
  vacio:sector==='sensor'?t('Sin lectura','No reading','Sem leitura'):t('Sin muestra','No sample','Sem amostra'),
  dato:t('Sin comparación','No comparison','Sem comparação'),
  incierto:t('Nivel incierto','Uncertain level','Nível incerto')
 };
 for(const {id,descripcion} of escala)rotulos[id]=t('Nivel ','Level ','Nível ')+simbolos[id]+' · '+descripcion;
}
const idiomaLocal=()=>t('es-CL','en-GB','pt-BR');
const fechas=new Map();
function fecha(iso,mes='short'){
 const dia=iso.slice(0,10),locale=idiomaLocal(),id=locale+mes+dia;
 if(!fechas.has(id))fechas.set(id,new Date(dia+'T12:00Z').toLocaleDateString(locale,{timeZone:'UTC',day:'numeric',month:mes,...(mes==='long'?{year:'numeric'}:{})}));
 return fechas.get(id)
}
const numero=v=>v.toLocaleString(idiomaLocal(),{maximumFractionDigits:9});
const valor=m=>(m.marca||'')+numero(m.v)+' '+unidad(m.param);
// Cortes visuales. Solo la referencia seleccionada procede de la norma o guía.
// En pH se compara la distancia por fuera del intervalo, en unidades de pH.
const simbolos={vacio:'',n1:'1',n2:'2',n3:'3',n4:'4',n5:'5',dato:'◆',incierto:'?'};
function crearEscala(){
 const ph=limite.length===2;
 const topes=ph?[0,0.25,0.5,1,Infinity]:[0.5,1,2,5,Infinity];
 const fmt=x=>numero(x)+(ph?'':'×');
 return topes.map((tope,i)=>{
  const anterior=topes[i-1];
  const inferior=ph?limite[0]-tope:-Infinity;
  const superior=ph?limite[1]+tope:Number((limite[0]*tope).toPrecision(13));
  const etiqueta=ph&&i===0?t('En rango','In range','Na faixa'):
   i===4?'>'+fmt(anterior):
   i===0?'≤'+fmt(tope):'>'+numero(anterior)+' – ≤'+fmt(tope);
  const descripcion=ph&&i===0?etiqueta:[
   i>0?t('más de ','over ','mais de ')+numero(anterior):'',
   i<4?t('hasta ','up to ','até ')+numero(tope):'',
   ph?t('unidades de pH fuera del rango','pH units outside the range','unidades de pH fora da faixa'):t('veces la referencia','times the reference','vezes a referência')
  ].filter(Boolean).join(' ');
  return {id:'n'+(i+1),inferior,superior,etiqueta,descripcion}
 })
}
// Un límite informado (<, >) representa un conjunto de niveles posibles.
// La desigualdad es estricta, incluso si el límite coincide con un corte.
function niveles({v,marca,punto}){
 if(!limite||punto==='OCE')return null;
 if(marca==='<'){
  if(limite.length===2)return [1+escala.findIndex(n=>v>n.inferior),5];
  return [1,1+escala.findIndex(n=>v<=n.superior)]
 }
 if(marca==='>')return [1+escala.findIndex(n=>v<n.superior),5];
 const nivel=1+escala.findIndex(n=>n.inferior<=v&&v<=n.superior);
 return [nivel,nivel]
}
function grupo(reg){
 if(!reg.length)return 'vacio';
 let menor=0,mayor=0;
 for(const m of reg){
  const intervalo=niveles(m);
  if(!intervalo)return 'dato';
  menor=Math.max(menor,intervalo[0]);mayor=Math.max(mayor,intervalo[1]);
 }
 return menor===mayor?'n'+menor:'incierto'
}
const opciones=(dict,act)=>Object.entries(dict).map(([k,v])=>`<option value="${esc(k)}" ${k===act?'selected':''}>${esc(v)}</option>`).join('');
const q=s=>root.querySelector(s);
const marca=k=>`<i aria-hidden="true" class="gm-${k}" title="${esc(rotulos[k])}">${simbolos[k]}</i>`;
const marcaResultado=m=>{
 const k=grupo([m]);
 return marca(k)+`<span class="gm-oculto">${esc(rotulos[k])}</span>`
};
const resumen=(r,dia,reg)=>[r.lugar,fecha(dia,'long'),rotulos[grupo(reg)],reg.length?String(reg.length)+' '+(reg.length===1?t('resultado','result','resultado'):t('resultados','results','resultados')):''].filter(Boolean).join(', ');
function cuantos(d){
 const n=porFecha.get(d)?.size||0;
 return n===0?rotulos.vacio:n+' '+(n===1?t('lugar','site','local'):t('lugares','sites','locais'));
}
function recientes(){
 const {punto,dia}=estado, r=estaciones.get(punto);
 const historial=calendario.filter(d=>porFecha.get(d).has(punto)).slice(-3);
 const links=historial.map(d=>{
  const reg=celdas.get(punto+'|'+d);
  const cantidad=reg.length===1?valor(reg[0]):reg.length+' '+t('resultados','results','resultados');
  return `<button type="button" data-fecha="${d}" aria-pressed="${dia===d}">${fecha(d)} <b>${esc(cantidad)}</b></button>`;
 }).join('');
 q('.gm-recientes').innerHTML=`<span><b>${fecha(dia)}</b> · ${cuantos(dia)}</span>${links?`<strong>${esc(r.lugar)}</strong>${links}`:''}`;
}
function detalle(){
 recientes();
 const {dia,punto,parametro}=estado, r=estaciones.get(punto),reg=celdas.get(punto+'|'+dia)||[];
 const titulo=esc(r.lugar)+' · '+fecha(dia,'long');
 const alternas=[...new Set(muestras.filter(m=>m.punto===punto&&m.dia===dia&&m.param!==parametro&&m.param.split('_')[0]===parametro.split('_')[0]).map(m=>m.param))];
 const conteo=reg.length===1?t('resultado','result','resultado'):t('resultados','results','resultados');
 const subtit={registro:t('Registro','Record','Registro'),campo:t('En terreno','Field measurement','Em campo'),lab:t('Laboratorio','Laboratory','Laboratório'),
  sensor:t('Sensor preliminar','Preliminary sensor','Sensor preliminar'),otra:t('Entidad','Institution','Entidade'),
  cita:t('Según la fuente','As reported','Segundo a fonte'),oficial:t('Balance oficial','Official update','Balanço oficial')};
 q('.gm-detalle').innerHTML=`<div class="gm-res"><strong>${titulo}</strong><span>${esc(nombres()[parametro])} · ${reg.length?reg.length+' '+conteo:rotulos.vacio}</span></div>
 ${reg.length?`<ul>${reg.slice().sort((a,b)=>a.t.localeCompare(b.t)).map(m=>`<li>${marcaResultado(m)}<b>${esc(valor(m))}</b><time datetime="${esc(m.t)}">${m.t.slice(11,16)||t('Sin hora','Time unavailable','Sem horário')}</time>
 <span>${subtit[m.tipo]} · ${esc(m.lab)}<small>${esc(m.original)}</small></span>${link(m.url,m.fuente||t('Fuente','Source','Fonte'))}</li>`).join('')}</ul>`:
 `<p>${t('Sin muestra publicada de este parámetro para ese lugar y día. La ausencia de datos no demuestra que el agua esté limpia.','No published sample for this parameter, site and date. Missing data do not establish clean water.','Sem amostra publicada deste parâmetro para o local e o dia. A falta de dados não prova que a água esteja limpa.')}</p>`}`;
 if(!porFecha.get(dia).size)ofrecerAlternativa();
 else if(!reg.length&&alternas.length)q('.gm-detalle').insertAdjacentHTML('beforeend','<div class="gm-alternas">'+alternas.map(k=>'<button type="button" data-alterna="'+esc(k)+'">'+esc(nombres()[k])+' →</button>').join('')+'</div>');
 q('.gm-lector').textContent=resumen(r,dia,reg)+' '+reg.slice(0,3).map(m=>valor(m)+' · '+m.lab).join(', ');
}
function mostrarCelda(el){
 const panel=q('.gm-panel'),b=panel.getBoundingClientRect(),c=el.getBoundingClientRect();
 if(!b.width)return;
 const left=b.left+q('tbody th').offsetWidth,top=b.top+q('thead').offsetHeight;
 if(c.left<left||c.right>b.left+panel.clientWidth)panel.scrollLeft+=c.left-left-(panel.clientWidth-(left-b.left)-c.width)/2;
 if(c.top<top||c.bottom>b.top+panel.clientHeight)panel.scrollTop+=c.top-top-(panel.clientHeight-(top-b.top)-c.height)/2;
}
function seleccionar(el,enfocar,avisar){
 if(!el)return;
 if(activa){
  activa.tabIndex=-1;activa.setAttribute('aria-pressed','false');
  activa.closest('tr').classList.remove('gm-fila');
  q('.gm-fechas').children[activa.closest('td').cellIndex]?.classList.remove('gm-columna');
 }
 activa=el;el.tabIndex=0;el.setAttribute('aria-pressed','true');
 const fila=el.closest('tr'),col=el.closest('td').cellIndex;
 fila.classList.add('gm-fila');q('.gm-fechas').children[col].classList.add('gm-columna');
 estado.punto=fila.dataset.punto;estado.dia=dias[col-1];
 mostrarCelda(el);
 if(enfocar)el.focus({preventScroll:true});
 detalle();if(avisar){
  const panel=q('.gm-panel'),d=q('.gm-detalle').getBoundingClientRect(),cab=document.getElementById('cabecera');
  const tope=panel.getBoundingClientRect().top-(cab?.offsetHeight||0)-10;
  const delta=Math.min(d.top+Math.min(205,d.height)+12-innerHeight,tope);
  if(delta>0)window.scrollBy(0,delta);
  notificar();
 }
}
function notificar(){
 root.dispatchEvent(new CustomEvent('grilla-cambio',{bubbles:true,detail:{...estado}}))
}
function redibujar(obj){
 preparar(obj);
 const {sector,uso,parametro,dia,punto}=estado,refs=referencias(parametro,sector);
 const opcionesUso=Object.fromEntries(Object.keys(refs).map(k=>[k,usos()[k]]));
 const esSensor=sector==='sensor';
 const presentes=new Set();
 for(const reg of celdas.values())for(const m of reg)presentes.add(grupo([m]));
 const leyenda=['vacio','dato','incierto'].filter(k=>k==='vacio'||presentes.has(k));
 const meses=new Map();
 for(const d of dias)meses.set(d.slice(0,7),(meses.get(d.slice(0,7))||0)+1);
 const alineacion=(label,clave,options)=>`<label>${label}<select data-gm="${clave}" ${Object.keys(options).length===1?'disabled':''}>${opciones(options,estado[clave])}</select></label>`;
 const filtros={'':t('Todas las fechas','All dates','Todas as datas'),...Object.fromEntries([...calendario].reverse().map(d=>[d,fecha(d)+' · '+cuantos(d)]))};
 const ultimoTexto=esSensor?t('Última lectura','Last reading','Última leitura'):t('Último día con muestras','Latest sampling day','Último dia com amostras');
 const soloTexto=esSensor?t('Solo lugares con lecturas','Sites with readings only','Apenas locais com leituras'):t('Solo lugares con muestras','Sites with samples only','Apenas locais com amostras');
 const rubro=esSensor?t('Lecturas','Readings','Leituras'):t('Muestras','Samples','Amostras');
 const rango=limite?limite.map(numero).join('–')+' '+unidad(parametro):'';
 const inicio=fecha(desde),fin=fecha(hoy,'long');
 const tituloEscala=limite?.length===2?t('Distancia fuera del rango de pH','Distance outside the pH range','Distância fora da faixa de pH'):t('Veces la referencia','Multiples of the reference','Múltiplos da referência');
 const normativa=t('Los límites sirven para comparar. No certifican la seguridad del agua.','Reference values are for comparison only and cannot certify water safety.','As referências permitem comparar. Não certificam a segurança da água.');
 const cortesTexto=cortes.map(c=>fecha(c)+(c.includes('T')?' · '+c.slice(11,16):''));
 const sin=t('Celda vacía significa «sin muestra» para ese parámetro, lugar y día. No indica agua limpia.','An empty cell means no sample for this parameter, site and day. It does not mean clean water.','Célula vazia significa «sem amostra» para este parâmetro, local e dia. Não indica água limpa.');
 const regla=limite?t('Cada celda muestra el nivel más alto del día. Selecciónala para ver todos los resultados.','Each cell shows the highest level that day. Select it to view all results.','Cada célula mostra o nível mais alto do dia. Selecione-a para ver todos os resultados.'):t('Selecciona una celda para revisar los resultados.','Select a cell to view results.','Selecione uma célula para ver os resultados.');
 const criterio=t('Los cinco niveles sirven para comparar valores. Carecen de carácter normativo. El signo de interrogación indica que el límite informado permite más de un nivel para un resultado o para el máximo del día.','The five levels are a visual aid, not official risk categories. A question mark means that the reported limit allows several possible levels for an individual result or the daily maximum.','Os cinco níveis são um recurso visual, sem categorias oficiais de risco. A interrogação indica que o limite informado permite mais de um nível para um resultado ou para o máximo diário.');
 const instruccion=t('Usa las flechas para recorrer días y lugares. Inicio y Fin saltan al primer y último día.','Use the arrow keys to move between days and sites. Home and End jump to the first and last day.','Use as setas para mudar o dia e o local. Home e End levam ao primeiro e ao último dia.');
 const titulo=esSensor?t('Lecturas de la estación','Station readings','Leituras da estação'):t('Muestras por lugar y día','Samples by site and day','Amostras por local e dia');
 activa=null;
 root.innerHTML=`<div class="gm-top"><div><span class="gm-kicker">${t('Mediciones · sin simulación','Measured data only','Medições · sem simulação')}</span>
 <h3>${titulo}</h3><p>${inicio} – ${fin} · v${document.querySelector('meta[name=version]').content}</p></div>
 <div class="gm-busca"><button type="button" data-comunidad>${t('Reportes ciudadanos y redes','Community and social media','Relatos e redes sociais')} →</button>
 <button type="button" class="gm-csv"  data-accion="csv" aria-label="${t('Descargar resultados en CSV','Download results as CSV','Baixar resultados em CSV')}">↓ CSV</button></div></div>
 <div class="gm-controles">${alineacion(t('Sector','Area','Setor'),'sector',sectores())}
 ${alineacion(t('Parámetro','Parameter','Parâmetro'),'parametro',params)}
 ${alineacion(t('Referencia','Reference','Referência'),'uso',opcionesUso)}
 ${alineacion(t('Fecha de toma','Sampling date','Data da coleta'),'filtro',filtros)}</div>
 <div class="gm-busca">
 <button type="button" data-accion="reciente">${ultimoTexto} · ${fecha(ultimoDia)}</button>
 <label><input type="checkbox" data-gm="solo" ${estado.solo==='1'?'checked':''}> ${soloTexto}</label>
 ${estado.filtro||estado.solo==='1'?`<button type="button" data-accion="todas">${t('Ver toda la grilla','Full grid','Ver toda a grade')}</button>`:''}
 </div>
 <div class="gm-recientes" aria-live="polite"></div>
 <div class="gm-otras"></div>
 <details class="gm-cortes"><summary>${t('Última fecha por fuente','Latest date by source','Última data por fonte')}</summary>
 <div class="gm-busca">${Object.entries(sectores()).map(([k,n])=>{
 const dd=calendario.findLast(f=>disponibles.has(k+'|'+f));if(!dd)return '';
 const conjunto=disponibles.get(k+'|'+dd),par=conjunto.has(parametro)?parametro:conjunto.has('mn')?'mn':[...conjunto][0];
 return `<button type="button" data-otra="${esc(k)}" data-corte="${dd}" data-variable="${esc(par)}"><b>${fecha(dd)}</b> · ${esc(n)} · ${esc(nombres()[par])} →</button>`}).join('')}</div>
 <p>${t('Última fecha de toma o lectura de cada serie. La fecha de publicación puede ser posterior. El parte de San Enrique no especifica la fracción del manganeso.','Latest sampling or reading date in each series. Publication can be later. The San Enrique bulletin does not specify the manganese fraction.','Última coleta ou leitura em cada série. A publicação pode ser posterior. O boletim de San Enrique não indica a fração do manganês.')}</p></details>
 <p class="gm-nota"><strong>${esSensor?t('Las celdas vacías indican que faltan lecturas del sensor.','Empty cells mean no sensor readings.','As células vazias indicam falta de leituras do sensor.'):sin}</strong> ${regla}</p>
 <div class="gm-legend">
  ${limite?`<b>${tituloEscala} · ${esc(rango)}</b>
  <div class="gm-escala">${escala.map(({id,etiqueta})=>`<span>${marca(id)}<span class="gm-oculto">${esc(rotulos[id])}</span><span aria-hidden="true">${esc(etiqueta)}</span></span>`).join('')}</div>`:''}
  <div class="gm-claves">${leyenda.map(k=>`<span>${marca(k)}${rotulos[k]}</span>`).join('')}</div>
 </div>
 <span class="gm-oculto" id="gm-ayuda">${instruccion}</span>
 <div class="gm-panel${estado.filtro?' gm-dia':''}" role="region" aria-label="${titulo}" aria-describedby="gm-ayuda">
 <table aria-label="${esc(titulo+' · '+params[parametro])}"><thead>
 <tr><th scope="col" class="gm-direccion">${sector==='rio'?t('Río abajo ↓','Downstream ↓','Rio abaixo ↓'):rubro}</th>${[...meses].map(([mes,n])=>`<th scope="colgroup" colspan="${n}"><span>${new Date(mes+'-01T12:00Z').toLocaleDateString(idiomaLocal(),{month:'short',timeZone:'UTC'})}</span></th>`).join('')}</tr>
 <tr class="gm-fechas"><th scope="col">${t('Lugar','Site','Local')}</th>${dias.map(d=>`<th scope="col">${d.slice(8,10)}</th>`).join('')}</tr></thead>
 <tbody>${lista.map(r=>`<tr data-punto="${esc(r.punto)}"><th scope="row" title="${esc(r.lugar)}">${esc(r.lugar)}</th>${dias.map(d=>{
   const reg=celdas.get(r.punto+'|'+d)||[],k=grupo(reg),tituloCelda=resumen(r,d,reg);
   return `<td><button type="button" tabindex="-1" aria-pressed="false" class="gm-celda gm-${k}" aria-label="${esc(tituloCelda)}" title="${esc(tituloCelda)}">${estado.filtro&&reg.length?`<span>${simbolos[k]}</span> ${reg.length===1?esc(valor(reg[0])):reg.length+' '+t('resultados','results','resultados')}`:simbolos[k]}</button></td>`
 }).join('')}</tr>`).join('')}</tbody></table></div>
 <div class="gm-guias"><span>${t('Desliza o usa las flechas para explorar','Swipe or use the arrow keys','Deslize ou use as setas para explorar')}</span>
 <button type="button" data-accion="primero">← ${t('Inicio','Start','Início')}</button>
 <button type="button" data-accion="ultimo">${t('Fin','End','Fim')} →</button></div>
 <div class="gm-detalle"></div><div class="gm-oculto gm-lector" aria-live="polite" aria-atomic="true"></div>
 <details class="gm-notas"><summary>${t('Fuentes, fechas y criterios','Sources, dates and criteria','Fontes, datas e critérios')}</summary>
 <ul><li>${link(G.ficha,'SMA · SNIFA')} · ${cortesTexto[0]} · ${t('Muestras de agua superficial de Anglo American. Se excluyeron datos en conflicto y efluentes industriales.','Anglo American surface water samples. Conflicting records and industrial effluents were excluded.','Amostras de água superficial da Anglo American. Dados conflitantes e efluentes industriais foram excluídos.')}</li>
 <li>${link(D.muestras_dga.find(r=>['rio','canal'].includes(r.ambito))?.url,'Laboratorio Ambiental DGA')} · ${cortesTexto[1]} · ${t('Se usa la fecha de toma. Cada celda enlaza al informe correspondiente.','Dates refer to sampling. Each cell links to the relevant report.','Usa-se a data da coleta. Cada célula leva ao relatório correspondente.')}</li>
 <li>${link(G.sensor.url_dga,'DGA · Los Almendros')} · ${cortesTexto[2]} · ${t('Lecturas preliminares en «Sensor DGA», separadas de las muestras. Serie histórica de','Preliminary readings under “DGA sensor”, separate from samples. Historical series by','Leituras preliminares em «Sensor DGA», separadas das amostras. Série histórica de')} ${link(G.sensor.recopilacion.split(', ').at(-1),'Minería Transparente')} · ${link(G.sensor.licencia_recopilacion?.split(', ').at(-1),'CC BY 4.0')}</li>
 <li>${t('Otras entidades aportan registros con fecha. Las cifras sin fracción identificada se consultan aparte. El signo < indica que el resultado está bajo el límite informado.','Other institutions provide dated records. Results with an unspecified fraction are shown separately. A < sign means a result below the reporting limit.','Outras entidades fornecem registros datados. Valores sem fração identificada aparecem separadamente. O sinal < indica resultado abaixo do limite informado.').replaceAll('<','&lt;')} ${normativa}</li>${limite?`<li>${criterio}</li>`:''}</ul></details>`;
 if(estado.filtro){
  const disponiblesHoy=Object.entries(sectores()).filter(([k])=>k!==sector&&disponibles.has(k+'|'+dia));
  disponiblesHoy.sort(([a],[b])=>Number(disponibles.get(b+'|'+dia).has(parametro))-Number(disponibles.get(a+'|'+dia).has(parametro)));
  if(disponiblesHoy.length)q('.gm-otras').innerHTML=`<details><summary>${t('Otras series con datos el ','Other series on ','Outras séries em ')}${fecha(dia)} · ${disponiblesHoy.length}</summary><div class="gm-busca">${disponiblesHoy.map(([k,n])=>{
   const conjunto=disponibles.get(k+'|'+dia), par=conjunto.has(parametro)?parametro:[...conjunto][0];
   return `<button type="button" data-otra="${esc(k)}" data-variable="${esc(par)}">${esc(n)} · ${esc(nombres()[par])} →</button>`
  }).join('')}</div></details>`;
 }
 if(estado.filtro||!lista.length)q('.gm-guias').style.display='none';
 if(origenes[sector]){
  q('.gm-nota').insertAdjacentHTML('beforebegin',`<p class="gm-origen">${link(origenes[sector],sectores()[sector])} · ${t('Consulta independiente. Puede coincidir con otras publicaciones. No sumar entre fuentes.','Separate series. Records may overlap. Do not add sources together.','Série independente. Os dados podem se repetir. Não somar fontes.')}</p>`);
 }
 if(!lista.length){
  q('.gm-panel').style.display='none';q('.gm-csv').disabled=true;
  q('.gm-recientes').textContent=fecha(dia,'long')+' · '+rotulos.vacio+' · '+params[parametro];
  q('.gm-detalle').textContent=t('No hay resultados publicados para estos filtros.','No published results for these filters.','Não há resultados publicados para estes filtros.');
  ofrecerAlternativa();return
 }
 const index=lista.findIndex(r=>r.punto===punto);
 seleccionar(q('tbody').rows[index].cells[dias.indexOf(dia)+1].firstElementChild,false,false);
}
function ofrecerAlternativa(){
 const {dia,sector,parametro}=estado;
 const otros=new Set(muestras.filter(m=>m.dia===dia&&m.sector===sector&&m.param!==parametro).map(m=>m.param));
 if(!otros.size)return;
 q('.gm-detalle').insertAdjacentHTML('beforeend',`<div class="gm-alternas">${t('Otros parámetros con datos ese día','Other parameters on this date','Outros parâmetros nessa data')} · ${[...otros].map(k=>`<button type="button" data-alterna="${esc(k)}">${esc(nombres()[k])} →</button>`).join('')}</div>`);
}
function saltar(fila,col){
 const tr=q('tbody').rows[Math.max(0,Math.min(lista.length-1,fila))];
 seleccionar(tr.cells[Math.max(1,Math.min(dias.length,col))].firstElementChild,true,true);
}
function csv(){
 const {sector,parametro}=estado,analito=nombres()[parametro],serie=sectores()[sector];
 const rows=muestras.filter(m=>m.param===parametro&&m.sector===sector&&(!estado.filtro||m.dia===estado.filtro)).map(m=>({
  lugar:m.lugar,punto:m.punto,serie,detalle:m.original,analito,fecha:m.dia,hora:m.t.slice(11,16),parametro:m.param,
  valor:m.v,indicador:m.marca||'=',unidad:unidad(m.param),metodo:m.tipo,entidad:m.lab,fuente:m.fuente,url:m.url,
  referencia:limite&&m.punto!=='OCE'?estado.uso:'sin',limite_inferior:m.punto!=='OCE'&&limite?.length===2?limite[0]:'',
  limite_superior:m.punto!=='OCE'?limite?.at(-1)??'':'',nivel_minimo:niveles(m)?.[0]??'',nivel_maximo:niveles(m)?.[1]??''
 }));
 window.bajarCSV('muestras_'+sector+'_'+parametro+(estado.filtro?'_'+estado.filtro:''),rows);
}
window.Grilla=Object.freeze({
 muestras,vista:()=>({...estado}),
 restaurar:obj=>{if(root&&obj&&typeof obj==='object')redibujar(obj)}
});
if(!root)return;
window.abrirMediciones=(obj={})=>{
 window.panelNavigate('grilla-mediciones',true,true);
 redibujar({sector:'rio',parametro:'mn',uso:'nch1333',punto:'RM-LA',...obj});
 notificar();requestAnimationFrame(()=>{if(activa)mostrarCelda(activa)});
};
function filtrar(filtro,solo){
 redibujar({...estado,filtro,solo,dia:filtro||estado.dia,punto:filtro&&!porFecha.get(filtro)?.has(estado.punto)?'':estado.punto});
 q('[data-gm="filtro"]').focus({preventScroll:true});notificar();
}
root.setAttribute('translate','no');
root.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.otra){
  redibujar({sector:btn.dataset.otra,parametro:btn.dataset.variable,filtro:btn.dataset.corte||estado.filtro,solo:'1'});
  q('[data-gm="sector"]').focus({preventScroll:true});notificar();return
 }
 if(btn.dataset.accion==='reciente')return filtrar(ultimoDia,'1');
 if(btn.dataset.accion==='todas')return filtrar('','0');
 if(btn.dataset.fecha)return filtrar(btn.dataset.fecha,estado.solo);
 if(btn.dataset.alterna){
  redibujar({...estado,parametro:btn.dataset.alterna,uso:''});
  activa?.focus({preventScroll:true});notificar()
 }else if(btn.classList.contains('gm-celda'))seleccionar(btn,false,true);
 else if(btn.dataset.accion==='csv')csv();
 else if(btn.dataset.accion)saltar(activa.closest('tr').sectionRowIndex,btn.dataset.accion==='primero'?1:dias.length);
});
root.addEventListener('change',e=>{
 const campo=e.target.dataset.gm;
 if(campo==='filtro')return filtrar(e.target.value,e.target.value?'1':'0');
 if(campo==='solo'){
  redibujar({...estado,solo:e.target.checked?'1':'0'});
  q('[data-gm="solo"]').focus({preventScroll:true});notificar();return;
 }
 if(!['sector','parametro','uso'].includes(campo))return;
 redibujar({...estado,[campo]:e.target.value,...(campo==='uso'?{}:{dia:'',punto:'',uso:''})});
 q('[data-gm="'+campo+'"]').focus({preventScroll:true});notificar()
});
root.addEventListener('keydown',e=>{
 if(!e.target.matches('.gm-celda')||e.altKey||e.metaKey)return;
 const fila=e.target.closest('tr').sectionRowIndex,col=e.target.closest('td').cellIndex;
 const destino={ArrowUp:[fila-1,col],ArrowDown:[fila+1,col],ArrowLeft:[fila,col-1],ArrowRight:[fila,col+1],
  Home:[e.ctrlKey?0:fila,1],End:[e.ctrlKey?lista.length-1:fila,dias.length]}[e.key];
 if(destino){e.preventDefault();saltar(...destino)}
});
idioma?.addEventListener('change',()=>redibujar(estado));
new ResizeObserver(()=>{if(activa&&root.clientWidth)mostrarCelda(activa)}).observe(root);
redibujar(estado);
})();
