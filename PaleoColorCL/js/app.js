import { refineDrawing } from "./recognition.js?v=106";
import { homographyLS } from "./geometry.js?v=106";
import { FirstDrawing } from "./camera-photo.js?v=106";
import { setupAdjust } from "./adjust.js?v=106";
import { setupHistory } from "./history.js?v=106";
import { scanPhoto, scanFrame } from "./photo.js?v=106";
import { APP_VERSION, CAPTURE, UNIT_SQUARE } from "./config.js?v=106";
import { planeFor, projectPlane } from "./projection.js?v=106";
import { setupGallery } from "./gallery.js?v=106";
import { createTranslator } from "./i18n.js?v=106";
import { listCharacters, loadCharacter } from "./characters.js?v=106";
import { renderCover } from "./cover.js?v=106";
import { BRAND, citationText, contactText } from "./credits.js?v=106";
import { drawFactCard } from "./facts.js?v=106";
import { drawPaperPatch } from "./tear.js?v=106";
import { SheetTracker } from "./tracker.js?v=106";
import { TextureSampler } from "./texture.js?v=106";
import { CharacterAnimator } from "./animation.js?v=106";

// Sellado por tools/sellar_version.py. Debe coincidir con APP_VERSION de config.js:
// si no coinciden, el navegador mezcló módulos de dos versiones desde su caché.
const BUILD = "106";

const $ = (id) => document.getElementById(id);
const stage = $("stage");
const video = $("cam");
const arCanvas = $("arCanvas");
const arContext = arCanvas.getContext("2d");
const overlay = $("overlay");
const overlayContext = overlay.getContext("2d");
const status = $("status");
const statusText = $("statusText");
const toggle = $("animToggle");
const switchText = $("switchText");
const gate = $("gate");
const startButton = $("startBtn");
const gateMessage = $("gateMsg");
const modal = $("modal");
const toastElement = $("toast");
const fatal = $("fatal");

if (BUILD !== APP_VERSION) {
  fatal.textContent = `Módulos de versiones distintas: app.js es v${BUILD} y config.js es v${APP_VERSION}. `
    + "El navegador está sirviendo archivos viejos desde su caché. Recargá forzado "
    + "(Ctrl+Shift+R) o borrá los datos del sitio.";
  fatal.style.display = "grid";
}

const tracker = new SheetTracker(video);
const firstDrawing=new FirstDrawing();
let searchToken=0;
function resetSearch(){
  searchToken++;firstDrawing.reset();
  firstDrawing.next=performance.now()+240;
}

let textureSampler = new TextureSampler();
const animator = new CharacterAnimator();

let language = "es";
let translate = createTranslator(language);
let running = false;
let animationEnabled = true;
let starting = false, session = 0, animationFrame = 0, startupTimeout = 0;
let anchored = false, plane = null, frameSerial = 0, lastProcessed = -1;
let stream = null, videoRequest = null, lastFrameAt = 0, lastMediaTime = -1, loadingToken = 0;
let lastTextureCapture = -Infinity, lastNotice = -Infinity;
let overlayKey = "";
let currentStatusKey = "", failure = "", lastReason = "";
let firstTextureCaptured = false, lastGeometry = null, captureCount = 0, lastColoured = 0, lastInkRatio = 0;
let factIndex = 0, factSince = 0, factHidden = false, factZones = null;
let activeCharacter = null, loadingCharacter = null, retryAt = 0;
let viewport = {width: 1, height: 1}, screen = {scale: 1, x: 0, y: 0};
let readingPhoto=false, pendingSheet=null, floating=false, muted=false;
let lastLocked=-Infinity;
const cameraSound=$("cameraSound"), snap=$("snapBtn");
const initialList = listCharacters();
const adjust=setupAdjust(key=>translate(key),initialList,
  ({character,sampler,photo})=>gallery.openCapture(character,sampler,photo));
const gallery=setupGallery(key=>translate(key),initialList,adjust);
const historyLabels=setupHistory(key=>translate(key));
const labelSound=state=>{
  const active=state==="playing"||state==="loading";
  cameraSound.setAttribute("aria-pressed",String(active));
  cameraSound.title=translate(active?"stopSound":"sound");
  cameraSound.setAttribute("aria-label",cameraSound.title);
  if(state==="error")showToast(translate("audioError"));
};
animator.voiceBox.onState=labelSound;
const debugEnabled = new URLSearchParams(window.location.search).get("debug") === "1";
const debugImage = debugEnabled ? document.body.appendChild(Object.assign(document.createElement("img"), {
  className: "debug-texture",
  alt: "Textura capturada desde la hoja",
})) : null;

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastElement.classList.remove("show"), 1300);
}

function setStatus(kind, message, key = `${kind}:${message}`) {
  if (key === currentStatusKey) return;
  currentStatusKey = key;
  status.className = `status ${kind}`;
  statusText.textContent = message;
}

