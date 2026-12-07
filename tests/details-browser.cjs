/* Évolution 15 (c) — moins de pages, et des chiffres qui ne se contredisent
 * plus, dans la page, sur l'unité et les vols fictifs :
 *   — le menu des Résultats : six entrées ; « Détails » en quatre onglets
 *     internes, dans l'ordre ; « Étapes de chaque commande » dans Chemins ;
 *   — les anciens identifiants de page et « Aller à… » mènent au bon endroit ;
 *   — les compteurs de la Synthèse et des pages de détail sont égaux, avec les
 *     mêmes mots ; Commandes et Vols montrent d'abord les exceptions, le reste
 *     se déplie ;
 *   — aucune durée en minutes au-delà de 60 dans les résultats ;
 *   — pas d'alerte de stock sans seuil réglé ; « À regarder » se tait quand
 *     il n'a rien à dire.
 * Aucune donnée de l'unité : tout est fictif. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {siteSansPlan}=require('./plan-fictif.cjs');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

/** Les durées écrites en minutes au-delà d'une heure, dans le texte visible d'un élément. */
const tropDeMinutes=texte=>[...String(texte).matchAll(/(\d[\d   ]*) ?min\b/g)].map(m=>+m[1].replace(/\D/g,'')).filter(v=>v>=60);

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const site=siteSansPlan(),page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const sous=()=>page.evaluate(()=>document.body.dataset.sous);
 const ch=await F.charger(page,nav,site.url('index.html'),{pageId:'j-chiffres'});
 try{
  // 1. Le menu des Résultats et les onglets de « Détails ».
  // Le bloc « Lire » du menu (évolution 22 a) : ses entrées, sous leur nom court.
  assert.deepEqual(await page.locator('#menu [data-bloc=lire] [data-sous-onglet]>span:not(.so-badge)').allTextContents(),['Synthèse','En direct','Planning','Détails','Comparer']);
  await page.locator('#sous-onglets [data-sous-onglet]').filter({hasText:'Détails'}).click();await attendre();
  assert.equal(await sous(),'at-repas','« Détails » s’ouvre sur les commandes');
  assert.equal(await page.locator('#view-title').textContent(),'Détails');
  assert.deepEqual(await page.locator('#onglets-internes [data-sous-onglet]').allTextContents(),['Commandes','Vols','Stocks et retours','Heures sup et renforts']);
  await page.locator('#onglets-internes [data-sous-onglet=j-stocks]').click();await attendre();
  assert.equal(await sous(),'j-stocks');
  assert.equal(await page.locator('#onglets-internes [aria-selected=true]').textContent(),'Stocks et retours');
  // Au clavier, les flèches parcourent les onglets internes, et le focus y reste.
  const focus=()=>page.evaluate(()=>{const a=document.activeElement;return a&&a.closest('#onglets-internes')?a.dataset.sousOnglet:null;});
  await page.locator('#onglets-internes [data-sous-onglet=j-stocks]').focus();await page.keyboard.press('ArrowRight');await attendre();
  assert.equal(await sous(),'j-details');assert.equal(await focus(),'j-details','le focus reste dans les onglets internes');
  await page.keyboard.press('ArrowLeft');await attendre();
  assert.equal(await sous(),'j-stocks');assert.equal(await focus(),'j-stocks');
  // « Détails » rouvre le dernier onglet ouvert.
  await nav.aller(page,'j-chiffres');await page.locator('#sous-onglets [data-sous-onglet]').filter({hasText:'Détails'}).click();await attendre();
  assert.equal(await sous(),'j-stocks');
  // « Étapes de chaque commande » n'est plus une page (évolution 22 c) : son identifiant mène à « Chemins », dans « L'unité ».
  await nav.aller(page,'at-grille');
  assert.deepEqual(await page.evaluate(()=>[document.body.dataset.partie,document.body.dataset.sous]),['organisation','mu-flux']);
  assert.equal(await page.locator('#menu [aria-selected=true]').getAttribute('data-entree'),'mu-flux');

  // 2. Les anciens identifiants et « Aller à… ».
  for(const id of ['at-repas','v-departs','j-stocks','j-details']){
   await page.evaluate(id=>{const b=document.createElement('button');b.dataset.page=id;b.id='lien-test';document.body.append(b);b.click();b.remove();},id);await attendre();
   assert.equal(await sous(),id,'un lien vers '+id);
   assert.equal(await page.locator('#onglets-internes').isVisible(),true,id+' : les onglets de « Détails »');
  }
  await nav.aller(page,'j-chiffres');
  await page.keyboard.press('Control+k');await page.keyboard.type('Heure de chaque commande');await attendre(150);
  assert.equal(await page.locator('dialog.palette [role=option] .pal-nom').first().textContent(),'Détails › Commandes','l’ancien nom se cherche toujours');
  await page.keyboard.press('Enter');await attendre(300);
  assert.equal(await sous(),'at-repas');

  // 3. Les compteurs : les mêmes nombres, avec les mêmes mots, sur la Synthèse et dans « Détails ».
  const comptes=sel=>page.evaluate(sel=>Object.fromEntries([...document.querySelectorAll(sel+' .sy-comptes>div')].map(d=>[d.querySelector('dt').textContent,d.querySelector('dd').textContent])),sel);
  // (Évolution 29 a : sur la Synthèse, les comptes sont dans « Tout le détail ».)
  await nav.aller(page,'j-chiffres');await nav.toutLeDetail(page);const synthese=await comptes('#bilan-journee');
  await nav.aller(page,'at-repas');const commandes=await comptes('#at-classes');
  await nav.aller(page,'v-departs');const vols=await comptes('#vols-comptes');
  assert.ok(Object.keys(commandes).length>=2&&Object.keys(vols).length>=1,JSON.stringify({commandes,vols}));
  assert.deepEqual({...commandes,...vols},synthese,'la Synthèse et les pages de détail disent la même chose');
  assert.ok(Object.keys(commandes).every(q=>/^Commandes (de repas|d’équipement)/.test(q)),'un compteur dit son périmètre : '+Object.keys(commandes));

  // 4. Commandes et Vols : les exceptions d'abord. Prompt 45b (b) : les commandes à l'heure suivent, sans rien à déplier ;
  // une rangée les annonce.
  await nav.aller(page,'at-repas');
  const rangs=await page.locator('#at-classes tbody tr').evaluateAll(trs=>trs.map(t=>t.classList.contains('at-groupe')?'|':((t.querySelector('.at-etat')||{}).textContent||'')));
  const coupe=rangs.indexOf('|'),etats=rangs.slice(0,coupe);
  assert.ok(coupe>0&&etats.every(t=>!/à l’heure/.test(t)),'les exceptions d’abord : '+etats.join(', '));
  assert.match(await page.locator('#at-classes .at-groupe').textContent(),/^\d+ commandes? à l’heure/);
  assert.ok(rangs.slice(coupe+1).some(t=>/à l’heure/.test(t)),'puis les commandes à l’heure, à la vue');
  assert.equal(await page.locator('#at-classes [aria-expanded]').count(),0,'rien à déplier');
  await nav.aller(page,'v-departs');
  // Prompt 45b (c) : les compteurs choisissent ce que montre la liste ; les vols en retard d'abord, s'il y en a.
  const ordre=await page.locator('#flight-rows tr[class^=vol-]').evaluateAll(trs=>trs.map(t=>t.className));
  const enRetard=+(await page.locator('#vols-frise .vf-compte.vf-tard b').textContent());
  assert.equal(await page.locator('#vols-frise [aria-pressed=true]').getAttribute('data-vf-filtre'),enRetard?'late':'ontime');
  assert.ok(ordre.length>0&&ordre.every(c=>c===(enRetard?'vol-late':'vol-ready')),'la liste : '+ordre.join(' '));
  assert.equal(await page.locator('#view-vols [aria-expanded], #view-vols details:visible').count(),0,'rien à déplier');

  // 5. Aucune durée en minutes au-delà de 60, dans les pages des résultats (et « Comparer », avec deux essais).
  await nav.aller(page,'j-comparer');await page.locator('#snap-a').click();await attendre();
  await page.evaluate(()=>Sim.ateliers.changer(()=>{const a=Sim.ateliers.state.ateliers.find(x=>x.id==='mo');a.personnes=(a.personnes||0)+2;},''));await attendre();
  await nav.aller(page,'j-comparer');await page.locator('#snap-b').click();await attendre();
  for(const id of ['j-chiffres','j-plan','at-planning','at-repas','v-departs','j-stocks','j-details','j-comparer']){
   await nav.aller(page,id);await attendre(300);
   const texte=await page.locator('#workspace').innerText(),infos=await page.evaluate(()=>[...document.querySelectorAll('#at-planning [data-info]')].map(e=>e.dataset.info).join('\n'));
   assert.deepEqual(tropDeMinutes(texte+'\n'+(id==='at-planning'?infos:'')),[],id+' : une durée de plus d’une heure s’écrit en heures');
   assert.doesNotMatch(texte,/\d+,\d+ heures de travail/,id+' : pas d’heures décimales');
  }
  const rubriques=await page.locator('#compare .compare-groupe').allTextContents();
  assert.deepEqual(rubriques.slice(0,5),['Le scénario : ce qui change entre A et B','1. Combien de personnes faut-il ?','2. Où et quand ça coince ?',
    '3. À quelle heure chaque service finit-il ?','4. Qu’est-ce qui part en retard ?'],'« Comparer » se range selon les questions');

  // 6. Pas d'alerte de stock sans seuil réglé ; avec un seuil, les stocks plus longs.
  await nav.aller(page,'j-stocks');
  assert.equal(await page.locator('#journee-stocks .tp-plus24').count(),0,'sans durée maximale réglée, aucune alerte de stock');
  await page.evaluate(()=>Sim.seuils.enregistrer({dureeStockMax:600}));await page.evaluate(()=>Sim.ateliers.changer(()=>{},''));await attendre(400);
  await nav.aller(page,'j-stocks');
  const longs=await page.evaluate(()=>Sim.ateliers.resultat.stocks.parLien.filter(l=>l.dureeMax>600).length);
  assert.ok(longs>0);assert.equal(await page.locator('#journee-stocks .tp-plus24').count(),longs,'un stock plus long que 10 h 00 : signalé');
  assert.match(await page.locator('#journee-stocks .tp-plus24').first().textContent(),/plus de 10 h 00/);
  // Une quantité porte son unité : un lien d'équipement ne s'écrit pas « 0 repas ».
  assert.doesNotMatch(await page.locator('#journee-stocks .tp-table').innerText(),/\b0\s+repas/);
  // « Bouchon » à la plonge (correction 19 b) : du sale reste le soir dans l'unité fictive, et l'équipe du matin le lave
  // pendant sa présence — un reste normal, sans alerte ni bouchon (avec l'évolution 18, tout reste était un bouchon). Le
  // bouchon ne tient plus qu'à l'attente d'un vol revenu : au seuil d'une minute, oui ; au seuil d'un jour, non. temps.js
  // (commun, non modifié) dit ce sale « jamais lavé », en alerte : la version 1 le corrige.
  const plonge=await page.evaluate(()=>({moteur:Sim.ateliers.resultat.plonge,rep:Sim.reponses().plonge}));
  assert.ok(plonge.moteur&&plonge.moteur.resteSale>0&&plonge.moteur.attenteMax<60,JSON.stringify(plonge.moteur&&{a:plonge.moteur.attenteMax,s:plonge.moteur.resteSale}));
  assert.ok(plonge.rep.lendemain&&plonge.rep.lendemain.absorbe===true&&plonge.rep.attenteMax>1&&plonge.rep.attenteMax<60,JSON.stringify(plonge.rep));
  const etiquette=()=>page.locator('#journee-stocks .tp-etiquette.alerte',{hasText:'Bouchon'}).count();
  const tuileDuSoir=()=>page.evaluate(()=>{const t=[...document.querySelectorAll('#journee-stocks .tp-tuile')].find(x=>x.querySelector('span').textContent==='Reste sale le soir');
    return [t.classList.contains('alerte'),t.querySelector('em').textContent];});
  for(const [attenteLot,bouchon] of [[1,1],[1440,0]]){
   await page.evaluate(a=>Sim.seuils.enregistrer({attenteLot:a}),attenteLot);await page.evaluate(()=>Sim.ateliers.changer(()=>{},''));await attendre(400);
   await nav.aller(page,'j-stocks');
   assert.equal(await etiquette(),bouchon,'un vol attend son tunnel quelques minutes : bouchon au seuil d’une minute, pas au seuil d’un jour ('+attenteLot+' min)');
   assert.equal(await page.locator('#journee-stocks .tp-tuile.alerte').count(),2*bouchon,'les deux tuiles du bouchon ; le sale du soir, absorbé, n’est pas une alerte');
   assert.deepEqual(await tuileDuSoir(),[false,'lavé le lendemain matin']);
  }
  // Un reste que le matin ne peut pas absorber : bouchon, quel que soit le seuil, et le sale du soir en alerte.
  const deborde=await page.evaluate(()=>{
   const box=document.createElement('div');
   box.innerHTML='<div class="tp-tuile"><span>Le plus de sale pas encore lavé</span></div><div class="tp-tuile"><span>Attente la plus longue</span></div>'
     +'<div class="tp-tuile alerte"><span>Reste sale le soir</span><b>380 u</b><em>jamais lavé</em></div><p class="tp-phrase">La plonge lave par vol.</p>';
   OrlyResultatsVue.completerStocks(box,{plonge:{attenteMax:0,resteSale:380},stocks:{parLien:[]}},{...OrlyReponses.SEUILS_DEFAUT,attenteLot:1440},{attenteMax:0,lendemain:{vols:2,minutes:150,absorbe:false}});
   return {etiquettes:box.querySelectorAll('.tp-etiquette').length,alertes:box.querySelectorAll('.tp-tuile.alerte').length,note:box.querySelector('em').textContent};
  });
  assert.deepEqual(deborde,{etiquettes:1,alertes:3,note:'plus que le matin du lendemain ne peut en laver'});
  // Et l'inverse, sur une plonge dessinée comme temps.js la dessine : une heure et demie d'attente, rien de sale le soir, un seuil de 2 h.
  const retire=await page.evaluate(()=>{
   const box=document.createElement('div');
   box.innerHTML='<div class="tp-tuile alerte"><span>Le plus de sale pas encore lavé</span></div><div class="tp-tuile alerte"><span>Attente la plus longue</span></div>'
     +'<p class="tp-phrase"><b class="tp-etiquette alerte">▲ Bouchon</b> La plonge suit.</p>';
   OrlyResultatsVue.completerStocks(box,{plonge:{attenteMax:90,resteSale:0},stocks:{parLien:[]}},{...OrlyReponses.SEUILS_DEFAUT,attenteLot:120});
   return {etiquettes:box.querySelectorAll('.tp-etiquette').length,alertes:box.querySelectorAll('.alerte').length,phrase:box.querySelector('.tp-phrase').textContent};
  });
  assert.deepEqual(retire,{etiquettes:0,alertes:0,phrase:'La plonge suit.'},'sous le seuil, sans sale le soir : pas de bouchon');
  await page.evaluate(()=>localStorage.removeItem('ory-seuils-v1'));

  // 7. « À regarder » se tait quand il n'a rien à dire : au début de la journée rejouée, personne n'attend ; et aucune attente
  //    de la journée ne passe un seuil de 24 h. Au seuil d'une heure, il dit qui attend le plus sur la journée.
  await page.evaluate(()=>Sim.seuils.enregistrer({attenteLot:1440}));
  //    La plonge de l'unité fictive laisse des vols à laver le lendemain, que l'équipe du matin lave pendant sa présence : un
  //    reste normal, dont le panneau n'a rien à dire (correction 19 b ; avec l'évolution 18, il disait « … laisse 2 vols à
  //    laver le lendemain (1 h 15 de lavage). », et ne se taisait que sans la plonge).
  await nav.aller(page,'j-plan');await page.evaluate(()=>Sim.vue.allerA(Sim.vue.debut));await attendre(300);
  assert.deepEqual(await page.evaluate(()=>Sim.reponses().plonge.lendemain),{vols:2,minutes:75,absorbe:true});
  assert.equal(await page.locator('#goulot-info').isVisible(),false,'rien à dire : rien d’affiché');
  await page.evaluate(()=>Sim.seuils.enregistrer({attenteLot:60}));await page.evaluate(()=>Sim.vue.allerA(Sim.vue.debut+1));await attendre(300);
  // Correction 18 (a) : la phrase suit l'attente d'un arrivage (les lots livrés ensemble), celle de la Synthèse.
  assert.match(await page.locator('#goulot-info').innerText(),/ce sont les arrivages de .* qui attendent le plus : \d+ h \d\d en tout/,'au-delà du seuil : il le dit, en heures');
  await page.evaluate(()=>localStorage.removeItem('ory-seuils-v1'));

  assert.deepEqual(errors,[],errors.join(' | '));
  console.log('details-browser : ok — menu et onglets (clavier compris), anciens identifiants, compteurs égaux, exceptions d’abord, durées en heures, alertes au seuil (stocks, bouchon).');
 }catch(e){console.error(e);process.exitCode=1;}finally{ch.effacer();site.effacer();await browser.close();}
})();
