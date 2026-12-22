/* Évolution 55 (f) — des repas du fichier ne disparaissent plus en silence (test 5 du prompt).
 *
 * L'unité fictive : EST n'a coché que l'Économie et l'Équipage, et a retiré ses repas spéciaux (« Retirer du
 * programme ») ; le fichier du jour lui donne aussi 15 repas Business sur deux vols.
 * 1. « Contrôles » a un point « À corriger » pour EST : la compagnie, la classe, ses repas et ses vols ; son bouton mène
 *    à la fiche de la compagnie, dans « Commandes ». Les repas spéciaux, retirés par l'utilisateur, n'ont pas de point.
 * 2. « Retirées du programme » ne range que ce que l'utilisateur a retiré : les repas spéciaux, pas la Business.
 * 3. Un autre geste sur la liste ne fait pas disparaître le point.
 * 4. « C'est voulu » : le point part, et ne revient plus (rechargée) ; la classe se lit alors parmi les retirées.
 * 5. Sans liste des compagnies : aucun point.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 400) => page.waitForTimeout(ms);
const net = s => String(s || '').replace(/\s+/g, ' ').trim();

/** Un jour fictif ; EST a 15 repas Business sur ses vols ES301 et ES305. */
const CSV = F.volsDatesCsv(1, '2031-03-03').split('\n').map(l => (/^2031-03-03,ES30[15],EST,/.test(l) ? l.replace(/^((?:[^,]*,){7})0,/, '$115,') : l)).join('\n');
const pointEst = page => page.locator('#mu-pas .ct-niveau.corriger .ct-point', { hasText: /^EST : / });
const retirees = page => page.evaluate(() => Sim.ateliers.retirees.map(c => c.id).sort());

async function ouvrirControles(page) { await nav.aller(page, 'mu-pas'); await attendre(page, 500); }

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { csv: CSV, pageId: 'mu-pas' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    assert.deepEqual(await page.evaluate(() => Sim.ateliers.state.compagnies.find(c => c.nom === 'EST').classes), ['YC', 'CREW'], 'EST : Économie et Équipage cochées');
    assert.deepEqual(await page.evaluate(() => Sim.ateliers.state.exclues), ['EST/SPML'], 'ses repas spéciaux, retirés par l’utilisateur');

    // 1. Le point, ses nombres, son bouton.
    await ouvrirControles(page);
    const point = pointEst(page);
    assert.equal(await point.count(), 1, 'un point « À corriger » pour EST');
    assert.equal(net(await point.locator('.ct-constat b').innerText()), 'EST : 30 repas Business ne comptent pas (2 vols).');
    assert.equal(await page.locator('#mu-pas .ct-point', { hasText: /repas spéciaux/ }).count(), 0, 'les repas spéciaux retirés : pas de point');
    await point.locator('[data-ct-aide]').click(); await attendre(page, 300);
    const panneau = net(await page.locator('#ct-panneau').innerText());
    assert.ok(panneau.includes('Cette classe n’est pas cochée dans la fiche de la compagnie : cochez-la dans « Commandes », ou dites que c’est voulu.'), panneau);
    await page.locator('#ct-panneau [data-ct-fermer]').click(); await attendre(page, 200);
    await point.getByRole('button', { name: 'Régler dans Commandes →' }).click(); await attendre(page, 500);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-commandes', 'le bouton mène à « Commandes »');
    assert.equal(await page.locator('[data-co-ouvrir="EST"]').getAttribute('aria-pressed'), 'true', 'sur la fiche de la compagnie EST');

    // 2. « Retirées du programme » : ce que l'utilisateur a retiré, pas la Business jamais cochée.
    assert.deepEqual(await retirees(page), ['EST/SPML']);

    // 3. Un autre geste sur la liste (SUD prend la Premium) : le point reste, la Business n'est pas « retirée ».
    await page.evaluate(() => Sim.commandes.a.classe('SUD', 'PC', true)); await attendre(page, 500);
    assert.ok(await page.evaluate(() => Sim.ateliers.state.compagnies.find(c => c.nom === 'SUD').classes.includes('PC')), 'SUD a la Premium');
    assert.deepEqual(await page.evaluate(() => Sim.ateliers.state.exclues), ['EST/SPML'], 'le geste n’écrit pas la Business parmi les retirées');
    await ouvrirControles(page);
    assert.equal(await pointEst(page).count(), 1, 'le point reste');

    // 4. « C'est voulu » : le point part, la Business se lit parmi les retirées ; rechargée, le point ne revient pas.
    await pointEst(page).getByRole('button', { name: 'C’est voulu' }).click(); await attendre(page, 500);
    assert.equal(await pointEst(page).count(), 0, '« C’est voulu » : le point part');
    assert.deepEqual(await retirees(page), ['EST/BC', 'EST/SPML'], 'la classe voulue se lit parmi les retirées');
    await page.reload(); await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && !localStorage.getItem('ory-demarrage-en-cours'));
    await ouvrirControles(page);
    assert.equal(await pointEst(page).count(), 0, 'rechargée : le point ne revient pas');
    await site.effacer(); site = null;

    // 5. Sans liste des compagnies : aucun point.
    site = await F.charger(page, nav, URL_V1, { sauvegarde: F.sauvegardeFictive({ liste: false }), csv: CSV, pageId: 'mu-pas' });
    await page.waitForFunction(() => Sim.ateliers.resultat); await attendre(page, 500);
    assert.equal(await page.locator('#mu-pas .ct-point', { hasText: /ne comptent? pas \(/ }).count(), 0, 'sans liste, aucun point');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK classes-non-cochees (évolution 55 f) : les repas d’une classe non cochée ont leur point « À corriger », ses nombres et son bouton ; « C’est voulu » le retire pour de bon ; « Retirées du programme » ne range que les retraits de l’utilisateur ; sans liste, rien');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
