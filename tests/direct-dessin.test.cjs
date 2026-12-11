/* Évolution 16 (g) — le dessin d'une étiquette de la vue en direct (v1), sans
 * navigateur : son trait et son cartouche se dessinent en deux passes, pour que
 * la scène trace tous les traits d'abord, puis tous les cartouches — aucun trait
 * ne passe alors sur une étiquette (un défaut que les captures de contrôle ont
 * montré). Rien que du dessin : aucune donnée. */
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../direct-dessin.js');

/** Un contexte de canvas qui note ce qu'on lui demande, dans l'ordre. */
function contexte() {
  const appels = [];
  const noter = nom => (...a) => { appels.push([nom, ...a]); };
  const ctx = { appels, measureText: t => ({ width: String(t).length * 6 }) };
  for (const nom of ['beginPath', 'moveTo', 'lineTo', 'stroke', 'fill', 'roundRect', 'rect', 'fillText']) ctx[nom] = noter(nom);
  return ctx;
}
const STYLE = { fond: '#fff', bordure: '#888', titre: '#111', texte: '#333', epaisseur: 1 };
const MESURES = { titre: 12, ligne: 11, marge: 6, interligne: 15 };
/** Une étiquette posée loin de son ancre : elle a un trait. */
const LOIN = { x: 100, y: 40, w: 120, h: 44, ax: 300, ay: 200, titre: 'Service fictif', lignes: ['2 au travail / 3 présents'] };
/** Une étiquette posée sur son ancre : pas de trait. */
const SUR = { ...LOIN, ax: 160, ay: 84 };
const noms = ctx => ctx.appels.map(a => a[0]);

test('par défaut, une étiquette dessine son trait puis son cartouche, comme avant', () => {
  const ctx = contexte();
  G.etiquette(ctx, LOIN, STYLE, MESURES);
  const n = noms(ctx);
  assert.deepEqual(ctx.appels.find(a => a[0] === 'moveTo'), ['moveTo', 160, 84], 'le trait part du bas du cartouche, en son milieu');
  assert.deepEqual(ctx.appels.find(a => a[0] === 'lineTo'), ['lineTo', 300, 200], 'jusqu’à son ancre');
  assert.ok(n.indexOf('lineTo') < n.indexOf('roundRect'), 'le trait avant le cartouche');
  assert.deepEqual(ctx.appels.filter(a => a[0] === 'fillText').map(a => a[1]), ['Service fictif', '2 au travail / 3 présents']);
});

test('la passe « trait » ne dessine que le trait ; la passe « cartouche », que le cartouche', () => {
  const trait = contexte(), cartouche = contexte();
  G.etiquette(trait, LOIN, STYLE, MESURES, 'trait');
  assert.deepEqual(noms(trait), ['beginPath', 'moveTo', 'lineTo', 'stroke']);
  G.etiquette(cartouche, LOIN, STYLE, MESURES, 'cartouche');
  assert.ok(!noms(cartouche).includes('moveTo') && !noms(cartouche).includes('lineTo'), 'pas de trait');
  assert.ok(noms(cartouche).includes('roundRect') && noms(cartouche).includes('fill'));
  assert.equal(cartouche.appels.filter(a => a[0] === 'fillText').length, 2);
  // Les deux passes ensemble : les mêmes appels que le dessin d'un coup.
  const ensemble = contexte();
  G.etiquette(ensemble, LOIN, STYLE, MESURES);
  assert.deepEqual([...trait.appels, ...cartouche.appels], ensemble.appels);
});

test('une étiquette posée sur son ancre n’a pas de trait, à aucune passe', () => {
  const trait = contexte(), tout = contexte();
  G.etiquette(trait, SUR, STYLE, MESURES, 'trait');
  assert.deepEqual(trait.appels, []);
  G.etiquette(tout, SUR, STYLE, MESURES);
  assert.ok(!noms(tout).includes('lineTo') && noms(tout).includes('roundRect'));
});

/* RETOUCHE 52.2 (b 1) — un trait fin sur le dessus de chaque boîte : sans lui, un plateau clair ou un chariot d'inox se
 * perd sur le sol. Le socle (une boîte sans dessus) n'en a pas. */
