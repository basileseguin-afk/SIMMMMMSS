/* Banc d'essai, évolution 9, dans la page : l'équipe d'un robot, dans un
 * service à effectif calculé, prend ses personnes du barème propre de son
 * service.
 *   - Le Robot posé sous le Montage reprend son barème : ces minutes ne sont pas
 *     les siennes, il garde son effectif saisi et le récap montre son débit ;
 *   - ses heures par vol se saisissent dans Barème, comme pour un autre
 *     service : l'effectif se calcule, « calculé » dans sa fiche, ses heures par
 *     vol au récap ;
 *   - « Effectif » : « Constant (saisi) » lui rend son effectif saisi ; ses heures
 *     par vol retirées aussi, et la journée affichée se joue déjà avec lui ;
 *   - sa ligne va toujours à son débit ;
 *   - l'export du barème lui donne ses lignes.
 * Vols, compagnies et équipes de la démonstration (fictifs). */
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
 const robot=()=>page.evaluate(()=>{const z=Sim.editor.state.zones.find(z=>/^robot$/i.test(z.nom));return Sim.ateliers.state.ateliers.find(a=>a.service===z.id);});
 const effectif=id=>page.evaluate(id=>(Sim.ateliers.resultat.effectifs||{})[id]||null,id);
 const duree=id=>page.evaluate(id=>Sim.ateliers.resultat.lots.filter(l=>l.atelier===id).reduce((n,l)=>n+(l.fin-l.debut),0),id);
 const fiche=async id=>{await nav.reglagesEquipe(page,id);await attendre();};
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await nav.pret(page);
  // Une organisation décrite : le Robot remplace le Montage pour TX, CRL et FBU Économie (robot-browser).
  // Chaque étape attend son effet, pas un délai (correction 18 c) : le bouton « créer son chemin », le chemin créé et
  // enregistré, la page redémarrée, le Robot posé.
  // (Évolution 22 c : le chemin à part d'une commande se demande au modèle — nav.creerChemin.)
  await nav.aller(page,'mu-flux');
  for(const c of ['TX/YC','CRL/YC']){
    assert.equal(await nav.creerChemin(page,c),true,c+' : son chemin se crée');
    await page.waitForFunction(c=>!!OrlyParcours.cheminDe(Sim.ateliers.state,c),c);
    await nav.enregistre(page,'ory-ateliers-v1',(v,c)=>!!(v.parcoursClasse&&v.parcoursClasse[c]),c);
  }
  // Une sauvegarde d'avant (évolution 55 a) : sans marque de mise à niveau ; une unité neuve naît avec le Robot déjà fait.
  await page.evaluate(()=>Sim.ateliers.changer(()=>{delete Sim.ateliers.state.migrations;},''));
  await nav.enregistre(page,'ory-ateliers-v1',v=>!v.migrations);
  await nav.recharger(page);
  // Au redémarrage, le site pose le Robot (une organisation décrite) : on l'attend.
  await page.waitForFunction(()=>{const z=Sim.editor.state.zones.find(z=>/^robot$/i.test(z.nom));return !!z&&Sim.ateliers.state.ateliers.some(a=>a.service===z.id);},null,{timeout:60000});
  let a=await robot();
  assert.ok(a,'le Robot est posé');
  const rid=a.service,id=a.id;
  await page.evaluate(id=>Sim.ateliers.changer(()=>{const x=Sim.ateliers.state.ateliers.find(y=>y.id===id);x.personnes=5;x.personnesMin=2;delete x.personnesSaisies;},''),id);
  await attendre();

  // 1. Le barème repris du Montage n'est pas le sien : son effectif saisi, son débit au récap.
  assert.ok(await page.evaluate(id=>Sim.ateliers.robotCalcule(Sim.ateliers.state.ateliers.find(a=>a.id===id)),id),'son service se calcule');
  assert.equal(await effectif(id),null,'pas de calcul sur les minutes du Montage');
  assert.equal((await robot()).personnes,5);
  const dureeSaisi=await duree(id);
  await fiche(id);
  assert.equal(await page.locator(`[data-at="${id}"] [data-at-champ=personnes]`).count()>0,true,'son effectif se saisit');
  // (Évolution 22 b : la vue d'ensemble des temps par vol a quitté l'écran ; le débit du robot se règle dans sa fiche.)
  assert.equal(await page.locator(`#mu-services [data-at="${id}"] [data-at-champ=debit]`).count()>0,true,'sa fiche montre son débit');

  // 2. Ses heures par vol, dans Barème, comme pour un autre service : 1 h par vol en Économie.
  //    (Dans la fiche de son service, section « Ses temps par vol et ses débits » — évolution 22 b.)
  const temps=async()=>{await nav.service(page,rid);await nav.section(page,'temps');await attendre();};
  await temps();
  const yc=`#mu-services [data-rg-champ=heures][data-service="${rid}"][data-cle="*/YC"]`;
  await page.fill(yc,'1');await page.dispatchEvent(yc,'change');await attendre();
  assert.equal(await page.evaluate(rid=>Sim.reglages.etat.bareme[rid]['*/YC'],rid),60,'gardée en minutes');
  const e=await effectif(id);
  assert.ok(e,'l’effectif se calcule');
  const vols=await page.evaluate(()=>Sim.ateliers.resultat.classes.filter(c=>['TX/YC','CRL/YC','FBU/YC'].includes(c.id)).reduce((n,c)=>n+c.vols.length,0));
  assert.equal(e.hommeMinutes,60*vols,'1 h × ses vols');
  assert.equal(e.personnes,Math.max(2,Math.ceil(e.hommeMinutes/(e.poste*e.rendement)-1e-9)),'÷ poste, arrondi au-dessus, au moins son minimum');
  a=await robot();
  assert.deepEqual([a.personnes,a.personnesSaisies],[e.personnes,5],'le robot porte l’effectif calculé, son effectif saisi est gardé');
  assert.equal(await duree(id),dureeSaisi,'la ligne va toujours à son débit');
  await fiche(id);
  assert.match(await page.locator(`[data-at="${id}"] .at-pers-calc`).first().innerText(),/calculé/);
  // « Services et équipes » ne montre aucun résultat (évolution 22 b) : « calculé », sans le nombre ; plus de champ à saisir.
  assert.equal(await page.locator(`#mu-services [data-at="${id}"] [data-at-calcule]`).count(),0,'le nombre calculé se lit dans les résultats');
  assert.equal(await page.locator(`#mu-services [data-at="${id}"] [data-at-champ=personnes]`).count(),0,'son effectif ne se saisit plus');
  await temps();
  assert.equal(await page.locator(yc).inputValue(),'1','ses heures par vol, dans la fiche de son service');

  // 3. « Constant (saisi) » : son effectif saisi revient ; « comme le service » : calculé à nouveau.
  await fiche(id);
  const choix=page.locator(`[data-at="${id}"] [data-at-champ=effectif]`).first();
  // (Retouche 56.1 b : dans « Ses shifts », le libellé court ; la phrase entière, en infobulle et dans l'aide du champ.)
  assert.equal(await choix.locator('option[value=""]').innerText(),'comme le service');
  assert.match(await choix.locator('option[value=""]').getAttribute('title'),/^Comme le service \(calculé s’il a des temps par vol\)$/);
  assert.match(await choix.getAttribute('title'),/comme le service \(calculé s’il a des temps par vol\)/);
  await choix.selectOption('fixe');await attendre();
  a=await robot();
  assert.deepEqual([a.effectif,a.personnes,a.personnesSaisies],['fixe',5,undefined],'constant : ses 5 personnes saisies');
  assert.equal(await effectif(id),null);
  await page.locator(`[data-at="${id}"] [data-at-champ=effectif]`).first().selectOption('');await attendre();
  assert.equal((await robot()).personnes,e.personnes,'revenu au service : calculé');

  // 4. Le barème exporté lui donne ses lignes : son service lit le barème.
  assert.ok(!(await page.evaluate(()=>Sim.reglages.a.sansBareme())).includes(rid));

  // 5. Tout survit au rechargement.
  await page.reload();await page.waitForTimeout(700);
  assert.equal((await effectif(id)).personnes,e.personnes);

  // 6. Ses heures par vol retirées : son effectif saisi revient, et la journée affichée se joue déjà avec lui.
  await temps();
  await page.fill(yc,'');await page.dispatchEvent(yc,'change');await attendre();
  assert.equal(await effectif(id),null,'plus de calcul');
  a=await robot();
  assert.deepEqual([a.personnes,a.personnesSaisies],[5,undefined],'ses 5 personnes saisies');
  assert.equal(await page.evaluate(id=>Sim.ateliers.resultat.ateliers.find(x=>x.id===id).personnes,id),5,'la journée affichée, avec ses 5 personnes');

  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('robot-calcule-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
