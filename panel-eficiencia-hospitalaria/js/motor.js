/* =====================================================================
   Panel de eficiencia hospitalaria: motor de cálculo
   Todo corre en el navegador, sin servidor. Este archivo no toca la página:
   recibe números y devuelve números, así que también se puede probar en Node.

   Contenido
     · Simplex de dos fases (tableau denso, regla de Bland) para los modelos DEA.
     · DEA envolvente (retornos constantes o variables, orientación a entradas o a
       salidas) con segunda etapa de holguras, pares de referencia y metas.
     · Índice de Malmquist (Färe et al., 1994) con retornos constantes y su
       descomposición en cambio de eficiencia y cambio técnico.
     · SFA Cobb-Douglas con ineficiencia semi-normal (Aigner, Lovell y Schmidt, 1977)
       por máxima verosimilitud, con eficiencias de Battese y Coelli (1988).
     · PCA sobre la matriz de correlaciones, k-medias (k-means++) y silueta.
     · Mínimos cuadrados con errores estándar robustos HC1.
     · Funciones de distribución normal y t de Student.
   ===================================================================== */
(function (raiz) {
'use strict';

const TOL = 1e-9;

/* ------------------------------------------------------------------ simplex
   Minimiza c·x sujeto a A x (rel) b, x >= 0, con rel[i] en '<=', '>=' o '='.
   Fase 1 minimiza la suma de las variables artificiales; fase 2, el objetivo.
   La regla de Bland (menor índice) evita los ciclos que aparecen en DEA, donde
   la degeneración es la norma. Devuelve {estado, x, valor}. */
function simplex(c, A, rel, b) {
  const m = A.length, n = c.length;
  // filas con lado derecho no negativo
  const filas = [], rhs = [], tipos = [];
  for (let i = 0; i < m; i++) {
    let fila = A[i].slice(), bi = b[i], r = rel[i];
    if (bi < 0) { fila = fila.map(v => -v); bi = -bi; r = r === '<=' ? '>=' : r === '>=' ? '<=' : '='; }
    filas.push(fila); rhs.push(bi); tipos.push(r);
  }
  let nHolg = 0, nArt = 0;
  tipos.forEach(r => { if (r === '<=') nHolg++; else if (r === '>=') { nHolg++; nArt++; } else nArt++; });
  const N = n + nHolg + nArt;
  const T = filas.map(() => new Float64Array(N));
  const base = new Int32Array(m);
  const esArt = new Uint8Array(N);
  let ih = n, ia = n + nHolg;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) T[i][j] = filas[i][j];
    if (tipos[i] === '<=') { T[i][ih] = 1; base[i] = ih++; }
    else if (tipos[i] === '>=') { T[i][ih++] = -1; T[i][ia] = 1; esArt[ia] = 1; base[i] = ia++; }
    else { T[i][ia] = 1; esArt[ia] = 1; base[i] = ia++; }
  }
  const B = Float64Array.from(rhs);

  function pivotear(pr, pc) {
    const fp = T[pr], piv = fp[pc];
    for (let j = 0; j < N; j++) fp[j] /= piv;
    B[pr] /= piv;
    for (let i = 0; i < m; i++) {
      if (i === pr) continue;
      const f = T[i][pc];
      if (Math.abs(f) < 1e-15) continue;
      const fi = T[i];
      for (let j = 0; j < N; j++) fi[j] -= f * fp[j];
      B[i] -= f * B[pr];
    }
    base[pr] = pc;
  }
  function optimizar(costo, permitida) {
    for (let it = 0; it < 50000; it++) {
      // costos reducidos r_j = c_j - c_B · T_j ; entra el menor índice con r_j < 0
      let entra = -1;
      for (let j = 0; j < N; j++) {
        if (!permitida(j)) continue;
        let r = costo[j];
        for (let i = 0; i < m; i++) r -= costo[base[i]] * T[i][j];
        if (r < -TOL) { entra = j; break; }
      }
      if (entra < 0) return 'optimo';
      let sale = -1, mejor = Infinity;
      for (let i = 0; i < m; i++) {
        const a = T[i][entra];
        if (a > TOL) {
          const q = B[i] / a;
          if (q < mejor - 1e-12 || (Math.abs(q - mejor) <= 1e-12 && base[i] < base[sale])) { mejor = q; sale = i; }
        }
      }
      if (sale < 0) return 'no acotado';
      pivotear(sale, entra);
    }
    return 'iteraciones';
  }
  // fase 1
  if (nArt > 0) {
    const c1 = new Float64Array(N);
    for (let j = 0; j < N; j++) if (esArt[j]) c1[j] = 1;
    optimizar(c1, () => true);
    let suma = 0;
    for (let i = 0; i < m; i++) if (esArt[base[i]]) suma += B[i];
    if (suma > 1e-7) return { estado: 'infactible', x: null, valor: NaN };
    // sacar de la base las artificiales que quedaron en cero
    for (let i = 0; i < m; i++) {
      if (!esArt[base[i]]) continue;
      for (let j = 0; j < N; j++) if (!esArt[j] && Math.abs(T[i][j]) > 1e-9) { pivotear(i, j); break; }
    }
  }
  // fase 2
  const c2 = new Float64Array(N);
  for (let j = 0; j < n; j++) c2[j] = c[j];
  const est = optimizar(c2, j => !esArt[j]);
  if (est !== 'optimo') return { estado: est, x: null, valor: NaN };
  const x = new Float64Array(n);
  for (let i = 0; i < m; i++) if (base[i] < n) x[base[i]] = B[i];
  let valor = 0;
  for (let j = 0; j < n; j++) valor += c[j] * x[j];
  return { estado: 'optimo', x, valor };
}

