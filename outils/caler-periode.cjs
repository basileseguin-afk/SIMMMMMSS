#!/usr/bin/env node
/* ==========================================================================
 *  COMPARER UNE PÉRIODE SIMULÉE AU RÉEL (banc d'essai, évolution 11)
 *
 *  La période que outils/simuler-periode.cjs a jouée (avec ou sans
 *  --sans-detail), le réel par jour et par rôle (CSV, ou la feuille « Réel »
 *  d'un classeur) et la correspondance des rôles avec la simulation (JSON).
 *  Le calcul est celui de la page (moteur/reel.js). Voir docs/BANC_ESSAI.md,
 *  § 10, et docs/FORMATS_EXCEL.md pour les formats.
 *
 *      node outils/caler-periode.cjs periode.json reel.csv|reel.xlsx correspondance.json [--xlsx calage.xlsx] > calage.json
 *          --xlsx calage.xlsx   écrit aussi le classeur (Lisez-moi, Réel, Comparaison, Calage)
 *          --travail sauvegarde.json [vols-dates.csv] planning.csv
 *                               le calage du travail (évolution 11 f) : la période rejouée avec ce planning,
 *                               facteur après facteur ; un facteur des homme-minutes par ligne de services.
 *                               Sans fichier de vols (évolution 30 c) : les vols que la sauvegarde porte ; sans l'un
 *                               ni l'autre, l'outil le dit et s'arrête
 *          --sans-enchainer     coupe la règle d'enchaînement du moteur (évolution 31) dans ce que l'outil rejoue :
 *                               le calage du travail (--travail). La période lue, elle, a été jouée par
 *                               outils/simuler-periode.cjs, avec ou sans la même option
 *
 *  Le calage du travail (--travail) rejoue la période avec les horaires des vols (évolution 41) des options de la
 *  période lue, sinon ceux de la sauvegarde (« ory-horaires-vols-v1 »), sinon les défauts, valeur par valeur ; l'outil
 *  dit sur la sortie d'erreur les deux valeurs jouées et d'où vient chacune.
 *
 *  Une période jouée avec --planning (un rejeu) : la comparaison ajoute les heures supp jour par jour, les
 *  nuits de plonge ouvertes et les lots en retard.
 *
 *  Le JSON : { calage, comparaison, rapport } — `rapport`, le calage de chaque
 *  ligne (moteur/calage-periode.js) : le modèle retenu, ses paramètres, ses
 *  erreurs hors échantillon, le verdict de chaque règle, σ.
 *
 *  ⚠ Le réel, la période et le résultat contiennent des données réelles de
 *  l'unité : ils ne vont jamais dans le dépôt.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const R = require('../moteur/reel.js');
const C = require('../moteur/calage-periode.js');
const T = require('../tableur.js');
// Le classeur compressé (correction 16 c) : le même contenu, bien plus léger.
const Z = require('../classeur-compresse.js');
const EC = require('../echanges-calage.js');
const { lireJson, SANS_ENCHAINER, volsDeLOutil, direHoraires } = require('./simuler-journee.cjs');
const { planningDuFichier } = require('./simuler-periode.cjs');
const J = require('../moteur/journee.js');
const CT = require('../moteur/calage-travail.js');

const USAGE = 'Usage : node outils/caler-periode.cjs periode.json reel.csv|reel.xlsx correspondance.json [--xlsx calage.xlsx] [--travail sauvegarde.json [vols-dates.csv] planning.csv] [--sans-enchainer] > calage.json\n'
  + '  --travail sans fichier de vols : les vols que la sauvegarde porte.';
const MAX_PERIODE = 1024 * 1024 * 1024, MAX_REEL = 50 * 1024 * 1024;

/** La période simulée : le JSON de simuler-periode, dont on garde le bilan. */
function lirePeriode(chemin) {
  const p = lireJson(chemin, 'période', MAX_PERIODE);
  if (!p || !p.periode || p.periode.schema !== 'ory-periode' || !p.bilan || !Array.isArray(p.bilan.joursTravail))
    throw new Error('période : le JSON de node outils/simuler-periode.cjs est attendu.');
  if (!p.bilan.joursTravail.some(w => Object.values(w.services || {}).some(s => 'charge' in s)))
    throw new Error('période : elle n’a pas la charge des services ; relancez node outils/simuler-periode.cjs.');
  return p;
}

/**
 * Le calage du travail : la période rejouée avec le planning, facteur après facteur (moteur/calage-travail.js), avec la
 * sauvegarde, le programme et les options de la période. `sansEnchainer` : la règle d'enchaînement coupée (évolution 31).
 */
