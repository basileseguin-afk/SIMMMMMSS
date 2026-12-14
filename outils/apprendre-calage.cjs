#!/usr/bin/env node
/* ==========================================================================
 *  APPRENDRE UN CALAGE SUR DES MOIS PASSÉS (banc d'essai, évolution 32 d)
 *
 *  La sauvegarde de l'unité (« Tout sauvegarder »), le classeur des mois
 *  passés (une feuille « Vols », le programme daté ; une feuille
 *  « Heures », une ligne par jour et par rôle : les heures réalisées, heures
 *  supp comprises, et les heures supp à part, titulaires et intérim), et, au
 *  besoin, un export de l'ERP pour les vols. Chaque mois qui a ses vols et ses
 *  heures se joue, se compare au réel et se cale ; le calage dit son verdict
 *  contre les seuils de docs/decisions.md, jugé hors échantillon. Le calcul
 *  est celui de la page (moteur/apprendre.js). Voir docs/BANC_ESSAI.md et
 *  docs/FORMATS_EXCEL.md.
 *
 *      node outils/apprendre-calage.cjs sauvegarde.json classeur.xlsx [--vols export.xlsx] [--correspondance c.json] [--sans-enchainer] > calage.json
 *          --vols export.xlsx    les vols des mois appris, tirés de l'export de l'ERP (l'onglet « Flights », ou un CSV),
 *                                lus aux règles d'import de la sauvegarde ; ils remplacent ceux du classeur, mois par mois
 *          --correspondance c.json  la correspondance des rôles avec la simulation (et ses décisions, comme
 *                                outils/caler-periode.cjs la lit) ; sans elle, celle de la sauvegarde
 *          --sans-enchainer      coupe la règle d'enchaînement du moteur (évolution 31) dans ce qui se joue
 *      node outils/apprendre-calage.cjs --modele classeur-mois-passes.xlsx
 *          écrit le modèle vide du classeur des mois passés : « Lisez-moi », puis « Vols » et « Heures » avec leurs seuls
 *          en-têtes (le nom du fichier est libre ; la page l'appelle classeur-mois-passes.xlsx)
 *
 *  Les horaires des vols (évolution 41) : ceux de la sauvegarde (« ory-horaires-vols-v1 »), sinon les défauts, comme la
 *  page les a ; l'outil dit sur la sortie d'erreur les deux valeurs jouées et d'où vient chacune.
 *
 *  Le JSON : { calage, rapport, verdict } — `calage`, tel qu'il se garderait
 *  (calages-gardes.js : son nom, sa date, ses mois appris, sa politique, la
 *  correspondance, sa signature, son verdict) ; `rapport`, le calage de
 *  chaque ligne (moteur/calage-periode.js) ; `verdict`, chaque seuil et chaque
 *  ligne.
 *
 *  ⚠ La sauvegarde, le classeur, l'export et le résultat contiennent des
 *  données réelles de l'unité : ils ne vont jamais dans le dépôt.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const T = require('../tableur.js');
const W = require('../moteur/import-flights.js');
const MA = require('../mois-appris.js');
const A = require('../moteur/apprendre.js');
const J = require('../moteur/journee.js');
const { lireJson, SANS_ENCHAINER, direHoraires } = require('./simuler-journee.cjs');

const USAGE = 'Usage : node outils/apprendre-calage.cjs sauvegarde.json classeur.xlsx [--vols export.xlsx] [--correspondance correspondance.json] [--sans-enchainer] > calage.json\n'
  + '        node outils/apprendre-calage.cjs --modele classeur-mois-passes.xlsx';
const MAX_FICHIER = 50 * 1024 * 1024;

/** Les feuilles d'un fichier (un classeur, ou un CSV : une seule feuille). */
async function feuillesDe(chemin, quoi) {
  try {
    if (fs.statSync(chemin).size > MAX_FICHIER) throw new Error('fichier trop volumineux (' + MAX_FICHIER / 1048576 + ' Mo au plus).');
    return await T.lireFichier(new File([fs.readFileSync(chemin)], path.basename(chemin)), MAX_FICHIER);
  } catch (e) { throw new Error(quoi + ' : ' + e.message); }
}

/**
 * Apprend le calage : rend { calage, rapport, verdict, resultat } (`resultat` : tout ce que moteur/apprendre.js rend,
 * hors du JSON). `vols` : un export de l'ERP ; `correspondance` : un fichier JSON ; `sansEnchainer` : la règle coupée ;
 * `date` : la date du calage (ISO ; maintenant par défaut).
 */
