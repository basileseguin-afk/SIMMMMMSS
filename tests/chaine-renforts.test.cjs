/* Évolution 45 (b) (PROMPT 55) — les renforts comptent dans le minimum d'une chaîne manuelle (décision du 10/12), comme
 * pour le robot : sous son minimum, renforts présents compris, elle ne tourne pas ; elle tourne dès qu'ils l'y amènent,
 * s'arrête quand l'un d'eux repart, et appelle des renforts comme un robot, selon « Qui peut aider qui », sans dépasser
 * ses postes de travail. Le point `chaine-arret` ne vaut plus que pour une chaîne qui n'a jamais atteint son minimum.
 *
 * Sur l'unité fictive (tests/plan-rejoue-fictif.cjs) : « Montage EST » (mo2), sans sa condition, à 3 personnes dès
 * 09:30, devient une chaîne de minimum 4. Les renforts, quand ils jouent, sont ceux de l'unité, aux réglages par défaut
 * (efficacité 0,8, délai de 10 min) ; le Robot (rb, 2 personnes, présentes jusqu'à 10:30, en pause jusqu'à 10:00) et le
 * Montage (mo, libre à 10:47) l'aident. Compagnies, vols, équipes et quantités fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const AV = require('../avis.js');
const F = require('./plan-rejoue-fictif.cjs');

const h = s => P.minutes(s);
const json = x => JSON.stringify(x);
const VOLS = UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true });
const pres = (x, y) => Math.abs(x - y) < 1e-6;

/** La journée de l'unité fictive, « Montage EST » à 3 personnes dès 09:30, changée par `equipe` ; les renforts actifs ou non ;
 * la grille « Qui peut aider qui » saisie ou non. */
function jouer(equipe = {}, { renforts = true, polyvalence = null } = {}) {
  const s = F.sauvegardeFictive();
  const mo2 = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo2');
  delete mo2.condition;
  Object.assign(mo2, { personnes: 3, debut: '09:30' }, equipe);
  if (renforts) s.contenu['ory-modele-v1'].renforts = { actif: true };
  if (polyvalence) s.contenu['ory-ateliers-v1'].polyvalence = polyvalence;
  return P.simuler(J.argumentsDeLaJournee(s, VOLS));
}
const chaine = (p = {}) => ({ tapis: true, personnesMin: 4, ...p });
const leLot = r => { const l = r.lots.filter(x => x.atelier === 'mo2'); assert.equal(l.length, 1, 'une commande'); return l[0]; };
const vue = (r, id = 'mo2') => r.ateliers.find(a => a.id === id);
const arrets = r => r.anomalies.filter(a => a.code === 'chaine-arret').map(a => a.message);
const aides = r => Object.fromEntries(((vue(r).renforts || {}).de || []).map(x => [x.id, x.minutes]));
/** L'heure où le Montage est libre : la fin de sa dernière commande. */
const libreMontage = r => Math.max(...r.lots.filter(l => l.atelier === 'mo').map(l => l.fin));

test('sans renfort : la chaîne de minimum 4 à 3 personnes ne tourne pas, et le point le dit', () => {
  const r = jouer(chaine(), { renforts: false });
  assert.equal(r.ok, true);
  const l = leLot(r);
  assert.deepEqual([l.impossible, l.fin], [true, null], 'sa commande ne se fait pas');
  assert.deepEqual(arrets(r), ['Montage EST : 3 personnes pour un minimum de 4 : la chaîne ne tourne pas, ses commandes ne se font pas.']);
  assert.equal(AV.niveauDuCode('chaine-arret'), 'corriger');
});

