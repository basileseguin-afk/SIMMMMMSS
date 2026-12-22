/* Évolution 32, seconde moitié (d) — les mots de la page « Calage » (calage-page.js) : les mois en mots, le nom proposé
 * d'un calage, ses seuils, son état, l'effectif prévu de chaque groupe de rôles, l'état d'un mois passé, ce qu'un
 * fichier apporte. Des fonctions pures ; la page, elle, se teste dans le navigateur (tests/calage-page-browser.cjs).
 * Tout est inventé : mois, groupes, rôles, chiffres. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../calage-page.js');

test('les mois en mots : un mois, des mois d’une année, des mois sur deux années ; le nom proposé ; les jours du calendrier', () => {
  assert.equal(P.periodeEnMots(['2031-03']), 'mars 2031');
  assert.equal(P.periodeEnMots(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05']), 'janvier à mai 2027');
  assert.equal(P.periodeEnMots(['2026-11', '2026-12', '2027-01', '2027-02']), 'novembre 2026 à février 2027');
  assert.equal(P.periodeEnMots([]), '');
  assert.equal(P.nomPropose(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']), 'Janvier à juin 2027');
  assert.equal(P.nomPropose([]), 'Calage');
  assert.equal(P.joursDesMois(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']), 181);
  assert.equal(P.joursDesMois(['2028-02']), 29, 'une année bissextile');
  assert.equal(P.moisApprisEnMots(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05']), 'janvier à mai 2027 · 151 jours');
  assert.equal(P.jourEnMots('2031-03-01'), '1er mars 2031');
  assert.equal(P.jourEnMots('2031-03-07'), '7 mars 2031');
});

test('des mois qui ne se suivent pas : leurs blocs, en mots ; des mois qui se suivent : rien', () => {
  assert.equal(P.blocsEnMots(['2027-01', '2027-02', '2027-03', '2027-05', '2027-06']), 'janvier à mars 2027, puis mai à juin 2027');
  assert.equal(P.blocsEnMots(['2027-01', '2027-02']), '');
});

/** Un verdict à trois seuils, comme moteur/apprendre.js le garde. */
const verdict = (ecart, biais, bande) => ({ jours: 60, criteres: [{ code: 'ecart', tient: ecart <= 0.05, valeur: ecart }, { code: 'biais', tient: Math.abs(biais) <= 0.02, valeur: biais },
  { code: 'bande', tient: bande !== null && bande >= 0.7 && bande <= 0.9, valeur: bande }], lignes: [] });

test('les trois seuils d’un verdict : le résultat, la limite, l’état ; le premier seuil dépassé dit pourquoi', () => {
  const v = verdict(0.032, 0.011, 0.82);
  assert.deepEqual(P.seuilsDuVerdict(v).map(s => [s.nom, s.resultat, s.limite, s.tient]), [
    ['Écart moyen par jour', '3,2 %', '5 % au plus', true], ['Biais', '+1,1 %', '2 % au plus', true], ['Fourchette', '82 % des jours', 'de 70 à 90 % des jours', true]]);
  assert.equal(P.tientLesSeuils(v), true);
  assert.equal(P.raisonCourte(v), 'tient les seuils');
  assert.equal(P.raisonCourte(verdict(0.08, 0.01, 0.8)), 'écart moyen trop grand');
  assert.equal(P.raisonCourte(verdict(0.03, -0.04, 0.8)), 'biais trop grand');
  assert.equal(P.raisonCourte(verdict(0.03, 0.01, 0.6)), 'fourchette trop étroite');
  assert.equal(P.raisonCourte(verdict(0.03, 0.01, 0.95)), 'fourchette trop large');
  assert.equal(P.raisonCourte(verdict(0.03, 0.01, null)), 'fourchette pas mesurée');
  assert.equal(P.seuilsDuVerdict(verdict(0.03, 0.01, null))[2].resultat, 'pas mesuré');
  assert.equal(P.raisonCourte({ jours: 0, criteres: [] }), 'rien à comparer');
  assert.equal(P.ecartMoyen({ verdict: v }), '3,2 %');
  assert.equal(P.ecartMoyen({ verdict: null }), '—');
});

