'use strict';
/* =====================================================================
   Accesibilidad ACV Chile: visor HTML/JS autosuficiente
   Basado en la memoria de título de I. Guajardo (DIINF-USACH, 2025).

   Comportamiento:
   - Al abrir, el mapa muestra los 93 establecimientos y sus isócronas de
     30/45/60 min (las tres encendidas), precalculadas en data/isocronas.js.
     Si al archivo le falta algún establecimiento, sus isócronas se calculan
     con OpenRouteService (driving-car, método de la tesis), quedan guardadas
     en el navegador y se van pintando a medida que llegan.
   - La cobertura de población y territorio viene de data/cobertura.js:
     Censo 2024 (manzanas censales) cruzado con esas isócronas por
     intersección proporcional, el método de la tesis, que usaba el Censo 2017.
     Está calculada para el país, cada región, cada comuna y cada establecimiento.
   - Desde ahí el usuario filtra: apaga tiempos, elige región o comuna,
     o pincha un hospital para destacar su cobertura.
   ===================================================================== */

const TIERS = [30,45,60];
/* validados para daltonismo (validate_palette): 45 y 60 se distinguen también con visión normal */
const TIER_COLOR = {30:'#00A499',45:'#EAAA00',60:'#D35400'};
const COLOR_FUERA = '#77838C';            // más de 60 minutos
const ORS_URL = 'https://api.openrouteservice.org/v2/isochrones/driving-car';
const CHILE_BOUNDS = [[-56.2,-76.8],[-17.4,-66.2]];

const $ = id => document.getElementById(id);
const ESTS = window.ESTABLISHMENTS;
const REG = window.REGIONES, COM = window.COMUNAS;
/* cobertura recalculada con el Censo 2024 (data/cobertura.js) */
const COB = window.COBERTURA || {nacional:null, regiones:{}, comunas:{}, establecimientos:{}};
const PROVINCIA_DE = {};                 // cod_comuna -> provincia, para agrupar el selector
COM.features.forEach(f=>{ PROVINCIA_DE[f.properties.cod_comuna]=f.properties.Provincia; });

/* =====================================================================
   Estado
===================================================================== */
const S = {
  region:'', comuna:'',
  filtroHosp:new Set(),   // ids elegidos en el buscador (si hay, mandan)
  activos:{30:true,45:true,60:true},  // las tres parten encendidas: la cobertura se ve al abrir
  iso:{},              // id -> {30:geom,45:geom,60:geom}
  capas:{},            // id -> {30:L.GeoJSON,45:…,60:…} dibujadas
  sel:null,            // id del hospital destacado
  cargando:null,       // AbortController de la carga en curso
  puntoModo:false,
  simModo:false,
  sim:null,             // {marker, capas:[], lat, lon}
  nacionalSalud:null,
  ultimoPunto:null,    // {lat,lon,esEmergencia} del último punto consultado
  contorno:null,       // L.GeoJSON del área elegida (región o comuna)
  capasSel:null        // copias de las isócronas del establecimiento destacado
};

/* =====================================================================
   Utilidades
===================================================================== */
const norm = s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const tr = (k,p)=>window.I18N.t(k,p);
const fmt = (n,d=1)=>n.toLocaleString(window.I18N.locale(),{minimumFractionDigits:d,maximumFractionDigits:d});
/* nombre de la región con su artículo según idioma: «Región de Atacama», «Región del Maule»,
   «Región Metropolitana» */
const regionLabel = name=>{
  const c=nombreCorto(name);
  if(c==='Metropolitana') return tr('regionMetro');
  if(c==='Maule'||c==='Biobío') return tr('regionPrefixDel',{name:c});
  return tr('regionPrefix',{name:c});
};
const nombreCorto = n=>(n||'').replace(/^Región (del |de )?/i,'')
  .replace('Bío-Bío','Biobío')
  .replace("Libertador Bernardo O'Higgins","O'Higgins")
  .replace('Metropolitana de Santiago','Metropolitana')
  .replace('Aysén del Gral.Ibañez del Campo','Aysén')
  .replace('Magallanes y Antártica Chilena','Magallanes');
const haversine=(a,b)=>{const R=6371,r=x=>x*Math.PI/180,dLa=r(b[0]-a[0]),dLo=r(b[1]-a[1]);
  const s=Math.sin(dLa/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;
  return 2*R*Math.asin(Math.sqrt(s));};

/* punto en polígono (ray casting) para Polygon y MultiPolygon GeoJSON */
function dentroDeAnillo(pt,ring){
  let dentro=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
    if(((yi>pt[1])!==(yj>pt[1])) && (pt[0] < (xj-xi)*(pt[1]-yi)/(yj-yi)+xi)) dentro=!dentro;
  }
  return dentro;
}
function dentroDeGeom(pt,geom){
  if(!geom) return false;
  const polys = geom.type==='Polygon'? [geom.coordinates]
              : geom.type==='MultiPolygon'? geom.coordinates : [];
  for(const poly of polys){
    if(dentroDeAnillo(pt,poly[0])){
      let enHoyo=false;
      for(let h=1;h<poly.length;h++) if(dentroDeAnillo(pt,poly[h])){enHoyo=true;break;}
      if(!enHoyo) return true;
    }
  }
  return false;
}
function bboxDeGeom(geom){
  let w=180,s=90,e=-180,n=-90;
  const rec=c=>{ if(typeof c[0]==='number'){ if(c[0]<w)w=c[0]; if(c[0]>e)e=c[0];
      if(c[1]<s)s=c[1]; if(c[1]>n)n=c[1]; } else c.forEach(rec); };
  rec(geom.coordinates);
  return {w,s,e,n};
}
function areaGeomKm2(geom){
  const polys=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;
  let tot=0;
  for(const poly of polys){
    for(let r=0;r<poly.length;r++){
      const ring=poly[r]; let a=0;
      const lat0=ring[0][1]*Math.PI/180, kx=111.32*Math.cos(lat0), ky=110.57;
      for(let i=0,j=ring.length-1;i<ring.length;j=i++)
        a+=(ring[j][0]*kx)*(ring[i][1]*ky)-(ring[i][0]*kx)*(ring[j][1]*ky);
      tot += (r===0?1:-1)*Math.abs(a/2);
    }
  }
  return Math.abs(tot);
}

/* =====================================================================
   Mapa base y marcadores
===================================================================== */
let map, capaIso, capaHosp, marcadores={}, puntoMarker=null;

/* Isócronas por grupos de capas. Dentro de un grupo los rellenos son opacos y se tapan entre sí,
   con 30 min arriba, 45 al medio y 60 abajo, y la transparencia se aplica al grupo completo (CSS).
   Así cada lugar toma el color del menor tiempo que lo alcanza, como dice la leyenda, y la
   superposición de muchos hospitales no oscurece ni mezcla los colores. */
function crearGrupo(nombre,z){
  const g=map.createPane(nombre); g.style.zIndex=z;
  TIERS.forEach((t,i)=>{ map.createPane(nombre+t,g).style.zIndex=TIERS.length-i; });
}
function initMap(){
  map=L.map('map',{zoomControl:false,attributionControl:true,minZoom:4,maxZoom:18});
  L.control.zoom({position:'topright'}).addTo(map);
  L.control.scale({position:matchMedia('(max-width:820px)').matches?'topleft':'bottomleft',imperial:false}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    {maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  map.fitBounds(CHILE_BOUNDS,{paddingTopLeft:[10,10]});
  crearGrupo('isoBase',380);     // todas las isócronas
  crearGrupo('isoSel',390);      // el establecimiento destacado
  crearGrupo('isoSim',395);      // el establecimiento simulado
  capaIso=L.layerGroup().addTo(map);
  dibujarHospitales();
  map.on('click',clicEnMapa);
}

function iconoHosp(sel){
  const c = sel? '#394049' : '#C8102E';
  return L.divIcon({className:'pin-h'+(sel?' sel':''),iconSize:[27,27],iconAnchor:[13,26],popupAnchor:[0,-24],
    html:`<svg width="27" height="27" viewBox="0 0 26 26"><path d="M13 0C6.4 0 1 5.2 1 11.6 1 20 13 26 13 26s12-6 12-14.4C25 5.2 19.6 0 13 0Z" fill="${c}"/><circle cx="13" cy="11.3" r="7.2" fill="#fff"/><path d="M13 6.8v9M8.5 11.3h9" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/></svg>`});
}
function dibujarHospitales(){
  capaHosp=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:40,
    disableClusteringAtZoom:9,
    iconCreateFunction:c=>{const n=c.getChildCount();const s=n<10?34:40;
      return L.divIcon({className:'marker-cluster',iconSize:[s,s],html:`<div style="width:${s-6}px;height:${s-6}px;margin:3px;font-size:${n<10?13:14}px">${n}</div>`});}});
  ESTS.forEach(e=>{
    const m=L.marker([e.lat,e.lon],{icon:iconoHosp(false),title:e.name});
    m.on('click',ev=>{ L.DomEvent.stopPropagation(ev); seleccionarHospital(e.id); });
    marcadores[e.id]=m; capaHosp.addLayer(m);
  });
  map.addLayer(capaHosp);
}

