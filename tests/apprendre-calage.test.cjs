/* Évolution 32 (d) — apprendre un calage sur les mois appris (moteur/apprendre.js, outils/apprendre-calage.cjs) : chaque
 * mois se joue (moteur/periode.js), se compare au réel (moteur/reel.js), se cale (moteur/calage-periode.js) ; le verdict
 * se juge hors échantillon contre les seuils de docs/decisions.md. L'unité fictive de l'évolution 17
 * (tests/calage-17-fictif.cjs) ; des heures fabriquées d'après son travail simulé, à un facteur connu près, ou sans
 * lien avec lui (tests/apprentissage-fictif.cjs). Tout est inventé : unité, vols, secteurs, rôles, heures. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const T = require('../tableur.js');
const PE = require('../moteur/periode.js');
const CO = require('../compagnies.js');
const R = require('../moteur/reel.js');
const C = require('../moteur/calage-periode.js');
const MA = require('../mois-appris.js');
const A = require('../moteur/apprendre.js');
const F = require('./calage-17-fictif.cjs');
const AF = require('./apprentissage-fictif.cjs');

const LE = '2026-12-01T08:00:00.000Z';
const OUTILS = path.join(__dirname, '..', 'outils');
const lancer = (outil, ...args) => spawnSync(process.execPath, [path.join(OUTILS, outil), ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });

/** La période fictive jouée d'un seul tenant, comme outils/simuler-periode.cjs la joue : son bilan fait le réel fabriqué. */
let bilan;
const bilanDeLaPeriode = () => {
  if (!bilan) { const pret = CO.preparerSauvegarde(F.sauvegarde(), F.vols()); bilan = PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {}).bilan; }
  return bilan;
};
/** Les mois appris d'un classeur fictif : la feuille « Vols » (le programme daté de l'unité fictive) et la feuille « Heures ». */
const moisAppris = heures => MA.lireClasseur([{ nom: 'Vols', lignes: T.lireCsv(F.volsCsv()) }, { nom: 'Heures', lignes: heures }],
  { fichier: 'classeur.xlsx', importeLe: LE }).mois;
const apprendre = (mois, o = {}) => A.apprendre(F.sauvegarde(), mois, { correspondance: AF.CORRESPONDANCE, date: LE, ...o });
const sansMois = (mois, m) => mois.filter(x => x.mois !== m);

