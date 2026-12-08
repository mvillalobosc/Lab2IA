const C = {
  purple: "#8C4799",
  purpleDark: "#66356F",
  purpleSoft: "#EFE3F2",
  orange: "#EA7600",
  teal: "#00A499",
  blue: "#002F6C",
  gray: "#394049",
  line: "#E4DAEA"
};

const INVALID = new Set(["", "-", "NA", "#N/A", "N/A", "SIN INFORMACIÓN", "SIN INFORMACION"]);

const state = {
  data: [],
  academics: [],
  filtered: [],
  years: [2015, 2025],
  indicatorMode: "departamento",
  profileMode: "departamento",
  tables: {},
  network: null,
  bound: false
};

function el(id){ return document.getElementById(id); }
function tt(key, es){
  if(typeof T !== "function") return es;
  const v = T(key);
  return (v && v !== key) ? v : es;
}
function tf(key, es, vars){
  let s = tt(key, es);
  if(vars) Object.keys(vars).forEach(k => { s = s.split("{"+k+"}").join(vars[k]); });
  return s;
}

function clean(v){
  return (v ?? "").toString().trim();
}

function valid(v){
  const x = clean(v).toUpperCase();
  return x && !INVALID.has(x);
}

function titleCase(s){
  return clean(s).toLocaleLowerCase("es-CL").replace(/(^|\s|\/|-)(\p{L})/gu, (m, p1, p2) => p1 + p2.toLocaleUpperCase("es-CL"));
}

function compactName(s){
  return titleCase(s).replace(/\s+/g, " ");
}

/* ---------- Programas estandarizados ----------
   La base registra el programa en dos columnas, PREGRADO y POSGRADO. Seis trabajos de 2025 lo traen
   combinado en una sola, escrito a mano: "INGENIERÍA CIVIL EN INFORMÁTICA/Magister" (5) y
   "Magister/INGENIERÍA DE EJECUCIÓN EN COMPUTACIÓN E INFORMÁTICA" (1). Aquí cada trabajo queda con la
   lista de sus programas oficiales, siempre con el mismo nombre, y esa lista es la que usan los filtros,
   los gráficos, las tablas, los indicadores, los informes y el asistente. El trabajo combinado cuenta
   para su carrera y para el magíster. Un "Magister" sin nombre se toma como Magíster en Ingeniería
   Informática porque en la base es el único magíster que se cursa junto con una carrera: 62 trabajos
   de Civil y 3 de Ejecución lo registran así, en las dos columnas. Si la columna POSGRADO dice cuál
   es, vale lo que dice esa columna. La base no se modifica. */
const PROGRAMAS = {
  civil: {nivel: "pre", nombre: "Ingeniería Civil en Informática", corto: "Ing. Civil en Informática"},
  exec:  {nivel: "pre", nombre: "Ingeniería de Ejecución en Computación e Informática", corto: "Ing. de Ejecución"},
  minf:  {nivel: "pos", nombre: "Magíster en Ingeniería Informática", corto: "Magíster en Ing. Informática"},
  msec:  {nivel: "pos", nombre: "Magíster en Seguridad, Peritaje y Auditoría en Procesos Informáticos", corto: "Magíster en Seguridad"},
  phd:   {nivel: "pos", nombre: "Doctorado en Ciencias de la Ingeniería, mención Ingeniería Informática", corto: "Doctorado en Cs. Ingeniería"}
};
const ORDEN_PROGRAMAS = Object.keys(PROGRAMAS);
const NIVEL_OTROS = new Map();        // programas que no están en la lista: su nivel según la columna
const PROGRAMAS_FILA = new WeakMap(); // cada fila se resuelve una sola vez

