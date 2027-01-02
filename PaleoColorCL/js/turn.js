/**
 * Giro de perfiles de una sola vista. Cada corte horizontal de una pieza es
 * una elipse en XZ. El lado que pintó el niño da la textura de ambos flancos.
 * Las anclas se eligieron mirando las láminas. Son decisiones de ilustración.
 * [centro del ojo en x,y, semiancho de cabeza, semiancho de tronco, apertura].
 */
export const TURNS = {
  smilodon: [172, 85, 106, 129, 65],
  stegouros: [94, 126, 92, 131, 62],
  arackar: [72, 60, 66, 116, 60],
  atacamat: [110, 44, 58, 111, 56],
  brontopod: [86, 66, 65, 115, 61],
  burkesuch: [126, 143, 82, 104, 59],
  klohnia: [120, 110, 104, 134, 66],
  megalodon: [141, 182, 113, 118, 118],
  carcharo: [130, 184, 104, 112, 108],
  cosmopol: [115, 188, 95, 108, 106],
};

function cuts(ctx, character, parts, part) {
  const [w, h] = character.frame.texture;
  const image = character.masks[part.id];
  const marine = character.animation === "nada";
  const role = part.role;
  const leg = role === "pata" || role === "aleta";
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(image, 0, 0, w, h);
  if (character.id === "smilodon" && (role === "cabeza" || part.anchor)) {
    // La máscara original termina en la mejilla. Recuperar el resto de la
    // cara de la silueta pintada, incluyendo las dos orejas y los colmillos.
    if (!part.anchor) ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(256, 0); ctx.lineTo(250, 47);
    ctx.bezierCurveTo(268, 104, 260, 148, 217, 160);
    ctx.lineTo(181, 158); ctx.lineTo(178, 202); ctx.lineTo(0, 202);
    ctx.closePath(); ctx.clip();
    if (part.anchor) ctx.clearRect(0, 0, w, h);
    else ctx.drawImage(character.silhouette, 0, 0, w, h);
    ctx.restore();
  }
  if (marine && part.anchor) {
    // El morro del tiburón no contiene el ojo. Se proyecta junto al tronco.
    const muzzle = parts.find(p => p.role === "cabeza");
    if (muzzle) ctx.drawImage(character.masks[muzzle.id], 0, 0, w, h);
  }
  // Extender el arranque dentro del torso mantiene los apoyos conectados
  // al desplazarse cada uno hacia su correspondiente lado del cuerpo.
  if (leg || role === "dorsal") {
    for (let i = 3; i <= 33; i += 3) ctx.drawImage(image, 0, role === "dorsal" ? i : -i, w, h);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(character.silhouette, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  const mask = ctx.getImageData(0, 0, w, h).data;
  const lines = [];
  let maxR = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w;) {
      if (mask[(y * w + x) * 4 + 3] < 90) { x++; continue; }
      const left = x;
      while (x < w && mask[(y * w + x) * 4 + 3] >= 90) x++;
      const r = (x - left) * 0.5;
      maxR = Math.max(maxR, r);
      lines.push({ y, left, right: x, r, mid: left + r });
    }
  }
  if (!lines.length) return [];
  const [eyeX, eyeY, headRadius, chest, spread] = TURNS[character.id];
  const limbs = parts.filter(p => p.role === role).sort((a,b) => a.pivot[0] - b.pivot[0]);
  const lateral = leg ? (limbs.indexOf(part) % 2 ? 1 : -1) * spread : 0;
  const tail = role === "cola" || role === "mazo" || role === "caudal";
  const head = role === "cabeza" || role === "cuello";
  const limit = leg ? 0.88 * maxR : tail ? 29 : head ? headRadius : part.anchor ? chest : 17;
  const top = lines[0].y, height = Math.max(1, lines[lines.length - 1].y - top);
  for (const line of lines) {
    const { y, r } = line;
    const sy = (y - top) / height;
    const dy = Math.abs(y - eyeY) / headRadius;
    const cross = Math.min(r * (tail ? 0.6 : head ? 1.2 : 1), limit);
    line.depth = cross * (0.78 + 0.22 * Math.sin(sy * Math.PI));
    if (part.anchor) line.depth = Math.min(chest * Math.sqrt(4 * sy * (1 - sy)), r * 1.27);
    if (head && dy < 1) line.depth = Math.min(line.depth, headRadius * (0.55 + 0.4 * Math.cos(dy * 1.57)));
    line.lateral = lateral * Math.min(1, sy * 2 + 0.4);
    line.tip = 0;
    if (role === "aleta") {
      // Los pares de aletas se superponen en la lámina. Desde delante,
      // abatir las puntas hacia fuera con la misma apertura en ambos lados.
      line.lateral = Math.sign(lateral) * (0.5 + 1.2 * sy) * spread;
      line.depth = 29 * (1 - sy * sy) ** 0.55;
      line.tip = y - (226 + 70 * sy);
    }
    // Atenuar los bordes que, en la lámina de perfil, son tangentes a la
    // superficie. De otro modo se extiende una línea negra por toda la cara.
    const edge = Math.min(sy, 1 - sy);
    line.inset = Math.min(6 + r * 0.52 * Math.max(0, 1 - edge / 0.28), r * 0.55);
    if (role === "aleta" || role === "dorsal") line.inset = r * 0.42;
    if (marine && part.anchor) line.inset = Math.min(r * 0.57, 9 + r * 0.61 * Math.max(0, 1 - edge / 0.41));
    line.layer = head ? 280 : leg ? -150 : tail ? -550 : role === "dorsal" ? -250 : 0;
    line.lift = role === "mazo" ? Math.max(0, y - 120) * 0.48 : 0;
    if (tail && character.id === "burkesuch") line.lift = Math.min(0, y - 190) * 0.66;
    if (tail && character.id === "klohnia") line.lift = Math.max(0, y - 135) * 0.55;
    if (tail && marine) line.lift = (y - 185) * 0.46;
    line.shade = leg ? 0.12 : 0.05;
    line.eyeMix = head || (marine && part.anchor) ? Math.max(0, Math.min(1, (0.7 - dy) / 0.35)) : 0;
    line.eyeX = eyeX;
    line.cat = character.id === "smilodon" && head;
    if (line.cat) {
      // Correspondencia lateral/frontal de orejas, ojos, nariz y colmillos.
      // El dibujo ya presenta ambos ojos. No se puede duplicar la cara.
      const ears = Math.max(0, Math.min(1, (66-y)/31));
      const jaw = Math.max(0, Math.min(1, (y-98)/25));
      const source = [80, 98, 113, 120, 124, 150, 172, 193, 255, 280];
      const target = [-94, -59, -35, -23, -14, 17, 35, 53, 101, 122];
      const muzzle = [-95, -55, -23, -9, 0, 25, 50, 64, 99, 122];
      const projected = target.map((x,i) => (1-ears) * (x + jaw*(muzzle[i]-x)) + ears*(source[i]-175)*1.17);
      line.landmarks = { source, projected };
    }
  }
  return lines;
}

