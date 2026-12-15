/* Évolution 47 (d) — ce que les pages lisent du robot à shifts, sans navigateur.
 *
 * 1. Le moteur garde, hors du résultat qu'on lit ou qu'on garde (des propriétés non énumérables : ni Object.keys ni
 *    JSON ne les voient), l'aide reçue et donnée de chaque équipe et les arrêts d'une ligne sous son minimum.
 * 2. Le Planning : « 5 pers. (6 sans le robot) », « + 7 du robot », les renforts nommés dans le panneau d'une barre,
 *    l'arrêt « Arrêtée de 10:30 à 10:57 : 3 personnes pour un minimum de 4 », la bande de l'amont sans l'arrêt.
 * 3. La fiche du Robot : « Ce jour-là » et la phrase « Ligne finie : … ».
 * 4. La Synthèse : « matin 3 · après-midi 4 », « ligne finie à 11:15 », « 5 pers. (6 sans le robot) · reçoit … »,
 *    le total aussi sans l'aide ; sans robot à shifts, le même tableau qu'avant, caractère pour caractère.
 *
 * Des journées fictives : compagnies (XC, XM), vols et équipes inventés ; l'unité fictive des tests. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const I = require('../moteur/indicateurs.js');
const R = require('../moteur/reponses.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const SV = require('../synthese-vue.js');
const PE = require('../planning-ensemble.js');
const FR = require('../fiche-robot.js');

const h = s => P.minutes(s);
const vol = (id, cie, std, yc) => ({ id, cie, sens: 'DEP', std: h(std), bc: 0, pc: 0, yc });
const serie = (cie, n, yc) => Array.from({ length: n }, (_, i) => vol(cie + (i + 1), cie, String(18 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'), yc));
const REGIME = { actif: true, presence: 480, seuils: [{ apres: 180, duree: 15 }, { apres: 360, duree: 45 }] };
// Le robot : le matin à 05:00 (3 personnes), l'après-midi à 09:00 (4) ; le montage à la main, calculé, à 08:00 (le cas de 47 c).
const robot = p => ({ id: 'rb', nom: 'Robot', service: 'robot', type: 'robot', debut: '05:00', jour: 0, personnes: 3, personnesMin: 2, debit: 60,
  lots: [['XC/YC']], pauses: [], regime: REGIME, shifts: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Après-midi', debut: '09:00', jour: 0, personnes: 4 }], ...p });
const montage = p => ({ id: 'mo', nom: 'Montage', service: 'montage', type: 'manuel', debut: '08:00', jour: 0, personnes: 2, lots: [['XM/YC']], pauses: [], regime: REGIME, ...p });
const AIDE = { actif: true, polyvalence: { robot: ['montage'] } };
const jouer = (ateliers, p) => {
  const args = { vols: serie('XC', 6, 60).concat(serie('XM', 8, 100)), liaisons: [], bareme: { montage: { 'XM/YC': 300 }, cuisine: { 'XC/YC': 80 } },
    rendement: 1, effectifCalcule: ['montage'], ateliers, noms: { robot: 'Robot', montage: 'Montage' }, ...p };
  const r = P.simuler(args), k = I.journee(r, args);
  return { r, rep: R.reponses(r, args, { k }) };
};
const vue = (r, id) => r.ateliers.find(v => v.id === id);
const petits = html => (html.match(/<small class="sy-(?:shifts|aidee|finie)">[^<]*<\/small>/g) || []);

/** La chaîne « Montage EST » de l'unité fictive (`mo2`), 3 personnes dès 09:30, minimum 4, les renforts actifs (évolution 45 b). */
function chaineFictive(min = 4) {
  const s = F.sauvegardeFictive(), mo2 = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo2');
  delete mo2.condition; Object.assign(mo2, { personnes: 3, debut: '09:30', tapis: true, personnesMin: min, personnesMax: 20 });
  s.contenu['ory-modele-v1'].renforts = { actif: true };
  return P.simuler(J.argumentsDeLaJournee(s, UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true })));
}

