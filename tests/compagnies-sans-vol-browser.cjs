/* Retouche 40.1 (a) — dans la page (v1), à 1 366 × 768 : sur l'unité fictive privée de sa liste, avec un programme daté
 * de quatre jours importé, on fait la liste, puis on ajoute à une compagnie, par son panneau de « Commandes », une classe
 * qu'aucun vol ne porte. La période rejouée par outils/simuler-periode.cjs, sur la sauvegarde exportée avant et après cet
 * ajout, est la même, octet pour octet. La classe reste dans la liste, proposée sans être calculée.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {simulerPeriode,ecrireJson}=require('../outils/simuler-periode.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const CSV=F.volsDatesCsv(4,'2031-03-03');

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-sans-vol-'));
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const exporter=async nom=>{
    await nav.aller(page,'u-sauvegarde');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#sauvegarde-export').click()]);
    const f=path.join(dossier,nom);await d.saveAs(f);return JSON.parse(fs.readFileSync(f,'utf8'));
  };
  // La période rejouée hors de la page, telle qu'elle s'écrit ; chaque sauvegarde sous le même nom.
  const periode=async sauvegarde=>{
    const d=fs.mkdtempSync(path.join(dossier,'p-')),fs1=path.join(d,'unite.json'),fv=path.join(d,'vols.csv');
    fs.writeFileSync(fs1,JSON.stringify(sauvegarde));fs.writeFileSync(fv,CSV);
    let texte='';ecrireJson(await simulerPeriode(fs1,fv,null),{write:x=>{texte+=x;}});return texte;
  };

  const site=await F.charger(page,nav,URL_V1,{sauvegarde:F.sauvegardeFictive({liste:false}),csv:CSV,pageId:'mu-pas'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await page.waitForTimeout(300);
  // « En faire ma liste », sur le programme importé.
  await page.locator('#mu-pas [data-ct-action=faire-liste]').click();await page.waitForTimeout(500);
  assert.ok(await page.evaluate(()=>Array.isArray(Sim.ateliers.compagnies)),'la liste est faite');
  const avant=await exporter('avant.json');
  // SUD n'a pas de Premium dans les vols : on la lui ajoute, par son panneau.
  await nav.aller(page,'mu-commandes');await page.waitForTimeout(200);
  await page.locator('#mu-commandes [data-co-ouvrir="SUD"]').click();await page.waitForTimeout(300);
  await page.locator('#mu-commandes [data-co-classe="PC"]').check();await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.compagnies.find(c=>c.nom==='SUD').classes),['BC','PC','YC','CREW','SPML'],'elle est dans la liste');
  // Proposée dans la page, sans être calculée.
  assert.deepEqual(await page.evaluate(()=>{const c=Sim.ateliers.classes.find(x=>x.id==='SUD/PC');return c&&{calcul:c.calcul,pax:c.pax,vols:c.vols.length};}),{calcul:false,pax:0,vols:0},'proposée, sans vol');
  assert.equal(await page.evaluate(()=>!!Sim.ateliers.resultat.parClasse['SUD/PC']),false,'ni commande ni lot dans le calcul');
  assert.equal(await page.locator('#mu-commandes').getByText('Premium',{exact:false}).count()>0,true,'visible dans « Commandes »');
  const apres=await exporter('apres.json');
  assert.deepEqual(apres.contenu['ory-ateliers-v1'].ajoutees,avant.contenu['ory-ateliers-v1'].ajoutees,'le geste ne l’écrit pas parmi les classes ajoutées à la main');
  const p1=await periode(avant),p2=await periode(apres);
  assert.ok(p1.length>1000);
  assert.equal(p2,p1,'la période rejouée est la même, octet pour octet');
  await site.effacer();
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('compagnies-sans-vol-browser : ok — la liste faite sur un programme daté importé, une classe ajoutée par le panneau qu’aucun vol ne porte : la période rejouée est la même, octet pour octet ; la classe reste proposée, sans être calculée');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
