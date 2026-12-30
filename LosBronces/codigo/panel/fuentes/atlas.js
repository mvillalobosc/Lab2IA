// Fondos cartográficos locales. Solo cambia la imagen de fondo, nunca el estado de la simulación.
(()=>{
'use strict';
const $=s=>document.querySelector(s),lang=$('#idioma');
const t=(es,en,pt)=>({en,pt})[lang.value]||es;
const mapas={relieve:'assets/relieve.webp',claro:'assets/claro.webp',noche:'assets/noche.webp',original:$('#cuenca .basemap').getAttribute('src')};
const titulos=()=>({auto:t('Automático','Automatic','Automático'),relieve:t('Relieve','Terrain','Relevo'),claro:t('Claro','Light','Claro'),noche:t('Noche','Night','Noite'),original:t('Original','Original','Original')});
const crear=(tag,clase,padre)=>{
 const el=document.createElement(tag);el.className=clase;el.setAttribute('translate','no');
 if(tag==='button')el.type='button';padre.append(el);return el;
};
const icono=k=>window.LB.icono(k,'ico');
let activo='auto';
// Un fondo elegido en otra apertura no debe dejar fijo el reloj de este mapa.
const paneles=new Map();
function cerrar(){
 for(const {btn,menu} of paneles.values()){btn.setAttribute('aria-expanded','false');menu.hidden=true}
}
// Efecto visual para Santiago a fines de noviembre y en diciembre, en hora local.
// Referencia aproximada: tiempochile.cl/sol/?ciudad=santiago&fecha=2026-11-24
// y timeanddate.com/sun/chile/santiago?month=12. No interviene en el modelo.
function oscuridad(h){
 if(h==null)return 0; // Un escenario hipotético solo tiene tiempo transcurrido.
 const x=Math.max(0,Math.min(1,h<12?(7.5-h)/2:(h-19.75)/2));
 return x*x*(3-2*x);
}
function iluminar(p){
 const {mapa,noche,btn,menu,hora,salto}=p;
 const auto=activo==='auto',peso=auto?oscuridad(hora):0;
 const fondo=auto?(peso>=.5?'noche':'claro'):activo;
 mapa.dataset.atlas=fondo;
 if(mapa.id==='cuenca')document.documentElement.style.setProperty('--atlas-noche',String(peso));
 noche.hidden=!auto;
 noche.style.opacity=peso;
 btn.dataset.luz=auto?fondo:'';
 const nombres=titulos();
 const leyenda=hora==null?t('Sin hora local · Claro','No local time · Light','Sem hora local · Claro')
    :t('Según la hora del mapa','Follows map time','Pelo horário do mapa');
 menu.querySelector('small').textContent=leyenda;
 const fase=hora==null?leyenda:peso>0&&peso<1
    ?(hora<12?t('Amanecer','Dawn','Amanhecer'):t('Atardecer','Dusk','Entardecer')):nombres[fondo];
 const nocheActiva=fondo==='noche',dia=t('Día','Day','Dia');
 const saltarADia=hora!=null&&peso>=.5;
 const destino=hora==null?null:saltoHorario(p,saltarADia);
 btn.querySelector('span').textContent=auto?'Auto · '+(hora==null?nombres.claro:nocheActiva?nombres.noche:dia):nombres[activo]+' · '+t('Fijo','Fixed','Fixo');
 salto.hidden=auto&&!destino;
 salto.dataset.destino=auto?(saltarADia?'dia':'noche'):'auto';
 salto.textContent=auto&&destino?t('Ir a ','Go to ','Ir às ')+destino.hora:t('Activar auto','Enable auto','Ativar auto');
 salto.title=auto&&destino?t('Cambiar la hora del mapa','Change map time','Mudar a hora do mapa')+' · '+(saltarADia?dia:nombres.noche)+' · '+destino.hora:nombres.auto+' · '+leyenda;
 salto.setAttribute('aria-label',salto.textContent+' · '+salto.title);
 btn.title=t('Fondo del mapa','Map background','Fundo do mapa')+' · '+nombres[activo]+(auto?' · '+fase:'');
 btn.setAttribute('aria-label',btn.title);
}
// El atajo cambia la hora de los datos. En la fecha inicial usa la hora diurna disponible más cercana.
function saltoHorario(p,dia){
 if(p.mapa.id==='sim-cuenca')return window.saltoSolarSim?.(dia);
 const rio=window.mapaRio,datos=rio.datos(),i=rio.paso(),fecha=datos[i].t.slice(0,10);
 const objetivo=dia?12:23;
 let idx=i,dist=Infinity;
 for(let j=Math.max(0,i-24);j<=Math.min(datos.length-1,i+24);j++){
   if(datos[j].t.slice(0,10)!==fecha)continue;
   const hh=Number(datos[j].t.slice(11,13));
   if((oscuridad(hh)<.5)!==dia)continue;
   if(Math.abs(hh-objetivo)<dist){dist=Math.abs(hh-objetivo);idx=j}
 }
 return Number.isFinite(dist)?{hora:datos[idx].t.slice(11,16),ir:()=>rio.ir(idx)}:null;
}
window.AtlasCuenca={
 oscuridad,
 auxiliar(raster){
  const nocturno=raster.cloneNode(false);
  nocturno.className='zone-base zone-night';
  nocturno.alt='';nocturno.src=mapas.noche;
  nocturno.setAttribute('aria-hidden','true');
  return nocturno
 },
 encuadre(id,transform){
  const p=paneles.get(id);
  if(p&&p.noche.style.transform!==transform)p.noche.style.transform=transform;
 },
 reloj(id,hora){
  const p=paneles.get(id);
  if(!p)return;
  if(p.hora===hora && !(id==='sim-cuenca' && hora!=null && p.salto.hidden))return;
  p.hora=hora;
  if(activo==='auto')iluminar(p);
 },
 video(g,hora){
  const peso=activo==='auto'?oscuridad(hora):0;
  const noche=paneles.get('sim-cuenca').noche;
  if(!peso||!noche.naturalWidth)return;
  g.save();g.globalAlpha=peso;g.drawImage(noche,0,0,4096,2560);g.restore();
 }
};
function cambiar(k){
 activo=k;
 document.documentElement.dataset.atlas=k;
 const src=mapas[k==='auto'?'claro':k];
 document.querySelectorAll('#cuenca .basemap,#sim-cuenca .basemap,img.zone-base:not(.zone-night)').forEach(img=>{if(img.getAttribute('src')!==src)img.src=src});
 const nombres=titulos();
 for(const p of paneles.values()){
   const {btn,menu,credito}=p;
   btn.querySelector('span').textContent=nombres[k];
   for(const op of menu.children){
    op.setAttribute('aria-pressed',String(op.dataset.fondo===k));
    op.querySelector('span').textContent=nombres[op.dataset.fondo];
   }
   iluminar(p);
   credito.textContent=k==='original'?' · Mapzen':' · Copernicus · NOAA';
 }
 document.dispatchEvent(new Event('atlas-fondo'));
}
for(const id of ['cuenca','sim-cuenca']){
 const mapa=$('#'+id),padre=mapa.parentElement;
 // Las dos imágenes comparten el encuadre. El cauce y los controles permanecen encima.
 const dia=mapa.querySelector('.basemap'),noche=dia.cloneNode(false);
 noche.className='at-nocturna';noche.src=mapas.noche;noche.alt='';dia.after(noche);
 const inicio=id==='cuenca'?window.mapaRio.datos()[window.mapaRio.paso()].t:window.__RIOSIM.evento.t0;
 const hora=Number(inicio.slice(11,13));
 let firma=padre.querySelector('.credits');
 if(!firma){firma=$('#cuenca').parentElement.querySelector('.credits').cloneNode(true);padre.append(firma)}
 firma.querySelectorAll('span').forEach(n=>n.remove());
 if(firma.lastChild.nodeType===3)firma.lastChild.remove();
 const credito=crear('span','at-firma',firma);
 const box=crear('div','at-picker',padre);
 const btn=crear('button','at-fondo',box),salto=crear('button','at-salto',box),menu=crear('div','at-opciones',box);
 menu.id='atlas-'+id;menu.hidden=true;
 btn.setAttribute('aria-controls',menu.id);btn.setAttribute('aria-expanded','false');
 btn.append(icono('mapa'),document.createElement('span'),icono('chevron'));
 const panel={btn,menu,credito,mapa,noche,hora,salto};
 paneles.set(id,panel);
 salto.onclick=()=>{
   cerrar();
   if(activo!=='auto'){cambiar('auto');btn.focus({preventScroll:true});return}
   saltoHorario(panel,oscuridad(panel.hora)>=.5)?.ir();
 };
 for(const k of Object.keys(titulos())){
   const op=crear('button','',menu);op.dataset.fondo=k;
   if(k==='auto'){
     crear('span','',op);crear('small','',op);
   }else{
     const img=crear('img','',op);img.alt='';img.src=mapas[k];img.loading='lazy';img.draggable=false;
     crear('span','',op);
   }
   op.onclick=()=>{cambiar(k);cerrar();btn.focus({preventScroll:true})};
 }
 btn.onclick=e=>{
  const abrir=menu.hidden;cerrar();
  if(abrir){menu.hidden=false;btn.setAttribute('aria-expanded','true');if(!e.detail)menu.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 };
 box.onkeydown=e=>{
  if(e.key==='Escape'&&!menu.hidden){e.preventDefault();e.stopPropagation();cerrar();btn.focus({preventScroll:true});return}
  if(!menu.contains(e.target))return;
  const ops=[...menu.children],i=ops.indexOf(e.target);
  // La primera opción ocupa ambas columnas.
  const j={ArrowLeft:(i+4)%5,ArrowRight:(i+1)%5,ArrowUp:[3,0,0,1,2][i],ArrowDown:[1,3,4,0,0][i]}[e.key];
  if(j!=null){e.preventDefault();e.stopPropagation();ops[j].focus({preventScroll:true})}
 };
}
for(const ev of ['click','focusin'])document.addEventListener(ev,e=>{if(!e.target.closest('.at-picker'))cerrar()});
document.addEventListener('leave-map',cerrar);
const art=crear('p','lb-p at-cartografia',$('#cartografia'));
const acciones=$('#explore .mc-actions');
const guia=crear('button','at-guia',acciones);guia.append(icono('pez'),document.createElement('span'));
guia.onclick=()=>window.panelNavigate('af-guia',true,true);
const r=window.__DATOS.estado_oficial?.reporte;
const parte=crear('button','at-parte',acciones);
const dialogo=crear('dialog','at-boletin',document.querySelector('.lb'));
dialogo.setAttribute('aria-labelledby','at-titulo');
parte.onclick=()=>dialogo.showModal();
dialogo.onclick=e=>{if(e.target===dialogo)dialogo.close()};
function textos(){
 cambiar(activo);
 guia.lastChild.textContent=t('Seres vivos','Wildlife','Seres vivos');
 art.innerHTML=t(
  'El mapa se abre en Automático y sigue el reloj de la simulación en Santiago. El botón junto al selector salta de día a noche o al revés. Un fondo fijo dura hasta que vuelvas a activar Auto o recargues la página. Las transiciones al amanecer y al atardecer son aproximadas. Los escenarios sin hora local mantienen el fondo Claro.',
  'The map opens in Automatic and follows simulation time in Santiago. Use the shortcut beside the menu to jump between day and night. A fixed background lasts until you enable Auto or reload. Dawn and dusk are approximate. Scenarios without a local time stay on Light.',
  'O mapa abre em Automático e segue a hora da simulação em Santiago. O atalho ao lado do menu alterna entre dia e noite. Um fundo fixo dura até ativar Auto ou recarregar. O amanhecer e o entardecer são aproximados. Cenários sem horário local mantêm o fundo Claro.')+
 ' '+t('Los fondos Relieve, Claro y Noche combinan la altura del terreno y la profundidad del océano. El fondo Original conserva la cartografía de Mapzen. Son mapas de contexto sin uso para navegación.','Terrain, Light and Night combine land elevation and ocean depth. Original retains Mapzen data. These maps are for context only and unsuitable for navigation.','Os fundos Relevo, Claro e Noite combinam altitude e profundidade oceânica. Original preserva o mapa Mapzen. Mapas de contexto sem uso para navegação.')+
 ' <a href="https://registry.opendata.aws/copernicus-dem/" target="_blank" rel="noopener">Copernicus DEM GLO-30</a> · <a href="https://doi.org/10.25921/fd45-gt74" target="_blank" rel="noopener">NOAA NCEI · ETOPO 2022</a>.'+
 '<br><small lang="en">produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</small><br><small>'+t(
   'Las organizaciones a cargo del programa Copernicus por ley o delegación no asumen responsabilidad alguna por el uso de Copernicus WorldDEM-30. La adaptación es independiente y carece de respaldo oficial. Toda redistribución debe conservar estos avisos y respetar el artículo 6 de la licencia.',
   'Organisations in charge of Copernicus by law or by delegation accept no liability for the use of Copernicus WorldDEM-30. This independent adaptation has no official endorsement. Retain these notices and comply with Article 6 of the licence when redistributing.',
   'As organizações responsáveis pelo Copernicus por lei ou por delegação não assumem responsabilidade pelo uso do Copernicus WorldDEM-30. A adaptação é independente e não tem endosso oficial. A redistribuição deve manter os avisos e respeitar o artigo 6 da licença.')+'</small>';
 parte.hidden=!r;if(!r)return;
 const locale=t('es-CL','en-GB','pt-BR');
 const fecha=new Date(r.fecha+'T12:00:00Z').toLocaleDateString(locale,{day:'numeric',month:'short',timeZone:'UTC'}).replace(/\./g,'');
 const mn=r.mn_mg_L.toLocaleString(locale,{minimumFractionDigits:3,maximumFractionDigits:3}),b=r.bocatomas_riego,p=r.plan_mma;
 const fmt=x=>x.toLocaleString(locale),a=fmt(r.agua_potable.analisis_sin_incumplimientos);
 parte.textContent=t('Reporte','Report','Boletim')+' · '+fecha;
 const ant=window.__DATOS.estado_oficial.reporte_anterior;
 const cambio=100*(r.mn_mg_L/ant.mn_mg_L-1);
 const dif=cambio.toLocaleString(locale,{maximumFractionDigits:1,signDisplay:'always'})+' %';
 const umbral=fmt(r.linea_captacion_mg_L)+' mg/L';
 const titulo=t('Reporte oficial','Official report','Boletim oficial');
 dialogo.innerHTML=`<article><header><div><div class="fa-over">${titulo} · ${r.fuentes[0].periodo}</div><h2 id="at-titulo">San Enrique</h2></div><button type="button" aria-label="${t('Cerrar','Close','Fechar')}">×</button></header>
 <div class="at-medida"><span>${t('Manganeso en agua de río','Manganese in river water','Manganês na água do rio')}</span><strong>${mn} <small>mg/L</small></strong>${r.quien} · ${r.hora} · Santiago</div>
 <p>${t('La muestra corresponde al agua antes de su tratamiento. Se tomó después del cierre de la simulación.','This sample of untreated river water was taken after the end of the simulation.','Esta amostra de água bruta foi coletada após o término da simulação.')}</p>
 <p><b>${t('Nuestro análisis','Our analysis','Nossa análise')} · ${dif}</b> ${t('respecto del día anterior a la misma hora. La captación requiere niveles sostenidos bajo','compared to the previous day at the same time. Resuming intake requires sustained levels below','em relação ao dia anterior no mesmo horário. A captação exige níveis mantidos abaixo de')} ${umbral}.</p>
 <dl><dt>${t('Riego','Irrigation','Irrigação')}</dt><dd>${b.abiertas} / ${b.total} ${t('bocatomas abiertas','intakes open','captações abertas')}</dd>
 <dt>${t('Agua potable','Drinking water','Água potável')}</dt><dd>${a} ${t('análisis sin incumplimientos informados','analyses with no reported non-compliance','análises sem descumprimento relatado')}</dd>
 <dt>${t('Monitoreo del MMA','MMA monitoring','Monitoramento do MMA')}</dt><dd>${p.estaciones_activas} ${t('estaciones activas','active stations','estações ativas')} · ${p.estaciones_previstas_adicionales} ${t('previstas','planned','previstas')}</dd></dl>
 <p class="at-refs">${r.fuentes.map(x=>`<a href="${x.url}" target="_blank" rel="noopener noreferrer">${x.fuente} ↗</a>`).join('')}</p>
 <button type="button" class="at-crono">${t('Ver cronología completa','See full timeline','Ver cronologia completa')} →</button></article>`;
 dialogo.querySelector('header button').onclick=()=>dialogo.close();
 dialogo.querySelector('.at-crono').onclick=()=>{dialogo.close();window.panelNavigate('datos-crono',true,true)};
}
lang.addEventListener('change',textos);textos();
})();
