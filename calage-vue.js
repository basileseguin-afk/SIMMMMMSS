/* ==========================================================================
 *  RÉEL ET CALAGE — dans la page Période (banc d'essai de la version 1,
 *  évolution 11 — docs/BANC_ESSAI.md § 10)
 *  ------------------------------------------------------------------------
 *  Le réel par jour et par rôle s'importe ici (CSV ou classeur) ; une
 *  correspondance range les rôles en lignes, chacune couvrant des services,
 *  l'encadrement d'un service, des chauffeurs, ou rien ; la comparaison
 *  montre, ligne par ligne et mois par mois, le réel, le simulé et l'écart.
 *  Le calcul est celui de l'outil (moteur/reel.js) ; le classeur aussi
 *  (echanges-calage.js).
 *
 *  ⚠ Les heures réelles restent en mémoire, le temps de la page. La
 *  sauvegarde ne garde que des réglages (« ory-calage-v1 ») : la
 *  correspondance, les jours et les cellules écartés, les cellules
 *  réintégrées.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const R = () => root.OrlyReel, T = () => root.OrlyTableur, C = () => root.OrlyCalagePeriode, N = () => root.OrlyCalageNuage;
  const PE = () => root.OrlyPeriode, PL = () => root.OrlyPlanning, CT = () => root.OrlyCalageTravail;
  // Évolution 19 (a) : ce que le calage du moteur dit (une formule, un statut, une raison) s'affiche avec les mots de la page.
  const esc = s => String(s == null ? '' : root.OrlyMotsMoteur.dire(s)).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // « + 0 » : un −0 (un biais négatif arrondi) s'écrit 0.
  const nombre = (x, k = 2) => (x == null || !Number.isFinite(x) ? '—' : (Math.round(x * 10 ** k) / 10 ** k + 0).toLocaleString('fr-FR', { maximumFractionDigits: k }));
  const dateFr = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const MAX_REEL = 50 * 1024 * 1024;
  /** Les heures d'un ETP que la correspondance propose quand rien n'est réglé (évolution 15 d). */
  const BASE_PROPOSEE = Object.freeze({ titulaires: 7.5, interim: 7 });
  const COUVRE = [['services', 'Des services'], ['encadrement', 'L’encadrement d’un service'], ['camion', 'Les chauffeurs camion'], ['vl', 'Les chauffeurs VL'], ['hors', 'Hors simulation']];

  class VueCalage {
    /* a = {
     *   bilan()         — le bilan de la période simulée et à jour, ou null
     *   periode()       — { debut, fin } de cette période, ou null
     *   services()      — [{ id, nom }] : les services de l'unité
     *   reglages()      — les réglages gardés (ory-calage-v1), ou null ; enregistrer(r) — les garder
     *   notifier(texte)
     *   signature(correspondance) — l'empreinte de ce que suppose un calage (barème, équipes, correspondance)
     *   appliquerTravail(services, k) → avant ; annulerTravail(avant) — le travail des services × k au barème, et le retour
     *   journee()       — la journée affichée en jour de travail (moteur/calage-periode.js, jourDeLaJournee), ou null
     *   ateliers()      — les équipes de l'unité (pour lire un planning)
     *   periodeDuRejeu() — { unite, vols, options } : la période à rejouer avec le planning ; signaturePeriode() — ce qui la rend « à relancer »
     *   apres()         — après chaque rendu (facultatif) : la courbe de la page Période montre le réel (évolution 15 d)
     * } */
    constructor(a) {
      this.a = a; this.lu = null; this.fichier = null; this.erreur = null; this.erreurCorrespondance = null; this.rapport = null;
      const r = this.relire();
      this.correspondance = r.correspondance; this.decisions = r.decisions;
      this.politique = r.politique || null; this.applications = r.applications || [];
      // Le planning, le rejeu et le calage du travail (évolution 11 f) : en mémoire, le temps de la page.
      this.planning = null; this.fichierPlanning = null; this.erreurPlanning = null; this.rejeu = null; this.travail = null; this.calcul = null;
      this.box = null;
      // Le rapport du calage (évolution 17 c) : les lignes dépliées, et la part laissée de côté dans le nuage de chacune ; le temps de la page.
      this.ouvertes = new Set(); this.partsNuage = new Map();
      // Les données de chaque nuage dessiné : calculées au rendu, relues au survol.
      this.nuages = new Map();
    }
    /**
     * Les réglages gardés, relus ; vides s'ils sont illisibles. Rien de réglé (évolution 15 d) : la correspondance propose
     * 7,5 h par ETP titulaire et 7 h par ETP intérimaire, sans l'enregistrer (le premier changement l'enregistre avec la
     * correspondance) ; un réglage enregistré garde ses bases (sans bases, celles du moteur, 7 h), et un réglage enregistré
     * illisible se relit vide, avec celles du moteur.
     */
    relire() {
      try {
        const garde = this.a.reglages ? this.a.reglages() : null, r = R().validerReglages(garde);
        if (garde === null || garde === undefined) r.correspondance.bases.defaut = { ...BASE_PROPOSEE };
        return r;
      } catch (e) { return R().validerReglages(null); }
    }
    enregistrer() {
      if (this.a.enregistrer) this.a.enregistrer({ correspondance: this.correspondance, decisions: this.decisions,
        ...(this.politique ? { politique: this.politique } : {}), ...(this.applications.length ? { applications: this.applications } : {}) });
    }
    /** Redessiner seulement si la période a changé (un autre calcul, ou « à relancer ») : ses propres gestes redessinent d'eux-mêmes. */
    rafraichir() {
      const b = this.a.bilan();
      if (b === this.dernierBilan && this.box) return;
      this.dernierBilan = b; this.rendre();
    }
    attacher(box) {
      if (!box || box === this.box) return;
      this.box = box;
      box.addEventListener('click', e => this.clic(e));
      box.addEventListener('change', e => this.choix(e));
      // Le rapport du calage (évolution 17 c) : une ligne dépliée le reste au rendu suivant ; le nuage dit le jour survolé.
      box.addEventListener('toggle', e => {
        const li = e.target.closest && e.target.closest('[data-cal-rapport]'); if (!li || e.target.tagName !== 'DETAILS') return;
        if (e.target.open) this.ouvertes.add(li.dataset.calRapport); else this.ouvertes.delete(li.dataset.calRapport);
      }, true);
      box.addEventListener('pointermove', e => this.survolerNuage(e));
      box.addEventListener('pointerleave', e => this.survolerNuage(e), true);
    }

    /* ---- le réel --------------------------------------------------------- */

    async importer(fichier) {
      if (!fichier) return;
      try {
        this.lu = R().lireReel(await T().lireFichier(fichier, MAX_REEL));
        this.fichier = fichier.name; this.erreur = null; this.erreurCorrespondance = null;
        const jours = [...new Set(this.lu.lignes.map(l => l.date))].sort();
        this.a.notifier('Réel importé : ' + this.lu.lignes.length + ' lignes, du ' + dateFr(jours[0]) + ' au ' + dateFr(jours[jours.length - 1]) + '.');
      } catch (e) { this.erreur = 'Réel refusé — ' + e.message.replace(/[.\s]*$/, '') + '. Rien n’a été remplacé.'; }
      this.rendre();
    }
    /* ---- le planning, le rejeu, le calage du travail (évolution 11 f) ---- */

    async importerPlanning(fichier) {
      if (!fichier) return;
      try {
        const p = PL().lirePlanning(await T().lireFichier(fichier, MAX_REEL), { services: this.a.services(), ateliers: this.a.ateliers ? this.a.ateliers() : [] });
        this.planning = p; this.fichierPlanning = fichier.name; this.erreurPlanning = null; this.rejeu = null; this.travail = null;
        this.a.notifier('Planning importé : ' + p.lignes + ' lignes, ' + p.dates.length + ' jours de vols, du ' + dateFr(p.dates[0]) + ' au ' + dateFr(p.dates[p.dates.length - 1]) + '.');
      } catch (e) { this.erreurPlanning = 'Planning refusé — ' + e.message.replace(/[.\s]*$/, '') + '. Rien n’a été remplacé.'; }
      this.rendre();
    }
    /** Ce qu'un rejeu suppose : la période (sa signature) et le planning. */
    cleDuRejeu() {
      return (this.a.signaturePeriode ? this.a.signaturePeriode() : '') + '|' + (this.planning ? C().empreinte(JSON.stringify(this.planning.jours)) : '');
    }
    /** Ce qu'un calage du travail suppose de plus : le réel, ses décisions, la correspondance. */
    cleDuTravail() {
      return this.cleDuRejeu() + '|' + C().empreinte(JSON.stringify([this.lu ? this.lu.lignes : null, this.decisions, this.correspondance]));
    }
    /**
     * Lance un calcul jour par jour, avec sa progression et « Annuler » : le rejeu de la période avec le planning
     * (moteur/periode.js), ou le calage du travail (moteur/calage-travail.js), qui la rejoue facteur après facteur.
     */
    lancerCalcul(type) {
      if (this.calcul || !this.planning) return;
      const x = this.a.periodeDuRejeu ? this.a.periodeDuRejeu() : null;
      if (!x || !x.vols) { this.erreurPlanning = 'Importez un programme de vols daté : le rejeu joue une période.'; this.rendre(); return; }
      let p;
      try {
        p = type === 'rejeu' ? PE().creerPeriode(x.unite, x.vols, { ...x.options, planning: this.planning })
          : CT().creerCalageTravail({ unite: x.unite, vols: x.vols, planning: this.planning, controle: this.controle(), correspondance: this.correspondance, options: x.options,
            services: this.a.services().map(s => s.id) });
      } catch (e) { this.erreurPlanning = (type === 'rejeu' ? 'Rejeu impossible — ' : 'Calage du travail impossible — ') + e.message.replace(/[.\s]*$/, '') + '.'; this.rendre(); return; }
      const c = this.calcul = { type, p, cle: type === 'rejeu' ? this.cleDuRejeu() : this.cleDuTravail() };
      this.erreurPlanning = null;
      // Chaque pas joue quelques journées, puis rend la main : la page reste vivante, Annuler répond.
      const pas = () => {
        if (this.calcul !== c) return;
        try { for (let k = 0; k < 3 && !p.fini; k++) p.suivant(); }
        catch (e) { this.calcul = null; this.erreurPlanning = 'Calcul arrêté — ' + e.message; this.rendre(); return; }
        if (!p.fini) { this.rendreProgression(); setTimeout(pas, 0); return; }
        this.calcul = null;
        if (type === 'rejeu') {
          this.rejeu = { resultat: p.resultat(), cle: c.cle };
          this.a.notifier('Rejeu fait : ' + this.rejeu.resultat.periode.rejeu.joursAvecPlanning + ' jours de vols avec leur planning.');
        } else {
          this.travail = { ...p.resultat(), cle: c.cle };
          const n = this.travail.lignes.filter(l => l.cale && l.accepte).length;
          this.a.notifier('Calage du travail fait : ' + n + ' ligne' + (n > 1 ? 's' : '') + ' avec un facteur accepté.');
        }
        this.rendre();
      };
      this.rendre(); setTimeout(pas, 0);
    }
    annulerCalcul() {
      if (!this.calcul) return;
      const t = this.calcul.type; this.calcul = null; this.rendre();
      this.a.notifier(t === 'rejeu' ? 'Rejeu annulé.' : 'Calage du travail annulé.');
    }
    /** La progression du calcul, sans tout redessiner. */
    rendreProgression() {
      const el = this.box && this.box.querySelector('[data-cal-progression]'), c = this.calcul;
      if (!el || !c) return;
      el.max = c.p.total; el.value = c.p.fait;
      const t = this.box.querySelector('[data-cal-progression-texte]');
      if (t) t.textContent = c.p.fait + ' / ' + c.p.total + ' journées jouées';
    }
    /** La comparaison du rejeu au réel (les heures supp jour par jour, les nuits de plonge, les lots en retard), ou null. */
    comparaisonRejeu() {
      const c = this.controle();
      if (!this.rejeu || !c) return null;
      try { return R().comparer(this.rejeu.resultat.bilan, c, this.correspondance, { rejeu: true, services: this.a.services().map(s => s.id) }); }
      catch (e) { return null; }
    }
    /** « Appliquer au barème » le facteur de travail d'une ligne (accepté) : ses services × k, comme un × a de la politique. */
    appliquerFacteurDeTravail(nom) {
      const t = this.travail && this.travail.cle === this.cleDuTravail() && this.travail.lignes.find(x => x.nom === nom && x.cale && x.accepte && !x.applique);
      const l = this.correspondance.lignes.find(x => x.nom === nom);
      if (!t || !l || !l.services) return;
      const refus = this.refusAppliquer({ services: t.services, parametres: { a: t.facteur } }, l);
      const comp = refus ? null : this.comparaison();
      const erreursAvant = comp ? Object.fromEntries(comp.lignes.map(x => [x.nom, x.periode.mae]).filter(([, e]) => Number.isFinite(e))) : {};
      const r = refus ? null : this.a.appliquerTravail(l.services, t.facteur);
      if (refus || r.refus) { this.a.notifier(nom + ' : pas appliqué — ' + (refus || r.refus) + '.'); this.rendre(); return; }
      this.applications.push({ ligne: nom, services: l.services.slice(), a: t.facteur, date: new Date().toISOString(), avant: r.avant, erreursAvant, source: 'travail' });
      t.applique = true; this.enregistrer();
      this.a.notifier(nom + ' : travail × ' + nombre(t.facteur, 2) + ' aux temps par vol (calage du travail). La période est à relancer.');
      this.rendre();
    }

    /** Le réel contrôlé, avec les décisions ; null sans réel. */
    controle() { return this.lu ? R().controler(this.lu, this.decisions) : null; }
    /** La comparaison, ou null (sans réel, sans période à jour, ou une correspondance refusée). */
    comparaison() {
      const b = this.a.bilan(), c = this.controle();
      if (!b || !c) return null;
      try { const x = R().comparer(b, c, this.correspondance, { services: this.a.services().map(s => s.id) }); this.erreurComparaison = null; return x; }
      catch (e) { this.erreurComparaison = e.message; return null; }
    }

    /* ---- la correspondance ------------------------------------------------- */

    /** Un changement de la correspondance : relu par le validateur, gardé ; refusé, l'état reste et le refus se lit. */
    changerCorrespondance(f) {
      const brouillon = JSON.parse(JSON.stringify(this.correspondance));
      f(brouillon);
      try {
        this.correspondance = R().validerCorrespondance(brouillon, { services: this.a.services().map(s => s.id) });
        this.erreurCorrespondance = null; this.enregistrer();
      } catch (e) { this.erreurCorrespondance = 'Refusé — ' + e.message.replace(/^correspondance : /, ''); }
      this.rendre();
    }
    changerDecisions(f) {
      const d = JSON.parse(JSON.stringify(this.decisions));
      f(d);
      this.decisions = R().validerDecisions(d); this.enregistrer(); this.rendre();
    }
    /** Ce qu'une ligne couvre, depuis le choix de la page. */
    static couvrir(l, quoi, services) {
      for (const k of ['services', 'encadrement', 'chauffeurs', 'hors']) delete l[k];
      if (quoi === 'services') l.services = services && services.length ? services : [];
      else if (quoi === 'encadrement') l.encadrement = services && services[0];
      else if (quoi === 'camion' || quoi === 'vl') l.chauffeurs = quoi;
      else l.hors = true;
    }
    nouveauNom(base) {
      const noms = new Set(this.correspondance.lignes.map(l => l.nom));
      let n = base, k = 2;
      while (noms.has(n)) n = base + ' ' + k++;
      return n;
    }
    exporterCorrespondance() {
      const json = JSON.stringify({ ...this.correspondance, decisions: this.decisions }, null, 2);
      T().telecharger('ory-correspondance.json', json, 'application/json');
    }
    async importerCorrespondance(fichier) {
      if (!fichier) return;
      try {
        if (fichier.size > 1024 * 1024) throw new Error('fichier trop volumineux (1 Mo au plus).');
        let brut;
        try { brut = JSON.parse(await fichier.text()); } catch (e) { throw new Error('ce n’est pas un fichier JSON lisible.'); }
        const c = R().validerCorrespondance(brut, { services: this.a.services().map(s => s.id) });
        const d = brut && brut.decisions !== undefined ? R().validerDecisions(brut.decisions) : this.decisions;
        this.correspondance = c; this.decisions = d; this.erreurCorrespondance = null; this.enregistrer();
        this.a.notifier('Correspondance importée : ' + c.lignes.length + ' ligne' + (c.lignes.length > 1 ? 's' : '') + '.');
      } catch (e) { this.erreurCorrespondance = 'Correspondance refusée — ' + e.message.replace(/^correspondance : /, ''); }
      this.rendre();
    }
    async exporterClasseur() {
      const c = this.comparaison(); if (!c) return;
      const p = this.a.periode ? this.a.periode() : null;
      // Le rejeu et le calage du travail (évolution 11 f), s'ils sont faits.
      const octets = T().ecrireClasseur(root.OrlyEchangesCalage.calageVersClasseur({ comparaison: c, reel: this.controle(), rapport: this.rapport,
        ...(this.rejeu && this.rejeu.cle === this.cleDuRejeu() ? { rejeu: this.comparaisonRejeu() } : {}),
        ...(this.travail && this.travail.cle === this.cleDuTravail() ? { travail: this.travail } : {}) },
        { periode: p || {}, reel: this.fichier, correspondance: 'la page', calculeLe: new Date() }));
      // Compressé (correction 16 c), quand le navigateur le sait ; sinon tel quel.
      const Z = root.OrlyClasseurCompresse;
      T().telecharger('ory-calage' + (p ? '-' + p.debut + '-au-' + p.fin : '') + '.xlsx', Z ? await Z.compresser(octets) : octets);
    }

    /** Le calage de chaque ligne (moteur/calage-periode.js) : le même que l'outil. */
    caler() {
      const c = this.comparaison(); if (!c) return;
      this.rapport = { cle: this.cleComparaison, ...C().caler(c) };
      const n = this.rapport.lignes.filter(l => l.cale && !['moteur', 'constante'].includes(l.retenu.modele)).length;
      this.a.notifier('Calage fait : ' + n + ' ligne' + (n > 1 ? 's' : '') + ' sur ' + this.rapport.lignes.length + ' avec un modèle accepté.');
      this.rendre();
    }

    /* ---- la politique d'effectif (évolution 11 d) ------------------------- */

    /** Garder le calage comme politique d'effectif : par ligne, le modèle, ses paramètres et σ ; aucune heure réelle. */
    garder() {
      if (!this.rapport) return;
      // La période apprise : du premier au dernier jour comparé (ceux qui ont du réel), sinon la période simulée.
      const comp = this.comparaison(), jours = comp ? comp.jours : [];
      const p = jours.length ? { debut: jours[0], fin: jours[jours.length - 1] } : this.a.periode ? this.a.periode() : null;
      this.politique = C().politiqueDe(this.rapport, { date: new Date().toISOString(), periode: p, signature: this.a.signature(this.correspondance),
        correspondance: this.correspondance });
      this.enregistrer();
      this.a.notifier('Politique d’effectif gardée : ' + this.politique.lignes.length + ' ligne' + (this.politique.lignes.length > 1 ? 's' : '') + '.');
      this.rendre();
    }
    /** Le prévu calé des jours de travail de la période (le bilan à jour), ou null. */
    prevuPeriode() {
      const b = this.a.bilan();
      return b && this.politique ? C().prevuDesJours(this.politique, this.correspondance, b.joursTravail, R().simuleDe) : null;
    }
    /**
     * Pourquoi le × a d'une ligne ne s'applique pas au barème (null : il
     * s'applique) : il faut une comparaison à jour (pour voir ensuite si une
     * autre ligne se dégrade), les services du calage, et un travail qui suit
     * le barème tout entier.
     */
    refusAppliquer(m, l) {
      if (!this.comparaison()) return 'il faut le réel importé et la période à jour : sans comparaison, rien ne dirait ensuite si une autre ligne se dégrade';
      if (m.services && [...m.services].sort().join('|') !== [...l.services].sort().join('|')) return 'la ligne ne couvre plus les services du calage : calez-la à nouveau';
      return this.a.verifierTravail ? this.a.verifierTravail(l.services, m.parametres.a) : null;
    }
    /** « Appliquer au barème » le × a d'une ligne : ses services × a ; la période devient « à relancer ». */
    appliquer(nom) {
      const m = this.politique && this.politique.lignes.find(x => x.nom === nom), l = this.correspondance.lignes.find(x => x.nom === nom);
      if (!m || m.modele !== 'x-a' || m.applique || !l || !l.services) return;
      const refus = this.refusAppliquer(m, l);
      // Les erreurs d'avant, prises avant que le barème change (la comparaison ne vaut plus ensuite).
      const comp = refus ? null : this.comparaison();
      const erreursAvant = comp ? Object.fromEntries(comp.lignes.map(x => [x.nom, x.periode.mae]).filter(([, e]) => Number.isFinite(e))) : {};
      const r = refus ? null : this.a.appliquerTravail(l.services, m.parametres.a);
      if (refus || r.refus) { this.a.notifier(nom + ' : pas appliqué — ' + (refus || r.refus) + '.'); return this.rendre(); }
      this.applications.push({ ligne: nom, services: l.services.slice(), a: m.parametres.a, date: new Date().toISOString(), avant: r.avant, erreursAvant, modele: m });
      // Le facteur est maintenant dans le barème : le prévu calé de la ligne ne le compte pas deux fois (a = 1 jusqu'au prochain calage).
      this.politique = { ...this.politique, lignes: this.politique.lignes.map(x => (x === m ? C().ligneAppliquee(m) : x)) };
      this.enregistrer();
      this.a.notifier(nom + ' : travail × ' + nombre(m.parametres.a, 3) + ' aux temps par vol. La période est à relancer, puis un nouveau calage doit trouver a ≈ 1.');
      this.rendre();
    }
    /** « Annuler » une application : la plus récente d'abord, quand deux touchent un même service. */
    annulerApplication(i) {
      const x = this.applications[i]; if (!x || !C().annulable(this.applications, i)) return;
      this.a.annulerTravail(x.avant);
      // Le modèle de la ligne revient, s'il est encore celui que l'application a laissé.
      if (this.politique && x.modele) this.politique = { ...this.politique,
        lignes: this.politique.lignes.map(m => (m.nom === x.ligne && m.applique ? x.modele : m)) };
      // Un facteur du calage du travail annulé : il peut s'appliquer de nouveau.
      if (x.source === 'travail' && this.travail) for (const l of this.travail.lignes) if (l.nom === x.ligne) delete l.applique;
      this.applications.splice(i, 1); this.enregistrer();
      this.a.notifier(x.ligne + ' : les temps par vol d’avant sont rétablis.');
      this.rendre();
    }

    /* ---- les gestes ------------------------------------------------------ */

    clic(e) {
      const b = e.target.closest('[data-cal]'); if (!b) return;
      const f = b.dataset.cal, i = +b.dataset.ligne;
      if (f === 'choisir') { const x = document.getElementById(b.dataset.pour); if (x) x.click(); }
      else if (f === 'modele') T().telecharger('reel-modele.csv', R().modeleCsv(), 'text/csv;charset=utf-8');
      else if (f === 'ajouter') this.changerCorrespondance(c => c.lignes.push({ nom: this.nouveauNom('Nouvelle ligne'), roles: [], hors: true }));
      else if (f === 'ligne-role') this.changerCorrespondance(c => c.lignes.push({ nom: this.nouveauNom(b.dataset.role), roles: [b.dataset.role], hors: true }));
      else if (f === 'supprimer') this.changerCorrespondance(c => c.lignes.splice(i, 1));
      else if (f === 'retirer-role') this.changerCorrespondance(c => { c.lignes[i].roles = c.lignes[i].roles.filter(r => r !== b.dataset.role); });
      else if (f === 'exporter-correspondance') this.exporterCorrespondance();
      else if (f === 'exporter') this.exporterClasseur();
      else if (f === 'caler') this.caler();
      else if (f === 'garder') this.garder();
      else if (f === 'oublier') { this.politique = null; this.enregistrer(); this.rendre(); }
      else if (f === 'appliquer') this.appliquer(b.dataset.nom);
      else if (f === 'annuler-application') this.annulerApplication(+b.dataset.i);
      else if (f === 'modele-planning') T().telecharger('planning-modele.csv', PL().modeleCsv({ services: this.a.services(), ateliers: this.a.ateliers ? this.a.ateliers() : [] }), 'text/csv;charset=utf-8');
      else if (f === 'rejouer') this.lancerCalcul('rejeu');
      else if (f === 'caler-travail') this.lancerCalcul('travail');
      else if (f === 'annuler-calcul') this.annulerCalcul();
      else if (f === 'appliquer-travail') this.appliquerFacteurDeTravail(b.dataset.nom);
      else if (f === 'reintegrer') this.changerDecisions(d => { d.reintegres.push(b.dataset.cle); });
      else if (f === 'retablir') this.changerDecisions(d => { d.ecartes.cellules = d.ecartes.cellules.filter(k => k !== b.dataset.cle); });
      else if (f === 'retablir-jour') this.changerDecisions(d => { d.ecartes.jours = d.ecartes.jours.filter(k => k !== b.dataset.date); });
      else if (f === 'ecarter-jour') this.changerDecisions(d => { d.ecartes.jours.push(b.dataset.date); });
      else if (f === 'ecarter-mois') this.changerDecisions(d => {
        for (const x of new Set(this.lu.lignes.filter(l => l.date.startsWith(b.dataset.mois)).map(l => l.date))) d.ecartes.jours.push(x);
      });
    }
    choix(e) {
      const t = e.target, i = +t.dataset.ligne;
      if (t.id === 'calage-reel') { this.importer(t.files[0]); t.value = ''; return; }
      if (t.id === 'calage-correspondance') { this.importerCorrespondance(t.files[0]); t.value = ''; return; }
      if (t.id === 'calage-planning') { this.importerPlanning(t.files[0]); t.value = ''; return; }
      // La part laissée de côté dans le nuage d'une ligne : seul son nuage se redessine.
      if (t.dataset.calPart !== undefined) {
        this.partsNuage.set(t.dataset.calPart, t.value);
        const figure = t.closest('[data-cal-nuage]'), l = this.rapport && this.rapport.lignes.find(x => x.nom === t.dataset.calPart);
        if (figure && l) { figure.outerHTML = this.rendreNuage(l); const choix = this.box.querySelector('[data-cal-part="' + CSS.escape(l.nom) + '"]'); if (choix) choix.focus(); }
        return;
      }
      const f = t.dataset.calChamp; if (!f) return;
      if (f === 'nom') this.changerCorrespondance(c => { c.lignes[i].nom = t.value; });
      else if (f === 'ajout-role' && t.value) this.changerCorrespondance(c => { c.lignes[i].roles.push(t.value); });
      else if (f === 'couvre') {
        const premier = (this.a.services()[0] || {}).id;
        if ((t.value === 'services' || t.value === 'encadrement') && !premier) { this.erreurCorrespondance = 'Aucun service dans l’unité : rien à couvrir.'; this.rendre(); return; }
        this.changerCorrespondance(c => VueCalage.couvrir(c.lignes[i], t.value, t.value === 'services' || t.value === 'encadrement' ? [premier] : null));
      }
      else if (f === 'service') this.changerCorrespondance(c => {
        const l = c.lignes[i];
        if (l.encadrement !== undefined) l.encadrement = t.value;
        else l.services = t.checked ? [...new Set(l.services.concat([t.value]))] : l.services.filter(s => s !== t.value);
      });
      else if (f === 'base-titulaires' || f === 'base-interim') this.changerCorrespondance(c => {
        const role = t.dataset.role || 'defaut', b = c.bases[role] = c.bases[role] || { ...c.bases.defaut };
        b[f === 'base-titulaires' ? 'titulaires' : 'interim'] = +String(t.value).replace(',', '.');
      });
      else if (f === 'base-role' && t.value) this.changerCorrespondance(c => { c.bases[t.value] = { ...c.bases.defaut }; });
    }

    /* ---- le rendu ---------------------------------------------------------- */

    /** Redessiner la vue. Retirer le champ qui a le focus déclenche son « change » pendant le rendu : le rendu qu'il demande se fait juste après. */
    rendre() {
      if (this.enRendu) { this.aRefaire = true; return; }
      this.enRendu = true;
      try { this.rendreMaintenant(); } finally { this.enRendu = false; }
      if (this.aRefaire) { this.aRefaire = false; this.rendre(); }
    }
    rendreMaintenant() {
      const box = this.box || document.getElementById('pv-reel'); if (!box) return;
      this.attacher(box);
      const b = this.a.bilan(), ctrl = this.controle(), comp = this.comparaison();
      // Le total de l'unité, réel et simulé, jour par jour : la courbe de la page Période le montre (évolution 15 d).
      this.uniteReelle = comp ? comp.unite.jours : null;
      // Le rapport ne vaut que pour la comparaison d'où il vient : elle change, il s'efface.
      const cle = comp ? JSON.stringify([comp.lignes.map(l => [l.nom, l.jours]), comp.unite.jours]) : null;
      if (this.rapport && this.rapport.cle !== cle) this.rapport = null;
      this.cleComparaison = cle;
      const focus = VueCalage.cleDuFocus(box);
      box.innerHTML = `<div class="panneau pc-reel">
        <h2 class="pc-titre">Réel et calage</h2>
        <p class="mini-note">Comparez la période simulée aux heures réelles, rôle par rôle. Les heures réelles restent dans cette page, le temps de la page ;
          la sauvegarde ne garde que la correspondance et vos choix (jours écartés, cellules réintégrées).</p>
        <div class="pc-actions">
          <button type="button" class="btn btn-sm" data-cal="choisir" data-pour="calage-reel">Importer le réel (CSV, Excel)</button>
          <input type="file" id="calage-reel" accept=".csv,.txt,.xlsx" hidden aria-label="Le fichier du réel">
          <button type="button" class="btn btn-sm" data-cal="modele" title="Un réel fictif : trois jours, deux rôles">Modèle CSV</button>
          <button type="button" class="btn btn-sm" data-cal="choisir" data-pour="calage-planning">Importer le planning (CSV, Excel)</button>
          <input type="file" id="calage-planning" accept=".csv,.txt,.xlsx" hidden aria-label="Le fichier du planning">
          <button type="button" class="btn btn-sm" data-cal="modele-planning" title="Un planning fictif : deux jours, une équipe, une nuit">Modèle de planning</button>
          <span class="pc-etat" role="status">${this.erreur ? '<span class="pj-erreur">' + esc(this.erreur) + '</span>'
            : this.lu ? esc(this.fichier) + ' : ' + this.lu.lignes.length + ' lignes, ' + ctrl.roles.length + ' rôles, ' + ctrl.jours.length + ' jours.' : 'Aucun réel importé.'}</span>
        </div>
        ${this.rendreCorrespondance(ctrl)}
        ${ctrl ? this.rendreAnomalies(ctrl) : ''}
        ${!this.lu ? '' : !b ? '<p class="mini-note pc-attente">Simulez la période (à jour) pour comparer.</p>'
          : !this.correspondance.lignes.length ? '<p class="mini-note pc-attente">Ajoutez une ligne à la correspondance pour comparer.</p>'
          : comp ? this.rendreComparaison(comp) + this.rendreRapport(comp) : this.erreurComparaison ? `<p class="pj-erreur" role="alert">Comparaison impossible — ${esc(this.erreurComparaison)}</p>` : ''}
        ${this.rendrePolitique(b, comp)}
        ${this.rendreApplications(comp)}
        ${this.rendreRejeu()}
      </div>`;
      VueCalage.rendreFocus(box, focus);
      this.rendreJour();
      if (this.a.apres) this.a.apres();
    }
    /** Le total de l'unité du dernier rendu, jour par jour ({ date, reel, simule, ecart }), ou null sans comparaison. */
    reelDeLUnite() { return this.uniteReelle || null; }

    /** Le geste qui a le focus, pour le retrouver après le rendu. */
    static cleDuFocus(box) {
      const a = document.activeElement;
      if (!a || !box.contains(a) || a === box) return null;
      if (a.id) return '#' + a.id;
      const attrs = ['data-cal', 'data-cal-champ', 'data-ligne', 'data-role', 'data-cle', 'data-date', 'data-mois', 'data-nom', 'data-i'].filter(k => a.hasAttribute(k));
      const val = a.type === 'checkbox' ? '[value="' + CSS.escape(a.value) + '"]' : '';
      return attrs.length ? attrs.map(k => '[' + k + '="' + CSS.escape(a.getAttribute(k)) + '"]').join('') + val : null;
    }
    static rendreFocus(box, cle) {
      if (!cle) return;
      let n = null;
      try { n = box.querySelector(cle); } catch (e) { n = null; }
      if (n) n.focus();
    }

    rendreCorrespondance(ctrl) {
      const services = this.a.services(), c = this.correspondance;
      const dansUneLigne = new Set(c.lignes.flatMap(l => l.roles)), roles = ctrl ? ctrl.roles : [];
      const libres = roles.filter(r => !dansUneLigne.has(r));
      const couvre = l => (l.services ? 'services' : l.encadrement !== undefined ? 'encadrement' : l.chauffeurs || 'hors');
      const detail = (l, i) => {
        if (l.services) return `<div class="pc-services">${services.map(s => `<label><input type="checkbox" data-cal-champ="service" data-ligne="${i}" value="${esc(s.id)}"${l.services.includes(s.id) ? ' checked' : ''}>${esc(s.nom)}</label>`).join('')}</div>`;
        if (l.encadrement !== undefined) return `<select data-cal-champ="service" data-ligne="${i}" aria-label="Le service de cet encadrement">${services.map(s => `<option value="${esc(s.id)}"${s.id === l.encadrement ? ' selected' : ''}>${esc(s.nom)}</option>`).join('')}</select>`;
        return '';
      };
      const ligne = (l, i) => `<tr data-cal-ligne="${i}"><td><input value="${esc(l.nom)}" data-cal-champ="nom" data-ligne="${i}" maxlength="160" aria-label="Nom de la ligne"></td>
          <td>${l.roles.map(r => `<span class="pc-role">${esc(r)}<button type="button" class="pc-retirer" data-cal="retirer-role" data-ligne="${i}" data-role="${esc(r)}" aria-label="Retirer ${esc(r)}">×</button></span>`).join('')}
            ${libres.length ? `<select data-cal-champ="ajout-role" data-ligne="${i}" aria-label="Ajouter un rôle à ${esc(l.nom)}"><option value="">+ un rôle</option>${libres.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select>` : ''}</td>
          <td><select data-cal-champ="couvre" data-ligne="${i}" aria-label="Ce que couvre ${esc(l.nom)}">${COUVRE.map(([k, t]) => `<option value="${k}"${k === couvre(l) ? ' selected' : ''}>${t}</option>`).join('')}</select>${detail(l, i)}</td>
          <td><button type="button" class="btn btn-sm" data-cal="supprimer" data-ligne="${i}" aria-label="Supprimer la ligne ${esc(l.nom)}">Supprimer</button></td></tr>`;
      // Les heures d'un ETP, écrites à la française et montrées en entier (correction 17 d) : « 7,5 », pas un champ de nombre
      // dont les flèches coupent la valeur. La virgule et le point sont acceptés ; une valeur hors de 0 à 24 h est refusée, en la nommant.
      const heuresFr = x => String(x).replace('.', ',');
      const bases = Object.entries(c.bases).map(([role, b]) => `<label class="pc-base">${role === 'defaut' ? 'Par défaut' : esc(role)}
          <input type="text" inputmode="decimal" value="${esc(heuresFr(b.titulaires))}" data-cal-champ="base-titulaires"${role === 'defaut' ? '' : ` data-role="${esc(role)}"`} aria-label="Heures d’un ETP titulaire${role === 'defaut' ? '' : ', ' + esc(role)}"> h titulaire,
          <input type="text" inputmode="decimal" value="${esc(heuresFr(b.interim))}" data-cal-champ="base-interim"${role === 'defaut' ? '' : ` data-role="${esc(role)}"`} aria-label="Heures d’un ETP intérimaire${role === 'defaut' ? '' : ', ' + esc(role)}"> h intérim</label>`).join('');
      const sansBase = roles.filter(r => !c.bases[r]);
      return `<section class="pc-correspondance" aria-label="La correspondance">
        <h3>La correspondance</h3>
        <div class="pc-bases"><span>Un ETP :</span>${bases}${sansBase.length ? `<select data-cal-champ="base-role" aria-label="Une base pour un rôle"><option value="">+ une base pour un rôle</option>${sansBase.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select>` : ''}</div>
        ${c.lignes.length ? `<div class="table-scroll"><table class="svc-table pc-table"><thead><tr><th scope="col">Ligne</th><th scope="col">Rôles du réel</th><th scope="col">Couvre</th><th scope="col"></th></tr></thead>
          <tbody>${c.lignes.map(ligne).join('')}</tbody></table></div>` : '<p class="mini-note">Aucune ligne : ajoutez-en une, ou partez d’un rôle du réel.</p>'}
        ${this.erreurCorrespondance ? `<p class="pj-erreur pc-refus" role="alert">${esc(this.erreurCorrespondance)}</p>` : ''}
        <div class="pc-actions"><button type="button" class="btn btn-sm" data-cal="ajouter">+ Ajouter une ligne</button>
          <button type="button" class="btn btn-sm" data-cal="choisir" data-pour="calage-correspondance">Importer (JSON)</button>
          <input type="file" id="calage-correspondance" accept=".json" hidden aria-label="Le fichier de la correspondance">
          <button type="button" class="btn btn-sm" data-cal="exporter-correspondance">Exporter (JSON)</button></div>
        ${libres.length ? `<p class="pc-libres"><b>Rôles sans ligne</b> (pas comptés) : ${libres.map(r => `<button type="button" class="pc-role pc-libre" data-cal="ligne-role" data-role="${esc(r)}" title="Une ligne pour ce rôle">${esc(r)} +</button>`).join(' ')}</p>` : ''}
      </section>`;
    }

    rendreAnomalies(ctrl) {
      const d = this.decisions;
      const ecartees = ctrl.ecartees.map(x => `<li data-cal-cle="${esc(x.cle)}">${dateFr(x.date)} · ${esc(x.role)} — ${esc(x.raison)}
          ${x.code === 'choix' ? `<button type="button" class="btn btn-sm" data-cal="retablir" data-cle="${esc(x.cle)}">Rétablir</button>`
            : x.code === 'incoherente' ? '(corrigez le classeur et réimportez-le pour la garder)'
            : `<button type="button" class="btn btn-sm" data-cal="reintegrer" data-cle="${esc(x.cle)}">Réintégrer</button>`}</li>`);
      const jours = ctrl.joursEcartes.map(x => `<li>${dateFr(x)} — jour écarté par vous <button type="button" class="btn btn-sm" data-cal="retablir-jour" data-date="${x}">Rétablir</button></li>`);
      // Un rôle absent se signale seulement : son absence retire déjà ces jours des lignes qui l'ont (correction 12).
      const signalees = ctrl.signalees.map(x => `<li data-cal-signal="${esc(x.code)}">${esc(x.raison)}${x.code === 'role-absent' ? ' — ces jours sortent des lignes qui ont ce rôle.'
        : ` <button type="button" class="btn btn-sm" data-cal="ecarter-mois" data-mois="${x.mois}">Écarter les jours de ce mois</button>`}</li>`);
      // Les cellules aux heures vides (correction 13) : pas de réel, rien à réintégrer ; on les montre.
      const vides = (ctrl.vides || []).map(x => `<li data-cal-vide="${esc(x.cle)}">${dateFr(x.date)} · ${esc(x.role)} — heures vides${x.suppNonComptees ? ' (ses heures supp non comptées)' : ''}</li>`);
      if (!ecartees.length && !jours.length && !signalees.length && !d.reintegres.length && !vides.length) return '<p class="mini-note pc-propre">Le réel ne montre aucune anomalie.</p>';
      return `<section class="pc-anomalies" aria-label="Les anomalies du réel"><h3>Les anomalies du réel</h3>
        ${ecartees.length || jours.length ? `<p class="mini-note">Écartées (rien d’autre ne bloque) :</p><ul class="pc-liste pc-ecartees">${ecartees.concat(jours).join('')}</ul>` : ''}
        ${signalees.length ? `<p class="mini-note">À vérifier (rien n’est écarté : à vous de décider) :</p><ul class="pc-liste pc-signalees">${signalees.join('')}</ul>` : ''}
        ${vides.length ? `<p class="mini-note">Sans réel : les heures des titulaires et de l’intérim sont vides (ces jours sortent des lignes qui ont le rôle) :</p><ul class="pc-liste pc-vides">${vides.join('')}</ul>` : ''}
        ${d.reintegres.length ? `<p class="mini-note">Réintégrées par vous : ${d.reintegres.map(esc).join(', ')}.</p>` : ''}</section>`;
    }

    rendreComparaison(c) {
      // Des heures supp vides (correction 13) : comptées sur moins de jours que les ETP, et la page le dit.
      const hs = (h, n) => (h ? nombre(h.reel, 1) + ' h réelles, ' + nombre(h.simule, 1) + ' h simulées' + (Number.isFinite(n) && h.jours !== n ? ' (sur ' + h.jours + ' jours)' : '') : '');
      // Jour par jour : le réel, le simulé, l'écart ; un jour s'écarte d'ici.
      const jours = x => `<tr class="pc-jours"><td colspan="6"><details><summary>Jour par jour (${x.jours.length})</summary>
          <table class="svc-table pc-table"><thead><tr><th scope="col">Jour</th><th scope="col">Réel (ETP)</th><th scope="col">Simulé (ETP)</th><th scope="col">Écart</th><th scope="col"></th></tr></thead>
          <tbody>${x.jours.map(j => `<tr data-cal-jour="${j.date}"><th scope="row">${dateFr(j.date)}</th><td class="pv-n">${nombre(j.reel)}</td><td class="pv-n">${nombre(j.simule)}</td><td class="pv-n">${nombre(j.ecart)}</td>
            <td><button type="button" class="btn btn-sm" data-cal="ecarter-jour" data-date="${j.date}">Écarter ce jour</button></td></tr>`).join('')}</tbody></table></details></td></tr>`;
      // Les jours sans réel d'une ligne, ou retirés du total de l'unité (correction 12) : ni comptés, ni à 0 h ; leur raison.
      const sansReel = x => {
        const l = (x.joursSansReel || []).map(j => ({ date: j.date, raison: j.raison })).concat((x.joursRetires || []).map(w => ({ date: w.date, raison: 'sans réel : ' + w.lignes.join(', ') })));
        return l.length ? `<tr class="pc-jours"><td colspan="6"><details data-cal-sans-reel><summary>${x.joursRetires ? 'Jours retirés du total' : 'Jours sans réel'} (${l.length})</summary>
          <ul class="pc-liste">${l.map(j => `<li>${dateFr(j.date)} — ${esc(j.raison)}</li>`).join('')}</ul></details></td></tr>` : '';
      };
      const ligne = (nom, couvre, x, corr) => `<tbody data-cal-comparaison="${esc(nom)}"><tr class="pc-tete-ligne"><th scope="rowgroup" colspan="6">${esc(nom)} <small>${esc(couvre)}</small></th></tr>
          ${x.mois.map(m => `<tr><th scope="row">${esc(m.mois)}</th><td class="pv-n">${m.jours}</td><td class="pv-n">${nombre(m.mae)}</td><td class="pv-n">${nombre(m.biais)}</td><td class="pv-n">${corr ? nombre(m.correlation) : ''}</td>
            <td class="pv-n">${hs((x.heuresSupp || []).find(h => h.mois === m.mois), m.jours)}</td></tr>`).join('')}
          <tr class="pv-cumul"><th scope="row">Période</th><td class="pv-n">${x.periode.jours}</td><td class="pv-n" data-cal-mae>${nombre(x.periode.mae)}</td><td class="pv-n">${nombre(x.periode.biais)}</td><td class="pv-n">${corr ? nombre(x.periode.correlation) : ''}</td>
            <td class="pv-n">${(x.heuresSupp || []).length ? 'heures supp : ' + hs(x.heuresSupp.reduce((n, h) => ({ reel: n.reel + h.reel, simule: n.simule + h.simule, jours: n.jours + h.jours }), { reel: 0, simule: 0, jours: 0 }), x.periode.jours) : ''}</td></tr>
          ${x.jours.length ? jours(x) : ''}${sansReel(x)}</tbody>`;
      // Un rôle d'une ligne absent de tout le fichier (correction 12) : la ligne n'a aucun jour ; on le dit en tête.
      const introuvables = (c.anomalies.signalees || []).filter(x => x.code === 'role-introuvable');
      return `<section class="pc-comparaison" aria-label="La comparaison"><h3>La comparaison</h3>
        ${introuvables.map(x => `<p class="pj-erreur" role="alert" data-cal-introuvable="${esc(x.role)}">${esc(x.raison)}.</p>`).join('')}
        <p class="mini-note">${c.jours.length} jour${c.jours.length > 1 ? 's' : ''} de travail complet${c.jours.length > 1 ? 's' : ''} avec du réel${c.joursIncomplets.length ? ' ; jours incomplets laissés de côté : ' + c.joursIncomplets.map(dateFr).join(', ') : ''}.
          Erreur : l’écart moyen (simulé − réel) en valeur absolue, en ETP ; biais : l’écart moyen (positif : la simulation surestime).</p>
        <div class="table-scroll"><table class="svc-table pc-table pc-mesures">
          <thead><tr><th scope="col">Mois</th><th scope="col">Jours</th><th scope="col">Erreur (ETP)</th><th scope="col">Biais (ETP)</th><th scope="col">Corrélation</th><th scope="col">Heures supp</th></tr></thead>
          ${c.lignes.map(l => ligne(l.nom, l.couvre, l, true)).join('')}
          ${ligne('Toute l’unité', 'toutes les lignes, hors simulation comprise', c.unite, false)}</table></div>
        <div class="pc-actions"><button type="button" class="btn btn-sm btn-play" data-cal="caler" title="Un modèle par ligne, validé sur des jours qu’il n’a pas appris">Caler</button>
          <button type="button" class="btn btn-sm" data-cal="exporter">Exporter la comparaison (Excel)</button></div></section>`;
    }
  }

  const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  /** Le statut d'une ligne, en une étiquette : « en sur-effectif : effectif mis » (évolution 17 c). Sans statut, rien. */
  const etiquetteStatut = (code, nom, lecture) => (code ? `<span class="pc-statut" data-cal-statut="${esc(code)}">${esc(nom)} : ${esc(lecture)}</span>` : '');
  /** Le besoin « au plus » d'une ligne qui n'est pas à la limite, en mots : son rythme des jours chargés, ou pourquoi elle n'a pas de borne. */
  const motsDeLaBorne = r => (!r ? '' : r.rythme === null ? r.raison : 'besoin au plus ' + nombre(r.rythme) + ' × le travail du jour compté aux temps par vol, sans dépasser le prévu (le rythme des '
    + r.jours + ' jours les plus chargés)');
  /** L'erreur de chaque découpage laissé de côté (une semaine, un mois), pour chaque modèle ; le retenu est marqué. */
  function rendreDecoupages(l) {
    const modeles = [l.references.moteur, l.references.constante, ...l.candidats];
    const parts = l.references.moteur.erreurs.parSemaine.map(x => ['semaine', x.semaine]).concat(l.references.moteur.erreurs.parMois.map(x => ['mois', x.mois]));
    const erreur = (m, [k, part]) => { const x = (k === 'semaine' ? m.erreurs.parSemaine : m.erreurs.parMois).find(y => y[k] === part); return x ? nombre(x.erreur) : '—'; };
    return `<div class="table-scroll"><table class="svc-table pc-table" data-cal-decoupages><caption>Erreur de chaque découpage, sur les jours laissés de côté (ETP)</caption>
      <thead><tr><th scope="col">Laissé de côté</th>${modeles.map(m => `<th scope="col">${esc(m.nom)}${m.modele === l.retenu.modele ? ' <small>retenu</small>' : ''}</th>`).join('')}</tr></thead>
      <tbody>${parts.map(pt => `<tr><th scope="row">${pt[0]} ${esc(pt[1])}</th>${modeles.map(m => `<td class="pv-n">${erreur(m, pt)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  VueCalage.prototype.rendreRapport = function (comp) {
    const r = this.rapport; if (!r) return '';
    // La comparaison du rendu en cours : les nuages de points y lisent les jours de chaque ligne.
    this.comparaisonDuRapport = comp || null;
    const plage = (x, k = 3) => (x && x.min !== null ? ' (' + nombre(x.min, k) + ' – ' + nombre(x.max, k) + ')' : '');
    // Les paramètres d'un modèle : a, b, p (la puissance), c (la constante, le plancher ou le plafond), les facteurs du jour.
    const parametres = p => [p.b ? 'b : ' + nombre(p.b.tous) + plage(p.b, 2) : '', p.a ? 'a : ' + nombre(p.a.tous, 3) + plage(p.a) : '', p.p ? 'p : ' + nombre(p.p.tous) + plage(p.p, 2) : '',
      p.c ? (p.a ? 'c : ' : '') + nombre(p.c.tous) + plage(p.c, 2) : '', p.jours ? p.jours.map((x, i) => JOURS[i] + ' ' + nombre(x.tous) + plage(x, 2)).join(', ') : ''].filter(Boolean).join(' ; ');
    // Un candidat : son erreur hors échantillon (par semaine, par mois), sa formule en clair, ses paramètres, ses règles, et pourquoi il n'est pas retenu.
    const modele = (m, rang) => `<tr data-cal-modele="${esc(m.modele)}"><th scope="row">${esc(m.nom)} <small>${rang}</small></th>
        <td class="pv-n">${nombre(m.erreurs.semaines)}</td><td class="pv-n">${m.erreurs.mois === null ? '—' : nombre(m.erreurs.mois)}</td>
        <td><span data-cal-formule-modele>${esc(m.formule || '')}</span><small class="pc-parametres">${esc(parametres(m.parametres))}</small></td>
        <td>${m.regles ? Object.values(m.regles).map(x => `<span class="pc-regle ${x.ok ? 'ok' : 'non'}">${esc(x.raison)}</span>`).join('') : ''}${
          m.choix && m.choix !== 'retenu' ? `<span class="pc-regle pc-choix" data-cal-choix>${esc(m.choix)}</span>` : ''}</td></tr>`;
    // Le statut d'une ligne et sa borne (évolution 17 b), sous sa formule ; le seuil du test, corrigé du nombre de candidats.
    const statut = l => (!l.statut ? '' : `<p class="mini-note pc-statut-raison" data-cal-statut-raison>${esc(l.statut.raison.charAt(0).toUpperCase() + l.statut.raison.slice(1))}.
        ${l.lecture === 'besoin' ? 'La formule retenue est aussi le besoin de la ligne.' : 'La formule retenue dit l’effectif mis, pas le besoin'
          + (l.rythmeCharge ? ' : <span data-cal-borne>' + esc(motsDeLaBorne(l.rythmeCharge)) + '</span>' : '') + '.'}</p>`);
    const seuil = l => (l.essayes ? `<p class="mini-note" data-cal-seuil>${l.essayes} candidats essayés : le test de Wilcoxon se juge à ${nombre(0.05)} ÷ ${l.essayes} = ${nombre(l.seuil, 4)}.
        Une forme plus riche n’est retenue que si elle bat la plus simple des acceptées de plus de 0,1 ETP.</p>` : '');
    const confondus = l => (l.confondus || []).map(x => `<p class="mini-note" data-cal-confondu="${esc(x.modele)}">« ${esc(x.nom)} » ${esc(x.raison)}.</p>`).join('');
    const ligne = l => (!l.cale ? `<li data-cal-rapport="${esc(l.nom)}"><b>${esc(l.nom)}</b> — pas de calage : ${esc(l.raison)}.</li>`
      : `<li data-cal-rapport="${esc(l.nom)}"><details${this.ouvertes.has(l.nom) ? ' open' : ''}><summary><b>${esc(l.nom)}</b> — <span data-cal-retenu>${esc(l.retenu.nom)}</span> :
          <span data-cal-formule>${esc(l.retenu.formule)}</span> ${etiquetteStatut(l.statut && l.statut.code, l.statut && l.statut.nom, l.lecture)},
          σ ${nombre(l.retenu.sigma)} ETP, bande P10–P90 ± ${nombre(l.retenu.bande)} ; ${l.jours} jours, validation par ${esc(l.validation)}${l.unSeulMois ? ' (un seul mois)' : ''}${l.raison ? ' — ' + esc(l.raison) : ''}</summary>
          ${statut(l)}
          ${this.rendreNuage(l)}
          <div class="table-scroll"><table class="svc-table pc-table" data-cal-candidats><thead><tr><th scope="col">Modèle</th><th scope="col">Erreur par semaine (ETP)</th><th scope="col">Erreur par mois (ETP)</th>
            <th scope="col">Formule, et ses paramètres sur tous les jours (min – max sur les découpages)</th><th scope="col">Règles</th></tr></thead>
          <tbody>${['moteur', 'constante'].map(n => modele(l.references[n], 'référence')).join('')}${l.candidats.map(c => modele(c, c.accepte ? (c.choix === 'retenu' ? 'retenu' : 'accepté') : 'refusé')).join('')}</tbody></table></div>
          ${seuil(l)}${confondus(l)}${rendreDecoupages(l)}</details></li>`);
    const u = r.unite;
    return `<section class="pc-rapport" aria-label="Le calage"><h3>Le calage</h3>
      <p class="mini-note">Un modèle par ligne, retenu seulement s’il prédit mieux que le moteur et qu’une constante sur des jours qu’il n’a pas appris,
        stable, dans ses bornes, confirmé par Wilcoxon et par un placebo. Toute l’unité, le total de chaque jour hors échantillon :
        erreur <b data-cal-avant>${nombre(u.avant.mae)}</b> ETP avec le moteur, <b data-cal-apres>${nombre(u.apres.mae)}</b> ETP avec les modèles retenus
        (biais ${nombre(u.avant.biais)} puis ${nombre(u.apres.biais)}${Number.isFinite(u.apres.sigma) ? `, σ du total <span data-cal-sigma-total>${nombre(u.apres.sigma)}</span> ETP` : ''})${u.semaines ? `, en validation par mois ; en validation par semaines,
        <b data-cal-apres-semaines>${nombre(u.semaines.apres.mae)}</b> ETP (biais ${nombre(u.semaines.apres.biais)}) — avec deux mois, la validation par mois mêle l’effet du mois et celui du volume` : ''}.</p>
      <ul class="pc-liste pc-lignes">${r.lignes.map(ligne).join('')}</ul>
      <div class="pc-actions"><button type="button" class="btn btn-sm btn-play" data-cal="garder">Garder comme politique d’effectif</button></div></section>`;
  };

  /**
   * Le nuage de points d'une ligne calée (évolution 17 c, calage-nuage.js) : ses jours appris, la courbe retenue et
   * celle de « × a » ; la part laissée de côté se choisit, ses jours sont marqués et les courbes apprises sans eux.
   */
  VueCalage.prototype.rendreNuage = function (l) {
    const comp = this.comparaisonDuRapport, ligne = comp && comp.lignes.find(x => x.nom === l.nom);
    this.nuages.delete(l.nom);
    if (!N() || !ligne || !l.cale || !ligne.jours.length) return '';
    const d = N().donnees(ligne.jours, l.retenu, this.partsNuage.get(l.nom));
    this.nuages.set(l.nom, d);
    const choix = [{ id: N().AUCUNE, nom: 'aucun jour (les courbes apprises sur tous)' }].concat(d.parts);
    return `<figure class="pcn" data-cal-nuage="${esc(l.nom)}">
      <figcaption class="pcn-tete"><span class="pcn-titre">Les jours appris : heures réelles contre travail aux temps par vol</span>
        <label class="pcn-part">Laissé de côté <select data-cal-part="${esc(l.nom)}">${choix.map(x => `<option value="${esc(x.id)}"${(d.part ? d.part.id : N().AUCUNE) === x.id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label></figcaption>
      ${N().legende(d)}${N().svg(d)}
      <p class="mini-note pcn-bulle" data-cal-bulle role="status">${esc(N().decrire(d))}</p></figure>`;
  };
  /** Le survol du nuage : le jour le plus proche du pointeur, entouré, et ses chiffres sous le dessin ; hors de portée, la phrase qui décrit le nuage. */
  VueCalage.prototype.survolerNuage = function (e) {
    const dessin = e.target.closest && e.target.closest('.pcn-svg'), figure = dessin && dessin.closest('[data-cal-nuage]');
    // Quitter un point pour le fond du dessin n'est pas quitter le dessin.
    if (!figure || (e.type === 'pointerleave' && e.target !== dessin)) return;
    const d = this.nuages.get(figure.dataset.calNuage);
    if (!d) return;
    const r = dessin.getBoundingClientRect();
    const i = e.type === 'pointerleave' || !r.width ? -1 : N().plusProche(d, (e.clientX - r.left) * N().L / r.width, (e.clientY - r.top) * N().H / r.height);
    const curseur = dessin.querySelector('.pcn-curseur'), bulle = figure.querySelector('[data-cal-bulle]');
    if (i < 0) { curseur.setAttribute('hidden', ''); bulle.textContent = N().decrire(d); return; }
    curseur.removeAttribute('hidden'); curseur.setAttribute('cx', N().px(d, d.points[i].x).toFixed(1)); curseur.setAttribute('cy', N().py(d, d.points[i].y).toFixed(1));
    bulle.textContent = N().bulle(d, i);
  };

  /**
   * La politique d'effectif : sa date, la période apprise, « à refaire » ; le
   * prévu calé de chaque jour de la période (`b`, le bilan à jour, ou null :
   * la période est à relancer) ; appliquer un × a au barème, l'annuler.
   */
  VueCalage.prototype.rendrePolitique = function (b, comp) {
    const p = this.politique; if (!p) return '';
    const refaire = this.a.signature && this.a.signature(this.correspondance) !== p.signature;
    const x = b ? this.prevuPeriode() : null, lignes = x ? x.lignes : [];
    const bande = j => nombre(j.prevu) + ' <small>[' + nombre(j.p10) + ' – ' + nombre(j.p90) + ']</small>';
    // Évolution 17 c : une ligne dit son statut ; hors « à la limite », une colonne de plus, son besoin « au plus » ; de même pour l'unité.
    const bornee = l => l.jours.some(j => j.besoinAuPlus !== undefined), uniteBornee = !!x && x.unite.some(j => j.besoinAuPlus !== undefined);
    const formules = lignes.filter(l => l.formule && !l.nonCalee).map(l => `<li data-cal-politique-ligne="${esc(l.nom)}"><b>${esc(l.nom)}</b> : ${esc(l.formule)}${l.applique ? ' (a = 1 : appliqué aux temps par vol)' : ''}
        ${etiquetteStatut(l.statut, l.nomStatut, l.lecture)}</li>`).join('');
    // « Appliquer au barème » : un × a de services ; refusé, le bouton dit pourquoi.
    const ligneDe = nom => this.correspondance.lignes.find(l => l.nom === nom) || {};
    const appliquer = p.lignes.filter(m => m.modele === 'x-a' && !m.applique && ligneDe(m.nom).services).map((m, k) => {
      const refus = this.refusAppliquer(m, ligneDe(m.nom));
      return `<div class="pc-appliquer"><button type="button" class="btn btn-sm" data-cal="appliquer" data-nom="${esc(m.nom)}"${refus ? ' disabled aria-describedby="pc-refus-' + k + '"' : ''}>Appliquer aux temps par vol : ${esc(m.nom)} × ${nombre(m.parametres.a, 3)}</button>
        ${refus ? `<small class="pc-refus-appliquer" id="pc-refus-${k}" data-cal-refus-appliquer="${esc(m.nom)}">Pas maintenant : ${esc(refus)}.</small>` : ''}</div>`;
    }).join('');
    const jours = !b ? '' : b.joursTravail.map((w, i) => `<tr data-cal-prevu="${w.date}"${w.complet ? '' : ' class="pv-incomplet"'}><th scope="row">${dateFr(w.date)}</th>
        ${lignes.map(l => `<td class="pv-n">${nombre(l.jours[i].simule)}</td><td class="pv-n">${bande(l.jours[i])}</td>${bornee(l) ? `<td class="pv-n" data-cal-au-plus="${esc(l.nom)}">${nombre(l.jours[i].besoinAuPlus)}</td>` : ''}`).join('')}
        <td class="pv-n" data-cal-prevu-total>${x ? bande(x.unite[i]) : '—'}</td>${uniteBornee ? `<td class="pv-n" data-cal-au-plus-total>${nombre(x.unite[i].besoinAuPlus)}</td>` : ''}</tr>`).join('');
    return `<section class="pc-politique" aria-label="La politique d’effectif"><h3>La politique d’effectif</h3>
      <p class="mini-note">Calage du ${esc((p.date || '').slice(0, 10))}${p.periode ? ', appris du ' + dateFr(p.periode.debut) + ' au ' + dateFr(p.periode.fin) : ''}.
        ${refaire ? '<b class="pj-relancer" data-cal-refaire>À refaire</b> : les temps par vol, les équipes ou la correspondance ont changé depuis.' : ''}
        Le prévu calé : le modèle de chaque ligne appliqué au simulé du jour, entre crochets sa bande P10–P90 ; il vaut aussi pour un programme sans réel.</p>
      ${formules ? `<ul class="pc-liste pc-formules">${formules}</ul>` : ''}
      ${uniteBornee ? '<p class="mini-note" data-cal-note-au-plus>Une ligne « en sur-effectif » ou « indéterminée » dit l’effectif mis ; son besoin est « au plus » son travail du jour compté aux temps par vol × le rythme de ses jours les plus chargés, sans dépasser le prévu. Pour l’unité : chaque ligne à sa borne, sinon à son prévu.</p>' : ''}
      ${!b ? '<p class="mini-note pc-attente">Simulez la période (à jour) pour voir le prévu calé de chaque jour.</p>'
        : `<div class="table-scroll"><table class="svc-table pc-table pc-prevu"><thead><tr><th scope="col">Jour de travail</th>
        ${lignes.map(l => `<th scope="col">${esc(l.nom)}<br><small>simulé</small></th><th scope="col">${esc(l.nom)}<br><small>prévu calé (${esc(l.nomModele)}${l.applique ? ', a = 1 : appliqué aux temps par vol' : l.nonCalee ? ' : pas de calage' : ''})${
          l.nomStatut ? '<br>' + esc(l.nomStatut) : ''}</small></th>${bornee(l) ? `<th scope="col">${esc(l.nom)}<br><small>besoin au plus</small></th>` : ''}`).join('')}
        <th scope="col">Toute l’unité<br><small>prévu calé</small></th>${uniteBornee ? '<th scope="col">Toute l’unité<br><small>besoin au plus</small></th>' : ''}</tr></thead><tbody>${jours}</tbody></table></div>
        ${x ? `<p class="mini-note" data-cal-sigma-unite="${esc(x.sigmaUniteSource)}">${esc(C().texteSigmaUnite(x))}</p>` : ''}`}
      ${appliquer ? `<div class="pc-actions">${appliquer}</div>` : ''}
      <div class="pc-actions"><button type="button" class="btn btn-sm" data-cal="oublier">Oublier la politique</button></div></section>`;
  };

  /**
   * Le rejeu à effectif imposé (évolution 11 f) : le planning importé, « Rejouer », « Caler le travail », leur
   * progression et « Annuler » ; la comparaison du rejeu au réel ; le rapport du calage du travail.
   */
  VueCalage.prototype.rendreRejeu = function () {
    if (!this.planning && !this.erreurPlanning) return '';
    const c = this.calcul, p = this.planning;
    const etat = this.erreurPlanning ? `<p class="pj-erreur" role="alert" data-cal-erreur-planning>${esc(this.erreurPlanning)}</p>` : '';
    if (!p) return `<section class="pc-rejeu" aria-label="Le rejeu à effectif imposé"><h3>Le rejeu à effectif imposé</h3>${etat}</section>`;
    // « Annuler » d'abord : le texte de la progression grandit, le bouton ne bouge pas.
    const enCours = c ? `<div class="pc-actions" data-cal-calcul="${c.type}"><button type="button" class="btn btn-sm" data-cal="annuler-calcul">Annuler</button>
        <progress data-cal-progression max="${c.p.total}" value="${c.p.fait}" aria-label="${c.type === 'rejeu' ? 'Le rejeu' : 'Le calage du travail'}"></progress>
        <span data-cal-progression-texte>${c.p.fait} / ${c.p.total} journées jouées</span></div>` : '';
    const rejeuAJour = this.rejeu && this.rejeu.cle === this.cleDuRejeu(), travailAJour = this.travail && this.travail.cle === this.cleDuTravail();
    return `<section class="pc-rejeu" aria-label="Le rejeu à effectif imposé"><h3>Le rejeu à effectif imposé</h3>
      <p class="mini-note">Le planning <b>${esc(this.fichierPlanning)}</b> : ${p.lignes} lignes, ${p.dates.length} jours de vols, du ${dateFr(p.dates[0])} au ${dateFr(p.dates[p.dates.length - 1])}.
        Un jour qui a des lignes se rejoue avec les équipes, les horaires et les personnes du planning (une équipe absente de son service ne travaille pas ;
        des heures sup jusqu’à 12 h) ; les heures supp, les nuits de plonge et les retards se comparent alors au réel, et le travail se cale.
        Le planning reste dans cette page, le temps de la page.</p>
      ${etat}
      <div class="pc-actions"><button type="button" class="btn btn-sm" data-cal="rejouer"${c ? ' disabled' : ''}>Rejouer la période avec le planning</button>
        <button type="button" class="btn btn-sm" data-cal="caler-travail"${c ? ' disabled' : ''}>Caler le travail</button></div>
      ${enCours}
      ${this.rejeu ? this.rendreComparaisonRejeu(rejeuAJour) : ''}
      ${this.travail ? this.rendreTravail(travailAJour) : ''}</section>`;
  };

  /** La comparaison du rejeu : par ligne, ses heures supp simulées et réelles jour par jour, ses lots en retard ; les nuits de plonge ouvertes. */
  VueCalage.prototype.rendreComparaisonRejeu = function (aJour) {
    const comp = this.comparaisonRejeu();
    const tete = `<h4>Le rejeu${aJour ? '' : ' <b class="pj-relancer" data-cal-rejeu-relancer>à relancer</b>'}</h4>`;
    if (!comp) return `<div class="pc-rejeu-comparaison" data-cal-rejeu>${tete}<p class="mini-note pc-attente">Importez le réel pour comparer le rejeu.</p></div>`;
    const ligne = l => `<li data-cal-rejeu-ligne="${esc(l.nom)}"><details><summary><b>${esc(l.nom)}</b> — heures supp : erreur <span data-cal-rejeu-mae>${nombre(l.rejeu.heuresSupp.mae)}</span> h par jour,
        biais ${nombre(l.rejeu.heuresSupp.biais)} h, sur ${l.rejeu.heuresSupp.jours} jours (${l.rejeu.joursAvecPlanning} rejoués avec leur planning sur ${l.jours.length})${l.rejeu.lotsEnRetard !== undefined ? ' ; ' + l.rejeu.lotsEnRetard + ' lots en retard' : ''}</summary>
        <div class="table-scroll"><table class="svc-table pc-table"><thead><tr><th scope="col">Jour de travail</th><th scope="col">Heures supp simulées (h)</th>
          <th scope="col">Heures supp réelles (h)</th>${l.services ? '<th scope="col">Lots en retard</th>' : ''}</tr></thead>
        <tbody>${l.jours.map(j => `<tr${j.planning ? '' : ' class="pv-incomplet" title="sans planning : joué comme d’ordinaire, non compté"'}><th scope="row">${dateFr(j.date)}${j.planning ? '' : ' <small>sans planning</small>'}</th><td class="pv-n">${nombre(j.heuresSuppSimulees)}</td><td class="pv-n">${nombre(j.heuresSuppReelles)}</td>
          ${l.services ? `<td class="pv-n">${j.lotsEnRetard}</td>` : ''}</tr>`).join('')}</tbody></table></div></details></li>`;
    const nuits = comp.unite.rejeu.jours.filter(w => w.nuitsOuvertes > 0);
    return `<div class="pc-rejeu-comparaison" data-cal-rejeu>${tete}
      <ul class="pc-liste pc-lignes">${comp.lignes.map(ligne).join('')}</ul>
      <p class="mini-note" data-cal-rejeu-nuits>Toute l’unité : ${nuits.length ? 'nuits de plonge ouvertes ' + nuits.map(w => dateFr(w.date) + (w.nuitsOuvertes > 1 ? ' (' + w.nuitsOuvertes + ')' : '')).join(', ') : 'aucune nuit de plonge ouverte'} ;
        ${comp.unite.rejeu.jours.reduce((n, w) => n + w.lotsEnRetard, 0)} lots en retard sur la période.</p></div>`;
  };

  /** « Appliquer au barème » un facteur de travail : refusé, le bouton dit pourquoi (comme la politique d'effectif). */
  VueCalage.prototype.boutonTravail = function (l) {
    const ligne = this.correspondance.lignes.find(x => x.nom === l.nom) || {};
    const refus = ligne.services ? this.refusAppliquer({ services: l.services, parametres: { a: l.facteur } }, ligne) : 'la ligne n’a plus de services';
    const id = 'pc-refus-travail-' + C().empreinte(l.nom);
    return `<div class="pc-appliquer"><button type="button" class="btn btn-sm" data-cal="appliquer-travail" data-nom="${esc(l.nom)}"${refus ? ' disabled aria-describedby="' + id + '"' : ''}>Appliquer aux temps par vol : ${esc(l.nom)} × ${nombre(l.facteur, 2)}</button>
      ${refus ? `<small class="pc-refus-appliquer" id="${id}">Pas maintenant : ${esc(refus)}.</small>` : ''}</div>`;
  };

  /** Le calage du travail : par ligne, le facteur, ses règles, l'erreur avant et après ; « Appliquer au barème » un facteur accepté. */
  VueCalage.prototype.rendreTravail = function (aJour) {
    const t = this.travail;
    const ligne = l => (!l.cale ? `<li data-cal-travail="${esc(l.nom)}"><b>${esc(l.nom)}</b> — pas de calage du travail : ${esc(l.raison)}.</li>`
      : `<li data-cal-travail="${esc(l.nom)}"><details><summary><b>${esc(l.nom)}</b> — travail <span data-cal-facteur>× ${nombre(l.facteur, 2)}</span>
          (${l.accepte ? 'accepté' : 'refusé'}) ; heures supp : erreur ${nombre(l.erreurMoteur)} h par jour avec les temps par vol, ${nombre(l.erreur)} h avec le facteur ;
          ${l.jours} jours rejoués avec leur planning (sur ${l.joursCompares} comparés), validation par ${esc(l.validation)}${l.unSeulMois ? ' (un seul mois)' : ''}</summary>
          <p>${Object.values(l.regles).map(x => `<span class="pc-regle ${x.ok ? 'ok' : 'non'}">${esc(x.raison)}</span>`).join('')}</p>
          <p class="mini-note">Les facteurs essayés : ${l.essais.map(e => '× ' + nombre(e.k, 2) + ' : ' + nombre(e.erreur) + ' h').join(' · ')}.</p></details>
          ${l.accepte && !l.applique && aJour ? this.boutonTravail(l) : ''}
          ${l.applique ? '<small>appliqué aux temps par vol</small>' : ''}</li>`);
    return `<div class="pc-travail" data-cal-travail-rapport><h4>Le calage du travail${aJour ? '' : ' <b class="pj-relancer" data-cal-travail-refaire>à refaire</b>'}</h4>
      <p class="mini-note">Un facteur par ligne de services sur ses homme-minutes (temps par vol, minutes propres des équipes) : une grille de 0,5 à 2, puis ±4 % et ±8 %,
        qui fait déborder le rejeu comme le réel, jour par jour ; retenu seulement s’il bat les temps par vol et une constante sur des jours qu’il n’a pas appris,
        stable, dans ses bornes, et confirmé par Wilcoxon.</p>
      <ul class="pc-liste pc-lignes">${t.lignes.map(ligne).join('')}</ul></div>`;
  };

  /**
   * Les facteurs appliqués au barème, avec ou sans politique : chacun s'annule
   * (le plus récent d'abord quand deux touchent un même service) ; une autre
   * ligne dont l'erreur a monté de plus de 0,3 ETP depuis se signale.
   */
  VueCalage.prototype.rendreApplications = function (comp) {
    if (!this.applications.length) return '';
    const l = this.applications.map((a, i) => `<li data-cal-application="${esc(a.ligne)}">${esc(a.ligne)} : travail × ${nombre(a.a, 3)} aux temps par vol${a.source === 'travail' ? ' (calage du travail)' : ''} (${esc((a.date || '').slice(0, 10))})
        ${C().annulable(this.applications, i) ? `<button type="button" class="btn btn-sm" data-cal="annuler-application" data-i="${i}">Annuler</button>`
          : '<small>annulez d’abord le facteur plus récent sur un même service</small>'}</li>`).join('');
    const degradees = comp ? this.applications.flatMap(a => C().lignesDegradees(a, comp).map(d => ({ ...d, par: a.ligne }))) : [];
    return `<section class="pc-applications" aria-label="Les facteurs appliqués aux temps par vol"><h3>Les facteurs appliqués aux temps par vol</h3>
      ${degradees.map(d => `<p class="pj-erreur" role="alert" data-cal-degradee>${esc(d.nom)} : erreur passée de ${nombre(d.avant)} à ${nombre(d.apres)} ETP depuis le facteur appliqué à ${esc(d.par)}.</p>`).join('')}
      <ul class="pc-liste">${l}</ul></section>`;
  };

  /** Le prévu calé de la journée affichée (une politique gardée, une journée jouée), ou null : le même que le bloc de la Synthèse. */
  VueCalage.prototype.prevuDuJour = function () {
    const j = this.politique && this.a.journee ? this.a.journee() : null;
    const x = j ? C().prevuDesJours(this.politique, this.correspondance, [j], R().simuleDe) : null;
    return x && x.lignes.length ? x : null;
  };
  /** Dans la Synthèse de la journée : le prévu calé de chaque ligne, sa bande, le total de l'unité. */
  VueCalage.prototype.rendreJour = function () {
    const box = document.getElementById('bilan-cale'); if (!box) return;
    const x = this.prevuDuJour();
    if (!x) { box.innerHTML = ''; return; }
    // Évolution 17 c : par ligne, les ETP au barème, le prévu et sa bande, le statut, et le besoin « au plus » s'il y en a un
    // (à la limite, le prévu est le besoin). Une politique gardée avant n'a pas de statut : les deux colonnes ne s'affichent pas.
    const avecStatut = x.lignes.some(l => l.statut);
    const besoin = (l, v) => (v.besoinAuPlus !== undefined ? 'au plus ' + nombre(v.besoinAuPlus) : l && l.lecture === 'besoin' ? 'le prévu' : '—');
    const ligne = (nom, s, v, l) => `<tr data-cal-jour-ligne="${esc(nom)}"><th scope="row">${esc(nom)}</th><td class="pv-n">${nombre(s)}</td><td class="pv-n">${nombre(v.prevu)}</td>
        <td class="pv-n">${nombre(v.p10)} – ${nombre(v.p90)}</td>${avecStatut ? `<td data-cal-jour-statut>${l && l.statut ? esc(l.nomStatut) + ' <small>' + esc(l.lecture) + '</small>' : '—'}</td>
        <td class="pv-n" data-cal-jour-besoin>${besoin(l, v)}</td>` : ''}</tr>`;
    box.innerHTML = `<section class="bilan-groupe pc-jour" aria-label="Politique d’effectif"><h4>Politique d’effectif (calage du ${esc((this.politique.date || '').slice(0, 10))})</h4>
      <table class="svc-table pc-table"><thead><tr><th scope="col">Ligne</th><th scope="col">${avecStatut ? 'Aux temps par vol (ETP)' : 'Simulé (ETP)'}</th><th scope="col">${avecStatut ? 'Prévu (ETP)' : 'Prévu calé'}</th><th scope="col">P10 – P90</th>${
        avecStatut ? '<th scope="col">Statut</th><th scope="col">Besoin (ETP)</th>' : ''}</tr></thead>
      <tbody>${x.lignes.map(l => ligne(l.nom, l.jours[0].simule, l.jours[0], l)).join('')}${ligne('Toute l’unité', x.unite[0].simule, x.unite[0], null)}</tbody></table>
      <p class="mini-note" data-cal-sigma-unite="${esc(x.sigmaUniteSource)}">${esc(C().texteSigmaUnite(x))}</p>
      ${x.lignes.some(l => l.jours[0].sansJour) ? '<p class="mini-note">Une journée sans date : « × a × jour » y prend le facteur moyen, 1.</p>' : ''}</section>`;
  };


  /* ==========================================================================
   *  LE DÉTAIL D'UN GROUPE DE RÔLES (page « Calage », évolution 32, seconde moitié)
   *  Dans le panneau d'un calage gardé, un groupe ouvre son détail, avec un retour : ce que « Réel et calage » montrait
   *  pour une ligne. La comparaison mois par mois, le nuage, « Appliquer au barème » ; puis, chacun à la place du
   *  détail, avec un retour : les jours et cases écartés, les formules essayées, le planning rejoué et le facteur de
   *  travail. « Exporter la comparaison » rend le classeur d'avant. L'apprentissage du calage se refait à la demande,
   *  jour après jour (calage-page.js, `resultatDe`) ; le rejeu aussi, sur les mois du calage.
   * ==========================================================================*/
  const A = () => root.OrlyApprendre, MA = () => root.OrlyMoisAppris, J = () => root.OrlyJournee, W = () => root.OrlyWinrest, CO = () => root.OrlyCompagnies;
  const P = () => root.OrlyCalagePage;
  const plein = (texte, attrs) => `<button type="button" class="btn btn-sm btn-play" data-ca-plein ${attrs}>${texte}</button>`;
  const simple = (texte, attrs) => `<button type="button" class="btn btn-sm" ${attrs}>${texte}</button>`;
  const lien = (texte, attrs) => `<button type="button" class="lien-discret" ${attrs}>${texte}</button>`;
  const nombreFr = (x, k = 2) => (x == null || !Number.isFinite(x) ? '—' : String(Math.round(x * 10 ** k) / 10 ** k + 0).replace('.', ','));
  /** Une case du relevé, pour « Remettre dans le calcul » : son jour, son rôle. */
  const cleCase = x => x.date + ' · ' + String(x.role).replace(' / ', ' · ');

  class DetailGroupe {
    /** `page` : la page « Calage » (calage-page.js) ; le détail lit ses calages, ses réglages, son adaptateur. */
    constructor(page) {
      this.page = page;
      this.parts = new Map();   // groupe → la part laissée de côté dans son nuage
      this.nuage = null;        // les données du nuage dessiné, relues au survol
      // Le planning, le rejeu et le calage du travail (évolution 11 f) : en mémoire, le temps de la page.
      this.planning = null; this.fichierPlanning = null; this.erreurPlanning = null; this.rejeu = null; this.travail = null; this.calcul = null;
    }

    /* ---- ce que le détail lit ----------------------------------------------------------- */

    /** Le panneau ouvert : son calage, son groupe de rôles (sa ligne de correspondance), ou null. */
    ouvert() {
      const pg = this.page, p = pg.panneau;
      if (!p || p.genre !== 'calage' || p.vue !== 'groupe') return null;
      const c = (pg.calages().entree || { calages: [] }).calages.find(x => x.id === p.id);
      const g = c && (c.correspondance.lignes || []).find(l => l.nom === p.groupe);
      return c && g ? { c, g, p } : null;
    }
    services() { return this.page.services().map(s => s.id); }
    /** La période des mois d'un calage, préparée comme l'apprentissage la prépare (moteur/apprendre.js) : à rejouer avec un planning. */
    periodeDesMois(c) {
      const s = this.page.a.sauvegarde(), o = this.page.a.options() || {};
      const mois = A().moisQuiApprennent(this.page.moisDe(c.mois)), regles = W().reglesDeLaSauvegarde(s);
      const pret = CO().preparerSauvegarde(s, mois.flatMap(m => MA().volsDuMois(m, { regles })));
      return { unite: J().uniteDeLaSauvegarde(pret.sauvegarde, o), vols: pret.vols, options: { delaiChargement: J().delaiDe(o), decalage: o.decalage } };
    }
    /** Ce qu'un rejeu suppose : l'apprentissage du calage (ce qu'il suppose maintenant) et le planning. */
    cleDuRejeu(c) { return this.page.cleDuResultat(c) + '|' + (this.planning ? C().empreinte(JSON.stringify(this.planning.jours)) : ''); }

    /* ---- le dessin ------------------------------------------------------------------------ */

    html(c, p) {
      const pg = this.page, g = (c.correspondance.lignes || []).find(l => l.nom === p.groupe);
      if (!g) return pg.tete(p.groupe, ['calage', c.nom]) + '<div class="ca-p-corps"><p>Ce groupe n’est plus dans ce calage.</p></div>';
      if (p.sous === 'rejeu') return this.htmlRejeu(c, g);
      const r = pg.resultatDe(c);
      if (!r) return this.htmlAttente(c, g);
      if (p.sous === 'jours') return this.htmlJours(c, g, r);
      if (p.sous === 'formules') return this.htmlFormules(g, r);
      return this.htmlGroupe(c, g, r);
    }
    /** L'apprentissage du calage se refait : sa progression, « Arrêter » (le retour au calage). */
    htmlAttente(c, g) {
      const pg = this.page, k = pg.calcul && pg.calcul.genre === 'groupe' ? pg.calcul : null;
      return pg.tete(g.nom, ['calage', c.nom]) + `<div class="ca-p-corps" data-cg-zone>
        ${pg.erreurGroupe ? `<p class="ca-refus" role="alert">Détail impossible : ${esc(pg.erreurGroupe)}</p>`
          : `<p>Le détail se calcule, jour après jour.</p>
        <div class="ca-progression"><progress data-ca-progression max="${k ? k.app.total : 1}" value="${k ? k.app.fait : 0}" aria-label="Le détail du groupe"></progress>
          <span data-ca-progression-texte role="status">${k ? k.app.fait + ' jours sur ' + k.app.total : ''}</span></div>`}
        <div class="ca-actions">${simple(pg.erreurGroupe ? 'Retour au calage' : 'Arrêter', 'data-ca-retour="calage"')}</div></div>`;
    }

    htmlGroupe(c, g, r) {
      const pg = this.page, nom = g.nom, etat = P().etatDuGroupe(c, nom);
      const ligne = ((c.politique || {}).lignes || []).find(l => l.nom === nom);
      const cmp = (r.comparaison.lignes || []).find(l => l.nom === nom), rap = (r.rapport.lignes || []).find(l => l.nom === nom);
      const ctrl = this.joursEtCases(c, g, r);
      const statut = rap && rap.cale && rap.statut ? `<p class="ca-info" data-cg-statut>${esc(rap.statut.nom)} : ${esc(rap.lecture)}</p>` : '';
      return pg.tete(nom, ['calage', c.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p class="ca-info"><span class="ca-etat ${etat === 'cale' ? 'ok' : 'info'}">${esc(A().ETATS[etat] || etat)}</span> · effectif prévu : ${esc(P().effectifPrevu(etat, ligne))}</p>
        ${rap && rap.cale ? `<p class="ca-info">Formule retenue : <span data-cg-formule>${esc(rap.retenu.formule)}</span></p>` : ''}${statut}
        ${this.htmlAppliquer(c, g, ligne, r)}
        ${cmp ? this.htmlMois(cmp) : '<p>Aucun jour comparé pour ce groupe.</p>'}
        ${rap && rap.cale && cmp ? this.htmlNuage(nom, cmp, rap) : ''}
        <div class="ca-actions ca-gauche">${lien('Jours et cases écartés (' + ctrl.lignes.length + ')', 'data-cg="jours"')}${lien('Formules essayées', 'data-cg="formules"')}
          ${lien('Rejouer avec un planning', 'data-cg="rejeu"')}${simple('Exporter la comparaison', 'data-cg="exporter" title="La comparaison du calage, en classeur Excel"')}</div></div>`;
    }
    /** La comparaison du groupe, mois par mois, puis tous les mois : les jours, l'écart moyen, le biais, la corrélation, les heures supp. */
    htmlMois(x) {
      const hs = h => (h ? nombreFr(h.reel, 1) + ' · ' + nombreFr(h.simule, 1) : '—'), supp = (x.heuresSupp || []).length;
      const mois = m => { const t = root.OrlyCalagePage.nomDuMois(m); return t.charAt(0).toUpperCase() + t.slice(1); };
      const tout = supp ? x.heuresSupp.reduce((n, h) => ({ reel: n.reel + h.reel, simule: n.simule + h.simule }), { reel: 0, simule: 0 }) : null;
      const rangee = (titre, m, h) => `<tr><th scope="row">${esc(titre)}</th><td class="ca-n">${m.jours}</td><td class="ca-n">${nombreFr(m.mae)}</td><td class="ca-n">${nombreFr(m.biais)}</td>
        <td class="ca-n">${nombreFr(m.correlation)}</td>${supp ? `<td class="ca-n">${hs(h)}</td>` : ''}</tr>`;
      return `<div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-mois><caption>Mois par mois</caption>
        <thead><tr><th scope="col">Mois</th><th scope="col">Jours</th><th scope="col">Écart moyen (ETP)</th><th scope="col">Biais (ETP)</th><th scope="col">Corrélation</th>${supp ? '<th scope="col">Heures supp, réelles · simulées (h)</th>' : ''}</tr></thead>
        <tbody>${x.mois.map(m => rangee(mois(m.mois), m, (x.heuresSupp || []).find(h => h.mois === m.mois))).join('')}${rangee('Tous les mois', x.periode, tout)}</tbody></table></div>`;
    }
    /** Le nuage du groupe (calage-nuage.js) : ses jours appris, la courbe retenue et celle de « × a » ; la part laissée de côté se choisit. */
    htmlNuage(nom, cmp, rap) {
      this.nuage = null;
      if (!N() || !cmp.jours.length) return '';
      const d = N().donnees(cmp.jours, rap.retenu, this.parts.get(nom));
      this.nuage = d;
      const choix = [{ id: N().AUCUNE, nom: 'aucun jour' }].concat(d.parts);
      return `<figure class="pcn ca-nuage" data-cg-nuage>
        <figcaption class="pcn-tete"><span class="pcn-titre">Les jours appris</span>
          <label class="pcn-part">Laissé de côté <select data-cg-champ="part">${choix.map(x => `<option value="${esc(x.id)}"${(d.part ? d.part.id : N().AUCUNE) === x.id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label></figcaption>
        ${N().legende(d)}${N().svg(d)}<p class="pcn-bulle" data-cg-bulle role="status"></p></figure>`;
    }

    /**
     * « Appliquer au barème » (évolution 11 d) : seulement pour le calage utilisé, à jour, un groupe « × a » dont les services
     * sont ceux du calage. Le facteur passe aux temps par vol ; la ligne du calage utilisé passe à a = 1 (le prévu ne le compte
     * pas deux fois) ; tous les calages sont alors à refaire (les temps par vol ont changé), et le refaire trouve a ≈ 1.
     */
    refusAppliquer(c, g, m) {
      const pg = this.page;
      if ((pg.calages().entree || {}).utilise !== c.id) return 'seul le calage utilisé s’applique';
      if (pg.refaire(c).aRefaire) return 'le calage est à refaire';
      if (!g.services || !g.services.length) return 'le groupe n’a pas de services simulés';
      const l = pg.reglages().correspondance.lignes.find(x => x.nom === g.nom);
      if (!l || !l.services || [...l.services].sort().join('|') !== [...g.services].sort().join('|')) return 'le groupe ne couvre plus les services du calage';
      return pg.a.verifierTravail ? pg.a.verifierTravail(g.services, m.parametres.a) : null;
    }
    htmlAppliquer(c, g, m, r) {
      const pg = this.page, apps = pg.reglages().applications || [];
      const miennes = apps.map((x, i) => ({ x, i })).filter(({ x }) => x.ligne === g.nom);
      const degradees = apps.flatMap(a => C().lignesDegradees(a, r.comparaison).filter(d => d.nom === g.nom).map(d => ({ ...d, par: a.ligne })));
      const verrou = pg.verrouille() ? ' disabled' : '';
      let out = degradees.map(d => `<p class="ca-refus" role="alert" data-cg-degradee>Écart passé de ${nombreFr(d.avant)} à ${nombreFr(d.apres)} ETP depuis le facteur de ${esc(d.par)}.</p>`).join('');
      out += miennes.map(({ x, i }) => `<p class="ca-info" data-cg-application>Appliqué aux temps par vol : × ${nombreFr(x.a, 3)}${x.source === 'travail' ? ' (facteur de travail)' : ''}.
        ${C().annulable(apps, i) ? simple('Annuler', 'data-cg="annuler-application" data-cg-i="' + i + '"' + verrou) : ''}</p>`).join('');
      if (!m || m.modele !== 'x-a' || m.applique || !g.services) return out;
      const refus = this.refusAppliquer(c, g, m);
      return out + `<div class="ca-actions ca-gauche">${(refus ? simple : plein)('Appliquer aux temps par vol : × ' + nombreFr(m.parametres.a, 3), 'data-cg="appliquer"' + (refus ? ' disabled aria-describedby="cg-refus-appliquer"' : verrou))}
        ${refus ? `<span class="ca-note" id="cg-refus-appliquer">Pas maintenant : ${esc(refus)}.</span>` : ''}</div>`;
    }

    /** Les jours et cases du relevé, pour ce groupe : écartés à l'import, par vous, sans heures ; ce qui se remet, ce qui s'écarte. */
    joursEtCases(c, g, r) {
      const roles = new Set(g.roles), ctrl = r.controle, lignes = [], remettre = [];
      for (const x of ctrl.ecartees.filter(y => roles.has(y.role))) {
        lignes.push({ date: x.date, role: x.role, raison: x.raison });
        if (x.code === 'choix') remettre.push({ valeur: 'case:' + x.cle, texte: cleCase(x) + ', écartée par vous' });
        else if (x.code !== 'incoherente') remettre.push({ valeur: 'reintegrer:' + x.cle, texte: cleCase(x) + ', ' + x.raison });
      }
      for (const x of (ctrl.vides || []).filter(y => roles.has(y.role))) lignes.push({ date: x.date, role: x.role, raison: 'heures vides' });
      for (const d of ctrl.joursEcartes) { lignes.push({ date: d, role: null, raison: 'jour écarté par vous' }); remettre.push({ valeur: 'jour:' + d, texte: d + ', jour écarté par vous' }); }
      const cmp = (r.comparaison.lignes || []).find(l => l.nom === g.nom);
      const ecarter = (cmp ? cmp.jours.map(j => ({ valeur: 'jour:' + j.date, texte: j.date })) : [])
        .concat(ctrl.signalees.filter(x => x.mois).map(x => ({ valeur: 'mois:' + x.mois, texte: 'les jours de ' + root.OrlyCalagePage.nomDuMois(x.mois) + ' (' + x.raison + ')' })));
      lignes.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      return { lignes, remettre, ecarter, signalees: ctrl.signalees.filter(x => !x.role || roles.has(x.role)) };
    }
    htmlJours(c, g, r) {
      const pg = this.page, x = this.joursEtCases(c, g, r), verrou = pg.verrouille() ? ' disabled' : '', P_ = root.OrlyCalagePage;
      const choix = (champ, l, vide) => `<select data-cg-champ="${champ}" aria-label="${vide}"${verrou}><option value="">${vide}</option>${l.map(o => `<option value="${esc(o.valeur)}">${esc(o.texte)}</option>`).join('')}</select>`;
      return pg.tete('Jours et cases écartés', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p>${esc(g.nom)} : ce qui n’entre pas dans le calcul.</p>
        ${x.signalees.map(s => `<p class="ca-note" data-cg-signal="${esc(s.code)}">${esc(s.raison)}.</p>`).join('')}
        ${x.lignes.length ? `<div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-ecartes><thead><tr><th scope="col">Jour</th><th scope="col">Secteur · rôle</th><th scope="col">Pourquoi</th></tr></thead>
          <tbody>${x.lignes.map(l => `<tr><td>${esc(P_.jourEnMots(l.date))}</td><td>${l.role ? esc(P_.roleEnMots(l.role)) : 'tous'}</td><td>${esc(l.raison)}</td></tr>`).join('')}</tbody></table></div>`
          : '<p>Rien d’écarté pour ce groupe.</p>'}
        ${x.remettre.length ? `<div class="ca-saisie">${choix('remettre', x.remettre, 'Remettre dans le calcul…')}${simple('Remettre', 'data-cg="remettre"' + verrou)}</div>` : ''}
        ${x.ecarter.length ? `<div class="ca-saisie">${choix('ecarter', x.ecarter, 'Écarter un jour…')}${simple('Écarter', 'data-cg="ecarter"' + verrou)}</div>` : ''}</div>`;
    }
    /** Les formules essayées pour le groupe (le rapport du calage) : leur erreur hors échantillon, retenue ou pourquoi pas. */
    htmlFormules(g, r) {
      const pg = this.page, l = (r.rapport.lignes || []).find(x => x.nom === g.nom);
      const corps = !l || !l.cale ? `<p>Aucune formule : ${esc(l ? l.raison : 'pas de calage pour ce groupe')}.</p>` : (() => {
        const modeles = [l.references.moteur, l.references.constante, ...l.candidats];
        const choix = m => (m.modele === l.retenu.modele ? 'retenue' : m.choix && m.choix !== 'retenu' ? m.choix : m.regles ? Object.values(m.regles).filter(x => !x.ok).map(x => x.raison).join(' ; ') || 'acceptée' : 'référence');
        return `<div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-formules><thead><tr><th scope="col">Formule</th><th scope="col">Par semaine (ETP)</th><th scope="col">Par mois (ETP)</th><th scope="col">Choix</th></tr></thead>
          <tbody>${modeles.map(m => `<tr data-cg-modele="${esc(m.modele)}"><th scope="row">${esc(m.nom)}<br><small>${esc(m.formule || '')}</small></th><td class="ca-n">${nombreFr(m.erreurs.semaines)}</td>
            <td class="ca-n">${m.erreurs.mois === null ? '—' : nombreFr(m.erreurs.mois)}</td><td>${esc(choix(m))}</td></tr>`).join('')}</tbody></table></div>
          <p class="ca-note">${l.essayes ? l.essayes + ' formules essayées ; ' : ''}l’écart sur des jours non appris.</p>`;
      })();
      return pg.tete('Formules essayées', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>${corps}</div>`;
    }

    /** Le planning rejoué (évolution 11 f), sur les mois du calage : le rejeu, le calage du travail, le facteur à appliquer. */
    htmlRejeu(c, g) {
      const pg = this.page, k = this.calcul, p = this.planning, verrou = pg.verrouille() ? ' disabled' : '';
      const fichier = '<input type="file" id="cg-planning" accept=".csv,.txt,.xlsx" hidden aria-label="Le fichier du planning">';
      const erreur = this.erreurPlanning ? `<p class="ca-refus" role="alert">${esc(this.erreurPlanning)}</p>` : '';
      if (!p) return pg.tete('Rejouer avec un planning', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p>Un planning dit qui travaillait, jour par jour.</p><p>Le rejeu compare alors les heures supp au réel.</p>${erreur}
        <div class="ca-actions">${plein('Choisir un planning', 'data-cg="choisir-planning"')}${fichier}${simple('Modèle de planning', 'data-cg="modele-planning" title="Un planning fictif : deux jours, une équipe, une nuit"')}</div></div>`;
      const fr = d => root.OrlyCalagePage.jourEnMots(d);
      const enCours = k ? `<div class="ca-progression"><progress data-cg-progression max="${k.p.total}" value="${k.p.fait}" aria-label="${k.type === 'rejeu' ? 'Le rejeu' : 'Le calage du travail'}"></progress>
          <span data-cg-progression-texte role="status">${k.p.fait} jours sur ${k.p.total}</span>${simple('Arrêter', 'data-cg="arreter"')}</div>` : '';
      const aJour = x => x && x.cle === this.cleDuRejeu(c);
      return pg.tete('Rejouer avec un planning', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p class="ca-fichier"><b>${esc(this.fichierPlanning)}</b> : ${p.lignes} lignes, du ${esc(fr(p.dates[0]))} au ${esc(fr(p.dates[p.dates.length - 1]))}. ${simple('Choisir un autre planning', 'data-cg="choisir-planning"')}${fichier}</p>
        ${erreur}
        <div class="ca-actions ca-gauche">${(this.rejeu ? simple : plein)('Rejouer', 'data-cg="rejouer"' + (k ? ' disabled' : ''))}${simple('Caler le travail', 'data-cg="caler-travail"' + (k ? ' disabled' : ''))}</div>
        ${enCours}${this.rejeu ? this.htmlRejeuGroupe(c, g, aJour(this.rejeu)) : ''}${this.travail ? this.htmlTravail(c, g, aJour(this.travail), verrou) : ''}</div>`;
    }
    htmlRejeuGroupe(c, g, aJour) {
      const r = this.page.resultats.get(c.id), ctrl = r && r.r ? r.r.controle : null;
      let comp = null;
      try { comp = ctrl ? R().comparer(this.rejeu.resultat.bilan, ctrl, c.correspondance, { rejeu: true, services: this.services() }) : null; } catch (e) { comp = null; }
      const l = comp && comp.lignes.find(x => x.nom === g.nom);
      if (!l || !l.rejeu) return `<p data-cg-rejeu>Le rejeu${aJour ? '' : ' (à refaire)'} : rien à comparer pour ce groupe.</p>`;
      const fr = d => root.OrlyCalagePage.jourEnMots(d), h = l.rejeu.heuresSupp;
      return `<p data-cg-rejeu>Le rejeu${aJour ? '' : ' <b class="ca-etat refaire">à refaire</b>'} : heures supp, écart moyen ${nombreFr(h.mae)} h par jour, biais ${nombreFr(h.biais)} h.</p>
        <div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-rejeu-jours><thead><tr><th scope="col">Jour</th><th scope="col">Heures supp simulées</th><th scope="col">Heures supp réelles</th>${l.services ? '<th scope="col">Lots en retard</th>' : ''}</tr></thead>
        <tbody>${l.jours.map(j => `<tr${j.planning ? '' : ' class="ca-gris"'}><th scope="row">${esc(fr(j.date))}${j.planning ? '' : ' <small>sans planning</small>'}</th><td class="ca-n">${nombreFr(j.heuresSuppSimulees)}</td>
          <td class="ca-n">${nombreFr(j.heuresSuppReelles)}</td>${l.services ? `<td class="ca-n">${j.lotsEnRetard}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    }
    htmlTravail(c, g, aJour, verrou) {
      const l = this.travail.lignes.find(x => x.nom === g.nom);
      if (!l) return '<p data-cg-travail>Le calage du travail : ce groupe n’a pas de services.</p>';
      if (!l.cale) return `<p data-cg-travail>Le calage du travail : ${esc(l.raison)}.</p>`;
      const refus = !aJour ? 'le calage du travail est à refaire' : this.page.a.verifierTravail ? this.page.a.verifierTravail(g.services, l.facteur) : null;
      return `<p data-cg-travail>Le travail${aJour ? '' : ' <b class="ca-etat refaire">à refaire</b>'} : × ${nombreFr(l.facteur, 2)}, ${l.accepte ? 'accepté' : 'refusé'} ; heures supp, ${nombreFr(l.erreurMoteur)} h puis ${nombreFr(l.erreur)} h par jour.</p>
        ${l.accepte && !l.applique ? `<div class="ca-actions ca-gauche">${simple('Appliquer le facteur : × ' + nombreFr(l.facteur, 2), 'data-cg="appliquer-travail"' + (refus ? ' disabled aria-describedby="cg-refus-travail"' : verrou))}
          ${refus ? `<span class="ca-note" id="cg-refus-travail">Pas maintenant : ${esc(refus)}.</span>` : ''}</div>` : ''}${l.applique ? '<p class="ca-info">Appliqué aux temps par vol.</p>' : ''}`;
    }

    /** Après le dessin : le survol du nuage (le jour le plus proche du pointeur, entouré, ses chiffres sous le dessin). */
    apresRendu(box) {
      const dessin = box.querySelector('[data-cg-nuage] .pcn-svg'); if (!dessin) return;
      const bouger = e => {
        const d = this.nuage, figure = dessin.closest('[data-cg-nuage]'); if (!d || !figure) return;
        const r = dessin.getBoundingClientRect();
        const i = e.type === 'pointerleave' || !r.width ? -1 : N().plusProche(d, (e.clientX - r.left) * N().L / r.width, (e.clientY - r.top) * N().H / r.height);
        const curseur = dessin.querySelector('.pcn-curseur'), bulle = figure.querySelector('[data-cg-bulle]');
        if (i < 0) { curseur.setAttribute('hidden', ''); bulle.textContent = ''; return; }
        curseur.removeAttribute('hidden'); curseur.setAttribute('cx', N().px(d, d.points[i].x).toFixed(1)); curseur.setAttribute('cy', N().py(d, d.points[i].y).toFixed(1));
        bulle.textContent = N().bulle(d, i);
      };
      dessin.addEventListener('pointermove', bouger);
      dessin.addEventListener('pointerleave', bouger);
    }

    /* ---- les gestes ------------------------------------------------------------------------ */

    clic(el) {
      const f = el.dataset.cg, o = this.ouvert(); if (!o || el.disabled) return;
      const pg = this.page;
      if (f === 'jours' || f === 'formules' || f === 'rejeu') { o.p.sous = f; pg.rendre(); return pg.focus('#ca-p-titre'); }
      if (f === 'exporter') return this.exporter(o.c);
      if (f === 'appliquer') return this.appliquer(o.c, o.g);
      if (f === 'annuler-application') return this.annulerApplication(o.c, +el.dataset.cgI);
      if (f === 'remettre' || f === 'ecarter') return this.decider(f, o);
      if (f === 'choisir-planning') { const x = root.document.getElementById('cg-planning'); if (x) x.click(); return; }
      if (f === 'modele-planning') return T().telecharger('planning-modele.csv', PL().modeleCsv({ services: pg.services(), ateliers: pg.a.ateliers ? pg.a.ateliers() : [] }), 'text/csv;charset=utf-8');
      if (f === 'rejouer') return this.lancer(o.c, 'rejeu');
      if (f === 'caler-travail') return this.lancer(o.c, 'travail');
      if (f === 'arreter') { this.calcul = null; return pg.rendre(); }
      if (f === 'appliquer-travail') return this.appliquerTravail(o.c, o.g);
    }
    choix(el) {
      const o = this.ouvert(); if (!o) return;
      if (el.id === 'cg-planning') { const f = el.files[0]; el.value = ''; return this.importerPlanning(f); }
      if (el.dataset.cgChamp === 'part') { this.parts.set(o.g.nom, el.value); this.page.rendre(); }
    }
    /** « Remettre » ou « Écarter » : une décision sur le relevé (« ory-calage-v1 ») ; les calages sont alors à refaire. */
    decider(f, o) {
      const pg = this.page, sel = pg.hote().querySelector('[data-cg-champ="' + (f === 'remettre' ? 'remettre' : 'ecarter') + '"]'), v = sel && sel.value;
      if (!v) { pg.a.notifier('Choisissez d’abord ' + (f === 'remettre' ? 'ce qui revient dans le calcul.' : 'le jour à écarter.')); return; }
      const [k, x] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
      const r = pg.resultats.get(o.c.id), ctrl = r && r.r ? r.r.controle : null;
      pg.changerReglages(f === 'remettre' ? 'Remis dans le calcul : les calages sont à refaire.' : 'Écarté du calcul : les calages sont à refaire.', reg => {
        const d = reg.decisions;
        if (k === 'case') d.ecartes.cellules = d.ecartes.cellules.filter(y => y !== x);
        else if (k === 'reintegrer') d.reintegres.push(x);
        else if (k === 'jour' && f === 'remettre') d.ecartes.jours = d.ecartes.jours.filter(y => y !== x);
        else if (k === 'jour') d.ecartes.jours.push(x);
        else if (k === 'mois' && ctrl) for (const j of ctrl.jours.filter(y => y.startsWith(x))) d.ecartes.jours.push(j);
      });
    }
    /** « Appliquer au barème » : un geste dans le barème, les cases et le calage ; « Annuler » et ↶ le défont en entier. */
    appliquer(c, g) {
      const pg = this.page, m = ((c.politique || {}).lignes || []).find(l => l.nom === g.nom), r = pg.resultats.get(c.id);
      if (!m || m.modele !== 'x-a' || m.applique || pg.verrouille()) return;
      const refus = this.refusAppliquer(c, g, m);
      if (refus) { pg.a.notifier(g.nom + ' : pas appliqué, ' + refus + '.'); return; }
      const erreursAvant = r && r.r ? Object.fromEntries(r.r.comparaison.lignes.map(x => [x.nom, x.periode.mae]).filter(([, e]) => Number.isFinite(e))) : {};
      const faire = () => {
        const t = pg.a.appliquerTravail(g.services, m.parametres.a);
        if (!t || t.refus) { pg.a.notifier(g.nom + ' : pas appliqué, ' + ((t && t.refus) || 'refusé') + '.'); return; }
        pg.geste(g.nom + ' : travail × ' + nombreFr(m.parametres.a, 3) + ' aux temps par vol. Les calages sont à refaire.', () => {
          const e = pg.calages().entree;
          const x = { ...e, calages: e.calages.map(k => (k.id !== c.id ? k : { ...k, politique: { ...k.politique, lignes: k.politique.lignes.map(l => (l.nom === g.nom ? C().ligneAppliquee(l) : l)) } })) };
          const w = root.OrlyCalagesGardes.ecrire(pg.st(), x); if (!w.ok) return w;
          return this.ecrireApplications(apps => apps.concat([{ ligne: g.nom, services: g.services.slice(), a: m.parametres.a, date: new Date().toISOString(), avant: t.avant, erreursAvant, modele: m }]));
        });
      };
      if (pg.a.unGeste) pg.a.unGeste(faire); else faire();
    }
    /** Les facteurs appliqués, réécrits dans « ory-calage-v1 » (avec la correspondance et les décisions, telles quelles). */
    ecrireApplications(f) {
      const pg = this.page;
      let brut = null;
      try { brut = JSON.parse(pg.st().getItem('ory-calage-v1') || 'null'); } catch (e) { brut = null; }
      const r = pg.reglages(), x = { ...(brut || {}), correspondance: r.correspondance, decisions: r.decisions };
      const apps = f((r.applications || []).slice());
      if (apps.length) x.applications = apps; else delete x.applications;
      R().validerReglages(x);
      try { pg.st().setItem('ory-calage-v1', JSON.stringify(x)); } catch (e) { return { ok: false, raison: 'le navigateur n’a plus de place. Rien n’a changé.' }; }
      return { ok: true };
    }
    /** « Annuler » une application : la plus récente d'abord quand deux touchent un même service ; la ligne du calage utilisé revient. */
    annulerApplication(c, i) {
      const pg = this.page, apps = pg.reglages().applications || [], x = apps[i];
      if (!x || !C().annulable(apps, i) || pg.verrouille()) return;
      const faire = () => {
        pg.a.annulerTravail(x.avant);
        pg.geste(x.ligne + ' : les temps par vol d’avant sont rétablis.', () => {
          const e = pg.calages().entree, u = e.utilise;
          if (x.modele && u) {
            const y = { ...e, calages: e.calages.map(k => (k.id !== u ? k : { ...k, politique: { ...k.politique, lignes: k.politique.lignes.map(l => (l.nom === x.ligne && l.applique ? x.modele : l)) } })) };
            const w = root.OrlyCalagesGardes.ecrire(pg.st(), y); if (!w.ok) return w;
          }
          if (x.source === 'travail' && this.travail) for (const l of this.travail.lignes) if (l.nom === x.ligne) delete l.applique;
          return this.ecrireApplications(l => l.filter((_, k) => k !== i));
        });
      };
      if (pg.a.unGeste) pg.a.unGeste(faire); else faire();
    }
    /** « Appliquer le facteur » de travail (évolution 11 f) : les services du groupe × k aux temps par vol. */
    appliquerTravail(c, g) {
      const pg = this.page, l = this.travail && this.travail.cle === this.cleDuRejeu(c) && this.travail.lignes.find(x => x.nom === g.nom && x.cale && x.accepte && !x.applique);
      if (!l || !g.services || pg.verrouille()) return;
      const r = pg.resultats.get(c.id), erreursAvant = r && r.r ? Object.fromEntries(r.r.comparaison.lignes.map(x => [x.nom, x.periode.mae]).filter(([, e]) => Number.isFinite(e))) : {};
      const faire = () => {
        const t = pg.a.appliquerTravail(g.services, l.facteur);
        if (!t || t.refus) { pg.a.notifier(g.nom + ' : pas appliqué, ' + ((t && t.refus) || 'refusé') + '.'); return; }
        const fait = pg.geste(g.nom + ' : travail × ' + nombreFr(l.facteur, 2) + ' aux temps par vol (calage du travail). Les calages sont à refaire.',
          () => this.ecrireApplications(apps => apps.concat([{ ligne: g.nom, services: g.services.slice(), a: l.facteur, date: new Date().toISOString(), avant: t.avant, erreursAvant, source: 'travail' }])));
        if (fait) l.applique = true;
      };
      if (pg.a.unGeste) pg.a.unGeste(faire); else faire();
    }
    async importerPlanning(fichier) {
      if (!fichier) return;
      const pg = this.page;
      try {
        const p = PL().lirePlanning(await T().lireFichier(fichier, MAX_REEL), { services: pg.services(), ateliers: pg.a.ateliers ? pg.a.ateliers() : [] });
        this.planning = p; this.fichierPlanning = fichier.name; this.erreurPlanning = null; this.rejeu = null; this.travail = null; this.calcul = null;
      } catch (e) { this.erreurPlanning = 'Planning refusé : ' + String(e.message || e).replace(/[.\s]*$/, '') + '. Rien n’a été remplacé.'; }
      pg.rendre();
    }
    /** Le rejeu des mois du calage avec le planning (moteur/periode.js), ou le calage du travail (moteur/calage-travail.js), jour après jour. */
    lancer(c, type) {
      const pg = this.page, r = pg.resultats.get(c.id);
      if (this.calcul || !this.planning) return;
      let p;
      try {
        const x = this.periodeDesMois(c);
        p = type === 'rejeu' ? PE().creerPeriode(x.unite, x.vols, { ...x.options, planning: this.planning })
          : CT().creerCalageTravail({ unite: x.unite, vols: x.vols, planning: this.planning, controle: r && r.r ? r.r.controle : null, correspondance: c.correspondance, options: x.options, services: this.services() });
      } catch (e) { this.erreurPlanning = (type === 'rejeu' ? 'Rejeu impossible : ' : 'Calage du travail impossible : ') + String(e.message || e).replace(/[.\s]*$/, '') + '.'; return pg.rendre(); }
      const k = this.calcul = { type, p, cle: this.cleDuRejeu(c) };
      this.erreurPlanning = null;
      const pas = () => {
        if (this.calcul !== k) return;
        const t0 = Date.now();
        try { while (!p.fini && Date.now() - t0 < 30) p.suivant(); }
        catch (e) { this.calcul = null; this.erreurPlanning = 'Calcul arrêté : ' + e.message; return pg.rendre(); }
        if (!p.fini) {
          const box = pg.hote(), b = box && box.querySelector('[data-cg-progression]'), t = box && box.querySelector('[data-cg-progression-texte]');
          if (b) { b.max = p.total; b.value = p.fait; } if (t) t.textContent = p.fait + ' jours sur ' + p.total;
          root.setTimeout(pas, 0); return;
        }
        this.calcul = null;
        if (type === 'rejeu') this.rejeu = { resultat: p.resultat(), cle: k.cle };
        else this.travail = { ...p.resultat(), cle: k.cle };
        pg.rendre();
      };
      pg.rendre(); root.setTimeout(pas, 0);
    }
    /** « Exporter la comparaison » : le classeur d'avant (echanges-calage.js), pour les mois et les groupes du calage. */
    async exporter(c) {
      const pg = this.page, x = pg.resultats.get(c.id); if (!x || !x.r) return;
      const r = x.r, t = this.rejeu && this.rejeu.cle === this.cleDuRejeu(c) ? this.rejeu : null;
      let rejeu = null;
      try { rejeu = t ? R().comparer(t.resultat.bilan, r.controle, c.correspondance, { rejeu: true, services: this.services() }) : null; } catch (e) { rejeu = null; }
      const octets = T().ecrireClasseur(root.OrlyEchangesCalage.calageVersClasseur({ comparaison: r.comparaison, reel: r.controle, rapport: r.rapport,
        ...(rejeu ? { rejeu } : {}), ...(this.travail && this.travail.cle === this.cleDuRejeu(c) ? { travail: this.travail } : {}) },
        { periode: r.periode || {}, reel: 'les mois passés', correspondance: c.nom, calculeLe: new Date() }));
      const Z = root.OrlyClasseurCompresse;
      T().telecharger('ory-calage-' + r.periode.debut + '-au-' + r.periode.fin + '.xlsx', Z ? await Z.compresser(octets) : octets);
    }
  }


  /* ==========================================================================
   *  « RÔLES ET SERVICES » (page « Calage », évolution 32, seconde moitié)
   *  La correspondance de « Réel et calage », devenue les groupes de rôles : chaque groupe relie des rôles du relevé
   *  d'heures à des services de la simulation (ou à l'encadrement d'un service, aux chauffeurs, à rien). La liste, puis
   *  « Modifier » un groupe à la place de la liste, avec un retour ; un groupe changé met les calages « à refaire ».
   *  Gardés dans « ory-calage-v1 », comme avant.
   * ==========================================================================*/
  const roleEnMots = r => P().roleEnMots(r), rolesDuReleve = e => P().rolesDuReleve(e), couvreEnMots = (g, f) => P().couvreEnMots(g, f);
  const pluriel = (n, un, plusieurs) => n + ' ' + (n > 1 ? plusieurs : un);

  class RolesEtServices {
    /** `page` : la page « Calage » (calage-page.js) ; le panneau lit ses réglages, ses mois passés, ses services. */
    constructor(page) { this.page = page; }

    html(p) {
      const r = this.page.reglages(), g = r.correspondance.lignes, roles = rolesDuReleve(this.page.mois().entree);
      const dans = new Set(g.flatMap(l => l.roles)), libres = roles.filter(x => !dans.has(x)), verrou = this.page.verrouille() ? ' disabled' : '';
      if (p.vue === 'groupe') return this.htmlGroupeDeRoles(p, r, libres);
      const manque = libres.length ? `<p class="ca-manque">${libres.length > 1 ? libres.length + ' rôles du relevé ne sont dans aucun groupe' : '1 rôle du relevé n’est dans aucun groupe'} :
          ${esc(libres.slice(0, 3).map(roleEnMots).join(', '))}${libres.length > 3 ? '…' : ''} ${simple(libres.length > 1 ? 'Un groupe pour chacun' : 'Lui faire un groupe', 'data-ca-action="groupes-libres"' + verrou)}</p>` : '';
      return this.page.tete('Rôles et services') + `<div class="ca-p-corps">
        <p>Chaque groupe relie des rôles du relevé d’heures à des services de la simulation.</p>
        ${manque}
        ${p.refus ? `<p class="ca-refus" role="alert">${esc(p.refus)}</p>` : ''}
        <div class="ca-p-liste"><table class="ca-table ca-petite"><thead><tr><th scope="col">Groupe de rôles</th><th scope="col">Rôles du relevé</th><th scope="col">Services simulés</th><th scope="col"><span class="sr-only">Modifier</span></th></tr></thead>
          <tbody>${g.length ? g.map((l, i) => `<tr data-ca-groupe-roles="${i}" tabindex="0" aria-label="Modifier le groupe « ${esc(l.nom)} »"><th scope="row">${esc(l.nom)}</th>
            <td>${esc(l.roles.map(roleEnMots).join(', ') || '—')}</td><td>${esc(couvreEnMots(l, id => this.page.nomService(id)))}</td><td class="ca-lien">Modifier</td></tr>`).join('')
            : '<tr><td colspan="4">Aucun groupe de rôles.</td></tr>'}</tbody></table></div>
        <div class="ca-actions">${plein('Nouveau groupe de rôles', 'data-ca-action="nouveau-groupe"' + verrou)}
          ${simple('Exporter', 'data-ca-action="exporter-groupes" title="Les groupes de rôles et vos choix, en JSON"')}
          ${simple('Importer', 'data-ca-action="choisir-groupes" title="Des groupes de rôles exportés (JSON)"' + verrou)}<input type="file" id="ca-groupes" accept=".json" hidden aria-label="Le fichier des groupes de rôles"></div></div>`;
    }

    /** « Modifier » un groupe de rôles : son nom, ses rôles, ce qu'il couvre, les heures d'un ETP. */
    htmlGroupeDeRoles(p, r, libres) {
      const l = r.correspondance.lignes[p.i]; if (!l) { p.vue = 'liste'; return this.html(p); }
      const services = this.page.services(), i = p.i, verrou = this.page.verrouille() ? ' disabled' : '';
      const couvre = l.services ? 'services' : l.encadrement !== undefined ? 'encadrement' : l.chauffeurs || 'hors';
      const detail = l.services ? `<fieldset class="ca-services"><legend>Services simulés</legend>${services.map(s => `<label><input type="checkbox" data-ca-champ="service" value="${esc(s.id)}"${l.services.includes(s.id) ? ' checked' : ''}${verrou}>${esc(s.nom)}</label>`).join('')}</fieldset>`
        : l.encadrement !== undefined ? `<label class="ca-champ">Service encadré<select data-ca-champ="service"${verrou}>${services.map(s => `<option value="${esc(s.id)}"${s.id === l.encadrement ? ' selected' : ''}>${esc(s.nom)}</option>`).join('')}</select></label>` : '';
      const bases = r.correspondance.bases, base = bases.defaut, fr = x => String(x).replace('.', ',');
      const heures = (role, b) => `<input type="text" inputmode="decimal" data-ca-champ="base-titulaires"${role ? ` data-ca-role="${esc(role)}"` : ''} value="${esc(fr(b.titulaires))}" aria-label="Heures d’un ETP titulaire${role ? ', ' + esc(roleEnMots(role)) : ''}"${verrou}> h titulaire
          <input type="text" inputmode="decimal" data-ca-champ="base-interim"${role ? ` data-ca-role="${esc(role)}"` : ''} value="${esc(fr(b.interim))}" aria-label="Heures d’un ETP intérimaire${role ? ', ' + esc(roleEnMots(role)) : ''}"${verrou}> h intérim`;
      const aPart = l.roles.filter(x => bases[x]), sansBase = l.roles.filter(x => !bases[x]);
      return this.page.tete(l.nom, ['roles', 'Rôles et services']) + `<div class="ca-p-corps" data-ca-groupe="${i}">
        <label class="ca-champ">Nom du groupe<input type="text" data-ca-champ="nom-groupe" value="${esc(l.nom)}" maxlength="160" autocomplete="off"${verrou}></label>
        ${p.refus ? `<p class="ca-refus" role="alert">${esc(p.refus)}</p>` : ''}
        <div class="ca-champ"><span>Rôles du relevé</span><div class="ca-roles">${l.roles.map(x => `<span class="ca-role">${esc(roleEnMots(x))}<button type="button" class="ca-retirer-role" data-ca-retirer-role="${esc(x)}" aria-label="Retirer ${esc(roleEnMots(x))}"${verrou}>×</button></span>`).join('') || '<span>aucun</span>'}
          ${libres.length ? `<select data-ca-champ="ajout-role" aria-label="Ajouter un rôle à ${esc(l.nom)}"${verrou}><option value="">+ un rôle</option>${libres.map(x => `<option value="${esc(x)}">${esc(roleEnMots(x))}</option>`).join('')}</select>` : ''}</div></div>
        <label class="ca-champ">Ce qu’il couvre<select data-ca-champ="couvre"${verrou}>${COUVRE.map(([k, t]) => `<option value="${k}"${k === couvre ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        ${detail}
        <div class="ca-champ"><span>Un ETP, pour tous les rôles</span><div class="ca-base">${heures(null, base)}</div></div>
        ${aPart.map(x => `<div class="ca-champ"><span>Un ETP, ${esc(roleEnMots(x))}</span><div class="ca-base">${heures(x, bases[x])}</div></div>`).join('')}
        ${sansBase.length ? `<select data-ca-champ="base-role" aria-label="Des heures à part pour un rôle"${verrou}><option value="">Des heures à part pour un rôle…</option>${sansBase.map(x => `<option value="${esc(x)}">${esc(roleEnMots(x))}</option>`).join('')}</select>` : ''}
        <div class="ca-actions ca-bas">${simple('Supprimer ce groupe', 'data-ca-action="supprimer-groupe"' + verrou)}</div></div>`;
    }

    /* ---- les groupes de rôles : les gestes ------------------------------------------------- */

    nouveauNom(base, lignes) {
      const noms = new Set(lignes.map(l => l.nom));
      let n = base, k = 2;
      while (noms.has(n)) n = base + ' ' + k++;
      return n;
    }
    nouveauGroupe() {
      const r = this.page.reglages(), nom = this.nouveauNom('Nouveau groupe', r.correspondance.lignes);
      if (this.page.changerReglages('Groupe de rôles « ' + nom + ' » ajouté : les calages sont à refaire.', x => { x.correspondance.lignes.push({ nom, roles: [], hors: true }); }))
        this.page.ouvrir({ genre: 'roles', vue: 'groupe', i: r.correspondance.lignes.length }, '[data-ca-champ="nom-groupe"]');
    }
    groupesLibres() {
      const r = this.page.reglages(), dans = new Set(r.correspondance.lignes.flatMap(l => l.roles)), libres = rolesDuReleve(this.page.mois().entree).filter(x => !dans.has(x));
      if (!libres.length) return;
      this.page.changerReglages(pluriel(libres.length, 'groupe de rôles ajouté', 'groupes de rôles ajoutés') + ', hors simulation : dites ce que chacun couvre.', x => {
        for (const role of libres) x.correspondance.lignes.push({ nom: this.nouveauNom(roleEnMots(role), x.correspondance.lignes), roles: [role], hors: true });
      });
    }
    /** Un changement du groupe ouvert : `f(groupe, correspondance)`. Refusé, la raison se lit dans le panneau. */
    changerGroupe(texte, f) {
      const p = this.page.panneau; if (!p || p.genre !== 'roles' || p.vue !== 'groupe') return;
      p.refus = null;
      this.page.changerReglages(texte, x => f(x.correspondance.lignes[p.i], x.correspondance));
    }
    choixGroupe(el) {
      const k = el.dataset.caChamp, services = this.page.services();
      if (k === 'nom-groupe') {
        const nom = String(el.value || '').trim(), l = this.page.reglages().correspondance.lignes[this.page.panneau.i];
        if (!nom) { this.page.panneau.refus = 'Un nom est attendu : écrivez celui du groupe.'; return this.page.rendre(); }
        if (l && nom !== l.nom) this.changerGroupe('Groupe renommé « ' + nom + ' » : les calages sont à refaire.', g => { g.nom = nom; });
        return;
      }
      if (k === 'ajout-role' && el.value) return this.changerGroupe('« ' + roleEnMots(el.value) + ' » ajouté au groupe : les calages sont à refaire.', g => { g.roles.push(el.value); });
      if (k === 'couvre') {
        const premier = (services[0] || {}).id;
        if ((el.value === 'services' || el.value === 'encadrement') && !premier) { this.page.panneau.refus = 'Aucun service dans l’unité : rien à couvrir.'; return this.page.rendre(); }
        return this.changerGroupe('Ce que couvre le groupe a changé : les calages sont à refaire.', g => {
          for (const x of ['services', 'encadrement', 'chauffeurs', 'hors']) delete g[x];
          if (el.value === 'services') g.services = [premier]; else if (el.value === 'encadrement') g.encadrement = premier;
          else if (el.value === 'camion' || el.value === 'vl') g.chauffeurs = el.value; else g.hors = true;
        });
      }
      if (k === 'service') return this.changerGroupe('Les services du groupe ont changé : les calages sont à refaire.', g => {
        if (g.encadrement !== undefined) g.encadrement = el.value;
        else g.services = el.checked ? [...new Set(g.services.concat([el.value]))] : g.services.filter(s => s !== el.value);
      });
      if (k === 'base-titulaires' || k === 'base-interim') {
        const v = +String(el.value).replace(',', '.'), role = el.dataset.caRole || 'defaut';
        return this.changerGroupe('Heures d’un ETP enregistrées : les calages sont à refaire.', (g, c) => {
          const b = c.bases[role] = c.bases[role] || { ...c.bases.defaut };
          b[k === 'base-titulaires' ? 'titulaires' : 'interim'] = v;
        });
      }
      if (k === 'base-role' && el.value) return this.changerGroupe('Des heures à part pour « ' + roleEnMots(el.value) + ' » : les calages sont à refaire.', (g, c) => { c.bases[el.value] = { ...c.bases.defaut }; });
    }
    exporterGroupes() {
      const r = this.page.reglages();
      T().telecharger('ory-groupes-de-roles.json', JSON.stringify({ ...r.correspondance, decisions: r.decisions }, null, 2), 'application/json');
    }
    async importerGroupes(fichier) {
      if (!fichier) return;
      let brut;
      try {
        if (fichier.size > 1024 * 1024) throw new Error('fichier trop volumineux (1 Mo au plus).');
        try { brut = JSON.parse(await fichier.text()); } catch (e) { throw new Error('ce n’est pas un fichier JSON lisible.'); }
      } catch (e) { if (this.page.panneau) this.page.panneau.refus = 'Fichier refusé : ' + e.message; return this.page.rendre(); }
      this.page.changerReglages('Groupes de rôles importés : les calages sont à refaire.', x => {
        x.correspondance = { bases: brut.bases, lignes: brut.lignes };
        if (brut.decisions !== undefined) x.decisions = brut.decisions;
      });
    }
    /** « Retirer » un rôle du groupe ouvert. */
    retirerRole(role) { this.changerGroupe('« ' + roleEnMots(role) + ' » retiré du groupe : les calages sont à refaire.', g => { g.roles = g.roles.filter(x => x !== role); }); }
    /** Les boutons du panneau. */
    action(quoi) {
      const pg = this.page, p = pg.panneau;
      if (quoi === 'nouveau-groupe') return this.nouveauGroupe();
      if (quoi === 'groupes-libres') return this.groupesLibres();
      if (quoi === 'exporter-groupes') return this.exporterGroupes();
      if (quoi === 'choisir-groupes') { const f = root.document.getElementById('ca-groupes'); if (f) f.click(); return; }
      if (quoi === 'supprimer-groupe' && p && p.vue === 'groupe') {
        const l = pg.reglages().correspondance.lignes[p.i]; if (!l) return;
        if (pg.changerReglages('Groupe de rôles « ' + l.nom + ' » supprimé : les calages sont à refaire.', x => { x.correspondance.lignes.splice(p.i, 1); })) {
          pg.panneau = { genre: 'roles', vue: 'liste' }; pg.rendre(); pg.focus('#ca-p-titre');
        }
      }
    }
  }

  const api = { VueCalage, DetailGroupe, RolesEtServices };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyCalageVue = api;
})(typeof window !== 'undefined' ? window : globalThis);
