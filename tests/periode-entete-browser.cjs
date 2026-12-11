/* Correction 23 (i) — « Période » : l'en-tête du tableau jour par jour reste figé (version 1), sur l'unité fictive de la
 * référence de non-régression et un programme daté fictif d'un mois, à 1 366 × 768 et 1 920 × 1 080.
 * Le constat d'alors : la zone de la page défilait, et l'en-tête du tableau partait avec elle. Depuis l'évolution 39, la
 * page a quatre vues ; l'en-tête de la page et les vues restent en haut de la zone qui défile, l'en-tête des tableaux de
 * « Jour par jour » et de « Par service » reste juste dessous ; plus de cadre qui défile à part, plus de défilement sur le
 * côté (sept colonnes au plus).
 *   1. Un mois simulé, « Jour par jour » : la zone de la page défile, la fenêtre ne défile pas ; l'en-tête de la page et
 *      celui du tableau sont collants.
 *   2. Après un défilement, l'en-tête du tableau est juste sous celui de la page, par-dessus les rangées ; la dernière
 *      rangée s'atteint ; les colonnes gardent leur largeur.
 *   3. La période ne déborde pas sur le côté : ni seule, ni le panneau « ? » ouvert, ni le détail d'un jour ouvert à côté
 *      (« Jour par jour » se resserre : « Ouvrir → » s'efface, le panneau l'a) ; les tableaux du détail défilent dans le
 *      panneau, comme avant.
 *   4. Le panneau à côté (« ? ») défile à part ; la période garde son défilement, l'en-tête du tableau reste en place.
 *   5. « Par service » : son en-tête aussi reste sous celui de la page.
 *   6. Une période courte : rien ne défile.
 * Unité, vols et compagnies fictifs. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const nav=require('./nav.cjs');
const PE=require('../moteur/periode.js');
const REF=require('./non-regression.attendu.json');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');

const S=REF.scenarios.find(s=>s.nom==='unite-vol');
const hh=t=>(t==null?'':String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
const LIGNE=v=>[v.id,v.cie,v.avion,v.sens,v.sens==='DEP'?hh(v.std):'',v.sens==='RET'?hh(v.sta):'',v.bc,v.pc,v.yc,v.crew,v.spml].join(',');
const TETE='date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
/** Un programme daté fictif : les vols de l'unité fictive chaque jour, un départ de moins un jour sur trois. */
const programme=(debut,fin)=>TETE+'\n'+PE.joursEntre(debut,fin).flatMap((d,i)=>S.args.vols.filter(v=>!(i%3===1&&v.id==='NO101')).map(v=>d+','+LIGNE(v))).join('\n')+'\n';
const TAILLES=[[1366,768],[1920,1080]];

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768}}),erreurs=[];
 page.on('pageerror',e=>erreurs.push(e.message));page.on('dialog',d=>d.accept());
 const attendre=(ms=250)=>page.waitForTimeout(ms);
 const dossier=fs.mkdtempSync(path.join(os.tmpdir(),'ory-periode-entete-'));
 const fichier=(nom,texte)=>{const f=path.join(dossier,nom);fs.writeFileSync(f,texte);return f;};
 const importer=async(nom,texte)=>{await nav.aller(page,'v-programme');await page.locator('#imp-vols').setInputFiles(fichier(nom,texte));
   await page.waitForFunction(n=>document.getElementById('source-label').textContent===n,nom);await attendre(150);};
 const simuler=async()=>{await nav.aller(page,'j-periode');await page.locator('#journee-periode [data-pv=lancer]').click();
   await page.waitForFunction(()=>Sim.periode.etat()==='a-jour',null,{timeout:300000});await attendre(400);};
 const vue=async k=>{await page.locator(`#pv-periode .pv-vues [data-pv="vue"][data-vue="${k}"]`).click();await attendre(250);};
 /** Ce qui défile (la zone de la page, ou la période quand un panneau est ouvert à côté), l'en-tête de la page, celui du
  *  tableau : des rectangles, au pixel. */
 const lire=sel=>page.evaluate(sel=>{const r=e=>{const q=e.getBoundingClientRect();return {g:Math.round(q.left),h:Math.round(q.top),d:Math.round(q.right),b:Math.round(q.bottom)};};
   const t=document.querySelector(sel),haut=document.querySelector('#pv-periode .pv-haut'),tete=[...t.tHead.rows[0].cells],rangs=[...t.tBodies[0].rows];
   let sc=t.parentElement;while(sc&&!(/(auto|scroll)/.test(getComputedStyle(sc).overflowY)&&sc.scrollHeight>sc.clientHeight))sc=sc.parentElement;
   const zone=sc||document.querySelector('#journee-periode>.page-zone');
   const sous=(x,y)=>{const e=document.elementFromPoint(x,y);const c=e&&e.closest('th,td');return c?(c.closest('thead')?'tete':'rangee'):(e&&e.closest('.pv-haut')?'haut':null);};
   const pv=document.getElementById('pv-periode'),larges=[pv,...pv.querySelectorAll('*')].filter(e=>/(auto|scroll)/.test(getComputedStyle(e).overflowX)&&e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.className);
   const tt=tete[1].getBoundingClientRect();
   return {fenetre:[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth],
     zone:{qui:zone.id||zone.className,haut:zone.clientHeight,depasse:zone.scrollHeight-zone.clientHeight,top:Math.round(zone.scrollTop),...r(zone)},
     haut:r(haut),tete:tete.map(r),premier:r(rangs[0]),derniere:r(rangs[rangs.length-1]),n:rangs.length,larges,tableLarge:Math.round(t.getBoundingClientRect().width),dansLaZone:zone.clientWidth,
     sousTete:sous(tt.left+tt.width/2,tt.top+tt.height/2),collant:[getComputedStyle(haut).position,getComputedStyle(tete[1]).position]};},sel);
 const defiler=async haut=>{await page.evaluate(h=>{const t=document.querySelector('#pv-periode table');let sc=t.parentElement;
   while(sc&&!(/(auto|scroll)/.test(getComputedStyle(sc).overflowY)&&sc.scrollHeight>sc.clientHeight))sc=sc.parentElement;
   (sc||document.querySelector('#journee-periode>.page-zone')).scrollTop=h;},haut);await attendre(200);};
 const JOURS='#pv-periode table.pv-jours',SERVICES='#pv-periode table.pv-services';
 /** L'en-tête du tableau, juste sous celui de la page (à un pixel près). */
 const sousLeHaut=(m,T,quand)=>{for(const c of m.tete)assert.ok(Math.abs(c.h-m.haut.b)<=1,T+' : '+quand+', l’en-tête du tableau est juste sous celui de la page : '+JSON.stringify([c,m.haut]));};
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await attendre();
  await page.evaluate(()=>localStorage.clear());await page.reload();await attendre(500);
  await nav.aller(page,'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json',JSON.stringify(S.sauvegarde)));
  const recharge=page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await attendre(600);
  await importer('vols-un-mois.csv',programme('2026-03-01','2026-03-31'));
  await simuler();
  await vue('jours');

  for(const [w,h] of TAILLES){
   const T=w+' × '+h;
   await page.setViewportSize({width:w,height:h});await attendre(500);
   await defiler(0);

   /* ---- 1. un mois : la zone défile, la fenêtre non ; l'en-tête de la page et celui du tableau sont collants ------------- */
   let m=await lire(JOURS);
   assert.ok(m.n>=30,T+' : un mois simulé, '+m.n+' jours');
   assert.deepEqual(m.fenetre,[0,0],T+' : la fenêtre ne défile pas');
   assert.deepEqual(m.collant,['sticky','sticky'],T+' : l’en-tête de la page et celui du tableau sont collants');
   assert.ok(m.zone.depasse>200,T+' : la zone de la page défile (elle dépasse de '+m.zone.depasse+' px)');
   const largeursAvant=m.tete.map(c=>c.d-c.g);

   /* ---- 2. après un défilement : l'en-tête du tableau sous celui de la page, par-dessus les rangées ------------------- */
   const d=Math.min(400,m.zone.depasse);
   await defiler(d);
   m=await lire(JOURS);
   assert.equal(m.zone.top,d,T+' : la zone a défilé');
   assert.ok(m.haut.h>=m.zone.h-1&&m.haut.h<=m.zone.h+1,T+' : l’en-tête de la page reste en haut de la zone');
   sousLeHaut(m,T,'après un défilement');
   assert.ok(m.premier.b<=m.haut.b+1,T+' : la première rangée, elle, est passée dessous');
   assert.equal(m.sousTete,'tete',T+' : l’en-tête est par-dessus les rangées qui défilent');
   assert.deepEqual(m.tete.map(c=>c.d-c.g),largeursAvant,T+' : les colonnes gardent leur largeur');
   assert.deepEqual(m.fenetre,[0,0]);
   await defiler(99999);
   m=await lire(JOURS);
   assert.ok(m.derniere.b<=m.zone.b+1,T+' : la dernière rangée s’atteint');
   sousLeHaut(m,T,'en bas');

   /* ---- 3. rien ne déborde sur le côté : seul, « ? » ouvert, le détail d'un jour ouvert ---------------------------- */
   assert.deepEqual(m.larges,[],T+' : rien ne défile sur le côté');
   assert.ok(m.tableLarge<=m.dansLaZone,T+' : le tableau tient dans la largeur ('+m.tableLarge+' px dans '+m.dansLaZone+')');
   await page.locator('#pv-periode tr[data-pv-jour]').nth(3).click();await attendre(400);
   m=await lire(JOURS);
   assert.equal(await page.locator('#pv-panneau').getAttribute('data-genre'),'jour');
   assert.deepEqual(m.larges,[],T+' : le détail d’un jour ouvert, la période ne défile pas sur le côté');
   assert.ok(m.tableLarge<=m.dansLaZone,T+' : le tableau tient à côté du détail ('+m.tableLarge+' px dans '+m.dansLaZone+')');
   await page.locator('#pv-panneau [data-pv="fermer"]').click();await attendre(300);

   /* ---- 4. le panneau « ? » défile à part ; la période garde son défilement ------------------------------------- */
   await page.locator('#journee-periode [data-pv="panneau"][data-genre="aide"]').click();await attendre(400);
   await defiler(300);
   const panneau=()=>page.evaluate(()=>{const a=document.getElementById('pv-panneau');return {depasse:a.scrollHeight-a.clientHeight,top:Math.round(a.scrollTop),ouvert:!a.hidden};});
   const p0=await panneau();
   assert.ok(p0.ouvert,T+' : « ? » s’ouvre à côté');
   const avant=await lire(JOURS);
   assert.deepEqual(avant.larges,[],T+' : « ? » ouvert, rien ne défile sur le côté');
   await page.evaluate(()=>{document.getElementById('pv-panneau').scrollTop=99999;});await attendre(200);
   m=await lire(JOURS);
   assert.equal((await panneau()).top,p0.depasse,T+' : le panneau défile, s’il le faut, jusqu’au bout ('+p0.depasse+' px)');
   assert.equal(m.zone.top,avant.zone.top,T+' : la période garde l’endroit où elle a défilé');
   if(m.zone.top>0)sousLeHaut(m,T,'le panneau défilé');
   assert.deepEqual(m.fenetre,[0,0],T+' : la fenêtre ne défile toujours pas');
   await page.locator('#pv-panneau [data-pv="fermer"]').click();await attendre(300);

   /* ---- 5. « Par service » : son en-tête aussi reste sous celui de la page -------------------------------------- */
   await vue('services');await defiler(0);
   m=await lire(SERVICES);
   assert.equal(m.collant[1],'sticky',T+' : « Par service », l’en-tête du tableau est collant');
   if(m.zone.depasse>40){await defiler(m.zone.depasse);m=await lire(SERVICES);sousLeHaut(m,T,'« Par service », après un défilement');}
   assert.deepEqual(m.larges,[],T+' : « Par service » ne défile pas sur le côté');
   await vue('jours');
  }

  /* ---- 6. une période courte : rien ne défile ---------------------------------------------------------------------- */
  await page.setViewportSize({width:1366,height:768});await attendre(300);
  await importer('vols-trois-jours.csv',programme('2026-03-01','2026-03-03'));
  await simuler();await vue('jours');
  const court=await lire(JOURS);
  assert.ok(court.n>=3&&court.n<=5,'trois jours de vols : '+court.n+' jours de travail');
  assert.equal(court.zone.depasse,0,'une période courte : rien ne défile');
  assert.deepEqual(court.fenetre,[0,0]);

  assert.deepEqual(erreurs,[],'aucune erreur de page : '+erreurs.join(' | '));
  console.log('OK periode-entete : un mois simulé, à 1 366 × 768 et 1 920 × 1 080 — « Jour par jour » : la zone de la page défile, l’en-tête du tableau reste sous celui de la page ; rien ne déborde sur le côté, seul, « ? » ou le détail d’un jour ouvert ; le panneau défile à part ; « Par service » aussi ; une période courte ne défile pas.');
 }finally{await browser.close();fs.rmSync(dossier,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