test('le moteur garde l’aide et les arrêts hors du résultat : ni Object.keys ni JSON ne les voient', () => {
  const { r } = jouer([robot(), montage()], { renforts: AIDE });
  const mo = vue(r, 'mo'), rb = vue(r, 'rb');
  assert.equal(mo.aidesRecues.length, 7, 'trois personnes du matin, quatre de l’après-midi');
  assert.deepEqual([...new Set(mo.aidesRecues.map(x => [x.de, x.nom, x.robot, x.vers].join(' ')))], ['rb Robot true mo', 'rb-s2 Robot true mo']);
  assert.ok(mo.aidesRecues.every(x => x.fin > x.debut), 'chaque aide a fini, après son début');
  assert.equal(rb.aidesDonnees.length, 3);
  for (const o of [mo, rb]) assert.ok(!Object.keys(o).some(c => c === 'aidesRecues' || c === 'aidesDonnees'));
  assert.ok(!/aidesRecues|aidesDonnees|"arrets"/.test(JSON.stringify(r)), 'le résultat gardé ne change pas');

  const c = chaineFictive(), l = c.lots.find(x => x.atelier === 'mo2');
  assert.deepEqual([P.hhmm(l.debut), P.hhmm(l.fin), Math.round(l.attente)], ['10:00', '11:15', 57]);
  assert.deepEqual(l.arrets.map(x => [P.hhmm(x.de), P.hhmm(x.a), x.personnes, x.minimum]), [['09:30', '10:00', 3, 4], ['10:30', '10:57', 3, 4]]);
  assert.ok(!Object.keys(l).includes('arrets'));
});

test('le Planning : les personnes sans l’aide, l’aide reçue, les renforts nommés, l’arrêt et l’amont à part', () => {
  const { r } = jouer([robot(), montage()], { renforts: AIDE });
  const mo = vue(r, 'mo'), rb = vue(r, 'rb'), s2 = vue(r, 'rb-s2');
  assert.equal(PE.motsDesPersonnes(mo, r), '5 pers. (6 sans le robot)');
  assert.equal(PE.motsDesPersonnes(mo), '5 pers.', 'sans résultat : comme avant');
  assert.equal(PE.motsDesPersonnes(rb, r), '3 pers.');
  assert.equal(PE.motsDesPersonnes(mo, { effectifs: { mo: { sansAide: 6, aidePrevue: { equipes: ['rb', 'r2'] } } } }), '5 pers. (6 sans l’aide)');
  assert.equal(PE.motsDeLAideRecue(PE.aideRecue(mo)), '+ 7 du robot');
  assert.equal(PE.aideRecue(rb), null);
  assert.equal(PE.motsDuLot(mo.lots[0], mo), 'De 08:00 à 14:08, 5 personnes + 7 renforts (Robot)');
  assert.deepEqual(PE.aideDonnee(rb, r.ateliers).map(x => [P.hhmm(x.de), P.hhmm(x.a), x.personnes, x.vers]), [['10:10', '13:00', 3, ['montage']]]);
  assert.deepEqual(PE.aideDonnee(s2, r.ateliers).map(x => [P.hhmm(x.de), P.hhmm(x.a), x.personnes, x.vers]), [['11:25', '14:08', 4, ['montage']]]);
  assert.deepEqual([PE.ligneFinieSur(rb), P.hhmm(PE.ligneFinieSur(s2))], [null, '11:15']);

  const c = chaineFictive(), mo2 = vue(c, 'mo2'), l = c.lots.find(x => x.atelier === 'mo2');
  assert.deepEqual(PE.arretsDuLot(l).map(PE.motsDeLArret), ['Arrêtée de 09:30 à 10:00 : 3 personnes pour un minimum de 4', 'Arrêtée de 10:30 à 10:57 : 3 personnes pour un minimum de 4']);
  assert.ok(PE.attenteAmont(l) < 0.5, 'toute son attente est sous le minimum');
  assert.equal(PE.attenteDuLot(l, mo2, c), null, 'aucune bande « attend l’amont »');
  assert.equal(PE.motsDuLot(l, mo2), 'De 10:00 à 11:15, 3 personnes + 3 renforts (Robot, Montage)');
  // Un lot sans relevé (un résultat relu d'un fichier) : comme avant.
  assert.deepEqual([PE.arretsDuLot({ attente: 20 }), PE.attenteAmont({ attente: 20 })], [[], 20]);
  // Minimum 12 : les renforts n'y suffisent jamais, la chaîne ne tourne pas. Ses arrêts se lisent ; son attente (celle
  // d'avant, qui ne les compte pas) n'en est pas diminuée.
  const jamais = chaineFictive(12).lots.find(x => x.atelier === 'mo2');
  assert.deepEqual([jamais.impossible, jamais.arretsHorsAttente, Object.keys(jamais).includes('arretsHorsAttente')], [true, true, false]);
  assert.deepEqual(PE.arretsDuLot(jamais).map(x => [P.hhmm(x.de), P.hhmm(x.a), x.personnes]).slice(0, 2), [['09:30', '10:00', 3], ['10:00', '10:30', 5]]);
  const seul = { attente: 40, arrets: [{ de: 600, a: 630, personnes: 3, minimum: 4 }] };
  assert.equal(PE.attenteAmont(seul), 10);
  assert.equal(PE.attenteAmont({ ...seul, arretsHorsAttente: true }), 40);
});

