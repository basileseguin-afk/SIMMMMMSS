/* ==========================================================================
 *  LE DESSIN DE LA VUE EN DIRECT (évolution 16 b, v1)
 *  ------------------------------------------------------------------------
 *  La scène se dessine dans un canvas 2D, sans bibliothèque : des sols, des
 *  boîtes à trois faces, des personnages, des chariots, des étiquettes — des
 *  volumes simples, des couleurs à plat, aucune texture. Chaque fonction
 *  reçoit le contexte du canvas et le projecteur de la caméra
 *  (direct-camera.js) : elle dessine pour l'angle courant.
 *
 *  Les couleurs viennent des jetons de direct.css, eux-mêmes tirés de ceux
 *  de ds.css : elles suivent le thème, clair ou sombre.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Les jetons de couleur de la scène (`--dv-<nom>`, direct.css). */
  const JETONS = ['fond', 'sol', 'couloir', 'route', 'zone', 'dalle', 'lisere', 'socle', 'ombre', 'pause', 'mur', 'machine', 'bras', 'rayonnage', 'table', 'peau',
    'travail', 'attente', 'neutre',
    'critique', 'ok', 'repas', 'equipement', 'sale', 'texte', 'texte2', 'etiquette', 'bordure', 'choisi', 'vehicule', 'avion'];
  /** L'ombre de chaque face d'une boîte, selon le côté qu'elle regarde : la lumière ne tourne pas avec la caméra. */
  const OMBRES = { x1: 0.30, y1: 0.16, x0: 0.22, y0: 0.36 };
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
   * (f > 0) ou éclaircie (f < 0) ; `pal.boite(nom)` : les tons des faces d'une boîte ; `pal.voile(nom, a)` : la couleur,
   * transparente.
   */
  function palette(hote) {
    const base = {}, alpha = {}, tons = new Map(), boites = new Map();
    const sonde = hote.ownerDocument.createElement('span');
    sonde.style.display = 'none'; hote.appendChild(sonde);
    for (const nom of JETONS) { sonde.style.color = 'var(--dv-' + nom + ')'; const c = root.getComputedStyle(sonde).color; base[nom] = rvb(c); alpha[nom] = alphaDe(c); }
    sonde.remove();
    const NOIR = [0, 0, 0], BLANC = [255, 255, 255];
    const brut = (nom, f) => (f ? melange(base[nom] || NOIR, f > 0 ? NOIR : BLANC, Math.abs(f)) : base[nom] || NOIR);
    const pal = {
      base, alpha,
      c: nom => (alpha[nom] < 1 ? pal.voile(nom, alpha[nom]) : pal.ton(nom, 0)),
      ton(nom, f) { const k = nom + '|' + f; let v = tons.get(k); if (!v) { v = css(brut(nom, f)); tons.set(k, v); } return v; },
      boite(nom) {
        let v = boites.get(nom);
        if (!v) { v = { dessus: pal.ton(nom, 0), x0: pal.ton(nom, OMBRES.x0), x1: pal.ton(nom, OMBRES.x1), y0: pal.ton(nom, OMBRES.y0), y1: pal.ton(nom, OMBRES.y1) }; boites.set(nom, v); }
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

  /**
   * Une boîte : ses deux faces tournées vers l'œil (`devant` : { x0, x1, y0, y1 }, direct-camera.js), puis son dessus.
   * `tons` : { dessus, x0, x1, y0, y1 } (pal.boite).
   */
  function boite(ctx, p, devant, x, y, z, w, d, h, tons, sansDessus) {
    const xa = p.x(x, y), ya = p.y(x, y, z), xb = p.x(x + w, y), yb = p.y(x + w, y, z), xc = p.x(x + w, y + d), yc = p.y(x + w, y + d, z), xd = p.x(x, y + d), yd = p.y(x, y + d, z), dh = h * p.haut;
    if (devant.x0) poly(ctx, [xa, ya, xd, yd, xd, yd - dh, xa, ya - dh], tons.x0);
    if (devant.x1) poly(ctx, [xb, yb, xc, yc, xc, yc - dh, xb, yb - dh], tons.x1);
    if (devant.y0) poly(ctx, [xa, ya, xb, yb, xb, yb - dh, xa, ya - dh], tons.y0);
    if (devant.y1) poly(ctx, [xd, yd, xc, yc, xc, yc - dh, xd, yd - dh], tons.y1);
    if (!sansDessus) poly(ctx, [xa, ya - dh, xb, yb - dh, xc, yc - dh, xd, yd - dh], tons.dessus);
  }

  /* ---- les détails (évolution 40) : posés sur les faces tournées vers l'œil ------------------------------- */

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
   * Un personnage debout en (x, y) : son ombre, ses jambes, son corps de la couleur de son état, sa tête. `bob` : un léger
   * mouvement vertical, en pixels (au travail). De loin (moins de 5 px par mètre), un simple pion.
   */
  function personne(ctx, p, x, y, corps, jambes, peau, ombre, bob) {
    const sx = p.x(x, y), sy = p.y(x, y, 0), s = p.sol, hh = p.haut, b = bob || 0;
    if (s < 5) { ctx.fillStyle = corps; ctx.fillRect(sx - 1.5, sy - 1.2 * hh, 3, Math.max(2, 1.2 * hh)); return; }
    ctx.fillStyle = ombre; ctx.beginPath(); ctx.ellipse(sx, sy, 0.3 * s, 0.3 * s * p.aplat * 0.8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = jambes; ctx.fillRect(sx - 0.13 * s, sy - 0.42 * hh, 0.26 * s, 0.42 * hh);
    ctx.fillStyle = corps; ctx.beginPath();
    const haut = 0.72 * hh, r = Math.min(0.16 * s, haut / 2);
    if (ctx.roundRect) ctx.roundRect(sx - 0.2 * s, sy - 1.1 * hh - b, 0.4 * s, haut, r); else ctx.rect(sx - 0.2 * s, sy - 1.1 * hh - b, 0.4 * s, haut);
    ctx.fill();
    ctx.fillStyle = peau; ctx.beginPath(); ctx.arc(sx, sy - 1.1 * hh - b - 0.12 * s, 0.17 * s, 0, 7); ctx.fill();
  }

  /** Un chariot : une boîte de 0,6 m sur 0,48, haute de 0,85, posée à 10 cm du sol (sur ses roues). */
  const CHARIOT = { w: 0.6, d: 0.48, z: 0.1, h: 0.85 };
  /** La boîte d'un chariot en (x, y) : [x, y, z, w, d, h]. */
  const chariotBoite = (x, y) => [x - CHARIOT.w / 2, y - CHARIOT.d / 2, CHARIOT.z, CHARIOT.w, CHARIOT.d, CHARIOT.h];
  /** Un chariot en (x, y) : sa boîte, aux tons `tons`. */
  function chariot(ctx, p, devant, x, y, tons) { boite(ctx, p, devant, ...chariotBoite(x, y), tons); }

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

  const api = { JETONS, OMBRES, SOLEIL, CHARIOT, rvb, alphaDe, css, melange, palette, poly, sol, boite, socle, dalles, ombre, ombres, auSol,
    personne, chariot, chariotBoite, vehicule, vehiculeBoites, avion, avionBoites, police, etiquette };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyDirectDessin = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
