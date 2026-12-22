/* ==========================================================================
 *  PLUSIEURS ONGLETS NE S'ÉCRASENT PLUS (banc d'essai, correction 14)
 *
 *  Chaque onglet garde ses données en mémoire et réécrit tout l'enregistrement
 *  à chaque modification (ateliers.js enregistrer(), flow-center.js save()…).
 *  Un onglet resté ouvert sur un état ancien écrasait, à sa première action,
 *  ce qu'un autre onglet venait d'enregistrer, ou une sauvegarde restaurée
 *  ailleurs ; « Tout sauvegarder » exportait ensuite cet état ancien.
 *
 *  Les données du site (les clés « ory-… » et « orly-… », hors préférences
 *  d'affichage et hors tiroir de la version 2) portent un numéro de révision,
 *  augmenté à chaque écriture. Un onglet n'écrit que si la révision
 *  enregistrée est celle qu'il a lue ; sinon il n'écrit rien et le dit, par un
 *  bandeau qui ne se ferme pas. Quand un autre onglet écrit (l'événement
 *  `storage`), le même bandeau paraît tout de suite.
 *
 *  L'événement seul ne prouve rien (évolution 53) : le navigateur l'envoie
 *  aussi au document rechargé, pour ce que le document d'avant, dans le même
 *  onglet, a écrit juste avant de recharger (une restauration, une remise à
 *  zéro). C'est la révision enregistrée qui tranche : si elle n'est plus celle
 *  que l'onglet a lue, un autre onglet a écrit.
 *
 *  Ce script, chargé AVANT tous les autres, met un garde à la place de
 *  `localStorage` : le reste du code lit et écrit comme d'habitude, sans rien
 *  savoir (comme le tiroir de la version 2, v2/stockage-v2.js). Avec un seul
 *  onglet, les données écrites sont celles d'avant, à l'octet près ; seule
 *  s'ajoute la clé de la révision.
 * ==========================================================================*/
