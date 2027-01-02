import { DISPLAY } from "./config.js?v=106";
import { prepareRig, gaitAt, segmentAt, transformFor } from "./rig.js?v=106";
import { TRANSLATIONS } from "./i18n.js?v=106";
import { VoiceBox } from "./voice.js?v=106";
import { AmbientBox } from "./ambient.js?v=106";

import { ACTIONS, perform } from "./behavior.js?v=106";
import { TURNS, ProfileTurn } from "./turn.js?v=106";

import { MovementTrack } from "./routines.js?v=106";
import { drawLimb } from "./flex.js?v=106";
import { blink } from "./eyes.js?v=106";

const TAU = Math.PI * 2;

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoother(value) {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function smootherDerivative(value) {
  const x = clamp01(value);
  return 30 * x * x * (x - 1) * (x - 1);
}

function smootherSecondDerivative(value) {
  const x = clamp01(value);
  return 60 * x * (x - 1) * (2 * x - 1);
}

function lerp(a, b, amount) {
  return a + (b - a) * amount;
}


export class CharacterAnimator {
  constructor() {
    this.audioContext = null;
    this.audioUnlocked = false;
    this.lastStepBucket = -1;
    this.lastSpeechKey = "";
    this.helloUntil = Number.NEGATIVE_INFINITY;
    this.celebrateUntil = Number.NEGATIVE_INFINITY;
    this.language = "es";
    this.parts = null;
    this.rear = null;
    this.texture = [384, 512];
    this.content = null;
    this.animation = null;
    this.groundY = 474;
    this.startedAt = 0;
    this.nativeFacing = 1;
    this.wavePartId = null;
    this.voiceBox = new VoiceBox();
    this.ambient = new AmbientBox();
    this.reactionAt = -Infinity;
  }

  /** Gesto breve. La galería tiene un reloj propio que se detiene al pausar. */
  react(now = performance.now()) {
    this.reactionAt = now;
  }

  /** Configura el rig sin alterar los lienzos coloreados del personaje. */
  setCharacter(character) {
    this.stop();
    const rig = prepareRig(character);
    this.character = character;
    this.parts = rig.parts;
    this.rear = character.rear;
    this.texture = character.frame.texture;
    this.content = character.content;
    this.animation = rig.animation;
    this.animation.action = ACTIONS[character.id] ?? ["peek", 5, 22, 16];
    this.animation.turns = Boolean(this.animation.turns && TURNS[character.id]);
    this.moves = new MovementTrack(character);
    this.volume = null;
    this.volumeKey = "";
    this.groundY = rig.groundY;
    this.nativeFacing = rig.nativeFacing;
    this.wavePartId = rig.wavePartId;
    this.startedAt = performance.now();
    if (this.audioContext) {
      this.voiceBox.attach(this.audioContext);
      this.ambient.attach(this.audioContext);
    }

    this.voiceBox.load(character.voice, character.baseDir ?? "", character.id);
  }

  playMove(index, now = performance.now()) {
    this.moves?.start(index, now);
  }

  stop() {
    this.moves?.clear();
    this.lastStepBucket = -1;
    this.lastSpeechKey = "";
    this.celebrateUntil = this.helloUntil = -Infinity;
    this.voiceBox.stop();
    this.ambient.stop();
    this.reactionAt = -Infinity;
  }

  setLanguage(language) {
    if (language === this.language) return;
    this.language = language;
  }

  #strings() {
    return TRANSLATIONS[this.language] ?? TRANSLATIONS.es;
  }

  /** No se espera con await desde startCamera: el arranque no puede depender del audio. */
  async unlockAudio() {
    try {
      const AudioEngine = window.AudioContext || window.webkitAudioContext;
      if (!this.audioContext && AudioEngine) this.audioContext = new AudioEngine();
      if (!this.audioContext) return;
      if (this.audioContext.state === "suspended") await this.audioContext.resume();
      this.voiceBox.attach(this.audioContext);
      this.ambient.attach(this.audioContext);
    } catch (error) {
      console.warn("AudioContext no disponible.", error);
    }
    this.audioUnlocked = true;
  }

  greet(now) {
    // La primera textura válida es el verdadero nacimiento del personaje. Reiniciar aquí evita
    // que aparezca ya a mitad de un giro sólo porque la cámara tardó en leer los colores.
    this.startedAt = now;
    this.helloUntil = now + 1600;
    this.celebrateUntil = now + 900;
    if (this.audioUnlocked) this.#say();
  }

  /**
   * @param pose {center, angle, width, height} del rectángulo del DIBUJO en pantalla.
   * El personaje se dibuja a escala 1:1 sobre el dibujo impreso: la textura se muestreó de
   * ese mismo rectángulo, así que en reposo calza píxel a píxel y parece que el dibujo
   * mismo se levantó del papel.
   */
  render(context, parts, pose, viewport, now) {
    if (!parts || !pose || !this.parts?.length || !this.animation) return;
    if (!Number.isFinite(pose.height) || !Number.isFinite(pose.width) || pose.height < 40) return;

    const state = this.#animationState(now);
    if (this.audioUnlocked && !pose.silent) {
      if (this.character.habitat) this.ambient.start(this.character.habitat);
      this.#handleAudio(state, now);
    }

    const [textureWidth, textureHeight] = this.texture;
    const displayHeight = pose.height * DISPLAY.characterHeightInFrame;
    const scale = displayHeight / textureHeight;
    const box = this.content ?? { x0: 0, y0: 0, x1: textureWidth, y1: textureHeight };
    const contentWidth = (box.x1 - box.x0) * scale;
    const half = Math.max(textureWidth/2 - box.x0,box.x1-textureWidth/2)*scale;
    // Reservar el arco lateral de cuellos y orejas en los formatos altos.
    const edge = Math.min(17, viewport.width * .042) +
      Math.max(0,(textureHeight-textureWidth*.72)*scale)*.091;
    const screenRoom = Math.max(0, Math.min(
      pose.center[0] - half - edge,
      viewport.width - pose.center[0] - half - edge,
    ));
    const travel = pose.anchored ? 0 : Math.min(pose.width * DISPLAY.walkHalfSpanInFrame, screenRoom);
    // Acercarse por el eje Z conserva ambas proporciones.
    const approach = Math.min(state.approach, Math.max(0, screenRoom - travel * Math.abs(state.x)) / half);
    if (pose.anchored) {
      state.direction = this.nativeFacing;
      state.turning = false;
      state.rear = 0;
    }
    const margin = Math.max(0, screenRoom - travel);
    const anchorX = pose.center[0] + state.x * travel;
    const anchorY = pose.center[1];
    const contentTop = anchorY - (textureHeight / 2 - box.y0) * scale;

    // El alzado y el vuelo se limitan por el borde real de la pantalla. La medida está en
    // píxeles de la textura porque se aplica después de la escala del personaje.
    const edgeY = Math.min(22, viewport.height * .072);
    const heightRoom = Math.max(1,Math.min(anchorY, viewport.height-anchorY)-edgeY);
    const pad = Math.abs(Math.sin(state.body)) * contentWidth * .44;
    const room = Math.min(1, margin / Math.max(1, pose.width * 0.06));
    const rearSpec = this.#rearSpec();

    // Busca cuánto del alzado cabe sin sacar una esquina del personaje de la pantalla.
    let rearScale = 1;
    if (rearSpec && state.rear > 0) {
      // El cuello continúa girando con el torso después de alzarse.
      const boundary = Math.max(12, Math.min(30, viewport.height * .082));
      const fits = (amount) => {
        const angle = rearSpec.angle * amount;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const facing = state.direction * this.nativeFacing;
        for (const [cx, cy] of [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]]) {
          const dx = cx - rearSpec.pivot[0];
          const dy = cy - rearSpec.pivot[1];
          const tx = rearSpec.pivot[0] + dx * cos - dy * sin;
          const ty = rearSpec.pivot[1] + dx * sin + dy * cos;
          const screenX = anchorX + (tx - textureWidth / 2) * scale * facing;
          const screenY = anchorY + (ty - textureHeight / 2) * scale;
          if (screenX < boundary || screenX > viewport.width - boundary || screenY < boundary) return false;
        }
        return true;
      };
      if (!fits(1)) {
        let low = 0;
        let high = 1;
        for (let index = 0; index < 9; index += 1) {
          const middle = (low + high) / 2;
          if (fits(middle)) low = middle;
          else high = middle;
        }
        rearScale = low;
      }
    }

    const celebrate = now < this.celebrateUntil
      ? Math.sin(((this.celebrateUntil - now) / 900) * Math.PI) : 0;

    this.#drawShadow(context, anchorX, anchorY, pose.angle, contentWidth, scale, state, celebrate);

    const drawFacing = (direction, tilt = 0, pop = 1, volume = null) => {
      context.save();
      context.translate(anchorX, anchorY);
      context.rotate(pose.angle + tilt + celebrate * 0.025 * Math.sin(now / 65));
      const facing = direction * this.nativeFacing;
      pop *= 1 + approach;
      // Dejar sitio para la inclinación y el impulso en pantallas horizontales.
      const reach = Math.max(textureHeight/2 - box.y0,box.y1-textureHeight/2) * scale;
      const padding = pad + Math.abs(tilt)*contentWidth*.35;
      const fit = heightRoom / Math.max(1, reach + padding);
      if (!pose.anchored) {
        const handSpace = textureHeight>textureWidth ? Math.min(24, .055*textureHeight*scale) : 6;
        const side = Math.max(1, Math.min(anchorX,viewport.width-anchorX)-handSpace);
        const radius = half + Math.abs(Math.sin(state.body))*reach;
        const sideFit = side / Math.max(1,radius);
        pop = Math.min(pop, Math.max(.76,Math.min(fit,sideFit)));
      }
      context.scale(scale * facing * pop, scale * pop);
      const requestedLift = state.y - celebrate * 52;
      const top = Math.max(0,(anchorY-edgeY)/(scale*pop) - padding/scale - (textureHeight/2 - box.y0));
      const bottom = Math.max(0,(viewport.height-anchorY-edgeY)/(scale*pop) - padding/scale - (box.y1-textureHeight/2));
      const lift = Math.min(bottom, Math.max(-top, requestedLift));
      context.translate(-textureWidth / 2, -textureHeight / 2 + lift);
      this.#drawCharacter(context, parts, state, room, rearScale, rearSpec, volume);
      context.restore();
    };

    if (state.turning) {
      // El mismo sólido gira en ambos sentidos. Al volver se refleja la
      // orientación de partida, sin intercambiar texturas a mitad del arco.
      const p = state.turnProgress;
      const progress = 0.38 * smoother(p) + 0.62 * p;
      state.profile = Math.cos(progress * Math.PI);
      state.body *= state.profile;
      const arc = Math.sin(progress * Math.PI);
      this.volume ??= new ProfileTurn(this.character, this.parts);
      const key = state.cycleIndex + "-" + state.segment;
      if (key !== this.volumeKey) {
        this.volume.capture(parts);
        this.volumeKey = key;
      }
      const frame = this.volume.frame(progress);
      const tilt = Math.sin(2 * Math.PI * progress) * (state.swims ? 0.093 : 0.025);
      drawFacing(state.fromDirection, tilt, 1 + arc * (state.swims ? 0.105 : 0.049), frame);
    } else {
      drawFacing(state.direction, 0, 1 + celebrate * 0.035);
    }

    if (!pose.hideBubble && (state.speech || now < this.helloUntil)) {
      const size = displayHeight * textureWidth / textureHeight;
      const bubble = this.#speechSize(size);
      let offsetX = size * 0.34 * state.direction;
      const left = anchorX + offsetX - bubble.width / 2;
      const right = anchorX + offsetX + bubble.width / 2;
      if (right > viewport.width - 6) offsetX -= right - (viewport.width - 6);
      if (left < 6) offsetX += 6 - left;
      const bubbleBob = Math.sin(now / 190) * Math.min(3, size * 0.008);
      const offsetY = Math.max(contentTop - anchorY - bubble.height*.7 - 10 - celebrate*scale*50,
        -(anchorY - bubble.height/2 - 6)) + bubbleBob;
      context.save();
      context.translate(anchorX, anchorY);
      context.rotate(pose.angle);
      this.#drawSpeech(context, size, offsetX, offsetY);
      context.restore();
    }
  }

  #animationState(now) {
    const animation = this.animation;
    const elapsed = Math.max(0, now - this.startedAt);
    const cyclePosition = elapsed / animation.cycleMs;
    const cycleIndex = Math.floor(cyclePosition);
    const t = cyclePosition - cycleIndex;
    const segment = segmentAt(animation, t);
    const gait = gaitAt(animation, segment, cyclePosition);
    const progress = clamp01(segment.progress);
    const eased = smoother(progress);

    let direction = segment.direction ?? 1;
    const turning = Boolean(segment.turning);
    if (turning) direction = progress < 0.5 ? segment.from : segment.to;

    let x = Number.isFinite(segment.holdX) ? segment.holdX : 0;
    let velocity = 0;
    let acceleration = 0;
    if (segment.walking) {
      const fromX = Number.isFinite(segment.fromX) ? segment.fromX : 0;
      const toX = Number.isFinite(segment.toX) ? segment.toX : fromX;
      const distance = toX - fromX;
      x = lerp(fromX, toX, eased);
      velocity = distance * smootherDerivative(progress) / segment.duration;
      acceleration = distance * smootherSecondDerivative(progress) / (segment.duration * segment.duration);
      if (Math.abs(velocity) > 1e-5) direction = velocity > 0 ? 1 : -1;
    }

    // El primer cuadro respeta la orientación impresa, también en las especies que miran a la izquierda.
    x *= this.nativeFacing;
    direction *= this.nativeFacing;
    velocity *= this.nativeFacing;
    acceleration *= this.nativeFacing;
    velocity = Math.max(-22, Math.min(22, velocity));
    acceleration = Math.max(-180, Math.min(180, acceleration));
    const motionWeight = segment.walking
      ? Math.pow(Math.max(0, Math.sin(progress * Math.PI)), 1.25)
      : 0;
    const stride = Math.sin(gait);
    const contact = Math.abs(Math.cos(gait));
    const gesture = Math.sin(eased * Math.PI);
    const style = animation.style ?? "walk";

    let y = -Math.sin(t * TAU) * 1.1;
    let squashY = 1;
    let squashX = 1;
    let body = 0;
    let shadowAlpha = 0.16;
    let shadowScale = 1;

    if (style === "scurry") {
      const hop = Math.max(0, Math.sin(gait)) * motionWeight;
      y = -5.4 * hop - 1.8 * contact * motionWeight;
      squashY = 1 - 0.055 * contact * motionWeight + 0.035 * hop;
      squashX = 1 + 0.04 * contact * motionWeight - 0.018 * hop;
      body = 0.018 * stride * motionWeight + velocity * 0.0018;
      shadowScale = 1 - hop * 0.12;
    } else if (style === "swim") {
      y = -5.5 * (0.5 - 0.5 * Math.cos(t * TAU)) - 2.2 * Math.sin(t * TAU * 2);
      body = 0.028 * Math.sin(t * TAU - 0.5) + velocity * 0.0014;
      squashY = 1 + 0.012 * Math.sin(t * TAU * 2);
      squashX = 1 - 0.008 * Math.sin(t * TAU * 2);
      shadowAlpha = 0.075;
      shadowScale = 0.88;
    } else if (style === "fly") {
      const lift = 0.5 - 0.5 * Math.cos(t * TAU);
      y = -13 * lift - 3.8 * Math.abs(Math.sin(gait)) * motionWeight;
      body = -0.018 * Math.sin(t * TAU * 2) + velocity * 0.0019;
      squashY = 1 + 0.016 * Math.sin(gait);
      squashX = 1 - 0.011 * Math.sin(gait);
      shadowAlpha = 0.065;
      shadowScale = 0.72 + lift * 0.18;
    } else if (style === "heavy") {
      y = -2.1 * contact * motionWeight;
      squashY = 1 - 0.026 * contact * motionWeight;
      squashX = 1 + 0.017 * contact * motionWeight;
      body = 0.007 * stride * motionWeight + velocity * 0.00075;
      shadowAlpha = 0.19;
    } else if (style === "idle") {
      y = -1.4 * Math.sin(t * TAU) - gesture * 1.2;
      body = 0.006 * Math.sin(t * TAU);
      shadowAlpha = 0.13;
    } else {
      y = -3.2 * contact * motionWeight;
      squashY = 1 - 0.038 * contact * motionWeight;
      squashX = 1 + 0.024 * contact * motionWeight;
      body = 0.011 * stride * motionWeight + velocity * 0.0011;
    }

    const takesRear = !animation.rearEvery || cycleIndex % animation.rearEvery === 0;
    const rear = segment.rearing && takesRear ? Math.sin(eased * Math.PI) : 0;
    if (rear > 0) {
      y -= rear * 5;
      squashY += rear * 0.018;
      squashX -= rear * 0.012;
    }

    if (!segment.walking && segment.waving) y -= gesture * 1.8;

    const response = Math.sin(Math.PI * clamp01((now - this.reactionAt) / 1050)) ** 2;
    const state = perform({
      rear,
      style,
      segment: segment.name,
      segmentProgress: progress,
      cycleIndex,
      t,
      gait,
      x,
      velocity,
      acceleration,
      motionWeight,
      direction,
      turning,
      turnProgress: progress,
      fromDirection: turning ? segment.from * this.nativeFacing : direction,
      toDirection: turning ? segment.to * this.nativeFacing : direction,
      waving: Boolean(segment.waving),
      looking: Boolean(segment.looking),
      waveProgress: progress,
      walking: Boolean(segment.walking),
      speech: Boolean(segment.waving),
      swims: Boolean(animation.swims),
      flies: Boolean(animation.flies),
      stepBucket: segment.walking && !animation.swims && !animation.flies
        ? Math.floor(gait / Math.PI) : -1,
      y,
      squashY,
      squashX,
      body,
      shadowAlpha,
      shadowScale,
    }, animation, this.nativeFacing, response);
    return this.moves.compose(state, animation, this.nativeFacing, elapsed, now);
  }

  #drawCharacter(context, parts, state, room = 1, rearScale = 1, rearSpec = null, volume = null) {
    const pivot = this.#bodyPivot();
    const mid = this.texture[0] / 2;
    const body = volume ? [mid + (pivot[0]-mid) * state.profile, pivot[1]] : pivot;
    context.save();

    if (state.rear > 0 && rearSpec) {
      const [rearX, rearY] = rearSpec.pivot;
      context.translate(rearX, rearY);
      context.rotate(rearSpec.angle * state.rear * rearScale);
      context.translate(-rearX, -rearY);
    }

    context.translate(body[0], this.groundY);
    const scaleX = state.squashX > 1 ? 1 + (state.squashX - 1) * room : state.squashX;
    context.scale(scaleX, state.squashY);
    context.translate(-body[0], -this.groundY);
    context.translate(body[0], body[1]);
    context.rotate(state.body);
    context.translate(-body[0], -body[1]);

    if (volume) {
      context.drawImage(volume, 0, 0);
      context.restore();
      return;
    }
    for (const part of this.parts) {
      const canvas = parts[part.id];
      if (!canvas) continue;
      const move = transformFor(part, state.t, state.gait, {
        bodyPivot: body,
        gesture: state,
        action: state.action,
        bend: state.bend,
        drive: state.drive,
        tail: state.tail,
        nativeFacing: this.nativeFacing,
        direction: state.direction,
        isWavePart: part.id === this.wavePartId,
        style: state.style,
        swims: state.swims,
        flies: state.flies,
        waving: state.waving,
        looking: state.looking,
        waveProgress: state.waveProgress,
        segmentProgress: state.segmentProgress,
        walking: state.walking,
        motionWeight: state.motionWeight,
        velocity: state.velocity,
        acceleration: state.acceleration,
        rear: state.rear,
      });
      context.save();
      const k = state.articulation;
      context.translate(part.pivot[0] + k*move.dx, part.pivot[1] + k*move.dy);
      context.rotate(k*move.angle);
      context.scale(lerp(1,move.scaleX,k), lerp(1,move.scaleY,k));
      context.translate(-part.pivot[0], -part.pivot[1]);
      drawLimb(context, canvas, part, state, this.nativeFacing);
      blink(context, this.character, part, state.blink, canvas);
      context.restore();
    }
    context.restore();
  }

  #rearSpec() {
    if (this.rear) return this.rear;
    if (this.animation?.style !== "rear") return null;
    const [textureWidth] = this.texture;
    const box = this.content ?? { x0: 0, x1: textureWidth };
    const width = Math.max(1, box.x1 - box.x0);
    const rearX = this.nativeFacing > 0
      ? box.x0 + width * 0.24
      : box.x1 - width * 0.24;
    return {
      pivot: [rearX, this.groundY],
      angle: -this.nativeFacing * 0.16,
    };
  }

  #drawShadow(context, anchorX, anchorY, angle, contentWidth, scale, state, celebrate) {
    const [, textureHeight] = this.texture;
    const groundOffset = (this.groundY - textureHeight / 2) * scale;
    const lift = Math.max(0, -state.y + celebrate * 52);
    const liftRatio = clamp01(lift / 90);
    const alpha = state.shadowAlpha * (1 - liftRatio * 0.62);
    const arc = state.turning ? Math.sin(state.turnProgress * Math.PI) : 0;
    const width = contentWidth * 0.31 * state.shadowScale * (1 - liftRatio * 0.12 - 0.31 * arc);
    const height = Math.max(2, contentWidth * 0.028 * (1 - liftRatio * 0.42 + 0.92 * arc));
    context.save();
    context.translate(anchorX, anchorY);
    context.rotate(angle);
    context.fillStyle = `rgba(24,18,31,${alpha.toFixed(3)})`;
    context.beginPath();
    context.ellipse(0, groundOffset + 2, Math.max(4, width), height, 0, 0, TAU);
    context.fill();
    context.restore();
  }

  /** Pivote del cuerpo: el de la parte marcada como ancla, o el promedio. */
  #bodyPivot() {
    const anchor = this.parts.find((p) => p.anchor) ?? this.parts[0];
    return anchor.pivot;
  }

  /** Tamaño del globo. Se calcula aparte para poder acotarlo antes de dibujarlo. */
  #bubbleText() {
    // Un dinosaurio no dice "¡Hola!". El personaje manda; el idioma es el respaldo.
    return this.character?.voice?.bubble ?? this.#strings().bubble;
  }

  #speechSize(size) {
    const text = this.#bubbleText();
    return {
      width: Math.max(74, size * 0.28 + text.length * size * 0.022),
      height: Math.max(34, size * 0.12),
    };
  }

  #drawSpeech(context, size, offsetX, offsetY) {
    const text = this.#bubbleText();
    const { width, height } = this.#speechSize(size);
    context.save();
    context.translate(offsetX, offsetY);
    context.fillStyle = "rgba(255,255,255,.97)";
    context.strokeStyle = "#25182f";
    context.lineWidth = Math.max(2, size * 0.008);
    context.beginPath();
    if (typeof context.roundRect === "function") context.roundRect(-width / 2, -height / 2, width, height, height * 0.3);
    else context.rect(-width / 2, -height / 2, width, height);
    context.fill();
    context.stroke();
    context.fillStyle = "#00695e";
    context.font = `900 ${Math.max(15, size * 0.055)}px system-ui`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 0, 1, width - 16);
    context.restore();
  }

  #handleAudio(state, now) {
    if (state.walking && state.stepBucket >= 0 && state.stepBucket !== this.lastStepBucket) {
      this.lastStepBucket = state.stepBucket;
      this.#playStep();
    }
    if (!state.walking) this.lastStepBucket = -1;
    // Antes el guard era por ciclo, así que de los dos saludos de la coreografía
    // sólo sonaba uno. La clave ahora incluye el segmento.
    if (state.speech) {
      const key = `${state.cycleIndex}:${state.segment}`;
      if (key !== this.lastSpeechKey) {
        this.lastSpeechKey = key;
        this.helloUntil = now + 1300;
        this.#say();
      }
    }
  }

  #playStep() {
    if (!this.audioContext) return;
    const time = this.audioContext.currentTime;
    const oscillator = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    const filter = this.audioContext.createBiquadFilter();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(125, time);
    oscillator.frequency.exponentialRampToValueAtTime(70, time + 0.07);
    filter.type = "lowpass";
    filter.frequency.value = 520;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.05, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    oscillator.connect(filter); filter.connect(gain); gain.connect(this.audioContext.destination);
    oscillator.start(time); oscillator.stop(time + 0.11);
  }

  #say() {
    this.voiceBox.play();
  }
}
