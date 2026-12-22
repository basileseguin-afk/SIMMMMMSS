/* Évolution 55 (j) — un refus reste affiché (refus.js).
 *
 * Constat : une notification de refus partait seule après dix secondes, comme une confirmation, ou quand trois autres la
 * poussaient. Sur l'unité fictive (tests/plan-rejoue-fictif.cjs), à 1 366 × 768, le champ « Repas prêts combien de
 * minutes avant le départ ? » de « Réglages » (de 10 à 720) :
 *   1. 5 est refusé : la notification de refus reste au-delà de dix secondes ; une confirmation, elle, part seule ;
 *   2. trois autres notifications ne la poussent pas ;
 *   3. une saisie acceptée ailleurs (une pause, dans « Pauses et présence ») ne l'efface pas ;
 *   4. 3, refusé au même endroit : son refus remplace le premier (un seul à l'écran) ;
 *   5. 60, accepté au même endroit : le refus s'efface ;
 *   6. × et Échap la ferment ;
 *   7. un refus sans champ : le message suivant de sa source (sa clé) le remplace, comme avant.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
/** Plus que la durée d'un refus d'avant (10 s, notifications.js). */
const PLUS_QUE_DIX_SECONDES = 11000;
const REFUS_DELAI = 'Refusé : de 10 à 720 minutes avant le départ.';

/** Les notifications à l'écran (pas celles qui s'effacent), dans l'ordre. */
const notifs = page => page.evaluate(() => [...document.querySelectorAll('#notifs .notif:not(.sort)')].map(n => ({
  texte: n.querySelector('.notif-texte').textContent.replace(/\u00a0/g, ' '), refus: n.classList.contains('retard'), cle: n.dataset.cle || '' })));
const refus = async page => (await notifs(page)).filter(n => n.refus);

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { csv: F.volsDatesCsv(1, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.reglages);
    const horaires = async () => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="horaires"]').click(); await attendre(page); };
    const delai = async v => { await horaires(); await page.locator('#loadDelay').fill(String(v)); await page.locator('#loadDelay').press('Tab'); await attendre(page, 500); };
    await page.evaluate(() => { for (const n of document.querySelectorAll('#notifs .notif')) n.remove(); });

    // 1. Le refus reste ; une confirmation part seule.
    await delai(5);
    assert.deepEqual((await refus(page)).map(n => n.texte), [REFUS_DELAI], 'le refus se dit');
    await page.evaluate(() => Sim.reglages.changer(() => { Sim.reglages.etat.rendement = Math.round((Sim.reglages.etat.rendement - 0.05) * 100) / 100; }, 'Rendement changé (essai).'));
    await attendre(page, 200);
    assert.ok((await notifs(page)).some(n => n.texte === 'Rendement changé (essai).' && !n.refus), 'une confirmation se dit');
    await page.mouse.move(10, 10); await attendre(page, PLUS_QUE_DIX_SECONDES);
    assert.equal((await notifs(page)).some(n => n.texte === 'Rendement changé (essai).'), false, 'la confirmation est partie seule');
    assert.deepEqual((await refus(page)).map(n => n.texte), [REFUS_DELAI], 'le refus reste au-delà de dix secondes');
    await horaires(); assert.equal(await page.locator('#loadDelay').inputValue(), '45', 'la valeur d’avant reste');

    // 2. Trois autres notifications ne le poussent pas.
    await page.evaluate(() => { for (const c of ['a', 'b', 'c', 'd']) OrlyNotif.notifier('Message ' + c + '.', { cle: 'essai-' + c }); }); await attendre(page, 200);
    const n2 = await notifs(page);
    assert.deepEqual(n2.filter(n => !n.refus).map(n => n.texte), ['Message b.', 'Message c.', 'Message d.'], 'trois au plus, comme avant');
    assert.deepEqual(n2.filter(n => n.refus).map(n => n.texte), [REFUS_DELAI], 'le refus reste, sous elles');
    assert.equal(n2[n2.length - 1].texte, REFUS_DELAI, 'le refus est le dernier, au coin');

    // 3. Une saisie acceptée ailleurs ne l'efface pas.
    await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="pauses"]').click(); await attendre(page);
    const s = page.locator('#view-reglages input[data-rg-champ="seuil-apres"][data-index="0"]');
    await s.fill('185'); await s.press('Tab'); await attendre(page, 700);
    assert.equal(await page.evaluate(() => Sim.reglages.etat.regime.seuils[0].apres), 185, 'la pause est acceptée');
    assert.deepEqual((await refus(page)).map(n => n.texte), [REFUS_DELAI], 'le refus reste');

    // 4. Refusé au même endroit : un seul refus, le nouveau.
    await delai(3);
    assert.equal((await refus(page)).length, 1, 'un seul refus à l’écran');
    assert.equal(await page.locator('#loadDelay').inputValue(), '45');

    // 5. Accepté au même endroit : le refus s'efface.
    await delai(60);
    assert.equal(await page.locator('#loadDelay').inputValue(), '60', 'la saisie est acceptée');
    assert.deepEqual(await refus(page), [], 'le refus s’efface');

    // 6. × et Échap le ferment.
    await delai(5);
    assert.equal((await refus(page)).length, 1);
    await page.locator('#notifs .notif.retard .notif-fermer').click(); await attendre(page);
    assert.deepEqual(await refus(page), [], '× le ferme');
    await delai(5);
    await page.locator('#notifs .notif.retard .notif-fermer').focus(); await page.keyboard.press('Escape'); await attendre(page);
    assert.deepEqual(await refus(page), [], 'Échap le ferme');

    // 7. Un refus sans champ : le message suivant de sa source le remplace.
    await page.evaluate(() => { document.activeElement.blur(); OrlyNotif.notifier('Refusé : essai sans champ.', { cle: 'essai-source' }); }); await attendre(page, 200);
    assert.deepEqual((await refus(page)).map(n => n.texte), ['Refusé : essai sans champ.']);
    await page.evaluate(() => OrlyNotif.notifier('Message d’une autre source.', { cle: 'essai-autre' })); await attendre(page, 200);
    assert.equal((await refus(page)).length, 1, 'une autre source ne le remplace pas');
    await page.evaluate(() => OrlyNotif.notifier('Essai accepté.', { cle: 'essai-source' })); await attendre(page, 400);
    assert.deepEqual(await refus(page), [], 'le message suivant de sa source le remplace');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK refus (évolution 55 j) : un refus reste au-delà de dix secondes et sous trois autres notifications ; une saisie acceptée au même endroit l’efface, ailleurs non ; × et Échap le ferment ; une confirmation part seule');
  } finally {
    if (site) await site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
