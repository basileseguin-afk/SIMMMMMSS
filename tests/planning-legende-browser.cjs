/* Retouche 56.1 (c) — la légende du Planning va à la ligne : chaque mot se lit, aucun n'est coupé au bord ni caché par un
 * défilement (règle 8 de la charte ; comme la barre « Journée de vols », PROMPT 46c).
 * La grande unité fictive, à 1 366 × 768, dans les deux thèmes, avec un robot à shifts : son Robot (`rb`) a deux shifts,
 * « Matin » (03:00, 2 personnes) et « Soir » (09:00, 3 personnes), et fait la ligne de EST, NORD et LAC ; le service
 * « prepa » calculé, les renforts actifs (l'unité réunie de tests/robots-reunir-browser.cjs).
 *   1. La légende montre « pause de l'équipe » et « aide donnée ou reçue », avec les classes à l'écran.
 *   2. Chaque mot de la légende est dans sa boîte et dans la fenêtre ; la légende ne défile pas de côté.
 *   3. Les entrées vont à la ligne entières : une entrée tient sur une ligne.
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;

/** La grande unité fictive, son Robot à deux shifts sur la ligne de « prepa ». */
function unite() {
  const s = G.sauvegarde(), at = s.contenu['ory-ateliers-v1'];
  at.effectifs = { ...at.effectifs, prepa: 'calcule' };
  Object.assign(at.ateliers.find(a => a.id === 'rb'), { nom: 'Robot', effectif: 'fixe', personnes: 2, personnesMin: 2, personnesMax: 6, lots: [['EST/YC'], ['NORD/YC'], ['LAC/YC']] });
  at.ateliers.find(a => a.id === 'my-lac').lots = [];
  s.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Soir', debut: '09:00', jour: 0, personnes: 3 }] } };
  s.contenu['ory-modele-v1'].renforts = { actif: true };
  return s;
}

/** Dans la page : chaque entrée de la légende, ses mots, leur place. */
function lire() {
  const p = document.querySelector('#at-planning .pg-legende'), boite = p.getBoundingClientRect();
  const entrees = [...p.children].map(e => {
    const r = document.createRange(); r.selectNodeContents(e);
    // Ses lignes : les boîtes de son texte seul (le petit signe dessiné devant n'est pas à la hauteur du texte).
    const textes = [], m = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = m.nextNode(); n; n = m.nextNode()) { const q = document.createRange(); q.selectNodeContents(n); textes.push(...q.getClientRects()); }
    const lignes = [...new Set(textes.filter(q => q.width > 0).map(q => Math.round(q.top)))].length;
    const t = r.getBoundingClientRect();
    return { mot: e.textContent.trim(), signe: e.dataset.signe || e.dataset.cab, lignes,
      dedans: t.left >= boite.left - 0.5 && t.right <= boite.right + 0.5 && t.top >= boite.top - 0.5 && t.bottom <= boite.bottom + 0.5,
      vu: t.right <= innerWidth && t.left >= 0 && t.bottom <= innerHeight };
  });
  return { entrees, defile: p.scrollWidth - p.clientWidth, debordeY: p.scrollHeight - p.clientHeight };
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
  let site;
  try {
    site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(), csv: G.volsCsv(), pageId: 'j-chiffres' });
    await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await page.waitForTimeout(500);
    const noms = await page.evaluate(() => [...document.querySelectorAll('#at-planning .pg-ligne[data-equipe^="rb"] .pg-nom-texte')].map(n => n.textContent));
    assert.deepEqual(noms, ['Robot · matin', 'Robot · soir'], 'le robot à shifts, un rang par shift');
    for (const theme of ['clair', 'sombre']) {
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme); await page.waitForTimeout(200);
      const l = await page.evaluate(lire);
      const mots = l.entrees.map(e => e.mot);
      assert.ok(mots.includes('pause de l’équipe') && mots.includes('aide donnée ou reçue'), theme + ' : les signes du robot à shifts : ' + mots.join(', '));
      assert.ok(l.entrees.some(e => !e.signe || /^[A-Z]/.test(e.signe)), theme + ' : les classes à l’écran');
      assert.equal(l.defile, 0, theme + ' : la légende ne défile pas de côté');
      assert.ok(l.debordeY <= 0, theme + ' : rien ne déborde sous la légende');
      assert.deepEqual(l.entrees.filter(e => !e.dedans || !e.vu).map(e => e.mot), [], theme + ' : chaque mot de la légende se lit');
      assert.deepEqual(l.entrees.filter(e => e.lignes !== 1).map(e => e.mot), [], theme + ' : chaque entrée tient sur une ligne');
    }
    assert.deepEqual(erreurs, []);
    console.log('planning-legende-browser : OK');
  } finally {
    if (site) try { site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
