/* Évolution 31 (PROMPT 49, partie c ; retouche 49.1, partie g) — la preuve sur les unités fictives. Chaque unité joue son
 * programme de trois jours, règle d'enchaînement coupée (`--sans-enchainer`) puis en marche.
 *   - Trois unités ont un Montage saturé (la plupart de ses commandes finissent après leur échéance) : l'unité fictive,
 *     la grande, et celle dont le Montage tient une ligne par commande. Depuis la décision du 02/12, une commande déjà
 *     en retard est protégée aussi : aucune commande ne finit plus tard après son échéance, le plus grand retard ne
 *     monte pas. La règle n'y enchaîne presque plus rien : rien sur les deux premières, une commande sur la troisième.
 *   - Une unité n'est pas saturée (une ligne par commande au Montage, les vols de la journée sans retard) : aucune
 *     commande en retard, règle coupée comme en marche. C'est sur elle que la mesure se prouve : les changements de
 *     compagnie et les allers-retours entre compagnies (« une compagnie, une autre, retour à la première ») baissent.
 * Les mesures : tests/enchainement-fictif.cjs (`node tests/enchainement-fictif.cjs` les imprime).
 * Aucune donnée de l'unité : compagnies, vols, équipes et quantités sont fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./enchainement-fictif.cjs');

const JOURS = ['2031-03-03', '2031-03-04', '2031-03-05'];
/** Une unité, son programme de trois jours : les mesures, les retards et l'ordre du Montage de chaque jour, règle coupée (`avant`) puis en marche (`apres`). */
const jouees = new Map();
async function unite(cle) {
  if (!jouees.has(cle)) {
    const avant = (await E.jouer(cle, { sansEnchainer: true })).periode, apres = (await E.jouer(cle)).periode;
    const parJour = (p, f) => Object.fromEntries(p.journees.map(j => [j.date, f(j.resultat)]));
    jouees.set(cle, { avant: E.mesuresDeLaPeriode(avant), apres: E.mesuresDeLaPeriode(apres), retardsAvant: parJour(avant, E.retardsDe), retardsApres: parJour(apres, E.retardsDe),
      montageAvant: parJour(avant, r => E.ordreDe(r, 'mo')), montageApres: parJour(apres, r => E.ordreDe(r, 'mo')) });
  }
  return jouees.get(cle);
}
/** Les commandes dont le retard change, `[avant, après]` en minutes. */
const retardsQuiChangent = (a, b) => Object.fromEntries(Object.keys(a).filter(id => a[id] !== b[id]).map(id => [id, [a[id], b[id]]]));
/** Les commandes qui finissent plus tard après leur échéance : en retard après, et plus qu'avant (pas finie : le pire des retards). */
const plusTardApresLEcheance = (a, b) => { const r = x => (x == null ? Infinity : x); return Object.keys(a).filter(id => r(b[id]) > 0 && r(b[id]) > r(a[id])); };

/* Ce que chaque unité donne, chacun des trois jours (règle coupée → en marche) : les changements de compagnie, ceux du
 * Montage, les allers-retours entre compagnies, les commandes en retard, le plus grand retard (min), les vols à l'heure,
 * les vols pas chargés, le plus grand retard d'un vol (min). */
const ATTENDU = {
  fictive: { changements: [7, 7], montage: [2, 2], allersRetours: [0, 0], enRetard: [14, 14], retardMax: [226.8, 226.8], volsAHeure: [1, 1], volsNonCharges: [0, 0], retardVolMax: [241.8, 241.8] },
  grande: { changements: [7, 7], montage: [2, 2], allersRetours: [0, 0], enRetard: [16, 16], retardMax: [226.8, 226.8], volsAHeure: [0, 0], volsNonCharges: [9, 9], retardVolMax: [471.8, 471.8] },
  lignes: { changements: [17, 16], montage: [12, 11], allersRetours: [4, 6], enRetard: [12, 11], retardMax: [187.7, 187.7], volsAHeure: [4, 4], volsNonCharges: [0, 0], retardVolMax: [217.3, 217.3] },
  nonSaturee: { changements: [17, 7], montage: [12, 2], allersRetours: [4, 0], enRetard: [0, 0], retardMax: [0, 0], volsAHeure: [15, 15], volsNonCharges: [0, 0], retardVolMax: [0, 0] }
};
const mesure = (u, d, m) => [u.avant[d][m], u.apres[d][m]];

