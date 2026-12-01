/* Banc d'essai, évolution 11 — « Réel et calage », dans la page Période (v1).
 * Le parcours avec des fichiers fictifs : une unité fictive (celle de la
 * référence de non-régression), un programme daté fictif, la période simulée,
 * puis :
 *   — (b) l'import du réel (un CSV fictif), le modèle CSV ; la correspondance
 *     faite dans la page (une ligne depuis un rôle, ce qu'elle couvre), les
 *     rôles sans ligne ; les anomalies (une cellule en double, réintégrée) ;
 *     la comparaison par ligne et par mois, celle du module ; l'export JSON de
 *     la correspondance et le classeur ; après rechargement, la correspondance
 *     et les décisions restent, les heures réelles non ;
 *   — (c) « Caler » : le rapport de chaque ligne, celui du module ; le total
 *     de l'unité avant et après ; la feuille « Calage » du classeur ;
 *   — (d) « Garder comme politique d'effectif » : le prévu calé de chaque jour
 *     et sa bande, dans la page Période, dans la Synthèse de la journée et
 *     dans la feuille Période ; « Appliquer au barème » le × a, « Annuler »
 *     exactement ; la période à relancer, puis un nouveau calage, a ≈ 1 ;
 *     « à refaire » ;
 *   — (e) les vacations longues : la présence et la présence au contrat de
 *     l'encadrement et d'une équipe, saisies dans la page ; les heures sup
 *     d'office dans la période et dans son classeur ;
 *   — (f) le rejeu : un planning fictif importé (un planning refusé, la ligne
 *     nommée), « Rejouer » avec sa progression, les équipes du planning, la
 *     comparaison du rejeu au réel ; « Caler le travail », « Annuler » puis
 *     jusqu'au bout ; le planning reste en mémoire, la sauvegarde ne le garde pas ;
 *   — correction 12 : un rôle absent trois jours, ces jours hors de sa ligne
 *     et du total de l'unité, avec leur raison ; l'anomalie en une période.
 * Données fictives ; aucune capture d'écran (le plan est confidentiel). */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs');
const PE=require('../moteur/periode.js'),R=require('../moteur/reel.js'),C=require('../moteur/calage-periode.js'),T=require('../tableur.js');
const REF=require('./non-regression.attendu.json');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

