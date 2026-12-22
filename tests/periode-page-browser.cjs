/* Évolution 15 (d) — la page Période (v1), sur l'unité fictive de la référence
 * de non-régression et deux programmes datés fictifs ; depuis l'évolution 39,
 * la page en quatre vues :
 *   — la rangée « Unité » de « Par service » : chaque jour (la bulle de sa
 *     petite courbe), le total des services, celui du module, pour chaque
 *     mesure (avant : la colonne « Unité » du tableau) ;
 *   — la courbe de la vue d'ensemble : un point par jour, creux pour un jour
 *     incomplet ; la bulle (souris, flèches) ;
 *   — les personnes en moyenne par jour seulement, les heures en total et en
 *     moyenne (« Par service », sur la période ou un mois) ; pas de choix du
 *     mois quand la période tient dans un mois ;
 *   — les jours complets comptés d'abord, l'incomplet expliqué ;
 *   — aucune durée en minutes au-delà de 60, pas d'heures décimales, ni dans
 *     les vues ni dans le détail d'un jour (ouvert depuis « Jour par jour ») ;
 *   — le réel des mois passés (évolution 32) : sans calage utilisé, il n'a
 *     plus de trait dans « Période » (évolution 39 f : il va à « Avant et
 *     après calage ») ; le réel d'un jour, celui du module ;
 *   — les rôles et services (la correspondance) proposent 7,5 h / 7 h quand
 *     rien n'est réglé ; un réglage enregistré ne change pas.
 * Le tableau d'avant défilait sur le côté (sa première colonne restait) :
 * « Jour par jour » tient en sept colonnes au plus, sans défilement sur le
 * côté (tests/periode-jours-browser.cjs).
 * Données fictives ; aucune capture d'écran ici (voir l'évolution 15 e). */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs');
const PE=require('../moteur/periode.js'),T=require('../tableur.js'),MA=require('../mois-appris.js'),AF=require('./apprentissage-fictif.cjs');
const REF=require('./non-regression.attendu.json');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