async function calerLeTravail(p, travail, controle, correspondance, { sansEnchainer = false } = {}) {
  const sauvegarde = lireJson(travail.sauvegarde, 'sauvegarde', 20 * 1024 * 1024);
  // Les horaires des vols (évolution 41) : ceux de la période lue, sinon ceux de la sauvegarde, sinon les défauts.
  const { options, horaires } = J.horairesDeLaSauvegarde(sauvegarde, p.periode.options || {});
  // Sans fichier de vols (évolution 30 c) : les vols que la sauvegarde porte.
  const { vols } = await volsDeLOutil(sauvegarde, travail.vols);
  // La liste des compagnies (évolution 26) : la sauvegarde et les vols préparés comme dans la page. Sans liste, les mêmes.
  const pret = require('../compagnies.js').preparerSauvegarde(sauvegarde, vols);
  const planning = await planningDuFichier(travail.planning, sauvegarde, options);
  const cale = CT.calerTravail({ unite: J.uniteDeLaSauvegarde(pret.sauvegarde, options), vols: pret.vols, planning, controle, correspondance,
    options: { delaiChargement: J.delaiDe(options), decalage: options.decalage, ...(sansEnchainer ? { enchainer: false } : {}) } });
  // Les horaires joués et d'où vient chacun, hors du JSON : l'outil les dit sur la sortie d'erreur.
  return Object.defineProperty(cale, 'horaires', { value: horaires, enumerable: false });
}

/** Compare la période au réel et cale chaque ligne : rend { calage, comparaison, rapport } ; avec `travail`, le calage du travail
 *  (`sansEnchainer` : rejoué sans la règle d'enchaînement). */
async function calerPeriode(cheminPeriode, cheminReel, cheminCorrespondance, travail = null, { sansEnchainer = false } = {}) {
  const p = lirePeriode(cheminPeriode);
  if (fs.statSync(cheminReel).size > MAX_REEL) throw new Error('réel : fichier trop volumineux (' + MAX_REEL / 1048576 + ' Mo au plus).');
  let reel;
  try { reel = R.lireReel(await T.lireFichier(new File([fs.readFileSync(cheminReel)], path.basename(cheminReel)), MAX_REEL)); }
  catch (e) { throw new Error('réel : ' + e.message); }
  const correspondance = lireJson(cheminCorrespondance, 'correspondance', 1024 * 1024);
  if (!correspondance || typeof correspondance !== 'object' || Array.isArray(correspondance)) throw new Error('correspondance : un objet { bases, lignes } est attendu.');
  // Les décisions (jours et cellules écartés, cellules réintégrées) peuvent accompagner la correspondance, comme la page l'exporte.
  const controle = R.controler(reel, correspondance.decisions);
  // Une période rejouée avec son planning (évolution 11 f) : la comparaison du rejeu.
  const comparaison = R.comparer(p.bilan, controle, correspondance, p.periode.rejeu ? { rejeu: true } : {});
  const travailCale = travail ? await calerLeTravail(p, travail, controle, correspondance, { sansEnchainer }) : null;
  return {
    calage: { schema: 'ory-calage', version: 1, periode: { debut: p.periode.debut, fin: p.periode.fin, sauvegarde: p.periode.sauvegarde || null, vols: p.periode.vols || null },
      reel: path.basename(cheminReel), correspondance: path.basename(cheminCorrespondance) },
    comparaison, rapport: C.caler(comparaison), ...(travailCale ? { travail: travailCale } : {}), _bilan: p.bilan, _reel: controle
  };
}

/** Le classeur : le même que la page écrit (echanges.js). */
function classeurDuCalage(sortie, calculeLe = new Date()) {
  return Z.compresserSync(T.ecrireClasseur(EC.calageVersClasseur({ comparaison: sortie.comparaison, reel: sortie._reel, rapport: sortie.rapport, ...(sortie.travail ? { travail: sortie.travail } : {}) }, {
    periode: sortie.calage.periode, reel: sortie.calage.reel, correspondance: sortie.calage.correspondance, calculeLe })));
}