/* =====================================================================
   Selección de hospital: su cobertura se dibuja encima y el resto se atenúa
===================================================================== */
function seleccionarHospital(id){
  if(S.sel===id){ deseleccionarHospital(); return; }
  S.sel=id;
  const e=ESTS.find(x=>x.id===id);
  Object.values(marcadores).forEach(m=>m.setIcon(iconoHosp(false)));
  marcadores[id].setIcon(iconoHosp(true));
  destacar();
  const alc=COB.establecimientos[id];
  marcadores[id].bindPopup(
    `<div class="pop-n">${e.name}</div>
     <div class="pop-c">${e.comuna}, ${regionLabel(e.region)}</div>
     ${alc?`<div class="pop-c" style="margin-top:5px;color:var(--ink)">${tr('pop.reach',{n:fmt(alc.c30,0)})}</div>`:''}
     <div class="pop-c" style="margin-top:5px">${tr('pop.covHighlight')}</div>`
  ).openPopup();
  aviso(tr('aviso.covHighlight',{name:e.name}),{ocultarEn:5000});
  actualizarCobertura();
}
function deseleccionarHospital(){
  if(S.sel===null) return;
  if(marcadores[S.sel]){ marcadores[S.sel].closePopup(); marcadores[S.sel].setIcon(iconoHosp(false)); }
  S.sel=null;
  destacar();
  actualizarCobertura();
}

/* =====================================================================
   Preparación en segundo plano (píldora propia, no pisa los avisos)
===================================================================== */
function prep(txt,progreso){
  const p=$('prep');
  if(txt===null){ p.classList.remove('on'); return; }
  $('prepTxt').textContent=txt;
  if(progreso!=null) $('prepBar').firstElementChild.style.width=(progreso*100)+'%';
  p.classList.add('on');
}

/* =====================================================================
   Aviso (mensajes transitorios sobre el mapa)
===================================================================== */
function aviso(txt,{error=false,ocultarEn=0}={}){
  const a=$('aviso');
  if(txt===null){ a.classList.remove('on','err'); return; }
  $('avisoTxt').innerHTML=txt;
  a.classList.add('on'); a.classList.toggle('err',error);
  clearTimeout(aviso._t);
  if(ocultarEn) aviso._t=setTimeout(()=>a.classList.remove('on','err'),ocultarEn);
}

/* =====================================================================
   Isócronas: carga nacional automática al abrir (con caché local)
===================================================================== */
/* Clave de OpenRouteService: la que escribió la persona en la ayuda (guardada en el navegador o,
   si el navegador bloquea localStorage, la del campo durante esta visita) o, si no hay, la del
   proyecto (js/clave.js; en el repositorio público va vacía). */
