import { CAPTURE, TEMPLATE, UNIT_SQUARE } from "./config.js?v=103";
import { loadCharacter } from "./characters.js?v=103";
import { SheetTracker } from "./tracker.js?v=103";
import { homographyLS, isConvexQuad } from "./geometry.js?v=103";
import { detectMarkerQuads } from "./marks.js?v=103";
import { identifyDrawing, frameFromMarkers, refineDrawing } from "./recognition.js?v=103";
import { TextureSampler } from "./texture.js?v=103";

// Algunas galerías entregan una foto con tipo genérico o extensión cambiada.
// Comprobar la cabecera antes de pedir al navegador que decodifique el archivo.
async function decode(file) {
  if (!file?.size) throw new Error("photoInvalid");
  const bytes = file.slice ? new Uint8Array(await file.slice(0,32).arrayBuffer()) : [];
  const head = String.fromCharCode(...bytes);
  const type = head.startsWith("\xff\xd8\xff") ? "image/jpeg"
    : head.startsWith("\x89PNG\r\n\x1a\n") ? "image/png"
    : head.startsWith("RIFF") && head.slice(8,12)==="WEBP" ? "image/webp"
    : head.startsWith("GIF8") ? "image/gif"
    : head.startsWith("BM") ? "image/bmp"
    : head.startsWith("ftyp",4) && /^(avif|avis)/.test(head.slice(8)) ? "image/avif"
    : head.startsWith("ftyp",4) && /^(heic|heix|hevc|mif1|msf1)/.test(head.slice(8)) ? "image/heic"
    : "";
  if (type && file.type!==type) file=file.slice(0,file.size,type);
  if (!type && (!file.type?.startsWith("image/") || file.type.includes("svg"))) throw new Error("photoInvalid");
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Algunos navegadores decodifican más formatos con una imagen HTML.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      const timer=setTimeout(()=>reject(new Error("photoInvalid")),15000);
      image.onload = () => {clearTimeout(timer);resolve(image);};
      image.onerror = () => {clearTimeout(timer);reject(new Error("photoInvalid"));};
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function drawPhoto(file, canvas) {
  const image = await decode(file);
  try {
    const w = image.naturalWidth || image.width;
    const h = image.naturalHeight || image.height;
    if (!w || !h) throw new Error("photoInvalid");
    // Mismo soporte para retratos y paisajes. El tracker consume una fuente
    // de video, así que le indicamos las dimensiones efectivas tras reducir.
    const scale = Math.min(1, 1920 / Math.max(w, h), Math.sqrt(3000000 / (w * h)));
    canvas.videoWidth = canvas.width = Math.max(1, Math.round(w * scale));
    canvas.videoHeight = canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    image.close?.();
  }
}

// Medir el rango real de la fotografía, ignorando píxeles aislados. Un
// fondo casi negro y una hoja tenue aún pueden tener trazos distinguibles.
// Usar la misma corrección en los tres canales para conservar el color.
export function prepareExposure(canvas) {
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height), data=frame.data;
  const hist=new Uint32Array(256);
  const step=4*Math.max(1,Math.floor(data.length/320000));
  let n=0;
  for(let i=0;i<data.length;i+=step){
    hist[(data[i]+2*data[i+1]+data[i+2])>>2]++;n++;
  }
  const percentile=f=>{
    let count=0;
    for(let i=0;i<256;i++)if((count+=hist[i])>=n*f)return i;
    return 255;
  };
  const black=percentile(.004), white=percentile(.963), span=white-black;
  if (white<18 || (white<69 && span<13)) throw new Error("photoLighting");
  if (span<16 || (white>=116 && (black<86 || span>123))) return;
  const shift=black>=86 ? Math.max(0,black-5) : 0;
  const gain=Math.min(5,222/(white-shift));
  for(let i=0;i<data.length;i+=4){
    data[i]=(data[i]-shift)*gain;
    data[i+1]=(data[i+1]-shift)*gain;
    data[i+2]=(data[i+2]-shift)*gain;
  }
  ctx.putImageData(frame,0,0);
}

// En una foto recortada, el margen vacío de la plantilla puede quedar fuera
// de la foto. Darle un borde blanco evita descartar una figura completa.
function paddedSource(canvas, corners) {
  const {width, height} = canvas;
  const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
  const left = Math.max(0, 3-Math.floor(Math.min(...xs)));
  const top = Math.max(0, 3-Math.floor(Math.min(...ys)));
  const right = Math.max(0, Math.ceil(Math.max(...xs))+3-width);
  const bottom = Math.max(0, Math.ceil(Math.max(...ys))+3-height);
  if (!(left || top || right || bottom)) return {source:canvas, corners};
  if (left+right > width*0.65 || top+bottom > height*0.65) throw new Error("photoMarkers");
  const source = document.createElement("canvas");
  source.width = width+left+right;
  source.height = height+top+bottom;
  const ctx = source.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, source.width, source.height);
  ctx.drawImage(canvas, left, top);
  return {source, corners:corners.map(([x,y]) => [x+left,y+top])};
}

function extract(canvas, character, corners, mode, markerCount) {
  if (!isConvexQuad(corners) || corners.some(([x,y],i) => {
    const next = corners[(i+1)%4];
    return Math.hypot(x-next[0], y-next[1]) < 14;
  })) throw new Error("photoMarkers");
  const padded = paddedSource(canvas,corners);
  const transform = homographyLS(UNIT_SQUARE,padded.corners);
  if (!transform) throw new Error("photoMarkers");
  const sampler = new TextureSampler();
  sampler.load(character);
  const result = sampler.capture(padded.source, {transform, corners:padded.corners, mode, markerCount});
  sampler.frameCanvas.width = sampler.frameCanvas.height = 1;
  if (padded.source !== canvas) padded.source.width = padded.source.height = 1;
  if (result.ok && sampler.ready) return {character, sampler};
  if (result.reason === "low-light") throw new Error("photoLighting");
  if (result.reason === "sheet-mismatch") throw new Error("photoInvalid");
  throw new Error("photoMarkers");
}