test('des heures qui suivent le travail simulé à un facteur connu près : le calage retrouve le facteur, et le verdict tient', () => {
  const r = apprendre(moisAppris(AF.heuresDuBilan(bilanDeLaPeriode())));
  assert.deepEqual(r.mois, ['2026-09', '2026-10', '2026-11']);
  assert.deepEqual(r.blocs.map(b => [b.mois, b.du, b.au, b.jours]), [[['2026-09', '2026-10', '2026-11'], '2026-09-28', '2026-11-29', 63]], 'des mois qui se suivent : un seul tenant');
  const ligne = nom => r.rapport.lignes.find(l => l.nom === nom);
  for (const [nom, k] of [['Cuisine', AF.FACTEURS.cuisine], ['Plonge', AF.FACTEURS.plonge]]) {
    assert.equal(ligne(nom).retenu.modele, 'x-a', nom);
    assert.ok(Math.abs(ligne(nom).retenu.parametres.a - k) < 0.03, nom + ' : a = ' + ligne(nom).retenu.parametres.a + ', attendu ' + k);
  }
  assert.equal(ligne('Bureau').retenu.modele, 'constante');
  // Le verdict, hors échantillon : un mois laissé de côté (trois mois appris).
  const v = r.verdict;
  assert.equal(v.decoupage, 'mois');
  assert.equal(v.tient, true, v.texte);
  assert.equal(v.texte, 'tient');
  // (Évolution 32, seconde moitié : le verdict juge le total de l'unité sur trois seuils ; « lignes » n'est plus un critère.)
  assert.deepEqual(v.criteres.map(c => [c.code, c.tient]), [['ecart', true], ['biais', true], ['bande', true]]);
  const [ecart, biais, bande] = v.criteres.map(c => c.valeur);
  assert.ok(ecart > 0 && ecart <= 0.05 && Math.abs(biais) <= 0.02 && bande >= 0.7 && bande <= 0.9, JSON.stringify(v.criteres));
  // Chaque groupe de rôles dit son état ; ses mesures hors échantillon restent.
  assert.deepEqual(v.lignes.map(l => [l.nom, l.etat, l.tient, !!l.sansObjet]), [['Cuisine', 'cale', true, false], ['Plonge', 'cale', true, false], ['Bureau', 'non-simule', true, true]]);
  assert.match(v.lignes[0].texte, /^calé, « × a » : mieux que la constante \(\d+,?\d* contre \d+,?\d* ETP\), mieux que le calcul seul/);
  assert.ok(v.lignes[0].constante.bat && v.lignes[0].calcul.bat && v.lignes[0].erreur < v.lignes[0].constante.erreur);
  // Les jours jugés : ceux où chaque ligne a son prévu d'un modèle qui ne les a pas appris.
  assert.equal(v.jours, r.previsions.unite.length);
  assert.ok(v.jours > 40);
  // La politique : celle de calage-periode.js, avec la signature de ce que le calage suppose ; aucune heure réelle.
  assert.deepEqual(r.politique.lignes.map(l => [l.nom, l.modele]), [['Cuisine', 'x-a'], ['Plonge', 'x-a'], ['Bureau', 'constante']]);
  assert.equal(r.politique.signature, r.signature.empreinte);
  assert.deepEqual(C.validerPolitique(r.politique).lignes, r.politique.lignes);
});

test('des heures sans lien avec le travail : le verdict ne tient pas, par l’écart moyen du total, et dit pourquoi', () => {
  const r = apprendre(moisAppris(AF.heuresDuBilan(bilanDeLaPeriode(), { mode: 'sans lien' })));
  const v = r.verdict;
  assert.equal(v.tient, false);
  assert.match(v.texte, /^ne tient pas : écart moyen du total de l’unité, par jour : \d+,?\d* % du réel en moyenne \(5 % du réel au plus\)/);
  const ecart = v.criteres.find(c => c.code === 'ecart');
  assert.equal(ecart.tient, false);
  assert.ok(ecart.valeur > 0.05, 'écart moyen : ' + ecart.valeur);
  assert.deepEqual(v.criteres.map(c => c.code), ['ecart', 'biais', 'bande'], 'trois seuils, rien sur les lignes');
  // Les lignes ne jugent plus le calage : elles disent leur état, et leurs mesures.
  for (const nom of ['Cuisine', 'Plonge']) {
    const l = v.lignes.find(x => x.nom === nom);
    assert.deepEqual([l.etat, l.tient], ['constante', false], nom);
    assert.match(l.texte, /^comme les mois passés, aucune formule retenue, « constante » : pas mieux que la constante/);
    assert.ok(!v.raisons.some(x => x.startsWith(nom + ' : ')), nom + ' n’est pas une raison du verdict');
  }
});

/* Évolution 32, seconde moitié : chaque groupe de rôles dit son état — calé, le calcul tel quel, comme les mois passés, non
 * simulé —, d'après le modèle que son effectif prévu suit ; ses mesures hors échantillon restent, sans juger le calage. */
