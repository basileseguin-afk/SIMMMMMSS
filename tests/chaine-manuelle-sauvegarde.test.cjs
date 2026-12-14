/* Évolution 42 (PROMPT 54) — la sauvegarde d'une chaîne manuelle. Son genre n'est pas une valeur nouvelle de `type` :
 * c'est une équipe qui prépare (`type: 'manuel'`), marquée `tapis: true`, avec son minimum pour tourner (`personnesMin`)
 * — décision du 10/12. Le format de `ory-ateliers-v1` ne change pas ; il gagne deux champs, pour la chaîne seulement.
 *   - Une sauvegarde d'avant se lit comme avant, champ pour champ.
 *   - Le code d'avant lit une sauvegarde d'après sans erreur : sa validation ne garde pas les champs qu'elle ne connaît
 *     pas, la chaîne y est une équipe qui prépare, et sa journée celle de cette équipe. La version 2 (gelée) le montre
 *     ici ; le code de la base (7ad791e) fait de même (sonde hors du dépôt, rapport du PROMPT 54).
 *   - Réenregistrée par le code d'avant, l'équipe perd sa marque et son minimum : relue ensuite, c'est une équipe qui
 *     prépare.
 * Compagnies, vols, équipes et quantités fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../ateliers.js');
const P = require('../moteur/production.js');
// La version 2 : son moteur et ses chemins, comme sa page les charge.
globalThis.MoteurProduction = require('../v2/moteur/production.js');
globalThis.OrlyParcours = require('../v2/parcours.js');
const A2 = require('../v2/ateliers.js');
const P2 = globalThis.MoteurProduction;

const h = s => P.minutes(s);
const equipe = p => ({ id: 'pr', nom: 'Prépa', service: 'prepa', type: 'manuel', debut: '06:00', jour: 0, personnes: 2, pauses: [], lots: [['NORD/YC']],
  regime: { actif: false }, ...p });
const brut = ateliers => ({ schema: 'ory-ateliers', version: 1, ateliers });
const VOLS = [{ id: 'NO1', cie: 'NORD', sens: 'DEP', std: h('14:00'), bc: 0, pc: 0, yc: 100 }, { id: 'NO2', cie: 'NORD', sens: 'DEP', std: h('15:00'), bc: 0, pc: 0, yc: 100 }];
const jouer = (M, ateliers) => M.simuler({ vols: VOLS, liaisons: [], bareme: { prepa: { '*/YC': 60 } }, rendement: 1, ateliers });

test('une sauvegarde d’avant se lit comme avant : ni marque, ni minimum pour une équipe qui prépare', () => {
  const avant = brut([equipe({ personnesMax: 4 }), equipe({ id: 'rb', nom: 'Robot', type: 'robot', debit: 300, personnesMin: 2 })]);
  const lu = A.valider(JSON.parse(JSON.stringify(avant)));
  assert.deepEqual(lu.ateliers.map(a => ['tapis' in a, a.personnesMin, a.personnesMax]), [[false, undefined, 4], [false, 2, undefined]]);
  assert.deepEqual(A.valider(JSON.parse(JSON.stringify(lu))), lu, 'relue telle quelle');
});

test('une sauvegarde d’après garde la marque et le minimum ; relue, elle est la même', () => {
  const lu = A.valider(brut([equipe({ tapis: true, personnesMin: 3, personnesMax: 6 })]));
  assert.deepEqual(['type', 'tapis', 'personnesMin', 'personnesMax'].map(k => lu.ateliers[0][k]), ['manuel', true, 3, 6]);
  assert.deepEqual(A.valider(JSON.parse(JSON.stringify(lu))), lu);
});

test('le code d’avant (la version 2) lit une sauvegarde d’après sans erreur : la chaîne y est une équipe qui prépare', () => {
  const apres = A.valider(brut([equipe({ tapis: true, personnesMin: 3, personnesMax: 6 })]));
  const lu = A2.valider(JSON.parse(JSON.stringify(apres)));
  const a = lu.ateliers[0];
  assert.deepEqual([a.type, 'tapis' in a, 'personnesMin' in a, a.personnes], ['manuel', false, false, 2], 'ni marque ni minimum');
  // Sa journée : celle de la même équipe qui prépare, au moteur de la version 2.
  assert.equal(JSON.stringify(jouer(P2, lu.ateliers)), JSON.stringify(jouer(P2, A2.valider(brut([equipe()])).ateliers)));
  // Réenregistrée par lui, puis relue par le code d'après : une équipe qui prépare, sans marque ni minimum.
  const relue = A.valider(JSON.parse(JSON.stringify(lu))).ateliers[0];
  assert.deepEqual(['tapis' in relue, 'personnesMin' in relue], [false, false]);
});

/* ---- évolution 45 (a) : une sauvegarde qui porte un minimum de 0 -------------------------------------------------------- */

test('évolution 45 (a) : une sauvegarde qui porte un minimum de 0 se lit sans erreur ; la chaîne est à compléter, rien n’est écrit', () => {
  const F = require('./plan-rejoue-fictif.cjs'), J = require('../moteur/journee.js'), UI = require('../ui-model.js'), AV = require('../avis.js');
  const s = F.sauvegardeFictive(), mo = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo');
  Object.assign(mo, { tapis: true, personnesMin: 0 });
  const texte = JSON.stringify(s);
  // Lue : la validation la garde telle quelle — ni défaut, ni 1 à la place du 0.
  const lu = A.valider(JSON.parse(texte)['contenu']['ory-ateliers-v1']);
  const c = lu.ateliers.find(a => a.id === 'mo');
  assert.deepEqual([c.type, c.tapis, c.personnesMin], ['manuel', true, 0]);
  assert.deepEqual(A.valider(JSON.parse(JSON.stringify(lu))), lu, 'relue telle quelle');
  // Sa journée se calcule ; le point « à compléter » est celui d'une chaîne sans minimum.
  const args = J.argumentsDeLaJournee(JSON.parse(texte), UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true }));
  const r = P.simuler(args);
  assert.equal(r.ok, true);
  const avis = r.anomalies.filter(x => x.atelier === 'mo' && /^chaine-|^personnesMin$/.test(x.code));
  assert.deepEqual(avis.map(x => [x.code, AV.niveauDuCode(x.code)]), [['chaine-minimum', 'corriger']]);
  // Sans borne, la journée de l'équipe qui prépare.
  const sansChaine = JSON.parse(texte); Object.assign(sansChaine.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo'), { tapis: undefined, personnesMin: undefined });
  const r0 = P.simuler(J.argumentsDeLaJournee(JSON.parse(JSON.stringify(sansChaine)), UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true })));
  assert.equal(JSON.stringify(r.lots), JSON.stringify(r0.lots));
  assert.equal(JSON.stringify(args.ateliers.find(a => a.id === 'mo').personnesMin), '0', 'le calcul reçoit le 0 tel quel');
});
