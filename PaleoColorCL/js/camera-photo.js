import { detectMarkerQuads } from "./marks.js?v=103";
import { identifyDrawing } from "./recognition.js?v=103";
import { manualPhoto, prepareExposure } from "./photo.js?v=103";

// Un plano sin código también puede iniciar una animación. Buscar sólo
// antes de tener pintura, con la cámara estable y una copia de tamaño limitado.
// Nunca cambiar de animal con una predicción sobre un dibujo ya capturado.
export class FirstDrawing {
  constructor(){
    this.mini=document.createElement("canvas");
    this.mini.width=36;this.mini.height=36;
    this.ctx=this.mini.getContext("2d",{willReadFrequently:true});
    this.reset();
  }
  reset(){
    this.previous=null;this.attempt=null;
    this.next=0;this.pending=false;this.lastCheck=-Infinity;
  }
  stable(source,now){
    if(this.pending || now<this.next || now-this.lastCheck<230)return false;
    this.lastCheck=now;
    const ctx=this.ctx;
    ctx.drawImage(source,0,0,36,36);
    const data=ctx.getImageData(0,0,36,36).data;
    const prev=this.previous;
    this.previous=data;
    if(!prev)return false;
    let bright=0,dark=0,delta=0,change=0, min=255, max=0;
    for(let i=1;i<data.length;i+=4){
      bright+=data[i]>44;
      min=Math.min(min,data[i]);max=Math.max(max,data[i]);
      dark+=data[i]<220;
      delta+=Math.abs(data[i]-prev[i]);
      if(this.attempt)change+=Math.abs(data[i]-this.attempt[i]);
    }
    const n=data.length/4;
    if(bright<n*.09 || dark<4 || max-min<20 || delta/n>30)return false;
    if(this.attempt && change/n<2.5 && now<this.next+3200)return false;
    this.attempt=data;this.next=now+1450;
    return true;
  }

  async find(source,id){
    this.pending=true;
    const canvas=document.createElement("canvas");
    try{
      const k=Math.min(1,1050/Math.max(source.videoWidth,source.videoHeight));
      canvas.videoWidth=canvas.width=Math.round(source.videoWidth*k);
      canvas.videoHeight=canvas.height=Math.round(source.videoHeight*k);
      canvas.getContext("2d",{willReadFrequently:true}).drawImage(source,0,0,canvas.width,canvas.height);
      prepareExposure(canvas);
      const match=identifyDrawing(canvas,id,detectMarkerQuads(canvas));
      if(!match?.accepted || match.quality<(match.markers?.length===4 ? .28 : .39) || match.margin<.11)return null;
      const result=await manualPhoto({canvas},match.id,match.corners,"frame");
      return {...result,markerCount:match.markers?.length||0};
    } finally {
      canvas.width=canvas.height=1;
      this.pending=false;
    }
  }
}
