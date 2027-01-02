// Leer la selección mientras el proveedor de Android aún la expone. Todas las
// decodificaciones posteriores usan exclusivamente los bytes de esta copia.
const READ_MS = 10000;
const DECODE_MS = 8500;

function limited(promise, ms, cancel, dispose) {
  return new Promise((resolve,reject) => {
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      reject(new Error("timeoutPhoto"));
      cancel?.();
    },ms);
    Promise.resolve(promise).then(value => {
      clearTimeout(timer);
      if (expired) dispose?.(value);
      else resolve(value);
    }, error => { clearTimeout(timer); reject(error); });
  });
}

function readOnce(file) {
  // También se admiten bytes ya residentes en memoria.
  if (ArrayBuffer.isView(file.data)) return Promise.resolve(file.data);
  if (typeof FileReader === "function") {
    const reader = new FileReader();
    const read = new Promise((resolve,reject) => {
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.onabort = () => reject(new Error("fileAccess"));
      try {
        reader.readAsArrayBuffer(file);
      } catch (error) {
        // Sólo si el lector ni siquiera aceptó el objeto. Un fallo de E/S
        // posterior nunca dispara una segunda lectura de la misma selección.
        if (error.name === "TypeError" && typeof file.arrayBuffer === "function") resolve(file.arrayBuffer());
        else reject(error);
      }
    });
    return limited(read,READ_MS,()=>reader.abort?.());
  }
  return limited(file.arrayBuffer(),READ_MS);
}

function dimensions(width,height,limit=1920) {
  const ratio=Math.min(1,limit/Math.max(width,height),Math.sqrt(3000000/(width*height)));
  return [Math.max(1,Math.round(width*ratio)), Math.max(1,Math.round(height*ratio))];
}

// Leer sólo el encabezado en memoria permite pedir reducción al decodificador
// antes de materializar una foto de muchos megapíxeles en el lienzo.
function jpegSize(bytes) {
  const word=i=>bytes[i]*256+bytes[i+1];
  for(let i=2; i+9<bytes.length && bytes[i]===255;) {
    while(bytes[i]===255) i++;
    const tag=bytes[i++];
    if (tag===218 || tag===217) break;
    if (tag===1 || (tag>=208 && tag<=216)) continue;
    const len=word(i);
    if (!(len>=2 && i+len<=bytes.length)) break;
    if (tag>=192 && tag<=207 && ![196,200,204].includes(tag) && len>=8) {
      return [word(i+5),word(i+3)];
    }
    i+=len;
  }
  return [];
}

function header(bytes,declared) {
  const head=String.fromCharCode(...bytes.subarray(0,64));
  if (head.startsWith("\xff\xd8\xff")) return ["image/jpeg",...jpegSize(bytes)];
  if (head.startsWith("\x89PNG\r\n\x1a\n")) {
    if(bytes.length<24) throw new Error("photoInvalid");
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    return ["image/png",view.getUint32(16),view.getUint32(20)];
  }
  if (head.startsWith("RIFF") && head.slice(8,12)==="WEBP") {
    const word=i=>bytes[i]+bytes[i+1]*256;
    const tag=head.slice(12,16);
    if(tag==="VP8X") return ["image/webp",word(24)+bytes[26]*65536+1,word(27)+bytes[29]*65536+1];
    if(tag==="VP8 ") return ["image/webp",word(26)&16383,word(28)&16383];
    if(tag==="VP8L") return ["image/webp",1+(word(21)&16383),1+((word(22)>>6)+(bytes[24]&15)*1024)];
    return ["image/webp"];
  }
  if (head.startsWith("GIF8")) return ["image/gif"];
  if (head.startsWith("BM")) return ["image/bmp"];
  if (head.startsWith("ftyp",4)) {
    if (/avif|avis/.test(head)) return ["image/avif"];
    if (/heic|heix|hevc|mif1|msf1/.test(head)) return ["image/heic"];
  }
  const type=String(declared||"").toLowerCase().split(";")[0];
  if (!type.startsWith("image/") || type.includes("svg") || head.trimStart().startsWith("<")) {
    throw new Error("photoInvalid");
  }
  return [type];
}