function applyLanguage() {
  document.documentElement.lang = language;
  translate = createTranslator(language);
  animator.setLanguage(language);
  $("appTitle").textContent = translate("appTitle");
  $("appSub").textContent = translate("appSub");
  $("animationLabel").textContent = translate("animationLabel");
  $("animationHelp").textContent = translate("animationHelp");
  $("templateBtn").textContent = translate("template");
  $("helpBtn").textContent = translate("help");
  $("gateEyebrow").textContent = translate("gateEyebrow");
  $("gateTitle").textContent = translate("gateTitle");
  $("gateCopy").textContent = translate("cover");
  historyLabels();
  snap.textContent=menuSnap.textContent=translate("snapshot");
  $("muteBtn").textContent=translate(muted?"unmute":"mute");
  labelSound(cameraSound.getAttribute?.("aria-pressed")==="true"?"playing":"idle");
  $("gateTemplate").textContent = translate("download");
  $("gateVersion").textContent = `v${APP_VERSION}`;
  $("modalCredit").textContent = citationText();
  $("gateCredit").textContent = citationText();
  $("gateContact").textContent = contactText();
  $("modalContact").textContent = contactText();
  $("modalEyebrow").textContent = translate("modalEyebrow");
  $("modalTitle").textContent = translate("modalTitle");
  $("modalNote").textContent = translate("helpPhoto");
  $("gateModels").textContent = translate("models");
  $("photoBtn").textContent = translate(readingPhoto?"photoReading":"photo");
  $("chooseDoc").textContent=translate("chooseDoc");
  $("retryFile").textContent=translate("retryFile");
  $("chooseCam").textContent=translate("chooseCam");
  if(!$("photoFallback").hidden && failure)$("photoIssue").textContent=translate(failure);
  $("keepDrawing").textContent = translate("keep");
  $("newDrawing").textContent = translate("newDrawing");
  $("creditToggle").textContent = translate("credits");
  $("stopBtn").textContent = translate("stop");
  $("anchorBtn").textContent = translate(anchored ? "roam" : "anchor");
  toggle.setAttribute("aria-label", translate("animationLabel"));
  if (!running) startButton.textContent = translate(starting ? "cancel" : "start");
  gateMessage.textContent = failure || starting || readingPhoto ? translate(failure || (readingPhoto ? "photoReading":"starting")) : "";
  if(!$("photoFallback").hidden)gateMessage.textContent="";
  gallery.labels();
  const steps = $("modalSteps");
  steps.innerHTML = "";
  for (const text of [...translate("modalSteps").slice(0,3),translate("helpCamera"),translate("modalSteps")[3]]) {
    const item = document.createElement("li");
    item.textContent = text;
    steps.appendChild(item);
  }
}

async function renderCharacterList() {
  const canvas = $("coverArt");
  try {
    if (!await renderCover(canvas, await initialList)) canvas.hidden = true;
  } catch (error) {
    canvas.hidden = true;
    console.warn(error);
  }
}

function setAnimation(enabled, announce = false) {
  animationEnabled = enabled;
  toggle.classList.toggle("on", enabled);
  toggle.setAttribute("aria-checked", enabled ? "true" : "false");
  switchText.textContent = enabled ? "ON" : "OFF";
  cameraSound.hidden=!enabled || !firstTextureCaptured || muted;
  snap.hidden=!enabled || firstTextureCaptured;
  if (!enabled) {
    lastGeometry=null;
    arCanvas.hidden = true;
    animator.stop();
  } else lastTextureCapture = -Infinity;
  if (announce) showToast(enabled ? translate("onToast") : translate("offToast"));
}

function resizeCanvases() {
  const {width, height} = stage.getBoundingClientRect();
  viewport = {width, height};
  overlayKey = "";
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  overlay.width = Math.max(1, Math.round(width * ratio));
  overlay.height = Math.max(1, Math.round(height * ratio));
  overlayContext.setTransform(ratio,0,0,ratio,0,0);
  const vw=video.videoWidth || 1, vh=video.videoHeight || 1;
  const scale=Math.max(width/vw,height/vh);
  screen={scale,x:(width-vw*scale)/2,y:(height-vh*scale)/2};
}

function videoToStage(x, y) {
  return [screen.x + x*screen.scale, screen.y + y*screen.scale];
}

function strokeQuad(context, points, colour, width) {
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) context.lineTo(points[index][0], points[index][1]);
  context.closePath();
  context.stroke();
}

