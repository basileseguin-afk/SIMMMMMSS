/* Retouche 42.2 (r) — « Ouvrir la commande », dans le panneau d'une barre du Planning (version 1), à 1 366 × 768, sur
 * l'unité fictive (sa liste des compagnies) et trois jours de vols datés fictifs.
 *   1. Le panneau d'une barre qui prépare une commande : sous « Ouvrir l'équipe », « Ouvrir la commande » ; il ouvre
 *      « Commandes » sur la fiche de cette commande, sa rangée choisie dans la liste.
 *   2. Chaque barre qui porte des commandes de la liste a un bouton par commande, et chacun mène à la bonne fiche ; une
 *      barre qui n'en porte aucune (un vol, une case « @ ») n'en a pas.
 *   3. Depuis la vue « Récap des temps » de « Commandes », le lien ramène à la liste, sur la fiche.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs'), F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const M = '#mu-commandes';

/** Les barres du Planning, une par équipe et par lot, avec les commandes que chacune porte (celles du résultat). */
const BARRES = () => {
  const r = Sim.ateliers.resultat;
  return [...document.querySelectorAll('#at-planning .pg-ligne .pg-lot')].map(g => {
    const equipe = g.closest('.pg-ligne').dataset.equipe, lot = g.dataset.lot, a = r.ateliers.find(x => x.id === equipe);
    const l = String(lot).startsWith('x') ? a && a.lots[+String(lot).slice(1)] : r.lots[+lot];
    return { equipe, lot, classes: l && Array.isArray(l.classes) ? l.classes.slice() : [] };
  });
};
/** Ce que montre « Commandes » : la page, la fiche ouverte, la rangée choisie, la vue. */
const COMMANDES = () => ({ page: document.body.dataset.sous, fiche: (document.querySelector('#mu-commandes .cf[data-cf]') || {}).dataset?.cf || null,
  visible: (() => { const t = document.querySelector('#mu-commandes .co-fiche .cf-titre'); return !!t && t.checkVisibility(); })(),
  choisie: (document.querySelector('#mu-commandes tr.choisie[data-co-commande]') || {}).dataset?.coCommande || null,
  vue: (document.querySelector('#mu-commandes [data-co-vue][aria-pressed="true"]') || {}).dataset?.coVue || null });

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = []; let site = null;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    site = await F.charger(page, nav, URL_V1, { csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'at-planning' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.onglets && Sim.commandes); await attendre(page, 400);
    const liste = await page.evaluate(() => Sim.commandes.ordre());
    assert.ok(Array.isArray(await page.evaluate(() => Sim.ateliers.compagnies)) && liste.length >= 10, 'une unité avec sa liste : ' + liste.length + ' commandes');

    const versPlanning = async () => { await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await attendre(page, 400); };
    const ouvrirBarre = async b => {
      const s = `#at-planning .pg-ligne[data-equipe="${b.equipe}"] .pg-lot[data-lot="${b.lot}"]`;
      // Au clavier (une barre peut n'avoir que 2 px) : le focus sur la barre, Entrée ouvre son panneau.
      const ouvrir = async () => { await page.evaluate(q => document.querySelector(q).focus(), s); await page.keyboard.press('Enter'); await attendre(page, 300); };
      await ouvrir();
      if (await page.evaluate(() => document.getElementById('pg-panneau').dataset.genre) !== 'lot') await ouvrir();
      assert.equal(await page.evaluate(() => document.getElementById('pg-panneau').dataset.genre), 'lot', b.equipe + ' : le panneau de la barre');
    };
    const boutons = () => page.locator('#pg-panneau [data-pg-commande]').evaluateAll(bs => bs.map(b => [b.dataset.pgCommande, b.textContent.trim()]));

    /* ---- 1. une barre d'une commande : « Ouvrir la commande », sous « Ouvrir l'équipe » ---- */
    await versPlanning();
    const barres = await page.evaluate(BARRES);
    const une = barres.find(b => b.classes.length === 1 && liste.includes(b.classes[0]));
    assert.ok(une, 'une barre qui prépare une seule commande de la liste');
    await ouvrirBarre(une);
    assert.deepEqual(await boutons(), [[une.classes[0], 'Ouvrir la commande']], 'le panneau : « Ouvrir la commande »');
    const place = await page.evaluate(() => { const e = document.querySelector('#pg-panneau [data-pg-equipe]'), c = document.querySelector('#pg-panneau [data-pg-commande]');
      return { equipe: e.textContent.trim(), sous: c.getBoundingClientRect().top >= e.getBoundingClientRect().bottom - 1 }; });
    assert.deepEqual(place, { equipe: 'Ouvrir l’équipe', sous: true }, 'sous « Ouvrir l’équipe »');
    await page.locator('#pg-panneau [data-pg-commande]').click(); await attendre(page, 600);
    assert.deepEqual(await page.evaluate(COMMANDES), { page: 'mu-commandes', fiche: une.classes[0], visible: true, choisie: une.classes[0], vue: 'liste' }, '« Ouvrir la commande » mène à sa fiche');

    /* ---- 2. chaque barre : un bouton par commande de la liste, chacun vers la bonne fiche ---- */
    await versPlanning();
    const vues = new Set(); let sans = 0, plusieurs = 0;
    for (const b of barres) {
      const attendues = b.classes.filter(id => liste.includes(id));
      const cle = b.equipe + '|' + attendues.join(',');
      if (vues.has(cle) || (!attendues.length && sans >= 2)) continue;
      vues.add(cle); if (!attendues.length) sans++; if (attendues.length > 1) plusieurs++;
      await ouvrirBarre(b);
      const bs = await boutons();
      assert.deepEqual(bs.map(x => x[0]), attendues, b.equipe + ' ' + b.lot + ' : un bouton par commande de la liste');
      if (attendues.length === 1) assert.equal(bs[0][1], 'Ouvrir la commande');
      if (attendues.length > 1) assert.ok(bs.every(x => /^Ouvrir .+/.test(x[1]) && x[1] !== 'Ouvrir la commande'), 'plusieurs commandes : chacune nommée, ' + JSON.stringify(bs));
      if (!attendues.length) continue;
      const id = attendues[attendues.length - 1];
      await page.locator(`#pg-panneau [data-pg-commande="${id}"]`).click(); await attendre(page, 500);
      const c = await page.evaluate(COMMANDES);
      assert.deepEqual([c.page, c.fiche, c.visible, c.choisie], ['mu-commandes', id, true, id], b.equipe + ' : la fiche de ' + id);
      await versPlanning();
    }
    assert.ok(vues.size >= 4, vues.size + ' barres vérifiées');

    /* ---- 3. depuis le récap des temps ---- */
    await nav.aller(page, 'mu-commandes'); await attendre(page, 300);
    await page.locator(`${M} [data-co-vue="recap"]`).click(); await attendre(page, 400);
    assert.equal((await page.evaluate(COMMANDES)).vue, 'recap');
    await versPlanning(); await ouvrirBarre(une);
    await page.locator('#pg-panneau [data-pg-commande]').click(); await attendre(page, 600);
    assert.deepEqual(await page.evaluate(COMMANDES), { page: 'mu-commandes', fiche: une.classes[0], visible: true, choisie: une.classes[0], vue: 'liste' }, 'depuis le récap : la liste, sur la fiche');

    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('planning-commande-browser : ok — « Ouvrir la commande », sous « Ouvrir l’équipe », mène à la fiche de la commande (' + vues.size + ' barres, '
      + plusieurs + ' à plusieurs commandes, ' + sans + ' sans commande) ; depuis le récap des temps aussi');
  } finally { if (site) site.effacer(); await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
