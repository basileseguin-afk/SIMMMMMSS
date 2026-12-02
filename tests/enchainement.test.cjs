/* Évolution 31 (PROMPT 49) — une équipe enchaîne les commandes d'une même compagnie tant que cela ne met aucune autre
 * commande en retard ; sinon son ordre reste celui d'avant (décision du 01/12). La règle vaut pour toutes les équipes
 * qui préparent des commandes (à la main, robot) ; le handling, ses tournées et la plonge gardent leur ordre. Elle joue
 * par défaut, sans réglage dans la page ; `enchainer: false` (le `--sans-enchainer` des outils) la coupe, et la journée
 * est alors celle d'avant, octet pour octet (docs/CAHIER_DES_CHARGES.md, « Enchaîner les commandes d'une compagnie »).
 * Retouche 49.1 (g) — une commande déjà en retard est protégée aussi (décision du 02/12) : l'équipe n'enchaîne pas quand
 * cela ferait finir une commande prête après son échéance, plus tard que dans l'ordre de sa liste. Une commande en
 * retard qui finit à la même heure, ou plus tôt, ne bloque rien.
 * Journées fictives, calculées à la main : vols, compagnies et équipes inventés. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const P = require('../moteur/production.js');
const E = require('./enchainement-fictif.cjs');

const h = s => P.minutes(s);
const dep = (id, cie, std, p = {}) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc: 0, ...p });
const ret = (id, cie, sta) => ({ id, cie, sens: 'RET', sta: h(sta), bc: 0, pc: 0, yc: 100 });
// Une heure par vol et par commande, pour une personne. Les échéances : 45 min avant le départ.
const BAREME = { prepa: { '*/YC': 60, '*/BC': 60, '*/PC': 60 }, cuisine: { '*/YC': 60 } };
const equipe = (lots, p) => ({ id: 'pr', nom: 'Prépa', service: 'prepa', type: 'manuel', debut: '08:00', jour: 0, personnes: 1, pauses: [], lots,
  regime: { actif: false }, ...p });
const COUPEE = { enchainer: false };
const jouer = (vols, ateliers, plus = {}) => P.simuler({ vols, liaisons: [], bareme: BAREME, rendement: 1, ateliers, ...plus });
const vue = (r, id = 'pr') => r.ateliers.find(a => a.id === id);
/** L'ordre où une équipe a fait ses lots : leur nom, leur début, leur fin. */
const ordre = (r, id = 'pr') => vue(r, id).lots.filter(l => l.fin != null).map(l => [l.nom, P.hhmm(l.debut), P.hhmm(l.fin)]);
const noms = (r, id = 'pr') => ordre(r, id).map(x => x[0]);
const json = x => JSON.parse(JSON.stringify(x));

/* NORD a deux vols : NO1, ses plateaux éco, et NO2, ses plateaux affaires ; SUD en a un, entre les deux. La liste de
 * l'équipe est dans l'ordre des échéances (09:45, celle de SUD, 12:15) : NORD, SUD, puis NORD de nouveau. */
const trois = sud => [dep('NO1', 'NORD', '10:30', { yc: 100 }), dep('SU1', 'SUD', sud, { yc: 100 }), dep('NO2', 'NORD', '13:00', { bc: 10 })];
const LISTE = [['NORD/YC'], ['SUD/YC'], ['NORD/BC']];
const LARGE = '12:30', SERREE = '11:15';   // SUD attendue à 11:45, ou à 10:30
const BASE = [['NORD/YC', '08:00', '09:00'], ['SUD/YC', '09:00', '10:00'], ['NORD/BC', '10:00', '11:00']];
const ENCHAINE = [['NORD/YC', '08:00', '09:00'], ['NORD/BC', '09:00', '10:00'], ['SUD/YC', '10:00', '11:00']];

test('trois commandes prêtes, deux compagnies, des échéances larges : les deux de la même compagnie à la suite', () => {
  assert.deepEqual(ordre(jouer(trois(LARGE), [equipe(LISTE)], COUPEE)), BASE, 'la base les séparait : NORD, SUD, NORD');
  const r = jouer(trois(LARGE), [equipe(LISTE)]);
  assert.deepEqual(ordre(r), ENCHAINE, 'NORD, NORD, puis SUD : finie à 11:00, attendue à 11:45');
  assert.equal(r.indicateurs.enRetard, 0);
  assert.equal(E.changementsDeCompagnie(r).total, 1, 'un changement de compagnie au lieu de deux');
  assert.equal(E.changementsDeCompagnie(jouer(trois(LARGE), [equipe(LISTE)], COUPEE)).total, 2);
  // Finir à l'échéance n'est pas un retard : SUD attendue à 11:00 (départ 11:45), finie à 11:00.
  const juste = jouer(trois('11:45'), [equipe(LISTE)]);
  assert.deepEqual([ordre(juste), juste.indicateurs.enRetard], [ENCHAINE, 0]);
});

test('les mêmes, une échéance serrée pour l’autre compagnie : l’ordre de la base, et aucun retard', () => {
  // SUD attendue à 10:30 : faite après NORD/BC, elle finirait à 11:00 ; dans l'ordre de la base, à 10:00.
  const r = jouer(trois(SERREE), [equipe(LISTE)]);
  assert.deepEqual(ordre(r), BASE);
  assert.equal(r.indicateurs.enRetard, 0);
  assert.deepEqual(json(r), json(jouer(trois(SERREE), [equipe(LISTE)], COUPEE)), 'la journée de la base, champ par champ');
});

