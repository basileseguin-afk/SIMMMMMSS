/* Évolution 28 (d) — la fiche d'une commande, dans « Commandes » (v1), à 1 366 × 768, sur l'unité fictive complète
 * (EST · Économie sans équipe à la préparation) et un programme daté fictif de deux jours :
 *   1. un clic sur une rangée ouvre la fiche : la liste à gauche, resserrée (la compagnie, la classe, ce jour), la fiche
 *      à droite ; un seul bouton plein ; Échap la referme ; la pastille d'une compagnie ouvre toujours son panneau ;
 *   2. sans geste, la sauvegarde ne change pas ;
 *   3. le temps par vol : changé dans la fiche, il se lit dans le tableau de tous les temps et dans « Ses temps par vol »
 *      de son service ; changé là, il se lit dans la fiche ;
 *   4. choisir une équipe à une étape « à compléter » fait disparaître le point de « Contrôles » ; « ↶ » le rend ;
 *   5. changer de chemin change les rangées ;
 *   6. « Copier d'une autre commande » : le même chemin, les mêmes équipes, les mêmes temps ; « ↶ » rend la sauvegarde
 *      d'avant, en un pas ;
 *   7. « Ôter de la liste » ôte la classe de la liste, en un pas (« Retirer » jusqu'à la retouche 45b.1 c) ; les liens mènent à l'équipe, au chemin, au tableau de tous
 *      les temps ; « Se fournit chez » n'est plus un lien : une case par fournisseur (évolution 33,
 *      tests/fiche-fournisseurs-browser.cjs) ;
 *   8. la fiche d'une commande fixe : « fixe : 80 par jour, départ 11:30 ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),H=require('./depart-par-compagnie-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const CSV=F.volsDatesCsv(2,'2031-03-03');
const M='#mu-commandes';
/** L'unité fictive complète, EST · Économie sans équipe à la préparation : une étape à compléter, un point de « Contrôles ». */
const UNITE=(()=>{const s=F.sauvegardeComplete(),pr=s.contenu['ory-ateliers-v1'].ateliers.find(a=>a.id==='pr');pr.lots=pr.lots.filter(l=>!l.includes('EST/YC'));return s;})();

