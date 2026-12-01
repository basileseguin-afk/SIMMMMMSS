#!/usr/bin/env node
/* ==========================================================================
 *  LA BATTERIE COMPLÈTE DANS UN CLONE PROPRE (banc d'essai, correction 15)
 *
 *  Le dépôt est public : un clone n'a ni le plan privé (`plan-prive/`), ni
 *  les sauvegardes, ni le réel, que .gitignore refuse. Un test qui en
 *  dépendrait passe ici et échoue partout ailleurs. Avant chaque commit, la
 *  batterie complète (les tests Node, puis chaque test navigateur) se joue
 *  donc dans une copie propre, hors du dépôt :
 *
 *      node outils/batterie.cjs                  # la copie de travail, sans les fichiers ignorés
 *      node outils/batterie.cjs --commit HEAD    # un commit, dans un worktree Git
 *      node outils/batterie.cjs --garder         # garder la copie (pour y relancer un test)
 *      node outils/batterie.cjs --racine <dépôt> # un autre dépôt que celui de l'outil
 *
 *  Chaque test donne une ligne (« OK », « ÉCHEC »), puis le bilan :
 *  « FIN n OK, m ÉCHEC ». Les journaux restent dans un dossier temporaire.
 *  Code de sortie : 0 si tout passe, 1 si au moins un test échoue, 2 si la
 *  batterie n'a pas pu se jouer (appel mal formé, pas un dépôt Git…), 130 si
 *  elle a été interrompue (Ctrl-C, SIGTERM). L'environnement passe tel quel
 *  (CHROMIUM_EXECUTABLE_PATH, NODE_PATH…) : Playwright doit s'y trouver, pas
 *  dans un `node_modules/` du dépôt, qu'une copie propre n'a pas.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const RACINE = path.resolve(__dirname, '..');
const USAGE = 'Usage : node outils/batterie.cjs [--commit <révision>] [--garder] [--racine <dépôt>]';
// Un test navigateur qui dépasse un quart d'heure est bloqué : compté en échec.
const DELAI_NAVIGATEUR = 15 * 60 * 1000;
/* Les durées des tests navigateur, en secondes, mesurées un par un sur le commit a8f04eb (PROMPT 48 a, 2026-12-01 ;
 * une machine à 4 cœurs et 16 Go). Elles servent à partager la liste en tranches équilibrées. Un test absent de la
 * table compte pour la médiane des mesures ; la suite Node compte pour DUREE_NODE. Pour les remesurer : une passe un
 * par un, puis la durée de chaque ligne « OK » ou « ÉCHEC ». */
