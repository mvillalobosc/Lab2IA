<?php
declare(strict_types=1);

/* API de Actas de Consejo DIINF.
   Vive en la misma carpeta que publica Apache, por ejemplo
   https://servidor/ActasConsejoDIINF/api.php?action=data

   Desde diciembre de 2026 la API exige sesión:
   - action=login recibe el token de Google que entrega el botón de ingreso,
     lo valida aquí (firma de Google, cliente OAuth, dominio y correo
     verificado) y, si corresponde, pide la clave del Departamento. Si todo
     está bien, entrega una sesión firmada que el navegador manda en la
     cabecera X-Sesion de cada petición.
   - El rol se lee en cada petición desde la lista de usuarios: Administrador
     (todo), Secretaría de Dirección (actas, nómina y grupos) y Comité (solo
     lectura). Lo que un rol no puede cambiar se conserva tal como está en el
     disco aunque el navegador lo mande.
   - La clave de la API de Anthropic nunca sale del servidor: las preguntas al
     asistente pasan por action=preguntar.

   Requiere PHP 8.1 o superior con OpenSSL, y que el servidor pueda consultar
   https://www.googleapis.com/oauth2/v3/certs (las claves públicas de Google). */

/* ====================================================== Configuración */

// El mismo Client ID del botón de Google (APP_CONFIG.googleClientId en index.html).
const GOOGLE_CLIENT_ID = '254034155718-f71b5ucr64ur8qu244e2ijrdv0rg994p.apps.googleusercontent.com';
// Dominios que pueden entrar y correos exactos que entran aunque no sean del dominio.
const DOMINIOS_PERMITIDOS = ['usach.cl'];
const CORREOS_PERMITIDOS = [];
// Correos que entran como administradores aunque no estén en la lista de usuarios.
const ADMINS_INICIALES = [];
// Duración de la sesión en el navegador.
const HORAS_SESION = 12;

const APP_ID = 'actas-diinf';
const MAX_JSON = 52428800;      // 50 MB
const MAX_FILE = 209715200;     // 200 MB

$baseDir = __DIR__;
$dataDir = $baseDir . DIRECTORY_SEPARATOR . 'data';
$filesDir = $dataDir . DIRECTORY_SEPARATOR . 'archivos';
$dataFile = $dataDir . DIRECTORY_SEPARATOR . 'actas-consejo-diinf.json';
$lockFile = $dataDir . DIRECTORY_SEPARATOR . '.actas.lock';
define('DIR_DATOS', $dataDir);
// Solo para las pruebas automáticas con "php -S": claves públicas de prueba en vez
// de las de Google. Bajo Apache esto nunca se activa.
define('JWKS_PRUEBA', PHP_SAPI === 'cli-server' ? (string)(getenv('ACTAS_JWKS_PRUEBA') ?: '') : '');

$emptyData = [
    '_app' => APP_ID,
    '_ver' => 2,
    '_revision' => 0,
    'actualizadoEn' => 0,
    'actas' => [],
    'users' => [],
    'settings' => new stdClass(),
    'log' => [],
    'equipos' => new stdClass(),
];

header('Cache-Control: no-store, no-cache, must-revalidate');
header('Pragma: no-cache');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

/* ====================================================== Respuestas */

function json_response(int $status, array|object $payload): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(int $status, string $message, string $codigo = '', array $extra = []): never {
    json_response($status, array_merge(['ok' => false, 'error' => $message, 'codigo' => $codigo], $extra));
}

/* ====================================================== Almacenamiento */

function ensure_storage(string $dataDir, string $filesDir, string $dataFile, array $emptyData): void {
    if (!is_dir($dataDir) && !mkdir($dataDir, 0775, true) && !is_dir($dataDir)) {
        throw new RuntimeException('No se pudo crear la carpeta data.');
    }
    if (!is_dir($filesDir) && !mkdir($filesDir, 0775, true) && !is_dir($filesDir)) {
        throw new RuntimeException('No se pudo crear la carpeta data/archivos.');
    }
    if (!file_exists($dataFile)) {
        atomic_write_json($dataFile, $emptyData);
    }
    if (!is_readable($dataFile)) {
        throw new RuntimeException('Apache no puede leer data/actas-consejo-diinf.json.');
    }
    protege_carpeta($dataDir);
}

/* El paquete no trae data/, para que subirlo por SFTP nunca choque con los
   permisos de Apache. Estas reglas evitan que las actas se puedan descargar
   directamente por URL: la única puerta a los datos es api.php. */
function protege_carpeta(string $dataDir): void {
    $ruta = $dataDir . DIRECTORY_SEPARATOR . '.htaccess';
    if (is_file($ruta)) return;
    $reglas = "# Generado por api.php. No borrar.\n"
        . "# data/ no se sirve por HTTP bajo ninguna circunstancia.\n\n"
        . "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n"
        . "<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n\n"
        . "Options -Indexes -ExecCGI -MultiViews\n\n"
        . "<IfModule mod_php.c>\n  php_flag engine off\n</IfModule>\n"
        . "<IfModule mod_php8.c>\n  php_flag engine off\n</IfModule>\n\n"
        . "RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .cgi .pl .py .shtml\n"
        . "RemoveType .php .phtml .php3 .php4 .php5 .php7 .php8 .cgi .pl .py .shtml\n";
    @file_put_contents($ruta, $reglas);
}

function atomic_write_bytes(string $path, string $payload): void {
    $dir = dirname($path);
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('No se pudo crear la carpeta de destino.');
    }
    if (!is_writable($dir)) {
        throw new RuntimeException('Apache no tiene permiso de escritura en ' . basename($dir) . '.');
    }
    $tmp = tempnam($dir, basename($path) . '.tmp.');
    if ($tmp === false) {
        throw new RuntimeException('No se pudo crear el archivo temporal.');
    }
    try {
        $fh = fopen($tmp, 'wb');
        if ($fh === false) throw new RuntimeException('No se pudo abrir el archivo temporal.');
        try {
            $written = fwrite($fh, $payload);
            if ($written === false || $written !== strlen($payload)) {
                throw new RuntimeException('No se pudo escribir el archivo completo.');
            }
            fflush($fh);
        } finally {
            fclose($fh);
        }
        @chmod($tmp, 0664);
        if (!rename($tmp, $path)) {
            throw new RuntimeException('No se pudo reemplazar el archivo de datos.');
        }
    } finally {
        if (is_file($tmp)) @unlink($tmp);
    }
}

