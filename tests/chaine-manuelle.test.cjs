/* Évolution 42 (PROMPT 54) — la chaîne manuelle : un tapis, des personnes le long, qui posent chacune leurs articles.
 * C'est une équipe qui prépare (`type: 'manuel'`), marquée `tapis: true` (décision du 10/12), avec les deux bornes du
 * robot : son minimum pour tourner (`personnesMin`, obligatoire, sans défaut) et ses postes de travail (`personnesMax`,
 * facultatifs). Ce que le calcul en fait :
 *   - elle avance au temps par vol, comme toute équipe qui prépare : au minimum de 1, sans postes de travail, sa journée
 *     est celle de la même équipe sans la marque, octet pour octet ;
 *   - calculée, son effectif est au moins son minimum dès qu'elle a du travail, et au plus ses postes de travail ; ses
 *     renforts s'y arrêtent aussi ;
 *   - un effectif saisi sous son minimum : elle ne tourne pas ce jour-là, ses commandes ne se font pas, un avis à
 *     corriger le dit ; une pause ne l'arrête pas, un renfort ne la lance pas ;
 *   - sans minimum saisi : un avis à corriger (une valeur à compléter), et la borne ne joue pas.
 * Vols, compagnies, équipes et quantités fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const P = require('../moteur/production.js');
const A = require('../ateliers.js');
const AV = require('../avis.js');
const F = require('./plan-rejoue-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');

const h = s => P.minutes(s);
const dep = (id, cie, std, p = {}) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc: 0, ...p });
// Une heure par vol et par commande, pour une personne.
const BAREME = { prepa: { '*/YC': 60, '*/BC': 60 } };
const equipe = p => ({ id: 'pr', nom: 'Prépa', service: 'prepa', type: 'manuel', debut: '06:00', jour: 0, personnes: 1, pauses: [],
  lots: [['NORD/YC']], regime: { actif: true, seuils: [], presence: 420 }, ...p });
const chaine = p => equipe({ tapis: true, ...p });
/** `n` vols NORD de 100 plateaux éco, l'un après l'autre, à partir de 14:00. */
const vols = n => Array.from({ length: n }, (_, i) => dep('NO' + (i + 1), 'NORD', String(14 + i % 8).padStart(2, '0') + ':' + String(5 * Math.floor(i / 8)).padStart(2, '0'), { yc: 100 }));
const jouer = (ateliers, plus = {}) => P.simuler({ vols: vols(2), liaisons: [], bareme: BAREME, rendement: 1, ateliers, ...plus });
const vue = (r, id = 'pr') => r.ateliers.find(a => a.id === id);
const lotsDe = (r, id = 'pr') => r.lots.filter(l => l.atelier === id);
const codes = r => r.anomalies.map(a => a.code);
const json = x => JSON.stringify(x);

/* ---- (b) 6 : au minimum de 1, sans postes de travail, la journée de l'équipe qui prépare ------------------------- */

test('au minimum de 1, sans postes de travail : la journée de la même équipe qui prépare, octet pour octet', () => {
  const cas = [
    ['effectif saisi', {}, {}],
    ['effectif calculé', {}, { effectifCalcule: ['prepa'], vols: vols(12) }],
    ['plusieurs personnes, une pause', { personnes: 3, pauses: [{ de: '07:00', a: '07:30' }] }, { vols: vols(9) }],
    ['présente moins longtemps que son travail, en heures sup', { regime: { actif: true, seuils: [], presence: 60 } }, { heuresSup: { actif: true, plafond: 120 } }]
  ];
  for (const [nom, p, plus] of cas)
    assert.equal(json(jouer([chaine({ personnesMin: 1, ...p })], plus)), json(jouer([equipe(p)], plus)), nom);
});

