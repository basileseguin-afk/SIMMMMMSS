/* Évolution 30 (d) — ce que l'outil dit des vols (sim.js, vols-page.js, visuel.css), sur l'unité fictive, à 1 366 × 768.
 *   1. Un navigateur neuf : la barre du haut dit « aucun vol », à côté de l'état de sauvegarde ; un clic, depuis l'accueil,
 *      mène à « Programme des vols ».
 *   2. « Charger des vols d'exemple » : « vols d’exemple », encore après une actualisation ; l'infobulle dit la phrase entière.
 *   3. L'unité fictive restaurée, sans vols : « Sauvegardé », « aucun vol ». Un import : « vols importés le JJ/MM », la date
 *      du jour ; l'état de sauvegarde passe à « Non sauvegardé » ; l'export le rend « Sauvegardé » ; le mot reste après
 *      une actualisation ; un clic, depuis une page de « Lire », mène à « Programme des vols ».
 *   4. Changer de jour ou ouvrir des pages n'est pas un changement à sauvegarder ; « Retirer les vols » en est un : « aucun
 *      vol », « Non sauvegardé » ; ↶ rend les vols et leur mot.
 *   5. « Exporter sans les vols », avec des vols chargés et non sauvegardés, ne dit pas « Sauvegardé ».
 *   6. Le mot : 13 px au moins, 24 px de haut au moins, 4,5:1 dans les deux thèmes, dans ses trois états ; à 1 100 px de
 *      large, seule la date se retire, la barre ne déborde pas, la fenêtre ne défile pas.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const OPTIONS={headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})};
const CSV=F.volsDatesCsv(3,'2031-03-03');
const HEURE='\\d\\d:\\d\\d';
const lum=c=>{const [r,g,b]=(c.match(/[\d.]+/g)||[]).slice(0,3).map(Number).map(v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;});return 0.2126*r+0.7152*g+0.0722*b;};
const contraste=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};

/** Dans la page : ce que la barre du haut dit des vols et de la sauvegarde, et où l'on est. */
const DIT=()=>{const b=document.getElementById('vols-origine'),s=document.getElementById('etat-sauvegarde'),e=OrlyEtatSauvegarde.lireEtat();
  const deux=x=>String(x).padStart(2,'0'),n=new Date();
  return {etat:b.dataset.etat,texte:b.textContent,lu:b.innerText,titre:b.title,vers:b.dataset.page,sorte:b.tagName+'/'+b.type,
    sauve:s.dataset.etat,sauveTexte:s.textContent,reste:e.reste,n:Sim.dataCourante.length,
    ici:document.body.dataset.sous||document.body.dataset.vue,jour:deux(n.getDate())+'/'+deux(n.getMonth()+1)};};
/** Dans la page : l'allure du mot, et sa place dans la barre. */
const ALLURE=()=>{const b=document.getElementById('vols-origine'),s=document.getElementById('etat-sauvegarde'),c=getComputedStyle(b),r=b.getBoundingClientRect(),
  haut=document.querySelector('header.haut'),h=haut.getBoundingClientRect(),rs=s.getBoundingClientRect(),q=b.querySelector('.vols-origine-quand');
  return {texte:c.color,poids:+c.fontWeight,taille:parseFloat(c.fontSize),hauteur:Math.round(r.height),fond:getComputedStyle(haut).backgroundColor,lu:b.innerText,
    quand:q?getComputedStyle(q).display:'absent',defile:document.documentElement.scrollWidth>innerWidth,deborde:haut.scrollWidth>haut.clientWidth,
    dansLaBarre:r.left>=h.left&&r.right<=h.right,aCote:Math.round(r.left-rs.right),memeLigne:Math.abs((r.top+r.bottom)/2-(rs.top+rs.bottom)/2)<=1,
    uneLigne:r.height<=30,point:!!b.querySelector('[class*=point]')};};

