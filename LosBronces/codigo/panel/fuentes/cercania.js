// #147. Coordenadas, ubicación del dispositivo y distancias se procesan en este navegador.
(()=>{
'use strict';
const D=window.__DATOS, M=window.mapaRio, H=D.pluma;
const t=(es,en,pt)=>({en,pt})[document.getElementById('idioma').value]||es;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=(v,n=3)=>v.toLocaleString(t('es-CL','en-US','pt-BR'),{maximumFractionDigits:n});
const cantidad=v=>num(v,Math.abs(v)<.01?6:3);
const valor=v=>v==null?'—':cantidad(v)+' mg/L';
const fecha=v=>v.slice(8,10)+'/'+v.slice(5,7)+(v.length>10?' · '+v.slice(11,16):'');
const distancia=v=>v<1?num(v*1000,0)+' m':num(v,2)+' km';
const parametros=()=>({mn:t('Manganeso','Manganese','Manganês'),cu:t('Cobre','Copper','Cobre'),so4:t('Sulfato','Sulfate','Sulfato')});
const puntoValido=({lat,lon})=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
const recta=(a,b)=>6371*d3.geoDistance([a.lon,a.lat],[b.lon,b.lat]);
const destinos=new Set(D.destinos_riego.map(r=>r.codigo));
const canales=new Map(D.canales.map(c=>[c.codigo,c]));
const velocidades=new Map(D.simulaciones_canales.map(c=>[c.codigo,c.velocidad_m_s]));
// Misma geometría y perfil que mapa.js. Se inspecciona cada segmento, no solo sus vértices.
let trazos;
function red(){
 if(trazos)return trazos;
 trazos=[{coords:D.mapa_rio.map(p=>[p.lon,p.lat])}];
 for(const c of canales.values()){
  const matriz=canales.get(c.codigo_matriz),vel=velocidades.get(c.codigo);
  if(!destinos.has(c.codigo)||!Number.isFinite(matriz?.km_rio)||!(vel>0))continue;
  c.trazos.forEach((coords,j)=>{
   if(!(window.perfilesRiego[c.codigo]?.[j]?.length>=2))return;
   const d=[0];
   for(let i=1;i<coords.length;i++)d.push(d[i-1]+6371*d3.geoDistance(coords[i-1],coords[i]));
   if(d.at(-1)>0)trazos.push({coords,c,j,d,vel,matriz});
  });
 }
 return trazos;
}
function punto(v,i,f){
 const a=v.coords[i-1],b=v.coords[i];
 const r={lon:a[0]+(b[0]-a[0])*f,lat:a[1]+(b[1]-a[1])*f,i,f};
 if(!v.c){
  const u=D.mapa_rio[i-1],w=D.mapa_rio[i];
  return {...r,nombre:f===0?u.rio:w.rio,km:u.km+(w.km-u.km)*f,retraso:0};
 }
 const {d,c,j,matriz,vel}=v,largo=d.at(-1);
 const km=window.aguaEnMapa.kmCanal(c,j,(d[i-1]+f*(d[i]-d[i-1]))/largo,largo);
 if(!Number.isFinite(km))return null;
 return {...r,c,j,nombre:c.nombre,km:matriz.km_rio,recorrido:km,retraso:window.Rutas.atraso(km,vel)};
}
function buscar(origen){
 const cerca=[null,null],cos=Math.cos(origen.lat*Math.PI/180);
 for(const v of red()){
  const k=v.c?1:0;
  for(let i=1;i<v.coords.length;i++){
   const a=v.coords[i-1],b=v.coords[i];
   const x=(origen.lon-a[0])*cos,y=origen.lat-a[1],dx=(b[0]-a[0])*cos,dy=b[1]-a[1];
   const f=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
   const q=punto(v,i,f);if(!q)continue;
   q.dist=recta(origen,q);
   if(!cerca[k]||q.dist<cerca[k].dist)cerca[k]=q;
  }
 }
 return cerca.filter(Boolean).sort((a,b)=>a.dist-b.dist);
}
// La banda del canal refleja solo la incertidumbre de la serie en la toma a la hora de entrada.
function serie(r,p){
 return H.map(({h,t})=>{
  const hora=h-r.retraso;
  const leer=s=>hora<0?null:window.aguaRio(p,hora,r.km,s);
  const y=r.c?window.aguaEnMapa.valorCanal(r.c,h,r.recorrido,undefined,p):leer('mejor');
  return {t,y,lo:leer('p05'),hi:leer('p95')};
 });
}
function estacion(r,p,h){
 const mediciones=window.Grilla?.muestras||[];
 let mejor=null;
 for(const m of mediciones){
  if(m.sector==='sensor'||m.param!==p||!puntoValido(m)||m.valor==null||!String(m.valor).trim()||!m.t)continue;
  const d=recta(r,m),dt=Math.abs(Date.parse(m.t+'Z')-Date.parse(H[h].t+'Z'));
  if(!mejor||d<mejor.d||(d===mejor.d&&dt<mejor.dt))mejor={m,d,dt};
 }
 return mejor;
}
let pin=null;
function restaurar(codigo,j,i,f){
 pin=null;
 const v=red().find(v=>v.c&&v.c.codigo===codigo&&v.j===j);
 if(!v||!Number.isInteger(i)||i<1||i>=v.coords.length||!Number.isFinite(f)||f<0||f>1)return false;
 pin=punto(v,i,f);
 return !!pin;
}
function marcar(svg,proyectar,vista,codigo){
 svg.selectAll('.ce-pin').remove();
 if(!pin)return;
 if(vista!=='red'||codigo!==pin.c.codigo){pin=null;return}
 const [x,y]=proyectar(pin);
 // El destino dibujado por la vista de canales puede coincidir con el punto encontrado.
 // Orientar el marcador hacia el espacio libre evita tapar el nombre del canal.
 const b=svg.node().getBoundingClientRect();
 const obstaculos=Array.from(svg.node().querySelectorAll('.label-chosen rect,.label-keyplace rect'),e=>e.getBoundingClientRect());
 const angulo=[0,90,-90,180,135,-135,45,-45].find(a=>{
  const u=b.left+x+22*Math.sin(a*Math.PI/180),v=b.top+y-22*Math.cos(a*Math.PI/180);
  return u>b.left+16&&u<b.right-16&&v>b.top+16&&v<b.bottom-16&&
    !obstaculos.some(o=>u+16>o.left&&u-16<o.right&&v+16>o.top&&v-16<o.bottom);
 })||0;
 const label=t('Punto consultado','Selected point','Ponto consultado')+' · '+pin.nombre+' · '+distancia(pin.recorrido);
 const g=svg.append('g').attr('class','ce-pin mark').attr('transform','translate('+x+','+y+') rotate('+angulo+')')
  .attr('role','button').attr('tabindex',0).attr('aria-label',label)
  .on('click',()=>abrir(pin)).on('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();abrir(pin)}});
 g.append('title').text(label);
 g.append('path').attr('d','M0 0C-4-6-14-13-14-22a14 14 0 1 1 28 0C14-13 4-6 0 0Z').attr('fill','#952a56').attr('stroke','#fff').attr('stroke-width',2);
 g.append('circle').attr('cy',-22).attr('r',5).attr('fill','white');
}
const dlg=document.createElement('dialog');dlg.id='ce-dialog';dlg.setAttribute('translate','no');dlg.setAttribute('aria-labelledby','ce-title');
document.querySelector('.lb').append(dlg);
const $=s=>dlg.querySelector(s);
let seleccion,indice,par,hora,datos,peticion=0,cancelar,ultimo=-Infinity;
const cache=new Map();
function limpiar(){
 peticion++;
 cancelar?.abort();cancelar=null;
 seleccion=null;datos=null;
}
dlg.addEventListener('close',()=>{if(!dlg.open){limpiar();dlg.replaceChildren();cache.clear()}});
dlg.addEventListener('keydown',e=>e.stopPropagation());
function estado(msg){
 $('#ce-status').textContent=msg;
}
function inicio(r){
 limpiar();
 $('#ce-body').replaceChildren();
 estado('');
 if(r)mostrar([r]);
 else $('#ce-query').focus();
}
function mostrar(resultados){
 seleccion=resultados;indice=0;
 estado('');
 const zona=$('#ce-body');
 const ref=$('#ce-query').value;
 zona.innerHTML=`${ref?`<p class="ce-ref">${t('Referencia aproximada','Approximate reference','Referência aproximada')} · <b>${esc(ref)}</b></p>`:''}<div class="ce-modes">${seleccion.map((r,i)=>`<button type="button" data-ce-modo="${i}" aria-pressed="${!i}"><small>${r.c?t('Canal','Canal','Canal'):t('Río','River','Rio')}${r.dist==null?'':' · '+distancia(r.dist)}${!i&&r.dist!=null?' · '+t('Más cerca','Nearest','Mais perto'):''}</small>${esc(r.nombre)}</button>`).join('')}</div>
 <div class="ce-params">${Object.entries(parametros()).map(([p,n])=>`<button type="button" data-ce-par="${p}">${n}</button>`).join('')}</div>
 <div id="ce-data"></div>
 <div class="ce-actions"><button type="button" id="ce-back">${t('Otra búsqueda','New search','Nova busca')}</button><button type="button" id="ce-map" class="ce-primary">${t('Ver en el mapa','View on map','Ver no mapa')} ↗</button></div>`;
 dibujar();
 $('#ce-query').blur();
 zona.querySelector('button').focus({preventScroll:true});
 dlg.scrollTop=Math.max(0,zona.offsetTop-$('.ce-head').offsetHeight-10);
}
function dibujar(){
 const r=seleccion[indice];
 datos=serie(r,par);
 dlg.querySelectorAll('[data-ce-modo]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.ceModo===indice)));
 dlg.querySelectorAll('[data-ce-par]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cePar===par)));
 const aviso=r.c?
  t('desde la bocatoma. Se supone captación continua, sin mezcla ni pérdidas. La banda solo refleja la incertidumbre del río en la toma.','from intake. Assumes continuous withdrawal, no mixing or losses. The band reflects river uncertainty at the intake only.','desde a tomada. Supõe captação contínua, sem mistura nem perdas. A faixa reflete apenas a incerteza do rio na tomada.'):
  t('desde el origen de la descarga.','from the spill source.','desde a origem do derramamento.');
 const nombre=parametros()[par];
 const max=d3.max(datos,d=>Math.max(d.hi||0,d.y||0))||1;
 const x=i=>i/(datos.length-1)*600,y=v=>139-130*v/max;
 const linea=d3.line().defined(d=>Number.isFinite(d.y)).x((d,i)=>x(i)).y(d=>y(d.y));
 const banda=d3.area().defined(d=>Number.isFinite(d.lo)&&Number.isFinite(d.hi)).x((d,i)=>x(i)).y0(d=>y(d.lo)).y1(d=>y(d.hi));
 const txt=nombre+' · '+esc(r.nombre)+' · '+t('Serie estimada y banda del río. Recorre las horas con el control inferior.','Estimate with river band. Use the slider below to explore each hour.','Estimativa e faixa do rio. Explore cada hora com o controle abaixo.');
 $('#ce-data').innerHTML=`<p>${distancia(r.recorrido??r.km)} ${aviso}</p>
 <div class="ce-chart">
  <div class="ce-stamp"><span>${t('Estimación en el cauce','Modelled in stream','Estimativa no curso de água')}</span><b id="ce-when"></b></div>
  <div class="ce-stamp"><strong id="ce-val"></strong><span id="ce-range"></span></div>
  <div class="ce-plot"><span>${valor(max)}</span>
   <svg viewBox="0 0 600 145" preserveAspectRatio="none" role="img" aria-label="${txt}">
    <path d="M0 139H600 M0 74H600 M0 9H600" stroke="#c6d8db" stroke-dasharray="4 4" fill="none"/>
    <path d="${banda(datos)||''}" fill="#8dd2c5" opacity=".58"/>
    <path d="${linea(datos)||''}" stroke="#006555" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>
    <path id="ce-time" stroke="#7b2851" stroke-width="1.8" vector-effect="non-scaling-stroke"/>
   </svg>
  </div>
  <input type="range" id="ce-hour" min="0" max="${datos.length-1}" value="${hora}" aria-label="${t('Hora de la serie','Time in series','Hora na série')}">
  <div class="ce-stamp"><span>${fecha(datos[0].t)}</span><span>${fecha(datos.at(-1).t)}</span></div>
 </div>
 <div id="ce-sample"></div>
 <p class="ce-caution">${t('La distancia es en línea recta. La estimación corresponde al cauce, no a tu dirección. La cercanía no demuestra conexión ni permite decidir si el agua es apta para uso.','Distances are straight-line. The estimate applies to the watercourse, not your address. Proximity cannot establish a connection or safe water use.','A distância é em linha reta. A estimativa se refere ao curso de água, não ao endereço. A proximidade não comprova conexão ou segurança de uso da água.')}</p>`;
 window.lecturaGrafico?.({svg:d3.select($('.ce-plot svg')),el:$('.ce-chart')},datos.map(v=>({
  rows:[fecha(v.t),[nombre,valor(v.y)],['P05',valor(v.lo)],['P95',valor(v.hi)]]
 })));
 $('#ce-hour').oninput=e=>{hora=+e.target.value;leer()};
 $('.ce-plot').onclick=e=>{const b=e.currentTarget.getBoundingClientRect();hora=Math.round((datos.length-1)*Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)));leer()};
 leer();
}
function leer(){
 const r=seleccion[indice],v=datos[hora],pos=600*hora/(datos.length-1),sin=t('Sin estimación','No estimate','Sem estimativa');
 $('#ce-when').textContent=fecha(v.t);
 $('#ce-val').textContent=Number.isFinite(v.y)?valor(v.y):sin;
 $('#ce-range').textContent=Number.isFinite(v.lo)&&Number.isFinite(v.hi)?t('Banda','Band','Faixa')+' P05–P95 · '+cantidad(v.lo)+' – '+valor(v.hi):'';
 $('#ce-time').setAttribute('d','M'+pos+' 4V142');
 $('#ce-hour').value=hora;
 $('#ce-hour').setAttribute('aria-valuetext',[fecha(v.t),$('#ce-val').textContent,$('#ce-range').textContent].join(' · '));
 const q=estacion(r,par,hora);
 const texto=t('Muestra más cercana','Nearest sample','Amostra mais próxima');
 if(!q){$('#ce-sample').textContent=t('Sin muestra con coordenadas para este parámetro.','No georeferenced sample for this parameter.','Sem amostra com coordenadas para este parâmetro.');return}
 const {m,d}=q,lab=esc(m.lab||t('Fuente','Source','Fonte'));
 const fuente=/^https?:\/\//.test(m.url)?`<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${lab} ↗</a>`:lab;
 const valorMuestra=Number.isFinite(m.v)?(m.marca||'')+num(m.v,9):m.valor;
 $('#ce-sample').innerHTML=`<b>${texto} · ≈ ${distancia(d)}</b>
 <div>${esc(m.lugar)} · ${fecha(m.t)} · <strong>${esc(valorMuestra)} mg/L</strong></div>${fuente}
 <details><summary>${t('Cómo se eligió','How it was selected','Como foi selecionada')}</summary>${t('Solo se consideran las muestras con coordenadas. Se elige la más próxima al punto del modelo y, en caso de empate, la más cercana en el tiempo. Las ubicaciones son aproximadas y pueden corresponder a otro cauce.','Only georeferenced samples are compared. We choose the one nearest the model point, then the closest in time. Locations are approximate and may belong to a different watercourse.','Apenas amostras georreferenciadas entram na seleção. Escolhe-se a mais próxima do ponto do modelo e, em caso de empate, a mais próxima no tempo. As posições são aproximadas e podem corresponder a outro curso de água.')}</details>`;
}

// En file:// el navegador no permite definir un User-Agent ni envía un Referer.
// Por defecto se usa Photon solo al enviar texto público. Una instalación puede
// definir window.CERCANIA_NOMINATIM con su proxy HTTPS de Nominatim (caché,
// identificación de la app y control de cuota centralizados en el servidor).
function proxy(){
 const u=window.CERCANIA_NOMINATIM;
 return typeof u==='string'&&/^https:\/\//.test(u)?u:null;
}
function coordenadas(texto){
 const par=texto.match(/^\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:[;,]|\s)\s*([+-]?\d+(?:[.,]\d+)?)\s*$/);
 if(!par)return null;
 return {lat:+par[1].replace(',','.'),lon:+par[2].replace(',','.')};
}
// Centros aproximados. © OpenStreetMap, OpenMapTiles, OpenFreeMap. ODbL 1.0.
// Mismo insumo y hashes que panel/cartografia. Teselas XYZ 10 de 20261227_080001_pt.
// Capa place, city/town/village, lon −71.75 a −70.22 y lat −33.90 a −33.05.
const centros=[["Colina",-33.2025,-70.67488],["Melipilla",-33.6855,-71.21458],["San Antonio",-33.58088,-71.61326],["Santiago",-33.43767,-70.6511],["Algarrobo",-33.36917,-71.66802],["Alto Jahuel",-33.73198,-70.68432],["Batuco",-33.23007,-70.80852],["Bollenar",-33.56965,-71.21192],["Buin",-33.73198,-70.742],["Calera de Tango",-33.63091,-70.75933],["Cartagena",-33.54683,-71.60314],["Casablanca",-33.32056,-71.4101],["Chicureo",-33.28362,-70.65333],["Curacaví",-33.40221,-71.12935],["El Monte",-33.67835,-70.97829],["El Principal",-33.72113,-70.55111],["El Quisco",-33.40028,-71.69403],["El Tabo",-33.45457,-71.66914],["Hospital",-33.866,-70.74697],["Huelquén",-33.83264,-70.64243],["Isla de Maipo",-33.75375,-70.90396],["Lampa",-33.28641,-70.87297],["Las Cruces",-33.49968,-71.62382],["María Pinto",-33.51599,-71.12],["Paine",-33.8101,-70.73899],["Peñaflor",-33.6059,-70.87855],["Placilla de Peñuelas",-33.11491,-71.56795],["Rocas de Santo Domingo",-33.64056,-71.62605],["San José de Maipo",-33.64042,-70.35275],["Talagante",-33.66443,-70.93031],["Tiltil",-33.08529,-70.92937],["24 de Abril",-33.80197,-70.682],["Aguas Buenas",-33.56335,-71.56237],["Alto El Manzano",-33.16277,-70.78929],["Alvarado",-33.46825,-71.0703],["Aparición Oriente",-33.78257,-70.63831],["Carmen Bajo",-33.72341,-71.19441],["Cerrillos",-33.45443,-71.02841],["Cerrillos",-33.76959,-70.70397],["Chamisero",-33.32185,-70.64758],["Chicauma",-33.30356,-70.74208],["Chocalán",-33.72441,-71.21029],["Cholqui",-33.78136,-71.14265],["Chorombo Alto",-33.50311,-71.2569],["Chorombo Bajo",-33.5434,-71.22213],["Ciudad de los Valles",-33.45386,-70.84765],["Codigua",-33.75788,-71.32384],["El Cambucho",-33.39497,-70.86508],["El Colorado",-33.07392,-70.71788],["El Escorial",-33.85773,-70.61771],["El Lucero",-33.25656,-70.88027],["El Maitén",-33.51277,-70.82663],["El Paico Alto",-33.66128,-71.04627],["El Pimiento",-33.5733,-70.98224],["El Recurso",-33.69092,-70.70303],["El Roto Chileno",-33.66271,-70.83615],["El Rulo",-33.67707,-70.66938],["El Tránsito",-33.78186,-70.65908],["El Yeco",-33.30815,-71.64451],["Estación Colina",-33.28067,-70.7559],["Hermanos Carrera",-33.60568,-71.10832],["Huechún Bajo",-33.71135,-71.28754],["Huertos Familiares",-33.1359,-70.79873],["Huiticalán",-33.86129,-70.85426],["La Islita",-33.74133,-70.86259],["La Playa",-33.24378,-71.45113],["La Vinilla Norte",-33.36071,-71.30204],["Laguna Verde",-33.10456,-71.66759],["Lagunillas",-33.44584,-71.45267],["Las Canteras",-33.30621,-70.69488],["Las Mercedes",-33.4946,-71.20136],["Las Mercedes",-33.78471,-70.89143],["Leyda",-33.61298,-71.44632],["Llavería",-33.73262,-70.96026],["Lo Abarca",-33.52136,-71.54417],["Lo Arcaya",-33.24364,-70.68561],["Lo Arcaya",-33.69,-70.58149],["Lo Castro",-33.29337,-70.78637],["Lo Herrera",-33.66914,-70.74363],["Lomas de Lo Aguirre",-33.45658,-70.82199],["Lonquén",-33.71135,-70.85504],["Los Panguiles",-33.43517,-71.02901],["Los Rulos",-33.46481,-71.08103],["Malalhue",-33.4918,-71.16806],["Miraflores",-33.41246,-71.05571],["Mirasol",-33.32458,-71.64734],["Noviciado Alto",-33.39347,-70.87443],["Pabellón",-33.75082,-71.19656],["Patagüilla",-33.48873,-70.99648],["Patagüilla El Bosque",-33.50526,-70.99606],["Pintué",-33.87476,-70.88156],["Polpaico",-33.17061,-70.8892],["Pomaire",-33.65014,-71.15124],["Puangue",-33.66535,-71.31251],["Quebrada Alvarado",-33.05357,-71.10832],["Quilapilún Alto",-33.09312,-70.67634],["Quintay",-33.19431,-71.69652],["Rangue",-33.84433,-70.95108],["San Alfonso",-33.72184,-70.32829],["San Antonio de Naltagua",-33.73355,-71.02292],["San Enrique",-33.47104,-71.1145],["San Gabriel",-33.783,-70.23705],["San Ignacio",-33.59968,-70.7856],["San José",-33.61097,-71.22342],["San Pedro",-33.89436,-71.45628],["San Ramón",-33.56822,-71.16978],["San Vicente de Naltagua",-33.72812,-70.98807],["Santa Clara",-33.58152,-71.08343],["Santa Elena",-33.21564,-70.73238],["Santa Emilia",-33.46933,-71.10523],["Santa Marta",-33.8655,-70.63926],["Santa Marta de Liray",-33.23998,-70.73676],["Santa Matilde",-33.11117,-70.79264],["Santa Rosa",-33.65764,-71.27732],["Santa Teresa",-33.57844,-71.01708],["Santa Victoria",-33.58488,-71.05313],["Sargento Candelaria",-33.58788,-71.21724],["Sol de Septiembre",-33.30521,-70.85461],["Valdivia de Paine",-33.80903,-70.85924],["Villa Santa Luisa",-33.45708,-71.09588],["Viluco",-33.79263,-70.78028]];
const localidades=centros.map(([nombre,lat,lon])=>({nombre,lat,lon,
 etiqueta:nombre+(centros.some(c=>c[0]===nombre&&c[1]!==lat)?' ('+lat+', '+lon+')':'')
})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
const paradas=D.mapa_puntos.filter(p=>!['PMS','C-MOL','C-YL'].includes(p.id));
function local(nombre){
 const normal=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const bus=normal(nombre);
 return [...paradas.filter(p=>[p.nombre,p.largo,p.id,p.nombre.replace(/ \(.*$/,''),p.id==='MAR'?'llolleo':null].some(x=>x&&bus===normal(x))),
   ...localidades.filter(p=>bus===normal(p.nombre)),
   ...D.destinos_riego.filter(r=>[normal(r.nombre),'canal '+normal(r.nombre)].includes(bus)&&puntoValido(r))];
}
function ofrecer(opciones){
 estado(t('Elige el lugar de referencia','Choose a location','Escolha o local de referência'));
 for(const o of opciones){
  const b=document.createElement('button');b.type='button';b.className='ce-place';b.textContent=(o.codigo?'Canal · ':'')+(o.etiqueta||o.nombre);
  b.onclick=()=>{const origen=o;$('#ce-query').value=b.textContent;mostrar(buscar(origen))};$('#ce-body').append(b);
 }
 $('.ce-place').focus();
}
async function consultar(){
 const q=$('#ce-query').value.trim();if(!q)return;
 inicio();
 const c=coordenadas(q);
 if(c&&puntoValido(c)){mostrar(buscar(c));return}
 if(c||/^[\d.,+\s;°–−-]+$/u.test(q)||/\d\s*°|[-−]\d+[.,]\d+/.test(q)){
  estado(t('Revisa el orden de las coordenadas. Usa latitud y luego longitud.','Check coordinates. Enter latitude followed by longitude.','Confira as coordenadas. Use latitude e depois longitude.'));return;
 }
 const opcionesLocales=local(q);
 if(opcionesLocales.length===1){mostrar(buscar(opcionesLocales[0]));return}
 if(opcionesLocales.length>1){ofrecer(opcionesLocales);return}
 if(q.length<3){estado(t('Escribe una calle y comuna.','Enter a street and municipality.','Digite uma rua e município.'));return}
 const id=peticion;
 let opciones=cache.get(q);
 if(!opciones){
  if(!navigator.onLine){estado(t('Sin conexión. Usa coordenadas o elige un lugar de la lista.','Offline. Enter coordinates or choose a place below.','Sem conexão. Digite coordenadas ou escolha um local da lista.'));return}
  if(performance.now()-ultimo<1100){estado(t('Espera un momento y vuelve a buscar.','Please wait a moment before searching again.','Aguarde um momento e pesquise de novo.'));return}
  const n=proxy(),url=new URL(n||'https://photon.komoot.io/api/');
  for(const [k,v] of Object.entries({q,limit:'5',...(n?{format:'jsonv2',countrycodes:'cl'}:{countrycode:'CL'})}))url.searchParams.set(k,v);
  estado(t('Buscando en Chile…','Searching in Chile…','Pesquisando no Chile…'));
  ultimo=performance.now();const abort=new AbortController();cancelar=abort;
  const reloj=setTimeout(()=>abort.abort(),10000);
  try{
   const respuesta=await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'origin',cache:'no-store'});
   if(!respuesta.ok)throw new Error();
   const lista=await respuesta.json();if(id!==peticion||!dlg.open)return;
   opciones=(n?lista.map(p=>({lat:+p.lat,lon:+p.lon,nombre:p.display_name})):lista.features.map(o=>{
    const p=o.properties,[lon,lat]=o.geometry.coordinates;
    const nombre=[...new Set([p.name,[p.street,p.housenumber].filter(Boolean).join(' '),p.district,p.city,p.state].filter(Boolean))].join(', ');
    return {nombre,lon,lat};
   })).filter(o=>o.nombre&&puntoValido(o));
   cache.set(q,opciones);
  }catch{
   if(id===peticion&&dlg.open)estado(t('No se pudo consultar el servicio. Prueba con coordenadas o un lugar de la lista.','Search service unavailable. Try coordinates or a place below.','Serviço indisponível. Tente coordenadas ou um local da lista.'));
   return;
  }finally{clearTimeout(reloj)}
 }
 if(!opciones.length){estado(t('Sin resultados. Incluye la comuna o ingresa coordenadas.','No results. Include the municipality or enter coordinates.','Sem resultados. Inclua o município ou digite coordenadas.'));return}
 ofrecer(opciones);
}
function ubicar(){
 inicio();
 $('#ce-query').value='';
 const id=peticion;
 function fallo(){
  if(id===peticion&&dlg.open)estado(t('Ubicación no disponible. Revisa el permiso del navegador o usa coordenadas.','Location unavailable. Check browser permission or enter coordinates.','Localização indisponível. Confira a permissão ou digite as coordenadas.'));
 }
 if(!navigator.geolocation)return fallo();
 estado(t('Esperando permiso del navegador…','Waiting for browser permission…','Aguardando permissão do navegador…'));
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(id!==peticion||!dlg.open)return;
  mostrar(buscar({lat:coords.latitude,lon:coords.longitude}));
 },fallo,{timeout:12000,maximumAge:0,enableHighAccuracy:false});
}
function ir(){
 const r=seleccion[indice],p=par,h=hora;
 dlg.close();
 if(document.getElementById('mapa-rio').hidden)window.panelNavigate('mapa-rio');
 window.cambiarParametro(p);
 if(r.c){
  window.verCanalMapa(r.c.codigo);
  pin=punto(red().find(v=>v.c===r.c&&v.j===r.j),r.i,r.f);
  window.gwRepaint();
 }else{
  if(!window.GW.flags.r)document.querySelector('#gw-main [data-gw=r]').click();
  M.elegirKm(r.km);
 }
 M.ir(h);
 const mapa=document.getElementById('cuenca');
 mapa.scrollIntoView({block:'center'});
}
function abrir(r=null){
 if(dlg.open)return;
 par=parametros()[M.par()]?M.par():'mn';hora=M.paso();
 const servicio=proxy()?'Nominatim':'Photon';
 const lugares=[...paradas,...localidades];
 const opciones=a=>a.map(l=>`<option value="${l.id||l.etiqueta}">${esc(l.etiqueta||l.nombre)}</option>`).join('');
 dlg.innerHTML=`<header class="ce-head"><div><small>Mapocho / Maipo</small><h2 id="ce-title">${t('Punto más cercano','Nearest point','Ponto mais próximo')}</h2></div>
 <button type="button" id="ce-close" aria-label="${t('Cerrar','Close','Fechar')}" autofocus>×</button></header>
 <div class="ce-wrap">
 <form autocomplete="off"><label for="ce-query">${t('Dirección pública, lugar o latitud y longitud','Public address, place or latitude and longitude','Endereço público, lugar ou latitude e longitude')}</label>
 <div class="ce-row"><input type="search" enterkeyhint="search" required maxlength="160" spellcheck="false" id="ce-query" aria-describedby="ce-notice" placeholder="${t('Calle y comuna','Street and city','Rua e cidade')}">
 <button type="submit" class="ce-primary">${t('Buscar','Search','Buscar')}</button></div></form>
 <div class="ce-row ce-controls"><button type="button" id="ce-geo"><svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 0v6m0 12v6M0 12h6m12 0h6"/><circle cx="12" cy="12" r="2"/></svg>${t('Mi ubicación','My location','Minha localização')}</button>
 <select id="ce-local" aria-label="${t('Lugares sin conexión','Offline places','Locais sem conexão')}"><option value="">${t('Lugares sin conexión','Offline places','Locais sem conexão')}</option><optgroup label="${t('Puntos del río','River locations','Pontos do rio')}">${opciones(paradas)}</optgroup><optgroup label="${t('Localidades · centro aproximado','Places · approximate centre','Localidades · centro aproximado')}">${opciones(localidades)}</optgroup></select></div>
 <p id="ce-notice">${t('Tu ubicación y las coordenadas se procesan aquí y no se guardan. Al buscar una dirección, el texto se envía a ','Your location and coordinates stay in this browser and are not saved. Address text goes to ','A localização e as coordenadas são processadas aqui e não são salvas. O texto do endereço é enviado a ')}${servicio}. ${t('Evita datos personales.','Avoid personal information.','Evite dados pessoais.')} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a></p>
 <div id="ce-status" role="status"></div><div id="ce-body"></div></div>`;
 $('form').onsubmit=e=>{e.preventDefault();consultar()};
 $('#ce-local').onchange=e=>{if(e.target.value){const l=lugares.find(p=>(p.id||p.etiqueta)===e.target.value);inicio();$('#ce-query').value=l.nombre;e.target.value='';mostrar(buscar(l))}};
 $('#ce-query').oninput=()=>{if(seleccion||$('#ce-body').childElementCount||$('#ce-status').textContent)inicio()};
 $('#ce-close').onclick=()=>dlg.close();
 $('#ce-geo').onclick=ubicar;
 dlg.showModal();
 dlg.scrollTop=0;
 if(r?.c)inicio(r);
}
dlg.addEventListener('click',e=>{
 if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientY>r.bottom||e.clientX>r.right)dlg.close();return}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.ceModo!=null){indice=+b.dataset.ceModo;dibujar()}
 if(b.dataset.cePar){par=b.dataset.cePar;dibujar()}
 if(b.id==='ce-map')ir();
 if(b.id==='ce-back'){inicio();$('#ce-query').select();dlg.scrollTop=0}
});
window.Cercania=Object.freeze({abrir:()=>abrir(),marcar,canal:()=>pin?[pin.j,pin.i,pin.f]:null,restaurar});
})();