function contexteTraits() {
  const traits = [], remplis = [];
  const ctx = { beginPath() {}, moveTo() {}, lineTo() {}, closePath() {} };
  ctx.fill = () => remplis.push(ctx.fillStyle);
  ctx.stroke = () => traits.push([ctx.strokeStyle, ctx.lineWidth]);
  return { ctx, traits, remplis };
}
const PROJ = { x: (x, y) => 10 * x + 4 * y, y: (x, y, z) => 6 * y - 3 * x - 10 * (z || 0), haut: 10, sol: 10, aplat: 0.5 };
const TONS = { dessus: 'D', x0: 'X0', x1: 'X1', y0: 'Y0', y1: 'Y1', arete: 'A' };

test('une boîte : son dessus cerné d’un trait de 0,7 px, au ton de l’arête, après les faces', () => {
  const { ctx, traits, remplis } = contexteTraits();
  G.boite(ctx, PROJ, { x0: true, y0: true }, 0, 0, 0, 1, 1, 1, TONS);
  assert.equal(G.ARETE, 0.7);
  assert.deepEqual(remplis, ['X0', 'Y0', 'D'], 'les deux faces vues, puis le dessus');
  assert.deepEqual(traits, [['A', 0.7]], 'un seul trait : celui du dessus');
});

test('le socle, une boîte sans dessus, n’a pas de trait', () => {
  const { ctx, traits } = contexteTraits();
  G.socle(ctx, PROJ, { x0: true, y0: true }, 0, 0, 4, 4, 0.4, TONS);
  assert.deepEqual(traits, []);
});

/* RETOUCHE 52.2 (c) — la pastille d'un chariot : sa taille à l'écran, les faces qui la portent, les chariots dont un
 * voisin la cache (une file serrée), et son dessin sur l'inox. */
const proj = (zoom, cap, site) => { const r = Math.PI / 180, ca = Math.cos(cap * r), sa = Math.sin(cap * r), se = Math.sin(site * r), ce = Math.cos(site * r);
  return { x: (x, y) => zoom * (ca * x - sa * y), y: (x, y, z) => zoom * (sa * se * x + ca * se * y) - zoom * ce * (z || 0), haut: zoom * ce, sol: zoom, aplat: se }; };

test('la pastille : 22 cm, le plus petit de ses côtés à l’écran ; posée sur chaque face vue où elle fait 3 px au moins', () => {
  const p = proj(22, 45, 30);
  assert.ok(Math.abs(G.taillePastille(p, 'y0') - 0.22 * 22 * Math.SQRT1_2) < 1e-9, 'à 45°, sa largeur');
  assert.ok(Math.abs(G.taillePastille(proj(22, 0, 70), 'y0') - 0.22 * 22 * Math.cos(70 * Math.PI / 180)) < 1e-9, 'à 70°, sa hauteur');
  assert.equal(G.taillePastille(p, null), 0);
  assert.deepEqual(G.facesPastille(p, { x1: true, y1: true }, 3), ['x1', 'y1'], 'les deux faces vues, à 3,4 px');
  assert.deepEqual(G.facesPastille(proj(9, 45, 30), { x1: true, y1: true }, 3), [], 'de loin, aucune');
  assert.deepEqual(G.facesPastille(proj(22, 5, 30), { x1: true, y1: true }, 3), ['y1'], 'presque de face : la face large seule');
});

test('une file serrée : chaque chariot qu’un voisin chevauche a sa pastille cachée ; un chariot seul ou en chemin, non', () => {
  const c = (x, y, o) => ({ quoi: 'chariot', ton: 'repas', x, y, ...o });
  const serree = [c(0, 0), c(0.3, 0), c(0.6, 0)], large = [c(5, 0), c(5.85, 0)], rangs = [c(10, 0), c(10, 0.7)], chemin = [c(20, 0), c(20.2, 0, { enChemin: true })];
  const cachees = G.pastillesCachees([...serree, ...large, ...rangs, ...chemin]);
  assert.deepEqual(serree.map(o => cachees.has(o)), [true, true, true]);
  assert.deepEqual([...large, ...rangs, ...chemin].map(o => cachees.has(o)), [false, false, false, false, false, false]);
});

