/* Évolution 55 (h) — un handling 24 h/24 sans créneaux de chauffeurs n'a pas d'horaire de fin (test 6 du prompt,
 * l'affichage avant et après ; seul moteur/reponses.js lit l'horaire : les indicateurs du calcul ne changent pas).
 *
 * L'unité fictive : son handling « Quais », coché 24 h/24, sans créneaux de chauffeurs :
 *   1. ni dépassement, ni « horaire … » dans la Synthèse ; « Où ça coince » ne le nomme plus pour un dépassement (sur cette
 *      unité, il le nomme pour ses vols en retard) ; aucun point « Le poste de … finit avant certains vols » ;
 *   2. il coince encore s'il fait partir plus de vols en retard. Une journée où tous les vols partent à l'heure :
 *      tests/handling-24h-horaire.test.cjs.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 400) => page.waitForTimeout(ms);
const net = s => String(s || '').replace(/\s+/g, ' ').trim();
const CSV = F.volsDatesCsv(1, '2031-03-03');
/** Les réponses du calcul de la journée affichée (moteur/reponses.js), comme la page les lit. */
const reponses = page => page.evaluate(() => { const at = Sim.ateliers, rep = OrlyReponses.reponses(at.resultat, at.args);
  return { fins: rep.fins.services.filter(s => s.service === 'quais'), goulots: rep.coince.goulots.map(g => g.service),
    quais: rep.coince.goulots.filter(g => g.service === 'quais').map(g => ({ depasse: g.depasse, equipe: g.equipe, enRetard: g.enRetard })) }; });

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { csv: CSV, pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok); await attendre(page, 600);
    const avant = await reponses(page);
    assert.ok(avant.fins[0].finHoraire != null, 'avant : ses créneaux de chauffeurs lui donnent une fin d’horaire');
    assert.match(net(await page.locator('#bilan-journee tr[data-service="quais"]').innerText()), /horaire \d\d:\d\d/, 'avant : la Synthèse dit son horaire');

    // 1. Le handling 24 h/24, sans créneaux de chauffeurs : pas de fin d'horaire.
    await page.evaluate(() => Sim.ateliers.changer(() => { const h = Sim.ateliers.state.ateliers.find(a => a.id === 'h'); h.handling24h = true; h.creneaux = []; }, ''));
    await page.waitForFunction(() => { const h = (Sim.ateliers.args.ateliers || []).find(a => a.id === 'h'); return h && h.handling24h === true; }); await attendre(page, 600);
    const h24 = await reponses(page);
    assert.deepEqual([h24.fins[0].finHoraire, h24.fins[0].depasse, h24.fins[0].equipeQuiDepasse], [null, null, null], 'ni fin d’horaire, ni dépassement');
    assert.ok(h24.quais.every(g => !g.depasse && !g.equipe && g.enRetard > 0), '« Où ça coince » : pour ses retards, plus pour un dépassement — ' + JSON.stringify(h24.quais));
    await nav.aller(page, 'j-chiffres'); await attendre(page, 500);
    const quais = net(await page.locator('#bilan-journee tr[data-service="quais"]').innerText());
    assert.equal(/horaire|finit à/.test(quais), false, 'la Synthèse : ni « horaire … », ni dépassement — ' + quais);
    await nav.aller(page, 'mu-pas'); await attendre(page, 500);
    assert.equal(await page.locator('#mu-pas .ct-point', { hasText: /finit avant certains vols|finissent son poste avant/ }).count(), 0, 'aucun point « finit avant certains vols »');

    // 2. Des chargements longs : il fait partir des vols en retard, et coince encore.
    await page.evaluate(() => Sim.ateliers.changer(() => { const h = Sim.ateliers.state.ateliers.find(a => a.id === 'h'); h.durees = { '*': 240 }; }, ''));
    await page.waitForFunction(() => (Sim.ateliers.args.ateliers || []).some(a => a.id === 'h' && a.durees && a.durees['*'] === 240)); await attendre(page, 600);
    const tard = await reponses(page);
    assert.ok(tard.goulots.includes('quais') && tard.quais[0].enRetard > (h24.quais[0] ? h24.quais[0].enRetard : 0), 'plus de vols en retard : il coince encore — ' + JSON.stringify(tard.quais));
    assert.equal(tard.fins[0].finHoraire, null, 'toujours sans fin d’horaire');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK handling-24h-horaire (évolution 55 h) : un handling 24 h/24 sans créneaux n’a pas de fin d’horaire — ni dépassement, ni « horaire », ni point « finit avant certains vols » — et coince encore s’il met des vols en retard');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
