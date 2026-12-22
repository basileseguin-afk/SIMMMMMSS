/* Évolution 55 (i) — un nombre tapé est le nombre enregistré (nombres.js, les parties pures).
 *   1. `lireNombre` : « 0,2 » et « 0.2 » donnent 0,2 ; l'espace sépare les milliers ; un texte illisible donne null.
 *   2. `touche` : la virgule et le point écrivent la virgule décimale ; une lettre est refusée ; le reste est au navigateur.
 *   3. `minutesDe` : les minutes qu'une heure affichée au millième représente (1,192 h → 71,5 min).
 *   4. `pasEnHeures` : une heure juste, dans les bornes ; 71,5 min ↑ puis ↓ reviennent à 71,5 min (et non 71,52).
 * Le geste dans les pages : tests/nombres-browser.cjs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nombres.js');
const P = require('../moteur/production.js');

test('(1) « 0,2 » et « 0.2 » donnent 0,2 ; l’espace sépare les milliers ; l’illisible est refusé', () => {
  for (const [texte, attendu] of [['0,2', '0.2'], ['0.2', '0.2'], [' 0,2 ', '0.2'], [',5', '0.5'], ['1 000,5', '1000.5'], ['1\u00a0000,5', '1000.5'],
    ['1\u202f000,5', '1000.5'], ['1.000,5', '1000.5'], ['1,000.5', '1000.5'], ['12', '12'], ['-3,25', '-3.25'], ['+4', '4'], ['1e3', '1000'], ['71,5', '71.5']]) {
    assert.equal(N.lireNombre(texte), attendu, JSON.stringify(texte));
  }
  for (const texte of ['abc', '', '   ', '0,2,5', '1.000.000', '1,2.3,4', '12abc', '.', ',', '-', 'e3', '1 000 abc', null, undefined]) {
    assert.equal(N.lireNombre(texte), null, JSON.stringify(texte));
  }
});

test('(2) la virgule et le point écrivent la virgule décimale ; une lettre est refusée ; le reste est au navigateur', () => {
  assert.equal(N.touche({ key: ',' }), 'virgule');
  assert.equal(N.touche({ key: '.' }), 'virgule');
  for (const key of ['a', 'b', 'Z', '*', '/', '%', 'é', '$']) assert.equal(N.touche({ key }), 'refus', key);
  for (const key of ['0', '7', '-', '+', 'e', 'E', ' ', 'ArrowUp', 'Backspace', 'Delete', 'Tab', 'Enter', 'Home', 'F5']) assert.equal(N.touche({ key }), null, key);
  assert.equal(N.touche({ key: 'a', ctrlKey: true }), null, 'Ctrl+A : tout choisir');
  assert.equal(N.touche({ key: 'v', metaKey: true }), null, 'Cmd+V : coller');
  assert.equal(N.touche({ key: ',', altKey: true }), null);
  assert.equal(N.touche({ key: 'a', isComposing: true }), null);
});

test('(3) les minutes qu’une heure affichée représente : la plus simple au centième', () => {
  assert.equal(P.versHeures(71.5), 1.192, 'la page affiche 1,192 h pour 71,5 min');
  assert.equal(N.minutesDe('1.192'), 71.5);
  assert.equal(N.minutesDe('1,192'), 71.5);
  assert.equal(N.minutesDe('1.5'), 90);
  assert.equal(N.minutesDe('0.117'), 7, '0,117 h : l’affichage de 7 min');
  assert.equal(N.minutesDe('2.19167'), 131.5, 'une heure plus fine : ses minutes, au centième');
  assert.equal(N.minutesDe('0'), 0);
  assert.equal(N.minutesDe(''), null);
  assert.equal(N.minutesDe('abc'), null);
  // Toute minute au dixième s'affiche, puis se relit, à l'identique.
  for (let d = 0; d <= 6000; d += 7) assert.equal(N.minutesDe(String(P.versHeures(d / 10))), d / 10, String(d / 10));
});

test('(4) une flèche : une heure juste, dans les bornes, sans dériver', () => {
  const relu = h => P.versMinutes(h);
  const haut = N.pasEnHeures('1.192', 1, { min: 0 });
  assert.equal(relu(haut), 131.5, '71,5 min ↑ : 131,5 min');
  assert.equal(relu(N.pasEnHeures(String(P.versHeures(relu(haut))), -1, { min: 0 })), 71.5, 'puis ↓ : 71,5 min, et non 71,52');
  assert.equal(relu(N.pasEnHeures(haut, -1, { min: 0 })), 71.5, 'le champ pas encore redessiné : 71,5 min aussi');
  assert.equal(relu(N.pasEnHeures('1.192', 10, { min: 0 })), 671.5, 'Maj : dix heures');
  assert.equal(N.pasEnHeures('0.5', -1, { min: 0 }), '0', 'la borne basse');
  assert.equal(N.pasEnHeures('11.5', 1, { min: 0, max: 12 }), '12', 'la borne haute');
  assert.equal(N.pasEnHeures('', 1, { min: 0 }), '1', 'vide : d’une heure, comme le navigateur');
  assert.equal(N.pasEnHeures('1', 1, {}), '2');
  // Aucune dérive : cent allers-retours.
  let v = '1.192';
  for (let i = 0; i < 100; i++) v = String(P.versHeures(relu(N.pasEnHeures(String(P.versHeures(relu(N.pasEnHeures(v, 1, { min: 0 })))), -1, { min: 0 }))));
  assert.equal(relu(N.pasEnHeures(v, 0, { min: 0 })), 71.5);
});

test('(5) la règle est chargée par la version 1 seule, juste après molette.js', () => {
  const fs = require('node:fs'), path = require('node:path');
  const v1 = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8'), v2 = fs.readFileSync(path.resolve(__dirname, '../v2/index.html'), 'utf8');
  assert.match(v1, /<script src="molette\.js\?v=[0-9a-f]+"><\/script>\n<script src="nombres\.js\?v=[0-9a-f]+"><\/script>/);
  assert.doesNotMatch(v2, /nombres\.js/);
});
