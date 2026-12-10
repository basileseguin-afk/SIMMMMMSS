/* Évolution 42 (PROMPT 54) — la chaîne manuelle dans le classeur des équipes de la version 1. Le module commun
 * (mots/echanges.js, copie de echanges.js gelé avec la version 2) l'écrit et la relit comme une équipe qui prépare ;
 * chaine-manuelle.js, autour de lui, écrit « chaîne manuelle » et son minimum pour tourner (colonne « Effectif mini
 * robot »), et les relit. Exporté puis relu, le classeur rend la même équipe ; sans chaîne, il est celui d'avant.
 * Compagnies, équipes et quantités fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../ateliers.js');
const T = require('../tableur.js');
require('../classeurs-anciens.js').envelopper(T);       // la lecture des classeurs, comme dans la page de la version 1
const E = require('../mots/echanges.js');
const CM = require('../chaine-manuelle.js');

const CTX = { services: [{ id: 'prepa', nom: 'PRÉPA' }, { id: 'cuisine', nom: 'CUISINE' }], programme: [], classes: [] };
const equipe = (id, p) => ({ id, nom: id.toUpperCase(), service: 'prepa', type: 'manuel', debut: '08:00', jour: 0, personnes: 4, pauses: [], lots: [['NORD/YC']],
  regime: { actif: true }, ...p });
const etatDe = ateliers => ({ ...A.valider({ schema: 'ory-ateliers', version: 1, ateliers }), parcours: [] });
const parFichier = async feuilles => T.lireClasseur(T.ecrireClasseur(feuilles));
/** Ce que fait la page : exporter (ateliers.js `exporter`), puis relire (`importer`), par un vrai fichier. */
const exporter = etat => CM.classeurAvecChaines(E.ateliersVersClasseur(etat, CTX), etat.ateliers);
async function relire(feuilles, etat) {
  const lu = CM.lireChaines(await parFichier(feuilles));
  const r = E.classeurVersAteliers(lu.feuilles, etat, CTX);
  CM.poserChaines(r.etat.ateliers, lu);
  return A.valider(r.etat).ateliers;
}
const ligneDe = (feuilles, id) => { const f = T.feuille(feuilles, 'Équipes'), [tete] = f.lignes; const l = f.lignes.find(x => x[tete.indexOf('Identifiant')] === id); return c => l[tete.indexOf(c)]; };

test('exporté puis relu : la même chaîne, avec ses deux bornes ; la même équipe qui prépare à côté', async () => {
  const etat = etatDe([equipe('ch', { tapis: true, personnesMin: 3, personnesMax: 6 }), equipe('eq', { personnesMax: 5 }), equipe('rb', { type: 'robot', personnesMin: 2, debit: 300 })]);
  const f = exporter(etat);
  const ch = ligneDe(f, 'ch'), eq = ligneDe(f, 'eq'), rb = ligneDe(f, 'rb');
  assert.deepEqual(['Type', 'Effectif mini robot', 'Postes de travail'].map(ch), ['chaîne manuelle', 3, 6]);
  assert.deepEqual(['Type', 'Effectif mini robot', 'Postes de travail'].map(eq), ['manuel', null, 5]);
  assert.deepEqual(['Type', 'Effectif mini robot'].map(rb), ['robot', 2]);
  assert.ok(T.feuille(f, 'Lisez-moi').lignes.some(l => /^\s*Chaîne manuelle : une équipe qui prépare/.test(l[0])));
  assert.equal(JSON.stringify(f).includes('tapis'), false, 'la marque ne s’écrit pas');
  // Relu sur une page où elle n'est plus une chaîne : le classeur la rend.
  const sur = etatDe([equipe('ch'), equipe('eq'), equipe('rb', { type: 'robot', personnesMin: 1, debit: 300 })]);
  assert.deepEqual(await relire(f, sur), etat.ateliers);
});

test('une chaîne sans minimum : la case reste vide, et relue elle reste à saisir', async () => {
  const etat = etatDe([equipe('ch', { tapis: true })]);
  const f = exporter(etat);
  assert.deepEqual(['Type', 'Effectif mini robot'].map(ligneDe(f, 'ch')), ['chaîne manuelle', null]);
  const [lu] = await relire(f, etat);
  assert.deepEqual([lu.tapis, 'personnesMin' in lu], [true, false]);
});

test('écrite à la main : « Chaîne manuelle », en majuscules ou sans accent, se lit ; un minimum faux refuse le classeur', async () => {
  const etat = etatDe([equipe('ch')]);
  const f = await parFichier(E.ateliersVersClasseur(etat, CTX)), eq = T.feuille(f, 'Équipes'), [tete] = eq.lignes;
  const ecrire = (type, min) => f.map(x => (x !== eq ? x : { ...x, lignes: x.lignes.map((l, i) => (i === 1 ? Object.assign(l.slice(), { [tete.indexOf('Type')]: type, [tete.indexOf('Effectif mini robot')]: min }) : l)) }));
  for (const type of ['Chaîne manuelle', 'CHAINE MANUELLE', 'chaine manuelle']) {
    const [lu] = await relire(ecrire(type, 2), etat);
    assert.deepEqual([lu.type, lu.tapis, lu.personnesMin], ['manuel', true, 2], type);
  }
  for (const min of [-1, 1.5, 'deux']) assert.throws(() => CM.lireChaines(ecrire('chaîne manuelle', min)),
    /^Error: Équipes, ligne 2 : le minimum pour tourner d’une chaîne manuelle \(« Effectif mini robot »\) est un nombre entier de personnes, ou vide \(à saisir\)/);
  // « manuel » : une équipe qui prépare, même sur une chaîne de la page (le classeur dit son genre).
  const [manuel] = await relire(ecrire('manuel', null), etatDe([equipe('ch', { tapis: true, personnesMin: 2 })]));
  assert.deepEqual(['tapis' in manuel, 'personnesMin' in manuel], [false, false]);
});

test('sans chaîne : le classeur d’avant, octet pour octet, et sa lecture d’avant', async () => {
  const etat = etatDe([equipe('eq', { personnesMax: 5 }), equipe('rb', { type: 'robot', personnesMin: 2, debit: 300 })]);
  const avant = E.ateliersVersClasseur(etat, CTX);
  assert.equal(CM.classeurAvecChaines(avant, etat.ateliers), avant);
  const fichier = await parFichier(avant), lu = CM.lireChaines(fichier);
  assert.deepEqual([lu.feuilles === fichier, lu.chaines], [true, []]);
  assert.deepEqual(await relire(avant, etat), A.valider(E.classeurVersAteliers(fichier, etat, CTX).etat).ateliers);
});

test('le code d’avant (le module commun seul, sans chaine-manuelle.js) refuse un classeur qui porte une chaîne', async () => {
  const etat = etatDe([equipe('ch', { tapis: true, personnesMin: 3 })]);
  const f = await parFichier(exporter(etat));
  assert.throws(() => E.classeurVersAteliers(f, etat, CTX), /Équipes, ligne 2 : type inconnu « chaîne manuelle » \(manuel, robot, plonge, mise à disposition, handling ou hors tunnel\)/);
});
