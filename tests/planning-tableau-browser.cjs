'use strict';
/* Évolution 46 (d) — la grille du Planning se mesure comme un tableau.
 *
 * Sur la grande unité fictive (tests/grande-unite-fictive.cjs), un programme daté fictif de trois jours, à 1 366 × 768,
 * les noms d'équipe allongés de trois mots (« … de la relève », dans ce test seulement) :
 *   1. la grille a les rôles d'un tableau (`role="table"`) : la rangée des en-têtes (« Équipes », « Heures »), puis un
 *      groupe de rangées par service, au nom du service ; sa ligne, une rangée (son nom en en-tête de rangée) ; puis une
 *      rangée par équipe : son nom en en-tête de rangée, ses barres dans une cellule ;
 *   2. la page tient le budget du Planning (la mesure de tests/charte-budget-browser.cjs, telle quelle), avec les noms
 *      allongés comme avec les noms d'origine : les noms ne comptent plus comme des mots de la page ;
 *   3. un lecteur d'écran y lit l'équipe, puis ses barres : dans l'arbre d'accessibilité du navigateur, chaque en-tête
 *      d'équipe (son nom entier) vient avant ses barres, chacune avec son nom, dans l'ordre de la page ; les groupes de
 *      rangées portent le nom de leur service ;
 *   4. le clavier va toujours de barre en barre : Entrée sur le cadre, puis ↓, mènent à une barre de l'équipe suivante.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
/** Trois mots de plus à chaque nom d'équipe. */
const ALLONGE = ' de la relève';
const net = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

