# Herramientas

| Archivo | Qué hace | Cómo se usa |
|---|---|---|
| `completar_datos_panel.R` | Baja las fuentes oficiales que le faltan al panel (DEIS, Estadísticas Hospitalarias REM 20 de 2014 a 2025; DEIS, Atenciones de urgencia de 2014 a 2025; FONASA, bases GRD públicas de 2019 a 2025) y las resume por hospital y año en archivos chicos dentro de `salida_panel.tar.gz`. Detecta la codificación de cada base GRD (UTF-8, UTF-16 o Latin-1), suma egresos, pesos GRD, fallecidos y días de estada por hospital y tipo de actividad, y guarda cada hoja de las estadísticas hospitalarias tal cual. Si una descarga se corta, al volver a correrlo retoma lo bajado. | `Rscript completar_datos_panel.R` (paquetes `data.table` y `readxl`) |

---

# Tools

| File | What it does | How to use it |
|---|---|---|
| `completar_datos_panel.R` | Downloads the official sources the dashboard is missing (DEIS hospital statistics REM 20, 2014 to 2025; DEIS emergency visits, 2014 to 2025; FONASA public DRG databases, 2019 to 2025) and summarizes them by hospital and year in small files inside `salida_panel.tar.gz`. It detects each DRG file's encoding (UTF-8, UTF-16 or Latin-1), adds up discharges, DRG weights, deaths and days of stay by hospital and type of activity, and saves each sheet of the hospital statistics as it is. If a download is cut, running it again resumes what was already downloaded. | `Rscript completar_datos_panel.R` (packages `data.table` and `readxl`) |
