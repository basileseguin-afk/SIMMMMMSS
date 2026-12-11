/* Évolution 32 (b) — le classeur standard d'apprentissage (mois-appris.js, moteur/reel.js) : sa feuille « Vols » (le
 * programme daté) et sa feuille « Heures » (une ligne par jour et par rôle, les heures réalisées, heures supp comprises,
 * et les heures supp à part, titulaires et intérim). Le calage apprend sur les heures standard : réalisées moins supp.
 * Le format d'aujourd'hui se lit toujours, à l'octet près ; l'en-tête décide du format. Tout est inventé : vols,
 * compagnies, secteurs, rôles, heures. */
const test = require('node:test');
const assert = require('node:assert/strict');
const MA = require('../mois-appris.js');
const R = require('../moteur/reel.js');
const T = require('../tableur.js');
const EX = require('./export-fictif.cjs');

const ENTETES = ['date', 'secteur', 'rôle', 'heures réalisées titulaires', 'heures réalisées intérim', 'heures supp titulaires', 'heures supp intérim'];
// Évolution 43 (a) : le modèle écrit les en-têtes avec une majuscule en tête ; ceux d'avant, en minuscules, se lisent encore.
const ENTETES_METIER = ENTETES.map(c => c.charAt(0).toUpperCase() + c.slice(1));
const VOLS = [['date', 'vol_id', 'compagnie', 'type_avion', 'sens', 'heure_std', 'heure_sta', 'nb_BC', 'nb_PC', 'nb_YC', 'nb_CREW', 'nb_SPML'],
  ['2031-03-02', 'ZX101', 'Compagnie fictive', 'A320', 'DEP', '07:10', '', 0, 0, 150, 6, 2],
  ['2031-03-02', 'ZX102', 'Compagnie fictive', 'A320', 'RET', '', '12:40', 0, 0, 140, 6, 0],
  ['2031-04-02', 'ZX101', 'Compagnie fictive', 'A320', 'DEP', '07:10', '', 0, 0, 120, 6, 1]];
const HEURES = [ENTETES,
  ['2031-03-02', 'Secteur froid', 'Préparateur', 56, 14, 2.5, 0],
  ['2031-03-02', 'Secteur quai', 'Chauffeur', '21:30', '7', '0', '0'],
  ['02/04/2031', 'Secteur froid', 'Préparateur', 49, 7, 0, 1]];
const classeur = (heures = HEURES, vols = VOLS) => [{ nom: 'Lisez-moi', lignes: MA.LISEZ_MOI.map(l => [l]) }, { nom: 'Vols', lignes: vols }, { nom: 'Heures', lignes: heures }];
const lire = (h, v) => MA.lireClasseur(classeur(h, v), { fichier: 'classeur.xlsx', importeLe: '2031-05-01T08:00:00.000Z' });
const standard = l => [l.date, l.role, l.titulaires, l.interim, l.supp];

test('évolution 45 (d) : le « Classeur des mois passés » ; un classeur à l’ancien nom (titre, nom de fichier) se lit toujours', () => {
  assert.equal(MA.LISEZ_MOI[0], 'Classeur des mois passés : leurs vols et leurs heures, pour le calage');
  assert.doesNotMatch(MA.LISEZ_MOI.join('\n'), /apprentissage/i);
  // Un classeur d'avant : son « Lisez-moi » porte l'ancien titre, son fichier l'ancien nom. Il se lit comme le nouveau.
  const ancien = [{ nom: 'Lisez-moi', lignes: [['Classeur standard d’apprentissage : des mois passés, pour le calage']] }, ...classeur().slice(1)];
  const meta = { importeLe: '2031-05-01T08:00:00.000Z' };
  const { fichier: f1, ...avant } = MA.lireClasseur(ancien, { ...meta, fichier: 'classeur-apprentissage.xlsx' });
  const { fichier: f2, ...neuf } = MA.lireClasseur(classeur(), { ...meta, fichier: 'classeur-mois-passes.xlsx' });
  assert.deepEqual([f1, f2], ['classeur-apprentissage.xlsx', 'classeur-mois-passes.xlsx']);
  const sansFichier = x => JSON.parse(JSON.stringify(x, (k, v) => (k === 'fichier' ? undefined : v)));
  assert.deepEqual(sansFichier(avant), sansFichier(neuf));
  assert.ok(neuf.mois.length > 0, 'des mois lus');
});

