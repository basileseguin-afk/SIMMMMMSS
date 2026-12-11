#!/usr/bin/env node
/* ==========================================================================
 *  JOUER UNE JOURNÉE HORS DU NAVIGATEUR
 *
 *  Le banc d'essai rejoue des journées réelles avec le moteur de la v1 : le
 *  fichier « Sauvegarde › Tout sauvegarder », les vols du jour, et rend ce que
 *  la page aurait calculé, au champ près. L'assemblage des arguments est celui
 *  de la page (moteur/journee.js) ; les vols se lisent par le code de l'import
 *  (CSV ou classeur Excel). Voir docs/BANC_ESSAI.md.
 *
 *      node outils/simuler-journee.cjs sauvegarde.json vols.csv [options.json] > resultat.json
 *      node outils/simuler-journee.cjs --arguments sauvegarde.json vols.xlsx    # ce que reçoit le moteur
 *      node outils/simuler-journee.cjs --xlsx charge.xlsx sauvegarde.json vols.csv > resultat.json
 *      node outils/simuler-journee.cjs --reponses sauvegarde.json vols.csv > resultat.json
 *      node outils/simuler-journee.cjs --sans-enchainer sauvegarde.json vols.csv > resultat.json
 *      node outils/simuler-journee.cjs sauvegarde.json [options.json] > resultat.json   # les vols de la sauvegarde
 *
 *  Sans fichier de vols (évolution 30 c), l'outil prend les vols que la
 *  sauvegarde porte (« Fichiers », l'export complet) : d'un programme de
 *  plusieurs jours, la journée du jour affiché qu'elle garde. Avec un fichier
 *  de vols, c'est lui qui compte, comme avant. Sans l'un ni l'autre, l'outil
 *  le dit et s'arrête.
 *
 *  Le résultat : { journee: { ce qui a été lu }, resultat: { ce que rend simuler },
 *  indicateursCharge: { les indicateurs de charge, moteur/indicateurs.js } }.
 *  `--reponses` y ajoute `reponses` : les cinq réponses de la journée
 *  (moteur/reponses.js, évolution 15), aux seuils de la sauvegarde ; sans
 *  l'option, la sortie est celle d'avant.
 *  `--xlsx` écrit aussi le classeur de la charge de la journée (Lisez-moi,
 *  Charge, Créneaux), le même que la page (echanges-charge.js).
 *  `--sans-enchainer` (évolution 31) coupe la règle d'enchaînement du moteur
 *  (une équipe enchaîne les commandes d'une même compagnie) : la journée
 *  d'avant la règle, pour les tests et les mesures. La sortie ne le note pas.
 *  Les horaires des vols (évolution 41) : pour chacune des deux valeurs (le
 *  décalage, le délai de chargement), celle d'options.json si elle y est,
 *  sinon celle de la sauvegarde (« ory-horaires-vols-v1 »), sinon le défaut ;
 *  `journee.options` porte celles qui viennent de la sauvegarde. L'outil dit
 *  sur la sortie d'erreur les deux valeurs jouées et d'où vient chacune.
 *  ⚠ Une sauvegarde contient le plan réel de l'unité : elle ne va jamais dans
 *  le dépôt (`.gitignore` refuse `ory-sauvegarde*.json`), le résultat non plus.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('../moteur/journee.js');
const CO = require('../compagnies.js');
const I = require('../moteur/indicateurs.js');
const REP = require('../moteur/reponses.js');
const T = require('../tableur.js');
// Le classeur compressé (correction 16 c) : le même contenu, bien plus léger.
const Z = require('../classeur-compresse.js');
// La feuille « Réponses » du classeur (évolution 15 e).
const ER = require('../echanges-reponses.js');
const EC = require('../echanges-charge.js');
// Les vols que porte la sauvegarde (évolution 30 c) : le module de la page.
const V = require('../vols-enregistres.js');
// Les horaires des vols (évolution 41) : les mots de la page.
const HV = require('../horaires-vols.js');
// Les fichiers de vols aux mots du métier (évolution 43 a) : la lecture de la page, que tous les outils partagent par ce module.
const VM = require('../vols-mots.js');
VM.installer();

const USAGE = 'Usage : node outils/simuler-journee.cjs [--arguments] [--reponses] [--sans-enchainer] [--xlsx charge.xlsx] sauvegarde.json [vols.csv|vols.xlsx] [options.json] > resultat.json\n'
  + '  Sans fichier de vols : les vols que la sauvegarde porte.';

/** Ce que l'outil dit (hors du JSON) quand la règle d'enchaînement est coupée. */
const SANS_ENCHAINER = 'Règle d’enchaînement coupée (--sans-enchainer) : chaque équipe suit l’ordre de sa liste, comme avant la règle.';

