/* Retouche 45b.1 (c) — retirer une commande du programme depuis sa fiche, sur toute unité, avec ou sans liste des
 * compagnies. Sur l'unité fictive et un programme daté fictif de trois jours, à 1 366 × 768 :
 *   1. sans liste des compagnies (la liste ôtée de la sauvegarde fictive) : la fiche porte « Retirer du programme » et dit
 *      ce qu'il fait en moins de douze mots ; pas « Ôter de la liste ». Chaque commande de « Détails › Commandes »
 *      s'ouvre par son nom et se retire depuis sa fiche : elle quitte « Détails › Commandes », passe aux « Retirées du
 *      programme », et plus aucune équipe ne la prépare. La première : sa notification la nomme, en moins de douze mots
 *      (« ZEN · Économie retirée du programme. », évolution 43 d) ; son « Annuler » la rend, avec ses préparations ;
 *      retirée de nouveau, ↶ la rend et ↷ la retire, Ctrl+Z et Ctrl+Maj+Z aussi. Puis chacune se remet depuis « Chemins ». Une commande ajoutée sans vol
 *      (ZEN · Économie) quitte les commandes ajoutées, comme avant le prompt 45b : ↶ la rend ;
 *   2. avec la liste : deux gestes, chacun dit ce qu'il fait en moins de douze mots ; « Retirer du programme » la sort de
 *      la liste et coupe ses préparations ; « Ôter de la liste » la sort de la liste, ses équipes la gardent ; ↶ défait
 *      chacun, en un pas ;
 *   3. la fiche tient le budget de la règle 8, telle qu'elle s'ouvre, sur les deux unités.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
const mots = t => L.net(t).split(' ').filter(m => /[\p{L}\p{N}]/u.test(m)).length;

/** Les commandes de « Détails › Commandes » (la liste). */
async function commandesDuDetail(page) {
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  return page.locator('#at-classes tbody th[data-classe]').evaluateAll(t => t.map(x => x.dataset.classe));
}
/** Les équipes qui la préparent. */
const equipesDe = (page, id) => page.evaluate(i => Sim.ateliers.state.ateliers.filter(a => (a.lots || []).some(l => l.includes(i))).map(a => a.id).sort(), id);
const retirees = page => page.evaluate(() => Sim.ateliers.retirees.map(c => c.id).sort());
/** Sa fiche, ouverte par son nom dans « Détails › Commandes ». */
async function ouvrirFiche(page, id) {
  await nav.aller(page, 'at-repas'); await attendre(page, 250);
  await page.locator(`#at-classes th[data-classe="${id}"] a.at-vers-fiche`).click(); await attendre(page, 350);
  assert.equal(await page.evaluate(() => Sim.commandes.fiche && Sim.commandes.fiche.id), id, id + ' : sa fiche s’ouvre');
  return page.locator(`#mu-commandes .cf[data-cf="${id}"]`);
}
/** Un geste de la fiche : son bouton, ce qu'elle dit qu'il fait (moins de douze mots). */
async function geste(fiche, action) {
  const b = fiche.locator(`[data-cf-action="${action}"]`), dit = L.net(await fiche.locator(`[data-cf-dit="${action}"]`).textContent());
  assert.ok(mots(dit) < 12, action + ' : « ' + dit + ' », moins de douze mots');
  return { b, dit, mot: L.net(await b.textContent()) };
}

