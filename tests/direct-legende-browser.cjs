/* Prompt 45b (g) — la légende d'« En direct » ne se déplie plus (v1), à 1 366 × 768 et 1 920 × 1 080, dans les deux
 * thèmes, sur l'unité fictive. Jusqu'au prompt 45b, c'était un coin à déplier sur la toile (correction 21 d) ; elle est
 * maintenant derrière le « ? » de la page, dans son panneau à côté :
 *   — à l'ouverture, rien ne se déplie sur la page et rien ne couvre la toile que la barre de la caméra ; la légende ne se
 *     voit pas ; aucun choix n'est gardé dans ce navigateur ;
 *   — le « ? » ouvre le panneau à côté de la toile (jamais dessus) : les personnes, ce qui circule et la tranche d'un
 *     chariot, dans l'ordre d'avant ; la phrase sur les réglages, le moteur et la mise en scène ; les gestes de la caméra ;
 *   — un seul panneau à côté : l'aide ouverte, « En ce moment › » se dit fermé ; ce bouton (ou un service choisi) rouvre
 *     son panneau et referme l'aide ; Échap et « Fermer » referment l'aide ;
 *   — la toile garde sa place et sa taille, l'aide ouverte ou fermée ; « Plein écran » garde l'aide ouverte ;
 *   — à plat, la page n'a pas de « ? » (le plan a sa légende) ;
 *   — RETOUCHE 52.1 (c) : la ligne des bulles « … » dit « par équipe ou par service », en moins de 12 mots ;
 *     RETOUCHE 52.2 (f) : « par équipe, service ou zone », toujours en moins de 12 mots ;
 *   — RETOUCHE 52.2 (c 6) : le petit chariot d'inox porte la pastille carrée d'une compagnie, à sa couleur (celle de la
 *     scène) ; la ligne dit « à la couleur de sa compagnie », en moins de 12 mots ; le chariot d'équipement a son bandeau
 *     en plus.
 * Chaque étape attend son effet, pas un délai. Unité, équipes et vols fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const ANCIENNE_CLE='ory-ui-direct-legende';
// Évolution 40 : la légende garde ses mots et gagne les deux signes des bulles, entre les personnes et ce qui circule.
const ORDRE=['au travail','sans travail','en pause, en appui ou en chemin','… sans travail : leur nombre, par équipe, service ou zone','II en pause : leur nombre, sur l’aire de pause','chariot : à la couleur de sa compagnie','équipement : un bandeau en plus','retour sale'];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 try{
  for(const [largeur,hauteur] of [[1366,768],[1920,1080]])for(const theme of ['clair','sombre']){
   const V=largeur+' × '+hauteur+', thème '+theme+' : ';
   const ctx=await browser.newContext({viewport:{width:largeur,height:hauteur},deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await ctx.newPage(),erreurs=[];
   page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
   const pret=()=>page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.direct&&!!Sim.ateliers.resultat&&Sim.direct.etatVue().images>0&&Sim.direct.etatVue().zones.length>0);
   const stable=async()=>{await page.waitForFunction(()=>{const e=Sim.direct.etatVue(),c=document.getElementById('direct-toile');return !e.enMouvement&&e.ecran.w===c.clientWidth&&e.ecran.h===c.clientHeight;});
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
   /** Ce qui se voit : la page, la toile, l'aide, « En ce moment ». */
   const etat=()=>page.evaluate(cle=>{const r=el=>{const q=el.getBoundingClientRect();return {x0:q.left,y0:q.top,x1:q.right,y1:q.bottom,w:q.width,h:q.height};};
     const t=r(document.getElementById('direct-toile')),aide=document.getElementById('page-aide'),leg=document.getElementById('direct-legende');
     // Ce qui se pose sur la toile : tout élément visible de #direct qui n'est pas la toile et la recouvre.
     const dessus=[...document.querySelectorAll('#direct > *')].filter(e=>e.id!=='direct-toile'&&e.checkVisibility()).map(e=>e.id||e.className);
     const b=document.getElementById('btn-en-ce-moment'),q=document.getElementById('page-aide-btn');
     return {toile:t,dessus,details:document.querySelectorAll('#direct details').length,coin:!!document.getElementById('direct-coin'),
       legende:leg.checkVisibility(),dansAide:aide.contains(leg),aide:aide.checkVisibility(),aideR:aide.checkVisibility()?r(aide):null,
       q:q.checkVisibility(),qPresse:q.getAttribute('aria-pressed'),ecm:!document.body.classList.contains('sans-en-ce-moment')&&document.getElementById('en-ce-moment').checkVisibility(),
       ecmPresse:b.getAttribute('aria-pressed'),choix:localStorage.getItem(cle)};},ANCIENNE_CLE);
   try{
    const x=await F.charger(page,nav,URL,{pageId:'j-plan',relief:true});await pret();
    if(theme==='sombre')await page.evaluate(()=>{document.documentElement.dataset.theme='sombre';});
    await page.evaluate(()=>{localStorage.removeItem('ory-ui-direct-legende');localStorage.removeItem('ory-ui-en-ce-moment');});
    await page.reload();await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.direct&&!!Sim.ateliers.resultat);
    if(theme==='sombre')await page.evaluate(()=>{document.documentElement.dataset.theme='sombre';});
    await nav.aller(page,'j-plan',{relief:true,panneau:false});await pret();await stable();

    // 1. À l'ouverture : rien à déplier, rien sur la toile que la barre de la caméra ; la légende ne se voit pas.
    const e0=await etat();
    assert.deepEqual([e0.details,e0.coin,e0.legende,e0.dansAide,e0.aide],[0,false,false,true,false],V+'plus de coin « Légende » : elle est dans l’aide de la page');
    assert.deepEqual(e0.dessus,['direct-cmd'],V+'sur la toile, la barre de la caméra seule : '+e0.dessus.join(', '));
    assert.deepEqual([e0.q,e0.qPresse,e0.choix],[true,'false',null],V+'le « ? » est là, fermé ; rien n’est gardé');

    // 2. Le « ? » ouvre l'aide à côté de la toile : la légende, dans l'ordre d'avant, la phrase, les gestes.
    await page.locator('#page-aide-btn').click();
    await page.waitForFunction(()=>document.getElementById('direct-legende').checkVisibility());await stable();
    const e1=await etat();
    assert.deepEqual([e1.aide,e1.legende,e1.qPresse,e1.ecm,e1.ecmPresse],[true,true,'true',false,'false'],V+'l’aide ouverte ; « En ce moment › » se dit fermé');
    assert.ok(e1.aideR.x0>=e1.toile.x1-0.5,V+'l’aide à côté de la toile, jamais dessus : '+JSON.stringify([e1.aideR,e1.toile]));
    assert.deepEqual(e1.dessus,['direct-cmd'],V+'rien de plus sur la toile');
    const lue=await page.evaluate(()=>({items:[...document.querySelectorAll('#direct-legende > span:not(.dl-sep):not(.dl-tranche)')].map(s=>s.textContent.trim()),
      tranche:document.getElementById('direct-tranche').textContent,note:document.getElementById('direct-note').innerText,aide:document.getElementById('direct-aide').innerText,
      couleurs:['.dl-travail','.dl-attente','.dl-neutre','.dl-pastille','.dl-equipement','.dl-sale'].map(s=>getComputedStyle(document.querySelector('#direct-legende '+s)).backgroundColor),
      titre:document.querySelector('.page-aide-corps[data-sous="j-plan"] h3').textContent,
      // Le petit chariot : son corps d'inox et ses pastilles, aux couleurs de la scène (les jetons --dv-… de la légende).
      chariot:(()=>{const l=document.getElementById('direct-legende'),cs=getComputedStyle(l),sonde=document.createElement('span');l.appendChild(sonde);
        const lu=j=>{sonde.style.color='var(--dv-'+j+')';return getComputedStyle(sonde).color;};
        const r={corps:getComputedStyle(l.querySelector('.dl-chariot')).backgroundColor,inox:lu('chariot'),pastilles:[...l.querySelectorAll('.dl-pastille')].map(e=>getComputedStyle(e).backgroundColor),cies:[lu('cie-1'),lu('cie-8')]};sonde.remove();return r;})()}));
    assert.deepEqual(lue.items,ORDRE,V+'les personnes, puis ce qui circule');
    // RETOUCHE 52.1 (c) : la ligne des bulles « … » dit la règle d'une zone chargée en moins de 12 mots.
    assert.ok(ORDRE[3].replace(/[…:,]/g,' ').split(/\s+/).filter(Boolean).length<12,V+'la ligne des bulles « … » en moins de 12 mots');
    assert.match(lue.tranche,/^un chariot = \d+ repas$/,V+'la tranche d’un chariot');
    assert.equal(lue.titre,'Légende');
    assert.match(lue.note,/^Les équipes et le nombre de personnes sont ceux de vos réglages/,V+'la phrase des réglages, du moteur et de la mise en scène');
    assert.match(lue.aide,/Glisser : se déplacer/,V+'les gestes de la caméra');
    assert.ok(lue.couleurs.every(c=>c&&c!=='rgba(0, 0, 0, 0)'),V+'chaque pastille a sa couleur : '+lue.couleurs.join(', '));
    assert.equal(new Set(lue.couleurs.slice(3)).size,3,V+'trois couleurs pour ce qui circule');
    // RETOUCHE 52.2 (c 6) : un chariot d'inox, la pastille d'une compagnie à sa couleur ; « à la couleur de sa compagnie »
    // en moins de 12 mots.
    assert.equal(lue.chariot.corps,lue.chariot.inox,V+'le petit chariot en inox');
    assert.deepEqual(lue.chariot.pastilles,lue.chariot.cies,V+'ses pastilles aux couleurs de compagnie de la scène');
    assert.ok(ORDRE[5].includes('à la couleur de sa compagnie')&&ORDRE[5].replace(/[…:,]/g,' ').split(/\s+/).filter(Boolean).length<12,V+'« à la couleur de sa compagnie », en moins de 12 mots');

    // 3. Un seul panneau à côté : « En ce moment › » rouvre son panneau et referme l'aide ; le « ? » fait l'inverse.
    await page.locator('#btn-en-ce-moment').click();
    await page.waitForFunction(()=>document.getElementById('page-aide').hidden&&document.getElementById('en-ce-moment').checkVisibility());
    const e2=await etat();
    assert.deepEqual([e2.aide,e2.qPresse,e2.ecm,e2.ecmPresse],[false,'false',true,'true'],V+'« En ce moment › » : son panneau, plus l’aide');
    await page.locator('#page-aide-btn').click();
    await page.waitForFunction(()=>!document.getElementById('page-aide').hidden);
    const e3=await etat();
    assert.deepEqual([e3.aide,e3.ecm,e3.ecmPresse],[true,false,'false'],V+'le « ? » : l’aide, plus « En ce moment »');
    // Échap referme l'aide ; « En ce moment » revient comme il était.
    await page.locator('#page-aide-btn').focus();await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.getElementById('page-aide').hidden);
    const e4=await etat();
    assert.deepEqual([e4.aide,e4.ecm,e4.ecmPresse],[false,true,'true'],V+'Échap : l’aide fermée, « En ce moment » revenu');
    // Un service choisi dans la scène ouvre son détail dans « En ce moment » : l'aide se referme.
    await page.locator('#btn-en-ce-moment').click();await page.waitForFunction(()=>document.body.classList.contains('sans-en-ce-moment'));
    await page.locator('#page-aide-btn').click();await page.waitForFunction(()=>!document.getElementById('page-aide').hidden);
    // Un clic au centre d'une zone de la toile, comme à la main.
    const ou=await page.evaluate(()=>{const c=document.getElementById('direct-toile');
      for(const z of Sim.direct.site.zones){const [X,Y]=Sim.direct.ecranDe(z.x+z.w/2,z.y+z.h/2,0);if(X>40&&Y>40&&X<c.clientWidth-40&&Y<c.clientHeight-80)return [X,Y];}return null;});
    assert.ok(ou,V+'une zone à l’écran');
    const bt=await page.locator('#direct-toile').boundingBox();await page.mouse.click(bt.x+ou[0],bt.y+ou[1]);
    await page.waitForFunction(()=>document.getElementById('page-aide').hidden&&!document.body.classList.contains('sans-en-ce-moment'));

    // 4. La toile garde sa taille quand l'aide prend la place de « En ce moment » ; « Plein écran » garde l'aide ouverte.
    await page.locator('#page-aide-btn').click();await page.waitForFunction(()=>!document.getElementById('page-aide').hidden);await stable();
    const avecAide=(await etat()).toile;
    await page.locator('#btn-en-ce-moment').click();await page.waitForFunction(()=>document.getElementById('page-aide').hidden);await stable();
    const avecPanneau=(await etat()).toile;
    assert.ok(Math.abs(avecAide.w-avecPanneau.w)<=Math.max(2,avecPanneau.w*0.12),V+'la toile, l’aide ou « En ce moment » ouverts : '+Math.round(avecAide.w)+' / '+Math.round(avecPanneau.w)+' px');
    await page.locator('#page-aide-btn').click();await page.waitForFunction(()=>!document.getElementById('page-aide').hidden);
    await page.locator('#direct-plein').click();await page.waitForFunction(()=>document.body.classList.contains('direct-plein'));await stable();
    const plein=await etat();
    assert.ok(plein.aide&&plein.legende&&plein.aideR.x0>=plein.toile.x1-0.5,V+'« Plein écran » : l’aide reste à côté de la toile');
    await page.locator('#direct-plein').click();await page.waitForFunction(()=>!document.body.classList.contains('direct-plein'));
    await page.locator('#page-aide-fermer').click();await page.waitForFunction(()=>document.getElementById('page-aide').hidden);

    // 5. À plat, la page n'a pas de « ? » : la légende de la scène n'y a pas cours.
    await nav.vueDuPlan(page,'plat');
    await page.waitForFunction(()=>document.body.dataset.direct!=='relief');
    assert.equal(await page.locator('#page-aide-btn').isVisible(),false,V+'à plat, pas de « ? »');
    await nav.vueDuPlan(page,'relief');await pret();
    assert.equal(await page.locator('#page-aide-btn').isVisible(),true,V+'revenu en relief, le « ? »');
    assert.equal(await page.evaluate(c=>localStorage.getItem(c),ANCIENNE_CLE),null,V+'aucun choix de légende gardé');

    x.effacer();
    assert.deepEqual(erreurs,[],V+erreurs.join(' | '));
   }finally{await ctx.close();}
  }
  console.log('direct-legende-browser : ok — à 1 366 × 768 et 1 920 × 1 080, dans les deux thèmes : plus de coin « Légende » à déplier, rien sur la toile que la barre de la caméra ; le « ? » ouvre l’aide à côté de la toile (la légende dans son ordre, la tranche d’un chariot, la phrase, les gestes) ; un seul panneau à côté (« En ce moment › », un service choisi, Échap) ; « Plein écran » garde l’aide ; à plat, pas de « ? ».');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
