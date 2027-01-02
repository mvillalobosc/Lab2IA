// Comparación local de los trazos impresos. No envía la foto ni descarga las
// 50 fichas para decidir con qué plantilla se pintó.
import { TEMPLATE, frameOf, framePagePoints, markerPagePoints, UNIT_SQUARE } from "./config.js?v=105";
import { solveLinearSystem, homographyLS, isConvexQuad, transformPoint } from "./geometry.js?v=105";
import { CONTOURS } from "./contours.js?v=105";

let patterns;

function templates(id) {
  if (!patterns) patterns = CONTOURS.map(([key, frameId, bounds, code]) => {
    const frame = frameOf(frameId);
    const [w, h] = frame.texture;
    const data = atob(code);
    const samples = new Float32Array(data.length*4/3);
    for (let i = 0, j = 0; i < data.length; i += 3) {
      // Punto impreso y dirección hasta el papel vecino, en la textura.
      const n = data.charCodeAt(i) + (data.charCodeAt(i+1)<<8) + (data.charCodeAt(i+2)<<16);
      const a = (n>>19) * Math.PI / 4;
      samples[j++] = ((n & 1023) + 0.5) / w;
      samples[j++] = (((n>>10) & 511) + 0.5) / h;
      samples[j++] = Math.cos(a)*8/w;
      samples[j++] = Math.sin(a)*8/h;
    }
    return {id:key, frame, bounds, samples};
  });
  return id ? patterns.filter(p => p.id === id) : patterns;
}

function readGray(canvas) {
  const {width, height} = canvas;
  const bytes = canvas.getContext("2d").getImageData(0, 0, width, height).data;
  const gray = new Uint8Array(width*height);
  for (let p = 0, i = 0; p < gray.length; p++, i += 4) {
    gray[p] = (bytes[i]*77 + bytes[i+1]*150 + bytes[i+2]*29) >> 8;
  }
  return {width, height, gray};
}

function interpolate(gray, w, h, x, y) {
  if (!(x>=0 && y>=0 && x<w-1 && y<h-1)) return 255;
  const ix = x|0, iy = y|0, dx = x-ix, dy = y-iy, k = iy*w + ix;
  return (gray[k]*(1-dx) + gray[k+1]*dx)*(1-dy) + (gray[k+w]*(1-dx) + gray[k+w+1]*dx)*dy;
}

// Contraste normalizado entre un trazo y el papel al lado. Las dos medidas
// ven casi la misma sombra. Los trazos internos también distinguen dibujos de
// contorno parecido. En la búsqueda inicial se tolera un desfase de ±4 px.
function score({gray, width:w, height:h, thumbnail}, samples, m, coarse) {
  if (!m) return -1;
  let sum = 0, n = 0;
  const limit = coarse ? 4*72 : samples.length;
  for (let i = 0; i < limit; i += 4) {
    const u = samples[i], v = samples[i+1], s = samples[i+2], t = samples[i+3];
    const inv = 1 / (m[6]*u + m[7]*v + 1);
    const x = (m[0]*u + m[1]*v + m[2])*inv;
    const y = (m[3]*u + m[4]*v + m[5])*inv;
    const f = m[6]*s + m[7]*t;
    let dx = (m[0]*s + m[1]*t - x*f)*inv;
    let dy = (m[3]*s + m[4]*t - y*f)*inv;
    // En miniaturas el borde y su referencia pueden caer en el mismo
    // píxel. Separarlos sin ampliar ni alterar la fotografía de origen.
    const length2 = dx*dx + dy*dy;
    if (thumbnail && length2 > 0 && length2 < 4) {
      const factor = 2 / Math.sqrt(length2);
      dx *= factor; dy *= factor;
    }
    const paper = interpolate(gray, w, h, x+dx-0.5, y+dy-0.5);
    let ink = interpolate(gray, w, h, x-0.5, y-0.5);
    if (coarse) {
      for (const k of [-0.5, -0.25, 0.25, 0.5]) {
        ink = Math.min(ink, interpolate(gray, w, h, x+dx*k-0.5, y+dy*k-0.5) + 12*Math.abs(k));
      }
    }
    // Un fondo oscuro por sí solo no es tinta.
    sum += Math.min(0.85, Math.max(-0.35, (paper-ink) / Math.max(75, paper)));
    if (paper-ink > Math.max(21, paper*0.16)) n++;
  }
  return (sum*0.75 + n*0.25)*4/limit;
}

