// Tres gestos por especie. Se animan sobre las articulaciones de la propia lámina.
// El perfil conserva las proporciones y la pintura. Las acciones son ilustrativas.
const programs = {
  acrophoc:"paddle bob dive", altypote:"scamper scent hop", antifer:"prance graze stamp",
  arackar:"reach graze brush", aristonec:"row dive rise", astrapot:"graze stamp march",
  atacamat:"graze reach stretch", brachyde:"breach dive dashSwim", brontopod:"stretch brush reach",
  burkesuch:"crouch strike lash", camptosau:"hop run salute", carcharo:"strikeSwim dive dashSwim",
  chilecebu:"bound look hop", chilesau:"run peck salute", cosmopol:"dive dashSwim strikeSwim",
  cuvieron:"trumpet stamp march", doedicur:"club crouch stamp", domeykod:"flap glide swoop",
  glyptodo:"tuck march sniff", gondwanan:"dive rise row", gonkoken:"graze march call",
  grallator:"run hop peck", hippidio:"gallop graze prance", kaikaifi:"strikeSwim dive lash",
  klohnia:"sniff scamper look", macrauch:"graze stretch march", magallano:"scent hop scamper",
  megather:"stretch wave reach", mylodon:"wave sniff march", myobrady:"paddle dashSwim rise",
  neogaeor:"rise row dive", nesodon:"stamp graze tuck", odobeno:"bob dive paddle",
  orretheri:"scamper hop scent", palaeola:"prance sniff bound", pantonca:"crouch strike lash",
  parabront:"reach brush graze", pcaldere:"waddle salute peck", pelagorn:"preen call look",
  pliopont:"dashSwim breach dive", pontiste:"dive breach bob", pygoscel:"salute hop waddle",
  smilodon:"strike crouch call", sphenmeg:"preen bob call", sphenurb:"waddle peck salute",
  stegouros:"club march graze", thalasso:"row bob paddle", wunyelfia:"row dive rise",
  yeutheri:"hop scent scamper", megalodon:"dashSwim strikeSwim dive"
};
const labels={
  flap:["Aletear","Flap","Bater asas"],glide:["Planear","Glide","Planar"],swoop:["En picada","Swoop","Mergulhar"],
  graze:["Comer","Graze","Comer"],march:["Marchar","March","Marchar"],club:["Coletazo","Tail slam","Golpe de cauda"],
  crouch:["Acechar","Stalk","Espreitar"],strike:["Saltar","Pounce","Saltar"],lash:["Agitar cola","Swish tail","Abanar cauda"],
  stretch:["Estirarse","Stretch","Esticar"],reach:["Alzarse","Reach up","Erguer-se"],brush:["Barrer cola","Sweep tail","Varrer"],
  wave:["Saludar","Wave","Acenar"],salute:["Saludar","Wave","Acenar"],call:["Llamar","Call","Chamar"],
  stamp:["Pisotón","Stomp","Pisar forte"],run:["Correr","Run","Correr"],hop:["Brincar","Hop","Pular"],
  sniff:["Husmear","Sniff","Farejar"],scent:["Olfatear","Sniff air","Farejar o ar"],prance:["Trotar","Trot","Trotar"],
  scamper:["Corretear","Scamper","Correr"],bound:["Saltar","Leap","Saltar"],gallop:["Galopar","Gallop","Galopar"],
  look:["Observar","Look around","Observar"],tuck:["Encogerse","Curl up","Encolher"],preen:["Acicalarse","Preen","Se limpar"],
  peck:["Picotear","Peck","Bicar"],waddle:["Balancear","Waddle","Balançar"],trumpet:["Barritar","Trumpet","Bramir"],
  row:["Remar","Paddle","Remar"],paddle:["Aletear","Flippers","Nadar"],dive:["Sumergirse","Dive","Mergulhar"],
  breach:["Saltar","Breach","Saltar"],dashSwim:["Acelerar","Sprint","Acelerar"],strikeSwim:["Emboscada","Ambush","Emboscar"],
  rise:["Emerger","Surface","Emergir"],bob:["Asomarse","Peek up","Espiar"]
};
export function movesFor(id) {
  return (programs[id]||"look hop call").split(" ");
}
export function moveName(key,lang) {
  return labels[key]?.[{es:0,en:1,pt:2}[lang]??0]??key;
}
const cycle=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
const parabola=t=>4*clamp(t)*(1-clamp(t));
const mix=(a,b,f)=>a+(b-a)*f;
// La amplitud y la fase se interpolan por componentes para que un cambio de
// orden no obligue a las patas a repetir todas las zancadas transcurridas.
function transition(from,to,weight){
  const x=mix(from.step*Math.cos(from.phase),to.step*Math.cos(to.phase),weight);
  const y=mix(from.step*Math.sin(from.phase),to.step*Math.sin(to.phase),weight);
  for(const name in from)from[name]=mix(from[name],to[name],weight);
  from.phase=Math.atan2(y,x);
  from.step=Math.hypot(y,x);
}
const span={flap:2150,glide:2950,swoop:2430,club:1920,strike:1650,hop:1460,stamp:1650,breach:2100,dive:2540,graze:2720,reach:2650,prance:2450};

