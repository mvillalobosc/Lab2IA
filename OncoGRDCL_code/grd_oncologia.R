## =============================================================================
## Perfiles de pacientes oncológicos en el GRD público de Chile (2019-2024)
## Pipeline completo en R: preparación de la cohorte, modelos y explicabilidad.
##
## Uso (en el servidor):
##   Rscript grd_oncologia.R <carpeta_con_GRD_PUBLICO_20XX.txt> <carpeta_salida> [etapa]
##   etapa = "preparacion" (sección 1), "comparacion" (solo las secciones 1.5 a
##   1.7, que necesitan la cohorte y los cortes de "preparacion"), "reingreso" (solo la 1.7), "modelos" (secciones 2 a 4),
##   "shap" (sección 5), "figuras" (solo la 1.8, que dibuja las figuras del manuscrito desde las tablas) o "todo" (por defecto). Las etapas "modelos" y "shap" usan la cohorte que deja
##   "preparacion" en <carpeta_salida>/modelos. Cada validación cruzada guarda un
##   punto de control en <carpeta_salida>/modelos; si la corrida se corta, al
##   relanzarla sigue desde el último punto guardado.
##   Paquetes: data.table, glmnet, ranger, xgboost, ggplot2, sandwich (y awk e iconv en el sistema).
##
## Decisiones de diseño (respecto del código de Branco y de su propuesta):
##   1. Cohorte: solo episodios con diagnóstico principal C00-C97 (como dice la
##      propuesta). No se mezclan episodios sin cáncer en el entrenamiento.
##   2. Atributos: solo información disponible al ingreso. Quedan fuera la
##      estadía, los procedimientos, los diagnósticos secundarios, la especialidad
##      de egreso y el tipo de actividad, que son insumos del agrupador IR-GRD o
##      se registran al alta.
##   3. Validación temporal: entrenamiento 2019-2023, prueba 2024.
##   4. Los valores desconocidos se conservan como categoría "UNKNOWN" en vez de
##      eliminar el episodio. Solo se excluyen episodios sin desenlace válido o
##      con edad imposible, y cada exclusión queda contada en una tabla.
##   5. Los terciles de consumo de recursos se calculan con el peso GRD de la
##      cohorte oncológica de entrenamiento y se aplican sin cambios a 2024.
## =============================================================================

suppressPackageStartupMessages({
  library(data.table)
})
## Locale UTF-8 para el manejo de texto (en servidores con locale POSIX)
invisible(suppressWarnings(Sys.setlocale("LC_CTYPE", "C.UTF-8")))

args <- commandArgs(trailingOnly = TRUE)
DIR_DATOS  <- if (length(args) >= 1) args[1] else "datos_grd"
DIR_SALIDA <- if (length(args) >= 2) args[2] else "Resultados_R"
ETAPA      <- if (length(args) >= 3) args[3] else "todo"

SEMILLA     <- 42
ANIOS       <- 2019:2024
ANIOS_TRAIN <- 2019:2023
ANIO_TEST   <- 2024

dir.create(file.path(DIR_SALIDA, "tablas"),  recursive = TRUE, showWarnings = FALSE)
dir.create(file.path(DIR_SALIDA, "figuras"), recursive = TRUE, showWarnings = FALSE)
dir.create(file.path(DIR_SALIDA, "modelos"), recursive = TRUE, showWarnings = FALSE)

guardar <- function(dt, nombre) fwrite(dt, file.path(DIR_SALIDA, "tablas", nombre))
log_msg <- function(...) cat(format(Sys.time(), "%H:%M:%S"), "|", ..., "\n")

## =============================================================================
## 1. PREPARACIÓN DE LA COHORTE
## =============================================================================

## -----------------------------------------------------------------------------
## 1.1 Lectura de los archivos anuales
## -----------------------------------------------------------------------------
## Cada año viene con una codificación distinta (UTF-8, UTF-8 con BOM, UTF-16,
## Latin-1). La codificación se detecta por los primeros bytes y, si no es UTF-8,
## el archivo se convierte con iconv al vuelo antes de leerlo.

COLUMNAS <- c("COD_HOSPITAL", "CIP_ENCRIPTADO", "ID_BENEFICIARIO", "SEXO",
              "FECHA_NACIMIENTO", "ETNIA", "PROVINCIA", "NACIONALIDAD",
              "PREVISION", "SERVICIO_SALUD", "TIPO_PROCEDENCIA", "TIPO_INGRESO",
              "FECHA_INGRESO", "SERVICIOINGRESO", "FECHAALTA", "TIPOALTA",
              "DIAGNOSTICO1", "IR_29301_PESO", "IR_29301_SEVERIDAD")
## Diagnósticos secundarios: no son atributos de los modelos. Se usan para marcar
## metástasis y cuidados paliativos, contar los diagnósticos codificados por año,
## identificar las condiciones crónicas del reingreso y los egresos con cáncer
## solo como diagnóstico secundario.
SECUNDARIOS <- paste0("DIAGNOSTICO", 2:35)
PATRON_CANCER <- "^C([0-8][0-9]|9[0-7])"     # C00-C97
PATRON_METASTASIS <- "^C7[7-9]"              # C77-C79
PATRON_PALIATIVO <- "^Z51\\.?5"               # Z51.5, cuidados paliativos
## Matriz de diagnósticos secundarios en mayúsculas y sin espacios ("" si no hay)
matriz_secundarios <- function(d) {
  sec <- intersect(SECUNDARIOS, names(d))
  S <- as.matrix(d[, ..sec]); S[is.na(S)] <- ""; toupper(trimws(S))
}
algun_secundario <- function(S, patron) rowSums(matrix(grepl(patron, S), nrow = nrow(S))) > 0
## Intervalo de confianza con errores estándar robustos por conglomerado (paciente u
## hospital), para los odds ratios de modelos en que una misma unidad aporta varios egresos.
ic_conglomerado <- function(m, conglomerado, termino) {
  V <- sandwich::vcovCL(m, cluster = conglomerado)
  b <- coef(m)[termino]; ee <- sqrt(diag(V)[termino])
  list(inf = exp(b - 1.96 * ee), sup = exp(b + 1.96 * ee))
}

detectar_codificacion <- function(ruta) {
  b <- readBin(ruta, "raw", n = 4)
  if (length(b) >= 2 && ((b[1] == as.raw(0xFF) && b[2] == as.raw(0xFE)) ||
                         (b[1] == as.raw(0xFE) && b[2] == as.raw(0xFF)))) return("UTF-16")
  if (length(b) >= 3 && b[1] == as.raw(0xEF) && b[2] == as.raw(0xBB) && b[3] == as.raw(0xBF)) return("UTF-8")
  muestra <- readBin(ruta, "raw", n = 5e6)
  txt <- rawToChar(muestra[muestra != as.raw(0)])
  if (validUTF8(txt)) "UTF-8" else "LATIN1"
}

## Las filas con un número de campos distinto al de la cabecera (p. ej. la línea
## 120127 de 2022, con 130 campos) se descartan con awk y se cuentan, porque fread
## detiene la lectura en la primera fila mal formada y perdería el resto del año.
leer_grd <- function(ruta, columnas = COLUMNAS) {
  enc <- detectar_codificacion(ruta)
  base <- if (enc == "UTF-8") sprintf("cat '%s'", ruta) else sprintf("iconv -f %s -t UTF-8 '%s'", enc, ruta)
  cmd_ok  <- paste(base, "| awk -F'|' 'NR==1{n=NF} NF==n'")
  cmd_mal <- paste(base, "| awk -F'|' 'NR==1{n=NF} NF!=n{m++} END{print m+0, NR-1}'")
  conteo <- as.numeric(strsplit(trimws(system(cmd_mal, intern = TRUE)), " ")[[1]])
  cabecera <- sub("^﻿", "", names(fread(cmd = cmd_ok, sep = "|", nrows = 0, quote = "")))
  sel <- intersect(columnas, cabecera)
  dt <- fread(cmd = cmd_ok, sep = "|", quote = "", select = sel, colClasses = "character",
              encoding = "UTF-8", showProgress = FALSE)
  setnames(dt, sub("^﻿", "", names(dt)))
  list(dt = dt, codificacion = enc, filas_mal_formadas = conteo[1], filas_archivo = conteo[2])
}

## -----------------------------------------------------------------------------
## 1.2 Funciones de limpieza y recodificación
## -----------------------------------------------------------------------------
## Las tablas de recodificación siguen las de Branco (notebook 08), escritas sin
## tildes porque el texto se normaliza antes de recodificar.

TILDES <- lapply(strsplit(c("Á A", "É E", "Í I", "Ó O", "Ú U", "Ü U", "Ñ N",
                            "á A", "é E", "í I", "ó O", "ú U", "ü U", "ñ N",
                            "À A", "È E", "Ì I", "Ò O", "Ù U"), " "), identity)

normalizar <- function(x) {
  x <- trimws(x)
  ## Se reemplazan tildes y eñes con gsub (chartr falla si R no corre en locale UTF-8)
  for (p in TILDES) x <- gsub(p[1], p[2], x, fixed = TRUE, useBytes = TRUE)
  x <- toupper(x)
  x[is.na(x) | x %in% c("", "NAN", "NA", "NULL", "NONE")] <- NA_character_
  x
}

recodificar <- function(x, mapa, desconocidos) {
  x <- normalizar(x)
  out <- unname(mapa[x])
  out[is.na(x) | x %in% desconocidos] <- "UNKNOWN"
  out[is.na(out)] <- "OTHER"
  out
}

## El formato se elige por expresión regular: as.Date("12-03-2023", "%Y-%m-%d")
## no da NA sino el año 12, así que probar formatos en cadena no sirve (2023 viene
## como dd-mm-aaaa).
parsear_fecha <- function(x) {
  x <- substr(trimws(x), 1, 10)
  f <- as.Date(rep(NA_character_, length(x)))
  formatos <- list(c("^[0-9]{4}-[0-9]{2}-[0-9]{2}$", "%Y-%m-%d"), c("^[0-9]{2}-[0-9]{2}-[0-9]{4}$", "%d-%m-%Y"),
                   c("^[0-9]{8}$", "%Y%m%d"), c("^[0-9]{2}/[0-9]{2}/[0-9]{4}$", "%d/%m/%Y"),
                   c("^[0-9]{4}/[0-9]{2}/[0-9]{2}$", "%Y/%m/%d"))
  for (fm in formatos) {
    i <- !is.na(x) & grepl(fm[1], x)
    if (any(i)) f[i] <- as.Date(x[i], format = fm[2])
  }
  f
}

categoria_cancer <- function(dx) {
  dx <- normalizar(dx)
  num <- suppressWarnings(as.integer(substr(dx, 2, 3)))
  es_c <- !is.na(dx) & substr(dx, 1, 1) == "C" & !is.na(num)
  cortes <- list(c(0, 14, "C00_C14"), c(15, 26, "C15_C26"), c(30, 39, "C30_C39"),
                 c(40, 41, "C40_C41"), c(43, 44, "C43_C44"), c(45, 49, "C45_C49"),
                 c(50, 50, "C50"), c(51, 58, "C51_C58"), c(60, 63, "C60_C63"),
                 c(64, 68, "C64_C68"), c(69, 72, "C69_C72"), c(73, 75, "C73_C75"),
                 c(76, 80, "C76_C80"), c(81, 96, "C81_C96"), c(97, 97, "C97"))
  out <- rep(NA_character_, length(dx))
  for (k in cortes) {
    i <- es_c & num >= as.integer(k[1]) & num <= as.integer(k[2])
    out[i] <- k[3]
  }
  out
}

MAPA_PREVISION <- c(
  "FONASA INSTITUCIONAL - (MAI) A" = "FONASA_A", "FONASA INSTITUCIONAL - (MAI) B" = "FONASA_B",
  "FONASA INSTITUCIONAL - (MAI) C" = "FONASA_C", "FONASA INSTITUCIONAL - (MAI) D" = "FONASA_D",
  "FONASA LIBRE ELECCION (FMLE_B)" = "FONASA_B", "FONASA LIBRE ELECCION (FMLE_C)" = "FONASA_C",
  "FONASA LIBRE ELECCION (FMLE_D)" = "FONASA_D", "PARTICULAR" = "PRIVATE", "ISAPRE" = "PRIVATE",
  "DIPRECA" = "ARMED_FORCES_POLICE", "CAPREDENA" = "ARMED_FORCES_POLICE",
  "CAJA DE PREVISION FFAA (SISA)" = "ARMED_FORCES_POLICE")
DESC_PREVISION <- c("NO IDENTIFICADA", "NO CONSIGNADO", "DESCONOCIDO")

MAPA_REGION <- c(
  "ARICA" = "ARICA_PARINACOTA", "PARINACOTA" = "ARICA_PARINACOTA",
  "IQUIQUE" = "TARAPACA", "TAMARUGAL" = "TARAPACA",
  "ANTOFAGASTA" = "ANTOFAGASTA", "EL LOA" = "ANTOFAGASTA", "TOCOPILLA" = "ANTOFAGASTA",
  "COPIAPO" = "ATACAMA", "HUASCO" = "ATACAMA", "CHANARAL" = "ATACAMA",
  "ELQUI" = "COQUIMBO", "LIMARI" = "COQUIMBO", "CHOAPA" = "COQUIMBO",
  "VALPARAISO" = "VALPARAISO", "MARGA MARGA" = "VALPARAISO", "SAN ANTONIO" = "VALPARAISO",
  "QUILLOTA" = "VALPARAISO", "SAN FELIPE" = "VALPARAISO", "LOS ANDES" = "VALPARAISO",
  "PETORCA" = "VALPARAISO", "ISLA DE PASCUA" = "VALPARAISO",
  "SANTIAGO" = "METROPOLITANA", "CORDILLERA" = "METROPOLITANA", "MAIPO" = "METROPOLITANA",
  "TALAGANTE" = "METROPOLITANA", "MELIPILLA" = "METROPOLITANA", "CHACABUCO" = "METROPOLITANA",
  "CACHAPOAL" = "OHIGGINS", "COLCHAGUA" = "OHIGGINS", "CARDENAL CARO" = "OHIGGINS",
  "TALCA" = "MAULE", "LINARES" = "MAULE", "CURICO" = "MAULE", "CAUQUENES" = "MAULE",
  "NUBLE" = "NUBLE", "DIGUILLIN" = "NUBLE", "PUNILLA" = "NUBLE", "ITATA" = "NUBLE",
  "CONCEPCION" = "BIOBIO", "BIO-BIO" = "BIOBIO", "BIOBIO" = "BIOBIO", "ARAUCO" = "BIOBIO",
  "CAUTIN" = "ARAUCANIA", "MALLECO" = "ARAUCANIA",
  "VALDIVIA" = "LOS_RIOS", "RANCO" = "LOS_RIOS",
  "LLANQUIHUE" = "LOS_LAGOS", "OSORNO" = "LOS_LAGOS", "CHILOE" = "LOS_LAGOS", "PALENA" = "LOS_LAGOS",
  "COIHAIQUE" = "AYSEN", "COYHAIQUE" = "AYSEN", "AISEN" = "AYSEN", "AYSEN" = "AYSEN",
  "GENERAL CARRERA" = "AYSEN", "CAPITAN PRAT" = "AYSEN",
  "MAGALLANES" = "MAGALLANES", "ULTIMA ESPERANZA" = "MAGALLANES",
  "TIERRA DEL FUEGO" = "MAGALLANES", "ANTARTICA CHILENA" = "MAGALLANES")

MAPA_MACROZONA <- c(
  "ARICA" = "NORTH", "IQUIQUE" = "NORTH", "ANTOFAGASTA" = "NORTH", "ATACAMA" = "NORTH", "COQUIMBO" = "NORTH",
  "VALPARAISO SAN ANTONIO" = "CENTRE", "VINA DEL MAR QUILLOTA" = "CENTRE", "ACONCAGUA" = "CENTRE",
  "LIBERTADOR B. O HIGGINS" = "CENTRE", "DEL MAULE" = "CENTRE",
  "METROPOLITANO NORTE" = "METROPOLITAN", "METROPOLITANO OCCIDENTE" = "METROPOLITAN",
  "METROPOLITANO CENTRAL" = "METROPOLITAN", "METROPOLITANO ORIENTE" = "METROPOLITAN",
  "METROPOLITANO SUR" = "METROPOLITAN", "METROPOLITANO SURORIENTE" = "METROPOLITAN",
  "NUBLE" = "CENTRE_SOUTH", "CONCEPCION" = "CENTRE_SOUTH", "TALCAHUANO" = "CENTRE_SOUTH",
  "BIOBIO" = "CENTRE_SOUTH", "ARAUCO" = "CENTRE_SOUTH", "ARAUCANIA NORTE" = "CENTRE_SOUTH",
  "ARAUCANIA SUR" = "CENTRE_SOUTH",
  "VALDIVIA" = "SOUTH_AUSTRAL", "OSORNO" = "SOUTH_AUSTRAL", "DEL RELONCAVI" = "SOUTH_AUSTRAL",
  "CHILOE" = "SOUTH_AUSTRAL", "AYSEN" = "SOUTH_AUSTRAL", "MAGALLANES" = "SOUTH_AUSTRAL")