export function frameFromMarkers(markers, frame) {
  if (!isConvexQuad(markers)) return null;
  const matrix = homographyLS(markerPagePoints(), markers);
  if (!matrix) return null;
  const corners = framePagePoints(frame).map(([x,y]) => transformPoint(matrix, x, y));
  return isConvexQuad(corners) ? corners : null;
}

// Como segunda referencia, estimar el borde de una hoja clara sobre una
// mesa oscura. Desde el perímetro hacia el centro se buscan saltos a papel
// más claro. Sólo se conservan cuatro rectas con evidencia independiente.
function pageBorder({gray,width:w,height:h}) {
  let points = [];
  const size = Math.min(w,h);
  const step = Math.max(1,Math.round(size/500));
  for (let side=0; side<4; side++) for (let i=0; i<32; i++) {
    const f = (i+0.5)/32;
    const x = (side%2 ? side===1 ? 1 : 0 : f)*(w-1);
    const y = (side%2 ? f : side===2 ? 1 : 0)*(h-1);
    const dist = Math.hypot(w/2-x,h/2-y);
    const dx = (w/2-x)*step/dist, dy = (h/2-y)*step/dist;
    const light = j => gray[Math.round(y+dy*j)*w + Math.round(x+dx*j)];
    for (let j=2; j*step < dist*0.75; j++) {
      const high = light(j+2);
      if (high<85 || high-light(j-2)<36 || light(j+4)-light(j-2)<28) continue;
      let peak = -1, k = j;
      for (let t=j-1; t<=j+2; t++) {
        const slope = light(t)-light(t-1);
        if (slope>peak) {peak = slope; k=t-0.5;}
      }
      points.push([x+0.5+k*dx,y+0.5+k*dy]);
      break;
    }
  }
  const lines = [];
  const tolerance = Math.max(1.7,size*0.003);
  while (lines.length<4 && points.length>=7) {
    let best = [];
    for (let i=0; i<points.length; i+=2) for (let j=i+1; j<points.length; j+=2) {
      const [x,y] = points[i], dx=points[j][0]-x, dy=points[j][1]-y;
      const span = Math.hypot(dx,dy);
      if (span<size*0.12) continue;
      const on = points.filter(([u,v]) => Math.abs(dy*(u-x)-dx*(v-y)) < tolerance*span);
      if (on.length>best.length) best=on;
    }
    if (best.length<7) break;
    const x=best.reduce((s,p) => s+p[0],0)/best.length, y=best.reduce((s,p) => s+p[1],0)/best.length;
    let cov=0, diff=0;
    for (const [u,v] of best) { cov+=(u-x)*(v-y); diff+=(u-x)**2-(v-y)**2; }
    const angle = 0.5*Math.atan2(2*cov,diff);
    const a=Math.sin(angle), b=-Math.cos(angle), c=a*x+b*y;
    const sign = a*w/2+b*h/2>c ? -1 : 1;
    lines.push({a,b,c,angle:Math.atan2(sign*b,sign*a)});
    points=points.filter(p => !best.includes(p));
  }
  if (lines.length!==4) return null;
  lines.sort((a,b) => a.angle-b.angle);
  const quad=lines.map((p,i) => {
    const q=lines[(i+1)%4], d=p.a*q.b-p.b*q.a;
    return [(p.c*q.b-p.b*q.c)/d,(p.a*q.c-p.c*q.a)/d];
  });
  return isConvexQuad(quad) && quad.every(([x,y]) => x>=-w*0.2 && x<w*1.2 && y>=-h*0.2 && y<h*1.2) ? quad : null;
}