test('un verdict d’avant, à quatre critères, se lit sur les trois seuils du total', () => {
  const v = verdict(0.03, 0.01, 0.8);
  v.criteres.push({ code: 'lignes', tient: false });
  assert.equal(P.tientLesSeuils(v), true);
  assert.equal(P.seuilsDuVerdict(v).length, 3);
});

test('l’état d’un calage dans la liste : à refaire d’abord, puis tient les seuils, ou pourquoi il ne les tient pas', () => {
  const c = { verdict: verdict(0.03, 0.01, 0.8) };
  assert.deepEqual(P.etatDuCalage(c, { aRefaire: true }), { code: 'refaire', texte: 'à refaire' });
  assert.deepEqual(P.etatDuCalage(c, { aRefaire: false }), { code: 'tient', texte: 'tient les seuils' });
  assert.deepEqual(P.etatDuCalage({ verdict: verdict(0.07, 0.01, 0.8) }, { aRefaire: false }), { code: 'non', texte: 'écart moyen trop grand' });
  assert.deepEqual(P.etatDuCalage({ verdict: null }, { aRefaire: false }), { code: 'refaire', texte: 'à refaire' }, 'un calage repris d’avant, sans verdict');
});

test('l’effectif prévu d’un groupe, en mots : réduit ou augmenté de N %, tel quel, comme les mois passés, non simulé', () => {
  const xa = a => ({ modele: 'x-a', parametres: { a } });
  assert.equal(P.effectifPrevu('cale', xa(0.92)), 'le calcul, réduit de 8 %');
  assert.equal(P.effectifPrevu('cale', xa(1.31)), 'le calcul, augmenté de 31 %');
  assert.equal(P.effectifPrevu('cale', xa(1.002)), 'le calcul tel quel');
  assert.equal(P.effectifPrevu('cale', { ...xa(1), applique: true }), 'le calcul, appliqué aux temps par vol');
  assert.equal(P.effectifPrevu('cale', { modele: 'b-x-a', parametres: { a: 1.1, b: 2 } }), 'le calcul, corrigé (b + a ×)');
  assert.equal(P.effectifPrevu('calcul', { modele: 'moteur', parametres: {} }), 'le calcul tel quel');
  assert.equal(P.effectifPrevu('constante', { modele: 'constante', parametres: { c: 2 } }), 'comme les mois passés');
  assert.equal(P.effectifPrevu('non-simule', null), 'non simulé');
});

test('les groupes de rôles d’un calage : l’état du verdict, l’effectif prévu, l’écart moyen par jour ; un calage repris d’avant se lit par sa politique', () => {
  const correspondance = { lignes: [{ nom: 'Cuisine', roles: ['A / B'], services: ['cuisine'] }, { nom: 'Plonge', roles: ['C / D'], services: ['plonge'] }, { nom: 'Bureau', roles: ['E / F'], hors: true }] };
  const politique = { lignes: [{ nom: 'Cuisine', modele: 'x-a', parametres: { a: 0.92 } }, { nom: 'Plonge', modele: 'moteur', parametres: {}, nonCalee: true }, { nom: 'Bureau', modele: 'constante', parametres: { c: 2 } }] };
  const c = { correspondance, politique, verdict: { lignes: [{ nom: 'Cuisine', etat: 'cale', erreur: 0.4321 }, { nom: 'Plonge', etat: 'calcul', erreur: 1.2 }, { nom: 'Bureau', etat: 'non-simule' }] } };
  assert.deepEqual(P.groupesDuCalage(c), [
    { nom: 'Cuisine', etat: 'cale', prevu: 'le calcul, réduit de 8 %', ecart: '0,43 ETP' },
    { nom: 'Plonge', etat: 'calcul', prevu: 'le calcul tel quel', ecart: '1,2 ETP' },
    { nom: 'Bureau', etat: 'non-simule', prevu: 'non simulé', ecart: '—' }]);
  // Repris d'avant : pas de verdict ; l'état se lit par la politique et la correspondance.
  assert.deepEqual(P.groupesDuCalage({ correspondance, politique, verdict: null }).map(g => [g.nom, g.etat, g.prevu]), [
    ['Cuisine', 'cale', 'le calcul, réduit de 8 %'], ['Plonge', 'calcul', 'le calcul tel quel'], ['Bureau', 'non-simule', 'non simulé']]);
});