const DUREES = {
  'accueil-browser.cjs': 2, 'accueil-guide-browser.cjs': 19, 'aide-browser.cjs': 5, 'ajout-cie-browser.cjs': 7,
  'annexe-browser.cjs': 8, 'armement-chemins-browser.cjs': 16, 'armement-integre-browser.cjs': 7,
  'armement-vols-browser.cjs': 8, 'atelier-unique-browser.cjs': 15, 'ateliers-browser.cjs': 51, 'avis-browser.cjs': 9,
  'barre-jour-browser.cjs': 30, 'barre-une-ligne-browser.cjs': 27, 'boutique-browser.cjs': 6, 'browser-smoke.cjs': 11,
  'calage-browser.cjs': 53, 'calage-formes-browser.cjs': 12, 'captures-browser.cjs': 47,
  'captures-correction-18-browser.cjs': 43, 'captures-correction-21-browser.cjs': 46, 'captures-correction-23-browser.cjs': 49,
  'captures-correction-24-browser.cjs': 91, 'captures-direct-browser.cjs': 58, 'captures-disposition-browser.cjs': 66,
  'captures-evolution-17-browser.cjs': 28, 'captures-evolution-18-browser.cjs': 12, 'captures-evolution-19-browser.cjs': 32,
  'captures-evolution-21-browser.cjs': 38, 'captures-evolution-22-browser.cjs': 29, 'captures-evolution-23-browser.cjs': 31,
  'captures-evolution-24-browser.cjs': 32, 'captures-evolution-25-browser.cjs': 130, 'captures-evolution-26-browser.cjs': 71,
  'captures-evolution-27-browser.cjs': 51, 'captures-evolution-29-browser.cjs': 175, 'captures-resultats-browser.cjs': 62,
  'caramel-action-browser.cjs': 22, 'categories-browser.cjs': 17, 'cf-depart-browser.cjs': 11,
  'chaine-services-browser.cjs': 15, 'champs-browser.cjs': 18, 'charge-browser.cjs': 15, 'charte-budget-browser.cjs': 22,
  'chauffeurs-calcules-browser.cjs': 11, 'chemin-choisi-browser.cjs': 9, 'chemins-fournisseurs-browser.cjs': 38,
  'chemins-page-browser.cjs': 62, 'chemins-retouches-browser.cjs': 21, 'chemins-schema-browser.cjs': 17,
  'coherence-browser.cjs': 11, 'commande-fixe-demo-browser.cjs': 8, 'commande-fixe-depart-browser.cjs': 18,
  'commandes-attente-browser.cjs': 8, 'commandes-page-browser.cjs': 41, 'commandes-sans-vol-browser.cjs': 3,
  'compagnies-defaire-browser.cjs': 82, 'compagnies-liste-browser.cjs': 20, 'compagnies-programme-browser.cjs': 10,
  'compagnies-sans-vol-browser.cjs': 8, 'compagnies-services-browser.cjs': 21, 'condition-browser.cjs': 11,
  'controles-lecture-seule-browser.cjs': 21, 'controles-page-browser.cjs': 33, 'controles-points-browser.cjs': 91,
  'coquille-browser.cjs': 55, 'couleurs-panneau-browser.cjs': 16, 'defilement-browser.cjs': 77, 'details-browser.cjs': 23,
  'direct-ateliers-browser.cjs': 18, 'direct-attente-browser.cjs': 20, 'direct-cadrage-browser.cjs': 25,
  'direct-camera-browser.cjs': 57, 'direct-charte-browser.cjs': 22, 'direct-circulation-browser.cjs': 10,
  'direct-cumul-browser.cjs': 22, 'direct-disposer-browser.cjs': 13, 'direct-face-browser.cjs': 21,
  'direct-ips-browser.cjs': 10, 'direct-legende-browser.cjs': 18, 'direct-lire-browser.cjs': 11,
  'direct-portable-browser.cjs': 28, 'direct-questions-browser.cjs': 11, 'donnees-intactes-browser.cjs': 32,
  'editor-browser.cjs': 8, 'effectif-browser.cjs': 38, 'etat-plan-browser.cjs': 20, 'etat-sauvegarde-browser.cjs': 18,
  'excel-browser.cjs': 21, 'fantome-browser.cjs': 39, 'fiche-service-browser.cjs': 16, 'fichiers-page-browser.cjs': 34,
  'finition-browser.cjs': 37, 'flows-browser.cjs': 18, 'flux-retrait-browser.cjs': 16, 'focus-browser.cjs': 47,
  'fournisseurs-browser.cjs': 61, 'fusion-browser.cjs': 10, 'graphe-browser.cjs': 18, 'graphiques-browser.cjs': 14,
  'handling-24h-browser.cjs': 10, 'handling-browser.cjs': 16, 'handling-sans-chargement-browser.cjs': 15,
  'handling-vagues-browser.cjs': 13, 'heures-sup-browser.cjs': 8, 'heures-sup-personnes-browser.cjs': 3,
  'heures-sup-renforts-page-browser.cjs': 13, 'import-browser.cjs': 11, 'import-flights-browser.cjs': 17,
  'import-flights-sauvegarde-browser.cjs': 6, 'import-rattache-browser.cjs': 33, 'jeu-essai-browser.cjs': 9,
  'jouent-browser.cjs': 40, 'journee-browser.cjs': 10, 'latence-browser.cjs': 7, 'lecture-seule-browser.cjs': 50,
  'liaisons-browser.cjs': 19, 'lien-handling-browser.cjs': 17, 'lisibilite-browser.cjs': 12, 'liste-commandes-browser.cjs': 3,
  'listes-plates-browser.cjs': 13, 'menage-browser.cjs': 18, 'menu-browser.cjs': 59, 'mon-unite-browser.cjs': 22,
  'nom-equipe-browser.cjs': 11, 'notifications-browser.cjs': 18, 'ordre-services-browser.cjs': 7,
  'ordre-souple-browser.cjs': 11, 'ouvrir-sans-changer-browser.cjs': 52, 'pages-menu-browser.cjs': 107,
  'palette-browser.cjs': 25, 'parallele-browser.cjs': 14, 'partage-browser.cjs': 10, 'pastilles-browser.cjs': 79,
  'periode-browser.cjs': 26, 'periode-charte-browser.cjs': 29, 'periode-entete-browser.cjs': 16,
  'periode-lisible-browser.cjs': 9, 'periode-page-browser.cjs': 15, 'plan-flux-browser.cjs': 22,
  'plan-hors-menu-browser.cjs': 36, 'plan-rejoue-browser.cjs': 56, 'plan-unite-browser.cjs': 16, 'planche-browser.cjs': 8,
  'planning-charte-browser.cjs': 22, 'planning-ensemble-browser.cjs': 24, 'planning-jour-garde-browser.cjs': 25,
  'planning-vue-browser.cjs': 20, 'plonge-absorbable-browser.cjs': 10, 'plonge-equipes-browser.cjs': 13,
  'plonge-jour-browser.cjs': 12, 'plonge-nuit-browser.cjs': 10, 'plonge-relais-browser.cjs': 6,
  'plonge-reprise-browser.cjs': 4, 'plonge-vol-browser.cjs': 6, 'plusieurs-onglets-browser.cjs': 29,
  'problemes-browser.cjs': 13, 'programme-date-browser.cjs': 4, 'programme-ecran-browser.cjs': 12, 'recap-browser.cjs': 10,
  'recap-cases-browser.cjs': 12, 'recap-compagnie-browser.cjs': 9, 'reglages-browser.cjs': 13, 'reglages-page-browser.cjs': 40,
  'rejeu-browser.cjs': 31, 'renforts-browser.cjs': 15, 'resultats-browser.cjs': 9, 'robot-browser.cjs': 7,
  'robot-calcule-browser.cjs': 10, 'robot-ligne-browser.cjs': 5, 'robot-plafond-browser.cjs': 4,
  'robot-relais-browser.cjs': 11, 'saisie-browser.cjs': 14, 'saisie-heure-browser.cjs': 7, 'sans-armement-browser.cjs': 12,
  'sans-chargement-browser.cjs': 8, 'sans-flux-browser.cjs': 9, 'sauvegarde-browser.cjs': 10, 'secours-browser.cjs': 4,
  'service-autonome-browser.cjs': 15, 'services-browser.cjs': 36, 'services-page-browser.cjs': 79,
  'seuils-alerte-browser.cjs': 12, 'seuils-browser.cjs': 8, 'site-postes-browser.cjs': 20, 'site-rayonnages-browser.cjs': 17,
  'site-surface-browser.cjs': 9, 'site-zones-browser.cjs': 13, 'spml-cabines-browser.cjs': 7, 'stockage-tot-browser.cjs': 7,
  'storage-browser.cjs': 8, 'synthese-browser.cjs': 17, 'synthese-charte-browser.cjs': 16,
  'synthese-controles-browser.cjs': 17, 'synthese-largeur-browser.cjs': 19, 'synthese-questions-browser.cjs': 26,
  'tableaux-browser.cjs': 13, 'temps-browser.cjs': 10, 'tous-les-temps-browser.cjs': 20, 'travail-couleur-browser.cjs': 10,
  'usability-browser.cjs': 8, 'v2-browser.cjs': 6, 'v2-budget-browser.cjs': 7, 'v2-calage-browser.cjs': 5,
  'v2-copie-browser.cjs': 5, 'visuel-champs-browser.cjs': 48, 'visuel-coquille-browser.cjs': 51,
  'visuel-dessins-browser.cjs': 48, 'visuel-jetons-browser.cjs': 4, 'vocabulaire-browser.cjs': 31,
  'vols-fixes-browser.cjs': 17, 'vols-page-browser.cjs': 8, 'vue-ensemble-browser.cjs': 13, 'zoom-browser.cjs': 5
};
const DUREE_NODE = 34;
const git = (racine, ...a) => execFileSync('git', a, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

function lireArguments(argv) {
  const o = { commit: null, garder: false };
  const valeur = i => { if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error(USAGE); return argv[i + 1]; };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--garder') o.garder = true;
    else if (argv[i] === '--commit') o.commit = valeur(i++);
    else if (argv[i] === '--racine') o.racine = path.resolve(valeur(i++));
    else throw new Error(USAGE);
  }
  return o;
}

