/* Retouche 44.1 (f) — à 0 vol, une commande fixe se lit (sim.js, vols-page.js). L'unité fictive complète, avec CANTINE,
 * une compagnie « Fixe, sans vol » (80 en Économie du lundi au vendredi, à 11:30), que le montage et l'armement
 * préparent ; aucun vol. À 1 366 × 768 :
 *   1. la journée n'a que les départs fixes. Chaque page de « Lire » au menu montre son contenu, sans le message, sans
 *      erreur de page et sans défilement de la fenêtre, et ses chiffres sont ceux de la journée calculée. La barre du haut
 *      dit « commandes fixes seules », avec son infobulle, de la couleur et de la graisse de « aucun vol » ; un clic mène à
 *      « Programme des vols ». Rien d'autre ne change à 0 vol : le nombre de vols reste 0, « Charger des vols d'exemple »
 *      reste proposé, l'étape des vols de l'accueil reste « à faire », « Contrôles » garde « il ne manque que les vols ».
 *      L'unité garde ce que sa sauvegarde disait : l'effectif saisi de chaque équipe, les commandes de chacune ;
 *   2. restaurée, chaque page de « Lire » visitée, puis réexportée : le fichier est celui de la sauvegarde, à la date près ;
 *   3. la commande fixe retirée : le message revient sur chaque page, la barre du haut dit « aucun vol », comme avant la
 *      retouche ; ↶ la remet ;
 *   4. ses jours tous décochés : de même ; un jour recoché : elle se lit de nouveau ;
 *   5. un import : « vols importés » ; « Retirer les vols » : de nouveau « commandes fixes seules », sans le message ;
 *   6. le mot : 13 px au moins, 24 px de haut au moins, 4,5:1 dans les deux thèmes ; à 1 100 et 1 024 px de large, il
 *      reste entier, sur une ligne, dans la barre, qui ne déborde pas ; la fenêtre ne défile pas.
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const OPTIONS={headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})};
const MESSAGE='Aucun vol. Importez votre programme pour lire cette page.';
/** Les pages de « Lire » sans programme daté (« Période » n'est au menu qu'avec lui). */
const LIRE=['j-chiffres','j-plan','at-planning','at-repas','v-departs','j-stocks','j-details','j-comparer'];
const MOT={fixes:'commandes fixes seules',aucun:'aucun vol'};
const TITRE={fixes:'Aucun vol importé : la journée ne montre que les commandes fixes. Ouvrir « Programme des vols ».',
  aucun:'Aucun vol n’est chargé : importez votre programme. Ouvrir « Programme des vols ».'};
/** L'unité fictive complète, et CANTINE, une commande fixe, sans vol. */
const SAUVEGARDE=(()=>{const s=F.sauvegardeComplete(),st=s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a=>a.id==='mo').lots.push(['CANTINE/YC']);
  st.ateliers.find(a=>a.id==='ar').lots.push(['CANTINE/@ARM']);
  st.compagnies=[...st.compagnies,{nom:'CANTINE',classes:['YC'],fixe:{YC:{quantite:80,jours:[1,2,3,4,5],heure:'11:30'}}}];
  return s;})();

/** Ce que la page tient des vols. */
const vols=page=>page.evaluate(()=>({nom:document.getElementById('source-label').textContent,compte:document.getElementById('source-count').textContent,n:Sim.dataCourante.length,
  exemple:!document.getElementById('vols-exemple').hidden,retirer:!document.getElementById('vols-retirer').hidden,entree:localStorage.getItem('ory-vols-v1')}));
/** La barre du haut : son état, son mot, son infobulle, sa couleur et sa graisse. */
const barre=page=>page.evaluate(()=>{const b=document.getElementById('vols-origine'),s=getComputedStyle(b);
  return {etat:b.dataset.etat,mot:b.textContent.trim(),titre:b.title,couleur:s.color,graisse:s.fontWeight};});
/** Ce que la page montre : le message de 0 vol, ce qui reste visible dans la zone de travail, la fenêtre qui défile. */
const ecran=page=>page.evaluate(()=>{const vu=e=>e.getClientRects().length>0,a=document.getElementById('aucun-vol');
  return {message:vu(a)?a.querySelector('p').textContent:null,
    reste:[...document.querySelectorAll('#workspace>.col-plan>*,#workspace>aside')].filter(vu).map(e=>e.id).filter(id=>id!=='tete-page'&&id!=='aucun-vol'),
    intro:[...document.querySelectorAll('#tete-page .view-intro')].some(vu),sous:document.body.dataset.sous,defile:document.scrollingElement.scrollHeight-innerHeight};});
