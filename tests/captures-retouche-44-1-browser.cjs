/* Retouche 44.1 (f) — les captures de contrôle de « à 0 vol, une commande fixe se lit », sur l'unité fictive complète
 * et CANTINE, une compagnie « Fixe, sans vol » (80 en Économie du lundi au vendredi, à 11:30), sans aucun vol, aux deux
 * tailles (1 366 × 768 et 1 920 × 1 080) et dans les deux thèmes :
 *   — la Synthèse et le Planning : la journée des commandes fixes, sans le message de 0 vol ;
 *   — la barre du haut : « commandes fixes seules ».
 * Chaque capture est vérifiée : sa taille, le thème (le fond de la page et celui du menu), ce qu'elle doit montrer, la
 * fenêtre qui ne défile pas, la barre du haut qui ne déborde pas.
 * Les captures sont gardées hors du dépôt : dans $ORY_CAPTURES s'il est donné, sinon dans un dossier temporaire, dit à la
 * fin. Unité, compagnies et équipes fictives ; aucun vol. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;

const dossier=process.env.ORY_CAPTURES?path.resolve(process.env.ORY_CAPTURES):fs.mkdtempSync(path.join(os.tmpdir(),'ory-captures-r441-'));
fs.mkdirSync(dossier,{recursive:true});
/** Le visuel de chaque thème : le fond de la page, celui du menu (les mêmes que pour l'évolution 30). */
const THEMES={clair:{fond:'rgb(251, 248, 246)',menu:'rgb(46, 15, 26)'},sombre:{fond:'rgb(22, 17, 19)',menu:'rgb(30, 23, 25)'}};
const TAILLES=[[1366,768],[1920,1080]];
const VUES=['synthese','planning','barre-commandes-fixes'];
const SAUVEGARDE=(()=>{const s=F.sauvegardeComplete(),st=s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a=>a.id==='mo').lots.push(['CANTINE/YC']);
  st.ateliers.find(a=>a.id==='ar').lots.push(['CANTINE/@ARM']);
  st.compagnies=[...st.compagnies,{nom:'CANTINE',classes:['YC'],fixe:{YC:{quantite:80,jours:[1,2,3,4,5],heure:'11:30'}}}];
  return s;})();
/** La largeur et la hauteur d'un PNG, lues dans son en-tête (IHDR). */
const taillePng=f=>{const b=fs.readFileSync(f);assert.equal(b.toString('latin1',1,4),'PNG',f);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
/** Dans la page : la fenêtre qui défile, le thème, la barre du haut, le message de 0 vol, ce que la page montre. */
const VOIR=()=>{const vu=e=>!!e&&e.getClientRects().length>0,menu=document.querySelector('body>.barre'),haut=document.querySelector('header.haut'),
  a=document.getElementById('aucun-vol'),o=document.getElementById('vols-origine'),h=haut.getBoundingClientRect();
  return {fenetre:[document.scrollingElement.scrollHeight-innerHeight,document.scrollingElement.scrollWidth-innerWidth],
    fond:getComputedStyle(document.body).backgroundColor,menu:menu?getComputedStyle(menu).backgroundColor:null,sombre:document.documentElement.dataset.theme==='sombre',
    barre:{deborde:haut.scrollWidth>haut.clientWidth,l:Math.round(h.width),h:Math.round(h.height),mot:o.innerText,etat:o.dataset.etat,titre:o.title,vu:vu(o)},
    message:vu(a),sous:document.body.dataset.sous,n:Sim.dataCourante.length,texte:document.getElementById('workspace').innerText.replace(/\s+/g,' ')};};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const faites=[];
 try{
  for(const [largeur,hauteur] of TAILLES)for(const theme of Object.keys(THEMES)){
   const V=largeur+' × '+hauteur+', thème '+theme+' : ';
   const ctx=await browser.newContext({viewport:{width:largeur,height:hauteur},reducedMotion:'reduce'});
   const page=await ctx.newPage(),erreurs=[],vues=[];
   page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
   const attendre=(ms=300)=>page.waitForTimeout(ms);
   /** Une capture, vérifiée ; `barre` : la seule barre du haut. */
   const capturer=async(nom,{barre=false}={})=>{
    await page.evaluate(()=>document.querySelectorAll('.notif .notif-fermer').forEach(b=>b.click()));
    await page.waitForFunction(()=>!document.querySelector('.notifs .notif'));
    // La souris s'écarte (au pied du menu) : aucune bulle de survol ne cache la page.
    await page.mouse.move(4,hauteur-4);await attendre(200);
    const m=await page.evaluate(VOIR);
    assert.equal(m.sombre,theme==='sombre',V+nom+' : le thème');
    assert.equal(m.fond,THEMES[theme].fond,V+nom+' : le fond de la page');
    assert.equal(m.menu,THEMES[theme].menu,V+nom+' : le fond du menu');
    assert.deepEqual(m.fenetre,[0,0],V+nom+' : la fenêtre ne défile pas');
    assert.deepEqual([m.barre.deborde,m.barre.vu,m.barre.etat,m.barre.mot],[false,true,'fixes','commandes fixes seules'],V+nom+' : la barre du haut dit « commandes fixes seules », sans déborder');
    assert.deepEqual([m.n,m.message],[0,false],V+nom+' : 0 vol, et pas le message de 0 vol');
    const f=path.join(dossier,'r441-'+largeur+'-'+theme+'-'+String(vues.length+1).padStart(2,'0')+'-'+nom+'.png');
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
    // L'unité fictive et sa commande fixe, restaurées dans un navigateur vide, sans programme : 0 vol.
    await F.restaurer(page,nav,URL_V1,SAUVEGARDE,'j-chiffres');
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&window.OrlyOnglets&&document.getElementById('vols-origine').title);
    // Le thème, posé comme le fait son bouton, après la restauration de l'unité (elle l'efface).
    if(theme==='sombre'){await page.evaluate(()=>{localStorage.setItem('ory-ui-theme','sombre');document.documentElement.dataset.theme='sombre';});await attendre();}
    await nav.aller(page,'j-chiffres');await attendre(400);
    let m=await capturer('synthese');
    assert.equal(m.sous,'j-chiffres',V+'la Synthèse');
    assert.match(m.texte,/Personnes dans la journée [\d,]+ il en faut \d+/,V+'la Synthèse montre la journée des commandes fixes');
    await nav.aller(page,'at-planning');await attendre(500);
    m=await capturer('planning');
    assert.equal(m.sous,'at-planning',V+'le Planning');
    assert.match(m.texte,/Montage/,V+'le Planning montre les équipes de la commande fixe');
    m=await capturer('barre-commandes-fixes',{barre:true});
    assert.equal(m.barre.titre,'Aucun vol importé : la journée ne montre que les commandes fixes. Ouvrir « Programme des vols ».',V+'l’infobulle');
    assert.deepEqual(vues,VUES,V+'chaque vue');
    assert.deepEqual(erreurs,[],V+'aucune erreur de page : '+erreurs.join(' | '));
   }finally{await ctx.close();}
  }
  assert.equal(faites.length,VUES.length*TAILLES.length*Object.keys(THEMES).length);
  console.log('OK captures de la retouche 44.1 : '+faites.length+' captures ('+VUES.length+' vues × 2 tailles × 2 thèmes) dans '+dossier+' — à 0 vol avec une commande fixe, la Synthèse et le Planning montrent la journée des commandes fixes, la barre du haut dit « commandes fixes seules » ; la fenêtre ne défile pas, la barre du haut ne déborde pas, aucune erreur de page.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
