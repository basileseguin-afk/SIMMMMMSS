/* Évolution 31 (PROMPT 49, partie c) — la preuve sur les unités fictives. L'unité fictive et la grande unité fictive
 * jouent leur programme de trois jours, règle d'enchaînement coupée (`--sans-enchainer`) puis en marche ; ce test fixe
 * les bornes : les changements de compagnie baissent, les commandes en retard et le plus grand retard ne dépassent pas
 * ceux d'avant, les effectifs calculés, les heures des équipes qui préparent et les heures sup ne changent pas, les
 * attentes ne montent pas. Il garde aussi ce que la condition ne protège pas : une commande déjà en retard dans l'ordre
 * de l'équipe peut finir plus tard, et, sur l'unité dont le Montage tient une ligne par commande, le plus grand retard
 * dépasse celui d'avant (docs/CAHIER_DES_CHARGES.md, « Enchaîner les commandes d'une compagnie », les limites).
 * Les mesures : tests/enchainement-fictif.cjs (`node tests/enchainement-fictif.cjs` les imprime).
 * Aucune donnée de l'unité : compagnies, vols, équipes et quantités sont fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./enchainement-fictif.cjs');

const JOURS = ['2031-03-03', '2031-03-04', '2031-03-05'];
/** Une unité, son programme de trois jours : les mesures et les retards de chaque jour, règle coupée (`avant`) puis en marche (`apres`). */
const jouees = new Map();
async function unite(cle) {
  if (!jouees.has(cle)) {
    const avant = (await E.jouer(cle, { sansEnchainer: true })).periode, apres = (await E.jouer(cle)).periode;
    const retards = p => Object.fromEntries(p.journees.map(j => [j.date, E.retardsDe(j.resultat)]));
    jouees.set(cle, { avant: E.mesuresDeLaPeriode(avant), apres: E.mesuresDeLaPeriode(apres), retardsAvant: retards(avant), retardsApres: retards(apres) });
  }
  return jouees.get(cle);
}
/** Les commandes dont le retard change, `[avant, après]` en minutes. */
const retardsQuiChangent = (a, b) => Object.fromEntries(Object.keys(a).filter(id => a[id] !== b[id]).map(id => [id, [a[id], b[id]]]));

/* Ce que les deux unités de la preuve donnent, chacun des trois jours (règle coupée → en marche). Sur les deux, une seule
 * équipe a de quoi enchaîner, le Montage : son lot « NORD + OUEST + SUD » (cinq commandes de trois compagnies), le
 * dernier de sa liste, passe après son lot NORD — il est aussi de NORD. */
const ATTENDU = {
  fictive: { changements: [7, 6], montage: [2, 1], enRetard: [14, 12], retardMax: [226.8, 156.8], volsAHeure: [1, 8], volsNonCharges: [0, 0], retardVolMax: [241.8, 166.8] },
  grande: { changements: [7, 6], montage: [2, 1], enRetard: [16, 14], retardMax: [226.8, 156.8], volsAHeure: [0, 0], volsNonCharges: [9, 3], retardVolMax: [471.8, 271.6] }
};

for (const cle of ['fictive', 'grande']) {
  const nom = E.UNITES[cle].nom;

  test(nom + ', trois jours : moins de changements de compagnie ; aucune équipe n’en fait plus', async () => {
    const u = await unite(cle);
    assert.deepEqual(Object.keys(u.avant), JOURS);
    for (const d of JOURS) {
      const a = u.avant[d], b = u.apres[d];
      assert.deepEqual([a.changements, b.changements], ATTENDU[cle].changements, d);
      assert.ok(b.changements < a.changements, d + ' : ils baissent');
      for (const [id, n] of Object.entries(a.changementsParEquipe)) assert.ok((b.changementsParEquipe[id] || 0) <= n, d + ' · ' + id);
      for (const id of Object.keys(b.changementsParEquipe)) assert.ok(id in a.changementsParEquipe, d + ' · ' + id + ' : aucune équipe ne se met à changer');
      assert.deepEqual([a.changementsParEquipe.mo, b.changementsParEquipe.mo], ATTENDU[cle].montage, d + ' : le Montage');
      const { mo: m1, ...autresAvant } = a.changementsParEquipe, { mo: m2, ...autresApres } = b.changementsParEquipe;
      assert.deepEqual(autresApres, autresAvant, d + ' : les autres équipes n’ont rien à enchaîner');
    }
  });

  test(nom + ' : les commandes en retard et le plus grand retard ne dépassent pas ceux d’avant', async () => {
    const u = await unite(cle);
    for (const d of JOURS) {
      const a = u.avant[d], b = u.apres[d];
      assert.deepEqual([a.enRetard, b.enRetard], ATTENDU[cle].enRetard, d);
      assert.deepEqual([a.retardMax, b.retardMax], ATTENDU[cle].retardMax, d);
      assert.ok(b.enRetard <= a.enRetard && b.retardMax <= a.retardMax && b.retardMoyen <= a.retardMoyen, d);
      assert.deepEqual([a.pasFinies, b.pasFinies], [0, 0], d + ' : toutes finies');
      // Aucune commande à l'heure avant n'est en retard après.
      const ra = u.retardsAvant[d], rb = u.retardsApres[d];
      assert.deepEqual(Object.keys(ra).filter(id => ra[id] === 0 && rb[id] !== 0), [], d);
    }
  });

  test(nom + ' : les effectifs calculés, les heures des équipes qui préparent et les heures sup ne changent pas ; les attentes ne montent pas', async () => {
    const u = await unite(cle);
    for (const d of JOURS) {
      const a = u.avant[d], b = u.apres[d];
      assert.deepEqual(b.effectifs, a.effectifs, d + ' : le besoin ne dépend pas de l’ordre');
      assert.equal(b.heuresPreparation, a.heuresPreparation, d + ' : les mêmes commandes, le même travail');
      assert.deepEqual([a.heuresSup, b.heuresSup], [0, 0], d);
      assert.ok(b.attenteEquipes <= a.attenteEquipes, d + ' : l’attente des équipes');
      assert.ok(b.attenteEntreServices < a.attenteEntreServices, d + ' : le séjour des commandes entre deux services baisse');
    }
  });

  test(nom + ' : les vols — pas moins à l’heure, pas plus sans chargement, un plus grand retard qui ne monte pas', async () => {
    const u = await unite(cle);
    for (const d of JOURS) {
      const a = u.avant[d], b = u.apres[d];
      assert.deepEqual([a.volsAHeure, b.volsAHeure], ATTENDU[cle].volsAHeure, d);
      assert.deepEqual([a.volsNonCharges, b.volsNonCharges], ATTENDU[cle].volsNonCharges, d);
      assert.deepEqual([a.retardVolMax, b.retardVolMax], ATTENDU[cle].retardVolMax, d);
      assert.ok(b.volsAHeure >= a.volsAHeure && b.volsNonCharges <= a.volsNonCharges && b.retardVolMax <= a.retardVolMax, d);
      // Toutes les heures : celles des équipes qui préparent ne bougent pas ; le handling charge les vols qu'il ne
      // chargeait pas (la grande unité : six de plus, 22 heures de chargement).
      const plus = Math.round((b.heures - a.heures) * 100) / 100;
      assert.equal(plus, cle === 'grande' ? 22 : 0, d + ' : les heures de toutes les équipes');
      assert.equal(plus > 0, b.volsNonCharges < a.volsNonCharges, d);
    }
  });
}

