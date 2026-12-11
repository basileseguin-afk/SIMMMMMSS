/* Retouche 42.1 (g) — la liste des compagnies se fait sur les réglages, sans aucun vol (version 1), à 1 366 × 768.
 *   1. Une sauvegarde d'avant, sans liste, restaurée : le programme d'exemple est chargé. « Contrôles » dit « Votre liste
 *      des compagnies n’est pas encore faite : 8 compagnies trouvées dans vos réglages. », avec « En faire ma liste », sans
 *      bouton vers « Programme des vols » ; aucune page ne dit plus « Importez d’abord votre programme ». « Commandes » a
 *      « + Ajouter une compagnie », ne montre que les commandes de la liste que fera le geste (aucune compagnie du seul
 *      programme d'exemple), et le panneau d'une compagnie a ses gestes.
 *   2. « En faire ma liste » : la liste faite est celle des réglages (calculée ici, hors de la page). Une compagnie que seuls
 *      les réglages nomment (SOLO : une équipe la prépare, aucun vol) y est ; aucune compagnie que seul le programme
 *      d'exemple porte ; une classe retirée n'y est pas. ↶ défait le geste en un pas : la sauvegarde d'avant.
 *   3. Un programme daté fictif importé : la liste faite avant l'import (2) et celle faite après ne diffèrent que par ce
 *      que seul le programme porte ; la période rejouée par outils/simuler-periode.cjs est la même avant et après le geste,
 *      octet pour octet (les deux sauvegardes exportées par « Fichiers »).
 *   4. Une unité à liste dont les réglages nomment une compagnie que la liste n'a pas (SOLO) : restaurée puis exportée sans
 *      geste, elle rend la même liste, octet pour octet ; après l'import d'un programme aussi. Rien ne la complète.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),H=require('./depart-par-compagnie-fictif.cjs');
const C=require('../compagnies.js'),A=require('../ateliers.js'),UI=require('../ui-model.js'),D=require('../vols-demo.js');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const JOURS=3,DEBUT='2031-03-03';
const dates=()=>Array.from({length:JOURS},(_,i)=>new Date(Date.UTC(2031,2,3+i)).toISOString().slice(0,10));
/** Le programme daté fictif, plus LOIN (des retours seulement) et AUTRE (un départ chaque jour), que les réglages ne nomment pas. */
const CSV=F.volsDatesCsv(JOURS,DEBUT)+dates().map(d=>d+',LO900,LOIN,PETIT,RET,,09:30,0,0,100,0,0\n'+d+',AU100,AUTRE,PETIT,DEP,10:40,,0,0,90,2,0').join('\n')+'\n';
/** Réglages de plus : SOLO, qu'une équipe prépare ; CHEMIN, un chemin à elle ; TEMPS, un temps par vol à elle — aucune n'a de
 *  vol ; EST/SPML, une classe retirée, a un chemin à elle. */
