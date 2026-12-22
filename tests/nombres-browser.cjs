/* Évolution 55 (i) — un nombre tapé est le nombre enregistré (nombres.js), test 7 du prompt.
 *
 * Constat : dans Chrome en anglais, un champ numérique ôtait la virgule sans rien dire (« 0,2 » donnait 2, « 1 000,5 »
 * 10 005) ; des lettres tapées vidaient le champ ; dans un champ en heures, ↑ puis ↓ sur un temps par vol de 71,5 min
 * écrivaient 71,52 min.
 *
 * Chrome en anglais, puis en français (la langue du navigateur), sur l'unité fictive (tests/plan-rejoue-fictif.cjs), à
 * 1 366 × 768 ; trois champs :
 *   1. un champ de « Réglages » (« Retours des vols à la plonge », le sale de la veille, en unités) ;
 *   2. un champ d'une fiche (la fiche de la commande NORD · Business, le temps par vol de NORD à l'armement, en heures) ;
 *   3. un champ d'un tableau (« Services et équipes » › Montage › « Temps par vol », les Business, en heures).
 * Pour chacun, tapé puis collé (le presse-papiers du navigateur, Ctrl+V) : « 0,2 » et « 0.2 » donnent 0,2 ; « 1 000,5 »
 * donne 1 000,5 ; « abc » est refusé sous le champ, la valeur d'avant reste, rien ne s'enregistre.
 *   4. Le tableau, sur 71,5 min : ↑ puis ↓ rendent 71,5 min ; ↑ écrit 131,5 min ; Maj+↑ 671,5 min ; la petite flèche du
 *      champ, une heure juste aussi ; ↓ s'arrête à la borne (0). Un champ de « Réglages » à pas de 5 (« Pauses et
 *      présence ») : ↑ fait +5, comme avant. La molette : tests/molette-browser.cjs.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const CSV = F.volsDatesCsv(1, '2031-03-03');

/** Les trois champs : où aller, le champ, et la valeur gardée (`lire`, dans la page) ; `heures` : saisi en heures, gardé en minutes. */
const CHAMPS = [
  { nom: 'Réglages › Retours des vols à la plonge', heures: false,
    aller: async page => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="retours"]').click(); await attendre(page); },
    sel: '#view-reglages input[data-at-champ="mat-sale"]',
    lire: () => Sim.ateliers.state.materiel.saleInitial },
  { nom: 'Fiche de la commande NORD · Business', heures: true,
    aller: async page => {
      await nav.aller(page, 'mu-commandes'); await attendre(page);
      if (await page.locator('#mu-commandes [data-co-vue="liste"][aria-pressed="false"]').count()) { await page.locator('#mu-commandes [data-co-vue="liste"]').click(); await attendre(page); }
      if (!(await page.locator('#mu-commandes .cf[data-cf="NORD/BC"]').count())) { await page.locator('#mu-commandes tr[data-co-commande="NORD/BC"] td').last().click(); await attendre(page); }
    },
    sel: '#mu-commandes .co-fiche input[data-rg-champ="recap-cie"][data-service="armement"][data-cie="NORD"]',
    // Égal à celui de toutes les compagnies, il le suit : la valeur qui s'applique à NORD.
    lire: () => { const m = Sim.ateliers.state.categories.armement[0].minutes || {}; return m.NORD ?? m['*']; } },
  { nom: 'Tableau des temps par vol de Montage', heures: true,
    aller: async page => {
      await nav.aller(page, 'mu-services'); await page.locator('#mu-services [data-mu-choisir="prepa"]').click(); await attendre(page);
      await page.locator('#mu-services [data-se-onglet="temps"]').click(); await attendre(page);
    },
    sel: '#mu-services .mu-fiche table[data-clavier] input[data-rg-champ="heures"][data-cle="*/BC"]',
    lire: () => (Sim.reglages.etat.bareme.prepa || {})['*/BC'] }
];
/** Ce qu'un nombre lu devient dans la donnée : les minutes d'un champ en heures. */
const garde = (c, n) => (c.heures ? Math.round(n * 60 * 100) / 100 : n);

/** Le champ : sa valeur, la donnée, et son message de refus (sous lui). */
const etat = (page, c) => page.evaluate(([s, lire]) => {
  const el = document.querySelector(s), id = el && el.getAttribute('aria-describedby'), m = id && document.getElementById(id);
  return { valeur: el ? el.value : null, donnee: (0, eval)('(' + lire + ')')(), refus: m && m.classList.contains('champ-erreur') ? m.textContent : '' };
}, [c.sel, String(c.lire)]);

/** Écrire `texte` dans le champ, tapé ou collé, par-dessus sa valeur ; puis le quitter (Tab), qui l'enregistre. */
async function saisir(page, c, texte, colle) {
  await c.aller(page);
  await page.locator(c.sel).scrollIntoViewIfNeeded(); await page.locator(c.sel).click();
  await page.keyboard.press('Control+A');
  if (colle) { await page.evaluate(t => navigator.clipboard.writeText(t), texte); await page.keyboard.press('Control+V'); }
  else await page.keyboard.type(texte);
  const pendant = await etat(page, c);
  await page.keyboard.press('Tab'); await attendre(page, 700);
  await c.aller(page);
  return { pendant, apres: await etat(page, c) };
}

