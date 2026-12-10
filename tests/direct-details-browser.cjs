/* PROMPT 52 (évolution 40) — les détails de la vue en relief, dans la page, sur l'unité fictive, à l'heure où une
 * équipe attend et où des personnes sont en pause :
 *  (d) chaque détail se dessine sans erreur, à quatre caps et deux inclinaisons, de près et de loin, dans les deux
 *      thèmes : de près, le socle, le liseré et les dalles des zones, les ombres, la table (plateau et pieds), le
 *      rayonnage (niveaux et cartons), le tapis d'une ligne, le voyant de son bras, la bande d'un tunnel, la marque d'un
 *      chariot, la coiffe d'une personne ; de loin (sous le seuil `ZOOM_DETAILS`), la table et le rayonnage redeviennent
 *      des boîtes, les dalles, les coiffes et les marques ne se dessinent pas, les ombres restent. Les marques se posent
 *      sur une face tournée vers l'œil, à tout cap : un chariot de repas montre son étiquette carrée, un chariot
 *      d'équipement son bandeau, à leur couleur.
 * Unité, équipes et vols fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),L=require('./lire-charte.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const HEURE=365,CAPS=[45,135,225,315],INCLINAISONS=[30,70],PRES=22,LOIN=9,MARQUES=40;
const PRES_TOUS=['socle','lisere','dalles','ombres','table','rayonnage','tapis','voyant','bande','marque','coiffe'];
const LOIN_AUCUN=['dalles','table','rayonnage','marque','coiffe'],LOIN_TOUS=['socle','lisere','ombres','tapis','voyant','bande'];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'reduce'}),erreurs=[];
 page.on('pageerror',e=>erreurs.push(e.message));
 try{
  await L.charger(page,nav,URL,'fictive','j-plan');
  await nav.aller(page,'j-plan',{relief:true,panneau:false});
  await page.waitForFunction(()=>Sim.direct&&Sim.direct.etatVue().images>0&&Sim.direct.etatVue().zones.length>0);
  await page.evaluate(t=>{Sim.vue.pause();Sim.vue.allerA(t);Sim.direct.rendre();},HEURE);
  /**
   * Pose la caméra (cap, inclinaison, zoom ; au centre du site, ou au milieu des chariots de la sorte `sur`), attend
   * l'image, rend l'état de la vue et ce qu'on lit à l'écran.
   */
  const voir=(cap,site,zoom,sur)=>page.evaluate(([cap,site,zoom,sur])=>new Promise(fin=>{
    const v=Sim.direct,C=OrlyDirectCamera,G=OrlyDirectDessin,b=OrlyDirectScene.boite(v.site,null),l=sur?v.circule.chariots.filter(o=>o.ton===sur):[];
    const centre=l.length?{cx:l.reduce((s,o)=>s+o.x,0)/l.length,cy:l.reduce((s,o)=>s+o.y,0)/l.length}:{cx:(b.x0+b.x1)/2,cy:(b.y0+b.y1)/2};
    v.ajustee=false;v.cam=C.camera({cap,site,zoom,...centre});v.demander();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const e=v.etatVue(),ctx=v.toile.getContext('2d'),W=v.toile.width,H=v.toile.height,pal=G.palette(document.querySelector('.direct'));
      const pixel=(X,Y)=>{X=Math.round(X);Y=Math.round(Y);return X>=0&&Y>=0&&X<W&&Y<H?[...ctx.getImageData(X,Y,1,1).data].slice(0,3):null;};
      // Les marques : au milieu des faces tournées vers l'œil où elles se posent — l'étiquette carrée sur une face (faceVue),
      // le bandeau sur chacune (facesVues) —, à leur hauteur.
      const devant=C.facesDevant(v.cam),f=G.faceVue(devant),K=G.CHARIOT,M=G.MARQUE,milieu={x0:[-K.w/2,0],x1:[K.w/2,0],y0:[0,-K.d/2],y1:[0,K.d/2]};
      const faces={repas:[f],equipement:G.facesVues(devant)},haut={repas:K.z+K.h-M.sousLeHaut-M.carre/2,equipement:K.z+K.h-M.bandeau/2};
      const vues={repas:0,equipement:0},cherchees={repas:0,equipement:0};
      // Le plus proche de sa couleur, à un pixel près autour du point (incliné à 70°, un bandeau n'a guère plus d'un pixel de haut).
      for(const o of v.circule.chariots){if(!haut[o.ton])continue;let dedans=false,m=1e9;
        for(const g of faces[o.ton]){const p=v.ecranDe(o.x+milieu[g][0],o.y+milieu[g][1],haut[o.ton]);if(!pixel(p[0],p[1]))continue;dedans=true;
          for(const ex of [-1,0,1])for(const ey of [-1,0,1]){const c=pixel(p[0]+ex,p[1]+ey);if(c)m=Math.min(m,Math.hypot(...c.map((x,i)=>x-pal.base[o.ton][i])));}}
        if(dedans)cherchees[o.ton]++;if(m<24)vues[o.ton]++;}
      fin({details:e.details,recouvrements:e.recouvrements,ecran:e.ecran,vues,cherchees,face:f,cap:e.camera.cap,site:Math.round(e.camera.site),zoom:e.camera.zoom});
    }));
  }),[cap,site,zoom,sur||null]);
  for(const theme of ['clair','sombre']){
   await page.evaluate(th=>{document.documentElement.dataset.theme=th;},theme);
   await page.waitForFunction(th=>getComputedStyle(document.querySelector('.direct')).getPropertyValue('--dv-zone')!==''&&document.documentElement.dataset.theme===th,theme);
   for(const cap of CAPS)for(const site of INCLINAISONS)for(const [loin,zoom] of [[false,PRES],[true,LOIN]]){
    const r=await voir(cap,site,zoom),V=theme+', cap '+cap+', '+site+'°, '+(loin?'de loin':'de près')+' ('+zoom+' px/m) : ';
    assert.equal(r.details.seuil>LOIN&&r.details.seuil<=PRES,true,V+'le seuil des détails entre les deux zooms');
    assert.equal(r.details.proche,!loin,V+'proche');
    if(!loin){
      for(const k of PRES_TOUS)assert.ok(r.details[k]>0,V+k+' dessiné : '+JSON.stringify(r.details));
      // Les marques sur une face tournée vers l'œil, à leur couleur, à tout cap : vues de plus près (MARQUES px/m), au
      // milieu des chariots de leur sorte — incliné à 70°, un bandeau de 17 cm n'a guère plus d'un pixel de haut à 22 px/m.
      for(const sorte of ['repas','equipement']){const m=await voir(cap,site,MARQUES,sorte);
        assert.ok(m.vues[sorte]>0,V+(sorte==='repas'?'l’étiquette carrée d’un chariot de repas':'le bandeau d’un chariot d’équipement')+' se voit (face '+m.face+') : '+JSON.stringify([m.vues,m.cherchees]));}
    }else{
      for(const k of LOIN_AUCUN)assert.equal(r.details[k],0,V+k+' ne se dessine pas de loin');
      for(const k of LOIN_TOUS)assert.ok(r.details[k]>0,V+k+' reste de loin : '+JSON.stringify(r.details));
      assert.equal(r.vues.repas+r.vues.equipement,0,V+'pas de marque de loin');
    }
    assert.deepEqual(r.recouvrements,[],V+'rien ne se recouvre');
   }
  }
  assert.deepEqual(erreurs,[]);
  console.log('direct-details-browser : ok — unité fictive à '+Math.floor(HEURE/60)+' h '+String(HEURE%60).padStart(2,'0')+', deux thèmes, caps '+CAPS.join(', ')+', inclinaisons '+INCLINAISONS.join(' et ')+'° : de près ('+PRES+' px/m) chaque détail se dessine, les marques sur une face tournée vers l’œil ; de loin ('+LOIN+' px/m) tables et rayonnages en boîtes, ni dalles, ni coiffes, ni marques, les ombres restent');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