function atomic_write_json(string $path, array $data): void {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) throw new RuntimeException('No se pudo codificar el archivo JSON.');
    atomic_write_bytes($path, $json . "\n");
}

function with_lock(string $lockFile, int $mode, callable $fn): mixed {
    $fh = fopen($lockFile, 'c+');
    if ($fh === false) throw new RuntimeException('No se pudo abrir el bloqueo de datos.');
    try {
        if (!flock($fh, $mode)) throw new RuntimeException('No se pudo bloquear el archivo de datos.');
        try { return $fn(); }
        finally { flock($fh, LOCK_UN); }
    } finally { fclose($fh); }
}

function normalize_data(mixed $value, array $emptyData): array {
    if (!is_array($value)) $value = [];
    foreach ($emptyData as $key => $default) {
        if (!array_key_exists($key, $value)) $value[$key] = $default;
    }
    $value['_app'] = APP_ID;
    $value['_ver'] = max((int)($value['_ver'] ?? 0), 2);
    $value['_revision'] = (int)($value['_revision'] ?? 0);
    $value['actualizadoEn'] = (int)($value['actualizadoEn'] ?? 0);
    foreach (['actas', 'users', 'log'] as $key) if (!is_array($value[$key])) $value[$key] = [];
    foreach (['settings', 'equipos'] as $key) if (!is_array($value[$key])) $value[$key] = [];
    return $value;
}

function decode_data_file(string $dataFile, array $emptyData): array {
    $raw = @file_get_contents($dataFile);
    if ($raw === false) throw new RuntimeException('No se pudo leer el archivo de datos.');
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) throw new RuntimeException('El archivo de datos no contiene JSON válido.');
    return normalize_data($decoded, $emptyData);
}

function read_data(string $dataFile, string $lockFile, array $emptyData): array {
    return with_lock($lockFile, LOCK_SH, fn(): array => decode_data_file($dataFile, $emptyData));
}

/* Lee, cambia y escribe con el bloqueo tomado de principio a fin: dos personas
   guardando a la vez ya no se pisan (antes la lectura y la escritura iban con
   bloqueos separados y el segundo guardado podía borrar el primero). */
function modify_data(string $dataFile, string $lockFile, array $emptyData, callable $fn): array {
    return with_lock($lockFile, LOCK_EX, function () use ($dataFile, $emptyData, $fn): array {
        $data = decode_data_file($dataFile, $emptyData);
        $revision = (int)$data['_revision'];
        $data = $fn($data);
        $data = normalize_data($data, $emptyData);
        $data['_revision'] = $revision + 1;
        $data['actualizadoEn'] = (int)round(microtime(true) * 1000);
        atomic_write_json($dataFile, $data);
        return $data;
    });
}

function read_body(int $maximum): string {
    $length = isset($_SERVER['CONTENT_LENGTH']) ? (int)$_SERVER['CONTENT_LENGTH'] : 0;
    if ($length > $maximum) fail(413, 'La solicitud supera el tamaño máximo permitido.');
    $raw = file_get_contents('php://input');
    if ($raw === false) fail(400, 'No se pudo leer la solicitud.');
    if (strlen($raw) > $maximum) fail(413, 'La solicitud supera el tamaño máximo permitido.');
    return $raw;
}

function read_json_body(int $maximum): mixed {
    $raw = read_body($maximum);
    $value = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE) fail(400, 'El cuerpo no contiene JSON válido.');
    return $value;
}

function safe_id(?string $value): string {
    $id = trim((string)$value);
    if ($id === '' || !preg_match('/^[A-Za-z0-9_.-]{1,180}$/', $id)) fail(400, 'Identificador no válido.');
    return $id;
}

function header_value(string $name, string $default = ''): string {
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    return isset($_SERVER[$key]) ? trim((string)$_SERVER[$key]) : $default;
}

/* Archivo pequeño dentro de data/, con una primera línea PHP que corta la
   ejecución por si alguna vez se pidiera por URL. */
function leer_privado(string $nombre, array $defecto): array {
    $ruta = DIR_DATOS . DIRECTORY_SEPARATOR . $nombre;
    if (!is_file($ruta)) return $defecto;
    $txt = (string)@file_get_contents($ruta);
    $pos = strpos($txt, "\n");
    $d = json_decode($pos === false ? '' : substr($txt, $pos + 1), true);
    return is_array($d) ? $d : $defecto;
}

