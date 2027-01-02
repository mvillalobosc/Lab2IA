/**
 * Seguimiento reproducible sin cámara, con el QR y las plantillas del proyecto.
 * Node 22.12+ (probado con 24.24) y npm install --no-save @napi-rs/canvas@0.1.100
 *   node tests/tracker.cjs
 *   node tests/tracker.cjs ../PaleoColorCL_v99
 * La ruta opcional permite comparar otra versión descomprimida de confianza.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createCanvas, loadImage, DOMPoint } = require("@napi-rs/canvas");

globalThis.document = { createElement: () => createCanvas(300, 150) };
const rad = (angle) => angle * Math.PI / 180;

function camera() {
  const video = createCanvas(1, 1);
  const ctx = video.getContext("2d", { willReadFrequently: true });
  return {
    video, ctx,
    resize(w, h) {
      if (video.videoWidth === w && video.videoHeight === h) return;
      video.videoWidth = video.width = w;
      video.videoHeight = video.height = h;
    },
    draw(sheet, scale, angle = 0, dx = 0, dy = 0, covers = []) {
      ctx.save();
      ctx.fillStyle = "#61584d";
      ctx.fillRect(0, 0, video.width, video.height);
      ctx.translate(video.width / 2 + dx, video.height / 2 + dy);
      ctx.rotate(rad(angle));
      ctx.scale(scale, scale);
      ctx.translate(-600, -852);
      ctx.drawImage(sheet, 0, 0);
      ctx.fillStyle = "#fff";
      for (const [x, y, r] of covers) ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      const matrix = ctx.getTransform();
      ctx.restore();
      return ([x, y]) => {
        const p = matrix.transformPoint(new DOMPoint(x, y));
        return [p.x, p.y];
      };
    },
  };
}

// Cámara de proyección perspectiva independiente del cálculo del tracker.
// Ruido determinista de ±6 niveles, con sombra en la mitad de los casos.
function project(cam, source, pitch, tilt, roll) {
  const { width, height } = cam.video;
  const out = cam.ctx.createImageData(width, height);
  const sx = Math.sin(rad(tilt)), cx = Math.cos(rad(tilt));
  const sy = Math.sin(rad(pitch)), cy = Math.cos(rad(pitch));
  const s = Math.sin(rad(roll)), c = Math.cos(rad(roll));
  const shadow = roll % 30 !== 0;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const u = i + 0.5 - width / 2, v = j + 0.5 - height / 2;
      const b = (v * c - u * s) / (cy * 0.39);
      const a = ((u * c + v * s) / 0.39 - b * sx * sy) / cx;
      const depth = 1 + (a * sx - b * cx * sy) / 2350;
      const x = a / depth + 600, y = b / depth + 852;
      const value = x >= 0 && x < 1200 && y >= 0 && y < 1704
        ? source[((y | 0) * 1200 + (x | 0)) * 4] : 90;
      const lighting = shadow ? (i + j * 0.3 < 400 ? 0.6 : 1) * (0.7 + 0.2 * j / height) : 1;
      const k = (j * width + i) * 4;
      out.data[k] = out.data[k + 1] = out.data[k + 2] = value * lighting + (i * 131 + j * 1213) % 13 - 6;
      out.data[k + 3] = 255;
    }
  }
  cam.ctx.putImageData(out, 0, 0);
  return ([x, y]) => {
    const u = x - 600, v = y - 852;
    const a = u * cx + sx * v * sy, b = v * cy;
    const f = 0.39 / (1 + (-u * sx + v * cx * sy) / 2350);
    return [width / 2 + f * (c * a - s * b), height / 2 + f * (s * a + c * b)];
  };
}

async function verify(directory, current) {
  const file = (relative) => path.join(directory, relative);
  const moduleOf = (name) => import(pathToFileURL(file("js/" + name + ".js")).href);
  const { APP_VERSION, CAPTURE, TEMPLATE, frameOf, framePagePoints } = await moduleOf("config");
  const { SheetTracker } = await moduleOf("tracker");
  const { isConvexQuad } = await moduleOf("geometry");
  const { renderSheet } = await moduleOf("template");
  const jsQR = require(file("js/vendor/jsQR.js"));
  let qrPixels = 0;
  globalThis.window = {
    qrcode: require(file("js/vendor/qrcode.js")),
    jsQR(data, w, h, options) {
      qrPixels += w * h;
      return jsQR(data, w, h, options);
    },
  };
  async function species(id) {
    const manifest = JSON.parse(fs.readFileSync(file("assets/characters/" + id + ".json"), "utf8"));
    const lineart = await loadImage(manifest.lineart);
    return { sheet: renderSheet({ ...manifest, lineart }).canvas, frame: frameOf(manifest.frame) };
  }
  const { sheet, frame } = await species("chilesau");
  const cam = camera();
  const reference = framePagePoints(frame);
  function error(geometry, projectPoint) {
    const distances = geometry.corners.map(([x, y], i) => {
      const [u, v] = projectPoint(reference[i]);
      return Math.hypot(x - u, y - v);
    });
    return Math.max(...distances);
  }

  const motion = { total: 0, visible: 0, verified: 0, sumError: 0 };
  for (const [w, h, scale] of [
    [1920, 1080, 0.53], [720, 1280, 0.5], [1080, 1920, 0.75], [480, 854, 0.35], [1280, 720, 0.18],
  ]) {
    cam.resize(w, h);
    const tracker = new SheetTracker(cam.video);
    for (let i = 0; i < 45; i++) {
      const map = cam.draw(sheet, scale, Math.sin(i * 0.24) * 10, Math.cos(i * 0.15) * 34, Math.sin(i * 0.3) * 10);
      const now = i * 66;
      tracker.update(now);
      const pose = tracker.getCharacterGeometry(now, frame);
      const capture = tracker.getCaptureGeometry
        ? tracker.getCaptureGeometry(now, frame) : tracker.lastMarkersSeen === now && pose;
      motion.total++;
      if (capture) motion.verified++;
      if (pose) {
        motion.visible++;
        motion.sumError += error(pose, map);
      }
    }
  }
  const pixels = qrPixels;
  cam.resize(720, 960);
  const source = sheet.getContext("2d").getImageData(0, 0, 1200, 1704).data;
  const scenes = { total: 0, found: 0, maxError: 0 };
  for (const [pitch, tilt] of [[0, 0], [20, 0], [0, 25], [-25, 0], [0, -35], [25, 35], [-25, 35]]) {
    for (let roll = 0; roll < 180; roll += 15) {
      const map = project(cam, source, pitch, tilt, roll);
      const tracker = new SheetTracker(cam.video);
      scenes.total++;
      for (let now = 0; now < 500; now += 125) {
        tracker.update(now);
        const pose = tracker.getCharacterGeometry(now, frame);
        if (!pose) continue;
        scenes.found++;
        scenes.maxError = Math.max(scenes.maxError, error(pose, map));
        break;
      }
    }
  }
  console.log("PaleoColor CL v" + APP_VERSION);
  console.log("Movimiento, fotogramas visibles", motion.visible + "/" + motion.total,
    "con lectura verificada", motion.verified, "promedio del error máximo por fotograma visible",
    (motion.sumError / motion.visible).toFixed(3), "px de video, píxeles enviados a jsQR", pixels);
  console.log("Perspectiva, escenas encontradas", scenes.found + "/" + scenes.total,
    "error máximo entre las encontradas", scenes.maxError.toFixed(3), "px de video");
  if (!current) return;

  assert.ok(motion.visible >= 220 && motion.verified >= 205, "Cobertura baja con movimiento");
  assert.ok(motion.sumError / motion.visible < 2, "Desalineación con movimiento");
  assert.ok(scenes.found >= 80 && scenes.maxError < 3, "Registro inestable en perspectiva");
  assert.equal(isConvexQuad([[0, 0], [1, 0], [2, 0], [0, 1]]), false);
  assert.equal(isConvexQuad([[0, 0], [1, 0], [1, Number.NaN], [0, 1]]), false);

  // La hoja está fija. Desplazar sólo las cuatro marcas 1 px de video en
  // sentidos alternos simula una localización ruidosa de sus centroides.
  const stationary = new SheetTracker(cam.video);
  const sample = { raw: 0, display: 0, count: 0 };
  for (let i = 0; i < 20; i++) {
    const map = cam.draw(sheet, 0.5);
    for (const point of TEMPLATE.markers) {
      const [x, y] = map(point);
      const size = TEMPLATE.markerSize / 2;
      cam.ctx.fillStyle = "#fff";
      cam.ctx.fillRect(x - 22, y - 22, 44, 44);
      cam.ctx.fillStyle = "#000";
      cam.ctx.fillRect(x - size / 2 + (i % 2 ? -1 : 1), y - size / 2, size, size);
    }
    const t = i * 66;
    stationary.update(t);
    const raw = stationary.getCaptureGeometry(t, frame);
    if (!raw || i < 4) continue;
    sample.raw += error(raw, map);
    sample.display += error(stationary.getCharacterGeometry(t, frame), map);
    sample.count++;
  }
  assert.ok(sample.count >= 12 && sample.display < 0.5 * sample.raw, "El filtro debe reducir el temblor");
  console.log("Marcas con perturbación de ±1 px, error máximo medio sin filtro",
    (sample.raw / sample.count).toFixed(3), "px y en pantalla", (sample.display / sample.count).toFixed(3), "px");

  const tracker = new SheetTracker(cam.video);
  cam.draw(sheet, 0.5);
  let now = 0;
  for (; now < 500; now += 125) {
    tracker.update(now);
    if (tracker.getCaptureGeometry(now, frame)) break;
  }
  assert.ok(now < 500, "Debe reconocer la hoja frontal");
  assert.equal(tracker.getCaptureGeometry(now + 1, frame), null, "Una pose anterior no puede capturar");
  const hide = TEMPLATE.markers.map(([x, y]) => [x, y, 48]);
  for (const cover of hide) {
    const fresh = new SheetTracker(cam.video);
    const map = cam.draw(sheet, 0.47, 6, 0, 0, [cover]);
    let result = null;
    for (let t = 0; t < 500; t += 125) {
      fresh.update(t);
      result = fresh.getCaptureGeometry(t, frame);
      if (result) break;
    }
    assert.equal(result?.mode, "qr-plus-three", "Recuperar el primer registro con una marca tapada");
    assert.equal(result.markerCount, 3);
    assert.equal(fresh.getMarkers().filter(Boolean).length, 3, "No presentar la cuarta marca como medida");
    assert.ok(error(result, map) < 3, "La marca extrapolada debe conservar la posición del dibujo");
  }
  console.log("OK · cuatro posiciones distintas de la esquina tapada, con QR visible");

  // Aun cuando el QR deja de verse, las marcas siguen a la cámara. La
  // posición puede actualizarse, pero el recorte conserva su última pintura.
  let worst = 0;
  for (let i = 1; i <= 18; i++) {
    const map = cam.draw(sheet, 0.50, Math.sin(i * 0.18) * 5, 20 * Math.sin(i * 0.28),
      10 * Math.cos(i * 0.25), [[600, 246, 146]]);
    tracker.update(now += 66);
    const pose = tracker.getCharacterGeometry(now, frame);
    assert.ok(pose, "Mantener el seguimiento al tapar el QR");
    assert.equal(tracker.getCaptureGeometry(now, frame), null, "Nunca cambiar la pintura sin QR");
    worst = Math.max(worst, error(pose, map));
  }
  assert.ok(worst < 2, "Seguir la hoja, sin congelar su posición anterior");
  console.log("QR oculto en 18 cuadros consecutivos, error máximo", worst.toFixed(3), "px de video");
  tracker.update(now += CAPTURE.qrHoldMs);
  assert.equal(tracker.getCharacterGeometry(now, frame), null, "No perpetuar una identidad sin QR");
  assert.equal(tracker.poseFreshness(now), 0);
  cam.draw(sheet, 0.5);
  tracker.update(now += 125);
  assert.ok(tracker.getCaptureGeometry(now, frame), "Recuperar el registro al destapar");
  cam.draw(sheet, 0.5, 0, 0, 0, hide.slice(0, 2));
  tracker.update(now += 66);
  assert.ok(tracker.getCharacterGeometry(now, frame), "Mantener la última posición durante un parpadeo");
  assert.equal(tracker.getCaptureGeometry(now, frame), null, "Dos esquinas no bastan para tomar el color");
  tracker.update(now += CAPTURE.markerHoldMaxMs + 1);
  assert.equal(tracker.getCharacterGeometry(now, frame), null, "Caducar la posición, sin aceptar una toma incompleta");
  const other = await species("arackar");
  tracker.sheetChanged = false;
  cam.draw(other.sheet, 0.5, 0, 0, 0, [[600, 246, 140]]);
  tracker.update(now += 125);
  assert.equal(tracker.getCaptureGeometry(now, frame), null, "No pintar la especie anterior con otra hoja sin código");
  cam.draw(other.sheet, 0.5, 0, 0, 0, hide.slice(0, 2));
  tracker.update(now += 125);
  assert.equal(tracker.characterId, "arackar", "Distinguir otra hoja en el mismo lugar");
  assert.equal(tracker.sheetChanged, true);
  assert.equal(tracker.getCharacterGeometry(now, other.frame), null, "No heredar la pose anterior");
  tracker.reset();
  assert.equal(tracker.characterId, null);
  assert.equal(tracker.isQrVisible(now), false);
  // Un código ajeno rodeado por marcas válidas no identifica un dibujo.
  const foreign = window.qrcode(1, "M");
  foreign.addData("otro:arackar");
  foreign.make();
  const ctx = other.sheet.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(480, 126, 240, 240);
  ctx.fillStyle = "#000";
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    if (foreign.isDark(y, x)) ctx.fillRect(480 + Math.round(x * 240 / 21), 126 + Math.round(y * 240 / 21), 12, 12);
  }
  cam.draw(other.sheet, 0.5);
  for (let attempt = 0; attempt < 4; attempt++) {
    tracker.update(now += 125);
    assert.equal(tracker.characterId, null, "Descartar un QR que no pertenece a la aplicación");
    assert.equal(tracker.getCaptureGeometry(now, other.frame), null);
  }
  console.log("OK · oclusión, recuperación, cambio de hoja, reinicio y geometría degenerada");
}

(async () => {
  if (process.argv[2]) await verify(path.resolve(process.argv[2]), false);
  await verify(path.resolve(__dirname, ".."), true);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
