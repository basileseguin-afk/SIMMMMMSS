/* Évolution 50 (PROMPT 59) — la fiche d'une équipe de handling, en trois onglets : ce qui se teste sans navigateur
 * (fiche-handling.js). Équipes fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const FH = require('../fiche-handling.js');

test('(a) trois onglets, dans l’ordre : « Chargement », « Temps par compagnie », « Réglages avancés »', () => {
  assert.deepEqual(FH.ONGLETS.map(x => x[1]), ['Chargement', 'Temps par compagnie', 'Réglages avancés']);
});

test('(a) un onglet vide ne se montre pas ; l’onglet choisi vaut s’il se montre, sinon le premier', () => {
  assert.deepEqual(FH.onglets(['chargement', 'temps', 'avance'], null), { liste: FH.ONGLETS.slice(), on: 'chargement' });
  assert.deepEqual(FH.onglets(['chargement', 'temps', 'avance'], 'avance').on, 'avance');
  const r = FH.onglets(['chargement', 'avance'], 'temps');
  assert.deepEqual(r.liste.map(x => x[0]), ['chargement', 'avance']);
  assert.equal(r.on, 'chargement', 'l’onglet choisi n’est plus là : le premier');
  assert.deepEqual(FH.onglets([], 'avance'), { liste: [], on: null });
});

test('(a) « Comment il charge » : deux choix, sur la clé `handling24h`', () => {
  assert.deepEqual(FH.MODES.map(x => x[1]), ['dans l’ordre des départs', '24 h/24, en tournées']);
  assert.equal(FH.modeDe({ handling24h: true }), '24h');
  assert.equal(FH.modeDe({}), 'ordre');
  assert.equal(FH.modeDe({ handling24h: false }), 'ordre');
  assert.equal(FH.modeDe(null), 'ordre');
});

test('(a) où va chaque champ de l’équipe : le nom dans « Chargement » ; l’heure d’arrivée et les personnes selon le mode', () => {
  assert.equal(FH.placeDe('nom', true), 'chargement');
  assert.equal(FH.placeDe('nom', false), 'chargement');
  assert.equal(FH.placeDe('debut', false), 'chargement', 'dans l’ordre des départs, l’heure d’arrivée borne ses vols');
  assert.equal(FH.placeDe('debut', true), 'avance', 'en 24 h/24, les tournées ne l’attendent pas');
  assert.equal(FH.placeDe('personnes', true), 'avance');
  for (const c of ['service', 'type', 'poste']) assert.equal(FH.placeDe(c, true), 'avance', c);
  assert.equal(FH.placeDe('jour', true), null, 'le « Jour » grisé ne se montre plus');
  assert.match(FH.JOUR, /jour J des vols/);
});
