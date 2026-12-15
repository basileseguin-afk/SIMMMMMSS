/* Évolution 30 (c) — la sauvegarde porte les vols (vols-enregistres.js, sim.js, secours.html). Sur l'unité fictive, à
 * 1 366 × 768 :
 *   1. une sauvegarde d'avant (l'unité, sans vols), restaurée dans un navigateur vide puis exportée sans geste : le même
 *      fichier, à l'octet près, hors la date ; les deux boutons de « Fichiers » disent ce qu'ils exportent ;
 *   2. un programme importé : « Tout sauvegarder » rend le fichier avec les vols (leur entrée, la dernière, avec le jour
 *      affiché), le mot de l'état de sauvegarde aussi ; « Exporter sans les vols » rend le fichier de la même unité sans
 *      vols, à l'octet près, hors la date ; la page de secours rend le fichier complet ;
 *   3. le navigateur vidé, la sauvegarde restaurée : les mêmes vols, le même jour, le même résultat ; réexportée, le même
 *      fichier, hors la date ;
 *   4. le fichier sans vols restauré par-dessus des vols : ils restent, et la notification le dit ;
 *   5. une sauvegarde qui porte des vols, restaurée par-dessus d'autres vols : ils les remplacent ;
 *   6. un fichier dont l'entrée des vols est fausse : refusé, avec le message ; rien n'est remplacé ;
 *   7. outils/simuler-periode.cjs, avec le seul fichier exporté : le résultat qu'il rend avec le fichier sans vols et le
 *      fichier des mêmes vols.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const URL_SECOURS=pathToFileURL(path.resolve(__dirname,'../secours.html')).href;
const OPTIONS={headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})};
const CLE='ory-vols-v1';
/** Ce que dit la restauration d'un fichier sans vols par-dessus des vols (l'espace avant « : » est insécable à l'écran). */
const GARDES=/Vols chargés gardés\s: la sauvegarde n’en a pas\./;   // moins de 12 mots (évolution 46 a)

/** La journée calculée, telle que la page la tient : ses indicateurs, ses commandes, ses lots. */
const resultat=page=>page.evaluate(()=>{const r=Sim.ateliers.resultat;return JSON.stringify({indicateurs:r.indicateurs,parClasse:r.parClasse,lots:(r.lots||[]).length});});
/** Ce que la page tient des vols, et ce que le navigateur en garde. */
const vols=page=>page.evaluate(cle=>({nom:document.getElementById('source-label').textContent,compte:document.getElementById('source-count').textContent,
  jour:Sim.jourVols,n:Sim.dataCourante.length,ids:Sim.dataCourante.map(v=>[v.date,v.id,v.cie].join(' ')).join(','),entree:localStorage.getItem(cle)}),CLE);
const pret=async page=>{await nav.pret(page);await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.periode);await page.waitForTimeout(400);};
const suivre=(page,erreurs)=>{page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());};
/** Deux lectures égales, champ par champ : un écart nomme ses champs, sans recopier un programme entier. */
const memes=(a,b,quoi)=>{const ecarts=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]);
  assert.deepEqual(ecarts.map(k=>k+' : '+String(a[k]).slice(0,120)+' ≠ '+String(b[k]).slice(0,120)),[],quoi);};
