# PaleoColor CL · Fauna prehistórica de Chile
## Departamento de Ingeniería Informática, USACH

Versión 99. La aplicación detecta el QR, usa las cuatro marcas negras para alinear la hoja,
recorta el dibujo coloreado y aplica esa captura a una animación 2D.

## Ejecutar

```bash
python -m http.server 8000
```

Abre la carpeta mediante `http://localhost:8000` o sírvela por HTTPS.

Aplicación de realidad aumentada para colorear: se imprime una hoja, se pinta, y la cámara
levanta los colores reales del papel y anima el dibujo. **No está atada a ningún personaje**:
cada uno vive en su propio archivo y el QR dice cuál cargar.

Paleta institucional: teal `#00A499`, naranjo `#EA7600`, pizarra `#394049`. El teal del logo
mide `#00A79A`; la diferencia con el token institucional es ΔE 1,68, o sea imperceptible.

## La portada

Las siluetas de la portada **no son una imagen**: se dibujan desde los propios manifiestos, los
mismos que usa el visor (`js/cover.js`). Si mañana se agrega o se saca una especie, la portada
se entera sola: no hay ningún PNG que actualizar a mano ni que pueda quedar desincronizado del
elenco.

Los altos se normalizan a propósito: el Atacamatitan medía 8 m y el Chilesaurus 3, así que a
escala real uno sería una mancha.

## Cuando se mueve el teléfono

Reporte de campo: *"la gente mueve mucho el celu y por eso se desconfigura la imagen"*. Era
cierto y el culpable era `markerHoldMs: 900`.

Las marcas dicen **dónde** está la hoja. Al perderlas, el tracker sostenía la última pose
**900 ms**. Eso existe para no parpadear, pero mirando el número que ya estaba escrito en el
propio código —*"mostrar la hoja a la cámara con la mano da 40-60 px de página entre
exploraciones"*, o sea ~600 px de página por segundo—:

| sostén | la hoja se corre | del marco (880 px) |
|---|---|---|
| 33 ms (1 frame) | 20 px | 2% |
| 220 ms | 132 px | 15% |
| **900 ms** | **540 px** | **61%** |

A 900 ms el bicho se quedaba dibujado **medio marco fuera de su hoja**. El sostén está para
cubrir un frame perdido, no para navegar a ciegas.

Ahora `markerHoldMs: 220`, y además **el personaje se desvanece con la edad de la pose**: mejor
que no aparezca a que aparezca corrido. La tarjeta de datos no se desvanece —es texto en
pantalla, no está pegada a la hoja—.

**El desvanecido necesita una gracia y eso no es opcional**: el tracker explora cada
`detectionIntervalMs` (55 ms), así que con la hoja **perfectamente quieta** la pose siempre
tiene entre 0 y 55 ms de edad. Midiendo desde 0, el bicho parpadeaba estando todo bien —salía
al 34%—. La gracia son 2 cadencias (110 ms) y desde ahí desvanece en 110 más.

## Móvil

El visor es móvil por definición (cámara a pantalla completa). Las otras dos y la portada se
midieron a **320, 360, 375, 390, 412 y 430 px**. Lo que estaba roto:

- **El logotipo de la portada** usaba `clamp(2rem, 11vw, 2.7rem)`, y `vw` **no descuenta los
  84 px de padding** del gate y la tarjeta: a 320 px se salía por 17 px y a 360 por 4. Ahora se
  calcula contra el ancho **real de la caja**: `calc((100vw - 84px) * 0.132)`. Medido con la
  fuente de verdad, cabe en los seis anchos.
- **El preview del editor** estaba clavado en **380 px**: en un celular de 360 se salía por 20.
  Ahora lo manda el contenedor.
- **Los filtros** tenían el título con `min-width: 96px` al lado de los chips: a 360 px los
  chips se quedaban con 214 y se apilaban de a uno. Bajo 560 px el título va **arriba**.

Verificado: las **15 especies sin un solo píxel de recorte** a 320×568, 360×640 y 390×844.

## Por qué tres aplicaciones y no una

Porque **cargan vendors distintos y no comparten ninguno**, y eso se mide:

| | módulos | vendor | peso JS |
|---|---|---|---|
| `index.html` (visor) | 15 | **jsQR**, decodificador, 256 KB | 384 KB |
| `plantillas.html` | 6 | **qrcode**, codificador, 56 KB | 89 KB |
| `textos.html` | 9 | ninguno | 50 KB |

El visor **lee** QR; plantillas los **escribe**. Son dos librerías sin nada en común. Juntarlas
haría que el celular del niño se baje los 56 KB del codificador que nunca usa, y la página de
imprimir los 256 KB de jsQR que tampoco: **440 KB siempre, en vez de 384 o 89 según lo que
estés haciendo**. Y `textos.html` es herramienta de autor: no va delante de un niño.

Lo que sí estaba mal era el CSS: plantillas y textos tenían **10 selectores idénticos copiados
en los dos archivos**. Son 0,6 KB —el problema nunca fue el peso, era editarlos a la par— y
ahora viven en `shell.css`. El visor no la usa y es correcto: comparte sólo 3 selectores con
ellas porque es otra cosa (cámara a pantalla completa, fondo oscuro, sin scroll).

## Las tres aplicaciones

- `index.html` — **portada y visor**. Lee el QR, reconoce al personaje por su id y anima el dibujo pintado.
- `textos.html` — **editor de textos**. Elegís la especie y editás qué se cuenta: la
  pronunciación, el grupo, el tamaño, la edad, la onomatopeya y los datos, con preview en vivo.
- `plantillas.html` — lista los personajes instalados y genera cada hoja al vuelo.


## El número: orden alfabético

Las 50 van numeradas **de la A a la Z**, sin acentos ni mayúsculas en la comparación (la Ñ y la
Á no pueden mandar al fondo).

Se probó numerarlas por **orden cronológico** —el número como línea de tiempo— y se descartó.
Con 50 hojas impresas sobre una mesa, lo que uno hace es **buscar una por su nombre**, y para
eso el orden alfabético es el único que sirve. La edad ya está en la franja de cada ficha
("72 Ma"), así que el número no tenía que repetirla.

## Sólo dos filtros

`plantillas.html` filtra por **¿dónde vivía?** (3 chips) y **¿cuándo?** (5 chips), y nada más.

Había un tercero, **¿qué era?**, con **29 chips** — y **17 de ellos filtraban una sola
especie**. Eso no es un filtro, es una lista con botones ocupando media pantalla. El buscador
ya lo hace mejor: "plesio" da 3, "mosasaurio" da 1.

## Las 50 especies

Ya no es sólo Mesozoico: hay megalodón, tigre dientes de sable, perezosos gigantes, pingüinos,
delfines, gliptodontes y un Odobenocetops. Cinco épocas —Cretácico, Jurásico, Paleógeno,
Neógeno, Cuaternario— y 20 grupos.

**Los cuatro icnotaxones van como animales.** `Grallator`, `Brontopodus`,
`Camptosaurichnus fasolae` y `Parabrontopodus frenkii` son nombres de **huellas fósiles**, no
de animales: nadie encontró nunca un Grallator, encontraron sus pisadas. Pero **el dibujo es
el animal que las dejó**, y el rig lo confirma (tienen ojo, apéndices y están de perfil). Así
que caminan como cualquiera, y **el dato es justamente ese**: de ellos sólo conocemos las
pisadas.

