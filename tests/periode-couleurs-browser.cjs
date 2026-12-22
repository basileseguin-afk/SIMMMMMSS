'use strict';
/* Évolution 39 (g, h) — les couleurs de la page « Période », et une page lisible par tous.
 *
 * Sur l'unité fictive avec un calage utilisé, et sur la grande unité fictive sans calage, un programme daté fictif d'un
 * mois (tests/periode-vues-fictif.cjs), à 1 366 × 768, dans les deux thèmes, dans chacune des quatre vues :
 *   (g) une couleur pour un sens, la même dans les quatre vues : le calcul (les personnes, le calcul tel quel) en
 *       --ds-d1 ; le prévu calé et sa fourchette en --ds-d3, le même dans la vue d'ensemble, « Jour par jour » et « Avant
 *       et après calage », à 3 pour 1 au moins sur son fond (RETOUCHE 51.1 a 4) ; le jour le plus chargé, « au-dessus de
 *       la moyenne » et ce que le calage ajoute en --ds-d4 ; les heures sup en --ds-d6 ; les retards du jeton du retard ;
 *       « sans souci », « à l'heure » et « tient » du jeton « à l'heure » ; « en dessous de la moyenne » et ce que le
 *       calage retire en gris de texte. Les cases du calendrier : leurs trois teintes pâles (et le fond d'un jour
 *       incomplet), rien d'autre. Les nombres en couleur de texte. L'accent seulement sur ce qui se choisit ou
 *       s'actionne ;
 *   (h) tout texte à 4,5 pour 1 au moins sur son fond (une case teintée, une rangée, une bulle ouverte comprises), à
 *       13 px au moins ; chaque graphique a un nom ; tout ce qui s'actionne s'atteint à la touche Tab, dans l'ordre, et
 *       le focus se voit.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { lancer, ouvrir, simuler, vue, utiliserUnCalage } = require('./periode-vues-page.cjs');

/** Dans la page : les jetons, en couleurs calculées (rgb). */
const JETONS = () => {
  const p = document.createElement('span'); document.body.appendChild(p);
  const r = {};
  for (const k of ['d1', 'd3', 'd4', 'd6', 'fond', 'retard', 'ok', 'texte-1', 'texte-2', 'texte-3', 'accent', 'accent-pale', 'accent-texte', 'jour-sans-souci', 'jour-heures-sup', 'jour-retards', 'surface-1', 'surface-2']) {
    p.style.color = 'var(--ds-' + k + ')'; r[k] = getComputedStyle(p).color;
  }
  // La fourchette du prévu calé : une teinte de son jeton (RETOUCHE 51.1 a 4).
  p.style.color = 'color-mix(in srgb,var(--ds-d3) 16%,transparent)'; r['teinte-d3'] = getComputedStyle(p).color;
  p.remove(); return r;
};