/** Dans la page : la grille, rôle par rôle, telle que la page l'écrit. */
const GRILLE = () => {
  const t = document.querySelector('#at-planning .pg-toile'), role = e => e && e.getAttribute('role');
  const lignes = [...t.querySelectorAll('.pg-ligne')].map(l => ({ equipe: l.dataset.equipe, role: role(l),
    enfants: [...l.children].map(role), nom: l.querySelector('.pg-nom-texte').textContent,
    barres: [...l.querySelectorAll('[role="cell"] .pg-lot')].length, toutes: l.querySelectorAll('.pg-lot').length }));
  const groupes = [...t.querySelectorAll('.pg-groupe')].map(g => ({ role: role(g), nom: g.getAttribute('aria-label'),
    tete: role(g.querySelector('.pg-groupe-tete')), enfantsTete: [...g.querySelector('.pg-groupe-tete').children].map(role) }));
  const axe = t.querySelector('.pg-axe');
  return { role: role(t), nom: t.getAttribute('aria-label'), axe: role(axe), enTetes: [...axe.children].filter(e => e.getAttribute('aria-hidden') !== 'true').map(e => [role(e), e.getAttribute('aria-label') || net((e.querySelector('.pg-coin-mot') || e).textContent)]),
    groupes, lignes };
  function net(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
};

/** L'arbre d'accessibilité du navigateur (Chromium, par CDP) : sous le tableau, dans l'ordre de lecture, les noms des
 *  groupes de rangées, des en-têtes de rangée et des barres. */
async function ordreDeLecture(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const par = new Map(nodes.map(n => [n.nodeId, n])), role = n => n.role && n.role.value, nom = n => net(n.name && n.name.value);
  const table = nodes.find(n => role(n) === 'table' && nom(n) === 'Les équipes, une rangée chacune');
  assert.ok(table, 'le tableau est dans l’arbre d’accessibilité');
  const lus = [];
  (function lire(n) {
    if (!n) return;
    if (!n.ignored && ['rowgroup', 'rowheader', 'graphics-symbol'].includes(role(n))) lus.push([role(n), nom(n)]);
    for (const c of n.childIds || []) lire(par.get(c));
  })(table);
  return lus;
}

async function ouvrir(browser, allonges) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const s = L.G.sauvegarde();
  if (allonges) for (const a of s.contenu['ory-ateliers-v1'].ateliers) a.nom += ALLONGE;
  await F.charger(page, nav, URL_V1, { sauvegarde: s, csv: L.G.volsDatesCsv(3, '2031-03-03'), pageId: 'at-planning' });
  await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.onglets);
  await page.waitForTimeout(500);
  return { ctx, page, erreurs, noms: new Map(s.contenu['ory-ateliers-v1'].ateliers.map(a => [a.id, a.nom])) };
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const bilan = [];
  try {
    for (const allonges of [false, true]) {
      const { ctx, page, erreurs, noms } = await ouvrir(browser, allonges), U = 'grande unité, noms ' + (allonges ? 'allongés' : 'd’origine') + ' : ';
      try {
        // 1. Les rôles d'un tableau.
        const G = await page.evaluate(GRILLE);
        assert.deepEqual([G.role, G.nom, G.axe], ['table', 'Les équipes, une rangée chacune', 'row'], U + 'la grille est un tableau, sa rangée d’en-têtes');
        assert.deepEqual(G.enTetes, [['columnheader', 'Équipes'], ['columnheader', 'Heures']], U + 'les en-têtes des deux colonnes');
        assert.ok(G.groupes.length >= 5, U + 'un groupe de rangées par service');
        for (const g of G.groupes) {
          assert.deepEqual([g.role, g.tete, g.enfantsTete], ['rowgroup', 'row', ['rowheader', 'cell']], U + g.nom + ' : un groupe de rangées, sa ligne en tête');
          assert.ok(g.nom, U + 'le groupe porte le nom de son service');
        }
        assert.ok(G.lignes.length >= 30, U + 'les équipes du jour : ' + G.lignes.length);
        for (const l of G.lignes) {
          assert.deepEqual([l.role, l.enfants], ['row', ['rowheader', 'cell']], U + l.nom + ' : une rangée, son nom en en-tête, ses barres dans une cellule');
          assert.equal(l.barres, l.toutes, U + l.nom + ' : toutes ses barres dans la cellule');
          assert.ok(l.nom.startsWith(noms.get(l.equipe)), U + 'le nom entier de l’équipe : ' + l.nom);
        }
        // 2. Le budget du Planning, la mesure de la charte telle quelle.
        const m = await L.mesurer(page, 'at-planning');
        assert.deepEqual(m.ecart, {}, L.dire('at-planning', m));
        assert.ok(m.mesures.colonnes <= L.BUDGET.colonnes, U + 'deux colonnes : ' + m.mesures.colonnes);
        bilan.push(U + 'budget ' + JSON.stringify(m.mesures));
        // 3. Ce que lit un lecteur d'écran : l'équipe, puis ses barres.
        const lus = await ordreDeLecture(page);
        const attendu = await page.evaluate(() => [...document.querySelectorAll('#at-planning .pg-toile .pg-groupe')].flatMap(g => [['rowgroup', g.getAttribute('aria-label')], ['tete', ''],
          ...[...g.querySelectorAll('.pg-ligne')].flatMap(l => [['equipe', l.querySelector('.pg-nom-texte').textContent],
            ...[...l.querySelectorAll('.pg-lot')].map(b => ['graphics-symbol', b.getAttribute('aria-label')])])]));
        assert.equal(lus.length, attendu.length, U + 'autant de noms lus que de groupes, d’en-têtes et de barres');
        attendu.forEach(([r, n], i) => {
          const [rl, nl] = lus[i];
          if (r === 'tete') return assert.equal(rl, 'rowheader', U + 'la ligne du service, son en-tête');
          if (r === 'equipe') return assert.ok(rl === 'rowheader' && nl.startsWith(net(n)), U + 'l’équipe d’abord, son nom entier : ' + JSON.stringify(lus[i]) + ' pour ' + n);
          assert.deepEqual([rl, nl], [r, net(n)], U + 'le ' + (i + 1) + 'e nom lu');
        });
        const barres = lus.filter(x => x[0] === 'graphics-symbol').length;
        assert.ok(barres > 0, U + 'des barres lues');
        bilan.push(U + G.groupes.length + ' groupes de rangées, ' + G.lignes.length + ' équipes, ' + barres + ' barres lues après leur équipe');
        // 4. Le clavier, de barre en barre.
        await page.locator('#at-planning .pg-cadre').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
        const avant = await page.evaluate(() => { const g = document.activeElement.closest('.pg-lot'); return g && g.closest('.pg-ligne').dataset.equipe; });
        assert.ok(avant, U + 'Entrée : le focus sur une barre');
        await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150);
        const apres = await page.evaluate(() => { const g = document.activeElement.closest('.pg-lot'); return g && g.closest('.pg-ligne').dataset.equipe; });
        assert.ok(apres && apres !== avant, U + '↓ : une barre de l’équipe suivante (' + avant + ' → ' + apres + ')');
        assert.deepEqual(erreurs, [], U + 'aucune erreur dans la page');
      } finally { await ctx.close(); }
    }
    for (const l of bilan) console.log('  ' + l);
    console.log('OK planning-tableau-browser');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