(async()=>{
 const browser=await chromium.launch(OPTIONS);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-vols-origine-'));
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();
  page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const pret=async()=>{await nav.pret(page);await page.waitForFunction(()=>window.OrlyEtatSauvegarde&&window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&document.getElementById('vols-origine').title);};
  const dit=()=>page.evaluate(DIT);
  const telecharger=async sel=>{const [d]=await Promise.all([page.waitForEvent('download'),page.locator(sel).click()]);
    const f=path.join(dossier,Date.now()+'-'+d.suggestedFilename());await d.saveAs(f);return {nom:d.suggestedFilename(),texte:fs.readFileSync(f,'utf8')};};
  const allure={};

  /* ---- 1. Un navigateur neuf : « aucun vol » ; le clic mène à « Programme des vols » ------------------------------------ */
  await page.goto(URL_V1);await pret();
  let d=await dit();
  assert.deepEqual([d.etat,d.texte,d.n,d.vers,d.sorte],['aucun','aucun vol',0,'v-programme','BUTTON/button'],'un navigateur neuf : « aucun vol » — '+JSON.stringify(d));
  assert.equal(d.titre,'Aucun vol n’est chargé : importez votre programme. Ouvrir « Programme des vols ».','l’infobulle dit quoi faire');
  assert.equal(d.ici,'accueil','la page s’ouvre sur l’accueil');
  allure.aucun=await page.evaluate(ALLURE);
  assert.ok(allure.aucun.aCote>=0&&allure.aucun.aCote<=16&&allure.aucun.memeLigne,'le mot est à côté de l’état de sauvegarde, sur sa ligne — '+JSON.stringify(allure.aucun));
  await page.locator('#vols-origine').click();
  await page.waitForFunction(()=>document.body.dataset.sous==='v-programme');
  assert.equal(await page.locator('#tete-titre').textContent(),'Programme des vols','depuis l’accueil, le clic mène à « Programme des vols »');

  /* ---- 2. Les vols d'exemple se disent ----------------------------------------------------------------------------------- */
  await page.locator('#vols-exemple').click();
  await page.waitForFunction(()=>Sim.dataCourante.length>0);
  d=await dit();
  assert.deepEqual([d.etat,d.texte],['exemple','vols d’exemple'],'chargés sur demande : « vols d’exemple » — '+JSON.stringify(d));
  assert.match(d.titre,new RegExp('^'+d.n+' vols d’exemple, chargés le '+d.jour+' à '+HEURE+'\\. Ouvrir « Programme des vols »\\.$'),'l’infobulle dit la phrase de « Programme des vols » : '+d.titre);
  await page.reload();await pret();
  d=await dit();assert.deepEqual([d.etat,d.texte],['exemple','vols d’exemple'],'après une actualisation : toujours « vols d’exemple »');
  allure.exemple=await page.evaluate(ALLURE);

  /* ---- 3. Un import : « vols importés le JJ/MM » ; « Non sauvegardé », puis « Sauvegardé » après l'export ------------ */
  await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive(),'j-chiffres');await pret();
  d=await dit();
  assert.deepEqual([d.etat,d.texte,d.n],['aucun','aucun vol',0],'l’unité restaurée, sans vols : « aucun vol »');
  assert.match(d.sauveTexte,new RegExp('^Sauvegardé à '+HEURE+'$'),'restaurée : '+d.sauveTexte);
  assert.deepEqual([d.sauve,d.reste],['sauvegarde',false]);
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  await F.importerVols(page,nav,fichier,'vols-fictifs.csv',CSV);
  d=await dit();
  assert.deepEqual([d.etat,d.texte,d.n>0],['importe','vols importés le '+d.jour,true],'après un import : « vols importés le », la date du jour — '+JSON.stringify(d));
  assert.match(d.titre,new RegExp('^66 vols, du 03/03 au 05/03, importés le '+d.jour+' à '+HEURE+'\\. Ouvrir « Programme des vols »\\.$'),d.titre);
  assert.match(d.sauveTexte,new RegExp('^Non sauvegardé depuis '+HEURE+'$'),'un import est un changement à sauvegarder : '+d.sauveTexte);
  assert.deepEqual([d.sauve,d.reste],['non-sauvegarde',true]);
  allure.importe=await page.evaluate(ALLURE);
  // L'export, par le mot de l'état de sauvegarde : tout est dans le fichier, les vols aussi.
  const complet=await telecharger('#etat-sauvegarde');
  assert.ok('ory-vols-v1' in JSON.parse(complet.texte).contenu,'le fichier porte les vols');
  d=await dit();
  assert.match(d.sauveTexte,new RegExp('^Sauvegardé à '+HEURE+'$'),'après l’export : '+d.sauveTexte);
  assert.deepEqual([d.sauve,d.reste,d.texte],['sauvegarde',false,'vols importés le '+d.jour]);
  await page.reload();await pret();
  d=await dit();
  assert.deepEqual([d.etat,d.texte,d.sauve],['importe','vols importés le '+d.jour,'sauvegarde'],'après une actualisation : le même mot, toujours sauvegardé');
  // Depuis une page de « Lire », le clic mène à « Programme des vols ».
  await nav.aller(page,'j-chiffres');
  await page.locator('#vols-origine').click();
  await page.waitForFunction(()=>document.body.dataset.sous==='v-programme');
  assert.equal(await page.locator('#tete-titre').textContent(),'Programme des vols');

  /* ---- 4. Ce qui compte, ce qui ne compte pas ---------------------------------------------------------------------------- */
  await page.locator('#periode-jour').selectOption({index:1});await page.waitForFunction(()=>Sim.jourVols==='2031-03-04');
  for(const id of ['at-planning','j-chiffres','v-programme'])await nav.aller(page,id);
  d=await dit();assert.deepEqual([d.sauve,d.reste,d.texte],['sauvegarde',false,'vols importés le '+d.jour],'un autre jour, des pages ouvertes : rien à sauvegarder');
  await page.locator('#vols-retirer').click();
  await page.waitForFunction(()=>Sim.dataCourante.length===0);
  d=await dit();
  assert.deepEqual([d.etat,d.texte,d.sauve,d.reste],['aucun','aucun vol','non-sauvegarde',true],'« Retirer les vols » : « aucun vol », et un changement à sauvegarder — '+JSON.stringify(d));
  await page.locator('#btn-annuler').click();
  await page.waitForFunction(()=>Sim.dataCourante.length>0);
  d=await dit();assert.deepEqual([d.etat,d.texte],['importe','vols importés le '+d.jour],'↶ rend les vols, et leur mot');

  /* ---- 5. « Exporter sans les vols », des vols chargés et non sauvegardés : pas « Sauvegardé » ------------------------ */
  await nav.aller(page,'u-sauvegarde');
  const site=await telecharger('#sauvegarde-export-site');
  assert.equal('ory-vols-v1' in JSON.parse(site.texte).contenu,false,'le fichier du site seul ne porte pas les vols');
  d=await dit();assert.deepEqual([d.sauve,d.reste],['non-sauvegarde',true],'les vols ne sont pas dans ce fichier : il reste à sauvegarder');
  await telecharger('#sauvegarde-export');
  d=await dit();assert.deepEqual([d.sauve,d.reste],['sauvegarde',false],'« Tout sauvegarder » : sauvegardé');

  /* ---- 6. L'allure du mot, dans ses trois états et dans les deux thèmes ; la barre étroite ------------------------------ */
  allure.importeFin=await page.evaluate(ALLURE);
  await page.locator('#btn-theme').click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='sombre');
  allure.importeSombre=await page.evaluate(ALLURE);
  await nav.aller(page,'v-programme');await page.locator('#vols-retirer').click();await page.waitForFunction(()=>Sim.dataCourante.length===0);
  allure.aucunSombre=await page.evaluate(ALLURE);
  await page.locator('#vols-exemple').click();await page.waitForFunction(()=>Sim.dataCourante.length>0);
  allure.exempleSombre=await page.evaluate(ALLURE);
  for(const [nom,a] of Object.entries(allure)){
    assert.ok(a.taille>=13,nom+' : le mot fait 13 px au moins ('+a.taille+')');
    assert.ok(a.hauteur>=24,nom+' : la cible fait 24 px de haut au moins ('+a.hauteur+')');
    assert.ok(contraste(a.texte,a.fond)>=4.5,nom+' : 4,5:1 pour le mot ('+contraste(a.texte,a.fond).toFixed(2)+')');
    assert.deepEqual([a.defile,a.deborde,a.dansLaBarre,a.memeLigne,a.uneLigne,a.point],[false,false,true,true,true,false],nom+' : dans la barre, sur une ligne, sans point — '+JSON.stringify(a));
  }
  // (Évolution 46 e : le mot est un lien, à l'encre des liens dans ses trois états ; « aucun vol » se lit plus fort par
  // son poids. Avant, une encre plus pâle pour les deux autres.)
  assert.ok(allure.aucun.poids>allure.exemple.poids,'« aucun vol » se lit plus fort que les deux autres ('+allure.aucun.poids+' contre '+allure.exemple.poids+')');
  assert.equal(allure.importe.texte,allure.exemple.texte);assert.equal(allure.importe.poids,allure.exemple.poids);
  // Une barre étroite : seule la date se retire.
  await page.locator('#btn-theme').click();await page.waitForFunction(()=>document.documentElement.dataset.theme!=='sombre');
  await page.locator('#btn-annuler').click();await page.waitForFunction(()=>Sim.dataCourante.length===0);
  await page.locator('#btn-annuler').click();await page.waitForFunction(()=>Sim.dataCourante.length>0);
  d=await dit();assert.equal(d.etat,'importe','↶ deux fois : les vols importés reviennent');
  assert.equal((await page.evaluate(ALLURE)).quand,'inline','à 1 366 px, la date se lit');
  for(const largeur of [1100,1024]){
    await page.setViewportSize({width:largeur,height:768});await page.waitForTimeout(200);
    for(const id of ['v-programme','j-chiffres','u-sauvegarde']){
      await nav.aller(page,id);
      const a=await page.evaluate(ALLURE);
      assert.deepEqual([a.lu,a.quand,a.defile,a.deborde,a.dansLaBarre,a.uneLigne],['vols importés','none',false,false,true,true],largeur+' px, '+id+' : le mot reste, la date se retire, rien ne déborde — '+JSON.stringify(a));
    }
  }
  d=await dit();assert.match(d.titre,/^66 vols, du 03\/03 au 05\/03, importés le /,'la date reste dans l’infobulle');

  assert.deepEqual(erreurs,[],'aucune erreur de page : '+erreurs.join(' | '));
  await ctx.close();
  console.log('OK vols-origine : la barre du haut dit « aucun vol », « vols d’exemple » ou « vols importés le JJ/MM », à côté de l’état de sauvegarde ; un clic mène à « Programme des vols », depuis l’accueil comme depuis une page de « Lire » ; le mot reste après une actualisation ; un import, un retrait : « Non sauvegardé », puis « Sauvegardé » après l’export complet, pas après l’export du site seul ; changer de jour ne compte pas ; ↶ rend les vols et leur mot ; 13 px, 24 px de haut, 4,5:1 dans les deux thèmes ; à 1 100 et 1 024 px seule la date se retire, rien ne déborde.');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
