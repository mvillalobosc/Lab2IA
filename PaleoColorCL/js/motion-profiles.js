/**
 * Ajustes de las láminas existentes. Los identificadores de los recortes son los
 * originales y se conservan para poder volver a capturar las hojas ya impresas.
 *
 * Cada articulación indica [función visual, radio de unión en píxeles de textura].
 * El radio es la distancia máxima del pivote al borde compartido con otra máscara,
 * medido con alfa >= 128 y vecindad de cuatro píxeles antes de ampliar las máscaras.
 * Las duraciones son elecciones expresivas para la actividad, no datos paleobiológicos.
 */
export const PROFILES = {
  acrophoc: {
    facing: -1, cycleMs: 8500,
    joints: {
      "cola": ["cola", 36],
      "pata-1": ["aleta", 26],
      "cabeza-1": ["aleta", 27],
      "cabeza-2": ["hocico", 24],
      "cabeza-3": ["mandibula", 22],
    },
  },
  altypote: {
    facing: -1, cycleMs: 6600,
    joints: {
      "cola": ["cola", 58],
      "pata-1": ["pata", 35],
      "pata-2": ["pata", 30],
      "pata-3": ["pata", 31],
      "pata-4": ["pata", 42],
      "cabeza": ["cabeza", 92],
    },
  },
  antifer: {
    facing: -1, cycleMs: 7300,
    joints: {
      "pata-1": ["pata", 24],
      "pata-2": ["pata", 19],
      "pata-3": ["pata", 21],
      "pata-4": ["pata", 24],
      "cabeza-1": ["asta", 13],
      "cabeza-2": ["asta", 13],
      "cabeza-3": ["oreja", 13],
      "cabeza-4": ["oreja", 15],
    },
  },
  arackar: {
    facing: -1, cycleMs: 9980,
    joints: {
      "cola": ["cola", 54],
      "pata-1": ["pata", 37],
      "pata-2": ["pata", 27],
      "pata-3": ["pata", 24],
      "pata-4": ["pata", 38],
      "cabeza": ["cuello", 51],
    },
  },
  aristonec: {
    facing: -1, cycleMs: 9350,
    joints: {
      "cola-1": ["cola", 50],
      "cola-2": ["aleta", 22],
      "pata-1": ["aleta", 31],
      "pata-2": ["aleta", 47],
      "cabeza": ["cabeza", 64],
    },
  },
  astrapot: {
    facing: -1, cycleMs: 9450,
    joints: {
      "pata-1": ["pata", 35],
      "pata-2": ["pata", 45],
      "pata-3": ["pata", 37],
      "pata-4": ["pata", 63],
      "cabeza": ["cabeza", 86],
    },
  },
  atacamat: {
    facing: -1, cycleMs: 10500,
    joints: {
      "cola": ["cola", 50],
      "pata-1": ["pata", 32],
      "pata-2": ["pata", 26],
      "pata-3": ["pata", 56],
      "cabeza": ["cuello", 52],
    },
  },
  brachyde: {
    facing: -1, cycleMs: 7850,
    joints: {
      "cola": ["cola", 81],
      "pata-1": ["aleta", 30],
      "pata-2": ["aleta", 35],
      "cabeza-1": ["cabeza", 79],
      "cabeza-2": ["dorsal", 41],
    },
  },
  brontopod: {
    facing: -1, cycleMs: 10400,
    joints: {
      "cola": ["cola", 49],
      "pata-1": ["pata", 36],
      "pata-2": ["pata", 28],
      "pata-3": ["pata", 26],
      "pata-4": ["pata", 33],
      "cabeza": ["cuello", 47],
    },
  },
  burkesuch: {
    facing: -1, cycleMs: 8340,
    joints: {
      "cola": ["cola", 43],
      "pata-1": ["pata", 26],
      "pata-2": ["pata", 21],
      "pata-3": ["pata", 23],
      "pata-4": ["pata", 25],
      "cabeza": ["cabeza", 45],
    },
  },
  camptosau: {
    facing: -1, cycleMs: 7480, animation: "camina",
    joints: {
      "cola": ["cola", 53],
      "pata-1": ["pata", 31],
      "pata-2": ["pata", 36],
      "cabeza-1": ["cabeza", 41],
      "cabeza-2": ["brazo", 35],
      "cabeza-3": ["brazo", 17],
    },
  },
  carcharo: {
    facing: -1, cycleMs: 9330,
    joints: {
      "pata-1": ["aleta", 30],
      "cabeza-1": ["caudal", 84],
      "cabeza-2": ["cabeza", 81],
      "cabeza-3": ["dorsal", 47],
      "cabeza-4": ["aleta", 24],
    },
  },
  chilecebu: {
    facing: -1, cycleMs: 6100,
    joints: {
      "pata-1": ["pata", 37],
      "pata-2": ["pata", 33],
      "pata-3": ["pata", 49],
      "pata-4": ["cola", 36],
      "cabeza": ["pata", 29],
    },
  },
  chilesau: {
    facing: -1, cycleMs: 7200,
    joints: {
      "cola": ["cola", 43],
      "pata-1": ["pata", 27],
      "pata-2": ["pata", 29],
      "cabeza-1": ["brazo", 59],
      "cabeza-2": ["hocico", 38],
    },
  },
  cosmopol: {
    facing: -1, cycleMs: 9100,
    joints: {
      "pata-1": ["aleta", 29],
      "pata-2": ["aleta", 31],
      "cabeza-1": ["caudal", 82],
      "cabeza-2": ["cabeza", 77],
      "cabeza-3": ["dorsal", 45],
    },
  },
  cuvieron: {
    facing: 1, cycleMs: 9750,
    joints: {
      "pata-1": ["pata", 37],
      "pata-2": ["pata", 36],
      "pata-3": ["pata", 38],
      "pata-4": ["defensa", 36],
      "pata-5": ["defensa", 17],
    },
  },
  doedicur: {
    facing: -1, cycleMs: 9600,
    joints: {
      "cola": ["cola", 54],
      "pata-1": ["pata", 37],
      "pata-2": ["pata", 37],
      "pata-3": ["pata", 35],
      "pata-4": ["pata", 41],
      "cabeza": ["cabeza", 71],
    },
  },
  domeykod: {
    facing: -1, cycleMs: 8200,
    joints: {
      "cola": ["ala", 45],
      "pata-1": ["pie", 16],
      "pata-2": ["pie", 34],
      "cabeza-1": ["cabeza", 44],
      "cabeza-2": ["ala", 52],
    },
  },
  glyptodo: {
    facing: -1, cycleMs: 9100,
    joints: {
      "cola": ["cola", 56],
      "pata-1": ["pata", 38],
      "pata-2": ["pata", 34],
      "pata-3": ["pata", 27],
      "pata-4": ["pata", 40],
      "cabeza": ["cabeza", 79],
    },
  },
  gondwanan: {
    facing: -1, cycleMs: 10400,
    joints: {
      "cola-1": ["aleta", 29],
      "cola-2": ["cola", 22],
      "pata-1": ["aleta", 33],
      "cabeza-1": ["cuello", 33],
      "cabeza-2": ["aleta", 17],
    },
  },
  gonkoken: {
    facing: 1, cycleMs: 8600,
    joints: {
      "cola": ["cola", 55],
      "pata-1": ["pata", 34],
      "pata-2": ["pata", 38],
      "pata-3": ["pata", 27],
      "pata-4": ["pata", 30],
      "cabeza": ["cabeza", 44],
    },
  },
  grallator: {
    facing: -1, cycleMs: 6700,
    joints: {
      "cola": ["cola", 31],
      "pata-1": ["pata", 22],
      "pata-2": ["pata", 27],
      "cabeza-1": ["cabeza", 28],
      "cabeza-2": ["brazo", 11],
      "cabeza-3": ["brazo", 13],
    },
  },
  hippidio: {
    facing: -1, cycleMs: 7100,
    joints: {
      "cola": ["cola", 23],
      "pata-1": ["pata", 21],
      "pata-2": ["pata", 26],
      "pata-3": ["pata", 24],
      "pata-4": ["pata", 32],
      "cabeza": ["cabeza", 44],
    },
  },
  kaikaifi: {
    facing: -1, cycleMs: 8480,
    joints: {
      "pata-1": ["cola", 62],
      "cabeza-1": ["cabeza", 58],
      "cabeza-2": ["aleta", 20],
      "cabeza-3": ["aleta", 31],
    },
  },
  klohnia: {
    facing: -1, cycleMs: 6950,
    joints: {
      "cola": ["cola", 49],
      "pata-1": ["pata", 40],
      "pata-2": ["pata", 31],
      "pata-3": ["pata", 32],
      "pata-4": ["pata", 43],
      "cabeza": ["cabeza", 75],
    },
  },
  macrauch: {
    facing: -1, cycleMs: 9000,
    joints: {
      "cola": ["cola", 15],
      "pata-1": ["pata", 25],
      "pata-2": ["pata", 23],
      "pata-3": ["pata", 27],
      "pata-4": ["pata", 22],
      "cabeza": ["cuello", 38],
    },
  },
  magallano: {
    facing: -1, cycleMs: 6560,
    joints: {
      "pata-1": ["pata", 43],
      "pata-2": ["pata", 44],
      "pata-3": ["cola", 43],
      "cabeza-1": ["hocico", 95],
      "cabeza-2": ["brazo", 30],
    },
  },
  megalodon: {
    facing: -1, cycleMs: 11000,
    joints: {
      "pata-1": ["aleta", 31],
      "pata-2": ["aleta", 44],
      "cabeza-1": ["caudal", 85],
      "cabeza-2": ["cabeza", 85],
      "cabeza-3": ["dorsal", 53],
    },
  },
  megather: {
    facing: -1, cycleMs: 10300, animation: "desfile",
    joints: {
      "pata-1": ["pata", 51],
      "pata-2": ["pata", 43],
      "pata-3": ["cola", 44],
      "cabeza-1": ["brazo", 40],
      "cabeza-2": ["cabeza", 64],
    },
  },
  mylodon: {
    facing: -1, cycleMs: 9850,
    joints: {
      "pata-1": ["pata", 59],
      "pata-2": ["pata", 77],
      "cabeza-1": ["cabeza", 85],
      "cabeza-2": ["brazo", 46],
    },
  },
  myobrady: {
    facing: -1, cycleMs: 8000,
    joints: {
      "cola-1": ["cola", 52],
      "cola-2": ["aleta", 26],
      "pata-1": ["aleta", 21],
      "pata-2": ["aleta", 38],
      "cabeza-1": ["cabeza", 62],
      "cabeza-2": ["dorsal", 41],
    },
  },
  neogaeor: {
    facing: -1, cycleMs: 7870,
    joints: {
      "cola": ["cola", 56],
      "pata-1": ["aleta", 19],
      "pata-2": ["aleta", 26],
      "cabeza": ["cuello", 71],
    },
  },
  nesodon: {
    facing: -1, cycleMs: 9200,
    joints: {
      "cola": ["cola", 53],
      "pata-1": ["pata", 35],
      "pata-2": ["pata", 36],
      "pata-3": ["pata", 65],
      "cabeza": ["cabeza", 94],
    },
  },
  odobeno: {
    facing: -1, cycleMs: 9600,
    joints: {
      "pata-1": ["aleta", 35],
      "pata-2": ["aleta", 36],
      "pata-3": ["cola", 110],
      "cabeza": ["cabeza", 118],
    },
  },
  orretheri: {
    facing: -1, cycleMs: 5840,
    joints: {
      "cola": ["cola", 30],
      "pata-1": ["pata", 22],
      "pata-2": ["pata", 28],
      "pata-3": ["omitida", 22], // Recorte adicional de la quinta pata en el original.
      "pata-4": ["pata", 29],
      "pata-5": ["pata", 27],
      "cabeza": ["cabeza", 58],
    },
  },
  palaeola: {
    facing: -1, cycleMs: 7750,
    joints: {
      "cola": ["cola", 13],
      "pata-1": ["pata", 24],
      "pata-2": ["pata", 28],
      "pata-3": ["pata", 22],
      "pata-4": ["pata", 21],
      "cabeza-1": ["oreja", 14],
      "cabeza-2": ["oreja", 12],
    },
  },
  pantonca: {
    facing: -1, cycleMs: 7400,
    joints: {
      "cola": ["oreja", 32],
      "pata-1": ["pata", 55],
      "pata-2": ["pata", 42],
      "pata-3": ["pata", 41],
      "pata-4": ["pata", 52],
      "cabeza": ["cola", 41],
    },
  },
  parabront: {
    facing: -1, cycleMs: 10500,
    joints: {
      "cola": ["pata", 29],
      "pata-1": ["pata", 24],
      "pata-2": ["pata", 20],
      "pata-3": ["pata", 26],
      "pata-4": ["cola", 32],
      "cabeza": ["cuello", 33],
    },
  },
  pcaldere: {
    facing: -1, cycleMs: 7650, animation: "camina", travelScale: 0.56,
    joints: {
      "pata-1": ["pata", 30],
      "pata-2": ["pata", 21],
      "pata-3": ["cola", 68],
      "cabeza-1": ["cabeza", 95],
      "cabeza-2": ["aletaLateral", 42],
    },
  },
  pelagorn: {
    facing: -1, cycleMs: 6450, animation: "parada",
    joints: {
      "pata-1": ["pie", 32],
      "pata-2": ["cola", 50],
      "cabeza-1": ["pico", 46],
      "cabeza-2": ["fija", 51],
    },
  },
  pliopont: {
    facing: 1, cycleMs: 8080,
    joints: {
      "pata-1": ["cola", 73],
      "pata-2": ["aleta", 35],
      "pata-3": ["aleta", 25],
      "cabeza-1": ["cabeza", 79],
      "cabeza-2": ["dorsal", 37],
    },
  },
  pontiste: {
    facing: -1, cycleMs: 7850,
    joints: {
      "pata-1": ["aleta", 27],
      "pata-2": ["aleta", 35],
      "pata-3": ["cola", 68],
      "cabeza-1": ["cabeza", 83],
      "cabeza-2": ["dorsal", 43],
    },
  },
  pygoscel: {
    facing: 1, cycleMs: 7890, animation: "camina", travelScale: 0.56,
    joints: {
      "pata-1": ["pata", 49],
      "pata-2": ["pata", 29],
      "cabeza-1": ["cabeza", 76],
      "cabeza-2": ["aletaLateral", 16],
      "cabeza-3": ["aletaLateral", 23],
    },
  },
  smilodon: {
    facing: -1, cycleMs: 7700,
    joints: {
      "pata-1": ["pata", 56],
      "pata-2": ["pata", 41],
      "pata-3": ["pata", 38],
      "pata-4": ["pata", 78],
      "cabeza": ["cabeza", 82],
    },
  },
  sphenmeg: {
    facing: 1, cycleMs: 6050, animation: "parada",
    joints: {
      "pata-1": ["cola", 46],
      "pata-2": ["pie", 43],
      "cabeza": ["cabeza", 69],
    },
  },
  sphenurb: {
    facing: 1, cycleMs: 7320, animation: "camina", travelScale: 0.56,
    joints: {
      "pata-1": ["cola", 40],
      "pata-2": ["pata", 23],
      "pata-3": ["pata", 20],
      "cabeza-1": ["cabeza", 59],
      "cabeza-2": ["aletaLateral", 36],
    },
  },
  stegouros: {
    facing: -1, cycleMs: 8620, groundY: 327,
    joints: {
      "cola": ["pata", 37],
      "pata-1": ["pata", 32],
      "pata-2": ["mazo", 62],
      "cabeza-1": ["cabeza", 51],
      "cabeza-2": ["pata", 34],
      "cabeza-3": ["pata", 28],
    },
  },
  thalasso: {
    facing: -1, cycleMs: 10450,
    joints: {
      "cola-1": ["cola", 49],
      "cola-2": ["aleta", 42],
      "pata-1": ["aleta", 39],
      "pata-2": ["aleta", 46],
      "cabeza-1": ["cabeza", 54],
      "cabeza-2": ["aleta", 32],
    },
  },
  wunyelfia: {
    facing: -1, cycleMs: 9890,
    joints: {
      "cola-1": ["aleta", 24],
      "cola-2": ["cola", 32],
      "cola-3": ["aleta", 26],
      "pata-1": ["aleta", 22],
      "pata-2": ["aleta", 36],
      "cabeza": ["cuello", 34],
    },
  },
  yeutheri: {
    facing: -1, cycleMs: 6020,
    joints: {
      "cola": ["cola", 43],
      "pata-1": ["pata", 23],
      "pata-2": ["pata", 26],
      "pata-3": ["pata", 21],
      "pata-4": ["pata", 38],
      "cabeza-1": ["hocico", 58],
      "cabeza-2": ["oreja", 26],
    },
  },
};