/**
 * Dans la page : les chiffres que la page de « Lire » ouverte montre, et ceux de la journée calculée (le résultat du
 * moteur, ses réponses, les départs fixes) — les mêmes, attendus égaux.
 */
const CHIFFRES=id=>{
  const r=Sim.ateliers.resultat,texte=document.getElementById('workspace').innerText.replace(/\s+/g,' ');
  const lu=re=>{const m=texte.match(re);return m?m.slice(1):null;},un=x=>String(Math.round(x*10)/10).replace('.',',');
  const repas=(r.classes||[]).filter(c=>!String(c.id).includes('/@')),equipement=(r.classes||[]).filter(c=>String(c.id).includes('/@'));
  switch(id){
   case 'j-chiffres':{const t=Sim.reponses().personnes.total;
    return {vu:lu(/Personnes dans la journée ([\d,]+) il en faut (\d+)/),attendu:[un(t.presents),String(t.besoin)]};}
   case 'j-plan':return {vu:lu(/commandes prêtes jusqu’ici : \d+ sur (\d+)/),attendu:[String((r.classes||[]).length)]};
   case 'at-planning':{const lignes=[...document.querySelectorAll('#view-ateliers .pg-ligne[data-equipe]')].filter(e=>e.getClientRects().length);
    return {vu:lignes.map(e=>e.dataset.equipe+' '+e.querySelector('.pg-pers').textContent),
      attendu:lignes.map(e=>{const a=r.ateliers.find(x=>x.id===e.dataset.equipe);return a.id+' '+a.personnes+' pers.';}),
      avecLots:[...new Set((r.lots||[]).filter(l=>l.fin>l.debut&&!l.dispo).map(l=>l.atelier))].filter(a=>!lignes.some(e=>e.dataset.equipe===a))};}
   case 'at-repas':return {vu:lu(/Commandes de repas à l’heure (\d+) sur (\d+) Commandes d’équipement à l’heure (\d+) sur (\d+)/),
    attendu:[repas.length,repas.length,equipement.length,equipement.length].map(String)};
   case 'v-departs':return {vu:lu(/(\d+) départs? fixes? chargés? à l’heure/),attendu:[String(OrlyCompagnies.idsDesDepartsFixes(r.vols,Sim.ateliers.compagnies).size)],
    vols:lu(/(\d+) vols? chargés? à l’heure/)};
   case 'j-stocks':return {vu:lu(/Montage → Quais · Réception (\d+) repas/),attendu:[String(r.parClasse['CANTINE/YC'].pax)]};
   case 'j-details':return {vu:lu(/(Ni heures supplémentaires ni renforts permis)/),attendu:['Ni heures supplémentaires ni renforts permis']};
   default:return {vu:[...document.querySelectorAll('#workspace button')].filter(b=>b.getClientRects().length&&/^Retenir comme essai A$/.test(b.textContent.trim())).map(b=>b.disabled),attendu:[false]};
  }
};
/** Dans la page : l'allure du mot de la barre du haut, et sa place. */
const ALLURE=()=>{const b=document.getElementById('vols-origine'),c=getComputedStyle(b),r=b.getBoundingClientRect(),haut=document.querySelector('header.haut'),h=haut.getBoundingClientRect();
  return {lu:b.innerText,couleur:c.color,taille:parseFloat(c.fontSize),hauteur:Math.round(r.height),fond:getComputedStyle(haut).backgroundColor,
    defile:document.documentElement.scrollWidth>innerWidth,deborde:haut.scrollWidth>haut.clientWidth,dansLaBarre:r.left>=h.left&&r.right<=h.right,uneLigne:r.height<=30};};
