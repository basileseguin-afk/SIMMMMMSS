#!/usr/bin/env node
/* ==========================================================================
 *  JOUER UNE PÉRIODE HORS DU NAVIGATEUR (évolution 10 du banc d'essai)
 *
 *  Un programme de vols daté (colonne `date`), joué jour après jour avec le
 *  moteur de la v1 : le fichier « Sauvegarde › Tout sauvegarder », le
 *  programme, et les mêmes options que outils/simuler-journee.cjs. Ce qui
 *  reste le soir passe au lendemain (le sale, le propre ; en « J+1 », les
 *  départs de la veille). Le calcul est celui de la page (moteur/periode.js).
 *  Voir docs/BANC_ESSAI.md, § 9.
 *
 *      node outils/simuler-periode.cjs sauvegarde.json [vols-dates.csv|vols-dates.xlsx] [options.json] > periode.json
 *          sans fichier de vols (évolution 30 c) : les vols que la sauvegarde porte (« Fichiers », l'export complet) ;
 *          avec un fichier, c'est lui qui compte, comme avant ; sans l'un ni l'autre, l'outil le dit et s'arrête
 *          --sans-detail      sans le résultat complet de chaque journée (un fichier léger)
 *          --xlsx periode.xlsx  écrit aussi le classeur de la période, celui de « Exporter les résultats »
 *          --planning planning.csv|planning.xlsx  un rejeu à effectif imposé (évolution 11 f) : chaque jour qui a
 *                             des lignes de planning se joue avec ses équipes, leurs horaires et leurs personnes
 *          --sans-enchainer   coupe la règle d'enchaînement du moteur (évolution 31) : la période d'avant la règle,
 *                             pour les tests et les mesures ; la sortie ne le note pas. Une journée de cette période
 *                             se rejoue seule avec la même option de outils/simuler-journee.cjs
 *
 *  Le résultat : { periode, bilan, journees: [{ date, departs, retours, options, resultat, indicateursCharge }] } ;
 *  le bilan porte les indicateurs de charge (évolution 12), le classeur leurs feuilles « Charge » et « Créneaux ».
 *  `options` d'une journée : celles qui la font rejouer seule par
 *  outils/simuler-journee.cjs, au champ près (le banc s'en sert pour vérifier) ;
 *  une journée rejouée avec son planning n'en a pas (`rejeu: true`).
 *  Les horaires des vols (évolution 41) : ceux d'options.json, sinon ceux de
 *  la sauvegarde (« ory-horaires-vols-v1 »), sinon les défauts, valeur par
 *  valeur ; `periode.options` porte ceux qui viennent de la sauvegarde, et
 *  l'outil dit sur la sortie d'erreur les deux valeurs jouées et leur source.
 *  ⚠ Une sauvegarde contient le plan réel de l'unité : elle ne va jamais dans
 *  le dépôt (`.gitignore` refuse `ory-sauvegarde*.json`), le résultat non plus.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('../moteur/journee.js');
const CO = require('../compagnies.js');
const PE = require('../moteur/periode.js');
const T = require('../tableur.js');
// Le classeur compressé (correction 16 c) : le même contenu, bien plus léger.
const Z = require('../classeur-compresse.js');
// Le classeur de la période dit les mots de la version 1 (évolution 19 a) : la copie du module commun, la même que la page.
const E = require('../mots/echanges.js');
const EC = require('../echanges-charge.js');
const ECal = require('../echanges-calage.js');
const { lireJson, SANS_ENCHAINER, fichiersDeLOutil, volsDeLOutil, direHoraires } = require('./simuler-journee.cjs');
const R = require('../moteur/reel.js');
const C = require('../moteur/calage-periode.js');
const PL = require('../moteur/planning.js');

const USAGE = 'Usage : node outils/simuler-periode.cjs sauvegarde.json [vols-dates.csv|vols-dates.xlsx] [options.json] [--sans-detail] [--sans-enchainer] [--xlsx periode.xlsx] [--planning planning.csv] > periode.json\n'
  + '  Sans fichier de vols : les vols que la sauvegarde porte.';

/**
 * Le planning d'un fichier (CSV, ou la feuille « Planning » d'un classeur), lu contre l'unité de la sauvegarde :
 * ses services (identifiants et noms) et ses équipes.
 */
async function planningDuFichier(chemin, sauvegarde, options) {
  const u = J.uniteDeLaSauvegarde(sauvegarde, options || {});
  const noms = J.argumentsDeLUnite(u, [], { delaiChargement: J.delaiDe(options || {}) }).noms;
  try {
    if (fs.statSync(chemin).size > 50 * 1024 * 1024) throw new Error('fichier trop volumineux (50 Mo au plus).');
    const octets = fs.readFileSync(chemin);
    const contenu = /\.xlsx$/i.test(chemin) ? await T.lireClasseur(new Uint8Array(octets)) : octets.toString('utf8');
    return PL.lireFichier(path.basename(chemin), contenu, { services: Object.entries(noms).map(([id, nom]) => ({ id, nom })), ateliers: u.etat.ateliers || [] });
  } catch (e) { throw new Error('planning : ' + e.message); }
}

