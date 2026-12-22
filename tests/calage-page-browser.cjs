/* Évolution 32, seconde moitié (d) — la page « Calage » (calage-page.js, calage-vue.js), sur l'unité fictive de
 * l'évolution 17 et un classeur standard d'apprentissage fictif de trois mois (tests/calage-17-fictif.cjs,
 * tests/apprentissage-fictif.cjs), à 1 366 × 768 :
 *   — « Ajouter des mois » : ce que le classeur apporte, mois par mois, et ses deux cases écartées (des heures supp plus
 *     grandes que les heures réalisées, une heure négative), avant d'écrire ; ajoutés, ↶, ↷ ;
 *   — « Calculer un calage » (avant, « Nouveau calage ») : calculer, « Arrêter » (rien n'est gardé), « Recommencer » jusqu'au bout ; le verdict, ses seuils, ses
 *     groupes de rôles ; « Garder ce calage », utilisé ; ↶, ↷ ;
 *   — utiliser « Aucun », ↶ ; renommer (un nom vide ou trop long refusé), ↶ ; un groupe ouvert, puis le retour ;
 *   — un temps par vol changé : le calage est « à refaire », dit pourquoi, puis refait, à sa place ;
 *   — supprimer un calage, ↶ ; retirer un mois, ↶ ;
 *   — le clavier : une rangée s'ouvre par Entrée, Échap ferme le panneau et rend le clavier à la rangée ;
 *   — la page et chacun de ses panneaux tiennent la charte, dans les deux thèmes : le budget de la règle 8, au plus un
 *     bouton plein (règle 6), la fenêtre qui ne défile pas, du texte de 13 px au moins.
 * Tout est inventé : unité, vols, secteurs, rôles, heures. Aucune capture d'écran. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js');
const F=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {mesurer,BUDGET}=require('./charte-budget-browser.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const B='#rg-calage';

/** Le classeur fictif : les vols de l'unité fictive, des heures qui suivent son travail simulé, et deux cases incohérentes. */
function classeur(dossier){
  const pret=CO.preparerSauvegarde(F.sauvegarde(),F.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;
  const heures=AF.heuresDuBilan(bilan);
  heures.push(['2026-10-07','Secteur chaud','Cuisinier',3,0,5,0],['2026-10-08','Secteur plonge','Plongeur',-2,0,0,0]);
  const f=path.join(dossier,'classeur-fictif.xlsx');
  fs.writeFileSync(f,Buffer.from(T.ecrireClasseur([{nom:'Vols',lignes:T.lireCsv(F.volsCsv())},{nom:'Heures',lignes:heures}])));
  return f;
}

/** Dans la page : les boutons pleins, la fenêtre qui défile, le texte de moins de 13 px (la page « Calage »). */
const ALLURE=()=>{
  const j=n=>{const s=document.createElement('span');s.style.color='var('+n+')';document.body.append(s);const v=getComputedStyle(s).color;s.remove();return v;};
  const accent=j('--ds-accent'),fort=j('--ds-accent-fort');
  const vu=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&e.checkVisibility({checkOpacity:true});};
  const pleins=[...document.querySelectorAll('#workspace button,#workspace [role=button]')].filter(vu)
    .filter(e=>{const c=getComputedStyle(e).backgroundColor;return c===accent||c===fort;}).map(e=>e.textContent.trim());
  const petits=[];
  for(const e of document.querySelectorAll('#rg-calage *')){
    if(e.closest('svg')||!vu(e)||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    const t=parseFloat(getComputedStyle(e).fontSize);if(t<13)petits.push(e.tagName+' '+t+' « '+e.textContent.trim().slice(0,30)+' »');
  }
  const v=document.getElementById('view-ateliers');
  return {pleins,petits,fenetre:document.documentElement.scrollHeight-innerHeight,vue:v.scrollHeight-v.clientHeight};
};

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-page-'));
 const ecrans=[],budgets=[];
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  page.on('pageerror',e=>erreurs.push(e.message));
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  const xlsx=classeur(dossier);
  // L'unité fictive (une sauvegarde restaurée), puis ses groupes de rôles.
  await page.goto(URL_V1);await nav.pret(page);
  await page.evaluate(()=>localStorage.clear());await nav.recharger(page);
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(F.sauvegarde())));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await nav.pret(page);
  await page.evaluate(c=>localStorage.setItem('ory-calage-v1',JSON.stringify({correspondance:c,decisions:{}})),AF.CORRESPONDANCE);
  await nav.recharger(page);
  await nav.aller(page,'rg-calage');

  const texte=sel=>page.locator(B+' '+sel).innerText();
  const rangees=sel=>page.$$eval(B+' '+sel,l=>l.map(r=>[...r.cells].map(c=>c.innerText.trim())));
  // Les calages gardés (« ory-calages-v1 ») : sans calage, l'entrée n'est pas écrite.
  const calages=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ory-calages-v1')||'{"calages":[],"utilise":null}'));
  const mois=()=>page.$$eval(B+' tr[data-ca-mois]',l=>l.map(r=>r.dataset.caMois));
  const annuler=async(refaire)=>{await page.evaluate(()=>{if(document.activeElement)document.activeElement.blur();});await page.keyboard.press(refaire?'Control+Shift+z':'Control+z');await page.waitForTimeout(150);};
  /** Un écran de la page : la charte, dans les deux thèmes. */
  const charte=async(nom,plein)=>{
    for(const theme of ['clair','sombre']){
      await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;},theme);
      await page.waitForTimeout(60);
      const N=nom+' ('+theme+')',m=await page.evaluate(mesurer,'#workspace'),a=await page.evaluate(ALLURE);
      for(const k of Object.keys(BUDGET))assert.ok(m.mesures[k]<=BUDGET[k],N+' : '+k+' '+m.mesures[k]+' (budget '+BUDGET[k]+') — '+JSON.stringify(k==='phrases'?m.detail.longues:k==='boutons'?m.detail.boutons:m.detail.deplier));
      assert.ok(a.pleins.length<=1,N+' : au plus un bouton plein — '+JSON.stringify(a.pleins));
      if(plein!==undefined)assert.deepEqual(a.pleins,plein?[plein]:[],N+' : le bouton plein');
      assert.ok(a.fenetre<=0&&a.vue<=1,N+' : la fenêtre ne défile pas ('+a.fenetre+', '+a.vue+')');
      assert.deepEqual(a.petits,[],N+' : du texte de 13 px au moins');
      // Le budget de chaque écran, dans les deux thèmes (retouche 50b.1 : le rapport le donne).
      budgets.push(N+' : '+Object.keys(BUDGET).map(k=>k+' '+m.mesures[k]).join(', '));
      if(theme==='clair')ecrans.push(nom);
    }
    await page.evaluate(()=>{delete document.documentElement.dataset.theme;});
  };

  /* ---- la page, vide ---- */
  assert.deepEqual(await rangees('tbody tr'),[['','Aucun : le calcul tel quel'],['Aucun mois passé : ajoutez-en avec « Ajouter des mois ».']]);
  await charte('la page, vide','Calculer un calage');

  /* ---- « Ajouter des mois » : ce que le classeur apporte, ses cases écartées ; ajoutés, ↶, ↷ ---- */
  await page.locator(B+' [data-ca-action="ajouter"]').click();
  await charte('« Ajouter des mois », avant le fichier','Choisir un fichier');
  await page.locator('#ca-fichier').setInputFiles(xlsx);
  await page.waitForSelector(B+' [data-ca-action="ajouter-mois"]');
  assert.deepEqual(await rangees('.ca-panneau table:not([data-ca-ecartees]) tbody tr'),[['Septembre 2026','27 vols','3 rôles · 3 jours','nouveau'],
    ['Octobre 2026','416 vols','3 rôles · 31 jours','nouveau'],['Novembre 2026','380 vols','3 rôles · 28 jours','nouveau']]);
  assert.equal(await texte('[data-ca-ecartees] caption'),'2 cases écartées');
  assert.deepEqual(await rangees('[data-ca-ecartees] tbody tr'),[['7 octobre 2026','Secteur chaud · Cuisinier','heures supp titulaires plus grandes que les heures réalisées'],
    ['8 octobre 2026','Secteur plonge · Plongeur','une heure négative (titulaires)']]);
  assert.match(await texte('.ca-panneau'),/Corrigez le classeur et réimportez-le pour les garder\./);
  assert.deepEqual(await mois(),[],'rien n’est écrit avant « Ajouter ces mois »');
  await charte('« Ajouter des mois », le fichier lu','Ajouter ces mois');
  await page.locator(B+' [data-ca-action="ajouter-mois"]').click();
  assert.deepEqual(await mois(),['2026-09','2026-10','2026-11']);
  assert.equal(await page.locator(B+' .ca-panneau').count(),0,'le panneau se ferme');
  assert.equal(await page.locator(B+' tr[data-ca-mois="2026-10"] .ca-etat').innerText(),'2 cases écartées');
  // Évolution 54 (b) : novembre n'a aucun vol le 30, aucune heure les 29 et 30 (l'unité fictive s'arrête le 29 novembre).
  assert.equal(await page.locator(B+' tr[data-ca-mois="2026-11"] .ca-etat').innerText(),'1 jour sans vols · 2 jours sans heures');
  // Retouche 50b.1 : « 2 cases écartées » a la couleur de « à refaire » (règle 16) ; évolution 54 (b) : les jours qui manquent
  // aussi. « Complet », la couleur de « tient les seuils » : tests/calage-jours-manquants-browser.cjs.
  const couleur=sel=>page.locator(B+' '+sel).evaluate(e=>getComputedStyle(e).color);
  const couleurEcartees=await couleur('tr[data-ca-mois="2026-10"] .ca-etat>.refaire');
  assert.equal(couleurEcartees,await page.evaluate(()=>{const d=document.createElement('span');d.style.color='var(--ds-attente-texte)';document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c;}),'les cases écartées : la couleur de l’état « à refaire »');
  assert.equal(await couleur('tr[data-ca-mois="2026-11"] .ca-etat>.refaire:first-child'),couleurEcartees,'les jours qui manquent : la couleur des cases écartées');
  await annuler();assert.deepEqual(await mois(),[],'↶ : les mois ajoutés repartent');
  await annuler(true);assert.deepEqual(await mois(),['2026-09','2026-10','2026-11'],'↷ : ils reviennent');
  await charte('la page, trois mois passés','Calculer un calage');

  /* ---- un mois ouvert : ses cases écartées ---- */
  await page.locator(B+' tr[data-ca-mois="2026-10"] th').click();
  assert.equal(await texte('#ca-p-titre'),'Octobre 2026');
  assert.equal(await page.locator(B+' .ca-panneau [data-ca-ecartees] tbody tr').count(),2);
  await charte('un mois ouvert','Calculer un calage');

  /* ---- « Calculer un calage » (évolution 43 c ; avant, « Nouveau calage ») : calculer, « Arrêter », « Recommencer » ---- */
  assert.equal(await texte('[data-ca-action="nouveau"]'),'Calculer un calage','le geste garde son clic, son nom change');
  await page.locator(B+' [data-ca-action="nouveau"]').click();
  assert.equal(await texte('#ca-p-titre'),'Calculer un calage','le titre de son panneau');
  // La barre de progression prend le jeton de l'état « au travail » (--ds-travail), plus la couleur de l'accent.
  assert.deepEqual(await page.evaluate(()=>{const p=document.querySelector('#rg-calage [data-ca-progression]'),t=document.createElement('i');
    t.style.color='var(--ds-travail)';document.body.append(t);const travail=getComputedStyle(t).color;t.style.color='var(--ds-accent)';const accent=getComputedStyle(t).color;t.remove();
    const c=getComputedStyle(p).accentColor;return [p.getAttribute('aria-label'),c===travail,c===accent];}),['Le calcul du calage',true,false]);
  await page.waitForFunction(()=>{const p=document.querySelector('#rg-calage [data-ca-progression]');
    if(p&&p.value>0&&p.value<p.max){document.querySelector('#rg-calage [data-ca-action="arreter"]').click();return true;}return false;},null,{timeout:60000});
  assert.match(await texte('.ca-panneau [role=status]'),/^Arrêté à \d+ jours sur 63 : rien n’est gardé\.$/);
  assert.deepEqual((await calages()).calages,[],'arrêté : rien n’est gardé');
  assert.equal(await texte('[data-ca-action="apprendre"]'),'Recommencer','après « Arrêter », « Recommencer » (avant, « Apprendre »)');
  await page.locator(B+' [data-ca-action="apprendre"]').click();
  assert.match(await texte('.ca-panneau'),/Calcule sur septembre à novembre 2026\./);
  await charte('« Calculer un calage », pendant le calcul');
  await page.waitForSelector(B+' [data-ca-action="garder"]',{timeout:120000});
  assert.equal(await page.locator(B+' [data-ca-champ="nom-verdict"]').inputValue(),'Septembre à novembre 2026');
  assert.match(await texte('.ca-panneau'),/Calculé sur 91 jours, de septembre à novembre 2026 : il tient les seuils\./);
  assert.deepEqual((await rangees('[data-ca-seuils] tbody tr')).map(r=>[r[0],r[2],r[3]]),[['Écart moyen par jour','5 % au plus','✓ tient'],['Biais','2 % au plus','✓ tient'],['Fourchette','de 70 à 90 % des jours','✓ tient']]);
  assert.deepEqual((await rangees('[data-ca-groupes] tbody tr')).map(r=>r.slice(0,2)),[['Cuisine','le calcul, augmenté de 31 %'],['Plonge','le calcul, réduit de 20 %'],['Bureau','non simulé']]);
  assert.equal(await page.locator(B+' [data-ca-champ="utiliser"]').isChecked(),true);
  await charte('« Calculer un calage », le verdict','Garder ce calage');
  await page.locator(B+' [data-ca-action="garder"]').click();
  const e1=await calages();
  assert.equal(e1.calages.length,1);
  const id=e1.calages[0].id;
  assert.equal(e1.utilise,id,'gardé, utilisé');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id+'"]').getAttribute('class'),'utilise');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id+'"] .ca-etat').innerText(),'tient les seuils');
  assert.deepEqual(await page.$$eval(B+' .ca-calages thead th',x=>x.map(t=>t.textContent.trim())).then(t=>t.slice(0,5)),['Utilisé','Calage','Mois passés','Écart moyen par jour','État'],'les mots de la charte (règle 24)');
  assert.equal(await texte('#ca-p-titre'),'Septembre à novembre 2026','le panneau du calage gardé s’ouvre');
  await charte('un calage gardé','Calculer un calage');
  await annuler();assert.deepEqual((await calages()).calages,[],'↶ : le calage n’est plus gardé');
  assert.equal(await page.locator(B+' input[name="ca-utilise"][value=""]').isChecked(),true,'« Aucun » est utilisé');
  await annuler(true);assert.equal((await calages()).utilise,id,'↷ : il revient, utilisé');

  /* ---- utiliser « Aucun », ↶ ---- */
  await page.locator(B+' input[name="ca-utilise"][value=""]').check();
  assert.equal((await calages()).utilise,null);
  assert.equal(await page.locator(B+' tr.ca-aucun').getAttribute('class'),'ca-aucun utilise');
  await annuler();assert.equal((await calages()).utilise,id,'↶ : le calage est de nouveau utilisé');

  /* ---- renommer : refusé vide ou trop long ; renommé ; ↶ ---- */
  await page.locator(B+' tr[data-ca-calage="'+id+'"] th').click();
  await page.waitForSelector(B+' #ca-nom');
  // Retouche 50b.1 : le refus dit quoi faire, selon le nom (règle 21).
  for(const [nom,faire] of [['  ','écrivez-en un.'],['x'.repeat(81),'écrivez-en un plus court.']]){
    await page.locator(B+' #ca-nom').fill(nom);await page.locator(B+' [data-ca-action="renommer"]').click();
    assert.equal(await texte('.ca-panneau .ca-refus'),'Un nom de 1 à 80 caractères est attendu : '+faire);
    assert.equal((await calages()).calages[0].nom,'Septembre à novembre 2026','refusé : le nom ne change pas');
  }
  await page.locator(B+' #ca-nom').fill('Essai fictif');await page.locator(B+' #ca-nom').press('Enter');
  assert.equal((await calages()).calages[0].nom,'Essai fictif');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id+'"] th').innerText(),'Essai fictif');
  await annuler();assert.equal((await calages()).calages[0].nom,'Septembre à novembre 2026','↶ : le nom d’avant');

  /* ---- un groupe ouvert, puis le retour ---- */
  await page.locator(B+' tr[data-ca-groupe="Cuisine"] th').click();
  await page.waitForSelector(B+' [data-cg-mois]',{timeout:120000});
  assert.equal(await texte('#ca-p-titre'),'Cuisine');
  assert.deepEqual((await rangees('[data-cg-mois] tbody tr')).map(r=>r.slice(0,2)),[['Septembre 2026','3'],['Octobre 2026','30'],['Novembre 2026','28'],['Tous les mois','61']]);
  assert.match(await texte('[data-cg-formule]'),/1,31 ×/);
  assert.equal(await page.locator(B+' [data-cg-nuage] svg').count(),1,'le nuage du groupe');
  await charte('le détail d’un groupe','Appliquer aux temps par vol : × 1,307');
  await page.locator(B+' [data-cg="jours"]').click();
  assert.equal(await texte('#ca-p-titre'),'Jours et cases écartés');
  await charte('les jours et cases écartés d’un groupe','Calculer un calage');
  await page.locator(B+' [data-ca-retour="groupe"]').click();
  await page.evaluate(()=>{const p=document.querySelector('.ca-panneau');p.scrollTop=p.scrollHeight;});
  await page.locator(B+' [data-cg="formules"]').click();
  assert.equal(await texte('#ca-p-titre'),'Formules essayées');
  assert.equal(await page.evaluate(()=>document.querySelector('.ca-panneau').scrollTop),0,'une vue nouvelle se lit d’en haut');
  await charte('les formules essayées','Calculer un calage');
  await page.locator(B+' [data-ca-retour="groupe"]').click();
  await page.locator(B+' [data-cg="rejeu"]').click();
  assert.equal(await texte('#ca-p-titre'),'Rejouer avec un planning');
  await charte('rejouer avec un planning','Choisir un planning');
  await page.locator(B+' [data-ca-retour="groupe"]').click();
  assert.equal(await texte('#ca-p-titre'),'Cuisine');
  await page.locator(B+' [data-ca-retour="calage"]').click();
  assert.equal(await texte('#ca-p-titre'),'Septembre à novembre 2026','le retour : le panneau du calage');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.caGroupe),'Cuisine','le clavier revient au groupe ouvert');

  /* ---- un temps par vol changé : « à refaire », puis refait à sa place ---- */
  await page.locator(B+' [data-ca-action="fermer"]').click();
  await page.evaluate(()=>Sim.reglages.changer(()=>{const b=Sim.reglages.etat.bareme.cuisine,k=Object.keys(b)[0];b[k]=b[k]*1.1;},'Un temps par vol fictif changé.'));
  await nav.aller(page,'rg-simulation');await nav.aller(page,'rg-calage');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id+'"] .ca-etat').innerText(),'à refaire');
  assert.equal(await couleur('tr[data-ca-calage="'+id+'"] .ca-etat'),couleurEcartees,'« à refaire » et les cases écartées : une seule couleur');
  await page.locator(B+' tr[data-ca-calage="'+id+'"] th').click();
  assert.equal(await texte('.ca-refaire'),'À refaire : les temps par vol ont changé.');
  await charte('un calage à refaire','Refaire avec les mêmes mois');
  await page.locator(B+' [data-ca-action="refaire"]').click();
  await page.waitForSelector(B+' [data-ca-action="garder"]',{timeout:120000});
  assert.equal(await texte('#ca-p-titre'),'Refaire le calage');
  assert.equal(await page.locator(B+' [data-ca-champ="nom-verdict"]').inputValue(),'Septembre à novembre 2026','le nom du calage refait');
  await page.locator(B+' [data-ca-action="garder"]').click();
  const e2=await calages(),id2=e2.calages[0].id;
  assert.equal(e2.calages.length,1,'le calage refait prend la place de l’ancien');
  assert.notEqual(id2,id);
  assert.equal(e2.utilise,id2,'et reste utilisé');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id2+'"] .ca-etat').innerText(),'tient les seuils');

  /* ---- supprimer, ↶ ; retirer un mois, ↶ ---- */
  await page.locator(B+' [data-ca-action="fermer"]').click();
  await page.locator(B+' tr[data-ca-calage="'+id2+'"]').hover();
  await page.locator(B+' [data-ca-supprimer="'+id2+'"]').click();
  assert.deepEqual((await calages()).calages,[]);
  await annuler();
  assert.deepEqual((await calages()).calages.map(c=>c.id),[id2],'↶ : le calage revient');
  assert.equal((await calages()).utilise,id2,'utilisé, comme avant');
  await page.locator(B+' tr[data-ca-mois="2026-11"]').hover();
  await page.locator(B+' [data-ca-retirer="2026-11"]').click();
  assert.deepEqual(await mois(),['2026-09','2026-10']);
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id2+'"] .ca-etat').innerText(),'à refaire','un mois retiré : le calage est à refaire');
  await annuler();assert.deepEqual(await mois(),['2026-09','2026-10','2026-11'],'↶ : le mois revient');
  assert.equal(await page.locator(B+' tr[data-ca-calage="'+id2+'"] .ca-etat').innerText(),'tient les seuils');

  /* ---- « Rôles et services », un groupe à modifier, l'aide ---- */
  await page.locator(B+' [data-ca-action="roles"]').click();
  assert.equal(await texte('#ca-p-titre'),'Rôles et services');
  assert.deepEqual((await rangees('.ca-panneau tbody tr')).map(r=>r.slice(0,3)),[['Cuisine','Secteur chaud · Cuisinier','Cuisine froide'],['Plonge','Secteur plonge · Plongeur','Plonge'],['Bureau','Secteur bureau · Agent de bureau','non simulé']]);
  await charte('« Rôles et services »','Nouveau groupe de rôles');
  await page.locator(B+' tr[data-ca-groupe-roles="1"]').click();
  assert.equal(await page.locator(B+' [data-ca-champ="nom-groupe"]').inputValue(),'Plonge');
  // Retouche 50b.1 : « non simulé », le mot du tableau, aussi dans « Ce qu’il couvre » (règle 24).
  assert.deepEqual(await page.locator(B+' [data-ca-champ="couvre"] option').allTextContents(),['Des services','L’encadrement d’un service','Les chauffeurs camion','Les chauffeurs VL','Non simulé']);
  await charte('un groupe de rôles à modifier','Calculer un calage');
  await page.locator(B+' [data-ca-retour="roles"]').click();
  assert.equal(await texte('#ca-p-titre'),'Rôles et services');
  await page.locator(B+' [data-ca-action="aide"]').click();
  assert.equal(await texte('#ca-p-titre'),'Le calage');
  await charte('l’aide','Calculer un calage');

  /* ---- le clavier : Entrée ouvre une rangée, Échap ferme et rend le clavier à la rangée ---- */
  await page.locator(B+' [data-ca-action="fermer"]').click();
  await page.locator(B+' tr[data-ca-calage="'+id2+'"]').focus();
  await page.keyboard.press('Enter');
  assert.equal(await texte('#ca-p-titre'),'Septembre à novembre 2026','Entrée ouvre le calage');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator(B+' .ca-panneau').count(),0,'Échap ferme le panneau');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.caCalage),id2,'le clavier revient à la rangée');
  await page.locator(B+' tr[data-ca-mois="2026-09"]').focus();await page.keyboard.press('Enter');
  assert.equal(await texte('#ca-p-titre'),'Septembre 2026','Entrée ouvre un mois');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('calage-page-browser : ok — ajouter des mois (deux cases écartées), apprendre, arrêter, garder, utiliser, renommer, un groupe et son retour, à refaire puis refait, supprimer, retirer un mois, et ↶ pour chacun ; la charte tenue dans les deux thèmes sur '+ecrans.length+' écrans :\n  '+budgets.join('\n  '));
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
