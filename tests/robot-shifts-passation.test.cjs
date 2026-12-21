/* Évolution 51 — le robot à shifts, la passation après l'usage.
 *
 * (a) Avant ses heures sup, un shift ne commence pas un vol qu'il ne finirait pas dans sa présence, si un shift suivant
 *     peut le prendre (rang plus grand, son minimum, pas parti, arrivé au plus tard à la fin de cette présence, et qui le
 *     finirait dans la sienne en le commençant à son arrivée) : il laisse la ligne, comme à une passation, et la ligne
 *     attend ce shift. Sans un tel shift, la règle d'avant : il le finit en heures sup.
 * (b) Un shift calculé (pas la première équipe du groupe) compte au moins le minimum de son équipe, même sans vol ; la
 *     ligne finie avant son arrivée, il est libre toute sa présence, et son temps libre aide.
 *
 * Une unité fictive, des valeurs inventées : un Robot à deux shifts, « Matin » à J-1 05:30 et « Soir » à J-1 13:30,
 * 8 h de présence (une pause de 30 min après 4 h de travail), un minimum de 3, 5 postes ; la ligne fait 60 plateaux par
 * heure, un plateau prend une minute. Trois commandes (XA, XB, XC) ; le dernier vol de XC dure 75 minutes de ligne. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');

const h = s => P.minutes(s);
const vol = (id, cie, std, yc) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc });
// XA : deux vols de 90 plateaux ; XB : deux de 60 ; XC : deux de 60, puis un de 75.
const VOLS = [vol('XA1', 'XA', '06:00', 90), vol('XA2', 'XA', '06:30', 90), vol('XB1', 'XB', '07:00', 60), vol('XB2', 'XB', '07:30', 60),
  vol('XC1', 'XC', '08:00', 60), vol('XC2', 'XC', '08:30', 60), vol('XC3', 'XC', '09:00', 75)];
const REGIME = { actif: true, presence: 480, seuils: [{ apres: 240, duree: 30 }] };
const SOIR = p => ({ id: 'rb-s2', nom: 'Soir', debut: '13:30', jour: -1, personnes: 4, ...p });
const robot = (shifts, p) => ({ id: 'rb', nom: 'Robot', service: 'robot', type: 'robot', debut: '05:30', jour: -1, personnes: 3, personnesMin: 3,
  personnesMax: 5, debit: 60, lots: [['XA/YC'], ['XB/YC'], ['XC/YC']], pauses: [], regime: REGIME, ...(shifts ? { shifts } : {}), ...p });
const deux = (soir, p) => robot([{ nom: 'Matin' }, SOIR(soir)], p);
const SUP = { actif: true, plafond: 60 };
const jouer = (ateliers, p) => P.simuler({ vols: VOLS, liaisons: [], bareme: { robot: { 'XA/YC': 120, 'XB/YC': 120, 'XC/YC': 120 } }, rendement: 1,
  heuresSup: SUP, ateliers, ...p });
const vue = (r, id) => r.ateliers.find(v => v.id === id);
const lot = (r, classe) => r.lots.find(l => (l.classes || []).includes(classe));
const parts = l => l.parts.map(p => [p.atelier, P.hhmm(p.debut), P.hhmm(p.fin), p.vols.join(' ')]);
const pauses = v => v.pausesPrises.map(p => P.hhmm(p.de) + '–' + P.hhmm(p.a));

// Le matin : XA1 05:30–07:00, XA2 –08:30, XB1 –09:30 (240 min de travail : sa pause, 09:30–10:00), XB2 –11:00,
// XC1 –12:00, XC2 –13:00. À 13:00, XC3 (75 min) finirait à 14:15, après sa présence (13:30).

test('(a) test 1 : le Matin ne commence pas le vol qu’il ne finirait pas dans sa présence ; le Soir le prend à son arrivée', () => {
  const r = jouer([deux()]);
  assert.equal(r.ok, true);
  // Le Soir commence XC3 à son arrivée (13:30) et le finit à 14:45 : 30 minutes plus tard que dans la base (14:15, le
  // Matin en heures sup), le temps d'attendre le Soir (décision du 2026-12-21).
  assert.deepEqual(parts(lot(r, 'XC/YC')), [['rb', 'J-1 11:00', 'J-1 13:00', 'XC1 XC2'], ['rb-s2', 'J-1 13:30', 'J-1 14:45', 'XC3']]);
  assert.equal(P.hhmm(lot(r, 'XC/YC').fin), 'J-1 14:45');
  // Les heures sup du Matin sont nulles ; il a laissé la ligne à 13:00, sans pause à prendre (la sienne est prise) : libre.
  assert.deepEqual([vue(r, 'rb').heuresSup, vue(r, 'rb').heuresSupPersonnes, P.hhmm(vue(r, 'rb').fin)], [0, 0, 'J-1 13:00']);
  assert.deepEqual(pauses(vue(r, 'rb')), ['J-1 09:30–J-1 10:00']);
  assert.deepEqual([vue(r, 'rb-s2').heuresSup, vue(r, 'rb-s2').travail, P.hhmm(vue(r, 'rb-s2').fin)], [0, 75, 'J-1 14:45']);
  assert.deepEqual(r.anomalies, []);
});

test('(a) test 1 : laissée à 13:00, la ligne attend le Soir ; le temps libre du Matin aide, comme aujourd’hui', () => {
  const montage = { id: 'mo', nom: 'Montage', service: 'montage', type: 'manuel', debut: '12:00', jour: -1, personnes: 2, lots: [['XM/YC']], pauses: [], regime: REGIME };
  const r = jouer([deux(), montage], { vols: VOLS.concat([vol('XM1', 'XM', '10:00', 100), vol('XM2', 'XM', '10:30', 100)]),
    bareme: { robot: { 'XA/YC': 120, 'XB/YC': 120, 'XC/YC': 120 }, montage: { 'XM/YC': 300 } }, renforts: { actif: true, polyvalence: { robot: ['montage'] } } });
  assert.equal(r.ok, true);
  // Libre de 13:00 à 13:30 : ses 3 personnes aident le montage après le délai des renforts (10 min), 3 × 20 min.
  const donnees = vue(r, 'rb').aidesDonnees.map(x => [x.vers, P.hhmm(x.debut), P.hhmm(x.fin)]);
  assert.deepEqual(donnees, [['mo', 'J-1 13:10', 'J-1 13:30'], ['mo', 'J-1 13:10', 'J-1 13:30'], ['mo', 'J-1 13:10', 'J-1 13:30']]);
  assert.equal(vue(r, 'rb').heuresSup, 0);
  assert.deepEqual(parts(lot(r, 'XC/YC'))[1], ['rb-s2', 'J-1 13:30', 'J-1 14:45', 'XC3']);
});

test('(a) test 2 : le même jour sans le shift du Soir, le résultat de la base : le Matin finit XC3 en heures sup', () => {
  const r = jouer([robot(null)]);
  assert.equal(JSON.stringify(jouer([robot([{ nom: 'Matin' }])])), JSON.stringify(r), 'un seul shift : l’équipe d’avant');
  const xc = lot(r, 'XC/YC');
  assert.deepEqual([P.hhmm(xc.debut), P.hhmm(xc.fin), xc.impossible], ['J-1 11:00', 'J-1 14:15', false]);
  // 45 min après sa présence, × ses 3 personnes.
  assert.deepEqual([vue(r, 'rb').heuresSup, vue(r, 'rb').heuresSupPersonnes, P.hhmm(vue(r, 'rb').fin)], [45, 135, 'J-1 14:15']);
});

test('(a) test 3 : le Soir saisi à 2 personnes, sous le minimum : le Matin finit son vol en heures sup, comme aujourd’hui', () => {
  const r = jouer([deux({ personnes: 2 })]);
  assert.deepEqual(r.anomalies.map(x => [x.code, x.atelier]), [['robot-arret', 'rb-s2']]);
  assert.deepEqual(parts(lot(r, 'XC/YC')), [['rb', 'J-1 11:00', 'J-1 14:15', 'XC1 XC2 XC3']]);
  assert.deepEqual([vue(r, 'rb').heuresSup, vue(r, 'rb').heuresSupPersonnes], [45, 135]);
  assert.deepEqual([vue(r, 'rb-s2').travail, vue(r, 'rb-s2').personnes], [0, 2]);
});

test('(a) test 4 : un vol plus long que la présence du Soir : le Matin le commence, comme aujourd’hui', () => {
  // Un seul vol, de 490 plateaux : le Matin le commence à 05:30 et le finit à 13:40 ; le Soir, en le commençant à son
  // arrivée (13:30), le finirait à 21:40, après sa présence (21:30) : il ne peut pas le prendre.
  const long = { vols: [vol('XL1', 'XL', '06:00', 490)], bareme: { robot: { 'XL/YC': 120 } } };
  const r = jouer([deux(null, { lots: [['XL/YC']] })], long);
  assert.deepEqual(parts(lot(r, 'XL/YC')), [['rb', 'J-1 05:30', 'J-1 13:40', 'XL1']]);
  assert.deepEqual([vue(r, 'rb').heuresSup, vue(r, 'rb').heuresSupPersonnes], [10, 30]);
  // Sans heures sup, ni le Matin ni le Soir ne le commencent : comme aujourd'hui, la commande n'est pas faite.
  const sans = jouer([deux(null, { lots: [['XL/YC']] })], { ...long, heuresSup: undefined });
  assert.deepEqual([lot(sans, 'XL/YC').impossible, lot(sans, 'XL/YC').horsPoste], [true, true]);
});

test('(a) le vol finirait dans la présence du Matin : rien ne change, il le commence', () => {
  // Le Soir arrive à 12:00, avant la fin de la présence du Matin : le Matin garde sa grande pause pour la passation et
  // travaille d'une traite ; XC2 (11:30–12:30) finit dans sa présence, il le commence ; à 12:30, le Soir prend la ligne.
  const r = jouer([deux({ debut: '12:00' })]);
  assert.deepEqual(parts(lot(r, 'XC/YC')), [['rb', 'J-1 10:30', 'J-1 12:30', 'XC1 XC2'], ['rb-s2', 'J-1 12:30', 'J-1 13:45', 'XC3']]);
  assert.deepEqual(pauses(vue(r, 'rb')), ['J-1 12:30–J-1 13:00']);
  assert.equal(vue(r, 'rb').heuresSup, 0);
});

test('(a) le Soir arrive après la fin de la présence du Matin : il ne peut pas le prendre, le Matin le finit en heures sup', () => {
  const r = jouer([deux({ debut: '13:45' })]);
  assert.deepEqual(parts(lot(r, 'XC/YC')), [['rb', 'J-1 11:00', 'J-1 14:15', 'XC1 XC2 XC3']]);
  assert.deepEqual([vue(r, 'rb').heuresSup, vue(r, 'rb').heuresSupPersonnes], [45, 135]);
});

test('(a) sa grande pause reste à prendre : il la prend en laissant la ligne, puis il est libre ; la ligne attend le Soir', () => {
  // Deux pauses : 15 min après 2 h de travail, 45 min (la grande) après 5 h. XA1 (200 plateaux) 05:30–08:50, sa petite
  // pause 08:50–09:05 ; XB1 (300) finirait à 14:05, après sa présence ; le Soir le finirait à 18:30, dans la sienne.
  const deuxPauses = { actif: true, presence: 480, seuils: [{ apres: 120, duree: 15 }, { apres: 300, duree: 45 }] };
  const r = jouer([deux(null, { lots: [['XA/YC'], ['XB/YC']], regime: deuxPauses })], { vols: [vol('XA1', 'XA', '06:00', 200), vol('XB1', 'XB', '07:00', 300)] });
  // Sa petite pause (08:50–09:05), puis, en laissant la ligne, sa grande (09:05–09:50) : d'affilée, une seule hachure.
  assert.deepEqual(pauses(vue(r, 'rb')), ['J-1 08:50–J-1 09:50']);
  assert.deepEqual([vue(r, 'rb').heuresSup, P.hhmm(vue(r, 'rb').fin)], [0, 'J-1 08:50']);
  assert.deepEqual(parts(lot(r, 'XB/YC')), [['rb-s2', 'J-1 13:30', 'J-1 18:30', 'XB1']]);
});

/* ---- (b) un shift calculé vient tous les jours ---- */
// Deux commandes seulement (XA, XB) : la ligne finit à 11:00, avant l'arrivée du Soir ; le montage, à la main, a du
// travail jusqu'au soir ; « Qui peut aider qui » ouvre le montage au robot.
const LIGNE_FINIE = { vols: VOLS.slice(0, 4).concat(Array.from({ length: 6 }, (_, i) => vol('XM' + (i + 1), 'XM', '10:00', 100))),
  bareme: { robot: { 'XA/YC': 120, 'XB/YC': 120 }, montage: { 'XM/YC': 300 } }, renforts: { actif: true, polyvalence: { robot: ['montage'] } } };
