# Edades de referencia de Chile

El módulo de paisajes conserva los rangos originales. Si una etiqueta reconocida carece de edad, muestra el intervalo geológico de referencia con el signo ≈ y la fuente **Estimada · Chile**. El intervalo permite ubicar el fósil en el tiempo. Sus extremos describen el contexto del hallazgo y no deben interpretarse como límites observados de existencia de la especie. La figura y las edades internas de las ramas dependen de estos supuestos. Las matrices, los árboles de entrada y sus puntajes se conservan.

En **Edades**, filtra por fuente para revisar los valores. Puedes reemplazarlos con un CSV, una edición manual o una consulta. Al consultar faltantes también se buscan los taxones estimados. Las coincidencias parciales requieren selección. Si faltan resultados, se conserva la referencia local. **Limpiar edades** retira todos los rangos del conjunto activo. **Restaurar estimaciones** vuelve a cargar únicamente los intervalos de referencia que faltan.

El CSV conserva la etiqueta `PF-CL estimate` en SOURCE junto al contexto y la referencia. El informe JSON identifica la fuente con `cl_est`. Las estimaciones locales no participan en el promedio usado para imputar otros taxones. Con un único intervalo se dibuja la barra temporal y, por separado, el cladograma completo sin datar sus ramas.

## Criterios y referencias