function escribir_privado(string $nombre, array $valor): void {
    $json = json_encode($valor, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    atomic_write_bytes(DIR_DATOS . DIRECTORY_SEPARATOR . $nombre, "<?php exit; ?>\n" . $json);
}

/* ====================================================== Sesiones firmadas */

function b64u_enc(string $s): string {
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function b64u_dec(string $s): string|false {
    $resto = strlen($s) % 4;
    if ($resto) $s .= str_repeat('=', 4 - $resto);
    return base64_decode(strtr($s, '-_', '+/'), true);
}

/* Secreto propio del servidor, creado la primera vez. Si se borra, todas las
   sesiones abiertas vencen y cada persona vuelve a entrar con Google. */
function secreto(): string {
    static $s = null;
    if ($s !== null) return $s;
    $d = leer_privado('.secreto.php', []);
    if (empty($d['s']) || strlen((string)$d['s']) < 64) {
        $d = ['s' => bin2hex(random_bytes(32)), 'creado' => time()];
        escribir_privado('.secreto.php', $d);
    }
    return $s = (string)$d['s'];
}

function firmar(array $carga, string $proposito): string {
    $p = b64u_enc((string)json_encode($carga, JSON_UNESCAPED_UNICODE));
    return $p . '.' . b64u_enc(hash_hmac('sha256', $proposito . '.' . $p, secreto(), true));
}

function verificar_firmado(string $token, string $proposito): ?array {
    $partes = explode('.', $token);
    if (count($partes) !== 2) return null;
    $esperada = b64u_enc(hash_hmac('sha256', $proposito . '.' . $partes[0], secreto(), true));
    if (!hash_equals($esperada, $partes[1])) return null;
    $carga = json_decode((string)b64u_dec($partes[0]), true);
    if (!is_array($carga) || (int)($carga['x'] ?? 0) < time()) return null;
    return $carga;
}

/* ====================================================== Token de Google */

function verificar_token_google(string $jwt): array {
    $partes = explode('.', $jwt);
    if (count($partes) !== 3) fail(401, 'Google no entregó un token válido. Intenta de nuevo.', 'token_invalido');
    [$h64, $c64, $f64] = $partes;
    $cabecera = json_decode((string)b64u_dec($h64), true);
    $carga = json_decode((string)b64u_dec($c64), true);
    $firma = b64u_dec($f64);
    if (!is_array($cabecera) || !is_array($carga) || $firma === false || ($cabecera['alg'] ?? '') !== 'RS256') {
        fail(401, 'Google no entregó un token válido. Intenta de nuevo.', 'token_invalido');
    }
    $pem = clave_publica_google((string)($cabecera['kid'] ?? ''));
    if (openssl_verify($h64 . '.' . $c64, $firma, $pem, OPENSSL_ALGO_SHA256) !== 1) {
        fail(401, 'La firma del token de Google no es válida.', 'token_invalido');
    }
    $emisor = (string)($carga['iss'] ?? '');
    if ($emisor !== 'accounts.google.com' && $emisor !== 'https://accounts.google.com') {
        fail(401, 'El token no viene de Google.', 'token_invalido');
    }
    $aud = $carga['aud'] ?? '';
    $audOk = is_array($aud) ? in_array(GOOGLE_CLIENT_ID, $aud, true) : $aud === GOOGLE_CLIENT_ID;
    if (!$audOk) fail(401, 'El token de Google no corresponde a esta aplicación.', 'token_invalido');
    $ahora = time();
    if ((int)($carga['exp'] ?? 0) < $ahora - 30) fail(401, 'El ingreso con Google venció. Vuelve a entrar.', 'token_vencido');
    if ((int)($carga['iat'] ?? 0) > $ahora + 300) fail(401, 'El reloj del token no calza. Intenta de nuevo.', 'token_invalido');
    $verificado = $carga['email_verified'] ?? false;
    if ($verificado !== true && $verificado !== 'true') fail(401, 'Google no tiene verificado ese correo.', 'correo_no_verificado');
    return $carga;
}

function clave_publica_google(string $kid): string {
    if (JWKS_PRUEBA !== '') {
        $d = json_decode((string)@file_get_contents(JWKS_PRUEBA), true);
        $jwk = buscar_jwk(is_array($d['keys'] ?? null) ? $d['keys'] : [], $kid);
        if ($jwk === null) fail(503, 'Clave de prueba no encontrada.', 'claves_google');
        return jwk_a_pem($jwk);
    }
    $cache = leer_privado('.google_jwks.php', ['t' => 0, 'keys' => []]);
    $claves = is_array($cache['keys'] ?? null) ? $cache['keys'] : [];
    $jwk = buscar_jwk($claves, $kid);
    $edad = time() - (int)($cache['t'] ?? 0);
    // Google publica sus claves nuevas antes de usarlas: con una copia de 6 horas
    // basta, y nunca se le pregunta más de una vez cada 2 minutos.
    if (($jwk === null || $edad > 6 * 3600) && $edad > 120) {
        $nuevas = descargar_jwks();
        if ($nuevas !== null) {
            escribir_privado('.google_jwks.php', ['t' => time(), 'keys' => $nuevas]);
            $jwk = buscar_jwk($nuevas, $kid);
        }
    }
    if ($jwk === null) {
        fail(503, 'El servidor no pudo obtener las claves de Google para validar el ingreso. Revisa que pueda conectarse a www.googleapis.com e intenta en un par de minutos.', 'claves_google');
    }
    return jwk_a_pem($jwk);
}

function descargar_jwks(): ?array {
    $url = 'https://www.googleapis.com/oauth2/v3/certs';
    $txt = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_CONNECTTIMEOUT => 5]);
        $txt = curl_exec($ch);
        if ((int)curl_getinfo($ch, CURLINFO_HTTP_CODE) !== 200) $txt = false;
    } else {
        $txt = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 8]]));
    }
    if (!is_string($txt) || $txt === '') return null;
    $d = json_decode($txt, true);
    return (is_array($d) && isset($d['keys']) && is_array($d['keys'])) ? $d['keys'] : null;
}

function buscar_jwk(array $claves, string $kid): ?array {
    foreach ($claves as $k) {
        if (is_array($k) && ($k['kid'] ?? '') === $kid && ($k['kty'] ?? '') === 'RSA' && isset($k['n'], $k['e'])) return $k;
    }
    return null;
}

function der_largo(int $n): string {
    if ($n < 128) return chr($n);
    $bytes = '';
    while ($n > 0) { $bytes = chr($n & 0xff) . $bytes; $n >>= 8; }
    return chr(0x80 | strlen($bytes)) . $bytes;
}

function der_entero(string $bin): string {
    $bin = ltrim($bin, "\x00");
    if ($bin === '' || ord($bin[0]) > 0x7f) $bin = "\x00" . $bin;
    return "\x02" . der_largo(strlen($bin)) . $bin;
}

function der_secuencia(string $contenido): string {
    return "\x30" . der_largo(strlen($contenido)) . $contenido;
}

