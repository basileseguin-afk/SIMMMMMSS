/* Évolution 39 — les dessins de la page « Période » refaite, sans navigateur (periode-graphiques.js), sur l'unité fictive
 * et un programme daté fictif d'un mois (tests/periode-vues-fictif.cjs) :
 *   — la courbe des personnes : un rond par jour, creux pour un jour incomplet, un cercle par jour complet à retards, le
 *     jour le plus chargé marqué et nommé, la moyenne, les week-ends ; la fourchette seulement avec un calage ; un nom ;
 *   — les barres des heures sup : une par jour qui en a, sur le même axe des jours que la courbe ;
 *   — la petite courbe d'un service, la courbe « Avant et après » (le réel seulement s'il y en a), les deux points d'un
 *     groupe, la barre d'un critère (la zone admise, le repère) ;
 *   — les heures écrites comme ailleurs dans l'outil : des minutes sous une heure, « 2 h 30 » sous 10 h, des heures entières
 *     au-delà ; jamais de décimale, jamais de minutes au-delà de 59.
 * Vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const PG = require('../periode-graphiques.js'), PL = require('../periode-lecture.js'), T = require('./periode-vues-fictif.cjs');

const U = T.UNITES.fictive, B = T.bilan(U.sauvegarde(), U.csv(31, '2031-03-01'));
const JOURS = PL.joursDe(B, { vols: () => 3 }), CH = PL.chiffres(JOURS);
const compte = (svg, re) => (svg.match(re) || []).length;

test('la courbe des personnes : un rond par jour, les incomplets creux, les retards cerclés, le jour le plus chargé, la moyenne, les week-ends', () => {
  const svg = PG.courbeDesPersonnes(JOURS, { largeur: 1000, moyenne: CH.personnes.moyenne, pic: CH.pic, calage: false });
  const complets = JOURS.filter(j => j.complet);
  assert.equal(compte(svg, /class="pvc-point pvg-point[^"]*"/g), JOURS.length, 'un rond par jour');
  assert.equal(compte(svg, /pvc-incomplet/g), JOURS.length - complets.length, 'un rond creux par jour incomplet');
  assert.equal(compte(svg, /class="pvg-retard"/g), complets.filter(j => j.retards > 0).length, 'un cercle par jour complet à retards');
  assert.equal(compte(svg, /pvg-pic"/g), 1, 'le jour le plus chargé, marqué');
  assert.match(svg, new RegExp('le plus chargé : \\S+ ' + CH.pic.date.slice(8, 10) + '/' + CH.pic.date.slice(5, 7) + ', ' + CH.pic.personnes + '<'), 'et nommé');
  assert.match(svg, /class="pvg-moyenne"/);
  assert.equal(compte(svg, /class="pvg-weekend"/g), JOURS.filter(j => j.weekEnd).length, 'les week-ends, sur un fond discret');
  assert.doesNotMatch(svg, /pvg-fourchette/, 'sans calage, pas de fourchette');
  assert.match(svg, /role="img" aria-label="[^"]+"/, 'un nom pour les lecteurs d’écran');
  // RETOUCHE 51.1 (a) 2 : avec un calage, la ligne des personnes reste celle du calcul ; le prévu calé, une seconde ligne,
  // avec sa fourchette.
  const avec = JOURS.map(j => ({ ...j, cale: 3, p10: 2, p90: 5 }));
  const cale = PG.courbeDesPersonnes(avec, { largeur: 1000, moyenne: CH.personnes.moyenne, pic: CH.pic, calage: true, cale: 3 });
  assert.equal(compte(cale, /class="pvg-fourchette"/g), 1, 'avec un calage, la fourchette');
  assert.equal(compte(cale, /class="pvg-cale pvg-cale-ligne"/g), 1, 'et la ligne du prévu calé, la forme de « Avant et après »');
  const ligne = x => x.match(/class="pvc-unite pvg-ligne" d="([^"]*)"/)[1];
  assert.equal(ligne(cale), ligne(svg), 'la ligne des personnes : la même avec ou sans calage');
  assert.equal(compte(cale, /class="pvc-point pvg-point[^"]*"/g), JOURS.length, 'un rond par jour, ceux du calcul');
  assert.match(cale, /aria-label="Personnes de l’unité[^"]*; d’après les heures réelles, 3 ETP en moyenne, fourchette \(8 jours sur 10\) autour de chaque jour/);
  assert.doesNotMatch(svg, /pvg-cale-ligne/, 'sans calage, pas de seconde ligne');
});

test('les barres des heures sup : une par jour qui en a, sur le même axe des jours que la courbe', () => {
  const svg = PG.barresDesHeuresSup(JOURS, { largeur: 1000 }), courbe = PG.courbeDesPersonnes(JOURS, { largeur: 1000, moyenne: 1, pic: CH.pic });
  assert.equal(compte(svg, /class="pvg-barre[^"]*"/g), JOURS.filter(j => j.heuresSup > 0).length);
  const reperes = s => s.match(/data-n="\d+" data-gauche="\d+" data-droite="\d+"/)[0];
  assert.equal(reperes(svg), reperes(courbe), 'le même nombre de jours, les mêmes marges');
  assert.equal(svg.match(/width="(\d+)"/)[1], courbe.match(/width="(\d+)"/)[1], 'la même largeur');
  assert.match(svg, /aria-label="Heures sup, jour par jour : [^"]+ en tout, sur \d+ jours/);
});

test('la petite courbe, « Avant et après », les deux points d’un groupe, la barre d’un critère', () => {
  const serie = JOURS.map(j => ({ date: j.date, complet: j.complet, v: j.personnes }));
  const mini = PG.petiteCourbe(serie, CH.pic.date);
  assert.match(mini, new RegExp('data-n="' + serie.length + '"'));
  assert.equal(compte(mini, /class="pvg-pic"/g), 1);
  assert.equal(compte(PG.petiteCourbe(serie, null), /class="pvg-pic"/g), 0);
  const aa = JOURS.map((j, i) => ({ date: j.date, complet: j.complet, simule: 10, prevu: 10 + (i % 3) - 1, p10: 8, p90: 12, reel: i < 5 ? 11 : null }));
  const avec = PG.courbeAvantApres(aa, { largeur: 1000, tel: 10, cale: 10 }), sans = PG.courbeAvantApres(aa.map(j => ({ ...j, reel: null })), { largeur: 1000, tel: 10, cale: 10 });
  assert.equal(compte(avec, /class="pvg-tel-quel"/g), 1); assert.equal(compte(avec, /class="pvg-cale"/g), 1);
  assert.equal(compte(avec, /class="pvc-reel-point"/g), 5, 'le réel : un point par jour qui en a');
  assert.doesNotMatch(sans, /pvc-reel/, 'sans réel, pas de trait du réel');
  assert.ok(compte(avec, /pvg-entre pvg-ajoute/g) > 0 && compte(avec, /pvg-entre pvg-retire/g) > 0, 'l’espace entre les deux, teinté de son sens');
  assert.match(PG.haltere(4, 6, 10), /pvg-lien pvg-ajoute/); assert.match(PG.haltere(6, 4, 10), /pvg-lien pvg-retire/);
  assert.equal(PG.haltere(null, 4, 10), '');
  const [ecart] = PL.criteres({ criteres: [{ code: 'ecart', valeur: 0.03, tient: true }] });
  assert.match(PG.barreDuCritere(ecart), /class="pvg-zone"/); assert.match(PG.barreDuCritere(ecart), /pvg-repere pvg-tient"/);
  assert.doesNotMatch(PG.barreDuCritere({ ...ecart, valeur: null }), /pvg-repere/, 'pas mesuré : pas de repère');
});

test('les heures : des minutes sous une heure, « 2 h 30 » sous 10 h, des heures entières au-delà, jamais de décimale', () => {
  assert.equal(PG.heures(0), '0 h'); assert.equal(PG.heures(45), '45 min'); assert.equal(PG.heures(150), '2 h 30');
  assert.equal(PG.heures(599), '9 h 59'); assert.equal(PG.heures(1803), '30 h'); assert.equal(PG.heures(22506), '375 h');
  assert.deepEqual(PG.enDeux(150), ['2 h 30', ''], 'le chiffre « Heures sup » : le nombre et son unité, à part');
  assert.deepEqual(PG.enDeux(45), ['45', 'min']); assert.deepEqual(PG.enDeux(22506), ['375', 'h']);
  for (const m of [0, 1, 59, 60, 61, 599, 600, 601, 22506]) assert.doesNotMatch(PG.heures(m), /,|\b([6-9]\d|\d{3,}) min/, 'ni décimale, ni 60 min ou plus : ' + m);
});

test('RETOUCHE 51.1 (c) : la courbe du calcul et du réel des mois passés', () => {
  const cr = JOURS.map((j, i) => ({ date: j.date, complet: j.complet, personnes: j.personnes, weekEnd: j.weekEnd, reel: i < 6 ? 3.4 : null }));
  const svg = PG.courbeCalculEtReel(cr, { largeur: 1000 });
  assert.equal(compte(svg, /class="pvc-unite pvg-ligne"/g), 1, 'le calcul : la ligne des personnes, au bleu du calcul');
  assert.equal(compte(svg, /class="pvc-point pvg-point[^"]*"/g), JOURS.filter(j => Number.isFinite(j.personnes)).length, 'un rond par jour du calcul');
  assert.equal(compte(svg, /class="pvc-reel"/g), 1, 'le réel : un trait');
  assert.equal(compte(svg, /class="pvc-reel-point"/g), 6, 'et un carré par jour qui en a');
  assert.match(svg, /class="ds-graphique pvg-svg pvg-reel"/);
  assert.match(svg, new RegExp('data-n="' + JOURS.length + '"'), 'un jour par bande, comme les autres courbes');
  assert.match(svg, /role="img" aria-label="Le calcul et le réel des mois passés, jour par jour, du [^"]+ : personnes de l’unité, \d+ en moyenne ; le réel des mois passés sur 6 jours, 3,4 ETP en moyenne\."/);
  assert.equal(PG.courbeCalculEtReel([], { largeur: 1000 }), '');
});
