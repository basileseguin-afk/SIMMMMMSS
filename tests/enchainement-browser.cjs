/* Évolution 31 (PROMPT 49) — dans la page : une équipe enchaîne les commandes d'une même compagnie, sans réglage.
 *   1. La page joue la règle par défaut : sa journée de l'unité fictive est celle du moteur, règle en marche — le même
 *      résultat, champ par champ ; le Montage enchaîne son lot de trois compagnies après son lot NORD.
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
  const attendu={marche:json(F.heureDuPicAttendue(F.sauvegardeFictive(),F.volsCsv()).resultat),
    coupee:json(F.heureDuPicAttendue(F.sauvegardeFictive(),F.volsCsv(),{enchainer:false}).resultat)};
  assert.notEqual(E.empreinte(attendu.marche),E.empreinte(attendu.coupee),'sur l’unité fictive, la règle change la journée');
  const NORD='NORD/YC + NORD/BC + NORD/PC',TROIS='NORD/CREW + NORD/SPML + OUEST/CREW + OUEST/SPML + SUD/SPML';
  const ordres={marche:[NORD,TROIS,'SUD/YC + SUD/BC','EST/CREW + SUD/CREW','OUEST/YC + OUEST/BC + OUEST/PC'],
    coupee:[NORD,'SUD/YC + SUD/BC','EST/CREW + SUD/CREW','OUEST/YC + OUEST/BC + OUEST/PC',TROIS]};

  for(const cas of ['marche','coupee']){
   const ctx=await browser.newContext({viewport:{width:1366,height:768}});
   if(cas==='coupee')await E.couperDansLaPage(ctx);
   const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(cas+' : '+e.message));page.on('dialog',d=>d.accept());
   effacer.push((await F.charger(page,nav,URL_V1,{pageId:'j-chiffres'})).effacer);
   await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.ateliers.resultat.ateliers.length>0);
   const r=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.ateliers.resultat)));
   assert.deepEqual(E.ordreDe(r,'mo'),ordres[cas],cas+' : l’ordre du Montage');
   assert.deepEqual([r.indicateurs.enRetard,E.changementsDeCompagnie(r).total],cas==='marche'?[12,6]:[14,7],cas+' : les commandes en retard, les changements de compagnie');
   assert.deepEqual(r,attendu[cas],cas+' : la journée de la page est celle du moteur, champ par champ');
   await ctx.close();
  }

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('enchainement-browser : ok — la page joue la règle sans réglage (le Montage enchaîne, 12 commandes en retard au lieu de 14) ; l’interrupteur du moteur, posé par un test, lui fait jouer la journée d’avant, champ par champ');
 }catch(e){console.error(e);process.exitCode=1;}finally{for(const f of effacer)f();await browser.close();}
})();