const lum=c=>{const [r,g,b]=(c.match(/[\d.]+/g)||[]).slice(0,3).map(Number).map(v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;});return 0.2126*r+0.7152*g+0.0722*b;};
const contraste=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};
const pret=async page=>{await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.onglets&&Sim.commandes);await page.waitForTimeout(400);};
const telecharger=async(page,sel)=>{const dl=page.waitForEvent('download');await page.locator(sel).click();const d=await dl;return fs.readFileSync(await d.path(),'utf8');};
const sansDate=t=>t.replace(/^  "date": "[^"]+",$/m,'  "date": "…",');

(async()=>{
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-fixes-seules-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const browser=await chromium.launch(OPTIONS);
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  /** « Commandes », le panneau de CANTINE ouvert (il reste ouvert d'une visite à l'autre : on ne l'ouvre que fermé). */
  const ouvrirCantine=async()=>{
   await nav.aller(page,'mu-commandes');await page.waitForTimeout(300);
   if(!await page.locator('#mu-commandes [data-co-fixe="YC"][data-co-fixe-champ="jour-1"]').isVisible()){
    await page.locator('#mu-commandes [data-co-ouvrir="CANTINE"]').click();await page.waitForTimeout(300);}
  };
  /** Chaque page de « Lire » au menu : son contenu, ou le message. Rend les chiffres lus, page par page. */
  const lirePages=async(attendu,quand)=>{
   const menu=await page.evaluate(()=>{const lire=new Set(OrlyOnglets.PARTIES.filter(p=>p.bloc==='lire').flatMap(p=>OrlyOnglets.pagesDe(p.id)).filter(Boolean).map(p=>p.id));
     return OrlyOnglets.entrees().flatMap(o=>o.pages||[o.id]).filter(id=>lire.has(id));});
   assert.deepEqual(menu,LIRE,quand+' : les pages de « Lire » au menu');
   const lus={};
   for(const id of LIRE){
    // « En direct » : avec son panneau, quand il se montre ; à sa place, le message n'en a pas.
    await nav.aller(page,id,id==='j-plan'&&attendu==='contenu'?{relief:true,panneau:true}:undefined);await page.waitForTimeout(id==='j-plan'?900:300);
    const e=await ecran(page);
    assert.equal(e.sous,id,quand+' : '+id+' s’ouvre');
    assert.ok(e.defile<=0,quand+' : '+id+' : la fenêtre ne défile pas ('+e.defile+' px)');
    if(attendu==='message'){
     assert.deepEqual([e.message,e.reste,e.intro],[MESSAGE,[],false],quand+' : '+id+' dit « Aucun vol », à la place de son contenu');
     continue;
    }
    assert.equal(e.message,null,quand+' : '+id+' ne dit pas « Aucun vol »');
    assert.ok(e.reste.length>0&&e.intro,quand+' : '+id+' montre son contenu : '+JSON.stringify(e));
    const c=await page.evaluate(CHIFFRES,id);
    assert.ok(c.vu,quand+' : '+id+' montre ses chiffres');
    assert.deepEqual(c.vu,c.attendu,quand+' : '+id+' : ses chiffres sont ceux de la journée calculée');
    if(c.avecLots)assert.deepEqual(c.avecLots,[],quand+' : chaque équipe qui a un lot a sa ligne au Planning');
    if(c.vols)assert.deepEqual(c.vols,['0'],quand+' : « 0 vol chargé à l’heure » : le départ fixe se compte à part');
    lus[id]=c.vu;
   }
   return lus;
  };

  /* ---- la sauvegarde : l'unité restaurée, puis exportée telle quelle ------------------------------------------------- */
  await F.restaurer(page,nav,URL_V1,SAUVEGARDE,'u-sauvegarde');await pret(page);
  const sauvegarde=await telecharger(page,'#sauvegarde-export');
  const lue=JSON.parse(sauvegarde),avant=lue.contenu['ory-ateliers-v1'];
  assert.equal(lue.contenu['ory-vols-v1'],undefined,'la sauvegarde n’a pas de vols');
  assert.deepEqual(avant.compagnies.find(c=>c.nom==='CANTINE').fixe,{YC:{quantite:80,jours:[1,2,3,4,5],heure:'11:30'}},'elle porte la commande fixe');

  /* ---- 1. à 0 vol, la journée des commandes fixes se lit ------------------------------------------------------------- */
  await F.restaurer(page,nav,URL_V1,lue,'j-chiffres');await pret(page);
  let v=await vols(page);
  assert.deepEqual([v.nom,v.compte,v.n,v.entree],['Aucun vol','0 départs · 0 retours · 1 départ fixe',0,null],'0 vol : le nombre de vols ne compte pas le départ fixe');
  assert.deepEqual([v.exemple,v.retirer],[true,false],'« Charger des vols d’exemple » reste proposé ; « Retirer les vols » non');
  const journee=await page.evaluate(()=>({convives:Object.fromEntries(Object.entries(Sim.ateliers.resultat.parClasse||{}).filter(([,c])=>c&&c.pax>0).map(([id,c])=>[id,c.pax])),
    departs:[...OrlyCompagnies.idsDesDepartsFixes(Sim.ateliers.resultat.vols,Sim.ateliers.compagnies)]}));
  assert.deepEqual(journee,{convives:{'CANTINE/YC':80},departs:['CANTINE-FIXE']},'la journée n’a que la commande fixe : '+JSON.stringify(journee));
  const fixes=await barre(page);
  assert.deepEqual([fixes.etat,fixes.mot,fixes.titre],['fixes',MOT.fixes,TITRE.fixes],'la barre du haut dit « commandes fixes seules », avec son infobulle');
  const lus=await lirePages('contenu','à 0 vol avec une commande fixe');
  // Lire ces pages ne refait ni l'effectif d'une équipe, ni les commandes d'une équipe « par compagnie ».
  const unite=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.ateliers.state)));
  assert.deepEqual(unite.ateliers.map(a=>[a.id,a.personnes,a.lots]),avant.ateliers.map(a=>[a.id,a.personnes,a.lots]),'l’unité garde l’effectif et les commandes de sa sauvegarde');
  // La barre du haut mène à « Programme des vols ».
  await page.locator('#vols-origine').click();await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>document.body.dataset.sous),'v-programme','un clic sur la barre du haut mène à « Programme des vols »');
  // L'accueil : l'étape des vols reste « à faire » ; « Contrôles » : il ne manque que les vols.
  await nav.accueil(page);await page.waitForTimeout(300);
  const etape=await page.evaluate(()=>{const e=document.querySelector('#view-accueil [data-etape="vols"]');
    return e?{etat:e.dataset.etat||e.className,texte:e.textContent.replace(/\s+/g,' ').trim()}:null;});
  assert.ok(etape&&/afaire/.test(etape.etat)&&/aucun vol/i.test(etape.texte),'l’étape des vols de l’accueil reste « à faire » : '+JSON.stringify(etape));
  await nav.aller(page,'mu-pas');await page.waitForTimeout(300);
  assert.match(await page.locator('#mu-pas').innerText(),/Le site est prêt : il ne manque que les vols/,'« Contrôles » garde « il ne manque que les vols »');

  /* ---- 2. chaque page de « Lire » visitée, puis réexportée : le fichier de la sauvegarde ------------------------------ */
  await nav.aller(page,'u-sauvegarde');await page.waitForTimeout(300);
  const reexport=await telecharger(page,'#sauvegarde-export');
  assert.notEqual(sansDate(sauvegarde),sauvegarde,'la sauvegarde porte sa date');
  assert.equal(sansDate(reexport),sansDate(sauvegarde),'réexportée après chaque page de « Lire » : le fichier de la sauvegarde, à la date près');

  /* ---- 3. la commande fixe retirée : le message revient ; ↶ la remet ---------------------------------------------------- */
  await ouvrirCantine();
  await page.locator('#mu-commandes [data-co-action="retirer"]').click();await page.waitForTimeout(700);
  const aucun=await barre(page);
  assert.deepEqual([aucun.etat,aucun.mot,aucun.titre],['aucun',MOT.aucun,TITRE.aucun],'retirée : la barre du haut dit « aucun vol »');
  assert.deepEqual([aucun.couleur,aucun.graisse],[fixes.couleur,fixes.graisse],'« commandes fixes seules » a la couleur et la graisse de « aucun vol »');
  assert.equal(await page.evaluate(()=>{const s=document.createElement('i');s.style.color='var(--ds-texte-1)';document.body.append(s);const c=getComputedStyle(s).color;s.remove();return c;}),fixes.couleur,
    'un jeton qui existe : l’encre du texte');
  assert.equal((await vols(page)).compte,'0 départs · 0 retours','sans départ fixe');
  await lirePages('message','la commande fixe retirée');
  await nav.aller(page,'mu-commandes');await page.waitForTimeout(200);
  await page.locator('#btn-annuler').click();await page.waitForTimeout(700);
  assert.deepEqual((await barre(page)).etat,'fixes','↶ la remet : « commandes fixes seules »');
  assert.deepEqual(await lirePages('contenu','↶'),lus,'↶ : les mêmes chiffres');

  /* ---- 4. ses jours décochés : le message ; un jour recoché : elle se lit -------------------------------------------- */
  await ouvrirCantine();
  for(let j=1;j<=5;j++){await page.locator('#mu-commandes [data-co-fixe="YC"][data-co-fixe-champ="jour-'+j+'"]').uncheck();await page.waitForTimeout(350);}
  assert.equal((await barre(page)).etat,'aucun','aucun jour coché : « aucun vol »');
  await lirePages('message','aucun jour coché');
  await ouvrirCantine();
  await page.locator('#mu-commandes [data-co-fixe="YC"][data-co-fixe-champ="jour-3"]').check();await page.waitForTimeout(600);
  assert.equal((await barre(page)).mot,MOT.fixes,'un jour recoché : « commandes fixes seules »');
  await lirePages('contenu','un jour recoché');

  /* ---- 5. un import, puis « Retirer les vols » ------------------------------------------------------------------------ */
  await F.importerVols(page,nav,fichier,'vols-fictifs.csv',F.volsCsv());
  const importes=await barre(page);
  assert.deepEqual([importes.etat,/^vols importés le \d\d\/\d\d$/.test(importes.mot)],['importe',true],'un import : « vols importés » — '+importes.mot);
  assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-aucun-vol')),false,'avec des vols, aucune page ne dit « Aucun vol »');
  await page.locator('#vols-retirer').click();await page.waitForTimeout(600);
  v=await vols(page);
  assert.deepEqual([v.n,v.compte,(await barre(page)).mot],[0,'0 départs · 0 retours · 1 départ fixe',MOT.fixes],'« Retirer les vols » : 0 vol, « commandes fixes seules »');
  await lirePages('contenu','les vols retirés');

  /* ---- 6. l'allure du mot, dans les deux thèmes ; la barre étroite ----------------------------------------------------- */
  for(const theme of ['clair','sombre']){
   await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;},theme);
   await page.waitForTimeout(150);
   const a=await page.evaluate(ALLURE);
   assert.ok(a.taille>=13&&a.hauteur>=24,theme+' : 13 px, 24 px de haut au moins — '+JSON.stringify(a));
   assert.ok(contraste(a.couleur,a.fond)>=4.5,theme+' : 4,5:1 pour le mot ('+contraste(a.couleur,a.fond).toFixed(2)+')');
  }
  for(const largeur of [1100,1024]){
   await page.setViewportSize({width:largeur,height:768});await page.waitForTimeout(200);
   for(const id of ['j-chiffres','at-planning','v-programme']){
    await nav.aller(page,id);await page.waitForTimeout(200);
    const a=await page.evaluate(ALLURE);
    assert.deepEqual([a.lu,a.defile,a.deborde,a.dansLaBarre,a.uneLigne],[MOT.fixes,false,false,true,true],largeur+' px, '+id+' : le mot reste entier, sur une ligne, rien ne déborde — '+JSON.stringify(a));
   }
  }

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('commandes-fixes-seules-browser : ok — à 0 vol avec une commande fixe, les '+LIRE.length+' pages de « Lire » montrent leur contenu, sans le message ni défilement, avec les chiffres de la journée calculée ('
    +'Synthèse : '+lus['j-chiffres'].join(' personnes, il en faut ')+') ; la barre du haut dit « commandes fixes seules », de la couleur de « aucun vol » ; 0 vol, « Charger des vols d’exemple », l’accueil et « Contrôles » comme avant ; '
    +'l’unité garde sa sauvegarde, réexportée identique à la date près ; retirée ou sans jour, le message revient, ↶ et un jour recoché la remettent ; un import, puis « Retirer les vols » : de nouveau les commandes fixes ; le mot : 13 px, 24 px de haut, 4,5:1 dans les deux thèmes, entier à 1 100 et 1 024 px');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
