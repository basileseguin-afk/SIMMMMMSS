/* Évolution 55 (h) — un handling 24 h/24 n'a pas d'horaire de fin.
 *
 * Coché 24 h/24 et sans créneaux de chauffeurs, il était jugé sur la présence de sa fiche : il « dépassait » de plusieurs
 * heures, et « Où ça coince » le nommait alors que tous les vols partaient à l'heure.
 * 1. Tous les vols à l'heure : ni fin d'horaire, ni dépassement, ni goulot (`finHoraireDe`, moteur/reponses.js).
 * 2. Il coince encore s'il fait partir un vol en retard.
 * 3. Avec des créneaux de chauffeurs, ou sans « 24 h/24 » : la fin d'avant.
 * 4. Deux équipes de handling, une 24 h/24 qui finit la dernière : la ligne n'a pas d'horaire (« 23:00, horaire 12:00 »
 *    se lirait comme un dépassement) ; l'autre, si elle dépasse, se dit encore. La Synthèse n'écrit pas « horaire ».
 * Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const R = require('../moteur/reponses.js');
const SV = require('../synthese-vue.js');

const h = s => P.minutes(s);
const dep = (id, cie, std) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc: 100 });
/** Une prépa de la veille et un handling ; `ha` retouche le handling. */
function journee(vols, ha = {}) {
  const prepa = { id: 'pr', nom: 'Prépa', service: 'prepa', type: 'manuel', debut: '00:00', jour: -1, personnes: 10, pauses: [], lots: [['NORD/YC'], ['SUD/YC']], regime: { actif: false } };
  const handling = { id: 'ha', nom: 'Handling', service: 'handling', type: 'handling', debut: '04:00', presence: 480, jour: 0, personnes: 0, pauses: [], lots: [],
    regime: { actif: true, presence: 480 }, durees: { '*': 20 }, allers: { '*': 10 }, retours: { '*': 10 }, simultanes: 5, avance: 180, handling24h: true, ...ha };
  const autres = (ha.autres || []).map(x => ({ ...handling, handling24h: false, ...x }));
  delete handling.autres;
  const args = { vols, heuresSup: { actif: true, plafond: 180 }, liaisons: [{ from: 'prepa', to: 'handling' }], bareme: { prepa: { '*/YC': 10 } }, rendement: 1, ateliers: [prepa, handling, ...autres] };
  const r = P.simuler(args), rep = R.reponses(r, args);
  return { r, rep, fin: rep.fins.services.find(s => s.service === 'handling'), goulots: rep.coince.goulots.filter(g => g.service === 'handling') };
}
/** La rangée du handling dans le tableau « Les services » de la Synthèse, sans balises. */
const rangee = rep => SV.tableau(rep, ['handling']).split('<tr data-service="handling"')[1].split('</tr>')[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const A_L_HEURE = [dep('NO1', 'NORD', '06:00'), dep('SU1', 'SUD', '14:00'), dep('NO2', 'NORD', '22:00')];

test('(1) 24 h/24, sans créneaux, tous les vols à l’heure : ni fin d’horaire, ni dépassement, ni goulot', () => {
  const j = journee(A_L_HEURE);
  assert.ok(j.r.ok);
  assert.ok(j.r.vols.every(v => v.fin != null && v.fin <= v.depart), 'tous les vols à l’heure');
  assert.ok(j.fin.fin > h('12:00'), 'il travaille après la fin de sa présence saisie (04:00 + 8 h)');
  assert.deepEqual([j.fin.finHoraire, j.fin.depasse, j.fin.equipeQuiDepasse], [null, null, null]);
  assert.deepEqual(j.goulots, [], '« Où ça coince » ne le nomme pas');
  assert.doesNotMatch(rangee(j.rep), /horaire|dépasse/, 'la Synthèse n’écrit ni « horaire », ni un dépassement');
});

test('(2) il coince encore s’il fait partir un vol en retard', () => {
  const j = journee([dep('NO1', 'NORD', '14:00'), dep('SU1', 'SUD', '14:00'), dep('NO2', 'NORD', '14:05')], { simultanes: 1, durees: { '*': 90 } });
  assert.ok(j.r.vols.some(v => v.fin > v.depart), 'des vols en retard');
  assert.equal(j.goulots.length, 1, 'il coince');
  assert.ok(j.goulots[0].enRetard > 0 && !j.goulots[0].depasse, 'par ses retards, pas par un dépassement');
});

test('(3) avec des créneaux de chauffeurs, ou sans « 24 h/24 » : la fin d’avant', () => {
  const avecCreneaux = journee(A_L_HEURE, { creneaux: [{ de: '03:30', a: '23:30', n: 2 }], chauffeurs: { long: 2, court: 1 } });
  assert.equal(avecCreneaux.fin.finHoraire, h('23:30'), 'la fin de ses créneaux');
  const sans24 = journee(A_L_HEURE, { handling24h: false });
  assert.equal(sans24.fin.equipes[0].finHoraire, h('04:00') + 480, 'son début de poste + sa présence');
});

test('(4) deux équipes, la 24 h/24 finit la dernière : la ligne n’a pas d’horaire, l’autre dit encore son dépassement', () => {
  // `ha` (24 h/24) prend NORD, jusqu'à son vol de 22:00 ; `hs` prend SUD, poste 04:00–12:00 : son vol de 15:30, chargé en
  // heures sup, la fait dépasser.
  const vols = [dep('NO1', 'NORD', '06:00'), dep('SU1', 'SUD', '15:30'), dep('NO2', 'NORD', '22:00')];
  const j = journee(vols, { compagnies: ['NORD'], autres: [{ id: 'hs', nom: 'Handling Sud', compagnies: ['SUD'] }] });
  const parId = new Map(j.fin.equipes.map(e => [e.id, e]));
  assert.equal(parId.get('ha').finHoraire, null);
  assert.equal(parId.get('hs').finHoraire, h('12:00'));
  assert.ok(parId.get('hs').depasse > 0, 'elle dépasse');
  assert.ok(parId.get('ha').fin > parId.get('hs').fin, 'la 24 h/24 finit la dernière');
  assert.equal(j.fin.finHoraire, null, 'la ligne n’a pas d’horaire');
  assert.equal(j.fin.equipeQuiDepasse && j.fin.equipeQuiDepasse.id, 'hs', 'l’équipe qui dépasse se dit encore');
  assert.match(rangee(j.rep), /Handling Sud/, 'la Synthèse la nomme');
  assert.doesNotMatch(rangee(j.rep), /horaire/, 'pas de « horaire » de la ligne');
});
