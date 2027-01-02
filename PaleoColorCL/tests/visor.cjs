/**
 * Prueba integral del visor con DOM mínimo y video simulado con lienzos.
 * node tests/visor.cjs [archivo HTML portátil local de confianza]
 */
const {createCanvas, Image, ImageData,loadImage} = require("@napi-rs/canvas");
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const {pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.resolve(root,file),"utf8");
const html=read("index.html");
const listeners=new WeakMap(), frames=new Map();
let serial=0, download=null;
function target(el={}) {
  listeners.set(el,{});
  el.addEventListener=(name,fn)=>{ (listeners.get(el)[name]??=[]).push(fn); };
  el.fire=(name,evt={})=>Promise.all((listeners.get(el)[name]||[]).map(fn=>fn(evt)));
  return el;
}
function element(tag,id) {
  const e=target(tag==="canvas"||tag==="video"?createCanvas(1,1):{});
  return Object.assign(e,{id,style:{},dataset:{},children:[],textContent:"",value:"",
    clientWidth:350,clientHeight:220,
    hasAttribute(k){return !!this[k];},setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},
    click(){if(tag==="a")download={url:this.href,file:this.download};},
    appendChild(c){this.children.push(c);return c;},append(...c){this.children.push(...c);},
    replaceChildren(...c){this.children=c;},prepend(){},showModal(){this.open=true;},
    close(){this.open=false;this.fire("close");},classList:{add(){}, remove(){},toggle(){}},
    getBoundingClientRect:()=>({width:390,height:844,left:0,top:0}),
  });
}
const ids=new Map([...html.matchAll(/<([a-z0-9]+)[^>]*? id="([^"]+)"/g)].map(([,tag,id])=>[id,element(tag,id)]));
const $=id=>{assert(ids.has(id),"Falta #"+id);return ids.get(id);};
ids.set("page-index",{content:{cloneNode:()=>({})}});
const langs=["es","pt","en"].map(lang=>({ ...element("button"),dataset:{lang} }));
globalThis.document=target({body:element("body"),documentElement:{},getElementById:$,createElement:element,
  querySelectorAll:()=>langs,hidden:false});
globalThis.window=target(globalThis);
Object.assign(globalThis,{Image,ImageData,location:{search:"?debug=1"},isSecureContext:true,
  Option:class {constructor(name,id){this.textContent=name;this.value=id;}},
  requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},
  cancelAnimationFrame:id=>frames.delete(id),
  fetch:async url=>({ok:true,json:async()=>JSON.parse(read(String(url).split("?")[0]))}),
  createImageBitmap:async file=>loadImage(Buffer.from(await file.arrayBuffer())),
  jsQR:require("../js/vendor/jsQR.js"), qrcode:require("../js/vendor/qrcode.js"),
});
let video=$("cam"),track=null,ending=0;
Object.assign(video,{readyState:4,videoWidth:720,videoHeight:1280,width:720,height:1280,
  play:async()=>{},pause(){},currentTime:0});
