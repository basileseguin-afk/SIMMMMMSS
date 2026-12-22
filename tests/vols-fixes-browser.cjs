/* Évolution 27 (c) — dans la page (v1), à 1 366 × 768 : le nombre de vols affiché ne compte pas les départs des commandes
 * fixes. Sur l'unité fictive, avec une compagnie « Fixe, sans vol » (CANTINE, que le handling charge) et un programme daté
 * fictif de deux jours :
 *   1. la Synthèse : « Vols chargés à l'heure » et le nombre de départs de la courbe sont ceux des vols seuls ;
 *   2. « Programme des vols » : le compte ne les compte pas, chacun garde sa ligne, avec le mot « fixe » ;
 *   3. « Vols », l'accueil, l'étape des vols, la Période et « Comparer » comptent les vols seuls.
 * Sans commande fixe, le texte lu de ces pages est celui de d5d2883 : son empreinte, relevée par `textes` sur ce commit,
 * avec la même unité et les mêmes vols (moins le point « 1 client réglé en partie », que l'évolution 33 retire). Depuis le
 * prompt 45b (c), « Vols » ne replie plus les vols à l'heure : les compteurs choisissent ce que montre la liste, et la
 * ligne du handling dit ses chiffres sans phrase. Le texte lu des autres pages est celui de la base du prompt (80b61d5),
 * qui lisait celui de d5d2883 ; les lignes de tous les vols, lues compteur par compteur, sont celles de 80b61d5, dépliées.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),H=require('./depart-par-compagnie-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const CSV=F.volsDatesCsv(2,'2031-03-03');
/* L'empreinte de d5d2883 (b134d019…), que ce test comparait jusqu'au prompt 45b, est celle que 80b61d5 rendait. */
/** Le point de « Contrôles » que d5d2883 montrait, et que l'évolution 33 retire (le texte lu de 3841bc4, la base du 45a). */
const EN_PARTIE_D5D2883='1 client réglé en partie | Il se fournit chez un fournisseur dans une partie seulement des chemins où il passe. Choisissez « Partout » ou « Nulle part » ; d’ici là, aucun lien ne bouge.';
const empreinte=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
/** À 80b61d5 (la base du prompt 45b, qui lisait le texte de d5d2883) : le texte lu sans « Vols » (le point « en partie »
 *  remis), et les lignes de tous les vols de « Vols », dépliées, triées — sans commande fixe, puis avec CANTINE. */
const SANS_VOLS_80B61D5='e1fd71ef45468053fb83912a2fd99b3f0cd32bf514d9f0bec5aeec531c304980';
const LIGNES_80B61D5={tousPartent:'8a6d3e8aaf878103a0f0248f58db7adbee072e40255474f2ae6abcf5e588dc9d',cantine:'5c20e7ad784e64a96859d25c3b7d51c0251722e955d1f86dc423bd6750fdf785'};
/** Les lignes de tous les vols de « Vols » : compteur par compteur (prompt 45b c) ; puis la liste revient à son choix. */
async function tousLesVols(page){
  await nav.aller(page,'v-departs');await page.waitForTimeout(300);
  const lignes=[];
  for(const g of ['late','pending','ontime']){
    await page.locator('#vols-frise [data-vf-filtre="'+g+'"]').click();await page.waitForTimeout(150);
    lignes.push(...await page.evaluate(()=>[...document.querySelectorAll('#flight-rows tr')].filter(tr=>/^vol-(?!groupe)/.test(tr.className)).map(tr=>tr.innerText.replace(/\s+/g,' ').trim())));
  }
  await page.evaluate(()=>{Sim.volsGroupe=null;});
  return lignes;
}

/** Le texte lu des pages qui montrent un nombre de vols : la Synthèse (et sa courbe), « Programme des vols », « Vols »,
 *  l'accueil, les points de « Contrôles », le choix du jour de la Période. */