MAPA_PROCEDENCIA <- c(
  "SERVICIO EMERGENCIA (DOMICILIO)" = "EMERGENCY_HOME",
  "APS URGENCIA (SAPU, SUR, SUC)" = "EMERGENCY_PRIMARY_CARE", "POSTA RURAL" = "EMERGENCY_PRIMARY_CARE",
  "CENTRO ESPECIALIDADES (CDT, CRS, CONSULTORIO ADOS. ESP)" = "OUTPATIENT_SPECIALIST",
  "CIRUGIA MAYOR AMBULATORIA (CMA)" = "OUTPATIENT_SPECIALIST",
  "HOSPITALIZACION DIURNA" = "OUTPATIENT_SPECIALIST",
  "HOSPITALIZACION DOMICILIARIA" = "OUTPATIENT_SPECIALIST",
  "PLAN DE RESOLUCION LE" = "OUTPATIENT_SPECIALIST", "ESTRATEGIA CRR" = "OUTPATIENT_SPECIALIST",
  "LISTA DE ESPERA" = "OUTPATIENT_SPECIALIST", "CARDIOCIRUGIA PAGO GRD" = "OUTPATIENT_SPECIALIST",
  "APS CONSULTORIO (CESFAM)" = "OUTPATIENT_PRIMARY_CARE",
  "OTROS HOSPITALES DE LA RED" = "TRANSFER_PUBLIC", "OTROS HOSPITALES RED NACIONAL" = "TRANSFER_PUBLIC",
  "UGCC" = "TRANSFER_PUBLIC",
  "CONSULTA PRIVADA" = "TRANSFER_PRIVATE",
  "OTRAS INSTITUCIONES SALUD (CLINICAS PRIVADAS, DE REHABILITAC" = "TRANSFER_PRIVATE",
  "OTRAS INSTITUCIONES (CARCEL, HOGARES DE ANCIANOS, SENAME, EC" = "CLOSED_INSTITUTION")
DESC_PROCEDENCIA <- c("DESCONOCIDO", "NO IDENTIFICADO")

MAPA_INGRESO <- c("URGENCIA" = "EMERGENCY", "NO PROGRAMADA" = "EMERGENCY",
                  "PROGRAMADA" = "ELECTIVE", "OBSTETRICA" = "OBSTETRIC")
DESC_INGRESO <- c("NO IDENTIFICADA", "DESCONOCIDO")

PUEBLOS <- c("MAPUCHE", "AYMARA", "RAPA NUI (PASCUENSE)", "DIAGUITA", "KAWESQAR", "QUECHUA",
             "YAGAN (YAMANA)", "COLLA", "LICAN ANTAI (ATACAMENO)")

servicio_ingreso <- function(x) {
  s <- normalizar(x)
  out <- rep("OTHER", length(s))
  reglas <- list(
    CRITICAL_CARE   = c("INTENSIV", "UCI", "INTERMEDIO", "UTI", "CORONARI", "EMERGENCIA", "QUEMADOS", "AGUDOS"),
    ONCOLOGY        = c("ONCOLOG"),
    PAEDIATRICS     = c("PEDIATR", "INFANTIL", "NINO", "NEONATOLOG", "CUNA", "INCUBADORA", "LACTANTE", "INFANCIA"),
    OBSTETRICS_GYN  = c("OBSTETR", "GINECOL", "PUERPERIO", "EMBARAZO", "MATERNIDAD"),
    NEURO_PSYCH     = c("PSIQUIATR", "NEUROL", "FORENSE"),
    SURGICAL        = c("CIRUG", "QUIRURG", "RECUPERACION", "PABELLON", "CMA", "TRAUMATOLOG",
                        "OFTALMOLOG", "UROLOG", "MAXILO", "OTORRINO"),
    INTERNAL_MED    = c("MEDICIN", "MEDICA", "MEDICO", "PENSIONADO", "GERIATR", "TRANSPLANTE",
                        "INFECCIOSOS", "DIABETES"))
  asignado <- rep(FALSE, length(s))
  for (nm in names(reglas)) {
    i <- !asignado & !is.na(s) & grepl(paste(reglas[[nm]], collapse = "|"), s)
    out[i] <- nm; asignado[i] <- TRUE
  }
  out[is.na(s) | s %in% c("DESCONOCIDO", "NULOS", "OTRA")] <- "UNKNOWN"
  out
}

## -----------------------------------------------------------------------------
## 1.3 Construcción de la cohorte año por año
## -----------------------------------------------------------------------------

preparar_cohorte <- function() {
  flujo <- list(); valores_no_mapeados <- list(); cohortes <- list()
  for (anio in ANIOS) {
    ruta <- list.files(DIR_DATOS, pattern = sprintf("GRD.*%d.*\\.txt$", anio), full.names = TRUE)
    if (length(ruta) != 1) stop(sprintf("Se esperaba un archivo GRD para %d en %s y hay %d", anio, DIR_DATOS, length(ruta)))
    log_msg("Leyendo", basename(ruta))
    lec <- leer_grd(ruta, c(COLUMNAS, SECUNDARIOS)); d <- lec$dt
    n0 <- nrow(d)

    d[, CATEGORIA_CANCER := categoria_cancer(DIAGNOSTICO1)]
    d <- d[!is.na(CATEGORIA_CANCER)]
    n1 <- nrow(d)

    ## Marcadores tomados de los diagnósticos secundarios (no entran a los modelos)
    S <- matriz_secundarios(d)
    d[, METASTASIS := algun_secundario(S, PATRON_METASTASIS)]
    d[, PALLIATIVE_CODE := algun_secundario(S, PATRON_PALIATIVO)]
    d[, N_SECONDARY := rowSums(S != "")]
    rm(S)

    ## Desenlaces
    alta <- normalizar(d$TIPOALTA)
    d[, MORTALIDAD := fifelse(alta == "FALLECIDO", 1L, 0L)]
    alta_valida <- !is.na(alta) & !alta %in% c("NO IDENTIFICADA", "DESCONOCIDO")
    sev <- suppressWarnings(as.integer(trimws(d$IR_29301_SEVERIDAD)))
    d[, SEVERIDAD := fifelse(sev %in% 0:3, sev, NA_integer_)]
    d[, PESO_GRD := suppressWarnings(as.numeric(gsub(",", ".", trimws(IR_29301_PESO), fixed = TRUE)))]
    ok_desenlace <- alta_valida & !is.na(d$SEVERIDAD) & !is.na(d$PESO_GRD)
    excl_alta <- sum(!alta_valida); excl_sev <- sum(alta_valida & is.na(d$SEVERIDAD))
    excl_peso <- sum(alta_valida & !is.na(d$SEVERIDAD) & is.na(d$PESO_GRD))
    d <- d[ok_desenlace]
    n2 <- nrow(d)

    ## Edad al ingreso
    f_ing <- parsear_fecha(d$FECHA_INGRESO); f_nac <- parsear_fecha(d$FECHA_NACIMIENTO)
    d[, EDAD := as.numeric(f_ing - f_nac) / 365.25]
    ok_edad <- !is.na(d$EDAD) & d$EDAD >= 0 & d$EDAD <= 110
    d <- d[ok_edad]
    n3 <- nrow(d)

    ## Atributos disponibles al ingreso
    sexo <- normalizar(d$SEXO)
    d[, SEX := fifelse(sexo == "HOMBRE", "MALE", fifelse(sexo == "MUJER", "FEMALE", "UNKNOWN"))]
    etnia <- normalizar(d$ETNIA)
    d[, INDIGENOUS := fifelse(etnia %in% PUEBLOS, "YES",
                       fifelse(etnia %in% c("NINGUNO", "NINGUNA", "OTRO"), "NO", "UNKNOWN"))]
    nac <- normalizar(d$NACIONALIDAD)
    d[, FOREIGN := fifelse(is.na(nac) | nac == "DESCONOCIDO", "UNKNOWN", fifelse(nac == "CHILE", "NO", "YES"))]
    d[, INSURANCE := recodificar(PREVISION, MAPA_PREVISION, DESC_PREVISION)]
    d[, REGION := recodificar(PROVINCIA, MAPA_REGION, c("DESCONOCIDO"))]
    d[, HEALTH_SERVICE_ZONE := recodificar(SERVICIO_SALUD, MAPA_MACROZONA, c("DESCONOCIDO", "NO APLICA", "IGNORADO"))]
    d[, ADMISSION_SOURCE := recodificar(TIPO_PROCEDENCIA, MAPA_PROCEDENCIA, DESC_PROCEDENCIA)]
    d[, ADMISSION_TYPE := recodificar(TIPO_INGRESO, MAPA_INGRESO, DESC_INGRESO)]
    d[, ADMISSION_WARD := servicio_ingreso(SERVICIOINGRESO)]

    ## Valores originales que quedaron como OTHER, para revisar las tablas de recodificación
    for (v in list(c("PREVISION", "INSURANCE"), c("PROVINCIA", "REGION"), c("SERVICIO_SALUD", "HEALTH_SERVICE_ZONE"),
                   c("TIPO_PROCEDENCIA", "ADMISSION_SOURCE"), c("TIPO_INGRESO", "ADMISSION_TYPE"))) {
      i <- d[[v[2]]] == "OTHER"
      if (any(i)) valores_no_mapeados[[length(valores_no_mapeados) + 1]] <-
        data.table(anio = anio, variable = v[1], valor = normalizar(d[[v[1]]][i]))[, .N, by = .(anio, variable, valor)]
    }

    ## Identificador de paciente (para validación cruzada agrupada)
    id <- if ("CIP_ENCRIPTADO" %in% names(d)) d$CIP_ENCRIPTADO else d$ID_BENEFICIARIO
    id <- normalizar(id); id <- sub("\\.0$", "", id)
    sin_id <- is.na(id) | id %in% c("SIN INFORMACION")
    id[sin_id] <- paste0("SINID_", anio, "_", which(sin_id))
    d[, PATIENT_ID := paste0(fifelse(anio <= 2021, "A_", "B_"), id)]
    d[, ANIO := anio]

    cohortes[[as.character(anio)]] <- d[, .(ANIO, PATIENT_ID, COD_HOSPITAL, AGE = EDAD, SEX, INDIGENOUS, FOREIGN,
                                            INSURANCE, REGION, HEALTH_SERVICE_ZONE, ADMISSION_SOURCE,
                                            ADMISSION_TYPE, ADMISSION_WARD, CANCER_GROUP = CATEGORIA_CANCER,
                                            MORTALIDAD, SEVERIDAD, PESO_GRD, METASTASIS, PALLIATIVE_CODE, N_SECONDARY)]
    flujo[[as.character(anio)]] <- data.table(
      anio = anio, codificacion = lec$codificacion, filas_archivo = lec$filas_archivo,
      filas_mal_formadas = lec$filas_mal_formadas, episodios_leidos = n0,
      diagnostico_principal_C00_C97 = n1, excluidos_tipo_alta_desconocido = excl_alta,
      excluidos_severidad_invalida = excl_sev, excluidos_peso_invalido = excl_peso,
      excluidos_edad_invalida = n2 - n3, cohorte_final = n3)
    rm(d, lec); gc(verbose = FALSE)
  }
  coh <- rbindlist(cohortes)
  flujo <- rbindlist(flujo)
  flujo <- rbind(flujo, flujo[, c(list(anio = NA_integer_, codificacion = "TOTAL"),
                                  lapply(.SD, sum)), .SDcols = -c("anio", "codificacion")])
  guardar(flujo, "01_flujo_cohorte.csv")
  if (length(valores_no_mapeados)) guardar(rbindlist(valores_no_mapeados)[order(-N)], "01_valores_no_mapeados.csv")

  ## Terciles de consumo: cortes calculados solo con entrenamiento (2019-2023)
  cortes <- quantile(coh[ANIO %in% ANIOS_TRAIN, PESO_GRD], c(1/3, 2/3), names = FALSE, type = 7)
  coh[, CONSUMO := fifelse(PESO_GRD <= cortes[1], 0L, fifelse(PESO_GRD <= cortes[2], 1L, 2L))]
  guardar(data.table(corte = c("tercil_1", "tercil_2"), peso_grd = cortes), "01_cortes_terciles_peso.csv")

  ## Pacientes de 2024 que ya aparecen en 2022-2023 (mismo sistema de identificador)
  ids_2024 <- unique(coh[ANIO == ANIO_TEST & !grepl("SINID", PATIENT_ID), PATIENT_ID])
  ids_prev <- unique(coh[ANIO %in% 2022:2023, PATIENT_ID])
  guardar(data.table(pacientes_2024 = length(ids_2024), presentes_en_2022_2023 = sum(ids_2024 %in% ids_prev),
                     episodios_2024 = coh[ANIO == ANIO_TEST, .N],
                     episodios_2024_de_esos_pacientes = coh[ANIO == ANIO_TEST & PATIENT_ID %in% ids_prev, .N]),
          "01_solapamiento_pacientes_2024.csv")

  fwrite(coh, file.path(DIR_SALIDA, "modelos", "cohorte_oncologica.csv"))
  coh
}

## -----------------------------------------------------------------------------
## 1.4 Descripción de la cohorte
## -----------------------------------------------------------------------------

describir_cohorte <- function(coh) {
  coh[, CONJUNTO := fifelse(ANIO %in% ANIOS_TRAIN, "train_2019_2023", "test_2024")]
  desenlaces <- rbind(
    coh[, .(variable = "MORTALIDAD", nivel = as.character(MORTALIDAD))],
    coh[, .(variable = "SEVERIDAD", nivel = as.character(SEVERIDAD))],
    coh[, .(variable = "CONSUMO", nivel = as.character(CONSUMO))])
  desenlaces[, ANIO := rep(coh$ANIO, 3)]
  tab <- desenlaces[, .N, by = .(variable, nivel, ANIO)][, pct := round(100 * N / sum(N), 2), by = .(variable, ANIO)]
  guardar(dcast(tab, variable + nivel ~ ANIO, value.var = c("N", "pct")), "02_desenlaces_por_anio.csv")

  cat_vars <- c("SEX", "INDIGENOUS", "FOREIGN", "INSURANCE", "REGION", "HEALTH_SERVICE_ZONE",
                "ADMISSION_SOURCE", "ADMISSION_TYPE", "ADMISSION_WARD", "CANCER_GROUP")
  desc <- rbindlist(lapply(cat_vars, function(v) {
    coh[, .(N = .N), by = c("CONJUNTO", v)][, pct := round(100 * N / sum(N), 2), by = CONJUNTO][
      , .(variable = v, nivel = get(v), CONJUNTO, N, pct)]
  }))
  guardar(dcast(desc, variable + nivel ~ CONJUNTO, value.var = c("N", "pct")), "02_atributos_categoricos.csv")
  guardar(coh[, .(N = .N, edad_media = round(mean(AGE), 2), edad_de = round(sd(AGE), 2),
                  edad_mediana = round(median(AGE), 2), mortalidad_pct = round(100 * mean(MORTALIDAD), 2)),
              by = CONJUNTO], "02_resumen_conjuntos.csv")
  ## Codificación por año: cuántos diagnósticos secundarios se registran por egreso.
  ## El agrupador asigna la severidad con esos diagnósticos, así que esta tabla
  ## permite leer la tendencia de la severidad junto con la de la codificación.
  guardar(coh[, .(egresos = .N, hospitales = uniqueN(COD_HOSPITAL), pct_severidad3 = round(100 * mean(SEVERIDAD == 3), 2),
                  pct_severidad0 = round(100 * mean(SEVERIDAD == 0), 2),
                  secundarios_media = round(mean(N_SECONDARY), 2), secundarios_mediana = median(N_SECONDARY),
                  pct_sin_secundarios = round(100 * mean(N_SECONDARY == 0), 2),
                  pct_metastasis = round(100 * mean(METASTASIS), 2), pct_codigo_paliativo = round(100 * mean(PALLIATIVE_CODE), 2)),
              keyby = ANIO], "02_codificacion_por_anio.csv")
  coh[, CONJUNTO := NULL]
  invisible(NULL)
}

