/* Retouche 40.1 (a) — une classe « avec des vols » sans vol ne se calcule pas. Avec une liste des compagnies, le calcul
 * reçoit les classes de la liste que porte le programme, les départs des commandes fixes et les classes ajoutées à la main
 * avant la liste ; une classe d'une compagnie « Avec des vols » qu'aucun vol ne porte ne donne rien, ni commande, ni lot.
 * Elle reste dans la liste. Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const A = require('../ateliers.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const { simulerPeriode, ecrireJson } = require('../outils/simuler-periode.cjs');

const CSV = F.volsDatesCsv(4, '2031-03-03');
const VOLS = () => UI.parseFlights(CSV, { eta: true, spmlParCabine: true, date: true });
const IDS = () => C.idsDuProgramme(VOLS());
const avecEtat = (s, etat) => { const x = JSON.parse(JSON.stringify(s)); x.contenu['ory-ateliers-v1'] = etat; return x; };
const etatDe = s => A.valider(s.contenu['ory-ateliers-v1']);
/** « En faire ma liste », comme la page : la liste telle qu'elle est, sur le programme importé. */
const faireLaListe = s => { const e = etatDe(s); return avecEtat(s, A.valider({ ...e, compagnies: C.listeDesVols(VOLS(), e) })); };
/** Un geste de « Commandes », comme la page : l'état, puis ses classes retirées et ajoutées alignées sur la liste. */
const geste = (s, f) => avecEtat(s, A.valider(G.aligner(f(etatDe(s)), IDS())));

/** La période rejouée par outils/simuler-periode.cjs, telle qu'elle s'écrit (le même nom de fichier pour chaque sauvegarde).
 *  Règle d'enchaînement coupée (évolution 31 : elle joue par défaut) : les empreintes attendues datent d'avant elle. */
async function periode(sauvegarde, csv = CSV) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-sans-vol-'));
  try {
    const fs1 = path.join(dossier, 'unite.json'), fv = path.join(dossier, 'vols.csv');
    fs.writeFileSync(fs1, JSON.stringify(sauvegarde)); fs.writeFileSync(fv, csv);
    let texte = '';
    ecrireJson(await simulerPeriode(fs1, fv, null, { sansEnchainer: true }), { write: x => { texte += x; } });
    return texte;
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}
const deNeuve = texte => JSON.parse(texte).journees.flatMap(j => [
  ...Object.keys(j.resultat.parClasse).filter(id => id.startsWith('NEUVE/')),
  ...j.resultat.lots.filter(l => (l.classes || []).some(id => id.startsWith('NEUVE/'))).map(l => l.nom || l.id)]);

test('(1) une classe ajoutée par son panneau, qu’aucun vol ne porte : la période rejouée est la même, octet pour octet', async () => {
  const sans = F.sauvegardeFictive({ liste: false }), liste = faireLaListe(sans);
  assert.equal(await periode(liste), await periode(sans), '« En faire ma liste » ne change pas la période');
  // SUD n'a pas de Premium dans les vols : on la lui ajoute, par son panneau.
  assert.ok(!IDS().has('SUD/PC'));
  const apres = geste(liste, e => G.classe(e, VOLS(), 'SUD', 'PC', true));
  assert.deepEqual(etatDe(apres).compagnies.find(c => c.nom === 'SUD').classes, ['BC', 'PC', 'YC', 'CREW', 'SPML'], 'elle est dans la liste');
  assert.deepEqual(etatDe(apres).ajoutees, etatDe(liste).ajoutees, 'le geste ne l’écrit pas parmi les classes ajoutées à la main');
  assert.equal(await periode(apres), await periode(liste), 'la période ne change pas');
  // La page la propose quand même : elle reste une classe de la liste, sans vol.
  assert.deepEqual(C.sansVol(etatDe(apres), IDS()), [{ cie: 'SUD', cabine: 'PC' }]);
});

test('(2) une compagnie ajoutée « Avec des vols » avant tout import ne donne aucun lot', async () => {
  const s = F.sauvegardeFictive();
  // Ajoutée avant l'import (sur le programme d'exemple, dont elle n'a aucun vol), à partir de zéro.
  const neuve = avecEtat(s, A.valider(G.aligner(G.ajouterALaListe(etatDe(s), [], { nom: 'NEUVE', cabines: ['BC', 'YC'] }), new Set())));
  assert.deepEqual(etatDe(neuve).compagnies.at(-1), { nom: 'NEUVE', classes: ['BC', 'YC'] });
  const p = await periode(neuve);
  assert.deepEqual(deNeuve(p), [], 'aucune commande, aucun lot');
  assert.equal(p, await periode(s), 'la période est celle de l’unité sans elle');
});

