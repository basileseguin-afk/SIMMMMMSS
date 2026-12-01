/* Évolution 29 (c), PROMPT 43 — le panneau d'une barre du planning (planning-ensemble.js) : ce qu'il dit d'un lot, sans navigateur.
 * Des lots fictifs écrits à la main : un montage qui attend la cuisine, un lavage qui attend son tour, une équipe qui fait des
 * heures supplémentaires. Aucune donnée réelle. */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../planning-ensemble.js');

const NOMS = { cuisine: 'Cuisine', montage: 'Montage', lavage: 'Lavage' };
const nom = id => NOMS[id] || id;

test('le lot : « De 06:00 à 09:10, 2 personnes »', () => {
  assert.equal(E.motsDuLot({ debut: 360, fin: 550 }, { personnes: 2 }), 'De 06:00 à 09:10, 2 personnes');
  assert.equal(E.motsDuLot({ debut: 360, fin: 390 }, { personnes: 1 }), 'De 06:00 à 06:30, 1 personne');
  // Un lot sans fin finit où il commence.
  assert.equal(E.motsDuLot({ debut: 400 }, { personnes: 3 }), 'De 06:40 à 06:40, 3 personnes');
});

test('les classes d’un lot, dans l’ordre de la légende ; lues dans le résultat, sinon dans le nom de la commande', () => {
  const r = { classes: [{ id: 'NORD/1', cabine: 'BC' }, { id: 'NORD/2', cabine: 'YC' }, { id: 'SUD/1', cabine: 'CREW' }] };
  const cab = E.cabinesDe(r);
  assert.deepEqual(E.cabinesDuLot({ classes: ['NORD/1', 'NORD/2', 'SUD/1', 'NORD/2'] }, cab), ['CREW', 'YC', 'BC']);
  assert.deepEqual(E.cabinesDuLot({ classes: ['EST/PC', 'EST/ZZ'] }, cab), ['PC', 'ZZ']);
  assert.deepEqual(E.cabinesDuLot({}, cab), []);
  assert.deepEqual(E.trierCabines(['SPML', 'AUTRE', 'YC', 'BC', 'YC']), ['YC', 'BC', 'SPML', 'AUTRE']);
});

test('l’attente d’un lot : le service attendu, celui qui finit le dernier pendant l’attente', () => {
  const r = { lots: [
    { service: 'cuisine', classes: ['NORD/1'], debut: 300, fin: 440 },
    { service: 'cuisine', classes: ['NORD/2'], debut: 300, fin: 460 },
    { service: 'magasin', classes: ['NORD/1'], dispo: true, debut: 0, fin: 1000 },
    { service: 'montage', classes: ['NORD/1', 'NORD/2'], debut: 460, fin: 520, attente: 20 }
  ] };
  const l = r.lots[3], x = E.attenteDuLot(l, { service: 'montage' }, r);
  assert.deepEqual(x, { de: 440, a: 460, minutes: 20, service: 'cuisine', lavage: false, materiel: 0 });
  assert.equal(E.motsDeLAttente(x, nom), 'Attend Cuisine 20 min, de 07:20 à 07:40');
  // L'amont a fini avant l'attente : on ne dit pas qui.
  const tot = { lots: [{ service: 'cuisine', classes: ['NORD/1'], debut: 300, fin: 400 }] };
  assert.equal(E.attenteDuLot(l, { service: 'montage' }, tot).service, null);
  assert.equal(E.motsDeLAttente(E.attenteDuLot(l, { service: 'montage' }, tot), nom), 'Attend 20 min, de 07:20 à 07:40');
  // Une part pour son matériel.
  assert.equal(E.motsDeLAttente(E.attenteDuLot({ ...l, attenteMateriel: 5 }, { service: 'montage' }, r), nom),
    'Attend Cuisine 20 min, de 07:20 à 07:40, dont 5 min pour son matériel');
  // Sans attente : rien.
  assert.equal(E.attenteDuLot({ ...l, attente: 0 }, { service: 'montage' }, r), null);
  assert.equal(E.attenteDuLot({ ...l, attente: 0.2 }, { service: 'montage' }, r), null);
});

test('l’attente du lavage d’un vol : son tour, pas un service', () => {
  const x = E.attenteDuLot({ retourVol: 'V1', classes: [], debut: 900, fin: 930, attente: 15 }, { service: 'lavage' }, { lots: [] });
  assert.deepEqual(x, { de: 885, a: 900, minutes: 15, service: null, lavage: true, materiel: 0 });
  assert.equal(E.motsDeLAttente(x, nom), 'Le retour attend 15 min avant son lavage, de 14:45 à 15:00');
});

test('les heures supplémentaires : après la fin de la présence, en personnes × heures', () => {
  const x = E.heuresSupDe({ heuresSup: 40, debutPoste: 360, presence: 480, personnes: 2 });
  assert.deepEqual(x, { de: 840, a: 880, minutes: 40, personnes: 2, total: 80 });
  assert.equal(E.motsDesSup(x), 'De 14:00 à 14:40, 2 personnes : 1 h 20 (personnes × heures)');
  // Le total du résultat l'emporte quand il est donné.
  assert.equal(E.heuresSupDe({ heuresSup: 30, debutPoste: 360, presence: 480, personnes: 3, heuresSupPersonnes: 75 }).total, 75);
  // Sans heure sup, ou sans poste : rien, et une phrase.
  assert.equal(E.heuresSupDe({ heuresSup: 0, debutPoste: 360, presence: 480, personnes: 2 }), null);
  assert.equal(E.heuresSupDe({ heuresSup: 40, personnes: 2 }), null);
  assert.equal(E.motsDesSup(null), 'Aucune heure supplémentaire.');
});
