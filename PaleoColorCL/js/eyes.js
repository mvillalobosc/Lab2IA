// Cada ojo se mueve con la pieza que lleva el trazo impreso. El orden es
// pieza, centro (x,y), radios, inclinación en grados y muestra de piel
// (x,y,semilado) en la textura. Una cara de tres cuartos puede ocupar dos piezas.
const eyes = {
  acrophoc: [["cuerpo",68,211,10,9,0,58,217,2]],
  altypote: [["cabeza",137,178,21.5,23.5,-6,139,208,7]],
  antifer: [["cuerpo",104,220,10,15,-5,116,205,4], ["cuerpo",160,221,15,16,0,160,245,5]],
  arackar: [["cabeza",71,64,16.5,17,6,77,89,4]],
  aristonec: [["cuerpo",170,134,20,20,2,176,161,6]],
  astrapot: [["cabeza",132,163,19,21.5,2,139,191,6]],
  atacamat: [["cabeza",111,37,13.5,12,-5,121,56,4]],
  brachyde: [["cuerpo",143,194,18.5,19,9,169,189,6]],
  brontopod: [["cabeza",86.5,34,10,11.5,-4,94,50,3]],
  burkesuch: [["cabeza",123,136,15,12,-7,141,145,4]],
  camptosau: [["cabeza-1",133,40,12.5,14,0,125,58,4]],
  chilecebu: [["cuerpo",159,106,18.5,18.5,0,122,102,5], ["cuerpo",215,99,19,19,0,238,131,5]],
  chilesau: [["cuerpo",174,74,24,26,0,192,102,8]],
  cuvieron: [["cuerpo",414,126,19.5,21,9,403,152,7]],
  domeykod: [["cabeza-1",208,235,18.5,18.5,-6,235,233,6,true]],
  gondwanan: [["cabeza-1",168,47,19,17,0,167,70,5]],
  gonkoken: [["cabeza",603,118,16,16,2,601,138,4]],
  grallator: [["cabeza-1",143,40,14.5,14,-5,161,41,4]],
  klohnia: [["cabeza",121,134,20.5,21.5,-7,129,161,6]],
  macrauch: [["cabeza",97,131,17.5,15,-3,73,130,5]],
  magallano: [["cuerpo",99,115,11,21,-9,111,90,6], ["cuerpo",198,102,23,25,-5,207,135,8]],
  megather: [["cabeza-2",109,45,12,12,2,123,53,3]],
  mylodon: [["cabeza-1",111,47,8,9,15,118,59,3], ["cabeza-1",164,54,13,13.5,7,150,44,4]],
  neogaeor: [["cabeza",167,123,21,16,0,164,146,5]],
  nesodon: [["cabeza",136,186,20,21,-13,133,216,7]],
  odobeno: [["cuerpo",191,136,23.5,27,2,203,169,8]],
  pantonca: [["cuerpo",101,108,14,16,-5,124,111,5], ["cuerpo",172,99,16,16,-6,169,122,5]],
  parabront: [["cabeza",50,90.5,9,9,0,60,97,2]],
  pelagorn: [["cuerpo",181,116,14,14,-9,158,114,4]],
  pliopont: [["cuerpo",462,184,19,18,5,459,208,6]],
  pontiste: [["cuerpo",203,210,21.5,24,0,203,243,8]],
  pcaldere: [["cabeza-1",133,49,8.5,8.5,0,121,55,2]],
  pygoscel: [["cabeza-1",200,64,8.5,8.5,0,210,58,2]],
  smilodon: [["cabeza",112,86,10.5,15,-6,121,104,4], ["cabeza",172,85,18.5,18,-5,149,78,5]],
  sphenmeg: [["cabeza",249,66,11,10,0,243,79,3]],
  sphenurb: [["cabeza-1",248,67,11.5,11,0,263,63,3]],
  stegouros: [["cabeza-1",93,137,18.5,17,-4,93,163,4]],
  thalasso: [["cuerpo",128,193,16.5,15.5,0,129,213,4]],
  wunyelfia: [["cabeza",154,53,17.5,16.5,0,129,48,5]],
};

// El párpado superior recorre más distancia. Al juntarse, ambos bordes
// comparten un arco suave. El iris conserva su tamaño detrás de la abertura.
function eyelid(ctx, source, eye, a) {
  const [,x,y,rx,ry,angle,u,v,r,cheek] = eye;
  const w = rx * (0.96 - 0.17*a);
  const side = ry * 0.07*a;
  const curve = side + ry * 0.29*a;
  const depth = ry * 1.24 * (1-a);
  const control = w * (1 - 0.6*a);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle * Math.PI / 180);
  ctx.globalAlpha *= Math.min(1,4*a);
  ctx.save();
  ctx.beginPath();
  // La esquina del ojo de la lámina suele ser más ancha que una elipse.
  const dx = rx*0.73, dy = ry*0.73;
  ctx.moveTo(rx,0);
  ctx.bezierCurveTo(rx,-dy, dx,-ry, 0,-ry);
  ctx.bezierCurveTo(-dx,-ry, -rx,-dy, -rx,0);
  ctx.bezierCurveTo(-rx,dy, -dx,ry, 0,ry);
  // En Domeykodactylus, seguir la mejilla sin tapar la mancha de debajo.
  if (cheek) ctx.bezierCurveTo(rx*0.36,ry*0.64, rx,ry*0.84, rx,0);
  else ctx.bezierCurveTo(dx,ry, rx,dy, rx,0);
  ctx.closePath();
  if (a < 1) {
    ctx.moveTo(-w,side);
    ctx.bezierCurveTo(-control,curve-depth, control,curve-depth, w,side);
    ctx.bezierCurveTo(control,curve+depth, -control,curve+depth, -w,side);
    ctx.closePath();
  }
  ctx.clip("evenodd");
  // Una pequeña zona limpia de la propia cara conserva el color del lápiz,
  // incluso si cambia la captura. No leer píxeles ni guardar copias del dibujo.
  ctx.drawImage(source,u-r,v-r,2*r,2*r,-rx,-ry,2*rx,2*ry);
  ctx.restore();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#17191d";
  ctx.lineWidth = Math.max(1.5,Math.min(2.7,rx*0.15));
  ctx.beginPath();
  ctx.moveTo(-w,side);
  ctx.bezierCurveTo(-control,curve-depth, control,curve-depth, w,side);
  ctx.stroke();
  ctx.restore();
}

export function blink(ctx, character, part, amount, canvas) {
  if (!(amount > 0) || !canvas) return;
  const list = eyes[character.id];
  if (!list) return;
  for (const eye of list) {
    if (eye[0] === part.id) eyelid(ctx, canvas, eye, Math.min(1,amount));
  }
}
