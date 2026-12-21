/* Évolution 52 (b), PROMPT 61 — le délai d'une compagnie.
 *
 * « Repas prêts combien de minutes avant le départ ? » se règle aussi par compagnie, dans « Commandes » : un nombre
 * entier de 0 à 720 (0 : prêts à l'heure du départ), gardé dans `ory-ateliers-v1` (`delaisCompagnies`) ; vide, la
 * compagnie suit le délai des Réglages. Le moteur prend le délai de la compagnie partout où il prend le délai commun
 * (`classesDeVols`, `classesCategories`, l'échéance 24 h/24, la journée, la période) : une table à côté du délai commun,
 * dont le sens ne change pas. Sans table, le calcul d'avant, champ par champ.
 *
 * Une unité fictive : un handling 24 h/24 qui charge NORD et SUD ; EST n'est pas chargée. Vols, compagnies et équipes
 * fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const J = require('../moteur/journee.js');
const PE = require('../moteur/periode.js');
const A = require('../ateliers.js');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');

const h = s => P.minutes(s);
const json = x => JSON.parse(JSON.stringify(x));
const dep = (id, cie, std, p) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc: 100, ...p });
const VOLS = [dep('NO1', 'NORD', '10:00'), dep('SU1', 'SUD', '12:00'), dep('ES1', 'EST', '11:00')];
const echeances = classes => Object.fromEntries(classes.map(c => [c.id, c.vols.map(v => P.hhmm(v.echeance)).join(' ')]));

/* ---- Le moteur ------------------------------------------------------------------------------------------------- */

test('classesDeVols : le délai propre d’une compagnie remplace pour elle le délai commun ; les autres gardent le commun', () => {
  const c = P.classesDeVols(VOLS, { delaiChargement: 45, delaisCompagnies: { EST: 0, NORD: 300 } });
  assert.deepEqual(echeances(c), { 'NORD/YC': '05:00', 'EST/YC': '11:00', 'SUD/YC': '11:15' });
  assert.deepEqual(c.map(x => x.id), ['NORD/YC', 'EST/YC', 'SUD/YC'], 'rangées par échéance');
  // Le délai commun garde son sens : il vaut pour SUD, qui n'a pas le sien, et 45 sans lui.
  assert.deepEqual(echeances(P.classesDeVols(VOLS, { delaisCompagnies: { EST: 0 } })), { 'NORD/YC': '09:15', 'EST/YC': '11:00', 'SUD/YC': '11:15' });
  // Sans table, ou une table vide : le calcul d'avant, octet pour octet.
  const avant = JSON.stringify(P.classesDeVols(VOLS, { delaiChargement: 60 }));
  assert.equal(JSON.stringify(P.classesDeVols(VOLS, { delaiChargement: 60, delaisCompagnies: {} })), avant);
  assert.equal(JSON.stringify(P.classesDeVols(VOLS, { delaiChargement: 60, delaisCompagnies: { ZEN: 10 } })), avant, 'une compagnie sans vol : rien');
  // Le nom d'un vol s'écrit comme celui de la table : sans espaces autour, en majuscules.
  assert.equal(echeances(P.classesDeVols([dep('ES2', ' est ', '11:00')], { delaisCompagnies: { EST: 0 } }))['EST/YC'], '11:00');
});

test('classesCategories : la case d’une compagnie par service (l’armement) prend son délai', () => {
  const cats = { armement: [{ id: 'ARM', nom: 'Armement', minutes: { '*': 10 } }] };
  const c = P.classesCategories(VOLS, cats, { delaiChargement: 45, delaisCompagnies: { EST: 0 } });
  assert.deepEqual(echeances(c), { 'NORD/@ARM': '09:15', 'EST/@ARM': '11:00', 'SUD/@ARM': '11:15' });
  assert.equal(JSON.stringify(P.classesCategories(VOLS, cats, { delaiChargement: 45, delaisCompagnies: {} })),
    JSON.stringify(P.classesCategories(VOLS, cats, { delaiChargement: 45 })));
});

/** La journée du test (a) : une prépa nombreuse à J-1, un handling 24 h/24 qui charge NORD et SUD. */
const BAREME = { prepa: { '*/YC': 10 } };
const jouer = args => P.simuler({ vols: VOLS, liaisons: [{ from: 'prepa', to: 'handling' }], bareme: BAREME, rendement: 1, sansChargement: ['EST'],
  ateliers: [{ id: 'pr', nom: 'Prépa', service: 'prepa', type: 'manuel', debut: '14:00', jour: -1, personnes: 10, pauses: [], regime: { actif: false },
    lots: [['NORD/YC'], ['SUD/YC'], ['EST/YC']] },
  { id: 'ha', nom: 'Handling', service: 'handling', type: 'handling', debut: '00:00', jour: 0, personnes: 0, pauses: [], lots: [], regime: { actif: false },
    durees: { '*': 20 }, allers: { '*': 10 }, retours: { '*': 10 }, simultanes: 5, avance: 180, handling24h: true, compagnies: ['NORD', 'SUD'] }], ...args });

