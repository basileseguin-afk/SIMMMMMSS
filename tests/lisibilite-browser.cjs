/* Améliorer l'existant (audit du 29/09, sur un état réaliste) : ce que le site
 * montrait de travers ou taisait.
 *  - un message (« Robot : il remplace… ») restait affiché de page en page ;
 *  - les heures du planning se chevauchaient (« J-1 04:00J-1 06:00 ») ;
 *  - « pas finie » ne disait pas pourquoi ;
 *  - la synthèse disait « aucun » vol en retard quand aucun n'était chargé ;
 *  - l'horloge du plan rejoué affichait « 00:00 » sans dire quel jour ;
 *  - les Contrôles ne parlaient que des liens, pas de ce que le calcul signale. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];await VolsExemple.charger(page);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=()=>page.waitForTimeout(250);
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.waitForTimeout(200);await nav.effectifSaisi(page);   // les personnes se saisissent ici (05/10)
  // Une cuisine la veille, un montage le jour J au poste trop court, un handling.
  await page.evaluate(()=>Sim.ateliers.changer(()=>{const st=Sim.ateliers.state;
    st.parcours.push({id:'ch',nom:'Chaud',noeuds:['cuisine','prepa'],liens:[{de:'cuisine',vers:'prepa'}]});
    for(const c of ['AF/BC','AF/YC','TX/BC'])st.parcoursClasse[c]='ch';
    const c=(id,nom,service,debut,jour,lots,p)=>({id,nom,service,type:'manuel',debut,jour,personnes:2,pauses:[],lots,regime:{actif:false},...p});
    st.ateliers.push(c('cu','Cuisine chaud','cuisine','04:00',-1,[['AF/BC'],['AF/YC'],['TX/BC']]),
      c('mo','Montage court','prepa','06:00',0,[['AF/BC'],['AF/YC'],['TX/BC']],{personnes:1,regime:{actif:true,presence:60}}));},''));

  // 1. Un message s'efface de lui-même.
  await page.evaluate(()=>Sim.ateliers.rendre('Message de test.'));
  assert.equal(await page.locator('#at-status').textContent(),'Message de test.');
  await page.waitForTimeout(5600);
  assert.equal(await page.locator('#at-status').textContent(),'','le message ne traîne pas de page en page');

  // 2. Le planning : des heures lisibles, le jour écrit une fois — sur son propre niveau de l'axe (évolution 14 c).
  // « Tous les jours » (avant : « Toute la chaîne » ; correction 18 b : le planning s'ouvre sur un jour de travail) : la veille et le jour J, sur un axe.
  await nav.aller(page,'at-planning');await attendre();
  await page.locator('#at-planning [data-pg-zoom="chaine"]').click();await page.waitForFunction(()=>OrlyPlanningVue.etat.vue&&OrlyPlanningVue.etat.vue.jour===null);await attendre();
  const heures=await page.evaluate(()=>[...document.querySelectorAll('#at-planning .pg-axe-svg .at-pl-heure')].map(t=>({x:+t.getAttribute('x'),w:t.getComputedTextLength(),s:t.textContent})));
  assert.ok(heures.length>=3);
  for(let i=1;i<heures.length;i++)assert.ok(heures[i].x-heures[i-1].x>=heures[i-1].w+4,'deux heures ne se chevauchent pas : '+heures[i-1].s+' / '+heures[i].s);
  assert.ok(heures.every(h=>/^\d\d:\d\d$/.test(h.s)),'les heures seules, le jour au-dessus');
  const jours=await page.evaluate(()=>[...document.querySelectorAll('#at-planning .pg-jour text')].map(t=>t.textContent));
  assert.equal(jours[0],'J-1','le premier jour se dit');
  assert.equal(jours.filter(j=>j==='J-1').length,1,'une seule fois par jour');
  assert.ok(jours.includes('J'),'le jour J aussi');

  // 3. « pas finie » dit pourquoi.
  await nav.aller(page,'at-repas');await attendre();
  const pourquoi=await page.locator('#at-classes .at-pourquoi').allTextContents();
  assert.ok(pourquoi.some(t=>/poste de « Montage court » finit avant/.test(t)),'la cause, en quelques mots : '+pourquoi.join(' | '));

  // 4. La synthèse : des durées en heures, et pas de « aucun » trompeur.
  await nav.aller(page,'j-chiffres');await attendre();
  await nav.toutLeDetail(page);   // (évolution 29 a : les comptes, dans « Tout le détail »)
  const bilan=await page.locator('#bilan-journee').innerText();
  assert.doesNotMatch(bilan,/\d{3,} min/,'plus de « 1329 min » : les longues durées s’écrivent en heures');
  // « En retard » (prête, mais tard) et « pas finie » ne se confondent plus.
  const r=await page.evaluate(()=>Sim.ateliers.resultat.indicateurs);
  assert.equal(r.enRetard+r.pasFinies+r.aHeure,r.classesSuivies);
  assert.ok(r.pasFinies>0);
  // Évolution 15 (c) : un compteur dit son périmètre (les commandes de repas), et un compte nul ne se dit pas.
  if(r.enRetard)assert.match(bilan,new RegExp('Commandes de repas en retard\\s*'+r.enRetard+'\\b'));
  else assert.doesNotMatch(bilan,/en retard\s*0\b/,'aucune en retard : rien à dire');
  // Évolution 54 (c) : un mot pour une chose, « jamais finie ».
  assert.match(bilan,new RegExp('Commandes de repas jamais finies\\s*'+r.pasFinies+'\\b'));

  // 5. Le plan rejoué : « J 00:00 », pas « 00:00 », sur une journée qui commence la veille.
  await nav.aller(page,'j-plan');await attendre();
  await page.evaluate(()=>Sim.vue.allerA(0));
  assert.equal(await page.locator('#horloge').textContent(),'J 00:00');
  assert.match(await page.locator('.jour').textContent(),/journée de J-1 \d\d:\d\d à J \d\d:\d\d/);

  // 6. Les Contrôles : ce que le calcul signale, séparé des résultats de la journée.
  //    (Évolution 22 d : dans « Contrôles », où mène « Contrôles détaillés » — une colonne par niveau.)
  await nav.aller(page,'u-lecture');await attendre();
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-pas');
  assert.ok(await page.locator('#mu-pas .ct-niveau.information .ct-point').count()>=1,'les postes trop courts sont des résultats : une information');
  // (Évolution 43 b : le constat de chaque sorte ; le texte du calcul, dans son panneau.)
  // Évolution 54 (c) : un poste trop court qui laisse une commande jamais finie a un point, au nom de l'équipe ;
  // évolution 55 (d) : il est « Bloquant » (« à corriger » avant).
  assert.match(await page.locator('#mu-pas .ct-niveau.bloquant').evaluate(e=>e.textContent),/ne finit jamais|ne finissent jamais/);
  assert.match(await page.locator('#mu-pas .ct-niveau.corriger').innerText(),/À corriger\s*\d+/i);
  // Une étape du chemin sans case : un point à corriger, compté dans le badge.
  await page.evaluate(()=>Sim.ateliers.changer(()=>{const st=Sim.ateliers.state;const p=st.parcours.find(x=>x.id==='ch');
    p.noeuds.push('dotation');p.liens.push({de:'cuisine',vers:'dotation'});}));await attendre();
  await nav.aller(page,'u-lecture');await attendre();
  assert.match(await page.locator('#mu-pas .ct-niveau.corriger').innerText(),/Aucune équipe ne prépare l’étape « Dotation »\.|\d+ étapes de chemin n’ont aucune équipe\./);
  assert.match(await nav.pointsAnciens(page),/Dotation[\s\S]*aucune équipe ne l’y prépare/i,'le texte d’avant, dans le panneau');
  assert.ok(+(await page.locator('#menu [data-entree="mu-pas"] .so-badge').textContent())>=1,'la pastille de « Contrôles » le compte');

  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('lisibilite-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
