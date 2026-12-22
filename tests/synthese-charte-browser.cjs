/* Évolution 29 (a), PROMPT 43 — la Synthèse tient la charte, à huit colonnes ; rien ne se perd.
 *
 * Sur l'unité fictive et sur la grande unité fictive (49 équipes, 10 compagnies, 37 commandes), un programme daté de trois
 * jours, à 1 366 × 768 :
 *   1. la page tient le budget de la règle 8 sans dette (la mesure de tests/charte-budget-browser.cjs) ;
 *   2. en tête : la phrase de la page, « Exporter », et un seul bouton plein, « Voir la journée en direct » ; quatre chiffres,
 *      dans leur ordre, chacun avec sa ligne de précision ; aucune section à déplier ;
 *   3. le tableau « Service par service » a huit colonnes, dans cet ordre ; chaque rangée garde ses cases d'avant ;
 *   4. pour chaque service, le pic, les personnes sans travail et l'attente d'un arrivage lus dans son panneau sont ceux que
 *      la page montrait à la base (tests/lire-base.attendu.json), avec ce que disait leur survol ;
 *   5. le panneau s'ouvre (Entrée) et se ferme (Échap) au clavier, le focus revient à la rangée ; la page mère reste
 *      visible, le panneau à côté ;
 *   6. « Tout le détail » montre les phrases, les cartes, les notes et la courbe d'avant ; le « ? » du tableau, son aide ;
 *   7. « Exporter » donne le classeur de la journée : les mêmes feuilles et les mêmes colonnes qu'à la base.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const SV = require('../synthese-vue.js');
const T = require('../tableur.js');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const COLONNES = ['Service', 'Besoin', 'Présents', 'Écart', 'Matin', 'Après-midi', 'Occupation', 'Fin et heures sup'];
const CHIFFRES = ['Vols chargés à l’heure', 'Personnes dans la journée', 'Heures supplémentaires', 'Où ça coince'];
const attendre = (page, ms = 250) => page.waitForTimeout(ms);

/** Ce que montre le panneau ouvert. */
const PANNEAU = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), a = document.querySelector('#bilan-journee .sy-panneau');
  if (!a || a.hidden) return null;
  const m = c => { const d = a.querySelector('[data-sy-mesure="' + c + '"]'); return d ? { valeur: n(d.querySelector('.sy-p-valeur').textContent), detail: n((d.querySelector('.sy-p-detail') || {}).textContent) } : null; };
  return { titre: n(a.querySelector('.sy-p-titre').textContent), pic: m('pic'), sans: m('sans'), arrivage: m('arrivage') };
};

