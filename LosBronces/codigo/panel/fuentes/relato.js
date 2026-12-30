// #151 y #152. Solo cifras publicadas y series del panel, sin alterar la simulación.
(()=>{
'use strict';
const archivo=/*HISTORIAL_CALIBRACIONES*/[];
const lang=document.getElementById('idioma'),D=window.__DATOS;
const t=(es,en,pt)=>({es,en,pt})[lang.value]||es;
const local=()=>t('es-CL','en-GB','pt-BR');
const formato=(x,d=0)=>Number(x).toLocaleString(local(),{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'}).replace(/^-/, '−');
const fecha=(iso,year=true)=>Intl.DateTimeFormat(local(),{day:'numeric',month:'short',year:year?'numeric':undefined,timeZone:'UTC'}).format(new Date(iso.slice(0,10)+'T12:00Z'));
const filas=Object.fromEntries(D.resumen.map(x=>[x.id,x]));
const num=(k,d)=>formato(filas[k].valor,d);
const rango=(r,d=0)=>formato(r.lo,d)+'–'+formato(r.hi,d)+' '+r.unidad;
const ic=id=>`<svg class="ico" aria-hidden="true"><use href="#ic-${id}"/></svg>`;

// El selector compara publicaciones consecutivas, no experimentos de trabajo.
let corte=archivo.length-1;
const sello=r=>r.fecha?fecha(r.fecha)+' · '+r.fecha.slice(11,16)+' · '+r.serie:t('Cálculo local','Local run','Cálculo local');
const origen=r=>r.commit?`<a target="_blank" rel="noopener noreferrer" href="https://github.com/miguelcarcamov/mapocho_sim/blob/${r.commit}/data/calibracion.json">${sello(r)} ↗</a>`:sello(r);
const rotulos=()=>({
 mn_desc:t('Manganeso descargado','Manganese released','Manganês descarregado'),
 mn_mar:t('Manganeso al mar','Manganese reaching the sea','Manganês que chega ao mar'),
 cu_mar:t('Cobre al mar','Copper reaching the sea','Cobre que chega ao mar')
});
function explicacion(r){
 const codigo=r.commit?.slice(0,7);
 const causas={
 '574dfec':t('E7 amplió el período simulado con nuevas muestras de la SMA y caudales de la DGA. También ajustó el aporte residual tras el cese de la descarga principal.',
 'E7 extended the simulation with new SMA samples and DGA flows and adjusted the residual input after the main discharge stopped.',
 'A E7 ampliou a simulação com novas amostras da SMA e vazões da DGA. Também ajustou o aporte residual após a descarga principal.'),
 '5e7689c':t('E6 incorporó mediciones de canales y ajustó cuándo terminó un bloque de descarga.','E6 added canal samples and estimated when a discharge interval ended.','A E6 incorporou amostras dos canais e ajustou o término de um período de descarga.'),
 'e4263f6':t('Se extendió la ventana del modelo con nuevos caudales. Se mantuvo la calibración E4.','The model window was extended with new flow data. E4 was retained.','A janela do modelo foi ampliada com novas vazões. A calibração E4 foi mantida.'),
 '81f9b0d':t('Se actualizaron el período simulado y los ajustes aguas abajo de Los Almendros.','The simulation window and adjustments downstream of Los Almendros changed.','Foram atualizados o período simulado e os ajustes a jusante de Los Almendros.'),
 'd873c3c':t('Se corrigió cómo se calcula el cobre de fondo en el río.','The background copper calculation in the river was corrected.','Corrigiu-se o cálculo do cobre de fundo no rio.'),
 '17ca585':t('Se adoptó E4 con muestreo anidado y caudales diarios en lugar de la calibración GLUE.','E4 introduced nested sampling and daily flows, replacing GLUE.','A E4 adotou amostragem aninhada e vazões diárias em lugar da calibração GLUE.'),
 '56c3d08':t('Se amplió la ventana con nuevos balances y muestras.','New balances and samples extended the time window.','A janela foi ampliada com novos balanços e amostras.'),
 '2cd3b0b':t('Se revisó el cálculo de la descarga.','The discharge calculation was revised.','O cálculo da descarga foi revisto.'),
 '34bf202':t('Se incorporó la mezcla incompleta en Junta Molina.','Incomplete mixing at Junta Molina was incorporated.','Foi incorporada a mistura incompleta em Junta Molina.'),
 '3ed57f1':t('El sulfato se incorporó como trazador de la dilución.','Sulfate was added as a dilution tracer.','O sulfato foi incorporado como traçador de diluição.'),
 'f3ca8cb':t('Se ajustaron la carga en Los Almendros y la composición de la descarga.','The load at Los Almendros and the composition of the discharge were adjusted.','Foram ajustadas a carga em Los Almendros e a composição da descarga.'),
 'ec96674':t('Se incorporó el segundo derrame.','The second spill was added.','Foi incorporado o segundo derrame.'),
 '1c1c031':t('Se incorporó el caudal del San Francisco que mide la DGA.','The DGA flow data for San Francisco were added.','Foi incorporada a vazão do San Francisco medida pela DGA.'),
 '3bd0eb0':t('Se incorporaron datos de la DGA en Los Almendros.','DGA data from Los Almendros were added.','Foram incorporados dados da DGA em Los Almendros.')
 };
 return causas[codigo]||t('Comparación con la revisión anterior.','Comparison with the previous revision.','Comparação com a revisão anterior.');
}
function historial(){
 const h=document.getElementById('historial-cifras');
 if(!h||archivo.length<2)return;
 h.setAttribute('translate','no');
 h.innerHTML=`<div class="hc-titulo"><h4>${t('Qué ha cambiado','What changed','O que mudou')}</h4>
 <label>${t('Revisión','Revision','Revisão')}
 <select>${archivo.map((r,i)=>i?`<option value="${i}" ${corte===i?'selected':''}>${sello(r)}</option>`:'').reverse().join('')}</select></label></div>
 <div class="hc-resultados" aria-live="polite" aria-atomic="true"></div>
 <p class="hc-nota">${t('Las cifras son estimaciones acumuladas en toneladas. Cada rango va del percentil 5 al 95. La diferencia compara medianas sin redondear. También pueden cambiar el período simulado y los datos de entrada. Las horas corresponden a Santiago.',
 'These estimates are cumulative tonnes. Ranges span the 5th to 95th percentiles. Differences use unrounded medians. Simulation periods and input data may also differ. Times are local to Santiago.',
 'As cifras são estimativas acumuladas em toneladas. Os intervalos vão do percentil 5 ao 95. A diferença compara medianas sem arredondamento. O período simulado e os dados de entrada também podem variar. Horário de Santiago.')}</p>`;
 const select=h.querySelector('select');
 select.onchange=()=>{corte=Number(select.value);comparar()};
 function comparar(){
  const a=archivo[corte-1],b=archivo[corte];
  const antes=t('Antes','Before','Antes'),ahora=t('Después','After','Depois'),dif=t('Cambio','Change','Variação');
  const trazado=(r,max,etiqueta)=>`<div class="hc-col"><small>${etiqueta}</small><b>${formato(r.valor,2)} t</b><span>${rango(r,2)}</span>
   <i aria-hidden="true"><i style="left:${100*r.lo/max}%;width:${100*(r.hi-r.lo)/max}%"></i><b style="left:${100*r.valor/max}%"></b></i></div>`;
  h.querySelector('.hc-resultados').innerHTML=`<p>${explicacion(b)}</p>
   <div class="hc-fuentes">${origen(a)} <span aria-hidden="true">→</span> ${origen(b)}</div>
   ${Object.entries(rotulos()).map(([k,titulo])=>{
     const escala=Math.max(a[k].hi,b[k].hi),delta=b[k].cambio;
     const cambio=Math.abs(delta)<.005?(delta===0?'0':'< 0,01'.replace(',',lang.value==='en'?'.':',')):(delta>0?'+':'')+formato(delta,2);
     return `<div class="hc-fila"><strong>${titulo}</strong>${trazado(a[k],escala,antes)}${trazado(b[k],escala,ahora)}<div class="hc-delta"><small>${dif}</small><b>${cambio} t</b></div></div>`;
   }).join('')}`
 }
 comparar();
}

// Recorrido de lectura. El paisaje es ilustrativo. Las cifras y fechas salen de los datos.
const dlg=document.createElement('dialog');
dlg.id='relato';dlg.setAttribute('translate','no');dlg.setAttribute('aria-labelledby','rl-titulo');
document.querySelector('.lb').append(dlg);
const paisaje=()=>`<svg viewBox="0 0 680 118" width="680" height="118" preserveAspectRatio="xMidYMax slice" aria-hidden="true" class="rl-paisaje">
 <defs><linearGradient id="rl-cielo" x2="1" y2=".45"><stop stop-color="#ffddab"/><stop offset=".6" stop-color="#f9ebcf"/><stop offset="1" stop-color="#b7d9df"/></linearGradient>
 <linearGradient id="rl-agua" x2="1" y2=".1"><stop stop-color="#7eddd4"/><stop offset="1" stop-color="#227d99"/></linearGradient></defs>
 <path fill="url(#rl-cielo)" d="M0 0H680V118H0Z"/><circle fill="#ffffdf" cx="184" cy="48" r="32"/>
 <path fill="#a6b6b2" d="M0 58L73 42L180 80L238 34L273 62L293 52L345 85L398 60L425 65L445 57L488 80L524 73L583 92L680 96V118H0Z"/>
 <path fill="#668991" d="M0 19L36 42L90 6L131 39L145 34L206 80L257 61L323 91L390 85L475 97H0Z"/>
 <path fill="#fff9e8" d="M53 31L90 6L131 39L111 32L105 37L83 21L78 28L74 22ZM214 53L238 34L256 49L240 44L236 47L232 43Z"/>
 <path fill="#3d6970" d="M0 13L51 52L81 33L133 68L154 59L230 98H0Z"/>
 <path fill="#e2b574" d="M0 49L58 68L93 60L172 85L262 74L307 87L371 80L449 90L545 87L615 111L0 117Z"/>
 <path fill="#408581" d="M0 70L71 64L135 87L201 83L233 91L326 89L372 82L468 95L499 90L554 98V118H0Z"/>
 <path fill="#396976" d="M284 93V76H301V86H311V64H324V85H332V79H343V88H355V72H364V58H370V87H382V80H392V95Z"/>
 <path fill="#bfd6ce" d="M315 68H320V82H315ZM359 76H364V86H359ZM288 79H295V82H288Z"/>
 <path fill="#1e5157" d="M0 69Q120 100 225 91C337 80 474 111 533 107V118H0Z"/>
 <path fill="url(#rl-agua)" d="M93 63Q95 79 180 84C312 93 148 90 276 96C380 105 462 97 499 102L523 99L537 90H680V118H343C375 107 303 107 238 101C150 92 301 94 166 86Q98 81 93 63"/>
 <path fill="none" stroke="#f8f6d8" stroke-width="1.6" stroke-linecap="round" d="M413 111h48m28-4h9m30-9h76m-14 4h50m-22 8h45m-107 2h27m-65-2h13"/>
 <path fill="none" stroke="#36626c" stroke-width="2" stroke-linecap="round" d="M497 42q5-2 10 3q6-7 13-5m7 17q4-2 7 2q5-5 11-4m39-34q5-1 8 3q6-6 11-5"/>
 </svg>`;
function capitulos(){
 const inicio=fecha(D.cronologia[0].fecha),balance=fecha(D.cronologia[1].fecha,false)+' – '+fecha(D.cortes[0].fin_balance,false);
 const intervalo=k=>t('Rango estimado','Estimated range','Intervalo estimado')+' · '+rango(filas[k]);
 return [
 ['pin',inicio,t('¿Dónde comenzó el derrame?','Where did the spill start?','Onde começou o derramamento?'),
  t('Un corte eléctrico detuvo las bombas en Los Bronces. La solución ácida que se usa para extraer cobre rebalsó hacia el estero San Francisco. Más tarde, la empresa también descargó agua neutralizada.',
    'A power outage stopped the pumps at Los Bronces. Acidic solution used to extract copper overflowed into San Francisco creek. The company later also released neutralised water.',
    'Uma falha elétrica parou as bombas em Los Bronces. A solução ácida utilizada para extrair cobre transbordou para o córrego San Francisco. Mais tarde, a empresa também despejou água neutralizada.'),
  num('km_total',1)+' km',t('de cauce hasta Llolleo','of river to Llolleo','de curso de água até Llolleo'),
  'San Francisco → Mapocho → Maipo → Llolleo','datos-crono',t('Ver cronología','See timeline','Ver cronologia')],
 ['tanque',t('Balance de la empresa','Company balance','Balanço da empresa'),
  t('¿Cuánta agua se descargó?','How much water was released?','Quanta água foi descarregada?'),
  t('El balance no cubre el primer derrame. Para el período inicial fuera del balance, el modelo estima un aporte de','The balance excludes the first spill. For that early period, the model estimates an input of','O balanço não abrange o primeiro derramamento. Para esse período inicial, o modelo estima um aporte de')+
   ' '+num('vol_no_informada_med')+' m³ ('+rango(filas.vol_no_informada_med)+').',
  num('vol_informado')+' m³',t('informados por la empresa','reported by the company','informados pela empresa'),balance,
  'datos-descarga',t('Revisar la descarga','Review the discharge','Revisar a descarga')],
 ['matraz',t('Muestras de laboratorio','Laboratory samples','Amostras de laboratório'),
  t('¿Qué se midió en Junta Molina?','What was measured at Junta Molina?','O que foi medido em Junta Molina?'),
  t(`Antes del derrame, la mediana de manganeso total era de ${num('jm_prev_med',2)} mg/L en ${num('jm_prev_n')} muestras. El máximo posterior fue unas ${num('jm_max_veces')} veces esa mediana.`,
    `Before the spill, median total manganese was ${num('jm_prev_med',2)} mg/L across ${num('jm_prev_n')} samples. The subsequent peak was about ${num('jm_max_veces')} times that median.`,
    `Antes do derramamento, a mediana de manganês total foi de ${num('jm_prev_med',2)} mg/L em ${num('jm_prev_n')} amostras. O pico posterior foi cerca de ${num('jm_max_veces')} vezes essa mediana.`),
  num('mn_max_rmla',2)+' mg/L',t('máximo de manganeso total','peak total manganese','máximo de manganês total'),
  t('Máximo observado en','Highest result in','Máximo observado em')+' '+num('jm_ev_n')+' '+t('muestras desde el','samples since','amostras desde')+' '+inicio,
  'datos-historico',t('Ver las muestras','See samples','Ver amostras')],
 ['reloj',t('Transporte simulado','Simulated transport','Transporte simulado'),
  t('¿Cuánto demoró en bajar?','How long did it take?','Quanto tempo levou para chegar?'),
  t(`Desde Túnel Ortiga, el primer frente de agua habría tardado unas ${num('viaje_jm_h')} horas en llegar a Junta Molina. Los afluentes aportaron agua y diluyeron el manganeso en el camino al mar.`,
    `From Túnel Ortiga, the first surge would have taken about ${num('viaje_jm_h')} hours to reach Junta Molina. Tributaries added water and diluted the manganese on the way to the sea.`,
    `A partir de Túnel Ortiga, a primeira frente de água teria levado cerca de ${num('viaje_jm_h')} horas até Junta Molina. Afluentes acrescentaram água e diluíram o manganês no trajeto até o mar.`),
  '≈ '+num('viaje_mar_h')+' h','Túnel Ortiga → Llolleo',
  t('Simulación representativa. Sin intervalo de tiempo publicado.','Representative simulation. No time interval was published.','Simulação representativa. Sem intervalo de tempo publicado.'),
  'km-tiempo',t('Seguir el recorrido','Follow the route','Acompanhar o trajeto')],
 ['ola',t('Estimación del modelo','Model estimate','Estimativa do modelo'),
  t('¿Qué llegó al mar?','What reached the sea?','O que chegou ao mar?'),
  t('El modelo suma el manganeso que habría cruzado la desembocadura por encima del aporte natural del río. La concentración en cada playa depende de las corrientes y de la mezcla con agua de mar.',
    'The model adds up the manganese reaching the river mouth above its natural background. Concentrations at each beach depend on currents and mixing with seawater.',
    'O modelo soma o manganês que teria atravessado a foz acima do aporte natural do rio. A concentração em cada praia depende das correntes e da mistura com a água do mar.'),
  num('mn_mar_med')+' t',t('de manganeso hasta el','of manganese up to','de manganês até')+' '+fecha(D.cortes[0].fin_mapa),intervalo('mn_mar_med'),
  'mar',t('Explorar la costa','Explore the coast','Explorar o litoral')],
 ['lupa',t('Límites del estudio','Study limits','Limites do estudo'),
  t('¿Qué falta por saber?','What remains unknown?','O que ainda não sabemos?'),
  t('Las muestras cubren lugares y horas concretos. Para saber si una especie sufrió daños hay que examinarla en terreno y conocer cuánto duró la exposición.',
    'Samples cover specific places and times. Establishing harm to a species requires field observations and information on exposure duration.',
    'As amostras cobrem locais e horários específicos. Para saber se uma espécie sofreu danos, é preciso examiná-la em campo e conhecer a duração da exposição.'),
  t('Efectos en la fauna','Effects on wildlife','Efeitos na fauna'),
  t('Las estimaciones orientan nuevos muestreos.','Estimates help guide further sampling.','As estimativas orientam novas coletas.'),
  t('Consulta a la autoridad para decisiones de consumo, baño o riego.','Follow official guidance for drinking, swimming and irrigation.','Consulte as autoridades para decisões de consumo, banho ou irrigação.'),
  'met-danos',t('Ver limitaciones','See limitations','Ver limitações')]
 ];
}
let pagina=0;
function pintar(){
 const c=capitulos(),[icono,etiqueta,titulo,texto,valor,leyenda,nota,id,detalle]=c[pagina];
 const anterior=t('Anterior','Back','Anterior'),sig=pagina===c.length-1?t('Finalizar','Finish','Concluir'):t('Siguiente','Next','Próximo');
 const paso=t('Paso','Step','Passo'),cerrar=t('Cerrar','Close','Fechar');
 dlg.innerHTML=`<div class="rl-caja">
 <div class="rl-barra"><b>Mapocho / Maipo</b><div>${window.VistaCompartida?`<button type="button" class="rl-compartir">${t('Compartir','Share','Compartilhar')}</button>`:''}<button class="rl-cerrar" type="button" aria-label="${cerrar}">×</button></div></div>
 ${paisaje()}
 <div class="rl-contenido">
 <div class="rl-indice"><span>${paso} ${pagina+1} / ${c.length}</span><div>${c.map((p,i)=>`<button class="rl-punto" type="button" data-capitulo="${i}" aria-current="${i===pagina?'step':'false'}" aria-label="${paso} ${i+1} · ${p[2]}"></button>`).join('')}</div></div>
 <div class="rl-etiqueta">${ic(icono)}${etiqueta}</div>
 <h2 id="rl-titulo" tabindex="-1" autofocus>${titulo}</h2>
 <p>${texto}</p>
 <div class="rl-cifra"><strong>${valor}</strong><span>${leyenda}</span><small>${nota}</small></div>
 <button type="button" class="rl-detalle">${detalle} ${ic('arrow')}</button>
 <div class="rl-pie"><button type="button" class="rl-antes" ${pagina?'':'disabled'}>${ic('back')} ${anterior}</button>
 <button type="button" class="rl-sigue">${sig} ${ic('next')}</button></div>
 </div></div>`;
 dlg.querySelector('.rl-sigue').onclick=()=>pagina+1<c.length?ir(pagina+1):dlg.close();
 dlg.querySelector('.rl-antes').onclick=()=>ir(pagina-1);
 dlg.querySelector('.rl-cerrar').onclick=()=>dlg.close();
 const compartir=dlg.querySelector('.rl-compartir');
 if(compartir)compartir.onclick=()=>window.VistaCompartida.abrir();
 dlg.querySelectorAll('[data-capitulo]').forEach(b=>b.onclick=()=>ir(+b.dataset.capitulo));
 dlg.querySelector('.rl-detalle').onclick=()=>{
   dlg.close();
   window.panelNavigate(id,true,true);
   const destino=document.getElementById(id);
   if(destino){destino.tabIndex=-1;destino.focus({preventScroll:true})}
   mostrarRetorno(destino);
 };
}
const retorno=document.createElement('button');
retorno.className='rl-volver';retorno.type='button';retorno.setAttribute('translate','no');
function mostrarRetorno(destino){
 retorno.innerHTML=ic('back')+' '+t('Volver al recorrido','Resume tour','Voltar ao roteiro')+' · '+(pagina+1)+' / '+capitulos().length;
 destino?.prepend(retorno);
 retorno.onclick=()=>abrir(pagina+1);
}
document.addEventListener('panel-route',()=>retorno.remove());
function anunciar(){document.dispatchEvent(new Event('relato-paso'))}
function ir(i){
 if(i<0||i>=capitulos().length)return;
 pagina=i;pintar();dlg.scrollTop=0;
 dlg.querySelector('h2').focus({preventScroll:true});anunciar();
}
function abrir(paso=1){
 pagina=Math.max(0, Math.min(capitulos().length-1,Math.floor(Number(paso)||1)-1));
 pintar();if(!dlg.open)dlg.showModal();
 dlg.scrollTop=0;dlg.querySelector('h2').focus({preventScroll:true});anunciar();
}
dlg.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();ir(pagina+(e.key==='ArrowRight'?1:-1))}
};
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',anunciar);
lang.addEventListener('change',()=>{historial();if(dlg.open)pintar();if(retorno.isConnected)mostrarRetorno(retorno.parentElement)});
window.Relato=Object.freeze({abrir,paso:()=>dlg.open?pagina+1:0});
historial();
})();
