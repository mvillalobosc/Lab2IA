# Actas de Consejo · DIINF USACH

[Español](#español) · [English](#english)

## Español

Actas de Consejo es la app web con que la secretaría del Departamento de Ingeniería Informática (DIINF) de la Universidad de Santiago de Chile registra las sesiones del Consejo: asistencia, tabla, intervenciones, acuerdos con responsable y plazo, votaciones, adjuntos, cierre y firma. Con doble clic en `index.html` abre una demostración con actas de ejemplo que no guarda nada. Publicada en Apache con PHP guarda los datos en el servidor y pide ingresar con la cuenta USACH.

![Panel de la demostración](docs/panel.png)

### Qué trae

- **Panel.** Muestra el libro de actas (una marca por sesión), lo que falta hacer (acuerdos vencidos, firmas por subir, actas por aprobar), las últimas sesiones y las estadísticas del Consejo. Las estadísticas se ven de a una, en cinco pestañas: asistencia por persona, asistencia por período, quién toma la palabra, temas más tratados y ritmo del Consejo. El filtro de período y de personas está en una fila sobre las pestañas.
- **Actas.** Cada acta se llena en seis pasos: encabezado, asistencia, tabla y acuerdos, resumen y etiquetas, adjuntos, y cierre y firma. Se exporta en formato extenso o abreviado.
- **Votaciones.** Reúne las votaciones de todas las actas.
- **Buscar y asistente.** Busca en actas, temas y personas, y responde preguntas sobre el historial. Si en Administración se conecta la API de Anthropic, las preguntas pasan por el servidor y la clave nunca llega al navegador.
- **Personas.** Guarda la nómina y los grupos que se convocan a una sesión.
- **Administración.** Define usuarios, roles y la clave del Departamento.

### Abrir la demostración

Doble clic en `index.html`. La demostración no pide cuenta, no consulta ningún servidor y avisa arriba que no guarda.

### Publicar en el servidor

1. Copiar la carpeta completa a la carpeta que publica Apache. Requiere PHP 8.1 o superior con OpenSSL, y que el servidor pueda consultar `https://www.googleapis.com/oauth2/v3/certs`.
2. Ejecutar `CONFIGURAR_EN_SERVIDOR.sh`, que crea `data/` y `data/archivos/` y les da permisos de escritura al usuario de Apache.
3. Revisar la configuración al comienzo de `api.php` (`GOOGLE_CLIENT_ID`, `DOMINIOS_PERMITIDOS`, `CORREOS_PERMITIDOS`, `ADMINS_INICIALES`) y el mismo Client ID en `APP_CONFIG.googleClientId` de `index.html`.
4. Probar la API en `api.php?action=status`.

Hay tres roles: Administrador (todo), Secretaría de Dirección (actas, nómina y grupos) y Comité (solo lectura). El servidor lee el rol en cada petición y conserva lo que ese rol no puede cambiar.

### Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | La app completa, con su JavaScript dentro. |
| `ui-redesign.css` | Los estilos de la interfaz. |
| `ux-enhancements.js` | La búsqueda rápida de la barra superior y otras ayudas de uso. |
| `usach-auth.js` | El ingreso con la cuenta de Google de la USACH. |
| `api.php` | La API que valida el ingreso, guarda los datos y los adjuntos, y reenvía las preguntas al asistente. |
| `CONFIGURAR_EN_SERVIDOR.sh` | El script que prepara la carpeta `data/` en el servidor. |
| `logo-diinf.png`, `mascota-leo.png` | El logo del Departamento y la mascota del asistente. |
| `docs/panel.png` | La captura de este README. |

### Datos

El repositorio no trae actas reales. Las del servidor quedan en `data/`, que el `.gitignore` de Lab2IA ignora. Las personas y las actas de la demostración son inventadas.

### Licencia

Todos los derechos reservados; ver [LICENSE](LICENSE). El logo es del DIINF USACH.

## English

Actas de Consejo is the web app the secretariat of the Department of Informatics Engineering (DIINF) of Universidad de Santiago de Chile uses to record the sessions of the Department Council: attendance, agenda, interventions, agreements with an owner and a deadline, votes, attachments, closing and signature. A double click on `index.html` opens a demonstration with sample minutes that saves nothing. Published on Apache with PHP, it stores the data on the server and asks users to sign in with their USACH account. The interface is in Spanish.

### What it includes

- **Panel (dashboard).** It shows the book of minutes (one mark per session), what is pending (overdue agreements, signatures to upload, minutes to approve), the latest sessions and the statistics of the Council. The statistics are shown one at a time, in five tabs: attendance by person, attendance by period, who takes the floor, most frequent topics and pace of the Council. The period and people filter sits in one row above the tabs.
- **Actas (minutes).** Each set of minutes is filled in six steps: header, attendance, agenda and agreements, summary and tags, attachments, and closing and signature. It exports in a long or a short format.
- **Votaciones (votes).** It gathers the votes of all the minutes.
- **Buscar y asistente (search and assistant).** It searches minutes, topics and people, and answers questions about the record. If the Anthropic API is connected in Administración, the questions go through the server and the key never reaches the browser.
- **Personas (people).** It keeps the roster and the groups that are called to a session.
- **Administración.** It defines users, roles and the Department key.

### Open the demonstration

Double click on `index.html`. The demonstration asks for no account, contacts no server and says at the top that it does not save.

### Publish on the server

1. Copy the whole folder to the folder Apache serves. It needs PHP 8.1 or later with OpenSSL, and the server must be able to reach `https://www.googleapis.com/oauth2/v3/certs`.
2. Run `CONFIGURAR_EN_SERVIDOR.sh`, which creates `data/` and `data/archivos/` and gives the Apache user write permission.
3. Check the configuration at the top of `api.php` (`GOOGLE_CLIENT_ID`, `DOMINIOS_PERMITIDOS`, `CORREOS_PERMITIDOS`, `ADMINS_INICIALES`) and the same Client ID in `APP_CONFIG.googleClientId` in `index.html`.
4. Test the API at `api.php?action=status`.

There are three roles: Administrador (everything), Secretaría de Dirección (minutes, roster and groups) and Comité (read only). The server reads the role on every request and keeps whatever that role may not change.

### Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app, with its JavaScript inside. |
| `ui-redesign.css` | The interface styles. |
| `ux-enhancements.js` | The quick search of the top bar and other usability helpers. |
| `usach-auth.js` | The sign-in with the USACH Google account. |
| `api.php` | The API that validates the sign-in, stores the data and the attachments, and forwards the questions to the assistant. |
| `CONFIGURAR_EN_SERVIDOR.sh` | The script that prepares the `data/` folder on the server. |
| `logo-diinf.png`, `mascota-leo.png` | The Department logo and the assistant mascot. |
| `docs/panel.png` | The screenshot in this README. |

### Data

The repository ships no real minutes. The server keeps them in `data/`, which the Lab2IA `.gitignore` ignores. The people and the minutes of the demonstration are made up.

### Licence

All rights reserved; see [LICENSE](LICENSE). The logo belongs to DIINF USACH.
