/* Évolution 30 (a) — les vols importés restent (vols-enregistres.js, sim.js). Sur l'unité fictive, à 1 366 × 768 :
 *   1. un programme daté importé, puis une actualisation : les mêmes vols, le même jour, le même résultat ; « Programme
 *      des vols » dit ce qui est chargé ; un jour gardé qui n'est plus dans le programme : le premier jour ;
 *   2. un second import remplace le premier en un pas : ↶ rend le programme d'avant, ↷ le second ;
 *   3. « Retirer les vols » donne 0 vol, ↶ les rend ;
 *   4. une règle d'import changée après l'import d'un export de l'ERP, puis une actualisation : le rattachement suit la
 *      règle, sans réimporter, et l'entrée n'a pas bougé ;
 *   5. deux onglets : le second, resté ouvert, ne peut pas écraser les vols que le premier vient d'importer ;
 *   6. le navigateur refuse l'écriture, faute de place : les vols restent en mémoire, une notification le dit, et les
 *      autres données sont intactes ;
 *   7. un export fictif de vingt mille lignes : il s'enregistre en moins de 400 Ko, sans aucun champ de prix, se relit
 *      après une actualisation, puis après la fermeture et la réouverture du navigateur, avec le même résultat.
 * Unité, vols, compagnies, livraisons et prix fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const X=require('./export-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const OPTIONS={headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})};
const CLE='ory-vols-v1';
const CODES='NRD = NORD\nSDX = SUD\nESQ = EST\nOUX = OUEST';

/** La journée calculée, telle que la page la tient : ses indicateurs, ses commandes, ses lots. */
const resultat=page=>page.evaluate(()=>{const r=Sim.ateliers.resultat;return JSON.stringify({indicateurs:r.indicateurs,parClasse:r.parClasse,lots:(r.lots||[]).length});});
/** Ce que la page tient des vols, et ce que le navigateur en garde. */
const vols=page=>page.evaluate(cle=>({nom:document.getElementById('source-label').textContent,compte:document.getElementById('source-count').textContent,
  charges:document.getElementById('vols-charges').hidden?'':document.getElementById('vols-charges').textContent,jour:Sim.jourVols,n:Sim.dataCourante.length,
  ids:Sim.dataCourante.map(v=>[v.date,v.id,v.cie].join(' ')).join(','),entree:localStorage.getItem(cle)}),CLE);
const pret=async page=>{await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.onglets&&Sim.periode);await page.waitForTimeout(400);};
const recharger=async page=>{await page.reload();await pret(page);await nav.aller(page,'v-programme');await page.waitForTimeout(200);};
const suivre=(page,erreurs)=>{page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());};
/** Deux lectures égales, champ par champ : un écart nomme ses champs, sans recopier un programme entier. */
const memes=(a,b,quoi)=>{const ecarts=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]);
  assert.deepEqual(ecarts.map(k=>k+' : '+String(a[k]).slice(0,120)+' ≠ '+String(b[k]).slice(0,120)),[],quoi);};