async function localPhoto(file) {
  if (!file) throw new Error("photoInvalid");
  let data;
  let failure;
  try { data=await readOnce(file); } catch (error) { failure=error; }
  // Un lector del sistema puede estar bloqueado aunque el File siga siendo
  // válido. Usar la segunda interfaz sólo si no se obtuvo ningún byte.
  if(!data?.byteLength && typeof file.arrayBuffer==="function" && typeof FileReader==="function" && file.size!==0) {
    try {data=await limited(file.arrayBuffer(),READ_MS);}
    catch(error){failure=error;}
  }
  if(!data?.byteLength) {
    if(failure?.message==="timeoutPhoto") throw failure;
    if(failure)throw new Error(failure?.name==="RangeError"?"fileMemory":"fileAccess");
    throw new Error("photoInvalid");
  }
  const bytes=ArrayBuffer.isView(data) ? new Uint8Array(data.buffer,data.byteOffset,data.byteLength) : new Uint8Array(data);
  const [type,w,h]=header(bytes,file.type);
  const options={imageOrientation:"from-image"};
  if (w && h && (Math.max(w,h)>1920 || w*h>3000000)) {
    // Especificar sólo un eje conserva la relación de aspecto al aplicar EXIF.
    // El segundo ajuste, al dibujar, usa ya las dimensiones orientadas.
    options.resizeWidth=dimensions(w,h)[0];
    options.resizeQuality="high";
  }
  try {
    const blob=new Blob([bytes],{type});
    return {blob,source:blob,options};
  } catch {
    throw new Error("fileMemory");
  }
}

function render(image,canvas) {
  const width=image.naturalWidth||image.width, height=image.naturalHeight||image.height;
  if (!(width>0 && height>0)) throw new Error("fileFormat");
  for(const limit of [1920,1280,960]) {
    const [w,h]=dimensions(width,height,limit);
    try {
      canvas.width=w;
      canvas.height=h;
      const ctx=canvas.getContext("2d",{willReadFrequently:true}) || canvas.getContext("2d");
      if (!ctx || ctx.isContextLost?.()) throw new Error("fileMemory");
      ctx.imageSmoothingQuality="high";
      ctx.fillStyle="#fff";
      ctx.fillRect(0,0,w,h);
      ctx.drawImage(image,0,0,w,h);
      if (ctx.isContextLost?.() || (ctx.getImageData && !ctx.getImageData(0,0,1,1).data[3])) {
        throw new Error("fileMemory");
      }
      canvas.videoWidth=w;
      canvas.videoHeight=h;
      return;
    } catch (error) {
      if (error?.name==="SecurityError") throw new Error("pixelBlock");
      if (error?.name==="InvalidStateError") throw new Error("fileFormat");
      if (Math.max(w,h)<=960) break;
      canvas.width=canvas.height=1;
    }
  }
  throw new Error("fileMemory");
}

async function htmlImage(src,canvas) {
  const image=new Image();
  try {
    await limited(new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=()=>reject(new Error("fileFormat"));
      image.src=src;
    }),DECODE_MS);
    render(image,canvas);
  } finally {
    image.onload=image.onerror=null;
    image.removeAttribute?.("src");
  }
}

