# data

[Español](#español) · [English](#english)

## Español

Datos de entrada de la app. `scripts/build_datos.py` los junta en `build/datos.js`, que se incrusta en `index.html`. Los precios están en pesos chilenos y sin IVA.

| Archivo | Qué trae | Lo genera |
|---|---|---|
| `comunas.json` | 345 comunas (todas salvo la Antártica): código CUT, nombre, región, provincia, centroide, radiación global horizontal diaria promedio de cada mes (kWh/m²) y temperatura media mensual (°C). Esta climatología ya no entra al cálculo: la app usa las series horarias de 2025 de `build/horario.js`. Las comunas sin dato climático propio llevan en `climaDe` la comuna cuyo clima usan. Los campos `fuente_limites` y `fuente_clima` dicen el origen. | `scripts/build_comunas.py` |
| `tarifas.json` | Pliegos vigentes desde el 1 de noviembre de 2026: 140 conjuntos tarifarios (`sets`) de 15 distribuidoras (`distribuidoras`), con cargo fijo, energía, potencia en punta, potencia suministrada, presente y parcialmente presente en punta, e inyección, en baja y alta tensión. Cada cargo lleva en `q` su calidad (`pliego`; `pliego*`, leído de una extracción pública del pliego que no se pudo contrastar; `inferido` o `estimado`) y cada conjunto el enlace a su pliego. La app muestra como estimados solo los `estimado`. `por_comuna` dice qué conjuntos rigen en cada comuna y `fet` trae los tramos del recargo FET. | `scripts/build_tarifas.py` |
| `perfiles.json` | 38 formas de curva de consumo: 12 meses, día hábil y fin de semana, 24 horas, normalizadas a 1 kW medio. 28 vienen de los perfiles de 15 minutos de la app Shiny anterior, sin nombres de empresas ni potencias; las 10 marcadas `sintetico` son de referencia. Cada perfil tiene la jornada de días hábiles (`semana`) y de fin de semana (`finde`): Diurno, Nocturno, Plano o Nulo. | `scripts/build_perfiles.py` |
| `parametros.json` | Costo llave en mano de los paneles por tamaño (USD/kWp) y de las baterías (USD/kWh), dólar observado, factor de emisión del Sistema Eléctrico Nacional, horas de punta del sistema nacional y de los sistemas medianos, tramos FET, límite de 300 kW del net billing y feriados de 2027. Cada valor trae su fuente en el campo `fuente_*` que lo acompaña. | A mano |

## English

Input data of the app. `scripts/build_datos.py` joins them into `build/datos.js`, which is embedded in `index.html`. Prices are in Chilean pesos and before VAT.

| File | What it holds | Produced by |
|---|---|---|
| `comunas.json` | 345 municipalities (all except the Antarctic territory): CUT code, name, region, province, centroid, average daily global horizontal irradiation of each month (kWh/m²) and monthly mean temperature (°C). This climatology no longer enters the calculation: the app uses the hourly 2025 series in `build/horario.js`. Municipalities without their own climate data name in `climaDe` the municipality whose climate they use. The fields `fuente_limites` and `fuente_clima` give the origin. | `scripts/build_comunas.py` |
| `tarifas.json` | Schedules in force since 1 November 2026: 140 tariff sets (`sets`) of 15 distribution companies (`distribuidoras`), with fixed charge, energy, peak power, supplied power, present and partly present in peak hours, and export price, at low and high voltage. Each charge carries its quality in `q` (`pliego`; `pliego*`, read from a public extraction of the schedule that could not be cross-checked; `inferido` or `estimado`) and each set the link to its schedule. The app shows as estimated only the `estimado` ones. `por_comuna` says which sets apply in each municipality and `fet` holds the FET surcharge bands. | `scripts/build_tarifas.py` |
| `perfiles.json` | 38 load curve shapes: 12 months, weekday and weekend, 24 hours, normalised to a mean of 1 kW. 28 come from the 15-minute profiles of the previous Shiny app, without company names or power levels; the 10 marked `sintetico` are reference shapes. Each profile has a weekday schedule (`semana`) and a weekend schedule (`finde`): Diurno (daytime), Nocturno (night), Plano (flat) or Nulo (none). | `scripts/build_perfiles.py` |
| `parametros.json` | Turnkey cost of panels by size (USD/kWp) and of batteries (USD/kWh), observed exchange rate, emission factor of the National Electric System, peak hours of the national and medium-sized systems, FET bands, 300 kW net billing limit and 2027 public holidays. Each value has its source in the matching `fuente_*` field. | By hand |