for (const cle of Object.keys(E.UNITES)) {
  const nom = E.UNITES[cle].nom;

  test(nom + ', trois jours : les mesures, règle coupée puis en marche', async () => {
    const u = await unite(cle);
    assert.deepEqual(Object.keys(u.avant), JOURS);
    for (const d of JOURS) {
      for (const m of ['changements', 'allersRetours', 'enRetard', 'retardMax', 'volsAHeure', 'volsNonCharges', 'retardVolMax']) assert.deepEqual(mesure(u, d, m), ATTENDU[cle][m], d + ' · ' + m);
      assert.deepEqual([u.avant[d].changementsParEquipe.mo, u.apres[d].changementsParEquipe.mo], ATTENDU[cle].montage, d + ' : le Montage');
      assert.deepEqual(mesure(u, d, 'pasFinies'), [0, 0], d + ' : toutes finies');
    }
  });

  test(nom + ' : aucune commande ne finit plus tard après son échéance ; le plus grand retard ne monte pas', async () => {
    const u = await unite(cle);
    for (const d of JOURS) {
      const a = u.avant[d], b = u.apres[d];
      assert.deepEqual(plusTardApresLEcheance(u.retardsAvant[d], u.retardsApres[d]), [], d);
      assert.ok(b.retardMax <= a.retardMax && b.retardMoyen <= a.retardMoyen && b.enRetard <= a.enRetard, d + ' : les commandes');
      assert.ok(b.volsAHeure >= a.volsAHeure && b.volsNonCharges <= a.volsNonCharges && b.retardVolMax <= a.retardVolMax, d + ' : les vols');
    }
  });

  test(nom + ' : les effectifs calculés, les heures de travail et les heures sup ne changent pas ; seul le Montage change d’ordre', async () => {
    const u = await unite(cle);
    for (const d of JOURS) {
      const a = u.avant[d], b = u.apres[d];
      assert.deepEqual(b.effectifs, a.effectifs, d + ' : le besoin ne dépend pas de l’ordre');
      assert.deepEqual([b.heuresPreparation, b.heures], [a.heuresPreparation, a.heures], d + ' : les mêmes commandes, le même travail');
      assert.deepEqual([a.heuresSup, b.heuresSup], [0, 0], d);
      assert.ok(b.attenteEquipes <= a.attenteEquipes, d + ' : l’attente des équipes devant leur amont ne monte pas');
      const { mo: m1, ...autresAvant } = a.changementsParEquipe, { mo: m2, ...autresApres } = b.changementsParEquipe;
      assert.deepEqual(autresApres, autresAvant, d + ' : les autres équipes n’ont rien à enchaîner');
      assert.deepEqual(b.allersRetoursParEquipe.mo ? { mo: b.allersRetoursParEquipe.mo } : {}, b.allersRetoursParEquipe, d + ' : aucune autre équipe ne fait d’aller-retour');
    }
  });
}

test('l’unité fictive et la grande, saturées : la règle n’y enchaîne plus rien — les mêmes mesures, les mêmes retards, le même ordre', async () => {
  // Avant la retouche 49.1, le lot « NORD + OUEST + SUD » du Montage passait devant trois lots déjà en retard (de 7 à
  // 80 min), qui finissaient 77 à 92 min plus tard. Ces commandes sont maintenant protégées : le Montage garde son ordre.
  for (const cle of ['fictive', 'grande']) {
    const u = await unite(cle);
    for (const d of JOURS) {
      assert.deepEqual(u.apres[d], u.avant[d], cle + ' · ' + d);
      assert.deepEqual(u.retardsApres[d], u.retardsAvant[d], cle + ' · ' + d);
      assert.deepEqual(u.montageApres[d], u.montageAvant[d], cle + ' · ' + d);
      assert.deepEqual(u.montageApres[d], ['NORD/YC + NORD/BC + NORD/PC', 'SUD/YC + SUD/BC', 'EST/CREW + SUD/CREW', 'OUEST/YC + OUEST/BC + OUEST/PC',
        'NORD/CREW + NORD/SPML + OUEST/CREW + OUEST/SPML + SUD/SPML'], cle + ' · ' + d);
    }
  }
});

