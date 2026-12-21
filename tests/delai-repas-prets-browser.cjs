/* Évolution 52 (PROMPT 61) — l'heure où les repas doivent être prêts, dans la page.
 *
 * Sur l'unité fictive (tests/plan-rejoue-fictif.cjs), son handling passé en 24 h/24 : il charge deux compagnies, NORD et
 * SUD ; EST, une troisième, n'est pas chargée. À 1 366 × 768 :
 *   (a) 1. « Réglages › Horaires des vols » à 300 : la valeur se garde (l'entrée « ory-horaires-vols-v1 »), se relit après
 *          un rechargement et se défait par ↶ ; l'échéance de NORD devient « départ − 300 », plus tôt que ce que la
 *          tournée demandait ; le handling garde ses heures (ses vols, leur limite et l'échéance qu'il demande) ;
 *       4. les refus : 721 et 5 ; l'ancienne valeur revient, avec le message « Refusé : de 10 à 720 minutes avant le
 *          départ. », en moins de 12 mots ; rien n'entre dans l'historique.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const CLE = 'ory-horaires-vols-v1';
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const net = L.net;
const mots = s => net(s).split(' ').filter(Boolean).length;

/** L'unité fictive, son handling 24 h/24 : il charge NORD et SUD, pas EST. */
function unite() {
  const s = F.sauvegardeFictive(), h = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.type === 'handling');
  Object.assign(h, { handling24h: true, compagnies: ['NORD', 'SUD'] });
  return s;
}

/** Ce que la page montre, garde et calcule du délai. */
const lire = page => page.evaluate(c => {
  const r = Sim.ateliers.resultat, depart = cie => Math.min(...Sim.ateliers.args.vols.filter(v => v.cie === cie && (v.sens || 'DEP') === 'DEP').map(v => v.std));
  const ech = id => (r.parClasse[id] || {}).echeance;
  return { champ: document.getElementById('loadDelay').value, cfg: Sim.cfg.loadDelay, entree: JSON.parse(localStorage.getItem(c) || 'null'),
    nord: { echeance: ech('NORD/YC'), depart: depart('NORD') }, sud: { echeance: ech('SUD/YC'), depart: depart('SUD') }, est: { echeance: ech('EST/YC'), depart: depart('EST') },
    handling: JSON.stringify((r.vols || []).map(v => ({ id: v.id, limite: v.limite, echeance: v.echeanceCommandes }))) };
}, CLE);
const choisirHoraires = async page => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="horaires"]').click(); await attendre(page, 200); };
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
const notifs = async page => net(await page.locator('#notifs').innerText());
async function saisir(page, valeur) {
  const d = page.locator('#rg-modele #loadDelay');
  await d.click(); await d.fill(String(valeur)); await d.press('Tab'); await attendre(page, 700);
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(), csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);

    /* ==== (a) 1. à 300 : gardé, relu, défait ==== */
    await choisirHoraires(page);
    const a45 = await lire(page);
    assert.deepEqual([a45.champ, a45.cfg, a45.entree], ['45', 45, null], 'aux défauts');
    // À 45 min, la tournée de NORD demande plus tôt que le délai : son échéance est la sienne.
    assert.ok(a45.nord.echeance < a45.nord.depart - 45, 'à 45 min, la tournée de NORD : ' + JSON.stringify(a45.nord));
    assert.equal(a45.est.echeance, a45.est.depart - 45, 'EST, non chargée : le départ moins le délai');
    await sansNotifs(page);
    await saisir(page, 300);
    const a300 = await lire(page);
    assert.deepEqual([a300.champ, a300.cfg, a300.entree], ['300', 300, { schema: 'ory-horaires-vols', version: 1, decalage: 0, delaiChargement: 300 }], 'la valeur se garde');
    assert.match(await notifs(page), /Repas prêts 300 min avant le départ\./, 'la notification le dit');
    assert.equal(a300.nord.echeance, a300.nord.depart - 300, 'NORD : départ − 300, plus tôt que la tournée');
    assert.ok(a300.nord.echeance < a45.nord.echeance);
    assert.equal(a300.sud.echeance, a300.sud.depart - 300, 'SUD : départ − 300');
    assert.equal(a300.est.echeance, a300.est.depart - 300, 'EST : départ − 300');
    assert.equal(a300.handling, a45.handling, 'le handling garde ses heures : ses limites et l’échéance que demande sa tournée');
    // Il se défait par ↶ et se refait par ↷.
    await page.locator('#btn-annuler').click(); await attendre(page, 600);
    const defait = await lire(page);
    assert.deepEqual([defait.champ, defait.cfg, defait.entree, defait.nord.echeance], ['45', 45, null, a45.nord.echeance], '↶ : le délai d’avant, l’entrée part');
    await page.locator('#btn-retablir').click(); await attendre(page, 600);
    assert.deepEqual((await lire(page)).nord, a300.nord, '↷ : 300 encore');
    await nav.recharger(page); await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok); await attendre(page, 400);
    await choisirHoraires(page);
    const relu = await lire(page);
    assert.deepEqual([relu.champ, relu.cfg, relu.entree, relu.nord], [a300.champ, a300.cfg, a300.entree, a300.nord], 'relu après un rechargement');

    /* ==== (a) 4. les refus : 721, 5 ==== */
    for (const faux of [721, 5]) {
      await sansNotifs(page);
      await saisir(page, faux);
      const apres = await lire(page);
      assert.deepEqual([apres.champ, apres.cfg, apres.entree.delaiChargement], ['300', 300, 300], faux + ' : l’ancienne valeur revient');
      const dit = await notifs(page);
      assert.match(dit, /Refusé : de 10 à 720 minutes avant le départ\./, faux + ' : le message');
      assert.ok(mots('Refusé : de 10 à 720 minutes avant le départ.') < 12, 'moins de 12 mots');
    }
    // 720 se prend : 12 heures au plus. Un refus n'est pas entré dans l'historique : ↶ rend 300, la valeur d'avant 720.
    await saisir(page, 720);
    assert.deepEqual((await lire(page)).cfg, 720, '720 se prend');
    await page.locator('#btn-annuler').click(); await attendre(page, 600);
    const avant720 = await lire(page);
    assert.deepEqual([avant720.champ, avant720.cfg, avant720.entree.delaiChargement], ['300', 300, 300], '↶ : 300, les refus n’ont pas fait de pas');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK délai des repas prêts (évolution 52) : (a) 300 gardé, défait, refait, relu ; refus 721 et 5');
  } finally {
    if (site) await site.effacer();
    await browser.close();
  }
}

principal().catch(e => { console.error(e); process.exit(1); });
