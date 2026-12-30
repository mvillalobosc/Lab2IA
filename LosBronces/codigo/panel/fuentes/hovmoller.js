// Distancia por el cauce y hora de Santiago. El reloj del mapa termina con la
// simulación. Las observaciones conservan sus minutos y su propio horizonte.
(()=>{
'use strict';
const $=s=>document.querySelector(s),M=window.mapaRio,D=window.__DATOS,caja=$('#hovmoller');
if(!M||!caja)return;
const t=(es,en,pt)=>({en,pt})[$('#idioma').value]||es;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const HORA=3600000,origen=Date.parse(M.datos()[0].t+'Z'),kmFin=M.puntos.at(-1).km;
// En este episodio no hay transición de horario. Usamos Z para mantener la hora
// publicada al cambiar la zona del navegador, no para convertirla a hora UTC.
const hLocal=s=>(Date.parse(s+'Z')-origen)/HORA;
const hModelo=hLocal(M.datos().at(-1).t);
let fecha,numero,par,x,y,ancho,alto,izq,arriba=12,abajo,inicio,fin,datos,visibles=[],cursor,desdeGrafico=false;
const hora=h=>fecha.format(origen+Math.round(h*HORA))+' · '+new Date(origen+Math.round(h*HORA)).toISOString().slice(11,16);
const unidad=()=>par==='ph'?'':' mg/L';
const valor=r=>(r.marca||'')+numero.format(r.v)+unidad();
const kmTxt=k=>'km '+numero.format(+k.toFixed(1));
const kmExacto=new Map([...D.mapa_puntos,...M.puntos].map(r=>[r.id,r.km]));
kmExacto.set('DGA-SENSOR',kmExacto.get('DGA-LA'));
// Cuando no hay km publicado, proyectamos la coordenada sobre el tramo más
// próximo del trazado del mapa. La ficha identifica estos km como aproximados.
function posicion({lat,lon}){
 if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
 const c=Math.cos(lat*Math.PI/180),rio=D.mapa_rio;
 let mejor=Infinity,km;
 for(let i=1;i<rio.length;i++){
  const a=rio[i-1],b=rio[i],u=(lon-a.lon)*c,v=lat-a.lat,dx=(b.lon-a.lon)*c,dy=b.lat-a.lat;
  const f=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
  const d=(u-f*dx)**2+(v-f*dy)**2;
  if(d<mejor){mejor=d;km=a.km+f*(b.km-a.km)}
 }
 return km
}
function observaciones(){
 const sitios=new Map(),lista=[];
 for(const m of window.Grilla.muestras){
  if(!['rio','sensor'].includes(m.sector)||!['mn','mn_inf','cu','so4','ph'].includes(m.param)||!m.t.includes('T'))continue;
  const h=hLocal(m.t);
  if(!Number.isFinite(h)||h<0||!Number.isFinite(m.v))continue;
  if(!sitios.has(m.punto))sitios.set(m.punto,kmExacto.get(m.punto)??posicion(m));
  const km=sitios.get(m.punto);
  if(!Number.isFinite(km)||km<0||km>kmFin)continue;
  const tipo=m.param==='mn_inf'?'inf':m.tipo==='sensor'?'sensor':m.fuente.startsWith('SNIFA ')?'sma':m.fuente.startsWith('DGA ')?'dga':'otro';
  lista.push({...m,h,km,tipo,aprox:!kmExacto.has(m.punto)})
 }
 return lista.sort((a,b)=>a.h-b.h||a.km-b.km)
}
const nombres=()=>({
 todos:t('Todas las mediciones','All observations','Todas as medições'),sma:'SMA · SNIFA',dga:t('Laboratorio DGA','DGA laboratory','Laboratório DGA'),
 sensor:t('Sensor DGA · preliminar','DGA sensor · preliminary','Sensor DGA · preliminar'),
 otro:t('Otras fuentes','Other sources','Outras fontes'),
 inf:t('Mn sin fracción indicada','Mn, fraction unspecified','Mn sem fração indicada')
});
const simbolo={sma:'●',dga:'■',sensor:'▪',otro:'▲',inf:'◇'};
const canvas=document.createElement('canvas'),svg=d3.select(caja).append('svg').attr('class','hov-svg').attr('aria-hidden','true');
canvas.setAttribute('aria-hidden','true');caja.prepend(canvas);
caja.setAttribute('translate','no');caja.setAttribute('role','slider');caja.tabIndex=0;
caja.setAttribute('aria-describedby','hov-ayuda');
const pista=document.createElement('div');pista.className='hov-pista';pista.hidden=true;pista.setAttribute('aria-hidden','true');caja.append(pista);
const ctrl=$('.hov-ctrl'),boton=ctrl.querySelector('button');
ctrl.setAttribute('translate','no');ctrl.classList.remove('lb-ctrl');
boton.insertAdjacentHTML('beforebegin','<label><span id="hov-lfuente"></span><select id="hov-fuente"></select></label><label><span id="hov-lperiodo"></span><select id="hov-periodo"></select></label>');
const fuente=$('#hov-fuente'),periodo=$('#hov-periodo'),selector=$('#hov-par');
caja.insertAdjacentHTML('afterend',`<div translate="no" class="hov-pie">
 <div id="hov-dato" role="status" aria-atomic="true"></div>
 <div class="hov-pasos"><button type="button" data-hov="-1"></button><button type="button" data-hov="1"></button><button type="button" data-hov="fin"></button></div>
 <p id="hov-ayuda"></p><details><summary></summary><p></p></details></div>`);
const limite=(h,a,b)=>Math.min(b,Math.max(a,h));
function opciones(el,pares){
 const previo=el.value;
 el.replaceChildren(...pares.map(([key,name])=>new Option(name,key)));
 if(pares.some(([k])=>k===previo))el.value=previo
}
function textos(reg){
 const etiqueta=t('Parámetro','Parameter','Parâmetro');
 selector.closest('label').firstChild.textContent=etiqueta+' ';selector.setAttribute('aria-label',etiqueta);
 const titulos={mn:t('Manganeso total','Total manganese','Manganês total'),cu:t('Cobre total','Total copper','Cobre total'),so4:t('Sulfato','Sulfate','Sulfato'),ph:'pH'};
 for(const o of selector.options)o.textContent=titulos[o.value];
 selector.value=par;boton.textContent=t('Volver al mapa','Back to map','Voltar ao mapa')+' →';
 $('#hov-lfuente').textContent=t('Registros','Observations','Registros');
 $('#hov-lperiodo').textContent=t('Período','Period','Período');
 opciones(periodo,[['todo',t('Todo el período','Full period','Todo o período')],['72',t('Últimas 72 horas','Last 72 hours','Últimas 72 horas')]]);
 const clases=Object.entries(nombres()).filter(([k])=>k==='todos'||reg.some(r=>r.tipo===k));
 opciones(fuente,clases);
 inicio=periodo.value==='todo'?0:Math.max(0,fin-72);
 visibles=reg.filter(r=>r.h>=inicio&&(fuente.value==='todos'||fuente.value===r.tipo));
 const ultima=visibles.at(-1);
 const sim=par==='ph'?t('pH medido, sin simulación','Measured pH only','pH medido, sem simulação'):
 t('Simulación hasta ','Simulation through ','Simulação até ')+hora(hModelo);
 const alcance=t('Última lectura','Last reading','Última leitura');
 const vacio=t('Sin mediciones con estos filtros','No readings match these filters','Sem medições com estes filtros');
 $('#hov-contexto').innerHTML=`<h3>${t('¿Qué se midió a lo largo del río?','What was measured along the river?','O que foi medido ao longo do rio?')}</h3>
 <div class="hov-cortes"><span>${sim}</span><span>${ultima?alcance+' · '+hora(ultima.h)+' · '+esc(ultima.lugar)+' · <b>'+esc(valor(ultima))+'</b>'+(ultima.tipo==='inf'?' · '+nombres().inf:''):vacio}</span></div>`;
 const E=window.ESCALA;
 const leyenda=clases.slice(1).filter(([k])=>visibles.some(r=>r.tipo===k)).map(([k,v])=>`<span><b aria-hidden="true">${simbolo[k]}</b> ${v}</span>`).join('');
 $('#hov-leyenda').innerHTML=`<div class="hov-rampa"><strong>${titulos[par]}${unidad()}</strong><div style="background:${E.gradiente(par)}"></div>
 <div>${E.marcas(par).map(m=>`<span style="left:${m.f*100}%">${numero.format(m.v)}</span>`).join('')}</div></div>
 <div class="hov-claves"><strong>${numero.format(visibles.length)} ${t('mediciones','observations','medições')}</strong>${leyenda}
 ${par==='ph'?'':`<span class="hov-muestra">${t('Fondo simulado','Simulated background','Fundo simulado')}</span>`}
 ${fin>hModelo?`<span class="hov-sin">${t('Sin estimación','No estimate','Sem estimativa')}</span>`:''}</div>`;
 $('.hov-pie [data-hov="-1"]').textContent='← '+t('Anterior','Previous','Anterior');
 $('.hov-pie [data-hov="1"]').textContent=t('Siguiente','Next','Próxima')+' →';
 $('.hov-pie [data-hov="fin"]').textContent=alcance;
 $('#hov-ayuda').textContent=t('Hora de Santiago. Elige una marca para ver su fuente. Las flechas ← → recorren horas y ↑ ↓ cambian de estación. La línea blanca sigue al mapa hasta el cierre de la simulación.',
 'Santiago time. Select a mark to see its source. Use ← → to change hours and ↑ ↓ to change sites. The white line follows the map until the simulation ends.',
 'Hora de Santiago. Escolha uma marca para ver a fonte. Use ← → para mudar a hora e ↑ ↓ para mudar a estação. A linha branca acompanha o mapa até o fim da simulação.');
 $('.hov-pie summary').textContent=t('Cómo leer el diagrama','How to read the chart','Como ler o diagrama');
 $('.hov-pie details p').textContent=t('El tiempo avanza a la derecha y la distancia desde la descarga aumenta hacia abajo. En el fondo simulado, las franjas más verticales muestran un avance más rápido. Las marcas usan la hora exacta de la toma. Los rombos sin relleno indican manganeso sin fracción identificada. Los signos < y > indican límites informados. Solo se muestran registros del cauce con hora y ubicación. El símbolo ≈ identifica distancias aproximadas sobre el trazado del mapa. Una zona sin marcas carece de medición.',
 'Time runs to the right and distance from the discharge increases downwards. Steeper bands on the simulated background show faster flow. Marks use the exact sampling time. Open diamonds indicate manganese with an unspecified fraction. Signs < and > indicate reporting limits. Only main-channel readings with both time and location are shown. The ≈ sign marks approximate distances along the mapped river. Areas without marks have no readings.',
 'O tempo avança para a direita e a distância desde o despejo aumenta para baixo. No fundo simulado, as faixas mais verticais indicam avanço mais rápido. As marcas usam a hora exata da coleta. Losangos vazados indicam manganês sem fração identificada. Os sinais < e > indicam limites informados. Apenas registros do leito principal com hora e local são exibidos. O símbolo ≈ identifica distâncias aproximadas ao longo do traçado do mapa. Uma área sem marcas não tem medições.');
 caja.setAttribute('aria-label',titulos[par]+' · '+t('Hora y distancia por el río','Time and distance along the river','Hora e distância ao longo do rio'));
 caja.setAttribute('aria-valuemin',Math.round(inicio*60));caja.setAttribute('aria-valuemax',Math.round(fin*60))
}
// Una columna por hora, centrada en la hora publicada. Nunca se invoca
// M.valor fuera de la serie ni se pintan minutos posteriores a su último dato.
const cache=new Map();
function fondo(){
 const dpr=window.devicePixelRatio||1;
 canvas.width=Math.round(ancho*dpr);canvas.height=Math.round(alto*dpr);
 canvas.style.width=ancho+'px';canvas.style.height=alto+'px';
 if(par==='ph'||inicio>=hModelo)return;
 if(!cache.has(par)){
  const serie=M.datos(),n=serie.length,filas=Math.ceil(kmFin*2)+1,tmp=document.createElement('canvas');
  tmp.width=n;tmp.height=filas;
  const img=new ImageData(n,filas);
  for(let i=0;i<n;i++)for(let j=0;j<filas;j++){
   const v=M.valor(serie[i].h,j*kmFin/(filas-1)),c=d3.rgb(M.tono(v)),pos=4*(j*n+i);
   if(v!=null)img.data.set([c.r,c.g,c.b,255],pos)
  }
  tmp.getContext('2d').putImageData(img,0,0);cache.set(par,tmp)
 }
 const g=canvas.getContext('2d'),tmp=cache.get(par);
 g.setTransform(dpr,0,0,dpr,0,0);
 g.drawImage(tmp,inicio+.5,.5,hModelo-inicio,tmp.height-1,izq,arriba,x(hModelo)-izq,abajo-arriba)
}
const pos=r=>[x(r.h),y(r.km)];
const fuenteTxt=r=>[nombres()[r.tipo],r.lab,r.fuente].filter((s,i,a)=>s&&a.indexOf(s)===i).join(' · ');
const sitio=r=>[r.lugar,(r.aprox?'≈ ':'')+kmTxt(r.km)].filter(Boolean).join(' · ');
function etiqueta(r){
 if(r.v!=null)return [hora(r.h),sitio(r),t('Medido','Measured','Medido')+' '+valor(r),fuenteTxt(r)].join(' · ');
 let texto=t('Sin estimación','No estimate','Sem estimativa');
 if(r.h<=hModelo&&par!=='ph'){
  const i=Math.round(r.h),v=M.valor(M.datos()[i].h,r.km);
  if(v!=null)texto=t('Simulado','Simulated','Simulado')+' '+valor({v:+v.toPrecision(4)})
 }
 return [hora(r.h),sitio(r),texto].join(' · ')
}
function lectura(r){
 cursor=r;
 const actual=r.v!=null?visibles.indexOf(r):d3.bisector(d=>d.h).right(visibles,r.h)-1;
 const anterior=r.v==null?d3.bisector(d=>d.h).left(visibles,r.h)-1:actual-1;
 const adelantar=$('[data-hov="1"]'),retroceder=$('[data-hov="-1"]');
 retroceder.disabled=anterior<0;retroceder.dataset.pos=anterior;
 adelantar.disabled=actual+1>=visibles.length;adelantar.dataset.pos=actual+1;
 $('[data-hov="fin"]').disabled=!visibles.length;
 const fuera=r.h>hModelo;
 const leido=etiqueta(r);
 const aviso=fuera&&r.v!=null?t('Sin estimación','No estimate','Sem estimativa'):'';
 const enlace=/^https?:\/\//.test(r.url)?` <a target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">${t('Fuente','Source','Fonte')}</a>`:'';
 $('#hov-dato').innerHTML=`<b>${esc(leido.split(' · ').slice(0,2).join(' · '))}</b> · ${esc(leido.split(' · ').slice(2).join(' · '))}${aviso?' · '+aviso:''}${enlace}`;
 caja.setAttribute('aria-valuenow',Math.round(r.h*60));caja.setAttribute('aria-valuetext',leido+' '+aviso);
 const [px,py]=pos(r);
 svg.select('.hov-foco').attr('cx',px).attr('cy',py).attr('visibility',r.h>=inicio?'visible':'hidden')
}
function marcar(i){
 svg.select('.hov-ahora').attr('x1',x(i)).attr('x2',x(i)).attr('visibility',i>=inicio?'visible':'hidden')
}
function elegir(r){
 // Una medición se lee en su minuto real. El mapa solo admite horas enteras.
 if(r.h<=hModelo){
  if(r.v==null)r={...r,h:Math.max(Math.ceil(inicio),Math.round(r.h))};
  desdeGrafico=true;
  try{M.ir(Math.round(r.h))}finally{desdeGrafico=false}
 }
 lectura(r)
}
function dibujar(){
 ancho=caja.clientWidth;if(ancho<140||!window.Grilla)return;
 const lang=t('es-CL','en-GB','pt-BR');
 fecha=new Intl.DateTimeFormat(lang,{day:'numeric',month:'short',timeZone:'UTC'});
 numero=new Intl.NumberFormat(lang,{maximumFractionDigits:6});
 datos??=observaciones();
 fin=Math.max(hModelo,datos.at(-1)?.h||0);
 const cambio=par!==M.par();par=M.par();
 if(cambio)fuente.value='todos';
 textos(datos.filter(r=>r.param===par||(par==='mn'&&r.param==='mn_inf')));
 const movil=ancho<620;
 izq=movil?80:155;alto=movil?336:405;abajo=alto-36;
 const der=ancho-12;
 x=d3.scaleLinear([inicio,fin],[izq,der]);y=d3.scaleLinear([0,kmFin],[arriba,abajo]);
 caja.style.height=alto+'px';pista.hidden=true;
 fondo();
 svg.attr('width',ancho).attr('height',alto).attr('viewBox',[0,0,ancho,alto]).selectAll('*').remove();
 if(fin>hModelo){
  const borde=x(Math.max(inicio,hModelo));
  const rayas=svg.append('defs').append('pattern').attr('id','hov-rayas').attr('patternUnits','userSpaceOnUse').attr('width',7).attr('height',7);
  rayas.append('path').attr('d','M0 7L7 0').attr('stroke','#83a1ad').attr('stroke-width',1).attr('opacity',.68);
  svg.append('rect').attr('class','hov-cola').attr('x',borde).attr('y',arriba).attr('width',der-borde).attr('height',abajo-arriba).attr('fill','url(#hov-rayas)');
  svg.append('line').attr('x1',borde).attr('x2',borde).attr('y1',arriba).attr('y2',abajo).attr('stroke','#345d6b').attr('stroke-dasharray','4 3')
 }
 const rotulos=new Map([['SF-VTO','Ortiga'],['RM-LA','Molina'],['DGA-LA','Almendros'],['PFA','Santiago'],['MAI','Maipo'],['CAB','Cabimbao'],['MAR','Llolleo']]);
 const puntos=svg.append('g').attr('class','hov-puntos');
 let previo=-30;
 for(const p of M.puntos){
  const yy=y(p.km),nombre=rotulos.get(p.id);
  puntos.append('line').attr('x1',izq).attr('x2',der).attr('y1',yy).attr('y2',yy).attr('stroke',par==='ph'?'#72959f':'white').attr('opacity',nombre?.65:.3).attr('stroke-dasharray',nombre?'':'3 3');
  if(!nombre)continue;
  previo=Math.max(yy,previo+15);
  puntos.append('text').attr('x',izq-7).attr('y',previo).attr('dy','.32em').attr('text-anchor','end').text(movil?nombre:p.name.replace(' · mar',''));
  if(!movil)puntos.append('text').attr('x',5).attr('y',previo).attr('dy','.32em').text(numero.format(Math.round(p.km)))
 }
 const eje=svg.append('g').attr('class','hov-eje');
 // Rótulos interiores a medianoche o en horas completas.
 const paso=[3,6,12,24,48,72,96,120,168,240,360].find(p=>x(inicio+p)-izq>=73)||720;
 const marcas=[inicio];
 for(let h=Math.ceil((origen/HORA+inicio)/paso)*paso-origen/HORA;h<fin;h+=paso){
  if(x(h)-izq>76&&der-x(h)>76)marcas.push(h)
 }
 marcas.push(fin);
 for(const h of marcas){
  const px=x(h);
  eje.append('line').attr('x1',px).attr('x2',px).attr('y1',abajo).attr('y2',abajo+5).attr('stroke','#74919c');
  const lab=eje.append('text').attr('x',px).attr('y',abajo+17).attr('text-anchor',h===inicio?'start':h===fin?'end':'middle');
  const [d,horaTxt]=hora(h).split(' · ');
  lab.text(d);lab.append('tspan').attr('x',px).attr('dy',13).text(horaTxt)
 }
 eje.append('text').attr('x',5).attr('y',abajo+18).text('km ↓');
 svg.append('line').attr('class','hov-ahora').attr('y1',arriba).attr('y2',abajo);
 const capa=svg.append('g').attr('class','hov-registros');
 const rad=movil?3:4;
 for(const r of visibles){
  const [px,py]=pos(r),sensor=r.tipo==='sensor',dga=r.tipo==='dga',lado=sensor?3:rad*1.85;
  const elemento=sensor||dga?capa.append('rect').attr('width',lado).attr('height',lado).attr('x',px-lado/2).attr('y',py-lado/2):
   r.tipo==='sma'?capa.append('circle').attr('r',rad).attr('cx',px).attr('cy',py):
   capa.append('path').attr('transform',`translate(${px},${py})`).attr('d',r.tipo==='inf'?'M0 -6L5 0L0 6L-5 0Z':'M0 -5L5 4H-5Z');
  elemento.attr('class','hov-med hov-'+r.tipo).attr('data-hora',r.t).attr('fill',r.tipo==='inf'||r.marca?'white':M.tono(r.v));
 }
 svg.append('circle').attr('class','hov-foco').attr('r',7).attr('fill','none');
 const arbol=d3.quadtree(visibles,r=>x(r.h),r=>y(r.km));
 function buscar(px,py){
  const cercano=arbol.find(px,py,movil?9:6);
  const h=x.invert(px);
  if(cercano&&(h<=hModelo)===(cercano.h<=hModelo))return cercano;
  return {h:limite(h>hModelo?Math.ceil(h):Math.round(h),Math.ceil(inicio),fin),km:y.invert(py)}
 }
 svg.append('rect').attr('class','hov-zona').attr('x',izq).attr('y',arriba).attr('width',der-izq).attr('height',abajo-arriba).attr('fill','transparent').style('cursor','crosshair')
  .on('click',e=>{pista.hidden=true;elegir(buscar(...d3.pointer(e)))})
  .on('mousemove',e=>{
   const [px,py]=d3.pointer(e);
   pista.textContent=etiqueta(buscar(px,py));pista.hidden=false;
   pista.style.left=limite(px+10,0,ancho-pista.offsetWidth)+'px';pista.style.top=(py>alto/2?py-pista.offsetHeight-10:py+12)+'px'
  }).on('mouseleave',()=>{pista.hidden=true});
 marcar(M.paso());
 if(cambio||!cursor||cursor.h<inicio||(cursor.v!=null&&!visibles.includes(cursor))){
  cursor=visibles.at(-1)||{h:Math.max(Math.ceil(inicio),M.paso()),km:M.puntos[0].km}
 }
 lectura(cursor)
}
for(const boton of document.querySelectorAll('[data-hov]'))boton.addEventListener('click',()=>{
 const r=boton.dataset.hov==='fin'?visibles.at(-1):visibles[Number(boton.dataset.pos)];
 if(r)elegir(r)
});
caja.addEventListener('keydown',e=>{
 if(!cursor||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){pista.hidden=true;return}
 const {h,km}=cursor;
 const horas={Home:inicio,End:fin,ArrowLeft:Math.ceil(h)-1,ArrowRight:Math.floor(h)+1,PageUp:h-24,PageDown:h+24};
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  const p=e.key==='ArrowDown'?M.puntos.find(p=>p.km>km):M.puntos.findLast(p=>p.km<km);
  if(p)elegir({h,km:p.km,lugar:p.name})
 }else if(Object.hasOwn(horas,e.key))elegir({h:limite(horas[e.key],inicio,fin),km,lugar:cursor.lugar});
 else return;
 e.preventDefault()
});
window.diagramaKmT={dibujar,hora(i){
 if(desdeGrafico){marcar(i);return}
 if(!caja.clientWidth){cursor=null;return}
 if(par!==M.par()){dibujar();return}
 marcar(i);
 if(i>=inicio)lectura({h:i,km:cursor?.km??0,lugar:cursor?.lugar})
}};
for(const el of [fuente,periodo])el.addEventListener('change',()=>{cursor=null;dibujar()});
selector.addEventListener('change',()=>{
 const s=$('#par-vista');s.value=selector.value;s.dispatchEvent(new Event('change'));
 if(par!==M.par())dibujar()
});
$('#idioma').addEventListener('change',()=>requestAnimationFrame(dibujar));
new ResizeObserver(()=>{if(caja.clientWidth&&(!cursor||ancho!==caja.clientWidth))dibujar()}).observe(caja);
})();
