/* Évolution 41 (PROMPT 45g c) — l'outil en ligne de commande joue la journée de la page, horaires des vols compris.
 *
 * Sur l'unité fictive restaurée avec ses horaires réglés (l'entrée « ory-horaires-vols-v1 » : décalage +10 min, repas
 * prêts 50 min avant le départ) et ses vols fictifs, à 1 366 × 768 :
 *   1. la page joue ces horaires ;
 *   2. « Tout sauvegarder », rejoué par outils/simuler-journee.cjs — avec le fichier des vols, puis avec les vols que la
 *      sauvegarde porte —, rend la journée de la page, octet pour octet ; l'outil dit les deux valeurs et leur source ;
 *   3. ce n'est pas la journée des défauts : options.json qui les donne l'emporte, valeur par valeur.
 * Unité, vols, compagnies et équipes fictifs ; aucune capture. */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const { spawnSync } = require('node:child_process');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const OUTIL = path.join(__dirname, '..', 'outils', 'simuler-journee.cjs');
const HORAIRES = { schema: 'ory-horaires-vols', version: 1, decalage: 10, delaiChargement: 50 };
const LIGNE = 'Horaires des vols joués : décalage +10 min (sauvegarde), repas prêts 50 min avant le départ (sauvegarde).';

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', acceptDownloads: true }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-horaires-outils-'));
  const fichier = (nom, texte) => { const f = path.join(dossier, nom); fs.writeFileSync(f, texte); return f; };
  const outil = (...a) => spawnSync(process.execPath, [OUTIL, ...a], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const s = F.sauvegardeFictive(); s.contenu['ory-horaires-vols-v1'] = HORAIRES;
  const site = await F.charger(page, nav, URL_V1, { sauvegarde: s, csv: F.volsCsv(), pageId: 'rg-simulation' });
  try {
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat);
    // 1. La page joue les horaires de la sauvegarde.
    assert.deepEqual(await page.evaluate(() => [Sim.cfg.shift, Sim.cfg.loadDelay]), [10, 50], 'la page a repris les horaires de la sauvegarde');
    // La journée de la page, une fois l'effectif calculé reporté dans les équipes (tests/journee-browser.cjs).
    const journee = await page.evaluate(() => { Sim.ateliers.calculer(); Sim.ateliers.calculer(); return JSON.stringify(Sim.ateliers.calculer()); });

    // 2. « Tout sauvegarder », rejoué par l'outil.
    await nav.aller(page, 'u-sauvegarde');
    const [t] = await Promise.all([page.waitForEvent('download'), page.locator('#sauvegarde-export').click()]);
    const sv = path.join(dossier, 'sauvegarde-page.json'); await t.saveAs(sv);
    const lu = JSON.parse(fs.readFileSync(sv, 'utf8'));
    assert.deepEqual(lu.contenu['ory-horaires-vols-v1'], HORAIRES, '« Tout sauvegarder » porte les horaires');
    assert.ok(lu.contenu['ory-vols-v1'], 'et les vols');
    const csv = fichier('vols-fictifs.csv', F.volsCsv());
    for (const [quoi, args] of [['avec le fichier des vols', [sv, csv]], ['avec les vols de la sauvegarde', [sv]]]) {
      const r = outil(...args);
      assert.equal(r.status, 0, quoi + ' : ' + r.stderr);
      assert.equal(JSON.stringify(JSON.parse(r.stdout).resultat), journee, quoi + ' : la journée de la page, octet pour octet');
      assert.equal(r.stderr.trim(), LIGNE, quoi + ' : les deux valeurs jouées, et leur source');
    }

    // 3. options.json l'emporte, valeur par valeur : aux défauts, ce n'est plus la journée de la page.
    const defauts = outil(sv, csv, fichier('options.json', JSON.stringify({ decalage: 0, delaiChargement: 45 })));
    assert.equal(defauts.status, 0, defauts.stderr);
    assert.notEqual(JSON.stringify(JSON.parse(defauts.stdout).resultat), journee, 'les horaires comptent');
    assert.equal(defauts.stderr.trim(), 'Horaires des vols joués : décalage 0 min (options.json), repas prêts 45 min avant le départ (options.json).');
    const moitie = outil(sv, csv, fichier('options-delai.json', JSON.stringify({ delaiChargement: 50 })));
    assert.equal(JSON.stringify(JSON.parse(moitie.stdout).resultat), journee, 'le même délai donné par options.json, le décalage de la sauvegarde');
    assert.equal(moitie.stderr.trim(), 'Horaires des vols joués : décalage +10 min (sauvegarde), repas prêts 50 min avant le départ (options.json).');

    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('horaires-outils-browser : ok (la page aux horaires de sa sauvegarde ; l’outil rend sa journée, octet pour octet, avec ou sans fichier de vols ; options.json l’emporte, valeur par valeur)');
  } finally { await site.effacer(); fs.rmSync(dossier, { recursive: true, force: true }); await browser.close(); }
}
principal().catch(e => { console.error(e.message.split('\n')[0] + (process.env.PILE ? '\n' + e.stack : '')); process.exit(1); });
