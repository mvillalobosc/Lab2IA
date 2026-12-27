# PaleoColor CL

<p align="center">
  <strong>Animales prehistóricos de Chile que cobran vida con los colores del papel</strong><br>
  Departamento de Ingeniería Informática · Universidad de Santiago de Chile
</p>

<p align="center">
  <a href="#español">Español</a> ·
  <a href="#english">English</a> ·
  <a href="#português">Português</a>
</p>

<p align="center">
  <img src="docs/screenshots/01-inicio.png" alt="Pantalla de inicio de PaleoColor CL" width="820">
</p>

---

## Español

### Descripción

**PaleoColor CL** es una aplicación web educativa para niñas y niños que permite imprimir y colorear animales prehistóricos vinculados con Chile y observar cómo el dibujo cobra vida mediante realidad aumentada. La cámara reconoce el código QR de la plantilla, utiliza cuatro marcadores para registrar la hoja, captura los colores aplicados por el usuario y los incorpora a una animación 2D situada sobre el mismo dibujo.

La versión incluida contiene **50 animales prehistóricos**, con especies terrestres, acuáticas y voladoras del Jurásico, Cretácico, Paleógeno, Neógeno y Cuaternario. La interfaz principal está disponible en español, inglés y portugués, mientras que la galería de plantillas (`plantillas.html`) y el editor de textos (`textos.html`) están solo en castellano.

### Capturas de pantalla

| Inicio | Plantillas | Funcionamiento |
|---|---|---|
| ![Inicio](docs/screenshots/01-inicio.png) | ![Galería de plantillas](docs/screenshots/02-plantillas.png) | ![Cómo funciona](docs/screenshots/03-como-funciona.png) |

### Funciones principales

- Reconocimiento del personaje mediante QR.
- Registro geométrico de la hoja con cuatro marcadores negros.
- Captura de los colores reales del dibujo, sin crear texturas artificiales.
- Lectura de una foto de la hoja (JPG o PNG) como alternativa a la cámara en vivo.
- Animación 2D con movimientos propios de cada una de las 50 especies, voz y globo de diálogo.
- Vista de la animación sin la hoja a la vista, comparación con los trazos originales y descarga del dibujo como PNG transparente.
- Actualización de la textura mientras se continúa coloreando.
- Galería con búsqueda y filtros por hábitat y periodo geológico.
- Generación de plantillas imprimibles directamente desde los manifiestos JSON.
- Editor interno de textos y datos paleontológicos.
- Interfaz adaptable a computadores, tabletas y teléfonos.
- Procesamiento local en el navegador: ni el video ni las fotos se envían a un servidor.
- Edición portátil en un único archivo HTML.

### Uso

1. Abre `plantillas.html` y elige un animal.
2. Imprime la hoja al 100 %, sin recortarla ni alterar su proporción.
3. Colorea el animal sin cubrir el QR ni los cuatro marcadores negros.
4. Abre `index.html`, pulsa **Escanear mi dibujo** y enfoca la hoja completa. También puedes elegir **Usar una foto de mi hoja**.
5. Mantén visibles el QR, las cuatro marcas y el dibujo hasta que aparezca la animación.
6. Pulsa **Ver mi animación** para retirar la hoja y **Guardar dibujo** para descargarlo como imagen.

La guía completa para talleres está en [LEEME.md](LEEME.md) (en castellano).

La cámara requiere un contexto seguro. Usa **HTTPS** al publicar la aplicación o `localhost` durante el desarrollo. La opción de foto no pide acceso a la cámara.

### Ejecución local

```bash
python -m http.server 8000
```

Luego abre:

```text
http://localhost:8000
```