/* ------------------------------------------------------------------ DEA
   Evalúa el punto (x0, y0) contra el conjunto de referencia (X, Y).
   X: matriz n x m de entradas, Y: n x s de salidas, todas positivas.
   Entrada: min θ  s.a.  Σλx ≤ θ x0, Σλy ≥ y0  (+ Σλ = 1 con VRS).
   Salida:  max φ  s.a.  Σλx ≤ x0,   Σλy ≥ φ y0 (+ Σλ = 1 con VRS).
   El puntaje es θ (entradas) o 1/φ (salidas), entre 0 y 1 cuando el punto
   pertenece a la referencia; fuera de ella puede superar 1 (Malmquist). */
function deaPunto(X, Y, x0, y0, rts, orient) {
  const n = X.length, m = x0.length, s = y0.length;
  const A = [], rel = [], b = [];
  const c = new Array(n + 1).fill(0);
  if (orient === 'in') {
    c[0] = 1;
    for (let i = 0; i < m; i++) { const f = [-x0[i]]; for (let j = 0; j < n; j++) f.push(X[j][i]); A.push(f); rel.push('<='); b.push(0); }
    for (let r = 0; r < s; r++) { const f = [0]; for (let j = 0; j < n; j++) f.push(Y[j][r]); A.push(f); rel.push('>='); b.push(y0[r]); }
  } else {
    c[0] = -1;
    for (let i = 0; i < m; i++) { const f = [0]; for (let j = 0; j < n; j++) f.push(X[j][i]); A.push(f); rel.push('<='); b.push(x0[i]); }
    for (let r = 0; r < s; r++) { const f = [-y0[r]]; for (let j = 0; j < n; j++) f.push(Y[j][r]); A.push(f); rel.push('>='); b.push(0); }
  }
  if (rts === 'VRS') { const f = [0]; for (let j = 0; j < n; j++) f.push(1); A.push(f); rel.push('='); b.push(1); }
  const sol = simplex(c, A, rel, b);
  if (sol.estado !== 'optimo') return { estado: sol.estado, puntaje: NaN };
  const t = sol.x[0];
  return { estado: 'optimo', theta: t, puntaje: orient === 'in' ? t : 1 / t, lambda: Array.from(sol.x.slice(1)) };
}

/* Segunda etapa: con θ (o φ) fijo, maximiza la suma de holguras.
   Los datos llegan escalados por la media de cada variable, así que la suma no
   depende de las unidades. Devuelve λ, holguras de entrada (s-) y de salida (s+). */