async function textes(page){
  const lire=sel=>page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.innerText.replace(/\s+/g,' ').trim()),sel);
  const o={};
  await nav.aller(page,'j-chiffres');await page.waitForTimeout(500);
  await nav.toutLeDetail(page);   // (évolution 29 a : les phrases, les cartes et la courbe, dans « Tout le détail » ; le même texte)
  o.synthese=await lire('#bilan-journee .sy-tete, #bilan-journee .sy-cartes');
  o.courbe=await page.evaluate(()=>{const s=document.querySelector('#bilan-journee .sy-courbe-svg');return s&&s.getAttribute('aria-label');});
  await nav.aller(page,'v-programme');await page.waitForTimeout(300);
  o.programme=[...await lire('#source-count, #vp-compte'),...await lire('#vp-tableau tbody tr')];
  await nav.aller(page,'v-departs');await page.waitForTimeout(400);
  o.vols=await lire('#vols-comptes, #vols-handling > p:first-child, #vols-frise .vf-comptes, #flight-rows tr');
  await nav.accueil(page);await page.waitForTimeout(300);
  o.accueil=await lire('#view-accueil');
  o.controles=await page.evaluate(()=>Sim.problemes.liste.map(p=>p.titre+' | '+(p.detail||'')));
  o.periode=await page.evaluate(()=>[...document.querySelectorAll('#periode-jour option')].map(x=>x.textContent));
  return o;
}