(function (root) {
  'use strict';

  var REVISION = 'ory-revision';
  var DU_SITE = /^(ory|orly)-/, TIROIR_V2 = 'ory-v2:';
  // Les préférences d'affichage (la dernière page ouverte, le service choisi,
  // le sens des diagrammes, le thème…) et le témoin de démarrage, que chaque
  // onglet pose en s'ouvrant : propres à chaque onglet, pas des données.
  var PREFERENCES = /^(ory-menu-pages(-vues)?|ory-service-ouvert|ory-graphes-sens|ory-demarrage-en-cours|ory-ui-.*)$/;
  var TEXTE = 'Les données ont changé dans un autre onglet. Vos dernières modifications ici ne sont pas enregistrées.';
  // Une donnée changée ailleurs, la révision encore la même : la révision suit dans la même série d'événements. Si elle
  // n'est pas venue après ce délai (un stockage plein, dans l'autre onglet), la donnée seule avertit (évolution 53).
  var ATTENTE_REVISION = 1000;

  /** Une clé des données du site, gardée par la révision. */
  function estDonnee(k) {
    return typeof k === 'string' && DU_SITE.test(k) && k.indexOf(TIROIR_V2) !== 0 && !PREFERENCES.test(k) && k !== REVISION;
  }
  /** L'événement `storage` d'un autre onglet nous concerne : une donnée, la révision, ou tout effacé (clé nulle). */
  function concerne(k) { return k === null || k === REVISION || estDonnee(k); }

  /**
   * Le garde d'un onglet sur le stockage `vrai`. Il lit la révision une fois,
   * à l'ouverture de l'onglet ; `surRetard` est appelé à chaque écriture
   * refusée et au signal d'un autre onglet ; `surEcriture(clé, avant, après)`
   * après chaque donnée vraiment écrite ou retirée (correction 24 b).
   * `attendre(f, ms)` et `oublier(t)` : la minuterie d'`entendre` (par défaut
   * setTimeout et clearTimeout).
   * @returns {{stockage:Storage, enRetard:()=>boolean, signaler:()=>void, entendre:(k:string|null)=>void, revision:()=>string|null}}
   */
  function creerGarde(vrai, o) {
    var lue = vrai.getItem(REVISION), retard = false, surRetard = (o && o.surRetard) || function () {};
    var surEcriture = (o && o.surEcriture) || function () {};
    var attendre = (o && o.attendre) || function (f, ms) { return setTimeout(f, ms); };
    var oublier = (o && o.oublier) || function (t) { clearTimeout(t); };
    var donneeSeule = null;
    // Tout effacer ôte la révision : la suivante repart au-dessus de la dernière connue, jamais d'un numéro déjà lu ailleurs.
    var plancher = 0;
    function signaler() { retard = true; surRetard(); }
    /** En retard : un autre onglet a écrit depuis notre lecture (son événement, ou la révision enregistrée, relue ici). */
    function enRetard() {
      if (!retard && vrai.getItem(REVISION) !== lue) signaler();
      return retard;
    }
    function sansAttente() { if (donneeSeule !== null) { oublier(donneeSeule); donneeSeule = null; } }
    /**
     * L'événement `storage` d'une clé `k` qui nous concerne (une donnée, la révision, ou tout effacé : clé nulle), venu
     * d'un autre document du site (évolution 53). Le retard se lit à la révision enregistrée, pas à l'événement : le
     * navigateur envoie aussi au document rechargé les événements de ce que le document d'avant, dans le même onglet, a
     * écrit avant de recharger ; la révision enregistrée est alors celle que ce document a lue. Une donnée, la révision
     * encore la même : la révision qui la suit tranche ; sans elle, après ATTENTE_REVISION, la donnée seule avertit.
     */
    function entendre(k) {
      if (enRetard() || !estDonnee(k)) { sansAttente(); return; }
      if (donneeSeule === null) donneeSeule = attendre(function () { donneeSeule = null; if (!enRetard()) signaler(); }, ATTENTE_REVISION);
    }
    /** Écrire est permis tant que personne n'a écrit depuis notre lecture. */
    function permis() {
      if (enRetard()) { surRetard(); return false; }
      return true;
    }
    /** Après une écriture : la révision suivante. Si elle ne s'écrit pas (stockage plein), l'événement de la donnée avertit les autres onglets. */
    function suivante() {
      var r = String(Math.max(parseInt(lue, 10) || 0, plancher) + 1);
      try { vrai.setItem(REVISION, r); lue = r; } catch (e) { /* plein : la révision reste celle lue, et enregistrée */ }
    }
    var garde = {
      getItem: function (k) { return vrai.getItem(k); },
      key: function (i) { return vrai.key(i); },
      setItem: function (k, v) {
        if (!estDonnee(k)) return vrai.setItem(k, v);
        var avant = vrai.getItem(k);
        if (!permis() || avant === String(v)) return undefined;
        vrai.setItem(k, v); suivante(); surEcriture(k, avant, String(v)); return undefined;
      },
      removeItem: function (k) {
        if (!estDonnee(k)) return vrai.removeItem(k);
        var avant = vrai.getItem(k);
        if (!permis() || avant === null) return undefined;
        vrai.removeItem(k); suivante(); surEcriture(k, avant, null); return undefined;
      },
      clear: function () {
        if (!permis()) return;
        plancher = Math.max(plancher, parseInt(lue, 10) || 0);
        vrai.clear(); lue = vrai.getItem(REVISION);
      }
    };
    Object.defineProperty(garde, 'length', { get: function () { return vrai.length; } });
    return { stockage: garde, enRetard: enRetard, signaler: signaler, entendre: entendre, revision: function () { return lue; } };
  }

  /** Le bandeau, en tête de page, sur la rangée des bandeaux (avec celui d'un démarrage incomplet) ; il ne se ferme pas : seul « Recharger » l'ôte. */
  function montrerBandeau(doc) {
    if (!doc || doc.querySelector('.donnees-changees')) return;
    if (!doc.body) { doc.addEventListener('DOMContentLoaded', function () { montrerBandeau(doc); }); return; }
    var b = doc.createElement('div'), p = doc.createElement('p'), bouton = doc.createElement('button');
    b.className = 'donnees-changees'; b.setAttribute('role', 'alert');
    p.textContent = TEXTE;
    bouton.type = 'button'; bouton.className = 'btn btn-sm'; bouton.textContent = 'Recharger';
    bouton.addEventListener('click', function () { doc.defaultView.location.reload(); });
    b.appendChild(p); b.appendChild(bouton);
    bandeaux(doc).prepend(b);
  }
  /** La rangée des bandeaux, en tête de page (sim.js y range aussi celui d'un démarrage incomplet). */
  function bandeaux(doc) {
    var r = doc.querySelector('body > .bandeaux');
    if (!r) { r = doc.createElement('div'); r.className = 'bandeaux'; doc.body.prepend(r); }
    return r;
  }

  /** Dans la page : le garde à la place de `localStorage`, et l'écoute des autres onglets. Faute de pouvoir le poser, la page fait comme avant. */
  function installer(win) {
    var vrai;
    // Avant de prendre le stockage (correction 22) : un document qui le touche trop tôt, avant que le navigateur ait fini
    // de l'installer, peut en être détaché — il s'ouvrirait vide et n'enregistrerait rien. Lire document.cookie attend
    // la réponse du navigateur par la voie du document ; elle ne lit ni n'écrit aucune donnée. (theme-tot.js, en tête de
    // page, l'a déjà fait : ce garde ne dépend pas de lui.)
    try { void win.document.cookie; } catch (e) { /* un document sans témoins : rien à attendre */ }
    try { vrai = win.localStorage; if (!vrai) return null; } catch (e) { return null; } // stockage indisponible : le site fait déjà sans
    var g = creerGarde(vrai, { surRetard: function () { montrerBandeau(win.document); },
      surEcriture: function (k, avant, apres) { ecoutes.forEach(function (f) { f(k, avant, apres); }); } });
    try { Object.defineProperty(win, 'localStorage', { value: g.stockage, configurable: true }); } catch (e) { return null; }
    if (win.localStorage !== g.stockage) return null;
    win.addEventListener('storage', function (e) {
      if (e.storageArea && e.storageArea !== vrai) return;
      if (concerne(e.key)) g.entendre(e.key);
    });
    // Un onglet qui revient (du cache de navigation, d'un onglet en veille) n'a pas reçu les événements : il relit la révision.
    win.addEventListener('pageshow', function () { g.enRetard(); });
    win.document.addEventListener('visibilitychange', function () { if (!win.document.hidden) g.enRetard(); });
    return g;
  }

  var api = { REVISION: REVISION, TEXTE: TEXTE, ATTENTE_REVISION: ATTENTE_REVISION, estDonnee: estDonnee, concerne: concerne, creerGarde: creerGarde };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  // Qui veut savoir qu'une donnée vient d'être écrite (l'état de sauvegarde, correction 24 b).
  var ecoutes = [];
  var g = installer(root);
  root.OrlyStockage = {
    /** Appeler `f(clé, avant, après)` après chaque donnée vraiment écrite ou retirée par cet onglet. */
    surEcriture: function (f) { if (typeof f === 'function') ecoutes.push(f); },
    /** Un autre onglet a écrit depuis l'ouverture de celui-ci (la révision enregistrée relue) : il n'écrit plus rien. */
    enRetard: function () { return !!g && g.enRetard(); },
    installe: !!g,
    /** Une clé est-elle une donnée du site (pas une préférence d'affichage, ni la révision) ? Évolution 55 (c). */
    estDonnee: estDonnee,
    bandeaux: function () { return bandeaux(root.document); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
