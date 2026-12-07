/* Retouche 45b.1 (b) — « Détails › Vols » sur une unité fictive chargée : les vols d'abord, et la page défile.
 *
 * L'unité : la grande unité fictive (tests/grande-unite-fictive.cjs, un programme daté fictif de trois jours, plus de
 * trente départs par jour), dont le handling tourne 24 h/24, ses chauffeurs calculés au plus juste, en vacations de trois
 * heures : son plan des chauffeurs a au moins quinze lignes. À 1 366 × 768, dans les deux thèmes :
 *   1. à l'ouverture, les trois compteurs et la première rangée de vol sont dans l'écran, la fenêtre ne défile pas, et la
 *      page tient le budget de la règle 8 ;
 *   2. chaque compteur se clique à la souris, là où il est, et la liste montre autant de rangées qu'il en annonce ;
 *   3. à la molette, on atteint la dernière rangée de vol, puis la carte du handling, jusqu'au bas de son plan ;
 *   4. le lien « Le handling ↓ » (un lien, pas un bouton) y mène et lui donne le focus ; l'adresse ne change pas ; sans
 *      handling, il n'y a pas de lien ;
 *   5. « Détails › Commandes » et « Détails › Stocks et retours », sur la même unité : rien n'est pris dans une zone
 *      écrasée, et à la molette on atteint, à la souris, ce qui est au bas de chaque zone qui défile.
 * Avant la retouche (57e16a7), la carte du handling, en tête, prenait toute la hauteur : la zone de la liste tombait à
 * 0 px, et ni les compteurs ni les vols ne s'atteignaient. Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);

/** L'unité chargée : le handling de la grande unité fictive tourne 24 h/24, ses chauffeurs calculés, en vacations de
 *  trois heures, quarante minutes par vol. */
const CHARGER = () => Sim.ateliers.changer(() => {
  const h = Sim.ateliers.state.ateliers.find(a => a.type === 'handling');
  h.handling24h = true; h.chauffeurs = { ...(h.chauffeurs || {}), mode: 'calcules' }; h.regime = { actif: true, presence: 180 }; h.durees = { '*': 40 };
}, 'Une unité chargée.');

/** Ce qui se voit et se clique à la souris, là où il est : dans la fenêtre, et l'élément sous son centre est lui (ou
 *  dedans). */
const atteint = (page, sel) => page.evaluate(s => {
  const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return { ok: false, pourquoi: 'absent' };
  const b = e.getBoundingClientRect(), x = b.left + Math.min(b.width / 2, 40), y = b.top + Math.min(b.height / 2, 20);
  if (b.width < 1 || b.height < 1) return { ok: false, pourquoi: 'sans taille' };
  if (b.top < 0 || b.bottom > innerHeight + 0.5 || b.left < 0 || b.right > innerWidth + 0.5) return { ok: false, pourquoi: 'hors de l’écran : ' + Math.round(b.top) + '–' + Math.round(b.bottom) };
  const sous = document.elementFromPoint(x, y);
  return { ok: !!sous && (sous === e || e.contains(sous)), pourquoi: 'sous la souris : ' + (sous ? sous.tagName + '.' + sous.className : 'rien'), x, y };
}, sel);
const fermerNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif-fermer').forEach(b => b.click()));

/** La molette, sur `sel`, jusqu'à ce que `fini` soit vrai (au plus `n` crans). */
async function molette(page, sel, fini, n = 60, pas = 300) {
  const b = await page.locator(sel).boundingBox();
  await page.mouse.move(b.x + Math.min(b.width / 2, 300), b.y + Math.min(b.height / 2, 200));
  for (let i = 0; i < n; i++) {
    if (await fini()) return true;
    await page.mouse.wheel(0, pas); await attendre(page, 40);
  }
  return fini();
}

