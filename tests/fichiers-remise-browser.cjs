/* Retouche 50b.1 (i) — la carte « Sauvegarder tout votre travail » de « Fichiers », sur l'unité fictive de l'évolution 17 et
 * un classeur standard d'apprentissage fictif (tests/calage-17-fictif.cjs, tests/apprentissage-fictif.cjs), à 1 366 × 768 :
 *   1. la place prise : « Dans ce navigateur : 0,52 Mo sur 5 Mo environ. », un seul nombre ; elle suit un mois ajouté ;
 *      ce que laisse « Exporter sans les vols », derrière le « ? » de la page (PROMPT 45c g : avant, sous les boutons) ;
 *   2. « Remettre l'outil à zéro » : la question (son titre, ce qui sera effacé, ce qui serait perdu) et ses trois boutons,
 *      le clavier sur « Annuler » ; « Annuler » et Échap n'effacent rien ;
 *   3. « Remettre à zéro sans sauvegarder » : l'outil repart vide, comme au premier jour ; le tiroir de la version 2 et une
 *      entrée d'un autre site restent ;
 *   4. En deux temps (PROMPT 45a f) : « Tout sauvegarder » télécharge la sauvegarde (avec les mois passés), la question
 *      reste ouverte et dit « Sauvegarde téléchargée à HH:MM. Vérifiez qu’elle est bien enregistrée. » ; son bouton plein
 *      devient « Remettre à zéro », le clavier revient sur « Annuler ». « Annuler » alors ne vide rien ; « Remettre à
 *      zéro » vide l'outil. La question tient son budget aux deux temps, dans les deux thèmes ;
 *   5. en « Lecture seule », le bouton est grisé, avec la raison de « Restaurer un fichier ».
 * Tout est inventé : unité, vols, secteurs, rôles, heures. Aucune capture d'écran. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const nav=require('./nav.cjs');
const T=require('../tableur.js'),PE=require('../moteur/periode.js'),CO=require('../compagnies.js');
const F=require('./calage-17-fictif.cjs'),AF=require('./apprentissage-fictif.cjs');
const {mesurer,BUDGET}=require('./charte-budget-browser.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL_V1=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const B='#rg-calage',Q='dialog#question-remise';
const net=s=>String(s||'').replace(/\s+/g,' ').trim();
/** Les entrées de l'unité : après la remise à zéro, celles du premier jour. */
const DONNEES=['ory-ateliers-v1','ory-modele-v1','orly-plan-v3','orly-flows-v1','ory-vols-v1','ory-apprentissage-v1','ory-calage-v1','ory-calages-v1'];

