/* Retouche 40.1 (c) — les services par compagnie, tous (version 1), à 1 366 × 768. L'unité fictive, avec sa liste, à deux
 * services par compagnie : l'armement, et un second, « Bar », au duty free, créé par le test. Le programme importé porte
 * les vols d'une compagnie fictive qui n'est pas encore dans la liste, NEUVE (ceux de SUD, sous son nom).
 *   1. NEUVE, ajoutée « comme SUD » par « Commandes » : dans chaque service par compagnie, l'équipe et les minutes de SUD ;
 *      chaque case de NEUVE a son lot, et « Contrôles » n'a aucun point « pas encore d'équipe » pour elle.
 *   2. SUD, retirée de la liste : aucun lot de SUD dans aucun service par compagnie ; ses cases restent dans ses équipes,
 *      et « Annuler » la rend.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const clone=x=>JSON.parse(JSON.stringify(x));

/** L'unité fictive, avec un second service par compagnie : « Bar », au duty free, sur les deux chemins, avant les quais. */
function deuxServices(){
  const s=F.sauvegardeFictive(),st=s.contenu['ory-ateliers-v1'];
  st.categories.bobduty=[{id:'BAR',nom:'Bar',minutes:{'*':6,SUD:11}}];
  const ar=st.ateliers.find(a=>a.id==='ar');
  ar.minutes={'SUD/@ARM':9};
  st.ateliers.push({...clone(ar),id:'bar',nom:'Bar',service:'bobduty',debut:'04:00',
    lots:[['NORD/@BAR','SUD/@BAR'],['EST/@BAR','OUEST/@BAR']],minutes:{'SUD/@BAR':4}});
  for(const p of st.parcours){p.noeuds.push('bobduty');p.liens.push({de:'bobduty',vers:'quais'});}
  return s;
}
const CSV=F.volsCsv()+F.volsCsv().split('\n').filter(l=>/^SU\d+,SUD,/.test(l)).map(l=>l.replace(/^SU(\d+),SUD,/,'NE$1,NEUVE,')).join('\n')+'\n';

/** Dans la page : les cases d'une compagnie dans chaque service par compagnie — l'équipe qui la prépare, ses heures
 *  propres, ses minutes par compagnie — et ce que le calcul en fait. */
