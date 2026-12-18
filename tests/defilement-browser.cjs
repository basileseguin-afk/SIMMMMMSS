/* La page entière ne défile jamais (retour d'usage du 05/10 : « bug de
 * scrolling pour le service Plonge »). Seule la vue défile : l'en-tête et le
 * menu restent en place. Un texte pour lecteur d'écran (.sr-only), posé dans
 * une fiche longue, se calait sur la page et l'allongeait (fiche Plonge avec
 * son équipe, Barème par service) : la molette faisait alors remonter l'en-tête.
 * Toutes les pages, et chaque fiche de service, v1 et v2. Aucune page n'a de
 * « piège à molette » (07/10 : une zone qui garde la molette dans une zone qui
 * défile — Firefox et Safari bloquaient la Liste des services).
 * Et l'on n'est jamais « bloqué en bas » (retour d'usage du 05/10 : « quand je
 * scrolle tout en bas, après je ne peux plus remonter ») : la liste collante de
 * gauche (services, commandes) arrêtait la molette même arrivée au bout.
 * En version 1 (évolution 22 b), « Services et équipes » tient dans l'écran : la vue ne défile plus, chaque colonne (la
 * liste, la fiche) défile seule, et la molette sur l'une ne retient pas l'autre. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const VolsExemple=require('./vols-exemple.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];await VolsExemple.charger(page);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=()=>page.waitForTimeout(150);
 const deborde=()=>page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
 // La liste de gauche de la vue (services, commandes) : à 160 px du bord de la
 // vue, qui commence après la barre latérale (refonte du 08/10).
 const gauche=()=>page.evaluate(()=>Math.round(document.getElementById('barre').getBoundingClientRect().right)+160);
 try{
  for(const [fichier,version] of [['../index.html','v1'],['../v2/index.html','v2']]){
   await page.goto(pathToFileURL(path.resolve(__dirname,fichier)).href);await attendre();
   await page.evaluate(()=>localStorage.clear());await page.reload();await attendre();

   // 1. La plonge, avec son équipe : la fiche est longue, la page ne bouge pas.
   await nav.aller(page,'mu-services');
   await page.locator('#mu-services [data-mu-choisir=plonge]').click();await attendre();
   await page.locator('#mu-services [data-mu-action=equipe]').click();await page.waitForTimeout(300);
   assert.ok(await page.locator('#mu-services [data-at-champ]').count()>0,'l’équipe de plonge est là');
   assert.equal(await deborde(),0,version+' : la fiche de la plonge n’allonge pas la page');
   const v1=version==='v1';
   // v2 : c'est la vue qui défile. v1 : la vue tient dans l'écran, la fiche défile dans sa colonne.
   const vue=page.locator(v1?'#mu-services .se-fiche':'#view-ateliers');
   if(v1)assert.ok(await page.locator('#view-ateliers').evaluate(v=>v.scrollHeight<=v.clientHeight+1),version+' : la vue ne défile pas');
   assert.ok(await vue.evaluate(v=>v.scrollHeight>v.clientHeight),v1?'c’est la fiche qui défile, dans sa colonne':'c’est la vue qui défile');
   // La molette, sur la fiche puis sur l'en-tête (la barre du haut) : l'en-tête reste en place.
   await page.mouse.move(800,600);await page.mouse.wheel(0,800);await attendre();
   assert.ok(await vue.evaluate(v=>v.scrollTop)>0,'la fiche défile');
   await page.mouse.move(700,24);await page.mouse.wheel(0,400);await attendre();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollTop),0,version+' : l’en-tête ne remonte pas');
   assert.equal(await page.locator('#menu').evaluate(m=>Math.round(m.getBoundingClientRect().top)>=0),true);

   // 2. Descendu tout en bas sur la fiche, on remonte la molette sur la liste de
   //    gauche : arrivée en haut, la liste rend la main à la page.
   const remonte=async(id,svc)=>{
    await nav.aller(page,id);if(svc){await page.locator(`#mu-services [data-mu-choisir=${svc}]`).click();}await page.waitForTimeout(250);
    const v=page.locator('#view-'+await page.evaluate(()=>[...document.querySelectorAll('[id^="view-"]')].find(x=>x.offsetParent&&x.scrollHeight>x.clientHeight).id.slice(5)));
    await page.mouse.move(900,500);for(let k=0;k<12;k++){await page.mouse.wheel(0,600);await page.waitForTimeout(40);}await attendre();
    assert.ok(await v.evaluate(x=>x.scrollTop)>100,version+' : '+id+' descend');
    await page.mouse.move(await gauche(),500);for(let k=0;k<12;k++){await page.mouse.wheel(0,-600);await page.waitForTimeout(40);}await page.waitForTimeout(300);
    assert.equal(await v.evaluate(x=>x.scrollTop),0,version+' : '+id+' remonte, la souris sur la liste de gauche');
   };
   if(v1){
    // v1 : la fiche descend dans sa colonne ; la molette sur la liste ne la retient pas, et la page ne bouge pas.
    await nav.equipe(page,await page.evaluate(()=>Sim.ateliers.state.ateliers.find(a=>a.service==='plonge').id));
    const f=page.locator('#mu-services .se-fiche');
    await page.mouse.move(900,500);for(let k=0;k<12;k++){await page.mouse.wheel(0,600);await page.waitForTimeout(40);}await attendre();
    const bas=await f.evaluate(x=>x.scrollTop),fond=await f.evaluate(x=>x.scrollHeight-x.clientHeight);
    // (Évolution 49 : la fiche d'une équipe ne montre ses champs d'exception qu'au besoin ; plus courte, elle défile de
    // moins de 100 px à 1 440 × 900. Elle descend, jusqu'en bas.)
    assert.ok(bas>0&&bas>=fond-1,version+' : la fiche descend, jusqu’en bas ('+bas+' sur '+fond+' px)');
    await page.mouse.move(await gauche(),500);for(let k=0;k<12;k++){await page.mouse.wheel(0,-600);await page.waitForTimeout(40);}await page.waitForTimeout(300);
    assert.equal(await f.evaluate(x=>x.scrollTop),bas,version+' : la molette sur la liste ne remonte pas la fiche');
    assert.equal(await deborde(),0,version+' : et la page ne bouge pas');
    await page.mouse.move(900,500);for(let k=0;k<12;k++){await page.mouse.wheel(0,-600);await page.waitForTimeout(40);}await page.waitForTimeout(300);
    assert.equal(await f.evaluate(x=>x.scrollTop),0,version+' : la molette sur la fiche la remonte : on n’est pas bloqué en bas');
   }else await remonte('mu-services','plonge');
   if(v1){
    // v1 (évolution 22 c) : « Chemins » tient dans l'écran ; le chemin choisi descend dans sa colonne, et remonte ; la page ne bouge pas.
    // (PROMPT 45c e : sur la vue « Qui le suit », la plus longue ; avant, sous le schéma, ses sections repliées.)
    await nav.aller(page,'mu-flux');await page.waitForTimeout(250);await nav.sectionChemin(page,'suivi');
    const c=page.locator('#mu-flux .ch-fiche');
    await page.locator('#mu-flux .ch-compte').hover();for(let k=0;k<12;k++){await page.mouse.wheel(0,600);await page.waitForTimeout(40);}await attendre();
    assert.ok(await c.evaluate(x=>x.scrollTop)>100,version+' : le chemin descend dans sa colonne');
    assert.equal(await deborde(),0,version+' : la page ne bouge pas');
    for(let k=0;k<12;k++){await page.mouse.wheel(0,-600);await page.waitForTimeout(40);}await page.waitForTimeout(300);
    assert.equal(await c.evaluate(x=>x.scrollTop),0,version+' : et remonte');
   }else await remonte('at-chemins');

   // 2 bis. Sur la Liste des services, et sur chaque service de Services et
   //        équipes (retour d'usage du 07/10 : « le scroll ne marche pas sur la
   //        page liste services, vérifie sur tous les services ») : on descend,
   //        on remonte, la souris sur le contenu puis sur la liste de gauche.
   const bout=async(id,x)=>{const v=page.locator('#view-'+id);await v.evaluate(e=>{e.scrollTop=0;});
     await page.mouse.move(x,600);for(let k=0;k<10;k++){await page.mouse.wheel(0,500);await page.waitForTimeout(25);}await page.waitForTimeout(150);
     const bas=await v.evaluate(e=>[e.scrollTop,e.scrollHeight-e.clientHeight]);
     await page.mouse.move(await gauche(),600);for(let k=0;k<14;k++){await page.mouse.wheel(0,-500);await page.waitForTimeout(25);}await page.waitForTimeout(150);
     return [bas,await v.evaluate(e=>e.scrollTop)];};
   if(v1){
    // v1 (évolution 22 b) : « Liste des services » n'est plus une page ; la liste des services est la colonne de gauche
    // de « Services et équipes ». Elle défile seule : jusqu'en bas, puis elle remonte.
    await nav.aller(page,'mu-services');
    const l=page.locator('#mu-services .se-liste');await l.evaluate(e=>{e.scrollTop=0;});
    await page.mouse.move(await gauche(),600);for(let k=0;k<10;k++){await page.mouse.wheel(0,500);await page.waitForTimeout(25);}await page.waitForTimeout(150);
    const bas=await l.evaluate(e=>[e.scrollTop,e.scrollHeight-e.clientHeight]);
    assert.ok(bas[1]>0&&bas[0]>=bas[1]-2,version+' : la liste des services descend jusqu’en bas '+bas);
    for(let k=0;k<14;k++){await page.mouse.wheel(0,-500);await page.waitForTimeout(25);}await page.waitForTimeout(150);
    assert.equal(await l.evaluate(e=>e.scrollTop),0,version+' : et remonte');
   }else{
   await nav.aller(page,'u-services');
   {const [bas,haut]=await bout('flux',900);
    assert.ok(bas[1]>0&&bas[0]>=bas[1]-2,version+' : la Liste des services descend jusqu’en bas '+bas);assert.equal(haut,0,version+' : et remonte');}
   }
   await nav.aller(page,'mu-services');
   for(const s of await page.locator('#mu-services [data-mu-choisir]').evaluateAll(bs=>bs.map(x=>x.dataset.muChoisir))){
    await page.locator(`#mu-services [data-mu-choisir="${s}"]`).click();await page.waitForTimeout(150);
    if(v1){
     // v1 : la fiche de chaque service descend jusqu'en bas et remonte, dans sa colonne ; la vue ne défile jamais.
     const f=page.locator('#mu-services .se-fiche');
     await page.mouse.move(900,600);for(let k=0;k<10;k++){await page.mouse.wheel(0,500);await page.waitForTimeout(25);}await page.waitForTimeout(150);
     const bas=await f.evaluate(e=>[e.scrollTop,e.scrollHeight-e.clientHeight]);
     if(bas[1]>0)assert.ok(bas[0]>=bas[1]-2,version+' : '+s+' descend jusqu’en bas '+bas);
     for(let k=0;k<14;k++){await page.mouse.wheel(0,-500);await page.waitForTimeout(25);}await page.waitForTimeout(150);
     assert.equal(await f.evaluate(e=>e.scrollTop),0,version+' : '+s+' remonte');
     assert.ok(await page.locator('#view-ateliers').evaluate(v=>v.scrollHeight<=v.clientHeight+1&&v.scrollTop===0),version+' : '+s+' : la vue ne défile pas');
     continue;
    }
    const [bas,haut]=await bout('ateliers',900);
    if(bas[1]>0)assert.ok(bas[0]>=bas[1]-2,version+' : '+s+' descend jusqu’en bas '+bas);
    assert.equal(haut,0,version+' : '+s+' remonte, la souris sur la liste');
   }

   // 2 ter. Heures de travail : valider un temps ne ramène plus le tableau en haut
   //        (retour d'usage du 07/10 : « dès que je valide un horaire dans les
   //        man-hours, la page remonte »). Le tableau défile à part : sa place est gardée.
   //        v1 (évolution 22 b) : les temps par vol se règlent dans la fiche de chaque service, qui défile à part ; en
   //        valider un ne la ramène pas en haut.
   if(v1){
    // (La fiche tient dans l'écran sections repliées, évolution 22 b2 : ses temps dépliés, elle défile de quelques dizaines de pixels.
    // PROMPT 45c c : l'onglet « Temps par vol » seul tient à 900 px de haut ; à 560, la fiche défile.)
    await page.setViewportSize({width:1440,height:560});
    await nav.service(page,'cuisine');await nav.section(page,'temps');await attendre();
    const f=page.locator('#mu-services .se-fiche');
    const temps=page.locator('#mu-services .se-fiche [data-rg-champ=heures]').last();
    // (Un premier temps changé : la note « ce sont des temps par vol d'exemple » s'en va, et la fiche raccourcit d'autant.)
    await temps.fill('0.4');await temps.press('Enter');await page.waitForTimeout(400);
    await f.evaluate(z=>{z.scrollTop=z.scrollHeight;});await attendre();
    const ici=await f.evaluate(z=>z.scrollTop);
    assert.ok(ici>40,version+' : la fiche défile à part ('+ici+' px)');
    await temps.fill('0.3');await temps.press('Enter');await page.waitForTimeout(400);
    assert.equal(await page.evaluate(()=>Sim.reglages.etat.bareme.cuisine&&Object.values(Sim.reglages.etat.bareme.cuisine).includes(18)),true,version+' : le temps est gardé (0,3 h = 18 min)');
    assert.ok(Math.abs(await f.evaluate(z=>z.scrollTop)-ici)<40,version+' : après Entrée, la fiche reste où elle était');
    await page.setViewportSize({width:1440,height:900});await attendre();
   }else{
   await nav.aller(page,'rg-recap');await nav.deplier(page);await attendre();
   const zone=page.locator('#rg-recap .rg-recap-scroll');
   const maxi=await zone.evaluate(z=>z.scrollHeight-z.clientHeight);
   assert.ok(maxi>100,version+' : le tableau des minutes défile à part');
   await zone.evaluate(z=>{z.scrollTop=Math.round((z.scrollHeight-z.clientHeight)/2);});await attendre();
   const place=await zone.evaluate(z=>z.scrollTop);
   const champ=await page.evaluateHandle(()=>{const z=document.querySelector('#rg-recap .rg-recap-scroll'),q=z.getBoundingClientRect();
     return [...z.querySelectorAll('input[type=number]')].find(i=>{const r=i.getBoundingClientRect();return r.top>q.top+40&&r.bottom<q.bottom-10;});});
   await champ.asElement().fill('0.3');await champ.asElement().press('Enter');await page.waitForTimeout(400);
   // Entrée descend à la ligne suivante (étape 8) : le tableau la montre au besoin, sans remonter.
   assert.ok(Math.abs(await page.locator('#rg-recap .rg-recap-scroll').evaluate(z=>z.scrollTop)-place)<40,version+' : après Entrée, le tableau reste où il était');
   }

   // 3. Toutes les pages du menu.
   const ids=await page.evaluate(()=>Object.values(OrlyOnglets.ONGLETS).flat().map(o=>o.id).filter(id=>OrlyOnglets.partieDe(id)&&OrlyOnglets.pagesDe(OrlyOnglets.partieDe(id).id).some(x=>x.id===id)));
   // Et aucun piège à molette (07/10, Liste des services) : une zone qui « sait »
   // défiler et garde la molette (overscroll-behavior contain/none), posée dans
   // une zone qui défile. Chrome passe outre quand elle n'a rien à défiler ;
   // Firefox et Safari, non : la page ne bouge plus.
   const pieges=()=>page.evaluate(()=>{const sc=e=>/(auto|scroll)/.test(getComputedStyle(e).overflowY);
     const nom=e=>(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/)[0]:'')||e.tagName;const out=[];
     for(const e of document.querySelectorAll('body *')){if(e.offsetParent===null)continue;const st=getComputedStyle(e);
       if(!sc(e)||!/(contain|none)/.test(st.overscrollBehaviorY)||st.position==='fixed')continue;
       let x=e.parentElement;while(x&&x!==document.body){if(sc(x)&&x.scrollHeight>x.clientHeight+2){out.push(nom(e)+' dans '+nom(x));break;}x=x.parentElement;}}
     return out;});
   for(const id of ids){await nav.aller(page,id);assert.equal(await deborde(),0,version+' : '+id+' allonge la page');
     assert.deepEqual(await pieges(),[],version+' : '+id+' : une zone garde la molette');}

   // 4. Chaque fiche de service.
   await nav.aller(page,'mu-services');
   for(const s of await page.locator('#mu-services [data-mu-choisir]').evaluateAll(bs=>bs.map(x=>x.dataset.muChoisir))){
    await page.locator(`#mu-services [data-mu-choisir="${s}"]`).click();await attendre();
    assert.equal(await deborde(),0,version+' : la fiche de '+s+' allonge la page');
   }
  }
  assert.deepEqual(errors,[],'aucune erreur de page');
  console.log('defilement-browser : ok');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
