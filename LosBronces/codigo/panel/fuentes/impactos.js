// Cálculos descriptivos sobre muestras y resultados ya publicados. Sin interpolar ni recalibrar.
(()=>{
'use strict';
const $=s=>document.querySelector(s),D=window.__DATOS,V=D.vigilancia;
const t=(es,en,pt)=>({en,pt})[$('#idioma').value]||es;
const link=(url,txt)=>`<a target="_blank" rel="noreferrer noopener" href="${url}">${txt} ↗</a>`;
const n=(x,d=3)=>x.toLocaleString(t('es-CL','en-GB','pt-BR'),{maximumFractionDigits:d});
const uniq=(l,k)=>new Set(l.map(r=>r[k])).size;
const rows=V.R.map(([m,s,e,v,l])=>{
 const cols=(k,i)=>Object.fromEntries(V.columnas[k].map((x,j)=>[x,V[k][i][j]]));
 return {...cols('M',m),...cols('S',s),estado:V.E[e],valor:v,limite_cuantificacion:l,fuente:V.url};
});
const series=V.resumen;
const csv=()=>`<button type="button" data-muestras-deis>↓ ${t('Resultados','Results','Resultados')} DEIS · CSV</button>`;
document.addEventListener('click',e=>{if(e.target.closest('[data-muestras-deis]'))window.bajarCSV('vigilancia_'+V.publicado,rows)});
const outside=g=>(g.bajo||0)+(g.sobre||0);
const ratio=g=>`${outside(g)} / ${g.n}`;
const stat=(label,value,caption='')=>`<div class="ip-stat"><span>${label}</span><strong>${value}</strong><small>${caption}</small></div>`;
const from=t=>t.slice(0,10);
function panel(selector,topic,stats,title,body,method,refs){
 const pivot=$(selector);
 if(!pivot)return;
 const id='ip-'+pivot.id;
 let el=document.getElementById(id);
 if(!el){el=document.createElement('section');el.className='ip';el.id=id;el.setAttribute('translate','no');pivot.before(el)}
 const open=el.querySelector('details')?.open;
 el.innerHTML=`<div class="ip-body"><div class="ip-tag">${t('Nuestro análisis','Our analysis','Nossa análise')} · ${topic}</div>
 <h4>${title}</h4><p>${body}</p></div><div class="ip-stats">${stats}</div>
 <details ${open?'open':''}><summary>${t('Cómo lo calculamos y fuentes','Calculation and sources','Como calculamos e fontes')}</summary><p>${method}</p><div class="ip-links">${refs}</div></details>`;
}
function render({chem,full,labName,canal}){
 const key={mn:'Manganeso',cu:'Cobre',ph:'pH',so4:'Sulfato'}[chem],metal=['mn','cu'].includes(chem);
 const fechas=(a,b)=>full(from(a))+(from(a)===from(b)?'':' – '+full(from(b)));
 const rango=g=>fechas(g.desde,g.hasta);
 const label=labName(chem);
 const red=series.filter(g=>g.parametro===key&&g.referencia==='NCh 1333'&&g.tipo_agua==='Superficial / riego'&&(!metal||g.fraccion==='total'));
 const norma=red[0],ref=(norma.minimo==null?'':n(norma.minimo)+'–')+n(norma.maximo)+(chem==='ph'?'':' mg/L');
 const outsideText=t('fuera de la referencia de riego','outside irrigation guidelines','fora da referência de irrigação');
 const org=g=>stat(g.institucion,ratio(g),outsideText+'<br>'+[g.desde,g.hasta].map(x=>x.slice(5).split('-').reverse().join('/')).join(' – '));
 const rutas=D.viajes_22.map(canal).filter(Number.isFinite);
 const exceso=rutas.filter(x=>x>norma.maximo).length;
 const fin=D.cortes[0].fin_mapa;
 const sim=t('Escenario del modelo','Model scenario','Cenário do modelo');
 const det=red.map(g=>g.institucion+' · '+rango(g)+' · '+g.puntos+' '+t('puntos','sites','pontos')+(g.indeterminado?' · '+g.indeterminado+' '+t('sin clasificar','unclassified','sem classificação'):'')).join('. ')+'. ';
 const fuenteSalud=link(V.url,'Minsal · DEIS · '+full(V.publicado))+' '+csv();
 const medidos=t('Muestras de agua superficial y de riego','Surface water and irrigation samples','Amostras de água superficial e de irrigação');
 const metodo=det+t('Contamos resultados por institución y fracción. Una muestra puede figurar en más de una publicación. Excluimos series sin referencia.','We count results by institution and fraction. The same sample may appear in multiple publications. Series without a reference are excluded.','Contamos resultados por instituição e fração. A mesma amostra pode aparecer em mais de uma publicação. Excluímos séries sem referência.');
 panel('#resp-riego',label,red.map(org).join(''),
 medidos+' · NCh 1333 · '+ref,
 (rutas.length?t(`Con todas las tomas abiertas, nuestro modelo sitúa ${exceso} de ${rutas.length} recorridos de canal sobre esa referencia al cierre del ${full(fin.slice(0,10))} a las ${fin.slice(11)}.`,
 `With all intakes open, our model places ${exceso} of ${rutas.length} canal routes above this value on ${full(fin.slice(0,10))} at ${fin.slice(11)}.`,
 `Com todas as captações abertas, nosso modelo situa ${exceso} de ${rutas.length} trajetos de canal acima da referência em ${full(fin.slice(0,10))} às ${fin.slice(11)}.`):t('El modelo no estima el pH en los canales.','We do not simulate canal pH.','O modelo não estima o pH nos canais.'))+' '+
 t('Estos datos permiten priorizar dónde muestrear. Faltan mediciones en cada predio para determinar si hubo daño.','The results help prioritise sampling. Assessing damage requires farm-specific measurements.','Os dados ajudam a priorizar amostragens. Avaliar danos exige medições em cada propriedade.'),
 metodo+' '+t('Los recorridos incluyen ramales que comparten bocatoma. El caudal y horario real de cada toma pueden cambiar la exposición.','Branches may share an intake. Actual flows and opening times can change exposure.','Ramais podem compartilhar a captação. Vazões e horários reais podem alterar a exposição.'),fuenteSalud);
 const nueva=D.dga_publica.at(-1),doc=D.documentos_538;
 const res=doc.documentos.find(x=>x.url.endsWith('2070600009450'));
 const sig=link(doc.url,'SMA · '+doc.ficha)+' '+(res?link(res.url,'Res. 3562'):'');
 panel('#gw-references',t('Corte de fuentes','Source update','Atualização das fontes')+' · '+full(V.consultado),
 stat('DGA · Los Almendros',n(nueva.q_m3s)+' m³/s',full(from(nueva.t))+' · '+nueva.t.slice(11))+stat('Minsal · DEIS',n(V.R.length),V.M.length+' '+t('muestras','samples','amostras')),
 t('¿Hasta cuándo hay datos?','How current are the data?','Até quando há dados?'),
 t(`La DGA registró pH ${n(nueva.ph)}, conductividad de ${n(nueva.ce_uScm)} µS/cm y turbiedad de ${n(nueva.turbiedad_NTU)} NTU. Estas lecturas preliminares no miden manganeso. La simulación termina el ${full(from(fin))} a las ${fin.slice(11)}.`,
 `DGA reported pH ${n(nueva.ph)}, conductivity ${n(nueva.ce_uScm)} µS/cm and turbidity ${n(nueva.turbiedad_NTU)} NTU. These preliminary readings do not measure manganese. The simulation ends on ${full(from(fin))} at ${fin.slice(11)}.`,
 `A DGA registrou pH ${n(nueva.ph)}, condutividade de ${n(nueva.ce_uScm)} µS/cm e turbidez de ${n(nueva.turbiedad_NTU)} NTU. Essas leituras preliminares não medem manganês. A simulação termina em ${full(from(fin))} às ${fin.slice(11)}.`),
 t(`Los índices de la SMA contienen ${D.documentos_sma.length} documentos en la ficha 536 y ${doc.documentos.length} en la 538. La resolución 3562 mantiene la detención hasta el 15 de enero, con excepciones para el control y la seguridad. El archivo DEIS contiene los resultados por muestra desde el ${full(V.desde)}.`,
 `The SMA lists ${D.documentos_sma.length} documents in file 536 and ${doc.documentos.length} in 538. Resolution 3562 keeps the suspension in place until January 15, with exceptions for monitoring and safety. DEIS results start on ${full(V.desde)}.`,
 `A SMA lista ${D.documentos_sma.length} documentos da ficha 536 e ${doc.documentos.length} da 538. A resolução 3562 mantém a paralisação até 15 de janeiro, com exceções de controle e segurança. Os resultados do DEIS começam em ${full(V.desde)}.`),
 sig+' '+link('https://snia.mop.gob.cl/dgasat/pages/dgasat_main/dgasat_main.htm','DGA · DGASAT')+' '+link('https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536','SMA · 536')+' '+link('https://mineriatransparente.cl/data/los-bronces/dga/datos_dga_mapocho.xlsx','DGA · Minería Transparente')+' '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' '+fuenteSalud);
 const agua=series.filter(g=>g.parametro==='Manganeso'&&g.tipo_agua==='Agua potable'&&g.institucion==='SEREMI'&&g.referencia==='DS 735');
 const bajo=rows.filter(o=>o.institucion==='SEREMI'&&o.tipo_agua==='Agua potable'&&o.parametro==='Manganeso'&&o.referencia==='DS 735'&&o.estado==='bajo el límite').length;
 const sinExceso=agua.length&&agua.every(g=>g.dentro===g.n);
 const part=D.estado_oficial.reporte;
 const fuente=link(part.fuentes[0].url,t('Reporte oficial','Official report','Boletim oficial'));
 const siss=series.find(g=>g.institucion==='SISS'&&g.tipo_agua==='Agua potable'&&g.fraccion==='total'&&g.parametro==='Manganeso'&&g.referencia==='NCh 409');
 const redSiss=siss?' '+t(
  `La SISS informó por separado ${siss.n} resultados de manganeso total en ${siss.puntos} puntos hasta el ${full(siss.hasta)}. De ellos, ${siss.n-siss.cuantificados} quedaron bajo el límite de cuantificación.`,
  `SISS separately reported ${siss.n} total manganese results at ${siss.puntos} sites through ${full(siss.hasta)}. Of these, ${siss.n-siss.cuantificados} were below quantification.`,
  `A SISS informou separadamente ${siss.n} resultados de manganês total em ${siss.puntos} locais até ${full(siss.hasta)}. Destes, ${siss.n-siss.cuantificados} ficaram abaixo da quantificação.`):'';
 const dates=agua.flatMap(g=>[g.desde,g.hasta]).sort();
 panel('#resp-salud','Seremi · '+t('Agua potable','Drinking water','Água potável')+' · '+fechas(dates[0],dates.at(-1)),
 agua.map(g=>stat(g.fraccion==='disuelta'?t('Mn disuelto','Dissolved Mn','Mn dissolvido'):t('Fracción sin indicar','Unspecified fraction','Fração não indicada'),ratio(g),t('sobre el límite','above the limit','acima do limite'))).join(''),
 (sinExceso?t('Ningún resultado de manganeso superó','No manganese result exceeded','Nenhum resultado de manganês excedeu'):t('Resultados de manganeso frente al límite de','Manganese relative to the limit of','Resultados de manganês e limite de'))+' '+n(agua[0].maximo)+' mg/L · DS 735',
 t(`El ${full(part.fecha)} a las ${part.hora}, San Enrique registró ${n(part.mn_mg_L)} mg/L en el río, antes del tratamiento. La exposición de una persona depende del agua que efectivamente consumió.`,
 `At San Enrique, untreated river water contained ${n(part.mn_mg_L)} mg/L on ${full(part.fecha)} at ${part.hora}. Individual exposure depends on the water actually consumed.`,
 `Em San Enrique, a água bruta do rio continha ${n(part.mn_mg_L)} mg/L em ${full(part.fecha)} às ${part.hora}. A exposição individual depende da água consumida.`)+redSiss,
 t(`Revisamos por separado las dos series de la SEREMI. En ${bajo} resultados el laboratorio informó un valor bajo el límite de cuantificación. Conservamos esa desigualdad, sin asignarles un cero. La cobertura se limita a los puntos y días muestreados.`,
 `We reviewed the two SEREMI series separately. ${bajo} results below quantification retain their inequality. We did not assign zeros. Coverage is limited to sampled sites and dates.`,
 `Analisamos separadamente as duas séries da SEREMI. Preservamos a desigualdade dos ${bajo} resultados abaixo da quantificação sem atribuir zeros. A cobertura se limita aos locais e datas amostrados.`),fuenteSalud+' '+fuente);
 // Solo resultados cuantificados en la fracción indicada, excluidas réplicas en conflicto en la extracción.
 const analito=metal?chem+'_dis':chem;
 const vals=window.Grilla.muestras.filter(r=>r.punto==='RM-LA'&&r.param===analito&&r.tipo===(chem==='ph'?'campo':'lab')&&!r.marca&&r.fuente.startsWith('SNIFA ')).sort((a,b)=>a.t.localeCompare(b.t));
 const l=vals.at(-1),ext=d3.extent(vals,r=>r.v);
 const max=chem==='ph'?ext[0]:ext[1],peak=vals.find(v=>v.v===max);
 const unit=chem==='ph'?'':' mg/L';
 const titulo=metal?(chem==='mn'?t('Manganeso disuelto','Dissolved manganese','Manganês dissolvido'):t('Cobre disuelto','Dissolved copper','Cobre dissolvido')):label;
 const serie=fechas(vals[0].dia,l.dia);
 const extremos=stat(chem==='ph'?t('Mínimo','Minimum','Mínimo'):t('Máximo','Maximum','Máximo'),n(max)+unit,full(peak.dia))+stat(t('Última muestra','Latest sample','Última amostra'),n(l.v)+unit,full(l.dia));
 const guia=D.excedencias.find(q=>q.param==='mn'&&q.umbral_id==='vida_corto').limite;
 const dias=uniq(vals,'dia'),fuentes=link(peak.url,'SMA · '+full(peak.dia))+' '+link(l.url,'SMA · '+full(l.dia));
 let exp=chem==='mn'?t(`${vals.filter(v=>v.v>guia).length} de ${vals.length} resultados superaron la referencia exploratoria de corto plazo de ${n(guia)} mg/L.`,
 `${vals.filter(v=>v.v>guia).length} of ${vals.length} results exceeded the short-term screening value of ${n(guia)} mg/L.`,`${vals.filter(v=>v.v>guia).length} de ${vals.length} resultados superaram a referência exploratória de curto prazo de ${n(guia)} mg/L.`):t(`El rango medido fue ${n(ext[0])}–${n(ext[1])}${unit}.`,`Values ranged from ${n(ext[0])} to ${n(ext[1])}${unit}.`,`Os valores medidos foram de ${n(ext[0])} a ${n(ext[1])}${unit}.`);
 const how=t(`Usamos ${vals.length} mediciones cuantificadas de ${dias} días, entre ${serie}. Se excluyen resultados en conflicto. Los días sin muestra quedan sin valor.`,`We used ${vals.length} quantified measurements on ${dias} days, ${serie}. Conflicting records were excluded. Unsampled days have no value.`,`Usamos ${vals.length} medições quantificadas em ${dias} dias, ${serie}. Excluímos resultados conflitantes. Dias sem amostra ficaram sem valor.`);
 panel('#biodiversidad',titulo+' · Junta Molina',extremos,t('¿A qué estuvieron expuestos los organismos del río?','What were river organisms exposed to?','A que os organismos do rio estiveram expostos?'),
 exp+' '+t('El agua indica una posible exposición. Para atribuir mortalidad hay que contrastar fechas, lugares y análisis de los organismos.','Water measurements indicate possible exposure. Attributing mortality requires matching sites, dates and organism tests.','As medições indicam possível exposição. Atribuir mortalidade exige comparar datas, locais e análises dos organismos.'),
 how+(chem==='mn'?t(` La comparación supone una dureza de ${window.LBcifras.cifra('vida_dureza')} mg/L como CaCO₃.`,` The comparison assumes a hardness of ${window.LBcifras.cifra('vida_dureza')} mg/L as CaCO₃.`,` A comparação supõe dureza de ${window.LBcifras.cifra('vida_dureza')} mg/L como CaCO₃.`) :''),fuentes);
 const plantas=D.evidencia_ambiental.filter(r=>r.grupo==='flora');
 const casos=D.evidencia_ambiental;
 const cuenta=ls=>stat(t('Registros','Records','Registros'),ls.length)+stat(t('Casos distintos','Distinct cases','Casos distintos'),uniq(ls,'caso'));
 const criterio=t('Agrupamos las fichas que comparten el mismo identificador de caso. Una observación puede mencionar varias especies. Las fuentes y el grado de certeza están en cada registro.','We group records by case ID. One observation may mention several species. Sources and certainty are listed per record.','Agrupamos registros pelo identificador do caso. Uma observação pode mencionar várias espécies. Fontes e grau de certeza aparecem em cada registro.');
 const registros=`<button type="button" data-ip-reg>${t('Ver registros','View records','Ver registros')} →</button>`;
 panel('#bio-plantas',titulo+' · Junta Molina',cuenta(plantas),
 t('¿Hay evidencia de daño en la vegetación?','Is there evidence of plant damage?','Há evidência de danos à vegetação?'),
 t(`La última medición en el agua fue ${n(l.v)}${unit} el ${full(l.dia)}. Los registros de flora incluyen cambios observados y visitas sin daños visibles. Para atribuir una pérdida al derrame hay que repetir el muestreo en los mismos sitios.`,
 `The last water measurement was ${n(l.v)}${unit} on ${full(l.dia)}. Flora records include both observed changes and visits without visible damage. Attribution requires repeated sampling at the same sites.`,
 `A última medição na água foi ${n(l.v)}${unit} em ${full(l.dia)}. Os registros de flora incluem mudanças observadas e visitas sem danos visíveis. A atribuição exige novas coletas nos mesmos locais.`),criterio+' '+t('El recuento abarca toda la flora documentada en la cuenca.','Counts cover all flora records in the basin.','A contagem abrange todos os registros de flora da bacia.'),fuentes+' '+registros);
 const refs=[...new Map(plantas.filter(x=>x.url).map(x=>[x.url,link(x.url,x.medio)])).values()].join(' ');
 panel('#registros',t('Evidencia ambiental','Environmental evidence','Evidência ambiental'),cuenta(casos),
 t('¿Cuántos casos distintos se han documentado?','How many distinct cases are documented?','Quantos casos distintos foram documentados?'),
 t('Algunos registros describen el mismo evento. El recuento incluye visitas sin daños visibles y posibles exposiciones. Cada caso requiere revisar su evidencia antes de atribuir una causa.','Some records refer to the same event. The count includes possible exposure and visits without visible damage. Assess each case separately before attributing a cause.','Alguns registros descrevem o mesmo evento. A contagem inclui exposições possíveis e visitas sem danos visíveis. Cada caso precisa de uma análise de causa.'),criterio,t('Ejemplos de flora','Flora examples','Exemplos de flora')+' '+refs);
 const mar=D.desembocadura.at(-1),masa=x=>n(x,1)+' t';
 const costa=series.filter(g=>g.tipo_agua==='Agua de mar'&&g.parametro===key&&(!metal||g.fraccion==='total'));
 const nmar=costa.reduce((s,g)=>s+g.n,0);
 const fr=t('Agua de mar en DEIS','Seawater in DEIS','Água do mar no DEIS');
 panel('#bio-mar',chem==='mn'?sim+' · '+full(from(mar.t)):label+' · DEIS',
 chem==='mn'?stat(t('Exceso acumulado','Cumulative excess','Excesso acumulado'),masa(mar.exceso_mejor_t),'Mn · Llolleo')+stat('P5 – P95',n(mar.exceso_p05_t,1)+'–'+masa(mar.exceso_p95_t)):stat(fr,nmar,label),
 t('¿Qué pudo llegar al mar?','What might have reached the sea?','O que pode ter chegado ao mar?'),
 chem==='mn'?t(`Estimamos el manganeso adicional que pasó por la desembocadura. Al cierre, la concentración en el río era de ${n(mar.mn_mejor_mg_L)} mg/L según el modelo. Falta medir la exposición de cada especie en la costa.`,
 `We estimated excess manganese crossing the river mouth. The final modelled river concentration was ${n(mar.mn_mejor_mg_L)} mg/L. Exposure by species requires coastal measurements.`,`Estimamos o manganês adicional que passou pela foz. A concentração final no rio foi de ${n(mar.mn_mejor_mg_L)} mg/L no modelo. Faltam medições de exposição por espécie na costa.`):
 t('Con los resultados de agua de mar de esta serie no podemos estimar una carga acumulada ni atribuir daño a las especies costeras.','The available seawater data cannot establish a cumulative load or attribute harm to coastal species.','Os dados de água do mar desta série não permitem estimar uma carga acumulada nem atribuir danos às espécies costeiras.'),
 (chem==='mn'?t('Acumulamos la masa sobre el fondo del río en la desembocadura. El intervalo corresponde a los percentiles 5 y 95 del modelo.','We sum mass above background at the mouth. The interval gives model percentiles 5 and 95.','Somamos a massa acima do fundo na foz. O intervalo corresponde aos percentis 5 e 95 do modelo.')+' ':'')+fr+' · '+label+' · '+nmar,fuenteSalud);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-ip-reg]'))window.panelNavigate('af-registros')});
window.Impactos=Object.freeze({render});
})();