async function ouvrir(browser,url,sauvegarde){
  const page=await browser.newPage({viewport:{width:1366,height:768}}),erreurs=[];
  // L'empreinte du texte des pages date d'avant la règle d'enchaînement (évolution 31, qui joue par défaut) : la page la
  // joue coupée.
  await require('./enchainement-fictif.cjs').couperDansLaPage(page);
  page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const site=await F.charger(page,nav,url,{sauvegarde,csv:CSV,pageId:'j-chiffres'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.ateliers.resultat.ok);await page.waitForTimeout(400);
  return {page,erreurs,site};
}

async function principal(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
 try{
  /* ---- sans commande fixe : le texte lu de d5d2883 --------------------------------------------------------------- */
  {
    const {page,erreurs,site}=await ouvrir(browser,URL_V1,H.tousPartent());
    const t=await textes(page);
    assert.ok(t.synthese.join(' ').includes('Vols chargés à l’heure')&&t.programme.length>10&&t.periode.length===2,'les pages se lisent : '+JSON.stringify(t).slice(0,300));
    // Évolution 33 (PROMPT 45a d) : un client réglé « en partie » n'est plus un point de « Contrôles ». Sur cette unité, ce
    // point était le dernier de la liste ; remis à sa place, le texte lu est celui de d5d2883, mot pour mot.
    assert.ok(!t.controles.some(x=>/réglé en partie|réglés en partie/.test(x)),'plus de point « en partie » (évolution 33)');
    const {vols,...reste}=t;
    assert.equal(empreinte({...reste,controles:[...reste.controles,EN_PARTIE_D5D2883]}),SANS_VOLS_80B61D5,'le texte lu des pages, celui de 80b61d5 (et de d5d2883)');
    // « Vols » (prompt 45b c) : les mêmes comptes, les mêmes compteurs, les chiffres du handling ; les lignes de tous les vols.
    // Retouche 45b.1 (b) : « Le handling ↓ », à droite des compteurs, mène à la carte du handling, sous la liste.
    assert.ok(vols.includes('Vols chargés à l’heure 1 sur 16')&&vols.includes('1 vol chargé à l’heure 15 vols chargés en retard 0 vol jamais chargé ou sans équipe Le handling ↓'),JSON.stringify(vols.slice(0,3)));
    assert.ok(vols.includes('Handling « Quais » dès 04:00 (jour J) · 1 vol à la fois · pas avant départ − 3 h'),'les chiffres du handling : '+vols[0]);
    assert.equal(empreinte((await tousLesVols(page)).sort()),LIGNES_80B61D5.tousPartent,'les lignes de tous les vols, celles de 80b61d5');
    assert.deepEqual(erreurs,[]);site.effacer();await page.close();
  }

  /* ---- avec une commande fixe que le handling charge ------------------------------------------------------------- */
  const {page,erreurs,site}=await ouvrir(browser,URL_V1,H.cantine());
  const r=await page.evaluate(()=>({vols:Sim.ateliers.resultat.vols.map(v=>({id:v.id,aHeure:!!v.aHeure,charge:v.fin!=null})),
    departs:Sim.ateliers.args.vols.filter(v=>(v.sens||'DEP')==='DEP').map(v=>v.id)}));
  const seuls=r.vols.filter(v=>v.id!=='CANTINE-FIXE');
  assert.equal(r.vols.length,seuls.length+1,'le handling charge CANTINE-FIXE');
  assert.ok(r.departs.includes('CANTINE-FIXE'));
  const nDeparts=r.departs.length-1;
  const t=await textes(page);
  // 1. La Synthèse.
  const synthese=t.synthese.join(' ');
  assert.ok(synthese.includes('Vols chargés à l’heure '+seuls.filter(v=>v.aHeure).length+' sur '+seuls.length),'« Vols chargés à l’heure » : les vols seuls — '+synthese);
  assert.deepEqual([...synthese.matchAll(/Vols chargés à l’heure \d+ sur (\d+)/g)].map(m=>+m[1]),[seuls.length],'pas le nombre avec le départ fixe');
  assert.match(t.courbe,new RegExp(' ; '+nDeparts+' départs\\.$'),'la courbe : les départs des vols seuls');
  // 2. « Programme des vols ».
  assert.equal(t.programme[0].split(' · ').slice(0,1)[0],nDeparts+' départs','le compte de la source');
  assert.match(t.programme[0],/ · 1 départ fixe/);
  assert.match(t.programme[1],new RegExp('^'+nDeparts+' départs · 1 départ fixe'),'le compte du tableau');
  const ligne=t.programme.slice(2).filter(l=>/CANTINE-FIXE/.test(l));
  assert.equal(ligne.length,1,'le départ fixe garde sa ligne');
  assert.match(ligne[0],/CANTINE-FIXE fixe/,'avec le mot « fixe »');
  assert.equal(t.programme.length-2,nDeparts+1,'une ligne par départ');
  // 3. « Vols », l'accueil, l'étape des vols, la Période, « Comparer ».
  const deVols=debut=>t.vols.find(l=>l.startsWith(debut))||'';
  // Une commande fixe n'a pas d'avion : elle compte parmi les « Commandes sans avion », comme dans la Synthèse.
  assert.equal(deVols('Vols chargés à l’heure'),'Vols chargés à l’heure '+seuls.filter(v=>v.aHeure).length+' sur '+seuls.length+' Commandes sans avion 1','« Vols » : les mêmes comptes que la Synthèse');
  assert.match(synthese,/Commandes sans avion 1/);
  // (Prompt 45b c : la ligne du handling dit ses chiffres ; chargés à l'heure, les vols seuls, dans les comptes, dessus.)
  assert.match(deVols('Handling'),/^Handling « .+ » dès \d\d:\d\d/,'le handling : '+deVols('Handling'));
  const n=t.vols.find(l=>/ à l’heure .* en retard .* sans équipe( Le handling ↓)?$/.test(l)).match(/\d+/g).map(Number);
  assert.equal(n.reduce((a,b)=>a+b,0),seuls.length,'les compteurs de la frise : les vols seuls');
  const lignesVols=await tousLesVols(page);
  assert.equal(lignesVols.filter(l=>/^11:30 CANTINE-FIXE CANTINE · \d+ classes? · fixe /.test(l)).length,1,'« Vols » : sa ligne, avec le mot « fixe »');
  assert.equal(empreinte([...lignesVols].sort()),LIGNES_80B61D5.cantine,'les lignes de tous les vols, celles de 80b61d5');
  assert.match(t.accueil.join(' '),new RegExp('\\b'+nDeparts+' départs · les vôtres'),'l’accueil');
  assert.match(await page.evaluate(()=>Sim.unite.etapes().find(e=>e.id==='vols').texte),new RegExp('^'+nDeparts+' départs · '),'l’étape des vols (« Contrôles »)');
  const p=await page.evaluate(()=>Sim.periode.description()&&Sim.periode.description().parJour.map(j=>j.departs));
  assert.deepEqual(t.periode.map(x=>+x.match(/— (\d+) départ/)[1]),p.map(n=>n-1),'la Période : chaque jour, sans son départ fixe');
  await nav.aller(page,'j-comparer');await page.locator('#snap-a').click();await page.waitForTimeout(400);
  const comparer=await page.evaluate(()=>[...document.querySelectorAll('#compare tr')].map(tr=>tr.innerText.replace(/\s+/g,' ').trim()).find(l=>/^Vols chargés à l’heure/.test(l)));
  assert.match(comparer,new RegExp(' '+seuls.filter(v=>v.aHeure).length+' / '+seuls.length+' · '),'« Comparer » : les vols seuls — '+comparer);
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  site.effacer();
  console.log('vols-fixes-browser : ok — la Synthèse, « Programme des vols », « Vols », l’accueil et la Période comptent les vols seuls ; un départ fixe garde sa ligne, avec le mot « fixe » ; sans commande fixe, le texte lu des pages est celui de d5d2883');
 }finally{await browser.close();}
}

module.exports={textes,ouvrir,CSV};
if(require.main===module)principal().catch(e=>{console.error(e);process.exit(1);});
