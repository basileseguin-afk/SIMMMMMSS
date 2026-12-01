/* Évolution 28 (c) — « Part en camion » est un seul réglage : la liste des compagnies que le handling ne charge pas
 * (`sansChargement`, évolution 21 e). Décochée, la compagnie « Fixe, sans vol » y est ; le champ `camion` de la liste des
 * compagnies ne s'écrit plus ; une sauvegarde d'avant qui le porte (`camion: false`) est lue en y mettant la compagnie, et
 * ne le garde pas. Le calcul lit `sansChargement` (compagnies.js, `departsFixes`). Cochée ou décochée, le résultat d'une
 * compagnie fixe est celui de la base (f61e58e), octet pour octet. Unité, vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../ateliers.js');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const H = require('./depart-par-compagnie-fictif.cjs');

const CSV = F.volsDatesCsv(2, '2031-03-03');
/** Les empreintes de la période rejouée à la base (f61e58e), « Part en camion » décochée (`camion: false`, le format d'alors). */
const F61E58E = {
  sansCamion: 'd95c1224e3c08d277230d2cc0b15cd9480deea2f02b09209380dfe3cc1d1d794',
  sansCamion24h: '1eb723b4493400d520de96372b434c7e1dbe78be027cc4df4411920019e6827b',
  niCamionNiPlonge: '2d65a2bc3bdbcf15ea8525d78ae3da4328fb5629c74f65418942eccea789d63b'
};
const json = x => JSON.parse(JSON.stringify(x));
const etatDe = s => A.valider(s.contenu['ory-ateliers-v1']);
/** CANTINE, « Part en camion » décochée au format d'après : dans `sansChargement`. */
const neuf = (o, f) => H.cantine(o, st => { st.sansChargement = ['CANTINE']; if (f) f(st); });
const vols = () => UI.parseFlights(CSV, { eta: true, spmlParCabine: true, date: true });

test('décocher « Part en camion » met la compagnie dans `sansChargement` ; la recocher l’en sort ; le champ `camion` ne s’écrit plus', () => {
  const e0 = etatDe(H.cantine()), e1 = G.reglerDepart(e0, [], 'CANTINE', { camion: false });
  assert.deepEqual(e1.sansChargement, ['CANTINE']);
  assert.equal('camion' in e1.compagnies.find(c => c.nom === 'CANTINE'), false);
  // L'état validé la garde, même si le handling de l'unité fictive charge toutes les compagnies (sa liste est vide).
  assert.deepEqual(e0.ateliers.find(a => a.id === 'h').compagnies || [], [], 'le handling charge toutes les compagnies');
  assert.deepEqual(A.valider(json(e1)).sansChargement, ['CANTINE']);
  assert.equal(A.valider(json(G.reglerDepart(e1, [], 'CANTINE', { camion: true }))).sansChargement, undefined);
  // Une compagnie avec des vols que le handling charge n'y entre pas (évolution 21 e, comme avant).
  assert.equal(A.valider({ ...json(e0), sansChargement: ['NORD'] }).sansChargement, undefined);
});

test('une sauvegarde d’avant (`camion: false`) : la compagnie va dans `sansChargement`, l’export ne porte plus le champ', () => {
  const lu = etatDe(H.cantine({ camion: false }));
  assert.deepEqual(lu.sansChargement, ['CANTINE']);
  assert.deepEqual(Object.keys(lu.compagnies.find(c => c.nom === 'CANTINE')), ['nom', 'classes', 'fixe'], 'plus de champ `camion`');
  assert.equal(JSON.stringify(A.valider(json(lu))).includes('"camion"'), false, 'l’export (l’état validé) ne le porte pas');
  assert.deepEqual(A.valider(json(lu)), lu, 'l’aller-retour');
  // Une valeur fausse refuse toujours la liste, en disant quoi corriger.
  assert.throws(() => C.lire([{ nom: 'CANTINE', classes: ['YC'], fixe: {}, camion: 'non' }]), /« Part en camion » est cochée ou non/);
});

