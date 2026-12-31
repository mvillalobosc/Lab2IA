'use strict';
/* Scores the 696-step trees of deep/ under the recoding of character 190 of SAMA P40536 described in the text of Frauenfelder et al. (2022). Run: node recode_F.cjs */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.window=global;
vm.runInThisContext(fs.readFileSync('/home/claude/lab2ia/PaleoForest/js/pipeline.js','utf8'),{filename:'pipeline.js'});
const txt=fs.readFileSync('/home/claude/lab2ia/PaleoForest/examples/Stegouros_Frauenfelder/matrix.tnt','latin1');
const {matrix,ordered,inactive,weights}=PFImport.matrix(txt,'en');
const trees=[...fs.readFileSync('deep/F17_deep.nwk','utf8').split('\n'),...fs.readFileSync('deep/F18_deep.nwk','utf8').split('\n')].filter(l=>l.trim()).map(parseNewick);
function minLen(m){const sc=PFMakeTreeScorer(m,{ordered,inactive,weights});const L=trees.map(sc);const mn=Math.min(...L);return [mn,L.filter(x=>x===mn).length];}
console.log('original',minLen(matrix));
const m2=JSON.parse(JSON.stringify(matrix)); m2['SAMA_P40536'][189]='?'; console.log('SAMA c190=?',minLen(m2));
// which characters are polymorphic and where
for(const t in matrix) matrix[t].forEach((c,i)=>{if(c.length>1)console.log('poly',t,i+1,c);});
