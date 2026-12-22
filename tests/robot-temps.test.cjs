/* Évolution 54 (e) — un robot dit ce que règle son débit, et ce que règlent ses temps. L'onglet « Temps par vol » d'un
 * service Robot (robot-temps.js) : une rangée par commande du robot, cinq colonnes sous deux titres ; « Plateaux par vol »
 * et « Durée d'un vol » calculés, le débit et le temps par vol des personnes saisis ou repris. Le calcul le confirme : le
 * débit change la durée de la ligne, le temps par vol ne change que les personnes. Le récap des temps et la fiche d'une
 * commande disent la même chose, avec les mêmes mots. Unité, vols, compagnies et équipes fictifs
 * (tests/robot-temps-fictif.cjs). */
const test = require('node:test');
const assert = require('node:assert/strict');
const RT = require('../robot-temps.js');
const RF = require('./robot-temps-fictif.cjs');
const J = require('../moteur/journee.js');
const P = require('../moteur/production.js');
const UI = require('../ui-model.js');
const CO = require('../compagnies.js');
const E = require('../mots/echanges.js');
const CR = require('../commandes-recap.js');
const CF = require('../commande-fiche.js');

/** La journée de l'unité fictive, comme la page la calcule ; `regler(sauvegarde)` la change d'abord. */
function journee(regler = () => {}) {
  const s = RF.sauvegarde();
  regler(s);
  const p = UI.parseFlights(RF.csv(), { eta: true, spmlParCabine: true }), pret = CO.preparerSauvegarde(s, p.flights || p);
  const args = J.argumentsDeLaJournee(pret.sauvegarde, pret.vols);
  return { s: pret.sauvegarde, args, r: P.simuler(args) };
}
const robotDe = s => s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === RF.EQUIPE);
const baremeDe = s => s.contenu['ory-modele-v1'].bareme[RF.SERVICE];
/** Les rangées de l'onglet, sur la journée calculée. */
const rangeesDe = (j, parCompagnie = false) => RT.rangees({ robots: [robotDe(j.s)], classes: j.r.classes, bareme: baremeDe(j.s), parCompagnie });
const texte = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const lignesDuRobot = r => r.lots.filter(l => l.atelier === RF.EQUIPE).map(l => Math.round(l.duree));

test('la maquette : 240 plateaux à 300 par heure donnent 48 min ; 180, 36 min ; le débit vide reprend celui du robot', () => {
  const l = rangeesDe(journee());
  assert.deepEqual(l.map(x => [x.libelle, x.plateaux, x.debit, x.debitPropre, RT.duree(x.duree)]),
    [['NORD · Économie', 240, 300, null, '48 min'], ['EST · Économie', 180, 300, null, '36 min']]);
  // Les deux commandes partagent un temps par vol (une valeur par classe) : un seul champ, sur leurs deux rangées.
  assert.deepEqual(l.map(x => [x.temps.cle, x.temps.saisi, x.groupe]), [['*/YC', RF.TEMPS, 2], ['*/YC', RF.TEMPS, 0]]);
});