/** Les parties d'une sauvegarde, telles que sim.js les exporte (`PARTIES`). */
const CLES=[...fs.readFileSync(path.resolve(__dirname,'../sim.js'),'utf8').match(/const PARTIES = \[([\s\S]*?)\n\];/)[1].matchAll(/cle:\s*'([^']+)'/g)].map(m=>m[1]);
/** Dans la page : la sauvegarde telle que « Fichiers » l'exporte, sans sa date. */
const SAUVEGARDE=cles=>{const c={};for(const cle of cles){let b=null;try{b=localStorage.getItem(cle);}catch(e){/* indisponible */}
  if(!b)continue;c[cle]=JSON.parse(b);if(cle==='orly-plan-v3'&&window.OrlyPlanMenage)c[cle]=OrlyPlanMenage.sansStockagesVides(c[cle]).plan;}return c;};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const sauvegarde=()=>page.evaluate(SAUVEGARDE,CLES);
  const fiche=page.locator(`${M} .co-fiche`);
  /** La fiche d'une commande : un clic sur sa rangée, dans « Commandes ». */
  const ouvrir=async id=>{
    await nav.aller(page,'mu-commandes');await attendre(250);
    // Le récap des temps ouvert (évolution 28 e) : la vue « Liste » d'abord.
    if(await page.locator(`${M} [data-co-vue="liste"][aria-pressed="false"]`).count()){await page.locator(`${M} [data-co-vue="liste"]`).click();await attendre(300);}
    if(await page.locator(`${M} .cf[data-cf="${id}"]`).count())return;
    await page.locator(`${M} tr[data-co-commande="${id}"] td`).last().click();await attendre(300);
    assert.equal(await page.locator(`${M} .cf[data-cf="${id}"]`).count(),1,id+' : sa fiche s’ouvre');
  };
  const annuler=async()=>{await page.locator('#btn-annuler').click();await attendre(700);};
  const bareme=(s,cle)=>page.evaluate(([s,cle])=>(Sim.reglages.etat.bareme[s]||{})[cle],[s,cle]);
  const champ=(s,id)=>fiche.locator(`input[data-rg-champ="recap"][data-service="${s}"][data-classe="${id}"]`);
  /** « Tous les temps par vol » : l'entrée de « Services et équipes », qui mène au récap des temps de « Commandes » (évolution 28 e). */
  // (PROMPT 45c c : le lien « Tous les temps par vol : Commandes → », en tête de « Services et équipes ».)
  const tousLesTemps=async()=>{await nav.tousLesTemps(page);await attendre(400);};
  const trou=id=>page.evaluate(id=>(Sim.problemes.liste||[]).some(p=>p.code==='parcours-trou'&&(p.classes||[]).includes(id)),id);

  const site=await F.charger(page,nav,URL_V1,{sauvegarde:UNITE,csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.problemes);await attendre(400);
  const depart=await sauvegarde();

  /* 1. La fiche s'ouvre à droite de la liste, resserrée. */
  await ouvrir('NORD/BC');
  assert.match(await fiche.locator('.cf-titre').innerText(),/NORD[\s\S]*Business/);
  assert.match(await fiche.locator('.cf-jour').innerText(),/^\d+ vols? ce jour, prête avant \d\d:\d\d$/);
  assert.deepEqual(await page.locator(`${M} .co-table thead th`).allInnerTexts(),['Compagnie','Classe','Ce jour'],'la liste à gauche : la compagnie, la classe, ce jour');
  assert.equal(await page.locator(`${M} tr.choisie[aria-current="true"]`).getAttribute('data-co-commande'),'NORD/BC');
  assert.deepEqual(await fiche.locator('.cf-table thead th').allInnerTexts(),['Étape','Équipe qui la prépare','Temps par vol','Se fournit chez','Sur la journée']);
  const etapes=await fiche.locator('tr[data-cf-etape]').evaluateAll(l=>l.map(r=>r.dataset.cfEtape));
  assert.deepEqual(etapes,await page.evaluate(()=>OrlyCommandeFiche.ordre(OrlyParcours.fluxDe(Sim.ateliers.state,'NORD/BC'))),'une rangée par étape de son chemin, dans l’ordre');
  assert.match(await fiche.locator('.cf-chemin').innerText(),/suivi aussi par \d+ autres commandes/);
  assert.match(await fiche.locator('.cf-total').innerText(),/^Total par vol [\d,]+ h · Sur la journée [\d,]+ h$/);
  const pleins=await page.evaluate(()=>{const a=getComputedStyle(document.documentElement).getPropertyValue('--ds-accent').trim(),s=document.createElement('span');s.style.color=a;document.body.append(s);const c=getComputedStyle(s).color;s.remove();
    return [...document.querySelectorAll('#workspace button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).backgroundColor===c).map(b=>b.textContent.trim());});
  assert.deepEqual(pleins,['+ Ajouter une compagnie'],'un seul bouton plein dans la page');
  assert.equal(await fiche.locator('details,[aria-expanded]').count(),0,'pas de section à déplier');
  // Règle 10, dans les deux thèmes : la fenêtre ne défile pas (la fiche défile dans sa colonne), aucun texte sous 13 px.
  for(const theme of ['clair','sombre']){
    const lu=await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;
      const petits=[],m=document.createTreeWalker(document.querySelector('#mu-commandes'),NodeFilter.SHOW_TEXT);
      for(let n=m.nextNode();n;n=m.nextNode()){const e=n.parentElement;if(!n.textContent.trim()||!e.getClientRects().length||e.closest('option,.sr-only'))continue;
        if(parseFloat(getComputedStyle(e).fontSize)<12.95)petits.push(n.textContent.trim().slice(0,30));}
      return {petits,haut:document.scrollingElement.scrollHeight-innerHeight,large:document.scrollingElement.scrollWidth-innerWidth};},theme);
    assert.deepEqual(lu,{petits:[],haut:0,large:0},'la fiche, thème '+theme+' : aucun texte sous 13 px, la fenêtre ne défile pas');
  }
  await page.evaluate(()=>{delete document.documentElement.dataset.theme;});
  await page.keyboard.press('Escape');await attendre(200);
  assert.equal(await fiche.count(),0,'Échap referme la fiche');
  assert.equal(await page.locator(`${M} .co-table thead th`).count(),5,'la liste entière revient');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.coCommande),'NORD/BC','le clavier revient sur sa rangée');
  await page.keyboard.press('Enter');await attendre(250);
  assert.equal(await page.locator(`${M} .cf[data-cf="NORD/BC"]`).count(),1,'au clavier, Entrée l’ouvre');
  // Un nom tapé dans « Ajouter » : un clic sur une rangée ne l'efface pas.
  await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).click();await attendre(250);
  await page.locator(`${M} [data-co-champ="nom"]`).pressSequentially('ZZZ');await attendre(100);
  await page.locator(`${M} tr[data-co-commande="NORD/YC"] td`).first().dispatchEvent('click');await attendre(250);
  assert.equal(await fiche.count(),0,'le brouillon reste : la fiche n’ouvre pas');
  assert.equal(await page.locator(`${M} [data-co-champ="nom"]`).inputValue(),'ZZZ');
  await page.keyboard.press('Escape');await attendre(250);
  await page.locator(`${M} [data-co-ouvrir="SUD"]`).click();await attendre(250);
  assert.equal(await page.locator(`${M} .co-panneau[data-co-nom="SUD"]`).count(),1,'la pastille ouvre le panneau de sa compagnie');
  assert.equal(await fiche.count(),0,'à la place de la fiche');

  /* 2. Sans geste, la sauvegarde ne change pas. */
  for(const id of ['NORD/BC','EST/YC','SUD/CREW'])await ouvrir(id);
  await fiche.locator('[data-cf-modifier]').first().click();await attendre(200);
  await page.keyboard.press('Tab');await attendre(300);
  assert.deepEqual(await sauvegarde(),depart,'des fiches ouvertes, « modifier » sans saisie : la sauvegarde ne change pas');

  /* 3. Le temps par vol : la fiche, le tableau de tous les temps, la fiche du service — dans les deux sens. */
  await ouvrir('NORD/BC');
  const commun=await bareme('cuisine','*/BC');
  assert.ok(Number.isFinite(commun));
  assert.match(await fiche.locator('tr[data-cf-etape="cuisine"] .cf-temps').innerText(),/comme les autres Business · modifier/);
  await fiche.locator('tr[data-cf-etape="cuisine"] [data-cf-modifier]').click();await attendre(200);
  await champ('cuisine','NORD/BC').fill('0.75');
  await page.keyboard.press('Escape');await attendre(200);
  assert.equal(await champ('cuisine','NORD/BC').inputValue(),'0.75','Échap dans un champ de la fiche : la fiche reste, la valeur tapée aussi');
  await champ('cuisine','NORD/BC').focus();await page.keyboard.press('Tab');await attendre(900);
  assert.equal(await bareme('cuisine','NORD/BC'),45,'la valeur à elle, en minutes');
  assert.equal(await champ('cuisine','NORD/BC').inputValue(),'0.75','la fiche montre sa valeur, dans le champ saisi');
  await tousLesTemps();
  assert.equal(await page.locator('#rg-recap input[data-rg-champ="recap"][data-service="cuisine"][data-classe="NORD/BC"]').inputValue(),'0.75','le tableau de tous les temps la lit');
  await nav.service(page,'cuisine');await nav.section(page,'temps');
  assert.equal(await page.locator('#mu-services [data-mu-section="temps"] input[data-rg-champ="heures"][data-cle="NORD/BC"]').inputValue(),'0.75','« Ses temps par vol » de son service la lit');
  // L'inverse : le tableau de tous les temps, puis la fiche du service.
  await tousLesTemps();
  const t=page.locator('#rg-recap input[data-rg-champ="recap"][data-service="cuisine"][data-classe="NORD/PC"]');
  await t.evaluate(e=>{e.value='0.9';e.dispatchEvent(new Event('change',{bubbles:true}));});await attendre(900);
  await ouvrir('NORD/PC');
  assert.equal(await champ('cuisine','NORD/PC').inputValue(),'0.9','changée dans le tableau de tous les temps : la fiche la lit');
  await nav.service(page,'cuisine');await nav.section(page,'temps');
  await page.locator('#mu-services [data-mu-section="temps"] input[data-rg-champ="heures"][data-cle="NORD/BC"]').fill('1.2');await page.keyboard.press('Tab');await attendre(900);
  await ouvrir('NORD/BC');
  assert.equal(await champ('cuisine','NORD/BC').inputValue(),'1.2','changée dans la fiche du service : la fiche de la commande la lit');
  for(let i=0;i<3;i++)await annuler();
  assert.deepEqual(await sauvegarde(),depart,'« ↶ » trois fois : la sauvegarde d’avant');

  /* 4. Une étape « à compléter » : choisir son équipe fait disparaître le point de « Contrôles ». */
  await ouvrir('EST/YC');
  assert.equal(await trou('EST/YC'),true,'au départ, « Contrôles » dit qu’EST · Économie n’a pas d’équipe à une étape');
  const ligneTrou=fiche.locator('tr.cf-trou[data-cf-etape="preparation"]');
  assert.match(await ligneTrou.innerText(),/à compléter : pas d’équipe/);
  await ligneTrou.locator('select[data-cf-choisir]').selectOption('pr');await attendre(900);
  assert.equal(await trou('EST/YC'),false,'l’équipe choisie : le point de « Contrôles » disparaît');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.cfEquipe),'pr','le clavier va sur le lien de l’équipe choisie');
  assert.equal(await fiche.locator('tr.cf-trou').count(),0,'plus d’étape à compléter');
  assert.match(await fiche.locator('tr[data-cf-etape="preparation"]').innerText(),/Prépa/);
  assert.equal(await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.id==='pr').lots.some(l=>l.includes('EST/YC'))),true);
  await annuler();
  assert.equal(await trou('EST/YC'),true,'« ↶ » : le point revient, en un pas');
  assert.deepEqual(await sauvegarde(),depart);

  /* 5. Changer de chemin change les rangées. */
  await ouvrir('NORD/BC');
  const autre=await page.evaluate(()=>Sim.ateliers.state.parcours.find(p=>p.nom==='Sans cuisine').id);
  assert.equal(await fiche.locator('tr[data-cf-etape="cuisine"]').count(),1);
  await fiche.locator('select[data-cf-chemin]').selectOption(autre);await attendre(900);
  assert.equal(await page.evaluate(()=>OrlyParcours.fluxDe(Sim.ateliers.state,'NORD/BC').nom),'Sans cuisine');
  assert.equal(await fiche.locator('tr[data-cf-etape="cuisine"]').count(),0,'son nouveau chemin ne passe pas par la cuisine : la rangée part');
  assert.deepEqual(await fiche.locator('tr[data-cf-etape]').evaluateAll(l=>l.map(r=>r.dataset.cfEtape)),
    await page.evaluate(()=>OrlyCommandeFiche.ordre(OrlyParcours.fluxDe(Sim.ateliers.state,'NORD/BC'))),'les étapes de son nouveau chemin');
  await annuler();
  assert.deepEqual(await sauvegarde(),depart,'« ↶ » : son chemin d’avant');

  /* 6. « Copier d'une autre commande ». */
  await ouvrir('SUD/BC');
  await fiche.locator('select[data-cf-modele]').selectOption('NORD/YC');await attendre(100);
  await fiche.locator('[data-cf-action="copier"]').click();await attendre(900);
  const lu=await page.evaluate(()=>{const st=Sim.ateliers.state,P=MoteurProduction,PC=OrlyParcours,b=Sim.reglages.baremeComplet();
    const de=id=>{const f=PC.fluxDe(st,id),[cie,cabine]=id.split('/');return {chemin:f.id,equipes:st.ateliers.filter(a=>(a.lots||[]).some(l=>l.includes(id))).map(a=>a.id).sort(),
      temps:P.servicesDuParcours(f).map(s=>P.minutesParVol(b[s]||{},{cie,cabine,id}))};};return {source:de('NORD/YC'),cible:de('SUD/BC')};});
  assert.deepEqual(lu.cible,lu.source,'le même chemin, les mêmes équipes, les mêmes temps');
  assert.deepEqual(await fiche.locator('tr[data-cf-etape]').evaluateAll(l=>l.map(r=>r.dataset.cfEtape)),
    await page.evaluate(()=>OrlyCommandeFiche.ordre(OrlyParcours.fluxDe(Sim.ateliers.state,'NORD/YC'))),'la fiche montre son nouveau chemin');
  await annuler();
  assert.deepEqual(await sauvegarde(),depart,'« ↶ » : la sauvegarde d’avant, en un seul pas');

  /* 7. « Ôter de la liste », puis les liens. */
  await ouvrir('OUEST/PC');
  await fiche.locator('[data-cf-action="retirer"]').click();await attendre(900);
  assert.equal(await fiche.count(),0,'la fiche se ferme');
  assert.equal(await page.locator(`${M} tr[data-co-commande="OUEST/PC"]`).count(),0,'la classe quitte la liste');
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies.find(c=>c.nom==='OUEST').classes.includes('PC')),false);
  await annuler();
  assert.deepEqual(await sauvegarde(),depart,'« ↶ » : la classe revient, en un pas');
  await ouvrir('NORD/BC');
  await fiche.locator('tr[data-cf-etape="cuisine"] [data-cf-equipe="cu1"]').click();await attendre(400);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-services');
  assert.equal(await page.evaluate(()=>Sim.unite.equipeOuverte),'cu1','le nom de l’équipe ouvre sa fiche');
  await ouvrir('NORD/BC');
  await fiche.locator('[data-cf-voir-chemin]').click();await attendre(400);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-flux');
  assert.equal(await page.evaluate(()=>Sim.unite.fluxChoisi),await page.evaluate(()=>OrlyParcours.fluxDe(Sim.ateliers.state,'NORD/BC').id),'« Voir ce chemin » l’ouvre dans « Chemins »');
  await ouvrir('NORD/BC');
  assert.equal(await fiche.locator('[data-cf-fournisseurs]').count(),0,'« Se fournit chez » ne mène plus à « Chemins » (évolution 33)');
  assert.ok(await fiche.locator('tr[data-cf-etape="prepa"] input[type=checkbox][data-cf-fournisseur]').count()>0,'« Se fournit chez » : une case par fournisseur');
  await ouvrir('NORD/BC');
  await fiche.locator('[data-cf-action="comparer"]').click();await attendre(500);
  assert.equal(await page.locator(`${M} #rg-recap tr.choisie[data-co-recap="NORD/BC"] input[data-rg-champ="recap"]`).count()>0,true,'« Comparer avec les autres commandes » ouvre le récap des temps, sur sa rangée');
  assert.deepEqual(await sauvegarde(),depart,'les liens ne changent rien');

  /* 8. La fiche d'une commande fixe. */
  await F.restaurer(page,nav,URL_V1,H.cantine(),'mu-commandes');
  await F.importerVols(page,nav,site.fichier,'vols-fictifs-bis.csv',CSV);
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(300);
  await ouvrir('CANTINE/YC');
  assert.equal(await fiche.locator('.cf-jour').innerText(),'fixe : 80 par jour, départ 11:30');
  assert.ok(await fiche.locator('tr[data-cf-etape]').count()>0,'son chemin, ses étapes');

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  await site.effacer();
  console.log('OK commande-fiche : un clic sur une rangée ouvre la fiche (la liste à gauche, resserrée) ; le temps par vol se lit dans le tableau de tous les temps et dans la fiche du service, dans les deux sens ; choisir l’équipe d’une étape à compléter ôte le point de « Contrôles » ; changer de chemin change les rangées ; copier donne le même chemin, les mêmes équipes et les mêmes temps ; chaque geste se défait en un pas ; sans geste, la sauvegarde ne change pas');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
