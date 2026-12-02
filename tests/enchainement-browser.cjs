/* Évolution 31 (PROMPT 49 ; retouche 49.1) — dans la page : une équipe enchaîne les commandes d'une même compagnie, sans
 * réglage. L'unité : celle qui n'est pas saturée (tests/enchainement-fictif.cjs : une ligne par commande au Montage, les
 * vols de la journée sans retard) — sur l'unité fictive, saturée, la règle n'enchaîne plus rien depuis la retouche 49.1.
 *   1. La page joue la règle par défaut : sa journée est celle du moteur, règle en marche — le même résultat, champ par
 *      champ ; le Montage fait à la suite les commandes de chaque compagnie, et aucune commande n'est en retard.
 *   2. Un seul chemin de calcul : l'interrupteur du moteur, posé sur la page par un test (`couperDansLaPage`,
 *      tests/enchainement-fictif.cjs), lui fait jouer la journée d'avant la règle, champ par champ. C'est ce que font les
 *      tests navigateur qui comparent la page à une référence relevée avant la règle.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const E=require('./enchainement-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const json=x=>JSON.parse(JSON.stringify(x));

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],effacer=[];
 try{
  // La journée attendue, calculée hors de la page par les mêmes modules : règle en marche, puis coupée.
  const U=E.UNITES.nonSaturee,sauvegarde=U.sauvegarde(),csv=U.jour();
  const attendu={marche:json(F.heureDuPicAttendue(sauvegarde,csv).resultat),coupee:json(F.heureDuPicAttendue(sauvegarde,csv,{enchainer:false}).resultat)};
  assert.notEqual(E.empreinte(attendu.marche),E.empreinte(attendu.coupee),'sur l’unité non saturée, la règle change la journée');
  // Sur l'unité fictive, saturée, elle ne la change plus : une commande déjà en retard est protégée (décision du 02/12).
  assert.equal(E.empreinte(F.heureDuPicAttendue(F.sauvegardeFictive(),F.volsCsv()).resultat),
    E.empreinte(F.heureDuPicAttendue(F.sauvegardeFictive(),F.volsCsv(),{enchainer:false}).resultat),'sur l’unité fictive, la règle n’enchaîne rien');
  const ordres={marche:['NORD/YC','NORD/BC','NORD/PC','NORD/CREW','NORD/SPML','SUD/YC','EST/CREW + SUD/CREW','SUD/BC','SUD/SPML','OUEST/YC','OUEST/BC','OUEST/PC','OUEST/CREW','OUEST/SPML'],
    coupee:['NORD/YC','SUD/YC','EST/CREW + SUD/CREW','OUEST/YC','NORD/BC','SUD/BC','OUEST/BC','NORD/PC','OUEST/PC','NORD/CREW','OUEST/CREW','NORD/SPML','SUD/SPML','OUEST/SPML']};

  for(const cas of ['marche','coupee']){
   const ctx=await browser.newContext({viewport:{width:1366,height:768}});
   if(cas==='coupee')await E.couperDansLaPage(ctx);
   const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(cas+' : '+e.message));page.on('dialog',d=>d.accept());
   effacer.push((await F.charger(page,nav,URL_V1,{sauvegarde,csv,pageId:'j-chiffres'})).effacer);
   await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.ateliers.resultat.ateliers.length>0);
   const r=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.ateliers.resultat)));
   assert.deepEqual(E.ordreDe(r,'mo'),ordres[cas],cas+' : l’ordre du Montage');
   assert.deepEqual([r.indicateurs.enRetard,E.changementsDeCompagnie(r).total,E.allersRetours(r).total],cas==='marche'?[0,7,0]:[0,17,4],
     cas+' : les commandes en retard, les changements de compagnie, les allers-retours entre compagnies');
   assert.deepEqual(r,attendu[cas],cas+' : la journée de la page est celle du moteur, champ par champ');
   await ctx.close();
  }

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('enchainement-browser : ok — la page joue la règle sans réglage (unité non saturée : le Montage fait à la suite les commandes de chaque compagnie, 7 changements de compagnie au lieu de 17, aucun aller-retour au lieu de 4, aucune commande en retard) ; l’interrupteur du moteur, posé par un test, lui fait jouer la journée d’avant, champ par champ');
 }catch(e){console.error(e);process.exitCode=1;}finally{for(const f of effacer)f();await browser.close();}
})();
