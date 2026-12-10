'use strict';
/**
 * Évolution 39 — ce que partagent les tests navigateur des quatre vues de « Période » : ouvrir une unité fictive et un
 * programme daté fictif (tests/periode-vues-fictif.cjs) dans un thème, simuler la période, choisir une vue, mesurer une vue
 * au budget de la règle 8 (en haut et en bas de sa zone, au repos), et quelques écritures à la française.
 * Unité, vols, compagnies et équipes fictifs.
 */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs'), F = require('./plan-rejoue-fictif.cjs'), T = require('./periode-vues-fictif.cjs'), LC = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const VUES = ['ensemble', 'services', 'jours', 'calage'];
/** Une seconde au plus pour passer d'une vue à l'autre (règle 20). */
const SECONDE = 1000;
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const jourCourt = d => JOURS[new Date(d + 'T12:00:00Z').getUTCDay()] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7);
const net = s => String(s || '').replace(/\s+/g, ' ').trim();
const fr = (x, k = 0) => net((Math.round(x * 10 ** k) / 10 ** k + 0).toLocaleString('fr-FR', { maximumFractionDigits: k }));
/** Des minutes en heures, comme ailleurs dans l'outil : le nombre et son unité, à part (« 45 » « min », « 2 h 30 » « »,
 * « 375 » « h ») ; jamais de décimale, jamais de minutes au-delà de 59. */
function enDeux(min) {
  const m = Math.round(min || 0);
  if (!m) return ['0', 'h'];
  if (m < 60) return [String(m), 'min'];
  if (m < 600) return [Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'), ''];
  return [fr(m / 60), 'h'];
}
const heures = min => enDeux(min).filter(Boolean).join(' ');

function lancer() {
  return chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
}
/** Une unité, un programme de `jours` jours à partir du 01/03/2031, un thème : la page chargée sur « Période ». */
async function ouvrir(browser, unite, jours, theme, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const U = T.UNITES[unite];
  const site = await F.charger(page, nav, URL_V1, { sauvegarde: (o.sauvegarde || U.sauvegarde)(), csv: U.csv(jours, '2031-03-01'), pageId: 'j-periode' });
  // Le thème sombre, gardé comme l'outil le garde (« ory-ui-theme ») : il reste après un rechargement (RETOUCHE 51.1).
  if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; localStorage.setItem('ory-ui-theme', 'sombre'); });
  return { ctx, page, erreurs, site };
}
async function simuler(page) {
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(() => Sim.periode.etat() === 'a-jour', null, { timeout: 300000 });
  await page.evaluate(() => document.querySelectorAll('.notif .notif-fermer').forEach(b => b.click()));
  await page.waitForTimeout(200);
}
/** Choisir une vue à la souris. */
const vue = async (page, v) => { await page.locator('#pv-periode .pv-vues [data-pv="vue"][data-vue="' + v + '"]').click(); await page.waitForTimeout(150); };

/** Mesurer la vue au budget de la règle 8, en haut puis en bas de sa zone (l'en-tête et les vues restent en haut). */
async function budget(page, U, v, bilan) {
  const zone = '#journee-periode > .page-zone';
  const r = [];
  // Au repos : ni survol ni focus dans un graphique ou le calendrier (leurs bulles sont passagères).
  await page.mouse.move(1, 1); await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); }); await page.waitForTimeout(60);
  for (const ou of ['haut', 'bas']) {
    await page.evaluate(([z, ou]) => { const e = document.querySelector(z); e.scrollTop = ou === 'haut' ? 0 : e.scrollHeight; }, [zone, ou]); await page.waitForTimeout(120);
    const m = await LC.mesurer(page, 'j-periode');
    assert.deepEqual(m.ecart, {}, LC.dire(U + v + ', ' + ou, m));
    assert.ok(m.mesures.deplier === 0 && m.mesures.phrases <= 1, U + v + ', ' + ou + ' : ' + JSON.stringify(m.mesures));
    r.push(ou + ' ' + JSON.stringify(m.mesures));
    const tete = await page.evaluate(() => { const h = document.querySelector('#pv-periode .pv-haut').getBoundingClientRect(), z = document.querySelector('#journee-periode > .page-zone').getBoundingClientRect(); return h.top >= z.top - 1 && h.bottom <= z.bottom; });
    assert.ok(tete, U + v + ', ' + ou + ' : l’en-tête et les vues restent visibles');
  }
  await page.evaluate(z => { document.querySelector(z).scrollTop = 0; }, zone);
  bilan.push(U + v + ' au budget : ' + r.join(' ; '));
}

