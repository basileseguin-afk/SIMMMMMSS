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
 *
 *  PLUSIEURS TESTS À LA FOIS (PROMPT 48). Sans option, rien ne change : un
 *  test après l'autre, les mêmes lignes, la même ligne finale, le même code.
 *
 *      node outils/batterie.cjs --commit HEAD --a-la-fois auto   # 1,5 × les cœurs, arrondi, entre 1 et 8
 *      node outils/batterie.cjs --commit HEAD --a-la-fois 6      # 6 tests navigateur à la fois
 *      node outils/batterie.cjs --commit HEAD --tranche 2/4      # seulement la tranche 2 des 4
 *      node outils/batterie.cjs --commit HEAD --tranche 2/4 --lister  # ses tests, sans rien jouer
 *
 *  La batterie complète, quand la catégorie de la livraison la demande, se
 *  joue ainsi : `node outils/batterie.cjs --commit HEAD --a-la-fois auto`.
 *  « auto » : une fois et demie le nombre de cœurs, arrondi, au moins 1, au
 *  plus 8 (3 pour 2 cœurs, 6 pour 4, 8 pour 6 et plus). Un test navigateur
 *  passe les deux tiers de son temps à attendre : il peut en tourner plus
 *  que de cœurs. Mesuré sur 4 cœurs (PROMPT 48) : un par un, 1 h 25 ;
 *  6 à la fois, 17 min, sans test rejoué ; 8 à la fois, 15 min, sans test
 *  rejoué ; 10 à la fois, 14 min, et deux tests qui n'échouent qu'à
 *  plusieurs. Au-delà de 8, des tests se mettent à échouer.
 *  --a-la-fois N : la suite Node seule d'abord, comme avant ; puis N tests
 *  navigateur en même temps, chacun dans son processus et son navigateur,
 *  avec le même délai qu'un par un. Ce qui est garanti : les mêmes tests,
 *  dans une copie propre ; une ligne par test, avec sa durée, dans l'ordre
 *  de la liste et non dans l'ordre d'arrivée ; « FIN n OK, m ÉCHEC », suivi
 *  du nombre de tests rejoués seuls ; le même code de sortie ; rien de
 *  partagé entre les tests ($ORY_CAPTURES, s'il est donné, devient pour
 *  chacun un sous-dossier à son nom).
 *  Un test en échec quand il tourne avec d'autres (« À REJOUER … ») est
 *  rejoué seul, une fois, à la fin : s'il passe seul, il compte OK et la
 *  batterie le dit à part (« OK, rejoué seul : … ») ; s'il échoue seul, il
 *  compte ÉCHEC (« ÉCHEC, rejoué seul : … »). Interrompue, elle ne rejoue
 *  rien.
 *  --tranche K/N : seulement la tranche K des N, découpée de façon stable et
 *  équilibrée d'après les durées mesurées (DUREES) ; mises bout à bout, les
 *  N tranches font la liste entière, sans doublon ni oubli ; la suite Node
 *  n'est que dans la tranche 1 ; « FIN tranche K/N : … ». Elle se combine
 *  avec --a-la-fois. --lister écrit les tests navigateur de la tranche (ou
 *  de toute la liste), un par ligne, sans rien jouer. Voir docs/BANC_ESSAI.md,
 *  section 12, « Plusieurs tests à la fois ».
 *  LES TESTS JOUÉS SEULS (retouche 52.3 e). Une courte liste (SEULS) : les
 *  tests qui mesurent la vitesse de la page et ne se mesurent pas juste
 *  quand d'autres tests chargent la machine ; aujourd'hui
 *  `direct-ips-browser.cjs`, et lui seul. À plusieurs, un test de la liste
 *  se joue seul, un par un, après les tests joués ensemble et avant les
 *  tests rejoués : sa ligne dit « joué seul » ; en échec, il compte ÉCHEC,
 *  sans être rejoué ; il ne compte jamais comme « rejoué seul ». L'en-tête
 *  dit combien de tests se jouent seuls ; la ligne « FIN … » garde sa forme.
 *  La liste ne touche pas au découpage : un test de la liste est dans une
 *  seule tranche, et s'y joue seul. Un par un, rien ne change.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync, spawn } = require('node:child_process');

