/* Retouche 40.1 (d) — défaire défait tout (version 1), à 1 366 × 768. Chaque geste sur les compagnies est un seul pas de
 * l'historique : ↶ (Ctrl Z) le défait en entier, ↷ le refait en entier, quels que soient les historiques qu'il touche (les
 * équipes, les temps par vol, les couleurs, les règles d'import). Pour chaque geste, sur l'unité fictive : le geste puis ↶
 * donne la sauvegarde d'avant (sans sa date) ; puis ↷, celle d'après le geste. Le « Annuler » de sa notification défait
 * aussi le geste entier, et ↷ le refait — même quand le calcul reporte ensuite un effectif calculé dans les équipes
 * (évolution 27 d).
 * Unité, vols et compagnies fictifs ; NEUVE, une compagnie fictive des vols importés, n'est pas dans la liste. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
/** L'unité fictive ; SUD a un temps par vol à elle, en Montage : « comme SUD » et un nouveau nom le reprennent. */
const UNITE=(()=>{const s=F.sauvegardeFictive();s.contenu['ory-modele-v1'].bareme.prepa['SUD/YC']=74;return s;})();
const CSV=F.volsCsv()+F.volsCsv().split('\n').filter(l=>/^SU\d+,SUD,/.test(l)).map(l=>l.replace(/^SU(\d+),SUD,/,'NE$1,NEUVE,')).join('\n')+'\n';

