/* Évolution 28 (a) — « Commandes » montre la liste, pas la journée (version 1), sans navigateur (la page :
 * tests/commandes-liste-browser.cjs). Les fonctions pures de commandes-page.js :
 *   1. Avec une liste, toutes les classes de chaque compagnie, quel que soit le jour affiché ; chacune dit ce qu'elle vaut
 *      ce jour-là (« 4 vols », « aucun vol ce jour », « fixe ») ; le compte est celui de la liste.
 *   2. L'état d'une commande de la liste se lit dans les réglages : il ne dépend pas du jour, et dit ce que le calcul dit
 *      un jour où elle vole (les étapes sans équipe du calcul, une équipe hors de son chemin).
 *   3. Sans liste, la page ne change pas : les commandes de la journée, leur état dans les points de « Contrôles », pas de
 *      colonne « Ce jour ».
 * Unité, vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const CP = require('../commandes-page.js');
const P = require('../moteur/production.js');
const F = require('./plan-rejoue-fictif.cjs');

const FIXE = { YC: { quantite: 80, jours: [1, 2, 3, 4, 5, 6, 7], heure: '11:00' } };
const LISTE = [{ nom: 'EST', classes: ['YC', 'CREW'] }, { nom: 'NORD', classes: ['BC', 'YC'] }, { nom: 'CANTINE', classes: ['YC'], fixe: FIXE }];
const classe = (id, n, plus) => ({ id, cie: id.split('/')[0], cabine: id.split('/')[1], vols: Array.from({ length: n }, (_, i) => ({ id: id + i })), ...plus });
// Le premier jour, EST et NORD volent ; le second, seule NORD vole. CANTINE a son départ fixe chaque jour.
const JOUR1 = [classe('EST/YC', 5), classe('EST/CREW', 5), classe('NORD/BC', 4), classe('NORD/YC', 4), classe('CANTINE/YC', 1)];
const JOUR2 = [classe('NORD/BC', 4), classe('NORD/YC', 1), classe('CANTINE/YC', 1)];
const vue = (classes, o) => CP.groupes({ liste: LISTE, classes, avis: [], cheminDe: () => ({ nom: 'Complet' }), libelle: id => P.libelleClasse(id), ...o });
const jours = gs => gs.flatMap(g => g.commandes.map(c => [c.id, c.jour]));
const compte = gs => CP.compte(gs.reduce((k, g) => k + g.commandes.length, 0), gs.length);
/** L'unité fictive : ses équipes et ses chemins, tels que la sauvegarde les garde. */
const unite = () => { const e = F.sauvegardeFictive().contenu['ory-ateliers-v1']; return typeof e === 'string' ? JSON.parse(e) : e; };

test('avec une liste : toutes ses classes, chacune avec ce qu’elle vaut le jour affiché ; le compte est celui de la liste', () => {
  assert.deepEqual(jours(vue(JOUR1)), [['EST/YC', '5 vols'], ['EST/CREW', '5 vols'], ['NORD/BC', '4 vols'], ['NORD/YC', '4 vols'], ['CANTINE/YC', 'fixe']]);
  assert.deepEqual(jours(vue(JOUR2)), [['EST/YC', 'aucun vol ce jour'], ['EST/CREW', 'aucun vol ce jour'], ['NORD/BC', '4 vols'], ['NORD/YC', '1 vol'], ['CANTINE/YC', 'fixe']],
    'EST ne vole pas : ses classes sont là, « aucun vol ce jour »');
  assert.equal(compte(vue(JOUR1)), '5 commandes · 3 compagnies');
  assert.equal(compte(vue(JOUR2)), compte(vue(JOUR1)), 'le même compte d’un jour à l’autre');
  assert.equal(compte(vue([])), '5 commandes · 3 compagnies', 'même un jour sans aucun vol');
  // Une classe de la liste qu'aucun vol ne porte (retouche 40.1 a : proposée, pas calculée) ; une classe fixe sans son départ ce jour.
  assert.deepEqual(jours(vue([classe('EST/YC', 0, { calcul: false })])).slice(0, 1), [['EST/YC', 'aucun vol ce jour']]);
  assert.deepEqual(jours(vue([])).slice(-1), [['CANTINE/YC', 'fixe']], 'fixe : « fixe », quel que soit le jour');
  // L'ordre des classes est celui des cabines, pas celui de la liste ; « à compléter » vient de la liste.
  const g = CP.groupes({ liste: [{ nom: 'SUD', classes: ['CREW', 'BC'], aCompleter: ['CREW'] }], classes: [], avis: [], cheminDe: () => null });
  assert.deepEqual(g[0].commandes.map(c => [c.id, c.etat.texte, c.aCompleter]), [['SUD/BC', 'complète', false], ['SUD/CREW', 'à compléter', true]]);
});

