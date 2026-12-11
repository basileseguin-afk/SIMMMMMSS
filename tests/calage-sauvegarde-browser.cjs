/* Évolution 32 (f) — la sauvegarde porte les calages gardés (« ory-calages-v1 ») et les mois appris
 * (« ory-apprentissage-v1 ») : sim.js, mois-appris.js, secours.html. Sur l'unité fictive, à 1 366 × 768 :
 *   1. une sauvegarde d'avant, restaurée dans un navigateur vide puis exportée par les deux boutons : le même fichier, à
 *      l'octet près, hors la date ;
 *   2. des vols, deux mois appris et un calage gardé : « Tout sauvegarder » porte les deux entrées (les calages parmi les
 *      parties, les mois appris à la fin, un mois par ligne) ; « Exporter sans les vols » laisse de côté les vols et les
 *      mois appris, et garde les calages ; la page de secours rend les mêmes entrées ;
 *   3. le navigateur vidé, la sauvegarde restaurée : les mêmes entrées ; réexportée, le même fichier, hors la date ;
 *   4. les restaurations « sans » : un fichier sans mois appris garde ceux du navigateur (avec ou sans vols, la même
 *      notification le dit, en une phrase) ; un fichier sans calages gardés retire ceux du navigateur, la question le dit ;
 *   5. une entrée des mois appris fausse : le fichier est refusé, avec le message ; rien n'est remplacé.
 * Unité, vols, secteurs, rôles, heures et calage fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js');
const MA=require('../mois-appris.js'),A=require('../moteur/apprendre.js'),CG=require('../calages-gardes.js');
const F17=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const URL_SECOURS=pathToFileURL(path.resolve(__dirname,'../secours.html')).href;
const OPTIONS={headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})};
const LE='2031-02-20T08:00:00.000Z',CALAGES='ory-calages-v1',MOIS='ory-apprentissage-v1',VOLS='ory-vols-v1';
// Ce que disent les restaurations « sans » (l'espace avant « : » est insécable à l'écran).
const MOIS_GARDES=/Cette sauvegarde ne contient pas de mois passés\s: les mois passés sont gardés\./;
const LES_DEUX_GARDES=/Cette sauvegarde ne contient ni vols ni mois passés\s: les vols chargés et les mois passés sont gardés\./;
const CALAGES_RETIRES=/Elle n’a pas de calages gardés\s: ceux de ce navigateur, calculés sur une autre unité, seront retirés\./;

/** Deux mois appris fictifs : la feuille « Vols » (un programme daté de janvier et de février) et la feuille « Heures ». */
function moisAppris(){
  const vols=[...T.lireCsv(F.volsDatesCsv(2,'2031-01-13')),...T.lireCsv(F.volsDatesCsv(2,'2031-02-10')).slice(1)];
  const lu=MA.lireClasseur([{nom:'Vols',lignes:vols},{nom:'Heures',lignes:AF.heures({mois:2,debut:'2031-01',roles:6})}],{fichier:'classeur.xlsx',importeLe:LE});
  return MA.ajouterA(MA.vide(),lu).entree;
}
/** Un calage appris sur l'unité fictive de l'évolution 17, gardé : l'entrée des calages gardés, avec lui, utilisé. */
function calagesGardes(){
  const pret=CO.preparerSauvegarde(F17.sauvegarde(),F17.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;
  const mois=MA.lireClasseur([{nom:'Vols',lignes:T.lireCsv(F17.volsCsv())},{nom:'Heures',lignes:AF.heuresDuBilan(bilan)}],{fichier:'classeur.xlsx',importeLe:LE}).mois;
  const c=A.calageDe(A.apprendre(F17.sauvegarde(),mois,{correspondance:AF.CORRESPONDANCE,date:LE}));
  return CG.utiliserDans(CG.garderDans(CG.vide(),c).entree,c.id).entree;
}

const pret=async page=>{await nav.pret(page);await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.periode);await page.waitForTimeout(400);};
const suivre=(page,erreurs)=>{page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());};
/** Un fichier de sauvegarde, hors sa date : la seule ligne qui change d'un export à l'autre. */
const horsDate=texte=>{assert.equal((texte.match(/^  "date": "[^"]+",$/gm)||[]).length,1,'une ligne de date');return texte.replace(/^  "date": "[^"]+",$/m,'  "date": "…",');};
const telecharger=async(page,sel)=>{const dl=page.waitForEvent('download');await page.locator(sel).click();const d=await dl;
  return {nom:d.suggestedFilename(),texte:fs.readFileSync(await d.path(),'utf8')};};
const notifs=page=>page.locator('#notifs .notif:not(.sort)').allInnerTexts().then(t=>t.join(' | '));
/** Ce que le navigateur garde des deux entrées, et des vols : relu (null si l'entrée n'y est pas). */
const entrees=page=>page.evaluate(cles=>Object.fromEntries(cles.map(k=>[k,JSON.parse(localStorage.getItem(k)||'null')])),[CALAGES,MOIS,VOLS]);

(async()=>{
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-sauvegarde-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const browser=await chromium.launch(OPTIONS);
 try{
  const MOIS_APPRIS=moisAppris(),GARDES=calagesGardes();
  assert.deepEqual(MA.listerDe(MOIS_APPRIS).map(m=>[m.mois,m.apprend]),[['2031-01',true],['2031-02',true]]);
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();suivre(page,erreurs);
  const restaurer=async(nom,texte)=>{
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles({name:nom,mimeType:'application/json',buffer:Buffer.from(texte)});
    const question=await page.locator('dialog.question[open]').innerText({timeout:5000});
    const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await pret(page);
    return question;
  };
  const vider=async()=>{await page.evaluate(()=>localStorage.clear());await page.reload();await pret(page);};
  /** Les deux entrées posées dans le navigateur, comme la suite les gardera ; la page rechargée. */
  const poser=async()=>{await page.evaluate(([c,m,gc,gm])=>{localStorage.setItem(c,JSON.stringify(gc));localStorage.setItem(m,JSON.stringify(gm));},[CALAGES,MOIS,GARDES,MOIS_APPRIS]);
    await page.reload();await pret(page);};

  /* ---- 1. une sauvegarde d'avant, exportée par les deux boutons : le même fichier ------------------------------------------ */
  const unite=F.sauvegardeComplete();
  const DAVANT=JSON.stringify({schema:unite.schema,version:unite.version,date:'2031-03-01T08:00:00.000Z',contenu:unite.contenu},null,2);
  await page.goto(URL_V1);await pret(page);
  await restaurer('ory-sauvegarde-avant.json',DAVANT);
  assert.deepEqual(await entrees(page),{[CALAGES]:null,[MOIS]:null,[VOLS]:null},'une sauvegarde d’avant n’apporte ni calages, ni mois appris, ni vols');
  assert.equal(await notifs(page),'','et rien n’est dit');
  await nav.aller(page,'u-sauvegarde');
  for(const sel of ['#sauvegarde-export','#sauvegarde-export-site'])
    assert.equal(horsDate((await telecharger(page,sel)).texte),horsDate(DAVANT),sel+' : sans les deux entrées, le fichier d’avant, à l’octet près, hors la date');

  /* ---- 2. des vols, deux mois appris, un calage gardé : les deux exports ----------------------------------------------- */
  await F.importerVols(page,nav,fichier,'vols-fictifs.csv',F.volsDatesCsv(3,'2031-03-03'));
  await poser();
  const avant=await entrees(page);
  assert.deepEqual([avant[CALAGES],avant[MOIS]],[GARDES,MOIS_APPRIS]);
  await nav.aller(page,'u-sauvegarde');
  const complet=await telecharger(page,'#sauvegarde-export');
  const lu=JSON.parse(complet.texte),parties=Object.keys(JSON.parse(DAVANT).contenu);
  assert.deepEqual(Object.keys(lu.contenu),[...parties,CALAGES,VOLS,MOIS],'les parties d’avant, les calages gardés, puis les vols et les mois appris');
  assert.deepEqual([lu.contenu[CALAGES],lu.contenu[MOIS]],[GARDES,MOIS_APPRIS],'les entrées du navigateur, telles quelles');
  const lignesMois=complet.texte.slice(complet.texte.indexOf('"'+MOIS+'"')).split('\n');
  assert.equal(lignesMois.filter(l=>/^ {8}\{"mois":"2031-0[12]","vols":\{/.test(l)).length,2,'un mois par ligne');
  assert.ok(complet.texte.endsWith('\n      ]\n    }\n  }\n}'),'les mois appris, la dernière entrée');
  assert.match(await page.locator('#sauvegarde-etat').innerText(),/parties enregistrées, avec les vols et les mois passés\./);
  // « Exporter sans les vols » : ni vols ni mois appris ; les calages gardés restent (des paramètres).
  const sansVols=await telecharger(page,'#sauvegarde-export-site');
  const site=JSON.parse(sansVols.texte);
  assert.deepEqual(Object.keys(site.contenu),[...parties,CALAGES],'sans les vols : les parties et les calages gardés, ni vols ni mois appris');
  assert.deepEqual(site.contenu[CALAGES],GARDES);
  assert.equal(horsDate(sansVols.texte),horsDate(JSON.stringify({schema:'ory-sauvegarde',version:1,date:site.date,contenu:site.contenu},null,2)),'du JSON indenté de deux espaces, comme avant');
  assert.match(sansVols.nom,/^ory-sauvegarde-sans-vols-\d{4}-\d\d-\d\d\.json$/);
  assert.match(await page.locator('#sauvegarde-etat').innerText(),/parties enregistrées, sans les vols ni les mois passés\./);
  assert.match(await notifs(page),/Sauvegarde sans les vols ni les mois passés téléchargée/);
  // La page de secours rend les mêmes entrées (les mois appris en JSON indenté : elle ne fait que recopier).
  const secours=await ctx.newPage();suivre(secours,erreurs);
  await secours.goto(URL_SECOURS);await secours.waitForTimeout(300);
  const deSecours=JSON.parse((await telecharger(secours,'#telecharger')).texte);
  assert.deepEqual(deSecours.contenu,lu.contenu,'la page de secours : les mêmes entrées');
  await secours.close();

  /* ---- 3. le navigateur vidé, la sauvegarde restaurée : les mêmes entrées, le même fichier ------------------------------- */
  await vider();
  assert.deepEqual(await entrees(page),{[CALAGES]:null,[MOIS]:null,[VOLS]:null});
  const q3=await restaurer('ory-sauvegarde-complete.json',complet.texte);
  assert.match(q3,/Les vols de la sauvegarde seront chargés\. Les mois passés de la sauvegarde seront chargés\./);
  assert.deepEqual(await entrees(page),avant,'restaurée ailleurs : les mêmes calages gardés, les mêmes mois appris, les mêmes vols');
  assert.equal(await notifs(page),'');
  await nav.aller(page,'u-sauvegarde');
  assert.equal(horsDate((await telecharger(page,'#sauvegarde-export')).texte),horsDate(complet.texte),'réexportée : le même fichier, hors la date');

  /* ---- 4. les restaurations « sans » --------------------------------------------------------------------------------- */
  // Sans vols ni mois appris : les deux restent, une phrase les dit ensemble, dans la question puis dans la notification.
  const q4=await restaurer('ory-sauvegarde-sans-vols.json',sansVols.texte);
  assert.match(q4,LES_DEUX_GARDES);
  assert.deepEqual(await entrees(page),avant,'les vols et les mois appris du navigateur restent ; les calages sont ceux du fichier');
  const n4=await notifs(page);
  assert.match(n4,LES_DEUX_GARDES,'la même notification le dit, en une phrase');
  assert.doesNotMatch(n4,/ne contient pas de vols/,'une seule phrase, pas deux');
  await page.reload();await pret(page);
  assert.equal(await notifs(page),'','une fois');
  // Avec des vols, sans mois appris : les vols sont remplacés, les mois appris restent.
  const {[MOIS]:_m,...sansMois}=lu.contenu;
  const q4b=await restaurer('ory-sauvegarde-sans-mois.json',JSON.stringify({...lu,contenu:sansMois},null,2));
  assert.match(q4b,/Les vols chargés seront remplacés par ceux de la sauvegarde\. Cette sauvegarde ne contient pas de mois passés\s: les mois passés sont gardés\./);
  assert.deepEqual(await entrees(page),avant);
  assert.match(await notifs(page),MOIS_GARDES);
  // Sans calages gardés (une sauvegarde d'avant) : ceux du navigateur s'en vont ; les vols et les mois appris restent.
  const q4c=await restaurer('ory-sauvegarde-avant.json',DAVANT);
  assert.match(q4c,CALAGES_RETIRES,'la question le dit');
  assert.match(q4c,LES_DEUX_GARDES);
  assert.deepEqual(await entrees(page),{...avant,[CALAGES]:null},'les calages gardés sont retirés ; le reste demeure');
  // Restaurée sans calages dans un navigateur qui n'en a pas : rien n'en est dit.
  const q4d=await restaurer('ory-sauvegarde-avant.json',DAVANT);
  assert.doesNotMatch(q4d,/calages gardés/);

  /* ---- 5. une entrée des mois appris fausse : refusée, rien n'est remplacé ------------------------------------------------ */
  await restaurer('ory-sauvegarde-complete.json',complet.texte);
  const refus=async(change,attendu,quoi)=>{
    const s=JSON.parse(complet.texte);change(s.contenu);
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles({name:'fausse.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
    await page.waitForFunction(()=>document.getElementById('sauvegarde-etat').classList.contains('error'));
    assert.match(await page.locator('#sauvegarde-etat').innerText(),attendu,quoi);
    assert.equal(await page.locator('dialog.question[open]').count(),0,quoi+' : aucune question');
    await page.locator('#sauvegarde-etat').evaluate(e=>{e.classList.remove('error');e.textContent='';});
  };
  await refus(c=>{c[MOIS].version=2;c['ory-graphes-v1']={autre:true};},/^Restauration refusée : mois passés : version 2 inconnue \(1 attendue\)\. Rien n’a été remplacé\.$/,'une version inconnue');
  await refus(c=>{c[MOIS].mois[0].heures.noms=['Un nom'];},/^Restauration refusée : mois passés : 2031-01, heures : champ inconnu « noms »\./,'un champ en trop');
  await refus(c=>{c[CALAGES].calages[0].nom='';},/^Restauration refusée : calages gardés : calage 1 : un nom de 1 à 80 caractères est attendu\./,'un calage abîmé');
  assert.deepEqual(await entrees(page),avant,'après les refus : rien n’a bougé');
  assert.notDeepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ory-graphes-v1')||'null')),{autre:true},'aucune partie du fichier refusé n’est écrite');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  await ctx.close();
  console.log('OK calage-sauvegarde : une sauvegarde d’avant s’exporte par les deux boutons à l’octet près, hors la date ; « Tout sauvegarder » porte les calages gardés (parmi les parties) et les mois appris (à la fin, un mois par ligne), « Exporter sans les vols » laisse de côté les vols et les mois appris et garde les calages, la page de secours rend les mêmes entrées ; restaurée ailleurs : les mêmes entrées, le même fichier réexporté ; sans mois appris, ceux du navigateur restent et une phrase le dit, avec ou sans vols ; sans calages gardés, ceux du navigateur s’en vont et la question le dit ; une entrée fausse refuse le fichier sans rien écrire');
 }catch(e){console.error(e);process.exitCode=1;}finally{fs.rmSync(dossier,{recursive:true,force:true});await browser.close();}
})();
