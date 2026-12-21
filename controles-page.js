/* ==========================================================================
 *  « CONTRÔLES » (version 1, évolution 22 d) — deux pages et un panneau en un
 *
 *  « Prêt à simuler ? », « Contrôles détaillés » et le panneau « Problèmes »
 *  disaient la même chose à trois endroits. Ici, une page :
 *    - une ligne d'état : où en est le calcul, le dernier réglage changé et
 *      son heure, un lien vers la Synthèse ;
 *    - trois colonnes, « Bloquant », « À corriger », « Information » : les avis
 *      du registre (avis.js), au même niveau qu'avant. Une colonne vide le dit
 *      en une phrase. Chaque avis a un bouton nommé par sa destination
 *      (« Régler dans Chemins »), qui mène à la page et à l'endroit où il se
 *      règle, et « C'est voulu » quand il en a un. Tous les points se lisent
 *      (PROMPT 45c f : plus d'informations repliées) ; chaque colonne défile
 *      seule.
 *
 *  Rien n'est calculé de plus : la page lit le registre. `destination`,
 *  `bouton`, `etatDuCalcul`, `direDernier`, `colonnes` et `html` sont purs
 *  (testés en Node) ; `PageControles` dessine la page à la place du pas à pas
 *  de unite.js (commun avec la version 2, non modifié).
 * ==========================================================================*/
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  const AV = NODE ? require('./avis.js') : root.OrlyAvis;
  // Évolution 43 (b) : le registre se lit en points, un par constat ; le conseil et les objets derrière « ? ».
  const CS = NODE ? require('./controles-constats.js') : root.OrlyConstats;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pic = (nom, classe) => (root.OrlyIcones ? root.OrlyIcones.ico(nom, classe) : '');

  /** Un service sans temps par vol : il se règle dans la section « Ses temps par vol » de sa fiche. */
  const SANS_TEMPS = new Set(['bareme', 'bareme-classe']);
  /** Le champ de la fiche d'une équipe qui règle un point du calcul (correction 23 c) ; sinon, son premier champ. */
  // Une chaîne manuelle sans son minimum pour tourner (évolution 42) : une valeur à compléter, le bouton mène à son champ.
  // Un handling sans durée pour certaines compagnies (évolution 50) : la grille de ses temps ; l'onglet de sa fiche qui la
  // porte s'ouvre (services-page.js, `viser`).
  const CHAMPS = { personnesMax: 'personnesMax', 'tunnel-personnes': 'tunnel-personnes', 'chaine-minimum': 'personnesMin', 'handling-duree': 'duree' };

  /**
   * Où un avis se règle : la page, et l'endroit dedans.
   * @param {object} p  un avis du registre (`OrlyAvis.lister`)
   * @returns {{page:string, service?:string, equipe?:string, commande?:string, lieu?:string, compagnie?:string}|null}
   *   service  — la fiche de ce service (« Services et équipes »), ou son étape (« Chemins ») ;
   *   equipe   — la fiche de cette équipe ;
   *   commande — la commande à mettre en évidence dans le tableau de l'étape ; dans « Commandes », celle dont la fiche
   *              s'ouvre (évolution 33), avec `fournisseur` : le service dont la case prend le clavier ;
   *   lieu     — un endroit de la page (`temps` : les temps par vol du service ; `supprimes` : les services supprimés) ;
   *   compagnie — le panneau de cette compagnie, dans « Commandes » (évolution 26 d).
   *   `null` : l'avis ne mène nulle part ailleurs (il se lit ici).
   */
  function destination(p) {
    if (!p) return null;
    // Ce que la journée montre est un résultat : il se lit dans la Synthèse — sur la ligne de son service (correction 23 c).
    if (p.page === 'j-chiffres') return { page: 'j-chiffres', ...(p.vu ? { service: p.vu } : {}) };
    if (p.fantome) return { page: 'mu-services', lieu: 'supprimes' };
    if (p.lien) return { page: 'u-liens' };
    // Un lien de fournisseur se règle dans la fiche d'une commande (évolution 33 ; avant, « Chemins › Fournisseurs ») :
    // celle de la première commande que le point nomme.
    if (p.fournisseur) return { page: 'mu-commandes', ...((p.classes || []).length ? { commande: p.classes[0], ...(p.service ? { fournisseur: p.service } : {}) } : {}) };
    // Des commandes sans équipe à plusieurs étapes de leur chemin (correction 23 c) : la première étape en cause.
    if (p.groupe && (p.etapes || []).length) return { page: 'mu-flux', service: p.etapes[0], commande: (p.classes || [])[0] || undefined };
    // Une étape du chemin que personne ne prépare : l'équipe d'une commande à une étape se choisit dans « Chemins ».
    if (p.code === 'parcours-trou' && p.service) return { page: 'mu-flux', service: p.service, commande: (p.classes || [])[0] || undefined };
    // Une commande « à compléter » (évolution 26 c) : ses équipes se choisissent dans « Chemins », à la première étape de
    // son chemin.
    if (p.aCompleter && p.commande) return { page: 'mu-flux', ...(p.service ? { service: p.service } : {}), commande: p.commande };
    // Un point de l'organisation d'avant sur un service d'un chemin (PROMPT 45c e ; « Points à regarder ici », sur la page
    // « Chemins ») : le chemin qui y passe, sur cette étape.
    if (p.page === 'mu-flux' && p.service) return { page: 'mu-flux', service: p.service };
    // Une compagnie de la liste (évolution 26 d) : son panneau, dans « Commandes ».
    if (p.compagnie && p.page === 'mu-commandes') return { page: 'mu-commandes', compagnie: p.compagnie };
    // Un service sans temps par vol : la section de ses temps — et le champ de la commande, quand le point la nomme.
    if (SANS_TEMPS.has(p.code) && p.service) return { page: 'mu-services', service: p.service, lieu: 'temps', ...((p.classes || []).length ? { commande: p.classes[0] } : {}) };
    // Une plonge qui lave de deux façons (évolution 49 d) : « Comment se compte le lavage ? », dans la fiche de son service.
    if (p.code === 'plonge-mixte' && p.service) return { page: 'mu-services', service: p.service, lieu: 'lavage' };
    // Un point d'une équipe : sa fiche — sur la case de la commande cochée hors de son chemin, ou sur le champ en cause.
    if (p.equipe) return { page: 'mu-services', equipe: p.equipe, ...(p.service ? { service: p.service } : {}),
      ...(p.code === 'hors-parcours' && (p.classes || []).length ? { commande: p.classes[0] } : {}), ...(CHAMPS[p.code] ? { champ: CHAMPS[p.code] } : {}) };
    if (p.service) return { page: 'mu-services', service: p.service };
    // Un point de la page « Calage » (évolution 32, seconde moitié) : le panneau qui le règle (un calage, un mois, les rôles).
    if (p.page === 'rg-calage') return { page: 'rg-calage', ...(p.lieu ? { lieu: p.lieu } : {}) };
    // Un point d'une section de « Réglages » (évolution 38 : le décalage des vols) : la page, sur cette section.
    // Évolution 43 (b) : « Repas prêts … avant le départ » y mène sur son champ (`champ`).
    if (p.page === 'rg-simulation') return { page: 'rg-simulation', ...(p.lieu ? { lieu: p.lieu } : {}), ...(p.champ ? { champ: p.champ } : {}) };
    // « Vos services et leurs équipes », et le point bloquant quand il sait ses services : le premier service à compléter.
    if (p.etape && (p.services || []).length && p.services[0] != null) return { page: 'mu-services', service: p.services[0] };
    if (!p.page || p.page === 'mu-pas') return null;
    return { page: p.page };
  }

  /**
   * Le bouton d'un avis, nommé par sa destination : « Régler dans Chemins » ; une information se lit (« Voir dans
   * Synthèse »). Un point qui nomme son bouton (`bouton`, retouche 40.1 b : « Programme des vols ») le garde.
   */
  function bouton(p, nomPage) {
    const d = destination(p); if (!d) return null;
    if (p.bouton) return { ...d, texte: String(p.bouton) };
    const nom = typeof nomPage === 'function' ? nomPage(d.page) : d.page;
    return { ...d, texte: (AV.estProbleme(p) ? 'Régler dans ' : 'Voir dans ') + nom };
  }

  /**
   * Les boutons d'un avis (correction 23 c) : le sien, le plus souvent. Un point qui porte sur plusieurs services en a
   * un par service, au nom du service : chacun ouvre la fiche de ce service. Des commandes sans équipe à plusieurs étapes
   * de leur chemin en ont deux : choisir leurs équipes (la première étape en cause), ou leur donner un autre chemin (la
   * section « Qui le suit » du chemin).
   * @returns {Array<{page:string, texte:string, service?:string, equipe?:string, commande?:string, lieu?:string, chemin?:string}>}
   */
  function boutons(p, nomPage) {
    const b = bouton(p, nomPage); if (!b) return [];
    if (p.groupe) {
      const un = (p.classes || []).length < 2;
      return [{ ...destination(p), texte: un ? 'Choisir ses équipes' : 'Choisir leurs équipes' },
        { page: 'mu-flux', chemin: p.chemin, commande: (p.classes || [])[0], lieu: 'suivi', texte: un ? 'Lui donner un autre chemin' : 'Leur donner un autre chemin' }];
    }
    const services = p.etape ? (p.services || []).filter(x => x != null) : [];
    if (services.length > 1) return services.map(id => ({ page: 'mu-services', service: id, texte: String((p.nomsServices || [])[p.services.indexOf(id)] || id) }));
    return [b];
  }

  /** Où en est le calcul : `ok` (à jour), `vide` (rien à calculer), `arret` (un point bloquant l'arrête). */
  function etatDuCalcul(r) { return !r ? 'vide' : r.ok === false ? 'arret' : (r.lots || []).length ? 'ok' : 'vide'; }
  const ETATS = {
    ok: 'Le calcul est à jour',
    vide: 'Rien à calculer : aucune équipe ne prépare encore de commande',
    arret: 'Le calcul est arrêté par un point bloquant'
  };

  /** Ce qu'un historique règle, dit en clair (quand le changement n'a rien annoncé). Évolution 37 : les horaires des
   *  vols et les seuils d'alerte ont eux aussi leur historique (reglages-defaire.js). */
  const DOMAINES = { cases: 'les équipes et les chemins', bareme: 'les temps par vol et les réglages', liens: 'les liens entre services', plan: 'le plan',
    horaires: 'les horaires des vols', seuils: 'les seuils d’alerte' };
  const deux = n => String(n).padStart(2, '0');
  /** Un mot, compté comme la charte le compte (tests/lire-charte.cjs). */
  const MOT = /[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu;
  const nMots = t => (String(t).match(MOT) || []).length;
  /** La ligne du dernier réglage tient en moins de douze mots (évolution 37, PROMPT 45e ; charte, règle 8). */
  const MOTS_DE_LA_LIGNE = 11;
  /** Au-delà, même un texte de peu de mots se coupe : la ligne tient sur la page. */
  const SIGNES_DE_LA_LIGNE = 160;
  /** `texte` coupé après ses `n` premiers mots, « … » au bout (la ponctuation qui finissait le dernier gardé s'en va) ;
   *  de `n` mots ou moins, tel quel. */
  function couperMots(texte, n) {
    const re = new RegExp(MOT.source, 'gu');
    let m, k = 0, fin = 0;
    while ((m = re.exec(texte))) {
      if (k === n) return texte.slice(0, fin).replace(/[\s.,;:!?…«»–—-]+$/u, '') + '…';
      k++; fin = m.index + m[0].length;
    }
    return texte;
  }
  /**
   * Le dernier réglage changé, et son heure : « Dernier réglage changé à 14:32 : … ». Un autre jour, sa date.
   * Évolution 37 (PROMPT 45e) : la ligne tient en moins de douze mots ; un texte plus long se coupe, « … » au bout. Le
   * texte entier (`o.entier`) se lit derrière le « ? » de la page (`PageControles.aideDernier`).
   * @param {{a:number, texte?:string, domaine?:string}|null} d
   * @param {number} maintenant
   * @param {{entier?:boolean}} [o]
   */
  function direDernier(d, maintenant, o = {}) {
    if (!d || !Number.isFinite(d.a)) return 'Aucun réglage changé dans ce navigateur pour l’instant.';
    const t = new Date(d.a), n = new Date(Number.isFinite(maintenant) ? maintenant : d.a);
    const memeJour = t.getFullYear() === n.getFullYear() && t.getMonth() === n.getMonth() && t.getDate() === n.getDate();
    const quand = (memeJour ? '' : 'le ' + deux(t.getDate()) + '/' + deux(t.getMonth() + 1) + ' ') + 'à ' + deux(t.getHours()) + ':' + deux(t.getMinutes());
    const quoi = String(d.texte || '').trim() || DOMAINES[d.domaine] || '';
    const debut = 'Dernier réglage changé ' + quand;
    if (!quoi) return debut + '.';
    if (o.entier) return debut + ' : ' + quoi;
    const court = couperMots(quoi, Math.max(1, MOTS_DE_LA_LIGNE - nMots(debut)));
    return debut + ' : ' + (court.length > SIGNES_DE_LA_LIGNE ? court.slice(0, SIGNES_DE_LA_LIGNE - 1) + '…' : court);
  }

  const VIDES = {
    // PROMPT 45c (f) : court, comme les deux autres ; ce qu'est un point bloquant se lit sous le titre de la colonne, et la
    // phrase d'avant derrière le « ? » de la page (index.html).
    bloquant: 'Rien de bloquant.',
    corriger: 'Rien à corriger.',
    information: 'Aucune information.'
  };

  /** Les trois colonnes, du bloquant à l'information, chacune avec ses avis (et leur rang dans le registre). */
  function colonnes(liste) {
    return AV.NIVEAUX.map(nv => ({ niveau: nv, avis: (liste || []).map((p, i) => ({ p, i })).filter(x => x.p.niveau === nv.id) }));
  }

  /** L'endroit où une page s'ouvre quand l'avis n'en dit pas plus : la liste des chemins. */
  const LIEUX = { 'mu-flux': 'liste' };
  /** Le premier geste d'une page ou d'un endroit, quand elle n'a pas pris le clavier d'elle-même : dans l'ordre, le premier présent. */
  /** Les endroits où le clavier va sur ce geste même si la page l'a posé ailleurs (sur leur entrée, dans la liste) : le
   *  premier geste du panneau des services supprimés. */
  const IMPOSES = new Set(['supprimes']);
  const PREMIERS = {
    supprimes: ['#mu-services .se-supprimes button', '#mu-services .se-supprimes select', '#mu-services .se-vers-supprimes'],
    'u-liens': ['#fc-alertes button', '#fc-alertes'],
    'v-programme': ['#imp-vols', '.vp-importer'],
    'mu-flux': ['#mu-flux .ch-liste .mu-svc.actif', '#mu-flux .ch-liste .mu-svc'],
    // « Réglages › Horaires des vols » (évolution 38) : le curseur du décalage.
    horaires: ['#view-reglages #shift'],
    // Évolution 43 (b) : « Repas prêts combien de minutes avant le départ ? », un champ de la même section.
    delai: ['#view-reglages #loadDelay']
  };

  /** La raison d'un bouton grisé, en lecture seule, quand la page n'en donne pas. */
  const MOT_FERME = 'Paramétrage verrouillé';

  /** Le texte du bouton d'un point groupé qui n'a pas d'endroit où mener : ses objets se règlent ici, dans la liste du
   *  panneau (évolution 43 b). */
  const UN_PAR_UN = 'Régler un par un';
  /** Le nom du « ? » d'un point, pour qui ne voit pas la page. */
  const nomDeLAide = pt => 'Pourquoi, et quoi faire : ' + pt.constat;

  /** Les contrôles d'un avis — un bouton qui mène, un geste fait ici, « C'est voulu » —, en HTML, et s'il en grise un. */
  function controlesDeLAvis(p, i, bs, o) {
    const verrou = !!o.verrou, ferme = pg => verrou && typeof o.ferme === 'function' && !!o.ferme(pg);
    const gris = ` disabled aria-describedby="${o.raison}"`;
    const plein = k => o.plein && !k;
    const aller = ({ b, k }) => `<button type="button" class="${o.liens ? 'lien-discret ct-lien' : 'btn btn-sm' + (plein(k) ? ' btn-play' : '')}" data-ct-aller="${i}"${k ? ` data-ct-geste="${k}"` : ''} data-ct-page="${esc(b.page)}"${ferme(b.page) ? gris : ''}>${esc(b.texte)} →</button>`;
    // Un geste qui se fait ici (évolution 26) : il écrit un réglage, grisé en lecture seule. Le premier d'un point bloquant
    // est plein, comme un bouton qui mène ailleurs.
    const gestes = o.gestes ? p.gestes || [] : [];
    const geste = (g, k) => g.choix
      ? `<label class="ct-choix"><span>${esc(g.texte)}</span><select data-ct-action="${esc(g.action)}" data-ct-point="${i}"${verrou ? gris : ''}><option value="">choisir…</option>${
        g.choix.map(c => `<option value="${esc(c.valeur)}">${esc(c.texte)}</option>`).join('')}</select></label>`
      : `<button type="button" class="btn btn-sm${o.plein && !k && !bs.length ? ' btn-play' : ''}" data-ct-action="${esc(g.action)}" data-ct-point="${i}"${g.valeur != null ? ` data-ct-valeur="${esc(g.valeur)}"` : ''}${verrou ? gris : ''}>${esc(g.texte)}</button>`;
    const voulu = o.voulu && p.voulu;
    const html = bs.map(aller).join('') + gestes.map(geste).join('') + (voulu
      ? `<button type="button" class="btn btn-sm" data-ct-voulu="${esc(p.voulu)}"${verrou ? gris : ''} aria-label="${esc(AV.VOULU + ' (' + p.voulu + ')')}" title="${esc(AV.VOULU)}">C’est voulu</button>` : '');
    return { html, grise: bs.some(x => ferme(x.b.page)) || (verrou && (gestes.length > 0 || !!voulu)) };
  }

  /** Les points de la page (`OrlyConstats.points`), un par constat. */
  function pointsDe(liste, o = {}) { return CS.points(liste || [], o.noms || {}); }

  /**
   * La page.
   * @param {Array} liste  le registre (`OrlyAvis.lister`)
   * @param {{etat:string, dernier:object|null, maintenant:number, nomPage:Function, verrou?:boolean, ferme?:Function, motFerme?:string,
   *   noms?:object, ouvert?:string}} o
   *   verrou   — la lecture seule (évolution 23 d) : la page se lit en entier, mais rien ne s'y règle. Un bouton qui mène
   *              à une page fermée (`ferme(page)`) et « C'est voulu » sont grisés ; leur raison (`motFerme`) les suit,
   *              une fois par point. Un bouton qui mène à un résultat marche. Sans `verrou`, la page d'avant.
   *   noms     — de quoi nommer l'objet d'un point (`OrlyConstats.points`) ; ouvert — la clé du point dont le panneau est
   *              ouvert (son « ? » le dit).
   *   Évolution 43 (b) : un point par constat (controles-constats.js). À l'écran, son constat, son bouton (le premier objet,
   *   pour un point groupé), et son « ? » ; ses gestes et « C'est voulu » quand il n'a qu'un objet — sinon, dans la liste
   *   du panneau (`panneau`).
   */
  function html(liste, o = {}) {
    const etat = ETATS[o.etat] ? o.etat : 'vide';
    const pts = pointsDe(liste, o);
    const point = (pt, j) => {
      const i = pt.avis[0], p = liste[i], groupe = CS.estGroupe(pt);
      // Le premier bouton d'un point bloquant est plein ; ceux d'un point à corriger ou d'une information, et les suivants
      // (un autre service, un autre geste), sont des boutons de carte (correction 24 d). Un point groupé mène à son premier
      // objet (évolution 43 b) ; sans endroit où mener, ses objets se règlent dans la liste du panneau.
      const bloquant = (AV.NIVEAUX.some(n => n.id === pt.niveau) ? pt.niveau : AV.NIVEAUX[0].id) === 'bloquant';
      const premier = groupe ? bouton(p, o.nomPage) : null;
      const bs = groupe ? (premier ? [{ b: premier, k: 0 }] : []) : boutons(p, o.nomPage).map((b, k) => ({ b, k }));
      const c = controlesDeLAvis(p, i, bs, { ...o, raison: 'ct-raison-' + i, plein: bloquant, gestes: !groupe, voulu: !groupe });
      const ici = groupe && !bs.length && pt.rangees.some(r => { const x = liste[r.i]; return (x.gestes || []).length || x.voulu; });
      const ouvert = o.ouvert === pt.cle;
      // Le « ? » suit le constat, sur sa ligne : il ouvre le panneau du point.
      return `<li class="ct-point" data-ct-point="${i}" data-ct-cle="${esc(pt.cle)}"${groupe ? ` data-ct-objets="${pt.n}"` : ''}><div class="ct-corps ct-constat"><b>${esc(pt.constat)}</b><button type="button" class="btn btn-sm ct-aide" data-ct-aide="${esc(pt.cle)}" aria-pressed="${ouvert}" aria-controls="ct-panneau" aria-label="${esc(nomDeLAide(pt))}" title="Pourquoi, et quoi faire">?</button></div>
        <div class="ct-gestes">${c.html}${ici ? `<button type="button" class="btn btn-sm${bloquant ? ' btn-play' : ''}" data-ct-ouvrir="${esc(pt.cle)}">${UN_PAR_UN} →</button>` : ''}${
          c.grise ? `<small class="ct-raison" id="ct-raison-${i}">${esc(o.motFerme || MOT_FERME)}</small>` : ''}</div></li>`;
    };
    // Tous les points se lisent, sans repli (PROMPT 45c f) : la colonne défile dans sa zone (controles-page.css).
    const colonne = nv => {
      const l = pts.filter(pt => pt.niveau === nv.id);
      return `<section class="ct-niveau ${nv.id}${l.length ? '' : ' vide'}" data-ct-niveau="${nv.id}" aria-labelledby="ct-t-${nv.id}">
        <h3 id="ct-t-${nv.id}">${pic(nv.ico)}<span>${esc(nv.nom)}</span><span class="ct-n">${l.length}</span></h3>
        <p class="ct-dit">${esc(nv.dit)}</p>
        <div class="ct-liste">${l.length ? `<ul class="ct-points">${l.map(point).join('')}</ul>` : `<p class="ct-vide">${pic('check', 'ico-texte')}${esc(VIDES[nv.id])}</p>`}</div>
      </section>`;
    };
    // La ligne d'état : trois choses côte à côte (pas un paragraphe).
    return `<div class="ct-etat ${etat}" data-ct-etat="${etat}" role="group" aria-label="État du calcul"><span class="ct-calcul"><span class="ct-voyant" aria-hidden="true"></span>${esc(ETATS[etat])}</span>
        <span class="ct-dernier">${esc(direDernier(o.dernier, o.maintenant))}</span>
        <button type="button" class="lien-discret ct-synthese" data-page="j-chiffres">Voir la Synthèse →</button></div>
      <div class="ct-cadre">${AV.NIVEAUX.map(colonne).join('')}</div>`;
  }

  /**
   * Le panneau d'un point (évolution 43 b ; charte, règle 7) : son constat, son conseil (quoi faire et pourquoi), et la
   * liste de ses objets, chacun avec le texte d'avant, son lien vers l'endroit qui le règle, ses gestes et « C'est voulu ».
   * @param {object} pt  un point (`OrlyConstats.points`)
   * @param {Array} liste  le registre
   * @param {object} o  comme `html`
   */
  function panneau(pt, liste, o = {}) {
    const rangee = (r, j) => {
      const p = liste[r.i], tous = boutons(p, o.nomPage);
      const bs = r.k === null ? tous.map((b, k) => ({ b, k })) : (tous[r.k] ? [{ b: tous[r.k], k: r.k }] : []);
      const c = controlesDeLAvis(p, r.i, bs, { ...o, raison: 'ct-pr-' + j, liens: true, gestes: r.k === null, voulu: r.k === null });
      const texte = r.k === null ? `<span class="ct-objet-texte">${esc(r.texte)}</span>` : `<span class="ct-objet-texte"><b>${esc(r.nom)}</b></span>`;
      return `<li class="ct-objet" data-ct-objet="${j}" data-ct-avis="${r.i}">${texte}<div class="ct-gestes">${c.html}${
        c.grise ? `<small class="ct-raison" id="ct-pr-${j}">${esc(o.motFerme || MOT_FERME)}</small>` : ''}</div></li>`;
    };
    const nv = AV.NIVEAUX.find(n => n.id === pt.niveau) || AV.NIVEAUX[0];
    return `<div class="vp-regles-tete"><h2 id="ct-panneau-titre" tabindex="-1">${esc(pt.constat)}</h2><button type="button" class="btn btn-sm page-aide-fermer" id="ct-panneau-fermer" data-ct-fermer title="Fermer (Échap)">Fermer</button></div>
      <p class="ct-niveau-dit">${pic(nv.ico)}<span>${esc(nv.nom)}</span></p>
      <p class="ct-conseil">${esc(pt.conseil)}</p>${pt.precisions.map(x => `<p class="ct-precision">${esc(x)}</p>`).join('')}
      <h3 class="ct-objets-titre">${pt.rangees.length > 1 ? esc('Un par un (' + pt.rangees.length + ')') : 'Le détail'}</h3>
      <ul class="ct-objets">${pt.rangees.map(rangee).join('')}</ul>`;
  }

  const api = { destination, bouton, boutons, etatDuCalcul, direDernier, couperMots, colonnes, pointsDe, html, panneau, UN_PAR_UN };
  if (NODE) { module.exports = api; return; }
  const Base = (root.OrlyCheminsPage && root.OrlyCheminsPage.PageChemins) || (root.OrlyServicesPage && root.OrlyServicesPage.PageServices) || (root.OrlyUnite && root.OrlyUnite.MonUnite);
  if (!Base) { root.OrlyControlesPage = api; return; }

  /**
   * La page de l'unité, en version 1 : « Contrôles » y remplace le pas à pas. L'adaptateur ajoute :
   *   avis()            — le registre des avis ;
   *   dernierReglage()  — le dernier réglage changé ({a, texte, domaine}), ou rien ;
   *   voulu(compagnie)  — retenir qu'une compagnie n'a pas de chargement, et que c'est voulu ;
   *   nomPage(id)       — le nom d'une page ;
   *   aller(page, lieu) — ouvrir une page, à un endroit ;
   *   compagnie(nom)    — « Commandes », le panneau de cette compagnie ouvert (évolution 26 d) ;
   *   verrou()          — facultatif : vrai en lecture seule (évolution 23 d) — la page se lit, ses gestes sont grisés ;
   *   ferme(page)       — facultatif : la page ne s'ouvre pas ; motFerme : la raison dite sous un bouton grisé.
   *   Évolution 43 (b), facultatifs :
   *   noms()            — de quoi nommer l'objet d'un point ({nomEquipe, nomService, libelle}) ;
   *   fermerAutres()    — fermer les autres panneaux à côté (le « ? » de la page) : un seul panneau à la fois.
   */
  class PageControles extends Base {
    constructor(a) {
      super(a);
      this.lierControles();
      this.lierPanneau();
    }

    /** Les options du rendu : les mêmes pour la page et pour son panneau. */
    optionsDuRendu() {
      return { etat: etatDuCalcul(this.at.resultat), dernier: this.a.dernierReglage ? this.a.dernierReglage() : null,
        maintenant: Date.now(), nomPage: this.a.nomPage, verrou: this.verrouille(), ferme: this.a.ferme, motFerme: this.a.motFerme,
        noms: this.a.noms ? this.a.noms() : {}, ouvert: this.panneauOuvert || null };
    }

    /** « Contrôles », à la place du pas à pas (`#mu-pas`). Le panneau ouvert suit : il se refait, ou se ferme quand son
     *  point n'est plus là (évolution 43 b). */
    rendrePas() {
      const box = root.document.getElementById('mu-pas'); if (!box) return;
      const liste = this.a.avis ? this.a.avis() : [], o = this.optionsDuRendu();
      this.avisMontres = liste;
      this.pointsMontres = pointsDe(liste, o);
      if (this.panneauOuvert && !this.pointsMontres.some(pt => pt.cle === this.panneauOuvert)) { this.fermerPanneau(false); o.ouvert = null; }
      this.poser(box, html(liste, o));
      if (this.panneauOuvert) this.rendrePanneau();
    }

    /* ---- le panneau d'un point (évolution 43 b ; charte, règle 7) -------------------------------------------------- */

    /** Le panneau à côté, dans la page (#ct-panneau, index.html). */
    elPanneau() { return root.document.getElementById('ct-panneau'); }

    /** Le point dont le panneau est ouvert, dans les points montrés. */
    pointOuvert() { return (this.pointsMontres || []).find(pt => pt.cle === this.panneauOuvert) || null; }

    /** Refait le contenu du panneau ouvert ; le clavier, s'il y était, revient sur son titre. */
    rendrePanneau() {
      const el = this.elPanneau(), pt = this.pointOuvert(); if (!el || !pt) return;
      const avant = root.document.activeElement, dedans = !!(avant && el.contains(avant) && avant !== el);
      el.innerHTML = panneau(pt, this.avisMontres || [], this.optionsDuRendu());
      if (dedans && !el.contains(root.document.activeElement)) { const t = el.querySelector('#ct-panneau-titre'); if (t) t.focus({ preventScroll: true }); }
    }

    /** Ouvre le panneau d'un point (sa clé) : les autres panneaux à côté se ferment, le clavier va sur son titre. */
    ouvrirPanneau(cle) {
      const el = this.elPanneau(); if (!el || !(this.pointsMontres || []).some(pt => pt.cle === cle)) return;
      if (this.a.fermerAutres) this.a.fermerAutres();
      this.panneauOuvert = cle;
      el.hidden = false; root.document.body.classList.add('avec-panneau-controle');
      this.rendrePanneau();
      this.majAides();
      const t = el.querySelector('#ct-panneau-titre'); if (t) t.focus({ preventScroll: true });
    }

    /** Ferme le panneau ; avec `rendre`, le clavier revient au « ? » de son point. */
    fermerPanneau(rendre) {
      const el = this.elPanneau(), cle = this.panneauOuvert;
      this.panneauOuvert = null;
      if (el) { el.hidden = true; el.innerHTML = ''; }
      root.document.body.classList.remove('avec-panneau-controle');
      this.majAides();
      if (rendre && cle) { const b = this.aideDe(cle); if (b) b.focus({ preventScroll: true }); }
    }

    /** Le « ? » d'un point, par sa clé. */
    aideDe(cle) { return [...root.document.querySelectorAll('#mu-pas [data-ct-aide]')].find(b => b.dataset.ctAide === cle) || null; }

    /** Chaque « ? » dit si son panneau est ouvert. */
    majAides() { for (const b of root.document.querySelectorAll('#mu-pas [data-ct-aide]')) b.setAttribute('aria-pressed', String(b.dataset.ctAide === this.panneauOuvert)); }

    /** Échap ferme le panneau, depuis le panneau ou depuis un « ? » ; il se ferme aussi quand la page change. */
    lierPanneau() {
      const d = root.document;
      d.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !this.panneauOuvert || !e.target.closest) return;
        if (!e.target.closest('#ct-panneau, #mu-pas [data-ct-aide]')) return;
        if (e.target.closest('input, textarea')) return;
        e.stopPropagation(); this.fermerPanneau(true);
      });
      if (typeof root.MutationObserver === 'function')
        new root.MutationObserver(() => { if (this.panneauOuvert && d.body.dataset.sous !== 'mu-pas') this.fermerPanneau(false); })
          .observe(d.body, { attributes: true, attributeFilter: ['data-sous'] });
    }

    /** Le dernier réglage changé, son texte entier : le « ? » de la page le montre (évolution 37), la ligne d'état le
     *  coupe à moins de douze mots. */
    aideDernier() {
      return '<p>' + esc(direDernier(this.a.dernierReglage ? this.a.dernierReglage() : null, Date.now(), { entier: true })) + '</p>';
    }

    /** Un geste d'un point, fait ici : c'est la page qui le fait (`a.geste`). En lecture seule, rien. */
    faireGeste(el, valeur) {
      if (this.verrouille() || !this.a.geste) return;
      const p = (this.avisMontres || [])[+el.dataset.ctPoint];
      this.a.geste(el.dataset.ctAction, valeur, p);
    }

    /** La lecture seule est-elle en marche ? C'est la page qui le sait. */
    verrouille() { return !!(this.a.verrou && this.a.verrou()); }

    /**
     * Mène là où l'avis se règle : la page, puis l'endroit dedans — le clavier sur ce qui le règle (correction 23 c).
     * `k` : le rang du bouton, pour un avis qui en a plusieurs. En lecture seule, une page fermée ne s'ouvre pas.
     */
    allerAvis(p, k = 0) {
      const d = boutons(p, this.a.nomPage)[k] || destination(p); if (!d) return;
      if (this.verrouille() && this.a.ferme && this.a.ferme(d.page)) return;
      // Le panneau d'un point se ferme avant le saut : le clavier ne reste pas sur un lien qu'on ne voit plus.
      if (this.panneauOuvert) this.fermerPanneau(false);
      this.menerA(d);
      this.clavierDansLaPage(d);
    }

    /** La page et l'endroit d'une destination (`destination`, `boutons`). */
    menerA(d) {
      if (d.page === 'mu-flux' && d.lieu === 'suivi' && this.ouvrirSuivi) return this.ouvrirSuivi(d.chemin, d.commande);
      if (d.page === 'mu-flux' && d.service) return this.commandeOuService(d);
      if (d.page === 'mu-commandes' && d.compagnie && this.a.compagnie) return this.a.compagnie(d.compagnie);
      if (d.page === 'mu-commandes' && d.commande && this.a.commande) return this.a.commande(d.commande, d.fournisseur ? { fournisseur: d.fournisseur } : undefined);
      if (d.page === 'j-chiffres' && d.service && this.a.resultats) return this.a.resultats(d.service);
      if (d.page === 'mu-services' && d.equipe && this.ouvrirEquipe && this.etat.ateliers.some(a => a.id === d.equipe))
        return void (this.viser ? this.viser({ genre: d.commande ? 'cocher' : 'equipe', equipe: d.equipe, commande: d.commande, champ: d.champ }) : this.ouvrirEquipe(d.equipe));
      if (d.page === 'mu-services' && d.service) {
        if (this.viser && d.lieu !== 'supprimes') return void this.viser({ genre: d.lieu === 'temps' || d.lieu === 'lavage' ? d.lieu : 'service', service: d.service, commande: d.commande });
        this.ouvrir(d.service); if (d.lieu && this.allerA) this.allerA(d.lieu); return;
      }
      if (this.a.aller) this.a.aller(d.page, d.lieu || LIEUX[d.page]); else this.a.page(d.page);
    }

    /**
     * Après le saut, le clavier est dans la page ouverte : sur ce qui règle le point quand la page l'y a mis ; sinon sur
     * son premier geste (`PREMIERS`), ou sur la page elle-même. Il ne reste jamais sur le bouton qu'on vient de quitter.
     */
    clavierDansLaPage(d) {
      const doc = root.document, a = doc.activeElement;
      // Un champ nommé (évolution 43 b : « Repas prêts … avant le départ ») prend le clavier, où que la page l'ait mis.
      const champ = d.champ && PREMIERS[d.champ] ? d.champ : null;
      if (!champ && !IMPOSES.has(d.lieu) && a && a !== doc.body && a.getClientRects().length && !a.closest('#mu-pas')) return;
      const cible = (PREMIERS[champ] || PREMIERS[d.lieu] || PREMIERS[d.page] || []).map(sel => doc.querySelector(sel)).find(e => e && e.getClientRects().length) || doc.getElementById('workspace');
      if (!cible) return;
      if (!cible.matches('button, a[href], input, select, textarea, summary, [tabindex]')) cible.tabIndex = -1;
      cible.focus({ preventScroll: true });
    }

    /** Une étape du chemin sans équipe : le chemin de la commande, sur cette étape ; sans commande, le premier chemin qui y passe. */
    commandeOuService(d) {
      if (d.commande && this.chemin) return this.chemin(d.commande, d.service);
      const P = root.MoteurProduction, p = (this.etat.parcours || []).find(x => P.servicesDuParcours(x).includes(d.service));
      if (p && this.ouvrirFlux) return this.ouvrirFlux(p.id, d.service);
      this.a.page('mu-flux');
    }

    lierControles() {
      const d = root.document;
      d.addEventListener('click', e => {
        const box = e.target.closest && e.target.closest('#mu-pas, #ct-panneau'); if (!box) return;
        // Le « ? » d'un point ouvre son panneau, ou le ferme ; « Régler un par un » l'ouvre ; « Fermer » le ferme (évolution 43 b).
        const aide = e.target.closest('[data-ct-aide]');
        if (aide) return void (this.panneauOuvert === aide.dataset.ctAide ? this.fermerPanneau(true) : this.ouvrirPanneau(aide.dataset.ctAide));
        const ouvrir = e.target.closest('[data-ct-ouvrir]');
        if (ouvrir) return void this.ouvrirPanneau(ouvrir.dataset.ctOuvrir);
        if (e.target.closest('[data-ct-fermer]')) return void this.fermerPanneau(true);
        const v = e.target.closest('[data-ct-voulu]');
        if (v) {
          // En lecture seule, le bouton est grisé ; appelé quand même, il ne retient rien.
          if (this.verrouille()) return;
          // « C'est voulu » : le choix se retient, l'avis part ; le clavier reste dans la page (dans le panneau, s'il y était :
          // `rendrePanneau` le met sur son titre).
          const panneau = box.id === 'ct-panneau';
          if (this.a.voulu && this.a.voulu(v.dataset.ctVoulu) === true) setTimeout(() => {
            if (panneau && this.panneauOuvert) { const t = d.getElementById('ct-panneau-titre'); if (t && !d.getElementById('ct-panneau').contains(d.activeElement)) t.focus(); return; }
            const b = d.querySelector('#mu-pas .ct-point button, #mu-pas .ct-synthese'); if (b) b.focus();
          }, 0);
          return;
        }
        const b = e.target.closest('[data-ct-aller]');
        if (b) return this.allerAvis((this.avisMontres || [])[+b.dataset.ctAller], +b.dataset.ctGeste || 0);
        // Un geste qui se fait ici (évolution 26) : « En faire ma liste », « L'ajouter », « L'ignorer »…
        const g = e.target.closest('button[data-ct-action]');
        if (g) this.faireGeste(g, g.dataset.ctValeur || '');
      });
      // Un geste à choisir dans une liste (« La rattacher à… ») : il se fait au choix.
      d.addEventListener('change', e => {
        const s = e.target.closest && e.target.closest('#mu-pas select[data-ct-action], #ct-panneau select[data-ct-action]');
        if (s && s.value) this.faireGeste(s, s.value);
      });
    }
  }

  root.OrlyControlesPage = { ...api, PageControles };
})(typeof window !== 'undefined' ? window : globalThis);
