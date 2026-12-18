/* ==========================================================================
 *  LA FICHE D'UNE ÉQUIPE DE HANDLING, EN TROIS ONGLETS (version 1, évolution 50 — PROMPT 59)
 *  ------------------------------------------------------------------------
 *  Dans « Services et équipes », la fiche d'une équipe de handling prend trois
 *  onglets, avec la barre de la fiche d'un service (`OrlyFichesAide.barre`) :
 *  « Chargement », « Temps par compagnie », « Réglages avancés ». Un onglet
 *  vide ne se montre pas ; l'onglet choisi vaut pour la visite de la fiche.
 *  Les trois corps sont dans la page, les autres cachés : un lien venu
 *  d'ailleurs (un point de « Contrôles ») trouve son champ, et l'onglet qui le
 *  porte s'ouvre (`ongletDe`).
 *  Rien ne se réécrit : les blocs viennent de la fiche d'avant (ateliers.js,
 *  `ficheHandling`, marqués `data-fh`), et les champs de l'équipe de sa carte ;
 *  ils changent de place avec leurs attributs, les mêmes gestes écrivent les
 *  mêmes clés. Les fonctions sans navigateur se testent sous Node.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Les trois onglets, dans l'ordre : [clé, titre]. */
  const ONGLETS = Object.freeze([['chargement', 'Chargement'], ['temps', 'Temps par compagnie'], ['avance', 'Réglages avancés']]);
  /** « Comment il charge » : les deux choix, sur la clé `handling24h` ([valeur, libellé]). */
  const MODES = Object.freeze([['ordre', 'dans l’ordre des départs'], ['24h', '24 h/24, en tournées']]);
  /** Le handling travaille le jour J des vols : le champ « Jour », grisé, ne disait que cela. */
  const JOUR = 'Le handling travaille le jour J des vols, jamais la veille.';

  /** Le choix de « Comment il charge » d'une équipe : '24h' si `handling24h` vaut vrai, sinon 'ordre'. */
  const modeDe = a => (a && a.handling24h === true ? '24h' : 'ordre');

  /**
   * L'onglet où va un champ de la carte de l'équipe (son `data-at-champ`), selon le mode : le nom dans « Chargement » ;
   * l'heure d'arrivée avec « Au plus tôt, avant le départ » dans « Chargement » quand il charge dans l'ordre des départs
   * (elle borne ses vols), dans « Réglages avancés » en 24 h/24 (les tournées ne l'attendent pas) ; de même ses
   * personnes, qu'il ne compte pas en 24 h/24 ; le service, le type et le poste de la vue en direct dans « Réglages
   * avancés ». `null` : un champ qui ne se montre plus (le jour, grisé : il dit `JOUR`).
   */
  function placeDe(champ, h24) {
    if (champ === 'nom') return 'chargement';
    if (champ === 'debut' || champ === 'personnes') return h24 ? 'avance' : 'chargement';
    if (champ === 'jour') return null;
    return 'avance';
  }

  /** Les onglets à montrer, d'après les corps qui ont quelque chose (`pleins`), et celui qui est ouvert : le choisi s'il
   *  se montre, sinon le premier. */
  function onglets(pleins, choisi) {
    const l = ONGLETS.filter(([k]) => (pleins || []).includes(k));
    return { liste: l, on: l.some(([k]) => k === choisi) ? choisi : (l[0] ? l[0][0] : null) };
  }

  /* ---- le navigateur : ranger la fiche d'avant ---------------------------------------------------------------------- */

  /** L'onglet qui porte un élément de la fiche (son corps), ou null. */
  function ongletDe(el) {
    const c = el && el.closest && el.closest('[data-fh-corps]');
    return c ? c.dataset.fhCorps : null;
  }

  /** Sortir une explication de la fiche : son texte (le « ? » qu'elle portait compris) va dans `aide`, sous `titre`. */
  function sortir(n, aide, titre) {
    if (!n) return;
    const c = n.cloneNode(true);
    for (const d of c.querySelectorAll('details.aide')) {
      const corps = d.querySelector('.aide-corps'), s = n.ownerDocument.createElement('span');
      s.innerHTML = ' ' + (corps ? corps.innerHTML : ''); d.replaceWith(s);
    }
    aide.push({ titre, html: c.innerHTML.replace(/\s+/g, ' ').trim() });
    n.remove();
  }

  /**
   * Ranger la fiche d'une équipe de handling (`bloc`, son article) en trois onglets. `o` : { onglet (celui de la visite),
   * aide (les explications, pour le « ? ») }. Rend { onglets: [clés montrées], on: l'onglet ouvert } ; null si ce n'est
   * pas un handling.
   */
  function poser(bloc, a, o = {}) {
    if (!bloc || !a || a.type !== 'handling') return null;
    const d = bloc.ownerDocument, aide = o.aide || [], h24 = a.handling24h === true;
    const A = root.OrlyFichesAide;
    const fh = k => bloc.querySelector(`:scope > [data-fh="${k}"]`);
    // Les explications longues : derrière le « ? » de la fiche.
    sortir(fh('regle'), aide, h24 ? 'Comment se font les tournées' : 'Comment il charge les vols');
    const grille = fh('grille');
    for (const n of grille ? [...grille.querySelectorAll(':scope > .at-regle')] : []) sortir(n, aide, 'Temps par compagnie');

    // Les champs de l'équipe (la carte) : chacun à sa place.
    const champs = bloc.querySelector(':scope > .at-champs');
    const lab = c => { const el = champs && champs.querySelector(`[data-at-champ="${c}"]`); return el ? (el.closest('label') || el) : null; };
    const jour = champs && [...champs.querySelectorAll('input:disabled')].map(i => i.closest('label')).find(Boolean);
    if (jour) { aide.push({ titre: 'Le jour', html: JOUR }); jour.remove(); }
    const corps = {};
    for (const [k, t] of ONGLETS) {
      const c = d.createElement('div');
      c.className = 'fh-corps'; c.dataset.fhCorps = k; c.setAttribute('aria-label', t);
      corps[k] = c;
    }
    const mettre = (k, ...n) => { for (const x of n) if (x) corps[k].appendChild(x); };
    const rangee = (...n) => {
      const w = d.createElement('div'); w.className = 'at-champs at-handling';
      for (const x of n) if (x) w.appendChild(x);
      return w.childNodes.length ? w : null;
    };

    // « Chargement » : le nom, comment il charge, les compagnies ; dans l'ordre des départs, l'heure d'arrivée avec « Au
    // plus tôt » ; les camions et les chauffeurs ; les tournées (24 h/24).
    mettre('chargement', rangee(lab('nom')), fh('mode'), fh('compagnies'));
    const ordre = fh('ordre');
    if (ordre && placeDe('debut', h24) === 'chargement' && lab('debut')) ordre.prepend(lab('debut'));
    mettre('chargement', ordre);
    const camions = fh('camions');
    if (camions && placeDe('personnes', h24) === 'chargement' && lab('personnes')) {
      const r = camions.querySelector(':scope > .at-champs'); if (r) r.appendChild(lab('personnes'));
    }
    const cases = bloc.querySelector(':scope > .at-cases');
    // En 24 h/24, la présence et les pauses font les vacations des chauffeurs : elles vont avec eux.
    if (camions && cases && h24) for (const n of [...cases.querySelectorAll(':scope > .se-exceptions, :scope > .se-exception:not([data-se-exception-champ="contrat"])')]) camions.appendChild(n);
    mettre('chargement', camions, fh('tournees'));

    // « Temps par compagnie » : la grille.
    mettre('temps', grille);

    // « Réglages avancés » : les réglages fins, la zone d'attente et le poste de la vue en direct, le service et le type,
    // ce qui suit les Réglages, l'arrêt programmé, « Supprimer l'équipe ».
    const avance = fh('avance');
    const poste = lab('poste');
    if (avance && poste) avance.appendChild(poste);
    mettre('avance', avance && avance.children.length ? avance : null);
    const equipe = rangee(lab('service'), lab('type'), ...(h24 ? [lab('debut'), lab('personnes')] : []));
    for (const n of champs ? [...champs.children] : []) (equipe || corps.avance).appendChild(n);
    mettre('avance', equipe);
    if (avance && !avance.children.length) avance.remove();
    if (champs) champs.remove();
    if (cases && cases.children.length) mettre('avance', cases); else if (cases) cases.remove();
    // Ce qui reste (l'arrêt programmé, « Supprimer l'équipe », ce qu'une autre évolution ajouterait) : à la fin, rien ne se perd.
    const tete = bloc.querySelector(':scope > .at-carte-tete');
    for (const n of [...bloc.children]) if (n !== tete && !n.matches('[data-fh-corps]')) corps.avance.appendChild(n);

    const pleins = ONGLETS.map(([k]) => k).filter(k => corps[k].children.length);
    const { liste, on } = onglets(pleins, o.onglet);
    const barre = d.createElement('div');
    barre.innerHTML = A ? A.barre(liste, on, 'data-fh-onglet', 'Ce que montre la fiche') : '';
    const apres = tete || null;
    const frag = d.createDocumentFragment();
    if (barre.firstElementChild) frag.appendChild(barre.firstElementChild);
    for (const [k] of liste) { corps[k].hidden = k !== on; frag.appendChild(corps[k]); }
    if (apres) apres.after(frag); else bloc.prepend(frag);
    bloc.classList.add('fh-fiche');
    return { onglets: liste.map(x => x[0]), on };
  }

  /**
   * Montrer l'onglet `k` d'une fiche rangée (`fiche`, son article ou ce qui le contient), sans la redessiner : la barre et
   * les corps suivent. Rend vrai si l'onglet existe.
   */
  function montrer(fiche, k) {
    if (!fiche || !fiche.querySelector(`[data-fh-corps="${k}"]`)) return false;
    for (const b of fiche.querySelectorAll('[data-fh-onglet]')) b.setAttribute('aria-pressed', String(b.dataset.fhOnglet === k));
    for (const c of fiche.querySelectorAll('[data-fh-corps]')) c.hidden = c.dataset.fhCorps !== k;
    return true;
  }

  const api = { ONGLETS, MODES, JOUR, modeDe, placeDe, onglets, ongletDe, poser, montrer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyFicheHandling = api;
})(typeof window !== 'undefined' ? window : globalThis);