export class ProfileTurn {
  constructor(character, parts) {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = character.frame.texture;
    const ctx = this.ctx = canvas.getContext("2d", { willReadFrequently: true });
    this.image = ctx.createImageData(canvas.width, canvas.height);
    this.depthBuffer = new Float32Array(canvas.width * canvas.height);
    this.parts = parts;
    this.lines = parts.flatMap(part =>
      character.animation === "nada" && part.role === "cabeza" ? [] : cuts(ctx, character, parts, part));
  }

  // Leer los colores de la última captura una vez al iniciar cada media vuelta.
  capture(paint) {
    const { width, height } = this.image;
    this.ctx.clearRect(0, 0, width, height);
    for (const p of this.parts) if (paint[p.id]) this.ctx.drawImage(paint[p.id], 0, 0);
    this.texture = this.ctx.getImageData(0, 0, width, height).data;
  }

  frame(progress) {
    const { width: w, data: out } = this.image;
    const paint = this.texture, z = this.depthBuffer;
    const sin = Math.sin(progress * Math.PI), cos = Math.cos(progress * Math.PI);
    out.fill(0);
    z.fill(-1000);
    for (const line of this.lines) {
      const { y, r, mid, left, right, depth, lateral, eyeX, eyeMix, layer } = line;
      const row = Math.round(y - sin * (line.lift + line.tip)) * w;
      if (line.cat) {
        const { source, projected } = line.landmarks;
        const sign = cos >= 0 ? 1 : -1;
        const off = w * 0.5 + (173 - w * 0.5) * cos;
        const amount = sin * sin;
        const at = i => (source[i] - 173) * (1 - amount) + projected[i] * amount;
        for (let j=1; j<source.length; j++) {
          if (source[j] <= left || source[j-1] >= right) continue;
          const x0 = off + sign * at(j-1), x1 = off + sign * at(j);
          const lo = Math.max(0, Math.ceil(Math.min(x0,x1)-0.5));
          const hi = Math.min(w, Math.ceil(Math.max(x0,x1)-0.5));
          for (let x=lo; x<hi; x++) {
            const uv = source[j-1] + (source[j]-source[j-1]) * (x + 0.5 - x0) / (x1-x0);
            if (uv < left || uv >= right) continue;
            const pixel = row+x;
            const i = (y*w + Math.floor(uv))*4;
            const light = 1 - sin * (0.02 + 0.13 * ((x-off)/105) ** 2);
            z[pixel] = 600;
            out[pixel*4] = paint[i] * light;
            out[pixel*4+1] = paint[i+1] * light;
            out[pixel*4+2] = paint[i+2] * light;
            out[pixel*4+3] = 255;
          }
        }
        continue;
      }
      const center = w * 0.5 + (mid - w * 0.5) * cos + lateral * sin;
      // Proyección ortográfica de la elipse. De frente se ve el ancho Z.
      const radius = Math.hypot(r * cos, depth * sin);
      if (radius < 0.01) continue;
      const tilt = Math.atan2(depth * sin, r * cos);
      const start = Math.max(0, Math.ceil(center - radius - 0.5));
      const end = Math.min(w, Math.ceil(center + radius - 0.5));
      const inset = line.inset * sin;
      const front = left + inset;
      const eye = eyeX > front ? eyeMix * sin : 0;
      for (let x = start; x < end; x++) {
        const q = Math.max(-1, Math.min(1, (x + 0.5 - center) / radius));
        const phi = Math.acos(-q) - tilt;
        const u = Math.cos(phi);
        const d = layer + (depth * Math.sin(phi) + lateral) * cos + (w * 0.5 - mid + r * u) * sin;
        const pixel = row + x;
        if (d < z[pixel]) continue;
        z[pixel] = d;

        // Enrollar el flanco en torno al hocico. El eje del ojo se controla
        // por lámina para que no se oculte detrás de la mejilla al girar.
        const a = Math.abs(phi);
        const flank = front + (r - inset) * ((1 - sin) * (1 - u) + sin * 2 * a / Math.PI);
        const cheek = Math.min(right - inset, front + (eyeX - front) * 1.6 * a);
        let uv = flank + eye * (cheek - flank) - 0.5;
        uv = Math.max(left, Math.min(right - 1, uv));
        const i = (y * w + Math.floor(uv)) * 4;
        const mix = uv - Math.floor(uv);
        const light = 1 - sin * (line.shade + 0.16 * q * q + 0.06 * q);
        const dest = pixel * 4;
        for (let c = 0; c < 3; c++) {
          out[dest + c] = light * (paint[i + c] + mix * (paint[i + c + 4] - paint[i + c]));
        }
        out[dest + 3] = 255;
      }
    }
    // Recuperar un contorno fino sólo en bordes visibles y oclusiones.
    for (let i = w + 1; i < z.length - w - 1; i++) {
      if (z[i] <= -999) continue;
      if (z[i] - Math.min(z[i-1], z[i+1], z[i-w], z[i+w]) > 55) {
        out[4*i] = out[4*i+1] = out[4*i+2] = 34;
      }
    }
    this.ctx.putImageData(this.image, 0, 0);
    return this.ctx.canvas;
  }
}
