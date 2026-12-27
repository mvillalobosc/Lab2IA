/**
 * Pruebas de recorte, color y estabilidad con las 50 láminas reales y cámara sintética.
 * Desde la raíz, con Node 22.12+ o 24 y sin dependencias para el visor:
 * npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
 * node tests/texture.cjs
 */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { createCanvas, ImageData, Image } = require("@napi-rs/canvas");

let canvases = 0;
globalThis.document = { createElement(name) {
  assert.equal(name, "canvas");
  canvases++;
  return createCanvas(1, 1);
} };
globalThis.Image = Image;
globalThis.ImageData = ImageData;
globalThis.window = globalThis;
globalThis.fetch = async (url) => {
  const file = path.resolve(__dirname, "..", String(url).split("?")[0]);
  return { ok: true, json: async () => JSON.parse(readFileSync(file, "utf8")) };
};

function frame(character, { scale = 0.6, colour, paper = "#fff", empty = false } = {}) {
  const [w, h] = character.frame.texture;
  const x = 32, y = 44, dx = w * scale, dy = h * scale;
  const canvas = createCanvas(Math.ceil(dx) + 2 * x, Math.ceil(dy) + 2 * y);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!empty) {
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(character.lineart, x, y, dx, dy);
    if (colour) {
      const paint = createCanvas(w, h);
      const brush = paint.getContext("2d");
      brush.drawImage(character.silhouette, 0, 0);
      brush.globalCompositeOperation = "source-in";
      brush.fillStyle = colour;
      brush.fillRect(0, 0, w, h);
      ctx.drawImage(paint, x, y, dx, dy);
    }
  }
  return [canvas, {
    markerCount: 4,
    transform: [dx, 0, x, 0, dy, y, 0, 0, 1],
    corners: [[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy]],
  }];
}

function checkParts(character, sampler) {
  const [w, h] = character.frame.texture;
  const ctx = createCanvas(w, h).getContext("2d");
  const parts = sampler.getParts();
  for (const part of character.parts) ctx.drawImage(parts[part.id], 0, 0);
  const composed = ctx.getImageData(0, 0, w, h).data;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(character.silhouette, 0, 0);
  const mask = ctx.getImageData(0, 0, w, h).data;
  const source = sampler.sourceContext.getImageData(0, 0, w, h).data;
  let lost = 0, different = 0;
  for (let i = 0; i < source.length; i += 4) {
    if ((composed[i + 3] > 127) !== (mask[i + 3] > 127)) lost++;
    if (mask[i + 3] < 250) continue;
    for (let c = 0; c < 3; c++) if (Math.abs(source[i + c] - composed[i + c]) > 2) different++;
  }
  assert.equal(lost, 0, character.id + " perdió silueta al unir las partes");
  assert.equal(different, 0, character.id + " cambió el color al unir las partes");
}

// Medir RGB sólo en las zonas interiores sin tinta y lejos del borde del papel.
function checkPigment(sampler, expected) {
  const { width, height } = sampler.sourceCanvas;
  const pixels = sampler.sourceContext.getImageData(0, 0, width, height).data;
  const sum = [0, 0, 0];
  let n = 0;
  for (let p = 0; p < width * height; p++) {
    if (sampler.line[p] < 250 || !sampler.interior[p]) continue;
    if (sampler.line[p - 2] < 245 || sampler.line[p + 2] < 245 ||
        sampler.line[p - 2 * width] < 245 || sampler.line[p + 2 * width] < 245) continue;
    for (let c = 0; c < 3; c++) sum[c] += pixels[p * 4 + c];
    n++;
  }
  assert.ok(n > 10000);
  const average = sum.map(v => Math.round(v / n));
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(average[c] - expected[c]) <= 4,
    "Color medio " + average + " fuera de tolerancia respecto a " + expected);
  console.log("RGB de entrada", expected, "→ RGB medio en la zona interior", average);
}

