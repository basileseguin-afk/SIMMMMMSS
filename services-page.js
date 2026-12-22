/* « Services et équipes » : six pages en une (version 1, évolution 22 b).
 *
 * Une chose se règle à un seul endroit. Cette page reprend « Services et
 * équipes », « Horaires des équipes », « Équipes une par une », « Temps par
 * vol », « Temps par vol par service » et « Liste des services ».
 *
 *   à gauche   la liste des services, de l'amont vers l'aval, avec pour chacun
 *              son nombre d'équipes ou « toujours ouvert » : une liste plate
 *              (règle 11) ; en tête, le bouton « Ajouter un service », qui ouvre
 *              ses champs à la place de la fiche ; en bas, les services supprimés ;
 *   à droite   la fiche du service choisi — son nom et ce qu'il fait, les chemins
 *              qui passent par lui (des liens), ses alertes (une ligne chacune),
 *              puis trois onglets, à la manière de « Liste · Étapes » (PROMPT
 *              45c c) : « Équipes » (un tableau, « Ajouter une équipe », l'effectif
 *              de ses équipes), « Temps par vol » (ou ses minutes par compagnie,
 *              ses débits, ses durées de lavage : ce qui joue pour lui), « Réglages
 *              avancés ». Rien ne se replie ; les explications sont derrière le
 *              « ? » de la page ;
 *              ou la fiche d'une équipe, ouverte d'un clic sur sa ligne, avec
 *              tous ses réglages et un retour au service.
 *
 * Plus aucun résultat ici : ni heure de fin, ni attente, ni charge, ni effectif
 * calculé. « Voir ce service dans les résultats » y mène.
 *
 * Rien n'est réécrit : les éditeurs sont ceux de unite.js (commun avec la
 * version 2, que ce module ne modifie pas) et de ateliers.js. La page hérite
 * de `MonUnite` ; elle demande la fiche d'avant, sans les résultats, et en
 * range les morceaux autrement. Les champs gardent leurs attributs : les
 * mêmes gestes écrivent les mêmes données.
 */