function deaHolguras(X, Y, x0, y0, rts, orient, t) {
  const n = X.length, m = x0.length, s = y0.length;
  const nv = n + m + s;
  const c = new Array(nv).fill(0);
  for (let k = n; k < nv; k++) c[k] = -1;
  const A = [], rel = [], b = [];
  for (let i = 0; i < m; i++) {
    const f = new Array(nv).fill(0);
    for (let j = 0; j < n; j++) f[j] = X[j][i];
    f[n + i] = 1; A.push(f); rel.push('='); b.push(orient === 'in' ? t * x0[i] : x0[i]);
  }
  for (let r = 0; r < s; r++) {
    const f = new Array(nv).fill(0);
    for (let j = 0; j < n; j++) f[j] = Y[j][r];
    f[n + m + r] = -1; A.push(f); rel.push('='); b.push(orient === 'in' ? y0[r] : t * y0[r]);
  }
  if (rts === 'VRS') { const f = new Array(nv).fill(0); for (let j = 0; j < n; j++) f[j] = 1; A.push(f); rel.push('='); b.push(1); }
  const sol = simplex(c, A, rel, b);
  if (sol.estado !== 'optimo') return null;
  return { lambda: Array.from(sol.x.slice(0, n)), sMenos: Array.from(sol.x.slice(n, n + m)), sMas: Array.from(sol.x.slice(n + m)), suma: -sol.valor };
}

/* DEA para todas las unidades de un grupo. X e Y en sus unidades originales.
   Devuelve, por unidad: puntaje, θ o φ, pares (índice y peso λ), holguras y
   metas en las unidades originales. */
function dea(X, Y, opciones) {
  const rts = (opciones && opciones.rts) || 'VRS';
  const orient = (opciones && opciones.orient) || 'in';
  const n = X.length;
  if (!n) return [];
  const m = X[0].length, s = Y[0].length;
  const ex = new Array(m).fill(0), ey = new Array(s).fill(0);
  X.forEach(f => f.forEach((v, i) => { ex[i] += v / n; }));
  Y.forEach(f => f.forEach((v, r) => { ey[r] += v / n; }));
  const Xs = X.map(f => f.map((v, i) => v / ex[i]));
  const Ys = Y.map(f => f.map((v, r) => v / ey[r]));
  const res = [];
  for (let o = 0; o < n; o++) {
    const p = deaPunto(Xs, Ys, Xs[o], Ys[o], rts, orient);
    if (p.estado !== 'optimo') { res.push({ puntaje: NaN, estado: p.estado }); continue; }
    let h = deaHolguras(Xs, Ys, Xs[o], Ys[o], rts, orient, p.theta);
    if (!h) {  // por tolerancia numérica: holguras directas desde la primera etapa
      const lam = p.lambda;
      const sm = [], sp = [];
      for (let i = 0; i < m; i++) { let a = 0; for (let j = 0; j < n; j++) a += lam[j] * Xs[j][i]; sm.push(Math.max(0, (orient === 'in' ? p.theta : 1) * Xs[o][i] - a)); }
      for (let r = 0; r < s; r++) { let a = 0; for (let j = 0; j < n; j++) a += lam[j] * Ys[j][r]; sp.push(Math.max(0, a - (orient === 'in' ? 1 : p.theta) * Ys[o][r])); }
      h = { lambda: lam, sMenos: sm, sMas: sp, suma: sm.concat(sp).reduce((a, v) => a + v, 0) };
    }
    const sMenos = h.sMenos.map((v, i) => (v < 1e-9 ? 0 : v * ex[i]));
    const sMas = h.sMas.map((v, r) => (v < 1e-9 ? 0 : v * ey[r]));
    const metaX = X[o].map((v, i) => (orient === 'in' ? p.theta * v : v) - sMenos[i]);
    const metaY = Y[o].map((v, r) => (orient === 'in' ? v : p.theta * v) + sMas[r]);
    const pares = [];
    h.lambda.forEach((l, j) => { if (l > 1e-6) pares.push({ j, lambda: l }); });
    pares.sort((a, b) => b.lambda - a.lambda);
    const pt = Math.min(1, p.puntaje);
    res.push({ puntaje: pt, theta: p.theta, pares, sMenos, sMas, metaX, metaY, sumaHolguras: h.suma,
               eficiente: pt > 1 - 1e-6 && h.suma < 1e-6 });
  }
  return res;
}

/* Malmquist con retornos constantes y medidas de Farrell orientadas a entradas.
   X1, Y1 (año base) y X2, Y2 (año de comparación) traen las mismas unidades en
   el mismo orden (panel balanceado). Con retornos constantes, la orientación no
   cambia el índice. M > 1 indica mejora de productividad. */
