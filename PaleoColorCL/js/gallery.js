import { listCharacters, loadCharacter } from "./characters.js?v=103";
import { APP_VERSION } from "./config.js?v=103";
import { CharacterAnimator } from "./animation.js?v=103";
import { TextureSampler } from "./texture.js?v=103";

const $ = id => document.getElementById(id);
export function setupGallery(getText, initialList, editPhoto) {
  const dialog=$("gallery"), canvas=$("galleryArt"), ctx=canvas.getContext("2d");
  const select=$("chooseSpecies"), note=$("galleryNote"), player=new CharacterAnimator();
  let items=[], current=null, sampler=null, serial=0, tick=0, elapsed=0, last=0, index=0;
  const autoPlay=()=>!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let playing=autoPlay(), captured=false, flat=false;

  let original=null, soundState="idle";
  let recent=null, expanded=false;
  const resume=$("resumeArt"), showBig=$("showBig");
  // Sólo se mantiene la pintura recortada en memoria hasta cerrar esta pestaña.
  // Se libera la foto completa y no se persiste nada en el navegador.
  function remember(ch,take){
    if(!ch || !take?.ready)return;
    recent={ch,take};
    const mini=$("resumeMini"), c=mini.getContext("2d"), art=take.sourceCanvas;
    c.clearRect(0,0,mini.width,mini.height);
    const scale=Math.min(mini.width/art.width,mini.height/art.height);
    c.drawImage(art,(mini.width-art.width*scale)/2,(mini.height-art.height*scale)/2,art.width*scale,art.height*scale);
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
  dialog.addEventListener("cancel",e=>{if(expanded){e.preventDefault();enlarge(false);}});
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
  canvas.onclick=listen;
  $("editPhoto").onclick=()=>{
    if(!original)return;
    player.voiceBox.stop();
    editPhoto(original);
  };
  function labels(){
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
    p.replaceChildren();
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
        select.replaceChildren(...items.map(item=>new Option(String(item.number).padStart(2,"0")+" · "+item.name,item.id)));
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
    if (!(dialog.open || dialog.hasAttribute("open"))) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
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
  $("galleryBack").onclick=()=>{
    if(expanded){enlarge(false);return;}
    if (typeof dialog.close === "function") dialog.close();
    else {dialog.removeAttribute("open"); dialog.dispatchEvent(new Event("close"));}
  };
  dialog.addEventListener("close",()=>{
    if (dialog.open) return;
    serial++; cancelAnimationFrame(tick); player.stop(); current=null; sampler=null;
    captured=flat=false; original=null;enlarge(false);
    player.audioContext?.suspend().catch(()=>{});
    ctx.clearRect(0,0,canvas.width,canvas.height);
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
    if(current) window.open("plantillas.html?v="+APP_VERSION+"&id="+current.id,"_blank","noopener");
  };
  window.addEventListener("resize",refresh);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)player.voiceBox.stop();
    refresh();
  });
  return {open,openCapture,labels,remember};
}
