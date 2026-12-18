/* ==========================================================================
 *  LA FICHE D'UNE ÉQUIPE, ALLÉGÉE (version 1, évolution 49 — PROMPT 58)
 *  ------------------------------------------------------------------------
 *  Dans « Services et équipes », la fiche d'une équipe ne perd aucun réglage
 *  utile, mais ne montre que ce qui la distingue :
 *  (a) la présence, les pauses et l'ordre des lots valent pour toute l'unité
 *      (« Réglages ») ; leur champ ne se montre que si l'équipe a sa propre
 *      valeur — les règles d'avant : une présence saisie, des pauses coupées,
 *      un ordre choisi. Sinon, une ligne : « Différent des Réglages pour
 *      cette équipe : + sa présence · + ses pauses · + l'ordre de ses lots »,
 *      un lien par champ qui n'est pas montré. Un lien montre le champ, à la
 *      valeur des Réglages, et ne change rien ; le champ reste là jusqu'à la
 *      fin de la visite de la fiche (`ouverts`). À côté d'un champ qui a sa
 *      valeur, « revenir aux Réglages » l'efface, en un geste qui se défait.
 *  Rien ne se réécrit : les champs sont ceux de la fiche d'avant (ateliers.js),
 *  ôtés ou montrés avec leurs attributs ; les mêmes gestes écrivent les mêmes clés. Les
 *  fonctions sans navigateur se testent sous Node.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** Les trois réglages de toute l'unité qu'une équipe peut faire autrement (a), dans l'ordre de la ligne. `champ` : son
   *  `data-at-champ` dans la fiche d'avant. */
  const EXCEPTIONS = Object.freeze([
    Object.freeze({ cle: 'presence', champ: 'presence', lien: '+ sa présence', dit: 'sa présence' }),
    Object.freeze({ cle: 'pauses', champ: 'regime', lien: '+ ses pauses', dit: 'ses pauses' }),
    Object.freeze({ cle: 'ordre', champ: 'ordreSouple', lien: '+ l’ordre de ses lots', dit: 'l’ordre de ses lots' })
  ]);
  const LIGNE = 'Différent des Réglages pour cette équipe :';
  const REVENIR = 'revenir aux Réglages';
  const regimeDe = a => (a && a.regime && typeof a.regime === 'object' ? a.regime : null);
  /** Ses pauses sont-elles coupées ? (La case « Poste avec pauses » décochée.) */
  const pausesCoupees = a => !!a && (a.regime === false || (!!regimeDe(a) && regimeDe(a).actif === false));

  /**
   * L'équipe a-t-elle sa propre valeur pour `cle` ? Les règles de la fiche d'avant : une présence saisie (la note disait
   * « propre à cette équipe »), des pauses coupées, un ordre choisi (souple ou strict).
   */
  function aSaValeur(a, cle) {
    if (!a) return false;
    if (cle === 'presence') return !pausesCoupees(a) && !!regimeDe(a) && regimeDe(a).presence !== undefined;
    if (cle === 'pauses') return pausesCoupees(a);
    if (cle === 'ordre') return typeof a.ordreSouple === 'boolean';
    return false;
  }

  /**
   * Ce que la fiche de cette équipe peut montrer de (a) : la présence et les pauses pour toute équipe qui a un poste
   * (pas une mise à disposition) — la présence seulement quand ses pauses suivent les Réglages, comme avant : sans
   * pauses, le poste n'a pas de fin et la présence ne joue pas ; l'ordre de ses lots pour une équipe qui prépare ou un
   * robot.
   */
  function possible(a, cle) {
    if (!a || a.type === 'dispo') return false;
    if (cle === 'presence') return !pausesCoupees(a);
    if (cle === 'pauses') return true;
    if (cle === 'ordre') return a.type === 'manuel' || a.type === 'robot';
    return false;
  }

  /**
   * Ce que la fiche montre et ce que la ligne propose. `ouverts` : les clés qu'un lien a montrées pendant cette visite.
   * @returns {{montres: string[], liens: string[]}} montres — les champs visibles ; liens — ceux que la ligne nomme (ni
   *   montrés, ni sans objet).
   */
  function etat(a, ouverts) {
    const o = ouverts instanceof Set ? ouverts : new Set(ouverts || []);
    const montres = EXCEPTIONS.filter(x => possible(a, x.cle) && (aSaValeur(a, x.cle) || o.has(x.cle))).map(x => x.cle);
    const liens = EXCEPTIONS.filter(x => possible(a, x.cle) && !montres.includes(x.cle)).map(x => x.cle);
    return { montres, liens };
  }

  /** La ligne de (a), en HTML ; vide quand tout est montré. Chaque lien porte la clé qu'il montre. */
  function ligneHTML(liens) {
    const l = EXCEPTIONS.filter(x => (liens || []).includes(x.cle));
    if (!l.length) return '';
    return `<p class="se-exceptions">${LIGNE} ${l.map(x => `<a href="#" class="lien-discret" data-se-exception="${x.cle}">${esc(x.lien)}</a>`).join(' · ')}</p>`;
  }

  /** « revenir aux Réglages », à côté du champ `cle` qui a sa valeur. */
  const revenirHTML = cle => `<a href="#" class="lien-discret se-revenir" data-se-revenir="${esc(cle)}">${REVENIR}</a>`;

  /**
   * Efface la valeur propre `cle` de l'équipe `a` (dans un geste qui se défait) : ce qu'écrivait déjà la fiche d'avant
   * quand on vidait le champ, cochait « Poste avec pauses », choisissait « le réglage général ». Les mêmes clés.
   */
  function revenir(a, cle) {
    if (cle === 'presence') { const r = { ...regimeDe(a) }; delete r.presence; a.regime = r; }
    else if (cle === 'pauses') a.regime = { ...(regimeDe(a) || {}), actif: true };
    else if (cle === 'ordre') delete a.ordreSouple;
    return a;
  }

  /** La notification de « revenir aux Réglages », en moins de douze mots (règle 19). */
  function message(nom, cle) {
    const n = '« ' + nom + ' »';
    if (cle === 'presence') return n + ' : sa présence revient aux Réglages.';
    if (cle === 'pauses') return n + ' : ses pauses reviennent aux Réglages.';
    if (cle === 'ordre') return n + ' : l’ordre de ses lots revient aux Réglages.';
    return n + ' : revient aux Réglages.';
  }

  /**
   * « revenir aux Réglages » sur l'équipe `id`, par le centre des équipes (ateliers.js) : un geste de `changer`, qui
   * s'annule (« Annuler » de la notification, Ctrl+Z). Rien à effacer : rien ne bouge. Rend vrai si le geste a eu lieu.
   */
  function revenirAuxReglages(centre, id, cle) {
    const trouver = () => ((centre && centre.state && centre.state.ateliers) || []).find(x => x.id === id);
    const a = trouver();
    if (!a || !aSaValeur(a, cle)) return false;
    return centre.changer(() => { revenir(trouver(), cle); }, message(a.nom, cle));
  }

  /* ---- le navigateur : ranger la fiche d'avant ---------------------------------------------------------------------- */

  /** Le champ `champ` de la fiche (hors du tableau « Ses shifts »), et ce qui le porte : son étiquette. */
  function porteur(bloc, champ) {
    const el = [...bloc.querySelectorAll(`[data-at-champ="${champ}"]`)].find(e => !e.closest('.se-shifts'));
    return el ? { el, label: el.closest('label') || el } : null;
  }
  /** Envelopper `noeuds` (l'étiquette, et la note de la présence) d'un cadre d'exception, avec « revenir aux Réglages ». */
  function envelopper(d, noeuds, cle, avecRetour) {
    const w = d.createElement('div');
    w.className = 'se-exception'; w.dataset.seExceptionChamp = cle;
    noeuds[0].before(w);
    for (const n of noeuds) w.appendChild(n);
    if (avecRetour) w.insertAdjacentHTML('beforeend', ' ' + revenirHTML(cle));
    return w;
  }

  /**
   * (a) et (b) dans la fiche d'une équipe (`bloc`, son article) : les champs sans valeur propre partent, la ligne les
   * remplace ; ceux qui restent ont « revenir aux Réglages » quand ils ont leur valeur. `o` : { ouverts, aide }.
   */
  function poserExceptions(bloc, a, o = {}) {
    const d = bloc.ownerDocument, e = etat(a, o.ouverts), aide = o.aide || [];
    const places = [];
    for (const x of EXCEPTIONS) {
      const p = porteur(bloc, x.champ); if (!p) continue;
      const noeuds = [p.label];
      // La présence : la note qui la suit (« réglage général · 450 min — soit 6,5 h de travail ») part avec elle.
      if (x.cle === 'presence' && p.label.nextElementSibling && p.label.nextElementSibling.matches('.mini-note')) noeuds.push(p.label.nextElementSibling);
      const montre = e.montres.includes(x.cle);
      places.push(p.label);
      if (!montre) { for (const n of noeuds) n.remove(); continue; }
      envelopper(d, noeuds, x.cle, aSaValeur(a, x.cle));
    }
    const ligne = ligneHTML(e.liens);
    if (ligne) {
      const cases = bloc.querySelector('.at-cases');
      if (cases) cases.insertAdjacentHTML('afterbegin', ligne);
      else if (places.length) bloc.insertAdjacentHTML('beforeend', ligne);
      aide.push({ titre: 'Différent des Réglages', html: 'La présence, les pauses et l’ordre des lots se règlent pour toute l’unité dans « Réglages ». '
        + 'Une équipe peut avoir les siens : un lien montre le champ, à la valeur des Réglages, sans rien changer ; « revenir aux Réglages » efface sa valeur.' });
    }
    return e;
  }

  /** Tout ranger ; rend l'état de (a). `o` : { ouverts, aide }. */
  function poser(bloc, a, o = {}) {
    if (!bloc || !a) return null;
    return poserExceptions(bloc, a, o);
  }

  const api = { EXCEPTIONS, LIGNE, REVENIR, aSaValeur, possible, etat, ligneHTML, revenir, message, revenirAuxReglages, poser, poserExceptions };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyFicheEquipe = api;
})(typeof window !== 'undefined' ? window : globalThis);
