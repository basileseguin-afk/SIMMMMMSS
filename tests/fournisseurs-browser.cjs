/* Évolution 24 (a), puis évolution 33 — les fournisseurs se règlent commande par commande (version 1), sur l'unité
 * fictive (tests/plan-rejoue-fictif.cjs). Le tableau « Qui se fournit où » de l'évolution 24 (a) n'existe plus.
 *   1. Une sauvegarde d'avant, avec un client « en partie » (la préparation se fournit à la réception dans « Sans
 *      cuisine », pas dans « Complet ») : restaurée, rien n'y bouge ; « Chemins » n'a ni entrée « Fournisseurs » ni
 *      tableau ; ce que la sauvegarde exporte est celui de la page d'avant (la même page, sans fournisseurs.js), le
 *      résultat aussi, champ par champ.
 *   2. Réexportée, puis restaurée dans une page neuve et réexportée de nouveau : le même contenu, au caractère près.
 *   3. « En partie » n'est plus un point de « Contrôles » : deux commandes, deux chemins, se fournissent différemment.
 *      La fiche de chacune le dit, sans « pas comme son chemin » : une commande de « Sans cuisine » se fournit à la
 *      réception pour sa préparation, une commande de « Complet » non.
 *   4. La fiche d'un fournisseur, dans « Services et équipes » : ses clients se lisent (sans « en partie ») ; « Régler
 *      dans la fiche d’une commande » ouvre la fiche d'une commande qui passe par lui, le clavier sur sa case.
 *   5. Le point de « Contrôles » d'un fournisseur sans équipe : la fiche de la première commande qu'il nomme, le
 *      clavier sur la case de ce fournisseur.
 *   6. La version 2 (gelée) lit la même sauvegarde d'avant ; la page d'avant n'a pas l'entrée non plus.
 * Les liens de « Chemins » vers la fiche : tests/chemins-fournisseurs-browser.cjs ; la fiche elle-même :
 * tests/fiche-fournisseurs-browser.cjs. Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href,URL_V2=pathToFileURL(path.resolve(__dirname,'../v2/index.html')).href;
const M='#mu-flux',CLE='ory-ateliers-v1';
/** La page d'avant : la même page, sans le module des fournisseurs. */
const MODULE=/\/fournisseurs\.js(\?|$)/;

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 const ouvrir=async(url,o={})=>{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  if(o.avant)await page.route(MODULE,r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
  const site=await F.charger(page,nav,url,{...(o.sauvegarde?{sauvegarde:o.sauvegarde}:{}),pageId:o.pageId||'mu-flux'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.unite);
  return {page,ctx,site,fermer:async()=>{site.effacer();await ctx.close();}};
 };
 const attendre=(page,ms=300)=>page.waitForTimeout(ms);
 /** L'unité telle que le navigateur la garde. */
 const garde=page=>page.evaluate(c=>localStorage.getItem(c),CLE);
 const resultat=page=>page.evaluate(()=>JSON.stringify(Sim.ateliers.resultat));
 /** « Exporter sans les vols », dans « Fichiers » : le fichier téléchargé, lu. */
 const exporter=async page=>{
  await nav.aller(page,'u-sauvegarde');await attendre(page,200);
  const d=page.waitForEvent('download');await page.locator('#sauvegarde-export-site').click();
  return JSON.parse(fs.readFileSync(await (await d).path(),'utf8'));
 };
 /** Les avis de « Contrôles » qui parlent d'un client « en partie ». */
 const enPartie=page=>page.evaluate(()=>Sim.problemes.liste.filter(p=>/en partie/.test(p.titre)).map(p=>p.titre));
 /** La fiche d'une commande : ses cases « Se fournit chez » de ce fournisseur, étape par étape, et le mot d'écart. */
 const cases=(page,cmd,f)=>page.evaluate(([cmd,f])=>{Sim.onglets.choisir('mu-commandes');Sim.commandes.ouvrirFiche(cmd);
   const fi=document.querySelector('#mu-commandes .co-fiche');
   return {cases:Object.fromEntries([...fi.querySelectorAll(`[data-cf-fournisseur="${f}"]`)].map(i=>[i.dataset.service,i.checked])),ecarts:fi.querySelectorAll('.cf-ecart').length};},[cmd,f]);
 /** Où l'on est : la page, la fiche ouverte, la case qui a le clavier. */
 const ici=page=>page.evaluate(()=>{const a=document.activeElement;return [document.body.dataset.sous,(Sim.commandes.fiche||{}).id||null,a.dataset.cfFournisseur||null];});

 try{
  /* ---- 1 : une sauvegarde d'avant, avec un client « en partie » ------------------------------------------------- */
  const A=await ouvrir(URL_V1),page=A.page;
  const B=await ouvrir(URL_V1,{avant:true});
  assert.equal(await B.page.evaluate(()=>typeof window.OrlyFournisseurs),'undefined','la page d’avant : sans le module');
  const ancienne=await garde(page),lue=JSON.parse(ancienne);
  assert.deepEqual([lue.fournisseurs,lue.fournisseursCommandes],[undefined,undefined],'une sauvegarde d’avant n’a ni liste ni fournisseurs par commande');
  assert.equal(await page.evaluate(()=>OrlyFournisseurs.etatClient(Sim.ateliers.state,'appros','preparation').etat),'partie','la préparation se fournit à la réception dans un chemin sur deux');
  // « Chemins » : ni entrée « Fournisseurs », ni tableau, dans la page comme dans la page d'avant.
  const sansTableau=p=>p.evaluate(()=>{const m=document.querySelector('#mu-flux');
    return [m.querySelectorAll('[data-ch-panneau="fournisseurs"], .fo-table, .fo-cadre, [data-ch-vue="fournisseurs"]').length,/Qui se fournit où/.test(m.textContent)];});
  assert.deepEqual(await sansTableau(page),[0,false],'« Chemins » n’a plus d’entrée « Fournisseurs » ni de tableau');
  assert.deepEqual(await sansTableau(B.page),[0,false]);
  // Rien n'a bougé à l'ouverture ; le résultat est celui de la page d'avant, champ par champ.
  assert.equal(await garde(page),ancienne,'ouvrir la page ne change pas l’unité');
  const resultatAvant=await resultat(B.page);
  assert.equal(await resultat(page),resultatAvant,'le résultat est identique, champ par champ');
  assert.ok(JSON.parse(resultatAvant).lots.length>10,'une vraie journée');

  /* ---- 2 : réexportée, puis restaurée et réexportée ---------------------------------------------------------------- */
  const export1=await exporter(page),exportAvant=await exporter(B.page);
  assert.deepEqual(export1.contenu,exportAvant.contenu,'ce que la sauvegarde exporte est identique à la page d’avant');
  assert.equal(JSON.stringify(export1.contenu[CLE]),ancienne,'l’unité exportée est celle qui a été restaurée, au caractère près');
  assert.equal(await garde(page),ancienne,'exporter ne change rien');
  await B.fermer();
  const C=await ouvrir(URL_V1,{sauvegarde:export1});
  assert.equal(await garde(C.page),ancienne,'restaurée dans une page neuve : la même unité');
  assert.equal(await resultat(C.page),resultatAvant,'le même résultat');
  const export2=await exporter(C.page);
  assert.equal(JSON.stringify(export2.contenu),JSON.stringify(export1.contenu),'réexportée : le même contenu, au caractère près');
  await C.fermer();

  /* ---- 3 : « en partie » n'est plus un point ; chaque commande le lit dans sa fiche ------------------------------- */
  assert.deepEqual(await enPartie(page),[],'« Contrôles » n’a plus de point « client réglé en partie »');
  const parChemin=await page.evaluate(()=>{const st=Sim.ateliers.state,de=id=>(Sim.ateliers.classes||[]).map(c=>c.id).filter(c=>(OrlyParcours.fluxDe(st,c)||{}).id===id);return {sans:de('sans-cuisine'),complet:de('complet')};});
  assert.ok(parChemin.sans.length&&parChemin.complet.length,'des commandes suivent chacun des deux chemins : '+JSON.stringify(parChemin));
  const yc=await cases(page,parChemin.sans[0],'appros'),bc=await cases(page,parChemin.complet.find(c=>/\/BC$/.test(c))||parChemin.complet[0],'appros');
  assert.equal(yc.cases.preparation,true,'une commande de « Sans cuisine » se fournit à la réception pour sa préparation');
  assert.equal(bc.cases.preparation,false,'une commande de « Complet » non : chacune comme son chemin');
  assert.equal(bc.cases.decontam,true,'elle s’y fournit pour la légumerie');
  assert.deepEqual([yc.ecarts,bc.ecarts],[0,0],'aucune ne dit « pas comme son chemin » : rien n’est réglé à part');
  assert.equal(await garde(page),ancienne,'lire les fiches ne change rien');

  /* ---- 4 : la fiche d'un fournisseur, dans « Services et équipes » ------------------------------------------------- */
  await nav.aller(page,'mu-services');await attendre(page);
  await page.locator('#mu-services .se-liste [data-mu-choisir="appros"]').click();await attendre(page);
  const fiche=await page.evaluate(()=>{const f=document.querySelector('#mu-services .se-fiche'),c=f.querySelector('.fo-clients');
    return {besoins:f.querySelectorAll('[data-mu-besoin]').length,titre:c.querySelector('h4').textContent,clients:c.querySelector('.fo-clients-liste').textContent.replace(/\s+/g,' ').trim(),
      champs:c.querySelectorAll('input,select').length,lien:c.querySelector('[data-fo-ouvrir]').textContent.trim()};});
  assert.deepEqual(fiche,{besoins:0,titre:'Ses clients',clients:'Légumerie, Prépa',champs:0,lien:'Régler dans la fiche d’une commande →'},'ses clients se lisent, sans « en partie » : '+JSON.stringify(fiche));
  await page.locator('#mu-services .fo-clients [data-fo-ouvrir]').click();await attendre(page,400);
  const [sous,cmd,f]=await ici(page);
  assert.deepEqual([sous,f],['mu-commandes','appros'],'le lien ouvre la fiche d’une commande, le clavier sur la case de la réception');
  assert.ok(await page.evaluate(([c,s])=>OrlyParcours.fluxDe(Sim.ateliers.state,c).noeuds.includes(s),[cmd,'appros']),cmd+' passe par la réception');

  /* ---- 5 : le point de « Contrôles » d'un fournisseur sans équipe ------------------------------------------------- */
  const point=await page.evaluate(()=>{const p=Sim.problemes.liste.find(x=>x.fournisseur&&x.code==='parcours-trou');return p?{titre:p.titre,service:p.service,classes:p.classes}:null;});
  assert.ok(point&&point.service==='appros','la réception, fournisseur sans équipe, a son point : '+JSON.stringify(point));
  await nav.aller(page,'mu-pas');await attendre(page);
  // Évolution 43 (b) : le point se lit par son constat (« Le fournisseur « … » n’a aucune équipe pour certaines commandes. ») ;
  // le texte d'avant, dans son panneau.
  const pf=page.locator('#mu-pas .ct-point[data-ct-cle="corriger|parcours-fournisseur"]');
  assert.match(await pf.locator('.ct-corps>b').innerText(),/^Le fournisseur « .+ » n’a aucune équipe pour certaines commandes\.$/);
  assert.ok((await nav.panneauControle(page,pf)).objets.some(t=>t.startsWith(point.titre.slice(0,40))),'le texte d’avant, dans son panneau');
  const b=pf.locator('[data-ct-aller]');
  assert.equal(await b.innerText(),'Régler dans Commandes →');
  await b.click();await attendre(page,400);
  assert.deepEqual(await ici(page),['mu-commandes',point.classes[0],'appros'],'la fiche de la première commande qu’il nomme, le clavier sur sa case');
  assert.equal(await garde(page),ancienne,'suivre un lien ne change rien');
  await A.fermer();

  /* ---- 6 : la version 2 lit la même sauvegarde d'avant ------------------------------------------------------------ */
  const V2=await ouvrir(URL_V2,{sauvegarde:export1});
  const v2=JSON.parse(await garde(V2.page));
  assert.deepEqual(v2.parcours.map(p=>[p.nom,p.noeuds,p.liens]),lue.parcours.map(p=>[p.nom,p.noeuds,p.liens]),'elle lit les mêmes chemins, les mêmes liens');
  assert.ok(JSON.parse(await resultat(V2.page)).lots.length>10);
  await V2.fermer();

  assert.deepEqual(erreurs,[],'aucune erreur dans les pages : '+erreurs.join(' | '));
  console.log('OK fournisseurs : une sauvegarde d’avant « en partie » ne bouge pas, restaurée puis réexportée au caractère près ; ni entrée ni tableau dans « Chemins » ; plus de point « en partie » ; chaque fiche dit ses fournisseurs ; la fiche d’un fournisseur et le point de « Contrôles » mènent à la fiche d’une commande, sur la case ; la version 2 lit la même sauvegarde');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
