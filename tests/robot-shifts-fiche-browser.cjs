/* Retouche 56.1 (b) — « Ses shifts » tient dans la fiche du Robot, rien n'y est coupé (règles 8 et 14 de la charte ; un nom
 * s'écrit en entier, jamais coupé).
 * L'unité fictive, à 1 366 × 768, dans les deux thèmes : son Robot (`rb`) arrive la veille à 06:00 et a trois shifts la
 * veille, le premier (l'équipe elle-même, « comme le service »), un calculé à 07:30 et un saisi à 21:00, 12 personnes.
 *   1. Le tableau n'est pas plus large que sa carte, et il ne défile pas de côté.
 *   2. Aucun texte du tableau n'est plus large que sa boîte : les champs (nom, heure, personnes), chaque choix de chacun
 *      des choix « Personnes », les cellules.
 *   3. Les choix « Personnes » des trois rangées ont la même largeur ; celui de la première dit « comme le service »,
 *      « calculé », « saisi », et la phrase entière de chaque choix est dans l'aide du champ.
 *   4. « Ce jour-là » va à la ligne entre ses morceaux (« N pers. » · « ligne de J-1 06:00 à J-1 07:30 »), jamais au
 *      milieu d'une heure ; son texte ne change pas.
 *   5. Le nom d'un shift (évolution 48 b) : le champ prend 30 caractères au plus ; un nom de 30 caractères s'écrit en
 *      entier, et le tableau tient toujours, sans défiler, dans les deux thèmes (deux noms, 192 et 224 px de texte).
 *   6. Une sauvegarde d'avant qui garde un nom de 34 caractères se lit sans erreur, le nom tel quel ; changé par
 *      l'utilisateur, il prend 30 caractères au plus.
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;

/** Un nom de 30 caractères, un de 34 (une sauvegarde d'avant en gardait jusqu'à 40). */
const TRENTE = 'Relève du soir, ligne B, porte', LARGE = 'Montage du mercredi, équipe M2', LONG = 'Relève de la ligne du soir, côté B';

/** L'unité fictive, les renforts actifs ; son Robot la veille, trois shifts la veille. `releve` : le nom du deuxième. */
function unite(releve = 'Relève') {
  const s = F.sauvegardeFictive();
  s.contenu['ory-modele-v1'].renforts = { actif: true };
  Object.assign(s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'rb'), { debut: '06:00', jour: -1 });
  s.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' },
    { id: 'rb-s2', nom: releve, debut: '07:30', jour: -1, personnes: null },
    { id: 'rb-s3', nom: 'Nuit', debut: '21:00', jour: -1, personnes: 12 }] } };
  return { sauvegarde: s, csv: F.volsCsv() };
}