test('chaque groupe de rôles dit son état : calé, le calcul tel quel, comme les mois passés, non simulé', () => {
  const erreurs = x => ({ erreurs: { semaines: x, mois: null } });
  const ligne = (nom, modele, e, references) => ({ nom, cale: true, validation: 'semaines', retenu: { modele, nom: modele === 'x-a' ? '× a' : modele, parametres: {} },
    candidats: modele === 'x-a' ? [{ modele, ...erreurs(e) }] : [], references });
  const rapport = { lignes: [
    ligne('Cuisine', 'x-a', 0.5, { constante: erreurs(1.4), moteur: erreurs(0.9) }),
    ligne('Magasin', 'moteur', 0.6, { constante: erreurs(1.1), moteur: erreurs(0.6) }),
    ligne('Accueil', 'constante', 0.7, { constante: erreurs(0.7), moteur: erreurs(2.5) }),
    { nom: 'Quai', cale: false, raison: 'trop peu de jours comparés' },
    ligne('Bureau', 'constante', 0.1, { constante: erreurs(0.1), moteur: erreurs(3) })] };
  // Le total : trois semaines, un prévu à 1 % près du réel.
  const unite = Array.from({ length: 21 }, (_, i) => ({ date: '2031-03-' + String(i + 3).padStart(2, '0'), reel: 20, prevu: 20 + (i % 2 ? 0.2 : -0.2) }));
  const v = A.verdictDe(rapport, { unite, lignes: [] }, { mois: 1, hors: ['Bureau'] });
  assert.deepEqual(v.lignes.map(l => [l.nom, l.etat]), [['Cuisine', 'cale'], ['Magasin', 'calcul'], ['Accueil', 'constante'], ['Quai', 'calcul'], ['Bureau', 'non-simule']]);
  assert.deepEqual(v.lignes.map(l => A.ETATS[l.etat]), ['calé', 'le calcul tel quel', 'comme les mois passés', 'le calcul tel quel', 'non simulé']);
  // Les mesures restent : la correction bat la constante et le calcul seul ; le calcul seul ne bat pas lui-même.
  assert.deepEqual([v.lignes[0].tient, v.lignes[0].erreur, v.lignes[0].constante.erreur, v.lignes[0].calcul.erreur], [true, 0.5, 1.4, 0.9]);
  assert.equal(v.lignes[1].tient, false);
  assert.equal(v.lignes[3].texte, 'le calcul tel quel : pas de calage, trop peu de jours comparés');
  assert.equal(v.lignes[4].texte, 'non simulé : hors simulation, la constante, sans objet');
  // Le verdict ne juge que le total : il tient, même si des lignes ne font pas mieux que la constante et que le calcul seul.
  assert.deepEqual(v.criteres.map(c => [c.code, c.tient]), [['ecart', true], ['biais', true], ['bande', false]]);
  assert.equal(v.tient, false, 'la bande : un prévu si juste que le réel y tombe trop souvent');
  assert.deepEqual(v.raisons, ['jours où le réel tombe dans la bande P10–P90 : 100 % des 21 jours (de 70 à 90 % des jours)']);
  // Ce que le calage garde : l'état et l'écart de chaque ligne ; calages-gardes.js le relit.
  const r = A.resumeDuVerdict(v);
  assert.deepEqual(r.lignes.map(l => [l.nom, l.etat, l.erreur]), [['Cuisine', 'cale', 0.5], ['Magasin', 'calcul', 0.6], ['Accueil', 'constante', 0.7],
    ['Quai', 'calcul', undefined], ['Bureau', 'non-simule', undefined]]);
});