test('le tableau : deux titres au-dessus, cinq colonnes ; le calculé en texte, le débit et le temps dans leurs champs', () => {
  const j = journee(), h = RT.html({ service: RF.SERVICE, nomService: 'Montage bis', robots: [robotDe(j.s)], classes: j.r.classes, bareme: baremeDe(j.s),
    parCompagnie: false, calcule: () => true });
  assert.match(h, /<th scope="colgroup" colspan="3" class="rt-g-ligne">La ligne : combien de temps<\/th><th scope="colgroup" class="rt-g-autour">Autour : combien de personnes<\/th>/);
  const cols = [...h.matchAll(/<th scope="col"[^>]*>([^<]+)<\/th>/g)].map(m => m[1]);
  assert.deepEqual(cols, ['Commande', 'Plateaux par vol', 'Débit, plateaux / h', 'Durée d’un vol', 'Temps par vol des personnes, en heures']);
  assert.ok(cols.length <= 7, 'règle 8 : sept colonnes au plus');
  assert.match(h, /<p class="rt-phrase">Le débit donne la durée de la ligne ; le temps par vol des personnes donne leur nombre\.<\/p>/);
  // Règle 14 : le calculé est du texte, sans champ ; le débit vide montre celui du robot, repris (son texte d'attente).
  assert.match(h, /data-rt="plateaux">240<\/td>/);
  assert.match(h, /data-rt="duree">48 min<\/td>/);
  const debits = [...h.matchAll(/<input[^>]*data-rg-champ="recap-debit"[^>]*>/g)].map(m => m[0]);
  assert.equal(debits.length, 2);
  for (const d of debits) { assert.match(d, /value=""/); assert.match(d, /placeholder="300"/); assert.match(d, new RegExp('data-atelier="' + RF.EQUIPE + '"')); }
  // Le temps écrit le même barème qu'aujourd'hui (le champ « heures » de reglages.js), en heures : 2 h par vol.
  const temps = [...h.matchAll(/<td class="rt-champ rt-autour" data-rt="temps"( rowspan="(\d)")?>\s*<input[^>]*>/g)];
  assert.equal(temps.length, 1, 'un seul champ pour la classe');
  assert.equal(temps[0][2], '2', 'il couvre ses deux rangées');
  assert.match(temps[0][0], /data-rg-champ="heures" data-service="local-mvez9n7o-42v2y" data-cle="\*\/YC"/);
  assert.match(temps[0][0], /value="2"/);
  // Sous le tableau, la note de la maquette ; le choix de saisie du temps reste.
  assert.match(texte(h), /Débit vide : celui du robot \(300\)\. Personnes : de 3 à 5, réglé dans la fiche du robot →/);
  assert.match(h, /data-se-equipe="ln">réglé dans la fiche du robot →<\/button>/);
  assert.match(h, /data-rg-action="mode" data-mode="classe"[^>]*aria-pressed="true"[^>]*>Une valeur par classe</);
  assert.match(h, /data-rg-action="mode" data-mode="compagnie"[^>]*aria-pressed="false"[^>]*>Une valeur par compagnie et par classe</);
});

test('une valeur par compagnie et par classe : un champ par commande, vide il reprend « Autres compagnies », qui reste', () => {
  const j = journee(s => { baremeDe(s)['NORD/YC'] = 180; });
  const l = rangeesDe(j, true);
  assert.deepEqual(l.map(x => [x.commande, x.temps.cle, x.temps.saisi, x.temps.repris, x.groupe]),
    [['NORD/YC', 'NORD/YC', 180, RF.TEMPS, 1], ['EST/YC', 'EST/YC', null, RF.TEMPS, 1]]);
  const h = RT.tableau(l, { service: RF.SERVICE, parCompagnie: true, bareme: baremeDe(j.s) });
  assert.match(h, /data-cle="NORD\/YC"[^>]*>/);
  assert.match(h, /value=""\s+placeholder="2"[^>]*data-cle="EST\/YC"/, 'vide : la valeur des autres compagnies, reprise');
  assert.match(h, /<tr class="rg-autres" data-rt-autres="YC"><th scope="row"[^>]*>Autres compagnies · Économie<\/th>/);
  assert.match(h, /data-rt-autres="YC">[\s\S]*data-cle="\*\/YC"[^>]*>/);
});

test('sans vol : « — » ; plusieurs robots : une rangée par commande et par robot, avec le nom de l’équipe', () => {
  const j = journee(), a = robotDe(j.s), b = { ...a, id: 'ln2', nom: 'Ligne du soir', lots: [['NORD/YC']], debit: 200 };
  const sans = RT.rangees({ robots: [a], classes: j.r.classes.filter(c => c.id !== 'EST/YC'), bareme: baremeDe(j.s) });
  assert.deepEqual(sans.map(x => [x.commande, x.plateaux, x.duree]), [['NORD/YC', 240, 48], ['EST/YC', null, null]]);
  assert.match(RT.tableau(sans, { service: RF.SERVICE }), /data-rt-commande="EST\/YC"[\s\S]*?data-rt="plateaux">—<\/td>[\s\S]*?data-rt="duree">—<\/td>/);
  const deux = RT.rangees({ robots: [a, b], classes: j.r.classes, bareme: baremeDe(j.s) });
  assert.deepEqual(deux.map(x => [x.commande, x.equipe.nom, RT.duree(x.duree)]),
    [['NORD/YC', 'Ligne', '48 min'], ['EST/YC', 'Ligne', '36 min'], ['NORD/YC', 'Ligne du soir', '1 h 12']]);
  const h = RT.tableau(deux, { service: RF.SERVICE });
  assert.match(h, /NORD · Économie <small class="rt-equipe">Ligne du soir<\/small>/);
  assert.match(texte(RT.notes([a, b], () => true)), /« Ligne » : débit vide : celui du robot \(300\)\.[\s\S]*« Ligne du soir » : débit vide : celui du robot \(200\)\./);
  assert.match(texte(RT.notes([{ ...a, effectif: 'fixe' }], () => false)), /Personnes : 3, constant, réglé dans la fiche du robot →/);
});

