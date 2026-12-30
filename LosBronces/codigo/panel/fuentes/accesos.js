// Enlaces compartibles, accesibilidad y navegación. Las coordenadas y búsquedas se quedan fuera del enlace.
(()=>{
'use strict';
const $=s=>document.querySelector(s), idioma=$('#idioma'),html=document.documentElement;
const t=(es,en,pt)=>({en,pt})[idioma.value]||es;
const icono=k=>window.LB.icono(k,'ico');
function crear(tag,id){
 const n=document.createElement(tag);n.id=id;n.setAttribute('translate','no');
 if(tag==='button')n.type='button';
 return n
}
const controles=crear('div','herramientas');
const letra=crear('button','ajustes-lectura'),comparte=crear('button','compartir-vista');
letra.innerHTML='<span aria-hidden="true">Aa</span>';
comparte.innerHTML='<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>';
controles.append(letra,comparte);$('#cabecera .export').before(controles);
function accion(id,simbolo,destino,click){
 const b=crear('button',id);b.append(icono(simbolo),document.createElement('span'));b.onclick=click;destino.append(b);return b
}
const inicio=accion('historia-breve','play',$('#explore .mc-actions'),()=>window.Relato.abrir());
const cerca=accion('buscar-cerca','lupa',$('#cuenca').parentElement,()=>window.Cercania.abrir());
const grilla=accion('nav-grilla','calendar',$('#mc-datos'),()=>window.panelNavigate('grilla-mediciones'));
const historia=accion('nav-historial','reloj',$('#mc-metodo'),()=>window.panelNavigate('met-version'));
for(const b of [grilla,historia])b.className='lb-tab';
$('#mc-datos [data-tab="medido"]').after(grilla);
const acceso=crear('dialog','lectura-panel'),redes=crear('dialog','vista-panel');
for(const [b,d] of [[letra,acceso],[comparte,redes]]){
 b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',d.id);d.className='ac-dialog';$('.lb').append(d);
 d.setAttribute('aria-labelledby',d.id+'-titulo');
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.ac-cerrar'))d.close()});
}
function rotulos(){
 for(const [b,s] of [[letra,t('Lectura y contraste','Reading and contrast','Leitura e contraste')],[comparte,t('Compartir vista','Share view','Compartilhar vista')]]){
   b.title=s;b.setAttribute('aria-label',s)
 }
 for(const [b,s] of [[inicio,t('Paso a paso','Guided tour','Passo a passo')],[cerca,t('Buscar dirección','Find address','Buscar endereço')],[grilla,t('Muestras por día','Daily samples','Amostras por dia')],[historia,t('Qué ha cambiado','What changed','O que mudou')]]){
   b.querySelector('span').textContent=s;b.setAttribute('aria-label',s);b.title=s
 }
}
rotulos();idioma.addEventListener('change',rotulos);
const cab=(d,n)=>`<header><h2 id="${d.id}-titulo">${n}</h2><button type="button" class="ac-cerrar" aria-label="${t('Cerrar','Close','Fechar')}">×</button></header>`;
const leer=k=>{try{return localStorage.getItem('mapocho.'+k)}catch{return null}};
const guardar=(k,v)=>{try{localStorage.setItem('mapocho.'+k,v)}catch{}};
const sistema=matchMedia('(prefers-color-scheme:dark)');
let tema=leer('tema')||'auto',grande=leer('grande')==='1';
function ajustar(){
 html.dataset.tema=tema==='auto'?(sistema.matches?'oscuro':'claro'):tema;
 html.toggleAttribute('data-grande',grande);
 $('meta[name=theme-color]').content=html.dataset.tema==='oscuro'?'#0d2130':'#ffffff';
 for(const b of acceso.querySelectorAll('[data-eleccion]'))b.setAttribute('aria-pressed',String(b.dataset.eleccion===tema));
 acceso.querySelector('#letra-grande')?.setAttribute('aria-pressed',String(grande));
 requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));window.__redibujar()});
}
sistema.addEventListener('change',()=>{if(tema==='auto')ajustar()});
letra.onclick=()=>{
 acceso.innerHTML=cab(acceso,t('Lectura y contraste','Reading and contrast','Leitura e contraste'))+`
 <button id="letra-grande" type="button"><strong>Aa</strong> ${t('Letra grande','Large text','Letra grande')}<i aria-hidden="true"></i></button>
 <h3>${t('Apariencia','Appearance','Aparência')}</h3>
 <div class="ac-temas">${[['auto',t('Sistema','System','Sistema')],['claro',t('Claro','Light','Claro')],['oscuro',t('Oscuro','Dark','Escuro')]].map(([k,s])=>`<button type="button" data-eleccion="${k}">${s}</button>`).join('')}</div>
 <p>${t('Usa Tab para recorrer los controles y las flechas para cambiar de pestaña o mover el reloj. Escape cierra las ventanas. Los gráficos con datos interactivos ofrecen una tabla desplegable.','Tab moves between controls. Use the arrows for tabs and time, and Escape to close dialogs. Interactive data charts offer a data table.','Use Tab para percorrer os controles e as setas para mudar a aba ou a hora. Escape fecha as janelas. Os gráficos interativos oferecem uma tabela.')}</p>`;
 $('#letra-grande').onclick=()=>{grande=!grande;guardar('grande',grande?'1':'0');ajustar()};
 for(const b of acceso.querySelectorAll('[data-eleccion]'))b.onclick=()=>{tema=b.dataset.eleccion;guardar('tema',tema);ajustar()};
 ajustar();acceso.showModal();$('#letra-grande').focus()
};
ajustar();
const galerias={'af-vida':'biodiversidad','af-mar':'bio-mar','af-plantas':'bio-plantas'};
let enGrilla=false;
document.addEventListener('grilla-cambio',()=>enGrilla=true);
document.addEventListener('panel-route',()=>enGrilla=location.hash.split('?')[0]==='#grilla-mediciones');
document.addEventListener('focusin',e=>{
 if(e.target.closest('#medido'))enGrilla=!!e.target.closest('#grilla-mediciones')
});
function seccion(){
 const seccion=$('#contenido .lb-sec:not([hidden])');
 if(!seccion)return 'mapa-rio';
 const visto=location.hash.slice(1).split('?')[0];
 if(seccion.id==='medido'&&enGrilla)return 'grilla-mediciones';
 if(seccion.id==='metodologia'&&$('#met-version:not([hidden])'))return 'met-version';
 const destino=document.getElementById(visto);
 if(destino&&seccion.contains(destino)&&destino!==seccion&&destino.getClientRects().length&&!destino.matches('.lb-sub'))return visto;
 return seccion.querySelector('.lb-sub:not([hidden])')?.id||seccion.querySelector('.met-part:not([hidden])')?.id||seccion.id
}
const archivo=location.protocol==='file:';
function enlace(){
 const destino=seccion(),salida=new URLSearchParams(),m=window.mapaRio.compartir();
 const poner=(datos,prefijo='')=>{for(const [k,v] of Object.entries(datos||{}))if(v!==''&&v!=null)salida.set(prefijo+k,v)};
 poner({idioma:idioma.value,...m,capas:[...document.querySelectorAll('#gw-main [data-gw]:checked')].map(e=>e.dataset.gw).join(',')});
 if(m.zona==='red'){const pin=window.Cercania?.canal?.();if(pin)poner({trazo:pin.join(',')})}
 if(destino==='af-guia')poner(window.FichaGuia.vista());
 if(Object.hasOwn(galerias,destino))poner(window.FichasAgua.vista(galerias[destino]));
 if(destino==='met-version')poner({corte:$('#historial-cifras select')?.value});
 if(destino==='grilla-mediciones')poner(window.Grilla?.vista(),'g.');
 if(window.Relato?.paso())poner({paso:window.Relato.paso()});
 const base=archivo?'index.html':location.origin+location.pathname;
 return base+'#'+destino+'?'+salida.toString();
}
function abrirVista(valor,guardarURL){
 const partes=valor.trim().split('#').pop().split('?');
 if(partes.length!==2||partes[1].length>2400)return false;
 const [id,raw]=partes,el=document.getElementById(id);
 if(!/^[a-zA-Z0-9_-]+$/.test(id)||!el?.closest('.lb-sec'))return false;
 const params=new URLSearchParams(raw),p=Object.fromEntries(params);
 if(!p.fecha||!window.__DATOS.pluma.some(r=>r.t===p.fecha)||!['mn','cu','so4','ph'].includes(p.agua))return false;
 if(!/^[1-6]$/.test(p.paso))document.querySelector('#relato[open]')?.close();
 if(guardarURL)history.pushState({},'','#'+id+'?'+params.toString());
 if(['es','en','pt'].includes(p.idioma)&&idioma.value!==p.idioma){idioma.value=p.idioma;idioma.dispatchEvent(new Event('change',{bubbles:true}))}
 window.panelNavigate('mapa-rio',false,false);
 const q=$('#par-vista');
 if(q.value!==p.agua){q.value=p.agua;q.dispatchEvent(new Event('change',{bubbles:true}))}
 if(p.capas){
   const cc=p.capas.split(','),checks=[...document.querySelectorAll('#gw-main [data-gw]')];
   for(const v of [true,false])for(const c of checks)if(cc.includes(c.dataset.gw)===v&&c.checked!==v)c.click()
 }
 if(p.zona==='red'&&p.trazo&&/^\d+,\d+,0(?:\.\d+)?$|^\d+,\d+,1$/.test(p.trazo))window.Cercania?.restaurar?.(p.punto,...p.trazo.split(',').map(Number));
 window.mapaRio.abrir({...p,km:p.km==null?null:Number(p.km)});
 if(id!=='mapa-rio')window.panelNavigate(id,false,true);else window.scrollTo(0,0);
 if(id==='met-version'){
   const selector=$('#historial-cifras select');
   if(selector&&Array.from(selector.options).some(o=>o.value===p.corte)){selector.value=p.corte;selector.dispatchEvent(new Event('change'))}
 }
 if(id==='af-guia')window.FichaGuia.abrir(p);
 if(Object.hasOwn(galerias,id))window.FichasAgua.abrir(galerias[id],p);
 if(id==='grilla-mediciones')window.Grilla?.restaurar(Object.fromEntries([...params].filter(([k])=>k.startsWith('g.')).map(([k,v])=>[k.slice(2),v])));
 requestAnimationFrame(()=>{
    const zona=id==='af-guia'?$('.fa-nav'):Object.hasOwn(galerias,id)?el.querySelector('.ec-profile'):id==='grilla-mediciones'?el:null;
    zona?.scrollIntoView({block:'start'});
    if(/^[1-6]$/.test(p.paso))window.Relato?.abrir(+p.paso)
 });
 return true
}
function compartir(){
 const url=enlace(),nombre=t('Mapocho y Maipo','Mapocho and Maipo','Mapocho e Maipo');
 const mensaje=nombre+' · '+(archivo?t('Abre el panel descargado y pega este enlace en Compartir vista.','Open the downloaded panel and paste this link in Share view.','Abra o painel baixado e cole o link em Compartilhar vista.')+'\n':'')+url;
 redes.innerHTML=cab(redes,t('Compartir vista','Share view','Compartilhar vista'))+`
 <p>${t('El enlace conserva la sección, la hora y la selección. No incluye la dirección buscada ni tu ubicación.','The link keeps the section, time and selection. It excludes your address and location.','O link guarda a seção, o horário e a seleção. Exclui seu endereço e sua localização.')}</p>
 <label for="vista-url">${archivo?t('Enlace para otra copia del panel','Link for another copy of the panel','Link para outra cópia do painel'):t('Enlace a esta vista','Link to this view','Link para esta vista')}</label>
 <input type="text" id="vista-url" readonly>
 <button type="button" class="ac-principal" id="copiar-vista">${t('Copiar enlace','Copy link','Copiar link')}</button>
 <div class="ac-vias"><a target="_blank" rel="noopener noreferrer" id="ac-wa">WhatsApp ↗</a><a id="ac-mail">${t('Correo','Email','E-mail')} ↗</a></div>
 <div class="ac-estado" role="status"></div>
 <details ${archivo?'open':''}><summary>${t('Abrir una vista recibida','Open a shared view','Abrir uma vista recebida')}</summary>
 <p>${t('Si usas el ZIP, pega aquí el enlace que te enviaron. Ambos necesitan una copia de esta versión.','When using the ZIP, paste the link here. Both people need this version.','Ao usar o ZIP, cole aqui o link recebido. Ambos precisam desta versão.')}</p>
 <form class="ac-importar"><input type="text" id="vista-importar" placeholder="index.html#…" aria-label="${t('Pega el enlace','Paste link','Cole o link')}" required maxlength="3000"><button type="submit">${t('Abrir','Open','Abrir')}</button></form></details>`;
 $('#vista-url').value=url;
 $('#ac-wa').href='https://wa.me/?text='+encodeURIComponent(mensaje);
 $('#ac-mail').href='mailto:?subject='+encodeURIComponent(nombre)+'&body='+encodeURIComponent(mensaje);
 $('#copiar-vista').onclick=async()=>{
    let ok=false;
    try{await navigator.clipboard.writeText(url);ok=true}catch{
     $('#vista-url').select();try{ok=document.execCommand('copy')}catch{}
    }
    $('.ac-estado').textContent=ok?t('Enlace copiado','Link copied','Link copiado'):t('Selecciona el enlace y usa Copiar.','Select the link and copy it.','Selecione o link e use Copiar.')
 };
 $('.ac-importar').onsubmit=e=>{
   e.preventDefault();
   if(abrirVista($('#vista-importar').value,true))redes.close();
   else $('.ac-estado').textContent=t('Revisa el enlace y la versión del panel.','Check the link and panel version.','Verifique o link e a versão do painel.')
 };
 redes.showModal();$('#copiar-vista').focus()
}
window.VistaCompartida={abrir:compartir,enlace};
comparte.onclick=compartir;
function cargar(){if(location.hash.includes('?'))abrirVista(location.hash,false)}
addEventListener('popstate',cargar);if(document.readyState==='complete')cargar();else addEventListener('load',cargar,{once:true});
})();
