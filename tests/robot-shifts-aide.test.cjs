/* Évolution 47 (c) — le temps libre des shifts d'une équipe Robot aide les autres équipes.
 *
 * Est libre le temps dont la ligne n'a pas besoin : après la passation et sa grande pause, et la ligne finie, jusqu'à
 * la fin de la présence. Ses pauses restent des pauses ; attendre l'amont, la ligne ou le matériel n'est pas du temps
 * libre. Les personnes libres aident selon « Qui peut aider qui », avec l'efficacité et le délai des renforts, dès
 * qu'une équipe à la main a du travail. Une équipe aidée calculée l'est sur son travail moins l'aide prévue (un
 * premier passage sans la compter), puis la journée se rejoue une fois : « 5 (6 sans le robot) ».
 *
 * Des journées fictives : la ligne fait 60 plateaux par heure ; le montage, 300 min par vol de XM. Les compagnies (XC,
 * XM), les vols et les équipes sont inventés. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');

const h = s => P.minutes(s);
const vol = (id, cie, std, yc) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc });
const serie = (cie, n, yc) => Array.from({ length: n }, (_, i) => vol(cie + (i + 1), cie, String(18 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'), yc));
const REGIME = { actif: true, presence: 480, seuils: [{ apres: 180, duree: 15 }, { apres: 360, duree: 45 }] };
// Le robot : le matin à 05:00 (3 personnes), l'après-midi à 09:00 (4) ; le montage à la main, calculé, à 08:00.
const robot = p => ({ id: 'rb', nom: 'Robot', service: 'robot', type: 'robot', debut: '05:00', jour: 0, personnes: 3, personnesMin: 2, debit: 60,
  lots: [['XC/YC']], pauses: [], regime: REGIME, shifts: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Après-midi', debut: '09:00', jour: 0, personnes: 4 }], ...p });
const montage = p => ({ id: 'mo', nom: 'Montage', service: 'montage', type: 'manuel', debut: '08:00', jour: 0, personnes: 2, lots: [['XM/YC']], pauses: [], regime: REGIME, ...p });
const AIDE = { actif: true, polyvalence: { robot: ['montage'] } };
const jouer = (ateliers, p) => P.simuler({ vols: serie('XC', 6, 60).concat(serie('XM', 8, 100)), liaisons: [], bareme: { montage: { 'XM/YC': 300 }, cuisine: { 'XC/YC': 80 } },
  rendement: 1, effectifCalcule: ['montage'], ateliers, ...p });
const vue = (r, id) => r.ateliers.find(v => v.id === id);
const arrondi = l => l.map(x => ({ ...x, minutes: Math.round(x.minutes) }));

test('le temps libre des shifts aide le montage ; calculé, il compte l’aide prévue : 5 personnes (6 sans le robot)', () => {
  const r = jouer([robot(), montage()], { renforts: AIDE });
  assert.equal(r.ok, true);
  // Le matin passe la ligne à 09:15 (fin de son vol), prend sa grande pause jusqu'à 10:00, puis aide de 10:00 à la fin de
  // sa présence (13:00) : 3 × 180 min. L'après-midi finit la ligne à 11:15 et aide jusqu'à la fin du montage.
  assert.deepEqual(arrondi(r.renforts), [{ de: 'rb', vers: 'mo', minutes: 540 }, { de: 'rb-s2', vers: 'mo', minutes: 632 }]);
  assert.deepEqual(vue(r, 'mo').renforts.de.map(x => x.nom), ['Robot · matin', 'Robot · après-midi']);
  // Sans aide : 2 400 min ÷ 420 = 5,7 → 6. L'aide prévue (premier passage, avec 6 personnes) : 560,6 min efficaces ;
  // 2 400 − 560,6 = 1 839,4 ÷ 420 = 4,4 → 5.
  const e = r.effectifs.mo;
  assert.deepEqual([e.personnes, e.sansAide, Math.round(e.aidePrevue.minutes * 10) / 10, e.aidePrevue.equipes], [5, 6, 560.6, ['rb']]);
  assert.equal(vue(r, 'mo').personnes, 5);
});

test('sans renforts permis, ou sans « Qui peut aider qui » vers le montage : personne n’aide, rien ne baisse', () => {
  for (const renforts of [undefined, { actif: false, polyvalence: AIDE.polyvalence }, { actif: true }]) {
    const r = jouer([robot(), montage()], { renforts });
    assert.deepEqual([r.effectifs.mo.personnes, r.effectifs.mo.sansAide], [6, undefined]);
    assert.deepEqual(r.renforts || [], []);
  }
});

test('un effectif saisi ne change pas : l’équipe reçoit l’aide, sans baisser', () => {
  // (Sans services calculés, le barème s'applique à l'effectif saisi.)
  const r = jouer([robot(), montage()], { renforts: AIDE, effectifCalcule: undefined });
  assert.equal(r.effectifs.mo, undefined);
  assert.equal(vue(r, 'mo').personnes, 2);
  assert.ok(vue(r, 'mo').renfortsRecus > 0);
});

test('attendre l’amont n’est pas du temps libre : le shift qui attend n’aide personne', () => {
  // La cuisine livre XC à 12:15 (240 min, une personne, sa pause de 15 min) ; la ligne l'attend.
  const cuisine = { id: 'cu', nom: 'Cuisine', service: 'cuisine', type: 'manuel', effectif: 'impose', debut: '08:00', jour: 0, personnes: 1, lots: [['XC/YC']], pauses: [], regime: REGIME };
  const r = P.simuler({ vols: serie('XC', 3, 60).concat(serie('XM', 8, 100)), liaisons: [{ from: 'cuisine', to: 'robot' }],
    bareme: { montage: { 'XM/YC': 300 }, cuisine: { 'XC/YC': 80 } }, rendement: 1, effectifCalcule: ['montage'], renforts: AIDE,
    ateliers: [robot(), cuisine, montage()] });
  // Le matin attend de 05:00 à 09:00, passe la ligne à l'après-midi, prend sa grande pause (09:00–09:45), puis aide
  // jusqu'à 13:00 : 3 × 195 min. L'après-midi attend de 09:00 à 12:15 sans aider, tient la ligne de 12:15 à 15:15.
  assert.deepEqual(arrondi(r.renforts), [{ de: 'rb', vers: 'mo', minutes: 585 }]);
  assert.deepEqual([vue(r, 'rb').attente, vue(r, 'rb-s2').attente], [240, 195]);
  assert.deepEqual(r.lots.find(l => l.atelier === 'rb').parts.map(p => [p.atelier, P.hhmm(p.debut), P.hhmm(p.fin)]), [['rb-s2', '12:15', '15:15']]);
});

test('jamais sous une personne : une aide plus grande que le travail laisse 1 personne', () => {
  const r = jouer([robot(), montage({ lots: [['XM/YC']] })], { renforts: AIDE, vols: serie('XC', 6, 60).concat(serie('XM', 2, 100)) });
  assert.deepEqual([r.effectifs.mo.personnes, r.effectifs.mo.sansAide], [1, 2]);
  // Une chaîne manuelle (évolution 42) ne descend pas sous son minimum pour tourner.
  const chaine = jouer([robot(), montage({ tapis: true, personnesMin: 2 })], { renforts: AIDE, vols: serie('XC', 6, 60).concat(serie('XM', 2, 100)) });
  assert.deepEqual([chaine.effectifs.mo.personnes, chaine.effectifs.mo.sansAide], [2, undefined]);
});

test('sans équipe à shifts, les renforts d’aujourd’hui : seulement vers une équipe en retard', () => {
  const sans = robot(); delete sans.shifts;
  const r = jouer([sans, montage()], { renforts: AIDE });
  assert.deepEqual([r.renforts, r.effectifs.mo.personnes, r.effectifs.mo.sansAide], [[], 6, undefined]);
});
