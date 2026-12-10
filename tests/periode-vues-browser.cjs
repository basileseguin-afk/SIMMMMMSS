/* Évolution 39 — la page « Période » refaite : l'en-tête et les quatre vues.
 *
 * Sur l'unité fictive, un programme daté fictif d'un mois (tests/periode-vues-fictif.cjs), à 1 366 × 768 :
 *   1. la phrase de la page dit la période (« Mars 2031 : 31 journées de vols, du 01/03 au 31/03. ») ; à droite, le calage
 *      utilisé, « Simuler / Relancer la période », l'export (une fois simulée), « ? » ;
 *   2. une fois simulée, quatre vues, à la manière de « Liste · Étapes » : « Vue d'ensemble » d'abord ; passer d'une vue à
 *      l'autre ne recalcule rien (le résultat reste le même objet) et répond en moins d'une seconde, à la souris et au
 *      clavier ; la vue vaut pour la visite : quitter la page et y revenir ramène à « Vue d'ensemble ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs'), F = require('./plan-rejoue-fictif.cjs'), T = require('./periode-vues-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const VUES = ['ensemble', 'services', 'jours', 'calage'];
/** Une seconde au plus pour passer d'une vue à l'autre (règle 20). */
const SECONDE = 1000;

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const bilan = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    const site = await F.charger(page, nav, URL_V1, { sauvegarde: T.sauvegardeVariee(), csv: T.volsVariesCsv(31, '2031-03-01'), pageId: 'j-periode' });
    try {
      // 1. L'en-tête : la phrase de la page, les gestes à droite.
      assert.equal(await page.locator('#view-intro').innerText(), 'Mars 2031 : 31 journées de vols, du 01/03 au 31/03.', 'la phrase de la page dit la période');
      assert.equal(await page.locator('#pv-periode .pv-etat').innerText(), 'Pas encore simulée.');
      assert.equal(await page.locator('#pv-periode [data-pv="vue"]').count(), 0, 'pas de vue avant la période simulée');
      const ordre = () => page.evaluate(() => [...document.querySelectorAll('#pv-periode .pv-actions > :is(button,span)')].filter(e => e.getClientRects().length && !e.matches('.pv-espace'))
        .map(e => e.matches('[data-pv-calage]') ? 'calage' : e.dataset.pv || (e.matches('.vers-fichiers') ? 'export' : e.textContent.trim())));
      assert.deepEqual(await ordre(), ['calage', 'lancer', 'panneau'], 'à droite : le calage utilisé, « Simuler la période », « ? »');
      await page.locator('#journee-periode [data-pv=lancer]').click();
      await page.waitForFunction(() => Sim.periode.etat() === 'a-jour', null, { timeout: 300000 });
      await page.evaluate(() => document.querySelectorAll('.notif .notif-fermer').forEach(b => b.click()));
      assert.deepEqual(await ordre(), ['calage', 'lancer', 'export', 'panneau'], 'simulée : le calage utilisé, « Relancer la période », l’export, « ? »');
      assert.equal(await page.locator('#pv-periode [data-pv=lancer]').innerText(), 'Relancer la période');
      assert.match(await page.locator('#pv-periode .pv-etat').innerText(), /^Simulée : \d+ jours complets, \d+ incomplets?\.$/);
      bilan.push('l’en-tête : la phrase de la page, l’état, le calage utilisé, « Relancer la période », l’export, « ? »');

      // 2. Les quatre vues : « Vue d'ensemble » d'abord ; chacune en moins d'une seconde, sans recalcul.
      const vues = () => page.evaluate(() => [...document.querySelectorAll('#pv-periode [data-pv="vue"]')].map(b => b.dataset.vue + ':' + b.getAttribute('aria-pressed') + ':' + b.textContent));
      assert.deepEqual(await vues(), ['ensemble:true:Vue d’ensemble', 'services:false:Par service', 'jours:false:Jour par jour', 'calage:false:Avant et après calage']);
      await page.evaluate(() => { window.__resultat = Sim.periode.resultat; });
      const temps = {};
      for (const v of [...VUES.slice(1), 'ensemble']) {
        const t = await page.evaluate(v => {
          const t0 = performance.now(); document.querySelector('#pv-periode [data-pv="vue"][data-vue="' + v + '"]').click();
          return { ms: performance.now() - t0, vue: document.querySelector('#pv-periode .pv-corps').dataset.vue, meme: Sim.periode.resultat === window.__resultat };
        }, v);
        assert.ok(t.ms < SECONDE && t.vue === v && t.meme, v + ' : en moins d’une seconde, sans recalcul : ' + JSON.stringify(t));
        temps[v] = Math.round(t.ms);
      }
      // Au clavier : le bouton d'une vue se choisit par Entrée ; le focus reste sur lui.
      await page.locator('#pv-periode [data-pv="vue"][data-vue="jours"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
      assert.deepEqual(await page.evaluate(() => [document.querySelector('#pv-periode .pv-corps').dataset.vue, document.activeElement.dataset.vue]), ['jours', 'jours'], 'au clavier');
      // La vue vaut pour la visite.
      await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'j-periode'); await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => document.querySelector('#pv-periode .pv-corps').dataset.vue), 'ensemble', 'revenir sur la page : « Vue d’ensemble »');
      bilan.push('quatre vues, « Vue d’ensemble » d’abord ; changer de vue : ' + JSON.stringify(temps) + ' ms, sans recalcul ; au clavier ; la vue vaut pour la visite');
      assert.deepEqual(erreurs, [], 'aucune erreur de page : ' + erreurs.join(' | '));
    } finally { await site.effacer(); await ctx.close(); }
    console.log('periode-vues-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
