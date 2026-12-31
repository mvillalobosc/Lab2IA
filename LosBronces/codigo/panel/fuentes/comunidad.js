// Muestras de laboratorio, avisos y publicaciones tienen fechas y significados distintos.
(()=>{
'use strict';
const D=window.__DATOS,host=document.getElementById('comunidad'),lang=document.getElementById('idioma');
const t=(es,en,pt)=>({en,pt})[lang.value]||es;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const enlace=(url,n)=>/^https:\/\//.test(url||'')?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`:'';
const fecha=d=>d?d.split('-').reverse().join('/'):'—';
const inicio=D.vecinos.inicio;
const filas=D.vecinos.filas.filter(x=>x.fecha>=inicio).map(x=>({origen:'ocd',folio:x.folio,fecha:x.fecha,aprox:x.fecha_aprox,dia:x.fecha,publicacion:'',
 lugar:x.comuna==='Otra'?'Comuna sin precisar':x.comuna,tipo:x.matriz,fuente:x.medio,medio:'Observatorio Ciudadano',url:x.url,
 resumen:x.descripcion,coincide:(x.coincidencias_posibles||[]).join(' · ')}));
for(const x of D.redes)filas.push({...x,dia:x.publicacion});
const previos=new Set();
for(const r of D.evidencia_ambiental){
 if(r.tipo!=='red_social'||previos.has(r.url)||filas.some(x=>x.url===r.url||x.original===r.url))continue;
 previos.add(r.url);
 filas.push({origen:'red',publicacion:r.fecha_pub,fecha:r.fecha_obs,dia:r.fecha_pub,lugar:r.sector,medio:r.medio||'Red social',
  fuente:r.informa,tipo:r.afectacion.es,resumen:r.desc.es,url:r.url});
}
filas.sort((a,b)=>(b.dia||'').localeCompare(a.dia||''));
const exporta=(xs,id)=>window.bajarCSV('comunidad_'+id,xs.map(x=>({origen:x.origen,fecha_observacion:x.fecha||'',fecha_aproximada:x.aprox?'sí':'',
 fecha_publicacion:x.publicacion||'',lugar:x.lugar,tema:x.tipo,descripcion:x.resumen,medio:x.medio,fuente:x.fuente,folio:x.folio||'',
 posibles_coincidencias:x.coincide||'',url:x.url,via:x.via||'',referencia_adicional:x.original||''})));
window.datosComunidad={filas,exportar:dia=>exporta(filas.filter(x=>x.dia>=inicio&&x.dia<=dia),dia)};
const state={origen:'',dia:'',buscar:'',max:6};
const normalizar=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const opciones=()=>({ocd:t('Folios ciudadanos','Citizen records','Relatos de moradores'),red:t('Redes sociales','Social media','Redes sociais'),medio:t('Prensa y testimonios','Press and testimony','Imprensa e relatos')});
function actualizar(){
 const grupos=opciones();
 const filtradas=filas.filter(x=>(!state.origen||state.origen===x.origen)&&
  (!state.dia||(state.dia==='sf'?!x.dia:x.dia===state.dia))&&normalizar([x.folio,x.lugar,x.medio,x.fuente,x.tipo,x.resumen].join(' ')).includes(normalizar(state.buscar.trim())));
 const text=t('registros','records','registros');
 host.querySelector('[role=status]').textContent=filtradas.length+' '+text;
 host.querySelector('.cm-lista').innerHTML=filtradas.slice(0,state.max).map(x=>{
 const fechaTexto=x.origen==='ocd'?t('Observación','Observation','Observação'):t('Publicación','Publication','Publicação');
 const indirecta=x.via?t('Referencia indirecta','Secondary source','Referência indireta'):'';
 return `<article><div><span>${esc(grupos[x.origen])} · ${fechaTexto} ${x.dia?fecha(x.dia):t('sin fecha','undated','sem data')} ${x.aprox?t(' (aprox.)',' (approx.)',' (aprox.)'):''}</span>
 <b>${esc(x.lugar)}</b></div><div><strong>${esc(x.tipo)}</strong><p>${esc(x.resumen)}</p>
 ${x.coincide?`<small>${t('Posible coincidencia','Possible overlap','Possível coincidência')} · ${esc(x.coincide)}</small>`:''}
 ${x.origen!=='ocd'&&x.fecha?`<small>${t('Fecha informada del hecho','Reported event date','Data do fato')} · ${fecha(x.fecha)}</small>`:''}
 <footer>${x.origen==='ocd'?esc(x.folio)+' · ':esc(x.fuente)+' · '}${enlace(x.url,x.medio)} ${x.via?enlace(x.via,indirecta):''} ${x.original?enlace(x.original,'Instagram'):''}</footer></div></article>`;
 }).join('')||`<p>${t('No hay avisos con estos filtros. La falta de avisos no demuestra ausencia de impacto.','No reports for these filters. This does not establish absence of impacts.','Nenhum relato com estes filtros. Isso não comprova ausência de impactos.')}</p>`;
 const more=host.querySelector('[data-mas]');
 more.hidden=filtradas.length<=state.max;
 more.onclick=()=>{state.max+=10;actualizar()};
 const csv=host.querySelector('[data-cm-csv]');
 csv.disabled=!filtradas.length;csv.onclick=()=>exporta(filtradas,state.dia||'consulta');
}
function dibujar(){
 const fechas=[...new Set(filas.map(x=>x.dia).filter(Boolean))];
 const opts=(o,k)=>Object.entries(o).map(([v,n])=>`<option value="${esc(v)}" ${state[k]===v?'selected':''}>${esc(n)}</option>`).join('');
 const cuenta=D.vecinos.filas.filter(x=>x.fecha>=inicio).length;
 host.innerHTML=`<header><div><h3>${t('Reportes ciudadanos y redes','Community reports and social media','Relatos de moradores e redes sociais')}</h3>
 <p>${cuenta} ${t('folios desde el 25 de noviembre','records since November 25','registros desde 25 de novembro')} · ${t('Revisión','Reviewed','Revisão')} ${fecha(D.vecinos.consultado)}</p></div><button type="button" data-cm-csv>↓ CSV</button></header>
 <p>${t('El Observatorio usa la fecha de observación. En prensa y redes se filtra por publicación. Varios avisos pueden referirse al mismo hecho. Un testimonio no demuestra la causa del daño.','Citizen records use observation dates. Press and social media use publication dates. Reports may overlap and cannot establish causation.','O Observatório usa a data de observação. Imprensa e redes usam a data da publicação. Os relatos podem se repetir e não comprovam a causa.')} ${enlace(D.vecinos.url,'Observatorio Ciudadano')}</p>
 <div class="cm-filtros"><label>${t('Fuente','Source','Fonte')}<select data-cm="origen">${opts({'':t('Todas las fuentes','All sources','Todas as fontes'),...opciones()},'origen')}</select></label>
 <label>${t('Fecha','Date','Data')}<select data-cm="dia">${opts({'':t('Todas las fechas','All dates','Todas as datas'),...Object.fromEntries(fechas.map(d=>[d,fecha(d)])),sf:t('Sin fecha de publicación','No publication date','Sem data de publicação')},'dia')}</select></label>
 <label>${t('Buscar por lugar, tema o folio','Search place, subject or ID','Buscar lugar, tema ou código')}<input type="search" value="${esc(state.buscar)}" placeholder="Talagante, coipos, R-FH88C"></label></div>
 <div class="cm-meta"><b role="status"></b><button type="button" data-limpiar>${t('Quitar filtros','Reset','Limpar filtros')}</button></div>
 <div class="cm-lista"></div><button type="button" data-mas>${t('Ver más','See more','Ver mais')}</button>`;
 for(const el of host.querySelectorAll('select'))el.onchange=()=>{state[el.dataset.cm]=el.value;state.max=6;actualizar()};
 host.querySelector('input').oninput=e=>{state.buscar=e.target.value;state.max=6;actualizar()};
 host.querySelector('[data-limpiar]').onclick=()=>{Object.assign(state,{origen:'',dia:'',buscar:'',max:6});dibujar();host.querySelector('select').focus()};
 actualizar();
}
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-comunidad]'))return;
 window.panelNavigate('comunidad',true,true);
});
lang.addEventListener('change',dibujar);dibujar();
})();

