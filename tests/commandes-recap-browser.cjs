/* Évolution 28 (e) — « Commandes », le récap des temps (v1), à 1 366 × 768, sur l'unité fictive complète et un programme
 * daté fictif de trois jours où EST ne vole pas le deuxième jour :
 *   1. deux vues, « Liste » et « Récap des temps » ; le récap est le tableau de tous les temps (son panneau, ses champs) :
 *      une rangée par commande de la liste, une colonne par service, puis « Total par vol », « Vols », « Sur la journée » ;
 *      une ligne de total par service ; un seul bouton plein ; ni section à déplier ; la fenêtre ne défile pas, aucun
 *      texte sous 13 px, dans les deux thèmes ; changer de vue ne change pas la sauvegarde ;
 *   2. les valeurs du récap sont celles des fiches (le temps par vol de chaque étape, le total par vol, la journée) ;
 *   3. une valeur changée dans le récap se lit dans la fiche de la commande et dans celle de son service ; « ↶ » la défait ;
 *   4. le tableau n'existe qu'ici : l'entrée « Tous les temps par vol » de « Services et équipes », « Aller à… » (« Temps
 *      par vol », « Temps par vol par service ») et « Comparer avec les autres commandes » y mènent ;
 *   5. le jour où EST ne vole pas, ses commandes gardent leur rangée, avec « aucun vol ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const JOUR2='2031-03-04';
/** Le programme daté fictif, sans les vols d'EST le deuxième jour. */
const CSV=F.volsDatesCsv(3,'2031-03-03').split('\n').filter(l=>!(l.startsWith(JOUR2+',')&&l.split(',')[2]==='EST')).join('\n');
const M='#mu-commandes';