test('un lot de deux compagnies est de chacune : il s’enchaîne avec l’une, puis avec l’autre', () => {
  const vols = [dep('NO1', 'NORD', '20:00', { yc: 100, bc: 10 }), dep('SU1', 'SUD', '20:10', { yc: 100 }), dep('ES1', 'EST', '20:20', { yc: 100, bc: 10 }),
    dep('OU1', 'OUEST', '20:30', { yc: 100 })];
  const liste = [['NORD/YC'], ['SUD/YC'], ['NORD/BC', 'EST/YC'], ['OUEST/YC'], ['EST/BC']];
  assert.deepEqual(noms(jouer(vols, [equipe(liste)], COUPEE)), ['NORD/YC', 'SUD/YC', 'NORD/BC + EST/YC', 'OUEST/YC', 'EST/BC']);
  // Après NORD, le lot « NORD + EST » (il est de NORD) ; après lui, EST/BC (il est aussi d'EST) ; puis le reste, dans l'ordre.
  const r = jouer(vols, [equipe(liste)]);
  assert.deepEqual(noms(r), ['NORD/YC', 'NORD/BC + EST/YC', 'EST/BC', 'SUD/YC', 'OUEST/YC']);
  assert.deepEqual([E.changementsDeCompagnie(jouer(vols, [equipe(liste)], COUPEE)).total, E.changementsDeCompagnie(r).total], [4, 2]);
});

test('une équipe de deux personnes : elles font le même lot ensemble, et l’équipe enchaîne comme une seule', () => {
  // À deux, chaque lot dure 30 min ; l'équipe ne fait qu'un lot à la fois, ses lots se suivent sans se chevaucher.
  const r = jouer(trois(SERREE), [equipe(LISTE, { personnes: 2 })]);
  assert.deepEqual(ordre(r), [['NORD/YC', '08:00', '08:30'], ['NORD/BC', '08:30', '09:00'], ['SUD/YC', '09:00', '09:30']],
    'la condition se juge avec ses deux personnes : SUD, attendue à 10:30, finit à 09:30 ; seule, l’équipe ne l’enchaînait pas');
  assert.equal(r.indicateurs.enRetard, 0);
  assert.deepEqual(ordre(jouer(trois(SERREE), [equipe(LISTE, { personnes: 2 })], COUPEE)),
    [['NORD/YC', '08:00', '08:30'], ['SUD/YC', '08:30', '09:00'], ['NORD/BC', '09:00', '09:30']]);
});

test('une équipe qui n’a encore rien fait prend la première de sa liste ; entre deux lots de la compagnie, l’ordre de la liste', () => {
  const vols = [dep('SU1', 'SUD', '20:00', { yc: 100 }), dep('NO1', 'NORD', '20:10', { yc: 100, bc: 10, pc: 10 }), dep('ES1', 'EST', '20:20', { yc: 100 })];
  // Elle commence par SUD (rien à enchaîner), puis NORD ; après NORD/BC, NORD/PC puis NORD/YC : l'ordre de sa liste.
  const r = jouer(vols, [equipe([['SUD/YC'], ['NORD/BC'], ['EST/YC'], ['NORD/PC'], ['NORD/YC']])]);
  assert.deepEqual(noms(r), ['SUD/YC', 'NORD/BC', 'NORD/PC', 'NORD/YC', 'EST/YC']);
  // Rien à enchaîner (une commande par compagnie) : la journée de la base.
  const une = [['SUD/YC'], ['NORD/YC'], ['EST/YC']];
  assert.deepEqual(json(jouer(vols, [equipe(une)])), json(jouer(vols, [equipe(une)], COUPEE)));
});

test('une commande déjà en retard, qui finirait plus tard encore : l’équipe n’enchaîne pas', () => {
  // SUD attendue à 09:45 : dans l'ordre de la liste, elle finit à 10:00, en retard de 15 min. Après NORD/BC, elle finirait
  // à 11:00, plus tard encore : l'équipe garde son ordre (décision du 02/12), et la journée est celle de la base.
  const r = jouer(trois('10:30'), [equipe(LISTE)]), avant = jouer(trois('10:30'), [equipe(LISTE)], COUPEE);
  assert.deepEqual([avant.parClasse['SUD/YC'].retard, avant.indicateurs.enRetard], [15, 1]);
  assert.deepEqual(ordre(r), BASE);
  assert.deepEqual([r.parClasse['SUD/YC'].retard, r.indicateurs.enRetard], [15, 1], 'le même retard, pas une minute de plus');
  assert.deepEqual(json(r), json(avant), 'la journée de la base, champ par champ');
});