/** D'où vient chacun des horaires des vols joués, en mots (évolution 41). */
const SOURCES_DES_HORAIRES = { sauvegarde: 'sauvegarde', 'défaut': 'par défaut' };
/**
 * Ce que l'outil dit (hors du JSON) des horaires des vols qu'il joue, et d'où vient chacun (évolution 41,
 * `J.horairesDeLaSauvegarde`) : « Horaires des vols joués : décalage +10 min (sauvegarde), repas prêts 50 min avant le
 * départ (options.json). » `nomOptions` : d'où viennent les options (`options.json`, ou la période lue).
 */
function direHoraires(h, nomOptions = 'options.json') {
  const d = x => (x.source === 'options' ? nomOptions : SOURCES_DES_HORAIRES[x.source]);
  return 'Horaires des vols joués : décalage ' + HV.direDecalage(h.decalage.valeur) + ' (' + d(h.decalage) + '), repas prêts '
    + h.delaiChargement.valeur + ' min avant le départ (' + d(h.delaiChargement) + ').';
}

/** Un fichier JSON lu, ou une erreur qui dit lequel. */
function lireJson(chemin, quoi, max) {
  const taille = fs.statSync(chemin).size;
  if (taille > max) throw new Error(quoi + ' : fichier trop volumineux (maximum ' + Math.round(max / 1048576) + ' Mo).');
  try { return JSON.parse(fs.readFileSync(chemin, 'utf8')); }
  catch (e) { throw new Error(quoi + ' : JSON illisible (' + e.message + ').'); }
}

/**
 * Les fichiers d'un outil, dans l'ordre : la sauvegarde, le fichier des vols (facultatif, évolution 30 c), les options
 * (facultatives). Deux fichiers dont le second est un « .json » : la sauvegarde et les options, sans fichier de vols.
 */
function fichiersDeLOutil(fichiers) {
  const [sauvegarde, a, b] = fichiers;
  return fichiers.length === 2 && /\.json$/i.test(a) ? { sauvegarde, vols: null, options: a } : { sauvegarde, vols: a || null, options: b || null };
}

/**
 * Les vols d'un outil (évolution 30 c) : ceux du fichier donné, comme avant ; sans fichier, ceux que la sauvegarde porte.
 * Sans l'un ni l'autre, une erreur le dit. Rend { vols, nom, jour } : le nom du fichier des vols, le jour affiché que
 * la sauvegarde garde (null avec un fichier).
 */
async function volsDeLOutil(sauvegarde, cheminVols) {
  if (cheminVols) {
    try { return { vols: await J.volsDuFichier(new File([fs.readFileSync(cheminVols)], path.basename(cheminVols)), VM.lireTexte), nom: path.basename(cheminVols), jour: null }; }
    catch (e) { throw new Error('vols : ' + e.message); }
  }
  let portes;
  try { portes = V.deLaSauvegarde(sauvegarde); } catch (e) { throw new Error('sauvegarde, ' + e.message); }
  if (!portes) throw new Error('vols : la sauvegarde ne porte pas de vols, et aucun fichier de vols n’est donné. Donnez le fichier des vols, ou une sauvegarde exportée avec ses vols.');
  return { vols: portes.vols, nom: portes.entree.source === 'exemple' ? 'vols d’exemple' : portes.entree.fichier, jour: portes.jour };
}

/** Joue la journée : rend { journee, resultat } (ou les arguments du moteur, avec `arguments`). `sansEnchainer` : la règle d'enchaînement coupée.
 *  Sans `cheminVols` : les vols que la sauvegarde porte (évolution 30 c). */
