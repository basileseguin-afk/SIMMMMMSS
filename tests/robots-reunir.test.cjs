/* Évolution 47 (e) — réunir deux équipes de robot de la même ligne en une équipe à shifts (robots-reunir.js).
 *
 * 1. Le point : deux équipes de robot ou plus sur une ligne (même service, même jour, hors « ligne propre ») ; réunissables,
 *    avec le geste « Réunir en une équipe » ; leurs débits, minimums ou postes diffèrent : sans geste, « Réglez-les pareil
 *    d'abord » ; un jour avant la veille, ou plus de six shifts : sans geste non plus.
 * 2. Le geste : les shifts sont les équipes d'avant, par heure d'arrivée, avec leurs personnes (calculé reste calculé) ; les
 *    commandes, la réunion des leurs ; le nom, celui de la première sans son mot de shift ; ce qui nommait une équipe
 *    d'avant nomme la nouvelle ; ce que la première ne garde pas se dit avant.
 * 3. La grande unité fictive (test 1 du prompt), deux robots sur la ligne du service « prepa », bâtis ici : réunis, la ligne
 *    passe d'un shift au suivant sans s'arrêter, le shift qui part prend sa grande pause à la passation ; un shift calculé
 *    a ses personnes entre son minimum et ses postes ; ses personnes libres aident le montage, à la main, calculé :
 *    « 7 (8 sans le robot) » ; sans aide permise, rien ne baisse ; une pause sans shift pour la tenir arrête la ligne.
 * 4. Sans le geste, les deux équipes restent ce qu'elles sont : leur relais (M27) ne change pas.
 * Compagnies, vols, équipes et quantités fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const A = require('../moteur/apprendre.js');
const G = require('./grande-unite-fictive.cjs');
const SH = require('../shifts.js');
const RR = require('../robots-reunir.js');

const clone = x => JSON.parse(JSON.stringify(x));
const VOLS = UI.parseFlights(G.volsCsv(), { eta: true, spmlParCabine: true, date: true });

/** La grande unité fictive, le service « prepa » calculé ; son robot devient « Robot matin » et une équipe « Robot soir »
 *  arrive sur sa ligne à 09:00, avec les commandes de LAC (reprises au montage de LAC). */
function unite(o = {}) {
  const s = G.sauvegarde(), at = s.contenu['ory-ateliers-v1'];
  at.effectifs = { ...at.effectifs, prepa: 'calcule' };
  const rb = at.ateliers.find(a => a.id === 'rb');
  Object.assign(rb, { nom: 'Robot matin', effectif: 'fixe', personnes: 2, personnesMin: 2, personnesMax: 6, lots: [['EST/YC'], ['NORD/YC']] });
  at.ateliers.find(a => a.id === 'my-lac').lots = [];
  at.ateliers.splice(at.ateliers.indexOf(rb) + 1, 0, { ...clone(rb), id: 'rb2', nom: 'Robot soir', debut: '09:00', personnes: 3, lots: [['LAC/YC']], ...(o.soir || {}) });
  if (o.aide !== false) s.contenu['ory-modele-v1'].renforts = { actif: true };
  return s;
}
/** La sauvegarde après le geste : les équipes réunies, leurs shifts dans leur entrée. */
function reunie(s, calcule = () => false) {
  const etat = clone(s.contenu['ory-ateliers-v1']), r = RR.reunir(etat, 'prepa|0', calcule), apres = clone(s);
  const { shifts, ...equipes } = etat;
  apres.contenu['ory-ateliers-v1'] = equipes;
  apres.contenu['ory-shifts-v1'] = SH.enveloppe(shifts);
  return { apres, r, etat };
}
const jouer = s => P.simuler(J.argumentsDeLaJournee(s, VOLS));
const vue = (r, id) => r.ateliers.find(v => v.id === id);