function normPrograma(v){
  return clean(v).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ");
}
function claveDePrograma(parte){
  if(!valid(parte)) return null;
  const n = normPrograma(parte);
  if(/^DOCTORADO EN CIENCIAS DE LA INGENIERIA/.test(n)) return "phd";
  if(/^MAGISTER EN SEGURIDAD/.test(n)) return "msec";
  if(/^MAGISTER( EN INGENIERIA INFORMATICA)?$/.test(n)) return "minf";
  if(/^INGENIERIA DE EJECUCION EN COMPUTACION/.test(n)) return "exec";
  if(/^INGENIERIA CIVIL (EN )?INFORMATICA$/.test(n)) return "civil";
  return "otro:" + clean(parte).toLocaleUpperCase("es-CL").replace(/\s+/g, " ");   // programa nuevo: entra con su propio nombre
}
function programasDe(row){
  let out = PROGRAMAS_FILA.get(row);
  if(out) return out;
  out = [];
  const agregar = (parte, columna) => {
    const clave = claveDePrograma(parte);
    if(!clave || out.some(p => p.clave === clave)) return;
    const nivel = PROGRAMAS[clave] ? PROGRAMAS[clave].nivel : (columna === "pos" || /^(MAGISTER|DOCTORADO)/.test(normPrograma(parte)) ? "pos" : "pre");
    if(!PROGRAMAS[clave]) NIVEL_OTROS.set(clave, nivel);
    out.push({clave, nivel});
  };
  const posgrado = valid(row.POSGRADO) ? clean(row.POSGRADO).split("/") : [];
  const posConNombre = posgrado.some(p => valid(p));
  if(valid(row.PREGRADO)) clean(row.PREGRADO).split("/").forEach(p => {
    // "Magister" sin nombre junto a la carrera: si la columna POSGRADO dice cuál es, vale esa
    if(posConNombre && /^MAGISTER$/.test(normPrograma(p))) return;
    agregar(p, "pre");
  });
  posgrado.forEach(p => agregar(p, "pos"));
  out.sort((a, b) => a.nivel === b.nivel ? 0 : (a.nivel === "pre" ? -1 : 1));   // la carrera primero
  PROGRAMAS_FILA.set(row, out);
  return out;
}
/* Claves de los programas del trabajo (una tesis puede ser de pregrado y de posgrado a la vez) */
function programsOf(row){
  const p = programasDe(row);
  return p.length ? p.map(x => x.clave) : ["none"];
}
function esPregrado(row){ return programasDe(row).some(p => p.nivel === "pre"); }
function esPosgrado(row){ return programasDe(row).some(p => p.nivel === "pos"); }
function nivelPrograma(clave){ return PROGRAMAS[clave] ? PROGRAMAS[clave].nivel : (NIVEL_OTROS.get(clave) || ""); }
/* Nombre oficial, en el idioma de la interfaz */
function programName(clave){
  if(clave === "none") return tt("progName.none", "Sin programa informado");
  if(PROGRAMAS[clave]) return tt("progName." + clave, PROGRAMAS[clave].nombre);
  return prettyOrg(String(clave).replace(/^otro:/, ""));
}
/* Etiqueta corta para ejes de gráficos (el nombre completo va en el hover) */
function shortProgram(clave){
  if(clave === "none") return tt("prog.none", "Sin programa");
  if(PROGRAMAS[clave]) return tt("prog." + clave, PROGRAMAS[clave].corto);
  const t = programName(clave);
  return t.length > 30 ? t.slice(0, 28) + "…" : t;
}
function programOf(row){          // etiqueta para mostrar: todos los programas del trabajo
  return programsOf(row).map(programName).join(" + ");
}
/* Orden fijo: carreras, magísteres y doctorado; un programa nuevo va al final de su nivel */
function ordenarProgramas(claves){
  const pos = c => { const i = ORDEN_PROGRAMAS.indexOf(c); return i < 0 ? 99 : i; };
  return claves.slice().sort((a, b) => pos(a) - pos(b) || programName(a).localeCompare(programName(b), "es"));
}
/* Opciones agrupadas en Pregrado y Posgrado para el selector "Tipo de trabajo".
   todos: opciones extra al inicio de cada grupo ("Todo el pregrado"), si se piden. */
function opcionesProgramas(claves, todos){
  const esc = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const lista = ordenarProgramas([...new Set(claves)]);
  const grupo = (nivel, etiqueta) => {
    const propios = lista.filter(c => nivelPrograma(c) === nivel);
    if(!propios.length) return "";
    const extra = todos ? `<option value="${nivel}">${esc(todos[nivel])}</option>` : "";
    return `<optgroup label="${esc(etiqueta)}">${extra}` + propios.map(c => `<option value="${esc(c)}">${esc(programName(c))}</option>`).join("") + "</optgroup>";
  };
  const sin = lista.includes("none") ? `<option value="none">${esc(programName("none"))}</option>` : "";
  return grupo("pre", tt("filter.type.preGroup", "Pregrado")) + grupo("pos", tt("filter.type.posGroup", "Posgrado")) + sin;
}

function yearOf(row){
  return Number(row["ANIO PUBLICACION"]) || null;
}