/** Les parties d'une sauvegarde, telles que sim.js les exporte (`PARTIES`). */
const CLES=[...fs.readFileSync(path.resolve(__dirname,'../sim.js'),'utf8').match(/const PARTIES = \[([\s\S]*?)\n\];/)[1].matchAll(/cle:\s*'([^']+)'/g)].map(m=>m[1]);
/** Dans la page : la sauvegarde telle que « Fichiers » l'exporte, sans sa date. */
const SAUVEGARDE=cles=>{const c={};for(const cle of cles){let b=null;try{b=localStorage.getItem(cle);}catch(e){/* indisponible */}
  if(!b)continue;c[cle]=JSON.parse(b);if(cle==='orly-plan-v3'&&window.OrlyPlanMenage)c[cle]=OrlyPlanMenage.sansStockagesVides(c[cle]).plan;}return c;};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const sauvegarde=()=>page.evaluate(SAUVEGARDE,CLES);
  const vue=async v=>{await nav.aller(page,'mu-commandes');await attendre(200);
    const b=page.locator(`${M} [data-co-vue="${v}"]`);if(await b.getAttribute('aria-pressed')!=='true'){await b.click();await attendre(400);}};
  const recap=page.locator(`${M} #rg-recap`);
  const champ=(s,id)=>recap.locator(`input[data-rg-champ="recap"][data-service="${s}"][data-classe="${id}"]`);
  const ouvrirFiche=async id=>{await vue('liste');await page.locator(`${M} tr[data-co-commande="${id}"] td`).last().click();await attendre(300);
    assert.equal(await page.locator(`${M} .cf[data-cf="${id}"]`).count(),1,id+' : sa fiche s’ouvre');};
  const annuler=async()=>{await page.locator('#btn-annuler').click();await attendre(700);};

  const site=await F.charger(page,nav,URL_V1,{sauvegarde:F.sauvegardeComplete(),csv:CSV,pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre();
  const depart=await sauvegarde();
  const liste=await page.evaluate(()=>[...document.querySelectorAll('#mu-commandes tr[data-co-commande]')].map(t=>t.dataset.coCommande));
  assert.ok(liste.length>=10);

  /* 1. Les deux vues. */
  assert.deepEqual(await page.locator(`${M} [data-co-vue]`).evaluateAll(l=>l.map(b=>[b.textContent,b.getAttribute('aria-pressed')])),[['Liste','true'],['Récap des temps','false']]);
  await vue('recap');
  assert.equal(await page.locator(`${M} .co-liste`).count(),0,'le récap prend la place de la liste');
  assert.equal(await page.locator(`${M} .co-recap > #rg-recap-panneau #rg-recap table`).count(),1,'le panneau du tableau de tous les temps, posé dans « Commandes »');
  assert.equal(await page.locator('#mu-services #rg-recap').count(),0);
  assert.deepEqual(await recap.locator('tr[data-co-recap]').evaluateAll(l=>l.map(t=>t.dataset.coRecap)),liste,'une rangée par commande de la liste, dans son ordre');
  const tetes=await recap.locator('thead th').allInnerTexts();
  const services=await page.evaluate(()=>{const r=OrlyEchanges.recapManMinutes(Sim.reglages.contexteRecap());return r.colonnes.map(c=>c.nom);});
  assert.deepEqual(tetes.map(t=>t.trim()),['Commande',...services,'Total par vol','Vols','Sur la journée'],'une colonne par service, puis les trois totaux');
  assert.match(await recap.locator('tfoot th').innerText(),/Total sur la journée/);
  assert.equal(await recap.locator('tfoot td').count(),services.length+3,'une ligne de total : chaque service');
  assert.equal(await page.locator(`${M} details,${M} [aria-expanded]`).evaluateAll(l=>l.filter(e=>e.getClientRects().length).length),0,'pas de section à déplier');
  const pleins=await page.evaluate(()=>{const a=getComputedStyle(document.documentElement).getPropertyValue('--ds-accent').trim(),s=document.createElement('span');s.style.color=a;document.body.append(s);const c=getComputedStyle(s).color;s.remove();
    return [...document.querySelectorAll('#workspace button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).backgroundColor===c).map(b=>b.textContent.trim());});
  assert.deepEqual(pleins,['+ Ajouter une compagnie'],'un seul bouton plein');
  for(const theme of ['clair','sombre']){
    const lu=await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;
      const petits=[],m=document.createTreeWalker(document.querySelector('#mu-commandes'),NodeFilter.SHOW_TEXT);
      for(let n=m.nextNode();n;n=m.nextNode()){const e=n.parentElement;if(!n.textContent.trim()||!e.getClientRects().length||e.closest('option,.sr-only'))continue;
        if(parseFloat(getComputedStyle(e).fontSize)<12.95)petits.push(n.textContent.trim().slice(0,30));}
      return {petits,haut:document.scrollingElement.scrollHeight-innerHeight,large:document.scrollingElement.scrollWidth-innerWidth};},theme);
    assert.deepEqual(lu,{petits:[],haut:0,large:0},'le récap, thème '+theme+' : aucun texte sous 13 px, la fenêtre ne défile pas');
  }
  await page.evaluate(()=>{delete document.documentElement.dataset.theme;});
  await page.locator('#rg-recap-filtre').fill('NORD');await attendre(300);
  assert.ok((await recap.locator('tr[data-co-recap]').evaluateAll(l=>l.map(t=>t.dataset.coRecap))).every(id=>id.startsWith('NORD/')),'« Chercher » filtre les rangées');
  await page.locator('#rg-recap-filtre').fill('');await attendre(300);
  await vue('liste');await vue('recap');
  assert.deepEqual(await sauvegarde(),depart,'changer de vue, chercher : la sauvegarde ne change pas');

  /* 2. Les valeurs du récap sont celles des fiches. */
  const deLaFiche=()=>page.evaluate(()=>{const f=document.querySelector('#mu-commandes .cf'),out={};
    for(const r of f.querySelectorAll('tr[data-cf-etape]')){const i=r.querySelector('.cf-temps input'),t=r.querySelector('.cf-temps');
      out[r.dataset.cfEtape]=i?(i.value||i.placeholder):(t.querySelector('.cf-repris')||t).textContent.replace(/ h.*$/s,'').trim();}
    return {etapes:out,total:f.querySelector('.cf-total').textContent.trim()};});
  const duRecap=id=>page.evaluate(id=>{const r=document.querySelector('#rg-recap tr[data-co-recap="'+id+'"]'),out={};
    const tetes=[...document.querySelectorAll('#rg-recap thead th')].map(t=>t.textContent.trim()),ids=OrlyEchanges.recapManMinutes(Sim.reglages.contexteRecap()).colonnes.map(c=>c.id);
    for(const i of r.querySelectorAll('input[data-rg-champ]'))out[i.dataset.service||'debit:'+i.dataset.atelier]=i.value?String(i.value).replace('.',','):i.placeholder;
    for(const c of r.querySelectorAll('td.rgr.case')){const k=ids[[...r.cells].indexOf(c)-1];out[k]=c.textContent.trim();}
    const cases=[...r.cells];return {etapes:out,parVol:cases[cases.length-3].textContent,jour:cases[cases.length-1].textContent,tetes};},id);
  for(const id of ['NORD/BC','EST/YC','SUD/CREW']){
    await ouvrirFiche(id);const f=await deLaFiche();
    await vue('recap');const r=await duRecap(id);
    assert.equal(f.total,'Total par vol '+r.parVol+' h · Sur la journée '+r.jour+' h',id+' : le total par vol et la journée, ceux de sa fiche');
    for(const [s,v] of Object.entries(r.etapes)){if(s.startsWith('debit:')||!(s in f.etapes))continue;
      assert.equal(String(f.etapes[s]).replace('.',','),v,id+' · '+s+' : le temps par vol, celui de sa fiche');}
    assert.ok(Object.keys(r.etapes).some(s=>s in f.etapes),id+' : au moins une étape comparée');
  }

  /* 3. Une valeur changée dans le récap : la fiche de la commande et celle de son service la lisent ; « ↶ » la défait. */
  await vue('recap');
  await champ('cuisine','NORD/BC').fill('0.8');await page.keyboard.press('Tab');await attendre(900);
  assert.equal(await page.evaluate(()=>Sim.reglages.etat.bareme.cuisine['NORD/BC']),48,'la valeur à elle, en minutes');
  assert.equal(await champ('cuisine','NORD/BC').inputValue(),'0.8');
  await ouvrirFiche('NORD/BC');
  assert.equal(await page.locator(`${M} .cf input[data-rg-champ="recap"][data-service="cuisine"][data-classe="NORD/BC"]`).inputValue(),'0.8','la fiche de la commande la lit');
  await nav.service(page,'cuisine');await nav.section(page,'temps');
  assert.equal(await page.locator('#mu-services [data-mu-section="temps"] input[data-rg-champ="heures"][data-cle="NORD/BC"]').inputValue(),'0.8','« Ses temps par vol » de son service la lit');
  await annuler();
  assert.deepEqual(await sauvegarde(),depart,'« ↶ » : la sauvegarde d’avant');

  /* 4. Le tableau n'existe qu'ici : l'entrée de « Services et équipes », « Aller à… » et « Comparer » y mènent. */
  const auRecap=async quoi=>{
    assert.equal(await page.evaluate(()=>document.body.dataset.sous),'mu-commandes',quoi+' : « Commandes »');
    assert.equal(await page.locator(`${M} [data-co-vue="recap"]`).getAttribute('aria-pressed'),'true',quoi+' : le récap des temps');
    assert.equal(await recap.locator('tr[data-co-recap]').count(),liste.length);
  };
  await vue('liste');
  await nav.aller(page,'mu-services');await attendre(200);
  // (PROMPT 45c c : un lien en tête de la page, plus une entrée de la liste des services.)
  const entree=page.locator('.at-actions .se-vers-temps');
  assert.equal((await entree.innerText()).trim(),'Tous les temps par vol : Commandes →');
  assert.equal(await entree.isVisible(),true,'le lien est en tête de « Services et équipes »');
  await entree.click();await attendre(500);
  await auRecap('le lien « Tous les temps par vol »');
  for(const nom of ['Temps par vol','Temps par vol par service']){
    await vue('liste');await nav.aller(page,'mu-flux');await attendre(200);
    await nav.parNom(page,nom);await attendre(500);
    await auRecap('« Aller à… » '+nom);
  }
  assert.deepEqual(await page.evaluate(()=>['rg-recap','rg-minutes'].map(id=>OrlyOnglets.resoudre(id))),['mu-commandes','mu-commandes']);
  await ouvrirFiche('OUEST/PC');
  await page.locator(`${M} .cf [data-cf-action="comparer"]`).click();await attendre(500);
  await auRecap('« Comparer avec les autres commandes »');
  assert.equal(await recap.locator('tr.choisie[aria-current="true"]').getAttribute('data-co-recap'),'OUEST/PC','sa rangée, choisie');
  assert.deepEqual(await sauvegarde(),depart,'les chemins vers le récap ne changent rien');

  /* 5. Le jour où EST ne vole pas : ses commandes gardent leur rangée, avec « aucun vol ». */
  await nav.aller(page,'v-programme');await attendre(200);
  await page.locator('#periode-jour').selectOption(JOUR2);await attendre(700);
  await vue('recap');
  assert.deepEqual(await recap.locator('tr[data-co-recap]').evaluateAll(l=>l.map(t=>t.dataset.coRecap)),liste,'les mêmes rangées, le jour où EST ne vole pas');
  const est=await recap.locator('tr[data-co-recap^="EST/"]').evaluateAll(l=>l.map(t=>t.querySelector('.rg-recap-vols').textContent));
  assert.ok(est.length&&est.every(t=>t==='aucun vol'),'les commandes d’EST : « aucun vol »');

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  await site.effacer();
  console.log('OK commandes-recap : « Commandes » a deux vues ; le récap est le tableau de tous les temps, une rangée par commande de la liste, une colonne par service, trois totaux et une ligne de total ; ses valeurs sont celles des fiches ; une valeur changée s’y lit dans la fiche de la commande et dans celle de son service ; l’entrée de « Services et équipes », « Aller à… » et « Comparer » y mènent ; une commande sans vol ce jour garde sa rangée, « aucun vol »');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