const MONTAGE = { id: 'mo', nom: 'Montage', service: 'montage', type: 'manuel', debut: '12:00', jour: -1, personnes: 2, lots: [['XM/YC']], pauses: [], regime: REGIME };

test('(b) test 5 : la ligne finie avant son arrivée, le Soir calculé compte 3 personnes, libre toute sa présence, et il aide', () => {
  const r = jouer([deux({ personnes: null }, { lots: [['XA/YC'], ['XB/YC']] }), MONTAGE], LIGNE_FINIE);
  assert.equal(r.ok, true);
  assert.equal(P.hhmm(vue(r, 'rb-s2').ligneFinie), 'J-1 11:00');
  // Son minimum, même sans vol : 3 personnes (le plafond, 5 postes, ne joue pas).
  assert.deepEqual(r.effectifs['rb-s2'], { personnes: 3, saisi: 3, hommeMinutes: 0, poste: 450, rendement: 1 });
  assert.deepEqual([vue(r, 'rb-s2').personnes, vue(r, 'rb-s2').travail], [3, 0]);
  // Libre de son arrivée (13:30) à la fin de sa présence (21:30) : ses 3 personnes aident le montage, après le délai des
  // renforts (13:40), jusqu'à la fin du travail du montage.
  const aides = vue(r, 'rb-s2').aidesDonnees;
  assert.equal(aides.length, 3);
  assert.ok(aides.every(x => x.vers === 'mo' && P.hhmm(x.debut) === 'J-1 13:40'), JSON.stringify(aides));
  assert.ok(r.renforts.some(x => x.de === 'rb-s2' && x.vers === 'mo' && x.minutes > 0));
});

