/* Évolution 32, seconde moitié (f) — « Fichiers » et « Contrôles » mènent à la page « Calage », sur l'unité fictive de
 * l'évolution 17 et un classeur standard d'apprentissage fictif (tests/calage-17-fictif.cjs, tests/apprentissage-fictif.cjs),
 * à 1 366 × 768 :
 *   1. « Fichiers », tableau « Classeurs Excel » : la rangée « Classeur d'apprentissage » et sa phrase ; Importer : le lien
 *      « Dans Calage → », qui ouvre le panneau « Ajouter des mois » ; Exporter : « sans objet » ; Classeur vide : le modèle,
 *      celui de la page « Calage » ;
 *   2. « Contrôles », trois informations : un mois a des cases écartées (combien, pourquoi), un rôle du relevé n'est dans
 *      aucun groupe, un mois a ses heures sans ses vols ; puis, le calage utilisé et un temps par vol changé, un point à
 *      corriger : le calage est à refaire, avec ce qui a changé. Chaque point a son bouton, qui ouvre le bon panneau de la
 *      page « Calage » : le mois, les rôles, « Ajouter des mois », le calage.
 * Tout est inventé : unité, vols, secteurs, rôles, heures. Aucune capture d'écran. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js'),MA=require('../mois-appris.js');
const F=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {mesurer,BUDGET}=require('./charte-budget-browser.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const B='#rg-calage',C='#mu-pas';
const net=s=>String(s||'').replace(/\s+/g,' ').trim();

/**
 * Le classeur fictif : les vols de l'unité fictive (trois mois) et des heures qui suivent son travail simulé ; en plus, deux
 * cases incohérentes en octobre, un rôle qu'aucun groupe ne compte (« Secteur magasin / Magasinier ») et un jour de
 * décembre, des heures sans vols.
 */