test('un mois passé : ses vols, ses heures, son état en mots', () => {
  assert.equal(P.volsEnMots({ vols: 1234 }), '1\u202f234 vols', 'l’espace fine insécable des milliers');
  assert.equal(P.volsEnMots({ livraisons: 1 }), '1 livraison');
  assert.equal(P.heuresEnMots({ roles: 9, jours: 31 }), '9 rôles · 31 jours');
  assert.equal(P.etatDuMois({ vols: { vols: 3 }, heures: { roles: 2, jours: 30 }, ecartees: 0 }), 'complet');
  assert.equal(P.etatDuMois({ vols: { vols: 3 }, heures: { roles: 2, jours: 30 }, ecartees: 2 }), '2 cases écartées');
  assert.equal(P.etatDuMois({ vols: { vols: 3 }, heures: { roles: 2, jours: 30 }, ecartees: 1 }), '1 case écartée');
  assert.equal(P.etatDuMois({ vols: { vols: 3 }, heures: null, ecartees: 0 }), 'vols sans heures');
  assert.equal(P.etatDuMois({ vols: null, heures: { roles: 2, jours: 30 }, ecartees: 1 }), 'heures sans vols · 1 case écartée');
  // Retouche 50b.1 : chaque partie a l'état de sa couleur (règle 16) ; les cases écartées, celle de « à refaire ».
  assert.deepEqual(P.partiesDeLEtatDuMois({ vols: { vols: 3 }, heures: { roles: 2, jours: 30 }, ecartees: 0 }), [{ texte: 'complet', etat: 'ok' }]);
  assert.deepEqual(P.partiesDeLEtatDuMois({ vols: null, heures: { roles: 2, jours: 30 }, ecartees: 2 }),
    [{ texte: 'heures sans vols', etat: 'info' }, { texte: '2 cases écartées', etat: 'refaire' }]);
  assert.deepEqual(P.partiesDeLEtatDuMois({ vols: { vols: 3 }, heures: null, ecartees: 0 }), [{ texte: 'vols sans heures', etat: 'info' }]);
  assert.equal(P.roleEnMots('Secteur froid / Préparateur'), 'Secteur froid · Préparateur');
  // Retouche 50b.1 : un nom refusé dit quoi faire (règle 21).
  assert.equal(P.refusDuNom('   ', 80), 'Un nom de 1 à 80 caractères est attendu : écrivez-en un.');
  assert.equal(P.refusDuNom(null, 80), 'Un nom de 1 à 80 caractères est attendu : écrivez-en un.');
  assert.equal(P.refusDuNom('x'.repeat(81), 80), 'Un nom de 1 à 80 caractères est attendu : écrivez-en un plus court.');
  assert.equal(P.refusDuNom(' Été fictif ', 80), null);
});

