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
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;

/** L'unité fictive, les renforts actifs ; son Robot la veille, trois shifts la veille. */
function unite() {
  const s = F.sauvegardeFictive();
  s.contenu['ory-modele-v1'].renforts = { actif: true };
  Object.assign(s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'rb'), { debut: '06:00', jour: -1 });
  s.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' },
    { id: 'rb-s2', nom: 'Relève', debut: '07:30', jour: -1, personnes: null },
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
  // Les champs : leur texte tient dans leur boîte. Un choix : chacun de ses choix, la flèche comprise (20 px).
  for (const el of table.querySelectorAll('input')) if (largeur(el, el.value) > interieur(el) + 0.5) coupes.push('champ « ' + el.value + ' »');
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
    assert.deepEqual(erreurs, []);
    console.log('robot-shifts-fiche-browser : OK');
  } finally {
    if (site) try { site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