function classeur(dossier){
  const pret=CO.preparerSauvegarde(F.sauvegarde(),F.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;
  const heures=AF.heuresDuBilan(bilan);
  heures.push(['2026-10-07','Secteur chaud','Cuisinier',3,0,5,0],['2026-10-08','Secteur plonge','Plongeur',-2,0,0,0],
    ['2026-10-09','Secteur magasin','Magasinier',7,0,0,0],['2026-12-03','Secteur chaud','Cuisinier',7,0,0,0]);
  const f=path.join(dossier,'classeur-fictif.xlsx');
  fs.writeFileSync(f,Buffer.from(T.ecrireClasseur([{nom:'Vols',lignes:T.lireCsv(F.volsCsv())},{nom:'Heures',lignes:heures}])));
  return f;
}

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-controles-'));
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  page.on('pageerror',e=>erreurs.push(e.message));
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  const telecharger=async fn=>{const [d]=await Promise.all([page.waitForEvent('download'),fn()]);const f=path.join(dossier,'n'+Date.now()+'-'+d.suggestedFilename());await d.saveAs(f);return {f,nom:d.suggestedFilename()};};
  const feuilles=async f=>(await T.lireClasseur(fs.readFileSync(f))).map(x=>({nom:x.nom,lignes:x.lignes}));
  const titre=()=>page.locator(B+' #ca-p-titre').innerText().then(net);
  const sous=()=>page.evaluate(()=>document.body.dataset.sous);

  // L'unité fictive (une sauvegarde restaurée), puis ses groupes de rôles.
  await page.goto(URL_V1);await nav.pret(page);
  await page.evaluate(()=>localStorage.clear());await nav.recharger(page);
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(F.sauvegarde())));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await nav.pret(page);
  await page.evaluate(c=>localStorage.setItem('ory-calage-v1',JSON.stringify({correspondance:c,decisions:{}})),AF.CORRESPONDANCE);
  await nav.recharger(page);

  /* ==== 1. « Fichiers » : la rangée du classeur d'apprentissage (vue « Classeurs Excel », PROMPT 45c g) ==== */
  await nav.classeurs(page);
  const rangee=page.locator('#fi-classeurs tr[data-classeur="apprentissage"]');
  assert.equal(net(await rangee.locator('th').innerText()),'Classeur des mois passés Les vols et les heures réelles de mois passés, pour le calage.');
  assert.equal(await page.locator('#fi-classeurs tbody tr').last().getAttribute('data-classeur'),'apprentissage','la dernière rangée');
  const lien=rangee.locator('td[data-fi-sens="importer"] button');
  assert.equal(await lien.count(),1);
  assert.equal(net(await lien.innerText()),'Dans Calage →');
  assert.equal(await lien.getAttribute('aria-label'),'Importer dans Calage : Classeur des mois passés');
  assert.equal(await lien.getAttribute('class'),'lien-discret','il garde son allure de lien');
  assert.equal(net(await rangee.locator('td[data-fi-sens="exporter"]').innerText()),'sans objet');
  const vide=rangee.locator('td[data-fi-sens="vide"] button');
  assert.equal(await vide.getAttribute('aria-label'),'Classeur vide : Classeur des mois passés');
  // Classeur vide : le modèle, le même que celui de la page « Calage ».
  const modele=await telecharger(()=>vide.click());
  // Évolution 45 (d) : « Classeur des mois passés » (avant : classeur-apprentissage.xlsx).
  assert.equal(modele.nom,'classeur-mois-passes.xlsx');
  const attendu=(await T.lireClasseur(T.ecrireClasseur(MA.modele()))).map(x=>({nom:x.nom,lignes:x.lignes}));
  assert.deepEqual(await feuilles(modele.f),attendu,'le classeur vide : le modèle');
  // « Dans Calage → » : la page « Calage », le panneau « Ajouter des mois » ouvert.
  await lien.click();
  await page.waitForSelector(B+' #ca-fichier',{state:'attached'});
  assert.equal(await sous(),'rg-calage');
  assert.equal(await titre(),'Ajouter des mois');
  const modeleCalage=await telecharger(()=>page.locator(B+' [data-ca-action="modele"]').click());
  assert.deepEqual(await feuilles(modeleCalage.f),attendu,'le classeur vide de la page « Calage »');

  /* ==== 2. « Contrôles » : trois informations, puis le calage à refaire ==== */
  await page.locator('#ca-fichier').setInputFiles(classeur(dossier));
  await page.waitForSelector(B+' [data-ca-action="ajouter-mois"]');
  await page.locator(B+' [data-ca-action="ajouter-mois"]').click();
  await page.waitForSelector(B+' tr[data-ca-mois="2026-12"]');
  // « Nouveau calage », appris jusqu'au bout et gardé : il est utilisé.
  await page.locator(B+' [data-ca-action="nouveau"]').click();
  await page.waitForSelector(B+' [data-ca-action="garder"]',{timeout:180000});
  await page.locator(B+' [data-ca-action="garder"]').click();
  const gardes=await page.evaluate(()=>JSON.parse(localStorage.getItem('ory-calages-v1')));
  const calage=gardes.calages[0];assert.equal(gardes.utilise,calage.id);

  /** « Contrôles », ses informations dépliées ; les points de la page « Calage » : niveau, constat, détail, boutons.
   *  Évolution 43 (b) : à l'écran, le constat ; le texte d'avant (titre et détail) se lit dans le panneau du point, derrière
   *  son « ? » (le « ? » n'est pas compté parmi ses boutons). */
  const controles=async()=>{
    await nav.aller(page,'mu-pas');await page.waitForTimeout(300);
    await page.evaluate(()=>{const d=document.querySelector('#mu-pas details.ct-plus');if(d)d.open=true;});
    return page.evaluate(C=>[...document.querySelectorAll(C+' .ct-point')].filter(li=>li.querySelector('[data-ct-page="rg-calage"]')).map(li=>{
      Sim.unite.ouvrirPanneau(li.dataset.ctCle);
      const detail=[...document.querySelectorAll('#ct-panneau .ct-objet-texte')].map(e=>e.textContent.trim()).join(' | ');
      Sim.unite.fermerPanneau(false);
      return {niveau:li.closest('[data-ct-niveau]')?li.closest('[data-ct-niveau]').dataset.ctNiveau:null,
        titre:li.querySelector('.ct-corps>b').textContent.trim(),detail,
        boutons:[...li.querySelectorAll('button:not([data-ct-aide])')].map(b=>b.textContent.replace(/\s+/g,' ').trim())};}),C);
  };
  const point=debut=>page.locator(C+' .ct-point').filter({has:page.locator('.ct-corps>b',{hasText:debut})}).first();
  /** Le bouton d'un point : la page « Calage », le panneau qu'il ouvre (son titre). */
  const ouvrir=async debut=>{
    await controles();
    await point(debut).locator('[data-ct-page="rg-calage"]').click();
    await page.waitForFunction(()=>document.body.dataset.sous==='rg-calage'&&document.querySelector('#rg-calage #ca-p-titre'));
    return titre();
  };

  let pts=await controles();
  const infos=[
    {titre:'Octobre 2026 : 2 cases écartées du relevé d’heures.',
      detail:'Octobre 2026 : 2 cases écartées du relevé d’heures. Heures supp titulaires plus grandes que les heures réalisées ; une heure négative (titulaires). Corrigez le classeur et réimportez-le pour les garder.'},
    {titre:'Un rôle du relevé n’est dans aucun groupe de rôles.',detail:'Un rôle du relevé n’est dans aucun groupe de rôles. Secteur magasin · Magasinier : ses heures n’entrent dans aucun calage.'},
    {titre:'Décembre 2026 a ses heures réelles, pas ses vols.',detail:'Décembre 2026 a ses heures réelles, pas ses vols. Il n’entre pas dans le calcul : ajoutez ses vols avec « Ajouter des mois ».'}];
  // Évolution 54 (b) : un point à corriger, les jours qui manquent à septembre et à novembre (l'unité fictive va du 28
  // septembre au 29 novembre) ; chacun mène au panneau de son mois.
  const manquent={niveau:'corriger',titre:'2 mois ont des jours sans vols ou sans heures.',
    detail:'Septembre 2026 : sans vols du 1er au 27, sans heures du 1er au 27. Ajoutez-les au classeur, puis réimportez-le. | Novembre 2026 : sans vols le 30, sans heures les 29 et 30. Ajoutez-les au classeur, puis réimportez-le.',
    boutons:['Régler dans Calage →']};
  assert.deepEqual(pts.filter(p=>p.niveau==='corriger'),[manquent],'à corriger : les jours qui manquent à deux mois');
  assert.deepEqual(pts.filter(p=>p.niveau!=='corriger').map(p=>({titre:p.titre,detail:p.detail})),infos,'trois informations');
  assert.ok(pts.filter(p=>p.niveau!=='corriger').every(p=>p.boutons.length===1&&p.boutons[0]==='Voir dans Calage →'),JSON.stringify(pts.map(p=>p.boutons)));
  assert.equal(await ouvrir('2 mois ont des jours'),'Septembre 2026','le point des jours qui manquent : le panneau de son premier mois');
  // Chaque bouton ouvre le bon panneau.
  assert.equal(await ouvrir('Octobre 2026'),'Octobre 2026','le mois');
  assert.equal(await page.locator(B+' .ca-panneau [data-ca-ecartees] tbody tr').count(),2,'ses cases écartées');
  assert.equal(await ouvrir('Un rôle du relevé'),'Rôles et services','les rôles');
  assert.equal(await ouvrir('Décembre 2026'),'Ajouter des mois','le mois se complète par « Ajouter des mois »');

  // Un temps par vol changé : le calage utilisé est à refaire ; le point dit ce qui a changé.
  await page.evaluate(()=>Sim.reglages.changer(()=>{const b=Sim.reglages.etat.bareme.cuisine,k=Object.keys(b)[0];b[k]=b[k]*1.1;},'Un temps par vol fictif changé.'));
  await page.waitForTimeout(300);
  const noms=await page.evaluate(id=>Sim.calagePage.refaire(Sim.calagePage.calages().entree.calages.find(c=>c.id===id)).noms,calage.id);
  assert.ok(noms.length>0,'ce qui a changé');
  pts=await controles();
  const refaire=pts.find(p=>p.titre==='Le calage utilisé, « '+calage.nom+' », est à refaire.');
  assert.ok(refaire,JSON.stringify(pts.map(p=>p.titre)));
  assert.equal(refaire.niveau,'corriger');
  assert.equal(refaire.detail,'Le calage utilisé, « '+calage.nom+' », est à refaire. '+noms.join(', ').replace(/^./,x=>x.toUpperCase())+' ont changé.');
  assert.deepEqual(refaire.boutons,['Régler dans Calage →']);
  assert.equal(pts.length,5,'les trois informations restent, et les jours qui manquent');
  // Retouche 50b.1 : le budget de « Contrôles » avec ces points (la règle 8), dans les deux thèmes, informations repliées.
  const budgets=[];
  await page.evaluate(()=>{const d=document.querySelector('#mu-pas details.ct-plus');if(d)d.open=false;});
  for(const theme of ['clair','sombre']){
    await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;},theme);
    await page.waitForTimeout(60);
    const m=await page.evaluate(mesurer,'#workspace');
    budgets.push('« Contrôles », deux points à corriger et trois informations ('+theme+') : '+Object.keys(BUDGET).map(k=>k+' '+m.mesures[k]).join(', '));
  }
  await page.evaluate(()=>{delete document.documentElement.dataset.theme;});
  assert.equal(await ouvrir('Le calage utilisé'),calage.nom,'le calage');
  await page.waitForSelector(B+' [data-ca-groupes]');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+calage.id+'"]').getAttribute('aria-current'),'true');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('calage-controles-browser : ok — « Fichiers » : la rangée du classeur d’apprentissage, son lien « Dans Calage → » vers « Ajouter des mois », son classeur vide (le modèle) ; « Contrôles » : les cases écartées d’un mois, un rôle sans groupe, un mois sans ses vols, le calage utilisé à refaire, chacun avec le bouton qui ouvre son panneau'+' ; les budgets :\n  '+budgets.join('\n  '));
 }catch(e){console.error(e);process.exitCode=1;}
 finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})();
