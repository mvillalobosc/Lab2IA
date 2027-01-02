import { APP_VERSION } from "./config.js?v=105";
import { BRAND, citationText, contactText } from "./credits.js?v=105";
import { listCharacters, readManifest } from "./characters.js?v=105";
import { drawFactCard, factCardHeight } from "./facts.js?v=105";

const $ = (id) => document.getElementById(id);
const state = { id: null, manifest: null, facts: null, index: 0, request: 0 };
const preview = $("preview");
const pctx = preview.getContext("2d");
const fields = ["pronunciation", "meaning", "group", "sizeM", "age", "bubble"];
const drafts = new Map();

function status(message, retry = false) {
  $("status").textContent = message;
  $("status").className = retry ? "hint bad" : "hint";
  $("retry").hidden = !retry;
}

function clearForm() {
  $("identity").disabled = $("details").disabled = true;
  for (const id of [...fields, "label", "text"]) $(id).value = "";
  $("items").replaceChildren();
  $("count").textContent = $("hint").textContent = "";
  preview.hidden = true;
  $("sizeM").setCustomValidity("");
}

// Sólo se retienen textos de la sesión. Las máscaras de los otros 49 modelos
// pueden liberarse cuando termine la petición correspondiente.
async function pick(id) {
  const request = ++state.request;
  if (state.facts) {
    drafts.set(state.id, {
      facts: state.facts, index: state.index, bubble: state.manifest.voice?.bubble,
    });
  }
  state.id = state.manifest = state.facts = null;
  state.index = 0;
  clearForm();
  status("Cargando la ficha…");
  try {
    const manifest = await readManifest(id);
    if (request !== state.request) return;
    const saved = drafts.get(id);
    const facts = saved?.facts ?? manifest.facts ?? {};
    if (!Array.isArray(facts.items)) facts.items = [];
    state.id = id;
    state.manifest = manifest;
    state.facts = facts;
    if (saved?.bubble !== undefined) {
      manifest.voice ??= {};
      manifest.voice.bubble = saved.bubble;
    }
    $("identity").disabled = $("details").disabled = false;
    for (const key of fields) {
      $(key).value = key === "bubble" ? manifest.voice?.bubble ?? "" : facts[key] ?? "";
    }
    select(saved?.index ?? 0);
    status(saved ? "Ficha recuperada de esta sesión." : "");
  } catch (error) {
    if (request !== state.request) return;
    clearForm();
    status("No se pudo abrir la ficha. Elige otra especie o vuelve a intentarlo.", true);
    console.warn(error);
  }
}

function edit(key) {
  if (!state.facts) return;
  const value = $(key).value;
  if (key === "label" || key === "text") {
    const item = state.facts.items[state.index];
    if (!item) return;
    item[key] = value;
    const row = $("items").children[state.index];
    if (row) updateRow(row, item);
  } else if (key === "sizeM") {
    const size = Number(value.trim().replace(",", "."));
    const invalid = value.trim() !== "" && (!Number.isFinite(size) || size <= 0);
    $("sizeM").setCustomValidity(invalid ? "Escribe un largo mayor que cero." : "");
    if (invalid) return;
    if (value.trim()) state.facts.sizeM = size;
    else delete state.facts.sizeM;
  } else if (key === "bubble") {
    state.manifest.voice ??= {};
    state.manifest.voice.bubble = value.trim();
  } else {
    state.facts[key] = value.trim();
  }
  draw();
}

function button(text, title, fn, disabled = false) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.title = title;
  b.setAttribute("aria-label", title);
  b.disabled = disabled;
  b.addEventListener("click", fn);
  return b;
}

function updateRow(row, item) {
  row.querySelector("b").textContent = item.label || "Sin título";
  row.querySelector("span").textContent = String(item.text ?? "").replace(/\*\*/g, "").slice(0, 60);
}