test('une commande déjà en retard, qui finirait à la même heure ou plus tôt, ne bloque rien : l’équipe enchaîne', () => {
  // À la même heure. La liste : NORD, SUD, NORD, EST. EST, attendue à 10:45, finit à 12:00 dans l'ordre de la liste, en
  // retard de 75 min. NORD/BC enchaînée, elle finit à 12:00 de même ; SUD, attendue à 11:45, finit à 11:00.
  const vols = [...trois(LARGE), dep('ES1', 'EST', '11:30', { yc: 100 })], liste = [...LISTE, ['EST/YC']];
  const avant = jouer(vols, [equipe(liste)], COUPEE), r = jouer(vols, [equipe(liste)]);
  assert.deepEqual([ordre(avant), avant.parClasse['EST/YC'].retard], [[...BASE, ['EST/YC', '11:00', '12:00']], 75]);
  assert.deepEqual(ordre(r), [...ENCHAINE, ['EST/YC', '11:00', '12:00']]);
  assert.deepEqual([r.parClasse['EST/YC'].retard, r.indicateurs.enRetard], [75, 1], 'le même retard, à la minute');
  // Plus tôt. NORD/BC est elle-même en retard dans l'ordre de la liste (attendue à 10:30, finie à 11:00) : enchaînée,
  // elle finit à 10:00, à l'heure ; SUD, attendue à 11:45, finit à 11:00.
  const tot = [dep('NO1', 'NORD', '10:30', { yc: 100 }), dep('SU1', 'SUD', LARGE, { yc: 100 }), dep('NO2', 'NORD', '11:15', { bc: 10 })];
  const tAvant = jouer(tot, [equipe(LISTE)], COUPEE), t = jouer(tot, [equipe(LISTE)]);
  assert.deepEqual([ordre(tAvant), tAvant.parClasse['NORD/BC'].retard, tAvant.indicateurs.enRetard], [BASE, 30, 1]);
  assert.deepEqual([ordre(t), t.parClasse['NORD/BC'].retard, t.indicateurs.enRetard], [ENCHAINE, 0, 0]);
});

test('deux commandes en retard : celle qui finirait plus tard suffit à bloquer', () => {
  // La liste : NORD, SUD, NORD, EST. SUD (attendue à 09:45) et EST (attendue à 10:45) sont en retard dans l'ordre de la
  // liste. NORD/BC enchaînée, EST finirait à la même heure, mais SUD à 11:00 au lieu de 10:00 : l'ordre de la liste.
  const vols = [...trois('10:30'), dep('ES1', 'EST', '11:30', { yc: 100 })], liste = [...LISTE, ['EST/YC']];
  const avant = jouer(vols, [equipe(liste)], COUPEE), r = jouer(vols, [equipe(liste)]);
  assert.deepEqual([avant.parClasse['SUD/YC'].retard, avant.parClasse['EST/YC'].retard, avant.indicateurs.enRetard], [15, 75, 2]);
  assert.deepEqual(ordre(r), [...BASE, ['EST/YC', '11:00', '12:00']]);
  assert.deepEqual(json(r), json(avant), 'la journée de la base, champ par champ');
});

test('une commande que son poste ne finit dans aucun des deux ordres ne bloque rien', () => {
  // Présente de 08:00 à 11:00 : le temps de trois commandes, pas de quatre. La liste : NORD, SUD, NORD, EST. EST, la
  // dernière, n'est finie ni dans l'ordre de la liste ni après NORD/BC enchaînée : elle ne finit pas « plus tard ».
  // SUD, attendue à 11:45, finit à 11:00 : l'équipe enchaîne.
  const vols = [...trois(LARGE), dep('ES1', 'EST', '11:30', { yc: 100 })], liste = [...LISTE, ['EST/YC']];
  const poste = { regime: { actif: true, seuils: [], presence: 180 } };
  const avant = jouer(vols, [equipe(liste, poste)], COUPEE), r = jouer(vols, [equipe(liste, poste)]);
  assert.deepEqual([ordre(avant), avant.indicateurs.pasFinies, avant.indicateurs.enRetard], [BASE, 1, 0]);
  assert.deepEqual([ordre(r), r.indicateurs.pasFinies, r.indicateurs.enRetard], [ENCHAINE, 1, 0]);
});

test('une commande déjà en retard, que son poste ne finirait plus : l’équipe n’enchaîne pas', () => {
  // Présente de 08:00 à 11:00. La liste : NORD, SUD, EST, NORD. EST, attendue à 10:45, finit à 11:00 dans l'ordre de la
  // liste, en retard de 15 min. NORD/BC enchaînée, elle ne serait plus finie du tout : l'ordre de la liste.
  const vols = [...trois(LARGE), dep('ES1', 'EST', '11:30', { yc: 100 })], liste = [['NORD/YC'], ['SUD/YC'], ['EST/YC'], ['NORD/BC']];
  const poste = { regime: { actif: true, seuils: [], presence: 180 } };
  const avant = jouer(vols, [equipe(liste, poste)], COUPEE), r = jouer(vols, [equipe(liste, poste)]);
  assert.deepEqual([ordre(avant), avant.parClasse['EST/YC'].retard], [[['NORD/YC', '08:00', '09:00'], ['SUD/YC', '09:00', '10:00'], ['EST/YC', '10:00', '11:00']], 15]);
  assert.deepEqual(json(r), json(avant), 'la journée de la base, champ par champ');
  // Avec une pause de 09:30 à 10:00 et un poste sans fin : SUD (attendue à 09:45) finit à 10:30 dans l'ordre de la liste,
  // déjà en retard ; après NORD/BC, elle finirait à 11:30. L'ordre de la liste.
  const pause = { pauses: [{ de: '09:30', a: '10:00' }] };
  const p = jouer(trois('10:30'), [equipe(LISTE, pause)]);
  assert.deepEqual(ordre(p), [['NORD/YC', '08:00', '09:00'], ['SUD/YC', '09:00', '10:30'], ['NORD/BC', '10:30', '11:30']]);
  assert.deepEqual(json(p), json(jouer(trois('10:30'), [equipe(LISTE, pause)], COUPEE)));
});

