/* Banc d'essai, évolution 10 (a) — le programme daté dans la page (v1) : le
 * rapport d'import décrit la période et signale un jour sans vol ; « Modèle
 * CSV daté » ; « Exporter les vols (Excel) » écrit la date en première
 * colonne. Données fictives ; aucune capture d'écran (le plan est confidentiel). */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs');
const T=require('../tableur.js');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

// Trois jours fictifs, le 03/11 sans aucun vol.
const CSV='date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC\n'
  +'2026-11-02,NO1,NORD,A320,DEP,10:00,,0,0,100\n2026-11-02,NO-R1,NORD,A320,RET,,09:00,0,0,100\n2026-11-04,NO1,NORD,A320,DEP,10:00,,0,0,90\n';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-date-'));
 // (Évolution 22 e : l'export et les modèles sont dans le tableau de « Fichiers ».)
 const telecharger=async id=>{await nav.versFichiers(page,id);const [d]=await Promise.all([page.waitForEvent('download'),page.locator(id).click()]);const f=path.join(dossier,d.suggestedFilename());await d.saveAs(f);return f;};
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.evaluate(()=>localStorage.clear());await page.reload();await attendre(500);
  await nav.aller(page,'v-programme');

  // 1. Le modèle daté : deux jours fictifs, la date en première colonne.
  //    Les modèles sont dans « Fichiers », colonne « Classeur vide à remplir » (évolution 22 e).
  const modele=fs.readFileSync(await telecharger('#csv-template-date'),'utf8');
  await nav.aller(page,'v-programme');
  assert.match(modele,/^\uFEFFDate,Vol,/,'les mots du métier (évolution 43 a ; date,vol_id avant)');
  assert.deepEqual([...new Set(modele.trim().split('\n').slice(1).map(l=>l.split(',')[0]))],['2026-11-02','2026-11-03']);

  // 2. L'import : la période, les vols par jour, le jour sans vol signalé, sans bloquer.
  const csv=path.join(dossier,'vols-dates.csv');fs.writeFileSync(csv,CSV);
  await page.locator('#imp-vols').setInputFiles(csv);
  await page.waitForFunction(()=>document.getElementById('source-label').textContent==='vols-dates.csv');
  // (Évolution 23 f : le compte rendu tient en deux lignes. Prompt 45b e : la période en moins de 12 mots ; le détail jour par
  // jour est la seconde vue du tableau.)
  assert.deepEqual(await page.locator('#import-report .vp-cr-ligne').allTextContents(),['« vols-dates.csv ». Format reconnu : le CSV daté (un programme sur plusieurs jours).',
    '3 jours, du 02/11 au 04/11 : 3 vols. De 1 à 2 par jour. 1 jour sans vol : 03/11.']);
  assert.equal(await page.locator('#import-report details').count(),0,'rien à déplier');
  await page.locator('#vp-vues [data-vp-vue="jours"]').click();
  assert.deepEqual(await page.locator('#vp-tableau tbody tr').evaluateAll(t=>t.map(r=>[...r.cells].map(c=>c.textContent))),
    [['lun. 02/11/2026 journée montrée','1','1','2'],['mar. 03/11/2026 sans vol','0','0','0'],['mer. 04/11/2026','1','0','1']]);
  assert.equal(await page.locator('#vp-compte').textContent(),'3 jours · 2 départs · 1 retour');
  await page.locator('#vp-vues [data-vp-vue="heure"]').click();
  assert.equal(await page.locator('#import-report.error').count(),0,'sans bloquer');
  assert.deepEqual(await page.evaluate(()=>Sim.dataCourante.map(v=>v.date)),['2026-11-02','2026-11-02','2026-11-04']);

  // 3. Une ligne sans date parmi des lignes datées : rien n'est importé, la ligne est nommée.
  const casse=path.join(dossier,'casse.csv');fs.writeFileSync(casse,CSV.replace('2026-11-04,NO1',',NO1'));
  await page.locator('#imp-vols').setInputFiles(casse);await attendre(400);
  assert.match(await page.locator('#import-report.error').innerText(),/Ligne 4 : date manquante/);
  assert.equal(await page.evaluate(()=>Sim.dataCourante.length),3,'le programme d’avant reste');

  // 4. L'export Excel : la date en première colonne, une vraie date Excel.
  const xlsx=await telecharger('#exp-vols');
  const f=await T.lireClasseur(fs.readFileSync(xlsx));
  const dep=f.find(x=>x.nom==='Départs').lignes;
  assert.equal(dep[0][0],'Date','le mot du métier (évolution 43 a ; date avant)');
  assert.deepEqual(dep.slice(1).map(l=>l[0]),[46328,46330]);

  assert.deepEqual(errors,[]);
  console.log('programme-date-browser : ok — modèle daté, rapport de la période, refus nommé, export');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})();
