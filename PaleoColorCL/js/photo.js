import { CAPTURE } from "./config.js?v=101";
import { loadCharacter } from "./characters.js?v=101";
import { SheetTracker } from "./tracker.js?v=101";
import { TextureSampler } from "./texture.js?v=101";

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

/** Obtiene las partes animables directamente de la pintura de la fotografía. */
export async function scanPhoto(file) {
  const canvas = document.createElement("canvas");
  try {
    await drawPhoto(file, canvas);
    const tracker = new SheetTracker(canvas);
    // Una fotografía es inmutable. Cada paso prueba otra resolución del
    // detector y el último prueba el centro. Se cede el hilo entre intentos.
    const interval = Math.max(CAPTURE.detectionIntervalMs, CAPTURE.qrColdIntervalMs, CAPTURE.markerScanIntervalMs);
    for (let pass = 0; pass <= CAPTURE.qrColdWidths.length; pass++) {
      if (pass) await new Promise((resolve) => setTimeout(resolve, 0));
      const time = pass * interval;
      tracker.update(time);
      if (!tracker.getDiagnostics().verified) continue;
      const character = await loadCharacter(tracker.characterId);
      const geometry = tracker.getCaptureGeometry(time, character.frame);
      if (!geometry || geometry.markerCount !== 4) continue;
      const sampler = new TextureSampler();
      sampler.load(character);
      const result = sampler.capture(canvas, geometry);
      // El visor necesita las piezas recortadas. Liberamos la copia del papel.
      sampler.frameCanvas.width = sampler.frameCanvas.height = 1;
      if (result.ok && sampler.ready) return { character, sampler };
      if (result.reason === "low-light") throw new Error("photoLighting");
      if (result.reason === "sheet-mismatch") throw new Error("photoInvalid");
      throw new Error("photoMarkers");
    }
    if (tooDark(canvas)) throw new Error("photoLighting");
    throw new Error(tracker.characterId ? "photoMarkers" : "photoMissingQR");
  } catch (error) {
    if (["photoMissingQR", "photoMarkers", "photoLighting", "photoInvalid"].includes(error?.message)) throw error;
    throw new Error("photoInvalid");
  } finally {
    canvas.width = canvas.height = 1;
  }
}
