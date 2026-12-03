/* Évolution 32 (g) — le regroupement des livraisons d'un export, à un seul endroit : moteur/import-flights.js
 * (`livraisonsDe`, ses règles 1 à 3) ; vols-enregistres.js s'en sert, sa copie est retirée. Preuve : sur l'export fictif
 * réaliste (tests/export-fictif.cjs) et les exports fictifs des tests, l'entrée enregistrée est la même, octet pour octet,
 * qu'avant (ses empreintes, relevées avec la copie, avant son retrait), et le calcul aussi : les vols relus, et la
 * période jouée sur l'unité fictive de l'évolution 17. Tout est inventé. */
const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../vols-enregistres.js');
const W = require('../moteur/import-flights.js');
const C = require('../moteur/calage-periode.js');
const CO = require('../compagnies.js');
const PE = require('../moteur/periode.js');
const X = require('./export-fictif.cjs');
const F = require('./calage-17-fictif.cjs');

const LE = '2031-03-12T08:40:00.000Z';
const E = x => C.empreinte(JSON.stringify(x));
// L'export fictif de tests/vols-enregistres.test.cjs : la première ligne compte, des cases vides, une date et une heure
// d'Excel, des types en minuscules, une livraison numérotée en nombre.
const L = (date, liv, vol, icao, etd, statut, type, qte) => [date, liv, vol, icao, etd, statut, type, qte, 'Plateau', '12.77', '456.33', 'remarque fictive'];
const PETIT = [X.TETE,
  L('02/03/2031', 'L1', 'NR 101', 'NRD', '08:15', 'Delivered', 'ECONOMY', 20), L('02/03/2031', 'L1', 'NR 101', 'NRD', '07:40', 'Delivered', 'economy', 21),
  L('', 'L1', 'NR 102', 'NRD', '', 'Delivered', 'BUSINESS', ''), L('02/03/2031', 'L1', 'NR 101', 'NRD', '09:00', 'Delivered', 'BUSINESS', 4),
  L('', 'L2', 'SU 200', 'SDX', '12:00', 'Delivered', 'ECONOMY', 90), L('02/03/2031', 'L2', 'SU 200', 'SDX', '12:00', 'Delivered', 'CREW', 4),
  L(47909, 'L3', 'SU 200', 'SDX', 0.75, 'Delivered', 'PREMIUM', 12), L('02/03/2031', 'L4', 'NR 300', 'NRD', '10:00', 'Cancelled', 'ECONOMY', 50),
  L('02/03/2031', 'L5', 'RESERVE NR', 'NRD', '', 'Delivered', 'ECONOMY', 5), L('02/03/2031', 'L6', 'PROD QUOTIDIENNE', 'ESQ', '', 'Delivered', 'ARTICLE DU JOUR', 40),
  L('02/03/2031', 'L7', 'ES 500 CREW', 'ESQ', '06:00', 'Delivered', 'PNC', 5), L('02/03/2031', 'L8', 'OU 700', 'OUX', '15:30', 'Delivered', 'INCONNU', 9),
  L('03/03/2031', 12345, 'OU 700', 'OUX', '15:30:59', 'Delivered', ' eco   spml ', 2), L('03/03/2031', 12345, 'OU 700', 'OUX', '15:30', 'Delivered', 'ECONOMY', 70)];
const REGLES = [undefined,
  { compagnies: { NRD: 'NORD', SDX: 'SUD' } },
  { icaoExclus: ['OUX'], statutsExclus: [] },
  { compagnies: { ESQ: 'EST' }, flightNoExclus: ['NR 300'], fictifs: [{ flightNo: 'PROD QUOTIDIENNE', compagnie: 'EST', volId: 'EST-JOUR', heure: '11:00', types: ['ARTICLE DU JOUR'] }] },
  { types: { ECONOMY: 'YC', BUSINESS: 'ignoré', INCONNU: 'PC', 'ECO SPML': 'SPML YC', PNC: 'CREW', CREW: 'CREW', PREMIUM: 'PC' }, motReserve: 'RESERVE' }];

