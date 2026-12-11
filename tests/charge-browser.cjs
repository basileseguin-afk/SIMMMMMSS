/* Banc d'essai, évolution 12 (c) — la vue « Charge » dans la page Planning (v1) ;
 * depuis l'évolution 14 (c), les courbes en tête de chaque groupe du planning ;
 * depuis la correction 18 (b), sur la ligne de chaque service qui a des lots
 * (le planning s'ouvre sur un jour de travail : le test passe à « Toute la
 * chaîne ») ; depuis l'évolution 29 (c), le tableau des équipes s'ouvre à côté
 * du planning, dans le panneau « Tableau des équipes ».
 * Une unité fictive (celle de la référence de non-régression : une cuisine à
 * J−1, un montage, un robot, une plonge, une mise à disposition, une équipe
 * d'appui, un handling) et ses vols fictifs :
 *   1. la courbe de chaque service est en tête de son groupe, dans le planning
 *      des équipes, sur la même échelle que ses barres ; le tableau des
 *      équipes, dans son panneau, qui le dit ;
 *   2. par service, la courbe présents / au travail / en file, et son pic : les
 *      nombres de moteur/indicateurs.js, les mêmes que l'outil d'une journée
 *      pour la même sauvegarde (un seul chemin de calcul) ; la cuisine à J−1
 *      se place la veille ;
 *   3. le tableau des équipes, dans son panneau, rangé par service :
 *      occupation, consommé sur disponible, débit, file la plus longue,
 *      attente ; « sans objet » et sa raison, pas 0 ;
 *   4. la bulle d'un créneau ; les couleurs du design system, en clair et en
 *      sombre ; un nom d'équipe piégé (du HTML) reste du texte ;
 *   5. la page Période : par jour de travail et par service, le pic au travail
 *      et l'occupation (depuis l'évolution 39, dans « Par service » : la bulle
 *      de chaque petite courbe, la moyenne, le total) ; un clic sur un jour de
 *      « Jour par jour » ouvre son détail, de là sa journée dans la page
 *      Planning ; les autres mesures ouvrent toujours Les chiffres ;
 *   6. (évolution 12 d) « Exporter la charge (Excel) » : le classeur de la
 *      journée, le même que l'outil (echanges-charge.js) ; celui de la
 *      période a ses feuilles Charge et Créneaux.
 * Données fictives ; aucune capture d'écran (le plan est confidentiel). */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs');
const J=require('../moteur/journee.js'),PE=require('../moteur/periode.js'),I=require('../moteur/indicateurs.js'),P=require('../moteur/production.js');
const VuePeriode=require('../periode-vue.js');
const ER=require('../echanges-reponses.js'),REP=require('../moteur/reponses.js');
const T=require('../tableur.js'),EC=require('../echanges-charge.js');
const REF=require('./non-regression.attendu.json');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

