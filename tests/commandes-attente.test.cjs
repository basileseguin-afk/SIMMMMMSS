/* Évolution 27 (d) — deux retouches de « Commandes », sans navigateur (la page : tests/commandes-attente-browser.cjs).
 *   1. Une unité sans liste, sur le programme d'exemple : le message de « Contrôles » (un seul texte, compagnies.js) à la
 *      place de « + Ajouter une compagnie » et de chaque geste qui ferait la liste, avec son bouton « Programme des vols ».
 *   2. « Comme une autre compagnie » propose d'abord la compagnie qui a le plus de commandes ; à égalité, la première dans
 *      l'ordre alphabétique.
 * Compagnies fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compagnies.js');
const CP = require('../commandes-page.js');

const M = C.ATTENDRE_LE_PROGRAMME;
const groupes = CP.groupes({ liste: null, classes: [{ id: 'NORD/YC', cie: 'NORD', cabine: 'YC', vols: [{ id: 'NO1' }] }], avis: [], cheminDe: () => null, libelle: id => id });

test('le message attend l’import : un seul texte, son bouton mène à « Programme des vols »', () => {
  assert.deepEqual({ ...M }, { titre: 'Les compagnies de cette unité viennent encore des vols.',
    detail: 'Importez d’abord votre programme : votre liste se fera sur vos vols.', page: 'v-programme', bouton: 'Programme des vols' });
  assert.ok(Object.isFrozen(M));
  const avec = CP.html({ groupes, panneau: null, attente: M }), sans = CP.html({ groupes, panneau: null });
  assert.equal(avec.includes('data-co-action="ouvrir-ajout"'), false, 'pas de bouton d’ajout');
  assert.match(avec, /<div class="co-attente" role="note"><p><b>Les compagnies de cette unité viennent encore des vols\.<\/b> Importez d’abord votre programme : votre liste se fera sur vos vols\.<\/p><button type="button" class="btn btn-play" data-page="v-programme">Programme des vols →<\/button><\/div>/);
  assert.match(sans, /data-co-action="ouvrir-ajout"/, 'sans attente : le bouton d’ajout');
  assert.equal(sans.includes('co-attente'), false);
  // Le panneau d'une compagnie : le message à la place du nom, des classes, des commandes fixes et de « Retirer » ; sa
  // couleur et « Fermer » restent. Le message n'est qu'une fois à l'écran.
  const pan = CP.html({ groupes, panneau: { genre: 'compagnie', nom: 'NORD' }, compagnie: { nom: 'NORD', classes: ['YC'], fixe: null }, attente: M, teintes: '<i></i>' });
  for (const geste of ['data-co-champ="renommer"', 'data-co-classe', 'data-co-champ="type-cie"', 'data-co-action="retirer"', 'data-co-action="ouvrir-ajout"'])
    assert.equal(pan.includes(geste), false, geste);
  assert.equal((pan.match(/co-attente/g) || []).length, 1, 'une seule fois');
  assert.match(pan, /Sa couleur.*<i><\/i>/s);
  assert.match(pan, /data-co-action="fermer"/);
  // Un panneau d'ajout ouvert avant : il ne s'affiche pas.
  assert.equal(CP.html({ groupes, panneau: { genre: 'ajout', nom: 'X', cabines: ['YC'], mode: 'zero' }, attente: M }).includes('data-co-panneau="ajout"'), false);
});

test('« Comme une autre compagnie » : la compagnie qui a le plus de commandes, à égalité la première dans l’ordre alphabétique', () => {
  const n = { NORD: 2, SUD: 5, EST: 5, OUEST: 1 };
  assert.equal(CP.modeleParDefaut(['NORD', 'SUD', 'EST', 'OUEST'], x => n[x]), 'EST');
  assert.equal(CP.modeleParDefaut(['NORD', 'OUEST'], x => n[x]), 'NORD');
  assert.equal(CP.modeleParDefaut(['ZETA', 'ALPHA'], () => 0), 'ALPHA', 'aucune commande : la première dans l’ordre alphabétique');
  assert.equal(CP.modeleParDefaut([], () => 1), '');
});