function malmquist(X1, Y1, X2, Y2) {
  const n = X1.length;
  if (!n) return [];
  const m = X1[0].length, s = Y1[0].length;
  const ex = new Array(m).fill(0), ey = new Array(s).fill(0);
  X1.concat(X2).forEach(f => f.forEach((v, i) => { ex[i] += v / (2 * n); }));
  Y1.concat(Y2).forEach(f => f.forEach((v, r) => { ey[r] += v / (2 * n); }));
  const esc = (M, e) => M.map(f => f.map((v, i) => v / e[i]));
  const a = esc(X1, ex), b = esc(Y1, ey), c = esc(X2, ex), d = esc(Y2, ey);
  const res = [];
  for (let o = 0; o < n; o++) {
    const e11 = deaPunto(a, b, a[o], b[o], 'CRS', 'in').puntaje;  // año 1 contra frontera 1
    const e22 = deaPunto(c, d, c[o], d[o], 'CRS', 'in').puntaje;  // año 2 contra frontera 2
    const e12 = deaPunto(a, b, c[o], d[o], 'CRS', 'in').puntaje;  // datos del año 2 contra frontera 1
    const e21 = deaPunto(c, d, a[o], b[o], 'CRS', 'in').puntaje;  // datos del año 1 contra frontera 2
    const M = Math.sqrt((e12 / e11) * (e22 / e21));
    const effch = e22 / e11;
    res.push({ e11, e22, e12, e21, malmquist: M, effch, techch: M / effch });
  }
  return res;
}

/* ------------------------------------------------------------------ distribuciones */
const RAIZ2PI = Math.sqrt(2 * Math.PI);
function densNormal(z) { return Math.exp(-0.5 * z * z) / RAIZ2PI; }
// F(t) = t + 1/(t + 2/(t + 3/(...))), para t > 0; Φ(-t) = φ(t) / F(t)  (Lentz modificado)
function fraccionMills(t) {
  const chico = 1e-300;
  let f = t, C = t, D = 0;
  for (let k = 1; k < 500; k++) {
    D = t + k * D; if (Math.abs(D) < chico) D = chico;
    C = t + k / C; if (Math.abs(C) < chico) C = chico;
    D = 1 / D;
    const delta = C * D;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return f;
}
// Φ por la serie de Marsaglia (2004) en |z| <= 3 y por la fracción continua en las colas
function Phi(z) {
  if (z < -3) return densNormal(z) / fraccionMills(-z);
  if (z > 3) return 1 - densNormal(z) / fraccionMills(z);
  let s = z, t = z, i = 1;
  const z2 = z * z;
  for (let k = 0; k < 300; k++) { i += 2; t *= z2 / i; const ns = s + t; if (ns === s) break; s = ns; }
  return 0.5 + s * densNormal(z);
}
function logPhi(z) {
  if (z < -3) return -0.5 * z * z - Math.log(RAIZ2PI) - Math.log(fraccionMills(-z));
  return Math.log(Phi(z));
}
// razón inversa de Mills φ(z)/Φ(z), estable en la cola izquierda
function razonMills(z) { return z < -3 ? fraccionMills(-z) : densNormal(z) / Phi(z); }

const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function fcBeta(a, b, x) {
  const chico = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < chico) d = chico;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < chico) d = chico;
    c = 1 + aa / c; if (Math.abs(c) < chico) c = chico;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < chico) d = chico;
    c = 1 + aa / c; if (Math.abs(c) < chico) c = chico;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-16) break;
  }
  return h;
}
// beta incompleta regularizada I_x(a, b)
function betaInc(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * fcBeta(a, b, x) / a : 1 - bt * fcBeta(b, a, 1 - x) / b;
}
// valor p bilateral de un estadístico t con gl grados de libertad
function pT(t, gl) { return betaInc(gl / 2, 0.5, gl / (gl + t * t)); }
// cuantil de la t: el valor q con P(|T| > q) = alfa
function cuantilT(alfa, gl) {
  let lo = 0, hi = 1000;
  for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (pT(mid, gl) > alfa) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
function pNormal(z) { return 2 * Phi(-Math.abs(z)); }

/* ------------------------------------------------------------------ álgebra */
function transponer(A) { return A[0].map((_, j) => A.map(f => f[j])); }
function mult(A, B) {
  const n = A.length, k = B.length, m = B[0].length;
  const C = Array.from({ length: n }, () => new Array(m).fill(0));
  for (let i = 0; i < n; i++) for (let l = 0; l < k; l++) { const a = A[i][l]; if (a === 0) continue; for (let j = 0; j < m; j++) C[i][j] += a * B[l][j]; }
  return C;
}
// inversa por Gauss-Jordan con pivoteo parcial; null si la matriz es singular
function inversa(M) {
  const n = M.length;
  const A = M.map((f, i) => f.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    if (Math.abs(A[p][c]) < 1e-12) return null;
    [A[c], A[p]] = [A[p], A[c]];
    const piv = A[c][c];
    for (let j = 0; j < 2 * n; j++) A[c][j] /= piv;
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const f = A[i][c];
      if (f === 0) continue;
      for (let j = 0; j < 2 * n; j++) A[i][j] -= f * A[c][j];
    }
  }
  return A.map(f => f.slice(n));
}