function cleanDomain(v){
  let x = clean(v);
  if(!valid(x)) return "";
  if(/does not belong to the computer science field/i.test(x)) return "";
  x = x.replace(/\(.*?\)/g, "").trim();
  if(!valid(x)) return "";
  return titleCase(x);
}

function topCounts(rows, accessor, limit = 10){
  const map = new Map();
  rows.forEach(row => {
    const raw = accessor(row);
    const values = Array.isArray(raw) ? raw : [raw];   // permite accessors multivaluados
    values.forEach(value => {
      if(!valid(value)) return;
      map.set(value, (map.get(value) || 0) + 1);
    });
  });
  return [...map.entries()]
    .map(([name, value]) => ({name, value}))
    .sort((a,b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, limit);
}

function countWhere(rows, pred){
  return rows.reduce((acc, row) => acc + (pred(row) ? 1 : 0), 0);
}

function percent(n, total){
  return total ? (n * 100 / total) : 0;
}

/* Formato de cifras según el idioma activo: 1.234 y 4,5 en español y portugués, 1,234 y 4.5 en inglés. */
function numLocale(){
  let lang = "es";
  try { lang = MEM_LANG; } catch(e){}
  return lang === "en" ? "en-GB" : lang === "pt" ? "pt-BR" : "es-CL";
}

function fmt(n){
  return Number(n || 0).toLocaleString(numLocale());
}

// Enteros sin decimales; el resto con UNA cifra decimal.
function nf(v){
  const x = Number(v);
  if(!isFinite(x)) return v;
  const r = Math.round(x * 10) / 10;
  if(Number.isInteger(r)) return String(r);
  return numLocale() === "en-GB" ? r.toFixed(1) : r.toFixed(1).replace(".", ",");
}

function pct(n){
  return `${Number(n || 0).toLocaleString(numLocale(), {maximumFractionDigits: 1})}%`;
}

function plotLayout(extra = {}){
  return {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: {family: "Inter, sans-serif", color: C.gray},
    margin: {l: 48, r: 18, t: 20, b: 58},
    colorway: ['#E77500', '#00A499', '#8C4799', '#498BCA', '#EAAA00', '#C8102E'], // orden comprobado con el validador de paleta (ver theme.js)
    xaxis: {gridcolor: "#ECF0F2", zeroline: false},
    yaxis: {gridcolor: "#ECF0F2", zeroline: false},
    hoverlabel: {bgcolor: "#fff", bordercolor: C.line, font: {color: C.gray}},
    ...extra
  };
}

function plotConfig(){
  return {displayModeBar: false, responsive: true, locale: "es"};
}

function setOptions(select, values, allLabel){
  select.innerHTML = "";
  if(allLabel){
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = allLabel;
    select.appendChild(opt);
  }
  values.forEach(v => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = compactName(v);
    select.appendChild(opt);
  });
}

function allAcademics(){
  const s = new Set();
  state.data.forEach(row => {
    if(valid(row["PROFESOR GUIA"])) s.add(clean(row["PROFESOR GUIA"]));
    if(valid(row["PROFESOR COGUIA"])) s.add(clean(row["PROFESOR COGUIA"]));
  });
  return [...s].sort((a,b) => a.localeCompare(b, "es"));
}

/* Un enlace sirve si es una dirección web de verdad. En los datos hay
   celdas con texto que no es un enlace, así que no basta con que no esté
   vacía. */
function tieneEnlace(row){
  const v = clean(row.ENLACE || "");
  return /^https?:\/\//i.test(v);
}

/* Tipo de trabajo (filtro de la consulta): todo el pregrado, todo el posgrado o un programa.
   Usa los programas estandarizados: un trabajo de Civil con magíster aparece en los dos. */
function cumpleTipo(row, tipo){
  if(!tipo) return true;
  if(tipo === "pre") return esPregrado(row);
  if(tipo === "pos") return esPosgrado(row);
  return programsOf(row).includes(tipo);
}
function tipoEtiqueta(tipo){
  if(!tipo) return tt("filter.type.all", "Todos los trabajos");
  if(tipo === "pre") return tt("filter.type.pre", "Todo el pregrado");
  if(tipo === "pos") return tt("filter.type.pos", "Todo el posgrado");
  return programName(tipo);
}
/* Es el único selector de programa del módulo: filtra Resumen, catálogo, perfiles, análisis,
   informes y asistente. La lista trae todos los programas de la base y cada opción muestra
   cuántos trabajos tiene con el resto de la consulta, así se ve antes de elegir cuál queda vacío. */
