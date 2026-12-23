# PlataformaREM

[Español](#español) · [English](#english)

## Español

PlataformaREM es la plataforma de estadísticas de salud del Observatorio de Planificación Sanitaria e Ingeniería en Salud (OPSIS) de la Universidad de Santiago de Chile. Permite consultar los indicadores de la red de salud de Chile por año, por Servicio de Salud y por establecimiento, y descargar un informe en PDF con lo que se ve en pantalla.

### Qué muestra

| Tema | Años | Fuente |
| --- | --- | --- |
| Formularios REM (Resúmenes Estadísticos Mensuales), por serie y por formulario | 2014 a 2026 | DEIS, Ministerio de Salud |
| Camas y egresos | 2014 a octubre de 2026 | DEIS, Estadísticas Hospitalarias |
| Urgencias | 2014 a 2026 | DEIS, Atenciones de Urgencia |
| Categorización de pacientes (CUDYR) | 2014 a 2020 y 2024 a 2025 | DEIS |
| Gasto pagado | 2016 a 2025 | DIPRES, Presupuesto Abierto |

La página tiene filtros para la red de salud (Servicio de Salud y establecimiento), el indicador (serie y tema) y el período (año), y está en castellano, inglés y portugués.

### Archivos

| Archivo | Contenido |
| --- | --- |
| `index.html` | La página completa en un solo archivo, con sus estilos, su código y la tipografía Manrope (licencia SIL Open Font License). |

### Cómo se usa

Se abre `index.html` en el navegador. La página pide los datos al servicio de consultas de OPSIS (`https://opsis-consultas-salud.manuel-villalobos-c.chatgpt.site/informe`), así que necesita conexión a internet. Los datos y el código que los prepara no están en este repositorio, y la plataforma no permite descargarlos: solo se descarga el informe.

## English

PlataformaREM is the health statistics platform of the Health Planning and Health Engineering Observatory (OPSIS, Observatorio de Planificación Sanitaria e Ingeniería en Salud) at Universidad de Santiago de Chile. It lets users query indicators of the Chilean health network by year, by Health Service and by facility, and download a PDF report of what is on screen.

### What it shows

| Topic | Years | Source |
| --- | --- | --- |
| REM forms (Monthly Statistical Summaries), by series and by form | 2014 to 2026 | DEIS, Ministry of Health |
| Beds and discharges | 2014 to October 2026 | DEIS, Hospital Statistics |
| Emergency care | 2014 to 2026 | DEIS, Emergency Care |
| Patient categorisation (CUDYR) | 2014 to 2020 and 2024 to 2025 | DEIS |
| Spending paid | 2016 to 2025 | DIPRES, Open Budget (Presupuesto Abierto) |

The page has filters for the health network (Health Service and facility), the indicator (series and topic) and the period (year), and it is available in Spanish, English and Portuguese.

### Files

| File | Content |
| --- | --- |
| `index.html` | The whole page in a single file, with its styles, its code and the Manrope typeface (SIL Open Font License). |

### How to use it

Open `index.html` in a browser. The page requests its data from the OPSIS query service (`https://opsis-consultas-salud.manuel-villalobos-c.chatgpt.site/informe`), so it needs an internet connection. The data and the code that prepares them are not in this repository, and the platform does not allow downloading them: only the report can be downloaded.
