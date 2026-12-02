/* Run with Playwright installed; optional CHROMIUM_EXECUTABLE_PATH for a system browser. */
const assert=require('node:assert/strict');
const nav=require('./nav.cjs');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});await VolsExemple.charger(page);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const file=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
 const click=s=>page.locator(s).click();
 const setRange=(s,v)=>page.locator(s).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v);
 try {
  await page.goto(file);
  // Évolution 14 (a) : les chiffres de l'heure rejouée sont une bande au-dessus du plan, jamais « — ».
  assert.doesNotMatch(await page.locator('#plan-bande-texte').textContent(),/—/);
  assert.equal(await page.locator('#source-count').textContent(),'12 départs · 6 retours');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await nav.vue(page,'reglages');
  // Les commandes de lecture ne vivent plus que dans la vue qu'elles pilotent :
  // ailleurs, un gros bouton « Lancer » invitait à lancer ce qu'on ne regardait pas.
  assert.equal(await page.locator('#btn-play').isVisible(),false,'pas de « Lancer » sur les réglages');
  assert.equal(await page.locator('#plan-bande').isVisible(),false,'ni les chiffres de la journée rejouée');
  await nav.vue(page,'plan');
  assert.equal(await page.locator('#btn-play').isVisible(),true);
  // Rien n'est décrit : il n'y a pas de journée à relire, et le bouton le dit
  // plutôt que de lancer une lecture vide.
  assert.equal(await page.locator('#btn-play').isDisabled(),true);
  assert.match(await page.locator('#run-state').textContent(),/Rien à relire/);
  // Les réglages ne se verrouillent plus : la journée se recalcule à chaque frappe.
  // Le délai de chargement est un réglage ; les départs, un résultat.
  await nav.aller(page,'rg-simulation');
  assert.equal(await page.locator('#loadDelay').isVisible(),true);
  assert.equal(await page.locator('#loadDelay').isDisabled(),false);
  await nav.aller(page,'v-departs');assert.equal(await page.locator('#flight-rows tr').count(),12);
  await page.locator('#flight-search').fill('NO-MATCH');assert.match(await page.locator('#flight-rows').textContent(),/Aucun départ/);
  await page.locator('#flight-search').fill('');
  await nav.vue(page,'plan');await page.locator('#zone-picker').selectOption('prepa');assert.match(await page.locator('#goulot-info').textContent(),/Montage/);
  await click('#btn-edit');assert.equal(await page.locator('#btn-play').isVisible(),false,'pas de lecture pendant l’édition du plan');
  await page.locator('[data-action=select][data-zone=cuisine]').click();
  await page.locator('#pe-x').fill('1910');await page.locator('#pe-x').press('Tab');
  await click('#pe-convert');await click('#edit-done');
  const geom=await page.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.getItem('orly-plan-v3')).zones.map(z=>[z.id,z])));
  assert.equal(geom.cuisine.x,1910);assert.equal(geom.cuisine.approx,true);assert.equal(geom.cuisine.pts.length,4);
  await page.reload();assert.equal(await page.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.getItem('orly-plan-v3')).zones.map(z=>[z.id,z])).cuisine.x),1910);
  await nav.vue(page,'vols');
  await page.locator('#imp-vols').setInputFiles({name:'invalid.csv',mimeType:'text/csv',buffer:Buffer.from('FlightId,Qty\n1,100')});
  await page.waitForFunction(()=>document.getElementById('import-report').classList.contains('error'));
  assert.match(await page.locator('#source-count').textContent(),/12 départs/);
  const header='vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC\n';
  await page.locator('#imp-vols').setInputFiles({name:'test.csv',mimeType:'text/csv',buffer:Buffer.from(header+'<img src=x>,TX,A350,DEP,05:00,,1,2,100')});
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='test.csv');
  await nav.vue(page,'vols');assert.equal(await page.locator('#flight-rows img').count(),0);assert.match(await page.locator('#flight-rows').textContent(),/<img src=x>/);
  // Personne ne fabrique ce vol : le tableau le dit, sans inventer de retard.
  assert.match(await page.locator('#flight-rows').textContent(),/Commandes sans équipe/);
  // Un atelier qui ouvre à 06:00 pour un départ de 05:00 : la classe sort, en retard.
  await nav.vue(page,'ateliers');
  // (Évolution 22 b : l'équipe s'ajoute dans la fiche de son service, « Services et équipes » ; sa fiche s'ouvre.)
  const at=await nav.ajouterEquipe(page,'prepa');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).service,at),'prepa');
  // Le vol emporte BC, PC et YC : l'atelier fabrique les trois.
  for(const c of ['TX/BC','TX/PC','TX/YC']){
    const fiche=await nav.reglagesEquipe(page,at);
    await page.locator(`${fiche} [data-at-champ=lot-nouveau]`).first().selectOption(c);await page.waitForTimeout(250);
  }
  await nav.vue(page,'plan');
  assert.equal(await page.locator('#btn-play').isDisabled(),false,'une journée existe : on peut la relire');
  await setRange('#vitesse','120');
  await click('#btn-play');await page.waitForFunction(()=>document.getElementById('run-state').textContent==='Fin de journée',{},{timeout:20000});
  // En fin de journée : les trois commandes sont prêtes, aucune à l'heure ; sorties, elles ne sont plus « en retard à cette heure ».
  const bande=await page.locator('#plan-bande-texte').textContent();
  assert.match(bande,/commandes prêtes jusqu’ici : 3 sur 3, dont 3 en retard/);
  assert.doesNotMatch(bande,/en retard à cette heure/,'sortie, elle n’est plus « en retard à venir »');
  // Le panneau de droite résume la journée entière et nomme qui attend.
  // Évolution 29 (a) : la Synthèse montre quatre chiffres ; ses phrases, ses comptes et ses exceptions sont dans « Tout le détail ».
  await nav.aller(page,'j-chiffres');
  const vols=page.locator('#bilan-journee .sy-chiffre[data-chiffre=vols]');
  assert.equal(await vols.locator('dt').textContent(),'Vols chargés à l’heure');
  assert.equal(await vols.locator('.sy-chiffre-v').textContent(),'—','le handling ne suit aucun vol de cette journée');
  assert.equal(await vols.locator('.sy-chiffre-p').textContent(),'3 commandes en retard','sous le chiffre, les commandes en retard');
  await nav.toutLeDetail(page);
  const bilan=await page.locator('#sy-panneau').textContent();
  // Évolution 15 (b) : la Synthèse répond d'abord « combien de personnes » ; ses comptes et ses exceptions suivent.
  // Évolution 15 (c) : un compteur dit son périmètre (les commandes de repas).
  assert.match(bilan,/Commandes de repas à l’heure0 sur 3/);assert.match(bilan,/Ce qui part en retard/);
  assert.match(await page.locator('#sy-panneau .sy-tete').textContent(),/^Il faut \d+ personnes?, /,'les phrases en tête (évolution 15 b)');
  await nav.aller(page,'j-plan');
  await page.locator('#zone-picker').selectOption('prepa');
  assert.match(await page.locator('#goulot-info').textContent(),/TX · Économie/,'le service choisi liste ce qu’il prépare, en clair');
  await page.locator('#zone-picker').selectOption('');
  await nav.vue(page,'vols');
  const ligneVol=await page.locator('#flight-rows').textContent();
  assert.match(ligneVol,/Prêt en retard/);
  // Comparer deux essais : un onglet de « La journée ».
  await nav.vue(page,'plan');await nav.aller(page,'j-comparer');
  await click('#snap-a');assert.match(await page.locator('#compare').textContent(),/Commandes prêtes à l’heure/);
  const downloaded=page.waitForEvent('download');await nav.exporterJournee(page);const download=await downloaded;   // (évolution 22 e : dans « Fichiers »)
  const result=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(result.modele,'ateliers');
  assert.ok(result.departs[0].retard>0,'le retard du départ est exporté');
  assert.ok(result.instant,'l’instant relu est exporté');
  assert.ok(result.journal.some(l=>l.service==='prepa'),'le journal des lots est exporté');
  // Revenir aux vols d'exemple (évolution 30 b) : retirer les vols importés, puis charger les vols d'exemple — deux gestes
  // que ↶ défait, sans question.
  await nav.vue(page,'vols');await nav.aller(page,'v-programme');await click('#vols-retirer');await click('#vols-exemple');
  await nav.vue(page,'plan');await nav.aller(page,'j-plan');
  await page.evaluate(()=>{localStorage.removeItem('orly-zones');localStorage.removeItem('orly-plan-v3');});await page.reload();
  // Le thème clair par défaut ; le sombre en option (refonte du 08/10, au pied
  // de la barre latérale). Le site vise les écrans de bureau (1 024 px et plus).
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme||'clair'),'clair','le clair par défaut');
  assert.equal(await page.locator('#btn-theme').count(),1,'le sombre en option');
  await page.setViewportSize({width:1024,height:700});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await nav.vue(page,'vols');assert.equal(await page.locator('#flight-rows tr').count(),12);
  assert.deepEqual(errors,[]);
  console.log('Browser smoke passed: navigation, replay controls, editor persistence, CSV rejection/import, escaping, overdue completion, snapshots, export, narrow desktop layout.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
