/* Évolution 54 (c) — une commande jamais finie se voit : « Période », la Synthèse et « Contrôles » le disent, avec les mêmes
 * nombres, dans les deux thèmes, à 1 366 × 768.
 *
 * L'unité de tests/jamais-finies-fictif.cjs : le robot fictif, présent 30 min, heures sup plafonnées à 10 min, coupe la
 * commande EST · Économie ; ses deux vols (ES307, ES309) ne partent jamais chargés ; le handling, qui charge dans l'ordre
 * des départs, les attend. Trois jours de vols datés.
 *   — la Synthèse : « Vols chargés à l'heure » dit « 2 sur 4 », puis « 2 vols jamais chargés », à la couleur du retard ;
 *   — « Contrôles » : un point « Bloquant » (évolution 55 d ; « À corriger » à l'évolution 54 c), « Robot ne finit jamais EST · Économie (2 vols). » ; son « ? » dit quoi
 *     faire et cite le handling qui attend ; son bouton ouvre la fiche du robot ; ni le handling ni le poste du robot n'ont
 *     de second point ;
 *   — « Période » : le quatrième chiffre, « Commandes », dit « 0 en retard » et « 1 jamais finie, sur 1 jour », sans
 *     cinquième chiffre ; un losange autour du jour sur la courbe, son mot dans la légende ; « Jour par jour » : la ligne du
 *     jour dit « 1 jamais finie », avec sa marque ; « Avec des retards » la garde ;
 *   — la marque : la même forme et la couleur du retard partout ; les budgets de la règle 8 tiennent.
 * Puis l'unité fictive d'avant, sans ce cas : rien de plus qu'avant (aucun « jamais », ni chiffre, ni marque, ni point).
 * Vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const W = require('./periode-vues-page.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const JF = require('./jamais-finies-fictif.cjs');
const { nav, LC, net } = W;

/** Une page sur l'unité donnée, ses vols datés, dans un thème. */
async function ouvrir(browser, sauvegarde, csv, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await F.charger(page, nav, W.URL_V1, { sauvegarde, csv, pageId: 'j-chiffres' });
  if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; localStorage.setItem('ory-ui-theme', 'sombre'); });
  await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.problemes);
  await page.waitForTimeout(500);
  return { ctx, page, erreurs, site };
}

/** La couleur d'un jeton, et la forme d'une marque (sa bordure, son fond, sa rotation). */
const jeton = (page, v) => page.evaluate(v => { const s = document.createElement('span'); s.style.color = 'var(' + v + ')'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; }, v);
const forme = (page, sel, avant = false) => page.$$eval(sel, (l, avant) => l.filter(e => e.getClientRects().length).map(e => {
  const c = getComputedStyle(e, avant ? '::before' : null);
  return { bord: c.borderTopColor, epaisseur: c.borderTopWidth, fond: c.backgroundColor, tourne: c.transform !== 'none' };
}), avant);

/** Les constats de « Contrôles », niveau par niveau. */
const constats = page => page.$$eval('#mu-pas .ct-niveau', ns => ns.map(n => [n.dataset.ctNiveau, [...n.querySelectorAll('.ct-point .ct-constat b')].map(b => b.textContent.replace(/[\u00a0\u202f]/g, ' '))]));

