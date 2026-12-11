/* PROMPT 52 (évolution 40) — la vue en relief change de dessin, pas de contenu.
 *
 * Sur l'unité fictive et sur la grande unité fictive, à dix heures de la journée, ce que rendent `personnages` et
 * `circulation` (direct-scene.js) — les objets, leurs places, leurs états — et le résultat de la journée sont ceux du
 * commit de départ (34ddf9d), relevés par tests/direct-temoin.cjs dans tests/direct-temoin.attendu.json : mêmes comptes,
 * même empreinte. Unités, équipes et vols fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const T = require('./direct-temoin.cjs');
const ATTENDU = require('./direct-temoin.attendu.json');

const ICI = T.releve(path.join(__dirname, '..'));

test('le témoin couvre deux unités et dix heures, et la scène n’y est pas vide', () => {
  assert.deepEqual(ATTENDU.heures, T.HEURES);
  assert.equal(T.HEURES.length, 10);
  assert.deepEqual(Object.keys(ATTENDU.unites), ['fictive', 'grande']);
  for (const u of Object.values(ATTENDU.unites)) {
    const h = Object.values(u.heures);
    assert.ok(h.some(x => x.personnages.n > 0) && h.some(x => x.circulation.chariots > 0) && h.some(x => x.circulation.avions > 0));
    assert.ok(h.some(x => x.personnages.etats.sansTravail > 0) && h.some(x => x.personnages.etats.enPause > 0), 'des personnes sans travail, des personnes en pause');
  }
});

for (const nom of Object.keys(ATTENDU.unites)) {
  test('unité ' + nom + ' : le résultat de la journée est celui du commit de départ', () => {
    assert.equal(ICI.unites[nom].resultat, ATTENDU.unites[nom].resultat);
    for (const k of ['equipes', 'zones', 'ilots']) assert.equal(ICI.unites[nom][k], ATTENDU.unites[nom][k], k);
  });
  test('unité ' + nom + ' : à dix heures, les personnages et ce qui circule sont ceux du commit de départ', () => {
    for (const t of T.HEURES) assert.deepEqual(ICI.unites[nom].heures[t], ATTENDU.unites[nom].heures[t], 'à ' + t + ' min');
  });
}