## -----------------------------------------------------------------------------
## 1.5 Comparación con los egresos sin cáncer
## -----------------------------------------------------------------------------
## Se leen de nuevo los seis archivos completos y se aplican las mismas reglas de
## validez que a la cohorte (tipo de alta, severidad, peso GRD y edad). Un egreso
## es "con cáncer" si su diagnóstico principal está entre C00 y C97; el resto son
## "sin cáncer". La comparación es descriptiva y no entra en los modelos.
## El grupo de referencia son los egresos de adultos (18 años o más) sin cáncer y
## sin diagnóstico principal obstétrico (O00-O99), porque los partos y la
## pediatría no son comparables con la hospitalización oncológica de adultos.
##   15_cancer_vs_sin_cancer.csv     egresos, edad, sexo femenino, ingreso de
##       urgencia, mortalidad, severidad 3, peso GRD, consumo alto (peso sobre el
##       segundo tercil de la cohorte oncológica de entrenamiento) y estadía, para
##       todas las edades (solo como referencia) y para adultos no obstétricos.
##   15_cancer_vs_sin_cancer_or.csv  odds ratio del egreso con cáncer frente al
##       sin cáncer en adultos no obstétricos, para muerte, severidad 3 y consumo
##       alto, con cuatro ajustes: (1) grupo de edad quinquenal, sexo y previsión
##       (las mismas covariables de Souza-Lima et al., Rev Med Chil 2026); (2) lo
##       anterior más el año; (3) lo anterior más el tipo de ingreso; (4) el ajuste
##       2 por separado en los ingresos electivos y en los de urgencia. El modelo
##       se ajusta sobre los conteos agregados por celda de covariables, lo que da
##       el mismo estimador que sobre los egresos individuales.
##   15_cancer_secundario.csv        egresos válidos con cáncer como diagnóstico
##       principal y egresos con cáncer solo entre los diagnósticos secundarios
##       (se separan los que tienen una sesión de tratamiento, Z51, como diagnóstico
##       principal), con sus muertes hospitalarias.
comparar_sin_cancer <- function() {
  corte_alto <- fread(file.path(DIR_SALIDA, "tablas", "01_cortes_terciles_peso.csv"))[corte == "tercil_2", peso_grd]
  partes <- list()
  for (anio in ANIOS) {
    ruta <- list.files(DIR_DATOS, pattern = sprintf("GRD.*%d.*\\.txt$", anio), full.names = TRUE)
    log_msg("Comparación sin cáncer, leyendo", basename(ruta))
    d <- leer_grd(ruta, c(COLUMNAS, SECUNDARIOS))$dt
    cancer_sec <- algun_secundario(matriz_secundarios(d), PATRON_CANCER)
    d[, (intersect(SECUNDARIOS, names(d))) := NULL]; gc(verbose = FALSE)
    alta <- normalizar(d$TIPOALTA)
    sev <- suppressWarnings(as.integer(trimws(d$IR_29301_SEVERIDAD)))
    peso <- suppressWarnings(as.numeric(gsub(",", ".", trimws(d$IR_29301_PESO), fixed = TRUE)))
    f_ing <- parsear_fecha(d$FECHA_INGRESO)
    edad <- as.numeric(f_ing - parsear_fecha(d$FECHA_NACIMIENTO)) / 365.25
    estadia <- as.numeric(parsear_fecha(d$FECHAALTA) - f_ing)
    sexo <- normalizar(d$SEXO)
    dx <- toupper(trimws(d$DIAGNOSTICO1))
    x <- data.table(
      ANIO = anio, CANCER = !is.na(categoria_cancer(d$DIAGNOSTICO1)), OBSTETRICO = substr(dx, 1, 1) == "O",
      CANCER_SEC = cancer_sec, DX_Z51 = substr(dx, 1, 3) == "Z51",
      TIPO = recodificar(d$TIPO_INGRESO, MAPA_INGRESO, DESC_INGRESO),
      ok = !is.na(alta) & !alta %in% c("NO IDENTIFICADA", "DESCONOCIDO") & sev %in% 0:3 &
        !is.na(peso) & !is.na(edad) & edad >= 0 & edad <= 110,
      MUERTE = alta == "FALLECIDO", SEV3 = sev == 3L, PESO = peso, ALTO = peso > corte_alto,
      EDAD = edad, ESTADIA = estadia,
      MUJER = sexo == "MUJER", URGENCIA = recodificar(d$TIPO_INGRESO, MAPA_INGRESO, DESC_INGRESO) == "EMERGENCY",
      SEXO = fifelse(sexo == "HOMBRE", "MALE", fifelse(sexo == "MUJER", "FEMALE", "UNKNOWN")),
      PREVISION = recodificar(d$PREVISION, MAPA_PREVISION, DESC_PREVISION))
    partes[[as.character(anio)]] <- x[ok == TRUE][, ok := NULL]
    rm(d, x); gc(verbose = FALSE)
  }
  x <- rbindlist(partes); rm(partes); gc(verbose = FALSE)
  resumir <- function(z, poblacion) z[, .(
    poblacion = poblacion, egresos = .N, edad_media = mean(EDAD), edad_de = sd(EDAD),
    pct_mujer = 100 * mean(MUJER, na.rm = TRUE), pct_urgencia = 100 * mean(URGENCIA, na.rm = TRUE),
    pct_muerte = 100 * mean(MUERTE), pct_severidad3 = 100 * mean(SEV3),
    peso_grd_medio = mean(PESO), peso_grd_mediana = median(PESO), pct_consumo_alto = 100 * mean(ALTO),
    estadia_mediana = median(ESTADIA[ESTADIA >= 0], na.rm = TRUE)),
    by = .(grupo = fifelse(CANCER, "cancer", "sin_cancer"))]
  adultos <- x[EDAD >= 18 & !OBSTETRICO]
  guardar(rbind(resumir(x, "todas_las_edades"), resumir(adultos, "adultos_no_obstetricos")), "15_cancer_vs_sin_cancer.csv")
  guardar(data.table(egresos_validos = nrow(x), menores_de_18 = x[EDAD < 18, .N],
                     adultos_obstetricos = x[EDAD >= 18 & OBSTETRICO, .N], adultos_no_obstetricos = nrow(adultos)),
          "15_cancer_vs_sin_cancer_flujo.csv")

  ## Egresos con cáncer solo entre los diagnósticos secundarios (todas las edades)
  sec_fila <- function(z, grupo) data.table(grupo = grupo, egresos = nrow(z), muertes = z[, sum(MUERTE)],
                                            pct_muerte = 100 * z[, mean(MUERTE)])
  guardar(rbind(sec_fila(x[CANCER == TRUE], "cancer_diagnostico_principal"),
                sec_fila(x[CANCER == FALSE & CANCER_SEC == TRUE], "cancer_solo_secundario"),
                sec_fila(x[CANCER == FALSE & CANCER_SEC == TRUE & DX_Z51 == FALSE], "cancer_solo_secundario_principal_no_Z51"),
                sec_fila(x[CANCER == FALSE & CANCER_SEC == TRUE & DX_Z51 == TRUE], "cancer_solo_secundario_principal_Z51")),
          "15_cancer_secundario.csv")

  ## Odds ratios ajustados sobre conteos agregados por celda (adultos no obstétricos)
  adultos[, GRUPO_EDAD := factor(pmin(floor(EDAD / 5) * 5, 85))]
  AJUSTES <- list(
    edad_sexo_prevision                = list(extra = character(0), filtro = NULL),
    mas_anio                           = list(extra = "ANIO", filtro = NULL),
    mas_anio_y_tipo_ingreso            = list(extra = c("ANIO", "TIPO"), filtro = NULL),
    mas_anio_solo_ingresos_electivos   = list(extra = "ANIO", filtro = "ELECTIVE"),
    mas_anio_solo_ingresos_de_urgencia = list(extra = "ANIO", filtro = "EMERGENCY"))
  ors <- rbindlist(lapply(names(AJUSTES), function(aj) rbindlist(lapply(c("MUERTE", "SEV3", "ALTO"), function(y) {
    z <- if (is.null(AJUSTES[[aj]]$filtro)) adultos else adultos[TIPO == AJUSTES[[aj]]$filtro]
    covs <- c("GRUPO_EDAD", "SEXO", "PREVISION", AJUSTES[[aj]]$extra)
    a <- z[, .(si = sum(get(y)), no = sum(!get(y))), by = c("CANCER", covs)]
    a[, SEXO := relevel(factor(SEXO), ref = "MALE")]
    a[, PREVISION := relevel(factor(PREVISION), ref = names(sort(table(rep(a$PREVISION, a$si + a$no)), decreasing = TRUE))[1])]
    if ("ANIO" %in% covs) a[, ANIO := factor(ANIO)]
    if ("TIPO" %in% covs) a[, TIPO := relevel(factor(TIPO), ref = "ELECTIVE")]
    m <- glm(as.formula(paste("cbind(si, no) ~ CANCER +", paste(covs, collapse = " + "))), family = binomial, data = a)
    b <- coef(summary(m))["CANCERTRUE", ]
    data.table(desenlace = y, ajuste = aj, or_ajustado = exp(b[1]), ic95_inf = exp(b[1] - 1.96 * b[2]),
               ic95_sup = exp(b[1] + 1.96 * b[2]), p_valor = b[4], celdas = nrow(a), egresos = sum(a$si + a$no),
               egresos_cancer = sum(a[CANCER == TRUE, si + no]), pct_cancer = 100 * a[CANCER == TRUE, sum(si) / sum(si + no)],
               pct_sin_cancer = 100 * a[CANCER == FALSE, sum(si) / sum(si + no)])
  }))))
  guardar(ors, "15_cancer_vs_sin_cancer_or.csv")
  log_msg("Comparación con egresos sin cáncer:", nrow(x), "egresos válidos;", nrow(adultos), "adultos no obstétricos")
  invisible(NULL)
}

## -----------------------------------------------------------------------------
## 1.6 Ingreso de urgencia y muerte hospitalaria: odds ratio sin penalización
## -----------------------------------------------------------------------------
## Regresión logística sin penalización sobre la cohorte oncológica, con los once
## atributos del ingreso. Entrega el odds ratio del ingreso de urgencia frente al
## electivo con su intervalo de confianza de Wald y con el intervalo robusto por
## hospital (los egresos de un mismo hospital no son independientes).
## Los coeficientes de la regresión penalizada (tabla 06) están encogidos y no
## tienen intervalo, por lo que no se usan para reportar este odds ratio.
##   16_or_urgencia_muerte.csv            egresos, muertes y odds ratio por tipo de
##       ingreso en la cohorte completa.
##   16_or_urgencia_muerte_variantes.csv  odds ratio del ingreso de urgencia en:
##       la cohorte completa; los egresos sin metástasis (C77-C79); los egresos sin
##       metástasis ni código de cuidados paliativos (Z51.5); el modelo sin la
##       procedencia ni la sala de ingreso, que están muy asociadas al tipo de
##       ingreso; y los adultos (18 años o más).
##   16_marcadores_enfermedad_avanzada.csv  porcentaje de egresos y de muertes con
##       metástasis y con código de cuidados paliativos.
or_urgencia_muerte <- function() {
  coh <- fread(file.path(DIR_SALIDA, "modelos", "cohorte_oncologica.csv"),
               colClasses = list(character = c("PATIENT_ID", "COD_HOSPITAL")))
  coh[, ADMISSION_TYPE := relevel(factor(ADMISSION_TYPE), ref = "ELECTIVE")]
  atributos <- c("ADMISSION_TYPE", "AGE", "SEX", "INDIGENOUS", "FOREIGN", "INSURANCE", "REGION",
                 "HEALTH_SERVICE_ZONE", "ADMISSION_SOURCE", "ADMISSION_WARD", "CANCER_GROUP")
  ajustar_or <- function(d, vars, variante) {
    d <- droplevels(d)
    m <- glm(as.formula(paste("MORTALIDAD ~", paste(vars, collapse = " + "))), family = binomial, data = d)
    b <- coef(summary(m)); t_urg <- "ADMISSION_TYPEEMERGENCY"
    rob <- ic_conglomerado(m, d$COD_HOSPITAL, t_urg)
    data.table(variante = variante, egresos = nrow(d), muertes = sum(d$MORTALIDAD),
               pct_muerte_urgencia = 100 * d[ADMISSION_TYPE == "EMERGENCY", mean(MORTALIDAD)],
               pct_muerte_electivo = 100 * d[ADMISSION_TYPE == "ELECTIVE", mean(MORTALIDAD)],
               or_ajustado = exp(b[t_urg, 1]), ic95_inf = exp(b[t_urg, 1] - 1.96 * b[t_urg, 2]),
               ic95_sup = exp(b[t_urg, 1] + 1.96 * b[t_urg, 2]),
               ic95_inf_robusto_hospital = rob$inf, ic95_sup_robusto_hospital = rob$sup, hospitales = uniqueN(d$COD_HOSPITAL))
  }
  m <- glm(as.formula(paste("MORTALIDAD ~", paste(atributos, collapse = " + "))), family = binomial, data = coh)
  b <- coef(summary(m)); b <- b[grepl("^ADMISSION_TYPE", rownames(b)), , drop = FALSE]
  cruda <- coh[, .(egresos = .N, muertes = sum(MORTALIDAD), pct_muerte = 100 * mean(MORTALIDAD)), by = ADMISSION_TYPE]
  out <- data.table(termino = sub("^ADMISSION_TYPE", "", rownames(b)), or_ajustado = exp(b[, 1]),
                    ic95_inf = exp(b[, 1] - 1.96 * b[, 2]), ic95_sup = exp(b[, 1] + 1.96 * b[, 2]), p_valor = b[, 4])
  guardar(merge(cruda, out, by.x = "ADMISSION_TYPE", by.y = "termino", all.x = TRUE), "16_or_urgencia_muerte.csv")

  guardar(rbind(
    ajustar_or(coh, atributos, "cohorte_completa"),
    ajustar_or(coh[METASTASIS == FALSE], atributos, "sin_metastasis"),
    ajustar_or(coh[METASTASIS == FALSE & PALLIATIVE_CODE == FALSE], atributos, "sin_metastasis_ni_codigo_paliativo"),
    ajustar_or(coh, setdiff(atributos, c("ADMISSION_SOURCE", "ADMISSION_WARD")), "sin_procedencia_ni_sala_de_ingreso"),
    ajustar_or(coh[AGE >= 18], atributos, "adultos_18_o_mas")),
    "16_or_urgencia_muerte_variantes.csv")

  marcador <- function(v) data.table(marcador = v, pct_egresos = 100 * coh[, mean(get(v))],
                                     pct_muertes = 100 * coh[MORTALIDAD == 1, mean(get(v))],
                                     pct_muerte_con_marcador = 100 * coh[get(v) == TRUE, mean(MORTALIDAD)])
  guardar(rbind(marcador("METASTASIS"), marcador("PALLIATIVE_CODE")), "16_marcadores_enfermedad_avanzada.csv")
  invisible(NULL)
}