test('deux mois qui ne se suivent pas se jouent chacun de son côté ; un mois sans heures coupe la période', () => {
  const tous = moisAppris(AF.heuresDuBilan(bilanDeLaPeriode()));
  const a = A.creerApprentissage(F.sauvegarde(), sansMois(tous, '2026-10'), { correspondance: AF.CORRESPONDANCE, date: LE });
  assert.deepEqual(a.blocs.map(b => [b.mois, b.du, b.au, b.jours]), [[['2026-09'], '2026-09-28', '2026-09-30', 3], [['2026-11'], '2026-11-01', '2026-11-29', 29]]);
  assert.deepEqual([a.total, a.fait, a.fini], [32, 0, false]);
  assert.throws(() => a.resultat(), /l’apprentissage n’est pas fini : 0 jours joués sur 32/);
  // Pas à pas : chaque jour dit où il en est.
  const pas = [];
  for (let x = a.suivant(); x; x = a.suivant()) pas.push(x);
  assert.equal(pas.length, 32);
  assert.deepEqual(pas[0], { date: '2026-09-28', bloc: 1, blocs: 2, fait: 1, total: 32 });
  assert.deepEqual(pas[3], { date: '2026-11-01', bloc: 2, blocs: 2, fait: 4, total: 32 });
  assert.equal(a.suivant(), null);
  const r = a.resultat();
  // Novembre repart sans veille : ses jours de travail sont ceux de novembre joué seul, au champ près.
  const seul = apprendre(tous.filter(x => x.mois === '2026-11'));
  const nov = w => w.date >= '2026-10-31';
  assert.deepEqual(JSON.parse(JSON.stringify(r.bilan.joursTravail.filter(nov))), JSON.parse(JSON.stringify(seul.bilan.joursTravail)));
  // Joués d'un seul tenant, le 30 septembre et le 31 octobre sont des jours de travail complets ; ici, chacun est au bord d'un bloc.
  assert.deepEqual(r.bilan.joursTravail.filter(w => !w.complet).map(w => w.date), ['2026-09-27', '2026-09-30', '2026-10-31', '2026-11-29']);
  assert.deepEqual(bilanDeLaPeriode().joursTravail.filter(w => !w.complet).map(w => w.date), ['2026-09-27', '2026-11-29']);
  assert.ok(!r.bilan.joursTravail.some(w => w.date >= '2026-10-01' && w.date <= '2026-10-30'), 'octobre ne se joue pas');
  // Septembre n'a que trois jours : aucune ligne ne se valide par mois (deux mois de quatorze jours), le jugement non plus.
  assert.deepEqual(r.previsions.lignes.map(l => l.decoupage), ['semaines', 'semaines', 'semaines']);
  assert.equal(r.verdict.decoupage, 'semaines');
  // Les heures d'octobre retirées, ses vols gardés : octobre n'apprend plus, et coupe la période de la même façon.
  const sansHeures = tous.map(m => (m.mois === '2026-10' ? { mois: m.mois, vols: m.vols } : m));
  assert.deepEqual(A.creerApprentissage(F.sauvegarde(), sansHeures, { correspondance: AF.CORRESPONDANCE }).blocs.map(b => b.mois), [['2026-09'], ['2026-11']]);
  // Un seul mois : une semaine laissée de côté ; aucun mois complet : rien à apprendre.
  assert.equal(seul.verdict.decoupage, 'semaines');
  assert.throws(() => apprendre(tous.map(m => ({ mois: m.mois, vols: m.vols }))), /aucun mois appris n’a ses vols et ses heures : rien à apprendre\./);
});

test('la même entrée deux fois : le même calage, champ par champ', () => {
  const mois = moisAppris(AF.heuresDuBilan(bilanDeLaPeriode()));
  const un = apprendre(mois), deux = apprendre(JSON.parse(JSON.stringify(mois)));
  assert.equal(JSON.stringify(A.calageDe(un)), JSON.stringify(A.calageDe(deux)));
  assert.equal(JSON.stringify(un.rapport), JSON.stringify(deux.rapport));
  assert.equal(JSON.stringify(un.verdict), JSON.stringify(deux.verdict));
  // Le calage gardé : aucune heure réelle, ni dans sa politique ni dans son verdict.
  const garde = A.calageDe(un);
  assert.deepEqual(Object.keys(garde), ['id', 'nom', 'date', 'mois', 'politique', 'correspondance', 'signature', 'verdict']);
  assert.equal(garde.nom, 'Calage de septembre 2026 à novembre 2026');
  assert.doesNotMatch(JSON.stringify(garde), /"reel"|heures r/);
  // Refait un autre jour, le même apprentissage donne le même calage : l'identifiant ne dépend ni de la date ni du nom.
  const plusTard = A.calageDe({ ...un, date: '2027-01-04T10:00:00.000Z', politique: { ...un.politique, date: '2027-01-04T10:00:00.000Z' } }, { nom: 'Autre nom' });
  assert.equal(plusTard.id, garde.id);
  assert.deepEqual([plusTard.date, plusTard.nom], ['2027-01-04T10:00:00.000Z', 'Autre nom']);
  // La règle d'enchaînement coupée change ce que suppose le calage (les réglages de l'unité, hors temps et équipes), donc son identifiant.
  const coupe = apprendre(mois, { enchainer: false });
  assert.deepEqual(A.aRefaire(un.signature, coupe.signature).parties, ['autres']);
  assert.notEqual(A.calageDe(coupe).id, garde.id);
});

