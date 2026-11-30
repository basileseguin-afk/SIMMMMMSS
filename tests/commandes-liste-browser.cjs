/* Évolution 28 (a) — « Commandes » montre la liste, pas la journée (version 1), sur l'unité fictive et un programme daté
 * fictif de trois jours où EST ne vole pas le deuxième jour, à 1 366 × 768.
 *   1. Le premier jour : une rangée par classe de la liste ; « Ce jour » dit le nombre de vols de chaque commande.
 *   2. Le deuxième jour (choisi dans la barre « Journée de vols » d'une autre page) : les classes d'EST sont toujours là,
 *      « aucun vol ce jour » ; le compte de la page est le même ; l'état de chaque commande aussi.
 *   3. Ce jour-là, le panneau d'EST coche ses classes de la liste.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const JOUR2='2031-03-04';
/** Le programme daté fictif, sans les vols d'EST le deuxième jour. */
const CSV=F.volsDatesCsv(3,'2031-03-03').split('\n').filter(l=>!(l.startsWith(JOUR2+',')&&l.split(',')[2]==='EST')).join('\n');

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=ms=>page.waitForTimeout(ms);
  const site=await F.charger(page,nav,URL_V1,{csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  const lire=()=>page.evaluate(()=>({compte:document.querySelector('#mu-commandes .co-compte').textContent,
    lignes:[...document.querySelectorAll('#mu-commandes tbody.co-groupe tr[data-co-commande]')].map(t=>({id:t.dataset.coCommande,
      jour:t.querySelector('.co-jour').textContent,etat:t.querySelector('.co-etat').textContent}))}));
  const liste=await page.evaluate(()=>Sim.ateliers.compagnies.flatMap(c=>MoteurProduction.CABINES.filter(x=>c.classes.includes(x)).map(x=>c.nom+'/'+x)));

  /* 1. Le premier jour. */
  assert.equal(await page.evaluate(()=>Sim.jourVols),'2031-03-03');
  const j1=await lire();
  assert.deepEqual(j1.lignes.map(l=>l.id),liste,'une rangée par classe de la liste, dans son ordre');
  const vols1=await page.evaluate(()=>Object.fromEntries(Sim.ateliers.classes.filter(c=>c.calcul!==false).map(c=>[c.id,c.vols.length])));
  for(const l of j1.lignes)assert.equal(l.jour,vols1[l.id]?vols1[l.id]+(vols1[l.id]>1?' vols':' vol'):'aucun vol ce jour',l.id+' : ce jour');
  assert.ok(j1.lignes.filter(l=>l.id.startsWith('EST/')).every(l=>/^\d+ vols?$/.test(l.jour)),'EST vole le premier jour');

  /* 2. Le deuxième jour : EST ne vole pas. */
  await nav.aller(page,'v-programme');await attendre(200);
  await page.locator('#periode-jour').selectOption(JOUR2);await attendre(500);
  assert.equal(await page.evaluate(()=>Sim.jourVols),JOUR2);
  assert.equal(await page.evaluate(()=>Sim.ateliers.classes.some(c=>c.cie==='EST'&&c.calcul!==false)),false,'EST n’a aucune commande dans la journée');
  await nav.aller(page,'mu-commandes');await attendre(300);
  const j2=await lire();
  assert.deepEqual(j2.lignes.map(l=>l.id),liste,'les mêmes rangées : toutes les classes de la liste');
  assert.deepEqual(j2.lignes.filter(l=>l.id.startsWith('EST/')).map(l=>l.jour),['aucun vol ce jour','aucun vol ce jour'],'les classes d’EST : « aucun vol ce jour »');
  assert.equal(j2.compte,j1.compte,'le compte de la page est celui de la liste, le même d’un jour à l’autre');
  assert.deepEqual(j2.lignes.map(l=>l.etat),j1.lignes.map(l=>l.etat),'l’état de chaque commande ne dépend pas du jour');

  /* 3. Le panneau d'EST, ce jour-là : ses classes de la liste. */
  await page.locator('#mu-commandes [data-co-ouvrir="EST"]').click();await attendre(200);
  const coches=await page.$$eval('#mu-commandes .co-panneau [data-co-classe]',l=>l.filter(e=>e.checked).map(e=>e.dataset.coClasse));
  assert.deepEqual(coches,await page.evaluate(()=>Sim.ateliers.compagnies.find(c=>c.nom==='EST').classes),'le panneau coche les classes de la liste');
  assert.deepEqual(coches,['YC','CREW']);

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  await site.effacer();
  console.log('OK commandes-liste : un jour où EST ne vole pas, ses classes restent, « aucun vol ce jour » ; le compte et l’état de chaque commande ne changent pas d’un jour à l’autre ; son panneau coche ses classes de la liste');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