const S=REF.scenarios.find(s=>s.nom==='unite-vol');
const hh=t=>(t==null?'':String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
const LIGNE=v=>[v.id,v.cie,v.avion,v.sens,v.sens==='DEP'?hh(v.std):'',v.sens==='RET'?hh(v.sta):'',v.bc,v.pc,v.yc,v.crew,v.spml].join(',');
const TETE='date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
/** Un programme daté fictif : les vols de l'unité fictive chaque jour, un départ de moins un jour sur trois. */
const programme=(debut,fin)=>TETE+'\n'+PE.joursEntre(debut,fin).flatMap((d,i)=>S.args.vols.filter(v=>!(i%3===1&&v.id==='NO101')).map(v=>d+','+LIGNE(v))).join('\n')+'\n';
const tropDeMinutes=t=>[...String(t).matchAll(/(\d[\d   ]*) ?min\b/g)].map(m=>+m[1].replace(/\D/g,'')).filter(v=>v>=60);

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-periode-page15-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const importer=async(nom,texte)=>{await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier(nom,texte));
   await page.waitForFunction(n=>document.getElementById('source-label').textContent===n,nom);await attendre(150);};
 const simuler=async()=>{await nav.aller(page,'j-periode');await page.locator('#journee-periode [data-pv=lancer]').click();
   await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(300);};
 const vue=async k=>{await page.locator(`#journee-periode .pv-vues [data-pv="vue"][data-vue="${k}"]`).click();await attendre(150);};
 const mesure=async id=>{await vue('services');await page.locator('#periode-mesure').selectOption(id);await attendre(150);};
 const caption=()=>page.locator('#pv-periode .pv-services caption').innerText();
 /** La bulle d'un cadre (une courbe, une petite courbe), ou '' : elle est cachée. */
 const bulleDe=cadre=>page.locator(cadre).evaluate(c=>{const b=c.querySelector(':scope > .pvg-bulle');return b&&!b.hidden?b.textContent.replace(/\s+/g,' ').trim():'';});
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.evaluate(()=>localStorage.clear());await page.reload();await attendre(500);
  // La correspondance, rien de réglé : 7,5 h par ETP titulaire, 7 h par ETP intérimaire ; rien n'est enregistré.
  const bases=()=>page.evaluate(()=>Sim.calagePage.reglages().correspondance.bases.defaut);
  assert.deepEqual(await bases(),{titulaires:7.5,interim:7});
  assert.equal(await page.evaluate(()=>localStorage.getItem('ory-calage-v1')),null,'une proposition ne s’enregistre pas');
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(S.sauvegarde)));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await attendre(600);
  await importer('vols-deux-mois.csv',programme('2026-10-25','2026-11-13'));
  await simuler();

  // 1. Les jours complets d'abord ; l'incomplet expliqué une seule fois, en une phrase (correction 17 d), derrière « ? »
  // (évolution 29 d ; avant, sous la ligne d'état).
  const b=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.periode.resultat.bilan)));
  const complets=b.joursTravail.filter(w=>w.complet).length,incomplets=b.joursTravail.length-complets;
  assert.ok(complets>1&&incomplets>1);
  assert.match(await page.locator('#journee-periode .pv-etat').innerText(),new RegExp(complets+' jours complets, '+incomplets+' incomplets\\.$'));
  assert.equal(await page.locator('#journee-periode .pv-explique').count(),0,'pas sous la ligne d’état');
  await page.locator('#journee-periode [data-pv="panneau"][data-genre="aide"]').click();await attendre(150);
  assert.match(await page.locator('#pv-panneau .pv-p-bloc').filter({hasText:'Les jours incomplets'}).locator('.pv-p-texte').innerText(),/^Un jour incomplet manque des vols d’un jour voisin, hors de la période : il est montré, mais sort des totaux et des moyennes\.$/);
  await page.locator('#pv-panneau [data-pv="fermer"]').click();await attendre(150);
  // Sur la page Période, la bande du haut ne redit pas « Période simulée : … » (correction 18 c) : sa carte la donne, une fois.
  // Évolution 44 (a) : la barre n'est plus du tout sur « Période ».
  assert.equal(await page.locator('#periode-bandeau').isVisible(),false,'« Période » : pas de barre « Journée de vols »');

  // 2. La rangée « Unité » de « Par service » (avant : la colonne « Unité ») : chaque jour, sa petite courbe le dit dans sa
  //    bulle (« Début », puis la flèche droite) ; c'est le total des services, celui du module, pour chaque mesure.
  for(const id of ['personnes','charge','heuresSup','hommeMinutes','picAuTravail','occupation']){
   await mesure(id);
   const r=await page.evaluate(id=>{
    const b=Sim.periode.resultat.bilan,m=OrlyPeriodeVue.MESURES.find(x=>x.id===id),J=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
    const court=d=>J[new Date(d+'T12:00:00Z').getUTCDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7);
    const attendu=b.joursTravail.map(w=>{const v=OrlyPeriodeVue.valeurUnite(m,[w]);return court(w.date)+' : '+(typeof v==='number'&&Number.isFinite(v)?m.ecrire(v):'—')+(w.complet?'':' (jour incomplet, hors des totaux)');});
    // Une mesure qui s'additionne : la somme des services, à la main.
    const somme=m.jour?null:b.joursTravail.map(w=>Object.values(w.services).reduce((n,s)=>n+(s[m.id]||0),0)-OrlyPeriodeVue.valeurUnite(m,[w]));
    return {attendu:attendu.map(t=>t.replace(/\s+/g,' ')),somme};
   },id);
   const cadre='#pv-periode .pv-mini[data-service=""]',lu=[];
   await page.locator(cadre).focus();
   for(let i=0;i<r.attendu.length;i++){await page.keyboard.press(i?'ArrowRight':'Home');lu.push(await bulleDe(cadre));}
   assert.deepEqual(lu,r.attendu,id+' : la rangée Unité, jour par jour');
   if(r.somme)assert.ok(r.somme.every(d=>Math.abs(d)<1e-9),id+' : la somme des services');
   await page.evaluate(()=>document.activeElement.blur());
  }

  // 3. La courbe de la vue d'ensemble : un point par jour de travail, creux pour un jour incomplet ; la bulle à la souris et
  //    aux flèches.
  await vue('ensemble');
  const courbe=page.locator('#pv-periode svg.pvg-personnes'),cadreCourbe='#pv-periode .pvg-cadre[data-graphique="ensemble"]';
  assert.equal(await courbe.count(),1);
  assert.equal(await page.locator('#pv-periode svg.pvg-personnes circle.pvg-point:not(.pvc-incomplet)').count(),complets);
  assert.equal(await page.locator('#pv-periode svg.pvg-personnes circle.pvg-point.pvc-incomplet').count(),incomplets);
  assert.match(await courbe.getAttribute('aria-label'),/^Personnes de l’unité, jour par jour/);
  const boite=await courbe.boundingBox();
  await page.mouse.move(boite.x+boite.width-30,boite.y+boite.height/2);await attendre(100);
  const J=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],court=d=>J[new Date(d+'T12:00:00Z').getUTCDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7);
  const derniere=b.joursTravail[b.joursTravail.length-1].date;
  assert.match(await bulleDe(cadreCourbe),new RegExp('^'+court(derniere)+' : (\\d+ personnes?|—)'));
  await page.mouse.move(1,1);await page.locator(cadreCourbe).focus();await page.keyboard.press('End');await page.keyboard.press('ArrowLeft');await attendre(100);
  const avant=b.joursTravail[b.joursTravail.length-2].date;
  assert.match(await bulleDe(cadreCourbe),new RegExp('^'+court(avant)+' : '));
  await page.evaluate(()=>document.activeElement.blur());

  // 4. « Par service » (avant : les lignes de cumul) : pour les personnes, la moyenne par jour seule ; pour les heures, le
  //    total et la moyenne ; sur la période ou sur un mois (le choix « Mois »).
  await mesure('personnes');
  assert.deepEqual(await page.locator('#pv-mois-service option').allInnerTexts(),['Toute la période','octobre 2026','novembre 2026']);
  assert.match(await caption(),new RegExp('^La période : '+complets+' jours complets ;'));
  const unite=page.locator('#pv-periode .pv-services tr.pv-unite');
  assert.equal(await unite.locator('[data-col="moyenne"]').innerText(),(Math.round(b.periode.moyenne.personnes)+0).toLocaleString('fr-FR'),'la moyenne des personnes par jour');
  assert.equal(await unite.locator('[data-col="total"]').count(),0,'des personnes : pas de total');
  await page.locator('#pv-mois-service').selectOption('2026-11');await attendre(150);
  const nov=b.joursTravail.filter(w=>w.complet&&w.date.startsWith('2026-11')).length;
  assert.match(await caption(),new RegExp('^Novembre 2026 : '+nov+' jours? complets? ;'));
  await page.locator('#periode-mesure').selectOption('hommeMinutes');await attendre(150);
  assert.deepEqual(await page.locator('#pv-periode .pv-services thead th').allInnerTexts(),['Service','Jour par jour','Moyenne par jour','Total','Jour le plus chargé','Heures sup\nindicatif','Commandes en retard']);
  assert.match(await unite.locator('[data-col="total"]').innerText(),/^\d[\d\s]* h$/,'des homme-heures en heures entières');
  await page.locator('#pv-mois-service').selectOption('');await attendre(150);

  // 5. Une seule écriture du temps : jamais plus de 59 minutes, jamais d'heures décimales ; le détail d'un jour aussi (dans son
  // panneau, à côté, ouvert depuis « Jour par jour » : évolution 29 d, 39 e).
  await vue('jours');
  await page.locator('#pv-periode tr[data-pv-jour] th').nth(5).click();await attendre(150);
  assert.equal(await page.locator('#pv-panneau .pv-equipes').isVisible(),true,'le détail du jour, à côté');
  {const t=await page.locator('#journee-periode').innerText();
   assert.deepEqual(tropDeMinutes(t),[],'Jour par jour : une durée de plus d’une heure s’écrit en heures');
   assert.doesNotMatch(t,/\d,\d+ h\b/,'Jour par jour : pas d’heures décimales');}
  for(const id of ['heuresSup','retardMax','hommeMinutes']){
   await mesure(id);
   for(const k of ['services','ensemble']){
    await vue(k);
    const t=await page.locator('#journee-periode').innerText();
    assert.deepEqual(tropDeMinutes(t),[],id+', '+k+' : une durée de plus d’une heure s’écrit en heures');
    assert.doesNotMatch(t,/\d,\d+ h\b/,id+', '+k+' : pas d’heures décimales');
   }
  }
  await vue('jours');
  assert.equal(await page.locator('#pv-panneau').isVisible(),true,'le détail reste ouvert d’une vue à l’autre');
  await page.locator('#pv-periode tr[data-pv-jour] th').nth(5).click();await attendre(150);
  assert.equal(await page.locator('#pv-panneau').isHidden(),true,'la même ligne le referme');

  // 6. Le réel des mois passés (évolution 32 ; avant, importé dans « Réel et calage ») : un groupe de rôles (« Rôles et
  //    services » de la page Calage) couvre tous les services ; six jours complets ont leurs heures dans les mois passés (le
  //    classeur standard, sa feuille « Heures » seule). Sans calage utilisé, « Période » ne le trace plus (évolution 39 f :
  //    il va à « Avant et après calage », avec le calage utilisé) ; le réel d'un jour reste celui du module.
  const services=await page.evaluate(()=>Sim.calagePage.services().map(s=>s.id));
  await page.evaluate(s=>Sim.calagePage.changerReglages('',x=>{x.correspondance.lignes.push({nom:'Toute l’unité',roles:['Secteur fictif / Agent fictif'],services:s});}),services);
  const jours=b.joursTravail.filter(w=>w.complet).slice(0,6).map(w=>w.date);
  const lu=MA.lireClasseur([{nom:'Heures',lignes:[AF.ENTETES,...jours.map((d,i)=>[d,'Secteur fictif','Agent fictif',60+i*7.5,14,0,0])]}],{fichier:'heures-fictives.xlsx',importeLe:'2026-12-01T08:00:00.000Z'});
  await page.evaluate(e=>{localStorage.setItem('ory-apprentissage-v1',JSON.stringify(e));Sim.calagePage.a.changement();},MA.ajouterA(MA.vide(),lu).entree);await attendre(300);
  assert.deepEqual(await bases(),{titulaires:7.5,interim:7},'la proposition, enregistrée avec les rôles et services');
  assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('ory-calage-v1'))).correspondance.bases.defaut,{titulaires:7.5,interim:7});
  const r0=await page.evaluate(()=>Sim.calagePage.reelDeLUnite(Sim.periode.resultat.bilan)[0]);
  assert.equal(r0.date,jours[0]);assert.ok(Math.abs(r0.reel-(60/7.5+14/7))<1e-9,'le réel du jour : 60 h ÷ 7,5 + 14 h ÷ 7');
  await vue('ensemble');
  assert.equal(await page.locator('#pv-periode .pvc-reel').count(),0,'la vue d’ensemble ne trace pas le réel');
  await vue('calage');
  assert.match(await page.locator('#pv-periode [data-pv-aucun]').innerText(),/^Aucun calage utilisé\./,'sans calage utilisé, « Avant et après calage » le dit');

  // 7. Un réglage enregistré ne change pas : 7 h et 7 h, gardés, restent après rechargement.
  await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem('ory-calage-v1'));r.correspondance.bases.defaut={titulaires:7,interim:7};localStorage.setItem('ory-calage-v1',JSON.stringify(r));});
  await page.reload();await attendre(600);
  assert.deepEqual(await bases(),{titulaires:7,interim:7});

  // 8. Une période dans un seul mois : pas de choix du mois ; les totaux et les moyennes de la période.
  await importer('vols-un-mois.csv',programme('2026-11-02','2026-11-08'));
  await simuler();
  await mesure('personnes');
  assert.equal(await page.locator('#pv-mois-service').count(),0,'un mois : pas de choix du mois');
  assert.match(await caption(),/^La période : \d+ jours? complets? ;/);
  await mesure('heuresSup');
  assert.equal(await page.locator('#pv-periode .pv-services tr.pv-unite [data-col="total"]').count(),1,'des heures : le total de la période');

  assert.deepEqual(errors,[],errors.join(' | '));
  console.log('periode-page-browser : ok — rangée Unité jour par jour, courbe, moyennes des personnes et totaux des heures, pas de choix du mois dans un mois, jours complets d’abord, durées en heures, réel du module, bases des rôles et services.');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})();
