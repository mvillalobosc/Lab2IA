# Edades de referencia de Chile

El módulo de paisajes conserva los rangos originales. Si una etiqueta reconocida carece de edad, muestra el intervalo geológico de referencia con el signo ≈ y la fuente **Estimada · Chile**. El intervalo permite ubicar el fósil en el tiempo. Sus extremos describen el contexto del hallazgo y no deben interpretarse como límites observados de existencia de la especie. La figura y las edades internas de las ramas dependen de estos supuestos. Las matrices, los árboles de entrada y sus puntajes se conservan.

En **Edades**, filtra por fuente para revisar los valores. Puedes reemplazarlos con un CSV, una edición manual o una consulta. Al consultar faltantes también se buscan los taxones estimados. Las coincidencias parciales requieren selección. Si faltan resultados, se conserva la referencia local. **Limpiar edades** retira todos los rangos del conjunto activo. **Restaurar estimaciones** vuelve a cargar únicamente los intervalos de referencia que faltan.

El CSV conserva la etiqueta `PF-CL estimate` en SOURCE junto al contexto y la referencia. El informe JSON identifica la fuente con `cl_est`. Las estimaciones locales no participan en el promedio usado para imputar otros taxones. Con un único intervalo se dibuja la barra temporal y, por separado, el cladograma completo sin datar sus ramas.

## Archivos de edades

La [tabla de cobertura](COBERTURA_260.tsv) muestra los intervalos que se cargan al abrir cada ficha. Cinco matrices incluyen archivos CSV con 370 intervalos en total. Las filas corresponden a taxones dentro de cada estudio y pueden repetirse entre estudios. Al aplicar las referencias se incorporan otros 82 intervalos. En total, 452 de las 1.863 filas de las 34 matrices tienen edad al abrirlas. Todas las filas seleccionadas desde una ficha tienen un intervalo y una fuente.

