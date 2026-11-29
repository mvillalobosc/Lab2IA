# =============================================================================
# tests/make_synthetic_grd.R
#
# Synthetic FONASA DRG files for testing the pipeline end to end without the
# real data. The files reproduce the format quirks documented for the published
# GRD_PUBLICO files of 2019 to 2024, so that every step meets them in testing
# before it meets them in production:
#
#   2019, 2020  UTF-8, dates as YYYY-MM-DD
#   2021        UTF-8 with a byte order mark
#   2022        UTF-16, named GRD_PUBLICO_EXTERNO_2022.txt, and about 13 % of the
#               lines carry a literal "|" inside HOSPPROCEDENCIA, which gives
#               them one field more than the header
#   2023        UTF-16, admission, discharge, transfer and surgery dates written
#               as DD-MM-YYYY (birth date stays YYYY-MM-DD)
#   2024        Windows-1252, patient identifier renamed to ID_BENEFICIARIO
#   every year  IR_29301_PESO with a comma decimal mark, "DESCONOCIDO" written
#               into some diagnosis and procedure cells, and a few exact
#               duplicate rows
#
# The clinical content is invented. Stroke cases carry planted associations
# (older age, longer stay, head CT 87.03, brain MRI 88.91, hypertension I10,
# atrial fibrillation I48.9, dysphagia R13, thrombolysis 99.10 for ischaemic
# stroke only), so that the screening and the selection steps have something
# real to find, and the codes P1 to P5 below are pure noise.
#
# Usage, from StrokeGRDCL/:
#   Rscript tests/make_synthetic_grd.R tests/synthetic/raw/grd 12000
# =============================================================================

args <- commandArgs(trailingOnly = TRUE)
out_dir <- if (length(args) >= 1) args[1] else "tests/synthetic/raw/grd"
n_per_year <- if (length(args) >= 2) as.integer(args[2]) else 12000L
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

set.seed(20261128)

comunas <- c("PUENTE ALTO", "LA FLORIDA", "MAIPÚ", "COQUIMBO", "SAN CARLOS",
             "CONCEPCIÓN", "TEMUCO", "VALPARAÍSO", "ÑUÑOA", "ARICA",
             "ANTOFAGASTA", "TALCA", "CHILLÁN", "OSORNO", "PUNTA ARENAS")
hospitals <- c("114101", "118100", "116105", "113100", "109100", "121109")
other_dx <- c("K80.2", "K35.8", "O80.0", "J18.9", "N39.0", "S72.0", "C50.9",
              "H26.9", "U07.1", "E86", "J44.1", "N18.5", "K40.9", "Z51.1")
comorb <- c("I10", "E11.9", "E78.5", "J45.9", "F32.9", "Z92.2", "Z92.4", "N18.9")
other_px <- c("99.29", "90.59", "99.21", "99.19", "89.52", "93.59", "88.72",
              "87.44", "45.13", "38.93", "96.6", "99.04", "89.50")
noise_px <- c("88.01", "93.11", "93.18", "57.94", "86.59")

header <- c(
  "CIP_ENCRIPTADO", "SEXO", "FECHA_NACIMIENTO", "ETNIA", "NACIONALIDAD",
  "PROVINCIA", "COMUNA", "SERVICIO_SALUD", "PREVISION", "COD_HOSPITAL",
  "TIPO_ACTIVIDAD", "TIPO_INGRESO", "TIPO_PROCEDENCIA", "HOSPPROCEDENCIA",
  "ESPECIALIDAD_MEDICA", "FECHA_INGRESO", "SERVICIOINGRESO",
  paste0("FECHATRASLADO", 1:9), paste0("SERVICIOTRASLADO", 1:9),
  "FECHAALTA", "SERVICIOALTA", "TIPOALTA", "MEDICOALTA_ENCRIPTADO",
  paste0("DIAGNOSTICO", 1:35), paste0("PROCEDIMIENTO", 1:30),
  "FECHAPROCEDIMIENTO1", "FECHAINTERV1", "MEDICOINTERV1_ENCRIPTADO",
  "ESPECIALIDADINTERVENCION", "USOSPABELLON", "IR_29301_COD_GRD",
  "IR_29301_PESO", "IR_29301_SEVERIDAD", "IR_29301_MORTALIDAD"
)

fmt_date <- function(d, style) {
  out <- if (style == "dmy") format(d, "%d-%m-%Y") else format(d, "%Y-%m-%d")
  out[is.na(d)] <- ""
  out
}

