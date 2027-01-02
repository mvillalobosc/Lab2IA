import { TEMPLATE, markerPagePoints } from "./config.js?v=103";
import { homographyLS, isConvexQuad, transformPoint } from "./geometry.js?v=103";

// Escala derivada del área, que se conserva mejor que el promedio de las
// longitudes de los ejes cuando el teléfono mira la página de costado.
export function projectedSide(matrix, x, y) {
  const d = TEMPLATE.markerSize / 2;
  const a = transformPoint(matrix, x - d, y);
  const b = transformPoint(matrix, x + d, y);
  const c = transformPoint(matrix, x, y - d);
  const e = transformPoint(matrix, x, y + d);
  return Math.sqrt(Math.abs((b[0] - a[0]) * (e[1] - c[1]) - (b[1] - a[1]) * (e[0] - c[0])));
}

// Búsqueda global de las cuatro marcas, independiente de jsQR. Se reserva
// para fotos o cuando falla la vía rápida del rastreador. La cámara puede
// reutilizar las matrices entre barridos sin conservar imágenes completas.
function components(source, work) {
  const sw = source.videoWidth || source.width, sh = source.videoHeight || source.height;
  if (!sw || !sh) return [];
  const scale = Math.min(1, 800 / Math.max(sw, sh));
  const w = Math.round(sw * scale), h = Math.round(sh * scale);
  if (Math.min(w, h) < 75) return [];
  const n = w * h;
  const canvas = work.canvas ||= document.createElement("canvas");
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const stride = w + 1, size = stride * (h + 1);
  if (!work.table || work.table.length < size) {
    work.table = new Int32Array(size);
    work.gray = new Uint8Array(size);
    work.dark = new Uint8Array(size);
    work.stack = new Int32Array(size);
  }
  const { table, gray, dark, stack } = work;
  // Una tabla integral permite umbrales locales aun con una sombra en la
  // mitad del papel. ±1 fila/columna de guarda para bordes del recorte.
  table.fill(0, 0, stride);
  for (let y = 0; y < h; y++) {
    let sum = 0, k = (y + 1) * stride;
    table[k++] = 0;
    for (let p = y * w; p < (y + 1) * w; p++, k++) {
      const i = p * 4;
      const value = (pixels[i] * 77 + pixels[i + 1] * 150 + pixels[i + 2] * 29) >> 8;
      gray[p] = value;
      sum += value;
      table[k] = table[k - stride] + sum;
    }
  }
  const radius = Math.max(8, Math.round(Math.min(w, h) * 0.075));
  for (let y = 0, p = 0; y < h; y++) {
    const top = Math.max(0, y - radius) * stride, bottom = Math.min(h, y + radius + 1) * stride;
    const rows = (bottom - top) / stride;
    for (let x = 0; x < w; x++, p++) {
      const l = Math.max(0, x - radius), r = Math.min(w, x + radius + 1);
      const mean = (table[bottom + r] - table[top + r] - table[bottom + l] + table[top + l]) / ((r - l) * rows);
      dark[p] = gray[p] < mean * 0.71 - 8 ? 1 : 0;
    }
  }

  const list = [];
  for (let seed = 0; seed < n; seed++) {
    if (!dark[seed]) continue;
    let len = 1, count = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0, light = 0, border = false;
    stack[0] = seed;
    dark[seed] = 0;
    while (len) {
      const p = stack[--len];
      const x = p % w, y = (p / w) | 0;
      count++;
      sx += x; sy += y; xx += x * x; yy += y * y; xy += x * y; light += gray[p];
      if (x === 0 || x === w - 1 || y === 0 || y === h - 1) border = true;
      if (x && dark[p - 1]) { dark[p - 1] = 0; stack[len++] = p - 1; }
      if (x < w - 1 && dark[p + 1]) { dark[p + 1] = 0; stack[len++] = p + 1; }
      if (y && dark[p - w]) { dark[p - w] = 0; stack[len++] = p - w; }
      if (y < h - 1 && dark[p + w]) { dark[p + w] = 0; stack[len++] = p + w; }
    }
    if (border || count < 24 || count > radius * radius * 1.8) continue;
    const x = sx / count, y = sy / count;
    const vx = xx / count - x * x, vy = yy / count - y * y, cov = xy / count - x * y;
    const area = Math.sqrt(Math.max(0, vx * vy - cov * cov));
    // Para cualquier paralelogramo uniforme, 12 veces la raíz del
    // determinante de su covarianza coincide con el área de su tinta.
    const shape = area * 12 / count;
    if (shape < 0.89 || shape > 1.16 || vx + vy > area * 2.85) continue;
    const side = Math.sqrt(count);
    let contrast = 0, available = 0;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const u = Math.round(x + Math.cos(a) * side * 1.08);
      const v = Math.round(y + Math.sin(a) * side * 1.08);
      if (u < 0 || v < 0 || u >= w || v >= h) continue;
      available++;
      if (gray[u + v * w] > light / count + 34) contrast++;
    }
    if (contrast < available * 0.72) continue;
    list.push({
      point: [(x + 0.5) * sw / w, (y + 0.5) * sh / h],
      side: side / scale, rank: side * contrast / 16,
    });
  }
  return list.sort((a, b) => b.rank - a.rank).slice(0, 16);
}

