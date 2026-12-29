/* Reference intervals for the Chilean records in the catalogue, in Ma.
   The bounds describe stratigraphic context, not observed first and last occurrences.
   Keep exact specimen labels. In particular, the Argentine and Chilean terminals of
   Myobradypterygius are separate. See EDADES_CHILE.md for the sources. */
(function(root){
  'use strict';
  const norm = s => String(s).toLowerCase().trim().replace(/[ _.-]+/g,'');
  const ranges = new Map();
  function add(first,last,context,reference,...names){
    const record = Object.freeze({fad:first,lad:last,context,reference,
      source:'PF-CL estimate | '+context+' | '+reference});
    for(const name of names)ranges.set(norm(name),record);
  }
  add(83.6,66,'Hornitos · intervalo de ocurrencias PBDB','https://paleobiodb.org/classic/checkTaxonInfo?taxon_no=433885','Arackar','Arackar licanantay','SNGM1');
  add(83.6,66,'Dorotea','10.1038/s41586-021-04147-1','Stegouros','Stegouros elengassen');
  add(72.9,66,'Dorotea','10.1126/sciadv.adg2456','Gonkoken','Gonkoken nanoi');
  add(149.2,143.1,'Toqui · Tithonian','10.1038/nature14307','Chilesaurus','Chilesaurus diegosuarezi');
  add(149.2,143.1,'Toqui · Tithonian','10.1038/s41598-021-93994-z','Burkesuchus','Burkesuchus mallingrandensis');
  add(165.3,161.5,'Quebrada Sajasa · Callovian','Gasparini et al. 2008, Rev. Geol. Chile 35, p. 336','Metriorhynchus casamiquelai','M._casamequelai');
  add(100.5,66,'Tolar · Late Cretaceous','10.54830/bmnhn.v61.2012.162','Atacamatitan','Atacamatitan chilensis');
  add(74,72,'Dorotea','10.1038/s41598-021-87245-4','Orretherium','Orretherium tzen');
  add(72.1,66,'Quiriquina · Maastrichtian','10.1080/02724634.2013.780953','Aristonectes quiriquinensis');
  add(72.1,66,'Quiriquina · Maastrichtian','10.1080/00288306.2015.1037775','SGO PV 260');
  add(72.1,66,'Maule · Maastrichtian','10.1016/j.cretres.2020.104651','Wunyelfia','Wunyelfia maulensis','SGO PV 6507');
  add(170.9,168.2,'Ojo de Opache · Bajocian','10.1002/spp2.70068','MUHNCAL 20173','Gondwananectes','Gondwananectes osvaldoi');
  add(137.05,125.77,'Tyndall · Valanginian–Hauterivian','10.1093/zoolinnean/zlae106','Myobradypterygius CPAP 2011 0019','CPAP 2011 0019');
  // Villavicencio et al., table 2. Local sample ages, not species lifetimes.
  add(0.014647,0.010717,'Cueva Lago Sofía 1 · Última Esperanza','10.1111/ecog.01606 · table 2','Mylodon darwinii');
  add(0.013072,0.012745,'Cueva del Medio · Smilodon cf. S. populator','10.1111/ecog.01606 · table 2','Smilodon populator');
  add(0.129,0.0117,'Chile · Late Pleistocene','10.1007/s10113-026-02532-y','Notiomastodon platensis','Notiomastodon');
  add(0.012975,0.012700,'Lonquimay · SGO.PV.2 · CAMS 175740 · 2σ cal AP','10.54830/bmnhn.v66.n2.2017.60','Glossotherium robustum','SGO.PV.2');
  add(33.9,27.82,'Tinguiririca · Rupelian','10.1206/3841.1','Chilestylops davidsoni','Chilestylops');
  add(33.9,27.82,'Tinguiririca · Rupelian','10.5962/bhl.title.5264','Archaeotypotherium tinguiriricaense');
  add(33.9,27.82,'Tinguiririca · Rupelian','Hitz et al. 2006, AMNH 3520','Johnbell hatcheri','Johnbell','Santiagorothia chiliensis');
  add(45,38,'Tapado · intervalo de la fauna · Eoceno','Croft et al. (2008), fig. 1 · https://dcpaleo.org/wp-content/uploads/2015/04/CroftetalChile2008.pdf','Ignigena minisculus','Ignigena');

  add(19,17.5,'Chucal','10.3158/0096-2651(2004)50[1:NALOTE]2.0.CO;2','Altitypotherium chucalensis','Altitypotherium paucidens','Eotypotherium chico');
  add(15,9,'Caragua · Huaylas','10.1016/j.jsames.2004.06.007','Caraguatypotherium munozi','Caragua New Taxon','Caraguatypotherium');
  add(11.63,5.333,'Bahía Inglesa · Late Miocene','10.7717/peerj.19897','Thalassocnus natans');
  add(5.333,2.58,'Lomas del Sauce · Coquimbo · ?T. carolomartini · Pliocene','10.7717/peerj.19897','Thalassocnus carolomartini');
  add(8,5,'Bahía Inglesa · Phocidae','CIAHN Atacama, Los pinnípedos · 10.1080/08912963.2023.2301671','Hadrokirus martini');
  add(3.6,2.58,'Horcón · Late Pliocene','10.1371/journal.pone.0090043','Eudyptes calauina','Eudyptes kalaoina');
  add(5.333,3.6,'Bahía Inglesa · Lechero · ?Early Pliocene','10.1080/08912960600640796','Pygoscelis grandis');
  add(15.98,5.333,'Bahía Inglesa · Middle–Late Miocene','Chávez 2008, Los pingüinos fósiles de Sudamérica, p. 117','Spheniscus urbinai');
  add(11.63,5.333,'Bahía Inglesa · Late Miocene','Chávez 2008, Los pingüinos fósiles de Sudamérica, p. 117','Spheniscus megaramphus','Pygoscelis calderensis');
  add(3.6,2.58,'Mejillones · Late Pliocene','Acosta Hospitaleche et al. 2006, Rev. Geol. Chile 33, pp. 327–338','Spheniscus chilensis');
  add(161.5,154.8,'Quebrada del Profeta · Oxfordian','Arratia 2015, MNHN 63, pp. 81–82','Atacamichthys','Atacamichthys greeni','Domeykos','Domeykos profetaensis','Protoclupea','Varasichthys','Varasichthys ariasi');

  add(237,201.4,'Punta del Viento · Las Breas · Upper Triassic','10.4067/S0716-02082000000100005','Goeppertella taverai');
  add(237,201.4,'Quebrada El Carbón · La Ternera · Upper Triassic','10.4067/S0716-02082000000100005','Dictyophyllum fuensalidai','Dictyophyllum fuenzalidai');
  // Exact genus labels are linked to the local finds only. Never extend these to other species.
  add(56,33.9,'Lebu · L. lebuensis · registro local del Eoceno','10.1590/2358-2936e2017025','Lyreidus');
  add(56,33.9,'Lebu · R. araucana · registro local del Eoceno','10.1590/2358-2936e2017025','Raninoides');
  add(0.015754,0.014697,'Pilauco · PB-7 · Osorno · registro fósil local','10.1016/j.quaint.2017.05.046','Homocopris torulosus');
  add(72.1,66,'Algarrobo · Quiriquina · registro local del Maastrichtiano','https://www.andeangeology.cl/index.php/revista1/article/view/424/html','Belonostomus');

  // Estimates refer to a local find or a site, not a taxon’s complete lifespan.
  add(33.6, 31.3, "Termas del Flaco, valle del Tinguiririca · Tinguiririquense · correlación bioestratigráfica", "Dunn et al. (2013) · 10.1130/B30660.1", "Pseudoglyptodon_sp.", "Pseudoglyptodon");
  add(41.7, 39, "Río Azufre, formación Abanico · Probable Barranquense · bloque suelto de procedencia estratigráfica incierta", "Dunn et al. (2013) · 10.1130/B30660.1", "SGOPV_3604", "Antepithecus cf. brachystephanus");
  add(33.6, 31.3, "Valle del Tinguiririca · Tinguiririquense · correlación bioestratigráfica", "Dunn et al. (2013) · 10.1130/B30660.1", "Pseudhyrax");
  add(33.6, 31.3, "Valle del Tinguiririca · Tinguiririquense · correlación bioestratigráfica", "Dunn et al. (2013) · 10.1130/B30660.1", "Protarchaeohyrax");
  add(17.7, 16.4, "Laguna del Laja, formación Cura-Mallín · Niveles fosilíferos del Mioceno temprano", "https://doi.org/10.1016/j.jsames.2021.103544", "Protypotherium");
  add(19, 15.97, "Pampa Castillo, Aysén · Mioceno temprano · edad máxima basal de 18,7 ± 0,3 Ma y fin del Mioceno temprano como límites orientativos", "Matamala et al. (2022), p. 11 · https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11", "Interatherium");
  add(19, 15.97, "Pampa Castillo, Aysén · Mioceno temprano · edad máxima basal de 18,7 ± 0,3 Ma y fin del Mioceno temprano como límites orientativos", "Matamala et al. (2022), p. 11 · https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11", "Hapalops_sp.", "Hapalops");
  add(19, 15.97, "Pampa Castillo, Aysén · Mioceno temprano · edad máxima basal de 18,7 ± 0,3 Ma y fin del Mioceno temprano como límites orientativos", "Matamala et al. (2022), p. 11 · https://www.achp.cl/manejador/resources/admin/actaslibroresumenestaguatagua2022.pdf#page=11", "Hegetotherium");

  add(11.63, 5.333, "Mioceno tardío, edad del registro preliminar de bahía Salado según Acosta Hospitaleche y Soto-Acuña (2023), figura 1.", "https://doi.org/10.5852/cr-palevol2023v22a13", "Spheniscus_muizoni", "Spheniscus muizoni");
  add(0.00654, 0.00562, "Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.", "https://doi.org/10.4067/S0718-22442010000100011", "Spheniscus_magellanicus", "Spheniscus magellanicus");
  add(0.005895, 0.00521, "Holoceno · Bahía Buena. Extremos de los fechados centrales de carbón de los primeros niveles, 5895 a 5210 años AP sin calibrar. La tabla usa la variante Aptenodytes patagonica.", "https://doi.org/10.4067/S0718-22442010000100011", "Aptenodytes_patagonicus", "Aptenodytes patagonicus");
  add(0.00422, 0.00414, "Holoceno · Playa Negra 9, capa III. Intervalo 4180 ± 40 años AP sin calibrar, a partir de carbón de la capa, muestra Beta-193345.", "https://doi.org/10.4067/S0718-22442007000100005", "Spheniscus_humboldti", "Spheniscus humboldti");
  add(0.00654, 0.00562, "Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.", "https://doi.org/10.4067/S0718-22442010000100011", "Procellaria_cinerea", "Procellaria cinerea");
  add(0.00654, 0.00562, "Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.", "https://doi.org/10.4067/S0718-22442010000100011", "Diomedea_exulans", "Diomedea exulans");
  add(0.00654, 0.00562, "Holoceno · Sitio PSA-1. Extremos de las edades radiocarbónicas centrales informadas para los niveles del sitio, 6540 a 5620 años AP sin calibrar. No se dataron directamente los huesos de ave.", "https://doi.org/10.4067/S0718-22442010000100011", "Pygoscelis_papua", "Pygoscelis papua");
  add(161.5, 154.8, "Biese 3, Cerritos Bayos · Formación Cerro Campamento · MUHNCAL.20176, Oxfordiano temprano", "https://doi.org/10.1080/02724634.2020.1764573", "Muraenosaurus");
  add(201.4, 192.9, "Mantos Blancos · Estratos de Rencoret · Hettangiano–Sinemuriano · SGO.PV.324", "https://doi.org/10.1016/j.jsames.2019.102459", "Temnodontosaurus_spp", "Temnodontosaurus");

  add(11.63,5.333,'El Morro · Bahía Inglesa · Mioceno tardío · SGO.PV.1061','10.1080/02724634.2010.501465','Pelagornis chilensis','SGO PV 1061');
  add(19.8, 18, "Laguna del Laja · Formación Cura-Mallín · SGO PV 5560 · Intervalo estimado para los niveles basales del sector de Estero Correntoso", "https://andeangeology.cl/index.php/revista1/article/view/V50n3-3656/html", "Nematherium", "Nematherium_sp.");
  add(0.129, 0.0117, "Pampa del Tamarugal · Pleistoceno tardío · intervalo geológico orientativo del registro chileno, según la clasificación de McDonald (2023)", "https://doi.org/10.3390/land12061192", "Catonyx", "Catonyx_sp.");
  add(0.00654, 0.00562, "Punta Santa Ana 1 · Holoceno · Fechados radiocarbónicos centrales de los niveles del sitio, 6540–5620 años AP sin calibrar. El fémur no se fechó directamente.", "https://doi.org/10.4067/S0718-22442010000100011", "Otaria flavescens", "Otaria_flavescens");
  add(45, 38, "Tapado · Formación Abanico · intervalo aproximado de la figura de correlación de Croft et al. (2008), sin datación directa del ejemplar", "https://dcpaleo.org/wp-content/uploads/2015/04/CroftetalChile2008.pdf#page=1", "Eohyrax", "Eohyrax");
  add(45, 38, "Tapado · Formación Abanico · intervalo aproximado de la figura de correlación de Croft et al. (2008), sin datación directa del ejemplar", "https://dcpaleo.org/wp-content/uploads/2015/04/CroftetalChile2008.pdf#page=1", "Notostylops", "Notostylops");
  add(0.129, 0.0117, "Pampa del Tamarugal · Pleistoceno tardío · intervalo de referencia para el registro chileno, sin datación directa de la mandíbula", "https://doi.org/10.3390/land12061192", "Megatherium medinae", "Megatherium_medinae");
  add(143.1, 100.5, "Quebrada La Carreta · Cretácico temprano · intervalo amplio de referencia", "https://doi.org/10.1017/S0016756800003502", "Domeykodactylus ceciliae", "Domeykodactylus_ceciliae");
  function lookup(tx,taxa=[]){
    const k=norm(tx);
    return ranges.get(k);
  }
  // Never expand a genus age to an unverified species. The Argentine and
  // Antarctic intervals describe the documented formations, not lifespans.
  const general = {
    kaikaifilu:['Kaikaifilu_hervei',72.1,66,'Isla Seymour · Antártica · Formación López de Bertodano · Maastrichtiano','10.1016/j.cretres.2016.11.002'],
    myobradypterygius:['Myobradypterygius_hauthali',125.77,121.4,'Cerro Belgrano · Argentina · Barremiano','10.1093/zoolinnean/zlae106'],
    hadrokirus:['Piscophoca_pacifica',11.63,5.333,'Piscophoca pacifica · referencia externa · rango PBDB de la especie · 2026-12-28','https://paleobiodb.org/classic/checkTaxonInfo?taxon_no=72218']
  };
  function estimate(tx,taxa,key){
    const local=lookup(tx,taxa);
    if(local)return local;
    const row=general[key];
    if(!row||row[0]!==tx)return;
    const [,fad,lad,context,reference]=row;
    return {fad,lad,context,reference,source:'PF-REF estimate | '+context+' | '+reference};
  }
  function apply(taxa,ages,key){
    const added=[];
    for(const tx of taxa){
      if(ages[tx])continue;
      const range=estimate(tx,taxa,key);
      if(!range)continue;
      const h=root.GEO?.hierarchyAt((range.fad+range.lad)/2)||{};
      ages[tx]={...range,eon:h.eon,era:h.era,period:h.period,diet:''};
      added.push(tx);
    }
    return added;
  }
  root.PFChile={lookup,estimate,apply,norm};
})(globalThis);
