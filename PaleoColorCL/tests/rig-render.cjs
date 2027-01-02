/**
 * Comprueba la cobertura de las articulaciones durante el movimiento del visor.
 * Usa la misma dependencia de desarrollo que tests/texture.cjs.
 *     node tests/rig-render.cjs
 * Comparación opcional con la carpeta descomprimida de la versión anterior.
 *     node tests/rig-render.cjs /ruta/a/PaleoColorCL-v99
 */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createCanvas, Image, ImageData } = require("@napi-rs/canvas");

const root = path.resolve(__dirname, "..");
const previous = process.argv[2] && path.resolve(process.argv[2]);
const samples = 36;
const read = (base, file) => JSON.parse(readFileSync(path.resolve(base, file), "utf8"));
globalThis.document = { createElement: () => createCanvas(1, 1) };
Object.assign(globalThis, { Image, ImageData, window: {} });
globalThis.fetch = async (url) => ({ ok: true, json: async () => read(root, String(url).split("?")[0]) });

// Píxeles de cada pieza contiguos al torso en las máscaras originales.
// Descartamos muestras en el contorno externo para no medir el fondo de la lámina.
function joints(character) {
  const [width, height] = character.frame.texture;
  const ctx = createCanvas(width, height).getContext("2d");
  function alpha(mask) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(mask, 0, 0);
    return ctx.getImageData(0, 0, width, height).data;
  }
  const silhouette = alpha(character.silhouette);
  const body = alpha(character.masks.cuerpo);
  const edges = [1, -1, width, -width];
  const neighbors = [...edges, width - 1, width + 1, -width - 1, -width + 1];
  return character.parts.filter((part) => !part.anchor).map(({id}) => {
    const layer = alpha(character.masks[id]);
    const points = [];
    for (let i = width * 4; i < width * (height - 4); i++) {
      const a = 4 * i + 3;
      if (layer[a] < 128 || !edges.some((off) => body[a + off * 4] >= 128)) continue;
      const exterior = [1, 3].some((d) => neighbors.some((off) => silhouette[a + d * off * 4] < 128));
      if (!exterior) points.push([i % width + 0.5, Math.floor(i / width) + 0.5]);
    }
    return { id, points };
  });
}

function measure(animator, character, canvases, seams, viewport) {
  const { width, height } = viewport;
  const [w, h] = character.frame.texture;
  const pose = { center: [width / 2, height / 2], width: w, height: h, angle: 0,
    hideBubble: true, silent: true };
  const ctx = createCanvas(width, height).getContext("2d");
  const draw = ctx.drawImage.bind(ctx);
  const names = new Map(Object.entries(canvases).map(([name, canvas]) => [canvas, name]));
  const matrices = new Map();
  ctx.drawImage = (image, ...args) => {
    const name=names.get(image);
    // La pieza se puede componer de varias bandas. Ignorar los detalles
    // de los párpados, que no se usan para comprobar las articulaciones.
    if(name && (args.length===2 || (args[0]===args[4] && args[1]===args[5]))) {
      const [l,t,w,h]=args.length===2?[0,0,image.width,image.height]:args;
      if(!matrices.has(name))matrices.set(name,[]);
      matrices.get(name).push({l,t,w,h,m:ctx.getTransform()});
    }
    return draw(image, ...args);
  };
  // La sombra y el globo de diálogo no forman parte del animal.
  ctx.fill = ctx.stroke = ctx.fillText = () => {};

  let total = 0, holes = 0;
  animator.setCharacter(character);
  for (let frame = 0; frame < samples; frame++) {
    matrices.clear();
    ctx.clearRect(0, 0, width, height);
    const now = animator.startedAt + (frame / samples) * animator.animation.cycleMs;
    animator.render(ctx, canvases, pose, viewport, now);
    const data = ctx.getImageData(0, 0, width, height).data;
    // Durante el giro las máscaras se integran en una sola textura de volumen.
    if (!matrices.has("cuerpo") && animator.animation.turns && animator.animation.segments.some((seg,j,all)=>
        seg.turning && frame/samples>=(all[j-1]?.until||0) && frame/samples<seg.until)) {
      assert.ok(data.some((v,i)=>i%4===3 && v>128),character.id+" desapareció en el giro");
      continue;
    }
    for (const { id, points } of seams) {
      const bands=matrices.get(id), b=matrices.get("cuerpo")?.[0].m;
      assert.ok(bands && b, character.id + "/" + id + " no se dibujó");
      for (const [x, y] of points) {
        const a=bands.findLast(r=>x>=r.l&&x<r.l+r.w&&y>=r.t&&y<r.t+r.h)?.m;
        assert.ok(a,character.id+"/"+id+" sin cobertura de la pieza");
        // Trasladamos un punto de unión con las dos transformaciones. En la
        // posición media debería seguir habiendo color pese al movimiento.
        const sx = Math.floor(((a.a + b.a) * x + (a.c + b.c) * y + a.e + b.e) / 2);
        const sy = Math.floor(((a.b + b.b) * x + (a.d + b.d) * y + a.f + b.f) / 2);
        assert.ok(sx >= 0 && sy >= 0 && sx < width && sy < height, "Muestra fuera del lienzo");
        if (data[(sy * width + sx) * 4 + 3] < 128) holes++;
        total++;
      }
    }
  }
  assert.ok(total > 0, character.id + " sin muestras de unión");
  return { total, holes };
}

async function run() {
  const { loadCharacter } = await import("../js/characters.js");
  const { TextureSampler } = await import("../js/texture.js");
  const { CharacterAnimator } = await import("../js/animation.js");
  const animator = new CharacterAnimator();
  const sampler = new TextureSampler();
  const viewport = { width: 946, height: 686 };
  let old;
  if (previous) {
    const entry = pathToFileURL(path.resolve(previous, "js/animation.js"));
    const previousModule = await import(entry.href);
    old = new previousModule.CharacterAnimator();
  }

  let models = 0, total = 0, holes = 0, oldHoles = 0;
  for (const { id } of read(root, "assets/characters/index.json")) {
    // Orretherium tenía otra silueta en v99. Sólo se comprueba sin comparación.
    if (old && id === "orretheri") continue;
    const character = await loadCharacter(id);
    sampler.loadPreview(character, false);
    const seams = joints(character);
    const current = measure(animator, character, sampler.getParts(), seams, viewport);
    if (old) {
      const file = "assets/characters/" + id + ".json";
      assert.deepEqual(read(previous, file).parts, read(root, file).parts, id + " cambió de máscaras");
      // v99 empleaba la máscara original sin extender en cada pieza.
      const before = measure(old, character, character.masks, seams, viewport);
      assert.equal(current.total, before.total);
      oldHoles += before.holes;
    }
    models++;
    total += current.total;
    holes += current.holes;
    if (current.holes) console.warn(id + " con " + current.holes + " muestras de unión sin cubrir");
  }
  console.log(models + " modelos, " + samples + " instantes por ciclo, " + total + " puntos evaluados.");
  if (old) console.log("Sin cubrir en v99", oldHoles);
  console.log("Sin cubrir en la versión actual", holes);
  assert.equal(holes, 0);
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
