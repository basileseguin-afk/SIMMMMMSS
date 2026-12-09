/* ==========================================================================
 *  « RÉGLAGES » (version 1, évolution 23 e) — une liste à gauche, une fiche à droite
 *
 *  La page alignait tous les réglages de la simulation dans une seule colonne,
 *  sur plusieurs écrans. Elle prend le rangement de « Services et équipes » :
 *    - à gauche, la liste de ses sections, par leur titre d'aujourd'hui ;
 *    - à droite, la section choisie, seule, sur toute la largeur ;
 *    - les réglages rares d'une section, à sa suite, sous le titre « Réglages avancés », séparés par un trait ;
 *    - aucun résultat : le bilan du matériel se lit dans « Détails ».
 *
 *  PROMPT 45d (évolution 36) : chaque section tient le budget de la charte (règle 8). Plus rien ne s'y replie :
 *    - le « ? » d'une section, ou d'un de ses champs, ne se déplie plus dans la page : ce module le range dans la
 *      section, caché (`.rs-aide`), et le « ? » de la page le montre, sous le nom de la section (`aidePage`) ;
 *    - une phrase d'état trop longue est coupée à l'endroit que dit celui qui la dessine (`data-rs-coupe`, ou `COUPES`
 *      pour un panneau commun avec la version 2) ; la phrase entière passe derrière le « ? ».
 *  Le sens des phrases ne change pas : elles sont coupées, ou déplacées.
 *
 *  Les panneaux restent ceux d'avant, dessinés par qui les dessinait
 *  (reglages.js, commun avec la version 2 et non modifié ; sim.js ; ateliers.js) :
 *  ce module pose la liste à côté d'eux, et une règle de style ne montre que le
 *  panneau de la section choisie. Aucun champ ne change, aucun n'est déplacé
 *  d'un panneau à l'autre. Celui qui dessine un panneau demande à ce module
 *  comment ranger ses réglages rares (`avance`) et l'aide d'un champ
 *  (`aideBloc`) ; sans ce module, il écrit le panneau d'avant.
 *
 *  `SECTIONS`, `regles`, `liste`, `choix`, `avance`, `aideBloc`, `aideHTML`,
 *  `tete`, `versDetails`, `lire` et `ecrire` sont purs (testés en Node) ;
 *  `PageReglages` range la page.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pic = nom => (root.OrlyIcones ? root.OrlyIcones.ico(nom) : '');

  /** La section choisie se retient dans ce navigateur, comme le thème : une préférence d'affichage, hors des données. */
  const CLE = 'ory-ui-reglages-section';
  const HOTE = '#view-reglages', FICHE = '#rg-modele';

  /**
   * Les sections, dans l'ordre de la liste : leur titre d'aujourd'hui, le panneau de la page qu'elles montrent
   * (`panneau`) et, quand deux sections se partagent un panneau, leur part (`dedans`).
   */
  const SECTIONS = Object.freeze([
    { id: 'horaires', nom: 'Horaires des vols', ico: 'avion', panneau: '#rg-sim-horaires' },
    { id: 'retours', nom: 'Retours des vols à la plonge', ico: 'camion', panneau: '#rg-sim-materiel', dedans: '.at-retours' },
    { id: 'materiel', nom: 'Matériel en boucle', ico: 'trolley', panneau: '#rg-sim-materiel', dedans: '.at-mat' },
    { id: 'rythme', nom: 'Rythme de travail', ico: 'chrono', panneau: '#rg-sim-rythme' },
    { id: 'pauses', nom: 'Pauses et présence', ico: 'pause', panneau: '#rg-sim-pauses' },
    { id: 'heures-sup', nom: 'Heures supplémentaires', ico: 'sablier', panneau: '#rg-sim-heures-sup' },
    { id: 'renforts', nom: 'Renforts', ico: 'equipe', panneau: '#rg-sim-renforts' },
    { id: 'ordre', nom: 'Ordre des lots', ico: 'pas', panneau: '#rg-sim-ordre' },
    { id: 'spml', nom: 'Repas spéciaux par cabine', ico: 'couverts', panneau: '#rg-sim-spml' },
    { id: 'seuils', nom: 'Seuils d’alerte', ico: 'alerte', panneau: '#rg-sim-seuils' }
  ].map(Object.freeze));

  /**
   * Les réglages rares de chaque section, sous « Réglages avancés » : des valeurs qu'on laisse le plus souvent à leur
   * défaut, deux à quatre par section. Pour les seuils : leurs clés ; pour les autres, celui qui dessine le panneau sait
   * lesquels.
   */
  const RARES = Object.freeze({
    retours: Object.freeze(['mat-delai', 'mat-sale']),
    renforts: Object.freeze(['efficacite', 'efficaciteAutreService', 'delai', 'versHeuresSup']),
    seuils: Object.freeze(['occupation', 'dureeStockMax'])
  });

  const section = id => SECTIONS.find(s => s.id === id) || null;

  /**
   * Les règles de style : la section choisie (`data-rs`, sur la page) se montre seule dans la fiche ; d'un panneau
   * partagé, seule sa part. Sans section choisie — la page d'avant —, aucune règle ne joue.
   */
  function regles() {
    return SECTIONS.map(s => `${HOTE}[data-rs="${s.id}"] ${FICHE}>:not(${s.panneau}){display:none}`
      + (s.dedans ? `\n${HOTE}[data-rs="${s.id}"] ${s.panneau}>:not(${s.dedans}){display:none}` : '')).join('\n');
  }

  /** La liste, à gauche : une entrée par section qui se montre (`visibles` : leurs identifiants), la choisie marquée. */
  function liste(visibles, choisie) {
    const vues = new Set(visibles || []);
    return `<nav class="rs-liste" aria-label="Les sections des réglages">${SECTIONS.filter(s => vues.has(s.id)).map(s =>
      `<button type="button" class="mu-svc rs-entree${s.id === choisie ? ' actif' : ''}" data-rs-choisir="${s.id}" aria-current="${s.id === choisie}">`
      + `<span class="mu-svc-ico" aria-hidden="true">${pic(s.ico)}</span><span class="mu-svc-txt"><b>${esc(s.nom)}</b></span></button>`).join('')}</nav>`;
  }

  /** La section à montrer : celle qu'on a choisie si elle se montre encore ; sinon la première de la liste ; sinon rien. */
  function choix(voulue, visibles) {
    const vues = new Set(visibles || []);
    if (voulue && vues.has(voulue) && section(voulue)) return voulue;
    const premiere = SECTIONS.find(s => vues.has(s.id));
    return premiere ? premiere.id : null;
  }

  /** La section choisie, retenue dans ce navigateur ; une valeur inconnue, ou un stockage indisponible : rien. */
  function lire(stockage) {
    try { const v = stockage && stockage.getItem(CLE); return section(v) ? v : null; } catch (e) { return null; }
  }
  function ecrire(stockage, id) {
    try { if (stockage && section(id)) stockage.setItem(CLE, id); } catch (e) { /* stockage indisponible : le choix vaut pour la visite */ }
  }

  /**
   * Les réglages rares d'une section, sous le titre « Réglages avancés », séparés du reste par un trait (PROMPT 45d) :
   * plus rien ne se replie. `contenu` : leurs champs, tels que le panneau les écrivait. Rien à ranger : rien n'est écrit.
   */
  function avance(id, contenu) {
    if (!String(contenu || '').trim()) return '';
    return `<section class="rs-avance" data-rs-avance="${esc(id)}"><h4 class="rs-avance-titre">Réglages avancés</h4>`
      + `<div class="rs-avance-corps">${contenu}</div></section>`;
  }

  /* ---- l'aide d'une section, derrière le « ? » de la page (PROMPT 45d) ------------------------------------------- */

  /** Les mots d'un texte, comptés comme la mesure de la règle 8 (tests/charte-budget-browser.cjs). */
  const MOT = /[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu;
  const mots = t => (String(t == null ? '' : t).match(MOT) || []).length;
  /** Une phrase d'explication, pour la règle 8 : douze mots ou plus. */
  const LONGUE = 12;

  /**
   * Ce que le « ? » de la page dit d'une section, rangé dans la section, caché : `html`, sous `titre` (le nom d'un champ,
   * la question d'un « ? ») ; `rang` : 0, une phrase d'état en entier ; 1, le « ? » de la section ; 2, ce qui explique un
   * champ. `id`, facultatif : un champ peut s'y référer (`aria-describedby`).
   */
  function aideBloc(html, titre, rang, id) {
    if (!String(html || '').trim()) return '';
    return `<div class="rs-aide" hidden data-rs-rang="${rang | 0}"${titre ? ` data-rs-titre="${esc(titre)}"` : ''}${id ? ` id="${esc(id)}"` : ''}>${html}</div>`;
  }

  /**
   * Le « ? » d'une section : son nom, puis ce qu'elle a rangé (`blocs` : { titre, html }, dans l'ordre où le lire) ; un
   * titre répété ne se redit pas. Rien de rangé : rien.
   */
  function aideHTML(nom, blocs) {
    const l = (blocs || []).filter(b => b && String(b.html || '').trim());
    if (!l.length) return '';
    let avant = null;
    return `<h3>${esc(nom)}</h3>` + l.map(b => {
      const t = b.titre && b.titre !== avant ? `<h4>${esc(b.titre)}</h4>` : '';
      avant = b.titre || null;
      return t + (/^\s*<(div|p|ul|ol|table|section)\b/i.test(b.html) ? b.html : `<p>${b.html}</p>`);
    }).join('');
  }

  /**
   * Le bout d'une phrase qui reste sur la page : ses `n` premiers mots, puis « … » ; `n` négatif : « … », puis ses `-n`
   * derniers mots. Une phrase qui tient en `|n|` mots reste entière. Les mots gardés sont ceux du texte, dans l'ordre.
   */
  function tete(texte, n) {
    const t = String(texte == null ? '' : texte).replace(/\s+/g, ' ').trim(), k = Math.abs(n | 0);
    if (!k || mots(t) <= k) return t;
    const ms = [...t.matchAll(MOT)];
    if (n > 0) return t.slice(0, ms[k - 1].index + ms[k - 1][0].length).replace(/[\s,;:.—–(-]+$/u, '') + '…';
    return '… ' + t.slice(ms[ms.length - k].index);
  }

  /** Aucun résultat sur la page : ce qui s'y lisait du matériel devient un lien vers « Détails ». */
  function versDetails() {
    return '<p class="mini-note rs-vers-details">Ce que la journée en fait (revenu des vols, lavé, reste propre) se lit dans '
      + '<button type="button" class="lien-discret" data-page="j-stocks">Détails › Stocks et retours →</button></p>';
  }

  /**
   * Les phrases d'état qu'un panneau commun avec la version 2 (reglages.js, non modifié) écrit trop longues, et le
   * nombre de mots qui en restent sur la page (`tete`) : « Soit 6,5 h de travail effectif… ».
   */
  const COUPES = Object.freeze({ '#rg-presence-note': 6 });

  const api = { CLE, SECTIONS, RARES, COUPES, LONGUE, regles, liste, choix, lire, ecrire, avance, aideBloc, aideHTML, tete, mots, versDetails };
  if (NODE) { module.exports = api; return; }

  /**
   * La page. L'adaptateur :
   *   hote()     — l'élément de la page (`#view-reglages`) ;
   *   stockage() — où retenir la section choisie (facultatif).
   */
  class PageReglages {
    constructor(a) {
      this.a = a;
      this.choisie = lire(this.stockage());
      this.poser();
    }

    stockage() { try { return this.a.stockage ? this.a.stockage() : null; } catch (e) { return null; } }

    /** Pose la liste à côté des panneaux, et la règle qui ne montre que la section choisie. Une fois. */
    poser() {
      const d = root.document, hote = this.a.hote(), fiche = hote && hote.querySelector(FICHE);
      if (!hote || !fiche || hote.querySelector('.rs-colonne')) return;
      if (!d.getElementById('rs-regles')) { const st = d.createElement('style'); st.id = 'rs-regles'; st.textContent = regles(); d.head.appendChild(st); }
      // Les deux panneaux que la page écrit sans nom (reglages.js) en reçoivent un : celui de leur section.
      for (const [champ, id] of [['#rg-rendement', 'rg-sim-rythme'], ['#rg-seuils', 'rg-sim-pauses']]) {
        const p = fiche.querySelector(champ), panneau = p && p.closest('.panneau');
        if (panneau && !panneau.id) panneau.id = id;
      }
      const colonne = d.createElement('div');
      colonne.className = 'rs-colonne';
      colonne.innerHTML = '<div class="rs-liste-hote"></div><div class="rs-pied"></div>';
      hote.insertBefore(colonne, fiche);
      // Ce qui vaut pour toute la page — « Remettre les chiffres d'exemple » — vient sous la liste. Où se règle le reste
      // (reglages.js, commun avec la version 2) passe derrière le « ? » de la page (PROMPT 45c f : une seule phrase
      // d'explication sur la page) ; sans lui, sous la liste, comme avant.
      const pied = colonne.querySelector('.rs-pied'), aide = d.getElementById('page-aide-reglages');
      const ailleurs = fiche.querySelector(':scope>.rg-ailleurs'), remise = fiche.querySelector(':scope>.rg-reset-ligne');
      if (ailleurs && aide) { ailleurs.classList.remove('mini-note'); aide.appendChild(ailleurs); } else if (ailleurs) pied.appendChild(ailleurs);
      if (remise) pied.appendChild(remise);
      hote.classList.add('rs');
      colonne.addEventListener('click', e => { const b = e.target.closest('[data-rs-choisir]'); if (b) this.choisir(b.dataset.rsChoisir, true); });
      // Flèches, Début et Fin : d'une section à l'autre, comme dans le menu.
      colonne.addEventListener('keydown', e => {
        const b = e.target.closest('[data-rs-choisir]'); if (!b) return;
        const tous = [...colonne.querySelectorAll('[data-rs-choisir]')], i = tous.indexOf(b);
        const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tous.length - 1 }[e.key];
        if (j === undefined) return;
        e.preventDefault();
        this.choisir(tous[(j + tous.length) % tous.length].dataset.rsChoisir, true);
      });
      // Un panneau arrive, part ou se vide (un réglage qui ne joue pas) : la liste suit.
      if (typeof root.MutationObserver === 'function') new root.MutationObserver(() => this.rendre()).observe(fiche, { childList: true });
      // Un panneau se redessine : ce qui se dépliait, et les phrases d'état trop longues, se rangent à nouveau, avant que
      // la page ne se peigne ; le « ? » de la page, ouvert, suit (PROMPT 45d).
      if (typeof root.MutationObserver === 'function') new root.MutationObserver(r => {
        if (!r.some(x => this.dansUneSection(x.target))) return;
        this.ranger();
        if (typeof root.majPageAide === 'function') root.majPageAide();
      }).observe(fiche, { childList: true, subtree: true });
      this.ranger();
      this.rendre();
    }

    /** Le panneau, ou la part de panneau, d'une section ; rien s'il n'est pas dessiné. */
    partie(s) {
      const hote = this.a.hote(), p = hote && s && hote.querySelector(s.panneau);
      if (!p) return null;
      return s.dedans ? p.querySelector(':scope>' + s.dedans) : p;
    }

    /** Un nœud est-il dans le panneau d'une section ? */
    dansUneSection(n) {
      const e = n && (n.nodeType === 1 ? n : n.parentElement);
      return !!(e && e.closest && e.closest(SECTIONS.map(s => s.panneau).join(',')));
    }

    /**
     * Range chaque section pour le budget de la charte (PROMPT 45d) ; ne touche à rien de ce qui est déjà rangé :
     *   - un « ? » (`details.aide`) quitte la page : son texte, rangé en fin de section, caché, sous sa question ;
     *   - une phrase d'état trop longue (`data-rs-coupe`, `COUPES`) garde ses premiers mots (ou ses derniers), la phrase
     *     entière rangée de même, juste après elle.
     */
    ranger() {
      const hote = this.a.hote(); if (!hote) return;
      for (const s of SECTIONS) {
        const part = this.partie(s); if (!part) continue;
        for (const det of [...part.querySelectorAll('details.aide')]) {
          const q = det.querySelector(':scope>summary'), corps = det.querySelector('.aide-corps');
          const titre = q ? (q.getAttribute('aria-label') || q.textContent).replace(/\s+/g, ' ').trim() : '';
          const html = (corps ? corps.innerHTML : [...det.childNodes].filter(n => n !== q).map(n => n.outerHTML || n.textContent).join('')).trim();
          // Le « ? » du titre de la section : son aide à elle ; un autre, celle d'un champ.
          const rang = det.closest('.titre-aide') ? 1 : 2;
          det.remove();
          part.insertAdjacentHTML('beforeend', aideBloc(html, titre, rang, ''));
        }
        for (const el of part.querySelectorAll('[data-rs-coupe]')) this.couper(el, +el.dataset.rsCoupe);
      }
      for (const [sel, n] of Object.entries(COUPES)) { const el = hote.querySelector(sel); if (el && this.dansUneSection(el)) this.couper(el, n); }
    }

    /**
     * Coupe une phrase d'état trop longue (`n` mots gardés ; négatif : les derniers), dans la page même : les mots gardés
     * restent dans leurs éléments (un gras reste gras), « … » marque la coupe. La phrase entière, telle qu'elle était, se
     * range juste après elle, cachée, pour le « ? » de la page. Une phrase courte (moins de douze mots, ou `|n|` au plus)
     * ne change pas.
     */
    couper(el, n) {
      const k = Math.abs(n | 0), m = mots(el.textContent); if (!k || m <= k || m < LONGUE) return false;
      const d = root.document, entier = el.innerHTML.trim();
      const textes = [], w = d.createTreeWalker(el, root.NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) textes.push(t);
      if (n < 0) textes.reverse();
      let reste = k, dernier = null;
      for (const t of textes) {
        if (!reste) { t.remove(); continue; }
        const m = mots(t.data);
        if (m <= reste) { reste -= m; if (m) dernier = t; continue; }
        const ms = [...t.data.matchAll(MOT)];
        t.data = n > 0 ? t.data.slice(0, ms[reste - 1].index + ms[reste - 1][0].length) : t.data.slice(ms[ms.length - reste].index);
        reste = 0; dernier = t;
      }
      if (n > 0) { if (dernier) dernier.data = dernier.data.replace(/[\s,;:.—–(-]+$/u, ''); el.appendChild(d.createTextNode('…')); }
      else { if (dernier) dernier.data = dernier.data.replace(/^[\s,;:.—–)-]+/u, ''); el.insertBefore(d.createTextNode('… '), el.firstChild); }
      // Un gras dont tout est parti ne reste pas.
      for (const x of [...el.querySelectorAll('b,strong,em,i')].reverse()) if (!x.textContent.trim() && !x.children.length) x.remove();
      // La phrase entière, juste après le bloc qui la porte ; celle d'avant (même élément, redessiné) part.
      const bloc = el.matches('p,div,li') ? el : el.closest('p,div,li') || el;
      if (el.id) { const v = bloc.parentElement && bloc.parentElement.querySelector(`:scope>.rs-aide[data-rs-pour="${el.id}"]`); if (v) v.remove(); }
      bloc.insertAdjacentHTML('afterend', aideBloc(entier, '', 0, ''));
      if (el.id) bloc.nextElementSibling.dataset.rsPour = el.id;
      return true;
    }

    /**
     * Le « ? » de la page, pour la section choisie (PROMPT 45d) : son nom, puis ce qu'elle a rangé — ses phrases d'état
     * en entier, son « ? », ce qui explique ses champs. Rien de rangé : rien (le « ? » ne porte que l'aide de la page).
     */
    aidePage() {
      const hote = this.a.hote(), s = hote && section(hote.dataset.rs), part = this.partie(s);
      if (!part) return '';
      const blocs = [...part.querySelectorAll('.rs-aide')].map((b, i) => ({ rang: +b.dataset.rsRang || 0, i, titre: b.dataset.rsTitre || '', html: b.innerHTML.trim() }))
        .sort((x, y) => x.rang - y.rang || x.i - y.i);
      return aideHTML(s.nom, blocs);
    }

    /** La section a-t-elle quelque chose à régler ? Son panneau est là, n'est pas caché, et porte sa part. */
    seMontre(s) {
      const hote = this.a.hote(), p = hote && hote.querySelector(s.panneau);
      if (!p || p.hidden || p.hasAttribute('data-nj-masque') || !p.firstElementChild) return false;
      return !s.dedans || !!p.querySelector(':scope>' + s.dedans);
    }

    visibles() { return SECTIONS.filter(s => this.seMontre(s)).map(s => s.id); }

    /** Redessine la liste, et montre la section choisie (ou, si elle ne se montre plus, la première). */
    rendre() {
      const hote = this.a.hote(), boite = hote && hote.querySelector('.rs-liste-hote'); if (!boite) return;
      const visibles = this.visibles(), id = choix(this.choisie, visibles);
      if (id) hote.dataset.rs = id; else delete hote.dataset.rs;
      const html = liste(visibles, id);
      if (this.dessin === html) return;
      const focus = boite.contains(root.document.activeElement);
      boite.innerHTML = html; this.dessin = html;
      if (focus) { const b = boite.querySelector('.actif'); if (b) b.focus(); }
    }

    /** Montre une section. `focus` : le geste vient de la liste, le clavier y reste. */
    choisir(id, focus) {
      if (!section(id)) return;
      this.choisie = id;
      ecrire(this.stockage(), id);
      this.rendre();
      const hote = this.a.hote(), fiche = hote && hote.querySelector(FICHE);
      if (fiche) fiche.scrollTop = 0;
      if (focus) { const b = hote && hote.querySelector('.rs-liste [data-rs-choisir="' + id + '"]'); if (b) b.focus(); }
      // Le « ? » de la page, ouvert, dit l'aide de la section choisie.
      if (typeof root.majPageAide === 'function') root.majPageAide();
    }

    /** La section qui porte un élément de la page, ou rien. */
    sectionDe(el) {
      const hote = this.a.hote(); if (!el || !hote || !hote.contains(el)) return null;
      const s = SECTIONS.find(x => { const p = hote.querySelector(x.panneau); return !!p && p.contains(el) && (!x.dedans || !!el.closest(x.panneau + '>' + x.dedans)); });
      return s ? s.id : null;
    }

    /** Montre un élément de la page : sa section (ses « Réglages avancés » ne se replient plus). */
    montrer(el) {
      const id = this.sectionDe(el); if (!id) return false;
      this.choisir(id);
      return true;
    }
  }

  root.OrlyReglagesPage = { ...api, PageReglages };
})(typeof window !== 'undefined' ? window : globalThis);
