/* Évolution 29 (e), PROMPT 43 — les captures de contrôle des pages « Lire » qui tiennent la charte, sur l'unité fictive
 * (tests/plan-rejoue-fictif.cjs) et sur la grande unité fictive (tests/grande-unite-fictive.cjs : 49 équipes, 10
 * compagnies, 37 commandes), un programme daté fictif de trois jours, aux deux tailles (1 366 × 768 et 1 920 × 1 080) et
 * dans les deux thèmes. Chaque page, et chaque panneau ouvert depuis elle :
 *   — la Synthèse ; le panneau d'un service ; « Tout le détail » ; les « ? » des chiffres et du tableau ;
 *   — En direct, « En ce moment » fermé ; le panneau « En ce moment » ;
 *   — le Planning ; le panneau d'une barre ; « Tableau des équipes » ; « ? » ;
 *   — la Période, avant et après « Simuler la période » (la vue d'ensemble), « Par service », « Jour par jour » (évolution
 *     39) ; le détail d'un jour ; « ? » (« Réel et calage », capturé
 *     jusqu'à l'évolution 32, est devenu la page « Calage » : tests/calage-page-browser.cjs la mesure) ;
 *   — Comparer, les essais A et B retenus ; « ? ».
 * Chaque capture est vérifiée : sa taille, le thème (le fond de la page et celui du menu), le panneau ouvert à l'écran, la
 * fenêtre et le menu qui ne défilent pas.
 * Les captures sont gardées hors du dépôt : dans $ORY_CAPTURES s'il est donné, sinon dans un dossier temporaire, dit à la
 * fin. Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const nav = require('./nav.cjs'), L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;

const dossier = process.env.ORY_CAPTURES ? path.resolve(process.env.ORY_CAPTURES) : fs.mkdtempSync(path.join(os.tmpdir(), 'ory-captures-e29-'));
fs.mkdirSync(dossier, { recursive: true });
/** Le visuel de chaque thème : le fond de la page, celui du menu. */
const THEMES = { clair: { fond: 'rgb(251, 248, 246)', menu: 'rgb(46, 15, 26)' }, sombre: { fond: 'rgb(22, 17, 19)', menu: 'rgb(30, 23, 25)' } };
const TAILLES = [[1366, 768], [1920, 1080]];
const UNITES = ['fictive', 'grande'];
/** Les vues de chaque contexte, dans l'ordre. */
const VUES = ['synthese', 'synthese-service', 'synthese-tout-le-detail', 'synthese-aide-chiffres', 'synthese-aide-tableau',
  'direct', 'direct-en-ce-moment',
  'planning', 'planning-barre', 'planning-tableau', 'planning-aide',
  'periode', 'periode-simulee', 'periode-services', 'periode-jours', 'periode-jour', 'periode-aide',
  'comparer', 'comparer-aide'];