const CASES=cie=>{
  const st=Sim.ateliers.state,r=Sim.ateliers.resultat,out={};
  for(const [service,cats] of Object.entries(st.categories||{}))for(const k of cats){
    const id=cie+'/@'+k.id,eq=st.ateliers.filter(a=>(a.lots||[]).some(l=>[].concat(l).includes(id)));
    out[k.id]={equipes:eq.map(a=>a.id),heures:eq.map(a=>(a.minutes||{})[id]??null),minutes:(k.minutes||{})[cie]??null,
      calcul:!!r.parClasse[id],lot:r.lots.some(l=>(l.classes||[]).includes(id))};
  }
  return out;
};
/** Les points de « Contrôles » qui parlent d'une case de cette compagnie dans un service par compagnie. */
const POINTS_CASES=cie=>Sim.problemes.liste.filter(p=>(p.classes||[]).some(id=>String(id).startsWith(cie+'/@'))||new RegExp(cie+'/@').test((p.titre||'')+' '+(p.detail||'')))
  .map(p=>p.niveau+' : '+p.titre);

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=ms=>page.waitForTimeout(ms);
  const site=await F.charger(page,nav,URL_V1,{sauvegarde:deuxServices(),csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.problemes);await attendre(300);
  const sud=await page.evaluate(CASES,'SUD');
  assert.deepEqual(sud,{ARM:{equipes:['ar'],heures:[9],minutes:null,calcul:true,lot:true},BAR:{equipes:['bar'],heures:[4],minutes:11,calcul:true,lot:true}},'SUD, le modèle');

  /* 1. NEUVE, « comme SUD ». */
  await nav.aller(page,'mu-commandes');await attendre(300);
  await page.locator('#mu-commandes [data-co-action="ouvrir-ajout"]').click();await attendre(200);
  const panneau=page.locator('#mu-commandes .co-panneau[data-co-panneau="ajout"]');
  await panneau.locator('[data-co-champ="nom"]').fill('NEUVE');
  for(const c of ['BC','YC','CREW','SPML'])await panneau.locator(`[data-co-champ="cabine"][value="${c}"]`).check();
  await panneau.locator('[data-co-champ="mode"][value="modele"]').check();
  await panneau.locator('[data-co-champ="modele"]').selectOption('SUD');await attendre(200);
  await panneau.locator('[data-co-action="valider"]').click();await attendre(700);
  assert.match((await page.locator('.notifs .notif').filter({hasText:'NEUVE ajoutée'}).textContent()).replace(/\s+/g,' '),/NEUVE ajoutée : 4 commandes, comme SUD\./);
  assert.deepEqual(await page.evaluate(CASES,'NEUVE'),sud,'dans chaque service par compagnie : l’équipe, les heures et les minutes de SUD ; chaque case a son lot');
  await nav.aller(page,'mu-pas');await attendre(400);
  assert.deepEqual(await page.evaluate(POINTS_CASES,'NEUVE'),[],'« Contrôles » : aucun point « pas encore d’équipe » pour NEUVE');
  // Le point « Chaque commande a quelqu'un pour la préparer » nomme, service par service, les compagnies sans personne
  // (avant : « NEUVE et ZEN n'ont personne à « Bar » ») ; NEUVE n'y est plus. ZEN ne part pas ce jour-là : depuis
  // l'évolution 27 (a), ni l'armement ni le Bar ne travaillent pour elle, et le point ne nomme que sa commande d'Économie.
  const dits=(await page.locator('#mu-pas .ct-point').allTextContents()).join('\n');
  assert.match(dits,/ZEN · Économie n’est préparée par aucune équipe/,'le point est là, pour ZEN, qu’aucune équipe ne prépare');
  assert.doesNotMatch(dits,/ZEN(?: et [A-Z]+)* n’(?:a|ont) personne à/,'ZEN ne part pas : aucun service par compagnie ne l’attend');
  assert.doesNotMatch(dits,/NEUVE(?: et [A-Z]+)* n’(?:a|ont) personne à/,'NEUVE a quelqu’un dans chaque service par compagnie');

  /* 2. SUD, retirée de la liste. */
  await nav.aller(page,'mu-commandes');await attendre(300);
  await page.locator('#mu-commandes [data-co-ouvrir="SUD"]').click();await attendre(300);
  await page.locator('#mu-commandes [data-co-action="retirer"]').click();await attendre(700);
  assert.ok(!(await page.evaluate(()=>Sim.ateliers.compagnies.map(c=>c.nom))).includes('SUD'));
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.resultat.lots.filter(l=>(l.classes||[]).some(id=>id.startsWith('SUD/'))).map(l=>l.atelier+' '+l.classes.join('+'))),[],
    'aucun lot de SUD, dans aucun service par compagnie');
  assert.deepEqual(await page.evaluate(()=>Object.keys(Sim.ateliers.resultat.parClasse).filter(id=>id.startsWith('SUD/'))),[]);
  assert.deepEqual(await page.evaluate(()=>['ar','bar'].map(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).lots[0].join('+'))),['NORD/@ARM+SUD/@ARM','NORD/@BAR+SUD/@BAR'],
    'ses cases restent dans ses équipes, prêtes si elle revient');
  await page.locator('.notifs .notif').filter({hasText:'SUD'}).last().getByRole('button',{name:'Annuler'}).click();await attendre(700);
  assert.deepEqual(await page.evaluate(CASES,'SUD'),sud,'« Annuler » la rend, avec ses cases');

  await site.effacer();
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('compagnies-services-browser : ok — « comme SUD » donne à NEUVE, dans l’armement et le bar, l’équipe, les heures et les minutes de SUD, sans point « pas encore d’équipe » ; SUD retirée de la liste n’a plus de lot dans aucun service par compagnie, ses cases restent');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
