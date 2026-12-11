/* PROMPT 52 (évolution 40) — les détails de la vue en relief, dans la page, sur l'unité fictive, à l'heure où une
 * équipe attend et où des personnes sont en pause :
 *  (d) chaque détail se dessine sans erreur, à quatre caps et deux inclinaisons, de près et de loin, dans les deux
 *      thèmes : de près, le socle, le liseré et les dalles des zones, les ombres, la table (plateau et pieds), le
 *      rayonnage (niveaux et cartons), le tapis d'une ligne, le voyant de son bras, la bande d'un tunnel, le bandeau d'un
 *      chariot d'équipement, la coiffe d'une personne ; de loin (sous le seuil `ZOOM_DETAILS`), la table et le rayonnage
 *      redeviennent des boîtes, les dalles, les coiffes et les marques ne se dessinent pas, les ombres restent. Le bandeau
 *      se pose sur les faces tournées vers l'œil, à tout cap, à sa couleur.
 *  RETOUCHE 52.2 (c) : un chariot d'inox porte la couleur de sa compagnie, celle de sa pastille dans l'outil (son rang,
 *      pastilles.js) — de près, une pastille carrée à cette couleur sur chaque face vue où elle fait 3 pixels de côté au
 *      moins, le dessus en inox ; sur aucune (de loin), ou quand un voisin la cache (une file serrée), son dessus à cette
 *      couleur. À chaque cap et
 *      inclinaison, de près et de loin, dans les deux thèmes, la pastille ou le dessus se lit à la couleur de la compagnie
 *      du chariot ; la taille de la pastille est celle que donne la caméra ; deux compagnies fictives donnent deux
 *      couleurs ; un choix de couleur de l'utilisateur se retrouve dans la scène, et ↶ le défait.
 *  (e 3) les bulles posées ne recouvrent aucun cartouche et ne sortent pas de la toile, à chaque angle ;
 *  (e 5) un vol suivi pâlit les bulles, comme il pâlit les personnes.
 * Unité, équipes et vols fictifs. */
