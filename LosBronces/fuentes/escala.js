// La concentración y el daño biológico son variables diferentes.
// El río usa la referencia de riego. El simulador permite cambiar la referencia.
// En el mar se muestra una escala independiente de manganeso disuelto.
(() => {
  'use strict';

  // Rampas de Fabio Crameri, «Scientific colour maps» (zenodo.org/records/8409685, CC BY 4.0),
  // elegidas midiendo la distancia de cada color a los colores del relieve del mapa: imola es la
  // que menos se confunde con el fondo, de las catorce que se probaron.
  const IMOLA = [[26, 51, 179], [40, 78, 165], [49, 102, 154], [46, 119, 152], [40, 135, 151],
                 [35, 151, 150], [29, 169, 149], [48, 189, 142], [101, 206, 125], [153, 222, 110],
                 [204, 238, 102], [255, 255, 102]];


  // Dominio de cada parámetro. Las concentraciones se anclan a la referencia elegida: el color dice
  // cuántas veces la norma, desde la décima parte del límite hasta cien veces el límite. Así la
  // rampa entera sirve para el rango que importa, en vez de gastarse en concentraciones que el río
  // nunca tuvo. Si no hay referencia, se usa el límite de riego del manganeso.
  const BASE = {
    mn: {unidad: 'mg/L', nombre: 'Manganeso total', limite: 0.2},
    cu: {unidad: 'mg/L', nombre: 'Cobre total', limite: 0.2},
    so4: {unidad: 'mg/L', nombre: 'Sulfato', limite: 250},
    ph: {unidad: '', nombre: 'pH', min: 1, max: 13, log: false, marcas: [1, 5.5, 9, 13]},
    // La escala oceánica no usa un criterio de riego.
    mar: {unidad:'mg/L', nombre:'Manganeso disuelto en el mar',min:0.001, max:2,
          rampa:[[248,205,79],[248,165,54],[235,103,31],[220,53,41],[181,23,42],[110,9,35]],
          marcas:[0.001,0.01,0.1,2]},
    // Fracción del pulso en el simulador local de canales.
    frac: {unidad: '%', nombre: 'Fracción del valor inicial', min: 0, max: 1, log: false,
           marcas: [0, .25, .5, .75, 1], porciento: true},
  };
  function dominio(param, limite) {
    const b = BASE[param] || BASE.mn;
    if (b.log === false) return b;
    const l = limite > 0 ? limite : b.limite || 1;
    // Casi todas las concentraciones se anclan al límite de riego: una década por debajo, dos por
    // encima. El mar trae su propio rango escrito, porque está dos órdenes más abajo.
    if (b.min != null && b.max != null) return {...b, log: true, limite: l};
    return {...b, log: true, min: l / 10, max: l * 100, limite: l};
  }

  const lim = (x, a, b) => Math.max(a, Math.min(b, x));

  function interpolar(rampa, f) {
    const x = lim(f, 0, 1) * (rampa.length - 1), i = Math.min(rampa.length - 2, Math.floor(x)), u = x - i;
    const c = rampa[i].map((v, k) => Math.round(v + (rampa[i + 1][k] - v) * u));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  // Posición de un valor dentro del dominio, entre 0 y 1.
  function fraccion(param, v, limite) {
    const d = dominio(param, limite);
    if (!isFinite(v)) return 0;
    if (!d.log) return lim((v - d.min) / (d.max - d.min), 0, 1);
    const a = Math.log10(d.min), b = Math.log10(d.max);
    return lim((Math.log10(Math.max(v, d.min)) - a) / (b - a), 0, 1);
  }

  const rampaDe = (param) => (BASE[param] || BASE.mn).rampa || IMOLA;

  const verde = [20,145,83], amarillo=[245,194,25], naranja=[237,114,22], rojo=[218,34,42], oscuro=[119,9,39];
  const rgb=a=>'rgb('+a.join(',')+')';
  const f=x=>(Math.log10(x)+1)/3;
  // Dos colores en el mismo corte evitan que un exceso leve se vea verde.
  const river=[[0,verde],[f(1),verde],[f(1),amarillo],[f(2),amarillo],[f(4),naranja],[f(10),rojo],[f(100),oscuro]];
  function stops(p,band){
    if(p==='ph'){
      const [lo,hi]=band||[5.5,9];
      const g=x=>lim((x-1)/12,0,1);
      return [[0,oscuro],[g(lo-2),rojo],[g(lo-1),naranja],[g(lo),amarillo],[g(lo),verde],[g(hi),verde],[g(hi),amarillo],[g(hi+1),naranja],[g(hi+2),rojo],[1,oscuro]];
    }
    if(['mn','cu','so4'].includes(p))return river;
    const r=rampaDe(p);
    return r.map((c,i)=>[i/(r.length-1),c]);
  }
  function color(p,v,l,band) {
    if(v==null || !Number.isFinite(v))return '#778899';
    if(p==='mar'||p==='frac')return interpolar(rampaDe(p),fraccion(p,v,l));
    const d=dominio(p,l);
    if(p==='ph'){
      const [lo,hi]=band||[5.5,9];
      if(v>=lo-1e-10 && v<=hi+1e-10)return rgb(verde);
    }else if(v<=d.limite*(1+1e-12))return rgb(verde);
    const x=fraccion(p,v,l),r=stops(p,band);
    for(let i=1;i<r.length;i++){
      const [a,c]=r[i-1],[b,e]=r[i];
      if(x<=b && b>a)return interpolar([c,e],(x-a)/(b-a));
    }
    return rgb(r.at(-1)[1]);
  }
  window.ESCALA = {
    dominio,fraccion,color,
    colorQ(p,v,l,n=96,band){
      // El redondeo nunca debe trasladar un tramo al lado verde de la referencia.
      if(v==null||!Number.isFinite(v)||p==='ph')return color(p,v,l,band);
      const d=dominio(p,l);
      if(p==='mar'||p==='frac'||v<=d.limite)return color(p,v,l,band);
      const q=Math.max(1/3+1e-7,Math.round(fraccion(p,v,l)*n)/n);
      return color(p,d.limite*10**(3*q-1),l,band);
    },
    gradiente(p,band){
      return 'linear-gradient(90deg,'+stops(p,band).map(([x,c])=>rgb(c)+' '+(x*100).toFixed(4)+'%').join(',')+')';
    },
    // Marcas del eje de la leyenda: múltiplos de la referencia, o el pH de 3 a 9.
    marcas(param, limite) {
      const d = dominio(param, limite);
      if (!d.log) return (d.marcas || [d.min, d.max]).map((v) => ({
        v, f: fraccion(param, v), t: d.porciento ? Math.round(v * 100) + ' %' : v.toLocaleString('es-CL')}));
      const dec = (x) => x >= 100 ? 0 : x >= 1 ? 1 : x >= 0.1 ? 2 : x >= 0.01 ? 3 : 4;
      // Por omisión las marcas son múltiplos del límite de riego, que es lo que importa en el río.
      // Si el parámetro trae las suyas escritas, como el mar, se respetan.
      return (d.marcas || [0.1, 1, 10, 100].map((k) => d.limite * k)).map((v0) => {
        const v = v0, k = v / d.limite;
        return {v, f: fraccion(param, v, limite),
                t: v.toLocaleString('es-CL', {minimumFractionDigits: dec(v), maximumFractionDigits: dec(v)}),
                veces: k};
      });
    },
  };
})();
