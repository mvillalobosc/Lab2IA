/* A release is listed once, from newest to oldest. Dates refer to packaged versions. */
(() => {
  'use strict';
  const releases = [
    ['2.6.1','2027-01-01',
      ['Edades de géneros desde PaleoDB','Genus ages from PaleoDB','Idades de gêneros do PaleoDB'],
      ['La consulta a PaleoDB daba por ambiguos casi todos los géneros (Camarasaurus, Saltasaurus, Alamosaurus) porque nombres a pocas letras de distancia, como Alamosaurus frente a Camarasaurus, contaban como alternativas. Ahora una coincidencia exacta única gana y las parecidas solo se consideran cuando no hay ninguna exacta.',
       'The PaleoDB query marked almost every genus as ambiguous (Camarasaurus, Saltasaurus, Alamosaurus) because names a few letters apart, such as Alamosaurus and Camarasaurus, counted as alternatives. A single exact match now wins, and similar names are considered only when no exact match exists.',
       'A consulta ao PaleoDB marcava quase todos os gêneros como ambíguos (Camarasaurus, Saltasaurus, Alamosaurus) porque nomes a poucas letras de distância, como Alamosaurus e Camarasaurus, contavam como alternativas. Agora uma coincidência exata única vence, e nomes parecidos só contam quando não há nenhuma exata.'],
      ['En Atacamatitan chilensis, 27 de los 34 taxones reciben ahora su rango de PaleoDB con un clic; antes eran 1.',
       'In Atacamatitan chilensis, 27 of the 34 taxa now receive their PaleoDB range with one click; before it was 1.',
       'Em Atacamatitan chilensis, 27 dos 34 táxons recebem agora o seu intervalo do PaleoDB com um clique; antes era 1.'],
      ['Configuración permite elegir distancias RF con 2 decimales (flujo publicado, por defecto) o exactas; la elección se guarda en la exportación.',
       'Configuration lets you choose RF distances with 2 decimals (published workflow, default) or exact values; the choice is saved in the export.',
       'Configuração permite escolher distâncias RF com 2 decimais (fluxo publicado, padrão) ou exatas; a escolha fica na exportação.']
    ],
    ['2.6.0','2026-12-28',
      ['Siete animales y dos matrices nuevas','Seven animals and two new matrices','Sete animais e duas novas matrizes'],
      ['Domeykodactylus y Megatherium medinae tienen matrices propias. En Caraguatypotherium se pueden comparar dos estudios.',
       'Domeykodactylus and Megatherium medinae have their own datasets. Two studies are available for Caraguatypotherium.',
       'Domeykodactylus e Megatherium medinae têm matrizes próprias. Em Caraguatypotherium é possível comparar dois estudos.'],
      ['El catálogo reúne 71 fichas y 2.407 árboles de análisis. En el pterosaurio se usaron solo los caracteres discretos.',
       'The catalogue includes 71 profiles and 2,407 trees for analysis. The pterosaur analysis uses discrete traits only.',
       'O catálogo reúne 71 fichas e 2.407 árvores para análise. O estudo do pterossauro usa apenas caracteres discretos.'],
      ['Se corrigió el cálculo en politomías, el tratamiento de estados ambiguos, los modelos Mk y Mkv y la exportación de longitudes y soportes en NEXUS.',
       'Corrections cover polytomies, ambiguous states, Mk and Mkv models, and branch lengths and support in NEXUS exports.',
       'Correções no cálculo para politomias, estados ambíguos, modelos Mk e Mkv e na exportação de comprimentos e suporte em NEXUS.']
    ],
    ['2.5.0','2026-12-28',
      ['64 fichas con árboles y matriz','64 profiles with trees and matrices','64 fichas com árvores e matriz'],
      ['Cada ficha permite recorrer sus árboles sin ejecutar un análisis. La rama resaltada indica la posición del taxón elegido.',
       'Browse the trees in any profile without running a new analysis. The highlighted branch marks the selected taxon.',
       'Veja as árvores em cada ficha sem executar uma análise. O ramo destacado indica a posição do táxon selecionado.'],
      ['Incorporamos nueve mamíferos, ocho aves y dos reptiles marinos. Pelagornis chilensis tiene dos matrices, cuatro árboles estimados y un árbol de referencia de los autores. El filtro de arqueozoología reúne seis aves actuales con restos en sitios prehistóricos.',
       'We added nine mammals, eight birds and two marine reptiles. Pelagornis chilensis has two matrices, four estimated trees and the authors’ reference tree. The zooarchaeology filter shows six living bird species known from prehistoric sites.',
       'Incluímos nove mamíferos, oito aves e dois répteis marinhos. Pelagornis chilensis tem duas matrizes, quatro árvores estimadas e uma árvore de referência dos autores. O filtro de zooarqueologia reúne seis aves atuais com restos em sítios pré-históricos.'],
      ['Las 32 matrices contienen 2.057 árboles de análisis. La ficha de Aristonectes permite elegir el ejemplar juvenil SGO.PV.260. Retiramos seis registros sin árboles.',
       'The 32 matrices include 2,057 trees for analysis. Select juvenile specimen SGO.PV.260 in the Aristonectes profile. We removed six records without trees.',
       'As 32 matrizes contêm 2.057 árvores para análise. Na ficha de Aristonectes é possível escolher o exemplar juvenil SGO.PV.260. Retiramos seis registros sem árvores.']
    ],
    ['2.4.0', '2026-12-28',
      ['Fichas en la matriz y en los árboles', 'Profiles in matrices and trees', 'Fichas na matriz e nas árvores'],
      ['Pulsa un nombre para ver la reseña del taxón o un resumen de sus datos. El lápiz permite editar la fila. Mejoramos las 39 reseñas anteriores.',
       'Click a name for its profile or row summary. Use the pencil to edit the row. We revised all 39 previous profiles.',
       'Toque em um nome para ver a descrição do táxon ou um resumo dos seus dados. O lápis permite editar a linha. Revisamos as 39 descrições anteriores.'],
      ['Sumamos 12 fichas ilustradas, entre ellas cuatro de Algarrobo. Los filtros incluyen plantas, artrópodos y algas.',
       'We added 12 illustrated profiles, including four from Algarrobo. Filters now include plants, arthropods and algae.',
       'Adicionamos 12 fichas ilustradas, incluindo quatro de Algarrobo. Os filtros incluem plantas, artrópodes e algas.'],
      ['En esa versión, 45 de las 51 fichas tenían matriz. Las 30 matrices reunían 5.773 columnas descritas.',
       'In that release, 45 of 51 profiles had matrix data. The 30 matrices had 5,773 described columns.',
       'Naquela versão, 45 das 51 fichas tinham matriz. As 30 matrizes reuniam 5.773 colunas descritas.']
    ],
    ['2.3.0', '2026-12-28',
      ['13 fichas nuevas y tres matrices', '13 new profiles and three matrices', '13 novas fichas e três matrizes'],
      ['El catálogo reúne 39 fichas ilustradas y 27 matrices con 5.445 columnas descritas. El filtro Aves muestra seis pingüinos fósiles.',
       'The catalogue includes 39 illustrated profiles and 27 matrices with 5,445 described columns. Filter by Birds to see six fossil penguins.',
       'O catálogo reúne 39 fichas ilustradas e 27 matrizes com 5.445 colunas descritas. O filtro Aves mostra seis pinguins fósseis.'],
      ['En las fichas de Pygoscelis grandis, Spheniscus urbinai y S. megaramphus puedes comparar dos estudios desde el selector de matriz.',
       'Use the matrix selector in the profiles of Pygoscelis grandis, Spheniscus urbinai and S. megaramphus to compare two studies.',
       'Use o seletor de matriz nas fichas de Pygoscelis grandis, Spheniscus urbinai e S. megaramphus para comparar dois estudos.'],
      ['El historial está disponible en la portada, Inferencia y Paisajes, incluso sin conexión.',
       'Version history is available offline on the home page and in Inference and Landscapes.',
       'O histórico está disponível mesmo sem conexão na página inicial, em Inferência e em Paisagens.']
    ],
    ['2.2.3', '2026-12-28',
      ['Caracteres por taxón','Characters by taxon','Caracteres por táxon'],
      ['Cada ficha distingue las columnas descritas de los estados observados. El filtro Con dato y la descarga en TXT facilitan revisar cada taxón.',
       'Profiles distinguish described columns from scored states. Filter by scored characters or download the complete list as TXT.',
       'As fichas distinguem as colunas descritas dos estados observados. Filtre os caracteres com dados ou baixe a lista completa em TXT.'],
      ['Al importar una matriz que coincide con un ejemplo se recuperan las descripciones faltantes.',
       'Importing a matrix that matches an example restores missing descriptions.',
       'Ao importar uma matriz que corresponde a um exemplo, as descrições ausentes são recuperadas.']
    ],
    ['2.2.2', '2026-12-28',
      ['Mylodon, Smilodon y descripciones','Mylodon, Smilodon and descriptions','Mylodon, Smilodon e descrições'],
      ['El catálogo llegó a 26 fichas y 24 matrices. Se incorporaron las descripciones de 4.825 columnas y la lectura de nombres de caracteres de TNT.',
       'The catalogue reached 26 profiles and 24 matrices. Descriptions for 4,825 columns and support for TNT character names were added.',
       'O catálogo chegou a 26 fichas e 24 matrizes. Foram incluídas as descrições de 4.825 colunas e a leitura de nomes de caracteres do TNT.']
    ],
    ['2.2.1', '2026-12-28',
      ['Edades estimadas para Chile','Estimated ages for Chile','Idades estimadas para o Chile'],
      ['Los fósiles chilenos sin edad pueden aparecer en el árbol temporal mediante intervalos de referencia identificados como estimados y editables.',
       'Chilean fossils with missing ages can appear in the time tree using editable reference ranges marked as estimates.',
       'Fósseis chilenos sem idade podem aparecer na árvore temporal com intervalos de referência editáveis identificados como estimativas.']
    ],
    ['2.2', '2026-12-28',
      ['Catálogo ilustrado','Illustrated catalogue','Catálogo ilustrado'],
      ['Se incorporaron matrices de Thalassocnus, Atacamichthys y Caraguatypotherium. La portada permite abrir el análisis de árboles desde cada ficha.',
       'Matrices for Thalassocnus, Atacamichthys and Caraguatypotherium were added. Open a tree analysis directly from a profile on the home page.',
       'Foram incluídas matrizes de Thalassocnus, Atacamichthys e Caraguatypotherium. A página inicial permite abrir a análise de árvores a partir de cada ficha.']
    ],
    ['2.1', null,
      ['Intercambio con Mesquite y TNT','Mesquite and TNT interchange','Intercâmbio com Mesquite e TNT'],
      ['Inferencia permite importar y exportar matrices en formatos NEXUS y TNT para trabajar con Mesquite y TNT.',
       'Inference supports importing and exporting NEXUS and TNT matrices for use with Mesquite and TNT.',
       'Inferência permite importar e exportar matrizes NEXUS e TNT para trabalhar com Mesquite e TNT.']
    ],
    ['2.0', null,
      ['Stegouros y Gonkoken','Stegouros and Gonkoken','Stegouros e Gonkoken'],
      ['Se incorporaron ejemplos de Stegouros elengassen y Gonkoken nanoi con matrices y árboles para explorar en ambos módulos.',
       'Examples for Stegouros elengassen and Gonkoken nanoi include matrices and trees to explore in both modules.',
       'Os exemplos de Stegouros elengassen e Gonkoken nanoi incluem matrizes e árvores para explorar nos dois módulos.']
    ]
  ];
  const additions = {
    '2.6.0':["domeykodactylus", "medinae", "nematherium", "catonyx", "otaria", "eohyrax", "notostylops"],
    '2.5.0':['pelagornis',"pseudoglyptodon", "antepithecus", "pseudhyrax", "protarchaeohyrax", "protypotherium", "interatherium", "hapalops", "hegetotherium", "piscophoca", "muizoni", "magellanicus", "patagonicus", "humboldti", "cinerea", "exulans", "papua", "muraenosaurus", "temnodontosaurus"],
    '2.4.0':['goeppertella','dictyophyllum','lyreidus','raninoides','homocopris','belonostomus'],
    '2.3.0':['domeykos','eudyptes','glossotherium','hadrokirus','metriorhynchus','protoclupea','calderensis','grandis','schilensis','megaramphus','urbinai','carolomartini','varasichthys']
  };
  const tab = document.getElementById('release-tab');
  const tr = (...strings) => PFCases.pick(document.documentElement.lang,...strings);
  const title = () => tr('Historial de versiones y cambios','Version history and changes','Histórico de versões e alterações');
  function profiles(version){
    const keys = additions[version];
    if(!keys)return '';
    const id='release-list-'+version.replaceAll('.','-');
    const n=keys.length;
    return `<button type="button" class="release-more" aria-expanded="false" aria-controls="${id}">
       ${tr('Ver las '+n+' fichas nuevas','View all '+n+' new profiles','Ver as '+n+' novas fichas')}
      </button>
      <div class="release-tiles" id="${id}" hidden>
        ${keys.map(k=>`<button type="button" data-profile="${k}" aria-haspopup="dialog">
          ${PFCases.img(k)}<i>${PFCases.title(PFCases.get(k),document.documentElement.lang)}</i>
        </button>`).join('')}
      </div>`;
  }
  function label(){
    tab.querySelector('span').textContent = tr('Historial','History','Histórico');
    tab.querySelector('small').textContent = 'v'+releases[0][0];
    tab.title = title();
    tab.setAttribute('aria-label', title()+' · v'+releases[0][0]);
  }
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  tab.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'pf-dialog releases';
    dialog.setAttribute('aria-labelledby','release-title');
    const date = new Intl.DateTimeFormat(tr('es-CL','en-GB','pt-BR'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
    dialog.innerHTML = `<div class="pf-inner">
      <header><span class="eyebrow">PaleoForest</span><h2 id="release-title">${title()}</h2>
        <button class="close-pf" type="button" aria-label="${tr('Cerrar','Close','Fechar')}" autofocus>×</button>
      </header>
      ${releases.map(([v,day,heading,...lines],i)=>`<details${i?'':' open'}>
        <summary><span class="release-meta"><b>v${v}</b>
          ${i?'':`<em>${tr('Actual','Current','Atual')}</em>`}
          ${day?`<time datetime="${day}">${date.format(new Date(day))}</time>`:''}
        </span><strong>${tr(...heading)}</strong></summary>
        <ul>${lines.map(line=>`<li>${tr(...line)}</li>`).join('')}</ul>
        ${i?'':`<p><a href="Auditoria_PaleoForest_260.html" target="_blank" rel="noopener" style="color:#145749;font-weight:650;text-decoration:underline">${tr('Auditoría por taxón y por matriz','Audit by taxon and matrix (Spanish)','Auditoria por táxon e matriz (espanhol)')} ↗</a></p>`}
        ${profiles(v)}
      </details>`).join('')}
    </div>`;
    document.body.append(dialog);
    dialog.querySelector('.close-pf').onclick = () => dialog.close();
    dialog.querySelectorAll('.release-more').forEach(control=>{
      const list = document.getElementById(control.getAttribute('aria-controls'));
      control.onclick = () => {
        list.hidden = !list.hidden;
        control.setAttribute('aria-expanded', String(!list.hidden));
      };
    });
    dialog.querySelectorAll('[data-profile]').forEach(button=>{
      button.onclick = () => {
        const mode = document.body.classList.contains('pf-index') ? 'home' : 'preview';
        PFCases.show(button.dataset.profile,document.documentElement.lang,mode);
      };
    });
    dialog.onclick = e => { if(e.target === dialog) dialog.close() };
    dialog.onclose = () => { dialog.remove(); tab.focus({preventScroll:true}) };
    dialog.showModal();
  });
})();
