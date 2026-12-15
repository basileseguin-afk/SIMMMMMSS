/* PROMPT 45a (évolution 33) — les captures de contrôle des fournisseurs réglés commande par commande, sur l'unité fictive
 * (tests/plan-rejoue-fictif.cjs) et un programme daté fictif de deux jours, en thème clair et sombre, à 1 366 × 768 :
 *   — la fiche d'une commande : « Se fournit chez », une case décochée, le mot « pas comme son chemin » ;
 *   — la notification de la case : « NORD · Économie seule … », « Annuler » et « Faire pareil pour les N autres
 *     commandes de … » ;
 *   — la notification « pour toutes » : combien de commandes ont changé, avec « Annuler » ;
 *   — « Chemins » : sans entrée « Fournisseurs », la ligne « Fournisseurs de ce chemin » et son lien vers la fiche.
 * Chaque capture est vérifiée : sa taille, ce qu'elle montre, la fenêtre qui ne défile pas, aucun texte sous 13 px
 * (12 px à l'écran dans un dessin). Le budget de la règle 8 (mesuré comme tests/charte-budget-browser.cjs) de la fiche
 * et de « Chemins » se dit dans le journal, pour les deux thèmes.
 * Les captures sont gardées hors du dépôt : dans $ORY_CAPTURES s'il est donné, sinon dans un dossier temporaire, dit à la
 * fin. Aucune donnée de l'unité : tout est fictif. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {mesurer,BUDGET}=require('./charte-budget-browser.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const C='#mu-commandes',M='#mu-flux',CMD='NORD/YC';

const dossier=process.env.ORY_CAPTURES?path.resolve(process.env.ORY_CAPTURES):fs.mkdtempSync(path.join(os.tmpdir(),'ory-captures-45a-'));
fs.mkdirSync(dossier,{recursive:true});
/** La largeur et la hauteur d'un PNG, lues dans son en-tête (IHDR). */
const taillePng=f=>{const b=fs.readFileSync(f);assert.equal(b.toString('latin1',1,4),'PNG',f);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
/** Dans la page : les textes sous la taille (13 px ; 12 px à l'écran dans un dessin), et la fenêtre qui défile. */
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
  return {petits,fenetre:[document.scrollingElement.scrollHeight-innerHeight,document.scrollingElement.scrollWidth-innerWidth]};
};
const net=t=>String(t||'').replace(/[  ]/g,' ').replace(/\s+/g,' ').trim();

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const faites=[],budgets=[];
 try{
  for(const theme of ['clair','sombre']){
   const [largeur,hauteur]=[1366,768],V=theme+' : ';
   const ctx=await browser.newContext({viewport:{width:largeur,height:hauteur},colorScheme:theme==='sombre'?'dark':'light',reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   const attendre=(ms=300)=>page.waitForTimeout(ms);
   const poserTheme=async()=>{
     await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;},theme);
     const fond=await page.evaluate(()=>{const m=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0,3).map(Number);return m[0]+m[1]+m[2];});
     assert.ok(theme==='sombre'?fond<240:fond>600,V+'le fond de la page est '+(theme==='sombre'?'sombre':'clair')+' : '+fond);
   };
   const fermerNotifs=async()=>{
     await page.evaluate(()=>document.querySelectorAll('.notif .notif-fermer').forEach(b=>b.click()));
     await page.waitForFunction(()=>!document.querySelector('.notifs .notif'));
   };
   /** Une capture ; `notifs` : les notifications restent (elles sont ce qu'on capture). */
   const capturer=async(nom,notifs)=>{
     if(!notifs)await fermerNotifs();
     const m=await page.evaluate(LIRE);
     assert.deepEqual(m.fenetre,[0,0],V+nom+' : la fenêtre ne défile pas');
     assert.deepEqual(m.petits,[],V+nom+' : aucun texte sous 13 px (12 px à l’écran dans un dessin)');
     const f=path.join(dossier,'45a-'+theme+'-'+nom+'.png');await page.screenshot({path:f});
     assert.deepEqual(taillePng(f),[largeur,hauteur],V+nom+' : la taille de la capture');
     assert.ok(fs.statSync(f).size>20000,V+nom+' : une capture qui montre quelque chose');faites.push(f);
   };
   const budget=async nom=>{
     const r=await page.evaluate(mesurer,'#workspace');
     budgets.push(nom+' ('+theme+') : '+Object.keys(BUDGET).map(k=>k+' '+r.mesures[k]).join(', '));
     return r.mesures;
   };
   const site=await F.charger(page,nav,URL,{csv:F.volsDatesCsv(2,'2031-03-03'),pageId:'mu-commandes'});
   try{
    await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes&&Sim.unite);
    await poserTheme();await attendre(300);
    const noms=await page.evaluate(()=>Sim.commandes.a.nomsDesServices());

    /* ---- la fiche d'une commande, une case décochée ---------------------------------------------------------- */
    await page.locator(`${C} tr[data-co-commande="${CMD}"] td`).last().click();await attendre(400);
    const fiche=page.locator(`${C} .co-fiche`);
    assert.equal(await page.locator(`${C} .cf[data-cf="${CMD}"]`).count(),1,V+'la fiche de '+CMD+' s’ouvre');
    const avantDecoche=await budget('la fiche d’une commande');
    await fiche.locator('tr[data-cf-etape="prepa"] input[data-cf-fournisseur="magasin"]').click();await attendre(700);
    assert.equal(await fiche.locator('tr[data-cf-etape="prepa"] input[data-cf-fournisseur="magasin"]').isChecked(),false);
    assert.equal(net(await fiche.locator('tr[data-cf-etape="prepa"] .cf-ecart').innerText()),'pas comme son chemin',V+'le mot');

    /* ---- la notification de la case --------------------------------------------------------------------------- */
    const n1=page.locator('#notifs .notif[data-cle="cases"]');
    // Évolution 46 (a) : moins de 12 mots ; « seule » dit que le choix ne vaut que pour cette commande.
    assert.match(net(await n1.locator('.notif-texte').innerText()),/^NORD · Économie seule ne se fournit plus chez /,V+'la notification le dit');
    const pareil=net(await n1.locator('[data-cf-pareil]').innerText());
    assert.match(pareil,new RegExp('^Faire pareil pour les \\d+ autres commandes de '+noms.prepa+'$'),V+pareil);
    assert.equal(await n1.locator('[data-cf-pareil]').isVisible(),true,V+'le lien se voit en entier');
    await capturer('notification-cette-commande',true);
    await fermerNotifs();
    const apresDecoche=await budget('la fiche, une case décochée');
    assert.ok(apresDecoche.boutons<=BUDGET.boutons&&apresDecoche.mots<=BUDGET.mots&&avantDecoche.boutons<=BUDGET.boutons,V+'la fiche tient le budget : '+JSON.stringify([avantDecoche,apresDecoche]));
    assert.equal(await page.locator(`${C} .co-fiche .btn-play`).count()<=1,true,V+'un bouton plein au plus');
    await capturer('fiche-commande');

    /* ---- « Faire pareil » : la notification « pour toutes » ------------------------------------------------- */
    await fiche.locator('tr[data-cf-etape="prepa"] input[data-cf-fournisseur="magasin"]').click();await attendre(700);   // recoche
    await fermerNotifs();
    await fiche.locator('tr[data-cf-etape="prepa"] input[data-cf-fournisseur="magasin"]').click();await attendre(700);   // décoche
    await page.locator('#notifs .notif[data-cle="cases"] [data-cf-pareil]').click();await attendre(800);
    const n2=net(await page.locator('#notifs .notif[data-cle="cases"] .notif-texte').innerText());
    assert.match(n2,new RegExp('^\\d+ commandes de « '+noms.prepa+' » ne se fournissent plus chez « '+noms.magasin+' »\\.$'),V+n2);   // moins de 12 mots (évolution 46 a)
    assert.equal(await page.locator('#notifs .notif[data-cle="cases"] .notif-annuler').count(),1,V+'avec « Annuler »');
    await capturer('notification-pour-toutes',true);
    // Défait : la journée revient à son départ, pour « Chemins ».
    await page.locator('#notifs .notif[data-cle="cases"] .notif-annuler').click();await attendre(600);
    await fermerNotifs();

    /* ---- « Chemins » : sans entrée « Fournisseurs », la ligne et son lien --------------------------------------- */
    await nav.aller(page,'mu-flux');await attendre(400);
    await page.locator(`${M} .ch-liste [data-mu-flux-choisir="complet"]`).click();
    await page.waitForFunction(()=>document.querySelector('#mu-flux .ch-fiche').dataset.muFluxFiche==='complet'&&!!document.querySelector('#mu-flux .gr-svg .gr-noeud'));await attendre(400);
    assert.equal(await page.locator(`${M} [data-ch-panneau="fournisseurs"], ${M} .fo-table`).count(),0,V+'ni entrée « Fournisseurs » ni tableau');
    assert.equal(net(await page.locator(`${M} .ch-fournis [data-fo-ouvrir]`).innerText()),'Régler dans la fiche d’une commande →');
    assert.equal(await page.locator(`${M} .ch-fournis [data-fo-ouvrir]`).isVisible(),true,V+'le lien se voit');
    await budget('« Chemins », un chemin choisi');
    await capturer('chemins');

    assert.deepEqual(errors,[],V+'aucune erreur de page');
   }finally{site.effacer();await ctx.close();}
  }
  assert.equal(faites.length,8,'huit captures : quatre vues, deux thèmes');
  console.log('OK captures du PROMPT 45a : '+faites.length+' captures dans '+dossier+' — la fiche d’une commande, la notification de la case, la notification « pour toutes », « Chemins » ; clair et sombre, 1 366 × 768. Les budgets :\n  '+budgets.join('\n  '));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
