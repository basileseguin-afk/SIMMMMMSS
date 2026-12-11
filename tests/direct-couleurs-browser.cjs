/* PROMPT 52 (évolution 40), RETOUCHE 52.2 (b) — les couleurs de la vue en relief, mesurées dans la page, dans les deux
 * thèmes ; une palette chaude, le décor en retrait :
 *  (b 3) les teintes d'une zone se lisent sur le sol crème : l'écart de couleur (CIEDE2000) entre une zone neutre, une
 *        zone qui attend et une zone qui coince ne passe sous sa valeur de la base (les six mesures, relevées sur
 *        34ddf9d : `AVANT`) ;
 *  (b 4) contre le sol d'une zone, 3 pour 1 au moins : le corps d'une personne dans chacun de ses états (travail,
 *        attente, neutre), le trait d'une bulle (attente, neutre) et le corps d'un retour sale ; les meubles (le plateau
 *        d'une table, le rayonnage, la machine, le mur) pèsent moins que les personnes : chacun a, contre ce sol, un
 *        contraste plus bas que celui de toute personne ;
 *  (b 2) un chariot d'inox, le même pour tous : loin de la couleur du travail et du retour sale, dans les deux thèmes ; en
 *        thème sombre, plus clair que le sol d'une zone sans être l'objet le plus clair de la scène ;
 *  (c)   le dessus coloré d'un chariot prend la couleur de sa compagnie (les douze rangs, le ton neutre), sans trait ; le
 *        contraste de chaque pastille contre l'inox est affiché ;
 *  RETOUCHE 52.3 (c) : chacune des douze pastilles et le ton neutre tiennent 3 pour 1 au moins contre chacune des quatre
 *        faces d'un chariot d'inox, dans les deux thèmes ; en thème clair, ses faces s'éclaircissent pour cela (leurs
 *        ombres à `--dv-chariot-relief` de celles d'une boîte), le dessus ne change pas ; en thème sombre, rien ne change.
 * Les teintes se peignent comme dans la scène : le sol de la zone, puis le voile de sa teinte (TEINTE, direct-vue.js), lus
 * dans un canvas. Aucune couleur n'est écrite ici : les jetons calculés par le navigateur ; le test les affiche. */
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
/** La base (34ddf9d, avant l'évolution 40) : les écarts entre une zone neutre, qui attend, qui coince. */
const AVANT={
  clair:{ecarts:{neutreAttend:10.95,neutreCoince:15.64,attendCoince:18}},
  sombre:{ecarts:{neutreAttend:15.89,neutreCoince:14.63,attendCoince:16.69}}
};
/** Les meubles et leur jeton : le plateau d'une table (son dessus), le rayonnage, la machine (une ligne, un tunnel), le mur. */
const MEUBLES={table:'plateau',rayonnage:'rayonnage',machine:'machine',mur:'mur'};
/** La mesure, dans la page. */
const MESURE=`((arg) => {
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const lab = c => { const [r, g, b] = c.map(lin), f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; };
  const de00 = (c1, c2) => { const [L1, a1, b1] = lab(c1), [L2, a2, b2] = lab(c2), rad = Math.PI / 180;
    const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
    const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
    const h = (b, a) => { if (!a && !b) return 0; const x = Math.atan2(b, a) / rad; return x < 0 ? x + 360 : x; }, h1p = h(b1, a1p), h2p = h(b2, a2p);
    const dL = L2 - L1, dC = C2p - C1p; let dh = 0; if (C1p * C2p) { dh = h2p - h1p; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
    const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh * rad / 2), Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
    let hm = h1p + h2p; if (C1p * C2p) hm = Math.abs(h1p - h2p) > 180 ? (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2 : (h1p + h2p) / 2;
    const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.20 * Math.cos((4 * hm - 63) * rad);
    const dT = 30 * Math.exp(-(((hm - 275) / 25) ** 2)), RC = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7)), SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T, RT = -Math.sin(2 * dT * rad) * RC;
    return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH)); };
  const pal = OrlyDirectDessin.palette(document.querySelector('.direct')), b = pal.base, zone = b.zone;
  // Le sol d'une zone, puis le voile de sa teinte, comme la scène les peint : lu dans un canvas.
  const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true });
  const peint = (nom, a) => { x.fillStyle = pal.c('zone'); x.fillRect(0, 0, 1, 1); if (nom) { x.fillStyle = pal.voile(nom, a); x.fillRect(0, 0, 1, 1); } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const N = peint(null), A = peint(...arg.teintes.attend), R = peint(...arg.teintes.coince), r2 = v => Math.round(v * 100) / 100;
  const meubles = Object.fromEntries(Object.entries(arg.meubles).map(([k, j]) => [k, r2(ratio(b[j], zone))]));
  const contre = l => Object.fromEntries(l.map(j => [j, b[j] ? r2(ratio(b[j], zone)) : null]));
  const L2 = j => r2(L(b[j]));
  // Les flancs d'un chariot : ses quatre faces, chacune à son ombre (pal.boite) ; contre le sol d'une zone et le couloir.
  const flancs = (({ x0, x1, y0, y1 }) => ({ x0, x1, y0, y1 }))(pal.boite('chariot')), rv = OrlyDirectDessin.rvb;
  const contreSol = sol => Object.fromEntries(Object.entries(flancs).map(([f, c]) => [f, r2(ratio(rv(c), b[sol]))]));
  // RETOUCHE 52.2 (c) : de loin, le dessus d'un chariot à la couleur de sa compagnie (sans trait) ; de près, sa pastille
  // sur l'inox — chacune des douze couleurs et le ton neutre, mesurés contre l'inox.
  const CIES = [...Array.from({ length: 12 }, (_, i) => 'cie-' + (i + 1)), 'cie-neutre'];
  const dessus = Object.fromEntries(CIES.map(j => { const t = pal.boite('chariot', j); return [j, rv(t.dessus).join(',') === b[j].join(',') && !t.arete]; }));
  // RETOUCHE 52.3 (c) : chaque pastille contre chacune des quatre faces d'un chariot d'inox ; ces faces, leur ombre (la part
  // de celle d'une boîte, « relief »), et ce que serait chaque face à l'ombre d'une boîte (la base : sans relief à part).
  const FACES = ['y1', 'x0', 'x1', 'y0'], O = OrlyDirectDessin.OMBRES, inox = pal.boite('chariot');
  const faces = Object.fromEntries(FACES.map(f => [f, rv(inox[f])]));
  const parBoite = Object.fromEntries(FACES.map(f => [f, OrlyDirectDessin.melange(b.chariot, [0, 0, 0], O[f])]));
  const pire = k => Math.min(...CIES.flatMap(j => FACES.map(f => ratio(b[j], OrlyDirectDessin.melange(b.chariot, [0, 0, 0], O[f] * k)))));
  let kMax = 0; for (let k = 100; k >= 0; k--) if (pire(k / 100) >= 3) { kMax = k / 100; break; }
  const pastilles = { inox: Object.fromEntries(CIES.map(j => [j, r2(ratio(b[j], b.chariot))])),
    faces: Object.fromEntries(CIES.map(j => [j, Object.fromEntries(FACES.map(f => [f, r2(ratio(b[j], faces[f]))]))])),
    tons: Object.fromEntries(FACES.map(f => [f, faces[f].join(',')])), parBoite: Object.fromEntries(FACES.map(f => [f, parBoite[f].join(',')])),
    relief: pal.relief.chariot, kMax, dessus: rv(inox.dessus).join(',') === b.chariot.join(',') };
  const plusClair = Object.keys(b).filter(k => !(pal.alpha[k] < 1) && L(b[k]) > L(b.chariot));
  return { lum: { chariot: L2('chariot'), sale: L2('sale'), zone: L2('zone') }, plusClair, pastilles, inoxArete: !!pal.boite('chariot').arete, chariotTravail: r2(de00(b.chariot, b.travail)), chariotTexte: r2(de00(b.chariot, b.texte)), chariotSale: r2(de00(b.chariot, b.sale)),
    flancs: { zone: contreSol('zone'), couloir: contreSol('couloir') }, dessus, zone, chroma: r2(Math.hypot(lab(zone)[1], lab(zone)[2])), sol: { neutre: N, attend: A, coince: R }, ecarts: { neutreAttend: r2(de00(N, A)), neutreCoince: r2(de00(N, R)), attendCoince: r2(de00(A, R)) }, meubles,
    contrastes: contre(['travail', 'attente', 'neutre', 'repas', 'equipement', 'sale']), jetons: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.join(',') + (pal.alpha && pal.alpha[k] < 1 ? ' / ' + pal.alpha[k] : '')])) };
})`;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--no-zygote','--single-process']}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768}}),erreurs=[];
 page.on('pageerror',e=>erreurs.push(e.message));
 try{
  await page.goto(URL);
  await page.waitForFunction(()=>window.OrlyDirectDessin&&window.OrlyDirectVue&&window.OrlyDirectScene&&document.querySelector('.direct'));
  const lignes=[];
  for(const theme of ['clair','sombre']){
   await page.evaluate(th=>{document.documentElement.dataset.theme=th;},theme);
   const arg=await page.evaluate(m=>({teintes:{attend:OrlyDirectVue.TEINTE.avertissement,coince:OrlyDirectVue.TEINTE.critique},meubles:m}),MEUBLES);
   const r=await page.evaluate(MESURE+'('+JSON.stringify(arg)+')'),A=AVANT[theme],V=theme+' : ';
   const etats=await page.evaluate(()=>({personnes:[...new Set(Object.values(OrlyDirectScene.TON_ETAT))],bulles:[...new Set(Object.values(OrlyDirectScene.TON_BULLE))]}));
   // (b 3) Les six mesures : aucune ne passe sous sa valeur de la base.
   for(const k of Object.keys(A.ecarts))assert.ok(r.ecarts[k]>=A.ecarts[k],V+'l’écart '+k+' ne passe pas sous la base ('+A.ecarts[k]+' → '+r.ecarts[k]+')');
   // (b 4) 3 pour 1 au moins contre le sol d'une zone : les personnes dans chaque état, le trait d'une bulle, le retour sale.
   for(const j of [...etats.personnes,...etats.bulles,'sale'])assert.ok(r.contrastes[j]>=3,V+j+' contre le sol d’une zone : '+r.contrastes[j]+' pour 1');
   // (b 4) Les meubles pèsent moins que les personnes : chacun sous la personne la moins contrastée.
   const personne=Math.min(...etats.personnes.map(j=>r.contrastes[j]));
   for(const k of Object.keys(MEUBLES))assert.ok(r.meubles[k]<personne,V+k+' pèse moins que les personnes ('+r.meubles[k]+' contre '+personne+' pour 1)');
   // (b 2) Un chariot d'inox : loin du texte, du travail et du retour sale (un écart CIEDE2000 de 10 au moins) ; en thème
   // sombre, plus clair que le sol d'une zone sans être l'objet le plus clair de la scène.
   assert.ok(r.chariotTexte>=10,V+'le corps d’un chariot n’est pas la couleur du texte ('+r.chariotTexte+')');
   assert.ok(r.chariotSale>=10,V+'le retour sale loin de l’inox ('+r.chariotSale+')');
   assert.ok(r.chariotTravail>=10,V+'le corps d’un chariot loin de la couleur du travail ('+r.chariotTravail+')');
   if(theme==='sombre'){
    assert.ok(r.lum.chariot>r.lum.zone,V+'l’inox plus clair que le sol d’une zone ('+r.lum.chariot+' contre '+r.lum.zone+')');
    assert.ok(r.plusClair.some(k=>['coiffe','travail','attente','neutre'].includes(k)),V+'l’inox n’est pas l’objet le plus clair : '+r.plusClair.join(', '));
   }
   // (c) Le dessus coloré d'un chariot : la couleur de la compagnie, sans trait ; le dessus d'inox, avec son trait.
   assert.ok(Object.values(r.dessus).every(Boolean)&&Object.keys(r.dessus).length===13,V+'le dessus d’un chariot à la couleur de sa compagnie, sans trait : '+JSON.stringify(r.dessus));
   assert.ok(r.inoxArete,V+'le dessus d’inox a son trait');
   // RETOUCHE 52.3 (c) : les douze pastilles et le ton neutre, 3 pour 1 au moins contre chaque face d'un chariot d'inox ;
   // le dessus ne change pas ; en thème sombre, les faces gardent l'ombre d'une boîte (rien ne change).
   assert.equal(Object.keys(r.pastilles.faces).length,13);
   for(const [j,f] of Object.entries(r.pastilles.faces))for(const [k,x] of Object.entries(f))assert.ok(x>=3,V+'la pastille '+j+' contre la face '+k+' d’un chariot : '+x+' pour 1');
   assert.ok(r.pastilles.dessus,V+'le dessus d’inox ne change pas');
   if(theme==='sombre')assert.deepEqual(r.pastilles.tons,r.pastilles.parBoite,V+'les faces d’un chariot ne changent pas');
   lignes.push(theme+' — sol '+r.zone+' ; chariot '+r.jetons.chariot+' (luminance '+r.lum.chariot+', sol '+r.lum.zone+') : flancs contre le sol d’une zone '+JSON.stringify(r.flancs.zone)+', contre le couloir '+JSON.stringify(r.flancs.couloir)+' ; chariot/travail '+r.chariotTravail+', chariot/texte '+r.chariotTexte+', chariot/sale '+r.chariotSale+' ; écarts '+JSON.stringify(r.ecarts)+' ; contrastes '+JSON.stringify(r.contrastes)+' ; meubles '+JSON.stringify(r.meubles)+' ; pastilles contre l’inox '+JSON.stringify(r.pastilles.inox)+' ; faces d’un chariot (relief '+r.pastilles.relief+', le plus grand qui tient 3 pour 1 : '+r.pastilles.kMax+') '+JSON.stringify(r.pastilles.tons)+' (à l’ombre d’une boîte : '+JSON.stringify(r.pastilles.parBoite)+') ; pastilles contre chaque face '+JSON.stringify(r.pastilles.faces));
  }
  assert.deepEqual(erreurs,[]);
  console.log('direct-couleurs-browser : ok — les écarts entre une zone neutre, qui attend, qui coince pas sous la base ; personnes, bulles et retour sale à 3 pour 1 au moins contre le sol d’une zone ; les meubles sous les personnes ; l’inox loin du travail, du texte et du sale, dans les deux thèmes\n  '+lignes.join('\n  '));
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