/**
 * Devuelve cuadriláteros de centros en píxeles de la foto o video original.
 * Orden horario a partir de la esquina más próxima al extremo superior
 * izquierdo. El QR o la silueta deben confirmar cuál de los cuatro giros es.
 */
export function detectMarkerQuads(source, work = {}, predict = false) {
  const candidates = components(source, work), result = [];
  const markers = markerPagePoints();
  const adjacent = (a, b) => {
    const length = Math.hypot(a.point[0] - b.point[0], a.point[1] - b.point[1]);
    const ratio = length / Math.sqrt(a.side * b.side);
    return ratio > 8 && ratio < 26;
  };
  for (let i = 0; i < candidates.length - 3; i++) {
    for (let j = i + 1; j < candidates.length - 2; j++) {
      for (let k = j + 1; k < candidates.length - 1; k++) {
        for (let l = k + 1; l < candidates.length; l++) {
          const group = [candidates[i], candidates[j], candidates[k], candidates[l]];
          // Las celdas del QR pueden parecer marcas pequeñas justo encima
          // de las dos marcas superiores. Una variación extrema de escala
          // entre esquinas no corresponde a la hoja dentro del encuadre.
          const sizes = group.map(m => m.side);
          if (Math.max(...sizes) > 2.6 * Math.min(...sizes)) continue;
          let x = 0, y = 0;
          for (const m of group) { x += m.point[0] / 4; y += m.point[1] / 4; }
          const angle = m => Math.atan2(m.point[1] - y, m.point[0] - x);
          group.sort((a, b) => angle(a) - angle(b));
          if (group.some((m, t) => !adjacent(m, group[(t + 1) % 4]))) continue;
          const points = group.map(m => m.point);
          if (!isConvexQuad(points)) continue;
          const matrix = homographyLS(markers, points);
          if (!matrix) continue;
          const errors = group.map((m, t) => Math.abs(Math.log(m.side / projectedSide(matrix, ...markers[t]))));
          const worst = Math.max(...errors);
          if (!(worst < 0.32)) continue;
          const start = points.reduce((best, p, t) => p[0] + p[1] < points[best][0] + points[best][1] ? t : best, 0);
          const quad = points.slice(start).concat(points.slice(0, start));
          result.push({ quad, score: worst + errors.reduce((a, b) => a + b, 0) / 4 });
        }
      }
    }
  }
  if (predict && !result.length) return predictFourth(candidates);
  return result.sort((a, b) => a.score - b.score).slice(0, 3).map(r => r.quad);
}

// Una marca ausente impide el ajuste completo. La escala local de área
// varía según 1/z³ en una homografía, y las cuatro marcas tienen el mismo
// tamaño impreso. Estimar la profundidad relativa de tres centros permite
// completar su paralelogramo en coordenadas homogéneas. Estas hipótesis
// sólo orientan la lectura del QR. Nunca sustituyen una medida física.
function predictFourth(candidates) {
  const items = candidates.slice(0, 9), result = [];
  const target = (TEMPLATE.markers[1][0] - TEMPLATE.markers[0][0]) / TEMPLATE.markerSize;
  for (const b of items) for (const a of items) for (const c of items) {
    if (a === b || b === c || c === a) continue;
    const x = a.point[0] - b.point[0], y = a.point[1] - b.point[1];
    const u = c.point[0] - b.point[0], v = c.point[1] - b.point[1];
    if (x*v - y*u >= 0) continue;
    const first = Math.hypot(x, y), second = Math.hypot(u, v);
    const cosine = Math.abs(x*u + y*v) / (first * second);
    const r1 = first / (Math.sqrt(a.side*b.side) * target);
    const r2 = second / (Math.sqrt(c.side*b.side) * target);
    if (cosine > 0.5 || Math.abs(r1 - 1) > 0.31 || Math.abs(r2 - 1) > 0.31) continue;
    const z1 = Math.pow(b.side / a.side, 2/3), z2 = Math.pow(b.side / c.side, 2/3);
    const z3 = z1 + z2 - 1;
    if (Math.min(z1,z2,z3) < 0.59 || Math.max(z1,z2,z3) > 1.56) continue;
    const fourth = [(z1*x + z2*u)/z3 + b.point[0], (z1*y + z2*v)/z3 + b.point[1]];
    const quad = [a.point,b.point,c.point,fourth];
    if (!isConvexQuad(quad)) continue;
    result.push({ quad, score: cosine + Math.abs(r1-1) + Math.abs(r2-1) });
  }
  return result.sort((a,b) => a.score - b.score).slice(0, 2).map(r => r.quad);
}