test('évolution 54 (b) : les jours qui manquent à un mois, en mots ; son état ; son point de « Contrôles », à corriger, qui mène à son panneau', () => {
  const j = (...n) => n.map(x => '2031-06-' + String(x).padStart(2, '0'));
  assert.equal(P.joursEnMots(j(12)), 'le 12');
  assert.equal(P.joursEnMots(j(1)), 'le 1er');
  assert.equal(P.joursEnMots(j(12, 20)), 'les 12 et 20');
  assert.equal(P.joursEnMots(j(12, 13)), 'les 12 et 13');
  assert.equal(P.joursEnMots(j(3, 12, 20)), 'les 3, 12 et 20');
  assert.equal(P.joursEnMots(j(1, 2, 3, 20)), 'du 1er au 3 et le 20');
  assert.equal(P.joursEnMots(j(16, 17, 18, 19, 20)), 'du 16 au 20');
  assert.equal(P.joursEnMots(j(1, 2, 3, 10, 11, 12, 20)), 'du 1er au 3, du 10 au 12 et le 20');
  assert.equal(P.joursEnMots(j(5, 9, 10, 11)), 'le 5 et du 9 au 11');
  const juin = { mois: '2031-06', vols: { vols: 29 }, heures: { roles: 2, jours: 29 }, ecartees: 0, joursSansVols: j(12), joursSansHeures: j(20) };
  assert.equal(P.etatDuMois(juin), '1 jour sans vols · 1 jour sans heures');
  assert.deepEqual(P.partiesDeLEtatDuMois(juin), [{ texte: '1 jour sans vols', etat: 'refaire' }, { texte: '1 jour sans heures', etat: 'refaire' }]);
  assert.equal(P.etatDuMois({ ...juin, joursSansHeures: undefined, joursSansVols: j(1, 2), ecartees: 1 }), '2 jours sans vols · 1 case écartée');
  // Le point : à corriger, le mois et ses dates, le panneau du mois.
  const [pt] = P.pointsDeControle({ mois: [juin] });
  assert.deepEqual(pt, { niveau: 'corriger', cle: 'mois-jours:2031-06', page: 'rg-calage', lieu: 'mois:2031-06',
    titre: 'Juin 2031 : sans vols le 12, sans heures le 20', enComptes: 'Juin 2031 : 1 jour sans vols, 1 jour sans heures',
    detail: 'Ajoutez-les au classeur, puis réimportez-le.' });
  const [seul] = P.pointsDeControle({ mois: [{ ...juin, joursSansHeures: undefined, joursSansVols: j(1, 2, 3, 20) }] });
  assert.deepEqual([seul.titre, seul.enComptes], ['Juin 2031 : sans vols du 1er au 3 et le 20', 'Juin 2031 : 4 jours sans vols']);
  // Il vient après le calage à refaire, avant les autres points des mois ; un mois complet n'en a pas.
  const l = P.pointsDeControle({ utilise: { id: 'c1', nom: 'Essai' }, refaire: { aRefaire: true, parties: [], noms: ['les mois passés'] },
    mois: [{ mois: '2031-05', vols: {}, heures: {}, ecartees: 0 }, { ...juin, ecartees: 2 }], ecartees: [] });
  assert.deepEqual(l.map(p => p.cle), ['calage-a-refaire', 'mois-jours:2031-06', 'mois-ecartees:2031-06']);
});

test('ce qu’un fichier apporte, mois par mois, à côté des mois gardés', () => {
  const lu = { mois: [
    { mois: '2031-03', vols: { source: 'programme', vols: [{}, {}] }, heures: { roles: ['A / B'], lignes: [['2031-03-01'], ['2031-03-02']] } },
    { mois: '2031-04', vols: null, heures: { roles: ['A / B', 'C / D'], lignes: [['2031-04-01']] } },
    { mois: '2031-05', vols: { source: 'export', livraisons: [{}] }, heures: null }] };
  const entree = { mois: [{ mois: '2031-04', vols: { vols: 3 }, heures: { roles: 1 } }, { mois: '2031-05', vols: null, heures: { roles: 1 } }] };
  assert.deepEqual(P.apportsDuFichier(lu, entree), [
    { mois: '2031-03', vols: '2 vols', heures: '1 rôle · 2 jours', fait: 'nouveau' },
    { mois: '2031-04', vols: '—', heures: '2 rôles · 1 jour', fait: 'remplace ses heures' },
    { mois: '2031-05', vols: '1 livraison', heures: '—', fait: 'complète ce mois' }]);
  assert.deepEqual(P.apportsDuFichier(lu, null).map(x => x.fait), ['nouveau', 'nouveau', 'nouveau']);
});

test('un export de l’ERP se reconnaît à son onglet « Flights » ou à sa colonne « flight_no » ; un classeur standard, non', () => {
  assert.equal(P.estUnExport([{ nom: 'Flights', lignes: [] }]), true);
  assert.equal(P.estUnExport([{ nom: 'Feuille 1', lignes: [['Flight No', 'date']] }]), true);
  assert.equal(P.estUnExport([{ nom: 'Vols', lignes: [['date']] }, { nom: 'Heures', lignes: [['date']] }]), false);
  assert.equal(P.estUnExport([{ nom: 'Heures', lignes: [['date', 'secteur']] }]), false);
});