/** Joue la période : rend { periode, bilan, journees } (sans les journées avec `detail: false`) ; avec un planning, un rejeu.
 *  `sansEnchainer` : la règle d'enchaînement du moteur coupée (évolution 31). Sans `cheminVols` : les vols que la
 *  sauvegarde porte (évolution 30 c). */
async function simulerPeriode(cheminSauvegarde, cheminVols, cheminOptions, { detail = true, planning: cheminPlanning = null, sansEnchainer = false } = {}) {
  const sauvegarde = lireJson(cheminSauvegarde, 'sauvegarde', 20 * 1024 * 1024);
  const donnees = cheminOptions ? lireJson(cheminOptions, 'options', 1024 * 1024) : {};
  if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) throw new Error('options : un objet JSON est attendu.');
  // Les horaires des vols (évolution 41) : ceux d'options.json, sinon ceux de la sauvegarde, sinon les défauts. Les options
  // de la période et de chaque journée portent ceux de la sauvegarde : une journée se rejoue seule avec les mêmes.
  const { options, horaires } = J.horairesDeLaSauvegarde(sauvegarde, donnees);
  const lus = await volsDeLOutil(sauvegarde, cheminVols);
  let vols = lus.vols;
  if (!PE.estDate(vols)) throw new Error('vols : le programme n’est pas daté (colonne date, docs/FORMATS_EXCEL.md) ; une seule journée : node outils/simuler-journee.cjs.');
  // La liste des compagnies (évolution 26) : la sauvegarde et les vols préparés comme dans la page. Sans liste, les mêmes.
  const pret = CO.preparerSauvegarde(sauvegarde, vols);
  vols = pret.vols;
  const planning = cheminPlanning ? await planningDuFichier(cheminPlanning, sauvegarde, options) : null;
  const p = PE.depuisSauvegarde(pret.sauvegarde, vols, options, { detail, ...(planning ? { planning } : {}), ...(sansEnchainer ? { enchainer: false } : {}) });
  // Une politique d'effectif dans la sauvegarde (banc d'essai, évolution 11 d) : le prévu calé de chaque jour, même sans réel.
  const prevu = prevuDeLaSauvegarde(sauvegarde, p.bilan);
  // Les horaires joués et d'où vient chacun (évolution 41), hors du JSON : l'outil les dit sur la sortie d'erreur.
  return Object.defineProperty(Object.defineProperty({
    periode: { ...p.periode, sauvegarde: path.basename(cheminSauvegarde), vols: lus.nom, options,
      ...(cheminPlanning ? { planning: path.basename(cheminPlanning) } : {}) },
    bilan: p.bilan, ...(prevu ? { prevuCale: prevu } : {}),
    // Une journée rejouée avec son planning (évolution 11 f) n'a pas d'`options` : simuler-journee ne rejoue pas un planning.
    ...(detail ? { journees: p.journees.map(j => ({ date: j.date, departs: j.departs, retours: j.retours,
      ...(planning && planning.jours[j.date] ? { rejeu: true } : { options: PE.optionsDeRejeu(options, j.entree) }), resultat: j.resultat,
      // Les indicateurs de charge de la journée de vols (évolution 12) : ses équipes, les créneaux de ses services par jour de travail.
      ...(j.extrait && j.extrait.indicateursCharge ? { indicateursCharge: j.extrait.indicateursCharge } : {}) })) } : {}),
    // Pour l'export Excel de la période (le même que celui de la page) : les extraits, hors du JSON.
    _journees: p.journees, _vols: vols
  }, 'horaires', { value: horaires, enumerable: false }), 'delaisCompagnies', { value: delaisDeLaSauvegarde(pret.sauvegarde), enumerable: false });
}

/** Les délais propres des compagnies de la sauvegarde (évolution 52 b), lus comme la page les lit ; aucun : {}. */
function delaisDeLaSauvegarde(sauvegarde) {
  const etat = sauvegarde && sauvegarde.contenu && sauvegarde.contenu['ory-ateliers-v1'];
  return CO.lireDelais(etat && typeof etat === 'object' ? etat.delaisCompagnies : undefined);
}

/** Le prévu calé de la période, si la sauvegarde a une politique d'effectif (« ory-calage-v1 ») ; sinon null. */
function prevuDeLaSauvegarde(sauvegarde, bilan) {
  const part = sauvegarde && sauvegarde.contenu && sauvegarde.contenu['ory-calage-v1'];
  // Sans politique, la partie du calage ne compte pas ici : l'outil rend ce qu'il rendait.
  if (!part || typeof part !== 'object' || part.politique === undefined || part.politique === null) return null;
  let r;
  try { r = R.validerReglages(part); } catch (e) { throw new Error('sauvegarde, calage sur le réel — ' + e.message); }
  return r.politique ? C.prevuDesJours(r.politique, r.correspondance, bilan.joursTravail, R.simuleDe) : null;
}