function matchMarkers(image, list, quads, page = false) {
  const matches = [];
  for (const quad of quads) {
    for (const order of [quad, quad.slice().reverse()]) for (let k = 0; k < 4; k++) {
      const points = order.slice(k).concat(order.slice(0,k));
      let markers = points;
      if (page) {
        const sheet = UNIT_SQUARE.map(([x,y]) => [x*TEMPLATE.width, y*TEMPLATE.height]);
        const matrix = homographyLS(sheet,points);
        if (!matrix) continue;
        markers = markerPagePoints().map(([x,y]) => transformPoint(matrix,x,y));
      }
      const mappings = new Map();
      for (const item of list) {
        if (!mappings.has(item.frame)) {
          const corners = frameFromMarkers(markers, item.frame);
          mappings.set(item.frame, {corners, m:corners && homographyLS(UNIT_SQUARE, corners)});
        }
        const {corners, m} = mappings.get(item.frame);
        const strength = score(image, item.samples, m, true);
        if (strength > 0.09) matches.push({item, markers:page ? null : markers, corners, strength});
      }
    }
  }
  return matches;
}

// Si no se ven los cuadrados, buscar el dibujo más extenso a partir de
// trazos con contraste local. Se trabaja en un ráster pequeño y se conservan
// los extremos de cada fila para estimar el encuadre bajo distintos giros.
function candidateRegions({gray, width, height}, contrast, margin) {
  const s = Math.max(1, Math.ceil(Math.max(width, height)/640));
  const w = Math.floor(width/s), h = Math.floor(height/s);
  const ink = new Uint8Array(w*h), region = new Uint8Array(w*h);
  const mx = Math.max(1,Math.round(w*margin)), my = Math.max(1,Math.round(h*margin));
  for (let y = my; y < h-my; y++) for (let x = mx; x < w-mx; x++) {
    let min = 255;
    const source = y*s*width + x*s;
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) min = Math.min(min, gray[source+a*width+b]);
    if (min > 219) continue;
    let high = 0;
    const px = x*s, py = y*s;
    for (const row of [Math.max(py-6*s,0), py, Math.min(py+6*s,height-1)]) {
      high = Math.max(high, gray[row*width+Math.max(px-6*s,0)], gray[row*width+px], gray[row*width+Math.min(px+6*s,width-1)]);
    }
    if (high-min < Math.max(22,high*contrast)) continue;
    const p = y*w+x;
    ink[p] = 1;
    for (let k = p-w; k <= p+w; k += w) region[k-1] = region[k] = region[k+1] = 1;
  }
  const result = [];
  const stack = new Int32Array(w*h);
  const first = new Int32Array(h), last = new Int32Array(h);
  for (let seed = 0; seed < w*h; seed++) {
    if (!region[seed]) continue;
    let length = 1, left = w, right = -1, top = h, bottom = -1, count = 0;
    stack[0] = seed; region[seed] = 0;
    while (length) {
      const p = stack[--length], x = p%w, y = (p/w)|0;
      if (ink[p]) {
        if (!last[y] || x<first[y]) first[y] = x;
        if (x>last[y]) last[y] = x;
        left = Math.min(left,x); right = Math.max(right,x);
        top = Math.min(top,y); bottom = Math.max(bottom,y);
        count++;
      }
      if (x && region[p-1]) { region[p-1] = 0; stack[length++] = p-1; }
      if (x<w-1 && region[p+1]) { region[p+1] = 0; stack[length++] = p+1; }
      if (y && region[p-w]) { region[p-w] = 0; stack[length++] = p-w; }
      if (y<h-1 && region[p+w]) { region[p+w] = 0; stack[length++] = p+w; }
    }
    const area = (right-left)*(bottom-top);
    if (count>80 && right-left>24 && bottom-top>24 && area>w*h*0.014) {
      const xy = [];
      for (let y = top; y <= bottom; y++) if (last[y]) {
        xy.push((first[y]+0.5)*s, (y+0.5)*s, (last[y]+0.5)*s, (y+0.5)*s);
      }
      result.push({xy, area});
    }
    if (bottom >= top) last.fill(0, top, bottom+1);
  }
  return result.sort((a,b) => b.area-a.area).slice(0, 3);
}

