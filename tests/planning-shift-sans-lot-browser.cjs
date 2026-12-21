/* Évolution 52 (c), PROMPT 61 — un shift sans lot reste à côté de son robot, dans le Planning.
 *
 * L'unité fictive des tests, son robot en deux shifts (tests/robot-deux-shifts-fictif.cjs) : le Matin fait tous les lots
 * du robot, le Soir n'en a aucun et aide la Cuisine. À 1 366 × 768, au Planning, la veille (J-1) :
 *   7. la ligne du Soir est sous celle du Matin, dans son service ; elle montre ses personnes, sa bande d'aide et le mot
 *      « sans lot ce jour », entier ; « Sans lot ce jour (n) » ne le compte pas ; une équipe sans lot qui n'est pas un
 *      shift (la Légumerie) reste en bas ; « Toute la chaîne » : de même, avec le mot « sans lot ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const U = require('./robot-deux-shifts-fictif.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);

/** Ce que le Planning montre : les lignes du service Prépa, celles du bas, et la ligne du Soir. */
const lire = page => page.evaluate(() => {
  const box = document.getElementById('at-planning'), ids = s => [...box.querySelectorAll(s + ' .pg-ligne')].map(l => l.dataset.equipe);
  const bas = box.querySelector('.pg-sans-lot'), soir = box.querySelector('.pg-groupe[data-service="prepa"] .pg-ligne[data-equipe="rb-s2"]');
  const mot = soir && soir.querySelector('.pg-shift-sans-lot'), nom = soir && soir.querySelector('.pg-nom');
  const r = mot ? mot.getBoundingClientRect() : null, n = nom ? nom.getBoundingClientRect() : null;
  return { prepa: ids('.pg-groupe[data-service="prepa"]'), bas: bas ? ids('.pg-sans-lot') : [], titreBas: bas ? bas.getAttribute('aria-label') : null,
    mot: mot ? mot.textContent : null, pers: soir ? soir.querySelector('.pg-pers').textContent.trim() : null,
    aide: soir ? soir.querySelectorAll('.pg-aide').length : 0, lots: soir ? soir.querySelectorAll('.pg-lot').length : -1,
    // Le mot entier, sur une ligne, dans la colonne des noms.
    entier: !!(r && n && r.left >= n.left - 0.5 && r.right <= n.right + 0.5 && r.height < 20 && mot.scrollWidth <= mot.clientWidth + 1),
    titre: nom ? nom.getAttribute('title') : null, matin: box.querySelectorAll('.pg-groupe[data-service="prepa"] .pg-ligne[data-equipe="rb"] .pg-shift-sans-lot').length };
});

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { sauvegarde: U.sauvegarde(), csv: U.CSV, pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot');
    await page.locator('#at-planning [data-pg-jour="-1"]').click(); await attendre(page, 600);

    const v = await lire(page);
    assert.deepEqual(v.prepa.filter(id => id.startsWith('rb')), ['rb', 'rb-s2'], 'le Soir, sous le Matin, dans Prépa');
    assert.equal(v.prepa.indexOf('rb-s2'), v.prepa.indexOf('rb') + 1, 'juste sous lui');
    assert.deepEqual([v.mot, v.entier, v.matin, v.lots], ['sans lot ce jour', true, 0, 0], 'le mot de la ligne « Sans lot ce jour », entier ; le Matin ne l’a pas');
    assert.match(v.pers, /^\d+ pers\./, 'ses personnes : ' + v.pers);
    assert.ok(v.aide >= 1, 'sa bande d’aide');
    assert.match(v.titre, /— sans lot ce jour/, 'au survol aussi');
    assert.deepEqual([v.bas, v.titreBas], [['leg'], 'Sans lot ce jour (1)'], '« Sans lot ce jour » ne compte plus le Soir ; la Légumerie y reste');

    await page.locator('#at-planning [data-pg-zoom="chaine"]').click(); await attendre(page, 600);
    const c = await lire(page);
    assert.equal(c.prepa.indexOf('rb-s2'), c.prepa.indexOf('rb') + 1, '« Toute la chaîne » : le Soir sous le Matin');
    assert.deepEqual([c.mot, c.entier], ['sans lot', true], '« Toute la chaîne » : « sans lot »');
    assert.equal(c.bas.includes('rb-s2'), false);
    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK shift sans lot (évolution 52 c) : le Soir sous le Matin, « sans lot ce jour », ses personnes et son aide ; la Légumerie en bas');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
}

principal().catch(e => { console.error(e); process.exit(1); });