test('la page avec une liste : la colonne « Ce jour » ; sans liste, les colonnes d’avant', () => {
  const avec = CP.html({ groupes: vue(JOUR2), panneau: null, jour: true });
  assert.match(avec, /<th scope="col">Classe<\/th><th scope="col">Ce jour<\/th><th scope="col">Chemin<\/th><th scope="col">État<\/th>/);
  assert.match(avec, /<tr data-co-commande="EST\/YC"[^>]*>.*?<td class="co-jour sans">aucun vol ce jour<\/td>/);
  assert.match(avec, /<tr data-co-commande="NORD\/BC"[^>]*>.*?<td class="co-jour">4 vols<\/td>/);
  assert.match(avec, /<tr data-co-commande="CANTINE\/YC"[^>]*>.*?<td class="co-jour">fixe<\/td>/);
  assert.equal(avec.includes('co-fixe"'), false, 'le mot « fixe » est dans « Ce jour », plus à côté de la classe');
  assert.match(avec, /<span class="co-compte">5 commandes · 3 compagnies<\/span>/);
  const sans = CP.html({ groupes: CP.groupes({ liste: null, classes: JOUR2, avis: [], cheminDe: () => null }), panneau: null });
  assert.match(sans, /<th scope="col">Classe<\/th><th scope="col">Chemin<\/th><th scope="col">État<\/th>/);
  assert.equal(sans.includes('Ce jour') || sans.includes('co-jour'), false);
});

test('sans liste, rien ne change : les commandes de la journée, leur état dans les points de « Contrôles »', () => {
  const avis = [{ niveau: 'corriger', code: 'parcours-trou', classes: ['NORD/BC'], titre: '« Cuisine » est sur le chemin de 1 commande préparée dans d’autres services' }];
  assert.deepEqual(CP.groupes({ liste: null, classes: JOUR2, avis, cheminDe: () => ({ nom: 'Complet' }), libelle: id => id }), [
    { nom: 'CANTINE', fixe: false, commandes: [{ id: 'CANTINE/YC', cabine: 'YC', chemin: 'Complet', etat: { texte: 'complète', manque: false }, aCompleter: false }] },
    { nom: 'NORD', fixe: false, commandes: [
      { id: 'NORD/BC', cabine: 'BC', chemin: 'Complet', etat: { texte: 'sans équipe à « Cuisine »', manque: true }, aCompleter: false },
      { id: 'NORD/YC', cabine: 'YC', chemin: 'Complet', etat: { texte: 'complète', manque: false }, aCompleter: false }] }]);
});

