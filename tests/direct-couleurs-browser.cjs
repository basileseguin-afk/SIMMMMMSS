/* PROMPT 52 (évolution 40, f 3 et b 2) — les couleurs de la vue en relief, mesurées dans la page, dans les deux thèmes :
 *  (b 2) le sol d'une zone, pâle et neutre : l'écart de couleur (CIEDE2000) entre une zone neutre, une zone qui attend et
 *        une zone qui coince ne baisse pas par rapport à aujourd'hui (les six mesures, relevées sur 34ddf9d : `AVANT`) ;
 *  (f 3) contre le sol d'une zone, 3 pour 1 au moins : le corps d'une personne dans chacun de ses états (travail,
 *        attente, neutre), le trait d'une bulle (attente, neutre) et chaque marque de chariot (repas, équipement, et le
 *        corps du retour sale) ; chaque meuble (le plateau d'une table, le rayonnage, la machine, le mur) : pas moins
 *        qu'aujourd'hui.
 *  RETOUCHE 52.1 (a 2) : les flancs d'un chariot (ses quatre faces, chacune à son ombre) en métal d'un ton moyen, à 3 pour 1
 *        au moins contre le sol d'une zone et contre le couloir, dans les deux thèmes ; en thème sombre, plus la couleur du
 *        texte ; le dessus d'un chariot de repas ou d'équipement à la couleur de sa sorte ; le retour sale ne change pas et
 *        reste loin du métal.
 * Les teintes se peignent comme dans la scène : le sol de la zone, puis le voile de sa teinte (TEINTE, direct-vue.js), lus
 * dans un canvas. Les jetons calculés par le navigateur ; le test les affiche. */
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const URL=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
/** Aujourd'hui (34ddf9d, avant l'évolution 40) : les écarts entre les sols et les contrastes des meubles contre le sol d'une zone. */
const AVANT={
  clair:{ecarts:{neutreAttend:10.95,neutreCoince:15.64,attendCoince:18},meubles:{table:1.88,rayonnage:2.19,machine:3.02,mur:1.81}},
  sombre:{ecarts:{neutreAttend:15.89,neutreCoince:14.63,attendCoince:16.69},meubles:{table:2.47,rayonnage:3.01,machine:4.33,mur:2.32}}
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
  const dessus = Object.fromEntries(['repas', 'equipement'].map(j => [j, rv(pal.boite('chariot', j).dessus).join(',') === b[j].join(',')]));
  return { lum: { chariot: L2('chariot'), sale: L2('sale') }, chariotTravail: r2(de00(b.chariot, b.travail)), chariotTexte: r2(de00(b.chariot, b.texte)), chariotSale: r2(de00(b.chariot, b.sale)),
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
   // (b 2) Les six mesures : aucune ne baisse.
   for(const k of Object.keys(A.ecarts))assert.ok(r.ecarts[k]>=A.ecarts[k],V+'l’écart '+k+' ne baisse pas ('+A.ecarts[k]+' → '+r.ecarts[k]+')');
   // (f 3) 3 pour 1 au moins contre le sol d'une zone ; les meubles, pas moins qu'aujourd'hui.
   for(const j of [...etats.personnes,...etats.bulles,'repas','equipement','sale'])assert.ok(r.contrastes[j]>=3,V+j+' contre le sol d’une zone : '+r.contrastes[j]+' pour 1');
   for(const k of Object.keys(MEUBLES))assert.ok(r.meubles[k]>=A.meubles[k],V+k+' contre le sol : pas moins qu’aujourd’hui ('+A.meubles[k]+' → '+r.meubles[k]+')');
   // Un chariot : un corps de métal, d'un ton moyen (RETOUCHE 52.1 a 2) — chacun de ses flancs à 3 pour 1 au moins contre
   // le sol d'une zone et contre le couloir ; en thème sombre, plus la couleur du texte (un écart CIEDE2000 de 10 au moins) ;
   // son dessus à la couleur de sa sorte ; le retour sale reste loin du métal ; le corps ne se confond pas avec une personne
   // au travail (un écart de 10 au moins ; avant l'évolution 40, un chariot de repas avait la couleur même du travail).
   for(const sol of ['zone','couloir'])for(const [f,c] of Object.entries(r.flancs[sol]))assert.ok(c>=3,V+'le flanc '+f+' d’un chariot contre le '+(sol==='zone'?'sol d’une zone':'couloir')+' : '+c+' pour 1');
   assert.ok(r.chariotTexte>=10,V+'le corps d’un chariot n’est pas la couleur du texte ('+r.chariotTexte+')');
   assert.deepEqual(r.dessus,{repas:true,equipement:true},V+'le dessus d’un chariot de repas, d’équipement, à la couleur de sa sorte');
   assert.ok(r.chariotSale>=10,V+'le retour sale loin du métal ('+r.chariotSale+')');
   assert.ok(r.chariotTravail>=10,V+'le corps d’un chariot loin de la couleur du travail ('+r.chariotTravail+')');
   // Le sol d'une zone, neutre : ni sable, ni ocre, ni rosé — un gris du visuel, d'une chroma (CIELAB) sous 5 (un sable en a 15 et plus).
   assert.ok(r.chroma<5,V+'le sol d’une zone est un gris : '+r.zone+', chroma '+r.chroma);
   lignes.push(theme+' — sol '+r.zone+' (chroma '+r.chroma+') ; chariot '+r.jetons.chariot+' : flancs contre le sol d’une zone '+JSON.stringify(r.flancs.zone)+', contre le couloir '+JSON.stringify(r.flancs.couloir)+' ; chariot/travail '+r.chariotTravail+', chariot/texte '+r.chariotTexte+', chariot/sale '+r.chariotSale+', luminances chariot/sale '+r.lum.chariot+'/'+r.lum.sale+' ; écarts '+JSON.stringify(r.ecarts)+' ; contrastes '+JSON.stringify(r.contrastes)+' ; meubles '+JSON.stringify(r.meubles));
  }
  assert.deepEqual(erreurs,[]);
  console.log('direct-couleurs-browser : ok — les écarts entre une zone neutre, qui attend, qui coince ne baissent pas ; personnes, bulles et marques à 3 pour 1 au moins contre le sol d’une zone ; les flancs d’un chariot à 3 pour 1 au moins contre le sol d’une zone et le couloir, son dessus à la couleur de sa sorte ; les meubles pas moins qu’aujourd’hui, dans les deux thèmes\n  '+lignes.join('\n  '));
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
