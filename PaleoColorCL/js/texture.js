import { CAPTURE } from "./config.js?v=106";
import { isConvexQuad } from "./geometry.js?v=106";

function createCanvas(width, height, readFrequently = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: readFrequently });
  return { canvas, context };
}

function readLayer(context, image, width, height) {
  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

/**
 * Las máscaras originales encajan sin solaparse. Al girar se separan por la articulación.
 * Extender sólo por vecinos DENTRO de la silueta impide saltar un espacio entre dos patas.
 * La última franja queda semitransparente. Se calcula una vez al cargar cada modelo.
 */
function jointPixels(mask, silhouette, visible, width, height) {
  const queue = new Int32Array(visible.length);
  let count = 0;
  for (let n = 0; n < visible.length; n++) {
    const p = visible[n];
    if (mask[p * 4 + 3] >= 15) queue[count++] = p;
  }
  const radius = Math.round(Math.min(width, height) * 0.016);
  function add(p) {
    const a = p * 4 + 3;
    if (silhouette[a] < 15 || mask[a] >= 15) return;
    mask[a] = 255;
    queue[count++] = p;
  }
  let first = 0;
  for (let step = 0; step < radius; step++) {
    const end = count;
    for (let i = first; i < end; i++) {
      const p = queue[i];
      const x = p % width;
      if (x > 0) add(p - 1);
      if (x + 1 < width) add(p + 1);
      if (p >= width) add(p - width);
      if (p < width * (height - 1)) add(p + width);
    }
    first = end;
  }
  // Actualizar sólo el rectángulo de esta pieza en la textura completa.
  // Así una pata pequeña no obliga a copiar también todo el fondo transparente.
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let n = 0; n < count; n++) {
    const x = queue[n] % width, y = (queue[n] / width) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (!count) return null; // Una lámina corregida puede retirar una pieza del dibujo.
  const buffer = new ImageData(x1 - x0 + 1, y1 - y0 + 1);
  const offsets = new Int32Array(count);
  for (let n = 0; n < count; n++) {
    const x = queue[n] % width, y = (queue[n] / width) | 0;
    offsets[n] = (y - y0) * buffer.width + x - x0;
  }
  return { indices: queue.slice(0, count), opaque: first, x0, y0, buffer, offsets };
}

// Muestreo bilineal en el recorte de cámara. Sólo se visitan los píxeles del
// dibujo y una cuadrícula rala del fondo. Ninguna asignación por muestra.
function rectify(frame, rect, matrix, points, width, height, target, steps) {
  const stride = rect.width * 4;
  const scale = 1 / (steps * steps);
  for (let n = 0; n < points.length; n++) {
    const p = points[n];
    const x = p % width;
    const y = (p - x) / width;
    let r = 0, g = 0, b = 0;
    for (let sy = 0; sy < steps; sy++) {
      const v = (y + (sy + 0.5) / steps) / height;
      for (let sx = 0; sx < steps; sx++) {
        const u = (x + (sx + 0.5) / steps) / width;
        const inv = 1 / (matrix[6] * u + matrix[7] * v + matrix[8]);
        // El centro del primer píxel está en 0,5 en la cámara, índice 0 en el arreglo.
        const fx = ((matrix[0] * u + matrix[1] * v + matrix[2]) * inv - rect.x) * rect.sx - 0.5;
        const fy = ((matrix[3] * u + matrix[4] * v + matrix[5]) * inv - rect.y) * rect.sy - 0.5;
        if (!(fx >= 0 && fy >= 0 && fx < rect.width - 1 && fy < rect.height - 1)) return false;
        const x0 = fx | 0, y0 = fy | 0;
        const dx = fx - x0, dy = fy - y0;
        const a = (1 - dx) * (1 - dy), c = (1 - dx) * dy;
        const d = dx * dy, h = dx * (1 - dy);
        const i = y0 * stride + x0 * 4, j = i + stride;
        r += frame[i] * a + frame[i + 4] * h + frame[j] * c + frame[j + 4] * d;
        g += frame[i + 1] * a + frame[i + 5] * h + frame[j + 1] * c + frame[j + 5] * d;
        b += frame[i + 2] * a + frame[i + 6] * h + frame[j + 2] * c + frame[j + 6] * d;
      }
    }
    target[p * 4] = r * scale;
    target[p * 4 + 1] = g * scale;
    target[p * 4 + 2] = b * scale;
  }
  return true;
}

function estimatePaper(raw, spots) {
  if (!spots.length) return [255, 255, 255];
  // Percentil 70 por canal, sin ordenar miles de muestras en cada captura.
  const bins = new Int32Array(768);
  for (let n = 0; n < spots.length; n++) {
    const i = spots[n] * 4;
    bins[raw[i]]++;
    bins[256 + raw[i + 1]]++;
    bins[512 + raw[i + 2]]++;
  }
  return [0, 256, 512].map((offset) => {
    let left = Math.floor(spots.length * 0.7);
    for (let value = 0; value < 256; value++) {
      left -= bins[offset + value];
      if (left < 0) return value;
    }
    return 255;
  });
}

// Medir la luz sólo en el papel que rodea el dibujo. Una sombra amplia puede
// cubrir media hoja. El color de un lápiz oscuro nunca sirve como punto blanco.
// Celdas sin papel (dentro del animal) se interpolan desde sus vecinas.
function paperField(raw, spots, width, height, paper) {
  const cols=12, rows=10, n=cols*rows;
  const tiles=Array.from({length:n},()=>[]);
  for(const p of spots){
    const x=Math.floor(p%width*cols/width), y=Math.floor(Math.floor(p/width)*rows/height);
    const i=p*4;
    const value=(raw[i]+raw[i+1]*2+raw[i+2])/4;
    if(value>=18)tiles[x+y*cols].push(value);
  }
  const fixed=new Float32Array(n);
  const levels=[];
  tiles.forEach((tile,i)=>{
    if(tile.length<8)return;
    tile.sort((a,b)=>a-b);
    fixed[i]=tile[Math.floor(tile.length*.68)];
    levels.push(fixed[i]);
  });
  if(levels.length<20)return null;
  levels.sort((a,b)=>a-b);
  const low=levels[Math.floor(levels.length*.16)],high=levels[Math.floor(levels.length*.84)];
  if(high-low<Math.max(14,high*.14))return null;
  const base=(paper[0]+paper[1]*2+paper[2])/4;
  const grid=Float32Array.from(fixed,v=>v||base);
  for(let k=0;k<16;k++)for(let i=0;i<n;i++){
    if(fixed[i])continue;
    grid[i]=(grid[i%cols?i-1:i]+grid[(i+1)%cols?i+1:i]+grid[i>=cols?i-cols:i]+grid[i<n-cols?i+cols:i])*.25;
  }
  return p=>{
    const x=Math.max(0,Math.min(cols-1.001,(p%width+.5)*cols/width-.5));
    const y=Math.max(0,Math.min(rows-1.001,(Math.floor(p/width)+.5)*rows/height-.5));
    const i=(x|0)+(y|0)*cols, u=x-(x|0), v=y-(y|0);
    const local=((1-u)*grid[i]+u*grid[i+1])*(1-v)+((1-u)*grid[i+cols]+u*grid[i+cols+1])*v;
    return Math.max(.45,Math.min(2.8,base/Math.max(30,local)));
  };
}

// Atenuar únicamente fluctuaciones aisladas de baja amplitud del fotograma actual.
// Una rampa, un borde de lápiz o un cambio de tono mayor quedan intactos.
function quietPixel(raw, i, stride) {
  const value = raw[i];
  const a = raw[i - 4], b = raw[i + 4], c = raw[i - stride], d = raw[i + stride];
  const low = Math.min(a, b, c, d), high = Math.max(a, b, c, d);
  if ((value >= low && value <= high) || high - low > 4 ||
      Math.max(high - value, value - low) > 8) return value;
  return (12 * value + a + b + c + d) / 16;
}

export class TextureSampler {
  constructor() {
    const frame = createCanvas(1, 1, true);
    this.frameCanvas = frame.canvas;
    this.frameContext = frame.context;
    const source = createCanvas(1, 1, true);
    this.sourceCanvas = source.canvas;
    this.sourceContext = source.context;
    this.character = null;
    this.ready = false;
    this.paperColour = null;
  }

  load(character) {
    this.ready = false;
    this.character = character;
    this.paperColour = null;
    this.pending = null;
    this.quality = null;
    const [width, height] = character.frame.texture;
    this.width = this.sourceCanvas.width = width;
    this.height = this.sourceCanvas.height = height;
    const mask = createCanvas(width, height, true);
    const read = (image) => readLayer(mask.context, image, width, height);
    const silhouette = read(character.silhouette).data;
    this.silhouettePixels = silhouette;
    const visible = new Int32Array(width * height);
    const spots = [];
    let count = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        if (silhouette[p * 4 + 3] >= 15) visible[count++] = p;
        else if (x % 5 === 0 && y % 5 === 0) spots.push(p);
      }
    }
    if (!count) throw new Error("La silueta está vacía");
    this.visible = visible.slice(0, count);
    this.paperSpots = new Int32Array(spots);
    this.partCanvases = Object.create(null);
    this.layers = character.parts.map(({ id }) => {
      const pixels = jointPixels(read(character.masks[id]).data, silhouette, this.visible, width, height);
      const { canvas, context } = createCanvas(width, height);
      this.partCanvases[id] = canvas;
      if (pixels) canvas.inkBounds = {
        x0: pixels.x0, y0: pixels.y0,
        x1: pixels.x0 + pixels.buffer.width, y1: pixels.y0 + pixels.buffer.height
      };
      return pixels && { ...pixels, context };
    }).filter(Boolean);
    // No tomar el papel exterior como vecino para estimar el ruido del lápiz.
    this.interior = new Uint8Array(width * height);
    for (const p of this.visible) {
      const x = p % width;
      if (x < 4 || x >= width - 4 || p < 4 * width || p >= (height - 4) * width) continue;
      let inside = true;
      for (let d = 1; d <= 4; d++) {
        if (!silhouette[(p - d) * 4 + 3] || !silhouette[(p + d) * 4 + 3] ||
            !silhouette[(p - d * width) * 4 + 3] || !silhouette[(p + d * width) * 4 + 3]) {
          inside = false;
          break;
        }
      }
      if (inside) this.interior[p] = 1;
    }
    this.line = new Uint8Array(width * height).fill(255);
    if (character.lineart) {
      const art = read(character.lineart).data;
      for (let p = 0; p < this.line.length; p++) {
        const i = p * 4;
        const gray = (54 * art[i] + 183 * art[i + 1] + 19 * art[i + 2] + 128) >> 8;
        this.line[p] = 255 - Math.round((255 - gray) * art[i + 3] / 255);
      }
    }
    // Se intercambian sólo al aceptar la nueva toma. Un descarte nunca toca la anterior.
    this.current = new ImageData(width, height);
    this.rectified = new Uint8ClampedArray(width * height * 4);
    this.next = new ImageData(width, height);
  }

  /** Olvidar la pintura de una copia anterior, aunque el QR sea de la misma especie. */
  resetCapture() {
    this.ready = false;
    this.paperColour = this.pending = this.quality = null;
    if (!this.character) return;
    this.sourceContext.clearRect(0, 0, this.width, this.height);
    this.current.data.fill(0);
    this.next.data.fill(0);
    for (const { context } of this.layers) context.clearRect(0, 0, this.width, this.height);
  }

  /** Sin cámara se muestra exclusivamente la lámina en blanco y negro. */
  loadPreview(character) {
    if (this.character !== character) this.load(character);
    const pixels = this.current.data;
    for (const p of this.visible) {
      const i = p * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = this.line[p];
      pixels[i + 3] = this.silhouettePixels[i + 3];
    }
    this.pending = this.quality = null;
    this.paperColour = [255, 255, 255];
    this.#publish();
  }

  capture(source, geometry) {
    const matrix = geometry?.transform;
    const corners = geometry?.corners;
    if (!this.character || geometry?.mode === "held" || matrix?.length !== 9 || !matrix.every(Number.isFinite)
      || corners?.length !== 4 || !corners.every((p) => p?.length === 2 && p.every(Number.isFinite))
      || !isConvexQuad(corners) || (geometry.markerCount != null && geometry.markerCount < 4
        && !(geometry.markerCount === 3 && geometry.mode === "qr-plus-three"))) {
      return { ok: false, reason: "assets-or-geometry" };
    }
    const sw = source?.videoWidth ?? source?.naturalWidth ?? source?.width;
    const sh = source?.videoHeight ?? source?.naturalHeight ?? source?.height;
    if (!sw || !sh) return { ok: false, reason: "empty-source" };

    const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
    const x = Math.floor(Math.min(...xs)) - 2, y = Math.floor(Math.min(...ys)) - 2;
    const w = Math.ceil(Math.max(...xs)) + 2 - x, h = Math.ceil(Math.max(...ys)) + 2 - y;
    if (x < 0 || y < 0 || x + w > sw || y + h > sh) return { ok: false, reason: "character-out-of-frame" };
    // Recortar antes de leer píxeles preserva trazos finos y limita el costo del video 4K.
    const scale = Math.min(1, CAPTURE.maxFrameWidth / Math.max(w, h));
    const width = Math.round(w * scale), height = Math.round(h * scale);
    if (width < 3 || height < 3) return { ok: false, reason: "empty-source" };
    const rect = { x, y, width, height, sx: width / w, sy: height / h };
    if (this.frameCanvas.width < width) this.frameCanvas.width = Math.ceil(width / 64) * 64;
    if (this.frameCanvas.height < height) this.frameCanvas.height = Math.ceil(height / 64) * 64;
    this.frameContext.clearRect(0, 0, width, height);
    this.frameContext.drawImage(source, x, y, w, h, 0, 0, width, height);
    const frame = this.frameContext.getImageData(0, 0, width, height).data;
    // Al ampliar una hoja lejana, una sola muestra bilineal conserva mejor los bordes.
    const shrink = corners.some(([px, py], n) => {
      const q = corners[(n + 1) % 4];
      return Math.hypot(q[0] - px, q[1] - py) * scale > (n % 2 ? this.height : this.width) * 1.05;
    });
    const steps = shrink ? Math.max(1, CAPTURE.supersample | 0) : 1;
    const raw = this.rectified;
    if (!rectify(frame, rect, matrix, this.paperSpots, this.width, this.height, raw, 1)) {
      return { ok: false, reason: "character-out-of-frame" };
    }
    const paper = estimatePaper(raw, this.paperSpots);
    if (Math.max(...paper) < 36) return { ok: false, reason: "low-light" };
    if (!rectify(frame, rect, matrix, this.visible, this.width, this.height, raw, steps)) {
      return { ok: false, reason: "character-out-of-frame" };
    }

    const result = this.#process(paper);
    if (!result.ok) return result;
    // Un código aún visible no garantiza que el animal esté descubierto.
    // Exigir concordancia entre trazos y relleno antes de publicar una toma
    // guiada sólo por marcas. Conservar la anterior mientras haya oclusión.
    if ((geometry.mode==="markers" || geometry.mode==="qr-plus-three")
        && result.contrast!==null && result.contrast<2.5) {
      this.pending=null;
      return {ok:false,reason:"sheet-mismatch"};
    }
    this.paperColour = paper;
    this.quality = result;
    this.pending = null;
    [this.current, this.next] = [this.next, this.current];
    this.#publish();
    return { ...result, mode: geometry.mode, markerCount: geometry.markerCount, error: geometry.error };
  }

  #process(paper) {
    // El blanco de referencia se mide fuera de la figura. Una hoja blanca a plena
    // luz conserva el RGB original. La corrección de poca luz tiene ganancia acotada.
    const [sr, sg, sb] = paper.map((v) => 255 / Math.max(45, v));
    const raw = this.rectified, target = this.next.data, old = this.current.data;
    const light=paperField(raw,this.paperSpots,this.width,this.height,paper);
    const stride = this.width * 4;
    const visiblePixels = this.visible.length;
    let colouredPixels = 0, darkPixels = 0, changed = 0, jumps = 0;
    let ink = 0, fill = 0, inkCount = 0, fillCount = 0;
    for (let n = 0; n < visiblePixels; n++) {
      const p = this.visible[n], i = p * 4;
      const interior = this.interior[p];
      const gain = light ? light(p) : 1;
      const r = Math.min(255, (interior ? quietPixel(raw, i, stride) : raw[i]) * sr * gain);
      const g = Math.min(255, (interior ? quietPixel(raw, i + 1, stride) : raw[i + 1]) * sg * gain);
      const b = Math.min(255, (interior ? quietPixel(raw, i + 2, stride) : raw[i + 2]) * sb * gain);
      const peak = Math.max(r, g, b), low = Math.min(r, g, b);
      const line = this.line[p];
      // Las líneas de la plantilla ayudan a validar la posición. Nunca se superponen a la captura.
      if (peak - low > 15) colouredPixels++;
      if ((r + g + b) / 3 < 150) darkPixels++;
      if (line < 115) { ink += peak; inkCount++; }
      if (line > 235) { fill += peak; fillCount++; }

      // La toma anterior sólo sirve para detectar cambios. Los colores de dos
      // fotogramas no se promedian, incluso si sus QR son idénticos.
      if (this.quality) {
        const dr = r - old[i], dg = g - old[i + 1], db = b - old[i + 2];
        const delta = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db));
        if (delta > 70) jumps++;
        // Un pequeño desfase en las líneas negras altera la luminosidad pero no
        // el color del relleno. Comparar la cromaticidad lejos del borde de papel.
        if (line > 225 && delta > 30 && interior) {
          const prev = Math.max(old[i], old[i + 1], old[i + 2]);
          if (peak > 56 && prev > 56 && Math.max(
            Math.abs(r / peak - old[i] / prev),
            Math.abs(g / peak - old[i + 1] / prev),
            Math.abs(b / peak - old[i + 2] / prev),
          ) > 0.2) changed++;
        }
      }
      target[i] = r; target[i + 1] = g; target[i + 2] = b;
      target[i + 3] = this.silhouettePixels[i + 3];
    }
    const contrast = inkCount && fillCount ? fill / fillCount - ink / inkCount : null;
    const inkRatio = darkPixels / visiblePixels;
    if (contrast !== null && contrast < 4 && colouredPixels < visiblePixels * 0.005
      && (inkRatio < 0.005 || inkRatio > 0.99)) {
      return { ok: false, reason: "sheet-mismatch" };
    }

    // Una mano o una pérdida repentina de foco no debe reemplazar una buena captura.
    // Un cambio real y persistente, incluso otra hoja de la misma especie, sí se acepta.
    if (this.quality && ((this.quality.contrast > 15 && contrast < this.quality.contrast * 0.45)
      || (jumps > visiblePixels * 0.28 && this.quality.colouredPixels > visiblePixels * 0.02))) {
      const sample = [];
      let different = 0;
      for (let n = 0; n < visiblePixels; n += 83) {
        const i = this.visible[n] * 4;
        for (let c = 0; c < 3; c++) {
          const v = target[i + c];
          if (this.pending && Math.abs(this.pending[sample.length] - v) > 38) different++;
          sample.push(v);
        }
      }
      if (!this.pending || different > sample.length * 0.12) {
        this.pending = sample;
        return { ok: false, reason: "unstable-capture" };
      }
    }
    return {
      ok: true, changed: changed > visiblePixels * 0.01,
      colouredPixels, darkPixels, visiblePixels, inkRatio, contrast, paperColour: paper,
    };
  }

  #publish() {
    const image = this.current;
    this.sourceContext.putImageData(image, 0, 0);
    const pixels = new Int32Array(image.data.buffer);
    for (const { indices, opaque, context, buffer, offsets, x0, y0 } of this.layers) {
      const copy = new Int32Array(buffer.data.buffer);
      for (let n = 0; n < indices.length; n++) {
        const pos = offsets[n];
        copy[pos] = pixels[indices[n]];
        if (n >= opaque) buffer.data[pos * 4 + 3] >>= 1;
      }
      context.putImageData(buffer, x0, y0);
    }
    this.ready = true;
  }

  getParts() {
    return this.ready ? this.partCanvases : null;
  }

  getDebugDataUrl() {
    return this.ready ? this.sourceCanvas.toDataURL("image/png") : null;
  }
}
