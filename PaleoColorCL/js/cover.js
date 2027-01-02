import { loadCharacter } from "./characters.js?v=102";

/** La portada sólo necesita el dibujo protagonista. No solicita los 50 paquetes. */
export async function renderCover(canvas, list) {
  const entry = list.find(c => c.id === "stegouros") || list[0];
  if (!entry) return false;
  const ch = await loadCharacter(entry.id);
  const [w,h] = ch.frame.texture;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(ch.lineart, 0, 0, w, h);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(ch.silhouette, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
  return true;
}
