/* « Chemins » : cinq pages en une (version 1, évolution 22 c).
 *
 * Une chose se règle à un seul endroit. Cette page reprend « Vue d'ensemble »,
 * « Chemins de production », « Chemin d'une commande », « Étapes de chaque
 * commande » et « Liens entre services ».
 *
 *   à gauche   la liste des chemins, une liste plate (PROMPT 45c e), avec pour
 *              chacun son nombre de commandes et d'étapes ; en tête, le bouton
 *              « + Ajouter un chemin », qui ouvre ses champs à la place de la
 *              fiche ; en bas, « Toutes
 *              les commandes ont un chemin », ou le nombre de celles qui n'en
 *              ont pas, avec un lien qui les montre. L'entrée « Fournisseurs »
 *              et son tableau « Qui se fournit où » (évolution 24 a) sont
 *              retirés (évolution 33) : les fournisseurs d'une commande se
 *              règlent dans sa fiche (« Commandes »), étape par étape ; ce qui
 *              menait au tableau y mène ;
 *   à droite   le chemin choisi, en trois vues (PROMPT 45c e) : « Schéma »,
 *              « Qui le suit », « Commandes retirées ». Le schéma : ses étapes
 *              de l'amont vers l'aval, en cases reliées ; un clic sur une étape
 *              montre, dessous, le tableau
 *              « commande, équipe à cette étape, temps par vol ». Le schéma ne
 *              dessine pas les fournisseurs ni leurs liens (évolution 24 b) :
 *              une étape cliente porte une pastille au nom de son fournisseur,
 *              une ligne sous le schéma les nomme, et un interrupteur,
 *              « Montrer les fournisseurs sur le schéma », redonne le dessin
 *              complet — où leurs liens se lisent, sans s'y modifier : ils se
 *              règlent dans la fiche d'une commande.
 *
 * Un seul éditeur de chemin : le diagramme de graphe.js, celui de « Chemins de
 * production ». La page hérite de `MonUnite` (unite.js, commun avec la
 * version 2, que ce module ne modifie pas) par « Services et équipes » : les
 * gestes d'avant gardent leurs attributs, les mêmes gestes écrivent les mêmes
 * données. Une équipe ne se règle que dans « Services et équipes » : son nom y
 * mène. Le choix de l'équipe qui prépare une commande à une étape se fait ici.
 */