test('un chariot : le bandeau en haut de ses faces vues, puis sa pastille sur chacune des faces données', () => {
  const { ctx, remplis } = contexteTraits();
  G.chariot(ctx, PROJ, { x0: true, y0: true }, 0, 0, TONS, { bandeau: 'B', pastille: 'P', faces: ['x0', 'y0'] });
  assert.deepEqual(remplis, ['X0', 'Y0', 'D', 'B', 'P', 'P']);
  const seul = contexteTraits();
  G.chariot(seul.ctx, PROJ, { x0: true, y0: true }, 0, 0, TONS, { bandeau: null, pastille: null, faces: null });
  assert.deepEqual(seul.remplis, ['X0', 'Y0', 'D'], 'de loin : ni bandeau ni pastille');
});

/* RETOUCHE 52.2 (d) — une personne se dessine 1,2 fois plus grande que le décor, de près comme de loin ; ses pieds restent
 * à sa place. */
function contexteFormes() {
  const formes = [];
  const ctx = { beginPath() {}, fill() {}, closePath() {} };
  for (const nom of ['fillRect', 'ellipse', 'roundRect', 'arc']) ctx[nom] = (...a) => formes.push([nom, ...a]);
  return { ctx, formes };
}
const egaux = (a, b, msg) => { assert.equal(a.length, b.length, msg); a.forEach((v, i) => (typeof v === 'number' ? assert.ok(Math.abs(v - b[i]) < 1e-9, msg + ' : ' + a + ' / ' + b) : assert.equal(v, b[i], msg))); };

test('une personne : 1,2 fois le décor, de près (corps, tête, coiffe, ombre), les pieds au même point', () => {
  assert.equal(G.PERSONNE.echelle, 1.2);
  const p = proj(30, 45, 35), sx = p.x(3, 4), sy = p.y(3, 4, 0), k = 1.2, s = 30 * k, hh = p.haut * k;
  const { ctx, formes } = contexteFormes();
  G.personne(ctx, p, 3, 4, 'C', 'J', 'P', 'O', 0, 'K');
  const de = nom => formes.filter(f => f[0] === nom);
  egaux(de('ellipse')[0], ['ellipse', sx, sy, 0.3 * s, 0.3 * s * p.aplat * 0.8, 0, 0, 7], 'l’ombre, sous ses pieds');
  egaux(de('fillRect')[0], ['fillRect', sx - 0.13 * s, sy - 0.42 * hh, 0.26 * s, 0.42 * hh], 'les jambes, posées en (x, y)');
  egaux(de('roundRect')[0], ['roundRect', sx - 0.2 * s, sy - 1.1 * hh, 0.4 * s, 0.72 * hh, Math.min(0.16 * s, 0.36 * hh)], 'le corps');
  egaux(de('arc')[0], ['arc', sx, sy - 1.1 * hh - 0.12 * s, 0.17 * s, 0, 7], 'la tête');
  egaux(de('ellipse')[1], ['ellipse', sx, sy - 1.1 * hh - 0.15 * s, 0.19 * s, 0.15 * s, 0, Math.PI, 2 * Math.PI], 'la coiffe');
});

test('une personne de loin : un pion 1,2 fois plus grand, au même point ; le pion vient au même zoom qu’avant', () => {
  const p = proj(4, 45, 35), sx = p.x(3, 4), sy = p.y(3, 4, 0), k = 1.2;
  const { ctx, formes } = contexteFormes();
  G.personne(ctx, p, 3, 4, 'C', 'J', 'P', 'O', 0, null);
  assert.equal(formes.length, 1, 'un seul rectangle');
  egaux(formes[0], ['fillRect', sx - 1.5 * k, sy - 1.2 * p.haut * k, 3 * k, Math.max(2, 1.2 * p.haut) * k], 'le pion');
  const pres = contexteFormes();
  G.personne(pres.ctx, proj(5, 45, 35), 3, 4, 'C', 'J', 'P', 'O', 0, null);
  assert.ok(pres.formes.length > 1, 'à 5 px par mètre, une personne entière, comme avant');
});