async function apprendreCalage(cheminSauvegarde, cheminClasseur, { vols = null, correspondance = null, sansEnchainer = false, date } = {}) {
  const sauvegarde = lireJson(cheminSauvegarde, 'sauvegarde', 20 * 1024 * 1024);
  // Les horaires des vols (évolution 41) : ceux de la sauvegarde, sinon les défauts. Ils entrent dans la signature du
  // calage, comme ceux de la page : un calage appris ici sur une sauvegarde aux horaires réglés a la signature de la page.
  const { options, horaires } = J.horairesDeLaSauvegarde(sauvegarde, {});
  let regles;
  try { regles = W.reglesDeLaSauvegarde(sauvegarde); } catch (e) { throw new Error('sauvegarde, ' + e.message); }
  let entree = MA.vide();
  try { entree = MA.ajouterA(entree, MA.lireClasseur(await feuillesDe(cheminClasseur, 'classeur'), { fichier: path.basename(cheminClasseur) })).entree; }
  catch (e) { throw new Error(/^classeur : /.test(e.message) ? e.message : 'classeur : ' + e.message); }
  if (vols) {
    try { entree = MA.ajouterA(entree, MA.lireExport(await feuillesDe(vols, 'vols'), { fichier: path.basename(vols), regles })).entree; }
    catch (e) { throw new Error(/^vols : /.test(e.message) ? e.message : 'vols : ' + e.message); }
  }
  let o = {};
  if (correspondance) {
    const c = lireJson(correspondance, 'correspondance', 1024 * 1024);
    if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('correspondance : un objet { bases, lignes } est attendu.');
    // Les décisions (jours et cellules écartés, cellules réintégrées) peuvent accompagner la correspondance, comme pour outils/caler-periode.cjs.
    o = { correspondance: c, ...(c.decisions !== undefined ? { decisions: c.decisions } : {}) };
  }
  const resultat = A.apprendre(sauvegarde, entree.mois, { ...o, regles, options, ...(sansEnchainer ? { enchainer: false } : {}), ...(date ? { date } : {}) });
  return { calage: A.calageDe(resultat), rapport: resultat.rapport, verdict: resultat.verdict, mois: MA.listerDe(entree), resultat, horaires };
}

/** Le modèle vide du classeur, écrit en .xlsx. */
function ecrireModele(chemin) {
  fs.writeFileSync(chemin, T.ecrireClasseur(MA.modele()));
}

if (require.main === module) {
  const brut = process.argv.slice(2), fichiers = [];
  let vols = null, correspondance = null, modele = null, sansEnchainer = false, inconnu = false;
  for (let i = 0; i < brut.length; i++) {
    if (brut[i] === '--vols') vols = brut[++i] || '';
    else if (brut[i] === '--correspondance') correspondance = brut[++i] || '';
    else if (brut[i] === '--modele') modele = brut[++i] || '';
    else if (brut[i] === '--sans-enchainer') sansEnchainer = true;
    else if (brut[i].startsWith('--')) inconnu = true;
    else fichiers.push(brut[i]);
  }
  if (modele !== null) {
    if (inconnu || fichiers.length || vols !== null || correspondance !== null || !/\.xlsx$/i.test(modele)) { console.error(USAGE); process.exit(2); }
    ecrireModele(modele);
    console.error('Modèle du classeur des mois passés : ' + modele + '.');
  } else {
    if (inconnu || fichiers.length !== 2 || vols === '' || correspondance === '') { console.error(USAGE); process.exit(2); }
    apprendreCalage(fichiers[0], fichiers[1], { vols, correspondance, sansEnchainer })
      .then(({ calage, rapport, verdict, mois, horaires }) => {
        process.stdout.write(JSON.stringify({ calage, rapport, verdict }) + '\n');
        console.error(direHoraires(horaires));
        if (sansEnchainer) console.error(SANS_ENCHAINER);
        for (const m of mois) console.error('Mois ' + m.mois + ' : ' + (m.apprend ? m.jours + ' jours avec vols et heures' : m.manque) + '.');
        console.error('Blocs joués : ' + A.blocsDe(calage.mois).map(b => b.join(', ')).join(' | ') + '.');
        for (const l of rapport.lignes) console.error('Calage, ' + l.nom + ' : ' + (l.cale ? l.retenu.nom + (l.retenu.formule ? ' — ' + l.retenu.formule : '') : 'pas de calage, ' + l.raison) + '.');
        for (const c of verdict.criteres) console.error('Verdict, ' + c.nom + ' : ' + c.texte + ' (' + c.seuil + ') — ' + (c.tient ? 'tient' : 'ne tient pas') + '.');
        for (const l of verdict.lignes) console.error('Verdict, ' + l.nom + ' : ' + l.texte + '.');
        console.error('Calage « ' + calage.nom + ' » : ' + (verdict.tient ? 'il tient' : 'il ne tient pas') + ', jugé hors échantillon (' + (verdict.decoupage === 'mois' ? 'un mois laissé de côté' : 'une semaine laissée de côté') + ', ' + verdict.jours + ' jours).');
      })
      .catch(e => { console.error('Calage non appris : ' + e.message); process.exitCode = 1; });
  }
}

module.exports = { apprendreCalage, ecrireModele };
