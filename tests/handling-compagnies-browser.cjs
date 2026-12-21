/* Évolution 51 (d) — deux restes de la fiche du handling (PROMPT 60), sur la grande unité fictive.
 *   1. « Compagnies chargées » (onglet « Chargement ») montre la liste en entier : huit codes fictifs se lisent sans être
 *      coupés, sur la largeur de la fiche, aux deux tailles de tests/pages-menu-browser.cjs (1 366 × 768, 1 920 × 1 080).
 *   2. Le tableau par compagnie des autres services (`tableCompagnies`, la plonge par vol) : le texte d'attente du champ
 *      « Ajouter une compagnie » dit « son code », comme la grille du handling ; aucun code de compagnie n'y est écrit.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs'), G = require('./grande-unite-fictive.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const TAILLES = [[1366, 768], [1920, 1080]];
// Huit codes fictifs.
const HUIT = ['QZA', 'QZB', 'QZC', 'QZD', 'QZE', 'QZF', 'QZG', 'QZH'];

/** La grande unité fictive, son handling (id `h`) chargeant les huit compagnies. */
function sauvegarde() {
  const s = G.sauvegarde(), h = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.type === 'handling');
  h.compagnies = HUIT.slice();
  return s;
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [];
  try {
    for (const [w, hauteur] of TAILLES) {
      const T = w + ' × ' + hauteur;
      const ctx = await browser.newContext({ viewport: { width: w, height: hauteur } });
      const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(T + ' : ' + e.message)); page.on('dialog', d => d.accept());
      const site = await F.charger(page, nav, URL_V1, { sauvegarde: sauvegarde(), csv: G.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
      await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);

      /* ---- 1. « Compagnies chargées » en entier ---- */
      await nav.equipe(page, 'h');
      const champ = page.locator('#mu-services .se-equipe [data-at-champ="compagnies"]');
      await champ.waitFor();
      const lu = await champ.evaluate(e => {
        const cs = getComputedStyle(e), ctx = document.createElement('canvas').getContext('2d');
        ctx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
        // Pour un champ, clientWidth est sa boîte de contenu dans Chromium (sans ses marges intérieures).
        const fiche = e.closest('.at-champs').getBoundingClientRect(), r = e.getBoundingClientRect();
        return { texte: e.value, texteLarge: ctx.measureText(e.value).width, place: e.clientWidth, deborde: e.scrollWidth > e.clientWidth + 1,
          part: r.width / fiche.width };
      });
      assert.equal(lu.texte, HUIT.join(', '), T + ' : la liste des huit codes');
      assert.ok(lu.texteLarge <= lu.place && !lu.deborde, T + ' : « ' + lu.texte + ' » se lit en entier (' + Math.round(lu.texteLarge) + ' px pour ' + lu.place + ')');
      assert.ok(lu.part > 0.85, T + ' : le champ prend la largeur de la fiche (' + Math.round(lu.part * 100) + ' %)');

      /* ---- 2. « son code », jamais un code de compagnie ---- */
      if (w === 1366) {
        // La plonge par vol (`pl1`) : « Temps pour laver un vol, par compagnie », le tableau par compagnie.
        await nav.equipe(page, 'pl1');
        await page.locator('#mu-services .se-equipe .at-cies').first().waitFor();
        const attentes = await page.evaluate(() => [...document.querySelectorAll('#mu-services .se-equipe [data-at-champ="cie-nouvelle"]')].map(e => e.placeholder));
        assert.ok(attentes.length > 0, 'le tableau par compagnie a son champ « Ajouter une compagnie »');
        assert.deepEqual([...new Set(attentes)], ['son code'], 'le texte d’attente : « son code »');
      }
      await site.effacer(); await ctx.close();
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('OK handling-compagnies-browser : « Compagnies chargées » en entier à 1 366 et 1 920, « son code » dans le tableau par compagnie');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