/** Les fichiers d'une copie propre : suivis par Git, ou nouveaux mais pas ignorés ; jamais ce que .gitignore refuse. */
function fichiersPropres(racine) {
  let sortie;
  try { sortie = git(racine, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'); }
  catch (e) { throw new Error(racine + ' n’est pas un dépôt Git : ' + String(e.stderr || e.message).trim()); }
  return sortie.split('\0').filter(f => f && fs.existsSync(path.join(racine, f))).sort();
}

/** Les tests de la batterie : les tests Node (racine et v2), puis chaque test navigateur. */
function testsDe(racine) {
  const liste = (d, motif) => fs.existsSync(path.join(racine, d))
    ? fs.readdirSync(path.join(racine, d)).filter(f => motif.test(f)).sort().map(f => d + '/' + f) : [];
  return {
    node: liste('tests', /\.test\.cjs$/).concat(liste('tests/v2', /\.test\.cjs$/)),
    navigateur: liste('tests', /^browser-smoke\.cjs$/).concat(liste('tests', /-browser\.cjs$/))
  };
}

/** Copie un fichier de la liste : un lien reste un lien ; un dossier (sous-module) n'est pas un fichier, il ne suit pas. */
function copier(depuis, vers) {
  const s = fs.lstatSync(depuis);
  if (s.isDirectory()) return false;
  fs.mkdirSync(path.dirname(vers), { recursive: true });
  if (s.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(depuis), vers);
  else fs.copyFileSync(depuis, vers);
  return true;
}

/** La copie propre, hors du dépôt : la copie de travail sans les fichiers ignorés, ou un commit dans un worktree. */
function preparer(racine, commit) {
  if (commit) {
    const dossier = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ory-batterie-')), 'depot');
    try { git(racine, 'worktree', 'add', '--detach', dossier, commit); }
    catch (e) { fs.rmSync(path.dirname(dossier), { recursive: true, force: true }); throw new Error('worktree impossible (' + commit + ') : ' + String(e.stderr || e.message).trim()); }
    return { dossier, quoi: 'le commit ' + git(dossier, 'rev-parse', '--short', 'HEAD').trim(),
      effacer: () => { git(racine, 'worktree', 'remove', '--force', dossier); fs.rmSync(path.dirname(dossier), { recursive: true, force: true }); } };
  }
  const fichiers = fichiersPropres(racine), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-batterie-'));
  let n = 0;
  try { for (const f of fichiers) if (copier(path.join(racine, f), path.join(dossier, f))) n++; }
  catch (e) { fs.rmSync(dossier, { recursive: true, force: true }); throw e; }
  return { dossier, quoi: 'la copie de travail, sans les fichiers ignorés (' + n + ' fichiers)',
    effacer: () => fs.rmSync(dossier, { recursive: true, force: true }) };
}

/** L'environnement des tests : celui de l'appel, sans la marque d'un lanceur de tests Node parent (l'outil peut être lancé par un test). */
function environnement() {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

/** Un test lancé dans la copie : sa sortie va dans son journal. */
function jouer(dossier, journaux, nom, args, delai) {
  const debut = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: dossier, env: environnement(), encoding: 'utf8', timeout: delai, maxBuffer: 256 * 1024 * 1024 });
  const sortie = (r.stdout || '') + (r.stderr || '') + (r.error ? '\n' + r.error.message : '');
  fs.writeFileSync(path.join(journaux, nom + '.log'), sortie);
  return { ok: r.status === 0, secondes: Math.round((Date.now() - debut) / 1000), sortie };
}

/** Les tests, l'un après l'autre ; `arreter()` dit s'il faut s'arrêter (Ctrl-C). */
function jouerTout(dossier, journaux, ecrire, arreter) {
  const t = testsDe(dossier), compte = { ok: 0, echecs: 0 };
  const noter = (ok, ligne) => { ecrire(ligne); if (ok) compte.ok++; else compte.echecs++; };
  if (t.node.length) {
    const n = jouer(dossier, journaux, 'node', ['--test', '--test-reporter=tap', ...t.node], DELAI_NAVIGATEUR * 2);
    const nombre = m => Number((n.sortie.match(new RegExp('^# ' + m + ' (\\d+)', 'm')) || [])[1] || 0);
    noter(n.ok, 'NODE ' + (n.ok ? 'OK' : 'ÉCHEC') + ' (' + nombre('pass') + ' réussis, ' + nombre('fail') + ' en échec)');
  }
  for (const f of t.navigateur) {
    if (arreter()) { ecrire('Interrompue.'); compte.interrompue = true; break; }
    const nom = path.basename(f), r = jouer(dossier, journaux, nom, [f], DELAI_NAVIGATEUR);
    noter(r.ok, (r.ok ? 'OK   ' : 'ÉCHEC ') + nom + ' (' + r.secondes + ' s)');
  }
  return compte;
}

/** La batterie complète dans une copie propre ; chaque ligne passe par `ecrire`. */
function lancerBatterie({ racine = RACINE, commit = null, garder = false, ecrire = l => process.stdout.write(l + '\n'), arreter = () => false } = {}) {
  const copie = preparer(racine, commit);
  let journaux = null, compte = { ok: 0, echecs: 0 };
  try {
    journaux = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-batterie-journaux-'));
    ecrire('Batterie dans une copie propre : ' + copie.dossier + ' (' + copie.quoi + ')');
    compte = jouerTout(copie.dossier, journaux, ecrire, arreter);
    ecrire('FIN ' + compte.ok + ' OK, ' + compte.echecs + ' ÉCHEC — journaux : ' + journaux);
  } finally {
    // La copie effacée ne change pas le bilan ; si elle ne s'efface pas, on le dit.
    if (!garder) try { copie.effacer(); } catch (e) { ecrire('Copie non effacée (' + copie.dossier + ') : ' + e.message); }
  }
  return { ok: compte.echecs === 0 && !compte.interrompue, interrompue: !!compte.interrompue, reussis: compte.ok, echecs: compte.echecs, copie: copie.dossier, journaux };
}

if (require.main === module) {
  let interrompre = false;
  // Ctrl-C arrête aussi le test en cours (même groupe de processus) ; arrêtée ainsi ou par SIGTERM, la batterie
  // s'arrête après lui et range sa copie.
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { interrompre = true; });
  try {
    const b = lancerBatterie({ ...lireArguments(process.argv.slice(2)), arreter: () => interrompre });
    process.exitCode = b.interrompue ? 130 : b.ok ? 0 : 1;
  } catch (e) {
    process.stderr.write('Batterie impossible : ' + e.message + '\n');
    process.exitCode = 2;
  }
}

module.exports = { lireArguments, fichiersPropres, testsDe, lancerBatterie, USAGE };