/* ------------------------------------------------------------------ MCO con HC1
   y: vector, X: matriz n x k (con o sin intercepto, según quien llama).
   Errores robustos HC1: n/(n-k) (X'X)^-1 X' diag(e²) X (X'X)^-1.
   Los valores p usan la t de Student con n - k grados de libertad. */
function mco(y, X) {
  const n = y.length, k = X[0].length;
  const Xt = transponer(X);
  const XtXi = inversa(mult(Xt, X));
  if (!XtXi) return null;
  const Xty = Xt.map(f => f.reduce((a, v, i) => a + v * y[i], 0));
  const beta = XtXi.map(f => f.reduce((a, v, j) => a + v * Xty[j], 0));
  const ajuste = X.map(f => f.reduce((a, v, j) => a + v * beta[j], 0));
  const e = y.map((v, i) => v - ajuste[i]);
  const ym = y.reduce((a, v) => a + v, 0) / n;
  const sct = y.reduce((a, v) => a + (v - ym) ** 2, 0);
  const scr = e.reduce((a, v) => a + v * v, 0);
  const carne = Array.from({ length: k }, () => new Array(k).fill(0));
  for (let i = 0; i < n; i++) { const e2 = e[i] * e[i]; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) carne[a][b] += X[i][a] * X[i][b] * e2; }
  const V = mult(mult(XtXi, carne), XtXi).map(f => f.map(v => v * n / (n - k)));
  const gl = n - k;
  const q = cuantilT(0.05, gl);
  const coef = beta.map((b, j) => {
    const se = Math.sqrt(Math.max(V[j][j], 0));
    const t = b / se;
    return { coef: b, se, t, p: pT(t, gl), li: b - q * se, ls: b + q * se };
  });
  const r2 = 1 - scr / sct;
  return { coef, r2, r2aj: 1 - (1 - r2) * (n - 1) / gl, n, k, gl, residuos: e };
}

/* ------------------------------------------------------------------ SFA
   ln y = β0 + Σ βk ln xk + v - u,  v ~ N(0, σv²),  u ~ N+(0, σu²).
   Parámetros de la verosimilitud: β, ln σ y ln λ, con σ² = σu² + σv² y λ = σu/σv.
   ll = n ln √(2/π) - n ln σ - Σ ε²/(2σ²) + Σ ln Φ(-ελ/σ).
   Se maximiza con BFGS y gradiente analítico desde mínimos cuadrados ajustados
   por momentos. Los errores estándar salen de la hessiana numérica. */