test('le nom de l’équipe réunie : celui de la première, sans son mot de shift', () => {
  assert.deepEqual(RR.sansSonShift('Robot matin'), { base: 'Robot', mot: 'Matin' });
  assert.deepEqual(RR.sansSonShift('Robot · après-midi'), { base: 'Robot', mot: 'Après-midi' });
  assert.deepEqual(RR.sansSonShift('Ligne B - soir'), { base: 'Ligne B', mot: 'Soir' });
  assert.deepEqual(RR.sansSonShift('Robot'), { base: 'Robot', mot: '' });
  assert.deepEqual(RR.sansSonShift('Matin'), { base: 'Matin', mot: '' }, 'un nom qui n’est qu’un mot de shift le garde');
});

test('le point : deux équipes sur une ligne, réunissables, avec son geste ; leurs réglages diffèrent : sans geste', () => {
  const at = unite().contenu['ory-ateliers-v1'];
  const [g] = RR.lignes(at, () => false);
  assert.deepEqual([g.cle, g.equipes, g.nom, g.shifts, g.ecarts, g.refus], ['prepa|0', ['rb', 'rb2'], 'Robot', 2, [], '']);
  const p = RR.point(g, id => ({ prepa: 'Prépa' })[id]);
  assert.equal(p.niveau, 'information');
  assert.equal(p.titre, 'Robot : 2 équipes sur une ligne, réunissables en une à shifts.');
  assert.deepEqual(p.gestes, [{ action: 'robots-reunir', valeur: 'prepa|0', texte: 'Réunir en une équipe' }]);
  assert.match(p.detail, /« Robot matin » et « Robot soir » \(Prépa\) tiennent la même ligne/);
  assert.match(p.detail, /Un calage en place sera à refaire\./);

  for (const [champ, valeur, mot] of [['debit', 250, 'débits'], ['personnesMin', 3, 'minimums'], ['personnesMax', undefined, 'postes de travail']]) {
    const x = unite({ soir: { [champ]: valeur } }).contenu['ory-ateliers-v1'];
    if (valeur === undefined) delete x.ateliers.find(a => a.id === 'rb2')[champ];
    const [e] = RR.lignes(x, () => false), q = RR.point(e, id => id);
    assert.deepEqual(e.ecarts, [mot]);
    assert.equal(q.titre, 'Robot : 2 équipes sur une ligne, ' + mot + ' différents.');
    assert.deepEqual(q.gestes, [], 'pas de geste : rien n’est choisi à la place de l’utilisateur');
    assert.match(q.detail, /Réglez-les pareil d’abord/);
    assert.throws(() => RR.reunir(clone(x), 'prepa|0', () => false), /réglez-les pareil d’abord/);
  }
  // Une « ligne propre », un autre jour de travail : pas sur la même ligne.
  for (const autre of [{ lignePropre: true }, { jour: -1 }]) assert.deepEqual(RR.lignes(unite({ soir: autre }).contenu['ory-ateliers-v1'], () => false), []);
  // Avant la veille : un shift suivant n'y arrive pas.
  const tot = unite({ soir: { jour: -2 } }).contenu['ory-ateliers-v1'];
  tot.ateliers.find(a => a.id === 'rb').jour = -2;
  const [t] = RR.lignes(tot, () => false);
  assert.deepEqual([t.refus, RR.point(t, id => id).gestes], ['jour', []]);
});