test('le modèle se relit vide sans erreur : « Lisez-moi », puis « Vols » et « Heures » avec leurs seuls en-têtes', async () => {
  const feuilles = await T.lireClasseur(T.ecrireClasseur(MA.modele()));
  assert.deepEqual(feuilles.map(f => f.nom), ['Lisez-moi', 'Vols', 'Heures']);
  assert.deepEqual(feuilles[1].lignes, [MA.COLONNES_VOLS], 'aucun exemple dans la feuille « Vols »');
  assert.deepEqual(feuilles[2].lignes, [ENTETES_METIER], 'aucun exemple dans la feuille « Heures »');
  const texte = feuilles[0].lignes.map(l => l[0] || '').join('\n');
  for (const c of ENTETES_METIER.slice(1)) assert.ok(texte.includes(c + ' :'), 'le Lisez-moi dit la colonne « ' + c + ' »');
  assert.match(texte, /Une cellule vide n’est pas un zéro : écrivez 0 quand il n’y a pas d’heures supp\./);
  assert.match(texte, /inventé/, 'son exemple se dit inventé');
  assert.doesNotMatch(texte, /\bservices?\b(?! de la simulation)/, 'le modèle dit « secteur », un service est celui de la simulation');
  const lu = MA.lireClasseur(feuilles, { fichier: 'modele.xlsx' });
  assert.deepEqual(lu.mois, [], 'le modèle vide n’apprend aucun mois');
  assert.equal(lu.fichier, 'modele.xlsx');
});

test('un classeur fictif de deux mois se lit, rangé par mois ; ses heures standard sont les réalisées moins les supp', () => {
  const lu = lire();
  assert.deepEqual(lu.mois.map(m => [m.mois, m.vols.vols.length, m.heures.lignes.length]), [['2031-03', 2, 2], ['2031-04', 1, 1]]);
  assert.equal(lu.mois[0].vols.source, 'programme', 'les vols d’un mois : la forme compacte de l’évolution 30');
  assert.deepEqual(MA.volsDuMois(lu.mois[0]).map(v => [v.date, v.id, v.sens, v.yc]), [['2031-03-02', 'ZX101', 'DEP', 150], ['2031-03-02', 'ZX102', 'RET', 140]]);
  // Une ligne gardée : le jour, le rang du rôle, les quatre nombres lus ; rien d'autre.
  assert.deepEqual(lu.mois[0].heures.roles, ['Secteur froid / Préparateur', 'Secteur quai / Chauffeur']);
  assert.deepEqual(lu.mois[0].heures.lignes, [[2, 0, 56, 14, 2.5, 0], [2, 1, 21.5, 7, 0, 0]]);
  // Les heures standard : réalisées moins supp, titulaires et intérim ; les heures supp à part.
  assert.deepEqual(MA.luDesMois(lu.mois).lignes.map(standard), [['2031-03-02', 'Secteur froid / Préparateur', 53.5, 14, 2.5],
    ['2031-03-02', 'Secteur quai / Chauffeur', 21.5, 7, 0], ['2031-04-02', 'Secteur froid / Préparateur', 49, 6, 1]]);
  // La même lecture que moteur/reel.js, le module qui lit les heures.
  const direct = R.lireHeures(HEURES);
  assert.equal(direct.format, 'standard');
  assert.deepEqual(direct.lu.lignes.map(standard), MA.luDesMois(lu.mois).lignes.map(standard));
  // En-têtes sans casse ni accents.
  const sansAccents = R.lireHeures([ENTETES.map(c => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()), HEURES[1]]);
  assert.deepEqual(standard(sansAccents.lu.lignes[0]), ['2031-03-02', 'Secteur froid / Préparateur', 53.5, 14, 2.5]);
});

