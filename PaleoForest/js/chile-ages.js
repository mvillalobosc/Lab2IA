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
  add(83.3,66,'Hornitos','10.1016/j.cretres.2021.104802','Arackar','Arackar licanantay','SNGM1');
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
  add(170.9,168.2,'Ojo Parche · Bajocian','10.1002/spp2.70068','MUHNCAL 20173','Gondwananectes','Gondwananectes osvaldoi');
  add(137.05,125.77,'Tyndall · Valanginian–Hauterivian','10.1093/zoolinnean/zlae106','Myobradypterygius CPAP 2011 0019','CPAP 2011 0019');
  // Villavicencio et al., table 2. Local sample ages, not species lifetimes.
  add(0.014647,0.010717,'Cueva Lago Sofía 1 · Última Esperanza','10.1111/ecog.01606 · table 2','Mylodon darwinii');
  add(0.013072,0.012745,'Cueva del Medio · Smilodon cf. S. populator','10.1111/ecog.01606 · table 2','Smilodon populator');
  add(0.129,0.0117,'Chile · Late Pleistocene','10.1007/s10113-026-02532-y','Notiomastodon platensis','Notiomastodon');
  add(2.58,0.0117,'Lonquimay · SGO.PV.2 · Pleistocene','10.54830/bmnhn.v66.n2.2017.60','Glossotherium robustum','SGO.PV.2');
  add(33.9,27.82,'Tinguiririca · Rupelian','10.1206/3841.1','Chilestylops davidsoni','Chilestylops');
  add(33.9,27.82,'Tinguiririca · Rupelian','10.5962/bhl.title.5264','Archaeotypotherium tinguiriricaense');
  add(33.9,27.82,'Tinguiririca · Rupelian','Hitz et al. 2006, AMNH 3520','Johnbell hatcheri','Johnbell','Santiagorothia chiliensis');
  add(56,38,'Tapado · Eocene','Hitz et al. 2006, AMNH 3520','Ignigena minisculus','Ignigena');
  add(47.8,37.71,'Río Azufre · Middle Eocene','Hitz et al. 2006, AMNH 3520','SGOPV 3604');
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

  function lookup(tx,taxa=[]){
    const k=norm(tx);
    if(k==='myobradypterygiushauthali'&&!taxa.some(t=>norm(t).endsWith('cpap20110019')))
      return ranges.get('cpap20110019');
    return ranges.get(k);
  }
  // Non-Chilean reference intervals from the supplied examples only.
  // These are separate from the local Chilean references and never apply by genus.
  const general = {
    kaikaifilu:['Kaikaifilu_hervei',72.1,66,'Maastrichtian','Kaikaifilu'],
    smilodon:['Smilodon_fatalis',2.5,0.0082,'Smilodon · genus','Smilodon'],
    myobradypterygius:['Myobradypterygius_hauthali',145,125,'Myobradypterygius · genus','Myobradypterygius']
  };
  function estimate(tx,taxa,key){
    const local=lookup(tx,taxa);
    if(local)return local;
    const row=general[key];
    if(!row||row[0]!==tx)return;
    const [,fad,lad,context,page]=row;
    const reference='https://en.wikipedia.org/wiki/'+page;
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
