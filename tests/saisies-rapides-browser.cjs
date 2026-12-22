/* Deux saisies rapides d'un même champ ne se perdent pas (PROMPT 64, trouvé par la batterie).
 *
 * Une saisie d'une équipe s'applique un instant après son « change » (ateliers.js, `saisir`, puis `appliquerSaisie`) ; et
 * chaque changement remplace l'état des équipes par un état neuf (`valider`). Une seconde saisie arrivée avant que la
 * première ne soit appliquée changeait l'équipe de l'état d'avant : elle se perdait sans rien dire. Une flèche du clavier
 * tenue enfoncée, sur une machine chargée, le faisait (tests/molette-browser.cjs, « la valeur des flèches s'enregistre »).
 * 1. « Personnes » de « Montage matin » : 9 puis 10, dans le même instant : l'équipe garde 10, le champ le montre.
 * 2. Ctrl+Z défait la dernière, puis la première : 9, puis la valeur d'avant.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 400) => page.waitForTimeout(ms);
const SEL = '#mu-services .mu-fiche [data-at-champ="personnes"]';
const personnes = page => page.evaluate(() => Sim.ateliers.state.ateliers.find(a => a.id === 'mo').personnes);

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { csv: F.volsDatesCsv(1, '2031-03-03'), pageId: 'mu-services' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat);
    await nav.aller(page, 'mu-services');
    await page.locator('#mu-services [data-mu-choisir="prepa"]').click(); await attendre(page);
    await page.locator('#mu-services .se-equipes tr[data-se-equipe="mo"]').first().click(); await attendre(page);
    const avant = await personnes(page);
    assert.ok(Number.isInteger(avant) && avant !== 9 && avant !== 10, '« Montage matin » a un effectif saisi : ' + avant);

    // 1. Deux saisies dans le même instant : la seconde arrive avant que la première ne soit appliquée.
    await page.locator(SEL).focus();
    await page.evaluate(s => {
      const el = document.querySelector(s);
      for (const v of ['9', '10']) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
    }, SEL);
    await attendre(page, 500);
    assert.equal(await personnes(page), 10, 'l’équipe garde la dernière saisie');
    assert.equal(await page.locator(SEL).inputValue(), '10', 'le champ la montre');

    // 2. Ctrl+Z : la dernière, puis la première.
    await page.locator('#btn-annuler').click(); await attendre(page, 500);
    assert.equal(await personnes(page), 9, 'défaite, la première saisie');
    await page.locator('#btn-annuler').click(); await attendre(page, 500);
    assert.equal(await personnes(page), avant, 'défaite encore, la valeur d’avant');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK saisies rapides : deux saisies d’un même champ dans le même instant, la dernière reste ; Ctrl+Z les défait une à une');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
