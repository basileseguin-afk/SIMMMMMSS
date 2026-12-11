/* Évolution 28 (f) — les captures de contrôle de la fiche d'une commande et du récap des temps, sur l'unité fictive
 * (tests/plan-rejoue-fictif.cjs), aux deux tailles (1 366 × 768 et 1 920 × 1 080) et dans les deux thèmes :
 *   — la fiche d'une commande complète (NORD · Business) : chaque étape a son équipe, ses temps, ses fournisseurs ;
 *   — la fiche d'une commande qui a une étape « à compléter » (EST · Économie, sans équipe à la préparation) ;
 *   — la fiche d'une commande fixe (CANTINE · Économie, « Fixe, sans vol ») ;
 *   — « Commandes » un jour où une compagnie ne part pas (EST, le deuxième jour) : ses rangées restent, « aucun vol ce
 *     jour » ;
 *   — le récap des temps, ce même jour : une rangée par commande de la liste, EST avec « aucun vol » ;
 *   — retouche 42.1 (g) : « Contrôles » sur une unité sans liste, le programme d'exemple chargé (« Votre liste des
 *     compagnies n’est pas encore faite : 5 compagnies trouvées dans vos réglages. », « En faire ma liste ») ;
 *   — retouche 42.1 (g) : « Commandes » sur cette unité (« + Ajouter une compagnie », aucun message qui attend l'import,
 *     les seules compagnies de la liste que fera le geste) ;
 *   — retouche 42.1 (h) : la fiche ouverte sur une grande liste fictive (tests/commandes-grande-liste-fictive.cjs) : la
 *     liste garde trois colonnes, rien n'y est coupé.
 * Chaque capture est vérifiée : sa taille, le thème (le fond de la page et celui du menu), ce qu'elle doit montrer, la
 * fenêtre et le menu qui ne défilent pas, aucun texte sous 13 px (12 px à l'écran dans un dessin).
 * Les captures sont gardées hors du dépôt : dans $ORY_CAPTURES s'il est donné, sinon dans un dossier temporaire, dit à la
 * fin. Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs'),G=require('./commandes-grande-liste-fictive.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;

const dossier=process.env.ORY_CAPTURES?path.resolve(process.env.ORY_CAPTURES):fs.mkdtempSync(path.join(os.tmpdir(),'ory-captures-e28-'));
fs.mkdirSync(dossier,{recursive:true});
/** Le visuel de chaque thème : le fond de la page, celui du menu. */
const THEMES={clair:{fond:'rgb(251, 248, 246)',menu:'rgb(46, 15, 26)'},sombre:{fond:'rgb(22, 17, 19)',menu:'rgb(30, 23, 25)'}};
const TAILLES=[[1366,768],[1920,1080]];
const VUES=8;
/** Trois jours de vols fictifs, à partir d'un lundi ; le deuxième, EST ne part pas. */
const JOUR2='2031-03-04';
const CSV=F.volsDatesCsv(3,'2031-03-03').split('\n').filter(l=>!(l.startsWith(JOUR2+',')&&l.split(',')[2]==='EST')).join('\n');
/** L'unité fictive complète ; EST · Économie sans équipe à la préparation (une étape à compléter) ; CANTINE, une compagnie
 *  « Fixe, sans vol » (80 en Économie du lundi au vendredi, à 11:30), que le montage et l'armement préparent. */