async function simulerJournee(cheminSauvegarde, cheminVols, cheminOptions, { arguments: seulementArguments = false, reponses = false, sansEnchainer = false } = {}) {
  // Une sauvegarde complète tient en 20 Mo, comme « Restaurer » l'accepte.
  const sauvegarde = lireJson(cheminSauvegarde, 'sauvegarde', 20 * 1024 * 1024);
  const donnees = cheminOptions ? lireJson(cheminOptions, 'options', 1024 * 1024) : {};
  if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) throw new Error('options : un objet JSON est attendu.');
  // Les horaires des vols (évolution 41) : ceux d'options.json, sinon ceux de la sauvegarde, sinon les défauts.
  const { options, horaires } = J.horairesDeLaSauvegarde(sauvegarde, donnees);
  const lus = await volsDeLOutil(sauvegarde, cheminVols);
  let vols = lus.vols;
  // Un programme daté (évolution 10) : d'un seul jour, il se joue comme une journée ; de plusieurs, c'est une période.
  let dates = [...new Set(vols.filter(v => v.date).map(v => v.date))].sort();
  // Les vols de la sauvegarde, sur plusieurs jours (évolution 30 c) : la journée du jour affiché qu'elle garde.
  if (dates.length > 1 && lus.jour && dates.includes(lus.jour)) { vols = vols.filter(v => v.date === lus.jour); dates = [lus.jour]; }
  if (dates.length > 1) throw new Error('vols : programme daté sur ' + dates.length + ' jours (du ' + dates[0] + ' au ' + dates[dates.length - 1]
    + ') ; une journée se joue avec les vols d’un seul jour. Pour la période : node outils/simuler-periode.cjs.');
  if (dates.length) vols = vols.map(({ date, ...v }) => v);
  // La liste des compagnies (évolution 26) : la sauvegarde et les vols préparés comme dans la page. Sans liste, les mêmes.
  const pret = CO.preparerSauvegarde(sauvegarde, vols);
  vols = pret.vols;
  const args = J.argumentsDeLaJournee(pret.sauvegarde, vols, options);
  // La règle d'enchaînement coupée (évolution 31) : l'interrupteur du moteur, que la page ne règle pas.
  if (sansEnchainer) args.enchainer = false;
  // Les horaires joués et d'où vient chacun (évolution 41), hors du JSON : l'outil les dit sur la sortie d'erreur.
  if (seulementArguments) return Object.defineProperty(args, 'horaires', { value: horaires, enumerable: false });
  const resultat = J.jouer(args);
  const sortie = {
    journee: { schema: 'ory-journee', version: 1, sauvegarde: path.basename(cheminSauvegarde), vols: lus.nom, ...(dates.length ? { date: dates[0] } : {}),
      departs: vols.filter(v => v.sens === 'DEP').length, retours: vols.filter(v => v.sens === 'RET').length, options },
    resultat,
    // Les indicateurs de charge (banc d'essai, évolution 12) : à côté du résultat, qui reste celui d'avant.
    indicateursCharge: I.journee(resultat, args)
  };
  // Les cinq réponses (évolution 15), aux seuils de la sauvegarde (sans eux, les défauts) : seulement sur demande.
  const seuils = REP.seuilsDeLaSauvegarde(sauvegarde);
  if (reponses) sortie.reponses = REP.reponses(resultat, args, { seuils, k: sortie.indicateursCharge });
  // Les arguments et les seuils restent, hors du JSON (non énumérables) : les noms des services et la feuille « Réponses », pour le classeur.
  Object.defineProperty(sortie, 'seuils', { value: seuils, enumerable: false });
  Object.defineProperty(sortie, 'horaires', { value: horaires, enumerable: false });
  return Object.defineProperty(sortie, 'args', { value: args, enumerable: false });
}

/**
 * Le classeur de la charge de la journée : le même que la page écrit (echanges-charge.js), et à la fin la feuille « Réponses »
 * (évolution 15 e, echanges-reponses.js) : les cinq réponses aux seuils de la sauvegarde.
 */
function classeurDeLaJournee(sortie, calculeLe = new Date()) {
  const j = sortie.journee;
  const classeur = EC.journeeVersClasseur({ indicateurs: sortie.indicateursCharge }, {
    date: j.date, sauvegarde: j.sauvegarde, vols: j.vols, calculeLe, nomService: id => ((sortie.args && sortie.args.noms) || {})[id] || id });
  const rep = sortie.reponses || (sortie.args ? REP.reponses(sortie.resultat, sortie.args, { seuils: sortie.seuils, k: sortie.indicateursCharge }) : null);
  return Z.compresserSync(T.ecrireClasseur(ER.avecReponses(classeur, rep, { date: j.date || null, calculeLe })));
}

if (require.main === module) {
  const brut = process.argv.slice(2), drapeaux = [], fichiers = [];
  let xlsx = null;
  for (let i = 0; i < brut.length; i++) {
    if (brut[i] === '--xlsx') { xlsx = brut[++i] || ''; drapeaux.push('--xlsx'); }
    else (brut[i].startsWith('--') ? drapeaux : fichiers).push(brut[i]);
  }
  const inconnus = drapeaux.filter(d => d !== '--arguments' && d !== '--xlsx' && d !== '--reponses' && d !== '--sans-enchainer');
  const seulementArguments = drapeaux.includes('--arguments'), reponses = drapeaux.includes('--reponses'), sansEnchainer = drapeaux.includes('--sans-enchainer');
  if (inconnus.length || fichiers.length < 1 || fichiers.length > 3 || xlsx === '' || (xlsx && (!/\.xlsx$/i.test(xlsx) || seulementArguments))
    || (reponses && seulementArguments)) { console.error(USAGE); process.exit(2); }
  const f = fichiersDeLOutil(fichiers);
  simulerJournee(f.sauvegarde, f.vols, f.options, { arguments: seulementArguments, reponses, sansEnchainer })
    .then(sortie => {
      console.error(direHoraires(sortie.horaires));
      if (xlsx) { fs.writeFileSync(xlsx, classeurDeLaJournee(sortie)); console.error('Classeur de la charge : ' + xlsx + '.'); }
      if (sansEnchainer) console.error(SANS_ENCHAINER);
      process.stdout.write(JSON.stringify(sortie) + '\n');
    })
    .catch(e => { console.error('Journée non jouée : ' + e.message); process.exitCode = 1; });
}

module.exports = { simulerJournee, lireJson, classeurDeLaJournee, SANS_ENCHAINER, fichiersDeLOutil, volsDeLOutil, direHoraires };
