/* Évolution 55 (a) — une unité neuve ne subit pas les mises à niveau des sauvegardes d'avant.
 *
 * Constat (la base) : une unité neuve sans équipe d'armement, « Mettre en place le handling », puis recharger :
 * `migrerArmement` (sim.js) ajoute l'armement aux chemins ; des commandes n'ont plus d'équipe, des vols passent en retard.
 *
 * 1. Une unité neuve naît avec toutes les mises à niveau déjà faites (ateliers.js, MISES_A_NIVEAU).
 * 2. Le cas du dessus : les vols d'exemple, « Mettre en place le handling » ; les chemins et le résultat de la journée
 *    sont les mêmes après deux rechargements, puis après « Tout sauvegarder » et la restauration dans un navigateur vide.
 * 3. Une unité créée par la version d'avant (elle porte « sans-qr-dl », marqué à la première ouverture depuis le 02/10),
 *    son handling mis en place sans recharger : rechargée, elle n'est pas touchée non plus.
 * 4. Une vraie sauvegarde d'avant (sans aucune marque) est mise à niveau comme avant : l'armement entre dans ses chemins.
 * Vols d'exemple de l'outil, compagnies et équipes fictives. */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const nav = require('./nav.cjs');
const VolsExemple = require('./vols-exemple.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const MARQUES = ['robot-eco', 'armement-handling', 'handling-seul', 'sans-qr-dl', 'cf-depart'];
const attendre = (page, ms = 400) => page.waitForTimeout(ms);

/** Les chemins (leurs étapes) et la journée calculée : ce qu'une mise à niveau changerait. */
const etat = page => page.evaluate(() => {
  const st = Sim.ateliers.state, r = Sim.ateliers.resultat;
  return { chemins: (st.parcours || []).map(p => p.id + ':' + (p.noeuds || []).join('>')).sort(),
    equipes: st.ateliers.map(a => a.id + ':' + a.service + ':' + a.type).sort(),
    vols: (r.vols || []).map(v => v.id + ':' + v.etat + ':' + v.fin).join('|'), ok: r.ok,
    sansEquipe: (r.anomalies || []).filter(a => /personne|aucune équipe/i.test(a.message || '')).length };
});
const marques = page => page.evaluate(() => (Sim.ateliers.state.migrations || []).slice());

async function brancherLeHandling(page) {
  await nav.aller(page, 'v-departs'); await attendre(page, 250);
  await page.locator('#vols-handling [data-vh-action="brancher"]').click(); await attendre(page);
  await page.waitForFunction(() => Sim.ateliers.state.ateliers.some(a => a.type === 'handling'));
}
async function telecharger(page) {
  await nav.aller(page, 'u-sauvegarde');
  const dl = page.waitForEvent('download'); await page.locator('#sauvegarde-export').click();
  const d = await dl, f = await d.path();
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}
async function restaurer(page, sauvegarde) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-neuve-'));
  try {
    const f = path.join(dossier, 'unite.json'); fs.writeFileSync(f, JSON.stringify(sauvegarde));
    await page.evaluate(() => localStorage.clear()); await page.reload(); await attendre(page);
    await nav.aller(page, 'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(f);
    const recharge = page.waitForEvent('load'); await nav.repondre(page); await recharge; await page.waitForLoadState('load'); await attendre(page, 700);
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}
const recharger = async page => { await page.reload(); await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat); await attendre(page); };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  try {
    // 1. Une unité neuve : rien dans le navigateur.
    await page.goto(URL_V1); await attendre(page);
    await page.evaluate(() => localStorage.clear()); await recharger(page);
    assert.deepEqual((await marques(page)).sort(), MARQUES.slice().sort(), 'une unité neuve naît avec toutes ses mises à niveau');
    assert.equal(await page.evaluate(() => Sim.ateliers.state.ateliers.some(a => /armement/i.test(a.service))), false, 'aucune équipe d’armement');

    // 2. Les vols d'exemple, puis le handling mis en place.
    await page.evaluate(([cle, entree]) => localStorage.setItem(cle, entree), [VolsExemple.CLE, VolsExemple.ENTREE]); await recharger(page);
    await brancherLeHandling(page);
    const reference = await etat(page);
    assert.ok(reference.chemins.every(c => !/armement/.test(c)), 'le handling mis en place n’ajoute pas l’armement aux chemins');
    for (const n of [1, 2]) {
      await recharger(page);
      assert.deepEqual(await etat(page), reference, 'rechargement ' + n + ' : les mêmes chemins, la même journée');
    }
    const sauvegarde = await telecharger(page);
    assert.deepEqual(sauvegarde.contenu['ory-ateliers-v1'].migrations.slice().sort(), MARQUES.slice().sort(), 'la sauvegarde porte les marques');
    await restaurer(page, sauvegarde); await recharger(page);
    assert.deepEqual(await etat(page), reference, 'restaurée dans un navigateur vide : les mêmes chemins, la même journée');

    // 3. Une unité de la version d'avant : sa seule marque, « sans-qr-dl » (première ouverture), son handling pas rechargé.
    const davant = JSON.parse(JSON.stringify(sauvegarde));
    davant.contenu['ory-ateliers-v1'].migrations = ['sans-qr-dl'];
    await restaurer(page, davant); await recharger(page);
    assert.deepEqual(await etat(page), reference, 'une unité créée par la version d’avant n’est pas touchée');
    await recharger(page);
    assert.deepEqual(await etat(page), reference, 'ni au rechargement suivant');

    // 4. Une vraie sauvegarde d'avant : aucune marque. L'armement entre dans ses chemins, comme avant.
    const ancienne = JSON.parse(JSON.stringify(sauvegarde));
    delete ancienne.contenu['ory-ateliers-v1'].migrations;
    await restaurer(page, ancienne); await recharger(page);
    const misAJour = await etat(page);
    assert.ok(misAJour.chemins.some(c => /armement/.test(c)), 'une sauvegarde d’avant : l’armement entre dans ses chemins (' + misAJour.chemins.join(' ; ') + ')');
    assert.ok((await marques(page)).includes('armement-handling'), 'et l’état le retient');
    assert.ok(!(await marques(page)).includes('cf-depart'), '« cf-depart » ne vient qu’à une unité neuve');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK unite-neuve (évolution 55 a) : une unité neuve naît à jour ; le handling mis en place, deux rechargements, sauvegarde et restauration : les mêmes chemins, la même journée ; une unité de la version d’avant n’est pas touchée ; une sauvegarde d’avant est mise à niveau comme avant');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