function drawQrGuide(now) {
  if (!tracker.isQrVisible(now) || now-tracker.lastQrSeen>220) return;
  const corners = tracker.getQrCorners();
  if (!corners) return;
  overlayContext.save();
  strokeQuad(overlayContext, corners.map(([x,y]) => videoToStage(x,y)),
    firstTextureCaptured ? "rgba(0,164,153,.85)" : "rgba(255,184,52,.9)", 2.5);
  if (debugEnabled) {
    const geometry = lastGeometry;
    if (geometry) {
      strokeQuad(overlayContext, geometry.corners.map(([x, y]) => videoToStage(x, y)), "rgba(124,58,237,.95)", 2);
    }
    const markers = tracker.getMarkers();
    if (markers) {
      overlayContext.fillStyle = "rgba(255,92,168,.95)";
      for (const marker of markers) {
        if (!marker) continue;
        const [x, y] = videoToStage(marker[0], marker[1]);
        overlayContext.beginPath();
        overlayContext.arc(x, y, 4, 0, Math.PI * 2);
        overlayContext.fill();
      }
    }
  }
  overlayContext.restore();

}

function updateStatus(now) {
  if (!animationEnabled) return setStatus("off",translate("off"));
  if(firstTextureCaptured && activeCharacter){
    return setStatus("ready",floating?translate("held"):activeCharacter.name);
  }
  if (!tracker.isQrVisible(now)) return setStatus("searching",translate(firstDrawing.pending?"photoReading":"search"));
  if (!activeCharacter && !pendingSheet) return setStatus("searching",translate(retryAt > now ? "unknownCharacter" : "loadingCharacter"));
  if(lastReason==="low-light")return setStatus("searching",translate("lowLight"));
  if(lastReason==="sheet-mismatch")return setStatus("searching",translate("sheetMismatch"));
  if ((!lastGeometry || lastGeometry.mode === "held") && !tracker.getDiagnostics().verified) {
    const {markerCount}=tracker.getDiagnostics();
    const label=pendingSheet?.character.name;
    return setStatus("searching",(label?label+" · ":"")+translate("markers")+" ("+markerCount+"/4)");
  }
  setStatus("searching",translate(lastReason==="unstable-capture"?"steady":"reading"));
}

// La identidad, la pintura y el animador se sustituyen juntos, únicamente
// después de obtener una toma válida de la siguiente especie.
function captureTexture(now) {
  const candidate=pendingSheet?.character.id===tracker.characterId ? pendingSheet : null;
  const character=candidate?.character || activeCharacter;
  if(!character || tracker.characterId!==character.id)return;
  let geometry=tracker.getCaptureGeometry(now,character.frame);
  if(!geometry)return;
  const sampler=candidate?.sampler || textureSampler;
  // Afinar la captura contra la tinta real sin tocar la pose del rastreador.
  const corners=refineDrawing(video,character.id,geometry.corners);
  if(corners!==geometry.corners){
    const transform=homographyLS(UNIT_SQUARE,corners);
    if(transform) geometry={...geometry,corners,transform};
  }
  const result=sampler.capture(video,geometry);
  lastReason=result.reason||"";
  if(!result.ok) {
    lastTextureCapture=now-CAPTURE.textureRefreshMs+(lastReason==="unstable-capture"?145:235);
    return;
  }
  acceptCapture(character,sampler,result,now,geometry,!!candidate);
}

function acceptCapture(character,sampler,result,now,geometry,replace) {
  if(replace){
    forgetDrawing();
    activeCharacter=character;
    textureSampler=sampler;
    pendingSheet=null;
    animator.setCharacter(character);
    plane=planeFor(character.frame.texture);
    arCanvas.width=plane.width;
    arCanvas.height=plane.height;
  }
  lastTextureCapture=now;
  captureCount++;
  lastInkRatio=result.inkRatio;
  lastColoured=result.colouredPixels;
  if (debugEnabled) {
    const textureDataUrl=textureSampler.getDebugDataUrl();
    window.__COLOREA_DEBUG__={version:APP_VERSION,characterId:activeCharacter.id,textureReady:true,
      geometryMode:result.mode,markerCount:result.markerCount,qrSanityErrorPage:result.error,
      motionPage:geometry.motion,colouredPixels:lastColoured,darkPixels:result.darkPixels,
      visiblePixels:result.visiblePixels,paperColour:result.paperColour,captureCount,textureDataUrl};
    debugImage.src=textureDataUrl;
    debugImage.hidden=false;
  }
  if (!firstTextureCaptured) {
    firstTextureCaptured=true;
    factSince=now;
    $("keepDrawing").hidden=false;
    cameraSound.hidden=muted;
    snap.hidden=true;
    animator.greet(now);
    lastNotice=now;
  } else if (result.changed && now-lastNotice>6500) {
    showToast(translate("updated"));
    lastNotice=now;
  }
}