| Matriz | Filas con edad | Procedencia |
|---|---:|---|
| [Arackar](data/arackar/ages.csv) | 77 de 88 | PBDB, 28 de diciembre de 2026. 71 especies y 6 géneros |
| [Burkesuchus](examples/Burkesuchus_mallingrandensis/ages.csv) | 87 de 111 | PBDB, 28 de diciembre de 2026. 15 especies y 72 géneros |
| [Stegouros, Riguetti et al.](examples/Stegouros_elengassen/ages.csv) | 71 de 75 | PBDB, 26 de diciembre de 2026 |
| [Stegouros, Frauenfelder et al.](examples/Stegouros_Frauenfelder/ages.csv) | 58 de 66 | PBDB, 26 de diciembre de 2026 |
| [Gonkoken](examples/Gonkoken_nanoi/ages.csv) | 77 de 77 | [Suplemento S8](https://doi.org/10.5281/zenodo.7804684) |

Las [consultas de Arackar y Burkesuchus](PBDB_260.tsv) registran las equivalencias, el rango taxonómico, los identificadores y las 35 filas sin coincidencia única verificada. Los extremos de PBDB abarcan las ocurrencias del taxón y pueden exceder la edad del hallazgo chileno. Cuando la consulta corresponde al género, puede incluir varias especies. Consulta el [método de extracción](METODOS.md).

## Criterios y referencias

Los intervalos están en millones de años, del extremo más antiguo al más reciente. Se usa la [escala de la aplicación](js/geoscale.js) y, para las subdivisiones del Mioceno y el Plioceno, la [tabla cronoestratigráfica internacional](https://stratigraphy.org/chart). La [tabla de equivalencias](js/chile-ages.js) acepta espacios y separadores de las matrices. No se asigna un valor genérico a especies desconocidas.

| Taxón o ejemplar | Contexto | Ma | Referencia |
|---|---|---:|---|
| Domeykodactylus ceciliae | Quebrada La Carreta, Cretácico temprano. Intervalo amplio | 143,1–100,5 | [Martill et al.](https://doi.org/10.1017/S0016756800003502) |
| Megatherium medinae y Catonyx | Pampa del Tamarugal, Pleistoceno tardío. Referencia regional | 0,129–0,0117 | [McDonald (2023)](https://doi.org/10.3390/land12061192) |
| Nematherium | Laguna del Laja, niveles basales de Estero Correntoso, formación Cura-Mallín | 19,8–18 | [Registro de SGO PV 5560](https://andeangeology.cl/index.php/revista1/article/view/V50n3-3656/html) |
| Otaria flavescens | Punta Santa Ana 1, fechas centrales de los niveles del sitio sin calibrar. El fémur carece de datación directa | 0,00654–0,00562 | [San Román (2010)](https://doi.org/10.4067/S0718-22442010000100011) |
| Arackar, SNGM1 | Hornitos | 83,6–66 | [Datos incluidos](data/arackar/ages.csv) y [Rubilar-Rogers et al.](https://doi.org/10.1016/j.cretres.2021.104802) |
| Stegouros | Dorotea, intervalo de [PaleoDB incluido](examples/Stegouros_elengassen/ages.csv) | 83,6–66 | [Soto-Acuña et al.](https://doi.org/10.1038/s41586-021-04147-1) |
| Gonkoken | Dorotea | 72,9–66 | [Edades incluidas](examples/Gonkoken_nanoi/ages.csv) |
| Chilesaurus y Burkesuchus | Toqui, Titoniano | 149,2–143,1 | [Novas et al. 2015](https://doi.org/10.1038/nature14307) y [2021](https://doi.org/10.1038/s41598-021-93994-z) |
| Atacamatitan | Tolar, Cretácico superior | 100,5–66 | [Rubilar-Rogers y Gutstein](https://doi.org/10.54830/bmnhn.v61.2012.162) |
| Orretherium | Dorotea | 74–72 | [Universidad de Chile](https://ciencias.uchile.cl/noticias/174258/investigadores-descubren-nuevo-mamifero-de-la-era-de-los-dinosaurios-) |
| Aristonectes quiriquinensis, SGO PV 260 y Wunyelfia | Maastrichtiano | 72,1–66 | [Aristonectes](https://doi.org/10.1080/02724634.2013.780953), [SGO PV 260](https://doi.org/10.1080/00288306.2015.1037775) y [Wunyelfia](https://doi.org/10.1016/j.cretres.2020.104651) |
| Gondwananectes, MUHNCAL 20173 | Ojo Parche, Bajociano | 170,9–168,2 | [Otero et al.](https://doi.org/10.1002/spp2.70068) |
| Myobradypterygius, CPAP 2011-0019 | Tyndall, Valanginiano a Hauteriviano | 137,05–125,77 | [Pardo-Pérez et al.](https://doi.org/10.1093/zoolinnean/zlae106). En la matriz de Campos se respeta la fila argentina por separado. |
| Notiomastodon | Pleistoceno tardío | 0,129–0,0117 | [Registros sudamericanos](https://doi.org/10.1007/s10113-026-02532-y) |
| Mylodon darwinii | Cueva Lago Sofía 1, Última Esperanza | 0,014647–0,010717 | [Villavicencio et al., tabla 2](https://doi.org/10.1111/ecog.01606) |
| Smilodon populator | Cueva del Medio, Última Esperanza. Identificación tentativa como *Smilodon cf. S. populator* | 0,013072–0,012745 | [Villavicencio et al., tabla 2](https://doi.org/10.1111/ecog.01606) |
| Chilestylops, Archaeotypotherium tinguiriricaense, Johnbell y Santiagorothia | Tinguiririca, Rupeliano | 33,9–27,82 | [Faunas sudamericanas](https://palaeo-electronica.org/content/2020/2909-south-america-mammal-eda) |
| Ignigena, Eohyrax y Notostylops | Tapado, formación Abanico. Intervalo aproximado de la fauna | 45–38 | [Croft et al. (2008), fig. 1](https://dcpaleo.org/wp-content/uploads/2015/04/CroftetalChile2008.pdf) |
| SGOPV 3604 | Río Azufre, probable Barranquense. Bloque suelto de posición estratigráfica incierta | 41,7–39 | [Hitz et al. (2006) y Dunn et al. (2013)](FUENTES_250.md) |
| Altitypotherium chucalensis, A. paucidens y Eotypotherium chico | Chucal | 19–17,5 | [Catálogo de Darin Croft](https://dcpaleo.org/new-species/) |
| Caraguatypotherium, Caragua New Taxon | Huaylas | 15–9 | [Flynn et al.](https://doi.org/10.1016/j.jsames.2004.06.007) |
| Thalassocnus natans | Bahía Inglesa, Mioceno tardío | 11,63–5,333 | [Valenzuela-Toro et al.](https://doi.org/10.7717/peerj.19897) |
| Glossotherium robustum | SGO.PV.2, Lonquimay. CAMS 175740, 12.975–12.700 años cal AP (2σ) | 0,012975–0,012700 | [Püschel et al.](https://doi.org/10.54830/bmnhn.v66.n2.2017.60) |
| Metriorhynchus casamiquelai | Quebrada Sajasa, Caloviano. La referencia local coincide con la de PBDB | 165,3–161,5 | [Gasparini et al., p. 336](https://www.andeangeology.cl/index.php/revista1/article/download/V35n2-a08/90#page=2) |
| Atacamichthys greeni, Domeykos profetaensis, Protoclupea y Varasichthys ariasi | Quebrada del Profeta, Oxfordiano. La matriz identifica *Protoclupea* solo a nivel de género | 161,5–154,8 | [Arratia, MNHN, pp. 81–82](https://www.mnhn.gob.cl/sites/www.mnhn.gob.cl/files/images/articles-74010_archivo_01.pdf#page=81) |
| Thalassocnus carolomartini | Lomas del Sauce, Formación Coquimbo, probable Plioceno. La identificación de la especie es tentativa | 5,333–2,58 | [De los Arcos et al.](https://doi.org/10.5710/AMGH.29.12.2016.3004) y [Valenzuela-Toro et al.](https://doi.org/10.7717/peerj.19897) |
| Hadrokirus martini | Formación Bahía Inglesa. Intervalo aproximado de las focas del conjunto | 8–5 | [Registro chileno](https://doi.org/10.1080/08912963.2023.2301671) y [edad del conjunto según CIAHN Atacama](https://www.ciahn.cl/wp-content/uploads/2025/06/Los-Pinnipedos_Poster.pdf) |
| Eudyptes calauina | Formación Horcón, Plioceno tardío | 3,6–2,58 | [Chávez Hoffmeister et al.](https://doi.org/10.1371/journal.pone.0090043) |
| Pygoscelis grandis | Miembro Lechero, Formación Bahía Inglesa. Probable Plioceno temprano para el holotipo | 5,333–3,6 | [Walsh y Suárez](https://doi.org/10.1080/08912960600640796) |
| Spheniscus urbinai | Formación Bahía Inglesa, Mioceno medio a tardío | 15,98–5,333 | [Chávez, p. 117](https://achp.cl/manejador/resources/i-simposiopaleochile-libro-de-actas-24-abril.pdf#page=118) |
| Spheniscus megaramphus | Formación Bahía Inglesa, Mioceno tardío | 11,63–5,333 | [Chávez, p. 117](https://achp.cl/manejador/resources/i-simposiopaleochile-libro-de-actas-24-abril.pdf#page=118) |
| Pygoscelis calderensis | Formación Bahía Inglesa. Se usa el Mioceno tardío de la revisión de Chávez. La descripción original indica el intervalo más amplio de la formación | 11,63–5,333 | [Acosta Hospitaleche et al.](https://www.andeangeology.cl/index.php/revista1/article/view/V33n2-a06/html) y [Chávez, p. 117](https://achp.cl/manejador/resources/i-simposiopaleochile-libro-de-actas-24-abril.pdf#page=118) |
| Spheniscus chilensis | Península de Mejillones, Plioceno tardío según la revisión de 2006 | 3,6–2,58 | [Acosta Hospitaleche et al.](https://www.andeangeology.cl/index.php/revista1/article/view/V33n2-a06/html) |
| Goeppertella taverai | Punta del Viento, formación Las Breas, Coquimbo. Triásico superior | 237–201,4 | [Herbst, holotipo SGO.Pb 1350](https://doi.org/10.4067/S0716-02082000000100005) |
| Dictyophyllum fuenzalidai | Quebrada El Carbón, formación La Ternera, Atacama. Triásico superior | 237–201,4 | [Herbst, holotipo SGO.Pb 1340](https://doi.org/10.4067/S0716-02082000000100005) |
| Lyreidus | Registro de *L. lebuensis* en el Eoceno de Lebu, Biobío | 56–33,9 | [Luque et al., sección Chile](https://doi.org/10.1590/2358-2936e2017025) |
| Raninoides | Registro de *R. araucana* en el Eoceno de Lebu, Biobío | 56–33,9 | [Luque et al., sección Chile](https://doi.org/10.1590/2358-2936e2017025) |
| Homocopris torulosus | Estrato PB-7 de Pilauco, Osorno, Los Lagos. Entre 15.754 y 14.697 años calibrados antes del presente | 0,015754–0,014697 | [Tello et al. (2017)](https://doi.org/10.1016/j.quaint.2017.05.046) y [revisión de 2025, tabla A1](https://fr.pensoft.net/article_preview.php?id=168711) |
| Belonostomus | Algarrobo, Valparaíso, formación Quiriquina. Se adopta el Maastrichtiano para el registro local atribuido a *B. longirostris* | 72,1–66 | [Brito y Suárez, discusión estratigráfica](https://www.andeangeology.cl/index.php/revista1/article/view/424/html) |

Para *Lyreidus*, *Raninoides* y *Belonostomus*, la matriz contiene una fila del género. La banda temporal representa únicamente el hallazgo chileno. Otras especies de esos géneros, entre ellas `Raninoides_willapensis`, quedan fuera de la asignación. Ambos géneros de cangrejos tienen representantes actuales. El escarabajo *Homocopris torulosus* también vive hoy. La edad corresponde al depósito fosilífero de Pilauco, y los estados anatómicos provienen de ejemplares modernos. Consulta las notas de [los cangrejos de Lebu](examples/Lyreidus/FUENTE.md) y de [Pilauco](examples/Homocopris_torulosus/FUENTE.md).

En los [helechos](examples/Goeppertella_taverai/FUENTE.md) se aceptan la grafía original `Dictyophyllum_fuenzalidai` y la variante `Dictyophyllum_fuensalidai` de MorphoBank. El intervalo corresponde al Triásico superior que indicó Herbst en la descripción de ambos holotipos.

Para los seis pingüinos, [Sallaberry et al., MNHN, pp. 274–276](https://www.mnhn.gob.cl/sites/www.mnhn.gob.cl/files/images/articles-74010_archivo_01.pdf#page=274) reúnen los registros chilenos y las localidades. Los intervalos de Bahía Inglesa se aplican al material chileno, incluso cuando la especie también se conoce de Perú.

La ficha de Kaikaifilu corresponde a la isla Seymour, Antártica, y queda fuera de esta asignación chilena. Las edades ya incluidas en Arackar, Burkesuchus, Stegouros y Gonkoken tienen prioridad sobre estos intervalos orientativos.

La fila `M._casamequelai` de *Burkesuchus* corresponde a *Metriorhynchus casamiquelai*. El [CSV de PBDB](examples/Burkesuchus_mallingrandensis/ages.csv) y la referencia local de quebrada Sajasa coinciden en 165,3–161,5 Ma. En los pingüinos, la grafía `Eudyptes_kalaoina` del suplemento y `Eudyptes_calauina` de la matriz adaptada remiten al mismo registro de Horcón.

## Nuevas referencias de la versión 2.5.0

Las [19 fichas añadidas y la fila juvenil SGO.PV.260](FUENTES_250.md) incluyen la localidad, el registro bibliográfico, la fila exacta y el intervalo usado por el programa. Para *Pelagornis chilensis* se asigna el Mioceno tardío de El Morro (11,63–5,333 Ma) en ambas matrices. En los seis registros arqueozoológicos se usan fechas del contexto en años AP sin calibrar, divididas por un millón para representarlas en Ma. Las especies siguen vivas.

## Referencias externas

La aplicación distingue tres intervalos externos mediante `PF-REF estimate` en el CSV y `ref_est` en el informe. Se aplican solo a la fila indicada en la matriz correspondiente.

| Fila | Alcance | Ma | Referencia |
|---|---|---:|---|
| `Kaikaifilu_hervei` | Isla Seymour, Antártica. Se usa todo el Maastrichtiano para contextualizar el hallazgo de la Formación López de Bertodano | 72,1–66 | [Otero et al.](https://doi.org/10.1016/j.cretres.2016.11.002) |
| `Myobradypterygius_hauthali` | Cerro Belgrano, Argentina, Barremiano. El ejemplar chileno CPAP 2011-0019 ocupa otra fila | 125,77–121,4 | [Campos et al.](https://doi.org/10.1093/zoolinnean/zlae106) |
| `Piscophoca_pacifica` | Rango de la especie en PBDB, consultado el 28 de diciembre de 2026. La identificación de los restos chilenos a nivel de especie sigue en discusión | 11,63–5,333 | [PBDB 72218](https://paleobiodb.org/classic/checkTaxonInfo?taxon_no=72218) |

La fila `Smilodon_fatalis` queda sin edad. Se retiró la estimación heredada del género. Los intervalos precargados ya no utilizan Wikipedia.
