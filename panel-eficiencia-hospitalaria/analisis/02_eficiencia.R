# 02_eficiencia.R
# Calcula la eficiencia técnica de cada hospital, año por año, con DEA orientado
# a la producción y rendimientos variables a escala (dea.R), y escribe los datos
# que lee el panel.
#   Recursos:   camas disponibles (promedio del año), gasto en personal
#               (subtítulo 21) y gasto en bienes y servicios (subtítulo 22).
#   Producción: egresos hospitalarios y atenciones de urgencia.
# Cada año se compara solo contra los hospitales de ese mismo año, así que el
# gasto no necesita corrección por inflación.
#
# Reglas de inclusión (hospital-año):
#   - camas > 0, egresos > 0 y gasto en personal y en bienes > 0;
#   - urgencias: si el hospital no aparece ningún año en la base de urgencias de
#     DEIS se toma como 0 (no registra servicio de urgencia); si aparece algunos
#     años y falta en otro, ese año queda fuera (dato faltante, no cero).
#
# Uso (desde la carpeta analisis): Rscript 02_eficiencia.R salida ../data/datos.js

args <- commandArgs(trailingOnly = TRUE)
dir_salida <- if (length(args) >= 1) args[1] else "salida"
arch_js    <- if (length(args) >= 2) args[2] else file.path(dir_salida, "datos.js")
source("dea.R")
ANIOS <- 2016:2024

b <- read.csv(file.path(dir_salida, "base_hospital_anio.csv"), stringsAsFactors = FALSE, encoding = "UTF-8")
con_urg <- unique(b$cod_estab[!is.na(b$urgencias)])
b$urg_registra <- b$cod_estab %in% con_urg
b$urg_dea <- ifelse(!b$urg_registra, 0, b$urgencias)

b$motivo <- NA_character_
en_rango <- b$anio %in% ANIOS
b$motivo[!en_rango] <- "fuera del período con gasto (2016 a 2024)"
b$motivo[en_rango & (is.na(b$gasto_personal) | is.na(b$gasto_bienes) | b$gasto_personal <= 0 | b$gasto_bienes <= 0)] <- "sin gasto identificado en Presupuesto Abierto"
b$motivo[en_rango & is.na(b$motivo) & (is.na(b$camas) | b$camas <= 0 | is.na(b$egresos) | b$egresos <= 0)] <- "sin camas o sin egresos ese año"
b$motivo[en_rango & is.na(b$motivo) & is.na(b$urg_dea)] <- "sin dato de urgencias ese año"
b$incluido <- is.na(b$motivo)

b$eficiencia <- NA_real_; b$phi <- NA_real_; b$referentes <- NA_character_
b$puesto <- NA_integer_; b$n_anio <- NA_integer_
for (a in ANIOS) {
  i <- which(b$anio == a & b$incluido)
  X <- as.matrix(b[i, c("camas", "gasto_personal", "gasto_bienes")])
  Y <- as.matrix(b[i, c("egresos", "urg_dea")])
  r <- dea_bcc_salida(X, Y)
  b$eficiencia[i] <- pmin(1, r$eficiencia); b$phi[i] <- pmax(1, r$phi)
  b$n_anio[i] <- length(i)
  b$puesto[i] <- rank(-round(b$eficiencia[i], 6), ties.method = "min")
  # hospitales de referencia: los de mayor peso lambda (sin contar al propio hospital)
  for (k in seq_along(i)) {
    l <- r$lambda[k, ]; l[k] <- 0
    o <- order(-l)[1:3]; o <- o[l[o] > 0.05]
    b$referentes[i[k]] <- paste(b$cod_estab[i[o]], collapse = ";")
  }
  cat(a, ": ", length(i), " hospitales; eficientes ", sum(b$eficiencia[i] > 0.9999),
      "; mediana ", round(median(b$eficiencia[i]), 3), "\n", sep = "")
}
write.csv(b, file.path(dir_salida, "eficiencia_hospital_anio.csv"), row.names = FALSE, fileEncoding = "UTF-8")
# copia junto a los datos del panel, que es la que se descarga desde la página
write.csv(b, file.path(dirname(arch_js), "eficiencia_hospital_anio.csv"), row.names = FALSE, fileEncoding = "UTF-8")

# ------------------------------------------------------------ datos del panel
num <- function(x, d = 0) ifelse(is.na(x), "null", format(round(x, d), scientific = FALSE, trim = TRUE))
txt <- function(x) paste0('"', gsub('"', '\\\\"', x), '"')
hosp <- unique(b[, c("cod_estab", "estab", "cod_ss", "ss")]); hosp <- hosp[order(hosp$estab), ]
lin <- character(0)
for (h in seq_len(nrow(hosp))) {
  d <- b[b$cod_estab == hosp$cod_estab[h] & b$anio >= 2014, ]; d <- d[order(d$anio), ]
  filas <- sprintf('{"a":%d,"camas":%s,"egr":%s,"urg":%s,"gp":%s,"gb":%s,"ocup":%s,"estada":%s,"grd":%s,"ef":%s,"phi":%s,"puesto":%s,"n":%s,"ref":[%s],"motivo":%s}',
    d$anio, num(d$camas, 1), num(d$egresos), num(d$urgencias), num(d$gasto_personal / 1e6), num(d$gasto_bienes / 1e6),
    num(100 * d$dias_cama_ocupados / d$dias_cama_disponibles, 1), num(d$dias_estada / d$egresos, 2), num(d$peso_medio_grd, 3),
    num(d$eficiencia, 4), num(d$phi, 4), num(d$puesto), num(d$n_anio),
    ifelse(is.na(d$referentes) | d$referentes == "", "", gsub(";", ",", d$referentes)),
    ifelse(is.na(d$motivo), "null", txt(d$motivo)))
  lin <- c(lin, sprintf('{"id":%d,"nombre":%s,"ss":%s,"urgReg":%s,"anios":[%s]}', hosp$cod_estab[h], txt(hosp$estab[h]), txt(hosp$ss[h]),
                        ifelse(hosp$cod_estab[h] %in% con_urg, "true", "false"), paste(filas, collapse = ",")))
}
resumen <- sapply(ANIOS, function(a) { e <- b$eficiencia[b$anio == a & b$incluido]
  sprintf('{"a":%d,"n":%d,"eficientes":%d,"mediana":%s,"p25":%s,"p75":%s}', a, length(e), sum(e > 0.9999),
          num(median(e), 4), num(quantile(e, .25), 4), num(quantile(e, .75), 4)) })
con <- file(arch_js, open = "w", encoding = "UTF-8")
writeLines(c("// Generado por analisis/02_eficiencia.R a partir de DEIS, FONASA y Presupuesto Abierto. No editar a mano.",
             "window.DATOS = {", '"anios":[2016,2017,2018,2019,2020,2021,2022,2023,2024],',
             paste0('"resumen":[', paste(resumen, collapse = ","), "],"),
             '"hospitales":[', paste(lin, collapse = ",\n"), "]};"), con)
close(con)
cat("datos del panel:", arch_js, "con", nrow(hosp), "establecimientos\n")
