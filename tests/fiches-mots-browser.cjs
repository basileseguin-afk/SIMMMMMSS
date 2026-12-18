'use strict';
/* Évolution 49 (e) — les mots et les largeurs des fiches de « Services et équipes », sur l'unité fictive :
 *   1. les heures propres d'une commande, dans la fiche d'une équipe : « h sur la journée » ; l'aria-label ne change pas ;
 *   2. « Emporte du matériel propre (trolleys, porcelaine) » reste ; le « ? » de la page dit, en une phrase, ce que fait le
 *      calcul (fiche-equipe.js, MATERIEL) ;
 *   3. « Ce service… », dans la fiche de chaque service, à 1 366 × 768 et à 1 920 × 1 080 (les largeurs de
 *      tests/pages-menu-browser.cjs) : son texte se lit en entier, et la liste est assez large pour chacun de ses choix
 *      (mesuré contre une liste qui ne porte que ce choix, à sa largeur naturelle) ;
 *   4. « Repas prêts combien de minutes avant le départ ? » : son champ se trouve par ce nom, « (en minutes) » ;
 *   5. « ⚡ » (« cond-ajouter ») propose la compagnie qui a le plus de vols ce jour-là, la condition remplie pour aujourd'hui.
 * Compagnies, vols et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const FE = require('../fiche-equipe.js');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const TAILLES = [[1366, 768], [1920, 1080]];
const equipeSel = id => `#mu-services article.mu-equipe[data-at="${id}"]`;

/** Dans la page : « Ce service… » de la fiche ouverte — ce qui est coupé (une liste vide si rien). */
const NATURE = () => {
  const s = document.querySelector('#mu-services .se-fiche .se-tete [data-mu-nature]');
  if (!s || !s.getClientRects().length) return ['la liste « Ce service… » ne se voit pas'];
  const defauts = [], lab = s.closest('label'), tete = s.closest('.se-tete').getBoundingClientRect(), q = lab.getBoundingClientRect();
  const texte = [...lab.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
  if (texte !== 'Ce service…') defauts.push('son texte : « ' + texte + ' »');
  if (lab.scrollWidth > lab.clientWidth + 1) defauts.push('« Ce service… » plus large que sa boîte');
  if (q.left < tete.left - 1 || q.right > tete.right + 1) defauts.push('« Ce service… » sort de l’en-tête');
  // Chaque choix, dans une liste qui ne porte que lui, à sa largeur naturelle, avec les styles de la vraie : il y tient.
  const essai = s.cloneNode(false);
  essai.removeAttribute('data-mu-nature');
  Object.assign(essai.style, { position: 'absolute', visibility: 'hidden', width: 'auto', maxWidth: 'none', left: '0', top: '0' });
  lab.appendChild(essai);
  for (const o of s.options) {
    essai.replaceChildren(o.cloneNode(true));
    const faut = essai.getBoundingClientRect().width, a = s.getBoundingClientRect().width;
    if (faut > a + 0.5) defauts.push('« ' + o.textContent + ' » coupé (' + Math.round(faut) + ' pour ' + Math.round(a) + ')');
  }
  essai.remove();
  return defauts;
};

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [];
  try {
    for (const [w, h] of TAILLES) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const { effacer } = await F.charger(page, nav, URL_V1, { pageId: 'mu-services' });
      const V = w + '×' + h + ' : ';

      // 3. « Ce service… », dans la fiche de chaque service.
      const services = await page.evaluate(() => Sim.ateliers.a.services().map(s => s.id));
      assert.ok(services.length >= 8, V + 'l’unité fictive a ses services');
      for (const s of services) {
        await nav.service(page, s); await page.waitForTimeout(120);
        assert.deepEqual(await page.evaluate(NATURE), [], V + 'service « ' + s + ' »');
      }
      if (w !== 1366) { await page.close(); effacer(); continue; }

      // 1. Les heures propres d'une commande : « h sur la journée », l'aria-label d'avant.
      await nav.equipe(page, 'cu1'); await page.waitForTimeout(200);
      const mm = await page.evaluate(sel => [...document.querySelectorAll(sel + ' .at-mm')].filter(e => e.getClientRects().length)
        .map(e => ({ mot: e.querySelector('span').textContent, aria: e.querySelector('input').getAttribute('aria-label') })), equipeSel('cu1'));
      assert.ok(mm.length > 0, 'des heures par commande dans la fiche');
      for (const x of mm) {
        assert.equal(x.mot, 'h sur la journée');
        assert.match(x.aria, /^Heures de .+ dans cette équipe, pour la journée \(d’après ses temps par vol : [\d,]+ h\)$/);
      }

      // 2. « Emporte du matériel propre » reste ; le « ? » de la page dit ce que fait le calcul.
      assert.match(await page.locator(equipeSel('cu1') + ' label:has([data-at-champ=consomme])').innerText(), /^Emporte du matériel propre \(trolleys, porcelaine\)$/);
      assert.ok((await nav.aidePage(page)).includes(FE.MATERIEL), 'la phrase du matériel, derrière le « ? »');

      // 5. « ⚡ » : la compagnie qui a le plus de vols ce jour-là (comptée ici, vol par vol), au seuil d'aujourd'hui.
      const attendue = await page.evaluate(() => {
        const n = new Map();
        for (const c of Sim.ateliers.classes) n.set(c.cie, (n.get(c.cie) || 0) + (c.vols || []).length);
        const [cie] = [...n].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0];
        return { cie, seuil: MoteurProduction.compteDuJour(Sim.ateliers.classes, cie, 'vols') };
      });
      await page.locator(equipeSel('cu1') + ' [data-at-action=cond-ajouter]').click(); await page.waitForTimeout(300);
      const cond = await page.evaluate(() => Sim.ateliers.state.ateliers.find(a => a.id === 'cu1').condition);
      assert.deepEqual(cond, { cie: attendue.cie, seuil: Math.max(1, attendue.seuil), mesure: 'vols', sinon: 'cu2', absorbe: true });
      assert.match(await page.locator(equipeSel('cu1') + ' .at-cond-etat').innerText(), new RegExp('^Aujourd’hui : ' + attendue.cie + ' a \\d+ vols? .*→ elle travaille'));

      // 4. « Repas prêts combien de minutes avant le départ ? » : le champ se trouve par ce nom.
      await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="horaires"]').click(); await page.waitForTimeout(200);
      const delai = page.getByLabel('Repas prêts combien de minutes avant le départ ? (en minutes)', { exact: true });
      assert.equal(await delai.count(), 1);
      assert.equal(await delai.isVisible(), true);
      assert.equal(await delai.getAttribute('id'), 'loadDelay');
      await page.close(); effacer();
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('fiches-mots-browser : ok');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
