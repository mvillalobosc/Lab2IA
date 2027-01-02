// Dirección escénica. Son gestos pensados para las ilustraciones, no
// reconstrucciones de la locomoción. Cada entrada configura una secuencia,
// el número de impulsos por ciclo y dos amplitudes en píxeles de la lámina.
export const ACTIONS = {
  acrophoc: ["seal", 4, 29, 35],
  altypote: ["sniff", 9, 16, 19],
  antifer: ["prance", 6, 31, 20],
  arackar: ["reach", 4, 23, 16],
  aristonec: ["paddle", 3, 34, 28],
  astrapot: ["graze", 4, 12, 31],
  atacamat: ["reach", 3, 26, 22],
  brachyde: ["breach", 3, 56, 35],
  brontopod: ["reach", 5, 18, 25],
  burkesuch: ["stalk", 6, 8, 28],
  camptosau: ["peek", 5, 25, 23],
  carcharo: ["hunt", 6, 25, 21],
  chilecebu: ["bound", 5, 42, 41],
  chilesau: ["peek", 7, 32, 16],
  cosmopol: ["hunt", 5, 31, 25],
  cuvieron: ["trumpet", 4, 17, 34],
  doedicur: ["club", 4, 12, 38],
  domeykod: ["soar", 8, 51, 51],
  glyptodo: ["tuck", 5, 10, 21],
  gondwanan: ["dive", 3, 37, 28],
  gonkoken: ["graze", 6, 15, 23],
  grallator: ["dash", 8, 32, 28],
  hippidio: ["gallop", 6, 30, 31],
  kaikaifi: ["ambush", 3, 32, 34],
  klohnia: ["sniff", 7, 17, 22],
  macrauch: ["graze", 4, 14, 26],
  magallano: ["sniff", 6, 15, 16],
  megalodon: ["hunt", 4, 32, 28],
  megather: ["stretch", 3, 16, 29],
  mylodon: ["wave", 4, 20, 27],
  myobrady: ["paddle", 5, 32, 17],
  neogaeor: ["skim", 6, 36, 28],
  nesodon: ["tuck", 4, 14, 30],
  odobeno: ["dive", 2, 32, 22],
  orretheri: ["dash", 10, 21, 38],
  palaeola: ["prance", 5, 24, 26],
  pantonca: ["stalk", 5, 31, 31],
  parabront: ["graze", 3, 22, 31],
  pcaldere: ["waddle", 6, 13, 20],
  pelagorn: ["preen", 3, 12, 31],
  pliopont: ["breach", 2, 47, 39],
  pontiste: ["breach", 4, 39, 26],
  pygoscel: ["waddle", 5, 20, 19],
  smilodon: ["stalk", 4, 42, 37],
  sphenmeg: ["preen", 4, 20, 22],
  sphenurb: ["waddle", 7, 17, 24],
  stegouros: ["club", 5, 18, 32],
  thalasso: ["seal", 3, 22, 24],
  wunyelfia: ["dive", 4, 41, 35],
  yeutheri: ["bound", 6, 27, 32],
};

const tau = Math.PI * 2;
const bell = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)) ** 2;
const jump = p => Math.max(0, 4 * p * (1 - p));

