import { BRAND } from "./credits.js?v=103";
import { drawIcon, iconFor } from "./icons.js?v=103";
import { HABITAT_COLOUR, HABITAT_LABEL } from "./ambient.js?v=103";

/**
 * Datos en realidad aumentada.
 *
 * No van impresos en la hoja: aparecen en pantalla, junto al dibujo, y siguen a la hoja
 * cuando se mueve el teléfono. La tarjeta se dibuja **derecha**, no rotada con la hoja: un
 * texto que gira con el papel es ilegible en cuanto la hoja se inclina, y el punto es que un
 * niño lo lea.
 *
 * Van pasando de a uno. Mostrar seis a la vez sobre una hoja de 10 cm en pantalla no se lee.
 */
const FADE_MS = 380;

/**
 * Los datos NO avanzan solos.
 *
 * Iban de a uno cada 7 segundos y era muy rápido: un niño de 8 años no alcanza a leer 3 líneas
 * y mirar al bicho al mismo tiempo, y si se pierde uno no puede volver. Ahora manda él: toca la
 * pantalla y viene el siguiente.
 *
 * Se evaluó una palabra clave por voz ("dime más"). Se descartó: SpeechRecognition manda el
 * audio a un servidor de Google, o sea necesita red —y esta app es offline— y sube voces de
 * niños a un tercero. Firefox no lo soporta. Y en una sala con veinte niños el micrófono agarra
 * todo. Un toque es offline, instantáneo y sin permisos.
 */

/**
 * Texto con palabras destacadas. `**así**` se pinta en negrita y en teal.
 *
 * No alcanza con partir por espacios y medir: cada palabra puede tener su propia tipografía,
 * así que el ancho hay que medirlo palabra por palabra con la fuente que le toca.
 */
function tokenize(text) {
  const out = [];
  for (const chunk of text.split(/(\*\*[^*]+\*\*)/g)) {
    if (!chunk) continue;
    const bold = chunk.startsWith("**") && chunk.endsWith("**");
    const body = bold ? chunk.slice(2, -2) : chunk;
    for (const word of body.split(/(\s+)/)) {
      if (word === "") continue;
      out.push({ text: word, bold });
    }
  }
  return out;
}

const FONT = { normal: "400 17px system-ui, sans-serif", bold: "800 17px system-ui, sans-serif" };

function layout(context, text, maxWidth) {
  const lines = [[]];
  let width = 0;
  for (const token of tokenize(text)) {
    context.font = token.bold ? FONT.bold : FONT.normal;
    const w = context.measureText(token.text).width;
    const espacio = /^\s+$/.test(token.text);
    if (w > maxWidth && !espacio) {
      // Cadenas sin espacios en fichas editadas, como un nombre muy largo.
      for (const char of token.text) {
        const advance = context.measureText(char).width;
        if (width + advance > maxWidth && width) {
          lines.push([]);
          width = 0;
        }
        lines[lines.length - 1].push({ ...token, text: char, w: advance });
        width += advance;
      }
      continue;
    }
    if (espacio && !lines[lines.length - 1].length) continue;   // sin espacios al inicio de línea
    if (width + w > maxWidth && lines[lines.length - 1].length) {
      if (espacio) continue;
      lines.push([]);
      width = 0;
    }
    lines[lines.length - 1].push({ ...token, w });
    width += w;
  }
  return lines.filter((l) => l.length);
}

function drawLines(context, lines, x, y, lineHeight) {
  lines.forEach((line, i) => {
    let cursor = x;
    for (const token of line) {
      context.font = token.bold ? FONT.bold : FONT.normal;
      context.fillStyle = token.bold ? BRAND.teal : "#3f4750";
      context.fillText(token.text, cursor, y + i * lineHeight);
      cursor += token.w;
    }
  });
}

/** Dos filas con huecos reservados. El hábitat comparte la primera con el grupo
 * y la edad comparte la segunda con la escala de tamaño, libre del botón de cierre. */
