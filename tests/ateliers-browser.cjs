/* L'onglet « Ateliers de travail » : saisie, enchaînement, attente des amonts,
 * robot, planning, couverture par compagnie × classe, persistance. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];await VolsExemple.charger(page);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=()=>page.waitForTimeout(120);
 const etat=()=>page.evaluate(()=>structuredClone(Sim.ateliers.state));
 const resultat=()=>page.evaluate(()=>({ok:Sim.ateliers.resultat.ok,
   anomalies:Sim.ateliers.resultat.anomalies.map(a=>a.code),
   lots:(Sim.ateliers.resultat.lots||[]).map(l=>({service:l.service,nom:l.nom,debut:l.debut,fin:l.fin,attente:l.attente,plateaux:l.plateaux})),
   parClasse:Sim.ateliers.resultat.parClasse}));
 // (Évolution 22 b : une équipe se règle dans sa fiche, dans « Services et équipes » — « Équipes une par une » n'est plus
 // une page. `nav.reglagesEquipe` l'ouvre, tous ses réglages dépliés.)
 const champ=async(id,nom,valeur)=>{
   const s=`#mu-services [data-at="${id}"] [data-at-champ=${nom}]`;
   await nav.reglagesEquipe(page,id);
   if(nom==='service'||nom==='type'||nom==='jour')await page.selectOption(s,valeur);
   else{await page.fill(s,String(valeur));await page.dispatchEvent(s,'change');}
   await attendre();
 };
 // Chaque partie de la vue a son onglet : on y va comme on y irait à la main.
 const onglet=async id=>{await nav.aller(page,id);await attendre();};
 // Une équipe naît dans la fiche de son service (« Ajouter une équipe ») : sa fiche s'ouvre.
 const creer=async(nom,service,debut,personnes,type)=>{
   const id=await nav.ajouterEquipe(page,service);
   await champ(id,'nom',nom);
   // Née dans son service, elle en a déjà la nature (une mise à disposition n'a pas d'heure) : on règle ce que sa fiche montre.
   for(const [n,v] of [['debut',debut],['personnes',personnes]])if(await page.locator(`#mu-services [data-at="${id}"] [data-at-champ=${n}]`).count())await champ(id,n,v);
   if(type)await champ(id,'type',type);
   return id;
 };
 // Créer une équipe ouvre sa fiche à la place de la précédente : pour agir sur une équipe plus ancienne, on rouvre la sienne.
 const ouvrir=async(id)=>{await nav.reglagesEquipe(page,id);await attendre();};
 // Une fabrication s'ajoute d'un seul geste : la ligne na\u00eet avec sa classe.
 // Les suivantes de la m\u00eame ligne passent par « fabriquer en m\u00eame temps ».
 const lot=async(id,classes)=>{
   await ouvrir(id);
   await page.selectOption(`[data-at="${id}"] [data-at-champ=lot-nouveau]`,classes[0]);await attendre();
   const i=await page.evaluate(([id,c])=>Sim.ateliers.state.ateliers.find(a=>a.id===id).lots.findIndex(l=>l.includes(c)),[id,classes[0]]);
   for(const c of classes.slice(1)){await page.selectOption(`[data-at="${id}"] [data-at-champ=lot-ajout][data-index="${i}"]`,c);await attendre();}
   return i;
 };
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.waitForTimeout(200);await nav.effectifSaisi(page);   // les personnes se saisissent ici (05/10)
  await nav.vue(page,'ateliers');await attendre();

  // 1. L'onglet occupe toute la largeur et part d'une page vide qui explique.
  assert.equal(await page.locator('#view-ateliers').isVisible(),true);
  assert.equal(await page.locator('.workbench').isVisible(),false,'la colonne de droite s’efface');
  assert.equal(await page.locator('#view-plan').isVisible(),false,'le plan n’est plus la vue des ateliers');
  await nav.service(page,'cuisine');
  assert.match(await page.locator('#mu-services .mu-vide').textContent(),/Aucune équipe/);

  // 2. Toutes les compagnies × classes du programme sont listées, à fabriquer.
  await onglet('at-repas');
  const lignes=await page.locator('#at-classes tbody tr').count();
  assert.equal(lignes,24,'24 compagnies × classes dans le jeu de démonstration');
  assert.equal(await page.locator('.at-etat.neutre').count(),24,'aucune n’est préparée au départ : un état neutre, pas une alerte');
  // CREW et SPML sont des classes comme les autres : elles figurent au tableau.
  // Les classes s'écrivent en toutes lettres ; l'identifiant reste en attribut.
  const ids=await page.locator('#at-classes tbody tr th').allTextContents();
  assert.ok(ids.some(t=>t.includes(' · Équipage')),'les plateaux d’équipage sont comptés');
  assert.ok(ids.some(t=>t.includes(' · Repas spéciaux')),'les repas spéciaux aussi');
  assert.ok(await page.locator('#at-classes th[data-classe="AF/BC"]').count(),'l’identifiant est gardé');

  // 3. Un atelier enchaîne ses lots : le second démarre quand le premier finit.
  const cui=await creer('Cuisine CRL','cuisine','04:30',6);
  await lot(cui,['CRL/BC']);await lot(cui,['CRL/PC']);
  let r=await resultat();
  assert.equal(r.ok,true,JSON.stringify(r.anomalies));
  assert.equal(r.lots.length,2);
  assert.equal(r.lots[0].debut,4*60+30,'il part à l’heure dite');
  assert.equal(r.lots[1].debut,r.lots[0].fin,'le second enchaîne sans trou');

  // 3 bis. Le retour au service referme la fiche de l'équipe : elle est dans le tableau « Ses équipes », il n'y avait
  //        rien à valider. (Évolution 22 b : plus de bouton « Terminé » ; la fiche s'ouvre et se quitte comme une page.)
  assert.equal(await page.evaluate(()=>Sim.unite.equipeOuverte),cui,'la fiche est ouverte');
  await nav.retour(page);
  assert.equal(await page.evaluate(()=>Sim.unite.equipeOuverte),null,'la fiche est refermée');
  assert.deepEqual(await page.locator('#mu-services .se-equipes tbody tr').evaluateAll(ls=>ls.map(l=>l.dataset.seEquipe)),[cui],'l’équipe est dans le tableau de son service');
  assert.equal((await etat()).ateliers.length,1,'l’atelier reste, il n’y avait rien à valider');

  // 4. Un atelier aval attend son amont, et l'attente est chiffrée.
  const mon=await creer('Montage CRL','prepa','04:00',8);
  await lot(mon,['CRL/BC']);
  r=await resultat();
  const amont=r.lots.find(l=>l.service==='cuisine'&&l.nom==='CRL/BC');
  const aval=r.lots.find(l=>l.service==='prepa'&&l.nom==='CRL/BC');
  assert.equal(aval.debut,amont.fin,'le montage part quand la cuisine a livré');
  assert.ok(aval.attente>0,'l’attente est mesurée');
  assert.equal(Math.round(aval.attente),Math.round(amont.fin-4*60),'elle vaut le temps perdu depuis son heure de début');

  // 5. Le robot travaille au débit et refuse de tourner sous son minimum.
  const rob=await creer('Robot YC','prepa','06:00',3,'robot');
  await champ(rob,'debit',300);await champ(rob,'personnesMin',2);
  await lot(rob,['CRL/YC']);
  r=await resultat();
  const lrob=r.lots.find(l=>l.plateaux!==undefined);
  assert.equal(lrob.plateaux,575,'les passagers YC de CRL : 340 + 235, ses deux départs');
  assert.ok(Math.abs((lrob.fin-lrob.debut)-575/300*60)<1e-6);
  await champ(rob,'personnes',1);
  r=await resultat();
  assert.ok(r.anomalies.includes('robot-arret'),'l’effectif insuffisant est signalé');
  await champ(rob,'personnes',3);

  // 6. Une pause repousse la fin sans changer le travail.
  const avant=(await resultat()).lots.find(l=>l.plateaux!==undefined);
  // L’arrêt programmé est replié tant qu’il n’y en a aucun : il faut l’ouvrir. (PROMPT 45c d : dans « Services et
  // équipes », il ne se replie plus.)
  await ouvrir(rob);
  if(await page.locator(`[data-at="${rob}"] details.at-arrets`).count())await page.locator(`[data-at="${rob}"] .at-arrets > summary`).click();
  await page.locator(`[data-at="${rob}"] [data-at-action=pause-ajouter]`).click();await attendre();
  await page.fill(`[data-at="${rob}"] [data-at-champ=pause-de][data-index="0"]`,'06:10');
  await page.dispatchEvent(`[data-at="${rob}"] [data-at-champ=pause-de][data-index="0"]`,'change');await attendre();
  await page.fill(`[data-at="${rob}"] [data-at-champ=pause-a][data-index="0"]`,'06:40');
  await page.dispatchEvent(`[data-at="${rob}"] [data-at-champ=pause-a][data-index="0"]`,'change');await attendre();
  const apres=(await resultat()).lots.find(l=>l.plateaux!==undefined);
  assert.equal(apres.fin,avant.fin+30,'la pause de 30 min décale la fin de 30 min');

  // 7. Le planning dessine une barre par lot.
  await onglet('at-planning');
  assert.equal(await page.locator('#at-planning .pg-cadre').count(),1,'un planning (évolution 14 c : une ligne par équipe)');
  assert.equal(await page.locator('#at-planning .at-pl-lot').count(),4,'quatre lots fabriqués');
  assert.equal(await page.locator('#at-planning .at-pl-lot.robot').count(),1,'le robot se distingue');
  assert.ok(await page.locator('#at-planning .at-pl-attente').count()>0,'l’attente est dessinée');

  // 8. La couverture par classe dit ce qui sort et par où.
  await onglet('at-repas');
  // (évolution 14 d : la colonne « Marge » vient avant « Où elle en est » ; prompt 45b b : les commandes à l'heure
  // suivent les exceptions, sans rien à déplier.)
  const etats=await page.locator('#at-classes tbody tr:has(th[data-classe])').evaluateAll(rs=>rs.map(r=>r.cells[0].dataset.classe+'|'+r.cells[6].textContent));
  assert.ok(etats.some(t=>t.startsWith('CRL/BC')&&/à l’heure/.test(t)));
  assert.equal(etats.filter(t=>/pas encore d’équipe/.test(t)).length,21,'24 commandes moins les 3 préparées');
  // Par où elle passe, et qui la prépare : dans « Chemins » (évolution 22 c), le tableau de chaque étape de son chemin
  // le dit — une équipe choisie là où on la prépare, « à corriger » ailleurs.
  await page.evaluate(()=>Sim.unite.chemin('CRL/BC'));await attendre();
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-flux');
  const traverses=[];
  for(const s of await page.locator('#mu-flux [data-mu-graphe] [data-noeud]').evaluateAll(ns=>ns.map(n=>n.dataset.noeud))){
    await page.locator(`#mu-flux [data-mu-graphe] [data-noeud="${s}"]`).click();await attendre();
    const choix=page.locator('#mu-flux .ch-table tr[data-ch-cmd="CRL/BC"] select[data-ch-equipe]');
    if(await choix.count()&&await choix.inputValue())traverses.push(s);
  }
  assert.deepEqual(traverses.sort(),['cuisine','prepa'],'les services qui la fabriquent ont leur équipe choisie');

  // 9. Les indicateurs résument la journée.
  assert.match(await page.locator('#at-indicateurs').textContent(),/Sur la journée : \d+ commandes? prêtes? à l’heure sur \d+/,'une phrase, les mêmes mots que l’étape 4');
  assert.match(await page.locator('#at-indicateurs').textContent(),/21 commandes sans équipe/,'les commandes sans équipe sont comptées');

  // 10. Annuler, rétablir, et la saisie survit au rechargement.
  const avantSuppr=(await etat()).ateliers.length;
  await ouvrir(rob);
  await page.locator(`#mu-services [data-at="${rob}"] [data-at-action=supprimer]`).click();await attendre();
  assert.equal((await etat()).ateliers.length,avantSuppr-1);
  await page.locator('#btn-annuler').click();await attendre();
  assert.equal((await etat()).ateliers.length,avantSuppr,'l’annulation rend l’atelier');
  const garde=await etat();
  await page.reload();await nav.vue(page,'ateliers');await attendre();
  assert.deepEqual(await etat(),garde,'tout est relu du navigateur');

  // 11. Un fichier d'ateliers invalide est refusé en entier.
  await page.locator('#at-import').setInputFiles({name:'faux.json',mimeType:'application/json',
    buffer:Buffer.from('{"schema":"ory-ateliers","version":99,"ateliers":[]}')});
  await attendre();
  assert.match(await page.locator('#at-status').textContent(),/Import refusé/);
  assert.deepEqual(await etat(),garde,'rien n’a été remplacé');

  // 12. Retirer une compagnie × classe coupe ses liens avec les ateliers.
  const cui2=await creer('Cuisine CRL 2','cuisine','04:00',4);
  const iLot=await lot(cui2,['CRL/BC','CRL/PC']);
  await page.selectOption(`[data-at="${cui2}"] [data-at-champ=lot-ajout][data-index="${iLot}"]`,'CRL/YC');await attendre();
  assert.deepEqual((await etat()).ateliers.find(a=>a.id===cui2).lots,[['CRL/BC','CRL/PC','CRL/YC']]);
  await onglet('at-repas');
  // Prompt 45b (b) : toutes les commandes se lisent, sans rien à déplier.
  const nLignes=()=>page.locator('#at-classes tbody tr:has(th[data-classe])').count();
  const avantLignes=await nLignes();
  // « Retirer du programme » a quitté le menu « … » de la ligne (prompt 45b b) : il se fait dans la fiche de la commande
  // ou dans « Chemins › Commandes exclues et ajoutées » (chemins-page-browser.cjs) ; le geste est le même.
  const retirer=async id=>{await page.evaluate(i=>Sim.ateliers.supprimerClasse(i),id);await attendre();};
  await onglet('at-repas');await retirer('CRL/PC');
  assert.equal(await nLignes(),avantLignes-1,'la ligne dispara\u00eet');
  assert.deepEqual((await etat()).ateliers.find(a=>a.id===cui2).lots,[['CRL/BC','CRL/YC']],
    'le lien est coup\u00e9 dans le lot, les autres classes restent');
  // Évolution 43 (PROMPT 46a d 2) : la notification nomme la commande, en moins de douze mots (avant : « CRL/PC retirée — … »).
  assert.equal(await page.locator('#at-status').textContent(),'CRL \u00b7 Premium retir\u00e9e du programme.');
  assert.equal((await resultat()).ok,true,'le mod\u00e8le tourne encore : aucun lot ne d\u00e9signe un inconnu');

  // 13. Un lot vidé de sa dernière classe disparaît avec elle.
  const seul=await creer('Armement CRL','armement','05:00',2);
  await lot(seul,['CRL/YC']);
  assert.equal((await etat()).ateliers.find(a=>a.id===seul).lots.length,1);
  await onglet('at-repas');await retirer('CRL/YC');
  assert.deepEqual((await etat()).ateliers.find(a=>a.id===seul).lots,[],'plus de lot, puisqu\u2019il n\u2019avait que celle-l\u00e0');
  assert.deepEqual((await etat()).ateliers.find(a=>a.id===cui2).lots,[['CRL/BC']],'et l\u2019autre atelier perd juste le lien');

  // 14. Un retrait se rétablit : rien n'est perdu définitivement.
  // Les retirées : une liste plate, une rangée par commande, et « La remettre au programme » au bout (PROMPT 45d d).
  assert.equal(await page.locator('.at-retirees li').count(),await page.evaluate(()=>Sim.ateliers.retirees.length),'une rangée par commande retirée');
  assert.deepEqual([...new Set(await page.locator('.at-retirees li [data-at-action=classe-retablir]').allTextContents())].map(t=>t.trim()),['La remettre au programme']);
  assert.equal(await page.locator('.at-exclues, .at-retirees .at-chip').count(),0,'plus de pastilles');
  await page.locator('[data-at-action=classe-retablir][data-classe="CRL/PC"]').click();await attendre();
  assert.equal(await nLignes(),avantLignes-1,'CRL/PC revient, CRL/YC reste retir\u00e9e');
  assert.ok((await etat()).exclues.includes('CRL/YC'));
  assert.ok(!(await etat()).exclues.includes('CRL/PC'));

  // 15. On déclare une compagnie × classe que le programme de vols ne porte pas.
  //     On ne lui saisit QUE son identité : passagers, vols et échéance viennent
  //     de l'import, et les redemander ouvrirait deux vérités.
  // (Évolution 26 c : elle s'ajoute dans « Commandes », à partir de zéro ; un seul champ à saisir, son nom.)
  // (Retouche 42.1 g : sur le programme d'exemple aussi, une unité sans liste ajoute ici ; le geste fait sa liste, sur ses
  // réglages. Avant, l'évolution 27 d montrait à la place le message « Importez d'abord votre programme ».)
  await nav.aller(page,'mu-commandes');await attendre();
  assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,'une unité sans liste, sur le programme d’exemple');
  assert.equal(await page.locator('#mu-commandes .co-attente').count(),0,'aucun message n’attend l’import');
  await page.locator('#mu-commandes [data-co-action=ouvrir-ajout]').click();await attendre();
  const form='#mu-commandes .co-panneau[data-co-panneau=ajout]';
  assert.equal(await page.locator(`${form} input:not([type=radio]):not([type=checkbox])`).count(),1,'un seul champ à saisir : ni passagers, ni vols, ni échéance');
  await page.fill(`${form} [data-co-champ=nom]`,'zz');
  await page.uncheck(`${form} [data-co-champ=cabine][value=YC]`);await page.check(`${form} [data-co-champ=cabine][value=BC]`);
  await page.check(`${form} [data-co-champ=mode][value=zero]`);
  await page.locator(`${form} [data-co-action=valider]`).click();await attendre();
  assert.match((await page.locator('.notifs .notif').last().textContent()).replace(/\s+/g,' '),/ZZ ajoutée : 1 commande, à partir de zéro\./);
  // Retouche 40.1 (a) : elle entre dans la liste des compagnies, pas parmi les classes ajoutées à la main.
  const ajoutee=(await etat()).compagnies.find(c=>c.nom==='ZZ');
  assert.equal(ajoutee.nom,'ZZ','la compagnie est normalisée en majuscules');
  assert.deepEqual(ajoutee.classes,['BC']);
  assert.deepEqual(Object.keys(ajoutee).sort(),['classes','nom'],'rien d’autre n’est retenu');
  assert.ok(!(await etat()).ajoutees.some(a=>a.cie==='ZZ'),'un geste de « Commandes » ne l’écrit pas parmi les classes ajoutées à la main');
  await onglet('at-repas');
  // Le jeu de démonstration lui donne des vols d'essai, marqués comme tels (02/10) ;
  // un programme importé, lui, n'est jamais complété.
  const ligneZZ=await page.locator('#at-classes tbody tr',{has:page.locator('th[data-classe="ZZ/BC"]')}).first()
    .evaluate(tr=>[...tr.cells].slice(1,4).map(c=>c.textContent.trim()));
  assert.equal(ligneZZ[1],'2','deux départs d’essai');
  assert.match(await page.locator('#source-label').textContent(),/vols d’essai : ZZ/);
  // Elle se fabrique comme les autres.
  await ouvrir(cui2);
  await page.selectOption(`[data-at="${cui2}"] [data-at-champ=lot-ajout][data-index="0"]`,'ZZ/BC');await attendre();
  const rz=await resultat();
  assert.equal(rz.ok,true,JSON.stringify(rz.anomalies));
  assert.ok(rz.parClasse['ZZ/BC'].fin!=null,'ZZ/BC sort bien de l\u2019unit\u00e9');

  // 16. Une ajoutée se retire comme les autres, et quitte la liste pour de bon.
  await onglet('at-repas');await retirer('ZZ/BC');
  assert.equal((await etat()).ajoutees.length,0,'elle n\u2019est pas mise de c\u00f4t\u00e9, elle est supprim\u00e9e');
  assert.deepEqual((await etat()).compagnies.find(c=>c.nom==='ZZ').classes,[],'elle quitte la liste');
  assert.equal(await page.evaluate(()=>Sim.ateliers.a.vols().filter(v=>v.cie==='ZZ').length),0,'ses vols d’essai partent avec elle');
  assert.deepEqual((await etat()).ateliers.find(a=>a.id===cui2).lots,[['CRL/BC']]);

  // 17. Retraits et ajouts survivent au rechargement.
  await nav.aller(page,'mu-commandes');await attendre();await page.locator('#mu-commandes [data-co-action=ouvrir-ajout]').click();await attendre();
  await page.fill(`${form} [data-co-champ=nom]`,'QQ');await page.check(`${form} [data-co-champ=mode][value=zero]`);
  await page.locator(`${form} [data-co-action=valider]`).click();await attendre();
  const memoire=await etat();
  await page.reload();await nav.vue(page,'ateliers');await attendre();
  assert.deepEqual(await etat(),memoire,'exclusions et ajouts sont relus du navigateur');

  // 17 bis. La mise à disposition : un service qui ne fabrique pas.
  //         Ni homme-minutes, ni durée — et il sert TOUT. Ses personnes, en tout sur
  //         la journée, se saisissent (06/10) sans rien changer au calcul.
  const mag=await creer('Magasin','magasin','06:00',2);
  await champ(mag,'type','dispo');
  const fiche=`[data-at="${mag}"]`;
  assert.equal(await page.locator(`${fiche} .at-pers-jour [data-at-champ=personnes]`).count(),1,'ses personnes sur la journée');
  assert.equal(await page.locator(`${fiche} [data-at-champ=lot-nouveau]`).count(),0,'rien à fabriquer');
  assert.equal(await page.locator(`${fiche} .at-arrets`).count(),0,'aucun arrêt programmé');
  assert.equal(await page.locator(`${fiche} [data-at-champ=mode-dispo]`).inputValue(),'toujours','toujours ouverte par défaut');
  assert.equal(await page.locator(`${fiche} [data-at-champ=debut]`).count(),0,'permanente, elle n’a pas d’heure');
  const apresDispo=await resultat();
  assert.equal(apresDispo.ok,true,JSON.stringify(apresDispo.anomalies));
  const mise=apresDispo.lots.find(l=>l.service==='magasin');
  assert.equal(mise.fin,mise.debut,'elle ne dure pas');
  assert.ok(apresDispo.parClasse['CRL/BC'].services.includes('magasin'),'elle figure au parcours');
  // Décochée, elle prend une heure — et son aval l'attend.
  await page.selectOption(`${fiche} [data-at-champ=mode-dispo]`,'vagues');await attendre();
  // Elle travaille alors par vagues (retour d'usage du 28/09) : une d'abord.
  assert.equal(await page.locator(`${fiche} [data-at-champ=vague-debut]`).count(),1,'l’heure de sa vague apparaît');
  await page.fill(`${fiche} [data-at-champ=vague-debut]`,'09:00');await page.locator(`${fiche} [data-at-champ=vague-debut]`).dispatchEvent('change');await attendre();
  const tard=(await resultat()).lots.find(l=>l.service==='magasin');
  assert.equal(tard.debut,9*60,'elle ouvre à l’heure dite');
  // Une seconde vague : elle sert toutes les commandes à la fois, chacune prenant la vague d'avant son besoin.
  await page.locator(`${fiche} [data-at-action=vague-ajouter]`).click();await attendre();
  assert.equal(await page.locator(`${fiche} [data-at-champ=vague-debut]`).count(),2);
  assert.deepEqual(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).vagues,mag),[{debut:'09:00',jour:0},{debut:'15:00',jour:0}]);
  assert.match(await page.locator(`${fiche} .at-carte-nom span, ${fiche} .at-carte-tete span`).first().textContent(),/2 vagues : 09:00 · 15:00/);
  // Ouverte comme une boutique (retour d'usage : « libre en permanence entre une heure et une heure ») :
  // de 07:00 à 18:00 par défaut, réglable.
  await page.selectOption(`${fiche} [data-at-champ=mode-dispo]`,'boutique');await attendre();
  assert.deepEqual(await page.evaluate(id=>{const a=Sim.ateliers.state.ateliers.find(x=>x.id===id);return [a.permanent,a.ouverture];},mag),[true,{de:'07:00',a:'18:00'}]);
  await page.fill(`${fiche} [data-at-champ=ouverture-a]`,'17:30');await page.locator(`${fiche} [data-at-champ=ouverture-a]`).dispatchEvent('change');await attendre();
  assert.match(await page.locator(`${fiche} .at-carte-tete span`).first().textContent(),/ouverte de 07:00 à 17:30/);
  await page.selectOption(`${fiche} [data-at-champ=mode-dispo]`,'toujours');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(x=>x.id===id).ouverture,mag),undefined,'toujours ouverte : plus d’heures');


  // 18. Le poste : pauses automatiques et heure de fin, visibles et r\u00e9glables.
  await ouvrir(cui2);
  assert.equal(await page.locator(`[data-at="${cui2}"] [data-at-champ=regime]`).isChecked(),true);
  assert.match(await page.locator(`[data-at="${cui2}"] .at-cases`).textContent(),/15 min apr\u00e8s 3 h de travail, 45 min apr\u00e8s 6 h de travail/);
  // La présence suit le réglage général tant que l'équipe n'en fixe pas une :
  // changer la règle commune doit déplacer tout le monde, pas seulement les
  // ateliers créés ensuite.
  const champPresence=`[data-at="${cui2}"] [data-at-champ=presence]`;
  assert.equal(await page.locator(champPresence).inputValue(),'','aucune valeur propre');
  assert.equal(await page.locator(champPresence).getAttribute('placeholder'),'480','le réglage général est montré (8 h)');
  assert.match(await page.locator(`[data-at="${cui2}"] .at-cases`).textContent(),/réglage général/);
  assert.match(await page.locator(`[data-at="${cui2}"] .at-cases`).textContent(),/\b7 h de travail/);
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).regime.presence,cui2),undefined);
  // Une valeur saisie l'emporte, et se rend en la vidant.
  await champ(cui2,'presence',600);
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).regime.presence,cui2),600);
  assert.match(await page.locator(`[data-at="${cui2}"] .at-cases`).textContent(),/propre à cette équipe/);
  await champ(cui2,'presence','');
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).regime.presence,cui2),undefined,'vider revient au réglage général');
  await page.locator(`[data-at="${cui2}"] [data-at-champ=regime]`).uncheck();await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).regime.actif,cui2),false);
  assert.equal(await page.locator(`[data-at="${cui2}"] [data-at-champ=presence]`).count(),0,'sans poste, pas de pr\u00e9sence \u00e0 r\u00e9gler');
  await page.locator(`[data-at="${cui2}"] [data-at-champ=regime]`).check();await attendre();

  // 19. La boucle du mat\u00e9riel : la plonge lave ce qui revient, la prod l'emporte.
  //     Elle se r\u00e8gle avec les autres r\u00e9glages de la simulation, plus parmi les cases.
  //     (Évolution 22 b : le renvoi est dans la fiche de la plonge, le service qu'il concerne.)
  await nav.service(page,'plonge');
  assert.equal(await page.locator('#mu-services .at-materiel-renvoi [data-page=rg-simulation]').isVisible(),true,'la fiche de la plonge renvoie vers le réglage');
  // (Évolution 23 e : « Réglages » montre une section à la fois — `nav.reglage` choisit celle du réglage, comme un clic dans sa liste.)
  await onglet('rg-simulation');await nav.reglage(page,'[data-at-champ=mat-actif]');
  assert.equal(await page.locator('[data-at-champ=mat-unite]').count(),0,'rien à régler tant que le compte n’est pas tenu');
  await page.locator('[data-at-champ=mat-actif]').check();await attendre();
  // Le matériel se compte PAR CLASSE et PAR VOL : un trolley part avec le vol et
  // ne se multiplie pas parce que la cabine est pleine. Plus rien au passager.
  assert.equal(await page.locator('[data-at-champ=mat-unite]').count(),5,'une quantité par vol, par classe');
  assert.equal(await page.locator('[data-at-champ=mat-unite][data-part=parPax]').count(),0,'plus de compte au passager');
  const unite=c=>`[data-at-champ=mat-unite][data-cabine=${c}]`;
  await page.fill(unite('YC'),'6');await page.dispatchEvent(unite('YC'),'change');await attendre();
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.materiel.unites.YC),{parVol:6});
  const plonge=await creer('Plonge','plonge','05:00',3,'lavage');
  assert.equal(await page.locator(`[data-at="${plonge}"] [data-at-champ=lot-nouveau]`).count(),0,
    'un atelier de lavage n\u2019a pas de lots');
  // (v1, PROMPT 45c d : la note, longue, est derrière le « ? » de la page : nav.note la lit.)
  assert.match(await nav.note(page,page.locator(`[data-at="${plonge}"] .at-lavage-note`)),/retours de vols/);

  // 19 bis. La plonge se décrit TUNNEL PAR TUNNEL : son débit est la somme de
  //         ceux qui tournent — et un tunnel ne tourne que si l'équipe a les
  //         gens pour le tenir. Sans cela, additionner les débits donnerait une
  //         plonge deux fois trop rapide sans qu'on sache pourquoi.
  const total=()=>page.locator(`[data-at="${plonge}"] .at-bilan-debit`).textContent();
  assert.match(await total(),/300/,'un tunnel par défaut');
  await page.locator(`[data-at="${plonge}"] [data-at-action=tunnel-ajouter]`).click();await attendre();
  await page.fill(`[data-at="${plonge}"] [data-at-champ=tunnel-debit][data-index="1"]`,'600');
  await page.dispatchEvent(`[data-at="${plonge}"] [data-at-champ=tunnel-debit][data-index="1"]`,'change');await attendre();
  assert.match(await total(),/900/,'300 + 600, les deux sont tenus');
  // Deux personnes par tunnel, mais l'équipe est à trois : le second ne tourne pas.
  for(const i of [0,1]){
    const s=`[data-at="${plonge}"] [data-at-champ=tunnel-personnes][data-index="${i}"]`;
    await page.fill(s,'2');await page.dispatchEvent(s,'change');await attendre();
  }
  assert.match(await total(),/300 u\/h/,'seul le premier tunnel est tenu');
  assert.match(await total(),/1 tunnel sur 2/);
  assert.match(await total(),/1 sans personnel/);
  assert.equal(await page.locator(`[data-at="${plonge}"] .at-tunnel.sans-personne`).count(),1,
    'le tunnel sans personnel se voit');
  // (PROMPT 45c e : « Points à regarder ici » est une ligne sur « Chemins » ; ses points se lisent dans « Contrôles ».)
  assert.match(await nav.pointsAnciens(page),/sans personne pour les tenir/);
  // Ajouter du monde le fait tourner.
  await champ(plonge,'personnes',4);
  assert.match(await total(),/900 u\/h/,'les deux tunnels tournent');
  assert.equal(await page.locator(`[data-at="${plonge}"] .at-tunnel.sans-personne`).count(),0);
  // Un tunnel à l'arrêt ne lave rien et ne mobilise personne, sans être supprimé.
  await page.locator(`[data-at="${plonge}"] [data-at-champ=tunnel-actif][data-index="0"]`).uncheck();await attendre();
  assert.match(await total(),/600 u\/h/);
  assert.match(await total(),/1 tunnel sur 2/);
  const tunnels=await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).tunnels,plonge);
  assert.deepEqual(tunnels.map(t=>[t.debit,t.personnes,t.actif]),[[300,2,false],[600,2,true]]);
  await page.locator(`[data-at="${plonge}"] [data-at-champ=tunnel-actif][data-index="0"]`).check();await attendre();

  // 19 ter. Deux débits : celui de chaque ligne, et celui de L'ENSEMBLE.
  //         C'est le plus bas qui compte — ce qui est partagé entre les lignes
  //         les bride toutes, et un tunnel de plus n'y change rien.
  const debits=()=>page.evaluate(id=>{
    const b=document.querySelector(`[data-at="${id}"] .at-bilan-debit`);
    return [...b.querySelectorAll('b')].map(x=>x.textContent);
  },plonge);
  assert.deepEqual(await debits(),['900','—','900'],'sans plafond, la somme des lignes');
  const champPlafond=`[data-at="${plonge}"] [data-at-champ=plafond]`;
  assert.equal(await page.locator(champPlafond).getAttribute('placeholder'),'aucun plafond');
  await page.fill(champPlafond,'700');await page.dispatchEvent(champPlafond,'change');await attendre();
  assert.deepEqual(await debits(),['900','700','700'],'le plafond l’emporte');
  assert.equal(await page.locator(`[data-at="${plonge}"] .at-bilan-debit.bride`).count(),1,'et se voit');
  assert.match(await nav.note(page,page.locator(`[data-at="${plonge}"] .at-tunnel-note`)),/Ici, c’est le plafond/);   // (PROMPT 45c d : ou derrière le « ? »)
  assert.equal(await page.evaluate(id=>MoteurProduction.debitLavage(
    Sim.ateliers.state.ateliers.find(a=>a.id===id)),plonge),700,'le moteur retient 700');
  // Un plafond plus haut que les lignes ne bride rien.
  await page.fill(champPlafond,'1500');await page.dispatchEvent(champPlafond,'change');await attendre();
  assert.deepEqual(await debits(),['900','1500','900']);
  assert.equal(await page.locator(`[data-at="${plonge}"] .at-bilan-debit.bride`).count(),0);
  // Le vider rend la plonge à ses lignes.
  await page.fill(champPlafond,'');await page.dispatchEvent(champPlafond,'change');await attendre();
  assert.deepEqual(await debits(),['900','—','900']);
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).plafond,plonge),0);

  await ouvrir(cui2);
  await page.locator(`[data-at="${cui2}"] [data-at-champ=consomme]`).check();await attendre();
  const rm=await page.evaluate(()=>Sim.ateliers.resultat.materiel);
  assert.ok(rm.entrees>0,'les retours du programme ram\u00e8nent du mat\u00e9riel');
  assert.ok(rm.lavees>0,'la plonge en lave une partie');
  // (Évolution 23 e : plus de résultat sur « Réglages » — le bilan du matériel se lit dans « Détails › Stocks et retours », où la page mène.)
  assert.equal(await page.locator('.at-mat-bilan').count(),0);
  assert.match(await page.locator('#rg-sim-materiel .rs-vers-details').textContent(),/revenu des vols[^]*Détails › Stocks et retours/);
  assert.match(await page.locator('#journee-stocks [data-tp-materiel]').textContent(),/Revenu des vols/);
  // Les retours peuvent aussi venir des départs : chaque vol revient le lendemain.
  await onglet('rg-simulation');await nav.reglage(page,'[data-at-champ=mat-retours]');
  assert.equal(await page.locator('[data-at-champ=mat-retours]').inputValue(),'programme','par défaut, les arrivées du programme');
  await page.locator('[data-at-champ=mat-retours]').selectOption('j1');await attendre();
  assert.equal(await page.evaluate(()=>Sim.ateliers.state.materiel.retours),'j1');
  assert.ok(await page.evaluate(()=>Sim.ateliers.resultat.materiel.entrees)>0,'les départs de la veille reviennent');
  // La planche retour : vide, elle ne ramène rien, et le dit.
  await page.locator('[data-at-champ=mat-retours]').selectOption('planche');await attendre();
  assert.equal(await page.locator('[data-at-champ=mat-delai]').isDisabled(),true,'la planche donne l’arrivée à l’unité : pas de délai');
  assert.match(await page.locator('#rg-sim-materiel').textContent(),/0 ligne\b/);
  assert.equal(await page.evaluate(()=>Sim.ateliers.resultat.materiel.entrees),0);
  await page.locator('[data-at-champ=mat-retours]').selectOption('programme');await attendre();

  // Sans plonge, rien ne revient propre : la production attend pour de bon.
  await ouvrir(plonge);
  await page.locator(`[data-at="${plonge}"] [data-at-action=supprimer]`).click();await attendre();
  const sansPlonge=await page.evaluate(()=>Sim.ateliers.resultat);
  assert.equal(sansPlonge.materiel.lavees,0);
  assert.ok(sansPlonge.materiel.enAttente>0,'le lot attend un mat\u00e9riel qui ne vient pas');
  assert.equal(sansPlonge.parClasse['CRL/BC'].fin,null,'et la classe ne sort pas');

  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('ateliers-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