**Los cuatro tienen ficha verificada, y el dato es justamente que son huellas.**

*Grallator*: nombre de huella desde **1858** y en todo este tiempo **nadie encontró el
esqueleto**. Quien lo bautizó, **Edward Hitchcock**, creyó que eran de **aves gigantes** —de ahí
«el que camina en zancos»—; se equivocó **a medias**, porque las aves son dinosaurios. Está en
EE.UU., Canadá, Europa, Australia, China **y Chile** (Baños del Flaco, Chacarilla, Cerro La
Isla), y abarca **90 millones de años**: no es *un* dinosaurio, es una **forma de pisada** que
dejaron varias especies.

*Brontopodus* («patas de trueno»): saurópodo de **paso ancho**, bautizado por **Farlow et al.
(1989)** con huellas de Texas; en Australia las hay de **110 cm**. Su contraste con el
*Parabrontopodus* chileno —que pisa **casi en una línea**— es literalmente lo que separa a los
dos icnogéneros, y «para-» significa «casi».

Los dos chilenos: **Termas del Flaco, Región de O'Higgins,
Formación Baños del Flaco, Jurásico Superior (Titoniano)**. Las encontró **Diego Marques en
1968** en la ladera de un cerro; las describieron **Casamiquela y Fasola**. A
*Parabrontopodus frenkii* primero lo llamaron *Iguanodonichnus* creyéndolo ornitópodo, y al
mirar mejor resultó **saurópodo de cadera estrecha**. De *Camptosaurichnus* todavía se discute
si fue ornitópodo o terópodo. Fuentes: Casamiquela & Fasola (1968); Moreno & Rubilar (1997);
Moreno & Benton (2005); Rubilar-Rogers, *Registro de dinosaurios en Chile* (MNHN).

**Las 50 tienen ficha verificada: 301 datos, 577 palabras destacadas.** Nada se escribió de
memoria. Buscar en vez de recordar pilló, sólo en esta tanda:

- *Chilecebus* estaba en el **Paleógeno** y es del **Mioceno** (~20 Ma).
- *P. calderensis* lo tenía como **cetáceo** y es **Pygoscelis calderensis**, un **pingüino**
  descrito en Caldera.
- *Gondwananectes* se publicó en **marzo de 2026**, posterior al corte de conocimiento del
  modelo: sin buscar se habría inventado entero.
- *Burkesuchus* estaba en el **agua** y era **terrestre**.

Fuentes de esta tanda: Püschel et al. (2025, *Proc. R. Soc. B*) para Yeutherium; Flynn et al.
(1995) y el estudio de 2019 en *Science Advances* para Chilecebus; Acosta Hospitaleche, Chávez
& Fritis (2006, *Andean Geology*) para Pygoscelis calderensis; Stucchi (2002) para Spheniscus
urbinai; de Muizon et al. para Thalassocnus y Odobenocetops; Casamiquela & Fasola (1968),
Moreno & Rubilar (1997) y Moreno & Benton (2005) para las icnitas; Hitchcock (1858) para
Grallator; Farlow, Pittman & Hawthorne (1989) para Brontopodus. Además Museo Paleontológico de
Caldera, MNHN, INACH, Universidad de Chile, CONAF y Red Paleontológica U. de Chile.

## Las 15 primeras

Ya no son sólo dinosaurios: hay plesiosaurios, un mosasaurio, un ictiosaurio, un pterosaurio,
un cocodrilo, un ave y dos mamíferos. Cada una lleva su **número** (va en la hoja, en un disco
naranjo, y en el listado) y su **hábitat**.

## El linter de símbolos

`sellar_version.py` verifica dos cosas y las dos por una razón:

1. **Todos los imports sellados con la misma versión.** Un `app.js` nuevo con módulos de la
   caché del navegador es un Frankenstein silencioso.
2. **Ningún símbolo en mayúscula usado sin importar ni declarar.** El cruce de imports sólo
   comprueba que lo importado exista; no pilla lo contrario. Pasó de verdad: `HABITAT_LABEL`
   se usaba en `facts.js` sin importar y **sólo reventaba al ejecutar esa rama**, no al cargar
   el módulo. Verificado quitando el import a propósito: lo detecta.

## Filtros y buscador

Pensados para un niño de 8 años, no para un taxónomo: primero **¿dónde vivía?** (que es lo que
se ve y se escucha), después **¿qué era?**, después **¿cuándo?**.

- Los chips muestran **cuántos hay en cada uno, recontando con los otros filtros puestos**, y
  se ponen grises los que dejarían la lista vacía. Un filtro que no lleva a nada es una trampa.
- El buscador va **sin acentos ni mayúsculas y en las dos direcciones**. Esto último importa:
  un niño escribe *"estegouros"* y el bicho se llama *Stegouros*. La subcadena falla justo al
  revés de lo que uno espera, porque lo escrito **contiene** al nombre. Se compara palabra por
  palabra en ambos sentidos. Medido: `estegouros` → 1, `plesio` → 3, `12` → 1, `zzz` → 0 con
  aviso.

## Ambiente por hábitat

El hábitat no es una etiqueta: **se escucha**. Un niño no lee "plesiosaurio marino"; escucha el
mar y ya sabe. Sintetizado en `js/ambient.js`, cero bytes de audio:

| | sonido |
|---|---|
| `tierra` | rumor volcánico grave, ruido rosa muy filtrado con vaivén lento |
| `aire` | viento: la banda del filtro se mueve en ráfagas |
| `agua` | bajo el mar, muy grave, **más burbujas** cada ~1,7 s |

Es **ruido rosa**, no blanco: el blanco suena a estática, el rosa suena a naturaleza. Y el
vaivén del filtro es lo que lo separa de un zumbido — el viento racha, el mar respira. Arranca
y para con el personaje, a volumen bajo para no tapar el gruñido.

## Animaciones nuevas: nada y vuela

Nadar y volar **no dan pasos**: no hay suelo que golpear, así que no suenan pisadas ni hay
salto. `nada` lleva `bounce` bajo a propósito —en el agua nada rebota— y `vuela` lo lleva alto.

## El dibujo impreso no se tapa: se aclara

Un velo del color del papel, semitransparente, sobre la silueta. El dibujo impreso **sigue
viéndose, apagado**, y el animado va nítido encima. Lo de atrás no es una figura ajena: es el
dibujo del niño con sus colores, un poco más claro.

Medido restando la escena con velo menos la escena sin velo: toca **2 826 px** —el trazo
impreso— y los sube de **135 a 182 de luminancia**, o sea los aclara un **35%**.

**Se probaron siete formas de TAPARLO y todas fallaron:**

1. **Papel camuflado con grano** sobre la silueta: muestreaba el color **fuera** del marco y con
   la hoja inclinada esa muestra caía en la mesa. En terreno salió 25 tonos más oscuro, con
   desviación 29 donde el papel tenía 7,6.
2. **Sombra translúcida** al 22%: una sombra oscurece, no tapa. Dejaba el trazo negro visible y
   encima oscurecía el resto — **284%** de píxeles oscuros contra el dibujo sin tapar.
