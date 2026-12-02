/* Évolution 28 (c) — « Part en camion » et la ligne « Compagnies sans chargement » du handling sont un seul réglage, dans
 * la page (v1), à 1 366 × 768, sur l'unité fictive et CANTINE, « Fixe, sans vol » :
 *   1. décocher « Part en camion » (dans « Commandes ») met CANTINE sur la ligne du handling (dans « Services et équipes ») ;
 *      « ↶ » défait le tout en un pas ;
 *   2. l'ôter de la ligne du handling (« remettre l'avis ») recoche la case ; « ↶ » la redécoche, en un pas ;
 *   3. une sauvegarde d'avant (`camion: false` dans la liste) : la case décochée, CANTINE sur la ligne ; l'export ne porte
 *      plus le champ, mais `sansChargement` ;
 *   4. une compagnie déjà sur la ligne, déclarée « Fixe, sans vol » : sa case est décochée d'emblée.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),H=require('./depart-par-compagnie-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const CSV=F.volsDatesCsv(2,'2031-03-03');
const M='#mu-commandes';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-camion-sans-'));
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const sans=()=>page.evaluate(()=>Sim.ateliers.sansChargement());
  const caseCamion=async nom=>{
    await nav.aller(page,'mu-commandes');await attendre(200);
    if(!await page.locator(`${M} [data-co-ouvrir="${nom}"][aria-pressed="true"]`).count()){
      await page.locator(`${M} [data-co-ouvrir="${nom}"]`).click();await attendre(300);}
    return page.locator(`${M} [data-co-depart="camion"]`);
  };
  /** La ligne « Compagnies sans chargement » de la fiche du handling : ses compagnies (vide quand elle ne se montre pas). */
  const ligne=async()=>{
    const id=await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.type==='handling').id);
    await nav.reglagesEquipe(page,id);await attendre(200);
    const bloc=page.locator(`[data-at="${id}"] .at-sans-chargement:visible`);
    return {bloc,cies:await bloc.count()?await bloc.locator('.at-sc-cie b').allTextContents():[]};
  };
  const exporter=async nom=>{
    await nav.aller(page,'u-sauvegarde');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#sauvegarde-export').click()]);
    const f=path.join(dossier,nom);await d.saveAs(f);return JSON.parse(fs.readFileSync(f,'utf8'));
  };
  const annuler=async()=>{await page.locator('#btn-annuler').click();await attendre(600);};

  const site=await F.charger(page,nav,URL_V1,{sauvegarde:H.cantine(),csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  assert.equal(await (await caseCamion('CANTINE')).isChecked(),true,'cochée au départ');
  assert.deepEqual((await ligne()).cies,[],'la ligne du handling ne se montre pas');

  /* 1. Décocher : CANTINE sur la ligne du handling ; « ↶ » défait le tout en un pas. */
  await (await caseCamion('CANTINE')).click();await attendre(800);
  assert.deepEqual(await sans(),['CANTINE']);
  const l1=await ligne();
  assert.deepEqual(l1.cies,['CANTINE'],'décochée : CANTINE sur la ligne « Compagnies sans chargement »');
  assert.match(await l1.bloc.innerText(),/^Compagnies sans chargement/);
  await annuler();
  assert.deepEqual(await sans(),[],'« ↶ » : un seul pas');
  assert.deepEqual((await ligne()).cies,[]);
  assert.equal(await (await caseCamion('CANTINE')).isChecked(),true,'« ↶ » : la case recochée');

  /* 2. L'ôter de la ligne du handling recoche la case ; « ↶ » la redécoche, en un pas. */
  await (await caseCamion('CANTINE')).click();await attendre(800);
  const l2=await ligne();
  await l2.bloc.locator('[data-at-action="sans-chargement-oter"][data-cie="CANTINE"]').click();await attendre(800);
  assert.deepEqual(await sans(),[]);
  assert.equal(await (await caseCamion('CANTINE')).isChecked(),true,'ôtée de la ligne : la case recochée');
  await annuler();
  assert.deepEqual(await sans(),['CANTINE'],'« ↶ » : un seul pas');
  assert.equal(await (await caseCamion('CANTINE')).isChecked(),false,'« ↶ » : la case redécochée');

  /* 3. Une sauvegarde d'avant : `camion: false` dans la liste. */
  await F.restaurer(page,nav,URL_V1,H.cantine({camion:false}),'mu-commandes');
  await F.importerVols(page,nav,site.fichier,'vols-fictifs-bis.csv',CSV);
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  assert.equal(await (await caseCamion('CANTINE')).isChecked(),false,'une sauvegarde d’avant : la case décochée');
  assert.deepEqual((await ligne()).cies,['CANTINE'],'et CANTINE sur la ligne du handling');
  assert.equal(await page.evaluate(()=>Sim.ateliers.resultat.lots.some(l=>l.handling&&l.vol==='CANTINE-FIXE')),false,'aucun handling ne la charge');
  // Restaurée dans un navigateur vide (0 vol), une sauvegarde ne se réécrit plus d'elle-même (évolution 30 c) : le premier
  // réglage des équipes l'écrit sous sa forme d'aujourd'hui. Ici, la case cochée puis décochée.
  await (await caseCamion('CANTINE')).check();await attendre();
  await (await caseCamion('CANTINE')).uncheck();await attendre();
  const st=(await exporter('apres.json')).contenu['ory-ateliers-v1'];
  assert.equal('camion' in st.compagnies.find(c=>c.nom==='CANTINE'),false,'l’export ne porte plus le champ `camion`');
  assert.deepEqual(st.sansChargement,['CANTINE'],'mais `sansChargement`');

  /* 4. Une compagnie déjà sur la ligne, déclarée « Fixe, sans vol » : sa case décochée d'emblée. Le handling ne charge
   *    que SUD, EST et OUEST : NORD est sans chargement, et c'est voulu. */
  const s4=F.sauvegardeFictive(),st4=s4.contenu['ory-ateliers-v1'];
  st4.ateliers.find(a=>a.type==='handling').compagnies=['SUD','EST','OUEST'];st4.sansChargement=['NORD'];
  await F.restaurer(page,nav,URL_V1,s4,'mu-commandes');
  await F.importerVols(page,nav,site.fichier,'vols-fictifs-ter.csv',CSV);
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  await caseCamion('NORD');
  await page.locator(`${M} [data-co-champ="type-cie"][value="fixe"]`).check();await attendre(800);
  assert.equal(await page.locator(`${M} [data-co-depart="camion"]`).isChecked(),false,'NORD, fixe : « Part en camion » décochée d’emblée');
  assert.deepEqual(await sans(),['NORD']);

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  await site.effacer();
  console.log('OK camion-sans-chargement : « Part en camion » décochée met la compagnie sur la ligne « Compagnies sans chargement » du handling, l’en ôter recoche la case, « ↶ » défait chacun en un pas ; une sauvegarde d’avant se lit ainsi et s’exporte sans le champ ; une compagnie déjà sur la ligne, déclarée fixe, a sa case décochée');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