function drawStrip(context, facts, x, y, width, character, reserveClose) {
  const group = String(facts.group ?? "").toUpperCase();
  const habitat = String(HABITAT_LABEL[character.habitat] ?? character.habitat ?? "").toUpperCase();
  const age = facts.age || facts.age === 0 ? String(facts.age).replace(".", ",") + " Ma" : "";
  context.textAlign = "left";
  context.textBaseline = "top";

  const topWidth = width - reserveClose;
  context.font = "800 12px system-ui, sans-serif";
  const habitatWidth = Math.min(context.measureText(habitat).width, topWidth * 0.42);
  if (habitat) {
    context.fillStyle = HABITAT_COLOUR[character.habitat] ?? "#607080";
    context.fillText(habitat, x + topWidth - habitatWidth, y + 4, habitatWidth);
  }
  if (group) {
    const room = Math.max(1, topWidth - 21 - (habitat ? habitatWidth + 8 : 0));
    drawIcon(context, "huella", x, y, 16, BRAND.teal);
    const size = fitFont(context, group, room, 13, 10);
    context.font = "800 " + size + "px system-ui, sans-serif";
    context.fillStyle = "#00796f";
    context.fillText(group, x + 21, y + 3, room);
  }

  const base = y + 48;
  let right = x + width;
  if (age) {
    context.font = "800 13px system-ui, sans-serif";
    const ageWidth = Math.min(width * 0.35, context.measureText(age).width);
    context.fillStyle = "#576370";
    context.fillText(age, right - ageWidth, base - 9, ageWidth);
    drawIcon(context, "reloj", right - ageWidth - 18, base - 9, 14, "#7b8794");
    right -= ageWidth + 26;
  }
  const meters = Number(facts.sizeM);
  if (!Number.isFinite(meters) || meters <= 0) return;
  const text = String(meters).replace(".", ",") + " m";
  context.font = "800 14px system-ui, sans-serif";
  const labelWidth = Math.min((right - x) * 0.46, context.measureText(text).width);
  const start = x + 24;
  // Para animales largos se reduce también la figura de 1,3 m a la misma escala.
  const perMeter = Math.min(24 / 1.3, Math.max(1, right - start - labelWidth - 8) / meters);
  const length = meters * perMeter;
  const child = 1.3 * perMeter;
  drawIcon(context, "nino", x + (24 - child) / 2, base - child, child, "#8999a5");
  context.fillStyle = BRAND.teal;
  context.fillRect(start, base - 10, length, 10);
  context.fillStyle = "#9dacb7";
  context.fillRect(start, base - 14, 1.5, 18);
  context.fillRect(start + length - 1, base - 14, 1.5, 18);
  context.fillStyle = "#454d56";
  context.fillText(text, start + length + 8, base - 13, labelWidth);
}

/** Baja el cuerpo de la letra hasta que el texto quepa en `maxWidth`. */
function fitFont(context, text, maxWidth, size, min) {
  for (let s = size; s > min; s -= 1) {
    context.font = `800 ${s}px system-ui, sans-serif`;
    if (context.measureText(text).width <= maxWidth) return s;
  }
  return min;
}

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  if (typeof context.roundRect === "function") context.roundRect(x, y, w, h, r);
  else context.rect(x, y, w, h);
}

function cardLayout(context, character, index, viewport) {
  const facts = character.facts;
  const item = facts.items[index];
  const margin = viewport.width < 340 ? 10 : 20;
  const wide = viewport.height <= 420 && viewport.width > 480;
  const width = Math.max(126, Math.min(wide ? 528 : 344, viewport.width - margin * 2));
  const lines = layout(context, String(item?.text ?? ""), width - 30);
  const headerHeight = index === 0 && (facts.pronunciation || facts.meaning) ? 48 : 0;
  const stripHeight = facts.group || character.habitat || facts.age || facts.sizeM ? 56 : 0;
  const height = 15 + headerHeight + stripHeight + 27 + lines.length * 23 + 70;
  return { width, height, lines, headerHeight, stripHeight };
}

/** El editor calcula el alto necesario antes de redimensionar el lienzo. */
export function factCardHeight(context, character, index, width) {
  if (!character?.facts?.items?.length) return 0;
  context.save();
  const { height } = cardLayout(context, character, index, { width, height: 720 });
  context.restore();
  return height;
}