test('retouche 50b.1 : une seule signature d’un calage, aux règles d’import de l’unité ; l’apprentissage la rend telle quelle', () => {
  const W = require('../moteur/import-flights.js');
  const mois = moisAppris(AF.heuresDuBilan(bilanDeLaPeriode())), s = F.sauvegardeAvecRegles();
  const o = { correspondance: AF.CORRESPONDANCE };
  // Les règles de l'unité, celles de sa sauvegarde : pas les règles par défaut.
  const sig = A.signatureDuCalage(s, mois, o);
  assert.equal(sig.parties.regles, C.empreinte(JSON.stringify(W.reglesCompletes(F.REGLES_PROPRES))));
  assert.notEqual(sig.parties.regles, A.signatureDuCalage(F.sauvegarde(), mois, o).parties.regles, 'une unité sans règles : les défauts');
  assert.deepEqual(A.signatureDuCalage(s, mois, { ...o, regles: W.reglesCompletes() }).parties.regles,
    A.signatureDuCalage(F.sauvegarde(), mois, o).parties.regles, 'des règles données l’emportent');
  // L'apprentissage signe par elle : le calage appris est « à jour » dès qu'il est appris, sur la même unité.
  const r = A.apprendre(s, mois, { ...o, date: LE });
  assert.deepEqual(r.signature, sig);
  assert.deepEqual(A.aRefaire(r.signature, A.signatureDuCalage(s, mois, o)), { aRefaire: false, parties: [], noms: [], texte: 'à jour' });
  // La correspondance et les décisions de la sauvegarde, sans elles ; les mois qui apprennent, dans l'ordre ; la part des mois déjà signée.
  const avecCalage = { ...s, contenu: { ...s.contenu, 'ory-calage-v1': { correspondance: AF.CORRESPONDANCE, decisions: {} } } };
  assert.deepEqual(A.signatureDuCalage(avecCalage, mois), sig);
  assert.deepEqual(A.signatureDuCalage(s, [...mois].reverse().concat([{ mois: '2026-12', heures: mois[0].heures }]), o), sig);
  assert.deepEqual(A.signatureDuCalage(s, [], { ...o, partDesMois: sig.parties.mois }), r.signature, 'la part des mois gardée (la page) : la signature de l’apprentissage');
  // Une règle d'import changée : « à refaire : les règles d'import ont changé » ; remise : à jour.
  const autre = F.sauvegardeAvecRegles({ ...F.REGLES_PROPRES, icaoExclus: ['ZZT', 'ZZU'] });
  assert.equal(A.aRefaire(sig, A.signatureDuCalage(autre, mois, o)).texte, 'à refaire : les règles d’import ont changé');
  assert.equal(A.aRefaire(sig, A.signatureDuCalage(F.sauvegardeAvecRegles(), mois, o)).texte, 'à jour');
  // Des règles illisibles : une erreur, rien n'est « à jour ».
  const abimee = { ...s, contenu: { ...s.contenu, 'ory-import-winrest-v1': { schema: 'ory-import-winrest', version: 9, regles: {} } } };
  assert.throws(() => A.signatureDuCalage(abimee, mois, o), /version 9 inconnue/);
});