test('l’état d’une commande de la liste se lit dans les réglages : les étapes sans équipe que le calcul dit, quel que soit le jour', () => {
  const etat = unite(), r = P.simuler(F.S.args);
  // Ce que le calcul dit de la journée fictive : par commande, les étapes de son chemin où aucune équipe ne la prépare.
  const trous = new Map();
  for (const a of r.anomalies) if (a.code === 'parcours-trou') for (const id of a.classes) trous.set(id, [...(trous.get(id) || []), a.service]);
  assert.ok(trous.size > 5, 'la journée fictive a des étapes sans équipe');
  for (const [id, services] of trous)
    assert.deepEqual(CP.etapesSansEquipe(etat, id).slice().sort(), services.slice().sort(), id + ' : les étapes sans équipe du calcul');
  // Une équipe conditionnelle passe ses commandes à son équipe « sinon » (qui fait l'étape d'avant à la chaîne) : EST/CREW
  // n'est pas sans équipe en préparation.
  assert.deepEqual(CP.etapesSansEquipe(etat, 'EST/CREW'), ['appros', 'cuisine', 'dotation']);
  // L'état : le même, avec ou sans les vols du jour ; dans les mots de « Contrôles ».
  const liste = [{ nom: 'EST', classes: ['YC', 'CREW'] }, { nom: 'NORD', classes: ['BC'] }, { nom: 'ZEN', classes: ['YC'] }];
  const noms = { appros: 'Appros', cuisine: 'Cuisine', dotation: 'Dotation', preparation: 'Préparation' };
  const etats = classes => CP.groupes({ liste, classes, avis: [], etat, noms, cheminDe: () => null }).flatMap(g => g.commandes.map(c => c.id + ' : ' + c.etat.texte));
  const jour = P.classesDeVols(F.S.args.vols);
  assert.deepEqual(etats(jour), ['EST/YC : sans équipe à 3 étapes', 'EST/CREW : sans équipe à 3 étapes', 'NORD/BC : sans équipe à 2 étapes', 'ZEN/YC : cochée hors de son chemin']);
  assert.deepEqual(etats([]), etats(jour), 'un jour sans aucun vol : le même état');
  // Une étape seulement : son nom.
  const complete = { ...etat, ateliers: etat.ateliers.concat([{ id: 'ap', nom: 'Appros', service: 'appros', type: 'manuel', lots: [['NORD/BC']] },
    { id: 'dt', nom: 'Dotation BC', service: 'dotation', type: 'manuel', lots: [['NORD/BC']] }]) };
  assert.deepEqual(CP.etatDesReglages(complete, 'NORD/BC', [], null, noms), { texte: 'complète', manque: false });
  const uneEtape = { ...complete, ateliers: complete.ateliers.filter(a => a.id !== 'dt') };
  assert.deepEqual(CP.etatDesReglages(uneEtape, 'NORD/BC', [], null, noms), { texte: 'sans équipe à « Dotation »', manque: true });
});

test('l’état d’une commande de la liste : un point de la liste qui la nomme d’abord ; les points du calcul du jour n’y entrent pas', () => {
  const etat = unite(), lib = id => P.libelleClasse(id);
  const fixe = { niveau: 'corriger', cle: 'fixe:NORD/BC', commande: 'NORD/BC', classes: ['NORD/BC'], titre: lib('NORD/BC') + ' ne pèse sur aucun jour' };
  assert.deepEqual(CP.etatDesReglages(etat, 'NORD/BC', [fixe], lib), { texte: 'ne pèse sur aucun jour', manque: true });
  // Un point du calcul de la journée (sans `commande`) ne change pas l'état : un autre jour, il n'y serait pas.
  const duJour = { niveau: 'corriger', code: 'bareme-classe', classes: ['NORD/BC'], titre: '« Cuisine » n’a pas de minutes pour NORD/BC' };
  assert.deepEqual(CP.etatDesReglages(etat, 'NORD/BC', [duJour], lib), CP.etatDesReglages(etat, 'NORD/BC', [], lib));
  // Une information ne manque de rien.
  assert.deepEqual(CP.etatDesReglages(etat, 'NORD/BC', [{ ...fixe, niveau: 'information' }], lib), CP.etatDesReglages(etat, 'NORD/BC', [], lib));
});