3. **Gris opaco** sobre la silueta: tapaba, pero **tenía forma de bicho** y se leía como un
   segundo dinosaurio quieto mientras el de verdad paseaba.
4. **Silueta agrandada**: dilatando ±55 px el parecido sigue en **IoU 0,54**. Es un dinosaurio
   gordo, no otra cosa.
5. **Agujero rasgado**: resolvía la forma, pero era un boquete que llamaba más la atención que el
   dibujo que venía a tapar.
6. **Papel roto con solapas**, copiando la referencia real: bonito de explicar, feo en pantalla.
7. **Relleno entre las cuatro marcas**: medía perfecto —salto 0 en cuatro luces— pero tapa media
   hoja.

El problema de fondo: **taparlo bien exige acertarle al papel**, y el papel cambia con la luz, el
ángulo y la cámara. Un velo **multiplica** lo que haya debajo, así que aclara igual sea cual sea
el papel: no tiene que acertarle a nada.

**El velo va engordado 6 px, y eso no es cosmético**: el personaje **crece hasta un 124% mientras
se anima** —las patas al balancearse, el rebote— y llega a medir el **195%** de su dibujo
impreso. Con un velo del tamaño exacto de la silueta, cada movimiento dejaría asomar trazo sin
aclarar. La dilatación se hace **uniendo copias desplazadas** en un lienzo aparte: hacerlo con
`destination-in` no engorda, hace la **intersección**, o sea erosiona.


## La ✕ y la edad

Las dos van arriba a la derecha y se pisaban. Medido **comparando la tarjeta con la ✕ contra la
misma sin ella** —los píxeles que cambian son la ✕, y si tapaba texto ese texto desaparece—:
tapaba **84 px de texto en el primer dato y 220 en el segundo**. Ahora la franja le reserva sus
46 px y el significado se acorta igual. Quedan **4 px**, que son el antialiasing del borde.

Vale la pena el método: adivinar el color del círculo daba resultados contradictorios (una
medición decía 76 px pisados, otra 0) porque confundía el fondo de la tarjeta con el círculo y
la zona tocable de 48 px con el dibujo de 34. Dibujar dos veces y restar no se equivoca.

## El saurópodo que aparecía "por defecto"

No había ningún personaje por defecto. Era **el anterior, pegado**.

**Las 4 marcas negras son idénticas en las 50 hojas**: sólo el QR distingue una de otra. Al
cambiar de hoja, las marcas se encuentran al instante y el QR nuevo tarda —necesita foco, luz,
un frame nítido—. Durante ese hueco `isQrVisible` seguía diciendo que sí, porque sostiene el QR
**1,2 s**, y `render()` dibujaba el personaje anterior sobre la hoja nueva. Los saurópodos son
4 de 50 (8%) pero llenan la hoja: son los que más se notan.

Ahora el tracker mide **cuánto saltó el QR entre dos lecturas**. Si salta más de
`maxQrJumpPage` (100 px de página, cuando el QR mide 240 impreso) no es la misma hoja movida:
es otra. Se suelta el personaje y se espera a leer el QR nuevo.

La escala sale del **propio QR**: en ese punto todavía no hay homografía —se calcula después,
con las marcas— así que no sirve `localScale`, pero se sabe cuánto mide el QR impreso y cuánto
en el video. Verificado: cambio de hoja → `sheetChanged = true` (salto de 734 px de página);
la misma hoja movida 12 px → `false`.

## La tarjeta no se va con el QR

La tarjeta de datos **es texto en pantalla, no está pegada a la hoja**. Si el QR se pierde un
segundo —una sombra, un parpadeo, mover el teléfono— el dato que el niño está leyendo **no
tiene por qué desaparecerle en la cara**.

`render()` se salía antes con `if (!pose) return`, así que la tarjeta moría por tres razones
que no tenían nada que ver con ella: perder el QR, apagar la animación, o no tener colores
capturados todavía. El comentario del código ya decía *"la tarjeta NO se desvanece: es texto en
pantalla"* — y se borraba igual.

Ahora el personaje y la tarjeta se dibujan por separado. La tarjeta se va **sólo por decisión
de alguien**:

- el niño toca la **✕**
- aparece **otro QR**: es otro bicho y sus datos son otros
- todavía no hay personaje

Se guarda la **última pose buena** (`lastPose`) para saber dónde ponerla mientras el QR no
esté. Verificado: **29 815 px pintados, idénticos con y sin QR**, y con `pose = null` tampoco
revienta.

## El paseo arranca y termina en casa

El personaje sale de su dibujo impreso, pasea y **vuelve**. `x` va de 0 a ±1 y de vuelta a 0.

Antes iba de **-1 a +1**: el bicho pasaba por encima de su propio dibujo **un instante**.
Medido renderizando: estaba sobre su sitio el **5% del ciclo**. El otro 95% se veía el hueco de
papel donde estaba tu dinosaurio y una copia caminando al lado — y eso **no se lee como "mi
dibujo cobró vida", se lee como "se corrió el dibujo"**.

Y al apuntar la cámara se cae en un momento cualquiera del ciclo, así que lo más probable era
que el bicho apareciera **ya corrido**, sin haber visto nunca el instante en que coincidía con
su dibujo. Ahora está sobre su sitio el **15-30% del ciclo** y sigue paseándose 52-93 px.

El parche del papel **nunca se movió** —usa sólo la pose, que está clavada a la hoja— y eso se
comprobó aislándolo: x[103..415] en los cuatro frames del ciclo. El problema no era el parche,
era de dónde arrancaba el bicho.

## Abajo no va nada más que la tarjeta

Apilados, la tarjeta (275 px), el toast (40), el panel de Animación ON/OFF (62), los botones
*Plantilla* y *Cómo funciona* (44) y sus márgenes (30) ocupaban **451 px de 640 = el 70% de la
pantalla**. Y el toast se dibujaba a 116 px del fondo, o sea **justo encima de la tarjeta**:
por eso "Pintura actualizada" tapaba el texto del dato en las fotos de terreno.

Abajo se quedó **sólo lo que se usa apuntando la cámara**: la tarjeta y su botón. El resto se
fue al **menú de la barra**, que ya existía y tenía espacio:

- **Animación ON/OFF** es un control de depuración con nombre de función. Ningún niño va a
  apagar la animación, y ocupaba 62 px permanentes.
- **Plantilla** te lleva a otra página. Nadie navega mientras apunta la cámara.
- **Cómo funciona** se lee una vez, no cincuenta.

El toast se fue **arriba**, bajo la barra. Y la tarjeta ganó 76 px al fondo, porque los 96 que
reservaba eran para los controles que ya no están.

Resultado: **de 70% a 43%** de la pantalla, y **2,7% con la tarjeta oculta**.

## Datos en realidad aumentada

Los datos de cada especie **no van impresos**: la hoja se queda con el dibujo, el QR y las
marcas. Los datos aparecen en pantalla, junto al dibujo, y siguen a la hoja cuando se mueve
el teléfono.

Van en el manifiesto del personaje:

```json
"facts": {
  "pronunciation": "es·te·GOU·ros  e·len·GA·sen",
  "meaning": "«cola con techo»",
  "items": [{ "label": "¿Dónde vivió?", "text": "..." }]
}
```

Decisiones, y por qué:

