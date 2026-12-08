# completar_datos_panel.R
#
# Baja las fuentes oficiales que le faltan al panel de eficiencia hospitalaria y las resume por
# hospital y año en archivos chicos, para adjuntarlos en el chat. Todo lo que baja es público.
#
#  1. DEIS, Estadísticas Hospitalarias (REM 20): consolidado 2014-2023, año 2024 y 2025 si ya está
#     publicado. Por establecimiento trae días cama disponibles y ocupados, egresos, fallecidos,
#     índice ocupacional, promedio de días de estada, índice de rotación y letalidad. Cada hoja se
#     guarda tal cual, sin interpretarla, para revisarla al integrarla al panel.
#  2. DEIS, Sistema de Atenciones de Urgencia, 2014 a 2025: atenciones por establecimiento, causa y
#     semana. Se suman por establecimiento, año y causa.
#  3. FONASA, bases GRD públicas 2019 a 2025: un egreso por fila con su hospital y su peso GRD. Se
#     suman por hospital, año y tipo de actividad (egresos, suma de pesos, fallecidos, días de estada).
#
# Deja todo en la carpeta salida_panel y lo empaqueta en salida_panel.tar.gz, que es el archivo para
# adjuntar. Los archivos bajados quedan en fuentes_panel (las bases GRD pesan cientos de MB).
#
# Uso: Rscript completar_datos_panel.R
# Necesita los paquetes data.table y readxl (install.packages(c("data.table", "readxl"))).
# Si una descarga falla o se corta, basta con volver a correrlo: retoma lo que ya estaba bajado.

suppressPackageStartupMessages({
  library(data.table)
  library(readxl)
})
options(timeout = 7200, warn = 1)

DIR_FUENTES <- "fuentes_panel"
DIR_SALIDA <- "salida_panel"
dir.create(DIR_FUENTES, showWarnings = FALSE)
dir.create(DIR_SALIDA, showWarnings = FALSE)

DEIS <- "https://repositoriodeis.minsal.cl"
FONASA <- "https://adjuntos.fonasa.gob.cl/assets/datos-abiertos/Financiamiento_y_Gasto_en_Salud"
ANIOS_URGENCIA <- 2014:2025
ANIOS_GRD <- 2019:2025
ESTADISTICAS <- list(
  c("2014_2023", "ContenidoSitioWeb2020/REM20/Consolidado%20Estad%C3%ADsticas%20Hospitalarias%202014-2023.xlsx"),
  c("2024", "ContenidoSitioWeb2020/REM20/Estad%C3%ADsticas%20Hospitalarias%20A%C3%B1o%202024.xlsx"),
  c("2025", "ContenidoSitioWeb2020/REM20/Estad%C3%ADsticas%20Hospitalarias%20A%C3%B1o%202025.xlsx")
)

# PANEL_SIN_RED=1 procesa solo lo que ya está en fuentes_panel, sin bajar nada (sirve para probar)
SIN_RED <- Sys.getenv("PANEL_SIN_RED") == "1"
INTENTOS <- as.integer(Sys.getenv("PANEL_INTENTOS", "6"))

registro <- list()
registrar <- function(url, archivo, estado) {
  existe <- file.exists(archivo)
  registro[[length(registro) + 1]] <<- data.table(
    url = url, archivo = basename(archivo), bytes = if (existe) file.size(archivo) else NA_real_,
    md5 = if (existe) unname(tools::md5sum(archivo)) else NA_character_,
    fecha = format(Sys.time(), "%Y-%m-%d %H:%M"), estado = estado)
}

# una página de error (HTML) no es un archivo de datos
es_html <- function(f) {
  cab <- readBin(f, "raw", 200)
  txt <- rawToChar(cab[cab > as.raw(0) & cab < as.raw(128)])
  grepl("<!doctype|<html", txt, ignore.case = TRUE, useBytes = TRUE)
}

estado_http <- function(url) {
  h <- tryCatch(curlGetHeaders(url), error = function(e) NULL)
  if (is.null(h)) return(NA_integer_)
  as.integer(attr(h, "status"))
}