test('une compagnie déjà dans `sansChargement`, déclarée « Fixe, sans vol » : sa case est décochée d’emblée', () => {
  // NORD, qu'aucun handling ne charge, et c'est voulu : le handling ne charge que SUD, EST et OUEST.
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a => a.id === 'h').compagnies = ['SUD', 'EST', 'OUEST']; st.sansChargement = ['NORD'];
  const e0 = etatDe(s);
  assert.deepEqual(e0.sansChargement, ['NORD']);
  const e1 = A.valider(json(G.typeDeCommandes(e0, [], 'NORD', true)));
  assert.deepEqual([e1.compagnies.find(c => c.nom === 'NORD').fixe, e1.sansChargement], [{}, ['NORD']], 'fixe, et toujours sans chargement : « Part en camion » décochée');
  const depart = C.preparerVols(vols(), G.reglerFixe(e1, [], 'NORD', 'YC', { quantite: 10 })).find(v => v.cie === 'NORD' && v.sens === 'DEP');
  assert.equal(depart.camion, false, 'ses départs fixes ne partent pas en camion');
});

test('repassée « Avec des vols » : elle quitte `sansChargement` si un handling la charge, comme à la relecture ; sinon elle y reste', () => {
  const e1 = G.reglerDepart(etatDe(H.cantine()), [], 'CANTINE', { camion: false });
  const vols = G.typeDeCommandes(e1, [], 'CANTINE', false);
  assert.equal(vols.sansChargement, undefined, 'le handling de l’unité fictive charge toutes les compagnies');
  assert.equal(A.valider(json(e1)).sansChargement[0], 'CANTINE');
  assert.equal(A.valider(json(vols)).sansChargement, undefined, 'la relecture dit la même chose');
  assert.deepEqual(G.typeDeCommandes(vols, [], 'CANTINE', true).sansChargement, undefined, 'de nouveau fixe : « Part en camion » cochée');
  // Un handling qui ne la charge pas : elle reste, ses vols sans chargement (évolution 21 e).
  const seul = { ...e1, ateliers: e1.ateliers.map(a => (a.type === 'handling' ? { ...a, compagnies: ['NORD'] } : a)) };
  assert.deepEqual(G.typeDeCommandes(seul, [], 'CANTINE', false).sansChargement, ['CANTINE']);
  assert.deepEqual(A.valider(json(G.typeDeCommandes(seul, [], 'CANTINE', false))).sansChargement, ['CANTINE'], 'la relecture la garde aussi');
});

test('le calcul lit `sansChargement`, pas le champ `camion` de la liste', () => {
  const e = etatDe(H.cantine()), cantine = l => l.filter(v => v.cie === 'CANTINE');
  const avec = C.preparerVols(vols(), { ...e, sansChargement: ['CANTINE'] });
  assert.deepEqual(cantine(avec).map(v => v.camion), [false, false], '`sansChargement` : ses départs ne partent pas en camion');
  const champ = C.preparerVols(vols(), { ...e, compagnies: e.compagnies.map(c => (c.nom === 'CANTINE' ? { ...c, camion: false } : c)) });
  assert.deepEqual(cantine(champ).map(v => 'camion' in v), [false, false], 'le champ `camion` d’une liste n’est pas lu par la préparation');
});

test('cochée ou décochée, le résultat d’une compagnie fixe est celui de la base, octet pour octet', async () => {
  for (const [nom, s] of [['sansCamion', neuf()], ['sansCamion24h', neuf({}, H.en24h)], ['niCamionNiPlonge', neuf({ plonge: false })],
    ['sansCamion', H.cantine({ camion: false })], ['sansCamion24h', H.cantine({ camion: false }, H.en24h)]])
    assert.equal(H.empreinte((await H.periode(s, CSV)).texte), F61E58E[nom], nom);
  // Cochée : tests/commande-fixe-camion-plonge.test.cjs (le résultat de d5d2883, que f61e58e garde).
});