const RACINE = path.resolve(__dirname, '..');
const USAGE = 'Usage : node outils/batterie.cjs [--commit <révision>] [--garder] [--racine <dépôt>] [--a-la-fois <N>|auto] [--tranche <K>/<N>] [--lister]\n'
  + '  --a-la-fois auto : une fois et demie le nombre de cœurs, arrondi, au moins 1, au plus 8.';
// Un test navigateur qui dépasse un quart d'heure est bloqué : compté en échec.
const DELAI_NAVIGATEUR = 15 * 60 * 1000;
// « --a-la-fois auto » : une fois et demie le nombre de cœurs, arrondi, au moins 1, au plus 8 (retouche 48.1).
const A_LA_FOIS_AUTO_FACTEUR = 1.5, A_LA_FOIS_AUTO_MAX = 8;
/* Les durées des tests navigateur, en secondes, mesurées un par un sur le commit a8f04eb (PROMPT 48 a, 2026-12-01 ;
 * une machine à 4 cœurs et 16 Go). Elles servent à partager la liste en tranches équilibrées. Un test absent de la
 * table compte pour la médiane des mesures ; la suite Node compte pour DUREE_NODE. Pour les remesurer : une passe un
 * par un, puis la durée de chaque ligne « OK » ou « ÉCHEC ». */