Los intervalos están en millones de años, del extremo más antiguo al más reciente. Se usa la [escala de la aplicación](js/geoscale.js) y, para las subdivisiones del Mioceno y el Plioceno, la [tabla cronoestratigráfica internacional](https://stratigraphy.org/chart). La [tabla de equivalencias](js/chile-ages.js) acepta espacios y separadores de las matrices. No se asigna un valor genérico a especies desconocidas.

| Taxón o ejemplar | Contexto | Ma | Referencia |
|---|---|---:|---|
| Arackar, SNGM1 | Hornitos | 83,3–66 | [Datos incluidos](data/arackar/ages.csv) y [Rubilar-Rogers et al.](https://doi.org/10.1016/j.cretres.2021.104802) |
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
| Ignigena | Tapado, Eoceno | 56–38 | [Hitz et al.](https://doi.org/10.1206/0003-0082%282006%293520%5B1%3ANBITNM%5D2.0.CO%3B2) |
| SGOPV 3604 | Río Azufre, Eoceno medio | 47,8–37,71 | Hitz et al. (2006), American Museum Novitates 3520 |
| Altitypotherium chucalensis, A. paucidens y Eotypotherium chico | Chucal | 19–17,5 | [Catálogo de Darin Croft](https://dcpaleo.org/new-species/) |
| Caraguatypotherium, Caragua New Taxon | Huaylas | 15–9 | [Flynn et al.](https://doi.org/10.1016/j.jsames.2004.06.007) |
| Thalassocnus natans | Bahía Inglesa, Mioceno tardío | 11,63–5,333 | [Valenzuela-Toro et al.](https://doi.org/10.7717/peerj.19897) |
| Glossotherium robustum | SGO.PV.2, cerca de Lonquimay. Se conserva el Pleistoceno completo por la incertidumbre de la fecha | 2,58–0,0117 | [Püschel et al.](https://www.boletinmnhn.cl/index.php/ojs/article/download/60/61) |
| Metriorhynchus casamiquelai | Quebrada Sajasa, Caloviano. Se aplica solo si falta el intervalo original | 165,3–161,5 | [Gasparini et al., p. 336](https://www.andeangeology.cl/index.php/revista1/article/download/V35n2-a08/90#page=2) |
| Atacamichthys greeni, Domeykos profetaensis, Protoclupea y Varasichthys ariasi | Quebrada del Profeta, Oxfordiano. La matriz identifica *Protoclupea* solo a nivel de género | 161,5–154,8 | [Arratia, MNHN, pp. 81–82](https://www.mnhn.gob.cl/sites/www.mnhn.gob.cl/files/images/articles-74010_archivo_01.pdf#page=81) |
| Thalassocnus carolomartini | Lomas del Sauce, Formación Coquimbo, probable Plioceno. La identificación de la especie es tentativa | 5,333–2,58 | [De los Arcos et al.](https://doi.org/10.5710/AMGH.29.12.2016.3004) y [Valenzuela-Toro et al.](https://doi.org/10.7717/peerj.19897) |
| Hadrokirus martini | Formación Bahía Inglesa. Intervalo aproximado de las focas del conjunto | 8–5 | [Registro chileno](https://doi.org/10.1080/08912963.2023.2301671) y [edad del conjunto según CIAHN Atacama](https://www.ciahn.cl/wp-content/uploads/2025/06/Los-Pinnipedos_Poster.pdf) |
| Eudyptes calauina | Formación Horcón, Plioceno tardío | 3,6–2,58 | [Chávez Hoffmeister et al.](https://doi.org/10.1371/journal.pone.0090043) |
| Pygoscelis grandis | Miembro Lechero, Formación Bahía Inglesa. Probable Plioceno temprano para el holotipo | 5,333–3,6 | [Walsh y Suárez](https://doi.org/10.1080/08912960600640796) |
| Spheniscus urbinai | Formación Bahía Inglesa, Mioceno medio a tardío | 15,98–5,333 | [Chávez, p. 117](https://achp.cl/manejador/resources/i-simposiopaleochile-libro-de-actas-24-abril.pdf#page=118) |
| Spheniscus megaramphus | Formación Bahía Inglesa, Mioceno tardío | 11,63–5,333 | [Chávez, p. 117](https://achp.cl/manejador/resources/i-simposiopaleochile-libro-de-actas-24-abril.pdf#page=118) |
| Pygoscelis calderensis | Formación Bahía Inglesa. Se usa el Mioceno tardío de la revisión de Chávez. La descripción original indica el intervalo más amplio de la formación | 11,63–5,333 | [Acosta Hospitaleche et al.](https://www.andeangeology.cl/index.php/revista1/article/view/V33n2-a06/html) y [Chávez, p. 117](https://achp.cl/manejador/resources/i-simposiopaleochile-libro-de-actas-24-abril.pdf#page=118) |
| Spheniscus chilensis | Península de Mejillones, Plioceno tardío según la revisión de 2006 | 3,6–2,58 | [Acosta Hospitaleche et al.](https://www.andeangeology.cl/index.php/revista1/article/view/V33n2-a06/html) |

Para los seis pingüinos, [Sallaberry et al., MNHN, pp. 274–276](https://www.mnhn.gob.cl/sites/www.mnhn.gob.cl/files/images/articles-74010_archivo_01.pdf#page=274) reúnen los registros chilenos y las localidades. Los intervalos de Bahía Inglesa se aplican al material chileno, incluso cuando la especie también se conoce de Perú.

La ficha de Kaikaifilu corresponde a la isla Seymour, Antártica, y queda fuera de esta asignación chilena. Las edades ya incluidas en Arackar, Burkesuchus, Stegouros y Gonkoken tienen prioridad sobre estos intervalos orientativos.

La fila `M._casamequelai` de la matriz de Burkesuchus corresponde a *Metriorhynchus casamiquelai*. Al abrirla se conserva el intervalo de 174,1–161,2 Ma del [CSV original](examples/Burkesuchus_mallingrandensis/ages.csv). Al restaurar las estimaciones tras limpiar las edades se usa el Caloviano de quebrada Sajasa. En los pingüinos, la grafía `Eudyptes_kalaoina` del suplemento y `Eudyptes_calauina` de la matriz adaptada remiten al mismo registro de Horcón.

## Otros registros

Para *Kaikaifilu hervei* de la Antártica, *Smilodon fatalis* y la fila argentina de *Myobradypterygius hauthali* se mantienen los intervalos de referencia de la versión recibida, derivados de Wikipedia. Se distinguen con `PF-REF estimate` en CSV y `ref_est` en el informe. El intervalo de *S. fatalis* se refiere al género. El ejemplar chileno de *Myobradypterygius* se identifica mediante el código CPAP 2011-0019 cuando la matriz lo distingue.
