'use strict';
/* Évolution 50 (PROMPT 59), test 6 — le budget de la règle 8 (la mesure de tests/lire-charte.cjs ; les mots d'un tableau
 * ne comptent pas), avant et après, onglet par onglet, sur la fiche du handling « Quais » de la grande unité fictive :
 * 24 h/24 (deux compagnies en VL, dont une « VL à partir de », deux vols par camion) et dans l'ordre des départs.
 *   1. À 1 366 × 768 (l'écran de référence ; la mesure ne compte que ce qui est à l'écran) : chaque onglet, et chaque vue
 *      de « Temps par compagnie », tient le budget — 150 mots, 12 boutons, aucune section à déplier, 7 colonnes.
 *   2. Dans une fenêtre assez haute pour que tout l'onglet soit à l'écran : chaque onglet a moins de champs visibles, pas
 *      plus de mots et pas plus de 12 boutons que la fiche entière de la base (4b9dfa8) ; aucun tableau ne passe
 *      7 colonnes (la base : 20 en 24 h/24, 10 dans l'ordre des départs).
 * Les mesures de la base ont été relevées hors dépôt (prompt-59/outils/sonde-handling.cjs, mêmes réglages, même fenêtre).
 * Compagnies, vols et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const F = require('./plan-rejoue-fictif.cjs'), G = require('./grande-unite-fictive.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const HAUTE = 3000;
/** La base (4b9dfa8), toute la fiche à l'écran : mots et boutons de la mesure, champs visibles, colonnes de la grille. */
const BASE = {
  '24h': { mots: 175, boutons: 10, champs: 192, colonnes: 20 },
  ordre: { mots: 178, boutons: 10, champs: 74, colonnes: 10 }
};
const EN_24H = h => Object.assign(h, { handling24h: true, vl: ['SUD'], vlDes: { EST: '14:00' }, volsParCamion: 2, escale: { '*': 60 }, camionsVL: 2, dureesVL: { SUD: 15 } });
const MODES = { '24h': EN_24H, ordre: h => { delete h.handling24h; } };

/** Dans la page : les champs visibles de la fiche ouverte. */
const CHAMPS = () => {
  const f = document.querySelector('#mu-services .se-fiche');
  const vu = e => e.getClientRects().length && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  return [...f.querySelectorAll('input:not([type=hidden]), select, textarea, output')].filter(vu).length;
};

/** Chaque onglet de la fiche, et chaque vue de sa grille : `faire(nom)`. */
async function parOnglet(page, faire) {
  const F_ = '#mu-services .se-fiche';
  const onglets = await page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-onglet]')].map(b => b.dataset.fhOnglet), F_);
  assert.ok(onglets.length >= 3, 'trois onglets : ' + onglets);
  for (const o of onglets) {
    await page.locator(`${F_} [data-fh-onglet="${o}"]`).click(); await page.waitForTimeout(120);
    const vues = await page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-vue]')].filter(b => b.getClientRects().length).map(b => b.dataset.fhVue), F_);
    for (const v of (vues.length ? vues : [''])) {
      if (v) { await page.locator(`${F_} [data-fh-vue="${v}"]`).click(); await page.waitForTimeout(100); }
      await faire(o + (v ? ' / ' + v : ''));
    }
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [], releves = [];
  for (const [mode, regler] of Object.entries(MODES)) {
    for (const hauteur of [768, HAUTE]) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: hauteur } });
      const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const s = G.sauvegarde(); regler(s.contenu['ory-ateliers-v1'].ateliers.find(a => a.type === 'handling'));
      const site = await F.charger(page, nav, URL_V1, { sauvegarde: s, csv: G.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
      await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
      await nav.equipe(page, 'h'); await page.waitForTimeout(250);
      await page.evaluate(() => document.querySelectorAll('#notifs .notif-fermer').forEach(b => b.click()));
      await parOnglet(page, async onglet => {
        const m = await L.mesurer(page, 'fiche-equipe'), quoi = mode + ', ' + onglet + ', 1 366 × ' + hauteur;
        if (hauteur === 768) assert.deepEqual(m.ecart, {}, L.dire(quoi, m));
        else {
          const b = BASE[mode], champs = await page.evaluate(CHAMPS);
          releves.push(quoi + ' : ' + JSON.stringify({ ...m.mesures, champs }));
          assert.ok(champs < b.champs, quoi + ' : ' + champs + ' champs, la base ' + b.champs);
          assert.ok(m.mesures.mots <= b.mots, quoi + ' : ' + m.mesures.mots + ' mots, la base ' + b.mots);
          assert.ok(m.mesures.boutons <= 12, quoi + ' : ' + m.mesures.boutons + ' boutons');
          assert.ok(m.mesures.colonnes <= 7 && m.mesures.colonnes < b.colonnes, quoi + ' : ' + m.mesures.colonnes + ' colonnes');
          assert.equal(m.mesures.deplier, 0);
        }
      });
      await site.effacer(); await ctx.close();
    }
  }
  assert.deepEqual(erreurs, [], 'aucune erreur de page');
  await browser.close();
  console.log(releves.join('\n'));
  console.log('fiche-handling-budget-browser : OK');
})().catch(e => { console.error(e); process.exit(1); });
