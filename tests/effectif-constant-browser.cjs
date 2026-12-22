/* Évolution 55 (g) — un poste constant dit qu'il ne compte aucun temps (test 6 du prompt : l'affichage avant et après,
 * les réponses du calcul identiques ; l'autre moitié du test 6, le handling 24 h/24 : tests/handling-24h-horaire-browser.cjs).
 *
 * L'unité fictive : son service « preparation » est à effectif constant (son équipe « pr » le suit).
 *   1. Sa fiche de service et la fiche de son équipe disent, à côté du choix, « aucun temps compté » ; l'aide nomme
 *      l'autre choix, l'effectif imposé, pour essayer un nombre de personnes. Un service calculé ne le dit pas.
 *   2. Dans la Synthèse, son occupation est « — » (elle était « 0 % ») ; les réponses du calcul, elles, ne changent pas.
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
const aide = page => page.evaluate(() => (Sim.unite.aideFiche || []).map(x => x.titre + ' : ' + x.html.replace(/<[^>]+>/g, ' ')).join(' | ').replace(/\s+/g, ' ').replace(/ ([:.,])/g, (m, c) => (c === ':' ? ' :' : c)));
/** Les réponses du calcul de la journée affichée (moteur/reponses.js), comme la page les lit. */
const reponses = page => page.evaluate(() => { const at = Sim.ateliers, rep = OrlyReponses.reponses(at.resultat, at.args);
  return { personnes: rep.personnes.services.map(s => [s.service, s.occupation]) }; });

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { csv: CSV, pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok); await attendre(page, 600);
    assert.equal(await page.evaluate(() => Sim.ateliers.effectifConstant('preparation')), true, 'le service « preparation » est à effectif constant');

    // 2. La Synthèse : « — », pas « 0 % » ; le calcul dit toujours 0.
    const rep = await reponses(page);
    assert.deepEqual(rep.personnes.find(([s]) => s === 'preparation'), ['preparation', 0], 'les réponses : une occupation de 0, comme avant');
    /** La case « Occupation » d'un service : la 7e de sa rangée (après son nom, le besoin, les présents, l'écart, le matin, l'après-midi). */
    const occupation = s => page.locator('#bilan-journee tr[data-service="' + s + '"] > :nth-child(7)');
    await occupation('preparation').waitFor();
    const occ = occupation('preparation');
    assert.equal(net(await occ.innerText()), '—', 'la Synthèse : « — »');
    assert.match(await occ.getAttribute('title'), /Aucun temps compté/);
    assert.match(net(await occupation('cuisine').innerText()), /^\d+ %$/, 'un service calculé garde son pourcentage');

    // 1. La fiche du service, puis celle de son équipe.
    await nav.aller(page, 'mu-services'); await page.evaluate(() => Sim.unite.ouvrir('preparation')); await attendre(page, 500);
    assert.equal(net(await page.locator('#mu-services .se-effectif .se-sans-temps').innerText()), 'aucun temps compté', 'la fiche du service');
    assert.match(await aide(page), /Constant : ses équipes gardent le nombre de personnes saisi[^|]*aucun temps par vol n’est compté\. Pour essayer un nombre de personnes avec les temps par vol : « Imposé \(essai\) »/);
    await page.evaluate(() => Sim.unite.ouvrirEquipe('pr')); await attendre(page, 500);
    assert.equal(net(await page.locator('#mu-services .se-personnes .se-sans-temps').innerText()), 'aucun temps compté', 'la fiche de l’équipe');
    assert.match(await aide(page), /Constante, elle garde le nombre saisi et ne compte aucun temps par vol\. Pour essayer un nombre de personnes avec les temps par vol, choisissez « Dépend des vols, effectif imposé \(essai\) »/);
    await page.evaluate(() => Sim.unite.ouvrir('cuisine')); await attendre(page, 400);
    assert.equal(await page.locator('#mu-services .se-sans-temps').count(), 0, 'un service calculé ne le dit pas');
    await page.evaluate(() => Sim.unite.ouvrirEquipe('cu1')); await attendre(page, 400);
    assert.equal(await page.locator('#mu-services .se-sans-temps').count(), 0, 'ni son équipe');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK effectif-constant (évolution 55 g) : « aucun temps compté » dans les deux fiches, l’aide nomme l’effectif imposé ; la Synthèse dit « — », le calcul ne change pas');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