// Para una orientación dada, pasar de los extremos de la tinta a las
// esquinas del marco (el animal puede tener bastante margen en la lámina).
function fitRegion(xy, turn, mirror = false) {
  const c = Math.cos(turn*Math.PI/180), s = Math.sin(turn*Math.PI/180);
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (let i = 0; i < xy.length; i += 2) {
    const u = c*xy[i] + s*xy[i+1], v = c*xy[i+1] - s*xy[i];
    l = Math.min(l,u); r = Math.max(r,u);
    t = Math.min(t,v); b = Math.max(b,v);
  }
  return item => {
    const [x0,y0,x1,y1] = item.bounds, [w,h] = item.frame.texture;
    const sx = (r-l+1)/(x1-x0), sy = (b-t+1)/(y1-y0);
    if (sx/sy < 0.67 || sx/sy > 1.5) return null;
    const u = mirror ? r+x0*sx+0.5 : l-x0*sx-0.5, v = t-y0*sy-0.5;
    const scaleX = mirror ? -sx : sx;
    return [c*scaleX*w,-s*sy*h, c*u-s*v, s*scaleX*w,c*sy*h, s*u+c*v, 0,0,1];
  };
}

function regionMatches(image, list, contrast, margin = 0, mirror = false) {
  const matches = [];
  for (const {xy} of candidateRegions(image,contrast,margin)) {
    for (let turn = 0; turn < 360; turn += 3) {
      const fit = fitRegion(xy,turn,mirror);
      for (const item of list) {
        const m = fit(item);
        const strength = score(image, item.samples, m, true);
        if (strength > 0.11) {
          const corners = UNIT_SQUARE.map(([x,y]) => transformPoint(m,x,y));
          matches.push({item, markers:null, corners, strength, turn, xy, mirror});
        }
      }
    }
  }
  return matches;
}

// Afinar la posición con la tinta observada. Un ajuste sin marcas tiene
// más grados de libertad, por lo que siempre requiere mayor evidencia.
function refine(image, match) {
  const {item, markers} = match;
  let best = match.corners;
  const evaluate = (corners) => score(image, item.samples, homographyLS(UNIT_SQUARE,corners), false);
  let quality = evaluate(best);
  if (match.xy) {
    for (let i=-6; i<=6; i++) {
      if (i === 0) continue;
      const m=fitRegion(match.xy, match.turn+i*0.25,match.mirror)(item);
      const q=score(image,item.samples,m,false);
      if (q>quality) { best=UNIT_SQUARE.map(([x,y]) => transformPoint(m,x,y)); quality=q; }
    }
  }
  const span = Math.hypot(best[2][0]-best[0][0],best[2][1]-best[0][1]);
  const groups = markers ? [[0,1,2,3]] : [[0,1,2,3],[0,1],[2,3],[0,3],[1,2],[0],[1],[2],[3]];
  const steps = markers ? [0.0005] : [0.009,0.005,0.0025,0.00125,0.0006];
  for (const step of steps) for (const indices of groups) for (let d = 0; d < 2; d++) {
    const base = best;
    for (const offset of [-span*step,span*step]) {
      const corners = base.map(p => p.slice());
      for (const i of indices) corners[i][d] += offset;
      const q = evaluate(corners);
      if (q > quality) { best = corners; quality = q; }
    }
  }
  return {id:item.id, corners:best, markers, quality, origin:match};
}

