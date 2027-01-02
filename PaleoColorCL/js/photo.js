import { CAPTURE, TEMPLATE, UNIT_SQUARE } from "./config.js?v=102";
import { loadCharacter } from "./characters.js?v=102";
import { SheetTracker } from "./tracker.js?v=102";
import { homographyLS, isConvexQuad } from "./geometry.js?v=102";
import { detectMarkerQuads } from "./marks.js?v=102";
import { identifyDrawing, frameFromMarkers } from "./recognition.js?v=102";
import { TextureSampler } from "./texture.js?v=102";

// Decodificar sólo el archivo elegido. El navegador aplica la orientación EXIF.
async function decode(file) {
  if (!file?.size || (file.type && (!file.type.startsWith("image/") || file.type === "image/svg+xml"))) {
    throw new Error("photoInvalid");
  }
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
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("photoInvalid"));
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

// Sólo para orientar el mensaje cuando ni siquiera se distingue el QR.
function tooDark(canvas) {
  const sample = document.createElement("canvas");
  sample.width = sample.height = 32;
  const ctx = sample.getContext("2d");
  ctx.drawImage(canvas, 0, 0, 32, 32);
  const data = ctx.getImageData(0, 0, 32, 32).data;
  let lit = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (Math.max(data[i], data[i + 1], data[i + 2]) >= 64) lit++;
  }
  return lit < 32;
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
    if (tooDark(canvas)) throw new Error("photoLighting");
    const tracker = new SheetTracker(canvas);
    const interval = Math.max(CAPTURE.detectionIntervalMs, CAPTURE.qrColdIntervalMs, CAPTURE.markerScanIntervalMs);
    let match = null;
    for (let pass = 0; pass <= CAPTURE.qrColdWidths.length; pass++) {
      if (pass) await yieldFrame();
      const time = pass * interval;
      tracker.update(time);
      if (tracker.characterId) photo.id = tracker.characterId;
      if (tracker.getDiagnostics().verified) {
        const character = await loadCharacter(photo.id);
        const geometry = tracker.getCaptureGeometry(time, character.frame);
        if (geometry) {
          photo.corners = geometry.corners;
          photo.markers = geometry.markerCount === 4 ? tracker.getMarkers() : null;
          return finish(character,geometry.mode,geometry.markerCount);
        }
      }
      // Una foto sin código no necesita agotar los barridos de QR antes de
      // reconocer el dibujo. Ante dudas sí se prueban todas las resoluciones.
      if (pass === 1) {
        await yieldFrame();
        const quads = detectMarkerQuads(canvas);
        photo.markers = quads[0] || null;
        match = identifyDrawing(canvas,photo.id,quads);
        if (match?.accepted) {
          photo.id = match.id;
          photo.markers = match.markers;
          photo.corners = match.corners;
          const character = await loadCharacter(match.id);
          return finish(character,"outline",match.markers ? 4 : null);
        }
      }
    }
    if (match && (!photo.id || photo.id === match.id)) {
      photo.id = match.id;
      photo.markers = match.markers;
      photo.corners = match.corners;
    }
    throw new Error(tracker.characterId ? "photoMarkers" : "photoMissingQR");
  } catch (error) {
    const known = ["photoMissingQR","photoMarkers","photoLighting","photoInvalid"];
    const reason = new Error(known.includes(error?.message) ? error.message : "photoInvalid");
    if (canvas.width >= 40 && canvas.height >= 40 && reason.message !== "photoLighting") {
      reason.photo = photo;
      keep = true;
    }
    throw reason;
  } finally {
    if (!keep) canvas.width = canvas.height = 1;
  }
}
