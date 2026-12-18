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
  /**
   * (b) Une équipe de handling sans pauses (`regime.actif === false`), d'après moteur/production.js : son poste n'a plus de
   * fin (`finPresence`, `finPoste` : Infinity) ; sans créneau de chauffeurs, aucun vol n'est plus « hors poste » ; en
   * 24 h/24, des chauffeurs calculés au plus juste prennent le régime des Réglages (`reglagesChauffeurs`). Une phrase.
   */
  const SANS_PAUSES = Object.freeze({
    ordre: 'Sans pauses, l’équipe n’a plus de fin de poste : sans créneau de chauffeurs, elle charge tous ses vols, même après sa présence.',
    '24h': 'Sans pauses, l’équipe n’a plus de fin de poste, et des chauffeurs calculés au plus juste gardent la durée et les pauses des Réglages.'
  });
  /** (b) Ce que fait « Durée d'une vacation », en 24 h/24 (`reglagesChauffeurs` : la présence du régime de l'équipe). */
  const DUREE = 'En 24 h/24, la présence de l’équipe fait la durée de chaque vacation de chauffeurs calculée au plus juste ; sans valeur à elle, celle des Réglages.';
  /** (d) Derrière le « ? » de la fiche, quand « Vérifications au plus » se montre. */
  const ITERATIONS = 'Combien de fois la journée se rejoue pour ajouter une vacation là où un vol manque de chauffeur. Le champ ne se montre '
    + 'que si la sauvegarde lui donne une valeur ; « revenir à la valeur par défaut » l’efface.';
  const LIB_DUREE = 'Durée d’une vacation';

  /** Une durée en heures : « 8 h », « 7 h 30 ». */
  const heures = m => { const x = Math.round(+m || 0); return Math.floor(x / 60) + ' h' + (x % 60 ? ' ' + String(x % 60).padStart(2, '0') : ''); };
  /** « 07:30 » : une durée, comme la saisit le champ. */
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');

  /**
   * (b) La ligne de la durée d'une vacation, en 24 h/24, quand l'équipe n'a pas la sienne : « Durée d'une vacation : 7 h 30,
   * comme les Réglages · changer » (`lien` : le lien qui montre le champ) ; sans pauses, la présence ne joue plus pour
   * l'équipe : « … 7 h 30, celle des Réglages », sans lien.
   */
  function ligneDuree(generale, lien) {
    const t = LIB_DUREE + ' : ' + (Number.isFinite(generale) ? heures(generale) : 'celle des Réglages');
    return lien ? t + (Number.isFinite(generale) ? ', comme les Réglages' : '') + ' · ' : t + (Number.isFinite(generale) ? ', celle des Réglages' : '');
  }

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

  /** La vue de la grille (« Chargement », « Déchargement et quai ») qui porte un élément, ou null. */
  function vueDe(el) {
    const c = el && el.closest && el.closest('[data-fh-vue-corps]');
    return c ? c.dataset.fhVueCorps : null;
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
   * vue (celle de la grille, pour la visite), aide (les explications, pour le « ? »), generale (la présence des Réglages) }. Rend { onglets: [clés montrées], on: l'onglet ouvert } ; null si ce n'est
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
    for (const n of grille ? [...grille.querySelectorAll('.at-regle')] : []) sortir(n, aide, 'Temps par compagnie');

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
    // En 24 h/24, la présence et les pauses font les vacations des chauffeurs : elles vont avec eux (b).
    if (camions && cases && h24) { vacations(camions, cases, a, o); aide.push({ titre: LIB_DUREE, html: DUREE }); }
    aide.push({ titre: 'Sans pauses', html: SANS_PAUSES[h24 ? '24h' : 'ordre'] });
    mettre('chargement', camions, fh('tournees'));

    // « Temps par compagnie » : la grille ; en 24 h/24, la vue de la visite (c).
    if (grille && o.vue) montrerVue(grille, o.vue);
    mettre('temps', grille);

    // « Réglages avancés » : les réglages fins, la zone d'attente et le poste de la vue en direct, le service et le type,
    // ce qui suit les Réglages, l'arrêt programmé, « Supprimer l'équipe ».
    const avance = fh('avance');
    // (d) « Vérifications au plus » : seulement avec une valeur de la sauvegarde ; ce qu'il fait, derrière le « ? ».
    if (avance && avance.querySelector('[data-cle="iterationsMax"]')) aide.push({ titre: 'Vérifications au plus', html: ITERATIONS });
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
   * (b) En 24 h/24, dans « Camions et chauffeurs » : la durée d'une vacation et les pauses, la règle d'exception du
   * PROMPT 58 (fiche-equipe.js) dite avec leurs mots. Sans valeur propre, une ligne chacune : « Durée d'une vacation :
   * 7 h 30, comme les Réglages · changer », « Avec les pauses des Réglages · changer » ; les liens sont ceux de la ligne
   * « Différent des Réglages… » (`data-se-exception`). Avec sa valeur, le champ « Présence » devient « Durée d'une
   * vacation », en heures et minutes (HH:MM ; la même clé, `regime.presence`, en minutes). `o.generale` : la présence
   * des Réglages, en minutes.
   */
  function vacations(camions, cases, a, o) {
    const d = camions.ownerDocument;
    const ligne = cases.querySelector(':scope > .se-exceptions');
    const lienDe = cle => ligne && ligne.querySelector(`[data-se-exception="${cle}"]`);
    const champ = cle => cases.querySelector(`:scope > .se-exception[data-se-exception-champ="${cle}"]`);
    const pres = champ('presence'), pauses = champ('pauses');
    const inp = pres && pres.querySelector('[data-at-champ="presence"]');
    const generale = Number.isFinite(o.generale) ? o.generale : inp && Number.isFinite(+inp.placeholder) && inp.placeholder !== '' ? +inp.placeholder : NaN;
    const p = (cls, texte, lien, lu) => {
      const x = d.createElement('p'); x.className = 'se-exceptions ' + cls; x.textContent = texte;
      if (lien) { lien.textContent = 'changer'; lien.setAttribute('aria-label', lu); x.appendChild(lien); }
      return x;
    };
    // La durée : son champ (sa valeur, ou montré par « changer »), sinon sa ligne.
    if (pres && inp) {
      const l = inp.closest('label');
      if (l) { const t = [...l.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (t) t.textContent = LIB_DUREE; }
      const v = inp.value === '' ? NaN : +inp.value;
      const n = d.createElement('input');
      for (const at of inp.attributes) if (!['type', 'min', 'max', 'value', 'placeholder'].includes(at.name)) n.setAttribute(at.name, at.value);
      n.value = Number.isFinite(v) ? hhmm(v) : '';
      n.setAttribute('value', n.value);
      n.placeholder = Number.isFinite(generale) ? hhmm(generale) : '';
      n.setAttribute('inputmode', 'numeric');
      n.setAttribute('aria-label', LIB_DUREE + ' (HH:MM)');
      (inp.closest('.champ-unite') || inp).replaceWith(n);
      for (const m of pres.querySelectorAll(':scope > .mini-note')) m.remove();
      camions.appendChild(pres);
    } else camions.appendChild(p('fh-duree', ligneDuree(generale, lienDe('presence')), lienDe('presence'), 'Changer la durée d’une vacation'));
    if (pauses) camions.appendChild(pauses);
    else if (lienDe('pauses')) camions.appendChild(p('fh-pauses', 'Avec les pauses des Réglages · ', lienDe('pauses'), 'Changer ses pauses'));
    if (ligne) ligne.remove();
    camions.querySelectorAll(':scope > .se-exceptions, :scope > .se-exception').forEach(n => n.classList.add('fh-vacation'));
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

  /**
   * Montrer la vue `k` de la grille du handling (24 h/24), sans la redessiner : le choix au-dessus et les tableaux
   * suivent. Rend vrai si la vue existe.
   */
  function montrerVue(fiche, k) {
    if (!fiche || !k || !fiche.querySelector(`[data-fh-vue-corps="${k}"]`)) return false;
    for (const b of fiche.querySelectorAll('[data-fh-vue]')) b.setAttribute('aria-pressed', String(b.dataset.fhVue === k));
    for (const c of fiche.querySelectorAll('[data-fh-vue-corps]')) c.hidden = c.dataset.fhVueCorps !== k;
    return true;
  }

  const api = { ONGLETS, MODES, JOUR, SANS_PAUSES, DUREE, ITERATIONS, LIB_DUREE, heures, hhmm, ligneDuree, modeDe, placeDe, onglets, ongletDe, vueDe, poser, montrer, montrerVue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyFicheHandling = api;
})(typeof window !== 'undefined' ? window : globalThis);
