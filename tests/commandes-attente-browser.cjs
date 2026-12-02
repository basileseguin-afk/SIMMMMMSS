/* Évolution 27 (d) — « Commandes » dans la page (v1), à 1 366 × 768.
 *   1. Retouche 42.1 (g) : une sauvegarde d'avant la liste des compagnies, restaurée sur le programme d'exemple :
 *      « + Ajouter une compagnie » est là, et le panneau d'une compagnie a ses gestes ; le message « Importez d'abord votre
 *      programme » (évolution 27 d) n'existe plus. Ouvrir un panneau ne fait pas la liste.
 *   2. Après l'import d'un programme daté fictif : « Comme une autre compagnie » propose la compagnie qui a le plus de
 *      commandes (à égalité, la première dans l'ordre alphabétique).
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const M='#mu-commandes';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-attente-'));
 const erreurs=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});await VolsExemple.charger(page);
  page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const commandes=async()=>{await nav.aller(page,'mu-commandes');await attendre(300);};

  /* ---- 1. une unité sans liste, sur le programme d'exemple ---------------------------------------------------------- */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'mu-commandes');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre();
  assert.match(await page.evaluate(()=>document.getElementById('source-label').textContent),/^Vols d’exemple/,'le programme d’exemple');
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'une unité sans liste');
  await commandes();
  assert.equal(await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).count(),1,'« + Ajouter une compagnie »');
  assert.equal(await page.locator(`${M} .co-attente`).count(),0,'aucun message n’attend l’import');
  assert.equal((await page.locator(M).innerText()).includes('Importez d’abord'),false);
  assert.equal(await page.evaluate(()=>'ATTENDRE_LE_PROGRAMME' in OrlyCompagnies),false);
  // Le panneau d'une compagnie : son nom, ses classes, ses commandes, « Retirer », sa couleur.
  const cie=await page.locator(`${M} [data-co-ouvrir]`).first().getAttribute('data-co-ouvrir');
  await page.locator(`${M} [data-co-ouvrir="${cie}"]`).click();await attendre(300);
  assert.equal(await page.locator(`${M} [data-co-panneau="compagnie"]`).count(),1);
  for(const geste of ['[data-co-champ="renommer"]','[data-co-classe="YC"]','[data-co-champ="type-cie"]','[data-co-action="retirer"]','.co-couleur'])
    assert.ok(await page.locator(`${M} [data-co-panneau="compagnie"] ${geste}`).count()>=1,'le panneau : '+geste);
  await page.locator(`${M} [data-co-action="fermer"]`).click();await attendre(300);
  // Le panneau d'ajout s'ouvre ; l'ouvrir ne fait pas la liste.
  await page.evaluate(()=>Sim.commandes.ouvrirAjout());await attendre(300);
  assert.equal(await page.locator(`${M} [data-co-panneau="ajout"]`).count(),1);
  await page.locator(`${M} [data-co-panneau="ajout"] [data-co-action="annuler"]`).click();await attendre(300);
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'la liste n’est pas faite');

  /* ---- 2. après l'import d'un programme daté fictif ---------------------------------------------------------------- */
  const fichier=(nom,t)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,t);return f;};
  await F.importerVols(page,nav,fichier,'vols-dates.csv',F.volsDatesCsv(2,'2031-03-03'));
  await commandes();
  assert.equal(await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).count(),1,'le bouton, toujours');
  await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).click();await attendre(300);
  // Le modèle proposé : la compagnie qui a le plus de commandes ; à égalité, la première dans l'ordre alphabétique.
  const attendu=await page.evaluate(()=>{const noms=Sim.commandes.noms(),n=x=>Sim.commandes.a.classesDe(x).length;
    return {noms:noms.map(x=>[x,n(x)]),choix:noms.slice().sort((a,b)=>n(b)-n(a)||(a>b)-(a<b))[0]};});
  assert.ok(attendu.noms.length>=3,'plusieurs compagnies : '+JSON.stringify(attendu.noms));
  assert.notEqual(attendu.choix,attendu.noms[0][0],'pas la première de la liste : '+JSON.stringify(attendu.noms));
  assert.equal(await page.locator(`${M} select[data-co-champ="modele"]`).inputValue(),attendu.choix);
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('commandes-attente-browser : ok — sans liste, sur le programme d’exemple : « + Ajouter une compagnie » et les gestes du panneau d’une compagnie, aucun message n’attend l’import ; après l’import, le modèle proposé est la compagnie qui a le plus de commandes');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