test('simuler : EST à 0, son échéance est son départ ; NORD à 300, la plus tôt de sa tournée et du départ moins 300', () => {
  const r = jouer({ delaiChargement: 45, delaisCompagnies: { EST: 0, NORD: 300 } });
  assert.equal(r.ok, true, JSON.stringify(r.anomalies));
  assert.equal(r.parClasse['EST/YC'].echeance, h('11:00'), 'EST, que le handling ne charge pas : son départ');
  assert.equal(r.parClasse['NORD/YC'].echeance, h('05:00'), 'NORD : 10:00 − 300 min, plus tôt que sa tournée (08:30)');
  assert.equal(r.parClasse['SUD/YC'].echeance, h('10:30'), 'SUD, sans délai propre : sa tournée, comme avant');
  // Le handling garde ses heures de tournée : sa limite et l'échéance qu'il demande ne changent pas.
  const sans = jouer({ delaiChargement: 45 });
  const tournee = x => JSON.stringify(x.vols.map(v => ({ id: v.id, limite: v.limite, echeance: v.echeanceCommandes })));
  assert.equal(tournee(r), tournee(sans));
  // Sans table, le résultat est celui d'avant : la table vide ne change rien.
  assert.equal(JSON.stringify(jouer({ delaiChargement: 45, delaisCompagnies: {} })), JSON.stringify(sans));
});

/* ---- La sauvegarde, la journée, la période ---------------------------------------------------------------------- */

/** L'unité fictive, son handling 24 h/24 qui charge NORD et SUD ; `delais` : sa table, ou rien. */
function unite(delais) {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  Object.assign(st.ateliers.find(a => a.id === 'h'), { handling24h: true, compagnies: ['NORD', 'SUD'] });
  if (delais !== undefined) st.delaisCompagnies = delais;
  return s;
}
const VOLS_DATES = () => UI.parseFlights(F.volsDatesCsv(3, '2031-03-03'), { eta: true, spmlParCabine: true, date: true });
const jourUn = () => VOLS_DATES().filter(v => v.date === '2031-03-03');

test('une sauvegarde avec un délai de compagnie se relit : l’état le garde, les arguments du calcul le portent', () => {
  const s = unite({ EST: 0, nord: 300 });
  const etat = A.valider(json(s.contenu['ory-ateliers-v1']));
  assert.deepEqual(etat.delaisCompagnies, { EST: 0, NORD: 300 }, 'les noms mis au propre, dans l’ordre');
  assert.deepEqual(A.valider(json(etat)), etat, 'l’aller-retour');
  const args = J.argumentsDeLaJournee(s, jourUn(), {});
  assert.deepEqual(args.delaisCompagnies, { EST: 0, NORD: 300 });
  const r = P.simuler(args);
  assert.equal(r.ok, true, JSON.stringify(r.anomalies));
  const est = r.classes.find(c => c.id === 'EST/YC');
  assert.deepEqual(est.vols.map(v => v.echeance), est.vols.map(v => v.depart), 'EST à 0 : chaque échéance est le départ');
  for (const v of r.classes.find(c => c.id === 'NORD/YC').vols) assert.ok(v.echeance <= v.depart - 300, v.id + ' : au plus tard départ − 300');
});

test('une sauvegarde d’avant (sans table) se lit comme avant : les arguments n’ont pas la clé, le résultat est le même', () => {
  const sans = J.argumentsDeLaJournee(unite(), jourUn(), {});
  assert.equal('delaisCompagnies' in sans, false);
  assert.equal('delaisCompagnies' in A.valider(json(unite().contenu['ory-ateliers-v1'])), false, 'l’état ne la porte pas');
  const vide = J.argumentsDeLaJournee(unite({}), jourUn(), {});
  assert.equal(JSON.stringify(vide), JSON.stringify(sans), 'une table vide : les mêmes arguments');
  assert.equal(JSON.stringify(P.simuler(vide)), JSON.stringify(P.simuler(sans)));
});

test('la période prend le délai de la compagnie, jour après jour', () => {
  const p = PE.depuisSauvegarde(unite({ EST: 0 }), VOLS_DATES(), {}, { detail: true });
  assert.ok(p.journees.length >= 2);
  for (const j of p.journees) {
    const est = (j.resultat.classes || []).filter(c => c.cie === 'EST' && c.vols.length);
    assert.ok(est.length, j.date + ' : EST part');
    for (const c of est) assert.deepEqual(c.vols.map(v => v.echeance), c.vols.map(v => v.depart), j.date + ' ' + c.id);
  }
  // Sans délai de compagnie, la période d'avant.
  assert.equal(JSON.stringify(PE.depuisSauvegarde(unite({}), VOLS_DATES(), {}).bilan), JSON.stringify(PE.depuisSauvegarde(unite(), VOLS_DATES(), {}).bilan));
});

