/* Évolution 30 (b) — plus de vols d'exemple d'office (sim.js, vols-enregistres.js). À 1 366 × 768 :
 *   1. un navigateur neuf : 0 vol, l'accueil et son guide, dont l'étape des vols est « à faire » ; rien n'est enregistré ;
 *   2. l'unité fictive restaurée, sans programme : 0 vol sur chaque page du menu ; chaque page de « Lire » dit une seule
 *      chose à la place de son contenu, avec le bouton « Programme des vols », qui y mène ; les autres pages s'ouvrent ;
 *      « Contrôles » garde « il ne manque que les vols » ; aucune erreur de page ; le calcul se fait, vide ;
 *   3. à 0 vol avec une commande fixe : ses lots, et eux seuls ; le nombre de vols reste 0 ; la Synthèse montre la journée
 *      des commandes fixes, la barre du haut dit « commandes fixes seules » (retouche 44.1) ; défaite, « Aucun vol » revient ;
 *   4. « Charger des vols d'exemple » n'est proposé qu'à 0 vol ; chargés, ils sont dits « vols d'exemple », s'enregistrent
 *      sous leur marque et restent après une actualisation ; ↶ les retire, ↷ les remet ;
 *   5. ils n'entrent pas dans la liste des compagnies faite ensuite ;
 *   6. après un import, le geste n'est plus proposé ; « Retirer les vols », une actualisation, la restauration d'une
 *      sauvegarde : rien ne charge les vols d'exemple à la place de l'utilisateur.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const OPTIONS={headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})};
const CLE='ory-vols-v1';
const MESSAGE='Aucun vol. Importez votre programme pour lire cette page.';
/** Les pages de « Lire » sans programme daté (« Période » n'est au menu qu'avec lui), et celles de « Régler ». */
const LIRE=['j-chiffres','j-plan','at-planning','at-repas','v-departs','j-stocks','j-details','j-comparer'];
const REGLER=['mu-commandes','mu-services','mu-flux','v-programme','v-planche','rg-simulation','mu-pas','u-sauvegarde'];

/** Ce que la page tient des vols, et ce que le navigateur en garde. */
const vols=page=>page.evaluate(cle=>({nom:document.getElementById('source-label').textContent,compte:document.getElementById('source-count').textContent,
  charges:document.getElementById('vols-charges').hidden?'':document.getElementById('vols-charges').textContent,n:Sim.dataCourante.length,
  exemple:!document.getElementById('vols-exemple').hidden,retirer:!document.getElementById('vols-retirer').hidden,entree:localStorage.getItem(cle)}),CLE);
/** La journée calculée : ses convives par commande ; la compagnie de chaque lot qui dure (celle de ses commandes, ou
 *  celle de son vol : un chargement, une plonge) ; ses vols. */
const journee=page=>page.evaluate(()=>{const r=Sim.ateliers.resultat;
  return {ok:r.ok!==false,convives:Object.fromEntries(Object.entries(r.parClasse||{}).filter(([,c])=>c&&c.pax>0).map(([id,c])=>[id,c.pax])),
    lots:(r.lots||[]).filter(l=>l.fin>l.debut).map(l=>[...new Set([...(l.classes||[]).map(c=>String(c).split('/')[0]),...(l.cie?[String(l.cie)]:[])])].join('+')),vols:(r.vols||[]).length};});
/** Ce que la page montre : le message de 0 vol et son bouton, ce qui reste visible dans la zone de travail. */
const ecran=page=>page.evaluate(()=>{const vu=e=>e.getClientRects().length>0,a=document.getElementById('aucun-vol');
  return {message:vu(a)?a.querySelector('p').textContent:null,bouton:vu(a)?[...a.querySelectorAll('button')].map(b=>b.textContent.trim()+' → '+b.dataset.page):[],
    reste:[...document.querySelectorAll('#workspace>.col-plan>*,#workspace>aside')].filter(vu).map(e=>e.id).filter(id=>id!=='tete-page'&&id!=='aucun-vol'),
    intro:[...document.querySelectorAll('#tete-page .view-intro,#so-outils')].some(vu),titre:document.getElementById('tete-titre').textContent,
    sous:document.body.dataset.sous,defile:document.scrollingElement.scrollHeight-innerHeight};});
