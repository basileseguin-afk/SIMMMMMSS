/* Évolution 55 (j) — un refus reste affiché (refus.js, les parties pures).
 *   1. `estRefus` : le ton du retard, dit ou lu dans le texte (le motif de notifications.js) ; une consigne n'en est pas un.
 *   2. `cleDEndroit` : un champ se désigne par ce qui le retrouve après un nouveau dessin ; autre chose qu'un champ : null.
 *   3. La règle est chargée par la version 1 seule, juste après notifications.js (sa copie aux mots de la version 1).
 * Les gestes : tests/refus-browser.cjs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const R = require('../refus.js');
const { REFUS } = require('../notifications.js');

test('(1) un refus : le ton du retard, dit ou lu dans le texte', () => {
  for (const t of ['Refusé : de 10 à 720 minutes avant le départ.', 'Import refusé : colonne manquante.', 'Impossible : essai.', 'Sauvegarde locale impossible : essai.'])
    assert.equal(R.estRefus(t, {}, REFUS), true, t);
  for (const t of ['Enregistré.', 'Équipe créée.', 'Annulé : essai.', '']) assert.equal(R.estRefus(t, {}, REFUS), false, t);
  assert.equal(R.estRefus('Couleurs non enregistrées : essai.', { ton: 'retard' }, REFUS), true, 'dit comme tel');
  assert.equal(R.estRefus('Refusé : essai.', { ton: 'ok' }, REFUS), false, 'le ton dit l’emporte');
  assert.equal(R.estRefus('Refusé : essai.', { consigne: true }, REFUS), false, 'une consigne');
});

test('(2) l’endroit d’une saisie : un champ, retrouvé par ses attributs', () => {
  const champ = (tagName, attrs) => ({ tagName, attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })) });
  const a = champ('INPUT', { type: 'number', 'data-rg-champ': 'heures', 'data-cle': '*/BC', class: 'x', value: '1.5' });
  const b = champ('INPUT', { 'data-cle': '*/BC', type: 'number', 'data-rg-champ': 'heures', class: 'y', value: '2' });
  assert.equal(R.cleDEndroit(a), R.cleDEndroit(b), 'redessiné, le même champ (ni sa classe ni sa valeur ne comptent)');
  assert.notEqual(R.cleDEndroit(a), R.cleDEndroit(champ('INPUT', { type: 'number', 'data-rg-champ': 'heures', 'data-cle': '*/PC' })), 'un autre champ');
  assert.equal(R.cleDEndroit(champ('INPUT', { id: 'loadDelay', type: 'number' })), 'input|id=loadDelay|type=number');
  assert.notEqual(R.cleDEndroit(champ('SELECT', { 'data-x': '1' })), null);
  for (const x of [champ('BUTTON', { id: 'b' }), champ('BODY', {}), null, undefined, {}]) assert.equal(R.cleDEndroit(x), null);
});

test('(3) la règle est chargée par la version 1 seule, juste après notifications.js', () => {
  const v1 = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8'), v2 = fs.readFileSync(path.resolve(__dirname, '../v2/index.html'), 'utf8');
  assert.match(v1, /<script src="mots\/notifications\.js\?v=[0-9a-f]+"><\/script>\n<script src="refus\.js\?v=[0-9a-f]+"><\/script>/);
  assert.doesNotMatch(v2, /refus\.js/);
});
