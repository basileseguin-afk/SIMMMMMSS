/* Le menu (évolution 22 a ; évolution 26 f ; évolution 32) : l'accueil en tête, puis deux blocs, quinze entrées, toutes visibles —
 * « Lire » (Synthèse, En direct, Planning, Période, Détails, Comparer), puis « Régler » dans l'ordre du travail, sans
 * sous-groupes (Commandes, Services et équipes, Chemins, Programme des vols, Planche retour, Réglages, Calage, Contrôles), et
 * « Fichiers » en bas. Plus de partie à ouvrir ni de mention « Plus ». L'accueil guide dans l'ordre du travail.
 * L'application s'ouvre sur la Synthèse quand une journée se calcule, sinon sur l'accueil. La pastille des problèmes
 * est sur « Contrôles ».
 * Chaque page a un titre et une phrase en mots de tous les jours ; son ancien
 * nom se cherche toujours par « Aller à… ». Unité, vols et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
const URL_SITE=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const LIRE=['Synthèse','En direct','Planning','Période','Détails','Comparer'];
// (Évolution 23 a : « Plan » n'est plus au menu — treize entrées, contre quatorze. Évolution 26 c : « Commandes », en tête
// de « Régler », sans titre d'espace — quatorze entrées. Évolution 26 f : « Régler » dans l'ordre du travail, chaque
// entrée au nom de sa page. Évolution 32 : « Calage », entre « Réglages » et « Contrôles » — quinze entrées.)
const REGLER=[['Commandes',['Commandes']],['L’unité',['Services et équipes','Chemins']],['Vols',['Programme des vols','Planche retour']],['Simulation',['Réglages','Calage','Contrôles']]];
const REGLER_MENU=REGLER.map(([,e])=>['',e]);   // (sans titre d'espace au menu)
/** Le guide de l'accueil (évolution 26 f) : ses six étapes, dans l'ordre du travail. */
const GUIDE=['mu-commandes','mu-services','mu-flux','mu-pas','v-programme','j-chiffres'];
const TREIZE=[...LIRE,...REGLER.flatMap(e=>e[1]),'Fichiers'];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];await VolsExemple.charger(page);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=()=>page.waitForTimeout(150);
 /** Les entrées du menu, dans l'ordre où elles se lisent : celles des deux blocs, puis « Fichiers », en bas. */
 const entrees=()=>page.evaluate(()=>[...document.querySelectorAll('#menu [data-sous-onglet] > span:not(.so-badge), #btn-sauvegarde > span:last-child')].map(x=>x.textContent.trim()));
 const actif=()=>page.evaluate(()=>document.body.dataset.vue==='accueil'?null:document.body.dataset.sous);
 /** L'entrée marquée ouverte : celle du menu, « Fichiers », ou l'accueil (son entrée, en tête du menu — évolution 26 f). */
 const courant=()=>page.evaluate(()=>{
   const m=document.querySelector('#menu [aria-selected=true]'),f=document.querySelector('#btn-sauvegarde[aria-current=page]'),a=document.querySelector('#menu [data-entree=accueil][aria-current=page]');
   return [m&&m.dataset.entree,f&&'fichiers',a&&'accueil'].filter(Boolean).join('+')||null;});
 /** Une étape du guide de l'accueil (évolution 26 f). */
 const etape=c=>page.locator(`#view-accueil .acc-etape[data-etape=${c}]`);
 try{
  await page.goto(URL_SITE);await nav.pret(page);

  // 1. Rien ne se calcule encore : on arrive sur l'accueil — l'histoire en quatre images, puis le guide, dans l'ordre du
  //    travail (évolution 26 f).
  assert.equal(await page.locator('#view-accueil').isVisible(),true,'on arrive sur l’accueil');
  assert.equal(await page.locator('.app').isVisible(),false,'aucune page derrière');
  assert.equal(await courant(),'accueil','son entrée dit qu’on y est');
  assert.equal(await page.locator('.acc-histoire .cm-liste li').count(),4);
  assert.equal(await page.locator('.acc-histoire svg.ico').count(),4,'une image par temps de l’histoire');
  assert.match(await page.locator('.acc-histoire').textContent(),/compagnies[\s\S]*équipes[\s\S]*vols[\s\S]*calcule/);
  // Six étapes, chacune vers sa page.
  assert.deepEqual(await page.locator('#view-accueil .acc-etape-tete').evaluateAll(bs=>bs.map(b=>b.dataset.page)),GUIDE,'le guide, dans l’ordre du travail');
  assert.match(await page.locator('.acc-pied').textContent(),/Fichiers/,'« Fichiers », en bas, comme au menu');
  // Chaque étape dit son état en clair : ce qui est réel, ce qui est un exemple, ce qui reste à faire.
  assert.match(await etape('vols').textContent(),/12 départs · exemple/);
  assert.match(await etape('vols').locator('.acc-etat').textContent(),/provisoire/);
  assert.match(await etape('commandes').textContent(),/compagnies · \d+ commandes · tirées des vols/,'sans liste, les compagnies viennent des vols');
  assert.match(await etape('chemins').textContent(),/\d+ chemins/,'le guide compte les chemins');
  assert.match(await etape('services').textContent(),/aucune équipe/);
  assert.match(await etape('journee').textContent(),/rien à calculer/);
  assert.equal(await page.locator('#view-accueil .acc-etat.verifier').count(),0,'un exemple n’est pas une alerte');
  // Ce qu'il y a à faire ensuite, en un clic.
  assert.match(await page.locator('.acc-suite').textContent(),/À faire ensuite/);
  await page.locator('.acc-suite [data-page]').click();await attendre();
  assert.equal(await courant(),'mu-services');
  assert.equal(await actif(),'mu-services','« Décrire une première équipe » ouvre les services et leurs équipes');

  // 2. Le menu : toutes ses entrées, toujours — sans programme daté, treize (« Période » n’y est pas). Deux blocs,
  //    quatre espaces sans titre sous « Régler » (évolution 26 c) ; ni partie à ouvrir, ni mention « Plus ».
  assert.deepEqual(await entrees(),TREIZE.filter(x=>x!=='Période'));
  assert.deepEqual(await page.locator('#menu .menu-bloc:not(.menu-accueil)').evaluateAll(bs=>bs.map(b=>[b.querySelector('.menu-bloc-titre').textContent,
    [...b.querySelectorAll('.menu-espace')].map(e=>[(e.querySelector('.menu-espace-titre')||{}).textContent||'',[...e.querySelectorAll('[data-sous-onglet]>span:not(.so-badge)')].map(x=>x.textContent)])])),
    [['Lire',[['',LIRE.filter(x=>x!=='Période')]]],['Régler',REGLER_MENU]]);
  assert.equal(await page.locator('#menu .so-plus, #menu .so-secondaire, #menu [data-vers-partie]:not([data-vers-partie=accueil]), #menu .menu-partie').count(),0,'ni « Plus », ni partie à ouvrir');
  assert.equal(await page.locator('#menu > .menu-liste .menu-accueil:first-child [data-vers-partie=accueil]').count(),1,'l’accueil, en tête du menu');
  assert.equal(await page.locator('#menu [data-sous-onglet]:not(:visible)').count(),0,'toutes les entrées se voient');
  assert.equal(await page.locator('#menu [data-sous-onglet] svg.ico').count(),13,'un pictogramme par entrée');
  // Chaque entrée ouvre sa page, ou la première de son groupe ; le fil d'Ariane dit le groupe du menu (évolution 46 e :
  // « Régler », que le menu montre, plutôt que « L’unité » ou « Simulation », qu'il ne montre pas), le titre la page ou le groupe.
  const attendues=[['j-chiffres','Lire','Synthèse'],['j-plan','Lire','En direct'],['at-planning','Lire','Planning des équipes'],['groupe:details','Lire','Détails',['at-repas','v-departs','j-stocks','j-details']],
    ['j-comparer','Lire','Comparer deux essais'],['mu-commandes','Régler','Commandes'],['v-programme','Régler','Programme des vols'],['v-planche','Régler','Planche retour'],
    // « Services et équipes » : une seule page depuis l'évolution 22 (b), sans onglets internes.
    ['mu-services','Régler','Services et équipes'],
    // « Chemins » : une seule page depuis l'évolution 22 (c), sans onglets internes ; « Liens entre services » n'est
    // jamais au menu. « Contrôles » : une seule page depuis l'évolution 22 (d) — deux pages et un panneau en un.
    ['mu-flux','Régler','Chemins'],
    ['rg-simulation','Régler','Réglages de la simulation'],['rg-calage','Régler','Calage'],['mu-pas','Régler','Contrôles']];
  for(const [cle,espace,titre,pages] of attendues){
    await page.locator(`#menu [data-entree="${cle}"]`).click();await attendre();
    assert.equal(await courant(),cle);
    assert.equal(await page.locator('#menu [aria-selected=true]').count(),1,'une seule entrée ouverte');
    assert.equal(await page.locator('#ariane-partie').textContent(),espace,cle);
    assert.equal(await page.locator('#view-title').textContent(),titre,cle);
    assert.deepEqual(await page.locator('#onglets-internes:not([hidden]) [data-sous-onglet]').evaluateAll(bs=>bs.map(b=>b.dataset.sousOnglet)),pages||[],cle+' : ses onglets internes');
    for(const id of pages||[cle]){
      await nav.aller(page,id);
      assert.equal(await actif(),id);
      assert.equal(await courant(),cle,id+' : son entrée reste marquée');
      // Le planning des équipes occupe sa page (correction 18 b) : la phrase du menu n'est pas affichée ; depuis l'évolution 29
      // (c), le planning écrit la sienne, courte.
      if(await page.evaluate(i=>!!OrlyOnglets.page(i).sansIntro,id)){assert.equal(id,'at-planning');assert.equal(await page.locator('#view-intro').textContent(),'Qui travaille, quand, sur quoi',id+' : sa phrase, celle du planning');}
      else assert.ok((await page.locator('#view-intro').textContent()).length>20,id+' : une phrase dit ce qu’on voit');
    }
  }

  // 3. Chaque page a sa nature : on ne règle pas dans les résultats, on ne lit
  //    pas de résultat dans les données.
  await nav.aller(page,'v-programme');
  assert.equal(await page.locator('#imp-vols').isVisible(),true,'les vols s’importent dans Données');
  assert.equal(await page.locator('#shift').isVisible(),false,'le décalage des vols n’y est plus');
  assert.match(await page.locator('.vols-source').textContent(),/Vols d’exemple/,'d’où viennent les vols, dit là où on les change');
  // (Évolution 23 e : « Réglages » montre une section à la fois — `nav.reglage` choisit celle du réglage, comme un clic dans sa liste.)
  await nav.aller(page,'rg-simulation');await nav.reglage(page,'#shift');
  assert.equal(await page.locator('#shift').isVisible(),true,'c’est un réglage');
  assert.equal(await page.locator('#loadDelay').isVisible(),true);
  assert.equal(await page.locator('#imp-vols').isVisible(),false);
  // Tous les réglages de la simulation sur une seule page : horaires, retours, rythme — une section à la fois (évolution 23 e).
  await nav.reglage(page,'[data-at-champ=mat-retours]');
  assert.equal(await page.locator('[data-at-champ=mat-retours]').isVisible(),true,'les retours à la plonge se règlent ici');
  await nav.reglage(page,'#rg-rendement');
  assert.equal(await page.locator('#rg-rendement').isVisible(),true,'le rythme aussi');
  assert.equal(await page.locator('#rg-bareme-panneau').isVisible(),false,'mais pas le barème, qui est une donnée');
  await nav.aller(page,'v-departs');
  assert.equal(await courant(),'groupe:details','les départs prêts ou en retard sont un résultat : un onglet de « Détails »');
  assert.equal(await page.evaluate(()=>document.body.dataset.partie),'resultats');
  assert.equal(await page.locator('#vols-frise .vf-vol').count(),12,'un avion par départ');
  // (Prompt 45b c : un compteur choisit ce que montre la liste.)
  await page.locator('.vf-compte.vf-sans').click();await attendre();
  assert.equal(await page.locator('.vf-compte.vf-sans').getAttribute('aria-pressed'),'true','un compteur choisit ce que montre le tableau');
  await nav.aller(page,'j-chiffres');
  assert.equal(await page.locator('.chiffres-vide').isVisible(),true,'rien à compter : la synthèse dit par où commencer');
  assert.equal(await page.locator('.chiffres-vide [data-page=mu-pas]').count(),1);
  assert.equal(await page.locator('#btn-play').isVisible(),false,'sans lecteur');
  // (Évolution 22 e : les résultats s'exportent dans « Fichiers » ; la Synthèse y mène par un lien discret.)
  assert.equal(await page.locator('#btn-export').count(),0);
  assert.match(await page.locator('.res-actions .vers-fichiers').innerText(),/^Exporter les résultats : Fichiers →$/);
  await nav.aller(page,'j-plan');
  assert.equal(await page.locator('#btn-play').isVisible(),true,'le lecteur accompagne le plan rejoué');
  assert.equal(await page.locator('#plan').isVisible(),true);
  assert.equal(await page.locator('.workbench').isVisible(),true,'avec « En ce moment »');
  await nav.aller(page,'j-comparer');
  assert.equal(await page.locator('#snap-a').isVisible(),true);
  assert.equal(await page.locator('#plan').isVisible(),false,'une page à la fois');
  assert.equal(await page.locator('.workbench').isVisible(),false);
  // « Temps par vol par service » n'est plus une page (évolution 22 b) : les minutes se règlent dans la fiche du service.
  await nav.aller(page,'mu-services');await nav.service(page,'cuisine');await nav.section(page,'temps');
  assert.ok(await page.locator('#mu-services .se-fiche [data-rg-champ=heures]:visible').count()>=3,'les minutes d’un service se règlent dans sa fiche');
  assert.equal(await page.locator('.rg-barres').count(),0,'la page « Temps par vol par service » n’est plus à l’écran');

  // 4. Les outils suivent la page : ceux des cases dans Chemins et Équipes, pas dans les résultats.
  await nav.aller(page,'mu-flux');
  // (Évolution 22 e : l'import et l'export des équipes sont dans « Fichiers » ; la page garde un lien discret.)
  const lienOutils=page.locator('#so-outils .vers-fichiers:visible');
  assert.equal(await page.locator('#at-export').isVisible(),false,'plus de bouton d’export en tête de « Chemins »');
  assert.match(await lienOutils.innerText(),/^Importer ou exporter : Fichiers →$/,'un lien vers « Fichiers » reste à portée, sur la barre des onglets');
  await nav.aller(page,'mu-services');
  assert.equal(await lienOutils.count(),1,'et dans la fiche des services');
  await nav.aller(page,'at-planning');
  assert.equal(await page.locator('#at-export').isVisible(),false,'pas d’import ni d’export des équipes dans les résultats');
  assert.equal(await page.locator('#at-planning').isVisible(),true);
  // Le classeur des temps par vol s'exporte depuis « Fichiers » (évolution 22 b) : son bouton y dit son classeur
  // (PROMPT 45c g : dans la vue « Classeurs Excel »).
  await nav.classeurs(page);
  assert.equal(await page.locator('#rg-export').isVisible(),true);
  assert.equal(await page.locator('#fi-classeurs tr[data-classeur=equipes-chemins] #at-export').isVisible(),true,'le classeur des équipes et des chemins aussi');
  assert.equal(await page.locator('#fi-classeurs tr[data-classeur=equipes-chemins] #at-export').getAttribute('title'),'Les équipes, ce qu’elles préparent et les chemins, dans un classeur Excel','un export dit ce qu’il contient');
  assert.match(await page.locator('#rg-export').getAttribute('aria-label'),/Temps par vol/);
  assert.equal(await page.locator('#fi-classeurs tr[data-classeur=etude] #rg-export').count(),1,'dans le tableau des classeurs');

  // 5. Au clavier : les flèches passent d'une entrée à l'autre, d'un bloc à l'autre ; une seule entrée prend la tabulation.
  await nav.aller(page,'j-comparer');
  assert.equal(await page.locator('#menu [data-sous-onglet][tabindex="0"]').count(),1,'une seule entrée dans l’ordre de tabulation');
  await page.locator('[data-sous-onglet=j-comparer]').focus();await page.keyboard.press('ArrowDown');await attendre();
  assert.equal(await actif(),'mu-commandes','après « Comparer », la première entrée de « Régler » (évolution 26 c : « Commandes »)');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.sousOnglet),'mu-commandes','le focus suit');
  await page.keyboard.press('ArrowUp');await attendre();
  assert.equal(await actif(),'j-comparer');
  await page.keyboard.press('Home');await attendre();
  assert.equal(await actif(),'j-chiffres');
  await page.keyboard.press('ArrowUp');await attendre();
  assert.equal(await courant(),'mu-pas','avant la première, on revient à la dernière');
  // La dernière page ouverte d'un groupe est retenue d'une visite à l'autre : son entrée y ramène.
  // (Évolution 22 c : « Chemins » n'est plus un groupe ; « Détails » en est un.)
  await nav.aller(page,'j-stocks');await nav.aller(page,'j-comparer');
  await page.reload();await nav.pret(page);
  assert.equal(await courant(),'accueil','rien ne se calcule : on revient par l’accueil');
  // Sur l'accueil, aucune entrée n'est ouverte ; la première prend la tabulation, et Entrée l'ouvre sans perdre le focus.
  assert.equal(await page.locator('#menu [aria-selected=true]').count(),0);
  assert.equal(await page.locator('#menu [data-sous-onglet][tabindex="0"]').getAttribute('data-sous-onglet'),'j-chiffres');
  await page.locator('#menu [data-entree="groupe:details"]').click();await attendre();
  assert.equal(await actif(),'j-stocks','« Détails » rouvre la page choisie');
  await page.locator('#menu [data-entree="at-planning"]').click();await attendre();
  assert.equal(await actif(),'at-planning');
  await page.locator('#menu [data-entree="at-planning"]').focus();await page.keyboard.press('ArrowDown');await attendre();
  assert.equal(await actif(),'j-stocks','au clavier aussi');
  // « Chemins » et « Services et équipes » sont chacune une page : l'entrée l'ouvre.
  await page.locator('#menu [data-entree="mu-flux"]').click();await attendre();
  assert.equal(await actif(),'mu-flux');
  await page.locator('#menu [data-entree="mu-services"]').click();await attendre();
  assert.equal(await actif(),'mu-services');
  // Une étape du guide ouvre sa page.
  await nav.accueil(page);
  await etape('chemins').locator('.acc-etape-tete').click();await attendre();
  assert.equal(await actif(),'mu-flux');
  await nav.accueil(page);
  await etape('vols').locator('.acc-etape-tete').click();await attendre();
  assert.equal(await page.evaluate(()=>document.body.dataset.partie),'donnees');
  await nav.accueil(page);
  await page.locator('.acc-pied [data-page=u-sauvegarde]').click();await attendre();
  assert.equal(await courant(),'fichiers');

  // 6. Une équipe qui prépare un repas : l'accueil suit.
  // (Évolution 22 b : une équipe naît dans la fiche de son service, « Ajouter une équipe » ; sa fiche s'ouvre, tous ses réglages dépliés.)
  const id=await nav.ajouterEquipe(page,'prepa');await nav.reglagesEquipe(page,id);
  await page.selectOption(`[data-at="${id}"] [data-at-champ=lot-nouveau]`,'AF/BC');await attendre();
  assert.match(await page.locator(`[data-at="${id}"] .at-chips`).textContent(),/AF · Business/,'les repas s’écrivent en clair');
  await nav.accueil(page);
  assert.match(await etape('services').textContent(),/\d+ commandes sans équipe/);
  assert.match(await etape('journee').textContent(),/en retard|à l’heure/,'la journée a un résultat');
  await nav.aller(page,'j-chiffres');
  assert.equal(await page.locator('#bilan-journee').isVisible(),true,'la synthèse : la journée entière d’abord');
  // Évolution 15 (b) : elle répond aux cinq questions — deux phrases, les cartes, le tableau des services, la courbe.
  // (Évolution 29 a : quatre chiffres et le tableau sur la page ; les phrases, les cartes et la courbe dans « Tout le détail ».)
  assert.equal(await page.locator('#bilan-journee .sy-chiffres .sy-chiffre').count(),4,'quatre chiffres en tête');
  await nav.toutLeDetail(page);
  assert.equal(await page.locator('#bilan-journee .sy-tete .bilan-resume').count(),2,'deux phrases en tête');
  assert.ok(await page.locator('#bilan-journee .sy-carte').count()>=2,'où ça coince, ce qui part en retard');
  assert.ok(await page.locator('#bilan-journee .sy-table tbody tr').count()>=1,'les services');
  // Le tableau des étapes se calcule (« Détails › Commandes », déplié — évolution 22 c) : une cellule mène au chemin
  // de sa commande, dans « Chemins ».
  await nav.etapesCommandes(page);
  assert.equal(await page.locator('.qf-table').isVisible(),true,'le tableau se dessine quand on le déplie');
  await page.locator(`[data-qf=aller][data-classe="AF/BC"][data-service=prepa]`).click();await attendre();
  assert.equal(await actif(),'mu-flux');
  assert.equal(await page.locator('#mu-flux .ch-etape[data-ch-etape=prepa] tr.ch-vise').getAttribute('data-ch-cmd'),'AF/BC');

  // Plus de partie cachée : les anciens « Outils avancés » sont des onglets de leur sujet.
  await nav.accueil(page);
  assert.equal(await page.locator('#btn-avance').count(),0,'plus de bouton à part dans l’en-tête');
  await nav.aller(page,'mu-flux');
  assert.equal(await page.evaluate(()=>document.body.dataset.partie),'organisation');

  // 7. Le sens passe par l'image.
  assert.equal(await page.locator('#menu .menu-entree.actif svg.ico').count(),1,'l’entrée ouverte porte son pictogramme');
  await nav.aller(page,'j-plan');
  assert.ok(await page.locator('#plan .zone-ico').count()>=10,'chaque service du plan a son médaillon');

  // 8. « Fichiers », en bas du menu, et son « ? ».
  await page.locator('#btn-sauvegarde').click();await attendre();
  assert.equal(await actif(),'u-sauvegarde');
  assert.equal(await courant(),'fichiers','« Fichiers » dit qu’on y est ; aucune autre entrée n’est ouverte');
  assert.equal(await page.locator('#ariane-partie').textContent(),'Fichiers');
  assert.equal(await page.locator('#menu [data-sous-onglet]:not(:visible)').count(),0,'le menu reste entier');
  // PROMPT 45c (g) : le « ? » de la page ; le tableau des classeurs, dans sa vue. (Les limites du calcul, derrière ce
  // « ? » depuis le PROMPT 45c, sont passées dans docs/TRACER_L_UNITE.md, section 9 : PROMPT 62 b.)
  await page.locator('#page-aide-btn').click();await attendre();
  assert.equal(await page.locator('#page-aide .page-aide-corps[data-sous~="u-sauvegarde"]').isVisible(),true);
  await page.locator('#page-aide-btn').click();await attendre();
  await page.locator('#panel-donnees [data-fi-vue="classeurs"]').click();await attendre();
  // (Évolution 22 e : l'export des liens est une ligne du tableau des classeurs ; leurs outils d'édition ne suivent pas.)
  assert.equal(await page.locator('#fi-classeurs tr[data-classeur=liens] #fc-export').isVisible(),true);
  assert.equal(await page.locator('#so-outils [data-vue-outils=flux]').isVisible(),false,'les outils des liens ne suivent pas dans « Fichiers »');

  // 9. Pendant l'édition du plan, le menu attend qu'on la termine : toutes ses entrées sont grisées, même après un recalcul.
  await nav.aller(page,'j-plan');await page.locator('#btn-edit').click();await attendre();
  assert.equal(await page.locator('#menu [data-sous-onglet]:not(:disabled)').count(),0,'toutes les entrées attendent');
  assert.equal(await page.locator('#btn-accueil').isDisabled(),true);
  assert.equal(await page.locator('#btn-sauvegarde').isDisabled(),true);
  await page.evaluate(()=>Sim.ateliers.changer(()=>{const a=Sim.ateliers.state.ateliers.at(-1);a.debut=a.debut==='05:00'?'05:15':'05:00';},''));await attendre();
  assert.equal(await page.locator('#menu [data-sous-onglet]:not(:disabled)').count(),0,'encore après un recalcul');
  await page.locator('#edit-done').click();await attendre();
  assert.equal(await page.locator('#menu [data-sous-onglet]:disabled').count(),0);
  assert.equal(await page.locator('#btn-sauvegarde').isDisabled(),false);
  // Le plan (hors du menu depuis l'évolution 23 a) s'ouvre par « Aller à… », en modification ; « Terminer » ramène où l'on était.
  await nav.aller(page,'rg-simulation');
  assert.equal(await page.locator('#menu [data-entree="u-plan"]').count(),0,'« Plan » n’est plus une entrée du menu');
  await nav.aller(page,'u-plan');await attendre();
  assert.equal(await page.evaluate(()=>document.body.classList.contains('plan-editing')),true,'« Aller à… » ouvre le plan en modification');
  await page.locator('#edit-done').click();await attendre();
  assert.equal(await actif(),'rg-simulation','« Terminer » ramène où l’on était');

  // 10. Le contenu commence tout de suite : plus de bandeaux empilés (la barre
  //     du haut, puis le titre de la page et ses outils). Depuis la 2e passe
  //     de direction artistique (15/10), le titre porte sa partie en surtitre
  //     et le nom de la page en grand : une rangée plus haute, toujours une seule.
  //     (Mesuré sur une page sans onglets internes : ceux d'un groupe ajoutent leur rangée.)
  await nav.aller(page,'rg-simulation');
  const haut=await page.evaluate(()=>Math.round(document.getElementById('tete-page').getBoundingClientRect().bottom));
  assert.ok(haut<=132,'le titre de la page finit à '+haut+' px');
  // Sur le plus petit écran visé (1 024 px), rien ne déborde et le menu reste là.
  await page.setViewportSize({width:1024,height:700});await attendre();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'pas de débordement');
  assert.equal(await page.locator('#menu [data-entree="j-chiffres"]').isVisible(),true);
  await nav.accueil(page);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'l’accueil non plus');
  await page.close();

  // 11. Une unité fictive et un programme de vols daté : les treize entrées, dans cet ordre, aux deux tailles d'écran ;
  //     à 1 366 × 768, le menu ne défile pas.
  for(const [w,h] of [[1366,768],[1920,1080]]){
   const T=w+' × '+h+' : ';
   const p=await browser.newPage({viewport:{width:w,height:h}});await VolsExemple.charger(p);p.on('pageerror',e=>errors.push(e.message));
   const lignes=F.volsCsv().trim().split('\n');
   const date='date,'+lignes[0]+'\n'+['2031-03-03','2031-03-04'].flatMap(d=>lignes.slice(1).map(l=>d+','+l)).join('\n')+'\n';
   const site=await F.charger(p,nav,URL_SITE,{csv:date,pageId:'j-chiffres'});
   try{
    const lus=()=>p.evaluate(()=>[...document.querySelectorAll('#menu [data-sous-onglet] > span:not(.so-badge), #btn-sauvegarde > span:last-child')].map(x=>x.textContent.trim()));
    assert.deepEqual(await lus(),TREIZE,T+'les quinze entrées, dans l’ordre');
    // Sans défilement : la zone du menu ne déborde pas, et chaque entrée tient dans l'écran.
    const m=await p.evaluate(()=>{const z=document.querySelector('.barre-defile');
      return {deborde:z.scrollHeight-z.clientHeight,bas:Math.max(...[...document.querySelectorAll('#menu [data-sous-onglet], .barre-pied .barre-lien')].map(b=>b.getBoundingClientRect().bottom)),
        haut:innerHeight,tailles:[...new Set([...document.querySelectorAll('#menu [data-sous-onglet]')].map(b=>parseFloat(getComputedStyle(b).fontSize)))]};});
    assert.ok(m.deborde<=0,T+'le menu ne défile pas (il déborde de '+m.deborde+' px)');
    assert.ok(m.bas<=m.haut,T+'toutes les entrées tiennent dans l’écran ('+m.bas+' / '+m.haut+')');
    assert.ok(m.tailles.every(t=>t>=13),T+'des entrées en 13 px au moins : '+m.tailles);
    // La pastille des problèmes est sur « Contrôles », et nulle part ailleurs : les bloquants plus les « à corriger ».
    // (Évolution 43 b : les points que « Contrôles » montre, un par constat ; avant : les avis du registre.)
    const pastilles=await p.evaluate(()=>({menu:[...document.querySelectorAll('#menu [data-sous-onglet]')].filter(b=>b.querySelector('.so-badge')).map(b=>[b.dataset.entree,+b.querySelector('.so-badge').textContent]),
      compte:OrlyAvis.compte(Sim.pointsDeControles()),infos:Sim.problemes.liste.length-OrlyAvis.compte(Sim.problemes.liste)}));
    assert.ok(pastilles.compte>0,T+'l’unité fictive a des problèmes : '+JSON.stringify(pastilles));
    assert.deepEqual(pastilles.menu,[['mu-pas',pastilles.compte]],T+'une seule pastille, sur « Contrôles »');
    assert.equal(await p.locator('#btn-problemes').count(),0,T+'plus de bouton « Problèmes » au bas du menu (évolution 22 d)');
    // La marque mène à l'accueil ; son entrée, en tête du menu, le dit.
    await p.locator('#btn-accueil').click();await p.waitForTimeout(150);
    assert.equal(await p.locator('#view-accueil').isVisible(),true,T+'la marque mène à l’accueil');
    assert.equal(await p.locator('#menu [data-entree=accueil][aria-current=page]').count(),1,T+'l’entrée de l’accueil le dit');
    assert.deepEqual(await lus(),TREIZE,T+'le menu reste entier sur l’accueil');
    if(w===1366){
     // « Aller à… » : chaque nom de page d'avant l'évolution — et chaque nom plus ancien — mène à sa page.
     // Les cinq pages que « Services et équipes » a reprises (évolution 22 b) se cherchent toujours par leur nom, et par
     // leur nom plus ancien : elles mènent à la page nouvelle, au bon endroit dedans (`lieu`).
     const noms=await p.evaluate(()=>[...Object.values(OrlyOnglets.ONGLETS).flat().flatMap(o=>[[o.id,o.nom,o.nom],...(o.ancien?[[o.id,o.ancien,o.nom]]:[])]),
      ...Object.entries(OrlyOnglets.ANCIENNES).flatMap(([id,a])=>[[a.vers,a.nom,a.nom,a.lieu,id],...(a.ancien?[[a.vers,a.ancien,a.nom,a.lieu,id]]:[])])]);
     // Évolution 22 (c) : « Chemins » a repris trois pages de plus (« Vue d'ensemble », « Chemin d'une commande »,
     // « Étapes de chaque commande ») et garde l'ancien nom de la sienne (« Chemins de production ») : dix-neuf pages.
     // Évolution 22 (d) : « Contrôles » a repris « Contrôles détaillés », et garde l'ancien nom de sa page (« Prêt à
     // simuler ? ») et celui du panneau « Problèmes » : dix-huit pages, douze noms repris. Évolution 26 (c) : « Commandes »,
     // dix-neuf pages. Évolution 32 : « Calage », vingt pages.
     assert.equal(new Set(noms.filter(x=>!x[4]).map(x=>x[0])).size,20,'les vingt pages');
     assert.deepEqual([...new Set(noms.filter(x=>x[4]).map(x=>x[4]))].sort(),['at-chemins','at-equipes','at-grille','at-recap','mu-carte','mu-flux:avant','mu-pas:avant','mu-pas:problemes','rg-minutes','rg-recap','u-lecture','u-services'],'et les douze noms repris');
     // (Correction 23 g : « Temps par vol » ouvrait l'entrée « Tous les temps par vol », son tableau à droite. Évolution 28 e :
     // « Temps par vol » et « Temps par vol par service » mènent au récap des temps de « Commandes ».)
     // (PROMPT 45c c : les sections de la fiche d'un service sont des onglets : le bon est montré.)
     const AU_BON_ENDROIT={'mu-services:equipes':'#mu-services [data-mu-section=equipes]:not([hidden])','mu-services:temps':'#mu-services [data-mu-section=temps]:not([hidden])','mu-services:liste':'#mu-services .se-liste',
       'mu-commandes:recap':'#mu-commandes .co-recap .rg-recap-table',
       'mu-flux:liste':'#mu-flux .ch-liste .mu-svc.actif','mu-flux:etapes':'#mu-flux .ch-etape'};
     for(const [id,cherche,nom,lieu] of noms){
      await nav.terminerPlan(p);
      await p.keyboard.press('Control+k');await p.waitForSelector('dialog.palette [role=option]');
      await p.keyboard.type(cherche);await p.waitForTimeout(150);
      const options=p.locator('dialog.palette [role=option]');
      // (Évolution 26 c : deux pages s'appellent « Commandes » — celle de « Régler », et celle du groupe « Détails », qui se
      // lit « Détails › Commandes » : une page d'un groupe se prend par son chemin.)
      const textes=await options.evaluateAll(os=>os.map(o=>(o.querySelector('.pal-nom')||o).textContent.trim()));
      const dansUnGroupe=await p.evaluate(x=>!!(OrlyOnglets.page(x)||{}).groupe,id);
      let i=textes.findIndex(t=>dansUnGroupe?t.endsWith('› '+nom):t===nom);
      if(i<0)i=textes.findIndex(t=>t===nom||t.endsWith('› '+nom));
      assert.ok(i>=0,'« Aller à… » trouve « '+cherche+' »');
      await options.nth(i).click();await p.waitForTimeout(150);
      assert.equal(await p.evaluate(()=>document.body.dataset.sous),id,'« '+cherche+' » mène à sa page');
      if(lieu){
       assert.equal(await p.locator(AU_BON_ENDROIT[id+':'+lieu]).first().isVisible(),true,'« '+cherche+' » mène au bon endroit : '+lieu);
       if(id==='mu-services')assert.equal(await p.locator('#mu-services .se-equipe').count(),0,'« '+cherche+' » : la fiche du service, pas celle d’une équipe');
       else if(id==='mu-commandes')assert.equal(await p.locator('#mu-commandes [data-co-vue="recap"]').getAttribute('aria-pressed'),'true','« '+cherche+' » : la vue « Récap des temps »');
       else assert.equal(await p.locator('[data-mu-graphe]:visible').count(),1,'« '+cherche+' » : le chemin, dans le seul éditeur');
      }
     }
     await nav.terminerPlan(p);
     // Le nom court d'une entrée et le nom d'une partie d'avant se cherchent aussi.
     for(const [cherche,attendu] of [['Retours','Planche retour'],['Fichiers','Fichiers'],['Sauvegarde','Fichiers'],['Résultats','Synthèse'],['Équipes','Services et équipes']]){
      await p.keyboard.press('Control+k');await p.waitForSelector('dialog.palette [role=option]');
      await p.keyboard.type(cherche);await p.waitForTimeout(150);
      const trouves=await p.locator('dialog.palette [role=option] .pal-nom').allTextContents();
      assert.ok(trouves.map(t=>t.trim()).includes(attendu),'« '+cherche+' » propose « '+attendu+' » : '+trouves.join(' | '));
      await p.keyboard.press('Escape');await p.waitForTimeout(100);
     }
    }
    // Une journée se calcule : rechargée, l'application s'ouvre sur la Synthèse, pas sur l'accueil. (Les vols importés
    // restent d'une visite à l'autre, évolution 30 a : le programme daté est toujours là, « Période » avec lui.)
    await nav.aller(p,'j-comparer');await nav.aller(p,'rg-simulation');await nav.recharger(p);
    assert.equal(await p.evaluate(()=>!!Sim.ateliers.resultat&&Sim.ateliers.resultat.ok!==false&&Sim.ateliers.resultat.lots.length>0),true,T+'une journée se calcule');
    assert.deepEqual(await p.evaluate(()=>[document.body.dataset.vue,document.body.dataset.sous,document.getElementById('view-title').textContent]),['plan','j-chiffres','Synthèse'],T+'elle s’ouvre sur la Synthèse');
    assert.equal(await p.locator('#view-accueil').isVisible(),false);
    assert.equal(await p.locator('#bilan-journee').isVisible(),true);
    assert.equal(await p.locator('#menu [aria-selected=true]').getAttribute('data-entree'),'j-chiffres');
    assert.deepEqual(await lus(),TREIZE,T+'le programme daté est resté : quinze entrées, « Période » comprise');
    // Cette ouverture n'est pas un choix : la dernière page choisie de « Lire » reste « Comparer ».
    assert.deepEqual(await p.evaluate(()=>[Sim.onglets.ouverture,Sim.onglets.choix.resultats,JSON.parse(localStorage.getItem('ory-menu-pages')).resultats]),[true,'j-comparer','j-comparer'],T+'la page choisie reste retenue');
   }finally{site.effacer();await p.close();}
  }

  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('menu-browser : ok — l’accueil en tête, quinze entrées en deux blocs, dans l’ordre, à 1 366 × 768 et 1 920 × 1 080, sans défilement ; l’accueil suit ; ouverture sur la Synthèse ; une pastille, sur « Contrôles » ; chaque ancien nom par « Aller à… »');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
