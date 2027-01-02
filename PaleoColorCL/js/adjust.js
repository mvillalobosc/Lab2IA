import { openPanel, closePanel, replaceContent } from "./panels.js?v=105";
import { listCharacters, loadCharacter } from "./characters.js?v=105";
import { manualPhoto, suggestCorners } from "./photo.js?v=105";
import { frameFromMarkers, identifyDrawing, refineDrawing } from "./recognition.js?v=105";
import { homographyLS, isConvexQuad } from "./geometry.js?v=105";
import { projectPlane } from "./projection.js?v=105";
import { UNIT_SQUARE } from "./config.js?v=105";

const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// El dibujo guía usa la misma proyección que la captura. No se mezcla con los píxeles guardados.
export function setupAdjust(t, initialList, onDone) {
  const dialog=$("adjust"), box=$("adjustBox"), select=$("adjustAnimal");
  const handles=[0,1,2,3].map(i=>$("point"+i));
  const image=$("adjustImage"), guide=$("adjustGuide"), ok=$("adjustAccept");
  let aligned=null, photo=null, ch=null, corners=[], mode="frame", sequence=0, drag=null, fit, saving=false;

  function showGuide(){
    if(!ch)return;
    const [w,h]=ch.frame.texture;
    guide.width=w;guide.height=h;
    const ctx=guide.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(ch.lineart,0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h), data=pixels.data;
    for(let i=0;i<data.length;i+=4){
      const alpha=1-(data[i]+data[i+1]+data[i+2])/765;
      data[i]=0;data[i+1]=230;data[i+2]=206;
      data[i+3]=Math.round(data[i+3]*Math.min(1,alpha*2));
    }
    ctx.putImageData(pixels,0,0);
  }
  function render(){
    if(!photo || !dialog.open)return;
    const {canvas}=photo;
    const w=box.clientWidth, h=box.clientHeight;
    const s=Math.min((w-48)/canvas.width,(h-48)/canvas.height);
    if(s<=0)return;
    fit={scale:s,x:(w-canvas.width*s)/2,y:(h-canvas.height*s)/2};
    const x=fit.x,y=fit.y,r=Math.min(window.devicePixelRatio||1,2);
    if(image.width!==Math.round(w*r)||image.height!==Math.round(h*r)){
      image.width=Math.round(w*r);image.height=Math.round(h*r);
    }
    const ctx=image.getContext("2d");
    ctx.setTransform(r,0,0,r,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(canvas,x,y,canvas.width*s,canvas.height*s);
    guide.hidden=true;
    const ready=ch && corners.length===4;
    for(const [i,b] of handles.entries()){
      b.hidden=!ready;
      if(!ready)continue;
      b.style.left=clamp(x+corners[i][0]*s,16,w-16)+"px";
      b.style.top=clamp(y+corners[i][1]*s,16,h-16)+"px";
    }
    $("adjustRotate").disabled=!ready;
    $("adjustFine").disabled=ok.disabled=true;
    if(!ready)return;
    const valid=isConvexQuad(corners);
    const p=mode==="markers" && valid?frameFromMarkers(corners,ch.frame):corners;
    const m=valid && isConvexQuad(p) && homographyLS(UNIT_SQUARE,p);
    const width=guide.width, height=guide.height;
    const matrix=m && projectPlane({width,height,left:0,top:0,pose:{width,height}},m,fit);
    ctx.strokeStyle=matrix?"#007d73":"#dc5336";ctx.lineWidth=1.8;
    ctx.setLineDash([6,4]);ctx.beginPath();
    corners.forEach(([a,b],i)=>i?ctx.lineTo(x+a*s,y+b*s):ctx.moveTo(x+a*s,y+b*s));
    ctx.closePath();ctx.stroke();
    if(matrix){
      guide.style.transform="matrix3d("+matrix.join(",")+")";
      guide.hidden=false;$("adjustFine").disabled=ok.disabled=saving;
    }
  }

  function reset(nextMode=mode){
    if(saving)return;
    mode=nextMode;
    $("byMarkers").setAttribute("aria-pressed",String(mode==="markers"));
    $("byFrame").setAttribute("aria-pressed",String(mode==="frame"));
    $("adjustTip").textContent=t(mode==="frame"?"adjFrameTip":"adjMarkTip");
    $("adjustError").textContent="";
    corners=ch?suggestCorners(aligned||photo,ch,mode):[];
    render();
  }

  async function change(){
    const key=++sequence;
    aligned=null;ch=null;corners=[];render();
    if(!select.value) return;
    try{
      const model=await loadCharacter(select.value);
      if(key!==sequence || !photo)return;
      // Al confirmar un nombre, buscar sólo esa silueta en la foto. No aplicar
      // un ajuste genérico si ya hay una posición específica para ese dibujo.
      if(photo.id!==model.id || !photo.corners){
        const match=identifyDrawing(photo.canvas,model.id,photo.markers?[photo.markers]:[]);
        if(match?.id===model.id && match.corners){
          aligned={...photo,id:model.id,corners:match.corners,markers:match.markers};
          mode=match.markers?"markers":"frame";
        }
      }
      ch=model; showGuide(); reset();
    } catch {if(key===sequence)$("adjustError").textContent=t("unknownCharacter");}
  }

  function move(i,dx,dy,original){
    const {width,height}=photo.canvas;
    const chosen=i<0?original:[original[i]];
    for(const [x,y] of chosen){
      dx=clamp(dx,-width*.18-x,width*1.18-x);
      dy=clamp(dy,-height*.18-y,height*1.18-y);
    }
    corners=original.map(([x,y],j)=>i<0||i===j?[x+dx,y+dy]:[x,y]);
    $("adjustError").textContent="";
    $("adjustTip").textContent=t(mode==="frame"?"adjFrameTip":"adjMarkTip");
    render();
  }
  box.addEventListener("pointerdown",e=>{
    if(!ch||drag||saving||!fit||e.button!==0)return;
    drag={pointer:e.pointerId,i:handles.indexOf(e.target),x:e.clientX,y:e.clientY,original:corners};
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove",e=>{
    if(!drag||e.pointerId!==drag.pointer)return;
    move(drag.i,(e.clientX-drag.x)/fit.scale,(e.clientY-drag.y)/fit.scale,drag.original);
  });
  box.addEventListener("lostpointercapture",()=>{drag=null;});
  handles.forEach((b,i)=>b.addEventListener("keydown",e=>{
    const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!v||!ch||saving)return;
    e.preventDefault();
    const size=(e.shiftKey?6:1)/fit.scale;
    move(i,v[0]*size,v[1]*size,corners);
  }));
  $("byMarkers").onclick=()=>reset("markers");
  $("byFrame").onclick=()=>reset("frame");
  $("adjustReset").onclick=()=>reset();
  $("adjustRotate").onclick=()=>{
    if(!ch||saving)return;
    corners=[corners[1],corners[2],corners[3],corners[0]];
    $("adjustError").textContent="";
    render();
  };
  $("adjustFine").onclick=()=>{
    if(!ch||saving)return;
    const frame=mode==="markers"?frameFromMarkers(corners,ch.frame):corners;
    if(!isConvexQuad(frame))return;
    const better=refineDrawing(photo.canvas,ch.id,frame);
    reset("frame");
    corners=better;render();
    $("adjustTip").textContent=t(better===frame?"adjReview":"adjDone");
  };
  select.onchange=change;
  $("adjustCancel").onclick=()=>closePanel(dialog);
  dialog.addEventListener("close",()=>{
    if(dialog.open)return;
    sequence++;photo=aligned=ch=drag=null; corners=[];saving=false;
    image.width=guide.width=1;
  });
  window.addEventListener("resize",render);
  if(typeof ResizeObserver==="function")new ResizeObserver(render).observe(box);
  ok.onclick=async()=>{
    if(!photo || !ch || saving || ok.disabled)return;
    const key=++sequence;
    saving=ok.disabled=true;
    try{
      const result=await manualPhoto(photo,ch.id,corners,mode);
      if(key!==sequence)return;
      const fixed={...photo,id:ch.id,markers:mode==="markers"?corners:null,
        corners:mode==="markers"?frameFromMarkers(corners,ch.frame):corners};
      closePanel(dialog);
      onDone({...result,photo:fixed});
    } catch(e){
      if(key!==sequence)return;
      $("adjustError").textContent=t(e.message==="photoLighting"?"photoLighting":"adjError");
      saving=false;render();
    }
  };

  return async (source,reason)=>{
    const key=++sequence;
    const list=await initialList;
    const items=list.length?list:await listCharacters();
    if(key!==sequence)return;
    saving=false;drag=aligned=ch=null;corners=[];
    photo=source;
    mode=photo.markers&&!photo.refined?"markers":"frame";
    const labels={adjustTitle:"adjust",adjustFine:"adjFine",adjustCancel:"cancel",animalLabel:"adjAnimal",byMarkers:"adjMarkers",
      byFrame:"adjFrame",adjustRotate:"adjRotate",adjustReset:"adjReset",adjustAccept:"adjAccept"};
    for(const [el,word] of Object.entries(labels))$(el).textContent=t(word);
    handles.forEach((b,i)=>b.setAttribute("aria-label",t("adjPoint")+" "+(i+1)));
    $("adjustWhy").textContent=reason?t(reason==="photoMissingQR"?"adjustQR":"adjustMarks"):"";
    replaceContent(select,new Option(t("adjChoose"),""),...items.map(a=>new Option(
      String(a.number).padStart(2,"0")+" · "+a.name,a.id)));
    select.value=items.some(c=>c.id===photo.id)?photo.id:"";
    openPanel(dialog);dialog.scrollTop=0;
    reset();await change();
  };
}
