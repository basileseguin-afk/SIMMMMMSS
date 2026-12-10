/* Évolution 32, seconde moitié (e) — « Période » lit le calage utilisé ; la reprise du calage d'avant. Sur l'unité fictive
 * de l'évolution 17 et un classeur standard d'apprentissage fictif de trois mois (tests/calage-17-fictif.cjs,
 * tests/apprentissage-fictif.cjs), à 1 366 × 768 :
 *   1. sans calage gardé : plus de « Réel et calage » ; sous le résumé, « Aucun calage : le calcul tel quel → », qui mène
 *      à la page Calage ; pas de réel (évolution 39 f : « Avant et après calage » dit « Aucun calage utilisé. »), rien de
 *      calé dans la Synthèse ;
 *   2. des mois passés et un calage appris, gardé et utilisé (la page Calage) : « Calage utilisé : <nom> → » ; la courbe
 *      « Avant et après » (évolution 39 f) montre le réel des jours simulés qui ont des heures dans les mois passés, ceux du module ; l'effectif prévu de
 *      « Période » (et de son classeur) et celui de la Synthèse sont ceux du module, avec la politique et les rôles et
 *      services du calage ;
 *   3. un temps par vol changé : la ligne dit « à refaire » ;
 *   4. la reprise : une politique gardée dans « ory-calage-v1 » devient, à l'ouverture, un calage gardé, utilisé et à
 *      refaire ; elle quitte « ory-calage-v1 » (la correspondance et les décisions restent) ; la notification le dit une
 *      fois ; supprimé, le calage repris ne revient pas ;
 *   5. une sauvegarde d'avant, avec une politique, restaurée : la même reprise ;
 *   6. la page tient le budget de la règle 8 dans les trois états de la ligne.
 * Tout est inventé : unité, vols, secteurs, rôles, heures. Aucune capture d'écran. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs'),L=require('./lire-charte.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js'),R=require('../moteur/reel.js'),C=require('../moteur/calage-periode.js');
const MA=require('../mois-appris.js'),CP=require('../calage-page.js');
const F=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const CLE_REGLAGES='ory-calage-v1',CLE_CALAGES='ory-calages-v1',CLE_MOIS='ory-apprentissage-v1';
const net=s=>String(s||'').replace(/\s+/g,' ').trim();
const r2=x=>Math.round(x*100)/100;

/** Le classeur fictif : les vols de l'unité fictive et des heures qui suivent son travail simulé. */
function classeur(dossier){
  const pret=CO.preparerSauvegarde(F.sauvegarde(),F.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;
  const f=path.join(dossier,'classeur-fictif.xlsx');
  fs.writeFileSync(f,Buffer.from(T.ecrireClasseur([{nom:'Vols',lignes:T.lireCsv(F.volsCsv())},{nom:'Heures',lignes:AF.heuresDuBilan(bilan)}])));
  return f;
}

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-periode-calage-'));
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  page.on('pageerror',e=>erreurs.push(e.message));
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  const lire=cle=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),cle);
  const notifs=()=>page.locator('#notifs .notif:not(.sort)').allInnerTexts().then(t=>net(t.join(' | ')));
  const ligne=async()=>({etat:await page.locator('#pv-periode [data-pv-calage]').getAttribute('data-pv-calage'),texte:net(await page.locator('#pv-periode [data-pv-calage]').innerText())});
  const restaurer=async sauvegarde=>{
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(fichier('sauvegarde-fictive.json',JSON.stringify(sauvegarde)));
    const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await nav.pret(page);
  };
  const simuler=async()=>{
    await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier('vols-dates.csv',F.volsCsv()));
    await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');
    await nav.aller(page,'j-periode');
    await page.locator('#journee-periode [data-pv=lancer]').click();
    await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:180000});
  };
  // Le budget de la règle 8, hors les colonnes : le tableau a une colonne par service, et l'unité de l'évolution 17 en a dix
  // (tests/periode-charte-browser.cjs mesure les colonnes sur les unités de la charte).
  const budget=async U=>{const m=await L.mesurer(page,'j-periode'),{colonnes,...ecart}=m.ecart;assert.deepEqual(ecart,{},L.dire(U,m));};

  /* ---- 1. sans calage gardé : « Aucun calage », rien d'autre ne change ---- */
  await page.goto(URL_V1);await nav.pret(page);
  await page.evaluate(()=>localStorage.clear());await nav.recharger(page);
  await restaurer(F.sauvegarde());
  await page.evaluate(([k,c])=>localStorage.setItem(k,JSON.stringify({correspondance:c,decisions:{}})),[CLE_REGLAGES,AF.CORRESPONDANCE]);
  await nav.recharger(page);
  await simuler();
  assert.equal(await page.locator('#journee-periode [data-genre="reel"],#pv-reel').count(),0,'plus de « Réel et calage »');
  assert.deepEqual(await ligne(),{etat:'aucun',texte:'Aucun calage : le calcul tel quel →'});
  const vueCalage=async()=>{await page.locator('#pv-periode .pv-vues [data-pv="vue"][data-vue="calage"]').click();await page.waitForTimeout(150);};
  await vueCalage();
  assert.equal(net(await page.locator('#pv-periode [data-pv-aucun]').innerText()),'Aucun calage utilisé. Calage →','« Avant et après calage » : aucun calage utilisé');
  assert.equal(await page.locator('#journee-periode .pvc-reel').count(),0,'sans mois passés, pas de réel');
  await budget('Période, aucun calage');
  await page.locator('#pv-periode [data-pv-calage] [data-pv="calage"]').click();
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'rg-calage','le lien mène à la page Calage');
  await nav.aller(page,'j-chiffres');
  assert.equal(net(await page.locator('#bilan-cale').innerText()),'','la Synthèse : rien de calé');

  /* ---- 2. des mois passés, un calage appris et utilisé ---- */
  await nav.aller(page,'rg-calage');
  await page.locator('#rg-calage [data-ca-action="ajouter"]').click();
  await page.locator('#ca-fichier').setInputFiles(classeur(dossier));
  await page.locator('#rg-calage [data-ca-action="ajouter-mois"]').click();
  await page.locator('#rg-calage [data-ca-action="nouveau"]').click();
  await page.waitForSelector('#rg-calage [data-ca-action="garder"]',{timeout:120000});
  await page.locator('#rg-calage [data-ca-action="garder"]').click();
  const garde=await lire(CLE_CALAGES),calage=garde.calages[0];
  assert.equal(garde.utilise,calage.id,'gardé, utilisé');
  await nav.aller(page,'j-periode');
  // RETOUCHE 51.1 (b) : l'en-tête dit aussi ce que vaut le calage, avec les mots de la liste des calages de « Calage ».
  assert.deepEqual(await ligne(),{etat:'utilise',texte:'Calage utilisé : '+calage.nom+' → '+(CP.tientLesSeuils(calage.verdict)?'tient les seuils':'ne tient pas les seuils')});
  await budget('Période, un calage utilisé');
  // La courbe : le réel des jours simulés qui ont des heures dans les mois passés, celui du module.
  const bilan=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.periode.resultat.bilan)));
  const entree=await lire(CLE_MOIS),reglages=R.validerReglages(await lire(CLE_REGLAGES));
  const services=await page.evaluate(()=>Sim.calagePage.services().map(s=>s.id));
  const reel=R.comparer(bilan,R.controler(MA.luDesMois(entree.mois),reglages.decisions),reglages.correspondance,{services}).unite.jours;
  assert.ok(reel.length>=50,reel.length+' jours de réel');
  await vueCalage();
  assert.equal(await page.locator('#journee-periode .pvc-reel').count(),1,'le trait du réel');
  assert.equal(await page.locator('#journee-periode .pvc-reel-point').count(),reel.length,'un point par jour qui a des heures');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.reelDeLUnite(Sim.periode.resultat.bilan)))),JSON.parse(JSON.stringify(reel)));
  assert.ok((await page.locator('#journee-periode .pvg-l-reel').innerText()).trim()==='réel des mois passés','la légende dit le réel des mois passés');
  // L'effectif prévu de « Période » : celui du module, avec la politique et les rôles et services du calage.
  const prevu=C.prevuDesJours(calage.politique,calage.correspondance,bilan.joursTravail,R.simuleDe);
  assert.ok(prevu.lignes.length===3&&prevu.unite.length===bilan.joursTravail.length,'le prévu des trois groupes, chaque jour');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.prevuDesJours(Sim.periode.resultat.bilan.joursTravail)))),JSON.parse(JSON.stringify(prevu)));
  // … et celui de son classeur : la feuille « Période », « Toute l'unité (prévu calé) », jour par jour.
  const [d]=await Promise.all([page.waitForEvent('download'),nav.exporterPeriode(page)]);
  const xlsx=path.join(dossier,'periode.xlsx');await d.saveAs(xlsx);
  const feuille=(await T.lireClasseur(new Uint8Array(fs.readFileSync(xlsx)))).find(f=>f.nom==='Période').lignes;
  const k=feuille[0].indexOf('Prévu calé (ETP)'),rangs=feuille.filter(l=>l[7]==='Toute l’unité (prévu calé)');
  assert.ok(k>0&&rangs.length===bilan.joursTravail.length,'une rangée « prévu calé » par jour de travail');
  assert.deepEqual(rangs.map(l=>Number(l[k])),prevu.unite.map(j=>r2(j.prevu)),'le prévu du classeur, celui du module');
  // La Synthèse d'une journée : le prévu calé de la journée affichée, celui du module.
  await nav.aller(page,'j-chiffres');await nav.toutLeDetail(page);
  const jour=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.a.journee())));
  const prevuJour=C.prevuDesJours(calage.politique,calage.correspondance,[jour],R.simuleDe);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.prevuDuJour()))),JSON.parse(JSON.stringify(prevuJour)));
  const fr=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:2});
  const cases=await page.locator('#bilan-cale tr[data-cal-jour-ligne="Toute l’unité"] td').allInnerTexts();
  assert.equal(net(cases[1]),fr(Math.round(prevuJour.unite[0].prevu*100)/100),'la Synthèse : le prévu de l’unité');

  /* ---- 3. un temps par vol changé : « à refaire » ---- */
  const tempsAvant=await page.evaluate(()=>{const b=Sim.reglages.etat.bareme.cuisine,k=Object.keys(b)[0],v=b[k];Sim.reglages.changer(()=>{b[k]=v*1.1;},'Un temps par vol fictif changé.');return v;});
  await nav.aller(page,'j-periode');
  assert.deepEqual(await ligne(),{etat:'a-refaire',texte:'Calage utilisé : '+calage.nom+' → à refaire'});
  // La période relancée (« À relancer », une phrase d'avant, ne compte pas ici) : la page tient son budget.
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:180000});
  assert.equal((await ligne()).etat,'a-refaire');
  await budget('Période, un calage à refaire');
  await page.evaluate(v=>{const b=Sim.reglages.etat.bareme.cuisine,k=Object.keys(b)[0];Sim.reglages.changer(()=>{b[k]=v;},'Le temps par vol d’avant.');},tempsAvant);
  await nav.aller(page,'rg-calage');await nav.aller(page,'j-periode');
  assert.equal((await ligne()).etat,'utilise','le temps par vol d’avant : le calage est à jour');

  /* ---- 4. la reprise, une fois ; supprimé, rien ne revient ---- */
  const ancien={correspondance:AF.CORRESPONDANCE,decisions:{},politique:calage.politique};
  await page.evaluate(([kc,kr,a])=>{localStorage.removeItem(kc);localStorage.setItem(kr,JSON.stringify(a));},[CLE_CALAGES,CLE_REGLAGES,ancien]);
  await nav.recharger(page);
  const repris=await lire(CLE_CALAGES);
  assert.equal(repris.calages.length,1,'la politique est devenue un calage gardé');
  const c=repris.calages[0];
  assert.equal(repris.utilise,c.id,'utilisé');
  assert.equal(c.signature.parties,null,'ce qu’il suppose n’est pas connu : à refaire');
  assert.deepEqual(c.politique,calage.politique);
  assert.match(c.nom,/^Calage du \d+(er)? \S+ 2026 au \d+(er)? \S+ 2026$/);
  assert.deepEqual(await lire(CLE_REGLAGES),{correspondance:AF.CORRESPONDANCE,decisions:{}},'la politique quitte « ory-calage-v1 » ; le reste y reste');
  assert.equal(await notifs(),net('Votre calage d’avant est gardé sous le nom « '+c.nom+' » : refaites-le pour avoir son verdict.'));
  await simuler();
  assert.deepEqual(await ligne(),{etat:'a-refaire',texte:'Calage utilisé : '+c.nom+' → à refaire'});
  await nav.recharger(page);
  assert.equal(await notifs(),'','une fois : rien n’est dit à la prochaine ouverture');
  assert.equal((await lire(CLE_CALAGES)).calages.length,1,'et rien n’est repris deux fois');
  assert.equal(await page.evaluate(id=>Sim.calagePage.supprimer(id),c.id),undefined);
  assert.equal(await lire(CLE_CALAGES),null,'supprimé');
  await nav.recharger(page);
  assert.equal(await lire(CLE_CALAGES),null,'supprimé, le calage repris ne revient pas');

  /* ---- 5. une sauvegarde d'avant, avec une politique, restaurée ---- */
  const avant=F.sauvegarde();avant.contenu[CLE_REGLAGES]=ancien;
  await restaurer(avant);
  const restaure=await lire(CLE_CALAGES);
  assert.equal(restaure.calages.length,1);
  assert.equal(restaure.utilise,restaure.calages[0].id);
  assert.equal(restaure.calages[0].nom,c.nom);
  assert.equal((await lire(CLE_REGLAGES)).politique,undefined,'la politique quitte « ory-calage-v1 »');
  assert.match(await notifs(),/Votre calage d’avant est gardé sous le nom « Calage du /);

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  console.log('periode-calage-browser : ok — sans calage, « Aucun calage : le calcul tel quel → » et son lien ; un calage utilisé : sa ligne, le réel des mois passés sur la courbe ('+reel.length+' jours), l’effectif prévu de la période, de son classeur et de la Synthèse, ceux du module ; « à refaire » ; la reprise, une fois, rien ne revient après la suppression ; une sauvegarde d’avant restaurée ; le budget de la page dans les trois états');
 }catch(e){console.error(e);process.exitCode=1;}
 finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})();
