/**
 * Recorrido completo de la pintura de tres láminas. No hay pose inyectada,
 * colores de la galería ni sustitutos del lector de QR o del animador.
 * Requiere Node 22.12+ y @napi-rs/canvas, como tests/texture.cjs.
 *     node tests/trazos.cjs
 */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { createCanvas, Image, ImageData } = require("@napi-rs/canvas");

globalThis.document = { createElement: () => createCanvas(1, 1) };
Object.assign(globalThis, { Image, ImageData });
globalThis.window = {
  qrcode: require("../js/vendor/qrcode.js"),
  jsQR: require("../js/vendor/jsQR.js"),
};
globalThis.fetch = async (url) => {
  const file = path.resolve(__dirname, "..", String(url).split("?")[0]);
  return { ok: true, json: async () => JSON.parse(readFileSync(file, "utf8")) };
};

// Puntos sin tinta elegidos sobre la plantilla original, en píxeles de textura.
// Hay un dibujo irregular con una muesca blanca en el torso, tres recortes
// articulados y un punto blanco adicional en la misma pieza que la pintura.
const fixtures = {
  stegouros: [
    ["cuerpo", 320, 179], ["cabeza-1", 59, 152], ["pata-1", 244, 301],
    ["pata-2", 664, 340], ["cuerpo", 419, 169],
  ],
  pygoscel: [
    ["cuerpo", 196, 351], ["cabeza-1", 187, 81], ["pata-1", 112, 418],
    ["pata-2", 239, 440], ["cuerpo", 221, 227],
  ],
  macrauch: [
    ["cuerpo", 331, 220], ["cabeza", 63, 120], ["pata-1", 225, 318],
    ["pata-3", 406, 407], ["cuerpo", 196, 212],
  ],
};
const white = [255, 255, 255];
const palettes = [
  [[230, 48, 93], [49, 172, 83], [43, 73, 208], [241, 163, 24]],
  [[35, 164, 196], [201, 46, 166], [68, 53, 210], null],
];