/**
 * Les empreintes relevées avec la copie de vols-enregistres.js (avant son retrait) : pour chaque export, l'entrée
 * enregistrée (son texte) et, pour chaque jeu de règles, les vols relus.
 */
const AVANT = {
  petit: { entree: '73ea062e', vols: ['3aa58814', 'f240fe0d', '2a287b77', 'ad4d8e2e', 'aa2962ca'] },
  mois: { entree: '77cd9c0b', vols: ['eca242f5', '88228eb2', '72f29372', '06b2b8da', '31df3439'] },
  troisMois: { entree: '4a14f2ae', vols: ['32261f6d', '54590159', 'b4f41fa5', 'a27f7b51', '9613c9fd'] },
  court: { entree: '69726fbb', vols: ['bd89fa6c', 'd3c8c409', 'c91b5def', '3020d456', 'a76d0348'] }
};
/** L'empreinte des jours de travail de la première semaine de l'export réaliste, jouée sur l'unité fictive (relevée avant). */
const CALCUL = '2d35107b';
const EXPORTS = { petit: () => PETIT, mois: () => X.lignes(), troisMois: () => X.lignes({ mois: 3 }), court: () => X.lignes({ mois: 1, parMois: 3000, debut: '2026-09-28', graine: 3 }) };

test('moteur/import-flights.js regroupe les livraisons ; vols-enregistres.js s’en sert, sans copie', () => {
  const src = require('node:fs').readFileSync(require.resolve('../vols-enregistres.js'), 'utf8');
  assert.equal(typeof W.livraisonsDe, 'function');
  assert.doesNotMatch(src, /function lireQte|const typeDe|parNo\.set|qtes\.set/, 'plus de regroupement recopié');
  assert.match(src, /\.livraisonsDe\(/);
  // Ce que le regroupement rend : les livraisons dans l'ordre de leur première ligne, la première valeur de chaque champ.
  const rapport = { lignes: 0 }, l = W.livraisonsDe(PETIT, rapport);
  assert.equal(rapport.lignes, PETIT.length - 1);
  assert.deepEqual(l.map(x => [x.no, x.date, x.vol, x.etd, [...x.qtes]]).slice(0, 3), [
    ['L1', '2031-03-02', 'NR 101', 460, [['ECONOMY', 20], ['BUSINESS', 4]]],
    ['L2', '2031-03-02', 'SU 200', 720, [['ECONOMY', 90], ['CREW', 4]]],
    ['L3', '2031-03-02', 'SU 200', 1080, [['PREMIUM', 12]]]]);
});

test('preuve : les mêmes entrées enregistrées, octet pour octet, et les mêmes vols relus, sur chaque export fictif', () => {
  for (const [nom, lignes] of Object.entries(EXPORTS)) {
    const e = V.deLExport(lignes(), { fichier: nom + '.xlsx', importeLe: LE });
    assert.equal(E(V.texteDeLEntree(e)), AVANT[nom].entree, nom + ' : l’entrée');
    REGLES.forEach((r, i) => assert.equal(E(V.programme(e, { regles: W.reglesCompletes(r) })), AVANT[nom].vols[i], nom + ', règles ' + i + ' : les vols relus'));
  }
});

test('preuve : le même calcul, une semaine de l’export réaliste jouée sur l’unité fictive', () => {
  const e = V.deLExport(EXPORTS.mois(), { fichier: 'mois.xlsx', importeLe: LE });
  const vols = V.programme(e, { regles: W.reglesCompletes() }).filter(v => v.date <= '2031-03-07');
  assert.equal(vols.length, 183);
  const pret = CO.preparerSauvegarde(F.sauvegarde(), vols), bilan = PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {}).bilan;
  assert.equal(E(bilan.joursTravail), CALCUL);
});