function claveProyecto(){ return (window.ORS_KEY_PROYECTO||'').trim(); }
function orsKey(){
  let propia='';
  try{ propia=(localStorage.getItem('acv_key')||'').trim(); }
  catch(e){ const campo=$('inpKey'); propia=campo?(campo.value||'').trim():''; }
  return propia || claveProyecto();
}
function cacheGet(code){ try{const v=localStorage.getItem('iso_'+code);return v?JSON.parse(v):null;}catch(e){return null;} }
function cacheSet(code,obj){
  try{ localStorage.setItem('iso_'+code,JSON.stringify(obj)); }
  catch(e){ try{
      const claves=Object.keys(localStorage).filter(k=>k.startsWith('iso_'));
      claves.slice(0,Math.ceil(claves.length/2)).forEach(k=>localStorage.removeItem(k));
      localStorage.setItem('iso_'+code,JSON.stringify(obj));
    }catch(e2){}
  }
}
const redondear=geom=>({type:geom.type,coordinates:JSON.parse(JSON.stringify(geom.coordinates,
  (k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v))});

/* Con una región o comuna elegida se siguen viendo todos los establecimientos y sus isócronas:
   la cobertura de data/cobertura.js usa la unión de los 93, así que un área cercana al límite
   también cuenta los hospitales de la región vecina, y el mapa debe mostrar lo mismo. Solo el
   buscador por establecimiento deja a la vista los que se eligen. */
function esVisible(e){
  if(S.filtroHosp.size) return S.filtroHosp.has(e.id);
  return true;
}
/* contorno del área elegida, para que se vea dónde termina */
function dibujarContorno(feature){
  if(S.contorno){ map.removeLayer(S.contorno); S.contorno=null; }
  if(!feature) return;
  S.contorno=L.geoJSON(feature,{interactive:false,style:{color:'#1F2A33',weight:2,opacity:.85,dashArray:'6,5',fill:false}}).addTo(map);
}
function refrescarVisibles(){
  capaHosp.clearLayers();
  ESTS.forEach(e=>{ if(esVisible(e)) capaHosp.addLayer(marcadores[e.id]); });
  ESTS.forEach(e=>{
    const capas=S.capas[e.id]; if(!capas) return;
    TIERS.forEach(t=>{
      const c=capas[t]; if(!c) return;
      const on=S.activos[t] && esVisible(e);
      if(on){ if(!capaIso.hasLayer(c)) c.addTo(capaIso); } else capaIso.removeLayer(c);
    });
  });
  if(S.sel!==null){ const e=ESTS.find(x=>x.id===S.sel); if(e && !esVisible(e)) deseleccionarHospital(); }
}
/* las isócronas no responden al clic: con decenas de hospitales superpuestos, el clic elegía uno
   cualquiera. Un establecimiento se elige con su pin o desde las listas del panel. */
function pintarHospital(e){
  if(S.capas[e.id]) Object.values(S.capas[e.id]).forEach(l=>capaIso.removeLayer(l));
  S.capas[e.id]={};
  if(!S.iso[e.id]) return;
  for(const t of TIERS){
    const g=S.iso[e.id][t];
    if(!g) continue;
    const capa=L.geoJSON({type:'Feature',geometry:g},{pane:'isoBase'+t,interactive:false,
      style:{color:TIER_COLOR[t],fillColor:TIER_COLOR[t],weight:.8,opacity:1,fillOpacity:1}});
    if(S.activos[t] && esVisible(e)) capa.addTo(capaIso);
    S.capas[e.id][t]=capa;
  }
  if(S.sel===e.id) destacar();
}
/* el establecimiento destacado se dibuja aparte, encima y con borde oscuro; el resto se atenúa */
function destacar(){
  if(S.capasSel){ S.capasSel.forEach(l=>map.removeLayer(l)); S.capasSel=null; }
  $('map').classList.toggle('con-sel',S.sel!==null);
  if(S.sel===null || !S.iso[S.sel]) return;
  S.capasSel=TIERS.filter(t=>S.activos[t] && S.iso[S.sel][t]).map(t=>
    L.geoJSON({type:'Feature',geometry:S.iso[S.sel][t]},{pane:'isoSel'+t,interactive:false,
      style:{color:'#1F2A33',weight:1.6,opacity:1,fillColor:TIER_COLOR[t],fillOpacity:1}}).addTo(map));
}
/* la leyenda sigue a los tiempos encendidos: cada color dice desde y hasta cuántos minutos */
function actualizarLeyenda(){
  let previo=null;
  TIERS.forEach(t=>{
    const fila=$('ley'+t), on=S.activos[t];
    fila.hidden=!on;
    if(!on) return;
    fila.querySelector('.ley-txt').textContent = previo===null? tr('legend.upTo',{t}) : tr('legend.between',{a:previo,b:t});
    previo=t;
  });
  $('leyFuera').hidden = previo===null;
  if(previo!==null) $('leyFuera').querySelector('.ley-txt').textContent=tr('legend.beyond',{t:previo});
}
function alternarTier(t){
  S.activos[t]=!S.activos[t];
  if(S.activos[t] && !Object.keys(S.iso).length && S.cargando)
    aviso(tr('load.preparing'),{ocultarEn:4000});
  $('t'+t).setAttribute('aria-pressed',S.activos[t]);
  refrescarVisibles(); destacar(); actualizarLeyenda();
}

async function cargarCoberturaNacional(){
  /* 0) archivo precalculado del proyecto (data/isocronas.js), si existe */
  if(!window.ISOCRONAS){
    console.warn('[VisorACV] data/isocronas.js no cargó datos: o no se subió al servidor, '+
      'o sigue siendo el stub de comentarios, o el servidor respondió 404.');
  }
  if(window.ISOCRONAS){
    let n=0;
    for(const id in window.ISOCRONAS){
      const e=ESTS.find(x=>x.id===+id);
      if(e && !S.iso[e.id]){ S.iso[e.id]=window.ISOCRONAS[id]; pintarHospital(e); n++; }
    }
    if(Object.keys(S.iso).length>=ESTS.length){
      actualizarCobertura();          // vienen del archivo: se ven al instante, sin aviso
      refrescarVeredictoPendiente();
      return;
    }
    console.warn(`[VisorACV] data/isocronas.js está incompleto: trae ${n} de ${ESTS.length} establecimientos. Se completa el resto en vivo.`);
    aviso(tr('load.incomplete',{n,total:ESTS.length}),{error:true,ocultarEn:10000});
  }

  /* 1) lo que ya está en caché de este navegador: aparece al instante */
  let enCache=0;
  for(const e of ESTS){
    const c=cacheGet(e.id);
    if(c){ S.iso[e.id]=c; pintarHospital(e); enCache++; }
  }
  const pendientes=ESTS.filter(e=>!S.iso[e.id]);
  actualizarCobertura();
  if(!pendientes.length){
    if(!window.ISOCRONAS){
      aviso(tr('load.cacheNoFile',{total:ESTS.length}),{ocultarEn:0});
      $('avisoDescargar').onclick=descargarIsocronas;
    }else{
      aviso(tr('load.ready'),{ocultarEn:7000});
    }
    refrescarVeredictoPendiente();
    return;
  }
  if(!window.ISOCRONAS){
    aviso(tr('load.noFileLive'),{error:true,ocultarEn:9000});
  }

  /* sin clave no se consulta OpenRouteService: el mapa queda con lo que trae el archivo */
  if(!orsKey()){
    aviso(tr('load.needKey',{n:pendientes.length}),{error:true,ocultarEn:0});
    $('avisoAyuda').onclick=()=>{$('btnAyuda').click();};
    refrescarVeredictoPendiente();
    return;
  }
  if(!navigator.onLine){
    aviso(tr('load.offline'),{error:true});
    $('avisoRetry').onclick=cargarCoberturaNacional;
    return;
  }
  const ctrl=new AbortController(); S.cargando=ctrl;
  $('prepCancel').onclick=()=>ctrl.abort();
  const total=ESTS.length; let hechos=enCache, falloDef=null;

  prep(tr('load.prep',{done:hechos,total}),hechos/total);

  for(let i=0;i<pendientes.length;i+=3){
    if(ctrl.signal.aborted) break;
    const lote=pendientes.slice(i,i+3);
    try{
      const res=await fetch(ORS_URL,{method:'POST',signal:ctrl.signal,
        headers:{'Authorization':orsKey(),'Content-Type':'application/json'},
        body:JSON.stringify({locations:lote.map(e=>[e.lon,e.lat]),
          range:[1800,2700,3600],range_type:'time',location_type:'start'})});
      if(res.status===429){ prep(tr('load.rate'),hechos/total);
        await new Promise(r=>setTimeout(r,20000)); i-=3; continue; }
      if(res.status===401||res.status===403){ falloDef='clave'; break; }
      if(!res.ok) throw new Error('HTTP '+res.status);
      const gj=await res.json();
      lote.forEach(e=>S.iso[e.id]=S.iso[e.id]||{});
      (gj.features||[]).forEach(f=>{
        const e=lote[f.properties.group_index];
        const min=Math.round(f.properties.value/60);
        if(e && TIERS.includes(min)) S.iso[e.id][min]=redondear(f.geometry);
      });
      lote.forEach(e=>{
        if(S.iso[e.id] && Object.keys(S.iso[e.id]).length){ cacheSet(e.id,S.iso[e.id]); pintarHospital(e); }
      });
      hechos+=lote.length;
      prep(tr('load.prep',{done:Math.min(hechos,total),total}),hechos/total);
      refrescarVeredictoPendiente();
      if(i+3<pendientes.length) await new Promise(r=>setTimeout(r,1600)); // 20 peticiones/min
    }catch(err){
      if(ctrl.signal.aborted) break;
      falloDef='red'; break;
    }
  }
  S.cargando=null;
  prep(null);
  actualizarCobertura();
  if(ctrl.signal.aborted){
    aviso(tr('load.paused'),{ocultarEn:0});
    $('avisoRetry').onclick=cargarCoberturaNacional;
  }else if(falloDef==='clave'){
    aviso(tr('load.keyFail'),{error:true});
    $('avisoAyuda').onclick=()=>{$('btnAyuda').click();};
  }else if(falloDef==='red'){
    aviso(tr('load.netFail'),{error:true});
    $('avisoRetry').onclick=cargarCoberturaNacional;
  }else{
    if(!window.ISOCRONAS){
      aviso(tr('load.doneNoFile'),{ocultarEn:0});
      $('avisoDescargar').onclick=descargarIsocronas;
    }else{
      aviso(tr('load.ready'),{ocultarEn:7000});
    }
  }
  refrescarVeredictoPendiente();
}

/* =====================================================================
   Paso 1: territorio (solo enfoca; la cobertura ya está pintada)
===================================================================== */
function poblarRegiones(){
  const selReg=$('selRegion');
  const prev=selReg.value;
  selReg.querySelector('option[value=""]').textContent=tr('p1.regionAll',{total:ESTS.length});
  /* quita opciones ya agregadas (conserva el placeholder "Todo Chile") */
  [...selReg.querySelectorAll('option')].forEach(o=>{ if(o.value!=='') o.remove(); });
  const porRegion={};
  ESTS.forEach(e=>porRegion[e.codregion]=(porRegion[e.codregion]||0)+1);
  /* de norte a sur, como se nombran en Chile (no por código) */
  const NS=[15,1,2,3,4,5,13,6,7,16,8,9,14,10,11,12];
  const feats=[...REG.features].sort((a,b)=>NS.indexOf(a.properties.codregion)-NS.indexOf(b.properties.codregion));
  for(const f of feats){
    const cod=f.properties.codregion, n=porRegion[cod]||0;
    const o=document.createElement('option');
    o.value=cod;
    const est = n===1 ? tr('est.one') : tr('est.many');
    o.textContent = n? tr('regionOpt',{region:regionLabel(f.properties.Region),n,est})
                      : tr('regionOptNone',{region:regionLabel(f.properties.Region),est});
    selReg.appendChild(o);
  }
  if(prev) selReg.value=prev;
}
/* todas las comunas de la región, agrupadas por provincia: la cobertura está calculada para
   cada una, tenga o no un establecimiento */
function poblarComunas(cod){
  const sel=$('selComuna');
  sel.innerHTML='';
  const comunas=COM.features.filter(f=>f.properties.codregion===+cod);
  if(!comunas.length){ sel.disabled=true; sel.innerHTML=`<option value="">${tr('comunaNone')}</option>`; return; }
  sel.disabled=false;
  sel.innerHTML=`<option value="">${tr('comunaAll')}</option>`;
  const conEst=new Set(ESTS.map(e=>e.cod_comuna));
  const porProv={};
  comunas.forEach(f=>{ const p=f.properties.Provincia||''; (porProv[p]=porProv[p]||[]).push(f.properties); });
  Object.keys(porProv).sort((a,b)=>a.localeCompare(b,'es')).forEach(p=>{
    const g=document.createElement('optgroup'); g.label=tr('provincia',{name:p});
    porProv[p].sort((a,b)=>a.Comuna.localeCompare(b.Comuna,'es')).forEach(c=>{
      const o=document.createElement('option'); o.value=c.cod_comuna;
      o.textContent=conEst.has(c.cod_comuna)? tr('comunaConEst',{name:c.Comuna}) : c.Comuna;
      g.appendChild(o);
    });
    sel.appendChild(g);
  });
}
function irARegion(cod){
  S.region=cod; S.comuna='';
  if(S.filtroHosp.size){ S.filtroHosp.clear(); renderHospChips(); }
  actualizarReset(); $('btnReset').classList.toggle('on',!!cod);
  deseleccionarHospital(); limpiarPunto();
  if(!cod){
    $('selComuna').disabled=true;
    $('selComuna').innerHTML=`<option value="">${tr('p1.comunaFirst')}</option>`;
    dibujarContorno(null);
    map.flyToBounds(CHILE_BOUNDS,{duration:.8});
    refrescarVisibles(); actualizarCobertura();
    return;
  }
  poblarComunas(cod);
  const f=REG.features.find(x=>x.properties.codregion===+cod);
  dibujarContorno(f);
  if(f) map.flyToBounds(L.geoJSON(f).getBounds().pad(.06),{duration:.8});
  refrescarVisibles(); actualizarCobertura();
}
function irAComuna(id){
  S.comuna=id;
  deseleccionarHospital(); limpiarPunto();
  if(!id){ irARegion(S.region); return; }
  const f=COM.features.find(x=>x.properties.cod_comuna===+id);
  dibujarContorno(f);
  if(f) map.flyToBounds(L.geoJSON(f).getBounds().pad(.12),{duration:.7});
  refrescarVisibles(); actualizarCobertura();
}

/* =====================================================================
   Buscador de establecimientos con selección múltiple
===================================================================== */
function renderHospChips(){
  const box=$('hospChips');
  const sel=[...S.filtroHosp].map(id=>ESTS.find(e=>e.id===id));
  box.innerHTML = sel.map(e=>
    `<span class="chip"><span title="${e.name}">${e.name}</span>
       <button data-quita="${e.id}" aria-label="${tr('chip.remove',{name:e.name})}">✕</button></span>`).join('')
    + (sel.length? `<span class="chip limpiar" id="chipLimpiar">${tr('chip.clear',{n:sel.length})}</span>` : '');
  $('hospHint').hidden = true;
  if(typeof actualizarReset==='function') actualizarReset();
  box.querySelectorAll('[data-quita]').forEach(b=>b.onclick=()=>{
    S.filtroHosp.delete(+b.dataset.quita);
    renderHospChips(); refrescarVisibles(); encuadrarSeleccion();
  });
  const lim=$('chipLimpiar');
  if(lim) lim.onclick=()=>{ S.filtroHosp.clear(); renderHospChips(); refrescarVisibles();
    aviso(tr('chip.clearedAll'),{ocultarEn:4000}); };
  actualizarCobertura();          // la tarjeta sigue a los establecimientos elegidos
}
function encuadrarSeleccion(){
  const sel=[...S.filtroHosp].map(id=>ESTS.find(e=>e.id===id));
  if(!sel.length) return;
  const b=L.latLngBounds(sel.map(e=>[e.lat,e.lon]));
  map.flyToBounds(b.pad(.35),{duration:.7,maxZoom:11});
}
function renderHospSug(q){
  const caja=$('hospSug');
  const nq=norm(q);
  if(nq.length<2){ caja.hidden=true; caja.innerHTML=''; return; }
  const hits=ESTS.filter(e=>norm(e.name+' '+e.comuna).includes(nq)).slice(0,8);
  if(!hits.length){ caja.innerHTML=`<button disabled>${tr('sug.none')}</button>`; caja.hidden=false; return; }
  caja.innerHTML=hits.map(e=>
    `<button data-id="${e.id}"><span class="ck ${S.filtroHosp.has(e.id)?'on':''}"></span>
       <span class="txt">${e.name}<small>${e.comuna} · ${regionLabel(e.region)}</small></span></button>`).join('');
  caja.hidden=false;
  caja.querySelectorAll('button[data-id]').forEach(b=>b.onclick=ev=>{
    ev.stopPropagation();
    const id=+b.dataset.id;
    if(S.filtroHosp.has(id)) S.filtroHosp.delete(id); else S.filtroHosp.add(id);
    b.querySelector('.ck').classList.toggle('on',S.filtroHosp.has(id));
    renderHospChips(); refrescarVisibles(); encuadrarSeleccion();
  });
}

/* =====================================================================
   Paso 3: tarjeta de cobertura (país, región, comuna, establecimiento)
   Datos: data/cobertura.js (Censo 2024, manzanas censales).
   Cada área trae: per (personas en manzanas), c30/c45/c60 (personas a ese
   tiempo o menos), ter30/ter45/ter60 (% de superficie), pob_total (Censo
   completo), p60 (personas de 60 años o más en manzanas).
===================================================================== */
const pct=(a,b)=>b>0? a/b*100 : 0;
const fmtPct=v=>`${fmt(v)}%`;
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');

/* promedios nacionales de los indicadores de salud, para comparar cada región */
function calcularNacional(){
  let w=0,hta=0,dm=0;
  Object.values(COB.regiones).forEach(r=>{ const p=r.pob_total||0; w+=p; hta+=r.hta*p; dm+=r.dm*p; });
  const n=COB.nacional||{};
  S.nacionalSalud={hta:w?hta/w:0, dm:w?dm/w:0, m60:pct(n.p60||0,n.per||0)};
}

/* bandas excluyentes de una población: hasta 30, de 30 a 45, de 45 a 60 y más de 60 */
function bandasPob(d){
  const per=d.per||0;
  return {per, b30:pct(d.c30,per), b45:pct(d.c45-d.c30,per), b60:pct(d.c60-d.c45,per), bf:pct(per-d.c60,per),
          h30:pct(d.c30,per), h45:pct(d.c45,per), h60:pct(d.c60,per)};
}
function segbarHTML(b,clase=''){
  return `<div class="segbar ${clase}" aria-hidden="true">
    ${b.b30>0?`<span class="b30" style="width:${b.b30}%"></span>`:''}${b.b45>0?`<span class="b45" style="width:${b.b45}%"></span>`:''}${b.b60>0?`<span class="b60" style="width:${b.b60}%"></span>`:''}${b.bf>0?`<span class="bfuera" style="width:${b.bf}%"></span>`:''}
  </div>`;
}
/* población: barra por bandas y leyenda con valores acumulados (hasta 30, hasta 45, hasta 60) */
/* «de» trae el área con su preposición y artículo: «de Chile», «de la Región de Atacama» */
function bloquePoblacion(d,de){
  const b=bandasPob(d);
  const filas=[[30,TIER_COLOR[30],b.h30,d.c30],[45,TIER_COLOR[45],b.h45,d.c45],[60,TIER_COLOR[60],b.h60,d.c60]];
  const resumen=tr('cob.pobAria',{a:fmtPct(b.h30),b:fmtPct(b.h45),c:fmtPct(b.h60)});
  let nota='';
  if(d.pob_total){
    const p=pct(d.per,d.pob_total);
    nota=`<p class="cob-nota">${tr('cob.enManzanas',{p:fmt(p),de:esc(de),n:fmt(d.per,0),tot:fmt(d.pob_total,0)})}</p>`;
  }
  return `<div class="cob-sec">
    <h4>${tr('cob.pobTitle')}<small>${tr('cob.pobSub')}</small></h4>
    <div role="img" aria-label="${esc(resumen)}">${segbarHTML(b)}</div>
    <div class="seg-leyenda">
      ${filas.map(([t,c,v,n])=>`<span class="sw" style="background:${c}"></span><span>${tr('cob.hasta',{t})}</span><span class="v">${fmtPct(v)}</span>
        <span class="p">${tr('cob.personas',{n:fmt(n,0)})}</span>`).join('')}
      <span class="sw" style="background:#C9D1D6"></span><span>${tr('cob.mas60')}</span><span class="v">${fmtPct(b.bf)}</span>
      <span class="p">${tr('cob.personas',{n:fmt(b.per-d.c60,0)})}</span>
    </div>${nota}
  </div>`;
}
function bloqueTerritorio(d,de){
  return `<div class="cob-sec">
    <h4>${tr('cob.terTitle')}<small>${tr('cob.terSub',{de:esc(de)})}</small></h4>
    <div class="ter-fila">${TIERS.map(t=>`<div><b><i style="background:${TIER_COLOR[t]}"></i>${fmtPct(d['ter'+t])}</b><span>${tr('cob.hasta',{t})}</span></div>`).join('')}</div>
  </div>`;
}
function deltaTxt(v,n){
  const d=v-n;
  if(Math.abs(d)<0.05) return tr('risk.igual');
  return tr(d>0?'risk.sobre':'risk.bajo',{v:fmt(Math.abs(d))});
}
/* hipertensión y diabetes en tratamiento (CASEN 2022) y 60+ (Censo 2024) de una región */
function bloqueSalud(cod,titulo){
  const r=COB.regiones[cod], ns=S.nacionalSalud;
  if(!r) return '';
  const m60=pct(r.p60,r.per);
  const item=(v,n,lbl)=>`<div class="rk"><b>${fmtPct(v)}</b><span>${lbl}</span><span class="delta">${deltaTxt(v,n)}</span></div>`;
  return `<div class="cob-sec riesgo">
    <h4>${titulo}<small>${tr('risk.fuente')}</small></h4>
    <div class="fila">${item(r.hta,ns.hta,tr('risk.hta'))}${item(r.dm,ns.dm,tr('risk.dm'))}${item(m60,ns.m60,tr('risk.m60'))}</div>
  </div>`;
}
function cabecera(nombre,ambito){
  return `<div class="cob-head"><div class="nom">${esc(nombre)}<span class="amb">${ambito}</span></div><span class="fuente-chip">${tr('cob.censo')}</span></div>`;
}
function nEstTxt(n){ return n===1? tr('cob.nEst1') : n? tr('cob.nEst',{n}) : tr('cob.nEst0'); }

/* ranking de regiones por población a 45 minutos o menos; un clic lleva a la región */
function bloqueRanking(){
  const filas=REG.features.map(f=>{ const cod=f.properties.codregion, r=COB.regiones[cod];
      return r? {cod, nombre:nombreCorto(f.properties.Region), b:bandasPob(r)} : null; })
    .filter(Boolean).sort((a,b)=>b.b.h45-a.b.h45);
  return `<div class="cob-sec">
    <h4>${tr('cob.rankTitle')}<small>${tr('cob.rankSub')}</small></h4>
    <div class="ranking">${filas.map(x=>`<button class="rk-fila${+S.region===x.cod?' sel':''}" data-region="${x.cod}"
        aria-label="${esc(tr('cob.rankAria',{name:x.nombre,v:fmtPct(x.b.h45)}))}">
        <span class="n" title="${esc(x.nombre)}">${esc(x.nombre)}</span>${segbarHTML(x.b,'fina')}<span class="v">${fmtPct(x.b.h45)}</span></button>`).join('')}</div>
  </div>`;
}
/* comunas de la región con más personas a más de 60 minutos */
function bloquePeores(cod){
  const filas=COM.features.filter(f=>f.properties.codregion===cod).map(f=>{
      const c=COB.comunas[f.properties.cod_comuna]; return c&&c.per>0? {id:f.properties.cod_comuna, nombre:f.properties.Comuna, fuera:c.per-c.c60, p:pct(c.per-c.c60,c.per)} : null; })
    .filter(x=>x && x.fuera>=1).sort((a,b)=>b.fuera-a.fuera).slice(0,5);
  return `<div class="cob-sec">
    <h4>${tr('cob.peoresTitle')}</h4>
    ${filas.length? filas.map(x=>`<div class="hosp-item"><span class="nm">${esc(x.nombre)}<small>${tr('cob.peoresDet',{n:fmt(x.fuera,0),p:fmtPct(x.p)})}</small></span>
        <a href="#" data-comuna="${x.id}">${tr('cob.see')}</a></div>`).join('')
      : `<p class="hint" style="margin:0">${tr('cob.peoresVacio')}</p>`}
  </div>`;
}
function bloqueEstablecimientos(lista,titulo,vacio){
  return `<div class="cob-sec">
    <h4>${titulo}</h4>
    ${lista.length? lista.map(h=>{ const a=COB.establecimientos[h.id];
        return `<div class="hosp-item"><span class="nm">${esc(h.name)}${a?`<small>${tr('cob.alcance',{a:fmt(a.c30,0),b:fmt(a.c45,0),c:fmt(a.c60,0)})}</small>`:''}</span>
          <a href="#" data-vuela="${h.id}">${tr('cob.see')}</a></div>`; }).join('')
      : `<p class="hint" style="margin:0">${vacio}</p>`}
  </div>`;
}

function actualizarCobertura(){
  const card=$('cobCard');
  if(!COB.nacional){ card.innerHTML=`<div class="cob-empty">${tr('cob.sinDatos')}</div>`; return; }

  /* establecimiento destacado: personas que alcanza con sus propias isócronas */
  if(S.sel!==null){
    const e=ESTS.find(x=>x.id===S.sel), a=COB.establecimientos[e.id];
    card.innerHTML=`${cabecera(e.name,`${esc(e.comuna)}, ${esc(regionLabel(e.region))}`)}
      ${a?`<div class="cob-sec"><h4>${tr('cob.hospTitle')}<small>${tr('cob.hospSub')}</small></h4>
        <div class="seg-leyenda">${TIERS.map(t=>`<span class="sw" style="background:${TIER_COLOR[t]}"></span><span>${tr('cob.hasta',{t})}</span><span class="v">${fmt(a['c'+t],0)}</span>
          <span class="p">${tr('cob.km2',{v:fmt(a['km2_'+t],0)})}</span>`).join('')}</div></div>`:''}
      ${bloqueSalud(e.codregion,tr('risk.regTitle'))}
      <div class="cob-acciones">
        <a href="https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lon}" target="_blank" rel="noopener">${tr('cob.route')}</a>
        <button id="btnSoltar">${tr('cob.drop')}</button>
      </div>`;
    $('btnSoltar').onclick=deseleccionarHospital;
    return;
  }

  /* establecimientos elegidos en el buscador */
  if(S.filtroHosp.size){
    const lista=[...S.filtroHosp].map(id=>ESTS.find(e=>e.id===id)).filter(Boolean);
    card.innerHTML=`${cabecera(tr('cob.selTitle'),tr('cob.selSub'))}${bloqueEstablecimientos(lista,tr('cob.selLista'),'')}`;
    enlazarTarjeta(card); return;
  }

  /* país */
  if(!S.region){
    const n=COB.nacional;
    const de=tr('de.pais');
    card.innerHTML=`${cabecera(tr('cob.pais'),nEstTxt(ESTS.length))}
      ${bloquePoblacion(n,de)}${bloqueTerritorio(n,de)}${bloqueRanking()}`;
    enlazarTarjeta(card); return;
  }

  const cod=+S.region;
  const reg=REG.features.find(f=>f.properties.codregion===cod);
  const nombreReg=regionLabel(reg.properties.Region);
  const r=COB.regiones[cod];

  /* región */
  if(!S.comuna){
    const de=tr('de.region',{region:nombreReg});
    card.innerHTML=`${cabecera(nombreReg,nEstTxt(r?r.n_est:0))}
      ${r?bloquePoblacion(r,de)+bloqueTerritorio(r,de):''}
      ${bloqueSalud(cod,tr('risk.factTitle'))}${bloquePeores(cod)}`;
    enlazarTarjeta(card); return;
  }

  /* comuna */
  const fCom=COM.features.find(x=>x.properties.cod_comuna===+S.comuna);
  const c=COB.comunas[+S.comuna];
  const nombreCom=fCom?fCom.properties.Comuna:'';
  const hosps=ESTS.filter(e=>e.cod_comuna===+S.comuna);
  const de=tr('de.comuna',{name:nombreCom});
  let pobl='';
  if(c && c.per>0) pobl=bloquePoblacion(c,de);
  else if(c) pobl=`<div class="cob-sec"><p class="cob-nota" style="margin:0">${tr('cob.sinManzanas',{tot:fmt(c.pob_total||0,0)})}</p></div>`;
  card.innerHTML=`${cabecera(nombreCom,`${tr('cob.comunaDe',{region:esc(nombreReg)})}`)}
    ${pobl}${c?bloqueTerritorio(c,de):''}
    ${bloqueEstablecimientos(hosps,hosps.length?tr('cob.comHosps'):tr('cob.comNoHosps'),tr('cob.comVecinas'))}`;
  enlazarTarjeta(card);
}
/* si el comienzo de la tarjeta quedó fuera de la vista (se eligió algo al final de una lista
   larga), se sube hasta el título del paso 3 */
function verTarjeta(){
  const sec=$('cobCard').closest('.paso');
  if(sec.getBoundingClientRect().top < document.querySelector('header.top').getBoundingClientRect().bottom)
    sec.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
/* clics dentro de la tarjeta: región del ranking, comuna de la lista o establecimiento */
function enlazarTarjeta(card){
  card.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{
    $('selRegion').value=b.dataset.region; irARegion(b.dataset.region); verTarjeta();
  });
  card.querySelectorAll('[data-comuna]').forEach(a=>a.onclick=ev=>{
    ev.preventDefault(); $('selComuna').value=a.dataset.comuna; irAComuna(a.dataset.comuna); verTarjeta();
  });
  card.querySelectorAll('[data-vuela]').forEach(a=>a.onclick=ev=>{
    ev.preventDefault();
    const e=ESTS.find(x=>x.id===+a.dataset.vuela), g=S.iso[e.id]&&S.iso[e.id][30];
    /* encuadra su área de 30 minutos, que es la que resume el popup */
    if(g) map.flyToBounds(L.geoJSON(g).getBounds().pad(.08),{duration:.7,maxZoom:12});
    else map.flyTo([e.lat,e.lon],12,{duration:.7});
    seleccionarHospital(e.id); verTarjeta();
  });
}

/* =====================================================================
   Paso 4: consulta de punto y modo emergencia
===================================================================== */
function activarPunto(){
  S.puntoModo=!S.puntoModo;
  $('btnPunto').classList.toggle('armado',S.puntoModo);
  $('mainMap').classList.toggle('crosshair',S.puntoModo);
  if(S.puntoModo) aviso(tr('punto.clickMap'),{ocultarEn:4000});
}
function clicEnMapa(ev){
  if(S.simModo){ colocarSim(ev.latlng.lat,ev.latlng.lng); return; }
  if(S.puntoModo){
    S.puntoModo=false;
    $('btnPunto').classList.remove('armado');
    $('mainMap').classList.remove('crosshair');
    evaluarPunto(ev.latlng.lat,ev.latlng.lng,false);
    return;
  }
  deseleccionarHospital();
}
function sinGPS(motivo){
  aviso(motivo+tr('gps.hint'),{error:true,ocultarEn:9000});
  const inp=$('inpDir');
  inp.focus(); inp.scrollIntoView({behavior:'smooth',block:'center'});
}
function usarGPS(){
  if(!navigator.geolocation){ sinGPS(tr('gps.noGeo')); return; }
  if(!window.isSecureContext){
    sinGPS(tr('gps.insecure'));
    return;
  }
  aviso(tr('gps.getting'));
  navigator.geolocation.getCurrentPosition(
    p=>{ evaluarPunto(p.coords.latitude,p.coords.longitude,true); },
    err=>{ sinGPS(err && err.code===1 ? tr('gps.denied') : tr('gps.fail')); },
    {enableHighAccuracy:true,timeout:9000});
}

/* ---------- búsqueda de dirección (Nominatim / OpenStreetMap) ---------- */
function debounce(fn,ms){ let t; return (...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);}; }
const buscarDireccion=debounce(async q=>{
  const caja=$('dirSug');
  if(q.trim().length<3){ caja.hidden=true; caja.innerHTML=''; return; }
  try{
    const url='https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=cl&limit=5&accept-language='+window.I18N.lang()+'&q='
      +encodeURIComponent(q);
    const res=await fetch(url);
    if(!res.ok) throw new Error(res.status);
    const lista=await res.json();
    if(!lista.length){ caja.innerHTML=`<button disabled>${tr('dir.noResults')}</button>`; caja.hidden=false; return; }
    caja.innerHTML=lista.map((r,i)=>{
      const partes=r.display_name.split(', ');
      return `<button data-i="${i}"><b>${partes.slice(0,2).join(', ')}</b><small>${partes.slice(2,5).join(', ')}</small></button>`;
    }).join('');
    caja.hidden=false;
    caja.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{
      const r=lista[+b.dataset.i];
      caja.hidden=true;
      $('inpDir').value=r.display_name.split(', ').slice(0,2).join(', ');
      evaluarPunto(+r.lat,+r.lon,false);
    });
  }catch(e){
    caja.innerHTML=`<button disabled>${tr('dir.error')}</button>`; caja.hidden=false;
  }
},450);
function evaluarPunto(lat,lon,esEmergencia,silencioso=false){
  S.ultimoPunto={lat,lon,esEmergencia};
  if(!silencioso) aviso(null);
  if(puntoMarker) map.removeLayer(puntoMarker);
  puntoMarker=L.marker([lat,lon],{icon:L.divIcon({className:'',iconSize:[16,16],iconAnchor:[8,8],
    html:'<div class="punto-marker"></div>'})}).addTo(map);

  const pt=[lon,lat];
  const fCom=COM.features.find(f=>dentroDeGeom(pt,f.geometry));

  let mejor=null, algunaCargada=Object.keys(S.iso).length>0;
  for(const e of ESTS){
    if(!S.iso[e.id]) continue;
    for(const t of TIERS){
      if(S.iso[e.id][t] && dentroDeGeom(pt,S.iso[e.id][t])){ if(mejor===null||t<mejor) mejor=t; }
    }
    if(mejor===30) break;
  }

  const cercanos=ESTS.map(e=>({e,d:haversine([lat,lon],[e.lat,e.lon])}))
    .sort((a,b)=>a.d-b.d).slice(0,3);

  const box=$('puntoRes'); box.classList.add('on');
  let veredicto;
  /* texto oscuro sobre un fondo suave del color del tiempo: se lee bien también en amarillo */
  if(mejor!==null){
    veredicto=`<div class="veredicto" style="--c:${TIER_COLOR[mejor]}">
      <span class="big">≤ ${mejor} min</span><span>${tr('ver.reach')}</span></div>`;
  }else if(algunaCargada){
    veredicto=`<div class="veredicto" style="--c:${COLOR_FUERA}">
      <span class="big">&gt; 60 min</span><span>${tr('ver.out')}</span></div>`;
  }else{
    veredicto=`<div class="veredicto" style="--c:${COLOR_FUERA}"><span>${tr('ver.pending')}</span></div>`;
  }
  box.innerHTML=`
    <div class="pr-head"><b>${esEmergencia?tr('pr.myLoc'):tr('pr.point')}${fCom?`, ${fCom.properties.Comuna}`:''}</b>
      <button id="prCerrar">${tr('pr.remove')}</button></div>
    ${veredicto}
    <div class="sub-lbl">${tr('pr.nearest')}</div>
    ${cercanos.map(({e,d})=>`<div class="hosp-item">
      <span class="km">${fmt(d)} km</span>
      <span class="nm">${e.name}<small>${e.comuna}</small></span>
      <a href="https://www.google.com/maps/dir/?api=1&origin=${lat},${lon}&destination=${e.lat},${e.lon}" target="_blank" rel="noopener">${tr('pr.route')}</a>
    </div>`).join('')}`;
  $('prCerrar').onclick=limpiarPunto;
  box.scrollIntoView({behavior:'smooth',block:'nearest'});

  if(!silencioso) map.flyTo([lat,lon],Math.max(map.getZoom(),11),{duration:.7});
}
function refrescarVeredictoPendiente(){
  if(S.ultimoPunto && $('puntoRes').classList.contains('on')){
    const p=S.ultimoPunto;
    evaluarPunto(p.lat,p.lon,p.esEmergencia,true);
  }
}
function limpiarPunto(){
  S.ultimoPunto=null;
  $('puntoRes').classList.remove('on'); $('puntoRes').innerHTML='';
  if(puntoMarker){ map.removeLayer(puntoMarker); puntoMarker=null; }
}

