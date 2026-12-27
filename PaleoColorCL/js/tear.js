// Atenúa el dibujo impreso bajo el personaje sin ocultar la pintura.
const VELO = 0.55;
const CRECE = 6;

// Basta una silueta activa. La posición de la hoja cambia en cada fotograma,
// la máscara sólo cambia al cargar otro modelo.
let cached = null;

function createPatch(character) {
  const [width, height] = character.frame.texture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  for (let dx = -CRECE; dx <= CRECE; dx++) {
    for (let dy = -CRECE; dy <= CRECE; dy++) {
      if (dx * dx + dy * dy <= CRECE * CRECE) {
        context.drawImage(character.silhouette, dx, dy, width, height);
      }
    }
  }
  context.globalCompositeOperation = "source-in";
  return { character, canvas, context, colour: null };
}

/** La transformación de textura a pantalla la aplica el visor. */
export function drawPaperPatch(context, character, paper) {
  if (!character) return;
  if (cached?.character !== character) cached = createPatch(character);
  const { canvas } = cached;
  const r = Math.round(paper?.[0] ?? 255);
  const g = Math.round(paper?.[1] ?? 255);
  const b = Math.round(paper?.[2] ?? 255);
  const key = (r << 16) | (g << 8) | b;
  if (cached.colour !== key) {
    cached.context.fillStyle = `rgb(${r},${g},${b})`;
    cached.context.fillRect(0, 0, canvas.width, canvas.height);
    cached.colour = key;
  }
  // El tinte de la máscara es opaco para no perder alfa al actualizar su color.
  // La opacidad visual se combina con el desvanecido del seguimiento.
  context.save();
  context.globalAlpha *= VELO;
  context.drawImage(canvas, 0, 0);
  context.restore();
}