## -----------------------------------------------------------------------------
## 1.7 Reingreso por urgencia después de un egreso por cáncer (2022-2024)
## -----------------------------------------------------------------------------
## Desde 2022 los archivos usan el mismo identificador de paciente, así que se
## puede seguir a cada paciente entre hospitalizaciones de 2022, 2023 y 2024.
## Egreso índice: egreso con diagnóstico principal C00-C97, paciente vivo al alta,
##   con identificador y fechas válidas. Un paciente aporta todos sus egresos.
## Reingreso por urgencia: siguiente hospitalización del mismo paciente en
##   cualquier hospital de los archivos y por cualquier diagnóstico, con tipo de
##   ingreso de urgencia y fecha de ingreso entre 1 y 30 (o 90) días después del
##   alta del egreso índice. Los ingresos del mismo día del alta no se cuentan,
##   porque no se distinguen de un traslado.
## Seguimiento: para el reingreso a 30 días se usan los egresos índice con alta
##   hasta 30 días antes de la última fecha de ingreso de los archivos, y para 90
##   días, hasta 90 días antes, de modo que todos tengan el seguimiento completo.
## Comorbilidades: condiciones crónicas en los diagnósticos secundarios del
##   egreso índice (diabetes E10-E14, hipertensión I10-I15, insuficiencia cardíaca
##   I50, enfermedad renal crónica N18, EPOC J44, obesidad E66) y metástasis
##   (C77-C79) como marcador de enfermedad avanzada.
##   17_reingreso_flujo.csv       conteo de cada filtro
##   17_reingreso_urgencia.csv    reingreso a 30 y 90 días, global y por tipo de
##       ingreso del egreso índice, grupo de cáncer, número de comorbilidades y
##       cada condición; mediana de días hasta el reingreso (dentro de 90 días) y
##       porcentaje de reingresos a 30 días que terminan con muerte hospitalaria.
##   17_reingreso_curva.csv       porcentaje acumulado de egresos índice con reingreso
##       por urgencia, día a día hasta los 90 días (global, por tipo de ingreso del
##       egreso índice y por número de comorbilidades; egresos con 90 días de seguimiento).
##   17_reingreso_urgencia_or.csv odds ratios del reingreso por urgencia a 30 días
##       (regresión logística sin penalización) ajustados por grupo de edad, sexo,
##       tipo de ingreso del egreso índice, grupo de cáncer y cada condición, con el
##       intervalo de Wald y el intervalo robusto por paciente (un paciente aporta
##       varios egresos índice).
##   17_reingreso_urgencia_or_edad.csv  el mismo modelo ajustado por separado en
##       adultos (18 años o más) y en menores de 18 años: odds ratio del ingreso
##       índice de urgencia.
##   17_urgencia_hospitalizacion_previa.csv  ingresos de urgencia por cáncer de 2023
##       y 2024 según si el paciente tuvo un egreso anterior (alta previa al ingreso)
##       en los 365 días previos, con dos definiciones de egreso anterior: (a) con cáncer como
##       diagnóstico principal; (b) con un código de cáncer en cualquier diagnóstico
##       (principal o secundario), que incluye los episodios ambulatorios y las
##       sesiones de tratamiento que registran los archivos. Entrega la mortalidad
##       hospitalaria de cada grupo y el odds ratio ajustado por grupo de edad,
##       sexo, grupo de cáncer y metástasis.
CONDICIONES <- list(DIABETES = "^E1[0-4]", HYPERTENSION = "^I1[0-5]", HEART_FAILURE = "^I50",
                    CHRONIC_KIDNEY_DISEASE = "^N18", COPD = "^J44", OBESITY = "^E66", METASTASIS = "^C7[7-9]")
reingreso_urgencia <- function() {
  partes <- list()
  for (anio in 2022:2024) {
    ruta <- list.files(DIR_DATOS, pattern = sprintf("GRD.*%d.*\\.txt$", anio), full.names = TRUE)
    log_msg("Reingreso, leyendo", basename(ruta))
    d <- leer_grd(ruta, c(COLUMNAS, SECUNDARIOS))$dt
    ## El identificador se llama CIP_ENCRIPTADO en 2022 y 2023 e ID_BENEFICIARIO en
    ## 2024; son el mismo código (98 % de los identificadores comunes entre años
    ## coincide en sexo y fecha de nacimiento).
    id <- if ("CIP_ENCRIPTADO" %in% names(d)) d$CIP_ENCRIPTADO else d$ID_BENEFICIARIO
    id <- normalizar(id); id <- sub("\\.0$", "", id)
    sexo <- normalizar(d$SEXO)
    x <- data.table(ANIO = anio, ID = id, SIN_ID = is.na(id) | id %in% c("SIN INFORMACION", "DESCONOCIDO", ""),
                    F_ING = parsear_fecha(d$FECHA_INGRESO), F_ALTA = parsear_fecha(d$FECHAALTA),
                    F_NAC = parsear_fecha(d$FECHA_NACIMIENTO),
                    URGENCIA = recodificar(d$TIPO_INGRESO, MAPA_INGRESO, DESC_INGRESO) == "EMERGENCY",
                    TIPO = recodificar(d$TIPO_INGRESO, MAPA_INGRESO, DESC_INGRESO),
                    MUERTE = normalizar(d$TIPOALTA) == "FALLECIDO",
                    DESENLACE_VALIDO = !is.na(normalizar(d$TIPOALTA)) & !normalizar(d$TIPOALTA) %in% c("NO IDENTIFICADA", "DESCONOCIDO") &
                      suppressWarnings(as.integer(trimws(d$IR_29301_SEVERIDAD))) %in% 0:3,
                    CANCER_GROUP = categoria_cancer(d$DIAGNOSTICO1),
                    SEXO = fifelse(sexo == "HOMBRE", "MALE", fifelse(sexo == "MUJER", "FEMALE", "UNKNOWN")))
    S <- matriz_secundarios(d)
    for (cnd in names(CONDICIONES)) set(x, j = cnd, value = algun_secundario(S, CONDICIONES[[cnd]]))
    set(x, j = "CANCER_SEC", value = algun_secundario(S, PATRON_CANCER))
    partes[[as.character(anio)]] <- x
    rm(d, S, x); gc(verbose = FALSE)
  }
  x <- rbindlist(partes); rm(partes); gc(verbose = FALSE)
  x[, MUERTE := !is.na(MUERTE) & MUERTE]
  fin_datos <- max(x$F_ING, na.rm = TRUE)
  n_cancer <- x[!is.na(CANCER_GROUP), .N]
  val <- x[!SIN_ID & !is.na(F_ING) & !is.na(F_ALTA) & F_ALTA >= F_ING]
  n_cancer_val <- val[!is.na(CANCER_GROUP), .N]

  ## Siguiente ingreso de urgencia de cada paciente después de cada alta
  setorder(val, ID, F_ING, F_ALTA)
  urg <- val[URGENCIA == TRUE, .(MUERTE_REING = any(MUERTE)), by = .(ID, F_URG = F_ING)]
  urg[, F_BUSCA := F_URG]; setkey(urg, ID, F_BUSCA)
  idx <- val[!is.na(CANCER_GROUP) & !MUERTE]
  idx[, F_BUSCA := F_ALTA + 1L]
  sig <- urg[idx, on = .(ID, F_BUSCA), roll = -Inf, mult = "first"]        # primer ingreso de urgencia con fecha >= alta + 1
  idx[, DIAS := as.numeric(sig$F_URG - F_ALTA)][, MUERTE_REING := sig$MUERTE_REING]
  idx[, EDAD := as.numeric(F_ING - F_NAC) / 365.25]
  idx <- idx[!is.na(EDAD) & EDAD >= 0 & EDAD <= 110]
  idx[, N_COND := rowSums(.SD), .SDcols = setdiff(names(CONDICIONES), "METASTASIS")]
  idx[, N_COND_G := fifelse(N_COND >= 2, "2+", as.character(N_COND))]
  idx[, SEG30 := F_ALTA <= fin_datos - 30][, SEG90 := F_ALTA <= fin_datos - 90]
  idx[, R30 := !is.na(DIAS) & DIAS <= 30][, R90 := !is.na(DIAS) & DIAS <= 90]

  guardar(data.table(paso = c("egresos 2022-2024", "egresos con cáncer", "con identificador y fechas válidas",
                              "paciente vivo al alta y edad válida (egresos índice)", "pacientes distintos",
                              "con 30 días de seguimiento", "con 90 días de seguimiento"),
                     n = c(nrow(x), n_cancer, n_cancer_val, nrow(idx), uniqueN(idx$ID), idx[SEG30 == TRUE, .N], idx[SEG90 == TRUE, .N]),
                     ultima_fecha_ingreso = as.character(fin_datos)), "17_reingreso_flujo.csv")

  res <- function(z, estrato, nivel) data.table(
    estrato = estrato, nivel = nivel, indice_30 = z[SEG30 == TRUE, .N],
    reingreso_30 = z[SEG30 == TRUE, sum(R30)], pct_reingreso_30 = 100 * z[SEG30 == TRUE, mean(R30)],
    indice_90 = z[SEG90 == TRUE, .N], pct_reingreso_90 = 100 * z[SEG90 == TRUE, mean(R90)],
    dias_mediana = z[SEG90 == TRUE & R90 == TRUE, median(DIAS)],
    pct_muerte_en_reingreso_30 = 100 * z[SEG30 == TRUE & R30 == TRUE, mean(MUERTE_REING)])
  por <- function(v, nombre) rbindlist(lapply(sort(unique(as.character(idx[[v]]))), function(l) res(idx[as.character(get(v)) == l], nombre, l)))
  idx[, ADULTO := fifelse(EDAD >= 18, "18_o_mas", "menor_de_18")]
  idx[, ADULTO_TIPO := paste(ADULTO, TIPO, sep = ":")]
  tab <- rbind(res(idx, "todos", "todos"), por("TIPO", "tipo_ingreso_indice"), por("CANCER_GROUP", "grupo_cancer"),
               por("ADULTO", "edad"), por("ADULTO_TIPO", "edad_y_tipo_ingreso_indice"),
               por("N_COND_G", "n_condiciones_cronicas"),
               rbindlist(lapply(names(CONDICIONES), function(cnd) rbind(res(idx[get(cnd) == TRUE], cnd, "si"), res(idx[get(cnd) == FALSE], cnd, "no")))))
  guardar(tab, "17_reingreso_urgencia.csv")

  ## Porcentaje acumulado de egresos índice con reingreso por urgencia, día a día
  ## hasta los 90 días, entre los egresos con 90 días de seguimiento
  curva <- function(z, estrato, nivel) {
    z <- z[SEG90 == TRUE]
    acum <- vapply(1:90, function(d) z[, sum(!is.na(DIAS) & DIAS <= d)], numeric(1))
    data.table(estrato = estrato, nivel = nivel, dia = 1:90, indice_90 = nrow(z),
               reingresos_acumulados = acum, pct_acumulado = 100 * acum / nrow(z))
  }
  guardar(rbind(curva(idx, "todos", "todos"),
                rbindlist(lapply(c("ELECTIVE", "EMERGENCY"), function(l) curva(idx[TIPO == l], "tipo_ingreso_indice", l))),
                rbindlist(lapply(c("0", "1", "2+"), function(l) curva(idx[N_COND_G == l], "n_condiciones_cronicas", l)))),
          "17_reingreso_curva.csv")

  ## Odds ratios ajustados del reingreso por urgencia a 30 días
  m_dt <- idx[SEG30 == TRUE & TIPO %in% c("ELECTIVE", "EMERGENCY")]
  m_dt[, GRUPO_EDAD := factor(pmin(floor(EDAD / 10) * 10, 80))][, GRUPO_EDAD := relevel(GRUPO_EDAD, ref = "60")]
  m_dt[, TIPO := relevel(factor(TIPO), ref = "ELECTIVE")][, SEXO := relevel(factor(SEXO), ref = "MALE")]
  m_dt[, CANCER_GROUP := relevel(factor(CANCER_GROUP), ref = "C50")]
  f <- as.formula(paste("R30 ~ TIPO + GRUPO_EDAD + SEXO + CANCER_GROUP +", paste(names(CONDICIONES), collapse = " + ")))
  m <- glm(f, family = binomial, data = m_dt)
  b <- coef(summary(m))
  rob <- ic_conglomerado(m, m_dt$ID, rownames(b))
  guardar(data.table(termino = rownames(b), or_ajustado = exp(b[, 1]), ic95_inf = exp(b[, 1] - 1.96 * b[, 2]),
                     ic95_sup = exp(b[, 1] + 1.96 * b[, 2]), p_valor = b[, 4],
                     ic95_inf_robusto_paciente = rob$inf, ic95_sup_robusto_paciente = rob$sup,
                     n = nrow(m_dt), pacientes = uniqueN(m_dt$ID))[termino != "(Intercept)"],
          "17_reingreso_urgencia_or.csv")

  ## El mismo modelo en adultos y en menores de 18 años. En cada grupo se dejan los
  ## términos que tienen más de un nivel y, para las condiciones, al menos 20 egresos.
  or_edad <- rbindlist(lapply(c("18_o_mas", "menor_de_18"), function(g) {
    z <- droplevels(m_dt[ADULTO == g])
    cond <- names(CONDICIONES)[sapply(names(CONDICIONES), function(cn) z[, sum(get(cn))] >= 20)]
    vars <- c("TIPO", "GRUPO_EDAD", "SEXO", "CANCER_GROUP")
    vars <- c(vars[sapply(vars, function(v) uniqueN(z[[v]]) > 1)], cond)
    mz <- glm(as.formula(paste("R30 ~", paste(vars, collapse = " + "))), family = binomial, data = z)
    bz <- coef(summary(mz))["TIPOEMERGENCY", ]; rz <- ic_conglomerado(mz, z$ID, "TIPOEMERGENCY")
    data.table(edad = g, indice_30 = nrow(z), pacientes = uniqueN(z$ID), pct_reingreso_30 = 100 * z[, mean(R30)],
               pct_reingreso_30_electivo = 100 * z[TIPO == "ELECTIVE", mean(R30)],
               pct_reingreso_30_urgencia = 100 * z[TIPO == "EMERGENCY", mean(R30)],
               or_urgencia = exp(bz[1]), ic95_inf = exp(bz[1] - 1.96 * bz[2]), ic95_sup = exp(bz[1] + 1.96 * bz[2]),
               ic95_inf_robusto_paciente = rz$inf, ic95_sup_robusto_paciente = rz$sup, terminos = paste(vars, collapse = " + "))
  }))
  guardar(or_edad, "17_reingreso_urgencia_or_edad.csv")

  ## Ingresos de urgencia por cáncer con fecha de ingreso en 2023 o 2024 (así todos
  ## tienen 365 días de archivos hacia atrás) y con tipo de alta y severidad válidos,
  ## según si el paciente tuvo un egreso anterior en los 365 días previos. Un egreso
  ## anterior es el que tiene fecha de alta previa a la fecha de ingreso; las altas
  ## del mismo día del ingreso no se cuentan, porque no se distinguen de un traslado.
  urg_c <- val[!is.na(CANCER_GROUP) & URGENCIA == TRUE & F_ING >= as.Date("2023-01-01") & DESENLACE_VALIDO == TRUE]
  urg_c[, EDAD := as.numeric(F_ING - F_NAC) / 365.25]
  urg_c <- urg_c[!is.na(EDAD) & EDAD >= 0 & EDAD <= 110]
  urg_c[, fila := .I]
  previa <- function(base) {
    ant <- base[, .(ID, F_ALTA_ANT = F_ALTA)]
    u <- ant[urg_c[, .(ID, F_ING, fila)], on = .(ID, F_ALTA_ANT < F_ING), .(ultima_alta = suppressWarnings(max(x.F_ALTA_ANT))),
             by = .EACHI, allow.cartesian = TRUE]
    dias <- as.numeric(urg_c$F_ING - u$ultima_alta)
    !is.na(dias) & is.finite(dias) & dias <= 365
  }
  urg_c[, PREVIA_PRINCIPAL := previa(val[!is.na(CANCER_GROUP)])]
  urg_c[, PREVIA_CUALQUIERA := previa(val[!is.na(CANCER_GROUP) | CANCER_SEC == TRUE])]
  urg_c[, GRUPO_EDAD := relevel(factor(pmin(floor(EDAD / 10) * 10, 80)), ref = "60")]
  urg_c[, SEXO := relevel(factor(SEXO), ref = "MALE")][, CANCER_GROUP := relevel(factor(CANCER_GROUP), ref = "C50")]
  guardar(rbindlist(lapply(c(cancer_diagnostico_principal = "PREVIA_PRINCIPAL", cancer_en_cualquier_diagnostico = "PREVIA_CUALQUIERA"), function(v) {
    urg_c[, PREVIA := get(v)]
    mp <- glm(MUERTE ~ PREVIA + GRUPO_EDAD + SEXO + CANCER_GROUP + METASTASIS, family = binomial, data = urg_c)
    bp <- coef(summary(mp))["PREVIATRUE", ]; rp <- ic_conglomerado(mp, urg_c$ID, "PREVIATRUE")
    data.table(ingresos_urgencia = nrow(urg_c), pacientes = uniqueN(urg_c$ID), muertes = urg_c[, sum(MUERTE)],
               pct_sin_egreso_previo = 100 * urg_c[, mean(!PREVIA)],
               pct_muertes_sin_egreso_previo = 100 * urg_c[MUERTE == TRUE, mean(!PREVIA)],
               pct_muerte_sin_egreso_previo = 100 * urg_c[PREVIA == FALSE, mean(MUERTE)],
               pct_muerte_con_egreso_previo = 100 * urg_c[PREVIA == TRUE, mean(MUERTE)],
               or_con_egreso_previo = exp(bp[1]), ic95_inf = exp(bp[1] - 1.96 * bp[2]), ic95_sup = exp(bp[1] + 1.96 * bp[2]),
               ic95_inf_robusto_paciente = rp$inf, ic95_sup_robusto_paciente = rp$sup)
  }), idcol = "egreso_previo_con"), "17_urgencia_hospitalizacion_previa.csv")
  log_msg("Reingreso por urgencia:", nrow(idx), "egresos índice")
  invisible(NULL)
}