/**
 * Un calage appris et utilisé, sur l'unité ouverte : des mois passés fabriqués d'après sa propre période (le classeur
 * standard : les vols du programme, des heures qui suivent le travail simulé de la cuisine et de la plonge, et le bureau
 * hors simulation — tests/apprentissage-fictif.cjs), appris et gardé dans la page « Calage » ; la période simulée de
 * nouveau. Rend le calage gardé et le bilan.
 * RETOUCHE 51.1 : `o.mode` (« facteur » : un calage qui tient les seuils ; « sans lien » : des heures sans rapport avec le
 * travail, un calage qui ne les tient pas) ; `o.moisSeuls` : les mois passés ajoutés, aucun calage appris ni utilisé.
 */
async function utiliserUnCalage(page, site, unite, jours, o = {}) {
  const TB = require('../tableur.js'), AF = require('./apprentissage-fictif.cjs'), U = T.UNITES[unite], csv = U.csv(jours, '2031-03-01');
  const bilan = T.bilan(U.sauvegarde(), csv);
  await page.evaluate(c => localStorage.setItem('ory-calage-v1', JSON.stringify({ correspondance: c, decisions: {} })), AF.CORRESPONDANCE);
  await nav.recharger(page);
  const classeur = Buffer.from(TB.ecrireClasseur([{ nom: 'Vols', lignes: TB.lireCsv(csv) }, { nom: 'Heures', lignes: AF.heuresDuBilan(bilan, { mode: o.mode || 'facteur' }) }]));
  await nav.aller(page, 'rg-calage');
  await page.locator('#rg-calage [data-ca-action="ajouter"]').click();
  await page.locator('#ca-fichier').setInputFiles(site.fichier('classeur-fictif.xlsx', classeur));
  await page.locator('#rg-calage [data-ca-action="ajouter-mois"]').click();
  if (o.moisSeuls) {
    await page.waitForFunction(() => (Sim.calagePage.mois().liste || []).length > 0, null, { timeout: 60000 });
    await nav.aller(page, 'j-periode'); await simuler(page);
    return { calage: null, bilan: await page.evaluate(() => JSON.parse(JSON.stringify(Sim.periode.resultat.bilan))) };
  }
  await page.locator('#rg-calage [data-ca-action="nouveau"]').click();
  await page.waitForSelector('#rg-calage [data-ca-action="garder"]', { timeout: 300000 });
  await page.locator('#rg-calage [data-ca-action="garder"]').click();
  const garde = await page.evaluate(() => JSON.parse(localStorage.getItem('ory-calages-v1') || 'null'));
  assert.ok(garde && garde.utilise && garde.calages.some(c => c.id === garde.utilise), 'un calage gardé et utilisé');
  await nav.aller(page, 'j-periode'); await simuler(page);
  return { calage: garde.calages.find(c => c.id === garde.utilise), bilan: await page.evaluate(() => JSON.parse(JSON.stringify(Sim.periode.resultat.bilan))) };
}

module.exports = { nav, T, LC, URL_V1, VUES, SECONDE, jourCourt, net, fr, enDeux, heures, lancer, ouvrir, simuler, vue, budget, utiliserUnCalage };
