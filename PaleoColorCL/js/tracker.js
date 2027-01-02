import {
  CAPTURE,
  REGISTRATION,
  TEMPLATE,
  UNIT_SQUARE,
  framePagePoints,
  markerPagePoints,
  qrPagePoints,
} from "./config.js?v=106";
import {
  averageSideLength,
  easeInOut,
  homographyLS,
  isConvexQuad,
  localScale,
  pointSetMovement,
  reprojectionError,
  smoothPointSet,
  transformPoint,
} from "./geometry.js?v=106";
import { idFromPayload } from "./characters.js?v=106";

import { detectMarkerQuads, projectedSide } from "./marks.js?v=106";

function grayscale(r, g, b) {
  return (r * 77 + g * 150 + b * 29) >> 8;
}

/** Umbral de Otsu sobre un histograma de 256 niveles. Devuelve umbral y medias de clase. */
function otsu(histogram, total) {
  let sum = 0;
  for (let level = 0; level < 256; level += 1) sum += level * histogram[level];
  let sumBackground = 0;
  let weightBackground = 0;
  let best = -1;
  let threshold = 128;
  for (let level = 0; level < 256; level += 1) {
    weightBackground += histogram[level];
    if (!weightBackground) continue;
    const weightForeground = total - weightBackground;
    if (!weightForeground) break;
    sumBackground += level * histogram[level];
    const meanBackground = sumBackground / weightBackground;
    const meanForeground = (sum - sumBackground) / weightForeground;
    const variance = weightBackground * weightForeground * (meanBackground - meanForeground) ** 2;
    if (variance > best) {
      best = variance;
      threshold = level;
    }
  }
  let darkSum = 0;
  let darkCount = 0;
  let lightSum = 0;
  let lightCount = 0;
  for (let level = 0; level < 256; level += 1) {
    if (level <= threshold) { darkSum += level * histogram[level]; darkCount += histogram[level]; }
    else { lightSum += level * histogram[level]; lightCount += histogram[level]; }
  }
  return {
    threshold,
    darkMean: darkCount ? darkSum / darkCount : 0,
    lightMean: lightCount ? lightSum / lightCount : 255,
    darkFraction: darkCount / total,
  };
}

function convexHull(points) {
  const sorted = points.slice().sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const build = (list) => {
    const out = [];
    for (const point of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], point) <= 0) out.pop();
      out.push(point);
    }
    out.pop();
    return out;
  };
  if (sorted.length < 3) return sorted;
  return build(sorted).concat(build(sorted.reverse()));
}

function polygonArea(points) {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [x0, y0] = points[index];
    const [x1, y1] = points[(index + 1) % points.length];
    area += x0 * y1 - x1 * y0;
  }
  return Math.abs(area) / 2;
}

/**
 * Busca el cuadrado negro impreso dentro de un recorte y devuelve su centro subpíxel.
 * `gray` es Uint8Array de width*height; (targetX, targetY) es dónde se predijo la marca.
 *
 * Los criterios son invariantes a rotación a propósito: en la imagen el cuadrado es un
 * paralelogramo girado, y medirlo con un bounding box alineado a los ejes lo rechaza en
 * cuanto la hoja se inclina.
 */