test('une valeur fausse dans la sauvegarde la refuse, en disant quoi corriger', () => {
  assert.deepEqual(C.lireDelais(undefined), {});
  assert.deepEqual(C.lireDelais({ sud: 0, Est: 720 }), { EST: 720, SUD: 0 });
  for (const v of [-1, 721, 45.5, '45', null, true])
    assert.throws(() => C.lireDelais({ NORD: v }), /NORD : repas prêts de 0 à 720 minutes avant le départ, en minutes entières\./, String(v));
  assert.throws(() => C.lireDelais([300]), /un objet \{ compagnie: minutes \} est attendu/);
  assert.throws(() => C.lireDelais({ 'NO/RD': 10 }), /porte une « \/ »/);
  assert.throws(() => C.lireDelais({ ' ': 10 }), /sans nom/);
  assert.throws(() => C.lireDelais({ nord: 10, NORD: 20 }), /donné deux fois/);
  assert.throws(() => A.valider({ ...json(unite().contenu['ory-ateliers-v1']), delaisCompagnies: { EST: 721 } }), /EST : repas prêts de 0 à 720/);
});

/* ---- Les gestes ------------------------------------------------------------------------------------------------- */

test('régler le délai d’une compagnie : un entier de 0 à 720 ; vide, elle suit les Réglages ; le reste est refusé', () => {
  const e0 = A.valider(json(unite().contenu['ory-ateliers-v1']));
  const e1 = G.reglerDelai(e0, 'est', '0');
  assert.deepEqual(e1.delaisCompagnies, { EST: 0 });
  assert.equal(e0.delaisCompagnies, undefined, 'rien n’est modifié en place');
  assert.deepEqual(G.reglerDelai(e1, 'NORD', ' 300 ').delaisCompagnies, { EST: 0, NORD: 300 });
  assert.equal('delaisCompagnies' in G.reglerDelai(e1, 'EST', ''), false, 'vidée, la table part');
  assert.deepEqual(G.reglerDelai(e1, 'NORD', '720').delaisCompagnies, { EST: 0, NORD: 720 });
  for (const v of ['-1', '721', 'abc', '4.5', '1e2'])
    assert.throws(() => G.reglerDelai(e1, 'EST', v), e => e.message === 'Refusé : de 0 à 720 minutes, ou vide.', v);
  assert.equal(G.REFUS_DELAI.split(/\s+/).length < 12, true, 'le refus tient en moins de douze mots');
  // La liste des compagnies n'en change pas : le délai se garde à part.
  assert.deepEqual(G.reglerDelai(e0, 'EST', '0').compagnies, e0.compagnies);
  assert.deepEqual(A.valider(json(G.reglerDelai(e0, 'EST', '0'))).delaisCompagnies, { EST: 0 }, 'l’état validé le garde');
});

test('le délai suit la compagnie : renommée, il la suit ; copiée « comme une autre », la copie l’a ; retirée, il reste', () => {
  const e0 = G.reglerDelai(A.valider(json(unite().contenu['ory-ateliers-v1'])), 'EST', '0');
  assert.deepEqual(G.renommer(e0, {}, 'EST', 'LEVANT').etat.delaisCompagnies, { LEVANT: 0 });
  const copie = G.copier(e0, {}, { modele: 'EST', nom: 'AUBE', cabines: ['YC'], classesModele: ['YC', 'CREW'] }).etat;
  assert.deepEqual(copie.delaisCompagnies, { AUBE: 0, EST: 0 });
  assert.deepEqual(G.retirerDeLaListe(e0, [], 'EST').delaisCompagnies, { EST: 0 }, 'ses réglages restent : « Annuler » la rend');
});

/* ---- Le classeur de la période ---------------------------------------------------------------------------------- */

test('le classeur de la période dit le délai des compagnies dans son Lisez-moi (l’outil, comme la page) ; sans lui, rien de plus', async () => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const OP = require('../outils/simuler-periode.cjs'), T = require('../tableur.js');
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'delai-cie-'));
  try {
    const csv = path.join(dossier, 'vols.csv');
    fs.writeFileSync(csv, F.volsDatesCsv(2, '2031-03-03'));
    const lisez = async delais => {
      const sv = path.join(dossier, 'sauvegarde.json');
      fs.writeFileSync(sv, JSON.stringify(unite(delais)));
      const c = await T.lireClasseur(OP.classeurDeLaPeriode(await OP.simulerPeriode(sv, csv), new Date(2031, 2, 1)));
      return c[0].lignes.map(l => l[0]).find(t => /^Réglages : /.test(String(t)));
    };
    assert.equal(await lisez({ NORD: 300, EST: 0 }), 'Réglages : délai de chargement 45 min, décalage des horaires 0 min, options {"delaisCompagnies":{"EST":0,"NORD":300}}.');
    assert.equal(await lisez(undefined), 'Réglages : délai de chargement 45 min, décalage des horaires 0 min.');
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
});