test('avec les renforts : elle tourne dès l’arrivée d’un renfort, s’arrête à son départ, reprend au suivant ; pas de point', () => {
  const r = jouer(chaine());
  assert.equal(r.ok, true);
  const l = leLot(r);
  assert.equal(l.impossible, false, 'sa commande se fait');
  // Les deux personnes du Robot, appelées à 09:30, arrivent en pause : la chaîne tourne à 10:00, quand elles reprennent.
  assert.equal(l.debut, h('10:00'), 'elle tourne dès l’arrivée de ses renforts');
  assert.deepEqual(aides(r), { mo: aides(r).mo, rb: 60 }, 'le Robot : 2 personnes de 10:00 à 10:30');
  // À 10:30, le Robot repart : elle s'arrête. Elle reprend à l'arrivée d'une personne du Montage, libre à 10:47, après
  // son délai de 10 min.
  const reprise = libreMontage(r) + 10;
  assert.ok(reprise > h('10:30') && reprise < l.fin, 'reprise entre le départ du Robot et sa fin');
  assert.ok(pres(l.fin - l.debut - l.duree, reprise - h('10:30')), 'elle n’a pas tourné entre 10:30 et l’arrivée du Montage');
  assert.ok(pres(l.attente, (h('10:00') - h('09:30')) + (reprise - h('10:30'))), 'ses arrêts se comptent dans son attente, comme ceux d’un robot');
  assert.equal(P.hhmm(l.fin), '11:15');
  assert.ok(aides(r).mo > 0, 'le Montage l’aide');
  assert.deepEqual(arrets(r), [], 'elle a atteint son minimum : pas de point');
});

test('elle appelle ses renforts selon « Qui peut aider qui » : son service toujours, un autre si la grille le dit', () => {
  const avec = (r, id) => id in aides(r);
  // Sans grille saisie : le Robot et le Montage, de son service ; pas l'Armement.
  const r = jouer(chaine());
  assert.deepEqual([avec(r, 'rb'), avec(r, 'mo'), avec(r, 'ar')], [true, true, false]);
  // La grille dit que l'Armement peut aider la Prépa : il l'aide aussi, et elle finit plus tôt.
  const grille = jouer(chaine(), { polyvalence: { armement: ['prepa'] } });
  assert.deepEqual([avec(grille, 'rb'), avec(grille, 'mo'), avec(grille, 'ar')], [true, true, true]);
  assert.ok(leLot(grille).fin < leLot(r).fin);
  // La même équipe sans la marque, à 3 personnes, n'est pas en retard : elle n'appelle personne, grille ou non.
  assert.deepEqual([aides(jouer({})), aides(jouer({}, { polyvalence: { armement: ['prepa'] } }))], [{}, {}]);
});

test('ses postes de travail : effectif et renforts ensemble n’en dépassent pas le nombre', () => {
  // 2 postes (sous son effectif et son minimum : une saisie que la fiche refuse, lue d'une sauvegarde) : aucun renfort.
  const deux = jouer(chaine({ personnesMax: 2 }));
  assert.deepEqual([vue(deux).renfortsRecus || 0, leLot(deux).impossible], [0, true], '2 postes : aucun renfort n’entre');
  assert.equal(arrets(deux).length, 1, 'elle n’a jamais tourné : le point le dit');
  // 3 postes, son effectif : pas de place non plus.
  const trois = jouer(chaine({ personnesMax: 3 }));
  assert.deepEqual([vue(trois).renfortsRecus || 0, leLot(trois).impossible], [0, true], '3 postes : aucun renfort n’entre');
  // 4 postes : un renfort à la fois, et elle tourne.
  const quatre = jouer(chaine({ personnesMax: 4 }));
  assert.equal(leLot(quatre).impossible, false);
  assert.ok(vue(quatre).renfortsRecus > 0);
  assert.ok(aides(quatre).rb < aides(jouer(chaine())).rb, 'une personne du Robot, pas deux');
  assert.ok(leLot(quatre).fin > leLot(jouer(chaine())).fin, 'à 4 au plus, elle finit plus tard');
  assert.deepEqual(arrets(quatre), []);
});

test('une chaîne qui atteint son minimum toute seule ne change pas : la journée de l’équipe qui prépare, octet pour octet', () => {
  for (const renforts of [false, true]) {
    for (const [personnes, personnesMin] of [[4, 4], [5, 4], [3, 1]]) {
      const avant = jouer({ personnes }, { renforts }), apres = jouer(chaine({ personnes, personnesMin }), { renforts });
      const { anomalies: a1, ...r1 } = apres, { anomalies: a0, ...r0 } = avant;
      assert.equal(json(r1), json(r0), `${personnes} personnes, minimum ${personnesMin}, renforts ${renforts}`);
      assert.deepEqual(a1, a0);
    }
  }
});
