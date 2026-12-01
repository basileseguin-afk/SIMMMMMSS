/* Retouche 42.1 (h) — la liste lisible à côté de la fiche d'une commande (version 1), à 1 366 × 768, sur une grande liste
 * fictive créée ici (tests/commandes-grande-liste-fictive.cjs : treize compagnies, plus de trente commandes).
 *   1. Fiche fermée : la liste a ses cinq colonnes (la compagnie, la classe, ce jour, le chemin, l'état).
 *   2. Fiche ouverte : la liste n'en garde que trois — la compagnie, la classe, et ce que vaut la commande le jour affiché
 *      (« 4 vols », « aucun vol ce jour », « fixe ») ; aucun texte de la liste n'est coupé, ni dans sa cellule, ni par le
 *      bord de la liste (elle ne défile pas de côté) ; les trois valeurs du jour y sont. La page tient le budget de la
 *      charte (règle 8, la mesure de tests/charte-budget-browser.cjs, sans exception : la fiche est une page neuve).
 *   3. Fiche refermée : de nouveau les cinq colonnes.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),G=require('./commandes-grande-liste-fictive.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const M='#mu-commandes';
/** Le budget de la règle 8 (docs/CHARTE_INTERFACE.md) ; la fiche d'une commande n'a pas d'exception. */
const BUDGET={mots:150,phrases:1,deplier:0,boutons:12,colonnes:7};
/** La mesure du test de la charte, telle quelle : sa fonction `mesurer`, lue dans son fichier (une seule mesure). */
const MESURER=(()=>{
  const s=fs.readFileSync(path.join(__dirname,'charte-budget-browser.cjs'),'utf8'),m=/\nfunction mesurer\(selZone\)\{[\s\S]*?\n\}\n/.exec(s);
  if(!m)throw new Error('charte-budget-browser.cjs : la fonction « mesurer » est introuvable');
  return m[0].trim();
})();

/** Dans la page : les en-têtes de la liste, et chaque texte de la liste qui ne se lit pas en entier (coupé dans sa cellule,
 *  ou par le bord de la liste). */
const LIRE=()=>{
  const L=document.querySelector('#mu-commandes .co-liste'),lb=L.getBoundingClientRect();
  const gauche=lb.left+L.clientLeft,droite=gauche+L.clientWidth,coupes=[];
  for(const c of L.querySelectorAll('tbody th, tbody td')){
    const b=c.getBoundingClientRect(),t=c.textContent.replace(/\s+/g,' ').trim();
    if(c.scrollWidth>c.clientWidth+1||b.left<gauche-0.5||b.right>droite+0.5)coupes.push(t+' ('+Math.round(b.left)+'–'+Math.round(b.right)+', liste '+Math.round(gauche)+'–'+Math.round(droite)+')');
    for(const e of c.querySelectorAll('*'))if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=='visible')coupes.push(t+' : '+e.className);
  }
  return {entetes:[...document.querySelectorAll('#mu-commandes .co-table thead th')].map(t=>t.textContent.trim()),coupes,
    deCote:L.scrollWidth>L.clientWidth+1,jours:[...new Set([...L.querySelectorAll('td.co-jour')].map(t=>t.textContent.trim().replace(/^\d+ vols?$/,'N vols')))].sort(),
    compagnies:L.querySelectorAll('tbody.co-groupe').length,commandes:L.querySelectorAll('tr[data-co-commande]').length,
    cadre:document.querySelector('#mu-commandes .co-cadre').className};
};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];let site=null;
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  site=await F.charger(page,nav,URL_V1,{sauvegarde:G.sauvegarde(),csv:G.volsDatesCsv(3,'2031-03-03'),pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.onglets);await attendre();
  await nav.aller(page,'mu-commandes');await attendre(300);
  if(await page.locator(`${M} [data-co-vue="liste"][aria-pressed="false"]`).count()){await page.locator(`${M} [data-co-vue="liste"]`).click();await attendre(300);}

  /* ---- 1. fiche fermée : cinq colonnes ---- */
  const ferme=await page.evaluate(LIRE);
  assert.deepEqual(ferme.entetes,['Compagnie','Classe','Ce jour','Chemin','État'],'fiche fermée : cinq colonnes');
  assert.ok(ferme.compagnies>=10&&ferme.commandes>=30,'une grande liste : '+ferme.compagnies+' compagnies, '+ferme.commandes+' commandes');
  assert.equal(ferme.cadre.includes('avec-fiche'),false);

  /* ---- 2. fiche ouverte : trois colonnes, rien de coupé, le budget tenu ---- */
  await page.locator(`${M} tr[data-co-commande="NORD/BC"] td`).first().click();await attendre(500);
  assert.equal(await page.locator(`${M} .cf[data-cf="NORD/BC"]`).count(),1,'la fiche s’ouvre');
  const ouvert=await page.evaluate(LIRE);
  assert.ok(ouvert.cadre.includes('avec-fiche'));
  assert.deepEqual(ouvert.entetes,['Compagnie','Classe','Ce jour'],'fiche ouverte : trois colonnes ; le chemin et l’état se lisent dans la fiche');
  assert.deepEqual(ouvert.jours,['N vols','aucun vol ce jour','fixe'],'les trois valeurs du jour');
  assert.equal(ouvert.deCote,false,'la liste ne défile pas de côté');
  assert.deepEqual(ouvert.coupes,[],'aucun texte de la liste coupé');
  // Chaque rangée, jusqu'en bas de la liste : elle se lit en entier quand on y descend.
  await page.locator(`${M} .co-liste`).evaluate(l=>{l.scrollTop=l.scrollHeight;});await attendre(200);
  assert.deepEqual((await page.evaluate(LIRE)).coupes,[],'en bas de la liste non plus');
  await page.locator(`${M} .co-liste`).evaluate(l=>{l.scrollTop=0;});await attendre(200);
  const r=await page.evaluate(([src,z])=>(0,eval)('('+src+')')(z),[MESURER,'#workspace']);
  const ecart=Object.fromEntries(Object.keys(BUDGET).filter(k=>r.mesures[k]>BUDGET[k]).map(k=>[k,r.mesures[k]-BUDGET[k]]));
  assert.deepEqual(ecart,{},'la page tient le budget de la charte : '+JSON.stringify(r.mesures)+' '+JSON.stringify(r.detail));
  // La fenêtre ne défile pas (règle 10).
  assert.equal(await page.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+1&&document.scrollingElement.scrollWidth<=innerWidth+1),true,'la fenêtre ne défile pas');

  /* ---- 3. fiche refermée : de nouveau cinq colonnes ---- */
  await page.locator(`${M} tr.choisie`).focus();await page.keyboard.press('Escape');await attendre(400);
  assert.equal(await page.locator(`${M} .cf`).count(),0,'la fiche se ferme');
  assert.deepEqual((await page.evaluate(LIRE)).entetes,['Compagnie','Classe','Ce jour','Chemin','État'],'fiche refermée : la liste ne change pas');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('commandes-fiche-liste-browser : ok — '+ouvert.compagnies+' compagnies, '+ouvert.commandes+' commandes : fiche ouverte, la liste a trois colonnes, lisibles en entier à 1 366 × 768, et la page tient le budget ('+JSON.stringify(r.mesures)+') ; fiche fermée, cinq colonnes');
 }finally{if(site)site.effacer();await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