/** Dans la page : ce que mesure le test, pour le tableau « Ses shifts ». */
function mesurer() {
  const table = document.querySelector('#mu-services .se-shifts-table'), defile = table.closest('.table-scroll');
  const carte = table.closest('.se-equipe'), cc = getComputedStyle(carte);
  const ctx = document.createElement('canvas').getContext('2d');
  const largeur = (el, texte) => { const c = getComputedStyle(el); ctx.font = [c.fontStyle, c.fontWeight, c.fontSize, c.fontFamily].join(' '); return ctx.measureText(texte).width; };
  const interieur = el => { const c = getComputedStyle(el), r = el.getBoundingClientRect();
    return r.width - ['borderLeftWidth', 'borderRightWidth', 'paddingLeft', 'paddingRight'].reduce((n, k) => n + parseFloat(c[k]), 0); };
  const coupes = [];
  // Les champs : leur texte tient dans leur boîte, et n'y défile pas. Un nom à la largeur de son texte (`field-sizing`) en
  // diffère d'une fraction de pixel, de la mesure du canevas à celle de la page : un pixel de marge. Un choix : chacun de
  // ses choix, la flèche comprise (20 px).
  for (const el of table.querySelectorAll('input')) if (largeur(el, el.value) > interieur(el) + 1 || el.scrollWidth > el.clientWidth) coupes.push('champ « ' + el.value + ' »');
  const personnes = [...table.querySelectorAll('select[data-at-champ="effectif"], select[data-sh-champ="mode"]')];
  for (const el of table.querySelectorAll('select')) for (const o of el.options) if (largeur(el, o.text) > interieur(el) - 20) coupes.push('choix « ' + o.text + ' »');
  // Les cellules : rien n'en sort, rien n'y est caché.
  for (const td of table.querySelectorAll('th, td')) {
    const r = td.getBoundingClientRect();
    for (const k of td.querySelectorAll('*')) {
      if (k.closest('.sr-only') || !k.getClientRects().length) continue;
      const q = k.getBoundingClientRect();
      if (q.right > r.right + 1 || q.left < r.left - 1) coupes.push('sort de sa cellule : ' + (k.value || k.textContent).trim());
      if (k.scrollWidth > k.clientWidth + 1 && getComputedStyle(k).overflowX !== 'visible' && !/^(INPUT|SELECT)$/.test(k.tagName)) coupes.push('caché : ' + k.textContent.trim());
    }
  }
  const jour = [...table.querySelectorAll('.se-sh-jour')];
  return {
    tableau: table.getBoundingClientRect().width, carte: carte.clientWidth - parseFloat(cc.paddingLeft) - parseFloat(cc.paddingRight),
    defile: defile ? defile.scrollWidth - defile.clientWidth : 0, coupes,
    largeurs: personnes.map(s => Math.round(s.getBoundingClientRect().width)),
    premier: personnes[0] && { choix: [...personnes[0].options].map(o => o.text), entiers: [...personnes[0].options].map(o => o.title), aide: personnes[0].title },
    jour: jour.map(td => td.textContent),
    // Une heure qui passe à la ligne aurait deux boîtes.
    heures: jour.flatMap(td => [...td.querySelectorAll('.se-sh-h')].map(h => ({ h: h.textContent, boites: h.getClientRects().length }))),
    morceaux: jour.map(td => td.querySelectorAll('.se-sh-m').length)
  };
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
  let site;
  try {
    site = await F.charger(page, nav, URL_V1, { ...unite(), pageId: 'j-chiffres' });
    await nav.equipe(page, 'rb');
    await page.locator('#mu-services .se-shifts').waitFor(); await page.waitForTimeout(400);
    assert.equal(await page.locator('#mu-services .se-shifts tr[data-sh-rangee]').count(), 3, 'trois shifts');
    for (const theme of ['clair', 'sombre']) {
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme); await page.waitForTimeout(200);
      const m = await page.evaluate(mesurer);
      assert.ok(m.tableau <= m.carte + 0.5, theme + ' : le tableau (' + Math.round(m.tableau) + ' px) tient dans sa carte (' + Math.round(m.carte) + ' px)');
      assert.ok(m.defile <= 0, theme + ' : pas de défilement de côté (' + m.defile + ' px)');
      assert.deepEqual(m.coupes, [], theme + ' : rien de coupé');
      assert.equal(m.largeurs.length, 3, 'un choix « Personnes » par rangée');
      assert.equal(new Set(m.largeurs).size, 1, theme + ' : les choix « Personnes » ont la même largeur (' + m.largeurs.join(', ') + ')');
      assert.deepEqual(m.premier.choix, ['comme le service', 'calculé', 'saisi'], 'les libellés courts de la première rangée');
      assert.match(m.premier.entiers[0], /^Comme le service \(.+\)$/, 'la phrase entière du choix');
      for (const entier of m.premier.entiers) assert.ok(m.premier.aide.toLowerCase().includes(entier.toLowerCase()), 'l’aide du champ dit « ' + entier + ' » : ' + m.premier.aide);
      assert.match(m.jour[0], /^\d+(,\d)? pers\. · ligne de J-1 06:00 à J-1 07:30$/, 'Ce jour-là : ' + m.jour[0]);
      assert.match(m.jour[1], /^\d+(,\d)? pers\. · ligne finie à J-1 \d\d:\d\d$/, 'Ce jour-là : ' + m.jour[1]);
      assert.equal(m.jour[2], '12 pers. · pas sur la ligne');
      assert.deepEqual(m.morceaux, [2, 2, 2], 'deux morceaux par rangée');
      assert.ok(m.heures.length >= 3 && m.heures.every(h => /^J-1 \d\d:\d\d$/.test(h.h)), JSON.stringify(m.heures));
      assert.deepEqual(m.heures.filter(h => h.boites !== 1), [], theme + ' : aucune heure coupée en deux lignes');
    }

    // 5. Le nom d'un shift : 30 caractères au plus, écrits en entier.
    const NOM = '#mu-services .se-shifts tr[data-sh-rangee="rb-s2"] .se-sh-nom';
    assert.equal(await page.locator(NOM).getAttribute('maxlength'), '30', 'le champ prend 30 caractères au plus');
    await page.locator(NOM).click(); await page.keyboard.press('Control+A');
    await page.keyboard.type(TRENTE + ' de plus'); await page.keyboard.press('Tab'); await page.waitForTimeout(400);
    const garde = () => page.evaluate(() => Sim.ateliers.state.shifts.rb.map(s => s.nom));
    assert.deepEqual(await garde(), ['Matin', TRENTE, 'Nuit'], 'la frappe s’arrête à 30 caractères');
    assert.equal(await page.locator(NOM).inputValue(), TRENTE);
    // Un autre nom de 30 caractères, plus large (224 px de texte) : il tient aussi.
    for (const [nom, theme] of [[TRENTE, 'clair'], [TRENTE, 'sombre'], [LARGE, 'clair'], [LARGE, 'sombre']]) {
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      await page.locator(NOM).fill(nom); await page.locator(NOM).press('Tab'); await page.waitForTimeout(300);
      assert.equal(await page.locator(NOM).inputValue(), nom);
      const m = await page.evaluate(mesurer);
      assert.deepEqual(m.coupes, [], theme + ' : « ' + nom + ' », rien de coupé');
      assert.ok(m.defile <= 0 && m.tableau <= m.carte + 0.5, theme + ' : « ' + nom + ' », pas de défilement de côté (' + m.defile + ' px ; '
        + Math.round(m.tableau) + ' px dans ' + Math.round(m.carte) + ' px)');
    }

    // 6. Une sauvegarde d'avant, un nom de 34 caractères : lu tel quel ; changé, 30 au plus.
    const page2 = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page2.on('pageerror', e => erreurs.push(e.message)); page2.on('dialog', d => d.accept());
    await page2.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
    const site2 = await F.charger(page2, nav, URL_V1, { ...unite(LONG), pageId: 'j-chiffres' });
    try {
      await nav.equipe(page2, 'rb');
      await page2.locator('#mu-services .se-shifts').waitFor(); await page2.waitForTimeout(400);
      const garde2 = () => page2.evaluate(() => Sim.ateliers.state.shifts.rb.map(s => s.nom));
      assert.deepEqual(await garde2(), ['Matin', LONG, 'Nuit'], 'le nom d’une sauvegarde d’avant, lu tel quel');
      assert.equal(await page2.locator(NOM).inputValue(), LONG, 'le champ le montre en entier');
      // Un autre champ du même shift change : le nom ne bouge pas.
      await page2.locator('#mu-services .se-shifts tr[data-sh-rangee="rb-s2"] [data-sh-champ="debut"]').fill('07:45');
      await page2.keyboard.press('Tab'); await page2.waitForTimeout(400);
      assert.deepEqual(await garde2(), ['Matin', LONG, 'Nuit'], 'il ne se raccourcit pas de lui-même');
      // L'utilisateur le change (une lettre de moins au bout) : 30 caractères au plus.
      await page2.locator(NOM).click(); await page2.keyboard.press('End'); await page2.keyboard.press('Backspace');
      await page2.keyboard.press('Tab'); await page2.waitForTimeout(400);
      assert.deepEqual(await garde2(), ['Matin', LONG.slice(0, 30), 'Nuit'], 'changé, il prend 30 caractères au plus');
      assert.equal(await page2.locator(NOM).inputValue(), LONG.slice(0, 30));
    } finally { site2.effacer(); await page2.close(); }
    assert.deepEqual(erreurs, []);
    console.log('robot-shifts-fiche-browser : OK');
  } finally {
    if (site) try { site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