const assert=require('node:assert/strict'),path=require('node:path');
const nav=require('./nav.cjs'),L=require('./lire-charte.cjs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const HEURE=365,CAPS=[45,135,225,315],INCLINAISONS=[30,70],PRES=22,LOIN=9,MARQUES=40;
const PRES_TOUS=['socle','lisere','dalles','ombres','table','rayonnage','tapis','voyant','bande','marque','coiffe'];
const LOIN_AUCUN=['dalles','table','rayonnage','marque','coiffe','pastille'],LOIN_TOUS=['socle','lisere','ombres','tapis','voyant','bande','dessus'];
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
      // RETOUCHE 52.2 (c) : la couleur attendue d'un chariot, par les fonctions publiques — sa compagnie lue dans le
      // résultat (direct-scene.js), son rang de pastille (pastilles.js) ; sans l'une ou l'autre, le ton neutre.
      const tonDe=o=>{const cie=S.compagnieDuChariot(v.journee.r,o),rang=cie&&OrlyPastilles.rang(cie);return rang?'cie-'+rang:'cie-neutre';};
      const pres=(p,c)=>{let m=1e9;for(const ex of [-1,0,1])for(const ey of [-1,0,1]){const x=pixel(p[0]+ex,p[1]+ey);if(x)m=Math.min(m,Math.hypot(...x.map((y,i)=>y-c[i])));}return m;};
      // Hors des cartouches posés par-dessus la scène (étiquettes, bulles), sous lesquels rien ne se voit.
      const pris=[...e.etiquettes,...e.vols,...e.circule.marques,...e.bulles.posees],libre=p=>!!pixel(p[0],p[1])&&!pris.some(q=>p[0]>=q.x-2&&p[0]<=q.x+q.w+2&&p[1]>=q.y-2&&p[1]<=q.y+q.h+2);
      const devant=C.facesDevant(v.cam),K=G.CHARIOT,M=G.MARQUE,milieu={x0:[-K.w/2,0],x1:[K.w/2,0],y0:[0,-K.d/2],y1:[0,K.d/2]},d=e.details;
      const lu={pastille:{vues:0,cherchees:0},inox:{vues:0,cherchees:0},serre:{vues:0,cherchees:0},dessus:{vues:0,cherchees:0},bandeau:{vues:0,cherchees:0}},couleurs=new Set();
      // Lu en l'un des points (une pastille par face vue) : cherché si l'un est libre, vu si l'un porte la couleur.
      const lire=(quoi,points,c,ton)=>{const l=points.filter(libre);if(!l.length)return;lu[quoi].cherchees++;if(Math.min(...l.map(p=>pres(p,c)))<arg.presDe){lu[quoi].vues++;if(ton)couleurs.add(ton);}};
      // Dans une file serrée, le voisin cache la pastille d'un chariot : la couleur de sa compagnie est sur son dessus.
      const cachees=G.pastillesCachees(v.circule.chariots);
      // Le dessus d'un chariot : neuf points de sa surface (dans une file serrée, les voisins en couvrent une part).
      const dessusDe=o=>[-0.35,0,0.35].flatMap(a=>[-0.35,0,0.35].map(b=>v.ecranDe(o.x+a*K.w,o.y+b*K.d,K.z+K.h)));
      for(const o of v.circule.chariots){if(o.ton==='sale'||(sur&&o.ton!==sur))continue;const ton=tonDe(o);
        if(d.pastilleVue&&!cachees.has(o)){lire('pastille',d.faces.map(f=>v.ecranDe(o.x+milieu[f][0],o.y+milieu[f][1],K.z+K.h-M.sousLeHaut-M.carre/2)),pal.base[ton],ton);lire('inox',[v.ecranDe(o.x,o.y,K.z+K.h)],pal.base.chariot);}
        else lire(d.pastilleVue?'serre':'dessus',dessusDe(o),pal.base[ton],ton);
        // Le bandeau d'un chariot d'équipement, de près : au milieu de l'une de ses faces vues, à un pixel près (incliné à
        // 70°, un bandeau de 12 cm n'a guère plus d'un pixel de haut à 22 px/m).
        if(d.proche&&o.ton==='equipement')for(const g of G.facesVues(devant)){const p=v.ecranDe(o.x+milieu[g][0],o.y+milieu[g][1],K.z+K.h-M.bandeau/2);
          if(!libre(p))continue;lu.bandeau.cherchees++;if(pres(p,pal.base.equipement)<arg.presDe){lu.bandeau.vues++;break;}}
      }
      if(arg.sansEtiquettes){S.poserEtiquettes=poser;v.demander();}
      fin({details:e.details,bulles:e.bulles,recouvrements:e.recouvrements,ecran:e.ecran,lu,couleurs:[...couleurs],cap:e.camera.cap,site:e.camera.site,zoom:e.camera.zoom});
    }));
  }),[cap,site,zoom,sur||null,{presDe:PRES_DE,sansEtiquettes:!!sansEtiquettes}]);
  let vus=0,sousEtiquettes=0;const lus={pastille:0,serre:0,dessus:0},couleursVues=new Set();
  /** La pastille, ou le dessus, à la couleur de la compagnie : relu sans étiquettes si elles couvrent tous les chariots. */
  // De près : la pastille d'un chariot dont aucun voisin ne la cache (son dessus en inox), et le dessus d'un chariot d'une
  // file serrée ; de loin : le dessus. Chacun cherché s'il y en a à l'écran, hors des cartouches.
  const compagnie=async(V,cap,site,zoom,sur)=>{let m=await voir(cap,site,zoom,sur);const quoi=m.details.pastilleVue?['pastille','serre']:['dessus'];
    if(quoi.some(q=>!m.lu[q].cherchees)){const n=await voir(cap,site,zoom,sur,true);if(quoi.every(q=>n.lu[q].cherchees>=m.lu[q].cherchees)){m=n;sousEtiquettes++;}}
    assert.ok(quoi.some(q=>m.lu[q].cherchees>0),V+'des chariots à lire : '+JSON.stringify(m.lu));
    for(const q of quoi)if(m.lu[q].cherchees)assert.ok(m.lu[q].vues>0,V+({pastille:'la pastille',serre:'dans une file serrée, le dessus',dessus:'le dessus'})[q]+' d’un chariot à la couleur de sa compagnie : '+JSON.stringify(m.lu));
    if(m.lu.pastille.cherchees)assert.ok(m.lu.inox.vues>0,V+'de près, le dessus d’un chariot à la pastille visible en inox : '+JSON.stringify(m.lu.inox));
    for(const q of quoi)lus[q]+=m.lu[q].vues;for(const c of m.couleurs)couleursVues.add(c);return m;};
  for(const theme of ['clair','sombre']){
   await page.evaluate(th=>{document.documentElement.dataset.theme=th;},theme);
   await page.waitForFunction(th=>getComputedStyle(document.querySelector('.direct')).getPropertyValue('--dv-zone')!==''&&document.documentElement.dataset.theme===th,theme);
   for(const cap of CAPS)for(const site of INCLINAISONS)for(const [loin,zoom] of [[false,PRES],[true,LOIN]]){
    const r=await voir(cap,site,zoom),V=theme+', cap '+cap+', '+site+'°, '+(loin?'de loin':'de près')+' ('+zoom+' px/m) : ';
    assert.equal(r.details.seuil>LOIN&&r.details.seuil<=PRES,true,V+'le seuil des détails entre les deux zooms');
    assert.equal(r.details.proche,!loin,V+'proche');
    // La taille de la pastille : 22 cm, le plus petit de ses deux côtés à l'écran, sur la face vue la plus large ; vue à
    // partir de 3 pixels, de près seulement.
    const RAD=Math.PI/180,cote=0.22*r.zoom*Math.min(Math.max(Math.abs(Math.cos(r.cap*RAD)),Math.abs(Math.sin(r.cap*RAD))),Math.cos(r.site*RAD));
    assert.ok(Math.abs(r.details.cotePastille-cote)<0.02,V+'la pastille ferait '+r.details.cotePastille+' px ('+cote.toFixed(2)+' attendus)');
    assert.equal(r.details.pastilleVue,!loin&&cote>=3,V+'la pastille se voit à partir de 3 px, de près ('+cote.toFixed(2)+' px)');
    if(!loin){
      for(const k of [...PRES_TOUS,r.details.pastilleVue?'pastille':'dessus'])assert.ok(r.details[k]>0,V+k+' dessiné : '+JSON.stringify(r.details));
      // Le bandeau sur une face tournée vers l'œil, à sa couleur, et la pastille, à tout cap : vus de plus près (MARQUES
      // px/m), au milieu des chariots d'équipement.
      const m=await voir(cap,site,MARQUES,'equipement');
      assert.ok(m.lu.bandeau.vues>0,V+'le bandeau d’un chariot d’équipement se voit : '+JSON.stringify(m.lu.bandeau));
      await compagnie(V+'à '+MARQUES+' px/m, chariots d’équipement : ',cap,site,MARQUES,'equipement');
    }else{
      for(const k of LOIN_AUCUN)assert.equal(r.details[k],0,V+k+' ne se dessine pas de loin');
      for(const k of LOIN_TOUS)assert.ok(r.details[k]>0,V+k+' reste de loin : '+JSON.stringify(r.details));
    }
    // (RETOUCHE 52.2 c) De près, la pastille ; de loin, le dessus : à la couleur de la compagnie du chariot. Une vue où les
    // étiquettes couvrent tous les chariots (de loin, l'étiquette d'une zone se pose sur sa file) se relit sans elles.
    await compagnie(V,cap,site,zoom);
    // Les bulles : dans la toile, sans recouvrir aucun cartouche.
    assert.deepEqual(r.recouvrements,[],V+'rien ne se recouvre');
    for(const b of r.bulles.posees)assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=r.ecran.w&&b.y+b.h<=r.ecran.h,V+'la bulle '+b.titre+' dans la toile');
    assert.ok(r.bulles.voulues.some(b=>b.etat==='sansTravail')&&r.bulles.voulues.some(b=>b.etat==='enPause'),V+'une équipe attend, des personnes sont en pause');
    vus+=r.bulles.posees.length;
   }
  }
  assert.ok(vus>0,'des bulles posées');
  // (RETOUCHE 52.2 c) Deux compagnies fictives donnent deux couleurs : celles lues sur les chariots, tout au long.
  const rangsLus=[...couleursVues].filter(c=>/^cie-\d+$/.test(c));
  assert.ok(rangsLus.length>=2,'au moins deux couleurs de compagnie lues sur les chariots : '+[...couleursVues].join(', '));
  // Un choix de couleur fait par l'utilisateur se retrouve dans la scène, de près (la pastille) comme de loin (le
  // dessus) ; ↶ le défait. Le choix : un rang qu'aucune compagnie de l'unité ne porte.
  await page.evaluate(()=>{document.documentElement.dataset.theme='clair';});
  const choix=await page.evaluate(()=>{const v=Sim.direct,par=new Map();for(const o of v.circule.chariots){const c=OrlyDirectScene.compagnieDuChariot(v.journee.r,o);if(c)par.set(c,(par.get(c)||0)+1);}
    const cie=[...par].sort((a,b)=>b[1]-a[1])[0][0],pris=new Set([...par.keys()].map(c=>OrlyPastilles.rang(c))),rang=[12,11,10,9,8,7].find(k=>!pris.has(k));
    const avant=OrlyPastilles.rang(cie);OrlyPastilles.choisirCouleur(cie,rang);return {cie,avant,rang,apres:OrlyPastilles.rang(cie)};});
  assert.equal(choix.apres,choix.rang,'le choix est pris : '+JSON.stringify(choix));
  for(const [zoom,site] of [[MARQUES,30],[LOIN,30]]){const m=await compagnie('après le choix ('+choix.cie+', rang '+choix.rang+'), '+zoom+' px/m : ',45,site,zoom);
    assert.ok(m.couleurs.includes('cie-'+choix.rang),'la couleur choisie se lit dans la scène, à '+zoom+' px/m : '+m.couleurs.join(', '));}
  await page.evaluate(()=>{OrlyPastilles.defaire();});
  assert.equal(await page.evaluate(c=>OrlyPastilles.rang(c),choix.cie),choix.avant,'↶ rend sa couleur d’avant');
  const defait=await voir(45,30,LOIN);
  assert.ok(!defait.couleurs.includes('cie-'+choix.rang)&&defait.couleurs.includes('cie-'+choix.avant),'après ↶, la couleur d’avant dans la scène : '+defait.couleurs.join(', '));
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
  console.log('direct-details-browser : ok — unité fictive à '+Math.floor(HEURE/60)+' h '+String(HEURE%60).padStart(2,'0')+', deux thèmes, caps '+CAPS.join(', ')+', inclinaisons '+INCLINAISONS.join(' et ')+'° : de près ('+PRES+' px/m) chaque détail se dessine, les marques sur une face tournée vers l’œil ; de loin ('+LOIN+' px/m) tables et rayonnages en boîtes, ni dalles, ni coiffes, ni marques, les ombres restent ; de près la pastille, de loin le dessus d’un chariot à la couleur de sa compagnie (lue sur '+lus.pastille+' pastilles, '+lus.serre+' dessus en file serrée de près, '+lus.dessus+' dessus de loin ; '+rangsLus.length+' couleurs de compagnie ; '+sousEtiquettes+' vue(s) relue(s) sans étiquettes, qui couvraient tous les chariots) ; un choix de couleur se voit, ↶ le défait ; les bulles dans la toile, sans recouvrement ; un vol suivi les pâlit');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