const pret=async page=>{await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.onglets&&Sim.commandes);await page.waitForTimeout(400);};
const recharger=async(page,id)=>{await page.reload();await pret(page);if(id){await nav.aller(page,id);await page.waitForTimeout(200);}};
const suivre=(page,erreurs)=>{page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());};

(async()=>{
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-zero-vol-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const browser=await chromium.launch(OPTIONS);
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();suivre(page,erreurs);

  /* ---- 1. un navigateur neuf : 0 vol ------------------------------------------------------------------------------------ */
  await page.goto(URL_V1);await pret(page);
  let v=await vols(page);
  assert.deepEqual([v.nom,v.compte,v.n,v.entree],['Aucun vol','0 départs · 0 retours',0,null],'un navigateur neuf : 0 vol, rien d’enregistré');
  assert.equal(await page.evaluate(()=>document.body.dataset.vue),'accueil','il s’ouvre sur l’accueil');
  const etape=await page.evaluate(()=>{const e=[...document.querySelectorAll('#view-accueil [data-etape]')].find(x=>/vols/i.test(x.textContent));
    return e?{etat:e.dataset.etat||e.className,texte:e.textContent.replace(/\s+/g,' ').trim()}:null;});
  assert.ok(etape,'le guide de l’accueil a son étape des vols');
  assert.match(etape.etat,/afaire/,'l’étape des vols est « à faire » : '+JSON.stringify(etape));
  assert.match(etape.texte,/aucun vol/i,'elle dit « aucun vol » : '+etape.texte);
  assert.doesNotMatch(etape.texte,/exemple/i,'et ne parle pas de vols d’exemple');

  /* ---- 2. l'unité fictive, sans programme : 0 vol sur chaque page du menu ------------------------------------------------ */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeComplete(),'j-chiffres');await pret(page);
  v=await vols(page);
  assert.deepEqual([v.nom,v.compte,v.n,v.entree],['Aucun vol','0 départs · 0 retours',0,null],'restaurer une sauvegarde ne charge aucun vol');
  const vide=await journee(page);
  assert.deepEqual(vide,{ok:true,convives:{},lots:[],vols:0},'à 0 vol, le calcul se fait : aucune commande, aucun lot qui dure');
  for(const id of LIRE){
   await nav.aller(page,id);await page.waitForTimeout(250);
   const e=await ecran(page);
   assert.equal(e.sous,id,id+' s’ouvre');
   assert.deepEqual([e.message,e.bouton],[MESSAGE,['Programme des vols → v-programme']],id+' : le message et son bouton');
   assert.deepEqual([e.reste,e.intro],[[],false],id+' : une seule chose, à la place du contenu');
   assert.ok(e.titre.length>0&&e.defile<=0,id+' : son titre reste, la fenêtre ne défile pas');
   assert.equal((await vols(page)).n,0,id+' : 0 vol');
  }
  for(const id of REGLER){
   await nav.aller(page,id);await page.waitForTimeout(250);
   const e=await ecran(page);
   assert.equal(e.sous,id,id+' s’ouvre');
   assert.deepEqual([e.message,e.reste.length>0],[null,true],id+' : la page est la sienne, sans le message');
   assert.equal((await vols(page)).n,0,id+' : 0 vol');
  }
  assert.equal(await page.locator('#menu [data-entree="j-periode"]').count(),0,'sans programme daté, « Période » n’est pas au menu');
  // Le bouton du message mène à « Programme des vols ».
  await nav.aller(page,'j-chiffres');await page.locator('#aucun-vol button').click();await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'v-programme','le bouton mène à « Programme des vols »');
  assert.equal(await page.locator('#vols-jour').innerText().then(t=>/Aucun vol : importez votre programme\./.test(t)),true,'« Les vols du jour » : aucun vol');
  // « Contrôles » garde « il ne manque que les vols », et rien n'y parle de vols d'exemple.
  await nav.aller(page,'mu-pas');await page.waitForTimeout(300);
  const controles=await page.locator('#mu-pas').innerText();
  assert.match(controles,/Le site est prêt : il ne manque que les vols/,'« Contrôles » : il ne manque que les vols');
  assert.doesNotMatch(controles,/vols d’exemple/,'« Contrôles » ne parle pas de vols d’exemple');

  /* ---- 3. à 0 vol avec une commande fixe : ses lots, et eux seuls -------------------------------------------------------- */
  await nav.aller(page,'mu-commandes');await page.waitForTimeout(200);
  await page.locator('#mu-commandes [data-co-action="ouvrir-ajout"]').click();await page.waitForTimeout(200);
  await page.keyboard.type('cantine');await page.locator('#mu-commandes [data-co-champ="type"][value="fixe"]').check();
  await page.locator('#mu-commandes [data-co-action="valider"]').click();await page.waitForTimeout(600);
  await page.locator('#mu-commandes [data-co-ouvrir="CANTINE"]').click();await page.waitForTimeout(300);
  const quantite=page.locator('#mu-commandes [data-co-fixe="YC"][data-co-fixe-champ="quantite"]');
  await quantite.fill('80');await quantite.press('Enter');await page.waitForTimeout(800);
  const fixe=await journee(page);
  assert.deepEqual(fixe.convives,{'CANTINE/YC':80},'la commande fixe donne ses départs : 80 convives, et rien d’autre');
  assert.ok(fixe.lots.length>=3&&fixe.lots.every(l=>l==='CANTINE'),'ses lots (la préparation, le chargement, la plonge), et eux seuls : '+JSON.stringify(fixe.lots));
  v=await vols(page);
  assert.deepEqual([v.nom,v.n,v.entree],['Aucun vol',0,null],'le programme reste vide');
  assert.match(v.compte,/^0 départs · 0 retours · 1 départ fixe$/,'le nombre de vols ne compte pas le départ fixe : '+v.compte);
  // Retouche 44.1 : à 0 vol, une commande fixe se lit — la Synthèse montre la journée de ses départs (avant : « Aucun vol »).
  await nav.aller(page,'j-chiffres');await page.waitForTimeout(250);
  const avecFixe=await ecran(page);
  assert.deepEqual([avecFixe.message,avecFixe.reste,avecFixe.defile<=0],[null,['journee-chiffres'],true],'à 0 vol avec une commande fixe, la Synthèse montre la journée des commandes fixes');
  assert.equal(await page.locator('#vols-origine').innerText(),'commandes fixes seules','la barre du haut dit « commandes fixes seules »');
  // ↶ deux fois : la quantité, puis la compagnie.
  await nav.aller(page,'mu-commandes');
  for(let i=0;i<4&&await page.evaluate(()=>(Sim.ateliers.state.compagnies||[]).some(c=>c.nom==='CANTINE'));i++){await page.locator('#btn-annuler').click();await page.waitForTimeout(500);}
  assert.deepEqual((await journee(page)).convives,{},'la commande fixe défaite : de nouveau vide');
  await nav.aller(page,'j-chiffres');await page.waitForTimeout(250);
  assert.equal((await ecran(page)).message,MESSAGE,'défaite : la Synthèse dit de nouveau « Aucun vol »');
  assert.equal(await page.locator('#vols-origine').innerText(),'aucun vol','la barre du haut dit de nouveau « aucun vol »');

  /* ---- 4. « Charger des vols d'exemple » : sur demande, à 0 vol seulement ------------------------------------------------- */
  await nav.aller(page,'v-programme');await page.waitForTimeout(200);
  v=await vols(page);
  assert.deepEqual([v.exemple,v.retirer],[true,false],'à 0 vol : « Charger des vols d’exemple » est proposé, « Retirer les vols » non');
  await page.locator('#vols-exemple').click();await page.waitForTimeout(600);
  const exemple=await vols(page);
  assert.match(exemple.nom,/^Vols d’exemple/,'ils sont dits « vols d’exemple » : '+exemple.nom);
  assert.match(exemple.charges,/^\d+ vols d’exemple, chargés le \d\d\/\d\d à \d\d:\d\d$/,'« Programme des vols » dit ce qui est chargé : '+exemple.charges);
  assert.ok(exemple.n>0,'des vols sont chargés');
  assert.deepEqual([exemple.exemple,exemple.retirer],[false,true],'chargés : le geste n’est plus proposé, « Retirer les vols » l’est');
  const marque=JSON.parse(exemple.entree);
  assert.deepEqual([marque.schema,marque.source,Object.keys(marque).sort()],['ory-vols','exemple',['importeLe','schema','source','version']],'ils s’enregistrent sous leur marque, sans leurs lignes');
  await nav.aller(page,'j-chiffres');await page.waitForTimeout(250);
  assert.equal((await ecran(page)).message,null,'avec des vols, la Synthèse montre son contenu');
  const avecExemple=await journee(page);
  assert.ok(Object.keys(avecExemple.convives).length>0,'la journée d’exemple se calcule');
  await recharger(page,'v-programme');
  const relu=await vols(page);
  assert.deepEqual([relu.nom,relu.charges,relu.n,relu.entree],[exemple.nom,exemple.charges,exemple.n,exemple.entree],'après une actualisation : ils sont là, et dits « vols d’exemple »');
  assert.deepEqual(await journee(page),avecExemple,'le même résultat');
  // ↶ n'est plus offert après une actualisation ; « Retirer les vols » les retire, ↶ les rend, ↷ les retire de nouveau.
  await page.locator('#vols-retirer').click();await page.waitForTimeout(500);
  assert.deepEqual([(await vols(page)).n,(await vols(page)).entree],[0,null],'« Retirer les vols » : 0 vol');
  await page.locator('#btn-annuler').click();await page.waitForTimeout(500);
  assert.deepEqual([(await vols(page)).nom,(await vols(page)).entree],[exemple.nom,exemple.entree],'↶ rend les vols d’exemple');
  await page.locator('#btn-retablir').click();await page.waitForTimeout(500);
  assert.deepEqual([(await vols(page)).nom,(await vols(page)).n],['Aucun vol',0],'↷ les retire de nouveau');
  await recharger(page,'v-programme');
  assert.deepEqual([(await vols(page)).nom,(await vols(page)).n,(await vols(page)).entree],['Aucun vol',0,null],'retirés, puis une actualisation : toujours 0 vol');

  /* ---- 5. les vols d'exemple n'entrent pas dans la liste faite ensuite ---------------------------------------------------- */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'v-programme');await pret(page);
  assert.equal(await page.evaluate(()=>Sim.ateliers.state.compagnies===undefined||Sim.ateliers.state.compagnies===null),true,'une unité sans liste');
  await page.locator('#vols-exemple').click();await page.waitForTimeout(600);
  const duProgramme=await page.evaluate(()=>[...new Set(Sim.dataCourante.filter(x=>!x.essai).map(x=>String(x.cie).toUpperCase()))]);
  assert.ok(duProgramme.length>0,'les vols d’exemple ont leurs compagnies');
  await nav.aller(page,'mu-pas');await page.waitForTimeout(300);
  await page.locator('#mu-pas [data-ct-action=faire-liste]').click();await page.waitForTimeout(700);
  const liste=await page.evaluate(()=>(Sim.ateliers.state.compagnies||[]).map(c=>String(c.nom).toUpperCase()));
  assert.ok(liste.length>0,'la liste est faite');
  assert.deepEqual(liste.filter(nom=>duProgramme.includes(nom)),[],'aucune compagnie des vols d’exemple n’y entre : '+liste.join(' '));

  /* ---- 6. après un import, le geste n'est plus proposé ; rien ne charge les vols d'exemple ------------------------------- */
  await F.importerVols(page,nav,fichier,'vols-fictifs.csv',F.volsCsv());
  v=await vols(page);
  assert.deepEqual([v.nom,v.exemple,v.retirer,JSON.parse(v.entree).source],['vols-fictifs.csv',false,true,'programme'],'après un import : « Charger des vols d’exemple » n’est plus proposé');
  await recharger(page,'v-programme');
  assert.equal((await vols(page)).exemple,false,'ni après une actualisation');
  await page.locator('#vols-retirer').click();await page.waitForTimeout(500);
  v=await vols(page);
  assert.deepEqual([v.nom,v.n,v.exemple,v.entree],['Aucun vol',0,true,null],'« Retirer les vols » : 0 vol, pas les vols d’exemple ; le geste revient');
  await recharger(page,'j-chiffres');
  assert.deepEqual([(await vols(page)).n,(await ecran(page)).message],[0,MESSAGE],'après une actualisation : toujours 0 vol');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('zero-vol-browser : ok — un navigateur neuf et une unité restaurée s’ouvrent à 0 vol ; chaque page de « Lire » dit « Aucun vol » avec son bouton, les autres s’ouvrent ; '
    +'une commande fixe donne ses lots, et eux seuls, que la Synthèse montre ; les vols d’exemple ne se chargent que sur demande, se disent, restent, et n’entrent pas dans la liste ; après un import, le geste n’est plus proposé');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
