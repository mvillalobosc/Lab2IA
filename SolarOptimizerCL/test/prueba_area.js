// Comprueba la superficie que calcula la app (areaAnillo de src/mapa.js) con un método independiente:
// integración numérica por franjas del elemento de área del elipsoide WGS84, M(φ)·N(φ)·cos φ dφ dλ,
// sobre el mismo polígono (lados rectos en latitud y longitud). Cada franja mide el ancho del polígono
// en longitud con la regla par-impar; con 20.000 franjas el error de la propia referencia ronda 1e-4 %.
// También revisa seCruza (lados que se cruzan) y un rectángulo de 100 m x 50 m en Santiago.
// Uso: node test/prueba_area.js
const fs = require('fs');
const path = require('path');
const fuente = fs.readFileSync(path.join(__dirname, '..', 'src', 'mapa.js'), 'utf8');
function extraer(nombre, cierre) {
  const ini = fuente.indexOf('  function ' + nombre + '(pts) {');
  const fin = fuente.indexOf(cierre, ini) + cierre.length;
  return new Function(fuente.slice(ini, fin) + '\nreturn ' + nombre + ';')();
}
const areaAnillo = extraer('areaAnillo', '    return Math.abs(A);\n  }');
const seCruza = extraer('seCruza', '    return false;\n  }');

const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), rad = Math.PI / 180;
function areaReferencia(pts, franjas) {
  const lats = pts.map((p) => p[0]);
  const p0 = Math.min(...lats), p1 = Math.max(...lats), d = (p1 - p0) / franjas;
  let A = 0;
  for (let s = 0; s < franjas; s++) {
    const phi = p0 + (s + 0.5) * d, cortes = [];
    for (let i = 0; i < pts.length; i++) {
      const u = pts[i], v = pts[(i + 1) % pts.length];
      if ((u[0] > phi) !== (v[0] > phi)) cortes.push(u[1] + (v[1] - u[1]) * (phi - u[0]) / (v[0] - u[0]));
    }
    cortes.sort((x, y) => x - y);
    let ancho = 0;
    for (let k = 0; k + 1 < cortes.length; k += 2) ancho += cortes[k + 1] - cortes[k];
    const sn = Math.sin(phi * rad), w = Math.sqrt(1 - e2 * sn * sn);
    const M = a * (1 - e2) / (w * w * w), N = a / w;
    A += ancho * rad * M * N * Math.cos(phi * rad) * d * rad;
  }
  return A;
}
let semilla = 12345;
const azar = () => (semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648;

const filas = [];
let peor = 0;
for (const L of [10, 50, 200, 1000, 5000]) {
  let maxDif = 0;
  for (const lat0 of [-18.5, -33.45, -41.5, -53.2]) {
    for (let k = 0; k < 25; k++) {
      // polígono estrellado al azar (puede ser cóncavo), de 3 a 12 vértices; los ángulos se sortean hasta
      // que ningún salto entre vértices vecinos supere media vuelta, así el centro queda dentro y el
      // polígono es simple (sin lados cruzados)
      const n = 3 + Math.floor(azar() * 10), lon0 = -70.6;
      let ang;
      do {
        ang = Array.from({ length: n }, () => azar() * 2 * Math.PI).sort((x, y) => x - y);
      } while (Math.max(...ang.map((t, i) => (i ? t - ang[i - 1] : t + 2 * Math.PI - ang[n - 1]))) >= Math.PI);
      const pts = ang.map((t) => {
        const r = L * (0.3 + 0.7 * azar());
        return [lat0 + (r * Math.sin(t)) / 111320, lon0 + (r * Math.cos(t)) / (111320 * Math.cos(lat0 * rad))];
      });
      const ap = areaAnillo(pts), ref = areaReferencia(pts, 20000);
      maxDif = Math.max(maxDif, Math.abs(ap - ref) / ref);
    }
  }
  peor = Math.max(peor, maxDif);
  filas.push({ tamano_m: L, diferencia_maxima_pct: Number((maxDif * 100).toExponential(2)) });
}
console.table(filas);
const lat = -33.45, mLat = 111132.954 - 559.822 * Math.cos(2 * lat * rad), mLon = 111412.84 * Math.cos(lat * rad);
const rect = [[lat, -70.6], [lat, -70.6 + 100 / mLon], [lat + 50 / mLat, -70.6 + 100 / mLon], [lat + 50 / mLat, -70.6]];
console.log('rectángulo de 100 m x 50 m en Santiago:', areaAnillo(rect).toFixed(2), 'm²');
const cuadrado = [[0, 0], [0, 1e-4], [1e-4, 1e-4], [1e-4, 0]];
const corbata = [[0, 0], [1e-4, 1e-4], [0, 1e-4], [1e-4, 0]];
console.log('seCruza: cuadrado', seCruza(cuadrado), '| corbata', seCruza(corbata));
const ok = peor < 1e-5 && Math.abs(areaAnillo(rect) - 5000) < 5 && !seCruza(cuadrado) && seCruza(corbata);
console.log(ok ? 'OK' : 'FALLA');
process.exit(ok ? 0 : 1);