function checkPrint(character, sampler) {
  const [w, h] = character.frame.texture;
  const ctx = createCanvas(w, h).getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(character.lineart, 0, 0, w, h);
  const printed = ctx.getImageData(0, 0, w, h).data;
  const preview = sampler.sourceContext.getImageData(0, 0, w, h).data;
  let mismatch = 0;
  for (let i = 0; i < preview.length; i += 4) {
    if (preview[i + 3] < 250) continue;
    const gray = (54 * printed[i] + 183 * printed[i + 1] + 19 * printed[i + 2] + 128) >> 8;
    if (preview[i] !== gray || preview[i + 1] !== gray || preview[i + 2] !== gray) mismatch++;
  }
  assert.equal(mismatch, 0, character.id + " añadió colores o alteró los trazos de la lámina");
}

// A escala 1:1, cotejar cada muestra opaca con el píxel que vio la cámara.
// La corrección de ruido en un valor aislado puede modificarlo hasta dos niveles.
function checkPaperPixels(character, sampler, camera) {
  const [w, h] = character.frame.texture;
  const paper = camera[0].getContext("2d").getImageData(32, 44, w, h).data;
  const visible = sampler.sourceContext.getImageData(0, 0, w, h).data;
  let maxError = 0, whites = 0, tinted = 0;
  for (let i = 0; i < paper.length; i += 4) {
    if (visible[i + 3] < 250) continue;
    for (let c = 0; c < 3; c++) maxError = Math.max(maxError, Math.abs(paper[i + c] - visible[i + c]));
    if (Math.min(paper[i], paper[i + 1], paper[i + 2]) === 255) {
      whites++;
      if (Math.max(visible[i], visible[i + 1], visible[i + 2]) -
          Math.min(visible[i], visible[i + 1], visible[i + 2]) > 2) tinted++;
    }
  }
  assert.ok(whites > 20000 && tinted === 0, "Se tiñeron zonas sin pintar");
  assert.ok(maxError <= 2, "Se alteraron trazos o degradados. Error RGB máximo " + maxError);
  return visible;
}

function checkProgress(character, sampler) {
  const camera = frame(character, { scale: 1 });
  const ctx = camera[0].getContext("2d");
  ctx.translate(32, 44);
  ctx.globalCompositeOperation = "source-over";
  const gradient = ctx.createLinearGradient(252, 0, 342, 0);
  gradient.addColorStop(0, "#dd3c7f");
  gradient.addColorStop(1, "#2cdeae");
  ctx.fillStyle = gradient;
  ctx.fillRect(252, 110, 90, 80);
  sampler.resetCapture();
  assert.equal(sampler.ready, false);
  assert.equal(sampler.getParts(), null);
  assert.equal(sampler.getDebugDataUrl(), null);
  assert.ok(sampler.capture(...camera).ok);
  const before = checkPaperPixels(character, sampler, camera);
  ctx.fillStyle = "#1048d0";
  ctx.fillRect(270, 135, 35, 1);
  ctx.fillStyle = "#626262";
  ctx.fillRect(270, 148, 25, 3);
  assert.ok(sampler.capture(...camera).ok);
  const after = checkPaperPixels(character, sampler, camera);
  const at = (135 * sampler.width + 281) * 4;
  assert.notEqual(before[at], after[at], "Un trazo de un píxel no llegó a la figura");
  // Otra copia, mismo QR y un tono parecido. El valor anterior no puede quedar mezclado.
  const layer = frame(character, { scale: 1 });
  const brush = layer[0].getContext("2d");
  brush.globalCompositeOperation = "source-over";
  brush.fillStyle = "#184fd2";
  brush.fillRect(32 + 272, 44 + 127, 55, 24);
  assert.ok(sampler.capture(...layer).ok);
  const next = checkPaperPixels(character, sampler, layer);
  assert.deepEqual(Array.from(next.slice(at, at + 3)), [24, 79, 210]);
  sampler.resetCapture();
  const latest = frame(character, { scale: 1 });
  assert.ok(sampler.capture(...latest).ok);
  checkPaperPixels(character, sampler, latest);
  const warm = frame(character, { scale: 1, paper: "#ffe6c4", colour: "#26b976" });
  assert.ok(sampler.capture(...warm).ok);
  checkPigment(sampler, [38, 185, 118]);
  sampler.loadPreview(character);
  checkPrint(character, sampler);
}