test('une case vide n’est pas un zéro : sans heures supp écrites, les heures standard du rôle ce jour-là sont inconnues', () => {
  const lu = R.lireHeures([ENTETES, ['2031-03-02', '', 'Préparateur', 56, 14, '', 0], ['2031-03-03', '', 'Préparateur', 50, '', 1, ''],
    ['2031-03-04', '', 'Préparateur', '', '', '', '']]).lu;
  assert.deepEqual(lu.lignes.map(standard), [['2031-03-02', 'Préparateur', null, 14, null], ['2031-03-03', 'Préparateur', 49, 0, 1],
    ['2031-03-04', 'Préparateur', 0, 0, null]]);
  assert.equal(lu.lignes[2].vide, true, 'une ligne toute vide n’a pas de réel, comme au format d’aujourd’hui');
  const bilan = { services: [{ id: 'prepa', nom: 'Préparation' }], joursTravail: ['2031-03-02', '2031-03-03', '2031-03-04'].map(date => ({ date, complet: true,
    services: { prepa: { charge: 7, heuresSup: 0 } }, total: {} })) };
  const c = R.comparer(bilan, lu, { lignes: [{ nom: 'Prépa', roles: ['Préparateur'], services: ['prepa'] }] });
  assert.deepEqual(c.lignes[0].jours.map(j => j.date), ['2031-03-03'], 'seul le jour aux heures standard connues se compare');
  assert.deepEqual(c.lignes[0].joursSansReel.map(j => j.raison), ['rôle Préparateur : heures réalisées ou heures supp vides, heures standard inconnues',
    'rôle Préparateur : heures vides']);
});

/* Évolution 32, seconde moitié (décision du 2026-12-04) : une case incohérente — la paire des titulaires (réalisées,
 * supp) ou celle de l'intérim — est écartée avec sa raison, sans refuser le fichier ; l'autre paire de la ligne reste.
 * Une case écartée est inconnue (décision du 2026-10-29) : elle ne compte pas pour son rôle ce jour-là. */
