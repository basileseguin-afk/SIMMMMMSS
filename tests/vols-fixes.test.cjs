/* Évolution 27 (c) — le nombre de vols affiché ne compte pas les départs des commandes fixes ; une page qui liste les
 * départs leur garde leur ligne, avec le mot « fixe ». Les fonctions de la page, sans navigateur (la page elle-même :
 * tests/vols-fixes-browser.cjs). Vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compagnies.js');
const VP = require('../vols-page.js');
const SY = require('../synthese-vue.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const H = require('./depart-par-compagnie-fictif.cjs');

const CSV = F.volsDatesCsv(2, '2031-03-03');
const etatDe = s => require('../ateliers.js').valider(s.contenu['ory-ateliers-v1']);

test('les départs fixes d’un programme préparé : ceux des compagnies « Fixe, sans vol » de la liste, et eux seuls', () => {
  const e = etatDe(H.cantine()), vols = C.preparerVols(UI.parseFlights(CSV, { eta: true, spmlParCabine: true, date: true }), e);
  assert.deepEqual([...C.idsDesDepartsFixes(vols, e.compagnies)], ['CANTINE-FIXE']);
  assert.equal(C.idsDesDepartsFixes(vols, null).size, 0, 'sans liste, aucun');
  assert.equal(C.idsDesDepartsFixes(vols, e.compagnies.filter(c => c.nom !== 'CANTINE')).size, 0, 'sans compagnie fixe, aucun');
  // Un retour d'une compagnie fixe n'est pas un départ.
  assert.equal(C.idsDesDepartsFixes([{ id: 'CANTINE-R', cie: 'CANTINE', sens: 'RET' }], e.compagnies).size, 0);
});

test('« Programme des vols » : le compte ne compte que les vols ; le départ fixe garde sa ligne, avec le mot « fixe »', () => {
  const vols = [{ id: 'NO1', cie: 'NORD', sens: 'DEP', std: 600, yc: 10 }, { id: 'SU1', cie: 'SUD', sens: 'DEP', std: 700, yc: 5 },
    { id: 'CANTINE-FIXE', cie: 'CANTINE', sens: 'DEP', std: 690, yc: 80 }, { id: 'NO2', cie: 'NORD', sens: 'RET', sta: 800 }];
  const fixes = new Set(['CANTINE-FIXE']), r = VP.lignes(vols, '', fixes);
  assert.deepEqual([r.total, r.fixes, r.lignes.length], [2, 1, 3]);
  assert.equal(VP.compte(r), '2 départs · 1 départ fixe');
  assert.equal(VP.compte(VP.lignes(vols, 'nord', fixes)), '1 départ sur 2 · 1 départ fixe', 'en cherchant');
  const html = VP.tableau(r);
  assert.match(html, /<th scope="row">CANTINE-FIXE <small class="vp-fixe">fixe<\/small><\/th>/);
  assert.equal((html.match(/vp-fixe/g) || []).length, 1, 'les vols n’ont pas le mot');
  // Un programme qui n'a que des départs fixes : leurs lignes, « 0 départ ».
  const seuls = VP.lignes(vols.filter(v => v.cie === 'CANTINE'), '', fixes);
  assert.equal(VP.compte(seuls), '0 départ · 1 départ fixe');
  assert.match(VP.tableau(seuls), /CANTINE-FIXE/);
  // Sans départ fixe : comme avant.
  const avant = VP.lignes(vols, '');
  assert.deepEqual(VP.lignes(vols, '', new Set()), avant);
  assert.deepEqual([avant.total, VP.compte(avant)], [3, '3 départs']);
  assert.equal(VP.tableau(avant).includes('vp-fixe'), false);
});

test('la Synthèse : les comptes des vols sans les départs fixes ; leurs retards parmi les commandes', () => {
  const classe = (id, cie, vol) => ({ id, cie, cabine: 'YC', vols: [{ id: vol, depart: 600 }] });
  const r = { classes: [classe('NORD/YC', 'NORD', 'NO1'), classe('SUD/YC', 'SUD', 'SU1'), classe('CANTINE/YC', 'CANTINE', 'CANTINE-FIXE')],
    parClasse: { 'NORD/YC': { id: 'NORD/YC', aHeure: true, fin: 500 }, 'SUD/YC': { id: 'SUD/YC', aHeure: false, fin: 650 }, 'CANTINE/YC': { id: 'CANTINE/YC', aHeure: true, fin: 500 } },
    vols: [{ id: 'NO1', cie: 'NORD', aHeure: true, fin: 550 }, { id: 'SU1', cie: 'SUD', aHeure: false, fin: 660, retard: 60 }, { id: 'CANTINE-FIXE', cie: 'CANTINE', aHeure: false, fin: 700, retard: 100 }] };
  const R = require('../moteur/reponses.js');
  const exceptions = [{ type: 'vol-en-retard', id: 'CANTINE-FIXE', cie: 'CANTINE', retard: 100 }, { type: 'vol-en-retard', id: 'SU1', cie: 'SUD', retard: 60 },
    { type: 'commande-en-retard', id: 'SUD/YC', cie: 'SUD', libelle: 'SUD · Économie', retard: 50 }];
  const rep = { comptes: R.comptes(r), exceptions };
  assert.deepEqual(rep.comptes.vols, { suivis: 3, charges: 3, aHeure: 1 }, 'avant : le départ fixe compte');
  const sans = SY.sansDepartsFixes(rep, r, new Set(['CANTINE-FIXE']));
  assert.deepEqual(sans.comptes.vols, { suivis: 2, charges: 2, aHeure: 1 }, 'les vols seuls');
  assert.equal(sans.comptes.sansAvion, 1, 'une commande fixe n’a pas d’avion');
  assert.deepEqual(SY.motsDesComptes(sans.comptes).filter(x => x.sujet === 'vols').map(x => [x.q, x.v]), [['Vols chargés à l’heure', '1 sur 2'], ['Commandes sans avion', '1']]);
  assert.deepEqual(SY.compteRetards(sans.exceptions), { vols: 1, commandes: 2, jamais: 0 }, 'son retard compte parmi les commandes');
  assert.deepEqual(SY.compteRetards(exceptions), { vols: 2, commandes: 1, jamais: 0 }, 'avant');
  assert.equal(SY.motsDeLException(sans.exceptions[0]).nom, 'Départ fixe CANTINE-FIXE', 'sa ligne, avec le mot « fixe »');
  assert.equal(SY.motsDeLException(sans.exceptions[1]).nom, 'Vol SU1');
  assert.equal(rep.exceptions[0].fixe, undefined, 'rien n’est modifié en place');
  // Sans départ fixe : les réponses elles-mêmes.
  assert.equal(SY.sansDepartsFixes(rep, r, new Set()), rep);
  assert.equal(SY.sansDepartsFixes(rep, r, undefined), rep);
});