- **Franja de identidad, siempre visible**: grupo (con una huella), edad, y el **tamaño
  comparado contra la silueta de un niño de 1,3 m**. "8 metros" no le dice nada a nadie; al
  lado de un niño, sí. El grupo, el tamaño y la edad no son un dato más que haya que esperar
  siete segundos a que salga: son quién es el bicho.
- **Un icono por dato**, deducido de la etiqueta (`iconFor`): pin para el lugar, reloj de
  arena para la edad, regla para el tamaño, hueso para el nombre, estrella para los hitos,
  huella para el resto. Van en `js/icons.js`, dibujados con paths: una fuente de iconos son
  40 KB para usar seis glifos, y el paquete es offline.
- **Palabras destacadas.** En el texto del manifiesto, `**así**` se pinta en **negrita y teal**.
  No alcanza con partir por espacios y medir la línea entera: cada palabra puede tener su
  propia tipografía, así que el ancho se mide palabra por palabra con la fuente que le toca
  (`layout()` en `js/facts.js`).
- **Cuerpo de 17 px, interlínea 23.** Antes era 14: ilegible para un niño a un brazo de
  distancia. La etiqueta va en naranjo a 15 px, el nombre a 18.
- **La tarjeta se dibuja derecha, no rotada con la hoja.** Un texto que gira con el papel es
  ilegible en cuanto la hoja se inclina, y el punto es que un niño lo lea.
- **Los datos NO avanzan solos: los pasa el niño tocando la pantalla.** Iban de a uno cada 7 s
  y era muy rápido —un niño de 8 años no alcanza a leer 3 líneas y mirar al bicho a la vez, y
  si se pierde uno no puede volver—. La tarjeta dice **DIME MÁS ▸** y al último **VOLVER AL
  PRIMERO ▸**. Los puntitos muestran cuántos hay y en cuál va.
- **Los botones son botones**: pastilla teal de **40 px** para *DIME MÁS ▸* y pastilla con
  borde para *OCULTAR ✕*. Antes eran **texto suelto de 11–12 px**, uno de ellos gris claro sobre
  blanco: la zona tocable era enorme pero nada se lo decía al niño.
- **Sólo cuenta el toque SOBRE la tarjeta.** Al principio valía toda la escena y era peor que
  el temporizador: acomodar el agarre pasaba el dato sin querer, y de forma impredecible. La
  tarjeta mide **55–63 mm** según el teléfono; el mínimo recomendado son 9, así que acertarle
  nunca fue el problema.
- **Una ✕ la cierra**, y queda un botón **huella + SUS DATOS** para traerla. La pastilla que
  decía "OCULTAR ✕" medía **5–6 mm de alto** —bajo el mínimo de 9— y encima gastaba una palabra
  en algo que una ✕ dice sola.

  **El dibujo mide 34 px y la zona tocable 48, y no tienen por qué medir lo mismo.** Una ✕ de
  48 se ve como un botón de alarma; una de 34 se ve bien pero un dedo de niño no le acierta. En
  canvas se controlan por separado: **7 mm de dibujo, 10 mm de blanco**.

  No es un **"?"**, y la razón es concreta: la app **ya tiene "Cómo funciona"** abajo, y para un
  niño "?" y "Cómo funciona" son lo mismo — **ayuda**. Este botón no es ayuda, es *"contame de
  ESTE bicho"*. Lleva la **huella**, que es el mismo icono que encabeza la franja de la tarjeta
  (huella + ANQUILOSAURIO · TERRESTRE · 72 Ma), así que el niño ya la tiene asociada a "info del
  animal". Y lleva la palabra, porque un icono solo siempre es una adivinanza.

  Mide **141×52 px**, queda **11 px sobre los controles** sin chocar y tapa **2,7% de la
  pantalla** contra el **35%** de la tarjeta. Antes fue una pastilla plana de texto que competía
  con los controles, y antes de eso un "?" ambiguo.
- **La tarjeta va SIEMPRE abajo y centrada.** Antes se colocaba respecto de la pose —debajo de
  la hoja, o encima si no cabía, o pegada al fondo si tampoco—: tres reglas encadenadas que la
  hacían **saltar de lugar al mover el teléfono**, justo mientras el niño estaba leyendo. Es
  texto en pantalla, no está pegada al papel: no tiene por qué moverse.

  Verificado: con los 7 datos del Stegouros el borde inferior queda clavado en **y=680** aunque
  la tarjeta cambie de alto (275, 227, 204, 250…) — **crece hacia arriba**. Y centrada con 20 px
  de aire en 320, 360, 390 y 430 px de ancho.

  De paso `drawFactCard` **ya no recibe la pose**, y con eso se fue `lastPose` entero, que
  existía sólo para colocarla cuando se perdía el QR.
- **La tarjeta se muestra la primera vez de cada especie y después manda el "?".** Es un punto
  medio con costo medido: que aparezca siempre tapa el **29–38%** de la pantalla justo cuando
  llega la magia —tu dibujo caminando—; que sólo aparezca apretando el "?" deja al niño que
  nunca lo aprieta **sin aprender nada**, y los 91 datos verificados son para lo que existe esta
  app, no un extra. Se muestra una vez para que se descubra, y de ahí decide él.
- Apuntar y tocar **no rompe el seguimiento**: medido con sacudidas de 3 y 6 px, 4/4 marcas.
- **Se evaluó una palabra clave por voz** ("dime más") y **se descartó**: `SpeechRecognition`
  manda el audio a un servidor de Google, o sea **necesita red** —y esta app es offline— y sube
  **voces de niños a un tercero**. Firefox no lo soporta. Y en una sala con veinte niños el
  micrófono agarra todo. Un toque es offline, instantáneo y sin permisos.
- **Se ubica sola**: debajo de la hoja si hay hueco, si no arriba, si no pegada al borde
  inferior sobre los controles. Medido sobre los 5: tarjeta de 319×144 px, a 15 px del dibujo,
  **sin taparlo y sin salirse de la pantalla**.

**Si un dato está malo, hay a quién avisarle.** El pie de cada hoja, la portada, el modal y las
dos herramientas llevan `manuel.villalobos@usach.cl` (`CONTACT` en `js/credits.js`, un solo
lugar). No es adorno: los 91 datos están verificados, pero la paleontología se mueve
—Gondwananectes se publicó en 2026 y cambió lo que se sabía— y un dato viejo impreso en una
hoja que se lleva un niño no tiene vuelta atrás si nadie sabe dónde reclamar.

El pie de la hoja va en **dos columnas** (logo a la izquierda, cita a la derecha, contacto
abajo) porque el espacio es de **155 px y no se negocia**: las marcas inferiores terminan en
y=1492 y una impresora no imprime los últimos ~10 mm (57 px). Apilado, la última tinta caía en
**y=1701** de una hoja de 1704 y se recortaba en el borde del papel. Ahora cae en **y=1616**,
con 88 px de margen.

**OJO: 31 de las 50 fichas NO están verificadas.**

Las 19 primeras (los 15 mesozoicos chilenos y los 4 icnotaxones) salieron de búsquedas en
fuente primaria, una por una. Las otras 31 aparecieron ya escritas y **no pasaron por esa
verificación**. Son específicas y verosímiles —y en el único muestreo hecho, *Acrophoca* dio
correcto en yacimiento («Cerro Ballena, Caldera») y en apodo («la foca cisne»)— pero **eso no
es haberlas verificado**.