/** Dans la page : les couleurs de chaque sens, lues sur ce que la vue montre (null : absent de la vue). */
const SENS = () => {
  const q = s => document.querySelector('#pv-periode ' + s), cs = (s, p) => { const e = q(s); return e ? getComputedStyle(e)[p] : null; };
  const avant = (s, p) => { const e = q(s); return e ? getComputedStyle(e, '::before')[p] : null; };   // la marque d'une légende
  const tous = (s, p) => [...new Set([...document.querySelectorAll('#pv-periode ' + s)].map(e => getComputedStyle(e)[p]))];
  return {
    personnes: [cs('.pv-m-personnes', 'backgroundColor'), cs('.pvg-cadre[data-graphique="ensemble"] .pvc-unite', 'stroke'),
      cs('.pvm-trait > span', 'backgroundColor'), cs('.pvg-mini-ligne', 'stroke'), avant('.pvg-l-ligne', 'borderTopColor'),
      cs('.pvg-tel-quel', 'stroke'), cs('.pv-m-tel-quel', 'borderTopColor'), cs('.pvg-point-tel', 'stroke')].filter(Boolean),
    // RETOUCHE 51.1 (a 4) : le prévu calé, son trait, sa marque, sa légende, ses points ; sa fourchette, une teinte du même jeton.
    cale: [...tous('.pv-m-cale', 'backgroundColor'), ...tous('svg .pvg-cale', 'stroke'), avant('.pvg-l-cale', 'borderTopColor'),
      cs('.pvg-point-cale', 'fill')].filter(Boolean),
    fourchette: [cs('svg.pvg-personnes .pvg-fourchette', 'fill'), avant('.pvg-l-fourchette', 'backgroundColor')].filter(Boolean),
    vuesDuCale: [q('[data-chiffre="personnes"] .pv-m-cale') && 'ensemble', q('svg.pvg-personnes .pvg-cale') && 'courbe', q('.pv-th-cale .pv-m-cale') && 'jours',
      q('svg.pvg-avant-apres .pvg-cale') && 'avant-apres'].filter(Boolean),
    pic: [cs('.pv-m-pic', 'backgroundColor'), cs('svg.pvg-personnes .pvg-pic', 'fill'), cs('svg.pvg-mini .pvg-pic', 'fill')].filter(Boolean),
    dessus: tous('.pv-jours .pv-m-dessus', 'borderBottomColor'),
    ajoute: [cs('.pv-m-ajoute', 'borderBottomColor'), cs('.pv-m-ecart', 'borderBottomColor')].filter(Boolean),
    heuresSup: [cs('.pv-m-heures-sup', 'backgroundColor'), cs('svg.pvg-heures-sup .pvg-barre:not(.pvc-incomplet)', 'fill')].filter(Boolean),
    retards: [cs('.pv-m-retards', 'borderTopColor'), cs('svg.pvg-personnes .pvg-retard', 'stroke'), avant('.pvg-l-retard', 'borderTopColor')].filter(Boolean),
    ok: [...tous('.pv-m-a-l-heure', 'borderLeftColor'), ...tous('.pv-m-tient', 'borderLeftColor')],
    gris: [...tous('.pv-jours .pv-m-dessous', 'borderTopColor'), cs('.pv-m-retire', 'borderTopColor')].filter(Boolean),
    cases: [...document.querySelectorAll('#pv-periode .pvm-jour')].map(td => td.dataset.etat + ':' + getComputedStyle(td).backgroundColor),
    nombres: [...tous('.pv-ch-nombre', 'color'), ...tous('.pv-jours tr:not(.pv-incomplet) td.pv-n:not(:has(.pv-zero))', 'color'), ...tous('.pv-services tbody td.pv-n', 'color')],
    incomplets: tous('.pv-jours tr.pv-incomplet td.pv-n', 'color')
  };
};

/**
 * Dans la page : chaque texte visible de la période et de son panneau — son contraste sur son fond (les fonds composés,
 * transparence comprise), sa taille ; chaque graphique et son nom ; ce qui a la couleur de l'accent.
 */
const LISIBLE = accent => {   // accent : les couleurs de l'accent (le trait, le fond pâle, le texte)
  const rgb = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const sur = (h, b) => ({ r: h.r * h.a + b.r * (1 - h.a), g: h.g * h.a + b.g * (1 - h.a), b: h.b * h.a + b.b * (1 - h.a), a: 1 });
  const fond = e => {
    const couches = [];
    for (let x = e instanceof SVGElement ? e.closest('svg').parentElement : e; x; x = x.parentElement) {
      const c = rgb(getComputedStyle(x).backgroundColor); if (c && c.a > 0) { couches.push(c); if (c.a >= 1) break; }
    }
    return couches.reverse().reduce((b, h) => sur(h, b), { r: 255, g: 255, b: 255, a: 1 });
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const textes = [], petits = [], faibles = [];
  const racines = [document.getElementById('pv-periode'), document.getElementById('pv-panneau')].filter(r => r && !r.hidden);
  for (const r of racines) for (const e of [r, ...r.querySelectorAll('*')]) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;   // le texte lu seulement (sr-only)
    const s = getComputedStyle(e), c = rgb(e instanceof SVGElement ? s.fill : s.color); if (!c) continue;
    const k = ratio(sur(c, fond(e)), fond(e)), t = e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), px = parseFloat(s.fontSize);
    textes.push(t);
    if (k < 4.5) faibles.push(t + ' (' + k.toFixed(2) + ', ' + (e.className.baseVal ?? e.className) + ')');
    if (px < 13) petits.push(t + ' (' + px + ' px)');
  }
  // Un graphique a un nom : le sien (role="img"), ou, caché aux lecteurs d'écran, celui de son cadre, ou les nombres écrits à côté.
  const graphiques = [...document.querySelectorAll('#pv-periode svg')].map(s => { const c = s.closest('[aria-label]:not(svg)');
    return { classe: s.getAttribute('class'), cache: s.getAttribute('aria-hidden') === 'true', nom: s.getAttribute('role') === 'img' ? s.getAttribute('aria-label') : null,
      cadre: c ? c.getAttribute('aria-label') : null, aCote: s.parentElement.textContent.replace(/\s+/g, ' ').trim() }; });
  // Ce qui porte l'accent : une couleur, un fond, un bord, un trait ; l'élément doit se choisir ou s'actionner.
  const actif = e => e.closest('a[href],button,select,input,[tabindex="0"],tr.pv-choisi,[aria-pressed="true"]');
  const accents = [];
  for (const e of document.querySelectorAll('#pv-periode *')) {
    const s = getComputedStyle(e), bord = s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0 ? s.borderTopColor : null;
    if ([s.color, s.backgroundColor, bord, s.fill, s.stroke].some(c => accent.includes(c)) && !actif(e)) accents.push(e.tagName + '.' + (e.className.baseVal ?? e.className));
  }
  return { n: textes.length, faibles, petits, graphiques, accents };
};