# baja con reintentos; un 404 se da por "no publicado" y no se insiste
bajar <- function(url, destino, intentos = INTENTOS) {
  if (file.exists(destino) && file.size(destino) > 1000 && !es_html(destino)) {
    registrar(url, destino, "ya estaba")
    return(TRUE)
  }
  if (SIN_RED) {
    registrar(url, destino, "sin red")
    return(FALSE)
  }
  for (i in seq_len(intentos)) {
    st <- estado_http(url)
    if (!is.na(st) && st == 404) {
      message("  no publicado (404): ", basename(destino))
      registrar(url, destino, "no publicado")
      return(FALSE)
    }
    parcial <- paste0(destino, ".parcial")
    ok <- tryCatch({
      download.file(url, parcial, mode = "wb", quiet = TRUE)
      TRUE
    }, error = function(e) FALSE, warning = function(w) FALSE)
    if (ok && file.exists(parcial) && file.size(parcial) > 1000 && !es_html(parcial)) {
      file.rename(parcial, destino)
      registrar(url, destino, "bajado")
      return(TRUE)
    }
    if (file.exists(parcial)) file.remove(parcial)
    espera <- min(120, 10 * 2^(i - 1))
    message(sprintf("  intento %d falló (estado %s); espero %d s", i, ifelse(is.na(st), "sin respuesta", st), espera))
    Sys.sleep(espera)
  }
  registrar(url, destino, "falló")
  FALSE
}

# nombres de columna comparables: minúsculas, sin tildes ni espacios
normal <- function(x) {
  x <- iconv(x, to = "ASCII//TRANSLIT")
  gsub("[^a-z0-9]", "", tolower(x))
}
buscar_col <- function(nombres, patron) {
  i <- grep(patron, normal(nombres))
  if (length(i)) nombres[i[1]] else NA_character_
}
limpia <- function(x) gsub("[^A-Za-z0-9]+", "_", iconv(x, to = "ASCII//TRANSLIT"))
# números con coma o punto decimal ("0,4384" o "0.4384")
num <- function(x) suppressWarnings(as.numeric(gsub(",", ".", trimws(x))))

# ------------------------------------------------------------------ 1. estadísticas hospitalarias
message("1/3 DEIS, Estadísticas Hospitalarias (REM 20)")
for (e in ESTADISTICAS) {
  destino <- file.path(DIR_FUENTES, sprintf("estadisticas_hospitalarias_%s.xlsx", e[1]))
  if (!bajar(file.path(DEIS, e[2]), destino)) next
  hojas <- excel_sheets(destino)
  for (h in hojas) {
    d <- read_excel(destino, sheet = h, col_names = FALSE, col_types = "text", .name_repair = "minimal")
    if (!nrow(d)) next
    salida <- file.path(DIR_SALIDA, sprintf("estadisticas_%s_%s.csv", e[1], limpia(h)))
    fwrite(as.data.table(d), salida, bom = TRUE, col.names = FALSE, encoding = "UTF-8")
    message(sprintf("  %s, hoja «%s»: %d filas", e[1], h, nrow(d)))
  }
}

