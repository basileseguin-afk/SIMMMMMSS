/* Évolution 50 (e) 1 (PROMPT 59) — aucune liste déroulante de la fiche d'une équipe n'est coupée (version 1) : chaque
 * liste montre son choix en entier, mesuré dans sa police, la flèche comprise (fiche-equipe.js, listesEnEntier). Pour
 * chaque genre d'équipe — qui prépare (avec une règle ⚡), chaîne manuelle, robot, lavage (plonge), mise à disposition,
 * hors tunnel, handling dans l'ordre des départs et 24 h/24, chaque onglet et chaque vue de sa grille —, aux largeurs de
 * tests/pages-menu-browser.cjs (1 366 × 768, 1 920 × 1 080), sur la grande unité fictive.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs'), G = require('./grande-unite-fictive.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const TAILLES = [[1366, 768], [1920, 1080]];
/** La place de la flèche d'une liste, en px : le texte ne s'y lit pas. */
const FLECHE = 20;
/** [genre, id de l'équipe] : un par genre d'équipe. */
const GENRES = [['qui prépare', 'pr'], ['chaîne manuelle', 'mo'], ['robot', 'rb'], ['lavage', 'pl1'], ['mise à disposition', 'leg'],
  ['hors tunnel', 'do'], ['handling, ordre des départs', 'h'], ['handling 24 h/24', 'h24']];

/** La grande unité fictive : « Montage » en chaîne manuelle, une règle ⚡ sur « Prépa », un second handling, 24 h/24. */
function sauvegarde() {
  const s = G.sauvegarde(), at = s.contenu['ory-ateliers-v1'].ateliers;
  at.find(a => a.id === 'mo').tapis = true;
  const pr = at.find(a => a.id === 'pr'), autre = at.find(a => a.id !== 'pr' && a.service === pr.service && a.type === 'manuel');
  if (autre) pr.condition = { cie: 'EST', seuil: 2, mesure: 'vols', sinon: autre.id };
  const h = at.find(a => a.type === 'handling');
  at.push({ ...JSON.parse(JSON.stringify(h)), id: 'h24', nom: 'Quais nuit', handling24h: true, vl: ['SUD'], vlDes: { EST: '14:00' }, volsParCamion: 2, escale: { '*': 60 } });
  return s;
}

/** Dans la page : les listes montrées de la fiche dont le choix ne se lit pas en entier. */
const COUPEES = ([f, fleche]) => {
  const fiche = document.querySelector(f); if (!fiche) return ['pas de fiche'];
  const toile = document.createElement('canvas').getContext('2d'), out = [];
  for (const s of fiche.querySelectorAll('select')) {
    if (!s.getClientRects().length || s.closest('[hidden]')) continue;
    const c = getComputedStyle(s), o = s.selectedOptions[0]; if (!o) continue;
    toile.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;
    const texte = toile.measureText(o.textContent.trim()).width;
    const place = s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - fleche;
    if (texte > place + 1) out.push((s.dataset.atChamp || s.getAttribute('aria-label') || '?') + ' « ' + o.textContent.trim() + ' » (' + Math.round(texte) + ' px pour ' + Math.round(place) + ')');
    const r = s.getBoundingClientRect();
    if (r.right > innerWidth + 1) out.push((s.dataset.atChamp || '?') + ' sort de l’écran');
  }
  return out;
};

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [], vus = {};
  for (const [l, h] of TAILLES) {
    const ctx = await browser.newContext({ viewport: { width: l, height: h } });
    const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    const site = await F.charger(page, nav, URL_V1, { sauvegarde: sauvegarde(), csv: G.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    for (const [genre, id] of GENRES) {
      await nav.equipe(page, id); await page.waitForTimeout(250);
      const f = `#mu-services .se-equipe > [data-at="${id}"]`;
      assert.equal(await page.locator(f).count(), 1, genre + ' : sa fiche');
      const onglets = await page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-onglet]')].map(x => x.dataset.fhOnglet), f);
      for (const o of (onglets.length ? onglets : [''])) {
        if (o) { await page.locator(`${f} [data-fh-onglet="${o}"]`).click(); await page.waitForTimeout(80); }
        const vues = await page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-vue]')].filter(x => x.getClientRects().length).map(x => x.dataset.fhVue), f);
        for (const v of (vues.length ? vues : [''])) {
          if (v) { await page.locator(`${f} [data-fh-vue="${v}"]`).click(); await page.waitForTimeout(80); }
          const ou = `${l} × ${h}, ${genre}${o ? ', ' + o : ''}${v ? ' / ' + v : ''}`;
          assert.deepEqual(await page.evaluate(COUPEES, [f, FLECHE]), [], ou + ' : aucune liste coupée');
          vus[genre] = (vus[genre] || 0) + await page.evaluate(f => [...document.querySelectorAll(f + ' select')].filter(s => s.getClientRects().length).length, f);
        }
      }
    }
    // Les listes longues d'aujourd'hui : le « Type » d'une équipe hors tunnel, le « Jour » d'une plonge (deux cases ou la ligne).
    await nav.equipe(page, 'do'); await page.waitForTimeout(200);
    assert.equal(await page.locator('#mu-services .se-equipe [data-at="do"] [data-at-champ="type"]').evaluate(s => s.closest('.at-champs > *').classList.contains('se-liste-pleine')), true);
    await nav.equipe(page, 'pl1'); await page.waitForTimeout(200);
    assert.equal(await page.locator('#mu-services .se-equipe [data-at="pl1"] [data-at-champ="jour"]').evaluate(s => s.closest('.at-champs > *').classList.contains('se-liste-large')), true);
    await site.effacer(); await ctx.close();
  }
  for (const [genre] of GENRES) assert.ok(vus[genre] > 0, genre + ' : des listes mesurées');
  assert.deepEqual(erreurs, [], 'aucune erreur de page');
  await browser.close();
  console.log('listes-equipe-browser : OK — aucune liste coupée, ' + GENRES.length + ' genres d’équipe, deux largeurs');
})().catch(e => { console.error(e); process.exit(1); });
