/* Retouche 44.1 (f) — la charte tenue sur les pages de « Lire » dans leur nouvel état : à 0 vol, avec une commande
 * fixe (l'unité fictive complète et CANTINE, « Fixe, sans vol »), chaque page de « Lire » au menu montre la journée des
 * commandes fixes. Les tests de la charte cités par docs/CHARTE_INTERFACE.md chargent des vols : ils ne voient pas cet
 * état. Celui-ci y joue leurs propres mesures, lues dans leurs fichiers (rien n'est recopié : une mesure qui change là
 * change ici), dans les deux thèmes :
 *   règle 9  — un seul bouton plein, des liens à l'encre du texte, soulignés du trait fin  (caramel-action-browser, RELEVE)
 *   règle 10 — la fenêtre ne défile pas, aucun texte sous 13 px, les colonnes prennent la largeur, aux deux tailles
 *              (pages-menu-browser, mesurer) ; aucune page n'allonge la fenêtre, aucune zone ne garde la molette
 *              (defilement-browser, pieges)
 *   règle 17 — deux thèmes, sans capitales forcées (pages-menu-browser) ; cibles de 24 px (finition-browser, PETITES) ;
 *              au clavier, chaque focus porte un anneau (focus-browser, ANNEAU)
 *   règle 8  — le budget de chaque page de « Lire » ne bouge pas : son écart reste dans sa dette (charte-budget-browser,
 *              mesurer, BUDGET, EXCEPTIONS ; tests/charte-dette.json, qui n'est pas réécrite).
 * Les contrastes (tests/contraste.test.cjs) se lisent sur les jetons, hors de toute page : le nouvel état n'en ajoute
 * aucun (il reprend celui de « aucun vol »).
 * Unité, compagnies et équipes fictives ; aucun vol. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const LIRE=['j-chiffres','j-plan','at-planning','at-repas','v-departs','j-stocks','j-details','j-comparer'];
const THEMES=['clair','sombre'];
const SAUVEGARDE=(()=>{const s=F.sauvegardeComplete(),st=s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a=>a.id==='mo').lots.push(['CANTINE/YC']);
  st.ateliers.find(a=>a.id==='ar').lots.push(['CANTINE/@ARM']);
  st.compagnies=[...st.compagnies,{nom:'CANTINE',classes:['YC'],fixe:{YC:{quantite:80,jours:[1,2,3,4,5],heure:'11:30'}}}];
  return s;})();

/**
 * Le texte d'une fonction (ou d'un objet) d'un test cité, tel qu'il y est écrit : il commence à `debut`, trouvé après
 * `apres`, et finit à l'accolade qui ferme sa première accolade. Il doit se lire comme une expression.
 */