test('(b) test 6 : le Soir saisi à 2 garde 2, même sous le minimum', () => {
  const r = jouer([deux({ personnes: 2 }, { lots: [['XA/YC'], ['XB/YC']] }), MONTAGE], LIGNE_FINIE);
  assert.equal(r.effectifs['rb-s2'], undefined);
  assert.equal(vue(r, 'rb-s2').personnes, 2);
});

test('(b) la première équipe du groupe garde son effectif, calculé comme aujourd’hui : 0 sans vol', () => {
  // L'équipe elle-même est le Soir (13:30), calculée ; le Matin (05:30) est un shift calculé de plus. La ligne finit à
  // 11:00 : le Soir n'a fait aucun vol et compte 0, comme avant ; le Matin, 480 min ÷ 450 → 2, au moins son minimum, 3.
  const r = jouer([robot([{ nom: 'Soir' }, { id: 'rb-s2', nom: 'Matin', debut: '05:30', jour: -1, personnes: null }],
    { debut: '13:30', effectif: 'calcule', lots: [['XA/YC'], ['XB/YC']] })], { vols: VOLS.slice(0, 4) });
  assert.deepEqual([r.effectifs.rb.personnes, r.effectifs.rb.hommeMinutes], [0, 0]);
  assert.deepEqual([r.effectifs['rb-s2'].personnes, r.effectifs['rb-s2'].hommeMinutes], [3, 480]);
});
