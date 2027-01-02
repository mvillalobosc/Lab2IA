// Prueba sin cámara ni navegador. El muestreo del dibujo está en rig-render.cjs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MovementTrack, moveName} from "../js/routines.js";
const all=JSON.parse(readFileSync(new URL("../assets/characters/index.json",import.meta.url)));
const variants=new Set();
assert.equal(all.length,50);
for(const character of all){
  const track=new MovementTrack(character);
  assert.equal(track.keys.length,3);
  for(const lang of ["es","en","pt"]){
    const names=track.keys.map(k=>moveName(k,lang));
    assert.equal(new Set(names).size,3,character.id+" "+lang);
    assert(names.every((name,i)=>name && name!==track.keys[i]));
  }
  const sequences=new Set();
  for(const [i,key] of track.keys.entries()){
    variants.add(key);
    track.clear();track.start(i,0);
    const sequence=[];
    for(let ms=0;ms<=3100;ms+=50){
      const s={t:ms/10000,swims:false,flies:false,direction:1,x:0,y:0,body:0,approach:0,drive:0,
        bend:0,tail:0,motionWeight:1,squashX:1,squashY:1,shadowScale:1};
      track.compose(s,{cycleMs:10000,turns:false},1,ms,ms);
      if(ms===300)assert.equal(track.manual?.index,i);
      const values=[s.x,s.y,s.body,s.approach,s.bend,s.wing,s.tail,s.arm,s.fluke,s.feet,s.step,s.squashY];
      assert(values.every(Number.isFinite),character.id+" "+key);
      sequence.push(values.map(v=>Math.round(v*1000)));
    }
    assert.equal(track.manual,null);
    sequences.add(JSON.stringify(sequence));
  }
  assert.equal(sequences.size,3,character.id);
}
console.log(all.length,"especies, tres acciones distintas por especie y",variants.size,"acciones en total.");
