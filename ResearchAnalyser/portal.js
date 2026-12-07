const PORTAL_TEXT={"es": {"brandSub": "Departamento de Ingeniería Informática, USACH", "title": "Investigación y formación del departamento", "lead": "Consulta las publicaciones de los académicos y los trabajos de título del departamento. Cada módulo abre en su resumen y se puede filtrar por unidad, académico y periodo.", "pubTitle": "Publicaciones", "pubCount": "registros de publicaciones asociados a académicos", "pubDesc": "Artículos y actas con sus citas, cuartiles e indexación, los perfiles de cada académico, sus coautorías y las áreas en que publican.", "pubEnter": "Abrir Publicaciones", "theTitle": "Tesis y memorias", "theCount": "trabajos de título en la base", "theDesc": "Trabajos de pregrado y posgrado con su programa, profesor guía y co-guía, áreas y enlace al repositorio.", "theEnter": "Abrir Tesis y memorias", "credits": "Desarrollado por Manuel Villalobos-Cid y Valentina Cares Cárdenas.<br>Departamento de Ingeniería Informática, Universidad de Santiago de Chile.", "langLabel": "Idioma"}, "pt": {"brandSub": "Departamento de Engenharia Informática, USACH", "title": "Pesquisa e formação do departamento", "lead": "Consulte as publicações dos acadêmicos e os trabalhos de conclusão do departamento. Cada módulo abre no seu resumo e pode ser filtrado por unidade, acadêmico e período.", "pubTitle": "Publicações", "pubCount": "registros de publicações associados a acadêmicos", "pubDesc": "Artigos e atas com suas citações, quartis e indexação, os perfis de cada acadêmico, suas coautorias e as áreas em que publicam.", "pubEnter": "Abrir Publicações", "theTitle": "Teses e trabalhos", "theCount": "trabalhos de conclusão na base", "theDesc": "Trabalhos de graduação e pós-graduação com seu programa, orientador e coorientador, áreas e link para o repositório.", "theEnter": "Abrir Teses e trabalhos", "credits": "Desenvolvido por Manuel Villalobos-Cid e Valentina Cares Cárdenas.<br>Departamento de Engenharia Informática, Universidad de Santiago de Chile.", "langLabel": "Idioma"}, "en": {"brandSub": "Department of Computer Engineering, USACH", "title": "Research and education in the department", "lead": "Browse the publications of the department's academics and its degree projects. Each module opens on its overview and can be filtered by unit, academic and period.", "pubTitle": "Publications", "pubCount": "publication records linked to academics", "pubDesc": "Journal articles and proceedings with their citations, quartiles and indexing, each academic's profile, co-authorships and the areas they publish in.", "pubEnter": "Open Publications", "theTitle": "Theses and projects", "theCount": "degree projects in the database", "theDesc": "Undergraduate and graduate projects with their program, supervisor and co-supervisor, areas and repository link.", "theEnter": "Open Theses and projects", "credits": "Developed by Manuel Villalobos-Cid and Valentina Cares Cárdenas.<br>Department of Computer Engineering, Universidad de Santiago de Chile.", "langLabel": "Language"}};

(() => {
 function language(lang){
  if(!PORTAL_TEXT[lang])lang='es';const dictionary=PORTAL_TEXT[lang];document.documentElement.lang=lang;
  document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=dictionary[n.dataset.i18n]);
  document.querySelectorAll('[data-i18n-html]').forEach(n=>n.innerHTML=dictionary[n.dataset.i18nHtml]);
  document.querySelectorAll('[data-count]').forEach(n=>n.textContent=Number(n.dataset.count).toLocaleString({es:'es-CL',en:'en-US',pt:'pt-BR'}[lang]));
  document.querySelectorAll('#lang_switch button').forEach(b=>{b.classList.toggle('on',b.dataset.lang===lang);b.setAttribute('aria-pressed',String(b.dataset.lang===lang));});
  document.getElementById('lang_switch').setAttribute('aria-label',dictionary.langLabel);
  try{localStorage.setItem('memorias_lang',lang);}catch(e){}
 }
 document.querySelectorAll('#lang_switch button').forEach(b=>b.addEventListener('click',()=>language(b.dataset.lang)));
 let lang='es';try{lang=localStorage.getItem('memorias_lang')||'es';}catch(e){}language(lang);

 /* Cifras de la portada leídas de los datos reales (publicaciones/data/data.js y tesis/data/data.js),
    para que no queden desactualizadas al regenerar las bases. Los números escritos en el HTML
    son solo el valor inicial mientras cargan los archivos. */
 function filas(texto,comillas){
  if(!texto)return 0;let n=0,dentro=false,ultimo='\n';
  for(const ch of texto){if(comillas&&ch==='"')dentro=!dentro;else if(ch==='\n'&&!dentro)n++;ultimo=ch;}
  if(ultimo!=='\n')n++;return Math.max(0,n-1);
 }
 function pintar(clave,valor){
  if(!valor)return;document.querySelectorAll('[data-count-of="'+clave+'"]').forEach(n=>{n.dataset.count=valor;});
  let l='es';try{l=localStorage.getItem('memorias_lang')||'es';}catch(e){}language(l);
 }
 function cargar(src,listo){const s=document.createElement('script');s.src=src;s.onload=listo;s.onerror=()=>{};document.head.appendChild(s);}
 cargar('publicaciones/data/data.js',()=>pintar('pub',filas(window.PAPERS_CSV,false)));
 cargar('tesis/data/data.js',()=>pintar('tes',filas(window.MEMORIAS_CSV,true)));
})();
