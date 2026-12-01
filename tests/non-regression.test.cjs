/* Les évolutions du banc d'essai (docs/BANC_ESSAI.md) sont des options
 * désactivées par défaut. Désactivées, rien ne change : la page assemble les
 * mêmes arguments, et le moteur rend la même journée, champ par champ — hors
 * les champs que les évolutions ajoutent, déclarés ci-dessous.
 *
 * La référence (tests/non-regression.attendu.json) a été relevée dans la page
 * de la version d'avant ces évolutions (commit 3702d37) : la démo, et deux
 * unités fictives (compagnies NORD, SUD, EST, OUEST) qui passent par tous les
 * types d'équipe — cuisine la veille, prépa, montage à la chaîne, robot et sa
 * ligne, armement par compagnie, règle ⚡, mise à disposition et boutique,
 * équipe hors tunnel, handling par créneaux et camions ou en deux équipes,
 * plonge par vol à deux équipes ou au débit, matériel en boucle, salle
 * annexe, service retiré ou renommé, barème et règle de poste modifiés. */
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../moteur/journee.js');
const REF = require('./non-regression.attendu.json');
// Évolution 27 (a) : la case « NOM/@… » d'une compagnie qui ne part pas ce jour-là n'est plus dans la journée ; la
// référence la perd, avec ce qui la nommait (tests/depart-par-compagnie-fictif.cjs). Rien d'autre ne change.
const { sansLesCasesSansDepart } = require('./depart-par-compagnie-fictif.cjs');

/* Les champs nouveaux, là où chaque évolution les ajoute (« * » : une clé
 * quelconque, « [] » : chaque élément d'une liste). */
const NOUVEAUX = {
  // Évolution 1 : le poste de chaque équipe, pour le banc d'essai.
  // Évolution 2 : ses heures supplémentaires ; correction 9 : en minutes × personnes.
  // Évolution 12 : les pauses qu'elle a prises ; l'instant où chacun de ses lots est prêt.
  'ateliers[]': ['debutPoste', 'presence', 'jour', 'heuresSup', 'heuresSupPersonnes', 'pausesPrises'],
  'ateliers[].lots[]': ['pret'],
  'lots[]': ['pret'],
  // Évolution 6 : le sale que la journée n'a pas lavé, rendu à la suivante.
  '': ['saleFinal']
};
/* Chaque évolution, réglée mais désactivée : la même journée qu'avant. */
const DESACTIVEES = s => ({
  heuresSup: { actif: false, plafond: 180 },
  // Évolution 5 : les renforts réglés mais désactivés ; la matrice de polyvalence saisie (chaque service aide tous les autres).
  renforts: { actif: false, efficacite: 1, efficaciteAutreService: 1, delai: 0, versHeuresSup: true },
  // Évolution 6 : pas de sale de la veille (zéro unité).
  saleInitial: 0,
  // Correction 6 : l'ordre souple réglé mais désactivé.
  ordreSouple: { actif: false },
  ...(servicesDe(s).length ? { ateliers: { polyvalence: Object.fromEntries(servicesDe(s).map(x => [x, servicesDe(s)])),
    // Évolution 7 : chaque service prépare les repas spéciaux de toutes les cabines (le défaut, saisi).
    spmlCabines: Object.fromEntries(servicesDe(s).map(x => [x, ['BC', 'PC', 'YC']])) } } : {}),
  equipes: {
    // Évolution 5 : les postes de travail des équipes qui préparent ; correction 6 : l'ordre strict, réglé pour chacune.
    ...Object.fromEntries(s.args.ateliers.filter(a => a.type === 'manuel' || a.type === 'robot').map(a => [a.id, { personnesMax: 1, ordreSouple: false }])),
    // Évolution 3 : chaque handling a ses réglages 24 h/24 (escales, quais, VL…), sans le mode.
    ...Object.fromEntries(handlingsDe(s).map(a => [a.id, { escale: { '*': 60, NORD: 30 }, quaiDepart: { '*': 10 },
      dechargement: { '*': 20 }, quaiRetour: { '*': 15 }, vl: ['SUD'], entreAvions: 5, dechargementsParTournee: 2, margeDepart: 45,
      margeEscaleCourte: 10, delaiArrivee: 5, camionsVL: 2,
      // Évolution 8 : les vagues — VL à partir d'une heure, plusieurs vols par VL, le quai par vol de plus, l'échange sur l'avion,
      // les durées en VL.
      vlDes: { NORD: '12:00' }, volsVL: { '*': 9 }, quaiParVol: { '*': 2 }, echange: ['NORD'], dureesVL: { '*': 5 }, dechargementVL: { '*': 4 },
      // Évolution 4 : les chauffeurs calculés, réglés — sans le mode 24 h/24, ils ne comptent pas.
      chauffeurs: { mode: 'calcules', selonPreparation: true, pasDebut: 60, debutsPossibles: ['06:00', '14:00', '22:00'], retardPauseMax: 30, iterationsMax: 2 } }]))
  }
});
const handlingsDe = s => s.args.ateliers.filter(a => a.type === 'handling');
const servicesDe = s => [...new Set(s.args.ateliers.map(a => a.service))];
const nouveau = (motif, cle) => Object.entries(NOUVEAUX).some(([m, cles]) => cles.includes(cle)
  && m.split('.').length === motif.split('.').length && m.split('.').every((x, i) => x === '*' || x === motif.split('.')[i]));