test('ce que le calage garde tient dans calages-gardes.js : un nom rogné de 80 caractères, des textes de 2000 ; le découpage suit les lignes', () => {
  const r = { date: LE, mois: ['2026-09', '2026-10'], politique: { date: LE, periode: null, signature: null, lignes: [] }, correspondance: AF.CORRESPONDANCE,
    signature: { empreinte: '00000000', parties: { unite: '00000000', correspondance: '00000000', regles: '00000000', mois: '00000000' } },
    verdict: { tient: false, decoupage: 'mois', jours: 40, texte: 'ne tient pas : ' + 'x'.repeat(3000), criteres: [{ code: 'ecart', tient: false, valeur: 0.08, texte: 'y'.repeat(2500) }],
      lignes: [{ nom: 'Cuisine', tient: false, texte: 'z'.repeat(2001) }] } };
  const c = A.calageDe(r, { nom: '  Calage d’essai  ' });
  assert.equal(c.nom, 'Calage d’essai');
  assert.equal(A.calageDe(r, { nom: 'n'.repeat(79) + ' suite' }).nom, 'n'.repeat(79), 'coupé à 80, puis rogné');
  assert.equal(A.calageDe(r, { nom: '   ' }).nom, 'Calage de septembre 2026 à octobre 2026');
  for (const t of [c.verdict.texte, c.verdict.criteres[0].texte, c.verdict.lignes[0].texte]) { assert.equal(t.length, A.MAX_TEXTE); assert.ok(t.endsWith('…')); }
  assert.equal(A.resumeDuVerdict({ ...r.verdict, texte: 'tient' }).texte, 'tient', 'un texte court reste tel quel');
  // Le découpage du jugement : par mois quand toutes les lignes qui ont un prévu le sont ; sans prévision, d'après les mois appris.
  assert.equal(A.decoupageDe({ lignes: [{ decoupage: 'mois' }, { decoupage: null }, { decoupage: 'mois' }] }, 3), 'mois');
  assert.equal(A.decoupageDe({ lignes: [{ decoupage: 'mois' }, { decoupage: 'semaines' }] }, 3), 'semaines');
  assert.equal(A.decoupageDe({ lignes: [] }, 2), 'mois');
  assert.equal(A.decoupageDe(null, 1), 'semaines');
});

test('les prévisions hors échantillon : calage-periode.js rend le même rapport qu’avant, et le prévu de chaque jour', () => {
  const r = apprendre(moisAppris(AF.heuresDuBilan(bilanDeLaPeriode())));
  assert.equal(JSON.stringify(C.caler(r.comparaison)), JSON.stringify(r.rapport), 'le rapport ne change pas');
  const cuisine = r.previsions.lignes.find(l => l.nom === 'Cuisine'), retenu = r.rapport.lignes.find(l => l.nom === 'Cuisine').retenu;
  assert.equal(cuisine.decoupage, 'mois');
  // Le prévu d'un jour vient d'un modèle appris sans son mois : un autre a que celui de tous les jours, proche de lui.
  const j = cuisine.jours[10], a = j.prevu / j.simule;
  assert.ok(Math.abs(a - retenu.parametres.a) > 1e-9 && Math.abs(a - retenu.parametres.a) < 0.05, 'a hors échantillon ' + a);
  assert.ok(cuisine.jours.every(x => x.date >= '2026-10-01'), 'septembre (trois jours) n’est jamais laissé de côté : il n’a pas de prévu par mois');
  const u = r.previsions.unite[0], lignes = r.previsions.lignes.map(l => l.jours.find(x => x.date === u.date));
  assert.ok(Math.abs(u.prevu - lignes.reduce((n, x) => n + x.prevu, 0)) < 1e-9, 'le total : la somme des lignes');
});