function avecReglages(s){
  const st=s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a=>a.id==='mo').lots.push(['SOLO/BC']);
  st.parcoursClasse={'CHEMIN/PC':st.parcours[0].id,'EST/SPML':st.parcours[0].id};
  s.contenu['ory-modele-v1'].bareme.prepa['TEMPS/SPML']=10;
  return s;
}
const UNITE=avecReglages(F.sauvegardeFictive({liste:false}));
const REGLAGES=C.listeDesReglages(A.valider(JSON.parse(JSON.stringify(UNITE.contenu['ory-ateliers-v1']))),UNITE.contenu['ory-modele-v1'].bareme,null);
/** Les compagnies que seul le programme d'exemple porte : aucune ne doit entrer dans la liste. */
const EXEMPLE=[...new Set(D.VOLS.map(v=>v.cie))];
const POINT='#mu-pas [data-ct-niveau=information] .ct-point';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-liste-reglages-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});await VolsExemple.charger(ctx);
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const exporter=async nom=>{
    await nav.aller(page,'u-sauvegarde');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#sauvegarde-export').click()]);
    const f=path.join(dossier,nom);await d.saveAs(f);return JSON.parse(fs.readFileSync(f,'utf8'));
  };
  const liste=()=>page.evaluate(()=>Sim.ateliers.compagnies);
  const lePoint=async()=>{
    await nav.aller(page,'mu-pas');await attendre(250);
    const p=page.locator(POINT,{hasText:'Votre liste des compagnies'});
    // Évolution 43 (b) : à l'écran, le constat ; le texte d'avant (le nombre de compagnies trouvées), dans son panneau.
    const n=await p.count(),pan=n?await nav.panneauControle(page,p.first()):null;
    return {n,constat:n?(await p.locator('b').first().textContent()).trim():'',titre:pan?pan.objets.join(' | '):'',
      aller:await p.locator('[data-ct-aller]').evaluateAll(bs=>bs.map(b=>b.textContent.trim())),
      gestes:await p.locator('[data-ct-action]').evaluateAll(bs=>bs.map(b=>[b.dataset.ctAction,b.textContent.trim()])),locator:p};
  };
  const nulPart=async(ou,texte)=>{await nav.aller(page,ou);await attendre(250);
    assert.equal((await page.locator('#'+ou).innerText()).includes(texte),false,ou+' : plus de « '+texte+' »');};

  /* ---- 1. une unité sans liste, sur le programme d'exemple ---------------------------------------------------------- */
  await F.restaurer(page,nav,URL_V1,UNITE,'mu-pas');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.problemes);await attendre();
  assert.match(await page.locator('#source-label').textContent(),/^Vols d’exemple/,'le programme d’exemple');
  assert.equal(await liste(),null,'une unité d’avant n’a pas de liste');
  assert.equal(REGLAGES.length,8);
  const point=await lePoint();
  assert.equal(point.n,1,'un point, en information');
  assert.equal(point.constat,'Votre liste des compagnies n’est pas encore faite.');
  assert.equal(point.titre,'Votre liste des compagnies n’est pas encore faite : 8 compagnies trouvées dans vos réglages.');
  assert.deepEqual(point.gestes,[['faire-liste','En faire ma liste']],'le geste est là');
  assert.deepEqual(point.aller,[],'plus de bouton vers « Programme des vols »');
  for(const ou of ['mu-pas','mu-commandes'])for(const t of ['Importez d’abord','viennent encore des vols'])await nulPart(ou,t);
  assert.equal(await page.locator('#mu-commandes .co-attente').count(),0);
  assert.equal(await page.locator('#mu-commandes [data-co-action="ouvrir-ajout"]').count(),1,'« + Ajouter une compagnie »');
  // « Commandes » ne montre que les commandes de la liste que fera le geste : aucune du seul programme d'exemple.
  const aura=new Set(REGLAGES.flatMap(c=>c.classes.map(cab=>c.nom+'/'+cab)));
  const montrees=await page.locator('#mu-commandes tr[data-co-commande]').evaluateAll(rs=>rs.map(r=>r.dataset.coCommande));
  assert.ok(montrees.length>0&&montrees.every(id=>aura.has(id)),'« Commandes » : les commandes de la liste à venir, '+montrees.join(' '));
  for(const nom of EXEMPLE)assert.equal(await page.locator('#mu-commandes [data-co-ouvrir="'+nom+'"]').count(),0,nom+' : pas dans « Commandes »');
  await page.locator('#mu-commandes [data-co-ouvrir="NORD"]').click();await attendre(300);
  const pan=page.locator('#mu-commandes [data-co-panneau="compagnie"]');
  for(const geste of ['[data-co-champ="renommer"]','[data-co-classe="BC"]','[data-co-action="retirer"]'])
    assert.equal(await pan.locator(geste).count(),1,'le panneau : '+geste);
  await pan.locator('[data-co-action="fermer"]').click();await attendre(200);
  assert.equal(await liste(),null,'ouvrir un panneau ne fait pas la liste');

  /* ---- 2. « En faire ma liste », puis ↶ ------------------------------------------------------------------------------ */
  const avant=await exporter('avant-exemple.json');
  await (await lePoint()).locator.locator('[data-ct-action=faire-liste]').click();await attendre(700);
  const faite=await liste();
  assert.equal(JSON.stringify(faite),JSON.stringify(REGLAGES),'la liste des réglages');
  assert.deepEqual(faite.find(c=>c.nom==='SOLO'),{nom:'SOLO',classes:['BC']},'une compagnie que seuls les réglages nomment');
  for(const nom of EXEMPLE)assert.equal(faite.some(c=>c.nom===nom),false,nom+' : seul le programme d’exemple la porte');
  assert.deepEqual(faite.find(c=>c.nom==='EST').classes,['YC','CREW'],'la classe retirée n’y est pas');
  assert.match(await page.locator('.notifs .notif').filter({hasText:'Votre liste des compagnies est faite'}).last().textContent(),
    /8 compagnies, 20 commandes\. Dans les vols d’exemple, seules ses commandes comptent\./);
  assert.equal((await lePoint()).n,0,'le point s’en va');
  assert.equal(await page.locator('#btn-annuler').isDisabled(),false);
  await page.locator('#btn-annuler').click();await attendre(700);
  assert.equal(await liste(),null,'↶ : plus de liste');
  assert.deepEqual((await exporter('defait.json')).contenu,avant.contenu,'↶ défait le geste en un pas : la sauvegarde d’avant');
  assert.equal((await lePoint()).n,1,'le point revient');

  /* ---- 3. un programme daté importé : le même résultat, octet pour octet ---------------------------------------------- */
  await F.importerVols(page,nav,fichier,'vols-dates.csv',CSV);await attendre();
  const sansListe=await exporter('avant.json');
  assert.equal((await lePoint()).titre,'Votre liste des compagnies n’est pas encore faite : 10 compagnies trouvées dans vos réglages.');
  await (await lePoint()).locator.locator('[data-ct-action=faire-liste]').click();await attendre(700);
  assert.match(await page.locator('.notifs .notif').filter({hasText:'Votre liste des compagnies est faite'}).last().textContent(),/Le résultat ne change pas\./);
  const apres=await liste(),vols=UI.parseFlights(CSV,{eta:true,spmlParCabine:true,date:true});
  for(const c of apres){
    const r=REGLAGES.find(x=>x.nom===c.nom);
    if(!r){assert.ok(C.compagniesDuProgramme(vols).has(c.nom),c.nom+' : seul le programme la porte');continue;}
    for(const cab of c.classes)if(!r.classes.includes(cab))assert.ok(C.idsDuProgramme(vols).has(c.nom+'/'+cab),c.nom+'/'+cab+' : seul le programme la porte');
    assert.deepEqual(r.classes.filter(cab=>!c.classes.includes(cab)),[],c.nom+' : rien ne s’en va');
  }
  assert.deepEqual(apres.map(c=>c.nom).filter(n=>!REGLAGES.some(r=>r.nom===n)),['AUTRE','LOIN']);
  const avecListe=await exporter('apres.json');
  assert.equal(JSON.stringify(avecListe.contenu['ory-ateliers-v1'].compagnies),JSON.stringify(apres));
  const p0=await H.periode(sansListe,CSV),p1=await H.periode(avecListe,CSV);
  assert.equal(p0.journees.length,JOURS);
  assert.equal(p1.texte,p0.texte,'la période rejouée, octet pour octet');

  /* ---- 4. une unité qui a sa liste la garde telle quelle ------------------------------------------------------------ */
  const AVEC=avecReglages(F.sauvegardeFictive());
  const LISTE=JSON.stringify(AVEC.contenu['ory-ateliers-v1'].compagnies);
  assert.equal(LISTE.includes('SOLO'),false,'la liste n’a pas SOLO, que ses réglages nomment');
  await F.restaurer(page,nav,URL_V1,AVEC,'mu-commandes');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre();
  for(const ou of ['mu-pas','mu-commandes','mu-flux','u-sauvegarde']){await nav.aller(page,ou);await attendre(200);}
  assert.equal(JSON.stringify((await exporter('liste.json')).contenu['ory-ateliers-v1'].compagnies),LISTE,'restaurée puis exportée sans geste : la même liste');
  assert.equal((await lePoint()).n,0,'aucun point : la liste est faite');
  await F.importerVols(page,nav,fichier,'vols-dates-2.csv',CSV);await attendre();
  for(const ou of ['mu-pas','mu-commandes']){await nav.aller(page,ou);await attendre(200);}
  assert.equal(JSON.stringify((await exporter('liste-import.json')).contenu['ory-ateliers-v1'].compagnies),LISTE,'après l’import d’un programme : la même liste');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('liste-reglages-browser : ok — sans liste, sur le programme d’exemple : « 8 compagnies trouvées dans vos réglages », « En faire ma liste » et « + Ajouter une compagnie » ; la liste faite est celle des réglages, sans compagnie de l’exemple ni classe retirée, et ↶ la défait en un pas ; avec un programme importé, la période est la même octet pour octet ; une unité à liste la garde, à la restauration et à l’import');
 }finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
