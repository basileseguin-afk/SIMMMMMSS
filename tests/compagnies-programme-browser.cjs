/* Retouche 40.1 (b) — « En faire ma liste » se fait sur le programme de l'unité (version 1), à 1 366 × 768.
 *   1. Une sauvegarde d'avant, sans liste, restaurée : le programme chargé est celui d'exemple. Le point de « Contrôles »
 *      ne propose pas le geste ; il dit « Les compagnies de cette unité viennent encore des vols. Importez d'abord votre
 *      programme : votre liste se fera sur vos vols. », et son bouton « Programme des vols » y mène.
 *   2. Un programme daté fictif importé : le point propose « En faire ma liste », et compte comme « Commandes ».
 *   3. Une compagnie des vols sans commande (des retours seulement) : le point le dit (« 6 compagnies dans les vols, dont
 *      5 avec des commandes. ») ; la liste faite la garde.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const DEBUT='2031-03-03',JOURS=4;
const CSV=F.volsDatesCsv(JOURS,DEBUT);
/** Le même programme, plus une compagnie fictive qui n'a que des retours : elle est dans les vols, sans commande. */
const CSV_RETOURS=CSV+Array.from({length:JOURS},(_,i)=>new Date(Date.UTC(2031,2,3+i)).toISOString().slice(0,10)+',LO900,LOIN,PETIT,RET,,09:30,0,0,100,0,0').join('\n')+'\n';

const POINT='#mu-pas [data-ct-niveau=information] .ct-point';
/** Le point de la liste dans « Contrôles » : son titre, sa phrase, ses boutons qui mènent ailleurs et ses gestes. */
const lePoint=async page=>{
  await nav.aller(page,'mu-pas');await page.waitForTimeout(250);
  const p=page.locator(POINT,{hasText:'viennent encore des vols'});
  assert.equal(await p.count(),1,'un point, en information');
  return {titre:(await p.locator('b').textContent()).trim(),detail:await p.locator('.ct-corps span').count()?(await p.locator('.ct-corps span').textContent()).trim():'',
    aller:await p.locator('[data-ct-aller]').evaluateAll(bs=>bs.map(b=>b.textContent.trim())),
    gestes:await p.locator('[data-ct-action]').evaluateAll(bs=>bs.map(b=>[b.dataset.ctAction,b.textContent.trim()])),locator:p};
};
/** Ce que compte « Commandes » : « N commandes · M compagnies » → M. */
const compagniesDeCommandes=async page=>{
  await nav.aller(page,'mu-commandes');await page.waitForTimeout(250);
  const t=(await page.locator('#mu-commandes .co-compte').textContent()).trim(),m=t.match(/(\d+) compagnies?$/);
  assert.ok(m,t);return +m[1];
};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-programme-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());

  /* 1. Une sauvegarde d'avant, restaurée : le programme d'exemple est chargé. */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'mu-pas');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.unite);await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'une unité d’avant n’a pas de liste');
  assert.match(await page.locator('#source-label').textContent(),/^Jeu de démonstration/,'le programme d’exemple');
  const exemple=await lePoint(page);
  assert.equal(exemple.titre,'Les compagnies de cette unité viennent encore des vols.');
  assert.equal(exemple.detail,'Importez d’abord votre programme : votre liste se fera sur vos vols.');
  assert.deepEqual(exemple.gestes,[],'pas de geste : la liste se ferait sur les compagnies de l’exemple');
  assert.deepEqual(exemple.aller,['Programme des vols →'],'un bouton, « Programme des vols »');
  await exemple.locator.locator('[data-ct-aller]').click();await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'v-programme','il mène à « Programme des vols »');

  /* 2. Un programme daté fictif importé : le geste, et le nombre de « Commandes ». */
  await F.importerVols(page,nav,fichier,'vols-dates.csv',CSV);
  const importe=await lePoint(page);
  const m=importe.titre.match(/^Les compagnies de cette unité viennent encore des vols : (\d+) trouvées?\.$/);
  assert.ok(m,importe.titre);
  assert.equal(importe.detail,'','toutes ont des commandes : rien de plus à dire');
  assert.deepEqual(importe.gestes,[['faire-liste','En faire ma liste']],'le geste, comme avant');
  assert.deepEqual(importe.aller,[]);
  assert.equal(+m[1],await compagniesDeCommandes(page),'le point compte comme « Commandes »');
  assert.equal(+m[1],5);

  /* 3. Une compagnie des vols sans commande : le point le dit. */
  await F.importerVols(page,nav,fichier,'vols-retours.csv',CSV_RETOURS);
  const retours=await lePoint(page);
  assert.equal(retours.titre,'Les compagnies de cette unité viennent encore des vols : 5 trouvées.','il compte comme « Commandes »');
  assert.equal(retours.detail,'6 compagnies dans les vols, dont 5 avec des commandes.');
  assert.equal(await compagniesDeCommandes(page),5);
  await nav.aller(page,'mu-pas');await page.waitForTimeout(200);
  await retours.locator.locator('[data-ct-action=faire-liste]').click();await page.waitForTimeout(500);
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.compagnies.map(c=>c.nom)),['EST','LOIN','NORD','OUEST','SUD','ZEN'],'la liste garde la compagnie sans commande');
  assert.match(await page.locator('.notifs .notif').filter({hasText:'Votre liste des compagnies est faite'}).textContent(),/6 compagnies, 17 commandes\./);
  assert.equal(await compagniesDeCommandes(page),6,'« Commandes » la montre, avec sa liste');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('compagnies-programme-browser : ok — sur le programme d’exemple, pas de geste : « Importez d’abord votre programme », un bouton vers « Programme des vols » ; sur un programme daté importé, « En faire ma liste », et le nombre de « Commandes » ; une compagnie sans commande se dit à part');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
