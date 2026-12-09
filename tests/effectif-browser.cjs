/* L'effectif calculé dans l'interface (retour d'usage du 05/10 : « le nombre de
 * personnes dépend du nombre de vols, à part sur certains ateliers : il faut
 * dissocier les ateliers calculés des constants », avec « une case à cocher ») :
 *   - un service calculé (la cuisine) : l'équipe montre son effectif calculé,
 *     homme-minutes ÷ poste, et il suit ce qu'elle prépare ;
 *   - la case « Effectif constant » rend la main : l'effectif saisi avant le
 *     calcul revient, il se saisit et il reste ;
 *   - une équipe peut faire autrement que son service (« Effectif » : comme le
 *     service, dépend des vols, constant) ;
 *   - « Effectif imposé (essai) » : minutes par vol × effectif saisi ;
 *   - CF départ food est constant par défaut ; ses superviseurs ne changent rien ;
 *   - un poste constant n'a pas de minutes par vol ;
 *   - Heures de travail : l'effectif calculé se lit, il ne se saisit pas ;
 *   - une mise à disposition (les appros) a ses personnes sur la journée ;
 *   - la plonge a ses équipes hors tunnel, calculées d'après les retours ou saisies.
 *   v1 et v2. */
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
 const M='#mu-services';
 const equipe=id=>page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id),id);
 const effectif=id=>page.evaluate(id=>(Sim.ateliers.resultat.effectifs||{})[id]||null,id);
 try{
  for(const [fichier,version] of [['../index.html','v1'],['../v2/index.html','v2']]){
   await page.goto(pathToFileURL(path.resolve(__dirname,fichier)).href);await attendre();
   await page.evaluate(()=>localStorage.clear());await page.reload();await attendre();
   // Une équipe de cuisine (calculée) qui prépare trois commandes, une de checkeurs (constante).
   await page.evaluate(()=>{const cl=Sim.ateliers.classes.map(c=>c.id).slice(0,3);
     Sim.ateliers.changer(()=>{const st=Sim.ateliers.state;
       st.ateliers.push({id:'cu',nom:'Cuisine matin',service:'cuisine',type:'manuel',debut:'05:00',jour:-1,personnes:9,pauses:[],lots:cl.map(c=>[c]),regime:{actif:true}});
       st.ateliers.push({id:'cf',nom:'Checkeurs',service:'handling',type:'manuel',debut:'04:00',jour:0,personnes:3,pauses:[],lots:[],regime:{actif:true}});},'');});

   // 1. La cuisine se calcule : la case n'est pas cochée, l'effectif se lit.
   await nav.aller(page,'mu-services');
   await page.locator(`${M} [data-mu-choisir=cuisine]`).click();await attendre();
   // (En v1, le choix de l'effectif du service est une liste de choix, dans l'onglet « Équipes » — PROMPT 45c c.)
   await nav.section(page,'effectif');
   assert.equal(await nav.effectifChoisi(page,'cuisine'),'calcule',version+' : la cuisine se calcule');
   let e=await effectif('cu');
   assert.ok(e&&e.hommeMinutes>0,version+' : un effectif calculé');
   assert.equal(e.personnes,Math.ceil(e.hommeMinutes/(e.poste*e.rendement)-1e-9),'homme-minutes ÷ poste, arrondi au-dessus');
   assert.equal((await equipe('cu')).personnes,e.personnes,'l’équipe porte l’effectif calculé');
   // v1 (évolution 22 b) : « Services et équipes » ne montre aucun résultat — la fiche de l'équipe, ouverte par sa ligne
   // du tableau, dit « calculé », sans nombre ; le tableau aussi. v2 : la fiche du service donne l'effectif calculé.
   if(version==='v1'){
    assert.equal(await page.locator(`${M} .se-equipes tr[data-se-equipe=cu] td`).nth(2).innerText(),'calculé',version+' : le tableau dit « calculé »');
    await nav.equipe(page,'cu');
    assert.equal(await page.locator(`${M} [data-at="cu"] .at-pers-calc output`).first().innerText(),'calculé',version+' : sa fiche aussi, sans nombre');
    assert.equal(await page.locator(`${M} [data-at-calcule]`).count(),0,version+' : aucun effectif calculé à l’écran');
   }else assert.equal(await page.locator(`${M} [data-at="cu"] [data-at-calcule="cu"]`).first().innerText(),String(e.personnes));
   assert.equal(await page.locator(`${M} .mu-equipe-tete [data-at="cu"] [data-at-champ=personnes], ${M} [data-at="cu"] .mu-equipe-tete [data-at-champ=personnes]`).count(),0,'pas de champ à saisir');
   assert.match(await page.locator(`${M} [data-at="cu"] .at-pers-calc`).first().innerText(),/calculé/);

   // 2. Elle prépare une commande de plus : le travail monte, l'effectif suit.
   const libre=page.locator(`${M} [data-at="cu"] [data-mu-cocher]:not(:disabled):not(:checked)`).first();
   assert.ok(await libre.count(),'une commande à cocher');
   await libre.click();await attendre();
   const e2=await effectif('cu');
   assert.ok(e2.hommeMinutes>e.hommeMinutes,version+' : plus de travail');
   assert.equal(e2.personnes,Math.ceil(e2.hommeMinutes/(e2.poste*e2.rendement)-1e-9));
   assert.equal((await equipe('cu')).personnes,e2.personnes);

   // 3. Minutes de travail : l'effectif calculé se lit, il ne se saisit pas.
   if(version==='v1'){
    // v1 (évolution 22 b) : la vue d'ensemble des temps par vol a quitté l'écran ; son classeur porte l'effectif calculé
    // de l'équipe, et sa fiche ne le fait pas saisir.
    const dansLeClasseur=await page.evaluate(()=>{for(const l of OrlyEchanges.recapManMinutes(Sim.reglages.contexteRecap()).lignes)
      for(const c of Object.values(l.cellules))if(c.equipe&&c.equipe.id==='cu')return c.equipe.personnes;return null;});
    assert.equal(dansLeClasseur,e2.personnes,version+' : l’effectif calculé dans le classeur « Temps par vol »');
    await nav.equipe(page,'cu');
    assert.equal(await page.locator(`${M} [data-at="cu"] [data-at-champ=personnes]`).count(),0,version+' : pas de saisie dans sa fiche');
   }else{
   await nav.aller(page,'rg-recap');await attendre();
   assert.ok(await page.locator('[data-rg-calcule="cu"]').count()>0,version+' : l’effectif calculé dans le tableau');
   assert.equal(await page.locator('[data-rg-calcule="cu"]').first().innerText(),String(e2.personnes));
   assert.equal(await page.locator('[data-rg-champ=recap-pers][data-atelier="cu"]').count(),0,version+' : pas de saisie dans le tableau');
   }

   // 3 bis. Une équipe à part (06/10 : « le poste ne dépend pas forcément des vols ») :
   //        constante dans un service calculé, elle retrouve son effectif saisi.
   await nav.equipe(page,'cu');await attendre();
   const choix=page.locator(`${M} [data-at="cu"] [data-at-champ=effectif]`).first();
   assert.match(await choix.locator('option[value=""]').innerText(),/Comme le service \(dépend des vols\)/,version+' : par défaut, comme le service');
   await choix.selectOption('fixe');await attendre();
   assert.equal((await equipe('cu')).effectif,'fixe');
   assert.equal((await equipe('cu')).personnes,9,version+' : constante, elle retrouve ses 9 personnes saisies');
   assert.equal(await effectif('cu'),null,'plus calculée');
   assert.equal(await page.locator(`${M} [data-at="cu"] [data-at-champ=personnes]`).count()>0,true,'son effectif se saisit');
   await page.locator(`${M} [data-at="cu"] [data-at-champ=effectif]`).first().selectOption('');await attendre();
   assert.equal((await equipe('cu')).effectif,undefined);
   assert.equal((await equipe('cu')).personnes,e2.personnes,'revenue au service : calculée à nouveau');

   // 3 ter. « Effectif imposé (essai) » : les minutes par vol s'appliquent à l'effectif saisi.
   // (L'effectif du service se règle dans sa fiche ; les personnes de l'équipe, dans la sienne — évolution 22 b.)
   await nav.choisirEffectif(page,'cuisine','impose');
   assert.equal(await page.evaluate(()=>Sim.ateliers.state.effectifs.cuisine),'impose');
   assert.equal(await effectif('cu'),null,version+' : imposé, pas calculé');
   await nav.equipe(page,'cu');
   const imp=page.locator(`${M} [data-at="cu"] [data-at-champ=personnes]`).first();
   await imp.fill('9');await imp.dispatchEvent('change');await attendre();
   assert.ok(await page.evaluate(()=>{const l=Sim.ateliers.resultat.lots.filter(x=>x.atelier==='cu');return l.length&&l.every(x=>x.hommeMinutes>0&&Math.abs(x.duree-x.hommeMinutes/9)<1e-6);}),
     version+' : durée = homme-minutes ÷ 9 personnes');
   await nav.choisirEffectif(page,'cuisine','calcule');
   assert.equal(await page.evaluate(()=>Sim.ateliers.state.effectifs.cuisine),'calcule');
   assert.equal((await equipe('cu')).personnes,e2.personnes,'décoché : calculé à nouveau');

   // 4. « Effectif constant » : l'effectif se saisit, et il reste.
   await nav.aller(page,'mu-services');
   await page.locator(`${M} [data-mu-choisir=cuisine]`).click();await attendre();
   await nav.choisirEffectif(page,'cuisine','fixe');
   assert.equal(await page.evaluate(()=>Sim.ateliers.state.effectifs.cuisine),'fixe');
   assert.equal(await effectif('cu'),null,version+' : plus de calcul');
   await nav.equipe(page,'cu');
   const champ=page.locator(`${M} [data-at="cu"] [data-at-champ=personnes]`).first();
   assert.equal(await champ.inputValue(),'9','elle retrouve l’effectif saisi avant le calcul : rien ne se perd');
   await champ.fill('7');await champ.dispatchEvent('change');await attendre();
   assert.equal((await equipe('cu')).personnes,7,version+' : l’effectif saisi reste');
   assert.equal(await page.evaluate(()=>Sim.ateliers.resultat.ateliers.find(a=>a.id==='cu').personnes),7,'la journée se joue avec lui');
   // Décochée : le calcul reprend.
   await nav.choisirEffectif(page,'cuisine','calcule');
   assert.equal((await equipe('cu')).personnes,e2.personnes,version+' : le calcul reprend');
   // Rechargé : le choix est gardé.
   await nav.choisirEffectif(page,'cuisine','fixe');
   await page.reload();await attendre();
   assert.equal(await page.evaluate(()=>Sim.ateliers.effectifConstant('cuisine')),true,'le choix se garde');

   // 5. CF départ food est constant par défaut : ses checkeurs gardent leur effectif.
   await nav.aller(page,'mu-services');
   await page.locator(`${M} [data-mu-choisir=handling]`).click();await attendre();await nav.section(page,'effectif');
   assert.equal(await nav.effectifChoisi(page,'handling'),'fixe',version+' : CF départ food est constant');
   await nav.equipe(page,'cf');
   assert.equal(await page.locator(`${M} [data-at="cf"] [data-at-champ=personnes]`).first().inputValue(),'3');
   await nav.service(page,'handling');
   assert.deepEqual(await page.evaluate(()=>['magasin','decontam','bobduty','appros','handling','cuisine','prepa','dotation'].filter(s=>!Sim.ateliers.effectifConstant(s))),
     ['prepa','dotation'],'constants par défaut : CF départ food, magasin, légumerie, duty free, appros (et la cuisine, cochée ici)');

   // 5 bis. Ses superviseurs / coordinateurs (06/10) : hors production, ils ne
   //        changent rien au calcul ; gardés au rechargement.
   const avantSup=await page.evaluate(()=>JSON.stringify([Sim.ateliers.resultat.lots,Sim.ateliers.resultat.indicateurs]));
   // Dans l'avancé de la fiche (étape 7) : replié, il dit ce qui y est réglé.
   // (v1, PROMPT 45c c : l'onglet « Réglages avancés » de la fiche ; rien ne se replie, aucun titre ne résume.)
   const avance=page.locator(`${M} [data-mu-section=avance]`);
   if(version==='v1'){
    assert.equal(await avance.evaluate(d=>d.hidden),true,version+' : l’avancé n’est pas l’onglet choisi');
    await nav.section(page,'avance');
   }else{
    assert.equal(await avance.evaluate(d=>d.open),false,version+' : l’avancé est replié');
    assert.match(await avance.locator('summary').innerText(),/rien de réglé/);
    await avance.locator('summary').click();await attendre();
   }
   const sup=page.locator(`${M} [data-mu-encadrement=handling]`);
   assert.equal(await sup.inputValue(),'0');
   await sup.fill('2');await sup.dispatchEvent('change');await attendre();
   assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.encadrement),{handling:2},version+' : 2 superviseurs à CF départ food');
   assert.equal(await page.evaluate(()=>JSON.stringify([Sim.ateliers.resultat.lots,Sim.ateliers.resultat.indicateurs])),avantSup,'la production ne change pas');
   if(version==='v1')assert.equal(await sup.inputValue(),'2',version+' : l’onglet le dit');
   else assert.match(await page.locator(`${M} [data-mu-section=avance] summary`).innerText(),/1 réglage : 2 superviseurs/,version+' : l’avancé dit ce qui y est réglé');
   await page.reload();await attendre();
   assert.equal(await page.evaluate(()=>Sim.ateliers.encadrement('handling')),2,'gardés au rechargement');

   // 5 ter. La cuisine, constante : ses postes n'ont pas d'heures par vol.
   await nav.aller(page,'mu-services');
   await page.locator(`${M} [data-mu-choisir=cuisine]`).click();await attendre();
   await nav.section(page,'temps');
   // (v1, PROMPT 45c c : la note de l'onglet est derrière le « ? » de la page.)
   assert.match((await page.locator(`${M} [data-mu-section=temps]`).innerText())+(version==='v1'?' '+await nav.aidePage(page):''),/pas d’heures par vol/,version+' : pas d’heures par vol à saisir');
   assert.doesNotMatch(await page.locator(`${M} .mu-afaire`).count()?await page.locator(`${M} .mu-afaire`).innerText():'',/heures de travail à remplir/);
   await nav.equipe(page,'cu');
   assert.equal(await page.locator(`${M} [data-at="cu"] [data-at-champ=heures]`).count(),0,'ni heures propres');
   assert.ok(await page.evaluate(()=>Sim.ateliers.resultat.lots.filter(l=>l.atelier==='cu').every(l=>l.hommeMinutes===0&&l.duree===0)),'ses commandes passent en temps nul');
   await nav.aller(page,'rg-recap');await attendre();
   assert.ok(!(await page.locator('#rg-recap .rg-recap-svc').allInnerTexts()).some(t=>/Cuisine/i.test(t)),version+' : pas de colonne Cuisine dans Heures de travail');
   await nav.aller(page,'mu-services');

   // 6. Une mise à disposition a aussi ses gens (06/10 : « 2 personnes aux appros,
   //    ce sont 2 personnes en tout sur la journée ») : constant, une présence chacune.
   await page.locator(`${M} [data-mu-choisir=appros]`).click();await attendre();
   const ajout=page.locator(`${M} [data-mu-action=equipe]`);if(await ajout.count()){await ajout.first().click();await attendre();}
   const ap=page.locator(`${M} .at-pers-jour [data-at-champ=personnes]`).first();
   assert.equal(await ap.count(),1,version+' : les personnes des appros se saisissent');
   await ap.fill('2');await ap.dispatchEvent('change');await attendre();
   assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.service==='appros').map(a=>[a.type,a.personnes])),[['dispo',2]]);
   // (v1, PROMPT 45c d : la note est derrière le « ? » de la page, avec les autres explications de la fiche.)
   const notePresence=version==='v1'?await (async()=>{await page.locator('#page-aide-btn').click();await attendre();
     const t=await page.locator('#page-aide').innerText();await page.locator('#page-aide-btn').click();await attendre();return t;})()
     :await page.locator(`${M} .at-pers-jour + .mini-note`).first().innerText();
   assert.match(notePresence,/2 × 8 h de présence \(dont 1 h de pause\) = 16 h de présence,\s+14 h de travail/);
   assert.match(await page.locator(`${M} .at-carte, ${M} .mu-carte`).first().innerText(),/2 pers\. sur la journée/);
   assert.equal(await page.evaluate(()=>(Sim.ateliers.resultat.effectifs||{})[Sim.ateliers.state.ateliers.find(a=>a.service==='appros').id]),undefined,'jamais calculé');

   // 7. La plonge a ses équipes hors tunnel (06/10), dont l'effectif suit les vols
   //    qui reviennent, ou se saisit (« Effectif constant »).
   await page.locator(`${M} [data-mu-choisir=plonge]`).click();await attendre();
   if(!(await page.evaluate(()=>Sim.ateliers.state.ateliers.some(a=>a.type==='lavage')))){await page.locator(`${M} [data-mu-action=equipe]`).first().click();await attendre();}
   await nav.effectif(page,'plonge');
   assert.notEqual(await nav.effectifChoisi(page,'plonge'),'fixe',version+' : à la plonge aussi, le choix « Effectif constant »');
   await page.locator(`${M} [data-mu-action=appui]`).click();await attendre();
   const ht=await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.type==='appui'&&a.service==='plonge'));
   assert.ok(ht&&/hors tunnel/.test(ht.nom),version+' : une équipe hors tunnel');
   // En heures par vol (08/10), gardées en minutes : 5 h = 300 min.
   await nav.equipe(page,ht.id);
   const min=page.locator(`${M} [data-at="${ht.id}"] [data-at-champ=appui-h][data-cie="*"]`);
   if(!(await min.count())){await page.locator(`${M} [data-at="${ht.id}"] button`).first().click();await attendre();}
   await min.fill('5');await min.dispatchEvent('change');await attendre();
   const eh=await effectif(ht.id);
   assert.ok(eh&&eh.retours&&eh.vols>0,version+' : elle compte les vols qui reviennent '+JSON.stringify(eh));
   assert.equal(eh.hommeMinutes,300*eh.vols);
   assert.equal(eh.personnes,Math.ceil(eh.hommeMinutes/(eh.poste*eh.rendement)-1e-9));
   assert.equal(eh.poste,420,'un poste de 8 h dont 1 h de pause : 7 h de travail');
   assert.equal((await equipe(ht.id)).personnes,eh.personnes);
   // (v1, PROMPT 45c d : une note de la fiche d'une équipe, si elle est longue, est derrière le « ? » : nav.note la lit.)
   assert.match(await nav.note(page,page.locator(`${M} [data-at="${ht.id}"] .at-appui-note`)),new RegExp(eh.vols+' vols?'));
   // Effectif constant : elle reprend l'effectif saisi.
   await nav.choisirEffectif(page,'plonge','fixe');
   assert.equal((await equipe(ht.id)).personnes,1,version+' : constant, l’effectif saisi revient');
   assert.equal(await page.locator(`${M} [data-at="${ht.id}"] [data-at-champ=appui-h]`).count(),0,'plus d’heures par vol à saisir');
  }
  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('effectif-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