(function (root) {
  'use strict';

  const NODE = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const P = NODE ? require('./moteur/production.js') : root.MoteurProduction;
  const PC = NODE ? require('./parcours.js') : root.OrlyParcours;
  /** Les fournisseurs (évolution 24) ; sans ce module — la page d'avant —, un chemin n'a que des étapes. */
  const FOURNISSEURS = NODE ? require('./fournisseurs.js') : null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pl = (n, un, des) => n + ' ' + (n > 1 ? (des || un + 's') : un);
  const fabrique = a => a.type === 'manuel' || a.type === 'robot' || !a.type;

  /**
   * Les chemins de l'unité, dans l'ordre de la liste : les chemins que suivent des classes ou plusieurs commandes,
   * leurs variantes, puis les chemins à part (celui d'une seule commande).
   * Évolution 24 (b) : le compte d'un chemin distingue ses étapes de ses fournisseurs (un service de mise à disposition
   * où rien n'arrive, dans aucun chemin).
   * @param {{nom?: Function, nature?: Function}} [o]  de quoi nommer les services et dire leur nature (fournisseurs.js)
   * @returns {{p: object, genre: 'chemin'|'variante'|'apart', commandes: object[], etapes: number, fournisseurs: number}[]}
   */
  function chemins(etat, classes, o) {
    const rang = { chemin: 0, variante: 1, apart: 2 };
    const F = FOURNISSEURS || root.OrlyFournisseurs || null, fs = F ? new Set(F.fournisseurs(etat, o)) : new Set();
    return (etat.parcours || []).map((p, i) => {
      const genre = p.type ? (p.auto ? 'variante' : 'chemin') : 'apart';
      const commandes = genre === 'apart' ? (classes || []).filter(c => PC.cheminDe(etat, c.id) === p) : PC.commandesDuType(etat, p.id, classes);
      const services = P.servicesDuParcours(p), fournisseurs = services.filter(s => fs.has(s)).length;
      return { p, genre, commandes, etapes: services.length - fournisseurs, fournisseurs, i };
    }).sort((a, b) => rang[a.genre] - rang[b.genre] || a.i - b.i);
  }

  /** Ce que la liste dit d'un chemin : « 12 commandes · 9 étapes », et ses fournisseurs à part : « · 2 fournisseurs ». */
  const compte = x => pl(x.commandes.length, 'commande') + ' · ' + pl(x.etapes, 'étape') + (x.fournisseurs ? ' · ' + pl(x.fournisseurs, 'fournisseur') : '');

  /** Les commandes qui n'ont pas de chemin : ni le leur, ni celui de leur classe. */
  const sansChemin = (etat, classes) => (classes || []).filter(c => !PC.fluxDe(etat, c));
  /** Une équipe qui sert toutes les commandes à la fois : une mise à disposition, une plonge, un chargement. */
  const sertTout = a => a.type === 'dispo' || a.type === 'lavage' || a.type === 'handling';

  /**
   * Ce que le tableau d'une étape dit d'une commande : qui la prépare ici.
   *   equipe   une équipe qui prépare la prépare (elle se choisit ici) ;
   *   chaine   l'équipe d'un autre service la fait ici aussi, à la chaîne ;
   *   commune  le service sert toutes les commandes (mise à disposition, plonge, chargement) ;
   *   aucune   personne : l'étape serait sautée — à corriger. Une équipe d'appui (hors chemin) ne prépare aucune
   *            commande : seule dans son service, elle le laisse « à corriger », comme le calcul le dit.
   * @returns {{genre: string, equipe: object|null, choix: object[]}} `choix` : les équipes du service qui préparent
   */
  function ligneEtape(etat, service, cmd) {
    const duService = (etat.ateliers || []).filter(a => a.service === service);
    const choix = duService.filter(fabrique), a = PC.caseDe(etat, service, cmd);
    if (a && fabrique(a)) return { genre: 'equipe', equipe: a, choix };
    const chaine = PC.fusionneePar(etat, service, cmd);
    if (chaine) return { genre: 'chaine', equipe: chaine, choix };
    const commune = duService.find(sertTout);
    if (commune && !choix.length) return { genre: 'commune', equipe: commune, choix };
    return { genre: 'aucune', equipe: null, choix };
  }

  /** Le plus petit texte du schéma d'un chemin, en pixels d'écran (évolution 23 c). */
  const TEXTE_MIN = 12;
  /**
   * L'échelle du schéma d'un chemin (évolution 23 c). Il ne se réduit jamais sous la taille où son plus petit texte fait
   * `TEXTE_MIN` pixels à l'écran : plus grand que son cadre, il y défile. « Tout voir » (`toutVoir`) le réduit, à la
   * demande, pour qu'il tienne entier dans le cadre — jamais plus gros que sa taille lisible.
   * @param {{w: number, h: number}} dessin  la taille du dessin, dans ses unités (sa `viewBox`)
   * @param {{largeur: number, hauteur: number}} cadre  la place visible, en pixels
   * @param {number} plusPetit  la taille de son plus petit texte, dans les unités du dessin
   * @returns {{k: number, lisible: number, deborde: boolean}} `k` : pixels d'écran par unité du dessin ; `lisible` : la
   *   taille lisible ; `deborde` : à sa taille lisible, il ne tient pas dans le cadre (« Tout voir » sert à quelque chose)
   */
  function echelleSchema(dessin, cadre, plusPetit, toutVoir) {
    const w = dessin && dessin.w > 0 ? dessin.w : 0, h = dessin && dessin.h > 0 ? dessin.h : 0;
    const largeur = cadre && cadre.largeur > 0 ? cadre.largeur : 0, hauteur = cadre && cadre.hauteur > 0 ? cadre.hauteur : 0;
    const lisible = plusPetit > 0 ? Math.max(1, TEXTE_MIN / plusPetit) : 1;
    const mesure = w > 0 && h > 0 && largeur > 0 && hauteur > 0;
    const deborde = mesure && (w * lisible > largeur + 0.5 || h * lisible > hauteur + 0.5);
    const k = toutVoir && mesure ? Math.min(lisible, largeur / w, hauteur / h) : lisible;
    return { k, lisible, deborde };
  }

  /** La préférence « Montrer les fournisseurs sur le schéma » (évolution 24 b) : un réglage d'affichage, hors de la sauvegarde. */
  const CLE_FOURNISSEURS = 'ory-ui-chemins-fournisseurs';

  /** La pastille d'un fournisseur, dans les unités du dessin : sa hauteur, le pas d'une ligne de plus, sa marge intérieure, son écart au bord de la case. */
  const PASTILLE = { haut: 18, pas: 14, marge: 7, bord: 6 };
  /**
   * Un nom, en lignes d'au plus `max` de large (`mesure(texte)` donne la largeur) : coupé entre deux mots — l'espace reste
   * en fin de ligne, les lignes mises bout à bout font le nom entier — ; un mot plus large que la ligne est coupé où il
   * faut. Rien n'est retiré.
   */
  function lignesDuNom(nom, max, mesure) {
    const lignes = [];
    let reste = String(nom);
    // Une ligne garde au moins un caractère : la boucle avance toujours.
    while (reste.length > 1 && mesure(reste.trimEnd()) > max) {
      let k = reste.length - 1;
      while (k > 1 && mesure(reste.slice(0, k).trimEnd()) > max) k--;
      const espace = reste.lastIndexOf(' ', k), coupe = espace > 0 ? espace + 1 : k;
      lignes.push(reste.slice(0, coupe)); reste = reste.slice(coupe);
    }
    if (reste) lignes.push(reste);
    return lignes;
  }

  /** La hauteur où graphe.js a posé une case (son `transform="translate(x,y)"`), dans les unités du dessin. */
  const hautDuNoeud = n => { const m = /translate\(\s*-?[\d.]+[\s,]+(-?[\d.]+)/.exec(n.getAttribute('transform') || ''); return m ? +m[1] : 0; };

  const api = { chemins, compte, sansChemin, ligneEtape, TEXTE_MIN, echelleSchema, CLE_FOURNISSEURS, lignesDuNom };
  if (NODE) { module.exports = api; return; }
  const S = root.OrlyServicesPage;
  if (!S || !S.PageServices) { root.OrlyCheminsPage = api; return; }
  const I = () => root.OrlyIcones;
  const pic = (nom, classe) => (I() ? I().ico(nom, classe) : '');
  /** Les fournisseurs et leurs clients (évolution 24 a) ; sans ce module, la page d'avant. */
  const FO = () => root.OrlyFournisseurs || null;
  /** L'ordre de la liste : les chemins, leurs variantes, les chemins à part ; une liste plate (PROMPT 45c e), le genre se
   *  dit sous le nom. */
  const GENRES = ['chemin', 'variante', 'apart'];
  const DIT_GENRE = { variante: ' · variante', apart: ' · chemin à part' };
  /** Les trois vues de la fiche d'un chemin (PROMPT 45c e), à la manière des onglets d'une fiche de service. */
  const VUES = [['schema', 'Schéma'], ['suivi', 'Qui le suit'], ['retirees', 'Commandes retirées']];
  const NOM_VUE = Object.fromEntries(VUES);
  const COMMUNE = { dispo: 'mise à disposition : elle sert toutes les commandes', lavage: 'elle lave pour toutes les commandes',
    handling: 'elle charge les vols de toutes les commandes' };

  class PageChemins extends S.PageServices {
    constructor(a) {
      super(a);
      this.cheminPanneau = null;        // 'sans' : les commandes sans chemin ; 'ajout' : « Ajouter un chemin » ; à la place du chemin choisi
      this.cheminVue = 'schema';        // la vue de la fiche (PROMPT 45c e) : elle vaut pour la visite de la page
      // « Montrer les fournisseurs sur le schéma » (évolution 24 b) : éteint par défaut ; gardé dans ce navigateur.
      this.fournisseursMontres = false;
      try { this.fournisseursMontres = root.localStorage.getItem(CLE_FOURNISSEURS) === '1'; } catch (e) { /* stockage indisponible */ }
      this.lierChemins();
    }

    /** Le chemin choisi : un chemin de l'unité, quel qu'il soit (suivi par des classes, variante, chemin à part). */
    cheminChoisi() { return (this.etat.parcours || []).find(p => p.id === this.fluxChoisi) || null; }

    /** Ouvrir un chemin, sur une de ses étapes s'il y a lieu. */
    ouvrirFlux(id, service) {
      this.cheminPanneau = null; this.fluxChoisi = id; this.fluxSel = service ? { type: 'noeud', id: service } : null;
      // Arrivé pour une étape : la vue « Schéma », où se lit son tableau.
      if (service) this.cheminVue = 'schema';
      if (this.graphe) this.graphe.selection = this.fluxSel;
      if (this.page() !== 'mu-flux') this.a.page('mu-flux'); else this.rendreFlux();
      // Arrivé pour une étape : son tableau en vue, sous le diagramme — la ligne de la commande, si l'on vient pour elle.
      // Le clavier va alors sur le choix de son équipe (correction 23 c) : c'est lui qui règle le point.
      if (service) (root.requestAnimationFrame || (f => setTimeout(f, 0)))(() => {
        const vise = root.document.querySelector('#mu-flux .ch-etape tr.ch-vise'), l = vise || root.document.querySelector('#mu-flux .ch-etape-tete');
        if (l && l.scrollIntoView) l.scrollIntoView({ block: 'center' });
        const choix = vise && vise.querySelector('select[data-ch-equipe], button.ch-equipe');
        if (choix) choix.focus({ preventScroll: true });
      });
    }

    /**
     * Ouvrir un chemin sur « Qui le suit » (correction 23 c ; une vue de la fiche depuis le PROMPT 45c e) : le tableau où
     * chaque commande choisit son chemin. Le clavier va sur le choix de la commande `cmd`, mise en évidence — pour lui
     * donner un autre chemin.
     */
    ouvrirSuivi(id, cmd) {
      const p = (this.etat.parcours || []).find(x => x.id === id) || (cmd ? PC.fluxDe(this.etat, (this.at.classes || []).find(c => c.id === cmd) || cmd) : null);
      if (!p) return void this.a.page('mu-flux');
      this.cheminVue = 'suivi';
      this.cheminPanneau = null; this.cheminCmd = cmd || null; this.fluxChoisi = p.id; this.fluxSel = null;
      if (this.graphe) this.graphe.selection = null;
      if (this.page() !== 'mu-flux') this.a.page('mu-flux'); else this.rendreFlux();
      (root.requestAnimationFrame || (f => setTimeout(f, 0)))(() => {
        const box = root.document.getElementById('mu-flux'); if (!box) return;
        const choix = (cmd && box.querySelector(`[data-ch-corps="suivi"] select[data-mu-cmd-chemin="${CSS.escape(cmd)}"]`)) || box.querySelector('[data-ch-onglet="suivi"]');
        if (!choix) return;
        choix.scrollIntoView({ block: 'center' });
        choix.focus({ preventScroll: true });
      });
    }

    /** Le chemin d'une commande : celui qu'elle suit, ouvert sur ce service — son équipe s'y choisit. */
    chemin(cmd, service) {
      const p = PC.fluxDe(this.etat, (this.at.classes || []).find(c => c.id === cmd) || cmd);
      this.cheminCmd = cmd;
      if (p) return this.ouvrirFlux(p.id, service && P.servicesDuParcours(p).includes(service) ? service : null);
      this.cheminPanneau = 'sans';
      if (this.page() !== 'mu-flux') this.a.page('mu-flux'); else this.rendreFlux();
    }

    /**
     * Arriver par le nom ou le lien d'une page d'avant, au bon endroit : `liste` — la liste des chemins (« Vue
     * d'ensemble », « Chemins de production ») ; `etapes` — le tableau d'une étape du chemin choisi (« Chemin d'une
     * commande », « Étapes de chaque commande ») ; `sans` — les commandes sans chemin (« Liens entre services »). Le
     * tableau « Qui se fournit où » n'est plus (évolution 33) : `fournisseurs` ouvre la liste.
     */
    allerChemins(lieu) {
      this.cheminPanneau = lieu === 'sans' && sansChemin(this.etat, this.at.classes).length ? 'sans' : null;
      const p = this.cheminChoisi() || (chemins(this.etat, this.at.classes, this.optionsFournisseurs())[0] || {}).p;
      if (lieu === 'etapes') this.cheminVue = 'schema';
      if (lieu === 'etapes' && p && !(this.fluxSel && this.fluxSel.type === 'noeud')) {
        // La première étape que le schéma dessine : pas un fournisseur, tant qu'ils n'y sont pas montrés (évolution 24 b).
        const premiere = (this.fournisseursMontres ? P.servicesDuParcours(p) : this.partsDuChemin(p).etapes)[0];
        this.fluxChoisi = p.id; this.fluxSel = premiere ? { type: 'noeud', id: premiere } : null;
        if (this.graphe) this.graphe.selection = this.fluxSel;
      }
      this.rendreFlux();
      const box = root.document.getElementById('mu-flux'); if (!box) return;
      const cible = lieu === 'etapes' ? box.querySelector('.ch-etape select, .ch-etape button, .ch-etape')
        : lieu === 'sans' ? box.querySelector('.ch-bas [data-ch-panneau], .ch-bas')
        : box.querySelector('.ch-liste .mu-svc.actif') || box.querySelector('.ch-liste .mu-svc');
      if (!cible) return;
      cible.scrollIntoView({ block: 'nearest' });
      if (cible.focus) { if (!cible.matches('button,select,input,a')) cible.tabIndex = -1; cible.focus({ preventScroll: true }); }
    }

    /* ---- la page ------------------------------------------------------------------------------------------------ */

    rendreFlux() {
      const box = root.document.getElementById('mu-flux'); if (!box) return;
      const st = this.etat, classes = this.at.classes || [], tous = chemins(st, classes, this.optionsFournisseurs());
      if (!tous.some(x => x.p.id === this.fluxChoisi)) {
        const suivi = tous.slice().sort((a, b) => b.commandes.length - a.commandes.length)[0];
        this.fluxChoisi = suivi ? suivi.p.id : null; this.fluxSel = null;
      }
      const sans = sansChemin(st, classes);
      if (this.cheminPanneau === 'sans' && !sans.length) this.cheminPanneau = null;
      const x = tous.find(y => y.p.id === this.fluxChoisi);
      // Une étape choisie qui n'est plus dans le chemin (retirée, autre chemin) ne l'est plus.
      if (this.fluxSel && x && !(this.fluxSel.type === 'noeud' ? P.servicesDuParcours(x.p).includes(this.fluxSel.id)
        : P.arcsDuParcours(x.p).some(a => a.from + '>' + a.to === this.fluxSel.id))) this.fluxSel = null;
      // Le lien d'un fournisseur que le schéma ne dessine pas ne peut pas y être choisi (évolution 24 b). Un fournisseur,
      // lui, garde son tableau sous le schéma quand on arrive pour lui (une cellule des résultats) : il s'y lit.
      if (this.fluxSel && this.fluxSel.type === 'lien' && x && !this.fournisseursMontres && this.estFournisseur(this.fluxSel.id.split('>')[0])) {
        this.fluxSel = null; if (this.graphe) this.graphe.selection = null;
      }
      const ligne = y => {
        const on = y.p.id === this.fluxChoisi && !this.cheminPanneau;
        const ch = PC.chaines(st, y.p, y.commandes.map(c => c.id)).map(g => this.nom(g.avant) + ' + ' + this.nom(g.service));
        return `<button type="button" class="mu-svc ${y.commandes.length ? 'ok' : 'libre'}${ch.length ? ' en-chaine' : ''}${on ? ' actif' : ''}" data-mu-flux-choisir="${esc(y.p.id)}" aria-current="${on}">
          <span class="mu-svc-ico" aria-hidden="true">${pic('fleche')}</span>
          <span class="mu-svc-txt"><b>${esc(y.p.nom)}</b><small>${esc(compte(y) + (DIT_GENRE[y.genre] || ''))}</small>${ch.length
            ? `<i class="mu-svc-chaine" title="Fait d’un bloc, à la chaîne, par une même équipe">${pic('chaine', 'ico-texte')} ${esc(ch.join(' · '))} à la chaîne</i>` : ''}</span></button>`;
      };
      const bas = sans.length
        ? `<button type="button" class="lien-discret ch-sans${this.cheminPanneau === 'sans' ? ' actif' : ''}" data-ch-panneau="sans" aria-current="${this.cheminPanneau === 'sans'}">${
          pl(sans.length, 'commande')} sans chemin →</button>`
        : '<span class="ch-tous">Toutes les commandes ont un chemin</span>';
      // « + Ajouter un chemin » (se dépliait) : un bouton, qui ouvre ses champs à la place de la fiche (PROMPT 45c e). La
      // liste est plate : les chemins, leurs variantes, les chemins à part, dans cet ordre ; le genre se dit sous le nom.
      const liste = `<nav class="mu-liste ch-liste" aria-label="Les chemins">
        <button type="button" class="btn btn-sm se-ajouter ch-ajouter" data-ch-panneau="ajout" aria-pressed="${this.cheminPanneau === 'ajout'}">+ Ajouter un chemin</button>
        ${GENRES.map(g => tous.filter(y => y.genre === g).map(ligne).join('')).join('')}${tous.some(y => y.genre === 'apart' && y.commandes.length)
          ? `<button type="button" class="lien-discret ch-regrouper" data-mu-flux-action="regrouper" title="Chaque classe aura son chemin ; les commandes qui s’en écartent, leur variante">Regrouper les chemins à part</button>` : ''}
        <p class="ch-bas">${bas}</p>
      </nav>`;
      let corps, vue = 'chemin';
      try {
        if (this.cheminPanneau === 'sans') { vue = 'sans'; corps = this.ficheSansChemin(sans); }
        else if (this.cheminPanneau === 'ajout') { vue = 'ajout'; corps = this.ficheAjoutChemin(); }
        else corps = x ? this.ficheChemin(x, classes) : '<p class="mini-note">Aucun chemin : ajoutez-en un (à gauche).</p>';
      } catch (e) {
        corps = `<p class="mu-q" role="alert">Ce chemin n’a pas pu s’afficher : ${esc(e.message)}. Envoyez ce message pour qu’on corrige.</p>`;
        if (root.console) root.console.error(e);
      }
      const onglet = vue === 'chemin' ? this.vueChoisie() : '';
      this.poserChemins(box, `<div class="mu-cadre ch-cadre">${liste}<div class="mu-fiche ch-fiche" data-mu-flux-fiche="${esc(x ? x.p.id : '')}" data-ch-vue="${vue}"
        data-ch-cle="${esc([this.fluxChoisi || '', vue, onglet].join('|'))}">${corps}</div></div>`);
      const g = this.grapheFlux(); if (g && x && vue === 'chemin' && onglet === 'schema') g.rendre();
      this.ajusterSchema();
      if (vue === 'ajout') { const nom = box.querySelector('[data-mu-flux-nouveau] input[name="nom"]'); if (nom && !box.contains(root.document.activeElement)) nom.focus({ preventScroll: true }); }
      // Le « ? » ouvert suit la page (comme celui de « Services et équipes »).
      if (typeof root.majPageAide === 'function') root.majPageAide();
    }

    /** La vue choisie de la fiche d'un chemin : « Schéma » si rien d'autre n'est choisi. */
    vueChoisie() { return NOM_VUE[this.cheminVue] ? this.cheminVue : 'schema'; }

    /** « Ajouter un chemin » (PROMPT 45c e ; se dépliait en tête de la liste), à la place de la fiche : le nom, « Partir
     *  de », « Créer ». Le même formulaire qu'avant (`data-mu-flux-nouveau`, unite.js le traite). */
    ficheAjoutChemin() {
      const st = this.etat;
      return `<p class="se-retour"><button type="button" class="lien-fort" data-ch-retour>← Revenir aux chemins</button></p>
        <h2 class="se-titre">Ajouter un chemin</h2>
        <form class="mu-nouveau se-nouveau" data-mu-flux-nouveau>
          <label>Nom <input name="nom" maxlength="76" placeholder="ex. Économie robot" required></label>
          <label>Partir de <select name="source"><option value="">rien (vide)</option>${PC.types(st).map(t => `<option value="${esc(t.id)}"${t.id === this.fluxChoisi ? ' selected' : ''}>${esc(t.nom)}</option>`).join('')}</select></label>
          <p class="se-nouveau-gestes"><button class="btn btn-sm" type="submit">Créer</button></p></form>`;
    }

    /* ---- le schéma sans les fournisseurs (évolution 24 b) --------------------------------------------------------
     * graphe.js (commun avec la version 2) n'est pas modifié : la page lui donne les étapes à dessiner, et pose les
     * pastilles sur le dessin qu'il rend. */

    /** Le chemin choisi, ses étapes d'un côté, ses fournisseurs de l'autre ; sans fournisseurs.js, tout est étape. */
    partsDuChemin(p) {
      const f = FO();
      return f && p ? f.duChemin(this.etat, p, this.optionsFournisseurs()) : { etapes: p ? P.servicesDuParcours(p) : [], fournisseurs: [], clients: {} };
    }

    /** « Montrer les fournisseurs sur le schéma » : le dessin complet, ou les seules étapes. Une préférence d'affichage. */
    montrerFournisseurs(oui) {
      this.fournisseursMontres = !!oui;
      try { if (oui) root.localStorage.setItem(CLE_FOURNISSEURS, '1'); else root.localStorage.removeItem(CLE_FOURNISSEURS); } catch (e) { /* stockage indisponible */ }
      this.rendreFlux();
      const b = root.document.querySelector('#mu-flux [data-ch-fournisseurs]'); if (b) b.focus({ preventScroll: true });
    }

    /**
     * La ligne « Fournisseurs de ce chemin : … », son lien et l'interrupteur : dans l'en-tête du chemin, avec son compte,
     * au-dessus du schéma (correction 23 j ; elle était dessous, hors de l'écran à l'ouverture d'un long chemin). Elle se
     * lit ; les fournisseurs se règlent dans la fiche de chaque commande (évolution 33) : le lien ouvre celle d'une
     * commande qui suit ce chemin.
     */
    ligneFournisseurs(p) {
      if (!FO()) return '';
      const d = this.partsDuChemin(p), noms = d.fournisseurs.map(f => this.nom(f));
      return `<p class="ch-fournis" data-ch-fournis><span class="ch-fournis-dit">Fournisseurs de ce chemin : ${noms.length ? `<b>${esc(noms.join(', '))}</b>` : 'aucun'}</span>
        ${this.lienVersLaFiche(p, 'lien-discret')}
        <button type="button" class="ch-interrupteur" role="switch" aria-checked="${this.fournisseursMontres}" data-ch-fournisseurs
          title="Dessiner aussi les fournisseurs et leurs liens ; ils s’y lisent, et se règlent dans la fiche de chaque commande"><span class="ch-temoin" aria-hidden="true"></span>Montrer les fournisseurs sur le schéma</button></p>`;
    }

    /**
     * La commande dont la fiche règle les fournisseurs de ce chemin (évolution 33) : celle pour qui on est venu, si elle le
     * suit ; sinon la première qui le suit. Rien : aucune commande ne le suit.
     */
    commandeDuChemin(p) {
      const x = p ? chemins(this.etat, this.at.classes, this.optionsFournisseurs()).find(y => y.p.id === p.id) : null;
      const ids = x ? x.commandes.map(c => c.id) : [];
      return ids.includes(this.cheminCmd) ? this.cheminCmd : ids[0] || null;
    }

    /**
     * Le lien vers la fiche de cette commande, où ses fournisseurs se règlent ; sans commande qui suive le chemin, rien.
     * `vise` ({fournisseur, service}) : la case où le clavier arrive, dans la fiche. En texte (`lien-discret`, l'en-tête du
     * chemin), c'est un lien, pas un bouton (PROMPT 45c e) : il mène à une autre page.
     */
    lienVersLaFiche(p, classe, vise) {
      const cmd = this.commandeDuChemin(p); if (!cmd) return '';
      const v = vise || {}, lien = classe === 'lien-discret';
      return `<${lien ? 'a href="#"' : 'button type="button"'} class="${classe}" data-fo-ouvrir data-fo-commande="${esc(cmd)}"${v.fournisseur ? ` data-fo-fournisseur="${esc(v.fournisseur)}"` : ''}${v.service ? ` data-fo-service="${esc(v.service)}"` : ''}
          title="Les fournisseurs se règlent commande par commande, dans sa fiche : celle de ${esc(P.libelleClasse(cmd))}">Régler dans la fiche d’une commande →</${lien ? 'a' : 'button'}>`;
    }

    /**
     * Les pastilles : sur le dessin que graphe.js vient de rendre, chaque étape cliente porte le nom de son fournisseur,
     * à cheval sur son bord bas (deux pastilles au plus ; au-delà, la seconde dit combien d'autres). Le nom est écrit en
     * entier, jamais coupé (correction 23 j) : un nom court garde sa place — à droite, puis à gauche du rond de l'étape ;
     * un nom plus long prend la largeur de la case ; s'il n'y tient pas, il passe à la ligne, entre deux mots. Le rond
     * de l'étape reste par-dessus : le geste « tirer un lien » ne change pas.
     * Quand les fournisseurs sont dessinés, leurs liens le disent déjà : pas de pastille.
     */
    poserPastilles() {
      const d = root.document, svg = d.querySelector('#mu-flux [data-mu-graphe] .gr-svg'), p = this.cheminChoisi();
      if (!svg) return;
      for (const g of svg.querySelectorAll('.ch-pastille')) g.remove();
      if (!p || !FO() || this.fournisseursMontres) return;
      const NS = 'http://www.w3.org/2000/svg', clients = this.partsDuChemin(p).clients;
      const creer = (nom, attrs, texte) => { const e = d.createElementNS(NS, nom); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); if (texte != null) e.textContent = texte; return e; };
      let bas = -Infinity;
      for (const n of svg.querySelectorAll('.gr-noeud[data-noeud]')) {
        const fs = clients[n.dataset.noeud]; if (!fs || !fs.length) continue;
        const fond = n.querySelector('.gr-fond'), L = fond ? +fond.getAttribute('width') || 200 : 200, H = fond ? +fond.getAttribute('height') || 52 : 52;
        const noms = fs.map(f => this.nom(f)), port = n.querySelector('.gr-port');
        const dits = noms.length <= 2 ? noms.map((x, i) => ({ texte: x, titre: 'Se fournit chez ' + x, qui: fs[i] }))
          : [{ texte: noms[0], titre: 'Se fournit chez ' + noms[0], qui: fs[0] },
            { texte: '+ ' + pl(noms.length - 1, 'autre'), titre: 'Se fournit aussi chez ' + noms.slice(1).join(', '), qui: fs.slice(1).join(' ') }];
        const faites = dits.map(x => {
          const g = creer('g', { class: 'ch-pastille', 'data-ch-pastille': x.qui });
          g.appendChild(creer('title', {}, x.titre));
          const rect = g.appendChild(creer('rect', { rx: 9 })), t = g.appendChild(creer('text', {}, x.texte));
          // Sous le rond de l'étape, dans l'ordre du dessin : il reste cliquable par-dessus une pastille large.
          n.insertBefore(g, port || null);
          const mesure = s => { t.textContent = s; return t.getComputedTextLength ? t.getComputedTextLength() : s.length * 7; };
          return { x, g, rect, t, mesure, large: mesure(x.texte) };
        });
        // Deux places d'une demi-case, de part et d'autre du rond (au milieu du bord bas, quand le schéma est « en étapes »).
        const places = [{ droite: L - PASTILLE.bord, max: L / 2 - 18 }, { droite: L / 2 - 12, max: L / 2 - 18 }];
        const courtes = faites.every((f, i) => f.large <= places[i].max - 2 * PASTILLE.marge);
        let y = H - 7;
        faites.forEach((f, i) => {
          // Un nom qui ne tient pas dans sa demi-case prend la largeur de la case, sur autant de lignes qu'il lui en faut.
          const lignes = courtes ? [f.x.texte] : lignesDuNom(f.x.texte, L - 2 * PASTILLE.bord - 2 * PASTILLE.marge, f.mesure);
          const l = Math.ceil(Math.max(...lignes.map(s => f.mesure(s.trimEnd())))) + 2 * PASTILLE.marge, droite = courtes ? places[i].droite : L - PASTILLE.bord;
          const haut = PASTILLE.haut + (lignes.length - 1) * PASTILLE.pas;
          for (const [k, v] of Object.entries({ x: droite - l, y, width: l, height: haut })) f.rect.setAttribute(k, v);
          f.t.textContent = '';
          if (lignes.length === 1) { f.t.textContent = lignes[0]; f.t.setAttribute('x', droite - l + PASTILLE.marge); f.t.setAttribute('y', y + 13); }
          else lignes.forEach((s, k) => f.t.appendChild(creer('tspan', { x: droite - l + PASTILLE.marge, y: y + 13 + k * PASTILLE.pas }, s)));
          // Des pastilles larges s'empilent sous le bord bas ; deux courtes tiennent côte à côte.
          bas = Math.max(bas, hautDuNoeud(n) + y + haut);
          if (!courtes) y += haut + 2;
        });
      }
      // Une pastille de plusieurs lignes, sous la dernière rangée, dépasse le bas du dessin : le dessin s'allonge d'autant.
      const vb = svg.viewBox && svg.viewBox.baseVal;
      if (vb && bas + PASTILLE.bord > vb.y + vb.height) svg.setAttribute('viewBox', [vb.x, vb.y, vb.width, bas + PASTILLE.bord - vb.y].join(' '));
    }

    /**
     * Le schéma à sa taille lisible (évolution 23 c) : son plus petit texte fait 12 px au moins à l'écran ; plus grand que
     * son cadre, il y défile. « Tout voir » le réduit à la demande, le temps qu'on regarde ; « Taille lisible » y revient.
     * graphe.js (commun avec la version 2) n'est pas modifié : il pose le dessin à sa taille, la page règle son échelle.
     */
    ajusterSchema() {
      const d = root.document, hote = d.querySelector('#mu-flux [data-mu-graphe]'), svg = hote && hote.querySelector('.gr-svg');
      if (!svg || !svg.viewBox || !svg.viewBox.baseVal) return;
      this.poserPastilles();
      const vb = svg.viewBox.baseVal, cadre = hote.querySelector('.gr-cadre'), fiche = hote.closest('.ch-fiche'), barre = hote.querySelector('.gr-barre');
      // Un autre chemin s'ouvre à sa taille lisible.
      if (this.schemaDe !== this.fluxChoisi) { this.schemaDe = this.fluxChoisi; this.schemaTout = false; }
      const tailles = [...svg.querySelectorAll('text')].map(t => parseFloat(root.getComputedStyle(t).fontSize)).filter(n => n > 0);
      const place = { largeur: cadre ? cadre.clientWidth - 12 : 0, hauteur: fiche ? fiche.clientHeight - (barre ? barre.offsetHeight : 0) - 44 : 0 };
      const e = echelleSchema({ w: vb.width, h: vb.height }, place, tailles.length ? Math.min(...tailles) : 0, !!this.schemaTout);
      const l = Math.round(vb.width * e.k * 100) / 100 + 'px', h = Math.round(vb.height * e.k * 100) / 100 + 'px';
      if (svg.style.width !== l) svg.style.width = l;
      if (svg.style.height !== h) svg.style.height = h;
      if (hote.dataset.chEchelle !== (this.schemaTout ? 'tout' : 'lisible')) hote.dataset.chEchelle = this.schemaTout ? 'tout' : 'lisible';
      const b = hote.querySelector('[data-ch-schema]');
      if (b) {
        // Rien à réduire : le bouton ne se montre pas (un réglage qui ne joue pas reste caché).
        const cache = !e.deborde && !this.schemaTout, mot = this.schemaTout ? 'Taille lisible' : 'Tout voir';
        if (b.hidden !== cache) b.hidden = cache;
        if (b.textContent !== mot) b.textContent = mot;
        b.setAttribute('aria-pressed', String(!!this.schemaTout));
        b.title = this.schemaTout ? 'Revenir à la taille où le schéma se lit (textes de 12 px au moins)' : 'Réduire le schéma pour le voir en entier';
      }
    }

    /** Une étape vient d'être choisie : l'en-tête de son tableau vient au milieu de la colonne, sous le diagramme. */
    montrerEtape() {
      const t = root.document.querySelector('#mu-flux .ch-etape-tete');
      if (t && t.scrollIntoView) t.scrollIntoView({ block: 'center' });
    }

    /** La fiche défile dans sa colonne : redessinée, elle reste où elle était ; un autre chemin s'ouvre en haut. */
    poserChemins(box, html) {
      const avant = box.querySelector('.ch-fiche');
      const garde = avant ? { cle: avant.dataset.chCle, haut: avant.scrollTop } : null;
      this.poser(box, html);
      const apres = box.querySelector('.ch-fiche');
      if (!(garde && apres && apres !== avant && apres.dataset.chCle === garde.cle)) return;
      apres.scrollTop = garde.haut;
    }

    ficheChemin(x, classes) {
      const st = this.etat, p = x.p, dedans = P.servicesDuParcours(p), sel = this.fluxSel;
      const cabs = P.CABINES.filter(c => (st.parcoursCabine || {})[c] === p.id);
      // Un fournisseur n'est pas une étape qu'on ajoute : il entre dans un chemin avec ses clients (évolution 24 a).
      const hors = this.a.services().filter(s => !dedans.includes(s.id) && !this.estFournisseur(s.id));
      const tete = `<div class="mu-tete ch-tete">
        <span class="mu-tete-ico mu-tete-flux" aria-hidden="true">${pic('fleche')}</span>
        <label class="mu-nom">Nom du chemin<input data-mu-flux-nom="${esc(p.id)}" maxlength="76" value="${esc(p.nom)}"></label>
        <span class="ch-compte">${esc(compte(x))}${x.genre === 'variante' ? ' · variante' : x.genre === 'apart' ? ' · chemin à part' : ''}</span>
        <span class="mu-tete-fin"></span>
        <button class="btn btn-sm" type="button" data-mu-flux-action="dupliquer">Dupliquer</button>
        <button class="btn btn-sm svc-danger" type="button" data-mu-flux-action="supprimer"${cabs.length ? ' disabled title="C’est le chemin d’une classe : donnez d’abord un autre chemin à la classe"' : ''}>Supprimer</button>
        ${this.ligneFournisseurs(p)}
      </div>`;
      // Ajouter un service et Réorganiser flottent sur le diagramme, comme avant.
      this.outilsFlux = `<label class="gr-outil-choix">Ajouter une étape <select data-mu-flux-ajout><option value="">choisir…</option>${hors.map(s => `<option value="${esc(s.id)}">${esc(s.nom)}</option>`).join('')}</select></label>
          <button class="btn btn-sm" type="button" data-mu-flux-action="reorganiser" title="Ranger les étapes d’elles-mêmes, de l’amont vers l’aval">Réorganiser</button>
          <button class="btn btn-sm" type="button" data-ch-schema aria-pressed="false" hidden title="Réduire le schéma pour le voir en entier">Tout voir</button>`;
      // Les deux phrases qui disaient le geste sous le schéma sont derrière le « ? » de la page (PROMPT 45c e).
      const choisi = !sel ? ''
        : sel.type === 'lien' && this.estFournisseur(sel.id.split('>')[0]) ? `<p class="ch-lien ch-lien-fournisseur"><b>${esc(this.nom(sel.id.split('>')[0]))} → ${esc(this.nom(sel.id.split('>')[1]))}</b>
          <span class="mini-note">${esc(this.nom(sel.id.split('>')[0]))} est un fournisseur : il se règle dans la fiche de chaque commande.</span>
          ${this.lienVersLaFiche(x.p, 'btn btn-sm', { fournisseur: sel.id.split('>')[0], service: sel.id.split('>')[1] })}</p>`
        : sel.type === 'lien' ? `<p class="ch-lien"><b>${esc(this.nom(sel.id.split('>')[0]))} → ${esc(this.nom(sel.id.split('>')[1]))}</b>
          <button class="btn btn-sm svc-danger" type="button" data-mu-flux-action="retirer-lien" data-lien="${esc(sel.id)}">Retirer ce lien</button></p>`
        : this.tableEtape(x, sel.id);
      // Trois vues (PROMPT 45c e ; « Qui le suit » et « Commandes exclues et ajoutées » se dépliaient sous le schéma) : la
      // vue choisie seule est dans la page, elle vaut pour la visite.
      const on = this.vueChoisie(), A = root.OrlyFichesAide;
      const corps = on === 'suivi' ? this.quiSuitVue(x, classes)
        : on === 'retirees' ? this.exclues(classes)
        : `<div class="pc-graphe mu-graphe ch-graphe" data-mu-graphe></div>${choisi}`
          + `<p class="ch-resultats"><button type="button" class="lien-discret" data-page="at-repas" data-lieu="etapes">Suivre ces commandes dans les résultats →</button></p>`;
      return tete + A.barre(VUES, on, 'data-ch-onglet', 'Ce que montre la fiche du chemin')
        + `<div class="ch-onglet-corps" data-ch-corps="${on}" aria-label="${esc(NOM_VUE[on])}">${corps}</div>`;
    }

    /**
     * « Qui le suit » (PROMPT 45c e) : les classes qui le suivent, les exceptions, « Une autre commande suit ce chemin »
     * (unite.js), puis le chemin de chaque commande, en un tableau : Commande, Son chemin, Pourquoi. Une variante se fait
     * dessous. Un chemin à part : sa commande, au même tableau.
     */
    quiSuitVue(x, classes) {
      if (x.genre === 'apart') return this.quiSuitApart(x);
      return this.sansVoir(this.quiSuit(x.p, classes)) + this.cheminDeChacune(x) + this.variante(x);
    }

    /** « Qui le suit », sans la liste « voir le chemin d'une de ses commandes » : ses équipes sont dans le tableau de l'étape. */
    sansVoir(html) {
      const t = root.document.createElement('template'); t.innerHTML = html;
      for (const s of t.content.querySelectorAll('[data-mu-flux-chemin]')) (s.closest('label') || s).remove();
      return t.innerHTML;
    }

    /** Un chemin à part : la commande qui le suit, au tableau de « Qui le suit » (« son chemin à elle »). */
    quiSuitApart(x) {
      if (!x.commandes.length) return '<p class="mini-note">Aucune commande ne suit ce chemin : rattachez-en une depuis un autre chemin, ou supprimez-le.</p>';
      return '<p class="mini-note">Une autre commande qui le choisit en fait un chemin partagé.</p>' + this.cheminDeChacune(x);
    }

    /**
     * Le chemin de chaque commande (PROMPT 45c e ; avant, une grille de listes) : un tableau — la commande ; son chemin, à
     * choisir dans la liste de tous les chemins de l'unité (le même choix qu'avant) ; pourquoi elle le suit.
     */
    cheminDeChacune(x) {
      if (!x.commandes.length) return '';
      const st = this.etat, nomCab = c => (P.NOM_CABINE || {})[c] || c;
      const pourquoi = c => x.genre === 'apart' ? 'son chemin à elle'
        : (st.parcoursClasse || {})[c.id] === x.p.id ? (x.genre === 'variante' ? 'sa variante' : 'une exception : choisi pour elle')
          : 'sa classe (' + nomCab(c.cabine) + ') le suit';
      return `<p class="mu-sous-titre">Ses commandes <small>chacune peut suivre un autre chemin</small></p>
        <div class="table-scroll"><table class="svc-table ch-table ch-chacune"><caption class="sr-only">Le chemin de chaque commande, et pourquoi elle le suit</caption>
        <thead><tr><th scope="col">Commande</th><th scope="col">Son chemin</th><th scope="col">Pourquoi</th></tr></thead>
        <tbody>${x.commandes.map(c => `<tr data-ch-cmd="${esc(c.id)}"${c.id === this.cheminCmd ? ' class="ch-vise"' : ''}>
          <th scope="row"><span class="puce-classe" data-cab="${esc(c.cabine)}"></span>${esc(P.libelleClasse(c.id))}</th>
          <td>${PC.selectChemin(st, c, 'data-mu-cmd-chemin')}</td><td>${esc(pourquoi(c))}</td></tr>`).join('')}</tbody></table></div>`;
    }

    /** Donner à une commande sa variante de ce chemin : une copie, qu'elle est seule à suivre. */
    variante(x) {
      if (x.genre === 'apart' || x.commandes.length < 2) return '';
      return `<label class="mu-flux-ajout-cmd ch-variante">Une commande s’en écarte : lui faire sa variante de ce chemin
        <select data-ch-variante><option value="">choisir…</option>${x.commandes.map(c => `<option value="${esc(c.id)}">${esc(P.libelleClasse(c.id))}</option>`).join('')}</select></label>`;
    }

    /** Le temps par vol d'une commande dans un service : lu ici, réglé dans la fiche du service. */
    tempsParVol(service, c) {
      const rg = this.a.rg ? this.a.rg() : null;
      const m = c.categorie ? P.minutesParVol(null, c) : rg && rg.baremeComplet ? P.minutesParVol(rg.baremeComplet()[service], c) : null;
      return Number.isFinite(m) ? P.heuresFr(m) + ' h' : null;
    }

    /**
     * Le tableau d'une étape : chaque commande du chemin, l'équipe qui la prépare ici, son temps par vol. L'équipe se
     * choisit ici ; son nom mène à sa fiche, dans « Services et équipes ». Une commande sans équipe est « à corriger ».
     * Un service à une équipe par compagnie (l'armement) a une ligne par compagnie.
     */
    tableEtape(x, s) {
      const st = this.etat, nom = this.nom(s), propres = this.at.classesDe(s);
      const cies = new Set(x.commandes.map(c => c.cie));
      const lignes = propres ? propres.filter(c => cies.has(c.cie)) : x.commandes;
      const lib = c => (c.categorie ? c.cie + ' · ' + (c.nom || nom) : P.libelleClasse(c.id));
      const fiche = a => `<button type="button" class="lien-discret ch-equipe" data-ch-fiche="${esc(a.id)}" title="Régler cette équipe : L’unité › Services et équipes">${esc(a.nom)} →</button>`;
      // Un service sans aucune équipe, qui sert toutes les commandes (handling, mise à disposition, plonge) : « + » crée
      // l'équipe du service, pas celle d'une commande (voir choisirEquipe).
      const partage = !st.ateliers.some(a => a.service === s) && (PC.natureService(st, s, nom) === 'handling' || PC.estDispo(st, s) || s === 'plonge');
      let manque = 0;
      const rangs = lignes.map(c => {
        const l = ligneEtape(st, s, c.id), a = l.equipe, t = this.tempsParVol(s, c);
        const choix = `<select data-ch-equipe="${esc(c.id)}" data-service="${esc(s)}" aria-label="Équipe de ${esc(lib(c))} à l’étape ${esc(nom)}">
            <option value=""${l.genre === 'equipe' ? '' : ' selected'}>— aucune —</option>
            ${l.choix.map(e => `<option value="${esc(e.id)}"${a && a.id === e.id && l.genre === 'equipe' ? ' selected' : ''}>${esc(e.nom)}</option>`).join('')}
            <option value="+">${partage ? '+ Créer l’équipe de ' + esc(nom) + ' : elle sert toutes les commandes' : '+ Nouvelle équipe « ' + esc(nom + ' ' + PC.etiquette(c.id)) + ' »'}</option></select>`;
        let equipe;
        if (l.genre === 'equipe') equipe = choix + fiche(a);
        else if (l.genre === 'chaine') equipe = `${fiche(a)}<span class="mini-note">${pic('chaine', 'ico-texte')} à la chaîne, depuis ${esc(this.nom(a.service))}</span>`;
        else if (l.genre === 'commune') equipe = `${fiche(a)}<span class="mini-note">${esc(COMMUNE[a.type] || 'elle sert toutes les commandes')}</span>`;
        else { manque++; equipe = `${choix}<span class="ch-a-corriger">à corriger</span>`; }
        return `<tr data-ch-cmd="${esc(c.id)}" class="${l.genre === 'aucune' ? 'ch-manque' : ''}${c.id === this.cheminCmd ? ' ch-vise' : ''}">
          <th scope="row">${c.cabine ? `<span class="puce-classe" data-cab="${esc(c.cabine)}"></span>` : ''}${esc(lib(c))}</th>
          <td><div class="ch-eq">${equipe}</div></td>
          <td class="num">${t ? esc(t) : '<span class="mini-note">—</span>'}</td></tr>`;
      }).join('');
      return `<section class="ch-etape" data-ch-etape="${esc(s)}" aria-label="L’étape ${esc(nom)}">
        <p class="ch-etape-tete"><b>${this.estFournisseur(s) ? 'Fournisseur' : 'Étape'} : ${esc(nom)}</b>
          <span class="mini-note">${manque ? `<b class="ch-a-corriger">${pl(manque, 'commande')} sans équipe ici</b>` : lignes.length ? 'chaque commande a son équipe' : 'aucune commande ne suit ce chemin'}</span>
          <span class="mu-tete-fin"></span>
          ${this.estFournisseur(s) ? '' : `<button type="button" class="btn btn-sm" data-ch-relier="${esc(s)}" title="Puis choisissez l’étape qui reçoit : d’un clic, ou au clavier (Entrée)">Relier à…</button>`}
          <button type="button" class="lien-discret" data-ch-temps="${esc(s)}" title="Les temps par vol se règlent dans la fiche du service">Ses temps par vol →</button>
          <button type="button" class="lien-discret" data-mu-ouvrir-svc="${esc(s)}">Ses équipes →</button>
          ${this.estFournisseur(s) ? this.lienVersLaFiche(x.p, 'btn btn-sm', { fournisseur: s })
            : `<button class="btn btn-sm svc-danger" type="button" data-mu-flux-action="retirer-service" data-service="${esc(s)}">Retirer du chemin</button>`}</p>
        ${lignes.length ? `<div class="table-scroll"><table class="svc-table ch-table"><caption class="sr-only">L’étape ${esc(nom)} : qui prépare chaque commande</caption>
          <thead><tr><th scope="col">${propres ? 'Compagnie' : 'Commande'}</th><th scope="col">Équipe à cette étape</th><th scope="col">Temps par vol</th></tr></thead>
          <tbody>${rangs}</tbody></table></div>` : ''}
      </section>`;
    }

    /**
     * Les commandes qu'on ajoute au programme, et celles qu'on en retire : elles se règlent ici. Les retirées sont une
     * liste plate (RETOUCHE 45c.1 a ; avant, une suite de pastilles) : une rangée par commande, et son geste au bout.
     */
    exclues(classes) {
      const retirees = this.at.retirees || [];
      const liste = retirees.length ? `<p class="mu-sous-titre">Retirées du programme</p><ul class="ch-retirees">${retirees.map(c =>
        `<li><span><span class="puce-classe" data-cab="${esc(c.cabine)}"></span>${esc(P.libelleClasse(c.id))}</span>
          <button type="button" class="btn btn-sm" data-at-action="classe-retablir" data-classe="${esc(c.id)}">La remettre au programme</button></li>`).join('')}</ul>`
        : '<p class="mini-note">Aucune commande n’est retirée du programme.</p>';
      const retirer = classes.length ? `<label class="mu-flux-ajout-cmd">Retirer une commande du programme
        <select data-ch-exclure><option value="">choisir…</option>${classes.map(c => `<option value="${esc(c.id)}">${esc(P.libelleClasse(c.id))}</option>`).join('')}</select></label>` : '';
      return `<div class="ch-ajoutees">${this.at.formAjout ? this.at.formAjout('chemins') : ''}</div>${liste}${retirer}`;
    }

    /** Les commandes sans chemin : chacune choisit le sien ; à défaut, les liens entre services les guident. */
    ficheSansChemin(sans) {
      const st = this.etat;
      return `<h2 class="se-titre">${pl(sans.length, 'commande')} sans chemin</h2>
        <p class="mini-note">Sans chemin, une commande suit les liens entre services. Donnez-lui un chemin : celui de sa classe (cochez la classe dans « Qui le suit », sur le chemin), ou un autre, ici.</p>
        <table class="svc-table ch-table ch-sans-table"><thead><tr><th scope="col">Commande</th><th scope="col">Chemin suivi</th></tr></thead><tbody>
        ${sans.map(c => `<tr data-ch-cmd="${esc(c.id)}"><th scope="row"><span class="puce-classe" data-cab="${esc(c.cabine)}"></span>${esc(P.libelleClasse(c.id))}</th>
          <td>${PC.selectChemin(st, c, 'data-mu-cmd-chemin')}</td></tr>`).join('')}</tbody></table>
        <p class="ch-liens"><button type="button" class="btn btn-sm" data-page="u-liens">Ouvrir les liens entre services →</button>
          <span class="mini-note">ils ne servent qu’à ces commandes</span></p>`;
    }

    /* ---- l'éditeur : un seul diagramme, pour tout chemin de l'unité --------------------------------------------- */

    grapheFlux() {
      if (this.graphe || !root.OrlyGraphe) return this.graphe;
      const u = this, chemin = () => u.cheminChoisi();
      const commandes = () => { const x = chemins(u.etat, u.at.classes, u.optionsFournisseurs()).find(y => y.p.id === u.fluxChoisi); return x ? x.commandes : []; };
      this.graphe = new root.OrlyGraphe.Diagramme({
        hote: () => root.document.querySelector('#mu-flux [data-mu-graphe]'),
        get cle() { return 'flux:' + (u.fluxChoisi || ''); },
        titre: 'Le chemin : un rectangle par étape, une flèche par livraison',
        noeuds: () => {
          const t = chemin(); if (!t) return [];
          const cmds = commandes(), ico = s => (I() ? I().icoService(s, u.nom(s)) : 'service');
          // Évolution 24 (b) : sans l'interrupteur, le schéma ne dessine pas les fournisseurs.
          const dessines = u.fournisseursMontres ? P.servicesDuParcours(t) : u.partsDuChemin(t).etapes;
          return dessines.map(s => {
            const eq = u.etat.ateliers.filter(a => a.service === s), fab = eq.filter(fabrique);
            const propres = u.at.classesDe(s);
            if (propres) {
              const faites = new Set(fab.flatMap(a => a.lots.flat())), n = propres.filter(c => faites.has(c.id)).length;
              return { id: s, nom: u.nom(s), ico: ico(s), sous: n + '/' + pl(propres.length, 'compagnie'), ton: n < propres.length ? 'neutre' : 'ok' };
            }
            const prep = fab.length ? cmds.filter(c => ligneEtape(u.etat, s, c.id).genre !== 'aucune').length : null;
            // Une équipe d'appui seule ne prépare aucune commande : l'étape n'a pas d'équipe qui prépare.
            const sert = eq.find(sertTout);
            const sous = !eq.length ? 'aucune équipe' : fab.length ? prep + '/' + cmds.length + ' préparées' : !sert ? 'aucune équipe ne prépare' : sert.type === 'dispo' ? 'mise à disposition' : sert.type === 'lavage' ? 'plonge' : 'par vol';
            return { id: s, nom: u.nom(s), ico: ico(s), sous, ton: !eq.length || (fab.length ? prep < cmds.length : !sert) ? 'neutre' : 'ok' };
          });
        },
        groupes: () => {
          const t = chemin(); if (!t) return [];
          const cmds = commandes().map(c => c.id);
          return PC.chaines(u.etat, t, cmds).map(g => ({ id: g.id, ids: [g.avant, g.service],
            etiquettes: { [g.avant]: 'à la chaîne → ' + u.nom(g.service), [g.service]: '+ ' + u.nom(g.avant) + ' à la chaîne · ' + g.commandes.length + '/' + cmds.length },
            titre: g.equipes.map(a => '« ' + a.nom + ' »').join(', ') + ' : ' + u.nom(g.avant) + ' + ' + u.nom(g.service) + ' d’un bloc, pour '
              + g.commandes.map(c => PC.etiquette(c)).join(', ') + '.' }));
        },
        liens: () => {
          const t = chemin(); if (!t) return [];
          // Ni leurs liens ; dessinés à la demande, ils se lisent (en pointillé) et ne se modifient pas ici.
          const fs = new Set(u.partsDuChemin(t).fournisseurs);
          return P.arcsDuParcours(t).filter(a => u.fournisseursMontres || !fs.has(a.from)).map(a => ({ id: a.from + '>' + a.to, de: a.from, vers: a.to,
            ...(fs.has(a.from) ? { pointille: true, titre: u.nom(a.to) + ' se fournit chez ' + u.nom(a.from) + ' (réglé dans la fiche de chaque commande)' } : { titre: u.nom(a.from) + ' livre ' + u.nom(a.to) }) }));
        },
        relier: (de, vers) => {
          const t = chemin(); if (!t) return 'Aucun chemin choisi.';
          // Un lien de fournisseur ne se dessine pas chemin par chemin : il se règle dans la fiche d'une commande (évolution
          // 33 ; avant, le tableau « Qui se fournit où ») ; le geste y mène.
          if (u.estFournisseur(de)) { const cmd = u.commandeDuChemin(t); setTimeout(() => u.ouvrirFicheCommande(cmd, { fournisseur: de, service: vers }), 0); return u.nom(de) + ' est un fournisseur : il se règle dans la fiche de chaque commande.'; }
          if (P.arcsDuParcours(t).some(a => a.from === de && a.to === vers)) return u.nom(de) + ' livre déjà ' + u.nom(vers) + '.';
          if (PC.creeBoucle(t, de, vers)) return 'Impossible : ' + u.nom(vers) + ' livre déjà ' + u.nom(de) + ' (directement ou par d’autres services).';
          // Un fournisseur qui reçoit d'un autre service n'en est plus un : la page le dit.
          const devient = u.estFournisseur(vers) ? ' ' + u.nom(vers) + ' reçoit maintenant d’un autre service : ce n’est plus un fournisseur, mais une étape comme les autres.' : '';
          u.changerFlux(y => { y.liens.push({ de, vers }); }, u.nom(de) + ' livre maintenant ' + u.nom(vers) + ', dans « ' + t.nom + ' ».' + devient);
          return '';
        },
        retirerLien: id => { const [de, vers] = id.split('>'); if (u.estFournisseur(de)) { const cmd = u.commandeDuChemin(chemin()); return void setTimeout(() => u.ouvrirFicheCommande(cmd, { fournisseur: de, service: vers }), 0); } u.changerFlux(y => { y.liens = y.liens.filter(l => !(l.de === de && l.vers === vers)); }, 'Lien retiré.'); },
        choisir: sel => { u.fluxSel = sel; u.cheminCmd = null; u.rendreFlux(); u.montrerEtape(); },
        outils: () => u.outilsFlux || '',
        message: (t, o) => PC.annoncer(t, o)
      });
      return this.graphe;
    }

    /* ---- les gestes ---------------------------------------------------------------------------------------------
     * Ceux d'un chemin suivi par des classes sont ceux de unite.js (`lierFlux`), inchangés. Un chemin à part — celui
     * d'une seule commande, que réglait « Chemin d'une commande » — n'en est pas un pour unite.js : ses gestes sont ici. */

    /** Choisir l'équipe d'une commande à une étape : aucune, une équipe du service (à la suite), ou une nouvelle. */
    choisirEquipe(service, cmd, v) {
      // Un service à une équipe par compagnie range ses propres commandes (une par compagnie), pas celles des repas.
      const classes = this.at.classesDe(service) || this.at.classes, lib = PC.etiquette(cmd), nom = this.nom(service);
      if (!v) return this.at.changer(() => { PC.affecter(this.at.state, service, [cmd], null, classes); }, lib + ' n’a plus d’équipe à l’étape ' + nom + ' : l’étape sera sautée.');
      // Un service encore sans équipe : la première naît d'après ce qu'il est, comme quand « Chemin d'une commande »
      // ajoutait l'étape — un handling ou une mise à disposition, partagés ; une plonge ; un robot ; sinon l'équipe de la commande.
      const p = this.cheminChoisi();
      if (v === '+' && p && !this.at.state.ateliers.some(a => a.service === service)) return this.at.changer(() => {
        PC.donnerCases(this.at.state, cmd, p, [service], s => this.nom(s), classes);
      }, 'Équipe créée à l’étape ' + nom + ' : réglez son heure et ses personnes dans sa fiche (son nom y mène).');
      if (v === '+') return this.at.changer(() => {
        const st = this.at.state, cree = PC.nouvelleEquipe(st, service, nom, [], classes);
        cree.nom = PC.nomLibre(st, nom + ' ' + lib);
        PC.affecter(st, service, [cmd], cree.id, classes);
      }, 'Équipe créée pour ' + lib + ' : réglez son heure et ses personnes dans sa fiche (son nom y mène).');
      const a = (this.etat.ateliers || []).find(e => e.id === v);
      return this.at.changer(() => { PC.affecter(this.at.state, service, [cmd], v, classes); },
        lib + ' rejoint l’équipe « ' + (a ? a.nom : '') + ' », à la suite de ses commandes.');
    }

    actionApart(quoi, p) {
      const st = this.at.state;
      if (quoi === 'dupliquer') {
        let n;
        this.at.changer(() => { n = PC.nouveauType(st, p.nom + ' (copie)', p); }, 'Chemin dupliqué : donnez-lui ses commandes.');
        this.fluxChoisi = n.id; return this.rendreFlux();
      }
      if (quoi === 'supprimer') {
        const cmd = PC.commandeDu(st, p.id), dedans = new Set(P.servicesDuParcours(p));
        this.at.changer(() => {
          // Les équipes qui ne préparaient que cette commande partent avec son chemin ; une équipe partagée reste.
          if (cmd) st.ateliers = st.ateliers.filter(a => !(fabrique(a) && dedans.has(a.service) && a.lots.length && a.lots.every(l => l.every(id => id === cmd))));
          st.parcours = st.parcours.filter(y => y.id !== p.id);
          for (const c of Object.keys(st.parcoursCabine || {})) if (st.parcoursCabine[c] === p.id) delete st.parcoursCabine[c];
          for (const c of Object.keys(st.parcoursClasse || {})) if (st.parcoursClasse[c] === p.id) delete st.parcoursClasse[c];
        }, 'Chemin « ' + p.nom + ' » supprimé' + (cmd ? ' : ' + PC.etiquette(cmd) + ' suit de nouveau le chemin de sa classe.' : '.'));
        this.fluxChoisi = null; return this.rendreFlux();
      }
    }

    lierChemins() {
      const d = root.document, dans = el => el && el.closest && el.closest('#mu-flux');
      // Le schéma se redessine aussi de lui-même (une étape déplacée, « En ligne / En étapes ») : à chaque dessin, il
      // reprend sa taille lisible. Et quand la fenêtre change de taille : « Tout voir » se propose ou non.
      const page = d.getElementById('mu-flux');
      if (page && typeof root.MutationObserver === 'function') {
        let prevu = 0;
        new root.MutationObserver(() => { if (!prevu) prevu = root.requestAnimationFrame(() => { prevu = 0; this.ajusterSchema(); }); })
          .observe(page, { subtree: true, attributes: true, attributeFilter: ['viewBox'] });
      }
      root.addEventListener('resize', () => this.ajusterSchema());
      // Choisir un chemin referme le panneau ouvert à sa place (les commandes sans chemin) : avant que
      // unite.js ne choisisse le chemin et ne redessine la page (il écoute le même clic, à la remontée).
      d.addEventListener('click', e => {
        if (!dans(e.target) || !e.target.closest('[data-mu-flux-choisir]')) return;
        this.cheminPanneau = null; this.cheminCmd = null; if (this.graphe) this.graphe.selection = null;
      }, true);
      d.addEventListener('click', e => {
        if (!dans(e.target)) return;
        // Un lien de la page (<a href="#">) ne touche pas à l'adresse : son geste est le sien (PROMPT 45c e).
        if (e.target.closest('a[href="#"]')) e.preventDefault();
        const p = this.cheminChoisi();
        const c = e.target.closest('[data-mu-flux-choisir]');
        // unite.js a choisi le chemin et redessiné, avant ce geste-ci : le panneau des commandes sans chemin se referme.
        if (c) { this.cheminPanneau = null; this.cheminCmd = null; if (this.graphe) this.graphe.selection = null; return this.rendreFlux(); }
        const pan = e.target.closest('[data-ch-panneau]');
        if (pan) { this.cheminPanneau = pan.dataset.chPanneau; return this.rendreFlux(); }
        // « ← Revenir aux chemins », depuis « Ajouter un chemin » (PROMPT 45c e).
        if (e.target.closest('[data-ch-retour]')) { this.cheminPanneau = null; return this.rendreFlux(); }
        // Une vue de la fiche (PROMPT 45c e) : « Schéma », « Qui le suit », « Commandes retirées ». Le clavier reste sur elle.
        const vue = e.target.closest('[data-ch-onglet]');
        if (vue) {
          this.cheminVue = vue.dataset.chOnglet; this.rendreFlux();
          const b = root.document.querySelector(`#mu-flux [data-ch-onglet="${CSS.escape(this.cheminVue)}"]`); if (b) b.focus({ preventScroll: true });
          return;
        }
        // Les fournisseurs (évolution 33) : la fiche d'une commande, où ils se règlent ; l'interrupteur du schéma.
        const fo = e.target.closest('[data-fo-ouvrir]');
        if (fo) return this.ouvrirFicheCommande(fo.dataset.foCommande || this.commandeDuChemin(p), { fournisseur: fo.dataset.foFournisseur, service: fo.dataset.foService });
        if (e.target.closest('[data-ch-fournisseurs]')) return this.montrerFournisseurs(!this.fournisseursMontres);
        // « Tout voir » / « Taille lisible » : l'échelle du schéma (évolution 23 c).
        const sc = e.target.closest('[data-ch-schema]');
        if (sc) { this.schemaTout = !this.schemaTout; this.ajusterSchema(); if (this.schemaTout) { const c = sc.closest('.gr-boite'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); } return; }
        const f = e.target.closest('[data-ch-fiche]');
        if (f) return void this.ouvrirEquipe(f.dataset.chFiche);
        const t = e.target.closest('[data-ch-temps]');
        if (t) { this.ouvrir(t.dataset.chTemps); return this.allerA('temps'); }
        // « Relier à… » : le geste du « + » de l'étape, sans la souris — l'étape choisie ensuite reçoit le lien.
        const rl = e.target.closest('[data-ch-relier]');
        if (rl && this.graphe) return void this.graphe.relierDepuis(rl.dataset.chRelier);
        const a = e.target.closest('[data-mu-flux-action]');
        if (a && p && !p.type) return this.actionApart(a.dataset.muFluxAction, p);
      });
      d.addEventListener('change', e => {
        const el = e.target; if (!dans(el)) return;
        const st = this.at.state, p = this.cheminChoisi();
        if (el.dataset.chEquipe !== undefined) { const v = el.value, s = el.dataset.service, cmd = el.dataset.chEquipe; return void setTimeout(() => this.choisirEquipe(s, cmd, v), 0); }
        if (el.dataset.chVariante !== undefined && el.value && p) {
          const cmd = el.value; let v;
          this.at.changer(() => { v = PC.nouveauType(st, p.nom + ' · ' + PC.etiquette(cmd), p); PC.assignerType(st, cmd, v.id); },
            PC.etiquette(cmd) + ' a sa variante de « ' + p.nom + ' » : modifiez-la, elle ne touche qu’elle.');
          if (v) { this.fluxChoisi = v.id; this.fluxSel = null; this.rendreFlux(); }
          return;
        }
        if (el.dataset.chExclure !== undefined && el.value) return void this.at.supprimerClasse(el.value);
        if (!p || p.type) return;
        // Un chemin à part : son nom, une étape de plus.
        if (el.dataset.muFluxNom) {
          const v = el.value.trim(), garde = el.defaultValue;
          const refus = !v ? 'Un chemin a besoin d’un nom : il garde « ' + garde + ' ».'
            : st.parcours.some(y => y.id !== p.id && String(y.nom).trim().toUpperCase() === v.toUpperCase()) ? '« ' + v + ' » est déjà le nom d’un autre chemin.' : '';
          if (refus) { el.value = garde; this.rendreFlux(); return void this.refuserAuChamp(el, refus); }
          return void this.changerFlux(y => { y.nom = v.slice(0, 76); }, 'Chemin renommé.');
        }
        if (el.dataset.muFluxAjout !== undefined && el.value) {
          const s = el.value, o = this.options();
          return void this.changerFlux(y => { PC.insererService(st, y, s, o); }, this.nom(s) + ' entre dans « ' + p.nom + ' », à sa place ; ajustez les flèches si besoin.');
        }
      });
      // « Créer » (PROMPT 45c e) : unite.js crée le chemin et le choisit ; la fiche du nouveau chemin vient à la place des
      // champs. (À la descente : avant que unite.js ne redessine la page.)
      d.addEventListener('submit', e => { if (dans(e.target) && e.target.closest('[data-mu-flux-nouveau]')) this.cheminPanneau = null; }, true);
      // La vue choisie vaut pour la visite : quitter la page, et l'on revient sur « Schéma ».
      if (typeof root.MutationObserver === 'function') new root.MutationObserver(r => {
        if (r.some(x => x.oldValue === 'mu-flux' && d.body.dataset.sous !== 'mu-flux')) this.cheminVue = 'schema';
      }).observe(d.body, { attributes: true, attributeOldValue: true, attributeFilter: ['data-sous'] });
    }
  }

  root.OrlyCheminsPage = { ...api, PageChemins };
})(typeof window !== 'undefined' ? window : globalThis);