Esto importa porque van impresas con el logo del DIINF y un correo de contacto. Hasta que se
verifiquen, la lista de las que **sí** están respaldadas es: Stegouros, Chilesaurus, Gonkoken,
Arackar, Atacamatitan, Aristonectes, Gondwananectes, Wunyelfia, Kaikaifilu, Myobradypterygius,
Burkesuchus, Domeykodactylus, Neogaeornis, Magallanodon, Orretherium, Grallator, Brontopodus,
Camptosaurichnus y Parabrontopodus.

**Los datos son contenido, no código.** Nada se escribió
de memoria: buscar en vez de recordar pilló que *Gondwananectes osvaldoi* se publicó en **marzo
de 2026** (posterior a mi corte de conocimiento) y que es del **Jurásico**, no del Cretácico
como yo había supuesto; y que **Burkesuchus era terrestre**, no acuático, lo que le cambiaba
el ambiente que suena de fondo.

Fuentes: Soto-Acuña et al. (2021, *Nature*) para
Stegouros; Alarcón-Muñoz et al. (2023, *Science Advances*) para Gonkoken; Novas et al. (2015,
*Nature*) para Chilesaurus; Rubilar-Rogers et al. (2021, *Cretaceous Research*) para Arackar;
Kellner et al. (2011) para Atacamatitan; Otero et al. (2014) para Aristonectes; Otero &
Soto-Acuña (2021, *Cretaceous Research*) para Wunyelfia; Otero et al. (2016, *Cretaceous
Research*) para Kaikaifilu; Otero et al. (2026, *Papers in Palaeontology*) para Gondwananectes;
Pardo-Pérez et al. (2024, *Journal of Vertebrate Paleontology*) para Myobradypterygius
(«Fiona»); Novas et al. (2021, *Scientific Reports*) para Burkesuchus; Martill et al. (2000)
para Domeykodactylus; Lambrecht (1929) y Olson (1992) para Neogaeornis; Goin et al. (2020) para
Magallanodon; Martinelli et al. (2021, *Scientific Reports*) para Orretherium. Además INACH,
Universidad de Chile, MNHN, CONICET, UMAG y Servicio Nacional del Patrimonio Cultural.

## El marco es obligatorio en renderSheet

`renderSheet()` **no tiene default de marco, y es a propósito**. Lo tenía (`"vertical"`) y
`plantillas.js` no se lo pasaba: imprimía **todas** las hojas con el dibujo en el rect vertical
mientras la app muestreaba el rect que declara el manifiesto. Nunca calzaban, y nada avisaba
porque el default hacía que la llamada pareciera correcta.

Verificado sobre los 6 personajes: la tinta del dibujo cae **100% dentro del rect declarado**,
0 px fuera.

## Cuando la hoja no calza con el personaje

`texture.capture()` devuelve `inkRatio`: cuánta tinta hay dentro de la silueta. Si el dibujo
impreso está donde el manifiesto dice, hay trazo (**14,6%** medido); si el marco del manifiesto
no coincide con la hoja impresa se muestrea papel en blanco (**0,0%**) y antes se veía un
fantasma blanco sin que nada avisara. Bajo 3% la app lo dice en pantalla.

Pasa al cambiar el `frame` de un personaje sin reimprimir su hoja.

## El personaje no se sale del marco

`characterHeightInFrame: 1` hace que el personaje ocupe exactamente el lugar del dibujo
impreso. Entonces **todo efecto que lo agrande o lo desplace tiene que caber en el margen que
deja el dibujo dentro de la textura**, que es lo único que sobra:

- el desplazamiento al caminar se acota a `(anchoDelMarco − anchoDelDibujo) / 2`;
- el salto y el brinco de celebración se acotan al margen de arriba;
- la inclinación del giro y el ensanche del squash se escalan por el margen que quede: si el
  dibujo llena el marco, no se aplican;
- el globo de diálogo se acota a la pantalla.

Medido sobre los 6 personajes, ciclo completo, 12 frames cada uno: **0 px tocando el borde**.

## Rig automático

`tools/` no lo hace: lo hace el editor al soltar el dibujo. El pipeline es:

1. encajar el dibujo en el marco que le calce por aspecto;
2. **silueta** por relleno desde el exterior, **cerrando el contorno si hace falta**. Los
   dibujos con pelo lo tienen interrumpido y el relleno se escapa **hacia adentro**: la
   "silueta" queda siendo sólo los trazos. Medido: el Magallanodon daba una silueta del **14%
   de su caja** y el Orretherium del **8%**, cuando un bicho macizo ronda 40–60%. Con eso el
   grosor máximo del cuerpo salía 36 px en vez de ~100, el radio de apertura elegido era 18 en
   vez de 60, y el reparto era basura: **cinco "cabezas" y ninguna pata**. Se busca el cierre
   **mínimo** que sella (4 px al Magallanodon, 1 al Orretherium); los que ya cierran no se tocan.
   El test de fuga sólo miraba el caso contrario —que la silueta se comiera la imagen— y la
   fuga hacia adentro nunca se buscó;
3. **cuerpo** por apertura morfológica. El radio no se elige a dedo: se barre todo el rango y
   gana el que deja el cuerpo en una sola pieza y separa más apéndices. Lo que sobra son los
   apéndices, uno por componente;
4. **qué extremo es la cabeza**: por la pupila. El ojo es tinta **rellena** y los trazos miden
   ~1 px, así que erosionando la tinta sólo sobrevive el ojo. Medido: **5 de 5** aciertos sobre
   dinosaurios reales, contra 2 de 5 buscando agujeros (los osteodermos del anquilosaurio y las
   escamas del hadrosaurio son agujeros y engañan);
5. **clasificar** cada apéndice por su dirección de salida desde el punto de pegado: hacia
   abajo es pata, hacia el lado de la cabeza es cabeza, al otro lado es cola;
6. **pivote**: donde el apéndice se pega al cuerpo;
7. **primitiva**: pata → `pendulo` en fases alternadas, cola → `arrastre`, cuello largo →
   `arrastre`, cabeza corta → `cabeceo`, cuerpo → `respira` y ancla.

Sobre un chibi de frente esto **no funciona** (es un blob de 70% cabeza con protuberancias:
10 extremos de esqueleto y 22 ramificaciones donde debería haber 5). Funciona sobre perfiles.

### Qué tan bien sale

El clasificador usa la **pupila** como referencia de dónde está la cabeza, no el centroide del
cuerpo: en un bicho rechoncho el centroide se corre a un extremo y todo queda del mismo lado
—en el Magallanodon caía en x=551 con el ojo en x=202 y salían **cinco "cabezas" y ninguna
pata"**—. Y una pata se reconoce por **tocar el suelo Y bajar** desde donde se pega: sólo el
ángulo falla en bichos rechonchos, y sólo el suelo falla cuando algo que no es pata cuelga más
abajo (la maza del Stegouros pasaba a ser "el suelo").

Con eso, **Gonkoken, Arackar, Atacamatitan y Burkesuchus salen anatómicamente correctos**
(4 patas, 1 cola, 1 cabeza), y Chilesaurus bípedo y Neogaeornis con 2 patas. **Stegouros,
Kaikaifilu, Magallanodon y Orretherium siguen mal** y hay que corregirlos a mano en el JSON.