export async function drawPhoto(file,canvas) {
  let local;
  try {local=await localPhoto(file);}
  catch(error){
    // Algunos proveedores permiten al navegador mostrar el archivo aunque
    // hayan denegado las dos lecturas binarias. Usar el File sin modificar.
    if (!["fileAccess","timeoutPhoto","photoInvalid"].includes(error?.message) ||
        !file || !(file instanceof Blob) || !/^image\/(?:webp|jpe?g|png|avif|heic|heif|bmp|gif)$/i.test(file.type)) throw error;
    let url;
    try {
      url=URL.createObjectURL(file);
      await htmlImage(url,canvas);
      return;
    } catch (cause) {
      if(["fileMemory","pixelBlock"].includes(cause?.message))throw cause;
      throw error;
    } finally {if(url)URL.revokeObjectURL(url);}
  }
  const {blob,source,options}=local;
  let timedOut=false, uniform=false;
  if(typeof createImageBitmap==="function") {
    let bitmap;
    try {
      bitmap=await limited(createImageBitmap(source,options),DECODE_MS,null,late=>late?.close?.());
      render(bitmap,canvas);
      // Algunos decodificadores entregan un bitmap del tamaño esperado pero
      // sin píxeles. Una banda central plana merece un intento con Image.
      const check=canvas.getContext("2d");
      if (check?.getImageData) {
        const row=check.getImageData(0,Math.floor(canvas.height/2),canvas.width,1).data;
        let min=255,max=0;
        for(let i=0;i<row.length;i+=4){const y=row[i+1];min=Math.min(y,min);max=Math.max(y,max);}
        if(max-min<2){uniform=true;throw new Error("flatBitmap");}
      }
      return;
    } catch (error) {
      if(error?.message==="pixelBlock")throw error;
      timedOut=error?.message==="timeoutPhoto";
    } finally {
      bitmap?.close?.();
    }
  }
  // La URL temporal apunta a los bytes locales, no al selector de archivos.
  let url;
  try {
    url=URL.createObjectURL(blob);
    await htmlImage(url,canvas);
    return;
  } catch (error) {
    if(error?.message==="pixelBlock")throw error;
    if (error?.message==="fileMemory" || error?.name==="RangeError") throw new Error("fileMemory");
    if (error?.message==="timeoutPhoto") throw error;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
  if(blob.type==="image/heic" && typeof Worker==="function"){
    return decodeHeif(blob,canvas);
  }
  // Si la página bloquea blob: pero permite imágenes data: (como las de las
  // fichas), convertir sólo la copia comprimida y únicamente como último recurso.
  if(typeof FileReader==="function") {
    try {
      const reader=new FileReader();
      const data=await limited(new Promise((resolve,reject)=>{
        reader.onload=()=>resolve(reader.result);
        reader.onerror=reader.onabort=()=>reject(new Error("fileFormat"));
        reader.readAsDataURL(blob);
      }),DECODE_MS,()=>reader.abort?.());
      await htmlImage(data,canvas);
      return;
    } catch(error) {
      if(error?.message==="pixelBlock")throw error;
      if (error?.message==="fileMemory" || error?.name==="RangeError") throw new Error("fileMemory");
      if (error?.message==="timeoutPhoto") throw error;
    }
  }
  // Si el bitmap se pudo leer y el segundo decodificador no está disponible,
  // dejar que la detección distinga una foto plana de una lámina oscura.
  if(uniform && canvas.width>1 && canvas.height>1) return;
  throw new Error(timedOut ? "timeoutPhoto" : "fileFormat");
}

// El decodificador HEIF adicional vive en un proceso de trabajo efímero.
// Sólo se comparte el blob local con él. No se transmite la foto por red.
async function decodeHeif(file,canvas) {
  let src,worker;
  try {
    if(window.PALEO_HEIF)src=URL.createObjectURL(new Blob([window.PALEO_HEIF],{type:"text/javascript"}));
    worker=new Worker(src||"js/vendor/heif-worker.js?v=106");
    const data=await limited(new Promise((resolve,reject)=>{
      worker.onmessage=e=>e.data?.image?resolve(e.data.image):reject(new Error(e.data?.error||"fileFormat"));
      worker.onerror=()=>reject(new Error("fileFormat"));
      worker.postMessage(file);
    }),22000);
    const tmp=document.createElement("canvas");
    tmp.width=data.width;tmp.height=data.height;
    try {
      tmp.getContext("2d").putImageData(data,0,0);
      render(tmp,canvas);
    } finally {tmp.width=tmp.height=1;}
  } finally {
    worker?.terminate();
    if(src)URL.revokeObjectURL(src);
  }
}
