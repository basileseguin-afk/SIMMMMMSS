/* ==========================================================================
 *  UN NOMBRE TAPÉ EST LE NOMBRE ENREGISTRÉ (version 1, évolution 55 i)
 *
 *  Dans Chrome, un champ numérique (`type="number"`) lit les nombres selon
 *  la langue : en anglais, la virgule est un séparateur de milliers, et
 *  Chrome l'ôte sans rien dire — « 0,2 » devenait 2, « 1 000,5 » 10 005 ; des
 *  lettres tapées disparaissaient, et le champ vidé effaçait la valeur. Dans
 *  un champ en heures, une flèche partait de l'heure affichée, arrondie au
 *  millième : sur un temps par vol de 71,5 min (1,192 h), ↑ puis ↓ écrivaient
 *  71,52 min.
 *
 *  Une seule règle, ici, pour tous les champs numériques de la version 1,
 *  ceux que les pages dessinent plus tard compris, dans toutes les langues :
 *  - la virgule et le point tapés sont la virgule décimale : « 0,2 » et
 *    « 0.2 » donnent 0,2 ; l'espace sépare les milliers (« 1 000,5 ») ;
 *  - un nombre collé se lit de même (`lireNombre`) ; illisible, il est refusé ;
 *  - une touche qui n'écrit pas un nombre (une lettre) est refusée ;
 *  - une saisie que Chrome ne sait pas lire (« 0,2,5 ») est refusée à la
 *    sortie du champ : la page ne l'enregistre pas ;
 *  - un refus se lit sous le champ (`OrlyChamps.refuser`), et la valeur
 *    d'avant reste ;
 *  - dans un champ en heures (`CHAMPS_EN_HEURES`), ↑ ↓ et les petites
 *    flèches du champ avancent d'une heure juste (Maj : dix), à partir des
 *    minutes que l'heure affichée représente (`minutesDe`) : 71,5 min
 *    donnent 131,5 min, et reviennent à 71,5.
 *  Ailleurs, les flèches, les bornes et la molette marchent comme avant
 *  (champs.js, molette.js).
 *
 *  Ce module ne lit ni n'écrit aucune donnée. `lireNombre`, `touche`,
 *  `minutesDe` et `pasEnHeures` sont purs (testés en Node :
 *  tests/nombres.test.cjs) ; les gestes, tests/nombres-browser.cjs.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Les champs en heures : un temps par vol, affiché en heures au millième (P.versHeures), gardé en minutes. */
  const CHAMPS_EN_HEURES = '[data-rg-champ="heures"],[data-rg-champ="recap"],[data-rg-champ="recap-cie"],[data-mu-cat-min],'
    + '[data-at-champ="appui-h"],[data-at-champ="heures"]';
  /** Les décimales d'une heure écrite par une flèche : à 60 × 0,000005 h près, les minutes reviennent au centième. */
  const DECIMALES_ECRITES = 5;
  /** Les touches qui écrivent un nombre, en plus de la virgule et du point : Chrome les garde (l'espace, il l'ôte). */
  const TOUCHES_DU_NOMBRE = /^[0-9+\-eE ]$/;
  /** Ce qu'un refus dit de faire : l'exemple d'un nombre lisible. */
  const EXEMPLE = 'par exemple 0,2 ou 0.2.';

  /**
   * Un nombre écrit à la française ou à l'anglaise, en texte de champ numérique (« 0.2 ») ; illisible ou vide : null.
   * Les espaces séparent les milliers. Une seule virgule ou un seul point : la virgule décimale (« 0,2 », « 1,5 »).
   * Les deux : le dernier est la virgule décimale, l'autre sépare les milliers (« 1.000,5 », « 1,000.5 »).
   */
  function lireNombre(texte) {
    let t = String(texte == null ? '' : texte).trim().replace(/[\s\u00a0\u202f]/g, '');
    if (!t) return null;
    const virgule = t.lastIndexOf(','), point = t.lastIndexOf('.');
    if (virgule >= 0 && point >= 0) {
      const decimale = virgule > point ? ',' : '.';
      t = t.split(decimale === ',' ? '.' : ',').join('');
      if (t.indexOf(decimale) !== t.lastIndexOf(decimale)) return null;
      t = t.replace(decimale, '.');
    } else if (virgule >= 0) {
      if (t.indexOf(',') !== virgule) return null;
      t = t.replace(',', '.');
    } else if (point >= 0 && t.indexOf('.') !== point) return null;
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return null;
    const n = Number(t);
    return Number.isFinite(n) ? String(n) : null;
  }

  /**
   * Ce que la page fait d'une touche dans un champ numérique : 'virgule' (écrire la virgule décimale), 'refus' (une
   * touche qui n'écrit pas un nombre), ou null (laisser faire le navigateur : chiffres, flèches, effacement, raccourcis).
   * @param {{key: string, ctrlKey?: boolean, metaKey?: boolean, altKey?: boolean, isComposing?: boolean}} e
   */
  function touche(e) {
    if (!e || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return null;
    const k = e.key;
    if (k === ',' || k === '.') return 'virgule';
    return typeof k === 'string' && k.length === 1 && !TOUCHES_DU_NOMBRE.test(k) ? 'refus' : null;
  }

  /** L'heure au millième qu'une page affiche pour des minutes (P.versHeures). */
  const affichee = minutes => Math.round(minutes / 60 * 1000) / 1000;

  /**
   * Les minutes qu'une heure affichée représente : parmi les minutes au centième qui s'affichent ainsi, la plus simple
   * (entière, puis au dixième) ; 1,192 h → 71,5 min (et non 71,52). Une heure écrite plus finement : ses minutes, au
   * centième. Vide ou illisible : null.
   */
  function minutesDe(valeur) {
    const s = String(valeur == null ? '' : valeur).trim().replace(',', '.');
    const h = s === '' ? NaN : Number(s);
    if (!Number.isFinite(h)) return null;
    const brut = Math.round(h * 6000);
    let choisi = null;
    for (let c = brut - 4; c <= brut + 4; c++) {
      if (affichee(c / 100) !== h) continue;
      const simple = Math.abs(c) % 100 === 0 ? 0 : Math.abs(c) % 10 === 0 ? 1 : 2;
      if (!choisi || simple < choisi.simple || (simple === choisi.simple && Math.abs(c - h * 6000) < Math.abs(choisi.c - h * 6000))) choisi = { c, simple };
    }
    return (choisi ? choisi.c : brut) / 100;
  }

  /**
   * L'heure d'un champ en heures, avancée de `n` heures justes (en minutes : ± 60 × n), dans ses bornes (en heures),
   * écrite avec au plus cinq décimales : la page la relit (P.versMinutes, au centième de minute) sans dériver.
   * @param {string} valeur  ce que le champ affiche ('' : 0)
   */
  function pasEnHeures(valeur, n, o = {}) {
    let m = (minutesDe(valeur) ?? 0) + 60 * n;
    if (Number.isFinite(o.min)) m = Math.max(o.min * 60, m);
    if (Number.isFinite(o.max)) m = Math.min(o.max * 60, m);
    return String(+(m / 60).toFixed(DECIMALES_ECRITES));
  }

  const api = { lireNombre, touche, minutesDe, pasEnHeures, CHAMPS_EN_HEURES, EXEMPLE };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') { module.exports = api; return; }
  root.OrlyNombres = api;
  const d = root.document; if (!d) return;

  /** Un champ numérique qu'on peut changer. */
  const estNombre = el => !!el && String(el.tagName || '').toUpperCase() === 'INPUT' && String(el.type || '').toLowerCase() === 'number'
    && !el.readOnly && !el.disabled;
  const enHeures = el => !!(el.matches && el.matches(CHAMPS_EN_HEURES));
  const bornes = el => {
    const b = a => { const s = el.getAttribute(a); return s === null || s === '' ? NaN : +s; };
    return { min: b('min'), max: b('max') };
  };
  const refuser = (el, texte) => { if (root.OrlyChamps && root.OrlyChamps.refuser) root.OrlyChamps.refuser(el, texte); };
  /** Écrire comme la frappe : à la place du choix, et la page l'entend (« input »). */
  const ecrire = texte => d.execCommand('insertText', false, texte);
  /** Changer la valeur comme le ferait la frappe, puis la sortie du champ : la page l'entend, et l'enregistre. */
  function poser(el, v) {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  /** Un extrait court d'un texte refusé, pour le message. */
  const extrait = t => { const s = String(t).replace(/\s+/g, ' ').trim(); return s.length > 12 ? s.slice(0, 11) + '…' : s; };

  const gardee = new WeakMap();        // champ → la valeur retenue (au clavier, puis après chaque saisie acceptée)
  const vue = new WeakMap();           // champ → la valeur à l'écran avant le dernier « input »

  d.addEventListener('focusin', e => { const el = e.target; if (estNombre(el)) { gardee.set(el, el.value); vue.set(el, el.value); } }, true);

  d.addEventListener('keydown', e => {
    const el = e.target; if (!estNombre(el)) return;
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && enHeures(el) && !e.altKey && !e.ctrlKey && !e.metaKey) {
      // Une heure juste à partir des minutes affichées ; champs.js n'ajoute pas ses dix pas (Maj).
      e.preventDefault(); e.stopPropagation();
      poser(el, pasEnHeures(el.value, (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1), bornes(el)));
      vue.set(el, el.value);
      return;
    }
    const t = touche(e);
    if (t === 'virgule') { e.preventDefault(); ecrire('.'); }
    else if (t === 'refus') { e.preventDefault(); refuser(el, '« ' + e.key + ' » : tapez un nombre, ' + EXEMPLE); }
  }, true);

  d.addEventListener('input', e => {
    const el = e.target; if (!estNombre(el)) return;
    // Les petites flèches du champ : Chrome avance de l'heure affichée (un « input » sans frappe) ; on reprend de ses minutes.
    if (e.isTrusted && !e.inputType && enHeures(el)) {
      const a = vue.get(el), n = Math.round(parseFloat(el.value) - parseFloat(a));
      if (a != null && a !== '' && Number.isFinite(n) && n !== 0) el.value = pasEnHeures(a, n, bornes(el));
    }
    vue.set(el, el.value);
  }, true);

  d.addEventListener('paste', e => {
    const el = e.target; if (!estNombre(el)) return;
    const texte = e.clipboardData ? e.clipboardData.getData('text') : '';
    e.preventDefault();
    if (!String(texte).trim()) return;
    const v = lireNombre(texte);
    if (v === null) refuser(el, '« ' + extrait(texte) + ' » n’est pas un nombre : collez, ' + EXEMPLE);
    else ecrire(v);
  }, true);

  // Avant que la page ne l'enregistre : une saisie illisible est refusée, la valeur d'avant reste.
  d.addEventListener('change', e => {
    const el = e.target; if (!estNombre(el)) return;
    if (el.validity && el.validity.badInput) {
      e.stopImmediatePropagation();
      el.value = gardee.has(el) ? gardee.get(el) : el.defaultValue;
      vue.set(el, el.value);
      refuser(el, 'Ce n’est pas un nombre : tapez, ' + EXEMPLE);
      return;
    }
    gardee.set(el, el.value);
  }, true);
})(typeof window !== 'undefined' ? window : globalThis);
