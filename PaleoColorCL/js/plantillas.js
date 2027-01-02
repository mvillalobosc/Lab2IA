import { APP_VERSION } from "./config.js?v=103";
import { BRAND, citationText, contactText } from "./credits.js?v=103";
import { listCharacters, loadTemplate } from "./characters.js?v=103";
import { loadBrandLogo, renderSheet } from "./template.js?v=103";

const $ = (id) => document.getElementById(id);
const grid = $("grid");
const logoReady = loadBrandLogo();
const HABITAT = { agua: "🌊 En el mar", tierra: "🌋 En la tierra", aire: "💨 Por el aire" };
const filtro = { habitat: null, epoch: null, texto: "", id: null };
let indice = [];

// Sólo hay una hoja de alta resolución en memoria durante una operación.
let exporting = false;

async function download(canvas, id) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No se pudo generar la imagen");
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `plantilla_${id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function finishPrint() {
  document.body.classList.remove("printing");
  const canvas = $("printSheet").querySelector("canvas");
  if (canvas) {
    canvas.width = canvas.height = 1;
    canvas.remove();
  }
}
window.addEventListener("afterprint", finishPrint);

async function exportSheet(box, button) {
  if (exporting) return;
  exporting = true;
  const message = box.querySelector(".message");
  const label = button.textContent;
  message.textContent = "";
  button.textContent = "Preparando…";
  button.disabled = true;
  let sheet;
  try {
    finishPrint();
    const [model, logo] = await Promise.all([loadTemplate(box.dataset.id), logoReady]);
    sheet = renderSheet({
      id: model.id, name: model.name, lineart: model.lineart, logo,
      frame: model.frameId, number: model.number,
    }).canvas;
    if (button.classList.contains("dl")) {
      await download(sheet, model.id);
    } else {
      // Evita carreras entre la carga de una imagen en un iframe y print().
      // La hoja conserva sus proporciones dentro del área imprimible A4.
      $("printSheet").replaceChildren(sheet);
      document.body.classList.add("printing");
      window.print();
    }
  } catch (error) {
    finishPrint();
    message.textContent = "No se pudo preparar la hoja. Vuelve a intentarlo.";
    console.warn(error);
  } finally {
    if (sheet && !sheet.isConnected) sheet.width = sheet.height = 1;
    button.textContent = label;
    button.disabled = false;
    exporting = false;
  }
}

// Se leen dos dibujos como máximo a la vez. Se conserva sólo la miniatura
// mientras está cerca de la pantalla. Ni el QR ni las máscaras son necesarios.
const queue = new Set();
const loading = new Set();
const nearby = new Set();

async function drawPreview(box) {
  const target = box.querySelector(".thumb");
  try {
    const { lineart, name } = await loadTemplate(box.dataset.id);
    if (!nearby.has(box) || box.hidden) return;
    const preview = document.createElement("canvas");
    const scale = Math.min(1, 480 / lineart.width, 300 / lineart.height);
    preview.width = Math.max(1, Math.round(lineart.width * scale));
    preview.height = Math.max(1, Math.round(lineart.height * scale));
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", `Dibujo de ${name}`);
    const ctx = preview.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(lineart, 0, 0, preview.width, preview.height);
    target.replaceChildren(preview);
  } catch {
    if (!nearby.has(box)) return;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "retry";
    retry.textContent = "Reintentar vista previa";
    retry.onclick = () => {
      retry.remove();
      enqueue(box, true);
    };
    target.replaceChildren(retry);
  }
}

function drainQueue() {
  while (loading.size < 2 && queue.size) {
    const box = queue.values().next().value;
    queue.delete(box);
    if (box.hidden || !nearby.has(box)) continue;
    loading.add(box);
    drawPreview(box).finally(() => {
      loading.delete(box);
      drainQueue();
    });
  }
}

function enqueue(box, visible) {
  if (!visible || box.hidden) {
    queue.delete(box);
    nearby.delete(box);
    const preview = box.querySelector(".thumb canvas");
    if (preview) {
      preview.width = preview.height = 1;
      preview.remove();
    }
    return;
  }
  nearby.add(box);
  if (loading.has(box) || box.querySelector(".thumb canvas, .retry")) return;
  queue.add(box);
  drainQueue();
}

const observer = typeof IntersectionObserver === "function"
  ? new IntersectionObserver((entries) => {
    for (const entry of entries) enqueue(entry.target, entry.isIntersecting);
  }, { rootMargin: "180px 0px" }) : null;

function checkViewport() {
  for (const box of grid.children) {
    const rect = box.getBoundingClientRect();
    enqueue(box, rect.bottom >= -180 && rect.top <= window.innerHeight + 180);
  }
}

function card(entry) {
  const box = document.createElement("article");
  box.className = "sheet";
  box.dataset.id = entry.id;
  box.innerHTML = `<div class="head"><b class="num"></b><strong></strong><small></small></div>
    <div class="thumb"></div>
    <div class="acts"><button class="dl" type="button">Descargar PNG</button><button class="pr" type="button">Imprimir</button></div>
    <a class="model">Ver animación</a>
    <span class="message" role="status"></span>`;
  box.querySelector(".num").textContent = entry.number ?? "·";
  box.querySelector("strong").textContent = entry.name;
  box.querySelector("small").textContent = entry.habitat ?? "";
  const link = box.querySelector(".model");
  link.href = `index.html?model=${encodeURIComponent(entry.id)}`;
  link.setAttribute("aria-label", `Ver animación de ${entry.name}`);
  for (const button of box.querySelectorAll(".acts button")) {
    button.setAttribute("aria-label", `${button.textContent} · ${entry.name}`);
    button.onclick = () => exportSheet(box, button);
  }
  grid.appendChild(box);
}

const normal = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function calza(entry, q) {
  if (/^\d+$/.test(q)) return entry.number === Number(q);
  const campos = normal(`${entry.name} ${entry.group} ${entry.epoch} ${entry.id}`);
  const words = campos.split(/\s+/);
  return q.split(/\s+/).every((token) => campos.includes(token)
    || words.some((word) => word.length >= 4 && token.includes(word)));
}

function pasa(entry, except = "") {
  if (filtro.id && entry.id !== filtro.id) return false;
  if (except !== "habitat" && filtro.habitat && entry.habitat !== filtro.habitat) return false;
  if (except !== "epoch" && filtro.epoch && entry.epoch !== filtro.epoch) return false;
  return !filtro.texto || calza(entry, filtro.texto);
}

function chips(box, campo, valores, etiqueta) {
  // El subtotal debe ignorar sólo la dimensión que se está cambiando.
  const candidates = indice.filter((entry) => pasa(entry, campo));
  box.replaceChildren();
  for (const value of [null, ...valores]) {
    const count = value === null ? candidates.length : candidates.filter((e) => e[campo] === value).length;
    const active = filtro[campo] === value;
    const button = document.createElement("button");
    button.type = "button";
    button.className = active ? "chip on" : "chip";
    button.setAttribute("aria-pressed", String(active));
    button.disabled = value !== null && count === 0 && !active;
    button.textContent = `${value === null ? "Todos" : etiqueta(value)} (${count})`;
    button.onclick = () => {
      filtro[campo] = active ? null : value;
      refresh();
      box.querySelector(".on")?.focus({ preventScroll: true });
    };
    box.appendChild(button);
  }
}

function refresh() {
  const habitats = [...new Set(indice.map((e) => e.habitat))];
  const epocas = [...new Set(indice.map((e) => e.epoch))].sort();
  chips($("fHabitat"), "habitat", habitats, (v) => HABITAT[v] ?? v);
  chips($("fEpoch"), "epoch", epocas, (v) => v);
  const visibles = new Set(indice.filter((e) => pasa(e)).map((e) => e.id));
  $("result").textContent = visibles.size === indice.length
    ? `${indice.length} especies` : `${visibles.size} de ${indice.length}`;
  for (const box of grid.children) {
    box.hidden = !visibles.has(box.dataset.id);
    if (box.hidden) {
      observer?.unobserve(box);
      enqueue(box, false);
    } else observer?.observe(box);
  }
  $("empty").hidden = visibles.size > 0;
  if (!observer) checkViewport();
}

function clearSelection() {
  filtro.id = null;
  const url = new URL(location.href);
  if (!url.searchParams.has("id")) return;
  url.searchParams.delete("id");
  try { history.replaceState(history.state, "", url.href); } catch { /* Archivo local */ }
}

(async () => {
  $("credit").textContent = citationText();
  $("contact").textContent = contactText();
  $("unit").textContent = BRAND.unit;
  $("build").textContent = `v${APP_VERSION}`;
  logoReady.then((logo) => { if (logo) $("logo").src = BRAND.logo; });
  indice = await listCharacters();
  if (!indice.length) {
    grid.innerHTML = '<p class="empty">No se pudo leer la lista de personajes. <a href="">Reintentar</a></p>';
    return;
  }
  const id = new URLSearchParams(location.search).get("id");
  const choice = indice.find((entry) => entry.id === id);
  if (choice) {
    filtro.id = choice.id;
    $("search").value = choice.name;
  }
  $("search").addEventListener("input", (e) => {
    clearSelection();
    filtro.texto = normal(e.target.value.trim());
    refresh();
  });
  $("clear").addEventListener("click", () => {
    clearSelection();
    filtro.habitat = filtro.epoch = null;
    filtro.texto = "";
    $("search").value = "";
    refresh();
  });
  if (!observer) {
    window.addEventListener("scroll", checkViewport, { passive: true });
    window.addEventListener("resize", checkViewport);
  }
  for (const entry of indice) card(entry);
  refresh();
})();
