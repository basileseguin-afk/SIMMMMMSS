/* Évolution 38 (PROMPT 45f b) — un geste fait dans « Détails » se défait par ↶ et Ctrl+Z, et se refait par ↷.
 *
 * Les pages « Détails » (« Commandes », « Vols », « Stocks et retours », « Tout le détail ») jouent l'historique des
 * équipes, comme « Réglages » (évolution 37). Sur l'unité fictive (sans liste des compagnies ; son handling ôté d'un
 * chemin), un programme daté fictif de trois jours, à 1 366 × 768 :
 *   1. « Détails › Commandes » : une commande retirée dans sa fiche (« Commandes »), puis remise depuis « Détails »
 *      (« La remettre au programme ») ; ↶ défait la remise, ↷ la refait, Ctrl+Z la défait, Ctrl+Maj+Z la refait ; le
 *      « Annuler » de sa notification la défait toujours. Chaque fois, l'état des équipes, la liste « Retirées du
 *      programme » et l'état de sauvegarde (« Non sauvegardé », défait aussi) suivent ;
 *   2. sur les quatre pages « Détails », ↶ est allumé quand un geste reste à défaire ;
 *   3. « Détails › Vols », la carte du handling : « L'ajouter aux 1 chemin qui n'y passent pas » ; ↶ le défait, ↷ le
 *      refait, Ctrl+Z le défait ;
 *   4. en lecture seule, ni ↶ ni Ctrl+Z ne changent rien.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 450) => page.waitForTimeout(ms);
const DETAILS = ['at-repas', 'v-departs', 'j-stocks', 'j-details'];

/** L'unité fictive, sans liste des compagnies ; son handling (le service « quais ») ôté du chemin « sans-cuisine ». */
function unite() {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  delete st.compagnies;
  const p = st.parcours.find(x => x.id === 'sans-cuisine');
  p.noeuds = p.noeuds.filter(n => n !== 'quais'); p.liens = p.liens.filter(l => l.de !== 'quais' && l.vers !== 'quais');
  return s;
}

/** L'état des équipes (le texte de leur entrée) ; deux états se valent quand la sauvegarde ne les distingue pas. */
const etat = page => page.evaluate(() => JSON.stringify(Sim.ateliers.state));
const meme = (page, a, b) => page.evaluate(([x, y]) => x === y || !OrlyEtatSauvegarde.compte('ory-ateliers-v1', x, y), [a, b]);
const retirees = page => page.evaluate(() => Sim.ateliers.retirees.map(c => c.id).sort());
const sauvegarde = page => page.evaluate(() => OrlyEtatSauvegarde.lireEtat().etat);
const marquerSauvegarde = page => page.evaluate(() => { OrlyEtatSauvegarde.sauvegarde(); if (OrlyEtatSauvegarde.maj) OrlyEtatSauvegarde.maj(); });
const lacher = page => page.evaluate(() => document.activeElement && document.activeElement.blur());
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
/** ↶ ou ↷ : rate s'il est éteint. */
async function fleche(page, id, rate, quoi) {
  const b = page.locator(id);
  if (!(await b.isEnabled())) { rate.push(quoi + ' : ' + (id === '#btn-annuler' ? '↶' : '↷') + ' éteint'); return false; }
  await b.click(); await attendre(page); return true;
}
async function touches(page, k) { await lacher(page); await page.keyboard.press(k); await attendre(page); }

