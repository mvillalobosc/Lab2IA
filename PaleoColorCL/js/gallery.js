import { openPanel, closePanel, replaceContent } from "./panels.js?v=106";
import { listCharacters, loadCharacter } from "./characters.js?v=106";
import { APP_VERSION } from "./config.js?v=106";
import { CharacterAnimator } from "./animation.js?v=106";
import { TextureSampler } from "./texture.js?v=106";

import { moveName } from "./routines.js?v=106";

const $ = id => document.getElementById(id);
export function setupGallery(getText, initialList, editPhoto) {
  const dialog=$("gallery");
  let canvas=$("galleryArt"), ctx=canvas.getContext("2d");
  function recoverContext(){
    if(ctx && !ctx.isContextLost?.())return true;
    const next=document.createElement("canvas");
    const context=next.getContext("2d",{willReadFrequently:true});
    if(!context)return false;
    next.id=canvas.id;
    next.setAttribute("role","img");
    next.setAttribute("aria-label",current?.name||"");
    next.onclick=interact;
    canvas.replaceWith(next);
    canvas=next;ctx=context;
    return true;
  }
  const select=$("chooseSpecies"), note=$("galleryNote"), player=new CharacterAnimator();
  let items=[], current=null, sampler=null, serial=0, tick=0, elapsed=0, last=0, index=0;
  const autoPlay=()=>!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let playing=autoPlay(), captured=false, flat=false;

  let original=null, soundState="idle";
  const strip=$("moveStrip");
  const motions=[$("motion0"),$("motion1"),$("motion2")];
  let active=-1;
  function highlight(){
    const selected=player.moves?.manual?.index??-1;
    if(active===selected)return;
    active=selected;
    motions.forEach((button,i)=>button.setAttribute("aria-pressed",String(active===i)));
  }
  function cue(index) {
    if(!current || flat || canvas.hidden)return;
    playing=true;
    player.playMove(index,player.startedAt+elapsed);
    labels();
    refresh();
  }
  motions.forEach((button,i)=>{button.onclick=()=>cue(i);});
  function interact(){
    if(playing && !flat)cue(null);
    listen();
  }
  // El visor intenta recuperar un lienzo perdido después de volver de la galería.
  const backup=$("flatBackup");
  function fallback(){
    cancelAnimationFrame(tick);tick=0;
    if(!sampler?.ready)return;
    try {
      const png=sampler.sourceCanvas.toDataURL("image/png");
      if(png && png!=="data:,"){
        backup.src=png;
        backup.alt=current?.name||"";
        backup.hidden=false;
        strip.hidden=true;
        canvas.hidden=true;
        $("pauseModel").hidden=$("compareArt").hidden=true;
        note.textContent=getText("flatInfo");
        return;
      }
    } catch {}
    $("galleryState").textContent=getText("photoDisplay");
  }
  let recent=null, expanded=false;
  const resume=$("resumeArt"), showBig=$("showBig");
  // Sólo se mantiene la pintura recortada en memoria hasta cerrar esta pestaña.
  // Se libera la foto completa y no se persiste nada en el navegador.
  function remember(ch,take){
    if(!ch || !take?.ready)return;
    recent={ch,take};
    const mini=$("resumeMini");
    // Una miniatura es opcional, especialmente en teléfonos con poca memoria.
    try {
      const c=mini.getContext("2d"), art=take.sourceCanvas;
      c.clearRect(0,0,mini.width,mini.height);
      const scale=Math.min(mini.width/art.width,mini.height/art.height);
      c.drawImage(art,(mini.width-art.width*scale)/2,(mini.height-art.height*scale)/2,art.width*scale,art.height*scale);
      mini.hidden=false;
    } catch {if(mini)mini.hidden=true;}
    resume.hidden=false;
  }
  resume.onclick=()=>{if(recent && !resume.disabled)openCapture(recent.ch,recent.take);};
  function enlarge(on){
    expanded=on;
    dialog.classList.toggle("expanded",on);
    dialog.scrollTop=0;
    showBig.setAttribute("aria-pressed",String(on));
    showBig.textContent=getText(on?"shrink":"expand");
    refresh();
  }
  showBig.onclick=()=>enlarge(!expanded);
  // Un enlace compartido también puede incluir from=plantillas. Sólo volver
  // por el historial cuando el catálogo abrió realmente este visor.
  const route=new URLSearchParams(location.search);
  const fromSheets=route.get("from")==="plantillas" && !!route.get("model");
  const sheetsUrl="plantillas.html?v="+APP_VERSION;
  let hasCatalog=false, leaving=false;
  if(fromSheets && history.length>1){
    const model=route.get("model");
    hasCatalog=history.state?.paleoCatalogHop===model;
    try {
      if(sessionStorage.getItem("paleoCatalogHop")===model){
        hasCatalog=true;
        sessionStorage.removeItem("paleoCatalogHop");
        history.replaceState({...history.state,paleoCatalogHop:model},"");
      }
    } catch { /* El archivo portátil puede no tener almacenamiento. */ }
    if(!hasCatalog && document.referrer){
      const ref=new URL(document.referrer), catalog=new URL(sheetsUrl,location.href);
      hasCatalog=ref.origin===catalog.origin && ref.pathname===catalog.pathname &&
        ref.searchParams.get("page")===catalog.searchParams.get("page");
    }
  }
  window.addEventListener("pageshow",()=>{leaving=false;});
  function returnToSheets(id){
    if(leaving)return;
    leaving=true;
    if(hasCatalog){
      // Imprimir desde la animación reutiliza el listado anterior. Así,
      // volver desde la ficha no abre otra vez la misma animación.
      if(!id)return history.back();
      try {
        sessionStorage.setItem("paleoPrintSheet",id);
        return history.back();
      } catch { /* Abrir la lámina directamente. */ }
    }
    const point=/^#top=-?\d{1,5}$/.test(location.hash)
      ? location.hash+"&item="+encodeURIComponent(id || route.get("model")) : "";
    location.replace(sheetsUrl+(id?"&id="+encodeURIComponent(id):"")+point);
  }
  function back(){
    if(expanded)return enlarge(false);
    if(fromSheets && !captured)return returnToSheets();
    closePanel(dialog);
  }
  dialog.addEventListener("cancel",event=>{
    if(expanded || (fromSheets && !captured)){event.preventDefault();back();}
  });
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape" && dialog.open && dialog.classList.contains?.("inlineViewer")){
      event.preventDefault();back();
    }
  });
  const hear=$("hearModel");
  function soundLabels(){
    const busy=soundState==="playing"||soundState==="loading";
    hear.disabled=!current;
    hear.textContent=getText(busy?"stopSound":"sound");
    hear.setAttribute("aria-pressed",String(busy));
    $("soundNote").textContent=getText(soundState==="error"?"audioError":"soundNote");
  }
  player.voiceBox.onState=state=>{soundState=state;soundLabels();};
  async function listen(){
    if(!current)return;
    if(soundState==="playing"||soundState==="loading"){player.voiceBox.stop();return;}
    const key=serial;
    if(!flat && playing) player.react?.(player.startedAt+elapsed);
    await player.unlockAudio();
    if(key!==serial||document.hidden)return;
    if(!player.voiceBox.play())player.voiceBox.onState("error");
  }
  hear.onclick=listen;
  canvas.onclick=interact;
  $("editPhoto").onclick=()=>{
    if(!original)return;
    player.voiceBox.stop();
    Promise.resolve(editPhoto(original)).catch(()=>{note.textContent=getText("photoEditor");});
  };
  function labels(){
    dialog.classList.toggle("outlineView",!captured);
    strip.hidden=flat || !current || canvas.hidden;
    if (current){
      strip.setAttribute("aria-label",getText("moveLabel"));
      motions.forEach((button,i)=>{
        button.textContent=moveName(player.moves.keys[i],document.documentElement.lang);
      });
    }
    highlight();
    soundLabels();
    $("resumeLabel").textContent=getText("resume");
    showBig.disabled=!current;
    showBig.textContent=getText(expanded?"shrink":"expand");
    $("editPhoto").hidden=!captured||!original;
    $("editPhoto").textContent=getText("adjust");
    $("galleryTitle").textContent=getText(captured?"myDrawing":"outlines");
    $("galleryBack").textContent=getText(captured?"another":"back");
    $("modelPicker").hidden=captured;
    $("openSheet").hidden=captured;
    $("pauseModel").hidden=flat;
    $("pauseModel").textContent=getText(playing?"pause":"play");
    $("compareArt").hidden=$("saveArt").hidden=!captured;
    $("compareArt").textContent=getText(flat?"animate":"compare");
    $("saveArt").textContent=getText("saveArt");
    $("nextFact").textContent=getText("more");
    $("openSheet").textContent=getText("sheet");
    $("nextModel").ariaLabel=getText("next");
    $("prevModel").ariaLabel=getText("prev");
    select.ariaLabel=getText("outlines");
    note.textContent=getText(captured?"captureNote":"lineNote");
  }

  function draw(now){
    try {
      if(!recoverContext())return fallback();
      drawFrame(now);
    } catch {fallback();}
  }
  function drawFrame(now){
    tick=0;
    if (!(dialog.open || dialog.hasAttribute("open")) || !current || document.hidden) return;
    if (playing && last) elapsed+=Math.min(90,now-last);
    last=now;
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio || 1,2);
    if(canvas.width!==Math.round(width*ratio) || canvas.height!==Math.round(height*ratio)){
      canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const [w,h]=current.frame.texture;
    if (flat) {
      const fit=Math.min(width*.96/w,height*.94/h);
      ctx.drawImage(sampler.sourceCanvas,(width-w*fit)/2,(height-h*fit)/2,w*fit,h*fit);
      return;
    }
    const flying=player.animation.flies || player.animation.swims;
    const scale=Math.min(width*(expanded ? .9 : captured ? .86 : .76)/w,height*(flying ? .74 : .8)/h);
    const floor=height*.86;
    const y=flying?height*.51:Math.min(height*.58,floor-(player.groundY-h/2)*scale);
    player.render(ctx, sampler.getParts(), {width:w*scale,height:h*scale,angle:0,
      center:[width/2,y],silent:true,hideBubble:true}, {width,height},player.startedAt+elapsed);
    highlight();
    if(playing) tick=requestAnimationFrame(draw);
  }
  function refresh(){
    cancelAnimationFrame(tick); last=0;
    if(current && (dialog.open || dialog.hasAttribute("open")) && !document.hidden) tick=requestAnimationFrame(draw);
  }
  function fact(){
    const facts=current?.facts?.items??[];
    $("nextFact").hidden=facts.length<2;
    const item=facts[index%facts.length];
    $("factTitle").textContent=item?.label??"";
    const p=$("factText");
    replaceContent(p);
    for (const [i,text] of (item?.text??"").split("**").entries()) {
      if (i%2) {
        const strong=document.createElement("strong"); strong.textContent=text; p.append(strong);
      } else p.append(text);
    }
    $("factCount").textContent=facts.length ? (index%facts.length+1)+" / "+facts.length : "";
  }
  function showCharacter(ch, entry) {
    player.setCharacter(ch);
    current=ch; index=0; elapsed=0;
    $("galleryState").textContent="";
    const info = captured ? [ch.name] : [entry.group,entry.epoch,ch.facts?.sizeM ? ch.facts.sizeM+" m":null];
    $("modelInfo").textContent=info.filter(Boolean).join("  ·  ");
    backup.hidden=true;backup.removeAttribute("src");
    canvas.hidden=false;
    canvas.setAttribute("aria-label",ch.name);
    $("modelFacts").hidden=false;
    $("openSheet").disabled=false;
    labels(); fact(); refresh();
  }
  async function pick(id){
    if (captured) return;
    const key=++serial;
    cancelAnimationFrame(tick);
    current=null;
    strip.hidden=true;
    player.stop();
    canvas.hidden=true;
    $("galleryState").textContent=getText("loadingCharacter");
    $("openSheet").disabled=true;
    $("modelFacts").hidden=true;
    $("modelInfo").textContent="";
    try {
      if (!items.length) {
        items = await initialList;
        if(!items.length) items=await listCharacters();
        if(key!==serial) return;
        if(!items.length) throw new Error("index");
        replaceContent(select,...items.map(item=>new Option(String(item.number).padStart(2,"0")+" · "+item.name,item.id)));
      }
      const entry=items.find(c=>c.id===id) || items[0];
      select.value=entry.id;
      const ch=await loadCharacter(entry.id);
      if(key!==serial || !(dialog.open || dialog.hasAttribute("open"))) return;
      sampler ??= new TextureSampler();
      sampler.loadPreview(ch);
      showCharacter(ch,entry);
    } catch(error){
      if(key!==serial) return;
      console.warn(error);
      $("galleryState").textContent=getText("unknownCharacter");
    }
  }

  function cycle(n) {
    if (items.length) pick(items[(select.selectedIndex+n+items.length)%items.length].id);
  }
  function reveal(isCapture) {
    captured=isCapture; flat=false; playing=autoPlay();
    labels();
    openPanel(dialog);
    dialog.scrollTop=0;
  }
  function openCapture(ch,take,photo=null) {
    remember(ch,take);
    original=photo;
    serial++;
    sampler=take;
    reveal(true);
    showCharacter(ch);
  }
  function open(id) {
    if (captured) sampler=null;
    reveal(false);
    pick(id || select.value || "stegouros");
  }
  $("gateModels").onclick=()=>open();
  $("galleryBack").onclick=back;
  dialog.addEventListener("close",()=>{
    if (dialog.open) return;
    dialog.classList.remove("inlineViewer");
    serial++; cancelAnimationFrame(tick); player.stop(); current=null; sampler=null;
    captured=flat=false; original=null;enlarge(false);
    player.audioContext?.suspend().catch(()=>{});
    ctx?.clearRect(0,0,canvas.width,canvas.height);
    backup.hidden=true;backup.removeAttribute("src");
  });
  $("prevModel").onclick=()=>cycle(-1);
  $("nextModel").onclick=()=>cycle(1);
  select.onchange=()=>pick(select.value);
  $("nextFact").onclick=()=>{index++;fact();};
  $("pauseModel").onclick=()=>{playing=!playing; labels();refresh();};
  $("compareArt").onclick=()=>{
    if(!captured) return;
    flat=!flat;
    if(!flat) playing=true;
    labels();refresh();
  };
  $("saveArt").onclick=()=>{
    if(!captured || !sampler?.ready) return;
    const a=document.createElement("a");
    a.download="PaleoColorCL-"+current.id+".png";
    a.href=sampler.sourceCanvas.toDataURL("image/png");
    a.click();
  };
  $("openSheet").onclick=()=>{
    if(!current)return;
    if(fromSheets)return returnToSheets(current.id);
    location.assign(sheetsUrl+"&id="+encodeURIComponent(current.id));
  };
  if(typeof ResizeObserver==="function")new ResizeObserver(refresh).observe($("galleryStage"));
  window.addEventListener("resize",refresh);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)player.voiceBox.stop();
    refresh();
  });
  return {open,openCapture,labels,remember};
}