// Pose continua en el primer y último fotograma, con pausas distintas
// para acechar, buscar alimento, despegar, hundirse o estirar el cuello.
export function perform(state, animation, native, response) {
  const [action, beats, height, reach] = animation.action;
  const { t, gait, motionWeight: walking } = state;
  const a = t * tau, phase = a * beats;
  const beat = Math.sin(phase), surge = Math.sin(a), cycle = (1 - Math.cos(a)) * 0.5;
  const impulse = Math.max(response, bell(t, 0.09, 0.36));
  const second = bell(t, 0.51, 0.82);
  const gesture = Math.max(response, impulse, second * 0.8);
  const stride = Math.sin(gait) * walking;
  let up = 0, pitch = 0, bend = 0, tail = 0, drive = 0;
  let approach = 0, shift = 0, compress = 0;
  switch (action) {
    case "hunt":
      // Impulso caudal lateral y descenso del morro antes de acelerar.
      up = 0.63 * Math.sin(2 * a) - 0.47 * impulse + 0.58 * second;
      pitch = 0.72 * Math.sin(2 * a) - 0.5 * gesture;
      approach = 0.42 * cycle + 0.47 * impulse;
      drive = 0.43 * beat * (0.55 + gesture);
      tail = beat * (0.58 + 0.42 * gesture);
      break;
    case "breach": {
      const leap = (t * beats) % 1;
      const jumpArc = jump((leap - 0.08) / 0.66);
      up = 1.17 * jumpArc - 0.27 * bell(leap, 0.74, 1) + 0.43 * response;
      pitch = 1.32 * Math.sin((leap - 0.08) / 0.66 * tau) * jumpArc + 0.4 * response;
      tail = -Math.sin(phase * 2);
      shift = -0.52 * beat;
      approach = 0.57 * jumpArc;
      break;
    }
    case "seal":
      up = 0.88 * surge + 0.25 * beat + 0.55 * response;
      pitch = 0.87 * Math.sin(2 * a) + 0.54 * gesture;
      bend = 0.85 * gesture + 0.18 * beat;
      drive = Math.sin(phase * 2) * cycle;
      tail = -0.8 * beat;
      shift = 0.8 * Math.sin(2 * a);
      break;
    case "paddle":
      up = 0.55 * Math.sin(2 * a) + 0.37 * beat + 0.48 * response;
      pitch = 0.6 * Math.sin(a) + 0.33 * beat;
      shift = 0.59 * Math.sin(a) - 0.19 * beat;
      drive = 0.85 * Math.sin(phase + 0.35 * Math.sin(phase));
      approach = 0.77 * cycle;
      break;
    case "dive":
      up = -0.84 * cycle + 0.26 * beat + 0.91 * gesture;
      pitch = -0.86 * surge + 0.78 * gesture;
      bend = 1.17 * gesture - 0.81 * cycle;
      drive = 0.72 * beat;
      shift = -0.53 * surge;
      approach = -0.93 * cycle + 0.5 * gesture;
      break;
    case "ambush":
      up = 0.65 * impulse - 0.86 * second;
      pitch = 1.12 * impulse - 0.86 * second;
      shift = -0.74 * cycle + 1.15 * gesture;
      tail = 0.86 * Math.sin(phase * 2) * (0.32 + 0.68 * gesture);
      approach = 0.88 * impulse - 0.55 * second;
      bend = impulse;
      break;
    case "soar":
    case "skim":
      up = 0.88 * cycle + 0.22 * beat + 0.41 * response;
      if (action === "skim") up -= 1.13 * second;
      pitch = 0.6 * surge + 0.39 * response - 0.53 * second;
      shift = 0.89 * surge;
      drive = beat * (0.27 + 0.73 * gesture);
      approach = 0.63 * Math.sin(2 * a);
      break;
    case "sniff":
      bend = 0.18 * stride - gesture * (0.76 + 0.53 * Math.sin(3 * phase));
      pitch = -0.42 * gesture;
      up = 0.54 * Math.abs(stride);
      shift = 0.48 * gesture;
      tail = 0.71 * Math.sin(phase * 2) * gesture;
      compress = 0.39 * gesture;
      break;
    case "bound":
    case "gallop":
    case "prance":
    case "dash": {
      const phase01 = (t * beats) % 1;
      const leap = jump((phase01 - 0.17) / 0.69);
      const pace = action === "dash" ? walking : action === "prance" ? 0.37 + 0.51 * gesture : 0.76;
      up = pace * leap + 0.77 * response;
      pitch = pace * 0.59 * beat;
      shift = -0.33 * beat + 0.42 * impulse - 0.39 * second;
      compress = pace * (bell(phase01, 0, 0.18) + bell(phase01, 0.83, 1));
      drive = pace * beat;
      tail = -0.84 * pace * beat;
      approach = 0.55 * gesture;
      break;
    }
    case "stalk": {
      const crouch = bell(t, 0.07, 0.31) + bell(t, 0.61, 0.84);
      const pounce = Math.max(response, jump((t - 0.22) / 0.23));
      up = pounce;
      compress = crouch;
      shift = -0.72 * crouch + 0.88 * pounce;
      approach = 0.88 * pounce;
      pitch = -0.29 * crouch + 0.68 * pounce;
      bend = -0.86 * crouch + 0.63 * pounce;
      tail = 0.64 * beat * crouch - 0.91 * pounce;
      drive = pounce;
      break;
    }
    case "graze":
      bend = -1.38 * impulse + 0.68 * second + 1.7 * response;
      compress = 0.65 * impulse;
      pitch = -0.42 * impulse + 0.27 * second;
      shift = 0.36 * impulse;
      tail = 0.84 * beat * second;
      break;
    case "reach":
      bend = 1.35 * impulse - 1.21 * second;
      up = 0.51 * impulse;
      pitch = 0.21 * impulse;
      tail = -0.86 * gesture;
      break;
    case "peek":
      up = gesture * (0.81 + 0.19 * beat);
      bend = 0.93 * gesture;
      pitch = 0.64 * impulse - 0.46 * second;
      drive = 0.88 * gesture;
      tail = -0.75 * gesture;
      shift = 0.62 * impulse - 0.42 * second;
      break;
    case "trumpet":
    case "stretch":
    case "wave":
      up = gesture * 0.69;
      pitch = action === "trumpet" ? 0.77 * gesture : 0.57 * surge + 0.44 * response;
      bend = 0.94 * gesture;
      drive = gesture * (0.85 + 0.36 * Math.sin(phase * 2));
      shift = 0.39 * surge;
      approach = 0.68 * gesture;
      break;
    case "club":
      tail = gesture * (0.97 + 0.41 * Math.sin(phase * 2));
      shift = -0.49 * tail;
      pitch = -0.36 * gesture;
      compress = 0.43 * gesture;
      bend = -0.62 * gesture;
      break;
    case "tuck":
      compress = 0.99 * impulse;
      bend = -0.86 * impulse + 0.54 * second;
      up = 0.66 * second;
      tail = 0.85 * second * beat;
      shift = -0.58 * gesture;
      break;
    case "preen":
      bend = -1.1 * impulse + 0.78 * second + 1.36 * response;
      pitch = -0.63 * impulse + 0.39 * second;
      compress = 0.52 * impulse;
      drive = 0.82 * gesture * beat;
      shift = 0.16 * surge;
      break;
    case "waddle":
      pitch = 0.95 * beat + 0.51 * response;
      up = 0.91 * Math.abs(beat) + 0.85 * response;
      shift = 0.54 * beat;
      drive = -0.84 * beat;
      bend = 0.76 * gesture;
      break;
  }
  if (!animation.turns) {
    // Ciclos de frente o perfil sin invertir la ilustración. El vaivén en
    // profundidad acompaña la zancada y la recuperación de cada impulso.
    state.direction = native;
    state.turning = false;
    state.x = native * (shift + 0.12 * stride);
    state.rear = 0;
  }
  state.action = action;
  state.bend = bend;
  state.tail = tail;
  state.drive = drive;
  state.y -= height * up;
  state.body -= native * pitch * reach * 0.004;
  state.squashX *= 1 + 0.043 * compress;
  state.squashY *= 1 - 0.096 * compress;
  state.approach = approach * 0.096;
  state.shadowScale *= 1 - Math.max(0, up) * 0.16 + approach * 0.095;
  state.shadowAlpha *= 1 - Math.max(0, up) * 0.33;
  return state;
}