(async () => {
  const browser = await W.lancer(), bilan = [];
  try {
    for (const theme of ['clair', 'sombre']) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, JF.sauvegarde(), JF.csv(3, '2031-03-03'), theme);
      try {
        const T = theme + ' — ', retard = await jeton(page, '--ds-retard');
        assert.equal(await page.evaluate(() => Sim.ateliers.resultat.indicateurs.pasFinies), 1, T + 'le calcul : une commande jamais finie');

        /* ---- la Synthèse ---- */
        const vols = page.locator('#bilan-journee [data-chiffre="vols"]');
        assert.deepEqual([await vols.getAttribute('data-ton'), net(await vols.locator('.sy-chiffre-v').innerText()), net(await vols.locator('.sy-chiffre-p').innerText())],
          ['retard', '2 sur 4', '2 vols jamais chargés'], T + 'Synthèse : « Vols chargés à l’heure »');
        const ms = await LC.mesurer(page, 'j-chiffres');
        assert.deepEqual(ms.ecart, {}, LC.dire(T + 'Synthèse', ms));
        bilan.push(T + 'Synthèse au budget : ' + JSON.stringify(ms.mesures));

        /* ---- « Contrôles » ---- */
        await nav.aller(page, 'mu-pas'); await page.waitForTimeout(400);
        const c = await constats(page), tous = c.flatMap(([, l]) => l);
        assert.deepEqual(c.find(([n]) => n === 'bloquant')[1].filter(t => /jamais/.test(t)), ['Robot ne finit jamais EST · Économie (2 vols).'], T + 'Contrôles : le point, bloquant');
        assert.deepEqual(tous.filter(t => /EST · Économie|ES307|Quais|jamais/.test(t)), ['Robot ne finit jamais EST · Économie (2 vols).'], T + 'Contrôles : un seul point — ' + JSON.stringify(c));
        const point = page.locator('#mu-pas [data-ct-niveau="bloquant"] .ct-point', { hasText: 'Robot ne finit jamais' });
        await point.locator('[data-ct-aide]').click(); await page.waitForTimeout(250);
        const panneau = net(await page.locator('#ct-panneau').innerText()).replace(/[\u00a0\u202f]/g, ' ');
        for (const mot of ['Ajoutez du monde', 'confiez-la à une autre équipe', 'vérifiez son débit', 'Attendue aussi : Quais attend toujours le vol ES307'])
          assert.ok(panneau.includes(mot), T + 'Contrôles, le « ? » dit : ' + mot + ' — ' + panneau.slice(0, 400));
        assert.equal(/ne sont pas chargés|n’est pas chargé/.test(panneau), false, T + 'les mots du calcul, avec « jamais »');
        const mp = await LC.mesurer(page, 'mu-pas');
        assert.deepEqual(mp.ecart, {}, LC.dire(T + 'Contrôles, le « ? » ouvert', mp));
        await page.locator('#ct-panneau [data-ct-fermer]').click();
        await page.waitForTimeout(200);
        const mc = await LC.mesurer(page, 'mu-pas');
        assert.deepEqual(mc.ecart, {}, LC.dire(T + 'Contrôles', mc));
        bilan.push(T + 'Contrôles au budget : ' + JSON.stringify(mc.mesures) + ' ; le « ? » ouvert : ' + JSON.stringify(mp.mesures));
        const bouton = point.locator('[data-ct-aller]');
        assert.equal(net(await bouton.innerText()), 'Régler dans Services et équipes →', T + 'Contrôles : son bouton');
        await bouton.click(); await page.waitForTimeout(400);
        assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, Sim.unite.choisi, Sim.unite.equipeOuverte]), ['mu-services', 'prepa', JF.EQUIPE], T + 'le bouton ouvre la fiche du robot');

        /* ---- « Période » ---- */
        await nav.aller(page, 'j-periode'); await W.simuler(page);
        assert.equal(await page.locator('#pv-periode .pv-chiffre').count(), 4, T + 'Période : quatre chiffres, pas un cinquième');
        const quatre = page.locator('#pv-periode .pv-chiffre[data-chiffre="retards"]');
        assert.deepEqual([net(await quatre.locator('.pv-ch-nom').innerText()), net(await quatre.locator('.pv-ch-nombre').innerText()), net(await quatre.locator('.pv-ch-unite').innerText()),
          net(await quatre.locator('.pv-ch-jamais').innerText())], ['Commandes', '0', 'en retard', '1 jamais finie, sur 1 jour'], T + 'Période : le quatrième chiffre dit les deux');
        assert.equal(await page.locator('#pv-periode .pvg-jamais').count(), 1, T + 'Période : un losange sur la courbe');
        assert.ok(net(await page.locator('#pv-periode .pvg-legende').first().innerText()).includes('des commandes jamais finies'), T + 'Période : la légende le dit');
        await W.budget(page, T, 'Période, vue d’ensemble', bilan);
        const marques = [...await forme(page, '#pv-periode .pv-ch-jamais .pv-marque'), ...await forme(page, '#pv-periode .pvg-l-jamais', true)];
        await W.vue(page, 'jours');
        const ligne = page.locator('#pv-periode tr[data-pv-jour="2031-03-03"]');
        assert.deepEqual([await ligne.getAttribute('data-etat'), net(await ligne.locator('td[data-col="commandes"]').innerText())], ['jamais-finies', '1 jamais finie'], T + 'Jour par jour : la ligne du jour');
        marques.push(...await forme(page, '#pv-periode td[data-col="commandes"] .pv-m-jamais-finies'));
        assert.equal(marques.length, 3, T + 'la marque : le chiffre, la légende, « Jour par jour »');
        for (const m of marques) assert.deepEqual(m, { bord: retard, epaisseur: '2px', fond: 'rgba(0, 0, 0, 0)', tourne: true }, T + 'la même forme, la couleur du retard : ' + JSON.stringify(marques));
        const svg = await page.evaluate(() => getComputedStyle(document.querySelector('#pv-periode .pvg-jamais') || document.body).stroke);
        await W.vue(page, 'ensemble');
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#pv-periode .pvg-jamais')).stroke), retard, T + 'le losange de la courbe : la couleur du retard (' + svg + ')');
        await W.vue(page, 'jours');
        await page.locator('#pv-montrer').selectOption('retards'); await page.waitForTimeout(250);
        assert.deepEqual(await page.$$eval('#pv-periode tr[data-pv-jour]', l => l.map(t => t.dataset.pvJour)), ['2031-03-03'], T + '« Avec des retards » garde le jour');
        await page.locator('#pv-montrer').selectOption('tous'); await page.waitForTimeout(250);
        await W.budget(page, T, 'Période, jour par jour', bilan);

        assert.deepEqual(erreurs, [], T + 'aucune erreur de la page');
      } finally { site.effacer(); await ctx.close(); }
    }

    /* ---- l'unité fictive d'avant : rien de plus ---- */
    const { ctx, page, erreurs, site } = await ouvrir(browser, F.sauvegardeFictive(), F.volsDatesCsv(3, '2031-03-03'), 'clair');
    try {
      assert.equal(await page.evaluate(() => Sim.ateliers.resultat.indicateurs.pasFinies || 0), 0);
      assert.equal(/jamais/.test(await page.locator('#bilan-journee .sy-chiffres').innerText()), false, 'sans : la Synthèse ne dit rien de plus');
      await nav.aller(page, 'mu-pas'); await page.waitForTimeout(400);
      assert.equal((await constats(page)).flatMap(([, l]) => l).some(t => /jamais/.test(t)), false, 'sans : aucun point de plus');
      await nav.aller(page, 'j-periode'); await W.simuler(page);
      const quatre = page.locator('#pv-periode .pv-chiffre[data-chiffre="retards"]');
      assert.match(net(await quatre.locator('.pv-ch-nom').innerText()), /^Commandes en retard$/, 'sans : le quatrième chiffre d’avant');
      assert.equal(await page.locator('#pv-periode .pv-ch-jamais, #pv-periode .pvg-jamais, #pv-periode .pvg-l-jamais, #pv-periode .pv-m-jamais-finies').count(), 0, 'sans : aucune marque');
      assert.equal(/jamais/.test(await page.locator('#pv-periode').innerText()), false, 'sans : aucun « jamais » dans « Période »');
      await W.vue(page, 'jours');
      assert.equal(/jamais/.test(await page.locator('#pv-periode').innerText()), false, 'sans : « Jour par jour » non plus');
      assert.deepEqual(erreurs, [], 'sans : aucune erreur de la page');
    } finally { site.effacer(); await ctx.close(); }

    console.log('OK une commande jamais finie se voit (évolution 54 c) : la Synthèse (2 vols jamais chargés), « Contrôles » (un point bloquant, la fiche du robot) et « Période » (1 jamais finie, sur 1 jour ; la courbe, « Jour par jour »), dans les deux thèmes ; sans ce cas, rien de plus. Les budgets :\n  ' + bilan.join('\n  '));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