test('une case incohérente est écartée avec sa raison, sans refuser le fichier ; la paire voisine reste', () => {
  const avec = (...l) => [ENTETES, ...l];
  const lu = lire(avec(HEURES[1],
    ['2031-03-03', 'Secteur froid', 'Préparateur', 5, 3, 6, 0],          // supp titulaires > réalisées : les titulaires écartés
    ['2031-03-04', 'Secteur froid', 'Préparateur', 5, 1, 0, 2],          // supp intérim > réalisées : l'intérim écarté
    ['2031-03-05', 'Secteur froid', 'Préparateur', 5, -2, 0, 0],         // une heure négative : l'intérim écarté
    ['2031-03-06', 'Secteur froid', 'Préparateur', 5, 4, '-0:30', 0],    // une heure supp négative : les titulaires écartés
    ['2031-03-07', 'Secteur froid', 'Préparateur', '', 4, 1, 0],         // des heures supp sans heures réalisées : les titulaires écartés
    ['2031-03-08', 'Secteur froid', 'Préparateur', 9, 4, 12, 5]));       // les deux paires écartées
  const h = lu.mois[0].heures;
  assert.deepEqual(h.ecartees, [[3, 0, 't', 'supp'], [4, 0, 'i', 'supp'], [5, 0, 'i', 'negatif'], [6, 0, 't', 'negatif'], [7, 0, 't', 'sans-realisees'],
    [8, 0, 't', 'supp'], [8, 0, 'i', 'supp']], 'le jour, le rang du rôle, la paire, la raison : aucun nombre');
  assert.deepEqual(h.lignes.slice(1), [[3, 0, null, 3, null, 0], [4, 0, 5, null, 0, null], [5, 0, 5, null, 0, null], [6, 0, null, 4, null, 0],
    [7, 0, null, 4, null, 0], [8, 0, null, null, null, null]], 'la paire écartée se vide, l’autre reste telle qu’elle est lue');
  // Les heures standard : la paire écartée est inconnue (null), pas un zéro ; la paire voisine compte.
  assert.deepEqual(MA.luDesMois(lu.mois).lignes.slice(1).map(standard), [['2031-03-03', 'Secteur froid / Préparateur', null, 3, null],
    ['2031-03-04', 'Secteur froid / Préparateur', 5, null, null], ['2031-03-05', 'Secteur froid / Préparateur', 5, null, null],
    ['2031-03-06', 'Secteur froid / Préparateur', null, 4, null], ['2031-03-07', 'Secteur froid / Préparateur', null, 4, null],
    ['2031-03-08', 'Secteur froid / Préparateur', null, null, null]]);
  // moteur/reel.js lit de même, et dit chaque raison en mots.
  const direct = R.lireHeures(avec(['2031-03-03', 'Secteur froid', 'Préparateur', 5, 3, 6, 0])).lu.lignes[0];
  assert.deepEqual(direct.ecartees, [{ categorie: 'titulaires', code: 'supp', raison: 'heures supp titulaires plus grandes que les heures réalisées' }]);
  assert.deepEqual(MA.ecarteesDe(lu).map(e => [e.date, e.role, e.categorie, e.raison]), [
    ['2031-03-03', 'Secteur froid / Préparateur', 'titulaires', 'heures supp titulaires plus grandes que les heures réalisées'],
    ['2031-03-04', 'Secteur froid / Préparateur', 'interim', 'heures supp intérim plus grandes que les heures réalisées'],
    ['2031-03-05', 'Secteur froid / Préparateur', 'interim', 'une heure négative (intérim)'],
    ['2031-03-06', 'Secteur froid / Préparateur', 'titulaires', 'une heure négative (titulaires)'],
    ['2031-03-07', 'Secteur froid / Préparateur', 'titulaires', 'heures supp titulaires sans heures réalisées'],
    ['2031-03-08', 'Secteur froid / Préparateur', 'titulaires', 'heures supp titulaires plus grandes que les heures réalisées'],
    ['2031-03-08', 'Secteur froid / Préparateur', 'interim', 'heures supp intérim plus grandes que les heures réalisées']]);
  // Contrôlée et comparée : la case écartée se lit avec sa raison ; son jour sort de la ligne qui a ce rôle.
  const ctrl = R.controler(MA.luDesMois(lu.mois));
  assert.deepEqual(ctrl.ecartees.filter(e => e.date === '2031-03-03').map(e => [e.cle, e.code, e.raison]),
    [['2031-03-03|Secteur froid / Préparateur|titulaires', 'incoherente', 'heures supp titulaires plus grandes que les heures réalisées']]);
  const bilan = { services: [{ id: 'prepa', nom: 'Préparation' }], joursTravail: ['2031-03-02', '2031-03-03'].map(date => ({ date, complet: true,
    services: { prepa: { charge: 7, heuresSup: 0 } }, total: {} })) };
  const c = R.comparer(bilan, ctrl, { lignes: [{ nom: 'Prépa', roles: ['Secteur froid / Préparateur'], services: ['prepa'] }] });
  assert.deepEqual(c.lignes[0].jours.map(j => j.date), ['2031-03-02']);
  assert.deepEqual(c.lignes[0].joursSansReel, [{ date: '2031-03-03',
    raison: 'cellule écartée (Secteur froid / Préparateur) : heures supp titulaires plus grandes que les heures réalisées' }]);
  // Des heures supp à 0 à côté d'heures réalisées vides ne sont pas des heures supp : rien n'est écarté, la paire reste
  // inconnue, comme avant.
  const zero = lire(avec(HEURES[1], ['2031-03-09', 'Secteur froid', 'Préparateur', '', 4, 0, 0])).mois[0].heures;
  assert.equal(zero.ecartees, undefined);
  assert.deepEqual(zero.lignes[1], [9, 0, null, 4, 0, 0]);
  // Une ligne sans case incohérente se lit comme avant, champ par champ.
  assert.deepEqual(lire(avec(HEURES[1])).mois[0].heures, lire(avec(HEURES[1])).mois[0].heures);
  assert.equal(lire(avec(HEURES[1])).mois[0].heures.ecartees, undefined, 'aucune case écartée : le champ n’existe pas');
});

