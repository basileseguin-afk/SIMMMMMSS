/* PROMPT 45c (c) — fiches-aide.js : ce que partagent les fiches de « Services et équipes » et de « Chemins » pour tenir
 * le budget de la charte. Ici, ce qui se calcule sans page : compter les mots comme la mesure de la règle 8, couper une
 * alerte à onze mots, garder des noms qui tiennent sur une ligne, la barre des onglets, le « ? » d'une fiche. Les
 * explications qui sortent d'une fiche (sortirExplications, replisEnAide) se vérifient dans la page
 * (tests/dernieres-pages-charte-browser.cjs). Noms fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../fiches-aide.js');

test('les mots se comptent comme la mesure de la règle 8 ; une phrase d’explication en a douze ou plus', () => {
  assert.equal(A.mots('Chaque service : ses équipes et ce qu’elles préparent.'), 8);
  assert.equal(A.mots('« ZEN » · Économie → 3 h'), 4);
  assert.equal(A.mots(''), 0);
  assert.equal(A.mots(null), 0);
  assert.equal(A.LONGUE, 12);
  assert.equal(A.ALERTE, 11);
});

test('une alerte se coupe à onze mots, « … » au bout ; plus courte, elle reste telle quelle', () => {
  assert.equal(A.court('À la chaîne avec Prépa : 13 commandes.'), 'À la chaîne avec Prépa : 13 commandes.');
  const long = 'Le handling attend ce service avant de charger un vol, pour les compagnies qui passent par lui.';
  const c = A.court(long);
  assert.ok(A.mots(c) <= 11, c);
  assert.ok(c.endsWith('…'), c);
  assert.ok(long.startsWith(c.slice(0, -1)), 'les mots gardés sont ceux du texte, dans l’ordre : ' + c);
  assert.equal(A.court('un  deux\n trois', 2), 'un deux…');
  assert.equal(A.net('  un \n deux  '), 'un deux');
});

test('des noms : autant qu’il en tient, au moins un, puis le nombre de ceux qui restent', () => {
  assert.deepEqual(A.quelques(['NORD YC', 'SUD BC', 'OUEST PC'], 11), { garde: ['NORD YC', 'SUD BC', 'OUEST PC'], reste: 0 });
  assert.deepEqual(A.quelques(['NORD YC', 'SUD BC', 'OUEST PC', 'EST CREW', 'ZEN SPML'], 6), { garde: ['NORD YC'], reste: 4 });
  assert.deepEqual(A.quelques(['UN NOM TRÈS LONG DE SIX MOTS'], 2), { garde: ['UN NOM TRÈS LONG DE SIX MOTS'], reste: 0 }, 'au moins un nom');
  assert.deepEqual(A.quelques([], 5), { garde: [], reste: 0 });
});

test('la barre des onglets : un bouton par onglet, celui qui est choisi pressé, comme « Liste · Étapes »', () => {
  const h = A.barre([['equipes', 'Équipes'], ['temps', 'Temps par vol']], 'temps', 'data-se-onglet', 'Ce que montre la fiche');
  assert.match(h, /^<div class="co-vues fa-onglets" role="group" aria-label="Ce que montre la fiche">/);
  assert.match(h, /<button type="button" class="btn btn-sm" data-se-onglet="equipes" aria-pressed="false">Équipes<\/button>/);
  assert.match(h, /<button type="button" class="btn btn-sm" data-se-onglet="temps" aria-pressed="true">Temps par vol<\/button>/);
  assert.match(A.barre([['a', '<b>']], 'a', 'data-x', 'x'), /&lt;b&gt;/, 'les titres sont échappés');
});

test('le « ? » d’une fiche : un titre, puis ses explications sous leur titre, un titre répété ne se redit pas', () => {
  const h = A.aideHTML([{ titre: 'Effectif', html: 'Calculé : <b>x</b>.' }, { titre: 'Effectif', html: 'Constant.' }, { titre: 'Temps', html: ' ' }], 'La fiche de « Fictif »');
  assert.equal(h, '<h3>La fiche de « Fictif »</h3><h4>Effectif</h4><p>Calculé : <b>x</b>.</p><p>Constant.</p>');
  assert.equal(A.aideHTML([], 'Rien'), '', 'rien à dire : rien');
  assert.equal(A.aideHTML([{ titre: '', html: 'Sans titre.' }]), '<p>Sans titre.</p>');
});
