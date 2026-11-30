/* Évolution 28 (b) — une compagnie fixe ne regarde plus le programme. Une fois « Fixe, sans vol », aucune ligne du
 * programme importé à son nom ne compte, ni pour la quantité, ni pour l'heure, ni pour les jours : ses départs sont ceux
 * de ses commandes fixes, et eux seuls. Ses lignes sont rattachées à elle (pas « non rattachées »), comptées à part par
 * l'import ; ses retours restent. Revenue « Avec des vols », ses lignes comptent de nouveau, sans réimport. Le chemin des
 * outils (compagnies.js, `preparerSauvegarde`, puis le moteur), comme la page. Unité, vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const A = require('../ateliers.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const VP = require('../vols-page.js');
const F = require('./plan-rejoue-fictif.cjs');
const { simulerPeriode } = require('../outils/simuler-periode.cjs');

const lireVols = csv => UI.parseFlights(csv, { eta: true, spmlParCabine: true, date: true });
const LUNDI = '2031-03-03', MARDI = '2031-03-04', MERCREDI = '2031-03-05';
/** EST, aux commandes fixes `fixe` ; le programme fictif porte cinq départs d'EST par jour (06:50 à 20:15, 750 en éco). */
const estFixe = fixe => { const s = F.sauvegardeFictive(), e = s.contenu['ory-ateliers-v1']; e.compagnies = e.compagnies.map(c => (c.nom === 'EST' ? { ...c, fixe } : c)); return s; };
const etatDe = s => A.valider(s.contenu['ory-ateliers-v1']);
const FIXE = { YC: { quantite: 80, jours: [1, 3], heure: '11:00' }, CREW: { quantite: 5, jours: [1, 3], heure: '11:00' } };
function journee(sauvegarde, vols) {
  const p = C.preparerSauvegarde(sauvegarde, vols);
  return J.jouer(J.argumentsDeLaJournee(p.sauvegarde, p.vols));
}
const lotsDEst = r => r.lots.filter(l => String(l.vol || '').startsWith('ES') || (l.classes || []).some(id => id.startsWith('EST/')));

test('le programme porte une ligne d’EST chaque jour, à une autre heure, avec une autre quantité : le calcul prend la quantité et l’heure fixes', () => {
  const vols = lireVols(F.volsCsv());
  assert.ok(vols.filter(v => v.cie === 'EST' && v.sens === 'DEP').length >= 5, 'des départs d’EST au programme');
  const r = journee(estFixe(FIXE), vols);
  assert.equal(r.parClasse['EST/YC'].pax, 80, 'la quantité fixe, pas les 750 du programme');
  assert.equal(r.parClasse['EST/CREW'].pax, 5);
  const departs = [...new Set(lotsDEst(r).filter(l => l.depart != null).map(l => l.vol + '@' + l.depart))];
  assert.deepEqual(departs, ['EST-FIXE@660'], 'un seul départ, à 11:00 : aucune ligne du programme ne compte');
  assert.equal(r.lots.some(l => /^ES3\d\d$/.test(String(l.vol))), false, 'aucun lot d’un départ d’EST du programme');
});

test('un jour non coché ne donne aucun lot, même si le programme porte une ligne', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-fixes-programme-'));
  try {
    const ecrire = (nom, x) => { const f = path.join(dossier, nom); fs.writeFileSync(f, typeof x === 'string' ? x : JSON.stringify(x)); return f; };
    const csv = F.volsDatesCsv(3, LUNDI);
    assert.ok([LUNDI, MARDI, MERCREDI].every(d => lireVols(csv).some(v => v.date === d && v.cie === 'EST' && v.sens === 'DEP')), 'EST a des lignes chaque jour');
    const r = await simulerPeriode(ecrire('fixe.json', estFixe(FIXE)), ecrire('vols.csv', csv), null);
    const parJour = Object.fromEntries(r.journees.map(j => [j.date, j.resultat]));
    const propres = d => [...new Set(lotsDEst(parJour[d]).filter(l => l.depart != null).map(l => l.vol))];
    // Le 03/03/2031 est un lundi (coché), le 04 un mardi (décoché), le 05 un mercredi (coché).
    assert.deepEqual([LUNDI, MARDI, MERCREDI].map(propres), [['EST-FIXE'], [], ['EST-FIXE']], 'le mardi, décoché : aucun lot, malgré ses lignes');
    assert.deepEqual([LUNDI, MARDI, MERCREDI].map(d => (parJour[d].parClasse['EST/YC'] || { pax: 0 }).pax), [80, 0, 80]);
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
});

