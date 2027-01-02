/**
 * Node 22.12+ y npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
 * Ejecutar desde la raíz con node tests/photo.cjs
 * Usa archivos PNG/JPEG en memoria, el lector jsQR y los modelos de la aplicación.
 */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createCanvas, loadImage, Image, ImageData } = require("@napi-rs/canvas");

globalThis.document = { createElement: () => createCanvas(1, 1) };
Object.assign(globalThis, { Image, ImageData });
globalThis.window = {
  qrcode: require("../js/vendor/qrcode.js"),
  jsQR: require("../js/vendor/jsQR.js"),
  PALEO_ASSETS: {},
};
globalThis.fetch = () => { throw new Error("La prueba es local"); };
globalThis.createImageBitmap = async (file, options) => {
  assert.equal(options.imageOrientation, "from-image");
  return loadImage(Buffer.from(await file.arrayBuffer()));
};

function photo(sheet, angle, scale, type) {
  const horizontal = angle % 180 !== 0;
  const w = Math.round((horizontal ? sheet.height : sheet.width) * scale);
  const h = Math.round((horizontal ? sheet.width : sheet.height) * scale);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle * Math.PI / 180);
  ctx.drawImage(sheet, -sheet.width * scale / 2, -sheet.height * scale / 2, sheet.width * scale, sheet.height * scale);
  return new Blob([canvas.toBuffer(type)], { type });
}

async function main() {
  const { loadCharacter } = await import("../js/characters.js");
  const { renderSheet } = await import("../js/template.js");
  const { scanPhoto, manualPhoto, suggestCorners } = await import("../js/photo.js");
  const path = "assets/characters/stegouros.json";
  window.PALEO_ASSETS[path] = readFileSync(resolve(__dirname, "..", path), "utf8");
  const model = await loadCharacter("stegouros");
  const sheet = renderSheet({ ...model, frame: model.frameId }).canvas;
  const [w, h] = model.frame.texture;
  const [x0, y0, x1, y1] = model.frame.rect;
  const paint = createCanvas(w, h);
  const brush = paint.getContext("2d");
  brush.drawImage(model.silhouette, 0, 0, w, h);
  brush.globalCompositeOperation = "source-in";
  const gradient = brush.createLinearGradient(0, 0, w, 0);
  gradient.addColorStop(0.4999, "#f53527");
  gradient.addColorStop(0.5001, "#2086fa");
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, w, h);
  const ctx = sheet.getContext("2d");
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(paint, x0, y0, x1 - x0, y1 - y0);
  ctx.globalCompositeOperation = "source-over";
  for (const angle of [0, 90, 180, 270]) {
    const file = photo(sheet, angle, angle ? 0.66 : 1.4, angle ? "image/jpeg" : "image/png");
    const { character, sampler } = await scanPhoto(file);
    assert.equal(character.id, model.id);
    assert.ok(sampler.ready && sampler.getParts());
    assert.equal(Object.keys(sampler.getParts()).length, model.parts.length);
    const rgba = sampler.sourceContext.getImageData(0, 0, w, h).data;
    let red = 0, blue = 0, reversed = 0;
    for (let p = 0; p < w * h; p++) {
      const i = p * 4;
      if (rgba[i + 3] < 220) continue;
      const delta = rgba[i] - rgba[i + 2];
      if (p % w < w / 2 && delta > 80) red++;
      else if (p % w >= w / 2 && delta < -80) blue++;
      else if (Math.abs(delta) > 80) reversed++;
    }
    assert.ok(red > 1000 && blue > 1000 && reversed < 200, "Las dos zonas deben conservar su color y posición");
  }
  const test = async (message) => assert.rejects(scanPhoto(photo(sheet, 0, 0.6, "image/png")), { message });
  ctx.fillStyle = "white";
  ctx.fillRect(70, 440, 90, 90);
  const partial = await scanPhoto(photo(sheet,0,0.6,"image/png"), {keepPhoto:true});
  assert.equal(partial.character.id,model.id);
  assert.ok(partial.photo.canvas.width>1);
  const automaticCorners = suggestCorners(partial.photo,model,"frame");
  const retouched = await manualPhoto(partial.photo,model.id,automaticCorners,"frame");
  assert.ok(retouched.sampler.ready);
  await assert.rejects(manualPhoto(partial.photo,model.id,[[0,0],[0,0],[0,0],[0,0]]),{message:"photoMarkers"});

  ctx.fillStyle = "#000";
  ctx.fillRect(81,453,67,67);
  ctx.fillStyle = "white";
  ctx.fillRect(420, 90, 380, 350);
  const noCode = await scanPhoto(photo(sheet,90,0.59,"image/jpeg"),{keepPhoto:true});
  assert.equal(noCode.character.id,model.id);
  assert.equal(noCode.photo.markers.length,4);
  const markerEdit = await manualPhoto(noCode.photo,model.id,suggestCorners(noCode.photo,model,"markers"),"markers");
  assert.ok(markerEdit.sampler.ready);
  const cropped = createCanvas(x1-x0,y1-y0);
  cropped.getContext("2d").drawImage(sheet,-x0,-y0);
  const bare = await scanPhoto(photo(cropped,270,0.6,"image/jpeg"));
  assert.equal(bare.character.id,model.id);
  assert.equal(bare.photo,undefined);
  assert.ok(bare.sampler.ready && bare.sampler.quality.colouredPixels>10000);
  ctx.fillRect(0,0,sheet.width,sheet.height);
  await assert.rejects(scanPhoto(photo(sheet,0,0.4,"image/png")),error => {
    assert.equal(error.message,"photoMissingQR");
    assert.ok(error.photo.canvas.width>1);
    assert.equal(error.photo.id,null);
    return true;
  });
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  await test("photoLighting");
  await assert.rejects(scanPhoto(new Blob(["texto"], { type: "text/plain" })), { message: "photoInvalid" });
  console.log("OK · Foto en cuatro orientaciones, dos colores, recuperación sin QR, recorte, ajuste manual y errores controlados");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
