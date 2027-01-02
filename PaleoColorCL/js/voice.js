import { APP_VERSION } from "./config.js?v=102";

// Recreaciones sonoras para la actividad. En los tiburones se oye el paso por el agua.
// La velocidad varía el registro y la duración, sin cambiar la grabación original.
export const CALLS = Object.freeze({
  acrophoc:["seal",.86], altypote:["steg",1.42], antifer:["deer",.89],
  arackar:["sauropod",.98], aristonec:["sauropod",1.19], astrapot:["sloth",.72],
  atacamat:["sauropod",.81], brachyde:["dolphin",1.18], brontopod:["sauropod",.73],
  burkesuch:["croc",1.08], camptosau:["ornith",1.16], carcharo:["shark",.95],
  chilecebu:["primate",1.12], chilesau:["croc",1.41], cosmopol:["shark",1.2],
  cuvieron:["elephant",.77], doedicur:["steg",.76], domeykod:["bird",.79],
  glyptodo:["steg",.89], gondwanan:["croc",.97], gonkoken:["ornith",.92],
  grallator:["bird",.66], hippidio:["horse",.84], kaikaifi:["croc",.67],
  klohnia:["small",1.25], macrauch:["deer",.73], magallano:["small",.88],
  megather:["sloth",.67], mylodon:["sloth",.88], myobrady:["shark",1.36],
  neogaeor:["bird",1.23], nesodon:["steg",1.15], odobeno:["dolphin",.69],
  orretheri:["small",1.11], megalodon:["shark",.71], palaeola:["sloth",1.23],
  pantonca:["cat",1.03], parabront:["sauropod",.9], pelagorn:["bird",.92],
  pliopont:["dolphin",1.03], pontiste:["dolphin",.91], pcaldere:["penguin",1.16],
  pygoscel:["penguin",.8], smilodon:["cat",.74], sphenmeg:["penguin",.93],
  sphenurb:["penguin",1.04], stegouros:["steg",1.03], thalasso:["sloth",1.06],
  wunyelfia:["croc",.82], yeutheri:["small",1.37]
});

const decoded=new Map();
async function readSample(name, ctx) {
  if (decoded.has(name)) return decoded.get(name);
  const request=(async()=>{
    const inline=window.PALEO_SOUNDS?.[name];
    let bytes;
    if(inline) bytes=Uint8Array.from(atob(inline),c=>c.charCodeAt(0)).buffer;
    else {
      const r=await fetch("assets/sounds/"+name+".mp3?v="+APP_VERSION);
      if(!r.ok) throw new Error("audio");
      bytes=await r.arrayBuffer();
    }
    return ctx.decodeAudioData(bytes);
  })();
  decoded.set(name,request);
  try { return await request; }
  catch(e) { decoded.delete(name); throw e; }
}

export class VoiceBox {
  constructor() {
    this.serial=0;
    this.current=null;
    this.context=null;
    this.muted=false;
  }
  attach(ctx){ this.context=ctx; }
  load(voice,baseDir,id) {
    this.stop();
    this.call=CALLS[id];
    if(this.context && this.call && !this.muted) readSample(this.call[0],this.context).catch(()=>{});
  }
  play() {
    if(this.muted || !this.call || !this.context) return false;
    this.stop();
    const serial=this.serial;
    const [name,rate]=this.call;
    const ctx=this.context;
    this.onState?.("loading");
    // Los cambios de especie, de pestaña o de modo invalidan cualquier lectura en curso.
    Promise.all([readSample(name,ctx),ctx.state==="running" ? null : ctx.resume()])
      .then(([clip])=>{
        if(serial!==this.serial || this.muted) return;
        const voice=ctx.createBufferSource(), gain=ctx.createGain();
        voice.buffer=clip;
        voice.playbackRate.value=rate;
        gain.gain.value=.8;
        voice.connect(gain);
        gain.connect(ctx.destination);
        voice.onended=()=>{
          voice.disconnect(); gain.disconnect();
          if(serial!==this.serial) return;
          this.current=null;
          this.onState?.("idle");
        };
        this.current=voice;
        voice.start();
        this.onState?.("playing");
      }).catch(()=>{if(serial===this.serial)this.onState?.("error");});
    return true;
  }
  stop(){
    this.serial++;
    if(this.current) {
      try { this.current.stop(); } catch { /* ya terminó */ }
      this.current=null;
    }
    this.onState?.("idle");
  }
}