/** 1 à 4. « Détails › Vols ». */
async function vols(page, theme) {
  await nav.aller(page, 'v-departs'); await attendre(page, 600);
  await fermerNotifs(page); await attendre(page, 200);
  // L'unité est bien chargée.
  const n = await page.evaluate(() => ({ plan: document.querySelectorAll('#vols-handling .at-plan tbody tr').length, departs: document.querySelectorAll('#vols-frise .vf-vol').length }));
  assert.ok(n.plan >= 15 && n.departs >= 30, 'au moins quinze lignes au plan des chauffeurs, trente départs : ' + JSON.stringify(n));
  // 1. À l'ouverture.
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, 'la fenêtre ne défile pas');
  for (const g of ['ontime', 'late', 'pending']) {
    const a = await atteint(page, '#vols-frise [data-vf-filtre="' + g + '"]');
    assert.ok(a.ok, theme + ' : le compteur « ' + g + ' » est dans l’écran — ' + a.pourquoi);
  }
  const premiere = '#flight-rows tr[class^="vol-"]:not(.vol-groupe) td';
  const a = await atteint(page, premiere);
  assert.ok(a.ok, theme + ' : la première rangée de vol est dans l’écran — ' + a.pourquoi);
  assert.ok(await page.evaluate(() => { const r = document.querySelector('#flight-rows tr[class^="vol-"]:not(.vol-groupe)').getBoundingClientRect(); return r.bottom <= innerHeight; }), 'la première rangée, en entier');
  const m = await L.mesurer(page, 'v-departs');
  assert.deepEqual(m.ecart, {}, theme + ', unité chargée : ' + L.dire('v-departs', m));
  // 2. Chaque compteur, à la souris : la liste montre autant de rangées qu'il en annonce.
  for (const g of ['ontime', 'pending', 'late']) {
    const sel = '#vols-frise [data-vf-filtre="' + g + '"]', p = await atteint(page, sel);
    assert.ok(p.ok, g + ' : ' + p.pourquoi);
    await page.mouse.click(p.x, p.y); await attendre(page, 250);
    assert.equal(await page.locator(sel).getAttribute('aria-pressed'), 'true', g + ' : choisi');
    const annonce = +(await page.locator(sel + ' b').textContent());
    assert.equal(await page.locator('#flight-rows tr[class^="vol-"]:not(.vol-groupe)').count(), annonce, g + ' : autant de rangées qu’il en annonce');
  }
  // 3. À la molette : la dernière rangée de vol, puis la carte du handling, jusqu'au bas de son plan.
  const derniere = '#flight-rows tr[class^="vol-"]:not(.vol-groupe):last-child td';
  assert.ok(await molette(page, '#vols-zone', async () => (await atteint(page, derniere)).ok), theme + ' : à la molette, la dernière rangée de vol');
  const basDuPlan = '#vols-handling .at-plan tbody tr:last-child td';
  assert.ok(await molette(page, '#vols-zone', async () => (await atteint(page, basDuPlan)).ok), theme + ' : à la molette, le bas du plan des chauffeurs');
  assert.ok(await page.evaluate(() => { const z = document.getElementById('vols-zone'); return z.scrollTop + z.clientHeight >= z.scrollHeight - 2; }), 'au bas de la page');
  assert.ok(await page.evaluate(() => { const r = document.querySelector('#vols-handling .vh-ligne').getBoundingClientRect(), d = document.querySelector('#flight-rows tr:last-child').getBoundingClientRect(); return r.top >= d.bottom; }), 'la carte du handling est sous la liste');
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollTop), 0, 'la fenêtre n’a pas défilé');
  // 4. « Le handling ↓ » : en haut, près des compteurs ; un lien ; il mène à la carte et lui donne le focus.
  await molette(page, '#vols-zone', async () => page.evaluate(() => document.getElementById('vols-zone').scrollTop === 0), 60, -400);
  const lien = '#vols-frise a[data-vh-aller]';
  assert.equal(L.net(await page.locator(lien).textContent()), 'Le handling ↓');
  assert.equal(await page.locator(lien).evaluate(e => e.tagName + (e.getAttribute('role') || '')), 'A', 'un lien, pas un bouton');
  const l = await atteint(page, lien);
  assert.ok(l.ok, 'le lien est dans l’écran — ' + l.pourquoi);
  await page.mouse.click(l.x, l.y); await attendre(page, 300);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'vols-handling', 'la carte du handling a le focus');
  const carte = await atteint(page, '#vols-handling .vh-ligne');
  assert.ok(carte.ok, 'la carte du handling est dans l’écran — ' + carte.pourquoi);
  assert.equal(await page.evaluate(() => location.hash), '', 'l’adresse ne change pas');
  // Au clavier aussi : Entrée sur le lien.
  await molette(page, '#vols-zone', async () => page.evaluate(() => document.getElementById('vols-zone').scrollTop === 0), 60, -400);
  await page.locator(lien).focus(); await page.keyboard.press('Enter'); await attendre(page, 300);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'vols-handling', 'au clavier, la carte a le focus');
}

