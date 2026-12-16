/* Évolution 47 (e) — « Contrôles » : deux équipes de robot sur une ligne, réunies en une équipe à shifts, à 1 366 × 768.
 * Sur la grande unité fictive, le service « prepa » calculé, son robot devient « Robot matin » et une équipe « Robot soir »
 * arrive sur sa ligne à 09:00 (bâtie ici, comme dans tests/robots-reunir.test.cjs) ; les renforts de l'unité actifs.
 *   1. Le point d'information « Robot : 2 équipes sur une ligne, réunissables en une à shifts. », son geste « Réunir en une
 *      équipe » ; son « ? » dit ce que devient chacune et qu'un calage en place sera à refaire.
 *   2. Le geste : une équipe « Robot », deux shifts (« Matin », « Soir ») ; la notification le dit ; le point s'en va ; la
 *      journée recalculée a deux rangs de robot, la ligne passe du matin au soir ; la Synthèse dit « Montage 7 pers. (8 sans le robot) ».
 *   3. Ctrl+Z rend les deux équipes d'avant, champ par champ, sans entrée de shifts ; le point revient.
 *   4. Les débits diffèrent : le point le dit, sans geste ; son « ? » : « Réglez-les pareil d'abord ».
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const POINT = 'Robot : 2 équipes sur une ligne, réunissables en une à shifts.';
const clone = x => JSON.parse(JSON.stringify(x));

/** La grande unité fictive et ses deux équipes de robot sur la ligne de « prepa ». */
function unite() {
  const s = G.sauvegarde(), at = s.contenu['ory-ateliers-v1'];
  at.effectifs = { ...at.effectifs, prepa: 'calcule' };
  const rb = at.ateliers.find(a => a.id === 'rb');
  Object.assign(rb, { nom: 'Robot matin', effectif: 'fixe', personnes: 2, personnesMin: 2, personnesMax: 6, lots: [['EST/YC'], ['NORD/YC']] });
  at.ateliers.find(a => a.id === 'my-lac').lots = [];
  at.ateliers.splice(at.ateliers.indexOf(rb) + 1, 0, { ...clone(rb), id: 'rb2', nom: 'Robot soir', debut: '09:00', personnes: 3, lots: [['LAC/YC']] });
  s.contenu['ory-modele-v1'].renforts = { actif: true };
  return s;
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
  const attendre = (ms = 350) => page.waitForTimeout(ms);
  const robots = () => page.evaluate(() => JSON.stringify({ equipes: Sim.ateliers.state.ateliers.filter(a => a.type === 'robot'), shifts: Sim.ateliers.state.shifts || null }));
  const notification = () => page.evaluate(() => { const l = [...document.querySelectorAll('#notifs .notif')].filter(n => !n.classList.contains('sort')); return l.length ? l[l.length - 1].textContent.replace(/[  ]/g, ' ') : ''; });
  const point = constat => page.locator('#mu-pas li.ct-point').filter({ has: page.locator('.ct-constat b', { hasText: constat }) });
  const reunir = '#mu-pas button[data-ct-action="robots-reunir"]';
  let site;
  try {
    site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(), csv: G.volsCsv(), pageId: 'mu-pas' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat);
    await attendre();
    const avant = await robots();

    /* ---- 1. le point et son geste ---- */
    assert.equal(await point(POINT).count(), 1, 'le point : ' + POINT);
    assert.equal(await page.locator('#mu-pas [data-ct-niveau="information"] .ct-constat b', { hasText: POINT }).count(), 1, 'un point d’information');
    assert.equal(await page.locator(reunir).count(), 1);
    assert.equal((await page.locator(reunir).textContent()).trim(), 'Réunir en une équipe');
    const aide = await nav.panneauControle(page, point(POINT));
    assert.match(aide.objets.join(' '), /« Robot matin » et « Robot soir » \([^)]+\) tiennent la même ligne/);
    assert.match(aide.objets.join(' '), /Un calage en place sera à refaire\./);
    assert.match(aide.conseil, /Rien ne se réunit tout seul/);

    /* ---- 2. le geste ---- */
    await page.locator(reunir).click();
    await page.waitForFunction(() => !Sim.ateliers.state.ateliers.some(a => a.id === 'rb2'));
    await page.waitForFunction(() => (Sim.ateliers.resultat.ateliers || []).some(v => v.id === 'rb-s2'));
    await attendre();
    assert.match(await notification(), /« Robot » : 2 équipes réunies, 2 shifts\./);
    const apres = JSON.parse(await robots());
    assert.deepEqual(apres.equipes.map(a => [a.id, a.nom, a.debut, a.personnes]), [['rb', 'Robot', '03:00', 2]]);
    assert.deepEqual(apres.equipes[0].lots, [['EST/YC'], ['NORD/YC'], ['LAC/YC']]);
    assert.deepEqual(apres.shifts.rb, [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Soir', debut: '09:00', jour: 0, personnes: 3 }]);
    assert.equal(await point(POINT).count(), 0, 'réunies : le point s’en va');
    const journee = await page.evaluate(() => {
      const r = Sim.ateliers.resultat, lac = r.lots.find(l => l.nom === 'LAC/YC');
      return { rangs: r.ateliers.filter(v => v.shift).map(v => v.nom), parts: (lac.parts || []).map(p => p.atelier) };
    });
    assert.deepEqual(journee, { rangs: ['Robot · matin', 'Robot · soir'], parts: ['rb', 'rb-s2'] }, 'la ligne passe du matin au soir');
    await nav.aller(page, 'j-chiffres'); await attendre(500);
    const synthese = (await page.locator('.sy-table').first().innerText()).replace(/[  ]/g, ' ');
    assert.match(synthese, /Montage 7 pers\. \(8 sans le robot\)/, 'le montage compte l’aide du robot : « N (N+1 sans le robot) »');

    /* ---- 3. Ctrl+Z ---- */
    await nav.aller(page, 'mu-pas'); await attendre();
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('Control+z');
    await page.waitForFunction(() => Sim.ateliers.state.ateliers.some(a => a.id === 'rb2')); await attendre();
    assert.equal(await robots(), avant, 'les deux équipes d’avant, champ par champ');
    assert.equal(await point(POINT).count(), 1, 'le point revient');

    /* ---- 4. des débits différents ---- */
    await page.evaluate(() => Sim.ateliers.changer(() => { Sim.ateliers.state.ateliers.find(a => a.id === 'rb2').debit = 250; }, ''));
    await page.waitForFunction(() => !document.querySelector('#mu-pas button[data-ct-action="robots-reunir"]')); await attendre();
    const ecart = point('Robot : 2 équipes sur une ligne, débits différents.');
    assert.equal(await ecart.count(), 1, 'le point dit l’écart');
    assert.equal(await page.locator(reunir).count(), 0, 'sans geste : rien n’est choisi à la place de l’utilisateur');
    const pareil = await nav.panneauControle(page, ecart);
    assert.match(pareil.conseil + ' ' + pareil.objets.join(' '), /Réglez-les pareil d’abord/);

    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('robots-reunir-browser : OK (le point, « Réunir en une équipe », la journée et la Synthèse, Ctrl+Z, l’écart)');
  } catch (e) {
    console.error(e); process.exitCode = 1;
  } finally {
    try { site && site.effacer(); } catch (e) { /* le dossier temporaire */ }
    await browser.close();
  }
})();