const S=REF.scenarios.find(s=>s.nom==='unite-vol');
const hh=t=>(t==null?'':String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
const LIGNE=v=>[v.id,v.cie,v.avion,v.sens,v.sens==='DEP'?hh(v.std):'',v.sens==='RET'?hh(v.sta):'',v.bc,v.pc,v.yc,v.crew,v.spml].join(',');
// Vingt-huit jours fictifs, du 19/10 au 15/11 : les vols de l'unité fictive, un départ de moins un jour sur trois.
const JOURS=PE.joursEntre('2026-10-19','2026-11-15');
const VOLS=JOURS.flatMap((d,i)=>S.args.vols.filter(v=>!(i%3===1&&v.id==='NO101')).map(v=>({...v,date:d})));
const CSV='date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n'+VOLS.map(v=>v.date+','+LIGNE(v)).join('\n')+'\n';
const CLE='ory-calage-v1';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-page-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const telecharger=async fn=>{const [d]=await Promise.all([page.waitForEvent('download'),fn()]);const f=path.join(dossier,d.suggestedFilename());await d.saveAs(f);return f;};
 const B='#pv-reel';
 const reglages=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),CLE);
 const bilan=()=>page.evaluate(()=>JSON.parse(JSON.stringify(Sim.periode.resultat.bilan)));
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.evaluate(()=>localStorage.clear());await page.reload();await attendre(500);
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(S.sauvegarde)));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await attendre(600);
  await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier('vols-dates.csv',CSV));
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');await attendre(150);
  await nav.aller(page,'j-periode');await attendre();await nav.reelEtCalage(page);

  // 0. Avant tout réel : la vue est là, elle invite à importer.
  assert.match(await page.locator(`${B} .pc-etat`).innerText(),/Aucun réel importé/);
  // Le modèle CSV : fictif, trois jours, deux rôles.
  const modele=await telecharger(()=>page.locator(`${B} [data-cal=modele]`).click());
  assert.equal(fs.readFileSync(modele,'utf8'),R.modeleCsv());

  // 1. La période simulée, puis le réel fictif : un cuisinier et un agent chaque jour, un plongeur sans ligne, un cuisinier en double.
  //    Le cuisinier : 0,8 × la charge de la cuisine, à un dixième d'heure près.
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});
  const b=await bilan(),complets=b.joursTravail.filter(w=>w.complet);
  assert.ok(complets.length>=20,complets.length+' jours complets');
  // Un rôle au nom piégé (du HTML) : il s'affiche en texte, rien ne s'exécute.
  const PIEGE='<img src=x onerror="window.__xss=1">';
  const reelCsv='date;role;heures_titulaires;heures_interim;heures_supp\n'+complets.flatMap((w,i)=>[w.date+';Cuisinier;'+(Math.round(7*0.8*w.services.cuisine.charge*100)/100+(i%3)*0.1).toFixed(2)+';0;'+(i%4),
    w.date+';Agent;7;0;0',w.date+';Plongeur;14;0;0',w.date+';'+PIEGE+';7;0;0']).join('\n')+'\n'+complets[3].date+';Cuisinier;3;0;0\n';
  await page.locator('#calage-reel').setInputFiles(fichier('reel-fictif.csv',reelCsv));await attendre(400);
  assert.match(await page.locator(`${B} .pc-etat`).innerText(),/reel-fictif\.csv : \d+ lignes, 4 rôles/);
  assert.equal(await page.locator(`${B} img`).count(),0,'le nom piégé reste du texte');
  assert.equal(await page.evaluate(()=>window.__xss),undefined);
  assert.match(await page.locator(`${B} .pc-libres`).innerText(),/<img src=x/);
  // L'import se fait au clavier : un bouton, qui ouvre le choix du fichier.
  assert.equal(await page.locator(`${B} button[data-cal=choisir][data-pour=calage-reel]`).count(),1);
  assert.match(await page.locator(`${B} .pc-libres`).innerText(),/Rôles sans ligne[\s\S]*Agent[\s\S]*Cuisinier[\s\S]*Plongeur/);

  // 2. La correspondance, dans la page : une ligne depuis le rôle « Cuisinier », qui couvre la cuisine ; « Agent », hors simulation.
  await page.locator(`${B} [data-cal=ligne-role][data-role="Cuisinier"]`).click();await attendre();
  await page.locator(`${B} [data-cal-champ=couvre][data-ligne="0"]`).selectOption('services');await attendre();
  const premier=await page.evaluate(()=>Sim.calage.a.services()[0].id);
  if(premier!=='cuisine'){
    await page.locator(`${B} [data-cal-champ=service][data-ligne="0"][value="cuisine"]`).check();await attendre();
    await page.locator(`${B} [data-cal-champ=service][data-ligne="0"][value="${premier}"]`).uncheck();await attendre();
  }
  await page.locator(`${B} [data-cal=ligne-role][data-role="Agent"]`).click();await attendre();
  let r=await reglages();
  assert.deepEqual(r.correspondance.lignes,[{nom:'Cuisinier',roles:['Cuisinier'],services:['cuisine']},{nom:'Agent',roles:['Agent'],hors:true}]);
  assert.match(await page.locator(`${B} .pc-libres`).innerText(),/Plongeur/);
  assert.doesNotMatch(await page.locator(`${B} .pc-libres`).innerText(),/Cuisinier/);
  // Un rôle déjà pris ne se propose pas ; un nom de ligne en double est refusé : l'état reste et le refus se lit.
  await page.locator(`${B} [data-cal=ajouter]`).click();await attendre();
  assert.equal(await page.locator(`${B} [data-cal-champ=ajout-role][data-ligne="2"] option[value="Cuisinier"]`).count(),0,'un rôle déjà pris ne se propose pas');
  const nom=page.locator(`${B} [data-cal-champ=nom][data-ligne="2"]`);
  await nom.fill('Agent');await nom.dispatchEvent('change');await attendre();
  assert.match(await page.locator(`${B} .pc-refus`).innerText(),/Refusé — deux lignes s’appellent « Agent »/);
  assert.equal((await reglages()).correspondance.lignes[2].nom,'Nouvelle ligne','l’état reste');
  await page.locator(`${B} [data-cal=supprimer][data-ligne="2"]`).click();await attendre();
  assert.equal((await reglages()).correspondance.lignes.length,2);
  assert.equal(await page.locator(`${B} .pc-refus`).count(),0,'un geste réussi efface le refus');
  // Le focus reste sur le geste : une case de service cochée, il y est encore.
  const caseCuisine=page.locator(`${B} [data-cal-champ=service][data-ligne="0"][value="cuisine"]`);
  await caseCuisine.focus();await caseCuisine.press('Space');await attendre();
  assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.value),'cuisine');
  await page.locator(`${B} [data-cal-champ=service][data-ligne="0"][value="cuisine"]`).check();await attendre();

  // 3. Les anomalies : le cuisinier en double est écarté, avec sa raison ; « Réintégrer » additionne ses lignes.
  const ecartee=page.locator(`${B} .pc-ecartees li[data-cal-cle="${complets[3].date}|Cuisinier"]`);
  assert.match(await ecartee.innerText(),/en double \(lignes \d+, \d+\)/);
  await ecartee.locator('[data-cal=reintegrer]').click();await attendre();
  assert.deepEqual((await reglages()).decisions.reintegres,[complets[3].date+'|Cuisinier']);

  // 3 bis. Écarter un jour depuis la comparaison, jour par jour, puis le rétablir.
  const jourLibre=complets[5].date;
  await page.locator(`${B} [data-cal-comparaison="Cuisinier"] details`).first().evaluate(d=>{d.open=true;});
  await page.locator(`${B} [data-cal-comparaison="Cuisinier"] tr[data-cal-jour="${jourLibre}"] [data-cal=ecarter-jour]`).click();await attendre();
  assert.deepEqual((await reglages()).decisions.ecartes.jours,[jourLibre]);
  assert.equal(await page.locator(`${B} tr[data-cal-jour="${jourLibre}"]`).count(),0,'le jour sort de la comparaison');
  await page.locator(`${B} [data-cal=retablir-jour][data-date="${jourLibre}"]`).click();await attendre();
  assert.deepEqual((await reglages()).decisions.ecartes.jours,[]);

  // 4. La comparaison : celle du module, sur le bilan de la page.
  const attendu=R.comparer(b,R.controler(R.lireReel([{nom:'reel.csv',lignes:T.lireCsv(reelCsv)}]),(await reglages()).decisions),(await reglages()).correspondance);
  const fr=x=>(Math.round(x*100)/100).toLocaleString('fr-FR',{maximumFractionDigits:2});
  assert.equal(await page.locator(`${B} [data-cal-comparaison="Cuisinier"] [data-cal-mae]`).innerText(),fr(attendu.lignes[0].periode.mae));
  assert.equal(await page.locator(`${B} [data-cal-comparaison="Toute l’unité"] [data-cal-mae]`).innerText(),fr(attendu.unite.periode.mae));
  assert.match(await page.locator(`${B} [data-cal-comparaison="Cuisinier"]`).innerText(),/heures supp : [\d,]+ h réelles/);

  // 4 bis (c). « Caler » : le rapport du module, ligne par ligne ; le total de l'unité, avant et après.
  await page.locator(`${B} [data-cal=caler]`).click();await attendre(300);
  const rapport=C.caler(attendu);
  assert.ok(rapport.lignes.every(l=>l.cale),'28 jours : chaque ligne se cale');
  for(const l of rapport.lignes)assert.equal(await page.locator(`${B} [data-cal-rapport="${l.nom}"] [data-cal-retenu]`).innerText(),l.retenu.nom,l.nom);
  assert.equal(await page.locator(`${B} [data-cal-avant]`).innerText(),fr(rapport.unite.avant.mae));
  assert.equal(await page.locator(`${B} [data-cal-apres]`).innerText(),fr(rapport.unite.apres.mae));
  assert.equal(await page.locator(`${B} [data-cal-rapport="Agent"] [data-cal-retenu]`).innerText(),'constante','hors simulation : la constante');
  // L'erreur de chaque découpage laissé de côté : une rangée par semaine, une colonne par modèle, le retenu marqué.
  const cuisinier=rapport.lignes.find(l=>l.nom==='Cuisinier');
  const decoupages=page.locator(`${B} [data-cal-rapport="Cuisinier"] [data-cal-decoupages]`);
  assert.equal(await decoupages.locator('tbody tr').count(),cuisinier.references.moteur.erreurs.parSemaine.length+cuisinier.references.moteur.erreurs.parMois.length);
  assert.equal(await decoupages.locator('thead th').count(),1+2+cuisinier.candidats.length);
  assert.equal(await decoupages.locator('thead th small').count(),1,'le retenu est marqué');
  assert.equal(await decoupages.locator('tbody tr').first().locator('td').first().textContent(),fr(cuisinier.references.moteur.erreurs.parSemaine[0].erreur));

  // 4 ter (d). « Garder comme politique d'effectif » : le modèle de chaque ligne, sans heure réelle ; le prévu calé de chaque jour.
  await page.locator(`${B} [data-cal=garder]`).click();await attendre(300);
  let pol=(await reglages()).politique;
  assert.deepEqual(pol.lignes.map(l=>[l.nom,l.modele]),rapport.lignes.map(l=>[l.nom,l.retenu.modele]));
  assert.deepEqual(pol.periode,{debut:attendu.jours[0],fin:attendu.jours[attendu.jours.length-1]},'la période apprise : les jours comparés');
  assert.equal(cuisinier.retenu.modele,'x-a','le cuisinier du réel fictif suit 0,8 × la charge, arrondie');
  const aCuisine=cuisinier.retenu.parametres.a;
  const prevu=C.prevuDesJours(pol,(await reglages()).correspondance,b.joursTravail,R.simuleDe);
  assert.equal(await page.locator(`${B} tr[data-cal-prevu]`).count(),b.joursTravail.length);
  const j5=b.joursTravail[5];
  assert.equal(await page.locator(`${B} tr[data-cal-prevu="${j5.date}"] [data-cal-prevu-total]`).textContent(),
    fr(prevu.unite[5].prevu)+' ['+fr(prevu.unite[5].p10)+' – '+fr(prevu.unite[5].p90)+']');
  assert.equal(await page.locator(`${B} [data-cal-refaire]`).count(),0,'un calage gardé à l’instant n’est pas à refaire');
  // Sous la bande du total, d'où vient son σ (correction 16) : mesuré par le calage.
  assert.equal(pol.sigmaUnite,rapport.unite.apres.sigma);
  assert.equal(await page.locator(`${B} [data-cal-sigma-unite]`).getAttribute('data-cal-sigma-unite'),'mesuré');
  assert.equal(await page.locator(`${B} [data-cal-sigma-unite]`).textContent(),C.texteSigmaUnite(prevu));
  // La Synthèse de la journée : le prévu calé de chaque ligne, sa bande, le total de l'unité.
  await nav.aller(page,'j-chiffres');await attendre();
  const jour=await page.evaluate(()=>Sim.calage.a.journee());
  const pj=C.prevuDesJours(pol,(await reglages()).correspondance,[jour],R.simuleDe);
  assert.ok(pj.lignes[0].jours[0].simule>0);
  // Le statut de la ligne et son besoin s'ajoutent à droite (évolution 17 c : tests/calage-formes-browser.cjs) : ici, le cuisinier suit la charge, « à la limite ».
  assert.deepEqual(await page.locator('#bilan-cale tr[data-cal-jour-ligne="Cuisinier"] td').allTextContents(),
    [fr(pj.lignes[0].jours[0].simule),fr(pj.lignes[0].jours[0].prevu),fr(pj.lignes[0].jours[0].p10)+' – '+fr(pj.lignes[0].jours[0].p90),pj.lignes[0].nomStatut+' '+pj.lignes[0].lecture,'le prévu']);
  assert.deepEqual([pj.lignes[0].statut,pol.lignes[0].statut],['limite','limite']);
  assert.equal(await page.locator('#bilan-cale tr[data-cal-jour-ligne="Toute l’unité"]').count(),1);
  assert.equal(await page.locator('#bilan-cale [data-cal-sigma-unite]').textContent(),C.texteSigmaUnite(pj));
  await nav.aller(page,'j-periode');await attendre();await nav.reelEtCalage(page);
  // La feuille Période : le prévu calé, P10 et P90, de chaque ligne et de l'unité.
  const xPeriode=await T.lireClasseur(new Uint8Array(fs.readFileSync(await telecharger(()=>nav.exporterPeriode(page)))));
  const fPeriode=xPeriode.find(f=>f.nom==='Période').lignes;
  // Avec le statut des lignes (évolution 17 c), deux colonnes de plus à droite : « Statut », « Besoin au plus (ETP) ».
  assert.deepEqual(fPeriode[0].slice(-6),['Simulé de la ligne (ETP)','Prévu calé (ETP)','P10 (ETP)','P90 (ETP)','Statut','Besoin au plus (ETP)']);
  assert.ok(fPeriode.some(l=>l[7]==='Ligne : Cuisinier'&&l[fPeriode[0].indexOf('Prévu calé (ETP)')]===Math.round(prevu.lignes[0].jours[0].prevu*100)/100&&l[fPeriode[0].indexOf('Statut')]==='à la limite'));
  // Le Lisez-moi : sous la ligne de la bande du total, d'où vient son σ (correction 16).
  const lu=xPeriode[0].lignes.map(l=>String(l[0]||'')),iBande=lu.findIndex(l=>/√Σσ²/.test(l));
  assert.equal(lu[iBande+1].trim(),C.texteSigmaUnite(prevu));

  // « Appliquer au barème » le × a du cuisinier : le travail de la cuisine × a ; la période est à relancer ; « Annuler » revient exactement.
  const etatTravail=()=>page.evaluate(()=>JSON.parse(JSON.stringify({bareme:Sim.reglages.etat.bareme,complet:Sim.reglages.baremeComplet(),ateliers:Sim.ateliers.state.ateliers,categories:Sim.ateliers.state.categories||{}})));
  const avantTravail=await etatTravail();
  await page.locator(`${B} [data-cal=appliquer][data-nom="Cuisinier"]`).click();await attendre(400);
  const apres=await etatTravail();
  for(const [c,v] of Object.entries(avantTravail.complet.cuisine))assert.equal(apres.bareme.cuisine[c],Math.round(v*aCuisine*100)/100,'barème cuisine, '+c);
  assert.deepEqual(apres.bareme.prepa,avantTravail.bareme.prepa,'les autres services ne bougent pas');
  assert.notEqual(await page.evaluate(()=>Sim.periode.etat()),'a-jour','la période est à relancer');
  assert.equal(await page.locator(`${B} [data-cal-refaire]`).count(),1,'le calage est à refaire : le barème a changé');
  pol=(await reglages()).politique;
  assert.deepEqual(pol.lignes.find(l=>l.nom==='Cuisinier').parametres,{a:1},'le facteur est dans le barème : il ne compte pas deux fois');
  assert.equal((await reglages()).applications.length,1);
  await page.locator(`${B} [data-cal=annuler-application][data-i="0"]`).click();await attendre(400);
  assert.deepEqual(await etatTravail(),avantTravail,'Annuler : les valeurs d’avant, à l’identique');
  assert.equal((await reglages()).applications,undefined);
  assert.deepEqual((await reglages()).politique.lignes.find(l=>l.nom==='Cuisinier').parametres.a,aCuisine,'le modèle de la ligne revient');
  // Sans période à jour, pas d'application : rien ne dirait ensuite si une autre ligne se dégrade.
  assert.notEqual(await page.evaluate(()=>Sim.periode.etat()),'a-jour');
  assert.match(await page.locator(`${B} [data-cal-refus-appliquer="Cuisinier"]`).innerText(),/^Pas maintenant : il faut le réel importé et la période à jour/);
  assert.ok(await page.locator(`${B} [data-cal=appliquer][data-nom="Cuisinier"]`).isDisabled());
  // Relancer la période, appliquer encore, relancer, caler : a ≈ 1 pour la cuisine.
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(300);
  await page.locator(`${B} [data-cal=appliquer][data-nom="Cuisinier"]`).click();await attendre(400);
  assert.equal(await page.locator(`${B} [data-cal-application="Cuisinier"] [data-cal=annuler-application]`).count(),1);
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(300);
  await page.locator(`${B} [data-cal=caler]`).click();await attendre(300);
  const b2=await bilan();
  const rapport2=C.caler(R.comparer(b2,R.controler(R.lireReel([{nom:'reel.csv',lignes:T.lireCsv(reelCsv)}]),(await reglages()).decisions),(await reglages()).correspondance));
  const c2=rapport2.lignes.find(l=>l.nom==='Cuisinier'),a2=c2.retenu.modele==='x-a'?c2.retenu.parametres.a:c2.candidats.find(x=>x.modele==='x-a').parametres.a.tous;
  assert.ok(Math.abs(a2-1)<0.02,'a = '+a2);
  assert.equal(await page.locator(`${B} [data-cal-rapport="Cuisinier"] [data-cal-retenu]`).innerText(),c2.retenu.nom);
  assert.equal(await page.locator(`${B} [data-cal-degradee]`).count(),0,'aucune autre ligne ne se dégrade');
  await page.locator(`${B} [data-cal=garder]`).click();await attendre(300);
  assert.equal(await page.locator(`${B} [data-cal-refaire]`).count(),0);

  // 5. Les exports : la correspondance en JSON (avec les décisions), la comparaison en Excel.
  const json=JSON.parse(fs.readFileSync(await telecharger(()=>page.locator(`${B} [data-cal=exporter-correspondance]`).click()),'utf8'));
  assert.deepEqual(json.lignes,(await reglages()).correspondance.lignes);
  assert.deepEqual(json.decisions.reintegres,[complets[3].date+'|Cuisinier']);
  const classeur=await T.lireClasseur(new Uint8Array(fs.readFileSync(await telecharger(()=>page.locator(`${B} [data-cal=exporter]`).click()))));
  assert.deepEqual(classeur.map(f=>f.nom),['Lisez-moi','Réel','Comparaison','Calage']);
  const calage=classeur.find(f=>f.nom==='Calage').lignes;
  // La feuille « Calage » : le dernier calage, celui d'après le facteur appliqué.
  assert.ok(calage.some(l=>l[0]==='Cuisinier'&&l[2]==='retenu'&&l[3]===c2.retenu.nom));
  assert.ok(calage.some(l=>l[0]==='Cuisinier'&&l[2]==='référence, une semaine laissée de côté'&&l[3]==='moteur'&&l[l.length-1]===c2.references.moteur.erreurs.parSemaine[0].semaine));

  // 6. La sauvegarde ne garde que des réglages : pas une heure réelle (la politique : des modèles ; l'application : le barème d'avant).
  r=await reglages();
  assert.deepEqual(Object.keys(r).sort(),['applications','correspondance','decisions','politique']);
  assert.doesNotMatch(JSON.stringify(r),/heures|titulaires":(?!7)/);
  // « Tout sauvegarder » l'emporte : la partie « calage sur le réel », les mêmes réglages.
  await nav.aller(page,'u-sauvegarde');
  const sv=JSON.parse(fs.readFileSync(await telecharger(()=>page.locator('#sauvegarde-export').click()),'utf8'));
  assert.deepEqual(sv.contenu[CLE],r);
  assert.ok(!JSON.stringify(sv.contenu[CLE]).includes(reelCsv.split('\n')[1].split(';')[2]+';'),'pas une heure du réel');
  await page.reload();await attendre(600);
  // Le programme importé reste en mémoire, comme le réel : on le réimporte.
  await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier('vols-dates.csv',CSV));
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');await attendre(150);
  await nav.aller(page,'j-periode');await attendre();await nav.reelEtCalage(page);
  assert.deepEqual((await reglages()).correspondance.lignes.map(l=>l.nom),['Cuisinier','Agent'],'la correspondance reste');
  assert.match(await page.locator(`${B} .pc-etat`).innerText(),/Aucun réel importé/,'les heures réelles, non');
  assert.equal(await page.locator(`${B} [data-cal-ligne]`).count(),2);
  // La politique reste, et son facteur appliqué, qu'on peut encore annuler ; sans période à jour, pas de prévu de chaque jour.
  assert.equal(await page.locator(`${B} .pc-politique`).count(),1);
  assert.equal(await page.locator(`${B} [data-cal=annuler-application]`).count(),1);
  assert.equal(await page.locator(`${B} tr[data-cal-prevu]`).count(),0);

  // 7 (e). Les vacations longues : l'encadrement de la cuisine, 2 personnes présentes 10 h pour 7 h 30 au contrat ;
  //    une équipe de cuisine avec une présence au contrat. La période compte leurs heures sup d'office.
  await nav.aller(page,'mu-services');await page.locator('#mu-services [data-mu-choisir=cuisine]').click();await attendre();
  if(!(await page.locator('#mu-services [data-mu-section=avance]').evaluate(d=>d.open)))await page.locator('#mu-services [data-mu-section=avance] > summary').click();await attendre();
  const enc=page.locator('#mu-services [data-mu-encadrement=cuisine]');
  await enc.fill('2');await enc.press('Tab');await attendre();
  for(const [quoi,v] of [['presence','10:00'],['contrat','07:30']]){
    const x=page.locator(`#mu-services [data-mu-encadrement-${quoi}=cuisine]`);await x.fill(v);await x.press('Tab');await attendre();
  }
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.encadrement.cuisine),{personnes:2,presence:600,presenceContrat:450});
  // Une présence illisible : refusée sous le champ, qui reprend sa valeur ; l'autre champ se règle encore.
  const presenceEnc=page.locator('#mu-services [data-mu-encadrement-presence=cuisine]');
  await presenceEnc.fill('tard');await presenceEnc.press('Tab');await attendre();
  assert.equal(await presenceEnc.inputValue(),'10:00','le champ reprend sa valeur');
  assert.match(await page.locator('#mu-services .mu-encadrement-horaires + .champ-erreur').innerText(),/^Une présence s’écrit HH:MM ou en minutes/,'le refus, sous le champ');
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.encadrement.cuisine),{personnes:2,presence:600,presenceContrat:450},'rien ne change');
  const equipeCuisine=await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.service==='cuisine'&&a.type==='manuel').id);
  // La présence au contrat d'une équipe : dans « Plus de réglages » de sa ligne.
  // (La fiche de l'équipe s'ouvre d'un clic sur sa ligne du tableau « Ses équipes » — évolution 22 b.)
  await nav.equipe(page,equipeCuisine);
  const plus=page.locator(`#mu-services article.mu-equipe[data-at="${equipeCuisine}"] details.mu-plus`);
  if(!(await plus.evaluate(d=>d.open)))await plus.locator('> summary').click();await attendre();
  const contrat=page.locator(`[data-at="${equipeCuisine}"] [data-at-champ=presence-contrat]`).first();
  await contrat.fill('tard');await contrat.press('Tab');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).presenceContrat,equipeCuisine),undefined,'une heure illisible est refusée');
  await page.locator(`[data-at="${equipeCuisine}"] [data-at-champ=presence-contrat]`).first().fill('06:00');
  await page.locator(`[data-at="${equipeCuisine}"] [data-at-champ=presence-contrat]`).first().press('Tab');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).presenceContrat,equipeCuisine),360);
  await nav.aller(page,'j-periode');await attendre();await nav.reelEtCalage(page);
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(300);
  const b3=await bilan(),w3=b3.joursTravail.find(w=>w.complet&&w.services.cuisine);
  assert.equal(w3.services.cuisine.heuresSupOfficeEncadrement,2*150,'5 h d’office par jour pour l’encadrement');
  assert.ok(w3.services.cuisine.heuresSupOffice>0,'l’équipe aussi');
  await page.locator('#periode-mesure').selectOption('heuresSupOfficeEncadrement');await attendre(100);
  // La colonne de la cuisine : à sa place dans l'ordre des chemins (correction 17 b), après la colonne « Unité » (correction 17 d).
  const iCuisine=1+(await page.evaluate(()=>OrlyPeriodeVue.servicesOrdonnes(Sim.periode.resultat.bilan,Sim.periode.a.ordre).map(s=>s.id))).indexOf('cuisine');
  // Une seule écriture du temps (évolution 15 d) : 300 minutes × personnes s'écrivent « 5 h 00 ».
  assert.equal((await page.locator(`#journee-periode tr[data-pv-jour="${w3.date}"] td`).allInnerTexts())[iCuisine],'5 h 00');
  const x3=await T.lireClasseur(new Uint8Array(fs.readFileSync(await telecharger(()=>nav.exporterPeriode(page)))));
  assert.ok(x3.find(f=>f.nom==='Période').lignes[0].includes('Heures sup d’office de l’encadrement (min × pers.)'));
  assert.ok(x3.find(f=>f.nom==='Équipes').lignes[0].includes('Heures sup d’office (min × pers.)'));

  // 8 (f). Le rejeu : un planning fictif, la cuisine froide chaque jour de vols, une nuit qui passe minuit.
  const datesVols=[...new Set(VOLS.map(v=>v.date))];
  const planningCsv='date;service;equipe;debut;fin;personnes;jour\n'+datesVols.flatMap((d,i)=>[d+';Cuisine froide;Cuisine froide nuit;20:00;04:00;'+(2+i%2)+';-1',
    d+';CUISINE FROIDE;cuisine froide equipage;21:00;05:00;1;-1']).join('\n')+'\n';
  await page.locator(`${B} button[data-cal=choisir][data-pour=calage-planning]`).count();
  await page.locator('#calage-planning').setInputFiles(fichier('planning-faux.csv','date;service;equipe;debut;fin;personnes\n'+datesVols[0]+';Cuisine froide;Inconnue;20:00;04:00;2\n'));await attendre(300);
  assert.match(await page.locator(`${B} [data-cal-erreur-planning]`).innerText(),/^Planning refusé — ligne 2 : équipe inconnue « Inconnue »/);
  await page.locator('#calage-planning').setInputFiles(fichier('planning-fictif.csv',planningCsv));await attendre(300);
  assert.match(await page.locator(`${B} .pc-rejeu`).innerText(),new RegExp('planning-fictif\\.csv : '+2*datesVols.length+' lignes, '+datesVols.length+' jours de vols'));
  // « Rejouer » : la progression, puis le rejeu ; ses équipes sont celles du planning.
  await page.locator(`${B} [data-cal=rejouer]`).click();
  assert.equal(await page.locator(`${B} [data-cal-progression]`).count(),1,'la progression paraît');
  await page.waitForFunction(()=>Sim.calage.rejeu&&!Sim.calage.calcul,null,{timeout:120000});await attendre(200);
  const nuit=await page.evaluate(d=>Sim.calage.rejeu.resultat.journees.find(j=>j.date===d).extrait.equipes.find(e=>e.id==='cu1'),datesVols[1]);
  assert.deepEqual([nuit.personnes,nuit.debutPoste,nuit.finPresence-nuit.debutPoste],[3,20*60-1440,480],'20:00 → 04:00 la veille, 3 personnes');
  assert.match(await page.locator(`${B} [data-cal-rejeu]`).innerText(),/Importez le réel pour comparer le rejeu/);
  // Le réel, de nouveau : la comparaison du rejeu, celle du module.
  await page.locator('#calage-reel').setInputFiles(fichier('reel-fictif.csv',reelCsv));await attendre(400);
  const bRejeu=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calage.rejeu.resultat.bilan)));
  const cRejeu=R.comparer(bRejeu,R.controler(R.lireReel([{nom:'reel.csv',lignes:T.lireCsv(reelCsv)}]),(await reglages()).decisions),(await reglages()).correspondance,{rejeu:true});
  const lc=cRejeu.lignes.find(l=>l.nom==='Cuisinier');
  assert.equal(await page.locator(`${B} [data-cal-rejeu-ligne="Cuisinier"] [data-cal-rejeu-mae]`).innerText(),fr(lc.rejeu.heuresSupp.mae));
  assert.match(await page.locator(`${B} [data-cal-rejeu-nuits]`).innerText(),/Toute l’unité : (aucune nuit de plonge ouverte|nuits de plonge ouvertes)/);
  // « Caler le travail » : Annuler l'arrête ; relancé, il va au bout.
  await page.locator(`${B} [data-cal=caler-travail]`).click();
  await page.locator(`${B} [data-cal=annuler-calcul]`).click();await attendre(200);
  assert.deepEqual(await page.evaluate(()=>[Sim.calage.calcul,Sim.calage.travail]),[null,null],'annulé : rien');
  await page.locator(`${B} [data-cal=caler-travail]`).click();
  await page.waitForFunction(()=>Sim.calage.travail&&!Sim.calage.calcul,null,{timeout:300000});await attendre(200);
  const travail=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calage.travail)));
  assert.deepEqual(travail.lignes.map(l=>l.nom),['Cuisinier'],'les lignes de services seulement');
  const lt=travail.lignes[0];
  if(lt.cale)assert.equal(await page.locator(`${B} [data-cal-travail="Cuisinier"] [data-cal-facteur]`).innerText(),'× '+fr(lt.facteur));
  else assert.match(await page.locator(`${B} [data-cal-travail="Cuisinier"]`).innerText(),/pas de calage du travail/);
  // Un facteur de travail accepté (posé ici, le réel fictif n'en donne pas) : « Appliquer au barème », puis « Annuler ».
  const avantTravail2=await etatTravail();
  await page.evaluate(()=>{const t=Sim.calage.travail,l=t.lignes[0];
    t.lignes=[{...l,cale:true,accepte:true,facteur:1.1,raison:undefined,regles:{},essais:[],semaines:[],mois:[],erreur:0,erreurMoteur:0,jours:28,validation:'semaines',services:['cuisine']}];Sim.calage.rendre();});
  await attendre(200);
  await page.locator(`${B} [data-cal=appliquer-travail][data-nom="Cuisinier"]`).click();await attendre(400);
  const apresTravail=await etatTravail();
  for(const [c,v] of Object.entries(avantTravail2.complet.cuisine))assert.equal(apresTravail.bareme.cuisine[c],Math.round(v*1.1*100)/100,'travail × 1,1, '+c);
  assert.match(await page.locator(`${B} [data-cal-application="Cuisinier"]`).last().innerText(),/travail × 1,1 aux temps par vol \(calage du travail\)/);
  assert.equal((await reglages()).applications.at(-1).source,'travail');
  const iTravail=(await reglages()).applications.length-1;
  await page.locator(`${B} [data-cal=annuler-application][data-i="${iTravail}"]`).click();await attendre(400);
  assert.deepEqual(await etatTravail(),avantTravail2,'Annuler : le barème d’avant');
  // Le barème a bougé entre-temps (sa version) : le calage du travail est à refaire, il ne s'applique plus tel quel.
  assert.equal(await page.locator(`${B} [data-cal-travail-refaire]`).count(),1);
  assert.equal(await page.locator(`${B} [data-cal=appliquer-travail]`).count(),0);
  assert.equal(await page.evaluate(()=>Sim.calage.travail.lignes[0].applique),undefined,'annulé : plus « appliqué »');
  // Le classeur du calage : un rejeu à jour dans la Comparaison ; un calage du travail à refaire n'y va pas.
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(300);
  assert.equal(await page.locator(`${B} [data-cal-rejeu-relancer]`).count(),1,'le rejeu est à relancer');
  await page.locator(`${B} [data-cal=rejouer]`).click();
  await page.waitForFunction(()=>!Sim.calage.calcul&&Sim.calage.rejeu&&Sim.calage.rejeu.cle===Sim.calage.cleDuRejeu(),null,{timeout:120000});await attendre(200);
  const x4=await T.lireClasseur(new Uint8Array(fs.readFileSync(await telecharger(()=>page.locator(`${B} [data-cal=exporter]`).click()))));
  assert.ok(x4.find(f=>f.nom==='Comparaison').lignes.some(l=>l[2]==='rejeu : heures supp du jour'));
  const cal4=x4.find(f=>f.nom==='Calage');
  assert.ok(!cal4||!cal4.lignes.some(l=>l[2]==='calage du travail'),'à refaire : pas dans le classeur');

  // Correction 12 : un réel où l'agent manque trois jours de suite. Ces jours sortent de sa ligne (pas un zéro), avec leur raison,
  // et du total de l'unité ; l'anomalie les regroupe en une période, sans rien écarter.
  const trous=complets.slice(6,9).map(w=>w.date);
  const reelTrous=reelCsv.split('\n').filter(l=>!trous.some(d=>l.startsWith(d+';Agent;'))).join('\n');
  await page.locator('#calage-reel').setInputFiles(fichier('reel-trous.csv',reelTrous));await attendre(400);
  const agent=page.locator(`${B} [data-cal-comparaison="Agent"] [data-cal-sans-reel]`);
  assert.match(await agent.locator('summary').innerText(),/^Jours sans réel \(3\)/);
  assert.match(await agent.textContent(),/rôle Agent sans ligne ce jour-là/);
  assert.match(await page.locator(`${B} [data-cal-comparaison="Toute l’unité"] [data-cal-sans-reel] summary`).innerText(),/^Jours retirés du total \(3\)/);
  assert.match(await page.locator(`${B} [data-cal-signal="role-absent"]`).innerText(),
    new RegExp('^Agent : absent du '+trous[0].slice(8,10)+'/'+trous[0].slice(5,7)+' au '+trous[2].slice(8,10)+'/'+trous[2].slice(5,7)+' \\(3 jours\\)'));
  const cTrous=R.comparer(await bilan(),R.controler(R.lireReel([{nom:'reel.csv',lignes:T.lireCsv(reelTrous)}]),(await reglages()).decisions),(await reglages()).correspondance);
  assert.equal(await page.locator(`${B} [data-cal-comparaison="Toute l’unité"] [data-cal-mae]`).innerText(),fr(cTrous.unite.periode.mae));
  assert.deepEqual(cTrous.unite.joursRetires.map(w=>w.date),trous);

  // Le planning reste en mémoire : la sauvegarde ne le garde pas.
  assert.doesNotMatch(JSON.stringify(await reglages()),/planning|Cuisine froide nuit/);

  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('calage-browser : ok');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