/** Tab, depuis le premier élément de la période, jusqu'à en sortir : l'ordre suivi, et ce qui ne montre pas son focus. */
const FOCALISABLES = () => [...document.querySelectorAll('#pv-periode :is(a[href],button:not([disabled]),select,[tabindex="0"])')].filter(e => e.checkVisibility()).map(e => e.dataset.k);
async function auClavier(page, U) {
  await page.evaluate(() => [...document.querySelectorAll('#pv-periode :is(a[href],button:not([disabled]),select,[tabindex="0"])')].forEach((e, i) => { e.dataset.k = 'k' + i; }));
  const attendus = await page.evaluate(FOCALISABLES);
  await page.locator('#pv-periode [data-k="' + attendus[0] + '"]').focus();
  const vus = [attendus[0]], sansFocus = [];
  for (let i = 0; i < attendus.length + 5; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e);
      return { k: e.closest('#pv-periode') ? e.dataset.k : null, voit: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== 'none' }; });
    if (!f.k) break;
    vus.push(f.k); if (!f.voit) sansFocus.push(f.k);
  }
  assert.deepEqual(vus, attendus, U + 'Tab atteint tout ce qui s’actionne, dans l’ordre (' + attendus.length + ')');
  assert.deepEqual(sansFocus, [], U + 'le focus se voit partout');
  return attendus.length;
}