test('ce que la condition ne protège pas : une commande déjà en retard dans l’ordre de l’équipe peut finir plus tard', async () => {
  // L'unité fictive : le lot « NORD + OUEST + SUD » passe devant trois lots du Montage. Ses cinq commandes, les plus en
  // retard, le sont beaucoup moins ; les sept commandes des lots qu'il double, déjà en retard dans l'ordre d'avant
  // (de 7 à 80 min), finissent 77 à 92 min plus tard. Aucune commande à l'heure n'est mise en retard.
  const u = await unite('fictive');
  for (const d of JOURS) {
    assert.deepEqual(retardsQuiChangent(u.retardsAvant[d], u.retardsApres[d]), {
      'NORD/CREW': [226.8, 25.1], 'NORD/SPML': [226.8, 25.1], 'SUD/SPML': [201.8, 0.1], 'OUEST/CREW': [156.8, 0], 'OUEST/SPML': [156.8, 0],
      'SUD/YC': [6.8, 98.6], 'SUD/BC': [6.8, 98.6], 'SUD/CREW': [49.8, 126.6], 'EST/CREW': [34.8, 111.6],
      'OUEST/YC': [80, 156.8], 'OUEST/BC': [80, 156.8], 'OUEST/PC': [80, 156.8] }, d);
  }
});

test('le cas gardé — une ligne par commande au Montage, dans l’ordre des échéances : le plus grand retard dépasse celui d’avant', async () => {
  // La liste d'une équipe qui prépare pour plusieurs compagnies, commande par commande : NORD, SUD, OUEST, puis NORD de
  // nouveau… La règle regroupe : les changements de compagnie du Montage passent de 12 à 4, deux commandes de moins sont
  // en retard. Mais le Montage est saturé : presque toutes ses commandes sont déjà en retard dans son ordre, et la
  // condition ne protège que celles qui auraient fini à l'heure. Trois commandes déjà en retard (NORD/CREW, NORD/SPML,
  // SUD/BC) finissent plus tard ; le plus grand retard monte de 187,7 à 222,1 min ; et trois vols du soir, que ces
  // commandes servaient encore à temps, ne partent plus à l'heure (4 → 1). Le cas reste tel quel : c'est la limite de la
  // condition telle qu'elle est écrite, pas un défaut du test.
  const u = await unite('lignes');
  for (const d of JOURS) {
    const a = u.avant[d], b = u.apres[d], ra = u.retardsAvant[d], rb = u.retardsApres[d];
    assert.deepEqual([a.changements, b.changements], [17, 9], d);
    assert.deepEqual([a.changementsParEquipe.mo, b.changementsParEquipe.mo], [12, 4], d);
    assert.deepEqual([a.enRetard, b.enRetard], [12, 10], d + ' : deux commandes en retard de moins');
    assert.deepEqual(Object.keys(ra).filter(id => ra[id] === 0 && rb[id] !== 0), [], d + ' : aucune commande à l’heure n’est mise en retard');
    assert.deepEqual([a.retardMax, b.retardMax], [187.7, 222.1], d + ' : le plus grand retard dépasse');
    assert.deepEqual(Object.fromEntries(Object.entries(retardsQuiChangent(ra, rb)).filter(([, [x, y]]) => y > x)),
      { 'NORD/CREW': [158.7, 202.4], 'NORD/SPML': [187.7, 222.1], 'SUD/BC': [56.1, 145.3] }, d + ' : trois commandes déjà en retard, plus tard');
    assert.deepEqual([a.volsAHeure, b.volsAHeure], [4, 1], d + ' : trois vols de moins à l’heure');
    assert.deepEqual([a.retardVolMax, b.retardVolMax], [217.3, 237.1], d);
    assert.deepEqual(b.effectifs, a.effectifs, d);
    assert.equal(b.heures, a.heures, d);
  }
});