make_year <- function(year, n) {
  # Case mix: about 3 % principal stroke, 2 % secondary-only stroke.
  role <- sample(c("none", "principal", "secondary"), n, replace = TRUE,
                 prob = c(0.95, 0.03, 0.02))
  subtype <- ifelse(role == "none", NA,
                    sample(c("isq", "hem", "unsp"), n, replace = TRUE,
                           prob = c(0.62, 0.18, 0.20)))
  stroke <- role != "none"

  age <- ifelse(stroke, round(rnorm(n, 70, 12)), round(runif(n, 0, 95)))
  age <- pmin(pmax(age, 0), 104)
  admit <- as.Date(sprintf("%d-01-01", year)) + sample(0:360, n, replace = TRUE)
  # Birth date that gives the intended age, with a random day so that some
  # birthdays fall after the admission date in the admission year.
  birth <- admit - round(age * 365.25) - sample(0:364, n, replace = TRUE)
  los <- ifelse(stroke, rpois(n, 9) + 1, rpois(n, 3))
  dis <- admit + los
  # Keep the discharge inside the file year, as in the real files.
  dis[dis > as.Date(sprintf("%d-12-31", year))] <- as.Date(sprintf("%d-12-31", year))

  sexo <- sample(c("MUJER", "HOMBRE"), n, replace = TRUE, prob = c(0.58, 0.42))
  comuna <- sample(comunas, n, replace = TRUE)

  diag <- matrix("", n, 35)
  proc <- matrix("", n, 30)

  stroke_code <- ifelse(subtype == "isq", sample(c("I63.9", "I63.5", "I63.3"), n, TRUE),
                 ifelse(subtype == "hem", sample(c("I61.9", "I61.0"), n, TRUE), "I64"))

  for (i in seq_len(n)) {
    d <- character(0)
    p <- character(0)
    if (role[i] == "principal") {
      d <- c(stroke_code[i])
    } else {
      d <- c(sample(other_dx, 1))
    }
    k_com <- rpois(1, if (stroke[i]) 3 else 1.2)
    if (k_com > 0) d <- c(d, sample(comorb, min(k_com, length(comorb))))
    if (stroke[i]) {
      if (runif(1) < 0.55) d <- c(d, "I10")
      if (runif(1) < 0.30) d <- c(d, "I48.9")
      if (runif(1) < 0.25) d <- c(d, "R13")
    }
    if (role[i] == "secondary") d <- c(d, stroke_code[i])
    d <- unique(d)
    k_px <- rpois(1, if (stroke[i]) 4 else 2)
    if (k_px > 0) p <- sample(c(other_px, noise_px), min(k_px, 18))
    if (stroke[i]) {
      if (runif(1) < 0.85) p <- c(p, "87.03")
      if (runif(1) < 0.35) p <- c(p, "88.91")
      if (subtype[i] == "isq" && runif(1) < 0.15) p <- c(p, "99.10")
    } else if (runif(1) < 0.04) {
      p <- c(p, "87.03")
    }
    p <- unique(p)
    if (runif(1) < 0.01) d[length(d)] <- "DESCONOCIDO"
    if (length(p) > 0 && runif(1) < 0.005) p[1] <- "DESCONOCIDO"
    diag[i, seq_along(d)] <- d[seq_len(min(length(d), 35))]
    if (length(p) > 0) proc[i, seq_along(p)] <- p[seq_len(min(length(p), 30))]
  }

  date_style <- if (year == 2023) "dmy" else "ymd"
  procedencia <- ifelse(runif(n) < 0.12, "HOSPITAL SAN PABLO (COQUIMBO)", "")

  df <- data.frame(
    CIP_ENCRIPTADO = sprintf("%010d", sample(1e6:9e6, n, replace = TRUE)),
    SEXO = sexo,
    FECHA_NACIMIENTO = fmt_date(birth, "ymd"),
    ETNIA = sample(c("NINGUNO", "OTRO", "MAPUCHE"), n, TRUE, c(0.6, 0.38, 0.02)),
    NACIONALIDAD = "CHILE",
    PROVINCIA = "SANTIAGO",
    COMUNA = comuna,
    SERVICIO_SALUD = "METROPOLITANO SURORIENTE",
    PREVISION = "FONASA INSTITUCIONAL - (MAI) B",
    COD_HOSPITAL = sample(hospitals, n, TRUE),
    TIPO_ACTIVIDAD = "HOSPITALIZACIÓN",
    TIPO_INGRESO = sample(c("URGENCIA", "PROGRAMADA"), n, TRUE),
    TIPO_PROCEDENCIA = "SERVICIO EMERGENCIA (DOMICILIO)",
    HOSPPROCEDENCIA = procedencia,
    ESPECIALIDAD_MEDICA = ifelse(stroke, "NEUROLOGÍA ADULTO", "MEDICINA INTERNA"),
    FECHA_INGRESO = fmt_date(admit, date_style),
    SERVICIOINGRESO = "MEDICINA",
    stringsAsFactors = FALSE
  )
  for (j in 1:9) df[[paste0("FECHATRASLADO", j)]] <- ""
  for (j in 1:9) df[[paste0("SERVICIOTRASLADO", j)]] <- ""
  df$FECHATRASLADO1 <- ifelse(runif(n) < 0.05, fmt_date(admit + 1, date_style), "")
  df$FECHAALTA <- fmt_date(dis, date_style)
  df$SERVICIOALTA <- "MEDICINA"
  df$TIPOALTA <- ifelse(stroke & runif(n) < 0.1, "FALLECIDO", "DOMICILIO")
  df$MEDICOALTA_ENCRIPTADO <- sprintf("%08d", sample(1e5:9e5, n, TRUE))
  for (j in 1:35) df[[paste0("DIAGNOSTICO", j)]] <- diag[, j]
  for (j in 1:30) df[[paste0("PROCEDIMIENTO", j)]] <- proc[, j]
  df$FECHAPROCEDIMIENTO1 <- ""
  df$FECHAINTERV1 <- ifelse(runif(n) < 0.3, fmt_date(admit, date_style), "")
  df$MEDICOINTERV1_ENCRIPTADO <- ""
  df$ESPECIALIDADINTERVENCION <- ""
  df$USOSPABELLON <- ifelse(runif(n) < 0.3, "1", "")
  df$IR_29301_COD_GRD <- sprintf("%06d", sample(10000:239999, n, TRUE))
  df$IR_29301_PESO <- gsub(".", ",", sprintf("%.4f", runif(n, 0.3, 4)), fixed = TRUE)
  df$IR_29301_SEVERIDAD <- as.character(sample(0:3, n, TRUE))
  df$IR_29301_MORTALIDAD <- as.character(sample(0:3, n, TRUE))
  df <- df[, header]

  # A few exact duplicates.
  dup <- sample(seq_len(n), 15)
  df <- rbind(df, df[dup, ])

  if (year == 2024) names(df)[1] <- "ID_BENEFICIARIO"
  list(df = df, truth = data.frame(year = year, role = role[c(seq_len(n), dup)],
                                   subtype = subtype[c(seq_len(n), dup)]))
}