## -----------------------------------------------------------------------------
## 1.8 Figuras del manuscrito
## -----------------------------------------------------------------------------
## Dibuja, solo a partir de las tablas de <carpeta_salida>/tablas, las tres figuras
## de resultados del manuscrito, en EPS y PNG, en <carpeta_salida>/figuras:
##   fig2_shap_importance    porcentaje de la importancia SHAP de cada atributo en
##       cada desenlace (tablas 07), con la línea del umbral de 5 %.
##   fig3_shap_profiles      contribución SHAP media a la clase más alta de cada
##       desenlace por categoría de los atributos seleccionados (tablas 08); las
##       celdas con menos de 20 egresos quedan sin color.
##   fig4_readmission_curve  porcentaje acumulado de egresos índice con reingreso
##       por urgencia, por tipo de ingreso y por número de condiciones crónicas
##       (tabla 17_reingreso_curva.csv).
## Necesita las tablas de las etapas "preparacion" y "shap".
ETIQUETA_ATRIBUTO <- c(AGE = "Age", SEX = "Sex", INDIGENOUS = "Indigenous identity", FOREIGN = "Foreign nationality",
                       INSURANCE = "Insurance", REGION = "Region of residence", HEALTH_SERVICE_ZONE = "Health service macrozone",
                       ADMISSION_SOURCE = "Admission source", ADMISSION_TYPE = "Admission type",
                       ADMISSION_WARD = "Admission ward", CANCER_GROUP = "Cancer group")
ETIQUETA_DESENLACE <- c(MORTALIDAD = "In-hospital death", SEVERIDAD = "Severity level", CONSUMO = "Resource use")
figuras_manuscrito <- function() {
  suppressPackageStartupMessages(library(ggplot2))
  tabla <- function(f) fread(file.path(DIR_SALIDA, "tablas", f))
  guardar_doble <- function(g, nombre, w, h) {
    ggsave(file.path(DIR_SALIDA, "figuras", paste0(nombre, ".eps")), g, width = w, height = h, device = "eps")
    ggsave(file.path(DIR_SALIDA, "figuras", paste0(nombre, ".png")), g, width = w, height = h, dpi = 300)
  }
  nombres <- names(ETIQUETA_DESENLACE)
  imp <- rbindlist(lapply(nombres, function(nm) tabla(sprintf("07_shap_importancia_%s.csv", nm))))
  imp[, desenlace := factor(ETIQUETA_DESENLACE[desenlace], levels = ETIQUETA_DESENLACE)]
  orden <- imp[, .(m = mean(pct)), by = variable][order(m), variable]
  imp[, atributo := factor(ETIQUETA_ATRIBUTO[variable], levels = ETIQUETA_ATRIBUTO[orden])]
  g <- ggplot(imp, aes(pct, atributo, fill = seleccionada)) + geom_col(width = 0.7) +
    geom_vline(xintercept = 5, linetype = 2, colour = "grey40") +
    geom_text(data = imp[pct >= 5], aes(label = sprintf("%.1f", pct)), hjust = -0.15, size = 3) +
    facet_wrap(~desenlace) + scale_fill_manual(values = c(`TRUE` = "#B5C7E8", `FALSE` = "#E3E3E3"), labels = c(`TRUE` = "Selected", `FALSE` = "Not selected")) +
    scale_x_continuous(limits = c(0, 65), expand = c(0, 0)) +
    labs(x = "Share of the mean absolute SHAP importance (%)", y = NULL, fill = NULL) +
    theme_minimal(base_size = 11) + theme(legend.position = "bottom", panel.grid.major.y = element_blank())
  guardar_doble(g, "fig2_shap_importance", 10, 4.2)

  ## Perfiles: atributos seleccionados en al menos un desenlace
  sel <- unique(imp[seleccionada == TRUE, variable])
  per <- rbindlist(lapply(nombres, function(nm) cbind(desenlace = nm, tabla(sprintf("08_perfiles_shap_%s.csv", nm)))))
  per <- per[variable %in% sel]
  per <- merge(per, imp[, .(desenlace = nombres[as.integer(desenlace)], variable, pct, seleccionada)], by = c("desenlace", "variable"))
  per[, desenlace_f := factor(ETIQUETA_DESENLACE[desenlace], levels = ETIQUETA_DESENLACE)]
  per[, atributo := factor(ETIQUETA_ATRIBUTO[variable], levels = ETIQUETA_ATRIBUTO[sel])]
  ## La edad va en deciles de cada muestra; se ordena por el límite inferior del intervalo
  per[, orden_nivel := fifelse(variable == "AGE", suppressWarnings(as.numeric(gsub("^[\\[(]([0-9.]+),.*$", "\\1", nivel))), NA_real_)]
  per[variable != "AGE", orden_nivel := mean(shap_medio), by = .(variable, nivel)]
  per[, nivel_f := reorder(paste(variable, nivel, sep = "|"), orden_nivel)]
  per[n < 20, shap_medio := NA_real_]
  lim <- max(abs(per$shap_medio), na.rm = TRUE)
  g <- ggplot(per, aes(desenlace_f, nivel_f, fill = shap_medio)) + geom_tile(colour = "white") +
    geom_text(aes(label = fifelse(is.na(shap_medio), "", sprintf("%.2f", shap_medio))), size = 2.4) +
    facet_grid(atributo ~ ., scales = "free_y", space = "free_y") +
    scale_y_discrete(labels = function(x) {
      x <- sub("^[^|]*\\|", "", x)                                   # quita el prefijo del atributo
      cie <- grepl("^C[0-9]", x)                                      # grupos de cáncer: C30_C39 -> C30-C39
      x[cie] <- gsub("_", "-", x[cie])
      txt <- !cie & grepl("^[A-Z_]+$", x)                             # categorías: EMERGENCY_HOME -> Emergency home
      x[txt] <- paste0(substr(x[txt], 1, 1), tolower(gsub("_", " ", substring(x[txt], 2))))
      x
    }) +
    scale_fill_gradient2(low = "#9DB9E0", mid = "white", high = "#F2A7A0", midpoint = 0, limits = c(-lim, lim), na.value = "white") +
    labs(x = NULL, y = NULL, fill = "Mean SHAP\ncontribution") + theme_minimal(base_size = 9) +
    theme(strip.text.y = element_text(angle = 0, hjust = 0), panel.grid = element_blank())
  guardar_doble(g, "fig3_shap_profiles", 8, 12)
  guardar(per[, .(desenlace, variable, nivel, n, shap_medio, pct_importancia = pct, seleccionada)], "08_perfiles_figura.csv")

  cur <- tabla("17_reingreso_curva.csv")[estrato != "todos"]
  cur[, panel := fifelse(estrato == "tipo_ingreso_indice", "Index admission type", "Chronic conditions at the index discharge")]
  cur[, panel := factor(panel, levels = c("Index admission type", "Chronic conditions at the index discharge"))]
  cur[, grupo := fifelse(nivel == "ELECTIVE", "Elective", fifelse(nivel == "EMERGENCY", "Emergency",
                 fifelse(nivel == "0", "None", fifelse(nivel == "1", "One", "Two or more"))))]
  g <- ggplot(cur, aes(dia, pct_acumulado, colour = grupo)) + geom_line(linewidth = 0.9) + facet_wrap(~panel) +
    scale_colour_manual(values = c(Elective = "#8FB8DE", Emergency = "#F2A07B", None = "#A8D5BA", One = "#D7B9E3", `Two or more` = "#E6CBA8")) +
    scale_x_continuous(breaks = c(0, 30, 60, 90)) +
    labs(x = "Days after the index discharge", y = "Index discharges with an\nemergency readmission (%)", colour = NULL) +
    theme_minimal(base_size = 11) + theme(legend.position = "bottom")
  guardar_doble(g, "fig4_readmission_curve", 9, 4.5)
  log_msg("Figuras del manuscrito en", file.path(DIR_SALIDA, "figuras"))
  invisible(NULL)
}

if (ETAPA == "figuras") { figuras_manuscrito(); quit(save = "no") }
if (ETAPA %in% c("preparacion", "todo")) {
  set.seed(SEMILLA)
  coh <- preparar_cohorte()
  describir_cohorte(coh)
  log_msg("Cohorte oncológica:", nrow(coh), "episodios")
}
if (ETAPA %in% c("preparacion", "todo", "comparacion")) { comparar_sin_cancer(); or_urgencia_muerte() }
if (ETAPA %in% c("preparacion", "todo", "comparacion", "reingreso")) reingreso_urgencia()
if (ETAPA %in% c("preparacion", "comparacion", "reingreso")) quit(save = "no")

## =============================================================================
## 2. MATRICES DE ATRIBUTOS Y CONTROL DE VARIABLES PROXY
## =============================================================================

suppressPackageStartupMessages({
  library(glmnet)
  library(ranger)
  library(xgboost)
  library(ggplot2)
})

N_FOLDS      <- 5      # validación cruzada agrupada por paciente
B_BOOT       <- 20     # submuestras bootstrap para la estabilidad de las reglas (propuesta)
B_IC         <- 500    # remuestreos para los intervalos de confianza en 2024
N_SHAP       <- 5000   # episodios de 2024 para SHAP global y perfiles
N_SHAP_BOOT  <- 1000   # episodios fijos para comparar la importancia entre réplicas bootstrap
N_INTER      <- 1000   # episodios para valores de interacción SHAP
N_LOCAL      <- 50     # casos de estudio para explicaciones locales (propuesta)
N_PERM       <- 10000  # episodios de 2024 para la importancia por permutación
B_PERM       <- 5      # permutaciones por atributo
N_HILOS      <- max(1, parallel::detectCores())
UMBRAL_DOMINANCIA <- 0.30  # variable dominante: más del 30 % de la importancia global SHAP
MIN_ESTRATO  <- 200    # episodios mínimos de entrenamiento para ajustar un submodelo por estrato
MIN_CLASE    <- 20     # episodios mínimos por clase del desenlace dentro de un estrato

ATR_CAT <- c("SEX", "INDIGENOUS", "FOREIGN", "INSURANCE", "REGION", "HEALTH_SERVICE_ZONE",
              "ADMISSION_SOURCE", "ADMISSION_TYPE", "ADMISSION_WARD", "CANCER_GROUP")
ATR_NUM <- "AGE"

DESENLACES <- list(
  MORTALIDAD = list(col = "MORTALIDAD", K = 2L, foco = 1L, etiqueta = "In-hospital death"),
  SEVERIDAD  = list(col = "SEVERIDAD",  K = 4L, foco = 3L, etiqueta = "Severity level 3"),
  CONSUMO    = list(col = "CONSUMO",    K = 3L, foco = 2L, etiqueta = "High resource use"))

PASTEL <- c("#A8D5BA", "#F6C6A8", "#B5C7E8", "#F3E1A6", "#D7B9E3", "#F2B5C4", "#BFE3E0", "#E6CBA8")
ruta_modelo <- function(...) file.path(DIR_SALIDA, "modelos", paste0(..., ".rds"))
## Escritura atómica: si la corrida se corta mientras guarda, no queda un archivo a medias
guardar_rds <- function(x, f) { tmp <- paste0(f, ".tmp"); saveRDS(x, tmp); invisible(file.rename(tmp, f)) }
guardar_fig <- function(g, nombre, w = 8, h = 5) ggsave(file.path(DIR_SALIDA, "figuras", nombre), g, width = w, height = h, dpi = 300)

coh <- fread(file.path(DIR_SALIDA, "modelos", "cohorte_oncologica.csv"),
             colClasses = list(character = c("PATIENT_ID", "COD_HOSPITAL")))
tr_dt <- coh[ANIO %in% ANIOS_TRAIN]
te_dt <- coh[ANIO == ANIO_TEST]
## Modo de prueba (GRD_PRUEBA=1): submuestra pequeña para revisar que todo el
## pipeline corra de punta a punta antes de la corrida completa.
if (Sys.getenv("GRD_PRUEBA") == "1") {
  set.seed(SEMILLA)
  tr_dt <- tr_dt[sample(.N, 4000)]; te_dt <- te_dt[sample(.N, 1500)]
  B_BOOT <- 2; B_IC <- 20; N_SHAP <- 300; N_SHAP_BOOT <- 100; N_INTER <- 40; N_LOCAL <- 10
  N_PERM <- 300; B_PERM <- 2
  UMBRAL_DOMINANCIA <- 0.05
}

NIVELES <- lapply(setNames(ATR_CAT, ATR_CAT), function(v) sort(unique(tr_dt[[v]])))

## One-hot completo (sin categoría de referencia), para que ningún nivel quede
## fuera del SHAP por estrato (el error de C00_C14 en el código de Branco).
matriz_onehot <- function(d) {
  cols <- list(AGE = d$AGE)
  for (v in ATR_CAT) for (l in NIVELES[[v]]) cols[[paste0(v, "__", l)]] <- as.numeric(d[[v]] == l)
  m <- do.call(cbind, cols); colnames(m) <- names(cols); m
}
X_tr <- matriz_onehot(tr_dt)
X_te <- matriz_onehot(te_dt)
## Para la regresión logística se quita la columna del nivel más frecuente de cada
## variable (categoría de referencia): con el one-hot completo las columnas son
## colineales y glmnet no converge en tiempo razonable con lambdas tan pequeños.
REF_COLS <- sapply(ATR_CAT, function(v) paste0(v, "__", names(which.max(table(tr_dt[[v]])))))
guardar(data.table(variable = ATR_CAT, nivel_referencia_LR = sub("^.*__", "", REF_COLS)), "06_referencias_LR.csv")
sin_ref <- function(X) X[, !colnames(X) %in% REF_COLS, drop = FALSE]
## Ruta de lambdas desde 0,1 hasta los valores de la propuesta, para que glmnet
## arranque en caliente; las probabilidades se toman solo en los lambdas de C.
ruta_lambda <- function(lam) sort(unique(c(exp(seq(log(0.1), log(min(lam)), length.out = 40)), lam)), decreasing = TRUE)
VAR_COL <- sub("__.*$", "", colnames(X_tr))
VARIABLES <- c(ATR_NUM, ATR_CAT)
G <- sapply(VARIABLES, function(v) as.numeric(VAR_COL == v))   # columnas one-hot -> variable original
FOLDS <- {
  u <- unique(tr_dt$PATIENT_ID); set.seed(SEMILLA)
  f <- sample(rep_len(seq_len(N_FOLDS), length(u))); f[match(tr_dt$PATIENT_ID, u)]
}

## -----------------------------------------------------------------------------
## 2.1 Métricas
## -----------------------------------------------------------------------------

