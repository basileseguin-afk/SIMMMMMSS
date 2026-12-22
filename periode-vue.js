/* ==========================================================================
 *  LA PÉRIODE DANS LA PAGE (banc d'essai de la version 1, évolution 10 —
 *  docs/BANC_ESSAI.md, § 9)
 *  ------------------------------------------------------------------------
 *  Avec un programme de vols daté :
 *    — le bandeau, en tête de chaque page : la journée de vols affichée, et
 *      « Simuler la période », qui avance jour par jour sans figer la page
 *      (« journée 12 sur 61 », Annuler) ;
 *    — la page Résultats › Période : le tableau jour de travail × service,
 *      les totaux et moyennes par mois et sur la période, les jours
 *      incomplets marqués ; un clic sur un jour ouvre sa journée de vols ; le
 *      détail par équipe et par compagnie se déplie. Évolution 29 (d) : rien ne
 *      se déplie plus ; un clic sur un jour (ou Entrée) ouvre, à côté du
 *      tableau, son détail par équipe et par compagnie et le lien vers sa
 *      journée de vols ; « ? » dit comment lire la page (comment les jours
 *      sont comptés, les jours incomplets, la mesure). Évolution 32 (seconde
 *      moitié) : « Réel et calage » quitte la page pour la page « Calage » ;
 *      sous le résumé, une ligne nomme le calage utilisé (ou aucun) et y
 *      mène ; la courbe montre le réel des mois passés. Évolution 15 (d) : la
 *      colonne « Unité » (le total des services, chaque jour), la courbe de
 *      l'unité au-dessus du tableau (et le réel s'il est importé), la première
 *      colonne qui reste quand le tableau défile, les personnes en moyenne par
 *      jour seulement, les jours complets comptés d'abord ; une durée s'écrit
 *      « 45 min » ou « 2 h 05 », des heures de travail en heures entières.
 *  Évolution 39 : la page est refaite (le chef de projet en a validé la maquette) ; elle répond, dans l'ordre :
 *  combien de personnes, quel jour, où ça coince, ce que le calage change. Sa phrase dit la période (« Mars 2031 :
 *  31 journées de vols, du 01/03 au 31/03. ») ; l'état en peu de mots, et à droite le calage utilisé, « Relancer la
 *  période », l'export et « ? » ; quatre vues, à la manière de « Liste · Étapes », dont le choix vaut pour la visite.
 *  Ce que la page lit : periode-lecture.js ; le HTML des vues : periode-vues.js ; les graphiques : periode-graphiques.js.
 *  La période ne se recalcule pas à chaque frappe : un réglage ou des vols
 *  modifiés la marquent « à relancer ». Tant qu'elle est à jour, la journée
 *  affichée part de ce que la veille lui laisse dans la période (son sale, son
 *  stock propre, ses départs en « J+1 ») ; sinon, du sale de la veille saisi.
 *  Sans programme daté, rien de tout cela ne se montre.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const PE = () => (enNode ? require('./moteur/periode.js') : root.OrlyPeriode);
  const P = () => (enNode ? require('./moteur/production.js') : root.MoteurProduction);
  const PL = () => (enNode ? require('./periode-lecture.js') : root.OrlyPeriodeLecture);
  const PG = () => (enNode ? require('./periode-graphiques.js') : root.OrlyPeriodeGraphiques);
  const PVS = () => (enNode ? require('./periode-vues.js') : root.OrlyPeriodeVues);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const jourDeSemaine = d => JOURS[new Date(d + 'T12:00:00Z').getUTCDay()];
  const nomDuMois = m => MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  /** 1 234,5 : un nombre à la française, `k` décimales au plus. */
  /** Redessiner une boîte seulement si son contenu change, en gardant le focus clavier sur le même geste. */
  const dessins = new WeakMap();
  function dessiner(box, html) {
    if (dessins.get(box) === html) return false;
    const a = document.activeElement, dedans = a && box.contains(a) && a !== box;
    const cle = !dedans ? null : a.id ? '#' + a.id : a.dataset.pv ? '[data-pv="' + a.dataset.pv + '"]' + (a.dataset.date ? '[data-date="' + a.dataset.date + '"]' : '') : null;
    box.innerHTML = html; dessins.set(box, html);
    const n = cle && box.querySelector(cle);
    if (n) n.focus();
    return true;
  }
  // « + 0 » : un −0 (une moyenne négative arrondie) s'écrit 0.
  const nombre = (x, k = 1) => (x == null || !Number.isFinite(x) ? '—'
    : (Math.round(x * 10 ** k) / 10 ** k + 0).toLocaleString('fr-FR', { maximumFractionDigits: k }));
  /** Une durée (évolution 15 d) : « 45 min » sous une heure, « 2 h 05 » au-delà ; un total d'heures de travail en heures entières. */
  const duree = x => (x == null || !Number.isFinite(x) ? '—' : P().dureeLisible(x));
  // Moins d'une demi-heure de travail ne s'écrit pas « 0 h » : « < 1 h ».
  const heuresEntieres = x => (x == null || !Number.isFinite(x) ? '—' : x > 0 && x < 30 ? '< 1 h' : nombre(x / 60, 0) + ' h');

  /** Les mesures du tableau : ce qu'une case montre, et comment l'écrire. */
  // `personnes` (évolution 15 d) : une mesure en personnes ; ses lignes de cumul ne donnent que la moyenne par jour
  // (des personnes de jours différents ne s'additionnent pas). `reel` : une mesure qui se compare au réel en ETP par jour
  // (évolution 32 : les heures des mois passés) ; la courbe y montre le réel — pas sur un surplus d'arrondi ni sur un pic de 15 min.
  const MESURES = [
    { id: 'personnes', nom: 'Personnes', ecrire: x => nombre(x, 0), personnes: true },
    { id: 'besoin', nom: 'Besoin exact (pers.)', ecrire: x => nombre(x, 1), personnes: true },
    // L'arrondi au service (banc d'essai, évolution 11 a).
    { id: 'charge', nom: 'Charge (ETP)', ecrire: x => nombre(x, 2), personnes: true },
    { id: 'personnesService', nom: 'Personnes du service (⌈charge⌉)', ecrire: x => nombre(x, 0), personnes: true },
    { id: 'surplusArrondi', nom: 'Surplus d’arrondi (pers.)', ecrire: x => nombre(x, 0), personnes: true },
    { id: 'heuresSup', nom: 'Heures sup (heures × personnes)', ecrire: duree },
    { id: 'commandesEnRetard', nom: 'Commandes en retard', ecrire: x => nombre(x, 0) },
    { id: 'retardMax', nom: 'Retard max', ecrire: duree },
    { id: 'hommeMinutes', nom: 'Homme-heures', ecrire: heuresEntieres },
    // Les vacations longues (banc d'essai, évolution 11 e) : seulement quand la période en a.
    { id: 'heuresSupOffice', nom: 'Heures sup d’office (heures × personnes)', ecrire: duree, office: true },
    { id: 'heuresSupOfficeEncadrement', nom: 'Heures sup d’office de l’encadrement (heures × personnes)', ecrire: duree, office: true },
    // Les indicateurs de charge (banc d'essai, évolution 12 c) : par jour de travail et par service ; dans la colonne
    // « Unité » (évolution 15 d), tous les services réunis (moteur/periode.js, chargeDeLUnite).
    // Un jour s'ouvre alors dans la page Planning, où est sa vue « Charge ».
    { id: 'picAuTravail', nom: 'Pic au travail (pers.)', ecrire: x => nombre(x, 1), page: 'at-planning', personnes: true,
      jour: k => (k.picAuTravail ? k.picAuTravail.personnes : null), cumul: (k, moyenne) => (moyenne ? k.picAuTravailMoyen : k.picAuTravail ? k.picAuTravail.personnes : null),
      unite: (k, moyenne) => (moyenne ? k.picAuTravailMoyen : k.picAuTravail ? k.picAuTravail.personnes : null),
      note: 'Pic au travail : le plus haut créneau de 15 min du jour ; en moyenne, la moyenne des pics des jours complets ; dans la rangée « Unité », tous les services réunis, créneau par créneau.' },
    { id: 'occupation', nom: 'Occupation (%)', ecrire: x => nombre(x * 100, 0) + ' %', page: 'at-planning',
      jour: k => k.occupation, cumul: k => k.occupation, unite: k => k.occupation,
      note: 'Occupation : minutes au travail ÷ minutes de présence hors pauses, pondérée par les personnes des équipes ; sur un total ou une moyenne, celle de tous les jours complets ; dans la rangée « Unité », toutes les équipes.' }
  ];
  const chargeDe = s => (s && s.indicateursCharge) || null;
  const avecOffice = b => (b.joursTravail || []).some(w => w.total && (w.total.heuresSupOffice > 0 || w.total.heuresSupOfficeEncadrement > 0));

  /**
   * Les colonnes des services : ceux qui ont travaillé un jour de la période, dans l'ordre des chemins (`ordonner(ids)` rend
   * les identifiants de l'amont vers l'aval : correction 17 b, moteur/ordre-services.js) ; sans lui, l'ordre du bilan.
   */
  function servicesOrdonnes(b, ordonner) {
    const avec = b.services.filter(s => b.joursTravail.some(w => w.services[s.id]));
    if (!ordonner) return avec;
    const rang = new Map(ordonner(avec.map(s => s.id)).map((id, i) => [id, i])), place = s => (rang.has(s.id) ? rang.get(s.id) : Infinity);
    return avec.map((s, i) => ({ s, i })).sort((x, y) => place(x.s) - place(y.s) || x.i - y.i).map(x => x.s);
  }

  /**
   * La valeur d'un service : un jour (`w`), ou sur une ligne de cumul (`cumul` : { bloc, moyenne }, le bloc d'un mois ou de
   * la période du bilan).
   */
  function valeurService(m, id, cumul, w) {
    if (cumul) {
      if (m.cumul) { const k = cumul.bloc.indicateursCharge && cumul.bloc.indicateursCharge.services[id]; return k ? m.cumul(k, cumul.moyenne) : null; }
      const x = (cumul.moyenne ? cumul.bloc.moyenne : cumul.bloc.total).services[id];
      return x ? x[m.id] : null;
    }
    const s = w.services[id];
    return m.jour ? (chargeDe(s) ? m.jour(chargeDe(s)) : null) : s ? s[m.id] : null;
  }

  /**
   * La colonne « Unité » (évolution 15 d) : le total des services d'un jour (`jours` = [w]) ou d'une ligne de cumul (`jours` :
   * ses jours complets ; `cumul` : { bloc, moyenne }). Une mesure de charge : tous les services réunis (moteur/periode.js).
   */
  function valeurUnite(m, jours, cumul) {
    if (m.unite) return m.unite(PE().chargeDeLUnite(jours), cumul ? cumul.moyenne : false);
    if (cumul) return (cumul.moyenne ? cumul.bloc.moyenne : cumul.bloc.total)[m.id];
    return jours[0] && jours[0].total ? jours[0].total[m.id] : null;
  }

  /**
   * Les lignes de cumul du tableau d'avant l'évolution 39 (« Par service » les redit : sa rangée « Unité », le choix du
   * mois ; tests/periode-lecture.test.cjs les compare), dans l'ordre : par mois (seulement les mois qui ont des jours complets, et seulement s'il
   * y en a plusieurs), puis sur la période. Une mesure en personnes : la moyenne par jour seule, qui dit sur combien de jours ;
   * les autres : le total et la moyenne. [{ lib, mois (null : la période), bloc, moyenne, jours }]
   */
  function lignesDeCumul(b, m) {
    const complets = b.joursTravail.filter(w => w.complet), nb = n => n + (n > 1 ? ' jours complets' : ' jour complet');
    const bloc = (mois, total, moyenne, x, jours) => [
      ...(m.personnes ? [] : [{ lib: total + ' (' + nb(x.jours) + ')', mois, bloc: x, moyenne: false, jours }]),
      { lib: moyenne + (m.personnes ? ' (' + nb(x.jours) + ')' : ''), mois, bloc: x, moyenne: true, jours }];
    const mois = b.mois.filter(mo => mo.jours > 0);
    return (mois.length > 1 ? mois.flatMap(mo => bloc(mo.mois, 'Total ' + nomDuMois(mo.mois), 'Moyenne par jour, ' + nomDuMois(mo.mois), mo,
      complets.filter(w => w.date.startsWith(mo.mois)))) : [])
      .concat(bloc(null, 'Total de la période', 'Moyenne par jour sur la période', b.periode, complets));
  }

  /** Les jours de travail comptés, les complets d'abord (« 4 jours complets, 6 incomplets »), et ce qu'est un jour incomplet. */
  /** La page Période est ouverte : sa carte dit déjà l'état de la période. */
  const surLaPagePeriode = () => typeof document !== 'undefined' && !!document.body && document.body.dataset.sous === 'j-periode';
  function comptesDesJours(b) {
    const n = b.joursTravail.filter(w => w.complet).length, i = b.joursTravail.length - n;
    return { complets: n, incomplets: i, texte: n + (n > 1 ? ' jours complets' : ' jour complet') + (i ? ', ' + i + (i > 1 ? ' incomplets' : ' incomplet') : ''),
      explication: 'Un jour incomplet manque des vols d’un jour voisin, hors de la période : il est montré, mais sort des totaux et des moyennes.' };
  }

  /** Le bouton du panneau, à droite de la ligne des gestes (évolution 29 d) : « ? ». (« Réel et calage », à côté jusqu'à
   *  l'évolution 32, est devenu la page « Calage ».) */
  const BOUTONS_PANNEAU = '<button type="button" class="btn btn-sm pv-aide" data-pv="panneau" data-genre="aide" aria-pressed="false" aria-controls="pv-panneau"'
    + ' aria-label="Lire la période : comment les jours sont comptés, les quatre vues, la mesure" title="Lire la période : comment les jours sont comptés, les quatre vues, la mesure">?</button>';
  /**
   * Les quatre vues de la page (évolution 39 b), à la manière de « Liste · Étapes » : un choix qui vaut pour la visite (on
   * revient sur la page : « Vue d'ensemble »). Passer d'une vue à l'autre ne recalcule rien.
   */
  const VUES = [['ensemble', 'Vue d’ensemble'], ['services', 'Par service'], ['jours', 'Jour par jour'], ['calage', 'Avant et après calage']];
  const barreDesVues = vue => `<div class="co-vues fa-onglets pv-vues" role="group" aria-label="La vue de la période">${VUES.map(([k, t]) =>
    `<button type="button" class="btn btn-sm" data-pv="vue" data-vue="${k}" aria-pressed="${k === vue}">${esc(t)}</button>`).join('')}</div>`;
  /** Comment les jours sont comptés (le texte de la correction 17 d, derrière « ? » depuis l'évolution 29 d). */
  const motsDesJours = d => `<p class="pv-p-texte">Du ${PE().dateLongue(d.debut)} au ${PE().dateLongue(d.fin)}, ${d.jours} ${d.jours > 1 ? 'journées' : 'journée'} de vols. Chaque équipe compte au
          jour des vols + son jour (la cuisine à J−2 des vols du 12 travaille le 10).</p>
          <p class="pv-p-texte">Un jour de travail est <b>incomplet</b> quand une de ses journées de vols manque, avant le premier jour ou en fin de période ; sa ligne le dit, et
          son infobulle nomme les vols qui manquent.</p>
          <p class="pv-p-texte">Passent d’un jour au suivant : le sale non lavé, le stock propre (boucle du matériel), et en « J+1 » les départs de la veille ; pas encore les
          lots non finis ni les retards.</p>`;

  class VuePeriode {
    /* a = {
     *   programme()       — le programme daté, décalé comme la page le joue, ou null
     *   unite()           — l'unité ({ etat, zones, base, flux, modele }), comme la page la calcule (une copie)
     *   options()         — { delaiChargement, decalage } : ceux des Horaires de vols
     *   signature()       — ce qui, s'il change, rend la période « à relancer »
     *   jour()            — la journée de vols affichée ; choisirJour(d) — en afficher une autre
     *   recalculer()      — recalculer la journée affichée (son sale de la veille a pu changer)
     *   allerPage(id), notifier(texte)
     *   mesurer()         — la hauteur de l'en-tête a changé (le bandeau paraît, s'en va, s'agrandit)
     *   exporter()        — le classeur Excel de la période simulée
     *   rendu()           — après chaque rendu de la vue (facultatif)
     *   reel(bilan)       — le réel de l'unité jour par jour ({ date, reel }), pour la courbe (facultatif) : celui des mois passés
     *   calage()          — le calage utilisé ({ nom, aRefaire, id, date }) ou null : aucun (facultatif, évolution 32 ; sans lui, pas de ligne)
     *   prevu(jours)      — l'effectif prévu de ces jours de travail par le calage utilisé (`prevuDesJours`), ou null (facultatif, évolution 39)
     *   departsFixes()    — les départs des commandes fixes, jour par jour (Map date → nombre) : les vols d'un jour ne les comptent pas
     *   ordre(ids)        — les services de l'amont vers l'aval (facultatif, correction 17 b) : l'ordre des colonnes
     *   ouvrirService(id) — la fiche d'un service (facultatif, évolution 39 d : son nom, dans « Par service »)
     *   detailDuCalage()  — le calage utilisé, pour « Avant et après calage » ({ id, nom, aRefaire, refaire, verdict, groupes }) ou null (facultatif, évolution 39 f)
     * } */
    constructor(a) {
      this.a = a; this.resultat = null; this.signature = null; this.calcul = null; this.erreur = null;
      // `panneau` (évolution 29 d) : ce qui est ouvert à côté du tableau — { genre: 'jour', date }, { genre: 'aide' }.
      this.mesure = 'personnes'; this.programme = null; this.desc = null; this.panneau = null;
      // La vue choisie (évolution 39 b) : elle vaut pour la visite ; quitter la page ramène à « Vue d'ensemble ».
      // Le mois du calendrier et celui de « Par service » valent aussi pour la visite ; la mesure, pour la session (comme avant).
      this.vue = 'ensemble'; this.moisIndex = 0; this.moisService = null; this.montrer = 'tous'; this.serviceJours = null; this.lu = null;
      if (typeof root.MutationObserver === 'function' && document.body) new root.MutationObserver(r => {
        if (r.some(x => x.oldValue === 'j-periode') && !surLaPagePeriode()) { this.vue = 'ensemble'; this.moisIndex = 0; this.moisService = null; this.montrer = 'tous'; this.serviceJours = null; }
      }).observe(document.body, { attributes: true, attributeOldValue: true, attributeFilter: ['data-sous'] });
      const bandeau = document.getElementById('periode-bandeau'), vue = document.getElementById('journee-periode');
      for (const el of [bandeau, vue]) if (el) {
        el.addEventListener('click', e => this.clic(e));
        el.addEventListener('change', e => this.choix(e));
      }
      // Au clavier, une ligne de jour s'ouvre par Entrée ou Espace ; Échap ferme le panneau.
      if (vue) vue.addEventListener('keydown', e => this.touche(e));
      document.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || e.defaultPrevented || !this.panneau || !surLaPagePeriode() || document.querySelector('dialog[open]')) return;
        e.preventDefault(); this.fermerPanneau(true);
      });
    }

    /** La période qu'on regarde : celle du programme daté. Un autre programme arrête le calcul en cours ;
     *  la période calculée reste, « à relancer » (la signature compte les programmes importés). */
    description() {
      const p = this.a.programme();
      if (p !== this.programme) { this.programme = p; this.desc = p ? PE().decrire(p) : null; this.calcul = null; this.erreur = null; }
      return this.desc;
    }
    /** Calculée, et rien n'a changé depuis. */
    aJour() { return !!this.resultat && this.signature === this.a.signature(); }
    /** absente (pas de programme daté), en-cours, a-jour, a-relancer, jamais. */
    etat() {
      if (!this.description()) return 'absente';
      if (this.calcul) return 'en-cours';
      if (this.resultat) return this.aJour() ? 'a-jour' : 'a-relancer';
      return 'jamais';
    }
    /** Ce que la veille laisse à une journée dans la période, quand elle est à jour ; sinon null. */
    entreeDuJour(d) {
      if (!d || !this.aJour()) return null;
      const j = this.resultat.journees.find(x => x.date === d);
      return j ? j.entree : null;
    }

    /* ---- le calcul, jour par jour --------------------------------------- */

    lancer() {
      if (this.calcul) return;
      if (!this.description()) return;
      let p;
      try { p = PE().creerPeriode(this.a.unite(), this.programme, this.a.options()); }
      catch (e) { this.erreur = e.message; this.rendre(); return; }
      const c = this.calcul = { p, signature: this.a.signature(), reglages: this.a.options() };
      this.erreur = null;
      // Chaque pas joue une journée, puis rend la main : la page reste vivante, Annuler répond.
      const pas = () => {
        this.description();   // un autre programme importé entre-temps : ce calcul s'arrête
        if (this.calcul !== c) return;
        try { p.suivant(); }
        catch (e) { this.calcul = null; this.erreur = e.message; this.rendre(); return; }
        if (!p.fini) { this.rendreProgression(); setTimeout(pas, 0); return; }
        this.resultat = p.resultat(); this.signature = c.signature; this.calcul = null;
        if (this.panneau && this.panneau.genre === 'jour') this.panneau = null;
        // Pour le Lisez-moi du classeur : les réglages du calcul, et quand il a été fait.
        this.reglages = c.reglages; this.calculeLe = new Date();
        this.rendre(); this.a.recalculer();
        // Sur la page Période, sa carte le dit déjà (correction 18 c) : l'avis ne passe que sur les autres pages.
        const r = this.resultat.periode;
        if (!surLaPagePeriode()) this.a.notifier('Période simulée : ' + r.jours + (r.jours > 1 ? ' journées' : ' journée') + ' de vols ; ' + comptesDesJours(this.resultat.bilan).texte + '.');
      };
      this.rendre(); setTimeout(pas, 0);
    }
    annuler() {
      if (!this.calcul) return;
      this.calcul = null; this.rendre();
      this.a.notifier('Calcul de la période annulé.');
    }

    /* ---- les gestes ------------------------------------------------------ */

    clic(e) {
      const b = e.target.closest('[data-pv]');
      if (!b) {
        // Un clic sur un jour de travail ouvre son détail, à côté (évolution 29 d ; avant : sa journée de vols, que le panneau ouvre).
        const tr = e.target.closest('#pv-periode tr[data-pv-jour]');
        if (tr) this.choisirJour(tr.dataset.pvJour);
        return;
      }
      const f = b.dataset.pv;
      // Un lien de la page (`<a href="#">`) : il mène là où il dit, pas en haut de la page.
      if (b.tagName === 'A') e.preventDefault();
      if (f === 'panneau') this.basculer(b.dataset.genre);
      else if (f === 'fermer') this.fermerPanneau(true);
      else if (f === 'lancer') this.lancer();
      else if (f === 'ouvrir') this.ouvrirJour(b.dataset.date);
      else if (f === 'exporter') { if (this.a.exporter) this.a.exporter(); }
      else if (f === 'annuler') this.annuler();
      else if (f === 'voir') this.a.allerPage('j-periode');
      else if (f === 'calage') this.a.allerPage('rg-calage');
      else if (f === 'voir-calage') this.a.allerPage('rg-calage', 'calage:' + b.dataset.calage);
      else if (f === 'vue') this.choisirVue(b.dataset.vue);
      else if (f === 'journee') this.ouvrirJournee(b.dataset.date);
      else if (f === 'mois') this.changerDeMois(+b.dataset.pas);
      else if (f === 'service') { if (this.a.ouvrirService) this.a.ouvrirService(b.dataset.service); }
      else if (f === 'precedent' || f === 'suivant') this.decaler(f === 'precedent' ? -1 : 1);
    }
    /** Entrée ou Espace sur une ligne de jour : son détail. */
    touche(e) {
      const tr = e.target.closest && e.target.closest('#pv-periode tr[data-pv-jour]');
      if (!tr || e.target !== tr || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); this.choisirJour(tr.dataset.pvJour);
    }
    choix(e) {
      const t = e.target;
      if (t.id === 'periode-jour') this.a.choisirJour(t.value);
      else if (t.id === 'periode-mesure') { this.mesure = t.value; this.rendreVue(); this.focaliser('#periode-mesure'); }
      else if (t.id === 'pv-mois-service') { this.moisService = t.value || null; this.rendreVue(); this.focaliser('#pv-mois-service'); }
      else if (t.id === 'pv-montrer') { this.montrer = t.value || 'tous'; this.rendreVue(); this.focaliser('#pv-montrer'); }
      else if (t.id === 'pv-service') { this.serviceJours = t.value || null; this.rendreVue(); this.focaliser('#pv-service'); }
    }
    decaler(k) {
      const d = this.description(); if (!d) return;
      const jours = PE().joursEntre(d.debut, d.fin), i = jours.indexOf(this.a.jour());
      const j = jours[Math.max(0, Math.min(jours.length - 1, i + k))];
      if (j && j !== this.a.jour()) this.a.choisirJour(j);
    }
    /** La journée de vols d'un jour de travail : le même jour, ramené dans la période. */
    ouvrirJour(w) {
      const d = this.description(); if (!d) return;
      this.a.choisirJour(w < d.debut ? d.debut : w > d.fin ? d.fin : w);
      // Une mesure de charge (évolution 12 c) ouvre la page Planning, où est la vue « Charge » ; les autres, Les chiffres.
      this.a.allerPage((MESURES.find(x => x.id === this.mesure) || {}).page || 'j-chiffres');
    }
    /** Un jour du calendrier ou des jours à regarder (évolution 39 c) : sa journée, dans la Synthèse. */
    ouvrirJournee(w) {
      const d = this.description(); if (!d || !w) return;
      this.a.choisirJour(w < d.debut ? d.debut : w > d.fin ? d.fin : w);
      this.a.allerPage('j-chiffres');
    }
    /** « ‹ » et « › » du calendrier : le mois d'avant, celui d'après. */
    changerDeMois(pas) {
      const L = this.lecture(); if (!L) return;
      const i = Math.max(0, Math.min(L.mois.length - 1, this.moisIndex + pas));
      if (i === this.moisIndex) return;
      this.moisIndex = i; this.rendreVue();
      const b = document.querySelector('#pv-periode [data-pv="mois"][data-pas="' + pas + '"]:not(:disabled)') || document.querySelector('#pv-periode [data-pv="mois"]:not(:disabled)');
      if (b) b.focus();
    }

    /* ---- le rendu ---------------------------------------------------------- */

    rendre() { this.rendreBandeau(); this.rendreVue(); }

    /**
     * La ligne d'état : où en est la période, et d'où vient le sale de la veille de la journée affichée. Elle compte les jours
     * incomplets sans les expliquer : la page Période le fait, une seule fois (correction 17 d). C'est la phrase entière de
     * l'étiquette de la barre « Journée de vols », que la page Période ne porte plus (évolution 44 a) : son en-tête dit
     * l'état de la période en peu de mots (`etatEtActions`).
     */
    texteEtat(d) {
      const e = this.etat(), jour = this.a.jour();
      if (this.erreur) return '<span class="pj-erreur">Période non simulée : ' + esc(this.erreur) + '</span>';
      if (e === 'en-cours') return this.texteProgression();
      if (e === 'jamais') return 'Période de ' + d.jours + (d.jours > 1 ? ' jours' : ' jour') + ' : pas encore simulée. La journée affichée part du sale de la veille saisi.';
      if (e === 'a-relancer') return '<b class="pj-relancer">À relancer</b> : un réglage ou les vols ont changé depuis le calcul. La journée affichée part du sale de la veille saisi.';
      const r = this.resultat.periode, j = this.resultat.journees.find(x => x.date === jour), c = comptesDesJours(this.resultat.bilan);
      return '<span class="pj-simulee">Période simulée : ' + r.jours + (r.jours > 1 ? ' journées' : ' journée') + ' de vols ; ' + c.texte + '.</span>'
        + (j && j.date !== r.debut ? ' Cette journée part du sale laissé la veille dans la période (' + nombre(j.extrait.saleInitial, 0) + ' u).' : '');
    }
    texteProgression() {
      const c = this.calcul; if (!c) return '';
      return '<span class="pj-progression">Journée ' + Math.min(c.p.fait + 1, c.p.total) + ' sur ' + c.p.total + '…</span>'
        + '<progress max="' + c.p.total + '" value="' + c.p.fait + '"></progress>';
    }
    rendreProgression() {
      const vue = document.getElementById('pv-periode') ? 'pv-periode' : 'journee-periode';
      for (const [boite, sel] of [['periode-bandeau', '.pj-etat'], [vue, '.pv-etat']]) {
        const box = document.getElementById(boite), el = box && box.querySelector(sel);
        if (el) { el.innerHTML = boite === 'periode-bandeau' ? this.etiquetteEtat(this.description()) : this.texteProgression(); dessins.delete(box); }
      }
    }

    /**
     * L'étiquette d'état de la barre « Journée de vols » (correction 24 e) : un mot court sur une ligne — « période
     * simulée », « période non simulée », « période à relancer », « simulation en cours, 12 sur 30 ». La phrase entière
     * est son infobulle et son texte lu ; l'en-tête de la page « Période », qui n'a pas la barre (évolution 44 a), dit
     * le même état.
     */
    etiquetteEtat(d) {
      const e = this.erreur ? 'erreur' : this.etat(), c = this.calcul;
      const mot = motDeLaBarre(e, c && c.p);
      const phrase = e === 'en-cours' && c ? 'Simulation en cours : journée ' + Math.min(c.p.fait + 1, c.p.total) + ' sur ' + c.p.total + '.'
        : d ? this.texteEtat(d).replace(/<[^>]+>/g, '') : '';
      return `<span class="pj-mot" data-etat="${e}" title="${phrase.replace(/"/g, '&quot;')}"><span class="pj-court" aria-hidden="true">${esc(mot)}</span><span class="pj-lu">${phrase}</span></span>`;
    }

    rendreBandeau() {
      const box = document.getElementById('periode-bandeau'); if (!box) return;
      const d = this.description(), cache = !d;
      if (box.hidden !== cache) { box.hidden = cache; if (cache) dessiner(box, ''); if (this.a.mesurer) this.a.mesurer(); }
      if (!d) return;
      const jour = this.a.jour();
      // Le nombre de vols ne compte pas les départs des commandes fixes (évolution 27 c).
      const fixes = this.a.departsFixes ? this.a.departsFixes() : null, departs = j => j.departs - ((fixes && fixes.get(j.date)) || 0);
      const options = d.parJour.map(j => `<option value="${j.date}"${j.date === jour ? ' selected' : ''}>${jourDeSemaine(j.date)} ${PE().dateLongue(j.date)} — ${
        departs(j) + j.retours ? departs(j) + ' départ' + (departs(j) > 1 ? 's' : '') + ', ' + j.retours + ' retour' + (j.retours > 1 ? 's' : '') : 'aucun vol'}</option>`).join('');
      const change = dessiner(box, `<div class="pj-jour"><label for="periode-jour">Journée de vols</label>
          <button type="button" class="btn btn-sm" data-pv="precedent" aria-label="Journée précédente"${jour === d.debut ? ' disabled' : ''}>‹</button>
          <select id="periode-jour">${options}</select>
          <button type="button" class="btn btn-sm" data-pv="suivant" aria-label="Journée suivante"${jour === d.fin ? ' disabled' : ''}>›</button></div>
        <p class="pj-etat" role="status" aria-live="polite">${this.etiquetteEtat(d)}</p>
        <div class="pj-actions"><button type="button" class="lien-fort" data-pv="voir">La période →</button></div>`);
      if (change && this.a.mesurer) this.a.mesurer();
    }

    rendreVue() {
      // La période dans sa boîte ; `rendu` (facultatif) suit chaque rendu.
      const box = document.getElementById('pv-periode') || document.getElementById('journee-periode'); if (!box) return;
      this.rendreVueSeule(box);
      if (this.a.rendu) this.a.rendu();
    }
    rendreVueSeule(box) {
      const d = this.description();
      this.direLaPhrase();
      if (!d) {
        dessiner(box, `<div class="pv-tete"><p class="mini-note">Importez un programme de vols daté (colonne date) pour simuler une période.</p>
          <div class="pv-actions"><span class="pv-espace"></span>${BOUTONS_PANNEAU}</div></div>`);
        this.direPanneau(); return;
      }
      const r = this.resultat;
      // La phrase de la page dit la période (évolution 39 b) ; ici, l'état en peu de mots, et à droite : le calage utilisé,
      // « Relancer la période », l'export, « ? ». Puis les quatre vues, une fois la période simulée.
      // L'en-tête et les vues restent en haut quand la vue défile : ils servent à chaque visite (règle 6).
      const tete = `<div class="pv-tete">${this.etatEtActions()}</div>`;
      if (!r) { dessiner(box, `<div class="pv-haut">${tete}</div>`); this.direPanneau(); return; }
      dessiner(box, `<div class="pv-haut">${tete}${barreDesVues(this.vue)}</div><div class="pv-corps" data-vue="${this.vue}">${this.corpsDeLaVue()}</div>`);
      this.peindre(box);
      this.tenirLeHaut(box);
      this.direPanneau();
    }
    /**
     * L'en-tête et les vues restent en haut de la zone qui défile : ce qui y vient (un focus, un « scrollIntoView ») se
     * place sous eux, pas dessous (`scroll-padding-top` de la zone, à leur hauteur ; `--pv-haut` pour les cadres qui défilent).
     */
    tenirLeHaut(box) {
      const haut = box.querySelector('.pv-haut'), zone = box.closest('.page-zone'); if (!haut || !zone) return;
      const regler = () => {
        const h = haut.isConnected ? haut.offsetHeight + 'px' : '';
        zone.style.scrollPaddingTop = h; zone.style.setProperty('--pv-haut', h || '0px');
      };
      regler();
      if (root.ResizeObserver) new root.ResizeObserver(regler).observe(haut);
    }

    /** La phrase de la page (évolution 39 b) : « Mars 2031 : 31 journées de vols, du 01/03 au 31/03. » ; null sans programme daté. */
    phrase() {
      const d = this.description();
      return d ? PL().phraseDeLaPeriode(d) : null;
    }
    /** Sur la page « Période », sa phrase (sous le titre) suit le programme daté. */
    direLaPhrase() {
      if (!surLaPagePeriode()) return;
      const el = document.getElementById('view-intro'), t = this.phrase();
      if (el && t && el.textContent !== t) el.textContent = t;
    }

    /**
     * L'état de la période, en peu de mots (évolution 39 b : la phrase de la page dit déjà la période ; la phrase entière,
     * avec ce que la veille laisse à la journée affichée, reste l'infobulle de la barre « Journée de vols », sur les autres
     * pages : évolution 44 a), puis les gestes.
     */
    etatEtActions() {
      const e = this.erreur ? 'erreur' : this.etat(), r = this.resultat;
      const etat = e === 'erreur' ? '<span class="pj-erreur">Période non simulée : ' + esc(this.erreur) + '</span>'
        : e === 'en-cours' ? this.texteProgression()
        : e === 'jamais' ? 'Pas encore simulée.'
        : e === 'a-relancer' ? '<b class="pj-relancer">À relancer</b> : un réglage ou les vols ont changé.'
        : 'Simulée : ' + comptesDesJours(r.bilan).texte + '.';
      const geste = this.calcul ? '<button type="button" class="btn btn-sm" data-pv="annuler">Annuler</button>'
        : `<button type="button" class="btn btn-sm${e === 'a-jour' ? '' : ' btn-play'}" data-pv="lancer">${e === 'jamais' || e === 'erreur' && !r ? 'Simuler la période' : 'Relancer la période'}</button>`;
      return `<p class="pv-etat" role="status">${etat}</p>
        <div class="pv-actions"><span class="pv-espace"></span>${this.ligneDuCalage()}${geste}
          ${e === 'a-jour' ? '<button type="button" class="lien-discret vers-fichiers" data-page="u-sauvegarde" data-lieu="classeurs">Exporter la période : Fichiers →</button>' : ''}
          ${BOUTONS_PANNEAU}</div>`;
    }

    /** Choisir une vue : rien ne se recalcule, la page se redessine (évolution 39 b). */
    choisirVue(k) {
      if (!VUES.some(([x]) => x === k) || k === this.vue) return;
      this.vue = k; this.rendreVue();
      const b = document.querySelector('#pv-periode [data-pv="vue"][data-vue="' + k + '"]');
      if (b) b.focus();
    }

    /**
     * Ce que la page lit (periode-lecture.js), une fois par période simulée et par calage utilisé : passer d'une vue à
     * l'autre ne recalcule rien. null sans période simulée.
     */
    lecture() {
      const r = this.resultat, d = this.description(); if (!r || !d) return null;
      const c = this.calageLu === undefined ? (this.ligneDuCalage(), this.calageLu) : this.calageLu;
      const cle = c ? JSON.stringify([c.id, c.nom, c.date, c.aRefaire]) : '';
      if (this.lu && this.lu.resultat === r && this.lu.cle === cle) return this.lu.L;
      let prevu = null;
      try { prevu = c && this.a.prevu ? this.a.prevu(r.bilan.joursTravail) : null; } catch (e) { prevu = null; }
      if (prevu && !(prevu.unite || []).length) prevu = null;
      // Les vols d'un jour : ses départs, sans ceux des commandes fixes (évolution 27 c), comme la barre « Journée de vols ».
      const fixes = this.a.departsFixes ? this.a.departsFixes() : null, vols = new Map(d.parJour.map(j => [j.date, j.departs - ((fixes && fixes.get(j.date)) || 0)]));
      const jours = PL().joursDe(r.bilan, { prevu, vols: x => (vols.has(x) ? vols.get(x) : null) });
      // RETOUCHE 51.1 (a 6) : ce que couvre le calage, parmi les services de la page.
      const couverture = prevu ? PL().couverture(c.services, servicesOrdonnes(r.bilan, this.a.ordre)) : null;
      const L = { jours, calage: !!prevu, prevu, ligne: c, couverture, chiffres: PL().chiffres(jours), regarder: PL().joursARegarder(jours), mois: PL().moisDeLaPeriode(d) };
      this.lu = { resultat: r, cle, L };
      if (this.moisIndex >= L.mois.length) this.moisIndex = 0;
      return L;
    }

    /** Le corps de la vue choisie. */
    corpsDeLaVue() {
      if (this.vue === 'ensemble') return PVS().vueEnsemble({ ...this.lecture(), moisIndex: this.moisIndex });
      if (this.vue === 'services') return PVS().vueServices(this.parService());
      if (this.vue === 'calage') return PVS().vueCalage(this.avantApres());
      return PVS().vueJours(this.jourParJour());
    }
    /** « Jour par jour » (évolution 39 e) : les jours de la période, ceux que « Montrer » garde, pour l'unité ou un service. */
    jourParJour() {
      const L = this.lecture(), b = this.resultat.bilan, services = servicesOrdonnes(b, this.a.ordre);
      const service = services.some(x => x.id === this.serviceJours) ? this.serviceJours : null;
      const montrer = PL().MONTRER.some(([k]) => k === this.montrer) ? this.montrer : 'tous';
      return { jp: PL().jourParJour(b, L.jours, { montrer, service }), montrer, service, services, calage: L.calage };
    }
    /**
     * « Par service » (évolution 39 d) : la mesure choisie, le mois choisi (s'il y en a plusieurs ; sinon la période) et la
     * lecture de chaque service, dans l'ordre des chemins. Gardée pour peindre les petites courbes.
     */
    parService() {
      const b = this.resultat.bilan, m = this.mesureChoisie(), mois = PL().moisAuChoix(b);
      const choisi = mois.includes(this.moisService) ? this.moisService : null;
      const ps = PL().parService(b, m, servicesOrdonnes(b, this.a.ordre), choisi);
      this.servicesLus = { ps, m };
      return { ps, m, mesures: MESURES.filter(x => !x.office || avecOffice(b)), mois, choisi };
    }
    /**
     * « Avant et après calage » (évolution 39 f) : le simulé des groupes (aux temps par vol) et le prévu du calage utilisé sur les jours complets,
     * par groupe, jour par jour avec le réel des mois passés ; son verdict (les seuils lus dans moteur/apprendre.js).
     */
    avantApres() {
      const L = this.lecture(), b = this.resultat.bilan;
      let d = null, reel = null;
      try { d = this.a.detailDuCalage ? this.a.detailDuCalage() : null; } catch (e) { d = null; }
      try { reel = this.a.reel ? this.a.reel(b) : null; } catch (e) { reel = null; }
      const aa = L && L.prevu ? PL().avantApres(b, L.prevu, reel) : null;
      // RETOUCHE 51.1 (c) : sans calage utilisé, le calcul et le réel des mois passés, s'ils couvrent la période.
      const cr = !d && L ? PL().calculEtReel(L.jours, reel) : null;
      this.calageEnLecture = aa; this.reelEnLecture = cr;
      return { aa, detail: d, criteres: PL().criteres(d && d.verdict), complets: b.joursTravail.filter(w => w.complet).length, reel: cr };
    }
    /**
     * Sans calage utilisé, le réel des mois passés couvre-t-il des jours de la période ? Alors « Avant et après calage »
     * montre la courbe du calcul et du réel (RETOUCHE 51.1 c), et le « ? » dit ce qui les sépare (évolution 44 b 4).
     */
    reelSansCalage() {
      const L = this.lecture(); if (!L) return false;
      try {
        if (this.a.detailDuCalage && this.a.detailDuCalage()) return false;
        return !!PL().calculEtReel(L.jours, this.a.reel ? this.a.reel(this.resultat.bilan) : null);
      } catch (e) { return false; }
    }
    /** Le focus, après un nouveau dessin, sur ce qui l'avait (un choix de la vue). */
    focaliser(sel) {
      const el = document.querySelector('#pv-periode ' + sel); if (el) el.focus();
    }
    /** Après le dessin : les graphiques, à la largeur de leur cadre. */
    peindre(box) {
      if (this.vue === 'ensemble') { this.peindreEnsemble(box); return; }
      if (this.vue === 'services') { this.peindreServices(box); return; }
      if (this.vue === 'calage') this.peindreCalage(box);
    }
    /**
     * La vue d'ensemble : la courbe des personnes et les barres des heures sup, à la largeur de leur cadre, sur un même axe
     * des jours ; la bulle suit la souris et les flèches. Le calendrier : la bulle d'un jour au survol ou au focus.
     */
    peindreEnsemble(box) {
      const L = this.lecture(), cadre = box.querySelector('.pvg-cadre[data-graphique="ensemble"]'); if (!L || !cadre) return;
      const dessiner = () => {
        const p = cadre.querySelector('[data-dessin="personnes"]'), h = cadre.querySelector('[data-dessin="heures-sup"]'), l = p.clientWidth;
        if (!l || cadre.__largeur === l && cadre.__L === L) return;
        cadre.__largeur = l; cadre.__L = L;
        p.innerHTML = PG().courbeDesPersonnes(L.jours, { largeur: l, moyenne: L.chiffres.personnes.moyenne, pic: L.chiffres.pic, calage: L.calage,
          cale: L.chiffres.cale && L.chiffres.cale.moyenne });
        h.innerHTML = PG().barresDesHeuresSup(L.jours, { largeur: l });
      };
      cadre.__L = null; dessiner();
      const pic = L.chiffres.pic ? L.jours.findIndex(j => j.date === L.chiffres.pic.date) : 0;
      PG().suivre(cadre, i => PVS().bulleDuJour(L.jours[i], L.calage), Math.max(0, pic));
      if (!cadre.__redessiner && root.ResizeObserver) { cadre.__redessiner = true; new root.ResizeObserver(() => { if (cadre.isConnected) dessiner(); }).observe(cadre); }
      this.suivreLeMois(box);
    }
    /**
     * « Avant et après calage » : la courbe à la largeur de son cadre ; la bulle suit la souris et les flèches. Sans calage
     * utilisé, la courbe du calcul et du réel des mois passés (RETOUCHE 51.1 c).
     */
    peindreCalage(box) {
      if (this.reelEnLecture) { this.peindreCalculEtReel(box); return; }
      const aa = this.calageEnLecture, cadre = box.querySelector('.pvg-cadre[data-graphique="avant-apres"]'); if (!aa || !cadre) return;
      const dessin = cadre.querySelector('[data-dessin="avant-apres"]');
      const dessiner = () => {
        const l = Math.round(dessin.clientWidth); if (!l || cadre.__l === l) return;
        cadre.__l = l; dessin.innerHTML = PG().courbeAvantApres(aa.jours, { largeur: l, tel: aa.tel, cale: aa.cale });
      };
      cadre.__l = null; dessiner();
      PG().suivre(cadre, i => PVS().bulleAvantApres(aa.jours[i]), 0);
      if (!cadre.__redessiner && root.ResizeObserver) { cadre.__redessiner = true; new root.ResizeObserver(() => { if (cadre.isConnected) dessiner(); }).observe(cadre); }
    }
    /** La courbe du calcul et du réel des mois passés, à la largeur de son cadre ; la bulle suit la souris et les flèches. */
    peindreCalculEtReel(box) {
      const cr = this.reelEnLecture, cadre = box.querySelector('.pvg-cadre[data-graphique="calcul-reel"]'); if (!cr || !cadre) return;
      const dessin = cadre.querySelector('[data-dessin="calcul-reel"]');
      const dessiner = () => {
        const l = Math.round(dessin.clientWidth); if (!l || cadre.__l === l) return;
        cadre.__l = l; dessin.innerHTML = PG().courbeCalculEtReel(cr, { largeur: l });
      };
      cadre.__l = null; dessiner();
      PG().suivre(cadre, i => PVS().bulleCalculEtReel(cr[i]), Math.max(0, cr.findIndex(j => j.reel !== null)));
      if (!cadre.__redessiner && root.ResizeObserver) { cadre.__redessiner = true; new root.ResizeObserver(() => { if (cadre.isConnected) dessiner(); }).observe(cadre); }
    }
    /** « Par service » : la bulle de chaque petite courbe suit la souris et les flèches ; le jour le plus chargé d'abord. */
    peindreServices(box) {
      const x = this.servicesLus; if (!x) return;
      const parId = new Map([x.ps.unite, ...x.ps.services].map(r => [r.id || '', r]));
      for (const cadre of box.querySelectorAll('.pv-mini[data-service]')) {
        const r = parId.get(cadre.dataset.service); if (!r) continue;
        const pic = r.pic ? r.serie.findIndex(p => p.date === r.pic.date) : 0;
        PG().suivre(cadre, i => PVS().bulleDuService(x.m, r.serie[i]), Math.max(0, pic));
      }
    }
    /** La bulle d'un jour du calendrier, au survol ou au focus de sa place. */
    suivreLeMois(box) {
      const cadre = box.querySelector('.pvm-cadre'); if (!cadre || cadre.__suivi) return;
      cadre.__suivi = true;
      const montrer = a => {
        const r = a.getBoundingClientRect(), k = cadre.getBoundingClientRect();
        PG().montrerBulle(cadre, a.dataset.bulle, r.left - k.left + r.width / 2, r.top - k.top);
      };
      const lien = e => e.target.closest && e.target.closest('.pvm-lien');
      cadre.addEventListener('mouseover', e => { const a = lien(e); if (a) montrer(a); });
      cadre.addEventListener('focusin', e => { const a = lien(e); if (a) montrer(a); });
      cadre.addEventListener('mouseleave', () => { if (!cadre.contains(document.activeElement)) PG().montrerBulle(cadre, null); });
      cadre.addEventListener('focusout', e => { if (!cadre.contains(e.relatedTarget)) PG().montrerBulle(cadre, null); });
    }

    /**
     * À droite de l'état (évolution 32, seconde moitié ; évolution 39 b) : « Calage utilisé : <nom> → » et ce qu'il vaut
     * (RETOUCHE 51.1 b), avec les mots et la marque de la liste des calages de la page « Calage » (`etatDuCalage` : « tient
     * les seuils », « ne tient pas les seuils », « à refaire ») ; ou « Aucun calage : le calcul tel quel → ». Le lien mène
     * à la page Calage. Ce qu'un calage suppose se relit sur la page Période seulement ; ailleurs, la ligne d'avant reste
     * (elle se relit à l'arrivée sur la page).
     */
    ligneDuCalage() {
      if (!this.a.calage) return '';
      if (surLaPagePeriode() || this.calageLu === undefined) {
        try { this.calageLu = this.a.calage() || null; } catch (e) { this.calageLu = null; }
      }
      const c = this.calageLu, v = verdictDuCalage(c);
      return '<span class="pv-calage" data-pv-calage="' + (c ? (v === 'refaire' ? 'a-refaire' : 'utilise') : 'aucun') + '"' + (v ? ' data-verdict="' + v + '"' : '') + '>'
        + '<button type="button" class="lien-discret" data-pv="calage">' + (c ? 'Calage utilisé : ' + esc(c.nom) + ' →' : 'Aucun calage : le calcul tel quel →') + '</button>'
        + (v ? ' <span class="ca-etat ' + VERDICTS[v].classe + ' pv-verdict">' + VERDICTS[v].mots + '</span>' : '') + '</span>';
    }

    /* ---- le panneau, à côté du tableau (évolution 29 d) ---------------------------------------------- */

    /** Une ligne de jour : son détail s'ouvre à côté ; la même ligne le referme. */
    choisirJour(date) {
      const p = this.panneau;
      this.panneau = p && p.genre === 'jour' && p.date === date ? null : { genre: 'jour', date };
      this.direPanneau();
    }
    /** « ? » : ouvre son panneau (le focus y va), ou le referme. */
    basculer(genre) {
      if (this.panneau && this.panneau.genre === genre) { this.fermerPanneau(true); return; }
      this.panneau = { genre }; this.direPanneau();
      const a = document.getElementById('pv-panneau'); if (a) a.focus();
    }
    /** Fermer le panneau ; `rendre` : le focus revient à ce qui l'a ouvert (la ligne du jour, le bouton). */
    fermerPanneau(rendre) {
      const p = this.panneau; if (!p) return;
      this.panneau = null; this.direPanneau();
      if (!rendre) return;
      const box = document.getElementById('pv-periode');
      const cible = box && (p.genre === 'jour' ? box.querySelector('tr[data-pv-jour="' + p.date + '"]') : box.querySelector('[data-pv="panneau"][data-genre="' + p.genre + '"]'));
      if (cible) cible.focus();
    }
    /** Le panneau, posé une fois à côté de la boîte de la période : sa tête (le titre, une ligne, « Fermer ») et son corps. */
    panneauDe(box) {
      let a = document.getElementById('pv-panneau');
      if (!a) {
        a = document.createElement('aside');
        a.id = 'pv-panneau'; a.className = 'pv-panneau'; a.tabIndex = -1; a.hidden = true; a.setAttribute('aria-labelledby', 'pv-p-titre');
        a.innerHTML = '<div class="pv-p-tete"><div class="pv-p-noms"><h3 class="pv-p-titre" id="pv-p-titre"></h3><p class="pv-p-sous"></p></div>'
          + '<button type="button" class="btn btn-sm" data-pv="fermer">Fermer</button></div><div class="pv-p-corps"></div>';
        box.parentElement.insertBefore(a, box.nextSibling);
      }
      return a;
    }
    /** Le panneau à jour : ce qui est ouvert, le bouton pressé, la ligne choisie. */
    direPanneau() {
      const box = document.getElementById('pv-periode'); if (!box || !box.parentElement) return;
      const a = this.panneauDe(box), zone = box.parentElement;
      let x = null;
      const p = this.panneau;
      if (p && p.genre === 'jour') { x = this.ficheDuJour(p.date); if (!x) this.panneau = null; }
      else if (p && p.genre === 'aide') x = this.aide();
      const genre = this.panneau ? this.panneau.genre : '';
      a.hidden = !genre; a.dataset.genre = genre;
      zone.classList.toggle('pv-avec-panneau', !!genre);
      zone.classList.toggle('pv-panneau-large', genre === 'jour');
      if (x) { a.querySelector('.pv-p-titre').textContent = x.titre; a.querySelector('.pv-p-sous').textContent = x.sous; }
      const corps = a.querySelector('.pv-p-corps');
      dessiner(corps, x ? x.html : '');
      for (const b of box.querySelectorAll('[data-pv="panneau"]')) b.setAttribute('aria-pressed', String(b.dataset.genre === genre));
      const date = genre === 'jour' ? this.panneau.date : null;
      for (const tr of box.querySelectorAll('tr[data-pv-jour]')) tr.classList.toggle('pv-choisi', tr.dataset.pvJour === date);
    }
    /** Le détail d'un jour de travail, pour le panneau : { titre, sous, html } ; null s'il n'est plus dans la période simulée. */
    ficheDuJour(date) {
      const r = this.resultat, w = r && r.bilan.joursTravail.find(x => x.date === date);
      if (!w) return null;
      const m = this.mesureChoisie(), c = comptesDesJours(r.bilan);
      return { titre: jourDeSemaine(date) + ' ' + PE().dateLongue(date),
        sous: w.complet ? 'Jour de travail complet' : 'Incomplet : il manque les vols du ' + w.manque.map(PE().dateLongue).join(', '),
        html: `<p class="pv-p-actions"><button type="button" class="btn btn-sm" data-pv="ouvrir" data-date="${w.date}">${m.page ? 'Ouvrir sa journée dans le Planning →' : 'Ouvrir sa journée de vols →'}</button></p>
          ${w.complet ? '' : `<p class="pv-p-texte pv-explique">${esc(c.explication)}</p>`}${this.detail(w, r.bilan)}` };
    }
    /** « ? » : comment les jours sont comptés, les jours incomplets, les quatre vues, les courbes, la mesure choisie. */
    aide() {
      const d = this.description(), r = this.resultat, m = r ? this.mesureChoisie() : null, L = r ? this.lecture() : null;
      const bloc = (titre, html) => `<section class="pv-p-bloc"><h4>${esc(titre)}</h4>${html}</section>`, p = t => `<p class="pv-p-texte">${t}</p>`;
      return { titre: 'Lire la période', sous: 'Les jours de travail, service par service',
        html: (d ? bloc('Comment les jours sont comptés', motsDesJours(d)) : '')
          + bloc('Les jours incomplets', p(esc(comptesDesJours({ joursTravail: [] }).explication)))
          // Évolution 39 : ce que dit chaque vue, et où se lit ce que le tableau d'avant montrait.
          + bloc('Les quatre vues', p('« Vue d’ensemble » : les chiffres de la période, la courbe des personnes et des heures sup, le mois, les jours à regarder ; un jour du calendrier ouvre sa journée.')
            + p('« Par service » : une rangée par service, et l’unité ; la liste « Mesure » change la petite courbe, la moyenne et le jour le plus chargé ; le choix du mois, ses totaux et ses moyennes.')
            + p(`« Jour par jour » : un clic sur un jour, ou Entrée, ouvre son détail ici : par équipe et par compagnie, et sa journée de vols${
              m && m.page ? ', dans la page Planning (sa charge, puis le planning des équipes)' : ''}.`)
            + p('« Avant et après calage » : ce que le calage utilisé change, jour par jour et par groupe, et son verdict sur vos mois passés.'))
          + (L && L.calage ? bloc('Les deux nombres de personnes', deuxNombres(L.couverture).map(t => p(esc(t))).join('')) : '')
          + (L && !L.calage && this.reelSansCalage() ? bloc('Le calcul et le réel des mois passés', p(esc(CALCUL_ET_REEL))) : '')
          // Évolution 54 (d) : les mêmes deux phrases que le « ? » de la Synthèse et de « Comparer ».
          + bloc('Les heures sup', p('Les heures sup sont indicatives : elles montrent une équipe trop chargée pour sa présence. Elles ne montrent ni les absences ni les imprévus.'))
          + bloc('Les courbes', p('Les flèches gauche et droite lisent un jour ; la bulle dit ses valeurs.'))
          + (m ? bloc('La mesure : ' + m.nom, m.note ? `<p class="pv-p-texte pv-note-mesure">${esc(m.note)}</p>` : p('Le choix « Mesure » de « Par service » change la petite courbe, la moyenne et le jour le plus chargé.')) : '') };
    }

    /** La mesure choisie, parmi celles que la période montre. */
    mesureChoisie() {
      const b = this.resultat.bilan, mesures = MESURES.filter(x => !x.office || avecOffice(b));
      return mesures.find(x => x.id === this.mesure) || mesures[0];
    }

    /**
     * Le détail d'un jour de travail : ses équipes, et ses compagnies, service par service. Évolution 44 (e) : le service
     * est un groupe de rangées (un `tbody` et son `th scope="rowgroup"`, comme dans « Commandes »), plus une colonne ; sept
     * colonnes au plus (règle 8) : Équipe, Vols du, Personnes, Homme-heures, Heures sup, Retard. « Besoin exact » et
     * « Charge (ETP) » ont quitté ce tableau : ils se lisent dans la feuille « Équipes » du classeur de la période, et dans
     * la mesure de « Par service ». « Lots en retard » et « Retard max » tiennent dans une case, « Retard ».
     */
    detail(w, b) {
      const nomEquipe = new Map(b.equipes.map(e => [e.id, e])), nomService = new Map(b.services.map(s => [s.id, s.nom]));
      const ns = id => nomService.get(id) || id;
      const eq = Object.entries(w.equipes).map(([id, x]) => ({ id, ...x, nom: (nomEquipe.get(id) || {}).nom || id }))
        .sort((x, y) => (nomService.get(x.service) || '').localeCompare(nomService.get(y.service) || '') || x.nom.localeCompare(y.nom));
      const cies = Object.entries(w.services).flatMap(([s, x]) => Object.entries(x.compagnies || {}).map(([cie, c]) => ({ service: s, cie, ...c })))
        .sort((x, y) => (nomService.get(x.service) || '').localeCompare(nomService.get(y.service) || '') || x.cie.localeCompare(y.cie));
      const equipe = x => `<tr data-pv-equipe="${esc(x.id)}"><th scope="row">${esc(x.nom)}${'ouverte' in x ? ' <small>' + (x.ouverte ? 'nuit ouverte' : 'nuit fermée') + '</small>' : ''}</th>
            <td>${PE().dateCourte(x.vols)}</td><td class="pv-n">${nombre(x.personnes, 0)}</td><td class="pv-n">${heuresEntieres(x.hommeMinutes)}</td>
            <td class="pv-n">${duree(x.heuresSup)}</td><td class="pv-n pv-retard">${retardDeLEquipe(x.lotsEnRetard, x.retardMax)}</td></tr>`;
      const compagnie = c => `<tr data-pv-cie="${esc(c.service + '|' + c.cie)}"><th scope="row">${esc(c.cie)}</th><td class="pv-n">${nombre(c.commandes, 0)}</td>
            <td class="pv-n">${nombre(c.vols, 0)}</td><td class="pv-n">${nombre(c.pax, 0)}</td><td class="pv-n">${heuresEntieres(c.hommeMinutes)}</td>
            <td class="pv-n">${duree(c.retardMax)}</td></tr>`;
      return `<div class="pv-detail-corps"><div class="table-scroll"><table class="svc-table pv-equipes"><caption>Par équipe</caption>
          <thead><tr><th scope="col">Équipe</th><th scope="col">Vols du</th><th scope="col">Personnes</th>
            <th scope="col">Homme-heures</th><th scope="col">Heures sup (heures × personnes) <span class="pv-indicatif">indicatif</span></th><th scope="col">Retard</th></tr></thead>
          ${parService(eq, ns, 6, equipe)}</table></div>
        <div class="table-scroll"><table class="svc-table pv-compagnies"><caption>Par compagnie</caption>
          <thead><tr><th scope="col">Compagnie</th><th scope="col">Commandes</th><th scope="col">Vols</th><th scope="col">Passagers</th>
            <th scope="col">Homme-heures</th><th scope="col">Retard max</th></tr></thead>
          ${parService(cies, ns, 6, compagnie)}</table></div></div>`;
    }
  }

  /**
   * Les rangées d'un tableau du détail d'un jour, service par service (évolution 44 e) : un `tbody` par service, dans
   * l'ordre de `l` (déjà rangée par service), ouvert par le nom du service sur toute la largeur (`n` colonnes).
   */
  function parService(l, nomDe, n, rangee) {
    const groupes = [];
    for (const x of l) { const g = groupes[groupes.length - 1]; if (g && g.service === x.service) g.l.push(x); else groupes.push({ service: x.service, l: [x] }); }
    return groupes.map(g => `<tbody data-pv-service="${esc(g.service)}"><tr class="pv-groupe"><th scope="rowgroup" colspan="${n}">${esc(nomDe(g.service))}</th></tr>${g.l.map(rangee).join('')}</tbody>`).join('');
  }
  /**
   * « Retard » d'une équipe un jour (évolution 44 e) : ses lots en retard et le plus long retard, dans une case (« 2 lots,
   * jusqu'à 1 h 10 », qui passe à la ligne après la virgule) ; « — » sans retard.
   */
  function retardDeLEquipe(lots, max) {
    const bout = t => '<span class="pv-insecable">' + esc(t) + '</span>';
    const long = Number.isFinite(max) && max > 0 ? 'jusqu’à ' + duree(max) : '';
    if (lots > 0) return long ? bout(nombre(lots, 0) + (lots >= 2 ? ' lots,' : ' lot,')) + ' ' + bout(long) : bout(nombre(lots, 0) + (lots >= 2 ? ' lots' : ' lot'));
    return long ? bout(long) : '—';
  }

  /**
   * Derrière le « ? », avec un calage utilisé (RETOUCHE 51.1 a 5) : ce que le second nombre compte et que le premier ne
   * compte pas, d'après moteur/reel.js (`simuleDe` : la charge des services d'un groupe, son encadrement, ses chauffeurs ;
   * 0 hors simulation) et moteur/calage-periode.js (`prevuDesJours` : la formule de chaque groupe sur son simulé, la somme
   * des groupes) ; « Personnes » : les personnes des équipes de tous les services (moteur/periode.js), sans l'encadrement
   * ni les chauffeurs.
   */
  const DEUX_NOMBRES = [
    '« D’après les heures réelles » compte ce que « Personnes » ne compte pas : pour chaque groupe de rôles du calage, la formule apprise sur les heures réelles de vos mois passés, appliquée au travail calculé de ses services, en ETP ; l’encadrement et les chauffeurs quand un groupe les relie ; les groupes hors simulation, comme les mois passés.',
    'Il ne compte pas, lui, les services qu’aucun groupe ne relie, ni ce que les personnes des équipes ajoutent à leur charge en ETP.'];
  /**
   * Le bloc « Les deux nombres de personnes », pour un calage (`c` : PL.couverture(…)) : avec un calage partiel, la
   * seconde phrase nomme les services qu'aucun groupe ne relie, trois au plus, puis « et N autres » (évolution 44 d).
   */
  const deuxNombres = c => (c && c.partiel && c.manquent && c.manquent.length
    ? [DEUX_NOMBRES[0], 'Il ne compte pas, lui, les services qu’aucun groupe ne relie (ici : ' + PL().manquentEnMots(c.manquent) + '), ni ce que les personnes des équipes ajoutent à leur charge en ETP.']
    : DEUX_NOMBRES);

  /**
   * Derrière le « ? », sans calage utilisé, quand la courbe du calcul et du réel des mois passés est là (évolution 44 b 4) :
   * les deux courbes partagent un seul axe, mais ne comptent pas la même chose. D'après moteur/reel.js (`comparer` : le
   * réel de l'unité est la somme de toutes les lignes de la correspondance, hors simulation comprise ; l'encadrement et
   * les chauffeurs y ont leurs lignes, `simuleDe`) ; « Personnes » : les personnes des équipes de tous les services
   * (moteur/periode.js), sans l'encadrement ni les chauffeurs.
   */
  const CALCUL_ET_REEL = 'Le réel des mois passés, en ETP, compte aussi l’encadrement, les chauffeurs et les rôles hors simulation, que « Personnes » ne compte pas ; une part de l’écart entre les deux courbes vient de là.';

  /**
   * Ce que vaut le calage utilisé, dans l'en-tête (RETOUCHE 51.1 b) : les mots et la classe de son état dans la liste des
   * calages de la page « Calage » (calage-page.js, `etatDuCalage`, ETATS_CLASSE ; la couleur d'état de calage-page.css,
   * toujours avec ses mots).
   */
  const VERDICTS = { tient: { mots: 'tient les seuils', classe: 'ok' }, non: { mots: 'ne tient pas les seuils', classe: 'non' }, refaire: { mots: 'à refaire', classe: 'refaire' } };
  /** Le code de ce que vaut un calage (« tient », « non », « refaire ») ; null sans calage, ou d'une ligne sans verdict. */
  const verdictDuCalage = c => (!c ? null : c.aRefaire ? 'refaire' : Object.prototype.hasOwnProperty.call(VERDICTS, c.verdict) ? c.verdict : null);

  /** Le mot court de la barre « Journée de vols » pour un état de la période ; `p` : { fait, total } pendant le calcul. */
  function motDeLaBarre(etat, p) {
    if (etat === 'en-cours') return 'simulation en cours' + (p && p.total ? ', ' + Math.min(p.fait + 1, p.total) + ' sur ' + p.total : '');
    return { 'a-jour': 'période simulée', 'a-relancer': 'période à relancer' }[etat] || 'période non simulée';
  }

  const api = { VuePeriode, MESURES, valeurService, valeurUnite, lignesDeCumul, comptesDesJours, servicesOrdonnes, motDeLaBarre };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyPeriodeVue = api;
})(typeof window !== 'undefined' ? window : globalThis);
