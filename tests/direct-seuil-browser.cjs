/* RETOUCHE 52.1 (b) — le seuil des détails de la vue en relief : 10 pixels par mètre, sur la grande unité fictive
 * (`tests/grande-unite-fictive.cjs`), à 6 h 05, dans les deux thèmes :
 *  — à « Tout voir », les détails se dessinent si son zoom passe le seuil (il est de 10,9 px/m à 1 366 × 768) ;
 *  — à 10,9 px/m, la grande unité dessine ses détails : les dalles, les tables (plateau et pieds), les rayonnages
 *    (niveaux et cartons), les marques des chariots, les coiffes ; et le dessus des chariots à la couleur de leur sorte ;
 *  — sous 10 px/m (9,9), non : ni dalles, ni tables, ni rayonnages, ni marques, ni coiffes ; le dessus des chariots
 *    garde sa couleur, les ombres restent.
 * Aucune erreur dans la page. Unité, équipes et vols fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),L=require('./lire-charte.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
/** L'heure (6 h 05), le seuil attendu, le zoom de « Tout voir » de la grande unité, un zoom juste sous le seuil. */
const HEURE=365,SEUIL=10,TOUT_VOIR=10.9,SOUS=9.9;
const DETAILS=['dalles','table','rayonnage','marque','coiffe'],TOUJOURS=['socle','lisere','ombres','dessus'];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'reduce'}),erreurs=[];
 page.on('pageerror',e=>erreurs.push(e.message));
 try{
  await L.charger(page,nav,URL,'grande','j-plan');
  await nav.aller(page,'j-plan',{relief:true,panneau:false});
  await page.waitForFunction(()=>Sim.direct&&Sim.direct.etatVue().images>0&&Sim.direct.etatVue().zones.length>0);
  await page.evaluate(t=>{Sim.vue.pause();Sim.vue.allerA(t);Sim.direct.rendre();},HEURE);
  /** « Tout voir », puis le zoom demandé (s'il l'est) ; rend le zoom et les détails dessinés, l'image faite. */
  const voir=zoom=>page.evaluate(zoom=>new Promise(fin=>{
    const v=Sim.direct;v.toutVoir(false);if(zoom)v.zoomer(zoom/v.etatVue().camera.zoom,undefined,undefined,false);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{const e=v.etatVue();fin({zoom:e.camera.zoom,details:e.details});}));
  }),zoom||null);
  const lignes=[],fr=x=>String(Math.round(x*10)/10).replace('.',',');
  for(const theme of ['clair','sombre']){
   await page.evaluate(th=>{document.documentElement.dataset.theme=th;},theme);
   const V=theme+' : ';
   const t=await voir();
   assert.equal(t.details.seuil,SEUIL,V+'le seuil des détails : '+SEUIL+' px/m');
   assert.equal(t.details.proche,t.zoom>=SEUIL,V+'à « Tout voir » ('+fr(t.zoom)+' px/m), les détails se dessinent au-dessus du seuil');
   const a=await voir(TOUT_VOIR);
   assert.ok(Math.abs(a.zoom-TOUT_VOIR)<0.01&&a.details.proche,V+'à '+fr(TOUT_VOIR)+' px/m, les détails');
   for(const k of [...DETAILS,...TOUJOURS])assert.ok(a.details[k]>0,V+'à '+fr(TOUT_VOIR)+' px/m, '+k+' se dessine : '+JSON.stringify(a.details));
   const s=await voir(SOUS);
   assert.ok(Math.abs(s.zoom-SOUS)<0.01&&!s.details.proche,V+'à '+fr(SOUS)+' px/m, sans les détails');
   for(const k of DETAILS)assert.equal(s.details[k],0,V+'à '+fr(SOUS)+' px/m, '+k+' ne se dessine pas');
   for(const k of TOUJOURS)assert.ok(s.details[k]>0,V+'à '+fr(SOUS)+' px/m, '+k+' reste : '+JSON.stringify(s.details));
   lignes.push(theme+' — « Tout voir » à '+fr(t.zoom)+' px/m, '+(t.details.proche?'avec':'sans')+' les détails ; à '+fr(TOUT_VOIR)+' px/m : '+DETAILS.map(k=>k+' '+a.details[k]).join(', ')+' ; à '+fr(SOUS)+' px/m : aucun');
  }
  assert.deepEqual(erreurs,[]);
  console.log('direct-seuil-browser : ok — grande unité fictive à 6 h 05, seuil des détails à '+SEUIL+' px/m, deux thèmes\n  '+lignes.join('\n  '));
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
