/**
 * Regenera la huella de las plantillas a partir de sus trazos originales.
 * Desde la raíz: node tools/contours.cjs (mismas dependencias que tests/photo.cjs).
 */
const {readFileSync, writeFileSync} = require("node:fs");
const {createCanvas, Image} = require("@napi-rs/canvas");
const catalog = require("../assets/characters/index.json");
globalThis.document = {createElement: () => createCanvas(1, 1)};
globalThis.Image = Image;
globalThis.window = {PALEO_ASSETS: {}};

// Elegir puntos separados en todo el perímetro, incluso en los extremos.
function distributed(points, count) {
  for (const p of points) p.distance = Infinity;
  const kept = [];
  let chosen = points[0];
  while (kept.length < count && chosen.distance > 0) {
    kept.push(chosen);
    let best = 0;
    const {x, y} = chosen;
    for (const p of points) {
      p.distance = Math.min(p.distance, (p.x-x)**2 + (p.y-y)**2);
      if (p.distance > best) { best = p.distance; chosen = p; }
    }
  }
  return kept;
}

function fingerprint(model) {
  const [w, h] = model.frame.texture;
  const ctx = createCanvas(w, h).getContext("2d");
  ctx.drawImage(model.silhouette, 0, 0);
  const shape = ctx.getImageData(0, 0, w, h).data;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(model.lineart, 0, 0);
  const ink = ctx.getImageData(0, 0, w, h).data;
  const steps = Array.from({length: 8}, (_, i) => [Math.cos(i*Math.PI/4), Math.sin(i*Math.PI/4)]);
  const outer = [], inner = [];
  for (let y = 9; y < h-9; y++) for (let x = 9; x < w-9; x++) {
    const p = (y*w+x)*4;
    if (ink[p] > 90) continue;
    let best = 0, dir = -1;
    for (let k = 0; k < steps.length; k++) {
      const [dx, dy] = steps[k];
      const at = d => p + 4 * (Math.round(d*dx) + w*Math.round(d*dy));
      if (ink[at(8)] < 245 || ink[at(5)] < 230 || ink[at(3)] < 170) continue;
      const outside = shape[at(5)+3] < 30 && shape[at(-3)+3] > 200;
      const score = (outside ? 900 : 0) + ink[at(2)] + ink[at(-2)] + ink[at(3)] - ink[p];
      if (score > best) { best = score; dir = k; }
    }
    if (dir >= 0) (best >= 900 ? outer : inner).push({x, y, dir});
  }
  const points = distributed(outer, 120).concat(distributed(inner, 40));
  const packed = Buffer.alloc(points.length*3);
  points.forEach(({x,y,dir}, i) => packed.writeUIntLE(x + (y<<10) + (dir<<19), 3*i, 3));
  const {x0, y0, x1, y1} = model.content;
  if (points.length !== 160) throw Error(model.id);
  return [model.id, model.frameId, [x0,y0,x1,y1], packed.toString("base64")];
}

(async () => {
  const {loadCharacter} = await import("../js/characters.js");
  const rows = [];
  for (const {id} of catalog) {
    const path = "assets/characters/" + id + ".json";
    window.PALEO_ASSETS[path] = readFileSync(path, "utf8");
    rows.push(JSON.stringify(fingerprint(await loadCharacter(id))));
  }
  writeFileSync("js/contours.js", "// Generado por tools/contours.cjs. Solo coordenadas de las plantillas, sin fotografías.\nexport const CONTOURS = [\n  " + rows.join(",\n  ") + "\n];\n");
})();
