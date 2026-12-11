/* Correction 17 (d) — la page Période se lit sans chercher (v1), sur l'unité et
 * les vols fictifs (tests/plan-rejoue-fictif.cjs), à 1 280 px de large :
 *   — l'unité se lit d'abord : la rangée « Unité » est la première de « Par
 *     service », juste sous l'en-tête ; « Jour par jour » donne ses personnes,
 *     jour par jour ; les deux se voient sans faire défiler, à 1 280 px
 *     (évolution 39 ; avant, la colonne « Unité », juste après le jour) ;
 *   — les champs des heures d'un ETP (« 7,5 h titulaire », « 7 h intérim »)
 *     montrent leur valeur entière, écrite à la française ; une valeur refusée
 *     est nommée, rien n'est écrit (évolution 32, seconde moitié : dans
 *     « Rôles et services » de la page Calage ; avant, dans la correspondance
 *     de « Réel et calage », à côté du tableau) ;
 *   — l'explication des jours incomplets ne s'affiche qu'une fois, en une
 *     phrase, derrière « ? » avec comment les jours sont comptés (évolution
 *     29 d : un panneau à côté, qui reste ouvert d'un rendu à l'autre ; avant,
 *     la phrase était sous le tableau et le détail se dépliait) ;
 *   — (correction 18 c) la phrase « Période simulée : n journées de vols ;
 *     n jours complets, n incomplets » ne s'affiche qu'une fois sur la page
 *     Période, dans sa carte : ni dans la bande du haut, ni en notification ;
 *     sur les autres pages, la bande la garde.
 * Aucune donnée de l'unité : tout est fictif. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs');
const F=require('./plan-rejoue-fictif.cjs');
const PE=require('../moteur/periode.js');
const {siteSansPlan}=require('./plan-fictif.cjs');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

/** Une semaine datée fictive : les vols fictifs chaque jour, du 2 au 8 novembre 2026. */
const semaine=()=>{const [tete,...l]=F.volsCsv().trim().split('\n');return 'date,'+tete+'\n'+PE.joursEntre('2026-11-02','2026-11-08').flatMap(d=>l.map(x=>d+','+x)).join('\n')+'\n';};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const site=siteSansPlan(),page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=(ms=300)=>page.waitForTimeout(ms);
 const ch=await F.charger(page,nav,site.url('index.html'),{pageId:'j-chiffres'});
 try{
  await F.importerVols(page,nav,ch.fichier,'semaine.csv',semaine());
  await nav.aller(page,'j-periode');await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:120000});await attendre(400);

  // 0. Les comptes de la période : une seule fois sur la page Période (correction 18 c). Évolution 39 (b) : la page dit son
  // état en peu de mots (« Simulée : 5 jours complets, 2 incomplets. ») ; la phrase entière « Période simulée : … » reste
  // l'infobulle de l'étiquette de la barre, sur les autres pages : évolution 44 (a), la barre n'est plus sur « Période ».
  const phrase18=/Période simulée : \d+ journées? de vols ; \d+ jours? complets?, \d+ incomplets?\./g;
  const lus=await page.evaluate(()=>({carte:document.querySelector('#journee-periode .pv-etat').innerText,page:document.getElementById('journee-periode').innerText,
    bandeVisible:document.getElementById('periode-bandeau').getClientRects().length>0,
    avis:[...document.querySelectorAll('.notifs .notif-texte')].map(n=>n.innerText).join('\n'),tout:document.body.innerText}));
  assert.match(lus.carte,/^Simulée : \d+ jours? complets?, \d+ incomplets?\.$/,'la page dit son état en peu de mots : « '+lus.carte+' »');
  assert.equal((lus.page.match(/jours? complets?, \d+ incomplets?/g)||[]).length,1,'les comptes, une seule fois dans la page');
  assert.equal(lus.bandeVisible,false,'la barre « Journée de vols » n’est pas sur « Période » (évolution 44 a)');
  assert.doesNotMatch(lus.avis,/Période simulée/,'pas de notification qui la redit');
  assert.equal((lus.tout.match(/Période simulée :/g)||[]).length,0,'elle n’est plus écrite à l’écran, seulement dans l’infobulle');
  // Sur une autre page (la Synthèse), la carte n'est pas là : la bande du haut la dit, une fois.
  await nav.aller(page,'j-chiffres');
  await page.waitForFunction(()=>/Période simulée :/.test(document.getElementById('periode-bandeau').innerText));
  assert.match(await page.locator('#periode-bandeau .pj-mot').getAttribute('title'),new RegExp(phrase18.source),'la phrase entière : l’infobulle de l’étiquette de la barre');
  assert.equal(((await page.evaluate(()=>document.body.innerText)).match(/Période simulée :/g)||[]).length,1,'ailleurs : une fois, dans la bande');
  await nav.aller(page,'j-periode');await page.waitForSelector('#journee-periode .pv-etat');

  // 1. « Unité » : la première rangée de « Par service », juste sous l'en-tête ; ses chiffres, ceux du module.
  const vueDe=async k=>{await page.locator(`#pv-periode .pv-vues [data-pv="vue"][data-vue="${k}"]`).click();await attendre(200);};
  await vueDe('services');
  const rangs=await page.evaluate(()=>[...document.querySelectorAll('#pv-periode .pv-services tbody tr')].map(tr=>({unite:tr.classList.contains('pv-unite'),nom:tr.cells[0].textContent.trim()})));
  assert.deepEqual(rangs[0],{unite:true,nom:'Unité'},'la rangée « Unité » d’abord');
  assert.ok(rangs.length>=8&&rangs.slice(1).every(r=>!r.unite),'puis une rangée par service : '+rangs.length+' rangées');
  const moyenne=await page.evaluate(()=>{const b=Sim.periode.resultat.bilan,PV=OrlyPeriodeVue,m=PV.MESURES.find(x=>x.id==='personnes');
    const c=b.joursTravail.filter(w=>w.complet),v=PV.valeurUnite(m,c,{bloc:b.periode,moyenne:true});
    return {lu:document.querySelector('#pv-periode .pv-services tr.pv-unite [data-col="moyenne"]').innerText,attendu:v==null?'—':m.ecrire(v)};});
  assert.equal(moyenne.lu,moyenne.attendu,'la moyenne de l’unité, celle du module');
  // « Jour par jour » : les personnes de l'unité, chaque jour, celles du module.
  await vueDe('jours');
  const chiffres=await page.evaluate(()=>{const b=Sim.periode.resultat.bilan,m=OrlyPeriodeVue.MESURES.find(x=>x.id==='personnes');
    return {lu:[...document.querySelectorAll('#pv-periode tr[data-pv-jour] [data-col="personnes"]')].map(td=>td.innerText.trim()),
      attendu:b.joursTravail.map(w=>{const v=OrlyPeriodeVue.valeurUnite(m,[w]);return v==null?'—':m.ecrire(v);})};});
  assert.deepEqual(chiffres.lu,chiffres.attendu,'les personnes de l’unité, jour par jour');

  // 2. À 1 280 px, elles se voient sans faire défiler : la zone n'a pas défilé, rien ne déborde sur le côté.
  const visible=sel=>page.evaluate(sel=>{const z=document.querySelector('#journee-periode>.page-zone'),q=z.getBoundingClientRect(),r=x=>{const b=x.getBoundingClientRect();return {g:b.left,d:b.right,h:b.top,b:b.bottom};};
    return {largeur:innerWidth,defile:z.scrollTop,cote:z.scrollWidth-z.clientWidth,page:document.documentElement.scrollWidth-innerWidth,zone:{g:q.left,d:q.left+z.clientWidth,h:q.top,b:q.bottom},
      cases:[...document.querySelectorAll(sel)].map(r)};},sel);
  for(const [k,sel] of [['services','#pv-periode .pv-services tr.pv-unite > *:is(th,[data-col="moyenne"])'],['jours','#pv-periode .pv-jours tr[data-pv-jour]:first-child > *:is(th,[data-col="personnes"]), #pv-periode .pv-jours thead th:nth-child(3)']]){
   await vueDe(k);
   const v=await visible(sel);
   assert.equal(v.largeur,1280);assert.equal(v.defile,0,k+' : la zone n’a pas défilé');assert.equal(v.page,0,k+' : la page tient sur la largeur');assert.ok(v.cote<=0,k+' : rien ne déborde sur le côté');
   assert.ok(v.cases.length===(k==='services'?2:3),k+' : '+v.cases.length+' cases');
   for(const x of v.cases)assert.ok(x.g>=v.zone.g-1&&x.d<=v.zone.d+1&&x.h>=v.zone.h-1&&x.b<=v.zone.b+1&&x.d-x.g>30,k+' : l’unité se voit sans défiler : '+JSON.stringify([x,v.zone]));
  }

  // 3. Les jours incomplets : comptés dans la ligne d'état ; expliqués derrière « ? » (évolution 29 d), une seule fois, en une
  // phrase, avec comment les jours sont comptés ; le panneau reste ouvert d'un rendu à l'autre.
  const b=await page.evaluate(()=>({n:Sim.periode.resultat.bilan.joursTravail.filter(w=>!w.complet).length}));
  assert.ok(b.n>=1,'la semaine fictive a des jours incomplets');
  // La barre, si elle se voit (évolution 44 a : pas sur « Période ») ; son texte caché ne compte pas.
  const lire=()=>page.evaluate(()=>{const b=document.getElementById('periode-bandeau');return {page:document.getElementById('journee-periode').innerText,bandeau:b.getClientRects().length?b.innerText:''};});
  let textes=await lire();
  const fois=(t,re)=>(t.match(re)||[]).length;
  assert.equal(fois(textes.page+'\n'+textes.bandeau,/manque des vols d’un jour voisin/g),0,'l’explication est derrière « ? »');
  assert.doesNotMatch(textes.page,/Chaque équipe compte au/,'comment les jours sont comptés aussi');
  assert.match(await page.locator('#journee-periode .pv-etat').innerText(),/jours? complets?, \d+ incomplets?\.$/,'la ligne d’état compte, sans expliquer');
  assert.doesNotMatch(textes.bandeau,/jours? complets?, \d+ incomplets?\./,'sur la page Période, la bande du haut ne redit pas les comptes (correction 18 c)');
  await page.locator('#journee-periode [data-pv="panneau"][data-genre="aide"]').click();await attendre(200);
  textes=await lire();
  assert.equal(fois(textes.page+'\n'+textes.bandeau,/manque des vols d’un jour voisin/g),1,'« ? » : l’explication, une seule fois');
  assert.equal(fois(textes.page+'\n'+textes.bandeau,/sort des totaux et des moyennes/g),1,'et pas redite ailleurs');
  const phrase=await page.locator('#pv-panneau .pv-p-bloc').filter({hasText:'Les jours incomplets'}).locator('.pv-p-texte').innerText();
  assert.equal(fois(phrase,/[.!?](\s|$)/g),1,'en une phrase : « '+phrase+' »');
  assert.match(await page.locator('#pv-panneau').innerText(),/Chaque équipe compte au[\s\S]*incomplet[\s\S]*Passent d’un jour au suivant/,'« ? » : comment les jours sont comptés');
  // Il reste ouvert d'un rendu à l'autre (une autre mesure redessine la page ; une autre vue aussi).
  await vueDe('services');
  await page.locator('#periode-mesure').selectOption('charge');await attendre(250);
  assert.equal(await page.locator('#pv-panneau').evaluate(a=>!a.hidden&&a.dataset.genre==='aide'),true,'ouvert après un nouveau rendu');
  assert.equal(fois((await lire()).page,/manque des vols d’un jour voisin/g),1,'la phrase, toujours une seule fois');
  await page.locator('#periode-mesure').selectOption('personnes');await attendre(200);
  await vueDe('ensemble');
  assert.equal(await page.locator('#pv-panneau').evaluate(a=>!a.hidden&&a.dataset.genre==='aide'),true,'ouvert d’une vue à l’autre');

  // 4. Les heures d'un ETP : « 7,5 h titulaire », « 7 h intérim » — la valeur entière, à la française. (Évolution 32 : dans
  //    « Rôles et services » de la page Calage, un groupe de rôles ouvert.)
  await nav.aller(page,'rg-calage');
  await page.locator('#rg-calage [data-ca-action="roles"]').click();await attendre(200);
  await page.locator('#rg-calage [data-ca-action="nouveau-groupe"]').click();await attendre(200);
  const BASE='#rg-calage [data-ca-champ="base-titulaires"]:not([data-ca-role])';
  const titulaire=page.locator(BASE),interim=page.locator('#rg-calage [data-ca-champ="base-interim"]:not([data-ca-role])');
  await titulaire.scrollIntoViewIfNeeded();
  assert.equal(await titulaire.inputValue(),'7,5','le champ affiche « 7,5 »');
  assert.equal(await interim.inputValue(),'7');
  /** La place du texte dans le champ : sa largeur mesurée avec sa police, face à la largeur intérieure du champ. */
  const place=l=>l.evaluate(el=>{const cs=getComputedStyle(el),c=document.createElement('canvas').getContext('2d');c.font=cs.font;
    return {texte:c.measureText(el.value).width,interieur:el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),defile:el.scrollWidth-el.clientWidth};});
  for(const [nom,l] of [['titulaire',titulaire],['intérim',interim]]){
   const p=await place(l);
   assert.ok(p.texte<=p.interieur&&p.defile<=0,'le champ '+nom+' montre sa valeur entière : '+JSON.stringify(p));
  }
  // La plus longue valeur admise tient aussi ; elle s'enregistre, à la virgule.
  await titulaire.fill('23,75');await titulaire.press('Tab');await attendre(300);
  const defaut=()=>page.evaluate(()=>Sim.calagePage.reglages().correspondance.bases.defaut.titulaires);
  assert.equal(await defaut(),23.75);
  const long=page.locator(BASE);
  assert.equal(await long.inputValue(),'23,75');
  {const p=await place(long);assert.ok(p.texte<=p.interieur&&p.defile<=0,'« 23,75 » tient dans le champ : '+JSON.stringify(p));}
  // Une valeur refusée est nommée ; rien n'est écrit, le champ reprend la valeur gardée.
  await long.fill('beaucoup');await long.press('Tab');await attendre(300);
  assert.match((await page.locator('#notifs .notif:not(.sort)').allInnerTexts()).join(' '),/Refusé\s:\s.*titulaires\s:\sdes heures, de plus de 0 à 24/);
  assert.equal(await defaut(),23.75,'rien n’est écrit');
  assert.equal(await page.locator(BASE).inputValue(),'23,75');
  // Le point est accepté comme la virgule.
  await page.locator(BASE).fill('7.5');await page.keyboard.press('Tab');await attendre(300);
  assert.equal(await defaut(),7.5);
  assert.equal(await page.locator(BASE).inputValue(),'7,5');

  assert.deepEqual(errors,[],errors.join(' | '));
  console.log('periode-lisible-browser : ok — la rangée Unité d’abord, ses personnes jour par jour, visibles à 1 280 px sans défiler ; « 7,5 » en entier ; les jours incomplets expliqués une fois, derrière « ? ».');
 }catch(e){console.error(e);process.exitCode=1;}finally{ch.effacer();site.effacer();await browser.close();}
})();