const S=REF.scenarios.find(s=>s.nom==='unite-vol');
const hh=t=>(t==null?'':String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
const LIGNE=v=>[v.id,v.cie,v.avion,v.sens,v.sens==='DEP'?hh(v.std):'',v.sens==='RET'?hh(v.sta):'',v.bc,v.pc,v.yc,v.crew,v.spml].join(',');
const TETE='vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const SANS_DATE=TETE+'\n'+S.args.vols.map(LIGNE).join('\n')+'\n';
// Quatre jours fictifs : les vols de l'unité fictive, chaque jour.
const JOURS=PE.joursEntre('2026-11-02','2026-11-05');
const CSV='date,'+TETE+'\n'+JOURS.flatMap(d=>S.args.vols.map(v=>d+','+LIGNE(v))).join('\n')+'\n';
const fr=(x,k)=>(Math.round(x*10**k)/10**k+0).toLocaleString('fr-FR',{maximumFractionDigits:k});
const PIEGE='<img src=x onerror="window.__xss=1">';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-charge-page-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const importer=async(nom,texte)=>{await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier(nom,texte));
   await page.waitForFunction(n=>document.getElementById('source-label').textContent===n,nom);await attendre(150);};
 const telecharger=async fn=>{const [d]=await Promise.all([page.waitForEvent('download'),fn()]);const f=path.join(dossier,d.suggestedFilename());await d.saveAs(f);return f;};
 const CLES=['ory-ateliers-v1','ory-modele-v1','orly-plan-v3','orly-flows-v1','ory-graphes-v1'];
 /** La sauvegarde de la page à cet instant (« Tout sauvegarder » : ces clés du navigateur). */
 const sauvegarde=async()=>JSON.parse(await page.evaluate(cles=>{const contenu={};
   for(const k of cles){const v=localStorage.getItem(k);if(v)contenu[k]=JSON.parse(v);}
   return JSON.stringify({schema:'ory-sauvegarde',version:1,contenu});},CLES));
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.evaluate(()=>localStorage.clear());await page.reload();await attendre(500);
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(S.sauvegarde)));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await attendre(600);
  await importer('vols-fictifs.csv',SANS_DATE);
  await nav.aller(page,'at-planning');await attendre();
  // Correction 18 (b) : toute la chaîne (la cuisine travaille la veille) ; évolution 29 (c) : les équipes toujours visibles.
  await page.locator('#at-planning [data-pg-zoom="chaine"]').click();await page.waitForFunction(()=>OrlyPlanningVue.etat.vue&&OrlyPlanningVue.etat.vue.jour===null);
  await attendre();

  // 1. Sur la ligne de chaque service du planning, sur l'échelle de ses barres ; le tableau dans son panneau, qui le dit.
  assert.equal(await page.locator('#at-charge').count(),1,'la vue Charge est là, d’où le panneau tire son tableau');
  assert.equal(await page.locator('#at-charge').isVisible(),false,'elle n’est plus sous le planning (évolution 29 c)');
  const boites=await page.evaluate(()=>{const g=document.querySelector('#at-planning .pg-groupe[data-service="prepa"]'),c=g.querySelector('.ch-courbe').getBoundingClientRect(),b=g.querySelector('.pg-barres').getBoundingClientRect();
    return {courbe:[c.left,c.width,c.top],barres:[b.left,b.width,b.top]};});
  assert.ok(boites.courbe[2]<boites.barres[2],'la courbe, sur la ligne du service, au-dessus de ses équipes');
  assert.ok(Math.abs(boites.courbe[0]-boites.barres[0])<1&&Math.abs(boites.courbe[1]-boites.barres[1])<1,'même largeur, même départ : '+JSON.stringify(boites));
  /** L'échelle du planning : l'heure à x = 0, et les pixels par minute. */
  const echelle=await page.evaluate(()=>({t0:OrlyPlanningVue.etat.vue.t0,pxm:OrlyPlanningVue.etat.vue.pxh/60}));
  assert.ok((await page.locator('#at-planning .ch-courbe').count())>=3);
  assert.equal(await page.locator('#view-intro').textContent(),'Qui travaille, quand, sur quoi','une phrase d’introduction (évolution 29 c)');
  assert.equal(await page.locator('#at-charge h4').count(),1);
  assert.match(await page.locator('#at-charge h4').textContent(),/la courbe de chaque service est sur sa ligne, dans le planning/);
  await page.locator('#at-planning [data-pg-panneau="tableau"]').click();await attendre(100);
  assert.match(await page.locator('#pg-panneau .pg-p-sous').textContent(),/la courbe de chaque service est sur sa ligne, dans le planning/,'le panneau le dit');
  await page.locator('#pg-panneau [data-pg-fermer]').click();await attendre(100);

  // 2. Les nombres : ceux de moteur/indicateurs.js, pour la même sauvegarde que l'outil d'une journée.
  const sv=await sauvegarde();
  const args=J.argumentsDeLaJournee(sv,S.args.vols,S.options),r=J.jouer(args),k=I.journee(r,args);
  const pageK=JSON.parse(await page.evaluate(()=>JSON.stringify(OrlyIndicateurs.journee(Sim.ateliers.resultat,Sim.ateliers.args))));
  assert.deepEqual(pageK,JSON.parse(JSON.stringify(k)),'les indicateurs de la page = ceux de l’outil');
  // Un service par courbe : ceux qui ont des lots (les autres sont sous « Sans lot ») et des présents ou du travail ; la
  // cuisine (à J−1) en fait partie.
  const avecLots=new Set(r.ateliers.filter(a=>(a.lots||[]).some(l=>!l.dispo&&Number.isFinite(l.debut))).map(a=>a.service));
  const attendus=[...new Set(k.services.filter(s=>avecLots.has(s.service)&&(s.creneaux.presents||s.creneaux.auTravail)).map(s=>s.service))].sort();
  const vus=await page.locator('#at-planning .ch-service').evaluateAll(l=>l.map(x=>x.dataset.service));
  assert.deepEqual([...vus].sort(),attendus);
  assert.ok(vus.includes('cuisine')&&vus.includes('prepa'));
  // Le pic au travail, marqué : le plus haut créneau des journées réunies sur l'horloge du jour J (la veille : − 24 h).
  for(const id of ['prepa','cuisine']){
    const gs=k.services.filter(s=>s.service===id).map(s=>({...s,creneaux:Object.fromEntries(Object.entries(s.creneaux).map(([m,c])=>
      [m,m==='debut'?(c===null?null:c+s.jour*1440):c&&{debut:c.debut+s.jour*1440,valeurs:c.valeurs}]))}));
    const pic=I.pic(PE.sommeDesCreneaux(gs.map(g=>g.creneaux)).auTravail);
    assert.ok(pic&&pic.personnes>0,id);
    assert.equal(await page.locator(`#at-planning .ch-service[data-service="${id}"]`).getAttribute('data-pic'),pic.personnes+'|'+pic.debut,id+' : le pic');
    assert.equal(await page.locator(`#at-planning .ch-service[data-service="${id}"] .ch-pic`).count(),1);
    // Son résumé, en entier, au survol de son nom : le pic à l'heure de son jour de travail (« veille — … » pour la cuisine).
    assert.match(await page.locator(`#at-planning .pg-groupe[data-service="${id}"] .pg-groupe-nom`).first().getAttribute('title'),
      new RegExp((pic.debut<0?'veille — ':'')+'pic '+fr(pic.personnes,1).replace(/[.,]/g,'\\$&')+' au travail à '+P.hhmm(((pic.debut%1440)+1440)%1440)+', '));
    if(id==='cuisine')assert.ok(pic.debut<0,'la cuisine travaille la veille : '+P.hhmm(pic.debut));
    // Sa marque, au milieu de son créneau sur l'échelle du planning (la veille comprise), dans le dessin.
    const [cx,w]=await page.locator(`#at-planning .ch-service[data-service="${id}"]`).evaluate(d=>[+d.querySelector('.ch-pic').getAttribute('cx'),+d.querySelector('svg').getAttribute('width')]);
    const attendu=(pic.debut+I.PAS/2-echelle.t0)*echelle.pxm;
    assert.ok(Math.abs(cx-attendu)<0.06&&cx>=0&&cx<=w,id+' : la marque du pic à x '+cx+', attendue '+attendu.toFixed(2));
  }
  // Les courbes : présents (un trait), au travail (une aire), la file (des barres) là où il y en a.
  assert.ok(await page.locator('#at-planning .ch-service[data-service="prepa"] path.ch-presents').count()===1);
  assert.ok(await page.locator('#at-planning .ch-service[data-service="prepa"] path.ch-travail').count()===1);
  // Une mise à disposition seule, une équipe d'appui : sans lot, elles n'ont pas de ligne de service — elles sont en bas,
  // sous « Sans lot » (correction 18 b) ; leur charge se lit dans le tableau des équipes.
  for(const s of ['magasin','dotation'])assert.equal(await page.locator(`#at-planning .pg-groupe[data-service="${s}"]`).count(),0,s+' : pas de ligne de service');
  const sansLot=await page.locator('#at-planning .pg-sans-lot .pg-ligne').evaluateAll(ls=>ls.map(l=>l.dataset.equipe));
  assert.ok(['mag','do'].every(id=>sansLot.includes(id)),'la mise à disposition et l’équipe d’appui, sous « Sans lot » : '+sansLot);
  assert.equal(await page.locator('#at-planning .ch-service[data-service="prepa"] path.ch-appui').count(),0,'pas d’appui au montage');
  assert.equal(await page.locator('#at-planning .pg-cle[data-signe="appui"]').count(),0,'la légende ne montre que les signes à l’écran');

  // 3. Le tableau des équipes, dans son panneau (évolution 29 c ; avant, replié sous le planning) : les courbes restent
  // visibles, le tableau s'ouvre d'un clic, à côté, rangé par service (le service, une ligne de groupe : sept colonnes).
  assert.equal(await page.locator('#pg-panneau').isHidden(),true,'fermé à l’ouverture');
  assert.equal(await page.locator('#at-planning .ch-service').first().isVisible(),true,'les courbes restent visibles');
  await page.locator('#at-planning [data-pg-panneau="tableau"]').click();await attendre(100);
  assert.equal(await page.locator('#pg-panneau table.ch-equipes').isVisible(),true);
  assert.equal(await page.locator('#pg-panneau .pg-p-compte').textContent(),'Le tableau des équipes ('+k.equipes.length+')');
  // Redessinée, la page le garde ouvert.
  await page.evaluate(()=>{Sim.ateliers.aDessiner.add('at-planning');Sim.ateliers.surOnglet('at-planning');});await attendre(100);
  assert.equal(await page.locator('#pg-panneau table.ch-equipes').isVisible(),true,'redessiné, le panneau reste ouvert');
  // Une ligne par équipe ; ses colonnes ; « sans objet » avec sa raison.
  const entetes=await page.locator('#pg-panneau table.ch-equipes thead th').allTextContents();
  assert.deepEqual(entetes,['Équipe','Personnes','Occupation','Consommé sur disponible','Débit','File la plus longue','Attente']);
  assert.deepEqual((await page.locator('#pg-panneau tr[data-equipe]').evaluateAll(l=>l.map(x=>x.dataset.equipe))).sort(),k.equipes.map(e=>e.id).sort());
  const groupes=await page.locator('#pg-panneau tr.pg-t-service th').allTextContents();
  assert.equal(new Set(groupes).size,groupes.length,'chaque service, une seule ligne de groupe : '+groupes);
  const ligne=id=>page.locator(`#pg-panneau tr[data-equipe="${id}"] td`);
  const mo=k.equipes.find(e=>e.id==='mo');
  assert.equal(await ligne('mo').nth(1).innerText(),fr(mo.occupation*100,0)+' %');
  assert.equal(await ligne('mo').nth(2).innerText(),fr(mo.consommeSurDisponible*100,0)+' %');
  assert.equal(await ligne('mo').nth(3).innerText(),fr(mo.debit,1)+' '+mo.unite+'/h');
  assert.equal(await ligne('mo').nth(5).innerText(),fr(mo.attente,0)+' min');
  for(const [id,raison] of [['h','handling'],['leg','mise à disposition'],['do','équipe d’appui']]){
    assert.equal(await ligne(id).nth(1).innerText(),'sans objet',id);
    assert.equal(await ligne(id).nth(1).locator('.ch-sans-objet').getAttribute('title'),raison,id);
  }
  assert.match(await page.locator('#pg-panneau tr[data-equipe="cu1"] th').innerText(),/J−1/);
  await page.locator('#pg-panneau [data-pg-fermer]').click();await attendre(100);

  // 4. La bulle d'un créneau : ses mesures.
  const cibles=page.locator('#at-planning .ch-service[data-service="prepa"] .ch-cible');
  assert.ok(await cibles.count()>20,'un créneau par quart d’heure');
  const cible=cibles.nth(20);
  // La page défile d'abord (un défilement ferme la bulle), puis le pointeur s'y pose.
  await cible.scrollIntoViewIfNeeded();await attendre(200);await cible.hover();await attendre(150);
  const bulle=await page.evaluate(()=>{const b=document.querySelector('.ds-infobulle');return b&&!b.hidden?b.textContent:null;});
  assert.ok(bulle&&/présents/.test(bulle)&&/au travail/.test(bulle)&&/en pause/.test(bulle),'la bulle : '+bulle);
  await page.mouse.move(5,5);
  // Les couleurs du design system : l'équipe au travail en d1, la file dans la couleur de l'attente ; en sombre, les jetons sombres.
  const couleurs=()=>page.evaluate(()=>{const cs=getComputedStyle(document.documentElement),c=v=>{const d=document.createElement('i');d.style.color=cs.getPropertyValue(v);document.body.append(d);const x=getComputedStyle(d).color;d.remove();return x;};
    const travail=document.querySelector('#at-planning .ch-travail'),pic=document.querySelector('#at-planning .ch-pic');
    return {travail:getComputedStyle(travail).stroke,d1:c('--ds-d1'),pic:getComputedStyle(pic).fill,presents:getComputedStyle(document.querySelector('#at-planning .ch-presents')).stroke,texte3:c('--ds-texte-3')};});
  const clair=await couleurs();
  assert.deepEqual([clair.travail,clair.pic,clair.presents],[clair.d1,clair.d1,clair.texte3]);
  // Correction 18 (b) : plus de barres de file sur la ligne d'un service (un lot à faire n'attend pas) ; un trait fin par lot,
  // dans le bleu du travail (correction 24 c ; avant, l'accent) ; un lot en retard, dans la couleur du retard.
  assert.equal(await page.locator('#at-planning .ch-file').count(),0,'pas de barres de file dans le planning');
  const traits=await page.evaluate(()=>{const cs=getComputedStyle(document.documentElement),c=v=>{const d=document.createElement('i');d.style.color=cs.getPropertyValue(v);document.body.append(d);const x=getComputedStyle(d).color;d.remove();return x;};
    const t=document.querySelector('#at-planning .pg-trait:not(.retard)'),tr=document.querySelector('#at-planning .pg-trait.retard');
    return {n:document.querySelectorAll('#at-planning .pg-trait').length,lots:Sim.ateliers.resultat.ateliers.reduce((n,a)=>n+(a.lots||[]).filter(l=>!l.dispo&&Number.isFinite(l.debut)).length,0),
      trait:t&&getComputedStyle(t).stroke,travail:c('--ds-travail'),retard:tr&&getComputedStyle(tr).stroke,rouge:c('--ds-retard')};});
  assert.ok(traits.n>=5&&traits.n===traits.lots,'un trait fin par lot : '+traits.n+' pour '+traits.lots+' lots');
  assert.equal(traits.trait,traits.travail,'le trait d’un lot : le bleu du travail');
  if(traits.retard)assert.equal(traits.retard,traits.rouge,'le trait d’un lot en retard : la couleur du retard');
  await page.evaluate(()=>{document.documentElement.dataset.theme='sombre';});await attendre(100);
  const sombre=await couleurs();
  assert.notEqual(sombre.d1,clair.d1,'le thème sombre a son d1');
  assert.deepEqual([sombre.travail,sombre.pic,sombre.presents],[sombre.d1,sombre.d1,sombre.texte3],'en sombre aussi');
  await page.evaluate(()=>{delete document.documentElement.dataset.theme;});
  // Un nom d'équipe piégé (du HTML) : il s'affiche en texte, rien ne s'exécute.
  await page.evaluate(n=>Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.find(a=>a.id==='mo').nom=n;},''),PIEGE);await attendre(300);
  await nav.aller(page,'at-planning');await attendre();
  assert.equal(await page.locator('#at-charge img, #at-planning img').count(),0,'le nom piégé reste du texte');
  assert.equal(await page.evaluate(()=>window.__xss),undefined);
  assert.equal(await page.locator('#at-charge tr[data-equipe="mo"] th').textContent(),PIEGE);
  await page.evaluate(()=>Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.find(a=>a.id==='mo').nom='Montage';},''));await attendre(300);
  // Un nom de service piégé : dans le titre de sa courbe, son aria-label, ses bulles et le tableau, du texte aussi.
  await page.evaluate(n=>{const A=Sim.ateliers,s0=A.a.services;window.__services=s0;A.a.services=()=>s0().map(s=>(s.id==='prepa'?{...s,nom:n}:s));
    A.aDessiner.add('at-planning');A.surOnglet('at-planning');},PIEGE);await attendre(200);
  assert.equal(await page.locator('#at-charge img, #at-planning img').count(),0,'le service piégé reste du texte');
  assert.equal(await page.evaluate(()=>window.__xss),undefined);
  assert.equal(await page.locator('#at-planning .pg-groupe[data-service="prepa"] .pg-service').textContent(),PIEGE);
  assert.ok((await page.locator('#at-planning .ch-service[data-service="prepa"] svg').getAttribute('aria-label')).startsWith(PIEGE));
  assert.ok((await page.locator('#at-planning .ch-service[data-service="prepa"] .ch-cible').first().getAttribute('data-info')).startsWith(PIEGE));
  await page.evaluate(()=>{const A=Sim.ateliers;A.a.services=window.__services;A.aDessiner.add('at-planning');A.surOnglet('at-planning');});await attendre(200);

  // (évolution 12 d) Le classeur de la charge de la journée : le bouton de la vue ; les mêmes feuilles que l'outil, pour la même sauvegarde.
  const fj=await telecharger(()=>nav.exporterCharge(page));
  assert.match(path.basename(fj),/^ory-charge-\d{4}-\d\d-\d\d\.xlsx$/);
  const relu=await T.lireClasseur(fs.readFileSync(fj));
  // (évolution 15 e) La feuille « Réponses » à la fin ; les autres, celles d'avant.
  assert.deepEqual(relu.map(f=>f.nom),['Lisez-moi','Charge','Créneaux','Réponses']);
  const outil=EC.journeeVersClasseur({resultat:r,args},{calculeLe:new Date()});
  const net=l=>{const x=l.map(c=>(c==null||c===''?null:c&&typeof c==='object'&&'excel' in c?c.excel:c));while(x.length&&x[x.length-1]==null)x.pop();return x;};
  for(const i of [1,2])assert.deepEqual(relu[i].lignes.map(net).filter(l=>l.length),outil[i].lignes.map(net).filter(l=>l.length),relu[i].nom+' : celle de l’outil');
  const reponses=ER.feuilleDesReponses(REP.reponses(r,args),{calculeLe:new Date()});
  assert.deepEqual(relu[3].lignes.map(net).filter(l=>l.length),reponses.lignes.map(net).filter(l=>l.length),'Réponses : celle du module');

  // 5. La page Période : le pic au travail et l'occupation, par jour de travail et par service.
  await importer('vols-dates.csv',CSV);
  await nav.aller(page,'j-periode');await attendre();
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});
  const b=JSON.parse(await page.evaluate(()=>JSON.stringify(Sim.periode.resultat.bilan)));
  // Les colonnes des services : dans l'ordre des chemins (correction 17 b), celui de la page.
  const services=(await page.evaluate(()=>OrlyPeriodeVue.servicesOrdonnes(Sim.periode.resultat.bilan,Sim.periode.a.ordre).map(s=>s.id))).map(id=>b.services.find(s=>s.id===id));
  const w=b.joursTravail.find(x=>x.complet);
  const valeur=(x,f)=>(x&&x.indicateursCharge?f(x.indicateursCharge):null);
  // Évolution 15 (d) : la rangée « Unité » donne la charge de toute l'unité (moteur/periode.js, chargeDeLUnite) ; le pic au
  // travail, une mesure en personnes, n'a pas de total, seulement sa moyenne par jour. Évolution 39 : dans « Par service »,
  // un jour se lit dans la bulle de la petite courbe de chaque rangée.
  const complets=b.joursTravail.filter(x=>x.complet),kw=b.joursTravail.indexOf(w);
  const vue=async v=>{await page.locator(`#pv-periode .pv-vues [data-pv="vue"][data-vue="${v}"]`).click();await attendre(150);};
  /** Pour chaque rangée de « Par service » (l'unité, puis les services) : la bulle du jour k, la moyenne, le total. */
  const rangees=()=>page.evaluate(k=>[...document.querySelectorAll('#pv-periode .pv-services tbody tr')].map(tr=>{
    const n=s=>String(s||'').replace(/\s+/g,' ').trim(),c=tr.querySelector('.pv-mini'),bulle=c.querySelector(':scope > .pvg-bulle');
    c.focus();c.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));
    for(let i=0;i<k;i++)c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    const jour=n(bulle.textContent).replace(/^\S+ \d\d\/\d\d : /,'');c.blur();
    const td=x=>{const e=tr.querySelector('[data-col="'+x+'"]');return e?n(e.textContent):null;};
    return {jour,moyenne:td("moyenne"),total:td("total")};}),kw);
  await vue('services');
  for(const [m,lire,ecrire,cumul,unite,avecTotal] of [
    ['picAuTravail',k=>(k.picAuTravail?k.picAuTravail.personnes:null),x=>fr(x,1),(k,moy)=>(moy?k.picAuTravailMoyen:k.picAuTravail&&k.picAuTravail.personnes),
      (k,moy)=>(moy?k.picAuTravailMoyen:k.picAuTravail&&k.picAuTravail.personnes),false],
    ['occupation',k=>k.occupation,x=>fr(x*100,0)+' %',k=>k.occupation,k=>k.occupation,true]]){
    await page.locator('#periode-mesure').selectOption(m);await attendre(100);
    assert.equal(await page.locator('#pv-periode table.pv-services').getAttribute('data-mesure'),m);
    const ecrit=x=>(x==null?'—':ecrire(x)).replace(/\s+/g,' ');
    const r=await rangees(),pc=b.periode.indicateursCharge.services;
    assert.deepEqual(r.map(x=>x.jour),[ecrit(unite(PE.chargeDeLUnite([w]),false)),...services.map(s=>ecrit(valeur(w.services[s.id],lire)))],m+' : un jour, l’unité d’abord (correction 17 d), puis service par service');
    if(avecTotal)assert.deepEqual(r.map(x=>x.total),[ecrit(unite(PE.chargeDeLUnite(complets),false)),...services.map(s=>ecrit(pc[s.id]?cumul(pc[s.id],false):null))],m+' : la période');
    else assert.ok(r.every(x=>x.total===null),m+' : pas de total de personnes');
    assert.deepEqual(r.map(x=>x.moyenne),[ecrit(unite(PE.chargeDeLUnite(complets),true)),...services.map(s=>ecrit(pc[s.id]?cumul(pc[s.id],true):null))],m+' : la moyenne');
    // Sa note (évolution 29 d) : l'infobulle du choix de la mesure, et « ? » ; plus sous le tableau.
    const note=VuePeriode.MESURES.find(x=>x.id===m).note;
    assert.equal(await page.locator('#periode-mesure').getAttribute('title'),note);
    assert.equal(await page.locator('#pv-periode .pv-note-mesure').count(),0);
  }
  assert.ok(valeur(w.services.prepa,k=>k.picAuTravail.personnes)>0,'un pic au travail au montage');
  // Un clic sur un jour de « Jour par jour » ouvre son détail à côté (évolution 29 d) ; de là, la journée s'ouvre dans la
  // page Planning (la mesure choisie, l'occupation, y mène).
  await vue('jours');
  await page.locator(`#pv-periode tr[data-pv-jour="${w.date}"] td`).first().click();await attendre(300);
  assert.equal(await page.locator('#pv-panneau [data-pv=ouvrir]').innerText(),'Ouvrir sa journée dans le Planning →');
  await page.locator('#pv-panneau [data-pv=ouvrir]').click();await attendre(300);
  assert.deepEqual(await page.evaluate(()=>[Sim.jourVols,document.body.dataset.sous]),[w.date,'at-planning']);
  assert.equal(await page.locator('#at-planning .pg-cadre').isVisible(),true);
  // Une autre mesure ouvre toujours Les chiffres, comme avant.
  await nav.aller(page,'j-periode');await vue('services');
  await page.locator('#periode-mesure').selectOption('personnes');await attendre(100);
  // Le détail du jour est resté ouvert, à côté ; son lien suit la mesure.
  assert.equal(await page.locator('#pv-panneau [data-pv=ouvrir]').innerText(),'Ouvrir sa journée de vols →');
  await page.locator('#pv-panneau [data-pv=ouvrir]').click();await attendre(300);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'j-chiffres');
  // Le classeur de la période : ses feuilles Charge et Créneaux, après Équipes.
  await nav.aller(page,'j-periode');
  const fp=await telecharger(()=>nav.exporterPeriode(page));
  const rp=await T.lireClasseur(fs.readFileSync(fp));
  assert.deepEqual(rp.map(f=>f.nom),['Lisez-moi','Période','Équipes','Charge','Créneaux','Compagnies','Lots','Vols','Plonge','Jours']);

  assert.deepEqual(errors,[]);
  console.log('charge-browser : ok');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
