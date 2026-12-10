/* PROMPT 52 (évolution 40) — les détails de la vue en relief, dans la page, sur l'unité fictive, à l'heure où une
 * équipe attend et où des personnes sont en pause :
 *  (d) chaque détail se dessine sans erreur, à quatre caps et deux inclinaisons, de près et de loin, dans les deux
 *      thèmes : de près, le socle, le liseré et les dalles des zones, les ombres, la table (plateau et pieds), le
 *      rayonnage (niveaux et cartons), le tapis d'une ligne, le voyant de son bras, la bande d'un tunnel, la marque d'un
 *      chariot, la coiffe d'une personne ; de loin (sous le seuil `ZOOM_DETAILS`), la table et le rayonnage redeviennent
 *      des boîtes, les dalles, les coiffes et les marques ne se dessinent pas, les ombres restent. Les marques se posent
 *      sur une face tournée vers l'œil, à tout cap : un chariot de repas montre son étiquette carrée, un chariot
 *      d'équipement son bandeau, à leur couleur.
 *  RETOUCHE 52.1 (a) : de près comme de loin, à chaque cap et inclinaison, dans les deux thèmes, le dessus d'un chariot
 *      de repas et celui d'un chariot d'équipement se lisent à leur couleur, à l'écran (au milieu des chariots de leur
 *      sorte).
 *  (e 3) les bulles posées ne recouvrent aucun cartouche et ne sortent pas de la toile, à chaque angle ;
 *  (e 5) un vol suivi pâlit les bulles, comme il pâlit les personnes.
 * Unité, équipes et vols fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),L=require('./lire-charte.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const HEURE=365,CAPS=[45,135,225,315],INCLINAISONS=[30,70],PRES=22,LOIN=9,MARQUES=40;
const PRES_TOUS=['socle','lisere','dalles','ombres','table','rayonnage','tapis','voyant','bande','dessus','marque','coiffe'];
const LOIN_AUCUN=['dalles','table','rayonnage','marque','coiffe'],LOIN_TOUS=['socle','lisere','ombres','tapis','voyant','bande','dessus'];
/** Le plus loin (distance dans l'espace des couleurs) qu'un pixel puisse être de la couleur cherchée pour la porter. */
const PRES_DE=24;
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
  const voir=(cap,site,zoom,sur,sansEtiquettes)=>page.evaluate(([cap,site,zoom,sur,arg])=>new Promise(fin=>{
    // Sans étiquettes (le temps d'une mesure) : quand toutes celles d'une vue couvrent les chariots d'une sorte.
    const S=OrlyDirectScene,poser=S.poserEtiquettes;if(arg.sansEtiquettes)S.poserEtiquettes=()=>[];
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
        if(dedans)cherchees[o.ton]++;if(m<arg.presDe)vues[o.ton]++;}
      // Le dessus (RETOUCHE 52.1 a) : en son milieu, à la hauteur du haut du chariot, à un pixel près — hors des cartouches
      // posés par-dessus la scène (étiquettes, bulles), sous lesquels rien ne se voit.
      const dessus={repas:0,equipement:0},dessusCherches={repas:0,equipement:0},pris=[...e.etiquettes,...e.vols,...e.circule.marques,...e.bulles.posees];
      for(const o of v.circule.chariots){if(!haut[o.ton])continue;const p=v.ecranDe(o.x,o.y,K.z+K.h);if(!pixel(p[0],p[1]))continue;
        if(pris.some(q=>p[0]>=q.x-2&&p[0]<=q.x+q.w+2&&p[1]>=q.y-2&&p[1]<=q.y+q.h+2))continue;dessusCherches[o.ton]++;let m=1e9;
        for(const ex of [-1,0,1])for(const ey of [-1,0,1]){const c=pixel(p[0]+ex,p[1]+ey);if(c)m=Math.min(m,Math.hypot(...c.map((x,i)=>x-pal.base[o.ton][i])));}
        if(m<arg.presDe)dessus[o.ton]++;}
      if(arg.sansEtiquettes){S.poserEtiquettes=poser;v.demander();}
      fin({details:e.details,bulles:e.bulles,recouvrements:e.recouvrements,ecran:e.ecran,vues,cherchees,dessus,dessusCherches,face:f,cap:e.camera.cap,site:Math.round(e.camera.site),zoom:e.camera.zoom});
    }));
  }),[cap,site,zoom,sur||null,{presDe:PRES_DE,sansEtiquettes:!!sansEtiquettes}]);
  let vus=0,sousEtiquettes=0;const dessusVus={repas:0,equipement:0};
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
    }
    // (RETOUCHE 52.1 a) Le dessus d'un chariot de repas et d'un chariot d'équipement, à sa couleur, de près comme de loin.
    // Une vue où les étiquettes couvrent tous les chariots d'une sorte (de loin, l'étiquette de leur zone se pose sur sa
    // file) se relit sans elles : elles se posent par-dessus tout, la couleur du dessus n'y peut rien.
    for(const sorte of ['repas','equipement']){let m=await voir(cap,site,zoom,sorte);
      if(!m.dessusCherches[sorte]){m=await voir(cap,site,zoom,sorte,true);sousEtiquettes++;}
      assert.ok(m.dessus[sorte]>0,V+'le dessus d’un chariot '+(sorte==='repas'?'de repas':'d’équipement')+' se lit à sa couleur : '+JSON.stringify([m.dessus,m.dessusCherches]));
      dessusVus[sorte]+=m.dessus[sorte];}
    // Les bulles : dans la toile, sans recouvrir aucun cartouche.
    assert.deepEqual(r.recouvrements,[],V+'rien ne se recouvre');
    for(const b of r.bulles.posees)assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=r.ecran.w&&b.y+b.h<=r.ecran.h,V+'la bulle '+b.titre+' dans la toile');
    assert.ok(r.bulles.voulues.some(b=>b.etat==='sansTravail')&&r.bulles.voulues.some(b=>b.etat==='enPause'),V+'une équipe attend, des personnes sont en pause');
    vus+=r.bulles.posees.length;
   }
  }
  assert.ok(vus>0,'des bulles posées');
  // (e 5) Un vol suivi pâlit les bulles : leur trait ne garde plus la couleur de l'état.
  await page.evaluate(()=>{document.documentElement.dataset.theme='clair';});
  const avant=await voir(45,35,PRES);
  const bulle=avant.bulles.posees.find(b=>b.etat==='sansTravail')||avant.bulles.posees[0];
  assert.ok(bulle,'une bulle posée à 45°, de près');
  const proche=()=>page.evaluate(b=>{const v=Sim.direct,ctx=v.toile.getContext('2d'),pal=OrlyDirectDessin.palette(document.querySelector('.direct')),c=pal.base[b.ton];
    const d=ctx.getImageData(Math.floor(b.x),Math.floor(b.y),Math.ceil(b.w),Math.ceil(b.h)).data;let m=1e9;
    for(let i=0;i<d.length;i+=4)m=Math.min(m,Math.hypot(d[i]-c[0],d[i+1]-c[1],d[i+2]-c[2]));return m;},bulle);
  const net=await proche();
  assert.ok(net<12,'avant : le trait de la bulle à la couleur de l’état ('+Math.round(net)+')');
  // Un clic sur un chariot d'un vol suit ce vol (comme dans tests/direct-lire-browser.cjs).
  const cible=await page.evaluate(()=>{const v=Sim.direct,e=v.etatVue(),pris=[...e.etiquettes,...e.vols,...e.circule.marques,...e.bulles.posees],W=e.ecran.w,H=e.ecran.h;
    for(const o of v.circule.chariots){if(o.enChemin||OrlyDirectLire.volDe(v.journee,o)==null)continue;const p=v.ecranDe(o.x,o.y,0.5);if(p[0]<20||p[1]<20||p[0]>W-20||p[1]>H-120)continue;
      if(pris.some(q=>p[0]>=q.x-8&&p[0]<=q.x+q.w+8&&p[1]>=q.y-8&&p[1]<=q.y+q.h+8))continue;
      if(v.sous(p[0],p[1])===o)return {X:p[0],Y:p[1]};}
    return null;});
  assert.ok(cible,'un chariot d’un vol, à l’écran');
  const boite=await page.locator('#direct-toile').boundingBox();
  await page.mouse.click(boite.x+cible.X,boite.y+cible.Y);
  await page.waitForFunction(()=>!!Sim.direct.etatVue().suivi);
  const apres=await voir(45,35,PRES),meme=apres.bulles.posees.find(b=>b.id===bulle.id);
  assert.ok(meme&&meme.x===bulle.x&&meme.y===bulle.y,'la bulle garde sa place');
  const pale=await proche();
  assert.ok(pale>40,'un vol suivi pâlit la bulle ('+Math.round(net)+' → '+Math.round(pale)+')');
  await page.locator('#direct-toile').focus();await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!Sim.direct.etatVue().suivi);
  assert.deepEqual(erreurs,[]);
  console.log('direct-details-browser : ok — unité fictive à '+Math.floor(HEURE/60)+' h '+String(HEURE%60).padStart(2,'0')+', deux thèmes, caps '+CAPS.join(', ')+', inclinaisons '+INCLINAISONS.join(' et ')+'° : de près ('+PRES+' px/m) chaque détail se dessine, les marques sur une face tournée vers l’œil ; de loin ('+LOIN+' px/m) tables et rayonnages en boîtes, ni dalles, ni coiffes, ni marques, les ombres restent ; de près comme de loin, le dessus d’un chariot à la couleur de sa sorte (lu sur '+dessusVus.repas+' chariots de repas, '+dessusVus.equipement+' d’équipement ; '+sousEtiquettes+' vue(s) relue(s) sans étiquettes, qui couvraient toute une sorte) ; les bulles dans la toile, sans recouvrement ; un vol suivi les pâlit');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