(async()=>{
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-vols-restent-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const browser=await chromium.launch(OPTIONS);
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();suivre(page,erreurs);
  const site=await F.charger(page,nav,URL_V1,{csv:F.volsDatesCsv(3,'2031-03-03'),pageId:'v-programme'});
  await pret(page);

  /* ---- 1. importer, actualiser : les mêmes vols, le même jour, le même résultat ---------------------------------------- */
  await page.locator('#periode-jour').selectOption('2031-03-04');await page.waitForTimeout(400);
  const avant={...await vols(page),r:await resultat(page)};
  assert.equal(avant.jour,'2031-03-04');
  assert.match(avant.charges,/^66 vols, du 03\/03 au 05\/03, importés le \d\d\/\d\d à \d\d:\d\d$/,'« Programme des vols » dit ce qui est chargé');
  const entree=JSON.parse(avant.entree);
  assert.deepEqual([entree.schema,entree.version,entree.source,entree.fichier,entree.vols.length],['ory-vols',1,'programme','vols-fictifs.csv',66],'le programme est enregistré, une ligne par vol');
  await recharger(page);
  const apres={...await vols(page),r:await resultat(page)};
  memes(apres,avant,'après une actualisation : les mêmes vols, le même jour, le même résultat, la même entrée');
  // Le jour gardé n'est plus dans le programme : la page prend le premier jour.
  await page.evaluate(()=>localStorage.setItem('ory-ui-jour-vols','2031-04-01'));
  await recharger(page);
  assert.equal((await vols(page)).jour,'2031-03-03','un jour hors du programme : le premier jour');

  /* ---- 2. un second import remplace le premier, en un pas : ↶ le rend ---------------------------------------------------- */
  const premier=await vols(page);
  await F.importerVols(page,nav,fichier,'second.csv',F.volsDatesCsv(2,'2031-05-05'));
  const second=await vols(page);
  assert.deepEqual([second.n,second.jour,JSON.parse(second.entree).fichier],[44,'2031-05-05','second.csv'],'le second import remplace le programme enregistré');
  assert.equal(await page.locator('#btn-annuler').isDisabled(),false,'↶ est offert sur « Programme des vols »');
  await page.locator('#btn-annuler').click();await page.waitForTimeout(400);
  memes(await vols(page),premier,'↶ rend le programme d’avant, son jour et son entrée');
  await page.locator('#btn-retablir').click();await page.waitForTimeout(400);
  memes(await vols(page),second,'↷ rend le second');
  await page.locator('#btn-annuler').click();await page.waitForTimeout(400);
  await recharger(page);
  memes(await vols(page),premier,'après ↶ puis une actualisation : le premier programme');

  /* ---- 3. « Retirer les vols » : 0 vol ; ↶ les rend ------------------------------------------------------------------------ */
  assert.equal(await page.locator('#vols-retirer').isVisible(),true,'le geste « Retirer les vols », avec des vols importés');
  await page.locator('#vols-retirer').click();await page.waitForTimeout(400);
  const sans=await vols(page);
  assert.deepEqual([sans.n,sans.compte,sans.charges,sans.entree],[0,'0 départs · 0 retours','',null],'0 vol, et plus rien d’enregistré');
  assert.equal(await page.locator('#vols-retirer').isVisible(),false,'sans vols importés, plus de geste « Retirer les vols »');
  assert.match(await page.locator('#vp-tableau').textContent(),/Aucun vol/);
  await page.locator('#btn-annuler').click();await page.waitForTimeout(400);
  memes(await vols(page),premier,'↶ rend les vols retirés');

  /* ---- 4. une règle d'import changée après l'import, puis une actualisation ---------------------------------------------- */
  const petit=X.lignes({parMois:600,debut:'2031-03-03'});
  await nav.aller(page,'v-programme');
  await page.locator('#imp-vols').setInputFiles(fichier('export-fictif.csv',X.csv(petit)));
  await nav.repondre(page);
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='export-fictif.csv');await page.waitForTimeout(300);
  const brut=await vols(page);
  assert.equal(JSON.parse(brut.entree).source,'export','un export s’enregistre en fiches');
  assert.ok(/ NRD/.test(brut.ids)&&!/ NORD/.test(brut.ids),'avant la règle : les codes du fichier');
  assert.match(brut.compte,/^0 départs/,'aucun vol rattaché à la liste : ses compagnies ne portent pas ces codes');
  // Les règles d'import s'ouvrent dans un panneau à côté de la page, par leur bouton (prompt 45b e).
  await page.locator('#vp-regles-btn').click();
  await page.locator('#winrest-regles [data-wr-compagnies]').fill(CODES);
  await page.locator('#winrest-regles [data-wr-compagnies]').dispatchEvent('change');await page.waitForTimeout(500);
  const regle={...await vols(page),r:await resultat(page)};
  assert.ok(/ NORD/.test(regle.ids)&&!/ NRD/.test(regle.ids),'la règle écrite après l’import vaut sans réimporter');
  assert.doesNotMatch(regle.compte,/^0 départs/,'les vols sont rattachés');
  assert.equal(regle.entree,brut.entree,'l’entrée garde le programme d’avant le rattachement : elle n’a pas bougé');
  await recharger(page);
  memes({...await vols(page),r:await resultat(page)},regle,'après une actualisation : le rattachement suit la règle, le même résultat');

  /* ---- 5. deux onglets : le second ne peut pas écraser les vols du premier ----------------------------------------------- */
  const autre=await ctx.newPage();suivre(autre,erreurs);
  await autre.goto(URL_V1);await pret(autre);
  await F.importerVols(page,nav,fichier,'un.csv',F.volsDatesCsv(2,'2031-06-02'));
  await autre.waitForSelector('.donnees-changees');
  await F.importerVols(autre,nav,fichier,'deux.csv',F.volsDatesCsv(1,'2031-07-07'));
  assert.equal(JSON.parse((await vols(page)).entree).fichier,'un.csv','les vols du premier onglet sont toujours ceux qui sont enregistrés');
  assert.equal(await autre.locator('.donnees-changees').count(),1,'le second onglet dit que ses modifications ne sont pas enregistrées');
  await autre.reload();await pret(autre);
  assert.equal(await autre.locator('#source-label').textContent(),'un.csv','rechargé, le second onglet lit les vols du premier');
  await autre.close();

  /* ---- 6. l'écriture refusée, faute de place ------------------------------------------------------------------------------ */
  await recharger(page);
  const donnees=()=>page.evaluate(cle=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
    if(/^(ory|orly)-/.test(k)&&k!==cle&&k!=='ory-revision'&&!/^ory-ui-/.test(k))o[k]=localStorage.getItem(k);}return JSON.stringify(o);},CLE);
  const intactes=await donnees();
  await page.evaluate(()=>{
    const k='ory-ui-remplissage',essai=n=>{try{localStorage.setItem(k,'x'.repeat(n));return true;}catch(e){return false;}};
    let bas=0,haut=16*1024*1024;
    while(haut-bas>1){const m=(bas+haut)>>1;if(essai(m))bas=m;else haut=m;}
    essai(Math.max(0,bas-300));
  });
  await F.importerVols(page,nav,fichier,'trop.csv',F.volsDatesCsv(3,'2031-08-04'));
  const refuse=await vols(page);
  assert.deepEqual([refuse.n,refuse.entree],[66,null],'les vols restent en mémoire ; rien n’en est enregistré');
  assert.match(await page.locator('#notifs .notif[data-cle="vols-non-enregistres"]').textContent(),/Vols non enregistrés, perdus à la fermeture\s: exportez une sauvegarde\./);   // moins de 12 mots (évolution 46 a)
  assert.match(refuse.charges,/Non enregistrés/,'« Programme des vols » le dit aussi');
  assert.equal(await donnees(),intactes,'les autres données sont intactes');
  await page.evaluate(()=>localStorage.removeItem('ory-ui-remplissage'));
  await page.locator('#btn-annuler').click();await page.waitForTimeout(400);
  assert.equal(JSON.parse((await vols(page)).entree).fichier,'un.csv','la place revenue, ↶ rend les vols d’avant, enregistrés');
  await site.effacer();await ctx.close();

  /* ---- 7. vingt mille lignes ; actualiser ; fermer et rouvrir le navigateur ---------------------------------------------- */
  const profil=path.join(dossier,'profil');
  let nav2=await chromium.launchPersistentContext(profil,{...OPTIONS,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  let p=nav2.pages()[0]||await nav2.newPage();suivre(p,erreurs);
  const site2=await F.charger(p,nav,URL_V1,{pageId:'v-programme'});
  await pret(p);
  await p.locator('#vp-regles-btn').click();
  await p.locator('#winrest-regles [data-wr-compagnies]').fill(CODES);
  await p.locator('#winrest-regles [data-wr-compagnies]').dispatchEvent('change');await p.waitForTimeout(300);
  const mois=X.lignes();
  assert.equal(mois.length-1,20000);
  await p.locator('#imp-vols').setInputFiles(fichier('export-fictif-mois.csv',X.csv(mois)));
  await nav.repondre(p);
  await p.waitForFunction(()=>document.getElementById('source-label').textContent==='export-fictif-mois.csv',null,{timeout:60000});await p.waitForTimeout(400);
  await p.locator('#periode-jour').selectOption('2031-03-17');await p.waitForTimeout(500);
  const gros={...await vols(p),r:await resultat(p)};
  assert.ok(gros.entree.length<400000,'l’entrée d’un export de vingt mille lignes tient en moins de 400 Ko : '+gros.entree.length);
  assert.ok(!X.INTERDITS.test(gros.entree),'ni article, ni prix, ni montant, ni remarque dans l’entrée');
  assert.ok(gros.n>600&&gros.jour==='2031-03-17','plusieurs centaines de vols, le jour choisi');
  assert.match(gros.charges,/^\d+ vols, du 01\/03 au 30\/03, importés le /);
  await recharger(p);
  memes({...await vols(p),r:await resultat(p)},gros,'vingt mille lignes : le même résultat après une actualisation');
  await nav2.close();
  nav2=await chromium.launchPersistentContext(profil,{...OPTIONS,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  p=nav2.pages()[0]||await nav2.newPage();suivre(p,erreurs);
  await p.goto(URL_V1);await pret(p);await nav.aller(p,'v-programme');await p.waitForTimeout(200);
  memes({...await vols(p),r:await resultat(p)},gros,'le navigateur fermé puis rouvert : les mêmes vols, le même jour, le même résultat');
  await site2.effacer();await nav2.close();

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('vols-restent-browser : ok — un programme importé reste après une actualisation et après la fermeture du navigateur (mêmes vols, même jour, même résultat) ; '
    +'un second import le remplace en un pas, ↶ le rend ; « Retirer les vols » se défait ; une règle changée après l’import vaut à la lecture ; '
    +'un second onglet n’écrase rien ; une écriture refusée se dit et ne perd rien d’autre ; vingt mille lignes tiennent en moins de 400 Ko, sans prix.');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