/** 5. Une page : rien dans une zone écrasée ; à la molette, le bas de chaque zone qui défile s'atteint à la souris. */
async function toutSAtteint(page, id, vue) {
  await nav.aller(page, id); await attendre(page, 500); await fermerNotifs(page);
  const ecrasees = await page.evaluate(v => {
    const out = [], racine = document.querySelector(v);
    for (const e of racine.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex="0"]')) {
      if (!e.getClientRects().length || !e.checkVisibility()) continue;
      for (let p = e.parentElement; p && p !== racine.parentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
        if (p.clientHeight < 1 || p.clientWidth < 1) { out.push((e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40) + ' dans ' + p.tagName + '#' + p.id + '.' + p.className); break; }
      }
    }
    return out;
  }, vue);
  assert.deepEqual(ecrasees, [], id + ' : rien dans une zone écrasée (0 px)');
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, id + ' : la fenêtre ne défile pas');
  // Chaque zone qui défile : à la molette, son dernier élément à cliquer (ou sa dernière rangée) s'atteint.
  const zones = await page.evaluate(([v, id]) => {
    document.querySelectorAll('[data-zone-test]').forEach(z => z.removeAttribute('data-zone-test'));
    return [...document.querySelector(v).querySelectorAll('*')].filter(z => {
      const s = getComputedStyle(z);
      return /auto|scroll/.test(s.overflowY) && z.scrollHeight > z.clientHeight + 2 && z.clientHeight > 40 && z.checkVisibility();
    }).map((z, i) => { z.dataset.zoneTest = id + '-' + i; return id + '-' + i; });
  }, [vue, id]);
  for (const i of zones) {
    const sel = '[data-zone-test="' + i + '"]';
    const cible = await page.evaluate(s => {
      const z = document.querySelector(s);
      const tous = [...z.querySelectorAll('button,a[href],input,select,summary,tbody tr')].filter(e => e.getClientRects().length && e.checkVisibility());
      const d = tous[tous.length - 1]; if (!d) return null;
      d.dataset.cibleTest = s; return '[data-cible-test="' + s.replace(/"/g, '\\"') + '"]';
    }, sel);
    if (!cible) continue;
    const ok = await molette(page, sel, async () => (await atteint(page, cible)).ok, 80, 300);
    assert.ok(ok, id + ' : à la molette, le bas de la zone ' + i + ' s’atteint — ' + (await atteint(page, cible)).pourquoi);
  }
  return zones.length;
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    for (const theme of ['clair', 'sombre']) {
      const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const site = await L.charger(page, nav, URL_V1, 'grande', 'j-chiffres');
      await page.evaluate(CHARGER); await attendre(page, 600);
      if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
      await vols(page, theme);
      const zones = (await toutSAtteint(page, 'at-repas', '#view-ateliers')) + (await toutSAtteint(page, 'j-stocks', '#journee-stocks'));
      assert.ok(zones >= 1, 'au moins une zone qui défile, parcourue à la molette');
      // Sans handling, pas de lien.
      await page.evaluate(() => Sim.ateliers.changer(() => { const st = Sim.ateliers.state; st.ateliers = st.ateliers.filter(a => a.type !== 'handling'); }, 'Sans handling.'));
      await nav.aller(page, 'v-departs'); await attendre(page, 500);
      assert.equal(await page.locator('#vols-frise .vf-compte').count(), 3, 'les compteurs restent');
      assert.equal(await page.locator('#vols-frise a[data-vh-aller]').count(), 0, 'sans handling, pas de lien « Le handling ↓ »');
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    console.log('details-vols-charge-browser : ok');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e); process.exit(1); });
