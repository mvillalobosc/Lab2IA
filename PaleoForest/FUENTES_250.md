# Procedencia de las incorporaciones de PaleoForest 2.5.0

Se incorporaron 19 fichas con al menos una fila puntuada y una hoja del mismo nombre en cada árbol. Se añadió también la opción de examinar al ejemplar juvenil de *Aristonectes quiriquinensis* en su ficha existente. La [guía de matrices](examples/README.md) detalla los estudios de origen. El [registro de edades](EDADES_CHILE.md) explica cómo reemplazar intervalos estimados.

La localidad identifica el registro chileno. Algunas matrices codifican un género, un conjunto de especies o ejemplares procedentes de otro país. Por eso se indica el nombre exacto que se puede consultar en cada archivo. En **Datos** se cuentan los caracteres con estado frente al total de columnas, incluidos los que el estudio pueda excluir del análisis. Los árboles de una misma matriz se cuentan una sola vez en los totales del catálogo.

## Pelagornis chilensis

[Mayr y Rubilar-Rogers (2010)](https://doi.org/10.1080/02724634.2010.501465) describieron el ejemplar MNHN SGO.PV.1061 de El Morro, al sur de Bahía Inglesa. La referencia temporal para Atacama abarca el Mioceno tardío (11,63 a 5,333 Ma). Corresponde al contexto geológico del hallazgo. Una sola punta fechada permite situar a la especie, pero es insuficiente para calibrar todas las divergencias.

| Estudio y procedencia | Fila | Datos | Árboles estimados | Pasos |
|---|---|---:|---:|---:|
| [Field y colaboradores, X26512](examples/Pelagornis_chilensis/FUENTE.md) | 38 · `Pelagornis_chilensis` | 161/297 | 1 | 1.492 |
| [Musser y Clarke, P4001](examples/Pelagornis_Musser/FUENTE.md) | 18 · `Pelagornis_chilensis` | 269/719 | 3 | 2.850 |

En el segundo estudio, la opción **Ver árbol depositado** abre `MorphWWilaru`. La corrección de las politomías en 2.6.0 da 2.853 pasos para este árbol. La ficha lo mantiene aparte de los tres árboles estimados por máxima parsimonia. La matriz conserva 268 estados puntuados para el ave entre 715 caracteres activos. El estado 3 del carácter 424 carece de definición verificable en el apéndice.

## Mamíferos

| Ficha | Fila y matriz | Datos | Árboles | Registro chileno | Intervalo |
|---|---|---:|---:|---|---|
| *Pseudoglyptodon* | `Pseudoglyptodon_sp.` · [Boscaini et al. (2019)](examples/Mylodon_darwinii/matrix.tnt) | 53/383 | 100 | Termas del Flaco, valle del Tinguiririca · [McKenna, Wyss & Flynn (2006)](https://treatment.plazi.org/GgServer/xhtml/ED2D878531148B319CE2FD08FC2AFA93) | 33,6–31,3 Ma |
| *Antepithecus cf. brachystephanus* | `SGOPV_3604` · [Hitz et al. (2006)](examples/Johnbell_hatcheri/matrix.tnt) | 5/43 | 100 | Río Azufre, formación Abanico · [Hitz et al. (2006), figs. 11–12](https://archive.org/details/american-museum-novitates-3520-001-032) | 41,7–39 Ma |
| *Pseudhyrax* | `Pseudhyrax` · [Croft et al. (2003)](examples/Archaeotypotherium_tinguiriricaense/matrix.tnt) | 16/22 | 4 | Valle del Tinguiririca · [Croft et al. (2003), pp. 25–30](https://doi.org/10.5962/bhl.title.5264) | 33,6–31,3 Ma |
| *Protarchaeohyrax* | `Protarchaeohyrax` · [Croft et al. (2003)](examples/Archaeotypotherium_tinguiriricaense/matrix.tnt) | 15/22 | 4 | Valle del Tinguiririca · [Reguero et al. (2003)](https://www.biodiversitylibrary.org/bibliography/5341) | 33,6–31,3 Ma |
| *Protypotherium* | `Protypotherium` · [Hitz et al. (2006)](examples/Johnbell_hatcheri/matrix.tnt) | 43/43 | 100 | Laguna del Laja, formación Cura-Mallín · [Solórzano et al. (2021)](https://doi.org/10.1016/j.jsames.2021.103544) | 17,7–16,4 Ma |
| *Interatherium* | `Interatherium` · [Hitz et al. (2006)](examples/Johnbell_hatcheri/matrix.tnt) | 43/43 | 100 | Pampa Castillo, Aysén · [Matamala et al. (2022), p. 11](https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11) | 19–15,97 Ma |
| *Hapalops* | `Hapalops_sp.` · [Boscaini et al. (2019)](examples/Mylodon_darwinii/matrix.tnt) | 362/383 | 100 | Pampa Castillo, Aysén · [Charrier et al. (2015), cuadro 3](https://publicaciones.mnhn.gob.cl/668/w3-article-71119.html) | 19–15,97 Ma |
| *Hegetotherium* | `Hegetotherium` · [Croft et al. (2003)](examples/Archaeotypotherium_tinguiriricaense/matrix.tnt) | 22/22 | 4 | Pampa Castillo, Aysén · [Charrier et al. (2015), cuadro 3](https://publicaciones.mnhn.gob.cl/668/w3-article-71119.html) | 19–15,97 Ma |
| *Piscophoca pacifica* | `Piscophoca_pacifica` · [Dewaele et al. (2017)](examples/Hadrokirus_martini/matrix.tnt) | 78/85 | 100 | Bahía Inglesa, Caldera · [Walsh & Naish (2002)](https://doi.org/10.1111/1475-4983.00262) | 11,63–5,333 Ma en 2.6.0 · [PBDB 72218](https://paleobiodb.org/classic/checkTaxonInfo?taxon_no=72218) |

- *Pseudoglyptodon*. Termas del Flaco, valle del Tinguiririca · Tinguiririquense · correlación bioestratigráfica. Dunn et al. (2013) · [doi](https://doi.org/10.1130/B30660.1)
- *Antepithecus cf. brachystephanus*. Río Azufre, formación Abanico · Probable Barranquense · bloque suelto de procedencia estratigráfica incierta. Dunn et al. (2013) · [doi](https://doi.org/10.1130/B30660.1) · [Fuente complementaria](https://field.biodiversitylibrary.org/bibliography/169109)
- *Pseudhyrax*. Valle del Tinguiririca · Tinguiririquense · correlación bioestratigráfica. Dunn et al. (2013) · [doi](https://doi.org/10.1130/B30660.1)
- *Protarchaeohyrax*. Valle del Tinguiririca · Tinguiririquense · correlación bioestratigráfica. Dunn et al. (2013) · [doi](https://doi.org/10.1130/B30660.1) · [Fuente complementaria](https://dcpaleo.org/new-species/)
- *Protypotherium*. Laguna del Laja, formación Cura-Mallín · Niveles fosilíferos del Mioceno temprano. [Fuente del intervalo](https://doi.org/10.1016/j.jsames.2021.103544) · [Fuente complementaria](https://repositorio.udec.cl/server/api/core/bitstreams/390841d4-647a-4dc1-865c-f49860974ade/content#page=119)
- *Interatherium*. Pampa Castillo, Aysén · Mioceno temprano · edad máxima basal de 18,7 ± 0,3 Ma y fin del Mioceno temprano como límites orientativos. Matamala et al. (2022), p. 11 · https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11
- *Hapalops*. Pampa Castillo, Aysén · Mioceno temprano · edad máxima basal de 18,7 ± 0,3 Ma y fin del Mioceno temprano como límites orientativos. Matamala et al. (2022), p. 11 · https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11 · [Fuente complementaria](https://doi.org/10.1002/ar.23114)
- *Hegetotherium*. Pampa Castillo, Aysén · Mioceno temprano · edad máxima basal de 18,7 ± 0,3 Ma y fin del Mioceno temprano como límites orientativos. Matamala et al. (2022), p. 11 · https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11 · [Fuente complementaria](https://dcpaleo.org/hegetotheriidae-2/)
- *Piscophoca pacifica*. Bahía Inglesa, Caldera · Mioceno tardío a Plioceno temprano · atribución al género, especie en discusión. [Fuente del intervalo](https://doi.org/10.1111/1475-4983.00262) · [Fuente complementaria](https://doi.org/10.1080/08912963.2023.2301671)

En *Piscophoca*, la fila de la matriz corresponde a *P. pacifica* de Perú. La atribución de los restos chilenos a esa especie sigue en discusión. Desde 2.6.0 se usa como referencia externa el intervalo de la especie en PBDB. El intervalo chileno de 11,63–3,6 Ma usado en 2.5.0 queda como antecedente histórico. *Antepithecus* corresponde a un ejemplar de identificación tentativa y ubicación estratigráfica incierta. Las fichas genéricas conservan esa resolución.

## Pingüino fósil

| Ficha | Fila y matriz | Datos | Árboles | Registro chileno | Intervalo |
|---|---|---:|---:|---|---|
| *Spheniscus muizoni* | `Spheniscus_muizoni` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 88/254 | 100 | Bahía Salado · Formación Bahía Inglesa · [Valenzuela-Toro et al. (2012)](https://www.achp.cl/manejador/resources/simposiolibroresumen-2.pdf#page=184) | 11,63–5,333 Ma |
| *Spheniscus muizoni* | `Spheniscus_muizoni` · [Cole et al. (2022)](examples/Pygoscelis_calderensis/matrix.tnt) | 61/281 | 100 | Bahía Salado · Formación Bahía Inglesa · [Valenzuela-Toro et al. (2012)](https://www.achp.cl/manejador/resources/simposiolibroresumen-2.pdf#page=184) | 11,63–5,333 Ma |

- *Spheniscus muizoni*. Mioceno tardío, edad del registro preliminar de bahía Salado según Acosta Hospitaleche y Soto-Acuña (2023), figura 1. [Contexto estratigráfico](https://doi.org/10.5852/cr-palevol2023v22a13)

La presencia de *Spheniscus muizoni* en bahía Salado es una atribución preliminar. La fila conserva la identificación de la especie en la matriz comparativa.

## Aves con registro arqueozoológico

Son seis especies actuales identificadas en depósitos arqueológicos del Holoceno. Las edades en años AP son referencias radiocarbónicas sin calibrar de los niveles o del carbón asociado. La matriz codifica el taxón, no cada resto arqueológico. El filtro **Arqueozoología** permite verlas por separado.

| Ficha | Fila y matriz | Datos | Árboles | Registro chileno | Intervalo |
|---|---|---:|---:|---|---|
| *Spheniscus magellanicus* | `Spheniscus_magellanicus` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 244/254 | 100 | Punta Santa Ana 1 · estrecho de Magallanes · [San Román (2010), tablas 3 y 4](https://doi.org/10.4067/S0718-22442010000100011) | 6540–5620 años AP |
| *Spheniscus magellanicus* | `Spheniscus_magellanicus` · [Cole et al. (2022)](examples/Pygoscelis_calderensis/matrix.tnt) | 272/281 | 100 | Punta Santa Ana 1 · estrecho de Magallanes · [San Román (2010), tablas 3 y 4](https://doi.org/10.4067/S0718-22442010000100011) | 6540–5620 años AP |
| *Aptenodytes patagonicus* | `Aptenodytes_patagonicus` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 246/254 | 100 | Bahía Buena · estrecho de Magallanes · [San Román (2010), tabla 2](https://doi.org/10.4067/S0718-22442010000100011) | 5895–5210 años AP |
| *Aptenodytes patagonicus* | `Aptenodytes_patagonicus` · [Cole et al. (2022)](examples/Pygoscelis_calderensis/matrix.tnt) | 273/281 | 100 | Bahía Buena · estrecho de Magallanes · [San Román (2010), tabla 2](https://doi.org/10.4067/S0718-22442010000100011) | 5895–5210 años AP |
| *Spheniscus humboldti* | `Spheniscus_humboldti` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 247/254 | 100 | Playa Negra 9 · bahía de Concepción · [Torres et al. (2007)](https://doi.org/10.4067/S0718-22442007000100005) | 4220–4140 años AP |
| *Spheniscus humboldti* | `Spheniscus_humboldti` · [Cole et al. (2022)](examples/Pygoscelis_calderensis/matrix.tnt) | 272/281 | 100 | Playa Negra 9 · bahía de Concepción · [Torres et al. (2007)](https://doi.org/10.4067/S0718-22442007000100005) | 4220–4140 años AP |
| *Procellaria cinerea* | `Procellaria_cinerea` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 148/254 | 100 | Punta Santa Ana 1 · estrecho de Magallanes · [San Román (2010), tablas 3 y 4](https://doi.org/10.4067/S0718-22442010000100011) | 6540–5620 años AP |
| *Diomedea exulans* | `Diomedea_exulans` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 175/254 | 100 | Punta Santa Ana 1 · estrecho de Magallanes · [San Román (2010), tablas 3 y 4](https://doi.org/10.4067/S0718-22442010000100011) | 6540–5620 años AP |
| *Pygoscelis papua* | `Pygoscelis_papua` · [Chávez Hoffmeister et al. (2014)](examples/Eudyptes_calauina/matrix.tnt) | 247/254 | 100 | Punta Santa Ana 1 · estrecho de Magallanes · [San Román (2010), tablas 3 y 4](https://doi.org/10.4067/S0718-22442010000100011) | 6540–5620 años AP |

- *Spheniscus magellanicus*. Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.
- *Aptenodytes patagonicus*. Holoceno · Bahía Buena. Extremos de los fechados centrales de carbón de los primeros niveles, 5895 a 5210 años AP sin calibrar. La tabla usa la variante Aptenodytes patagonica.
- *Spheniscus humboldti*. Holoceno · Playa Negra 9, capa III. Intervalo 4180 ± 40 años AP sin calibrar, a partir de carbón de la capa, muestra Beta-193345.
- *Procellaria cinerea*. Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.
- *Diomedea exulans*. Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.
- *Pygoscelis papua*. Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.

## Reptiles marinos y ejemplar juvenil

| Ficha | Fila y matriz | Datos | Árboles | Registro chileno | Intervalo |
|---|---|---:|---:|---|---|
| *Muraenosaurus* | `Muraenosaurus` · [Otero et al. (2014)](examples/Aristonectes_Otero/matrix.tnt) | 86/90 | 54 | Biese 3, Cerritos Bayos, Calama · [Otero et al. (2020)](https://doi.org/10.1080/02724634.2020.1764573) | 161,5–154,8 Ma |
| *Temnodontosaurus* | `Temnodontosaurus_spp` · [Campos et al. (2024)](examples/Myobradypterygius_CPAP_2011_0019/matrix.tnt) | 125/130 | 100 | Mantos Blancos, Antofagasta · [Otero & Sepúlveda (2020)](https://doi.org/10.1016/j.jsames.2019.102459) | 201,4–192,9 Ma |
| *Aristonectes quiriquinensis · SGO.PV.260* | `SGO_PV_260` · [Otero et al. (2014)](examples/Aristonectes_Otero/matrix.tnt) | 38/90 | 54 | Bahía Las Tablas, isla Quiriquina · [Otero et al. (2018)](https://doi.org/10.1080/02724634.2017.1408638) | 72,1–66 Ma |

- *Muraenosaurus*. Cerro Campamento · Oxfordiano · MUHNCAL.20176, Oxfordiano temprano.
- *Temnodontosaurus*. Mantos Blancos · Estratos de Rencoret · Hettangiano–Sinemuriano · SGO.PV.324.
- *Aristonectes quiriquinensis · SGO.PV.260*. Isla Quiriquina · Maastrichtiano · SGO.PV.260, Maastrichtiano tardío.

## Verificación

`node tests/trees.cjs` comprueba las hojas y la fila focal en todos los árboles del catálogo. `node tests/catalogue.cjs` contrasta las etiquetas con los archivos de caracteres y verifica las filas seleccionadas. La aplicación conserva los signos de datos desconocidos e inaplicables.
