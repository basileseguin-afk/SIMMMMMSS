/* Évolution 32, seconde moitié (e) — le détail d'un groupe de rôles, dans la page « Calage » : ce que faisait le panneau
 * « Réel et calage » de la page Période (évolutions 11 et 17), à sa nouvelle place. Sur l'unité fictive de l'évolution 17
 * (tests/calage-17-fictif.cjs : une cuisine en puissance, une plonge à effectif fixe, un bureau hors simulation), à
 * 1 366 × 768 :
 *   A. un fichier d'heures d'avant (date;role;heures_titulaires;…) s'ajoute par « Ajouter des mois », après les vols : il
 *      complète chaque mois ; le calage appris est celui du module (le même identifiant : mêmes mois, même politique, même
 *      verdict) ; ses groupes disent leur effectif prévu et leur écart ; la cuisine, sa formule en puissance, « à la
 *      limite » ; la plonge « en sur-effectif » ; leurs mois, leur nuage et leurs formules essayées, ceux du module ;
 *   B. un classeur standard (tests/apprentissage-fictif.cjs) : « Appliquer aux temps par vol » le × a de la cuisine (le
 *      travail de ses services × a, sa ligne du calage appliquée, le calage à refaire), « Annuler » revient exactement ;
 *      « Exporter la comparaison » : le classeur du module ; écarter un jour, le remettre ; le rejeu avec un planning
 *      fictif (un planning refusé, la ligne nommée), sa progression, ses équipes, sa comparaison, celle du module ;
 *      « Caler le travail », arrêté puis jusqu'au bout ; le planning ne se garde pas.
 * Tout est inventé : unité, vols, secteurs, rôles, heures, planning. Aucune capture d'écran. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js'),R=require('../moteur/reel.js'),C=require('../moteur/calage-periode.js');
const A=require('../moteur/apprendre.js'),MA=require('../mois-appris.js'),P=require('../calage-page.js'),EC=require('../echanges-calage.js');
// La page dit les phrases du moteur avec ses mots (évolution 19 a : « temps par vol »).
const MM=require('../mots-moteur.js');
const F=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
// « ← <nom du calage> » ; « Arrêter », pendant le calcul du détail d'un groupe, porte le même retour, avec son propre
// attribut (prompt 45b h) : ne viser que le premier, sinon deux boutons répondent et le clic échoue selon le moment.
const RETOUR_CALAGE=' [data-ca-retour="calage"]:not([data-ca-arreter])';
const B='#rg-calage',CLE_REGLAGES='ory-calage-v1',CLE_CALAGES='ory-calages-v1',CLE_MOIS='ory-apprentissage-v1';
const net=s=>String(s||'').replace(/\s+/g,' ').trim();
const fr=(x,k=2)=>(Math.round(x*10**k)/10**k+0).toLocaleString('fr-FR',{maximumFractionDigits:k});
const json=x=>JSON.parse(JSON.stringify(x));
const MOIS=['Septembre 2026','Octobre 2026','Novembre 2026'];
/**
 * Le calage de la page est-il celui du module ? Les mêmes mois, groupes, rôles et services, signature, politique et
 * verdict ; un nombre à 1e-9 près (relatif) : le navigateur et Node n'arrondissent pas toujours le dernier chiffre d'une
 * puissance de la même façon, d'où un identifiant qui peut différer.
 */
