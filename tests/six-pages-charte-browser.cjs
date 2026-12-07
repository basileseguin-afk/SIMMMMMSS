/* Évolution 34 (PROMPT 45b) — « Détails » (Commandes, Vols, Stocks et retours), « Programme des vols », « Planche
 * retour » et « En direct » tiennent le budget de la charte ; rien de ce qui se repliait ne se perd.
 *
 * Sur l'unité fictive (et, pour le budget, la grande unité fictive), un programme daté fictif de trois jours, à
 * 1 366 × 768, dans les deux thèmes :
 *   1. chaque page tient le budget de la règle 8 (la mesure de tests/charte-budget-browser.cjs), sans dette ;
 *   2. « Détails › Commandes » : deux vues, « Liste · Étapes » ; « Trier par » (marge, prête avant, prête à, commande),
 *      les exceptions toujours d'abord ; 7 colonnes, plus de menu « … » ; le nom d'une commande ouvre sa fiche ;
 *      « Retirer du programme » se trouve dans la fiche (« Retirer ») et dans « Chemins » ; le « ? » de la page dit
 *      comment lire la vue « Étapes » (son ancien « ? ») ;
 *   3. le résultat d'une journée est celui de la base du prompt (80b61d5), à l'octet près.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), crypto = require('node:crypto');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

/** Les pages du prompt. */
const PAGES = ['at-repas'];
/** Le résultat d'une journée (Sim.ateliers.resultat) à la base du prompt, 80b61d5 : l'unité fictive, la grande. */
const BASE_80B61D5 = {
  fictive: '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d',
  grande: 'ee96048cbd651802e61389aa56c58ca95ebd075fe26c17c79ca18acc4d7119f5'
};

async function ouvrir(browser, unite, theme) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
  await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
  if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
  return { page, erreurs, site };
}

/** 1. Le budget de chaque page, sans dette. */
async function budget(page, theme, unite) {
  for (const id of PAGES) {
    await nav.aller(page, id, { relief: true, panneau: false }); await attendre(page, id === 'j-plan' ? 1200 : 450);
    const m = await L.mesurer(page, id);
    assert.deepEqual(m.ecart, {}, theme + ', ' + unite + ' : ' + L.dire(id, m));
    assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, id + ' : la fenêtre ne défile pas');
  }
}

