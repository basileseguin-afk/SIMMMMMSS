'use strict';
/* Évolution 49 — le budget de la règle 8 (la mesure de tests/lire-charte.cjs), avant et après l'allègement, sur l'unité
 * fictive (un programme daté fictif de trois jours) : une équipe qui prépare (« Montage »), une équipe de plonge
 * (« Plonge 1 »), un robot (« Robot ») ; les « Réglages avancés » d'un service (« Prépa », deux superviseurs saisis par
 * leur champ, pour que la présence de l'encadrement se montre).
 *   1. À 1 366 × 768 (l'écran de référence ; la mesure ne compte que ce qui est à l'écran) : chaque fiche tient le budget
 *      — 150 mots, 12 boutons, aucune section à déplier, 7 colonnes.
 *   2. Dans une fenêtre assez haute pour que toute la fiche soit à l'écran : moins de champs visibles qu'à la base
 *      (32c070f) ; pas plus de boutons ; pas plus de mots pour les trois équipes. Les « Réglages avancés » gagnent la
 *      ligne « Leur présence : comme les équipes · … · changer » à la place de deux champs : quelques mots de plus,
 *      deux champs de moins.
 * Les mesures de la base ont été relevées hors dépôt (prompt-58/outils/sonde-fiches.cjs, mêmes gestes, même fenêtre).
 * Compagnies, vols et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const HAUTE = 3000;
/** La base (32c070f), toute la fiche à l'écran : mots et boutons de la mesure, champs visibles. */
const BASE = {
  mo: { mots: 235, boutons: 33, champs: 32 },
  pl1: { mots: 168, boutons: 10, champs: 26 },
  rb: { mots: 196, boutons: 15, champs: 23 },
  'prepa › Réglages avancés': { mots: 126, boutons: 8, champs: 10 }
};

/** Dans la page : les champs visibles de la fiche ouverte, hors cases à cocher d'une commande. */
const CHAMPS = () => {
  const f = document.querySelector('#mu-services .se-fiche');
  const vu = e => e.getClientRects().length && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  return [...f.querySelectorAll('input:not([type=hidden]), select, textarea, output')].filter(vu)
    .filter(e => !(e.dataset.muCocher && !e.dataset.atChamp)).length;
};

async function fiches(page, faire) {
  for (const id of ['mo', 'pl1', 'rb']) {
    await nav.equipe(page, id);
    await page.evaluate(() => document.querySelectorAll('#notifs .notif-fermer').forEach(b => b.click()));
    await faire(id, await L.mesurer(page, 'fiche-equipe'));
  }
  await nav.service(page, 'prepa');
  await page.locator('#mu-services .se-fiche [data-se-onglet="avance"]').click(); await page.waitForTimeout(150);
  const enc = page.locator('#mu-services [data-mu-encadrement="prepa"]');
  if ((await enc.inputValue()) !== '2') { await enc.fill('2'); await enc.dispatchEvent('change'); await page.waitForTimeout(400); }
  await page.evaluate(() => document.querySelectorAll('#notifs .notif-fermer').forEach(b => b.click()));
  await faire('prepa › Réglages avancés', await L.mesurer(page, 'fiche-service'));
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [], lignes = [];
  try {
    for (const h of [768, HAUTE]) {
      const page = await browser.newPage({ viewport: { width: 1366, height: h }, reducedMotion: 'reduce' });
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const site = await L.charger(page, nav, URL_V1, 'fictive', 'mu-services');
      await fiches(page, async (id, m) => {
        if (h === 768) {
          // 1. Le budget, à l'écran de référence.
          assert.deepEqual(m.ecart, {}, L.dire(id, m));
          assert.equal(m.mesures.deplier, 0, id + ' : aucune section à déplier');
          return;
        }
        // 2. Toute la fiche : moins de champs, pas plus de boutons ; pas plus de mots pour une équipe.
        const champs = await page.evaluate(CHAMPS), b = BASE[id];
        lignes.push(id + ' : ' + b.mots + ' → ' + m.mesures.mots + ' mots, ' + b.boutons + ' → ' + m.mesures.boutons + ' boutons, ' + b.champs + ' → ' + champs + ' champs');
        assert.ok(champs < b.champs, id + ' : ' + champs + ' champs visibles (base ' + b.champs + ')');
        assert.ok(m.mesures.boutons <= b.boutons, id + ' : ' + m.mesures.boutons + ' boutons (base ' + b.boutons + ')');
        if (!id.startsWith('prepa')) assert.ok(m.mesures.mots <= b.mots, id + ' : ' + m.mesures.mots + ' mots (base ' + b.mots + ')');
        else assert.ok(m.mesures.mots <= b.mots + 10 && champs <= b.champs - 2, id + ' : la ligne de la présence à la place de deux champs');
      });
      await site.effacer(); await page.close();
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    for (const l of lignes) console.log('  ' + l);
    console.log('fiches-budget-browser : ok');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