test('au minimum de 1 : la même journée avec des renforts, aidée ou aidante', () => {
  // « ma » finit sa commande à 08:30 et prête une personne à « pr », seule pour trois heures de travail en 2 h 30.
  const deux = [dep('NO1', 'NORD', '10:30', { yc: 100 }), dep('SU1', 'SUD', '10:45', { yc: 100 }), dep('NO2', 'NORD', '13:00', { bc: 10 }), dep('OU1', 'OUEST', '20:00', { yc: 100 })];
  const unite = marque => [equipe({ id: 'ma', nom: 'ma', debut: '08:00', personnes: 2, lots: [['OUEST/YC']], regime: { actif: true, seuils: [], presence: 480 }, ...marque }),
    equipe({ debut: '08:00', lots: [['NORD/YC'], ['SUD/YC'], ['NORD/BC']], regime: { actif: true, seuils: [], presence: 150 }, ...marque })];
  const plus = { vols: deux, renforts: { actif: true, efficacite: 1, delai: 0 } };
  const avant = jouer(unite({}), plus);
  assert.equal(vue(avant).renfortsRecus, 75, 'une personne de « ma », de 08:30 à 09:45');
  assert.equal(json(jouer(unite({ tapis: true, personnesMin: 1 }), plus)), json(avant));
});

test('au minimum de 1 : une chaîne qui fait aussi l’étape d’avant (Prépa + Montage) rend la même journée', () => {
  const parcours = { parcours: [{ id: 'pc', nom: 'Premium', noeuds: ['preparation', 'prepa'], liens: [{ de: 'preparation', vers: 'prepa' }] }], parcoursCabine: { YC: 'pc' } };
  const plus = { ...parcours, bareme: { preparation: { '*/YC': 30 }, prepa: { '*/YC': 60 } } };
  const avant = jouer([equipe({ fusion: 'preparation' })], plus);
  assert.ok(lotsDe(avant).every(l => l.minutesFusion > 0), 'la Prépa faite à la chaîne');
  assert.equal(json(jouer([chaine({ personnesMin: 1, fusion: 'preparation' })], plus)), json(avant));
});