/** Tarjeta fija en pantalla. Devuelve sus zonas tocables en coordenadas del visor. */
export function drawFactCard(context, character, state, viewport) {
  const facts = character?.facts;
  const items = facts?.items ?? [];
  if (!items.length) return null;
  if (state.hidden) return { chip: drawChip(context, viewport) };
  const index = ((state.index % items.length) + items.length) % items.length;
  const item = items[index];
  const alpha = Math.min(1, Math.max(0, state.since) / FADE_MS);
  if (alpha <= 0.02) return null;
  context.save();
  const { width, height, lines, headerHeight, stripHeight } = cardLayout(context, character, index, viewport);
  const first = headerHeight > 0;
  // El modo apaisado usa una tarjeta más ancha. Si falta espacio vertical,
  // la vista y las zonas táctiles se ajustan con el mismo factor.
  const scale = Math.max(0.01, Math.min(1, (viewport.height - 30) / height, viewport.width / width));
  const x = Math.round((viewport.width - width * scale) / 2);
  const y = Math.round(viewport.height - height * scale - 20);
  if (scale < 1) {
    context.translate(x, y);
    context.scale(scale, scale);
    context.translate(-x, -y);
  }

  context.globalAlpha = alpha;
  context.shadowColor = "rgba(0,0,0,.35)";
  context.shadowBlur = 18;
  context.shadowOffsetY = 4;
  roundRect(context, x, y, width, height, 14);
  context.fillStyle = "rgba(255,255,255,.96)";
  context.fill();
  context.shadowColor = "transparent";
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;

  context.textAlign = "left";
  context.textBaseline = "top";
  let cursor = y + 15;
  if (first) {
    // La pronunciación se encoge hasta caber. Sin esto, un nombre largo se sale del cuadro:
    // "bur·ke·SU·chus ma·llin·gran·DEN·sis" mide 372 px a 18 px, en una tarjeta de 344.
    context.fillStyle = BRAND.teal;
    context.font = `800 ${fitFont(context, facts.pronunciation ?? "", width - 78, 18, 11)}px system-ui, sans-serif`;
    context.fillText(facts.pronunciation ?? "", x + 15, cursor, width - 78);
    context.fillStyle = "#98a0aa";
    context.font = `italic 400 ${fitFont(context, facts.meaning ?? "", width - 78, 15, 10)}px system-ui, sans-serif`;
    context.fillText(facts.meaning ?? "", x + 15, cursor + 23, width - 78);
    cursor += headerHeight;
    context.strokeStyle = "#e6eaed";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x + 15, cursor - 8);
    context.lineTo(x + width - 15, cursor - 8);
    context.stroke();
  }

  // La ✕ sólo estorba a la franja cuando NO hay encabezado que la empuje hacia abajo: con
  // encabezado la franja va a y+63 y la ✕ termina en y+46.
  const reserva = first ? 0 : 46;
  if (stripHeight) {
    drawStrip(context, facts, x + 15, cursor, width - 30, character, reserva);
    cursor += stripHeight;
  }

  const title = String(item?.label ?? "");
  const titleWidth = width - 53 - (stripHeight ? 0 : reserva);
  drawIcon(context, iconFor(title), x + 15, cursor, 16, BRAND.orange);
  context.font = "800 " + fitFont(context, title.toUpperCase(), titleWidth, 15, 11) + "px system-ui, sans-serif";
  context.fillStyle = BRAND.orange;
  context.textAlign = "left";
  context.textBaseline = "top";
  context.fillText(title.toUpperCase(), x + 38, cursor + 1, titleWidth);
  drawLines(context, lines, x + 15, cursor + 27, 23);

  // Botones de VERDAD: con fondo, altos y con contraste. Antes eran texto suelto de 11-12 px
  // —uno gris claro sobre blanco— y nadie los tocaba porque no parecían tocables.
  const bh = 40;
  const by = y + height - bh - 12;
  const label = index < items.length - 1 ? "DIME MÁS  ▸" : "VOLVER AL PRIMERO  ↺";
  context.font = "900 14px system-ui, sans-serif";
  const bw = Math.min(width - 30, context.measureText(label).width + 34);
  const bx = x + width - 15 - bw;
  roundRect(context, bx, by, bw, bh, 20);
  context.fillStyle = index < items.length - 1 ? BRAND.teal : "#8f979f";
  context.fill();
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, bx + bw / 2, by + bh / 2 + 1, bw - 12);

  // Cerrar: una ✕ y nada más. La pastilla "OCULTAR ✕" medía 5-6 mm de alto (bajo el mínimo
  // de 9) y encima gastaba una palabra en algo que una ✕ dice sola.
  //
  // El DIBUJO mide 34 px y la ZONA TOCABLE 48: no tienen por qué medir lo mismo. Una ✕ de
  // 48 px se ve como un botón de alarma; una de 34 se ve bien pero un dedo de niño no le
  // acierta. En canvas se controlan por separado, así que se hacen distintas.
  const dib = 34;
  const zona = 48;
  const cxx = x + width - 12 - dib / 2;
  const cyy = y + 12 + dib / 2;
  const hide = { x: cxx - zona / 2, y: cyy - zona / 2, w: zona, h: zona };
  context.beginPath();
  context.arc(cxx, cyy, dib / 2, 0, Math.PI * 2);
  context.fillStyle = "#eef1f4";
  context.fill();
  context.strokeStyle = "#dbe1e6";
  context.lineWidth = 1.5;
  context.stroke();
  context.strokeStyle = "#7a828a";
  context.lineWidth = 2.4;
  context.lineCap = "round";
  const b = 6.5;
  context.beginPath();
  context.moveTo(cxx - b, cyy - b);
  context.lineTo(cxx + b, cyy + b);
  context.moveTo(cxx + b, cyy - b);
  context.lineTo(cxx - b, cyy + b);
  context.stroke();
  context.lineCap = "butt";
  context.textAlign = "left";
  context.textBaseline = "top";

  // Puntitos: cuántos datos hay y en cuál va.
  const dotY = y + height - bh - 22;
  const total = items.length;
  const step = Math.min(10, (width - 36) / Math.max(1, total - 1));
  const dotsWidth = (total - 1) * step;
  items.forEach((_, i) => {
    context.fillStyle = i === index ? BRAND.teal : "#dfe4e8";
    context.beginPath();
    context.arc(x + width / 2 - dotsWidth / 2 + i * step, dotY, Math.min(2.5, step * 0.4), 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
  return {
    card: { x, y, w: width * scale, h: height * scale },
    hide: { x: x + (hide.x - x) * scale, y: y + (hide.y - y) * scale, w: zona * scale, h: zona * scale },
  };
}

/**
 * Botón para pedir los datos.
 *
 * No es un "?": la app ya tiene "Cómo funciona" abajo, y para un niño "?" y "Cómo funciona"
 * son lo mismo — ayuda. Este botón no es ayuda, es "contame de ESTE bicho".
 *
 * Lleva la HUELLA, el mismo icono que encabeza la franja de la tarjeta
 * (huella + ANQUILOSAURIO · TERRESTRE · 72 Ma): el niño ya la tiene asociada a "info del
 * animal". Y lleva la palabra, porque un icono solo siempre es una adivinanza.
 *
 * Pasa de 1,1% a 2,4% de la pantalla. La tarjeta entera tapa el 35%.
 */
function drawChip(context, viewport) {
  context.save();
  context.font = "900 13px system-ui, sans-serif";
  const texto = "SUS DATOS";
  const w = Math.round(context.measureText(texto).width) + 58;
  const h = 52;
  const x = viewport.width - w - 18;
  const y = viewport.height - h - 22;

  context.shadowColor = "rgba(0,0,0,.45)";
  context.shadowBlur = 16;
  context.shadowOffsetY = 4;
  roundRect(context, x, y, w, h, h / 2);
  context.fillStyle = BRAND.teal;
  context.fill();
  context.shadowColor = "transparent";
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.lineWidth = 2;
  context.stroke();

  drawIcon(context, "huella", x + 15, y + h / 2 - 11, 22, "#fff");
  context.fillStyle = "#fff";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(texto, x + 45, y + h / 2 + 1);
  context.restore();
  return { x, y, w, h };
}
