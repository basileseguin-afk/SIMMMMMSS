/* ==========================================================================
 *  UN REFUS RESTE AFFICHÉ (version 1, évolution 55 j)
 *
 *  Une notification de refus (le ton du retard : « Refusé : … », « Import
 *  refusé : … », ou dite comme telle) partait seule après dix secondes, comme
 *  une confirmation, ou quand trois autres la poussaient : on pouvait ne pas
 *  l'avoir lue, et croire la saisie prise.
 *
 *  Dans la version 1, elle reste jusqu'à ce qu'on la ferme (× ou Échap), ou
 *  qu'une saisie au même endroit la remplace : acceptée, elle l'efface ;
 *  refusée, son nouveau refus prend sa place. L'endroit d'un refus est le
 *  champ de la saisie qu'il refuse (celui qui vient d'être changé, ou celui
 *  qui a le clavier), retrouvé après un nouveau dessin de la page par ce qui
 *  le désigne (`cleDEndroit`). Un refus sans champ est remplacé par le
 *  message suivant de sa source (sa clé, comme aujourd'hui). Une
 *  confirmation part seule, comme aujourd'hui.
 *
 *  Les refus se rangent sous les autres notifications, à part : les trois au
 *  plus de notifications.js ne les poussent pas. notifications.js est commun
 *  avec la version 2 (et sa copie aux mots de la version 1, mots/, est écrite
 *  par outils/vocabulaire.cjs) : il ne change pas ; ce module enveloppe
 *  `OrlyNotif.notifier`.
 *
 *  `estRefus` et `cleDEndroit` sont purs (testés en Node : tests/refus.test.cjs) ;
 *  les gestes, tests/refus-browser.cjs.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Les champs d'une saisie. */
  const CHAMPS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

  /**
   * Une notification de refus : le ton du retard, dit (`o.ton`) ou lu dans son texte (`REFUS`, celui de notifications.js).
   * Une consigne n'en est pas une.
   */
  function estRefus(texte, o, REFUS) {
    if (o && o.consigne) return false;
    if (o && o.ton) return o.ton === 'retard';
    return !!REFUS && REFUS.test(String(texte == null ? '' : texte).trim());
  }

  /**
   * L'endroit d'une saisie : un champ, désigné par ce qui le retrouve quand la page le redessine (son nom de balise, son
   * type, son identifiant, son nom, ses attributs `data-*`, son libellé). Autre chose qu'un champ : null.
   * @param {{tagName?: string, attributes?: ArrayLike<{name: string, value: string}>}|null} el
   */
  function cleDEndroit(el) {
    if (!el || !CHAMPS.has(String(el.tagName || '').toUpperCase())) return null;
    const garde = a => a.name === 'type' || a.name === 'id' || a.name === 'name' || a.name === 'aria-label' || a.name.startsWith('data-');
    const attrs = [...(el.attributes || [])].filter(garde).map(a => a.name + '=' + a.value).sort();
    return String(el.tagName).toLowerCase() + '|' + attrs.join('|');
  }

  const api = { estRefus, cleDEndroit };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  root.OrlyRefus = api;
  const d = root.document, N = root.OrlyNotif;
  if (!d || !N || typeof N.notifier !== 'function') return;

  const ouverts = new Set();           // les refus à l'écran : { n, endroit, cle }
  let saisie = null;                   // la saisie en cours de traitement : { endroit }

  /** La place des refus, sous la pile des autres notifications. */
  function boite() {
    const z = d.getElementById('notifs'); if (!z) return null;
    let b = z.querySelector('.notifs-refus');
    if (!b) { b = d.createElement('div'); b.className = 'notifs-pile notifs-refus'; z.appendChild(b); }
    return b;
  }
  /** Fermer en douceur, comme × (le focus revient d'où il venait). */
  function fermer(r) {
    ouverts.delete(r);
    const bouton = r.n.isConnected && r.n.querySelector('.notif-fermer');
    if (bouton) bouton.click(); else r.n.remove();
  }
  /** Les refus encore à l'écran (× et Échap en ont fermé). */
  const presents = () => { for (const r of [...ouverts]) if (!r.n.isConnected || r.n.classList.contains('sort')) ouverts.delete(r); return [...ouverts]; };

  // Une saisie remplace le refus de son endroit : acceptée, il s'efface ; refusée, son nouveau refus le remplace.
  // Elle est « en cours » pendant son événement et les deux tâches qui suivent : une page qui la traite à la tâche
  // suivante (setTimeout 0, après son propre « change ») la refuse avant qu'elle ne finisse.
  d.addEventListener('change', e => {
    const endroit = cleDEndroit(e.target); if (!endroit) return;
    const s = saisie = { endroit };
    root.setTimeout(() => root.setTimeout(() => { if (saisie === s) saisie = null; }, 0), 0);
    for (const r of presents()) if (r.endroit === endroit) fermer(r);
  }, true);

  /** L'endroit du refus dit maintenant : la saisie en cours, sinon le champ qui a le clavier ; ni l'une ni l'autre : null. */
  const endroitDuRefus = () => (saisie ? saisie.endroit : cleDEndroit(d.activeElement));

  const notifier = N.notifier;
  N.notifier = function (texte, o = {}) {
    const refus = estRefus(texte, o, N.REFUS) && String(texte ?? '').trim() !== '';
    // Un refus sans champ : le message suivant de sa source le remplace, comme aujourd'hui.
    if (o && o.cle) for (const r of presents()) if (!r.endroit && r.cle === o.cle) fermer(r);
    if (!refus) return notifier.call(this, texte, o);
    const endroit = endroitDuRefus();
    for (const r of presents()) if (endroit && r.endroit === endroit) fermer(r);
    const z = d.getElementById('notifs'), pile = z && z.querySelector('.notifs-pile:not(.notifs-refus)');
    const avant = new Set(pile ? pile.children : []);
    const h = notifier.call(this, texte, { ...o, duree: o.duree === undefined ? 0 : o.duree });
    const p = d.querySelector('#notifs .notifs-pile:not(.notifs-refus)');
    const n = p && [...p.children].reverse().find(x => !avant.has(x) && x.classList.contains('notif'));
    if (n) { boite().appendChild(n); ouverts.add({ n, endroit, cle: (o && o.cle) || null }); }
    return h;
  };
})(typeof window !== 'undefined' ? window : globalThis);