test('la condition compte ses pauses et la fin de son poste', () => {
  // Une pause de 09:30 à 10:00. SUD attendue à 11:00 : dans l'ordre de la base, finie à 10:30 ; après NORD/BC, à 11:30.
  // (Sans la pause, elle finirait à 11:00, à l'heure : c'est le premier test.)
  const pause = { pauses: [{ de: '09:30', a: '10:00' }] };
  const r = jouer(trois('11:45'), [equipe(LISTE, pause)]);
  assert.deepEqual(ordre(r), [['NORD/YC', '08:00', '09:00'], ['SUD/YC', '09:00', '10:30'], ['NORD/BC', '10:30', '11:30']]);
  assert.deepEqual(json(r), json(jouer(trois('11:45'), [equipe(LISTE, pause)], COUPEE)));
  // Un poste de 08:00 à 10:30 : elle n'a le temps que de deux commandes. SUD, à l'heure dans l'ordre de la base, ne
  // serait pas finie après NORD/BC : l'ordre de la base.
  const court = { regime: { actif: true, seuils: [], presence: 150 } };
  const c = jouer(trois(LARGE), [equipe(LISTE, court)]);
  assert.deepEqual(noms(c), ['NORD/YC', 'SUD/YC']);
  assert.deepEqual(json(c), json(jouer(trois(LARGE), [equipe(LISTE, court)], COUPEE)));
});

test('une équipe qui attend son lot suivant l’attend comme avant ; en ordre souple, la règle joue entre ses lots prêts', () => {
  // EST passe d'abord par la cuisine, qui la livre à 09:30. La liste : NORD, EST, NORD, SUD.
  const vols = [dep('NO1', 'NORD', '20:00', { yc: 100, bc: 10 }), dep('ES1', 'EST', '20:10', { yc: 100 }), dep('SU1', 'SUD', '20:20', { yc: 100 })];
  const chemins = { liaisons: [{ from: 'cuisine', to: 'prepa' }], parcours: [{ id: 'c1', nom: 'Prépa', noeuds: ['prepa'], liens: [] },
    { id: 'c2', nom: 'Cuisine puis prépa', noeuds: ['cuisine', 'prepa'], liens: [{ de: 'cuisine', vers: 'prepa' }] }],
    parcoursCabine: { YC: 'c1', BC: 'c1' }, parcoursClasse: { 'EST/YC': 'c2' } };
  const cuisine = equipe([['EST/YC']], { id: 'cu', nom: 'Cuisine', service: 'cuisine', debut: '08:30' });
  const liste = [['NORD/YC'], ['EST/YC'], ['NORD/BC'], ['SUD/YC']];
  // Ordre strict : à 09:00, son lot suivant (EST) n'est pas prêt. Elle l'attend, comme à la base ; la règle ne
  // joue qu'ensuite, quand le lot que son ordre prendrait est prêt.
  const strict = jouer(vols, [equipe(liste), cuisine], chemins);
  assert.deepEqual(ordre(strict), [['NORD/YC', '08:00', '09:00'], ['EST/YC', '09:30', '10:30'], ['NORD/BC', '10:30', '11:30'], ['SUD/YC', '11:30', '12:30']]);
  assert.deepEqual(json(strict), json(jouer(vols, [equipe(liste), cuisine], { ...chemins, ...COUPEE })));
  // Ordre souple : à 09:00, son ordre prendrait NORD/BC, le premier prêt (c'est aussi celui de la compagnie). À 10:00,
  // EST et SUD sont prêtes : EST, la première de la liste. La base donnait le même ordre.
  const souple = { ...chemins, ordreSouple: { actif: true } };
  assert.deepEqual(noms(jouer(vols, [equipe(liste), cuisine], souple)), ['NORD/YC', 'NORD/BC', 'EST/YC', 'SUD/YC']);
  assert.deepEqual(json(jouer(vols, [equipe(liste), cuisine], souple)), json(jouer(vols, [equipe(liste), cuisine], { ...souple, ...COUPEE })), 'rien à doubler : la journée de la base');
  // Ordre souple, la liste NORD, EST, SUD, NORD : à 09:00, son ordre prendrait SUD ; NORD/BC, de la compagnie, passe devant.
  const autre = [['NORD/YC'], ['EST/YC'], ['SUD/YC'], ['NORD/BC']];
  assert.deepEqual(noms(jouer(vols, [equipe(autre), cuisine], { ...souple, ...COUPEE })), ['NORD/YC', 'SUD/YC', 'EST/YC', 'NORD/BC']);
  assert.deepEqual(noms(jouer(vols, [equipe(autre), cuisine], souple)), ['NORD/YC', 'NORD/BC', 'EST/YC', 'SUD/YC']);
});

