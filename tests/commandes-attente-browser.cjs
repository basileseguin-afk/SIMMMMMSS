/* Évolution 27 (d) — « Commandes » dans la page (v1), à 1 366 × 768.
 *   1. Une sauvegarde d'avant la liste des compagnies, restaurée sur le programme d'exemple : pas de « + Ajouter une
 *      compagnie », le message de « Contrôles » (le même texte) avec son bouton, qui mène à « Programme des vols » ; le
 *      panneau d'une compagnie n'a aucun geste qui ferait la liste ; la liste n'est pas faite.
 *   2. Après l'import d'un programme daté fictif : le bouton revient ; « Comme une autre compagnie » propose la
 *      compagnie qui a le plus de commandes (à égalité, la première dans l'ordre alphabétique).
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const M='#mu-commandes';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-attente-'));
 const erreurs=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const commandes=async()=>{await nav.aller(page,'mu-commandes');await attendre(300);};

  /* ---- 1. une unité sans liste, sur le programme d'exemple ---------------------------------------------------------- */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'mu-commandes');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre();
  assert.match(await page.evaluate(()=>document.getElementById('source-label').textContent),/^Jeu de démonstration/,'le programme d’exemple');
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'une unité sans liste');
  await commandes();
  assert.equal(await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).count(),0,'pas de « + Ajouter une compagnie »');
  const texte=await page.locator(`${M} .co-attente p`).innerText();
  const M27=await page.evaluate(()=>OrlyCompagnies.ATTENDRE_LE_PROGRAMME);
  assert.equal(texte,M27.titre+' '+M27.detail,'le message');
  // Le même texte que le point de « Contrôles ».
  const point=await page.evaluate(()=>Sim.problemes.liste.find(p=>p.cle==='liste'));
  assert.deepEqual([point.titre,point.detail,point.page,point.bouton],[M27.titre,M27.detail,'v-programme','Programme des vols'],'le point de « Contrôles » dit la même chose');
  assert.equal(await page.locator(`${M} .btn-play`).count(),1,'un seul bouton plein');
  // Le panneau d'une compagnie : ni nom, ni classes, ni commandes fixes, ni « Retirer » ; le message, sa couleur.
  const cie=await page.locator(`${M} [data-co-ouvrir]`).first().getAttribute('data-co-ouvrir');
  await page.locator(`${M} [data-co-ouvrir="${cie}"]`).click();await attendre(300);
  assert.equal(await page.locator(`${M} [data-co-panneau="compagnie"]`).count(),1);
  assert.equal(await page.locator(`${M} [data-co-champ="renommer"], ${M} [data-co-classe], ${M} [data-co-champ="type-cie"], ${M} [data-co-action="retirer"]`).count(),0,'aucun geste qui ferait la liste');
  assert.equal(await page.locator(`${M} .co-attente`).count(),1,'le message, une fois');
  assert.equal(await page.locator(`${M} .co-couleur`).count(),1,'sa couleur reste');
  // Un geste demandé quand même (le lien « ajout » d'une autre page) : rien ne s'ouvre, la liste n'est pas faite.
  await page.evaluate(()=>Sim.commandes.ouvrirAjout());await attendre(300);
  assert.equal(await page.locator(`${M} [data-co-panneau="ajout"]`).count(),0);
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'la liste n’est pas faite');
  assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.dataset.page),'v-programme','le clavier sur le bouton du message');
  // Le bouton mène à « Programme des vols ».
  await page.locator(`${M} .co-attente [data-page="v-programme"]`).click();await attendre(400);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'v-programme');

  /* ---- 2. après l'import d'un programme daté fictif ---------------------------------------------------------------- */
  const fichier=(nom,t)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,t);return f;};
  await F.importerVols(page,nav,fichier,'vols-dates.csv',F.volsDatesCsv(2,'2031-03-03'));
  await commandes();
  assert.equal(await page.locator(`${M} .co-attente`).count(),0,'le message part');
  assert.equal(await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).count(),1,'le bouton revient');
  await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).click();await attendre(300);
  // Le modèle proposé : la compagnie qui a le plus de commandes ; à égalité, la première dans l'ordre alphabétique.
  const attendu=await page.evaluate(()=>{const noms=Sim.commandes.noms(),n=x=>Sim.commandes.a.classesDe(x).length;
    return {noms:noms.map(x=>[x,n(x)]),choix:noms.slice().sort((a,b)=>n(b)-n(a)||(a>b)-(a<b))[0]};});
  assert.ok(attendu.noms.length>=3,'plusieurs compagnies : '+JSON.stringify(attendu.noms));
  assert.notEqual(attendu.choix,attendu.noms[0][0],'pas la première de la liste : '+JSON.stringify(attendu.noms));
  assert.equal(await page.locator(`${M} select[data-co-champ="modele"]`).inputValue(),attendu.choix);
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('commandes-attente-browser : ok — sans liste, sur le programme d’exemple : le message de « Contrôles » à la place de l’ajout et des gestes qui feraient la liste, son bouton mène à « Programme des vols » ; après l’import, le bouton revient ; le modèle proposé est la compagnie qui a le plus de commandes');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