/* =====================================================================
   Funciones avanzadas: establecimiento simulado (temporal, no se guarda)
===================================================================== */
const SIM_COLOR='#8C4799';
function iconoSim(){
  return L.divIcon({className:'pin-h',iconSize:[29,29],iconAnchor:[14,28],
    html:`<svg width="29" height="29" viewBox="0 0 26 26"><path d="M13 0C6.4 0 1 5.2 1 11.6 1 20 13 26 13 26s12-6 12-14.4C25 5.2 19.6 0 13 0Z" fill="${SIM_COLOR}" stroke="#fff" stroke-width="1.4" stroke-dasharray="3,2"/><circle cx="13" cy="11.3" r="7" fill="#fff"/><path d="M13 6.9v8.8M8.6 11.3h8.8" stroke="${SIM_COLOR}" stroke-width="2.1" stroke-linecap="round"/></svg>`});
}
function armarSim(){
  quitarSim();
  S.simModo=true; S.puntoModo=false;
  $('btnPunto').classList.remove('armado');
  $('btnSim').classList.add('armado');
  $('mainMap').classList.add('crosshair');
  aviso(tr('sim.clickWhere'),{ocultarEn:5000});
}
function desarmarSim(){
  S.simModo=false;
  $('btnSim').classList.remove('armado');
  $('mainMap').classList.remove('crosshair');
}
async function colocarSim(lat,lon){
  desarmarSim();
  const fCom=COM.features.find(f=>dentroDeGeom([lon,lat],f.geometry));
  S.sim={lat,lon,capas:[],
    marker:L.marker([lat,lon],{icon:iconoSim(),title:tr('sim.markerTitle')}).addTo(map)};
  $('leySim').hidden=false;
  const caja=$('simRes'); caja.classList.add('on');
  caja.innerHTML=`<div class="pr-head"><b>${tr('sim.name')}${fCom?`, ${fCom.properties.Comuna}`:''}</b>
      <button id="simQuitar">${tr('pr.remove')}</button></div>
    <p class="hint" style="margin:0">${tr('sim.calc')}</p>`;
  $('simQuitar').onclick=quitarSim;
  map.flyTo([lat,lon],Math.max(map.getZoom(),9),{duration:.6});
  try{
    const res=await fetch(ORS_URL,{method:'POST',
      headers:{'Authorization':orsKey(),'Content-Type':'application/json'},
      body:JSON.stringify({locations:[[lon,lat]],range:[1800,2700,3600],range_type:'time',location_type:'start'})});
    if(!res.ok) throw new Error('HTTP '+res.status);
    const gj=await res.json();
    if(!S.sim) return; // la quitaron mientras calculaba
    const areas={};
    (gj.features||[]).sort((x,y)=>y.properties.value-x.properties.value).forEach(f=>{
      const min=Math.round(f.properties.value/60);
      if(!TIERS.includes(min)) return;
      areas[min]=areaGeomKm2(f.geometry);
      const capa=L.geoJSON(f,{pane:'isoSim'+min,style:{color:SIM_COLOR,weight:2.2,dashArray:'7,6',opacity:1,
        fillColor:TIER_COLOR[min],fillOpacity:1}})
        .bindTooltip(tr('sim.tooltip',{t:min}),{sticky:true}).addTo(map);
      S.sim.capas.push(capa);
    });
    caja.innerHTML=`<div class="pr-head"><b>${tr('sim.name')}${fCom?`, ${fCom.properties.Comuna}`:''}</b>
        <button id="simQuitar">${tr('pr.remove')}</button></div>
      <div class="veredicto" style="--c:${SIM_COLOR}"><span>${tr('sim.ready')}</span></div>
      ${[30,45,60].map(t=>areas[t]!=null?`<div class="hosp-item">
        <span style="width:12px;height:12px;border-radius:3px;background:${TIER_COLOR[t]};flex:none"></span>
        <span class="km">≤ ${t} min</span>
        <span class="nm">${tr('sim.cover',{v:fmt(areas[t],0)})}</span></div>`:'').join('')}
      <p class="hint" style="margin:8px 0 0">${tr('sim.tempNote')}</p>
      <div class="punto-btns" style="margin-top:9px">
        <button class="pbtn" id="simReubicar">${tr('sim.relocate')}</button>
        <button class="pbtn" id="simQuitar2">${tr('sim.removeSim')}</button>
      </div>`;
    $('simQuitar').onclick=quitarSim;
    $('simQuitar2').onclick=quitarSim;
    $('simReubicar').onclick=armarSim;
  }catch(err){
    if(!S.sim) return;
    caja.innerHTML=`<div class="pr-head"><b>${tr('sim.name')}</b><button id="simQuitar">${tr('pr.remove')}</button></div>
      <div class="veredicto" style="--c:#C8102E"><span>${tr('sim.err')}</span></div>
      <div class="punto-btns"><button class="pbtn" id="simReintentar">${tr('sim.retry')}</button>
      <button class="pbtn" id="simQuitar2">${tr('pr.remove')}</button></div>`;
    $('simQuitar').onclick=quitarSim; $('simQuitar2').onclick=quitarSim;
    $('simReintentar').onclick=()=>colocarSim(lat,lon);
  }
}
function quitarSim(){
  if(S.sim){
    map.removeLayer(S.sim.marker);
    S.sim.capas.forEach(c=>map.removeLayer(c));
    S.sim=null;
  }
  $('leySim').hidden=true;
  const caja=$('simRes'); caja.classList.remove('on'); caja.innerHTML='';
}

