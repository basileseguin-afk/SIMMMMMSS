/* Évolution 26 (a) — la charte de l'interface tenue par des tests : le budget d'une page (règle 8 de
 * docs/CHARTE_INTERFACE.md), mesuré sur l'unité fictive et un programme daté fictif de trois jours, à 1 366 × 768, sur
 * chaque page du menu, l'accueil, la fiche d'un service, celle d'une équipe, celle d'une commande (évolution 28 d), le
 * récap des temps de « Commandes » (évolution 28 e), la vue « Étapes » de « Détails › Commandes » et « Planche retour »
 * avec trois lignes fictives (`v-planche-lignes`, en dernier : retouche 45b.1 a).
 *
 * Cinq mesures par écran, dans la page (hors du menu et de la barre du haut), sur ce qui se voit à l'écran (un élément
 * caché, ou plus bas dans une zone qui défile, ne compte pas) — la règle 8 telle que l'écrit le PROMPT 45c (a) :
 *   mots       les mots visibles hors des tableaux, des listes et des dessins               150 au plus
 *   phrases    les phrases d'explication de 12 mots et plus, hors des tableaux et des listes 1 au plus
 *              (les phrases longues d'une rangée ne comptent pas)
 *   deplier    les sections à déplier (`details`, un élément qui porte `aria-expanded`)      0
 *   boutons    les boutons visibles, sans les gestes d'une rangée de tableau ou de liste     12 au plus
 *              ni les étapes d'un schéma (dans un dessin)
 *   colonnes   les colonnes du plus grand tableau                                            7 au plus (la Synthèse : 8 ;
 *              la grille de tous les temps et la vue « Étapes » : une par service)
 * Une liste est une liste plate au sens de la règle 11 : un seul cadre, des rangées séparées par un trait. Comment la
 * mesure la reconnaît est écrit dans `mesurer`, plus bas ; tests/charte-mesure-listes-browser.cjs le vérifie sur des
 * écrans fabriqués (une barre de boutons n'est jamais une liste).
 *
 * Un test à cliquet. L'écart de chaque page (ce qui dépasse le budget, mesure par mesure) a été relevé une fois, au
 * début de l'évolution 26, dans `tests/charte-dette.json` (« pages »). Le test échoue :
 *   - si une page dépasse le budget sans être dans la dette, ou si son écart grandit ;
 *   - si une page créée depuis (`NEUVES`) a une dette : elle tient le budget, sans exception ;
 *   - si un écart baisse sans que la dette soit réécrite à la baisse : `node tests/charte-budget-browser.cjs --reecrire`
 *     la réécrit (elle ne fait que baisser, jamais monter, et retire ce qui tombe à zéro).
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const FICHIER_DETTE=path.join(__dirname,'charte-dette.json');

/** Le budget de la règle 8, et ses trois exceptions décidées (décision du 2026-12-08, PROMPT 45c a) : la grille de tous
 *  les temps, dense par rôle — depuis l'évolution 28 (e), la vue « Récap des temps » de « Commandes », une colonne par
 *  service ; la Synthèse, à huit colonnes ; la vue « Étapes » de « Détails › Commandes », une colonne par service. Les
 *  exceptions de « Contrôles » et de « Planche retour » ont disparu : leurs boutons sont les gestes d'une rangée. */
const BUDGET={mots:150,phrases:1,deplier:0,boutons:12,colonnes:7};
const EXCEPTIONS={'j-chiffres':{colonnes:8},'recap-commandes':{colonnes:Infinity},'at-repas-etapes':{colonnes:Infinity}};
/** Trois lignes fictives de « Planche retour » : la page se mesure aussi avec elles (le ✕ de chaque ligne à l'écran). */
const PLANCHE_FICTIVE=[{vol:'NO101',cie:'NORD',heure:'09:30',jour:0,yc:150},{vol:'SU201',cie:'SUD',heure:'10:10',jour:0,bc:12,yc:140},{vol:'ES301',cie:'EST',heure:'11:00',jour:1}];
/** Les pages créées par l'évolution 26, la fiche d'une commande (évolution 28 d), le récap des temps (évolution 28 e), la
 *  page « Calage » (évolution 32) : aucune dette. */
