// Navegación agrupada y controles del mapa reunidos (#130, a partir del PR #127 de Manuel Villalobos).
// Reubica nodos que ya existen; no copia series ni cifras. Los textos van en español y los traduce idiomas.js.
(()=>{
'use strict';
const $=s=>document.querySelector(s), all=(s,n=document)=>Array.from(n.querySelectorAll(s));
const root=$('#explore'), nav=$('#principal'), card=$('#explore>.mapcard');
const mk=(tag,cls,parent,text)=>{const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;if(parent)parent.append(n);return n};
const icon=k=>window.LB.icono(k,'ico');
function btn(cls,ic,text,parent){
 const b=mk('button',cls,parent);b.type='button';if(ic)b.append(icon(ic));
 if(text)mk('span','',b,text);return b;
}
const jump=id=>window.panelNavigate(id,true,true);

// Menús de la cabecera: Datos, Informe y Método y fuentes.
const menus=all('.mc-group',nav).map(box=>({box,button:box.querySelector('.mc-trigger'),popup:box.querySelector('.mc-menu')}));
function closeMenus(keep){
 for(const {button,popup} of menus)if(popup!==keep){button.setAttribute('aria-expanded','false');popup.hidden=true}
}
// Las flechas horizontales cambian de grupo sin abrir una página.
nav.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
 const horizontal=['ArrowLeft','ArrowRight'].includes(e.key);
 const edge=['Home','End'].includes(e.key);
 if(!horizontal&&!edge)return;
 const items=all(':scope>button,:scope>.mc-group>.mc-trigger',nav);
 const group=e.target.closest('.mc-group');
 const i=items.indexOf(group?.querySelector('.mc-trigger')||e.target);
 if(i<0)return;
 e.preventDefault();
 closeMenus();
 const index=edge?(e.key==='Home'?0:items.length-1):(i+(e.key==='ArrowLeft'?-1:1)+items.length)%items.length;
 items[index].focus();
});
for(const {box,button,popup} of menus){
 const open=()=>{closeMenus(popup);if(!$('#exports').hidden)$('#csv').click();button.setAttribute('aria-expanded','true');popup.hidden=false};
 button.onclick=()=>{if(popup.hidden)open();else closeMenus()};
 box.onkeydown=e=>{
  if(e.key==='Escape'){
    if(!popup.hidden){
    e.preventDefault();e.stopPropagation();closeMenus();button.focus({preventScroll:true});
   }
   return;
  }
  if((e.key==='Home'||e.key==='End')&&popup.hidden)return;
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();open();
  const a=all('button',popup),i=a.indexOf(e.target);
  a[e.key==='Home'?0:e.key==='End'?a.length-1:e.key==='ArrowUp'?(i<0?a.length-1:(i-1+a.length)%a.length):(i+1)%a.length].focus();
 };
}
// La página abierta se marca con aria-current; el grupo que la contiene queda resaltado.
function markPage(){
 const id=$('main>.lb-sec:not([hidden])')?.id||'mapa-rio';
 const key=id==='metodologia'&&!$('#fuentes-limites')?.hidden?'fuentes-limites':id;
 for(const node of all('button[data-tab],button[data-go]',nav)){
  const active=(node.dataset.tab||node.dataset.go)===key;
  node.classList.toggle('lb-on',active);node.removeAttribute('aria-selected');
  if(active)node.setAttribute('aria-current','page');else node.removeAttribute('aria-current');
 }
 for(const {box,button} of menus)button.classList.toggle('mc-active',!!box.querySelector('[aria-current=page]'));
 closeMenus();
}
document.addEventListener('panel-route',markPage);

// Selector de idioma compacto: el código (ES, EN, PT) se dibuja sobre el select.
const code=mk('b','mc-lang',$('.idiomas'));code.setAttribute('aria-hidden','true');code.setAttribute('translate','no');
const lang=()=>code.textContent=$('#idioma').value.toUpperCase();
$('#idioma').addEventListener('change',lang);lang();

// Descargas agrupadas en desplegables; los botones conservan sus controladores.
for(const group of all('#exports .menu-grupo')){
 const fold=mk('details','mc-download');group.before(fold);fold.name='files';
 const head=mk('summary','',fold);head.append(group.querySelector('em'),icon('chevron'));fold.append(group);
}

