'use strict';
/* Évolution 44 (a) — la barre « Journée de vols » quitte la page « Période ».
 *
 * Sur l'unité fictive (thème clair) puis sur la grande unité fictive (thème sombre), un programme daté fictif d'un mois
 * (tests/periode-vues-fictif.cjs), à 1 366 × 768 :
 *   1. « Période » ne porte pas la barre, ni avant ni après la simulation : elle n'y est pas visible et n'y prend aucune
 *      place ; l'en-tête de la page dit l'état de la période (« Simulée : … ») ;
 *   2. chaque autre page qui porte la barre (`OrlyOnglets.pagesDuJour()`) la montre ;
 *   3. le jour choisi reste choisi : choisi sur la Synthèse, gardé en passant par « Période », retrouvé dans la barre ;
 *   4. les liens de « Période » vers une journée y mènent, la barre montrant ce jour : un jour du calendrier, « Ouvrir la
 *      journée → » des jours à regarder, « Ouvrir → » de « Jour par jour », « Ouvrir sa journée de vols → » du détail
 *      d'un jour ; avec une mesure de « Par service » qui a sa page (« Pic au travail »), « Ouvrir sa journée dans le
 *      Planning → ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { nav, lancer, ouvrir, simuler, vue } = require('./periode-vues-page.cjs');

/** La barre telle que la page la montre : visible ou non, sa place, le jour choisi. */
const BARRE = () => {
  const b = document.getElementById('periode-bandeau'), s = document.getElementById('periode-jour'), r = b.getBoundingClientRect();
  return { visible: b.getClientRects().length > 0 && r.height > 0, hauteur: Math.round(r.height), jour: s ? s.value : null,
    page: document.body.dataset.sous, choisi: Sim.jourVols };
};

/** Sur « Période » : aucune barre, aucune place prise. */
async function sansBarre(page, U) {
  const b = await page.evaluate(BARRE);
  assert.deepEqual([b.page, b.visible, b.hauteur], ['j-periode', false, 0], U + '« Période » ne porte pas la barre : ' + JSON.stringify(b));
}
/** Sur une page qui la porte : la barre visible, montrant le jour attendu. */
async function avecBarre(page, U, id, jour) {
  const b = await page.evaluate(BARRE);
  assert.ok(b.page === id && b.visible && b.hauteur > 0, U + id + ' : la barre est là : ' + JSON.stringify(b));
  if (jour) assert.deepEqual([b.jour, b.choisi], [jour, jour], U + id + ' : la barre montre le jour ' + jour);
}

/** Un lien de « Période » : il mène à `id`, la barre montrant `jour`. */
async function lien(page, U, quoi, cliquer, id, jour) {
  await nav.aller(page, 'j-periode'); await sansBarre(page, U + quoi + ', avant : ');
  await cliquer(); await page.waitForTimeout(250);
  await avecBarre(page, U + quoi + ' : ', id, jour);
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const [unite, theme] of [['fictive', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', ' + theme + ' : ';
      try {
        // 1. Avant puis après la simulation : pas de barre ; l'en-tête dit l'état.
        await sansBarre(page, U + 'avant la simulation : ');
        await simuler(page);
        await sansBarre(page, U + 'après la simulation : ');
        assert.match(await page.locator('#pv-periode .pv-etat').innerText(), /^Simulée : \d+ jours? complets?/, U + 'l’en-tête dit l’état de la période');
        // 2. Les autres pages qui portent la barre la montrent ; « Période » n'en est pas.
        const avec = await page.evaluate(() => OrlyOnglets.pagesDuJour());
        assert.ok(!avec.includes('j-periode') && avec.length >= 10, U + 'les pages de la barre : ' + avec.join(' '));
        for (const id of avec) { await nav.aller(page, id); await avecBarre(page, U, id); }
        bilan.push(U + 'pas de barre sur « Période » (avant, après la simulation) ; la barre sur ' + avec.length + ' pages');
        // 3. Le jour choisi sur la Synthèse reste choisi en passant par « Période ».
        const jours = await page.evaluate(() => Sim.periode.resultat.bilan.joursTravail.filter(w => w.complet).map(w => w.date));
        const choisi = jours[2];
        await nav.aller(page, 'j-chiffres');
        await page.locator('#periode-jour').selectOption(choisi); await page.waitForTimeout(250);
        await avecBarre(page, U + 'choisi : ', 'j-chiffres', choisi);
        await nav.aller(page, 'j-periode'); await sansBarre(page, U + 'jour choisi : ');
        for (const id of ['j-chiffres', 'j-plan', 'at-planning']) { await nav.aller(page, id); await avecBarre(page, U + 'jour gardé : ', id, choisi); }
        bilan.push(U + 'le jour choisi (' + choisi + ') gardé en passant par « Période »');
        // 4. Les liens vers une journée.
        const [a, b, c, d] = jours.slice(4, 8);
        await lien(page, U, 'un jour du calendrier', () => page.locator(`#pv-periode .pvm-lien[data-date="${a}"]`).click(), 'j-chiffres', a);
        await nav.aller(page, 'j-periode');
        const regarder = page.locator('#pv-periode .pv-r-ouvrir').first(), aRegarder = await regarder.getAttribute('data-date');
        await lien(page, U, '« Ouvrir la journée → »', () => regarder.click(), 'j-chiffres', aRegarder);
        await lien(page, U, '« Ouvrir → »', async () => { await vue(page, 'jours'); await page.locator(`#pv-periode tr[data-pv-jour="${b}"] [data-pv="journee"]`).click(); }, 'j-chiffres', b);
        await lien(page, U, '« Ouvrir sa journée de vols → »', async () => {
          await vue(page, 'jours'); await page.locator(`#pv-periode tr[data-pv-jour="${c}"] th`).click(); await page.waitForTimeout(200);
          const o = page.locator('#pv-panneau [data-pv="ouvrir"]');
          assert.equal(await o.innerText(), 'Ouvrir sa journée de vols →', U + 'le bouton du détail');
          await o.click();
        }, 'j-chiffres', c);
        await lien(page, U, '« Ouvrir sa journée dans le Planning → »', async () => {
          await vue(page, 'services'); await page.locator('#periode-mesure').selectOption('picAuTravail'); await page.waitForTimeout(150);
          await vue(page, 'jours'); await page.locator(`#pv-periode tr[data-pv-jour="${d}"] th`).click(); await page.waitForTimeout(200);
          const o = page.locator('#pv-panneau [data-pv="ouvrir"]');
          assert.equal(await o.innerText(), 'Ouvrir sa journée dans le Planning →', U + 'le bouton du détail, mesure « Pic au travail »');
          await o.click();
        }, 'at-planning', d);
        // Le jour reste celui du dernier lien en revenant à la Synthèse.
        await nav.aller(page, 'j-periode'); await nav.aller(page, 'j-chiffres'); await avecBarre(page, U + 'après les liens : ', 'j-chiffres', d);
        bilan.push(U + 'cinq liens vers une journée (calendrier, jours à regarder, « Ouvrir → », détail d’un jour, mesure du Planning), la barre montrant le jour');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-barre-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
