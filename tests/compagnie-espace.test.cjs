/* Évolution 55 (e) — un nom de compagnie que la liste accepte est accepté partout, espaces compris.
 *
 * Avant : une compagnie « EST JET » (la liste l'accepte : des espaces au milieu, aucun autour) sans vol ce jour-là
 * arrêtait tout le calcul (« compagnie × classe inconnue ») : `commandesSansVol` (moteur/production.js) ne reconnaissait
 * pas sa commande comme bien écrite, et la laissait dans le lot. Maintenant :
 * 1. « EST JET » sans vol ce jour-là donne, jour seul et période, le même résultat qu'« EST » (au nom près) ;
 * 2. une commande vraiment mal écrite (« Est Jet/YC », en minuscules) arrête toujours le calcul.
 * Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compagnies.js');
const UI = require('../ui-model.js');
const PE = require('../moteur/periode.js');
const F = require('./plan-rejoue-fictif.cjs');

/** Trois jours fictifs ; la compagnie EST ne part pas le 2e (2031-03-04). */
const SANS_EST = '2031-03-04';
const CSV = F.volsDatesCsv(3, '2031-03-03').split('\n').filter(l => !l.startsWith(SANS_EST + ',') || l.split(',')[2] !== 'EST').join('\n');
const JOUR = CSV.split('\n').filter((l, i) => i === 0 || l.startsWith(SANS_EST + ',')).join('\n');

/** La période de l'unité fictive, sa compagnie EST renommée `nom` partout (liste, lots, barème, vols) ; `retouche`
 *  change la sauvegarde avant le calcul. */
function periode(nom, csv, retouche) {
  let texte = JSON.stringify(F.sauvegardeFictive());
  if (nom !== 'EST') { texte = texte.split('"EST/').join('"' + nom + '/').split('"EST"').join('"' + nom + '"'); csv = csv.split(',EST,').join(',' + nom + ','); }
  const s = JSON.parse(texte);
  assert.ok(nom === 'EST' || s.contenu['ory-ateliers-v1'].compagnies.some(c => c.nom === nom), 'la liste porte ' + nom);
  if (retouche) retouche(s);
  const p = UI.parseFlights(csv, { eta: true, spmlParCabine: true, date: true });
  const pret = C.preparerSauvegarde(s, p.flights || p);
  return PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {});
}
const auNomPres = (r, nom) => JSON.stringify(r).split(nom).join('EST');

test('« EST JET » est un nom que la liste accepte', () => {
  assert.deepEqual(C.lire([{ nom: ' est jet ', classes: ['YC'] }]).map(c => c.nom), ['EST JET']);
  // Coupé à 40 caractères, il ne garde pas d'espace au bout (le moteur le refuserait).
  const long = C.lire([{ nom: 'A'.repeat(39) + ' B', classes: ['YC'] }])[0].nom;
  assert.equal(long, 'A'.repeat(39));
});

test('(1) « EST JET » sans vol ce jour-là : jour seul et période, le même résultat qu’« EST »', () => {
  for (const [quoi, csv] of [['jour seul', JOUR], ['période', CSV]]) {
    const est = periode('EST', csv), espace = periode('EST JET', csv);
    assert.ok(est.journees.every(j => j.extrait.ok), quoi + ' : le calcul se fait avec « EST »');
    assert.ok(espace.journees.every(j => j.extrait.ok), quoi + ' : il se fait avec « EST JET »');
    assert.equal(auNomPres(espace, 'EST JET'), JSON.stringify(est), quoi + ' : le même résultat, au nom près');
  }
});

test('(2) une commande vraiment mal écrite arrête toujours le calcul', () => {
  const casser = s => {
    const rb = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'rb');
    rb.lots = JSON.parse(JSON.stringify(rb.lots).split('EST JET/YC').join('Est Jet/YC'));
  };
  const r = periode('EST JET', JOUR, casser);
  assert.equal(r.journees[0].extrait.ok, false, 'en minuscules : refusée, le calcul s’arrête');
  assert.equal(periode('EST JET', JOUR).journees[0].extrait.ok, true, 'bien écrite : acceptée');
});