async function matchWithoutCode(now){
  if(firstTextureCaptured || loadingCharacter || !firstDrawing.stable(video,now))return;
  const attempt=searchToken;
  const current=tracker.isQrVisible(now)?tracker.characterId:null;
  try {
    const result=await firstDrawing.find(video,current);
    if(!result || attempt!==searchToken || firstTextureCaptured || !running ||
      document.hidden || !animationEnabled || (tracker.isQrVisible(performance.now()) && tracker.characterId!==result.character.id))return;
    const {sampler,character,markerCount}=result;
    acceptCapture(character,sampler,{...sampler.quality,mode:"outline",markerCount},performance.now(),{},true);
  } catch {
    // Una lectura sin marcas insuficiente no interrumpe la búsqueda ni la cámara.
  }
}

function drawDebugHud(now) {
  if (!debugEnabled) return;
  const d = tracker.getDiagnostics();
  const lines = [
    `v${APP_VERSION}  qr:${tracker.isQrVisible(now) ? "sí" : "no"}  marcas:${d.markerCount}/4  pj:${activeCharacter?.id ?? "-"}`,
    `capturas:${captureCount}  color:${lastColoured}  tinta:${(lastInkRatio*100).toFixed(0)}%`,
    `errQR:${d.qrErrorPage ?? "-"} px pág   movim:${d.motionPage ?? "-"} px pág`,
    `geometría:${lastGeometry ? "sí" : "no"}  textura:${textureSampler.ready ? "sí" : "no"}`,
    d.missing.length ? `faltan: ${d.missing.join(", ")}` : "",
  ].filter(Boolean);
  overlayContext.save();
  overlayContext.font = "600 12px ui-monospace, monospace";
  overlayContext.textBaseline = "top";
  const width = Math.max(...lines.map((line) => overlayContext.measureText(line).width)) + 16;
  overlayContext.fillStyle = "rgba(23,17,31,.82)";
  overlayContext.fillRect(8, 96, width, lines.length * 16 + 12);
  overlayContext.fillStyle = "#c8f7e0";
  lines.forEach((line, index) => overlayContext.fillText(line, 16, 102 + index * 16));
  overlayContext.restore();
}

// Si se pierde la referencia física, conservar la pintura y el reloj de
// animación. El centro de la pantalla reemplaza temporalmente al papel.
function screenPose(){
  const {width,height}=viewport;
  const {pose}=plane;
  const k=Math.min(.77*width/pose.width,.52*height/pose.height);
  return [k,0,0,0, 0,k,0,0, 0,0,1,0,
    width/2-k*pose.center[0],height*.52-k*pose.center[1],0,1];
}

function render(now) {
  if(animationEnabled && firstTextureCaptured && activeCharacter){
    let projection=null;
    if(lastGeometry){
      const points=lastGeometry.corners.map(p=>videoToStage(...p));
      const cx=points.reduce((sum,p)=>sum+p[0],0)/4;
      const cy=points.reduce((sum,p)=>sum+p[1],0)/4;
      const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
      const reachX=(Math.max(...xs)-Math.min(...xs))*.34;
      const reachY=(Math.max(...ys)-Math.min(...ys))*.35;
      const inView=cx>reachX && cx<viewport.width-reachX && cy>reachY+viewport.height*.08 && cy<viewport.height-reachY;
      if(inView && lastGeometry.mode!=="held")lastLocked=now;
      if(inView && now-lastLocked<450)projection=projectPlane(plane,lastGeometry.transform,screen);
    }
    const detached=!projection;
    if(floating!==detached){
      floating=detached;
      arCanvas.classList.toggle("floating",floating);
    }
    arCanvas.style.transform="matrix3d("+(projection||screenPose()).join(",")+")";
    arCanvas.hidden=false;
    arContext.clearRect(0,0,plane.width,plane.height);
    if(!floating){
      arContext.save();
      arContext.translate(plane.left,plane.top);
      drawPaperPatch(arContext,activeCharacter,textureSampler.paperColour);
      arContext.restore();
    }
    plane.pose.anchored=anchored;
    plane.pose.silent=muted;
    animator.render(arContext,textureSampler.getParts(),plane.pose,plane,now);
  } else {
    arCanvas.hidden=true;
    if(animator.ambient.nodes)animator.stop();
  }
  // La ficha es independiente del movimiento de las piezas. Redibujar la capa sólo
  // al cambiar la guía, el estado de la tarjeta o durante el fundido de entrada.
  const key = [animationEnabled, tracker.lastDetection, tracker.isQrVisible(now), now-tracker.lastQrSeen<=220,
    activeCharacter?.id, firstTextureCaptured, factIndex, factSince, factHidden, language].join("|");
  if (!debugEnabled && now-factSince > 430 && key===overlayKey) return;
  overlayKey = key;
  overlayContext.clearRect(0,0,viewport.width,viewport.height);
  if (animationEnabled) drawQrGuide(now);
  // La ficha permanece estable aunque la hoja salga del encuadre.
  factZones=activeCharacter && animationEnabled && firstTextureCaptured ?
    drawFactCard(overlayContext, activeCharacter, {index:factIndex,since:now-factSince,hidden:factHidden},viewport) : null;
  drawDebugHud(now);
}

