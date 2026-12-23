# Lab2IA

[Español](#español) · [English](#english)

## Español

Lab2IA reúne aplicaciones web, pipelines de análisis y el código de artículos desarrollados en el Departamento de Ingeniería Informática (DIINF) de la Universidad de Santiago de Chile, muchos de ellos a partir de trabajos de titulación que guía Manuel Villalobos Cid. Cada carpeta de primer nivel es un proyecto independiente: trae su propio README, sus requisitos y su licencia, y se puede usar sin las demás.

### Proyectos

**Bioinformática y filogenia**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [YeastForest](YeastForest/) | Muestra los bosques filogenéticos de *S. cerevisiae* y *S. eubayanus*: un árbol por gen, el árbol de referencia, los grupos de árboles y la metadata de las cepas. | App web |
| [YeastForest_code](YeastForest_code/) | Calcula esos bosques desde un VCF, compara todos los árboles entre sí, los agrupa y produce las figuras del manuscrito. | Código R de un artículo |
| [PhyloGEOYeast](PhyloGEOYeast/) | Explora la filogeografía de *S. eubayanus* y *S. cerevisiae* (muestreo, diversidad, estructura, mezcla, árboles y validación del origen) y guarda el pipeline R que la calcula. | App web y pipeline R |
| [MOPhyloKmer](MOPhyloKmer/) | Compara NSGA-II, un recocido simulado multiobjetivo y una búsqueda aleatoria para inferir árboles filogenéticos desde distancias de k-meros. | Experimentos en R |
| [PhyloOptReview_code](PhyloOptReview_code/) | Reúne el código, los datos codificados y los resultados de una revisión sistemática de 2.557 estudios sobre la inferencia filogenética como problema de optimización, con sus matrices de métodos y el árbol de la literatura. | Datos y código R de un artículo |
| [PaleoForest](PaleoForest/) | Busca árboles más parsimoniosos en matrices morfológicas TNT y explora el conjunto de topologías con clustering, medoides y escala de tiempo geológico. | App web |
| [Phyli](Phyli/) | Dibuja y edita árboles y redes filogenéticas en el navegador a partir de Newick, Newick extendido, NEXUS, PhyloXML o JSON, y los exporta a SVG, PNG, Newick, NEXUS o JSON. | App web |

**Salud y registros clínicos**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [StrokeAccessCL](StrokeAccessCL/) | Muestra en un mapa los 93 establecimientos de Chile que atienden el ataque cerebrovascular, sus coberturas de traslado a 30, 45 y 60 minutos y cuántas personas viven en ellas según el Censo 2024. | App web |
| [StrokeAccessRM](StrokeAccessRM/) | Muestra, por zona censal de la Región Metropolitana, indicadores de riesgo de ACV, el tiempo al hospital y la red de establecimientos. | App web |
| [StrokeGRDCL](StrokeGRDCL/) | Caracteriza el ACV en Chile con los egresos GRD de Fonasa de 2019 a 2024, seleccionando variables con un consenso de tres modelos de aprendizaje automático. | Pipeline R |
| [Zodiaco_grd_Code](Zodiaco_grd_Code/) | Repite un análisis ingenuo del signo zodiacal frente a los registros GRD de Fonasa y prueba si las variables que retiene predicen el signo en datos que no usó. | Pipeline R |
| [OncoGRDCL_code](OncoGRDCL_code/) | Caracteriza los egresos oncológicos GRD de Fonasa (2019-2024) mediante selección de características: con datos de ingreso, modelos supervisados y valores SHAP ordena los atributos asociados a la mortalidad, la severidad y el consumo de recursos, con validación en 2024. | Pipeline R |
| [TE_worldwide_code](TE_worldwide_code/) | Estima con DEA la eficiencia técnica de los sistemas de salud de 120 países entre 2015 y 2020 y compara cómo cambia según el conjunto de referencia. | Pipeline R |
| [PlataformaREM](PlataformaREM/) | Consulta, para el observatorio OPSIS, los REM, las camas y egresos, las urgencias, la categorización de pacientes y el gasto pagado de la red de salud de Chile por año, Servicio de Salud y establecimiento, con datos del DEIS y de Presupuesto Abierto, y descarga un informe en PDF. | App web |
| [panel-eficiencia-hospitalaria](panel-eficiencia-hospitalaria/) | Muestra cuánto produce cada hospital público de Chile con sus camas y su gasto, año por año de 2016 a 2024, con DEA sobre datos de DEIS, FONASA y Presupuesto Abierto, y lo explica en palabras simples hospital por hospital. Trae el código R y los cuadernos que rehacen los datos. | App web y código R |
| [RheumaCL](RheumaCL/) | Muestra los resultados de la 1.ª Encuesta de la Red de Pacientes Reumáticos de Chile por enfermedad y por región: perfil de los pacientes, enfermedades combinadas, tratamientos y brechas de acceso. | App web |
| [RheumaCL_code](RheumaCL_code/) | Caracteriza 12 enfermedades reumáticas con esa encuesta: selecciona variables con chi-cuadrado, compara tres modelos de aprendizaje automático con validación cruzada repetida y explica el mejor con valores SHAP. | Código R de un artículo |

**Texto y lenguaje natural**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [BookAnalyses](BookAnalyses/) | Mide cómo cambian la legibilidad, el léxico, la sintaxis y las emociones de las lecturas sugeridas del currículum chileno entre 1° básico y 4° medio. | Pipeline R |
| [Papelucho](Papelucho/) | Compara con minería de texto los 12 libros de *Papelucho* de Marcela Paz con un corpus de 63 novelas en español. | Pipeline R |
| [PichintunNLP](PichintunNLP/) | Analiza el lenguaje de los 34 capítulos de la serie infantil *Pichintún* y los factores asociados a su recepción en YouTube. | Pipeline R |

**Redes neuronales**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [SNN_ANN_code](SNN_ANN_code/) | Reúne los datos, los protocolos y los scripts de una revisión sistemática sobre la evidencia de eficiencia energética de las redes de espigas frente a las redes artificiales. | Datos y código R de un artículo |

**Neurociencia computacional**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [ConscienciaDiscreta_code](ConscienciaDiscreta_code/) | Compara con NSGA-III cuatro esquemas de acceso a un sustrato neural continuo (lectura continua, continua modulada, periódica y por eventos) en una tarea simulada de fusión de dos pulsos, y contrasta los modelos con dos experimentos públicos de fusión de dos destellos. | Datos y código R de un artículo |

**Energía**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [SolarOptimizerCL](SolarOptimizerCL/) | Recomienda a una empresa chilena cuántos paneles solares y baterías instalar: simula un año hora a hora con las tarifas vigentes y el net billing de la Ley 21.118, y busca el tamaño de mayor valor actual neto. Tiene un modo avanzado con mapa para buscar la dirección y dibujar el techo. | App web |

**Medio ambiente**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [LosBronces](LosBronces/) | Muestra el derrame de Los Bronces en el río Mapocho desde la mina hasta el mar: cuándo hubo descargas, qué se midió en el agua y cuánto manganeso estima el modelo en cada tramo del río, en los canales de riego y en la costa. | App web y código Python |

**Docencia y gestión académica**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [BACPPlanner](BACPPlanner/) | Genera mallas curriculares balanceadas con NSGA-II, simula el avance de una cohorte y planifica los semestres que le faltan a un estudiante. | App web |
| [ResearchAnalyser](ResearchAnalyser/) | Explora la producción científica y los trabajos de título del DIINF con catálogos, perfiles, redes de coautoría, analítica, informes y un asistente local. | App web |
| [ActasConsejoDIINF](ActasConsejoDIINF/) | Registra las sesiones del Consejo del DIINF (asistencia, tabla, acuerdos, votaciones y firma) y muestra en un panel lo que falta hacer y las estadísticas de asistencia y participación. | App web con API en PHP |
| [PaleoColorCL](PaleoColorCL/) | Anima con realidad aumentada los animales prehistóricos de Chile que niñas y niños colorean en una plantilla impresa. | App web |

**Edición científica**

| Proyecto | Qué hace | Tipo |
| --- | --- | --- |
| [PDF2JATS](PDF2JATS/) | Extrae metadatos, autoría, cuerpo y referencias de artículos en PDF, los deja revisar junto al original y los exporta a XML JATS, SciELO PS o Clarivate. | Herramienta web en Python |

### Cómo abrir o correr cada proyecto

Las apps web se abren desde su `index.html`. Casi todas funcionan con doble clic, sin servidor; PaleoColorCL necesita un servidor local porque usa módulos ES y la cámara, y PDF2JATS es una app Flask que se levanta con Python. PlataformaREM abre con doble clic, pero necesita internet porque pide los datos al servicio de consultas de OPSIS. Los pipelines en R se corren desde la carpeta del proyecto con el script que indica la tabla. Cada README detalla los requisitos, los paquetes y los datos que hacen falta.

| Proyecto | Punto de entrada |
| --- | --- |
| BACPPlanner, LosBronces, PaleoForest, panel-eficiencia-hospitalaria, Phyli, PhyloGEOYeast, PlataformaREM, ResearchAnalyser, RheumaCL, SolarOptimizerCL, StrokeAccessCL, StrokeAccessRM, YeastForest | `index.html` |
| ActasConsejoDIINF | `index.html` abre la demostración; para guardar datos se publica en Apache con PHP 8.1 o superior |
| PaleoColorCL | `python -m http.server 8000` dentro de la carpeta y luego `http://localhost:8000` |
| PDF2JATS | `pip install -r requirements.txt` y `python3 app.py`, luego `http://127.0.0.1:5000` |
| BookAnalyses, Papelucho, PichintunNLP, RheumaCL_code, StrokeGRDCL, TE_worldwide_code | `Rscript run_all.R` |
| MOPhyloKmer | `Rscript main.R` (un conjunto) o `Rscript run_experiments.R` (experimento completo) |
| SNN_ANN_code | `Rscript scripts/00_run_all.R` |
| PhyloOptReview_code | `Rscript R/00_run_all.R` |
| ConscienciaDiscreta_code | `Rscript correr_todo.R` y luego `Rscript correr_post_hoc.R` dentro de `post_hoc/` |
| Zodiaco_grd_Code | `Rscript 01_preparar_datos.R` a `Rscript 04_resultados.R`, en orden |
| OncoGRDCL_code | `Rscript grd_oncologia.R datos_grd Resultados_R` |
| YeastForest_code | Los scripts de `Bosque_cerevisiae/` y `Bosque_eubayanus/`, y después `preparar_app.R` y `figuras_MER.R` |
| PhyloGEOYeast (pipeline) | `Rscript 99_correr_todo.R` dentro de `EvolutiveEubayanus_CODE/` o `EvolutiveSCerevisiae_CODE/` |

Varios pipelines necesitan datos que no vienen en el repositorio, como los archivos GRD de Fonasa, la encuesta de pacientes reumáticos, los VCF de las levaduras, las exportaciones de Scopus y Web of Science o los textos de los libros. El README de cada proyecto dice qué datos trae, cuáles hay que conseguir y dónde dejarlos.

### Organización del repositorio

- Cada carpeta tiene un `README.md` que describe sus archivos. Las excepciones son las carpetas que el código borra y vuelve a escribir (por ejemplo `YeastForest/data/cerevisiae/` y `YeastForest/data/eubayanus/`) y las que solo guardan fuentes, íconos o capturas, que describe el README de la carpeta que las contiene.
- La documentación está en castellano y en inglés. La mayoría de los README trae los dos idiomas en el mismo archivo; Papelucho, PichintunNLP y SNN_ANN_code usan un archivo por idioma, y PaleoColorCL, PaleoForest y StrokeAccessCL agregan portugués.
- El [`.gitignore`](.gitignore) de esta carpeta ignora, proyecto por proyecto, lo que el código genera al correr y los datos que no se distribuyen. SNN_ANN_code trae además su propio `.gitignore`.
- [`claves.zip`](claves.zip) guarda, cifradas con contraseña, la clave de OpenRouteService de StrokeAccessCL y el enlace de la carpeta de Drive de BookAnalyses. La contraseña no está en el repositorio, y el `.gitignore` ignora el `claves.txt` descomprimido para que no se suba por error.
- Los nombres de las carpetas de cada proyecto se mantienen como están, porque los usan rutas del código, despliegues y publicaciones.

### Versiones publicadas

Los archivos de estos proyectos indican una versión publicada en el servidor del DIINF:

| Proyecto | Dirección |
| --- | --- |
| BACPPlanner | <https://mvillalobosc.diinf.usach.cl/BACPPlanner/> |
| PDF2JATS | <https://mvillalobosc.diinf.usach.cl/PDF2JATS/> |
| PaleoForest | <https://mvillalobosc.diinf.usach.cl/PaleoForest/> |
| Phyli | <https://mvillalobosc.diinf.usach.cl/Phyli/> |
| SolarOptimizerCL | <https://mvillalobosc.diinf.usach.cl/SolarAPP/> |
| StrokeAccessCL | <https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/> |
| StrokeAccessRM | <https://mvillalobosc.diinf.usach.cl/StrokeAccessRM/> |
| YeastForest | <https://mvillalobosc.diinf.usach.cl/YeastForest/> |

### Licencias

No hay una licencia común: cada proyecto trae la suya. LosBronces no declara una licencia para su código, y su README indica los términos de los datos que usa.

| Licencia | Proyectos |
| --- | --- |
| MIT | BACPPlanner, BookAnalyses, ConscienciaDiscreta_code, MOPhyloKmer, OncoGRDCL_code, PDF2JATS, PaleoColorCL, PaleoForest, panel-eficiencia-hospitalaria, Papelucho, PhyloGEOYeast, PichintunNLP, RheumaCL, RheumaCL_code, SolarOptimizerCL, StrokeAccessRM, StrokeGRDCL, TE_worldwide_code, YeastForest, YeastForest_code, Zodiaco_grd_Code |
| MIT para el código y CC BY 4.0 para los datos y protocolos | PhyloOptReview_code, SNN_ANN_code |
| CC BY-SA 4.0 | Phyli |
| Licencia académica propia: permite revisión académica, docencia y reproducibilidad con atribución, y pide permiso para reutilizar o redistribuir | StrokeAccessCL |
| Todos los derechos reservados | ActasConsejoDIINF, ResearchAnalyser |

Salvo en PhyloOptReview_code y SNN_ANN_code, que también licencian sus datos y protocolos, las licencias cubren el código. Los datos, los logos institucionales y las librerías de terceros que trae cada proyecto conservan sus propios términos, que explican su README y su archivo de licencia.

### Cómo citar

Cada README trae la referencia de su trabajo asociado (artículo, manuscrito, memoria o trabajo de titulación) tal como aparece en sus archivos. BACPPlanner, PDF2JATS, PaleoColorCL, Phyli, PichintunNLP, ResearchAnalyser, StrokeAccessCL, StrokeAccessRM y StrokeGRDCL traen además un `CITATION.cff` en su carpeta. GitHub solo muestra el botón "Cite this repository" cuando el archivo está en la raíz, así que en este repositorio hay que usar el de cada proyecto.

Estos son los trabajos publicados con DOI:

- PaleoForest: Concha-Toro, C., Riquelme-Zamora, C., Aranciaga-Rolando, M., & Villalobos-Cid, M. (2026). *Exploring topological landscapes in morphological phylogenetics using clustering and medoid selection: case studies from Chilean fossil taxa*. Organisms Diversity & Evolution. <https://doi.org/10.1007/s13127-026-00702-8>
- ResearchAnalyser: Villalobos-Cid, M., Cabezas-Carvajal, P., Ilabaca, C., & Chourio-Acevedo, L. (2025). *A Web-Based Tool to Explore Research Production Focused on Student Engagement*. 2025 44th International Conference of the Chilean Computer Science Society (SCCC), pp. 1-8. <https://doi.org/10.1109/SCCC67219.2025.11420777>
- SolarOptimizerCL (versión anterior de la herramienta): Troncoso, N., Rojo-González, L., Villalobos, M., Vásquez, Ó. C., & Chávez, H. (2019). *Economic decision-making tool for distributed solar photovoltaic panels and storage: The case of Chile*. Energy Procedia, 159, 388-393. <https://doi.org/10.1016/j.egypro.2018.12.071>
- StrokeAccessRM: Garrido-Delgado, D., Lillo-Vidal, J., Escudero-Bell, M., Hurtado-Meneses, V., & Villalobos-Cid, M. (2025). *Spatiotemporal characterisation of stroke care accessibility and hospital coverage in the Santiago Metropolitan Region*. 2025 21st International Symposium on Biomedical Image Processing and Analysis (SIPAIM), pp. 1-5. <https://doi.org/10.1109/SIPAIM67325.2025.11283388>

### Contacto

Manuel Villalobos Cid, Departamento de Ingeniería Informática, Universidad de Santiago de Chile: manuel.villalobos@usach.cl.

## English

Lab2IA gathers web applications, analysis pipelines and the code of papers developed at the Department of Informatics Engineering (DIINF) of the Universidad de Santiago de Chile, many of them from student theses and final projects supervised by Manuel Villalobos Cid. Each top-level folder is an independent project: it has its own README, requirements and licence, and it can be used without the others.

### Projects

**Bioinformatics and phylogenetics**

| Project | What it does | Type |
| --- | --- | --- |
| [YeastForest](YeastForest/) | Displays the phylogenetic forests of *S. cerevisiae* and *S. eubayanus*: one tree per gene, the reference tree, the groups of trees and the strain metadata. | Web app |
| [YeastForest_code](YeastForest_code/) | Computes those forests from a VCF, compares every tree with every other, groups them and produces the figures of the manuscript. | R code of a paper |
| [PhyloGEOYeast](PhyloGEOYeast/) | Explores the phylogeography of *S. eubayanus* and *S. cerevisiae* (sampling, diversity, structure, admixture, trees and validation of the origin) and keeps the R pipeline that computes it. | Web app and R pipeline |
| [MOPhyloKmer](MOPhyloKmer/) | Compares NSGA-II, a multi-objective simulated annealing and a random search for inferring phylogenetic trees from k-mer distances. | R experiments |
| [PhyloOptReview_code](PhyloOptReview_code/) | Gathers the code, coded data and results of a systematic review of 2,557 studies on phylogenetic inference as an optimisation problem, with its methods matrices and literature tree. | Data and R code of a paper |
| [PaleoForest](PaleoForest/) | Searches for most parsimonious trees in TNT morphological matrices and explores the set of topologies with clustering, medoids and a geological time scale. | Web app |
| [Phyli](Phyli/) | Draws and edits phylogenetic trees and networks in the browser from Newick, extended Newick, NEXUS, PhyloXML or JSON, and exports them to SVG, PNG, Newick, NEXUS or JSON. | Web app |

**Health and clinical records**

| Project | What it does | Type |
| --- | --- | --- |
| [StrokeAccessCL](StrokeAccessCL/) | Maps the 93 facilities in Chile that treat stroke, their 30, 45 and 60 minute travel coverage and how many people live within it according to the 2024 Census. | Web app |
| [StrokeAccessRM](StrokeAccessRM/) | Shows, for each census zone of the Santiago Metropolitan Region, stroke risk indicators, the travel time to hospital and the network of facilities. | Web app |
| [StrokeGRDCL](StrokeGRDCL/) | Characterises stroke in Chile with the FONASA DRG discharge records from 2019 to 2024, selecting variables through a consensus of three machine learning models. | R pipeline |
| [Zodiaco_grd_Code](Zodiaco_grd_Code/) | Repeats a naive analysis of zodiac sign against the FONASA DRG records and tests whether the variables it keeps predict the sign on data it did not use. | R pipeline |
| [OncoGRDCL_code](OncoGRDCL_code/) | Characterises the FONASA DRG cancer discharges (2019-2024) through feature selection: with admission data, supervised models and SHAP values it ranks the attributes associated with mortality, severity and resource use, with validation on 2024. | R pipeline |
| [TE_worldwide_code](TE_worldwide_code/) | Estimates with DEA the technical efficiency of the health systems of 120 countries from 2015 to 2020 and compares how it changes with the reference set. | R pipeline |
| [PlataformaREM](PlataformaREM/) | Queries, for the OPSIS observatory, the REM forms, beds and discharges, emergency care, patient categorisation and spending paid of the Chilean health network by year, Health Service and facility, with data from DEIS and Presupuesto Abierto, and downloads a PDF report. | Web app |
| [panel-eficiencia-hospitalaria](panel-eficiencia-hospitalaria/) | Shows how much each Chilean public hospital produces with its beds and spending, year by year from 2016 to 2024, with DEA on data from DEIS, FONASA and Presupuesto Abierto, and explains it in plain words hospital by hospital. It ships the R code and the notebooks that rebuild the data. | Web app and R code |
| [RheumaCL](RheumaCL/) | Shows the results of the 1st Survey of the Chilean Network of Rheumatic Patients by disease and by region: patient profile, combined diseases, treatments and access gaps. | Web app |
| [RheumaCL_code](RheumaCL_code/) | Characterises 12 rheumatic diseases with that survey: it selects variables with a chi-square test, compares three machine learning models with repeated cross-validation and explains the best one with SHAP values. | R code of a paper |

**Text and natural language**

| Project | What it does | Type |
| --- | --- | --- |
| [BookAnalyses](BookAnalyses/) | Measures how readability, vocabulary, syntax and emotions change across the suggested readings of the Chilean school curriculum, from grade 1 to the last year of secondary school. | R pipeline |
| [Papelucho](Papelucho/) | Compares, with text mining, the 12 *Papelucho* books by Marcela Paz against a corpus of 63 Spanish-language novels. | R pipeline |
| [PichintunNLP](PichintunNLP/) | Analyses the language of the 34 episodes of the children's series *Pichintún* and the factors associated with its reception on YouTube. | R pipeline |

**Neural networks**

| Project | What it does | Type |
| --- | --- | --- |
| [SNN_ANN_code](SNN_ANN_code/) | Gathers the data, protocols and scripts of a systematic review of the energy-efficiency evidence for spiking versus artificial neural networks. | Data and R code of a paper |

**Computational neuroscience**

| Project | What it does | Type |
| --- | --- | --- |
| [ConscienciaDiscreta_code](ConscienciaDiscreta_code/) | Compares with NSGA-III four schemes of access to a continuous neural substrate (continuous, modulated continuous, periodic and event reading) in a simulated two-pulse fusion task, and contrasts the models with two public two-flash fusion experiments. | Data and R code of a paper |

**Energy**

| Project | What it does | Type |
| --- | --- | --- |
| [SolarOptimizerCL](SolarOptimizerCL/) | Recommends how many solar panels and batteries a Chilean business should install: it simulates a year hour by hour with current tariffs and the net billing of Law 21,118, and searches for the size with the highest net present value. It has an advanced mode with a map to search for the address and draw the roof. | Web app |

**Environment**

| Project | What it does | Type |
| --- | --- | --- |
| [LosBronces](LosBronces/) | Shows the Los Bronces spill in the Mapocho River from the mine to the sea: when there were discharges, what was measured in the water and how much manganese the model estimates in each stretch of the river, in the irrigation canals and on the coast. | Web app and Python code |

**Teaching and academic management**

| Project | What it does | Type |
| --- | --- | --- |
| [BACPPlanner](BACPPlanner/) | Builds balanced curricula with NSGA-II, simulates the progress of a cohort and plans the semesters a student still has to take. | Web app |
| [ResearchAnalyser](ResearchAnalyser/) | Explores the research output and the final projects of DIINF with catalogues, profiles, co-authorship networks, analytics, reports and a local assistant. | Web app |
| [ActasConsejoDIINF](ActasConsejoDIINF/) | Records the sessions of the DIINF Council (attendance, agenda, agreements, votes and signature) and shows on a dashboard what is pending and the attendance and participation statistics. | Web app with a PHP API |
| [PaleoColorCL](PaleoColorCL/) | Uses augmented reality to animate the prehistoric animals of Chile that children colour on a printed template. | Web app |

**Scholarly publishing**

| Project | What it does | Type |
| --- | --- | --- |
| [PDF2JATS](PDF2JATS/) | Extracts metadata, authorship, body and references from PDF articles, lets an editor review them next to the original and exports JATS, SciELO PS or Clarivate XML. | Python web tool |

### How to open or run each project

The web apps open from their `index.html`. Almost all of them work with a double click, without a server; PaleoColorCL needs a local server because it uses ES modules and the camera, and PDF2JATS is a Flask app started with Python. PlataformaREM opens with a double click, but it needs an internet connection because it requests its data from the OPSIS query service. The R pipelines run from the project folder with the script given in the table. Each README lists the requirements, packages and data needed.

| Project | Entry point |
| --- | --- |
| BACPPlanner, LosBronces, PaleoForest, panel-eficiencia-hospitalaria, Phyli, PhyloGEOYeast, PlataformaREM, ResearchAnalyser, RheumaCL, SolarOptimizerCL, StrokeAccessCL, StrokeAccessRM, YeastForest | `index.html` |
| ActasConsejoDIINF | `index.html` opens the demonstration; to store data it is published on Apache with PHP 8.1 or later |
| PaleoColorCL | `python -m http.server 8000` inside the folder, then `http://localhost:8000` |
| PDF2JATS | `pip install -r requirements.txt` and `python3 app.py`, then `http://127.0.0.1:5000` |
| BookAnalyses, Papelucho, PichintunNLP, RheumaCL_code, StrokeGRDCL, TE_worldwide_code | `Rscript run_all.R` |
| MOPhyloKmer | `Rscript main.R` (one dataset) or `Rscript run_experiments.R` (full experiment) |
| SNN_ANN_code | `Rscript scripts/00_run_all.R` |
| PhyloOptReview_code | `Rscript R/00_run_all.R` |
| ConscienciaDiscreta_code | `Rscript correr_todo.R`, then `Rscript correr_post_hoc.R` inside `post_hoc/` |
| Zodiaco_grd_Code | `Rscript 01_preparar_datos.R` to `Rscript 04_resultados.R`, in order |
| OncoGRDCL_code | `Rscript grd_oncologia.R datos_grd Resultados_R` |
| YeastForest_code | The scripts in `Bosque_cerevisiae/` and `Bosque_eubayanus/`, then `preparar_app.R` and `figuras_MER.R` |
| PhyloGEOYeast (pipeline) | `Rscript 99_correr_todo.R` inside `EvolutiveEubayanus_CODE/` or `EvolutiveSCerevisiae_CODE/` |

Several pipelines need data that are not in the repository, such as the FONASA DRG files, the survey of rheumatic patients, the yeast VCF files, the Scopus and Web of Science exports or the book texts. Each project README says which data it includes, which ones have to be obtained and where to put them.

### Repository layout

- Each folder has a `README.md` that describes its files. The exceptions are the folders that the code deletes and writes again (for example `YeastForest/data/cerevisiae/` and `YeastForest/data/eubayanus/`) and the ones that only hold fonts, icons or screenshots, which the README of the enclosing folder describes.
- The documentation is in Spanish and English. Most READMEs carry both languages in the same file; Papelucho, PichintunNLP and SNN_ANN_code use one file per language, and PaleoColorCL, PaleoForest and StrokeAccessCL add Portuguese.
- The [`.gitignore`](.gitignore) in this folder ignores, project by project, what the code generates when it runs and the data that are not distributed. SNN_ANN_code also has its own `.gitignore`.
- [`claves.zip`](claves.zip) holds, password-protected, the OpenRouteService key of StrokeAccessCL and the link to the BookAnalyses Drive folder. The password is not in the repository, and the `.gitignore` ignores the unpacked `claves.txt` so it is not committed by mistake.
- The folder names of each project stay as they are, because code paths, deployments and publications use them.

### Published versions

The files of these projects point to a version published on the DIINF server:

| Project | Address |
| --- | --- |
| BACPPlanner | <https://mvillalobosc.diinf.usach.cl/BACPPlanner/> |
| PDF2JATS | <https://mvillalobosc.diinf.usach.cl/PDF2JATS/> |
| PaleoForest | <https://mvillalobosc.diinf.usach.cl/PaleoForest/> |
| Phyli | <https://mvillalobosc.diinf.usach.cl/Phyli/> |
| SolarOptimizerCL | <https://mvillalobosc.diinf.usach.cl/SolarAPP/> |
| StrokeAccessCL | <https://mvillalobosc.diinf.usach.cl/StrokeAccessCL/> |
| StrokeAccessRM | <https://mvillalobosc.diinf.usach.cl/StrokeAccessRM/> |
| YeastForest | <https://mvillalobosc.diinf.usach.cl/YeastForest/> |

### Licences

There is no common licence: each project carries its own. LosBronces does not state a licence for its code, and its README gives the terms of the data it uses.

| Licence | Projects |
| --- | --- |
| MIT | BACPPlanner, BookAnalyses, ConscienciaDiscreta_code, MOPhyloKmer, OncoGRDCL_code, PDF2JATS, PaleoColorCL, PaleoForest, panel-eficiencia-hospitalaria, Papelucho, PhyloGEOYeast, PichintunNLP, RheumaCL, RheumaCL_code, SolarOptimizerCL, StrokeAccessRM, StrokeGRDCL, TE_worldwide_code, YeastForest, YeastForest_code, Zodiaco_grd_Code |
| MIT for the code and CC BY 4.0 for the data and protocols | PhyloOptReview_code, SNN_ANN_code |
| CC BY-SA 4.0 | Phyli |
| Own academic licence: it allows academic review, teaching and reproducibility with attribution, and asks for permission to reuse or redistribute | StrokeAccessCL |
| All rights reserved | ActasConsejoDIINF, ResearchAnalyser |

Except in PhyloOptReview_code and SNN_ANN_code, which also license their data and protocols, the licences cover the code. The data, institutional logos and third-party libraries shipped with each project keep their own terms, which its README and its licence file explain.

### How to cite

Each README gives the reference of its associated work (paper, manuscript, thesis or final project) as it appears in its files. BACPPlanner, PDF2JATS, PaleoColorCL, Phyli, PichintunNLP, ResearchAnalyser, StrokeAccessCL, StrokeAccessRM and StrokeGRDCL also carry a `CITATION.cff` in their folder. GitHub only shows the "Cite this repository" button when that file sits at the root, so in this repository you need the one in each project.

These are the published works with a DOI:

- PaleoForest: Concha-Toro, C., Riquelme-Zamora, C., Aranciaga-Rolando, M., & Villalobos-Cid, M. (2026). *Exploring topological landscapes in morphological phylogenetics using clustering and medoid selection: case studies from Chilean fossil taxa*. Organisms Diversity & Evolution. <https://doi.org/10.1007/s13127-026-00702-8>
- ResearchAnalyser: Villalobos-Cid, M., Cabezas-Carvajal, P., Ilabaca, C., & Chourio-Acevedo, L. (2025). *A Web-Based Tool to Explore Research Production Focused on Student Engagement*. 2025 44th International Conference of the Chilean Computer Science Society (SCCC), pp. 1-8. <https://doi.org/10.1109/SCCC67219.2025.11420777>
- SolarOptimizerCL (previous version of the tool): Troncoso, N., Rojo-González, L., Villalobos, M., Vásquez, Ó. C., & Chávez, H. (2019). *Economic decision-making tool for distributed solar photovoltaic panels and storage: The case of Chile*. Energy Procedia, 159, 388-393. <https://doi.org/10.1016/j.egypro.2018.12.071>
- StrokeAccessRM: Garrido-Delgado, D., Lillo-Vidal, J., Escudero-Bell, M., Hurtado-Meneses, V., & Villalobos-Cid, M. (2025). *Spatiotemporal characterisation of stroke care accessibility and hospital coverage in the Santiago Metropolitan Region*. 2025 21st International Symposium on Biomedical Image Processing and Analysis (SIPAIM), pp. 1-5. <https://doi.org/10.1109/SIPAIM67325.2025.11283388>

### Contact

Manuel Villalobos Cid, Department of Informatics Engineering, Universidad de Santiago de Chile: manuel.villalobos@usach.cl.
