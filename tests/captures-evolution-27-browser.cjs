/* Évolution 27 (e) — les captures de contrôle de ce que compte le calcul, sur l'unité fictive (tests/plan-rejoue-fictif.cjs,
 * tests/depart-par-compagnie-fictif.cjs), aux deux tailles (1 366 × 768 et 1 920 × 1 080) et dans les deux thèmes :
 *   — la Synthèse d'un jour avec une commande fixe (CANTINE, que le handling charge) : les vols seuls, les commandes de
 *     la compagnie fixe parmi les « Commandes sans avion » ;
 *   — le panneau de la compagnie fixe, ses deux cases « Part en camion » (décochée ici) et « Revient à la plonge » ;
 *   — « Commandes » sur une unité sans liste et le programme d'exemple, puis le panneau d'une compagnie. Depuis la
 *     retouche 42.1 (g), le message « Importez d'abord votre programme » n'y est plus : « + Ajouter une compagnie » et
 *     chaque geste du panneau sont là (la liste se fait sur les réglages).
 * Chaque capture est vérifiée : sa taille, le thème (le fond de la page et celui du menu), ce qu'elle doit montrer, la
 * fenêtre qui ne défile pas, aucun texte sous 13 px (12 px à l'écran dans un dessin).
 * Les captures sont gardées hors du dépôt : dans $ORY_CAPTURES s'il est donné, sinon dans un dossier temporaire, dit à la
 * fin. Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),H=require('./depart-par-compagnie-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;

const dossier=process.env.ORY_CAPTURES?path.resolve(process.env.ORY_CAPTURES):fs.mkdtempSync(path.join(os.tmpdir(),'ory-captures-e27-'));
fs.mkdirSync(dossier,{recursive:true});
/** Le visuel de chaque thème : le fond de la page, celui du menu. */
const THEMES={clair:{fond:'rgb(251, 248, 246)',menu:'rgb(46, 15, 26)'},sombre:{fond:'rgb(22, 17, 19)',menu:'rgb(30, 23, 25)'}};
const TAILLES=[[1366,768],[1920,1080]];
const VUES=4;
const CSV=F.volsDatesCsv(2,'2031-03-03');
/** L'unité fictive avec CANTINE, une compagnie « Fixe, sans vol » ; l'équipe de l'armement prépare aussi sa case (un départ
 *  fixe a son armement, évolution 27 a) : une journée sans commande que personne ne prépare. */
const SAUVEGARDE=H.cantine({},st=>st.ateliers.find(a=>a.id==='ar').lots.push(['CANTINE/@ARM']));
const M='#mu-commandes';
/** La largeur et la hauteur d'un PNG, lues dans son en-tête (IHDR). */
const taillePng=f=>{const b=fs.readFileSync(f);assert.equal(b.toString('latin1',1,4),'PNG',f);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
/** Dans la page : les textes sous la taille (13 px ; 12 px à l'écran dans un dessin), la fenêtre qui défile, le thème. */
const LIRE=()=>{
  const petits=[],vus=new Set(),marche=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n=marche.nextNode();n;n=marche.nextNode()){
    const e=n.parentElement;if(!n.textContent.trim()||!e||vus.has(e))continue;vus.add(e);
    if(e.closest('script,style,option,title,desc,[hidden],.sr-only,dialog:not([open])')||!e.getClientRects().length)continue;
    if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true,contentVisibilityAuto:true}))continue;
    const dessin=e.closest('svg');let t=parseFloat(getComputedStyle(e).fontSize);
    if(dessin){const m=(e.getScreenCTM&&e.getScreenCTM())||dessin.getScreenCTM();if(m)t*=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c));}
    if(t>=1&&t<(dessin?12:13)-0.05)petits.push(e.tagName.toLowerCase()+'.'+(e.className.baseVal??e.className)+' '+Math.round(t*10)/10+' px « '+n.textContent.trim().slice(0,24)+' »');
  }
  const menu=document.querySelector('body>.barre'),defile=document.querySelector('.barre-defile');
  return {petits,fenetre:[document.scrollingElement.scrollHeight-innerHeight,document.scrollingElement.scrollWidth-innerWidth],
    menuDeborde:defile?defile.scrollHeight-defile.clientHeight:0,
    fond:getComputedStyle(document.body).backgroundColor,menu:menu?getComputedStyle(menu).backgroundColor:null,sombre:document.documentElement.dataset.theme==='sombre'};
};
/** Un élément se voit en entier dans la fenêtre. */
const A_L_ECRAN=sel=>{const e=typeof sel==='string'?document.querySelector(sel):sel;if(!e)return null;const r=e.getBoundingClientRect();
  return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1;};