auc_bin <- function(y, p) {
  y <- as.logical(y); n1 <- as.numeric(sum(y)); n0 <- as.numeric(sum(!y))   # numeric: n1 * n0 desborda los enteros
  if (n1 == 0 || n0 == 0) return(NA_real_)
  (sum(rank(p)[y]) - n1 * (n1 + 1) / 2) / (n1 * n0)
}
ap_bin <- function(y, p) {
  y <- as.logical(y)[order(-p)]
  if (!any(y)) return(NA_real_)
  sum((cumsum(y) / seq_along(y))[y]) / sum(y)
}
f1_bin <- function(y, asig) {
  tp <- sum(y & asig); fp <- sum(!y & asig); fn <- sum(y & !asig)
  if (tp == 0) return(0)
  2 * tp / (2 * tp + fp + fn)
}
## Umbral que maximiza F1 sobre las probabilidades fuera de pliegue (solo entrenamiento)
umbral_optimo <- function(y, p) {
  o <- order(-p); ys <- y[o] == 1
  f1 <- 2 * cumsum(ys) / (seq_along(ys) + sum(ys))
  p[o][which.max(f1)]
}
metricas <- function(y, P, K, umbral = 0.5) {
  if (K == 2) {
    p <- P; asig <- p >= umbral; yy <- y == 1
    prev <- mean(yy); ap <- ap_bin(yy, p)
    data.table(F1 = f1_bin(yy, asig), F1_macro = mean(c(f1_bin(yy, asig), f1_bin(!yy, !asig))),
               AUC = auc_bin(yy, p), AUPRC = ap, Brier = mean((p - yy)^2),
               tasa_base = prev, lift = ap / prev)
  } else {
    asig <- max.col(P, ties.method = "first") - 1L
    w <- tabulate(y + 1L, K) / length(y)
    f1k <- sapply(0:(K - 1), function(k) f1_bin(y == k, asig == k))
    auck <- sapply(0:(K - 1), function(k) auc_bin(y == k, P[, k + 1]))
    apk <- sapply(0:(K - 1), function(k) ap_bin(y == k, P[, k + 1]))
    O <- outer(y, 0:(K - 1), "==") * 1
    data.table(F1 = mean(f1k), F1_macro = mean(f1k), AUC = sum(w * auck), AUPRC = sum(w * apk),
               Brier = mean(colMeans((P - O)^2)), tasa_base = sum(w^2), lift = sum(w * apk) / sum(w^2))
  }
}

## -----------------------------------------------------------------------------
## 2.2 Variables proxy del desenlace (criterios de la propuesta, sección 3.2)
## -----------------------------------------------------------------------------
## Se descarta un atributo si su V de Cramér o su Spearman con el desenlace supera
## 0,8, o si su AUC univariado supera 0,90. El AUC univariado usa la tasa del
## desenlace por nivel (por decil en la edad), que es lo que haría un árbol que
## solo ve esa variable.

cramer_v <- function(tab) {
  tab <- tab[rowSums(tab) > 0, colSums(tab) > 0, drop = FALSE]
  chi <- suppressWarnings(chisq.test(tab, correct = FALSE)$statistic)
  sqrt(as.numeric(chi) / (sum(tab) * (min(dim(tab)) - 1)))
}
chequeo_proxies <- function() {
  res <- list()
  for (nm in names(DESENLACES)) {
    de <- DESENLACES[[nm]]; y <- tr_dt[[de$col]]
    for (v in VARIABLES) {
      x <- if (v == "AGE") cut(tr_dt$AGE, unique(quantile(tr_dt$AGE, 0:10 / 10)), include.lowest = TRUE) else factor(tr_dt[[v]])
      tab <- table(x, y)
      P <- prop.table(tab, 1)[as.integer(x), , drop = FALSE]
      auc <- if (de$K == 2) auc_bin(y == 1, P[, "1"]) else {
        w <- tabulate(y + 1L, de$K) / length(y)
        sum(w * sapply(0:(de$K - 1), function(k) auc_bin(y == k, P[, as.character(k)])))
      }
      rho <- if (v == "AGE") abs(cor(tr_dt$AGE, y, method = "spearman")) else NA_real_
      res[[length(res) + 1]] <- data.table(desenlace = nm, variable = v, v_cramer = cramer_v(tab),
                                           spearman_abs = rho, auc_univariado = auc)
    }
  }
  res <- rbindlist(res)
  res[, descartar := v_cramer > 0.8 | (!is.na(spearman_abs) & spearman_abs > 0.8) | auc_univariado > 0.90]
  guardar(res, "03_chequeo_proxies.csv")
  res
}
PROXIES <- chequeo_proxies()
if (any(PROXIES$descartar)) {
  log_msg("Variables proxy detectadas:", paste(unique(PROXIES[descartar == TRUE, variable]), collapse = ", "))
}
columnas_desenlace <- function(nm) {
  fuera <- PROXIES[desenlace == nm & descartar == TRUE, variable]
  which(!VAR_COL %in% fuera)
}

## =============================================================================
## 3. VALIDACIÓN CRUZADA Y SELECCIÓN DE HIPERPARÁMETROS
## =============================================================================
## Espacio de búsqueda de la Tabla 7 de la propuesta. Diferencias declaradas:
##  - El desbalance de mortalidad se maneja con el umbral de decisión que maximiza
##    F1 en las probabilidades fuera de pliegue, en vez de pesos de clase o SMOTE,
##    porque los pesos y el sobremuestreo deforman las probabilidades y el Brier.
##  - En XGBoost el número de árboles se fija con parada temprana (máximo 2000,
##    paciencia 50) sobre un 10 % de pacientes del pliegue de entrenamiento.
##  - En Random Forest, min.node.size de ranger cumple el papel de min_samples_split;
##    max.depth = 0 equivale a None. Los modelos de 100 y 200 árboles se evalúan
##    con los primeros árboles del bosque de 500.

prob_clase <- function(P, K) if (K == 2) P[, 2] else P

cv_lr <- function(X, y, K) {
  C <- c(0.1, 1, 10); fam <- if (K == 2) "binomial" else "multinomial"
  oof <- list(); best_it <- list()
  for (a in c(1, 0)) for (f in seq_len(N_FOLDS)) {
    itr <- FOLDS != f; n <- sum(itr); lam <- 1 / (C * n)   # C creciente -> lambda decreciente
    fit <- glmnet(sin_ref(X[itr, ]), y[itr], family = fam, alpha = a, lambda = ruta_lambda(lam), standardize = TRUE,
                  type.multinomial = "ungrouped")
    pr <- predict(fit, sin_ref(X[!itr, ]), s = lam, type = "response")
    log_msg("  LR alpha =", a, "pliegue", f)
    for (j in seq_along(C)) {
      cfg <- sprintf("penalty=%s;C=%s", if (a == 1) "l1" else "l2", C[j])
      if (is.null(oof[[cfg]])) oof[[cfg]] <- if (K == 2) numeric(length(y)) else matrix(0, length(y), K)
      if (K == 2) oof[[cfg]][!itr] <- pr[, j] else oof[[cfg]][!itr, ] <- pr[, , j]
    }
  }
  list(oof = oof, extra = NULL)
}

## Guarda un punto de control por pliegue y otro por combinación de max.depth y
## min.node.size, porque el Random Forest de severidad (4 clases) tarda más de dos
## horas en total.
cv_rf <- function(X, y, K, nm) {
  oof <- list()
  for (md in c(10, 20, 0)) for (mns in c(2, 5, 10)) {
    f_parcial <- ruta_modelo("cvparcial_", nm, "_RF_", md, "_", mns)
    if (file.exists(f_parcial)) { oof <- c(oof, readRDS(f_parcial)); next }
    parte <- list()
    for (f in seq_len(N_FOLDS)) {
      itr <- FOLDS != f
      f_pl <- ruta_modelo("cvparcial_", nm, "_RF_", md, "_", mns, "_pliegue", f)
      if (file.exists(f_pl)) probs <- readRDS(f_pl) else {
        fit <- ranger(x = X[itr, ], y = factor(y[itr], levels = 0:(K - 1)), probability = TRUE, num.trees = 500,
                      max.depth = md, min.node.size = mns, num.threads = N_HILOS, seed = SEMILLA, verbose = FALSE)
        probs <- lapply(c(100, 200, 500), function(nt) predict(fit, X[!itr, ], num.trees = nt, num.threads = N_HILOS)$predictions)
        rm(fit); gc(verbose = FALSE)
        guardar_rds(probs, f_pl)
        log_msg("  RF max.depth =", md, "min.node.size =", mns, "pliegue", f)
      }
      for (j in 1:3) {
        nt <- c(100, 200, 500)[j]; pr <- probs[[j]]
        cfg <- sprintf("num.trees=%d;max.depth=%s;min.node.size=%d", nt, if (md == 0) "None" else md, mns)
        if (is.null(parte[[cfg]])) parte[[cfg]] <- if (K == 2) numeric(length(y)) else matrix(0, length(y), K)
        if (K == 2) parte[[cfg]][!itr] <- pr[, "1"] else parte[[cfg]][!itr, ] <- pr
      }
    }
    guardar_rds(parte, f_parcial)
    oof <- c(oof, parte)
  }
  list(oof = oof, extra = NULL)
}

params_xgb <- function(K, eta, md) {
  p <- list(eta = eta, max_depth = md, tree_method = "hist", nthread = N_HILOS, seed = SEMILLA)
  if (K == 2) c(p, objective = "binary:logistic", eval_metric = "logloss")
  else c(p, objective = "multi:softprob", num_class = K, eval_metric = "mlogloss")
}
prob_xgb <- function(fit, X, K) {
  p <- predict(fit, xgb.DMatrix(X))
  if (K == 2) p else if (is.null(dim(p))) matrix(p, ncol = K, byrow = TRUE) else p
}
cv_xgb <- function(X, y, K, nm) {
  oof <- list(); rondas <- list()
  for (eta in c(0.01, 0.1, 0.3)) for (md in c(3, 6, 10)) {
    cfg <- sprintf("learning_rate=%s;max_depth=%d", eta, md)
    oof[[cfg]] <- if (K == 2) numeric(length(y)) else matrix(0, length(y), K)
    for (f in seq_len(N_FOLDS)) {
      f_pl <- ruta_modelo("cvparcial_", nm, "_XGB_", eta, "_", md, "_pliegue", f)
      if (file.exists(f_pl)) r <- readRDS(f_pl) else {
        itr <- which(FOLDS != f)
        ids <- unique(tr_dt$PATIENT_ID[itr]); set.seed(SEMILLA + f)
        val_ids <- sample(ids, round(0.1 * length(ids)))
        ival <- itr[tr_dt$PATIENT_ID[itr] %in% val_ids]; ifit <- setdiff(itr, ival)
        fit <- xgb.train(params = params_xgb(K, eta, md), data = xgb.DMatrix(X[ifit, ], label = y[ifit]),
                         nrounds = 2000, evals = list(val = xgb.DMatrix(X[ival, ], label = y[ival])),
                         early_stopping_rounds = 50, verbose = 0)
        r <- list(rondas = as.integer(xgb.attr(fit, "best_iteration")) + 1L, pr = prob_xgb(fit, X[FOLDS == f, ], K))
        guardar_rds(r, f_pl)
      }
      rondas[[cfg]] <- c(rondas[[cfg]], r$rondas)
      if (K == 2) oof[[cfg]][FOLDS == f] <- r$pr else oof[[cfg]][FOLDS == f, ] <- r$pr
    }
    log_msg("  XGB", cfg, "rondas por pliegue:", paste(rondas[[cfg]], collapse = " "))
  }
  list(oof = oof, extra = rondas)
}

resumir_cv <- function(res, y, K, modelo) {
  rbindlist(lapply(names(res$oof), function(cfg) {
    oof <- res$oof[[cfg]]
    umb <- if (K == 2) umbral_optimo(y, oof) else NA_real_
    porpl <- rbindlist(lapply(seq_len(N_FOLDS), function(f) {
      i <- FOLDS == f
      metricas(y[i], if (K == 2) oof[i] else oof[i, , drop = FALSE], K, umb)
    }))
    data.table(modelo = modelo, config = cfg, umbral = umb,
               F1_media = mean(porpl$F1), F1_de = sd(porpl$F1),
               AUC_media = mean(porpl$AUC), AUPRC_media = mean(porpl$AUPRC), Brier_media = mean(porpl$Brier),
               rondas_xgb = if (!is.null(res$extra)) round(mean(res$extra[[cfg]])) else NA_integer_,
               F1_pliegues = paste(round(porpl$F1, 4), collapse = " "))
  }))
}

## Selección intramodelo: mayor F1 medio, descartando configuraciones con DE > 0,10.
## Selección intermodelo: mayor F1; con diferencia < 0,03 decide menor Brier,
## luego mayor AUPRC y luego mayor AUC (propuesta, sección 3.4).
seleccion_intra <- function(tab) {
  cand <- tab[F1_de <= 0.10]
  if (!nrow(cand)) { log_msg("  Ninguna configuración con DE <= 0,10; se usa la de mayor F1"); cand <- tab }
  cand[which.max(F1_media)]
}
seleccion_inter <- function(mejores) {
  top <- max(mejores$F1_media)
  mejores[F1_media >= top - 0.03][order(Brier_media, -AUPRC_media, -AUC_media)][1]
}

## =============================================================================
## 4. MODELOS FINALES Y EVALUACIÓN EN 2024
## =============================================================================

parsear_cfg <- function(cfg) {
  kv <- strsplit(strsplit(cfg, ";")[[1]], "=")
  setNames(lapply(kv, `[`, 2), sapply(kv, `[`, 1))
}
ajustar <- function(modelo, fila, X, y, K) {
  p <- parsear_cfg(fila$config)
  if (modelo == "LR") {
    C <- c(0.1, 1, 10); lam <- 1 / (C * nrow(X))
    fit <- glmnet(sin_ref(X), y, family = if (K == 2) "binomial" else "multinomial", alpha = if (p$penalty == "l1") 1 else 0,
                  lambda = ruta_lambda(lam), standardize = TRUE, type.multinomial = "ungrouped")
    list(fit = fit, s = 1 / (as.numeric(p$C) * nrow(X)))
  } else if (modelo == "RF") {
    list(fit = ranger(x = X, y = factor(y, levels = 0:(K - 1)), probability = TRUE,
                      num.trees = as.integer(p$num.trees), max.depth = if (p$max.depth == "None") 0 else as.integer(p$max.depth),
                      min.node.size = as.integer(p$min.node.size), num.threads = N_HILOS, seed = SEMILLA, verbose = FALSE))
  } else {
    list(fit = xgb.train(params = params_xgb(K, as.numeric(p$learning_rate), as.integer(p$max_depth)),
                         data = xgb.DMatrix(X, label = y), nrounds = fila$rondas_xgb, verbose = 0))
  }
}
estimar_prob <- function(modelo, obj, X, K) {
  if (modelo == "LR") {
    pr <- predict(obj$fit, sin_ref(X), s = obj$s, type = "response")
    if (K == 2) as.numeric(pr) else pr[, , 1]
  } else if (modelo == "RF") {
    pr <- predict(obj$fit, X, num.threads = N_HILOS)$predictions
    if (K == 2) pr[, "1"] else pr
  } else prob_xgb(obj$fit, X, K)
}
ic_bootstrap <- function(y, P, K, umbral) {
  set.seed(SEMILLA); n <- length(y)
  b <- rbindlist(lapply(seq_len(B_IC), function(i) {
    s <- sample.int(n, n, replace = TRUE)
    metricas(y[s], if (K == 2) P[s] else P[s, , drop = FALSE], K, umbral)
  }))
  b[, lapply(.SD, function(z) paste0("[", round(quantile(z, 0.025, na.rm = TRUE), 4), ", ",
                                       round(quantile(z, 0.975, na.rm = TRUE), 4), "]"))]
}

