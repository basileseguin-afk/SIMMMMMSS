/* Évolution 28 (b) — une compagnie fixe ne regarde plus le programme, dans la page (v1), à 1 366 × 768. Sur l'unité
 * fictive, EST « Fixe, sans vol » (80 en éco et 5 équipages, à 11:00), et le programme fictif, qui porte cinq départs
 * d'EST :
 *   1. l'import : la notification et le compte rendu comptent ses lignes à part (« · 5 lignes de commandes fixes, non
 *      comptées ») ; aucun point « non rattaché » dans « Contrôles », aucun lien vers elle ;
 *   2. « Programme des vols » : ses lignes ne sont pas des départs ; son départ fixe garde sa ligne, « fixe » ; le compte
 *      ne compte ni l'un ni les autres ; le calcul prend la quantité et l'heure fixes ;
 *   3. revenue « Avec des vols » (dans « Commandes »), ses lignes comptent de nouveau, sans réimport.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const FIXE={YC:{quantite:80,jours:[1,2,3,4,5,6,7],heure:'11:00'},CREW:{quantite:5,jours:[1,2,3,4,5,6,7],heure:'11:00'}};
/** L'unité fictive, EST aux commandes fixes. */
function sauvegarde(){
  const s=F.sauvegardeFictive(),e=s.contenu['ory-ateliers-v1'];
  e.compagnies=e.compagnies.map(c=>(c.nom==='EST'?{...c,fixe:FIXE}:c));
  return s;
}

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=ms=>page.waitForTimeout(ms);
  const site=await F.charger(page,nav,URL_V1,{sauvegarde:sauvegarde(),pageId:'v-programme'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.ateliers.resultat.ok);await attendre(300);
  const lignesEst=F.S.args.vols.filter(v=>v.cie==='EST'&&v.sens==='DEP').length,tous=F.S.args.vols.length,departs=F.S.args.vols.filter(v=>v.sens==='DEP').length;
  assert.equal(lignesEst,5,'le programme fictif porte cinq départs d’EST');

  /* 1. L'import : ses lignes, à part. */
  const notif=(await page.locator('#notifs .notif[data-cle="import-rattache"]').innerText()).replace(/\s+/g,' ');
  assert.match(notif,new RegExp('^'+(tous-lignesEst)+' vols rattachés à votre liste · 5 lignes de commandes fixes, non comptées\\.'),'la notification : '+notif);
  assert.equal(await page.evaluate(()=>Sim.problemes.liste.filter(p=>p.importCode).length),0,'aucun point « non rattaché »');
  // Le compte rendu de l'import les dit aussi, sans lien vers « Contrôles », qui n'en dit rien.
  const cr=page.locator('#import-report');
  assert.match((await cr.textContent()).replace(/\s+/g,' '),new RegExp((tous-lignesEst)+' vols rattachés à votre liste · 5 lignes de commandes fixes, non comptées\\.'));
  assert.equal(await cr.locator('[data-page="mu-pas"]').count(),0,'sans lien vers « Contrôles »');

  /* 2. « Programme des vols » : son départ fixe seul, « fixe » ; le calcul, la quantité et l'heure fixes. */
  await nav.aller(page,'v-programme');await attendre(300);
  const rangees=await page.$$eval('#vp-tableau tbody tr',l=>l.map(t=>t.innerText.replace(/\s+/g,' ').trim()));
  const est=rangees.filter(t=>/^EST|^ES3|\bEST\b/.test(t));
  assert.equal(est.length,1,'une seule ligne d’EST : '+JSON.stringify(est));
  assert.match(est[0],/EST-FIXE/);assert.match(est[0],/fixe/);assert.match(est[0],/11:00/);
  assert.equal(rangees.some(t=>/\bES30\d\b/.test(t)),false,'ses lignes du programme ne sont pas des départs');
  assert.equal(await page.locator('#vp-compte').innerText(),(departs-lignesEst)+' départs · 1 départ fixe','le compte ne compte ni ses lignes ni son départ fixe');
  const calcul=await page.evaluate(()=>{const r=Sim.ateliers.resultat;return {yc:r.parClasse['EST/YC'].pax,crew:r.parClasse['EST/CREW'].pax,
    vols:[...new Set(r.lots.filter(l=>(l.classes||[]).some(id=>id.startsWith('EST/'))&&l.depart!=null).map(l=>l.vol+'@'+l.depart))]};});
  assert.deepEqual(calcul,{yc:80,crew:5,vols:['EST-FIXE@660']},'le calcul : 80 et 5, à 11:00');

  /* 3. « Avec des vols » : ses lignes comptent de nouveau, sans réimport. */
  await nav.aller(page,'mu-commandes');await attendre(300);
  await page.locator('#mu-commandes [data-co-ouvrir="EST"]').click();await attendre(200);
  await page.locator('#mu-commandes [data-co-champ="type-cie"][value="vols"]').check();await attendre(600);
  await nav.aller(page,'v-programme');await attendre(300);
  assert.equal(await page.locator('#vp-compte').innerText(),departs+' départs','ses cinq départs reviennent');
  assert.equal(await page.$$eval('#vp-tableau tbody tr',l=>l.filter(t=>/\bES30\d\b/.test(t.innerText)).length),5);
  assert.equal(await page.evaluate(()=>Sim.ateliers.resultat.parClasse['EST/YC'].pax),F.S.args.vols.filter(v=>v.cie==='EST'&&v.sens==='DEP').reduce((k,v)=>k+v.yc,0),'les quantités du programme');

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  await site.effacer();
  console.log('OK fixes-programme : EST « Fixe, sans vol » — la notification compte ses 5 lignes à part, aucune n’est un départ du programme des vols, le calcul prend sa quantité et son heure fixes ; « Avec des vols », ses lignes comptent de nouveau, sans réimport');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