La partición siempre es válida (0 px sin máscara, 0 solapados) y el extremo de la cabeza
siempre acierta. El **número de partes** no siempre coincide con la anatomía:

| | patas | colas | cabeza |
|---|---|---|---|
| Gonkoken (hadrosaurio) | 4 ✅ | 1 ✅ | 1 ✅ |
| Atacamatitan (saurópodo) | 3 ❌ | 1 ✅ | 1 ✅ |
| Stegouros (anquilosaurio) | 4 ✅ | 4 ❌ | 0 ❌ |
| Arackar (saurópodo) | 6 ❌ | 1 ✅ | 0 ❌ |
| Chilesaurus (terópodo) | 4 ❌ | 1 ✅ | 0 ❌ |

Las patas que se cruzan en el dibujo salen pegadas o partidas, la maza del anquilosaurio se
parte en sus lóbulos, y una cabeza pegada al cuerpo se traga con el cuerpo. **El automático
propone; el editor corrige.** Sale un rig funcional sin tocar nada, y arreglar una o dos partes
es más rápido que dibujar siete.

## Partes propias y animaciones

Un personaje declara **sus** partes. El animador no conoce ningún nombre: recorre la lista y
aplica a cada parte la primitiva que pidió. Forzar un titanosaurio a `leftArm`/`rightArm` no
tenía sentido: un anquilosaurio tiene maza en la cola y un saurópodo tiene cuello.

```json
"animation": "camina",
"parts": [
  { "id":"maza-cola", "mask":"...", "pivot":[210,159], "motion":"arrastre", "amount":0.16, "z":0 },
  { "id":"cuerpo",    "mask":"...", "pivot":[377,214], "motion":"respira",  "amount":0.012, "z":6, "anchor":true }
]
```

Primitivas (`js/rig.js`): `fija`, `pendulo` (patas), `arrastre` (colas, cuellos: sigue con
retardo, a media frecuencia del paso), `cabeceo` (cabezas), `respira` (torsos), `saluda`.
`z` es el orden de dibujo y `anchor` marca la parte alrededor de la que gira el cuerpo.

Animaciones, se elige por personaje:

| | recorre | gira | ruge |
|---|---|---|---|
| `parada` | no | no | 1 por ciclo |
| `camina` | sí | sí, espejándose | 2 por ciclo |
| `desfile` | sí | no (un saurópodo de 8 m no pivotea) | 2 por ciclo |
| `alzada` | sí | no | 2 por ciclo, y **se alza uno de cada 3** |
| `correteo` | sí, a tirones | sí | 2 por ciclo |

**`correteo`** es para los mamíferos chicos, y no es `desfile` con otro nombre. Un coipo no
desfila:

| | pasos/s | corre | parado | rebote |
|---|---|---|---|---|
| `correteo` | **5,6** | 40% | **46%** | 0,45 |
| `desfile` | 1,3 | 72% | 28% | 1 |

Un roedor grande da ~4,5 pasos/s y una zarigüeya ~5; un hadrosaurio 1,2 y un saurópodo 0,5.
Con `desfile`, el Magallanodon **caminaba como un hadrosaurio de 4 metros**. Y hace algo que un
saurópodo no: corre un tramo corto, **frena, husmea** y sale disparado — por eso los segmentos
de carrera son cortos y los de pausa largos, al revés que en un desfile. El rebote va bajo
porque van pegados al suelo.

**`alzada`** es para los saurópodos: cada tanto se paran sobre las patas traseras a alcanzar
las hojas altas, como el braquiosaurio de Jurassic Park. `rearEvery: 3` = uno de cada tres
ciclos; alzarse en todos deja de ser un momento y pasa a ser un tic.

El cuerpo gira sobre las **patas traseras** (`rear.pivot` en el manifiesto), no sobre su
centro: sobre el centro la mitad delantera sube y la trasera se hunde bajo el suelo. El pivote
se saca de la silueta —el punto donde el cuerpo toca el suelo del lado opuesto a la cabeza— y
no del reparto de patas, porque el auto-rig les erra al conteo: al Atacamatitan le había dado
un pie del medio y sólo se inclinaba en vez de alzarse.

El ángulo se acota buscando por bisección el máximo que cabe, comprobando las **cuatro
esquinas del contenido rotadas** contra los **cuatro bordes** de la pantalla. No alcanza con
mirar el techo: al girar, la esquina trasera alta se va hacia el costado tanto como la
delantera se va hacia arriba, y así se salía por la derecha. Tampoco alcanza con estimar la
subida por el brazo horizontal: una esquina alta tiene además brazo vertical y sube el doble.

Medido: se alza, y **0 px tocando el borde** en los cinco. Si el encuadre no da, se alza menos:
es preferible un alzado corto a uno decapitado.

**El personaje camina POR LA HOJA, no dentro de su marco.** El marco es sólo de dónde se
copiaron los colores; el papel alrededor es suyo. El recorrido se acota únicamente a la
pantalla, con 24 px de aire a cada lado.

Ojo con dos cosas que estuvieron rotas:

- `desfile` tenía un solo segmento `avanza`, sin `waving`. Eso dejaba **mudos** a los tres que
  la usaban: sin rugido y sin globo, porque `speech` sale de `waving`. Ahora va, vuelve y ruge
  en cada punta.
- El recorrido se acotaba al margen del dibujo **dentro** del marco. Con un dibujo que llena
  el marco eso daba 0: marcaba el paso sin avanzar un pixel. Lo mismo el salto, que se acotaba
  al margen interno de la textura.

Medido sobre los 5: **2 rugidos por ciclo, globo con la onomatopeya en las dos puntas del
recorrido, 0 px tocando el borde**.

## Marcos

El dibujo no siempre es vertical. Cada personaje declara su marco en el manifiesto; la
geometría de la hoja (QR y las 4 marcas) no cambia nunca.

| marco | rectángulo en la hoja | textura | para |
|---|---|---|---|
| `vertical` | 600×800 (0.75) | 384×512 | personajes de frente, tipo chibi |
| `apaisado` | 880×490 (1.80) | 704×392 | **de perfil**: dinosaurios, cuadrúpedos |
| `cuadrado` | 760×760 (1.00) | 512×512 | término medio |

Los tres caben dentro del cuadrilátero de las marcas y ninguno toca el QR. El editor elige
el marco solo, comparando el aspecto del dibujo.

Medido sobre dinosaurios reales de perfil: en marco vertical el dibujo ocupa 26–34% de la
textura (el resto es papel en blanco); en apaisado sube a 66–87%.

## Nota sobre el giro

El animador gira al personaje espejándolo (`scale(direction)`). Un personaje **de frente** es
simétrico —Kuromi da IoU 1,000 contra su espejo—, así que espejarlo **no hace nada** y el giro
de la coreografía es invisible. En un personaje **de perfil** (IoU 0,20–0,47) el espejo sí es
darse vuelta. La coreografía caminar → saludar → girar → volver está pensada para el perfil.

## Mascotas DIINF

`tools/dinos_diinf.py` genera la familia de dinosaurios chibi (T-Rex, Estegosaurio,
Triceratops, Anquilosaurio, Braquiosaurio) y la deja en `assets/characters/`. Comparten el
plan corporal que exige el rig: de frente, bípedos, cabezones, marco `vertical`. Editar el
archivo y volver a correrlo para ajustarlos o agregar especies.