// Coordenadas en píxeles de photo.canvas, ordenadas como la lámina original.
export function suggestCorners(photo, character, mode = "frame") {
  const {canvas, markers} = photo;
  const {width, height} = canvas;
  if (mode === "markers") {
    if (markers) return markers.map(p => p.slice());
    return TEMPLATE.markers.map(([x,y]) => [x*width/TEMPLATE.width, y*height/TEMPLATE.height]);
  }
  if (photo.corners && photo.id === character.id) return photo.corners.map(p => p.slice());
  const marked = frameFromMarkers(markers, character.frame);
  if (marked) return marked;
  const [w,h] = character.frame.texture;
  const scale = Math.min(width/w,height/h)*0.94;
  return UNIT_SQUARE.map(([x,y]) => [width/2+(x-0.5)*w*scale,height/2+(y-0.5)*h*scale]);
}

export async function manualPhoto(photo, id, corners, mode = "frame") {
  if (!photo?.canvas || !isConvexQuad(corners)) throw new Error("photoMarkers");
  const character = await loadCharacter(id);
  const frame = mode === "markers" ? frameFromMarkers(corners,character.frame) : corners;
  return extract(photo.canvas,character,frame,"manual",mode === "markers" ? 4 : null);
}

async function fetchModel(id) {
  try {return await loadCharacter(id);}
  catch {throw new Error("modelUnavailable");}
}

const yieldFrame = () => new Promise(resolve => setTimeout(resolve,0));

/** Lee primero el código. Si falta, compara la tinta con las 50 plantillas.
 *  Los casos dudosos entregan al editor la misma foto y el ajuste estimado. */
export async function scanPhoto(file, {keepPhoto = false} = {}) {
  const canvas = document.createElement("canvas");
  try {
    await drawPhoto(file, canvas);
  } catch {
    throw new Error("photoInvalid");
  }
  return scanFrame(canvas,{keepPhoto});
}

// El botón de cámara usa directamente el fotograma congelado, sin volver
// a codificarlo y sin depender de que el teléfono admita canvas.toBlob.
export async function scanFrame(canvas,{keepPhoto=false}={}) {
  const photo = {canvas, id:null, markers:null, corners:null};
  let keep = false;
  function finish(character, mode, count) {
    const result = extract(canvas,character,photo.corners,mode,count);
    if (keepPhoto) {
      result.photo = photo;
      keep = true;
    }
    return result;
  }
  try {
    prepareExposure(canvas);
    const tracker = new SheetTracker(canvas);
    const interval = Math.max(CAPTURE.detectionIntervalMs, CAPTURE.qrColdIntervalMs, CAPTURE.markerScanIntervalMs);
    let match = null, triedId = undefined, captureFailure = null;
    let knownId = null, triedPose = false;
    async function outline() {
      await yieldFrame();
      const quads = detectMarkerQuads(canvas);
      triedId = knownId;
      match = identifyDrawing(canvas,knownId,quads);
      if (!match?.accepted) return null;
      photo.id = match.id;
      photo.markers = match.markers;
      photo.corners = match.corners;
      const character = await fetchModel(match.id);
      try {return finish(character,"outline",match.markers ? 4 : null);}
      catch(error){captureFailure=error;return null;}
    }
    for (let pass = 0; pass <= CAPTURE.qrColdWidths.length; pass++) {
      if (pass) await yieldFrame();
      const time = pass * interval;
      tracker.update(time);
      if (tracker.characterId && tracker.characterId!==knownId) {
        photo.id=knownId=tracker.characterId;
        triedPose=false;
      }
      if (knownId && !triedPose && tracker.getDiagnostics().verified) {
        const character=await fetchModel(knownId);
        const geometry=tracker.getCaptureGeometry(time, character.frame);
        if (geometry) {
          triedPose=true;
          const corners=refineDrawing(canvas,knownId,geometry.corners);
          photo.corners=corners;
          photo.markers=geometry.markerCount===4 ? tracker.getMarkers() : null;
          photo.refined=corners!==geometry.corners;
          try {return finish(character,geometry.mode,geometry.markerCount);}
          catch(error) {
            // Una identidad correcta puede venir acompañada de una proyección
            // mala. En ese caso buscar el contorno antes de abrir el editor.
            captureFailure=error;
            if (photo.refined) {
              photo.corners=geometry.corners;
              photo.refined=false;
              try {return finish(character,geometry.mode,geometry.markerCount);}
              catch { /* continuar con la comparación de trazos */ }
            }
          }
        }
      }
      if ((pass>=1 || captureFailure) && triedId!==knownId) {
        const result=await outline();
        if (result) return result;
      }
    }
    if (match && (!photo.id || photo.id === match.id)) {
      photo.id = match.id;
      photo.markers = match.markers;
      photo.corners = match.corners;
    }
    if (captureFailure) throw captureFailure;
    throw new Error(knownId ? "photoMarkers" : "photoMissingQR");
  } catch (error) {
    const known = ["photoMissingQR","photoMarkers","photoLighting","photoInvalid","modelUnavailable"];
    const reason = new Error(known.includes(error?.message) ? error.message : "photoInvalid");
    if (canvas.width >= 40 && canvas.height >= 40 && reason.message !== "photoLighting" && reason.message !== "modelUnavailable") {
      reason.photo = photo;
      keep = true;
    }
    throw reason;
  } finally {
    if (!keep) canvas.width = canvas.height = 1;
  }
}