test('la fiche du Robot : ce que chaque shift a fait ce jour-là ; où vont ses personnes la ligne finie', () => {
  const { r } = jouer([robot(), montage()], { renforts: AIDE });
  assert.equal(FR.ceJourLa(r, 'rb'), '3 pers. · ligne de 05:00 à 09:15');
  assert.equal(FR.ceJourLa(r, 'rb-s2'), '4 pers. · ligne finie à 11:15');
  assert.equal(FR.ceJourLa(null, 'rb'), null);
  const ateliers = [robot(), montage(), { id: 'pr', service: 'prepa', type: 'manuel' }];
  const o = { ateliers, polyvalence: { robot: ['montage', 'prepa'] }, familles: {}, renforts: true, nom: id => ({ montage: 'Montage', prepa: 'Prépa' })[id] };
  assert.deepEqual(FR.servicesAides(robot(), o), ['montage', 'prepa']);
  assert.equal(FR.phraseDeLAide(robot(), o), 'Ligne finie : ses personnes vont aider Montage et Prépa.');
  assert.equal(FR.phraseDeLAide(robot(), { ...o, renforts: false }), 'Ligne finie : ses personnes n’aident pas, les renforts ne sont pas permis.');
  assert.equal(FR.phraseDeLAide(robot(), { ...o, polyvalence: {} }), 'Ligne finie : ses personnes n’ont aucun service à aider.');
});

test('la fiche du Robot : « Ses shifts », le premier avec les champs de l’équipe, les suivants avec les leurs', () => {
  const etat = { ateliers: [robot({ shifts: undefined }), montage()], shifts: { rb: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Après-midi', debut: '09:00', jour: 0, personnes: 4 }] } };
  const html = FR.tableau(etat.ateliers[0], { etat, calcule: () => false, resultat: null });
  assert.equal((html.match(/<tr data-sh-rangee=/g) || []).length, 2);
  assert.match(html, /<input [^>]*value="05:00" data-at-champ="debut"/, 'le premier : l’heure de l’équipe');
  assert.match(html, /<div class="se-sh-p1"><\/div>/, 'le premier : la place des champs d’effectif de l’équipe, que la fiche y range');
  assert.match(html, /value="09:00" data-sh-equipe="rb" data-sh-id="rb-s2" data-sh-champ="debut"/);
  assert.equal((html.match(/data-sh-retirer/g) || []).length, 2);
  assert.match(html, /\+ Ajouter un shift/);
  // Une seule rangée : rien à retirer.
  const seul = FR.tableau(etat.ateliers[0], { etat: { ateliers: etat.ateliers }, calcule: () => false, resultat: null });
  assert.equal((seul.match(/<tr data-sh-rangee=/g) || []).length, 1);
  assert.doesNotMatch(seul, /data-sh-retirer/);
});

test('la Synthèse : le robot shift par shift, la ligne finie, l’équipe aidée et le total sans l’aide, en huit colonnes', () => {
  const { r, rep } = jouer([robot(), montage()], { renforts: AIDE });
  const t = SV.tableau(rep, ['robot', 'montage'], r);
  assert.deepEqual(petits(t), ['<small class="sy-shifts">matin 3 · après-midi 4</small>', '<small class="sy-finie">ligne finie à 11:15</small>',
    '<small class="sy-aidee">5 pers. (6 sans le robot) · reçoit 7 pers. dès 10:10</small>']);
  assert.equal((t.match(/<th scope="col"/g) || []).length, 8);
  assert.equal(SV.chiffres(rep, r)[1].valeur, '12<span class="sy-sur"> (13 sans le robot)</span>');
  // Sans le résultat : le tableau et les chiffres d'avant.
  assert.deepEqual(petits(SV.tableau(rep, ['robot', 'montage'])), []);
  assert.equal(SV.chiffres(rep)[1].valeur, '12');
});

test('sans robot à shifts, la Synthèse est celle d’avant, caractère pour caractère', () => {
  for (const renforts of [undefined, AIDE]) {
    const { r, rep } = jouer([robot({ shifts: undefined }), montage()], { renforts });
    assert.equal(SV.tableau(rep, ['robot', 'montage'], r), SV.tableau(rep, ['robot', 'montage']));
    assert.deepEqual(SV.chiffres(rep, r), SV.chiffres(rep));
  }
});
