/* Évolution 52 (PROMPT 61) — l'heure où les repas doivent être prêts.
 *
 * (a) Le délai des Réglages vaut pour tous les vols, jusqu'à 12 heures : avec un handling 24 h/24, l'échéance d'un vol
 *     d'une compagnie chargée est la plus tôt de deux heures, celle de sa tournée (`besoin24h`) et le départ moins le
 *     délai ; le handling garde ses heures de tournée. Un délai long donne une échéance la nuit, ou la veille : les
 *     équipes de J-1 et celles de J la voient.
 *
 * Une unité fictive : un handling 24 h/24 qui charge deux compagnies, NORD et SUD ; EST, une troisième, n'est pas
 * chargée. Vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');

const h = s => P.minutes(s);
const dep = (id, cie, std, p) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc: 100, ...p });
const BAREME = { prepa: { '*/YC': 10 } };
const lots = vols => [...new Set(vols.map(v => v.cie + '/YC'))].map(id => [id]);
/** Une prépa nombreuse, à J-1 par défaut : les commandes sont prêtes tôt, sauf mention contraire. */
const prepa = (vols, p) => ({ id: 'pr', nom: 'Prépa', service: 'prepa', type: 'manuel', debut: '14:00', jour: -1, personnes: 10, pauses: [],
  lots: lots(vols), regime: { actif: false }, ...p });
/** Le handling 24 h/24 : il charge NORD et SUD, pas EST. */
const handling = p => ({ id: 'ha', nom: 'Handling', service: 'handling', type: 'handling', debut: '00:00', jour: 0, personnes: 0, pauses: [], lots: [],
  regime: { actif: false }, durees: { '*': 20 }, allers: { '*': 10 }, retours: { '*': 10 }, simultanes: 5, avance: 180, handling24h: true,
  compagnies: ['NORD', 'SUD'], ...p });
const jouer = (vols, o = {}) => P.simuler({ vols, liaisons: [{ from: 'prepa', to: 'handling' }], bareme: BAREME, rendement: 1,
  ateliers: [o.prepa || prepa(vols), o.handling || handling()], sansChargement: ['EST'], ...(o.args || {}) });
const VOLS = [dep('NO1', 'NORD', '10:00'), dep('SU1', 'SUD', '12:00'), dep('ES1', 'EST', '11:00')];
const tournees = r => JSON.stringify((r.ateliers.find(a => a.id === 'ha').tournees || []).map(t => ({ depart: t.depart, retour: t.retour, charges: t.charges })));
const volsDuHandling = r => JSON.stringify(r.vols.map(v => ({ id: v.id, debut: v.debut, fin: v.fin, limite: v.limite, echeance: v.echeanceCommandes })));

test('(a) à 45 min, l’échéance d’un vol chargé reste celle de sa tournée quand elle est plus tôt', () => {
  const r = jouer(VOLS, { args: { delaiChargement: 45 } });
  assert.equal(r.ok, true, JSON.stringify(r.anomalies));
  // départ − marge (60) − chargement (20) − aller (10) : 08:30, plus tôt que 10:00 − 45 min.
  assert.equal(r.parClasse['NORD/YC'].echeance, h('08:30'));
  assert.equal(r.parClasse['SUD/YC'].echeance, h('10:30'));
  // EST, que le handling ne charge pas : le départ moins le délai, comme avant.
  assert.equal(r.parClasse['EST/YC'].echeance, h('10:15'));
});

test('(a) test 1 : à 300 min, l’échéance d’un vol chargé devient « départ − 300 » ; les tournées du handling ne changent pas', () => {
  const a45 = jouer(VOLS, { args: { delaiChargement: 45 } }), a300 = jouer(VOLS, { args: { delaiChargement: 300 } });
  assert.equal(a300.ok, true, JSON.stringify(a300.anomalies));
  // La tournée demandait 08:30 et 10:30 : le délai demande plus tôt.
  assert.equal(a300.parClasse['NORD/YC'].echeance, h('05:00'));
  assert.equal(a300.parClasse['SUD/YC'].echeance, h('07:00'));
  assert.equal(a300.parClasse['EST/YC'].echeance, h('06:00'));
  // Le handling garde ses heures : ses tournées, ses chargements, ses limites et l'échéance qu'il demande.
  assert.equal(tournees(a300), tournees(a45), 'les tournées');
  assert.equal(volsDuHandling(a300), volsDuHandling(a45), 'les vols au handling');
  assert.equal(a300.vols.find(v => v.id === 'NO1').echeanceCommandes, h('08:30'), 'l’échéance que demande la tournée');
  // Les commandes, faites la veille, sont prêtes à temps.
  for (const id of ['NORD/YC', 'SUD/YC', 'EST/YC']) assert.equal(a300.parClasse[id].aHeure, true, id);
});