test('les unités fictives, chaque équipe qui prépare en chaîne au minimum de 1 : la même journée et la même période, par les outils', async () => {
  const OJ = require('../outils/simuler-journee.cjs'), OP = require('../outils/simuler-periode.cjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-chaine-'));
  try {
    const f = (nom, texte) => { const x = path.join(dir, nom); fs.writeFileSync(x, texte); return x; };
    const jouerUnite = async (s, jour, troisJours) => {
      const sv = f('unite.json', JSON.stringify(s));
      const journee = await OJ.simulerJournee(sv, f('jour.csv', jour));
      const { _journees, _vols, ...periode } = await OP.simulerPeriode(sv, f('trois-jours.csv', troisJours));
      return json({ journee, periode });
    };
    const enChaine = s => {
      const manuelles = s.contenu['ory-ateliers-v1'].ateliers.filter(a => a.type === 'manuel');
      assert.ok(manuelles.length >= 3);
      for (const a of manuelles) Object.assign(a, { tapis: true, personnesMin: 1 });
      return s;
    };
    for (const [nom, S, jour, troisJours] of [['unité fictive', F.sauvegardeFictive, F.volsCsv(), F.volsDatesCsv(3)],
      ['grande unité fictive', G.sauvegarde, G.volsCsv(), G.volsDatesCsv(3)]])
      assert.equal(await jouerUnite(enChaine(S()), jour, troisJours), await jouerUnite(S(), jour, troisJours), nom);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('sans la marque, le minimum et les postes de travail d’une équipe qui prépare ne bornent toujours pas son effectif calculé', () => {
  const plus = { effectifCalcule: ['prepa'], vols: vols(12) };
  // 12 vols × 60 min ÷ 420 min : 2 personnes.
  assert.equal(jouer([equipe({ personnesMin: 5, personnesMax: 1 })], plus).effectifs.pr.personnes, 2);
  assert.equal(json(jouer([equipe({ personnesMin: 5, personnesMax: 1 })], plus)), json(jouer([equipe({ personnesMax: 1 })], plus)));
  // La marque sur un robot ne change rien.
  const robot = { type: 'robot', debit: 300, personnes: 2, personnesMin: 1 };
  assert.equal(json(jouer([equipe({ ...robot, tapis: true })])), json(jouer([equipe(robot)])));
});

/* ---- (b) 2 : les deux bornes de l'effectif calculé ---------------------------------------------------------------- */

test('calculée : un besoin sous son minimum donne son minimum', () => {
  const plus = { effectifCalcule: ['prepa'] };
  // 2 vols × 60 min ÷ 420 min : 1 personne ; la chaîne en demande 3 pour tourner.
  assert.equal(jouer([equipe()], plus).effectifs.pr.personnes, 1);
  const r = jouer([chaine({ personnesMin: 3 })], plus);
  assert.equal(r.ok, true);
  assert.deepEqual([r.effectifs.pr.personnes, r.effectifs.pr.hommeMinutes, vue(r).personnes], [3, 120, 3]);
  assert.ok(!codes(r).includes('chaine-arret'), 'calculée, elle tourne');
  // Chaque personne en plus la fait aller plus vite : 120 min de travail à 3, 40 min.
  assert.deepEqual(lotsDe(r).map(l => l.fin - l.debut), [40]);
});

test('calculée : un besoin au-dessus de ses postes de travail donne ses postes, et sa journée dure plus longtemps', () => {
  // Présente 420 min, et jusqu'à 4 h d'heures sup.
  const plus = { effectifCalcule: ['prepa'], vols: vols(10), heuresSup: { actif: true, plafond: 240 } };
  const libre = jouer([chaine({ personnesMin: 1 })], plus), bornee = jouer([chaine({ personnesMin: 1, personnesMax: 1 })], plus);
  // 10 vols × 60 min = 600 min ÷ 420 : 2 personnes ; ses postes de travail en tiennent une.
  assert.deepEqual([libre.effectifs.pr.personnes, libre.effectifs.pr.plafond], [2, undefined]);
  assert.deepEqual([bornee.effectifs.pr.personnes, bornee.effectifs.pr.plafond, vue(bornee).personnes], [1, 1, 1]);
  // À deux, 300 min ; seule, 600 : finie à 16:00 au lieu de 11:00, en heures sup.
  assert.deepEqual([lotsDe(libre)[0].fin - lotsDe(libre)[0].debut, lotsDe(bornee)[0].fin - lotsDe(bornee)[0].debut], [300, 600]);
  assert.deepEqual([P.hhmm(lotsDe(libre)[0].fin), P.hhmm(lotsDe(bornee)[0].fin), vue(bornee).heuresSup], ['11:00', '16:00', 180]);
  // Le même plafond sur une équipe qui prépare sans la marque ne bornait que ses renforts : elle reste à 2.
  assert.equal(jouer([equipe({ personnesMax: 1 })], plus).effectifs.pr.personnes, 2);
});

test('des postes de travail sous le minimum : le plafond ne s’applique pas, et l’avis à corriger du robot le dit', () => {
  const r = jouer([chaine({ personnesMin: 3, personnesMax: 2 })], { effectifCalcule: ['prepa'], vols: vols(12) });
  assert.equal(r.ok, true);
  assert.equal(r.effectifs.pr.personnes, 3);
  const avis = r.anomalies.find(a => a.code === 'personnesMax');
  assert.equal(avis.message, 'Prépa : Postes de travail (2) sous le minimum pour tourner (3). Le plafond n’est pas appliqué : augmentez les postes de travail, ou baissez le minimum.');
  assert.equal(AV.niveauDuCode('personnesMax'), 'corriger');
});

test('ses renforts s’arrêtent à ses postes de travail', () => {
  const deux = [dep('NO1', 'NORD', '10:30', { yc: 100 }), dep('SU1', 'SUD', '10:45', { yc: 100 }), dep('NO2', 'NORD', '13:00', { bc: 10 }), dep('OU1', 'OUEST', '20:00', { yc: 100 })];
  const unite = postes => [equipe({ id: 'ma', nom: 'ma', debut: '08:00', personnes: 3, lots: [['OUEST/YC']], regime: { actif: true, seuils: [], presence: 480 } }),
    chaine({ debut: '08:00', personnesMin: 1, ...postes, lots: [['NORD/YC'], ['SUD/YC'], ['NORD/BC']], regime: { actif: true, seuils: [], presence: 150 } })];
  const plus = { vols: deux, renforts: { actif: true, efficacite: 1, delai: 0 } };
  assert.ok(vue(jouer(unite({}), plus)).renfortsRecus > 0, 'sans postes de travail, elle est aidée');
  assert.equal(vue(jouer(unite({ personnesMax: 1 }), plus)).renfortsRecus, 0, 'une personne, un poste : aucun renfort');
  assert.ok(vue(jouer(unite({ personnesMax: 2 }), plus)).renfortsRecus > 0, 'deux postes : un renfort');
});

/* ---- (b) 3 et 4 : un effectif saisi sous son minimum --------------------------------------------------------------- */

test('un effectif saisi sous son minimum : elle ne tourne pas ce jour-là, ses commandes ne se font pas, un avis à corriger le dit', () => {
  const r = jouer([chaine({ personnes: 2, personnesMin: 3 })]);
  assert.equal(r.ok, true, 'la journée se calcule');
  assert.deepEqual(lotsDe(r).map(l => [l.nom, !!l.impossible, l.fin]), [['NORD/YC', true, null]], 'son lot ne se fait pas');
  assert.deepEqual([r.parClasse['NORD/YC'].fin, r.indicateurs.pasFinies], [null, 1], 'sa commande n’est pas finie');
  assert.deepEqual(r.anomalies.filter(a => a.code === 'chaine-arret').map(a => a.message),
    ['Prépa : 2 personnes pour un minimum de 3 : la chaîne ne tourne pas, ses commandes ne se font pas.']);
  assert.equal(AV.niveauDuCode('chaine-arret'), 'corriger');
  // Ce que rend un robot sous son minimum : ses lots aussi, sans fin.
  const robot = jouer([equipe({ type: 'robot', debit: 300, personnes: 2, personnesMin: 3 })]);
  assert.deepEqual([lotsDe(robot).map(l => [l.nom, !!l.impossible, l.fin]), robot.indicateurs.pasFinies], [lotsDe(r).map(l => [l.nom, !!l.impossible, l.fin]), 1]);
  // À son minimum, elle tourne.
  const juste = jouer([chaine({ personnes: 3, personnesMin: 3 })]);
  assert.deepEqual([codes(juste).includes('chaine-arret'), lotsDe(juste).some(l => l.impossible)], [false, false]);
});

test('sans personne : l’avis de toute équipe qui prépare, pas celui de la chaîne', () => {
  const r = jouer([chaine({ personnes: 0, personnesMin: 2 })]);
  assert.equal(r.ok, true);
  assert.deepEqual(codes(r).filter(c => c === 'sans-personne' || c === 'chaine-arret'), ['sans-personne']);
  assert.ok(lotsDe(r).every(l => l.impossible));
});

test('le minimum se juge sur son effectif et ses renforts présents : une pause ne l’arrête pas, un renfort la lance (évolution 45 b)', () => {
  const pause = { personnes: 3, pauses: [{ de: '06:30', a: '07:00' }] };
  assert.equal(json(jouer([chaine({ personnesMin: 3, ...pause })])), json(jouer([equipe(pause)])), 'à son minimum, avec sa pause : l’équipe qui prépare');
  const deux = [dep('NO1', 'NORD', '10:30', { yc: 100 }), dep('OU1', 'OUEST', '20:00', { yc: 100 })];
  const unite = [equipe({ id: 'ma', nom: 'ma', debut: '06:00', personnes: 4, lots: [['OUEST/YC']] }), chaine({ debut: '08:00', personnes: 1, personnesMin: 2 })];
  // Évolution 45 (b) : un renfort présent compte dans son minimum (décision du 10/12, comme pour le robot).
  const r = jouer(unite, { vols: deux, renforts: { actif: true, efficacite: 1, delai: 0 } });
  assert.equal(vue(r).renfortsRecus, 30, 'un renfort, de 08:00 à 08:30');
  assert.deepEqual(lotsDe(r).map(l => [!!l.impossible, P.hhmm(l.debut), P.hhmm(l.fin)]), [[false, '08:00', '08:30']], 'elle tourne');
  assert.equal(codes(r).includes('chaine-arret'), false, 'elle a atteint son minimum : pas de point');
  // Sans renforts, elle ne tourne pas.
  const seule = jouer(unite, { vols: deux });
  assert.ok(lotsDe(seule).every(l => l.impossible), 'sans renfort, elle ne tourne pas');
  assert.ok(codes(seule).includes('chaine-arret'));
});

/* ---- (b) 5 : sans minimum saisi --------------------------------------------------------------------------------------- */

test('sans minimum saisi : un avis à corriger, et le calcul de l’équipe qui prépare, ses postes de travail compris', () => {
  const r = jouer([chaine({ personnes: 2 })]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.anomalies.filter(a => a.code === 'chaine-minimum').map(a => [a.atelier, a.message]),
    [['pr', 'Prépa : chaîne manuelle sans minimum pour tourner : saisissez-le. D’ici là, aucun minimum ne l’arrête.']]);
  assert.equal(AV.niveauDuCode('chaine-minimum'), 'corriger');
  const { anomalies: a1, ...sans } = r, { anomalies: a2, ...avant } = jouer([equipe({ personnes: 2 })]);
  assert.equal(json(sans), json(avant), 'le reste de la journée : celui de l’équipe qui prépare');
  assert.deepEqual(a1.filter(a => a.code !== 'chaine-minimum'), a2);
  // Calculée, sans minimum : ses postes de travail jouent.
  const bornee = jouer([chaine({ personnesMax: 1 })], { effectifCalcule: ['prepa'], vols: vols(12) });
  assert.deepEqual([bornee.effectifs.pr.personnes, bornee.effectifs.pr.plafond], [1, 1]);
  assert.ok(codes(bornee).includes('chaine-minimum'), 'calculée, elle reste à compléter');
});

test('un minimum qui n’est pas un entier positif est refusé, comme celui du robot', () => {
  for (const m of [1.5, 0.5]) {
    const r = jouer([chaine({ personnesMin: m })]);
    assert.equal(r.ok, false, String(m));
    assert.ok(codes(r).includes('personnesMin'), String(m));
  }
});

/* ---- évolution 45 (a) : le minimum vaut 1 au moins -------------------------------------------------------------------- */

test('évolution 45 (a) : un minimum sous 1 n’est pas accepté — à compléter, comme sans minimum, et le calcul se fait', () => {
  // Une sauvegarde peut porter 0 (la fiche le refuse depuis l'évolution 45) ; un fichier, un nombre négatif.
  const { anomalies: a2, ...avant } = jouer([equipe({ personnes: 2 })]);
  for (const m of [0, -2]) {
    const r = jouer([chaine({ personnes: 2, personnesMin: m })]);
    assert.equal(r.ok, true, m + ' : le calcul se fait');
    assert.deepEqual(r.anomalies.filter(a => /^chaine-|^personnesMin$/.test(a.code)).map(a => [a.code, a.atelier, a.message]),
      [['chaine-minimum', 'pr', 'Prépa : chaîne manuelle avec un minimum de ' + m + ' pour tourner : saisissez-en un, 1 au moins. D’ici là, aucun minimum ne l’arrête.']]);
    const { anomalies: a1, ...sans } = r;
    assert.equal(json(sans), json(avant), m + ' : la journée de l’équipe qui prépare, sans borne');
    assert.deepEqual(a1.filter(a => a.code !== 'chaine-minimum'), a2);
    assert.equal(P.minimumDeLaChaine(chaine({ personnesMin: m })), null, 'pas un minimum');
  }
  // Calculée, un minimum de 0 ne relève pas son effectif : 2 vols × 60 min ÷ 420 min, 1 personne.
  assert.equal(jouer([chaine({ personnesMin: 0 })], { effectifCalcule: ['prepa'] }).effectifs.pr.personnes, 1);
  // 1 est un minimum : la borne joue, sans avis.
  assert.deepEqual(codes(jouer([chaine({ personnes: 2, personnesMin: 1 })])).filter(c => /^chaine-/.test(c)), []);
});

/* ---- l'équipe gardée : la marque et ses deux bornes passent la validation ------------------------------------------- */

test('la validation garde la marque et le minimum saisi d’une chaîne, et seulement d’elle', () => {
  const lu = x => A.valider({ schema: 'ory-ateliers', version: 1, ateliers: [x] }).ateliers[0];
  const c = lu(chaine({ personnesMin: 2, personnesMax: 4 }));
  assert.deepEqual([c.type, c.tapis, c.personnesMin, c.personnesMax], ['manuel', true, 2, 4]);
  const sansMin = lu(chaine({}));
  assert.deepEqual([sansMin.tapis, 'personnesMin' in sansMin], [true, false], 'sans minimum : aucun défaut');
  const e = lu(equipe({ personnesMin: 2 }));
  assert.deepEqual(['tapis' in e, 'personnesMin' in e], [false, false], 'une équipe qui prépare : ni marque, ni minimum');
  const r = lu({ ...chaine({ personnesMin: 2 }), type: 'robot' });
  assert.deepEqual(['tapis' in r, r.personnesMin], [false, 2], 'un robot ne garde pas la marque');
});