// Encabezado oscuro con curvas de nivel decorativas, independientes de los datos geográficos.
const act=mk('div','mc-actions',$('.vista-resumen'));
const lines=mk('div','mc-art');lines.setAttribute('aria-hidden','true');$('.vista-resumen').prepend(lines);
let contours='';
for(let i=-34;i<46;i++){
 const h=3.9*i;
 contours+='<path d="M -5 '+(65+h)+' C 174 '+(140+h)+' 182 '+(-57+h*.73)+' 327 '+(30+h*.93)+' S 468 '+(151+h*.55)+' 584 '+(34+h*.78)+' S 745 '+(50+h*1.22)+' 840 '+(73+h*.77)+' S 945 '+(76+h*.68)+' 1020 '+(-29+h*.94)+'" stroke-width="'+(i%6===0?1.15:.68)+'"/>';
}
lines.innerHTML='<svg viewBox="0 0 1000 120" preserveAspectRatio="none" width="100%" height="100%" fill="none" stroke="#76ddd0" stroke-opacity=".34">'+contours+'</svg>';
act.append($('#od-modos'));

// Controles del mapa en una sola barra: zona, parámetro, capas y puntos.
const ux=$('#ux-tools'), gw=$('#gw-main'), points=$('#ux-points'), obs=$('#obs24'), area=$('#ux-area'), param=$('#par-vista'), scope=$('#ux-more');
const shelf=mk('div','mc-shelf');card.prepend(shelf);
// La barra se traduce con el diccionario; sus selects y el menú de capas siguen con su propio texto.
ux.removeAttribute('translate');for(const n of [gw,area,scope])n.setAttribute('translate','no');
shelf.append(ux,points,obs);
$('.ux-route').remove();
function field(s,k,cls){const label=mk('label','mc-select '+cls,ux);label.append(icon(k),s,icon('chevron'));return label}
field(area,'mapa','mc-area');field(param,'gota','mc-param');
const wrap=mk('div','mc-layers',ux);wrap.id='mc-wrap';
const layer=btn('mc-layer','layers','Capas',wrap);
const count=mk('b','',layer);layer.append(icon('chevron'));
layer.setAttribute('aria-controls',gw.id);wrap.append(gw);
scope.prepend(icon('pin'));ux.append(scope);
function showLayers(yes){layer.setAttribute('aria-expanded',String(yes));wrap.classList.toggle('mc-open',yes)}
showLayers(false);
layer.onclick=()=>showLayers(layer.getAttribute('aria-expanded')!=='true');
wrap.addEventListener('keydown',e=>{
 if(e.defaultPrevented||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'&&layer.getAttribute('aria-expanded')==='true'){
  e.preventDefault();e.stopPropagation();showLayers(false);layer.focus({preventScroll:true});
 }else if(e.target===layer&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();showLayers(true);
  const choices=all('input[data-gw]:enabled',gw);
  choices[e.key==='ArrowDown'?0:choices.length-1]?.focus();
 }
});
function syncLayers(){
 count.textContent=gw.querySelectorAll('[data-gw]:checked').length;
 wrap.hidden=gw.hidden;
 if(gw.hidden)showLayers(false);
}
new MutationObserver(syncLayers).observe(gw,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
document.addEventListener('change',syncLayers);syncLayers();

// Fecha, hora y aviso de proyección pasan a la barra de tiempo.
const indicator=$('.indicador-ruta'), clock=$('.periodo-vista'), stage=$('#river-stage');
stage.prepend(clock,indicator);
$('#stage-mas').prepend($('#stage-corto'));
$('.seleccion-tiempo').prepend(icon('calendar'));

document.addEventListener('click',e=>{
 if(!e.target.closest('.mc-group'))closeMenus();
 if(!e.target.closest('#mc-wrap'))showLayers(false);
});
document.addEventListener('focusin',e=>{
 closeMenus(e.target.closest('.mc-group')?.querySelector('.mc-menu'));
 if(!e.target.closest('#mc-wrap'))showLayers(false);
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open]'))return;
 const menu=menus.find(m=>!m.popup.hidden);
 if(menu){e.preventDefault();closeMenus();menu.button.focus({preventScroll:true})}
});

// Ficha del punto: estación anterior y siguiente sin desplegar la tabla.
const stepper=mk('div','mc-stepper',$('.reading .pt-top'));
for(const target of ['#punto-prev','#punto-next']){
 const control=$(target), b=btn('mc-step','chevron',null,stepper);
 const sync=()=>{b.disabled=control.disabled;b.title=control.getAttribute('aria-label')||control.title;b.setAttribute('aria-label',b.title)};
 b.onclick=()=>control.click();sync();
 new MutationObserver(sync).observe(control,{attributes:true,attributeFilter:['disabled','title','aria-label']});
}
const moreData=$('#moreData');
function labelData(){
 if(moreData.lastChild?.nodeType===3&&/[→↗]/.test(moreData.lastChild.data))moreData.lastChild.data=moreData.lastChild.data.replace(/[→↗]/g,'').trim();
}
new MutationObserver(labelData).observe(moreData,{childList:true});labelData();