/** La largeur et la hauteur d'un PNG, lues dans son en-tête (IHDR). */
const taillePng = f => { const b = fs.readFileSync(f); assert.equal(b.toString('latin1', 1, 4), 'PNG', f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
/** Dans la page : la fenêtre et le menu qui défilent, le thème. */
const LIRE = () => {
  const menu = document.querySelector('body>.barre'), defile = document.querySelector('.barre-defile');
  return { fenetre: [document.scrollingElement.scrollHeight - innerHeight, document.scrollingElement.scrollWidth - innerWidth],
    menuDeborde: defile ? defile.scrollHeight - defile.clientHeight : 0,
    fond: getComputedStyle(document.body).backgroundColor, menu: menu ? getComputedStyle(menu).backgroundColor : null, sombre: document.documentElement.dataset.theme === 'sombre' };
};
/** Un panneau ouvert, à l'écran : assez large, dans la largeur de la fenêtre, son haut visible. */
const OUVERT = sel => { const e = document.querySelector(sel); if (!e || e.hidden || !e.checkVisibility()) return false; const r = e.getBoundingClientRect();
  return r.width > 250 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.top < innerHeight - 100; };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const faites = [];
  try {
    for (const unite of UNITES) for (const [largeur, hauteur] of TAILLES) for (const theme of Object.keys(THEMES)) {
      const V = unite + ', ' + largeur + ' × ' + hauteur + ', thème ' + theme + ' : ';
      const ctx = await browser.newContext({ viewport: { width: largeur, height: hauteur }, reducedMotion: 'reduce' });
      const page = await ctx.newPage(), erreurs = [], vues = [];
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const attendre = (ms = 300) => page.waitForTimeout(ms);
      const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
      /** Une capture, vérifiée ; `panneau` : le sélecteur du panneau qui doit être ouvert, à l'écran. */
      const capturer = async (nom, panneau) => {
        await page.evaluate(() => document.querySelectorAll('.notif .notif-fermer').forEach(b => b.click()));
        await page.waitForFunction(() => !document.querySelector('.notifs .notif'));
        // La souris s'écarte (au pied du menu) : aucune bulle de survol ne cache la page.
        await page.mouse.move(4, hauteur - 4); await attendre(200);
        const m = await page.evaluate(LIRE);
        assert.equal(m.sombre, theme === 'sombre', V + nom + ' : le thème');
        assert.equal(m.fond, THEMES[theme].fond, V + nom + ' : le fond de la page');
        assert.equal(m.menu, THEMES[theme].menu, V + nom + ' : le fond du menu');
        assert.deepEqual(m.fenetre, [0, 0], V + nom + ' : la fenêtre ne défile pas');
        assert.ok(m.menuDeborde <= 0, V + nom + ' : le menu ne défile pas (' + m.menuDeborde + ' px de trop)');
        if (panneau) assert.equal(await page.evaluate(OUVERT, panneau), true, V + nom + ' : le panneau ' + panneau + ' est ouvert, à l’écran');
        // Les courbes de la Période se dessinent en entier dans leur cadre, même à côté d'un panneau ; rien ne déborde sur le côté.
        if (nom.startsWith('periode-')) assert.equal(await page.evaluate(() => [...document.querySelectorAll('#pv-periode .pvg-cadre')].every(t => [...t.querySelectorAll(':scope svg')]
          .every(s => s.getBoundingClientRect().width <= t.clientWidth + 1)) && document.getElementById('pv-periode').scrollWidth <= document.getElementById('pv-periode').clientWidth + 1),
          true, V + nom + ' : les courbes tiennent dans leur cadre, la période dans sa colonne');
        const f = path.join(dossier, 'e29-' + unite + '-' + largeur + '-' + theme + '-' + String(vues.length + 1).padStart(2, '0') + '-' + nom + '.png');
        await page.screenshot({ path: f });
        assert.deepEqual(taillePng(f), [largeur, hauteur], V + nom + ' : la taille de la capture');
        assert.ok(fs.statSync(f).size > 15000, V + nom + ' : une capture qui montre quelque chose');
        vues.push(nom); faites.push(f);
      };
      try {
        // Le thème, posé comme le fait son bouton, après la restauration de l'unité (elle l'efface).
        if (theme === 'sombre') { await page.evaluate(() => { localStorage.setItem('ory-ui-theme', 'sombre'); document.documentElement.dataset.theme = 'sombre'; }); await attendre(); }

        /* ---- la Synthèse ---- */
        await nav.aller(page, 'j-chiffres'); await page.waitForSelector('#bilan-journee .sy-table'); await attendre(500);
        await capturer('synthese');
        await page.locator('#bilan-journee .sy-table tbody tr[data-service] th').first().click(); await attendre();
        await capturer('synthese-service', '#bilan-journee .sy-panneau');
        await nav.toutLeDetail(page);
        await capturer('synthese-tout-le-detail', '#bilan-journee .sy-panneau');
        for (const q of ['aide-chiffres', 'aide-tableau']) {
          await page.locator(`#bilan-journee [data-sy="${q}"]`).click(); await attendre();
          await capturer('synthese-' + q, '#bilan-journee .sy-panneau');
        }
        await page.locator('#bilan-journee .sy-panneau [data-sy=fermer]').click(); await attendre();

        /* ---- En direct ---- */
        // L'entrée « En direct » du menu : la vue en relief (la vue à plat, qui garde son panneau, ne s'ouvre que par « Aller à… »).
        await nav.aller(page, 'j-plan', { relief: true, panneau: false }); await attendre(1200);
        assert.equal(await page.evaluate(() => document.getElementById('direct-panneau').checkVisibility()), false, V + '« En ce moment » fermé à l’arrivée');
        await capturer('direct');
        await page.locator('#btn-en-ce-moment').click(); await attendre(500);
        await capturer('direct-en-ce-moment', '#direct-panneau');
        await page.locator('#btn-en-ce-moment').click(); await attendre();

        /* ---- le Planning ---- */
        await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await attendre(500);
        await capturer('planning');
        const barre = page.locator('#at-planning .pg-cadre .pg-lot .pg-seg').first();
        await barre.scrollIntoViewIfNeeded(); await barre.click(); await attendre(400);
        await capturer('planning-barre', '#pg-panneau');
        for (const q of ['tableau', 'aide']) {
          await page.locator(`#at-planning [data-pg-panneau="${q}"]`).click(); await attendre(400);
          await capturer('planning-' + q, '#pg-panneau');
        }
        await page.locator('#pg-panneau [data-pg-fermer]').click(); await attendre();

        /* ---- la Période ---- */
        await nav.aller(page, 'j-periode'); await page.waitForSelector('#pv-periode .pv-etat'); await attendre(400);
        await capturer('periode');
        await page.locator('#journee-periode [data-pv=lancer]').click();
        await page.waitForFunction(() => Sim.periode.etat() === 'a-jour', null, { timeout: 180000 }); await attendre(500);
        await capturer('periode-simulee');
        await page.locator('#pv-periode .pv-vues [data-pv="vue"][data-vue="services"]').click(); await attendre();
        await capturer('periode-services');
        await page.locator('#pv-periode .pv-vues [data-pv="vue"][data-vue="jours"]').click(); await attendre();
        await capturer('periode-jours');
        await page.locator('#pv-periode tr[data-pv-jour] th').nth(1).click(); await attendre();
        await capturer('periode-jour', '#pv-panneau');
        await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await attendre();
        await capturer('periode-aide', '#pv-panneau');
        await page.locator('#pv-panneau [data-pv="fermer"]').click(); await attendre();

        /* ---- Comparer ---- */
        await nav.aller(page, 'j-comparer'); await attendre(400);
        await page.locator('#snap-a').click(); await attendre(200); await page.locator('#snap-b').click(); await attendre(300);
        await capturer('comparer');
        await page.locator('.panneau-compare .cmp-aide').click(); await attendre();
        await capturer('comparer-aide', '#cmp-panneau');

        assert.deepEqual(vues, VUES, V + 'chaque page et chaque panneau');
        assert.deepEqual(erreurs, [], V + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    assert.equal(faites.length, VUES.length * UNITES.length * TAILLES.length * 2, 'chaque vue, sur les deux unités, aux deux tailles, dans les deux thèmes');
    console.log('OK captures de l’évolution 29 : ' + faites.length + ' captures dans ' + dossier + ' — ' + VUES.length + ' vues (la Synthèse et ses quatre panneaux ; En direct et « En ce moment » ; le Planning, une barre, « Tableau des équipes », « ? » ; la Période avant et après la simulation, « Par service », « Jour par jour », un jour, « ? » ; Comparer et « ? »), sur l’unité fictive et la grande unité fictive, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : le thème, le panneau à l’écran, la fenêtre et le menu qui ne défilent pas');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
