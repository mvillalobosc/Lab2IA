/* NEXUS de Mesquite, subconjunto morfológico. Un bloque DATA o CHARACTERS
   STANDARD, filas con etiquetas, un símbolo por estado y sin intercalado.
   Se conservan las marcas de polimorfismo en paralelo a los estados.
   No ejecuta comandos PAUP, Mesquite ni scripts incrustados. */
(function(root) {
  'use strict';
  function read(raw, lang='es') {
    const t = (es,en,pt) => lang==='en' ? en : lang==='pt' ? pt : es;
    const error = text => { throw new Error('NEXUS · ' + text); };
    const unsupported = feature => error(t('No se admite','Unsupported','Não há suporte para')+' · '+feature);
    const invalid = x => error(t('Revise','Check','Confira')+' '+x);
    const warnings = [];
    const s = raw.trim().replace(/\r\n?/g,'\n');
    const prefix = /^#NEXUS\b/i.exec(s);
    if (!prefix) invalid('#NEXUS');
    // Separar comandos respetando comentarios anidados y etiquetas con
    // comillas escapadas. Conservar los espacios significativos de las filas.
    const blocks = [];
    let block, depth = 0, quote = '', buf = '';
    for (let i = prefix[0].length; i < s.length; i++) {
      const c = s[i];
      if (depth) { if (c==='[') depth++; if (c===']') depth--; continue; }
      if (quote) {
        buf += c;
        if (c===quote) {
          if (s[i+1]===quote) buf += s[++i];
          else quote = '';
        }
      } else if (c==='[') { depth++; buf += ' '; }
      else if (c==="'" || c==='"') { buf += c; quote = c; }
      else if (c===';') {
        const cmd=buf.trim(); buf='';
        if (!cmd) continue;
        const m=/^(\w+)\b([\s\S]*)$/i.exec(cmd);
        if (!m) invalid(cmd.slice(0,35));
        const name=m[1].toUpperCase(), arg=m[2].trim();
        if (name==='BEGIN') {
          if (block) invalid('END;');
          block={type:arg.toUpperCase(),commands:[]}; blocks.push(block);
        } else if (/^END(BLOCK)?$/.test(name)) block=null;
        else if (block) block.commands.push({name,arg});
        else invalid(name);
      } else buf += c;
    }
    if (depth || quote || buf.trim() || block) invalid(t('comillas, corchetes y cierre END;','quotes, brackets and END;','aspas, colchetes e END;'));
    const byType = (...types) => blocks.filter(b=>types.includes(b.type));
    const data=byType('DATA','CHARACTERS'), tax=byType('TAXA');
    if (data.length!==1 || tax.length>1) error(t('Se requiere una sola matriz DATA o CHARACTERS.','A single DATA or CHARACTERS matrix is required.','É necessária uma única matriz DATA ou CHARACTERS.'));
    const commands = [...tax,...data].flatMap(b=>b.commands);
    const args = (name,list=commands) => list.filter(c=>c.name===name).map(c=>c.arg);
    const one = name => {
      const list=args(name);
      if (list.length>1) unsupported(name+' × '+list.length);
      return list[0] || '';
    };
    const dimensions=args('DIMENSIONS').join(' ');
    const nchar=Number(/\bNCHAR\s*=\s*(\d+)\b/i.exec(dimensions)?.[1]);
    const ntaxList=[...dimensions.matchAll(/\bNTAX\s*=\s*(\d+)\b/ig)].map(m=>Number(m[1]));
    if (new Set(ntaxList).size>1) invalid('NTAX');
    const ntax=ntaxList[0] ?? NaN;
    const words = str => str.match(/'(?:[^']|'')*'|"(?:[^"]|"")*"|\S+/g) || [];
    const unquote = word => /^'.*'$/s.test(word) ? word.slice(1,-1).replace(/''/g,"'") :
      /^".*"$/s.test(word) ? word.slice(1,-1).replace(/""/g,'"') : word;
    const labels=words(one('TAXLABELS')).map(unquote);
    const n=Number.isNaN(ntax) ? labels.length : ntax;
    if (!Number.isSafeInteger(n) || n<1 || !Number.isSafeInteger(nchar) || nchar<1) invalid('DIMENSIONS · NTAX / NCHAR');
    if (labels.length && (labels.length!==n || new Set(labels).size!==n)) invalid('TAXLABELS');
    if (one('ELIMINATE')) unsupported('ELIMINATE');
    const fmt={};
    for (const m of one('FORMAT').matchAll(/(\w+)\b(?:\s*=\s*("(?:[^"]|"")*"|'(?:[^']|'')*'|[^\s]+))?/g)) {
      fmt[m[1].toUpperCase()]=m[2]===undefined ? 'YES' : unquote(m[2]);
    }
    if (fmt.DATATYPE && !/^STANDARD$/i.test(fmt.DATATYPE)) unsupported('DATATYPE='+fmt.DATATYPE);
    for (const opt of ['INTERLEAVE','TRANSPOSE','EQUATE','TOKENS','NOLABELS','ITEMS','STATESFORMAT']) {
      if (fmt[opt] && !/^(?:NO|FALSE)$/i.test(fmt[opt])) unsupported(opt);
    }
    if (/^NO$/i.test(fmt.LABELS || '')) unsupported('LABELS=NO');
    const missing=fmt.MISSING || '?',gap=fmt.GAP || '-', match=fmt.MATCHCHAR;
    const marks=[missing,gap,...(match?[match]:[])];
    if (new Set(marks).size!==marks.length || marks.some(m=>m.length!==1||/[(){}\s]/.test(m))) invalid('GAP / MISSING / MATCHCHAR');
    const alphabet=fmt.SYMBOLS?.replace(/\s/g,'');
    if (alphabet && (!/^[0-9a-v]+$/i.test(alphabet) || new Set(alphabet.toUpperCase()).size!==alphabet.length || marks.some(x=>alphabet.includes(x)))) unsupported('SYMBOLS · 0–9, A–V');
    const respect = /^YES$/i.test(fmt.RESPECTCASE || '');
    const allowed = ch => /^[0-9a-v]$/i.test(ch) && (!alphabet || (respect?alphabet.includes(ch):alphabet.toUpperCase().includes(ch.toUpperCase())));
    const rawMatrix = one('MATRIX');
    if (!rawMatrix) invalid('MATRIX');
    const matrix = new Map(), polymorphs = Object.create(null);
    let pos=0, first;
    const labelPattern=/'(?:[^']|'')*'|"(?:[^"]|"")*"|\S+/y;
    const skip=()=>{ while(pos<rawMatrix.length && /\s/.test(rawMatrix[pos])) pos++; };
    for (;;) {
      skip();
      if (pos>=rawMatrix.length) break;
      labelPattern.lastIndex=pos;
      const m=labelPattern.exec(rawMatrix);
      if (!m) invalid('MATRIX');
      const tx=unquote(m[0]);
      pos=labelPattern.lastIndex;
      if (matrix.has(tx) || (labels.length && !labels.includes(tx))) invalid('TAXLABELS · '+tx);
      const row=[];
      const badCell = () => invalid(tx+' · '+t('carácter','character','caráter')+' '+(row.length+1));
      while(row.length<nchar) {
        skip();
        if (pos>=rawMatrix.length) badCell();
        const c=rawMatrix[pos++];
        if (c==='(' || c==='{') {
          const end=rawMatrix.indexOf(c==='('?')':'}',pos);
          if (end<0) badCell();
          const token=rawMatrix.slice(pos,end).replace(/[\s,]/g,'');
          if (!token.length || ![...token].every(allowed)) badCell();
          if (c==='(') (polymorphs[tx] ||= {})[row.length]=token;
          row.push(token); pos=end+1;
        } else if (c===missing) row.push('?');
        else if (c===gap) row.push('-');
        else if (c===match && first!==undefined) {
          if (polymorphs[first]?.[row.length]) (polymorphs[tx] ||= {})[row.length]=polymorphs[first][row.length];
          row.push(matrix.get(first)[row.length]);
        } else if (allowed(c)) row.push(c);
        else badCell();
      }
      if (pos<rawMatrix.length && !/\s/.test(rawMatrix[pos])) badCell();
      matrix.set(tx,row); if (first===undefined) first=tx;
    }
    if (matrix.size!==n) invalid('NTAX · '+matrix.size+'/'+n);

    // Las posiciones en NEXUS parten de 1. Solo los conjuntos con * están activos.
    const configs=byType('ASSUMPTIONS','SETS').flatMap(b=>b.commands);
    const named=new Map(), active=new Map();
    let defaultOrdered=false;
    function indices(spec) {
      const ids=new Set();
      const parts=words(spec.trim().replace(/(\d)\s*-\s*(\d|\.)/g,'$1-$2').replace(/\s*\\\s*/g,'\\'));
      if (!parts.length) invalid(spec);
      for(const part of parts) {
        const key=unquote(part).toUpperCase();
        if (named.has(key)) { named.get(key).forEach(i=>ids.add(i)); continue; }
        const range=/^(\d+|\.)(?:-(\d+|\.)(?:\\(\d+))?)?$/.exec(key==='ALL'?'1-.':key);
        if (!range) unsupported(part);
        const val=s=>s==='.'?nchar:Number(s);
        const lo=val(range[1]), hi=val(range[2]||range[1]), step=Number(range[3]||1);
        if (lo<1||hi>nchar||hi<lo||step<1||!Number.isSafeInteger(step)) invalid(part);
        for (let i=lo;i<=hi;i+=step) ids.add(i-1);
      }
      return ids;
    }
    function orderOf(type) {
      if (/^(ord|ordered|wagner|additive)$/i.test(type)) return true;
      if (/^(unord|unordered|fitch|nonadditive)$/i.test(type)) return false;
      unsupported('TYPESET · '+type);
    }
    for(const {name,arg} of configs) {
      if (name==='OPTIONS') {
        const def=/\bDEFTYPE\s*=\s*(\S+)/i.exec(arg);
        if (def) defaultOrdered=orderOf(def[1]);
        if (/\bGAPMODE\s*=\s*NEWSTATE/i.test(arg)) unsupported('GAPMODE=NEWSTATE');
        continue;
      }
      if (name==='CHARSET') {
        const i=arg.lastIndexOf('=');
        if (i<1) invalid(name);
        named.set(unquote(arg.slice(0,i).trim()).toUpperCase(),indices(arg.slice(i+1)));
        continue;
      }
      if (!['TYPESET','WTSET','EXSET'].includes(name)) {
        if (/^(?:USERTYPE|TYPEDEF|CTYPE|WEIGHTS|EXCLUDE|INCLUDE|ANCSTATES)$/.test(name)) unsupported(name);
        continue;
      }
      if (!arg.startsWith('*')) {
        warnings.push(t('Se omitió un conjunto inactivo','Skipped an inactive set','Conjunto inativo ignorado')+' · '+name);
        continue;
      }
      // Mesquite puede incluir (CHARACTERS = título) antes de la asignación.
      const i=arg.lastIndexOf('=');
      if (i<1 || active.has(name)) invalid(name+' *');
      if (/\(\s*VECTOR\s*\)/i.test(arg.slice(0,i))) unsupported(name+' VECTOR');
      active.set(name,arg.slice(i+1).trim());
    }
    const ordered = defaultOrdered ? indices('ALL') : new Set(), weights={}, inactive=new Set();
    for (const [name,body] of active) {
      if (name==='EXSET') { indices(body).forEach(i=>inactive.add(i)); continue; }
      const assigned=new Set();
      for (const field of body.split(',')) {
        const i=field.indexOf(':');
        if (i<1) invalid(name);
        const value=unquote(field.slice(0,i).trim()), spec=field.slice(i+1).trim();
        const ids=/^REMAINDER$/i.test(spec) ? [...indices('ALL')].filter(c=>!assigned.has(c)) : indices(spec);
        ids.forEach(c=>assigned.add(c));
        if (name==='TYPESET') {
          const add=orderOf(value);
          ids.forEach(c=>add?ordered.add(c):ordered.delete(c));
        } else {
          if (!/^(?:\d+\.?\d*|\.\d+)$/.test(value) || !Number.isFinite(+value)) invalid(name);
          ids.forEach(c=>{if (+value===1) delete weights[c]; else weights[c]=+value;});
        }
      }
    }
    // Los delimitadores de CHARSTATELABELS solo separan palabras fuera de
    // comillas. Un guion bajo sin comillas reserva una posición sin etiqueta.
    const names=[], states=[];
    const labelWord=w=>/^['"]/.test(w)?unquote(w):w==='_'?'':w.replace(/_/g,' ');
    const tokenize=arg=>arg.match(/'(?:[^']|'')*'|"(?:[^"]|"")*"|[,/]|[^\s,/]+/g)||[];
    const simple=tokenize(one('CHARLABELS'));
    if(simple.length>nchar || simple.some(w=>w===','||w==='/')) invalid('CHARLABELS');
    simple.forEach((word,i)=>names[i]=labelWord(word));
    for(const command of ['STATELABELS','CHARSTATELABELS']){
      const tokens=tokenize(one(command)), seen=new Set();
      let i=0;
      while(i<tokens.length){
        const num=tokens[i++], c=Number(num)-1;
        if(!/^\d+$/.test(num)||c<0||c>=nchar||seen.has(c))invalid(command+' · '+num);
        seen.add(c);
        if(command==='CHARSTATELABELS'){
          if(i>=tokens.length||tokens[i]===',')invalid(command);
          if(tokens[i]!=='/')names[c]=labelWord(tokens[i++]);
          if(i===tokens.length || tokens[i]===','){i++;continue;}
          if(tokens[i++]!=='/')invalid(command);
        }
        const values=[];
        let k=0;
        while(i<tokens.length && tokens[i]!==','){
          if(tokens[i]==='/' || k>=32 || (alphabet && k>=alphabet.length))invalid(command+' · '+num);
          const index=alphabet?parseInt(alphabet[k],36):k;
          values[index]=labelWord(tokens[i++]);
          k++;
        }
        states[c]=values;
        i++;
      }
    }
    const cnames=names.length||states.length?Array.from({length:nchar},(_,i)=>{
      const name=names[i]||'';
      const labels=(states[i]||[]).map((v,j)=>v?'('+j+') '+v:'').filter(Boolean).join('; ');
      if(!name)return labels;
      if(!labels||name.endsWith(': '+labels))return name;
      return name+': '+labels;
    }):null;
    if (byType('MESQUITECHARMODELS').length) warnings.push(t('Los modelos probabilísticos de Mesquite no se importan.','Mesquite probability models are not imported.','Os modelos probabilísticos do Mesquite não são importados.'));
    if (byType('PAUP','MRBAYES').length) warnings.push(t('Se omitieron las instrucciones de análisis externas.','External analysis commands were skipped.','Os comandos externos de análise foram ignorados.'));
    if (byType('TREES').length) warnings.push(t('Solo se importa la matriz. Los árboles quedan fuera.','Only the matrix is imported. Trees are skipped.','Apenas a matriz é importada. As árvores são ignoradas.'));
    const rows=(labels.length?labels:[...matrix.keys()]).map(tx=>"'"+tx.replace(/'/g,"''")+"' "+matrix.get(tx).map(x=>x.length>1?'['+x+']':x).join(''));
    const code=['- 0.'+(nchar-1)];
    if (ordered.size) code.push('+ '+[...ordered].join(' '));
    if (inactive.size) code.push('] '+[...inactive].join(' '));
    Object.entries(weights).forEach(([i,w])=>code.push('/'+w+' '+i));
    const result=PFImport.matrix('xread\n'+nchar+' '+n+'\n'+rows.join('\n')+'\n;\nccode '+code.join(' ')+' ;\n',lang);
    return {...result,polymorphs,warnings,...(cnames?{cnames}:{})};
  }
  root.PFNexus={read};
})(typeof window !== 'undefined'?window:globalThis);