// Aviso fijo bajo el mapa.
const context=mk('div','mc-caution');
context.append(icon('info'));mk('span','',context,'El mapa no determina si el agua es apta para consumo, riego o baño.');
btn('mc-link',null,'Ver limitaciones',context).onclick=()=>jump('fuentes-limites');
$('.pie-recorrido').before(context);

// En el celular, un botón lleva del mapa a la ficha del punto y otro vuelve.
const phone=btn('mc-phone','pin',null);card.append(phone);
const pointName=mk('span','',phone), short=mk('b','',phone);phone.append(icon('chevron'));
function mobilePoint(){
 pointName.textContent=$('#nombre-punto').textContent;
 short.textContent=$('#ficha-rio').hidden?'Ver ficha':$('#mn').textContent+' '+$('#mn-unidad').textContent;
}
for(const id of ['#nombre-punto','#mn','#mn-unidad','#ficha-rio'])new MutationObserver(mobilePoint).observe($(id),{characterData:true,childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
phone.onclick=()=>$('.reading').scrollIntoView({block:'start'});
btn('mc-phone-back',null,'Volver al mapa',$('.reading')).onclick=()=>card.scrollIntoView({block:'start'});

// Secciones extensas plegadas. Un enlace a un nodo interior abre el pliegue (openPage abre los details).
function fold(target,title){
 const n=$(target);if(!n)return;
 const d=mk('details','fila-mas mc-fold');n.before(d);
 mk('summary','',d,title);mk('div','detalle-interior',d).append(n);
 if(location.hash&&n.contains(document.getElementById(location.hash.slice(1).split('?')[0])))d.open=true;
}
fold('#gw-waternews','Aguas subterráneas');
fold('#datos-terceros','Mediciones de otras instituciones');
fold('#disuelto-total','Metal disuelto y metal total');
fold('#verificacion-abajo','Validación del modelo aguas abajo');
fold('#gw-references','Fuentes de aguas subterráneas');
fold('#bio-fuentes','Referencias sobre biodiversidad');
$('#medido .aviso-uso').after($('#datos-dga'));

// Buscadores: cronología, fuentes y documentos de la SMA. Filtran filas ya dibujadas; no cambian los datos.
const simplify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function buscador(rows,before,placeholder){
 const search=mk('label','mc-search');search.append(icon('lupa'));
 const input=mk('input','',search);input.type='search';input.autocomplete='off';input.placeholder=placeholder;input.setAttribute('aria-label',placeholder);
 const n=mk('small','',search);n.setAttribute('aria-live','polite');
 const empty=mk('div','mc-empty',null,'No hay coincidencias.');empty.hidden=true;
 before.before(search,empty);
 const filter=()=>{
  const q=simplify(input.value.trim()),r=rows();let shown=0;
  for(const row of r){row.hidden=!simplify(row.textContent).includes(q);if(!row.hidden)shown++}
  n.textContent=q?shown+' / '+r.length:'';empty.hidden=!!shown||!q;
 };
 input.oninput=filter;return filter;
}
const timeline=$('[data-draw="linea-tiempo"]');
if(timeline){const f=buscador(()=>[...timeline.children],timeline,'Buscar en la cronología');new MutationObserver(f).observe(timeline,{childList:true})}
for(const [src,ph] of [['fuentes','Buscar fuente, institución o tema'],['documentos_sma','Buscar documentos de la SMA']]){
 const table=$('table[data-source="'+src+'"]');if(!table)continue;
 const scroller=table.closest('.lb-scroll')||table, body=table.tBodies[0]||table;
 const f=buscador(()=>[...body.rows],scroller,ph);new MutationObserver(f).observe(body,{childList:true});
}

// Vista de otros derrames: un selector reemplaza la fila de botones de casos.
function labelCases(){
 const n=$('.od-casos');if(!n||n.previousElementSibling?.classList.contains('mc-choose'))return;
 const label=mk('label','mc-choose');label.append(icon('pin'));
 const st=mk('span','',label,'Elegir derrame');
 const select=mk('select','',label);select.setAttribute('translate','no');select.setAttribute('aria-label','Elegir derrame');
 const sync=()=>{
  const options=all('button',n);
  select.replaceChildren(...options.map((b,i)=>new Option(Array.from(b.children).map(x=>x.innerText||x.textContent).join(' · '),i,false,b.getAttribute('aria-pressed')==='true')));
 };
 select.onchange=()=>all('button',n)[+select.value]?.click();label.append(icon('chevron'));n.before(label);sync();
 new MutationObserver(sync).observe(n,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
}
new MutationObserver(labelCases).observe($('#od'),{childList:true});labelCases();

$('#idioma').addEventListener('change',mobilePoint);
mobilePoint();markPage();
document.documentElement.classList.add('mc-ready');
window.dispatchEvent(new Event('resize'));
})();