function lireDans(fichier,debut,apres=''){
  const t=fs.readFileSync(path.join(__dirname,fichier),'utf8'),k=t.indexOf(apres+debut);
  assert.ok(k>=0,fichier+' : « '+(apres+debut).slice(0,40)+' » introuvable — sa mesure a changé de forme');
  const i=k+apres.length,o=t.indexOf('{',i);let n=0,j=o;
  for(;j<t.length;j++){if(t[j]==='{')n++;else if(t[j]==='}'&&--n===0)break;}
  const src=t.slice(i,j+1);
  assert.doesNotThrow(()=>new Function('return ('+src+')'),fichier+' : la mesure lue ne se lit pas');
  return src;
}
const valeur=src=>new Function('return ('+src+')')();
/** Les mesures des tests cités. */
const M={
  pages:lireDans('pages-menu-browser.cjs','function mesurer('),
  coquille:valeur(lireDans('pages-menu-browser.cjs','{clair:{menu:','const COQUILLE=')),
  tailles:JSON.parse((fs.readFileSync(path.join(__dirname,'pages-menu-browser.cjs'),'utf8').match(/const TAILLES=(\[\[[\d,[\]]+\]\])/)||[,'null'])[1]),
  releve:lireDans('caramel-action-browser.cjs','()=>{','const RELEVE='),
  petites:lireDans('finition-browser.cjs','()=>{','const PETITES='),
  anneau:lireDans('focus-browser.cjs','()=>{','const ANNEAU='),
  pieges:lireDans('defilement-browser.cjs','()=>{const sc=','const pieges=()=>page.evaluate('),
  budget:lireDans('charte-budget-browser.cjs','function mesurer('),
  BUDGET:valeur(lireDans('charte-budget-browser.cjs','{mots:','const BUDGET=')),
  EXCEPTIONS:valeur(lireDans('charte-budget-browser.cjs','{\'j-chiffres\':','const EXCEPTIONS='))
};
const TEXTE_MIN=13,DESSIN_MIN=12,TOLERANCE=0.05;   // pages-menu-browser.cjs, les mêmes
const dette=JSON.parse(fs.readFileSync(path.join(__dirname,'charte-dette.json'),'utf8')).pages||{};
const appeler=(page,src,arg)=>page.evaluate('('+src+')('+(arg===undefined?'':JSON.stringify(arg))+')');
/**
 * Deux écarts d'avant la retouche, que les tests cités ne voient pas : ils jouent sur d'autres journées (focus-browser,
 * sur une unité vide, où le Planning n'a pas sa barre ; charte-budget-browser, sur des vols dont certains partent en
 * retard). Ils se montrent aussi avec des vols, tous à l'heure : le contrôle de la fin le vérifie. Ils ne se corrigent
 * que dans des fichiers que la retouche ne touche pas (la feuille du visuel, la page « Détails › Vols »).
 *   - « Détails › Vols » : quand rien n'est en retard, la ligne « ▸ … chargé(s) à l'heure » se voit à l'écran ; elle
 *     compte comme une section à déplier : 2, pour une dette de 1.
 *   - Planning : les pastilles de sa barre (le jour, les trois zooms) n'ont pas d'anneau au focus (visuel.css les
 *     dessine sans ombre, et cette règle l'emporte sur celle du focus).
 */
const CONNUS=[/^1366 × 768, thème (clair|sombre), v-departs — BUDGET : deplier 2 \(budget 0, dette 1\)/,
  /^1 440 × 900, thème (clair|sombre), at-planning — FOCUS : sans anneau — button\.btn\.btn-sm(\.pg-onglet)?$/];