/** Le contraste de deux couleurs calculées (rgb). */
function contraste(a, b) {
  const lum = s => { const v = /rgba?\(([^)]+)\)/.exec(s)[1].split(/[ ,/]+/).filter(Boolean).map(Number).slice(0, 3)
    .map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

async function verifier(page, U, theme, avecCalage, varie, bilan) {
  await page.evaluate(t => { if (t === 'sombre') document.documentElement.dataset.theme = 'sombre'; else delete document.documentElement.dataset.theme; }, theme);
  await page.waitForTimeout(150);
  const J = await page.evaluate(JETONS), vus = {};
  // RETOUCHE 51.1 (a 4) : le jeton du prévu calé, une forme, à 3 pour 1 au moins sur la carte et sur le fond de la page.
  const k3 = [contraste(J.d3, J['surface-1']), contraste(J.d3, J.fond)];
  assert.ok(k3.every(k => k >= 3), U + theme + ' : --ds-d3 à 3 pour 1 sur la carte et le fond : ' + k3.map(k => k.toFixed(2)).join(', '));
  assert.ok(![J.d1, J.d4, J.d6, J.retard, J.ok, J['texte-2']].includes(J.d3), U + theme + ' : --ds-d3 ne sert à rien d’autre');
  bilan.push(U + theme + ' : --ds-d3 ' + J.d3 + ', ' + k3[0].toFixed(2) + ':1 sur la carte, ' + k3[1].toFixed(2) + ':1 sur le fond');
  for (const v of ['ensemble', 'services', 'jours', 'calage']) {
    await vue(page, v); await page.mouse.move(1, 1); await page.evaluate(() => document.activeElement && document.activeElement.blur());
    const T = U + theme + ', ' + v + ' : ', s = await page.evaluate(SENS);
    const seul = (l, jeton, quoi) => { if (l.length) assert.deepEqual([...new Set(l)], [J[jeton]], T + quoi + ' en --ds-' + jeton + ' : ' + JSON.stringify(l)); vus[quoi] = (vus[quoi] || 0) + l.length; };
    seul(s.personnes, 'd1', 'les personnes'); seul(s.cale, 'd3', 'le prévu calé'); seul(s.pic, 'd4', 'le jour le plus chargé'); seul(s.dessus, 'd4', 'au-dessus de la moyenne');
    seul(s.fourchette, 'teinte-d3', 'la fourchette du prévu calé');
    for (const k of s.vuesDuCale) vus['le prévu calé : ' + k] = 1;
    seul(s.ajoute, 'd4', 'ce que le calage ajoute'); seul(s.heuresSup, 'd6', 'les heures sup'); seul(s.retards, 'retard', 'les retards');
    seul(s.ok, 'ok', 'à l’heure, tient'); seul(s.gris, 'texte-2', 'en dessous, ce que le calage retire');
    seul(s.nombres, 'texte-1', 'les nombres'); seul(s.incomplets, 'texte-2', 'les jours incomplets');
    // Évolution 54 (c) : un jour qui a une commande jamais finie garde la teinte du retard, avec son cadre.
    const TEINTE = { 'sans-souci': J['jour-sans-souci'], 'heures-sup': J['jour-heures-sup'], retards: J['jour-retards'], 'jamais-finies': J['jour-retards'] };
    for (const c of s.cases) { const [etat, fond] = c.split(/:(.*)/); if (TEINTE[etat]) assert.equal(fond, TEINTE[etat], T + 'la case « ' + etat + ' » : sa teinte pâle'); else assert.equal(etat, 'incomplet', T + c); }
    vus.cases = (vus.cases || 0) + s.cases.length;
    // (h) Au repos, puis une bulle ouverte (le focus sur le premier graphique de la vue).
    for (const quand of ['repos', 'bulle']) {
      if (quand === 'bulle') { const c = page.locator('#pv-periode .pvg-cadre[tabindex="0"]').first(); if (!(await c.count())) continue; await c.focus(); await page.waitForTimeout(80); }
      const l = await page.evaluate(LISIBLE, [J.accent, J['accent-pale'], J['accent-texte']]);
      assert.deepEqual(l.faibles, [], T + quand + ' : chaque texte à 4,5 pour 1 au moins sur son fond');
      assert.deepEqual(l.petits, [], T + quand + ' : aucun texte sous 13 px');
      for (const g of l.graphiques) assert.ok(g.cache ? !!(g.cadre || /\d/.test(g.aCote)) : !!(g.nom && g.nom.length > 20), T + 'le graphique ' + g.classe + ' a un nom : ' + JSON.stringify(g));
      assert.deepEqual(l.accents, [], T + quand + ' : l’accent sur ce qui se choisit ou s’actionne seulement');
      if (quand === 'repos') bilan.push(T + l.n + ' textes à 4,5:1 et 13 px au moins ; ' + l.graphiques.length + ' graphiques nommés');
    }
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    if (theme === 'clair') bilan.push(T + 'Tab : ' + await auClavier(page, T) + ' éléments, dans l’ordre, le focus visible');
  }
  // Chaque sens se voit au moins une fois dans les quatre vues (sur la grande unité fictive, chaque jour complet a les mêmes
  // personnes : ni au-dessus ni en dessous de la moyenne).
  for (const k of ['les personnes', 'le jour le plus chargé', 'les heures sup', 'les retards', 'à l’heure, tient', 'les nombres', 'cases',
    ...(varie ? ['au-dessus de la moyenne', 'en dessous, ce que le calage retire'] : []),
    ...(avecCalage ? ['ce que le calage ajoute', 'le prévu calé', 'la fourchette du prévu calé', 'le prévu calé : ensemble', 'le prévu calé : courbe', 'le prévu calé : jours',
      'le prévu calé : avant-apres'] : [])])
    assert.ok(vus[k] > 0, U + theme + ' : « ' + k + ' » se voit : ' + JSON.stringify(vus));
  bilan.push(U + theme + ' : une couleur pour un sens dans les quatre vues ' + JSON.stringify(vus));
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const [unite, calage] of [['fictive', true], ['grande', false]]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, 'clair'), U = unite + (calage ? ', un calage' : ', sans calage') + ', ';
      try {
        await simuler(page);
        if (calage) await utiliserUnCalage(page, site, unite, 31);
        for (const theme of ['clair', 'sombre']) await verifier(page, U, theme, calage, unite === 'fictive', bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-couleurs-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