// p avanza en tiempo real del animador, incluido su reloj de pausa.
// La preparación, el impulso y la recuperación tienen duraciones distintas.
function pose(key,p,beats) {
  const a=p*cycle, swing=Math.sin(a), arc=Math.sin(a*.5)**2;
  const prep=pulse(p,0,.14,.18,.31), hold=pulse(p,.12,.34,.64,.91);
  const land=pulse(p,.60,.73,.76,.97), two=Math.sin(a*2);
  const wave=Math.sin(a*beats), phase=a*beats;
  const m={lift:0,pitch:0,tail:0,reach:0,shift:0,depth:0,fold:0,arm:0,step:0,phase,
    wing:0,fluke:0,feet:0,chin:0,roll:0,flap:0,lean:0,brake:0};
  switch(key){
    case "flap":
      m.flap=1;m.wing=Math.sin(a*4-.45*Math.sin(4*a));
      m.lift=72*arc-9*m.wing;m.shift=.56*swing;m.reach=.75*arc;m.feet=hold;m.depth=.09*arc;break;
    case "glide":
      m.flap=1;m.wing=.25+.1*two;m.pitch=.12*swing;m.roll=.8*two;
      m.shift=.94*swing;m.depth=-.21*arc;m.lift=24*swing-20*arc;m.feet=.85;m.brake=.85;break;
    case "swoop":
      m.flap=1;m.wing=-.86*hold+.68*land;m.roll=.55*arc;
      m.pitch=-.34*pulse(p,.04,.18,.31,.51)+.31*pulse(p,.43,.58,.69,.9);
      m.lift=30*prep-85*hold+44*land;m.depth=.14*hold-.12*prep;
      m.shift=-.84*prep+.87*hold;m.reach=-1.1*hold+.9*land;m.feet=hold;m.brake=.8;break;
    case "crouch": case "tuck":
      m.fold=hold;m.reach=-1.75*hold+.42*land;m.pitch=-.117*hold;m.tail=.85*hold*two;
      m.shift=-.68*hold+.26*land;m.depth=key==="tuck"?-.18*hold:.04*hold;m.brake=hold;break;
    case "strike": case "bound": case "hop":{
      const big=key==="strike",leap=key==="bound";
      const q=(p-.20)/.5;
      const air=parabola(q);
      m.fold=prep+land;m.lift=air*(big?69:leap?80:52);
      m.pitch=(.22-.42*clamp(q))*air-.078*prep;
      m.shift=-.74*prep+(big ? .96:.56)*pulse(p,.21,.58,.71,.98);
      m.depth=.085*air;m.arm=air;m.tail=.9*air-.52*land;m.feet=air;
      m.reach=-.84*prep+.6*air-.5*land;m.brake=1;break;
    }
    case "club": case "lash": case "brush":{
      const hit=key==="club"?pulse(p,.23,.36,.39,.71):pulse(p,.1,.35,.7,.97);
      m.tail=key==="club"?1.95*hit-.38*land:1.62*Math.sin((key==="lash"?3:1.4)*a)*hit;
      m.fluke=m.tail;m.fold=.5*prep+.72*land;
      m.pitch=-.13*hit+.058*land;m.reach=-.9*hit;m.shift=.46*prep-.76*hit+.26*land;m.brake=.82;break;
    }
    case "run":case "march":case "scamper":case "gallop":case "prance":case "waddle":{
      const heavy=key==="march",bird=key==="waddle",gallop=key==="gallop";
      const count=heavy?3:bird?3:key==="scamper"?6:4;
      m.phase=a*count;m.step=1;
      const stride=Math.sin(m.phase);
      m.lift=bird?11*Math.abs(stride):heavy?5*Math.abs(stride):gallop?27*parabola((p*count)%1):13*stride*stride;
      m.pitch=(bird ? .142:heavy ? .035:.066)*stride;m.shift=.88*swing+(bird ? .17*stride:0);
      m.reach=.62*stride;m.tail=-.82*stride;m.arm=-stride;m.depth=.075*arc;
      m.lean=heavy ? .6:gallop?1:.1;break;
    }
    case "stamp":{
      const lift=pulse(p,.05,.32,.4,.53),hit=pulse(p,.45,.54,.56,.82);
      m.reach=.83*lift-.97*hit;m.pitch=.14*lift-.12*hit;m.fold=.86*hit;
      m.feet=lift;m.shift=-.25*lift+.49*hit;m.tail=.55*hit;m.brake=.9;break;
    }
    case "reach":case "stretch":case "trumpet":
      m.reach=hold*(1.7+.25*Math.sin(3*a));m.pitch=hold*(key==="reach" ? .18:.12);
      m.lift=8*hold;m.tail=-.88*hold;m.arm=1.2*hold;m.depth=.035*hold;m.shift=.39*hold;
      m.feet=.5*hold;m.brake=hold;break;
    case "graze":case "sniff":case "peck":case "preen":{
      const nibble=key==="peck"?Math.sin(3*a):key==="sniff"?Math.sin(5*a):Math.sin(2*a);
      const dip=hold*(.86+.26*nibble);
      m.reach=-2*dip;m.pitch=-(key==="peck" ? .19:.14)*dip;m.fold=.78*dip;
      m.arm=key==="preen"?hold*wave:0;m.chin=dip;m.shift=.4*dip;m.tail=.82*hold*two;m.brake=hold;break;
    }
    case "salute":case "wave":case "call":case "look":case "scent":
      m.arm=key==="salute"||key==="wave"?hold*(1.02+.75*Math.sin(3*a)):.46*hold;
      m.reach=hold*(1.2+.7*two);m.chin=hold*(1+.7*Math.sin(3*a));m.pitch=.115*hold+.048*two;
      m.depth=.082*hold;m.shift=.52*swing;m.tail=.7*two;m.brake=hold;
      if(key==="call")m.lift=11*hold;
      break;
    case "breach":{
      const q=(p-.14)/.62;
      m.lift=116*parabola(q)-21*(prep+land);
      m.pitch=(.62-1.24*clamp(q))*parabola(q)+.15*(prep-land);
      m.shift=-.77*prep+.88*land;m.depth=.12*arc;m.fluke=.72*two;m.arm=-.8*hold;break;
    }
    case "paddle":
      // Aleteo corto y alternado, con un giro lateral al extender las aletas.
      m.arm=1.63*Math.sin(a*4);m.roll=.62*two;m.depth=-.13*arc;
      m.pitch=.075*Math.cos(4*a);m.shift=.38*two;m.lift=41*arc-9*two;
      m.reach=.96*hold;m.fluke=.93*Math.cos(4*a);m.feet=hold;break;
    case "row":
      m.lift=20*two+19*arc;m.pitch=.125*two;m.arm=1.38*wave;m.fluke=-.8*wave;
      m.shift=.75*swing;m.depth=.072*arc;break;
    case "rise":case "bob":
      m.lift=(key==="rise"?73:48)*hold+11*two;m.pitch=.235*hold-.12*land;m.arm=-.85*wave;
      m.shift=.6*swing;m.depth=.12*hold;m.fluke=.82*wave;m.reach=1.27*hold;break;
    case "dive":
      m.lift=-82*hold+24*land;m.pitch=-.29*swing;m.shift=.87*swing;m.depth=-.24*hold;
      m.reach=-1.3*swing;m.arm=1.02*two;m.fluke=wave;break;
    case "strikeSwim":case "dashSwim":
      m.lift=key==="strikeSwim"?52*hold-24*prep:24*two;
      m.pitch=key==="strikeSwim" ? .18*two:.09*swing;
      m.fluke=1.28*Math.sin(a*5);m.shift=-.93*prep+.97*hold;
      m.reach=.7*hold;m.arm=-.86*hold;m.depth=.146*hold-.09*prep;break;
  }
  return m;
}