test('réunir : les shifts par heure d’arrivée avec leurs personnes, les commandes réunies, les règles ⚡ suivies', () => {
  const s = unite(), at = s.contenu['ory-ateliers-v1'];
  // Une équipe du montage renvoie vers « Robot soir » quand sa compagnie n'a pas assez de vols (une règle ⚡).
  at.ateliers.find(a => a.id === 'mo').condition = { cie: 'LAC', seuil: 2, mesure: 'vols', sinon: 'rb2', absorbe: true };
  const [g] = RR.lignes(at, () => false);
  assert.deepEqual(g.suivent, ['mo']);
  assert.match(RR.point(g, id => id).detail, /1 règle ⚡ qui la nomme nommera « Robot »\./);
  const etat = clone(at), r = RR.reunir(etat, 'prepa|0', x => x.id === 'rb2');
  assert.deepEqual(r, { id: 'rb', nom: 'Robot', equipes: ['rb', 'rb2'], shifts: 2 });
  assert.deepEqual(etat.shifts.rb, [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Soir', debut: '09:00', jour: 0, personnes: null }], 'calculée, elle le reste');
  const rb = etat.ateliers.find(a => a.id === 'rb');
  assert.deepEqual([rb.nom, rb.debut, rb.personnes, rb.lots], ['Robot', '03:00', 2, [['EST/YC'], ['NORD/YC'], ['LAC/YC']]]);
  assert.equal(etat.ateliers.some(a => a.id === 'rb2'), false);
  assert.equal(etat.ateliers.find(a => a.id === 'mo').condition.sinon, 'rb');
  // Saisie, elle reste saisie ; l'ordre d'arrivée décide, pas l'ordre de la liste.
  const inverse = clone(at);
  inverse.ateliers.find(a => a.id === 'rb2').debut = '01:00';
  RR.reunir(inverse, 'prepa|0', () => false);
  assert.deepEqual(inverse.ateliers.filter(a => a.type === 'robot').map(a => [a.id, a.nom, a.debut, a.personnes]), [['rb2', 'Robot', '01:00', 3]]);
  assert.deepEqual(inverse.shifts.rb2, [{ nom: 'Soir' }, { id: 'rb2-s2', nom: 'Matin', debut: '03:00', jour: 0, personnes: 2 }]);
  // Ce que la première ne garde pas se dit avant : les jours de la seconde.
  const jours = clone(at);
  jours.ateliers.find(a => a.id === 'rb2').condition = { cie: 'LAC', seuil: 1, mesure: 'vols' };
  const [h] = RR.lignes(jours, () => false);
  assert.deepEqual(h.perdus, [{ equipe: 'rb2', nom: 'Robot soir', quoi: ['ses jours de travail'] }]);
  assert.match(RR.point(h, id => id).detail, /« Robot soir » perd ses jours de travail\./);
  // Des arrêts de la ligne qui diffèrent : la seconde perd les siens, dit avant.
  const arrets = clone(at);
  arrets.ateliers.find(a => a.id === 'rb2').arretsLigne = [{ de: '12:15', a: '13:00' }];
  assert.deepEqual(RR.lignes(arrets, () => false)[0].perdus, [{ equipe: 'rb2', nom: 'Robot soir', quoi: ['ses arrêts de la ligne'] }]);
  // La règle ⚡ de la première nomme la seconde : elle tomberait (elle se nommerait elle-même) ; le point le dit, la
  // règle ne « suit » pas, et le geste la retire.
  const propre = clone(unite().contenu['ory-ateliers-v1']);
  propre.ateliers.find(a => a.id === 'rb').condition = { cie: 'EST', seuil: 2, mesure: 'vols', sinon: 'rb2', absorbe: true };
  const [k] = RR.lignes(propre, () => false);
  assert.deepEqual([k.suivent, k.perdus.map(x => x.equipe)], [[], ['rb']]);
  assert.match(RR.point(k, id => id).detail, /« Robot matin » perd sa règle ⚡, qui nomme une équipe réunie avec elle\./);
  assert.doesNotMatch(RR.point(k, id => id).detail, /règle ⚡ qui la nomme/);
  RR.reunir(propre, 'prepa|0', () => false);
  assert.equal(propre.ateliers.find(a => a.id === 'rb').condition, undefined);
});

test('deux équipes la veille, à 06:00 et à 13:30, réunies : « Matin » et « Après-midi », la veille n’est pas la nuit', () => {
  const at = unite({ soir: { nom: 'Robot B', debut: '13:30', jour: -1 } }).contenu['ory-ateliers-v1'];
  Object.assign(at.ateliers.find(a => a.id === 'rb'), { nom: 'Robot A', debut: '06:00', jour: -1 });
  const [g] = RR.lignes(at, () => false);
  assert.deepEqual([g.cle, g.equipes, g.refus], ['prepa|-1', ['rb', 'rb2'], '']);
  const etat = clone(at);
  RR.reunir(etat, 'prepa|-1', () => false);
  assert.deepEqual(etat.shifts.rb.map(s => [s.nom, s.debut, s.jour]), [['Matin', undefined, undefined], ['Après-midi', '13:30', -1]]);
  // Le mot de shift du nom d'une équipe l'emporte toujours sur le défaut.
  const nommees = clone(at);
  nommees.ateliers.find(a => a.id === 'rb').nom = 'Robot nuit';
  RR.reunir(nommees, 'prepa|-1', () => false);
  assert.deepEqual(nommees.shifts.rb.map(s => s.nom), ['Nuit', 'Après-midi']);
});

test('réunies, un nom tiré d’une équipe qui ferait plus de 30 caractères prend le nom par défaut de son heure (évolution 48 b)', () => {
  // « Robot soir » a déjà ses shifts, venus d'une sauvegarde d'avant : leurs noms font 34 et 36 caractères.
  const at = unite().contenu['ory-ateliers-v1'], long = 'Relève de la ligne du soir, côté B';
  const etat = { ...clone(at), shifts: { rb2: [{ nom: long }, { id: 'rb2-s2', nom: 'Relève de la nuit, quai des chariots', debut: '17:00', jour: 0, personnes: 2 }] } };
  RR.reunir(etat, 'prepa|0', () => false);
  assert.deepEqual(etat.shifts.rb.map(s => [s.nom, s.debut]), [['Matin', undefined], ['Matin 2', '09:00'], ['Après-midi', '17:00']]);
  assert.ok(etat.shifts.rb.every(s => s.nom.length <= SH.NOM_MAX));
  // 30 caractères : le nom reste.
  const trente = { ...clone(at), shifts: { rb2: [{ nom: long.slice(0, 30) }, { id: 'rb2-s2', nom: 'Nuit', debut: '17:00', jour: 0, personnes: 2 }] } };
  RR.reunir(trente, 'prepa|0', () => false);
  assert.deepEqual(trente.shifts.rb.map(s => s.nom), ['Matin', long.slice(0, 30), 'Nuit']);
  // Le mot de shift tiré du nom d'une équipe tient toujours : « Robot soir » → « Soir ».
  const mots = clone(at);
  RR.reunir(mots, 'prepa|0', () => false);
  assert.deepEqual(mots.shifts.rb.map(s => s.nom), ['Matin', 'Soir']);
});

test('une équipe qui a déjà ses shifts les apporte ; au-delà de six, le point le dit sans geste', () => {
  const at = unite().contenu['ory-ateliers-v1'];
  const etat = { ...clone(at), shifts: { rb2: [{ nom: 'Soir' }, { id: 'rb2-s2', nom: 'Nuit', debut: '17:00', jour: 0, personnes: 2 }] } };
  RR.reunir(etat, 'prepa|0', () => false);
  assert.deepEqual(etat.shifts.rb.map(s => [s.id, s.nom, s.debut]), [[undefined, 'Matin', undefined], ['rb-s2', 'Soir', '09:00'], ['rb-s3', 'Nuit', '17:00']]);
  assert.equal(etat.shifts.rb2, undefined);
  const trop = { ...clone(at), shifts: { rb2: [{ nom: 'A' }].concat([10, 11, 12, 13, 14].map((h, k) => ({ id: 'rb2-s' + (k + 2), nom: 'S' + k, debut: h + ':00', jour: 0, personnes: 1 }))) } };
  const [g] = RR.lignes(trop, () => false);
  assert.deepEqual([g.shifts, g.refus, RR.point(g, id => id).gestes], [7, 'trop', []]);
});

test('grande unité fictive : réunies, la ligne passe d’un shift au suivant, l’aide va au montage, « 7 (8 sans le robot) »', () => {
  const avant = jouer(unite());
  assert.equal(avant.ok, true);
  // Sans le geste, deux équipes : la seconde reprend la ligne à son heure (M27).
  assert.deepEqual(avant.lots.filter(l => /^rb/.test(l.atelier)).map(l => [l.atelier, l.nom]), [['rb', 'EST/YC'], ['rb', 'NORD/YC'], ['rb2', 'LAC/YC']]);

  const { apres } = reunie(unite());
  const r = jouer(apres);
  assert.equal(r.ok, true);
  assert.deepEqual(r.ateliers.filter(v => v.shift).map(v => [v.id, v.nom, v.personnes]), [['rb', 'Robot · matin', 2], ['rb-s2', 'Robot · soir', 3]]);
  // La passation, au bout d'un vol après l'arrivée du soir : la ligne ne s'arrête pas.
  const lac = r.lots.find(l => l.nom === 'LAC/YC');
  assert.deepEqual(lac.parts.map(p => [p.atelier, P.hhmm(p.debut), P.hhmm(p.fin)]), [['rb', '08:35', '09:23'], ['rb-s2', '09:23', '09:47']]);
  // Le matin prend sa grande pause à la passation.
  const matin = vue(r, 'rb');
  assert.ok(matin.pausesPrises.some(p => P.hhmm(p.de) === '09:23' && p.a - p.de >= 45), JSON.stringify(matin.pausesPrises));
  assert.equal(P.hhmm(matin.ligneFinie), '09:47');
  // Libres, leurs personnes aident le montage (le service de la grille), qui compte l'aide prévue.
  assert.ok(vue(r, 'rb-s2').aidesDonnees.length > 0 && vue(r, 'rb-s2').aidesDonnees.every(x => vue(r, x.vers).service === 'prepa'));
  assert.deepEqual([r.effectifs.mo.personnes, r.effectifs.mo.sansAide, r.effectifs.mo.aidePrevue.equipes], [7, 8, ['rb']]);
  // Une pause du matin sans autre shift pour tenir la ligne l'arrête : 15 min sur NORD/YC.
  assert.equal(r.lots.find(l => l.nom === 'NORD/YC').arret, 15);
});

test('grande unité fictive : un shift calculé a ses personnes entre son minimum et ses postes ; sans aide permise, rien ne baisse', () => {
  const s = unite({ soir: { effectif: 'calcule' } });
  const r = jouer(reunie(s, x => x.id === 'rb2').apres);
  const soir = vue(r, 'rb-s2');
  assert.ok(soir.personnes >= 2 && soir.personnes <= 6, String(soir.personnes));
  const sans = jouer(reunie(unite({ aide: false })).apres);
  assert.equal(sans.ok, true);
  assert.deepEqual(Object.values(sans.effectifs || {}).filter(e => e.sansAide), []);
  assert.deepEqual(sans.renforts || [], []);
});

test('un calage en place est à refaire après la réunion ; sans shifts, sa signature est celle d’avant', () => {
  const s = unite(), sig = x => A.signatureDuCalage(x, []);
  const avant = sig(s), apres = sig(reunie(s).apres);
  assert.deepEqual(A.aRefaire(avant, apres).parties, ['equipes']);
  // L'entrée des shifts compte avec les équipes ; une sauvegarde sans elle garde sa signature d'avant.
  const sansEntree = clone(s);
  assert.equal(sig(sansEntree).empreinte, avant.empreinte);
  sansEntree.contenu['ory-shifts-v1'] = SH.enveloppe({});
  assert.equal(sig(sansEntree).empreinte, avant.empreinte, 'une entrée sans shifts : la signature d’avant');
  const plus = reunie(s).apres;
  plus.contenu['ory-shifts-v1'].equipes.rb[1].personnes = 4;
  assert.deepEqual(A.aRefaire(sig(reunie(s).apres), sig(plus)).parties, ['equipes']);
});