# ------------------------------------------------------------------ 2. urgencias
message("2/3 DEIS, Atenciones de urgencia")
urg <- list()
muestras <- list()
for (y in ANIOS_URGENCIA) {
  destino <- file.path(DIR_FUENTES, sprintf("AtencionesUrgencia%d.zip", y))
  if (!bajar(sprintf("%s/SistemaAtencionesUrgencia/AtencionesUrgencia%d.zip", DEIS, y), destino)) next
  tmp <- file.path(tempdir(), sprintf("urg%d", y))
  dir.create(tmp, showWarnings = FALSE)
  archivos <- unzip(destino, exdir = tmp)
  archivos <- archivos[grepl("\\.(csv|txt)$", archivos, ignore.case = TRUE)]
  for (f in archivos) {
    d <- fread(f, sep = "auto", fill = TRUE, encoding = "Latin-1", colClasses = "character", showProgress = FALSE)
    n <- names(d)
    c_id <- buscar_col(n, "^idestablecimiento$|^codigoestablecimiento$|^idestab|^codestab|establecimientoid")
    c_nom <- buscar_col(n, "^nestablecimiento$|nombreestablecimiento|glosaestablecimiento")
    c_causa <- buscar_col(n, "^idcausa$|^codigocausa$|^idcau")
    c_glosa <- buscar_col(n, "^glosacausa$|^causa$|nombrecausa")
    c_total <- buscar_col(n, "^total$|^totalatenciones$")
    c_anio <- buscar_col(n, "^anio$|^ano$|^agno$|^year$")
    if (anyNA(c(c_id, c_causa, c_total))) {
      message(sprintf("  %s: no reconocí las columnas; guardo una muestra para revisarla", basename(f)))
      muestras[[length(muestras) + 1]] <- cbind(archivo = basename(f), head(d, 2000))
      next
    }
    d[, total_n := num(get(c_total))]
    d[, anio_n := if (!is.na(c_anio)) as.integer(get(c_anio)) else y]
    agg <- d[, .(total = sum(total_n, na.rm = TRUE), filas = .N),
             by = .(anio = anio_n, id_establecimiento = get(c_id), nombre = if (!is.na(c_nom)) get(c_nom) else NA_character_,
                    id_causa = get(c_causa), causa = if (!is.na(c_glosa)) get(c_glosa) else NA_character_)]
    urg[[length(urg) + 1]] <- agg
    message(sprintf("  %d: %d filas leídas, %d establecimientos", y, nrow(d), uniqueN(agg$id_establecimiento)))
  }
  unlink(tmp, recursive = TRUE)
}
if (length(urg)) fwrite(rbindlist(urg, fill = TRUE), file.path(DIR_SALIDA, "urgencias_por_causa.csv"), bom = TRUE, encoding = "UTF-8")
if (length(muestras)) fwrite(rbindlist(muestras, fill = TRUE), file.path(DIR_SALIDA, "urgencias_muestra_no_reconocida.csv"), bom = TRUE, encoding = "UTF-8")