// Registro punto a recta. Cada muestra mide sólo el desplazamiento hacia
// fuera del contorno, no a lo largo del trazo. Estimar juntos los ocho
// parámetros corrige perspectiva, escala y giro incluso sin marcas impresas.
function fineFit(image, item, corners) {
  const {gray, width:w, height:h} = image;
  const {samples} = item;
  const cx = corners.reduce((s,p)=>s+p[0],0)/4, cy = corners.reduce((s,p)=>s+p[1],0)/4;
  const span = Math.hypot(corners[2][0]-corners[0][0],corners[2][1]-corners[0][1]);
  let current = corners, best = corners;
  let quality = score(image,samples,homographyLS(UNIT_SQUARE,corners),false);
  for (const radius of [26,20,16,12,9,7,5,4,3,2]) {
    const m = homographyLS(UNIT_SQUARE,current);
    if (!m) break;
    const normal = Array.from({length:8},()=>new Float64Array(8));
    const rhs = new Float64Array(8);
    let used = 0;
    for (let i=0; i<samples.length; i+=4) {
      const u=samples[i], v=samples[i+1], du=samples[i+2], dv=samples[i+3];
      const [a,b]=transformPoint(m,u,v), [qx,qy]=transformPoint(m,u+du,v+dv);
      const length=Math.hypot(qx-a,qy-b);
      if (!(length>=1)) continue;
      const nx=(qx-a)/length, ny=(qy-b)/length;
      const at=d=>interpolate(gray,w,h,a+nx*d-0.5,b+ny*d-0.5);
      const r=Math.min(65,Math.max(1,radius*length/8));
      const step=Math.max(0.22,Math.min(1.2,r/12)), reach=Math.max(1.3,length*0.52);
      let strength=0, offset=0;
      const internal = i>=120*4;
      for (let j=-Math.floor(r/step); j<=r/step; j++) {
        const d=j*step;
        const dark=at(d), paper=at(d+reach), inside=at(d-reach);
        const signal=(paper-dark)+(internal?0.8:0.42)*(inside-dark);
        const q=signal/Math.max(85,paper)-Math.abs(d)/r*0.32;
        if (q>strength) { strength=q; offset=d; }
      }
      if (strength<0.22) continue;
      const x=(a-cx)/span, y=(b-cy)/span, z=x*nx+y*ny;
      const row=[nx*x,nx*y,nx,ny*x,ny*y,ny,-z*x,-z*y];
      const weight=Math.min(1,strength)**2 * (internal ? 0.45 : 1);
      for(let j=0;j<8;j++) {
        rhs[j] += weight*row[j]*offset/span;
        for(let k=0;k<8;k++) normal[j][k] += weight*row[j]*row[k];
      }
      used++;
    }
    if (used<30) break;
    for(let j=0;j<8;j++) normal[j][j]+=0.006;
    const delta=solveLinearSystem(normal,rhs);
    if (!delta) break;
    const [a,b,c,d,e,f,g,hp]=delta;
    current=current.map(([px,py])=>{
      const x=(px-cx)/span, y=(py-cy)/span;
      const factor=span/(1+g*x+hp*y);
      return [cx+factor*(x+a*x+b*y+c),cy+factor*(y+d*x+e*y+f)];
    });
    if (!isConvexQuad(current) || current.some(([x,y],i)=>Math.hypot(x-corners[i][0],y-corners[i][1])>span*0.12)) break;
    const q=score(image,samples,homographyLS(UNIT_SQUARE,current),false);
    if(q>quality) { quality=q; best=current; }
  }
  return {corners:best,quality};
}

// No desplazar una captura correcta por variaciones de luz, trazos o ruido.
// Mantener la geometría inicial salvo que la coincidencia mejore claramente.
function adjustPrint(image,item,corners) {
  const initial=score(image,item.samples,homographyLS(UNIT_SQUARE,corners),false);
  if (initial>0.71) return null;
  const fit=fineFit(image,item,corners);
  if (fit.quality<0.27 || fit.quality<initial+0.045) return null;
  const span=Math.hypot(corners[2][0]-corners[0][0],corners[2][1]-corners[0][1]);
  if (fit.corners.some(([x,y],i)=>Math.hypot(x-corners[i][0],y-corners[i][1])>span*0.06)) return null;
  return fit;
}

