/* Évolution 55 (e) — un nom de compagnie à espace, et la Synthèse quand le calcul s'arrête.
 *
 * 1. L'unité fictive, sa compagnie EST renommée « EST JET », un jour où elle ne part pas : la journée se calcule, avec les
 *    mêmes chiffres qu'avec « EST » ; la barre du haut dit « Calcul à jour ».
 * 2. Une commande vraiment mal écrite (« Est Jet/YC ») arrête le calcul : la Synthèse ne dit plus « aucune équipe ne
 *    prépare encore de commande » (l'unité en a), elle dit que le calcul est arrêté, et son bouton mène à « Contrôles ».
 * 3. Une unité sans équipe : la Synthèse dit ses mots d'avant.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 400) => page.waitForTimeout(ms);
const net = s => String(s || '').replace(/\s+/g, ' ').trim();
/** Les textes de la carte : son titre, sa phrase, son bouton. */
const textes = carte => carte.evaluate(c => [...c.querySelectorAll('b,p,button')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));

/** Un jour fictif où la compagnie EST ne part pas. */
const SANS_EST = '2031-03-04';
const JOUR = F.volsDatesCsv(3, '2031-03-03').split('\n').filter((l, i) => i === 0 || (l.startsWith(SANS_EST + ',') && l.split(',')[2] !== 'EST')).join('\n');
/** La sauvegarde et les vols fictifs, la compagnie EST renommée `nom` partout. */
function unite(nom) {
  let s = JSON.stringify(F.sauvegardeFictive()), csv = JOUR;
  if (nom !== 'EST') { s = s.split('"EST/').join('"' + nom + '/').split('"EST"').join('"' + nom + '"'); csv = csv.split(',EST,').join(',' + nom + ','); }
  return { sauvegarde: JSON.parse(s), csv };
}
const journee = page => page.evaluate(() => { const r = Sim.ateliers.resultat;
  return { ok: r.ok, lots: r.lots.length, indicateurs: r.indicateurs, compagnies: (Sim.ateliers.state.compagnies || []).map(c => c.nom) }; });

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    // 1. « EST », puis « EST JET », un jour où elle ne part pas : les mêmes chiffres.
    site = await F.charger(page, nav, URL_V1, { ...unite('EST'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok); await attendre(page);
    const est = await journee(page);
    await site.effacer(); site = null;
    site = await F.charger(page, nav, URL_V1, { ...unite('EST JET'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat); await attendre(page);
    const espace = await journee(page);
    assert.ok(espace.compagnies.includes('EST JET'), 'la liste porte « EST JET »');
    assert.equal(espace.ok, true, '« EST JET » sans vol ce jour-là : le calcul se fait');
    assert.deepEqual({ ...espace, compagnies: null }, { ...est, compagnies: null }, 'les mêmes chiffres qu’avec « EST »');
    assert.equal(await page.locator('#calcul-etat').getAttribute('data-etat'), 'ok', 'la barre du haut : « Calcul à jour »');

    // 2. Une commande mal écrite : le calcul s'arrête ; la Synthèse le dit, et mène à « Contrôles ».
    await page.evaluate(() => Sim.ateliers.changer(() => {
      const rb = Sim.ateliers.state.ateliers.find(a => a.id === 'rb');
      rb.lots = JSON.parse(JSON.stringify(rb.lots).split('EST JET/YC').join('Est Jet/YC'));
    }, ''));
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok === false); await attendre(page);
    assert.equal(await page.locator('#calcul-etat').getAttribute('data-etat'), 'arret', 'la barre du haut : « Calcul arrêté »');
    await nav.aller(page, 'j-chiffres'); await attendre(page);
    const carte = page.locator('#journee-chiffres .chiffres-vide');
    assert.ok(await carte.isVisible(), 'la carte de la Synthèse sans journée');
    const texte = net(await page.locator('#journee-chiffres').innerText());
    assert.equal(/aucune équipe ne prépare/i.test(texte), false, 'elle ne dit plus qu’aucune équipe ne prépare de commande : ' + texte);
    assert.deepEqual(await textes(carte), ['Rien à compter : le calcul est arrêté', 'Un point bloquant l’arrête : « Contrôles » dit lequel, et où le régler.', 'Voir les contrôles →']);
    await carte.getByRole('button', { name: 'Voir les contrôles →' }).click(); await attendre(page);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-pas', 'le bouton mène à « Contrôles »');
    assert.ok(await page.locator('#mu-pas .ct-niveau.bloquant .ct-point').count() >= 1, 'où le point bloquant se lit');
    await site.effacer(); site = null;

    // 3. Une unité sans équipe : les mots d'avant.
    await page.goto(URL_V1); await attendre(page);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitForFunction(() => window.Sim && Sim.ateliers && !localStorage.getItem('ory-demarrage-en-cours')); await attendre(page);
    await nav.aller(page, 'j-chiffres'); await attendre(page);
    assert.deepEqual(await textes(page.locator('#journee-chiffres .chiffres-vide')), ['Rien à compter pour l’instant', 'Aucune équipe ne prépare encore de commande.', 'Décrire votre unité →']);

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK compagnie-espace (évolution 55 e) : « EST JET » sans vol ce jour-là se calcule comme « EST » ; une commande mal écrite arrête le calcul, et la Synthèse le dit et mène à « Contrôles » ; sans équipe, ses mots d’avant');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