function jwk_a_pem(array $jwk): string {
    $rsa = der_secuencia(der_entero((string)b64u_dec($jwk['n'])) . der_entero((string)b64u_dec($jwk['e'])));
    $bits = "\x03" . der_largo(strlen($rsa) + 1) . "\x00" . $rsa;
    $alg = der_secuencia("\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00");
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode(der_secuencia($alg . $bits)), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

/* ====================================================== Usuarios y roles */

function norm_rol(mixed $r): string {
    $r = strtolower((string)$r);
    if ($r === 'admin') return 'admin';
    if ($r === 'secretaria' || $r === 'secretaría') return 'secretaria';
    return 'comite';   // incluye el antiguo "miembro"
}

function correo_permitido(string $email, string $hd): bool {
    $email = strtolower($email);
    foreach (CORREOS_PERMITIDOS as $c) if (strtolower($c) === $email) return true;
    $dom = substr($email, strrpos($email, '@') + 1);
    foreach (DOMINIOS_PERMITIDOS as $d) {
        $d = strtolower($d);
        if ($dom === $d || str_ends_with($dom, '.' . $d)) {
            // Gmail no trae "hd"; un dominio institucional sí debe traerlo.
            if (in_array($d, ['gmail.com', 'googlemail.com'], true)) return true;
            $h = strtolower($hd);
            if ($h === $d || str_ends_with($h, '.' . $d)) return true;
        }
    }
    return false;
}

function buscar_usuario(array $users, string $email): ?array {
    foreach ($users as $u) if (is_array($u) && strtolower((string)($u['email'] ?? '')) === strtolower($email)) return $u;
    return null;
}

function puede_editar(string $rol): bool { return $rol === 'admin' || $rol === 'secretaria'; }

/* Sesión de la petición: correo y rol vigentes (el rol se lee siempre del disco). */
function sesion_actual(array $data): array {
    $token = header_value('X-Sesion');
    $carga = $token !== '' ? verificar_firmado($token, 'sesion') : null;
    if ($carga === null) fail(401, 'Tu sesión venció. Vuelve a entrar.', 'sin_sesion');
    $email = strtolower((string)($carga['e'] ?? ''));
    $u = buscar_usuario($data['users'], $email);
    $esSemilla = in_array($email, array_map('strtolower', ADMINS_INICIALES), true);
    if ($u === null && !$esSemilla) fail(401, 'Tu acceso ya no está vigente.', 'sin_acceso');
    $rol = $esSemilla ? 'admin' : norm_rol($u['role'] ?? '');
    // Si cambió la clave del Departamento, quien la necesita vuelve a escribirla.
    $acc = is_array($data['settings']['acceso'] ?? null) ? $data['settings']['acceso'] : [];
    $corte = (int)($acc['corte'] ?? 0);
    if ($corte && (clave_requerida($acc, $rol) || clave_pendiente($acc, $rol))
        && (int)($carga['i'] ?? 0) * 1000 < $corte && strtolower((string)($acc['cortePor'] ?? '')) !== $email) {
        fail(401, 'La clave del Departamento cambió. Vuelve a entrar.', 'clave_cambio');
    }
    return ['email' => $email, 'rol' => $rol, 'nombre' => (string)($u['name'] ?? $email)];
}

/* Activada pero todavía sin definir: solo entra quien administra, para definirla. */
function clave_pendiente(array $acc, string $rol): bool {
    return !empty($acc['habilitada']) && (empty($acc['hash']) || empty($acc['salt'])) && $rol !== 'admin';
}

/* ====================================================== Clave del Departamento */

function clave_requerida(array $acc, string $rol): bool {
    if (empty($acc['habilitada']) || empty($acc['hash']) || empty($acc['salt'])) return false;
    if ($rol === 'admin' && empty($acc['exigirAdmin'])) return false;
    return true;
}

/* El mismo cálculo que hace la página al definir la clave (Access.derive). */
function derivar_clave(string $clave, string $salt, int $iter): string {
    if ($iter <= 0) $iter = 15000;
    $h = hash('sha256', $salt . '|' . como_js($clave) . '|diinf-actas');
    for ($i = 0; $i < $iter; $i++) $h = hash('sha256', $h . $salt);
    return $h;
}

/* El SHA-256 de la página codifica cada unidad UTF-16 por separado: una letra
   con tilde queda igual que en PHP, pero un emoji ocupa 6 bytes en vez de 4.
   Se replica aquí para que las claves ya guardadas sigan calzando. */
function como_js(string $s): string {
    $out = '';
    $n = strlen($s);
    for ($i = 0; $i < $n; ) {
        $c = ord($s[$i]);
        $b = fn(int $k): int => $i + $k < $n ? (ord($s[$i + $k]) & 0x3F) : 0;
        if ($c < 0x80) { $cp = $c; $largo = 1; }
        elseif (($c & 0xE0) === 0xC0) { $cp = (($c & 0x1F) << 6) | $b(1); $largo = 2; }
        elseif (($c & 0xF0) === 0xE0) { $cp = (($c & 0x0F) << 12) | ($b(1) << 6) | $b(2); $largo = 3; }
        else { $cp = (($c & 0x07) << 18) | ($b(1) << 12) | ($b(2) << 6) | $b(3); $largo = 4; }
        $i += $largo;
        $unidades = $cp >= 0x10000 ? [0xD800 + (($cp - 0x10000) >> 10), 0xDC00 + (($cp - 0x10000) & 0x3FF)] : [$cp];
        foreach ($unidades as $u) {
            if ($u < 0x80) $out .= chr($u);
            elseif ($u < 0x800) $out .= chr(0xC0 | ($u >> 6)) . chr(0x80 | ($u & 0x3F));
            else $out .= chr(0xE0 | ($u >> 12)) . chr(0x80 | (($u >> 6) & 0x3F)) . chr(0x80 | ($u & 0x3F));
        }
    }
    return $out;
}

function ms(): int { return (int)round(microtime(true) * 1000); }

/* Cambiar la clave, activarla o revocar equipos corta las sesiones abiertas de
   quienes deben escribirla, salvo la de quien hizo el cambio. */
function marcar_corte(array &$d, string $email): void {
    $d['settings']['acceso']['corte'] = ms();
    $d['settings']['acceso']['cortePor'] = $email;
    $salt = (string)($d['settings']['acceso']['salt'] ?? '');
    $d['equipos'] = $salt !== '' ? [$email => ['salt' => $salt, 'cuando' => ms()]] : [];
}

function revisar_cambio_clave(array &$d, array $antes, string $email): void {
    $a = is_array($antes['acceso'] ?? null) ? $antes['acceso'] : [];
    $n = is_array($d['settings']['acceso'] ?? null) ? $d['settings']['acceso'] : [];
    // Lo que maneja el servidor no lo pisa una copia vieja del navegador.
    foreach (['corte', 'cortePor'] as $k) {
        if (isset($a[$k]) && (int)($a['corte'] ?? 0) >= (int)($n['corte'] ?? 0)) $d['settings']['acceso'][$k] = $a[$k];
    }
    $cambio = ($a['salt'] ?? '') !== ($n['salt'] ?? '') || ($a['hash'] ?? '') !== ($n['hash'] ?? '')
        || (empty($a['habilitada']) && !empty($n['habilitada']))
        || (empty($a['exigirAdmin']) && !empty($n['exigirAdmin']));
    if ($cambio && isset($d['settings']['acceso'])) marcar_corte($d, $email);
}

function equipo_recordado(array $data, string $email): bool {
    $acc = $data['settings']['acceso'] ?? [];
    $r = $data['equipos'][$email] ?? null;
    if (!is_array($r) || ($r['salt'] ?? '') !== ($acc['salt'] ?? '')) return false;
    $dias = (int)($acc['recordarDias'] ?? 30);
    if ($dias > 0 && (microtime(true) * 1000 - (float)($r['cuando'] ?? 0)) > $dias * 86400000) return false;
    return true;
}

function agregar_log(array &$data, string $accion, string $detalle, string $quien): void {
    array_unshift($data['log'], [
        'id' => 'log_' . bin2hex(random_bytes(6)), 'accion' => $accion, 'detalle' => $detalle,
        'quien' => $quien, 'cuando' => (int)round(microtime(true) * 1000),
    ]);
    $data['log'] = array_slice($data['log'], 0, 500);
}

/* ====================================================== Qué ve y qué cambia cada rol */

/* Copia de los datos para el navegador: nunca la clave de Anthropic; a quien no
   administra, tampoco el hash de la clave del Departamento, los equipos, la
   bitácora ni la lista de usuarios (solo su propia ficha). */
function datos_para(array $data, array $ses): array {
    $s = is_array($data['settings']) ? $data['settings'] : [];
    if (isset($s['llm']) && is_array($s['llm'])) {
        $s['llm']['hasKey'] = !empty($s['llm']['apiKey']);
        $s['llm']['apiKey'] = '';
    }
    if ($ses['rol'] !== 'admin') {
        if (isset($s['acceso']) && is_array($s['acceso'])) {
            $s['acceso']['definida'] = !empty($s['acceso']['hash']);
            $s['acceso']['hash'] = '';
            $s['acceso']['salt'] = '';
        }
        $data['equipos'] = new stdClass();
        $yo = buscar_usuario($data['users'], $ses['email']);
        $data['users'] = $yo ? [$yo] : [];
        $data['log'] = [];   // la bitácora (quién hizo qué) se ve solo en Administración
    }
    $data['settings'] = $s ?: new stdClass();
    if (is_array($data['equipos']) && !$data['equipos']) $data['equipos'] = new stdClass();
    return $data;
}

const SETTINGS_SECRETARIA = ['roster', 'grupos', 'taxonomia', 'seedVersion'];

function fusionar_settings(array $guardado, mixed $nuevo, string $rol): array {
    if (!is_array($nuevo)) return $guardado;
    if ($rol !== 'admin') {
        foreach (SETTINGS_SECRETARIA as $k) if (array_key_exists($k, $nuevo)) $guardado[$k] = $nuevo[$k];
        return $guardado;
    }
    $res = $nuevo;
    // La clave de Anthropic solo se cambia escribiendo una nueva o se borra a propósito.
    $llmNuevo = is_array($nuevo['llm'] ?? null) ? $nuevo['llm'] : [];
    $llmViejo = is_array($guardado['llm'] ?? null) ? $guardado['llm'] : [];
    $clave = (string)($llmViejo['apiKey'] ?? '');
    if (!empty($llmNuevo['borrarClave'])) $clave = '';
    elseif (is_string($llmNuevo['apiKey'] ?? null) && trim($llmNuevo['apiKey']) !== '') $clave = trim($llmNuevo['apiKey']);
    unset($llmNuevo['hasKey'], $llmNuevo['borrarClave']);
    $llmNuevo['apiKey'] = $clave;
    $res['llm'] = $llmNuevo;
    if (isset($res['acceso']) && is_array($res['acceso'])) unset($res['acceso']['definida']);
    return $res;
}

/* La bitácora solo crece: se juntan las entradas del navegador con las del disco. */
function fusionar_log(array $guardado, mixed $nuevo): array {
    if (!is_array($nuevo)) return $guardado;
    $porId = [];
    foreach (array_merge($guardado, $nuevo) as $e) {
        if (is_array($e) && !empty($e['id'])) $porId[(string)$e['id']] = $e;
    }
    $lista = array_values($porId);
    usort($lista, fn($a, $b) => ((int)($b['cuando'] ?? 0)) <=> ((int)($a['cuando'] ?? 0)));
    return array_slice($lista, 0, 500);
}

/* ====================================================== Asistente con Claude */

function preguntar_claude(array $settings, array $pedido): array {
    $llm = is_array($settings['llm'] ?? null) ? $settings['llm'] : [];
    if (empty($llm['enabled']) || empty($llm['apiKey'])) fail(400, 'El asistente con Claude no está conectado. Actívalo en Administración.', 'ia_apagada');
    $sistema = substr((string)($pedido['system'] ?? ''), 0, 4000);
    $texto = substr((string)($pedido['prompt'] ?? ''), 0, 60000);
    $max = max(50, min(1500, (int)($pedido['max_tokens'] ?? 700)));
    if ($texto === '') fail(400, 'Falta la pregunta.');
    $cuerpo = json_encode([
        'model' => (string)($llm['model'] ?? 'claude-haiku-4-5-20251001'),
        'max_tokens' => $max,
        'system' => $sistema,
        'messages' => [['role' => 'user', 'content' => $texto]],
    ], JSON_UNESCAPED_UNICODE);
    $cabeceras = ['content-type: application/json', 'x-api-key: ' . $llm['apiKey'], 'anthropic-version: 2023-06-01'];
    $resp = false; $codigo = 0;
    if (function_exists('curl_init')) {
        $ch = curl_init('https://api.anthropic.com/v1/messages');
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $cuerpo, CURLOPT_HTTPHEADER => $cabeceras,
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_CONNECTTIMEOUT => 8]);
        $resp = curl_exec($ch);
        $codigo = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    } else {
        $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", $cabeceras), 'content' => $cuerpo, 'timeout' => 60, 'ignore_errors' => true]]);
        $resp = @file_get_contents('https://api.anthropic.com/v1/messages', false, $ctx);
        foreach (($http_response_header ?? []) as $h) if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $codigo = (int)$m[1];
    }
    if (!is_string($resp) || $codigo !== 200) fail(502, 'Claude no respondió (código ' . $codigo . '). Revisa la clave o intenta más tarde.', 'ia_error');
    $d = json_decode($resp, true);
    $txt = '';
    foreach ((is_array($d['content'] ?? null) ? $d['content'] : []) as $b) $txt .= (string)($b['text'] ?? '');
    return ['ok' => true, 'texto' => $txt];
}