export function refineDrawing(source,id,corners) {
  const item=templates(id)[0];
  if (!item || !isConvexQuad(corners)) return corners;
  const sw=source.videoWidth || source.width, sh=source.videoHeight || source.height;
  const xs=corners.map(p=>p[0]), ys=corners.map(p=>p[1]);
  const pad=Math.ceil(Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*0.09);
  const x=Math.max(0,Math.floor(Math.min(...xs))-pad), y=Math.max(0,Math.floor(Math.min(...ys))-pad);
  const w=Math.min(sw,Math.ceil(Math.max(...xs))+pad)-x;
  const h=Math.min(sh,Math.ceil(Math.max(...ys))+pad)-y;
  if (!(w>24 && h>24)) return corners;
  // En video leer sólo el animal. No conservar el fotograma tras la toma.
  const canvas=document.createElement("canvas"), scale=Math.min(1,1080/Math.max(w,h));
  canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
  const sx=canvas.width/w, sy=canvas.height/h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height);
  const image=readGray(canvas);
  canvas.width=canvas.height=1;
  const crop=corners.map(([u,v])=>[(u-x)*sx,(v-y)*sy]);
  const fit=adjustPrint(image,item,crop);
  return fit ? fit.corners.map(([u,v])=>[u/sx+x,v/sy+y]) : corners;
}

function decide(image, matches) {
  const shortlist = [];
  for (const candidate of matches.sort((a,b) => b.strength-a.strength)) {
    if (shortlist.filter(m => m.item === candidate.item).length >= 2) continue;
    shortlist.push(candidate);
    if (shortlist.length >= 8) break;
  }
  const ordered = shortlist.map(m => refine(image,m)).sort((a,b) => b.quality-a.quality);
  const best = ordered[0];
  if (!best) return null;
  if (best.markers && best.quality>0.11) {
    const item = best.origin.item;
    const fit = adjustPrint(image,item,best.corners);
    if (fit) Object.assign(best,fit);
  }
  if (!best.markers && best.quality>0.175) {
    const origin = best.origin;
    const {item,xy,turn}=origin;
    Object.assign(best,fineFit(image,item,best.corners));
    // Un escorzo fuerte puede desplazar los extremos del cuerpo y sesgar
    // el giro inicial. Probar orientaciones vecinas sólo en casos ambiguos.
    if (xy && best.quality < 0.45) {
      for (const offset of [0,3,-3,6,-6]) {
        const matrix=fitRegion(xy,turn+offset,origin.mirror)(item);
        if (!matrix) continue;
        const seed=UNIT_SQUARE.map(([u,v])=>transformPoint(matrix,u,v));
        const alternative=fineFit(image,item,seed);
        if (alternative.quality > best.quality) Object.assign(best,alternative);
        if (best.quality>=0.55) break;
      }
    }
    // Con escorzo y bordes borrosos, corregir primero las cuatro esquinas
    // de la hipótesis vecina. Sólo se intenta si ya hay un trazo plausible.
    if (xy && best.quality>0.23 && best.quality<0.41) {
      for (const offset of [-6,6,-3,3]) {
        const matrix=fitRegion(xy,turn+offset,origin.mirror)(item);
        if (!matrix) continue;
        const seed=UNIT_SQUARE.map(([u,v])=>transformPoint(matrix,u,v));
        const aligned=refine(image,{...origin,corners:seed,turn:turn+offset});
        const alternative=fineFit(image,item,aligned.corners);
        if (alternative.quality > best.quality) Object.assign(best,alternative);
        if (best.quality>=0.48) break;
      }
    }
    if (best.quality>0.30 && best.quality<0.58) Object.assign(best,fineFit(image,item,best.corners));
  }
  const other = ordered.find(m => m.id !== best.id);
  const margin = best.quality - (other?.quality || 0);
  const accepted = best.quality >= (best.markers ? 0.23 : 0.36) && margin >= 0.08;
  const {id,corners,markers,quality}=best;
  return {id,corners,markers,quality,accepted,margin};
}

