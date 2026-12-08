# 01_armar_base.R
# Arma la base hospital-año del panel a partir de las tablas reducidas que deja
# el cuaderno 02_reducir_datos_panel.ipynb (carpeta "05 Tablas reducidas"):
#   rem20_establecimiento.csv      DEIS, Estadísticas Hospitalarias (REM-20)
#   urgencias_establecimiento.csv  DEIS, Atenciones de Urgencia
#   gasto_minsal.csv               DIPRES, Presupuesto Abierto (pagos devengados)
#   grd_hospital.csv               FONASA, egresos GRD
# y del cruce cruce_gasto_deis.csv (capítulo y área de Presupuesto Abierto ->
# código DEIS del hospital), revisado a mano hospital por hospital.
#
# Uso (desde la carpeta analisis): Rscript 01_armar_base.R tablas_reducidas salida .
# Salida: base_hospital_anio.csv y hospitales_sin_gasto.csv

args <- commandArgs(trailingOnly = TRUE)
dir_tablas <- if (length(args) >= 1) args[1] else "tablas_reducidas"
dir_salida <- if (length(args) >= 2) args[2] else "salida"
dir_cruce  <- if (length(args) >= 3) args[3] else "."
dir.create(dir_salida, showWarnings = FALSE, recursive = TRUE)
leer <- function(f, ...) read.csv(file.path(dir_tablas, f), stringsAsFactors = FALSE, encoding = "UTF-8", check.names = FALSE, ...)

# ---------------------------------------------------------------- REM-20
rem <- leer("rem20_establecimiento.csv")
glosas <- c("Promedio Cama Disponibles" = "camas", "Numero de Egresos" = "egresos",
            "Dias Cama Disponibles" = "dias_cama_disponibles", "Dias Cama Ocupados" = "dias_cama_ocupados",
            "Dias de Estada" = "dias_estada", "Egresos Fallecidos" = "fallecidos")
rem <- rem[rem$glosa %in% names(glosas), ]
rem$var <- glosas[rem$glosa]
# acum_total es la fila "Datos Establecimiento" de DEIS (total del hospital en el año)
base <- reshape(rem[, c("anio", "cod_estab", "var", "acum_total")], idvar = c("anio", "cod_estab"),
                timevar = "var", direction = "wide")
names(base) <- sub("^acum_total\\.", "", names(base))
# nombre y servicio de salud: los del año más reciente de cada hospital
ult <- rem[order(rem$cod_estab, -rem$anio), c("cod_estab", "estab", "cod_ss", "ss")]
ult <- ult[!duplicated(ult$cod_estab), ]
ult$estab <- trimws(gsub("\\s*\\(D\\)\\s*$", "", ult$estab))
base <- merge(base, ult, by = "cod_estab")

# ---------------------------------------------------------------- Urgencias
urg <- leer("urgencias_establecimiento.csv", colClasses = "character")
urg$total <- as.numeric(urg$total)
urg$id_estab <- trimws(urg$id_estab)
# El id de urgencias "13-100" es el código DEIS 113100: se antepone un 1 y se quita el guion
urg$cod_estab <- suppressWarnings(as.integer(ifelse(grepl("^[0-9]{2}-[0-9]{3}$", urg$id_estab),
                                                    paste0("1", sub("-", "", urg$id_estab)), urg$id_estab)))
urg$id_causa <- suppressWarnings(as.integer(urg$id_causa))   # hay filas sin código de causa en los años antiguos
u1 <- urg[urg$id_causa == 1 & !is.na(urg$cod_estab), ]          # Sección 1: total de atenciones de urgencia
u1 <- aggregate(total ~ anio + cod_estab, u1, sum); names(u1)[3] <- "urgencias"
u1$anio <- as.integer(u1$anio)
base <- merge(base, u1, by = c("anio", "cod_estab"), all.x = TRUE)

# ---------------------------------------------------------------- Gasto
gas <- leer("gasto_minsal.csv", colClasses = "character")
gas$devengo <- as.numeric(gas$devengo)
gas$cap <- as.integer(gas$capitulo); gas$area_n <- as.integer(gas$area); gas$anio <- as.integer(gas$periodo)
gas$subt <- as.integer(gas$subtitulo)
cru <- read.csv(file.path(dir_cruce, "cruce_gasto_deis.csv"))
gas <- merge(gas, cru, by = c("cap", "area_n"))
gp <- aggregate(devengo ~ anio + cod_estab, gas[gas$subt == 21, ], sum); names(gp)[3] <- "gasto_personal"
gb <- aggregate(devengo ~ anio + cod_estab, gas[gas$subt == 22, ], sum); names(gb)[3] <- "gasto_bienes"
base <- merge(base, gp, by = c("anio", "cod_estab"), all.x = TRUE)
base <- merge(base, gb, by = c("anio", "cod_estab"), all.x = TRUE)

# ---------------------------------------------------------------- GRD
grd <- leer("grd_hospital.csv")
grd$hosp <- grepl("^HOSPITALIZ", toupper(grd$tipo_actividad))
g1 <- aggregate(cbind(egresos, con_peso, suma_peso) ~ anio + cod_hospital, grd[grd$hosp, ], sum)
g1$peso_medio_grd <- ifelse(g1$con_peso > 0, g1$suma_peso / g1$con_peso, NA)
names(g1)[names(g1) == "cod_hospital"] <- "cod_estab"; names(g1)[names(g1) == "egresos"] <- "egresos_grd"
base <- merge(base, g1[, c("anio", "cod_estab", "egresos_grd", "peso_medio_grd")], by = c("anio", "cod_estab"), all.x = TRUE)

base <- base[order(base$cod_estab, base$anio), ]
write.csv(base, file.path(dir_salida, "base_hospital_anio.csv"), row.names = FALSE, fileEncoding = "UTF-8")

# Hospitales DEIS de 2016 a 2024 que quedan sin gasto en algún año (no entran a la eficiencia)
sg <- base[base$anio >= 2016 & base$anio <= 2024 & (is.na(base$gasto_personal) | is.na(base$gasto_bienes)), ]
sg <- aggregate(anio ~ cod_estab + estab + ss, sg, function(a) paste(range(a), collapse = "-"))
write.csv(sg, file.path(dir_salida, "hospitales_sin_gasto.csv"), row.names = FALSE, fileEncoding = "UTF-8")
cat("base:", nrow(base), "filas;", length(unique(base$cod_estab)), "establecimientos;",
    nrow(sg), "sin gasto en algún año de 2016 a 2024\n")
