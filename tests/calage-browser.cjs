/* Banc d'essai, évolution 11 — ce qui reste de « Réel et calage », dans la page Période (v1).
 * Évolution 32 (seconde moitié) : le panneau « Réel et calage » n'est plus ; ce qu'il faisait va dans la page « Calage »
 * (l'import du réel : « Ajouter des mois » ; la correspondance : « Rôles et services » ; les anomalies, la comparaison, le
 * nuage, « Appliquer aux temps par vol », le rejeu et le facteur de travail : le détail d'un groupe d'un calage gardé ;
 * caler, garder : « Nouveau calage »). Ces parcours sont maintenant ceux de tests/calage-page-browser.cjs,
 * tests/calage-groupe-browser.cjs et tests/periode-calage-browser.cjs. Ce test garde la partie qui ne passait pas par le
 * panneau :
 *   — (e) les vacations longues : la présence et la présence au contrat de l'encadrement et d'une équipe, saisies dans la
 *     page (évolution 49 b : la présence au contrat ne se montre qu'avec une valeur, que la sauvegarde lui donne) ; une présence illisible refusée sous son champ ; les heures sup d'office dans la période et dans son classeur.
 * Unité fictive (celle de la référence de non-régression), programme daté fictif ; aucune capture d'écran. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs');
const PE=require('../moteur/periode.js'),T=require('../tableur.js');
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

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-page-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const telecharger=async fn=>{const [d]=await Promise.all([page.waitForEvent('download'),fn()]);const f=path.join(dossier,d.suggestedFilename());await d.saveAs(f);return f;};
 const bilan=()=>page.evaluate(()=>JSON.parse(JSON.stringify(Sim.periode.resultat.bilan)));
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.evaluate(()=>localStorage.clear());await page.reload();await attendre(500);
  await nav.aller(page,'u-sauvegarde');
  // Évolution 49 (b) : la présence au contrat ne se montre que si la sauvegarde lui donne une valeur — celle de l'équipe de
  // cuisine (05:00) et celle de l'encadrement de la cuisine (07:30) viennent de la sauvegarde.
  const sauvegarde=JSON.parse(JSON.stringify(S.sauvegarde)),at=sauvegarde.contenu['ory-ateliers-v1'];
  at.ateliers.find(a=>a.service==='cuisine'&&a.type==='manuel').presenceContrat=300;
  at.encadrement={...(at.encadrement||{}),cuisine:{personnes:1,presenceContrat:450}};
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(sauvegarde)));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await attendre(600);
  await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier('vols-dates.csv',CSV));
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');await attendre(150);
  // 7 (e). Les vacations longues : l'encadrement de la cuisine, 2 personnes présentes 10 h pour 7 h 30 au contrat ;
  //    une équipe de cuisine avec une présence au contrat. La période compte leurs heures sup d'office.
  await nav.aller(page,'mu-services');await page.locator('#mu-services [data-mu-choisir=cuisine]').click();await attendre();
  await nav.section(page,'avance');await attendre();   // (PROMPT 45c c : l'onglet « Réglages avancés »)
  const enc=page.locator('#mu-services [data-mu-encadrement=cuisine]');
  await enc.fill('2');await enc.press('Tab');await attendre();
  // (Évolution 49 b : sa présence suit les Réglages, une ligne ; « changer » montre son champ.)
  await page.locator('#mu-services [data-se-exception="enc-presence"]').click();await attendre();
  for(const [quoi,v] of [['presence','10:00'],['contrat','07:30']]){
    const x=page.locator(`#mu-services [data-mu-encadrement-${quoi}=cuisine]`);await x.fill(v);await x.press('Tab');await attendre();
  }
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.encadrement.cuisine),{personnes:2,presence:600,presenceContrat:450});
  // Une présence illisible : refusée sous le champ, qui reprend sa valeur ; l'autre champ se règle encore.
  const presenceEnc=page.locator('#mu-services [data-mu-encadrement-presence=cuisine]');
  await presenceEnc.fill('tard');await presenceEnc.press('Tab');await attendre();
  assert.equal(await presenceEnc.inputValue(),'10:00','le champ reprend sa valeur');
  // (Évolution 49 b : chaque champ a son étiquette, dans la boîte de l'encadrement ; le refus suit la sienne.)
  assert.match(await page.locator('#mu-services .mu-encadrement-horaires label:has([data-mu-encadrement-presence]) + .champ-erreur').innerText(),/^Une présence s’écrit HH:MM ou en minutes/,'le refus, sous le champ');
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.encadrement.cuisine),{personnes:2,presence:600,presenceContrat:450},'rien ne change');
  const equipeCuisine=await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.service==='cuisine'&&a.type==='manuel').id);
  // La présence au contrat d'une équipe : dans « Plus de réglages » de sa ligne.
  // (La fiche de l'équipe s'ouvre d'un clic sur sa ligne du tableau « Ses équipes » — évolution 22 b.)
  await nav.equipe(page,equipeCuisine);
  const plus=page.locator(`#mu-services article.mu-equipe[data-at="${equipeCuisine}"] details.mu-plus`);
  // (PROMPT 45c d : « Plus de réglages » ne se replie plus.)
  if(await plus.count()&&!(await plus.evaluate(d=>d.open)))await plus.locator('> summary').click();await attendre();
  const contrat=page.locator(`[data-at="${equipeCuisine}"] [data-at-champ=presence-contrat]`).first();
  await contrat.fill('tard');await contrat.press('Tab');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).presenceContrat,equipeCuisine),300,'une heure illisible est refusée : celle de la sauvegarde reste');
  await page.locator(`[data-at="${equipeCuisine}"] [data-at-champ=presence-contrat]`).first().fill('06:00');
  await page.locator(`[data-at="${equipeCuisine}"] [data-at-champ=presence-contrat]`).first().press('Tab');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).presenceContrat,equipeCuisine),360);
  await nav.aller(page,'j-periode');await attendre();
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(300);
  const b3=await bilan(),w3=b3.joursTravail.find(w=>w.complet&&w.services.cuisine);
  assert.equal(w3.services.cuisine.heuresSupOfficeEncadrement,2*150,'5 h d’office par jour pour l’encadrement');
  assert.ok(w3.services.cuisine.heuresSupOffice>0,'l’équipe aussi');
  // Évolution 39 : la mesure se choisit dans « Par service » ; un jour de la cuisine se lit dans la bulle de sa petite courbe.
  await page.locator('#pv-periode .pv-vues [data-pv="vue"][data-vue="services"]').click();await attendre(150);
  await page.locator('#periode-mesure').selectOption('heuresSupOfficeEncadrement');await attendre(100);
  const k3=b3.joursTravail.indexOf(w3);
  const bulle=await page.locator('#pv-periode .pv-mini[data-service="cuisine"]').evaluate((c,k)=>{c.focus();c.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));
    for(let i=0;i<k;i++)c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));const t=c.querySelector(':scope > .pvg-bulle').textContent;c.blur();return t;},k3);
  // Une seule écriture du temps (évolution 15 d) : 300 minutes × personnes s'écrivent « 5 h 00 ».
  assert.equal(bulle.replace(/^\S+ \d\d\/\d\d : /,''),'5 h 00');
  const x3=await T.lireClasseur(new Uint8Array(fs.readFileSync(await telecharger(()=>nav.exporterPeriode(page)))));
  assert.ok(x3.find(f=>f.nom==='Période').lignes[0].includes('Heures sup d’office de l’encadrement (min × pers.)'));
  assert.ok(x3.find(f=>f.nom==='Équipes').lignes[0].includes('Heures sup d’office (min × pers.)'));

  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('calage-browser : ok — les vacations longues : l’encadrement et une équipe, leurs présences saisies, une présence illisible refusée ; les heures sup d’office dans la période et son classeur');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
