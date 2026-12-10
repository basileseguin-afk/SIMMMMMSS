/* PROMPT 52 (évolution 40) — les détails de la vue en relief, dans la page, sur l'unité fictive, à l'heure où une
 * équipe attend et où des personnes sont en pause : chaque détail se dessine sans erreur, à quatre caps et deux
 * inclinaisons, de près et de loin, dans les deux thèmes —
 *  (b) de près, le socle, le liseré et les dalles des zones ; de loin (sous le seuil `ZOOM_DETAILS`), les dalles ne se
 *      dessinent pas, le socle et le liseré restent ;
 *  (c) chaque boîte porte son ombre au sol, de près comme de loin.
 * Unité, équipes et vols fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),L=require('./lire-charte.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const HEURE=365,CAPS=[45,135,225,315],INCLINAISONS=[30,70],PRES=22,LOIN=9;
const PRES_TOUS=['socle','lisere','dalles','ombres'];
const LOIN_AUCUN=['dalles'],LOIN_TOUS=['socle','lisere','ombres'];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'reduce'}),erreurs=[];
 page.on('pageerror',e=>erreurs.push(e.message));
 try{
  await L.charger(page,nav,URL,'fictive','j-plan');
  await nav.aller(page,'j-plan',{relief:true,panneau:false});
  await page.waitForFunction(()=>Sim.direct&&Sim.direct.etatVue().images>0&&Sim.direct.etatVue().zones.length>0);
  await page.evaluate(t=>{Sim.vue.pause();Sim.vue.allerA(t);Sim.direct.rendre();},HEURE);
  /** Pose la caméra (cap, inclinaison, zoom ; au centre du site), attend l'image, rend l'état de la vue. */
  const voir=(cap,site,zoom)=>page.evaluate(([cap,site,zoom])=>new Promise(fin=>{
    const v=Sim.direct,C=OrlyDirectCamera,b=OrlyDirectScene.boite(v.site,null);
    v.ajustee=false;v.cam=C.camera({cap,site,zoom,cx:(b.x0+b.x1)/2,cy:(b.y0+b.y1)/2});v.demander();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{const e=v.etatVue();fin({details:e.details,recouvrements:e.recouvrements});}));
  }),[cap,site,zoom]);
  for(const theme of ['clair','sombre']){
   await page.evaluate(th=>{document.documentElement.dataset.theme=th;},theme);
   await page.waitForFunction(th=>getComputedStyle(document.querySelector('.direct')).getPropertyValue('--dv-zone')!==''&&document.documentElement.dataset.theme===th,theme);
   for(const cap of CAPS)for(const site of INCLINAISONS)for(const [loin,zoom] of [[false,PRES],[true,LOIN]]){
    const r=await voir(cap,site,zoom),V=theme+', cap '+cap+', '+site+'°, '+(loin?'de loin':'de près')+' ('+zoom+' px/m) : ';
    assert.equal(r.details.seuil>LOIN&&r.details.seuil<=PRES,true,V+'le seuil des détails entre les deux zooms');
    assert.equal(r.details.proche,!loin,V+'proche');
    if(!loin)for(const k of PRES_TOUS)assert.ok(r.details[k]>0,V+k+' dessiné : '+JSON.stringify(r.details));
    else{
      for(const k of LOIN_AUCUN)assert.equal(r.details[k],0,V+k+' ne se dessine pas de loin');
      for(const k of LOIN_TOUS)assert.ok(r.details[k]>0,V+k+' reste de loin : '+JSON.stringify(r.details));
    }
    assert.deepEqual(r.recouvrements,[],V+'rien ne se recouvre');
   }
  }
  assert.deepEqual(erreurs,[]);
  console.log('direct-details-browser : ok — unité fictive à '+Math.floor(HEURE/60)+' h '+String(HEURE%60).padStart(2,'0')+', deux thèmes, caps '+CAPS.join(', ')+', inclinaisons '+INCLINAISONS.join(' et ')+'° : de près ('+PRES+' px/m) le socle, le liseré, les dalles et les ombres se dessinent ; de loin ('+LOIN+' px/m) ni dalles, le socle, le liseré et les ombres restent');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