# ------------------------------------------------------------------ 3. GRD
message("3/3 FONASA, bases GRD públicas")
# las bases vienen en UTF-8, UTF-16 o Latin-1 según el año: se mira el comienzo del archivo
codificacion <- function(f) {
  b <- readBin(f, "raw", 4)
  if (length(b) >= 2 && b[1] == as.raw(0xFF) && b[2] == as.raw(0xFE)) return("UTF-16LE")
  if (length(b) >= 2 && b[1] == as.raw(0xFE) && b[2] == as.raw(0xFF)) return("UTF-16BE")
  muestra <- readBin(f, "raw", 2e6)
  if (any(muestra[seq(2, min(length(muestra), 2000), 2)] == as.raw(0))) return("UTF-16LE")
  txt <- rawToChar(muestra[muestra != as.raw(0)])
  if (!is.na(iconv(txt, "UTF-8", "UTF-8"))) "UTF-8" else "latin1"
}
a_utf8 <- function(f, enc) {
  if (enc %in% c("UTF-8", "latin1")) return(f)
  message("  convirtiendo desde ", enc, " (puede tardar unos minutos)")
  salida <- paste0(f, ".utf8")
  ent <- file(f, open = "r", encoding = enc)
  sal <- file(salida, open = "w", encoding = "UTF-8")
  repeat {
    l <- readLines(ent, n = 200000, warn = FALSE)
    if (!length(l)) break
    writeLines(sub("^﻿", "", l), sal)
  }
  close(ent)
  close(sal)
  salida
}
fecha <- function(x) {
  x <- substr(trimws(x), 1, 10)
  for (fmt in c("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d")) {
    d <- as.IDate(x, format = fmt)
    if (mean(!is.na(d[x != ""])) > 0.9) return(d)
  }
  as.IDate(rep(NA_character_, length(x)))
}
grd <- list()
for (y in ANIOS_GRD) {
  destino <- file.path(DIR_FUENTES, sprintf("GRD_PUBLICO_%d.zip", y))
  if (!bajar(sprintf("%s/GRD_PUBLICO_%d.zip", FONASA, y), destino)) next
  tmp <- file.path(tempdir(), sprintf("grd%d", y))
  dir.create(tmp, showWarnings = FALSE)
  archivos <- unzip(destino, exdir = tmp)
  archivos <- archivos[grepl("\\.(txt|csv)$", archivos, ignore.case = TRUE)]
  if (!length(archivos)) { message("  ", y, ": el zip no trae un .txt o .csv"); next }
  f <- archivos[which.max(file.size(archivos))]
  enc <- codificacion(f)
  f8 <- a_utf8(f, enc)
  cab <- names(fread(f8, sep = "|", nrows = 0, encoding = if (enc == "latin1") "Latin-1" else "UTF-8"))
  c_hosp <- buscar_col(cab, "^codhospital$")
  c_peso <- buscar_col(cab, "^ir29301peso$|^peso$")
  c_act <- buscar_col(cab, "^tipoactividad$")
  c_alta <- buscar_col(cab, "^tipoalta$")
  c_ing <- buscar_col(cab, "^fechaingreso$")
  c_egr <- buscar_col(cab, "^fechaalta$|^fechaegreso$")
  if (anyNA(c(c_hosp, c_peso))) {
    message(sprintf("  %d: no encontré COD_HOSPITAL o IR_29301_PESO; columnas: %s", y, paste(cab, collapse = ", ")))
    fwrite(data.table(anio = y, columna = cab), file.path(DIR_SALIDA, sprintf("grd_%d_columnas.csv", y)))
    next
  }
  sel <- na.omit(c(c_hosp, c_peso, c_act, c_alta, c_ing, c_egr))
  d <- fread(f8, sep = "|", select = sel, colClasses = "character", quote = "",
             encoding = if (enc == "latin1") "Latin-1" else "UTF-8", showProgress = FALSE)
  d[, peso := num(get(c_peso))]
  d[, fallecido := if (!is.na(c_alta)) toupper(trimws(get(c_alta))) == "FALLECIDO" else NA]
  d[, estada := if (!is.na(c_ing) && !is.na(c_egr)) as.integer(fecha(get(c_egr)) - fecha(get(c_ing))) else NA_integer_]
  agg <- d[, .(egresos = .N, con_peso = sum(!is.na(peso)), suma_peso = sum(peso, na.rm = TRUE),
               fallecidos = sum(fallecido, na.rm = TRUE), dias_estada = sum(pmax(estada, 0L), na.rm = TRUE)),
           by = .(cod_hospital = get(c_hosp), tipo_actividad = if (!is.na(c_act)) get(c_act) else "SIN DATO")]
  agg[, `:=`(anio = y, codificacion = enc)]
  grd[[length(grd) + 1]] <- agg
  message(sprintf("  %d (%s): %d egresos, %d hospitales", y, enc, nrow(d), uniqueN(agg$cod_hospital)))
  rm(d)
  unlink(tmp, recursive = TRUE)
}
if (length(grd)) {
  todo <- rbindlist(grd, fill = TRUE)
  setcolorder(todo, c("anio", "cod_hospital", "tipo_actividad"))
  fwrite(todo, file.path(DIR_SALIDA, "grd_por_hospital.csv"), bom = TRUE, encoding = "UTF-8")
}

# ------------------------------------------------------------------ registro y paquete
fwrite(rbindlist(registro, fill = TRUE), file.path(DIR_SALIDA, "fuentes.csv"), bom = TRUE, encoding = "UTF-8")
paquete <- "salida_panel.tar.gz"
if (file.exists(paquete)) file.remove(paquete)
tar(paquete, files = DIR_SALIDA, compression = "gzip", tar = "internal")
message(sprintf("Listo: adjunta %s (%.1f MB) en el chat.", paquete, file.size(paquete) / 1e6))