const connu=m=>CONNUS.some(re=>re.test(m));

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],manques=[],budgets={};let vus=0,focus=0;
 const dire=(ou,quoi)=>manques.push(ou+' — '+quoi);
 /** Une fenêtre neuve, l'unité restaurée à 0 vol, le thème posé ; la journée est celle des commandes fixes. */
 const ouvrir=async(w,h,theme)=>{
  const ctx=await browser.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(w+'×'+h+' '+theme+' : '+e.message));page.on('dialog',d=>d.accept());
  await F.restaurer(page,nav,URL_V1,SAUVEGARDE,'j-chiffres');
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.onglets&&Sim.unite);
  if(theme==='sombre')await page.evaluate(()=>{document.documentElement.dataset.theme='sombre';});
  await page.waitForTimeout(400);
  const etat=await page.evaluate(()=>({mot:document.getElementById('vols-origine').textContent,aucun:document.body.hasAttribute('data-aucun-vol'),n:Sim.dataCourante.length,
    menu:(()=>{const l=new Set(OrlyOnglets.PARTIES.filter(p=>p.bloc==='lire').flatMap(p=>OrlyOnglets.pagesDe(p.id)).filter(Boolean).map(p=>p.id));return OrlyOnglets.entrees().flatMap(o=>o.pages||[o.id]).filter(id=>l.has(id));})()}));
  assert.deepEqual(etat,{mot:'commandes fixes seules',aucun:false,n:0,menu:LIRE},w+'×'+h+' '+theme+' : à 0 vol, la journée des commandes fixes, et les pages de « Lire » au menu');
  return {ctx,page};
 };
 try{
  for(const theme of THEMES){
   /* ---- règles 10 et 17 (pages-menu-browser) : aux deux tailles ---------------------------------------------------- */
   for(const [w,h] of M.tailles){
    const T=w+' × '+h+', thème '+theme,{ctx,page}=await ouvrir(w,h,theme);
    for(const id of LIRE){
     await nav.aller(page,id,{relief:true,panneau:false});await page.waitForTimeout(id==='j-plan'?1200:450);
     assert.equal(await page.evaluate(()=>document.body.dataset.sous),id,T+' : '+id+' s’ouvre');
     const m=await appeler(page,M.pages,[TEXTE_MIN,DESSIN_MIN,TOLERANCE]),ou=T+', '+id;vus++;
     if(m.petits.length)dire(ou,'TEXTES : '+m.petits.length+' sous la taille — '+JSON.stringify(m.petits.slice(0,3)));
     if(m.fenetre.haut>1||m.fenetre.large>1)dire(ou,'DÉFILEMENT : la fenêtre défile ('+m.fenetre.haut+' px en hauteur, '+m.fenetre.large+' en largeur)');
     if(m.pageEstZone)dire(ou,'DÉFILEMENT : la page défile ('+m.pageDefile+' px)');
     if(m.imbriquees.length)dire(ou,'DÉFILEMENT : une zone défile dans une autre — '+m.imbriquees.slice(0,3).join(' ; '));
     if(m.memeColonne.length)dire(ou,'DÉFILEMENT : deux zones dans la même colonne — '+m.memeColonne.slice(0,3).join(' ; '));
     if(m.coupees.length)dire(ou,'DÉFILEMENT : un contenu est coupé — '+m.coupees.slice(0,3).join(' ; '));
     if(!m.largeur)dire(ou,'LARGEUR : la page ne montre rien');
     else if(m.largeur.videADroite>0.12*m.largeur.libre||m.largeur.prise<0.85*m.largeur.libre)dire(ou,'LARGEUR : '+m.largeur.prise+' px sur '+m.largeur.libre+' — '+m.largeur.vue);
     if(m.majuscules.length)dire(ou,'CAPITALES : '+m.majuscules.slice(0,4).join(' ; '));
     if(m.coquille.theme!==theme)dire(ou,'COQUILLE : le thème est '+m.coquille.theme);
     if(m.coquille.menu!==M.coquille[theme].menu||m.coquille.degrade!=='none')dire(ou,'COQUILLE : le fond du menu est '+m.coquille.menu);
     if(m.coquille.accent!==M.coquille[theme].accent)dire(ou,'COQUILLE : l’accent est '+m.coquille.accent);
     if(m.coupes.length)dire(ou,'CHAMPS : '+m.coupes.length+' coupé(s)');
     /* à 1 366 × 768 : la règle 9 (caramel-action-browser), les cibles (finition-browser), le budget (charte-budget-browser) */
     if(w!==1366)continue;
     const b=await appeler(page,M.budget,'#workspace');
     assert.ok(b,ou+' : la page se mesure');
     const lim={...M.BUDGET,...(M.EXCEPTIONS[id]||{})},d=dette[id]||{};
     for(const k of Object.keys(M.BUDGET))if(Math.max(0,b.mesures[k]-lim[k])>(d[k]||0))dire(ou,'BUDGET : '+k+' '+b.mesures[k]+' (budget '+lim[k]+', dette '+(d[k]||0)+') — '+JSON.stringify(b.detail));
     budgets[id+' ('+theme+')']=b.mesures;
     const petites=await appeler(page,M.petites);
     if(petites.length)dire(ou,'CIBLES : '+petites.join(' ; '));
     if(id==='j-plan'){await nav.aller(page,id,{relief:true,panneau:true});await page.waitForTimeout(300);}
     const r=await appeler(page,M.releve);
     if(r.J.lien!==r.J.encre)dire(ou,'LIENS : --ds-lien n’est pas l’encre du texte');
     if(r.pleins.length>1)dire(ou,'BOUTONS : plus d’un bouton plein — '+JSON.stringify(r.pleins.map(p=>p.texte)));
     if(id==='j-plan'&&JSON.stringify(r.pleins.map(p=>p.texte))!=='["Rejouer"]')dire(ou,'BOUTONS : « En direct » : '+JSON.stringify(r.pleins.map(p=>p.texte)));
     for(const l of r.liens){
      if([r.J.accent,r.J.fort,r.J.texte].includes(l.couleur)||l.couleur!==r.J.lien)dire(ou,'LIENS : « '+l.texte+' » n’a pas l’encre du texte');
      if(!/underline/.test(l.ligne)||l.trait!==r.J.trait)dire(ou,'LIENS : « '+l.texte+' » n’est pas souligné du trait fin');
     }
    }
    await ctx.close();
   }
   /* ---- règles 10 et 17 au clavier et à la molette (focus-browser, defilement-browser), à 1 440 × 900 ---------------- */
   const {ctx,page}=await ouvrir(1440,900,theme),T='1 440 × 900, thème '+theme;
   for(const id of LIRE){
    await nav.aller(page,id);
    const ou=T+', '+id;
    if(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)!==0)dire(ou,'DÉFILEMENT : la page allonge la fenêtre');
    const pieges=await appeler(page,M.pieges);
    if(pieges.length)dire(ou,'MOLETTE : une zone garde la molette — '+pieges.join(' ; '));
    await page.evaluate(()=>{document.activeElement&&document.activeElement.blur();});
    for(let k=0;k<26;k++){
     await page.keyboard.press('Tab');
     const a=await appeler(page,M.anneau);if(!a)continue;focus++;
     if(!a.anneau&&a.visible)dire(ou,'FOCUS : sans anneau — '+a.nom);
    }
    await page.keyboard.press('Escape');
   }
   await ctx.close();
  }
  const vus2=[...new Set(manques)];
  assert.deepEqual(vus2.filter(m=>!connu(m)),[],'la charte tient sur les pages de « Lire » à 0 vol avec une commande fixe :\n'+vus2.filter(m=>!connu(m)).join('\n'));
  for(const re of CONNUS)assert.ok(vus2.some(m=>re.test(m)),'un écart connu ne se voit plus : le retirer de CONNUS — '+re);
  const sansAnneau=vus2.filter(m=>/FOCUS/.test(m)).map(m=>m.split(' — ').pop());

  /* ---- le contrôle : les deux écarts connus, avec des vols, tous à l'heure ------------------------------------------- */
  {const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await ctx.newPage();
   page.on('pageerror',e=>erreurs.push('contrôle : '+e.message));page.on('dialog',d=>d.accept());
   const site=await F.charger(page,nav,URL_V1,{csv:F.volsSansRetardCsv(),pageId:'v-departs'});
   await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.onglets);await page.waitForTimeout(450);
   const b=await appeler(page,M.budget,'#workspace');
   assert.equal(b.mesures.deplier,2,'avec des vols tous à l’heure, « Détails › Vols » a aussi deux sections à déplier : '+JSON.stringify(b.detail.deplier));
   await page.setViewportSize({width:1440,height:900});await nav.aller(page,'at-planning');
   await page.evaluate(()=>{document.activeElement&&document.activeElement.blur();});
   const aussi=new Set();
   for(let k=0;k<26;k++){await page.keyboard.press('Tab');const a=await appeler(page,M.anneau);if(a&&!a.anneau&&a.visible)aussi.add(a.nom);}
   assert.deepEqual([...aussi].sort(),[...new Set(sansAnneau)].sort(),'avec des vols, les mêmes pastilles du Planning sont sans anneau');
   await site.effacer();await ctx.close();}
  assert.ok(focus>LIRE.length*2*10,'le parcours au clavier atteint bien les éléments ('+focus+')');
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('charte-fixes-seules-browser : ok — à 0 vol avec une commande fixe, les '+LIRE.length+' pages de « Lire », dans les deux thèmes ('+vus+' vues) : '
    +'les mesures de pages-menu (aux deux tailles), caramel-action, finition, focus, defilement et charte-budget tiennent, sauf deux écarts d’avant la retouche, qui se voient aussi avec des vols tous à l’heure '
    +'(« Détails › Vols » : 2 sections à déplier pour une dette de 1 ; Planning : ses pastilles, le jour et les zooms, sans anneau au focus). '
    +'Mesures (mots, phrases, à déplier, boutons, colonnes) : '+Object.entries(budgets).map(([id,m])=>id+' '+[m.mots,m.phrases,m.deplier,m.boutons,m.colonnes].join('/')).join(' ; '));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
