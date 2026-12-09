/* ==========================================================================
 *  TOUT RÉGLAGE SE DÉFAIT (version 1, évolution 37 — PROMPT 45e ; charte, règle 19)
 *
 *  La page « Réglages » règle des choses qui vivent à trois endroits :
 *    - les temps par vol et les règles de poste (reglages.js, commun avec la version 2 : son historique, `bareme`) ;
 *    - les équipes, le matériel, les renforts d'un service à l'autre, les repas spéciaux (ateliers.js : `cases`) ;
 *    - deux choses qui n'avaient pas d'historique : les horaires des vols (le décalage et « Repas prêts … avant le
 *      départ », gardés le temps de la page), et les seuils d'alerte (« ory-seuils-v1 »).
 *  Ce module donne aux deux dernières le même historique que les autres (`Pile`) : chaque geste y est un pas ; « Annuler »
 *  de sa notification, Ctrl+Z et ↶ le défont, ↷ le refait (sim.js range ces piles avec les autres). Et il dit, en moins
 *  de douze mots, ce qu'a changé une saisie que reglages.js ne dit que par « … enregistré(e). » — une routine que
 *  notifications.js tait (`direBareme`) —, ou un horaire des vols (`direHoraires`).
 *
 *  Tout est pur, et se teste en Node (tests/reglages-defaire.test.cjs) ; la pile ne parle à notifications.js que s'il est
 *  là, et le cherche à chaque fois (sim.js l'enveloppe pour suivre l'ordre des gestes).
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Au-delà, le plus ancien pas s'oublie (comme reglages.js). */
  const PAS_GARDES = 60;
  /** « 0,95 » : un nombre à la française, au centième. */
  const fr = x => String(Math.round(x * 100) / 100).replace('.', ',');
  const notif = () => root.OrlyNotif || null;

  /**
   * Un historique : ce qui était en place avant chaque geste (`faits`), et ce qu'un retour en arrière a défait
   * (`refaits`). L'adaptateur :
   *   lire()        — l'état en place (une valeur que JSON sait écrire) ;
   *   ecrire(etat)  — remettre un état : la page le montre, le calcul le reprend ;
   *   apres(refaire) — facultatif : dire qu'un pas est défait (ou refait), comme les autres historiques.
   * `nom` : le nom que notifications.js lui connaît (« Annuler » d'une notification défait le pas de son geste).
   */
  class Pile {
    constructor(nom, a) {
      this.nom = nom; this.a = a;
      this.faits = []; this.refaits = [];
      this.version = 0;
      const N = notif();
      if (N) N.inscrire(nom, { version: () => this.version, defaire: () => this.jouer(false) });
    }

    /** Un geste vient de se faire : `avant`, l'état qu'il a remplacé. Rien n'a changé : aucun pas. */
    pas(avant) {
      if (JSON.stringify(avant) === JSON.stringify(this.a.lire())) return false;
      this.faits.push(avant); if (this.faits.length > PAS_GARDES) this.faits.shift();
      this.refaits = [];
      this.version++;
      const N = notif(); if (N) N.marquer(this.nom);
      return true;
    }

    /** Défaire le dernier pas (ou, `refaire`, refaire le dernier défait). Rien à jouer : faux. */
    jouer(refaire) {
      const source = refaire ? this.refaits : this.faits, cible = refaire ? this.faits : this.refaits;
      if (!source.length) return false;
      cible.push(this.a.lire());
      const etat = source.pop();
      this.version++;
      const N = notif(); if (N) N.bouger();
      this.a.ecrire(etat);
      if (this.a.apres) this.a.apres(!!refaire);
      return true;
    }
  }

  /**
   * Ce qu'a changé une saisie de reglages.js qu'il ne dit que par « … enregistré(e). » : le rythme, la présence, une
   * pause. `avant`, `apres` : ses états (`etat`). Autre chose, ou rien : null (la page ne dit rien de plus qu'avant).
   */
  function direBareme(avant, apres) {
    if (!avant || !apres) return null;
    if (avant.rendement !== apres.rendement && Number.isFinite(apres.rendement)) return 'Rythme de travail : ' + fr(apres.rendement) + '.';
    const ra = avant.regime || {}, rb = apres.regime || {};
    if (ra.presence !== rb.presence && Number.isFinite(rb.presence)) return 'Temps de présence d’une équipe : ' + rb.presence + ' min.';
    const sa = ra.seuils || [], sb = rb.seuils || [];
    if (sa.length !== sb.length) return null;
    for (let i = 0; i < sb.length; i++) {
      const x = sa[i] || {}, y = sb[i] || {};
      if (x.apres !== y.apres || x.duree !== y.duree) return 'Pause ' + (i + 1) + ' : ' + y.duree + ' min, après ' + y.apres + ' min de travail.';
    }
    return null;
  }

  /** Ce qu'a changé un geste sur les horaires des vols (`{ shift, loadDelay }`, avant et après). */
  function direHoraires(avant, apres) {
    if (!apres) return '';
    if (!avant || avant.loadDelay !== apres.loadDelay) return 'Repas prêts ' + apres.loadDelay + ' min avant le départ.';
    return apres.shift ? 'Tous les vols décalés de ' + (apres.shift > 0 ? '+' : '') + apres.shift + ' min.' : 'Vols à leur heure, sans décalage.';
  }

  const api = { PAS_GARDES, Pile, direBareme, direHoraires };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyReglagesDefaire = api;
})(typeof window !== 'undefined' ? window : globalThis);