const SAUVEGARDE=(()=>{const s=F.sauvegardeComplete(),st=s.contenu['ory-ateliers-v1'];
  const pr=st.ateliers.find(a=>a.id==='pr');pr.lots=pr.lots.filter(l=>!l.includes('EST/YC'));
  st.ateliers.find(a=>a.id==='mo').lots.push(['CANTINE/YC']);
  st.ateliers.find(a=>a.id==='ar').lots.push(['CANTINE/@ARM']);
  st.compagnies=[...st.compagnies,{nom:'CANTINE',classes:['YC'],fixe:{YC:{quantite:80,jours:[1,2,3,4,5],heure:'11:30'}}}];
  return s;})();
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
     const f=path.join(dossier,'e28-'+largeur+'-'+theme+'-'+String(++rang).padStart(2,'0')+'-'+nom+'.png');await page.screenshot({path:f});
     assert.deepEqual(taillePng(f),[largeur,hauteur],V+nom+' : la taille de la capture');
     assert.ok(fs.statSync(f).size>15000,V+nom+' : une capture qui montre quelque chose');faites.push(f);};
   const fiche=page.locator(`${M} .co-fiche`);
   /** La fiche d'une commande : un clic sur sa rangée, dans la liste de « Commandes ». */
   const ouvrir=async id=>{
     await page.locator(`${M} tr[data-co-commande="${id}"] td`).last().click();
     await page.locator(`${M} .cf[data-cf="${id}"]`).waitFor();await attendre(400);
     assert.equal(await page.evaluate(A_L_ECRAN,`${M} .co-fiche .cf-titre`),true,V+id+' : le titre de sa fiche se voit');
   };
   /** Le thème de la capture : une restauration vide le stockage, il se repose après chacune. */
   const poserTheme=async()=>{if(theme==='sombre')await page.evaluate(()=>{localStorage.setItem('ory-ui-theme','sombre');document.documentElement.dataset.theme='sombre';});};
   try{
    site=await F.charger(page,nav,URL_V1,{sauvegarde:SAUVEGARDE,csv:CSV,pageId:'mu-commandes'});
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.ateliers.resultat.ok&&Sim.commandes&&Sim.problemes);
    await poserTheme();
    await nav.aller(page,'mu-commandes');await attendre(400);
    assert.equal(await page.evaluate(()=>Sim.jourVols),'2031-03-03',V+'le premier jour');

    /* ---- 1. la fiche d'une commande complète ----------------------------------------------------------------------------- */
    await ouvrir('NORD/BC');
    assert.match(texte(await fiche.locator('.cf-titre').innerText()),/^NORD Business/,V+'la fiche de NORD · Business');
    assert.match(texte(await fiche.locator('.cf-jour').innerText()),/^\d+ vols? ce jour, prête avant \d\d:\d\d$/,V+'ce qu’elle vaut ce jour');
    assert.equal(await fiche.locator('tr.cf-trou').count(),0,V+'aucune étape à compléter');
    assert.ok(await fiche.locator('tr[data-cf-etape]').count()>=3,V+'une rangée par étape');
    assert.match(texte(await fiche.locator('.cf-total').innerText()),/^Total par vol [\d,]+ h · Sur la journée [\d,]+ h$/,V+'les totaux');
    await capturer('fiche-commande-complete');

    /* ---- 2. une fiche avec une étape « à compléter » ---------------------------------------------------------------------- */
    await ouvrir('EST/YC');
    assert.match(texte(await fiche.locator('tr.cf-trou[data-cf-etape="preparation"]').innerText()),/à compléter : pas d’équipe/,V+'l’étape à compléter');
    assert.equal(await page.evaluate(()=>(Sim.problemes.liste||[]).some(p=>p.code==='parcours-trou'&&(p.classes||[]).includes('EST/YC'))),true,V+'« Contrôles » le dit aussi');
    await capturer('fiche-a-completer');

    /* ---- 3. la fiche d'une commande fixe --------------------------------------------------------------------------------- */
    await ouvrir('CANTINE/YC');
    assert.equal(texte(await fiche.locator('.cf-jour').innerText()),'fixe : 80 par jour, départ 11:30',V+'une commande fixe : sa quantité, son heure');
    await capturer('fiche-commande-fixe');

    /* ---- 4. « Commandes » le deuxième jour : EST ne part pas ------------------------------------------------------------- */
    await nav.aller(page,'v-programme');await attendre(200);
    await page.locator('#periode-jour').selectOption(JOUR2);await attendre(600);
    assert.equal(await page.evaluate(()=>Sim.jourVols),JOUR2,V+'le deuxième jour');
    await nav.aller(page,'mu-commandes');await attendre(300);
    // Échap, sur la rangée de la commande ouverte : la fiche se referme, la liste reprend toute la largeur.
    await page.locator(`${M} tr.choisie[data-co-commande]`).focus();await page.keyboard.press('Escape');await attendre(300);
    assert.equal(await page.locator(`${M} .co-fiche`).count(),0,V+'la liste, sans fiche');
    const jours=await page.locator(`${M} tbody.co-groupe tr[data-co-commande^="EST/"] .co-jour`).allInnerTexts();
    assert.deepEqual(jours.map(texte),['aucun vol ce jour','aucun vol ce jour'],V+'les rangées d’EST restent : « aucun vol ce jour »');
    // Les rangées d'EST, en haut de la liste : le clavier quitte la rangée de CANTINE, la liste remonte.
    await page.evaluate(()=>{document.activeElement.blur();document.querySelector('#mu-commandes tr[data-co-commande="EST/YC"]').scrollIntoView({block:'center'});});await attendre(300);
    for(const id of ['EST/YC','EST/CREW'])
      assert.equal(await page.evaluate(id=>{const t=document.querySelector(`#mu-commandes tr[data-co-commande="${id}"]`),r=t.querySelector('.co-jour').getBoundingClientRect();
        const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&t.contains(e);},id),true,V+id+' : sa rangée se voit, rien ne la couvre');
    await capturer('commandes-jour-sans-une-compagnie');

    /* ---- 5. le récap des temps, ce même jour ----------------------------------------------------------------------------- */
    await page.locator(`${M} [data-co-vue="recap"]`).click();
    await page.locator(`${M} .co-recap .rg-recap-table tbody tr`).first().waitFor();await attendre(400);
    const lignes=await page.locator(`${M} .co-recap-table tbody tr[data-co-recap]`).evaluateAll(l=>l.map(t=>t.dataset.coRecap));
    const liste=await page.evaluate(()=>Sim.commandes.ordre());
    assert.deepEqual(lignes,liste,V+'une rangée par commande de la liste, dans son ordre');
    assert.deepEqual((await page.locator(`${M} .co-recap-table tr[data-co-recap^="EST/"] .rg-recap-vols`).allInnerTexts()).map(texte),['aucun vol','aucun vol'],V+'EST : « aucun vol »');
    assert.deepEqual((await page.locator(`${M} .co-recap-table thead th`).allInnerTexts()).slice(-3).map(texte),['Total par vol','Vols','Sur la journée'],V+'les trois dernières colonnes');
    assert.equal(await page.evaluate(A_L_ECRAN,`${M} .co-recap-table thead th`),true,V+'l’en-tête du récap se voit');
    await capturer('recap-des-temps');
    site.effacer();site=null;

    /* ---- 6. retouche 42.1 (g) : « Contrôles » sur une unité sans liste, le programme d'exemple chargé ------------------ */
    await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive({liste:false}),'mu-pas');
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.problemes);
    await poserTheme();await nav.aller(page,'mu-pas');await attendre(400);
    assert.match(await page.evaluate(()=>document.getElementById('source-label').textContent),/^Vols d’exemple/,V+'le programme d’exemple');
    assert.equal(await page.evaluate(()=>Sim.ateliers.compagnies),null,V+'une unité sans liste');
    const point=page.locator('#mu-pas .ct-point',{hasText:'Votre liste des compagnies'});
    // Évolution 43 (b) : le point dit son constat ; le nombre de compagnies trouvées se lit derrière son « ? ».
    assert.equal(texte(await point.locator('b').first().innerText()),'Votre liste des compagnies n’est pas encore faite.',V+'le point');
    assert.ok((await nav.panneauControle(page,point)).objets.some(o=>o.includes('5 compagnies trouvées dans vos réglages')),V+'le nombre, dans son panneau');
    assert.equal(texte(await point.locator('[data-ct-action="faire-liste"]').innerText()),'En faire ma liste',V+'le geste');
    assert.equal(await page.evaluate(A_L_ECRAN,'#mu-pas [data-ct-action="faire-liste"]'),true,V+'le geste se voit en entier');
    assert.equal((await page.locator('#mu-pas').innerText()).includes('Importez d’abord'),false,V+'plus de message qui attend l’import');
    await capturer('controles-sans-liste');

    /* ---- 7. retouche 42.1 (g) : « Commandes » sur cette unité ----------------------------------------------------------- */
    await nav.aller(page,'mu-commandes');await attendre(400);
    if(await page.locator(`${M} [data-co-vue="liste"][aria-pressed="false"]`).count()){await page.locator(`${M} [data-co-vue="liste"]`).click();await attendre(300);}
    assert.equal(await page.evaluate(A_L_ECRAN,`${M} [data-co-action="ouvrir-ajout"]`),true,V+'« + Ajouter une compagnie » se voit');
    assert.equal(await page.locator(`${M} .co-attente`).count(),0,V+'aucun message qui attend l’import');
    // Les compagnies de la liste que fera le geste ; aucune du seul programme d'exemple (retouche 42.1, g suite).
    assert.equal(texte(await page.locator(`${M} .co-compte`).innerText()),'17 commandes · 5 compagnies',V+'le compte');
    assert.deepEqual(await page.locator(`${M} [data-co-ouvrir]`).evaluateAll(bs=>bs.map(b=>b.dataset.coOuvrir)),['EST','NORD','OUEST','SUD','ZEN'],V+'les compagnies de la liste à venir');
    await capturer('commandes-sans-liste');

    /* ---- 8. retouche 42.1 (h) : la fiche ouverte sur une grande liste fictive ------------------------------------------ */
    site=await F.charger(page,nav,URL_V1,{sauvegarde:G.sauvegarde(),csv:G.volsDatesCsv(3,'2031-03-03'),pageId:'mu-commandes'});
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.problemes);
    await poserTheme();await nav.aller(page,'mu-commandes');await attendre(400);
    if(await page.locator(`${M} [data-co-vue="liste"][aria-pressed="false"]`).count()){await page.locator(`${M} [data-co-vue="liste"]`).click();await attendre(300);}
    await ouvrir('NORD/BC');
    assert.deepEqual((await page.locator(`${M} .co-table thead th`).allInnerTexts()).map(texte),['Compagnie','Classe','Ce jour'],V+'la liste, trois colonnes');
    assert.equal(await page.evaluate(()=>{const L=document.querySelector('#mu-commandes .co-liste');return L.scrollWidth<=L.clientWidth+1&&[...L.querySelectorAll('tbody th, tbody td')].every(c=>c.scrollWidth<=c.clientWidth+1);}),true,V+'rien de coupé dans la liste');
    assert.ok(await page.locator(`${M} tbody.co-groupe`).count()>=10,V+'une grande liste');
    await capturer('fiche-grande-liste');

    assert.equal(rang,VUES,V+rang+' captures');
    assert.deepEqual(erreurs,[],V+'aucune erreur de page : '+erreurs.join(' | '));
   }finally{if(site)site.effacer();await ctx.close();}
  }
  assert.equal(faites.length,VUES*4,VUES+' vues, deux tailles, deux thèmes');
  console.log('OK captures de l’évolution 28 : '+faites.length+' captures dans '+dossier+' — '+VUES+' vues (la fiche d’une commande complète ; une fiche avec une étape « à compléter » ; la fiche d’une commande fixe ; « Commandes » un jour où une compagnie ne part pas ; le récap des temps ; « Contrôles » et « Commandes » sur une unité sans liste ; la fiche ouverte sur une grande liste), à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : le thème, la fenêtre et le menu qui ne défilent pas, aucun texte sous 13 px');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