function forgetDrawing() {
  overlayKey="";
  animator.stop();
  lastGeometry = factZones = null;
  $("keepDrawing").hidden=cameraSound.hidden=true;
  snap.hidden=!animationEnabled;
  lastLocked=-Infinity;
  floating=false;
  arCanvas.classList.remove("floating");
  factHidden=true;
  factIndex=0;
  arCanvas.hidden = true;
  lastTextureCapture = -Infinity;
  firstTextureCaptured = false;
  lastReason = "";
  captureCount = lastColoured = lastInkRatio = 0;
  if (debugImage) {
    debugImage.hidden = true;
    debugImage.removeAttribute("src");
    delete window.__COLOREA_DEBUG__;
  }
}

function clearCharacter() {
  resetSearch();
  loadingToken++;
  activeCharacter=loadingCharacter=null;
  pendingSheet=null;
  forgetDrawing();
}

async function syncCharacter(now) {
  const id=tracker.characterId;
  if (!id || !tracker.isQrVisible(now)) return;
  tracker.sheetChanged=false;
  // Un movimiento, una pausa o el regreso del mismo QR no borran el dibujo.
  if(id===activeCharacter?.id || id===pendingSheet?.character.id){
    if(loadingCharacter){loadingToken++;loadingCharacter=null;}
    if(id===activeCharacter?.id) pendingSheet=null;
    return;
  }
  if(id===loadingCharacter || (id===syncCharacter.failed && now<retryAt))return;
  const token=++loadingToken;
  loadingCharacter=id;
  pendingSheet=null;
  retryAt=0;
  try {
    const character=await loadCharacter(id);
    if (!running || token!==loadingToken || tracker.characterId!==id) return;
    const sampler=new TextureSampler();
    sampler.load(character);
    pendingSheet={character,sampler};
    lastTextureCapture=-Infinity;
    syncCharacter.failed=null;
  } catch (error) {
    if (token!==loadingToken) return;
    console.warn(error);
    syncCharacter.failed=id;
    retryAt=performance.now()+3500;
  } finally {
    if (token===loadingToken) loadingCharacter=null;
  }
}

// El visor sólo analiza fotogramas de video nuevos. La animación sigue su propio reloj.
function frameArrived() {
  if (!running || document.hidden) return;
  frameSerial++;
  try {
    const id=video.requestVideoFrameCallback(()=>{
      if (videoRequest===id) frameArrived();
    });
    videoRequest=id;
  } catch {
    videoRequest=null;
  }
}
function schedule() {
  cancelAnimationFrame(animationFrame);
  if (videoRequest!=null) video.cancelVideoFrameCallback?.(videoRequest);
  videoRequest=null;
  if (!running || document.hidden) return;
  lastFrameAt=performance.now();
  lastProcessed=lastMediaTime=-1;
  if (video.requestVideoFrameCallback) frameArrived();
  animationFrame=requestAnimationFrame(loop);
}

function loop(now) {
  if (!running || document.hidden) return;
  try {
    // Algunos móviles dejan de notificar fotogramas tras una pausa aunque
    // el vídeo siga avanzando. Usar su reloj de respaldo antes de cerrar.
    const advanced=video.currentTime!==lastMediaTime;
    const fallback=advanced && (videoRequest==null || now-lastFrameAt>230);
    if (video.readyState>=2 && (frameSerial!==lastProcessed || fallback)) {
      lastProcessed=frameSerial;
      lastMediaTime=video.currentTime;
      lastFrameAt=now;
      if (animationEnabled) {
        tracker.update(now);
        syncCharacter(now);
        if (now-lastTextureCapture>=CAPTURE.textureRefreshMs) captureTexture(now);
        if (!firstTextureCaptured) matchWithoutCode(now);
      }
    }
    if(now-lastFrameAt>7000) return cameraEnded();
    lastGeometry=activeCharacter && tracker.characterId===activeCharacter.id ?
      tracker.getCharacterGeometry(now,activeCharacter.frame) : null;
    render(now);
    updateStatus(now);
    animationFrame=requestAnimationFrame(loop);
  } catch(error) {
    console.error(error);
    if(firstTextureCaptured && textureSampler.ready)keepCapture();
    else stopCamera("genericError");
  }
}

