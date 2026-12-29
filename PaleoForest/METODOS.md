# PaleoForest 2.6.0 · Fósiles de Chile

## Qué calcula la aplicación

Cada conjunto conserva sus propios taxones, columnas y definiciones de estados. Para estudiar una especie se carga la matriz completa de su grupo. Concatenar las filas de *Gonkoken* y *Stegouros* produciría una comparación sin homología de caracteres establecida. Tampoco se deben comparar directamente los largos de matrices diferentes.

**Abrir matriz** permite editar y ejecutar una nueva búsqueda. **Analizar árboles** usa las topologías guardadas y calcula de nuevo sus puntajes, distancias Robinson–Foulds, agrupamientos y medoides. El catálogo combina árboles de archivos de ejemplo y búsquedas de PaleoForest. Esta tabla presenta una selección de estudios. El [inventario de las 34 matrices](examples/README.md) detalla su procedencia y la [cobertura por ficha](COBERTURA_260.tsv) identifica las filas seleccionadas. Los rangos disponibles en la tabla cuentan las edades de los archivos antes de aplicar estimaciones.

| Especie y fuente | Taxones × caracteres | Ordenados | Árboles retenidos | Pasos por árbol | Rangos disponibles |
|---|---:|---:|---:|---:|---:|
| *Arackar licanantay* · Rubilar-Rogers et al. (2021) | 88 × 405 | 24 | 96 | 1322 | 77 de 88 · PBDB |
| *Burkesuchus mallingrandensis* · Novas et al. (2021) | 111 × 448 | 0 | 100 | — | 87 de 111 · PBDB |
| *Domeykodactylus ceciliae* · Longrich et al. (2018), bloque discreto | 132 × 220 | 32 | 50 | 907 | 0 de 132 |
| *Megatherium medinae* · Brandoni (2006) | 18 × 34 | 2 | 300 | 55 | 0 de 18 |
| *Pelagornis chilensis* · Field et al. (2020) | 39 × 297 | 64 | 1 | 1492 | 0 de 39 |
| *Pelagornis chilensis* · Musser y Clarke (2024) | 41 × 719 | 3 | 3 | 2850 | 0 de 41 |
| *Gonkoken nanoi* · Alarcón-Muñoz et al. (2023) | 77 × 365 | 0 | 6 | 1335 | 77 de 77 · S8 |
| *Stegouros elengassen* · Riguetti et al. (2022) | 75 × 383 | 21 | 100 | 1268 | 71 de 75 · PBDB |
| *Stegouros elengassen* · Frauenfelder et al. (2022) | 66 × 190 | 0 | 100 | 698 | 58 de 66 · PBDB |
| *Atacamatitan chilensis* · Rubilar-Rogers y Gutstein (2012) | 34 × 364 | 0 | 100 | 811 | 0 de 34 |
| *Orretherium tzen* · Martinelli et al. (2021) | 59 × 321 | 47 | 36 | 1196 | 0 de 59 |
| *Aristonectes quiriquinensis* · Sachs et al. (2024) | 130 × 270 | 67 | 100 | 2085 | 0 de 130 |
| *Aristonectes quiriquinensis* · Otero et al. (2014) | 23 × 90 | 0 | 54 | 254 | 0 de 23 |
| *Notiomastodon platensis* · Mothé et al. (2016) | 8 × 24 | 0 | 1 | 32 | 0 de 8 |
| *Gondwananectes osvaldoi* · Otero et al. (2026) | 130 × 290 | 0 | 100 | 1993 | 0 de 130 |
| *Wunyelfia maulensis* · Otero y Soto-Acuña (2021) | 88 × 270 | 0 | 100 | 1551 | 0 de 88 |
| *Myobradypterygius hauthali* (CPAP 2011-0019) · Campos et al. (2024) | 54 × 130 | 0 | 100 | 591 | 0 de 54 |
| *Kaikaifilu hervei* · Otero et al. (2017) | 43 × 131 | 0 | 60 | 427 | 0 de 43 |
| *Chilestylops davidsoni* · Bradham et al. (2015) | 6 × 6 | 0 | 3 | 8 | 0 de 6 |
| *Archaeotypotherium tinguiriricaense* · Croft et al. (2003) | 8 × 22 | 3 | 4 | 36 | 0 de 8 |
| *Johnbell hatcheri* · Hitz et al. (2006) | 21 × 43 | 0 | 100 | 70 | 0 de 21 |
| *Altitypotherium chucalensis* · Croft et al. (2004) | 18 × 33 | 0 | 9 | 85 | 0 de 18 |
| *Thalassocnus natans* · de Muizon et al. (2003) | 9 × 33 | 0 | 2 | 45 | 0 de 9 |
| *Atacamichthys greeni* · Arratia et al. (2021) | 35 × 130 | 0 | 6 | 354 | 0 de 35 |
| *Caraguatypotherium munozi* · Flynn et al. (2005) | 15 × 32 | 16 | 81 | 80 | 0 de 15 |
| *Mylodon darwinii* · Boscaini et al. (2019) | 40 × 383 | 99 | 100 | 1147 | 0 de 40 |
| *Smilodon populator* · Christiansen (2013) | 22 × 50 | 0 | 100 | 117 | 0 de 22 |

