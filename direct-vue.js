/* ==========================================================================
 *  LA VUE EN DIRECT, EN RELIEF (évolution 16 b, v1)
 *  ------------------------------------------------------------------------
 *  La scène générée (moteur/site.js, direct-scene.js) se dessine dans un
 *  canvas 2D (direct-dessin.js), vue par une caméra qu'on déplace
 *  (direct-camera.js) :
 *    — glisser déplace ; Maj + glisser, ou le bouton droit, tourne et
 *      incline ; la molette zoome ; au doigt, un doigt déplace, deux doigts
 *      zooment et tournent ;
 *    — au clavier : les flèches ou ZQSD déplacent, A et E tournent, + et −
 *      zooment, 0 montre tout ;
 *    — à l'écran : tourner à gauche, à droite, incliner, −, +, « Cadrer » (le
 *      service choisi), « Tout voir ».
 *  À l'ouverture et sur « Tout voir », la caméra revient à l'angle de la
 *  maquette — devant un site que l'utilisateur a disposé, à la même
 *  inclinaison, le cap à peine tourné : ses colonnes de gauche à droite, ses
 *  rangées du bas en bas de l'écran (correction 21 b, évolution 21 f) — et
 *  cadre le bâtiment et les avions présents à cette heure — pas
 *  l'aire vide (évolution 19, retouche) — dans la zone visible, à la marge du
 *  cadrage près : toute la toile ; pour un site disposé, sa partie libre, hors
 *  de la barre de la caméra et de la légende dépliée (évolution 21 f). Tant
 *  qu'on n'a ni déplacé ni zoomé, ce cadre y tient encore
 *  à tout angle, et il suit les avions : un avion qui arrive hors du cadre
 *  l'élargit, le dernier parti le resserre. Avec « réduire les animations », la caméra change d'angle d'un coup.
 *
 *  Ce module ne calcule rien de la journée : la page lui donne le site, la
 *  journée lue et l'heure rejouée (`lire`), il dessine.
 *
 *  Évolution 40 (PROMPT 52, règle 18 de la charte) : le site repose sur un
 *  socle ; le sol des zones porte un liseré et des dalles ; chaque boîte porte
 *  une ombre au sol ; les objets portent leurs détails de métier
 *  (direct-dessin.js) ; des bulles disent l'état des personnes sans travail et
 *  en pause, posées avec les étiquettes. De loin (sous `ZOOM_DETAILS` pixels
 *  par mètre), les tables et les rayonnages redeviennent des boîtes, et les
 *  dalles, les coiffes et les marques des chariots ne se dessinent pas ; les
 *  ombres restent. RETOUCHE 52.1 : le seuil des détails passe de 14 à 10
 *  pixels par mètre. RETOUCHE 52.2 : un chariot d'inox porte la couleur de sa
 *  compagnie (`tonDuChariot`) — de près, une pastille carrée sur une face
 *  vue ; de loin, quand elle ferait moins de `PASTILLE_MIN` pixels, ou dans
 *  une file serrée, où le voisin la cache, son dessus ; un chariot
 *  d'équipement garde de près son bandeau.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const C = () => root.OrlyDirectCamera, D = () => root.OrlyDirectScene, G = () => root.OrlyDirectDessin, E = () => root.OrlyDirectEtat, LIRE = () => root.OrlyDirectLire;

  /**
   * Les bandes de la toile gardées libres : aucune — la scène d'abord. Le site cadré remplit la toile, à la marge du
   * cadrage près (direct-camera.js, `margeDe`) ; les commandes de la caméra se posent dans un coin, par-dessus. Un site
   * que l'utilisateur a disposé se cadre, lui, dans la partie libre de la toile (évolution 21 f) : ses bandes se
   * mesurent à chaque cadrage entier — l'ouverture, « Tout voir », une toile qui change de taille.
   */
  const BANDES = { haut: 0, bas: 0, gauche: 0, droite: 0 };
  /** La durée d'un changement d'angle animé (ms) ; un pas de déplacement au clavier (px) ; les degrés par pixel glissé. */
  const DUREE = 240, PAS_PX = 48, CAP_PAR_PX = 0.4, SITE_PAR_PX = 0.3;
  /** Le sol : le ton de chaque sorte de sol. */
  const TON_SOL = { site: 'sol', couloir: 'couloir', pause: 'pause', zone: 'zone', route: 'route', aire: 'sol' };
  /**
   * Les détails de métier se dessinent à partir de ce zoom (pixels par mètre) : en dessous, une table et un rayonnage
   * redeviennent des boîtes, et les dalles, les coiffes et les marques des chariots ne se dessinent pas (évolution 40).
   * 10 depuis la RETOUCHE 52.1 (14 avant) : une grande unité s'ouvre à « Tout voir » avec ses détails ; à ce zoom, les pieds
   * d'une table (7 cm) et les dalles (2 m) se lisent encore, aucun détail n'a de seuil à lui.
   */
  const ZOOM_DETAILS = 10;
  /** Le socle sous le sol du site, de la route et de l'aire (m) ; le liseré d'une zone, en dedans de son bord (m) ; le pas des dalles (m). */
  const SOCLE = 0.4, LISERE = 0.25, DALLE = 2, SOUS_LE_SOCLE = new Set(['site', 'route', 'aire']);
  /**
   * La marque d'un chariot selon sa sorte, de près : un bandeau en haut (équipement), en plus de la pastille de sa compagnie
   * (RETOUCHE 52.2 c : la couleur par sorte est écartée, le bleu des repas était celui du travail). Le retour sale n'en
   * porte pas, son corps entier est à sa couleur.
   */
  const MARQUES = { equipement: 'bandeau' };
  /**
   * La pastille de la compagnie d'un chariot se dessine sur une face vue quand elle y fait au moins `PASTILLE_MIN` pixels de
   * côté (de près) ; sur aucune (de loin), la couleur de la compagnie passe sur le dessus du chariot (RETOUCHE 52.2 c 3) —
   * de près aussi quand un voisin la cache, dans une file serrée (`pastillesCachees`, direct-dessin.js).
   */
  const PASTILLE_MIN = 3;
  /** Le nom d'un atelier s'écrit à partir de ce zoom (pixels par mètre) : en dessous, il ne se lirait pas. */
  const ZOOM_NOMS = 30;
  /** Ce qui s'anime pendant la lecture : la vague d'un tunnel qui lave (rad/s, rad/m), les plateaux d'une ligne robotisée (m/s, un tous les 0,9 m). */
  const VAGUE = { temps: 5, espace: 1.6 }, PLATEAUX = { vitesse: 0.6, pas: 0.9, taille: 0.5 };
  /** La teinte du sol d'une zone (son voile sur le sol ; RETOUCHE 52.2 : 25 et 26 %, pour que ses écarts sur le sol crème ne baissent pas) ; le contour du goulot du moment, qui pulse (px, rad/s) ; ce qui n'est pas du vol suivi pâlit. */
  const TEINTE = { avertissement: ['attente', 0.25], critique: ['critique', 0.26] }, POULS = { fin: 2, gros: 5, vitesse: 4.2, pause: 50 }, PALE = 0.2;
  /** Ce que dit la teinte d'une zone, en un mot dans son étiquette : jamais la couleur seule. */
  const MOT_DE_TEINTE = { avertissement: 'à surveiller', critique: 'coince' };
  /** La phrase du goulot, dans son étiquette, se replie en lignes d'au plus 40 caractères. */
  const PHRASE = 40;

  /**
   * Crée la vue dans `hote` (qui contient le canvas et les boutons). `a` : { lire, choisir, suivre, annuler, enLecture, dire } —
   * `lire()` rend { site, journee, t, selection, lu, suivi } (`lu` : la lecture de la journée, direct-lire.js ; `suivi` : le
   * vol suivi) ; `choisir(service)` choisit un service (un clic sur sa zone) ; `suivre(vol)` suit un vol (un clic sur un
   * chariot ou un avion) ; `annuler()` (Échap) ; `enLecture()` dit si la journée se rejoue (ce qui travaille s'anime) ;
   * `dire({ tranche })` reçoit ce que la légende doit dire (« un chariot = N repas »).
   */
  function creer(hote, a) {
    const toile = hote.querySelector('canvas'), ctx = toile.getContext('2d');
    const v = { cam: C().camera(), ajustee: true, cadre: [], site: null, decor: null, ilots: [], aire: null, places: null, tranche: null, circule: null, journee: null, etat: null, t: null, selection: null, lecture: false, pal: null, poses: [], personnes: [], noms: [], marques: [], extras: null,
      lu: null, suivi: null, tons: {}, goulot: null,
      stats: { images: 0, ms: 0, dernier: 0 } };
    let ecran = { w: 0, h: 0, ...BANDES }, image = 0, anim = null, boites = null, cleBoites = '', perime = true, ateliers = null, circuleDe = null, battement = 0, ombresFixes = null, ombresDuMoment = null, zonesDe = null;
    /** Le jeton de couleur de chaque compagnie, à cette image (`tonDuChariot`). */
    const rangs = new Map();
    const largeurs = new Map(), pointeurs = new Map();
    let geste = null;

    const immobile = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const visible = () => hote.offsetParent !== null && toile.clientWidth > 0 && toile.clientHeight > 0;
    /** Ce qu'on cadre : le bâtiment, et les avions présents au dernier cadrage (`v.cadre`, leurs places). */
    const boite = () => D().boiteCadree(v.site, v.cadre);
    /** Les places des avions présents à l'heure rejouée. */
    const presents = () => {
      const r = v.journee && v.journee.r;
      if (!r || !v.aire || !v.aire.places.length || !Number.isFinite(v.t)) return [];
      return E().volsA(r, v.t, v.places).map(x => v.aire.places[x.place % v.aire.places.length]);
    };
    const demander = () => { if (!image) image = root.requestAnimationFrame(dessiner); };

    /** La largeur d'un texte d'étiquette, mesurée une fois. */
    const mesure = (texte, gras) => {
      const k = (gras ? 'g' : 'n') + texte; let w = largeurs.get(k);
      if (w == null) { if (largeurs.size > 4000) largeurs.clear(); ctx.font = G().police(gras ? D().ETIQUETTE.titre : D().ETIQUETTE.ligne, gras); w = ctx.measureText(texte).width; largeurs.set(k, w); }
      return w;
    };

    /** La toile à la taille de sa place, nette sur un écran dense ; la scène cadrée s'y recadre. */
    function taille() {
      const r = root.devicePixelRatio || 1, w = toile.clientWidth, h = toile.clientHeight;
      if (toile.width !== Math.round(w * r) || toile.height !== Math.round(h * r)) { toile.width = Math.round(w * r); toile.height = Math.round(h * r); }
      if (w !== ecran.w || h !== ecran.h) {
        ecran = { ...ecran, w, h };
        if (v.ajustee && v.site) { const c = cadrerTout(anim ? anim.a : v.cam); anim = null; v.cam = c; }
      }
    }

    /* ---- la partie libre de la toile (évolution 21 f) ---------------------------- */

    /** Ce qui recouvre la toile, en pixels de la toile : la barre de la caméra, et la légende quand elle est dépliée. */
    function couvert() {
      const t = toile.getBoundingClientRect();
      const rect = el => {
        if (!el || el.hidden || el.offsetParent === null) return null;
        const q = el.getBoundingClientRect();
        return q.width > 0 && q.height > 0 ? { x0: q.left - t.left, y0: q.top - t.top, x1: q.right - t.left, y1: q.bottom - t.top } : null;
      };
      const coin = hote.querySelector('.direct-coin');
      return { barre: rect(hote.querySelector('.direct-cmd')), legende: coin && coin.open ? rect(coin) : null };
    }
    /** Pose les bandes gardées libres, sans rien déplacer à l'écran : la caméra (et un changement d'angle en cours) se lit avec elles. */
    function poserBandes(b) {
      if (b.haut === ecran.haut && b.bas === ecran.bas && b.gauche === ecran.gauche && b.droite === ecran.droite) return;
      if (ecran.w && ecran.h) {
        v.cam = C().sousAutresBandes(v.cam, ecran, b);
        if (anim) anim = { ...anim, de: C().sousAutresBandes(anim.de, ecran, b), a: C().sousAutresBandes(anim.a, ecran, b) };
      }
      ecran = { w: ecran.w, h: ecran.h, ...b };
    }
    /**
     * Un cadrage entier, à l'angle de `cam` : le bâtiment et les avions présents, dans toute la toile ; pour un site que
     * l'utilisateur a disposé, au centre de la partie libre de la toile — hors de la barre de la caméra, et de la légende
     * si elle est dépliée à cet instant. Replier ou déplier la légende ensuite ne déplace pas la caméra.
     */
    function cadrerTout(cam) {
      if (!(v.site && v.site.disposition)) { poserBandes(BANDES); return C().cadrer(cam, ecran, boite()); }
      const libre = C().cadrerLibre(cam, ecran, boite(), couvert());
      poserBandes(libre.bandes);
      return libre.cam;
    }

    /* ---- la caméra ---------------------------------------------------------- */

    const but = () => (anim ? anim.a : v.cam);
    /** Va à une caméra : d'un coup, ou en glissant (sauf avec « réduire les animations »). */
    function allerA(cible, anime) {
      if (anime && !immobile() && visible()) anim = { de: v.cam, a: cible, t0: root.performance.now() };
      else { anim = null; v.cam = cible; }
      demander();
    }
    const recadree = c => (v.ajustee && v.site ? C().cadrer(c, ecran, boite()) : c);
    const tourner = (d, anime) => allerA(recadree(C().tourner(but(), d)), anime);
    const incliner = (d, anime) => allerA(recadree(C().incliner(but(), d)), anime);
    function zoomer(f, X, Y, anime) { v.ajustee = false; allerA(C().zoomer(but(), ecran, f, X, Y), anime); }
    function deplacer(dX, dY, anime) { v.ajustee = false; allerA(C().deplacer(but(), ecran, dX, dY), anime); }
    /** L'angle d'ouverture du site : celui de la maquette ; le cap à peine tourné, si l'utilisateur a disposé ses zones (correction 21 b, évolution 21 f). */
    const angleDOuverture = () => C().ouverture(!!(v.site && v.site.disposition));
    /** « Tout voir » : l'angle d'ouverture, le bâtiment et les avions présents, à la marge du cadrage près. */
    function toutVoir(anime) {
      v.ajustee = true;
      if (!v.site) { demander(); return; }
      v.cadre = presents();
      allerA(cadrerTout(C().camera(angleDOuverture())), anime);
    }
    /** « Cadrer » : la zone du service choisi, à l'angle courant ; sans service choisi, tout. */
    function cadrer(anime) {
      const z = v.selection && v.site && D().zoneDuService(v.site, v.selection);
      if (!z) return toutVoir(anime);
      v.ajustee = false;
      allerA(C().cadrer(but(), ecran, D().boiteDeZone(z)), anime);
    }

    /* ---- les données ---------------------------------------------------------- */

    /** Relit ce que la page donne et dessine. Cachée, la vue ne lit rien : elle relira en redevenant visible. */
    function rendre() {
      if (!visible()) { perime = true; return; }
      relire(); demander();
    }
    /** Ce que la page donne : le site (un site nouveau se cadre en entier), la journée lue, l'heure rejouée, le service choisi. */
    function relire() {
      perime = false;
      const x = a.lire() || {};
      // Un site nouveau se cadre en entier — sauf s'il a la même emprise que celui d'avant (un autre essai de la même
      // unité, un réglage qui ne change pas le site) : la caméra reste alors où on l'a mise.
      const memeEmprise = !!(v.site && x.site && JSON.stringify(v.site.emprise) === JSON.stringify(x.site.emprise));
      const autreSite = x.site !== v.site, nouveauSite = autreSite && !memeEmprise, r = x.journee && x.journee.r, avant = v.journee && v.journee.r;
      if (autreSite || r !== avant || x.ateliers !== ateliers) {
        // Les îlots : un par atelier réglé, avec ses personnes (celles de la journée calculée, sinon celles du réglage).
        ateliers = x.ateliers || null; v.site = x.site || null;
        // Un site sans disposition réglée se lit sur toute la toile, comme avant (évolution 21 f) : sans rien déplacer à l'écran.
        if (autreSite && !(v.site && v.site.disposition)) poserBandes(BANDES);
        const parId = new Map(((r && r.ateliers) || []).map(e => [e.id, e.personnes]));
        v.ilots = v.site && ateliers ? D().ilots(v.site, ateliers, id => parId.get(id)) : [];
        // Les avions de la journée : leurs places au bord de la scène, du côté des avions ; la tranche d'un chariot.
        v.places = r ? E().placesDesVols(r) : null; v.aire = v.site ? D().aireDe(v.site, v.places ? v.places.nombre : 0) : null;
        const tranche = r ? E().tranche(r) : null;
        if (tranche !== v.tranche) { v.tranche = tranche; if (a.dire) a.dire({ tranche }); }
        v.decor = v.site ? D().decor(v.site, v.ilots, v.aire) : null; boites = null; circuleDe = null;
      }
      const sansHeure = !Number.isFinite(v.t);
      if (x.journee !== v.journee || x.t !== v.t) { v.journee = x.journee || null; v.t = x.t; v.etat = v.journee && Number.isFinite(x.t) ? E().etatA(v.journee, x.t) : null; }
      if (nouveauSite) {
        // Un site nouveau : son angle d'ouverture, le bâtiment et les avions présents. La toile pas encore mesurée (la page
        // s'ouvre) : l'angle est pris tout de suite, le cadrage se fera à sa taille.
        v.ajustee = true; anim = null; v.cadre = presents();
        if (v.site) v.cam = ecran.w ? cadrerTout(C().camera(angleDOuverture())) : C().camera(angleDOuverture());
      } else if (v.ajustee && v.site && ecran.w) {
        // La scène encore cadrée suit les avions : ceux qui sont là ne sont jamais hors du cadre. Une autre journée, ou la
        // première heure rejouée, se recadre d'un coup ; un avion qui arrive ou qui part, en glissant.
        const cadre = presents();
        if (JSON.stringify(D().boiteCadree(v.site, cadre)) !== JSON.stringify(boite())) {
          v.cadre = cadre;
          if (r !== avant || sansHeure) { v.cam = C().cadrer(but(), ecran, boite()); anim = null; }
          else allerA(C().cadrer(but(), ecran, boite()), true);
        }
      }
      v.selection = x.selection || null; v.lecture = !!x.lecture;
      // Ce que la journée dit à cette heure (direct-lire.js) : la teinte de chaque service, le goulot du moment ; le vol suivi.
      v.lu = x.lu || null; v.suivi = x.suivi || null;
      v.tons = v.lu && LIRE() ? LIRE().tonsA(v.lu, v.journee, v.t) : {};
      v.goulot = v.lu && LIRE() ? LIRE().goulotA(v.lu, v.t) : null;
    }

    /* ---- le dessin ------------------------------------------------------------ */

    /** Les ombres du décor : chaque machine, chaque meuble, chaque mur dessiné (ceux du fond) — un chemin au sol, bâti une fois. */
    function ombresDuDecor(decor, fond) {
      const l = decor.objets.map(o => [o.x, o.y, o.z || 0, o.w, o.d, o.h]);
      for (const m of decor.murs) if (fond[m.cote]) l.push([m.x, m.y, 0, m.w, m.d, m.h]);
      return { chemin: G().ombres(l), n: l.length };
    }
    /**
     * Les ombres au sol : celles du décor (`ombresFixes`) et celles de ce qui circule (chariots, véhicules, avions ; une
     * personne porte la sienne, sous ses pieds), dans un seul chemin : là où deux ombres se croisent, le sol n'est pas plus
     * sombre. Un vol suivi pâlit les ombres de ce qui n'est pas à lui ; un avion qui décolle, son ombre s'efface avec lui.
     * Les chemins se bâtissent dans le repère du site, une fois par heure rejouée : à chaque image, ils se remplissent au
     * sol (direct-dessin.js, `auSol`), sans rien recalculer. Rend le nombre d'ombres dessinées.
     */
    function ombresDe(p, pal, r, c, extras, suivi) {
      const cle = [c, extras, suivi, ombresFixes];
      if (!ombresDuMoment || ombresDuMoment.cle.some((x, i) => x !== cle[i])) {
        const nettes = [], pales = [], effacees = [];
        for (const o of [].concat(c.chariots, c.vehicules, c.avions, extras || [])) {
          const pale = suivi && (o.quoi === 'chariot' || o.quoi === 'vehicule' || o.quoi === 'avion') && !LIRE().estDuVol(suivi, o);
          const vers = pale ? pales : nettes;
          if (o.quoi === 'chariot') vers.push(G().chariotBoite(o.x, o.y));
          else if (o.quoi === 'vehicule') { const b = G().vehiculeBoites(o.x, o.y, o.phase === 'retour' ? -1 : 1, o.type === 'vl'); vers.push(b.caisse, b.cabine); }
          else if (o.quoi === 'avion') {
            const b = G().avionBoites(o.x, o.y, D().AVION.long, o.dz), l = [...b.ailes, b.nez, b.fuselage, b.derive];
            if (o.alpha < 1) effacees.push({ l, a: Math.max(0, o.alpha) * (pale ? PALE : 1) }); else vers.push(...l);
          }
        }
        ombresDuMoment = { cle, nettes: G().ombres(nettes, ombresFixes.chemin), pales: pales.length ? G().ombres(pales) : null,
          effacees: effacees.map(e => ({ chemin: G().ombres(e.l), a: e.a })), n: ombresFixes.n + nettes.length + pales.length + effacees.reduce((s, e) => s + e.l.length, 0) };
      }
      const o = ombresDuMoment, couleur = pal.c('ombre');
      G().auSol(ctx, p, r, x => {
        x.fillStyle = couleur; x.fill(o.nettes);
        if (o.pales) { x.globalAlpha = PALE; x.fill(o.pales); }
        for (const e of o.effacees) { x.globalAlpha = e.a; x.fill(e.chemin); }
        x.globalAlpha = 1;
      });
      return o.n;
    }

    /**
     * Le jeton de la couleur d'un chariot (RETOUCHE 52.2 c) : `sale` pour un retour sale ; sinon celui de sa compagnie
     * (`cie-1` à `cie-12`, son rang de pastille : celui de pastilles.js, choix de l'utilisateur compris), ou `cie-neutre`
     * quand il n'en a pas une (direct-scene.js `compagnieDuChariot`) ou que l'outil ne lui connaît pas de rang. Les rangs se
     * relisent à chaque image (`rangs`, vidé au début du dessin) : un choix de couleur se voit à la suivante.
     */
    function tonDuChariot(o) {
      if (o.ton === 'sale') return 'sale';
      const cie = D().compagnieDuChariot(v.journee && v.journee.r, o);
      if (!cie) return 'cie-neutre';
      let t = rangs.get(cie);
      if (!t) { const P = root.OrlyPastilles, rang = P && P.rang ? P.rang(cie) : null; t = rang ? 'cie-' + rang : 'cie-neutre'; rangs.set(cie, t); }
      return t;
    }
    function objet(o, p, devant, pal, anime) {
      // Un vol est suivi : ses lots, sa tournée et son avion restent nets ; les autres pâlissent (les personnes, un peu moins).
      if (anime.suivi && (o.quoi === 'chariot' || o.quoi === 'vehicule' || o.quoi === 'avion' || o.quoi === 'personne')) {
        const sien = o.quoi !== 'personne' && LIRE().estDuVol(anime.suivi, o);
        if (!sien) { ctx.globalAlpha = (o.quoi === 'personne' ? 2.2 : 1) * PALE * (o.quoi === 'avion' && o.alpha < 1 ? Math.max(0, o.alpha) : 1); trace(o, p, devant, pal, anime, true); ctx.globalAlpha = 1; return; }
      }
      trace(o, p, devant, pal, anime, false);
    }
    function trace(o, p, devant, pal, anime, pale) {
      // De près, les détails de métier (évolution 40) ; de loin, une table et un rayonnage redeviennent des boîtes.
      const proche = anime.proche, n = anime.compte;
      if (o.quoi === 'personne') {
        const coiffe = proche ? pal.c('coiffe') : null; if (coiffe) n.coiffe++;
        G().personne(ctx, p, o.x, o.y, pal.c(o.ton), pal.ton(o.ton, 0.35), pal.c('peau'), pal.voile('texte', 0.16), o.bob, coiffe);
      } else if (o.quoi === 'chariot') {
        // RETOUCHE 52.2 (c) : un corps d'inox, le même pour tous, qui porte la couleur de sa compagnie — de près, une pastille
        // carrée sur ses faces vues ; de loin (elle y ferait moins de PASTILLE_MIN pixels) ou cachée par son voisin, son dessus. De près, un
        // chariot d'équipement garde son bandeau, en plus. Le retour sale : le corps entier à sa couleur, sans compagnie.
        if (o.ton === 'sale') G().chariot(ctx, p, devant, o.x, o.y, pal.boite('sale'), null);
        else {
          // Dans une file serrée, le voisin cache la pastille : la couleur de la compagnie passe sur le dessus, de près aussi.
          const cie = tonDuChariot(o), bandeau = proche && MARQUES[o.ton] ? pal.c(o.ton) : null, faces = anime.faces, dessus = !faces || anime.cachees.has(o);
          G().chariot(ctx, p, devant, o.x, o.y, dessus ? pal.boite('chariot', cie) : pal.boite('chariot'), faces || bandeau ? { pastille: faces ? pal.c(cie) : null, faces, bandeau } : null);
          if (faces) n.pastille++;
          if (dessus) n.dessus++;
          if (bandeau) n.marque++;
        }
      } else if (o.quoi === 'vehicule') G().vehicule(ctx, p, devant, o.x, o.y, o.phase === 'retour' ? -1 : 1, o.type === 'vl', pal.boite('vehicule'), pal.boite('travail'));
      else if (o.quoi === 'avion') {
        if (!pale && o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
        G().avion(ctx, p, devant, o.x, o.y, D().AVION.long, o.dz, pal.boite('avion'), pal.boite('avion'), pal.boite(o.enRetard ? 'critique' : 'travail'));
        if (!pale) ctx.globalAlpha = 1;
      } else if (o.quoi === 'tunnel') {
        // Un tunnel : une bande sombre le long de ses grandes faces. Celui qui lave, et seulement lui : son dessus s'éclaire ;
        // pendant la lecture, une vague le parcourt.
        G().boite(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h, pal.boite(o.ton));
        G().bandeLongue(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h, o.enLong, pal.c('bande')); n.bande++;
        if (!anime.tunnels.has(o.nom)) return;
        const a = anime.h == null ? 0.45 : 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(anime.h * VAGUE.temps - (o.enLong ? o.y : o.x) * VAGUE.espace));
        G().sol(ctx, p, o.bx, o.by, o.w, o.d, pal.voile('travail', a), null, 0, o.z + o.h);
      } else if (o.quoi === 'ligne') {
        // Une ligne robotisée : son tapis, plus sombre que ses flancs ; au travail, ses plateaux avancent sur le tapis.
        G().boite(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h, pal.boite(o.ton));
        const l = anime.ligneDe(o), enLong = l.h > l.w, large = Math.min(PLATEAUX.taille, (enLong ? o.w : o.d) * 0.7), tapis = Math.min((enLong ? o.w : o.d) * 0.8, large + 0.1);
        if (enLong) G().sol(ctx, p, l.x + (l.w - tapis) / 2, o.by, tapis, o.d, pal.c('tapis'), null, 0, o.z + o.h + 0.01);
        else G().sol(ctx, p, o.bx, l.y + (l.h - tapis) / 2, o.w, tapis, pal.c('tapis'), null, 0, o.z + o.h + 0.01);
        n.tapis++;
        if (!anime.lignes.has(o.zone + ':' + o.ref)) return;
        const de = enLong ? o.by - l.y : o.bx - l.x, a0 = enLong ? o.d : o.w;
        const decale = anime.h == null ? 0 : (anime.h * PLATEAUX.vitesse) % PLATEAUX.pas;
        for (let u = decale + PLATEAUX.pas * Math.ceil((de - decale) / PLATEAUX.pas); u + PLATEAUX.taille <= de + a0 + 1e-9; u += PLATEAUX.pas) {
          if (u < de - 1e-9) continue;
          if (enLong) G().sol(ctx, p, l.x + (l.w - large) / 2, l.y + u, large, PLATEAUX.taille, pal.c('repas'), null, 0, o.z + o.h + 0.02);
          else G().sol(ctx, p, l.x + u, l.y + (l.h - large) / 2, PLATEAUX.taille, large, pal.c('repas'), null, 0, o.z + o.h + 0.02);
        }
      } else if (o.quoi === 'bras') {
        // Le bras de la ligne : un boîtier au ton de machine, et son voyant — allumé à la couleur du travail quand son
        // équipe travaille, éteint et sombre sinon.
        const actif = anime.lignes.has(o.zone + ':' + o.ref), dz = actif && anime.h != null ? 0.08 * Math.sin(anime.h * 4) : 0;
        G().boite(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h + dz, pal.boite(o.ton));
        G().voyant(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h + dz, pal.c(actif ? 'travail' : 'eteint')); n.voyant++;
      } else if (o.quoi === 'table' && proche) {
        G().table(ctx, p, devant, o.bx, o.by, o.w, o.d, o.h, pal.boite('plateau'), pal.c('pied')); n.table++;
      } else if (o.quoi === 'rayonnage' && proche) {
        G().rayonnage(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h, pal.boite(o.ton), pal.c('pied'), pal.boite('carton')); n.rayonnage++;
      } else G().boite(ctx, p, devant, o.bx, o.by, o.z, o.w, o.d, o.h, pal.boite(o.ton));
    }

    function dessiner(ts) {
      image = 0;
      if (!visible()) return;
      if (!v.pal) v.pal = G().palette(hote);
      taille();
      // Revenue à l'écran, la vue relit la journée ; la page en profite pour remettre à l'heure ce qui l'entoure.
      if (perime) { relire(); if (a.revenue) a.revenue(); }
      if (anim) {
        const k = Math.min(1, (ts - anim.t0) / DUREE);
        if (k >= 1 || !(k >= 0)) { v.cam = anim.a; anim = null; } else { v.cam = C().entre(anim.de, anim.a, 1 - Math.pow(1 - k, 3)); demander(); }
      }
      const t0 = root.performance.now(), r = root.devicePixelRatio || 1, pal = v.pal;
      ctx.setTransform(r, 0, 0, r, 0, 0);
      ctx.fillStyle = pal.c('fond'); ctx.fillRect(0, 0, ecran.w, ecran.h);
      v.poses = []; v.details = null; v.bulles = null;
      if (!v.site || !v.site.zones.length) {
        ctx.fillStyle = pal.c('texte2'); ctx.font = G().police(13, false); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Aucune équipe à montrer : décrivez votre unité dans « Équipes ».', ecran.w / 2, ecran.h / 2);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        return;
      }
      const p = C().projecteur(v.cam, ecran), devant = C().facesDevant(v.cam), fond = C().mursDuFond(v.cam);
      // Ce qui se dessine à cette image, pour le contrôle : le zoom des détails est-il atteint, et combien de chaque détail.
      const proche = v.cam.zoom >= ZOOM_DETAILS, compte = { proche, socle: 0, lisere: 0, dalles: 0, ombres: 0, table: 0, rayonnage: 0, tapis: 0, voyant: 0, bande: 0, dessus: 0, pastille: 0, marque: 0, coiffe: 0 };
      // La pastille d'un chariot : sur chacune de ses faces vues où elle fait au moins PASTILLE_MIN pixels de côté, de près.
      const faces = proche ? G().facesPastille(p, devant, PASTILLE_MIN) : [], pastilleVue = faces.length > 0;
      const cotePastille = Math.max(0, ...G().facesVues(devant).map(f => G().taillePastille(p, f)));
      Object.assign(compte, { faces, cotePastille: Math.round(cotePastille * 100) / 100, pastilleVue });
      v.details = compte; rangs.clear();
      // Le socle : une dalle épaisse sous le sol du site (et, du côté des avions, sous la route et l'aire) ; on en voit les tranches tournées vers l'œil.
      for (const s of v.decor.sols) if (SOUS_LE_SOCLE.has(s.ton)) { G().socle(ctx, p, devant, s.x, s.y, s.w, s.d, SOCLE, pal.boite('socle')); compte.socle++; }
      for (const s of v.decor.sols) G().sol(ctx, p, s.x, s.y, s.w, s.d, pal.c(TON_SOL[s.ton]), s.ton === 'zone' || s.ton === 'pause' ? pal.c('bordure') : null, 1);
      // Le sol d'une zone : un liseré en dedans de son bord ; de près, des dalles de 2 m, très discrètes.
      const zonesSol = v.decor.sols.filter(s => s.ton === 'zone');
      for (const s of zonesSol) if (s.w > 2 * LISERE && s.d > 2 * LISERE) { G().sol(ctx, p, s.x + LISERE, s.y + LISERE, s.w - 2 * LISERE, s.d - 2 * LISERE, null, pal.c('lisere'), 1); compte.lisere++; }
      if (proche && zonesSol.length) { G().dalles(ctx, p, zonesSol, DALLE, pal.c('dalle')); compte.dalles = zonesSol.length; }
      // Le sol de chaque zone se teinte selon ce que disent les réponses : avertissement, critique ; sinon rien.
      const pouls = !immobile() ? ts / 1000 : null, zoneGoulot = v.goulot ? D().zoneDuService(v.site, v.goulot.service) : null;
      v.teintes = {};
      for (const z of v.site.zones) {
        const x = LIRE() ? LIRE().tonDeZone(v.tons, z) : { ton: 'neutre' }, teinte = TEINTE[x.ton];
        v.teintes[z.id] = x.ton;
        if (teinte) G().sol(ctx, p, z.x, z.y, z.w, z.h, pal.voile(teinte[0], teinte[1]), null, 0);
      }
      // Les personnes : celles des indicateurs, à leur poste. Au travail, elles bougent légèrement pendant la lecture.
      // Ce qui circule : les chariots, les véhicules, les avions — lus dans le résultat pour l'heure rejouée, avant les
      // ombres (les chariots, les véhicules et les avions en portent une).
      if (a.enLecture) v.lecture = !!a.enLecture();
      const bouge = v.lecture && !immobile();
      v.personnes = v.journee && Number.isFinite(v.t) ? D().personnages({ site: v.site, ilots: v.ilots }, v.journee, v.t) : [];
      if (bouge) { const h = ts / 230; for (const q of v.personnes) q.bob = q.etat === 'auTravail' && !q.enChemin ? Math.sin(h + q.i * 1.7 + q.x) * 1.2 : 0; }
      if (!circuleDe || circuleDe.journee !== v.journee || circuleDe.t !== v.t || circuleDe.ilots !== v.ilots) {
        v.circule = D().circulation({ site: v.site, ilots: v.ilots, aire: v.aire, places: v.places, tranche: v.tranche }, v.journee, v.t);
        circuleDe = { journee: v.journee, t: v.t, ilots: v.ilots, cachees: G().pastillesCachees(v.circule.chariots) };
      }
      const c = v.circule, suivi = v.suivi && LIRE() ? v.suivi : null, extras = v.extras ? v.extras(v) : null;
      const cle = [fond.x0, fond.x1, fond.y0, fond.y1].map(Number).join('');
      if (!boites || cle !== cleBoites) { boites = D().boitesDe(v.decor, fond, C().decouper); ombresFixes = ombresDuDecor(v.decor, fond); cleBoites = cle; }
      // Les ombres au sol, après les sols et leurs teintes, avant les objets : celles du décor, puis celles de ce qui
      // circule (pâles, comme leurs objets, quand un vol est suivi). Une seule couleur, transparente, sans flou.
      compte.ombres = ombresDe(p, pal, r, c, extras, suivi);
      const choisie = v.selection ? D().zoneDuService(v.site, v.selection) : null;
      if (choisie) G().sol(ctx, p, choisie.x, choisie.y, choisie.w, choisie.h, pal.voile('choisi', 0.12), pal.c('choisi'), 2);
      // Le goulot du moment porte un contour qui pulse (fixe avec « réduire les animations »).
      if (zoneGoulot) {
        const k = pouls == null ? 0.5 : 0.5 + 0.5 * Math.sin(pouls * POULS.vitesse);
        G().sol(ctx, p, zoneGoulot.x, zoneGoulot.y, zoneGoulot.w, zoneGoulot.h, null, pal.c('critique'), POULS.fin + (POULS.gros - POULS.fin) * k);
        // Seul le contour bouge (la journée est en pause, la caméra au repos) : vingt images par seconde lui suffisent.
        if (pouls != null && !battement) battement = root.setTimeout(() => { battement = 0; demander(); }, POULS.pause);
      }
      // Les lignes au travail : chacune par sa zone et son rang — plusieurs zones peuvent en porter (évolution 20 a). Le tapis
      // de chaque ligne se dessine, qu'elle travaille ou non.
      if (!zonesDe || zonesDe.site !== v.site) zonesDe = { site: v.site, par: new Map(v.site.zones.map(z => [z.id, z])) };
      const anime = { h: bouge ? ts / 1000 : null, tunnels: new Set(c.tunnels), lignes: new Set(c.lignes.map(l => l.zone + ':' + l.ligne)), ligneDe: o => zonesDe.par.get(o.zone).lignes[o.ref], suivi, proche, compte, faces: pastilleVue ? faces : null, cachees: circuleDe.cachees };
      const mobiles = [].concat(v.personnes, c.pousseurs, c.chariots, c.vehicules, c.avions, extras || []);
      for (const o of C().ordre(v.cam, mobiles.length ? boites.concat(mobiles) : boites)) objet(o, p, devant, pal, anime);
      // Les étiquettes : celles des services, celles des avions et les mots posés dans la scène (« arrêté » devant un
      // tunnel, la cadence d'une ligne robotisée), posés ensemble, sans se recouvrir.
      // L'étiquette du goulot du moment reprend la phrase de la Synthèse, en critique.
      // Par défaut, une étiquette ne dit que le nom du service, en petit : elle ne cache pas la scène. Ses chiffres se
      // lisent au survol, sur le service choisi, et en permanence pour le seul goulot du moment.
      const survol = v.survol || {}, detaillees = [survol.zone, choisie && choisie.id, zoneGoulot && zoneGoulot.id].filter(Boolean);
      const deZones = D().etiquettes(v.site, v.etat, fond, detaillees);
      // Une zone teintée le dit aussi en un mot (« à surveiller », « coince »), cernée de sa couleur : à côté de son nom
      // tant qu'elle est en petit, sur sa propre ligne quand elle dit ses chiffres.
      for (const e of deZones) {
        const mot = MOT_DE_TEINTE[v.teintes[e.id]]; if (!mot || (zoneGoulot && e.id === zoneGoulot.id)) continue;
        if (e.compacte) e.titre = e.titre + ' · ' + mot; else e.lignes = [mot, ...e.lignes];
        e.ton = v.teintes[e.id] === 'critique' ? 'critique' : 'attente';
      }
      if (zoneGoulot) { const e = deZones.find(x => x.id === zoneGoulot.id); if (e) { e.lignes = [...D().replier(v.goulot.phrase, PHRASE), ...e.lignes]; e.ton = 'critique'; e.avant = 1; delete e.compacte; } }
      // Celles qu'on regarde (survolée, choisie) gardent leur place : les autres s'écartent.
      for (const e of deZones) if (!e.compacte && !e.avant) e.avant = 1;
      const deMarques = c.marques.map((m, i) => ({ id: 'marque:' + i, marque: true, x: m.x, y: m.y, z: m.z, titre: m.texte, lignes: [], compacte: true, ton: m.ton }));
      // Les vols : seuls ceux qu'on charge ou qui partent dans l'heure portent leur étiquette, six au plus ; un autre, au survol.
      const etiquetes = new Set(D().volsEtiquetes(c.avions, c.vehicules, v.t));
      if (survol.vol != null) etiquetes.add(survol.vol);
      // Les bulles (évolution 40) : « … n » au-dessus des personnes sans travail de chaque équipe, « II n » au-dessus de l'aire
      // de pause. Elles se posent après les étiquettes, sans en recouvrir aucune : si la place manque, l'étiquette passe avant.
      const deBulles = D().bulles(v.site, v.personnes);
      v.poses = D().poserEtiquettes(deZones.concat(D().etiquettesDesVols(c.avions.filter(o => etiquetes.has(o.id))), deMarques, deBulles), v.cam, ecran, mesure);
      v.marques = v.poses.filter(e => e.marque).map(e => ({ x: e.x, y: e.y, w: e.w, h: e.h, texte: e.titre, ton: e.ton }));
      v.bulles = { voulues: deBulles.map(b => ({ id: b.id, etat: b.etat, n: b.n, ...(b.atelier != null ? { atelier: b.atelier } : {}) })), posees: v.poses.filter(e => e.bulle) };
      // Le nom de chaque atelier, sous son îlot, à partir du zoom où il se lit ; jamais sur un autre nom ni sur une étiquette.
      v.noms = [];
      if (v.cam.zoom >= ZOOM_NOMS) {
        ctx.font = G().police(11, false); ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round';
        const pris = v.poses.map(e => ({ x: e.x, y: e.y, w: e.w, h: e.h }));
        for (const i of v.ilots) {
          const q = D().ancreDuNom(i, p.profondeur), X = p.x(q.x, q.y), Y = p.y(q.x, q.y, 0) + 5, w = ctx.measureText(i.nom).width, r = { x: X - w / 2 - 2, y: Y - 1, w: w + 4, h: 15 };
          if (r.x < 0 || r.x + r.w > ecran.w || r.y < 0 || r.y + r.h > ecran.h) continue;
          if (pris.some(o => r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h)) continue;
          pris.push(r);
          ctx.strokeStyle = pal.c('zone'); ctx.lineWidth = 3; ctx.strokeText(i.nom, X, Y);
          ctx.fillStyle = pal.c('texte2'); ctx.fillText(i.nom, X, Y);
          v.noms.push({ atelier: i.atelier, nom: i.nom, x: X, y: Y });
        }
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }
      const style = { fond: pal.c('etiquette'), bordure: pal.c('bordure'), titre: pal.c('texte'), texte: pal.c('texte2'), epaisseur: 1 };
      const styleChoisi = { ...style, bordure: pal.c('choisi'), epaisseur: 2 };
      // Un vol chargé en retard : son étiquette prend la couleur critique.
      const styleCritique = { ...style, fond: pal.melange('etiquette', 'critique', 0.16), bordure: pal.c('critique'), texte: pal.c('texte'), epaisseur: 2 };
      // Un mot posé dans la scène est cerné de sa couleur : l'avertissement pour « arrêté », l'accent pour une cadence.
      const styleMarque = { attente: { ...style, bordure: pal.c('attente'), epaisseur: 2 }, travail: { ...style, bordure: pal.c('travail'), epaisseur: 2 } };
      // Tous les traits d'abord, puis tous les cartouches : aucun trait ne passe sur une étiquette (évolution 16 g).
      const styleDe = e => (e.ton === 'critique' ? styleCritique : styleMarque[e.ton] || (choisie && e.id === choisie.id ? styleChoisi : style));
      // Une bulle : le fond des étiquettes, cernée de la couleur de l'état ; un vol suivi la pâlit comme les personnes.
      const styleBulle = ton => ({ fond: pal.c('etiquette'), bordure: pal.c(ton), titre: pal.c('texte'), trait: pal.c(ton), epaisseur: 2 });
      for (const passe of ['trait', 'cartouche']) for (const e of v.poses) {
        if (!e.bulle) { G().etiquette(ctx, e, styleDe(e), e.compacte ? D().COMPACTE : D().ETIQUETTE, passe); continue; }
        if (suivi) ctx.globalAlpha = 2.2 * PALE;
        G().bulle(ctx, e, styleBulle(e.ton), D().BULLE, passe);
        ctx.globalAlpha = 1;
      }
      const ms = root.performance.now() - t0, s = v.stats;
      s.images++; s.ms = s.ms ? s.ms * 0.9 + ms * 0.1 : ms; s.dernier = ms;
    }

    /* ---- les gestes ------------------------------------------------------------ */

    const ou = e => { const b = toile.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    toile.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      try { toile.setPointerCapture(e.pointerId); } catch (x) { /* un pointeur déjà relâché */ }
      const q = ou(e); pointeurs.set(e.pointerId, q);
      if (pointeurs.size === 1) geste = { mode: e.shiftKey || e.button === 2 ? 'tourner' : 'deplacer', x: q.x, y: q.y, bouge: 0, souris: e.pointerType === 'mouse' };
      else if (pointeurs.size === 2) {
        const [p1, p2] = [...pointeurs.values()];
        geste = { mode: 'pince', d: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1, a: Math.atan2(p2.y - p1.y, p2.x - p1.x), bouge: 99 };
      }
      toile.classList.add('saisie');
    });
    /** Ce que le pointeur survole : { vol } sur un avion, sinon { zone } sur une zone du site, sinon rien. */
    function survoler(q) {
      let neuf = null;
      if (q && v.site && v.circule) {
        const o = sous(q.x, q.y);
        if (o && o.quoi === 'avion') neuf = { vol: o.id };
        else { const z = D().zoneSous(v.site, C().auSol(v.cam, ecran, q.x, q.y)); if (z) neuf = { zone: z.id }; }
      }
      const avant = v.survol || {}, apres = neuf || {};
      if (avant.vol === apres.vol && avant.zone === apres.zone) return;
      v.survol = neuf; demander();
    }
    toile.addEventListener('pointerleave', () => survoler(null));
    toile.addEventListener('pointermove', e => {
      // Sans bouton appuyé, une souris survole : l'étiquette sous elle dit ses chiffres.
      if (!geste && e.pointerType === 'mouse') { survoler(ou(e)); return; }
      if (!geste || !pointeurs.has(e.pointerId)) return;
      const q = ou(e), avant = pointeurs.get(e.pointerId); pointeurs.set(e.pointerId, q);
      if (geste.mode === 'pince') {
        if (pointeurs.size < 2) return;
        const [p1, p2] = [...pointeurs.values()], d = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1, ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        v.ajustee = false; anim = null;
        v.cam = C().tourner(C().zoomer(v.cam, ecran, d / geste.d, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2), (ang - geste.a) * 180 / Math.PI);
        geste.d = d; geste.a = ang; demander();
        return;
      }
      const dx = q.x - avant.x, dy = q.y - avant.y;
      geste.bouge += Math.abs(dx) + Math.abs(dy);
      if (geste.bouge < 4) return;
      anim = null;
      if (geste.mode === 'tourner') v.cam = recadree(C().incliner(C().tourner(v.cam, dx * CAP_PAR_PX), dy * SITE_PAR_PX));
      else { v.ajustee = false; v.cam = C().deplacer(v.cam, ecran, dx, dy); }
      demander();
    });
    const lacher = e => {
      const q = pointeurs.get(e.pointerId); pointeurs.delete(e.pointerId);
      if (!pointeurs.size) toile.classList.remove('saisie');
      if (!geste) return;
      const clic = e.type === 'pointerup' && geste.mode !== 'pince' && geste.bouge < 4 && q && !(geste.souris && e.button !== 0);
      if (!pointeurs.size) geste = null; else if (geste.mode === 'pince') { const r = [...pointeurs.values()][0]; geste = { mode: 'deplacer', x: r.x, y: r.y, bouge: 99 }; }
      if (!clic || !v.site) return;
      // Un clic sans glisser sur un chariot, un véhicule ou un avion suit son vol ; sur une zone, il choisit son service.
      const o = sous(q.x, q.y), vol = o && LIRE() ? LIRE().volDe(v.journee, o) : null;
      if (vol != null && a.suivre) { a.suivre(vol); return; }
      if (a.choisir) { const z = D().zoneSous(v.site, C().auSol(v.cam, ecran, q.x, q.y)); if (z) a.choisir(z.services.includes(v.selection) ? v.selection : z.services[0] || z.id); }
    };
    /** L'objet qui circule sous un point de l'écran : le plus proche parmi les avions, les véhicules et les chariots ; sinon null. */
    function sous(X, Y) {
      const c = v.circule; if (!c) return null;
      const z = v.cam.zoom, pr = C().projecteur(v.cam, ecran);
      let mieux = null;
      const voir = (o, haut, rayon) => { const d = Math.hypot(pr.x(o.x, o.y) - X, pr.y(o.x, o.y, haut) - Y); if (d <= rayon && (!mieux || d / rayon < mieux.d)) mieux = { o, d: d / rayon }; };
      for (const o of c.avions) if (!(o.decolle > 0)) voir(o, 0.6, Math.max(12, D().AVION.long * 0.45 * z));
      for (const o of c.vehicules) voir(o, 0.8, Math.max(10, 1.3 * z));
      for (const o of c.chariots) voir(o, 0.5, Math.max(7, 0.5 * z));
      return mieux ? mieux.o : null;
    }
    toile.addEventListener('pointerup', lacher);
    toile.addEventListener('pointercancel', lacher);
    toile.addEventListener('contextmenu', e => e.preventDefault());
    toile.addEventListener('wheel', e => { e.preventDefault(); const q = ou(e); zoomer(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)), q.x, q.y, false); }, { passive: false });

    /* Au clavier : les flèches ou ZQSD déplacent, A et E tournent, + et − zooment, 0 montre tout. */
    const TOUCHES = {
      ArrowLeft: () => deplacer(PAS_PX, 0, true), ArrowRight: () => deplacer(-PAS_PX, 0, true), ArrowUp: () => deplacer(0, PAS_PX, true), ArrowDown: () => deplacer(0, -PAS_PX, true),
      q: () => deplacer(PAS_PX, 0, true), d: () => deplacer(-PAS_PX, 0, true), z: () => deplacer(0, PAS_PX, true), s: () => deplacer(0, -PAS_PX, true),
      a: () => tourner(-C().PAS_CAP, true), e: () => tourner(C().PAS_CAP, true),
      '+': () => zoomer(C().PAS_ZOOM, undefined, undefined, true), '=': () => zoomer(C().PAS_ZOOM, undefined, undefined, true),
      '-': () => zoomer(1 / C().PAS_ZOOM, undefined, undefined, true), _: () => zoomer(1 / C().PAS_ZOOM, undefined, undefined, true),
      PageUp: () => incliner(C().PAS_SITE, true), PageDown: () => incliner(-C().PAS_SITE, true),
      0: () => toutVoir(true), Home: () => toutVoir(true)
    };
    toile.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && a.annuler) { if (a.annuler()) { e.preventDefault(); e.stopPropagation(); } return; }
      const f = TOUCHES[e.key] || TOUCHES[String(e.key).toLowerCase()];
      if (!f) return;
      e.preventDefault(); e.stopPropagation(); f();
    });

    /* Les boutons : [data-direct-cmd]. */
    const BOUTONS = { gauche: () => tourner(-C().PAS_CAP, true), droite: () => tourner(C().PAS_CAP, true), haut: () => incliner(C().PAS_SITE, true), bas: () => incliner(-C().PAS_SITE, true),
      moins: () => zoomer(1 / C().PAS_ZOOM, undefined, undefined, true), plus: () => zoomer(C().PAS_ZOOM, undefined, undefined, true), cadrer: () => cadrer(true), tout: () => toutVoir(true) };
    hote.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-direct-cmd]'); if (b && BOUTONS[b.dataset.directCmd]) BOUTONS[b.dataset.directCmd](); });

    /* La place change, le thème change : on redessine. */
    if (typeof root.ResizeObserver === 'function') new root.ResizeObserver(() => demander()).observe(toile);
    if (typeof root.MutationObserver === 'function') new root.MutationObserver(() => { v.pal = null; demander(); }).observe(root.document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    /** Ce que la vue montre, pour le contrôle : la caméra, la scène à l'écran, les étiquettes posées, les murs dessinés. */
    function etat() {
      const b = v.site ? boite() : null, c = v.circule;
      return { camera: { ...v.cam }, ecran: { ...ecran }, ajustee: v.ajustee, enMouvement: !!anim, zones: v.site ? v.site.zones.map(z => z.id) : [], selection: v.selection, t: v.t,
        // `emprise` : ce qu'on cadre (le bâtiment et les avions présents au dernier cadrage), à l'écran ; `batiment` : le bâtiment seul.
        emprise: b ? C().emprise(v.cam, ecran, b) : null, tient: b ? C().tient(v.cam, ecran, b) : false, murs: C().mursDuFond(v.cam),
        batiment: v.site ? C().emprise(v.cam, ecran, D().boite(v.site, null)) : null, cadre: v.cadre.map(p => ({ x: p.x, y: p.y })),
        etiquettes: v.poses.filter(e => e.vol == null && !e.marque && !e.bulle).map(e => ({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, titre: e.titre, lignes: e.lignes.slice(), compacte: !!e.compacte, ...(e.ton ? { ton: e.ton } : {}) })),
        vols: v.poses.filter(e => e.vol != null).map(e => ({ vol: e.vol, x: e.x, y: e.y, w: e.w, h: e.h, titre: e.titre, lignes: e.lignes.slice(), ton: e.ton || null })),
        circule: c ? { tranche: c.tranche, pousseurs: c.pousseurs.length, tunnels: c.tunnels.slice(), lignes: c.lignes.map(l => ({ ...l })), marques: v.marques.map(m => ({ ...m })),
          chariots: c.chariots.map(o => ({ etat: o.etat, ton: o.ton, service: o.service, atelier: o.atelier ?? null, vol: o.vol ?? null, classe: o.classe ?? null, tunnel: o.tunnel ?? null, enChemin: !!o.enChemin, x: o.x, y: o.y,
            cie: D().compagnieDuChariot(v.journee && v.journee.r, o), couleur: tonDuChariot(o), pastilleCachee: !!(circuleDe && circuleDe.cachees && circuleDe.cachees.has(o)) })),
          vehicules: c.vehicules.map(o => ({ cle: o.cle, camion: o.camion, type: o.type, phase: o.phase, vols: o.vols.slice(), avance: o.avance, x: o.x, y: o.y })),
          avions: c.avions.map(o => ({ id: o.id, depart: o.depart, enRetard: o.enRetard, retard: o.retard, decolle: o.decolle, x: o.x, y: o.y })) } : null,
        aire: v.aire ? { x: v.aire.x, y: v.aire.y, w: v.aire.w, h: v.aire.h, places: v.aire.places.length } : null,
        survol: v.survol ? { ...v.survol } : null, marge: C().margeDe(ecran),
        teintes: { ...(v.teintes || {}) }, goulot: v.goulot ? { service: v.goulot.service, jour: v.goulot.jour, phrase: v.goulot.phrase, zone: (D().zoneDuService(v.site, v.goulot.service) || {}).id || null } : null,
        suivi: v.suivi ? { vol: v.suivi.vol, phrase: v.suivi.phrase, nets: c ? c.chariots.filter(o => LIRE().estDuVol(v.suivi, o)).length : 0, pales: c ? c.chariots.filter(o => !LIRE().estDuVol(v.suivi, o)).length : 0 } : null,
        ilots: v.ilots.map(i => ({ atelier: i.atelier, service: i.service, zone: i.zone, poste: i.poste, tables: i.tables.length, places: i.places.length, echelle: i.echelle })),
        personnes: v.personnes.map(q => ({ atelier: q.atelier, etat: q.etat, ton: q.ton, hors: !!q.hors, enChemin: !!q.enChemin, x: q.x, y: q.y })), noms: v.noms.map(n => n.nom),
        // Les bulles (évolution 40) : celles que la scène veut poser (`voulues`) et celles posées à l'écran ; les détails dessinés à la dernière image.
        bulles: v.bulles ? { voulues: v.bulles.voulues.map(b => ({ ...b })), posees: v.bulles.posees.map(e => ({ id: e.id, etat: e.etat, n: e.n, ...(e.atelier != null ? { atelier: e.atelier } : {}), ...(e.service != null ? { service: e.service, zone: e.zone } : {}), x: e.x, y: e.y, w: e.w, h: e.h, ax: e.ax, ay: e.ay, titre: e.titre, ton: e.ton })) } : { voulues: [], posees: [] },
        details: v.details ? { ...v.details, seuil: ZOOM_DETAILS } : null,
        recouvrements: C().recouvrements(v.poses), images: v.stats.images, msDessin: v.stats.ms, couleurs: v.pal ? { fond: G().css(v.pal.base.fond), zone: G().css(v.pal.base.zone), texte: G().css(v.pal.base.texte), critique: G().css(v.pal.base.critique), repas: G().css(v.pal.base.repas),
          equipement: G().css(v.pal.base.equipement), sale: G().css(v.pal.base.sale), etiquetteCritique: v.pal.melange('etiquette', 'critique', 0.16) } : null };
    }
    /** Où est un point de la scène à l'écran (pour le contrôle) : [X, Y] en pixels de la toile. */
    const ecranDe = (x, y, z) => C().projeter(v.cam, ecran, x, y, z || 0);

    Object.assign(v, { rendre, demander, tourner, incliner, zoomer, deplacer, toutVoir, cadrer, etatVue: etat, ecranDe, sous, toile });
    return v;
  }

  const api = { BANDES, DUREE, TON_SOL, ZOOM_DETAILS, SOCLE, LISERE, DALLE, MARQUES, TEINTE, creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyDirectVue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