const DUREES = {
  'accueil-browser.cjs': 2, 'accueil-guide-browser.cjs': 19, 'aide-browser.cjs': 5, 'ajout-cie-browser.cjs': 7,
  'annexe-browser.cjs': 8, 'armement-chemins-browser.cjs': 16, 'armement-integre-browser.cjs': 7,
  'armement-vols-browser.cjs': 8, 'atelier-unique-browser.cjs': 15, 'ateliers-browser.cjs': 51, 'avis-browser.cjs': 9,
  'barre-jour-browser.cjs': 30, 'barre-une-ligne-browser.cjs': 27, 'boutique-browser.cjs': 6, 'browser-smoke.cjs': 11,
  'calage-browser.cjs': 53, 'captures-browser.cjs': 47,
  'captures-correction-18-browser.cjs': 43, 'captures-correction-21-browser.cjs': 46, 'captures-correction-23-browser.cjs': 49,
  'captures-correction-24-browser.cjs': 91, 'captures-direct-browser.cjs': 58, 'captures-disposition-browser.cjs': 66,
  'captures-evolution-18-browser.cjs': 12, 'captures-evolution-19-browser.cjs': 32,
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
/** Les tests joués seuls à plusieurs, après les autres (retouche 52.3 e) : le test de la vitesse de la vue en relief. */
const SEULS = Object.freeze(['direct-ips-browser.cjs']);
/** Le test `f` est-il de la liste `seuls` ? */
const joueSeul = (f, seuls = SEULS) => seuls.includes(path.basename(f));
const git = (racine, ...a) => execFileSync('git', a, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

function lireArguments(argv) {
  const o = { commit: null, garder: false };
  const valeur = i => { if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error(USAGE); return argv[i + 1]; };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--garder') o.garder = true;
    else if (argv[i] === '--commit') o.commit = valeur(i++);
    else if (argv[i] === '--racine') o.racine = path.resolve(valeur(i++));
    else if (argv[i] === '--a-la-fois') o.aLaFois = lireALaFois(valeur(i++));
    else if (argv[i] === '--tranche') o.tranche = lireTranche(valeur(i++));
    else if (argv[i] === '--lister') o.lister = true;
    else throw new Error(USAGE);
  }
  return o;
}

/** « --a-la-fois N » : un nombre entier, 1 ou plus, ou « auto ». */
function lireALaFois(v) {
  if (v === 'auto') return 'auto';
  if (!/^[1-9]\d*$/.test(v)) throw new Error('--a-la-fois attend un nombre entier, 1 ou plus, ou « auto » (reçu : « ' + v + ' »).\n' + USAGE);
  return Number(v);
}

/** « --tranche K/N » : la tranche K des N, avec 1 ≤ K ≤ N. */
function lireTranche(v) {
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(v);
  if (!m || Number(m[1]) > Number(m[2])) throw new Error('--tranche attend K/N, avec 1 ≤ K ≤ N (reçu : « ' + v + ' »).\n' + USAGE);
  return { k: Number(m[1]), n: Number(m[2]) };
}

const coeurs = () => (typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length);

/** Combien de tests navigateur à la fois : sans l'option, un ; « auto », une fois et demie les cœurs, arrondi, au moins
 *  1, au plus 8. */
function nombreALaFois(v, nCoeurs = coeurs()) {
  if (v === 'auto') return Math.min(A_LA_FOIS_AUTO_MAX, Math.max(1, Math.round(A_LA_FOIS_AUTO_FACTEUR * nCoeurs)));
  return v || 1;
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

/** La durée attendue d'un test navigateur, en secondes : sa mesure, sinon la médiane des mesures. */
function dureesAttendues(durees = DUREES) {
  const connues = Object.values(durees).sort((a, b) => a - b);
  const defaut = connues.length ? connues[Math.floor((connues.length - 1) / 2)] : 1;
  return f => (Object.prototype.hasOwnProperty.call(durees, path.basename(f)) ? durees[path.basename(f)] : defaut);
}

/** Les N tranches des tests navigateur, stables et équilibrées d'après les durées mesurées. Du plus long au plus court
 *  (à durée égale, dans l'ordre des noms), chaque test va à la tranche la moins chargée (à charge égale, la première) ;
 *  la tranche 1 porte d'avance la durée de la suite Node (`node`, en secondes). Chaque tranche garde l'ordre de la
 *  liste ; mises bout à bout, les N tranches font la liste entière, sans doublon ni oubli. */
function tranches(navigateur, n, { durees = DUREES, node = 0 } = {}) {
  const duree = dureesAttendues(durees), charge = Array.from({ length: n }, (_, k) => (k === 0 ? node : 0)), de = new Map();
  const parDuree = [...navigateur].sort((a, b) => duree(b) - duree(a) || (a < b ? -1 : a > b ? 1 : 0));
  for (const f of parDuree) {
    let k = 0;
    for (let i = 1; i < n; i++) if (charge[i] < charge[k]) k = i;
    de.set(f, k); charge[k] += duree(f);
  }
  return Array.from({ length: n }, (_, k) => navigateur.filter(f => de.get(f) === k));
}

/** Les tests à jouer : tous, ou ceux d'une tranche (la suite Node n'est que dans la tranche 1). */
function choisir(tous, tranche) {
  if (!tranche) return tous;
  const parts = tranches(tous.navigateur, tranche.n, { node: tous.node.length ? DUREE_NODE : 0 });
  return { node: tranche.k === 1 ? tous.node : [], navigateur: parts[tranche.k - 1] };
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

/** À plusieurs, chaque test écrit chez lui : un dossier de captures demandé ($ORY_CAPTURES, commun à tous les tests de
 *  captures) devient, pour chacun, un sous-dossier à son nom. Le reste est déjà à part (voir docs/BANC_ESSAI.md). */
function environnementAPart(nom) {
  const env = environnement();
  if (env.ORY_CAPTURES) env.ORY_CAPTURES = path.join(env.ORY_CAPTURES, nom.replace(/\.cjs$/, ''));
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

/** Un test lancé dans la copie sans l'attendre, dans son propre processus : sa sortie va dans son journal ; la promesse
 *  rend son résultat. Le délai est le même qu'un par un. */
function lancer(dossier, journaux, nom, args, delai, env) {
  return new Promise(resoudre => {
    const debut = Date.now();
    let sortie = '', erreurs = '', motif = '', fini = false;
    const finir = code => {
      if (fini) return;
      fini = true;
      const texte = sortie + erreurs + (motif ? '\n' + motif : '');
      fs.writeFileSync(path.join(journaux, nom + '.log'), texte);
      resoudre({ ok: code === 0, secondes: Math.round((Date.now() - debut) / 1000), sortie: texte });
    };
    const p = spawn(process.execPath, args, { cwd: dossier, env, stdio: ['ignore', 'pipe', 'pipe'], timeout: delai });
    p.stdout.setEncoding('utf8').on('data', d => { sortie += d; });
    p.stderr.setEncoding('utf8').on('data', d => { erreurs += d; });
    p.on('error', e => { motif = e.message; if (p.pid === undefined) finir(null); });
    p.on('close', (code, signal) => {
      if (signal && !motif) motif = p.killed ? 'délai de ' + delai / 60000 + ' min dépassé : arrêté (' + signal + ')' : 'arrêté par ' + signal;
      finir(code);
    });
  });
}

/** La suite Node, d'un seul tenant : sa ligne. */
function jouerNode(dossier, journaux, fichiers) {
  const n = jouer(dossier, journaux, 'node', ['--test', '--test-reporter=tap', ...fichiers], DELAI_NAVIGATEUR * 2);
  const nombre = m => Number((n.sortie.match(new RegExp('^# ' + m + ' (\\d+)', 'm')) || [])[1] || 0);
  return { ok: n.ok, ligne: 'NODE ' + (n.ok ? 'OK' : 'ÉCHEC') + ' (' + nombre('pass') + ' réussis, ' + nombre('fail') + ' en échec)' };
}

/** Les tests, l'un après l'autre ; `arreter()` dit s'il faut s'arrêter (Ctrl-C). */
function jouerTout(dossier, journaux, t, ecrire, arreter) {
  const compte = { ok: 0, echecs: 0 };
  const noter = (ok, ligne) => { ecrire(ligne); if (ok) compte.ok++; else compte.echecs++; };
  if (t.node.length) { const n = jouerNode(dossier, journaux, t.node); noter(n.ok, n.ligne); }
  for (const f of t.navigateur) {
    if (arreter()) { ecrire('Interrompue.'); compte.interrompue = true; break; }
    const nom = path.basename(f), r = jouer(dossier, journaux, nom, [f], DELAI_NAVIGATEUR);
    noter(r.ok, (r.ok ? 'OK   ' : 'ÉCHEC ') + nom + ' (' + r.secondes + ' s)');
  }
  return compte;
}

/** Les tests navigateur, `n` à la fois, chacun dans son processus et son navigateur. Une ligne par test, dans l'ordre de
 *  la liste (pas dans l'ordre d'arrivée), dès que les tests d'avant ont la leur. `arreter()` vrai : plus aucun test ne
 *  part, ceux qui tournent finissent. */
function jouerEnsemble(dossier, journaux, liste, n, ecrire, arreter) {
  return new Promise(fini => {
    const resultats = [];
    let partis = 0, enCours = 0, ecrits = 0, arrete = false;
    const suivre = () => {
      while (ecrits < partis && resultats[ecrits]) {
        const r = resultats[ecrits++];
        ecrire(r.ok ? 'OK   ' + r.nom + ' (' + r.secondes + ' s)'
          : 'À REJOUER ' + r.nom + ' (' + r.secondes + ' s) : en échec à plusieurs, rejoué seul à la fin');
      }
      while (enCours < n && partis < liste.length && !(arrete = arrete || arreter())) {
        const i = partis++, nom = path.basename(liste[i]);
        enCours++;
        lancer(dossier, journaux, nom, [liste[i]], DELAI_NAVIGATEUR, environnementAPart(nom))
          .then(r => { resultats[i] = { fichier: liste[i], nom, ...r }; enCours--; suivre(); });
      }
      if (enCours === 0) fini({ resultats: resultats.slice(0, partis), interrompue: partis < liste.length });
    };
    suivre();
  });
}

/** À plusieurs : la suite Node seule, comme un par un ; puis les tests navigateur `n` à la fois, sauf ceux de `seuls` ;
 *  puis, un par un, chaque test de `seuls` (« joué seul » : en échec, il compte ÉCHEC, sans être rejoué) ; puis, un par
 *  un, chaque test en échec à plusieurs, rejoué seul une fois : OK seul, il compte OK ; en échec seul, il compte ÉCHEC. */
async function jouerAPlusieurs(dossier, journaux, t, n, ecrire, arreter, seuls = SEULS) {
  const compte = { ok: 0, echecs: 0, rejoues: [] };
  const noter = (ok, ligne) => { ecrire(ligne); if (ok) compte.ok++; else compte.echecs++; };
  if (t.node.length) { const r = jouerNode(dossier, journaux, t.node); noter(r.ok, r.ligne); }
  const ensemble = await jouerEnsemble(dossier, journaux, t.navigateur.filter(f => !joueSeul(f, seuls)), n, ecrire, arreter);
  const aRejouer = ensemble.resultats.filter(r => !r.ok);
  compte.ok += ensemble.resultats.length - aRejouer.length;
  let coupee = ensemble.interrompue;
  for (const fichier of t.navigateur.filter(f => joueSeul(f, seuls))) {
    if (coupee || (coupee = arreter())) break;
    const nom = path.basename(fichier), r = await lancer(dossier, journaux, nom, [fichier], DELAI_NAVIGATEUR, environnementAPart(nom));
    noter(r.ok, (r.ok ? 'OK   ' : 'ÉCHEC ') + nom + ' (' + r.secondes + ' s, joué seul)');
  }
  for (let i = 0; i < aRejouer.length; i++) {
    if (coupee || arreter()) {
      ecrire('Interrompue.'); compte.interrompue = true; compte.echecs += aRejouer.length - i; break;
    }
    const { fichier, nom } = aRejouer[i];
    const r = await lancer(dossier, journaux, nom + '.seul', [fichier], DELAI_NAVIGATEUR, environnementAPart(nom));
    compte.rejoues.push({ nom, ok: r.ok, secondes: r.secondes });
    noter(r.ok, (r.ok ? 'OK, rejoué seul : ' : 'ÉCHEC, rejoué seul : ') + nom + ' (' + r.secondes + ' s)');
  }
  if (coupee && !compte.interrompue) { ecrire('Interrompue.'); compte.interrompue = true; }
  return compte;
}

/** Ce que l'en-tête dit des tests joués seuls : combien, et lesquels. */
function direSeuls(t, seuls) {
  const s = t.navigateur.filter(f => joueSeul(f, seuls)).map(f => path.basename(f));
  return s.length ? s.length + (s.length > 1 ? ' tests joués seuls' : ' test joué seul') + ', après les autres : ' + s.join(', ') : 'aucun test joué seul';
}

/** La première ligne : la copie ; avec les options, la tranche, le nombre de tests à la fois et, à plusieurs, combien de
 *  tests se jouent seuls. */
function entete(copie, { tranche, tous, t, aLaFois, seuls = SEULS }) {
  let ligne = 'Batterie dans une copie propre : ' + copie.dossier + ' (' + copie.quoi + ')';
  if (tranche) ligne += ' ; tranche ' + tranche.k + '/' + tranche.n + ' : ' + t.navigateur.length + ' tests navigateur sur '
    + tous.navigateur.length + (t.node.length ? ', avec la suite Node' : ', sans la suite Node');
  const n = nombreALaFois(aLaFois);
  if (aLaFois !== undefined) ligne += ' ; ' + n + (n > 1 ? ' tests navigateur' : ' test navigateur') + ' à la fois' + (aLaFois === 'auto' ? ' (auto : 1,5 × ' + coeurs() + ' cœurs, arrondi, entre 1 et 8)' : '');
  if (aLaFois !== undefined && n > 1) ligne += ' ; ' + direSeuls(t, seuls);
  return ligne;
}

/** La dernière ligne : « FIN n OK, m ÉCHEC », la tranche s'il y en a une, le nombre de tests rejoués seuls à plusieurs. */
function ligneFin(compte, tranche, journaux) {
  const r = compte.rejoues ? compte.rejoues.length : null;
  return 'FIN ' + (tranche ? 'tranche ' + tranche.k + '/' + tranche.n + ' : ' : '') + compte.ok + ' OK, ' + compte.echecs + ' ÉCHEC'
    + (r === null ? '' : ', ' + r + (r > 1 ? ' rejoués seuls' : ' rejoué seul')) + ' — journaux : ' + journaux;
}

/** Range la copie, sauf `garder` ; si elle ne s'efface pas, on le dit (le bilan ne change pas). */
function ranger(copie, garder, ecrire) {
  if (!garder) try { copie.effacer(); } catch (e) { ecrire('Copie non effacée (' + copie.dossier + ') : ' + e.message); }
}

const bilan = (compte, copie, journaux) => ({ ok: compte.echecs === 0 && !compte.interrompue, interrompue: !!compte.interrompue,
  reussis: compte.ok, echecs: compte.echecs, ...(compte.rejoues ? { rejoues: compte.rejoues } : {}), copie: copie.dossier, journaux });

/** La batterie complète dans une copie propre, un test à la fois (ou la tranche `tranche`) ; chaque ligne passe par `ecrire`. */
function lancerBatterie({ racine = RACINE, commit = null, garder = false, tranche = null, aLaFois, ecrire = l => process.stdout.write(l + '\n'), arreter = () => false } = {}) {
  const copie = preparer(racine, commit);
  let journaux = null, compte = { ok: 0, echecs: 0 };
  try {
    journaux = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-batterie-journaux-'));
    const tous = testsDe(copie.dossier), t = choisir(tous, tranche);
    ecrire(entete(copie, { tranche, tous, t, aLaFois }));
    compte = jouerTout(copie.dossier, journaux, t, ecrire, arreter);
    ecrire(ligneFin(compte, tranche, journaux));
  } finally { ranger(copie, garder, ecrire); }
  return bilan(compte, copie, journaux);
}

/** La même batterie, `aLaFois` tests navigateur à la fois (un nombre, ou « auto ») ; les tests de `seuls` se jouent
 *  seuls, après les autres ; rend une promesse. */
async function lancerBatterieAPlusieurs({ racine = RACINE, commit = null, garder = false, tranche = null, aLaFois = 'auto', seuls = SEULS, ecrire = l => process.stdout.write(l + '\n'), arreter = () => false } = {}) {
  const copie = preparer(racine, commit);
  let journaux = null, compte = { ok: 0, echecs: 0, rejoues: [] };
  try {
    journaux = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-batterie-journaux-'));
    const tous = testsDe(copie.dossier), t = choisir(tous, tranche);
    ecrire(entete(copie, { tranche, tous, t, aLaFois, seuls }));
    compte = await jouerAPlusieurs(copie.dossier, journaux, t, nombreALaFois(aLaFois), ecrire, arreter, seuls);
    ecrire(ligneFin(compte, tranche, journaux));
  } finally { ranger(copie, garder, ecrire); }
  return bilan(compte, copie, journaux);
}

/** « --lister » : les tests navigateur de la tranche (sans tranche, de toute la liste), un par ligne, sans rien jouer ;
 *  la première ligne dit aussi lesquels se jouent seuls à plusieurs. */
function listerBatterie({ racine = RACINE, commit = null, garder = false, tranche = null, seuls = SEULS, ecrire = l => process.stdout.write(l + '\n') } = {}) {
  const copie = preparer(racine, commit);
  try {
    const tous = testsDe(copie.dossier), t = choisir(tous, tranche), duree = dureesAttendues();
    const secondes = t.navigateur.reduce((s, f) => s + duree(f), t.node.length ? DUREE_NODE : 0);
    ecrire((tranche ? 'Tranche ' + tranche.k + '/' + tranche.n : 'Toute la liste') + ' (' + copie.quoi + ') : ' + t.navigateur.length
      + ' tests navigateur sur ' + tous.navigateur.length + ', ' + (t.node.length ? 'avec' : 'sans') + ' la suite Node ; environ '
      + Math.round(secondes / 60) + ' min un par un, d’après les durées mesurées ; à plusieurs, ' + direSeuls(t, seuls));
    for (const f of t.navigateur) ecrire(path.basename(f));
    return { ok: true, interrompue: false, tests: t.navigateur.map(f => path.basename(f)),
      seuls: t.navigateur.filter(f => joueSeul(f, seuls)).map(f => path.basename(f)), node: t.node.length > 0, secondes };
  } finally { ranger(copie, garder, ecrire); }
}

if (require.main === module) {
  let interrompre = false;
  // Ctrl-C arrête aussi les tests en cours (même groupe de processus) ; arrêtée ainsi ou par SIGTERM, la batterie
  // s'arrête après eux et range sa copie.
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { interrompre = true; });
  (async () => {
    try {
      const o = { ...lireArguments(process.argv.slice(2)), arreter: () => interrompre };
      const b = o.lister ? listerBatterie(o) : nombreALaFois(o.aLaFois) > 1 ? await lancerBatterieAPlusieurs(o) : lancerBatterie(o);
      process.exitCode = b.interrompue ? 130 : b.ok ? 0 : 1;
    } catch (e) {
      process.stderr.write('Batterie impossible : ' + e.message + '\n');
      process.exitCode = 2;
    }
  })();
}

module.exports = { lireArguments, fichiersPropres, testsDe, tranches, nombreALaFois, lancerBatterie, lancerBatterieAPlusieurs, listerBatterie, SEULS, USAGE };