function page(renderSheet, character, palette) {
  const { canvas } = renderSheet({ ...character, frame: character.frameId });
  const ctx = canvas.getContext("2d");
  const { rect: [x0, y0, x1, y1], texture: [w, h] } = character.frame;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.scale((x1 - x0) / w, (y1 - y0) / h);
  ctx.globalCompositeOperation = "multiply";
  const points = [];
  fixtures[character.id].forEach(([part, x, y], i) => {
    const color = palette?.[i];
    points.push({ part, x, y, color: color ?? white });
    if (!color) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgb(" + color.join(",") + ")";
    ctx.beginPath();
    if (i === 0) {
      // Dos brazos de largo distinto y una muesca sin pintar en la esquina superior derecha.
      ctx.moveTo(-24, -15);
      ctx.lineTo(6, -22);
      ctx.lineTo(6, 3);
      ctx.lineTo(25, 3);
      ctx.lineTo(21, 21);
      ctx.lineTo(-7, 14);
      ctx.lineTo(-26, 22);
      points.push({ part, x: x + 16, y: y - 9, color: white });
      points.push({ part, x: x + 15, y: y + 11, color });
      points.push({ part, x: x - 14, y: y - 6, color });
    } else {
      ctx.rotate(i * 0.7);
      ctx.moveTo(-11, -7);
      ctx.bezierCurveTo(-5, -15, 14, -8, 12, 2);
      ctx.lineTo(1, 11);
      ctx.lineTo(-10, 7);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
  return { canvas, points };
}

function camera(video, paper, angle) {
  const ctx = video.getContext("2d");
  ctx.save();
  ctx.fillStyle = "#655744";
  ctx.fillRect(0, 0, video.width, video.height);
  ctx.translate(video.width / 2, video.height / 2);
  ctx.rotate(angle);
  ctx.scale(0.7, 0.7);
  ctx.drawImage(paper, -paper.width / 2, -paper.height / 2);
  ctx.restore();
}

let probes = 0, whites = 0, maxError = 0, minWhite = 255;
function verifyColor(canvas, x, y, expected, label) {
  const px = canvas.getContext("2d").getImageData(Math.floor(x) - 1, Math.floor(y) - 1, 3, 3).data;
  const rgb = [0, 0, 0];
  for (let offset = 0; offset < px.length; offset += 4) {
    assert.ok(px[offset + 3] >= 245, label + " perdió la opacidad");
    for (let i = 0; i < 3; i++) rgb[i] += px[offset + i] / 9;
  }
  const sample = rgb.map(Math.round);
  if (expected === white) {
    minWhite = Math.min(minWhite, ...sample);
    assert.ok(Math.min(...sample) >= 250 && Math.max(...sample) - Math.min(...sample) <= 4,
      label + " coloreó una zona blanca " + sample);
    whites++;
  } else {
    // Incluye la corrección de blanco del papel y el remuestreo de los bordes.
    const maxDelta = Math.max(...sample.map((v, i) => Math.abs(v - expected[i])));
    maxError = Math.max(maxError, maxDelta);
    assert.ok(maxDelta <= 4, label + " esperaba RGB " + expected + " y recibió " + sample);
  }
  probes++;
}

function verifyRender(animator, parts, character, points) {
  const viewport = { width: 1000, height: 720 };
  const canvas = createCanvas(viewport.width, viewport.height);
  const ctx = canvas.getContext("2d");
  const [width, height] = character.frame.texture;
  const center = [viewport.width / 2, viewport.height / 2];
  const pose = { center, width, height, angle: 0, silent: true, hideBubble: true };
  const names = new Map(Object.entries(parts).map(([id, layer]) => [layer, id]));
  const draw = ctx.drawImage.bind(ctx);
  const matrices = new Map();
  // Observamos dónde aterriza cada recorte, pero leemos el RGB en el lienzo
  // terminado. También detectamos si otra pieza tapa por error el pigmento.
  ctx.drawImage = (layer, ...args) => {
    // Una extremidad flexible se dibuja en bandas con matrices diferentes.
    // Conservar la matriz que efectivamente pintó cada muestra.
    if (names.has(layer)) {
      const id=names.get(layer);
      const [left,top,w,h]=args.length===8 ? args : [0,0,layer.width,layer.height];
      for (const point of points) {
        if (point.part===id && point.x>=left && point.y>=top &&
            point.x<left+w && point.y<top+h) matrices.set(point,ctx.getTransform());
      }
    }
    return draw(layer, ...args);
  };
  for (const fraction of [0, 0.135, 0.56]) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    matrices.clear();
    animator.render(ctx, parts, pose, viewport, animator.startedAt + fraction * animator.animation.cycleMs);
    let movement = 0;
    for (const point of points) {
      const { part, x, y, color }=point;
      const m = matrices.get(point);
      assert.ok(m, character.id + " no dibujó " + part);
      const sx = m.a * x + m.c * y + m.e;
      const sy = m.b * x + m.d * y + m.f;
      const dx = sx - (center[0] + x - width / 2);
      const dy = sy - (center[1] + y - height / 2);
      movement = Math.max(movement, Math.hypot(dx, dy));
      verifyColor(canvas, sx, sy, color, character.id + "/" + part + " en fase " + fraction);
    }
    if (fraction === 0) assert.ok(movement < 0.1, character.id + " desalineado en reposo");
    else assert.ok(movement > 12, character.id + " no se movió");
  }
}

async function run() {
  const { loadCharacter } = await import("../js/characters.js");
  const { renderSheet } = await import("../js/template.js");
  const { SheetTracker } = await import("../js/tracker.js");
  const { TextureSampler } = await import("../js/texture.js");
  const { CharacterAnimator } = await import("../js/animation.js");
  const video = createCanvas(960, 1380);
  video.videoWidth = video.width;
  video.videoHeight = video.height;
  const sampler = new TextureSampler();
  const animator = new CharacterAnimator();
  for (const id of Object.keys(fixtures)) {
    const character = await loadCharacter(id);
    const tracker = new SheetTracker(video);
    sampler.load(character);
    animator.setCharacter(character);
    let now = 0;
    // Misma especie y mismo QR. Cambia la hoja pintada sin reiniciar el
    // muestreador ni el seguimiento, y al final vuelve una hoja sin pintar.
    for (const [index, palette] of [...palettes, null].entries()) {
      const { canvas, points } = page(renderSheet, character, palette);
      camera(video, canvas, [0.035, -0.048, 0][index]);
      let result;
      for (let attempt = 0; attempt < 6; attempt++) {
        tracker.update(now += 150);
        const geometry = tracker.getCaptureGeometry(now, character.frame);
        if (!geometry) continue;
        assert.equal(tracker.characterId, id);
        assert.equal(geometry.markerCount, 4);
        result = sampler.capture(video, geometry);
        if (result.ok) break;
        assert.equal(result.reason, "unstable-capture");
      }
      assert.ok(result?.ok, id + " no logró capturar la lámina " + index);
      if (palette) assert.ok(result.colouredPixels > 500, id + " no reconoció la pintura");
      else assert.equal(result.colouredPixels, 0, id + " arrastró color a la lámina sin pintar");
      const parts = sampler.getParts();
      for (const { part, x, y, color } of points) {
        verifyColor(sampler.sourceCanvas, x, y, color, id + " textura " + part);
        verifyColor(parts[part], x, y, color, id + " pieza " + part);
      }
      verifyRender(animator, parts, character, points);
    }
    console.log("OK", id, character.frameId, "· dos dibujos con el mismo QR y una lámina en blanco");
  }
  console.log("Diferencia máxima en cada canal RGB", maxError, "· mínimo en blanco", minWhite);
  console.log("Se verificaron", probes, "muestras RGB, incluidas", whites, "de zonas blancas.");
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
