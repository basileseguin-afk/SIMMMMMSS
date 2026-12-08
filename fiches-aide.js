/* PROMPT 45c (c, e) — ce que partagent les fiches de « Services et équipes » et de « Chemins » pour tenir le budget de
 * la charte (règle 8) : des onglets à la manière de « Liste · Étapes » (une barre de boutons pressés), une ligne courte
 * pour chaque alerte, et les explications qui sortent de la fiche pour aller derrière le « ? » de la page (règle 7 : un
 * panneau à côté, la page reste visible).
 *
 * Rien ne se perd : une explication sortie de la fiche est gardée (`aide`), avec son titre, et le « ? » la montre ; les
 * gestes qu'elle portait (un bouton, un lien, un champ) restent dans la fiche, à sa place. */
(function (root) {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** Les mots d'un texte, comptés comme la mesure de la règle 8 (tests/charte-budget-browser.cjs). */
  const mots = t => (String(t == null ? '' : t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;
  /** Une phrase d'explication, pour la règle 8 : douze mots ou plus. Une alerte en tient onze au plus. */
  const LONGUE = 12, ALERTE = LONGUE - 1;
  /** Un texte, ses blancs ramenés à un. */
  const net = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();

  /**
   * Un texte coupé à `max` mots (onze par défaut) : « … » au bout s'il en avait plus. Les mots gardés sont ceux du texte,
   * dans l'ordre, avec ce qui les sépare.
   */
  function court(texte, max = ALERTE) {
    const t = net(texte);
    if (mots(t) <= max) return t;
    const re = /[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu;
    let m, n = 0, fin = 0;
    while ((m = re.exec(t)) && n < max) { n++; fin = m.index + m[0].length; }
    return t.slice(0, fin).replace(/[\s,;:.—–-]+$/u, '') + '…';
  }

  /**
   * Des noms, autant qu'il en tient dans `place` mots, puis « et n autres » : au moins un nom. Rend les noms gardés et
   * le nombre de ceux qui restent.
   */
  function quelques(noms, place) {
    const l = noms || [];
    const garde = [];
    let pris = 0;
    for (let i = 0; i < l.length; i++) {
      const n = mots(l[i]), reste = l.length - i - 1, suite = reste ? 3 : 0;   // « et n autres »
      if (garde.length && pris + n + suite > place) break;
      garde.push(l[i]); pris += n;
    }
    return { garde, reste: l.length - garde.length };
  }

  /**
   * La barre des onglets d'une fiche, comme « Liste · Étapes » : un bouton par onglet, celui qui est choisi pressé.
   * @param {Array<[string, string]>} liste [clé, titre], dans l'ordre
   * @param {string} actif la clé choisie
   * @param {string} attr l'attribut qui porte la clé (`data-se-onglet`…)
   * @param {string} etiquette ce que dit la barre, pour un lecteur d'écran
   */
  function barre(liste, actif, attr, etiquette) {
    return `<div class="co-vues fa-onglets" role="group" aria-label="${esc(etiquette)}">${liste.map(([k, t]) =>
      `<button type="button" class="btn btn-sm" ${attr}="${esc(k)}" aria-pressed="${k === actif}">${esc(t)}</button>`).join('')}</div>`;
  }

  /** Les gestes d'un nœud : ce qui se clique ou se remplit. */
  const GESTES = 'button,a[href],select,input,textarea,[role=button]';

  /** Ce que dit un geste, en texte : un champ, sa valeur ; une liste de choix, le choix ; un bouton, son texte. */
  function texteDe(g) {
    if (g.matches('select')) { const o = g.querySelector('option[selected]') || g.querySelector('option'); return net(o ? o.textContent : ''); }
    if (g.matches('input, textarea')) return /^(checkbox|radio|hidden|file)$/.test(g.type) ? '' : net(g.value || g.getAttribute('value') || '');
    return net(g.textContent);
  }

  /** Le HTML d'un nœud sans ses gestes : son texte et sa mise en forme (gras, italique), rien qui se clique ; un champ y
   *  laisse sa valeur. */
  function sansGestes(n) {
    const c = n.cloneNode(true);
    for (const g of c.querySelectorAll(GESTES)) g.replaceWith(root.document.createTextNode(texteDe(g)));
    for (const x of c.querySelectorAll('[id]')) x.removeAttribute('id');
    return c.innerHTML.trim();
  }

  /** Le titre d'une explication : celui de l'élément qui la porte (le libellé d'un champ, un titre, un bouton voisin). */
  function titreDe(n, defaut) {
    const l = n.closest('label');
    if (l) { const c = l.cloneNode(true); for (const x of c.querySelectorAll('small,select,option,input,.unite,.mini-note')) x.remove(); const t = net(c.textContent); if (t) return t; }
    const p = n.parentElement;
    const voisin = p && [...p.children].find(x => x !== n && x.matches('button,b,strong,h3,h4'));
    if (voisin && net(voisin.textContent)) return net(voisin.textContent).replace(/\s*→$/, '');
    return defaut || '';
  }

  /**
   * Sortir d'un fragment ses explications : chaque note (`sel`) de douze mots ou plus, hors d'un tableau, part dans
   * `aide` ({ titre, html }). Les gestes qu'elle portait restent à sa place, sur une ligne (`.fa-vers`) ; sans geste,
   * elle disparaît de la fiche.
   * @param {ParentNode} frag le fragment de la fiche
   * @param {Array<{titre:string, html:string}>} aide où vont les explications
   * @param {{sel?: string, titre?: string}} o `sel` : ce qui est une note ; `titre` : le titre par défaut
   */
  function sortirExplications(frag, aide, o = {}) {
    const sel = o.sel || '.mini-note, small, .rg-avertissement, .mu-note';
    for (const n of [...frag.querySelectorAll(sel)]) {
      if (!n.isConnected && !frag.contains(n)) continue;
      if (n.closest('table, .fa-garde') || n.parentElement && n.parentElement.closest(sel)) continue;
      if (mots(n.textContent) < LONGUE) continue;
      aide.push({ titre: titreDe(n, o.titre), html: sansGestes(n) });
      const gestes = [...n.querySelectorAll(GESTES)].filter(g => !g.parentElement.closest(GESTES));
      if (!gestes.length) { n.remove(); continue; }
      const ligne = root.document.createElement(n.tagName === 'SMALL' || n.tagName === 'SPAN' ? 'span' : 'p');
      ligne.className = 'fa-vers';
      for (const g of gestes) ligne.append(g, ' ');
      n.replaceWith(ligne);
    }
    return aide;
  }

  /**
   * Une section à déplier (`sel`) qui ne porte qu'une lecture — « n réglages ne jouent pas ici » — devient une ligne, son
   * titre ; ce qu'elle portait va dans `aide`, sous ce titre. Rien ne se replie plus (règle 8), rien ne se perd.
   */
  function replisEnAide(frag, aide, sel) {
    for (const d of [...frag.querySelectorAll(sel)]) {
      const s = d.querySelector(':scope > summary'), titre = net(s ? s.textContent : '');
      const corps = root.document.createElement('div');
      for (const x of [...d.children]) if (x.tagName !== 'SUMMARY') corps.appendChild(x.cloneNode(true));
      aide.push({ titre, html: sansGestes(corps) });
      const p = root.document.createElement('p');
      p.className = 'fa-ligne'; p.textContent = titre + '.';
      d.replaceWith(p);
    }
    return aide;
  }

  /** Le « ? » d'une fiche : ses explications, titre par titre (un titre répété ne se redit pas). */
  function aideHTML(aide, titre) {
    const l = (aide || []).filter(x => x && net(x.html || '').length);
    if (!l.length) return '';
    let avant = null;
    return (titre ? `<h3>${esc(titre)}</h3>` : '') + l.map(x => {
      const t = x.titre && x.titre !== avant ? `<h4>${esc(x.titre)}</h4>` : '';
      avant = x.titre;
      // Un bloc (un graphique, une liste) ne va pas dans un paragraphe : il garde sa forme.
      return t + (/^\s*<(div|ul|ol|table|section)\b/i.test(x.html) ? x.html : `<p>${x.html}</p>`);
    }).join('');
  }

  const api = { mots, net, court, quelques, barre, sansGestes, sortirExplications, replisEnAide, aideHTML, LONGUE, ALERTE, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OrlyFichesAide = api;
})(typeof window !== 'undefined' ? window : globalThis);
