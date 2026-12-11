/* Retouche 40.1 (b), puis retouche 42.1 (g) — « En faire ma liste » se fait sur les réglages (version 1), à 1 366 × 768.
 *   1. Une sauvegarde d'avant, sans liste, restaurée : le programme chargé est celui d'exemple. Le point de « Contrôles »
 *      propose le geste : « Votre liste des compagnies n’est pas encore faite : 5 compagnies trouvées dans vos réglages. »,
 *      sans bouton vers « Programme des vols » (avant la retouche 42.1 : « Importez d'abord votre programme », sans geste).
 *   2. Un programme daté fictif importé : le même point, le même nombre (les compagnies du programme sont celles des
 *      réglages).
 *   3. Une compagnie des vols sans commande (des retours seulement) : le point la compte, sans parler des vols ; la liste
 *      faite la garde.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const DEBUT='2031-03-03',JOURS=4;
const CSV=F.volsDatesCsv(JOURS,DEBUT);
/** Le même programme, plus une compagnie fictive qui n'a que des retours : elle est dans les vols, sans commande. */
const CSV_RETOURS=CSV+Array.from({length:JOURS},(_,i)=>new Date(Date.UTC(2031,2,3+i)).toISOString().slice(0,10)+',LO900,LOIN,PETIT,RET,,09:30,0,0,100,0,0').join('\n')+'\n';

const POINT='#mu-pas [data-ct-niveau=information] .ct-point';
/** Le point de la liste dans « Contrôles » : son titre, sa phrase, ses boutons qui mènent ailleurs et ses gestes. */
const lePoint=async page=>{
  await nav.aller(page,'mu-pas');await page.waitForTimeout(250);
  const p=page.locator(POINT,{hasText:'Votre liste des compagnies'});
  assert.equal(await p.count(),1,'un point, en information');
  // Évolution 43 (b) : à l'écran, le constat ; le texte d'avant (le nombre de compagnies trouvées), dans son panneau.
  const pan=await nav.panneauControle(page,p);
  return {constat:(await p.locator('b').textContent()).trim(),titre:pan.objets.join(' | '),detail:await p.locator('.ct-corps span').count()?(await p.locator('.ct-corps span').textContent()).trim():'',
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
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});await VolsExemple.charger(ctx);
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());

  /* 1. Une sauvegarde d'avant, restaurée : le programme d'exemple est chargé. */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'mu-pas');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.unite);await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'une unité d’avant n’a pas de liste');
  assert.match(await page.locator('#source-label').textContent(),/^Vols d’exemple/,'le programme d’exemple');
  const exemple=await lePoint(page);
  const TITRE=n=>'Votre liste des compagnies n’est pas encore faite : '+n+' compagnies trouvées dans vos réglages.';
  assert.equal(exemple.constat,'Votre liste des compagnies n’est pas encore faite.');
  assert.equal(exemple.titre,TITRE(5));
  assert.equal(exemple.detail,'','il ne parle plus des vols');
  assert.deepEqual(exemple.gestes,[['faire-liste','En faire ma liste']],'le geste, sur le programme d’exemple aussi');
  assert.deepEqual(exemple.aller,[],'plus de bouton vers « Programme des vols »');

  /* 2. Un programme daté fictif importé : le même point. */
  await F.importerVols(page,nav,fichier,'vols-dates.csv',CSV);
  const importe=await lePoint(page);
  assert.equal(importe.titre,TITRE(5));
  assert.deepEqual(importe.gestes,[['faire-liste','En faire ma liste']]);
  assert.equal(await compagniesDeCommandes(page),5,'les compagnies du programme sont celles des réglages');

  /* 3. Une compagnie des vols sans commande : le point la compte ; la liste faite la garde. */
  await F.importerVols(page,nav,fichier,'vols-retours.csv',CSV_RETOURS);
  const retours=await lePoint(page);
  assert.equal(retours.titre,TITRE(6),'LOIN, du programme importé, y entrera');
  assert.equal(retours.detail,'');
  assert.equal(await compagniesDeCommandes(page),5,'« Commandes », sans liste, compte les compagnies des commandes');
  await nav.aller(page,'mu-pas');await page.waitForTimeout(200);
  await retours.locator.locator('[data-ct-action=faire-liste]').click();await page.waitForTimeout(500);
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.compagnies.map(c=>c.nom)),['EST','LOIN','NORD','OUEST','SUD','ZEN'],'la liste garde la compagnie sans commande');
  assert.match(await page.locator('.notifs .notif').filter({hasText:'Votre liste des compagnies est faite'}).textContent(),/6 compagnies, 17 commandes\. Le résultat ne change pas\./);
  assert.equal(await compagniesDeCommandes(page),6,'« Commandes » la montre, avec sa liste');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('compagnies-programme-browser : ok — sur le programme d’exemple comme sur un programme daté importé, « En faire ma liste » et « N compagnies trouvées dans vos réglages » ; une compagnie des vols sans commande y est comptée, et la liste la garde');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
