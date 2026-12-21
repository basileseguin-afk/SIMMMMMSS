/* Le handling dans l'interface : il se pose sur un chemin comme un service,
 * mais sa case charge des vols (retour d'usage du 28/09). Il a son service à
 * lui, « Handling » : la zone « handling » du plan est CF départ food, le
 * service des checkeurs (retour d'usage du 05/10). */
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
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();

  // 0. Sans handling, la page des départs le dit, et propose de le mettre en place.
  await nav.aller(page,'v-departs');
  assert.match(await page.locator('#vols-handling').innerText(),/Pas de handling pour l’instant/);
  assert.equal(await page.locator('[data-vh-action=brancher]').count(),1);
  // Le service du handling, à côté de CF départ food.
  const H=await page.evaluate(()=>Sim.ateliers.a.creerHandling());await attendre();
  assert.ok(H&&H!=='handling','un service Handling à lui');
  await page.evaluate(h=>{window.H=h;},H);   // lu aussi dans la page

  // 1. Sur le chemin d'AF · Business, on ajoute le handling : son équipe est un handling, partagé.
  //    (Évolution 22 c : dans « Chemins ». La commande a sa variante, l'étape y entre à sa place, et le tableau de
  //    l'étape crée l'équipe du service — avant, elle naissait avec l'étape, dans « Chemin d'une commande ».)
  const ajouterHandling=async cmd=>{
    await nav.cheminDe(page,cmd);await nav.sectionChemin(page,'suivi');
    // Elle suit un chemin partagé : on lui fait sa variante, modifiable sur place.
    if(await page.locator(`#mu-flux [data-ch-variante] option[value="${cmd}"]`).count()){await page.locator('#mu-flux [data-ch-variante]').selectOption(cmd);await attendre();}
    await nav.sectionChemin(page,'schema');   // (PROMPT 45c e : le schéma est une vue de la fiche)
    await page.selectOption('#mu-flux [data-mu-flux-ajout]',H);await attendre();
    await page.locator(`#mu-flux [data-mu-graphe] [data-noeud="${H}"]`).click();await attendre();
  };
  await ajouterHandling('AF/BC');
  assert.match(await page.locator('#mu-flux .ch-etape tr[data-ch-cmd="AF/BC"]').innerText(),/à corriger/,'l’étape n’a pas encore d’équipe');
  assert.match(await page.locator('#mu-flux .ch-etape select[data-ch-equipe="AF/BC"] option[value="+"]').innerText(),/Créer l’équipe de .* : elle sert toutes les commandes/);
  await page.locator('#mu-flux .ch-etape select[data-ch-equipe="AF/BC"]').selectOption('+');await attendre();
  const cases=await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.service===H));
  assert.equal(cases.length,1);
  assert.equal(cases[0].type,'handling');
  assert.deepEqual(cases[0].lots,[],'pas de liste de commandes');
  const id=cases[0].id;
  assert.match(await page.locator('#mu-flux .ch-etape tr[data-ch-cmd="AF/BC"]').innerText(),/charge les vols de toutes les commandes/);
  // Une seconde commande qui passe par le handling ne crée pas de seconde équipe : elle est servie.
  await ajouterHandling('AF/YC');
  assert.match(await page.locator('#mu-flux .ch-etape tr[data-ch-cmd="AF/YC"]').innerText(),/charge les vols de toutes les commandes/);
  assert.equal(await page.locator('#mu-flux .ch-etape .ch-a-corriger').count(),0,'rien à corriger');
  assert.equal(await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.service===H).length),1,'un seul handling, partagé');

  // Une compagnie dont rien n'est construit n'est pas chargée (02/10) : une équipe
  // de repas prépare les commandes du jour, en très peu de temps.
  await page.evaluate(()=>Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.push({id:'repas',nom:'Repas',service:'prepa',type:'manuel',debut:'00:00',jour:-1,personnes:50,pauses:[],
    lots:Sim.ateliers.classes.map(c=>[c.id]),minutes:Object.fromEntries(Sim.ateliers.classes.map(c=>[c.id,1])),regime:{actif:false}});},''));await attendre();

  // 2. Le calcul suit les vols : AF chargé, dans l'ordre des départs.
  const r=await page.evaluate(()=>{const r=Sim.ateliers.resultat;return {vols:r.vols.map(v=>({id:v.id,depart:v.depart,debut:v.debut,etat:v.etat})),k:r.indicateurs};});
  assert.ok(r.vols.length>0,'des vols suivis');
  const faits=r.vols.filter(v=>v.debut!=null);
  for(let i=1;i<faits.length;i++)assert.ok(faits[i].debut>=faits[i-1].debut,'ordre strict des départs');
  assert.equal(r.k.volsSuivis,r.vols.length);

  // 3. La fiche : type, vols en même temps, pas avant, durées par compagnie.
  await nav.reglagesEquipe(page,id);await attendre();
  const fiche=page.locator(`[data-at="${id}"]`);
  assert.equal(await fiche.locator('[data-at-champ=type]').inputValue(),'handling');
  assert.equal(await fiche.locator('[data-at-champ=jour]').count(),0,'pas de choix du jour : le handling travaille le jour J');
  assert.match((await fiche.innerText())+' '+await nav.aidePage(page),/le jour J des vols/);   // (PROMPT 45c d : ou derrière le « ? »)
  await fiche.locator('[data-at-champ=avance]').fill('2');await fiche.locator('[data-at-champ=avance]').dispatchEvent('change');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).avance,id),120,'saisi en heures, gardé en minutes');
  // Chaque compagnie des vols a sa ligne : sa durée se saisit directement.
  // (Évolution 50 : la fiche a trois onglets ; celui du champ s'ouvre, comme à la main.)
  const montrer=sel=>nav.montrer(page,`[data-at="${id}"] ${sel}`);
  await montrer('[data-at-champ=duree][data-cie=AF]');
  await page.locator(`[data-at="${id}"] [data-at-champ=duree][data-cie=AF]`).fill('50');
  await page.locator(`[data-at="${id}"] [data-at-champ=duree][data-cie=AF]`).dispatchEvent('change');await attendre();
  assert.equal(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).durees.AF,id),50);
  const af=await page.evaluate(()=>Sim.ateliers.resultat.vols.find(v=>v.cie==='AF'&&v.fin!=null));
  assert.ok(af&&Math.round(af.fin-af.debut)>=50,'un vol AF dure 50 min');
  // Les chauffeurs (retour d'usage : « 2 chauffeurs pour les long courrier, 1 pour les court ») :
  // un créneau, AF en long courrier ; un vol AF prend 2 chauffeurs, un TX 1.
  await montrer('[data-at-action=creneau-ajouter]');
  await page.locator(`[data-at="${id}"] [data-at-action=creneau-ajouter]`).click();await attendre();
  const cr=await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id).creneaux,id);
  assert.equal(cr.length,1,'un créneau de chauffeurs');
  await page.locator(`[data-at="${id}"] [data-at-champ=creneau-de][data-index="0"]`).fill('00:00');
  await page.locator(`[data-at="${id}"] [data-at-champ=creneau-de][data-index="0"]`).dispatchEvent('change');await attendre();
  await page.locator(`[data-at="${id}"] [data-at-champ=creneau-a][data-index="0"]`).fill('23:59');
  await page.locator(`[data-at="${id}"] [data-at-champ=creneau-a][data-index="0"]`).dispatchEvent('change');await attendre();
  await page.locator(`[data-at="${id}"] [data-at-champ=creneau-n][data-index="0"]`).fill('6');
  await page.locator(`[data-at="${id}"] [data-at-champ=creneau-n][data-index="0"]`).dispatchEvent('change');await attendre();
  await montrer('select[data-at-champ=categorie][data-cie=AF]');
  await page.locator(`[data-at="${id}"] select[data-at-champ=categorie][data-cie=AF]`).selectOption('long');await attendre();
  assert.deepEqual(await page.evaluate(id=>{const a=Sim.ateliers.state.ateliers.find(x=>x.id===id);return [a.longs,a.creneaux[0]];},id),[['AF'],{de:'00:00',a:'23:59',n:6}]);
  const parCie=await page.evaluate(()=>Object.fromEntries(Sim.ateliers.resultat.vols.filter(v=>v.chauffeurs).map(v=>[v.cie,[v.chauffeurs,v.categorie]])));
  assert.deepEqual(parCie.AF,[2,'long'],'un long courrier prend 2 chauffeurs');
  const court=Object.entries(parCie).find(([c])=>c!=='AF');
  assert.ok(court&&court[1][0]===1&&court[1][1]==='court','un court courrier en prend 1');
  await montrer('[data-at-champ=chauffeurs-long]');
  await page.locator(`[data-at="${id}"] [data-at-champ=chauffeurs-long]`).fill('3');
  await page.locator(`[data-at="${id}"] [data-at-champ=chauffeurs-long]`).dispatchEvent('change');await attendre();
  assert.equal(await page.evaluate(()=>Sim.ateliers.resultat.vols.find(v=>v.cie==='AF'&&v.chauffeurs).chauffeurs),3,'réglable');
  assert.match((await fiche.innerText())+' '+await nav.aidePage(page),/récupère les trolleys prêts dans la CF départ/);   // (PROMPT 45c d : ou derrière le « ? »)
  // Le camion (retour d'usage : « chauffeurs par camion, vols par camion, et le temps = aller sur
  // la piste + charger l'avion + revenir à l'unité ») : chaque partie se règle, le total se lit.
  const champ=async(sel,v)=>{await montrer(sel);await page.locator(`[data-at="${id}"] ${sel}`).fill(String(v));await page.locator(`[data-at="${id}"] ${sel}`).dispatchEvent('change');await attendre();};
  await champ('[data-at-champ=temps][data-map=allers][data-cie="*"]',10);
  await champ('[data-at-champ=temps][data-map=retours][data-cie="*"]',12);
  await champ('[data-at-champ=temps][data-map=volsCamion][data-cie="*"]',2);
  // Propre à une compagnie (retour d'usage : « cela dépend de la compagnie »).
  const autre=await page.evaluate(id=>[...document.querySelectorAll(`[data-at="${id}"] [data-at-champ=temps][data-map=volsCamion]`)].map(i=>i.dataset.cie).find(c=>c!=='*'),id);
  await champ(`[data-at-champ=temps][data-map=volsCamion][data-cie="${autre}"]`,3);
  assert.deepEqual(await page.evaluate(id=>Sim.ateliers.state.ateliers.find(x=>x.id===id).volsCamion,id),{[autre]:3});
  await champ('[data-at-champ=camions]',3);
  const h=await page.evaluate(id=>{const a=Sim.ateliers.state.ateliers.find(x=>x.id===id);return [a.allers,a.retours,a.volsParCamion,a.camions];},id);
  assert.deepEqual(h,[{'*':10},{'*':12},2,3]);
  const tr=await page.evaluate(()=>{const l=Sim.ateliers.resultat.lots.find(x=>x.handling&&x.trajet&&x.cie==='AF');return l&&[l.trajet.aller,l.trajet.dureeRetour,l.fin-l.trajet.depart];});
  assert.deepEqual(tr.slice(0,2),[10,12],'le trajet compte l’aller et le retour');
  assert.ok(tr[2]>=60,'AF : chargé après 10 min d’aller et 50 min de chargement');
  assert.match(await page.locator(`[data-at="${id}"] .at-cies-toutes`).innerText(),/\b\d+ min/,'le trajet total se lit');

  // 4. Les départs disent « chargé à », la synthèse compte les vols.
  await nav.aller(page,'v-departs');
  // (Prompt 45b c : la ligne du handling dit ses chiffres ; chargés à l'heure se lit dans les comptes, dessous.)
  assert.match(await page.locator('#vols-handling').innerText(),/Handling « .+ »[\s\S]*à la fois[\s\S]*pas avant départ − \d/);
  assert.match(await page.locator('#vols-comptes').innerText(),/Vols chargés à l’heure\s+\d+ sur \d+/);
  // Les chemins qui n'y passent pas encore le reçoivent d'un geste, sans seconde case.
  const sans=await page.evaluate(()=>Sim.ateliers.state.parcours.filter(p=>!p.noeuds.includes(H)).length);
  if(sans){await page.locator('[data-vh-action=brancher]').click();await attendre();}
  assert.equal(await page.evaluate(()=>Sim.ateliers.state.parcours.filter(p=>!p.noeuds.includes(H)).length),0);
  assert.equal(await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.type==='handling').length),1);
  // « Régler le handling » ouvre sa fiche.
  await page.locator('[data-vh-action=regler]').click();await attendre();
  // (Évolution 22 b : dans « Services et équipes » — l'équipe ne se règle que là.)
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-services');
  assert.equal(await page.evaluate(()=>Sim.unite.equipeOuverte),id);
  assert.equal(await page.locator(`#mu-services .se-equipe [data-at="${id}"]`).first().isVisible(),true);
  await nav.aller(page,'v-departs');
  // Prompt 45b (c) : les compteurs choisissent ce que montre la liste ; les vols chargés, à l'heure ou en retard.
  const charges=[];for(const g of ['ontime','late']){await page.locator(`#vols-frise [data-vf-filtre=${g}]`).click();await attendre();charges.push(await page.locator('#flight-rows').innerText());}
  assert.match(charges.join('\n'),/chargé à \d\d:\d\d/);
  await nav.aller(page,'j-chiffres');
  // Le texte de la page, pas son rendu : le libellé s'affiche en petites capitales (15/10).
  assert.match(await page.locator('#bilan-journee').textContent(),/Vols chargés à l’heure/);

  // 5. Revenir à une équipe qui prépare efface les réglages du handling.
  await nav.reglagesEquipe(page,id);await attendre();
  await nav.montrer(page,`[data-at="${id}"] [data-at-champ=type]`);   // (évolution 50 : l'onglet « Réglages avancés »)
  await page.locator(`[data-at="${id}"] [data-at-champ=type]`).selectOption('manuel');await attendre();
  const a=await page.evaluate(id=>Sim.ateliers.state.ateliers.find(a=>a.id===id),id);
  assert.equal(a.durees,undefined);assert.equal(a.simultanes,undefined);
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.resultat.vols),[]);

  // 6. Des cases de handling d'avant, une par commande (retour d'usage : « j'avais
  //    déjà ajouté du handling sur les chemins ») : le bandeau le dit, et les
  //    convertit en une seule case par vol.
  await page.evaluate(id=>Sim.ateliers.changer(()=>{const st=Sim.ateliers.state;st.ateliers=st.ateliers.filter(a=>a.id!==id);
    for(const c of ['AF/BC','AF/YC'])st.ateliers.push({id:'vieux-'+c.replace('/',''),nom:'CF départ food '+c,service:H,type:'manuel',debut:c==='AF/BC'?'05:00':'04:30',
      jour:0,personnes:3,pauses:[],lots:[[c]],regime:{actif:true}});},''),id);
  await nav.aller(page,'v-departs');
  assert.match(await page.locator('#vols-handling').innerText(),/l’ancienne logique[\s\S]*2 équipes le préparent commande par commande/);
  await page.locator('[data-vh-action=brancher]').click();await attendre();
  const apres=await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.service===H).map(a=>({type:a.type,debut:a.debut,lots:a.lots})));
  assert.deepEqual(apres,[{type:'handling',debut:'04:30',lots:[]}]);
  assert.match(await page.locator('#vols-handling').innerText(),/Handling « .+ »/);
  assert.ok(await page.evaluate(()=>Sim.ateliers.resultat.vols.length>0),'les vols sont suivis');
  // 7. Même chose depuis l'Organisation, là où l'on travaille les chemins.
  await page.evaluate(()=>Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers.push({id:'vieux-TX',nom:'CF départ food TX',service:H,type:'manuel',
    debut:'05:00',jour:0,personnes:2,pauses:[],lots:[['TX/YC']],regime:{actif:true}});},''));
  //    (PROMPT 45c e : « Points à regarder ici » ne se déplie plus ; une ligne sur « Chemins », et le point dans « Contrôles »,
  //    avec son geste et un bouton qui ramène au chemin, sur l'étape du handling.)
  await nav.aller(page,'mu-flux');
  assert.match((await page.locator('#at-anomalies').innerText()).replace(/\s+/g,' ').trim(),/^\d+ points? à regarder sur les chemins\. Les voir dans Contrôles →$/,'une ligne, sur « Chemins »');
  assert.match(await nav.pointsAnciens(page),/Handling : 1 équipe le prépare commande par commande \(ancienne logique\)\./);
  const ancien=page.locator('#mu-pas .ct-point:has([data-ct-action=handling-convertir])');
  assert.equal(await ancien.locator('[data-ct-aller]').innerText(),'Régler dans Chemins →');
  await ancien.locator('[data-ct-aller]').click();await attendre();
  assert.deepEqual([await page.evaluate(()=>document.body.dataset.sous),await page.locator('#mu-flux .ch-etape').getAttribute('data-ch-etape')],['mu-flux',H],'il ramène au chemin, sur l’étape du handling');
  await nav.gesteAncien(page,'handling-convertir');
  assert.deepEqual(await page.evaluate(()=>Sim.ateliers.state.ateliers.filter(a=>a.service===H).map(a=>a.type)),['handling'],'l’ancienne case rejoint le handling existant');
  // Évolution 45 (d) : sa notification est la phrase de la carte du handling (`phraseDuHandling`), en moins de 12 mots
  // (avant : « 1 équipe de handling devient une seule équipe Handling, qui charge les vols ; ajoutée à … », 18 mots).
  const dite=await page.evaluate(()=>{const n=[...document.querySelectorAll('#notifs .notif')].filter(x=>!x.classList.contains('sort')).pop();
    return n?n.querySelector('.notif-texte').textContent.replace(/\s+/g,' ').trim():null;});
  assert.match(dite,/^1 ancienne équipe devient une équipe Handling(, ajoutée à \d+ chemins?| par vol)\.$/,'la phrase de la carte : '+dite);
  assert.ok(dite.split(' ').length<12,dite);
  assert.doesNotMatch(await nav.pointsAnciens(page),/ancienne logique/);
  await nav.aller(page,'mu-flux');

  // L'étape du handling s'ouvre dans le chemin, et son équipe se règle dans sa fiche, où mène son nom (évolution 22 c :
  // plus de fenêtre par-dessus le chemin). Rien ne dépasse de l'écran, même à 1280 px (retour d'usage : « la page est
  // beaucoup trop grande pour la taille de la fenêtre »).
  await page.setViewportSize({width:1280,height:720});
  const cmd=await page.evaluate(()=>Sim.ateliers.classes.find(c=>c.vols.length).id);
  await nav.cheminDe(page,cmd,H);await attendre();
  assert.equal(await page.locator('.pc-tiroir').count(),0,'plus de fenêtre dans le chemin');
  assert.equal(await page.locator('#mu-flux .ch-etape').getAttribute('data-ch-etape'),H,'l’étape du handling s’ouvre dans le chemin');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,'« Chemins » ne dépasse pas de l’écran');
  await page.locator('#mu-flux .ch-etape [data-ch-fiche]').first().click();await attendre();
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-services','le nom de l’équipe mène à sa fiche');
  {
    const debord=await page.evaluate(()=>{const t=document.querySelector('#mu-services .mu-fiche');
      return {t:t.scrollWidth-t.clientWidth,doc:document.documentElement.scrollWidth-innerWidth,cies:!!t.querySelector('.at-cies')};});
    assert.ok(debord.t<=1&&debord.doc<=1,'rien ne dépasse de la fiche du handling : '+JSON.stringify(debord));
  }
  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('handling-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