/** Le classeur fictif : les vols de l'unité fictive (trois mois) et des heures qui suivent son travail simulé. */
function classeur(dossier){
  const pret=CO.preparerSauvegarde(F.sauvegarde(),F.vols()),bilan=PE.depuisSauvegarde(pret.sauvegarde,pret.vols,{},{}).bilan;
  const f=path.join(dossier,'classeur-fictif.xlsx');
  fs.writeFileSync(f,Buffer.from(T.ecrireClasseur([{nom:'Vols',lignes:T.lireCsv(F.volsCsv())},{nom:'Heures',lignes:AF.heuresDuBilan(bilan)}])));
  return f;
}

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const erreurs=[],dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-fichiers-remise-'));
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true});
  page.on('pageerror',e=>erreurs.push(e.message));
  const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
  const cles=()=>page.evaluate(()=>{const l=[];for(let i=0;i<localStorage.length;i++)l.push(localStorage.key(i));return l.sort();});
  const place=()=>page.locator('#sauvegarde-place').innerText().then(net);
  const zero=page.locator('#sauvegarde-zero');
  /** Le budget d'un écran (la règle 8 de la charte), dans les deux thèmes : il se dit dans le journal du test. */
  const budgets=[];
  const budget=async(nom,zone,tenu)=>{
    for(const theme of ['clair','sombre']){
      await page.evaluate(t=>{if(t==='sombre')document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;},theme);
      await page.waitForTimeout(60);
      const m=await page.evaluate(mesurer,zone);
      budgets.push(nom+' ('+theme+') : '+Object.keys(BUDGET).map(k=>k+' '+m.mesures[k]).join(', '));
      // La question tient le budget ; « Fichiers » a sa dette (tests/charte-dette.json), que tests/charte-budget-browser.cjs tient.
      if(tenu)assert.ok(m.mesures.mots<=BUDGET.mots&&m.mesures.boutons<=BUDGET.boutons,nom+' ('+theme+') : '+JSON.stringify(m.mesures));
    }
    await page.evaluate(()=>{delete document.documentElement.dataset.theme;});
  };

  // Le premier jour : ce que l'outil écrit de lui-même, à vide.
  await page.goto(URL_V1);await nav.pret(page);
  await page.evaluate(()=>localStorage.clear());await nav.recharger(page);
  const premierJour=await cles(),valeurs=()=>page.evaluate(l=>l.map(k=>[k,localStorage.getItem(k)]),DONNEES);
  const donneesDuPremierJour=await valeurs();

  /** L'unité fictive (une sauvegarde restaurée), son programme daté, ses groupes de rôles et ses trois mois passés. */
  const remplir=async()=>{
    await nav.aller(page,'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(F.sauvegarde())));
    const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await nav.pret(page);
    await page.evaluate(c=>localStorage.setItem('ory-calage-v1',JSON.stringify({correspondance:c,decisions:{}})),AF.CORRESPONDANCE);
    await nav.recharger(page);
    await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier('vols-dates.csv',F.volsCsv()));
    await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');
  };
  const ajouterMois=async()=>{
    await nav.aller(page,'rg-calage');
    await page.locator(B+' [data-ca-action="ajouter"]').click();
    await page.locator('#ca-fichier').setInputFiles(classeur(dossier));
    await page.waitForSelector(B+' [data-ca-action="ajouter-mois"]');
    await page.locator(B+' [data-ca-action="ajouter-mois"]').click();
    await page.waitForSelector(B+' tr[data-ca-mois="2026-11"]');
  };

  /* ==== 1. la place prise, qui suit un mois ajouté ; la ligne des exports ==== */
  await remplir();
  await nav.aller(page,'u-sauvegarde');
  const avant=await place();
  assert.match(avant,/^Dans ce navigateur : \d+,\d\d Mo sur 5 Mo environ\.$/,avant);
  assert.equal(avant,await page.evaluate(()=>OrlyFichiers.direPlace({caracteres:OrlyMoisAppris.place(localStorage).total})),'le nombre vient de `place`');
  // PROMPT 45c (g) : la place prise est une rangée de la vue « Sauvegarde » ; ce que disaient ses « ? » est derrière celui
  // de la page, avec ce que laisse « Exporter sans les vols » (avant : « Sans les vols : ni les mois passés. », sous les boutons).
  assert.equal(await page.locator('#fi-sauvegarde details').count(),0,'plus de « ? » dans la vue');
  assert.equal(await page.locator('#sauvegarde-place').evaluate(e=>e.closest('ul.fi-rangees')!==null),true,'une rangée');
  assert.equal(net(await page.locator('#page-aide #sauvegarde-contenu').textContent()),'« Exporter sans les vols » : un fichier sans les vols, ni les mois passés.');
  await ajouterMois();
  await nav.aller(page,'u-sauvegarde');
  const apres=await place(),mo=t=>+t.match(/(\d+,\d\d) Mo sur/)[1].replace(',','.');
  assert.ok(mo(apres)>mo(avant),'un mois ajouté : la place grandit ('+avant+' → '+apres+')');
  assert.equal(apres,await page.evaluate(()=>OrlyFichiers.direPlace({caracteres:OrlyMoisAppris.place(localStorage).total})));
  assert.equal(net(await zero.innerText()),'Remettre l’outil à zéro');
  assert.equal(await zero.isEnabled(),true);
  await budget('« Fichiers », l’unité et trois mois passés','#workspace');

  /* ==== 2. la question, ses trois boutons ; « Annuler » et Échap n'effacent rien ==== */
  await page.evaluate(()=>{localStorage.setItem('ory-v2:essai','{"tiroir":true}');localStorage.setItem('autre-site','gardee');});
  const plein=await page.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;});
  await zero.click();
  await page.locator(Q+'[open]').waitFor();
  assert.equal(net(await page.locator(Q+' h2').innerText()),'Remettre l’outil à zéro ?');
  assert.equal(net(await page.locator(Q+' #remise-efface').innerText()),
    'Tout ce que ce navigateur garde sera effacé : l’unité, les vols chargés et les 3 mois passés. L’outil repart vide, comme au premier jour.');
  assert.equal(net(await page.locator(Q+' #remise-perte').innerText()),'Cela ne se défait pas. Aucune sauvegarde n’a été faite depuis ce navigateur ; tout serait perdu.');
  assert.deepEqual(await page.locator(Q+' button').allInnerTexts().then(t=>t.map(net)),['Tout sauvegarder','Remettre à zéro sans sauvegarder','Annuler']);
  assert.equal(await page.locator(Q+' #remise-sauvee').isVisible(),false,'rien n’est encore téléchargé');
  assert.deepEqual(await page.locator(Q+' button').evaluateAll(l=>l.map(b=>b.classList.contains('btn-play'))),[true,false,false],'une seule réponse pleine');
  assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.value),'non','le clavier commence sur « Annuler »');
  await budget('la question « Remettre l’outil à zéro ? »',Q,true);
  await page.keyboard.press('Escape');await page.waitForTimeout(150);
  assert.equal(await page.locator(Q).count(),0,'Échap : la question se ferme');
  await zero.click();await page.locator(Q+'[open]').waitFor();
  await page.locator(Q+' [value=non]').click();await page.waitForTimeout(150);
  assert.equal(await page.locator(Q).count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.id),'sauvegarde-zero','le clavier revient au bouton');
  const garde=await page.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;});
  for(const k of DONNEES)assert.equal(garde[k],plein[k],'« Annuler » : '+k+' reste');

  /* ==== 3. « Remettre à zéro sans sauvegarder » : l'outil repart vide ==== */
  await zero.click();await page.locator(Q+'[open]').waitFor();
  let recharge=page.waitForEvent('load');
  await page.locator(Q+' [value=effacer]').click();
  await recharge;await nav.pret(page);
  const vide=await cles();
  assert.deepEqual(vide.filter(k=>!['ory-v2:essai','autre-site'].includes(k)),premierJour,'les entrées du premier jour, rien d’autre');
  assert.deepEqual(await valeurs(),donneesDuPremierJour,'les données de l’unité : celles du premier jour');
  assert.equal(await page.evaluate(()=>localStorage.getItem('ory-v2:essai')),'{"tiroir":true}','le tiroir de la version 2 reste');
  assert.equal(await page.evaluate(()=>localStorage.getItem('autre-site')),'gardee','une entrée d’un autre site reste');
  await nav.aller(page,'rg-calage');
  assert.equal(await page.locator(B+' tr[data-ca-mois]').count(),0,'aucun mois passé');
  assert.equal(await page.locator(B+' tr[data-ca-calage]').count(),0,'aucun calage gardé');

  /* ==== 4. En deux temps : « Tout sauvegarder », puis « Remettre à zéro » ==== */
  await remplir();await ajouterMois();
  await nav.aller(page,'u-sauvegarde');
  const rempli=await valeurs();
  await zero.click();await page.locator(Q+'[open]').waitFor();
  let recharges=0;const compter=()=>recharges++;page.on('load',compter);
  const heure=()=>page.evaluate(()=>{const t=new Date(),d=n=>String(n).padStart(2,'0');return d(t.getHours())+':'+d(t.getMinutes());});
  const avantClic=await heure();
  const [telechargement]=await Promise.all([page.waitForEvent('download'),page.locator(Q+' [value=sauver]').click()]);
  const apresClic=await heure();
  const f=path.join(dossier,'sauvegarde-avant-remise.json');await telechargement.saveAs(f);
  const s=JSON.parse(fs.readFileSync(f,'utf8'));
  assert.equal(s.schema,'ory-sauvegarde');
  for(const k of ['ory-ateliers-v1','ory-modele-v1','ory-calage-v1'])assert.ok(s.contenu[k],'la sauvegarde porte '+k);
  assert.deepEqual(s.contenu['ory-apprentissage-v1'].mois.map(m=>m.mois),['2026-09','2026-10','2026-11'],'la sauvegarde porte les mois passés');
  // Premier temps : le fichier est parti, la question reste ouverte, rien n'est effacé.
  await page.waitForTimeout(800);
  assert.equal(await page.locator(Q+'[open]').count(),1,'la question reste ouverte');
  assert.equal(recharges,0,'la page ne se recharge pas');
  assert.deepEqual(await valeurs(),rempli,'rien n’est effacé');
  const dit=net(await page.locator(Q+' #remise-sauvee').innerText());
  assert.ok([avantClic,apresClic].some(h=>dit==='Sauvegarde téléchargée à '+h+'. Vérifiez qu’elle est bien enregistrée.'),'elle dit l’heure du téléchargement : '+dit);
  assert.equal(await page.locator(Q+' #remise-sauvee').getAttribute('role'),'status','dite aux lecteurs d’écran');
  assert.equal(net(await page.locator(Q+' #remise-perte').innerText()),'Cela ne se défait pas.','la dernière sauvegarde est celle-ci');
  assert.deepEqual(await page.locator(Q+' button').allInnerTexts().then(t=>t.map(net)),['Remettre à zéro','Remettre à zéro sans sauvegarder','Annuler'],'le bouton plein devient « Remettre à zéro »');
  assert.deepEqual(await page.locator(Q+' button').evaluateAll(l=>l.map(b=>b.classList.contains('btn-play'))),[true,false,false],'toujours une seule réponse pleine');
  assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.value),'non','le clavier revient sur « Annuler »');
  await budget('la question, la sauvegarde téléchargée',Q,true);
  // « Annuler » après le téléchargement : rien n'est vidé.
  await page.locator(Q+' [value=non]').click();await page.waitForTimeout(300);
  assert.equal(await page.locator(Q).count(),0,'« Annuler » ferme la question');
  assert.equal(recharges,0);
  assert.deepEqual(await valeurs(),rempli,'« Annuler » après le téléchargement ne vide rien');
  // De nouveau : « Tout sauvegarder », puis « Remettre à zéro » vide l'outil.
  await zero.click();await page.locator(Q+'[open]').waitFor();
  assert.match(net(await page.locator(Q+' #remise-perte').innerText()),/^Cela ne se défait pas\. Votre dernière sauvegarde date du \d\d\/\d\d\/\d{4} à \d\d:\d\d ; ce que vous avez fait depuis serait perdu\.$/,'la question repart du premier temps, avec la sauvegarde d’à l’instant');
  assert.equal(net(await page.locator(Q+' [value=sauver]').innerText()),'Tout sauvegarder');
  await Promise.all([page.waitForEvent('download'),page.locator(Q+' [value=sauver]').click()]);
  await page.locator(Q+' [value=remettre]').waitFor();
  page.off('load',compter);
  recharge=page.waitForEvent('load');
  await page.locator(Q+' [value=remettre]').click();
  await recharge;await nav.pret(page);
  assert.deepEqual((await cles()).filter(k=>!['ory-v2:essai','autre-site'].includes(k)),premierJour,'« Remettre à zéro » : l’outil repart vide');
  assert.deepEqual(await valeurs(),donneesDuPremierJour);

  /* ==== 5. « Lecture seule » : le bouton grisé, avec la raison ==== */
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#btn-lecture-seule').click();await page.waitForTimeout(300);
  await nav.aller(page,'u-sauvegarde');await page.waitForTimeout(200);
  assert.equal(await zero.isDisabled(),true,'« Remettre l’outil à zéro » est grisé');
  assert.equal(await zero.getAttribute('aria-describedby'),'fi-verrou-restaurer','la raison de « Restaurer un fichier »');
  assert.equal(net(await page.locator('#fi-verrou-restaurer').innerText()),'Lecture seule : paramétrage verrouillé.');
  await zero.click({force:true});await page.waitForTimeout(200);
  assert.equal(await page.locator(Q).count(),0,'aucune question');
  await page.locator('#btn-lecture-seule').click();await page.waitForTimeout(300);
  assert.equal(await zero.isEnabled(),true,'la lecture seule quittée : il revient');

  assert.deepEqual(erreurs,[],'aucune erreur de page');
  console.log('fichiers-remise-browser : ok — la place prise (un seul nombre, qui suit un mois ajouté), « Sans les vols : ni les mois passés. » ; « Remettre l’outil à zéro » : la question et ses trois boutons, « Annuler » et Échap n’effacent rien, l’outil vide après (le tiroir de la version 2 reste), en deux temps : « Tout sauvegarder » télécharge et la question reste ouverte, « Annuler » ne vide rien, « Remettre à zéro » vide ; le bouton grisé en lecture seule ; les budgets :\n  '+budgets.join('\n  '));
 }catch(e){console.error(e);process.exitCode=1;}
 finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})();