function findSquare(gray, width, height, expectedSide, targetX, targetY, buffers, edges) {
  const total = width * height;
  const { histogram, labels, stack } = buffers;
  histogram.fill(0);
  for (let index = 0; index < total; index += 1) histogram[gray[index]] += 1;
  const stats = otsu(histogram, total);
  if (stats.lightMean - stats.darkMean < REGISTRATION.minContrast) return null;
  if (stats.darkFraction < 0.01 || stats.darkFraction > 0.72) return null;

  // Una sombra que cruza la marca puede formar una única mancha con la
  // tinta. Si el área oscura excede la de la marca estimamos el negro en el
  // cuarto más oscuro de esa área esperada y separamos de nuevo ambas clases.
  let cut = stats.threshold;
  const expectedArea = expectedSide ** 2;
  if (stats.darkFraction * total > 1.8 * expectedArea) {
    let inside = 0;
    let sum = 0;
    for (let i = 0; i <= cut && inside < expectedArea * 0.25; i++) {
      inside += histogram[i];
      sum += i * histogram[i];
    }
    const ink = sum / Math.max(inside, 1);
    if (stats.darkMean - ink > 25) {
      cut = Math.min(cut, 0.5 * (ink + stats.darkMean));
      stats.lightMean = cut;
      stats.darkMean = ink;
    }
  }
  labels.fill(-1, 0, total);
  const minArea = expectedArea * REGISTRATION.minSideRatio ** 2;
  const maxArea = expectedArea * REGISTRATION.maxSideRatio ** 2;
  let best = null;

  for (let seed = 0; seed < total; seed += 1) {
    if (labels[seed] !== -1 || gray[seed] > cut) continue;
    let size = 0;
    let count = 0;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    let sumX = 0;
    let sumY = 0;
    let sumXX = 0;
    let sumYY = 0;
    let sumXY = 0;
    stack[size++] = seed;
    labels[seed] = seed;
    while (size > 0) {
      const current = stack[--size];
      const x = current % width;
      const y = (current / width) | 0;
      count += 1;
      sumX += x; sumY += y; sumXX += x * x; sumYY += y * y; sumXY += x * y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x > 0 && labels[current - 1] === -1 && gray[current - 1] <= cut) { labels[current - 1] = seed; stack[size++] = current - 1; }
      if (x < width - 1 && labels[current + 1] === -1 && gray[current + 1] <= cut) { labels[current + 1] = seed; stack[size++] = current + 1; }
      if (y > 0 && labels[current - width] === -1 && gray[current - width] <= cut) { labels[current - width] = seed; stack[size++] = current - width; }
      if (y < height - 1 && labels[current + width] === -1 && gray[current + width] <= cut) { labels[current + width] = seed; stack[size++] = current + width; }
    }

    // Área proyectada: invariante a rotación, sólo la reduce el escorzo.
    if (count < minArea || count > maxArea) continue;
    // Sólo se admite un lado recortado por el sensor, nunca por el
    // recorte local de búsqueda. Los otros tres lados deben estar presentes.
    const left = minX === 0, right = maxX === width - 1;
    const top = minY === 0, bottom = maxY === height - 1;
    const clipped = left || right || top || bottom;
    if (clipped) {
      if (left + right + top + bottom !== 1 || (left && !edges.left) || (right && !edges.right)
          || (top && !edges.top) || (bottom && !edges.bottom)) continue;
      const visible = left || right ? maxX - minX + 1 : maxY - minY + 1;
      const across = top || bottom ? maxX - minX + 1 : maxY - minY + 1;
      if (visible < expectedSide * 0.34 || visible > expectedSide * 1.45
        || across < expectedSide * 0.76 || across > expectedSide * 1.48
        || count < expectedArea * 0.33 || count / (visible * across) < 0.64) continue;
    }

    // Elongación desde los momentos centrales: 1 para un cuadrado en cualquier giro.
    const meanX = sumX / count;
    const meanY = sumY / count;
    const varX = sumXX / count - meanX * meanX;
    const varY = sumYY / count - meanY * meanY;
    const covXY = sumXY / count - meanX * meanY;
    const trace = varX + varY;
    const root = Math.sqrt(Math.max(0, (varX - varY) ** 2 + 4 * covXY * covXY));
    const lambda1 = (trace + root) / 2;
    const lambda2 = (trace - root) / 2;
    if (!(lambda2 > 1e-6)) continue;
    const elongation = Math.sqrt(lambda1 / lambda2);
    if (elongation > (clipped ? 3.15 : REGISTRATION.maxElongation)) continue;

    // Solidez contra la envolvente convexa: separa un paralelogramo de una letra o un trazo.
    const hullPoints = [];
    for (let y = minY; y <= maxY; y += 1) {
      let lo = -1;
      let hi = -1;
      for (let x = minX; x <= maxX; x += 1) {
        if (labels[y * width + x] !== seed) continue;
        if (lo < 0) lo = x;
        hi = x;
      }
      if (lo < 0) continue;
      hullPoints.push([lo, y], [hi + 1, y], [lo, y + 1], [hi + 1, y + 1]);
    }
    const hullArea = polygonArea(convexHull(hullPoints));
    const solidity = hullArea > 0 ? count / hullArea : 0;
    // En una marca pequeña, media fila de píxeles discretizados puede dejar
    // la solidez por debajo del umbral, especialmente cerca de los 45°.
    if (solidity < REGISTRATION.minSolidity - Math.min(0.08, 0.85 / expectedSide)) continue;

    const equivalentSide = Math.sqrt(count);
    const distance = Math.hypot(meanX - targetX, meanY - targetY) / Math.max(1, expectedSide);
    const score = distance * 1.6
      + Math.abs(Math.log(equivalentSide / expectedSide)) * 1.2
      + (1 - solidity) * 2
      + (elongation - 1) * 0.5;
    if (!best || score < best.score) {
      best = { score, label: seed, minX, minY, maxX, maxY, side: equivalentSide, solidity, elongation, clipped };
    }
  }
  if (!best) return null;

  // Centroide subpíxel ponderado por oscuridad dentro de la caja del blob (con 2 px de guarda).
  const pad = 2;
  const x0 = Math.max(0, best.minX - pad);
  const y0 = Math.max(0, best.minY - pad);
  const x1 = Math.min(width - 1, best.maxX + pad);
  const y1 = Math.min(height - 1, best.maxY + pad);
  const span = Math.max(1, stats.lightMean - stats.darkMean);
  let weightSum = 0;
  let sumX = 0;
  let sumY = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = y * width + x;
      if (labels[i] !== -1 && labels[i] !== best.label) continue;
      const value = gray[i];
      const weight = Math.max(0, Math.min(1, (stats.lightMean - value) / span));
      if (weight <= 0) continue;
      weightSum += weight;
      sumX += weight * x;
      sumY += weight * y;
    }
  }
  if (weightSum < 1) return null;
  const point = [sumX / weightSum + 0.5, sumY / weightSum + 0.5];
  if (best.clipped) {
    // Recuperar el centro desde el borde opuesto y el ancho proyectado.
    // La coordenada transversal procede del centroide real de la tinta.
    const [halfX, halfY] = edges.halfExtent();
    if (best.minX === 0) point[0] = best.maxX + 1 - halfX;
    if (best.maxX === width - 1) point[0] = best.minX + halfX;
    if (best.minY === 0) point[1] = best.maxY + 1 - halfY;
    if (best.maxY === height - 1) point[1] = best.minY + halfY;
    const span = best.minX === 0 || best.maxX === width - 1 ?
      (best.maxY - best.minY + 1) / (2 * halfY) : (best.maxX - best.minX + 1) / (2 * halfX);
    if (!(span >= 0.79 && span <= 1.22)) return null;
    best.side = expectedSide * span;
  }
  return { point, side: best.side, score: best.score, clipped: best.clipped };
}

export class SheetTracker {
  constructor(video) {
    this.video = video;
    this.qrCanvas = document.createElement("canvas");
    this.qrContext = this.qrCanvas.getContext("2d", { willReadFrequently: true });
    this.roiCanvas = document.createElement("canvas");
    this.roiContext = this.roiCanvas.getContext("2d", { willReadFrequently: true });

    const capacity = REGISTRATION.roiRaster ** 2;
    this.buffers = {
      gray: new Uint8Array(capacity),
      histogram: new Uint32Array(256),
      labels: new Int32Array(capacity),
      stack: new Int32Array(capacity),
    };
    this.reset();
  }