(function (root) {
  'use strict';

  /** Évolution 55 (g) : à côté du choix « constant », ce qu'il ne fait pas (fiche-equipe.js dit le même). */
  const SANS_TEMPS = ' <small class="se-sans-temps">aucun temps compté</small>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pl = (n, mot, pluriel) => n + ' ' + (n > 1 ? (pluriel || mot + 's') : mot);
  const jourLu = j => (!j ? 'J' : 'J' + (j > 0 ? '+' : '') + j);
  /** Au plus `max` commandes écrites, puis leur nombre. */
  /** Ce que partagent les fiches (PROMPT 45c) : compter les mots, couper une ligne, sortir une explication. */
  const FA = typeof module !== 'undefined' && module.exports && typeof require === 'function' ? require('./fiches-aide.js') : root.OrlyFichesAide;
  const quelques = (noms, max = 3) => noms.slice(0, max).join(', ') + (noms.length > max ? '… (' + noms.length + ')' : '');

  /** Quand une mise à disposition sert : toujours, à ses heures, ou par vagues. */
  function ouvertureLue(a) {
    if (a.permanent === false) return pl((a.vagues || []).length, 'vague');
    return a.ouverture ? 'de ' + a.ouverture.de + ' à ' + a.ouverture.a : 'toujours ouvert';
  }

  /**
   * Une équipe, telle que la lit le tableau « Ses équipes » : ce qu'on a réglé, jamais un résultat.
   * @param {object} a l'équipe (une case de l'état)
   * @param {{calcule?: boolean, etiquette?: (c: string) => string}} o `calcule` : son effectif se calcule (d'après ses
   *   temps par vol et les vols) — le tableau le dit, sans donner de nombre ; `etiquette` : le nom d'une commande.
   * @returns {{nom: string, debut: string, jour: string, personnes: string, prepare: string}}
   */
  function resumeEquipe(a, o = {}) {
    const etiquette = o.etiquette || (c => String(c));
    const cmds = [...new Set((a.lots || []).flat())];
    const pers = n => (+n || 0) + ' pers.';
    if (a.type === 'dispo') return { nom: a.nom, debut: ouvertureLue(a), jour: 'chaque jour',
      personnes: +a.personnes > 0 ? pers(a.personnes) + ' sur la journée' : '—', prepare: 'sert toutes les commandes' };
    const base = { nom: a.nom, debut: a.debut || '—', jour: jourLu(a.jour) };
    if (a.type === 'lavage') return { ...base, jour: jourLu(a.jour) + ' de l’arrivée', personnes: pers(a.personnes), prepare: a.parVol ? 'lave les retours, vol par vol' : 'lave les retours, au débit' };
    if (a.type === 'handling') return { ...base, jour: 'J', personnes: (a.creneaux || []).length ? 'par camion' : pers(a.personnes), prepare: 'charge les vols, dans l’ordre des départs' };
    if (a.type === 'appui') return { ...base, personnes: o.calcule ? 'calculé' : pers(a.personnes), prepare: 'hors tunnel : présente à ses heures' };
    if (a.parCompagnie) { const cies = a.compagnies || [];
      return { ...base, personnes: pers(a.personnes), prepare: cies.length ? quelques(cies.map(String), 6) : 'aucune compagnie pour l’instant' }; }
    return { ...base, personnes: o.calcule ? 'calculé' : pers(a.personnes),
      prepare: cmds.length ? quelques(cmds.map(etiquette)) : 'rien pour l’instant' };
  }

  /**
   * Ce que la liste dit d'un service : son nombre d'équipes, ou « toujours ouvert » pour une mise à disposition.
   * @param {string} nature la nature du service (`dispo`, `manuel`, `lavage`…)
   * @param {object[]} cases ses équipes
   */
  function sousTitre(nature, cases) {
    const l = cases || [];
    if (nature === 'dispo' && l.length) return l.length === 1 ? ouvertureLue(l[0]) : pl(l.length, 'équipe');
    return l.length ? pl(l.length, 'équipe') : 'aucune équipe';
  }

  /** Le titre de la section des temps, selon ce que fait le service. */
  const TITRES_TEMPS = { manuel: 'Ses temps par vol', categories: 'Ses minutes par compagnie', robot: 'Ses temps par vol et ses débits',
    lavage: 'Ses durées de lavage', handling: 'Son temps par vol' };

  /** Les noms qu'une ligne écrit, puis « et n autres » ; les lignes de l'encart, avant « et n autres ». */
  const NOMS = 4;
  const nommer = noms => (noms.length > NOMS ? noms.slice(0, NOMS).join(', ') + ' et ' + pl(noms.length - NOMS, 'autre')
    : noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : (noms[0] || ''));

  /**
   * Les lignes de l'encart « à compléter » d'un service (correction 23 c) : une par point du bilan, comme avant, mais
   * chacune nomme les commandes ou les compagnies en cause (quatre au plus, puis « et n autres »), et dit où cela se règle.
   * Les points sont ceux du bilan (unite.js, commun avec la version 2, non modifié), dans le même ordre ; un point que la
   * page ne sait pas détailler garde son texte, sans geste.
   * @param {{points:string[], attendues?:string[], vides?:object[], cases?:object[]}} b  le bilan du service
   * @param {{libelle?:Function, enClair?:Function, passent?:string[], sansTemps?:string[], compagniesSansTemps?:string[]}} o
   *   libelle(id) — le nom d'une commande ; passent — les commandes qui passent par un service sans équipe ; sansTemps —
   *   celles dont le temps par vol manque ; compagniesSansTemps — les compagnies sans heures par vol (un service par compagnie).
   * @returns {Array<{texte:string, court?:string, noms?:Array<{nom:string, geste:object}>, geste?:object}>}
   *   noms  — chaque nom se clique, et mène à son endroit ; geste — toute la ligne se clique ; court — ce que la ligne
   *   dit sur la page, en moins de douze mots avec son geste (PROMPT 45c c), quand `texte` est plus long : `texte` va
   *   derrière le « ? ».
   *   Un geste : {genre, texte?, equipe?, commande?, compagnie?} — `cocher` (la case de la commande, dans la fiche de
   *   l'équipe), `equipe` (la fiche de l'équipe), `ajouter` (« Ajouter une équipe »), `temps` (le champ du temps par vol).
   */
  function lignesACompleter(b, o = {}) {
    const lib = o.libelle || String, clair = o.enClair || (t => t), out = [];
    const cochent = (b.cases || []).filter(a => !a.type || a.type === 'manuel' || a.type === 'robot');
    // Plusieurs équipes : la case s'ouvre dans celle qui prépare déjà le plus de commandes de la même compagnie ; à
    // défaut, dans la première.
    const cieDe = id => String(id).split('/')[0];
    const equipeDe = id => cochent.reduce((m, a) => {
      const n = (a.lots || []).flat().filter(c => cieDe(c) === cieDe(id)).length;
      return n > m.n ? { n, a } : m;
    }, { n: 0, a: cochent[0] }).a;
    // Quatre noms au plus ; le suivant dit combien il en reste, et mène au premier d'entre eux.
    const nommes = (ids, geste) => ids.slice(0, NOMS).map(id => ({ nom: lib(id), geste: geste(id) }))
      .concat(ids.length > NOMS ? [{ nom: 'et ' + pl(ids.length - NOMS, 'autre'), geste: geste(ids[NOMS]) }] : []);
    for (const p of b.points || []) {
      const attendues = /à cocher dans une équipe$/.test(p) ? (b.attendues || []) : [];
      if (attendues.length && cochent.length)
        out.push({ texte: cochent.length === 1 ? 'À cocher dans « ' + cochent[0].nom + ' »' : 'À cocher dans une équipe',
          noms: nommes(attendues, id => ({ genre: 'cocher', equipe: equipeDe(id).id, commande: id, texte: equipeDe(id).nom })) });
      // Aucune équipe d'ici ne prépare de commande (une équipe hors tunnel, une mise à disposition) : il en faut une.
      else if (attendues.length)
        out.push({ texte: nommer(attendues.map(lib)) + ' : à cocher dans une équipe, et aucune d’ici ne prépare de commande',
          court: pl(attendues.length, /compagnie/.test(p) ? 'compagnie' : 'commande') + ' à cocher, sans équipe ici', geste: { texte: 'Ajouter une équipe', genre: 'ajouter' } });
      else if (/ne prépar(e|ent) rien$/.test(p) && (b.vides || []).length)
        for (const a of b.vides) out.push({ texte: '« ' + a.nom + ' » ne prépare rien', geste: { texte: 'Cocher ses commandes', genre: 'equipe', equipe: a.id } });
      else if (/par ici, sans équipe$/.test(p) && (o.passent || []).length)
        out.push({ texte: nommer(o.passent.map(lib)) + (o.passent.length > 1 ? ' passent' : ' passe') + ' par ici, sans équipe',
          court: pl(o.passent.length, 'commande passe', 'commandes passent') + ' ici, sans équipe', geste: { texte: 'Ajouter une équipe', genre: 'ajouter' } });
      else if (/^(temps par vol|heures de travail) à remplir$/.test(p))
        out.push((o.sansTemps || []).length ? { texte: 'Temps par vol à remplir', noms: nommes(o.sansTemps, id => ({ genre: 'temps', commande: id })) }
          : { texte: clair(p), geste: { texte: 'Remplir', genre: 'temps' } });
      else if (p === 'heures par vol à remplir' && (o.compagniesSansTemps || []).length)
        out.push({ texte: 'Heures par vol à remplir', noms: nommes(o.compagniesSansTemps, cie => ({ genre: 'temps', compagnie: cie })) });
      else out.push({ texte: clair(p) });
    }
    // Une ligne plus longue que onze mots se coupe sur la page ; elle se lit en entier derrière le « ? ».
    for (const l of out) if (!l.court && !l.noms && FA && FA.mots(l.texte) + (l.geste ? FA.mots(l.geste.texte) : 0) > FA.ALERTE) l.court = FA.court(l.texte, FA.ALERTE - (l.geste ? FA.mots(l.geste.texte) : 0));
    return out;
  }

  const api = { resumeEquipe, sousTitre, ouvertureLue, TITRES_TEMPS, lignesACompleter };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  const U = root.OrlyUnite;
  if (!U || !U.MonUnite) { root.OrlyServicesPage = api; return; }
  const PC = root.OrlyParcours;
  const I = () => root.OrlyIcones;
  const pic = (nom, classe) => (I() ? I().ico(nom, classe) : '');

  class PageServices extends U.MonUnite {
    /* `a` : l'adaptateur de `MonUnite`, plus
     *   resultats(id)   — ouvrir les résultats sur ce service
     *   rattachement(id)— le choix « rattaché à » d'un service ajouté au plan (du HTML), ou ''
     *   supprimes()     — { n, html } : les services supprimés et les zones du plan qui n'en sont pas
     *   jouent()        — OrlyJouent (ce qui joue pour un service), s'il est chargé */
    constructor(a) {
      super(a);
      this.equipeOuverte = null;   // l'équipe dont la fiche est ouverte, à la place de celle du service
      this.panneau = null;         // 'supprimes' : les services supprimés, à la place de la fiche
      this.onglet = null;          // l'onglet de la fiche d'un service : il vaut pour la visite (PROMPT 45c c)
      this.aideFiche = [];         // les explications sorties de la fiche affichée, pour le « ? » de la page
      // La visite d'une fiche (évolution 49 a) : les champs qu'un lien « + … » a montrés y restent jusqu'à ce qu'on la quitte ;
      // l'onglet de la fiche d'un handling aussi (évolution 50).
      this.visite = { cle: '', ouverts: new Set(), onglet: null, vue: null };
      this.lierPage();
    }

    /** Les équipes d'un service, et celles d'un autre service qui le font aussi, à la chaîne. */
    equipesDe(id) {
      const st = this.etat;
      return { siennes: (st.ateliers || []).filter(a => a.service === id),
        chainees: (st.ateliers || []).filter(a => a.type === 'manuel' && a.fusion === id && a.service !== id) };
    }

    /** Les champs ouverts pendant la visite de la fiche `cle` ; une autre fiche, une autre visite (et son premier onglet). */
    visiteDe(cle) {
      if (this.visite.cle !== cle) this.visite = { cle, ouverts: new Set(), onglet: null, vue: null };
      return this.visite.ouverts;
    }

    /** Choisir un service : sa fiche, pas celle d'une équipe. */
    ouvrir(id) { this.equipeOuverte = null; this.panneau = null; super.ouvrir(id); }

    /**
     * Ouvrir la fiche d'une équipe, dans son service — ou dans le service `depuis` qu'elle fait aussi, à la chaîne :
     * elle s'y règle de la même façon. `null` : revenir à la fiche du service.
     */
    ouvrirEquipe(id, depuis) {
      const a = id && (this.etat.ateliers || []).find(x => x.id === id);
      this.panneau = null;
      if (a) { this.equipeOuverte = a.id; super.ouvrir(depuis && depuis === a.fusion ? depuis : a.service); }
      else { this.equipeOuverte = null; this.rendreServices(); }
      const f = root.document.querySelector('#mu-services .mu-fiche'); if (f) f.scrollTop = 0;
      return !!a;
    }

    /**
     * Arriver par le nom ou le lien d'une page d'avant (évolution 22 b), au bon endroit : `liste` — la liste des
     * services (« Liste des services ») ; `equipes` — la section « Ses équipes » du service choisi (« Horaires des
     * équipes », « Équipes une par une ») ; `temps` — celle de ses temps par vol (« Temps par vol », « Temps par vol par
     * service »), dépliée ; `supprimes` — les services supprimés et les zones du plan, au bas de la liste. La fiche d'une
     * équipe se referme : on arrive sur le service.
     */
    allerA(lieu) {
      // « Temps par vol » (l'ancienne page, correction 23 g) : le récap des temps de « Commandes » (évolution 28 e).
      if (lieu === 'tous' && this.a.versTousLesTemps) return void this.a.versTousLesTemps();
      // Avant lui : l'entrée « Tous les temps par vol », le clavier sur sa recherche.
      if (lieu === 'tous' && this.tousLesTemps()) {
        this.equipeOuverte = null; this.panneau = 'temps';
        this.rendreServices();
        const cherche = root.document.querySelector('#mu-services #rg-recap-filtre');
        if (cherche) cherche.focus({ preventScroll: true });
        return;
      }
      if (lieu === 'tous') lieu = 'temps';
      if (lieu === 'ajout') { this.equipeOuverte = null; this.panneau = 'ajout'; this.rendreServices(); return; }
      this.equipeOuverte = null; this.panneau = lieu === 'supprimes' ? 'supprimes' : null;
      // Un onglet de la fiche (PROMPT 45c c) : celui que l'endroit demande.
      if (lieu === 'equipes' || lieu === 'temps' || lieu === 'avance') this.onglet = lieu;
      this.rendreServices();
      const box = root.document.getElementById('mu-services'); if (!box) return;
      const section = () => box.querySelector(`.se-fiche [data-se-onglet="${lieu}"]`);
      // Le service choisi n'a pas cette section (une mise à disposition n'a pas de temps par vol) : le premier de la
      // liste qui l'a, de l'amont vers l'aval.
      if ((lieu === 'equipes' || lieu === 'temps') && !section()) {
        const ids = [...box.querySelectorAll('.se-liste [data-mu-choisir]')].map(x => x.dataset.muChoisir);
        const depart = this.choisi;
        if (!ids.some(id => { super.ouvrir(id); return !!section(); }) && depart) super.ouvrir(depart);
      }
      const cible = lieu === 'supprimes' ? box.querySelector('.se-vers-supprimes')
        : lieu === 'liste' ? box.querySelector('.se-liste .mu-svc.actif') || box.querySelector('.se-liste .mu-svc[data-mu-choisir]')
        : section();
      if (!cible) return;
      cible.scrollIntoView({ block: 'nearest' });
      cible.focus({ preventScroll: true });
    }

    /**
     * Une équipe de plus : sa fiche s'ouvre, pour lui donner son heure, ses personnes et ce qu'elle prépare. Le curseur
     * va dans son premier champ ; pour une équipe de plonge en plus (elle lave comme la première, à ses heures), dans
     * son heure : c'est ce qu'on règle, comme avant.
     */
    ajouterEquipe(service) {
      const avant = new Set((this.etat.ateliers || []).map(a => a.id));
      const releve = (this.etat.ateliers || []).some(a => a.service === service && a.type === 'lavage');
      super.ajouterEquipe(service);
      const neuve = (this.etat.ateliers || []).find(a => !avant.has(a.id));
      if (!neuve) return;
      this.ouvrirEquipe(neuve.id);
      const fiche = root.document.querySelector(`#mu-services [data-at="${CSS.escape(neuve.id)}"]`);
      const heure = releve && neuve.type === 'lavage' && fiche ? fiche.querySelector('[data-at-champ="debut"]') : null;
      const el = heure || (fiche && fiche.querySelector('input'));
      if (!el) return;
      el.focus({ preventScroll: true });
      if (heure && el.select) el.select();
    }

    /* ---- les fournisseurs (évolution 24 a ; évolution 33 : ils se règlent dans la fiche de chaque commande) ------- */

    /** De quoi nommer les services et dire leur nature, pour fournisseurs.js. La nature choisie d'un service encore
     *  sans équipe compte, comme dans sa fiche. */
    optionsFournisseurs() {
      const st = this.etat, sans = id => !(st.ateliers || []).some(a => a.service === id);
      return { services: this.a.services().map(s => s.id), nom: id => this.nom(id),
        nature: id => (this.natures[id] && sans(id) ? this.natures[id] : PC.natureService(st, id, this.nom(id))) };
    }

    /** Ce service est-il un fournisseur ? Sans fournisseurs.js (la page d'avant), aucun ne l'est. */
    estFournisseur(s) { const F = root.OrlyFournisseurs; return !!F && F.estFournisseur(this.etat, s, this.optionsFournisseurs()); }

    /** La première commande de la journée dont le chemin passe par ce service (un fournisseur, ses clients) ; ou rien. */
    commandeQuiPassePar(s) {
      const P = root.MoteurProduction, c = (this.at.classes || []).find(x => { const p = PC.fluxDe(this.etat, x); return !!p && P.servicesDuParcours(p).includes(s); });
      return c ? c.id : null;
    }

    /**
     * La fiche de cette commande, dans « Commandes », où ses fournisseurs se règlent (évolution 33) ; sans commande, la
     * page. `vise` ({fournisseur, service}) : la case de ce fournisseur (à cette étape) prend le clavier.
     */
    ouvrirFicheCommande(cmd, vise) {
      if (cmd && this.a.commande) return void this.a.commande(cmd, vise);
      if (this.a.page) this.a.page('mu-commandes');
    }

    /* ---- l'encart « Lié au handling » d'un service par compagnie (correction 23 e) --------------------------------- */

    /**
     * La phrase dit le service par son nom : « son armement » ne veut rien dire pour un service par compagnie qui ne
     * s'appelle pas « Armement ». Les liens d'un chemin se règlent dans « Chemins » : chaque chemin à reprendre est un
     * lien qui l'y ouvre, ce service choisi, et plus aucun bouton n'écrit de lien d'ici (« Le relier au seul handling »,
     * « L'ajouter à tous les chemins, relié au handling »). Remplace celui de unite.js, commun avec la version 2, non modifié.
     */
    lienHandling(s) {
      const st = this.etat, nom = esc(s.nom), handlings = (st.ateliers || []).filter(a => a.type === 'handling');
      // Seulement les chemins que suivent les commandes et qui passent par lui ; un lien vers un handling suffit.
      const aReprendre = handlings.length ? PC.armementACorriger(st, [s.id], this.handlings(st), this.at.classes) : [];
      const suivis = new Set((this.at.classes || []).map(c => (PC.fluxDe(st, c) || {}).id).filter(Boolean));
      const dans = (st.parcours || []).some(p => suivis.has(p.id) && (p.noeuds || []).includes(s.id));
      const chemin = x => `<button type="button" class="lien-discret mu-arm-chemin" data-mu-arm-chemin="${esc(x.parcours.id)}" data-service="${esc(s.id)}"
          title="Ouvrir ce chemin dans « Chemins », sur ${nom}">« ${esc(x.parcours.nom || x.parcours.id)} »</button> (${
        x.raison === 'autres' ? 'relié aussi à ' + x.avec.map(id => esc(this.nom(id))).join(', ') : 'pas relié au handling'})`;
      const ou = !handlings.length ? ''
        : aReprendre.length ? `<p class="mini-note mu-arm-reprendre">À reprendre dans ${aReprendre.length > 1 ? 'ces chemins' : 'ce chemin'} : ${aReprendre.map(chemin).join(', ')}.
          Dans un chemin, ${nom} se relie au handling, et à lui seul : cela se règle dans « Chemins ».</p>`
        : dans ? `<p class="mini-note mu-arm-ok">${pic('check', 'ico-texte')} Dans chaque chemin qui passe par lui, en branche à part, relié seulement au handling.</p>`
        : `<p class="mini-note mu-arm-aucun">Aucun chemin ne passe encore par ${nom} : ajoutez-le comme étape dans
          <button type="button" class="lien-discret" data-page="mu-flux">Chemins →</button>, relié au handling.</p>`;
      return `<div class="mu-lien-handling"><p><span aria-hidden="true">🚚</span> <b>Lié au handling.</b> ${handlings.length
        ? `Le handling attend ${nom} avant de charger un vol, pour les compagnies qui passent par lui : celles dont un chemin passe par ce service, ou qu’une de ses équipes a cochées. Il charge les autres sans l’attendre.`
        : `Pas encore de handling dans l’unité : créez-en un, puis reliez-lui ${nom} dans « Chemins ».`}</p>
        ${ou}</div>`;
    }

    /**
     * L'encart « Lié au handling », en une ligne (PROMPT 45c c) : ce qu'il dit du handling part derrière le « ? » ; reste
     * l'état, avec ses liens — les chemins à reprendre (le premier, puis « et n autres »), ou « Chemins → ».
     */
    ligneHandling(s, lien, aide) {
      const A = root.OrlyFichesAide, p = lien.querySelector('p'), reprendre = lien.querySelector('.mu-arm-reprendre');
      if (p) aide.push({ titre: 'Lié au handling', html: p.innerHTML.replace(/<span aria-hidden="true">🚚<\/span>\s*/, '') });
      // Ce que disait l'état, en entier (rien ne se perd) ; ses gestes restent dans la ligne.
      const dit = lien.querySelector('.mu-arm-reprendre, .mu-arm-ok, .mu-arm-aucun');
      if (dit) aide.push({ titre: 'Lié au handling', html: A.sansGestes(dit) });
      // L'état garde sa classe d'avant (`mu-arm-reprendre`, `mu-arm-ok`, `mu-arm-aucun`) : il se lit comme avant.
      let etat, cls = 'mu-arm-sans';
      if (reprendre) {
        cls = 'mu-arm-reprendre';
        const ch = [...reprendre.querySelectorAll('[data-mu-arm-chemin]')];
        etat = `À reprendre : <a href="#" class="lien-discret" data-mu-arm-chemin="${esc(ch[0].dataset.muArmChemin)}" data-service="${esc(s.id)}">${esc(A.court(ch[0].textContent, 4))} →</a>`
          + (ch.length > 1 ? ` et ${pl(ch.length - 1, 'autre')}` : '');
      } else if (lien.querySelector('.mu-arm-ok')) { cls = 'mu-arm-ok'; etat = `${pic('check', 'ico-texte')} relié au seul handling, dans chaque chemin.`; }
      else if (lien.querySelector('.mu-arm-aucun')) { cls = 'mu-arm-aucun'; etat = `aucun chemin ne passe ici. <a href="#" class="lien-discret" data-page="mu-flux">Chemins →</a>`; }
      else etat = 'pas encore de handling dans l’unité.';
      return `<div class="mu-lien-handling se-alerte"><p class="${cls}"><span aria-hidden="true">🚚</span> <b>Lié au handling</b> : ${etat}</p></div>`;
    }

    /* ---- l'encart « à compléter » et l'endroit exact où un point se règle (correction 23 c) ------------------------ */

    /** L'encart « à compléter » d'un service : une ligne par point, qui nomme les commandes ou les compagnies en cause ; chaque nom se clique. */
    encartACompleter(s, b, classes, motAjout, aide = []) {
      const P = root.MoteurProduction, rg = this.a.rg ? this.a.rg() : null;
      const parCie = b.nature === 'categories', siennes = parCie ? (this.at.classesDe(s.id) || []) : classes;
      // Une commande d'un service par compagnie (« NORD/@… ») se dit par sa compagnie.
      const lib = id => { const t = String(id); return !t.includes('/') ? t : t.includes('/@') ? t.slice(0, t.indexOf('/')) : P.libelleClasse(t); };
      // Sans équipe : les commandes qui passent par ici (la grille du service, comme pour son bilan).
      const grille = !b.cases.length && b.passent ? PC.grille(this.etat, s.id, '-', siennes) : null;
      const bloc = b.sansTemps && rg ? rg.blocService({ id: s.id, nom: s.nom }) : null;
      const lignes = lignesACompleter(b, { libelle: lib, enClair: P.enClair,
        passent: grille ? siennes.filter(c => grille.get(c.id).etat !== 'hors').map(c => c.id) : [],
        sansTemps: bloc ? bloc.manquent.map(c => c.id) : [],
        compagniesSansTemps: parCie ? siennes.filter(c => c.minutes == null).map(c => c.cie) : [] });
      const attrs = g => ['genre', 'equipe', 'commande', 'compagnie'].filter(k => g[k]).map(k => `data-se-${k === 'genre' ? 'viser' : k}="${esc(g[k])}"`).join(' ');
      // Ce qu'un nom ouvre, dit au survol : l'équipe où le cocher, ou son champ.
      const ou = (n, g) => (g.genre === 'cocher' ? 'Ouvrir « ' + g.texte + ' », pour y cocher ' + n : 'Ouvrir le champ de ' + n);
      // PROMPT 45c (c) : chaque ligne tient en moins de douze mots, son geste compris ; le reste derrière le « ? ».
      const vers = l => (l.geste.genre === 'ajouter' && motAjout ? motAjout : l.geste.texte);
      const bouton = (x, t) => ` <button type="button" class="se-afaire-nom" ${attrs(x.geste)} title="${esc(ou(x.nom, x.geste))}">${esc(t)} →</button>`;
      const ligne = l => {
        if (l.noms) {
          // Chaque nom se clique : il ouvre son endroit exact. Autant de noms qu'il en tient, puis « et n autres ».
          const noms = l.noms.filter(x => !/^et \d+ autres?$/.test(x.nom)), et = l.noms.find(x => /^et \d+ autres?$/.test(x.nom));
          const total = noms.length + (et ? +et.nom.match(/\d+/)[0] : 0);
          const q = FA.quelques(noms.map(x => x.nom), FA.ALERTE - FA.mots(l.texte));
          const gardes = noms.slice(0, q.garde.length), suite = noms[q.garde.length] || et, reste = total - gardes.length;
          aide.push({ titre: 'À compléter', html: esc(l.texte) + ' : ' + l.noms.map(x => esc(x.nom)).join(', ') + '.' });
          return `<li><span class="se-afaire-dit">${esc(l.texte)} :</span>${gardes.map(x => bouton(x, x.nom)).join('')}${reste && suite ? bouton(suite, 'et ' + pl(reste, 'autre')) : ''}</li>`;
        }
        if (l.court && l.court !== l.texte) aide.push({ titre: 'À compléter', html: esc(l.texte) + '.' });
        // Un seul endroit : toute la ligne se clique. Le geste qui ajoute une équipe porte le nom du bouton de la fiche.
        return l.geste ? `<li><button type="button" class="se-afaire-ligne" ${attrs(l.geste)}><span>${esc(l.court || l.texte)}</span>
            <span class="se-afaire-vers">${esc(vers(l))} →</span></button></li>`
          : `<li>${esc(l.court || l.texte)}</li>`;
      };
      return `<ul class="mu-afaire se-afaire">${lignes.map(ligne).join('')}</ul>`;
    }

    /** Le champ du temps par vol d'une commande (ou d'une compagnie, pour un service par compagnie), dans la fiche. */
    champDuTemps(fiche, c) {
      const P = root.MoteurProduction, un = sel => fiche.querySelector('[data-mu-section="temps"] ' + sel);
      if (c.compagnie) return un(`input[data-mu-cat-min][data-cie="${CSS.escape(c.compagnie)}"]`) || un('input[data-mu-cat-min]');
      const i = c.commande ? String(c.commande).lastIndexOf('/') : -1;
      const cle = (cie, cab) => `input[data-rg-champ="heures"][data-cle="${CSS.escape(P.cleBareme(cie, cab))}"]`;
      return (i > 0 && (un(cle(c.commande.slice(0, i), c.commande.slice(i + 1))) || un(cle(P.TOUTES, c.commande.slice(i + 1)))))
        || un('input.rg-manque') || un('input:not(:disabled)') || fiche.querySelector('[data-se-onglet="temps"]');
    }

    /**
     * Mener à l'endroit exact où un point se règle, le mettre en évidence et y poser le clavier :
     *   cocher  — la case de la commande, dans la fiche de l'équipe ;
     *   equipe  — la fiche de l'équipe : son champ `champ`, sinon sa première case à cocher, sinon son premier champ ;
     *   ajouter — « Ajouter une équipe », dans « Ses équipes » ;
     *   temps   — le champ du temps par vol de la commande, ou de la compagnie ;
     *   service — la fiche du service : la première ligne de son encart « à compléter », sinon « Ses équipes ».
     * @param {{genre:string, service?:string, equipe?:string, commande?:string, compagnie?:string, champ?:string}} c
     * @returns {Element|null} l'élément qui a le clavier
     */
    viser(c) {
      const box = root.document.getElementById('mu-services'); if (!box || !c) return null;
      let el = null;
      if (c.genre === 'cocher' || c.genre === 'equipe') {
        if (!this.ouvrirEquipe(c.equipe, c.service || this.choisi)) return null;
        const fiche = () => box.querySelector(`.se-equipe [data-at="${CSS.escape(c.equipe)}"]`);
        let f = fiche(); if (!f) return null;
        // Un champ qui suit les Réglages (sa présence, ses pauses : évolution 49 a) ne se montre qu'à la demande : le
        // point le montre, comme son lien « + … » (évolution 50).
        const FE = root.OrlyFicheEquipe, x = c.champ && FE ? FE.EXCEPTIONS.find(e => e.champ === c.champ) : null;
        if (x && !f.querySelector(`[data-at-champ="${CSS.escape(c.champ)}"]`)) {
          this.visiteDe('equipe:' + c.equipe).add(x.cle); this.rendreServices();
          f = fiche(); if (!f) return null;
        }
        el = (c.commande && f.querySelector(`input[data-mu-cocher="${CSS.escape(c.commande)}"]:not(:disabled)`))
          || (c.champ && f.querySelector(`[data-at-champ="${CSS.escape(c.champ)}"]:not(:disabled)`))
          || (c.genre === 'equipe' && !c.champ && f.querySelector('.mu-grille input[data-mu-cocher]:not(:disabled)'))
          || f.querySelector('input:not([type="hidden"]):not(:disabled), select:not(:disabled)');
        // La fiche d'un handling (évolution 50) : l'onglet qui porte le champ s'ouvre.
        const FH = root.OrlyFicheHandling, k = FH && el ? FH.ongletDe(el) : null;
        if (k) this.montrerOngletEquipe(k);
        const vue = FH && el ? FH.vueDe(el) : null;
        if (vue) this.montrerVueEquipe(vue);
      } else {
        const service = c.service && this.a.services().some(x => x.id === c.service) ? c.service : this.choisi;
        this.equipeOuverte = null; this.panneau = null;
        // L'onglet qui porte l'endroit (PROMPT 45c c) : « Temps par vol » pour un temps, « Équipes » pour une équipe à ajouter
        // ou pour « Comment se compte le lavage ? » (évolution 49 d).
        if (c.genre === 'temps' || c.genre === 'ajouter' || c.genre === 'lavage') this.onglet = c.genre === 'temps' ? 'temps' : 'equipes';
        if (service !== this.choisi || this.page() !== 'mu-services') super.ouvrir(service);
        this.rendreServices();
        const f = box.querySelector('.se-fiche'); if (!f) return null;
        el = c.genre === 'temps' ? this.champDuTemps(f, c)
          : c.genre === 'ajouter' ? f.querySelector('[data-mu-section="equipes"] [data-mu-action="equipe"]')
          : c.genre === 'lavage' ? f.querySelector('[data-se-lavage]')
          : f.querySelector('.se-afaire button') || f.querySelector('[data-se-onglet="equipes"]');
      }
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      el.focus({ preventScroll: true });
      (el.closest('td, label') || el).classList.add('se-vise');
      return el;
    }

    /* La fiche d'avant (unite.js), sans aucun résultat, en morceaux : le calcul n'y est pas passé, et les fiches
     * d'équipe (ateliers.js) le savent — ni heure de fin, ni effectif calculé, ni plan du dernier calcul. */
    morceaux(s, b, classes) {
      const at = this.at, t = root.document.createElement('template');
      at.pageServices = true;
      try { t.innerHTML = this.fiche(s, b, classes, null); } finally { at.pageServices = false; }
      return t.content;
    }

    rendreServices() {
      const d = root.document, box = d.getElementById('mu-services'); if (!box) return;
      const classes = this.at.classes, r = this.at.resultat || {};
      const services = this.ordre(this.a.services());
      // Un service dont le bilan échoue reste dans la liste, avec son erreur : le reste s'affiche.
      const bilanSur = id => {
        try { return this.bilanDuCalcul(id, classes, r); }
        catch (e) { if (root.console) root.console.error(e); return { id, nature: 'manuel', cases: this.etat.ateliers.filter(a => a.service === id), passent: 0, attendues: [], vides: [], sansTemps: false, alertes: [], points: ['erreur d’affichage : ' + e.message], etat: 'afaire' }; }
      };
      const bilans = new Map(services.map(s => [s.id, bilanSur(s.id)]));
      if (!services.some(s => s.id === this.choisi)) {
        const premier = services.find(s => bilans.get(s.id).etat === 'afaire') || services.find(s => bilans.get(s.id).etat === 'ok') || services[0];
        this.choisi = premier ? premier.id : null;
      }
      // La fiche d'une équipe ne tient qu'à son service : supprimée, elle se referme ; déplacée dans un autre service
      // (son champ « Service »), la page la suit.
      const ouverte = this.equipeOuverte ? (this.etat.ateliers || []).find(a => a.id === this.equipeOuverte) : null;
      if (!ouverte) this.equipeOuverte = null;
      else if (ouverte.service !== this.choisi && ouverte.fusion !== this.choisi && services.some(x => x.id === ouverte.service)) this.choisi = ouverte.service;
      const s = services.find(x => x.id === this.choisi), b = s ? bilans.get(s.id) : null;
      if (ouverte && !(s && (ouverte.service === s.id || ouverte.fusion === s.id))) this.equipeOuverte = null;
      const ico = x => (I() ? I().ico(I().icoService(x.id, x.nom)) : '');
      // Deux services faits d'un bloc par une même équipe : chacun le dit, dans la liste.
      const ch = PC.chaines(this.etat, null, null);
      // Évolution 45 (c) : « Prépa + Montage, d’un bloc » — les deux étapes, dans l'ordre du chemin, sous chacun des deux services.
      const lies = id => ch.filter(g => g.service === id || g.avant === id).map(g => this.nom(g.avant) + ' + ' + this.nom(g.service));
      const sup = this.a.supprimes ? this.a.supprimes() : { n: 0, html: '' };
      // PROMPT 45c (c) : une liste plate (règle 11) ; « Ajouter un service » est un bouton, qui ouvre ses champs à la place
      // de la fiche ; « Tous les temps par vol » est un lien en tête de page (ateliers.js), plus une entrée de la liste.
      const liste = `<nav class="mu-liste se-liste" aria-label="Les services">
        <button type="button" class="btn btn-sm se-ajouter" data-se-panneau="ajout" aria-pressed="${this.panneau === 'ajout'}">+ Ajouter un service</button>
        ${services.map(x => { const bx = bilans.get(x.id), on = x.id === this.choisi && !this.panneau, l = lies(x.id);
          return `<button type="button" class="mu-svc ${bx.etat}${l.length ? ' en-chaine' : ''}${on ? ' actif' : ''}" data-mu-choisir="${esc(x.id)}" aria-current="${on}">
          <span class="mu-svc-ico" aria-hidden="true">${ico(x)}</span><span class="mu-svc-txt"><b>${esc(x.nom)}</b><small>${esc(sousTitre(bx.nature, bx.cases))}</small>${l.length
            ? `<i class="mu-svc-chaine" title="Deux étapes faites d’un bloc, par une même équipe">${pic('chaine', 'ico-texte')} ${esc(l.join(' · '))}, d’un bloc</i>` : ''}</span>
          <span class="mu-point ${bx.etat}" title="${bx.etat === 'afaire' ? esc(bx.points.join(' · ')) : bx.etat === 'ok' ? 'Complet' : 'Pas utilisé'}" aria-hidden="true"></span></button>`; }).join('')}
        ${sup.html ? `<button type="button" class="lien-discret se-vers-supprimes${this.panneau === 'supprimes' ? ' actif' : ''}" data-se-panneau="supprimes" aria-current="${this.panneau === 'supprimes'}">${
          sup.n ? pl(sup.n, 'service supprimé', 'services supprimés') : 'Services supprimés'}, zones du plan →</button>` : ''}
      </nav>`;
      // Une fiche qui ne s'affiche pas doit le dire, pas laisser une page vide sans raison.
      let corps, vue = 'service';
      try {
        if (this.panneau === 'supprimes' && sup.html) { vue = 'supprimes'; corps = this.fichePanneau(sup); }
        else if (this.panneau === 'ajout') { vue = 'ajout'; corps = this.ficheAjout(); }
        else if (this.panneau === 'temps' && this.tousLesTemps()) { vue = 'temps'; corps = this.ficheTousLesTemps(); }
        else if (!s) corps = '<p class="mini-note">Aucun service.</p>';
        else if (this.equipeOuverte) { vue = 'equipe'; corps = this.ficheEquipe(s, b, classes, this.equipeOuverte); }
        else corps = this.ficheService(s, b, classes);
      } catch (e) {
        corps = `<p class="mu-q" role="alert">La fiche de « ${esc(s ? s.nom : '')} » n’a pas pu s’afficher : ${esc(e.message)}. Envoyez ce message pour qu’on corrige.</p>`;
        if (root.console) root.console.error(e);
      }
      if (vue !== 'service' && vue !== 'equipe') { this.aideFiche = []; this.visiteDe(''); }
      this.poser(box, `<div class="mu-cadre se-cadre">${liste}<div class="mu-fiche se-fiche" data-mu-fiche="${esc(this.choisi || '')}" data-se-vue="${vue}"
        data-se-cle="${esc([this.choisi || '', vue, this.equipeOuverte || ''].join('|'))}">${corps}</div></div>`);
      if (vue === 'ajout') { const nom = box.querySelector('.se-nouveau input[name="nom"]'); if (nom && !box.contains(root.document.activeElement)) nom.focus({ preventScroll: true }); }
      // Le « ? » ouvert suit la fiche : il dit ce que la fiche affichée a sorti d'elle-même.
      if (typeof root.majPageAide === 'function') root.majPageAide();
    }

    /** « Ajouter un service » (PROMPT 45c c), à la place de la fiche : les mêmes champs qu'avant, et « Créer ». */
    ficheAjout() {
      return `<p class="se-retour"><button type="button" class="lien-fort" data-se-retour>← Revenir aux services</button></p>
        <h2 class="se-titre">Ajouter un service</h2>
        <form class="mu-nouveau se-nouveau" data-mu-nouveau>
          <label>Nom <input name="nom" maxlength="120" placeholder="ex. Conditionnement" required></label>
          <label>Sur le plan, près de <select name="parent">${this.a.racines().map(x => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}</select></label>
          <label title="À part entière : ses propres temps par vol et ses propres liens, comme Prépa ou Dotation. Une salle de plus : elle reprend les temps et les liens du service choisi au-dessus.">C’est <select name="genre"><option value="autonome">un service à part entière</option>
            <option value="salle">une salle de plus de ce service</option></select></label>
          <p class="se-nouveau-gestes"><button class="btn btn-sm" type="submit">Créer</button></p></form>`;
    }

    /* La fiche défile dans sa colonne. Redessinée — un champ validé, un recalcul —, elle reste où elle était ; une autre
     * fiche (un autre service, une équipe, le retour au service) s'ouvre en haut. */
    poser(box, html) {
      const tableau = box.id === 'mu-services' ? this.tousLesTemps() : null;
      // « Tous les temps par vol » reste en place quand la page se redessine : seule la liste se refait. Le tableau garde
      // ainsi le champ qu'on saisit et l'endroit où il a défilé ; il se redessine lui-même (reglages.js) (correction 23 g).
      if (tableau && box.contains(tableau) && html.includes('data-se-vue="temps"')) {
        if (box._html === html) return;
        const t = root.document.createElement('template'); t.innerHTML = html;
        const neuve = t.content.querySelector('.se-liste'), liste = box.querySelector('.se-liste');
        if (neuve && liste) { const haut = liste.scrollTop; liste.replaceWith(neuve); neuve.scrollTop = haut; }
        box._html = html;
        return;
      }
      const avant = box.querySelector('.se-fiche'), garde = avant ? { cle: avant.dataset.seCle, haut: avant.scrollTop } : null;
      super.poser(box, html);
      const apres = box.querySelector('.se-fiche');
      if (garde && apres && apres !== avant && apres.dataset.seCle === garde.cle) apres.scrollTop = garde.haut;
      // Son entrée vient d'être ouverte : le tableau entre dans la page, et se dessine.
      const hote = tableau ? box.querySelector('[data-se-hote-temps]') : null;
      if (!hote) return;
      this.preparerTousLesTemps(tableau);
      hote.appendChild(tableau);
      const rg = this.a.rg ? this.a.rg() : null;
      if (rg && rg.rendreRecap) rg.rendreRecap();
    }

    /* ---- « Tous les temps par vol » (correction 23 g) : le tableau d'avant, en seconde vue des champs des fiches ----- */

    /** Le panneau du tableau (reglages.js, commun avec la version 2) que la page garde hors de l'écran, s'il y en a un. */
    tousLesTemps() { return (this.a.tousLesTemps && this.a.tousLesTemps()) || null; }

    /** La colonne de droite : le tableau, posé par `poser`. */
    ficheTousLesTemps() { return '<div class="se-temps" data-se-hote-temps></div>'; }

    /**
     * Une fois : sous son titre, ce qu'est ce tableau et où sont son import et son export ; et, derrière son « ? », la
     * longue explication que le tableau écrit sous lui (la page la cache : la place va aux lignes).
     */
    preparerTousLesTemps(tableau) {
      if (tableau.dataset.sePret) return;
      tableau.dataset.sePret = '1';
      const titre = tableau.querySelector('.titre-aide'), aide = tableau.querySelector('.aide-corps');
      if (titre) titre.insertAdjacentHTML('afterend', `<p class="mini-note se-temps-dit">Une seconde vue des champs de « Ses temps par vol », dans la fiche
        de chaque service : une valeur changée ici se lit là-bas, et l’inverse.
        <button type="button" class="lien-discret" data-page="u-sauvegarde" data-lieu="classeurs">Importer ou exporter ce tableau : Fichiers →</button></p>`);
      // Le code des champs (évolution 25 c) : la légende le montre (ses deux premières pastilles), l'aide le dit.
      if (aide) aide.insertAdjacentHTML('beforeend', `<p class="se-temps-code"><b>Fond pêche : une valeur saisie ; italique gris : la valeur reprise.</b>
        Une cellule vide montre, en italique, la valeur de toutes les compagnies : elle la reprend tant qu’on n’y saisit rien.</p>
        <p>Les temps sont comptés pour <b>une seule personne</b>. Pour chaque service : la valeur,
        l’effectif de l’équipe qui prépare et la durée — le temps divisé par les personnes ; pour un robot, les plateaux divisés par le débit.
        Un effectif souligné en pointillé est celui d’une équipe partagée par plusieurs commandes : il vaut pour toutes.</p>`);
    }

    /** Les services supprimés (à remettre), et les zones du plan qui ne sont pas des services (à convertir). */
    fichePanneau(sup) {
      return `<p class="se-retour"><button type="button" class="lien-fort" data-se-retour>← Revenir aux services</button></p>
        <h2 class="se-titre">Services supprimés, zones du plan</h2>
        <div class="se-supprimes" data-svc-hote>${sup.html}</div>`;
    }

    /** Une ligne du tableau « Ses équipes ». */
    ligneEquipe(a, depuis) {
      const e = resumeEquipe(a, { calcule: this.at.effectifSeCalcule ? this.at.effectifSeCalcule(a) : false, etiquette: c => PC.etiquette(c) });
      const chaine = depuis ? ` <small class="se-chaine" title="Équipe du ${esc(this.nom(a.service))} : elle fait aussi ce service, d’un bloc">${pic('chaine', 'ico-texte')} équipe du ${esc(this.nom(a.service))}</small>` : '';
      return `<tr class="se-eq" data-se-equipe="${esc(a.id)}"><th scope="row"><button type="button" class="se-eq-nom" data-se-equipe="${esc(a.id)}"
          title="Ouvrir la fiche de « ${esc(a.nom)} » : tous ses réglages">${esc(e.nom)}</button>${chaine}</th>
        <td>${esc(e.debut)}</td><td>${esc(e.jour)}</td><td>${esc(e.personnes)}</td><td class="se-eq-prepare">${esc(e.prepare)}</td></tr>`;
    }

    /**
     * La fiche d'un service (PROMPT 45c c) : son nom et ce qu'il fait ; les chemins qui passent par lui, en liens ; ses
     * alertes, une ligne chacune ; puis trois onglets — « Équipes », « Temps par vol », « Réglages avancés » —, sans
     * rien qui se replie. Un onglet vide ne se montre pas. Les explications vont derrière le « ? » (`aideFiche`).
     */
    ficheService(s, b, classes) {
      const A = root.OrlyFichesAide, aide = [];
      this.visiteDe('service:' + s.id);
      const m = this.morceaux(s, b, classes), nature = b.nature;
      const un = sel => m.querySelector(sel), tous = sel => [...m.querySelectorAll(sel)];
      const html = e => (e ? e.outerHTML : '');
      const corpsDe = e => (e ? [...e.children].filter(x => x.tagName !== 'SUMMARY').map(x => x.outerHTML).join('') : '');
      // Évolution 24 (a) : la fiche d'un fournisseur ne règle plus « Quels chemins en ont besoin ? ». Elle montre ses
      // clients, qui se lisent, et mène à la fiche d'une commande qui passe par lui, où ses fournisseurs se règlent
      // (évolution 33). Une mise à disposition qui reçoit d'un autre service reste une étape comme les autres.
      const F = root.OrlyFournisseurs, besoin = un('.mu-besoin');
      if (F && besoin && this.estFournisseur(s.id)) {
        const t = root.document.createElement('template');
        t.innerHTML = F.clientsHTML(F.clientsDe(this.etat, s.id, this.ordre(this.a.services()), this.optionsFournisseurs()));
        besoin.replaceWith(t.content);
        // La phrase d'avant demandait aussi « qui en a besoin » : cela ne se dit plus ici (évolution 24 d, retouche de contrôle).
        const FIN = /, combien de personnes y travaillent sur la journée, et qui en a besoin\.$/;
        for (const n of tous('p.mini-note')) if (FIN.test(n.textContent)) n.textContent = n.textContent.replace(FIN, ' et combien de personnes y travaillent sur la journée.');
      }

      // 1. Son nom et ce qu'il fait : le type se choisit ici, une seule fois.
      const tete = un('.mu-tete'), typeDe = un('label.mu-nature');
      const boutons = tete ? [...tete.querySelectorAll('[data-mu-action]')] : [];
      for (const x of boutons) x.remove();
      const fin = tete && tete.querySelector('.mu-tete-fin');
      if (fin) fin.insertAdjacentHTML('beforebegin', html(typeDe));
      if (tete) tete.insertAdjacentHTML('beforeend', `<a href="#" class="lien-fort se-resultats" data-se-resultats="${esc(s.id)}">Voir ce service dans les résultats →</a>`);
      if (tete) tete.classList.add('se-tete');

      // 2. Ce que la fiche d'avant disait avant ses sections : les chemins qui passent ici, puis ses alertes, une ligne
      //    chacune (moins de douze mots, avec leur lien) ; leur détail va derrière le « ? ».
      const alertes = this.alertes(s, b, classes, m, aide);

      // 3. « Équipes » : le tableau, de quoi en ajouter, l'effectif de ses équipes sur une ligne.
      const eq = un('[data-mu-section="equipes"]'), { siennes, chainees } = this.equipesDe(s.id);
      const reste = eq ? [...eq.children].filter(e => !e.matches('summary, article.mu-equipe, .mu-carte, .mu-chainees, .mu-vide')) : [];
      for (const e of reste) {
        // Ce que fait un service qui ne prépare pas une commande après l'autre : une explication.
        if (e.matches('p.mini-note')) { aide.push({ titre: 'Ce que fait ce service', html: e.innerHTML }); e.remove(); }
        // L'arrivée des retours face aux horaires de la plonge : une lecture, pas un réglage ; elle se repliait.
        // Elle va derrière le « ? », entière (son graphique compris), avec sa classe : elle s'y lit comme avant.
        else if (e.matches('.mu-retours')) { aide.push({ titre: 'L’arrivée des retours, face à ses horaires', html: e.outerHTML }); e.remove(); }
      }
      const lignes = siennes.map(a => this.ligneEquipe(a)).concat(chainees.map(a => this.ligneEquipe(a, s.id))).join('');
      const tableau = lignes ? `<div class="table-scroll"><table class="svc-table se-equipes"><caption class="sr-only">Les équipes de ${esc(s.nom)}</caption>
          <thead><tr><th scope="col">Équipe</th><th scope="col">Début</th><th scope="col">Jour</th><th scope="col">Personnes</th><th scope="col">Ce qu’elle prépare</th></tr></thead>
          <tbody>${lignes}</tbody></table></div>` : '<p class="mini-note mu-vide">Aucune équipe pour l’instant.</p>';
      if (lignes) aide.push({ titre: 'Ses équipes', html: 'Cliquez une équipe pour ouvrir sa fiche : tous ses réglages, et ce qu’elle prépare.' });
      const effectif = this.ligneEffectif(s, nature, tous('[data-mu-section="nature"] .mu-effectif'), aide) + this.ligneLavage(s, aide);
      // La plonge lave ce qui revient : la boucle du matériel et les retours se règlent avec la simulation.
      const renvoi = nature === 'lavage' ? `<p class="se-vers at-materiel-renvoi"><a href="#" class="lien-discret" data-page="rg-simulation">Boucle du matériel et retours : Réglages →</a></p>` : '';
      if (renvoi) aide.push({ titre: 'La plonge', html: 'La boucle du matériel et les retours des vols à la plonge se règlent dans « Réglages de la simulation ».' });
      const equipes = tableau + reste.filter(e => e.parentNode).map(html).join('') + effectif + renvoi;

      // 4. « Temps par vol » : ce qui joue pour lui, rien d'autre.
      let titreTemps = '';
      const temps = this.sectionTemps(s, nature, un('[data-mu-section="temps"]'), siennes, (cle, titre, corps, note) => {
        if (note) aide.push({ titre: 'Temps par vol', html: note });
        if (titre) titreTemps = titre;
        return corps;
      });

      // 5. « Réglages avancés » : en parallèle, encadrement, rattachement, place sur le plan ; la part de surface et le
      //    poste de travail de la vue en direct s'y ajoutent (site-reglages.js) ; supprimer.
      const av = un('[data-mu-section="avance"]');
      let avance = '';
      // Évolution 49 (b) : la présence de l'encadrement ne se montre qu'en exception, sa présence au contrat qu'avec une
      // valeur (fiche-equipe.js) ; sans valeur propre, une ligne dit celle des Réglages.
      const FE = root.OrlyFicheEquipe, horaires = av && av.querySelector('.mu-encadrement-horaires');
      if (FE && horaires && this.at.encadrementDe) {
        const P = root.MoteurProduction, reg = this.at.a && this.at.a.reglages ? this.at.a.reglages() : {};
        const generale = P ? P.normaliserRegime(undefined, (reg || {}).regime).presence : null;
        FE.poserEncadrement(horaires, this.at.encadrementDe(s.id), { ouverts: this.visiteDe('service:' + s.id), generale });
      }
      if (av) {
        const supprimer = boutons.filter(x => x.dataset.muAction === 'supprimer');
        if (supprimer.length) aide.push({ titre: 'Supprimer', html: 'Ses équipes partent avec lui ; un service du plan se remet depuis la liste, en bas.' });
        // Évolution 23 (a) : le plan de l'unité n'est plus au menu : un seul lien discret, tout en bas, l'ouvre sur ce service.
        avance = corpsDe(av) + (this.a.rattachement ? this.a.rattachement(s.id) : '')
          + (supprimer.length ? `<p class="se-supprimer">${supprimer.map(html).join('')}</p>` : '')
          + `<p class="se-place"><button type="button" class="lien-discret" data-mu-action="plan">Placer ce service sur le plan →</button></p>`;
      }
      return html(tete) + alertes + this.onglets({ equipes, temps, avance }, aide, { temps: titreTemps });
    }

    /**
     * Les trois onglets d'une fiche de service, à la manière de « Liste · Étapes » : un onglet vide ne se montre pas ;
     * l'onglet choisi vaut pour la visite (`this.onglet`). Les trois sont dans la page, les autres cachés : un lien venu
     * d'ailleurs trouve son champ, et l'onglet qui le porte s'ouvre. Les explications longues de chaque onglet partent
     * derrière le « ? ». Le corps d'un onglet porte son nom de toujours (`titres` : « Ses minutes par compagnie »…).
     */
    onglets(corps, aide, titres = {}) {
      const A = root.OrlyFichesAide, t = root.document.createElement('template');
      const liste = [['equipes', 'Équipes'], ['temps', 'Temps par vol'], ['avance', 'Réglages avancés']].filter(([k]) => corps[k]);
      if (!liste.length) { this.aideFiche = aide; return ''; }
      const on = liste.some(([k]) => k === this.onglet) ? this.onglet : liste[0][0], t0 = k => liste.find(x => x[0] === k)[1];
      t.innerHTML = liste.map(([k]) => `<div class="se-onglet-corps" data-mu-section="${k}" data-se-corps="${k}" aria-label="${esc(titres[k] || t0(k))}"${k === on ? '' : ' hidden'}>${corps[k]}</div>`).join('');
      for (const [k, titre] of liste) {
        const c = t.content.querySelector(`[data-se-corps="${k}"]`);
        A.replisEnAide(c, aide, 'details.nj:not(.nj-detail *)');
        A.sortirExplications(c, aide, { titre });
      }
      this.aideFiche = aide;
      const tmp = root.document.createElement('div'); tmp.appendChild(t.content);
      return A.barre(liste, on, 'data-se-onglet', 'Ce que montre la fiche') + tmp.innerHTML;
    }

    /** Montrer un onglet de la fiche affichée, sans la redessiner : la barre et les corps suivent ; le « ? » aussi. */
    montrerOnglet(k) {
      const f = root.document.querySelector('#mu-services .se-fiche'); if (!f) return;
      if (!f.querySelector(`[data-se-corps="${CSS.escape(k)}"]`)) return;
      this.onglet = k;
      for (const b of f.querySelectorAll('[data-se-onglet]')) b.setAttribute('aria-pressed', String(b.dataset.seOnglet === k));
      for (const c of f.querySelectorAll('[data-se-corps]')) c.hidden = c.dataset.seCorps !== k;
      // La page n'est plus ce que dit son dernier HTML posé : le prochain rendu la repose en entier (`poser`).
      const box = root.document.getElementById('mu-services'); if (box) box._html = null;
      if (typeof root.majPageAide === 'function') root.majPageAide();
    }

    /**
     * Montrer un onglet de la fiche d'un handling (évolution 50), sans la redessiner : il vaut pour la visite. Rend vrai
     * s'il existe.
     */
    montrerOngletEquipe(k) {
      const FH = root.OrlyFicheHandling, f = root.document.querySelector('#mu-services .se-equipe');
      if (!FH || !k || !FH.montrer(f, k)) return false;
      this.visite.onglet = k;
      const box = root.document.getElementById('mu-services'); if (box) box._html = null;
      if (typeof root.majPageAide === 'function') root.majPageAide();
      return true;
    }

    /** Montrer une vue de la grille d'un handling 24 h/24 (évolution 50 c), sans la redessiner : elle vaut pour la visite. */
    montrerVueEquipe(k) {
      const FH = root.OrlyFicheHandling, f = root.document.querySelector('#mu-services .se-equipe');
      if (!FH || !k || !FH.montrerVue(f, k)) return false;
      this.visite.vue = k;
      const box = root.document.getElementById('mu-services'); if (box) box._html = null;
      return true;
    }

    /**
     * « Comment se compte le lavage ? » (évolution 49 d), sur une ligne comme « Effectif de ses équipes » : le choix vaut
     * pour toutes les équipes de lavage du service (`reglePlonge`, la même clé `parVol` dans chacune, un seul geste). Des
     * équipes qui ne lavent pas de la même façon (une sauvegarde d'avant) : « les deux : à choisir ».
     */
    ligneLavage(s, aide) {
      const v = this.at.lavageDuService ? this.at.lavageDuService(s.id) : null;
      if (!v) return '';
      aide.push({ titre: 'Comment se compte le lavage ?', html: 'Le choix vaut pour toutes les équipes de lavage du service. '
        + '<b>Par vol</b> : un tunnel lave un vol en tant de minutes. <b>Par débit</b> : tant d’unités de matériel par heure.'
        + (v === 'mixte' ? ' Ses équipes ne lavent pas de la même façon : le même matériel serait lavé deux fois ; choisissez.' : '') });
      const opt = (k, t) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(t)}</option>`;
      return `<p class="se-effectif se-lavage"><label>Comment se compte le lavage ? <select data-se-lavage="${esc(s.id)}">${
        v === 'mixte' ? '<option value="" selected disabled>les deux : à choisir</option>' : ''}${
        opt('vol', 'Par vol : un tunnel lave un vol en tant de minutes')}${opt('debit', 'Par débit : unités de matériel par heure')}</select></label></p>`;
    }

    /**
     * « Effectif de ses équipes », sur une ligne, avec sa liste de choix (PROMPT 45c c ; ce qui se repliait sous ce
     * titre, deux cases) : calculé, constant, imposé — selon les vols ou imposé, pour un service par compagnie. Les mêmes
     * réglages qu'avant (`regleEffectif`, `regleImpose`) ; leurs explications vont derrière le « ? ».
     */
    ligneEffectif(s, nature, choix, aide) {
      if (!choix.length) return '';
      const parCie = choix.some(e => e.matches('.mu-par-vols'));
      // Ce que dit chaque choix, derrière le « ? » (les cases d'avant le disaient sous elles).
      const calcul = parCie ? 'le nombre de personnes de chaque équipe se calcule : heures par vol × vols de chaque compagnie ÷ heures de son poste. Plus une compagnie a de vols, plus il faut de monde.'
        : nature === 'lavage' ? 'les équipes hors tunnel se calculent : heures par vol × vols qui reviennent de chaque compagnie ÷ heures de leur poste. Les tunnels gardent leur effectif.'
          : 'le nombre de personnes de chaque équipe se calcule : heures par vol × vols de chaque compagnie ÷ heures de son poste. Un robot garde le sien.';
      // Évolution 55 (g) : « Constant » ne compte aucun temps ; l'aide nomme l'autre choix pour essayer un nombre de personnes.
      const dits = [['Calculé', calcul]]
        .concat(parCie ? [] : [['Constant', 'ses équipes gardent le nombre de personnes saisi, quel que soit le nombre de vols ; aucun temps par vol n’est compté. Pour essayer un nombre de personnes avec les temps par vol : « Imposé (essai) ».']])
        .concat([['Imposé (essai)', 'les heures par vol s’appliquent, mais à l’effectif saisi, sans le calculer : « et avec 2 personnes, ça tient ? »']]);
      // Évolution 49 (c) : ce que règle la ligne, en une phrase ; puis chaque choix.
      aide.push({ titre: 'Effectif de ses équipes', html: 'Le service choisit pour toutes ses équipes comment se compte leur nombre de personnes'
        + (parCie ? '.' : ' ; une équipe peut faire autrement, dans sa fiche (« Personnes »).') + '<br>'
        + dits.map(([t, d]) => '<b>' + esc(t) + '</b> : ' + esc(d)).join('<br>') });
      const options = parCie ? [['calcule', 'selon les vols de chaque compagnie'], ['impose', 'imposé (essai)']]
        : [['calcule', 'calculé, d’après ses temps par vol et les vols'], ['fixe', 'constant : le nombre de personnes saisi'], ['impose', 'imposé (essai)']];
      const v = !parCie && this.at.effectifConstant(s.id) ? 'fixe' : this.at.effectifImpose(s.id) ? 'impose' : 'calcule';
      return `<p class="se-effectif"><label>Effectif de ses équipes <select data-se-effectif="${esc(s.id)}">${options.map(([k, t]) =>
        `<option value="${k}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>${v === 'fixe' ? SANS_TEMPS : ''}</p>`;
    }

    /** Régler l'effectif de ses équipes depuis sa liste de choix : un seul réglage, qui se défait d'un « Annuler ». */
    choisirEffectif(service, v) {
      if (v === 'fixe') return this.at.regleEffectif(service, true);
      if (v === 'impose') return this.at.regleImpose(service, true);
      if (this.at.effectifImpose(service)) return this.at.regleImpose(service, false);
      return this.at.regleEffectif(service, false);
    }

    /**
     * Les chemins qui passent ici (des liens) et les alertes de la fiche (PROMPT 45c c) : à la chaîne, à cocher dans une
     * équipe, mettre ce service en place, une commande cochée hors de son chemin, l'armement par compagnie, le lien au
     * handling. Chacune tient sur une ligne de moins de douze mots, avec son lien ; son détail va dans `aide`.
     */
    alertes(s, b, classes, m, aide) {
      const A = root.OrlyFichesAide, st = this.etat, out = [];
      // Les chemins qui passent ici : des liens. « Tous les chemins » ne se dit à part que si aucun ne passe ici.
      const passent = m.querySelector('.mu-flux-passent');
      if (passent) {
        for (const x of passent.querySelectorAll('.mu-flux-lien')) {
          const a = root.document.createElement('a');
          a.href = '#'; a.className = 'se-chemin'; a.dataset.muVoirFlux = x.dataset.muVoirFlux; a.textContent = x.textContent;
          x.replaceWith(a);
        }
        const vers = passent.querySelector('[data-page="mu-flux"]');
        if (vers && passent.querySelector('.se-chemin')) vers.remove();
        else if (vers) vers.outerHTML = '<a href="#" class="lien-discret" data-page="mu-flux">Chemins →</a>';
        out.push(passent.outerHTML);
      }
      // D'un bloc : ce service et un autre ne font qu'un, pour certaines commandes.
      const ch = PC.chaines(st, null, null), nom = id => this.nom(id);
      const cmds = g => g.commandes.map(c => PC.etiquette(c)).join(', ');
      const eqs = g => g.equipes.map(a => '« ' + esc(a.nom) + ' »').join(', ');
      const chaine = ch.filter(g => g.service === s.id).map(g => {
        aide.push({ titre: 'D’un bloc', html: `<b>${esc(nom(g.avant))} + ${esc(s.nom)}, d’un bloc.</b> ${eqs(g)} ${g.equipes.length > 1 ? 'font' : 'fait'} aussi ${esc(nom(g.avant))} pour ${pl(g.commandes.length, 'commande')} (${esc(cmds(g))}) : pour elles, ${esc(nom(g.avant))} n’a pas d’équipe à part.` });
        return { autre: g.avant, n: g.commandes.length };
      }).concat(ch.filter(g => g.avant === s.id).map(g => {
        aide.push({ titre: 'D’un bloc', html: `<b>${esc(s.nom)} + ${esc(nom(g.service))}, d’un bloc.</b> Pour ${pl(g.commandes.length, 'commande')} (${esc(cmds(g))}), ${esc(s.nom)} est fait par ${eqs(g)}, au ${esc(nom(g.service))}, d’un bloc : pas besoin d’équipe ici pour elles. Sa fiche se règle ici comme au ${esc(nom(g.service))}.` });
        return { autre: g.service, n: g.commandes.length };
      }));
      if (chaine.length) out.push(`<div class="mu-chaine-bloc se-alerte">${chaine.map(c => `<p><span class="mu-chaine-ico" aria-hidden="true">${pic('chaine')}</span>
        <span><b>D’un bloc avec ${esc(A.court(nom(c.autre), 5))}</b> : ${pl(c.n, 'commande')}.</span>
        <a href="#" class="lien-fort" data-mu-ouvrir="${esc(c.autre)}">Ouvrir ${esc(A.court(nom(c.autre), 4))} →</a></p>`).join('')}</div>`);
      // Des commandes encore cochées ici alors que leur chemin ne passe plus par ce service.
      const hors = m.querySelector('.mu-hors-flux');
      if (hors) {
        const p = hors.querySelector('p'), n = (p && p.textContent.match(/(\d+) commandes? (?:sont|est) encore cochées?/)) || [];
        if (p) { aide.push({ titre: 'Commandes cochées hors de leur chemin', html: p.innerHTML }); p.innerHTML = `${pic('alerte', 'ico-texte')} ${+n[1] > 1 ? n[1] + ' commandes hors de leur chemin.' : '1 commande hors de son chemin.'}`; }
        out.push(hors.outerHTML.replace('mu-q mu-hors-flux', 'mu-q mu-hors-flux se-alerte'));
      }
      // Un armement qui suit encore les classes : la bonne façon se propose, à la vue.
      const parCie = m.querySelector('.mu-par-cie');
      if (parCie) {
        const p = parCie.querySelector('p');
        if (p) { aide.push({ titre: 'Par compagnie', html: p.innerHTML }); p.textContent = 'L’armement travaille par compagnie, pas par classe.'; }
        out.push(parCie.outerHTML);
      }
      // Lié au handling (un service par compagnie) : une ligne ; l'explication derrière le « ? ».
      const lien = m.querySelector('.mu-lien-handling');
      if (lien) out.push(this.ligneHandling(s, lien, aide));
      // L'encart « à compléter » : une ligne par point (correction 23 c), chacune courte.
      const afaire = m.querySelector('.mu-afaire');
      if (afaire) {
        const ajout = m.querySelector('[data-mu-section="equipes"] [data-mu-action="equipe"]');
        out.push(this.encartACompleter(s, b, classes, ajout ? ajout.textContent.replace(/^\s*\+\s*/, '').trim() : '', aide));
      }
      return out.join('');
    }

    /* La section des temps d'un service. Par classe (le barème) quand ses temps par classe jouent ; par compagnie pour
     * un service à une équipe par compagnie ; pour un handling ou une plonge par vol, ses durées sont dans la fiche de
     * son équipe : la section les rappelle et y mène. Une mise à disposition n'en a pas. */
    sectionTemps(s, nature, avant, equipes, section) {
      const J = this.a.jouent ? this.a.jouent() : null, st = this.etat, rg = this.a.rg ? this.a.rg() : null;
      // Une mise à disposition n'a pas de temps par vol — sauf si une équipe y prépare aussi : ses temps jouent alors.
      const prepare = (st.ateliers || []).some(a => a && a.service === s.id && a.type !== 'dispo' && a.type !== 'appui');
      if (nature === 'atelier' || (nature === 'dispo' && !prepare)) return '';
      const corpsDe = e => (e ? [...e.children].filter(x => x.tagName !== 'SUMMARY').map(x => x.outerHTML).join('') : '');
      const vers = l => l.map(a => `<button type="button" class="lien-discret" data-se-equipe="${esc(a.id)}">Ouvrir la fiche de « ${esc(a.nom)} » →</button>`).join(' ');
      const pc = J ? J.parCompagnie(s.id, st) : null;
      const P = root.MoteurProduction;
      // Un service qui travaille par compagnie garde ses temps par classe, qui ne jouent pas : une ligne discrète les
      // dit, grisés, comme depuis l'évolution 19 (« Temps par vol par service » la portait).
      const gardes = pc && rg && rg.etat ? Object.entries((rg.etat.bareme || {})[s.id] || {}).filter(([, v]) => v !== null && v !== '' && Number.isFinite(+v)) : [];
      const enHeures = m => (P && P.heuresFr ? P.heuresFr(m) : String(Math.round(m / 60 * 100) / 100).replace('.', ','));
      // PROMPT 45c (c) : la ligne ne se déplie plus ; ce qu'elle dépliait reste dans la page, caché, et le « ? » le lit.
      const horsJeu = gardes.length && J.ligne ? `<div class="nj-hote"><p class="fa-ligne nj-ligne">${gardes.length > 1 ? gardes.length + ' réglages ne jouent pas ici'
        : '1 réglage ne joue pas ici'}.</p><div class="nj-detail" hidden>${J.ligne(gardes.map(([k, v]) => { const i = k.lastIndexOf('/'), cie = k.slice(0, i);
        return { cle: k, libelle: k.slice(i + 1) + ' · ' + (cie === '*' ? 'toutes compagnies' : cie), valeur: enHeures(+v) + ' h par vol',
          raison: 'Ce service travaille par compagnie : ses temps par classe ne sont pas lus.' }; }), 'svc-' + s.id)}</div></div>` : '';
      if (nature === 'categories') return section('temps', TITRES_TEMPS.categories, corpsDe(avant) + horsJeu, 'pour une personne ; une cellule vide prend la valeur de « Toutes les compagnies »', false);
      if (pc && (pc.genre === 'handling' || pc.genre === 'plonge')) {
        const lu = pc.lignes.length ? `<table class="svc-table se-durees"><thead><tr><th scope="col">Compagnie</th><th scope="col">${esc(pc.unite)}</th></tr></thead><tbody>${
          pc.lignes.map(x => `<tr><th scope="row">${x.cie === '*' ? 'Toutes compagnies' : esc(x.cie)}</th><td class="num">${esc(String(x.minutes).replace('.', ','))}</td></tr>`).join('')}</tbody></table>`
          : '<p class="mini-note">Aucune durée n’est encore réglée.</p>';
        const porte = equipes.filter(a => a.id === pc.equipe);
        return section('temps', pc.genre === 'plonge' ? TITRES_TEMPS.lavage : TITRES_TEMPS.handling,
          `<p class="mini-note">${esc(pc.raison)}</p>${lu}<p class="se-vers">${vers(porte.length ? porte : equipes.slice(0, 1))}</p>${horsJeu}`, '', false);
      }
      // Des temps par vol d'exemple : le dire là où on les modifie (« Temps par vol par service » le disait).
      // PROMPT 45c (c) : une alerte d'une ligne ; « saisissez les vôtres, ou importez votre étude » derrière le « ? ».
      const exemple = rg && rg.etat && P && P.BAREME_DEMO && JSON.stringify(rg.etat.bareme) === JSON.stringify(P.BAREME_DEMO)
        ? `<p class="rg-avertissement se-exemple"><b>Des temps par vol d’exemple</b>, pas ceux de l’unité.
          <a href="#" class="lien-discret" data-page="u-sauvegarde" data-lieu="classeurs">Fichiers →</a></p>` : '';
      if (exemple) section('', '', '', 'Ce sont des temps par vol d’exemple, pas ceux de l’unité : saisissez les vôtres, ou importez votre étude depuis « Fichiers ».');
      const bareme = rg ? exemple + rg.ficheTemps(s.id) : '';
      if (nature === 'manuel') return section('temps', TITRES_TEMPS.manuel, exemple + corpsDe(avant), 'le temps d’une seule personne, pour une compagnie dans une classe', false);
      // Évolution 54 (e) : un service où ne travaillent que des robots. Son onglet dit ce que règle le débit (la durée de la
      // ligne) et ce que règlent ses temps par vol (le nombre de personnes) : une rangée par commande de ses robots
      // (robot-temps.js). Un service qui mêle robots et équipes manuelles garde le barème d'avant : ses temps par vol y
      // sont aussi les heures de ses équipes.
      const RT = root.OrlyRobotTemps, robots = equipes.filter(a => a.type === 'robot');
      if (nature === 'robot' && RT && rg && rg.etat && robots.length && !equipes.some(a => !a.type || a.type === 'manuel')) {
        const lignes = (rg.etat.bareme || {})[s.id] || rg.baremeComplet()[s.id] || {};
        return section('temps', TITRES_TEMPS.robot, exemple + RT.html({ service: s.id, nomService: s.nom, robots, classes: this.at.classes || [],
          bareme: lignes, parCompagnie: (rg.etat.detail || {})[s.id] === 'compagnie', calcule: id => this.at.robotCalcule(robots.find(a => a.id === id)),
          verrou: this.a.verrou ? !!this.a.verrou() : false }), '', false);
      }
      if (nature === 'robot') return section('temps', TITRES_TEMPS.robot, bareme
        + `<p class="mini-note">Le débit de la ligne (plateaux par heure) se règle dans la fiche de chaque équipe robot.</p><p class="se-vers">${vers(equipes.filter(a => a.type === 'robot'))}</p>`, '', false);
      if (nature === 'lavage') return section('temps', 'Ses temps par classe et ses débits', bareme
        + `<p class="mini-note">Les tunnels et leurs débits se règlent dans la fiche de chaque équipe de plonge.</p><p class="se-vers">${vers(equipes.filter(a => a.type === 'lavage'))}</p>`, '', false);
      return bareme ? section('temps', TITRES_TEMPS.manuel, bareme, '', false) : '';
    }

    /** La fiche d'une équipe, au même endroit que celle de son service : tous ses réglages, et un retour. */
    ficheEquipe(s, b, classes, id) {
      const m = this.morceaux(s, b, classes);
      const bloc = [...m.querySelectorAll('article[data-at]')].find(e => e.dataset.at === id && !e.parentElement.closest('article[data-at]'));
      const a = (this.etat.ateliers || []).find(x => x.id === id);
      const tete = `<p class="se-retour"><button type="button" class="lien-fort" data-se-retour title="Revenir à la fiche du service">← ${esc(s.nom)}</button>
        <span class="se-fil" aria-hidden="true">›</span><b>${esc(a ? a.nom : '')}</b>
        <button type="button" class="lien-discret se-resultats" data-se-resultats="${esc(s.id)}">Voir ce service dans les résultats →</button></p>`;
      if (!bloc) return tete + '<p class="mini-note">Cette équipe n’a pas de fiche dans ce service.</p>';
      // Un réglage, un seul champ : ce que l'en-tête de l'équipe porte déjà (le débit d'un robot, son minimum pour
      // tourner) ne se répète pas sous « Plus de réglages ».
      const enTete = [...bloc.children].find(e => e.matches('.mu-equipe-tete'));
      for (const c of enTete ? enTete.querySelectorAll('[data-at-champ]') : []) {
        if (c.dataset.classe || c.dataset.index || c.dataset.cle) continue;
        for (const d of bloc.querySelectorAll(`details.mu-plus .at-champs > label [data-at-champ="${c.dataset.atChamp}"]`)) d.closest('label').remove();
      }
      // Les postes de travail d'un robot rejoignent alors son minimum, en tête : les deux bornes de son effectif se lisent ensemble.
      const min = enTete && enTete.querySelector('[data-at-champ="personnesMin"]'), max = bloc.querySelector('details.mu-plus .at-champs > label [data-at-champ="personnesMax"]');
      if (min && max) { const l = max.closest('label'); l.classList.add('mu-eq-pers'); min.closest('label').after(l); }
      if (enTete && a && a.type === 'manuel' && a.tapis === true) this.bornesDeLaChaineEnTete(enTete, bloc, a);
      // Une équipe Robot (évolution 47 d) : « Ses shifts », puis où vont ses personnes, la ligne finie (fiche-robot.js).
      if (a && a.type === 'robot' && root.OrlyFicheRobot) root.OrlyFicheRobot.poser(bloc, enTete, a, this.contexteDuRobot());
      const aide = [];
      // Évolution 49 (a) : la présence, les pauses, l'ordre des lots ne se montrent qu'en exception (fiche-equipe.js).
      if (a) this.visiteDe('equipe:' + a.id);
      // Évolution 55 (g) : une équipe à effectif constant (le sien, ou celui de son service) ne compte aucun temps.
      const constant = !!a && (a.type === 'manuel' || a.type === 'appui') && !this.at.dependDesVols(a);
      if (a && root.OrlyFicheEquipe) root.OrlyFicheEquipe.poser(bloc, a, { ouverts: this.visite.ouverts, aide, constant });
      // Évolution 50 : la fiche d'un handling, en trois onglets (fiche-handling.js) ; l'onglet choisi vaut pour la visite.
      if (a && a.type === 'handling' && root.OrlyFicheHandling) root.OrlyFicheHandling.poser(bloc, a, { onglet: this.visite.onglet, vue: this.visite.vue, aide, generale: this.presenceGenerale() });
      this.ficheEquipeAuBudget(bloc, a, aide, s);
      this.aideFiche = aide;
      return tete + `<div class="se-equipe${bloc.matches('.at-carte') ? ' mu-carte' : ''}">${bloc.outerHTML}</div>`;
    }

    /** La présence des Réglages (le régime de toute l'unité), en minutes ; NaN sans le moteur. */
    presenceGenerale() {
      const P = root.MoteurProduction, reg = this.at.a && this.at.a.reglages ? this.at.a.reglages() : {};
      return P ? P.normaliserRegime(undefined, (reg || {}).regime).presence : NaN;
    }

    /** Ce que la fiche d'un robot lit (fiche-robot.js) : l'état, le calcul, « Qui peut aider qui », les renforts. */
    contexteDuRobot() {
      const at = this.at, J = root.OrlyJournee, zones = ((at.a && at.a.unite ? at.a.unite() : null) || {}).zones || [];
      const rf = root.Sim && root.Sim.reglages && root.Sim.reglages.etat ? root.Sim.reglages.etat.renforts : null;
      return { etat: this.etat, resultat: at.resultat, calcule: x => at.robotCalcule(x),
        ateliers: this.etat.ateliers || [], polyvalence: this.etat.polyvalence || {}, renforts: !!(rf && rf.actif === true),
        familles: J && J.famillesDeLUnite ? J.famillesDeLUnite(this.a.services(), zones) : {}, nom: id => this.nom(id) };
    }

    /**
     * Une chaîne manuelle (évolution 42) : ses deux bornes — « Minimum pour tourner », « Postes de travail » — rejoignent
     * l'en-tête de sa fiche, après ses personnes, comme celles d'un robot ; sous son minimum, le même « à l'arrêt ».
     */
    bornesDeLaChaineEnTete(enTete, bloc, a) {
      const apres = enTete.querySelector('.mu-eq-eff') || enTete.querySelector('.mu-eq-pers');
      const champs = ['personnesMin', 'personnesMax'].map(c => bloc.querySelector(`details.mu-plus .at-champs > label [data-at-champ="${c}"]`)).filter(Boolean);
      if (!apres || !champs.length) return;
      let ici = apres;
      for (const c of champs) { const l = c.closest('label'); l.classList.add('mu-eq-pers'); ici.after(l); ici = l; }
      // Ce que le calcul en dit : l'effectif de sa journée (saisi, imposé ou calculé) sous son minimum. Calculée, elle a au
      // moins son minimum dès qu'elle a du travail.
      const r = this.at.resultat || {};
      if (!(r.anomalies || []).some(x => x.code === 'chaine-arret' && x.atelier === a.id)) return;
      const gens = +((r.ateliers || []).find(x => x.id === a.id) || a).personnes || 0;
      const b = root.document.createElement('span');
      b.className = 'mu-badge cond off'; b.setAttribute('role', 'status');
      b.innerHTML = `${pic('alerte', 'ico-texte')} à l’arrêt : ${gens} pers. pour un minimum de ${a.personnesMin}`;
      ici.after(b);
    }

    /**
     * La fiche d'une équipe tient le budget de la charte (PROMPT 45c d) : la grille « Ce qu'elle prépare » reste, case par
     * case — les noms des compagnies et des classes, en tête de ses rangées et de ses colonnes, sont des étiquettes, plus
     * des boutons qui cochent toute une rangée ; « Dans l'ordre : » devient une ligne de texte ; plus rien ne se replie
     * (« Plus de réglages », « Arrêt programmé » : leurs titres, leur contenu dessous ; « n réglages ne jouent pas ici » :
     * une ligne) ; les explications vont derrière le « ? » (`aide`). Rien ne change de ce qui se règle.
     */
    ficheEquipeAuBudget(bloc, a, aide, s) {
      const A = root.OrlyFichesAide, d = root.document;
      // Aucun chemin ne passe par son service : l'alerte tient sur une ligne, avec son bouton ; son détail, derrière le « ? ».
      const af = bloc.querySelector(':scope > .mu-aucun-flux > p');
      if (af && A.mots(af.textContent) >= A.LONGUE) {
        aide.push({ titre: 'Aucun chemin', html: af.innerHTML });
        af.textContent = 'Aucun chemin ne passe par ' + (s ? s.nom : 'ce service') + '.';
      }
      // Les « ? » de la fiche (le handling : comment il charge les vols) : leur texte rejoint la phrase qui les porte, qui
      // part derrière le « ? » de la page.
      for (const x of [...bloc.querySelectorAll('details.aide')]) {
        const c = x.querySelector('.aide-corps'), s = d.createElement('span');
        s.innerHTML = ' ' + (c ? c.innerHTML : ''); x.replaceWith(s);
      }
      A.replisEnAide(bloc, aide, 'details.nj');
      // « Plus de réglages », « Arrêt programmé » : un titre, et ce qu'ils portaient, dessous.
      for (const x of [...bloc.querySelectorAll('details.mu-plus, details.at-arrets')]) {
        const plus = x.matches('.mu-plus'), sec = d.createElement('section'), s = x.querySelector(':scope > summary');
        for (const k of x.attributes) if (k.name !== 'open') sec.setAttribute(k.name, k.value);
        sec.classList.add(plus ? 'se-plus' : 'se-arrets');
        const t = d.createElement(plus ? 'h3' : 'h4'); t.className = 'se-sous-titre';
        if (plus) { t.textContent = 'Plus de réglages'; const r = s && s.querySelector('.mu-regles'); if (r) t.append(' ', r); }
        else t.textContent = A.net(s ? s.textContent : 'Arrêt programmé');
        sec.appendChild(t);
        for (const c of [...x.childNodes]) if (c !== s) sec.appendChild(c);
        x.replaceWith(sec);
      }
      // La grille : une case à la fois (décision du chef de projet) ; les têtes de rangée et de colonne, des étiquettes.
      for (const b of [...bloc.querySelectorAll('.mu-grille button.mu-tout')]) {
        const s = d.createElement('span'); s.className = 'mu-tout se-etiquette'; s.innerHTML = b.innerHTML; b.replaceWith(s);
      }
      // « Ce qu'elle prépare : cochez ses commandes. » ; comment l'ordre se fait, derrière le « ? ».
      const q = bloc.querySelector(':scope > .mu-question');
      if (q) {
        const dit = q.querySelector('small');
        // Un robot : « Ce qu'il prépare » (évolution 47 d).
        const titre = a && a.type === 'robot' ? 'Ce qu’il prépare' : 'Ce qu’elle prépare';
        if (dit) aide.push({ titre, html: 'Cochez ses commandes une à une ; ' + A.esc(A.net(dit.textContent).replace(/^cochez ; /, '')) + '.' });
        q.textContent = titre + ' : cochez ses commandes.';
      }
      // « Dans l'ordre : » : une ligne de texte, sans rien à cliquer ; l'ordre entier, derrière le « ? ».
      const o = bloc.querySelector(':scope > .mu-ordre');
      if (o) {
        const lots = (a ? a.lots : []).filter(l => l.length).map(l => l.map(c => PC.etiquette(c)).join(' + '));
        const { garde, reste } = A.quelques(lots, A.ALERTE - 2);
        const p = d.createElement('p'); p.className = 'mu-ordre se-ordre';
        p.textContent = 'Dans l’ordre : ' + garde.join(', ') + (reste ? ' et ' + pl(reste, 'autre') : '') + '.';
        o.replaceWith(p);
        if (reste) aide.push({ titre: 'Dans l’ordre', html: lots.map((l, i) => (i + 1) + '. ' + A.esc(l)).join(' ; ') + '.' });
      }
      A.sortirExplications(bloc, aide, { titre: 'L’équipe' });
      return aide;
    }

    /* Les gestes de la page : ouvrir une équipe, revenir au service, les services supprimés, les résultats. */
    lierPage() {
      const d = root.document;
      d.addEventListener('click', e => {
        // Un lien de la page (<a href="#">) ne touche pas à l'adresse : son geste est le sien (PROMPT 45c).
        const lienVide = e.target.closest && e.target.closest('#mu-services a[href="#"]');
        if (lienVide) e.preventDefault();
        // Un onglet de la fiche (PROMPT 45c c) : il se montre, sans redessiner la fiche.
        const onglet = e.target.closest && e.target.closest('#mu-services [data-se-onglet]');
        if (onglet) return void this.montrerOnglet(onglet.dataset.seOnglet);
        // Un onglet de la fiche d'un handling (évolution 50), de même.
        const ongletFh = e.target.closest && e.target.closest('#mu-services [data-fh-onglet]');
        if (ongletFh) return void this.montrerOngletEquipe(ongletFh.dataset.fhOnglet);
        const vueFh = e.target.closest && e.target.closest('#mu-services [data-fh-vue]');
        if (vueFh) return void this.montrerVueEquipe(vueFh.dataset.fhVue);
        // Un chemin à reprendre, dans l'encart « Lié au handling » (correction 23 e) : il s'ouvre dans « Chemins », ce service choisi.
        const arm = e.target.closest && e.target.closest('#mu-services [data-mu-arm-chemin]');
        if (arm) return void this.ouvrirFlux(arm.dataset.muArmChemin, arm.dataset.service);
        const t = e.target.closest && e.target.closest('#mu-services [data-se-viser], #mu-services [data-se-equipe], #mu-services [data-se-retour], #mu-services [data-se-panneau], #mu-services [data-se-resultats], #mu-services [data-fo-ouvrir], #mu-services [data-se-lavage-service]');
        if (!t) return;
        // La fiche d'une équipe de plonge : « se règle dans la fiche du service → » (évolution 49 d), sur la ligne du lavage.
        if (t.dataset.seLavageService) return void this.viser({ genre: 'lavage', service: t.dataset.seLavageService });
        // Une ligne de l'encart « à compléter » (correction 23 c) : l'endroit exact, en évidence, le clavier dessus.
        if (t.dataset.seViser) return void this.viser({ genre: t.dataset.seViser, service: this.choisi, equipe: t.dataset.seEquipe, commande: t.dataset.seCommande, compagnie: t.dataset.seCompagnie });
        // La fiche d'un fournisseur : « Régler dans la fiche d'une commande » (évolution 33 ; avant, « Chemins › Fournisseurs »).
        if (t.dataset.foOuvrir !== undefined) return void this.ouvrirFicheCommande(this.commandeQuiPassePar(this.choisi), { fournisseur: this.choisi });
        // Dans une ligne du tableau, un clic n'importe où ouvre la fiche ; le bouton du nom, au clavier.
        if (t.dataset.seEquipe) return void this.ouvrirEquipe(t.dataset.seEquipe, this.choisi);
        if (t.dataset.seRetour !== undefined) { this.panneau = null; return void this.ouvrirEquipe(null); }
        // « Tous les temps par vol » : le récap des temps de « Commandes » (évolution 28 e).
        if (t.dataset.sePanneau === 'temps' && this.a.versTousLesTemps) return void this.a.versTousLesTemps();
        if (t.dataset.sePanneau) { this.panneau = t.dataset.sePanneau; this.equipeOuverte = null; return void this.rendreServices(); }
        if (t.dataset.seResultats && this.a.resultats) this.a.resultats(t.dataset.seResultats);
      });
      // L'effectif de ses équipes, sur sa ligne (PROMPT 45c c) ; un champ d'un shift (évolution 47 d).
      d.addEventListener('change', e => {
        const el = e.target.closest && e.target.closest('#mu-services [data-se-effectif]');
        if (el) this.choisirEffectif(el.dataset.seEffectif, el.value);
        // « Comment se compte le lavage ? » (évolution 49 d) : toutes les équipes de lavage du service, un seul geste.
        const lv = e.target.closest && e.target.closest('#mu-services [data-se-lavage]');
        if (lv && this.at.reglePlonge && lv.value) { const svc = lv.dataset.seLavage, v = lv.value; setTimeout(() => this.at.reglePlonge(svc, v), 0); }
        const sh = e.target.closest && e.target.closest('#mu-services [data-sh-champ]');
        if (sh && root.OrlyFicheRobot) root.OrlyFicheRobot.regler(this.at, sh, this.at.resultat);
      });
      // Évolution 49 (a) : « + sa présence »… montre le champ, sans rien changer ; « revenir aux Réglages » efface la valeur
      // de l'équipe (un geste qui s'annule). Le clavier suit : sur le champ montré, puis sur le lien qui le remontre.
      d.addEventListener('click', e => {
        const t = e.target.closest && e.target.closest('#mu-services [data-se-exception], #mu-services [data-se-revenir]');
        if (!t || !root.OrlyFicheEquipe) return;
        const box = d.getElementById('mu-services');
        // (b) L'encadrement d'un service, dans ses « Réglages avancés » : « changer », « revenir aux Réglages ».
        const enc = (t.dataset.seException || t.dataset.seRevenir || '').startsWith('enc-');
        if (enc && !this.equipeOuverte && this.choisi) return void this.encadrementAuxReglages(t, box);
        if (!this.equipeOuverte) return;
        if (t.dataset.seException) {
          const cle = t.dataset.seException;
          this.visiteDe('equipe:' + this.equipeOuverte).add(cle);
          this.rendreServices();
          const el = box && box.querySelector(`.se-exception[data-se-exception-champ="${cle}"] [data-at-champ]`);
          if (el) el.focus({ preventScroll: false });
          return;
        }
        const cle = t.dataset.seRevenir;
        if (!root.OrlyFicheEquipe.revenirAuxReglages(this.at, this.equipeOuverte, cle)) return;
        const ici = box && (box.querySelector(`[data-se-exception="${cle}"]`) || box.querySelector(`.se-exception[data-se-exception-champ="${cle}"] [data-at-champ]`));
        if (ici) ici.focus({ preventScroll: true });
      });
      // « + Ajouter un shift », « Retirer » (évolution 47 d) : tout se défait.
      d.addEventListener('click', e => {
        const t = e.target.closest && e.target.closest('#mu-services [data-sh-ajouter], #mu-services [data-sh-retirer]');
        if (!t || !root.OrlyFicheRobot) return;
        if (t.dataset.shAjouter) root.OrlyFicheRobot.ajouter(this.at, t.dataset.shAjouter);
        else root.OrlyFicheRobot.retirer(this.at, t.dataset.shEquipe, t.dataset.shId);
      });
      // L'onglet vaut pour la visite : quitter la page remet la fiche au premier (elle n'est pas forcément redessinée).
      if (typeof root.MutationObserver === 'function') new root.MutationObserver(r => {
        if (!r.some(x => x.oldValue === 'mu-services' && d.body.dataset.sous !== 'mu-services')) return;
        const premier = d.querySelector('#mu-services .se-fiche [data-se-onglet]');
        if (premier) this.montrerOnglet(premier.dataset.seOnglet);
        this.onglet = null;
        const premierFh = d.querySelector('#mu-services .se-fiche [data-fh-onglet]');
        if (premierFh) this.montrerOngletEquipe(premierFh.dataset.fhOnglet);
        const premiereVue = d.querySelector('#mu-services .se-fiche [data-fh-vue]');
        if (premiereVue) this.montrerVueEquipe(premiereVue.dataset.fhVue);
        // La visite finit : les champs ouverts par un lien se referment (la fiche ne sera pas forcément redessinée au retour).
        const ouverts = this.visite.ouverts.size;
        this.visiteDe('');
        if (ouverts) this.rendreServices();
      }).observe(d.body, { attributes: true, attributeOldValue: true, attributeFilter: ['data-sous'] });
    }

    /**
     * Évolution 49 (b) : « changer » montre la présence de l'encadrement du service choisi, à celle des Réglages, sans
     * rien changer ; « revenir aux Réglages » efface sa présence ou sa présence au contrat (un geste qui s'annule). Le
     * clavier suit : sur le champ montré, puis sur ce qui le remplace.
     */
    encadrementAuxReglages(t, box) {
      const FE = root.OrlyFicheEquipe, s = this.choisi;
      const champ = () => box && box.querySelector('[data-se-exception-champ="enc-presence"] [data-mu-encadrement-presence]');
      if (t.dataset.seException) {
        this.visiteDe('service:' + s).add(t.dataset.seException);
        this.rendreServices();
        const el = champ(); if (el) el.focus({ preventScroll: true });
        return;
      }
      if (!FE.revenirEncadrement(this.at, s, this.nom(s), t.dataset.seRevenir)) return;
      const ici = box && (champ() || box.querySelector('[data-se-exception="enc-presence"]') || box.querySelector('[data-mu-encadrement]'));
      if (ici) ici.focus({ preventScroll: true });
    }

    /**
     * Le « ? » de « Services et équipes » (PROMPT 45c c) : ce que la fiche affichée a sorti d'elle-même — ses alertes en
     * entier, ses explications, onglet par onglet —, et ce que disent les champs de « Réglages avancés » (leur petite
     * note, cachée sur la page : site-reglages.js la récrit après un réglage).
     */
    aidePage() {
      const A = root.OrlyFichesAide, box = root.document.getElementById('mu-services');
      const f = box && box.querySelector('.se-fiche'); if (!f || !A) return '';
      const l = [...(this.aideFiche || [])];
      for (const n of f.querySelectorAll('[data-se-corps="avance"] small')) {
        const lab = n.closest('label') || (n.parentElement && n.parentElement.querySelector('label')), c = lab ? lab.cloneNode(true) : null;
        if (c) for (const x of c.querySelectorAll('small,select,option,input,.unite')) x.remove();
        const t = A.net(n.textContent); if (t) l.push({ titre: (c && A.net(c.textContent)) || 'Réglages avancés', html: A.esc(t) });
      }
      // « n réglages ne jouent pas ici » (la fiche d'un service, jouent-vue.js pour une équipe) : chaque réglage grisé, sa
      // valeur et sa raison.
      for (const n of f.querySelectorAll('.nj-hote')) {
        const t = n.querySelector('.nj-ligne'), lis = [...n.querySelectorAll('.nj-detail li')];
        if (t && lis.length) l.push({ titre: A.net(t.textContent).replace(/\.$/, ''), html: lis.map(li => {
          const c = li.querySelector('.nj-champ'), i = li.querySelector('input'), r = li.querySelector('.nj-raison');
          return '<b>' + A.esc(A.net(c ? c.textContent : '')) + '</b> ' + A.esc(i ? i.value : '') + ' : ' + A.esc(A.net(r ? r.textContent : ''));
        }).join('<br>') });
      }
      const nom = (f.querySelector(f.dataset.seVue === 'equipe' ? '.se-equipe [data-at-champ="nom"]' : '.mu-nom input') || {}).value || '';
      return A.aideHTML(l, nom ? 'La fiche de « ' + nom + ' »' : '');
    }
  }

  root.OrlyServicesPage = { ...api, PageServices };
})(typeof window !== 'undefined' ? window : globalThis);