async function essayerLaLangue(browser, locale) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', locale });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { csv: CSV, pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok && Sim.reglages);
    assert.equal(await page.evaluate(() => navigator.language), locale, 'la langue du navigateur');

    // 1 à 3. Tapé, puis collé.
    for (const c of CHAMPS) {
      for (const colle of [false, true]) {
        const qui = locale + ', ' + c.nom + (colle ? ', collé' : ', tapé') + ' : ';
        for (const [texte, n] of [['0,2', 0.2], ['1 000,5', 1000.5], ['0.2', 0.2]]) {
          const { pendant, apres } = await saisir(page, c, texte, colle);
          assert.equal(pendant.valeur, String(n), qui + '« ' + texte + ' » se lit ' + n);
          assert.equal(apres.donnee, garde(c, n), qui + '« ' + texte + ' » s’enregistre ' + garde(c, n));
          assert.equal(apres.refus, '', qui + '« ' + texte + ' » n’est pas refusé');
        }
        const avant = await etat(page, c);
        const { pendant, apres } = await saisir(page, c, 'abc', colle);
        assert.match(pendant.refus, colle ? /^« abc » n’est pas un nombre : collez, par exemple 0,2 ou 0\.2\.$/ : /^« c » : tapez un nombre, par exemple 0,2 ou 0\.2\.$/, qui + '« abc » refusé sous le champ');
        assert.equal(pendant.valeur, avant.valeur, qui + '« abc » : la valeur d’avant reste dans le champ');
        assert.equal(apres.donnee, avant.donnee, qui + '« abc » : rien ne s’enregistre');
      }
    }

    // 4. Les flèches : une heure juste dans un champ en heures ; comme avant ailleurs.
    const t = CHAMPS[2], minutes = () => page.evaluate(t.lire);
    const poser71 = async () => { await page.evaluate(() => Sim.reglages.changer(() => { Sim.reglages.etat.bareme.prepa['*/BC'] = 71.5; }, '')); await attendre(page, 700); await t.aller(page); };
    const fleches = async (...touches) => { await page.locator(t.sel).click(); for (const k of touches) await page.keyboard.press(k); await page.keyboard.press('Tab'); await attendre(page, 700); await t.aller(page); return minutes(); };
    await poser71();
    assert.equal(await page.locator(t.sel).inputValue(), '1.192', locale + ' : 71,5 min s’affichent 1,192 h');
    assert.equal(await fleches('ArrowUp', 'ArrowDown'), 71.5, locale + ' : ↑ puis ↓ rendent 71,5 min (et non 71,52)');
    assert.equal(await fleches('ArrowUp'), 131.5, locale + ' : ↑ écrit 131,5 min');
    assert.equal(await fleches('ArrowDown'), 71.5, locale + ' : ↓ ramène 71,5 min');
    assert.equal(await fleches('Shift+ArrowUp'), 671.5, locale + ' : Maj+↑, dix heures justes');
    await poser71();
    // La petite flèche du haut, à droite du champ : une heure juste aussi.
    const b = await page.locator(t.sel).boundingBox();
    await page.locator(t.sel).focus(); await page.mouse.move(b.x + b.width - 10, b.y + b.height / 2 - 6); await attendre(page, 150);
    await page.mouse.down(); await page.mouse.up(); await attendre(page, 700);
    assert.equal(await minutes(), 131.5, locale + ' : la petite flèche écrit 131,5 min');
    await page.evaluate(() => Sim.reglages.changer(() => { Sim.reglages.etat.bareme.prepa['*/BC'] = 30; }, '')); await attendre(page, 700); await t.aller(page);
    assert.equal(await fleches('ArrowDown'), 0, locale + ' : ↓ s’arrête à la borne');
    const r = { aller: async () => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="pauses"]').click(); await attendre(page); },
      sel: '#view-reglages input[data-rg-champ="seuil-apres"][data-index="0"]', lire: () => Sim.reglages.etat.regime.seuils[0].apres };
    await r.aller(); const s0 = await page.evaluate(r.lire);
    await page.locator(r.sel).click(); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Tab'); await attendre(page, 700);
    assert.equal(await page.evaluate(r.lire), s0 + 5, locale + ' : ailleurs, ↑ fait un pas du champ, comme avant');

    assert.equal(await page.evaluate(() => typeof OrlyNombres), 'object', locale + ' : la règle est chargée');
    assert.deepEqual(erreurs, [], locale + ' : aucune erreur de la page');
  } finally {
    if (site) await site.effacer();
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    for (const locale of ['en-US', 'fr-FR']) await essayerLaLangue(browser, locale);
    console.log('OK nombres (évolution 55 i) : en anglais et en français, trois champs, tapé et collé — « 0,2 » et « 0.2 » donnent 0,2, « 1 000,5 » 1 000,5, « abc » refusé sous le champ ; 71,5 min : des heures justes aux flèches');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