test('une commande qui n’est pas encore prête n’est pas protégée : la limite de ce que l’équipe sait', () => {
  // La liste : NORD, SUD, EST, NORD. EST passe par la cuisine, qui la livre à 09:30 ; elle est attendue à 11:15.
  // À 09:00, l'équipe ne connaît que ses commandes prêtes, SUD et NORD/BC : elle enchaîne NORD/BC. EST, prête entre-temps,
  // passe après SUD : finie à 12:00 au lieu de 11:00, en retard de 45 min. La base la finissait à l'heure.
  const vols = [dep('NO1', 'NORD', '20:00', { yc: 100, bc: 10 }), dep('SU1', 'SUD', '20:10', { yc: 100 }), dep('ES1', 'EST', '12:00', { yc: 100 })];
  const chemins = { liaisons: [{ from: 'cuisine', to: 'prepa' }], parcours: [{ id: 'c1', nom: 'Prépa', noeuds: ['prepa'], liens: [] },
    { id: 'c2', nom: 'Cuisine puis prépa', noeuds: ['cuisine', 'prepa'], liens: [{ de: 'cuisine', vers: 'prepa' }] }],
    parcoursCabine: { YC: 'c1', BC: 'c1' }, parcoursClasse: { 'EST/YC': 'c2' } };
  const unite = [equipe([['NORD/YC'], ['SUD/YC'], ['EST/YC'], ['NORD/BC']]), equipe([['EST/YC']], { id: 'cu', nom: 'Cuisine', service: 'cuisine', debut: '08:30' })];
  const avant = jouer(vols, unite, { ...chemins, ...COUPEE }), r = jouer(vols, unite, chemins);
  assert.deepEqual([ordre(avant).at(-2), avant.parClasse['EST/YC'].retard, avant.indicateurs.enRetard], [['EST/YC', '10:00', '11:00'], 0, 0]);
  assert.deepEqual(ordre(r), [['NORD/YC', '08:00', '09:00'], ['NORD/BC', '09:00', '10:00'], ['SUD/YC', '10:00', '11:00'], ['EST/YC', '11:00', '12:00']]);
  assert.deepEqual([r.parClasse['EST/YC'].retard, r.indicateurs.enRetard], [45, 1]);
});

test('en heures sup, la condition compte jusqu’à la fin du poste, heures sup comprises', () => {
  // Présente de 08:00 à 10:30, trois heures de travail. Avec 180 min d'heures sup permises, SUD (attendue à 11:45) finit
  // à 11:00 après NORD/BC : elle enchaîne. Avec 20 min seulement (poste fini à 10:50), SUD ne serait pas finie : l'ordre de la base.
  const court = { regime: { actif: true, seuils: [], presence: 150 } }, sup = plafond => ({ heuresSup: { actif: true, plafond } });
  const large = jouer(trois(LARGE), [equipe(LISTE, court)], sup(180));
  assert.deepEqual([ordre(large), vue(large).heuresSup, large.indicateurs.enRetard], [ENCHAINE, 30, 0]);
  assert.deepEqual(ordre(jouer(trois(LARGE), [equipe(LISTE, court)], { ...sup(180), ...COUPEE })), BASE);
  const juste = jouer(trois(LARGE), [equipe(LISTE, court)], sup(20));
  assert.deepEqual(noms(juste), ['NORD/YC', 'SUD/YC']);
  assert.deepEqual(json(juste), json(jouer(trois(LARGE), [equipe(LISTE, court)], { ...sup(20), ...COUPEE })));
});

test('un renfort présent compte dans la durée prévue', () => {
  // L'équipe « pr », seule, a trois heures de travail pour 2 h 30 de présence. « ma » (deux personnes) finit sa commande à
  // 08:30 et lui prête une personne : NORD/YC finit à 08:45, et chaque lot dure ensuite 30 min à deux. À 08:45, SUD est
  // attendue à 10:00 : avec le renfort, elle finit à 09:45 après NORD/BC, et l'équipe enchaîne ; comptée seule, elle
  // n'aurait pas fini avant la fin du poste, et l'équipe aurait gardé son ordre.
  const vols = [dep('NO1', 'NORD', '10:30', { yc: 100 }), dep('SU1', 'SUD', '10:45', { yc: 100 }), dep('NO2', 'NORD', '13:00', { bc: 10 }), dep('OU1', 'OUEST', '20:00', { yc: 100 })];
  const unite = [equipe([['OUEST/YC']], { id: 'ma', nom: 'ma', personnes: 2, regime: { actif: true, seuils: [], presence: 480 } }),
    equipe(LISTE, { regime: { actif: true, seuils: [], presence: 150 } })];
  const renforts = { renforts: { actif: true, efficacite: 1, delai: 0 } };
  const r = jouer(vols, unite, renforts);
  assert.equal(vue(r).renfortsRecus, 75, 'une personne de « ma », de 08:30 à 09:45');
  assert.deepEqual(ordre(r), [['NORD/YC', '08:00', '08:45'], ['NORD/BC', '08:45', '09:15'], ['SUD/YC', '09:15', '09:45']]);
  assert.equal(r.indicateurs.enRetard, 0);
  assert.deepEqual(ordre(jouer(vols, unite, { ...renforts, ...COUPEE })), [['NORD/YC', '08:00', '08:45'], ['SUD/YC', '08:45', '09:15'], ['NORD/BC', '09:15', '09:45']]);
  // Sans renfort (seule, de 08:00 à 10:30), SUD ne finirait pas après NORD/BC : l'ordre de la base.
  assert.deepEqual(json(jouer(vols, unite)), json(jouer(vols, unite, COUPEE)));
});

