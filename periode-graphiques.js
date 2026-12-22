/* ==========================================================================
 *  LES GRAPHIQUES DE LA PAGE « PÉRIODE » (version 1, évolution 39)
 *  ------------------------------------------------------------------------
 *  Des dessins en SVG, un sens par couleur, la même dans les quatre vues
 *  (periode.css, jetons du visuel) : le calcul, les personnes et le simulé
 *  des groupes du calage, « aux temps par vol » (--ds-d1, évolution 44 b) ;
 *  le prévu calé et sa fourchette (--ds-d3,
 *  RETOUCHE 51.1) ; le jour le plus chargé et ce que le calage ajoute
 *  (--ds-d4) ; les heures sup (--ds-d6) ; les retards (jeton du retard) ; le
 *  réel des mois passés (couleur de texte). Jamais deux échelles sur un même
 *  graphique ; jamais la couleur seule : une forme (un rond, un carré, un
 *  cercle, un trait plein, en tirets ou en pointillé) et un mot dans la légende.
 *    — la courbe des personnes de l'unité, jour par jour, et dessous, sur le
 *      même axe des jours, les heures sup en barres ;
 *    — la petite courbe d'un service (« Par service ») ;
 *    — la courbe « Avant et après » ; deux points reliés (un groupe du
 *      calage) ; la barre d'un critère du verdict ; sans calage utilisé, la
 *      courbe du calcul et du réel des mois passés (RETOUCHE 51.1 c).
 *  Chaque graphique a un nom lisible par un lecteur d'écran. `suivre` pose la
 *  bulle : au survol ou au focus, les flèches lisent un jour.
 *  Fonctions pures, sauf `suivre` et `montrerBulle`, qui touchent la page.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  /** Les marges du dessin d'une suite de jours : la même pour la courbe et les barres, qui partagent l'axe des jours. */
  const MARGE_G = 48, MARGE_D = 16, LARGEUR_MIN = 320, ETIQUETTE_MIN = 44;
  const HAUT_COURBE = 176, HAUT_BARRES = 72, AXE = 22, HAUT_ETIQUETTE = 30;
  const jourCourt = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const etiquette = d => JOURS[new Date(d + 'T12:00:00Z').getUTCDay()] + ' ' + jourCourt(d);
  const nombre = (x, k = 1) => (Math.round(x * 10 ** k) / 10 ** k + 0).toLocaleString('fr-FR', { maximumFractionDigits: k });
  const fini = x => typeof x === 'number' && Number.isFinite(x);
  const f1 = x => x.toFixed(1);
  /** Des heures, depuis des minutes : « 30 h », « 2,5 h ». */
  /**
   * Des heures, à la manière de toute la page (évolution 15 d : jamais plus de 59 minutes, jamais d'heures décimales) :
   * « 45 min », « 2 h 05 » sous 10 h, « 260 h » au-delà ; « 0 h » pour rien. `enDeux` : [le nombre, son unité], pour un chiffre.
   */
  function enDeux(min) {
    const m = Math.round(min || 0);
    if (!m) return ['0', 'h'];
    if (m < 60) return [String(m), 'min'];
    if (m < 600) return [Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'), ''];
    return [nombre(m / 60, 0), 'h'];
  }
  const heures = min => enDeux(min).filter(Boolean).join(' ');

  /** Un haut d'échelle « rond » au-dessus de `v` : 1, 2, 5 × 10^k. */
  function hautRond(v) {
    if (!(v > 0)) return 1;
    const p = 10 ** Math.floor(Math.log10(v)), m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  /** La géométrie d'une suite de `n` jours sur `largeur` pixels : une bande par jour, `x(i)` en son milieu. */
  function geometrie(n, largeur) {
    const L = Math.max(LARGEUR_MIN, Math.round(largeur || 0)), bande = (L - MARGE_G - MARGE_D) / Math.max(1, n);
    return { L, n, bande, x: i => MARGE_G + bande * (i + 0.5) };
  }
  const reperes = g => ' data-n="' + g.n + '" data-gauche="' + MARGE_G + '" data-droite="' + MARGE_D + '"';

  /** Un trait par suite de jours qui se suivent et que `garde(j)` retient : « M … L … », coupé ailleurs. */
  function trait(jours, garde, x, y) {
    let d = '', ouvert = false;
    jours.forEach((j, i) => {
      if (!garde(j)) { ouvert = false; return; }
      d += (ouvert ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(j, i));
      ouvert = true;
    });
    return d;
  }
  /** Une aire entre deux bornes (`bas(j)`, `haut(j)`), par suite de jours retenus. */
  function aire(jours, garde, x, bas, haut) {
    const morceaux = [];
    let cur = [];
    jours.forEach((j, i) => { if (garde(j)) cur.push(i); else { if (cur.length) morceaux.push(cur); cur = []; } });
    if (cur.length) morceaux.push(cur);
    return morceaux.map(m => 'M' + m.map(i => f1(x(i)) + ' ' + f1(haut(jours[i]))).join('L')
      + 'L' + m.slice().reverse().map(i => f1(x(i)) + ' ' + f1(bas(jours[i]))).join('L') + 'Z').join('');
  }
  /** Le fond discret des samedis et des dimanches. */
  const fondsWeekEnd = (jours, g, haut, bas) => jours.map((j, i) => (!j.weekEnd ? ''
    : '<rect class="pvg-weekend" x="' + f1(g.x(i) - g.bande / 2) + '" y="' + haut + '" width="' + f1(g.bande) + '" height="' + (bas - haut) + '"/>')).join('');
  /** Les jours sous l'axe, assez espacés pour se lire. */
  function joursSousLAxe(jours, g, y) {
    const pas = Math.max(1, Math.ceil(ETIQUETTE_MIN / g.bande));
    return jours.map((j, i) => (i % pas ? '' : '<text class="pvg-jour" x="' + f1(g.x(i)) + '" y="' + y + '">' + esc(jourCourt(j.date)) + '</text>')).join('');
  }
  /** Trois traits de grille et leur valeur, chacune écrite une fois. */
  function grille(max, y, g, ecrire) {
    const vus = new Set();
    return [0, max / 2, max].filter(v => !vus.has(ecrire(v)) && vus.add(ecrire(v))).map(v => '<line class="pvg-grille" x1="' + MARGE_G + '" x2="' + (g.L - MARGE_D)
      + '" y1="' + f1(y(v)) + '" y2="' + f1(y(v)) + '"/><text class="pvg-echelle" x="' + (MARGE_G - 6) + '" y="' + f1(y(v) + 4) + '">' + esc(ecrire(v)) + '</text>').join('');
  }
  const curseur = (haut, bas) => '<line class="pvg-curseur" x1="0" x2="0" y1="' + haut + '" y2="' + bas + '" hidden/>';

  /* ---- la courbe des personnes (vue d'ensemble, évolution 39 c 2) ------------------------------------- */

  /** Le nom de la courbe des personnes, pour qui ne la voit pas. `o` : { moyenne, pic, calage, cale (la moyenne du prévu calé) }. */
  function decrirePersonnes(jours, o) {
    if (!jours.length) return 'Aucun jour.';
    const c = jours.filter(j => j.complet && fini(j.personnes)), r = c.filter(j => j.retards > 0).length, inc = jours.filter(j => !j.complet).length;
    const jf = c.filter(j => j.jamais > 0).length;
    const v = c.map(j => j.personnes);
    return 'Personnes de l’unité, jour par jour, du ' + jourCourt(jours[0].date) + ' au ' + jourCourt(jours[jours.length - 1].date)
      + (v.length ? ' : ' + nombre(o.moyenne, 0) + ' en moyenne, de ' + Math.min(...v) + ' à ' + Math.max(...v) + ' selon le jour' : '')
      + (o.pic ? ' ; jour le plus chargé ' + etiquette(o.pic.date) + ' (' + o.pic.personnes + ')' : '')
      + (o.calage ? ' ; d’après les heures réelles, ' + (fini(o.cale) ? nombre(o.cale, 0) + ' ETP en moyenne, ' : '') + 'fourchette (8 jours sur 10) autour de chaque jour' : '')
      + (r ? ' ; des retards ' + (r > 1 ? r + ' jours' : 'un jour') : '') + (jf ? ' ; des commandes jamais finies ' + (jf > 1 ? jf + ' jours' : 'un jour') : '')
      + (inc ? ' ; ' + inc + (inc > 1 ? ' jours incomplets' : ' jour incomplet') : '') + '.';
  }

  /**
   * La courbe « Personnes de l'unité, jour par jour » : un rond par jour (creux pour un jour incomplet), le trait entre les
   * jours complets qui se suivent, la moyenne en pointillé, le jour le plus chargé marqué et nommé, un cercle autour des
   * jours qui ont des retards, un losange autour de ceux qui ont une commande jamais finie (évolution 54 c), les week-ends
   * sur un fond discret ; avec un calage utilisé (RETOUCHE 51.1 a 2), une seconde
   * ligne, le prévu calé, et sa fourchette autour d'elle ; la ligne des personnes reste celle du calcul.
   * `jours` : PL.joursDe ; `o` : { largeur, moyenne, pic: { date, personnes }, calage, cale }.
   */
  function courbeDesPersonnes(jours, o) {
    if (!jours.length) return '<p class="mini-note">Aucun jour de travail : pas de courbe.</p>';
    const g = geometrie(jours.length, o.largeur), haut = HAUT_ETIQUETTE, bas = HAUT_COURBE;
    const max = hautRond(Math.max(1, ...jours.flatMap(j => [j.personnes, j.cale, j.p90]).filter(fini)));
    const y = v => haut + (bas - haut) * (1 - v / max);
    const fourchette = o.calage ? '<path class="pvg-fourchette" d="' + aire(jours, j => j.complet && fini(j.p10) && fini(j.p90), g.x, j => y(j.p10), j => y(j.p90)) + '"/>'
      + '<path class="pvg-cale pvg-cale-ligne" d="' + trait(jours, j => j.complet && fini(j.cale), g.x, j => y(j.cale)) + '"/>' : '';
    const moyenne = fini(o.moyenne) ? '<line class="pvg-moyenne" x1="' + MARGE_G + '" x2="' + (g.L - MARGE_D) + '" y1="' + f1(y(o.moyenne)) + '" y2="' + f1(y(o.moyenne)) + '"/>'
      + '<text class="pvg-moyenne-mot" x="' + (g.L - MARGE_D) + '" y="' + f1(y(o.moyenne) - 6) + '">moyenne ' + esc(nombre(o.moyenne, 0)) + '</text>' : '';
    const ronds = jours.map((j, i) => {
      if (!fini(j.personnes)) return '';
      const cx = f1(g.x(i)), cy = f1(y(j.personnes)), pic = o.pic && o.pic.date === j.date;
      return (j.complet && j.jamais > 0 ? '<rect class="pvg-jamais" x="' + f1(g.x(i) - 9) + '" y="' + f1(y(j.personnes) - 9) + '" width="18" height="18" transform="rotate(45 ' + cx + ' ' + cy + ')"/>' : '')
        + (j.complet && j.retards > 0 ? '<circle class="pvg-retard" cx="' + cx + '" cy="' + cy + '" r="8"/>' : '')
        + '<circle class="pvc-point pvg-point' + (j.complet ? '' : ' pvc-incomplet') + (pic ? ' pvg-pic' : '') + '" cx="' + cx + '" cy="' + cy + '" r="' + (pic ? 5.5 : 4) + '"/>';
    }).join('');
    const i = o.pic ? jours.findIndex(j => j.date === o.pic.date) : -1;
    const nomPic = i < 0 ? '' : (() => {
      const x = g.x(i), cote = x > g.L * 0.7 ? 'end' : x < g.L * 0.3 ? 'start' : 'middle';
      return '<text class="pvg-pic-mot" x="' + f1(x) + '" y="' + f1(Math.max(14, y(o.pic.personnes) - 12)) + '" text-anchor="' + cote + '">le plus chargé : '
        + esc(etiquette(o.pic.date)) + ', ' + o.pic.personnes + '</text>';
    })();
    return '<svg class="ds-graphique pvg-svg pvg-personnes" width="' + g.L + '" height="' + (bas + 6) + '" viewBox="0 0 ' + g.L + ' ' + (bas + 6) + '" role="img" aria-label="'
      + esc(decrirePersonnes(jours, o)) + '"' + reperes(g) + '>' + fondsWeekEnd(jours, g, haut - 6, bas) + grille(max, y, g, v => nombre(v, 0)) + fourchette + moyenne
      + '<path class="pvc-unite pvg-ligne" d="' + trait(jours, j => j.complet && fini(j.personnes), g.x, j => y(j.personnes)) + '"/>' + ronds + nomPic
      + curseur(haut - 6, bas) + '</svg>';
  }

  /** Le nom du graphique des heures sup. */
  function decrireHeuresSup(jours) {
    const c = jours.filter(j => j.complet), avec = c.filter(j => j.heuresSup > 0);
    if (!avec.length) return 'Heures sup, jour par jour : aucune.';
    const m = avec.reduce((a, j) => (j.heuresSup > a.heuresSup ? j : a));
    return 'Heures sup, jour par jour : ' + heures(c.reduce((n, j) => n + j.heuresSup, 0)) + ' en tout, sur ' + avec.length + (avec.length > 1 ? ' jours' : ' jour')
      + ' ; le plus : ' + etiquette(m.date) + ', ' + heures(m.heuresSup) + '.';
  }
  /** « Heures sup, jour par jour », en barres, sous la courbe des personnes et sur le même axe des jours (sa propre échelle, en heures). */
  function barresDesHeuresSup(jours, o) {
    if (!jours.length) return '';
    const g = geometrie(jours.length, o.largeur), haut = 8, bas = HAUT_BARRES;
    const max = hautRond(Math.max(1, ...jours.map(j => (j.heuresSup || 0) / 60)));
    const y = v => haut + (bas - haut) * (1 - v / max), l = Math.max(2, Math.min(18, g.bande * 0.64));
    const barres = jours.map((j, i) => (!(j.heuresSup > 0) ? '' : '<rect class="pvg-barre' + (j.complet ? '' : ' pvc-incomplet') + '" x="' + f1(g.x(i) - l / 2) + '" y="'
      + f1(y(j.heuresSup / 60)) + '" width="' + f1(l) + '" height="' + f1(bas - y(j.heuresSup / 60)) + '"/>')).join('');
    return '<svg class="ds-graphique pvg-svg pvg-heures-sup" width="' + g.L + '" height="' + (bas + AXE) + '" viewBox="0 0 ' + g.L + ' ' + (bas + AXE) + '" role="img" aria-label="'
      + esc(decrireHeuresSup(jours)) + '"' + reperes(g) + '>' + fondsWeekEnd(jours, g, 0, bas) + grille(max, y, g, v => nombre(v, 0) + ' h') + barres
      + joursSousLAxe(jours, g, bas + AXE - 6) + curseur(0, bas) + '</svg>';
  }

  /* ---- la petite courbe d'un service (« Par service », évolution 39 d) ---------------------------------- */

  const PETITE = { L: 148, H: 30, M: 4 };
  /**
   * La petite courbe d'une suite (`serie` : [{ date, complet, v }]) : le trait entre les jours complets, un rond creux pour
   * un jour incomplet, le jour le plus chargé (`pic` : sa date) en rond plein. Sans échelle écrite : la moyenne et le jour
   * le plus chargé sont dans les colonnes à côté.
   */
  function petiteCourbe(serie, pic) {
    const n = serie.length, { L, H, M } = PETITE, bande = (L - 2 * M) / Math.max(1, n), x = i => M + bande * (i + 0.5);
    const v = serie.map(p => p.v).filter(fini), max = Math.max(1e-9, ...v), min = Math.min(0, ...v);
    const y = w => M + (H - 2 * M) * (1 - (w - min) / (max - min || 1));
    const ronds = serie.map((p, i) => (!fini(p.v) ? '' : p.date === pic ? '<circle class="pvg-pic" cx="' + f1(x(i)) + '" cy="' + f1(y(p.v)) + '" r="3"/>'
      : p.complet ? '' : '<circle class="pvg-mini-incomplet" cx="' + f1(x(i)) + '" cy="' + f1(y(p.v)) + '" r="2.2"/>')).join('');
    return '<svg class="pvg-mini" width="' + L + '" height="' + H + '" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true" data-n="' + n + '" data-gauche="' + M
      + '" data-droite="' + M + '"><path class="pvg-mini-ligne" d="' + trait(serie, p => p.complet && fini(p.v), x, p => y(p.v)) + '"/>' + ronds
      + '<line class="pvg-curseur" x1="0" x2="0" y1="0" y2="' + H + '" hidden/></svg>';
  }

  /* ---- « Avant et après calage » (évolution 39 f) ------------------------------------------------------- */

  /** Le nom de la courbe « Avant et après », en ETP (évolution 44 b). `o` : { tel, cale }. */
  function decrireAvantApres(jours, o) {
    const r = jours.filter(j => fini(j.reel)).length;
    return 'Avant et après, jour par jour, en ETP, du ' + jourCourt(jours[0].date) + ' au ' + jourCourt(jours[jours.length - 1].date) + ' : aux temps par vol, '
      + nombre(o.tel, 1) + ' ETP en moyenne, et le résultat calé, ' + nombre(o.cale, 1) + ' ETP en moyenne' + (r ? ' ; le réel des mois passés sur ' + r + (r > 1 ? ' jours' : ' jour') : '') + '.';
  }
  /**
   * La courbe « Avant et après, jour par jour » : le simulé des groupes (« aux temps par vol ») en tirets, le résultat calé en trait plein,
   * l'espace entre les deux teinté (ce que le calage ajoute, ou ce qu'il retire) ; le réel des mois passés en carrés et en
   * tirets quand la période en a. `jours` : PL.avantApres(…).jours ; `o` : { largeur, tel, cale }.
   */
  function courbeAvantApres(jours, o) {
    if (!jours.length) return '';
    const g = geometrie(jours.length, o.largeur), haut = 10, bas = HAUT_COURBE - 10;
    const max = hautRond(Math.max(1, ...jours.flatMap(j => [j.simule, j.prevu, j.reel]).filter(fini)));
    const y = v => haut + (bas - haut) * (1 - v / max), garde = j => j.complet && fini(j.simule) && fini(j.prevu);
    // L'espace entre les deux : une aire par jour (ajouté au-dessus du calcul, retiré en dessous).
    const entre = jours.map((j, i) => {
      if (!garde(j)) return '';
      const a = y(j.simule), b = y(j.prevu), l = g.bande * 0.92;
      return Math.abs(a - b) < 0.5 ? '' : '<rect class="pvg-entre ' + (j.prevu > j.simule ? 'pvg-ajoute' : 'pvg-retire') + '" x="' + f1(g.x(i) - l / 2) + '" y="' + f1(Math.min(a, b))
        + '" width="' + f1(l) + '" height="' + f1(Math.abs(a - b)) + '"/>';
    }).join('');
    const avecReel = jours.some(j => fini(j.reel));
    const reel = !avecReel ? '' : '<path class="pvc-reel" d="' + trait(jours, j => fini(j.reel), g.x, j => y(j.reel)) + '"/>'
      + jours.map((j, i) => (!fini(j.reel) ? '' : '<rect class="pvc-reel-point" x="' + f1(g.x(i) - 3.5) + '" y="' + f1(y(j.reel) - 3.5) + '" width="7" height="7"/>')).join('');
    return '<svg class="ds-graphique pvg-svg pvg-avant-apres" width="' + g.L + '" height="' + (bas + AXE) + '" viewBox="0 0 ' + g.L + ' ' + (bas + AXE) + '" role="img" aria-label="'
      + esc(decrireAvantApres(jours, o)) + '"' + reperes(g) + '>' + grille(max, y, g, v => nombre(v, 0)) + entre
      + '<path class="pvg-tel-quel" d="' + trait(jours, garde, g.x, j => y(j.simule)) + '"/>'
      + '<path class="pvg-cale" d="' + trait(jours, garde, g.x, j => y(j.prevu)) + '"/>' + reel + joursSousLAxe(jours, g, bas + AXE - 6) + curseur(haut, bas) + '</svg>';
  }

  /** Le nom de la courbe du calcul et du réel des mois passés, pour qui ne la voit pas ; le réel en ETP (évolution 44 b). */
  function decrireCalculEtReel(jours) {
    const moy = l => l.reduce((a, x) => a + x, 0) / l.length;
    const c = jours.filter(j => j.complet && fini(j.personnes)).map(j => j.personnes), r = jours.filter(j => fini(j.reel)).map(j => j.reel);
    return 'Le calcul et le réel des mois passés, jour par jour, du ' + jourCourt(jours[0].date) + ' au ' + jourCourt(jours[jours.length - 1].date)
      + ' : personnes de l’unité' + (c.length ? ', ' + nombre(moy(c), 0) + ' en moyenne' : '')
      + ' ; le réel des mois passés sur ' + r.length + (r.length > 1 ? ' jours' : ' jour') + (r.length ? ', ' + nombre(moy(r), 1) + ' ETP en moyenne' : '') + '.';
  }
  /**
   * « Avant et après calage » sans calage utilisé (RETOUCHE 51.1 c) : la courbe d'avant, le calcul (les personnes de
   * l'unité, au bleu du calcul : un rond par jour, creux pour un jour incomplet) et le réel des mois passés (des carrés et un
   * pointillé, en couleur de texte, comme dans « Avant et après »). `jours` : PL.calculEtReel(…) ; `o` : { largeur }.
   */
  function courbeCalculEtReel(jours, o) {
    if (!jours.length) return '';
    const g = geometrie(jours.length, o.largeur), haut = 10, bas = HAUT_COURBE - 10;
    const max = hautRond(Math.max(1, ...jours.flatMap(j => [j.personnes, j.reel]).filter(fini)));
    const y = v => haut + (bas - haut) * (1 - v / max);
    const ronds = jours.map((j, i) => (!fini(j.personnes) ? '' : '<circle class="pvc-point pvg-point' + (j.complet ? '' : ' pvc-incomplet') + '" cx="' + f1(g.x(i))
      + '" cy="' + f1(y(j.personnes)) + '" r="4"/>')).join('');
    const reel = '<path class="pvc-reel" d="' + trait(jours, j => fini(j.reel), g.x, j => y(j.reel)) + '"/>'
      + jours.map((j, i) => (!fini(j.reel) ? '' : '<rect class="pvc-reel-point" x="' + f1(g.x(i) - 3.5) + '" y="' + f1(y(j.reel) - 3.5) + '" width="7" height="7"/>')).join('');
    return '<svg class="ds-graphique pvg-svg pvg-reel" width="' + g.L + '" height="' + (bas + AXE) + '" viewBox="0 0 ' + g.L + ' ' + (bas + AXE) + '" role="img" aria-label="'
      + esc(decrireCalculEtReel(jours)) + '"' + reperes(g) + '>' + fondsWeekEnd(jours, g, haut, bas) + grille(max, y, g, v => nombre(v, 0))
      + '<path class="pvc-unite pvg-ligne" d="' + trait(jours, j => j.complet && fini(j.personnes), g.x, j => y(j.personnes)) + '"/>' + ronds + reel
      + joursSousLAxe(jours, g, bas + AXE - 6) + curseur(haut, bas) + '</svg>';
  }

  /** Deux points reliés sur une même échelle (`max`) : le simulé, aux temps par vol (creux, au bleu du calcul), et le résultat calé (plein). */
  function haltere(tel, cale, max) {
    const L = 150, H = 20, M = 7, x = v => M + (L - 2 * M) * Math.max(0, Math.min(1, (v || 0) / (max || 1)));
    if (!fini(tel) || !fini(cale)) return '';
    return '<svg class="pvg-haltere" width="' + L + '" height="' + H + '" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true">'
      + '<line class="pvg-axe" x1="' + M + '" x2="' + (L - M) + '" y1="' + H / 2 + '" y2="' + H / 2 + '"/>'
      + '<line class="pvg-lien ' + (cale > tel ? 'pvg-ajoute' : 'pvg-retire') + '" x1="' + f1(x(tel)) + '" x2="' + f1(x(cale)) + '" y1="' + H / 2 + '" y2="' + H / 2 + '"/>'
      + '<circle class="pvg-point-tel" cx="' + f1(x(tel)) + '" cy="' + H / 2 + '" r="4.5"/><circle class="pvg-point-cale" cx="' + f1(x(cale)) + '" cy="' + H / 2 + '" r="4.5"/></svg>';
  }

  /**
   * La barre d'un critère du verdict : la zone admise (les seuils de moteur/apprendre.js), un repère à la valeur. `c` :
   * PL.criteres(…)[k].
   */
  function barreDuCritere(c) {
    const L = 220, H = 22, M = 6, [a, b] = c.echelle, x = v => M + (L - 2 * M) * Math.max(0, Math.min(1, (v - a) / (b - a || 1)));
    const zone = '<rect class="pvg-zone" x="' + f1(x(c.zone[0])) + '" y="5" width="' + f1(x(c.zone[1]) - x(c.zone[0])) + '" height="' + (H - 10) + '"/>';
    const repere = fini(c.valeur) ? '<path class="pvg-repere ' + (c.tient ? 'pvg-tient' : 'pvg-tient-pas') + '" d="M' + f1(x(c.valeur)) + ' 1V' + (H - 1) + '"/>'
      + '<path class="pvg-repere-pointe ' + (c.tient ? 'pvg-tient' : 'pvg-tient-pas') + '" d="M' + f1(x(c.valeur) - 5) + ' 0H' + f1(x(c.valeur) + 5) + 'L' + f1(x(c.valeur)) + ' 6Z"/>' : '';
    return '<svg class="pvg-critere" width="' + L + '" height="' + H + '" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true">'
      + '<line class="pvg-axe" x1="' + M + '" x2="' + (L - M) + '" y1="' + H / 2 + '" y2="' + H / 2 + '"/>' + zone + repere + '</svg>';
  }

  /* ---- la bulle (évolution 39 h) ------------------------------------------------------------------------- */

  /**
   * Montrer la bulle d'un cadre (`.pvg-bulle`, son enfant) au-dessus du point (x, y), en pixels du cadre ; `texte` null la
   * cache. Elle est aussi lue (role="status") : réécrite seulement quand elle change.
   */
  function montrerBulle(cadre, texte, x, y) {
    const b = cadre && cadre.querySelector(':scope > .pvg-bulle'); if (!b) return;
    if (texte == null) { b.hidden = true; return; }
    if (b.textContent !== texte) b.textContent = texte;
    b.hidden = false;
    const l = b.offsetWidth, w = cadre.clientWidth;
    // Un petit cadre (`data-bulle-libre` : une petite courbe dans un tableau) laisse sa bulle passer au-dessus de lui.
    const libre = cadre.hasAttribute('data-bulle-libre');
    b.style.left = Math.max(0, Math.min(w - l, x - l / 2)) + 'px';
    b.style.top = (libre ? -b.offsetHeight - 6 : Math.max(0, y - b.offsetHeight - 10)) + 'px';
  }

  /**
   * Suivre une suite de jours dans un cadre (focusable) qui porte un ou plusieurs dessins de même géométrie (`data-n`,
   * `data-gauche`, `data-droite`) : la souris ou les flèches choisissent un jour, un trait le marque dans chaque dessin, la
   * bulle dit le jour et ses valeurs (`texte(i)`). Les écouteurs se posent une fois ; `cadre.__suivi.texte` se remplace à
   * chaque dessin. `depart` : le jour lu au premier focus.
   */
  function suivre(cadre, texte, depart = 0) {
    if (!cadre) return;
    if (cadre.__suivi) { cadre.__suivi.texte = texte; cadre.__suivi.depart = depart; cadre.__suivi.ici = null; montrerBulle(cadre, null); return; }
    const s = cadre.__suivi = { texte, depart, ici: null };
    const svgs = () => [...cadre.querySelectorAll('svg[data-n]')];
    const montrer = i => {
      const l = svgs(); if (!l.length) return;
      const n = +l[0].dataset.n, j = Math.max(0, Math.min(n - 1, i)); s.ici = j;
      let haut = Infinity;
      for (const svg of l) {
        const g = +svg.dataset.gauche, w = +svg.getAttribute('width') - g - +svg.dataset.droite, xj = f1(g + w / n * (j + 0.5)), c = svg.querySelector('.pvg-curseur');
        if (c) { c.setAttribute('x1', xj); c.setAttribute('x2', xj); c.removeAttribute('hidden'); }
        haut = Math.min(haut, svg.getBoundingClientRect().top);
      }
      const r = l[0].getBoundingClientRect(), k = cadre.getBoundingClientRect(), g = +l[0].dataset.gauche;
      const x = r.left - k.left + g + (r.width - g - +l[0].dataset.droite) / n * (j + 0.5);
      montrerBulle(cadre, s.texte(j), x, haut - k.top + 12);
    };
    const cacher = () => {
      if (cadre.contains(document.activeElement) && document.activeElement === cadre) return;
      for (const c of cadre.querySelectorAll('.pvg-curseur')) c.setAttribute('hidden', '');
      montrerBulle(cadre, null);
    };
    cadre.addEventListener('mousemove', e => {
      const svg = svgs()[0]; if (!svg) return;
      const r = svg.getBoundingClientRect(), g = +svg.dataset.gauche, w = r.width - g - +svg.dataset.droite;
      montrer(Math.floor((e.clientX - r.left - g) / w * +svg.dataset.n));
    });
    cadre.addEventListener('mouseleave', cacher);
    cadre.addEventListener('focus', () => montrer(s.ici ?? s.depart));
    cadre.addEventListener('blur', () => { s.ici = s.ici ?? null; for (const c of cadre.querySelectorAll('.pvg-curseur')) c.setAttribute('hidden', ''); montrerBulle(cadre, null); });
    cadre.addEventListener('keydown', e => {
      const n = svgs()[0] ? +svgs()[0].dataset.n : 0; if (!n) return;
      const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (k) { e.preventDefault(); montrer((s.ici ?? s.depart) + (s.ici === null ? 0 : k)); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); montrer(e.key === 'Home' ? 0 : n - 1); }
    });
  }

  const api = { MARGE_G, MARGE_D, geometrie, hautRond, heures, enDeux, etiquette, decrirePersonnes, courbeDesPersonnes, decrireHeuresSup, barresDesHeuresSup,
    petiteCourbe, decrireAvantApres, courbeAvantApres, decrireCalculEtReel, courbeCalculEtReel, haltere, barreDuCritere, montrerBulle, suivre };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyPeriodeGraphiques = api;
})(typeof window !== 'undefined' ? window : globalThis);