test('les rôles du relevé, chacun une fois ; ce qu’un groupe couvre, en mots', () => {
  const entree = { mois: [{ heures: { roles: ['B / Y', 'A / X'] } }, { heures: null }, { heures: { roles: ['A / X', 'C / Z'] } }] };
  assert.deepEqual(P.rolesDuReleve(entree), ['A / X', 'B / Y', 'C / Z']);
  const nom = id => ({ cuisine: 'Cuisine froide', plonge: 'Plonge' })[id] || id;
  assert.equal(P.couvreEnMots({ services: ['cuisine', 'plonge'] }, nom), 'Cuisine froide, Plonge');
  assert.equal(P.couvreEnMots({ encadrement: 'plonge' }, nom), 'l’encadrement de Plonge');
  assert.equal(P.couvreEnMots({ chauffeurs: 'camion' }, nom), 'les chauffeurs camion');
  assert.equal(P.couvreEnMots({ hors: true }, nom), 'non simulé');
});

test('les points de « Contrôles » : le calage utilisé à refaire, les cases écartées d’un mois, les rôles sans groupe, un mois incomplet ; chacun mène à son panneau', () => {
  // Rien à dire : aucun point.
  assert.deepEqual(P.pointsDeControle(), []);
  assert.deepEqual(P.pointsDeControle({ utilise: { id: 'c1', nom: 'Essai' }, refaire: { aRefaire: false, parties: [], noms: [] },
    mois: [{ mois: '2031-01', vols: {}, heures: {}, ecartees: 0 }], libres: [] }), []);
  const l = P.pointsDeControle({
    utilise: { id: 'c1', nom: 'Essai d’hiver' }, refaire: { aRefaire: true, parties: ['services', 'mois'], noms: ['les services', 'les mois passés'] },
    mois: [{ mois: '2031-01', vols: {}, heures: {}, ecartees: 3 }, { mois: '2031-02', vols: {}, heures: null, ecartees: 0 },
      { mois: '2031-03', vols: null, heures: {}, ecartees: 0 }],
    ecartees: [{ mois: '2031-01', raison: 'une heure négative (intérim)' },
      { mois: '2031-01', raison: 'heures supp titulaires plus grandes que les heures réalisées' },
      { mois: '2031-01', raison: 'une heure négative (intérim)' }, { mois: '2031-03', raison: 'ne compte pas' }],
    libres: ['Bureau / Agent', 'Plonge / Chef'] });
  assert.deepEqual(l.map(p => [p.niveau, p.cle, p.page, p.lieu]), [
    ['corriger', 'calage-a-refaire', 'rg-calage', 'calage:c1'],
    ['information', 'mois-ecartees:2031-01', 'rg-calage', 'mois:2031-01'],
    ['information', 'roles-libres', 'rg-calage', 'roles'],
    ['information', 'mois-incomplet:2031-02', 'rg-calage', 'ajouter'],
    ['information', 'mois-incomplet:2031-03', 'rg-calage', 'ajouter']]);
  assert.deepEqual(l.map(p => [p.titre, p.detail]), [
    ['Le calage utilisé, « Essai d’hiver », est à refaire', 'Les services, les mois passés ont changé.'],
    ['Janvier 2031 : 3 cases écartées du relevé d’heures',
      'Une heure négative (intérim) (2) ; heures supp titulaires plus grandes que les heures réalisées. Corrigez le classeur et réimportez-le pour les garder.'],
    ['2 rôles du relevé ne sont dans aucun groupe de rôles', 'Bureau · Agent, Plonge · Chef : leurs heures n’entrent dans aucun calage.'],
    ['Février 2031 a ses vols, pas ses heures réelles', 'Il n’entre pas dans le calcul : ajoutez ses heures avec « Ajouter des mois ».'],
    ['Mars 2031 a ses heures réelles, pas ses vols', 'Il n’entre pas dans le calcul : ajoutez ses vols avec « Ajouter des mois ».']]);
  // Un seul rôle, une seule case : au singulier.
  const un = P.pointsDeControle({ mois: [{ mois: '2031-04', vols: {}, heures: {}, ecartees: 1 }],
    ecartees: [{ mois: '2031-04', raison: 'une heure négative (titulaires)' }], libres: ['Plonge / Chef'] });
  assert.deepEqual(un.map(p => p.titre), ['Avril 2031 : 1 case écartée du relevé d’heures', 'Un rôle du relevé n’est dans aucun groupe de rôles']);
  assert.equal(un[1].detail, 'Plonge · Chef : ses heures n’entrent dans aucun calage.');
});