test('chaque refus nomme la feuille, la ligne et ce qu’il faut corriger ; rien n’est lu', () => {
  const avec = (...l) => [ENTETES, ...l];
  assert.throws(() => lire(avec(HEURES[1], HEURES[2], ['2031-02-30', 'Secteur froid', 'Préparateur', 5, 0, 0, 0])), /feuille « Heures » : ligne 4 : date illisible « 2031-02-30 »/);
  assert.throws(() => lire(avec(['2031-03-03', 'Secteur froid', 'Préparateur', 'cinq', 0, 0, 0])), /ligne 2 : heures attendues \(7,5 ou 7:30\), reçu « cinq »/);
  assert.throws(() => lire([ENTETES.filter(c => c !== 'heures supp intérim'), ['2031-03-03', 'Secteur froid', 'Préparateur', 5, 0, 0]]),
    { message: 'feuille « Heures » : colonne « heures supp intérim » manquante. Colonnes attendues : ' + ENTETES.join(', ') + '.' });
  assert.throws(() => lire([ENTETES.filter(c => c !== 'secteur'), ['2031-03-03', 'Préparateur', 5, 0, 0, 0]]), /colonne « secteur » manquante/);
  assert.throws(() => lire(avec(['2031-03-03', 'Secteur froid', '', 5, 0, 0, 0])), /ligne 2 : rôle manquant/);
  // Des heures au format heure d'Excel (7:30 lu 0,3125), comme au format d'aujourd'hui.
  assert.throws(() => lire(avec(['2031-03-03', 'Secteur froid', 'Préparateur', 0.3125, 0.25, 0, 0])), /colonne « heures réalisées titulaires » : des heures au format heure d’Excel/);
  // Des en-têtes d'aucun des deux formats (perdus, ou d'un autre fichier) : refusés, les colonnes du classeur standard d'abord.
  for (const h of [[['a', 'b'], [1, 2]], [['date', 'rôle']]])
    assert.throws(() => lire(h), { message: 'feuille « Heures » : ni les colonnes du classeur standard, ni celles du format d’avant. Colonnes attendues : '
      + ENTETES.join(', ') + ' (le format d’avant : date, role, heures_titulaires, heures_interim, heures_supp).' });
  assert.deepEqual(lire([]).mois.map(m => [m.mois, !!m.vols, !!m.heures]), [['2031-03', true, false], ['2031-04', true, false]], 'une feuille « Heures » vide : aucune heure');
  // La feuille « Vols » : un programme daté, comme « Programme des vols » le lit.
  assert.throws(() => lire(HEURES, [VOLS[0].slice(1), VOLS[1].slice(1)]), /feuille « Vols » : le programme n’est pas daté : chaque vol a sa date \(colonne « Date »\)\./);
  assert.throws(() => lire(HEURES, [VOLS[0], ['2031-03-02', 'ZX101', 'Compagnie fictive', 'A320', 'ALLER', '07:10', '', 0, 0, 1, 0, 0]]),
    { message: 'feuille « Vols » : Ligne 2 : « sens » attendu : départ ou retour' });
  assert.throws(() => MA.lireClasseur([{ nom: 'Autre', lignes: [['x']] }, { nom: 'Encore', lignes: [['y']] }]), /ni feuille « Vols », ni feuille « Heures »/);
  // L'export de l'ERP ne se lit pas comme un classeur : il s'ajoute à part, pour les vols.
  assert.throws(() => MA.lireClasseur([{ nom: 'export.csv', lignes: EX.lignes({ parMois: 40 }) }]), /c’est un export de l’ERP : ajoutez-le comme export, pour les vols\./);
});

test('le mélange des deux formats est refusé ; l’en-tête décide du format', () => {
  const melange = ['date', 'role', 'heures_titulaires', 'heures_interim', 'heures supp titulaires'];
  assert.throws(() => R.lireHeures([melange, ['2031-03-02', 'Préparateur', 5, 0, 0]]),
    { message: 'le fichier mélange les deux formats : « heures_titulaires » (le format d’avant) et « heures supp titulaires » (le classeur standard). Gardez les colonnes d’un seul format.' });
  assert.throws(() => lire([['date', 'secteur', 'rôle', 'heures réalisées titulaires', 'heures réalisées intérim', 'heures supp titulaires', 'heures supp intérim', 'heures_supp'],
    ['2031-03-02', 'S', 'P', 1, 0, 0, 0, 0]]), /feuille « Heures » : le fichier mélange les deux formats : « heures_supp »/);
  assert.equal(R.formatDesHeures(['date', 'role', 'heures_titulaires', 'heures_interim']), 'ancien');
  assert.equal(R.formatDesHeures(['date', 'role', 'heures']), 'ancien');
  assert.equal(R.formatDesHeures(['date', 'secteur', 'role']), 'standard', 'des colonnes du classeur standard manquent : il le dit');
  assert.equal(R.formatDesHeures(['date', 'role', 'heures_supp_interim']), 'standard');
});

