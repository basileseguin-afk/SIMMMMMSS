/* Évolution 27 (d) — deux retouches de « Commandes », sans navigateur (la page : tests/commandes-attente-browser.cjs).
 *   1. Retouche 42.1 (g) : le message qui attendait l'import (évolution 27 d) disparaît. Une unité sans liste a
 *      « + Ajouter une compagnie » et, dans le panneau d'une compagnie, chaque geste : le premier fait sa liste, sur ses
 *      réglages. compagnies.js n'a plus ce message.
 *   2. « Comme une autre compagnie » propose d'abord la compagnie qui a le plus de commandes ; à égalité, la première dans
 *      l'ordre alphabétique.
 * Compagnies fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compagnies.js');
const CP = require('../commandes-page.js');

const groupes = CP.groupes({ liste: null, classes: [{ id: 'NORD/YC', cie: 'NORD', cabine: 'YC', vols: [{ id: 'NO1' }] }], avis: [], cheminDe: () => null, libelle: id => id });

test('sans liste, aucun message n’attend l’import : « + Ajouter une compagnie » et chaque geste du panneau sont là', () => {
  assert.equal('ATTENDRE_LE_PROGRAMME' in C, false, 'le message n’existe plus');
  const page = CP.html({ groupes, panneau: null });
  assert.match(page, /data-co-action="ouvrir-ajout"/, 'le bouton d’ajout');
  assert.equal(page.includes('co-attente'), false);
  assert.equal(page.includes('Importez d’abord'), false);
  // Le panneau d'une compagnie : son nom, ses classes, ses commandes, sa couleur, « Retirer » et « Fermer ».
  const pan = CP.html({ groupes, panneau: { genre: 'compagnie', nom: 'NORD' }, compagnie: { nom: 'NORD', classes: ['YC'], fixe: null }, teintes: '<i></i>' });
  for (const geste of ['data-co-champ="renommer"', 'data-co-classe', 'data-co-champ="type-cie"', 'data-co-action="retirer"', 'data-co-action="fermer"'])
    assert.ok(pan.includes(geste), geste);
  assert.match(pan, /Sa couleur.*<i><\/i>/s);
  assert.equal(pan.includes('co-attente'), false);
  // Le panneau d'ajout s'affiche.
  assert.ok(CP.html({ groupes, panneau: { genre: 'ajout', nom: 'X', cabines: ['YC'], mode: 'zero' } }).includes('data-co-panneau="ajout"'));
});

test('« Comme une autre compagnie » : la compagnie qui a le plus de commandes, à égalité la première dans l’ordre alphabétique', () => {
  const n = { NORD: 2, SUD: 5, EST: 5, OUEST: 1 };
  assert.equal(CP.modeleParDefaut(['NORD', 'SUD', 'EST', 'OUEST'], x => n[x]), 'EST');
  assert.equal(CP.modeleParDefaut(['NORD', 'OUEST'], x => n[x]), 'NORD');
  assert.equal(CP.modeleParDefaut(['ZETA', 'ALPHA'], () => 0), 'ALPHA', 'aucune commande : la première dans l’ordre alphabétique');
  assert.equal(CP.modeleParDefaut([], () => 1), '');
});
