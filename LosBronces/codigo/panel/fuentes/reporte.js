// El día consultado es independiente del reloj de la simulación. Las fechas de los
// registros ya están en hora de Santiago. UTC se usa solo para aritmética de calendario.
(()=>{
'use strict';
const D=window.__DATOS, oficial=D.estado_oficial, idioma=document.querySelector('#idioma');
const t=(es,en,pt)=>({en,pt})[idioma.value]||es;
const locale=()=>t('es-CL','en-GB','pt-BR');
const escapar=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=(v,n=3,min=0)=>v.toLocaleString(locale(),{maximumFractionDigits:n,minimumFractionDigits:min});
const diaDe=r=>r.t.slice(0,10), horaDe=r=>r.t.slice(11,16);
const mover=(dia,n)=>new Date(Date.parse(dia+'T12:00Z')+n*86400000).toISOString().slice(0,10);
const fecha=(d,breve=false)=>new Date(d+'T12:00Z').toLocaleDateString(locale(),{
 day:'numeric',month:breve?'short':'long',year:breve?undefined:'numeric',timeZone:'UTC'
}).replace(/\./g,'');
const partes=[...(oficial.reportes_previos||[]),oficial.reporte_anterior,oficial.reporte].filter(p=>p?.fecha);
const inicio=diaDe(D.pluma[0]),finModelo=D.pluma.at(-1);
const sensor=D.dga_publica||[];
const lab=window.Grilla.muestras.filter(r=>r.punto==='RM-LA'&&r.param==='mn'&&r.tipo==='lab'&&r.fuente.startsWith('SNIFA '));
const captacion=D.observaciones_territoriales.filter(r=>r.lugar==='Captación San Enrique');
const ultima=[...partes.map(p=>p.fecha),...captacion.map(p=>p.fecha),...lab.map(diaDe),
 ...sensor.map(diaDe),diaDe(finModelo)].sort().at(-1);
const btn=document.createElement('button'),dlg=document.createElement('dialog');
btn.className='at-parte';btn.type='button';btn.translate=false;
btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls','reporte-dia');
document.querySelector('#explore .mc-actions').append(btn);
dlg.id='reporte-dia';dlg.className='at-boletin';dlg.translate=false;
dlg.setAttribute('aria-label','Mapocho–Maipo');
document.querySelector('.lb').append(dlg);
const q=s=>dlg.querySelector(s);
const link=(url,titulo)=>/^https?:\/\//.test(url||'')?
 '<a href="'+escapar(url)+'" target="_blank" rel="noopener noreferrer">'+escapar(titulo)+'</a>':escapar(titulo);
let dia=ultima;
const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const ic={
 prev:svg('<path d="m15 6-6 6 6 6"/>'),next:svg('<path d="m9 6 6 6-6 6"/>'),
 cerrar:svg('<path d="m6 6 12 12m0-12L6 18"/>'),
 imprimir:svg('<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1"/>'),
 copiar:svg('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>'),
 cron:svg('<path d="M2 4v6h6M3 10a9 9 0 1 1 2 9M12 7v5l3 2"/>'),
};
const logo=document.querySelector('.brand img').cloneNode();
logo.removeAttribute('id');logo.className='re-logo';
const version=document.querySelector('meta[name=version]').content;
const rotulo=()=>t('Reporte ejecutivo','Executive brief','Relatório executivo');
const base=/*SERIES_MINUTA*/null;
const punto={'SF-VTO':'Túnel Ortiga','SF-PMS':'Paso Marchant','SF-AYL':'Antes de Yerba Loca','RM-LA':'Junta Molina'};
const sustancias=()=>({mn:t('Manganeso total','Total manganese','Manganês total'),cu:t('Cobre total','Total copper','Cobre total'),so4:t('Sulfato','Sulfate','Sulfato')});
const inicioEvento=D.cronologia.map(x=>x.fecha).sort()[0];
const desdeBase=inicioEvento.slice(0,4)+'-01-01';
const dias=7;
const horaSerie=(s,k,h)=>{
 if(!s?.[k]||!h.includes('T'))return null;
 const u=(Date.parse(h+'Z')-Date.parse(s.inicio+'Z'))/(3600000*s.paso_h);
 if(!Number.isFinite(u)||u<0||u>s[k].length-1)return null;
 const a=Math.floor(u),b=Math.ceil(u),x=s[k][a],y=s[k][b];
 return [x,y].every(Number.isFinite)?x+(y-x)*(u-a):null;
};
const seriesPunto=Object.fromEntries(D.serie_horaria.map(x=>[x.punto+'/'+x.serie,x]));
// Misma estación, analito y minuto. Nunca extrapolar ni asignar un valor a un dato censurado.
const registros=base.filas.map(([id,k,h,v,marca,conflicto,doc,informe])=>{
 const d=h.slice(0,10),ok=marca==='='&&!conflicto;
 const [m,lo,hi]=['mejor','p05','p95'].map(a=>horaSerie(seriesPunto[id+'/'+a],k,h));
 const par=ok&&[m,lo,hi].every(Number.isFinite)&&hi>=lo;
 return {id,k,h,d,v,marca,conflicto,doc,informe,ok,par,m,lo,hi,dentro:par&&v>=lo&&v<=hi};
}).sort((a,b)=>a.h.localeCompare(b.h));
const resumenPeriodo=filas=>({
 med:d3.median(filas,r=>r.v),n:filas.length,dias:new Set(filas.map(r=>r.d)).size,fin:filas.at(-1)
});
function calcular(corte){
 const desde=mover(corte,1-dias),iniAnt=mover(desde,-dias),finAnt=mover(desde,-1);
 const registrosCorte=registros.filter(r=>r.d>=desdeBase&&r.d<=corte);
 const validos=registrosCorte.filter(r=>r.ok);
 const filas=[];
 for(const k of Object.keys(sustancias()))for(const id of Object.keys(punto)){
  const serie=validos.filter(r=>r.id===id&&r.k===k);
  const ref=resumenPeriodo(serie.filter(r=>r.d<inicioEvento));
  const ant=resumenPeriodo(serie.filter(r=>r.d>=iniAnt&&r.d<desde));
  const rec=serie.filter(r=>r.d>=desde),act=resumenPeriodo(rec);
  const pares=rec.filter(r=>r.par),u=pares.at(-1);
  const variacion=act.n&&ant.med>0?(act.med/ant.med-1)*100:null;
  const razon=act.n&&ref.med>0?act.med/ref.med:null;
  filas.push({id,k,ref,ant,act,variacion,razon,u,ultimo:serie.at(-1),pares:pares.length,
   dentro:pares.filter(r=>r.dentro).length,err:d3.median(pares,r=>Math.abs(r.m-r.v))});
 }
 return {desde,iniAnt,finAnt,corte,filas,registrosCorte,
  descartes:registrosCorte.filter(r=>!r.ok).length,
  pares:filas.reduce((a,r)=>a+r.pares,0),dentro:filas.reduce((a,r)=>a+r.dentro,0)};
}
const corto=d=>fecha(d,true);
const n3=(v,prec=3)=>Number.isFinite(v)?num(v,prec):'—';
const pct=v=>Number.isFinite(v)?v.toLocaleString(locale(),{maximumFractionDigits:1,signDisplay:'exceptZero'})+' %':'—';
const veces=v=>Number.isFinite(v)?num(v,2,2)+'×':'—';
const momento=r=>corto(r.d)+(r.h.includes('T')?' · '+r.h.slice(11,16):'');
const intervalo=(a,b)=>corto(a)+' – '+corto(b);
const fm=v=>typeof v==='number'?String(+v.toFixed(7)).replace('.',','):String(v??'');
function exportar(){
 const a=calcular(dia);
 const cab=['corte','ventana','referencia_previa','estacion','nombre','parametro','fecha_hora_santiago','unidad','indicador','observado','conflicto','incluido','estimacion','p05','p95','observado_menos_estimacion','en_banda','mediana_previa','n_previa','mediana_7d_anteriores','n_anteriores','mediana_7d','n_7d','dias_con_muestra_7d','cambio_pct','razon_previa','informe','documento_snifa','url','version'];
 const filas=a.registrosCorte.map(r=>{
  const f=a.filas.find(x=>x.id===r.id&&x.k===r.k);
  const ventana=r.d>=a.desde?'actual':r.d>=a.iniAnt?'anterior':'historial';
  const ok=r.par&&r.h.slice(0,10)>=inicio;
  return [dia,ventana,r.d<inicioEvento?1:0,r.id,punto[r.id],r.k,r.h,'mg/L',r.marca,r.v,r.conflicto,+r.ok,
   ok?r.m:null,ok?r.lo:null,ok?r.hi:null,ok?r.v-r.m:null,ok?+r.dentro:null,
   f.ref.med,f.ref.n,f.ant.med,f.ant.n,f.act.med,f.act.n,f.act.dias,f.variacion,f.razon,r.informe,r.doc,base.urls[r.doc],version];
 });
 descargarTabla(cab,filas,'Mapocho_Maipo_');
}
// Descarga complementaria con una fila por resultado y sin sumar entre estudios.
function csvAreas(){
 const f=datosSector(),v=D.vigilancia;
 const cab=['corte','fecha','hora','origen','tipo','lugar','muestra','parametro','fraccion','estado','valor','limite_cuantificacion','unidad','referencia','valor_referencia','url'];
 const rows=[];
 for(const r of f.lecturas)rows.push([dia,r.fecha,'07:00','Reporte Mapocho / SISS','Captación','San Enrique','','Manganeso','no especificada','puntual',r.mn,'','mg/L','','',r.url]);
 for(const [m,k,e,x,l] of v.R){
  const [inst,id,,,comuna,lugar,fechaM]=v.M[m], [param,fr,un,uso,norma,,tope]=v.S[k];
  if(fechaM<=dia&&uso==='Agua potable')rows.push([dia,fechaM,'',inst+' / DEIS',uso,comuna+' · '+lugar,id,param,fr,v.E[e],x,l,un,norma,tope,v.url]);
 }
 for(const r of dgaCanales())for(const k of ['mn','cu','so4'])rows.push([dia,diaDe(r),horaDe(r),'DGA '+r.informe,'Canal',r.nombre,'',k,k==='so4'?'no aplica':'total','cuantificado',r[k],'','mg/L','NCh 1333',refRiego[k],r.url]);
 for(const x of f.reg.detalle)for(const k of ['mn','cu','so4'])rows.push([dia,x.fecha,x.hora,'ACHIPIA','Canal',x.lugar,'',k,k==='so4'?'no aplica':'total','cuantificado',x[k],'','mg/L','NCh 1333',refRiego[k],x.fuente]);
 if(f.s){
  const lm=F.las_mercedes;
  for(const k of ['mn','cu'])rows.push([dia,lm.muestra.slice(0,10),lm.muestra.slice(11,16),lm.laboratorio+' / ACHIPIA','Canal','Las Mercedes','',k,'no indicada','cuantificado',lm[k],'',lm.unidad,'NCh 1333',refRiego[k],lm.url]);
  for(const k of ['min','mediana','max'])rows.push([dia,f.s.inicio+' / '+f.s.fin,'','ACHIPIA','Suelo','Campaña','',f.s.parametro,'',k,f.s[k],'',f.s.unidad,'mediana regional',f.s.regional,f.s.url]);
 }
 for(const x of D.mediciones_terceros.filas)if(x[0]<=dia&&dia>=oficial.bocatomas.fecha&&['pozo','mar'].includes(x[3])&&x[4]==='mn')
  rows.push([dia,x[0],x[1],x[9],x[3],x[2],'',x[4],x[5],'cuantificado',+x[6],'',x[7],'','',x[10]]);
 for(const r of D.muestras_dga.filter(r=>r.ambito==='rio'&&r.punto==='MAR'&&r.emision<=dia&&diaDe(r)<=dia))
  for(const k of ['mn','mn_dis','cu'])rows.push([dia,diaDe(r),horaDe(r),'DGA '+r.informe,'Río',r.lugar,'',k.split('_')[0],k.endsWith('_dis')?'disuelto':'total','cuantificado',r[k],'','mg/L','','',r.url]);
 if(dia>=campanas.publicado){
  const c=campanas;
  for(const [p,[sobre,total]] of Object.entries(c.acumulado))
   rows.push([dia,c.desde+' / '+c.hasta,'','ACHIPIA 15','Campañas','Conjunto','C35–C41',p,p==='so4'?'no aplica':'total','sobre referencia',sobre,'','de '+total+' cuantificados','NCh 1333',refRiego[p],c.url+'#page=12']);
  for(const [sitio,mn,cu] of c.sectores)for(const [p,valor] of Object.entries({mn,cu}))
   rows.push([dia,c.reapertura+' / '+c.hasta,'','ACHIPIA 15','Campañas',sitio.replace('¹',' (bocatoma Romero)'),'C38–C41',p,'total','sobre referencia',valor,'','%','NCh 1333',refRiego[p],c.url+'#page=11']);
 }
 const extra=exportarLocales();
 cab.push('observacion');
 for(const r of rows)r.push('');
 for(const src of D.sanitarias)if(dia>=src.publicado)for(const r of src.filas)if(r.fecha<=dia){
  rows.push([dia,r.fecha,r.hora,'Planilla SISS · '+src.prestador,r.matriz,r.lugar,r.muestra,r.parametro,r.fraccion,r.marca,r.valor,r.limite,r.unidad,'','',src.url_xlsx,
   r.hoja+' '+r.celda+' · '+r.origen_unidad+' · Posible solapamiento con DEIS']);
 }
 descargarTabla(cab,hoja===7?extra:rows.concat(extra),hoja===7?'Monitoreo_local_':'Agua_riego_y_suelo_');
}
function descargarTabla(cab,filas,prefijo){
 const csv=[cab,...filas].map(f=>f.map(x=>'"'+fm(x).replaceAll('"','""')+'"').join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 const aDesc=document.createElement('a');aDesc.href=url;aDesc.download=prefijo+dia+'.csv';
 aDesc.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

const tabs=()=>[t('Global','Overview','Global'),t('Abastecimiento','Supply','Abastecimento'),t('Salud y pozos','Health & wells','Saúde e poços'),t('Canales','Canals','Canais'),t('Agricultura','Agriculture','Agricultura'),t('Fauna y mar','Wildlife & sea','Fauna e mar'),t('DGA','DGA','DGA'),t('Locales','Local','Locais'),t('Estaciones','Stations','Estações'),t('Modelo','Model','Modelo'),t('Comunidad','Community','Comunidade')];
const indice=i=>String(i===10?9:i+1).padStart(2,'0');
const pagina=(i,titulo,bajada,cuerpo,fuentes)=>`<section data-pagina="${i}" aria-label="${tabs()[i]}">
 <div class="re-portada">
 <div class="re-tit"><div class="re-ceja">${i?'Mapocho–Maipo':rotulo()} <i></i> ${i?tabs()[i]:'DIINF USACH'}</div>
 <h2 ${!i?'id="at-titulo"':''}>${titulo}</h2>
 ${i?`<span>${fecha(dia)}</span>`:`<time datetime="${dia}">${fecha(dia)}</time>`} <span class="re-zona"> · Santiago</span>
 <div class="re-bajada">${bajada}</div></div>
 <div class="re-nro" aria-hidden="true">${indice(i)}</div></div>
 <div class="re-cuerpo">${cuerpo}</div>
 <div class="re-base">
 <div class="re-fuentes"><b>${t('Fuentes','Sources','Fontes')}</b> ${fuentes.filter(Boolean).join(' &nbsp;·&nbsp; ')}</div>
 <div class="re-firma"><div class="re-blanco">${logo.outerHTML}</div>
 <div><b>Manuel Villalobos Cid · Miguel Cárcamo Vásquez</b>
 <span>${t('Contraparte sanitaria','Health liaison','Contraparte sanitária')} · <a href="mailto:macarena.vera@usach.cl">Macarena Vera Rivero</a> · Ing. Biomédica</span>
 <a href="https://observatorio.informatica.usach.cl/mapocho/" target="_blank" rel="noopener">observatorio.informatica.usach.cl/mapocho</a></div>
 <div class="re-pag">${indice(i)} <span>/ ${indice(tabs().length-1)}</span></div></div></div>
 </section>`;
const pie=data=>`<div class="re-pauta">${data}</div>`;
const filasTabla=(columnas,filas,etiqueta)=>`<table aria-label="${etiqueta}"><thead><tr>${columnas.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
 <tbody>${filas.map(f=>typeof f==='string'?`<tr class="re-grupo"><th colspan="${columnas.length}">${f}</th></tr>`:
 `<tr><th scope="row">${f[0]}</th>${f.slice(1).map((v,i)=>`<td data-label="${escapar(columnas[i+1])}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const linkDoc=r=>link(base.urls[r.doc],momento(r));
const snifa=()=>link(base.ficha,'SMA 536')+(dia>='2026-12-29'?' · '+link(D.documentos_538.url,'SMA 538'):'');
const horaCorte=()=>corto(dia)+' · '+t('hora de Santiago','Santiago time','hora de Santiago');
function estaciones(a){
 const palabras=sustancias(),ref=t('Base','Baseline','Base'),ant=t('Anterior','Previous','Anterior'),act=t('Actual','Current','Atual');
 const cols=[t('Estación','Station','Estação'),ref,ant,act,t('Cambio','Change','Variação'),act+' / '+ref.toLowerCase(),t('Última toma','Last sample','Última coleta')];
 const cel=(x,actual=false)=>x.n?`<b>${n3(x.med,4)}</b> <small>n=${x.n}${actual?' · '+x.dias+'/'+dias+' '+t('días','days','dias'):''}</small>`:'—';
 const filas=[];
 for(const [k,texto] of Object.entries(palabras)){
  filas.push(texto+' · mg/L');
  for(const r of a.filas.filter(x=>x.k===k)){
   filas.push([punto[r.id],cel(r.ref),cel(r.ant),cel(r.act,true),pct(r.variacion),`<b>${veces(r.razon)}</b>`,r.ultimo?linkDoc(r.ultimo):'—']);
  }
 }
 const cuadro=(nom,rango)=>`<div><b>${nom}</b>${rango}</div>`;
 const periodos=cuadro(ref,intervalo(desdeBase,mover(inicioEvento,-1)))+cuadro(ant,intervalo(a.iniAnt,a.finAnt))+cuadro(act,intervalo(a.desde,dia));
 const nota=t('Cada cifra es la mediana de las mediciones del período. El cambio compara actual y anterior. El cociente compara la mediana actual con la base del mismo punto. La base es una referencia local, no un umbral de seguridad.',
 'Values are medians. Change compares current and previous periods. The ratio compares the current median with the baseline at the same site. The baseline does not determine suitability for use.',
 'Os valores são medianas. A variação compara o período atual com o anterior. A razão compara a mediana atual com a base no mesmo local. A referência não determina a aptidão para uso.');
 const criterio=t('n indica muestras. El guion indica que faltan datos. Se excluyen conflictos y resultados sin valor exacto. La última toma puede preceder al período actual. Las fechas enlazan al informe de origen.',
 'n counts samples. Dashes mark missing data. Conflicting and censored results are excluded. Last samples may predate the current period. Dates link to source records.',
 'n indica amostras. O traço indica ausência de dados. Excluem-se conflitos e resultados sem valor exato. A última coleta pode anteceder o período atual. As datas levam aos registros.');
 const detalle=t('Medianas por estación','Station medians','Medianas por estação');
 return pagina(8,detalle,t('Resultados de laboratorio · Agua superficial','Laboratory results · Surface water','Resultados laboratoriais · Água superficial'),
 `<div class="re-periodos">${periodos}</div>${filasTabla(cols,filas,detalle)}
 ${pie(nota)}<p class="re-criterio">${criterio}</p>`,
 [snifa(),t('Informes de laboratorio publicados por el titular','Laboratory reports filed by the operator','Relatórios publicados pelo operador'),'DIINF USACH · v'+version]);
}
function bandasJunta(a){
 const nombre=sustancias(),ks=['mn','cu'];
 const graficos=ks.map(k=>{
  const pares=a.registrosCorte.filter(r=>r.par&&r.id==='RM-LA'&&r.k===k&&r.d>=a.desde);
  if(!pares.length)return '';
  // Horizontal por día, vertical por concentración en mg/L. Misma fecha para ambas series.
  const max=d3.max(pares,r=>Math.max(r.hi,r.v,r.m));
  if(!(max>0))return '';
  const y=v=>76-65*v/max;
  const rotulos=Array.from({length:dias},(_,i)=>mover(a.desde,i)).map((d,i)=>{
   const sub=pares.filter(r=>r.d===d),centro=62+44*i;
   const puntos=sub.map((r,j)=>{
    const x=centro+(j-(sub.length-1)/2)*Math.min(12,32/sub.length);
    return `<g><title>${momento(r)} · ${n3(r.v)} mg/L · P05–P95 ${n3(r.lo)}–${n3(r.hi)}</title>
     <path stroke="var(--barra)" stroke-width="7" opacity=".55" stroke-linecap="round" d="M${x} ${y(r.lo)}V${y(r.hi)}"/>
     <path stroke="var(--ink-r)" stroke-width="2" d="M${x-5} ${y(r.m)}h10"/>
     <circle cx="${x}" cy="${y(r.v)}" r="3.8" fill="var(--acento)" stroke="var(--rep-fondo)" stroke-width=".9"/></g>`;
   }).join('');
   return puntos+`<text x="${centro}" y="91" text-anchor="middle">${d.slice(-2)}</text>`;
  }).join('');
  return `<div><b>${nombre[k]} · mg/L</b><svg role="img" aria-label="${nombre[k]} · Junta Molina" viewBox="0 0 348 96">
   <path d="M41 11H347M41 76H347" stroke="var(--line-r)" fill="none"/>
   <text x="35" y="15" text-anchor="end">${n3(max,2)}</text><text x="35" y="79" text-anchor="end">0</text>${rotulos}</svg></div>`;
 }).join('');
 if(!graficos)return '';
 return `<div class="re-bandas"><div><b>Junta Molina · ${intervalo(a.desde,dia)}</b>
 <span><i></i>${t('Medido','Measured','Medido')} &nbsp; <i></i>${t('Modelo','Model','Modelo')} &nbsp; <i></i>P05–P95</span></div>
 <div class="re-dos">${graficos}</div></div>`;
}

function contraste(a){
 const palabras=sustancias();
 const cols=[t('Estación','Station','Estação'),t('Muestra','Sample','Amostra'),t('Medido','Measured','Medido'),t('Modelo','Model','Modelo'),'P05–P95',t('Diferencia','Difference','Diferença'),t('En banda','In band','Na faixa')];
 const filas=[];
 for(const [k,texto] of Object.entries(palabras)){
  const grupo=a.filas.filter(x=>x.k===k);
  filas.push(texto+' · mg/L'+(!grupo.some(r=>r.pares)?' · '+t('Sin pares en el período','No pairs in this period','Sem pares no período'):''));
  for(const r of grupo){
   const x=r.u;
   filas.push(x?[punto[r.id],linkDoc(x),`<b>${n3(x.v)}</b>`,n3(x.m),n3(x.lo)+' – '+n3(x.hi),n3(x.v-x.m),r.dentro+' / '+r.pares]:
    [punto[r.id],'—','—','—','—','—','—']);
  }
 }
 const nom=t('Laboratorio y modelo','Lab and model','Laboratório e modelo');
 const notas=t('Cada fila muestra el último par disponible. La diferencia es el valor medido menos la estimación central, en mg/L. «En banda» cuenta cuántas mediciones del período caen entre los percentiles 5 y 95 del modelo, sobre el total de pares.',
 'Rows show the last paired result. Difference is measured minus central estimate in mg/L. In band counts all measurements between the model’s 5th and 95th percentiles over the total number of pairs.',
 'Cada linha mostra o último par. Diferença é o valor medido menos a estimativa central em mg/L. Na faixa conta as medições entre os percentis 5 e 95 do modelo sobre o total de pares do período.');
 const metodo=t('Se interpolan las estimaciones horarias al minuto de cada toma en la misma estación. El modelo se ajustó con parte de estas mediciones. La comparación es retrospectiva y no constituye una validación independiente.',
 'Hourly estimates are interpolated to the sampling minute at the same site. Some samples contributed to the model fit. This retrospective comparison is not an independent validation.',
 'As estimativas horárias são interpoladas para o minuto da coleta no mesmo local. Parte das amostras foi usada no ajuste. A comparação retrospectiva não constitui validação independente.');
 const cifras=`<div class="re-indices"><div><b>${a.pares}</b> ${t('pares disponibles','available pairs','pares disponíveis')}</div>
 <div><b>${a.dentro}</b> ${t('dentro de la banda','within the band','dentro da faixa')}</div>
 <div><b>${a.pares-a.dentro}</b> ${t('fuera de la banda','outside the band','fora da faixa')}</div></div>`;
 return pagina(9,nom,t('Mismo punto, parámetro y hora','Same location, parameter and time','Mesmo local, parâmetro e hora')+' · '+intervalo(a.desde,dia),
 cifras+filasTabla(cols,filas,nom)+bandasJunta(a)+pie(notas)+`<p class="re-criterio">${metodo}</p>`,
 [snifa(),t('Simulación horaria DIINF USACH','DIINF USACH hourly model','Simulação horária DIINF USACH')+' · v'+version]);
}
// Imprimir solo la minuta. Evita cargar e imprimir los mapas y las fotos del resto del panel.
function imprimir(completo=false){
 const frame=document.createElement('iframe');
 frame.title=rotulo();frame.style.cssText='position:fixed;left:-200vw;top:0;width:810px;height:1120px;border:0';
 dlg.append(frame);
 try{
  const w=frame.contentWindow,doc=w.document;
  doc.documentElement.lang=idioma.value;
  doc.title='Mapocho–Maipo · '+dia;
  const style=doc.createElement('style');
  const reglas=Array.from(document.querySelectorAll('head style'),s=>s.textContent);
  style.textContent=reglas.find(s=>s.includes('--rep-fondo'))+'\n'+reglas.find(s=>s.includes('@font-face'))?.match(/@font-face\{[^}]+\}/)?.[0];
  if(!style.textContent.includes('--rep-fondo'))throw Error();
  style.textContent+=' @page{size:A4;margin:10mm}';
  doc.head.append(style);
  const envoltorio=doc.createElement('div');
  envoltorio.id='reporte-dia';envoltorio.setAttribute('open','');
  const vistas=completo?dlg.querySelectorAll('#reporte-contenido>.rg'):[q('.re-activa')];
  for(const vista of vistas){
   if(completo&&vista.classList.contains('rs')&&!vista.querySelector('table,.rs-claves,.rs-mar,.rs-ramales,.rs-mapa,.rs-p'))continue;
   const copia=vista.cloneNode(true);copia.classList.add('re-activa');envoltorio.append(copia);
  }
  doc.body.append(envoltorio);
  w.addEventListener('afterprint',()=>setTimeout(()=>frame.remove(),500),{once:true});
  doc.fonts.load('500 15px "DM Sans"').then(()=>doc.fonts.ready).then(()=>{w.focus();w.print()}).catch(()=>{frame.remove();falloImpresion()});
 }catch{frame.remove();falloImpresion()}
}
function falloImpresion(){
 q('#reporte-aviso').textContent=t('Error de impresión. Abre de nuevo el reporte.','Printing failed. Reopen the report.','Erro de impressão. Reabra o relatório.');
}
function estructura(){
 dlg.lang=idioma.value;dlg.setAttribute('aria-label',rotulo()+' · Mapocho–Maipo');
 const copiarTxt=t('Copiar sección','Copy section','Copiar seção'),pdfTxt=t('PDF de esta vista','Print this view','PDF desta seção');
 dlg.innerHTML=`<article>
 <div class="re-herramientas">
 <div class="re-fechas">
 <button id="reporte-prev" aria-label="${t('Día anterior','Previous day','Dia anterior')}">${ic.prev}</button>
 <input id="reporte-fecha" type="date" aria-label="${t('Fecha del reporte','Report date','Data do relatório')}" required min="${inicio}" max="${ultima}" value="${dia}">
 <button id="reporte-next" aria-label="${t('Día siguiente','Next day','Dia seguinte')}">${ic.next}</button>
 <button id="reporte-ultimo">${t('Último','Latest','Último')}</button></div>
 <div class="re-acciones">
 <button id="reporte-copiar" aria-label="${copiarTxt}" title="${copiarTxt}">${ic.copiar}<span>${copiarTxt}</span></button>
 <button id="reporte-imprimir" aria-label="${pdfTxt}" title="${pdfTxt}">${ic.imprimir}<span>${pdfTxt}</span></button>
 <button id="reporte-completo">${ic.imprimir}<span>${t('PDF completo','Full PDF','PDF completo')}</span></button></div>
 <button type="button" id="reporte-cerrar" aria-label="${t('Cerrar','Close','Fechar')}" autofocus>${ic.cerrar}</button>
 <div class="re-tabs"><select id="reporte-menu" aria-label="${t('Sección del reporte','Report section','Seção do relatório')}">${tabs().map((txt,i)=>`<option value="${i}">${indice(i)} · ${txt}</option>`).join('')}</select>${tabs().map((txt,i)=>`<button data-hoja="${i}"><b>${indice(i)}</b> ${txt}</button>`).join('')}
 <button id="reporte-csv" title="${t('Descargar muestras y estimaciones','Download data and estimates','Baixar dados e estimativas')}">CSV ↓</button></div>
 <div id="reporte-aviso" role="status"></div></div>
 <div id="reporte-error" hidden role="alert"></div>
 <div id="reporte-contenido" aria-live="polite" aria-atomic="true"></div>
 <footer><button class="at-crono">${ic.cron}${t('Ver cronología','View timeline','Ver cronologia')}</button>
 <span>DIINF USACH &nbsp; / &nbsp; v${escapar(version)}</span></footer></article>`;
 const campo=q('#reporte-fecha');
 function elegir(nuevo){
  if(nuevo<inicio||nuevo>ultima||!nuevo)return;
  dia=nuevo;campo.value=dia;render();
 }
 const actualizar=()=>{
  const ok=campo.validity.valid&&campo.value>=inicio&&campo.value<=ultima;
  if(ok){if(dia!==campo.value||!q('#reporte-error').hidden)elegir(campo.value);return}
  q('#reporte-error').hidden=false;
  q('#reporte-error').textContent=t('Elige una fecha entre','Choose a date between','Escolha uma data entre')+' '+fecha(inicio)+' '+t('y','and','e')+' '+fecha(ultima)+'.';
  q('#reporte-contenido').hidden=true;q('footer').hidden=true;q('.re-acciones').hidden=true;q('.re-tabs').hidden=true;
  q('#reporte-ultimo').disabled=false;q('#reporte-aviso').replaceChildren();
 };
 campo.addEventListener('input',actualizar);campo.addEventListener('change',actualizar);
 q('#reporte-prev').onclick=()=>elegir(mover(dia,-1));
 q('#reporte-next').onclick=()=>elegir(mover(dia,1));
 q('#reporte-ultimo').onclick=()=>elegir(ultima);
 q('#reporte-cerrar').onclick=()=>dlg.close();
 q('.at-crono').onclick=()=>{dlg.close();window.panelNavigate('datos-crono',true,true)};
 q('#reporte-imprimir').onclick=()=>imprimir(false);
 q('#reporte-completo').onclick=()=>imprimir(true);
 q('#reporte-menu').onchange=e=>verHoja(+e.target.value);

 for(const b of dlg.querySelectorAll('[data-hoja]'))b.onclick=()=>verHoja(+b.dataset.hoja);
 q('#reporte-copiar').onclick=copiar;
 render();
}
async function copiar(){
 const fechaCopiada=dia;
 const texto=['Mapocho–Maipo · DIINF USACH',q('.re-activa').innerText].join('\n');
 const destino=q('#reporte-aviso');
 try{
  await navigator.clipboard.writeText(texto);
  if(fechaCopiada===dia)destino.textContent=t('Sección copiada.','Section copied.','Seção copiada.');
 }catch{
  if(dia!==fechaCopiada)return;
  const area=document.createElement('textarea');
  area.readOnly=true;area.value=texto;
  area.setAttribute('aria-label',t('Resumen para copiar','Summary to copy','Resumo para copiar'));
  destino.replaceChildren(t('Copia el texto seleccionado.','Copy the selected text.','Copie o texto selecionado.'),area);area.focus();area.select();
 }
}
// El mapa conserva el cálculo inicial de Mn, independiente de los filtros del lector.
// La fecha del informe puede ser posterior al último paso de la serie.
const perfil=window.perfilMnCuenca;
const formMn=x=>num(x,x<1?3:2,x<1?3:2);
const valorMn=r=>r.promedio_espacial_mg_L;
// El corte de laboratorio es retrospectivo. Partes, publicaciones y simulaciones llevan sus propias fechas.
const F=/*RESPUESTAS_CUENCA*/null;
const urlPanel='https://observatorio.informatica.usach.cl/mapocho/';
const refRiego=Object.fromEntries(D.umbrales.filter(r=>r.estado==='verificado'&&r.referencia==='NCh 1333 riego').map(r=>[r.param,r.limite]));
const horaTexto=toma=>corto(toma.slice(0,10))+' · '+toma.slice(11,16);
const num3=x=>num(x,3,3);
const subt=(nombre,fecha='')=>`<div class="rg-titulo"><h3>${nombre}</h3><span>${fecha}</span></div>`;
const notaSector=texto=>`<p class="rs-nota">${texto}</p>`;
const textoSector=contenido=>`<p class="rs-p">${contenido}</p>`;
const faltan=()=>notaSector(t('Sin resultados para este corte en la base consultada.','No results for this date in the dataset.','Sem resultados para esta data na base consultada.'));
const datosClave=filas=>`<div class="rs-claves">${filas.map(([k,v])=>`<div><strong>${k}</strong><span>${v}</span></div>`).join('')}</div>`;
const rotuloAccion=()=>t('Recomendaciones de seguimiento','Recommended follow-up','Recomendações de acompanhamento');
const recSector=(acciones)=>`<div class="rg-rec"><h3>${rotuloAccion()}</h3><ol>${acciones.map(a=>'<li>'+a+'</li>').join('')}</ol></div>`;
const filaIndicador=(nombre,valor)=>`<div><b>${nombre}</b><span>${valor}</span></div>`;
const linkPanel=()=>link(urlPanel,'DIINF USACH');
function sector(i,titulo,bajada,contenido,recs,fuentes){
 return `<section class="rg rs" data-pagina="${i}" aria-label="${tabs()[i]}">
 <div class="rg-top"><div class="re-blanco">${logo.outerHTML}</div>
 <div><span>Mapocho–Maipo &nbsp; / &nbsp; ${indice(i)}</span><b>${fecha(dia)}</b></div></div>
 <div class="rg-tit"><h2>${titulo}</h2><p>${bajada}</p></div>
 ${contenido}${recSector(recs)}
 <div class="rg-pie"><div><strong>${t('Fuentes','Sources','Fontes')}</strong> ${[...new Set(fuentes.filter(Boolean))].join(' &nbsp;·&nbsp; ')}</div>
 <p>${linkPanel()} &nbsp; / &nbsp; ${t('Seguimiento de la cuenca','Basin monitoring','Monitoramento da bacia')} &nbsp;·&nbsp; v${version}</p></div></section>`;
}
function datosSector(){
 const parte=partes.find(x=>x.fecha===dia),b=oficial.bocatomas;
 const gob=parte&&link(parte.fuentes[0].url,'Reporte Mapocho · '+corto(dia));
 const tomas=parte?.bocatomas_riego||(dia===b.fecha?{abiertas:b.total-b.cerradas,total:b.total}:dia===b.abiertas.fecha?{abiertas:b.abiertas.n,total:b.total}:null);
 const pot=potableDia(dia),reg=riegoDia(dia),s=F.suelo.publicacion<=dia?F.suelo:null;
 const h=D.desembocadura.findLast(x=>diaDe(x)<=dia),M=window.__MAR;
 const bal=M?.especies.mn.balance;
 const indiceMar=bal?Math.min(bal.entrada_t.p50.length-1,Math.floor((Date.parse(dia+'T23:00Z')-Date.parse(M.t0_local+'Z'))/36e5)):-1;
 const fechaMar=indiceMar<0?null:new Date(Date.parse(M.t0_local+'Z')+indiceMar*36e5).toISOString().slice(0,16);
 const marina=indiceMar<0?null:{i:indiceMar,fecha:fechaMar,valor:bal.disuelto_t.p50[indiceMar],inf:bal.disuelto_t.p05[indiceMar],sup:bal.disuelto_t.p95[indiceMar]};
 const lecturas=captacion.filter(x=>x.fecha<=dia&&x.hora==='07:00'&&Number.isFinite(x.MnP)).map(x=>({fecha:x.fecha,mn:x.MnP,url:x.url}));
 for(const r of partes.filter(r=>r.fecha<=dia&&r.hora==='07:00'))lecturas.push({fecha:r.fecha,mn:r.mn_mg_L,url:r.fuentes[0].url});
 lecturas.sort((a,b)=>a.fecha.localeCompare(b.fecha));
 const numAbiertas=tomas?tomas.abiertas+'/'+tomas.total:'—';
 const suma=k=>d3.sum(reg.canales,x=>x[k]);
 return {parte,gob,tomas,numAbiertas,pot,reg,s,h,marina,lecturas,suma};
}
function lecturaRapida({parte,gob,pot,reg,s,marina,numAbiertas,tomas,suma}){
 const ap=parte?.agua_potable;
 const sobre=d3.sum(pot.filas,f=>f.sobre);
 const campos=[
 [t('Agua de la llave','Tap water','Água da torneira'),ap?ap.comunas_con_suministro_normal+'/'+ap.comunas_total+t(' comunas del parte con servicio normal.',' municipalities with regular service.',' municípios com serviço normal.')+' '+ap.maipo_pct+' % Maipo · '+ap.pozos_pct+t(' % pozos.','% wells.',' % poços.'):t('Revisar el parte del prestador y la fuente de abastecimiento.','Check supplier updates and water sources.','Consultar boletim da operadora e origem da água.')],
 [t('Salud · Seremi','Health · Seremi','Saúde · Seremi'),pot.n?pot.n+t(' muestras de agua potable en ',' drinking water samples at ',' amostras de água potável em ')+pot.puntos+t(' puntos. ',' sites. ',' pontos. ')+sobre+t(' resultados sobre referencia.',' results above reference.',' resultados acima da referência.'):t('Faltan resultados de agua tratada para este período.','Treated water results are unavailable for this period.','Faltam resultados de água tratada neste período.')],
 [t('Canales de riego','Irrigation','Canais de irrigação'),(tomas?numAbiertas+t(' bocatomas abiertas. ',' intakes open. ',' captações abertas. '):'')+(dia>=campanas.publicado?campanas.acumulado.mn.join('/')+t(' resultados sobre la referencia de manganeso',' results above the manganese reference',' resultados acima da referência de manganês')+' ('+intervalo(campanas.desde,campanas.hasta)+').':reg.canales.length?suma('mn')+'/'+suma('n')+t(' muestras sobre la referencia de manganeso',' samples above the manganese reference',' amostras acima da referência de manganês')+' ('+intervalo(reg.desde,reg.hasta)+').':t('Verificar fechas de apertura y de muestreo.','Verify intake opening and sampling dates.','Verificar datas de abertura e coleta.'))],
 [t('Agricultura','Agriculture','Agricultura'),s?t('Cobre en suelo','Copper in soil','Cobre no solo')+' · '+num(s.min)+'–'+num(s.max)+' mg/kg ('+intervalo(s.inicio,s.fin)+').':t('Verificar riego efectivo, suelo y cosecha por predio.','Verify irrigation, soil and crops on each farm.','Verificar irrigação, solo e colheita em cada propriedade.')],
 [t('Costa y fauna','Coast and wildlife','Costa e fauna'),marina?t('Manganeso disuelto adicional en el mar','Additional dissolved manganese in the sea','Manganês dissolvido adicional no mar')+' · '+num(marina.valor,1,1)+t(' t simuladas al ',' t modelled on ',' t simuladas em ')+corto(marina.fecha.slice(0,10))+'.':t('Revisar el monitoreo del estuario.','Review estuary monitoring.','Revisar monitoramento do estuário.')]
 ];
 return subt(t('Usos del agua y territorio','Water uses and communities','Usos da água e território'),t('Detalle por área','By sector','Detalhes por área'))+
 '<div class="rs-indicadores">'+campos.map(([k,v],j)=>filaIndicador('<em>'+indice(j+1)+'</em> '+k,v)).join('')+'</div>';
}


function potableDia(dia){
 const V=D.vigilancia;
 // Corte retrospectivo por fecha de toma. Cobertura de todos los análisis de agua potable.
 const muestras=new Set(),puntos=new Set(),grupos=new Map();
 let desde=null,hasta=null,resultados=0;
 const nombres=new Map([
  ['Manganeso',t('Manganeso · fracción sin indicar','Manganese · fraction unspecified','Manganês · fração não indicada')],
  ['Manganeso disuelto',t('Manganeso disuelto','Dissolved manganese','Manganês dissolvido')],
  ['Sulfato',t('Sulfato','Sulfate','Sulfato')],
  ['Nitrato',t('Nitrato','Nitrate','Nitrato')],
  ['Fluoruro',t('Fluoruro','Fluoride','Fluoreto')]
 ]);
 for(const [m,s,e,valor,limite] of V.R){
  const [institucion,id,punto,,,lugar,fecha]=V.M[m];
  const [parametro,fraccion,unidad,uso,norma,,ref]=V.S[s];
  if(institucion!=='SEREMI'||uso!=='Agua potable'||!fecha||fecha>dia)continue;
  muestras.add(id);puntos.add(punto);resultados++;
  if(!desde||fecha<desde)desde=fecha;
  if(!hasta||fecha>hasta)hasta=fecha;
  // No combinar la serie disuelta con la de manganeso sin fracción especificada.
  if(!nombres.has(parametro)||unidad!=='mg/L'||norma!=='DS 735'||!Number.isFinite(ref))continue;
  if(parametro==='Manganeso'?!['disuelta','no especificada'].includes(fraccion):fraccion!=='no aplica')continue;
  const clave=parametro==='Manganeso'&&fraccion==='disuelta'?'Manganeso disuelto':parametro;
  const estado=V.E[e];
  const exacto=estado==='cuantificado'&&Number.isFinite(valor);
  const excede=exacto?valor>ref:estado==='sobre el límite'&&Number.isFinite(limite)&&limite>=ref;
  if(!grupos.has(clave))grupos.set(clave,{nombre:nombres.get(clave),n:0,sobre:0,maximo:null,ref,lugar:null,fecha:null});
  const fila=grupos.get(clave);
  fila.n++;
  if(excede)fila.sobre++;
  if(exacto&&(fila.maximo===null||valor>fila.maximo||(valor===fila.maximo&&fecha>fila.fecha))){
   fila.maximo=valor;fila.lugar=lugar;fila.fecha=fecha;
  }
 }
 const filas=[...nombres.keys()].map(k=>grupos.get(k)).filter(Boolean);
 return {n:muestras.size,puntos:puntos.size,resultados,desde,hasta,url:V.url,publicado:V.publicado,filas};
}

function riegoDia(dia){
 const params=['mn','cu','so4'];
 const limite=Object.fromEntries(D.umbrales.filter(x=>x.referencia==='NCh 1333 riego'&&x.estado==='verificado').map(x=>[x.param,x.limite]));
 const tomas=new Map(),porCanal=new Map();
 let desde=null,hasta=null,url=null,ultimo='';
 // Cada minuta 12–14 identifica su publicación en la nota. Exigir los tres
 // analitos de la misma toma excluye las citas sueltas y los duplicados disueltos.
 for(const [fecha,hora,lugar,matriz,p,fraccion,valor,unidad,, ,fuente,,nota] of D.mediciones_terceros.filas){
  if(matriz!=='canal'||fecha>dia||!hora||!params.includes(p)||unidad!=='mg/L'||
    (p!=='so4'&&fraccion!=='total')||!valor||!Number.isFinite(+valor)||
    !fuente?.startsWith('https://www.achipia.gob.cl/'))continue;
  const pub=nota?.match(/ACHIPIA N°(?:12|13|14) del (\d\d)-(\d\d)-(\d{4})/);
  if(!pub||pub[3]+'-'+pub[2]+'-'+pub[1]>dia)continue;
  const id=lugar+'|'+fecha+'T'+hora;
  if(!tomas.has(id))tomas.set(id,{fecha,hora,lugar,fuente});
  tomas.get(id)[p]=+valor;
 }
 for(const x of tomas.values()){
  if(!params.every(k=>Number.isFinite(x[k])))continue;
  const nombre=x.lugar.replace(/^Canal /,'').replace(/(?:, bocatoma)? \([A-Z0-9]+\)$/,'');
  if(!porCanal.has(nombre))porCanal.set(nombre,{nombre,n:0,mn:0,cu:0,so4:0,maxMn:x.mn,maxCu:x.cu,maxSo4:x.so4});
  const row=porCanal.get(nombre);
  row.n++;
  for(const k of params)if(x[k]>limite[k])row[k]++;
  row.maxMn=Math.max(row.maxMn,x.mn);
  row.maxCu=Math.max(row.maxCu,x.cu);
  row.maxSo4=Math.max(row.maxSo4,x.so4);
  if(!desde||x.fecha<desde)desde=x.fecha;
  if(!hasta||x.fecha>hasta)hasta=x.fecha;
  const sello=x.fecha+'T'+x.hora;
  if(sello>ultimo){ultimo=sello;url=x.fuente}
 }
 // Mismo extremo de ruta, retardo y velocidad que en el mapa. Pasar el
 // parámetro explícito evita heredar la selección química del usuario.
 const paso=D.pluma.findLast(r=>r.t.slice(0,10)<=dia);
 const modelo={n:0,mn:0,cu:0,so4:0,t:paso?.t};
 if(paso&&window.aguaEnMapa?.valorCanal){
  const porCodigo=new Map(D.canales.map(c=>[c.codigo,c]));
  for(const v of D.viajes_22){
   const c=porCodigo.get(v.codigo);
   if(!c)continue;
   const valores=params.map(p=>window.aguaEnMapa.valorCanal(c,paso.h,v.km_desde_toma,v.velocidad_m_s,p));
   if(!valores.every(Number.isFinite))continue;
   modelo.n++;
   params.forEach((k,i)=>{if(valores[i]>limite[k])modelo[k]++});
  }
 }
 return {detalle:[...tomas.values()].filter(x=>params.every(k=>Number.isFinite(x[k]))),canales:[...porCanal.values()],desde,hasta,url,modelo:modelo.n?modelo:null};
}

function mapaMar(i){
 // Mismo campo mediano, corte horario y escala logarítmica que en litoral.js.
 const m=window.__MAR, costa=window.__COSTA?.puntos, escala=window.ESCALA, campo=m?.especies?.mn?.mapas?.findLast(a=>a.t_h<=i);
 if(!campo?.c?.length||!costa?.length||!escala||!m.malla)return '';
 const h=new Date(Date.parse(m.t0_local.slice(0,16)+'Z')+campo.t_h*36e5).toISOString();
 const fechaMapa=corto(h.slice(0,10))+' · '+h.slice(11,16);
 const nombre=t('Mn disuelto adicional','Additional dissolved Mn','Mn dissolvido adicional');
 const med=t('Mediana','Median','Mediana');
 const dom=escala.dominio('mar_mn'),color=v=>escala.color('mar_mn',v),nv=m.niveles_por_decada||20;
 const {lat0,lon0,celda,nlon}=m.malla;
 // Proyección equidistante cilíndrica. Escala en el paralelo central del recorte.
 const sy=121,sx=sy*Math.cos(33.18*Math.PI/180),x=lon=>151+(lon+71.628)*sx,y=lat=>21+(-32.42-lat)*sy;
 const f=a=>a.toFixed(2), xy=([lon,lat])=>f(x(lon))+','+f(y(lat));
 const tinta='#123e50', gris='#446570', azul='#09647a';
 const txt=(a,b,s,n=10,w=580,c=tinta,anchor='start')=>`<text x="${f(a)}" y="${f(b)}" text-anchor="${anchor}" style="font-size:${n}px;font-weight:${w};fill:${c}">${s}</text>`;
 const mapaColor=new Map(),c=campo.c,dx=celda*sx,dy=celda*sy;
 let k=0;
 for(let j=0;j<c.length;j+=3){
  k=m.celdas_delta?k+c[j]:c[j];
  const nivel=c[j+1];
  if(nivel<Math.log10(dom.min)*nv)continue;
  const a=x(lon0+(k%nlon)*celda),b=y(lat0+Math.floor(k/nlon)*celda);
  mapaColor.set(nivel,(mapaColor.get(nivel)||'')+`M${f(a-dx/2)} ${f(b-dy/2)}h${f(dx)}v${f(dy)}h-${f(dx)}Z`);
 }
 const manchas=[...mapaColor].map(([nivel,path])=>`<path d="${path}" fill="${color(10**(nivel/nv))}" stroke="${color(10**(nivel/nv))}" stroke-width=".12"/>`).join('');
 const tierra=costa.filter(([lon,lat])=>lon>-70||lat>=-34.12&&lat<=-32.25).map(xy).join('L');
 const rio=(window.__DATOS?.mapa_rio||[]).filter(p=>p.lon< -70.39).map(p=>xy([p.lon,p.lat])).join('L');
 const ciudad=(lon,lat,s)=>`<circle cx="${f(x(lon))}" cy="${f(y(lat))}" r="2.7" fill="${gris}" stroke="white" stroke-width="1.2"/>`+txt(x(lon)+6,y(lat)+3.5,s,10.4,630);
 const km50=50*sy/111.195;
 const grilla=[-32.5,-33,-33.5].map(lat=>`<path d="M0 ${f(y(lat))}H268" stroke="#6f989f" stroke-dasharray="2 3" stroke-width=".6" opacity=".55"/>`+txt(8,y(lat)+10,num(-lat,1)+'° S',8.5,500,gris)).join('');
 const grad='re-mn-mar-'+campo.t_h,paradas=Array.from({length:16},(_,j)=>`<stop offset="${j/15}" stop-color="${color(dom.min*(dom.max/dom.min)**(j/15))}"/>`).join('');
 const ley=dom.marcas.map((v,j)=>{
  const a=12+244*escala.fraccion('mar_mn',v);
  return `<path stroke="${gris}" d="M${f(a)} 236v3"/>`+txt(a,249,num(v,4),10,600,tinta,j===0?'start':j===dom.marcas.length-1?'end':'middle');
 }).join('');
 const rotulo=t('Simulación marina','Ocean simulation','Simulação marinha')+' · OpenDrift · '+fechaMapa+' · '+nombre+' (mg/L)';
 return `<svg xmlns="http://www.w3.org/2000/svg" class="re-mapa-mar" viewBox="0 0 268 270" width="268" height="270" style="display:block;width:100%;height:auto;background:#fff;font-family:'DM Sans',Arial,sans-serif" role="img" aria-label="${rotulo}">
 <title>${rotulo}</title><defs><linearGradient id="${grad}">${paradas}</linearGradient></defs>
 <rect width="268" height="270" fill="#fff"/>
 <rect width="268" height="21" fill="#12475a"/>
 ${txt(10,14.5,'OpenDrift',10.7,730,'#fff')}${txt(258,14.5,fechaMapa,10.5,640,'#fff','end')}
 <svg y="21" width="268" height="185" viewBox="0 21 268 185" style="overflow:hidden">
 <rect y="21" width="268" height="185" fill="#e2f3fa"/>
 <path d="M${tierra}Z" fill="#f8f3e5"/>
 ${grilla}
 ${manchas}
 <path d="M${tierra}Z" fill="#f8f3e5" stroke="#64908d" stroke-width=".9" stroke-linejoin="round"/>
 ${rio?'<path d="M'+rio+'" fill="none" stroke="#5e9fad" stroke-width="1.35" stroke-linejoin="round"/>':''}
 ${txt(47,73,t('Pacífico','Pacific','Pacífico'),11,550,'#477987','middle')}
 ${!manchas?txt(47,87,'&lt; '+num(dom.min,4)+' mg/L',9,630,azul,'middle'):''}
 ${ciudad(-71.62,-33.05,'Valparaíso')}${ciudad(-71.66802,-33.36917,'Algarrobo')}
 ${ciudad(-71.61326,-33.58088,'San Antonio')}
 <circle cx="151" cy="${f(y(-33.613))}" r="3.6" fill="#083e56" stroke="white" stroke-width="1.35"/>
 <path d="M148,167 l-10,9 h-5" fill="none" stroke="${azul}" stroke-width=".9"/>
 ${txt(130,180,'Llolleo',10.8,740,azul,'end')}
 ${rio?txt(206,197,t('Río Maipo','Maipo River','Rio Maipo'),9.5,650,azul,'middle'):''}
 ${txt(246,40,'N',10,750,tinta,'middle')}<path d="M246 43l-4 14 4-3 4 3Z" fill="${tinta}"/>
 ${txt(12+km50/2,188,'50 km',9.2,650,tinta,'middle')}
 <path d="M12 191v4h${f(km50)}v-4" fill="none" stroke="${tinta}" stroke-width="1.5"/>
 </svg>
 ${txt(11,221,nombre+' · mg/L',10.2,700)}${txt(257,221,med,9.6,560,gris,'end')}
 <rect x="12" y="228" width="244" height="8" fill="url(#${grad})"/>${ley}
 ${txt(134,264,'© OpenStreetMap · ODbL   /   F. Crameri · CC BY 4.0',8.4,510,gris,'middle')}
 </svg>`;
}

function mapaTomas(){
 // Proyección local equirrectangular a 33,43° S. La barra mide kilómetros en ese paralelo.
 const escala=9.1,lat0=-33.43,lon0=-70.647,k=6371.0088*Math.PI/180*escala;
 const xy=(lon,lat)=>[330+(lon-lon0)*k*Math.cos(lat0*Math.PI/180),96+(lat0-lat)*k];
 const pos=p=>xy(p.lon,p.lat);
 const tinta='#15394b',agua='#00827e',papel='#f3f6f5',foco='#e5642e';
 const obs=D.observaciones_territoriales,tomas=D.canales.filter(c=>c.rio==='Mapocho'&&c.tipo==='Directo'&&Number.isFinite(c.lon)&&Number.isFinite(c.lat));
 const san=obs.find(p=>p.lugar==='Captación San Enrique'&&Number.isFinite(p.lat)),mer=tomas.find(c=>c.nombre==='Las Mercedes');
 const linea=trazo=>{
  let d='',ultimo=null;
  for(let i=1;i<trazo.length;i++){
   const [x,y]=trazo[i],[a,b]=trazo[i-1];
   if(Math.max(a,x)<-2||Math.min(a,x)>662||Math.max(b,y)<-2||Math.min(b,y)>194)continue;
   if(ultimo!==i-1)d+='M'+a.toFixed(1)+' '+b.toFixed(1);
   d+='L'+x.toFixed(1)+' '+y.toFixed(1);ultimo=i;
  }
  return d;
 };
 const red=lista=>lista.flatMap(c=>c.trazos.filter(tr=>tr.some(([lon,lat])=>lon>-71.05&&lon<-70.24&&lat>-33.54&&lat<-33.32))
  .map(tr=>linea(tr.map(([lon,lat])=>xy(lon,lat))))).join('');
 const rio=linea(D.mapa_rio.map(pos));
 const texto=(x,y,str,tam=11,peso=600,ancla='start',color=tinta,halo=0)=>
  `<text x="${x}" y="${y}" text-anchor="${ancla}" font-size="${tam}" font-weight="${peso}" style="fill:${color};stroke:${halo?papel:'none'};stroke-width:${halo};paint-order:stroke;stroke-linejoin:round">${escapar(str)}</text>`;
 const punto=(p,r=2.7,color=tinta)=>{
  const [x,y]=pos(p);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="1.4"><title>${escapar(p.nombre||p.lugar)}</title></circle>`;
 };
 const resalte=(p,txt,dir,dy)=>{
  const [x,y]=pos(p);
  return `<path d="M${x} ${y}l${dir*15} ${dy}h${dir*16}" stroke="#b5512b" stroke-width="1.3" fill="none"/>`+
    punto(p,5.3,foco)+texto(x+dir*36,y+dy+4,txt,13,775,dir===1?'start':'end',tinta,4);
 };
 // Rótulos de referencia, sin trazar límites administrativos.
 const comuna=(nombre,dx,dy)=>{
  const p=obs.find(q=>q.lugar===nombre&&Number.isFinite(q.lat));
  if(!p)return '';
  const [x,y]=pos(p);
  return texto(x+dx,y+dy,nombre,11.4,580,'middle','#465e6b',4);
 };
 const mapa=t('Río Mapocho','Mapocho River','Rio Mapocho');
 const acc=t('Río Mapocho en Santiago. La captación San Enrique está aguas arriba de la bocatoma Las Mercedes.','Mapocho River in Santiago. The San Enrique intake is upstream of Las Mercedes.','Rio Mapocho em Santiago. A captação San Enrique fica a montante de Las Mercedes.');
 let malla='';
 for(const lon of [-70.9,-70.8,-70.7,-70.6,-70.5,-70.4])malla+='M'+xy(lon,lat0)[0]+' 0V192';
 for(const lat of [-33.35,-33.4,-33.45,-33.5])malla+='M0 '+xy(lon0,lat)[1]+'H660';
 const referencia=tomas.find(c=>c.nombre==='Las Casas de Pudahuel');
 const [rx,ry]=pos(referencia),barra=10*escala;
 return `<svg class="re-tomas" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 220" role="img" aria-label="${escapar(acc)}" style="display:block;width:100%;height:auto;overflow:hidden;font-family:'DM Sans',Arial,sans-serif;background:${papel};color:${tinta}">
 <title>${escapar(acc)}</title>
 <svg x="0" y="0" width="660" height="192" style="overflow:hidden">
 <rect width="660" height="192" fill="${papel}"/>
 <path d="${malla}" stroke="#dce5e5" fill="none" stroke-width=".8"/>
 <g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path stroke="#c9d9d9" stroke-width=".95" d="${red(D.red_adicional||[])}"/>
 <path stroke="#77babc" stroke-width="1.4" d="${red(D.canales)}"/>
 <path stroke="white" stroke-width="6.2" d="${rio}"/><path stroke="${agua}" stroke-width="3.9" d="${rio}"/>
 </g>
 ${tomas.filter(c=>c!==mer&&c.nombre!=='El Bollo'&&pos(c)[1]<189).map(c=>punto(c,3.3)).join('')}
 ${resalte(san,'San Enrique',1,31)}${resalte(mer,'Las Mercedes',-1,11)}
 ${comuna('Santiago',-10,18)}${comuna('Providencia',28,0)}${comuna('Las Condes',27,4)}
 ${texto(275,58,mapa,12,730,'middle',agua,4)}
 <path fill="none" d="M${rx-3} ${ry-3}l-17 -19h-18" stroke="#637d88" stroke-width="1"/>
 ${texto(rx-43,ry-18,referencia.nombre,11.4,610,'end',tinta,4)}
 ${texto(17,23,'SANTIAGO  ·  CHILE',11.3,740)}
 <g transform="translate(635,25)">${texto(0,-7,'N',10,800,'middle')}<path d="M0 0L-6 18L0 14L6 18Z" fill="${tinta}"/><path d="M0 0V14L6 18Z" fill="${agua}"/></g>
 <g transform="translate(537,169)">
 <rect x="-10" y="-14" width="119" height="33" rx="4" fill="${papel}" opacity=".9"/>
 <path d="M0 0v5h${barra}V0Z" stroke="${tinta}" stroke-width="1" fill="white"/>
 <path d="M0 0h${barra/2}v5H0Z" fill="${tinta}"/>
 ${texto(0,-4,'0',10,640)}${texto(barra/2,-4,'5',10,640,'middle')}${texto(barra,-4,'10 km',10,640,'end')}
 </g></svg>
 <rect y="192" width="660" height="28" fill="#e4edec"/>
 <path d="M14 206h18" stroke="${agua}" stroke-width="3.5"/>${texto(39,210,t('Río','River','Rio'),10.6)}
 <path d="M80 206h18" stroke="#579ca0" stroke-width="2"/>${texto(105,210,t('Canales','Canals','Canais'),10.6)}
 <circle cx="168" cy="206" r="3.4" fill="${tinta}"/>${texto(178,210,t('Bocatoma','Intake','Captação'),10.6)}
 <circle cx="252" cy="206" r="4" fill="${foco}"/>${texto(262,210,t('Sitios destacados','Selected sites','Locais destacados'),10.6)}
 ${texto(646,210,'CNR · IDE Minagri  /  © OpenStreetMap · ODbL',10.4,520,'end','#45616b')}
 </svg>`;
}

// Las fechas del Observatorio corresponden a la visita. Para INTA se exige la publicación.
const {inta,onu,fauna:aves,campanas}=D.territorio;
const visitas=()=>D.locales.filter(x=>x.fecha<=dia);
const matrizLocal=x=>x.matriz==='Canal de riego'?t('Canal','Canal','Canal'):
 x.matriz==='Laguna o humedal'?t('Humedal','Wetland','Área úmida'):t('Río','River','Rio');
const filasInta=()=>{
 const [c,a,b]=inta.agua_mn_ug_l;
 const valores=xs=>xs.map(x=>num(x,3,3)).join(' / ');
 return [
  [t('Riego · Mn','Irrigation · Mn','Irrigação · Mn'),num(c/1000,3,3),valores([a/1000,b/1000]),'mg/L'],
  ...['Mn','Cu'].map((k,i)=>[t('Suelo','Soil','Solo')+' · '+k,num(inta.suelo_mg_kg[0][i],3,3),valores(inta.suelo_mg_kg.slice(1).map(r=>r[i])),'mg/kg']),
  [t('Lechuga · Mn','Lettuce · Mn','Alface · Mn'),...inta.lechuga_mn_mg_kg.slice(0,2).map(x=>num(x,2,2)),'mg/kg']
 ];
};
function locales(){
 const xs=visitas(),hay=dia>=inta.publicado;
 let body='';
 if(xs.length){
  const tit=t('Talagante · Mediciones en terreno','Talagante · Field readings','Talagante · Medições de campo');
  body+=subt(tit,'Fundación Frente de RIO')+
   '<div class="loc-scroll" tabindex="0">'+filasTabla([t('Sitio','Site','Local'),t('Día y hora','Date and time','Data e hora'),'pH','µS/cm','mg/L','°C',t('Folio','Record','Fólio')],
    xs.map(x=>[matrizLocal(x),corto(x.fecha)+' · '+x.hora+(x.aprox?' *':''),num(x.ph),num(x.ce),num(x.sdt),num(x.temp),link(x.url,x.folio)]),tit)+'</div>'+
   notaSector(t('Conductividad en µS/cm y sólidos disueltos totales en mg/L. Las lecturas ciudadanas no miden metales ni acreditan potabilidad.',
    'Conductivity in µS/cm and total dissolved solids in mg/L. These community readings do not measure metals or certify drinking water quality.',
    'Condutividade em µS/cm e sólidos dissolvidos totais em mg/L. As leituras comunitárias não medem metais nem garantem potabilidade.')+
    (xs.some(x=>x.aprox)?t(' * Fecha aproximada y método por confirmar.',' * Approximate date and unconfirmed method.',' * Data aproximada e método a confirmar.'):''));
 }
 const previas=D.observatorio_local.filter(r=>r.fecha<'2026-12-25'&&r.fecha<=dia);
 if(previas.length)body+=notaSector(link(previas[0].url,t('Otras visitas','Other visits','Outras visitas'))+' · '+t('El CSV incluye las lecturas previas de Vitacura y Talagante disponibles a esta fecha.','The CSV includes earlier readings in Vitacura and Talagante available by this date.','O CSV inclui as leituras anteriores de Vitacura e Talagante disponíveis nesta data.'));
 if(hay){
  const tit=t('Muestras agrícolas · INTA','Farm samples · INTA','Amostras agrícolas · INTA');
  body+=subt(tit,corto(inta.fecha)+' · '+t('publicadas el ','published ','publicadas em ')+corto(inta.publicado))+
   filasTabla([t('Muestra','Sample','Amostra'),'Curacaví','María Pinto',t('Unidad','Unit','Unidade')],filasInta(),tit)+
   notaSector(t('Mn es manganeso y Cu es cobre. El INTA midió dos aguas de riego en María Pinto. En suelo se indica la fracción soluble en agua, primero con riego y luego sin riego. La lechuga se midió en peso fresco. Control comercial de Mn ',
    'Mn means manganese and Cu means copper. Two irrigation sites in María Pinto. Water-soluble soil results list irrigated then unirrigated land. Lettuce is reported by fresh weight. Commercial Mn control ',
    'Mn indica manganês e Cu, cobre. Duas águas de irrigação em María Pinto. No solo, fração solúvel em água com e sem irrigação, nessa ordem. Alface em peso fresco. Controle comercial de Mn ')+num(inta.lechuga_mn_mg_kg[2],2,2)+' mg/kg.')+
   textoSector(t('El muestreo fue anterior a la reapertura de las bocatomas. Falta repetirlo después del riego.','Samples predate the reopening of canal intakes. Follow-up after irrigation is needed.','A coleta antecedeu a reabertura das captações. Falta repeti-la após a irrigação.'));
 }
 return sector(7,t('Monitoreo local','Local monitoring','Monitoramento local'),
  t('Observatorio Ciudadano Río Mapocho y Universidad de Chile','Observatorio Ciudadano Río Mapocho and Universidad de Chile','Observatorio Ciudadano Río Mapocho e Universidad de Chile'),
  body||faltan(),[
   t('Tomar muestras de metales en el río, el canal y el humedal a la misma hora. Registrar el caudal y el método en cada sitio.','Test metals in the river, canal and wetland at the same time. Record flow and method at each site.','Medir metais no rio, canal e área úmida ao mesmo tempo. Registrar vazão e método em cada local.'),
   t('Repetir las mediciones de agua, suelo y hortalizas en los mismos predios. Registrar los turnos de riego y el origen del agua.','Repeat water, soil and crop tests on the same farms. Record irrigation dates and water source.','Repetir as análises de água, solo e hortaliças nas mesmas áreas. Registrar os turnos e a origem da água.')
  ],[xs.length&&link(xs[0].url,'Observatorio Ciudadano Río Mapocho'),hay&&link(inta.url,inta.fuente)]);
}
function exportarLocales(){
 const filas=[];
 for(const x of D.observatorio_local.filter(z=>z.fecha<=dia)){
  for(const [k,param,u] of [['ph','pH','1'],['ce','Conductividad','µS/cm'],['sdt','Sólidos disueltos totales','mg/L'],['temp','Temperatura','°C'],['turb','Turbiedad','NTU']])
   if(x[k]!=null)filas.push([dia,x.fecha,x.hora,x.fuente,x.matriz,x.lugar,x.folio,param,'no aplica','terreno',x[k],'',u,'','',x.url,x.nota]);
 }
 if(dia>=inta.publicado){
  const add=(tipo,lugar,k,f,v,u,nota)=>filas.push([dia,inta.fecha,'',inta.fuente,tipo,lugar,'',k,f,'laboratorio',v,'',u,'','',inta.url,nota]);
  const mp='María Pinto',cur='Curacaví';
  inta.agua_mn_ug_l.forEach((v,i)=>add('Riego',i?mp:cur,'Mn','sin indicar',v,'µg/L',i?'Dos sitios sin asignación a parcela':''));
  inta.suelo_mg_kg.forEach((x,i)=>x.forEach((v,j)=>add('Suelo',i?mp:cur,j?'Cu':'Mn','soluble en agua',v,'mg/kg',['','Con riego','Sin riego'][i])));
  inta.lechuga_mn_mg_kg.forEach((v,i)=>add('Lechuga',[cur,mp,'Control comercial'][i],'Mn','peso fresco',v,'mg/kg',''));
 }
 return filas;
}
function sissDia(){
 const v=D.vigilancia;
 const red=v.R.filter(([m,s])=>{
  const [inst,,,,,,fecha]=v.M[m], [k,fr,,uso,norma]=v.S[s];
  return inst==='SISS'&&fecha<=dia&&uso==='Agua potable'&&k==='Manganeso'&&fr==='total'&&norma==='NCh 409';
 });
 if(!red.length)return '';
 const ult=d3.max(red,r=>v.M[r[0]][6]),ref=v.S[red[0][1]][6];
 const bajo=red.filter(([m,s,e])=>v.E[e]==='bajo el límite').length;
 const sobre=red.filter(([m,s,e,x])=>v.E[e]==='cuantificado'&&x>ref).length;
 return notaSector('<b>'+link(v.url,'SISS · DEIS')+' · '+corto(ult)+'.</b> '+
  t(`Agua potable, manganeso total. De ${red.length} resultados, ${bajo} bajo el límite de cuantificación y ${sobre} sobre ${num(ref)} mg/L. Serie independiente del parte.`,
    `Total manganese in drinking water. Of ${red.length} results, ${bajo} below quantification and ${sobre} above ${num(ref)} mg/L. Separate bulletin coverage.`,
    `Manganês total na água potável. Dos ${red.length} resultados, ${bajo} abaixo da quantificação e ${sobre} acima de ${num(ref)} mg/L. Série separada do boletim.`));
}


function paginaComunidad(){
 const {filas}=window.datosComunidad;
 const todas=filas.filter(x=>x.dia&&x.dia>=inicioEvento&&x.dia<=dia);
 const vecinos=todas.filter(x=>x.origen==='ocd'), redes=todas.filter(x=>x.origen==='red'),medios=todas.filter(x=>x.origen==='medio');
 let html=datosClave([[vecinos.length,t('folios ciudadanos','community records','relatos de moradores')],[redes.length,t('publicaciones en redes','social media posts','publicações nas redes')],[new Set(medios.map(x=>x.url)).size,t('notas de prensa','press articles','matérias de imprensa')]]);
 const tabla=(xs,nombre)=>{
  if(!xs.length)return '';
  return subt(nombre,t('Registros recientes','Recent records','Registros recentes'))+filasTabla([t('Fecha','Date','Data'),t('Lugar','Place','Local'),t('Registro','Report','Registro'),t('Fuente','Source','Fonte')],xs.map(r=>[corto(r.dia)+(r.aprox?' *':''),escapar(r.lugar),escapar(r.resumen),link(r.via||r.url,r.folio||(r.via?'Alerta Mapocho':r.medio))]),nombre);
 };
 html+=tabla(vecinos.slice(0,3),t('Avisos por fecha de observación','Reports by observation date','Relatos por data de observação'));
 html+=tabla([...medios.slice(0,1),...medios.filter(x=>x.tipo==='Testimonio de pescadores'&&x!==medios[0]),...redes.slice(0,1)],t('Prensa y redes por fecha de publicación','Media by publication date','Mídia por data de publicação'));
 html+=notaSector(t('Los folios pueden referirse al mismo hecho. Las entradas de Instagram citadas por Alerta Mapocho son referencias indirectas. El asterisco indica una fecha aproximada. Las publicaciones pueden describir hechos anteriores. El CSV incluye las fuentes y los demás registros del período.','Records may overlap. An asterisk denotes approximate dates. Posts may discuss earlier events. See the CSV for all records and sources.','Os relatos podem se repetir. O asterisco indica data aproximada. A publicação pode relatar fatos anteriores. O CSV reúne os registros e as fontes.'));
 return sector(10,t('Reportes ciudadanos y redes','Community and social media','Relatos e redes sociais'),t('Desde el 25 de noviembre. Avisos sin atribución de causa.','Since November 25. These reports do not establish causation.','Desde 25 de novembro. Relatos sem atribuição de causa.'),html,
 [t('Contrastar los avisos con inspecciones y muestras del mismo lugar y fecha.','Check reports against inspections and samples from the same place and date.','Verificar relatos com inspeções e amostras do mesmo local e data.'),t('Distinguir publicaciones repetidas antes de contar incidentes.','Identify duplicate reports before counting incidents.','Identificar duplicações antes de contar incidentes.')],[link(D.vecinos.url,'Observatorio Ciudadano Río Mapocho'),link('https://alertamapocho.cl/#instagram','Alerta Mapocho')]);
}
function suministro({parte,gob,lecturas}){
 const ap=parte?.agua_potable,actual=lecturas.at(-1);
 const siss=D.territorio.siss,publicado=siss&&dia>=siss.fecha;
 const rm=publicado&&num(siss.analisis_rm_mas_de),litoral=publicado&&num(siss.analisis_litoral_mas_de);
 const serie=Array.from({length:dias},(_,i)=>mover(dia,i-dias+1)).filter(fd=>fd>=inicio).map(fd=>lecturas.find(x=>x.fecha===fd)||{fecha:fd}),max=d3.max(serie,r=>r.mn);
 const curva=max>0?`<div class="rg-serie">${serie.map(r=>`<div class="rg-dia"><div><i style="min-height:0;height:${r.mn==null?0:100*r.mn/max}%"></i></div><b>${r.mn==null?'—':link(r.url,num3(r.mn))}</b><small>${corto(r.fecha)}</small></div>`).join('')}</div>`:faltan();
 const resumen=ap?datosClave([
 [ap.comunas_con_suministro_normal+'/'+ap.comunas_total,t('comunas con suministro normal','municipalities with normal service','municípios com serviço normal')],
 [ap.maipo_pct+' % / '+ap.pozos_pct+' %',t('río Maipo / pozos','Maipo River / wells','rio Maipo / poços')],
 [num(ap.analisis_sin_incumplimientos),t('análisis sin incumplimientos según el parte','tests compliant per bulletin','análises conformes segundo o boletim')]
 ])+notaSector(publicado?t(
 `Desde noviembre, la SISS informó más de ${rm} análisis en Las Condes, Vitacura y Lo Barnechea y más de ${litoral} entre San Antonio y Algarrobo Norte. No se suman al parte urbano.`,
 `Since November, SISS reported over ${rm} tests in Las Condes, Vitacura and Lo Barnechea and over ${litoral} from San Antonio to Algarrobo Norte. Do not add these to the city bulletin.`,
 `Desde novembro, a SISS informou mais de ${rm} análises em Las Condes, Vitacura e Lo Barnechea e mais de ${litoral} de San Antonio a Algarrobo Norte. Não se somam ao boletim urbano.`):t('El parte cubre Lo Barnechea, Vitacura y Las Condes. El total de análisis informado es acumulado.','The bulletin covers Lo Barnechea, Vitacura and Las Condes. The test count is cumulative.','O boletim cobre Lo Barnechea, Vitacura e Las Condes. O total de análises é acumulado.')):
 notaSector(t('La base no incluye un parte de suministro para la fecha elegida.','No service bulletin for this date is available in the dataset.','A base não inclui boletim de abastecimento para a data escolhida.'));
 const contexto=publicado?t(
 'Según la SISS, las plantas que tratan agua del Mapocho seguían cerradas desde el 25 de noviembre. El gráfico muestra agua cruda.',
 'According to SISS, plants treating Mapocho water remained closed since November 25. The chart shows raw water.',
 'Segundo a SISS, as estações que tratam água do Mapocho permaneciam fechadas desde 25 de novembro. O gráfico mostra água bruta.'):parte?t('Se exigen lecturas sostenidas bajo ','The intake criterion requires repeated readings below ','O critério para captação exige leituras sustentadas abaixo de ')+num(parte.linea_captacion_mg_L)+t(' mg/L. El guion indica que falta la lectura de las 07:00. El valor por sí solo no confirma que se haya captado agua.',' mg/L. One reading cannot confirm intake operation.',' mg/L. Uma leitura isolada não confirma a operação da captação.'):t('Se muestran solo las lecturas disponibles de las 07:00.','Only available 07:00 readings are shown.','Apenas leituras disponíveis das 07:00.');
 const directa=D.sanitarias.find(x=>x.prestador==='SISS'),aa=D.sanitarias.find(x=>x.prestador==='Aguas Cordillera');
 const entrada=directa?.filas.filter(x=>x.lugar.includes('San Enrique')&&x.matriz==='Agua cruda'&&x.parametro==='Manganeso'&&x.fraccion==='total'&&x.fecha<=dia).at(-1);
 const potable=aa?.filas.filter(x=>x.fecha===aa.hasta&&x.parametro==='Manganeso'&&x.fraccion==='total')||[];
 let detalleSiss='';
 if(entrada&&dia>=directa.publicado&&aa&&dia>=aa.publicado&&potable.length&&potable.every(x=>x.marca==='<'&&x.limite===potable[0].limite)){
  detalleSiss=notaSector(link(directa.url_xlsx,'SISS · '+corto(entrada.fecha))+' · '+t('Entrada San Enrique, Mn total','San Enrique inlet, total Mn','Entrada San Enrique, Mn total')+' '+num3(entrada.valor)+' mg/L '+t('(sin hora)','(time unknown)','(sem horário)')+'. '+link(aa.url_xlsx,'Aguas Cordillera · '+corto(aa.hasta))+' · '+t('Red potable','Drinking water','Água potável')+', '+potable.length+'/'+potable.length+' Mn total &lt; '+num3(potable[0].limite)+' mg/L.');
 }
 const cuerpo=resumen+sissDia()+detalleSiss+subt(t('Captación San Enrique','San Enrique intake','Captação San Enrique'),t('Manganeso en el río antes de tratar · 07:00 · mg/L','Manganese in raw water · 07:00 · mg/L','Manganês na água bruta · 07:00 · mg/L'))+
 curva+notaSector(contexto)+subt(t('Tomas a lo largo del Mapocho','Intakes along the Mapocho','Captações ao longo do Mapocho'),t('Ubicaciones de referencia','Reference locations','Localizações de referência'))+
 '<div class="rs-mapa" tabindex="0">'+mapaTomas()+'</div>';
 return sector(1,t('¿De dónde viene el agua de la llave?','Where does tap water come from?','De onde vem a água da torneira?'),
 t('Abastecimiento urbano y agua del río antes de entrar a la planta.','Urban supply and river water upstream of the plant.','Abastecimento urbano e água do rio antes da estação de tratamento.'),cuerpo,[
 t('Solicitar a la sanitaria el horario de captación, la fuente usada y los controles a la salida de planta y en la red por comuna.','Ask the supplier for intake hours, actual sources and treated water results at plant outlets and in each network.','Solicitar à operadora horários de captação, origem da água e controles na saída da estação e na rede por município.'),
 t('Publicar por sector los cambios de suministro y la hora de la próxima actualización.','Publish any changes in service by area and the next update time.','Publicar alterações do serviço por setor e o horário da próxima atualização.')
 ],[gob,actual&&!gob&&link(actual.url,t('Lectura puntual','Spot reading','Leitura pontual')),publicado&&link(siss.url,'SISS · '+corto(siss.fecha)),linkPanel()]);
}

function salud({pot}){
 const puntos=D.mediciones_terceros.filas.filter(x=>x[3]==='pozo'&&x[2].includes('Cuncumén')&&x[4]==='mn'&&x[5]==='total'&&x[0]<=dia&&dia>=oficial.bocatomas.fecha);
 const cols=[t('Parámetro','Parameter','Parâmetro'),t('Referencia','Reference','Referência'),t('Sobre referencia','Above reference','Acima da referência'),t('Máximo medido','Highest result','Máximo medido'),t('Fecha','Date','Data')];
 const tabla=pot.filas.map(f=>[f.nombre,num(f.ref),`<b class="${f.sobre?'rs-alto':''}">${f.sobre}/${f.n}</b>`,f.maximo==null?'—':num(f.maximo),f.fecha?corto(f.fecha):'—']);
 const v=D.vigilancia,exceso=[];
 for(const [m,s,e,x] of v.R){
  const [inst,,,,comuna,lugar,fd]=v.M[m], [k,,,uso,norma,,tope]=v.S[s];
  if(inst==='SEREMI'&&fd<=dia&&uso==='Agua potable'&&norma==='DS 735'&&v.E[e]==='cuantificado'&&Number.isFinite(tope)&&x>tope&&['Sulfato','Nitrato','Fluoruro'].includes(k))exceso.push({k,comuna,lugar,fd,x});
 }
 const ubicaciones=['Sulfato','Nitrato','Fluoruro'].map((k,i)=>{
  const grupo=exceso.filter(r=>r.k===k);
  if(!grupo.length)return '';
  const sitios=Array.from(new Set(grupo.map(r=>r.lugar.includes('Cuncumén')?'Cuncumén ('+r.comuna+')':r.comuna))).join(', ');
  const valores=d3.extent(grupo,r=>r.x);
  const dias=[...new Set(grupo.map(r=>corto(r.fd)))].join(' / ');
  return filaIndicador([t('Sulfato','Sulfate','Sulfato'),t('Nitrato','Nitrate','Nitrato'),t('Fluoruro','Fluoride','Fluoreto')][i],sitios+' · '+dias+' · '+(valores[0]===valores[1]?num(valores[0]):valores.map(n=>num(n)).join('–'))+' mg/L');
 }).join('');
 const clin=dia>=oficial.bocatomas.fecha;
 const retro=pot.n&&pot.publicado>dia?notaSector(t('Reconstrucción por fecha de toma. Publicación del ','Retrospective by sampling date. Published on ','Reconstrução por data de coleta. Publicado em ')+corto(pot.publicado)+'.'):'';
 const contenido=retro+(pot.n?datosClave([[pot.n,t('muestras de agua potable','drinking water samples','amostras de água potável')],[pot.puntos,t('puntos de muestreo','sampling sites','pontos de coleta')],[pot.resultados,t('resultados de laboratorio','laboratory results','resultados de laboratório')]])+
 subt(t('Agua potable · Seremi','Drinking water · Seremi','Água potável · Seremi'),'DS 735 · mg/L · '+intervalo(pot.desde,pot.hasta))+
 filasTabla(cols,tabla,'DEIS · DS 735')+notaSector(dia>=D.territorio.siss.fecha?
 link(D.territorio.siss.url,'SISS · '+corto(D.territorio.siss.fecha))+' · '+t(
 'La SISS informó cumplimiento en la red fiscalizada. La tabla de la Seremi incluye otros puntos. Las fracciones indican resultados sobre la referencia del total analizado.',
 'SISS reported compliance in the networks inspected. The Seremi table includes other sites. Ratios show results above the threshold out of all tested.',
 'A SISS informou conformidade na rede fiscalizada. A tabela da Seremi inclui outros locais. As frações mostram resultados acima da referência entre os analisados.'):
 t('El primer número cuenta los resultados sobre la referencia y el segundo, el total analizado. El DEIS y el parte urbano cubren distintos puntos y fechas. Los recuentos no se suman.','Ratios count results above the reference out of those tested. Preliminary series by sampling date. Coverage differs from the urban bulletin.','As frações indicam resultados acima da referência entre os analisados. Série preliminar por data de coleta, com cobertura distinta do boletim urbano.'))+
 (ubicaciones?subt(t('Dónde se superó la referencia','Locations above the reference','Locais acima da referência'))+'<div class="rs-indicadores">'+ubicaciones+'</div>':''):faltan())+
 subt(t('Pozo rural de Cuncumén','Rural well at Cuncumén','Poço rural de Cuncumén'),puntos.length?corto(puntos[0][0]):'')+
 (puntos.length?textoSector(t('Antes del tratamiento, dos laboratorios informaron manganeso total de ','Before treatment, two laboratories measured total manganese at ','Antes do tratamento, dois laboratórios mediram manganês total de ')+puntos.map(x=>'<b>'+num3(+x[6])+' mg/L</b> ('+escapar(x[9])+')').join(t(' y ',' and ',' e '))+'. '+t('Faltan muestras simultáneas de la red para estimar cuánto retuvo la planta.','Paired network samples are needed to assess removal.','Faltam amostras simultâneas da rede para estimar a remoção.')):faltan())+
 (dia>=onu.fecha?notaSector(link(onu.url,'ONU Chile · '+corto(onu.fecha))+'. '+t('Continuaba la búsqueda activa de casos. Al cierre del informe no se habían notificado intoxicaciones con síntomas.',
 'Active case finding continued. No symptomatic poisonings had been reported by the bulletin date.',
 'A busca ativa continuava. Até o boletim não havia registro de intoxicações sintomáticas.')):clin?notaSector('<b>'+t('Salud','Health','Saúde')+' · '+corto(oficial.bocatomas.fecha)+'.</b> '+t('Minsal informó que la red asistencial no había notificado pacientes con síntomas atribuibles a intoxicación aguda por cobre en alimentos.','Minsal said the care network had not reported patients with symptoms linked to acute copper poisoning from food.','O Minsal informou que a rede não havia notificado pacientes com sintomas atribuíveis à intoxicação aguda por cobre em alimentos.')):'');
 return sector(2,t('Agua potable, pozos y salud','Drinking water, wells and health','Água potável, poços e saúde'),
 t('Datos preliminares de sistemas rurales y urbanos. Estos resultados no permiten atribuir causas.','These comparisons flag results for verification. The cause remains open.','A comparação identifica resultados a verificar. A causa permanece em aberto.'),contenido,[
 t('Pedir a la Seremi contramuestras y controles simultáneos de pozo, planta y red en Cuncumén.','Ask health authorities for repeat samples and simultaneous well, plant and network testing in Cuncumén.','Pedir à autoridade sanitária novas coletas e resultados simultâneos do poço, estação e rede em Cuncumén.'),
 t('Actualizar las notificaciones clínicas por comuna, fecha y vía de exposición.','Update clinical reports by area, date and exposure route.','Atualizar notificações por município, data e via de exposição.')
 ],[pot.n&&link(pot.url,'Minsal · DEIS · '+corto(pot.publicado)),puntos.length&&link(puntos[0][10],'PUCV / UPLA'),clin&&link(oficial.bocatomas.url,'Minsal · '+corto(oficial.bocatomas.fecha))]);
}

function canales({reg,tomas,gob,numAbiertas,suma,s}){
 const mod=reg.modelo,otra=s&&F.las_mercedes;
 const cols=[t('Canal','Canal','Canal'),t('Manganeso','Manganese','Manganês'),t('Cobre','Copper','Cobre'),t('Sulfato','Sulfate','Sulfato')];
 const celda=(n,x,m)=>`<b class="${x?'rs-alto':''}">${x}/${n}</b> <span class="rs-max">${num(m)}</span>`;
 const filas=reg.canales.map(r=>[escapar(r.nombre),celda(r.n,r.mn,r.maxMn),celda(r.n,r.cu,r.maxCu),celda(r.n,r.so4,r.maxSo4)]);
 const refs=['mn','cu','so4'].map((k,i)=>cols[i+1]+' '+num(refRiego[k],2,k==='so4'?0:2)).join(' · ');
 const total=suma('n');
 const claves=datosClave([[numAbiertas,t('bocatomas abiertas según el parte del día','intakes open per daily report','captações abertas no boletim diário')],
 [total||'—',t('muestras comparables de los canales de la tabla','comparable samples in the table','amostras comparáveis na tabela')],
 [total?suma('mn')+'/'+total:'—',t('muestras sobre la referencia de manganeso','samples above the manganese reference','amostras acima da referência de manganês')]]);
 const tabla=filas.length?subt(t('Qué midió el laboratorio','Laboratory results','Resultados de laboratório'),intervalo(reg.desde,reg.hasta))+
 textoSector(t('En cada celda se indica cuántas muestras superaron la referencia y el máximo en mg/L.','Each cell shows results above the irrigation reference out of those tested and the highest value in mg/L.','Cada célula mostra amostras acima da referência de irrigação e o máximo medido em mg/L.'))+
 filasTabla(cols,filas,'ACHIPIA · NCh 1333')+notaSector('NCh 1333 · '+refs+' mg/L. '+t('Ambos metales se midieron como concentración total.','Both metals are total concentrations.','Ambos os metais são concentrações totais.')):subt(t('Agua de los canales','Canal water','Água dos canais'))+faltan();
 const puntual=otra?subt('Las Mercedes · '+t('Muestra posterior','Later sample','Coleta posterior'),horaTexto(otra.muestra))+
 textoSector('ANAM · '+t('Manganeso','Manganese','Manganês')+' <b>'+num3(otra.mn)+' mg/L</b> · '+cols[2]+' <b>'+num3(otra.cu)+' mg/L</b>. '+t('Ambos valores superan la referencia de riego.','This sample is shown separately due to its date.','Esta coleta é apresentada separadamente por sua data.')):'';
 const escenario=mod?subt(t('Si todas las tomas permanecieran abiertas','If all intakes stayed open','Se todas as captações ficassem abertas'),horaTexto(mod.t))+
 textoSector(t('El modelo estima cuántos ramales superarían cada referencia en su extremo final.','The model estimates how many canal endpoints would exceed each reference.','O modelo estima quantos ramais superariam cada referência na extremidade.'))+
 '<div class="rs-ramales">'+['mn','cu','so4'].map((k,i)=>`<div><span>${cols[i+1]}</span><div><i style="width:${100*mod[k]/mod.n}%"></i></div><b>${mod[k]}/${mod.n}</b></div>`).join('')+'</div>'+
 notaSector(t('Varios ramales comparten una bocatoma. La simulación no identifica qué predios recibieron agua.','Several branches share an intake. The model cannot identify farms that received water.','Vários ramais compartilham uma captação. O modelo não identifica quais propriedades receberam água.')):'';
 const idMinuta=url=>Number(url.match(/B0(1[234])/)?.[1]||0);
 const docs=[...new Set(reg.detalle.map(x=>x.fuente))].sort((a,b)=>idMinuta(a)-idMinuta(b)).map(url=>link(url,'ACHIPIA '+(url.match(/B0(1[234])/)?.[1]||'')));
 const bo=oficial.bocatomas;
 const c=campanas,actualizado=dia>=c.publicado;
 let medido=claves+tabla+puntual;
 if(actualizado){
  const {mn,cu,so4}=c.acumulado;
  const recuento=t('Resultados sobre la referencia de riego','Results above irrigation guidelines','Resultados acima da referência de irrigação');
  const nombre=t('Muestras sobre la referencia por sector','Samples above reference by sector','Amostras acima da referência por setor');
  medido=subt(recuento,intervalo(c.desde,c.hasta))+
   datosClave([mn,cu,so4].map((par,i)=>[par.join('/'),cols[i+1]]))+
   notaSector(t('Solo resultados cuantificados de siete campañas.','Quantified results only, seven surveys.','Apenas resultados quantificados de sete campanhas.')+' NCh 1333 · '+refs+' mg/L.')+
   subt(nombre,intervalo(c.reapertura,c.hasta))+
   filasTabla([t('Sector','Area','Setor'),cols[1],cols[2]],c.sectores.map(([n,m,k])=>[n,m+' %',k+' %']),nombre)+
   notaSector(t('¹ Bocatoma Romero. Porcentajes publicados por ACHIPIA para las cuatro campañas que coinciden con la reapertura. Están incluidas en las siete de arriba. Los dos metales corresponden a la fracción total.',
   '¹ Romero intake. Percentages published by ACHIPIA for the four rounds around reopening, included in the seven above. Both metals are total concentrations.',
   '¹ Captação Romero. Percentuais publicados pela ACHIPIA para quatro campanhas da reabertura, incluídas nas sete acima. Metais totais.'));
 }
 return sector(3,t('Canales y bocatomas de riego','Irrigation canals and intakes','Canais e captações de irrigação'),
 t('Los registros de apertura y las muestras de calidad tienen fechas distintas.','Opening is operational. Water quality is measured by canal and date.','A abertura indica operação. A qualidade é medida por canal e data.' )+(actualizado&&tomas?' '+numAbiertas+t(' bocatomas abiertas.',' intakes open.',' captações abertas.') :''),medido+escenario,[
 t('Comparar horarios y caudales de cada bocatoma con los turnos de riego.','Match opening times and flows at each intake with farm irrigation schedules.','Cruzar horários de abertura e vazões de cada captação com os turnos de irrigação.'),
 t('Muestrear el mismo día en la bocatoma y en el predio. Publicar los resultados por canal.','Sample the intake and farm delivery point on the same day. Publish results by canal.','Coletar na captação e na entrega à propriedade no mesmo dia. Publicar resultados por canal.')
 ],[gob||(dia===bo.fecha&&link(bo.url,'Minsal'))||(dia===bo.abiertas.fecha&&link(bo.abiertas.url,'BioBioChile')),...(actualizado?[11,12].map(n=>link(c.url+'#page='+n,'ACHIPIA 15 · p. '+n)):docs),!actualizado&&otra&&link(otra.url,'ACHIPIA 15 · p. 9'),linkPanel()]);
}

function agricultura({s,parte}){
 const fuente=D.fuentes.find(x=>x.url===D.agricultura[0].fuente);
 const areas=fuente?.consultado<=dia,lechuga=F.minsal.fecha<=dia;
 const titulo=t('Agricultura, alimentos y suelo','Agriculture, food and soil','Agricultura, alimentos e solo');
 const bajada=t('Faltan datos para estimar el área afectada y el plazo de recuperación del suelo.',
 'Farm-level data are needed to determine the area affected and how long soils may take to recover.',
 'Faltam dados por propriedade para determinar a área afetada e o prazo de recuperação do solo.');
 let contenido='';
 const fuentes=[];
 if(areas){
  const [total,,pinto,curacavi,resto]=D.agricultura;
  const ha=x=>num(x,2)+' ha';
  const frutales=t('Frutales','Fruit crops','Frutíferas'),hortalizas=t('Hortalizas','Vegetables','Hortaliças');
  const otros=t('Demás comunas','Other municipalities','Demais municípios');
  contenido+=datosClave([[num(D.contexto_agricola[0].comunas),t('Comunas','Municipalities','Municípios')],[ha(total.frutales_ha),frutales],[ha(total.hortalizas_ha),hortalizas]]);
  const ambito=t('Superficie agrícola por comuna','Crop area by municipality','Área agrícola por município');
  contenido+=subt(ambito,corto(fuente.consultado))+
   filasTabla([t('Comuna','Municipality','Município'),frutales,hortalizas],[
    [pinto.zona,ha(pinto.frutales_ha),'≈ '+ha(pinto.hortalizas_ha)],
    [curacavi.zona,'≈ '+ha(curacavi.frutales_ha),ha(curacavi.hortalizas_ha)],
    [otros,'≈ '+ha(resto.frutales_ha),'≈ '+ha(resto.hortalizas_ha)]
   ],ambito)+notaSector(t('≈ Estimación por diferencia. Se desconoce el área regada con agua del río.',
   '≈ Estimated by subtraction. The figures describe planted land. The area irrigated with river water is unknown.',
   '≈ Estimativa por diferença. As áreas indicam o cultivo, sem especificar quais receberam água do rio.'));
  fuentes.push(link(fuente.url,'GPS Property · La Tercera'));
 }else contenido+=subt(t('Superficie agrícola','Agricultural area','Área agrícola'))+faltan();
 const indap=D.territorio.indap;
 if(indap&&dia>=indap.publicado){
  contenido+=notaSector(link(indap.url,'INDAP · '+corto(indap.publicado))+' · '+t(
   `Catastro preliminar de ${indap.agricultores} pequeños agricultores afectados por falta de riego. Revisión de compensaciones en enero de 2027.`,
   `Preliminary count of ${indap.agricultores} small farmers affected by irrigation shortages. Compensation review planned for January 2027.`,
   `Cadastro preliminar de ${indap.agricultores} pequenos agricultores afetados pela falta de irrigação. Revisão de compensações prevista para janeiro de 2027.`));
 }
 contenido+=subt(t('Cobre en suelo agrícola','Copper in agricultural soils','Cobre no solo agrícola'),s?intervalo(s.inicio,s.fin):'');
 if(s){
  const escala=Math.max(s.mediana,s.regional);
  const barra=(label,x,color)=>`<div style="display:grid;grid-template-columns:minmax(0,30%) 1fr auto;gap:10px;align-items:center;font-size:.91em">
   <span>${label}</span><div aria-hidden="true" style="background:var(--line-r);border-radius:3px;height:12px;overflow:hidden;print-color-adjust:exact;-webkit-print-color-adjust:exact"><div style="height:100%;background:${color};width:${100*x/escala}%"></div></div>
   <b style="text-align:right;white-space:nowrap;min-width:6em">${num(x)} ${escapar(s.unidad)}</b></div>`;
  contenido+='<div style="display:grid;gap:9px;margin:6px 0 10px">'+
   barra(t('Mediana de campaña','Survey median','Mediana da campanha'),s.mediana,'var(--tr)')+
   barra(t('Mediana regional','Regional median','Mediana regional'),s.regional,'var(--barra)')+'</div>'+
   textoSector(t(`Las ${num(s.n)} mediciones variaron entre ${num(s.min)} y ${num(s.max)} ${s.unidad}. La mediana de la campaña equivale a ${num(s.mediana/s.regional,2)} veces la del Mapocho Bajo.`,
   `The ${num(s.n)} measurements ranged from ${num(s.min)} to ${num(s.max)} ${s.unidad}. The median was ${veces(s.mediana/s.regional)} the Lower Mapocho median.`,
   `As ${num(s.n)} medições variaram entre ${num(s.min)} e ${num(s.max)} ${s.unidad}. A mediana foi ${veces(s.mediana/s.regional)} a do Baixo Mapocho.`))+
   notaSector(t('Muestreo previo al 19 de diciembre. La mediana regional es descriptiva. Los metales pueden persistir años en el suelo.',
   'Sampling preceded the December 19–20 discharges. The difference cannot establish the origin of the copper.',
   'A coleta antecedeu os despejos de 19 e 20 de dezembro. A diferença não permite atribuir o cobre ao derramamento.'));
  fuentes.push(link(s.url,'ACHIPIA · '+corto(s.publicacion)));
 }else contenido+=faltan();
 contenido+=subt(lechuga?t('Lechugas de María Pinto','Lettuce from María Pinto','Alfaces de María Pinto'):t('Control de alimentos','Food monitoring','Controle de alimentos'),lechuga?corto(F.minsal.fecha):'');
 if(lechuga){
  contenido+=textoSector(t('Minsal restringió la venta en un predio por cobre elevado en una lechuga. Se desconocen el origen del cobre y la vigencia actual de la medida.',
  'Chile’s Ministry of Health restricted lettuce sales only from the farm where a sample showed elevated copper. Its report did not establish the source.',
  'O Ministério da Saúde restringiu a venda de alface apenas na propriedade onde a amostra apresentou cobre elevado. O informe não identificou a origem do cobre.'));
  if(dia>=onu.fecha)contenido+=notaSector(link(onu.url,'ONU Chile · '+corto(onu.fecha))+'. '+t('Agricultura informó que no había restricciones generales de riego o venta. El informe no precisa la situación de ese predio.','Agriculture reported no general irrigation or sales restrictions. The specific farm was not addressed.','Agricultura não informou restrições gerais à irrigação ou à venda. Não há detalhes da propriedade.'));
  if(dia>=inta.publicado)fuentes.push(link(inta.url,'INTA · '+t('ver Monitoreo local','see Local monitoring','ver Monitoramento local')));
  fuentes.push(link(F.minsal.url,'Minsal · '+corto(F.minsal.fecha)));
 }else contenido+=faltan();
 if(F.suelo.fecha_declaracion<=dia)fuentes.push(link(F.suelo.declaracion,t('Ciencia del Suelo','Soil Science','Ciência do Solo')+' · '+corto(F.suelo.fecha_declaracion)));
 return sector(4,titulo,bajada,contenido,[
  t('Identificar predios regados, canal y fechas de riego.','Identify farms that irrigated, the canal used and the dates.','Identificar quais propriedades irrigaram, por qual canal e em quais datas.'),
  t('Comparar suelos y cultivos con parcelas de referencia cada temporada.','Repeat soil and crop testing each season with matched comparison plots.','Repetir análises de solo e culturas a cada safra com parcelas de comparação.')
 ],fuentes.length?fuentes:[linkPanel()]);
}

function costa({h,marina}){
 // La DGA identifica con MAR una muestra de agua del río. La del mar procede de otro muestreo.
 const rio=D.muestras_dga.findLast(r=>r.punto==='MAR'&&r.ambito==='rio'&&r.emision&&r.emision<=dia&&diaDe(r)<=dia&&r.informe==='430/26');
 const mt=D.mediciones_terceros;
 // El registro de la Armada solo trae fecha de toma. Se habilita al publicarse el comunicado.
 const pubMar='2026-12-24';
 const mar=dia>=pubMar&&mt.filas.map(f=>Object.fromEntries(mt.columnas.map((k,i)=>[k,f[i]]))).find(r=>
  r.matriz==='mar'&&r.fecha==='2026-12-20'&&r.fecha<=dia&&r.parametro==='mn'&&r.fraccion==='disuelto'&&r.unidad==='mg/L'&&r.institucion.startsWith('Armada'));
 const mg=v=>{const n=Number(String(v).replace(',','.'));return v!=null&&v!==''&&Number.isFinite(n)?num3(n):'—'};
 const muestras=subt(t('Manganeso medido en agua','Manganese measured in water','Manganês medido na água'),
   rio||mar?corto(rio?diaDe(rio):mar.fecha)+' · mg/L':'mg/L')+
  (rio||mar?datosClave([
   [mg(rio?.mn),t('Río Maipo · total','Maipo River · total','Rio Maipo · total')],
   [mg(rio?.mn_dis),t('Río Maipo · disuelto','Maipo River · dissolved','Rio Maipo · dissolvido')],
   [mg(mar?.valor),t('Mar · disuelto','Seawater · dissolved','Mar · dissolvido')]
  ])+notaSector((rio?t('La DGA muestreó la desembocadura. ','The DGA sampled the river at its mouth. ','A DGA coletou a amostra do rio na foz. '):
   t('— Sin cifra publicada para el río al corte. ','— No river result published by this date. ','— Sem valor publicado para o rio até a data. '))+
   (mar?t('La Armada no precisó el punto en el mar.','The Navy did not specify the marine sampling location.','A Marinha não especificou o ponto de coleta no mar.') : '')):faltan());
 const toneladas=x=>num(x,x>0&&x<1?3:x<10?2:1,1);
 const banda=(lo,hi)=>'<span style="white-space:nowrap">'+toneladas(lo)+'–'+toneladas(hi)+' t</span>';
 const mapa=marina?mapaMar(marina.i):'';
 const balance=marina?textoSector('<b>'+t('En el mar','At sea','No mar')+' · '+horaTexto(marina.fecha)+'</b><br>'+
  '<strong>'+toneladas(marina.valor)+' t</strong> '+t('de manganeso adicional disuelto en la zona simulada','of additional manganese dissolved in the modelled area','de manganês adicional dissolvido na área simulada')+
  ' ('+banda(marina.inf,marina.sup)+').'):'';
 const paso=h?textoSector('<b>'+t('En la desembocadura','At the river mouth','Na foz')+' · '+horaTexto(h.t)+'</b><br>'+
  '<strong>'+toneladas(h.exceso_mejor_t)+' t</strong> '+t('adicionales llegaron al mar desde el ','of additional manganese reached the sea since ','adicionais transportadas ao mar desde ')+corto(diaDe(D.desembocadura[0]))+' ('+banda(h.exceso_p05_t,h.exceso_p95_t)+').'):'';
 const modelo=subt(t('Transporte de manganeso','Manganese transport','Transporte de manganês'),t('Simulación','Simulation','Simulação'))+
  (!h&&!marina?faltan():`<div class="rs-mar"><div>${mapa||notaSector(t('Sin mapa de dispersión para este corte.','No dispersion map for this date.','Sem mapa de dispersão para esta data.'))}</div><div>${balance+paso+notaSector(t('Los rangos cubren el 90 % central de las simulaciones. El mapa no evalúa playas.','Ranges cover the middle 90% of simulations. The map cannot establish water quality at a beach.','Os intervalos cobrem os 90% centrais das simulações. O mapa não determina a qualidade da água em uma praia.'))}</div></div>`);
 const registro=id=>D.evidencia_ambiental.find(r=>r.id===id&&r.fecha_pub&&r.fecha_pub<=dia&&(!r.fecha_obs||r.fecha_obs<=dia));
 const carpas=registro('EM-02a'),peces=carpas||registro('EM-02c'),vida=registro('UCF-01a'),estuario=registro('CO-03');
 const hallazgos=[
  dia>=aves.fecha&&link(aves.url,corto(aves.fecha)+' · Los Leones')+'. '+t('Sigue en estudio la causa de muerte de aves en la laguna del club de golf.','The cause of bird deaths in the golf club lagoon is under investigation.','A causa da morte de aves na lagoa do clube de golfe segue em investigação.'),
  peces&&'<b>'+corto(peces.fecha_obs)+' · El Monte.</b> '+(carpas?t('Tres carpas muertas en La Patera.','Three dead carp at La Patera.','Três carpas mortas em La Patera.'):t('Peces muertos en el Mapocho.','Dead fish in the Mapocho.','Peixes mortos no Mapocho.'))+' '+t('Causa sin confirmar.','Cause unconfirmed.','Causa sem confirmação.'),
  vida&&'<b>'+corto(vida.fecha_obs)+' · El Trapiche.</b> '+t('Menor diversidad de invertebrados que en octubre (preliminar).','Lower invertebrate diversity than in October (preliminary).','Menor diversidade de invertebrados que em outubro (preliminar).'),
  estuario&&'<b>'+corto(estuario.fecha_obs)+' · '+t('Estuario','Estuary','Estuário')+'.</b> '+t('SECOS y la UC muestrearon agua y sedimentos. La nota no da resultados.','SECOS and UC sampled water and sediment. No results in the release.','SECOS e UC coletaram água e sedimentos. A nota não traz resultados.')
 ].filter(Boolean);
 const fauna=subt(t('Fauna y ecosistemas','Wildlife and ecosystems','Fauna e ecossistemas'))+(hallazgos.length?hallazgos.map(textoSector).join(''):faltan());
 return sector(5,t('Fauna, estuario y mar','Wildlife, estuary and sea','Fauna, estuário e mar'),
  t('Del río Mapocho al Pacífico por el Maipo.','From the Mapocho to the Pacific via the Maipo.','Do Mapocho ao Pacífico pelo Maipo.'),
  muestras+modelo+fauna,[
   t('Repetir muestreos de agua y sedimentos en puntos fijos del estuario y la costa.','Repeat water and sediment sampling at fixed sites along the estuary and coast.','Repetir as coletas de água e sedimentos em pontos fixos do estuário e da costa.'),
   t('Contrastar análisis de fauna y agua del mismo lugar y fecha.','Match wildlife analyses with water samples from the same site and date.','Relacionar as análises de fauna com amostras de água do mesmo local e data.')
  ],[
   rio&&link(rio.url,'DGA '+rio.informe+' · '+corto(rio.emision)),mar&&link(mar.url,'Armada / G5 · '+corto(pubMar)),
   peces&&(carpas?link(carpas.otras.find(u=>u.includes('www.t13.cl')),'T13'):link(peces.url,'La Tercera')),
   vida&&link(vida.url,'U. de Chile'),estuario&&link(estuario.url,'Diario Sustentable'),
   marina&&link('https://github.com/miguelcarcamov/mapocho_sim','OpenDrift')
  ]);
}

function dgaCanales(){
 return D.muestras_dga.filter(r=>r.ambito==='canal'&&r.emision&&r.emision<=dia&&diaDe(r)<=dia)
 .map(r=>({...r,nombre:r.lugar.replace(/^.*?canal\s+/i,'').replace(/ \(Bidón.*| \(Cód.*/,'').replace('COLINA EN COMPUERTA VARGAS','Colina en Compuerta Vargas')}))
 .sort((a,b)=>a.t.localeCompare(b.t));
}
function medicionesCanales(){
 const datos=dgaCanales(),param=['mn','cu','so4'];
 const cols=[t('Canal','Canal','Canal'),t('Toma','Sample','Coleta'),t('Manganeso','Manganese','Manganês'),t('Cobre','Copper','Cobre'),t('Sulfato','Sulfate','Sulfato'),t('Informe','Report','Laudo')];
 const valor=(r,k)=>Number(String(r[k]).replace(',','.'));
 const sobre=(r,k)=>valor(r,k)>refRiego[k];
 const formato=(r,k)=>{
  const n=valor(r,k);
  if(!Number.isFinite(n))return escapar(r[k]);
  const v=num(n,3,k==='so4'?1:3);
  return sobre(r,k)?'<b class="rs-alto">'+v+' ↑</b>':v;
 };
 const fuentes=[...new Map(datos.map(r=>[r.informe,link(r.url,'DGA '+r.informe+' · '+corto(r.emision))])).values()];
 const tabla=datos.map(r=>[escapar(r.nombre),corto(diaDe(r)),...param.map(k=>formato(r,k)),link(r.url,r.informe)]);
 const texto=datos.length?datosClave(param.map((k,i)=>[datos.filter(r=>sobre(r,k)).length+'/'+datos.length,cols[i+2]+t(' sobre referencia',' above reference',' acima da referência')]))+
 subt(t('Muestras de la Dirección General de Aguas','Water Directorate samples','Amostras da Direção Geral de Águas'),intervalo(diaDe(datos[0]),diaDe(datos.at(-1)))+' · mg/L')+
 filasTabla(cols,tabla,'DGA · NCh 1333')+
 notaSector('↑ '+t('Sobre la referencia de riego','Above irrigation reference','Acima da referência de irrigação')+' · NCh 1333 · '+param.map((k,i)=>cols[i+2]+' '+num(refRiego[k],2,k==='so4'?0:2)).join(' · ')+' mg/L. '+
 t('Los metales corresponden a la fracción total. Estas muestras también figuran en la base de vigilancia del DEIS.','Metals refer to total concentrations. The same samples also appear in DEIS data.','Os metais correspondem à fração total. As mesmas amostras constam nos dados do DEIS.')):faltan();
 return sector(6,t('Mediciones por canal','Measurements by canal','Medições por canal'),
 t('Cada fila corresponde a una toma. El número de informe abre el análisis original.','Each row is one sample. Follow the report number to the original analysis.','Cada linha corresponde a uma coleta. O número do laudo abre a análise original.'),texto,[
 t('Pedir una nueva muestra en los mismos puntos, con registro de caudal y hora, para comparar con la campaña anterior.','Request repeat samples at the same sites, recording flow and time, to compare with the previous campaign.','Solicitar novas amostras nos mesmos pontos, com vazão e hora, para comparar com a campanha anterior.')
 ],fuentes);
}

function resumenRio(a,sec){
 const idx=d3.bisector(r=>r.fecha_hora.slice(0,10)).right(perfil.todo,dia)-1;
 const global=perfil.todo[idx],toma=global.fecha_hora,fechaSim=toma.slice(0,10),hora=toma.slice(11,16);
 const promedio=valorMn(global);
 const semana=perfil.todo.slice(0,idx+1).filter(r=>r.fecha_hora.endsWith('T'+hora)).slice(-dias);
 const previo=semana.at(-2);
 const etiqueta=t('Promedio estimado de manganeso total','Estimated average total manganese','Média estimada de manganês total');
 const ref=t('Última simulación','Latest simulation','Última simulação')+' · '+corto(fechaSim)+' · '+hora;
 const comparacion=previo&&valorMn(previo)>0&&previo.fecha_hora.slice(0,10)===mover(fechaSim,-1)?
   `<p><b>${pct(100*(promedio/valorMn(previo)-1))}</b> ${t('respecto del ','vs. ','em relação a ')+corto(previo.fecha_hora.slice(0,10))+' · '+hora}</p>`:'';
 const maximo=d3.max(semana,valorMn);
 const barras=semana.map(r=>`<div class="rg-dia"><div><i style="height:${100*valorMn(r)/maximo}%"></i></div><b>${formMn(valorMn(r))}</b><small>${corto(r.fecha_hora.slice(0,10))}</small></div>`).join('');
 const evolucion=semana.length>1?`<section class="rg-tendencia"><div class="rg-titulo"><h3>${t('Evolución del promedio estimado','Estimated average over time','Evolução da média estimada')}</h3>
 <span>${t('Cada día a las ','Each day at ','Todos os dias às ')}${hora} · mg/L</span></div>
 <div class="rg-serie">${barras}</div></section>`:'';
 const sectores=[['sf',t('Estero San Francisco','San Francisco Creek','Estero San Francisco')],['mapocho',t('Río Mapocho','Mapocho River','Rio Mapocho')],['maipo',t('Tramo final del Maipo','Lower Maipo','Trecho final do Maipo')]];
 const porTramo=sectores.map(([k,nom])=>{
  const r=perfil[k][idx];
  return `<div class="rg-tramo"><span>${nom}</span><b>${formMn(valorMn(r))} <small>mg/L</small></b></div>`;
 }).join('');
 const distancia=num(global.longitud_km,0)+' km';
 const bajada=t('Desde Los Bronces hasta Llolleo. Cada kilómetro tiene el mismo peso en el promedio.','From Los Bronces to Llolleo. Each kilometre counts equally in the average.','De Los Bronces até Llolleo. Cada quilômetro tem o mesmo peso na média.');
 const muestras=a.filas.filter(f=>f.k==='mn'&&f.ultimo).map(f=>f.ultimo);
 const ultimaM=d3.greatest(muestras,r=>r.h);
 const fechaLab=ultimaM?corto(ultimaM.d):'';
 const jm=muestras.find(r=>r.id==='RM-LA');
 const labTexto=jm?link(base.urls[jm.doc],'Junta Molina · '+momento(jm))+' · '+t('Manganeso total','Total manganese','Manganês total')+' '+num(jm.v)+' mg/L.':ultimaM?t('Última muestra registrada en el tramo alto el ','The latest sample at the upper monitoring sites is dated ','A última amostra dos pontos de controle do trecho superior é de ')+fechaLab+'.':'';
 const acciones=[
  fechaSim<dia?t('Actualizar la simulación con los caudales y las descargas posteriores al ','Update the simulation with flows and discharges after ','Atualizar a simulação com as vazões e descargas posteriores a ')+corto(fechaSim)+'.':
  t('Confirmar los caudales y las descargas usados en la simulación.','Verify the flow and discharge data used by the simulation.','Verificar as vazões e descargas usadas na simulação.'),
  t('Coordinar controles el mismo día en bocatomas, redes de agua potable y predios regados.','Request samples taken on the same day in all three reaches to check the estimates.','Solicitar amostras do mesmo dia nos três trechos para verificar as estimativas.')
 ];
 const modelo=t('Modelo DIINF USACH','DIINF USACH model','Modelo DIINF USACH');
 const ficha=snifa();
 return `<section class="rg" data-pagina="0" aria-label="${tabs()[0]}">
 <div class="rg-top"><div class="re-blanco">${logo.outerHTML}</div>
 <div><span>${rotulo()}</span><time datetime="${dia}">${fecha(dia)}</time></div></div>
 <div class="rg-tit"><h2 id="at-titulo">${t('Cuenca Mapocho–Maipo','Mapocho–Maipo basin','Bacia Mapocho–Maipo')}</h2>
 <p>${t('Seguimiento del derrame de Los Bronces','Monitoring the Los Bronces spill','Monitoramento do derramamento de Los Bronces')}</p></div>
 <div class="rg-dato at-medida" data-corte="${toma}" data-promedio="${promedio}">
 <div><h3>${etiqueta}</h3>
 <div class="rg-num">${formMn(promedio)} <small>mg/L</small></div>${comparacion}</div>
 <div class="rg-cuando"><strong>${t('Todo el recorrido','Entire route','Percurso completo')} · ${distancia}</strong>
 <span>${ref}</span></div></div>
 <p class="rg-contexto">${bajada}</p>
 ${evolucion}
 <div class="rg-tramos"><div class="rg-titulo"><h3>${t('Promedio estimado por tramo','Estimated average by reach','Média estimada por trecho')}</h3><span>${corto(fechaSim)} · ${hora}</span></div>
 <div class="rg-tres">${porTramo}</div></div>
 ${lecturaRapida(sec)}
 <p class="rg-lab">${t('Laboratorio','Laboratory','Laboratório')+' ·'} ${labTexto}</p>
 <div class="rg-rec"><h3>${t('Recomendaciones de seguimiento','Recommended follow-up','Recomendações de acompanhamento')}</h3>
 <ol>${acciones.map(x=>'<li>'+x+'</li>').join('')}</ol></div>
 <div class="rg-pie"><div><strong>${t('Fuentes','Sources','Fontes')}</strong> ${link('https://observatorio.informatica.usach.cl/mapocho/',modelo)} &nbsp;·&nbsp; ${ficha}${[sec.gob,sec.pot.n&&link(sec.pot.url,'DEIS'),sec.s&&link(campanas.url,'ACHIPIA'),dia>=inta.publicado&&link(inta.url,'INTA')].filter(Boolean).map(x=>' · '+x).join('')}</div>
 <p><b>Manuel Villalobos Cid · Miguel Cárcamo Vásquez</b> &nbsp;·&nbsp; DIINF USACH</p>
 <span>${t('Contraparte sanitaria','Health liaison','Contraparte sanitária')} · Macarena Vera Rivero · <a href="mailto:macarena.vera@usach.cl">macarena.vera@usach.cl</a></span></div>
 </section>`;
}
function render(){
 const boton=t('Reporte','Report','Boletim')+' · '+fecha(dia,true);
 btn.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18M8 15h2"/></svg>';
 btn.append(boton);btn.title=t('Elegir fecha','Choose date','Escolher data');
 btn.setAttribute('aria-label',boton+' · '+btn.title);
 q('#reporte-prev').disabled=dia===inicio;q('#reporte-next').disabled=dia===ultima;
 q('#reporte-ultimo').disabled=dia===ultima;
 q('#reporte-error').hidden=true;q('footer').hidden=false;q('#reporte-aviso').replaceChildren();
 const salida=q('#reporte-contenido');salida.hidden=false;
 q('.re-acciones').hidden=false;q('.re-tabs').hidden=false;
 const a=calcular(dia);
 const sec=datosSector();
 salida.innerHTML=resumenRio(a,sec)+suministro(sec)+salud(sec)+canales(sec)+agricultura(sec)+costa(sec)+medicionesCanales()+locales()+estaciones(a)+contraste(a)+paginaComunidad();
 verHoja(hoja);
}
let hoja=0;
function verHoja(i){
 hoja=i;q('#reporte-menu').value=String(i);
 const csv=q('#reporte-csv'),area=i>0&&i<=7;
 csv.title=i===7?t('Mediciones locales','Local measurements','Medições locais'):area?t('Datos de agua, riego, suelo y costa','Water, irrigation, soil and coast data','Dados de água, irrigação, solo e costa'):t('Series de laboratorio y modelo','Laboratory and model series','Séries de laboratório e modelo');
 csv.setAttribute('aria-label',csv.title+' · CSV');
 if(i===10)csv.setAttribute('aria-label',csv.title=t('Reportes y redes · CSV','Community reports · CSV','Relatos e redes · CSV'));
 csv.onclick=i===10?()=>window.datosComunidad.exportar(dia):area?csvAreas:exportar;
 for(const b of dlg.querySelectorAll('[data-hoja]'))b.setAttribute('aria-pressed',String(+b.dataset.hoja===i));
 for(const s of dlg.querySelectorAll('[data-pagina]'))s.classList.toggle('re-activa',+s.dataset.pagina===i);
 dlg.scrollTop=0;
}
function abrirReporte(i){
 hoja=i;estructura();dlg.showModal();dlg.scrollTop=0;
}
btn.onclick=()=>abrirReporte(0);
function accesosLocales(){
 const sitio=(id,titulo,detalle)=>{
  const el=document.querySelector(id);
  el.innerHTML=`<div><b>${titulo}</b><span>${detalle}</span></div><button type="button" aria-haspopup="dialog" aria-controls="reporte-dia">${t('Ver muestras locales','Local samples','Ver amostras locais')} →</button>`;
  el.querySelector('button').onclick=()=>{dia=ultima;abrirReporte(7)};
 };
 sitio('#loc-agua','Talagante · '+t('Observatorio Ciudadano','Community monitoring','Observatório Cidadão'),
   t('Río, canal y humedal','River, canal and wetland','Rio, canal e área úmida')+' · '+corto(D.locales[0].fecha)+' / '+corto(D.locales.at(-1).fecha)+' · Fundación Frente de RIO');
 sitio('#loc-agro','Curacaví / María Pinto · '+inta.fuente,
   t('Agua de riego, suelo y lechugas. Muestras del ','Irrigation water, soil and lettuce. Samples from ','Água de irrigação, solo e alface. Coleta de ')+corto(inta.fecha)+'.');
}
accesosLocales();
idioma.addEventListener('change',accesosLocales);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
idioma.addEventListener('change',estructura);
estructura();
})();