function sfa(yLog, XLog) {
  const n = yLog.length;
  const X = XLog.map(f => [1].concat(f));
  const k = X[0].length;
  const ols = mco(yLog, X);
  if (!ols) return null;
  const e = ols.residuos;
  const m2 = e.reduce((a, v) => a + v * v, 0) / n;
  const m3 = e.reduce((a, v) => a + v * v * v, 0) / n;
  const asimetria = m3 / Math.pow(m2, 1.5);
  const base = { n, k, asimetria, betaMco: ols.coef.map(c => c.coef) };
  if (m3 >= 0) {
    // con asimetría positiva el máximo está en σu = 0: no se detecta ineficiencia
    return Object.assign(base, { sinIneficiencia: true, beta: ols.coef.map(c => c.coef), te: new Array(n).fill(1) });
  }
  const c1 = Math.sqrt(2 / Math.PI) * (1 - 4 / Math.PI);
  let su = Math.cbrt(m3 / c1);
  let sv2 = m2 - (1 - 2 / Math.PI) * su * su;
  if (!(sv2 > 0)) sv2 = 0.05 * m2;
  const b0 = ols.coef.map(c => c.coef);
  b0[0] += Math.sqrt(2 / Math.PI) * su;
  const sig0 = Math.sqrt(su * su + sv2), lam0 = su / Math.sqrt(sv2);
  let th = b0.concat([Math.log(sig0), Math.log(lam0)]);
  const P = th.length;
  const cte = n * Math.log(Math.sqrt(2 / Math.PI));

  function llYGrad(t) {
    const beta = t.slice(0, k), sig = Math.exp(t[k]), lam = Math.exp(t[k + 1]);
    let ll = cte - n * Math.log(sig);
    const g = new Array(P).fill(0);
    let gs = -n, gl = 0;
    for (let i = 0; i < n; i++) {
      let xb = 0; for (let j = 0; j < k; j++) xb += X[i][j] * beta[j];
      const eps = yLog[i] - xb;
      const z = -eps * lam / sig;
      const psi = razonMills(z);
      ll += -eps * eps / (2 * sig * sig) + logPhi(z);
      const w = eps / (sig * sig) + psi * lam / sig;
      for (let j = 0; j < k; j++) g[j] += X[i][j] * w;
      gs += eps * eps / (sig * sig) + psi * eps * lam / sig;
      gl += psi * z;
    }
    g[k] = gs; g[k + 1] = gl;
    return { ll, g };
  }
  // BFGS sobre f = -ll
  let H = Array.from({ length: P }, (_, i) => Array.from({ length: P }, (_, j) => (i === j ? 1e-2 : 0)));
  let cur = llYGrad(th);
  let iter = 0, planos = 0;
  for (; iter < 1000; iter++) {
    const g = cur.g.map(v => -v);
    const gn = Math.sqrt(g.reduce((a, v) => a + v * v, 0));
    if (gn < 1e-7) break;
    const d = H.map(f => -f.reduce((a, v, j) => a + v * g[j], 0));
    let paso = 1, nuevo = null, thN = null;
    const pend = g.reduce((a, v, j) => a + v * d[j], 0);
    for (let ls = 0; ls < 60; ls++) {
      thN = th.map((v, j) => v + paso * d[j]);
      nuevo = llYGrad(thN);
      if (isFinite(nuevo.ll) && -nuevo.ll <= -cur.ll + 1e-4 * paso * pend) break;
      paso /= 2;
    }
    if (!nuevo || !isFinite(nuevo.ll)) break;
    const sv = thN.map((v, j) => v - th[j]);
    const yv = nuevo.g.map((v, j) => -v - g[j]);
    const sy = sv.reduce((a, v, j) => a + v * yv[j], 0);
    if (sy > 1e-12) {
      const Hy = H.map(f => f.reduce((a, v, j) => a + v * yv[j], 0));
      const yHy = yv.reduce((a, v, j) => a + v * Hy[j], 0);
      for (let i = 0; i < P; i++) for (let j = 0; j < P; j++)
        H[i][j] += ((sy + yHy) * sv[i] * sv[j]) / (sy * sy) - (Hy[i] * sv[j] + sv[i] * Hy[j]) / sy;
    }
    const mejora = nuevo.ll - cur.ll;
    th = thN; cur = nuevo;
    if (Math.abs(mejora) < 1e-12 && gn < 1e-4) break;
    // En el borde (λ → ∞, toda la variación queda como ineficiencia) el gradiente no se anula, pero
    // la verosimilitud deja de subir. Cinco pasos seguidos sin mejora cierran la búsqueda: antes se
    // repetía hasta las 1.000 iteraciones sin cambiar el resultado y la pestaña tardaba casi 3 segundos.
    planos = Math.abs(mejora) < 1e-12 ? planos + 1 : 0;
    if (planos >= 5) break;
  }
  // hessiana numérica del log de verosimilitud (diferencias centrales del gradiente)
  const Hn = Array.from({ length: P }, () => new Array(P).fill(0));
  for (let j = 0; j < P; j++) {
    const h = 1e-5 * Math.max(1, Math.abs(th[j]));
    const tp = th.slice(), tm = th.slice();
    tp[j] += h; tm[j] -= h;
    const gp = llYGrad(tp).g, gm = llYGrad(tm).g;
    for (let i = 0; i < P; i++) Hn[i][j] = (gp[i] - gm[i]) / (2 * h);
  }
  for (let i = 0; i < P; i++) for (let j = 0; j < i; j++) { const v = (Hn[i][j] + Hn[j][i]) / 2; Hn[i][j] = v; Hn[j][i] = v; }
  const cov = inversa(Hn.map(f => f.map(v => -v)));
  const beta = th.slice(0, k), sig = Math.exp(th[k]), lam = Math.exp(th[k + 1]);
  const su2 = sig * sig * lam * lam / (1 + lam * lam), sv2f = sig * sig / (1 + lam * lam);
  const coef = beta.map((b, j) => {
    const se = cov ? Math.sqrt(Math.max(cov[j][j], 0)) : NaN;
    return { coef: b, se, z: b / se, p: pNormal(b / se) };
  });
  // eficiencias de Battese y Coelli (1988): E[exp(-u) | ε]
  const sEst = Math.sqrt(su2 * sv2f) / sig;
  const te = X.map((f, i) => {
    const eps = yLog[i] - f.reduce((a, v, j) => a + v * beta[j], 0);
    const mu = -eps * su2 / (sig * sig);
    return Math.exp(logPhi(mu / sEst - sEst) - logPhi(mu / sEst) - mu + sEst * sEst / 2);
  });
  return Object.assign(base, { sinIneficiencia: false, beta, coef, sigma: sig, lambda: lam, sigmaU: Math.sqrt(su2),
    sigmaV: Math.sqrt(sv2f), gamma: su2 / (sig * sig), logVero: cur.ll, iteraciones: iter, te });
}

