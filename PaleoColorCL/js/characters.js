import { APP_VERSION, ASSETS, QR_PREFIX, frameOf, FRAMES } from "./config.js?v=105";
import { MOTION_NAMES } from "./rig.js?v=105";

/**
 * Un personaje vive en un manifiesto JSON. Los campos de imagen aceptan tanto una ruta
 * relativa (personajes que vienen en el paquete) como un data URL (los que exporta el
 * editor), así que un personaje nuevo es UN archivo que se copia a assets/characters/.
 */

const cache = new Map();
const MAX_CACHED = 3;

// La edición portátil incorpora los mismos manifiestos y prescinde del servidor.
async function readJSON(path) {
  if (window.PALEO_ASSETS) {
    if (!Object.prototype.hasOwnProperty.call(window.PALEO_ASSETS, path)) throw new Error("Recurso ausente");
    return JSON.parse(window.PALEO_ASSETS[path]);
  }
  const controller = typeof AbortController==="function" ? new AbortController() : null;
  const timeout = setTimeout(() => controller?.abort(), 12000);
  try {
    const response = await fetch(path + "?v=" + APP_VERSION, { signal: controller?.signal });
    if (!response.ok) throw new Error("No se pudo cargar " + path);
    return await response.json();
  } finally { clearTimeout(timeout); }
}
export async function readManifest(id) {
  if (!/^[a-z0-9-]{1,9}$/.test(id)) throw new Error("Identificador inválido");
  const manifest = await readJSON(ASSETS.characterDir + id + ".json");
  validate(manifest, id);
  return manifest;
}

/** Devuelve el id del personaje, o null si el QR no es de esta aplicación. */
export function idFromPayload(data) {
  if (typeof data !== "string" || !data.startsWith(QR_PREFIX)) return null;
  const id = data.slice(QR_PREFIX.length);
  return /^[a-z0-9-]{1,9}$/.test(id) ? id : null;
}

function loadImage(source, baseDir) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timeout=setTimeout(() => reject(new Error("Se agotó el tiempo de carga de la imagen")),12000);
    image.onload = () => { clearTimeout(timeout); resolve(image); };
    image.onerror = () => { clearTimeout(timeout); reject(new Error("No se pudo cargar una imagen del modelo")); };
    image.src = source.startsWith("data:") ? source : baseDir + source;
  });
}

function validate(manifest, id) {
  if (manifest.id !== id) throw new Error(`El manifiesto dice id "${manifest.id}" pero se pidió "${id}"`);
  if (!Object.prototype.hasOwnProperty.call(FRAMES, manifest.frame ?? "vertical")) throw new Error("Marco desconocido");
  if (typeof manifest.silhouette !== "string" || !manifest.silhouette) throw new Error("Al manifiesto le falta la silueta");
  if (typeof manifest.lineart !== "string" || !manifest.lineart) throw new Error("Al manifiesto le falta el dibujo");
  if (!Array.isArray(manifest.parts) || !manifest.parts.length) {
    throw new Error("El manifiesto no declara partes");
  }
  const seen = new Set();
  for (const part of manifest.parts) {
    if (!part.id || seen.has(part.id)) throw new Error(`Parte sin id o repetida: "${part.id}"`);
    seen.add(part.id);
    if (typeof part.mask !== "string" || !part.mask) throw new Error(`La parte "${part.id}" no trae máscara`);
    const pivot = part.pivot;
    if (!Array.isArray(pivot) || pivot.length !== 2 || !pivot.every(Number.isFinite)) {
      throw new Error(`Pivote inválido en "${part.id}"`);
    }
    if (part.motion && !MOTION_NAMES.includes(part.motion)) {
      throw new Error(`Movimiento desconocido en "${part.id}": "${part.motion}"`);
    }
  }
}

/** Caja del dibujo dentro de la textura. El dibujo no llena el marco: ese margen es
 *  exactamente el espacio del que dispone para caminar sin salirse. */