test('le nombre de vols ne compte ni ses lignes du programme ni son départ fixe ; ses retours restent', () => {
  const vols = lireVols(F.volsCsv()), prepares = C.preparerVols(vols, etatDe(estFixe(FIXE))), liste = etatDe(estFixe(FIXE)).compagnies;
  const r = VP.lignes(prepares, '', C.idsDesDepartsFixes(prepares, liste));
  const autres = vols.filter(v => v.sens === 'DEP' && v.cie !== 'EST').length;
  assert.deepEqual([r.total, r.fixes], [autres, 1], 'les départs des autres compagnies ; le départ fixe, à part');
  assert.equal(VP.compte(r), autres + ' départs · 1 départ fixe');
  assert.deepEqual(r.lignes.filter(l => l.cie === 'EST').map(l => [l.id, l.heure, l.yc, !!l.fixe]), [['EST-FIXE', '11:00', 80, true]], 'sa seule ligne : « fixe »');
  assert.deepEqual(prepares.filter(v => v.cie === 'EST' && v.sens === 'RET'), vols.filter(v => v.cie === 'EST' && v.sens === 'RET'), 'ses retours restent tels quels');
});

test('l’import : ses lignes sont rattachées à elle, comptées à part, non comptées ; aucun point « non rattaché »', () => {
  const vols = lireVols(F.volsCsv()), liste = etatDe(estFixe(FIXE)).compagnies;
  const ra = C.rattacher(vols, liste, null), lignes = vols.filter(v => v.cie === 'EST' && v.sens === 'DEP').length;
  assert.deepEqual([ra.rattaches, ra.fixes, ra.nonRattaches], [vols.length - lignes, lignes, []]);
  assert.equal(VP.phraseRattachement({ rattaches: ra.rattaches, nonRattaches: 0, fixes: ra.fixes }),
    (vols.length - lignes) + ' vols rattachés à votre liste · ' + lignes + ' lignes de commandes fixes, non comptées');
  assert.equal(VP.phraseRattachement({ rattaches: 12, nonRattaches: 3, fixes: 1 }), '12 vols rattachés à votre liste, 3 non rattachés · 1 ligne de commande fixe, non comptée');
  // Rattachée par la table des codes compagnie : comptée à part aussi.
  const code = vols.map(v => (v.cie === 'EST' ? { ...v, cie: 'XES' } : v)), regles = { compagnies: { XES: 'EST' }, icaoExclus: [] };
  assert.deepEqual([C.rattacher(code, liste, regles).fixes, C.rattacher(code, liste, regles).nonRattaches], [lignes, []]);
  // Le compte rendu de la page les dit aussi, sur la ligne du rattachement, sans lien vers « Contrôles » qui n'en dit rien.
  const cr = o => VP.compteRendu({ fichier: 'vols.csv', lignes: vols.length, departs: 1, retours: 0, periode: null, rattachement: o });
  const seules = cr({ rattaches: ra.rattaches, nonRattaches: 0, fixes: ra.fixes });
  assert.equal(seules.rattachement, VP.phraseRattachement({ rattaches: ra.rattaches, nonRattaches: 0, fixes: ra.fixes }) + '.');
  assert.equal(VP.compteRenduHTML(seules).includes('data-page="mu-pas"'), false, 'sans lien vers « Contrôles »');
  assert.equal(VP.compteRenduHTML(cr({ rattaches: 12, nonRattaches: 3, fixes: 1 })).includes('data-page="mu-pas"'), true, 'des non rattachés : le lien');
  assert.deepEqual(cr({ rattaches: 12, nonRattaches: 0 }), cr(undefined), 'tout rattaché, aucune ligne fixe : le compte rendu d’avant');
  // Sans compagnie fixe : la phrase d'avant, rien à part.
  const sans = C.rattacher(vols, etatDe(F.sauvegardeFictive()).compagnies, null);
  assert.deepEqual([sans.rattaches, sans.fixes], [vols.length, 0]);
  assert.equal(VP.phraseRattachement({ rattaches: sans.rattaches, nonRattaches: 0 }), vols.length + ' vols rattachés à votre liste');
});

test('revenue « Avec des vols », ses lignes comptent de nouveau, sans réimport : le résultat d’avant', () => {
  const vols = lireVols(F.volsCsv()), base = F.sauvegardeFictive();
  const fixe = etatDe(estFixe(FIXE)), retour = G.typeDeCommandes(fixe, vols, 'EST', false);
  assert.equal(retour.compagnies.find(c => c.nom === 'EST').fixe, undefined, '« Avec des vols »');
  assert.equal(C.preparerVols(vols, retour), vols, 'le programme lui-même');
  const s = F.sauvegardeFictive(); s.contenu['ory-ateliers-v1'] = retour;
  assert.equal(JSON.stringify(journee(s, vols)), JSON.stringify(journee(base, vols)), 'le résultat de la base, champ par champ');
});

test('sans compagnie fixe, rien ne change : le programme lui-même, le même résultat', () => {
  const vols = lireVols(F.volsCsv()), dates = lireVols(F.volsDatesCsv(3, LUNDI)), s = F.sauvegardeFictive();
  for (const v of [vols, dates]) assert.equal(C.preparerVols(v, etatDe(s)), v);
  assert.equal(JSON.stringify(journee(s, vols)), JSON.stringify(J.jouer(J.argumentsDeLaJournee(s, vols))));
});
