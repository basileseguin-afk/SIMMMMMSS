/* L'armement : une case par compagnie, oui ou non (retour d'usage du 01/10),
 * en branche à part dans chaque chemin, relié seulement au handling (02/10) :
 * chaque compagnie dont le chemin passe par lui a sa case — avec ou sans vol
 * (EZY ajoutée à la main), que la liste « Compagnies chargées » d'un handling
 * la cite ou non. Le site le propose dans la fiche d'un
 * service Armement ; minutes par vol selon la compagnie ; joué par le calcul.
 * v1 et v2. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];await VolsExemple.charger(page);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=()=>page.waitForTimeout(250);
 const reglage=()=>page.evaluate(()=>(Sim.ateliers.state.categories||{}).armement);
 const fiche=sel=>page.locator('#mu-services .mu-fiche '+sel);
 // Version 1 (PROMPT 45c c) : une alerte de la fiche tient sur une ligne ; ce qu'elle disait en entier est derrière le « ? »
 // de la page : on lit les deux.
 const lu=async(sel,version)=>(await fiche(sel).innerText())+(version==='v1'?' '+await nav.aidePage(page):'');
 try{
  for(const [fichier,version] of [['../index.html','v1'],['../v2/index.html','v2']]){
   // Évolution 19 (a) : la version 1 dit « équipe » ; la version 2, gelée, dit encore « case ».
   const mot=version==='v1'?'équipe':'case';
   await page.goto(pathToFileURL(path.resolve(__dirname,fichier)).href);await attendre();
   await page.evaluate(()=>localStorage.clear());await page.reload();await attendre();
   // La version servie se lit sous la marque, en haut de la barre latérale (02/10, 08/10).
   assert.equal(await page.locator('#barre .marque-version').innerText(),'version '+await page.evaluate(()=>document.querySelector('meta[name="ory-version"]').content));
   // Une équipe prépare l'Éco de chaque compagnie du jeu.
   const construites=await page.evaluate(()=>{const cies=[...new Set(Sim.ateliers.classes.map(c=>c.cie))].sort();
     Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.push({id:'mo',nom:'Montage',service:'prepa',type:'manuel',debut:'04:00',jour:0,personnes:4,pauses:[],
       lots:Sim.ateliers.classes.filter(c=>cies.includes(c.cie)&&c.cabine==='YC').map(c=>[c.id]),regime:{actif:true}});},'');return cies;});
   await nav.aller(page,'mu-services');
   await page.locator('[data-mu-choisir=armement]').click();await attendre();

   // 1. La fiche de l'armement le propose, à la vue — même réglé en « sert tout le monde ».
   await page.evaluate(()=>Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.push({id:'ad',nom:'Armement',service:'armement',type:'dispo',debut:'06:00',jour:0,personnes:0,pauses:[],lots:[],regime:{actif:true},permanent:true});},''));await attendre();
   await page.locator('[data-mu-choisir=armement]').click();await attendre();
   assert.match(await fiche('.mu-par-cie').innerText(),new RegExp('une '+mot+' par compagnie'));
   await fiche('[data-mu-action=par-compagnie]').click();await attendre();
   assert.deepEqual(await reglage(),[{id:'ARM',nom:'Armement',minutes:{}}],version+' : un seul réglage, au nom du service');
   assert.equal(await fiche('.mu-par-cie').count(),0);
   assert.equal(await fiche('[data-mu-nature]').inputValue(),'categories');

   // 2. Une case par compagnie dont le chemin passe par l'armement (retour d'usage du 02/10 :
   //    « dans le chemin EZY, l'armement est présent, et je ne vois pas sa case »).
   const cases=()=>page.evaluate(()=>[...new Set(Sim.ateliers.classesDe('armement').map(c=>c.cie))].sort());
   assert.match(await lu('.mu-lien-handling',version),/Lié au handling[\s\S]*Pas encore de handling/);
   assert.deepEqual(await cases(),[],version+' : pas encore dans les chemins, pas de case');
   // (Ses minutes par compagnie : une section de sa fiche, repliée d'abord en v1 — évolution 22 b.)
   await nav.section(page,'temps');
   assert.match(await lu('',version),/Aucune compagnie n’a d’armement : aucun chemin ne passe par/);
   // Un handling dont la liste ne cite pas FWI ; puis l'armement, encore dans aucun chemin, ajouté à tous d'un clic.
   const sansFWI=construites.filter(c=>c!=='FWI');
   await page.evaluate(cies=>Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.push({id:'h',nom:'Quais',service:'quais',type:'handling',debut:'04:00',jour:0,personnes:2,pauses:[],lots:[],regime:{actif:true},durees:{'*':20},compagnies:cies});},''),sansFWI);await attendre();
   // Version 1 (correction 23 e) : la phrase dit le service par son nom, plus « son armement ».
   assert.match(await lu('.mu-lien-handling',version),version==='v1'?/Le handling attend Armement avant de charger un vol, pour les compagnies qui passent par lui/
     :/« Quais » attend les repas du vol, et son armement quand sa compagnie en a un/);
   assert.match(await lu('.mu-arm-aucun',version),/Aucun chemin ne passe encore par/);
   // Version 1 (correction 23 e) : la fiche n'a plus de bouton qui écrit un lien — les liens se règlent dans « Chemins ».
   // Le test écrit ici ce que le bouton écrivait (le même geste, `placerArmement`) ; la version 2 garde son bouton.
   const relierAuHandling=async()=>{
     assert.equal(await fiche('[data-mu-action=integrer-armement]').count(),version==='v1'?0:1,version+' : le bouton qui écrit le lien');
     if(version==='v1')await page.evaluate(()=>{const u=Sim.unite,at=Sim.ateliers;at.changer(()=>{OrlyParcours.placerArmement(at.state,['armement'],u.handlings(at.state),at.classes);},'');u.rendreServices();});else await fiche('[data-mu-action=integrer-armement]').click();
     await attendre();};
   await relierAuHandling();
   const tous=await page.evaluate(()=>[...new Set(Sim.ateliers.classes.map(c=>c.cie))].sort());
   assert.deepEqual(await cases(),tous,version+' : chaque compagnie dont le chemin passe par l’armement — FWI comprise, absente de la liste de « Quais »');
   assert.doesNotMatch(await lu('',version),/Sans armement :/);
   // EZY ajoutée à la main : le jeu de démonstration lui donne des vols d'essai (02/10), et sa case d'armement.
   await page.evaluate(()=>Sim.ateliers.changer(()=>{const st=Sim.ateliers.state;st.ajoutees=(st.ajoutees||[]).concat([{cie:'EZY',cabine:'YC'}]);},''));await attendre();
   assert.ok((await cases()).includes('EZY'),version+' : EZY a sa case');
   assert.equal(await page.evaluate(()=>Sim.ateliers.classesDe('armement').find(c=>c.cie==='EZY').vols.length),2,version+' : ses deux départs d’essai');
   assert.match(await page.locator('#source-label').textContent(),/vols d’essai : EZY/);
   const toutes=await cases();

   // 3. Ses heures par vol (08/10, gardées en minutes) : toutes, puis AF.
   const min=async(cie,v)=>{const c=fiche(`[data-mu-cat-min="ARM"][data-cie="${cie}"]`);await c.fill(String(v));await c.press('Tab');await attendre();};
   await min('*','0.25');await min('AF','0.5');
   assert.deepEqual((await reglage())[0].minutes,{'*':15,AF:30});
   assert.equal(await fiche('[data-mu-cat-min="ARM"][data-cie="TX"]').getAttribute('placeholder'),'0,25',version+' : la valeur de toutes les compagnies, en heures');

   // 4. Une équipe : une seule colonne, une case par compagnie.
   await nav.section(page,'equipes');   // (v1, PROMPT 45c c : « Ajouter une équipe » est dans l'onglet « Équipes »)
   await fiche('[data-mu-action=equipe]').click();await attendre();
   const eq=await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.service==='armement').pop().id);
   const grille=page.locator(`#mu-services table[data-mu-equipe="${eq}"]`);
   assert.deepEqual((await grille.locator('thead th').allInnerTexts()).map(t=>t.trim().toUpperCase()).filter(Boolean).slice(1),['ARMEMENT']);
   assert.equal(await grille.locator('tbody tr').count(),toutes.length,'une ligne par compagnie qui a sa case');
   assert.equal(await grille.locator('[data-mu-cocher]').count(),toutes.length,'une case par compagnie');
   assert.equal(await grille.locator('[data-mu-cocher]:disabled').count(),0,version+' : toutes cochables, FWI et EZY comprises');
   assert.equal(await grille.locator('[data-mu-cocher="EZY/@ARM"]').count(),1,version+' : la case EZY se coche');
   await grille.locator('[data-mu-cocher="AF/@ARM"]').check();await attendre();
   assert.deepEqual(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).lots,eq),[['AF/@ARM']]);

   // 5. Le calcul : une demi-heure (30 min) par vol AF.
   const r=await page.evaluate(id=>{const r=Sim.ateliers.resultat,l=r.lots.find(x=>x.atelier===id&&x.classes.includes('AF/@ARM'));
     return {ok:r.ok,minutes:l&&l.hommeMinutes,vols:r.classes.find(c=>c.id==='AF/@ARM').vols.length,lib:MoteurProduction.libelleClasse('AF/@ARM')};},eq);
   assert.ok(r.ok);
   assert.equal(r.minutes,30*r.vols,version+' : heures par vol × vols, en minutes pour le calcul');
   assert.equal(r.lib,'AF · Armement');

   // 6. Toutes les pages s'affichent.
   for(const p of ['at-recap','rg-recap','mu-pas','mu-flux','at-chemins','at-equipes']) await nav.aller(page,p);

   // 6 bis. Le handling attend l'armement du vol AF pour le charger.
   const attente=await page.evaluate(()=>{const r=Sim.ateliers.resultat,arm=r.lots.filter(l=>l.classes.includes('AF/@ARM')),h=r.lots.filter(l=>l.handling&&String(l.vol||'').length&&l.classes.includes('AF/@ARM'));
     return {arm:arm.length,h:h.length,ok:h.every(l=>arm.some(a=>a.fin<=l.debut+1e-6))};});
   assert.ok(attente.h>0&&attente.ok,version+' : '+JSON.stringify(attente));

   // 7. Relié au milieu d'un flux (après la Prépa) : la fiche le dit ; un clic le remet en branche à part, relié au handling.
   await page.evaluate(()=>Sim.ateliers.changer(()=>{const t=Sim.ateliers.state.parcours.find(x=>x.id==='sans-cuisine');t.liens.push({de:'prepa',vers:'armement'});},''));await attendre();
   await nav.aller(page,'mu-services');await page.locator('[data-mu-choisir=armement]').click();await attendre();
   assert.match(await lu('.mu-lien-handling',version),/À reprendre dans ce chemin : « .+ » \(relié aussi à /);
   await relierAuHandling();
   const parcours=await page.evaluate(()=>Sim.ateliers.state.parcours);
   assert.ok(parcours.every(p=>!p.noeuds.length||(p.noeuds.includes('armement')&&p.liens.filter(l=>l.de==='armement'||l.vers==='armement').every(l=>l.de==='armement'&&l.vers==='quais'))),'dans tous les chemins, relié seulement au handling');
   assert.match(await lu('.mu-arm-ok',version),/Dans chaque chemin qui passe par lui/);
   assert.deepEqual(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).lots,eq),[['AF/@ARM']],version+' : la case AF reste');

   // 8. Revenir à « des équipes préparent les commandes ».
   await fiche('[data-mu-nature]').selectOption('manuel');await attendre();
   assert.equal(await reglage(),undefined);
  }
  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('categories-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
