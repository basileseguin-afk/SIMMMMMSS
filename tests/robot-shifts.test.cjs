/* Évolution 47 (b) — la ligne d'une équipe Robot à shifts.
 *
 * Une équipe Robot a plusieurs shifts (« Matin », « Après-midi »…) : une seule ligne, qui prend ses commandes à la
 * suite, vol par vol, d'un shift au suivant. À l'arrivée du suivant, au premier vol fini, il prend la ligne : elle
 * continue ; le shift qui part prend alors sa grande pause, puis il est libre. Une pause du shift qui tient la ligne,
 * sans autre shift pour la tenir, l'arrête. Un vol entamé se finit par le shift qui l'a commencé ; ses heures sup
 * sont les siennes. Un shift calculé compte ses personnes sur le travail qu'il a fait, entre le minimum et les postes.
 *
 * Des journées fictives, calculées à la main : la ligne fait 60 plateaux par heure, un plateau prend une minute. Les
 * compagnies (XA, XB, XC), les vols et les équipes sont inventés. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');

const h = s => P.minutes(s);
const vol = (id, cie, std, yc) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc });
/** `n` vols de `yc` plateaux d'une compagnie, partant de 18:00 de demi-heure en demi-heure. */
const serie = (cie, n, yc) => Array.from({ length: n }, (_, i) => vol(cie + (i + 1), cie, String(18 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'), yc));
// XA : 120 plateaux ; XB : 90 ; XC : neuf vols de 60.
const VOLS = [vol('XA1', 'XA', '18:00', 120), vol('XB1', 'XB', '19:00', 90)].concat(serie('XC', 9, 60));
// 8 h de présence : 15 min de pause après 3 h de travail, 45 min (la grande) après 6 h.
const REGIME = { actif: true, presence: 480, seuils: [{ apres: 180, duree: 15 }, { apres: 360, duree: 45 }] };
const equipe = (shifts, p) => ({ id: 'rb', nom: 'Robot', service: 'robot', type: 'robot', debut: '05:00', jour: 0, personnes: 3, personnesMin: 2,
  debit: 60, lots: [['XA/YC'], ['XB/YC'], ['XC/YC']], pauses: [], regime: REGIME, ...(shifts ? { shifts } : {}), ...p });
const MATIN = { nom: 'Matin' };
const APRES_MIDI = p => ({ id: 'rb-s2', nom: 'Après-midi', debut: '11:00', jour: 0, personnes: 4, ...p });
const jouer = (ateliers, p) => P.simuler({ vols: VOLS, liaisons: [], bareme: {}, rendement: 1, ateliers, ...p });
const vue = (r, id) => r.ateliers.find(v => v.id === id);
const lot = (r, classe) => r.lots.find(l => (l.classes || []).includes(classe));
const pauses = v => v.pausesPrises.map(p => P.hhmm(p.de) + '–' + P.hhmm(p.a));
const parts = l => l.parts.map(p => [p.atelier, P.hhmm(p.debut), P.hhmm(p.fin), p.arret, p.vols.join(' ')]);

test('deux shifts : un shift par ligne du résultat, chacun à son heure, avec son nom', () => {
  const r = jouer([equipe([MATIN, APRES_MIDI()])]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.ateliers.map(v => [v.id, v.nom, P.hhmm(v.debut), v.personnes, v.shift]), [
    ['rb', 'Robot · matin', '05:00', 3, { equipe: 'rb', rang: 0, nom: 'Matin' }],
    ['rb-s2', 'Robot · après-midi', '11:00', 4, { equipe: 'rb', rang: 1, nom: 'Après-midi' }]]);
});

test('la passation : la ligne ne s’arrête pas, le shift qui part prend sa grande pause à cette heure-là, puis il est libre', () => {
  const r = jouer([equipe([MATIN, APRES_MIDI()])]);
  // Le matin : XA de 05:00 à 07:00, XB de 07:00 à 08:30 (210 min de travail : sa pause de 15 min, 08:30–08:45),
  // puis XC1 à XC3. L'après-midi arrive à 11:00, pendant XC3 : le matin le finit (11:45) et lui passe la ligne.
  // Sa grande pause, due après 6 h de travail (pendant XC3), attend la passation : 11:45–12:30.
  assert.deepEqual(pauses(vue(r, 'rb')), ['08:30–08:45', '11:45–12:30']);
  assert.deepEqual([vue(r, 'rb').travail, P.hhmm(vue(r, 'rb').fin)], [390, '11:45']);
  // Une seule commande XC, avec ses parts : la seconde commence quand la première finit.
  const xc = lot(r, 'XC/YC');
  assert.equal(xc.atelier, 'rb', 'la commande reste celle de l’équipe');
  assert.deepEqual(parts(xc), [['rb', '08:45', '11:45', 0, 'XC1 XC2 XC3'], ['rb-s2', '11:45', '18:00', 15, 'XC4 XC5 XC6 XC7 XC8 XC9']]);
  assert.deepEqual([P.hhmm(xc.debut), P.hhmm(xc.fin), xc.duree, xc.impossible, xc.plateaux], ['08:45', '18:00', 540, false, 540]);
  assert.equal(r.parClasse['XC/YC'].fin, h('18:00'));
  assert.ok(vue(r, 'rb').lots.includes(xc) && vue(r, 'rb-s2').lots.includes(xc), 'la commande est dans la liste des deux shifts');
  assert.deepEqual(r.anomalies, []);
});

test('une pause du shift qui tient la ligne, sans autre shift pour la tenir, arrête la ligne', () => {
  const r = jouer([equipe([MATIN, APRES_MIDI()])]);
  // L'après-midi : XC4 à XC6 de 11:45 à 14:45 (180 min) ; sa pause de 15 min, 14:45–15:00 : la ligne s'arrête ;
  // XC7 à XC9 de 15:00 à 18:00. La ligne finie, sa grande pause (son seuil est passé), 18:00–18:45.
  assert.deepEqual(pauses(vue(r, 'rb-s2')), ['14:45–15:00', '18:00–18:45']);
  assert.deepEqual([vue(r, 'rb-s2').travail, P.hhmm(vue(r, 'rb-s2').fin)], [360, '18:00']);
  assert.deepEqual([P.hhmm(vue(r, 'rb').ligneFinie), P.hhmm(vue(r, 'rb-s2').ligneFinie)], ['18:00', '18:00']);
});

test('un shift arrivé la veille (J−1) tient la ligne jusqu’au shift du matin', () => {
  const r = jouer([equipe([{ nom: 'Nuit' }, { id: 'rb-s2', nom: 'Matin', debut: '05:00', jour: 0, personnes: 2 }], { debut: '22:00', jour: -1 })]);
  assert.deepEqual(r.ateliers.map(v => [v.nom, P.hhmm(v.debut)]), [['Robot · nuit', 'J-1 22:00'], ['Robot · matin', '05:00']]);
  // La nuit : XA, XB, sa pause, XC1 à XC4 (04:45–05:45 : le matin, arrivé à 05:00, attend la fin du vol) ;
  // sa grande pause à la passation, coupée par la fin de sa présence (06:00).
  assert.deepEqual(pauses(vue(r, 'rb')), ['01:30–01:45', '05:45–06:00']);
  assert.deepEqual(parts(lot(r, 'XC/YC')), [['rb', '01:45', '05:45', 0, 'XC1 XC2 XC3 XC4'], ['rb-s2', '05:45', '11:00', 15, 'XC5 XC6 XC7 XC8 XC9']]);
});

test('un vol entamé se finit par son shift ; ses heures sup sont les siennes, et il ne commence pas un vol qu’il ne finirait pas', () => {
  // Deux shifts de 4 h, sans pause : 05:00 et 08:00. XA : sept vols de 60 plateaux et un de 30.
  const vols = serie('XA', 7, 60).concat([vol('XA8', 'XA', '23:00', 30)]);
  const court = { actif: true, presence: 240, seuils: [] };
  const deux = [equipe([MATIN, APRES_MIDI({ debut: '08:00' })], { lots: [['XA/YC']], regime: court })];
  // Avec 60 min d'heures sup : l'après-midi finit XA8 de 12:00 à 12:30, après sa présence : 30 min, × ses 4 personnes.
  const sup = P.simuler({ vols, liaisons: [], bareme: {}, rendement: 1, heuresSup: { actif: true, plafond: 60 }, ateliers: deux });
  assert.deepEqual([vue(sup, 'rb').heuresSup, vue(sup, 'rb-s2').heuresSup, vue(sup, 'rb-s2').heuresSupPersonnes], [0, 30, 120]);
  assert.deepEqual(parts(lot(sup, 'XA/YC')), [['rb', '05:00', '08:00', 0, 'XA1 XA2 XA3'], ['rb-s2', '08:00', '12:30', 0, 'XA4 XA5 XA6 XA7 XA8']]);
  // Sans heures sup : il ne commence pas XA8 ; la commande n'est pas finie, son poste finit avant.
  const sans = P.simuler({ vols, liaisons: [], bareme: {}, rendement: 1, ateliers: deux });
  const xa = lot(sans, 'XA/YC');
  assert.deepEqual([xa.impossible, xa.horsPoste, xa.fait, P.hhmm(vue(sans, 'rb-s2').fin), vue(sans, 'rb-s2').heuresSup], [true, true, 420, '12:00', 0]);
  assert.deepEqual(sans.anomalies.map(x => x.code), ['poste']);
});

test('un shift calculé : ses personnes sur le travail qu’il a fait, au moins le minimum, au plus ses postes de travail', () => {
  // 300 min par vol au barème du service, neuf vols de 60 plateaux, 8 h de présence sans pause (480 min de poste).
  const r = P.simuler({ vols: serie('XC', 9, 60), liaisons: [], bareme: { robot: { 'XC/YC': 300 } }, rendement: 1, effectifCalcule: ['robot'], servicesRobot: ['robot'],
    ateliers: [equipe([MATIN, APRES_MIDI({ personnes: null })], { lots: [['XC/YC']], regime: { actif: true, presence: 480, seuils: [] }, personnesMax: 3 })] });
  // Le matin : six vols (05:00–11:00), 1 800 min ÷ 480 = 3,75 → 4, plafonné à ses 3 postes ; l'après-midi : trois vols, 900 ÷ 480 → 2.
  assert.deepEqual(r.effectifs, {
    rb: { personnes: 3, saisi: 3, hommeMinutes: 1800, poste: 480, rendement: 1, plafond: 3 },
    'rb-s2': { personnes: 2, saisi: 3, hommeMinutes: 900, poste: 480, rendement: 1 } });
  assert.deepEqual(r.ateliers.map(v => v.personnes), [3, 2]);
  assert.deepEqual(parts(lot(r, 'XC/YC')), [['rb', '05:00', '11:00', 0, 'XC1 XC2 XC3 XC4 XC5 XC6'], ['rb-s2', '11:00', '14:00', 0, 'XC7 XC8 XC9']]);
});

test('un shift sous son minimum ne tient pas la ligne : il le dit, et l’autre ne passe pas sa grande pause', () => {
  const r = jouer([equipe([MATIN, APRES_MIDI({ personnes: 1 })])]);
  assert.deepEqual(r.anomalies.map(x => [x.code, x.atelier]), [['robot-arret', 'rb-s2'], ['poste', 'rb']]);
  assert.match(r.anomalies[0].message, /^Robot · après-midi : 1 personne pour un minimum de 2 : ce shift ne tient pas la ligne\.$/);
  // Le matin prend sa grande pause à son heure (après 6 h de travail, à la fin de XC3) ; il ne commence pas un vol qu'il ne finirait pas.
  assert.deepEqual(pauses(vue(r, 'rb')), ['08:30–08:45', '11:45–12:30']);
  assert.deepEqual([vue(r, 'rb-s2').travail, vue(r, 'rb-s2').fin], [0, null]);
  assert.deepEqual([lot(r, 'XC/YC').impossible, lot(r, 'XC/YC').horsPoste], [true, true]);
});

test('sans shifts, ou avec un seul : la journée d’avant, à l’octet près', () => {
  const avant = JSON.stringify(jouer([equipe(null)]));
  assert.equal(JSON.stringify(jouer([equipe([MATIN])])), avant, 'un seul shift : l’équipe d’avant');
  assert.equal(JSON.stringify(jouer([equipe([])])), avant);
});

test('un shift qui se lit mal bloque la journée et le dit', () => {
  for (const s of [APRES_MIDI({ debut: '25:99' }), APRES_MIDI({ id: 'rb' }), APRES_MIDI({ jour: 1 }), APRES_MIDI({ personnes: -1 })]) {
    const r = jouer([equipe([MATIN, s])]);
    assert.equal(r.ok, false);
    assert.deepEqual(r.anomalies.map(x => x.code), ['shift']);
  }
  // L'identifiant d'une autre équipe non plus.
  const autre = { ...equipe(null), id: 'rb-s2', nom: 'Autre robot', service: 'autre', lots: [['XA/YC']] };
  const r = jouer([equipe([MATIN, APRES_MIDI()]), autre]);
  assert.deepEqual([r.ok, r.anomalies.map(x => x.code)], [false, ['shift']]);
});