test('(3) une classe ajoutée à la main avant la liste se calcule comme avant, avant et après « En faire ma liste »', async () => {
  const sans = F.sauvegardeFictive({ liste: false });
  assert.deepEqual(etatDe(sans).ajoutees, [{ cie: 'ZEN', cabine: 'YC' }], 'ZEN · Économie, ajoutée à la main, sans vol');
  const zen = texte => JSON.parse(texte).journees.map(j => j.resultat.parClasse['ZEN/YC'] ? j.resultat.parClasse['ZEN/YC'].id : null);
  const avant = await periode(sans);
  assert.deepEqual(zen(avant), ['ZEN/YC', 'ZEN/YC', 'ZEN/YC', 'ZEN/YC'], 'calculée chaque jour');
  const liste = faireLaListe(sans);
  assert.equal(await periode(liste), avant, 'après « En faire ma liste » : la même période');
  // Un geste de plus sur la liste : elle reste ajoutée à la main, calculée.
  const apres = geste(liste, e => G.classe(e, VOLS(), 'SUD', 'PC', true));
  assert.deepEqual(etatDe(apres).ajoutees, [{ cie: 'ZEN', cabine: 'YC' }]);
  assert.equal(await periode(apres), avant);
  assert.deepEqual(C.sansVol(etatDe(apres), IDS()).map(c => c.cie + '/' + c.cabine), ['SUD/PC'], 'ZEN · Économie n’est pas « sans vol » : elle se calcule');
});

/** La période d'une compagnie aux commandes fixes, telle qu'à 211aa12 : son empreinte, relevée sur ce commit
 *  (c4124b94…). Évolution 27 (a) : une compagnie qui ne part pas ce jour-là n'a plus de case « NOM/@… » ; la période perd
 *  ZEN/@ARM chaque jour (ZEN, ajoutée à la main, ne part jamais) et CANTINE/@ARM le samedi et le dimanche (sans départ
 *  fixe), avec ce qui les nommait (les lots des mises à disposition, les commandes que personne ne prépare) ; tout le reste
 *  est celui de 211aa12. L'empreinte d'après, relevée à l'évolution 27 (a). */
const EMPREINTE_FIXE_27A = '18a1e1c7e3ea3010eb2258d6b3cf779bf8f91568ee7a202e82ed3d820ed9f3eb';
test('(4) une commande fixe se calcule comme à 211aa12, sans les cases des compagnies qui ne partent pas (évolution 27 a)', async () => {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  // Une compagnie fixe : 80 en Économie du lundi au vendredi, à 11:30 ; une Affaires sans quantité (sans départ).
  st.compagnies = [...st.compagnies, { nom: 'CANTINE', classes: ['BC', 'YC'], fixe: {
    YC: { quantite: 80, jours: [1, 2, 3, 4, 5], heure: '11:30' }, BC: { quantite: 0, jours: [1, 2, 3, 4, 5, 6, 7], heure: '12:00' } } }];
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-fixe-'));
  try {
    const fs1 = path.join(dossier, 's.json'), fv = path.join(dossier, 'v.csv');
    fs.writeFileSync(fs1, JSON.stringify(s)); fs.writeFileSync(fv, F.volsDatesCsv(7, '2031-03-03'));
    const o = await simulerPeriode(fs1, fv, null, { sansEnchainer: true });   // l'empreinte date d'avant la règle d'enchaînement (évolution 31)
    const x = JSON.stringify({ bilan: o.bilan, journees: o.journees.map(j => j.resultat) });
    assert.equal(crypto.createHash('sha256').update(x).digest('hex'), EMPREINTE_FIXE_27A, 'la période, champ par champ');
    assert.ok(o.journees.every(j => j.resultat.parClasse['CANTINE/BC']), 'sa classe sans départ reste ajoutée, sans vol');
    assert.deepEqual(o.journees.map(j => !!j.resultat.parClasse['CANTINE/@ARM']), [true, true, true, true, true, false, false], 'armée les jours où elle part');
    assert.ok(o.journees.every(j => !j.resultat.parClasse['ZEN/@ARM']), 'ZEN ne part jamais');
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
});

test('le classeur des équipes : une classe de la liste sans vol n’est pas dans la feuille « Classes », et la liste la garde', () => {
  const ids = IDS(), etat = A.valider({ ...etatDe(F.sauvegardeFictive()), compagnies: [...etatDe(F.sauvegardeFictive()).compagnies, { nom: 'NEUVE', classes: ['YC'] }] });
  const eff = C.etatEffectif(etat, ids);
  assert.ok(!eff.ajoutees.some(c => c.cie === 'NEUVE'), 'pas parmi les classes ajoutées');
  assert.deepEqual(C.listeApresClasseur(etat.compagnies, ids, eff), etat.compagnies, 'réimporté tel quel : la même liste');
  // La feuille la retire : la liste aussi.
  assert.deepEqual(C.listeApresClasseur(etat.compagnies, ids, { ...eff, exclues: [...eff.exclues, 'NEUVE/YC'] }).at(-1), { nom: 'NEUVE', classes: [] });
  // Le calcul ne la lit pas : J.classesDuProgramme ne la rend pas.
  assert.ok(!J.classesDuProgramme(require('../moteur/production.js').classesDeVols(VOLS()), eff).some(c => c.cie === 'NEUVE'));
});
