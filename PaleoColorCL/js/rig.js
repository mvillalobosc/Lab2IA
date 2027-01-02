import { PROFILES } from "./motion-profiles.js?v=106";

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function smoother(value) {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function waveEase(progress) {
  return Math.sin(smoother(progress) * Math.PI);
}

function greeting(p) {
  return p.waving ? waveEase(p.waveProgress) : 0;
}

// La respiración se aplica a TODAS las articulaciones. Antes el cuerpo cambiaba de
// tamaño mientras los puntos de inserción de las patas permanecían en el aire.
function breath(t, gait, p) {
  const amount = p.breathAmount ?? 0.012;
  const inhale = Math.sin(t * TAU) * 0.8 + Math.sin(t * TAU * 2) * 0.2;
  const brace = p.motionWeight * Math.pow(Math.cos(gait), 2) * 0.26;
  const stretch = amount * (inhale - brace);
  return { scaleX: 1 - 0.42 * stretch, scaleY: 1 + stretch };
}

/** Movimientos locales en torno al pivote de la máscara, en radianes y píxeles. */
export const MOTIONS = {
  fija: () => ({}),
  respira: (t, gait, p) => breath(t, gait, { ...p, breathAmount: p.amount }),

  pendulo: (t, gait, p) => {
    const phase = gait + p.phase * TAU;
    // En el apoyo el pie viaja hacia atrás. Durante el retorno se levanta poco a poco.
    // Las patas no se levantan para saludar si el animal se sostiene en ellas.
    const swing = Math.sin(phase) * 0.91 + Math.sin(phase * 3) * 0.09;
    const lift = Math.max(0, -Math.cos(phase)) ** 2 * p.motionWeight;
    const step = p.style === "heavy" ? 0.86 : p.style === "scurry" ? 1.16 : 1;
    const angle = p.amount * step * swing * p.motionWeight;
    if (p.role === "brazo") {
      const hello = p.isWavePart ? greeting(p) : 0;
      const wave = 0.28 + 0.07 * Math.sin(3 * TAU * p.waveProgress);
      return { angle: p.nativeFacing * (angle * 0.7 - hello * wave) };
    }
    return {
      angle: p.nativeFacing * angle,
      dy: -2.1 * lift,
      scaleY: 1 - (p.style === "heavy" ? 0.025 : 0.047) * lift,
    };
  },

  // Impulso breve y planeo. El par de alas bate en el mismo sentido, con desfase
  // leve de la punta lejana. Los pies del pterosaurio sólo acompañan el balanceo.
  ala: (t, gait, p) => {
    const beat = Math.sin(gait) + 0.16 * Math.sin(2 * gait);
    const power = 0.68 + p.motionWeight * 0.32;
    if (p.role === "pie") return { angle: 0.07 * beat * power };
    return {
      angle: -p.nativeFacing * power * 0.135 * (beat + p.phase * Math.sin(2 * gait)),
      scaleY: 1 - power * 0.026 * (1 - Math.cos(gait)),
    };
  },

  aleta: (t, gait, p) => {
    const phase = gait + p.phase * TAU - (p.delay ?? 0) * p.motionWeight;
    if (p.role === "aletaLateral") {
      const flap = 0.1 * Math.sin(phase) * p.motionWeight + 0.29 * greeting(p);
      return { angle: -p.side * flap };
    }
    const paddle = Math.sin(phase) * 0.84 + Math.sin(phase * 2) * 0.16;
    // En el agua la aleta estabiliza aun cuando cesa la propulsión.
    const power = 0.36 + 0.64 * p.motionWeight;
    return {
      angle: p.nativeFacing * 0.28 * power * paddle,
      scaleY: 1 - 0.035 * power * Math.sin(phase) ** 2,
    };
  },

  arrastre: (t, gait, p) => {
    if (p.swims) {
      // En los tiburones la cola se ve de perfil. El batido lateral acorta su
      // proyección. En los cetáceos domina el impulso vertical.
      const power = 0.5 + 0.5 * p.motionWeight;
      const pulse = Math.sin(gait) * 0.84 - Math.sin(gait * 2) * 0.16;
      if (p.role === "caudal") {
        return {
          angle: 0.042 * pulse * power,
          scaleX: 1 - 0.058 * power * Math.sin(gait) ** 2,
        };
      }
      return { angle: p.nativeFacing * 0.15 * power * pulse };
    }
    const momentum = p.direction * (p.acceleration * 0.006 + p.velocity * 0.012);
    const drift = Math.sin(t * TAU * 2) * 0.35 + Math.sin(t * TAU) * 0.22;
    const swing = Math.sin(gait) * 0.27 * p.motionWeight;
    const response = drift + swing - 0.47 * Math.tanh(momentum);
    if (p.role === "mazo") {
      // Esta cola cuelga por debajo de los pies, por eso el barrido principal sube.
      return { angle: p.nativeFacing * (0.068 * (1 - Math.cos(t * TAU * 2)) + 0.03 * swing) };
    }
    return { angle: p.nativeFacing * p.amount * response };
  },

  cabeceo: (t, gait, p) => {
    const hello = greeting(p);
    const look = p.looking ? waveEase(p.segmentProgress) : 0;
    const nod = Math.sin(p.waveProgress * 2 * TAU) * hello;
    const bob = Math.sin(gait * (p.swims ? 1 : 2)) * p.motionWeight;
    const drift = Math.sin(t * TAU * 2);
    const turn = p.role === "cuello" ? 0.46 : 1;
    return {
      angle: -p.nativeFacing * (0.022 * drift + 0.026 * bob * turn
        + 0.056 * hello + 0.032 * nod + 0.064 * look),
      dy: -0.8 * hello,
    };
  },

  gesto: (t, gait, p) => {
    const hello = greeting(p);
    const wiggle = Math.sin(2 * TAU * p.waveProgress) * hello;
    switch (p.role) {
      case "oreja":
        return { angle: p.side * (0.05 * Math.sin(t * TAU * 3) + 0.18 * wiggle) };
      case "mandibula":
        return { angle: p.nativeFacing * (0.14 * hello + 0.08 * wiggle) };
      case "hocico":
        return { angle: -p.nativeFacing * (0.028 * hello + 0.018 * wiggle) };
      case "pico":
        return { angle: p.nativeFacing * (0.06 * hello + 0.019 * wiggle) };
      case "defensa":
        return { angle: Math.sin(gait) * 0.024 * p.motionWeight };
      default:
        return {};
    }
  },

  // Compatibilidad con manifiestos que declaran un saludo explícito.
  saluda: (t, gait, p) => ({
    angle: -p.nativeFacing * p.amount * greeting(p) * (1.75 + 0.18 * Math.sin(p.waveProgress * TAU * 4)),
  }),
};

export const MOTION_NAMES = Object.keys(MOTIONS);

/**
 * Coreografías. `fromX`, `toX` y `holdX` mantienen la trayectoria continua: cada ciclo nace
 * exactamente donde terminó el anterior y ya no hay saltos laterales entre caminar, detenerse
 * y girar.
 */
export const ANIMATIONS = {
  correteo: {
    style: "scurry",
    cycleMs: 6200,
    travel: 0.43,
    turns: true,
    gaitPerCycle: 12,
    bounce: 0.62,
    segments: [
      { name: "correDerecha", until: 0.16, walking: true, direction: 1, fromX: 0, toX: 1 },
      { name: "husmea", until: 0.30, waving: true, looking: true, direction: 1, holdX: 1 },
      { name: "giraIzquierda", until: 0.37, turning: true, from: 1, to: -1, holdX: 1 },
      { name: "correIzquierda", until: 0.63, walking: true, direction: -1, fromX: 1, toX: -1 },
      { name: "husmea2", until: 0.79, waving: true, looking: true, direction: -1, holdX: -1 },
      { name: "giraDerecha", until: 0.86, turning: true, from: -1, to: 1, holdX: -1 },
      { name: "vuelveCentro", until: 1, walking: true, direction: 1, fromX: -1, toX: 0 },
    ],
  },

  nada: {
    style: "swim",
    cycleMs: 9800,
    travel: 0.46,
    turns: true,
    gaitPerCycle: 5,
    bounce: 0.3,
    swims: true,
    segments: [
      { name: "nadaDerecha", until: 0.22, walking: true, direction: 1, fromX: 0, toX: 1 },
      { name: "canta", until: 0.34, waving: true, direction: 1, holdX: 1 },
      { name: "giraIzquierda", until: 0.41, turning: true, from: 1, to: -1, holdX: 1 },
      { name: "nadaIzquierda", until: 0.68, walking: true, direction: -1, fromX: 1, toX: -1 },
      { name: "cantaIzquierda", until: 0.79, waving: true, direction: -1, holdX: -1 },
      { name: "giraDerecha", until: 0.86, turning: true, from: -1, to: 1, holdX: -1 },
      { name: "vuelveCentro", until: 1, walking: true, direction: 1, fromX: -1, toX: 0 },
    ],
  },

  vuela: {
    style: "fly",
    cycleMs: 8400,
    travel: 0.5,
    turns: true,
    gaitPerCycle: 8,
    bounce: 1.9,
    flies: true,
    segments: [
      { name: "vuelaDerecha", until: 0.22, walking: true, direction: 1, fromX: 0, toX: 1 },
      { name: "chilla", until: 0.33, waving: true, direction: 1, holdX: 1 },
      { name: "giraIzquierda", until: 0.40, turning: true, from: 1, to: -1, holdX: 1 },
      { name: "vuelaIzquierda", until: 0.69, walking: true, direction: -1, fromX: 1, toX: -1 },
      { name: "chillaIzquierda", until: 0.79, waving: true, direction: -1, holdX: -1 },
      { name: "giraDerecha", until: 0.86, turning: true, from: -1, to: 1, holdX: -1 },
      { name: "vuelveCentro", until: 1, walking: true, direction: 1, fromX: -1, toX: 0 },
    ],
  },

  alzada: {
    style: "rear",
    cycleMs: 9600,
    travel: 0.46,
    turns: true,
    gaitPerCycle: 6,
    bounce: 0.72,
    rearEvery: 2,
    segments: [
      { name: "vaDerecha", until: 0.22, walking: true, direction: 1, fromX: 0, toX: 0.86 },
      { name: "seAlza", until: 0.42, rearing: true, waving: true, direction: 1, holdX: 0.86 },
      { name: "giraIzquierda", until: 0.49, turning: true, from: 1, to: -1, holdX: 0.86 },
      { name: "vaIzquierda", until: 0.76, walking: true, direction: -1, fromX: 0.86, toX: -0.86 },
      { name: "gruneIzquierda", until: 0.86, waving: true, direction: -1, holdX: -0.86 },
      { name: "giraDerecha", until: 0.92, turning: true, from: -1, to: 1, holdX: -0.86 },
      { name: "vuelveCentro", until: 1, walking: true, direction: 1, fromX: -0.86, toX: 0 },
    ],
  },

  parada: {
    style: "idle",
    cycleMs: 6200,
    travel: 0,
    turns: false,
    gaitPerCycle: 1,
    bounce: 0.28,
    segments: [
      { name: "quieto", until: 0.45, direction: 1, holdX: 0 },
      { name: "observa", until: 0.68, looking: true, direction: 1, holdX: 0 },
      { name: "saludo", until: 0.87, waving: true, direction: 1, holdX: 0 },
      { name: "quieto2", until: 1, direction: 1, holdX: 0 },
    ],
  },

  camina: {
    style: "walk",
    cycleMs: 7600,
    travel: 0.5,
    turns: true,
    gaitPerCycle: 6,
    bounce: 0.82,
    segments: [
      { name: "vaDerecha", until: 0.24, walking: true, direction: 1, fromX: 0, toX: 1 },
      { name: "saludaDerecha", until: 0.35, waving: true, direction: 1, holdX: 1 },
      { name: "giraIzquierda", until: 0.42, turning: true, from: 1, to: -1, holdX: 1 },
      { name: "vaIzquierda", until: 0.72, walking: true, direction: -1, fromX: 1, toX: -1 },
      { name: "saludaIzquierda", until: 0.82, waving: true, direction: -1, holdX: -1 },
      { name: "giraDerecha", until: 0.89, turning: true, from: -1, to: 1, holdX: -1 },
      { name: "vuelveCentro", until: 1, walking: true, direction: 1, fromX: -1, toX: 0 },
    ],
  },

  desfile: {
    style: "heavy",
    cycleMs: 8600,
    travel: 0.53,
    turns: true,
    gaitPerCycle: 5,
    bounce: 0.58,
    segments: [
      { name: "vaDerecha", until: 0.23, walking: true, direction: 1, fromX: 0, toX: 0.9 },
      { name: "rugeDerecha", until: 0.35, waving: true, direction: 1, holdX: 0.9 },
      { name: "giraIzquierda", until: 0.43, turning: true, from: 1, to: -1, holdX: 0.9 },
      { name: "vaIzquierda", until: 0.72, walking: true, direction: -1, fromX: 0.9, toX: -0.9 },
      { name: "rugeIzquierda", until: 0.83, waving: true, direction: -1, holdX: -0.9 },
      { name: "giraDerecha", until: 0.91, turning: true, from: -1, to: 1, holdX: -0.9 },
      { name: "vuelveCentro", until: 1, walking: true, direction: 1, fromX: -0.9, toX: 0 },
    ],
  },
};

export const ANIMATION_NAMES = Object.keys(ANIMATIONS);

export function animationOf(id) {
  return Object.prototype.hasOwnProperty.call(ANIMATIONS, id) ? ANIMATIONS[id] : ANIMATIONS.parada;
}

/** Segmento activo y su avance interno. */
export function segmentAt(animation, t) {
  let start = 0;
  for (const segment of animation.segments) {
    if (t < segment.until) {
      const duration = Math.max(1e-6, segment.until - start);
      return {
        ...segment,
        start,
        duration,
        progress: clamp01((t - start) / duration),
      };
    }
    start = segment.until;
  }
  const last = animation.segments[animation.segments.length - 1];
  return { ...last, start, duration: 1e-6, progress: 1 };
}

const ROLE_MOTION = {
  pata: "pendulo", brazo: "pendulo", aleta: "aleta", aletaLateral: "aleta",
  ala: "ala", pie: "ala", cuello: "cabeceo", cabeza: "cabeceo",
  cola: "arrastre", mazo: "arrastre", caudal: "arrastre", asta: "fija", dorsal: "fija",
  oreja: "gesto", mandibula: "gesto", hocico: "gesto", defensa: "gesto", pico: "gesto", fija: "fija",
};

function findFacing(parts, body) {
  const head = parts.find((part) => part.id.startsWith("cabeza"));
  if (head) return head.pivot[0] < body.pivot[0] ? -1 : 1;
  const tail = parts.find((part) => part.id.startsWith("cola"));
  return tail && tail.pivot[0] > body.pivot[0] ? -1 : 1;
}

/**
 * Sólo al cambiar de lámina. Cada recorte conserva su id y su textura, pero se
 * mueve por su función visual. Por ejemplo, en Stegouros "pata-2" es la cola.
 * El personaje original queda intacto para el editor, la impresión y la caché.
 */
export function prepareRig(character) {
  const profile = Object.prototype.hasOwnProperty.call(PROFILES, character.id)
    ? PROFILES[character.id] : null;
  const body = character.parts.find((part) => part.anchor) ?? character.parts[0];
  const nativeFacing = profile?.facing ?? findFacing(character.parts, body);
  const base = animationOf(profile?.animation ?? character.animation);
  const travel = profile?.travelScale ?? 1;
  const segments = base.segments.map((original) => {
    const segment = { ...original };
    for (const field of ["fromX", "toX", "holdX"]) {
      if (Number.isFinite(segment[field])) segment[field] *= travel;
    }
    return segment;
  });
  const animation = { ...base, segments, cycleMs: profile?.cycleMs ?? base.cycleMs };
  const groundY = profile?.groundY ?? character.groundY;
  const parts = [];
  for (const original of character.parts) {
    const spec = profile?.joints[original.id];
    if (spec?.[0] === "omitida") continue;
    const part = { ...original, pivot: original.pivot.slice() };
    if (spec) {
      const [role, radius] = spec;
      part.role = role;
      part.radius = radius;
      part.motion = ROLE_MOTION[role];
      part.breathAmount = body.motion === "respira" ? body.amount : 0;
      part.side = part.pivot[0] < body.pivot[0] ? -1 : 1;
      if (role === "cola") part.amount = 0.15;
      if (role === "brazo" || role === "pata") part.amount = original.motion === "pendulo"
        ? original.amount : 0.13;
    }
    parts.push(part);
  }

  const frontFirst = (a, b) => nativeFacing * (b.pivot[0] - a.pivot[0]);
  const legs = parts.filter((p) => p.role === "pata").sort(frontFirst);
  const flippers = parts.filter((p) => p.role === "aleta").sort(frontFirst);
  const arms = parts.filter((p) => p.role === "brazo").sort(frontFirst);
  const wings = parts.filter((p) => p.role === "ala").sort(frontFirst);
  // En cuatro apoyos se alternan pares diagonales. Con dos, uno avanza
  // mientras el otro impulsa. Las aletas posteriores siguen a las anteriores.
  legs.forEach((p, i) => { p.phase = legs.length === 4 ? [0, 0.5, 0.5, 0][i] : (i % 2) * 0.5; });
  arms.forEach((p, i) => { p.phase = (1 - i % 2) * 0.5; });
  flippers.forEach((p, i) => {
    p.phase = (i % 2) * 0.5;
    p.delay = Math.floor(i / 2) * 0.12 * TAU;
  });
  wings.forEach((p, i) => { p.phase = i * 0.065; });
  const wavePartId = arms[0]?.id ?? parts.find((p) => p.motion === "saluda")?.id ?? null;
  return { parts, nativeFacing, wavePartId, animation, groundY };
}

/**
 * Sincroniza el paso con la trayectoria. En cada tramo se integra el avance
 * suavizado, conservando algo de ritmo antes de parar. Al girar, la fase se
 * detiene. Nado y vuelo conservan una oscilación continua, incluso en las pausas.
 */
export function gaitAt(animation, segment, cyclePosition) {
  if (animation.swims || animation.flies || !animation.turns) {
    return cyclePosition * animation.gaitPerCycle * TAU;
  }
  const count = animation.gaitPerCycle;
  const strides = Math.floor(cyclePosition) * count;
  const first = Math.round(count * 0.3);
  const middle = Math.floor(count * 0.5);
  const last = count - first - middle;
  const progress = 0.58 * segment.progress + 0.42 * smoother(segment.progress);
  let phase = 0;
  let index = 0;
  for (const step of animation.segments) {
    if (step.walking) {
      const turns = index === 0 ? first : index === 1 ? middle : last;
      phase += turns * (step.name === segment.name ? progress : 1);
      index += 1;
    }
    if (step.name === segment.name) break;
  }
  return (strides + phase) * TAU;
}

/** Combina la respiración del torso y el movimiento propio de cada recorte. */
export function transformFor(part, t, gait, context = {}) {
  const p = {
    amount: Number.isFinite(part.amount) ? part.amount : 0.1,
    phase: Number.isFinite(part.phase) ? part.phase : 0,
    role: part.role, side: part.side, delay: part.delay, breathAmount: part.breathAmount,
    nativeFacing: 1, direction: 1, velocity: 0, acceleration: 0,
    motionWeight: context.walking ? 1 : 0, segmentProgress: 0, waveProgress: 0,
    ...context,
  };
  const motion = MOTIONS[part.motion] ?? MOTIONS.fija;
  const move = { angle: 0, dx: 0, dy: 0, scaleX: 1, scaleY: 1, ...motion(t, gait, p) };
  if (!part.radius) return move;

  // Acentos de cada gesto sobre el ritmo de base. Se aplican antes de
  // limitar el arco a la superficie que realmente solapan las dos máscaras.
  const direction = p.nativeFacing;
  const drive = p.drive || 0;
  const bend = p.bend || 0;
  const tail = p.tail || 0;
  const pair = (p.phase ?? 0) > 0.25 ? -1 : 1;
  switch (part.role) {
    case "cabeza":
    case "cuello":
    case "hocico":
    case "pico":
      move.angle -= direction * bend * (part.role === "cuello" ? 0.15 : 0.095);
      break;
    case "cola":
    case "mazo":
      move.angle += direction * tail * 0.2;
      break;
    case "caudal":
      move.scaleX -= 0.086 * tail * tail;
      break;
    case "ala":
      move.angle -= direction * drive * 0.093;
      move.scaleY -= 0.062 * Math.max(0, drive);
      break;
    case "aleta":
      move.angle += direction * 0.21 * drive * pair;
      break;
    case "aletaLateral":
      move.angle -= p.side * drive * 0.18;
      break;
    case "pata":
      move.angle += direction * 0.17 * drive * pair;
      break;
    case "brazo":
      move.angle -= direction * 0.2 * drive;
      break;
    case "defensa":
      move.angle -= direction * 0.1 * drive;
      break;
  }

  const gesture = p.gesture;
  if (gesture) {
    const beat = gesture.actionPhase + (p.phase || 0)*Math.PI*2;
    const stride = gesture.step * Math.sin(beat);
    const up = Math.max(0, Math.cos(beat)) * gesture.step;
    switch (part.role) {
      case "pata": case "pie":
        move.angle += direction * (.27*stride + pair*.24*gesture.feet);
        move.dy -= 3*up + 1.8*gesture.feet;
        break;
      case "brazo": case "defensa":
        move.angle -= direction * (.31*gesture.arm + .14*stride);
        break;
      case "aleta": case "aletaLateral":
        move.angle += (p.side || pair*direction) * (.31*gesture.fins-.16*gesture.fluke);
        break;
      case "ala":
        move.angle -= direction*(.23*gesture.wing + .15*gesture.roll + .21*gesture.arm);
        break;
      case "pico": case "mandibula":
        move.angle += direction * .13*gesture.chin;
        break;
      case "oreja":
        move.angle += pair*.15*gesture.chin;
        break;
    }
  }

  // En un borde de radio R, la separación al girar es como máximo R·|ángulo|.
  // Reservamos parte del solape para la elevación y el cambio de escala local.
  const radius = part.radius;
  const stretch = Math.max(Math.abs(move.scaleX - 1), Math.abs(move.scaleY - 1));
  const remaining = Math.max(0, 8 - Math.hypot(move.dx, move.dy) - radius * stretch);
  const maxAngle = remaining / radius;
  if (maxAngle <= 0) move.angle = 0;
  else if (Math.abs(move.angle) > maxAngle * 0.72) {
    const excess = (Math.abs(move.angle) / maxAngle - 0.72) / 0.28;
    move.angle = Math.sign(move.angle) * maxAngle * (0.72 + 0.28 * Math.tanh(excess));
  }

  const torso = breath(t, gait, p);
  const anchor = context.bodyPivot ?? part.pivot;
  move.dx += (part.pivot[0] - anchor[0]) * (torso.scaleX - 1);
  move.dy += (part.pivot[1] - anchor[1]) * (torso.scaleY - 1);
  move.scaleX *= torso.scaleX;
  move.scaleY *= torso.scaleY;
  return move;
}