function releaseTracks(source) {
  for(const track of source?.getTracks() ?? []) track.stop();
}
function cameraEnded(){
  if(running && firstTextureCaptured && textureSampler.ready) return keepCapture();
  stopCamera("ended");
}
function rememberDrawing() {
  if(!firstTextureCaptured || !activeCharacter || !textureSampler.ready)return;
  // Liberar el recorte de trabajo. El visor sólo necesita la pintura y sus piezas.
  textureSampler.frameCanvas.width=textureSampler.frameCanvas.height=1;
  gallery.remember(activeCharacter,textureSampler);
}
function stopCamera(reason="") {
  ++session;
  running=starting=false;
  clearTimeout(startupTimeout);
  schedule();
  releaseTracks(stream);
  stream=null;
  rememberDrawing();
  textureSampler = new TextureSampler();
  arCanvas.width = arCanvas.height = 1;
  video.pause();
  video.srcObject=null;
  tracker.reset();
  clearCharacter();
  animator.audioContext?.suspend().catch(()=>{});
  cerrarMenu();
  closeHelp();
  $("topbar").hidden=status.hidden=true;
  gate.hidden=false;
  failure=reason;
  gateMessage.textContent=reason ? translate(reason) : "";
  startButton.textContent=translate("start");
  $("resumeArt").disabled=$("photoBtn").disabled=$("gateModels").disabled=false;
  toastElement.classList.remove("show");
  overlayContext.clearRect(0,0,viewport.width,viewport.height);
}

async function startCamera() {
  if (starting) return stopCamera();
  if (running || readingPhoto || BUILD!==APP_VERSION) return;
  hidePhotoHelp();
  const epoch=++session;
  starting=true;
  failure="";
  gateMessage.textContent=translate("starting");
  startButton.textContent=translate("cancel");
  $("resumeArt").disabled=$("photoBtn").disabled=$("gateModels").disabled=true;
  startupTimeout=setTimeout(()=>{if(epoch===session) stopCamera("timeout");},30000);
  try {
    if (!window.isSecureContext) throw new Error("insecure");
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("noCamera");
    animator.unlockAudio();
    const acquired=await navigator.mediaDevices.getUserMedia({
      audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}
    });
    if (epoch!==session) return releaseTracks(acquired);
    stream=acquired;
    const track=stream.getVideoTracks()[0];
    if (!track || track.readyState==="ended") throw new Error("noCamera");
    track.addEventListener("ended",()=>{ if(epoch===session) cameraEnded(); },{once:true});
    video.srcObject=stream;
    await video.play();
    if (epoch!==session) return;
    if (document.hidden) return stopCamera("ended");
    clearTimeout(startupTimeout);
    starting=false; running=true;
    gateMessage.textContent="";
    gate.hidden=true;
    $("topbar").hidden=status.hidden=false;
    tracker.reset(); resetSearch(); resizeCanvases(); setAnimation(true); schedule();
  } catch (error) {
    if(epoch!==session) return;
    const reason={NotAllowedError:"denied",SecurityError:"denied",NotFoundError:"noCamera",
      NotReadableError:"busy",AbortError:"busy"}[error.name];
    stopCamera(reason || (["noCamera","insecure"].includes(error.message) ? error.message : "genericError"));
  }
}

for (const button of document.querySelectorAll("[data-lang]")) {
  button.addEventListener("click", () => {
    language = button.dataset.lang;
    for (const item of document.querySelectorAll("[data-lang]")) item.setAttribute("aria-pressed", item.dataset.lang === language ? "true" : "false");
    applyLanguage();
  });
}

/**
 * Sólo cuenta el toque SOBRE la tarjeta, no sobre cualquier parte de la pantalla: si vale toda
 * la escena, acomodar el agarre pasa el dato sin querer, y eso es peor que un temporizador
 * porque es impredecible. La tarjeta mide 55-63 mm; el mínimo recomendado son 9.
 */
stage.addEventListener("pointerdown", (event) => {
  if (!running || !factZones || !menu.hidden || !animationEnabled) return;
  if (event.target.closest(".controls, .gate, .topbar, .modal, .menu, .status")) return;
  const rect = stage.getBoundingClientRect();
  const px = event.clientX - rect.left;
  const py = event.clientY - rect.top;
  const dentro = (z) => z && px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h;

  if (dentro(factZones.chip)) {
    factHidden = false;
    factSince = performance.now();
    return;
  }
  if (dentro(factZones.hide)) {
    factHidden = true;
    return;
  }
  if (dentro(factZones.card)) {
    factIndex += 1;
    factSince = performance.now();
  }
});

/** El menú: se abre, y se cierra al tocar afuera o al elegir algo. */
const menu = $("menu");
// El disparador de la barra cede su sitio al sonido y al visor al reconocer
// la hoja. El menú permite tomar una foto editable también después del acierto.
const menuSnap=document.createElement("button");
menuSnap.id="menuSnap";
menuSnap.type="button";
menu.prepend(menuSnap);
const menuBtn = $("menuBtn");
const cerrarMenu = () => { menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); };
menuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  menu.hidden = !menu.hidden;
  menuBtn.setAttribute("aria-expanded", String(!menu.hidden));
});
document.addEventListener("click", (e) => {
  if (!menu.hidden && !menu.contains(e.target) && e.target !== menuBtn) cerrarMenu();
});
menu.addEventListener("click", (e) => { if (e.target.tagName === "BUTTON" && e.target.id !== "animToggle") cerrarMenu(); });