async function main() {
  const { loadCharacter, listCharacters } = await import("../js/characters.js");
  const { TextureSampler } = await import("../js/texture.js");
  const { drawPaperPatch } = await import("../js/tear.js");
  const sampler = new TextureSampler();
  const list = await listCharacters();
  assert.ok(list.length >= 50);
  for (const { id } of list) {
    const character = await loadCharacter(id);
    sampler.loadPreview(character);
    checkPrint(character, sampler);
    checkParts(character, sampler);
    for (const scale of [0.25, 0.6, 1.1]) {
      const result = sampler.capture(...frame(character, { scale }));
      assert.equal(result.ok, true, id + " a escala " + scale + " " + result.reason);
      assert.equal(result.colouredPixels, 0, id + " adquirió color sin pintar");
    }
    const painted = sampler.capture(...frame(character, { colour: "#f97a3b" }));
    assert.ok(painted.ok && painted.changed, id + " sin cambio al colorear");
    checkParts(character, sampler);
  }
  const character = await loadCharacter("stegouros");
  sampler.load(character);
  assert.equal(sampler.getParts(), null);
  const orange = frame(character, { colour: "#fc7735" });
  const blue = frame(character, { colour: "#1386d2" });
  const green = frame(character, { colour: "#26b976" });
  assert.ok(sampler.capture(...orange).ok);
  checkPigment(sampler, [252, 119, 53]);
  assert.equal(sampler.capture(...orange).changed, false);
  const before = sampler.getDebugDataUrl();
  const [canvas, geometry] = orange;
  assert.equal(sampler.capture(...frame(character, { empty: true })).reason, "sheet-mismatch");
  assert.equal(sampler.capture(...frame(character, { paper: "#171717" })).reason, "low-light");
  assert.equal(sampler.capture(canvas, { ...geometry, markerCount: 3 }).ok, false);
  assert.equal(sampler.capture(canvas, { ...geometry, mode: "held" }).ok, false);
  assert.equal(sampler.capture(canvas, { ...geometry, transform: Array(9).fill(NaN) }).ok, false);
  assert.equal(sampler.capture(...blue).reason, "unstable-capture");
  assert.equal(sampler.getDebugDataUrl(), before, "Un descarte sobrescribió la textura");
  assert.ok(sampler.capture(...blue).changed);
  checkPigment(sampler, [19, 134, 210]);
  assert.equal(sampler.capture(...green).reason, "unstable-capture");
  assert.ok(sampler.capture(...green).changed);
  checkPigment(sampler, [38, 185, 118]);

  // Un error subpíxel en la posición de la cámara no debe anunciar pintura nueva.
  for (const dx of [0.5, 0.95, 0.45, 0, -0.45, -0.95]) {
    const transform = geometry.transform.slice();
    transform[2] += dx;
    const corners = geometry.corners.map(([x, y]) => [x + dx, y]);
    const result = sampler.capture(green[0], { ...geometry, corners, transform });
    assert.ok(result.ok && !result.changed, "El temblor se interpretó como pintura");
  }
  checkProgress(character, sampler);
  const ctx = createCanvas(704, 392).getContext("2d");
  ctx.globalAlpha = 0.7;
  const alpha = ctx.globalAlpha, count = canvases;
  for (let n = 0; n < 40; n++) drawPaperPatch(ctx, character, sampler.paperColour);
  assert.equal(canvases, count + 1, "El velo creó más de un lienzo");
  assert.equal(ctx.globalAlpha, alpha);
  console.log("OK ·", list.length, "modelos · 3 escalas, trazos, degradados, blancos, cambio de hoja y estabilidad");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
