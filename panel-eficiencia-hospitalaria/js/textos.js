/* Textos del panel en castellano e inglés. Las frases con cifras son funciones. */
window.TEXTOS = {
  es: {
    lang: "es", loc: "es-CL",
    titulo: "Eficiencia de los hospitales públicos",
    tituloPagina: "Eficiencia de los hospitales públicos de Chile",
    buscarEtq: "Buscar hospital", buscarPh: "Busca un hospital por nombre o ciudad", sinResultados: "Ningún hospital coincide con esa búsqueda",
    inicioH1: "¿Cuánto producen los hospitales públicos con los recursos que tienen?",
    inicioSub: "Compara cada hospital con los que tienen camas y gasto parecidos. Elige uno en el buscador o en la tabla.",
    anio: "Año", volver: "← Todos los hospitales",
    resumenAnio: (a, r) => `En ${a} se compararon ${r.n} hospitales. ${r.eficientes} marcan la referencia: ningún otro produjo más con recursos parecidos. La mitad de los hospitales quedó bajo ${pct(r.mediana)}.`,
    colHospital: "Hospital", colSS: "Servicio de salud", colEf: "Eficiencia", colEgr: "Egresos", colUrg: "Urgencias", colCamas: "Camas",
    tablaTitulo: a => `Hospitales comparados en ${a}`,
    ss: s => `Servicio de Salud ${s}`, codigo: c => `código DEIS ${c}`,
    efEn: a => `eficiencia en ${a}`,
    vEficiente: (a, n) => `En ${a} este hospital fue uno de los ${n} que marcan la referencia: ningún hospital con camas y gasto parecidos atendió más egresos y urgencias.`,
    vNoEficiente: (a, p, q) => `En ${a} este hospital produjo el ${p} de lo que logran los hospitales más productivos con camas y gasto parecidos. Para alcanzarlos tendría que atender cerca de ${q} más egresos y urgencias con los mismos recursos.`,
    vPuesto: (p, n, m) => `Quedó en el lugar ${p} de ${n} hospitales comparados. La mitad de ellos quedó bajo ${m}.`,
    vSube: (a0, e0, a, e) => `Entre ${a0} y ${a} su eficiencia subió de ${e0} a ${e}.`,
    vBaja: (a0, e0, a, e) => `Entre ${a0} y ${a} su eficiencia bajó de ${e0} a ${e}.`,
    vIgual: (a0, a, e) => `Entre ${a0} y ${a} su eficiencia se mantuvo cerca de ${e}.`,
    vChico: c => `Es un hospital pequeño (${c} camas). En hospitales de este tamaño unos pocos casos mueven mucho el resultado, así que conviene leerlo con cuidado.`,
    vSinDato: (a, m) => `En ${a} este hospital no entra en la comparación: ${m}.`,
    motivos: {
      "fuera del período con gasto (2016 a 2024)": "el gasto solo está disponible entre 2016 y 2024",
      "sin gasto identificado en Presupuesto Abierto": "Presupuesto Abierto no registra su gasto por separado ese año",
      "sin camas o sin egresos ese año": "no registra camas o egresos ese año",
      "sin dato de urgencias ese año": "DEIS no registra sus atenciones de urgencia ese año"
    },
    cEgresos: "Egresos", cUrg: "Atenciones de urgencia", cCamas: "Camas disponibles", cGasto: "Gasto del año",
    sinUrg: "no registra", sinDato: "sin dato", millones: "millones",
    cGastoDet: (p, b) => `personal ${p} · bienes y servicios ${b}`,
    pestanas: { ef: "Eficiencia", egr: "Egresos", urg: "Urgencias", camas: "Camas", gasto: "Gasto" },
    gTitulo: {
      ef: "Eficiencia del hospital, año a año", egr: "Egresos hospitalarios por año", urg: "Atenciones de urgencia por año",
      camas: "Camas disponibles (promedio del año)", gasto: "Gasto en personal y en bienes y servicios, en millones de pesos de cada año"
    },
    gNota: {
      ef: "100% significa que ningún hospital con recursos parecidos produjo más ese año. La franja gris muestra dónde quedó la mitad central de los hospitales.",
      egr: "Personas que terminaron una hospitalización. Fuente: DEIS, Estadísticas Hospitalarias.",
      urg: "Total de atenciones en la unidad de emergencia. Fuente: DEIS, Atenciones de Urgencia.",
      camas: "Fuente: DEIS, Estadísticas Hospitalarias.",
      gasto: "Pagos devengados del hospital en los subtítulos 21 y 22. No está corregido por inflación. Fuente: Presupuesto Abierto, DIPRES."
    },
    leyHosp: "Este hospital", leyMed: "Mediana de los hospitales", leyBanda: "Mitad central de los hospitales",
    verTabla: "Ver estos datos en una tabla",
    dPares: "Con qué hospitales se compara",
    paresTxt: a => `En ${a}, la referencia de este hospital se arma sobre todo con estos hospitales, que con recursos parecidos produjeron más:`,
    paresRef: "Este hospital marca la referencia ese año, así que no tiene hospitales por delante.",
    paresNo: "Ese año no hay comparación para este hospital.",
    dOtros: "Otros datos del hospital",
    oOcup: "Ocupación de camas", oEstada: "Días de estada promedio", oGrd: "Complejidad de los egresos (peso medio GRD)",
    oGrdNota: "El peso medio GRD solo existe para los hospitales y años que publica FONASA (2020 a 2024). Sobre 1, los casos son más complejos que el promedio. No se usa en la eficiencia.",
    dMetodo: "Cómo se calcula",
    metodo: [
      "La eficiencia compara lo que cada hospital produce con los recursos que usa. Los recursos son tres: camas disponibles, gasto en personal y gasto en bienes y servicios. La producción son dos cosas: egresos hospitalarios y atenciones de urgencia.",
      "Para cada hospital se busca, entre los hospitales del mismo año, una combinación que use a lo más sus recursos y produzca lo máximo posible. Un 80% dice que esa combinación produce 25% más con los mismos recursos. El método se llama análisis envolvente de datos (DEA), orientado a la producción y con rendimientos variables a escala, que compara a cada hospital con otros de tamaño parecido.",
      "Cada año se calcula por separado, así que el gasto no necesita corrección por inflación y un mismo porcentaje en dos años no significa exactamente lo mismo: siempre es respecto de los mejores de ese año."
    ],
    limitesTit: "Qué no mide",
    limites: [
      "No considera la complejidad de los pacientes ni la calidad de la atención. Un hospital que atiende casos más graves puede aparecer con menor eficiencia.",
      "No incluye consultas de especialidad ni cirugías ambulatorias, porque no están en las fuentes usadas.",
      "El gasto es el que Presupuesto Abierto registra a nombre del hospital. Lo que el servicio de salud paga de forma centralizada no queda asignado a ningún hospital.",
      "Los hospitales sin unidad de emergencia registrada en DEIS se comparan solo por sus egresos.",
      "Los hospitales más chicos y los más grandes de cada año tienden a aparecer como referencia, porque casi no hay otros de su tamaño con quienes compararlos."
    ],
    dFuentes: "Fuentes y descarga",
    fuentesTxt: "Todos los datos se bajaron de las fuentes oficiales y se procesaron con el código que está en la carpeta analisis del repositorio.",
    fuentes: [
      ["DEIS, Estadísticas Hospitalarias 2014 a 2023 (Excel)", "https://repositoriodeis.minsal.cl/ContenidoSitioWeb2020/REM20/Consolidado%20Estad%C3%ADsticas%20Hospitalarias%202014-2023.xlsx"],
      ["DEIS, Estadísticas Hospitalarias 2024 (Excel)", "https://repositoriodeis.minsal.cl/ContenidoSitioWeb2020/REM20/Estad%C3%ADsticas%20Hospitalarias%20A%C3%B1o%202024.xlsx"],
      ["DEIS, Atenciones de Urgencia 2024 (un zip por año, cambia el año en la dirección)", "https://repositoriodeis.minsal.cl/SistemaAtencionesUrgencia/AtencionesUrgencia2024.zip"],
      ["FONASA, egresos GRD 2024 (un zip por año)", "https://adjuntos.fonasa.gob.cl/assets/datos-abiertos/Financiamiento_y_Gasto_en_Salud/GRD_PUBLICO_2024.zip"],
      ["DIPRES, Presupuesto Abierto, pagos 2024 (un archivo por año)", "https://api.presupuestoabierto.gob.cl/data/pagos-2024.gz"],
      ["Presupuesto Abierto, Ministerio de Salud", "https://presupuestoabierto.gob.cl/institutions/16"]
    ],
    descargar: "Descargar la base hospital-año (CSV)",
    dFuera: a => `Establecimientos que no entran en ${a}`,
    fueraTxt: "Aparecen en las estadísticas de DEIS, pero falta algún dato para compararlos:",
    fueraNada: "Ese año entran todos los establecimientos con datos.",
    pie: "Laboratorio Lab2IA, Departamento de Ingeniería Informática, Universidad de Santiago de Chile.",
    tablaAnio: "Año", aria: (n, a, v) => `${n}, ${a}: ${v}`
  },
  en: {
    lang: "en", loc: "en-US",
    titulo: "Efficiency of public hospitals",
    tituloPagina: "Efficiency of public hospitals in Chile",
    buscarEtq: "Search hospital", buscarPh: "Search a hospital by name or city", sinResultados: "No hospital matches that search",
    inicioH1: "How much do public hospitals produce with the resources they have?",
    inicioSub: "Each hospital is compared with those that have similar beds and spending. Choose one in the search box or in the table.",
    anio: "Year", volver: "← All hospitals",
    resumenAnio: (a, r) => `In ${a}, ${r.n} hospitals were compared. ${r.eficientes} set the reference: no other hospital produced more with similar resources. Half of the hospitals were below ${pct(r.mediana)}.`,
    colHospital: "Hospital", colSS: "Health service", colEf: "Efficiency", colEgr: "Discharges", colUrg: "Emergency visits", colCamas: "Beds",
    tablaTitulo: a => `Hospitals compared in ${a}`,
    ss: s => `${s} Health Service`, codigo: c => `DEIS code ${c}`,
    efEn: a => `efficiency in ${a}`,
    vEficiente: (a, n) => `In ${a} this hospital was one of the ${n} that set the reference: no hospital with similar beds and spending handled more discharges and emergency visits.`,
    vNoEficiente: (a, p, q) => `In ${a} this hospital produced ${p} of what the most productive hospitals with similar beds and spending achieve. To match them it would have to handle about ${q} more discharges and emergency visits with the same resources.`,
    vPuesto: (p, n, m) => `It ranked ${p} out of ${n} hospitals compared. Half of them were below ${m}.`,
    vSube: (a0, e0, a, e) => `Between ${a0} and ${a} its efficiency rose from ${e0} to ${e}.`,
    vBaja: (a0, e0, a, e) => `Between ${a0} and ${a} its efficiency fell from ${e0} to ${e}.`,
    vIgual: (a0, a, e) => `Between ${a0} and ${a} its efficiency stayed close to ${e}.`,
    vChico: c => `It is a small hospital (${c} beds). At this size a few cases move the result a lot, so read it with care.`,
    vSinDato: (a, m) => `In ${a} this hospital is not in the comparison: ${m}.`,
    motivos: {
      "fuera del período con gasto (2016 a 2024)": "spending is only available from 2016 to 2024",
      "sin gasto identificado en Presupuesto Abierto": "Presupuesto Abierto does not record its spending separately that year",
      "sin camas o sin egresos ese año": "it reports no beds or no discharges that year",
      "sin dato de urgencias ese año": "DEIS does not record its emergency visits that year"
    },
    cEgresos: "Discharges", cUrg: "Emergency visits", cCamas: "Available beds", cGasto: "Spending in the year",
    sinUrg: "not recorded", sinDato: "no data", millones: "million",
    cGastoDet: (p, b) => `staff ${p} · goods and services ${b}`,
    pestanas: { ef: "Efficiency", egr: "Discharges", urg: "Emergency", camas: "Beds", gasto: "Spending" },
    gTitulo: {
      ef: "Efficiency of the hospital, year by year", egr: "Hospital discharges per year", urg: "Emergency visits per year",
      camas: "Available beds (yearly average)", gasto: "Spending on staff and on goods and services, in millions of pesos of each year"
    },
    gNota: {
      ef: "100% means no hospital with similar resources produced more that year. The gray band shows where the middle half of the hospitals fell.",
      egr: "People who completed a hospital stay. Source: DEIS, Hospital Statistics.",
      urg: "Total visits to the emergency unit. Source: DEIS, Emergency Visits.",
      camas: "Source: DEIS, Hospital Statistics.",
      gasto: "Accrued payments of the hospital under budget subtitles 21 and 22. Not adjusted for inflation. Source: Presupuesto Abierto, DIPRES."
    },
    leyHosp: "This hospital", leyMed: "Median of the hospitals", leyBanda: "Middle half of the hospitals",
    verTabla: "See these data in a table",
    dPares: "Which hospitals it is compared with",
    paresTxt: a => `In ${a}, the reference for this hospital is built mostly from these hospitals, which produced more with similar resources:`,
    paresRef: "This hospital sets the reference that year, so no hospital is ahead of it.",
    paresNo: "There is no comparison for this hospital that year.",
    dOtros: "Other data of the hospital",
    oOcup: "Bed occupancy", oEstada: "Average length of stay (days)", oGrd: "Case complexity (mean DRG weight)",
    oGrdNota: "The mean DRG weight exists only for the hospitals and years FONASA publishes (2020 to 2024). Above 1, cases are more complex than average. It is not used in the efficiency.",
    dMetodo: "How it is calculated",
    metodo: [
      "Efficiency compares what each hospital produces with the resources it uses. There are three resources: available beds, spending on staff and spending on goods and services. Production is two things: hospital discharges and emergency visits.",
      "For each hospital we look, among the hospitals of the same year, for a combination that uses at most its resources and produces as much as possible. 80% says that combination produces 25% more with the same resources. The method is data envelopment analysis (DEA), output oriented and with variable returns to scale, which compares each hospital with others of similar size.",
      "Each year is calculated separately, so spending needs no inflation adjustment and the same percentage in two years does not mean exactly the same: it is always relative to the best of that year."
    ],
    limitesTit: "What it does not measure",
    limites: [
      "It does not account for patient complexity or quality of care. A hospital that treats more severe cases may show lower efficiency.",
      "It leaves out specialist consultations and outpatient surgery, because they are not in the sources used.",
      "Spending is what Presupuesto Abierto records under the hospital's name. What the health service pays centrally is not assigned to any hospital.",
      "Hospitals with no emergency unit recorded in DEIS are compared on discharges only.",
      "The smallest and the largest hospitals of each year tend to appear as reference, because there are almost no others of their size to compare them with."
    ],
    dFuentes: "Sources and download",
    fuentesTxt: "All data were downloaded from the official sources and processed with the code in the analisis folder of the repository.",
    fuentes: [
      ["DEIS, Hospital Statistics 2014 to 2023 (Excel)", "https://repositoriodeis.minsal.cl/ContenidoSitioWeb2020/REM20/Consolidado%20Estad%C3%ADsticas%20Hospitalarias%202014-2023.xlsx"],
      ["DEIS, Hospital Statistics 2024 (Excel)", "https://repositoriodeis.minsal.cl/ContenidoSitioWeb2020/REM20/Estad%C3%ADsticas%20Hospitalarias%20A%C3%B1o%202024.xlsx"],
      ["DEIS, Emergency Visits 2024 (one zip per year, change the year in the address)", "https://repositoriodeis.minsal.cl/SistemaAtencionesUrgencia/AtencionesUrgencia2024.zip"],
      ["FONASA, DRG discharges 2024 (one zip per year)", "https://adjuntos.fonasa.gob.cl/assets/datos-abiertos/Financiamiento_y_Gasto_en_Salud/GRD_PUBLICO_2024.zip"],
      ["DIPRES, Presupuesto Abierto, payments 2024 (one file per year)", "https://api.presupuestoabierto.gob.cl/data/pagos-2024.gz"],
      ["Presupuesto Abierto, Ministry of Health", "https://presupuestoabierto.gob.cl/institutions/16"]
    ],
    descargar: "Download the hospital-year table (CSV)",
    dFuera: a => `Facilities left out in ${a}`,
    fueraTxt: "They appear in the DEIS statistics, but some data needed to compare them are missing:",
    fueraNada: "All facilities with data are included that year.",
    pie: "Lab2IA, Department of Informatics Engineering, Universidad de Santiago de Chile.",
    tablaAnio: "Year", aria: (n, a, v) => `${n}, ${a}: ${v}`
  }
};
function pct(x) { return Math.round(x * 100) + "%"; }