```bash
python tools/dinos_diinf.py
```

## Agregar un personaje

1. Abrí `editor.html` y soltá el dibujo (trazo cerrado, sobre blanco, de frente y bípedo).
2. Ajustá cajas y pivotes mirando el preview.
3. Descargá `<id>.json` a `assets/characters/` y agregá `{"id":"...","name":"..."}` a
   `assets/characters/index.json`.
4. Descargá la plantilla e imprimila al 100%.

El id viaja dentro del QR y admite hasta **9 caracteres** (a–z, 0–9 y guiones). Más largo obliga
al QR a saltar de versión 1 (21×21, 11,43 px por módulo) a versión 2 (25×25, 9,6 px), y eso le
quita alcance a la detección.

## Estructura

- `js/app.js`: cámara, interfaz y ciclo principal.
- `js/tracker.js`: detección del QR y de las marcas, y ajuste de la homografía de la hoja.
- `js/texture.js`: rectificación y captura de colores.
- `js/animation.js`: `CharacterAnimator`. Movimiento, voz y pasos. No sabe de ningún personaje.
- `js/config.js`: geometría, rutas y tolerancias de registro.
- `js/geometry.js`: homografías (DLT normalizado), reproyección y suavizado.
- `js/characters.js`: carga el manifiesto del personaje que pide el QR.
- `js/template.js`: genera la hoja imprimible (compartido por el editor y `plantillas.html`).
- `js/editor.js`: el creador de plantillas.
- `js/credits.js`: logo, marca y cita. **Un solo lugar para cambiarlos.**
- `assets/characters/<id>.json`: un personaje = un archivo (dibujo, silueta, 7 máscaras,
  7 pivotes y la línea del suelo). Las imágenes aceptan ruta relativa o data URL, así que lo
  que exporta el editor se copia y listo.

Las plantillas ya no se guardan como PNG: se generan desde el manifiesto, así no pueden quedar
desincronizadas del rig.
- `js/i18n.js`: traducciones.

## Cómo se registra la hoja

1. **QR.** En frío se barre el frame completo rotando entre 640, 960 y 1920 px de ancho: el
   binarizador de jsQR es sensible a la resolución de forma no monótona, y a 640 se pierde la
   hoja sostenida a distancia normal. Con enganche se busca sólo alrededor de la última
   posición conocida, a 640.
2. **Predicción.** Con la homografía del QR se predice dónde caen las cuatro marcas negras.
3. **Localización.** Cada marca se busca en un recorte del video **a resolución nativa** (con
   el rástrer acotado a 200 px), con umbral de Otsu **local**. El radio de búsqueda es por
   marca: ancho para las que faltan, estrecho para reafinar las ya encontradas. Extrapolar
   sólo desde el QR yerra hasta 3 lados de marca en las inferiores.
4. **Validación de forma, invariante a rotación.** En la imagen el cuadrado impreso es un
   paralelogramo girado, así que **no** se usa el bounding box alineado a los ejes. Se usa:
   área proyectada (`sqrt(área)` contra el lado esperado), **solidez** contra la envolvente
   convexa, y **elongación** desde los momentos centrales. El centro sale con precisión
   subpíxel ponderando por oscuridad.
5. **Ajuste.** La homografía página→video se ajusta **sólo con las 4 marcas**. Las esquinas
   del QR se excluyen a propósito: jsQR las entrega con un sesgo del orden de un módulo
   (~11 px de página) y meterlas en el ajuste degrada el error de 0,8 a 5 px.
6. **Cortafuegos.** Se reproyecta el QR con ese ajuste: un registro correcto da 7–45 px de
   página (el ruido propio de jsQR); haber enganchado algo que no es una marca dispara por
   encima de 58 y la captura se descarta.
7. **Captura.** Si falta una marca, no se captura: se conserva la última textura buena en vez
   de reemplazarla por una mal alineada. La detección se re-sincroniza sobre el mismo frame
   que se va a muestrear, se usa la geometría **sin suavizar** (el suavizado sólo sirve para
   dibujar la animación) y se supermuestrea 2×2. La textura se refresca cada 650 ms mientras
   la hoja esté a la vista, así que se puede seguir pintando y ver el cambio.

## El personaje se anima SOBRE el dibujo, no sobre el QR

La pose sale del cuadrilátero del **marco del personaje**, no del QR, y a escala **1:1**: la
textura se muestreó de ese mismo rectángulo, así que en reposo calza píxel a píxel y parece
que el dibujo se levantó del papel. Antes estaba anclada al centro del QR
(`characterHeightInQr`, `characterYOffsetInQr`): la animación caía en y −19..569 y el dibujo
vive en y 590..1390, o sea **cero solapamiento**, en mitades opuestas de la hoja.

`maskPrintedDrawing()` tapa el dibujo impreso con el color de papel estimado; si no, se ven
el original y la copia a la vez.

Medido sobre los dos rigs: chibi de frente (marco `vertical`, 7 partes) 100% de los píxeles
del personaje sobre el dibujo; cuadrúpedo de perfil (marco `apaisado`, 9 partes) 95-100%.
Lo que sale del marco es la caminata (`walkHalfSpanInFrame`) y el globo de diálogo, a propósito.

## El arranque de la cámara no depende del audio

`startCamera()` **no espera** a `unlockAudio()`. El desbloqueo tiene que ocurrir dentro del
gesto del usuario, y eso se cumple con sólo invocarlo; esperarlo no aporta nada y sí puede
colgar el arranque.

Pasó de verdad: al sacar el wav genérico quedó un `<audio>` sin `src` enchufado al animador, y
`unlockAudio()` hacía `await audioElement.play()` sobre él. **`play()` sobre un elemento sin
fuente deja la promesa pendiente para siempre** en varios navegadores: el botón se quedaba en
"Encendiendo cámara…" y ni siquiera se pedía permiso. El elemento ya no existe, pero el
`await` tampoco: aunque el audio se cuelgue, la cámara arranca igual.

## Voz del personaje

Dos tipos, y lo decide el personaje:

```json
"voice": { "type": "rugido", "f0": 48, "growl": 16, "duration": 1.4, "bubble": "¡GROOOM!" }
"voice": { "type": "voz", "playbackRate": 1.18, "clips": ["../audio/hello.wav"] }
```

**`gruñido`**: sintetizado con WebAudio, **sin un solo byte de audio en el paquete**.

Lo que separa una amenaza de algo tierno es el **contorno del tono**, no el volumen. Medido
sobre la réplica numérica del mismo grafo:

| | contorno | vibrato | aliento | resultado |
|---|---|---|---|---|
| antes | 118 → **68** Hz, se desploma | growl 26 Hz, profundo | áspero | rugido de amenaza |
| ahora | 320 → 366 → 320 Hz, arco | 5–7 Hz, superficial | casi nada | arrullo |

Un tono que se desploma es una advertencia; uno que sube, se sostiene y vuelve es una pregunta.
Para dinosaurios que colorean niños, lo segundo. Además: onda triangular en vez de diente de
sierra (menos armónicos altos), y ataque de 60 ms en vez de 6 (un ataque corto es un golpe).

El f0 sigue saliendo del **tamaño del animal**, pero en registro tierno:

| | | f0 | vibrato | contorno | globo |
|---|---|---|---|---|---|
| Atacamatitan | saurópodo 8 m | 185 Hz | 5,5 Hz | arco | ¡MUUU! |
| Arackar | saurópodo 6 m | 215 Hz | 6 Hz | arco | ¡BRUUU! |
| Gonkoken | hadrosaurio 4 m | 290 Hz | 5 Hz | arco, el más tonal | ¡FIUUU! |
| Stegouros | anquilosaurio 2 m | 330 Hz | 7 Hz | arco | ¡ÑAM-ÑAM! |
| Chilesaurus | terópodo 3 m | 390 Hz | 7,5 Hz | **sube** | ¡PIP-PIP! |

Al Gonkoken se le bajó el vibrato y el aliento casi a cero: los hadrosaurios tenían crestas
huecas que les servían de caja de resonancia, así que suena casi a flauta. Al Chilesaurus, el
más chico, se le dio un contorno que **sube** y no vuelve: suena a pregunta curiosa.

**`voz`**: orden **clip propio > síntesis de voz > `hello.wav` genérico**.

El clip va primero porque el TTS **no llega** a una voz de personaje. La Web Speech API sólo
expone `voice`, `pitch` (tope 2), `rate` y `volume`: no hay timbre ni formantes, y varias voces
de red de Google/Android ignoran `pitch`. Medido: las voces del sistema viven en 180–220 Hz, con
`pitch=2.0` llegan a ~260–300 Hz, y una voz de personaje chibi vive en 300–450 Hz. Con Mónica a
tope seguís teniendo a Mónica.

Los clips van en el manifiesto del personaje:

```json
"voice": { "playbackRate": 1.18, "gain": 0.9, "clips": ["../audio/hello.wav"] }
```

`playbackRate` sube tono y velocidad juntos (`AudioBufferSourceNode`), que es el truco de toda
la vida para voces de dibujito. Sobre `hello.wav`, que está en 302 Hz: 1.18 lo deja en ~360 Hz
y acorta el clip de 1,00 s a 0,85 s. Escala medida: 1.1 → 334 Hz, 1.3 → 387 Hz, 1.45 → 441 Hz.

Un personaje sin `voice` cae al TTS y sigue funcionando.

## Coreografía

- Las frases y el texto del globo salen de `i18n.js` (`voiceLines`, `bubble`), una lista por
  idioma que va rotando. Editá ahí para cambiar lo que dice.
- `animator.setLanguage()` se llama desde `applyLanguage()`, así que la voz sigue al selector
  ES/EN/PT de la interfaz.
- La voz se elige de `speechSynthesis.getVoices()` prefiriendo nombres típicamente femeninos
  o agudos del idioma activo, dejando los masculinos para el final. Si el dispositivo no tiene
  **ninguna** voz del idioma no se fuerza ninguna: se fija sólo `utterance.lang` y elige el
  motor, porque forzar una voz de otro idioma hace que lea el castellano con fonética ajena.
- `getVoices()` llega vacío al inicio en Chrome, así que se escucha `voiceschanged`.
- La primera locución se "calienta" dentro del gesto del botón, que es lo que exige iOS.
- Si el dispositivo no tiene síntesis de voz, se cae a `assets/audio/hello.wav`.
- Por ciclo: 2 saltos (uno en cada caminata) y 2 saludos hablados (uno por cada saludo de la
  coreografía). Al capturar la pintura por primera vez hay además un brinco de celebración.

## Por qué no hay umbral de movimiento

Es deliberado. La geometría sale del mismo frame que se muestrea, así que mover la hoja no
desalinea nada: sólo desenfoca. Y el desenfoque ya se auto-regula — a partir de ~16 px de
arrastre jsQR deja de leer el QR y las marcas se elongan, con lo cual un frame demasiado
movido no produce geometría y jamás llega a capturarse. Un umbral explícito sólo rechazaba
frames buenos: mostrar la hoja a la cámara con la mano da 40-60 px de página de movimiento
entre exploraciones, y con el umbral puesto la textura no se refrescaba nunca.

## La animación

Las 7 máscaras de partes particionan la silueta con **solape cero**. Al rotar un brazo o una
pierna se abría una cuña de fondo en la articulación: 1,3% del cuerpo con amplitudes reales.
`texture.js` dilata cada máscara `CAPTURE.partDilation` px antes de recortar la textura, y así
la parte que se dibuja después tapa la costura (0,05%). La dilatación no filtra papel porque
`sourceCanvas` ya es transparente fuera de la silueta.

Las partes tampoco eran jerárquicas: rotar el torso no arrastraba cabeza ni brazos, así que la
inclinación del cuerpo se aplica como transformación de grupo en `#drawCharacter`, junto con el
aplaste, que se hace desde los pies (`GROUND_Y`) y no desde el centro.

Los ángulos salen de medir el dibujo, no de tantear. Ejemplo: la mano derecha cuelga en
(232, 392) con el pivote en (258, 332) — abajo y hacia adentro, reposo +113°. Levantarla arriba
y afuera pide rotar unos **−150°** (`ARM_RAISED`).

## Diagnóstico rápido

La versión que está corriendo se muestra en la pantalla de inicio. **Si no coincide con la que
publicaste, el navegador está sirviendo archivos de su caché**: recarga forzada (Ctrl+Shift+R)
o borrar los datos del sitio. `index.html` es el único archivo cuya URL no lleva versión, así
que un index viejo en caché pide todo lo demás viejo y nada se entera.

`app.js` lleva un literal `BUILD` sellado que se compara contra `APP_VERSION` de `config.js`.
Si difieren, el navegador mezcló módulos de dos versiones y la app lo dice en pantalla en vez
de comportarse raro en silencio.

## Depuración

Abre `index.html?debug=1`: muestra la textura capturada, dibuja en morado el cuadrilátero del
dibujo y en rosado los centros de las marcas, y sobreimprime un HUD con `marcas:n/4`, el error
de reproyección del QR, el movimiento y qué marca falta por nombre. La última lectura queda en
`window.__COLOREA_DEBUG__`.

## Versionado de caché (importante)

Poner `?v=NN` sólo en el `<script>` de entrada **no alcanza**: cada `import` de un módulo ES
se resuelve como una URL propia y, sin query, el navegador la sirve desde su caché. El
resultado es un `app.js` nuevo conviviendo con un `animation.js` viejo — así aparecía
`animator.setLanguage is not a function`.

`tools/sellar_version.py` sella `APP_VERSION` en **todos** los imports relativos y en las
referencias de los HTML, y verifica que no quede ninguno sin sellar ni convivan dos versiones
(dos queries distintas para el mismo módulo lo instancian dos veces). `reempacar_proyecto.py`
lo ejecuta siempre antes de comprimir, así que no se puede publicar sin sellar.

Al tocar `APP_VERSION` en `js/config.js`, correr:

```bash
python tools/sellar_version.py
```

Los HTML van con `Cache-Control: no-cache, must-revalidate` porque son los únicos archivos
cuya URL no lleva versión; el resto queda cacheable de por vida.

## Empaquetar

```bash
python tools/reempacar_proyecto.py
```

Sella la versión, verifica y arma `ColoreaEnRA_Kuromi_Clean_v<APP_VERSION>.zip`.