function fillTipoOptions(){
  const sel = el("f_tipo"); if(!sel) return;
  const actual = sel.value;
  const esc = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const claves = state.data.flatMap(r => programasDe(r).map(p => p.clave));
  sel.innerHTML = `<option value="">${esc(tt("filter.type.all", "Todos los trabajos"))}</option>` +
    opcionesProgramas(claves, {pre: tt("filter.type.pre", "Todo el pregrado"), pos: tt("filter.type.pos", "Todo el posgrado")});
  sel.value = [...sel.options].some(o => o.value === actual) ? actual : "";
  if(state.baseTipo) contarTipos(state.baseTipo);
}
/* base: los trabajos que cumplen la consulta sin contar el tipo de trabajo */
function contarTipos(base){
  const sel = el("f_tipo"); if(!sel) return;
  [...sel.options].forEach(o => {
    if(o.dataset.nombre === undefined) o.dataset.nombre = o.textContent;
    o.textContent = o.dataset.nombre + " (" + fmt(base.filter(r => cumpleTipo(r, o.value)).length) + ")";
  });
}

function applyFilters(){
  const yMin = Number(el("y_min").value);
  const yMax = Number(el("y_max").value);
  const lo = Math.min(yMin, yMax);
  const hi = Math.max(yMin, yMax);
  const inst = el("f_institucion").value;
  const dep = el("f_departamento").value;
  const enl = el("f_enlace") ? el("f_enlace").value : "";
  const tipo = el("f_tipo") ? el("f_tipo").value : "";
  state.years = [lo, hi];

  const base = state.data.filter(row => {
    const y = yearOf(row);
    if(!y || y < lo || y > hi) return false;
    if(inst && clean(row.UNIVERSIDAD) !== inst) return false;
    if(dep && clean(row.DEPARTAMENTO) !== dep) return false;
    /* Enlace al repositorio. De 898 memorias, 790 tienen enlace. Las que
       faltan son casi todas del último año, que aún no están publicadas
       en el repositorio, más algunas fichas que quedaron a medio llenar.
       Este filtro sirve para listarlas y salir a buscarlas. */
    if(enl === "si" && !tieneEnlace(row)) return false;
    if(enl === "no" && tieneEnlace(row)) return false;
    return true;
  });
  state.baseTipo = base;
  state.filtered = tipo ? base.filter(row => cumpleTipo(row, tipo)) : base;
  contarTipos(base);

  updateYearFill();
  renderAll();
}

// Nombre institucional legible (minúsculas en conectores)
function prettyOrg(s){
  const low = new Set(["de","del","la","las","los","el","y","en","e","da","do"]);
  return titleCase(s).split(" ").map((w,i) => (i>0 && low.has(w.toLocaleLowerCase("es-CL"))) ? w.toLocaleLowerCase("es-CL") : w).join(" ");
}

// Departamentos disponibles según la institución elegida (cascada)
function populateDepartamentos(){
  const inst = el("f_institucion").value;
  const deps = [...new Set(state.data.filter(r => !inst || clean(r.UNIVERSIDAD) === inst).map(r => clean(r.DEPARTAMENTO)).filter(Boolean))].sort((a,b) => a.localeCompare(b, "es"));
  const cur = el("f_departamento").value;
  const sel = el("f_departamento");
  sel.innerHTML = deps.map(d => `<option value="${d.replace(/"/g,"&quot;")}">${prettyOrg(d)}</option>`).join("");
  if(deps.includes(cur)) sel.value = cur;
}

function updateYearFill(){
  const min = Number(el("y_min").min);
  const max = Number(el("y_min").max);
  const [lo, hi] = state.years;
  el("y_lo").textContent = lo;
  el("y_hi").textContent = hi;
  const left = ((lo - min) / (max - min)) * 100;
  const right = 100 - ((hi - min) / (max - min)) * 100;
  el("y_fill").style.left = `calc(10px + (100% - 20px) * ${left / 100})`;
  el("y_fill").style.right = `calc(10px + (100% - 20px) * ${right / 100})`;
  // Si los tiradores quedan juntos, arriba va el que todavía puede moverse hacia el centro
  el("y_min").style.zIndex = (lo === hi && hi > (min + max) / 2) ? "3" : "";
}

