/* Évolution 52 (c), PROMPT 61 — un shift sans lot reste à côté de son robot, dans le Planning.
 *
 * Un shift d'un robot sans lot ce jour-là reste à sa place, avec les autres shifts du même robot : dans les équipes de son
 * service, juste après eux, et « Sans lot ce jour (n) » ne le compte plus. Les autres équipes sans lot ne bougent pas.
 * Rien n'est calculé : la page lit le résultat du moteur (planning-ensemble.js, `lignes`).
 *
 * L'unité fictive des tests, son robot en deux shifts (tests/robot-deux-shifts-fictif.cjs) : le Matin fait tous les lots
 * du robot, le Soir n'en a aucun. Vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const E = require('../planning-ensemble.js');
const U = require('./robot-deux-shifts-fictif.cjs');

const jouer = () => P.simuler(J.argumentsDeLaJournee(U.sauvegarde(), UI.parseFlights(U.CSV, { eta: true, spmlParCabine: true, date: true })));
const vues = (l, s) => (l.services.find(x => x.service === s) || { equipes: [] }).equipes.map(a => a.id);

test('le Soir, sans lot, reste sous le Matin dans son service ; « Sans lot ce jour » ne le compte pas ; la Légumerie y reste', () => {
  const r = jouer();
  assert.equal(r.ok, true, JSON.stringify(r.anomalies));
  const rb = r.ateliers.find(a => a.id === 'rb'), soir = r.ateliers.find(a => a.id === 'rb-s2');
  assert.deepEqual([E.lotsDe(rb).length > 0, E.lotsDe(soir).length, soir.shift.equipe], [true, 0, 'rb'], 'le Matin a les lots, le Soir aucun');
  const veille = E.lignes(r, -1, null, id => id);
  assert.deepEqual(vues(veille, 'prepa'), ['rb', 'rb-s2'], 'le Soir, juste sous le Matin');
  assert.equal(veille.services.find(x => x.service === 'prepa').lots, E.lotsDe(rb).length, 'les lots du service : ceux du Matin');
  assert.deepEqual(veille.sansLot.map(x => x.equipe.id), ['leg'], 'une équipe sans lot qui n’est pas un shift reste en bas');
  // « Toute la chaîne » : de même.
  const tout = E.lignes(r, null, null, id => id);
  assert.deepEqual(vues(tout, 'prepa').filter(id => id.startsWith('rb')), ['rb', 'rb-s2']);
  assert.equal(tout.sansLot.some(x => x.equipe.id === 'rb-s2'), false);
  // Sa ligne le dit d'un mot ; le Matin, et une équipe sans lot qui n'est pas un shift, non.
  assert.deepEqual([E.shiftSansLot(soir), E.shiftSansLot(rb), E.shiftSansLot(r.ateliers.find(a => a.id === 'leg'))], [true, false, false]);
});

test('un robot dont aucun shift n’a de lot ce jour-là : ses shifts restent sous « Sans lot ce jour », comme avant', () => {
  const r = jouer(), sans = { ...r, ateliers: r.ateliers.map(a => (a.shift ? { ...a, lots: [] } : a)) };
  const veille = E.lignes(sans, -1, null, id => id);
  assert.equal(veille.services.some(x => x.service === 'prepa'), false, 'plus de service Prépa ce jour-là');
  assert.deepEqual(veille.sansLot.map(x => x.equipe.id), ['leg', 'rb', 'rb-s2'], 'dans l’ordre des services');
});

test('sans shift, les lignes d’avant : une équipe sans lot reste en bas', () => {
  const r = jouer(), sansShift = { ...r, ateliers: r.ateliers.map(a => { const { shift, ...reste } = a; return reste; }) };
  const veille = E.lignes(sansShift, -1, null, id => id);
  assert.deepEqual(vues(veille, 'prepa'), ['rb']);
  assert.deepEqual(veille.sansLot.map(x => x.equipe.id), ['leg', 'rb-s2'], 'dans l’ordre des services');
});
