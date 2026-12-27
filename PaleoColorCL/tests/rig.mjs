// Desde la raíz del proyecto con Node 22.7 o posterior, ejecutar node tests/rig.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prepareRig, transformFor, segmentAt, gaitAt, MOTION_NAMES } from "../js/rig.js";
import { PROFILES } from "../js/motion-profiles.js";

const read = (id) => JSON.parse(readFileSync(new URL("../assets/characters/" + id + ".json", import.meta.url)));
const catalog = read("index");
const tau = 2 * Math.PI;
let models = 0, poses = 0, maxSeparation = 0;

function poseAt(rig, time) {
  const { animation, parts, nativeFacing, wavePartId } = rig;
  const t = time % 1;
  const segment = segmentAt(animation, t);
  const gait = gaitAt(animation, segment, time);
  const progress = segment.progress;
  const distance = (segment.toX ?? 0) - (segment.fromX ?? 0);
  const step = progress * (progress - 1);
  const context = {
    ...segment,
    style: animation.style,
    swims: animation.swims,
    flies: animation.flies,
    nativeFacing,
    bodyPivot: parts.find((part) => part.anchor).pivot,
    waveProgress: progress,
    segmentProgress: progress,
    velocity: nativeFacing * distance * 30 * step ** 2 / segment.duration,
    acceleration: nativeFacing * distance * 60 * step * (2 * progress - 1) / segment.duration ** 2,
    direction: nativeFacing * (segment.direction ?? 1),
    motionWeight: segment.walking ? Math.sin(progress * Math.PI) ** 1.25 : 0,
  };
  return parts.map((p) => transformFor(p, t, gait, { ...context, isWavePart: p.id === wavePartId }));
}

function point(part, pose, x, y) {
  const [px, py] = part.pivot;
  const dx = (x - px) * pose.scaleX, dy = (y - py) * pose.scaleY;
  const cos = Math.cos(pose.angle), sin = Math.sin(pose.angle);
  return [px + pose.dx + dx * cos - dy * sin, py + pose.dy + dy * cos + dx * sin];
}

for (const { id } of catalog) {
  const manifest = read(id);
  const raw = JSON.stringify(manifest.parts);
  const rig = prepareRig(manifest);
  const { parts, animation } = rig;
  const body = parts.findIndex((p) => p.anchor);
  const profile = PROFILES[id];
  assert.ok(profile, "Falta el perfil de " + id);
  assert.equal(JSON.stringify(manifest.parts), raw, id + " alteró el manifiesto");
  assert.ok(parts.every((p) => MOTION_NAMES.includes(p.motion)), id);
  assert.equal(parts.length, manifest.parts.length - Number(id === "orretheri"), id);
  for (const p of manifest.parts) if (!p.anchor) assert.ok(profile.joints[p.id], id + "/" + p.id);
  if (rig.wavePartId) assert.equal(parts.find((p) => p.id === rig.wavePartId).role, "brazo", id);
  if (id === "stegouros") assert.equal(parts.filter((p) => p.role === "pata").length, 4);
  if (id === "domeykod") assert.equal(parts.filter((p) => p.role === "ala").length, 2);
  if (id === "megalodon") assert.equal(parts.find((p) => p.id === "cabeza-1").role, "caudal");

  const initial = poseAt(rig, 0);
  const end = poseAt(rig, 1 - 1e-10);
  for (const [index, pose] of initial.entries()) {
    for (const field of ["angle", "dx", "dy", "scaleX", "scaleY"]) {
      assert.ok(Math.abs(pose[field] - (field.startsWith("scale") ? 1 : 0)) < 1e-7, id + " al inicio");
      assert.ok(Math.abs(pose[field] - end[index][field]) < 1e-4, id + " al cerrar el ciclo " + parts[index].id + " " + field + " " + end[index][field]);
    }
  }
  let previous = 0, maxAngle = 0;
  for (let step = 0; step <= 480; step++) {
    const t = step / 480;
    const segment = segmentAt(animation, t % 1);
    const gait = gaitAt(animation, segment, t);
    assert.ok(gait >= previous - 1e-8, id + " retrocede de fase");
    if (segment.walking) assert.ok(gait > previous || !step, id + " se desliza");
    previous = gait;
    const posesNow = poseAt(rig, t);
    for (const [index, pose] of posesNow.entries()) {
      assert.ok(Object.values(pose).every(Number.isFinite), id + " con valores no finitos");
      assert.ok(pose.scaleX > 0.8 && pose.scaleY > 0.8, id + " se aplasta");
      maxAngle = Math.max(maxAngle, Math.abs(pose.angle));
      if (index === body) continue;
      const part = parts[index];
      for (let i = 0; i < 8; i++) {
        const x = part.pivot[0] + part.radius * Math.cos(i * tau / 8);
        const y = part.pivot[1] + part.radius * Math.sin(i * tau / 8);
        const [x1, y1] = point(parts[body], posesNow[body], x, y);
        const [x2, y2] = point(part, pose, x, y);
        const separation = Math.hypot(x1 - x2, y1 - y2);
        assert.ok(separation < 8.2, id + "/" + part.id + " separación " + separation);
        maxSeparation = Math.max(maxSeparation, separation);
      }
    }
    poses++;
  }
  assert.ok(maxAngle > 0.04, id + " inmóvil");
  models++;
}
const extra = prepareRig({ id: "nuevo", animation: "camina", parts: [
  { id: "cuerpo", anchor: true, pivot: [30, 35], motion: "respira" },
  { id: "cabeza", pivot: [10, 25], motion: "cabeceo" },
] });
assert.equal(extra.nativeFacing, -1);
console.log(models + " modelos, " + poses + " poses. Separación máxima en radio de unión " + maxSeparation.toFixed(2) + " px.");