write_year <- function(df, year) {
  lines <- do.call(paste, c(unname(as.list(df)), sep = "|"))
  if (year == 2022) {
    # One literal "|" inside HOSPPROCEDENCIA on lines that have a value there.
    hp <- which(names(df) == "HOSPPROCEDENCIA")
    has <- which(df$HOSPPROCEDENCIA != "")
    for (i in has) {
      r <- vapply(df[i, ], as.character, character(1))
      r[hp] <- "HOSPITAL SAN PABLO | COQUIMBO"
      lines[i] <- paste(r, collapse = "|")
    }
  }
  txt <- c(paste(names(df), collapse = "|"), lines)
  fname <- if (year == 2022) "GRD_PUBLICO_EXTERNO_2022.txt" else sprintf("GRD_PUBLICO_%d.txt", year)
  path <- file.path(out_dir, fname)
  body <- paste0(paste(txt, collapse = "\r\n"), "\r\n")
  if (year %in% c(2019, 2020)) {
    writeBin(charToRaw(enc2utf8(body)), path)
  } else if (year == 2021) {
    writeBin(c(as.raw(c(0xEF, 0xBB, 0xBF)), charToRaw(enc2utf8(body))), path)
  } else if (year %in% c(2022, 2023)) {
    raw16 <- iconv(enc2utf8(body), from = "UTF-8", to = "UTF-16LE", toRaw = TRUE)[[1]]
    writeBin(c(as.raw(c(0xFF, 0xFE)), raw16), path)
  } else {
    raw1252 <- iconv(enc2utf8(body), from = "UTF-8", to = "CP1252", toRaw = TRUE)[[1]]
    writeBin(raw1252, path)
  }
  path
}

truth_all <- list()
for (year in 2019:2024) {
  y <- make_year(year, n_per_year)
  p <- write_year(y$df, year)
  truth_all[[as.character(year)]] <- y$truth
  cat(sprintf("%s  %d rows  %.1f MB\n", basename(p), nrow(y$df), file.info(p)$size / 1e6))
}
truth <- do.call(rbind, truth_all)
utils::write.csv(truth, file.path(dirname(out_dir), "truth.csv"), row.names = FALSE)
