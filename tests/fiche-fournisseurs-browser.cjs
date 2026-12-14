/* Évolution 33 (PROMPT 45a, partie c) — « Se fournit chez », dans la fiche d'une commande (v1), à 1 366 × 768, sur
 * l'unité fictive et un programme daté fictif de deux jours :
 *   1. une case par fournisseur de l'unité, à chaque étape qui n'en est pas un, cochée s'il la fournit pour cette
 *      commande ; « — » à l'étape d'un fournisseur ; le tableau garde ses cinq colonnes ;
 *   2. décocher vaut pour cette commande seule : la notification le dit, avec « Annuler » et « Faire pareil pour les N
 *      autres commandes de … » ; le mot « pas comme son chemin » ; une autre commande du même chemin ne bouge pas ;
 *      Ctrl+Z le défait ; au clavier (Espace), la case se décoche et le clavier reste sur elle ;
 *   3. « Faire pareil » : la seconde notification dit combien de commandes ont changé, avec « Annuler » ; aucune commande
 *      de la liste dont le chemin a l'étape ne se fournit plus chez lui, et aucune ne s'écarte de son chemin ; Ctrl+Z rend
 *      l'état d'après le premier geste, puis celui de départ ; « Annuler » d'une notification défait son geste ;
 *   4. la charte : le budget de la règle 8 (mesuré comme tests/charte-budget-browser.cjs), un seul bouton plein, les deux
 *      thèmes (aucun texte sous 13 px ; le mot lisible, à 4,5 pour 1 ; une case cochée prend l'accent).
 * Unité, vols, compagnies et équipes fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),F=require('./plan-rejoue-fictif.cjs');
const {mesurer,BUDGET}=require('./charte-budget-browser.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const M='#mu-commandes';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const page=await ctx.newPage();page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
  const attendre=(ms=400)=>page.waitForTimeout(ms);
  const fiche=page.locator(`${M} .co-fiche`);
  const ouvrir=async id=>{
    await nav.aller(page,'mu-commandes');await attendre(250);
    if(await page.locator(`${M} [data-co-vue="liste"][aria-pressed="false"]`).count()){await page.locator(`${M} [data-co-vue="liste"]`).click();await attendre(300);}
    if(await page.locator(`${M} .cf[data-cf="${id}"]`).count())return;
    await page.locator(`${M} tr[data-co-commande="${id}"] td`).last().click();await attendre(300);
    assert.equal(await page.locator(`${M} .cf[data-cf="${id}"]`).count(),1,id+' : sa fiche s’ouvre');
  };
  const laCase=(s,f)=>fiche.locator(`tr[data-cf-etape="${s}"] input[data-cf-fournisseur="${f}"]`);
  const coche=(s,f)=>laCase(s,f).isChecked();
  const mot=s=>fiche.locator(`tr[data-cf-etape="${s}"] .cf-ecart`).count();
  const etat=()=>page.evaluate(()=>JSON.parse(JSON.stringify(Sim.ateliers.state)));
  const exceptions=()=>page.evaluate(()=>Sim.ateliers.state.fournisseursCommandes||null);
  const notif=()=>page.evaluate(()=>{const n=document.querySelector('#notifs .notif[data-cle="cases"]');
    return n?{texte:n.querySelector('.notif-texte').textContent.replace(/[\u00a0\u202f]/g,' '),annuler:!!n.querySelector('.notif-annuler'),pareil:(n.querySelector('.notif-aller')||{}).textContent||null}:null;});
  const ctrlZ=async()=>{await page.evaluate(()=>{if(document.activeElement)document.activeElement.blur();});await page.keyboard.press('Control+z');await attendre(700);};

  const site=await F.charger(page,nav,URL_V1,{csv:F.volsDatesCsv(2,'2031-03-03'),pageId:'mu-commandes'});
  await page.waitForFunction(()=>window.Sim&&Sim.ateliers&&Sim.ateliers.resultat&&Sim.commandes);await attendre(400);
  const noms=await page.evaluate(()=>Sim.commandes.a.nomsDesServices());
  const fournisseurs=await page.evaluate(()=>OrlyFournisseurs.fournisseurs(Sim.ateliers.state,Sim.unite.optionsFournisseurs()));
  assert.ok(fournisseurs.includes('magasin'),'le magasin est un fournisseur de l’unité : '+fournisseurs);
  const depart=await etat();

  /* 1. Une case par fournisseur, à chaque étape qui n'en est pas un. */
  await ouvrir('NORD/YC');
  assert.deepEqual(await fiche.locator('.cf-table thead th').allInnerTexts(),['Étape','Équipe qui la prépare','Temps par vol','Se fournit chez','Sur la journée'],'cinq colonnes');
  const rangees=await fiche.locator('tr[data-cf-etape]').evaluateAll(l=>l.map(r=>[r.dataset.cfEtape,[...r.querySelectorAll('input[data-cf-fournisseur]')].map(i=>i.dataset.cfFournisseur+(i.checked?'+':'-')),r.cells[3].textContent.trim()]));
  for(const [s,cases,texte] of rangees){
    if(fournisseurs.includes(s))assert.deepEqual([cases,texte],[[],'—'],s+' : l’étape d’un fournisseur, « — »');
    else assert.deepEqual(cases.map(c=>c.slice(0,-1)),fournisseurs,s+' : une case par fournisseur de l’unité');
  }
  assert.equal(await coche('prepa','magasin'),true,'le magasin fournit le Montage de NORD · Économie, comme le dit son chemin');
  assert.equal(await fiche.locator('.cf-ecart').count(),0,'aucune étape pas comme son chemin');

  /* 2. Décocher : pour cette commande seule. */
  const autres=await page.evaluate(()=>OrlyFournisseurs.commandesDe(Sim.ateliers.state,'prepa',Sim.commandes.commandesDeLaListe()).filter(x=>x!=='NORD/YC'));
  assert.ok(autres.length>=2,'d’autres commandes passent par le Montage : '+autres);
  await laCase('prepa','magasin').click();await attendre(700);
  assert.deepEqual(await exceptions(),{'NORD/YC':{prepa:{magasin:false}}},'gardé pour elle seule');
  assert.equal(await coche('prepa','magasin'),false);
  assert.equal(await mot('prepa'),1,'« pas comme son chemin »');
  assert.equal(await fiche.locator('tr[data-cf-etape="prepa"] .cf-ecart').innerText(),'pas comme son chemin');
  const n1=await notif();
  // Évolution 46 (a) : moins de 12 mots ; « seule » dit que le choix ne vaut que pour cette commande.
  assert.deepEqual(n1,{texte:'NORD · Économie seule ne se fournit plus chez « '+noms.magasin+' » à l’étape « '+noms.prepa+' ».',
    annuler:true,pareil:'Faire pareil pour les '+autres.length+' autres commandes de '+noms.prepa},'la notification le dit, avec « Annuler » et « Faire pareil »');
  const apresUn=await etat();
  assert.deepEqual(apresUn.parcours,depart.parcours,'les chemins ne bougent pas');
  await ouvrir('SUD/YC');
  assert.equal(await coche('prepa','magasin'),true,'une autre commande du même chemin : comme avant');
  assert.equal(await fiche.locator('.cf-ecart').count(),0);
  await ouvrir('NORD/YC');
  await ctrlZ();
  assert.deepEqual(await etat(),depart,'Ctrl+Z le défait');
  assert.equal(await coche('prepa','magasin'),true);
  assert.equal(await mot('prepa'),0);
  // Au clavier : Espace sur la case ; le clavier y reste.
  await laCase('prepa','magasin').focus();await page.keyboard.press('Space');await attendre(700);
  assert.deepEqual(await exceptions(),{'NORD/YC':{prepa:{magasin:false}}},'au clavier, Espace décoche');
  assert.deepEqual(await page.evaluate(()=>[document.activeElement.dataset.cfFournisseur,document.activeElement.dataset.service]),['magasin','prepa'],'le clavier reste sur la case');

  /* 3. « Faire pareil pour les N autres commandes ». */
  const supplies=await page.evaluate(([l,cmd])=>l.filter(x=>x!==cmd&&OrlyFournisseurs.seFournit(Sim.ateliers.state,x,'prepa','magasin')),[autres,'NORD/YC']);
  await page.locator('#notifs .notif-aller[data-cf-pareil="prepa"]').click();await attendre(800);
  const n2=await notif();
  assert.deepEqual(n2,{texte:supplies.length+' commandes de « '+noms.prepa+' » ne se fournissent plus chez « '+noms.magasin+' ».',annuler:true,pareil:null},
    'la seconde notification dit combien de commandes ont changé, avec « Annuler »');
  assert.equal(await exceptions(),null,'aucune commande ne s’écarte plus de son chemin');
  assert.deepEqual(await page.evaluate(l=>l.filter(x=>OrlyFournisseurs.seFournit(Sim.ateliers.state,x,'prepa','magasin')),['NORD/YC',...autres]),[],'aucune ne se fournit plus chez lui');
  assert.equal(await coche('prepa','magasin'),false);
  assert.equal(await mot('prepa'),0,'plus de mot : comme son chemin');
  await ctrlZ();
  assert.deepEqual(await etat(),apresUn,'Ctrl+Z : l’état d’après le premier geste');
  await ctrlZ();
  assert.deepEqual(await etat(),depart,'puis celui de départ');
  // « Annuler » d'une notification défait son geste.
  await laCase('prepa','magasin').click();await attendre(700);
  await page.locator('#notifs .notif[data-cle="cases"] .notif-aller').click();await attendre(800);
  await page.locator('#notifs .notif[data-cle="cases"] .notif-annuler').click();await attendre(800);
  assert.deepEqual(await etat(),apresUn,'« Annuler » de « Faire pareil » : l’état d’après le premier geste');
  await laCase('prepa','magasin').click();await attendre(700);
  assert.deepEqual(await etat(),depart,'recocher : son chemin de nouveau, rien de gardé');
  await laCase('prepa','magasin').click();await attendre(700);
  await page.locator('#notifs .notif[data-cle="cases"] .notif-annuler').click();await attendre(800);
  assert.deepEqual(await etat(),depart,'« Annuler » du premier geste : l’état de départ');

  /* 4. La charte : la fiche avec une étape pas comme son chemin. */
  await laCase('prepa','magasin').click();await attendre(700);
  await page.evaluate(()=>{const n=document.querySelector('#notifs .notif .notif-fermer');if(n)n.click();});await attendre(300);
  const m=await page.evaluate(mesurer,'#workspace');
  for(const k of Object.keys(BUDGET))assert.ok(m.mesures[k]<=BUDGET[k],'règle 8, '+k+' : '+m.mesures[k]+' (budget '+BUDGET[k]+') '+JSON.stringify(m.detail));
  const pleins=await page.evaluate(()=>{const a=getComputedStyle(document.documentElement).getPropertyValue('--ds-accent').trim(),s=document.createElement('span');s.style.color=a;document.body.append(s);const c=getComputedStyle(s).color;s.remove();
    return [...document.querySelectorAll('#workspace button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).backgroundColor===c).map(b=>b.textContent.trim());});
  assert.deepEqual(pleins,['+ Ajouter une compagnie'],'un seul bouton plein dans la page');
  for(const theme of ['clair','sombre']){
    const lu=await page.evaluate(t=>{
      if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;
      // Une couleur, quelle que soit son écriture (rgb, color(srgb …), color-mix…) : peinte sur un pixel, puis relue.
      const cv=document.createElement('canvas');cv.width=cv.height=1;const g2=cv.getContext('2d',{willReadFrequently:true});
      const px=c=>{g2.clearRect(0,0,1,1);g2.fillStyle='#000';g2.fillStyle=c;g2.fillRect(0,0,1,1);return [...g2.getImageData(0,0,1,1).data];};
      const rgb=c=>{const s=document.createElement('span');s.style.color=c;document.body.append(s);const v=getComputedStyle(s).color;s.remove();return px(v).slice(0,3);};
      const lum=([r,g,b])=>{const f=x=>{x/=255;return x<=0.03928?x/12.92:((x+0.055)/1.055)**2.4;};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);};
      const fond=e=>{for(let p=e;p;p=p.parentElement){const v=px(getComputedStyle(p).backgroundColor);if(v[3]>128)return v.slice(0,3);}return [255,255,255];};
      const e=document.querySelector('#mu-commandes .cf-ecart'),a=lum(px(getComputedStyle(e).color).slice(0,3)),b=lum(fond(e));
      const petits=[],w=document.createTreeWalker(document.querySelector('#mu-commandes .co-fiche'),NodeFilter.SHOW_TEXT);
      for(let n=w.nextNode();n;n=w.nextNode()){const p=n.parentElement;if(!n.textContent.trim()||!p.getClientRects().length||p.closest('option,.sr-only'))continue;
        if(parseFloat(getComputedStyle(p).fontSize)<12.95)petits.push(n.textContent.trim().slice(0,30));}
      const accent=rgb(getComputedStyle(document.documentElement).getPropertyValue('--ds-accent').trim()).join(',');
      const cochee=document.querySelector('#mu-commandes .co-fiche input[data-cf-fournisseur]:checked');
      return {contraste:Math.round((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)*100)/100,petits,accent:cochee?rgb(getComputedStyle(cochee).accentColor).join(',')===accent:null};
    },theme);
    assert.ok(lu.contraste>=4.5,theme+' : « pas comme son chemin » se lit, contraste '+lu.contraste);
    assert.deepEqual(lu.petits,[],theme+' : aucun texte sous 13 px dans la fiche');
    assert.equal(lu.accent,true,theme+' : une case cochée prend l’accent');
  }
  await page.evaluate(()=>{delete document.documentElement.dataset.theme;});

  assert.deepEqual(erreurs,[],'aucune erreur dans la page');
  await site.effacer();
  console.log('OK fiche-fournisseurs : une case par fournisseur à chaque étape (« — » à celle d’un fournisseur), cinq colonnes ; décocher vaut pour la commande seule, la notification le dit avec « Annuler » et « Faire pareil pour les '+autres.length+' autres commandes » ; « pas comme son chemin » ; « Faire pareil » dit combien ont changé ('+supplies.length+') ; Ctrl+Z et « Annuler » défont chaque geste ; budget, un seul bouton plein, deux thèmes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