/* ------------------------------------------------------------------ PCA y k-medias */
// valores y vectores propios de una matriz simétrica (método de Jacobi)
function jacobi(S) {
  const n = S.length;
  const A = S.map(f => f.slice());
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let barrido = 0; barrido < 100; barrido++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = A[k][p], akq = A[k][q];
        A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = A[p][k], aqk = A[q][k];
        A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < n; k++) {
        const vkp = V[k][p], vkq = V[k][q];
        V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const pares = A.map((f, i) => ({ valor: f[i], vector: V.map(r => r[i]) }));
  pares.sort((a, b) => b.valor - a.valor);
  // signo: la carga de mayor valor absoluto queda positiva
  pares.forEach(pv => {
    let im = 0; pv.vector.forEach((v, i) => { if (Math.abs(v) > Math.abs(pv.vector[im])) im = i; });
    if (pv.vector[im] < 0) pv.vector = pv.vector.map(v => -v);
  });
  return pares;
}
// estandariza columnas (media 0, desviación 1 con n - 1)
function estandarizar(M) {
  const n = M.length, p = M[0].length;
  const med = new Array(p).fill(0), de = new Array(p).fill(0);
  M.forEach(f => f.forEach((v, j) => { med[j] += v / n; }));
  M.forEach(f => f.forEach((v, j) => { de[j] += (v - med[j]) ** 2 / (n - 1); }));
  for (let j = 0; j < p; j++) de[j] = Math.sqrt(de[j]) || 1;
  return { Z: M.map(f => f.map((v, j) => (v - med[j]) / de[j])), media: med, de };
}
function pca(M) {
  const { Z } = estandarizar(M);
  const n = Z.length, p = Z[0].length;
  const R = Array.from({ length: p }, () => new Array(p).fill(0));
  Z.forEach(f => { for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) R[a][b] += f[a] * f[b] / (n - 1); });
  const pares = jacobi(R);
  const total = pares.reduce((a, v) => a + v.valor, 0);
  const puntajes = Z.map(f => pares.map(pv => pv.vector.reduce((a, v, j) => a + v * f[j], 0)));
  return { valores: pares.map(pv => pv.valor), proporcion: pares.map(pv => pv.valor / total),
           cargas: pares.map(pv => pv.vector), puntajes, Z };
}
// generador pseudoaleatorio con semilla (mulberry32), para que los grupos no cambien al recargar
function azar(semilla) {
  let a = semilla >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function dist2(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; }
function kmedias(P, k, opciones) {
  const reps = (opciones && opciones.reps) || 25, semilla = (opciones && opciones.semilla) || 42;
  const rnd = azar(semilla);
  const n = P.length;
  let mejor = null;
  for (let rep = 0; rep < reps; rep++) {
    // k-means++
    const C = [P[Math.floor(rnd() * n)].slice()];
    while (C.length < k) {
      const d = P.map(p => Math.min(...C.map(c => dist2(p, c))));
      const tot = d.reduce((a, v) => a + v, 0);
      let u = rnd() * tot, idx = 0;
      for (; idx < n - 1; idx++) { u -= d[idx]; if (u <= 0) break; }
      C.push(P[idx].slice());
    }
    let etiq = new Array(n).fill(0);
    for (let it = 0; it < 300; it++) {
      let cambio = false;
      for (let i = 0; i < n; i++) {
        let b = 0, bd = Infinity;
        for (let c = 0; c < k; c++) { const dd = dist2(P[i], C[c]); if (dd < bd) { bd = dd; b = c; } }
        if (b !== etiq[i]) { etiq[i] = b; cambio = true; }
      }
      for (let c = 0; c < k; c++) {
        const miembros = P.filter((_, i) => etiq[i] === c);
        if (miembros.length) C[c] = miembros[0].map((_, j) => miembros.reduce((a, p) => a + p[j], 0) / miembros.length);
      }
      if (!cambio && it > 0) break;
    }
    // refinamiento de Hartigan: mueve un punto de grupo si eso baja la inercia,
    // lo que saca a Lloyd de óptimos locales cercanos
    const cnt = new Array(k).fill(0); etiq.forEach(e => cnt[e]++);
    for (let pasada = 0; pasada < 100; pasada++) {
      let movio = false;
      for (let i = 0; i < n; i++) {
        const a = etiq[i];
        if (cnt[a] <= 1) continue;
        const costoSalir = cnt[a] / (cnt[a] - 1) * dist2(P[i], C[a]);
        let bMejor = -1, delta = 0;
        for (let b = 0; b < k; b++) {
          if (b === a) continue;
          const d = cnt[b] / (cnt[b] + 1) * dist2(P[i], C[b]) - costoSalir;
          if (d < delta - 1e-12) { delta = d; bMejor = b; }
        }
        if (bMejor >= 0) {
          const b = bMejor;
          C[a] = C[a].map((v, j) => (v * cnt[a] - P[i][j]) / (cnt[a] - 1));
          C[b] = C[b].map((v, j) => (v * cnt[b] + P[i][j]) / (cnt[b] + 1));
          cnt[a]--; cnt[b]++; etiq[i] = b; movio = true;
        }
      }
      if (!movio) break;
    }
    const inercia = P.reduce((a, p, i) => a + dist2(p, C[etiq[i]]), 0);
    if (!mejor || inercia < mejor.inercia - 1e-12) mejor = { etiq: etiq.slice(), centros: C.map(c => c.slice()), inercia };
  }
  // los grupos se numeran por tamaño, del más grande al más chico
  const tam = new Array(k).fill(0); mejor.etiq.forEach(e => tam[e]++);
  const orden = tam.map((t, i) => [t, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const nuevo = new Array(k); orden.forEach((viejo, i) => { nuevo[viejo] = i; });
  return { etiq: mejor.etiq.map(e => nuevo[e]), centros: orden.map(i => mejor.centros[i]), inercia: mejor.inercia };
}
function silueta(P, etiq) {
  const n = P.length, k = Math.max(...etiq) + 1;
  let suma = 0;
  for (let i = 0; i < n; i++) {
    const dsum = new Array(k).fill(0), cnt = new Array(k).fill(0);
    for (let j = 0; j < n; j++) { if (i === j) continue; dsum[etiq[j]] += Math.sqrt(dist2(P[i], P[j])); cnt[etiq[j]]++; }
    if (cnt[etiq[i]] === 0) continue;  // grupo de uno: silueta 0
    const a = dsum[etiq[i]] / cnt[etiq[i]];
    let b = Infinity;
    for (let c = 0; c < k; c++) if (c !== etiq[i] && cnt[c]) b = Math.min(b, dsum[c] / cnt[c]);
    suma += (b - a) / Math.max(a, b);
  }
  return suma / n;
}

const Motor = { simplex, deaPunto, dea, malmquist, sfa, mco, pca, jacobi, estandarizar, kmedias, silueta,
  Phi, logPhi, razonMills, pT, cuantilT, lgamma, betaInc, inversa };
if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
else raiz.Motor = Motor;
})(typeof window !== 'undefined' ? window : globalThis);