test('(a) quand la tournée demande moins que le délai, le délai l’emporte ; quand elle demande plus, elle', () => {
  // Une marge de 0 et un chargement court : la tournée demande 09:40 (départ − 20), plus tard que 10:00 − 45 min.
  const court = handling({ margeDepart: 0, durees: { '*': 10 }, allers: { '*': 10 } });
  const r = jouer([dep('NO1', 'NORD', '10:00')], { handling: court, args: { delaiChargement: 45 } });
  assert.equal(r.vols.find(v => v.id === 'NO1').echeanceCommandes, h('09:40'), 'la tournée');
  assert.equal(r.parClasse['NORD/YC'].echeance, h('09:15'), 'le délai : 10:00 − 45 min');
  // Une marge longue : la tournée demande plus tôt que le délai.
  const long = jouer([dep('NO1', 'NORD', '10:00')], { handling: handling({ margeDepart: 120 }), args: { delaiChargement: 45 } });
  assert.equal(long.parClasse['NORD/YC'].echeance, h('07:30'), 'la tournée : 10:00 − 120 − 20 − 10');
});

test('(a) test 2 : un vol NORD à 06:00, avec 300 min, a son échéance à 01:00 ; une équipe de J-1 le prépare à temps', () => {
  const vols = [dep('NO6', 'NORD', '06:00')];
  // L'équipe de J-1 : de 14:00 à 22:00 la veille.
  const r = jouer(vols, { prepa: prepa(vols, { personnes: 2, regime: { actif: true, presence: 480 } }), args: { delaiChargement: 300 } });
  assert.equal(r.ok, true, JSON.stringify(r.anomalies));
  assert.equal(r.parClasse['NORD/YC'].echeance, h('01:00'));
  assert.equal(P.hhmm(r.parClasse['NORD/YC'].echeance), '01:00');
  assert.equal(r.parClasse['NORD/YC'].aHeure, true, 'prête à temps');
  assert.ok(r.parClasse['NORD/YC'].fin < 0, 'faite la veille');
  assert.deepEqual(r.anomalies.filter(a => /retard/.test(a.code || '')), [], 'aucun retard');
  // Une équipe du jour J, qui commence à minuit, voit la même échéance, et la tient.
  const j = jouer(vols, { prepa: prepa(vols, { debut: '00:00', jour: 0 }), args: { delaiChargement: 300 } });
  assert.equal(j.ok, true, JSON.stringify(j.anomalies));
  assert.equal(j.parClasse['NORD/YC'].echeance, h('01:00'));
  assert.equal(j.parClasse['NORD/YC'].aHeure, true);
  // Un vol à 03:00 : l'échéance tombe la veille, à 22:00 (« J-1 22:00 »), et l'équipe de J-1 la tient encore.
  const tot = [dep('NO3', 'NORD', '03:00')];
  const v = jouer(tot, { prepa: prepa(tot, { personnes: 2, regime: { actif: true, presence: 480 } }), args: { delaiChargement: 300 } });
  assert.equal(v.parClasse['NORD/YC'].echeance, h('03:00') - 300);
  assert.equal(P.hhmm(v.parClasse['NORD/YC'].echeance), 'J-1 22:00');
  assert.equal(v.parClasse['NORD/YC'].aHeure, true);
});

test('(a) hors handling 24 h/24, rien ne change : l’échéance est le départ moins le délai', () => {
  const ordre = handling({ handling24h: undefined });
  for (const d of [45, 300]) {
    const r = jouer(VOLS, { handling: ordre, args: { delaiChargement: d } });
    for (const v of VOLS) assert.equal(r.parClasse[v.cie + '/YC'].echeance, v.std - d, v.id + ' à ' + d);
  }
});