const NEUVES=['mu-commandes','fiche-commande','recap-commandes','rg-calage'];
const MESURES=Object.keys(BUDGET);

/* ---- dans la page : les cinq mesures ---------------------------------------------------------------------------- */
/** `selZone` : le sélecteur de la zone mesurée. Le nom du paramètre reste `selZone` : tests/lire-charte.cjs et
 *  tests/commandes-fiche-liste-browser.cjs lisent cette fonction dans ce fichier par son texte (sa première ligne, ce nom
 *  compris) ; tests/charte-fixes-seules-browser.cjs la lit aussi, à la première fois que son nom suit le mot qui la
 *  déclare. Le détail dit, en plus de ce qui compte : les listes reconnues (`listes`) et les gestes qui ne comptent pas
 *  (`gestes` : ceux des rangées de liste, ceux des rangées de tableau, les étapes d'un schéma). */
function mesurer(selZone){
  const zone=document.querySelector(selZone);
  if(!zone)return null;
  const vw=innerWidth,vh=innerHeight;
  /** Ce qui se voit : l'élément a une boîte, n'est pas caché, et une part de lui est à l'écran — dans la fenêtre et dans
   *  chaque zone qui le contient et coupe ce qui la dépasse (une liste qui défile). */
  const vu=e=>{
    if(!e.getClientRects().length)return false;
    if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;
    let b=e.getBoundingClientRect(),g=Math.max(b.left,0),h=Math.max(b.top,0),d=Math.min(b.right,vw),bas=Math.min(b.bottom,vh);
    for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){
      const s=getComputedStyle(p);
      if(s.overflowX==='visible'&&s.overflowY==='visible')continue;
      const c=p.getBoundingClientRect();g=Math.max(g,c.left);h=Math.max(h,c.top);d=Math.min(d,c.right);bas=Math.min(bas,c.bottom);
    }
    return d-g>=1&&bas-h>=1;
  };
  const horsTexte='script,style,noscript,template,select,option,textarea,svg,canvas,title,desc,.sr-only,[hidden],dialog:not([open]),#notifs';
  const tableau='table,[role=table],[role=grid],[role=treegrid]';
  const BOUTON='button,summary,[role=button],a.btn,label.btn,input[type=button],input[type=submit]';
  const mots=t=>(t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu)||[]).length;
  const dire=(e,n)=>(e.textContent||e.getAttribute('aria-label')||e.title||e.value||'').trim().replace(/\s+/g,' ').slice(0,n);
  /* Les listes plates (règle 11 : un seul cadre, des rangées). Une suite d'enfants d'un même élément fait une liste quand :
     - ses rangées sont du même genre (même balise ; une classe en commun, ou aucune classe) ; posées l'une sous l'autre,
       elles se touchent (à 2 px près), avec le même bord gauche et la même largeur ; il y en a au moins deux ;
     - un trait les sépare : le bord bas d'une rangée, ou le bord haut de la suivante (1 px au moins, visible) ;
     - un seul cadre les tient : un bord visible sur les quatre côtés, celui de l'élément ou de l'un de ses trois plus
       proches parents (les rangées en prennent alors la largeur, aux quatre cinquièmes au moins), ou celui que dessinent
       les rangées ensemble (le haut de la première, le bas de la dernière, les côtés de chacune) ;
     - une rangée ne porte pas de titre et ne dépasse pas le tiers de la fenêtre en hauteur (une section n'est pas une
       rangée), et une section à déplier n'est pas une liste.
     Une liste d'une seule rangée : l'unique `li` d'un `ul` ou d'un `ol` (ou `role=list`), dans un cadre, avec du texte
     hors de ses boutons. Une barre de boutons n'est jamais une liste : ses boutons sont côte à côte, ou passent à la
     ligne, et ne se posent pas l'un sous l'autre bord à bord ; une barre déclarée (`role=toolbar`, `tablist`, `menubar`,
     `radiogroup`) n'est pas lue. */
  const st=new Map(),style=e=>{let s=st.get(e);if(!s){s=getComputedStyle(e);st.set(e,s);}return s;};
  const trait=(e,c)=>{const s=style(e);return (parseFloat(s['border'+c+'Width'])||0)>=1&&!/^(none|hidden)$/.test(s['border'+c+'Style'])
    &&!/^(transparent|rgba\(.*,\s*0\))$/.test(s['border'+c+'Color']);};
  const BARRE='[role=toolbar],[role=tablist],[role=menubar],[role=radiogroup]',TITRE='h1,h2,h3,h4,h5,h6,[role=heading]';
  const rangees=new Set(),listes=[];
  const genre=(x,y)=>x.tagName===y.tagName&&(!x.classList.length&&!y.classList.length||[...x.classList].some(c=>y.classList.contains(c)));
  const dansUnCadre=(L,r,b)=>{
    for(let a=L,k=0;a&&k<4;a=a.parentElement,k++){
      if(['Top','Right','Bottom','Left'].every(c=>trait(a,c))&&b[0].width>=0.8*a.clientWidth)return true;
      if(a===zone)break;
    }
    return trait(r[0],'Top')&&trait(r[r.length-1],'Bottom')&&r.every(c=>trait(c,'Left')&&trait(c,'Right'));
  };
  const texteHorsBoutons=c=>{
    const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);
    for(let n=w.nextNode();n;n=w.nextNode())if(n.textContent.trim()&&!n.parentElement.closest(BOUTON))return true;
    return false;
  };
  const garder=(L,r)=>{
    const b=r.map(c=>c.getBoundingClientRect());
    if(b.some(x=>x.height>vh/3)||r.some(c=>c.matches(TITRE)||c.querySelector(TITRE))||!dansUnCadre(L,r,b))return;
    for(const c of r)rangees.add(c);
    listes.push((L.id?'#'+L.id:'')+(typeof L.className==='string'&&L.className?'.'+L.className.trim().split(/\s+/).join('.'):L.id?'':L.tagName.toLowerCase())+' : '+r.length+' rangée'+(r.length>1?'s':''));
  };
  for(const L of [zone,...zone.querySelectorAll('*')]){
    if(L.matches(BARRE+',details')||L.closest('svg,'+tableau))continue;
    const r=[...L.children].filter(c=>c.getClientRects().length&&!c.matches(BARRE));
    if(!r.length)continue;
    const b=r.map(c=>c.getBoundingClientRect());
    let debut=0;
    for(let i=1;i<=r.length;i++){
      if(i<r.length&&genre(r[i],r[i-1])&&b[i].height>0&&b[i-1].height>0&&Math.abs(b[i].top-b[i-1].bottom)<=2&&Math.abs(b[i].left-b[i-1].left)<=2
        &&Math.abs(b[i].width-b[i-1].width)<=2&&(trait(r[i-1],'Bottom')||trait(r[i],'Top')))continue;
      if(i-debut>=2)garder(L,r.slice(debut,i));
      debut=i;
    }
    if(r.length===1&&L.matches('ul,ol,[role=list]')&&r[0].matches('li,[role=listitem]')&&texteHorsBoutons(r[0]))garder(L,r);
  }
  const dansRangee=e=>{for(let a=e;a&&a!==document.body;a=a.parentElement)if(rangees.has(a))return true;return false;};
  /* mots et phrases : les textes hors des tableaux et des listes, rangés par leur bloc (l'ancêtre le plus proche qui
     n'est pas en ligne) ; les phrases longues d'une rangée ne sont pas des phrases d'explication */
  let nMots=0;const blocs=new Map();
  const enLigne=e=>/^inline/.test(getComputedStyle(e).display)&&!e.matches('button,[role=button],a.btn,label.btn,summary,input,select');
  const marche=document.createTreeWalker(zone,NodeFilter.SHOW_TEXT);
  for(let n=marche.nextNode();n;n=marche.nextNode()){
    const t=n.textContent;if(!t.trim())continue;
    const e=n.parentElement;if(!e||e.closest(horsTexte)||e.closest(tableau)||dansRangee(e))continue;
    if(!vu(e))continue;
    nMots+=mots(t);
    // Une phrase d'explication : du texte courant, pas l'étiquette d'un bouton, d'un champ ou d'un onglet.
    if(e.closest('button,[role=button],[role=tab],a.btn,label.btn,summary,label,legend,h1,h2,h3,h4,h5,h6,th'))continue;
    let b=e;while(b!==zone&&enLigne(b))b=b.parentElement;
    blocs.set(b,(blocs.get(b)||'')+t);
  }
  const longues=[];
  for(const t of blocs.values())for(const ph of t.replace(/\s+/g,' ').split(/(?<=[.!?…])\s+(?=\S)/))if(mots(ph)>=12)longues.push(ph.trim().slice(0,90));
  /* sections à déplier, où qu'elles soient */
  const deplier=[...zone.querySelectorAll('details,[aria-expanded]')].filter(vu)
    .map(e=>(e.tagName==='DETAILS'?(e.querySelector('summary')||e).textContent:e.textContent||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,50));
  /* boutons visibles, sans les gestes d'une rangée de liste ou de tableau (une rangée du corps : elle a une cellule de
     données) ni les étapes d'un schéma (dans un dessin) */
  const gestes={liste:0,tableau:0,schema:0},boutons=[];
  for(const e of zone.querySelectorAll(BOUTON)){
    if(!vu(e))continue;
    if(e.closest('svg')){gestes.schema++;continue;}
    if(dansRangee(e)){gestes.liste++;continue;}
    const tr=e.closest('tr,[role=row]');
    if(tr&&!tr.closest('thead')&&tr.querySelector('td,[role=cell],[role=gridcell]')){gestes.tableau++;continue;}
    boutons.push(dire(e,40));
  }
  /* colonnes du plus grand tableau */
  let colonnes=0,leTableau='';
  for(const t of [...zone.querySelectorAll(tableau)].filter(vu)){
    let n=0;
    if(t.tagName==='TABLE')for(const r of t.rows)n=Math.max(n,[...r.cells].reduce((s,c)=>s+(c.colSpan||1),0));
    else for(const r of t.querySelectorAll('[role=row]'))n=Math.max(n,r.querySelectorAll('[role=cell],[role=gridcell],[role=columnheader],[role=rowheader]').length);
    if(n>colonnes){colonnes=n;leTableau=(t.getAttribute('aria-label')||(t.caption&&t.caption.textContent)||t.className||t.tagName).toString().trim().slice(0,50);}
  }
  return {mesures:{mots:nMots,phrases:longues.length,deplier:deplier.length,boutons:boutons.length,colonnes},detail:{longues,deplier,boutons,leTableau,listes,gestes}};
}

