/* ==========================================================================
 *  LE DESSIN DE LA VUE EN DIRECT (évolution 16 b, v1 ; évolution 40)
 *  ------------------------------------------------------------------------
 *  La scène se dessine dans un canvas 2D, sans bibliothèque : des sols, des
 *  boîtes à trois faces, des personnages, des chariots, des étiquettes — des
 *  volumes simples, des couleurs à plat, aucune texture. Chaque fonction
 *  reçoit le contexte du canvas et le projecteur de la caméra
 *  (direct-camera.js) : elle dessine pour l'angle courant.
 *
 *  Évolution 40 (PROMPT 52, règle 18 de la charte) : quelques détails de
 *  métier — le socle du site, les dalles, une ombre au sol sous chaque boîte,
 *  une table à plateau et pieds, des rayonnages à trois niveaux et leurs
 *  cartons, le tapis d'une ligne, le voyant de son bras, la bande d'un
 *  tunnel, le corps d'un chariot et ses marques, la coiffe d'une
 *  personne, les bulles des états. RETOUCHE 52.2 : un trait fin cerne le
 *  dessus de chaque boîte (`ARETE`) ; un chariot d'inox porte la couleur de
 *  sa compagnie — de près, une pastille carrée sur ses faces vues
 *  (`facesPastille`) ; de loin, son dessus (`pal.boite(nom, dessus)`). Chaque
 *  détail se pose sur les faces tournées vers l'œil (`devant`) : aucun angle
 *  n'est écrit ici. Aucun ne montre une quantité : le motif des cartons est
 *  le même partout.
 *
 *  Les couleurs viennent des jetons de direct.css, eux-mêmes tirés de ceux
 *  de ds.css : elles suivent le thème, clair ou sombre.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Les jetons de couleur de la scène (`--dv-<nom>`, direct.css). */
  const JETONS = ['fond', 'sol', 'couloir', 'route', 'zone', 'dalle', 'lisere', 'socle', 'ombre', 'arete', 'pause', 'mur', 'machine', 'tapis', 'bande', 'bras', 'eteint',
    'rayonnage', 'carton', 'table', 'plateau', 'pied', 'chariot', 'peau', 'coiffe', 'travail', 'attente', 'neutre',
    'critique', 'ok', 'repas', 'equipement', 'sale', 'texte', 'texte2', 'etiquette', 'bordure', 'choisi', 'vehicule', 'avion',
    // La couleur d'une compagnie (RETOUCHE 52.2 c) : les douze des pastilles de l'outil, par rang, et le ton neutre.
    ...Array.from({ length: 12 }, (_, i) => 'cie-' + (i + 1)), 'cie-neutre'];
  /** L'ombre de chaque face d'une boîte, selon le côté qu'elle regarde : la lumière ne tourne pas avec la caméra. */
  const OMBRES = { x1: 0.30, y1: 0.16, x0: 0.22, y0: 0.36 };
  /**
   * Les boîtes dont les faces prennent une part de ces ombres (RETOUCHE 52.3 c), et le jeton qui la donne, un nombre de 0
   * à 1 (1 sans lui) : le chariot d'inox, dont chaque face doit porter la pastille de sa compagnie à 3 pour 1 au moins ;
   * en thème clair, ses faces s'éclaircissent aussi peu qu'il le faut (direct.css) ; son dessus ne change pas.
   */
  const RELIEF = { chariot: 'chariot-relief' };
  /**
   * La lumière, dans le repère du site : elle ne tourne pas avec la caméra. Elle vient du côté des faces les plus claires
   * (y1, puis x0, `OMBRES`) ; l'ombre d'un point à z mètres du sol y tombe à (z·x, z·y) de lui : une boîte haute de h porte
   * une ombre longue d'environ 0,75 h.
   */
  const SOLEIL = { x: 0.42, y: -0.62 };

  /** Une couleur calculée par le navigateur (« rgb(1, 2, 3) », « color(srgb 0.1 0.2 0.3) », « #abc ») en [r, v, b]. */
  function rvb(texte) {
    const t = String(texte || '').trim();
    let m = /^#([0-9a-f]{3,8})$/i.exec(t);
    if (m) { const h = m[1].length < 6 ? [...m[1].slice(0, 3)].map(c => c + c).join('') : m[1].slice(0, 6); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
    m = /^rgba?\(([^)]+)\)$/i.exec(t);
    if (m) return m[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3).map(x => Math.round(parseFloat(x)));
    m = /^color\(\s*srgb\s+([^)]+)\)$/i.exec(t);
    if (m) return m[1].split(/[\s/]+/).filter(Boolean).slice(0, 3).map(x => Math.round(Math.max(0, Math.min(1, parseFloat(x))) * 255));
    return [128, 128, 128];
  }
  /** Sa transparence (de 0 à 1) : 1 pour une couleur pleine. */
  function alphaDe(texte) {
    const t = String(texte || '').trim();
    let m = /^rgba\(([^)]+)\)$/i.exec(t) || /^rgb\(([^)]*\/[^)]+)\)$/i.exec(t);
    if (m) { const l = m[1].split(/[\s,/]+/).filter(Boolean); return l.length > 3 ? Math.max(0, Math.min(1, parseFloat(l[3]))) : 1; }
    m = /^color\(\s*srgb\s+[^/)]+\/\s*([\d.]+)\s*\)$/i.exec(t);
    return m ? Math.max(0, Math.min(1, parseFloat(m[1]))) : 1;
  }
  const css = c => 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  const melange = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));

  /**
   * La palette de la scène, lue dans la page : chaque jeton `--dv-<nom>` de l'hôte, calculé par le navigateur pour le
   * thème courant. `pal.c(nom)` : la couleur (transparente si son jeton l'est : l'ombre) ; `pal.ton(nom, f)` : assombrie
   * (f > 0) ou éclaircie (f < 0) ; `pal.boite(nom, dessus)` : les tons des faces d'une boîte — son dessus du ton `dessus`
   * s'il est donné (le dessus d'un chariot, de loin, à la couleur de sa compagnie), et le trait de son dessus (`arete`, RETOUCHE 52.2) —
   * sauf sur un dessus coloré : il ne se perd pas sur le sol, et de loin, sur un dessus de deux pixels, le trait le mangerait ;
   * ses faces à l'ombre `OMBRES`, ou à leur part `pal.relief[nom]` (RELIEF, RETOUCHE 52.3 c) ;
   * `pal.voile(nom, a)` : la couleur, transparente.
   */
  function palette(hote) {
    const base = {}, alpha = {}, tons = new Map(), boites = new Map(), relief = {};
    const sonde = hote.ownerDocument.createElement('span');
    sonde.style.display = 'none'; hote.appendChild(sonde);
    for (const nom of JETONS) { sonde.style.color = 'var(--dv-' + nom + ')'; const c = root.getComputedStyle(sonde).color; base[nom] = rvb(c); alpha[nom] = alphaDe(c); }
    const calcule = root.getComputedStyle(sonde);
    for (const [nom, jeton] of Object.entries(RELIEF)) { const k = parseFloat(calcule.getPropertyValue('--dv-' + jeton)); relief[nom] = Number.isFinite(k) ? Math.max(0, Math.min(1, k)) : 1; }
    sonde.remove();
    const NOIR = [0, 0, 0], BLANC = [255, 255, 255];
    const brut = (nom, f) => (f ? melange(base[nom] || NOIR, f > 0 ? NOIR : BLANC, Math.abs(f)) : base[nom] || NOIR);
    const pal = {
      base, alpha, relief,
      c: nom => (alpha[nom] < 1 ? pal.voile(nom, alpha[nom]) : pal.ton(nom, 0)),
      ton(nom, f) { const k = nom + '|' + f; let v = tons.get(k); if (!v) { v = css(brut(nom, f)); tons.set(k, v); } return v; },
      boite(nom, dessus) {
        const k = dessus ? nom + '|' + dessus : nom;
        let v = boites.get(k);
        const r = relief[nom] != null ? relief[nom] : 1, face = f => pal.ton(nom, OMBRES[f] * r);
        if (!v) { v = { dessus: pal.ton(dessus || nom, 0), x0: face('x0'), x1: face('x1'), y0: face('y0'), y1: face('y1'), arete: dessus ? null : pal.c('arete') }; boites.set(k, v); }
        return v;
      },
      voile: (nom, a) => { const c = base[nom] || NOIR; return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; },
      melange: (a, b, f) => css(melange(base[a] || NOIR, base[b] || NOIR, f))
    };
    return pal;
  }

  /** Un polygone, rempli et au besoin cerné. */
  function poly(ctx, pts, fond, trait, epaisseur) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fond) { ctx.fillStyle = fond; ctx.fill(); }
    if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = epaisseur || 1; ctx.stroke(); }
  }

  /** Un rectangle posé au sol (à la hauteur z). */
  function sol(ctx, p, x, y, w, d, fond, trait, epaisseur, z) {
    poly(ctx, [p.x(x, y), p.y(x, y, z), p.x(x + w, y), p.y(x + w, y, z), p.x(x + w, y + d), p.y(x + w, y + d, z), p.x(x, y + d), p.y(x, y + d, z)], fond, trait, epaisseur);
  }

  /** Le trait du dessus d'une boîte, en pixels (RETOUCHE 52.2) : sans lui, un plateau clair ou un chariot d'inox se perd sur le sol. */
  const ARETE = 0.7;
  /**
   * Une boîte : ses deux faces tournées vers l'œil (`devant` : { x0, x1, y0, y1 }, direct-camera.js), puis son dessus,
   * cerné d'un trait fin (`ARETE`) s'il a son ton. `tons` : { dessus, x0, x1, y0, y1, arete } (pal.boite).
   */
  function boite(ctx, p, devant, x, y, z, w, d, h, tons, sansDessus) {
    const xa = p.x(x, y), ya = p.y(x, y, z), xb = p.x(x + w, y), yb = p.y(x + w, y, z), xc = p.x(x + w, y + d), yc = p.y(x + w, y + d, z), xd = p.x(x, y + d), yd = p.y(x, y + d, z), dh = h * p.haut;
    if (devant.x0) poly(ctx, [xa, ya, xd, yd, xd, yd - dh, xa, ya - dh], tons.x0);
    if (devant.x1) poly(ctx, [xb, yb, xc, yc, xc, yc - dh, xb, yb - dh], tons.x1);
    if (devant.y0) poly(ctx, [xa, ya, xb, yb, xb, yb - dh, xa, ya - dh], tons.y0);
    if (devant.y1) poly(ctx, [xd, yd, xc, yc, xc, yc - dh, xd, yd - dh], tons.y1);
    if (!sansDessus) poly(ctx, [xa, ya - dh, xb, yb - dh, xc, yc - dh, xd, yd - dh], tons.dessus, tons.arete, ARETE);
  }

  /* ---- les détails (évolution 40) : posés sur les faces tournées vers l'œil ------------------------------- */

  /** Les faces vues d'une boîte (`devant`, direct-camera.js), dans un ordre fixe. */
  const facesVues = devant => ['x0', 'x1', 'y0', 'y1'].filter(f => devant[f]);
  /** La face où poser une marque : une face y si l'œil en voit une, sinon une face x (la caméra dans l'axe des y). */
  const faceVue = devant => (devant.y0 ? 'y0' : devant.y1 ? 'y1' : devant.x0 ? 'x0' : devant.x1 ? 'x1' : null);
  /** Le bord au sol d'une face de la boîte (x, y, w, d) : [xa, ya, xb, yb], le long de x ou de y ; et sa longueur. */
  function bord(f, x, y, w, d) {
    if (f === 'y0') return [x, y, x + w, y];
    if (f === 'y1') return [x, y + d, x + w, y + d];
    return f === 'x0' ? [x, y, x, y + d] : [x + w, y, x + w, y + d];
  }
  const longueurDe = (f, w, d) => (f === 'y0' || f === 'y1' ? w : d);
  /** Un morceau d'une face verticale, ajouté au chemin courant : de u0 à u1 le long de son bord `b` (0 à 1), de z0 à z1 en hauteur. */
  function morceau(ctx, p, b, u0, u1, z0, z1) {
    const xa = b[0] + (b[2] - b[0]) * u0, ya = b[1] + (b[3] - b[1]) * u0, xb = b[0] + (b[2] - b[0]) * u1, yb = b[1] + (b[3] - b[1]) * u1;
    ctx.moveTo(p.x(xa, ya), p.y(xa, ya, z0)); ctx.lineTo(p.x(xb, yb), p.y(xb, yb, z0)); ctx.lineTo(p.x(xb, yb), p.y(xb, yb, z1)); ctx.lineTo(p.x(xa, ya), p.y(xa, ya, z1)); ctx.closePath();
  }
  /** Un morceau d'une face verticale, rempli de `fond`. */
  function surFace(ctx, p, b, u0, u1, z0, z1, fond) { ctx.beginPath(); morceau(ctx, p, b, u0, u1, z0, z1); ctx.fillStyle = fond; ctx.fill(); }
  /** Un trait horizontal sur une face, à la hauteur z (ajouté au chemin courant). */
  function traitSurFace(ctx, p, b, z) { ctx.moveTo(p.x(b[0], b[1]), p.y(b[0], b[1], z)); ctx.lineTo(p.x(b[2], b[3]), p.y(b[2], b[3], z)); }

  /** Le socle du site : une dalle épaisse de `ep` mètres sous le rectangle (x, y, w, d) ; on n'en voit que les tranches tournées vers l'œil. */
  function socle(ctx, p, devant, x, y, w, d, ep, tons) { boite(ctx, p, devant, x, y, -ep, w, d, ep, tons, true); }

  /** Les dalles de sols ([{ x, y, w, d }]) : un quadrillage de `pas` mètres depuis le coin de chacun, en traits fins, d'un seul trait. */
  function dalles(ctx, p, sols, pas, trait) {
    ctx.beginPath();
    for (const r of sols) {
      for (let u = pas; u < r.w - 1e-6; u += pas) { ctx.moveTo(p.x(r.x + u, r.y), p.y(r.x + u, r.y, 0)); ctx.lineTo(p.x(r.x + u, r.y + r.d), p.y(r.x + u, r.y + r.d, 0)); }
      for (let v = pas; v < r.d - 1e-6; v += pas) { ctx.moveTo(p.x(r.x, r.y + v), p.y(r.x, r.y + v, 0)); ctx.lineTo(p.x(r.x + r.w, r.y + v), p.y(r.x + r.w, r.y + v, 0)); }
    }
    ctx.strokeStyle = trait; ctx.lineWidth = 1; ctx.stroke();
  }

  /**
   * L'ombre au sol d'une boîte (x, y, z, w, d, h) : son emprise poussée par la lumière (`SOLEIL`) de z à z + h, un hexagone
   * ajouté au chemin `chemin` (un Path2D, ou le contexte), dans le repère du site, en mètres (voir `auSol`). Toutes les
   * ombres se remplissent d'un coup : là où deux se croisent, le sol n'est pas plus sombre.
   */
  function ombre(chemin, x, y, z, w, d, h) {
    const x0 = x + SOLEIL.x * z, y0 = y + SOLEIL.y * z, vx = SOLEIL.x * h, vy = SOLEIL.y * h;
    const c = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0, y0 + d]];
    // Les bords de l'emprise que la lumière pousse devant elle (leur normale va dans son sens).
    const pousse = [-vy > 0, vx > 0, vy > 0, -vx > 0], pts = [];
    for (let i = 0; i < 4; i++) {
      const avant = pousse[(i + 3) % 4], apres = pousse[i], q = c[i], r = [q[0] + vx, q[1] + vy];
      if (!avant && !apres) pts.push(q); else if (avant && apres) pts.push(r); else if (apres) pts.push(q, r); else pts.push(r, q);
    }
    chemin.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) chemin.lineTo(pts[i][0], pts[i][1]);
    chemin.closePath();
  }
  /** Le chemin des ombres d'une liste de boîtes ([x, y, z, w, d, h]), dans le repère du site : un Path2D, à remplir au sol. */
  function ombres(liste, base) {
    const chemin = new root.Path2D(base);
    for (const b of liste) ombre(chemin, b[0], b[1], b[2], b[3], b[4], b[5]);
    return chemin;
  }
  /**
   * Dessine au sol (z = 0) dans le repère du site, en mètres : la projection du sol est affine, le contexte la prend le
   * temps de `trace(ctx)` — un chemin bâti une fois se remplit à tout angle sans rien recalculer. `r` : les pixels de la
   * toile par pixel de l'écran.
   */
  function auSol(ctx, p, r, trace) {
    const ox = p.x(0, 0), oy = p.y(0, 0, 0);
    ctx.setTransform(r * (p.x(1, 0) - ox), r * (p.y(1, 0, 0) - oy), r * (p.x(0, 1) - ox), r * (p.y(0, 1, 0) - oy), r * ox, r * oy);
    trace(ctx);
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }

  /**
   * Une table de près : un plateau mince (`plateau` : les tons de ses faces, pal.boite), sur quatre pieds plus sombres
   * (`pied` : leur couleur). Les pieds d'abord, d'un seul trait — leurs faces vues, d'une couleur —, le plateau par-dessus.
   */
  const TABLE = { plateau: 0.05, pied: 0.07, retrait: 0.06 };
  function table(ctx, p, devant, x, y, w, d, h, plateau, pied) {
    const e = Math.min(TABLE.pied, w / 4, d / 4), r = Math.min(TABLE.retrait, w / 6, d / 6), hp = Math.max(0, h - TABLE.plateau);
    ctx.beginPath();
    for (const [px, py] of [[x + r, y + r], [x + w - r - e, y + r], [x + w - r - e, y + d - r - e], [x + r, y + d - r - e]])
      for (const f of facesVues(devant)) morceau(ctx, p, bord(f, px, py, e, e), 0, 1, 0, hp);
    ctx.fillStyle = pied; ctx.fill();
    boite(ctx, p, devant, x, y, hp, w, d, h - hp, plateau);
  }

  /**
   * Les cartons d'un rayonnage : pour chacun de ses trois niveaux, des morceaux de la face [u0, u1] et leur hauteur (part du
   * niveau). Le même motif sur chaque tronçon : il ne dépend de rien et ne dit pas un stock.
   */
  const CARTONS = [[[0.06, 0.3, 0.7], [0.36, 0.6, 0.55], [0.68, 0.92, 0.75]], [[0.08, 0.26, 0.6], [0.32, 0.62, 0.75], [0.7, 0.9, 0.5]],
    [[0.05, 0.35, 0.65], [0.42, 0.58, 0.5], [0.64, 0.94, 0.7]]];
  /**
   * Un rayonnage de près : sa boîte, et sur chaque face vue, trois niveaux marqués d'un trait (`niveau` : sa couleur), des
   * cartons entre eux (`carton` : leurs tons par face, pal.boite) — les cartons d'une face d'un seul trait, les traits de
   * toutes les faces d'un seul trait.
   */
  function rayonnage(ctx, p, devant, x, y, z, w, d, h, tons, niveau, carton) {
    boite(ctx, p, devant, x, y, z, w, d, h, tons);
    const pas = h / CARTONS.length, faces = facesVues(devant);
    for (const f of faces) {
      const b = bord(f, x, y, w, d);
      ctx.beginPath();
      CARTONS.forEach((l, k) => { for (const [u0, u1, q] of l) morceau(ctx, p, b, u0, u1, z + k * pas + 0.04 * pas, z + k * pas + q * 0.9 * pas); });
      ctx.fillStyle = carton[f]; ctx.fill();
    }
    ctx.beginPath();
    for (const f of faces) for (let k = 1; k < CARTONS.length; k++) traitSurFace(ctx, p, bord(f, x, y, w, d), z + k * pas);
    ctx.strokeStyle = niveau; ctx.lineWidth = 1; ctx.stroke();
  }

  /** Le voyant d'un boîtier (x, y, z, w, d, h) : un petit carré, sur une face vue, près du haut. */
  function voyant(ctx, p, devant, x, y, z, w, d, h, couleur) {
    const f = faceVue(devant); if (!f) return;
    const L = longueurDe(f, w, d), c = Math.min(0.18, 0.45 * L, 0.3 * h), u = c / L / 2, haut = z + h - Math.min(0.12, 0.15 * h);
    surFace(ctx, p, bord(f, x, y, w, d), 0.5 - u, 0.5 + u, haut - c, haut, couleur);
  }

  /** La bande sombre d'un tunnel : le long de ses grandes faces vues, au milieu de sa hauteur. `enLong` : il s'allonge le long des y. */
  function bandeLongue(ctx, p, devant, x, y, z, w, d, h, enLong, couleur) {
    for (const f of facesVues(devant)) if ((f[0] === 'x') === !!enLong) surFace(ctx, p, bord(f, x, y, w, d), 0, 1, z + 0.36 * h, z + 0.62 * h, couleur);
  }

  /**
   * Une personne se dessine `echelle` fois plus grande que le décor, de près comme de loin (RETOUCHE 52.2 d) : à la taille
   * du décor, elle se perdait entre les tables et les chariots. Sa place ne change pas : ses pieds restent en (x, y).
   */
  const PERSONNE = { echelle: 1.2 };
  /**
   * Un personnage debout en (x, y) : son ombre, ses jambes, son corps de la couleur de son état, sa tête, et, de près, sa
   * coiffe (`coiffe` : sa couleur ; sans elle, pas de coiffe). `bob` : un léger mouvement vertical, en pixels (au travail).
   * De loin (moins de 5 px par mètre), un simple pion. Toutes ses mesures sont à `PERSONNE.echelle` ; le passage au pion,
   * lui, se décide au zoom du décor.
   */
  function personne(ctx, p, x, y, corps, jambes, peau, ombre, bob, coiffe) {
    const k = PERSONNE.echelle, sx = p.x(x, y), sy = p.y(x, y, 0), s = p.sol * k, hh = p.haut * k, b = bob || 0;
    if (p.sol < 5) { ctx.fillStyle = corps; ctx.fillRect(sx - 1.5 * k, sy - 1.2 * hh, 3 * k, Math.max(2 * k, 1.2 * hh)); return; }
    ctx.fillStyle = ombre; ctx.beginPath(); ctx.ellipse(sx, sy, 0.3 * s, 0.3 * s * p.aplat * 0.8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = jambes; ctx.fillRect(sx - 0.13 * s, sy - 0.42 * hh, 0.26 * s, 0.42 * hh);
    ctx.fillStyle = corps; ctx.beginPath();
    const haut = 0.72 * hh, r = Math.min(0.16 * s, haut / 2);
    if (ctx.roundRect) ctx.roundRect(sx - 0.2 * s, sy - 1.1 * hh - b, 0.4 * s, haut, r); else ctx.rect(sx - 0.2 * s, sy - 1.1 * hh - b, 0.4 * s, haut);
    ctx.fill();
    ctx.fillStyle = peau; ctx.beginPath(); ctx.arc(sx, sy - 1.1 * hh - b - 0.12 * s, 0.17 * s, 0, 7); ctx.fill();
    // La coiffe : un dôme clair sur le haut de la tête.
    if (coiffe) { ctx.fillStyle = coiffe; ctx.beginPath(); ctx.ellipse(sx, sy - 1.1 * hh - b - 0.15 * s, 0.19 * s, 0.15 * s, 0, Math.PI, 2 * Math.PI); ctx.fill(); }
  }

  /** Un chariot : une boîte de 0,6 m sur 0,48, haute de 0,85, posée à 10 cm du sol (sur ses roues). */
  const CHARIOT = { w: 0.6, d: 0.48, z: 0.1, h: 0.85 };
  /**
   * Ses marques (m), RETOUCHE 52.2 : la pastille de sa compagnie, carrée, de 22 cm de côté, à 15 cm sous le haut de ses
   * faces (au-dessus du chariot voisin d'une file, qui cache le bas de la face ; sous le bandeau) ; le bandeau d'un chariot
   * d'équipement, haut de 12 cm, en haut de ses faces vues.
   */
  const MARQUE = { carre: 0.22, sousLeHaut: 0.15, bandeau: 0.12 };
  /** La largeur à l'écran (px) d'un mètre le long du bord au sol de la face f. */
  const largeurDe = (p, f) => Math.abs(f[0] === 'y' ? p.x(1, 0) - p.x(0, 0) : p.x(0, 1) - p.x(0, 0));
  /** La taille à l'écran (px) de la pastille sur la face f : le plus petit de ses deux côtés, sa largeur et sa hauteur. */
  const taillePastille = (p, f) => (f ? MARQUE.carre * Math.min(largeurDe(p, f), p.haut) : 0);
  /**
   * Les faces où poser la pastille d'un chariot : chaque face vue où elle fait au moins `min` pixels de côté à l'écran.
   * Chacune de ses faces vues la porte : dans une file serrée, le voisin cache l'une, l'autre se voit.
   */
  const facesPastille = (p, devant, min) => facesVues(devant).filter(f => taillePastille(p, f) >= min);
  /**
   * Les chariots dont un voisin cache la pastille, à tout angle (RETOUCHE 52.2 c) : un autre chariot posé (pas en chemin)
   * qui chevauche sa profondeur (|dy| < d) et passe sur sa pastille (|dx| < w/2 + son demi-côté) — dans une file serrée,
   * chacun couvre les faces de son voisin. La couleur de leur compagnie passe alors sur leur dessus, de près aussi : leur
   * pastille ne ferait pas 3 pixels à l'écran. Rend un Set ; rien n'est ajouté aux chariots.
   */
  function pastillesCachees(chariots) {
    const poses = (chariots || []).filter(o => o.quoi === 'chariot' && !o.enChemin), dx = CHARIOT.w / 2 + MARQUE.carre / 2, dy = CHARIOT.d;
    const cle = (i, j) => i + ':' + j, grille = new Map(), out = new Set();
    for (const o of poses) { const k = cle(Math.floor(o.x / dx), Math.floor(o.y / dy)); if (!grille.has(k)) grille.set(k, []); grille.get(k).push(o); }
    for (const o of poses) {
      const i = Math.floor(o.x / dx), j = Math.floor(o.y / dy);
      voisins: for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of grille.get(cle(a, b)) || [])
        if (q !== o && Math.abs(q.x - o.x) < dx && Math.abs(q.y - o.y) < dy) { out.add(o); break voisins; }
    }
    return out;
  }
  /** La boîte d'un chariot en (x, y) : [x, y, z, w, d, h]. */
  const chariotBoite = (x, y) => [x - CHARIOT.w / 2, y - CHARIOT.d / 2, CHARIOT.z, CHARIOT.w, CHARIOT.d, CHARIOT.h];
  /**
   * Un chariot en (x, y). `tons` : son corps et son dessus (pal.boite) ; `marque` : ce qu'il porte sur ses faces, s'il porte
   * quelque chose — { bandeau } : la couleur d'un bandeau en haut de ses faces vues (l'équipement) ; { pastille, faces } : la
   * couleur de la pastille carrée de sa compagnie, sur chacune des faces `faces` (`facesPastille`).
   */
  function chariot(ctx, p, devant, x, y, tons, marque) {
    const [bx, by, z, w, d, h] = chariotBoite(x, y);
    boite(ctx, p, devant, bx, by, z, w, d, h, tons);
    if (!marque) return;
    if (marque.bandeau) {
      ctx.beginPath();
      for (const f of facesVues(devant)) morceau(ctx, p, bord(f, bx, by, w, d), 0, 1, z + h - MARQUE.bandeau, z + h);
      ctx.fillStyle = marque.bandeau; ctx.fill();
    }
    if (!marque.pastille) return;
    const haut = z + h - MARQUE.sousLeHaut;
    for (const f of marque.faces || []) { const u = MARQUE.carre / longueurDe(f, w, d) / 2; surFace(ctx, p, bord(f, bx, by, w, d), 0.5 - u, 0.5 + u, haut - MARQUE.carre, haut, marque.pastille); }
  }

  /**
   * Un véhicule du handling en (x, y) : une caisse et, devant elle, une cabine — un camion (2,9 m) ou un véhicule léger
   * (2 m). `sens` : 1 s'il roule vers les avions (les x croissants), -1 s'il revient. `tons` : la caisse ; `cabine` : la cabine.
   */
  function vehicule(ctx, p, devant, x, y, sens, leger, tons, cabine) {
    const b = vehiculeBoites(x, y, sens, leger), d = sens < 0 ? -1 : 1;
    const caisse = () => boite(ctx, p, devant, ...b.caisse, tons), avant = () => boite(ctx, p, devant, ...b.cabine, cabine);
    // Du fond vers l'avant : la cabine est devant la caisse si l'œil regarde du côté où elle se trouve.
    if ((d > 0) === !!devant.x1) { caisse(); avant(); } else { avant(); caisse(); }
  }
  /** Les deux boîtes d'un véhicule ([x, y, z, w, d, h]) : sa caisse, sa cabine. */
  function vehiculeBoites(x, y, sens, leger) {
    const L = leger ? 1.2 : 2.1, l = leger ? 1.0 : 1.2, h = leger ? 1.0 : 1.5, c = leger ? 0.7 : 0.8, hc = leger ? 0.85 : 1.0, d = sens < 0 ? -1 : 1;
    return { caisse: [d > 0 ? x - (L + c) / 2 : x + (L + c) / 2 - L, y - l / 2, 0.25, L, l, h], cabine: [d > 0 ? x + (L + c) / 2 - c : x - (L + c) / 2, y - l / 2 + 0.05, 0.25, c, l - 0.1, hc] };
  }

  /**
   * Un avion en (x, y), le nez vers les x croissants : deux ailes, un fuselage de longueur `L`, une dérive, un nez. `dz` : sa
   * hauteur au-dessus du sol (il décolle) ; `tons` : sa couleur ; `aile` : celle des ailes ; `derive` : celle de la dérive.
   */
  function avion(ctx, p, devant, x, y, L, dz, tons, aile, derive) {
    const b = avionBoites(x, y, L, dz), aileA = cote => boite(ctx, p, devant, ...(cote > 0 ? b.ailes[1] : b.ailes[0]), aile), nez = () => boite(ctx, p, devant, ...b.nez, tons);
    aileA(devant.y1 ? -1 : 1);
    if (!devant.x1) nez();
    boite(ctx, p, devant, ...b.fuselage, tons);
    if (devant.x1) nez();
    boite(ctx, p, devant, ...b.derive, derive);
    aileA(devant.y1 ? 1 : -1);
  }
  /** Les boîtes d'un avion ([x, y, z, w, d, h]) : ses deux ailes (du côté des y décroissants, puis croissants), son nez, son fuselage, sa dérive. */
  function avionBoites(x, y, L, dz) {
    const u = L / 7.4, x0 = x - L / 2, z = 0.7 * u + (dz || 0), l = 1.2 * u;
    const aile = cote => [x0 + 2.8 * u, cote > 0 ? y + l / 2 : y - l / 2 - 2.7 * u, z + 0.25 * u, 1.3 * u, 2.7 * u, 0.14 * u];
    return { ailes: [aile(-1), aile(1)], nez: [x0 + L, y - 0.4 * u, z + 0.15 * u, 0.5 * u, 0.8 * u, 0.8 * u], fuselage: [x0, y - l / 2, z, L, l, 1.15 * u],
      derive: [x0 + 0.1 * u, y - 0.15 * u, z + 1.15 * u, 0.9 * u, 0.3 * u, 1.1 * u] };
  }

  /** La police d'un texte de la scène. */
  const police = (taille, gras) => (gras ? '600 ' : '500 ') + taille + 'px Inter, "Inter Variable", system-ui, sans-serif';

  /**
   * Une étiquette posée ({ x, y, w, h, ax, ay, titre, lignes }) : un cartouche droit, de taille fixe, relié à son ancre
   * par un trait fin. `style` : { fond, bordure, titre, texte, epaisseur }, `mesures` : { titre, ligne, marge, interligne }.
   * `passe` : « trait » (le trait seul) ou « cartouche » (le cartouche seul), sinon les deux — la scène trace tous les
   * traits, puis tous les cartouches : aucun trait ne passe sur une étiquette.
   */
  function etiquette(ctx, e, style, mesures, passe) {
    const cx = e.x + e.w / 2, bas = e.y + e.h;
    if (passe !== 'cartouche' && (Math.abs(e.ay - bas) > 2 || Math.abs(e.ax - cx) > 2)) {
      ctx.strokeStyle = style.bordure; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, bas); ctx.lineTo(e.ax, e.ay); ctx.stroke();
    }
    if (passe === 'trait') return;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1, 6); else ctx.rect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1);
    ctx.fillStyle = style.fond; ctx.fill(); ctx.strokeStyle = style.bordure; ctx.lineWidth = style.epaisseur || 1; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let y = e.y + mesures.marge - 1.5 + mesures.interligne / 2;
    ctx.fillStyle = style.titre; ctx.font = police(mesures.titre, true); ctx.fillText(e.titre, cx, y);
    ctx.fillStyle = style.texte; ctx.font = police(mesures.ligne, false);
    for (const l of e.lignes) { y += mesures.interligne; ctx.fillText(l, cx, y); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  /**
   * Une bulle posée ({ x, y, w, h, ax, ay, titre }) : un petit cartouche aux bouts ronds, au fond des étiquettes, cerné de la
   * couleur de l'état ; son signe et son nombre en texte de `mesures.taille` px (13 au moins). Comme une étiquette, reliée à
   * son ancre par un trait fin quand elle s'en écarte ; `passe` : « trait », « cartouche », ou les deux.
   * `style` : { fond, bordure, titre, trait, epaisseur }.
   */
  function bulle(ctx, e, style, mesures, passe) {
    const cx = e.x + e.w / 2, bas = e.y + e.h;
    if (passe !== 'cartouche' && (Math.abs(e.ay - bas) > 2 || Math.abs(e.ax - cx) > 2)) {
      ctx.strokeStyle = style.trait; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, bas); ctx.lineTo(e.ax, e.ay); ctx.stroke();
    }
    if (passe === 'trait') return;
    const r = (e.h - 1) / 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1, r); else ctx.rect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1);
    ctx.fillStyle = style.fond; ctx.fill(); ctx.strokeStyle = style.bordure; ctx.lineWidth = style.epaisseur || 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = style.titre; ctx.font = police(mesures.taille, true);
    ctx.fillText(e.titre, cx, e.y + e.h / 2 + 0.5);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  const api = { JETONS, OMBRES, RELIEF, SOLEIL, ARETE, PERSONNE, facesPastille, taillePastille, pastillesCachees, TABLE, CARTONS, CHARIOT, MARQUE, rvb, alphaDe, css, melange, palette, poly, sol, boite, facesVues, faceVue, bord, morceau, surFace, socle, dalles,
    ombre, ombres, auSol, table, rayonnage, voyant, bandeLongue, personne, chariot, chariotBoite, vehicule, vehiculeBoites, avion, avionBoites, police, etiquette, bulle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyDirectDessin = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