/** 1. Sans liste des compagnies. */
async function sansListe(page) {
  assert.equal(await page.evaluate(() => Sim.ateliers.compagnies), null, 'une unité sans liste des compagnies');
  const ids = await commandesDuDetail(page), deja = await retirees(page);
  assert.ok(ids.length >= 10, 'les commandes de « Détails › Commandes » : ' + ids.length);
  const avec = x => [...deja, ...x].sort();
  // 3. La fiche, telle qu'elle s'ouvre : le budget.
  let fiche = await ouvrirFiche(page, ids[0]);
  const m = await L.mesurer(page, 'fiche-commande');
  assert.deepEqual(m.ecart, {}, 'sans liste : ' + L.dire('fiche-commande', m));
  const g = await geste(fiche, 'retirer-programme');
  assert.equal(g.mot, 'Retirer du programme');
  assert.equal(g.dit, 'Sort du programme ; aucune équipe ne la prépare plus.');
  assert.equal(await fiche.locator('[data-cf-action="retirer"]').count(), 0, 'sans liste, pas « Ôter de la liste »');
  // La première : retirée, puis « Annuler » ; retirée de nouveau, ↶ puis ↷.
  const premiere = ids[0], equipes = await equipesDe(page, premiere);
  assert.ok(equipes.length > 0, premiere + ' : des équipes la préparent');
  await g.b.click(); await attendre(page, 500);
  assert.equal(await page.locator('#mu-commandes .cf').count(), 0, 'la fiche se ferme');
  assert.deepEqual(await retirees(page), avec([premiere]));
  assert.deepEqual(await equipesDe(page, premiere), [], 'plus aucune équipe ne la prépare');
  // Évolution 43 (PROMPT 46a d 2) : la notification dit ce qui vient d'être fait, par le nom de la commande, en moins de
  // 12 mots ; « Annuler » reste.
  const lib = await page.evaluate(i => MoteurProduction.libelleClasse(i), premiere);
  const notif = page.locator('#notifs .notif').filter({ hasText: lib + ' retirée du programme.' });
  assert.equal(await notif.count(), 1, 'la notification : « ' + lib + ' retirée du programme. »');
  assert.ok(mots(await notif.locator('.notif-texte').textContent()) < 12, 'la notification tient en moins de douze mots');
  await notif.locator('.notif-annuler').click(); await attendre(page, 500);
  assert.deepEqual(await retirees(page), deja, '« Annuler » la rend');
  assert.deepEqual(await equipesDe(page, premiere), equipes, 'avec ses préparations');
  fiche = await ouvrirFiche(page, premiere);
  await fiche.locator('[data-cf-action="retirer-programme"]').click(); await attendre(page, 500);
  await page.locator('#btn-annuler').click(); await attendre(page, 500);
  assert.deepEqual([await retirees(page), await equipesDe(page, premiere)], [deja, equipes], '↶ la rend, avec ses préparations');
  await page.locator('#btn-retablir').click(); await attendre(page, 500);
  assert.deepEqual(await retirees(page), avec([premiere]), '↷ la retire');
  // Ctrl+Z la rend aussi, Ctrl+Maj+Z la retire (évolution 43 d, tests 3).
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Control+z'); await attendre(page, 500);
  assert.deepEqual([await retirees(page), await equipesDe(page, premiere)], [deja, equipes], 'Ctrl+Z la rend, avec ses préparations');
  await page.keyboard.press('Control+Shift+z'); await attendre(page, 500);
  assert.deepEqual(await retirees(page), avec([premiere]), 'Ctrl+Maj+Z la retire');
  // Chacune des autres, depuis sa fiche. Une commande ajoutée (sans vol) quitte les commandes ajoutées : ↶ la rend.
  const ajoutees = await page.evaluate(() => (Sim.ateliers.state.ajoutees || []).map(c => MoteurProduction.idClasse(c.cie, c.cabine)));
  for (const id of ids.slice(1)) {
    fiche = await ouvrirFiche(page, id);
    await fiche.locator('[data-cf-action="retirer-programme"]').click(); await attendre(page, 400);
    assert.deepEqual(await equipesDe(page, id), [], id + ' : plus aucune équipe ne la prépare');
    if (!ajoutees.includes(id)) { assert.ok((await retirees(page)).includes(id), id + ' : retirée du programme'); continue; }
    // (↶ vaut pour la page où l'on est : « Commandes », où la fiche s'est fermée.)
    assert.equal(await page.evaluate(i => Sim.ateliers.classesCalculees.some(c => c.id === i), id), false, id + ' : elle quitte « Détails › Commandes »');
    assert.equal(await page.evaluate(i => (Sim.ateliers.state.ajoutees || []).some(c => MoteurProduction.idClasse(c.cie, c.cabine) === i), id), false, id + ' : elle quitte les commandes ajoutées');
    await page.locator('#btn-annuler').click(); await attendre(page, 500);
    assert.ok((await commandesDuDetail(page)).includes(id), id + ' : ↶ la rend');
  }
  const avecVols = ids.filter(id => !ajoutees.includes(id));
  assert.ok(ajoutees.length < ids.length, 'des commandes avec des vols');
  assert.deepEqual(await retirees(page), avec(avecVols), 'toutes retirées');
  assert.deepEqual((await commandesDuDetail(page)).sort(), ajoutees.filter(id => ids.includes(id)).sort(), '« Détails › Commandes » ne montre plus qu’elles');
  // Chacune se remet depuis « Chemins » (« Commandes exclues et ajoutées » ; depuis le PROMPT 45c e, la vue « Commandes
  // retirées » de la fiche d'un chemin).
  await nav.aller(page, 'mu-flux'); await attendre(page, 400);
  await nav.sectionChemin(page, 'commandes');
  for (const id of avecVols) {
    await page.locator(`#mu-flux [data-at-action="classe-retablir"][data-classe="${id}"]`).click(); await attendre(page, 300);
    assert.ok(!(await retirees(page)).includes(id), id + ' : remise depuis « Chemins »');
  }
  assert.deepEqual((await commandesDuDetail(page)).sort(), ids.slice().sort(), 'toutes de retour dans « Détails › Commandes »');
}