/** 1. et 2. « Détails › Commandes ». */
async function commandes(page) {
  const rate = [];
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  const id = await page.locator('#at-classes tbody th[data-classe]').first().getAttribute('data-classe');
  // Retirée dans sa fiche (« Commandes »).
  await page.locator(`#at-classes th[data-classe="${id}"] a.at-vers-fiche`).click(); await attendre(page, 350);
  await page.locator(`#mu-commandes .cf[data-cf="${id}"] [data-cf-action="retirer-programme"]`).click(); await attendre(page, 500);
  assert.ok((await retirees(page)).includes(id), id + ' : retirée du programme');
  const retiree = await etat(page);
  // Remise depuis « Détails › Commandes ».
  await nav.aller(page, 'at-repas'); await attendre(page, 300); await sansNotifs(page); await marquerSauvegarde(page);
  const remettre = page.locator(`#at-classes [data-at-action="classe-retablir"][data-classe="${id}"]`);
  assert.equal(await remettre.isVisible(), true, '« La remettre au programme » se lit dans « Détails › Commandes »');
  await remettre.click(); await attendre(page, 500);
  const remise = await etat(page);
  assert.ok(!(await retirees(page)).includes(id), id + ' : remise au programme');
  assert.ok(!(await meme(page, retiree, remise)), 'la remise change l’état des équipes');
  assert.equal(await sauvegarde(page), 'non-sauvegarde', 'remise : « Non sauvegardé »');
  /** Où en est la page : `retiree` (défaite) ou `remise` (refaite). */
  const est = async (attendu, quoi) => {
    const e = await etat(page), r = (await retirees(page)).includes(id), ligne = await page.locator(`#at-classes [data-at-action="classe-retablir"][data-classe="${id}"]`).count();
    const bon = attendu === 'retiree' ? [await meme(page, e, retiree), r, ligne > 0] : [await meme(page, e, remise), !r, ligne === 0];
    if (bon.some(x => !x)) rate.push(quoi + ' : attendu « ' + attendu + ' » (état, liste des retirées, « Détails » : ' + JSON.stringify(bon) + ')');
    const s = await sauvegarde(page);
    if (s !== 'non-sauvegarde') rate.push(quoi + ' : l’état de sauvegarde dit « ' + s + ' »');
  };
  if (await fleche(page, '#btn-annuler', rate, 'après la remise')) await est('retiree', '↶');
  if (await fleche(page, '#btn-retablir', rate, 'après ↶')) await est('remise', '↷');
  await touches(page, 'Control+z'); await est('retiree', 'Ctrl+Z');
  await touches(page, 'Control+Shift+z'); await est('remise', 'Ctrl+Maj+Z');
  // Le « Annuler » de la notification : comme avant.
  await touches(page, 'Control+z'); await sansNotifs(page);
  const encore = page.locator(`#at-classes [data-at-action="classe-retablir"][data-classe="${id}"]`);
  if (await encore.count()) {
    await encore.click(); await attendre(page, 500);
    await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page);
    await est('retiree', '« Annuler » de la notification');
  } else rate.push('« Annuler » de la notification : la commande n’est plus à remettre (Ctrl+Z n’a rien défait)');
  // 2. ↶ allumé sur les quatre pages « Détails » (le geste à défaire : la remise annulée, à refaire ; la retirée, à défaire).
  for (const p of DETAILS) {
    await nav.aller(page, p); await attendre(page, 250);
    if (!(await page.locator('#btn-annuler').isEnabled())) rate.push(p + ' : ↶ éteint, un geste reste à défaire');
  }
  return rate;
}

/** 3. « Détails › Vols » : la carte du handling. */
async function handling(page) {
  const rate = [];
  await nav.aller(page, 'v-departs'); await attendre(page, 300); await sansNotifs(page);
  const b = page.locator('#vols-handling [data-vh-action="brancher"]');
  assert.equal(await b.count(), 1, 'la carte du handling propose de l’ajouter au chemin qui n’y passe pas');
  assert.match(await b.innerText(), /L’ajouter aux 1 chemin qui n’y passent pas/);
  const avant = await etat(page);
  await b.click(); await attendre(page, 500);
  const apres = await etat(page);
  const passe = () => page.evaluate(() => Sim.ateliers.state.parcours.find(p => p.id === 'sans-cuisine').noeuds.includes('quais'));
  assert.equal(await passe(), true, 'le chemin passe par le handling');
  const est = async (attendu, quoi) => {
    const e = await etat(page), ok = await meme(page, e, attendu === 'avant' ? avant : apres), p = await passe();
    if (!ok || p !== (attendu === 'apres')) rate.push(quoi + ' : attendu « ' + attendu + ' »');
  };
  if (await fleche(page, '#btn-annuler', rate, 'handling')) await est('avant', 'handling, ↶');
  if (await fleche(page, '#btn-retablir', rate, 'handling, après ↶')) await est('apres', 'handling, ↷');
  await touches(page, 'Control+z'); await est('avant', 'handling, Ctrl+Z');
  if (!(await page.locator('#vols-handling [data-vh-action="brancher"]').count())) rate.push('handling, défait : la carte ne propose plus le geste');
  return rate;
}

/** 4. La lecture seule : ni ↶ ni Ctrl+Z ne changent rien. */
async function lectureSeule(page) {
  const rate = [];
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  const a = await etat(page);
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 400);
  for (const p of DETAILS) {
    await nav.aller(page, p); await attendre(page, 250);
    if (await page.locator('#btn-annuler').isEnabled()) rate.push('lecture seule, ' + p + ' : ↶ allumé');
    await touches(page, 'Control+z');
  }
  if (!(await meme(page, a, await etat(page)))) rate.push('lecture seule : Ctrl+Z a changé les équipes');
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 300);
  return rate;
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(), csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'at-repas' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.commandes);
    const rate = [...await commandes(page), ...await handling(page), ...await lectureSeule(page)];
    if (rate.length) console.log('ÉCHECS (' + rate.length + ')\n- ' + rate.join('\n- '));
    assert.deepEqual(rate, [], 'un geste fait dans « Détails » se défait par ↶ et Ctrl+Z, et se refait par ↷');
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('details-defaire-browser : ok (« Détails › Commandes » : remise, ↶, ↷, Ctrl+Z, Ctrl+Maj+Z, « Annuler » ; ↶ sur les quatre pages ; le handling ; la lecture seule)');
  } finally { if (site) await site.effacer(); await browser.close(); }
}
principal().catch(e => { console.error(e.message.split('\n')[0] + (process.env.PILE ? '\n' + e.stack : '')); process.exit(1); });