/** Les parties d'une sauvegarde, telles que sim.js les exporte (`PARTIES`), lues dans sim.js : la page ne les publie pas. */
const CLES=[...require('node:fs').readFileSync(path.resolve(__dirname,'../sim.js'),'utf8').match(/const PARTIES = \[([\s\S]*?)\n\];/)[1].matchAll(/cle:\s*'([^']+)'/g)].map(m=>m[1]);
/** Dans la page : la sauvegarde telle que « Fichiers » l'exporte (`sauvegardeComplete`), sans sa date ; partie par partie. */
const SAUVEGARDE=cles=>{
  const c={};
  for(const cle of cles){
    let brut=null;try{brut=localStorage.getItem(cle);}catch(e){/* stockage indisponible */}
    if(!brut)continue;
    c[cle]=JSON.parse(brut);
    if(cle==='orly-plan-v3'&&window.OrlyPlanMenage)c[cle]=OrlyPlanMenage.sansStockagesVides(c[cle]).plan;
  }
  return c;
};
/** Les parties qu'un geste change : les équipes, les temps par vol, les couleurs, les règles d'import… */
const NOMS={'ory-ateliers-v1':'équipes','ory-modele-v1':'temps par vol','ory-couleurs-compagnies-v1':'couleurs','ory-import-winrest-v1':'règles d’import'};
const changees=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).map(k=>NOMS[k]||k).sort();

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],touches={};
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=ms=>page.waitForTimeout(ms);
  const sauvegarde=()=>page.evaluate(SAUVEGARDE,CLES);
  const panneauCie=page.locator('#mu-commandes .co-panneau[data-co-panneau="compagnie"]');
  /** Le panneau d'une compagnie, dans « Commandes » (un clic sur une compagnie dont le panneau est ouvert le fermerait). */
  const ouvrir=async nom=>{
    await nav.aller(page,'mu-commandes');await attendre(250);
    if(await panneauCie.count()&&await panneauCie.getAttribute('data-co-nom')===nom)return;
    await page.locator(`#mu-commandes [data-co-ouvrir="${nom}"]`).click();await attendre(250);
  };
  const ajout=page.locator('#mu-commandes .co-panneau[data-co-panneau="ajout"]');
  const pointImport=()=>page.locator('#mu-pas .ct-point',{hasText:'La compagnie NEUVE de l’import'});   // évolution 43 (b) : son constat
  /** Un geste, puis ↶, ↷, et Ctrl Z pour revenir avant le geste suivant. */
  const pas=async(nom,ici,geste,o={})=>{
    await nav.aller(page,ici);await attendre(300);
    const avant=await sauvegarde();
    await geste();await attendre(700);
    const apres=await sauvegarde();
    touches[nom]=changees(avant,apres);
    assert.ok(touches[nom].length,nom+' : le geste change la sauvegarde');
    if(o.notification){
      await page.locator('.notifs .notif').filter({hasText:o.notification}).last().getByRole('button',{name:'Annuler'}).click();await attendre(700);
      assert.deepEqual(await sauvegarde(),avant,nom+' puis le « Annuler » de sa notification : la sauvegarde d’avant');
    }else{
      assert.equal(await page.locator('#btn-annuler').isDisabled(),false,nom+' : ↶ se propose');
      await page.locator('#btn-annuler').click();await attendre(700);
      assert.deepEqual(await sauvegarde(),avant,nom+' puis ↶ : la sauvegarde d’avant');
    }
    assert.equal(await page.locator('#btn-retablir').isDisabled(),false,nom+' : ↷ se propose');
    await page.locator('#btn-retablir').click();await attendre(700);
    assert.deepEqual(await sauvegarde(),apres,nom+' puis ↷ : la sauvegarde d’après le geste');
    await page.evaluate(()=>{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();});
    await page.keyboard.press('Control+z');await attendre(700);
    assert.deepEqual(await sauvegarde(),avant,nom+' : Ctrl Z, de nouveau la sauvegarde d’avant');
  };

  const site=await F.charger(page,nav,URL_V1,{sauvegarde:UNITE,csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.reglages&&Sim.problemes);await attendre(300);
  // La sauvegarde lue ici est celle que « Fichiers » exporte : le site seul, sans les vols importés (évolution 30 c).
  await nav.aller(page,'u-sauvegarde');
  const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#sauvegarde-export-site').click()]);
  const exportee=JSON.parse(require('node:fs').readFileSync(await dl.path(),'utf8'));
  assert.deepEqual(await sauvegarde(),exportee.contenu,'la sauvegarde lue est celle qu’exporte « Fichiers »');

  await pas('ajouter une compagnie, comme SUD','mu-commandes',async()=>{
    await page.locator('#mu-commandes [data-co-action="ouvrir-ajout"]').click();await attendre(200);
    await ajout.locator('[data-co-champ="nom"]').fill('LIBRE');await ajout.locator('[data-co-champ="cabine"][value="BC"]').check();
    await ajout.locator('[data-co-champ="mode"][value="modele"]').check();await ajout.locator('[data-co-champ="modele"]').selectOption('SUD');await attendre(200);
    await ajout.locator('[data-co-action="valider"]').click();
  });
  await pas('renommer une compagnie','mu-commandes',async()=>{
    await ouvrir('SUD');await panneauCie.locator('[data-co-champ="renommer"]').fill('sudiste');await panneauCie.locator('[data-co-champ="renommer"]').press('Enter');
  });
  await pas('renommer une compagnie, « Annuler » de la notification','mu-commandes',async()=>{
    await ouvrir('SUD');await panneauCie.locator('[data-co-champ="renommer"]').fill('sudiste');await panneauCie.locator('[data-co-champ="renommer"]').press('Enter');
  },{notification:'s’appelle maintenant SUDISTE'});
  await pas('retirer une compagnie','mu-commandes',async()=>{await ouvrir('SUD');await panneauCie.locator('[data-co-action="retirer"]').click();});
  await pas('lui ajouter une classe','mu-commandes',async()=>{await ouvrir('SUD');await panneauCie.locator('[data-co-classe="PC"]').check();});
  await pas('lui retirer une classe','mu-commandes',async()=>{await ouvrir('SUD');await panneauCie.locator('[data-co-classe="YC"]').uncheck();});
  await pas('sa couleur','mu-commandes',async()=>{
    await ouvrir('SUD');const rang=await panneauCie.locator('[data-pa-teinte][aria-checked="true"]').getAttribute('data-pa-teinte');
    await panneauCie.locator(`[data-pa-teinte="${rang==='7'?'8':'7'}"]`).click();
  });
  // Une compagnie aux commandes fixes, pour en régler une (ce geste-là reste fait).
  await nav.aller(page,'mu-commandes');await attendre(250);
  await page.locator('#mu-commandes [data-co-action="ouvrir-ajout"]').click();await attendre(200);
  await ajout.locator('[data-co-champ="nom"]').fill('CANTINE');await ajout.locator('[data-co-champ="type"][value="fixe"]').check();
  await ajout.locator('[data-co-action="valider"]').click();await attendre(700);
  await pas('régler une commande fixe','mu-commandes',async()=>{
    await ouvrir('CANTINE');const q=panneauCie.locator('[data-co-fixe="YC"][data-co-fixe-champ="quantite"]');await q.fill('80');await q.press('Tab');
  });
  await pas('« L’ajouter », depuis « Contrôles »','mu-pas',async()=>{
    await pointImport().locator('[data-ct-action="ajouter-cie"]').click();await attendre(400);
    await ajout.locator('[data-co-action="valider"]').click();
  });
  // Évolution 27 (d) : le modèle proposé (la compagnie qui a le plus de commandes, NORD) a des équipes à effectif calculé,
  // que la page reporte après le calcul sans entrée d'historique ; défait par sa notification, ↷ refait le geste en entier.
  await pas('« L’ajouter », « Annuler » de la notification','mu-pas',async()=>{
    await pointImport().locator('[data-ct-action="ajouter-cie"]').click();await attendre(400);
    await ajout.locator('[data-co-action="valider"]').click();
  },{notification:'NEUVE ajoutée'});
  await pas('« La rattacher à… »','mu-pas',async()=>{await pointImport().locator('select[data-ct-action="rattacher"]').selectOption('SUD');});
  await pas('« L’ignorer »','mu-pas',async()=>{await pointImport().locator('[data-ct-action="ignorer"]').click();});
  await site.effacer();

  // « En faire ma liste » : sur l'unité privée de sa liste, son programme importé.
  const site2=await F.charger(page,nav,URL_V1,{sauvegarde:F.sauvegardeFictive({liste:false}),pageId:'mu-pas'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.problemes);await attendre(300);
  await pas('« En faire ma liste »','mu-pas',async()=>{await page.locator('#mu-pas [data-ct-action="faire-liste"]').click();});
  await site2.effacer();

  // Les gestes à plusieurs historiques, que ↶ défaisait en partie : ils sont bien là.
  assert.deepEqual(touches['ajouter une compagnie, comme SUD'],['couleurs','temps par vol','équipes'],JSON.stringify(touches));
  assert.deepEqual(touches['renommer une compagnie'],['couleurs','règles d’import','temps par vol','équipes'],JSON.stringify(touches));
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('compagnies-defaire-browser : ok — '+Object.keys(touches).length+' gestes : chacun, puis ↶, rend la sauvegarde d’avant ; ↷, celle d’après ; « Annuler » de sa notification aussi ; '
    +'ajouter touche '+touches['ajouter une compagnie, comme SUD'].length+' historiques, renommer '+touches['renommer une compagnie'].length);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