if (ETAPA %in% c("modelos", "todo")) {
  for (nm in names(DESENLACES)) {
    de <- DESENLACES[[nm]]; K <- de$K
    y_tr <- tr_dt[[de$col]]; y_te <- te_dt[[de$col]]
    cols <- columnas_desenlace(nm)
    for (modelo in c("LR", "RF", "XGB")) {
      f_cv <- ruta_modelo("cv_", nm, "_", modelo)
      if (file.exists(f_cv)) next
      log_msg("CV", nm, modelo)
      t0 <- Sys.time()
      res <- switch(modelo, LR = cv_lr(X_tr[, cols], y_tr, K), RF = cv_rf(X_tr[, cols], y_tr, K, nm),
                    XGB = cv_xgb(X_tr[, cols], y_tr, K, nm))
      tab <- resumir_cv(res, y_tr, K, modelo)
      ## minutos: duración de la última ejecución de esta validación cruzada. Si se
      ## reanudó desde puntos de control, no incluye el tiempo de las tandas anteriores.
      tab[, minutos := round(as.numeric(difftime(Sys.time(), t0, units = "mins")), 1)]
      guardar_rds(list(tabla = tab), f_cv)
      rm(res); gc(verbose = FALSE)
    }
    f_fin <- ruta_modelo("final_", nm)
    if (!file.exists(f_fin)) {
      tabs <- rbindlist(lapply(c("LR", "RF", "XGB"), function(m) readRDS(ruta_modelo("cv_", nm, "_", m))$tabla))
      guardar(tabs[order(modelo, -F1_media)], sprintf("04_cv_%s.csv", nm))
      mejores <- rbindlist(lapply(split(tabs, tabs$modelo), seleccion_intra))
      elegido <- seleccion_inter(mejores)
      finales <- list(); eval_te <- list()
      for (i in seq_len(nrow(mejores))) {
        fila <- mejores[i]; modelo <- fila$modelo
        f_m <- ruta_modelo("final_", nm, "_", modelo)
        if (file.exists(f_m)) { fm <- readRDS(f_m) } else {
          log_msg("Modelo final", nm, modelo, fila$config)
          obj <- ajustar(modelo, fila, X_tr[, cols], y_tr, K)
          P <- estimar_prob(modelo, obj, X_te[, cols], K)
          m <- metricas(y_te, P, K, fila$umbral)
          ic <- ic_bootstrap(y_te, P, K, fila$umbral); setnames(ic, paste0(names(ic), "_IC95"))
          fm <- list(obj = obj, fila = fila, P_te = P, m = m, ic = ic)
          guardar_rds(fm, f_m)
        }
        eval_te[[modelo]] <- cbind(data.table(desenlace = nm, modelo = modelo, config = fila$config,
                                              umbral = fila$umbral, F1_cv = fila$F1_media,
                                              seleccionado = modelo == elegido$modelo), fm$m, fm$ic)
        finales[[modelo]] <- list(obj = fm$obj, fila = fila, P_te = fm$P_te)
      }
      guardar_rds(list(finales = finales, elegido = elegido$modelo, cols = cols, mejores = mejores), f_fin)
      guardar(rbindlist(eval_te), sprintf("05_prueba_2024_%s.csv", nm))
    }
  }

  ## Tabla de criterios de éxito de la propuesta (sección 3.4) para el modelo elegido
  crit <- rbindlist(lapply(names(DESENLACES), function(nm) {
    e <- fread(file.path(DIR_SALIDA, "tablas", sprintf("05_prueba_2024_%s.csv", nm)))[seleccionado == TRUE]
    data.table(desenlace = nm, modelo = e$modelo, F1 = round(e$F1, 4), cumple_F1_060 = e$F1 > 0.60,
               AUPRC = round(e$AUPRC, 4), lift = round(e$lift, 2), cumple_lift_3 = e$lift > 3,
               AUC = round(e$AUC, 4), cumple_AUC_075 = e$AUC > 0.75,
               Brier = round(e$Brier, 4), cumple_Brier_020 = e$Brier < 0.20)
  }))
  guardar(crit, "05_criterios_exito_2024.csv")

  ## Odds ratios de la regresión logística (se informan siempre, como línea base interpretable)
  ors <- rbindlist(lapply(names(DESENLACES), function(nm) {
    fin <- readRDS(ruta_modelo("final_", nm)); lr <- fin$finales$LR$obj
    cf <- coef(lr$fit, s = lr$s)
    if (!is.list(cf)) cf <- list(`1` = cf)
    rbindlist(lapply(names(cf), function(k) {
      m <- as.matrix(cf[[k]])
      data.table(desenlace = nm, clase = k, termino = rownames(m), coef = m[, 1], odds_ratio = exp(m[, 1]))
    }))
  }))
  guardar(ors[termino != "(Intercept)"], "06_odds_ratios_LR.csv")

  ## Calibración del modelo elegido para mortalidad en 2024 (deciles de riesgo)
  fin <- readRDS(ruta_modelo("final_MORTALIDAD")); p <- fin$finales[[fin$elegido]]$P_te
  cal <- data.table(p = p, y = te_dt$MORTALIDAD)[, decil := cut(p, unique(quantile(p, 0:10 / 10)), include.lowest = TRUE, labels = FALSE)][
    , .(estimado = mean(p), observado = mean(y), n = .N), by = decil][order(decil)]
  guardar(cal, "05_calibracion_mortalidad_2024.csv")
  g <- ggplot(cal, aes(estimado, observado)) + geom_abline(linetype = 2, colour = "grey60") +
    geom_line(colour = PASTEL[3], linewidth = 1) + geom_point(colour = PASTEL[3], size = 2.5) +
    labs(x = "Mean estimated probability", y = "Observed death rate",
         title = sprintf("Calibration in 2024 (%s, risk deciles)", fin$elegido)) + theme_minimal(base_size = 12)
  guardar_fig(g, "fig03_calibration_mortality_2024.png", 6, 5)

  ## Distribución de los desenlaces por año
  dd <- rbind(coh[, .(anio = ANIO, outcome = "In-hospital death", clase = as.character(MORTALIDAD))],
              coh[, .(anio = ANIO, outcome = "Severity", clase = as.character(SEVERIDAD))],
              coh[, .(anio = ANIO, outcome = "Resource use tercile", clase = as.character(CONSUMO))])
  dd <- dd[, .N, by = .(anio, outcome, clase)][, pct := N / sum(N), by = .(anio, outcome)]
  g <- ggplot(dd, aes(factor(anio), pct, fill = clase)) + geom_col(width = 0.75) + facet_wrap(~outcome) +
    scale_fill_manual(values = PASTEL) + scale_y_continuous(labels = scales::percent) +
    labs(x = "Year", y = "Episodes", fill = "Class") + theme_minimal(base_size = 12)
  guardar_fig(g, "fig01_outcomes_by_year.png", 10, 4)

  ## F1 por pliegue de la mejor configuración de cada modelo
  f1p <- rbindlist(lapply(names(DESENLACES), function(nm) {
    m <- readRDS(ruta_modelo("final_", nm))$mejores
    m[, .(desenlace = DESENLACES[[nm]]$etiqueta, modelo, F1 = as.numeric(strsplit(F1_pliegues, " ")[[1]])), by = seq_len(nrow(m))]
  }))
  g <- ggplot(f1p, aes(modelo, F1, fill = modelo)) + geom_boxplot(width = 0.5, outlier.shape = NA) +
    geom_jitter(width = 0.08, size = 1.5, colour = "grey30") + facet_wrap(~desenlace, scales = "free_y") +
    scale_fill_manual(values = PASTEL[c(1, 2, 3)]) +
    labs(x = NULL, y = "F1 across patient-grouped folds", fill = NULL) + theme_minimal(base_size = 12) +
    theme(legend.position = "none")
  guardar_fig(g, "fig02_cv_f1_by_model.png", 10, 4)
}

## =============================================================================
## 5. EXPLICABILIDAD (SHAP), ESTABILIDAD Y ANÁLISIS DE SENSIBILIDAD
## =============================================================================
## SHAP se calcula siempre sobre el modelo XGBoost final, con TreeSHAP exacto
## (contribuciones e interacciones que entrega xgboost), en escala log-odds. La propuesta
## admite XGBoost o Random Forest para esta fase; se descarta el Random Forest
## porque TreeSHAP crece con el número de hojas por el cuadrado de la profundidad,
## y con 500 árboles sin límite de profundidad (decenas de miles de hojas por árbol)
## el cálculo no es viable, menos aún con interacciones y 20 réplicas bootstrap.
## Si la regresión logística resulta elegida, sus odds ratios están en la tabla 06.
## La selección se contrasta de dos maneras: con variantes de la cohorte y de los
## atributos (tablas 18) y con la importancia por permutación en los tres modelos
## finales (tablas 19).

## Devuelve una lista (una matriz n x columnas por clase) de valores SHAP, o de
## arreglos n x columnas x columnas si interacciones = TRUE
shap_xgb <- function(fit, Xs, K, clases = NULL, interacciones = FALSE) {
  if (is.null(clases)) clases <- if (K == 2) 1L else 0:(K - 1)
  p <- ncol(Xs); dm <- xgb.DMatrix(Xs)
  if (!interacciones) {
    c <- predict(fit, dm, predcontrib = TRUE)
    out <- if (K == 2) list(c[, 1:p, drop = FALSE]) else lapply(clases, function(k) matrix(c[, k + 1, 1:p], ncol = p))
  } else {
    c <- predict(fit, dm, predinteraction = TRUE)
    out <- if (K == 2) list(c[, 1:p, 1:p, drop = FALSE]) else lapply(clases, function(k) c[, k + 1, 1:p, 1:p, drop = FALSE][, 1, , ])
  }
  names(out) <- as.character(clases)
  out
}
a_variables <- function(S, cols) S %*% G[cols, , drop = FALSE]   # suma de columnas one-hot por variable

## Importancia de cada variable en un modelo: media del valor absoluto SHAP,
## promediada sobre todas las clases del desenlace (en mortalidad hay una sola).
## Así la importancia describe el desenlace completo y no solo su clase más alta.
importancia_shap <- function(fit, Xs, cs, K) {
  SVk <- lapply(shap_xgb(fit, Xs, K), a_variables, cols = cs)
  Reduce(`+`, lapply(SVk, function(m) colMeans(abs(m)))) / length(SVk)
}

## Submodelos dentro de cada categoría de la variable v (o tercil de edad), sin v
## como atributo y con la configuración elegida del modelo. Devuelve una fila por
## estrato con sus métricas en 2024 y los cinco atributos de mayor importancia SHAP.
## Cada estrato queda como punto de control en <salida>/modelos/<prefijo><desenlace>_<estrato>.rds
submodelos_estrato <- function(nm, de, fila, arbol, cols, v, prefijo) {
  K <- de$K; y_tr <- tr_dt[[de$col]]; y_te <- te_dt[[de$col]]
  estr_tr <- if (v == "AGE") cut(tr_dt$AGE, quantile(tr_dt$AGE, 0:3 / 3), include.lowest = TRUE) else tr_dt[[v]]
  estr_te <- if (v == "AGE") cut(te_dt$AGE, quantile(tr_dt$AGE, 0:3 / 3), include.lowest = TRUE) else te_dt[[v]]
  rbindlist(lapply(sort(unique(as.character(estr_tr))), function(e) {
    f_e <- ruta_modelo(prefijo, nm, "_", gsub("[^A-Za-z0-9]+", "_", e))
    if (file.exists(f_e)) return(readRDS(f_e))
    r <- (function() {
    itr <- which(as.character(estr_tr) == e); ite <- which(as.character(estr_te) == e)
    conteo <- tabulate(y_tr[itr] + 1L, K)
    if (length(itr) < MIN_ESTRATO || min(conteo) < MIN_CLASE || length(ite) == 0) {
      return(data.table(variable_dominante = v, estrato = e, n_train = length(itr), n_test = length(ite),
                        min_clase_train = min(conteo), ajustado = FALSE,
                        motivo = sprintf("menos de %d episodios o de %d por clase en entrenamiento, o sin episodios en 2024", MIN_ESTRATO, MIN_CLASE)))
    }
    cs <- cols[VAR_COL[cols] != v]
    ## Umbral propio del estrato (mortalidad): se elige con un 20 % de pacientes
    ## reservado dentro del estrato y luego el submodelo se reajusta con todo el estrato.
    umb <- NA_real_
    if (K == 2) {
      ids <- unique(tr_dt$PATIENT_ID[itr]); set.seed(SEMILLA)
      ih <- itr[tr_dt$PATIENT_ID[itr] %in% sample(ids, round(0.2 * length(ids)))]
      ia <- setdiff(itr, ih)
      umb <- if (length(unique(y_tr[ih])) == 2 && length(unique(y_tr[ia])) == 2)
        umbral_optimo(y_tr[ih], estimar_prob(arbol, ajustar(arbol, fila, X_tr[ia, cs], y_tr[ia], K), X_tr[ih, cs], K)) else fila$umbral
    }
    ob <- ajustar(arbol, fila, X_tr[itr, cs], y_tr[itr], K)
    P <- estimar_prob(arbol, ob, X_te[ite, cs], K)
    m <- metricas(y_te[ite], P, K, umb)
    ii <- ite[seq_len(min(1000, length(ite)))]
    top <- sort(importancia_shap(ob$fit, X_te[ii, cs], cs, K)[setdiff(VARIABLES, v)], decreasing = TRUE)[1:5]
    cbind(data.table(variable_dominante = v, estrato = e, n_train = length(itr), n_test = length(ite),
                     min_clase_train = min(conteo), ajustado = TRUE, motivo = "", umbral_estrato = umb),
          m, data.table(top5_shap = paste(names(top), collapse = ", ")))
    })()
    guardar_rds(r, f_e); log_msg("  estrato", nm, e); r
  }), fill = TRUE)
}

## Regla de selección sobre un vector de importancias con nombre: entre las cinco
## primeras y con al menos el 5 % de la importancia total.
aplicar_regla <- function(importancia, variante) {
  dt <- data.table(variante = variante, variable = names(importancia), importancia = as.numeric(importancia))
  dt[, pct := 100 * importancia / sum(importancia)]
  dt <- dt[order(-importancia)][, rank := .I]
  dt[, supera_5pct := pct >= 5][, seleccionada := rank <= 5 & supera_5pct]
  dt
}
## Importancia SHAP por variable para una matriz cualquiera: var_col dice a qué
## variable pertenece cada columna (sirve para las variantes que agregan o quitan columnas).
importancia_shap_grupos <- function(fit, Xs, var_col, K) {
  vars <- unique(var_col)
  Gv <- sapply(vars, function(v) as.numeric(var_col == v))
  SVk <- lapply(shap_xgb(fit, Xs, K), function(S) S %*% Gv)
  imp <- Reduce(`+`, lapply(SVk, function(m) colMeans(abs(m)))) / length(SVk)
  setNames(imp, vars)
}
## Comprobaciones de la selección de un desenlace. Cada variante usa la
## configuración elegida del XGBoost y la misma regla de selección:
##   muestra_base              la selección principal (N_SHAP egresos de 2024)
##   todo_2024                 el mismo modelo, SHAP sobre todos los egresos de 2024
##   sin_pacientes_repetidos   el mismo modelo, solo egresos de 2024 de pacientes
##                             sin egresos en 2022 ni 2023
##   adultos                   modelo reajustado y evaluado con 18 años o más
##   sin_grupo_de_cancer       modelo reajustado sin el grupo de cáncer, que comparte
##                             el diagnóstico principal con la severidad y el peso GRD
##   con_hospital              modelo reajustado con el hospital como atributo adicional
##   sin_severidad_0           (solo severidad) modelo reajustado sin los episodios
##                             ambulatorios (código 0), con tres clases
comprobar_seleccion <- function(nm, de, fit, fila, cols, imp) {
  K <- de$K; y_tr <- tr_dt[[de$col]]; y_te <- te_dt[[de$col]]
  vc <- VAR_COL[cols]
  sel <- list(); met <- list()
  agregar <- function(variante, importancia, y, P, Kv, n_train) {
    sel[[variante]] <<- aplicar_regla(importancia, variante)
    met[[variante]] <<- cbind(data.table(variante = variante, n_train = n_train, n_test = length(y)), metricas(y, P, Kv, fila$umbral))
    log_msg("  comprobación", nm, variante)
  }
  reajustar <- function(variante, itr, ite, Xtr, Xte, var_col, ytr = y_tr, yte = y_te, Kv = K) {
    ob <- ajustar("XGB", fila, Xtr[itr, , drop = FALSE], ytr[itr], Kv)
    agregar(variante, importancia_shap_grupos(ob$fit, Xte[ite, , drop = FALSE], var_col, Kv), yte[ite],
            prob_xgb(ob$fit, Xte[ite, , drop = FALSE], Kv), Kv, length(itr))
  }
  P_te <- prob_xgb(fit, X_te[, cols], K)
  sel[["muestra_base"]] <- aplicar_regla(setNames(imp$importancia, imp$variable), "muestra_base")
  agregar("todo_2024", importancia_shap_grupos(fit, X_te[, cols], vc, K), y_te, P_te, K, nrow(X_tr))
  ids_prev <- unique(tr_dt[ANIO %in% 2022:2023, PATIENT_ID])
  i_nr <- which(!te_dt$PATIENT_ID %in% ids_prev)
  agregar("sin_pacientes_repetidos", importancia_shap_grupos(fit, X_te[i_nr, cols], vc, K), y_te[i_nr],
          if (K == 2) P_te[i_nr] else P_te[i_nr, , drop = FALSE], K, nrow(X_tr))
  reajustar("adultos", which(tr_dt$AGE >= 18), which(te_dt$AGE >= 18), X_tr[, cols], X_te[, cols], vc)
  c_sg <- cols[VAR_COL[cols] != "CANCER_GROUP"]
  reajustar("sin_grupo_de_cancer", seq_len(nrow(X_tr)), seq_len(nrow(X_te)), X_tr[, c_sg], X_te[, c_sg], VAR_COL[c_sg])
  hosp <- sort(unique(tr_dt$COD_HOSPITAL))
  H_tr <- sapply(hosp, function(h) as.numeric(tr_dt$COD_HOSPITAL == h)); H_te <- sapply(hosp, function(h) as.numeric(te_dt$COD_HOSPITAL == h))
  reajustar("con_hospital", seq_len(nrow(X_tr)), seq_len(nrow(X_te)), cbind(X_tr[, cols], H_tr), cbind(X_te[, cols], H_te),
            c(vc, rep("HOSPITAL", length(hosp))))
  if (nm == "SEVERIDAD") reajustar("sin_severidad_0", which(y_tr >= 1), which(y_te >= 1), X_tr[, cols], X_te[, cols], vc,
                                   ytr = y_tr - 1L, yte = y_te - 1L, Kv = 3L)
  list(seleccion = rbindlist(sel), metricas = rbindlist(met, fill = TRUE))
}
## Importancia por permutación de cada atributo en los tres modelos finales: aumento
## de la pérdida logarítmica en N_PERM egresos de 2024 al permutar juntas todas las
## columnas del atributo (media de B_PERM permutaciones). Sirve para contrastar el
## orden que da SHAP con un método que no depende de SHAP ni de la familia del modelo.
importancia_permutacion <- function(nm, de, finales, cols) {
  K <- de$K; y_te <- te_dt[[de$col]]
  set.seed(SEMILLA); i_p <- sort(sample.int(nrow(X_te), min(N_PERM, nrow(X_te))))
  Xp <- X_te[i_p, cols]; y_p <- y_te[i_p]
  perdida <- function(P) {
    pr <- if (K == 2) ifelse(y_p == 1, P, 1 - P) else P[cbind(seq_along(y_p), y_p + 1L)]
    -mean(log(pmax(pr, 1e-15)))
  }
  rbindlist(lapply(names(finales), function(mo) {
    ob <- finales[[mo]]$obj; base <- perdida(estimar_prob(mo, ob, Xp, K))
    r <- rbindlist(lapply(VARIABLES, function(v) {
      jj <- which(VAR_COL[cols] == v)
      d <- sapply(seq_len(B_PERM), function(b) {
        set.seed(SEMILLA + b); Xq <- Xp; Xq[, jj] <- Xp[sample.int(nrow(Xp)), jj]
        perdida(estimar_prob(mo, ob, Xq, K)) - base
      })
      data.table(desenlace = nm, modelo = mo, variable = v, perdida_base = base, aumento_perdida = mean(d), aumento_de = sd(d))
    }))
    log_msg("  permutación", nm, mo)
    r[order(-aumento_perdida)][, rank := .I]
  }))
}