/** Un fichier de sauvegarde, hors sa date : la seule ligne qui change d'un export à l'autre. */
const horsDate=texte=>{assert.equal((texte.match(/^  "date": "[^"]+",$/gm)||[]).length,1,'une ligne de date');return texte.replace(/^  "date": "[^"]+",$/m,'  "date": "…",');};
const telecharger=async(page,sel)=>{const dl=page.waitForEvent('download');await page.locator(sel).click();const d=await dl;
  return {nom:d.suggestedFilename(),texte:fs.readFileSync(await d.path(),'utf8')};};
/** Les notifications à l'écran. */
const notifs=page=>page.locator('#notifs .notif:not(.sort)').allInnerTexts().then(t=>t.join(' | '));

(async()=>{
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-vols-sauvegarde-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const browser=await chromium.launch(OPTIONS);
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();suivre(page,erreurs);
  /** Restaurer un fichier par « Fichiers » : la question, sa réponse, le rechargement. Rend le texte de la question. */
  const restaurer=async(nom,texte)=>{
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles({name:nom,mimeType:'application/json',buffer:Buffer.from(texte)});
    const question=await page.locator('dialog.question[open]').innerText({timeout:5000});
    const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await pret(page);
    return question;
  };
  /** Le navigateur vidé : la page rouverte sans rien. */
  const vider=async()=>{await page.evaluate(()=>localStorage.clear());await page.reload();await pret(page);};

  /* ---- 1. une sauvegarde d'avant, restaurée dans un navigateur vide puis exportée sans geste ------------------------------ */
  // Le fichier d'avant : l'unité fictive, sans vols, telle que « Tout sauvegarder » l'écrivait — du JSON indenté de deux
  // espaces, ses effectifs calculés sur les vols du jour où elle a été sauvegardée.
  const unite=F.sauvegardeComplete();
  const DAVANT=JSON.stringify({schema:unite.schema,version:unite.version,date:'2031-03-01T08:00:00.000Z',contenu:unite.contenu},null,2);
  assert.ok(unite.contenu['ory-ateliers-v1'].ateliers.some(a=>Number.isInteger(a.personnesSaisies)&&a.personnes>0),'l’unité a des équipes dont l’effectif se calcule sur les vols');
  await page.goto(URL_V1);await pret(page);
  assert.equal((await vols(page)).n,0,'un navigateur vide : 0 vol');
  await restaurer('ory-sauvegarde-avant.json',DAVANT);
  assert.deepEqual([(await vols(page)).n,(await vols(page)).entree],[0,null],'une sauvegarde d’avant ne charge aucun vol');
  assert.equal(await notifs(page),'','et ne dit rien des vols');
  await nav.aller(page,'u-sauvegarde');
  const rendu=await telecharger(page,'#sauvegarde-export');
  assert.equal(horsDate(rendu.texte),horsDate(DAVANT),'restaurée puis exportée sans geste : le même fichier, à l’octet près, hors la date');
  assert.match(rendu.nom,/^ory-sauvegarde-\d{4}-\d\d-\d\d\.json$/);
  // Les deux exports de « Fichiers », et ce que chacun contient ; le second n'est pas un bouton plein.
  assert.deepEqual(await page.locator('#sauvegarde-export, #sauvegarde-export-site, #sauvegarde-import-btn').allInnerTexts().then(t=>t.map(x=>x.trim())),
    ['Tout sauvegarder','Exporter sans les vols','Restaurer un fichier']);
  // Retouche 50b.1 : une ligne dit ce que « Exporter sans les vols » laisse de côté (avant : « Le site et ses vols, ou le site
  // seul. ») ; PROMPT 45c (g) : derrière le « ? » de la page (avant : sous les boutons).
  assert.equal(await page.locator('#page-aide #sauvegarde-contenu').textContent(),'« Exporter sans les vols » : un fichier sans les vols, ni les mois passés.','ce que le second laisse, derrière le « ? »');
  assert.deepEqual(await page.locator('#sauvegarde-export, #sauvegarde-export-site').evaluateAll(bs=>bs.map(b=>b.title)),
    ['Le site et ses vols, dans un seul fichier','Le site seul : le plan, les équipes, les chemins et les réglages, sans les vols'],'et chacun le dit à son survol');
  assert.equal(await page.locator('#sauvegarde-export-site').evaluate(b=>b.classList.contains('btn-play')),false,'« Exporter sans les vols » n’est pas un bouton plein');
  // Sans vols, les deux boutons rendent le même fichier : celui d'avant.
  const seulSansVols=await telecharger(page,'#sauvegarde-export-site');
  assert.equal(horsDate(seulSansVols.texte),horsDate(DAVANT),'sans vols, « Exporter sans les vols » rend le fichier d’avant');

  /* ---- 2. des vols importés : le fichier complet les porte, « Exporter sans les vols » rend le fichier d'avant ----------- */
  const CSV=F.volsDatesCsv(3,'2031-03-03');
  await F.importerVols(page,nav,fichier,'vols-fictifs.csv',CSV);
  await nav.aller(page,'v-programme');
  await page.locator('#periode-jour').selectOption('2031-03-04');await page.waitForTimeout(400);
  const avant={...await vols(page),r:await resultat(page)};
  assert.deepEqual([avant.n,avant.jour],[66,'2031-03-04']);
  await nav.aller(page,'u-sauvegarde');
  const complet=await telecharger(page,'#sauvegarde-export');
  const lu=JSON.parse(complet.texte),cles=Object.keys(lu.contenu);
  assert.deepEqual(cles,[...Object.keys(JSON.parse(DAVANT).contenu),CLE],'le fichier complet : les parties d’avant, puis les vols');
  assert.deepEqual(lu.contenu[CLE],{...JSON.parse(avant.entree),jour:'2031-03-04'},'l’entrée des vols, celle du navigateur, avec le jour affiché');
  assert.equal(Object.keys(lu.contenu[CLE]).join(','),'schema,version,source,fichier,importeLe,jour,vols');
  assert.match(await page.locator('#sauvegarde-etat').innerText(),/parties enregistrées, avec les vols\./);
  // « Exporter sans les vols » : le site seul — le fichier complet sans l'entrée des vols, c'est-à-dire le fichier d'avant
  // cette évolution : les parties que le navigateur garde, en JSON indenté de deux espaces.
  const sansVols=await telecharger(page,'#sauvegarde-export-site');
  const debut=horsDate(sansVols.texte),fin='\n  }\n}';
  assert.ok(horsDate(complet.texte).startsWith(debut.slice(0,debut.length-fin.length)+',\n    "ory-vols-v1": {\n'),'avant les vols, le fichier complet est le fichier sans les vols');
  assert.equal(complet.texte.slice(complet.texte.indexOf('"ory-vols-v1"')).split('\n').filter(l=>/^ {8}\[/.test(l)).length,66,'une ligne par vol');
  const {[CLE]:_vols,...site}=lu.contenu;
  assert.equal(horsDate(sansVols.texte),horsDate(JSON.stringify({schema:'ory-sauvegarde',version:1,date:lu.date,contenu:site},null,2)),'« Exporter sans les vols » : le fichier d’avant cette évolution, à l’octet près');
  assert.deepEqual(site,await page.evaluate(cles=>Object.fromEntries(cles.map(k=>[k,JSON.parse(localStorage.getItem(k))])),Object.keys(site)),'ses parties sont celles que le navigateur garde');
  assert.match(sansVols.nom,/^ory-sauvegarde-sans-vols-\d{4}-\d\d-\d\d\.json$/,'son nom le dit');
  assert.match(await page.locator('#sauvegarde-etat').innerText(),/parties enregistrées, sans les vols\./);
  // La même unité sans vols : les vols retirés, « Tout sauvegarder » rend ce même fichier ; ↶ rend les vols.
  await nav.aller(page,'v-programme');await page.locator('#vols-retirer').click();await page.waitForTimeout(500);
  assert.equal((await vols(page)).n,0);
  await nav.aller(page,'u-sauvegarde');
  const memeUnite=await telecharger(page,'#sauvegarde-export');
  assert.equal(horsDate(sansVols.texte),horsDate(memeUnite.texte),'avec des vols chargés, « Exporter sans les vols » rend le fichier de la même unité sans vols, à l’octet près, hors la date');
  await nav.aller(page,'v-programme');await page.locator('#btn-annuler').click();await page.waitForTimeout(500);
  memes({...await vols(page),r:await resultat(page)},avant,'↶ rend les vols retirés');
  await nav.aller(page,'u-sauvegarde');
  // Le mot de l'état de sauvegarde, en haut, exporte tout.
  const parLaBarre=await telecharger(page,'#etat-sauvegarde');
  assert.equal(horsDate(parLaBarre.texte),horsDate(complet.texte),'le mot de l’état de sauvegarde exporte tout : le site et ses vols');
  // La page de secours rend le même fichier complet.
  const secours=await ctx.newPage();suivre(secours,erreurs);
  await secours.goto(URL_SECOURS);await secours.waitForTimeout(300);
  const deSecours=await telecharger(secours,'#telecharger');
  assert.equal(horsDate(deSecours.texte),horsDate(complet.texte),'la page de secours rend le site et ses vols, dans le même fichier');
  await secours.close();

  /* ---- 3. le navigateur vidé, la sauvegarde restaurée : mêmes vols, même jour, même résultat ------------------------------ */
  await vider();
  assert.deepEqual([(await vols(page)).n,(await vols(page)).entree],[0,null],'le navigateur est vide');
  const question=await restaurer('ory-sauvegarde-complete.json',complet.texte);
  assert.match(question,/Les vols de la sauvegarde seront chargés\./,'la question dit que les vols viennent avec');
  memes({...await vols(page),r:await resultat(page)},avant,'restaurée dans un navigateur vide : les mêmes vols, le même jour, le même résultat, la même entrée');
  assert.equal(await notifs(page),'','rien à dire des vols : ils sont ceux du fichier');
  await nav.aller(page,'u-sauvegarde');
  const reexporte=await telecharger(page,'#sauvegarde-export');
  assert.equal(horsDate(reexporte.texte),horsDate(complet.texte),'réexporté : le même fichier que le premier, hors la date');

  /* ---- 4. le fichier sans vols, restauré par-dessus des vols : ils restent, la notification le dit ------------------------ */
  const q4=await restaurer('ory-sauvegarde-sans-vols.json',sansVols.texte);
  assert.match(q4,GARDES,'la question le dit avant');
  memes({...await vols(page),r:await resultat(page)},avant,'une sauvegarde sans vols ne retire pas les vols chargés');
  assert.match(await notifs(page),GARDES,'et la notification le dit');
  await page.reload();await pret(page);
  assert.equal(await notifs(page),'','une fois : après une actualisation, elle ne revient pas');
  memes({...await vols(page),r:await resultat(page)},avant,'les vols sont toujours là');

  /* ---- 5. une sauvegarde qui porte des vols, par-dessus d'autres vols : ils les remplacent --------------------------------- */
  await F.importerVols(page,nav,fichier,'autres.csv',F.volsDatesCsv(2,'2031-05-05'));
  assert.deepEqual([(await vols(page)).n,(await vols(page)).nom],[44,'autres.csv']);
  const q5=await restaurer('ory-sauvegarde-complete.json',complet.texte);
  assert.match(q5,/Les vols chargés seront remplacés par ceux de la sauvegarde\./);
  memes({...await vols(page),r:await resultat(page)},avant,'les vols de la sauvegarde remplacent ceux du navigateur');

  /* ---- 6. une entrée des vols fausse : le fichier est refusé, avec le message ; rien n'est remplacé ----------------------- */
  const refus=async(change,attendu,quoi)=>{
    const s=JSON.parse(complet.texte);change(s.contenu);
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles({name:'fausse.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
    await page.waitForFunction(()=>document.getElementById('sauvegarde-etat').classList.contains('error'));
    assert.match(await page.locator('#sauvegarde-etat').innerText(),attendu,quoi);
    assert.equal(await page.locator('dialog.question[open]').count(),0,quoi+' : aucune question, rien n’est proposé');
    await page.locator('#sauvegarde-etat').evaluate(e=>{e.classList.remove('error');e.textContent='';});
  };
  await refus(c=>{c[CLE].vols[1][5]='midi';},/vols enregistrés : vol 2 : heure de départ invalide\./,'une heure fausse');
  await refus(c=>{c[CLE].prix=12;},/vols enregistrés : champ inconnu « prix »\./,'un champ en trop');
  await refus(c=>{c[CLE].jour='demain';},/vols enregistrés : le jour affiché est invalide \(AAAA-MM-JJ attendu\)\./,'un jour faux');
  // Une autre partie, valide et différente de celle du navigateur, ne s'écrit pas non plus : tout est validé avant.
  await refus(c=>{c[CLE].version=2;c['ory-graphes-v1']={autre:true};},/vols enregistrés : version 2 inconnue \(1 attendue\)\./,'une version inconnue');
  memes({...await vols(page),r:await resultat(page)},avant,'après les refus : les vols et le résultat n’ont pas bougé');
  assert.notDeepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ory-graphes-v1')||'null')),{autre:true},'aucune partie du fichier refusé n’est écrite');

  /* ---- 7. les outils : le seul fichier exporté = le fichier sans vols et le fichier des mêmes vols ------------------------ */
  const outil=(...args)=>spawnSync(process.execPath,[path.resolve(__dirname,'../outils/simuler-periode.cjs'),...args,'--sans-detail'],{encoding:'utf8',maxBuffer:1<<28});
  const sortie=r=>{assert.equal(r.status,0,r.stderr);const o=JSON.parse(r.stdout);delete o.periode.sauvegarde;return o;};
  const seul=sortie(outil(fichier('complete.json',complet.texte)));
  const deux=sortie(outil(fichier('sans-vols.json',sansVols.texte),fichier('vols-fictifs.csv',CSV)));
  assert.deepEqual(seul,deux,'simuler-periode, avec la seule sauvegarde : le résultat de la sauvegarde et du fichier des mêmes vols');
  assert.deepEqual([seul.periode.vols,seul.periode.jours],['vols-fictifs.csv',3]);
  const sans=outil(fichier('sans-vols.json',sansVols.texte));
  assert.equal(sans.status,1);
  assert.match(sans.stderr,/^Période non jouée : vols : la sauvegarde ne porte pas de vols, et aucun fichier de vols n’est donné\./);

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  await ctx.close();
  console.log('OK vols-sauvegarde : une sauvegarde d’avant restaurée dans un navigateur vide puis exportée est rendue à l’octet près, hors la date ; « Tout sauvegarder » et le mot de l’état de sauvegarde rendent le site et ses vols (leur entrée, la dernière, avec le jour, une ligne par vol), « Exporter sans les vols » le fichier de la même unité sans vols, la page de secours le fichier complet ; vidé puis restauré : mêmes vols, même jour, même résultat, même fichier réexporté ; un fichier sans vols garde les vols chargés et la notification le dit, une fois ; un fichier avec vols les remplace ; une entrée fausse refuse le fichier en disant quoi corriger, sans rien écrire ; simuler-periode rend avec la seule sauvegarde ce qu’il rend avec la sauvegarde et le fichier des mêmes vols');
 }catch(e){console.error(e);process.exitCode=1;}finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})();