function contentBox(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const px = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let x0 = canvas.width, y0 = canvas.height, x1 = -1, y1 = -1;
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (px[(y * canvas.width + x) * 4 + 3] <= 15) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? { x0: 0, y0: 0, x1: canvas.width, y1: canvas.height } : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

/** Corrige la quinta pata de la lámina antigua sin cambiar su QR ni su marco. */
function correctSheet(manifest, silhouette, lineart, masks) {
  if (manifest.id !== "orretheri" || !masks["pata-3"] || !masks["pata-5"]) return { silhouette, lineart };
  const [w,h] = frameOf(manifest.frame).texture;
  const project = (source, drawLine) => {
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(source, 0, 0, w, h);
    ctx.globalCompositeOperation = "destination-out";
    for (let x=-1;x<=1;x++) for (let y=-1;y<=1;y++) ctx.drawImage(masks["pata-3"], x, y, w, h);
    ctx.globalCompositeOperation = "source-over";
    if (!drawLine) return canvas;
    ctx.strokeStyle = "#171a1d";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(251,233);
    ctx.quadraticCurveTo(274, 237, 300, 238);
    ctx.stroke();
    return canvas;
  };
  return { silhouette: project(silhouette, false), lineart: project(lineart, true) };
}

export async function loadTemplate(id) {
  const manifest = await readManifest(id);
  if (id==="orretheri") return loadCharacter(id);
  return { id, name: manifest.name, frameId: manifest.frame, number: manifest.number,
    lineart: await loadImage(manifest.lineart, ASSETS.characterDir) };
}

async function decodeCharacter(id) {
  const manifest = await readManifest(id);
  // Orden de dibujo: el z de cada parte, de atrás hacia adelante.
  const declared = manifest.parts.slice().sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  const [rawSilhouette, rawArt, ...layers] = await Promise.all([
    loadImage(manifest.silhouette, ASSETS.characterDir),
    loadImage(manifest.lineart, ASSETS.characterDir),
    ...declared.map((part) => loadImage(part.mask, ASSETS.characterDir)),
  ]);
  const masks = Object.fromEntries(declared.map((part, i) => [part.id, layers[i]]));
  const {silhouette, lineart} = correctSheet(manifest, rawSilhouette, rawArt, masks);
  const content = contentBox(silhouette);
  const character = {
    id,
    name: manifest.name || id,
    voice: manifest.voice ?? null,
    facts: manifest.facts ?? null,
    number: manifest.number ?? null,
    habitat: manifest.habitat ?? null,
    // Pivote y ángulo para alzarse sobre las patas traseras. Sólo lo traen los que pueden.
    rear: manifest.rear && Array.isArray(manifest.rear.pivot)
      ? { pivot: manifest.rear.pivot.slice(), angle: manifest.rear.angle ?? 0 }
      : null,
    frame: frameOf(manifest.frame),
    frameId: manifest.frame ?? "vertical",
    animation: manifest.animation ?? "parada",
    baseDir: ASSETS.characterDir,
    groundY: Number.isFinite(manifest.groundY) ? manifest.groundY : content.y1,
    content,
    silhouette,
    lineart,
    // parts: la lista que consume el animador. masks: las imágenes, por id.
    parts: declared.filter(p => !(id === "orretheri" && p.id === "pata-3" && masks["pata-5"])).map((part) => ({
      id: part.id,
      pivot: part.pivot.slice(),
      motion: part.motion ?? "fija",
      amount: Number.isFinite(part.amount) ? part.amount : 0.1,
      phase: Number.isFinite(part.phase) ? part.phase : 0,
      anchor: Boolean(part.anchor),
    })),
    masks,
  };
  return character;
}

/** Caché LRU acotada. Dos solicitudes del mismo modelo comparten la decodificación. */
export function loadCharacter(id) {
  let pending = cache.get(id);
  if (!pending) {
    pending = decodeCharacter(id).catch(error => {
      if (cache.get(id) === pending) cache.delete(id);
      throw error;
    });
  }
  cache.delete(id);
  cache.set(id, pending);
  while (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
  return pending;
}

export async function listCharacters() {
  try {
    const list = await readJSON(ASSETS.characterIndex);
    return Array.isArray(list) ? list.filter(entry => entry?.id && /^[a-z0-9-]{1,9}$/.test(entry.id)) : [];
  } catch (error) {
    return [];
  }
}