  reset() {
    this.videoWidth = this.video.videoWidth;
    this.videoHeight = this.video.videoHeight;
    this.characterId = null;
    this.qrCornersRaw = null;
    this.qrCornersSmooth = null;
    this.qrFinders = null;
    this.search = {};
    this.lastGlobalScan = Number.NEGATIVE_INFINITY;
    this.#clearPose();
    this.sheetChanged = false;
    this.lastQrSeen = Number.NEGATIVE_INFINITY;
    this.lastDetection = Number.NEGATIVE_INFINITY;
    this.lastColdScan = Number.NEGATIVE_INFINITY;
    this.coldWidthIndex = 0;
  }

  #clearPose() {
    this.markersRaw = null;
    this.markerCount = 0;
    this.pageTransform = null;    // Datos sin filtrar, para la textura.
    this.displayTransform = null; // Datos filtrados, para mostrar sobre el video.
    this.filteredMarkers = null;
    this.motion = Infinity;
    this.speed = 0;
    this.diagnostics = null;
    this.previousMarkers = null;
    this.reference = null;
    this.lastMarkersSeen = Number.NEGATIVE_INFINITY;
    this.lastMarkerScan = Number.NEGATIVE_INFINITY;
    this.verifiedAt = Number.NEGATIVE_INFINITY;
  }

  update(now) {
    const { videoWidth, videoHeight, readyState } = this.video;
    if (videoWidth !== this.videoWidth || videoHeight !== this.videoHeight) this.reset();
    if (!videoWidth || !videoHeight || readyState < 2 || now - this.lastDetection < CAPTURE.detectionIntervalMs) return;
    this.lastDetection = now;
    this.verifiedAt = Number.NEGATIVE_INFINITY;
    this.diagnostics = null;
    if (this.qrCornersRaw && !this.isQrVisible(now)) {
      this.qrCornersRaw = null;
      this.qrCornersSmooth = null;
      this.#clearPose();
    }

    const qr = this.#detectQr(now);
    if (!qr) {
      // Las marcas visibles permiten seguir la página aunque el QR salga
      // de cuadro. La identidad caduca y la pintura no se renueva sin QR.
      if (this.hasMarkers(now)) this.#scanMarkers(now, false);
      return;
    }

    const id = idFromPayload(qr.data);
    const scale = averageSideLength(qr.corners) / (TEMPLATE.qr.x1 - TEMPLATE.qr.x0);
    const jump = this.qrCornersRaw && pointSetMovement(this.qrCornersRaw, qr.corners) / scale > CAPTURE.maxQrJumpPage;
    if ((this.characterId && id !== this.characterId) || jump) {
      // Dos hojas pueden ocupar exactamente el mismo lugar. Nunca se mezclan
      // marcas ni filtros de especies distintas.
      // Una sacudida puede exigir otro ajuste de perspectiva sin que la
      // persona haya cambiado de hoja. No borrar el dibujo en ese caso.
      this.sheetChanged ||= Boolean(this.characterId && id !== this.characterId);
      this.#clearPose();
      this.qrCornersSmooth = null;
    }
    this.characterId = id;
    this.qrCornersRaw = qr.corners;
    this.qrFinders = qr.finders;
    this.qrCornersSmooth = smoothPointSet(this.qrCornersSmooth, qr.corners, 0.34);
    this.lastQrSeen = now;
    if (now - this.lastMarkerScan >= CAPTURE.markerScanIntervalMs) {
      this.#scanMarkers(now, true, qr.page);
      if (this.verifiedAt !== now && !qr.page && !this.reference && now - this.lastGlobalScan >= CAPTURE.qrColdIntervalMs) {
        // La extrapolación de unos pocos píxeles del QR hasta las marcas
        // inferiores puede desviarse mucho. Volver a buscar desde el papel.
        this.lastGlobalScan = now;
        const candidate = this.#fromMarkers(qr.corners);
        if (candidate) this.#scanMarkers(now, true, candidate.page);
      }
      if (this.verifiedAt !== now) this.#followQr(now);
    }
  }

  // Si al acercarse desaparece una esquina de la hoja, todavía es posible
  // trasladar, girar y escalar la última pose a partir del QR actual. Toda
  // estimación parte de una toma validada, sin acumular error de un cuadro
  // al siguiente. Nunca se extrae pintura de esta aproximación.
  #followQr(now) {
    const ref = this.reference;
    if (!ref || !this.qrFinders || now - ref.time > CAPTURE.qrHoldMs) return;
    const from = ref.qr.slice(), to = this.qrFinders.slice();
    const fit = () => {
      let a = 0, b = 0, c = 0, d = 0;
      for (let i = 0; i < from.length; i++) {
        a += from[i][0]; b += from[i][1]; c += to[i][0]; d += to[i][1];
      }
      a /= from.length; b /= from.length; c /= from.length; d /= from.length;
      let scale = 0, cos = 0, sin = 0;
      for (let i = 0; i < from.length; i++) {
        const x = from[i][0] - a, y = from[i][1] - b, u = to[i][0] - c, v = to[i][1] - d;
        scale += x*x + y*y;
        cos += x*u + y*v;
        sin += x*v - y*u;
      }
      if (scale < 1) return null;
      cos /= scale; sin /= scale;
      if (!(Math.hypot(cos, sin) > 0.65 && Math.hypot(cos, sin) < 1.55)) return null;
      return ([x, y]) => [c + cos*(x-a) - sin*(y-b), d + sin*(x-a) + cos*(y-b)];
    };
    let project = fit();
    if (!project) return;
    const side = averageSideLength(this.qrCornersRaw);
    const error = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    for (let i = 0; i < 4; i++) {
      const p = this.markersRaw?.[i];
      if (p && error(project(ref.points[i]), p) < side * 0.16) {
        from.push(ref.points[i]); to.push(p);
      }
    }
    if (from.length > 3) project = fit();
    if (!project || from.some((p,i) => error(project(p), to[i]) > Math.max(2.2, side*0.05))) return;
    const moved = ref.points.map(project);
    // Este seguimiento auxiliar está reservado a una hoja que se sale
    // parcialmente de cuadro. No prolongar la pose con sólo un QR aislado.
    const guard = side * 0.33;
    if (!moved.some(([x,y]) => x < guard || x > this.video.videoWidth - guard ||
      y < guard || y > this.video.videoHeight - guard)) return;
    const matrix = homographyLS(markerPagePoints(), moved);
    if (!matrix || !isConvexQuad(moved)) return;
    this.displayTransform = matrix;
    this.filteredMarkers = moved;
    this.lastMarkersSeen = now;
    this.diagnostics.trackedByQr = true;
  }

  isQrVisible(now) {
    return Boolean(this.qrCornersSmooth && now - this.lastQrSeen < CAPTURE.qrHoldMs);
  }

  #holdMs() {
    // Velocidad en px de página/ms con el intervalo medido, incluso en móviles
    // que no alcanzan la cadencia objetivo. Al perder el papel, salida breve.
    const dragLimit = this.speed > 0 ? CAPTURE.maxArrastrePage / this.speed : CAPTURE.markerHoldMaxMs;
    const visibleLimit = this.lastDetection > this.lastMarkersSeen
      ? CAPTURE.poseGraceMs + CAPTURE.poseFadeMs : CAPTURE.markerHoldMaxMs;
    return Math.max(CAPTURE.markerHoldMinMs, Math.min(visibleLimit, dragLimit));
  }

  hasMarkers(now) {
    return Boolean(this.displayTransform && this.isQrVisible(now) && now - this.lastMarkersSeen < this.#holdMs());
  }

  /** Pose suavizada del QR, sólo para dibujar la animación. */
  getQrCorners() {
    return this.qrCornersSmooth ? this.qrCornersSmooth.map((point) => point.slice()) : null;
  }

  /** La opacidad llega a cero exactamente cuando caduca la pose. */
  poseFreshness(now) {
    if (!this.hasMarkers(now)) return 0;
    const hold = this.#holdMs();
    const fade = Math.min(CAPTURE.poseFadeMs, hold - CAPTURE.detectionIntervalMs);
    return Math.min(1, (hold - (now - this.lastMarkersSeen)) / Math.max(1, fade));
  }

  /**
   * Las cuatro esquinas del rectángulo de las marcas, en coordenadas de video.
   *
   * Sirve para tapar el dibujo impreso: todo lo que está entre las marcas es territorio de la
   * app. Va aparte de `getCharacterGeometry` porque eso devuelve el marco del PERSONAJE, que es
   * más chico y depende de la especie; las marcas son de la HOJA y son siempre las mismas.
   */
  getSheetGeometry(now) {
    if (!this.hasMarkers(now)) return null;
    const xs = TEMPLATE.markers.map((p) => p[0]);
    const ys = TEMPLATE.markers.map((p) => p[1]);
    const h = TEMPLATE.markerSize / 2;
    const rect = [
      [Math.min(...xs) + h, Math.min(...ys) + h],
      [Math.max(...xs) - h, Math.min(...ys) + h],
      [Math.max(...xs) - h, Math.max(...ys) - h],
      [Math.min(...xs) + h, Math.max(...ys) - h],
    ];
    return rect.map(([x, y]) => transformPoint(this.displayTransform, x, y));
  }

  /** Pose visual. Puede usar unos instantes la última lectura fiable. */
  getCharacterGeometry(now, frame) {
    if (!this.hasMarkers(now)) return null;
    return this.#geometry(this.displayTransform, frame, this.lastDetection > this.lastMarkersSeen || this.diagnostics?.trackedByQr ? "held" : "markers");
  }

  /** Sólo el fotograma actual, con QR y 3 o 4 marcas físicas verificadas. */
  getCaptureGeometry(now, frame) {
    if (now !== this.verifiedAt || this.markerCount < REGISTRATION.minMarkers || !this.pageTransform) return null;
    return this.#geometry(this.pageTransform, frame, this.markerCount === 3 ? "qr-plus-three" : "markers");
  }

  #geometry(matrix, frame, mode) {
    const corners = framePagePoints(frame).map(([x, y]) => transformPoint(matrix, x, y));
    if (!isConvexQuad(corners)) return null;
    const transform = homographyLS(UNIT_SQUARE, corners);
    if (!transform) return null;

    return {
      corners,
      transform,
      pageTransform: matrix.slice(),
      mode,
      markerCount: this.markerCount,
      error: this.diagnostics?.qrErrorPage ?? null,
      motion: this.motion,
    };
  }

  getMarkers() {
    return this.markersRaw ? this.markersRaw.map((point) => (point ? point.slice() : null)) : null;
  }

  #detectQr(now) {
    const width = this.video.videoWidth;
    const height = this.video.videoHeight;
    let localResult = null;
    if (this.qrCornersRaw) {
      // Para predecir dónde buscar conviene usar el dato más reciente y evitar
      // el retraso del suavizado de la guía en pantalla.
      const xs = this.qrCornersRaw.map((point) => point[0]);
      const ys = this.qrCornersRaw.map((point) => point[1]);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const boxWidth = Math.max(30, Math.max(...xs) - minX);
      const boxHeight = Math.max(30, Math.max(...ys) - minY);
      localResult = this.#readQrRegion({
        x: Math.max(0, minX - boxWidth * 0.9),
        y: Math.max(0, minY - boxHeight * 0.9),
        width: boxWidth * 2.8,
        height: boxHeight * 2.8,
      }, CAPTURE.qrWarmWidth, true);
    }
    if (localResult) return localResult;
    // El barrido completo es caro; se limita mientras no hay enganche y se rota la resolución.
    if (now - this.lastColdScan < (this.hasMarkers(now) ? 420 : CAPTURE.qrColdIntervalMs)) return null;
    this.lastColdScan = now;
    const widths = CAPTURE.qrColdWidths;
    const index = this.coldWidthIndex++ % (widths.length + 1);
    if (index % 2 === 0 && now - this.lastGlobalScan >= CAPTURE.qrColdIntervalMs) {
      this.lastGlobalScan = now;
      const rectified = this.#fromMarkers();
      if (rectified) return rectified;
    }
    if (index === widths.length) {
      // Un QR pequeño situado en el centro gana resolución sin procesar
      // una fotografía completa a tamaño nativo.
      return this.#readQrRegion({ x: width / 4, y: height / 4, width: width / 2, height: height / 2 }, widths[1]);
    }
    const target = widths[index];
    return this.#readQrRegion({ x: 0, y: 0, width, height }, target);
  }

  #readQrRegion(region, maxSide, local = false) {
    // Todo entero: jsQR exige data.length === width * height * 4 y el canvas trunca los decimales.
    const originX = Math.max(0, Math.floor(region.x));
    const originY = Math.max(0, Math.floor(region.y));
    const sourceWidth = Math.floor(Math.min(region.width, this.video.videoWidth - originX));
    const sourceHeight = Math.floor(Math.min(region.height, this.video.videoHeight - originY));
    if (sourceWidth < 35 || sourceHeight < 35) return null;
    // El límite se aplica al lado largo para ambas orientaciones. En cámaras de
    // baja resolución se varía ligeramente la escala al reintentar, para que
    // los módulos del QR no caigan siempre sobre los mismos píxeles.
    const longest = Math.max(sourceWidth, sourceHeight);
    const requested = local ? Math.max(256, longest) : longest * 2;
    const scale = Math.min(maxSide, requested) / longest;
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));
    if (this.qrCanvas.width !== targetWidth) this.qrCanvas.width = targetWidth;
    if (this.qrCanvas.height !== targetHeight) this.qrCanvas.height = targetHeight;
    this.qrContext.drawImage(this.video, originX, originY, sourceWidth, sourceHeight, 0, 0, targetWidth, targetHeight);
    const image = this.qrContext.getImageData(0, 0, targetWidth, targetHeight);
    let result = null;
    try {
      result = window.jsQR(image.data, targetWidth, targetHeight, { inversionAttempts: "dontInvert" });
    } catch (error) {
      return null;
    }
    if (!result?.location || !idFromPayload(result.data)) return null;
    const scaleX = sourceWidth / targetWidth;
    const scaleY = sourceHeight / targetHeight;
    const map = (point) => [originX + point.x * scaleX, originY + point.y * scaleY];
    const corners = [
      map(result.location.topLeftCorner),
      map(result.location.topRightCorner),
      map(result.location.bottomRightCorner),
      map(result.location.bottomLeftCorner),
    ];
    if (!isConvexQuad(corners) || averageSideLength(corners) < 20) return null;
    const loc = result.location;
    const patterns = [loc.topLeftFinderPattern, loc.topRightFinderPattern, loc.bottomLeftFinderPattern];
    const finders = patterns.every(Boolean) ? patterns.map(map) : null;
    return { data: result.data, corners, finders };
  }

  // Si la toma está muy inclinada, las barras de un QR pueden parecer
  // demasiado angostas para jsQR. Las marcas permiten enderezar únicamente
  // el código. Ni las marcas ni sus predicciones identifican una especie.
  #fromMarkers(knownQr = null) {
    const qrPoints = qrPagePoints();
    for (const quad of detectMarkerQuads(this.video, this.search, true)) {
      for (let start = 0; start < 4; start++) {
        const markers = quad.slice(start).concat(quad.slice(0, start));
        const page = homographyLS(markerPagePoints(), markers);
        if (!page) continue;
        const projected = qrPoints.map(p => transformPoint(page, ...p));
        if (!isConvexQuad(projected)) continue;
        if (knownQr) {
          if (pointSetMovement(projected, knownQr) < averageSideLength(knownQr) * 0.15) return { page };
          continue;
        }
        const center = transformPoint(page, 600, 246);
        const radius = Math.max(...projected.flatMap(p => [Math.abs(p[0] - center[0]), Math.abs(p[1] - center[1])]));
        const roi = this.#readRoi(center[0], center[1], radius * 1.55 + 4);
        if (!roi) continue;
        // Código de 21 módulos y un margen blanco de 4 por lado. Muestreo
        // bilineal directo sobre el recorte, sin girar la fotografía entera.
        const side = 145, code = 105, margin = (side - code) / 2;
        const factor = (TEMPLATE.qr.x1 - TEMPLATE.qr.x0) / code;
        const at = (u, v) => transformPoint(page,
          TEMPLATE.qr.x0 + (u - margin) * factor, TEMPLATE.qr.y0 + (v - margin) * factor);
        const { size, gray } = roi;
        const sample = (u, v) => {
          const p = at(u, v);
          const x = (p[0] - roi.x0) * roi.scale - 0.5;
          const y = (p[1] - roi.y0) * roi.scale - 0.5;
          if (!(x >= 0 && y >= 0 && x < size - 1 && y < size - 1)) return 255;
          const i = Math.floor(y) * size + Math.floor(x);
          const dx = x % 1, dy = y % 1;
          return (gray[i] * (1 - dx) + gray[i + 1] * dx) * (1 - dy)
            + (gray[i + size] * (1 - dx) + gray[i + size + 1] * dx) * dy;
        };
        const step = code / 21;
        const result = this.#decodeGrid(sample, side, step, margin);
        if (!result?.location || !idFromPayload(result.data)) continue;
        const readPoint = result.adjust ? p => at(...result.adjust(p.x, p.y)) : p => at(p.x, p.y);
        const loc = result.location;
        const corners = [loc.topLeftCorner, loc.topRightCorner, loc.bottomRightCorner, loc.bottomLeftCorner]
          .map(readPoint);
        if (pointSetMovement(projected, corners) > averageSideLength(projected) * 0.15) continue;
        const finders = [loc.topLeftFinderPattern, loc.topRightFinderPattern, loc.bottomLeftFinderPattern]
          .map(readPoint);
        return { data: result.data, corners, finders, page };
      }
    }
    return null;
  }

  #decodeGrid(sample, side, step, margin, aligned = false) {
    // Primero comprobar la presencia de tinta. Evita ejecutar jsQR sobre
    // los otros tres bordes de una lámina girada. Al alejarse de la cámara
    // las transiciones se difuminan, pero el centro de cada módulo aún
    // suele ser legible. Se conservan los 441 valores observados.
    const { histogram } = this.buffers;
    histogram.fill(0);
    const cells = new Uint8Array(21 * 21);
    for (let y = 0, i = 0; y < 21; y++) {
      for (let x = 0; x < 21; x++, i++) {
        const value = Math.round(sample(margin + (x + 0.5) * step, margin + (y + 0.5) * step));
        cells[i] = value;
        histogram[value]++;
      }
    }
    if (aligned) {
      // Reducir la mezcla entre módulos vecinos por desenfoque o
      // compresión. El exterior inmediato del código es papel sin tinta.
      const raw = cells.slice();
      const paper = otsu(histogram, cells.length).lightMean;
      histogram.fill(0);
      for (let i = 0; i < cells.length; i++) {
        const mean = ((i % 21 ? raw[i-1] : paper) + (i % 21 < 20 ? raw[i+1] : paper)
          + (raw[i-21] ?? paper) + (raw[i+21] ?? paper)) / 4;
        cells[i] = Math.min(255, Math.max(0, Math.round(raw[i] + (raw[i] - mean) * 0.72)));
        histogram[cells[i]]++;
      }
    }
    const levels = otsu(histogram, cells.length);
    if (levels.darkFraction < 0.16 || levels.darkFraction > 0.84 || levels.lightMean - levels.darkMean < 30) return null;
    const rgba = new Uint8ClampedArray(side * side * 4);
    for (const centered of [true, false]) {
      for (let y = 0, i = 0; y < side; y++) {
        for (let x = 0; x < side; x++, i += 4) {
          let value;
          if (centered) {
            const u = Math.floor((x - margin) / step), v = Math.floor((y - margin) / step);
            value = u < 0 || v < 0 || u >= 21 || v >= 21 || cells[v * 21 + u] > levels.threshold ? 255 : 0;
          } else {
            // Una hoja algo curvada puede desplazar los centros previstos.
            value = sample(x + 0.5, y + 0.5);
          }
          rgba[i] = rgba[i + 1] = rgba[i + 2] = value;
          rgba[i + 3] = 255;
        }
      }
      try {
        const qr = window.jsQR(rgba, side, side, { inversionAttempts: "dontInvert" });
        if (qr) return qr;
      } catch { /* reintentar con la fotografía sin umbralizar */ }
    }
    if (aligned) return null;

    // Una esquina no observada o una impresión imperfecta pueden apartar
    // la rejilla prevista uno o dos módulos. Ajustarla con los tres patrones
    // buscadores de 7×7. Se miden sólo desplazamientos, no se reconstruye
    // ningún dato del código. La decodificación siempre la valida jsQR.
    const offsets = [];
    for (const [col, row] of [[0, 0], [14, 0], [0, 14]]) {
      let best = 0, shift;
      const evaluate = (dx, dy) => {
        let black = 0, white = 0;
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
          const value = sample(margin + (col + x + 3.5) * step + dx, margin + (row + y + 3.5) * step + dy);
          if (Math.max(Math.abs(x), Math.abs(y)) === 2) white += value; else black += value;
        }
        const merit = white / 16 - black / 33;
        if (merit > best) { best = merit; shift = [dx, dy]; }
      };
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) evaluate(i * step / 3, j * step / 3);
      if (best < Math.max(21, (levels.lightMean - levels.darkMean) * 0.42)) return null;
      const [dx, dy] = shift;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) evaluate(dx + i * step / 12, dy + j * step / 12);
      offsets.push(shift);
    }
    const [a, b, c] = offsets;
    const adjust = (u, v) => {
      const x = ((u - margin) / step - 3.5) / 14;
      const y = ((v - margin) / step - 3.5) / 14;
      return [u + a[0] + x*(b[0]-a[0]) + y*(c[0]-a[0]),
        v + a[1] + x*(b[1]-a[1]) + y*(c[1]-a[1])];
    };
    const qr = this.#decodeGrid((u, v) => sample(...adjust(u, v)), side, step, margin, true);
    return qr ? { ...qr, adjust } : null;
  }

  /**
   * Lee un recorte cuadrado del video alrededor de un punto y lo devuelve en escala de grises.
   * El ráster se acota a `roiRaster` px: con la hoja cerca de la cámara el recorte puede
   * medir cientos de px y no hace falta esa resolución para centrar un cuadrado.
   */
  #readRoi(centerX, centerY, radius) {
    const videoWidth = this.video.videoWidth;
    const videoHeight = this.video.videoHeight;
    const size = Math.round(radius * 2);
    if (!Number.isFinite(size) || size < 12 || size > videoWidth || size > videoHeight) return null;
    // Se desplaza el recorte para que quepa en el sensor. Es importante
    // distinguir ese límite de uno impuesto por el recorte de búsqueda.
    const x0 = Math.max(0, Math.min(Math.round(centerX - radius), videoWidth - size));
    const y0 = Math.max(0, Math.min(Math.round(centerY - radius), videoHeight - size));
    const raster = Math.min(size, REGISTRATION.roiRaster);
    const scale = raster / size;
    if (this.roiCanvas.width !== raster) this.roiCanvas.width = raster;
    if (this.roiCanvas.height !== raster) this.roiCanvas.height = raster;
    this.roiContext.drawImage(this.video, x0, y0, size, size, 0, 0, raster, raster);
    const data = this.roiContext.getImageData(0, 0, raster, raster).data;
    const gray = this.buffers.gray.subarray(0, raster * raster);
    for (let index = 0, pixel = 0; index < gray.length; index += 1, pixel += 4) {
      gray[index] = grayscale(data[pixel], data[pixel + 1], data[pixel + 2]);
    }
    return { gray, size: raster, x0, y0, scale };
  }

  #locateMarkers(baseTransform, radiusFactors) {
    const pagePoints = markerPagePoints();
    const found = new Array(4).fill(null);
    // Escala de referencia tomada del propio QR: la homografía del QR extrapolada hasta las
    // marcas inferiores (5,5 alturas de QR más abajo) puede devolver escalas absurdas o
    // negativas. Sirve de acotación.
    const qrSide = averageSideLength(this.qrCornersRaw);
    const referenceScale = qrSide / ((TEMPLATE.qr.x1 - TEMPLATE.qr.x0));

    for (let index = 0; index < 4; index += 1) {
      const [pageX, pageY] = pagePoints[index];
      const prediction = transformPoint(baseTransform, pageX, pageY);
      if (!Number.isFinite(prediction[0]) || !Number.isFinite(prediction[1])) continue;
      let scale = projectedSide(baseTransform, pageX, pageY) / TEMPLATE.markerSize;
      if (!scale || !Number.isFinite(scale)) scale = referenceScale;
      scale = Math.max(referenceScale * 0.3, Math.min(referenceScale * 3, scale));
      const expectedSide = TEMPLATE.markerSize * scale;
      if (!(expectedSide >= 5)) continue;
      const factor = Array.isArray(radiusFactors) ? radiusFactors[index] : radiusFactors;
      if (!factor) continue;
      const roi = this.#readRoi(prediction[0], prediction[1], expectedSide * factor);
      if (!roi) continue;
      const square = findSquare(
        roi.gray, roi.size, roi.size, expectedSide * roi.scale,
        (prediction[0] - roi.x0) * roi.scale, (prediction[1] - roi.y0) * roi.scale, this.buffers,
        {
          left: roi.x0 === 0, top: roi.y0 === 0,
          right: roi.x0 + roi.size / roi.scale >= this.video.videoWidth - 0.01,
          bottom: roi.y0 + roi.size / roi.scale >= this.video.videoHeight - 0.01,
          halfExtent: () => {
            const d = TEMPLATE.markerSize / 2;
            const a = transformPoint(baseTransform, pageX - d, pageY);
            const b = transformPoint(baseTransform, pageX + d, pageY);
            const c = transformPoint(baseTransform, pageX, pageY - d);
            const e = transformPoint(baseTransform, pageX, pageY + d);
            return [0, 1].map(i => (Math.abs(b[i] - a[i]) + Math.abs(e[i] - c[i])) * roi.scale / 2);
          },
        },
      );
      if (!square) continue;
      const point = [roi.x0 + square.point[0] / roi.scale, roi.y0 + square.point[1] / roi.scale];
      // El recorte se desplaza al borde del video. Evitar que un patrón
      // del QR ocupe por error la posición de una marca fuera de campo.
      if (Math.hypot(point[0] - prediction[0], point[1] - prediction[1]) > expectedSide * factor) continue;
      found[index] = {
        point,
        side: square.side / roi.scale,
        expectedSide,
        score: square.score,
        clipped: square.clipped,
      };
    }
    return found;
  }

  /** Ajuste provisional (QR + las marcas que haya). Sólo sirve para predecir dónde buscar. */
  #fitForPrediction(found) {
    const pagePoints = markerPagePoints();
    const qrPage = qrPagePoints();
    const source = [];
    const destination = [];
    const weights = [];
    for (let index = 0; index < 4; index += 1) {
      source.push(qrPage[index]);
      destination.push(this.qrCornersRaw[index]);
      weights.push(REGISTRATION.qrWeight);
    }
    let count = 0;
    for (let index = 0; index < 4; index += 1) {
      if (!found[index]) continue;
      count += 1;
      source.push(pagePoints[index]);
      destination.push(found[index].point);
      weights.push(REGISTRATION.markerWeight);
    }
    if (count < 2) return null;
    const matrix = homographyLS(source, destination, weights);
    if (!matrix) return null;
    return { matrix, count };
  }

  #scanMarkers(now, hasQr, detectedPage = null) {
    this.lastMarkerScan = now;
    const R = REGISTRATION;
    const warm = this.hasMarkers(now);
    const qrPage = qrPagePoints();
    const countOf = (list) => list.filter(Boolean).length;
    const qrOnly = hasQr ? homographyLS(qrPage, this.qrCornersRaw) : null;
    if (!warm && !qrOnly) return;

    // En seguimiento normal basta un recorte por marca. El margen absorbe el
    // movimiento de mano entre lecturas sin volver a leer doce recortes.
    let found = this.#locateMarkers(
      detectedPage || (warm ? this.pageTransform : qrOnly),
      detectedPage || warm ? R.searchRadiusWarm + 1.2 : R.searchRadiusCold,
    );
    if (qrOnly && warm && countOf(found) < 4) {
      const cold = this.#locateMarkers(qrOnly, found.map((entry) => entry ? 0 : R.searchRadiusCold));
      found = found.map((entry, index) => entry || cold[index]);
    }

    for (let iteration = 0; hasQr && countOf(found) < 4 && iteration < R.refineIterations; iteration += 1) {
      const provisional = this.#fitForPrediction(found);
      if (!provisional) break;
      const radii = found.map((entry) => entry ? 0 : R.searchRadiusMedium);
      const refined = this.#locateMarkers(provisional.matrix, radii);
      const merged = refined.map((entry, index) => entry || found[index]);
      if (countOf(merged) <= countOf(found)) break;
      found = merged;
    }

    // Corregir la escala de una marca cortada con el ajuste del resto.
    if (hasQr && found.some(m => m?.clipped)) {
      const solid = found.map(m => m?.clipped ? null : m);
      const provisional = this.#fitForPrediction(solid);
      if (provisional) {
        const refined = this.#locateMarkers(provisional.matrix, found.map(m => m?.clipped ? R.searchRadiusMedium : 0));
        found = found.map((m, i) => refined[i] || m);
      }
    }
    const points = found.map((entry) => entry?.point ?? null);
    this.markerCount = countOf(points);
    this.markersRaw = points.slice();
    this.diagnostics = {
      markerCount: this.markerCount,
      missing: this.#missingLabels(points),
      qrErrorPage: null,
      motionPage: null,
      verified: false,
    };
    if (this.markerCount < R.minMarkers) return;

    const partial = this.markerCount === 3;
    let matrix;
    if (partial) {
      // Con tres centros visibles, el cuarto se estima mediante el QR de
      // ESTE fotograma. Los tres patrones buscadores de la versión 1 tienen
      // centros medidos. La esquina inferior derecha de jsQR es extrapolada.
      if (!hasQr || !this.qrFinders) return;
      const measured = markerPagePoints().filter((p, i) => points[i]);
      const actual = points.filter(Boolean);
      const { x0, y0, x1, y1 } = TEMPLATE.qr, offset = (x1 - x0) / 6;
      const finders = [[x0 + offset, y0 + offset], [x1 - offset, y0 + offset], [x0 + offset, y1 - offset]];
      matrix = homographyLS(measured.concat(finders), actual.concat(this.qrFinders), [8, 8, 8, 1, 1, 1]);
      if (!matrix) return;
      const scale = averageSideLength(this.qrCornersRaw) / (x1 - x0);
      if (reprojectionError(matrix, measured, actual).max > Math.max(0.6, scale * 3)
        || reprojectionError(matrix, finders, this.qrFinders).max > Math.max(1.4, scale * 6)) return;
      const missing = points.indexOf(null);
      points[missing] = transformPoint(matrix, ...TEMPLATE.markers[missing]);
    } else {
      matrix = homographyLS(markerPagePoints(), points);
    }
    if (!matrix || !isConvexQuad(points)) return;
    const pageScale = localScale(matrix, TEMPLATE.width / 2, TEMPLATE.height / 2, 100);
    if (!pageScale) return;
    const qrErrorPage = reprojectionError(matrix, qrPage, this.qrCornersRaw).max / pageScale;
    const motionPage = pointSetMovement(this.previousMarkers, points) / pageScale;
    this.diagnostics.qrErrorPage = Number(qrErrorPage.toFixed(1));
    this.diagnostics.motionPage = Number.isFinite(motionPage) ? Number(motionPage.toFixed(1)) : null;
    if (hasQr && !(qrErrorPage <= (partial ? R.maxQrSanityPage * 0.65 : R.maxQrSanityPage))) return;
    // Comparar el tamaño observado con el esperado de la homografía final
    // permite descartar una letra/mancha cercana incluso con QR plausible.
    for (let i = 0; i < 4; i++) {
      const [x, y] = TEMPLATE.markers[i];
      if (!found[i]) continue;
      const ratio = found[i].side / projectedSide(matrix, x, y);
      const strict = partial || !hasQr;
      if (!(ratio >= (strict ? 0.79 : 0.64) && ratio <= (strict ? 1.23 : 1.35))) return;
    }

    const elapsed = now - this.lastMarkersSeen;
    const prior = warm && elapsed < CAPTURE.poseGraceMs + CAPTURE.poseFadeMs && this.filteredMarkers;
    if (!hasQr) {
      // Sólo se sigue una trayectoria continua, sin réplicas de la pose
      // vieja ni renovación de la identidad por encontrar cuatro cuadrados.
      if (!prior || motionPage > CAPTURE.maxArrastrePage * 0.72) return;
    }
    // Amortiguar el ruido subpíxel con el teléfono quieto. Ante movimiento
    // claro se sigue toda la medida actual para evitar un retardo visible.
    const delta = pointSetMovement(prior, points) / pageScale;
    const gain = 0.2 + 0.8 * easeInOut((delta - 2) / 10);
    const alpha = 1 - (1 - gain) ** Math.max(1, elapsed / CAPTURE.detectionIntervalMs);
    const filtered = prior ? points.map(([x, y], i) => [
      prior[i][0] + (x - prior[i][0]) * alpha,
      prior[i][1] + (y - prior[i][1]) * alpha,
    ]) : points;
    this.displayTransform = filtered === points ? matrix : homographyLS(markerPagePoints(), filtered) || matrix;
    this.filteredMarkers = filtered;
    this.previousMarkers = points;
    this.motion = motionPage;
    this.speed = prior && elapsed > 0 ? motionPage / elapsed : 0;
    this.pageTransform = matrix;
    this.lastMarkersSeen = now;
    if (!hasQr) return;
    this.verifiedAt = now;
    if (this.qrFinders) this.reference = { time: now, qr: this.qrFinders, points };
    this.diagnostics.verified = true;
  }

  #missingLabels(points) {
    const labels = ["superior izquierda", "superior derecha", "inferior derecha", "inferior izquierda"];
    return labels.filter((_, index) => !points[index]);
  }

  /** Fuerza una detección completa sobre el frame actual, justo antes de capturar. */
  sync(now) {
    this.lastDetection = Number.NEGATIVE_INFINITY;
    this.lastMarkerScan = Number.NEGATIVE_INFINITY;
    this.lastColdScan = Number.NEGATIVE_INFINITY;
    this.coldWidthIndex = 0;
    this.update(now);
  }

  getDiagnostics() {
    return this.diagnostics || { markerCount: 0, missing: [], qrErrorPage: null, motionPage: null, verified: false };
  }
}
