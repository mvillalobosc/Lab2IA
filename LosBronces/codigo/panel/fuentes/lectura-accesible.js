// #150. Alternativa textual para gráficos, respetando los datos y los controles originales.
(()=>{
'use strict';
const lang=document.getElementById('idioma'),t=(es,en,pt)=>({en,pt})[lang.value]||es;
const texto=(tag,n)=>{const x=document.createElement(tag);x.textContent=n;return x};
function titulo(el){
 const card=el.closest('article,.lb-blq,.lb-sec,section');
 return card?.querySelector('h4,h3,h2,h1')?.textContent.trim()||t('Datos del gráfico','Chart data','Dados do gráfico')
}
window.lecturaGrafico=(f,pts)=>{
 if(!pts.length)return;
 const svg=f.svg.node(),etiqueta=svg.getAttribute('aria-label');
 const nombre=etiqueta&&etiqueta!=='Gráfico'?etiqueta:titulo(svg);
 svg.setAttribute('aria-label',nombre);
 const bloque=document.createElement('details');bloque.className='lectura-datos';
 bloque.append(texto('summary',t('Leer datos en tabla','Read data as a table','Ler dados em tabela')+' · '+pts.length));
 bloque.addEventListener('toggle',()=>{
  if(!bloque.open||bloque.querySelector('table'))return;
  const scroll=document.createElement('div'),tabla=document.createElement('table');
  scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',nombre);
  const cab=tabla.createTHead().insertRow(),filas=tabla.createTBody();
  for(const label of [t('Punto o fecha','Point or date','Ponto ou data'),t('Valores','Values','Valores')]){
    const th=texto('th',label);th.scope='col';cab.append(th)
  }
  tabla.createCaption().textContent=nombre;
  for(const item of pts){
    const rows=Array.from(item.rows),fila=filas.insertRow();
    const th=texto('th',typeof rows[0]==='string'?rows.shift():String(item.x));th.scope='row';fila.append(th);
    const celda=fila.insertCell();
    for(const r of rows)celda.append(texto('p',Array.isArray(r)?[r[0],r[1]].join(' · '):String(r)))
  }
  scroll.append(tabla);bloque.append(scroll)
 });
 f.el.append(bloque)
};
// Se excluyen los iconos decorativos y se mantienen accesibles los controles dentro de los mapas.
function graficos(){
 for(const g of document.querySelectorAll('.lb-sec:not([hidden]) :is(svg,canvas):not(.ico):not([aria-hidden]):not([aria-label]):not([aria-labelledby])')){
   if(g.closest('[aria-hidden=true],button,[hidden],.mc-art,summary,a')||g.clientWidth<110)continue;
   const nombre=titulo(g);
   if(!g.querySelector('path,line,rect,polyline,text')&&g.tagName!=='CANVAS')continue;
   const interactivo=g.querySelector('[tabindex],[role=button]');
   g.setAttribute('role',interactivo?'group':'img');g.setAttribute('aria-label',nombre);
   const textoEjes=[...new Set([...g.querySelectorAll('text')].map(n=>n.textContent.trim()).filter(Boolean))];
   if(!interactivo&&textoEjes.length){
     const detalle=document.createElementNS('http://www.w3.org/2000/svg','desc');
     detalle.textContent=textoEjes.length<21?textoEjes.join(' · '):[...textoEjes.slice(0,10),'…',...textoEjes.slice(-10)].join(' · ');
     g.prepend(detalle)
   }
 }
}
let frame;
function agendar(){cancelAnimationFrame(frame);frame=requestAnimationFrame(graficos)}
for(const ev of ['panel-route','change','toggle'])document.addEventListener(ev,agendar,true);
addEventListener('load',agendar);
for(const boton of document.querySelectorAll('button[data-sub]')){
 const destino=document.getElementById(boton.dataset.sub);if(!destino)continue;
 if(!boton.id)boton.id='pestana-'+destino.id;
 boton.setAttribute('aria-controls',destino.id);destino.setAttribute('aria-labelledby',boton.id)
}
for(const seccion of document.querySelectorAll('main>.lb-sec')){
 const h=seccion.querySelector('h1,h2');if(!h)continue;
 if(!h.id)h.id='encabezado-'+seccion.id;
 seccion.setAttribute('aria-labelledby',h.id)
}
// Se amplían también tamaños antiguos definidos en píxeles, conservando la geometría de los mapas.
function ampliables(reglas){
 for(const r of reglas){
   if(r.cssRules){ampliables(r.cssRules);continue}
   if(!r.selectorText||!r.style||/svg|\.ico|.basemap|.map-label|#water|.lb-lab|.lb-tick/.test(r.selectorText))continue;
   const v=r.style.fontSize;
   if(/^[0-9.]+px$/.test(v)&&parseFloat(v)>=10){
    const prioridad=r.style.getPropertyPriority('font-size');
    r.style.setProperty('font-size','calc('+v+' * var(--aumento,1))',prioridad)
   }
 }
}
for(const hoja of document.styleSheets)if(hoja.ownerNode?.tagName==='STYLE')ampliables(hoja.cssRules)

// Comprueba el color compuesto sobre el fondo real de las tarjetas antiguas, incluidas las incrustadas claras.
// No modifica escalas, píxeles de las imágenes ni símbolos de las mediciones.
const oscuro=()=>document.documentElement.dataset.tema==='oscuro';
const brillo=rgb=>rgb.slice(0,3).reduce((v,x,i)=>{
 const a=x/255;return v+[.2126,.7152,.0722][i]*(a<=.04045?a/12.92:((a+.055)/1.055)**2.4)
},0);
function contraste(){
 if(!oscuro())return;
 const memo=new Map(),pendientes=[];
 const rgb=c=>c.startsWith('rgb')?c.match(/[\d.]+/g).map(Number):null;
 function fondo(e){
  if(!e)return [9,28,40];
  if(!memo.has(e)){
   const estilo=getComputedStyle(e),c=rgb(estilo.backgroundColor);
   const op=c?(c[3]??1):0;
   let color=op===1?c:op===0?fondo(e.parentElement):fondo(e.parentElement).slice(0,3).map((x,i)=>x*(1-op)+c[i]*op);
   memo.set(e,color)
  }
  return memo.get(e)
 }
 const inicio=document.querySelector('.lb-sec:not([hidden])');
 if(!inicio)return;
 for(const el of inicio.querySelectorAll('b,em,li,span,h1,h2,h3,h4,h5,strong,small,p,a,div,button,label,summary,td,th,dt,dd,time,output,figcaption,legend,code,i,select')){
  if(!el.firstChild||![...el.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;
  if(el.closest('[hidden],.resp,#duracion .chemrow,.scape,.vista-resumen,.gm-panel,#grilla-mediciones,#historial-cifras,dialog,.fc-abrir,svg,[aria-hidden=true],.lb-box,details:not([open])>div'))continue;
  if(!el.getClientRects().length)continue;
  const txt=rgb(getComputedStyle(el).color);if(!txt)continue;
  const base=brillo(fondo(el)),letra=brillo(txt);
  if((Math.max(base,letra)+.05)/(Math.min(base,letra)+.05)<4.5)pendientes.push([el,base<.179?'clara':'oscura'])
 }
 for(const [el,v] of pendientes)if(el.dataset.tinta!==v)el.dataset.tinta=v
}
let reloj;
function revisarContraste(){
 if(!oscuro())return;
 clearTimeout(reloj);reloj=setTimeout(contraste,85)
}
for(const k of ['click','change','panel-route','toggle','input'])document.addEventListener(k,revisarContraste,true);
addEventListener('load',revisarContraste);
addEventListener('resize',revisarContraste);
})();