/** L'écart d'une page au budget : ce qui dépasse, mesure par mesure (rien quand elle le tient). */
function ecartDe(id,m){
  const lim={...BUDGET,...(EXCEPTIONS[id]||{})},e={};
  for(const k of MESURES)if(m[k]>lim[k])e[k]=m[k]-lim[k];
  return e;
}
const lireDette=()=>JSON.parse(fs.readFileSync(FICHIER_DETTE,'utf8'));

// Lancé seul : le relevé de chaque page. Requis (tests/calage-page-browser.cjs) : la mesure, pour d'autres écrans.
if(require.main===module)(async()=>{
 const reecrire=process.argv.includes('--reecrire');
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],releve={},details={};
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const site=await F.charger(page,nav,URL_V1,{csv:F.volsDatesCsv(3,'2031-03-03'),pageId:'j-chiffres'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.onglets&&Sim.unite);
  await page.waitForTimeout(400);
  /** `ecran` : le nom du relevé, quand une page se mesure deux fois (« Planche retour », vide puis avec trois lignes). */
  const lire=async(id,zone='#workspace',ecran=id)=>{
    const r=await page.evaluate(mesurer,zone);
    assert.ok(r,id+' : la page se mesure');
    releve[ecran]=r.mesures;details[ecran]=r.detail;
    return r;
  };
  /** Les boutons d'une rangée (une liste, un tableau) ne comptent pas : ceux que portaient les exceptions d'avant le
   *  PROMPT 45c (les points de « Contrôles », les étapes de la vue « Étapes », le ✕ de « Planche retour ») sont des
   *  gestes d'une rangée. Cachés, le compte des boutons ne change pas ; celui des gestes baisse : la mesure les voyait. */
  const gestesDe=async(sel,r,ou)=>{
    if(!await page.locator(sel).count()){assert.equal(ou,'v-planche',ou+' : des gestes de rangée ('+sel+')');return;}
    await page.evaluate(s=>document.querySelectorAll(s).forEach(e=>e.style.setProperty('visibility','hidden')),sel);
    const sans=await page.evaluate(mesurer,'#workspace');
    await page.evaluate(s=>document.querySelectorAll(s).forEach(e=>e.style.removeProperty('visibility')),sel);
    const g=x=>x.detail.gestes.liste+x.detail.gestes.tableau;
    assert.equal(sans.mesures.boutons,r.mesures.boutons,ou+' : ses gestes de rangée ne comptent pas parmi les boutons — '+JSON.stringify(r.detail.boutons));
    assert.ok(g(r)>g(sans),ou+' : la mesure les voit comme gestes d’une rangée — '+JSON.stringify(r.detail.gestes)+' '+JSON.stringify(r.detail.listes));
  };
  // Les pages du menu : chaque entrée (une page, ou chaque onglet de son groupe), puis « Fichiers ».
  const pages=await page.evaluate(()=>OrlyOnglets.entrees().flatMap(o=>o.pages||[o.id]));
  for(const id of pages){
    await nav.aller(page,id,{relief:true,panneau:false});await page.waitForTimeout(id==='j-plan'?1200:450);
    assert.equal(await page.evaluate(()=>document.body.dataset.sous),id,id+' s’ouvre');
    const r=await lire(id);
    if(id==='mu-pas')await gestesDe('#mu-pas .ct-point button',r,id);
    if(id==='v-planche')await gestesDe('#vols-planche [data-pl-action="retirer"]',r,id);
  }
  // La vue « Étapes » de « Détails › Commandes » : un tableau, une colonne par service (retouche 45b.1 a).
  await nav.aller(page,'at-repas');await page.waitForTimeout(300);
  await page.locator('#at-repas-barre [data-at-action="repas-vue"][data-vue="etapes"]').click();await page.waitForTimeout(500);
  assert.ok(await page.locator('#at-etapes .qf-table tbody tr[data-classe]').count()>0,'la vue « Étapes » s’ouvre');
  await gestesDe('#at-etapes .qf-table tbody [data-qf="aller"]',await lire('at-repas-etapes'),'at-repas-etapes');
  await page.locator('#at-repas-barre [data-at-action="repas-vue"][data-vue="liste"]').click();await page.waitForTimeout(300);
  // La fiche d'un service, puis celle d'une de ses équipes, comme elles s'ouvrent.
  await nav.service(page,'prepa');await page.waitForTimeout(300);
  await lire('fiche-service');
  const equipe=await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.type==='manuel'&&a.service==='prepa').id);
  await nav.equipe(page,equipe);await page.waitForTimeout(300);
  await lire('fiche-equipe');
  // La fiche d'une commande (évolution 28 d), comme elle s'ouvre : un clic sur sa rangée, dans « Commandes ».
  await nav.aller(page,'mu-commandes');await page.waitForTimeout(300);
  await page.locator('#mu-commandes tr[data-co-commande="NORD/BC"] td').last().click();await page.waitForTimeout(400);
  assert.equal(await page.locator('#mu-commandes .cf[data-cf="NORD/BC"]').count(),1,'la fiche d’une commande s’ouvre');
  await lire('fiche-commande');
  // Le récap des temps (évolution 28 e) : la seconde vue de « Commandes ».
  await page.locator('#mu-commandes [data-co-vue="recap"]').click();await page.waitForTimeout(500);
  assert.equal(await page.locator('#mu-commandes #rg-recap table').count(),1,'le récap des temps s’ouvre');
  await lire('recap-commandes');
  // L'accueil : la marque, en haut du menu.
  await page.locator('#btn-accueil').click();await page.waitForTimeout(400);
  await lire('accueil','#view-accueil');
  // « Planche retour » avec trois lignes fictives, en dernier : le geste se lit dans « Contrôles » (« Dernier réglage
  // changé »), mesurée plus haut sans lui.
  await page.evaluate(l=>Sim.ateliers.changer(()=>{Sim.ateliers.state.materiel.planche=l;},'Une planche fictive.'),PLANCHE_FICTIVE);
  await nav.aller(page,'v-planche',{relief:true,panneau:false});await page.waitForTimeout(450);
  assert.equal(await page.locator('#vols-planche [data-pl-action="retirer"]').count(),3,'trois lignes, un ✕ chacune');
  await gestesDe('#vols-planche [data-pl-action="retirer"]',await lire('v-planche','#workspace','v-planche-lignes'),'v-planche-lignes');
  await site.effacer();await ctx.close();

  /* ---- le cliquet ---- */
  const dette=lireDette(),avant=dette.pages||{},trop=[],baisse=[],ecarts={};
  for(const id of Object.keys(releve)){
    const e=ecartDe(id,releve[id]);ecarts[id]=e;
    const d=avant[id]||{};
    for(const k of MESURES){
      const a=d[k]||0,n=e[k]||0;
      if(n>a)trop.push(id+' — '+k+' : '+releve[id][k]+' (budget '+(({...BUDGET,...(EXCEPTIONS[id]||{})})[k])+', dette '+a+')'
        +(k==='phrases'?' — '+JSON.stringify(details[id].longues):k==='deplier'?' — '+JSON.stringify(details[id].deplier):k==='boutons'?' — '+JSON.stringify(details[id].boutons):k==='colonnes'?' — '+details[id].leTableau:''));
      else if(n<a)baisse.push({id,k,a,n});
    }
  }
  for(const id of NEUVES)assert.ok(!avant[id],id+' : une page créée par l’évolution 26 n’a pas de dette');
  if(reecrire){
    const pagesNeuves={};
    for(const [id,d] of Object.entries(avant)){
      const e={};for(const k of MESURES){const v=Math.min(d[k]||0,(ecarts[id]||{})[k]||0);if(v>0)e[k]=v;}
      if(Object.keys(e).length)pagesNeuves[id]=e;
    }
    fs.writeFileSync(FICHIER_DETTE,JSON.stringify({...dette,pages:pagesNeuves},null,1)+'\n');
    console.log('charte-budget-browser : dette réécrite à la baisse ('+baisse.length+' écart(s) baissé(s)).');
  }
  assert.deepEqual(trop,[],'une page dépasse le budget de la charte au-delà de sa dette (tests/charte-dette.json) :\n'+trop.join('\n')
    +'\nLes écarts mesurés : '+JSON.stringify(ecarts));
  if(!reecrire)assert.deepEqual(baisse.map(b=>b.id+' — '+b.k+' : '+b.a+' → '+b.n),[],'un écart a baissé : réécrire la dette à la baisse (node tests/charte-budget-browser.cjs --reecrire)');
  assert.deepEqual(erreurs,[],'aucune erreur de page');
  const n=Object.keys(releve).length,dans=Object.values(ecarts).filter(e=>!Object.keys(e).length).length;
  console.log('charte-budget-browser : ok — '+n+' écrans mesurés à 1 366 × 768 (les pages du menu, la vue « Étapes », la planche à trois lignes, la fiche d’un service, celle d’une équipe, celle d’une commande, le récap des temps, l’accueil) ; '
    +dans+' tiennent le budget de la règle 8, les autres ne dépassent pas leur dette.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

module.exports={mesurer,BUDGET,EXCEPTIONS};