/** 2. Avec la liste des compagnies. */
async function avecListe(page) {
  const classesDe = (cie) => page.evaluate(n => Sim.ateliers.compagnies.find(c => c.nom === n).classes.slice(), cie);
  const ids = await commandesDuDetail(page), id = ids.find(x => x.startsWith('SUD/')) || ids[0], cie = id.slice(0, id.lastIndexOf('/')), cab = id.slice(id.lastIndexOf('/') + 1);
  const equipes = await equipesDe(page, id), classes = await classesDe(cie);
  assert.ok(equipes.length > 0 && classes.includes(cab), id + ' : dans la liste, préparée');
  let fiche = await ouvrirFiche(page, id);
  const m = await L.mesurer(page, 'fiche-commande');
  assert.deepEqual(m.ecart, {}, 'avec la liste : ' + L.dire('fiche-commande', m));
  const p = await geste(fiche, 'retirer-programme'), o = await geste(fiche, 'retirer');
  assert.deepEqual([p.mot, p.dit], ['Retirer du programme', 'Sort de la liste ; aucune équipe ne la prépare plus.']);
  assert.deepEqual([o.mot, o.dit], ['Ôter de la liste', 'Sort de la liste ; ses équipes gardent sa préparation.']);
  // « Retirer du programme » : hors de la liste, plus aucune équipe ne la prépare ; ↶ (sur « Commandes », où la fiche
  // s'est fermée) défait tout, en un pas.
  await p.b.click(); await attendre(page, 600);
  assert.ok(!(await classesDe(cie)).includes(cab), 'elle sort de la liste');
  assert.deepEqual(await equipesDe(page, id), [], 'plus aucune équipe ne la prépare');
  assert.equal(await page.evaluate(i => Sim.ateliers.classesCalculees.some(c => c.id === i), id), false, 'elle quitte « Détails › Commandes »');
  await page.locator('#btn-annuler').click(); await attendre(page, 600);
  assert.deepEqual([await classesDe(cie), await equipesDe(page, id)], [classes, equipes], '↶ la rend, en un pas');
  // « Ôter de la liste » : hors de la liste ; ses équipes la gardent ; ↶ la rend.
  fiche = await ouvrirFiche(page, id);
  await fiche.locator('[data-cf-action="retirer"]').click(); await attendre(page, 600);
  assert.ok(!(await classesDe(cie)).includes(cab), 'elle sort de la liste');
  assert.deepEqual(await equipesDe(page, id), equipes, 'ses équipes gardent sa préparation');
  assert.equal(await page.evaluate(i => Sim.ateliers.classesCalculees.some(c => c.id === i), id), false, 'elle quitte « Détails › Commandes »');
  await page.locator('#btn-annuler').click(); await attendre(page, 600);
  assert.deepEqual(await classesDe(cie), classes, '↶ la rend');
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    for (const liste of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const s = F.sauvegardeFictive();
      if (!liste) delete s.contenu['ory-ateliers-v1'].compagnies;
      const site = await F.charger(page, nav, URL_V1, { sauvegarde: s, csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'at-repas' });
      await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.commandes);
      if (liste) await avecListe(page); else await sansListe(page);
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    console.log('commande-retirer-browser : ok');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e); process.exit(1); });
