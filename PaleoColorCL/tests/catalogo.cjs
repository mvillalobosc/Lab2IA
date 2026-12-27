/** Vuelve a imprimir cada ficha en memoria. Usa la misma ventana de detección que la cámara. */
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {resolve} = require("node:path");
const {createCanvas,Image,ImageData} = require("@napi-rs/canvas");
globalThis.document={createElement:()=>createCanvas(1,1)};
globalThis.window={jsQR:require("../js/vendor/jsQR.js"),qrcode:require("../js/vendor/qrcode.js")};
Object.assign(globalThis,{Image,ImageData});
globalThis.fetch=async path=>({ok:true,json:async()=>JSON.parse(readFileSync(resolve(__dirname,"..",path.split("?")[0]),"utf8"))});
async function run(){
  const {listCharacters,loadCharacter,loadTemplate}=await import("../js/characters.js");
  const {renderSheet}=await import("../js/template.js");
  const {TextureSampler}=await import("../js/texture.js");
  const {SheetTracker}=await import("../js/tracker.js");
  const camera=createCanvas(720,1280), ctx=camera.getContext("2d");
  camera.videoWidth=720; camera.videoHeight=1280; camera.readyState=4;
  const tracker=new SheetTracker(camera), tex=new TextureSampler();
  const list=await listCharacters();
  assert.equal(new Set(list.map(c=>c.id)).size,50);
  const missed=[];
  let total=0,worst=0;
  for(const entry of list){
    const ch=await loadCharacter(entry.id);
    const t=await loadTemplate(entry.id);
    const {canvas}=renderSheet({...t,frame:t.frameId});
    assert.equal(canvas.width,1200); assert.equal(canvas.height,1704);
    ctx.fillStyle="#969085";ctx.fillRect(0,0,720,1280);ctx.drawImage(canvas,60,214,600,852);
    tracker.reset();
    tex.load(ch);
    let ok=false;
    for(let i=0;i<4;i++){
      const now=i*125;
      tracker.update(now);
      const g=tracker.getCaptureGeometry(now,ch.frame);
      if (!g) continue;
      assert.equal(tracker.characterId,entry.id);
      const result=tex.capture(camera,g);
      if (result.ok) {ok=true;total++;worst=Math.max(worst,i+1);break;}
    }
    if (!ok) missed.push(ch.name);
    canvas.width=canvas.height=1;
  }
  console.log(total+"/50 láminas con QR, cuatro marcas y textura. Máximo de lecturas entre las reconocidas",worst);
  assert.deepEqual(missed,[]);
}
run().catch(err=>{console.error(err);process.exitCode=1;});