/** 2. « Détails › Commandes ». */
async function commandes(page, theme) {
  await nav.aller(page, 'at-repas'); await attendre(page, 400);
  const vue = v => page.locator('#at-repas-barre [data-at-action="repas-vue"][data-vue="' + v + '"]');
  assert.equal(await vue('liste').getAttribute('aria-pressed'), 'true', 'la liste, d’abord');
  assert.equal(await page.locator('#at-classes thead th').count(), 7, '7 colonnes');
  assert.deepEqual(await page.locator('#at-classes thead th').allTextContents().then(t => t.map(L.net)),
    ['Commande', 'Passagers', 'Vols', 'Prête avant', 'Prête à', 'Marge', 'Où elle en est']);
  assert.equal(await page.locator('#at-classes details, #at-classes [aria-expanded], #at-classes .at-menu').count(), 0, 'ni menu « … » ni repli');
  // Les exceptions d'abord, puis les commandes à l'heure, à la vue.
  const etats = await page.locator('#at-classes tbody tr').evaluateAll(trs => trs.map(t => (t.classList.contains('at-groupe') ? '|' : (t.querySelector('.at-etat') || {}).className || '')));
  const coupe = etats.indexOf('|');
  assert.ok(coupe > 0 && etats.slice(0, coupe).every(c => !/\bok\b/.test(c)) && etats.slice(coupe + 1).some(c => /\bok\b/.test(c)), 'les exceptions d’abord : ' + etats.join(' '));
  // « Trier par » : une liste, quatre clés ; l'en-tête trié le dit.
  const tri = page.locator('#at-repas-barre select[data-at-tri]');
  assert.deepEqual(await tri.locator('option').allTextContents(), ['marge', 'prête avant', 'prête à', 'commande']);
  assert.equal(await tri.inputValue(), 'marge');
  const ordre = () => page.locator('#at-classes tbody tr:has(th[data-classe])').evaluateAll(trs => trs.map(t => t.querySelector('th').dataset.classe));
  const avant = await ordre();
  for (const [cle, mot] of [['avant', 'Prête avant'], ['a', 'Prête à'], ['nom', 'Commande'], ['marge', 'Marge']]) {
    await tri.selectOption(cle); await attendre(page, 200);
    assert.equal(L.net(await page.locator('#at-classes th[aria-sort="ascending"]').textContent()), mot, cle);
    const o = await ordre(), groupe = await page.locator('#at-classes tbody tr').evaluateAll(trs => trs.findIndex(t => t.classList.contains('at-groupe')));
    assert.deepEqual(new Set(o.slice(0, groupe)), new Set(avant.slice(0, groupe)), cle + ' : les exceptions restent en tête');
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-at-tri]')), true, cle + ' : le clavier reste sur la liste');
  }
  assert.deepEqual(await ordre(), avant, 'revenu à la marge : l’ordre d’avant');
  // Le nom d'une commande : un lien (pas un bouton), sa pastille et son étiquette ; il ouvre sa fiche.
  const premier = avant[0], lien = page.locator(`#at-classes th[data-classe="${premier}"] a.at-vers-fiche`);
  assert.equal(await lien.count(), 1, 'le nom est un lien');
  assert.equal(await lien.locator('.pa-cie').count(), 1, 'la pastille de la compagnie (règle 15)');
  assert.equal(await lien.locator('.pa-classe').count(), 1, 'l’étiquette de la classe');
  await lien.click(); await attendre(page, 400);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-commandes', 'le lien mène à « Commandes »');
  assert.equal(await page.evaluate(() => Sim.commandes.fiche && Sim.commandes.fiche.id), premier, 'sur la fiche de la commande');
  assert.equal(await page.evaluate(() => location.hash), '', 'l’adresse ne change pas');
  // « Retirer du programme » : dans la fiche (« Retirer », avec la liste des compagnies) et dans « Chemins ».
  assert.equal(await page.locator('#mu-commandes .co-fiche [data-cf-action="retirer"]').count(), 1, 'la fiche porte « Retirer »');
  await nav.aller(page, 'mu-flux'); await attendre(page, 300);
  const section = page.locator('#mu-flux details[data-ch-section="commandes"]');
  if (!(await section.evaluate(d => d.open))) await section.locator('summary').click();
  assert.ok((await page.locator('#mu-flux [data-ch-exclure] option').allTextContents()).length > 1, '« Chemins » : « Retirer une commande du programme »');
  // La vue « Étapes » : le tableau d'avant, sans son « ? » ; « Trier par » ne vaut que pour la liste.
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  await vue('etapes').click(); await attendre(page, 400);
  assert.equal(await vue('etapes').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#at-etapes .qf-table tbody tr[data-classe]').count() > 5, true, 'une ligne par commande');
  assert.equal(await page.locator('#at-classes').isVisible(), false, 'la liste se cache');
  assert.equal(await tri.isVisible(), false, '« Trier par » se cache');
  assert.equal(await page.locator('#at-etapes details').count(), 0, 'aucune section à déplier');
  // Le « ? » de la page : un bouton, un panneau à côté ; il dit comment lire le tableau des étapes.
  const aide = page.locator('#page-aide-btn');
  assert.equal(await aide.getAttribute('aria-pressed'), 'false');
  await aide.click(); await attendre(page, 200);
  assert.equal(await aide.getAttribute('aria-pressed'), 'true');
  const panneau = page.locator('#page-aide');
  assert.equal(await panneau.isVisible(), true);
  assert.match(L.net(await panneau.innerText()), /Ce tableau se calcule à partir des chemins/, 'l’ancien « ? » du tableau des étapes');
  const cote = await page.evaluate(() => { const p = document.getElementById('page-aide').getBoundingClientRect(), v = document.getElementById('view-ateliers').getBoundingClientRect(); return p.left >= v.right - 1 && v.width > 500; });
  assert.equal(cote, true, 'à côté de la page, qui reste visible (règle 7)');
  await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), false, 'Échap le ferme, depuis le « ? »');
  await aide.press('Enter'); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), true, 'au clavier, il se rouvre');
  await panneau.locator('#page-aide-fermer').focus(); await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), false, 'Échap le ferme, depuis le panneau');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'page-aide-btn', 'le clavier revient au « ? »');
  await vue('liste').click(); await attendre(page, 300);
  assert.equal(await page.locator('#at-etapes .qf').count(), 0, 'sous « Liste », les étapes ne se dessinent pas');
  void theme;
}

/** 3. Le résultat d'une journée : celui de la base, à l'octet près. */
async function resultat(page, unite) {
  const r = await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat));
  assert.equal(empreinte(JSON.parse(r)), BASE_80B61D5[unite], unite + ' : le résultat de la journée est celui de 80b61d5');
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    for (const theme of ['clair', 'sombre']) {
      const { page, erreurs, site } = await ouvrir(browser, 'fictive', theme);
      await resultat(page, 'fictive');
      await budget(page, theme, 'fictive');
      await commandes(page, theme);
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    {
      const { page, erreurs, site } = await ouvrir(browser, 'grande', 'clair');
      await resultat(page, 'grande');
      await budget(page, 'clair', 'grande');
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    console.log('six-pages-charte-browser : ok');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e); process.exit(1); });