function stream(){
  track=target({readyState:"live",stop(){this.readyState="ended"; ending++;}});
  const fixed=track;
  return {getTracks:()=>[fixed],getVideoTracks:()=>[fixed]};
}
let clock=performance.now();
const step=async ()=>{
  clock+=120;video.currentTime+=.12;
  const pending=[...frames.values()];frames.clear();
  for(const fn of pending) fn(clock);
  await new Promise(resolve=>setTimeout(resolve,20));
};
const load=name=>import(pathToFileURL(path.resolve(root,"js/"+name+".js")).href);
async function main(){
  const {planeFor,projectPlane}=await load("projection");
  const {transformPoint}=await load("geometry");
  for(const size of [[704,392],[512,512],[384,512]]){
    const plane=planeFor(size), transform=[340,50,45,-22,298,286,.3,.05,1];
    const screen={scale:1.24,x:-200,y:20};
    const matrix=projectPlane(plane,transform,screen);
    for(let u=0;u<=1;u+=.25) for(let v=0;v<=1;v+=.25){
      const a=plane.left+u*size[0], b=plane.top+v*size[1], d=matrix[3]*a+matrix[7]*b+matrix[15];
      const p=transformPoint(transform,u,v);
      assert(Math.abs((matrix[0]*a+matrix[4]*b+matrix[12])/d-(screen.x+screen.scale*p[0]))<1e-6);
      assert(Math.abs((matrix[1]*a+matrix[5]*b+matrix[13])/d-(screen.y+screen.scale*p[1]))<1e-6);
    }
  }
  if(process.argv[2]){
    const content=fs.readFileSync(process.argv[2],"utf8");
    const scripts=[...content.matchAll(/<script>\s*([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length,3);
    for(const [,code] of scripts) require("node:vm").runInThisContext(code);
    assert.equal(Object.keys(window.PALEO_ASSETS).length,51);
  } else await load("app");
  await step();await step();
  assert.equal($("coverArt").width,704);
  assert.equal($("gateModels").textContent,"Ver dibujos sin pintar");
  await langs[2].fire("click");assert.equal($("gateModels").textContent,"See uncoloured drawings");
  await langs[0].fire("click");
  $("gateModels").onclick();
  for(let i=0;i<10&&!$("modelInfo").textContent;i++) await step();
  await step();
  assert.equal($("chooseSpecies").children.length,50);
  assert.equal($("chooseSpecies").value,"stegouros");
  assert.equal($("galleryArt").width,350);
  assert.equal($("galleryArt").getContext("2d").getImageData(175,110,1,1).data[3],255);
  $("pauseModel").onclick();await step();assert.equal(frames.size,0);
  assert.equal($("compareArt").hidden,true);
  assert.equal($("saveArt").hidden,true);
  assert.equal($("modelPicker").hidden,false);
  for(const id of ["megalodon","stegouros","arackar"]){
    $("chooseSpecies").value=id;
    $("chooseSpecies").onchange();
  }
  for(let n=0;n<20&&!$("modelInfo").textContent;n++) await step();
  assert.match($("modelInfo").textContent,/Saurópodo/);
  $("galleryBack").onclick();
  const warn=console.warn;
  console.warn=(s,...a)=>{if(!String(s).includes("AudioContext"))warn(s,...a);};
  navigator.mediaDevices={getUserMedia:async()=>{throw Object.assign(new Error(),{name:"NotAllowedError"});}};
  await $("startBtn").fire("click");assert.match($("gateMsg").textContent,/bloqueada/);
  let resolvePermission;
  navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{resolvePermission=resolve;});
  const wait=$("startBtn").fire("click");
  await $("startBtn").fire("click");
  resolvePermission(stream());await wait;assert.equal(ending,1);assert.equal(video.srcObject,null);
  navigator.mediaDevices.getUserMedia=async()=>stream();
  await $("startBtn").fire("click");assert.equal($("gate").hidden,true);
  const {loadCharacter}=await load("characters");
  const {renderSheet}=await load("template");
  async function scan(id){
    const c=await loadCharacter(id);
    const paper=renderSheet({...c,frame:c.frameId}).canvas;
    const ctx=video.getContext("2d");ctx.fillStyle="#888";ctx.fillRect(0,0,720,1280);
    ctx.drawImage(paper,60,214,600,852);
    for(let n=0;n<12 && window.__COLOREA_DEBUG__?.characterId!==id;n++) await step();
    assert.equal(window.__COLOREA_DEBUG__?.characterId,id);
    assert.equal($("arCanvas").hidden,false);
    assert.match($("arCanvas").style.transform,/^matrix3d\(/);
    assert(!/NaN|Infinity/.test($("arCanvas").style.transform));
    assert.equal($("statusText").textContent,c.name);
  }
  await scan("stegouros");await scan("megalodon");await scan("antifer");
  $("anchorBtn").onclick();await step();assert.equal($("anchorBtn")["aria-pressed"],"true");
  document.hidden=true; await document.fire("visibilitychange");assert.equal(frames.size,0);
  document.hidden=false; await document.fire("visibilitychange");await step();
  await track.fire("ended");assert.equal(ending,2);await step();
  assert.equal($("gate").hidden,false);assert.equal(video.srcObject,null);
  assert.equal($("gallery").open,true);$("galleryBack").onclick();
  await $("startBtn").fire("click");await scan("arackar");
  assert.equal($("keepDrawing").hidden,false);
  $("newDrawing").onclick();
  assert.equal($("keepDrawing").hidden,true);
  assert.equal(window.__COLOREA_DEBUG__,undefined);
  await scan("arackar");
  const original=window.__COLOREA_DEBUG__.textureDataUrl;
  video.getContext("2d").fillStyle="#888";video.getContext("2d").fillRect(0,0,720,1280);
  for(let i=0;i<36;i++) {await step(); assert.equal($("arCanvas").hidden,false);}
  assert.equal($("statusText").textContent,"Dibujo en pantalla");
  assert.equal(window.__COLOREA_DEBUG__.textureDataUrl,original);
  assert.equal($("keepDrawing").hidden,false);
  $("keepDrawing").onclick();await step();
  assert.equal(ending,3);assert.equal(video.srcObject,null);
  assert.equal($("gallery").open,true);assert.equal($("modelPicker").hidden,true);
  assert.equal($("compareArt").hidden,false);
  $("compareArt").onclick();await step();
  assert.equal(frames.size,0);
  $("saveArt").onclick();assert.equal(download.file,"PaleoColorCL-arackar.png");
  assert.equal(download.url,original);
  $("compareArt").onclick();await step();assert.equal(frames.size,1);
  $("galleryBack").onclick();assert.equal(frames.size,0);
  assert.equal($("keepDrawing").hidden,true);
  // Al faltar el QR, la cámara estable recurre al contorno. La misma
  // toma sigue visible al retirar la hoja y al regresar el QR al encuadre.
  await $("startBtn").fire("click");
  const echo=await loadCharacter("stegouros");
  const bare=renderSheet({...echo,frame:echo.frameId}).canvas;
  const cx=bare.getContext("2d");
  cx.fillStyle="white";cx.fillRect(425,100,370,300);
  const live=video.getContext("2d");live.drawImage(bare,60,214,600,852);
  for(let i=0;i<35&&!window.__COLOREA_DEBUG__;i++)await step();
  assert.equal(window.__COLOREA_DEBUG__?.characterId,"stegouros");
  assert.equal(window.__COLOREA_DEBUG__?.geometryMode,"outline");
  await step();
  assert.equal($("arCanvas").hidden,false);
  const full=renderSheet({...echo,frame:echo.frameId}).canvas;
  live.drawImage(full,60,214,600,852);
  for(let i=0;i<17;i++){await step();assert.equal($("arCanvas").hidden,false);}
  assert.equal($("statusText").textContent,echo.name);
  assert.equal(window.__COLOREA_DEBUG__?.markerCount,4);
  live.fillStyle="#fff";live.fillRect(0,0,720,1280);
  for(let i=0;i<31;i++){await step();assert.equal($("arCanvas").hidden,false);}
  assert.equal($("statusText").textContent,"Dibujo en pantalla");
  live.drawImage(full,12,140,675,959);
  for(let i=0;i<15;i++){await step();assert.equal($("arCanvas").hidden,false);}
  assert.equal($("statusText").textContent,echo.name);
  $("stopBtn").onclick();
  // Una foto inválida permite reintentar sin abrir la cámara.
  navigator.mediaDevices.getUserMedia=async()=>{assert.fail("No se debe iniciar la cámara para leer fotos");};
  const input=$("photoInput");
  input.files=[new Blob([],{type:"image/jpeg"})];await input.fire("change");
  assert.match($("gateMsg").textContent,/No pude/);
  assert.equal($("photoBtn").disabled,false);assert.equal($("startBtn").disabled,false);
  const model=await loadCharacter("stegouros");
  const sheet=renderSheet({...model,frame:model.frameId}).canvas;
  const ctx=sheet.getContext("2d");
  ctx.globalCompositeOperation="multiply";ctx.fillStyle="#1bc577";
  ctx.fillRect(450,860,230,120);
  input.files=[new Blob([sheet.toBuffer("image/png")],{type:"image/png"})];
  await input.fire("change");await step();
  assert.equal($("gateMsg").textContent,"");
  assert.equal($("modelPicker").hidden,true);
  assert.equal($("gallery").open,true);assert.equal($("galleryTitle").textContent,"¡Tu dibujo cobra vida!");
  assert.equal($("openSheet").hidden,true);assert.equal(video.srcObject,null);
  assert.equal($("saveArt").hidden,false);$("saveArt").onclick();
  assert.equal(download.file,"PaleoColorCL-stegouros.png");
  const png=await loadImage(download.url);
  const tex=createCanvas(png.width,png.height).getContext("2d");tex.drawImage(png,0,0);
  const pixels=tex.getImageData(0,0,png.width,png.height).data;
  assert.equal(pixels[3],0);
  let green=0;
  for(let i=0;i<pixels.length;i+=4) if(pixels[i+1]>140&&pixels[i]<65&&pixels[i+3]===255)green++;
  assert.ok(green>1000,green);
  $("galleryBack").onclick();assert.equal(frames.size,0);
  $("gateModels").onclick();await step();await step();
  assert.equal($("modelPicker").hidden,false);assert.equal($("saveArt").hidden,true);
  $("galleryBack").onclick();
  console.log("OK · proyección, portada, galería, idiomas, permisos, cuatro QR, reinicio, retiro de hoja, foto local, PNG transparente y cierre");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
