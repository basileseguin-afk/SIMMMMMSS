/* Retouche 50b.1 (h) — un calage qui vient d'être gardé est « à jour », sur une unité qui a ses propres règles d'import (un
 * statut exclu, un code exclu, une production fictive gardée : tests/calage-17-fictif.cjs, `sauvegardeAvecRegles`), à
 * 1 366 × 768 :
 *   1. le calage appris et gardé est « à jour » dans la page « Calage », dans « Période » et dans « Contrôles », avant et
 *      après une actualisation ;
 *   2. une règle d'import changée : il est « à refaire : les règles d'import ont changé », partout ; la règle remise, il
 *      redevient « à jour » ;
 *   3. l'outil en ligne de commande (outils/apprendre-calage.cjs), sur la sauvegarde de la page et le même classeur, rend
 *      la signature de la page, partie par partie ;
 *   4. un calage gardé avant la retouche (celui de l'outil, que le code d'avant gardait tel quel : sa signature a toujours
 *      été faite aux règles de l'unité) est « à jour » s'il n'a rien d'autre à refaire.
 * Tout est inventé : unité, vols, règles, rôles, heures. Aucune capture d'écran. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const nav=require('./nav.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js');
const F=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const OUTIL=path.resolve(__dirname,'../outils/apprendre-calage.cjs');
const B='#rg-calage',C='#mu-pas',CLE_CALAGES='ory-calages-v1';
const net=s=>String(s||'').replace(/\s+/g,' ').trim();

/** Le classeur fictif : les vols de l'unité fictive (trois mois) et des heures qui suivent son travail simulé. */
function classeur(dossier){
  const pret=CO.preparerSauvegarde(F.sauvegarde(),F.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;
  const f=path.join(dossier,'classeur-fictif.xlsx');
  fs.writeFileSync(f,Buffer.from(T.ecrireClasseur([{nom:'Vols',lignes:T.lireCsv(F.volsCsv())},{nom:'Heures',lignes:AF.heuresDuBilan(bilan)}])));
  return f;
}

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-regles-'));
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  page.on('pageerror',e=>erreurs.push(e.message));
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  const lire=cle=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),cle);

  // L'unité fictive et ses règles d'import (une sauvegarde restaurée), puis ses groupes de rôles.
  await page.goto(URL_V1);await nav.pret(page);
  await page.evaluate(()=>localStorage.clear());await nav.recharger(page);
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(F.sauvegardeAvecRegles())));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await nav.pret(page);
  await page.evaluate(c=>localStorage.setItem('ory-calage-v1',JSON.stringify({correspondance:c,decisions:{}})),AF.CORRESPONDANCE);
  await nav.recharger(page);
  // Le programme daté de l'unité fictive : « Période » se montre au menu.
  await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier('vols-dates.csv',F.volsCsv()));
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');
  const regles=await lire('ory-import-winrest-v1');
  assert.deepEqual(regles.regles.icaoExclus,['ZZT'],'l’unité a ses règles d’import');

  // Le classeur ajouté, un calage appris jusqu'au bout et gardé : il est utilisé.
  const xlsx=classeur(dossier);
  await nav.aller(page,'rg-calage');
  await page.locator(B+' [data-ca-action="ajouter"]').click();
  await page.locator('#ca-fichier').setInputFiles(xlsx);
  await page.waitForSelector(B+' [data-ca-action="ajouter-mois"]');
  await page.locator(B+' [data-ca-action="ajouter-mois"]').click();
  await page.waitForSelector(B+' tr[data-ca-mois="2026-11"]');
  await page.locator(B+' [data-ca-action="nouveau"]').click();
  await page.waitForSelector(B+' [data-ca-action="garder"]',{timeout:180000});
  await page.locator(B+' [data-ca-action="garder"]').click();
  const gardes=await lire(CLE_CALAGES),calage=gardes.calages[0];
  assert.equal(gardes.utilise,calage.id,'le calage gardé est utilisé');

  /**
   * Ce que disent du calage la page « Calage » (sa rangée, son panneau, `refaire`), « Période » (sa ligne) et « Contrôles »
   * (le point « à refaire »).
   */
  const etat=async id=>{
    await nav.aller(page,'rg-calage');
    await page.evaluate(i=>Sim.calagePage.allerA('calage:'+i),id);
    await page.waitForSelector(B+' tr[data-ca-calage="'+id+'"]');
    const rangee=net(await page.locator(B+' tr[data-ca-calage="'+id+'"]').innerText());
    const panneau=await page.locator(B+' .ca-refaire').count()?net(await page.locator(B+' .ca-refaire').innerText()):null;
    const refaire=await page.evaluate(i=>Sim.calagePage.refaire(Sim.calagePage.calages().entree.calages.find(c=>c.id===i)).texte,id);
    await nav.aller(page,'j-periode');
    const periode=await page.locator('#pv-periode [data-pv-calage]').getAttribute('data-pv-calage');
    await nav.aller(page,'mu-pas');await page.waitForTimeout(200);
    // Évolution 43 (b) : le constat à l'écran ; ce qui a changé, dans le panneau du point (son « ? »).
    const controles=await page.evaluate(C=>[...document.querySelectorAll(C+' .ct-point')].filter(li=>li.querySelector('[data-ct-page="rg-calage"]'))
      .map(li=>{Sim.unite.ouvrirPanneau(li.dataset.ctCle);
        const detail=[...document.querySelectorAll('#ct-panneau .ct-objet-texte')].map(e=>e.textContent.trim()).join(' | ');Sim.unite.fermerPanneau(false);
        return {niveau:li.closest('[data-ct-niveau]').dataset.ctNiveau,titre:li.querySelector('.ct-corps>b').textContent.trim(),detail};})
      .filter(p=>/à refaire/.test(p.titre)),C);
    return {rangee,panneau,refaire,periode,controles};
  };
  const aJour=(e,quand)=>{
    assert.equal(e.refaire,'à jour',quand+' : la page le dit à jour');
    assert.doesNotMatch(e.rangee,/à refaire/,quand+' : sa rangée ('+e.rangee+')');
    assert.equal(e.panneau,null,quand+' : son panneau ne dit rien à refaire');
    assert.equal(e.periode,'utilise',quand+' : « Période » le lit, à jour');
    assert.deepEqual(e.controles,[],quand+' : « Contrôles » n’a rien à corriger pour lui');
  };

  /* ==== 1. gardé : à jour partout, avant et après une actualisation ==== */
  aJour(await etat(calage.id),'gardé');
  await nav.recharger(page);
  aJour(await etat(calage.id),'après une actualisation');

  /* ==== 2. une règle d'import changée : à refaire ; remise : à jour ==== */
  /** Les ICAO exclus, changés dans leur panneau de « Programme des vols », comme à la main. */
  const changer=async valeur=>{
    await nav.aller(page,'v-programme');
    const section=page.locator('#winrest-regles');
    // Les règles s'ouvrent dans un panneau à côté de la page, par leur bouton (prompt 45b e).
    if(await section.isHidden())await page.locator('#vp-regles-btn').click();
    const champ='#winrest-regles [data-wr-liste=icaoExclus]';
    await page.fill(champ,valeur);await page.dispatchEvent(champ,'change');await page.waitForTimeout(150);
  };
  await changer('ZZT\nZZU');
  assert.deepEqual((await lire('ory-import-winrest-v1')).regles.icaoExclus,['ZZT','ZZU'],'la règle est changée');
  const apres=await etat(calage.id);
  assert.equal(apres.refaire,'à refaire : les règles d’import ont changé');
  assert.match(apres.rangee,/à refaire/);
  assert.equal(apres.panneau,'À refaire : les règles d’import ont changé.');
  assert.equal(apres.periode,'a-refaire');
  const aRefaire='Le calage utilisé, « '+calage.nom+' », est à refaire.';
  assert.deepEqual(apres.controles,[{niveau:'corriger',titre:aRefaire,detail:aRefaire+' Les règles d’import ont changé.'}]);
  await changer('ZZT');
  assert.deepEqual(await lire('ory-import-winrest-v1'),regles,'la règle est remise : les règles d’avant');
  aJour(await etat(calage.id),'la règle remise');

  /* ==== 3. l'outil en ligne de commande : la signature de la page ==== */
  // « Tout sauvegarder », et le même classeur, lu au même instant que dans la page (le nom du fichier et l'instant de sa
  // lecture font partie de ses mois) : l'instant de la lecture est fixé dans l'outil par un module chargé avant lui.
  await nav.aller(page,'u-sauvegarde');
  const [telechargement]=await Promise.all([page.waitForEvent('download'),page.locator('#sauvegarde-export').click()]);
  const cheminSauvegarde=path.join(dossier,'sauvegarde-page.json');await telechargement.saveAs(cheminSauvegarde);
  assert.ok(JSON.parse(fs.readFileSync(cheminSauvegarde,'utf8')).contenu['ory-import-winrest-v1'],'« Tout sauvegarder » : les règles de l’unité');
  const mois=await lire('ory-apprentissage-v1'),importeLe=mois.mois[0].heures.importeLe;
  assert.ok(mois.mois.every(m=>m.heures.importeLe===importeLe&&m.heures.fichier==='classeur-fictif.xlsx'));
  const horloge=fichier('horloge.cjs','const Vraie=Date,T=process.env.ORY_INSTANT;global.Date=class extends Vraie{constructor(...a){super(...(a.length?a:[T]));}static now(){return Vraie.parse(T);}};\n');
  const sortie=execFileSync(process.execPath,['-r',horloge,OUTIL,cheminSauvegarde,xlsx],
    {env:{...process.env,ORY_INSTANT:importeLe},stdio:['ignore','pipe','ignore'],maxBuffer:64*1024*1024}).toString();
  const outil=JSON.parse(sortie).calage;
  const signaturePage=await page.evaluate(i=>Sim.calagePage.signatureDe(Sim.calagePage.calages().entree.calages.find(c=>c.id===i).mois),calage.id);
  assert.deepEqual(outil.signature,signaturePage,'l’outil et la page : la même signature, partie par partie');
  assert.deepEqual(outil.signature,calage.signature,'celle du calage gardé dans la page');
  assert.deepEqual(outil.politique.lignes.map(l=>l.nom),calage.politique.lignes.map(l=>l.nom),'les mêmes groupes');

  /* ==== 4. un calage gardé avant la retouche : à jour, s'il n'a rien d'autre à refaire ==== */
  // Le code d'avant gardait le calage de l'apprentissage tel quel, sa signature faite aux règles de l'unité ; c'est la page
  // qui comparait aux règles par défaut. Gardé tel quel, avec une autre date et un autre nom, il est à jour.
  const avant={...outil,id:'c'+'0123abcd',nom:'Gardé avant la retouche',date:'2026-12-01T08:00:00.000Z'};
  await page.evaluate(([k,c])=>{const e=JSON.parse(localStorage.getItem(k));e.calages.push(c);e.utilise=c.id;localStorage.setItem(k,JSON.stringify(e));},[CLE_CALAGES,avant]);
  await nav.recharger(page);
  aJour(await etat(avant.id),'un calage gardé avant la retouche');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('calage-regles-browser : ok — sur une unité qui a ses règles d’import, le calage gardé est « à jour » dans la page, « Période » et « Contrôles », avant et après une actualisation ; « à refaire : les règles d’import ont changé » quand une règle change, « à jour » quand elle est remise ; l’outil en ligne de commande rend la signature de la page ; un calage gardé avant la retouche est à jour');
 }catch(e){console.error(e);process.exitCode=1;}
 finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})();