test('sur la ligne du robot : une commande que l’équipe d’avant a avancée en entier n’est plus à enchaîner ; entamée, elle s’enchaîne pour ce qu’il en reste', () => {
  // 60 plateaux à l'heure. Le matin fait EST (05:00 à 06:00), puis avance la dernière commande du soir, NORD/BC (deux vols
  // d'une heure), tant que le soir n'est pas arrivé. Le soir : NORD/YC, SUD/YC, NORD/BC.
  const presence = { actif: true, presence: 480, seuils: [] };
  const robot = (id, debut, lots) => ({ id, nom: id, service: 'robot', type: 'robot', debut, jour: 0, personnes: 3, personnesMin: 2, debit: 60, lots,
    pauses: [], regime: presence });
  // SUD est attendue à 10:15.
  const vols = [dep('ES1', 'EST', '18:00', { yc: 60 }), dep('NO1', 'NORD', '19:00', { yc: 60 }), dep('SU1', 'SUD', '11:00', { yc: 60 }),
    dep('NO2', 'NORD', '19:20', { bc: 60 }), dep('NO3', 'NORD', '19:30', { bc: 60 })];
  const ligne = (soir, plus = {}) => P.simuler({ vols, liaisons: [], bareme: {}, rendement: 1,
    ateliers: [robot('matin', '05:00', [['EST/YC']]), robot('soir', soir, [['NORD/YC'], ['SUD/YC'], ['NORD/BC']])], ...plus });
  const parts = r => r.lots.find(l => l.nom === 'NORD/BC').parts.map(x => [x.atelier, P.hhmm(x.debut), P.hhmm(x.fin), x.vols]);
  const faits = r => r.lots.filter(l => l.atelier === 'soir' && !l.parts && l.fin != null).map(l => [l.nom, P.hhmm(l.debut), P.hhmm(l.fin)]);
  // Le soir arrive à 07:30 : le matin a avancé NORD/BC en entier (06:00 à 08:00). Après NORD/YC, il n'en reste rien à
  // enchaîner : SUD, comme à la base.
  const entier = ligne('07:30');
  assert.deepEqual(parts(entier), [['matin', '06:00', '08:00', ['NO2', 'NO3']]]);
  assert.deepEqual(faits(entier), [['NORD/YC', '08:00', '09:00'], ['SUD/YC', '09:00', '10:00']]);
  assert.deepEqual(json(entier), json(ligne('07:30', COUPEE)));
  // Le soir arrive à 06:30 : le matin n'a avancé que le premier vol (06:00 à 07:00). Après NORD/YC (07:00 à 08:00), le
  // soir enchaîne ce qui reste de NORD/BC, une heure ; SUD finit à 10:00, attendue à 10:15. (Comptée pour ses deux
  // heures, NORD/BC aurait fait finir SUD à 11:00 : l'équipe aurait gardé son ordre.)
  const entame = ligne('06:30');
  assert.deepEqual(parts(entame), [['matin', '06:00', '07:00', ['NO2']], ['soir', '08:00', '09:00', ['NO3']]]);
  assert.deepEqual(faits(entame), [['NORD/YC', '07:00', '08:00'], ['SUD/YC', '09:00', '10:00']]);
  assert.equal(entame.indicateurs.enRetard, 0);
  const avant = ligne('06:30', COUPEE);
  assert.deepEqual(parts(avant), [['matin', '06:00', '07:00', ['NO2']], ['soir', '09:00', '10:00', ['NO3']]]);
  assert.deepEqual(faits(avant), [['NORD/YC', '07:00', '08:00'], ['SUD/YC', '08:00', '09:00']]);
});

test('un robot enchaîne de même, à son débit', () => {
  // 60 plateaux à l'heure : une heure par commande. La liste : NORD, SUD, NORD.
  const vols = [dep('NO1', 'NORD', '20:00', { yc: 60, bc: 60 }), dep('SU1', 'SUD', '20:10', { yc: 60 })];
  const robot = { id: 'ro', nom: 'Robot', service: 'robot', type: 'robot', debut: '08:00', jour: 0, personnes: 4, personnesMin: 1, debit: 60,
    lots: [['NORD/YC'], ['SUD/YC'], ['NORD/BC']], pauses: [], regime: { actif: false } };
  const lots = r => vue(r, 'ro').lots.filter(l => l.fin != null).map(l => l.nom);
  assert.deepEqual(lots(P.simuler({ vols, liaisons: [], bareme: {}, rendement: 1, ateliers: [robot], ...COUPEE })), ['NORD/YC', 'SUD/YC', 'NORD/BC']);
  assert.deepEqual(lots(P.simuler({ vols, liaisons: [], bareme: {}, rendement: 1, ateliers: [robot] })), ['NORD/YC', 'NORD/BC', 'SUD/YC']);
});

test('deux fois la même journée : le même résultat', () => {
  const une = () => JSON.stringify(jouer(trois(LARGE), [equipe(LISTE)]));
  assert.equal(une(), une());
  const vols = [dep('NO1', 'NORD', '20:00', { yc: 100, bc: 10 }), dep('SU1', 'SUD', '20:10', { yc: 100 }), dep('ES1', 'EST', '20:20', { yc: 100, bc: 10 }),
    dep('OU1', 'OUEST', '20:30', { yc: 100 })];
  const deux = () => JSON.stringify(jouer(vols, [equipe([['NORD/YC'], ['SUD/YC'], ['NORD/BC', 'EST/YC'], ['OUEST/YC'], ['EST/BC']], { personnes: 2 })]));
  assert.equal(deux(), deux());
});

