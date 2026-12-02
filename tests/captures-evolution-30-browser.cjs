/* Évolution 30 (e), PROMPT 44 — les captures de contrôle de « les vols restent », sur l'unité fictive
 * (tests/plan-rejoue-fictif.cjs), aux deux tailles (1 366 × 768 et 1 920 × 1 080) et dans les deux thèmes :
 *   — chaque page de « Lire » à 0 vol : « Aucun vol. Importez votre programme pour lire cette page. » et son bouton ;
 *   — « Programme des vols » à 0 vol (« Charger des vols d'exemple » proposé), avec des vols d'exemple, avec des vols
 *     importés (un programme daté fictif de trois jours) ;
 *   — la barre du haut dans ses trois états : « aucun vol », « vols d’exemple », « vols importés le JJ/MM ».
 * Chaque capture est vérifiée : sa taille, le thème (le fond de la page et celui du menu), ce qu'elle doit montrer, la
 * fenêtre qui ne défile pas en largeur (ni en hauteur à 0 vol), la barre du haut qui ne déborde pas.
 * Les captures sont gardées hors du dépôt : dans $ORY_CAPTURES s'il est donné, sinon dans un dossier temporaire, dit à la
 * fin. Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;

const dossier=process.env.ORY_CAPTURES?path.resolve(process.env.ORY_CAPTURES):fs.mkdtempSync(path.join(os.tmpdir(),'ory-captures-e30-'));
fs.mkdirSync(dossier,{recursive:true});
/** Le visuel de chaque thème : le fond de la page, celui du menu. */
const THEMES={clair:{fond:'rgb(251, 248, 246)',menu:'rgb(46, 15, 26)'},sombre:{fond:'rgb(22, 17, 19)',menu:'rgb(30, 23, 25)'}};
const TAILLES=[[1366,768],[1920,1080]];
/** Les pages de « Lire » sans programme daté (« Période » n'est au menu qu'avec lui). */
const LIRE=['j-chiffres','j-plan','at-planning','at-repas','v-departs','j-stocks','j-details','j-comparer'];
const MESSAGE='Aucun vol. Importez votre programme pour lire cette page.';
const CSV=F.volsDatesCsv(3,'2031-03-03');
const VUES=[...LIRE.map(id=>'lire-'+id),'programme-0-vol','barre-aucun-vol','programme-vols-exemple','barre-vols-exemple','programme-vols-importes','barre-vols-importes'];
/** La largeur et la hauteur d'un PNG, lues dans son en-tête (IHDR). */
const taillePng=f=>{const b=fs.readFileSync(f);assert.equal(b.toString('latin1',1,4),'PNG',f);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
/** Dans la page : la fenêtre qui défile, le thème, la barre du haut, le message de 0 vol, ce que « Programme des vols » dit. */
const VOIR=()=>{const vu=e=>!!e&&e.getClientRects().length>0,menu=document.querySelector('body>.barre'),haut=document.querySelector('header.haut'),
  a=document.getElementById('aucun-vol'),o=document.getElementById('vols-origine'),c=document.getElementById('vols-charges'),h=haut.getBoundingClientRect();
  return {fenetre:[document.scrollingElement.scrollHeight-innerHeight,document.scrollingElement.scrollWidth-innerWidth],
    fond:getComputedStyle(document.body).backgroundColor,menu:menu?getComputedStyle(menu).backgroundColor:null,sombre:document.documentElement.dataset.theme==='sombre',
    barre:{deborde:haut.scrollWidth>haut.clientWidth,l:Math.round(h.width),h:Math.round(h.height),mot:o.innerText,etat:o.dataset.etat,vu:vu(o)},
    message:vu(a)?a.querySelector('p').textContent:null,bouton:vu(a)?[...a.querySelectorAll('button')].filter(vu).map(b=>b.textContent.trim()+' → '+b.dataset.page):[],
    sous:document.body.dataset.sous,titre:document.getElementById('tete-titre').textContent,n:Sim.dataCourante.length,
    exemple:vu(document.getElementById('vols-exemple')),retirer:vu(document.getElementById('vols-retirer')),charges:c&&!c.hidden?c.textContent:''};};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const depot=fs.mkdtempSync(path.join(os.tmpdir(),'ory-captures-e30-vols-'));
 const faites=[];
 try{
  for(const [largeur,hauteur] of TAILLES)for(const theme of Object.keys(THEMES)){
   const V=largeur+' × '+hauteur+', thème '+theme+' : ';
   const ctx=await browser.newContext({viewport:{width:largeur,height:hauteur},reducedMotion:'reduce'});
   const page=await ctx.newPage(),erreurs=[],vues=[];
   page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
   const attendre=(ms=300)=>page.waitForTimeout(ms);
   /** Une capture, vérifiée ; `barre` : la seule barre du haut ; `immobile` : la fenêtre ne défile pas en hauteur non plus. */
   const capturer=async(nom,{barre=false,immobile=false}={})=>{
    await page.evaluate(()=>document.querySelectorAll('.notif .notif-fermer').forEach(b=>b.click()));
    await page.waitForFunction(()=>!document.querySelector('.notifs .notif'));
    // La souris s'écarte (au pied du menu) : aucune bulle de survol ne cache la page.
    await page.mouse.move(4,hauteur-4);await attendre(200);
    const m=await page.evaluate(VOIR);
    assert.equal(m.sombre,theme==='sombre',V+nom+' : le thème');
    assert.equal(m.fond,THEMES[theme].fond,V+nom+' : le fond de la page');
    assert.equal(m.menu,THEMES[theme].menu,V+nom+' : le fond du menu');
    assert.equal(m.fenetre[1],0,V+nom+' : la fenêtre ne défile pas en largeur');
    if(immobile)assert.equal(m.fenetre[0],0,V+nom+' : la fenêtre ne défile pas');
    assert.deepEqual([m.barre.deborde,m.barre.vu],[false,true],V+nom+' : la barre du haut ne déborde pas, son mot des vols se voit');
    const f=path.join(dossier,'e30-'+largeur+'-'+theme+'-'+String(vues.length+1).padStart(2,'0')+'-'+nom+'.png');
    if(barre){
     await page.locator('header.haut').screenshot({path:f});
     assert.deepEqual(taillePng(f),[m.barre.l,m.barre.h],V+nom+' : la taille de la capture, celle de la barre');
     assert.ok(fs.statSync(f).size>1500,V+nom+' : une capture qui montre quelque chose');
    }else{
     await page.screenshot({path:f});
     assert.deepEqual(taillePng(f),[largeur,hauteur],V+nom+' : la taille de la capture');
     assert.ok(fs.statSync(f).size>15000,V+nom+' : une capture qui montre quelque chose');
    }
    vues.push(nom);faites.push(f);
    return m;
   };
   try{
    // L'unité fictive, restaurée dans un navigateur vide, sans programme : 0 vol.
    await F.restaurer(page,nav,URL_V1,F.sauvegardeFictive(),'j-chiffres');
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&window.OrlyOnglets&&document.getElementById('vols-origine').title);
    // Le thème, posé comme le fait son bouton, après la restauration de l'unité (elle l'efface).
    if(theme==='sombre'){await page.evaluate(()=>{localStorage.setItem('ory-ui-theme','sombre');document.documentElement.dataset.theme='sombre';});await attendre();}
    assert.deepEqual(await page.evaluate(()=>OrlyOnglets.PARTIES.filter(p=>p.bloc==='lire').flatMap(p=>OrlyOnglets.pagesDe(p.id)).filter(Boolean).map(pg=>pg.id)),LIRE,V+'les pages de « Lire », sans programme daté');

    /* ---- chaque page de « Lire » à 0 vol ---- */
    for(const id of LIRE){
     await nav.aller(page,id);await attendre(400);
     const m=await capturer('lire-'+id,{immobile:true});
     assert.deepEqual([m.sous,m.n,m.message,m.bouton],[id,0,MESSAGE,['Programme des vols → v-programme']],V+id+' : le message de 0 vol et son bouton — '+JSON.stringify(m));
     assert.deepEqual([m.barre.etat,m.barre.mot],['aucun','aucun vol'],V+id+' : la barre du haut dit « aucun vol »');
    }

    /* ---- « Programme des vols » et la barre du haut : à 0 vol ---- */
    await nav.aller(page,'v-programme');await attendre(400);
    let m=await capturer('programme-0-vol');
    assert.deepEqual([m.sous,m.titre,m.n,m.message,m.exemple,m.retirer,m.charges],['v-programme','Programme des vols',0,null,true,false,''],V+'« Programme des vols » à 0 vol : « Charger des vols d’exemple » proposé — '+JSON.stringify(m));
    m=await capturer('barre-aucun-vol',{barre:true});
    assert.deepEqual([m.barre.etat,m.barre.mot],['aucun','aucun vol'],V+'la barre du haut : « aucun vol »');

    /* ---- avec des vols d'exemple ---- */
    await page.locator('#vols-exemple').click();await page.waitForFunction(()=>Sim.dataCourante.length>0);await attendre(500);
    m=await capturer('programme-vols-exemple');
    assert.deepEqual([m.exemple,m.retirer],[false,true],V+'des vols d’exemple chargés : le geste n’est plus proposé, « Retirer les vols » l’est');
    assert.match(m.charges,/^\d+ vols d’exemple, chargés le \d\d\/\d\d à \d\d:\d\d$/,V+'« Programme des vols » les dit : '+m.charges);
    m=await capturer('barre-vols-exemple',{barre:true});
    assert.deepEqual([m.barre.etat,m.barre.mot],['exemple','vols d’exemple'],V+'la barre du haut : « vols d’exemple »');

    /* ---- avec des vols importés ---- */
    await page.locator('#vols-retirer').click();await page.waitForFunction(()=>Sim.dataCourante.length===0);
    await F.importerVols(page,nav,(nom,texte)=>{const f=path.join(depot,nom);fs.writeFileSync(f,texte);return f;},'vols-fictifs.csv',CSV);await attendre(500);
    m=await capturer('programme-vols-importes');
    assert.deepEqual([m.exemple,m.retirer],[false,true],V+'des vols importés : « Charger des vols d’exemple » n’est pas proposé');
    assert.match(m.charges,/^66 vols, du 03\/03 au 05\/03, importés le \d\d\/\d\d à \d\d:\d\d$/,V+'« Programme des vols » les dit : '+m.charges);
    m=await capturer('barre-vols-importes',{barre:true});
    assert.equal(m.barre.etat,'importe');assert.match(m.barre.mot,/^vols importés le \d\d\/\d\d$/,V+'la barre du haut : « vols importés le JJ/MM » — '+m.barre.mot);

    assert.deepEqual(vues,VUES,V+'chaque page et chaque état');
    assert.deepEqual(erreurs,[],V+'aucune erreur de page : '+erreurs.join(' | '));
   }finally{await ctx.close();}
  }
  assert.equal(faites.length,VUES.length*TAILLES.length*Object.keys(THEMES).length);
  console.log('OK captures de l’évolution 30 : '+faites.length+' captures ('+VUES.length+' vues × 2 tailles × 2 thèmes) dans '+dossier+' — chaque page de « Lire » à 0 vol (le message et son bouton), « Programme des vols » à 0 vol, avec des vols d’exemple, avec des vols importés, la barre du haut dans ses trois états ; la fenêtre ne défile pas en largeur, la barre du haut ne déborde pas, aucune erreur de page.');
 }finally{await browser.close();fs.rmSync(depot,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