// La acción pedida tiene preferencia y, al terminar, se vuelve a la
// secuencia automática sin reiniciar la trayectoria ni invertir el perfil.
export class MovementTrack {
  constructor(character){
    this.keys=movesFor(character.id);
    this.index=character.number??0;
    this.period=3020+((this.index*59)%8)*110;
    this.clear();
  }
  clear(){this.manual=null;this.previous=null;this.next=0;}
  start(index,now){
    if(index==null)index=this.next;
    if(index<0||index>2)return;
    this.previous=this.manual;
    this.manual={index,now};
    this.next=(index+1)%3;
  }
  compose(state,animation,native,elapsed,now){
    const measure=elapsed/this.period, bar=Math.floor(measure);
    const index=(bar+Math.floor(bar/3))%3;
    const rest=bar%4===3;
    const key=this.keys[index];
    const t=measure-bar;
    const beats=3+(this.index%3);
    const p=clamp((t-.025)/(rest ? .63:.88));
    const weight=pulse(p,0,.14,.81,1)*(rest ? .35:.83);
    const motion=pose(key,p,beats);
    let blend=weight;
    let slot=index;
    if(this.manual){
      const start=now-this.manual.now;
      const command=this.keys[this.manual.index];
      const duration=span[command]||2200;
      const q=clamp(start/duration);
      if(q<1){
        slot=this.manual.index;
        let mixIn=ease(start/180);
        let next=pose(command,q,beats);
        let current=pulse(q,0,.075,.86,1);
        if(this.previous && mixIn<1){
          const old=this.keys[this.previous.index];
          const f=clamp((now-this.previous.now)/(span[old]||2200));
          const oldMove=pose(old,f,beats);
          const oldBlend=pulse(f,0,.075,.86,1);
          const fade=(1-mixIn)*oldBlend;
          transition(next,oldMove,fade);
          current=Math.max(current,fade);
        }
        const cross=pulse(q,0,.079,.87,1);
        transition(motion,next,Math.max(cross,current));
        blend=mix(blend,1,Math.max(cross,current));
      } else this.clearManual();
    }
    const s=state,m=motion;
    const step=blend*m.step;
    const flying=s.flies || s.swims;
    const timing=animation.cycleMs;
    let turnDistance=1;
    if(animation.turns){
      let edge=0;
      for(const segment of animation.segments){
        if(segment.turning)turnDistance=Math.min(turnDistance,Math.abs(s.t-edge),Math.abs(s.t-segment.until));
        edge=segment.until;
      }
    }
    const settle=s.turning?0:ease(turnDistance*timing/194);
    // El primer cuadro coincide con el papel antes de soltar los extremos.
    s.articulation=settle*ease(elapsed/180);
    s.roll=m.roll*blend;
    s.wing=m.wing*blend;
    s.flap=m.flap*blend;
    s.fins=(m.arm+m.roll)*blend;
    s.arm=m.arm*blend;
    s.feet=m.feet*blend;
    s.chin=m.chin*blend;
    s.fluke=m.fluke*blend;
    s.lean=m.lean*blend;
    s.step=step;
    s.actionPhase=m.phase;
    s.motionWeight*=1-m.brake*blend;
    const drift=s.turning?0:ease(turnDistance*timing/460);
    s.x=Math.max(-1,Math.min(1,mix(s.x,s.direction*m.shift,blend*.84*drift)));
    const loft=m.lift*blend;
    s.y=mix(s.y,0,blend*.74)-loft;
    s.approach=mix(s.approach,m.depth,blend);
    s.body=s.body*(1-.71*blend)-native*blend*m.pitch;
    s.bend=mix(s.bend,m.reach,blend);
    s.tail=mix(s.tail,m.tail+(s.swims?m.fluke:0),blend);
    s.drive*=1-.75*blend;
    s.squashX*=1+.048*m.fold*blend;
    s.squashY*=1-.126*m.fold*blend;
    s.shadowScale*=1-.21*clamp(loft/95)+.055*m.fold*blend;
    if(!flying && !s.turning)s.y+=Math.abs(Math.sin(s.body))*6;
    const blinkPeriod=2840+this.index%7*213;
    const pos=(elapsed+this.index*178)%blinkPeriod;
    s.blink=s.articulation*Math.max(pulse(pos,1030,1105,1125,1224),
      Math.floor(elapsed/blinkPeriod)%3===2?pulse(pos,1315,1380,1390,1472):0);
    s.highlight=this.manual?slot:-1;
    return s;
  }
  clearManual(){this.manual=this.previous=null;}
}