## Libera los modelos de la etapa anterior (los Random Forest ocupan varios GB) antes
## de la explicabilidad, para que la etapa "todo" quepa en la memoria del servidor.
suppressWarnings(rm(finales, eval_te, fin, cal, dd, ors)); gc(verbose = FALSE)

if (ETAPA %in% c("shap", "todo")) {
  for (nm in names(DESENLACES)) {
    de <- DESENLACES[[nm]]; K <- de$K; foco <- as.character(de$foco)
    fin <- readRDS(ruta_modelo("final_", nm)); cols <- fin$cols
    arbol <- "XGB"
    obj <- fin$finales[[arbol]]$obj; fit <- obj$fit
    f_perm <- ruta_modelo("permutacion_", nm)
    if (!file.exists(f_perm)) guardar_rds(importancia_permutacion(nm, de, fin$finales, cols), f_perm)
    fin$finales <- fin$finales[arbol]; gc(verbose = FALSE)   # en adelante solo se necesita el XGBoost
    log_msg("SHAP", nm, "con XGBoost; modelo elegido por validación cruzada:", fin$elegido)

    set.seed(SEMILLA)
    i_shap <- sort(sample.int(nrow(X_te), min(N_SHAP, nrow(X_te))))
    S <- shap_xgb(fit, X_te[i_shap, cols], K)
    SV <- lapply(S, a_variables, cols = cols)

    ## Importancia global: media del valor absoluto SHAP por variable original
    ## (promediada sobre todas las clases). La regla de selección se aplica a esa
    ## importancia; la de la clase foco se guarda solo como referencia.
    imp <- data.table(variable = VARIABLES,
                      importancia = Reduce(`+`, lapply(SV, function(m) colMeans(abs(m)))) / length(SV),
                      importancia_foco = colMeans(abs(SV[[foco]])))
    imp[, pct := 100 * importancia / sum(importancia)][, pct_foco := 100 * importancia_foco / sum(importancia_foco)]
    imp <- imp[order(-importancia)][, rank := .I]
    imp[, top5 := rank <= 5][, supera_5pct := pct >= 5]
    imp[, seleccionada := top5 & supera_5pct]
    imp[, `:=`(desenlace = nm, modelo = arbol, clase_foco = foco)]
    guardar(imp, sprintf("07_shap_importancia_%s.csv", nm))

    g <- ggplot(imp[rank <= 10], aes(reorder(variable, pct), pct)) +
      geom_col(fill = PASTEL[3], width = 0.7) + coord_flip() +
      labs(x = NULL, y = "Share of mean |SHAP| (%)", title = sprintf("%s (%s)", de$etiqueta, arbol)) +
      theme_minimal(base_size = 12)
    guardar_fig(g, sprintf("fig04_shap_importance_%s.png", tolower(nm)), 7, 5)

    ## Perfiles: SHAP medio de la clase foco por nivel (o decil de edad) de cada variable
    d_s <- te_dt[i_shap]
    perf <- rbindlist(lapply(VARIABLES, function(v) {
      nivel <- if (v == "AGE") as.character(cut(d_s$AGE, unique(quantile(d_s$AGE, 0:10 / 10)), include.lowest = TRUE)) else d_s[[v]]
      data.table(variable = v, nivel = nivel, shap = SV[[foco]][, v], y = d_s[[de$col]] == de$foco)[
        , .(n = .N, shap_medio = mean(shap), tasa_observada_foco = mean(y)), by = .(variable, nivel)]
    }))
    perf <- merge(perf, imp[, .(variable, rank)], by = "variable")[order(rank, -shap_medio)]
    guardar(perf, sprintf("08_perfiles_shap_%s.csv", nm))
    top3 <- imp[rank <= 3, variable]
    g <- ggplot(perf[variable %in% top3], aes(shap_medio, reorder(paste(variable, nivel, sep = ": "), shap_medio))) +
      geom_vline(xintercept = 0, colour = "grey60") + geom_point(aes(size = n), colour = PASTEL[2]) +
      labs(x = sprintf("Mean SHAP value for %s", tolower(de$etiqueta)), y = NULL, size = "Episodes") +
      theme_minimal(base_size = 11)
    guardar_fig(g, sprintf("fig05_shap_profiles_%s.png", tolower(nm)), 8, 7)

    ## Interacciones: las 5 parejas de variables con mayor |interacción SHAP| media
    if (!file.exists(file.path(DIR_SALIDA, "tablas", sprintf("09_interacciones_top5_%s.csv", nm)))) {
    i_int <- i_shap[seq_len(min(N_INTER, length(i_shap)))]
    I <- shap_xgb(fit, X_te[i_int, cols], K, clases = de$foco, interacciones = TRUE)[[1]]
    Gc <- G[cols, , drop = FALSE]
    acum <- matrix(0, length(VARIABLES), length(VARIABLES), dimnames = list(VARIABLES, VARIABLES))
    for (r in seq_len(dim(I)[1])) acum <- acum + abs(t(Gc) %*% I[r, , ] %*% Gc)
    acum <- 2 * acum / dim(I)[1]
    pares <- as.data.table(as.table(acum))[as.integer(factor(V1, VARIABLES)) < as.integer(factor(V2, VARIABLES))]
    setnames(pares, c("variable_1", "variable_2", "interaccion_media_abs"))
    guardar(pares[order(-interaccion_media_abs)][1:5], sprintf("09_interacciones_top5_%s.csv", nm))
    rm(I); gc(verbose = FALSE)
    }

    ## Explicaciones locales: 50 casos (mitad con el desenlace foco y mitad sin él)
    set.seed(SEMILLA)
    pos <- which(d_s[[de$col]] == de$foco); neg <- which(d_s[[de$col]] != de$foco)
    casos <- c(sample(pos, min(N_LOCAL / 2, length(pos))), sample(neg, N_LOCAL - min(N_LOCAL / 2, length(pos))))
    loc <- rbindlist(lapply(casos, function(r) {
      s <- SV[[foco]][r, ]; o <- order(-abs(s))[1:5]
      vals <- sapply(VARIABLES[o], function(v) as.character(d_s[[v]][r]))
      data.table(caso = r, desenlace_observado = d_s[[de$col]][r], variable = VARIABLES[o], valor = vals, shap = s[o])
    }))
    guardar(loc, sprintf("10_casos_locales_%s.csv", nm))

    ## Estabilidad: B_BOOT réplicas bootstrap del entrenamiento con la misma configuración
    f_boot <- ruta_modelo("bootk_", nm)
    if (!file.exists(f_boot)) {
      fila <- fin$finales[[arbol]]$fila; y_tr <- tr_dt[[de$col]]
      i_b <- i_shap[seq_len(min(N_SHAP_BOOT, length(i_shap)))]
      boot <- rbindlist(lapply(seq_len(B_BOOT), function(b) {
        f_b <- ruta_modelo("bootk_", nm, "_replica", b)
        if (file.exists(f_b)) return(readRDS(f_b))
        set.seed(SEMILLA + b); s <- sample.int(nrow(X_tr), replace = TRUE)
        ob <- ajustar(arbol, fila, X_tr[s, cols], y_tr[s], K)
        log_msg("  bootstrap", nm, b)
        r <- data.table(replica = b, variable = VARIABLES, importancia = importancia_shap(ob$fit, X_te[i_b, cols], cols, K))[order(-importancia)][, rank := .I]
        guardar_rds(r, f_b); r
      }))
      guardar_rds(boot, f_boot)
    }
    boot <- readRDS(f_boot)
    ## En cada réplica se aplica la misma regla de selección (entre las cinco
    ## primeras y al menos 5 % de la importancia) y se cuenta en cuántas réplicas
    ## queda seleccionada cada variable.
    boot[, pct := 100 * importancia / sum(importancia), by = replica]
    est <- boot[, .(replicas = .N, replicas_seleccionada = sum(rank <= 5 & pct >= 5),
                    pct_min = min(pct), pct_max = max(pct), importancia_media = mean(importancia),
                    cv_importancia = sd(importancia) / mean(importancia)), by = variable]
    guardar(merge(imp[, .(variable, rank, pct, seleccionada)], est, by = "variable")[order(rank)], sprintf("11_estabilidad_bootstrap_%s.csv", nm))
    g <- ggplot(boot[variable %in% imp[rank <= 10, variable]], aes(reorder(variable, importancia), importancia)) +
      geom_boxplot(fill = PASTEL[1], width = 0.6) + coord_flip() +
      labs(x = NULL, y = "Mean |SHAP| across bootstrap replicates", title = de$etiqueta) + theme_minimal(base_size = 12)
    guardar_fig(g, sprintf("fig06_bootstrap_stability_%s.png", tolower(nm)), 7, 5)

    ## Variable dominante (> 30 %): submodelos por categoría (o tercil de edad)
    dom <- imp[pct > 100 * UMBRAL_DOMINANCIA, variable]
    if (length(dom)) {
      sub <- submodelos_estrato(nm, de, fin$finales[[arbol]]$fila, arbol, cols, dom[1], "estratok_")
      guardar(sub, sprintf("12_submodelos_estratificados_%s.csv", nm))
    }

    ## Caracterización de cada grupo de cáncer: un submodelo por grupo, sin el grupo
    ## de cáncer como atributo, para los tres desenlaces. Cuando el grupo de cáncer ya
    ## es la variable dominante del desenlace, se reutilizan esos submodelos.
    f_cg <- sprintf("14_submodelos_por_cancer_%s.csv", nm)
    cg <- if (length(dom) && dom[1] == "CANCER_GROUP") sub else
      submodelos_estrato(nm, de, fin$finales[[arbol]]$fila, arbol, cols, "CANCER_GROUP", "cancerk_")
    guardar(cg, f_cg)

    ## Sensibilidad: entrenamiento sin 2020 y 2021 (pandemia), prueba en 2024
    if (!file.exists(file.path(DIR_SALIDA, "tablas", sprintf("13_sensibilidad_pandemia_shap_%s.csv", nm)))) {
    i_np <- which(!tr_dt$ANIO %in% c(2020, 2021))
    fila <- fin$finales[[arbol]]$fila
    ob <- ajustar(arbol, fila, X_tr[i_np, cols], tr_dt[[de$col]][i_np], K)
    P <- estimar_prob(arbol, ob, X_te[, cols], K)
    imp_np <- data.table(variable = VARIABLES, importancia = importancia_shap(ob$fit, X_te[i_shap[seq_len(min(N_SHAP_BOOT, length(i_shap)))], cols], cols, K))[, pct_sin_pandemia := 100 * importancia / sum(importancia)][order(-importancia)][, rank_sin_pandemia := .I]
    imp_np[, seleccionada_sin_pandemia := rank_sin_pandemia <= 5 & pct_sin_pandemia >= 5]
    sens <- merge(imp[, .(variable, pct, seleccionada)], imp_np[, .(variable, pct_sin_pandemia, seleccionada_sin_pandemia)], by = "variable")[order(-pct)]
    guardar(cbind(data.table(desenlace = nm, modelo = arbol, n_train = length(i_np)),
                  metricas(te_dt[[de$col]], P, K, fila$umbral)), sprintf("13_sensibilidad_pandemia_metricas_%s.csv", nm))
    guardar(sens, sprintf("13_sensibilidad_pandemia_shap_%s.csv", nm))
    }

    ## Comprobaciones de la selección (tablas 18)
    f_chk <- ruta_modelo("comprobaciones_", nm)
    if (!file.exists(f_chk)) guardar_rds(comprobar_seleccion(nm, de, fit, fin$finales[[arbol]]$fila, cols, imp), f_chk)
    chk <- readRDS(f_chk)
    guardar(chk$seleccion, sprintf("18_comprobaciones_seleccion_%s.csv", nm))
    guardar(chk$metricas, sprintf("18_comprobaciones_metricas_%s.csv", nm))

    ## Comparación del orden de SHAP con la importancia por permutación (tablas 19)
    perm <- readRDS(f_perm)
    comp <- merge(imp[, .(variable, rank_shap = rank, pct_shap = pct, seleccionada)],
                  dcast(perm, variable ~ modelo, value.var = c("rank", "aumento_perdida")), by = "variable")[order(rank_shap)]
    guardar(cbind(desenlace = nm, comp), sprintf("19_comparacion_metodos_%s.csv", nm))
    guardar(rbindlist(lapply(c("LR", "RF", "XGB"), function(mo) {
      r <- comp[[paste0("rank_", mo)]]
      data.table(desenlace = nm, modelo_permutacion = mo, spearman_con_shap = cor(comp$rank_shap, r, method = "spearman"),
                 seleccionadas_shap = sum(comp$seleccionada),
                 seleccionadas_shap_en_top5_permutacion = sum(comp$seleccionada & r <= 5),
                 top5_permutacion = paste(comp[order(r)][1:5, variable], collapse = ", "))
    })), sprintf("19_comparacion_metodos_resumen_%s.csv", nm))
    rm(S, SV); gc(verbose = FALSE)
  }
  ## Descripción de cada grupo de cáncer en la cohorte completa (2019-2024)
  desc <- coh[, .(egresos = .N, egresos_train = sum(ANIO %in% ANIOS_TRAIN), egresos_test = sum(ANIO == ANIO_TEST),
                  edad_media = mean(AGE), pct_urgencia = 100 * mean(ADMISSION_TYPE == "EMERGENCY"),
                  pct_muerte = 100 * mean(MORTALIDAD == 1), pct_severidad3 = 100 * mean(SEVERIDAD == 3),
                  pct_consumo_alto = 100 * mean(CONSUMO == 2)), by = CANCER_GROUP][order(-egresos)]
  guardar(desc, "14_descriptivo_por_cancer.csv")
  figuras_manuscrito()
  log_msg("Pipeline terminado")
}
