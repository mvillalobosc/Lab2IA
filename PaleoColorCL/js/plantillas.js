import { APP_VERSION } from "./config.js?v=106";
import { BRAND, citationText, contactText } from "./credits.js?v=106";
import { listCharacters, loadTemplate } from "./characters.js?v=106";
import { loadBrandLogo, renderSheet } from "./template.js?v=106";

const $ = (id) => document.getElementById(id);
const grid = $("grid");
const logoReady = loadBrandLogo();
const HABITAT = { agua: "🌊 En el mar", tierra: "🌋 En la tierra", aire: "💨 Por el aire" };
const sinFiltros = { habitat: null, epoch: null, texto: "", id: null };
const filtro = { ...sinFiltros };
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
window.addEventListener("pagehide", finishPrint);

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
  link.href = `index.html?model=${encodeURIComponent(entry.id)}&from=plantillas`;
  link.setAttribute("aria-label", `Ver animación de ${entry.name}`);
  link.addEventListener("click", (event) => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const point = { id: entry.id, top: box.getBoundingClientRect().top };
    pendingModel = { href: link.href, point };
    // La animación parte del catálogo completo para que Volver no lleve
    // a una lista de una sola especie ni se acumulen filtros en el historial.
    if (filtered()) showAll();
    else openModel();
  });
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
      changeFilter();
      box.querySelector(".on")?.focus({ preventScroll: true });
    };
    box.appendChild(button);
  }
}

function refresh() {
  $("heading").textContent = filtro.id ? "Tu lámina para imprimir" : "Elige un personaje e imprímelo";
  $("filters").hidden = !!filtro.id;
  grid.parentElement.classList.toggle("single", !!filtro.id);
  $("clear").hidden = !filtered();
  $("resultsBar").classList.toggle("filtered", filtered());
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

// Hay una entrada para el catálogo y, como máximo, otra para la selección.
// Buscar por letra o combinar filtros modifica la misma entrada.
function filtered() {
  return !!(filtro.id || filtro.texto || filtro.habitat || filtro.epoch);
}

function saveView(push = false, point = null) {
  const view = { filtro: { ...filtro }, filtered: filtered(), search: $("search").value, point };
  const method = push ? "pushState" : "replaceState";
  const url = new URL(location.href);
  if (url.protocol === "file:") {
    // Un archivo local puede cambiar de fragmento sin cambiar la consulta.
    const direct = url.searchParams.get("id");
    if (filtro.id) url.hash = filtro.id === direct ? "" : "lamina=" + filtro.id;
    else url.hash = filtered() ? "filtros" : direct ? "todas" : "";
  } else {
    if (filtro.id) url.searchParams.set("id", filtro.id);
    else url.searchParams.delete("id");
    url.hash = filtered() && !filtro.id ? "filtros" : "";
  }
  try { history[method]({ sheets: view }, "", url.href); }
  catch {
    try { history[method]({ sheets: view }, ""); }
    catch { /* Si el navegador restringe el historial, el botón sigue funcionando. */ }
  }
}

function changeFilter() {
  const wasFiltered = history.state?.sheets?.filtered;
  if (!filtered() && wasFiltered) return showAll();
  saveView(filtered() && !wasFiltered);
  refresh();
}

let returning = false, pendingModel = null;

function openModel() {
  const { href, point } = pendingModel;
  pendingModel = null;
  saveView(false, point);
  try { sessionStorage.setItem("paleoCatalogHop", point.id); }
  catch {
    // El archivo portátil sin almacenamiento puede regresar a la misma
    // altura. El fragmento sólo lleva una coordenada de la lista.
    return location.assign(href + "#top=" + Math.round(point.top));
  }
  location.assign(href);
}

function restorePosition(point) {
  const box = point && [...grid.children].find((item) => item.dataset.id === point.id);
  if (box && !box.hidden) window.scrollBy(0, box.getBoundingClientRect().top - point.top);
  else window.scrollTo(0, 0);
}

function selectSheet(id) {
  filtro.id = id;
  saveView(true);
  refresh();
  window.scrollTo(0, 0);
}

function restoreView(view) {
  returning = false;
  finishPrint();
  Object.assign(filtro, sinFiltros, view?.filtro);
  $("search").value = view?.search ?? "";
  refresh();
  if (pendingModel) return openModel();
  if (view?.point) {
    // El visor puede pedir la lámina de la especie que se está animando.
    // Consumir el pedido una sola vez, también al volver desde la caché.
    let printId;
    try {
      printId = sessionStorage.getItem("paleoPrintSheet");
      sessionStorage.removeItem("paleoPrintSheet");
    } catch { /* Archivo local */ }
    if (printId && indice.some((entry) => entry.id === printId)) {
      saveView(false, { ...view.point, id: printId });
      return selectSheet(printId);
    }
  }
  restorePosition(view?.point);
  if (!view || view.point) saveView();
}

function showAll() {
  if (returning) return;
  if (history.state?.sheets?.filtered && history.length > 1) {
    returning = true;
    history.back();
  } else {
    restoreView(null);
  }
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
  for (const entry of indice) card(entry);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("popstate", (event) => restoreView(event.state?.sheets));
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restoreView(history.state?.sheets);
  });
  $("search").addEventListener("input", (e) => {
    filtro.texto = normal(e.target.value.trim());
    changeFilter();
  });
  $("clear").addEventListener("click", showAll);
  if (!observer) {
    window.addEventListener("scroll", checkViewport, { passive: true });
    window.addEventListener("resize", checkViewport);
  }
  // Al volver del visor o recargar, la entrada ya existe. Un enlace directo
  // a una especie necesita primero una página anterior con todas las láminas.
  if (history.state?.sheets) return restoreView(history.state.sheets);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const id = fragment.get("lamina") || new URLSearchParams(location.search).get("id");
  const choice = !["#todas", "#filtros"].includes(location.hash) && indice.find((entry) => entry.id === id);
  const point = fragment.has("item") && /^-?\d{1,5}$/.test(fragment.get("top"))
    ? { id: fragment.get("item"), top: Number(fragment.get("top")) } : null;
  saveView(false, choice ? point : null);
  if (choice) selectSheet(choice.id);
  else {
    refresh();
    if (point) restorePosition(point);
  }
})();