/* =====================================================================
   Ayudas: bienvenida, modal, popovers “?”
===================================================================== */
function abrirAyuda(){
  try{ $('inpKey').value=localStorage.getItem('acv_key')||''; }catch(e){}
  $('veloAyuda').classList.add('on');
  setTimeout(()=>$('ayudaCerrar').focus(),30);
}
function wireAyudas(){
  const bienv=$('veloBienv'), ayuda=$('veloAyuda');
  try{ if(!localStorage.getItem('acv_bienv')) bienv.classList.add('on'); }catch(e){ bienv.classList.add('on'); }
  $('btnEmpezar').onclick=()=>{ if($('chkNoMostrar').checked) try{localStorage.setItem('acv_bienv','1');}catch(e){}
    bienv.classList.remove('on'); };
  $('btnGuia').onclick=()=>bienv.classList.add('on');
  $('btnAyuda').onclick=abrirAyuda;
  $('linkAyudaFoot').onclick=ev=>{ev.preventDefault();abrirAyuda();};
  $('ayudaCerrar').onclick=()=>ayuda.classList.remove('on');
  [bienv,ayuda].forEach(v=>v.addEventListener('click',ev=>{ if(ev.target===v) v.classList.remove('on'); }));
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'){bienv.classList.remove('on');ayuda.classList.remove('on');$('popQ').classList.remove('on');
    if(S.puntoModo) activarPunto();
    if(S.simModo) desarmarSim(); } });
  $('inpKey').addEventListener('change',ev=>{ try{localStorage.setItem('acv_key',ev.target.value.trim());}catch(e){} actualizarEstadoSim(); });
  $('inpKey').addEventListener('input',actualizarEstadoSim);
  document.addEventListener('click',ev=>{ const a=ev.target.closest('[data-abre-ayuda]'); if(a){ ev.preventDefault(); abrirAyuda(); } });
  $('btnCSV').onclick=ev=>{ ev.preventDefault(); descargarCSV(); };
  $('btnCSVCom').onclick=ev=>{ ev.preventDefault(); descargarCSVComunas(); };
  $('btnExpIso').onclick=ev=>{ ev.preventDefault(); descargarIsocronas(); };

  const pop=$('popQ');
  document.querySelectorAll('.q').forEach(q=>{
    q.addEventListener('click',ev=>{
      ev.stopPropagation();
      if(pop.classList.contains('on') && pop._src===q){ pop.classList.remove('on'); return; }
      pop.textContent=tr(q.dataset.qk); pop._src=q;
      const r=q.getBoundingClientRect();
      pop.style.left=Math.max(10,Math.min(window.innerWidth-290,r.left-22))+'px';
      pop.style.top=(r.bottom+10)+'px';
      pop.classList.add('on');
    });
  });
  document.addEventListener('click',()=>pop.classList.remove('on'));
}
function descargarIsocronas(){
  const faltan=ESTS.length-Object.keys(S.iso).length;
  if(faltan>0){
    aviso(tr('exp.missing',{n:faltan,total:ESTS.length}),{error:true,ocultarEn:7000});
    return;
  }
  const contenido='// Coberturas precalculadas ('+ESTS.length+' establecimientos x 30/45/60 min).\n'+
    '// Generado desde la app · método: OpenRouteService driving-car (tesis I. Guajardo, DIINF-USACH).\n'+
    'window.ISOCRONAS='+JSON.stringify(S.iso)+';';
  const blob=new Blob([contenido],{type:'text/javascript;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='isocronas.js';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  aviso(tr('exp.done'),{ocultarEn:9000});
}
/* textos de la ayuda que dependen de los datos o de si la app trae clave del proyecto */
function textosDinamicos(){
  $('txtQue').innerHTML=tr('ayuda.p.que',{total:ESTS.length});
  $('txtDatos').innerHTML=tr('ayuda.p.datos',{total:ESTS.length});
  const n=COB.nacional;
  if(n) $('txtCob').innerHTML=tr('ayuda.p.cob',{p:fmt(pct(n.per,n.pob_total))});
  $('txtClave').innerHTML=tr(claveProyecto()?'ayuda.box.iso':'ayuda.box.isoSinClave');
  actualizarEstadoSim();
}
/* sin ninguna clave de OpenRouteService no se puede simular: se avisa en vez de fallar después */
function actualizarEstadoSim(){
  const hay=!!orsKey();
  $('simSinClave').hidden=hay; $('btnSim').disabled=!hay;
}
function descargarCSVComunas(){
  const cols=['cod_comuna','comuna','provincia','region','poblacion_censo2024','personas_en_manzanas',
    'personas_hasta_30min','personas_hasta_45min','personas_hasta_60min','pct_hasta_30min','pct_hasta_45min','pct_hasta_60min',
    'pct_superficie_30min','pct_superficie_45min','pct_superficie_60min','superficie_km2','establecimientos'];
  const regNom={}; REG.features.forEach(f=>regNom[f.properties.codregion]=f.properties.Region);
  const q=v=>`"${String(v).replace(/"/g,'""')}"`;
  const p2=(a,b)=>b>0? (a/b*100).toFixed(2) : '';
  const filas=[cols.join(',')];
  COM.features.slice().sort((a,b)=>a.properties.cod_comuna-b.properties.cod_comuna).forEach(f=>{
    const pr=f.properties, c=COB.comunas[pr.cod_comuna]; if(!c) return;
    filas.push([pr.cod_comuna,q(pr.Comuna),q(pr.Provincia||''),q(regNom[pr.codregion]||''),c.pob_total??'',c.per,
      c.c30,c.c45,c.c60,p2(c.c30,c.per),p2(c.c45,c.per),p2(c.c60,c.per),c.ter30,c.ter45,c.ter60,c.area_km2,c.n_est].join(','));
  });
  const blob=new Blob(['\ufeff'+filas.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='cobertura_comunas_censo2024.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
function descargarCSV(){
  const filas=[['id','codigo','nombre','comuna','provincia','region','lat','lon'].join(',')];
  ESTS.forEach(e=>filas.push([e.id??'',e.code??'',`"${e.name.replace(/"/g,'""')}"`,`"${e.comuna}"`,
    `"${e.provincia}"`,`"${e.region}"`,e.lat,e.lon].join(',')));
  const blob=new Blob(['\ufeff'+filas.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='establecimientos_acv_chile.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}

/* =====================================================================
   Eventos y arranque
===================================================================== */
function setModo(hosp){
  $('modoHosp').classList.toggle('on',hosp);  $('modoHosp').setAttribute('aria-pressed',hosp);
  $('modoTerr').classList.toggle('on',!hosp); $('modoTerr').setAttribute('aria-pressed',!hosp);
  $('modoHospBox').hidden=!hosp; $('modoTerrBox').hidden=hosp;
  if(hosp){
    if(S.region||S.comuna){
      S.region=''; S.comuna='';
      $('selRegion').value=''; $('selComuna').disabled=true;
      $('selComuna').innerHTML=`<option value="">${tr('p1.comunaFirst')}</option>`;
    }
    setTimeout(()=>$('inpHosp').focus(),60);
  }else{
    if(S.filtroHosp.size){ S.filtroHosp.clear(); renderHospChips(); }
    $('hospSug').hidden=true;
  }
  deseleccionarHospital(); limpiarPunto();
  refrescarVisibles(); actualizarCobertura(); actualizarReset();
  if(!S.region && !S.comuna && !S.filtroHosp.size) map.flyToBounds(CHILE_BOUNDS,{duration:.7});
}
function actualizarReset(){
  $('btnReset').classList.toggle('on', !!(S.region||S.comuna||S.filtroHosp.size));
}

function wire(){
  $('modoTerr').onclick=()=>setModo(false);
  $('modoHosp').onclick=()=>setModo(true);
  $('selRegion').addEventListener('change',ev=>irARegion(ev.target.value));
  $('selComuna').addEventListener('change',ev=>irAComuna(ev.target.value));
  $('btnReset').onclick=()=>{
    $('selRegion').value='';
    if(S.filtroHosp.size){ S.filtroHosp.clear(); renderHospChips(); }
    irARegion('');
  };
  TIERS.forEach(t=>$('t'+t).addEventListener('click',()=>alternarTier(t)));
  $('leyenda').querySelector('h4').addEventListener('click',()=>$('leyenda').classList.toggle('abierta'));
  $('leyenda').querySelector('h4').setAttribute('role','button');
  $('btnPunto').onclick=activarPunto;
  $('btnGPS').onclick=usarGPS;
  $('inpHosp').addEventListener('input',ev=>renderHospSug(ev.target.value));
  $('inpHosp').addEventListener('focus',ev=>renderHospSug(ev.target.value));
  document.addEventListener('click',ev=>{ if(!ev.target.closest('.hosp-box')) $('hospSug').hidden=true; });
  $('btnSim').onclick=()=>{ if(S.simModo) desarmarSim(); else armarSim(); };
  $('inpDir').addEventListener('input',ev=>buscarDireccion(ev.target.value));
  $('inpDir').addEventListener('keydown',ev=>{
    if(ev.key==='Enter'){ const b=$('dirSug').querySelector('button[data-i]'); if(b) b.click(); }
  });
  document.addEventListener('click',ev=>{ if(!ev.target.closest('.dir-box')) $('dirSug').hidden=true; });
}

/* =====================================================================
   i18n: selector ES/EN/PT del header y re-render en vivo al cambiar idioma
===================================================================== */
function wireIdioma(){
  document.querySelectorAll('.lang-btn').forEach(b=>{
    b.addEventListener('click',()=>window.I18N.setLang(b.dataset.lang));
  });
  window.I18N.applyStatic();   // traduce el HTML estático al idioma detectado
  window.I18N.syncSwitcher();
  window.I18N.onChange(()=>{
    /* re-render de todo lo dinámico conservando la selección actual */
    poblarRegiones();
    if(S.region){ const v=$('selComuna').value; poblarComunas(S.region); $('selComuna').value=v; }
    renderHospChips();
    if($('inpHosp')===document.activeElement) renderHospSug($('inpHosp').value);
    actualizarCobertura();
    textosDinamicos();
    actualizarLeyenda();
    if(S.sel!==null && marcadores[S.sel]){ const id=S.sel; S.sel=null; seleccionarHospital(id); }
    refrescarVeredictoPendiente();
    /* si hay una simulación en curso, se recalcula su tarjeta reubicándola */
    if(S.sim){ const {lat,lon}=S.sim; quitarSim(); colocarSim(lat,lon); }
  });
}

wireIdioma();
calcularNacional();
initMap();
poblarRegiones();
wire();
wireAyudas();
textosDinamicos();
actualizarLeyenda();
actualizarCobertura();
cargarCoberturaNacional();
