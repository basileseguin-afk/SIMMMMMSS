/* ==========================================================================
 *  LA MOLETTE NE CHANGE PAS UN NOMBRE (version 1, évolution 54 a)
 *
 *  Dans Chrome, un champ numérique (`type="number"`) qui a le clavier monte
 *  ou descend d'un cran à chaque cran de molette, ou de pavé tactile, quand le
 *  pointeur est dessus — et la page ne défile pas. La valeur s'enregistre à la
 *  sortie du champ : six crans sur 45 donnent 51, sans que l'utilisateur l'ait
 *  vu.
 *
 *  Une seule règle, ici, pour tous les champs numériques de la version 1,
 *  ceux que les pages dessinent plus tard compris : le temps d'un événement
 *  de la molette, le champ qui a le clavier passe en lecture seule. Chrome ne
 *  fait pas tourner un champ en lecture seule ; il laisse donc défiler la
 *  page, ou la liste, sous le pointeur, comme ailleurs. Le champ garde le
 *  clavier et ce qu'on y a tapé sans l'enregistrer encore ; il revient à la
 *  saisie à l'image suivante, avant d'être redessiné : son aspect ne change
 *  pas. Les flèches ↑ ↓ du clavier et les petites flèches du champ ne passent
 *  pas par la molette : elles marchent comme avant.
 *
 *  Un curseur (`type="range"`) n'a pas ce défaut : Chrome ne le change pas à
 *  la molette, et fait défiler la page.
 *
 *  Ce module ne lit ni n'écrit aucune donnée. `aRetenir` est pur (testé en
 *  Node : tests/molette.test.cjs) ; le geste, tests/molette-browser.cjs.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Au plus tard, le champ revient à la saisie après ce délai (un onglet caché ne dessine plus d'image). */
  const RETOUR_MAX_MS = 100;

  /**
   * Le champ qu'un événement de la molette ferait tourner : un champ numérique, qui a le clavier, et qu'on peut
   * changer (ni en lecture seule, ni désactivé). Sinon, rien à retenir.
   * @param {object|null} el  la cible de l'événement
   * @param {object|null} actif  le champ qui a le clavier (`document.activeElement`)
   */
  function aRetenir(el, actif) {
    if (!el || el !== actif || String(el.tagName || '').toUpperCase() !== 'INPUT') return false;
    return String(el.type || '').toLowerCase() === 'number' && !el.readOnly && !el.disabled;
  }

  const api = { aRetenir, RETOUR_MAX_MS };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  root.OrlyMolette = api;
  const d = root.document; if (!d) return;

  const retenus = new Set();
  /** Le champ revient à la saisie, s'il est encore retenu par la molette (et par elle seule). */
  function rendre(el) {
    if (!retenus.delete(el)) return;
    el.readOnly = false;
  }
  /** Le champ, en lecture seule le temps que le navigateur traite l'événement ; il revient avant d'être redessiné. */
  function retenir(el) {
    retenus.add(el);
    el.readOnly = true;
    const revenir = () => rendre(el);
    if (typeof root.requestAnimationFrame === 'function') root.requestAnimationFrame(revenir);
    root.setTimeout(revenir, RETOUR_MAX_MS);
  }

  // Écouter sans retenir le défilement (`passive`) : la page défile comme partout, sans attendre ce module.
  d.addEventListener('wheel', e => { if (aRetenir(e.target, d.activeElement)) retenir(e.target); }, { capture: true, passive: true });
})(typeof window !== 'undefined' ? window : globalThis);