test('l’interrupteur : `enchainer: false` coupe la règle ; rien, ou toute autre valeur, la laisse jouer', () => {
  const avec = plus => noms(jouer(trois(LARGE), [equipe(LISTE)], plus));
  assert.deepEqual(avec({ enchainer: false }), BASE.map(x => x[0]));
  for (const plus of [{}, { enchainer: true }, { enchainer: undefined }, { enchainer: null }]) assert.deepEqual(avec(plus), ENCHAINE.map(x => x[0]), JSON.stringify(plus));
});

/* ---- le handling, ses tournées et la plonge ---------------------------------- */

/* Quatre départs, NORD et SUD en alternance, et leurs avions de retour. La prépa, nombreuse, a tout fini la veille :
 * elle enchaîne (NORD, NORD, puis SUD), sans rien changer aux heures où le handling et la plonge travaillent. */
const ALTERNES = [dep('NO1', 'NORD', '09:00', { yc: 100 }), dep('SU1', 'SUD', '10:00', { yc: 100 }), dep('NO2', 'NORD', '11:00', { bc: 10 }),
  dep('SU2', 'SUD', '12:00', { bc: 10 }), ret('NO8', 'NORD', '06:00'), ret('SU8', 'SUD', '06:20'), ret('NO9', 'NORD', '06:40'), ret('SU9', 'SUD', '07:00')];
const veille = () => equipe([['NORD/YC'], ['SUD/YC'], ['NORD/BC'], ['SUD/BC']], { debut: '00:00', jour: -1, personnes: 10 });
const handling = p => ({ id: 'ha', nom: 'Handling', service: 'handling', type: 'handling', debut: '00:00', jour: 0, personnes: 0, pauses: [], lots: [],
  regime: { actif: false }, durees: { '*': 20 }, allers: { '*': 10 }, retours: { '*': 10 }, simultanes: 1, avance: 180, ...p });
const plonge = p => ({ id: 'pl', nom: 'Plonge', service: 'plonge', type: 'lavage', debut: '05:00', jour: 0, personnes: 2, pauses: [], lots: [],
  regime: { actif: true, seuils: [], presence: 600 }, tunnels: [{ nom: 'Tunnel 1', debit: 300, personnes: 2, actif: true }], ...p });
const journee = (ha, pl, plus = {}) => P.simuler({ vols: ALTERNES, liaisons: [{ from: 'prepa', to: 'handling' }], bareme: BAREME, rendement: 1,
  ateliers: [veille(), ha, pl], materiel: { actif: false, delaiRetour: 30 }, ...plus });
/** Ce que font le handling et la plonge : leurs vues, les vols chargés, les lavages. Sans `pret`, l'heure où la prépa a
 *  fini les commandes d'un vol, la veille : elle dit ce que la prépa a fait, pas ce que le handling fait. */
const aval = r => JSON.parse(JSON.stringify({ handling: vue(r, 'ha'), plonge: vue(r, 'pl'), vols: r.vols, lavages: r.lots.filter(l => l.atelier === 'pl') },
  (cle, valeur) => (cle === 'pret' ? undefined : valeur)));

test('le handling, ses tournées et la plonge gardent leur ordre : comme à la base', () => {
  const cas = { 'handling par vol, plonge par vol': [handling(), plonge({ parVol: true, durees: { '*': 30 } })],
    'handling 24 h/24 et ses tournées, plonge au débit': [handling({ handling24h: true, simultanes: 2 }), plonge()] };
  for (const [nom, [ha, pl]] of Object.entries(cas)) {
    const r = journee(ha, pl), avant = journee(ha, pl, COUPEE);
    assert.equal(r.ok, true, nom + ' : ' + JSON.stringify(r.anomalies));
    assert.deepEqual([noms(avant), noms(r)], [['NORD/YC', 'SUD/YC', 'NORD/BC', 'SUD/BC'], ['NORD/YC', 'NORD/BC', 'SUD/YC', 'SUD/BC']], nom + ' : la prépa, elle, enchaîne');
    assert.deepEqual(aval(r), aval(avant), nom);
    // Les vols se chargent dans l'ordre des départs, NORD et SUD en alternance : le handling n'enchaîne pas une compagnie.
    assert.deepEqual(r.vols.slice().sort((x, y) => x.debut - y.debut).map(v => v.id), ['NO1', 'SU1', 'NO2', 'SU2'], nom);
  }
  // La plonge par vol lave les retours dans l'ordre où ils arrivent, NORD et SUD en alternance.
  const parVol = journee(...cas['handling par vol, plonge par vol']);
  assert.deepEqual(parVol.lots.filter(l => l.retourVol).sort((x, y) => x.debut - y.debut).map(l => l.cie), ['NORD', 'SUD', 'NORD', 'SUD']);
  // Les tournées du handling 24 h/24 : une par départ, dans l'ordre des départs.
  const h24 = journee(...cas['handling 24 h/24 et ses tournées, plonge au débit']);
  assert.deepEqual(vue(h24, 'ha').tournees.flatMap(t => t.charges), ['NO1', 'SU1', 'NO2', 'SU2']);
});

/* ---- la règle coupée : la base, octet pour octet ------------------------------ */

/* Les empreintes (SHA-256) de ce que les outils rendaient avant la règle, sur le commit de départ du PROMPT 49 (bc2809b),
 * pour l'unité fictive, la grande unité fictive et l'unité non saturée (retouche 49.1) : une journée
 * (outils/simuler-journee.cjs) et le programme de trois jours (outils/simuler-periode.cjs). Elles se refont sur un arbre
 * d'avant la règle :
 *     node tests/enchainement-fictif.cjs --empreintes <cet arbre>
 */
