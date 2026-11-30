/* Évolution 27 (b) — dans la page (v1), à 1 366 × 768 : le panneau d'une compagnie « Fixe, sans vol », dans « Commandes »,
 * a deux cases pour la compagnie, « Part en camion » et « Revient à la plonge », cochées au départ. Décocher « Revient à
 * la plonge » écrit `false` dans la liste ; décocher « Part en camion » met la compagnie dans la liste des compagnies que
 * le handling ne charge pas (`sansChargement`, évolution 28 c). Le calcul le suit : ses départs fixes ne passent plus au
 * handling ; recocher l'efface. La sauvegarde exportée garde les cases, et la période rejouée par
 * outils/simuler-periode.cjs sur cette sauvegarde est celle de la sauvegarde d'avant le geste, la case décochée à la main.
 * « Avec des vols » retire les deux cases.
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
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-fixe-depart-'));
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const exporter=async nom=>{
    await nav.aller(page,'u-sauvegarde');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#sauvegarde-export').click()]);
    const f=path.join(dossier,nom);await d.saveAs(f);return JSON.parse(fs.readFileSync(f,'utf8'));
  };
  const cantine=()=>page.evaluate(()=>JSON.parse(JSON.stringify(Sim.ateliers.compagnies.find(c=>c.nom==='CANTINE'))));
  const sans=()=>page.evaluate(()=>Sim.ateliers.sansChargement());
  const chargee=()=>page.evaluate(()=>Sim.ateliers.resultat.lots.some(l=>l.handling&&l.vol==='CANTINE-FIXE'));
  const commande=()=>page.evaluate(()=>{const c=Sim.ateliers.resultat.parClasse['CANTINE/YC'];return c&&{pax:c.pax,echeance:c.echeance};});
  const cases=()=>page.locator(`${M} [data-co-depart]`).evaluateAll(xs=>xs.map(x=>[x.dataset.coDepart,x.closest('label').textContent.trim(),x.checked]));
  // Le panneau de CANTINE (ouvert, il le reste d'une page à l'autre : on ne le referme pas).
  const panneau=async()=>{
    await nav.aller(page,'mu-commandes');await attendre(200);
    if(!await page.locator(`${M} [data-co-champ="type-cie"]`).count()){await page.locator(`${M} [data-co-ouvrir="CANTINE"]`).click();await attendre(300);}
  };

  const site=await F.charger(page,nav,URL_V1,{sauvegarde:H.cantine(),csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  await panneau();
  // Deux cases, cochées au départ, sous « Ses départs », avant le tableau des commandes fixes.
  assert.equal(await page.locator(`${M} fieldset.co-depart legend`).textContent(),'Ses départs');
  assert.deepEqual(await cases(),[['camion','Part en camion',true],['plonge','Revient à la plonge',true]]);
  assert.equal(await page.locator(`${M} fieldset.co-depart + table.co-fixes`).count(),1,'puis le tableau de ses commandes fixes');
  assert.deepEqual(Object.keys(await cantine()),['nom','classes','fixe'],'rien d’écrit tant qu’elles sont cochées');
  assert.equal(await chargee(),true,'le handling charge ses départs');
  const prepa=await commande();
  const avant=await exporter('avant.json');

  // « Part en camion » décochée, au clavier : la compagnie dans `sansChargement` (évolution 28 c), rien dans la liste ; le
  // handling ne la charge plus ; sa préparation, la même.
  await panneau();
  await page.locator(`${M} [data-co-depart="camion"]`).focus();await page.keyboard.press('Space');await attendre(800);
  assert.deepEqual(Object.keys(await cantine()),['nom','classes','fixe'],'le champ `camion` ne s’écrit plus');
  assert.deepEqual(await sans(),['CANTINE']);
  assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.dataset.coDepart),'camion','le clavier reste sur la case');
  assert.deepEqual(await cases(),[['camion','Part en camion',false],['plonge','Revient à la plonge',true]]);
  assert.equal(await chargee(),false,'aucun handling ne charge ses départs');
  assert.deepEqual(await commande(),prepa,'sa préparation ne change pas');
  // La sauvegarde exportée garde la case ; la période rejouée sur elle est celle d'avant, la case décochée à la main.
  const apres=await exporter('apres.json');
  assert.deepEqual(apres.contenu['ory-ateliers-v1'].sansChargement,['CANTINE'],'la sauvegarde garde la case, dans `sansChargement`');
  assert.equal('camion' in apres.contenu['ory-ateliers-v1'].compagnies.find(c=>c.nom==='CANTINE'),false);
  // Un geste sur la liste aligne les classes ajoutées d'avant sur elle (évolution 26) : la sauvegarde d'après est celle
  // d'avant, la case décochée et cet alignement fait.
  const aLaMain=H.clone(avant),st=aLaMain.contenu['ory-ateliers-v1'];
  st.sansChargement=['CANTINE'];st.ajoutees=apres.contenu['ory-ateliers-v1'].ajoutees;
  assert.deepEqual(apres.contenu['ory-ateliers-v1'],st,'la sauvegarde d’après : celle d’avant, la case décochée');
  const pA=await H.periode(apres,CSV),pM=await H.periode(aLaMain,CSV),p0=await H.periode(avant,CSV);
  assert.notEqual(pA.texte,p0.texte);
  assert.equal(pA.texte,pM.texte,'la période rejouée, octet pour octet');
  // Restaurée, elle se relit avec sa case décochée.
  await F.restaurer(page,nav,URL_V1,apres,'mu-commandes');
  await F.importerVols(page,nav,site.fichier,'vols-fictifs-bis.csv',CSV);
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  assert.equal(await chargee(),false,'restaurée : aucun handling ne la charge');
  await panneau();
  assert.deepEqual((await cases()).map(c=>c[2]),[false,true],'restaurée : « Part en camion » décochée');

  // « Revient à la plonge » décochée, puis « Part en camion » recochée : seule la case décochée s'écrit.
  await page.locator(`${M} [data-co-depart="plonge"]`).click();await attendre(600);
  await page.locator(`${M} [data-co-depart="camion"]`).click();await attendre(600);
  const c2=await cantine();
  assert.deepEqual([c2.camion,c2.plonge,await sans()],[undefined,false,[]]);
  assert.equal(await chargee(),true,'recochée : le handling la charge de nouveau');
  // « Annuler » défait le dernier geste : « Part en camion » redevient décochée.
  await page.evaluate(()=>Sim.ateliers.histoire(false));await attendre(600);
  assert.deepEqual([(await cantine()).plonge,await sans()],[false,['CANTINE']]);
  assert.equal(await chargee(),false);

  // « Avec des vols » : ni commandes fixes, ni les deux cases.
  await panneau();
  await page.locator(`${M} [data-co-champ="type-cie"][value="vols"]`).check();await attendre(800);
  assert.deepEqual(Object.keys(await cantine()),['nom','classes']);
  assert.equal(await page.locator(`${M} [data-co-depart]`).count(),0,'les deux cases partent avec les commandes fixes');
  // De nouveau fixe : cochées.
  assert.deepEqual(await sans(),[],'le handling la charge : elle quitte `sansChargement`, comme à la relecture');
  await page.locator(`${M} [data-co-champ="type-cie"][value="fixe"]`).check();await attendre(800);
  assert.deepEqual((await cases()).map(c=>c[2]),[true,true]);

  await site.effacer();
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('commande-fixe-depart-browser : ok — le panneau d’une compagnie fixe a « Part en camion » et « Revient à la plonge », cochées ; décocher écrit `false` ou range la compagnie dans `sansChargement`, le calcul le suit, la préparation reste ; la sauvegarde les garde, la période rejouée aussi ; « Avec des vols » les retire');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
