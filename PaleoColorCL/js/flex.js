// Flexión progresiva de cada pieza articulada. La unión mantiene el mismo
// desplazamiento que el pivote. El extremo libre tarda más en seguirlo.
export function drawLimb(ctx, image, part, s, native) {
  const box = image.inkBounds;
  if (!box || !part.radius || !s.articulation || typeof ctx.transform !== "function")
    return ctx.drawImage(image,0,0);
  const {x0,x1,y0,y1} = box;
  const [px,py] = part.pivot;
  const dx = Math.max(px-x0,x1-px), dy = Math.max(py-y0,y1-py);
  let horizontal = dx>dy, bend=0, shorten=0;
  const phase = (part.phase||0)*Math.PI*2;
  const gait = s.gait + phase;
  const a = s.actionPhase + phase;
  switch (part.role) {
    case "ala": {
      if (s.flies) {
        const stroke=s.wing+(1-s.flap)*.66*Math.sin(gait-.4);
        if (horizontal) {
          bend = -.32*stroke+.10*s.roll;
          shorten = .10*Math.abs(stroke);
        } else {
          bend = -native*(.17*stroke+.095*s.roll);
          shorten = Math.max(-.06,.13-.17*stroke);
        }
      } else bend = native*(.16*s.arm+.05*Math.sin(gait));
      break;
    }
    case "cola": case "mazo": case "caudal": {
      const club=part.role==="mazo", fish=part.role==="caudal" || s.swims;
      horizontal=dx>dy*.72;
      const ripple = Math.sin(gait-1.1);
      const lash = fish ? (.075*ripple+.116*s.fluke) :
        (club?-.122:-.15)*s.tail+.045*ripple;
      bend = horizontal ? lash : -native*lash;
      shorten = fish ? Math.abs(lash)*.53 : club ? .048*Math.abs(s.tail) : 0;
      break;
    }
    case "pie": case "pata": {
      horizontal=false;
      const support=s.motionWeight*(1-s.step);
      const stride=Math.sin(a-.42)*s.step + Math.sin(gait-.42)*support;
      const knee=Math.max(0,Math.cos(a))*s.step + Math.max(0,-Math.cos(gait))*support;
      bend = native*(-.145*stride+(part.phase>.25?-.12:.12)*s.feet);
      shorten = .117*knee+.14*s.feet;
      break;
    }
    case "aleta": case "aletaLateral": case "brazo":
      bend = (part.side || native)*(.17*s.arm+.07*Math.sin(gait-.75));
      shorten = .066*Math.abs(s.arm);
      break;
    default:
      return ctx.drawImage(image,0,0);
  }
  const extent=horizontal?dx:dy;
  const lo=horizontal?x0:y0, hi=horizontal?x1:y1, axis=horizontal?px:py;
  const sign=(hi-axis>axis-lo?1:-1);
  const fixed=Math.min(part.radius*.7,extent*.40);
  const strength=(extent-fixed)*s.articulation;
  const cross=bend*strength, along=-sign*shorten*strength;
  if (Math.abs(cross)+Math.abs(along)<.28 || !Number.isFinite(cross+along))
    return ctx.drawImage(image,0,0);
  // Banda por banda, compartir la posición del extremo con la siguiente.
  // El solape de 1 px compensa el redondeo subpíxel del navegador móvil.
  const bands=Math.min(9,Math.max(4,Math.ceil((hi-lo)/31)));
  const q=x=>Math.max(0, (sign*(x-axis)-fixed)/(extent-fixed))**2;
  let start=lo, qa=q(lo);
  for(let i=1;i<=bands;i++){
    const end=lo+Math.round(i*(hi-lo)/bands);
    const qb=q(end), slope=(qb-qa)/(end-start), offset=qa-slope*start;
    const a=Math.max(lo,start-1), b=Math.min(hi,end+1);
    ctx.save();
    if(horizontal){
      ctx.transform(1+along*slope,cross*slope,0,1,along*offset,cross*offset);
      ctx.drawImage(image,a,y0,b-a,y1-y0,a,y0,b-a,y1-y0);
    }else{
      ctx.transform(1,0,cross*slope,1+along*slope,cross*offset,along*offset);
      ctx.drawImage(image,x0,a,x1-x0,b-a,x0,a,x1-x0,b-a);
    }
    ctx.restore();
    start=end;qa=qb;
  }
}