/** Le classeur de la période : le même que la page écrit (echanges.js, et ses feuilles de charge : echanges-charge.js), pour les mêmes réglages. */
function classeurDeLaPeriode(sortie, calculeLe = new Date()) {
  const { delaiChargement, decalage, ...autres } = sortie.periode.options || {};
  const p = { periode: sortie.periode, bilan: sortie.bilan, journees: sortie._journees };
  const classeur = E.periodeVersClasseur(p, {
    sauvegarde: sortie.periode.sauvegarde, vols: sortie.periode.vols, calculeLe, ...(sortie.prevuCale ? { prevu: sortie.prevuCale } : {}),
    // Le délai propre d'une compagnie (évolution 52 b) se lit dans le Lisez-moi, avec les autres options, comme la page l'écrit.
    reglages: { delaiChargement: J.delaiDe(sortie.periode.options || {}), decalage: +decalage || 0, ...autres,
      ...(sortie.delaisCompagnies && Object.keys(sortie.delaisCompagnies).length ? { delaisCompagnies: sortie.delaisCompagnies } : {}) } });
  // Avec un prévu calé : d'où vient le σ de la bande du total (correction 16), dans le Lisez-moi ; le statut de chaque
  // ligne et son besoin « au plus », deux colonnes de plus dans la feuille Période (évolution 17 c).
  return Z.compresserSync(T.ecrireClasseur(EC.avecCharge(sortie.prevuCale ? ECal.avecPrevuCale(classeur, sortie.prevuCale) : classeur, p)));
}

/** Le JSON, écrit morceau par morceau : une période de deux mois tient en mémoire, pas forcément en une seule chaîne. */
function ecrireJson(sortie, flux) {
  const { _journees, _vols, journees, ...tete } = sortie;
  flux.write('{' + Object.entries(tete).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(','));
  if (journees) {
    flux.write(',"journees":[');
    journees.forEach((j, i) => flux.write((i ? ',' : '') + JSON.stringify(j)));
    flux.write(']');
  }
  flux.write('}\n');
}

if (require.main === module) {
  const brut = process.argv.slice(2), drapeaux = [], fichiers = [];
  let xlsx = null, planning = null;
  for (let i = 0; i < brut.length; i++) {
    if (brut[i] === '--xlsx') { xlsx = brut[++i] || ''; drapeaux.push('--xlsx'); }
    else if (brut[i] === '--planning') { planning = brut[++i] || ''; drapeaux.push('--planning'); }
    else (brut[i].startsWith('--') ? drapeaux : fichiers).push(brut[i]);
  }
  const inconnus = drapeaux.filter(d => d !== '--sans-detail' && d !== '--xlsx' && d !== '--planning' && d !== '--sans-enchainer');
  const sansEnchainer = drapeaux.includes('--sans-enchainer');
  if (inconnus.length || fichiers.length < 1 || fichiers.length > 3 || xlsx === '' || (xlsx && !/\.xlsx$/i.test(xlsx)) || planning === '') { console.error(USAGE); process.exit(2); }
  const debut = Date.now();
  const f = fichiersDeLOutil(fichiers);
  simulerPeriode(f.sauvegarde, f.vols, f.options, { detail: !drapeaux.includes('--sans-detail'), planning, sansEnchainer })
    .then(sortie => {
      if (xlsx) fs.writeFileSync(xlsx, classeurDeLaPeriode(sortie));
      ecrireJson(sortie, process.stdout);
      console.error(direHoraires(sortie.horaires));
      if (xlsx) console.error('Classeur de la période : ' + xlsx + '.');
      if (sansEnchainer) console.error(SANS_ENCHAINER);
      const p = sortie.periode;
      if (p.rejeu) console.error('Rejeu à effectif imposé : ' + p.rejeu.joursAvecPlanning + ' jour' + (p.rejeu.joursAvecPlanning > 1 ? 's' : '') + ' de vols avec leur planning (' + p.planning + ').');
      for (const d of p.joursSansVol) console.error('Aucun vol le ' + PE.dateLongue(d) + ' : jour sans vol ou oubli ?');
      console.error('Période jouée : ' + p.jours + (p.jours > 1 ? ' journées' : ' journée') + ' de vols, du ' + PE.dateLongue(p.debut) + ' au ' + PE.dateLongue(p.fin)
        + ' (' + p.joursIncomplets.length + ' jour' + (p.joursIncomplets.length > 1 ? 's' : '') + ' de travail incomplet' + (p.joursIncomplets.length > 1 ? 's' : '') + '), en ' + ((Date.now() - debut) / 1000).toFixed(1) + ' s.');
    })
    .catch(e => { console.error('Période non jouée : ' + e.message); process.exitCode = 1; });
}

module.exports = { simulerPeriode, ecrireJson, classeurDeLaPeriode, planningDuFichier };
