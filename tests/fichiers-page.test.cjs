/* « Fichiers » (version 1, évolution 22) — le tableau des classeurs Excel, sans navigateur : une ligne par classeur, une
 * colonne par sens (« Importer », « Exporter », « Classeur vide à remplir »), « sans objet » pour un sens qui n'existe
 * pas ; la date de la dernière sauvegarde. */
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../fichiers-page.js');

const lignes = html => [...html.matchAll(/<tr data-classeur="([^"]+)"><th scope="row">([^<]*)(?:<small>[^<]*<\/small>)?<\/th>(.*?)<\/tr>/gs)]
  .map(m => [m[1], m[2], [...m[3].matchAll(/<td data-fi-sens="([^"]+)">(.*?)<\/td>/gs)].map(c => [c[1], c[2].replace(/<[^>]+>/g, '')])]);
/** Ce qui remplit une cellule, en bref : un identifiant (l'élément rangé là), « clic:… » (un bouton qui clique un élément resté à sa place), « geste:… ». */
const bref = l => (l || []).map(x => (typeof x === 'string' ? x : x.lien ? 'lien:' + x.lien : x.declenche ? 'clic:' + x.declenche : x.geste ? 'geste:' + x.geste : x.id));

test('trois sens, dans l’ordre des colonnes : importer, exporter, classeur vide à remplir', () => {
  assert.deepEqual(F.SENS.map(s => [s.id, s.nom]), [['importer', 'Importer'], ['exporter', 'Exporter'], ['vide', 'Classeur vide à remplir']]);
});

test('tous les classeurs, une ligne chacun (évolution 22 e) : ce qui s’importe, ce qui s’exporte, ce qui a un classeur vide', () => {
  assert.deepEqual(F.CLASSEURS.map(c => [c.id, c.nom, bref(c.importer), bref(c.exporter), bref(c.vide)]), [
    // L'import des vols reste aussi sur « Programme » : ici, un bouton qui clique le même champ.
    ['vols', 'Programme des vols', ['clic:#imp-vols'], ['exp-vols'], ['csv-template', 'csv-template-date']],
    ['retours', 'Retours', ['geste:planche-importer'], ['geste:planche-exporter'], ['geste:planche-vide']],
    ['equipes-chemins', 'Équipes et chemins', ['at-import-btn', 'at-import'], ['at-export'], []],
    // Le même champ relit le classeur des équipes et celui des horaires.
    ['horaires', 'Horaires des équipes', ['clic:#at-import'], ['at-export-horaires'], []],
    // Les classeurs des pages que « Services et équipes » a reprises (évolution 22 b).
    ['equipes', 'Équipes et horaires', ['rc-import-btn', 'rc-import'], ['rc-export'], []],
    ['temps', 'Temps par vol, vue d’ensemble', ['rg-recap-import-btn', 'rg-recap-import'], ['rg-recap-export'], []],
    ['etude', 'Temps par vol, service par service', ['rg-import-btn', 'rg-import'], ['rg-export'], []],
    // Les résultats ne s'importent pas.
    ['journee', 'Résultats de la journée', [], ['geste:journee-classeur', 'geste:journee-json'], []],
    ['periode', 'Résultats de la période', [], ['geste:periode'], []],
    ['liens', 'Liens entre services', ['fc-import-button', 'fc-import'], ['fc-export'], []],
    // Évolution 32 (seconde moitié) : les mois passés s'ajoutent dans la page « Calage » ; un lien y mène.
    ['apprentissage', 'Classeur des mois passés', ['lien:rg-calage'], [], ['geste:apprentissage-vide']]]);
  for (const c of F.CLASSEURS) assert.ok(c.note && c.note.length > 20, c.id + ' : une phrase dit ce qu’il contient');
  // Un bouton neuf a son identifiant, unique.
  const neufs = F.CLASSEURS.flatMap(c => ['importer', 'exporter', 'vide'].flatMap(s => (c[s] || []).filter(x => typeof x === 'object' && (x.declenche || x.geste)).map(x => x.id)));
  assert.equal(neufs.every(Boolean), true);
  assert.equal(new Set(neufs).size, neufs.length);
});

test('le tableau : une ligne par classeur, une colonne par sens ; un sens qui n’existe pas dit « sans objet »', () => {
  const html = F.tableau();
  assert.match(html, /<th scope="col">Classeur<\/th><th scope="col">Importer<\/th><th scope="col">Exporter<\/th><th scope="col">Classeur vide à remplir<\/th>/);
  // Les cellules attendent les boutons de la page : vides ici ; un sens qu'un classeur n'a pas dit « sans objet ».
  const l = lignes(html);
  assert.deepEqual(l.map(x => x[0]), F.CLASSEURS.map(c => c.id));
  assert.deepEqual(l.find(x => x[0] === 'vols')[2], [['importer', ''], ['exporter', ''], ['vide', '']]);
  assert.deepEqual(l.find(x => x[0] === 'equipes')[2], [['importer', ''], ['exporter', ''], ['vide', 'sans objet']]);
  assert.deepEqual(l.find(x => x[0] === 'journee')[2], [['importer', 'sans objet'], ['exporter', ''], ['vide', 'sans objet']]);
  assert.deepEqual(l.find(x => x[0] === 'periode')[2], [['importer', 'sans objet'], ['exporter', ''], ['vide', 'sans objet']]);
  const autres = F.tableau([{ id: 'resultats', nom: 'Résultats <b>', exporter: ['x'] }, { id: 'modele', nom: 'Modèle', importer: [], vide: [{ geste: 'g' }] }]);
  assert.deepEqual(lignes(autres), [
    ['resultats', 'Résultats &lt;b&gt;', [['importer', 'sans objet'], ['exporter', ''], ['vide', 'sans objet']]],
    ['modele', 'Modèle', [['importer', 'sans objet'], ['exporter', 'sans objet'], ['vide', '']]]]);
  assert.equal(lignes(F.tableau([])).length, 0);
});

test('la date de la dernière sauvegarde, dite en clair ; sans sauvegarde, la page le dit', () => {
  const quand = new Date(2031, 2, 4, 9, 5);
  assert.equal(F.direSauvegarde(quand.toISOString()), 'Dernière sauvegarde faite depuis ce navigateur : le 04/03/2031 à 09:05.');
  assert.equal(F.direSauvegarde(null), 'Aucune sauvegarde faite depuis ce navigateur.');
  assert.equal(F.direSauvegarde('pas une date'), 'Aucune sauvegarde faite depuis ce navigateur.');
});

test('poser, maj : sans page, rien ne casse', () => {
  assert.doesNotThrow(() => F.poser(null, null));
  assert.doesNotThrow(() => F.maj(null));
});

test('évolution 32 (seconde moitié) : la rangée du classeur d’apprentissage ; il s’importe dans « Calage », ne s’exporte pas', () => {
  const c = F.CLASSEURS.find(x => x.id === 'apprentissage');
  assert.equal(c.nom, 'Classeur des mois passés');   // évolution 45 (d) ; avant : « Classeur d’apprentissage »
  assert.equal(c.note, 'Les vols et les heures réelles de mois passés, pour le calage.');
  assert.deepEqual(c.importer, [{ lien: 'rg-calage', lieu: 'ajouter', id: 'fi-apprentissage-import', nom: 'Dans Calage →' }]);
  assert.deepEqual(c.vide, [{ geste: 'apprentissage-vide', id: 'fi-apprentissage-vide' }]);
  assert.deepEqual(lignes(F.tableau()).find(x => x[0] === 'apprentissage')[2], [['importer', ''], ['exporter', 'sans objet'], ['vide', '']]);
  // La dernière rangée du tableau.
  assert.equal(F.CLASSEURS[F.CLASSEURS.length - 1], c);
});

test('retouche 50b.1 : la place prise, un seul nombre arrondi au centième, sur 5 Mo environ', () => {
  const MO = 1024 * 1024;
  assert.equal(F.direPlace({ caracteres: 0.52 * MO }), 'Dans ce navigateur : 0,52 Mo sur 5 Mo environ.');
  assert.equal(F.direPlace({ caracteres: 0.5 * MO }), 'Dans ce navigateur : 0,50 Mo sur 5 Mo environ.', 'toujours deux décimales');
  assert.equal(F.direPlace({ caracteres: 1234 }), 'Dans ce navigateur : 0,00 Mo sur 5 Mo environ.');
  assert.equal(F.direPlace({ caracteres: 12.345 * MO }), 'Dans ce navigateur : 12,35 Mo sur 5 Mo environ.', 'un seul nombre, sans séparateur');
  for (const vide of [{}, { caracteres: -3 }, { caracteres: null }]) assert.equal(F.direPlace(vide), 'Dans ce navigateur : 0,00 Mo sur 5 Mo environ.');
  // Neuf mots, comme les compte la mesure de la règle 8 (tests/charte-budget-browser.cjs).
  assert.equal(F.direPlace({ caracteres: 0.52 * MO }).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu).length, 9);
});

test('retouche 50b.1 : la question de la remise à zéro, ses trois réponses ; ce qu’elle efface', () => {
  // Ce que le navigateur garde, en mots : ce qui n'y est pas ne se dit pas.
  assert.equal(F.questionRemise({}).efface, 'Tout ce que ce navigateur garde sera effacé : l’unité. L’outil repart vide, comme au premier jour.');
  const q = F.questionRemise({ vols: true, mois: 3, calages: 1, derniere: new Date(2031, 2, 4, 9, 5).toISOString() });
  assert.deepEqual(q, { titre: 'Remettre l’outil à zéro ?',
    efface: 'Tout ce que ce navigateur garde sera effacé : l’unité, les vols chargés, les 3 mois passés et le calage. L’outil repart vide, comme au premier jour.',
    perte: 'Cela ne se défait pas. Votre dernière sauvegarde date du 04/03/2031 à 09:05 ; ce que vous avez fait depuis serait perdu.' });
  assert.equal(F.questionRemise({ mois: 1, calages: 2 }).efface, 'Tout ce que ce navigateur garde sera effacé : l’unité, le mois passé et les 2 calages. L’outil repart vide, comme au premier jour.');
  assert.equal(F.questionRemise({ derniere: null }).perte, 'Cela ne se défait pas. Aucune sauvegarde n’a été faite depuis ce navigateur ; tout serait perdu.');
  assert.equal(F.questionRemise({ derniere: 'pas une date' }).perte, 'Cela ne se défait pas. Aucune sauvegarde n’a été faite depuis ce navigateur ; tout serait perdu.');
  // Trois réponses : la seule pleine d'abord, « Annuler » en dernier. En deux temps (PROMPT 45a f) : « Tout sauvegarder »
  // télécharge, la question reste ouverte et dit l'heure ; le bouton plein devient « Remettre à zéro ».
  assert.deepEqual(F.REPONSES_REMISE.map(r => [r.valeur, r.texte, !!r.plein]),
    [['sauver', 'Tout sauvegarder', true], ['effacer', 'Remettre à zéro sans sauvegarder', false], ['non', 'Annuler', false]]);
  assert.deepEqual(F.APRES_SAUVEGARDE, { valeur: 'remettre', texte: 'Remettre à zéro' });
  assert.equal(F.direTelechargee(new Date(2031, 2, 4, 9, 5)), 'Sauvegarde téléchargée à 09:05. Vérifiez qu’elle est bien enregistrée.');
  assert.equal(F.direTelechargee(new Date(2031, 2, 4, 23, 59)), 'Sauvegarde téléchargée à 23:59. Vérifiez qu’elle est bien enregistrée.');
  // Ce qu'elle efface : les entrées de l'outil (« ory-… », « orly-… »), préférences comprises ; pas le tiroir de la
  // version 2 (« ory-v2:… »), ni une entrée d'un autre site.
  for (const k of ['ory-ateliers-v1', 'orly-plan-v3', 'ory-ui-theme', 'ory-revision', 'ory-apprentissage-v1', 'ory-calages-v1']) assert.equal(F.estEntreeDeLOutil(k), true, k);
  for (const k of ['ory-v2:ateliers', 'autre-site', 'oryx', 'ORY-ateliers', null, 42]) assert.equal(F.estEntreeDeLOutil(k), false, String(k));
  // Dans l'ordre : la révision en dernier (le garde des onglets refuse d'effacer une donnée sans elle).
  assert.deepEqual(F.entreesAEffacer(['ory-revision', 'autre-site', 'ory-ateliers-v1', 'ory-v2:ateliers', 'ory-ui-theme', 'orly-plan-v3']),
    ['ory-ateliers-v1', 'ory-ui-theme', 'orly-plan-v3', 'ory-revision']);
  assert.deepEqual(F.entreesAEffacer(), []);
  // Le vrai garde (stockage.js), la révision en tête du navigateur : tout part, elle comprise, le tiroir de la version 2 et l'autre site restent.
  const S = require('../stockage.js'), vrai = new Map([['ory-revision', '4'], ['ory-ateliers-v1', '{}'], ['ory-calage-v1', '{}'], ['ory-ui-theme', 'sombre'], ['ory-v2:ateliers', '{}'], ['autre-site', 'x']]);
  const brut = { getItem: k => (vrai.has(k) ? vrai.get(k) : null), setItem: (k, v) => vrai.set(k, String(v)), removeItem: k => vrai.delete(k),
    key: i => [...vrai.keys()][i] ?? null, clear: () => vrai.clear(), get length() { return vrai.size; } };
  const g = S.creerGarde(brut).stockage;
  for (const k of F.entreesAEffacer([...vrai.keys()])) g.removeItem(k);
  assert.deepEqual([...vrai.keys()].sort(), ['autre-site', 'ory-v2:ateliers']);
});

test('PROMPT 45c (g) : deux vues, « Sauvegarde » et « Classeurs Excel » ; un lien « classeurs » ouvre les classeurs', () => {
  assert.deepEqual(F.VUES.map(v => [v[0], v[1]]), [['sauvegarde', 'Sauvegarde'], ['classeurs', 'Classeurs Excel']]);
  assert.equal(F.vueDuLieu('classeurs'), 'classeurs');
  for (const l of [undefined, null, '', 'sauvegarde', 'autre']) assert.equal(F.vueDuLieu(l), 'sauvegarde', String(l));
  // Sans page, rien ne casse.
  assert.equal(F.montrerVue(null, 'classeurs'), null);
  assert.doesNotThrow(() => F.poserVues(null, null));
  // Une page simulée : le panneau de la vue se montre, l'autre se cache, la barre la presse.
  const panneaux = { 'fi-sauvegarde': { hidden: false }, 'fichiers-classeurs': { hidden: false } };
  const boutons = ['sauvegarde', 'classeurs'].map(k => ({ dataset: { fiVue: k }, pressed: null, setAttribute(a, v) { this.pressed = v; } }));
  const hote = { dataset: {}, querySelector: s => panneaux[s.slice(1)] || null, querySelectorAll: () => boutons };
  assert.equal(F.montrerVue(hote, 'classeurs'), 'classeurs');
  assert.deepEqual([panneaux['fi-sauvegarde'].hidden, panneaux['fichiers-classeurs'].hidden, boutons.map(b => b.pressed), hote.dataset.fiMontre],
    [true, false, ['false', 'true'], 'classeurs']);
  assert.equal(F.montrerVue(hote, 'n’importe quoi'), 'sauvegarde');
  assert.deepEqual([panneaux['fi-sauvegarde'].hidden, panneaux['fichiers-classeurs'].hidden], [false, true]);
});

test('PROMPT 45c (g) : ce que l’outil garde dans ce navigateur, en une rangée', () => {
  assert.equal(F.direGarde(), 'Ce que l’outil garde dans ce navigateur : l’unité.');
  assert.equal(F.direGarde({ vols: true }), 'Ce que l’outil garde dans ce navigateur : l’unité et les vols chargés.');
  assert.equal(F.direGarde({ vols: true, mois: 6, calages: 1 }), 'Ce que l’outil garde dans ce navigateur : l’unité, les vols chargés, 6 mois passés et 1 calage.');
});

test('PROMPT 45f (a) : les horaires des vols, gardés hors de leurs défauts, se comptent dans ce que l’outil garde et dans ce que la remise à zéro efface', () => {
  assert.equal(F.direGarde({ horaires: true }), 'Ce que l’outil garde dans ce navigateur : l’unité et les horaires des vols.');
  assert.equal(F.direGarde({ horaires: true, vols: true, calages: 2 }), 'Ce que l’outil garde dans ce navigateur : l’unité, les horaires des vols, les vols chargés et 2 calages.');
  assert.equal(F.questionRemise({ horaires: true }).efface, 'Tout ce que ce navigateur garde sera effacé : l’unité et les horaires des vols. L’outil repart vide, comme au premier jour.');
  assert.ok(F.estEntreeDeLOutil('ory-horaires-vols-v1'), 'la remise à zéro efface l’entrée');
});