// La comparación se hace en una copia de luminancia. Una media local de
// papel permite localizar trazos finos que cruzan una sombra o una foto
// comprimida. Esta copia nunca se utiliza como pintura del animal.
function contrastImage({gray,width:w,height:h}) {
  const stride=w+1, integral=new Int32Array((h+1)*stride);
  const normalized=new Uint8Array(w*h);
  for (let y=0;y<h;y++) {
    let row=0;
    for (let x=0;x<w;x++) {
      row+=gray[y*w+x];
      integral[(y+1)*stride+x+1]=row+integral[y*stride+x+1];
    }
  }
  const r=Math.max(5,Math.min(16,Math.round(Math.min(w,h)*0.016)));
  for (let y=0;y<h;y++) {
    const top=Math.max(0,y-r)*stride, bottom=Math.min(h,y+r+1)*stride;
    const rows=(bottom-top)/stride;
    for (let x=0;x<w;x++) {
      const l=Math.max(0,x-r), right=Math.min(w,x+r+1);
      const mean=(integral[bottom+right]-integral[top+right]-integral[bottom+l]+integral[top+l])/(rows*(right-l));
      const tone=(mean-gray[y*w+x]-1.2)/Math.max(mean,42);
      normalized[y*w+x]=Math.max(0,Math.min(240,215-920*tone));
    }
  }
  return {gray:normalized,width:w,height:h};
}

export function identifyDrawing(canvas, id, quads = []) {
  const list = templates(id);
  if (!list.length) return null;
  const image = readGray(canvas);
  image.thumbnail=image.width<=320 && image.height<=320;
  const anchored = decide(image, matchMarkers(image,list,quads));
  if (anchored?.accepted) return anchored;
  const full = UNIT_SQUARE.map(([x,y]) => [x*image.width,y*image.height]);
  const paper = decide(image, matchMarkers(image,list,[full,pageBorder(image)].filter(Boolean),true));
  if (paper?.accepted) return paper;
  const free = decide(image, regionMatches(image,list,0.12));
  if (free?.accepted) return free;
  // Un trazo tenue en sombra o desenfocado se vuelve a buscar por su
  // contraste local, sin modificar el archivo ni teñir el dibujo capturado.
  const detail=contrastImage(image);
  detail.thumbnail=image.thumbnail;
  const candidates=[anchored,paper,free];
  if (quads.length) {
    const ink=decide(detail, matchMarkers(detail,list,quads));
    if (ink?.accepted && ink.margin>0.12) return ink;
    candidates.push(ink);
  }
  // El segundo umbral separa del animal el texto impreso justo encima.
  // Si hay un lápiz pegado al dibujo, excluir por un momento el perímetro.
  // Algunas aplicaciones guardan la foto en espejo. Invertir sólo el marco.
  for (const [view,contrast,margin,mirror] of [
    [detail,0.12,0,false], [detail,0.32,0,false], [detail,0.21,0,false], [image,0.45,0,false], [detail,0.45,0,false],
    [image,0.45,1/8,false], [image,0.12,0,true], [detail,0.12,0,true],
    ...(image.thumbnail ? [[detail,0.32,0,true],[detail,0.45,0,true]] : []),
  ]) {
    const match=decide(view,regionMatches(view,list,contrast,margin,mirror));
    if (match?.accepted && (view===image || match.margin>0.12)) return match;
    candidates.push(match);
  }
  const best=candidates.filter(Boolean).sort((a,b)=>b.quality-a.quality)[0];
  if (!best || best.quality <= (best.markers ? 0.15 : 0.26) || best.margin<=0.055) return null;
  return {...best,accepted:false};
}
