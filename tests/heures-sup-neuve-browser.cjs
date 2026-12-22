/* Évolution 55 (c) — les heures sup sont permises dans une unité neuve.
 *
 * Décision du chef de projet : une équipe finit le lot qu'elle a commencé, dans la limite de 3 h de plus par personne.
 * 1. Une unité neuve (premier lancement, puis « Remettre l'outil à zéro ») naît avec « Une équipe qui n'a pas fini reste
 *    en heures supplémentaires » coché, plafond 3 h : « Réglages » le montre, et c'est son seul enregistrement à
 *    l'ouverture ; les rechargements suivants n'écrivent rien.
 * 2. Une unité au réglage coché, un lot qui dépasse d'un quart d'heure la présence de son équipe : il est fini, et compté
 *    en heures sup.
 *    Évolution 55 (d) : un lot qui dépasse de plus de 3 h n'est jamais fini : « Contrôles » le dit « Bloquant », et la case
 *    « Heures supplémentaires » de la Synthèse n'est pas verte, elle compte les commandes jamais finies ; aucun lecteur
 *    ne dit que le calcul s'est arrêté (il s'est fait).
 * 3. Une sauvegarde sans ce réglage, ou qui l'a décoché, se relit telle quelle : décoché ; une sauvegarde sans modèle,
 *    restaurée dans une unité neuve, aussi.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 400) => page.waitForTimeout(ms);
const pret = page => page.waitForFunction(() => window.Sim && Sim.ateliers && !localStorage.getItem('ory-demarrage-en-cours'));
const modele = page => page.evaluate(() => JSON.parse(localStorage.getItem('ory-modele-v1') || 'null'));
const DONNEES = () => { const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i);
  if (/^(ory|orly)-/.test(k) && !/^(ory-menu-pages(-vues)?|ory-service-ouvert|ory-graphes-sens|ory-demarrage-en-cours|ory-ui-.*)$/.test(k)) out[k] = localStorage.getItem(k); } return out; };

async function caseDesHeuresSup(page) {
  await nav.aller(page, 'rg-simulation'); await nav.reglage(page, '#rg-sim-heures-sup');
  const c = page.locator('#rg-sim-heures-sup [data-hs-actif]'), p = page.locator('#rg-sim-heures-sup [data-hs-plafond]');
  return { coche: await c.isChecked(), plafond: await p.inputValue() };
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    // 1. Une unité neuve : coché, 3 h ; un seul enregistrement, le modèle.
    await page.goto(URL_V1); await attendre(page);
    await page.evaluate(() => localStorage.clear()); await page.reload(); await pret(page); await attendre(page);
    assert.deepEqual(await caseDesHeuresSup(page), { coche: true, plafond: '3' }, 'une unité neuve : coché, plafond 3 h');
    assert.deepEqual((await modele(page)).heuresSup, { actif: true, plafond: 180 }, 'et enregistré');
    assert.deepEqual(Object.keys(await page.evaluate(DONNEES)).sort(), ['ory-modele-v1', 'ory-revision'], 'son seul enregistrement : le modèle');
    const ne = await page.evaluate(DONNEES);
    await page.reload(); await pret(page); await attendre(page);
    assert.deepEqual(await page.evaluate(DONNEES), ne, 'rechargée, rien ne s’écrit');
    // Remise à zéro : l'unité renaît, cochée.
    await page.evaluate(() => Sim.reglages.changer(() => { Sim.reglages.etat.heuresSup = { actif: false, plafond: 60 }; }, ''));
    await nav.aller(page, 'u-sauvegarde');
    await page.locator('#sauvegarde-zero').click(); await page.locator('dialog#question-remise[open]').waitFor();
    const recharge = page.waitForEvent('load'); await page.locator('dialog#question-remise [value=effacer]').click();
    await recharge; await pret(page); await attendre(page, 600);
    assert.deepEqual(await caseDesHeuresSup(page), { coche: true, plafond: '3' }, 'remise à zéro : de nouveau coché, 3 h');

    // 2. Le réglage coché, un lot qui dépasse d'un quart d'heure : fini, compté en heures sup.
    const coche = F.sauvegardeFictive();
    coche.contenu['ory-modele-v1'] = { ...coche.contenu['ory-modele-v1'], heuresSup: { actif: true, plafond: 180 } };
    site = await F.charger(page, nav, URL_V1, { sauvegarde: coche, csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    const eq = await F.faireDepasser(page, 15);
    await page.waitForFunction(i => { const v = Sim.ateliers.resultat.ateliers.find(a => a.id === i); return v && v.heuresSup > 0; }, eq.id, { timeout: 10000 });
    const v = await page.evaluate(i => { const r = Sim.ateliers.resultat, a = r.ateliers.find(x => x.id === i);
      return { hs: a.heuresSup, pasFinis: r.lots.filter(l => l.atelier === i && l.fin == null).length }; }, eq.id);
    assert.equal(v.pasFinis, 0, 'le lot qui dépasse est fini');
    assert.ok(v.hs >= 14 && v.hs <= 16, 'compté en heures sup : ' + v.hs + ' min');

    // 2 bis. Évolution 55 (d) : le même lot dépasse de plus de 3 h (le plafond) : jamais fini, bloquant, rien de vert.
    await F.retablirEquipe(page, eq);
    await page.waitForFunction(i => { const v = Sim.ateliers.resultat.ateliers.find(a => a.id === i); return v && !(v.heuresSup > 0); }, eq.id, { timeout: 10000 });
    await F.faireDepasser(page, 200);
    await page.waitForFunction(() => Sim.ateliers.resultat && OrlyReponses.jamaisFinies(Sim.ateliers.resultat).length > 0, null, { timeout: 10000 });
    const jamais = await page.evaluate(() => { const r = Sim.ateliers.resultat;
      return { ok: r.ok, n: OrlyReponses.jamaisFinies(r).reduce((k, p) => k + p.commandes.length, 0) }; });
    assert.equal(jamais.ok, true, 'le calcul se fait');
    await nav.aller(page, 'j-chiffres'); await attendre(page, 500);
    const hsCase = page.locator('#bilan-journee [data-chiffre="heures-sup"]');
    const precision = (await hsCase.locator('.sy-chiffre-p').innerText()).replace(/\s+/g, ' ').trim();
    assert.equal(await hsCase.getAttribute('data-ton'), 'retard', 'la case des heures sup n’est pas verte : le ton du retard');
    assert.equal(precision, jamais.n + (jamais.n > 1 ? ' commandes jamais finies' : ' commande jamais finie'), 'elle compte les commandes jamais finies');
    assert.equal(await page.locator('#bilan-journee [data-chiffre][data-ton="ok"]').filter({ hasText: /heures sup/i }).count(), 0, 'aucune case verte pour les heures sup');
    await nav.aller(page, 'mu-pas'); await attendre(page, 500);
    assert.match(await page.locator('#mu-pas .ct-niveau.bloquant').innerText(), /ne finit jamais|ne finissent jamais/, 'Contrôles : un point bloquant');
    assert.match(await page.locator('#mu-pas .ct-niveau.bloquant .ct-dit').innerText(), /n’est jamais finie\.$/, 'la phrase du niveau le dit');
    assert.equal(await page.locator('#mu-pas .ct-etat').getAttribute('data-ct-etat'), 'ok', 'Contrôles : le calcul est à jour, pas arrêté');
    assert.equal(await page.locator('#calcul-etat').getAttribute('data-etat'), 'ok', 'la barre du haut : « Calcul à jour »');
    await site.effacer(); site = null;

    // 3. Une sauvegarde sans le réglage : décoché. Puis une sauvegarde sans modèle, dans une unité neuve : décoché aussi.
    site = await F.charger(page, nav, URL_V1, { csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    assert.deepEqual(await caseDesHeuresSup(page), { coche: false, plafond: '3' }, 'une sauvegarde sans le réglage : décoché');
    await site.effacer(); site = null;
    const decoche = F.sauvegardeFictive();
    decoche.contenu['ory-modele-v1'] = { ...decoche.contenu['ory-modele-v1'], heuresSup: { actif: false, plafond: 120 } };
    await F.restaurer(page, nav, URL_V1, decoche);
    assert.deepEqual(await caseDesHeuresSup(page), { coche: false, plafond: '2' }, 'une sauvegarde qui l’a décoché : décoché');
    const sansModele = F.sauvegardeFictive(); delete sansModele.contenu['ory-modele-v1'];
    await F.restaurer(page, nav, URL_V1, sansModele);
    assert.equal(await modele(page), null, 'une sauvegarde sans modèle : le modèle né dans ce navigateur s’en va');
    assert.deepEqual(await caseDesHeuresSup(page), { coche: false, plafond: '3' }, 'et le réglage se lit décoché');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK heures-sup-neuve (évolution 55 c, d) : une unité neuve naît cochée, 3 h, et c’est son seul enregistrement ; un lot qui dépasse d’un quart d’heure est fini, en heures sup ; de plus de 3 h, jamais fini : bloquant, aucune case verte ; une sauvegarde sans le réglage, qui l’a décoché, ou sans modèle se relit décochée');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