Las búsquedas son heurísticas. Un empate describe los árboles retenidos y por sí solo no demuestra optimalidad global. Las dos búsquedas de *Stegouros*, la de *Atacamatitan*, la de *Aristonectes*, la de *Gondwananectes*, la de *Wunyelfia*, la de *Myobradypterygius*, la de *Johnbell*, la de *Mylodon* y la de *Smilodon* alcanzaron el límite de 100 árboles. Sus agrupamientos, apoyos y consensos dependen de esa selección. Los porcentajes de biparticiones describen la frecuencia dentro del conjunto analizado. Para estudiar sensibilidad conviene aumentar el límite, variar las semillas y repetir los análisis por separado.

## Procedencia y comparación con las publicaciones

### Gonkoken nanoi

Alarcón-Muñoz et al. (2023). [Relict duck-billed dinosaurs survived into the last age of the dinosaurs in subantarctic Chile](https://doi.org/10.1126/sciadv.adg2456). *Science Advances* 9, eadg2456. [Datos en Zenodo](https://doi.org/10.5281/zenodo.7804684) y [archivos auxiliares, versión 0.1.1](https://github.com/Jhonatan-Alarcon/Supplementary-files_Gonkoken-nanoi/tree/0.1.1).

Se conservó la matriz NEXUS S1. Se extrajo el bloque de estados a TNT, con caracteres no ordenados y pesos iguales. La planilla S8 suministra los 77 intervalos y las referencias bibliográficas. Al generar `ages.csv` se usaron las columnas A, B, C y F, se verificó la correspondencia de todos los nombres y se normalizaron los espacios con guiones bajos. El FAD y el LAD se expresan en millones de años. El grupo externo usado para la visualización es *Ouranosaurus nigeriensis*.

La sección de métodos biogeográficos del artículo informa seis árboles de 1335 pasos sin colapsar ramas de longitud cero. El análisis principal presenta cuatro árboles al aplicar el colapso. La corrida incluida coincide en número y longitud con el primer resultado. La coincidencia de estas dos cifras no certifica la identidad bipartición por bipartición con los archivos de los autores.

### Stegouros elengassen

Soto-Acuña et al. (2021). [Bizarre tail weaponry in a transitional ankylosaur from subantarctic Chile](https://doi.org/10.1038/s41586-021-04147-1). *Nature* 600. El [depósito en Dryad](https://doi.org/10.5061/dryad.pk0p2ngpj) contiene cinco archivos TNT y solicita iniciar sesión para descargarlos. Quedan enlazados. En navegadores con Web Crypto se comprueba la identidad de esos archivos por SHA-256 al cargarlos en Inferencia. Las dos matrices integradas son ampliaciones independientes publicadas en 2022.

**Riguetti, Apesteguía y Pereda-Suberbiola (2022).** [A new Cretaceous thyreophoran from Patagonia supports a South American lineage of armoured dinosaurs](https://doi.org/10.1038/s41598-022-15535-6). *Scientific Reports* 12, 11621. [Suplemento DOCX](https://pmc-oa-opendata.s3.amazonaws.com/PMC9372066.1/41598_2022_15535_MOESM1_ESM.docx). Se extrajo el bloque de Soto-Acuña de la sección de matrices morfológicas, se unieron los renglones de cada taxón y se preservó el `ccode` de 21 caracteres ordenados con numeración desde cero. Incluye *Jakapil*. Se usó *Marasuchus lilloensis* como grupo externo. La figura 5 del artículo indica 1267 pasos. La figura suplementaria 6 indica 1268, igual que la corrida incluida.

**Frauenfelder et al. (2022).** [New Ankylosaurian Cranial Remains From the Lower Cretaceous (Upper Albian) Toolebuc Formation of Queensland, Australia](https://doi.org/10.3389/feart.2022.803505). *Frontiers in Earth Science* 10, 803505. [Suplemento](https://doi.org/10.3389/feart.2022.803505.s001). Se conservó `Soto.nex` con SAMA P40536 y se convirtió a TNT con pesos iguales y caracteres no ordenados. Se empleó *Lesothosaurus diagnosticus* como grupo externo. El texto del artículo indica 693 pasos y el pie de la figura 8 indica 696. La búsqueda aquí incluida alcanzó 698. La diferencia queda abierta y esta corrida debe tratarse como exploratoria.

### Atacamatitan chilensis

Kellner, Rubilar-Rogers, Vargas y Suárez (2011). [A new titanosaur sauropod from the Atacama Desert, Chile](https://doi.org/10.1590/S0001-37652011000100011). *Anais da Academia Brasileira de Ciências* 83, 211-219. La descripción no incluyó análisis filogenético. Rubilar-Rogers y Gutstein (2012). [Los titanosaurios de Chile y su contexto filogenético y biogeográfico](https://doi.org/10.54830/bmnhn.v61.2012.162). *Boletín del Museo Nacional de Historia Natural, Chile* 61, 55-73. Ese artículo codifica a *Atacamatitan* (SGO.PV.961) y al ejemplar SNGM-1 en la matriz de Curry Rogers (2005) modificada, de 34 taxones y 364 caracteres, y remite la matriz a un apéndice que no acompaña al PDF publicado. La matriz se transcribió del apéndice escaneado (páginas 116 a 122) de la tesis doctoral de Rubilar-Rogers (2008), [Relaciones filogenéticas y biogeográficas de los titanosaurios de Chile](https://repositorio.uchile.cl/handle/2250/192109), Universidad de Chile, con un lector de glifos sobre las páginas rasterizadas y comprobación visual de las filas con estados 2 y 3. *Atacamatitan* tiene 28 caracteres codificados (7,69 %), igual que informa el artículo; SNGM-1 tiene 70, frente a los 72 del texto y los 69 del Cuadro 1 del artículo.

Se usaron pesos iguales, caracteres no ordenados y *Camarasaurus* como grupo externo. El artículo informa 100 árboles de 811 pasos en PAUP (IC 0,48; IR 0,44). La corrida incluida (64 réplicas, semilla 2) alcanzó 811 pasos y el límite de 100 árboles; con 16 réplicas la búsqueda se detuvo en 812. El índice de consistencia calculado sobre la matriz transcrita es 0,485. Las semillas 3 y 4 también alcanzaron 811 pasos con conjuntos de árboles disjuntos. No hay archivo de edades; los rangos se completan en el paso Edades.

Los estados múltiples de los NEXUS se convirtieron a conjuntos TNT entre corchetes. El motor los interpreta como estados posibles y pierde la distinción original entre polimorfismo e incertidumbre. Los signos `?` y `-` se tratan como datos faltantes en estas corridas. En los caracteres ordenados el motor usa intervalos. Para replicaciones formales deben cotejarse las convenciones de codificación y los comandos del programa de referencia.

### Orretherium tzen

Martinelli et al. (2021). [New cladotherian mammal from southern Chile and the evolution of mesungulatid meridiolestidans at the dusk of the Mesozoic era](https://doi.org/10.1038/s41598-021-87245-4). *Scientific Reports* 11, 7594. La matriz es el archivo Supplementary Data 2 del artículo, en formato TNT, obtenido del depósito de texto completo de Europe PMC (PMC8027844), de 59 taxones y 321 caracteres, que amplía la matriz de Rougier et al. Se conservó el `ccode` del archivo, con 47 caracteres ordenados numerados desde cero; el texto del artículo lista 48, porque incluye además el carácter 100, ausente en el `ccode` publicado. Se usó *Probainognathus* como grupo externo.

El artículo informa 1000 réplicas de Wagner con TBR en TNT 1.5, 12 árboles de 1196 pasos (IC 0,372; IR 0,728) tras colapsar ramas de longitud cero. La corrida incluida (TBR, 4 réplicas, semilla 1) alcanzó 1196 pasos con 36 árboles sin colapsar; las semillas 2 y 3 dieron el mismo largo y el mismo número de árboles.

### Aristonectes quiriquinensis

Otero et al. (2014) describieron la especie en *Journal of Vertebrate Paleontology* 34, 100-125 ([doi](https://doi.org/10.1080/02724634.2013.780953)); su matriz no está disponible en abierto. Se usó la matriz de Sachs, Eggmaier y Madzia (2024). [Exquisite skeletons of a new transitional plesiosaur fill gap in the evolutionary history of plesiosauroids](https://doi.org/10.3389/feart.2024.1341470). *Frontiers in Earth Science* 12, 1341470, tomada de su Data Sheet 1 (bloque `xread` para TNT 1.6), de 130 taxones y 270 caracteres, que amplía la de Benson y Druckenmiller (2014) e incluye a *Aristonectes quiriquinensis* y *Aristonectes parvidens*. Cada fila se cotejó por suma de verificación con el archivo original. Se conservó el `ccode` con 67 caracteres ordenados y se usó *Neusticosaurus pusillus* como grupo externo.

El artículo informa, con pesos iguales en TNT, 46 árboles de 2085 pasos tras la búsqueda de nuevas tecnologías (500 secuencias de adición) y 200000 árboles tras el intercambio TBR (IC 0,191; IR 0,684). La corrida incluida (TBR, 4 réplicas, semilla 1) alcanzó 2085 pasos y el límite de 100 árboles; la semilla 2 también alcanzó 2085 y la semilla 3 se detuvo en 2087. Con SPR y 2 réplicas la búsqueda se detuvo en 2109.

Otero et al. (2014). [Aristonectes quiriquinensis, sp. nov., a new highly derived elasmosaurid from the upper Maastrichtian of central Chile](https://doi.org/10.1080/02724634.2013.780953). *Journal of Vertebrate Paleontology* 34, 100-125. Segunda variante del mismo taxón, en la carpeta `Aristonectes_Otero/`: la matriz original de la descripción, el archivo NEXUS `dataset A quiriquinensis.nex` del suplemento (obtenido con acceso institucional), de 23 taxones y 90 caracteres, que amplía la de O'Keefe y Street (2009) con nueve taxones y cinco caracteres modificados; los nombres con punto se escribieron con guion bajo y los dos *Aristonectes* con su nombre completo. Se usaron pesos iguales, caracteres no ordenados y *Plesiosaurus* como grupo externo. El artículo informa 6 árboles de 254 pasos (IC 0,52; IR 0,68) con 1000 réplicas y TBR en TNT 1.1; el suplemento incluye esos seis árboles. La corrida incluida (TBR, 16 réplicas, semilla 1) dio 54 árboles de 254 pasos sin colapsar ramas de longitud cero, igual que las semillas 2 y 3.

### Notiomastodon platensis

Mothé, Ferretti y Avilla (2016). [The Dance of Tusks: Rediscovery of Lower Incisors in the Pan-American Proboscidean Cuvieronius hyodon Revises Incisor Evolution in Elephantimorpha](https://doi.org/10.1371/journal.pone.0147009). *PLoS ONE* 11, e0147009. La matriz es el apéndice S1 del artículo (DOCX, obtenido del depósito de texto completo de Europe PMC, PMC4710528), de 8 taxones y 24 caracteres dentales, mandibulares y craneales, con *Gomphotherium angustidens* como grupo externo; los estados múltiples se escribieron como conjuntos TNT. *Notiomastodon platensis* es la especie de gonfoterio con registros en Chile (Los Vilos, Tagua Tagua, Pilauco).

El artículo informa un único árbol de 32 pasos por enumeración implícita en TNT, con pesos iguales (IC 0,781; IR 0,8). La corrida incluida (TBR, 8 réplicas, semilla 1) dio el mismo árbol de 32 pasos, al igual que las semillas 2 y 3.

### Gondwananectes osvaldoi

Otero et al. (2026). [A new Middle Jurassic marine reptile from Gondwana clarifies the origin of Cryptoclidia, the most successful group of plesiosaurs](https://doi.org/10.1002/spp2.70068). *Papers in Palaeontology* 12, e70068. La matriz es el apéndice S3 del artículo (NEXUS exportado de MorphoBank, [proyecto P6082](https://www.morphobank.org/permalink/?P6082)), de 130 taxones y 290 caracteres: la matriz de O'Gorman et al. (2024), derivada de Benson y Druckenmiller (2014), con *Plesiopharos*, *Arminisaurus*, *Franconiasaurus*, el holotipo MUHNCAL 20173 y los caracteres 271 a 290 añadidos por los autores. Cada fila se cotejó por suma de verificación con el archivo original y los polimorfismos entre llaves se convirtieron a conjuntos TNT. Se usaron pesos iguales, caracteres no ordenados y *Yunguisaurus liae* como grupo externo.

El artículo informa 4 árboles de 1993 pasos (IC 0,221; IR 0,681) con la búsqueda de nuevas tecnologías de TNT. La corrida incluida (TBR, 4 réplicas, semilla 1) alcanzó 1993 pasos y el límite de 100 árboles; la semilla 2 dio el mismo largo.

### Wunyelfia maulensis

Otero y Soto-Acuña (2021). [Wunyelfia maulensis gen. et sp. nov., a new basal aristonectine (Plesiosauria, Elasmosauridae) from the Upper Cretaceous of central Chile](https://doi.org/10.1016/j.cretres.2020.104651). *Cretaceous Research* 118, 104651. La matriz es el archivo NEXUS `aristo25-04-20.nex` del suplemento (componente multimedia 2, obtenido con acceso institucional), de 88 taxones y 270 caracteres, que amplía la de Benson y Druckenmiller (2014) e incluye a *Aristonectes quiriquinensis* y al holotipo SGO.PV.6507, etiquetado aquí *Wunyelfia maulensis*. Cada fila se cotejó por suma de verificación con el archivo original, los polimorfismos entre llaves se convirtieron a conjuntos TNT y los nombres con punto se escribieron con guion bajo. Se usaron pesos iguales, caracteres no ordenados y *Yunguisaurus liae* como grupo externo.

El artículo informa, con los 88 taxones (búsqueda tradicional en TNT 1.1, 100 réplicas, 500 árboles por réplica), más de 10500 cladogramas de 1551 pasos (IC 0,27; IR 0,65), y 1152 de 1511 pasos tras retirar cinco taxones inestables. La corrida incluida (TBR, 4 réplicas, semilla 1) alcanzó 1551 pasos y el límite de 100 árboles; la semilla 2 dio el mismo largo.

### Myobradypterygius hauthali (CPAP 2011-0019)

Campos, Fernández, Bosio, Herrera y Manzo (2024). [Revalidation of Myobradypterygius hauthali Huene, 1927 and the phylogenetic signal within the ophthalmosaurid (Ichthyosauria) forefins](https://doi.org/10.1016/j.cretres.2023.105818). *Cretaceous Research* 157, 105818. La especie se describió en Argentina; el ejemplar chileno CPAP 2011-0019 proviene del glaciar Tyndall (Torres del Paine) y es el terminal que motiva el caso. La matriz es el archivo TNT del suplemento (componente multimedia 2, obtenido con acceso institucional), de 54 taxones y 130 caracteres, con los ejemplares argentinos y el chileno como terminales separados; el terminal chileno se etiqueta aquí *Myobradypterygius_CPAP_2011_0019*. Se usaron pesos iguales, caracteres no ordenados y *Temnodontosaurus* como grupo externo.

El artículo informa 6 árboles de 591 pasos (IC 0,259; IR 0,566) con 1000 réplicas y TBR en TNT 1.5. Con 8 réplicas la búsqueda se detuvo en 595 (semillas 1 y 2) y 593 (semilla 3); con 48 réplicas (semillas 4 y 5) alcanzó 591 pasos y el límite de 100 árboles. La corrida incluida es la semilla 4.

### Kaikaifilu hervei

Otero et al. (2017). [Kaikaifilu hervei gen. et sp. nov., a new large mosasaur (Squamata, Mosasauridae) from the upper Maastrichtian of Antarctica](https://doi.org/10.1016/j.cretres.2016.11.002). *Cretaceous Research* 70, 209-225. El ejemplar SGO.PV.6509 proviene de la isla Seymour (Antártica) y fue descrito por un equipo chileno; se incluye por esa razón. De las tres matrices del artículo se tomó la mayor, el suplemento III (componente multimedia 3, obtenido con acceso institucional): la de Jiménez-Huidobro y Caldwell (2016) más SGO.PV.6509, de 43 taxones y 131 caracteres, con el terminal chileno etiquetado aquí *Kaikaifilu hervei* y el terminal `Outgroup` del archivo como grupo externo. Se usaron pesos iguales y caracteres no ordenados.

El artículo analizó esa matriz con pesos implicados (un cladograma de 260 pasos; IC 0,73; IR 0,78) y con un bootstrap de 2000 réplicas cuyo cladograma mide 466 pasos; no informa el largo de los árboles más parsimoniosos con pesos iguales. La corrida incluida (TBR, 16 réplicas, semilla 2) dio 60 árboles de 427 pasos sin alcanzar el límite; las semillas 1 y 3 dieron el mismo largo con 100 árboles. Esa cifra no tiene valor publicado con qué compararse.

### Chilestylops davidsoni

Bradham, Flynn, Croft y Wyss (2015). [New notoungulates (Notostylopidae and basal toxodontians) from the early Oligocene Tinguiririca Fauna of the Andean Main Range, central Chile](https://doi.org/10.1206/3841.1). *American Museum Novitates* 3841, 1-24. La matriz es la del apéndice del artículo, transcrita del texto OCR de la Biodiversity Heritage Library y comprobada contra la descripción de los seis caracteres: 6 taxones y 6 caracteres dentales, pesos iguales, caracteres no ordenados y *Oldfieldthomasia* como grupo externo. El artículo informa 3 árboles de 8 pasos (IC 0,875; IR 0,8) con búsqueda de ramificación y acotamiento en PAUP 3.1. La corrida incluida (TBR, 8 réplicas, semilla 1) dio los mismos 3 árboles de 8 pasos, igual que las semillas 2 y 3.

### Archaeotypotherium tinguiriricaense

Croft, Bond, Flynn, Reguero y Wyss (2003). [Large archaeohyracids (Typotheria, Notoungulata) from central Chile and Patagonia, including a revision of Archaeotypotherium](https://doi.org/10.5962/bhl.title.5264). *Fieldiana Geology*, nueva serie, 49, 1-38. La matriz es la Tabla 8 del artículo, leída de la página escaneada en Internet Archive (el texto OCR pierde celdas): 8 taxones y 22 caracteres craneodentales. El texto indica que los caracteres multiestado se tratan como ordenados salvo los marcados con asterisco (9 y 17), de modo que quedan ordenados los caracteres 1, 15 y 19; *Oldfieldthomasia* es el grupo externo. El artículo informa 4 árboles de 36 pasos (IC 0,78; IR 0,76) por búsqueda exhaustiva en PAUP 3.1.1. La corrida incluida (TBR, 8 réplicas, semilla 1) dio 4 árboles de 36 pasos, igual que las semillas 2 y 3; con todos los caracteres no ordenados la búsqueda da 35 pasos, lo que confirma la lectura del asterisco.

### Johnbell hatcheri

Hitz, Flynn y Wyss (2006). [New basal Interatheriidae (Typotheria, Notoungulata, Mammalia) from the Paleogene of central Chile](https://doi.org/10.1206/0003-0082(2006)3520[1:NBITNM]2.0.CO;2). *American Museum Novitates* 3520, 1-32. La matriz es la del Apéndice 1, que en el PDF va como imagen, así que se leyó celda por celda de la tabla ampliada: 21 taxones y 43 caracteres dentales y craneales, pesos iguales, caracteres no ordenados y *Colbertia* como grupo externo. Además de *Johnbell hatcheri*, la matriz incluye los otros interatéridos chilenos *Ignigena minisculus*, *Santiagorothia chiliensis* y el ejemplar SGOPV 3604 de *Antepithecus*. El artículo informa 623 árboles de 70 pasos (IC 0,74; IR 0,86) con búsqueda de ramificación y acotamiento en PAUP 4.0. La corrida incluida (TBR, 16 réplicas, semilla 1) alcanzó los 70 pasos y llenó el tope de 100 árboles, igual que la semilla 2.

### Altitypotherium chucalensis

Croft, Flynn y Wyss (2004). [Notoungulata and Litopterna of the early Miocene Chucal Fauna, northern Chile](https://doi.org/10.3158/0096-2651(2004)50[1:NALOTE]2.0.CO;2). *Fieldiana Geology*, nueva serie, 50, 1-52. La matriz es la Tabla 8 del artículo, leída de la página escaneada en Internet Archive porque el texto OCR pierde los dígitos de los polimorfismos: 18 taxones y 33 caracteres craneodentales, con 11 celdas polimórficas (anotadas en la tabla como un segundo dígito bajo la celda) y Archaeohyracidae como grupo externo. Los autores corren dos análisis en PAUP 3.1.1 y prefieren el primero, con todos los caracteres no ordenados, que da 9 árboles igualmente parsimoniosos. La corrida incluida (TBR, 16 réplicas, semilla 1) recupera esos mismos 9 árboles, igual que la semilla 2, con 85 pasos. La longitud publicada difiere por la contabilidad de los polimorfismos, no por la matriz: el texto informa 93 pasos tratando las celdas polimórficas como cambios dentro del taxón (82 + 11 celdas) y el pie de la Figura 18 informa 82; PaleoForest trata cada polimorfismo como incertidumbre y obtiene 85. La matriz incluye además los otros dos mesotéridos de Chucal, *Altitypotherium paucidens* y *Eotypotherium chico*.

## Caracteres y estados

La columna 1 de la interfaz corresponde al índice 0 de TNT. Las etiquetas proceden de la matriz o de las [listas de caracteres](NOVEDADES.md) de su estudio y de matrices de referencia. Cada lista documenta las fuentes utilizadas y las salvedades de transcripción. Los textos incluyen descripciones en inglés y resúmenes en español. Las variantes de un estudio pueden haber cambiado el orden o la definición de algunos estados. Para reutilizar una definición en un trabajo científico conviene cotejarla con el estudio indicado.

La aplicación conserva los datos codificados al editar una descripción. Guarda las descripciones en el JSON del proyecto. En NEXUS escribe `CHARSTATELABELS` y lee también `CHARLABELS` y `STATELABELS`. El TNT usa `cnames` y comentarios de PaleoForest para recuperar el texto original con espacios y signos de puntuación. Un editor externo puede descartar esos comentarios.

## Edades, cobertura y atribución

Cuando falta la edad de un taxón reconocido, la aplicación añade una estimación con su fuente. Los datos del estudio y las edades ingresadas por el usuario tienen prioridad. Consulta [intervalos y referencias](EDADES_CHILE.md). Cuando solo se dispone de un intervalo se muestran la barra del ejemplar y el cladograma completo por separado.

Las edades de *Gonkoken* corresponden a la planilla S8. Para las dos matrices de *Stegouros* se añadió una capa independiente de rangos de la [Paleobiology Database](https://paleobiodb.org/), consultada el 26 de diciembre de 2026. Estos intervalos pueden ser más amplios que las dataciones de un ejemplar concreto. El archivo `ages.csv` registra en `SOURCE` la identificación del taxón y la referencia de PBDB para auditar cada registro.

Las consultas de *Stegouros* usaron `occs/taxa.json` de la API 1.2 con `base_name`, `show=app,classext`, `vocab=pbdb` y `limit=all`. Se exigió coincidencia exacta con el nombre consultado y el nombre aceptado, rango de especie y dos límites numéricos válidos en `firstapp_max_ma` y `lastapp_min_ma`. Para la comparación se reemplazaron los guiones bajos por espacios y se quitaron los espacios externos. Se conservaron sin cambios las etiquetas de la matriz. No se asignaron edades automáticamente por similitud de nombre.

En *Arackar* y *Burkesuchus* se sustituyeron las edades heredadas por [consultas de PBDB del 28 de diciembre de 2026](PBDB_260.tsv). El registro conserva el nombre consultado para cada fila, incluidas las equivalencias de nombres abreviados, el rango taxonómico, los identificadores y la consulta por lote. Se usan los extremos de primera y última aparición del taxón en PBDB. Las coincidencias de género (6 en *Arackar* y 72 en *Burkesuchus*) pueden abarcar distintas especies. Quedaron sin coincidencia única 11 y 24 filas, respectivamente. En conjunto, los cuatro CSV de PBDB contienen 293 rangos. El quinto CSV contiene los 77 de S8, sin las columnas de incertidumbre de la planilla.

Con al menos dos rangos disponibles, la figura temporal muestra el subárbol de los taxones fechados y explicita la cobertura. Se suprimen solo en la figura las hojas sin edad y los nodos que quedarían con un único descendiente. La matriz, la parsimonia, las distancias, los medoides y la descarga **Newick completo** conservan todos los taxones. **Edades** permite completar los faltantes por CSV o manualmente. Las consultas externas requieren internet. La imputación por las medias de FAD y LAD es opcional, reduce la variación y queda marcada en los resultados.

Se acredita a los autores citados y a los colaboradores de PBDB. Las matrices de Riguetti y Frauenfelder y los registros públicos de PBDB se reutilizan bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Véanse las condiciones y citas de los materiales auxiliares en los depósitos enlazados. La ilustración y los retratos de la portada son interpretaciones artísticas generadas para la interfaz. Ninguna imagen interviene en la codificación de caracteres.

## Intercambio de matrices y árboles

El [formato NEXUS](https://doi.org/10.1093/sysbio/46.4.590) permite almacenar matrices y árboles en bloques separados. [Mesquite](https://www.mesquiteproject.org/Files.html) admite además instrucciones que dependen de sus propios módulos. PaleoForest lee una matriz morfológica `STANDARD` en `DATA` o `CHARACTERS`, con filas etiquetadas, sin intercalado y con un símbolo por estado de 0 a 9 o de A a V. Se leen los conjuntos activos estándar `TYPESET`, `WTSET` y `EXSET` con rangos de caracteres. Los índices se convierten de base uno a base cero al escribir `ccode`.

Al exportar a NEXUS se conservan en las celdas originales los paréntesis del polimorfismo y las llaves de la incertidumbre. El motor y el archivo TNT los tratan como conjuntos de estados. Las celdas con estados múltiples creadas en el editor se exportan como incertidumbre. Un archivo TNT por sí solo no permite reconstruir la distinción NEXUS original. Los modelos probabilísticos de Mesquite, comandos externos, notas y otros bloques de un proyecto no se reproducen en el archivo de salida. Conserva el NEXUS original y el JSON de PaleoForest. Las etiquetas de caracteres se exportan en `CHARSTATELABELS`. En la exportación conjunta se conservan las longitudes de rama y las etiquetas internas de los árboles disponibles. El lector de matrices omite los bloques de árboles.

PaleoForest realiza la búsqueda con su motor JavaScript. Los archivos de intercambio permiten llevar los resultados a otras aplicaciones. Esta versión se comprobó leyendo los archivos S1 y Soto de los autores, comparando cada celda con la matriz TNT y reabriendo las exportaciones NEXUS con CommonNexus y DendroPy. La prueba integrada `node tests/mesquite.cjs` recorre los seis conjuntos en ambos formatos y comprueba la lectura de los índices TNT de los árboles. Las aplicaciones de escritorio Mesquite y TNT no se ejecutaron en estas pruebas.

## Repetir las corridas

La aplicación se ejecuta al abrir `index.html`. Las siguientes comprobaciones de mantenimiento se ejecutan desde la carpeta del proyecto con Node.js 18 o posterior, sin paquetes adicionales.

| Identificador | Rearreglo | Réplicas | Semilla | Iteraciones de ratchet |
|---|---|---:|---:|---:|
| `gonkoken` | SPR | 16 | 1 | 4 |
| `stegouros` | SPR | 14 | 1 | 4 |
| `stegouros-f` | TBR | 30 | 17 | 5 |
| `atacamatitan` | SPR | 64 | 2 | 4 |
| `orretherium` | TBR | 4 | 1 | 4 |
| `aristonectes` | TBR | 4 | 1 | 4 |
| `notiomastodon` | TBR | 8 | 1 | 4 |
| `gondwananectes` | TBR | 4 | 1 | 4 |
| `wunyelfia` | TBR | 4 | 1 | 4 |
| `myobradypterygius` | TBR | 48 | 4 | 4 |
| `kaikaifilu` | TBR | 16 | 2 | 4 |
| `aristonectes-o` | TBR | 16 | 1 | 4 |
| `chilestylops` | TBR | 8 | 1 | 4 |
| `archaeotypotherium` | TBR | 8 | 1 | 4 |
| `johnbell` | TBR | 16 | 1 | 4 |
| `altitypotherium` | TBR | 16 | 1 | 4 |

Las dieciséis corridas usan adición aleatoria, un hilo, fusión, tope de 100 topologías, fracción de ratchet de 0,25 e incremento de 2. Conservan los caracteres no informativos y las ramas de longitud cero. En cada carpeta de `examples/`, `info.json` documenta la búsqueda y las réplicas. Para comprobar los datos guardados, agrega `--solo-verificar` al comando correspondiente.

```bash
node tests/imports.cjs
node tools/auditar.cjs
node tests/numeric-audit.cjs --completa
node tools/calcular.cjs gonkoken
node tools/calcular.cjs stegouros
node tools/calcular.cjs stegouros-f
node tools/calcular.cjs atacamatitan
node tools/calcular.cjs orretherium
node tools/calcular.cjs aristonectes
node tools/calcular.cjs notiomastodon
node tools/calcular.cjs gondwananectes
node tools/calcular.cjs wunyelfia
node tools/calcular.cjs myobradypterygius
node tools/calcular.cjs kaikaifilu
node tools/calcular.cjs aristonectes-o
node tools/calcular.cjs chilestylops
node tools/calcular.cjs archaeotypotherium
node tools/calcular.cjs johnbell
node tools/calcular.cjs altitypotherium
```

En la interfaz, Fitch trata caracteres no ordenados y Wagner los ordenados. Sankoff usa costos de transición declarados por el usuario y admite pesos fijos. La opción de pesos implícitos minimiza la suma de inaptitudes `e/(k+e)` para cada carácter activo con peso positivo, donde `e` representa los pasos extra y `k` la concavidad. La inaptitud se interpreta por separado del largo en pasos. Sankoff y pesos implícitos requieren árboles binarios en el segundo módulo y se utilizan en búsquedas separadas. Para conservar los costos y ajustes personalizados, guarda el proyecto JSON junto con las exportaciones de resultados.


## Interpretación de los puntajes

En la parsimonia de pesos fijos, una politomía se puntúa con todos sus descendientes directos a la vez. Para caracteres no ordenados se cuentan los conjuntos hijos compatibles con cada estado y se conservan los estados de máxima frecuencia. Para los ordenados se usan los dos extremos centrales de la lista ordenada de límites de los intervalos hijos. Así se evita que el orden de las ramas imponga una resolución binaria arbitraria. El control con Sankoff reproduce esta misma convención.

En *Arackar*, los 96 árboles analizados se puntúan con los 24 caracteres ordenados del proyecto integrado. El `ccode` del archivo original difiere. El consenso estricto final queda fuera del análisis. En *Pelagornis*, el [árbol depositado](examples/Pelagornis_Musser/FUENTE.md) `MorphWWilaru` obtiene 2.853 pasos con el tratamiento corregido de las politomías. Los tres árboles de la búsqueda local sin restricciones tienen 2.850 pasos. Los 2.928 pasos informados para otra búsqueda en PAUP incluyen una restricción topológica.

La convención de intervalos cerrados de Wagner interpreta `[02]` como todos los estados de 0 a 2. El control `node tools/auditar.cjs` detecta 13 celdas ordenadas con estados intermedios omitidos en cinco matrices. Interpretarlas como conjuntos discretos puede cambiar la longitud. La [lista de códigos sin definición](ESTADOS_260.tsv) documenta por separado los estados observados cuyo significado no consta en las etiquetas disponibles.

El cálculo Mk/Mkv compara árboles ya obtenidos. Ajusta un único parámetro de longitud compartido por las ramas. Una raíz artificial de dos ramas divide esa longitud entre ambas. Mkv condiciona el cálculo a patrones variables y descuenta los patrones constantes compatibles con datos ambiguos. Estos puntajes no equivalen a optimizar una longitud independiente por rama.
