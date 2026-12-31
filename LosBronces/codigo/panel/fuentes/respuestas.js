// Comparaciones de lectura pública. Las muestras nuevas no se incorporan al ajuste.
(()=>{
'use strict';
const D=window.__DATOS, F=/*RESPUESTAS_CUENCA*/null, R=D.estado_oficial.reporte;
const $=s=>document.querySelector(s),t=(es,en,pt)=>({en,pt})[$('#idioma').value]||es;
const ic=id=>`<svg aria-hidden="true" class="ico"><use href="#ic-${id}"/></svg>`;
const link=(url,title)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
const src=(...urls)=>`<div class="resp-links">${urls.join('')}</div>`;
const intro=(id,label)=>`<div class="resp-tag">${ic(id)}${label}</div>`;
const fecha=x=>new Date(x+'-01T12:00Z').toLocaleDateString(t('es-CL','en-GB','pt-BR'),{month:'long',year:'numeric',timeZone:'UTC'});
const memoria=new Map();
function muestras(key,station){
 const id=station+'|'+key;
 if(memoria.has(id))return memoria.get(id);
 const rows=D.mediciones.filter(r=>r.punto===station&&r.param===key&&Number.isFinite(r.valor)).sort((a,b)=>a.t.localeCompare(b.t));
 const corte=rows.at(-1)?.t||'';
 for(const r of window.Grilla.muestras){
  if(r.punto!==station||r.param!==key||!r.fuente.startsWith('SNIFA ')||r.t<=corte||r.marca||!Number.isFinite(r.v))continue;
  if(r.tipo!==(key==='ph'?'campo':'lab'))continue;
  rows.push({punto:station,param:key,t:r.t,valor:r.v,url:r.url,documento:r.fuente});
 }
 rows.sort((a,b)=>a.t.localeCompare(b.t));
 memoria.set(id,rows);
 return rows
}
function via(id){
 if(id==='planta')return {
  via:t('Hortalizas','Vegetables','Hortaliças'),
  estado:t('Muestreo parcial','Partial sampling','Amostragem parcial'),
  que:t('Una lechuga de María Pinto presentó cobre por encima de lo esperado. Se desconoce el origen del cobre.','A lettuce sample from María Pinto had higher copper than expected. Its source is unknown.','Uma alface de María Pinto tinha mais cobre que o esperado. A origem do cobre é desconhecida.')
 };
 if(id==='gota')return {
  via:t('Agua de la llave','Tap water','Água da torneira'),
  estado:t('Red fiscalizada','Monitored network','Rede fiscalizada'),
  que:t('El informe de la SISS del 31 de diciembre cubre la red de agua potable de las zonas fiscalizadas. Los pozos particulares requieren un análisis propio.','The December 31 SISS report covers public drinking water in the areas inspected. Private wells need separate testing.','O informe da SISS de 31 de dezembro cobre a rede de água potável nas áreas fiscalizadas. Poços particulares precisam de análise própria.')
 };
}
// El suelo de los predios y el lecho del río tienen fuentes y escalas propias.
// Las semividas del aporte al agua pertenecen a los escenarios existentes de Mn.
function ambiente(full){
 const host=$('#resp-ambiente'),suelo=F.suelo;
 const antes=host.querySelector('[aria-expanded=true]')?.dataset.ambito;
 const fmt=x=>x.toLocaleString(t('es-CL','en-GB','pt-BR'),{maximumFractionDigits:2});
 const cantidad=x=>fmt(x)+' '+suelo.unidad;
 const dato=link(suelo.url,'ACHIPIA · '+full(suelo.publicacion));
 const fuente=link(suelo.declaracion,t('Sociedad Chilena de la Ciencia del Suelo','Chilean Society of Soil Science','Sociedade Chilena de Ciência do Solo'));
 const serie=D.anual_escenarios.map(r=>r.vida_media_anios).sort((a,b)=>a-b);
 const propios=t('Nuestro análisis','Our analysis','Nossa análise');
 const remanente=D.anual_escenarios.slice().sort((a,b)=>a.vida_media_anios-b.vida_media_anios).map(r=>fmt(100*r.aporte_un_anio/r.aporte_inicial)+' %').join(' · ');
 const anios=x=>fmt(x)+' '+t('años','years','anos');
 const rango=fmt(serie[0])+'–'+anios(serie.at(-1));
 const sueloNombre=t('Suelo agrícola','Agricultural soil','Solo agrícola');
 const sedNombre=t('Sedimentos del río','River sediments','Sedimentos do rio');
 const card=(id,ico,titulo,principal,nota,cta)=>`<button type="button" class="amb-tarjeta" data-ambito="${id}" aria-expanded="false" aria-controls="amb-${id}">
   <span class="amb-nombre">${ic(ico)}${titulo}</span>
   <strong>${principal}</strong><span>${nota}</span>
   <span class="amb-ver">${cta} ${ic('chevron')}</span></button>`;
 const metrica=(tit,v)=>`<div><span>${tit}</span><strong>${v}</strong></div>`;
 const medir=t('Ver mediciones de suelo','View soil samples','Ver medições do solo');
 host.innerHTML=`<div class="amb-par">
 ${card('suelo','leaf',sueloNombre,
 t('Los metales pueden permanecer años en el suelo.','Metals can remain in soil for years.','Os metais podem permanecer no solo por anos.'),
 t('No hay una fecha de recuperación para los predios. Se necesitan análisis durante varias temporadas de cultivo.','There is no recovery date for individual farms. Testing over several growing seasons is needed.','Não há data de recuperação para as propriedades. São necessárias análises ao longo de várias safras.'),medir)}
 ${card('sedimento','layers',sedNombre,
 t('El lecho puede volver a liberar metales al agua.','The riverbed can release metals back into the water.','O leito pode voltar a liberar metais na água.'),
 t(`En los escenarios del modelo, el aporte de manganeso desde el fondo tarda entre ${fmt(serie[0])} y ${anios(serie.at(-1))} en bajar a la mitad.`,`In the model scenarios, manganese release from sediment takes ${rango} to fall by half.`,`Nos cenários do modelo, a liberação de manganês pelo sedimento leva de ${fmt(serie[0])} a ${anios(serie.at(-1))} para cair pela metade.`),
 t('Ver los escenarios','View scenarios','Ver cenários'))}
 </div>
 <div class="amb-exp" id="amb-suelo" hidden>
 <div class="amb-fuente"><h3>${t('¿Qué se midió en los suelos?','What was measured in the soil?','O que se mediu no solo?')}</h3>
 <p>${t(`ACHIPIA informó ${suelo.n} mediciones de cobre en suelo entre el ${full(suelo.inicio)} y el ${full(suelo.fin)}, antes de las descargas del 19 y 20 de diciembre. La agencia no atribuye al derrame la diferencia con la mediana regional.`,
 `ACHIPIA reported ${suelo.n} soil copper measurements from ${full(suelo.inicio)} to ${full(suelo.fin)}, before the December 19–20 discharges. The agency does not attribute the difference from the regional median to the spill.`,
 `A ACHIPIA relatou ${suelo.n} medições de cobre no solo entre ${full(suelo.inicio)} e ${full(suelo.fin)}, antes dos despejos de 19 e 20 de dezembro. A agência não atribui ao derramamento a diferença em relação à mediana regional.`)}</p>
 <p>${t('La acidez y el encharcamiento pueden hacer que las plantas absorban más metales. Para seguir la evolución de cada predio hay que repetir los análisis del suelo y de los cultivos y comparar con terrenos similares que no recibieron esa agua.',
 'Acidity and waterlogging can increase metal uptake by plants. Follow each farm over time with repeated soil and crop tests and compare similar plots that did not receive this water.',
 'A acidez e o encharcamento podem aumentar a absorção de metais pelas plantas. É preciso repetir as análises do solo e dos cultivos e comparar com terrenos semelhantes que não receberam essa água.')}</p>
 ${src(dato,fuente)}</div>
 <div class="amb-resumen"><h4>${t('Cobre medido en el suelo','Copper measured in soil','Cobre medido no solo')}</h4>
 ${metrica(t('Mínimo y máximo','Minimum and maximum','Mínimo e máximo'),fmt(suelo.min)+'–'+cantidad(suelo.max))}
 ${metrica(t('Mediana de la campaña','Survey median','Mediana da campanha'),cantidad(suelo.mediana))}
 ${metrica(t('Mediana regional · Mapocho Bajo','Regional median · Lower Mapocho','Mediana regional · Baixo Mapocho'),cantidad(suelo.regional))}
 <p><b>${propios} · ${fmt(suelo.mediana/suelo.regional)}×</b> ${t(`La mediana de la campaña supera en ${cantidad(suelo.mediana-suelo.regional)} a la regional.`,`The survey median exceeds the regional median by ${cantidad(suelo.mediana-suelo.regional)}.`,`A mediana da campanha supera a regional em ${cantidad(suelo.mediana-suelo.regional)}.`)}</p>
 <p>${t('La mediana regional sirve para comparar. No es un límite de seguridad ni la medición previa de ese predio.','The regional median is a comparison value. It is neither a safety threshold nor a baseline for a particular farm.','A mediana regional permite comparar. Não é um limite de segurança nem o valor anterior de cada propriedade.')}</p></div></div>
 <div class="amb-exp" id="amb-sedimento" hidden>
 <div class="amb-fuente"><h3>${t('¿Cuándo se recupera el fondo del río?','When will the riverbed recover?','Quando o leito do rio vai se recuperar?')}</h3>
 <p>${t('Aún no hay una fecha. El modelo de Junta Molina explora cuánto manganeso podría volver al agua desde el lecho. Los plazos indican cuánto tardaría ese aporte en reducirse a la mitad. Aún quedaría manganeso por liberar.',
 'No date is established. The Junta Molina model explores how much manganese the riverbed could release. The times indicate when that contribution would halve. More manganese could still be released.',
 'Ainda não há data. O modelo de Junta Molina explora quanto manganês o leito poderia devolver à água. Os prazos indicam o tempo para reduzir essa contribuição pela metade. Ainda poderia haver manganês a liberar.')}</p>
 <p><b>${propios} · ${remanente}</b><br>${t('Fracción del aporte inicial de manganeso del lecho al agua que seguiría al cabo de un año en los escenarios rápido, intermedio y lento. Es una comparación de los aportes simulados en Junta Molina. La masa que queda en el sedimento requiere mediciones directas.','Share of the initial manganese contribution from the riverbed to water remaining after a year under the fast, intermediate and slow scenarios at Junta Molina. Remaining sediment mass requires direct sampling.','Parcela da contribuição inicial de manganês do leito à água após um ano nos cenários rápido, intermediário e lento em Junta Molina. A massa restante no sedimento exige medições diretas.')}</p>
 <p>${t('Para comprobar la recuperación hay que volver a medir los sedimentos y observar los organismos del fondo en los mismos sitios.','Recovery requires further sediment samples and surveys of bottom-dwelling organisms at the same sites.','Para confirmar a recuperação é preciso repetir as medições dos sedimentos e observar os organismos do fundo nos mesmos locais.')}</p>
 ${src(fuente,link(R.fuentes[1].url,t('Monitoreo del MMA','MMA monitoring','Monitoramento do MMA')))}</div>
 <div class="amb-resumen"><h4>${t('Tiempo para reducir el aporte a la mitad','Time for release to halve','Tempo para reduzir a contribuição pela metade')}</h4>
 ${serie.map((n,i)=>metrica([t('Liberación rápida','Fast release','Liberação rápida'),t('Intermedia','Intermediate','Intermediária'),t('Lenta','Slow release','Lenta')][i],anios(n))).join('')}
 <p>${t('Son supuestos del modelo para manganeso en el lecho. No indican cuánto tardará en recuperarse el suelo agrícola.','These are assumptions for manganese in the riverbed. They do not predict agricultural soil recovery.','São hipóteses sobre o manganês no leito. Não indicam o prazo de recuperação do solo agrícola.')}</p></div></div>`;
 function activar(id){
  for(const b of host.querySelectorAll('[data-ambito]')){
    const activo=b.dataset.ambito===id;
    b.setAttribute('aria-expanded',String(activo));
    document.getElementById(b.getAttribute('aria-controls')).hidden=!activo;
  }
 }
 // Mantener la respuesta junto a su botón al leer en una sola columna.
 for(const b of host.querySelectorAll('[data-ambito]'))b.after(document.getElementById(b.getAttribute('aria-controls')));
 activar(antes);
 host.onclick=e=>{
  const b=e.target.closest('[data-ambito]');
  if(b)activar(b.getAttribute('aria-expanded')==='true'?null:b.dataset.ambito);
 };
 const acceso=$('#ir-suelo');
 acceso.onclick=()=>{
   window.panelNavigate('du-meses');
   activar('suelo');
   const b=host.querySelector('[data-ambito=suelo]');
   b.focus({preventScroll:true});host.scrollIntoView({block:'start'});
 };
}

function uso(full){
 const gov=link(R.fuentes[0].url,t('Gobierno de Chile','Government of Chile','Governo do Chile'));
 const a=F.las_mercedes,b=R.bocatomas_riego,fechaCorte=full(R.fecha),indap=D.territorio.indap;
 const limite=k=>D.excedencias.find(r=>r.param===k&&r.umbral_id==='nch1333').limite;
 const num=(v,d)=>v.toLocaleString(t('es-CL','en-GB','pt-BR'),{minimumFractionDigits:d,maximumFractionDigits:d});
 const sitio=t('Las Mercedes · Agua de riego','Las Mercedes · Irrigation water','Las Mercedes · Água de irrigação');
 const max=1.15*Math.max(a.mn,a.cu,limite('cu'),limite('mn'));
 const barra=(k,label)=>`<div class="resp-med"><span>${label}</span><div aria-hidden="true"><i style="width:${100*a[k]/max}%"></i><em style="left:${100*limite(k)/max}%"></em></div><b>${num(a[k],3)} mg/L</b></div>`;
 const puesto=t('El 26 de diciembre, el Minsal limitó la restricción de venta de lechugas a un predio de María Pinto. No se ha determinado el origen del cobre detectado.','On December 26, Chile’s Health Ministry limited lettuce sales restrictions to one farm in María Pinto. The source of the copper is unknown.','Em 26 de dezembro, o Ministério da Saúde limitou a restrição da venda de alface a uma propriedade em María Pinto. A origem do cobre segue desconhecida.');
 $('#resp-riego').innerHTML=`<div>${intro('leaf',t('Cultivos y riesgo','Crops and risk','Culturas e risco')+' · '+fechaCorte)}
 <h3>${t('¿El riego dañó los cultivos?','Did irrigation harm crops?','A irrigação prejudicou as culturas?')}</h3>
 <p><strong>${t('ACHIPIA evaluó como muy bajo el riesgo agronómico del agua de riego en el escenario estudiado.','ACHIPIA rated the agronomic risk of irrigation water as very low for the scenario studied.','A ACHIPIA classificou como muito baixo o risco agronômico da água de irrigação no cenário avaliado.')}</strong> ${t(`El Gobierno reportó abiertas ${b.abiertas} de ${b.total} bocatomas. Para confirmar daño en un predio se necesitan las fechas de riego y análisis del suelo y la cosecha.`,`The government reported ${b.abiertas} of ${b.total} intakes open. Assessing a harvest requires irrigation dates and soil and produce tests.`,`O governo informou que ${b.abiertas} de ${b.total} captações estavam abertas. Para avaliar a colheita é preciso saber quando houve irrigação e analisar o solo e o produto.`)}</p>
 ${indap&&R.fecha>=indap.publicado?`<p>${link(indap.url,t('Agricultura','Agriculture','Agricultura')+' · '+full(indap.publicado))} · ${t(
 `El catastro preliminar registra a ${indap.agricultores} pequeños agricultores de perfil INDAP con daños por falta de riego. La revisión de las medidas de compensación está prevista desde la primera semana de enero de 2027. El catastro no acredita pagos.`,
 `The preliminary register lists ${indap.agricultores} small farmers in the INDAP target group affected by irrigation shortages. Compensation measures are due for review from the first week of January 2027. The register does not confirm payments.`,
 `O cadastro preliminar registra ${indap.agricultores} pequenos agricultores com perfil INDAP afetados pela falta de irrigação. A revisão das medidas de compensação está prevista a partir da primeira semana de janeiro de 2027. O cadastro não comprova pagamentos.`)}
 ${link(indap.ficha.url,t('Ficha de afectación · INDAP o Seremi de Agricultura','Damage assessment form · INDAP or regional agriculture office','Ficha de danos · INDAP ou Secretaria Regional de Agricultura'))}</p>`:''}
 <p>${puesto}</p>
 <p>${link(D.territorio.inta.url,'INTA · '+full(D.territorio.inta.fecha))} · ${t('Manganeso en agua de riego antes de la reapertura','Irrigation water manganese before reopening','Manganês na água de irrigação antes da reabertura')}. Curacaví ${num(D.territorio.inta.agua_mn_ug_l[0]/1000,3)} mg/L · María Pinto ${D.territorio.inta.agua_mn_ug_l.slice(1).map(v=>num(v/1000,3)).join(' / ')} mg/L.</p>
 ${src(gov,link(F.minsal.url,'Minsal · '+full(F.minsal.fecha)))}
 <button id="ir-suelo" type="button">${t('¿Cuánto puede tardar el suelo en recuperarse?','How long might soil recovery take?','Quanto tempo o solo pode levar para se recuperar?')} →</button></div>
 <div class="resp-panel"><strong>${sitio}</strong><div class="resp-fecha">${a.laboratorio} · ${full(a.muestra.slice(0,10))} · ${a.muestra.slice(11)}</div>
 ${barra('cu',t('Cobre','Copper','Cobre'))}${barra('mn',t('Manganeso','Manganese','Manganês'))}
 <p>${t('Ambos metales superaron la referencia de riego de la NCh 1333','Both metals exceeded the NCh 1333 irrigation guideline','Os dois metais superaram a referência de irrigação da NCh 1333')} (${num(limite('mn'),2)} mg/L).</p>
 ${src(link(a.url,'ACHIPIA · Nº 15'))}</div>`;
 ambiente(full);
 const siss=D.territorio.siss,formato=v=>v.toLocaleString(t('es-CL','en-GB','pt-BR'),{useGrouping:'always'});
 const rm=formato(siss.analisis_rm_mas_de),costa=formato(siss.analisis_litoral_mas_de);
 const parte=formato(R.agua_potable.analisis_sin_incumplimientos);
 $('#resp-salud').innerHTML=`<div>${intro('gota',t('Salud','Health','Saúde')+' · '+fechaCorte)}
 <h3>${t('¿Puedo tomar agua de la llave?','Can I drink tap water?','Posso beber água da torneira?')}</h3>
 <p><strong>${t('La SISS no detectó incumplimientos en el agua potable que fiscalizó.','SISS found no violations in the drinking water it inspected.','A SISS não detectou irregularidades na água potável que fiscalizou.')}</strong> ${t(
 `Desde noviembre hubo más de ${rm} análisis de agua potable en Las Condes, Vitacura y Lo Barnechea y más de ${costa} entre San Antonio y Algarrobo Norte. Para evitar duplicaciones, estas cifras se presentan aparte de los ${parte} análisis del parte urbano.`,
 `Since November, more than ${rm} drinking water tests were conducted in Las Condes, Vitacura and Lo Barnechea, and more than ${costa} from San Antonio to Algarrobo Norte. These figures are kept separate from the ${parte} tests in the urban bulletin to avoid double counting.`,
 `Desde novembro houve mais de ${rm} análises de água potável em Las Condes, Vitacura e Lo Barnechea e mais de ${costa} de San Antonio a Algarrobo Norte. Esses números são apresentados à parte das ${parte} análises do boletim urbano para evitar duplicações.`)}</p>
 <p>${t('Según la SISS, las plantas que tratan agua del Mapocho seguían cerradas desde el 25 de noviembre. El monitoreo de la red no permite evaluar el agua cruda ni los pozos particulares.',
 'SISS reported that plants treating Mapocho water had remained closed since November 25. Network monitoring does not assess raw water or private wells.',
 'Segundo a SISS, as estações que tratam água do Mapocho permaneciam fechadas desde 25 de novembro. O monitoramento da rede não abrange a água bruta nem os poços particulares.')}</p>
 <p>${t('Al 24 de diciembre, el Minsal no había recibido reportes de pacientes con síntomas atribuibles a intoxicación aguda por cobre en alimentos.','As of December 24, the Ministry of Health had received no reports of patients with symptoms linked to acute copper poisoning from food.','Até 24 de dezembro, o Ministério da Saúde não havia recebido relatos de pacientes com sintomas atribuíveis à intoxicação aguda por cobre nos alimentos.')}</p>
 ${src(link(siss.url,'SISS · '+full(siss.fecha)),link(D.estado_oficial.bocatomas.url,'Minsal · '+full(D.estado_oficial.bocatomas.fecha)),gov)}</div>
 <div class="resp-panel"><strong>${t('¿Qué cuidados debo tener?','What precautions should I take?','Que cuidados devo tomar?')}</strong>
 <p>${t('Usa agua potable para beber, cocinar y lavar alimentos. Evita bañarte o entrar en contacto con el agua del estero San Francisco, el Mapocho y los canales.','Use drinking water to drink, cook and wash food. Avoid bathing in or touching water from San Francisco stream, the Mapocho and irrigation canals.','Use água potável para beber, cozinhar e lavar alimentos. Evite tomar banho ou ter contato com a água do riacho San Francisco, do Mapocho e dos canais.')}</p>
 <a href="tel:6003607777">Salud Responde · 600 360 7777</a></div>`;
 $('#resp-pendiente').textContent=t('Para estimar el riesgo individual hay que conocer la vía de exposición, la concentración en el agua o el alimento consumido, la cantidad y la frecuencia. Una medición del río por sí sola no entrega la dosis recibida.','Individual risk depends on the exposure route, concentration in water or food, amount consumed and frequency. A river sample alone cannot establish dose.','O risco individual depende da via de exposição, da concentração na água ou alimento, da quantidade e da frequência. Uma amostra do rio não determina a dose recebida.');
}
// El umbral es el máximo medido antes del derrame en cada sitio.
// Un cruce de la curva central no equivale a recuperación sostenida.
function plazos({chem,point,evidence,proyectar,full,conc,namePt,labels,names,simEnd}){
 const panel=$('#resp-plazo'),mn=chem==='mn',param=names()[chem];
 const filas=D.recuperacion.map(r=>{
  const sitio=r.punto,ev=evidence(chem,sitio),jm=sitio==='RM-LA';
  if(!mn)return {sitio,ev};
  const cal=D.anual.slice(0,jm?366:91);
  const curva=proyectar(r,cal);
  const cruce=curva[1].findIndex(v=>Number.isFinite(v)&&v<=ev.hi);
  return {sitio,ev,cruce,fecha:cruce>0?cal[cruce].t:null,
   lenta:curva[2].every(v=>v>ev.hi),dias:cal.length-1};
 });
 const {ev}=filas.find(r=>r.sitio===point),last=ev.latest;
 const f=filas.filter(r=>r.sitio!=='RM-LA'&&r.fecha).map(r=>r.fecha).sort();
 const lentas=filas.filter(r=>r.sitio!=='RM-LA'&&r.lenta);
 const periodo=()=>{
   const inicio=new Date(f[0]+'T00:00Z'),fin=new Date(f.at(-1)+'T00:00Z');
   return new Intl.DateTimeFormat(t('es-CL','en-GB','pt-BR'),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).formatRange(inicio,fin);
 };
 const resumen=mn&&f.length===3?t(
  `En tres puntos del estero San Francisco, la concentración en el agua podría volver al rango previo entre el ${periodo().replace(/\s*[–-]\s*/,' y el ')}. Esto supone que no hay nuevas descargas desde el ${full(simEnd.slice(0,10))} a las ${simEnd.slice(11,16)}.`,
  `With no new discharges after ${full(simEnd.slice(0,10))}, the central scenario has manganese falling to the pre-spill maximum at three San Francisco sites between ${full(f[0])} and ${full(f.at(-1))}.`,
  `Sem novos despejos desde ${full(simEnd.slice(0,10))}, o cenário central prevê a queda do manganês até o máximo anterior em três pontos do San Francisco entre ${full(f[0])} e ${full(f.at(-1))}.`
 ):mn?t('Se necesitan mediciones repetidas para confirmar un descenso sostenido.','Further measurements are needed to confirm a sustained decline.','São necessárias novas medições para confirmar uma queda sustentada.'):
 t('Solo hay proyección de descenso para el manganeso. Para este parámetro se necesitan nuevas muestras en el mismo lugar.','Only manganese has a projected decline. This parameter needs further samples at the same site.','Só há projeção de queda para o manganês. Este parâmetro exige novas amostras no mesmo local.');
 const lento=lentas.length?t(
 `Si baja lentamente, ${lentas.length===2?'dos':lentas.length} de los tres puntos seguirían sobre el máximo previo a los ${lentas[0].dias} días.`,
 `With a slow decline, ${lentas.length} of the three are still above after ${lentas[0].dias} days.`,
 `Com queda lenta, ${lentas.length} dos três seguem acima após ${lentas[0].dias} dias.`):'';
 const titulo=mn?t('¿Cuándo bajaría el manganeso en el agua?','When might manganese in water fall?','Quando o manganês na água pode diminuir?'):t('Sin fecha de recuperación para este parámetro.','No recovery date for this parameter.','Sem data de recuperação para este parâmetro.');
 const revision=fecha(R.plan_mma.primera_evaluacion_prevista_fin_de_mes);
 const estado=labels[ev.status(last)];
 const rango=t('Rango previo','Prior range','Faixa anterior')+' · '+conc(ev.lo).replace(' mg/L','')+'–'+conc(ev.hi);
 const muestra=`${namePt(point)} · ${full(last.t.slice(0,10))} · ${last.t.slice(11,16)}`;
 const detalle=mn&&point==='RM-LA'&&filas.find(r=>r.sitio===point).cruce===0&&ev.status(last)==='high'?t('La simulación empieza dentro del rango previo. La muestra de esa mañana aún lo superaba.','The simulation starts within the prior range. The morning sample was still above it.','A simulação começa na faixa anterior. A amostra da manhã ainda estava acima dela.'):ev.status(last)==='in'?t('Una sola medición en rango no confirma una recuperación sostenida.','A single reading in range cannot establish sustained recovery.','Uma só leitura na faixa anterior não confirma uma recuperação sustentada.'):'';
 const tabla=filas.map(r=>{
   const v=r.ev,selected=r.sitio===point;
   const fechaCruce=r.fecha?full(r.fecha):r.cruce===0?t('En rango al inicio','In range at start','Na faixa no início'):t('Sin cruce','No crossing','Sem cruzamento');
   return `<button type="button" data-punto="${r.sitio}" aria-pressed="${selected}"><span>${namePt(r.sitio)}</span><span>${conc(v.latest.valor)}</span><span>${mn?fechaCruce:v.status(v.latest)==='in'?t('En rango','In range','Na faixa'):v.status(v.latest)==='low'?t('Por debajo','Below','Abaixo'):t('Por encima','Above','Acima')}</span></button>`
 }).join('');
 const dias=new Set(filas.map(r=>r.ev.latest.t.slice(0,10)));
 const diaMedido=dias.size===1?' · '+full(last.t.slice(0,10)).replace(/ \d{4}$/,''):'';
 const cita=last.url?link(last.url,muestra):muestra;
 const pub=D.cifras_publicas;
 const dif=100*(pub.jm_obs3_mn/pub.jm_obs1_mn-1);
 const delta=dif.toLocaleString(t('es-CL','en-GB','pt-BR'),{maximumFractionDigits:1,signDisplay:'always'})+' %';
 const razon=pub.jm_obs_veces.toLocaleString(t('es-CL','en-GB','pt-BR'),{maximumFractionDigits:2});
 const local=mn&&point==='RM-LA'?`<p><strong>${t('Nuestro análisis','Our analysis','Nossa análise')} · ${delta}</strong> ${t(`entre las muestras del ${pub.jm_obs1_dia} y el ${pub.jm_obs3_dia} en Junta Molina. La última equivale a ${razon} veces la mediana de enero al 24 de noviembre.`,`between the ${pub.jm_obs1_dia} and ${pub.jm_obs3_dia} samples at Junta Molina. The last value is ${razon} times the median for January through November 24.`,`entre as amostras de ${pub.jm_obs1_dia} e ${pub.jm_obs3_dia} em Junta Molina. A última equivale a ${razon} vezes a mediana de janeiro até 24 de novembro.`)}</p>`:'';

 panel.innerHTML=`<div>${intro('reloj',t('Agua del río','River water','Água do rio')+' · '+param)}
 <h3>${titulo}</h3><p>${resumen} ${lento}</p>${local}
 <p class="resp-aviso">${link(R.fuentes[1].url,t('El MMA','MMA','O MMA'))} ${t('prevé su primera evaluación ambiental para fines de ','plans its first environmental assessment for late ','prevê a primeira avaliação ambiental para o fim de ')}${revision}. ${t('Es una evaluación, no una fecha de recuperación.','This is an assessment date, not a recovery deadline.','É uma avaliação, não uma data de recuperação.')}</p></div>
 <div class="resp-panel resp-list"><div class="resp-head"><span>${t('Punto','Site','Local')}</span><span>${t('Medido','Measured','Medido')+diaMedido}</span><span>${mn?t('Modelo central','Central model','Modelo central'):t('Rango previo','Prior range','Faixa anterior')}</span></div>${tabla}
 <div class="resp-obs" role="status"><strong>${cita}</strong> · ${estado}. ${rango}. ${detalle}</div></div>`;
 for(const btn of panel.querySelectorAll('button')){
   btn.onclick=()=>{
     const sel=$('#ec-point');
     sel.value=btn.dataset.punto;
     sel.dispatchEvent(new Event('change',{bubbles:true}));
     panel.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
   }
 }
}
window.Respuestas=Object.freeze({muestras,via,uso,plazos});
})();