/** Les écarts entre la référence et le calcul : un champ changé, disparu, ou ajouté sans être déclaré. */
function ecarts(attendu, obtenu, chemin = '', motif = '', out = []) {
  if (out.length >= 20 || Object.is(attendu, obtenu)) return out;
  const nature = x => (x === null ? 'null' : Array.isArray(x) ? 'liste' : typeof x);
  if (nature(attendu) !== nature(obtenu) || (nature(attendu) !== 'liste' && nature(attendu) !== 'object')) {
    out.push((chemin || '(racine)') + ' : ' + JSON.stringify(attendu) + ' attendu, ' + JSON.stringify(obtenu) + ' obtenu');
    return out;
  }
  if (Array.isArray(attendu)) {
    if (attendu.length !== obtenu.length) out.push(chemin + ' : ' + attendu.length + ' éléments attendus, ' + obtenu.length + ' obtenus');
    for (let i = 0; i < Math.min(attendu.length, obtenu.length); i++) ecarts(attendu[i], obtenu[i], chemin + '[' + i + ']', motif + '[]', out);
    return out;
  }
  for (const k of Object.keys(attendu)) {
    const ici = motif ? motif + '.' + k : k;
    if (!(k in obtenu)) out.push((chemin ? chemin + '.' : '') + k + ' : a disparu');
    else ecarts(attendu[k], obtenu[k], chemin ? chemin + '.' + k : k, ici, out);
  }
  for (const k of Object.keys(obtenu)) if (!(k in attendu) && !nouveau(motif, k))
    out.push((chemin ? chemin + '.' : '') + k + ' : champ nouveau, non déclaré');
  return out;
}
const json = x => JSON.parse(JSON.stringify(x));
// Évolution 31 : la règle d'enchaînement (une équipe enchaîne les commandes d'une même compagnie) joue par défaut, sans
// réglage ; la référence date d'avant elle. Coupée par l'interrupteur du moteur (`enchainer: false`), la journée est la
// même, champ par champ (tests/enchainement.test.cjs dit ce que la règle change).
const sansEnchainer = args => ({ ...args, enchainer: false });

for (const s of REF.scenarios) {
  test(s.nom + ' — la sauvegarde donne les arguments que la page passait au moteur', () => {
    assert.deepStrictEqual(json(J.argumentsDeLaJournee(s.sauvegarde, s.args.vols, s.options)), s.args);
  });

  test(s.nom + ' — options désactivées, la même journée, champ par champ', () => {
    const e = ecarts(sansLesCasesSansDepart(s.resultat), json(J.jouer(sansEnchainer(J.argumentsDeLaJournee(s.sauvegarde, s.args.vols, s.options)))));
    assert.deepEqual(e, [], e.join('\n'));
  });

  test(s.nom + ' — chaque option réglée mais désactivée : la même journée', () => {
    const e = ecarts(sansLesCasesSansDepart(s.resultat), json(J.jouer(sansEnchainer(J.argumentsDeLaJournee(s.sauvegarde, s.args.vols, { ...s.options, ...DESACTIVEES(s) })))));
    assert.deepEqual(e, [], e.join('\n'));
  });
}

test('évolution 27 (a) : la référence ne perd que la case d’une compagnie sans départ, et ce qui la nommait', () => {
  const s = REF.scenarios.find(x => x.nom === 'unite-vol'), avant = s.resultat, apres = sansLesCasesSansDepart(avant);
  assert.deepEqual(avant.classes.filter(c => !apres.classes.some(x => x.id === c.id)).map(c => [c.id, c.vols.length]), [['ZEN/@ARM', 0]]);
  // Les écarts : la liste des commandes (ZEN/@ARM retirée, les suivantes remontent d'un rang), son suivi, les lots des mises
  // à disposition qui la citaient, et une commande que personne ne prépare de moins.
  const chemins = [...new Set(ecarts(avant, apres).map(x => x.split(' : ')[0].replace(/\[\d+\]/g, '[]')))].sort();
  assert.deepEqual(chemins, ['ateliers[].lots[].classes', 'ateliers[].lots[].classes[]', 'classes', 'classes[].cabine', 'classes[].categorie',
    'classes[].id', 'classes[].minutes', 'classes[].origine', 'classes[].service', 'indicateurs.classesAbsentes', 'lots[].classes', 'lots[].classes[]',
    'parClasse.ZEN/@ARM'].sort());
  for (const x of REF.scenarios.filter(x => x.nom !== 'unite-vol')) assert.equal(sansLesCasesSansDepart(x.resultat), x.resultat, x.nom + ' : aucune');
});

test('le comparateur voit un champ changé, disparu, ou ajouté sans être déclaré', () => {
  assert.deepEqual(ecarts({ a: 1, b: [{ c: 2 }] }, { a: 1, b: [{ c: 2 }] }), []);
  assert.equal(ecarts({ a: 1 }, { a: 2 }).length, 1);
  assert.equal(ecarts({ a: 1, b: 2 }, { a: 1 }).length, 1);
  assert.equal(ecarts({ a: 1 }, { a: 1, z: 0 }).length, 1, 'un champ nouveau doit être déclaré');
  assert.deepEqual(ecarts({ ateliers: [{ id: 'x' }] }, { ateliers: [{ id: 'x', presence: 480 }] }), [], 'déclaré : admis');
  assert.deepEqual(ecarts({ ok: true }, { ok: true, saleFinal: [] }), [], 'déclaré à la racine : admis');
  assert.equal(ecarts({ lots: [{ id: 'x' }] }, { lots: [{ id: 'x', saleFinal: [] }] }).length, 1, 'déclaré à la racine seulement');
  assert.equal(ecarts({ lots: [{ id: 'x' }] }, { lots: [{ id: 'x', presence: 480 }] }).length, 1, 'déclaré ailleurs : refusé');
});
