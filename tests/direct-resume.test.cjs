/* Évolution 29 (b), PROMPT 43 — la ligne de résumé d'« En direct », à l'heure rejouée (direct-etat.js, direct-temps.js).
 * Une journée fictive écrite à la main : deux vols de deux commandes, un départ fixe, deux équipes. */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../direct-etat.js');
const T = require('../direct-temps.js');

/** Les créneaux d'une équipe : une valeur par quart d'heure, de 0 h à 2 h. */
const serie = valeurs => ({ debut: 0, valeurs });
const equipe = (id, presents, auTravail, enPause) => ({ id, service: 'montage', jour: 0, creneaux: { presents: serie(presents), auTravail: serie(auTravail), enPause: serie(enPause) } });
/** Le vol V1 (deux commandes, prêtes à 30 et 50, échéance 60), le vol V2 (prêt à 80, échéance 70), le départ fixe F9. */
function journee(avecHandling) {
  const r = {
    classes: [
      { id: 'A/Y', vols: [{ id: 'V1', depart: 120, echeance: 60 }] },
      { id: 'A/C', vols: [{ id: 'V1', depart: 120, echeance: 60 }] },
      { id: 'B/Y', vols: [{ id: 'V2', depart: 130, echeance: 70 }] },
      { id: 'F/Y', vols: [{ id: 'F9', depart: 100, echeance: 40 }] }
    ],
    parClasse: { 'A/Y': { fin: 30 }, 'A/C': { fin: 50 }, 'B/Y': { fin: 80 }, 'F/Y': { fin: 20 } },
    ...(avecHandling ? { vols: [{ id: 'V1', fin: 90, limite: 100 }, { id: 'V2', fin: 115, limite: 110 }] } : {})
  };
  const k = { equipes: [equipe('E1', [4, 4, 4, 4, 4, 4, 4, 4], [4, 4, 2, 2, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]), equipe('E2', [2, 2, 2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2, 2, 2], [0, 0, 0, 0, 0, 0, 0, 0])] };
  return { r, k };
}
const FIXES = new Set(['F9']);

test('les vols prêts : la dernière commande sortie, en retard après l’échéance ; sans les départs fixes', () => {
  const j = journee(false);
  assert.deepEqual(E.volsPretsA(j.r, 40, FIXES), { prets: 0, total: 2, enRetard: 0, charge: false });
  assert.deepEqual(E.volsPretsA(j.r, 50, FIXES), { prets: 1, total: 2, enRetard: 0, charge: false });
  assert.deepEqual(E.volsPretsA(j.r, 80, FIXES), { prets: 2, total: 2, enRetard: 1, charge: false });
  // Le départ fixe compte s'il n'est pas dans la liste des fixes.
  assert.deepEqual(E.volsPretsA(j.r, 80, new Set()), { prets: 3, total: 3, enRetard: 1, charge: false });
});

test('avec un handling : un vol est prêt quand il est chargé, en retard après sa limite', () => {
  const j = journee(true);
  assert.deepEqual(E.volsPretsA(j.r, 80, FIXES), { prets: 0, total: 2, enRetard: 0, charge: true });
  assert.deepEqual(E.volsPretsA(j.r, 90, FIXES), { prets: 1, total: 2, enRetard: 0, charge: true });
  assert.deepEqual(E.volsPretsA(j.r, 120, FIXES), { prets: 2, total: 2, enRetard: 1, charge: true });
});

test('le résumé : les personnes au travail et les équipes qui attendent, celles des créneaux', () => {
  const j = journee(false);
  assert.deepEqual(E.resume(j, 10, ['F9']), { vols: { prets: 0, total: 2, enRetard: 0, charge: false }, auTravail: 6, attendent: 0 });
  // À 40 min, E1 a 2 personnes au travail sur 4 : elle attend.
  assert.deepEqual(E.resume(j, 40, FIXES), { vols: { prets: 0, total: 2, enRetard: 0, charge: false }, auTravail: 4, attendent: 1 });
  assert.deepEqual(E.resume(j, 70, FIXES).auTravail, 2);
  // Sans journée : rien.
  assert.deepEqual(E.resume(null, 10, null), { vols: { prets: 0, total: 0, enRetard: 0, charge: false }, auTravail: 0, attendent: 0 });
});

test('les mots du résumé : « 12 vols prêts sur 20, tous à l’heure · 40 personnes au travail · 1 équipe attend »', () => {
  const m = x => E.motsDuResume(x);
  assert.deepEqual(m({ vols: { prets: 12, total: 20, enRetard: 0, charge: false }, auTravail: 40, attendent: 1 }),
    ['12 vols prêts sur 20, tous à l’heure', '40 personnes au travail', '1 équipe attend']);
  assert.deepEqual(m({ vols: { prets: 1, total: 20, enRetard: 0, charge: false }, auTravail: 1, attendent: 3 }),
    ['1 vol prêt sur 20, à l’heure', '1 personne au travail', '3 équipes attendent']);
  assert.deepEqual(m({ vols: { prets: 5, total: 8, enRetard: 2, charge: true }, auTravail: 0, attendent: 0 }),
    ['5 vols chargés sur 8, dont 2 en retard', 'personne au travail', 'aucune équipe n’attend']);
  assert.deepEqual(m({ vols: { prets: 0, total: 8, enRetard: 0, charge: true }, auTravail: 2, attendent: 0 })[0], '0 vol chargé sur 8');
  assert.deepEqual(m({ vols: { prets: 0, total: 0, enRetard: 0, charge: false }, auTravail: 0, attendent: 0 })[0], 'aucun vol ce jour-là');
});

test('la ligne : trois morceaux échappés, séparés d’un point que les lecteurs d’écran taisent', () => {
  assert.equal(T.ligneDuResume(['1 vol <b>', '2 personnes au travail']),
    '<span class="dr-morceau">1 vol &lt;b&gt;</span><span class="dr-sep" aria-hidden="true">·</span><span class="dr-morceau">2 personnes au travail</span>');
});
