/* Évolution 55 (f) — des repas du fichier ne disparaissent plus en silence.
 *
 * Un vol importé porte des repas d'une classe que sa compagnie n'a pas cochée : ils sortent du calcul.
 * 1. `classesNonCochees` (compagnies.js) les compte par compagnie : la classe, ses repas, ses vols au départ.
 * 2. Pas pour : un retour, une compagnie aux commandes fixes, un vol fictif de l'import, une classe retirée ou dite
 *    voulue (`exclues`), ni des repas spéciaux réunis à leur cabine par les règles d'import ; sans liste, rien.
 * 3. Un geste sur la liste (`aligner`, avec l'état d'avant) ne range plus une classe jamais cochée parmi les retirées ;
 *    une classe que le geste ôte de la liste, si. Le calcul n'en dépend pas.
 * Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const W = require('../moteur/import-flights.js');
const UI = require('../ui-model.js');
const K = require('../controles-constats.js');

const lire = csv => UI.parseFlights(csv, { eta: true, spmlParCabine: true, date: true });
const TETE_CSV = 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n';
const VOLS = () => lire(TETE_CSV + [
  '2031-03-03,ES301,EST,PETIT,DEP,06:50,,15,0,150,4,0',
  '2031-03-03,ES303,EST,PETIT,DEP,08:05,,0,0,148,4,12',
  '2031-03-03,ES305,EST,PETIT,DEP,11:30,,15,0,152,4,8',
  '2031-03-03,ES300,EST,PETIT,RET,,07:55,40,0,150,0,9',
  '2031-03-03,NO101,NORD,GROS,DEP,06:10,,24,30,180,10,8',
  '2031-03-03,ZE901,ZEN,PETIT,DEP,09:00,,10,0,60,2,0'].join('\n') + '\n');
const ETAT = (o = {}) => ({ exclues: [], ajoutees: [], ateliers: [], compagnies: [
  { nom: 'EST', classes: ['YC', 'CREW'] }, { nom: 'NORD', classes: ['BC', 'PC', 'YC', 'CREW', 'SPML'] },
  { nom: 'ZEN', classes: ['YC'], fixe: {} }], ...o });

test('(1) par compagnie : la classe, ses repas et ses vols au départ', () => {
  assert.deepEqual(C.classesNonCochees(ETAT(), VOLS()), [{ cie: 'EST', repas: 50, vols: 3,
    classes: [{ cabine: 'BC', repas: 30, vols: 2 }, { cabine: 'SPML', repas: 20, vols: 2 }] }]);
});

test('(2) ni retour, ni compagnie fixe, ni vol fictif, ni classe retirée ou voulue ; sans liste, rien', () => {
  // Le retour ES300 et la compagnie fixe ZEN ne comptent pas (vu au test 1) ; un vol fictif de l'import non plus.
  assert.deepEqual(C.classesNonCochees(ETAT(), VOLS(), { ignores: ['ES305'] })[0].classes, [{ cabine: 'BC', repas: 15, vols: 1 }, { cabine: 'SPML', repas: 12, vols: 1 }]);
  // Une classe retirée (ou dite voulue) est dans `exclues` : elle n'est plus dite.
  assert.deepEqual(C.classesNonCochees(ETAT({ exclues: ['EST/SPML'] }), VOLS())[0].classes, [{ cabine: 'BC', repas: 30, vols: 2 }]);
  assert.deepEqual(C.classesNonCochees(ETAT({ exclues: ['EST/SPML', 'EST/BC'] }), VOLS()), []);
  assert.deepEqual(C.classesNonCochees({ ...ETAT(), compagnies: undefined }, VOLS()), [], 'sans liste, rien');
});

test('(2 bis) des repas spéciaux réunis à leur cabine par les règles d’import : comptés dans la cabine, pas de point', () => {
  const tete = ['Date', 'Delivery No', 'Flight No', 'ICAO', 'ETD', 'Statut', 'Guest type', 'Guest qty'];
  const lignes = [tete, ['03/03/2031', 'L1', 'ES 301', 'EST', '06:50', 'Delivered', 'ECONOMY', 90], ['03/03/2031', 'L1', 'ES 301', 'EST', '06:50', 'Delivered', 'ECO SPML', 6]];
  const vols = regles => lire(W.versCsv(W.convertir(lignes, regles, { fichier: 'export-fictif.xlsx' }).vols));
  const seule = { exclues: [], compagnies: [{ nom: 'EST', classes: ['YC', 'CREW'] }] };
  assert.deepEqual(C.classesNonCochees(seule, vols()).map(x => x.classes), [[{ cabine: 'SPML', repas: 6, vols: 1 }]], 'aux règles par défaut : des repas spéciaux');
  const reunis = W.reglesCompletes({ types: { ...W.REGLES_DEFAUT.types, 'ECO SPML': 'YC' } });
  assert.equal(vols(reunis)[0].yc, 96, 'réunis à leur cabine : comptés en Économie');
  assert.deepEqual(C.classesNonCochees(seule, vols(reunis)), [], 'pas de point');
});

test('(3) un geste sur la liste ne range plus une classe jamais cochée parmi les retirées', () => {
  const ids = C.idsDuProgramme(VOLS()), avant = ETAT();
  // Cocher une classe d'une autre compagnie : EST/BC et EST/SPML, jamais cochées, ne deviennent pas des retirées.
  const coche = G.aligner(G.classe(avant, null, 'NORD', 'PC', true), ids, avant);
  assert.deepEqual(coche.exclues, []);
  // Ôter une classe de la liste : elle, si.
  const ote = G.aligner(G.classe(avant, null, 'EST', 'YC', false), ids, avant);
  assert.deepEqual(ote.exclues, ['EST/YC']);
  // Une retirée d'avant reste retirée tant qu'elle n'est pas recochée.
  assert.deepEqual(G.aligner(G.classe({ ...avant, exclues: ['EST/SPML'] }, null, 'NORD', 'PC', true), ids, { ...avant, exclues: ['EST/SPML'] }).exclues, ['EST/SPML']);
  // Le calcul lit les mêmes commandes : celles que la liste ne coche pas sont retirées de toute façon.
  assert.deepEqual(new Set(C.etatEffectif(coche, ids).exclues), new Set(C.etatEffectif(G.aligner(G.classe(avant, null, 'NORD', 'PC', true), ids), ids).exclues));
  // Sans l'état d'avant : la règle d'avant (toutes les classes du programme hors de la liste, la compagnie fixe comprise).
  assert.deepEqual(G.aligner(G.classe(avant, null, 'NORD', 'PC', true), ids).exclues, ['EST/BC', 'EST/SPML', 'ZEN/BC', 'ZEN/CREW']);
});

test('(4) le constat de « Contrôles » : nommé quand il tient en moins de douze mots, sinon il compte les repas', () => {
  const s = K.SORTES['non-cochee'];
  assert.equal(s.un('EST', { titre: 'EST : 30 repas Business ne comptent pas (2 vols)', repas: 30 }), 'EST : 30 repas Business ne comptent pas (2 vols).');
  assert.equal(s.un('EST', { titre: 'EST : 30 repas Business et 20 repas spéciaux ne comptent pas (3 vols)', repas: 50 }),
    'EST : 50 repas hors des classes cochées ne comptent pas.');
  assert.equal(s.compte(2), '2 compagnies ont des repas hors des classes cochées.');
  assert.ok(K.nMots(s.un('UNE COMPAGNIE', { titre: '', repas: 1000 })) <= K.MOTS_DU_CONSTAT);
});