$("templateBtn").addEventListener("click", () => window.open(`plantillas.html?v=${APP_VERSION}`, "_blank", "noopener"));
$("gateTemplate").addEventListener("click", () => location.assign(`plantillas.html?v=${APP_VERSION}`));
$("helpBtn").addEventListener("click", () => { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); });
function closeHelp() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden","true");
}
$("closeModal").addEventListener("click",closeHelp);
modal.addEventListener("click",event=>{if(event.target===modal) closeHelp();});
toggle.addEventListener("click",()=>{setAnimation(!animationEnabled,true);tracker.reset(); resetSearch();});
$("stopBtn").onclick=()=>stopCamera();
$("newDrawing").onclick=()=>{
  if (!running) return;
  rememberDrawing();
  clearCharacter();
  tracker.reset();
  textureSampler=new TextureSampler();
  setAnimation(true);
  updateStatus(performance.now());
};
function keepCapture(){
  if (!running || !activeCharacter || !firstTextureCaptured || !textureSampler.ready) return;
  const character=activeCharacter, take=textureSampler;
  stopCamera();
  gallery.openCapture(character,take);
}
$("keepDrawing").onclick=keepCapture;
$("muteBtn").onclick=()=>{
  muted=!muted;
  animator.voiceBox.muted=muted;
  cameraSound.hidden=muted || !animationEnabled || !firstTextureCaptured;
  $("muteBtn").textContent=translate(muted?"unmute":"mute");
  $("muteBtn").setAttribute("aria-pressed",String(muted));
  if(muted){animator.voiceBox.stop();animator.ambient.stop();}
  else animator.unlockAudio();
};
cameraSound.onclick=async()=>{
  if(cameraSound.getAttribute("aria-pressed")==="true")return animator.voiceBox.stop();
  const key=session, animal=activeCharacter;
  animator.playMove(null);
  animator.react?.(performance.now());
  await animator.unlockAudio();
  if(key===session && animal===activeCharacter && !muted && !animator.voiceBox.play())labelSound("error");
};
// Mantener la selección de Android hasta disponer de una copia local completa.
// El proveedor puede otorgar un solo acceso a un documento temporal.
const readErrors = {
  pixelBlock:"F06", fileAccess:"F01", photoInvalid:"F02", fileFormat:"F03", fileMemory:"F04",
  timeoutPhoto:"F05", photoLighting:"L01", photoMarkers:"L02", photoMissingQR:"L03",
  photoAnalysis:"L04", modelUnavailable:"M01", photoDisplay:"V01", photoEditor:"V02"
};
function hidePhotoHelp(){
  gateMessage.hidden=false;
  $("photoFallback").hidden=true;
  retrySelection=null;
  $("photoIssue").textContent=$("photoCode").textContent="";
}
function failedRead(key){
  failure=key;
  gateMessage.textContent=translate(key);
  $("photoIssue").textContent=gateMessage.textContent;
  $("photoCode").textContent="PaleoColor CL · v"+APP_VERSION+" · "+readErrors[key];
  $("photoFallback").hidden=false;
  // Mostrar la explicación una sola vez, al lado de las opciones de recuperación.
  gateMessage.hidden=true;
  $("photoFallback").scrollIntoView?.({block:"nearest"});
}
// La acción Archivos es un input nativo, utilizable incluso si el navegador
// integrado no deja que un botón invoque su selector mediante JavaScript.
let retrySelection=null;
function openPicker() {
  if(readingPhoto || starting || running)return;
  const input=$("photoInput");
  try {
    if(typeof input.showPicker==="function") { input.showPicker(); return; }
  } catch { /* En iframes puede no estar disponible. */ }
  try {input.click();} catch {failedRead("fileAccess");}
}
$("photoBtn").onclick=openPicker;
$("retryFile").onclick=()=>{
  if(retrySelection)readPhoto(retrySelection);
  else openPicker();
};
for(const fieldId of ["photoInput","documentInput","nativeInput"]){
  const field=$(fieldId);
  let active=false;
  const selected=async()=>{
    if(active || readingPhoto)return;
    const file=field.files?.[0];
    if(!file)return;
    active=true;
    try {await readPhoto(file);}
    finally {
      // El permiso del selector Android sigue vivo hasta que termina la lectura.
      field.value="";
      active=false;
    }
  };
  // Algunas galerías emiten sólo input. No procesar dos veces si además llega change.
  field.addEventListener("input",selected);
  field.addEventListener("change",selected);
}
$("gate").addEventListener("dragover",event=>{event.preventDefault();});
$("gate").addEventListener("drop",event=>{
  event.preventDefault();
  const file=event.dataTransfer?.files?.[0];
  if(file && !gate.hidden && !$("gallery").open && !$("adjust").open && !$("history").open) readPhoto(file);
});
document.addEventListener("paste",event=>{
  if(running || starting || readingPhoto || gate.hidden || $("gallery").open || $("adjust").open || $("history").open)return;
  const file=event.clipboardData?.files?.[0];
  if(!file?.type?.startsWith("image/"))return;
  event.preventDefault();
  readPhoto(file);
});
snap.onclick=menuSnap.onclick=()=>{
  if(!running)return;
  if(video.readyState<2 || !video.videoWidth || !video.videoHeight)return showToast(translate("starting"));
  let shot=null;
  // Congelar sólo cuando la persona lo solicita. Si el teléfono no puede
  // crear el lienzo grande, reintentar a menor tamaño sin perder la sesión.
  for(const limit of [1920,1050]){
    try {
      shot=document.createElement("canvas");
      const scale=Math.min(1,limit/Math.max(video.videoWidth,video.videoHeight));
      shot.videoWidth=shot.width=Math.round(video.videoWidth*scale);
      shot.videoHeight=shot.height=Math.round(video.videoHeight*scale);
      const ctx=shot.getContext("2d",{willReadFrequently:true});
      ctx.drawImage(video,0,0,shot.width,shot.height);
      if(ctx.isContextLost?.())throw new Error("lost");
      break;
    } catch {
      if(shot)shot.width=shot.height=1;
      shot=null;
    }
  }
  if(!shot)return showToast(translate("fileMemory"));
  stopCamera();
  readPhoto(shot,true);
};
async function readPhoto(file, snapshot=false){
  if (!file || readingPhoto || starting || running || BUILD!==APP_VERSION) return;
  readingPhoto=true;
  retrySelection=null;
  failure="";
  hidePhotoHelp();
  startButton.disabled=$("resumeArt").disabled=$("gateModels").disabled=$("photoBtn").disabled=true;
  $("photoBtn").textContent=translate("openingPhoto");
  $("photoBtn").setAttribute("aria-busy","true");
  gateMessage.textContent="";
  let phase=snapshot?"photoAnalysis":"fileAccess";
  const onOpen=()=>{
    phase="photoAnalysis";
    $("photoBtn").textContent=translate("photoReading");
  };
  try {
    if(snapshot)onOpen();
    const {character,sampler,photo}=await (snapshot ? scanFrame(file,{keepPhoto:true}) : scanPhoto(file,{keepPhoto:true,onOpen}));
    phase="photoDisplay";
    gateMessage.textContent="";
    gallery.openCapture(character,sampler,photo);
  } catch (error) {
    if(error?.photo && phase==="photoAnalysis" && error.message!=="modelUnavailable"){
      try {await adjust(error.photo,error.message);}
      catch {failedRead("photoEditor");}
      return;
    }
    if(!snapshot && !["fileAccess","photoInvalid","fileFormat"].includes(error?.message))retrySelection=file;
    failedRead(Object.prototype.hasOwnProperty.call(readErrors,error?.message)?error.message:phase);
  } finally {
    readingPhoto=false;
    $("photoBtn").textContent=translate("photo");
    $("photoBtn").removeAttribute("aria-busy");
    startButton.disabled=$("resumeArt").disabled=$("gateModels").disabled=$("photoBtn").disabled=false;
  }
}
$("anchorBtn").onclick=()=>{
  anchored=!anchored;
  $("anchorBtn").setAttribute("aria-pressed",String(anchored));
  $("anchorBtn").textContent=translate(anchored ? "roam":"anchor");
  if (firstTextureCaptured) animator.startedAt=performance.now();
};
startButton.addEventListener("click",startCamera);
document.addEventListener("keydown",e=>{if(e.key==="Escape"){cerrarMenu();closeHelp();}});
window.addEventListener("resize",resizeCanvases);
video.addEventListener("resize",resizeCanvases);
window.addEventListener("pagehide",()=>{if(starting || running) stopCamera();});
document.addEventListener("visibilitychange",()=>{
  if(!running) return;
  resetSearch();tracker.reset();
  arCanvas.hidden=true;
  animator.stop();
  if (document.hidden) {
    video.pause();
    animator.audioContext?.suspend().catch(()=>{});
  } else {
    const epoch=session;
    if (stream?.getVideoTracks()[0]?.readyState!=="live") return cameraEnded();
    video.play().catch(()=>{if(epoch===session) cameraEnded();});
    animator.audioContext?.resume().catch(()=>{});
    lastTextureCapture=-Infinity;
  }
  schedule();
});
$("gateLogo").src = BRAND.logo;
$("barLogo").src = BRAND.logo;
renderCharacterList();
setAnimation(true);
applyLanguage();
resizeCanvases();
arCanvas.hidden=true;
if(debugImage) debugImage.hidden=true;
const previewId = new URLSearchParams(location.search).get("model");
if (previewId) gallery.open(previewId);