if (require.main === module) {
  const brut = process.argv.slice(2), fichiers = [];
  let xlsx = null, inconnu = false, travail = null, sansEnchainer = false;
  for (let i = 0; i < brut.length; i++) {
    if (brut[i] === '--xlsx') xlsx = brut[++i] || '';
    else if (brut[i] === '--sans-enchainer') sansEnchainer = true;
    else if (brut[i] === '--travail') {
      // Deux ou trois fichiers : la sauvegarde, le fichier des vols (facultatif, évolution 30 c), le planning.
      const suite = []; while (suite.length < 3 && brut[i + 1] !== undefined && !brut[i + 1].startsWith('--')) suite.push(brut[++i]);
      travail = { suite, rang: fichiers.length };
      if (suite.length < 2) inconnu = true;
    }
    else if (brut[i].startsWith('--')) inconnu = true;
    else fichiers.push(brut[i]);
  }
  // « --travail » a pris trois fichiers, et il en manque un à l'outil : le troisième était le sien ; les vols sont ceux de la sauvegarde.
  if (travail && !inconnu) {
    const { suite, rang } = travail;
    if (suite.length === 3 && fichiers.length === 2) fichiers.splice(rang, 0, suite.pop());
    travail = suite.length === 3 ? { sauvegarde: suite[0], vols: suite[1], planning: suite[2] } : { sauvegarde: suite[0], vols: null, planning: suite[1] };
  }
  if (inconnu || fichiers.length !== 3 || xlsx === '' || (xlsx && !/\.xlsx$/i.test(xlsx))) { console.error(USAGE); process.exit(2); }
  calerPeriode(fichiers[0], fichiers[1], fichiers[2], travail, { sansEnchainer })
    .then(sortie => {
      if (xlsx) fs.writeFileSync(xlsx, classeurDuCalage(sortie));
      // Sans --travail, l'outil ne rejoue rien : la période lue a déjà été jouée, avec ou sans la règle.
      if (sansEnchainer) console.error(travail ? SANS_ENCHAINER : '--sans-enchainer : sans --travail, cet outil ne rejoue rien ; la période lue a été jouée par outils/simuler-periode.cjs, avec ou sans la règle.');
      // Avec --travail, l'outil rejoue la période : les horaires qu'il joue (évolution 41). Sans, il ne joue rien.
      if (sortie.travail) console.error(direHoraires(sortie.travail.horaires, 'période lue'));
      const { _bilan, _reel, ...json } = sortie;
      process.stdout.write(JSON.stringify(json) + '\n');
      const c = sortie.comparaison;
      if (c.rolesSansLigne.length) console.error('Rôles sans ligne (non comptés) : ' + c.rolesSansLigne.join(', ') + '.');
      for (const a of c.anomalies.ecartees) console.error('Écartée : ' + a.date + ', ' + a.role + ' — ' + a.raison + '.');
      for (const a of c.anomalies.signalees) console.error('À vérifier : ' + a.raison + '.');
      // Correction 12 : les jours sans réel de chaque ligne, et ceux retirés du total de l'unité.
      for (const l of c.lignes) if (l.joursSansReel.length) console.error('Sans réel, ' + l.nom + ' : ' + l.joursSansReel.length + ' jour' + (l.joursSansReel.length > 1 ? 's' : '')
        + ' (' + [...new Set(l.joursSansReel.map(j => j.raison))].slice(0, 3).join(' ; ') + (new Set(l.joursSansReel.map(j => j.raison)).size > 3 ? ' ; …' : '') + ').');
      if (c.unite.joursRetires) console.error('Retirés du total de l’unité : ' + c.unite.joursRetires.length + ' jour' + (c.unite.joursRetires.length > 1 ? 's' : '')
        + ' (' + c.unite.joursRetires.slice(0, 5).map(w => w.date + ' : ' + w.lignes.join(', ')).join(' ; ') + (c.unite.joursRetires.length > 5 ? ' ; …' : '') + ').');
      // Évolution 17 : la formule retenue en clair, le statut de la ligne, et sa borne quand la formule n'est que l'effectif mis.
      for (const l of sortie.rapport.lignes) console.error('Calage, ' + l.nom + ' : ' + (l.cale ? l.retenu.nom + (l.raison ? ' (' + l.raison + ')' : '')
        + (l.retenu.formule ? ' — ' + l.retenu.formule : '') + (l.statut ? ' ; ' + l.statut.nom + ' (' + l.lecture + ')' : '')
        + (l.rythmeCharge ? (l.rythmeCharge.rythme === null ? ', ' + l.rythmeCharge.raison : ', besoin au plus ' + String(Math.round(l.rythmeCharge.rythme * 100) / 100).replace('.', ',') + ' × le travail au barème du jour') : '')
        : 'pas de calage, ' + l.raison) + '.');
      for (const l of (sortie.travail || {}).lignes || []) console.error('Travail, ' + l.nom + ' : ' + (l.cale ? '× ' + String(l.facteur).replace('.', ',')
        + (l.accepte ? ', accepté' : ', refusé — ' + Object.values(l.regles).filter(x => !x.ok).map(x => x.raison).join(' ; ')) : 'pas de calage, ' + l.raison) + '.');
      console.error('Comparaison : ' + c.lignes.length + ' ligne' + (c.lignes.length > 1 ? 's' : '') + ', ' + c.jours.length + ' jour' + (c.jours.length > 1 ? 's' : '')
        + ' de travail complets avec du réel.' + (xlsx ? ' Classeur : ' + xlsx + '.' : ''));
    })
    .catch(e => { console.error('Calage non fait : ' + e.message); process.exitCode = 1; });
}

module.exports = { calerPeriode, classeurDuCalage, lirePeriode, calerLeTravail };