test('le calcul : le débit change la durée de la ligne, pas les personnes ; le temps par vol change les personnes, pas la ligne', () => {
  const avant = journee();
  assert.equal(avant.r.effectifs[RF.EQUIPE].personnes, 4, '2 h par vol : 4 personnes');
  const debit = journee(s => { robotDe(s).debits = { 'NORD/YC': 400 }; });
  assert.deepEqual(rangeesDe(debit).map(x => RT.duree(x.duree)), ['36 min', '36 min'], '240 ÷ 400 = 36 min');
  assert.ok(lignesDuRobot(debit.r)[0] < lignesDuRobot(avant.r)[0], 'la ligne de NORD · Économie raccourcit');
  assert.equal(lignesDuRobot(debit.r)[1], lignesDuRobot(avant.r)[1], 'celle d’EST · Économie ne bouge pas');
  assert.equal(debit.r.effectifs[RF.EQUIPE].personnes, 4, 'les personnes ne bougent pas');
  const temps = journee(s => { baremeDe(s)['*/YC'] = 180; });
  assert.equal(temps.r.effectifs[RF.EQUIPE].personnes, 5, '3 h par vol : 5 personnes, ses postes de travail');
  assert.deepEqual(lignesDuRobot(temps.r), lignesDuRobot(avant.r), 'la ligne ne bouge pas');
  assert.deepEqual(rangeesDe(temps).map(x => RT.duree(x.duree)), ['48 min', '36 min']);
});

test('les mêmes mots : la phrase est faite de ses deux moitiés ; le récap des temps et la fiche d’une commande les disent', () => {
  const M = RT.MOTS, maj = x => x[0].toUpperCase() + x.slice(1);
  assert.equal(M.phrase, maj(M.debitDit) + ' ; ' + M.tempsDit + '.');
  const j = journee(), etat = j.s.contenu['ory-ateliers-v1'], services = [...new Set(etat.ateliers.map(a => a.service).concat(...etat.parcours.map(p => p.noeuds)))];
  const ctx = robotsCalcules => E.recapManMinutes({ bareme: j.s.contenu['ory-modele-v1'].bareme, services: services.map(id => ({ id, nom: id })), classes: j.r.classes,
    routes: P.routesDesClasses(j.r.classes, etat), ateliers: etat.ateliers, sansBareme: new Set(), robotsCalcules, categories: {}, parCompagnie: [] });
  // Un robot qui garde son effectif : son débit, dans le récap et la fiche, avec les mots de l'onglet.
  const r1 = ctx(new Set()), h1 = CR.html(r1, { ordre: RF.COMMANDES });
  assert.match(h1, /data-rg-champ="recap-debit"[^>]*aria-label="Débit, plateaux \/ h : NORD · Économie · local-mvez9n7o-42v2y" title="[^"]*le débit donne la durée de la ligne ; vide : le débit du robot \(300 pl\/h\)"/);
  const ligne = (r, id) => r.lignes.find(l => l.classe.id === id);
  const f1 = CF.html(CF.modele({ etat, id: 'NORD/YC', ligne: ligne(r1, 'NORD/YC'), commandes: RF.COMMANDES }));
  assert.match(f1, /data-rg-champ="recap-debit"[^>]*aria-label="Débit, plateaux \/ h : NORD · Économie · local-mvez9n7o-42v2y"\s+title="le débit donne la durée de la ligne ; vide : le débit du robot \(300 pl\/h\)"/);
  // Un robot dont l'effectif se calcule : son temps par vol, « des personnes », qui donne leur nombre.
  const r2 = ctx(new Set([RF.EQUIPE])), h2 = CR.html(r2, { ordre: RF.COMMANDES });
  assert.match(h2, /data-classe="NORD\/YC"\s+aria-label="Temps par vol des personnes, en heures : NORD · Économie · local-mvez9n7o-42v2y" title="[^"]*le temps par vol des personnes donne leur nombre ; /);
  const f2 = CF.html(CF.modele({ etat, id: 'NORD/YC', ligne: ligne(r2, 'NORD/YC'), commandes: RF.COMMANDES }));
  assert.match(f2, /cf-repris" title="le temps par vol des personnes donne leur nombre">2 h</);
  // Ailleurs, « temps par vol » ne change pas : une commande d'une équipe manuelle.
  const h3 = CR.html(r2, {});
  assert.match(h3, /data-classe="NORD\/BC"\s+aria-label="Temps par vol, en heures : NORD · Business · prepa" title="NORD · Business · prepa — la valeur/);
});