/* ====================================================== Rutas */

try {
    ensure_storage($dataDir, $filesDir, $dataFile, $emptyData);

    $action = strtolower(trim((string)($_GET['action'] ?? 'status')));
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

    if ($action === 'status') {
        if ($method !== 'GET') fail(405, 'Método no permitido.');
        $size = is_file($dataFile) ? filesize($dataFile) : 0;
        if (is_dir($filesDir)) {
            foreach (new DirectoryIterator($filesDir) as $item) if ($item->isFile()) $size += $item->getSize();
        }
        json_response(200, [
            'ok' => true,
            'dataFile' => 'data/actas-consejo-diinf.json',
            'bytes' => (int)$size,
            'modified' => is_file($dataFile) ? ((int)filemtime($dataFile) * 1000) : 0,
            'writable' => is_writable($dataDir) && is_writable($dataFile),
            'openssl' => function_exists('openssl_verify'),
        ]);
    }

    /* ---------------------------------------------------- Ingreso */
    if ($action === 'login') {
        if ($method !== 'POST') fail(405, 'Método no permitido.');
        $pedido = read_json_body(65536);
        $carga = verificar_token_google((string)($pedido['credential'] ?? ''));
        $email = strtolower((string)($carga['email'] ?? ''));
        if (!correo_permitido($email, (string)($carga['hd'] ?? ''))) {
            fail(403, 'Esa cuenta no tiene acceso a esta aplicación. Entra con tu cuenta USACH.', 'dominio');
        }
        $nombre = (string)($carga['name'] ?? $email);
        $clave = isset($pedido['clave']) ? (string)$pedido['clave'] : null;
        $recordar = !empty($pedido['recordar']);

        // Espera creciente tras cada clave fallida, por correo.
        $intentos = leer_privado('.intentos.php', []);
        $mio = is_array($intentos[$email] ?? null) ? $intentos[$email] : ['n' => 0, 'hasta' => 0];
        if ($clave !== null && (int)$mio['hasta'] > time()) {
            fail(429, 'Demasiados intentos fallidos. Espera ' . ((int)$mio['hasta'] - time()) . ' segundos.', 'espera', ['espera' => (int)$mio['hasta'] - time()]);
        }

        $resultado = null;
        modify_data($dataFile, $lockFile, $emptyData, function (array $data) use ($email, $nombre, $clave, $recordar, &$resultado, &$mio) {
            $users = $data['users'];
            $u = buscar_usuario($users, $email);
            $semillas = array_map('strtolower', ADMINS_INICIALES);
            if ($u === null) {
                // Primer ingreso: queda como Comité (solo lectura). Si todavía no hay
                // ningún usuario y no hay administradores iniciales, el primero administra.
                $esAdmin = in_array($email, $semillas, true) || (!$users && !$semillas);
                $u = ['email' => $email, 'name' => $nombre, 'role' => $esAdmin ? 'admin' : 'comite', 'primerIngreso' => (int)round(microtime(true) * 1000)];
                $users[] = $u;
                agregar_log($data, 'ingreso', 'Nuevo usuario: ' . $email . ' (' . ($esAdmin ? 'Administrador' : 'Comité') . ')', $email);
            }
            $rol = in_array($email, $semillas, true) ? 'admin' : norm_rol($u['role'] ?? '');
            $acc = is_array($data['settings']['acceso'] ?? null) ? $data['settings']['acceso'] : [];
            if (clave_pendiente($acc, $rol)) {
                $resultado = ['pendiente' => true];
                $data['users'] = $users;
                return $data;
            }
            if (clave_requerida($acc, $rol) && !equipo_recordado($data, $email)) {
                if ($clave === null) {
                    $resultado = ['ok' => false, 'necesitaClave' => true, 'pista' => (string)($acc['pista'] ?? ''), 'recordarDias' => (int)($acc['recordarDias'] ?? 30)];
                    $data['users'] = $users;
                    return $data;
                }
                if (!hash_equals((string)$acc['hash'], derivar_clave($clave, (string)$acc['salt'], (int)($acc['iter'] ?? 15000)))) {
                    $mio = ['n' => (int)$mio['n'] + 1, 'hasta' => time() + min(((int)$mio['n'] + 1) ** 2 * 2, 120)];
                    agregar_log($data, 'acceso', 'Clave incorrecta (' . $email . ')', $email);
                    $resultado = ['error' => true];
                    $data['users'] = $users;
                    return $data;
                }
                $mio = ['n' => 0, 'hasta' => 0];
                agregar_log($data, 'acceso', 'Clave correcta', $email);
                if ($recordar) $data['equipos'][$email] = ['salt' => (string)$acc['salt'], 'cuando' => (int)round(microtime(true) * 1000)];
            }
            foreach ($users as &$x) {
                if (strtolower((string)($x['email'] ?? '')) === $email) { $x['name'] = $nombre; $x['ultimoIngreso'] = (int)round(microtime(true) * 1000); $x['role'] = norm_rol($x['role'] ?? ''); }
            }
            unset($x);
            $data['users'] = $users;
            $resultado = ['ok' => true, 'rol' => $rol];
            return $data;
        });
        if ($clave !== null) {
            // Solo se guardan los correos con una espera vigente, para que el archivo no crezca.
            $intentos = array_filter($intentos, fn($x) => is_array($x) && (int)($x['hasta'] ?? 0) > time() - 3600);
            if ((int)$mio['n'] > 0) $intentos[$email] = $mio; else unset($intentos[$email]);
            escribir_privado('.intentos.php', $intentos);
        }
        if (!empty($resultado['pendiente'])) {
            fail(403, 'El Departamento activó una clave de acceso, pero todavía no la define. Pídesela a la secretaría o a un administrador del sistema.', 'clave_pendiente');
        }
        if (!empty($resultado['error'])) {
            fail(401, 'Clave incorrecta.' . ($mio['n'] >= 3 ? ' Si la olvidaste, pídela a la secretaría del Departamento.' : ''), 'clave_incorrecta', ['espera' => max(0, (int)$mio['hasta'] - time())]);
        }
        if (empty($resultado['ok'])) json_response(200, $resultado);
        $exp = time() + HORAS_SESION * 3600;
        json_response(200, [
            'ok' => true,
            'token' => firmar(['e' => $email, 'x' => $exp, 'i' => time()], 'sesion'),
            'expira' => $exp * 1000,
            'usuario' => ['email' => $email, 'name' => $nombre, 'role' => $resultado['rol']],
        ]);
    }

    /* Todo lo demás exige sesión. */
    $data = read_data($dataFile, $lockFile, $emptyData);
    $ses = sesion_actual($data);
    $editor = puede_editar($ses['rol']);
    $admin = $ses['rol'] === 'admin';

    if ($action === 'sesion') {
        json_response(200, ['ok' => true, 'usuario' => ['email' => $ses['email'], 'name' => $ses['nombre'], 'role' => $ses['rol']]]);
    }

    if ($action === 'data') {
        if ($method === 'GET') json_response(200, datos_para($data, $ses));
        if ($method === 'PUT' || $method === 'POST') {
            if (!$editor) fail(403, 'Tu rol es de solo lectura.', 'solo_lectura');
            $value = read_json_body(MAX_JSON);
            if (!is_array($value)) fail(400, 'El cuerpo debe ser un objeto JSON.');
            $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($value, $ses, $admin) {
                if (isset($value['actas']) && is_array($value['actas'])) $d['actas'] = $value['actas'];
                $antes = is_array($d['settings']) ? $d['settings'] : [];
                $d['settings'] = fusionar_settings($antes, $value['settings'] ?? null, $ses['rol']);
                if ($admin) revisar_cambio_clave($d, $antes, $ses['email']);
                $d['log'] = fusionar_log($d['log'], $value['log'] ?? null);
                return $d;   // usuarios y equipos los lleva el servidor (action=usuario y login)
            });
            json_response(200, ['ok' => true, 'revision' => $saved['_revision'], 'actualizadoEn' => $saved['actualizadoEn']]);
        }
        fail(405, 'Método no permitido.');
    }

    if ($action === 'acta') {
        $id = safe_id($_GET['id'] ?? null);
        if (!$editor) fail(403, 'Tu rol es de solo lectura.', 'solo_lectura');
        if ($method === 'PUT' || $method === 'POST') {
            $acta = read_json_body(MAX_JSON);
            if (!is_array($acta)) fail(400, 'El acta debe ser un objeto JSON.');
            if ((string)($acta['id'] ?? '') !== $id) fail(400, 'El identificador del acta no coincide.');
            $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($acta, $id) {
                $found = false; $result = [];
                foreach ($d['actas'] as $current) {
                    if (is_array($current) && (string)($current['id'] ?? '') === $id) { $result[] = $acta; $found = true; }
                    else $result[] = $current;
                }
                if (!$found) array_unshift($result, $acta);
                $d['actas'] = $result;
                return $d;
            });
            json_response(200, ['ok' => true, 'revision' => $saved['_revision'], 'actualizadoEn' => $saved['actualizadoEn']]);
        }
        if ($method === 'DELETE') {
            $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($id) {
                $d['actas'] = array_values(array_filter($d['actas'], fn($a) => !is_array($a) || (string)($a['id'] ?? '') !== $id));
                return $d;
            });
            json_response(200, ['ok' => true, 'revision' => $saved['_revision'], 'actualizadoEn' => $saved['actualizadoEn']]);
        }
        fail(405, 'Método no permitido.');
    }

    if ($action === 'field') {
        if ($method !== 'PUT' && $method !== 'POST') fail(405, 'Método no permitido.');
        $field = trim((string)($_GET['field'] ?? ''));
        $allowed = ['users', 'settings', 'log', 'equipos', 'actas'];
        if (!in_array($field, $allowed, true)) fail(400, 'Campo de datos no válido.');
        $value = read_json_body(MAX_JSON);
        if (in_array($field, ['users', 'log', 'actas'], true) && !is_array($value)) fail(400, 'El campo debe ser una lista.');
        if (in_array($field, ['settings', 'equipos'], true) && !is_array($value)) fail(400, 'El campo debe ser un objeto.');
        if ($field === 'equipos' || $field === 'users' || ($field === 'log' && !$editor)) {
            // Los equipos y los usuarios los lleva el servidor: el ingreso registra a
            // cada persona y action=usuario cambia roles uno por uno. Una lista
            // completa mandada desde un navegador podía borrar a quien se registró
            // después de que ese navegador cargó los datos.
            json_response(200, ['ok' => true, 'revision' => $data['_revision'], 'actualizadoEn' => $data['actualizadoEn'], 'ignorado' => true]);
        }
        if (($field === 'actas' || $field === 'settings') && !$editor) fail(403, 'Tu rol es de solo lectura.', 'solo_lectura');
        $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($field, $value, $ses, $admin) {
            if ($field === 'actas') $d['actas'] = $value;
            elseif ($field === 'settings') {
                $antes = is_array($d['settings']) ? $d['settings'] : [];
                $d['settings'] = fusionar_settings($antes, $value, $ses['rol']);
                if ($admin) revisar_cambio_clave($d, $antes, $ses['email']);
            }
            elseif ($field === 'log') $d['log'] = fusionar_log($d['log'], $value);
            return $d;
        });
        json_response(200, ['ok' => true, 'revision' => $saved['_revision'], 'actualizadoEn' => $saved['actualizadoEn']]);
    }

    /* Usuarios, de a uno: lista, alta o cambio de rol, y baja. */
    if ($action === 'usuarios') {
        if (!$admin) fail(403, 'Solo un administrador ve la lista de usuarios.', 'solo_admin');
        json_response(200, ['ok' => true, 'users' => $data['users']]);
    }
    if ($action === 'usuario') {
        if (!$admin) fail(403, 'Solo un administrador cambia usuarios.', 'solo_admin');
        if ($method === 'POST') {
            $pedido = read_json_body(65536);
            $email = strtolower(trim((string)($pedido['email'] ?? '')));
            $rol = norm_rol($pedido['role'] ?? 'comite');
            if (!preg_match('/^[^@\s]+@[^@\s]+\.[^@\s]+$/', $email)) fail(400, 'Ese correo no es válido.');
            $dom = substr($email, strrpos($email, '@') + 1);
            $dominioOk = in_array($email, array_map('strtolower', CORREOS_PERMITIDOS), true);
            foreach (DOMINIOS_PERMITIDOS as $dd) { $dd = strtolower($dd); if ($dom === $dd || str_ends_with($dom, '.' . $dd)) $dominioOk = true; }
            if (!$dominioOk) fail(400, 'Solo cuentas de ' . implode(', ', DOMINIOS_PERMITIDOS) . '.');
            if ($email === $ses['email'] && $rol !== 'admin') fail(400, 'No puedes cambiar tu propio rol.');
            $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($email, $rol, $ses) {
                $hay = false;
                $admins = count(array_filter($d['users'], fn($u) => is_array($u) && norm_rol($u['role'] ?? '') === 'admin'));
                foreach ($d['users'] as &$u) {
                    if (!is_array($u) || strtolower((string)($u['email'] ?? '')) !== $email) continue;
                    $hay = true;
                    if (norm_rol($u['role'] ?? '') === 'admin' && $rol !== 'admin' && $admins <= 1) {
                        fail(400, 'Tiene que quedar al menos un administrador. Nombra otro antes de cambiar este.');
                    }
                    $u['role'] = $rol;
                }
                unset($u);
                if (!$hay) $d['users'][] = ['email' => $email, 'name' => $email, 'role' => $rol, 'primerIngreso' => null];
                agregar_log($d, $hay ? 'rol' : 'usuario', $email . ($hay ? ' ahora es ' : ' agregado como ') . ['admin' => 'Administrador', 'secretaria' => 'Secretaría de Dirección', 'comite' => 'Comité'][$rol], $ses['email']);
                return $d;
            });
            json_response(200, ['ok' => true, 'users' => $saved['users']]);
        }
        if ($method === 'DELETE') {
            $email = strtolower(trim((string)($_GET['email'] ?? '')));
            if ($email === '' || $email === $ses['email']) fail(400, 'No puedes quitarte el acceso a ti mismo.');
            $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($email, $ses) {
                $u = buscar_usuario($d['users'], $email);
                if ($u === null) return $d;
                $admins = count(array_filter($d['users'], fn($x) => is_array($x) && norm_rol($x['role'] ?? '') === 'admin'));
                if (norm_rol($u['role'] ?? '') === 'admin' && $admins <= 1) fail(400, 'Es el único administrador. Nombra otro antes de quitarle el acceso.');
                $d['users'] = array_values(array_filter($d['users'], fn($x) => !is_array($x) || strtolower((string)($x['email'] ?? '')) !== $email));
                unset($d['equipos'][$email]);
                agregar_log($d, 'usuario', 'Acceso quitado a ' . $email, $ses['email']);
                return $d;
            });
            json_response(200, ['ok' => true, 'users' => $saved['users']]);
        }
        fail(405, 'Método no permitido.');
    }

    if ($action === 'revocar') {
        if ($method !== 'POST') fail(405, 'Método no permitido.');
        if (!$admin) fail(403, 'Solo un administrador puede revocar los equipos recordados.', 'solo_admin');
        $saved = modify_data($dataFile, $lockFile, $emptyData, function (array $d) use ($ses) {
            if (!is_array($d['settings'])) $d['settings'] = [];
            marcar_corte($d, $ses['email']);
            agregar_log($d, 'clave', 'Se revocaron los equipos recordados', $ses['email']);
            return $d;
        });
        json_response(200, ['ok' => true, 'revision' => $saved['_revision']]);
    }

    if ($action === 'preguntar') {
        if ($method !== 'POST') fail(405, 'Método no permitido.');
        json_response(200, preguntar_claude(is_array($data['settings']) ? $data['settings'] : [], (array)read_json_body(200000)));
    }

    if ($action === 'files') {
        if ($method !== 'GET') fail(405, 'Método no permitido.');
        $items = [];
        foreach (new DirectoryIterator($filesDir) as $item) {
            if ($item->isFile() && !str_ends_with($item->getFilename(), '.meta.json')) {
                $items[] = ['id' => $item->getFilename(), 'size' => $item->getSize()];
            }
        }
        json_response(200, ['ok' => true, 'files' => $items]);
    }

    if ($action === 'file') {
        $id = safe_id($_GET['id'] ?? null);
        $target = $filesDir . DIRECTORY_SEPARATOR . $id;
        $metaFile = $target . '.meta.json';
        if ($method === 'GET') {
            if (!is_file($target)) fail(404, 'Archivo no encontrado.');
            $meta = [];
            if (is_file($metaFile)) {
                $tmp = json_decode((string)file_get_contents($metaFile), true);
                if (is_array($tmp)) $meta = $tmp;
            }
            header('Content-Type: ' . ((string)($meta['contentType'] ?? 'application/octet-stream')));
            header('Content-Length: ' . filesize($target));
            if (!empty($meta['name'])) header('X-File-Name: ' . rawurlencode((string)$meta['name']));
            readfile($target);
            exit;
        }
        if (!$editor) fail(403, 'Tu rol es de solo lectura.', 'solo_lectura');
        if ($method === 'PUT' || $method === 'POST') {
            $payload = read_body(MAX_FILE);
            atomic_write_bytes($target, $payload);
            atomic_write_json($metaFile, [
                'contentType' => substr(header_value('X-Content-Type', 'application/octet-stream'), 0, 200),
                'name' => substr(rawurldecode(header_value('X-File-Name', 'archivo')), 0, 240),
                'updated' => (int)round(microtime(true) * 1000),
            ]);
            json_response(200, ['ok' => true, 'id' => $id, 'size' => strlen($payload)]);
        }
        if ($method === 'DELETE') {
            if (is_file($target)) @unlink($target);
            if (is_file($metaFile)) @unlink($metaFile);
            json_response(200, ['ok' => true]);
        }
        fail(405, 'Método no permitido.');
    }

    fail(404, 'Ruta no encontrada.');
} catch (Throwable $e) {
    fail(500, $e->getMessage());
}