function proche(x,y,ici){
  if(typeof x==='number'&&typeof y==='number')return assert.ok(x===y||Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(x),Math.abs(y)),ici+' : '+x+' ≠ '+y);
  if(x&&y&&typeof x==='object'&&typeof y==='object'){
    assert.deepEqual(Object.keys(x).sort(),Object.keys(y).sort(),ici+' : les champs');
    for(const k of Object.keys(x))proche(x[k],y[k],ici+'.'+k);
    return;
  }
  assert.deepEqual(x,y,ici);
}
function memeCalage(page,module,nom){
  const c=json(module);
  for(const k of ['mois','correspondance','signature'])assert.deepEqual(page[k],c[k],nom+' : '+k);
  proche({...page.politique,date:null},{...c.politique,date:null},nom+' : politique');
  proche(page.verdict,c.verdict,nom+' : verdict');
}

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-calage-groupe-'));
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  page.on('pageerror',e=>erreurs.push(e.message));
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  const lire=cle=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),cle);
  const texte=sel=>page.locator(B+' '+sel).innerText().then(net);
  const rangees=sel=>page.$$eval(B+' '+sel,l=>l.map(r=>[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').trim())));
  const etatDuCalage=id=>page.locator(B+' tr[data-ca-calage="'+id+'"] .ca-etat').innerText();
  const telecharger=async fn=>{const [d]=await Promise.all([page.waitForEvent('download'),fn()]);const f=path.join(dossier,d.suggestedFilename());await d.saveAs(f);return f;};
  const pret=CO.preparerSauvegarde(F.sauvegarde(),F.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;

  /** L'unité fictive restaurée, ses groupes de rôles ; la page « Calage ». */
  const depart=async correspondance=>{
    await page.goto(URL_V1);await nav.pret(page);
    await page.evaluate(()=>localStorage.clear());await nav.recharger(page);
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(F.sauvegarde())));
    const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await nav.pret(page);
    await page.evaluate(([k,c])=>localStorage.setItem(k,JSON.stringify({correspondance:c,decisions:{}})),[CLE_REGLAGES,correspondance]);
    await nav.recharger(page);
    await nav.aller(page,'rg-calage');
  };
  /** « Ajouter des mois » : rend ce que le fichier apporte (le tableau, avant d'écrire), puis l'ajoute. */
  const ajouter=async f=>{
    await page.locator(B+' [data-ca-action="ajouter"]').click();
    await page.locator('#ca-fichier').setInputFiles(f);
    await page.waitForSelector(B+' [data-ca-action="ajouter-mois"]');
    const apports=await rangees('.ca-panneau table:not([data-ca-ecartees]) tbody tr');
    await page.locator(B+' [data-ca-action="ajouter-mois"]').click();
    return apports;
  };
  /** « Nouveau calage », appris jusqu'au bout et gardé : le calage gardé. */
  const apprendreEtGarder=async()=>{
    await page.locator(B+' [data-ca-action="nouveau"]').click();
    await page.waitForSelector(B+' [data-ca-action="garder"]',{timeout:180000});
    await page.locator(B+' [data-ca-action="garder"]').click();
    const e=await lire(CLE_CALAGES);assert.equal(e.utilise,e.calages[0].id,'gardé, utilisé');
    return e.calages[0];
  };
  /** Le même apprentissage, en Node, sur ce que la page a donné au module : la sauvegarde de l'unité, ses options, les mois. */
  const apprendreEnNode=async()=>{
    const sv=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.a.sauvegarde())));
    const options=await page.evaluate(()=>Sim.calagePage.a.options());
    const reg=R.validerReglages(await lire(CLE_REGLAGES)),entree=await lire(CLE_MOIS);
    return A.apprendre(sv,entree.mois,{correspondance:reg.correspondance,decisions:reg.decisions,options});
  };
  /** Ouvre le panneau d'un calage gardé (un clic sur sa rangée ouverte le fermerait), à sa vue d'ensemble. */
  const ouvrirCalage=async id=>{
    const tr=page.locator(B+' tr[data-ca-calage="'+id+'"]');
    if(await tr.getAttribute('aria-current')!=='true')await tr.locator('th').click();
    else if(await page.locator(B+RETOUR_CALAGE).count())await page.locator(B+RETOUR_CALAGE).click();
    await page.waitForSelector(B+' [data-ca-groupes]');
  };
  /** Ouvre le détail d'un groupe du calage ouvert ; attend sa comparaison (il rejoue les mois du calage). */
  const ouvrirGroupe=async nom=>{
    await page.locator(B+' tr[data-ca-groupe="'+nom+'"] th').click();
    await page.waitForSelector(B+' [data-cg-mois]',{timeout:180000});
    assert.equal(await texte('#ca-p-titre'),nom);
  };

  /* ==== A. un fichier d'heures d'avant, par « Ajouter des mois » (unité de l'évolution 17) ==== */
  await depart(F.CORRESPONDANCE);
  let apports=await ajouter(fichier('vols-fictifs.csv',F.volsCsv()));
  assert.deepEqual(apports.map(r=>[r[0],r[2],r[3]]),MOIS.map(m=>[m,'—','nouveau']),'les vols seuls : trois mois nouveaux, sans heures');
  assert.deepEqual((await rangees('tr[data-ca-mois]')).map(r=>r[0]),MOIS);
  assert.ok((await rangees('tr[data-ca-mois]')).every(r=>r.includes('vols sans heures')),'chaque mois : des vols sans heures');
  const heuresDAvant=F.reelCsv(bilan);
  assert.match(heuresDAvant.split('\n')[0],/^date;role;heures_titulaires;heures_interim;heures_supp/,'le format d’avant');
  apports=await ajouter(fichier('heures-avant.csv',heuresDAvant));
  assert.deepEqual(apports.map(r=>[r[0],r[1],r[3]]),MOIS.map(m=>[m,'—','complète ce mois']),'les heures d’avant complètent chaque mois');
  // Évolution 54 (b) : chaque mois a ses vols et ses heures, sans case écartée ; les jours d'avant le 28 septembre et d'après
  // le 29 novembre, hors de l'unité fictive, se disent (« N jours sans vols »).
  assert.ok((await rangees('tr[data-ca-mois]')).every(r=>!r.some(c=>/vols sans heures|heures sans vols|écartée/.test(c))),'chaque mois a ses vols et ses heures');
  const calageA=await apprendreEtGarder(),rA=await apprendreEnNode(),attenduA=A.calageDe(rA);
  memeCalage(calageA,attenduA,'A');
  assert.deepEqual(calageA.verdict.lignes.map(l=>[l.nom,l.etat]),[['Cuisine','cale'],['Plonge','constante'],['Bureau','non-simule']]);
  // Les groupes du calage : leur effectif prévu en mots, leur écart moyen par jour.
  await ouvrirCalage(calageA.id);
  assert.deepEqual(await rangees('[data-ca-groupes] tbody tr'),P.groupesDuCalage(json(attenduA)).map(g=>[g.nom,g.prevu,g.ecart]));
  // La cuisine : sa formule en puissance, « à la limite » ; ses mois et son nuage, ceux du module.
  const rap=nom=>rA.rapport.lignes.find(l=>l.nom===nom),cmp=nom=>rA.comparaison.lignes.find(l=>l.nom===nom);
  await ouvrirGroupe('Cuisine');
  assert.equal(await texte('[data-cg-formule]'),MM.dire(rap('Cuisine').retenu.formule));
  assert.match(rap('Cuisine').retenu.formule,/puissance 0,4$/);
  assert.equal(await texte('[data-cg-statut]'),rap('Cuisine').statut.nom+' : '+rap('Cuisine').lecture);
  assert.equal(await texte('[data-cg-statut]'),'à la limite : besoin');
  assert.deepEqual((await rangees('[data-cg-mois] tbody tr')).map(r=>r.slice(0,3)),
    cmp('Cuisine').mois.map((m,i)=>[MOIS[i],String(m.jours),fr(m.mae)]).concat([['Tous les mois',String(cmp('Cuisine').periode.jours),fr(cmp('Cuisine').periode.mae)]]));
  assert.equal(await page.locator(B+' [data-cg-nuage] .pcn-point').count(),cmp('Cuisine').jours.length,'un point du nuage par jour appris');
  // Retouche 50b.1 : les mots de la charte (règle 24), « écart moyen par jour ».
  assert.deepEqual((await page.$$eval(B+' [data-cg-mois] thead th',x=>x.map(t=>t.textContent.trim()))).slice(0,3),['Mois','Jours','Écart moyen par jour (ETP)']);
  assert.equal(await page.locator(B+' [data-cg="appliquer"]').count(),0,'une puissance ne s’applique pas aux temps par vol');
  // Ses formules essayées : celles du rapport, la retenue dite.
  await page.locator(B+' [data-cg="formules"]').click();
  const l=rap('Cuisine'),modeles=[l.references.moteur,l.references.constante,...l.candidats];
  assert.deepEqual(await page.$$eval(B+' [data-cg-modele]',x=>x.map(r=>r.dataset.cgModele)),modeles.map(m=>m.modele));
  assert.equal(net(await page.locator(B+' [data-cg-modele="'+l.retenu.modele+'"] td:last-child').innerText()),'retenue');
  // Retouche 50b.1 : la référence « moteur » se dit « le calcul tel quel », dans son nom et dans les raisons (règle 24).
  assert.equal(await page.locator(B+' [data-cg-modele="moteur"] th').evaluate(t=>t.firstChild.textContent.trim()),'le calcul tel quel');
  assert.doesNotMatch(await texte('[data-cg-formules]'),/moteur/,'aucune formule ne se dit « moteur »');
  await page.locator(B+' [data-ca-retour="groupe"]').click();
  await page.locator(B+RETOUR_CALAGE).click();
  // La plonge : « en sur-effectif », l'effectif mis ; sa formule, celle du module.
  await ouvrirGroupe('Plonge');
  assert.equal(await texte('[data-cg-formule]'),MM.dire(rap('Plonge').retenu.formule));
  assert.equal(await texte('[data-cg-statut]'),'en sur-effectif : effectif mis');
  await page.locator(B+RETOUR_CALAGE).click();

  /* ==== B. un classeur standard : appliquer, annuler, exporter, écarter, le rejeu, le calage du travail ==== */
  await depart(AF.CORRESPONDANCE);
  const xlsx=path.join(dossier,'classeur-fictif.xlsx');
  fs.writeFileSync(xlsx,Buffer.from(T.ecrireClasseur([{nom:'Vols',lignes:T.lireCsv(F.volsCsv())},{nom:'Heures',lignes:AF.heuresDuBilan(bilan)}])));
  apports=await ajouter(xlsx);
  assert.deepEqual(apports.map(r=>r[3]),['nouveau','nouveau','nouveau']);
  const calage=await apprendreEtGarder(),rB=await apprendreEnNode();
  memeCalage(calage,A.calageDe(rB),'B');
  await ouvrirCalage(calage.id);
  await ouvrirGroupe('Cuisine');
  const ligneCuisine=calage.politique.lignes.find(x=>x.nom==='Cuisine'),a=ligneCuisine.parametres.a;
  assert.equal(ligneCuisine.modele,'x-a');
  assert.equal(await texte('[data-cg="appliquer"]'),'Appliquer aux temps par vol : × '+fr(a,3));

  // « Appliquer » : le travail de la cuisine × a ; sa ligne du calage appliquée ; le calage à refaire. « Annuler » : exactement.
  const etatTravail=()=>page.evaluate(()=>JSON.parse(JSON.stringify({bareme:Sim.reglages.etat.bareme,complet:Sim.reglages.baremeComplet(),ateliers:Sim.ateliers.state.ateliers,categories:Sim.ateliers.state.categories||{}})));
  const avantTravail=await etatTravail();
  await page.locator(B+' [data-cg="appliquer"]').click();
  await page.waitForFunction(()=>(JSON.parse(localStorage.getItem('ory-calage-v1')).applications||[]).length===1);
  const apres=await etatTravail();
  for(const [k,v] of Object.entries(avantTravail.complet.cuisine))assert.equal(apres.bareme.cuisine[k],Math.round(v*a*100)/100,'temps par vol de la cuisine, '+k);
  for(const s of Object.keys(avantTravail.bareme).filter(s=>s!=='cuisine'))assert.deepEqual(apres.bareme[s],avantTravail.bareme[s],'les autres services ne bougent pas : '+s);
  const app=(await lire(CLE_REGLAGES)).applications[0];
  assert.deepEqual([app.ligne,app.services,app.a],['Cuisine',['cuisine'],a]);
  assert.deepEqual((await lire(CLE_CALAGES)).calages[0].politique.lignes.find(x=>x.nom==='Cuisine'),json(C.ligneAppliquee(ligneCuisine)),'le facteur est dans les temps par vol : il ne compte pas deux fois');
  assert.equal(await etatDuCalage(calage.id),'à refaire','les temps par vol ont changé : le calage est à refaire');
  assert.equal(await texte('[data-cg-application]'),'Appliqué aux temps par vol : × '+fr(a,3)+'. Annuler');
  await page.locator(B+' [data-cg="annuler-application"]').click();
  await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('ory-calage-v1')).applications);
  assert.deepEqual(await etatTravail(),avantTravail,'« Annuler » : les temps par vol d’avant, à l’identique');
  assert.deepEqual((await lire(CLE_CALAGES)).calages[0].politique,calage.politique,'la ligne du calage revient');
  assert.equal(await etatDuCalage(calage.id),'tient les seuils','et le calage est à jour');

  // « Exporter la comparaison » : le classeur du module (echanges-calage.js), feuille par feuille, hors la date du Lisez-moi.
  await ouvrirCalage(calage.id);
  await ouvrirGroupe('Cuisine');
  const lu=await T.lireClasseur(new Uint8Array(fs.readFileSync(await telecharger(()=>page.locator(B+' [data-cg="exporter"]').click()))));
  const attendu=EC.calageVersClasseur({comparaison:rB.comparaison,reel:rB.controle,rapport:rB.rapport},{periode:rB.periode,reel:'les mois passés',correspondance:calage.nom,calculeLe:new Date()});
  assert.deepEqual(lu.map(f=>f.nom),attendu.map(f=>f.nom));
  const relu=await T.lireClasseur(new Uint8Array(T.ecrireClasseur(attendu)));
  const sansDate=lignes=>json(lignes).map(r=>r.map(c=>(typeof c==='string'&&/^Calculée? le /.test(c)?'':c)));
  for(const [i,f] of relu.entries())assert.deepEqual(sansDate(lu[i].lignes),sansDate(f.lignes),'la feuille « '+f.nom+' »');

  // Écarter un jour : une décision ; le calage est à refaire ; le jour se remet, le calage est de nouveau à jour.
  await page.locator(B+' [data-cg="jours"]').click();
  const jour=rB.comparaison.lignes.find(x=>x.nom==='Cuisine').jours[5].date;
  // Retouche 50b.1 : un jour se dit en mots, comme dans le tableau (règle 25).
  assert.equal(await page.locator(B+' [data-cg-champ="ecarter"] option[value="jour:'+jour+'"]').textContent(),P.jourEnMots(jour));
  await page.locator(B+' [data-cg-champ="ecarter"]').selectOption('jour:'+jour);
  await page.locator(B+' [data-cg="ecarter"]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ory-calage-v1')).decisions.ecartes.jours.length===1);
  assert.deepEqual((await lire(CLE_REGLAGES)).decisions.ecartes.jours,[jour]);
  assert.equal(await etatDuCalage(calage.id),'à refaire','une décision changée : le calage est à refaire');
  await page.waitForSelector(B+' [data-cg-champ="remettre"] option[value="jour:'+jour+'"]',{state:'attached',timeout:180000});
  assert.match(await texte('[data-cg-ecartes]'),new RegExp(P.jourEnMots(jour)+' tous jour écarté par vous'));
  assert.equal(await page.locator(B+' [data-cg-champ="remettre"] option[value="jour:'+jour+'"]').textContent(),P.jourEnMots(jour)+', jour écarté par vous');
  await page.locator(B+' [data-cg-champ="remettre"]').selectOption('jour:'+jour);
  await page.locator(B+' [data-cg="remettre"]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ory-calage-v1')).decisions.ecartes.jours.length===0);
  assert.equal(await etatDuCalage(calage.id),'tient les seuils','remis : le calage est de nouveau à jour');
  await page.locator(B+' [data-ca-retour="groupe"]').click();

  // Le rejeu : un planning fictif, la cuisine froide chaque jour de vols, une nuit qui passe minuit.
  const datesVols=[...new Set(F.vols().map(v=>v.date))].sort();
  const planningCsv='date;service;equipe;debut;fin;personnes;jour\n'+datesVols.flatMap((d,i)=>[d+';Cuisine froide;Cuisine froide nuit;20:00;04:00;'+(2+i%2)+';-1',
    d+';CUISINE FROIDE;cuisine froide equipage;21:00;05:00;1;-1']).join('\n')+'\n';
  await page.locator(B+' [data-cg="rejeu"]').click();
  await page.locator('#cg-planning').setInputFiles(fichier('planning-faux.csv','date;service;equipe;debut;fin;personnes\n'+datesVols[0]+';Cuisine froide;Inconnue;20:00;04:00;2\n'));
  await page.waitForSelector(B+' .ca-refus');
  assert.match(await texte('.ca-refus'),/^Planning refusé : ligne 2 : équipe inconnue « Inconnue »/);
  await page.locator('#cg-planning').setInputFiles(fichier('planning-fictif.csv',planningCsv));
  await page.waitForSelector(B+' [data-cg="rejouer"]');
  assert.equal(await texte('.ca-fichier b'),'planning-fictif.csv');
  assert.match(await texte('.ca-fichier'),new RegExp('^planning-fictif\\.csv : '+2*datesVols.length+' lignes, du '+P.jourEnMots(datesVols[0])+' au '+P.jourEnMots(datesVols.at(-1))+'\\.'));
  await page.locator(B+' [data-cg="rejouer"]').click();
  assert.equal(await page.locator(B+' [data-cg-progression]').count(),1,'la progression paraît');
  await page.waitForFunction(()=>Sim.calagePage.groupe.rejeu&&!Sim.calagePage.groupe.calcul,null,{timeout:180000});
  const nuit=await page.evaluate(d=>Sim.calagePage.groupe.rejeu.resultat.journees.find(j=>j.date===d).extrait.equipes.find(e=>e.id==='cu1'),datesVols[1]);
  assert.deepEqual([nuit.personnes,nuit.debutPoste,nuit.finPresence-nuit.debutPoste],[3,20*60-1440,480],'20:00 → 04:00 la veille, 3 personnes');
  // La comparaison du rejeu, celle du module.
  const bRejeu=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.groupe.rejeu.resultat.bilan)));
  const services=await page.evaluate(()=>Sim.calagePage.services().map(s=>s.id));
  const cRejeu=R.comparer(bRejeu,rB.controle,calage.correspondance,{rejeu:true,services}).lignes.find(x=>x.nom==='Cuisine');
  assert.equal(await texte('[data-cg-rejeu]'),'Le rejeu : heures supp, écart moyen '+fr(cRejeu.rejeu.heuresSupp.mae)+' h par jour, biais '+fr(cRejeu.rejeu.heuresSupp.biais)+' h.');
  assert.equal(await page.locator(B+' [data-cg-rejeu-jours] tbody tr').count(),cRejeu.jours.length);
  // « Caler le travail » : « Arrêter » l'arrête, rien ne reste ; relancé, il va au bout.
  await page.locator(B+' [data-cg="caler-travail"]').click();
  await page.locator(B+' [data-cg="arreter"]').click();
  assert.deepEqual(await page.evaluate(()=>[Sim.calagePage.groupe.calcul,Sim.calagePage.groupe.travail]),[null,null],'arrêté : rien');
  await page.locator(B+' [data-cg="caler-travail"]').click();
  await page.waitForFunction(()=>Sim.calagePage.groupe.travail&&!Sim.calagePage.groupe.calcul,null,{timeout:300000});
  const travail=await page.evaluate(()=>JSON.parse(JSON.stringify(Sim.calagePage.groupe.travail)));
  assert.deepEqual(travail.lignes.map(x=>x.nom),['Cuisine','Plonge'],'les groupes qui ont des services');
  const lt=travail.lignes[0];
  assert.match(await texte('[data-cg-travail]'),lt.cale?new RegExp('^Le travail : × '+fr(lt.facteur)+', '):new RegExp('^Le calage du travail : '));
  // Le planning reste en mémoire : rien de lui ne se garde.
  assert.doesNotMatch(await page.evaluate(()=>JSON.stringify({...localStorage})),/Cuisine froide nuit|planning-fictif/);

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('calage-groupe-browser : ok — un fichier d’heures d’avant par « Ajouter des mois », le calage du module, ses groupes, leurs formules et leurs mois ; appliquer et annuler, exporter la comparaison, écarter et remettre un jour, le rejeu et le calage du travail');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