test('l’outil rend le calage de la chaîne d’aujourd’hui (simuler-periode puis caler-periode), aux dates près', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-apprendre-'));
  try {
    const f = nom => path.join(dossier, nom);
    // La chaîne d'aujourd'hui : la période jouée, puis le réel au format d'aujourd'hui, comparé et calé.
    fs.writeFileSync(f('sauvegarde.json'), JSON.stringify(F.sauvegarde()));
    fs.writeFileSync(f('vols-dates.csv'), F.volsCsv());
    const reelCsv = F.reelCsv(bilanDeLaPeriode());
    fs.writeFileSync(f('reel.csv'), reelCsv);
    fs.writeFileSync(f('correspondance.json'), JSON.stringify(F.CORRESPONDANCE));
    const p = lancer('simuler-periode.cjs', f('sauvegarde.json'), f('vols-dates.csv'), '--sans-detail');
    assert.equal(p.status, 0, p.stderr);
    fs.writeFileSync(f('periode.json'), p.stdout);
    const chaine = lancer('caler-periode.cjs', f('periode.json'), f('reel.csv'), f('correspondance.json'));
    assert.equal(chaine.status, 0, chaine.stderr);
    const attendu = JSON.parse(chaine.stdout);
    // L'outil : les mêmes vols et les mêmes heures, dans un classeur ; la même correspondance.
    fs.writeFileSync(f('classeur.xlsx'), T.ecrireClasseur([{ nom: 'Vols', lignes: T.lireCsv(F.volsCsv()) }, { nom: 'Heures', lignes: T.lireCsv(reelCsv) }]));
    const outil = lancer('apprendre-calage.cjs', f('sauvegarde.json'), f('classeur.xlsx'), '--correspondance', f('correspondance.json'));
    assert.equal(outil.status, 0, outil.stderr);
    const sortie = JSON.parse(outil.stdout);
    assert.deepEqual(Object.keys(sortie), ['calage', 'rapport', 'verdict']);
    assert.equal(JSON.stringify(sortie.rapport), JSON.stringify(attendu.rapport), 'le même rapport');
    const politique = C.politiqueDe(attendu.rapport, { correspondance: F.CORRESPONDANCE });
    assert.equal(JSON.stringify(sortie.calage.politique.lignes), JSON.stringify(politique.lignes), 'la même politique');
    assert.equal(sortie.calage.politique.sigmaUnite, politique.sigmaUnite);
    assert.deepEqual(sortie.calage.politique.periode, { debut: attendu.calage.periode.debut, fin: attendu.calage.periode.fin });
    assert.match(outil.stderr, /Calage « Calage de septembre 2026 à novembre 2026 » : il (ne )?tient/);
    // Sans --correspondance : celle de la sauvegarde ; sans elle, l'outil le dit.
    const sans = lancer('apprendre-calage.cjs', f('sauvegarde.json'), f('classeur.xlsx'));
    assert.equal(sans.status, 1);
    assert.match(sans.stderr, /aucune correspondance des rôles avec la simulation/);
    const sv = F.sauvegarde();
    sv.contenu['ory-calage-v1'] = { correspondance: F.CORRESPONDANCE, decisions: {} };
    fs.writeFileSync(f('sauvegarde-calage.json'), JSON.stringify(sv));
    const avec = lancer('apprendre-calage.cjs', f('sauvegarde-calage.json'), f('classeur.xlsx'));
    assert.equal(avec.status, 0, avec.stderr);
    assert.equal(JSON.stringify(JSON.parse(avec.stdout).rapport), JSON.stringify(attendu.rapport));
    // Le modèle vide : il se relit sans erreur, sans aucun mois.
    const m = lancer('apprendre-calage.cjs', '--modele', f('modele.xlsx'));
    assert.equal(m.status, 0, m.stderr);
    // Évolution 45 (d) : le « classeur des mois passés » (avant : « classeur standard d’apprentissage »).
    assert.equal(m.stderr.trim(), 'Modèle du classeur des mois passés : ' + f('modele.xlsx') + '.');
    assert.match(lancer('apprendre-calage.cjs').stderr, /--modele classeur-mois-passes\.xlsx/);
    assert.equal(lancer('apprendre-calage.cjs', f('sauvegarde.json'), f('modele.xlsx'), '--correspondance', f('correspondance.json')).status, 1);
    assert.equal(lancer('apprendre-calage.cjs', f('sauvegarde.json')).status, 2, 'un fichier manque : l’usage');
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
});
