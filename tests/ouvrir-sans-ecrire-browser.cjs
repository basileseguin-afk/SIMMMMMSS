/* Évolution 55 (b) — ouvrir l'outil n'écrit rien.
 *
 * Constat (la base) : l'unité fictive et les vols d'exemple ; à chaque ouverture, `reporterEffectifs` (ateliers.js)
 * enregistrait l'effectif calculé dans `ory-ateliers-v1`, deux fois (d'abord sur des données encore partielles, puis
 * sur la journée entière) : la révision avançait de 2 sans aucun geste, et un second onglet figeait le premier.
 *
 * 1. Trois rechargements : aucune donnée du site écrite, la même révision.
 * 2. L'effectif calculé est toujours celui des équipes (l'état, ce qui est gardé, la sauvegarde) ; le nombre saisi
 *    (`personnesSaisies`) reste.
 * 3. Un second onglet ouvert : le premier enregistre encore, sans bandeau.
 * 4. Un vrai changement dans le second : le premier est averti (le garde de stockage.js ne s'affaiblit pas).
 * 5. Une sauvegarde d'avant, mise à niveau à l'ouverture : la mise à niveau s'écrit une fois, à la fin du démarrage.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const BANDEAU = '.donnees-changees';
const attendre = (page, ms = 400) => page.waitForTimeout(ms);

// Les données du site et leur révision, sans les préférences d'affichage (que chaque onglet écrit pour lui).
const DONNEES = () => { const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i);
  if (/^(ory|orly)-/.test(k) && !/^(ory-menu-pages(-vues)?|ory-service-ouvert|ory-graphes-sens|ory-demarrage-en-cours|ory-ui-.*)$/.test(k)) out[k] = localStorage.getItem(k); } return out; };
const pret = page => page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && !localStorage.getItem('ory-demarrage-en-cours'));
/** Ce que la page a écrit pendant son ouverture : les clés de données, relevées dès le premier script. */
const ECRITES = () => {
  const o = Storage.prototype.setItem; window.__ecrites = [];
  Storage.prototype.setItem = function (k, v) {
    if (/^(ory|orly)-/.test(k) && !/^(ory-menu-pages(-vues)?|ory-service-ouvert|ory-graphes-sens|ory-demarrage-en-cours|ory-ui-.*)$/.test(k) && this.getItem(k) !== String(v)) window.__ecrites.push(k);
    return o.call(this, k, v);
  };
};

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const A = await ctx.newPage(), erreurs = [];
  A.on('pageerror', e => erreurs.push('A : ' + e.message)); A.on('dialog', d => d.accept());
  try {
    // L'unité fictive, puis les vols d'exemple (le cas du constat).
    await F.restaurer(A, nav, URL_V1, F.sauvegardeFictive());
    await nav.aller(A, 'v-programme'); await A.locator('#vols-exemple').click();
    await A.waitForFunction(() => (Sim.dataCourante || []).length > 0); await attendre(A, 800);
    await A.addInitScript(ECRITES);

    // 1. Trois rechargements : rien d'écrit, la même révision.
    const avant = await A.evaluate(DONNEES);
    assert.ok(avant['ory-revision'], 'la révision existe');
    for (const n of [1, 2, 3]) {
      await A.reload(); await pret(A); await attendre(A);
      assert.deepEqual(await A.evaluate(() => window.__ecrites), [], 'rechargement ' + n + ' : aucune donnée écrite');
      assert.deepEqual(await A.evaluate(DONNEES), avant, 'rechargement ' + n + ' : les mêmes données, la même révision');
    }

    // 2. L'effectif calculé, partout le même ; le nombre saisi reste.
    const eff = await A.evaluate(() => {
      const garde = JSON.parse(localStorage.getItem('ory-ateliers-v1')).ateliers, r = Sim.ateliers.resultat.effectifs || {};
      return Sim.ateliers.state.ateliers.map(a => { const g = garde.find(x => x.id === a.id) || {};
        return { id: a.id, etat: a.personnes, garde: g.personnes, calcul: r[a.id] ? r[a.id].personnes : a.personnes, saisi: a.personnesSaisies ?? null, saisiGarde: g.personnesSaisies ?? null }; });
    });
    assert.ok(eff.some(e => e.saisi !== null), 'des équipes ont un effectif calculé, et gardent leur nombre saisi');
    for (const e of eff) {
      assert.equal(e.etat, e.calcul, e.id + ' : l’état porte l’effectif calculé');
      assert.equal(e.garde, e.etat, e.id + ' : ce qui est gardé aussi');
      assert.equal(e.saisiGarde, e.saisi, e.id + ' : le nombre saisi reste');
    }

    // 3. Un second onglet : le premier enregistre encore.
    const B = await ctx.newPage(); B.on('pageerror', e => erreurs.push('B : ' + e.message)); B.on('dialog', d => d.accept());
    await B.goto(URL_V1); await pret(B); await attendre(B, 600);
    assert.deepEqual(await A.evaluate(DONNEES), avant, 'le second onglet ouvert n’a rien écrit');
    await A.evaluate(() => Sim.ateliers.changer(() => { Sim.ateliers.state.ateliers[0].nom = 'Équipe de l’onglet A'; }, '')); await attendre(A, 600);
    assert.equal(await A.locator(BANDEAU).count(), 0, 'pas de bandeau dans le premier onglet');
    assert.equal(await A.evaluate(() => JSON.parse(localStorage.getItem('ory-ateliers-v1')).ateliers[0].nom), 'Équipe de l’onglet A', 'le premier onglet a enregistré');

    // 4. Un vrai changement dans le second (rechargé, à jour) : le premier est averti.
    await B.reload(); await pret(B); await attendre(B, 600);
    await B.evaluate(() => Sim.ateliers.changer(() => { Sim.ateliers.state.ateliers[0].nom = 'Équipe de l’onglet B'; }, ''));
    await A.waitForSelector(BANDEAU, { timeout: 5000 });
    assert.match(await A.locator(BANDEAU).innerText(), /Les données ont changé dans un autre onglet/);
    await B.close();

    // 5. Une sauvegarde d'avant (sans marque) : sa mise à niveau s'écrit une fois, à la fin du démarrage.
    const ancienne = F.sauvegardeFictive(); delete ancienne.contenu['ory-ateliers-v1'].migrations;
    await F.restaurer(A, nav, URL_V1, ancienne);
    await A.reload(); await pret(A); await attendre(A);
    const r0 = await A.evaluate(() => localStorage.getItem('ory-revision'));
    await A.reload(); await pret(A); await attendre(A);
    assert.deepEqual(await A.evaluate(() => window.__ecrites), [], 'une fois à jour, rien ne s’écrit plus');
    assert.equal(await A.evaluate(() => localStorage.getItem('ory-revision')), r0, 'la même révision');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK ouvrir-sans-ecrire (évolution 55 b) : trois rechargements sans rien écrire, la même révision ; l’effectif calculé partout le même, le nombre saisi gardé ; un second onglet ne fige pas le premier ; un vrai changement l’avertit');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