No abras `index.html` directamente con `file://`, porque los módulos JavaScript y la cámara pueden ser bloqueados por el navegador. Para abrir la aplicación sin servidor, genera la edición portátil, que se explica en [Empaquetado](#empaquetado).

### Publicación

PaleoColor CL es un sitio estático y no necesita servidor de aplicaciones. Para publicarlo, copia esta carpeta completa en un servidor web con HTTPS (la cámara solo funciona en un contexto seguro) sin cambiar su estructura, porque las tres páginas cargan `assets/` y `js/` con rutas relativas.

Si prefieres GitHub Pages, crea un repositorio con el contenido de esta carpeta en su raíz, abre **Settings → Pages** y, en **Build and deployment**, elige **Deploy from a branch** con la rama `main`. Este repositorio no incluye un flujo de GitHub Actions para la publicación.

### Estructura

```text
PaleoColorCL/
├── index.html                  # Visor de realidad aumentada
├── plantillas.html             # Galería e impresión de plantillas
├── textos.html                 # Editor de contenidos
├── styles.css                  # Estilos del visor
├── shell.css                   # Estilos de las plantillas y del editor
├── js/                         # Seguimiento, captura, animación e interfaz
│   └── vendor/                 # Lector y generador de códigos QR
├── assets/
│   ├── brand/                  # Identidad visual DIINF-USACH
│   └── characters/             # Catálogo y 50 manifiestos de personajes
├── tests/                      # Pruebas automáticas con Node
├── tools/                      # Sellado de versión, edición portátil y empaquetado
├── docs/screenshots/           # Capturas usadas en este README
├── historial/                  # Notas de versiones anteriores
├── LEEME.md                    # Guía de uso y mantenimiento
├── VERIFICACION.md             # Pruebas realizadas y sus límites
├── CITATION.cff
└── LICENSE
```

Las carpetas tienen su propio `README.md` con el detalle de cada archivo: [assets/](assets/README.md), [assets/characters/](assets/characters/README.md), [js/](js/README.md), [js/vendor/](js/vendor/README.md), [tests/](tests/README.md), [tools/](tools/README.md), [docs/](docs/README.md) e [historial/](historial/README.md).

### Añadir o modificar un personaje

Cada archivo de `assets/characters/` contiene la identidad, textos, arte vectorial, máscaras, articulaciones y parámetros de animación de un personaje. `assets/characters/index.json` controla el catálogo mostrado en la galería.

Para modificar textos sin alterar el dibujo, abre `textos.html`, elige el personaje, edita la ficha y descarga el JSON. Sustituye después el archivo correspondiente en `assets/characters/`.

Al cambiar `APP_VERSION` en `js/config.js`, ejecuta:

```bash
python tools/sellar_version.py
```

Esto actualiza las referencias versionadas de HTML y JavaScript para evitar que el navegador mezcle archivos antiguos y nuevos desde la caché. El script reescribe en el mismo repositorio los `import` de `js/*.js` (salvo `js/vendor/`), la constante `BUILD` de `js/app.js` y los `href` y `src` de los HTML de la raíz, y al final verifica que todos los módulos queden con la misma versión.

### Pruebas

Las pruebas necesitan Node 22.12 o superior y una sola dependencia de desarrollo. Los comandos están en [tests/](tests/README.md), y los resultados y sus límites en [VERIFICACION.md](VERIFICACION.md). Las pruebas usan cámara y hojas simuladas, por lo que no reemplazan una revisión con papel impreso y un dispositivo real.

### Empaquetado

Para generar la edición portátil, un único HTML que se abre sin servidor, y el zip con la aplicación, ejecuta:

```bash
python tools/portatil.py ../PaleoColorCL_v101.html
python tools/reempacar_proyecto.py
```

El segundo script sella la versión antes de empaquetar (salvo que reciba `--no-stamp`) y escribe `PaleoColorCL_v<versión>.zip` en la carpeta que contiene a `PaleoColorCL/`. Dentro de este monorepo esa carpeta es la raíz del repositorio, donde el `.gitignore` ignora el zip y el HTML portátil. Si recibe una ruta como argumento, deja el zip ahí. La opción `--include-tests` agrega la carpeta `tests/`. Las tres herramientas de `tools/` usan solo la biblioteca estándar de Python 3.

### Compatibilidad y privacidad

Se recomienda una versión reciente de Chrome, Edge o Safari con acceso a cámara. El rendimiento depende de la resolución del dispositivo, la iluminación y la visibilidad completa de la plantilla. El análisis de video ocurre por completo dentro del navegador y este repositorio no incluye servicios de almacenamiento ni analítica remota.

### Cita y licencia

La información para citar el software está disponible en `CITATION.cff`. El código se distribuye bajo licencia MIT, salvo las dos bibliotecas de `js/vendor/`, que conservan las suyas (MIT en `qrcode.js` y Apache 2.0 en `jsQR.js`). Los contenidos paleontológicos deben revisarse periódicamente, ya que las interpretaciones taxonómicas pueden cambiar con nueva evidencia científica. La cita de la memoria de origen que se imprime en cada plantilla y el correo de contacto para avisar errores están en `js/credits.js`.

---

## English

### Description

**PaleoColor CL** is an educational web application for children. Users print and colour prehistoric animals connected with Chile and then watch their own drawing come alive through augmented reality. The camera identifies the template QR code, uses four black markers to register the sheet, captures the colours applied on paper and transfers them to a 2D animation positioned over the original drawing.

This version includes **50 prehistoric animals**, covering terrestrial, aquatic and flying forms from the Jurassic, Cretaceous, Palaeogene, Neogene and Quaternary. The main interface is available in Spanish, English and Portuguese, while the template gallery (`plantillas.html`) and the text editor (`textos.html`) are in Spanish only.

### Screenshots

| Home | Templates | How it works |
|---|---|---|
| ![Home](docs/screenshots/01-inicio.png) | ![Template gallery](docs/screenshots/02-plantillas.png) | ![How it works](docs/screenshots/03-como-funciona.png) |

### Main features

- Character identification through QR codes.
- Geometric sheet registration using four black markers.
- Capture of the real colours from the drawing without invented textures.
- Reading of a photo of the sheet (JPG or PNG) as an alternative to the live camera.
- 2D animation with movements specific to each of the 50 species, speech and dialogue bubbles.
- Animation view that no longer needs the sheet, comparison with the original strokes and download of the drawing as a transparent PNG.
- Texture updates while the child continues colouring.
- Searchable gallery with habitat and geological-period filters.
- Printable templates generated directly from character JSON manifests.
- Built-in editor for palaeontological texts and facts.
- Responsive interface for computers, tablets and phones.
- Local browser processing: neither video nor photos are sent to a server.
- Portable edition in a single HTML file.

### How to use it

1. Open `plantillas.html` and choose an animal.
2. Print the sheet at 100% scale without cropping or changing its proportions.
3. Colour the animal without covering the QR code or the four black markers.
4. Open `index.html`, press **Scan my drawing** and frame the complete sheet. You can also choose **Use a photo of my sheet**.
5. Keep the QR code, all four markers and the drawing visible until the animation appears.
6. Press **View my animation** to put the sheet away and **Save drawing** to download the drawing as an image.

The full workshop guide is in [LEEME.md](LEEME.md) (in Spanish).

Camera access requires a secure context. Use **HTTPS** in production or `localhost` during development. The photo option does not request camera access.

### Local execution

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

Do not open `index.html` directly through `file://`, because JavaScript modules and camera access may be blocked by the browser. To open the application without a server, generate the portable edition described in [Packaging](#packaging).

### Deployment

PaleoColor CL is a static site and needs no application server. To publish it, copy this whole folder to a web server with HTTPS (the camera only works in a secure context) without changing its structure, because the three pages load `assets/` and `js/` through relative paths.

To use GitHub Pages, create a repository with the contents of this folder at its root, open **Settings → Pages** and, under **Build and deployment**, choose **Deploy from a branch** with the `main` branch. This repository does not include a GitHub Actions workflow for deployment.

### Project structure

```text
PaleoColorCL/
├── index.html                  # Augmented-reality viewer
├── plantillas.html             # Template gallery and printing
├── textos.html                 # Content editor
├── styles.css                  # Viewer styles
├── shell.css                   # Styles of the gallery and the editor
├── js/                         # Tracking, capture, animation and interface
│   └── vendor/                 # QR code reader and generator
├── assets/
│   ├── brand/                  # DIINF-USACH visual identity
│   └── characters/             # Catalogue and 50 character manifests
├── tests/                      # Automated tests with Node
├── tools/                      # Version stamping, portable edition and packaging
├── docs/screenshots/           # README screenshots
├── historial/                  # Notes from earlier versions
├── LEEME.md                    # Usage and maintenance guide (Spanish)
├── VERIFICACION.md             # Tests carried out and their limits (Spanish)
├── CITATION.cff
└── LICENSE
```

Each folder has its own `README.md` that describes its files: [assets/](assets/README.md), [assets/characters/](assets/characters/README.md), [js/](js/README.md), [js/vendor/](js/vendor/README.md), [tests/](tests/README.md), [tools/](tools/README.md), [docs/](docs/README.md) and [historial/](historial/README.md).

### Adding or modifying a character

Each file under `assets/characters/` stores a character's identity, educational text, vector artwork, masks, joints and animation settings. `assets/characters/index.json` controls the catalogue displayed in the gallery.

To edit facts without changing the artwork, open `textos.html`, select a character, modify its content and download the JSON file. Replace the corresponding file under `assets/characters/`.

After changing `APP_VERSION` in `js/config.js`, run:

```bash
python tools/sellar_version.py
```

This updates versioned HTML and JavaScript references so that browsers do not combine old and new modules from their cache. The script rewrites, in place, the `import` statements of `js/*.js` (except `js/vendor/`), the `BUILD` constant in `js/app.js` and the `href` and `src` attributes of the HTML files at the project root, and then checks that every module carries the same version.

### Tests

The tests need Node 22.12 or later and a single development dependency. The commands are in [tests/](tests/README.md), and the results and their limits in [VERIFICACION.md](VERIFICACION.md) (in Spanish). The tests use a simulated camera and simulated sheets, so they do not replace a check with printed paper and a real device.

### Packaging

To generate the portable edition, a single HTML file that opens without a server, and the zip with the application, run:

```bash
python tools/portatil.py ../PaleoColorCL_v101.html
python tools/reempacar_proyecto.py
```

The second script stamps the version before packaging (unless it receives `--no-stamp`) and writes `PaleoColorCL_v<version>.zip` to the folder that contains `PaleoColorCL/`. Inside this monorepo that folder is the repository root, where `.gitignore` ignores the zip and the portable HTML. If it receives a path as an argument, it writes the zip there. The `--include-tests` option adds the `tests/` folder. The three tools in `tools/` use only the Python 3 standard library.

### Compatibility and privacy

A recent version of Chrome, Edge or Safari with camera access is recommended. Performance depends on device resolution, lighting and full visibility of the printed template. All video analysis takes place inside the browser; the repository contains no remote storage or analytics service.

### Citation and licence

Citation metadata are provided in `CITATION.cff`. The source code is distributed under the MIT Licence, except for the two libraries in `js/vendor/`, which keep their own (MIT for `qrcode.js` and Apache 2.0 for `jsQR.js`). Palaeontological facts should be reviewed periodically because taxonomic interpretations can change as new scientific evidence becomes available. The citation of the original thesis printed on every template and the contact address for reporting errors live in `js/credits.js`.

---

## Português

### Descrição

**PaleoColor CL** é uma aplicação web educativa para crianças. Os usuários imprimem e pintam animais pré-históricos relacionados ao Chile e observam o próprio desenho ganhar vida por meio de realidade aumentada. A câmera identifica o código QR do modelo, usa quatro marcadores pretos para registrar a folha, captura as cores aplicadas no papel e transfere essas cores para uma animação 2D posicionada sobre o desenho original.

Esta versão inclui **50 animais pré-históricos**, com formas terrestres, aquáticas e voadoras do Jurássico, Cretáceo, Paleógeno, Neógeno e Quaternário. A interface principal está disponível em espanhol, inglês e português, enquanto a galeria de modelos (`plantillas.html`) e o editor de textos (`textos.html`) estão somente em espanhol.

### Capturas de tela

| Início | Modelos | Como funciona |
|---|---|---|
| ![Início](docs/screenshots/01-inicio.png) | ![Galeria de modelos](docs/screenshots/02-plantillas.png) | ![Como funciona](docs/screenshots/03-como-funciona.png) |

### Principais funções

- Identificação da personagem por código QR.
- Registro geométrico da folha com quatro marcadores pretos.
- Captura das cores reais do desenho, sem criar texturas artificiais.
- Leitura de uma foto da folha (JPG ou PNG) como alternativa à câmera ao vivo.
- Animação 2D com movimentos próprios de cada uma das 50 espécies, voz e balão de diálogo.
- Visualização da animação sem a folha, comparação com os traços originais e download do desenho como PNG transparente.
- Atualização da textura enquanto a criança continua pintando.
- Galeria com busca e filtros por habitat e período geológico.
- Modelos imprimíveis gerados diretamente a partir dos manifestos JSON.
- Editor interno de textos e informações paleontológicas.
- Interface responsiva para computadores, tablets e celulares.
- Processamento local no navegador: nem o vídeo nem as fotos são enviados a um servidor.
- Edição portátil em um único arquivo HTML.

### Como usar

1. Abra `plantillas.html` e escolha um animal.
2. Imprima a folha em escala de 100%, sem recortar nem alterar suas proporções.
3. Pinte o animal sem cobrir o QR ou os quatro marcadores pretos.
4. Abra `index.html`, toque em **Escanear meu desenho** e enquadre a folha completa. Você também pode escolher **Usar uma foto da minha folha**.
5. Mantenha visíveis o QR, as quatro marcas e o desenho até que a animação apareça.
6. Toque em **Ver minha animação** para retirar a folha e em **Salvar desenho** para baixá-lo como imagem.

O guia completo para oficinas está em [LEEME.md](LEEME.md) (em espanhol).

O acesso à câmera exige um contexto seguro. Use **HTTPS** ao publicar a aplicação ou `localhost` durante o desenvolvimento. A opção de foto não pede acesso à câmera.

### Execução local

```bash
python -m http.server 8000
```

Depois, abra:

```text
http://localhost:8000
```

Não abra `index.html` diretamente com `file://`, pois os módulos JavaScript e o acesso à câmera podem ser bloqueados pelo navegador. Para abrir a aplicação sem servidor, gere a edição portátil descrita em [Empacotamento](#empacotamento).

### Publicação

O PaleoColor CL é um site estático e não precisa de servidor de aplicação. Para publicá-lo, copie esta pasta inteira para um servidor web com HTTPS (a câmera só funciona em um contexto seguro) sem alterar sua estrutura, pois as três páginas carregam `assets/` e `js/` com caminhos relativos.

Para usar o GitHub Pages, crie um repositório com o conteúdo desta pasta na raiz, abra **Settings → Pages** e, em **Build and deployment**, escolha **Deploy from a branch** com a branch `main`. Este repositório não inclui um fluxo do GitHub Actions para a publicação.

### Estrutura

```text
PaleoColorCL/
├── index.html                  # Visualizador de realidade aumentada
├── plantillas.html             # Galeria e impressão de modelos
├── textos.html                 # Editor de conteúdo
├── styles.css                  # Estilos do visualizador
├── shell.css                   # Estilos da galeria e do editor
├── js/                         # Rastreamento, captura, animação e interface
│   └── vendor/                 # Leitor e gerador de códigos QR
├── assets/
│   ├── brand/                  # Identidade visual DIINF-USACH
│   └── characters/             # Catálogo e 50 manifestos de personagens
├── tests/                      # Testes automáticos com Node
├── tools/                      # Versionamento, edição portátil e empacotamento
├── docs/screenshots/           # Capturas usadas neste README
├── historial/                  # Notas de versões anteriores
├── LEEME.md                    # Guia de uso e manutenção (em espanhol)
├── VERIFICACION.md             # Testes realizados e seus limites (em espanhol)
├── CITATION.cff
└── LICENSE
```

Cada pasta tem seu próprio `README.md` com o detalhe dos arquivos (em espanhol e inglês): [assets/](assets/README.md), [assets/characters/](assets/characters/README.md), [js/](js/README.md), [js/vendor/](js/vendor/README.md), [tests/](tests/README.md), [tools/](tools/README.md), [docs/](docs/README.md) e [historial/](historial/README.md).

### Adicionar ou modificar uma personagem

Cada arquivo em `assets/characters/` contém a identidade, os textos educativos, a arte vetorial, as máscaras, as articulações e os parâmetros de animação de uma personagem. `assets/characters/index.json` controla o catálogo mostrado na galeria.

Para modificar os textos sem alterar o desenho, abra `textos.html`, selecione a personagem, edite a ficha e baixe o JSON. Depois, substitua o arquivo correspondente em `assets/characters/`.

Depois de alterar `APP_VERSION` em `js/config.js`, execute:

```bash
python tools/sellar_version.py
```

Isso atualiza as referências versionadas de HTML e JavaScript para impedir que o navegador misture módulos antigos e novos armazenados em cache. O script reescreve no próprio repositório os `import` de `js/*.js` (exceto `js/vendor/`), a constante `BUILD` de `js/app.js` e os `href` e `src` dos HTML da raiz do projeto e, no final, verifica que todos os módulos fiquem com a mesma versão.

### Testes

Os testes precisam do Node 22.12 ou superior e de uma única dependência de desenvolvimento. Os comandos estão em [tests/](tests/README.md), e os resultados e seus limites em [VERIFICACION.md](VERIFICACION.md) (em espanhol). Os testes usam câmera e folhas simuladas, por isso não substituem uma revisão com papel impresso e um dispositivo real.

### Empacotamento

Para gerar a edição portátil, um único HTML que abre sem servidor, e o zip com a aplicação, execute:

```bash
python tools/portatil.py ../PaleoColorCL_v101.html
python tools/reempacar_proyecto.py
```

O segundo script sela a versão antes de empacotar (a menos que receba `--no-stamp`) e grava `PaleoColorCL_v<versão>.zip` na pasta que contém `PaleoColorCL/`. Dentro deste monorepo essa pasta é a raiz do repositório, onde o `.gitignore` ignora o zip e o HTML portátil. Se receber um caminho como argumento, grava o zip ali. A opção `--include-tests` acrescenta a pasta `tests/`. As três ferramentas de `tools/` usam apenas a biblioteca padrão do Python 3.

### Compatibilidade e privacidade

Recomenda-se uma versão recente do Chrome, Edge ou Safari com acesso à câmera. O desempenho depende da resolução do dispositivo, da iluminação e da visibilidade completa do modelo impresso. Toda a análise de vídeo ocorre dentro do navegador; o repositório não inclui armazenamento remoto nem serviço de análise.

### Citação e licença

Os metadados de citação estão disponíveis em `CITATION.cff`. O código-fonte é distribuído sob a Licença MIT, exceto as duas bibliotecas de `js/vendor/`, que mantêm as suas (MIT em `qrcode.js` e Apache 2.0 em `jsQR.js`). As informações paleontológicas devem ser revisadas periodicamente, pois as interpretações taxonômicas podem mudar com novas evidências científicas. A citação do trabalho de origem impressa em cada modelo e o endereço de contato para avisar erros estão em `js/credits.js`.

---

## Catalogue / Catálogo

The repository includes 50 prehistoric animals. Scientific names are shared across languages and are listed in `assets/characters/index.json`. The catalogue can be filtered by habitat and geological period from `plantillas.html`.

El repositorio contiene 50 animales prehistóricos. Sus nombres científicos se encuentran en `assets/characters/index.json`, y el catálogo puede filtrarse por hábitat y periodo geológico desde `plantillas.html`.

O repositório contém 50 animais pré-históricos. Os nomes científicos estão em `assets/characters/index.json`, e o catálogo pode ser filtrado por habitat e período geológico em `plantillas.html`.
