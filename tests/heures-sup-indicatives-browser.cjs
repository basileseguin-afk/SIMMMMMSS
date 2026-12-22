/* Évolution 54 (d) — les heures sup sont « indicatives » : la Synthèse, « Période » et « Comparer », dans les deux thèmes.
 *
 * Sur l'unité fictive de « Période » (tests/periode-vues-fictif.cjs, ses heures sup permises), un programme daté de sept
 * jours, à 1 366 × 768 :
 *   — la Synthèse, d'abord (avant toute période simulée, qu'un réglage changé dirait « À relancer ») : l'équipe du
 *     montage dépasse son horaire (des heures sup ce jour-là) : « indicatif » suit le total ;
 *   — « Comparer », deux essais retenus : l'intitulé de la ligne des heures sup le porte, aucune case de valeur ;
 *   — « Période », la période simulée : le chiffre « Heures sup » a « indicatif » à côté ; les en-têtes « Heures sup » de
 *     « Par service » et de « Jour par jour » le portent, aucune case.
 * Partout : l'encre secondaire (`--ds-texte-3`), graisse normale, ni la couleur d'un état ni celle d'une alerte ; le « ? »
 * de la page dit pourquoi, avec les mêmes deux phrases ; le budget de la règle 8 tient. Vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const W = require('./periode-vues-page.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { nav, LC } = W;

const POURQUOI = 'Les heures sup sont indicatives : elles montrent une équipe trop chargée pour sa présence. Elles ne montrent ni les absences ni les imprévus.';

/** Chaque « indicatif » visible sous `sel` : son texte, et s'il a l'encre secondaire, en graisse normale, sans couleur d'état. */
const leMot = (page, sel) => page.$$eval(sel, l => {
  const jeton = v => { const s = document.createElement('span'); s.style.color = 'var(' + v + ')'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
  const secondaire = jeton('--ds-texte-3'), etats = ['--ds-attente-texte', '--ds-retard-texte', '--ds-ok-texte', '--ds-accent'].map(jeton);
  return l.filter(e => e.getClientRects().length).map(e => { const c = getComputedStyle(e);
    return { texte: e.textContent, secondaire: c.color === secondaire && !etats.includes(c.color), graisse: c.fontWeight, taille: parseFloat(c.fontSize) }; });
});
const attendu = { texte: 'indicatif', secondaire: true, graisse: '400', taille: 13 };

(async () => {
  const browser = await W.lancer(), bilan = [];
  try {
    for (const theme of ['clair', 'sombre']) {
      const { ctx, page, erreurs, site } = await W.ouvrir(browser, 'fictive', 7, theme);
      try {
        const T = theme + ' — ';
        /* ---- la Synthèse : le montage dépasse son horaire ---- */
        await nav.aller(page, 'j-chiffres');
        await F.faireDepasser(page, 20);
        await page.waitForTimeout(400);
        const v = await page.locator('#bilan-journee [data-chiffre="heures-sup"] .sy-chiffre-v').innerText();
        assert.match(v.replace(/\s+/g, ' '), /^\d.* indicatif$/, T + 'Synthèse : le total, puis le mot (« ' + v + ' »)');
        assert.deepEqual(await leMot(page, '#bilan-journee .sy-indicatif'), [attendu], T + 'Synthèse : le mot');
        const ms = await LC.mesurer(page, 'j-chiffres');
        assert.deepEqual(ms.ecart, {}, LC.dire(T + 'Synthèse', ms));
        bilan.push(T + 'Synthèse au budget : ' + JSON.stringify(ms.mesures));
        await page.locator('#bilan-journee [data-sy="aide-chiffres"]').click();
        await page.waitForTimeout(200);
        assert.ok((await page.locator('#bilan-journee .sy-panneau').innerText()).replace(/\s+/g, ' ').includes(POURQUOI), T + 'le « ? » des chiffres de la Synthèse dit pourquoi');

        /* ---- « Comparer » : deux essais retenus ---- */
        await nav.aller(page, 'j-comparer');
        await page.locator('#snap-a').click(); await page.waitForTimeout(200);
        await page.locator('#snap-b').click(); await page.waitForTimeout(300);
        const rangee = page.locator('#compare tbody tr').filter({ hasText: 'Heures sup (personnes × heures)' });
        assert.equal(await rangee.count(), 1);
        assert.deepEqual(await leMot(page, '#compare .cmp-indicatif'), [attendu], T + 'Comparer : le mot, une fois');
        assert.equal(await rangee.locator('td:first-child .cmp-indicatif').count(), 1, T + 'Comparer : dans la case de l’intitulé');
        assert.equal(await rangee.locator('td:not(:first-child) .cmp-indicatif').count(), 0, T + 'Comparer : aucune case de valeur');
        const mc = await LC.mesurer(page, 'j-comparer');
        assert.deepEqual(mc.ecart, {}, LC.dire(T + 'Comparer', mc));
        bilan.push(T + 'Comparer au budget : ' + JSON.stringify(mc.mesures));
        assert.ok((await page.evaluate(() => document.querySelector('.panneau-compare').textContent)).replace(/\s+/g, ' ').includes(POURQUOI), T + 'le « ? » de « Comparer » dit pourquoi');

        /* ---- « Période » ---- */
        await nav.aller(page, 'j-periode');
        await W.simuler(page);
        assert.deepEqual(await leMot(page, '#pv-periode [data-chiffre="heures-sup"] .pv-indicatif'), [attendu], T + 'Période : le chiffre des heures sup');
        assert.deepEqual(await leMot(page, '#pv-periode .pv-chiffre:not([data-chiffre="heures-sup"]) .pv-indicatif'), [], T + 'Période : aucun autre chiffre');
        await W.budget(page, T, 'Période, vue d’ensemble', bilan);
        for (const v of ['services', 'jours']) {
          await W.vue(page, v);
          const m = await leMot(page, '#pv-periode .pv-indicatif');
          assert.deepEqual(m, [attendu], T + 'Période, ' + v + ' : l’en-tête seul — ' + JSON.stringify(m));
          assert.equal(await page.locator('#pv-periode th .pv-indicatif').count(), 1, T + v + ' : dans l’en-tête');
          await W.budget(page, T, 'Période, ' + v, bilan);
        }
        await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click();
        await page.waitForSelector('#pv-panneau .pv-p-bloc');
        assert.ok((await page.locator('#pv-panneau').innerText()).replace(/\s+/g, ' ').includes(POURQUOI), T + 'le « ? » de « Période » dit pourquoi');

        assert.deepEqual(erreurs, [], T + 'aucune erreur de la page');
      } finally { site.effacer(); await ctx.close(); }
    }
    console.log('OK les heures sup indicatives (évolution 54 d) : la Synthèse, « Période » et « Comparer », dans les deux thèmes ; le mot à l’encre secondaire, le « ? » dit pourquoi ; les budgets :\n  ' + bilan.join('\n  '));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