const BASE_EMPREINTES = {
  fictive: { journee: 'c6470225405a648ce6aa7e862e20203d43c2c177e78e705519086671a40ea3a6', periode: 'a6eeb6e0a635d7fd49218954367fb80abff87e77a089acad133bc1fb11183f14' },
  grande: { journee: '60e38d762985b3207b8302a76d41044138c2e496973bda0607ce3cc51d114968', periode: '0f65cfb12251c6f510a09f1b72caf4079587c575e785c38df120f99dc2410251' },
  nonSaturee: { journee: 'f0f3aab81c1f58cf66d30928178e50a951172a9f8c81a1cb637e728e04369db2', periode: 'd424f693863b75f571ac13f98b181033d0e976277f50d6fe8853a0b95d5fecba' }
};

test('la règle coupée : le résultat de la base, octet pour octet, sur les unités fictives et leur programme de trois jours', async () => {
  assert.deepEqual(await E.empreintes(), BASE_EMPREINTES);
  // En marche, la règle change la journée et la période de l'unité non saturée (sinon la preuve ne prouverait rien).
  const r = await E.jouer('nonSaturee');
  assert.notEqual(E.empreinte(r.journee), BASE_EMPREINTES.nonSaturee.journee);
  assert.notEqual(E.empreinte(r.periode), BASE_EMPREINTES.nonSaturee.periode);
});

test('l’unité fictive et la grande, saturées : en marche, la règle n’y enchaîne plus rien — le résultat de la base, octet pour octet', async () => {
  // Avant la retouche 49.1, la règle y faisait passer un lot du Montage devant des commandes déjà en retard, qui
  // finissaient plus tard. Une commande déjà en retard est maintenant protégée : le Montage garde son ordre.
  for (const cle of ['fictive', 'grande']) {
    const r = await E.jouer(cle);
    assert.deepEqual({ journee: E.empreinte(r.journee), periode: E.empreinte(r.periode) }, BASE_EMPREINTES[cle], cle);
  }
});

test('deux fois la même unité fictive, par les outils : le même résultat', async () => {
  for (const cle of ['fictive', 'nonSaturee']) {
    const une = await E.jouer(cle), deux = await E.jouer(cle);
    assert.equal(E.empreinte(une), E.empreinte(deux), cle);
  }
});

/* ---- les outils : --sans-enchainer --------------------------------------------- */

test('les trois outils prennent --sans-enchainer ; leur sortie ne change pas de forme', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-sans-enchainer-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const f = (nom, texte) => { const x = path.join(dir, nom); fs.writeFileSync(x, texte); return x; };
  const outil = nom => path.join(__dirname, '..', 'outils', nom);
  const lancer = (nom, ...args) => spawnSync(process.execPath, [outil(nom), ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
  // L'unité non saturée : la règle y change la journée. Les noms de tests/enchainement-fictif.cjs : la sortie les porte.
  const U = E.UNITES.nonSaturee, sv = f('unite-fictive.json', JSON.stringify(U.sauvegarde())), jour = f('vols-fictifs.csv', U.jour()),
    trois = f('trois-jours-fictifs.csv', U.troisJours());

  // Une journée : avec l'option, la journée de la base ; sans elle, la règle joue. L'option se dit hors du JSON.
  const sans = lancer('simuler-journee.cjs', '--sans-enchainer', sv, jour), avec = lancer('simuler-journee.cjs', sv, jour);
  assert.equal(sans.status, 0, sans.stderr);
  assert.equal(E.empreinte(JSON.parse(sans.stdout)), BASE_EMPREINTES.nonSaturee.journee);
  assert.notEqual(E.empreinte(JSON.parse(avec.stdout)), BASE_EMPREINTES.nonSaturee.journee);
  assert.match(sans.stderr, /Règle d’enchaînement coupée \(--sans-enchainer\)/);
  assert.doesNotMatch(avec.stderr, /enchaînement/);
  assert.deepEqual(Object.keys(JSON.parse(sans.stdout)), Object.keys(JSON.parse(avec.stdout)));

  // Une période : de même.
  const pSans = lancer('simuler-periode.cjs', sv, trois, '--sans-enchainer'), pAvec = lancer('simuler-periode.cjs', sv, trois);
  assert.equal(pSans.status, 0, pSans.stderr);
  assert.equal(E.empreinte(JSON.parse(pSans.stdout)), BASE_EMPREINTES.nonSaturee.periode);
  assert.notEqual(E.empreinte(JSON.parse(pAvec.stdout)), BASE_EMPREINTES.nonSaturee.periode);
  assert.match(pSans.stderr, /Règle d’enchaînement coupée \(--sans-enchainer\)/);
  assert.doesNotMatch(pAvec.stderr, /enchaînement/);

  // Une option inconnue reste refusée.
  assert.notEqual(lancer('simuler-journee.cjs', '--sans-enchainement', sv, jour).status, 0);
  assert.notEqual(lancer('simuler-periode.cjs', sv, trois, '--sans-enchainement').status, 0);
  // Les trois usages la disent.
  for (const nom of ['simuler-journee.cjs', 'simuler-periode.cjs', 'caler-periode.cjs']) assert.match(lancer(nom).stderr, /\[--sans-enchainer\]/, nom);
});