async function verifierUnite(page, unite) {
  const U = ' (' + unite + ')', base = L.BASE.synthese[unite];
  // 1. Le budget, sans dette.
  const m = await L.mesurer(page, 'j-chiffres');
  assert.deepEqual(m.ecart, {}, L.dire('j-chiffres' + U, m));
  assert.equal(m.mesures.deplier, 0, 'aucune section à déplier' + U);
  // 2. La tête et les quatre chiffres.
  const tete = await page.evaluate(() => {
    const vu = e => !!e && e.getClientRects().length > 0 && e.checkVisibility();
    const pleins = [...document.querySelectorAll('#workspace button')].filter(vu).filter(b => getComputedStyle(b).backgroundColor === getComputedStyle(document.querySelector('.sy-en-direct')).backgroundColor && b.matches('.sy-en-direct, .btn-play'));
    return { intro: (document.querySelector('.sy-intro') || {}).textContent, introVue: vu(document.querySelector('.sy-intro')), ancienne: vu(document.getElementById('view-intro')),
      exporter: vu(document.querySelector('.sy-exporter')), direct: vu(document.querySelector('.sy-en-direct')), pleins: pleins.map(b => b.textContent.trim()),
      chiffres: [...document.querySelectorAll('#bilan-journee .sy-chiffre')].map(c => ({ titre: c.querySelector('dt').textContent, valeur: c.querySelector('.sy-chiffre-v').textContent, precision: c.querySelector('.sy-chiffre-p').textContent })),
      details: document.querySelectorAll('#journee-chiffres details').length };
  });
  assert.equal(tete.intro, 'La journée de vols, en une page');
  assert.ok(tete.introVue && !tete.ancienne, 'la phrase de la page remplace l’intro d’avant' + U);
  assert.ok(tete.exporter && tete.direct, '« Exporter » et « Voir la journée en direct » en tête' + U);
  assert.deepEqual(tete.pleins, ['Voir la journée en direct'], 'un seul bouton plein' + U);
  assert.deepEqual(tete.chiffres.map(c => c.titre), CHIFFRES, 'les quatre chiffres, dans leur ordre' + U);
  for (const c of tete.chiffres) assert.ok(c.valeur.trim() && c.precision.trim() && (c.precision.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length < 12, c.titre + ' : une valeur, une précision courte' + U);
  assert.equal(tete.details, 0, 'la page n’a plus de section à déplier' + U);
  // Les chiffres disent ce que disaient les phrases de tête : « Il faut N personnes, P sont présentes ».
  const [faut, presentes] = /Il faut (\S+) personnes?, (\S+) (?:sont|est) présente/.exec(base.tete[0]).slice(1);
  assert.equal(tete.chiffres[1].valeur, presentes, 'les présents de la phrase d’avant' + U);
  assert.ok(tete.chiffres[1].precision === 'il en faut ' + faut || tete.chiffres[1].precision.startsWith('il en faut ' + faut + ' ;'), 'le besoin de la phrase d’avant' + U);
  // « Où ça coince » : le service des réponses (le goulot dont un arrivage attend le plus), nommé par la carte d'avant.
  const oc = await page.evaluate(() => { const x = OrlySyntheseVue.ouCaCoince(Sim.reponses()); return x ? x.g.nom : null; });
  if (oc) { assert.ok(tete.chiffres[3].valeur.startsWith(oc), 'où ça coince : ' + oc + U); assert.ok(base.cartes[0].texte.includes(oc), oc + ' : un service que la carte d’avant nommait' + U); }
  else assert.equal(tete.chiffres[3].valeur, 'rien ne coince');
  // 3. Le tableau : huit colonnes, dans cet ordre ; chaque rangée garde ses cases d'avant.
  assert.deepEqual(await page.locator('#bilan-journee .sy-table thead th').allTextContents(), COLONNES);
  assert.deepEqual(SV.COLONNES, COLONNES);
  const rangs = await page.evaluate(() => [...document.querySelectorAll('#bilan-journee .sy-table tbody tr')].map(tr => ({ service: tr.dataset.service, jour: +tr.dataset.jour,
    cases: [...tr.cells].map(c => { const x = c.cloneNode(true); x.querySelectorAll('.sr-only').forEach(s => s.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); }) })));
  assert.deepEqual(rangs.map(r => r.service + '|' + r.jour), base.lignes.map(l => l.service + '|' + l.jour), 'les mêmes rangées, dans le même ordre' + U);
  rangs.forEach((r, i) => {
    const g = base.lignes[i].gardees;
    // Évolution 55 (g) : un service à effectif constant (« non mesuré ») ne compte aucun temps : son occupation se lit « — »,
    // plus « 0 % ».
    const occupation = g.besoin === 'non mesuré' && g.occupation === '0 %' ? '—' : g.occupation;
    assert.deepEqual(r.cases, [base.lignes[i].nom, g.besoin, g.presents, g.ecart, g.matin, g.apresMidi, occupation, g.fin], r.service + ' : les cases d’avant' + U);
  });
  // 4. Chaque service : son panneau dit ce que la page montrait à la base.
  for (const l of base.lignes) {
    await page.locator(`#bilan-journee .sy-table tr[data-service="${l.service}"][data-jour="${l.jour}"] th`).click(); await attendre(page, 120);
    const p = await page.evaluate(PANNEAU);
    assert.ok(p, l.service + ' : un clic sur la rangée ouvre son panneau' + U);
    assert.equal(p.pic.valeur, l.pic, l.service + ' : le pic au travail' + U);
    assert.equal(p.sans.valeur, l.sans, l.service + ' : les personnes sans travail' + U);
    assert.equal(p.sans.detail, l.sansDetail, l.service + ' : ce que disait le survol des personnes sans travail' + U);
    assert.equal(p.arrivage.valeur, l.arrivage, l.service + ' : l’attente d’un arrivage' + U);
    assert.equal(p.arrivage.detail, l.arrivageDetail, l.service + ' : ce que disait le survol de l’attente' + U);
  }
  // La page mère reste visible, le panneau à côté ; le budget tient aussi panneau ouvert (sans section à déplier).
  const cote = await page.evaluate(() => { const t = document.querySelector('#bilan-journee .sy-table').getBoundingClientRect(), a = document.querySelector('#bilan-journee .sy-panneau').getBoundingClientRect();
    return { table: t.width > 300 && t.top < innerHeight && t.bottom > 0, aCote: a.left >= t.right - 1, panneauVu: a.width > 250 && a.top < innerHeight }; });
  assert.deepEqual(cote, { table: true, aCote: true, panneauVu: true }, 'le panneau s’ouvre à côté, la page mère reste visible' + U);
  const ouvert = await L.mesurer(page, 'j-chiffres');
  assert.equal(ouvert.mesures.deplier, 0, 'panneau ouvert : rien à déplier' + U);
  assert.ok(ouvert.mesures.boutons <= 12, 'panneau ouvert : 12 boutons au plus' + U + ' ' + JSON.stringify(ouvert.detail.boutons));
  // Le même clic referme.
  await page.locator(`#bilan-journee .sy-table tr[data-service="${base.lignes[base.lignes.length - 1].service}"] th`).click(); await attendre(page, 120);
  assert.equal(await page.evaluate(PANNEAU), null, 'le même clic referme le panneau' + U);
  // 5. Au clavier : Entrée ouvre, Échap ferme ; le focus revient à la rangée.
  const l0 = base.lignes[1], sel = `#bilan-journee .sy-table tr[data-service="${l0.service}"][data-jour="${l0.jour}"]`;
  await page.locator(sel).focus(); await page.keyboard.press('Enter'); await attendre(page, 120);
  const clavier = await page.evaluate(s => ({ ouvert: !document.querySelector('#bilan-journee .sy-panneau').hidden, choisie: document.querySelector(s).getAttribute('aria-current'),
    focus: !!document.activeElement.closest('.sy-panneau') }), sel);
  assert.deepEqual(clavier, { ouvert: true, choisie: 'true', focus: true }, 'Entrée ouvre le panneau, le focus y va' + U);
  await page.keyboard.press('Escape'); await attendre(page, 120);
  assert.deepEqual(await page.evaluate(s => ({ ouvert: !document.querySelector('#bilan-journee .sy-panneau').hidden, focus: document.activeElement === document.querySelector(s) }), sel),
    { ouvert: false, focus: true }, 'Échap ferme le panneau, le focus revient à la rangée' + U);
  // La rangée s'atteint par Tab.
  assert.equal(await page.locator(sel).getAttribute('tabindex'), '0');
  // 6. « Tout le détail » : les phrases, les cartes, les notes, la courbe d'avant.
  await page.locator('#bilan-journee [data-sy=detail]').click(); await attendre(page, 300);
  const detail = await page.evaluate(() => {
    const n = s => String(s || '').replace(/\s+/g, ' ').trim(), a = document.querySelector('#bilan-journee .sy-panneau');
    return { tete: [...a.querySelectorAll('.sy-tete p')].map(e => n(e.textContent)), cartes: [...a.querySelectorAll('.sy-carte')].map(e => ({ titre: e.getAttribute('aria-label'), texte: n(e.textContent) })),
      notes: [...a.querySelectorAll('.sy-note')].map(e => n(e.textContent)), courbe: (a.querySelector('.sy-courbe-svg') || { getAttribute: () => null }).getAttribute('aria-label'),
      courbeLarge: (() => { const s = a.querySelector('.sy-courbe-svg'), t = a.querySelector('.sy-trace'); return s && Math.abs(s.getBoundingClientRect().width - t.getBoundingClientRect().width) <= 2; })(),
      pressed: document.querySelector('#bilan-journee [data-sy=detail]').getAttribute('aria-pressed'),
      parService: [...a.querySelectorAll('.sy-p-table tbody tr')].map(tr => [...tr.cells].map(c => n(c.textContent))) };
  });
  assert.deepEqual(detail.tete, base.tete, '« Tout le détail » : les phrases de tête d’avant' + U);
  assert.deepEqual(detail.cartes, base.cartes, '« Tout le détail » : les cartes d’avant' + U);
  assert.deepEqual(detail.notes, base.notes, '« Tout le détail » : ce qu’une ligne ne compte pas' + U);
  assert.equal(detail.courbe, base.courbe, '« Tout le détail » : la courbe de la journée' + U);
  assert.ok(detail.courbeLarge, 'la courbe à la largeur du panneau' + U);
  assert.equal(detail.pressed, 'true');
  assert.deepEqual(detail.parService, base.lignes.map(l => [l.nom, l.pic, l.sans, l.arrivage]), '« Tout le détail » : par service, le pic, les personnes sans travail, l’attente' + U);
  // Le « ? » du tableau : son aide, dans le même panneau (jamais un panneau dans un panneau).
  await page.locator('#bilan-journee [data-sy=aide-tableau]').click(); await attendre(page, 150);
  const aide = await page.evaluate(() => ({ n: document.querySelectorAll('#bilan-journee .sy-panneau').length, legende: (document.querySelector('#bilan-journee .sy-panneau .sy-legende') || {}).textContent,
    explique: (document.querySelector('#bilan-journee .sy-panneau .sy-explique-occ') || {}).textContent, detail: document.querySelector('#bilan-journee [data-sy=detail]').getAttribute('aria-pressed') }));
  assert.equal(aide.n, 1);
  assert.equal(L.net(aide.legende), base.legende, 'le « ? » du tableau : son aide d’avant' + U);
  assert.equal(L.net(aide.explique), base.explique);
  assert.equal(aide.detail, 'false', 'un seul panneau à la fois');
  await page.locator('#bilan-journee [data-sy=aide-chiffres]').click(); await attendre(page, 150);
  assert.match(await page.locator('#bilan-journee .sy-panneau').innerText(), /Où ça coince/);
  await page.locator('#bilan-journee .sy-panneau [data-sy=fermer]').click(); await attendre(page, 150);
  assert.equal(await page.evaluate(PANNEAU), null, '« Fermer » referme le panneau' + U);
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [], dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-synthese-charte-'));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', acceptDownloads: true });
    // La référence (tests/lire-base.attendu.json) date d'avant la règle d'enchaînement (évolution 31, qui joue par
    // défaut) : la page la joue coupée.
    await require('./enchainement-fictif.cjs').couperDansLaPage(ctx);
    const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    for (const unite of ['fictive', 'grande']) {
      const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
      if (unite === 'grande') assert.deepEqual(L.G.taille(), { equipes: 49, compagnies: 10, commandes: 37 }, 'la grande unité : au moins 40 équipes, 10 compagnies, 30 commandes');
      await verifierUnite(page, unite);
      if (unite === 'fictive') {
        // 7. « Exporter » : le classeur de la journée, les mêmes feuilles et les mêmes colonnes qu'à la base.
        const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.sy-actions .sy-exporter').click()]);
        const f = path.join(dossier, d.suggestedFilename()); await d.saveAs(f);
        assert.equal(d.suggestedFilename().replace(/\d{4}-\d\d-\d\d/, 'AAAA-MM-JJ'), L.BASE.synthese.export.fichier);
        const relu = await T.lireClasseur(fs.readFileSync(f));
        assert.deepEqual(relu.map(x => ({ nom: x.nom, colonnes: x.nom === 'Lisez-moi' ? [] : x.lignes[0] })), L.BASE.synthese.export.feuilles, 'l’export Excel garde ses feuilles et ses colonnes');
        // « Voir la journée en direct » mène à la journée en direct.
        await page.locator('.sy-actions .sy-en-direct').click(); await attendre(page, 300);
        assert.equal(await page.evaluate(() => document.body.dataset.sous), 'j-plan');
      }
      await site.effacer();
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('synthese-charte-browser : ok — sur l’unité fictive et la grande unité fictive : le budget sans dette, la tête et ses quatre chiffres, huit colonnes dans l’ordre, le panneau de chaque service (pic, personnes sans travail, attente : les valeurs de la base), le clavier, « Tout le détail » et l’aide, l’export Excel aux colonnes d’avant.');
  } finally { await browser.close(); fs.rmSync(dossier, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