test('une ligne par commande au Montage, saturée : une seule commande s’enchaîne, et elle n’est plus en retard', async () => {
  // La liste d'une équipe qui prépare pour plusieurs compagnies, commande par commande : NORD, SUD, OUEST, puis NORD de
  // nouveau… Après NORD/YC, le Montage enchaîne NORD/BC : les commandes qu'elle double finissent encore à l'heure. En
  // retard de 28 min dans l'ordre de la liste, elle finit à l'heure : une commande en retard de moins. Ensuite, chaque
  // autre commande de la compagnie ferait finir plus tard une commande déjà en retard : le Montage garde son ordre. Avant
  // la retouche 49.1, il regroupait bien plus (12 → 4 changements), trois commandes déjà en retard finissaient plus tard
  // et le plus grand retard montait de 187,7 à 222,1 min.
  // Les allers-retours, eux, montent de 4 à 6 : NORD/BC ne sépare plus OUEST/YC de SUD/BC (« SUD, OUEST, SUD, OUEST »).
  const u = await unite('lignes');
  for (const d of JOURS) {
    assert.deepEqual(retardsQuiChangent(u.retardsAvant[d], u.retardsApres[d]), { 'NORD/BC': [28, 0] }, d);
    assert.deepEqual(u.montageAvant[d], ['NORD/YC', 'SUD/YC', 'EST/CREW + SUD/CREW', 'OUEST/YC', 'NORD/BC', 'SUD/BC', 'OUEST/BC', 'NORD/PC', 'OUEST/PC', 'NORD/CREW',
      'OUEST/CREW', 'NORD/SPML', 'SUD/SPML', 'OUEST/SPML'], d);
    assert.deepEqual(u.montageApres[d], ['NORD/YC', 'NORD/BC', 'SUD/YC', 'EST/CREW + SUD/CREW', 'OUEST/YC', 'SUD/BC', 'OUEST/BC', 'NORD/PC', 'OUEST/PC', 'NORD/CREW',
      'OUEST/CREW', 'NORD/SPML', 'SUD/SPML', 'OUEST/SPML'], d);
    assert.deepEqual([u.avant[d].allersRetoursParEquipe, u.apres[d].allersRetoursParEquipe], [{ mo: 4 }, { mo: 6 }], d);
  }
});

test('l’unité non saturée : les deux mesures baissent, aucune commande en retard, règle coupée comme en marche', async () => {
  // Le Montage, une ligne par commande, fait toutes les commandes d'une compagnie à la suite : NORD, puis SUD, puis OUEST.
  // Ses changements de compagnie passent de 12 à 2, ses allers-retours de 4 à 0. Aucune commande ni aucun vol en retard.
  const u = await unite('nonSaturee');
  for (const d of JOURS) {
    const a = u.avant[d], b = u.apres[d];
    assert.ok(b.changements < a.changements && b.allersRetours < a.allersRetours, d + ' : les deux mesures baissent');
    assert.deepEqual([a.allersRetoursParEquipe, b.allersRetoursParEquipe], [{ mo: 4 }, {}], d);
    for (const r of [u.retardsAvant[d], u.retardsApres[d]]) assert.deepEqual(Object.keys(r).filter(id => r[id] !== 0), [], d + ' : aucune commande en retard');
    assert.deepEqual([a.volsEnRetard, b.volsEnRetard], [0, 0], d + ' : aucun vol en retard');
    assert.deepEqual(u.montageAvant[d], ['NORD/YC', 'SUD/YC', 'EST/CREW + SUD/CREW', 'OUEST/YC', 'NORD/BC', 'SUD/BC', 'OUEST/BC', 'NORD/PC', 'OUEST/PC', 'NORD/CREW',
      'OUEST/CREW', 'NORD/SPML', 'SUD/SPML', 'OUEST/SPML'], d);
    assert.deepEqual(u.montageApres[d], ['NORD/YC', 'NORD/BC', 'NORD/PC', 'NORD/CREW', 'NORD/SPML', 'SUD/YC', 'EST/CREW + SUD/CREW', 'SUD/BC', 'SUD/SPML', 'OUEST/YC',
      'OUEST/BC', 'OUEST/PC', 'OUEST/CREW', 'OUEST/SPML'], d);
    // Le séjour des commandes entre deux services monte de 0,3 % : des commandes finies plus tôt attendent leur suite plus longtemps.
    assert.deepEqual([a.attenteEntreServices, b.attenteEntreServices], [74432.8, 74670], d);
  }
});
