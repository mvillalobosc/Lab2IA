/** La textura se mueve en coordenadas de la lámina. El navegador proyecta la capa
 * completa con la homografía de las cuatro marcas, incluido el acortamiento por perspectiva.
 * En pantalla sólo quedan la interfaz, el QR y la ficha de lectura. */
export function planeFor([w,h]) {
  const left=Math.ceil(w*.26), top=Math.ceil(Math.max(h*.56,w*.41));
  const width=w+2*left, height=top+h+Math.ceil(h*.21);
  return {left, top, width, height,
    pose:{width:w,height:h,center:[left+w/2,top+h/2],angle:0}};
}

export function projectPlane(plane, transform, screen) {
  const { left, top, width, height, pose }=plane;
  const { scale, x, y }=screen;
  // Primero píxeles internos → cuadrado unitario, luego video → escena visible.
  const m=[];
  for(let i=0;i<9;i+=3) {
    m[i]=transform[i]/pose.width;
    m[i+1]=transform[i+1]/pose.height;
    m[i+2]=transform[i+2]-left*m[i]-top*m[i+1];
  }
  for(let j=0;j<3;j++){
    m[j]=scale*m[j]+x*m[6+j];
    m[j+3]=scale*m[j+3]+y*m[6+j];
  }
  if(!m.every(Number.isFinite)) return null;
  for (const u of [0,width]) for(const v of [0,height]) {
    if (m[6]*u+m[7]*v+m[8] < 0.04) return null;
  }
  // CSS matrix3d usa orden por columnas.
  return [m[0],m[3],0,m[6],m[1],m[4],0,m[7],0,0,1,0,m[2],m[5],0,m[8]];
}