const texte=s=>String(s||'').replace(/\s+/g,' ').trim();

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const faites=[];
 try{
  for(const [largeur,hauteur] of TAILLES)for(const theme of Object.keys(THEMES)){
   const V=largeur+' × '+hauteur+', thème '+theme+' : ';
   const ctx=await browser.newContext({viewport:{width:largeur,height:hauteur},reducedMotion:'reduce'});await VolsExemple.charger(ctx);
   const page=await ctx.newPage(),erreurs=[];
   page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
   const attendre=(ms=300)=>page.waitForTimeout(ms);
   let rang=0,site=null;
   /** Le thème, posé comme le fait son bouton (une préférence du navigateur : une restauration l'efface). */
   const poserTheme=async()=>{if(theme==='sombre'){await page.evaluate(()=>{localStorage.setItem('ory-ui-theme','sombre');document.documentElement.dataset.theme='sombre';});await attendre();}};
   /** Une capture, vérifiée. */
   const capturer=async nom=>{
     await page.evaluate(()=>document.querySelectorAll('.notif .notif-fermer').forEach(b=>b.click()));
     await page.waitForFunction(()=>!document.querySelector('.notifs .notif'));
     const m=await page.evaluate(LIRE);
     assert.equal(m.sombre,theme==='sombre',V+nom+' : le thème');
     assert.equal(m.fond,THEMES[theme].fond,V+nom+' : le fond de la page');
     assert.equal(m.menu,THEMES[theme].menu,V+nom+' : le fond du menu');
     assert.deepEqual(m.fenetre,[0,0],V+nom+' : la fenêtre ne défile pas');
     assert.ok(m.menuDeborde<=0,V+nom+' : le menu ne défile pas ('+m.menuDeborde+' px de trop)');
     assert.deepEqual(m.petits,[],V+nom+' : aucun texte sous 13 px (12 px à l’écran dans un dessin)');
     const f=path.join(dossier,'e27-'+largeur+'-'+theme+'-'+String(++rang).padStart(2,'0')+'-'+nom+'.png');await page.screenshot({path:f});
     assert.deepEqual(taillePng(f),[largeur,hauteur],V+nom+' : la taille de la capture');
     assert.ok(fs.statSync(f).size>15000,V+nom+' : une capture qui montre quelque chose');faites.push(f);};
   try{
    /* ---- 1. la Synthèse d'un jour avec une commande fixe ---------------------------------------------------------------- */
    site=await F.charger(page,nav,URL_V1,{sauvegarde:SAUVEGARDE,csv:CSV,pageId:'j-chiffres'});
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.ateliers.resultat.ok);
    await poserTheme();await nav.aller(page,'j-chiffres');await attendre(500);
    await nav.toutLeDetail(page);   // (évolution 29 a : les cartes et les comptes, dans « Tout le détail »)
    const r=await page.evaluate(()=>{const R=Sim.ateliers.resultat,v=R.vols.filter(x=>x.id!=='CANTINE-FIXE');
      return {n:v.length,aHeure:v.filter(x=>x.aHeure).length,fixe:R.vols.some(x=>x.id==='CANTINE-FIXE'),cantine:R.classes.filter(c=>c.cie==='CANTINE').length};});
    assert.equal(r.fixe,true,V+'le handling charge le départ fixe');
    assert.equal(r.cantine,2,V+'CANTINE : sa commande et sa case d’armement');
    assert.equal(await page.locator('#bilan-journee .bilan-probleme').count(),0,V+'aucune commande que personne ne prépare');
    const synthese=texte(await page.locator('#bilan-journee .sy-cartes').innerText());
    assert.ok(synthese.includes('Vols chargés à l’heure '+r.aHeure+' sur '+r.n),V+'les vols seuls : '+synthese);
    assert.match(synthese,new RegExp('Commandes sans avion '+r.cantine+'\\b'),V+'les commandes de CANTINE parmi les commandes sans avion');
    // Les comptes, au bas de « Ce qui part en retard » : la zone des cartes défile jusqu'à eux.
    await page.evaluate(()=>document.querySelector('#bilan-journee .sy-cartes dl').scrollIntoView({block:'end'}));await attendre(300);
    assert.equal(await page.evaluate(A_L_ECRAN,'#bilan-journee .sy-cartes dl'),true,V+'les comptes se voient en entier');
    await capturer('synthese-commande-fixe');

    /* ---- 2. le panneau de la compagnie fixe : « Part en camion » décochée, « Revient à la plonge » cochée ---------------- */
    await nav.aller(page,'mu-commandes');await attendre(300);
    await page.locator(`${M} [data-co-ouvrir="CANTINE"]`).click();await attendre(300);
    await page.locator(`${M} [data-co-depart="camion"]`).click();await attendre(800);
    // La case décochée s'écrit dans `sansChargement` (évolution 28 c).
    assert.deepEqual(await page.evaluate(()=>Sim.ateliers.sansChargement()),['CANTINE'],V+'la case décochée s’écrit');
    assert.deepEqual(await page.locator(`${M} [data-co-depart]`).evaluateAll(xs=>xs.map(x=>[x.closest('label').textContent.trim(),x.checked])),
      [['Part en camion',false],['Revient à la plonge',true]],V+'les deux cases');
    await page.locator(`${M} fieldset.co-depart`).scrollIntoViewIfNeeded();await attendre(200);
    assert.equal(await page.evaluate(A_L_ECRAN,`${M} fieldset.co-depart`),true,V+'les deux cases se voient en entier');
    await capturer('commandes-panneau-fixe-deux-cases');
    site.effacer();site=null;

    /* ---- 3. « Commandes » sur une unité sans liste et le programme d'exemple : « + Ajouter une compagnie » (retouche 42.1 g) */
    await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'mu-commandes');
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);
    await poserTheme();await nav.aller(page,'mu-commandes');await attendre(400);
    assert.match(await page.evaluate(()=>document.getElementById('source-label').textContent),/^Vols d’exemple/,V+'le programme d’exemple');
    assert.equal(await page.locator(`${M} [data-co-action="ouvrir-ajout"]`).count(),1,V+'« + Ajouter une compagnie »');
    assert.equal(await page.locator(`${M} .co-attente`).count(),0,V+'aucun message n’attend l’import');
    assert.equal(await page.evaluate(A_L_ECRAN,`${M} [data-co-action="ouvrir-ajout"]`),true,V+'le bouton se voit en entier');
    await capturer('commandes-sans-liste-programme-exemple');

    /* ---- 4. le panneau d'une compagnie : ses gestes (retouche 42.1 g), sa couleur, « Fermer » ------------------------------ */
    // Une compagnie de l'unité fictive (NORD), pas une du programme d'exemple.
    await page.locator(`${M} [data-co-ouvrir="NORD"]`).click();await attendre(400);
    assert.equal(texte(await page.locator(`${M} .co-panneau[data-co-panneau="compagnie"]`).innerText()).startsWith('NORD'),true,V+'le panneau de NORD');
    for(const geste of ['[data-co-champ="renommer"]','[data-co-classe]','[data-co-champ="type-cie"]','[data-co-action="retirer"]'])
      assert.ok(await page.locator(`${M} .co-panneau ${geste}`).count()>=1,V+'le panneau : '+geste);
    assert.equal(await page.locator(`${M} .co-attente`).count(),0,V+'aucun message');
    assert.equal(await page.evaluate(A_L_ECRAN,`${M} .co-panneau[data-co-panneau="compagnie"]`),true,V+'le panneau se voit en entier');
    await capturer('commandes-sans-liste-panneau-compagnie');

    assert.equal(rang,VUES,V+rang+' captures');
    assert.deepEqual(erreurs,[],V+'aucune erreur de page : '+erreurs.join(' | '));
   }finally{if(site)site.effacer();await ctx.close();}
  }
  assert.equal(faites.length,VUES*4,VUES+' vues, deux tailles, deux thèmes');
  console.log('OK captures de l’évolution 27 : '+faites.length+' captures dans '+dossier+' — '+VUES+' vues (la Synthèse d’un jour avec une commande fixe ; le panneau de la compagnie fixe et ses deux cases ; « Commandes » sur une unité sans liste et le programme d’exemple, la liste puis le panneau d’une compagnie), à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : le thème, la fenêtre et le menu qui ne défilent pas, aucun texte sous 13 px');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