function renderList() {
  const box = $("items");
  const items = state.facts.items;
  const offset = box.scrollTop;
  box.replaceChildren();
  items.forEach((item, i) => {
    const row = document.createElement("li");
    row.className = i === state.index ? "item on" : "item";
    const open = button("", "Editar dato " + (i + 1), () => select(i));
    open.className = "open";
    open.setAttribute("aria-pressed", String(i === state.index));
    open.append(document.createElement("b"), document.createElement("span"));
    const tools = document.createElement("div");
    tools.className = "tools";
    const del = button("✕", "Quitar dato " + (i + 1), () => remove(i));
    del.className = "del";
    tools.append(
      button("↑", "Subir dato " + (i + 1), () => move(i, -1), !i),
      button("↓", "Bajar dato " + (i + 1), () => move(i, 1), i === items.length - 1),
      del,
    );
    row.append(open, tools);
    updateRow(row, item);
    box.appendChild(row);
  });
  box.scrollTop = offset;
  $("count").textContent = items.length === 1 ? "1 dato" : items.length + " datos";
}

function select(i) {
  const items = state.facts.items;
  state.index = Math.max(0, Math.min(i, items.length - 1));
  const item = items[state.index];
  $("label").disabled = $("text").disabled = !item;
  $("label").value = item?.label ?? "";
  $("text").value = item?.text ?? "";
  renderList();
  draw();
}

function move(i, delta) {
  const items = state.facts.items;
  const j = i + delta;
  if (j < 0 || j >= items.length) return;
  [items[i], items[j]] = [items[j], items[i]];
  select(j);
  $("items").children[j].scrollIntoView({ block: "nearest" });
}

function remove(i) {
  const items = state.facts.items;
  items.splice(i, 1);
  select(i < state.index ? state.index - 1 : state.index);
}

// Dibujar nunca escribe en la ficha. Un cambio de ancho, de dato o de especie
// tampoco debe copiar los campos de la selección anterior sobre la nueva.
function draw() {
  if (!state.facts) return;
  const item = state.facts.items[state.index];
  preview.hidden = !item;
  if (!item) {
    $("hint").textContent = "Agrega un dato para ver la ficha.";
    $("hint").className = "hint";
    return;
  }
  const text = String(item.text ?? "");
  const highlights = (text.match(/\*\*/g) ?? []).length;
  const note = highlights % 2 ? "Falta cerrar los asteriscos" : (highlights / 2) + " destacados";
  $("hint").textContent = text.length + " caracteres · " + note;
  $("hint").className = text.length > 190 || highlights % 2 ? "hint bad" : "hint";

  const character = { ...state.manifest, facts: state.facts };
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.floor($("canvasBox").clientWidth));
  if (width < 150) return;
  const height = Math.min(720, factCardHeight(pctx, character, state.index, width) + 40);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (preview.width !== pixelWidth) preview.width = pixelWidth;
  if (preview.height !== pixelHeight) preview.height = pixelHeight;
  pctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  pctx.fillStyle = "#e5efed";
  pctx.fillRect(0, 0, width, height);
  drawFactCard(pctx, character, { index: state.index, since: 1000, hidden: false }, { width, height });
}

function exportJson() {
  if (!state.facts || !$("sizeM").reportValidity()) return;
  const out = { ...state.manifest, facts: state.facts };
  const blob = new Blob([JSON.stringify(out)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = state.id + ".json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function start() {
  const sel = $("character");
  sel.disabled = true;
  clearForm();
  status("Cargando especies…");
  const list = await listCharacters();
  if (!list.length) {
    status("No se pudo cargar la lista de especies.", true);
    return;
  }
  sel.replaceChildren();
  for (const entry of list) sel.appendChild(new Option(entry.name, entry.id));
  sel.disabled = false;
  await pick(sel.value);
}

for (const id of [...fields, "label", "text"]) $(id).addEventListener("input", () => edit(id));
$("add").addEventListener("click", () => {
  if (!state.facts) return;
  state.facts.items.push({ label: "Nuevo dato", text: "Escribe aquí. Destaca con **dos asteriscos**." });
  select(state.facts.items.length - 1);
  $("items").scrollTop = $("items").scrollHeight;
  $("label").select();
});
$("export").addEventListener("click", exportJson);
$("character").addEventListener("change", (e) => pick(e.target.value));
$("retry").addEventListener("click", () => $("character").disabled ? start() : pick($("character").value));
if (window.ResizeObserver) {
  let width = 0;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width !== width) {
      width = entry.contentRect.width;
      draw();
    }
  }).observe($("canvasBox"));
} else window.addEventListener("resize", draw);
$("credit").textContent = citationText();
$("contact").textContent = contactText();
$("unit").textContent = BRAND.unit;
$("build").textContent = "v" + APP_VERSION;
$("logo").src = BRAND.logo;
start();