test('le format d’aujourd’hui se lit toujours, avec le même résultat à l’octet près', () => {
  const ancien = [['date', 'role', 'heures_titulaires', 'heures_interim', 'heures_supp', 'service'],
    ['2031-03-02', 'Préparateur', '7:30', '3,5', 1, 'Prépa'], ['2031-03-02', 'Agent', 14, null, null, ''],
    ['2031-03-03', 'Préparateur', null, null, 2, 'Prépa'], ['2031-04-01', 'Préparateur', -1, 7, 0, 'Prépa']];
  const avant = R.lireReel([{ nom: 'Réel', lignes: ancien }]);
  const direct = R.lireHeures(ancien);
  assert.equal(direct.format, 'ancien');
  assert.equal(JSON.stringify(direct.lu), JSON.stringify(avant), 'moteur/reel.js lit l’ancien format comme lireReel, à l’octet près');
  // Par le classeur : les mêmes lignes une fois gardées mois par mois (le numéro d'une ligne devient son rang dans son mois).
  const lu = MA.lireClasseur([{ nom: 'Heures', lignes: ancien }]);
  assert.deepEqual(lu.mois.map(m => [m.mois, m.heures.format, m.heures.avecSupp]), [['2031-03', 'ancien', true], ['2031-04', 'ancien', true]]);
  const sansLigne = l => JSON.stringify(l.map(({ ligne, ...x }) => x));
  assert.equal(sansLigne(MA.luDesMois(lu.mois).lignes), sansLigne(avant.lignes));
  // La comparaison : la même, d'un chemin à l'autre.
  const bilan = { services: [{ id: 'prepa', nom: 'Préparation' }], joursTravail: ['2031-03-02', '2031-03-03', '2031-04-01'].map(date => ({ date, complet: true,
    services: { prepa: { charge: 2, heuresSup: 1 } }, total: {} })) };
  const corr = { lignes: [{ nom: 'Prépa', roles: ['Prépa / Préparateur'], services: ['prepa'] }, { nom: 'Bureau', roles: ['Agent'], hors: true }] };
  assert.equal(JSON.stringify(R.comparer(bilan, MA.luDesMois(lu.mois), corr)), JSON.stringify(R.comparer(bilan, avant, corr)));
  // Le fichier « Réel par jour » d'une seule colonne d'heures, sans heures supp.
  const seule = [['date', 'role', 'heures'], ['2031-03-02', 'Agent', 8]];
  assert.equal(JSON.stringify(R.lireHeures(seule).lu), JSON.stringify(R.lireReel([{ nom: 'x.csv', lignes: seule }])));
  assert.equal(MA.lireClasseur([{ nom: 'Heures', lignes: seule }]).mois[0].heures.avecSupp, false);
});

test('l’export de l’ERP, ajouté pour les vols : rangé par mois, sans aucune colonne non lue', () => {
  const lignes = EX.lignes({ mois: 2, parMois: 600, debut: '2031-03-01' });
  const lu = MA.lireExport([{ nom: 'Flights', lignes }], { fichier: 'export.xlsx', importeLe: '2031-05-01T08:00:00.000Z' });
  assert.deepEqual(lu.mois.map(m => m.mois), ['2031-03', '2031-04']);
  assert.equal(lu.sansDate, 0);
  assert.equal(lu.mois.reduce((n, m) => n + m.vols.livraisons.length, 0), new Set(lignes.slice(1).map(l => l[1])).size, 'chaque livraison dans un seul mois');
  for (const m of lu.mois) {
    assert.equal(m.vols.source, 'export');
    assert.doesNotMatch(JSON.stringify(m.vols), EX.INTERDITS, 'ni prix, ni montant, ni remarque, ni article');
    assert.ok(MA.volsDuMois(m).every(v => v.date.startsWith(m.mois)), 'les vols d’un mois sont de ce mois');
  }
  // Les vols relus mois par mois : ceux de l'export entier, aux mêmes règles d'import.
  const V = require('../vols-enregistres.js');
  const tout = V.programme(V.deLExport(lignes, { fichier: 'export.xlsx', importeLe: '2031-05-01T08:00:00.000Z' }));
  assert.equal(JSON.stringify(lu.mois.flatMap(m => MA.volsDuMois(m))), JSON.stringify(tout));
});
