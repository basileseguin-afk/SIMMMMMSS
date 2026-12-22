/* Évolution 54 (b) — un mois passé dit les jours qui lui manquent (mois-appris.js, calage-page.js, controles-constats.js).
 *
 * Sur l'unité fictive (tests/plan-rejoue-fictif.cjs), la date du jour réglée au 16 juillet 2031, trois mois passés
 * fictifs portés par la sauvegarde :
 *   — mai 2031, complet : son état dit « complet », aucun point ;
 *   — juin 2031, 30 jours, sans aucun vol le 12 et sans aucune heure le 20 : son état dit « 1 jour sans vols · 1 jour
 *     sans heures », à la couleur des cases écartées (« à refaire ») ; son panneau donne les dates et « Ajoutez-les au
 *     classeur, puis réimportez-le. » ; « Contrôles » a un point à corriger, qui nomme le mois et les dates, son « ? » dit
 *     pourquoi (un jour sans vols vide aussi le travail des jours d'avant ; un jour vraiment sans activité est possible),
 *     et son bouton mène au panneau du mois ;
 *   — juillet 2031, encore en cours, rempli jusqu'au 15 : rien ne manque, aucun point.
 * La page « Calage », le panneau du mois, « Contrôles » et le « ? » du point tiennent le budget de la règle 8, dans les
 * deux thèmes.
 * Vols, compagnie, secteurs, rôles et heures fictifs. Aucune capture d'écran. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs'), AF = require('./apprentissage-fictif.cjs');
const MA = require('../mois-appris.js');
const { mesurer, BUDGET } = require('./charte-budget-browser.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const B = '#rg-calage', C = '#mu-pas';

const ENTETE_VOLS = ['date', 'vol_id', 'compagnie', 'type_avion', 'sens', 'heure_std', 'heure_sta', 'nb_BC', 'nb_PC', 'nb_YC', 'nb_CREW', 'nb_SPML'];
const deux = n => String(n).padStart(2, '0');
/** Un mois fictif, rempli du 1er au jour `nJours` : un vol chaque jour gardé par `vols`, les heures de deux rôles chaque jour gardé par `heures`. */
function unMois(mois, nJours, { vols = () => true, heures = () => true } = {}) {
  const v = [ENTETE_VOLS];
  for (let j = 1; j <= nJours; j++) if (vols(j)) v.push([mois + '-' + deux(j), 'ZX101', 'Compagnie fictive', 'A320', 'DEP', '07:10', '', 0, 0, 150, 6, 2]);
  const h = AF.heures({ mois: 1, debut: mois, roles: 2 });
  return MA.lireClasseur([{ nom: 'Vols', lignes: v }, { nom: 'Heures', lignes: [h[0], ...h.slice(1).filter(l => +l[0].slice(8, 10) <= nJours && heures(+l[0].slice(8, 10)))] }],
    { fichier: 'mois-fictifs.xlsx', importeLe: '2031-07-16T08:00:00.000Z' });
}
/** L'unité fictive, avec ses trois mois passés. */
function sauvegarde() {
  let e = MA.vide();
  e = MA.ajouterA(e, unMois('2031-05', 31)).entree;
  e = MA.ajouterA(e, unMois('2031-06', 30, { vols: j => j !== 12, heures: j => j !== 20 })).entree;
  e = MA.ajouterA(e, unMois('2031-07', 15)).entree;
  const s = F.sauvegardeFictive();
  s.contenu['ory-apprentissage-v1'] = e;
  return s;
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    // La date du jour : le 16 juillet 2031 (juillet est le mois en cours).
    await page.clock.setFixedTime(new Date(2031, 6, 16, 9, 0, 0));
    site = await F.charger(page, nav, URL_V1, { sauvegarde: sauvegarde(), csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'rg-calage' });
    await page.waitForSelector(B + ' tr[data-ca-mois]');

    /** La page (ou ce qui est derrière un « ? », `zone`) tient le budget de la règle 8, dans les deux thèmes. */
    const charte = async (nom, zone = '#workspace') => {
      for (const theme of ['clair', 'sombre']) {
        await page.evaluate(t => { if (t === 'sombre') document.documentElement.dataset.theme = 'sombre'; else delete document.documentElement.dataset.theme; }, theme);
        await page.waitForTimeout(60);
        const m = await page.evaluate(mesurer, zone);
        for (const k of Object.keys(BUDGET)) assert.ok(m.mesures[k] <= BUDGET[k], nom + ' (' + theme + ') : ' + k + ' ' + m.mesures[k] + ' (budget ' + BUDGET[k] + ')');
      }
      await page.evaluate(() => { delete document.documentElement.dataset.theme; });
    };

    /* ---- « Calage » : l'état de chaque mois, en mots et en couleur ---- */
    const etats = await page.$$eval(B + ' tr[data-ca-mois]', l => {
      const couleur = v => { const s = document.createElement('span'); s.style.color = 'var(' + v + ')'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
      const attente = couleur('--ds-attente-texte'), ok = couleur('--ds-ok-texte');
      return l.map(r => {
        const e = r.querySelector('.ca-etat'), c = x => getComputedStyle(x).color;
        return [r.dataset.caMois, e.innerText.trim(), [...e.children].map(x => x.className + (c(x) === attente ? ':attente' : c(x) === ok ? ':ok' : ''))];
      });
    });
    assert.deepEqual(etats, [
      ['2031-05', 'complet', ['ok:ok']],
      ['2031-06', '1 jour sans vols · 1 jour sans heures', ['refaire:attente', 'refaire:attente']],
      ['2031-07', 'complet', ['ok:ok']]], 'juin dit ses jours qui manquent, à la couleur des cases écartées ; mai est complet, juillet en cours aussi, à la couleur de « tient les seuils »');
    await charte('Calage');

    /* ---- le panneau de juin : les dates, et quoi faire ---- */
    await page.locator(B + ' tr[data-ca-mois="2031-06"]').click();
    await page.waitForFunction(() => (document.querySelector('#rg-calage #ca-p-titre') || {}).textContent === 'Juin 2031');
    const panneau = await page.evaluate(() => ({
      vols: document.querySelector('#rg-calage .ca-panneau [data-ca-jours="vols"]').textContent.trim(),
      heures: document.querySelector('#rg-calage .ca-panneau [data-ca-jours="heures"]').textContent.trim(),
      note: document.querySelector('#rg-calage .ca-manquent .ca-note').textContent.trim() }));
    assert.deepEqual(panneau, { vols: '1 jour sans vols : le 12.', heures: '1 jour sans heures : le 20.', note: 'Ajoutez-les au classeur, puis réimportez-le.' });
    await charte('Calage, le panneau de juin');
    await page.locator(B + ' tr[data-ca-mois="2031-07"]').click();
    await page.waitForFunction(() => (document.querySelector('#rg-calage #ca-p-titre') || {}).textContent === 'Juillet 2031');
    assert.equal(await page.locator(B + ' .ca-manquent').count(), 0, 'juillet, en cours et rempli jusqu’au 15 : rien ne manque');

    /* ---- « Contrôles » : un point à corriger, le mois et ses dates ---- */
    await nav.aller(page, 'mu-pas'); await page.waitForTimeout(300);
    const pts = await page.$$eval(C + ' .ct-point', l => l.filter(li => li.dataset.ctCle.includes('mois-jours')).map(li => ({
      niveau: li.closest('[data-ct-niveau]').dataset.ctNiveau, constat: li.querySelector('.ct-corps>b').textContent.trim(),
      boutons: [...li.querySelectorAll('button:not([data-ct-aide])')].map(b => b.textContent.replace(/\s+/g, ' ').trim()) })));
    assert.deepEqual(pts, [{ niveau: 'corriger', constat: 'Juin 2031 : sans vols le 12, sans heures le 20.', boutons: ['Régler dans Calage →'] }],
      'un seul point, à corriger : juin ; ni mai (complet), ni juillet (en cours)');
    await charte('Contrôles');
    // Son « ? » : pourquoi, et quoi faire.
    const li = page.locator(C + ' .ct-point[data-ct-cle="corriger|mois-jours"]');
    await li.locator('[data-ct-aide]').click();
    await page.waitForSelector('#ct-panneau .ct-objet-texte');
    const aide = await page.locator('#ct-panneau').innerText();
    for (const t of ['Un jour sans vols vide aussi le travail des jours d’avant', 'Un jour vraiment sans activité est possible : le point reste',
      'Ajoutez ces jours au classeur, puis réimportez-le.', 'Juin 2031 : sans vols le 12, sans heures le 20. Ajoutez-les au classeur, puis réimportez-le.'])
      assert.ok(aide.includes(t), 'le « ? » dit : ' + t + ' — ' + aide);
    // Ce qui est derrière le « ? » tient lui aussi en 150 mots (la page, elle, est mesurée sans lui, plus haut).
    await charte('Contrôles, le « ? » du point', '#ct-panneau');
    await page.locator('#ct-panneau-fermer').click();
    // Son bouton : le panneau de juin, dans « Calage ».
    await li.locator('[data-ct-page="rg-calage"]').click();
    await page.waitForFunction(() => document.body.dataset.sous === 'rg-calage' && (document.querySelector('#rg-calage #ca-p-titre') || {}).textContent === 'Juin 2031');
    assert.equal(await page.locator(B + ' .ca-panneau [data-ca-jours="vols"]').innerText(), '1 jour sans vols : le 12.');

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK les jours qui manquent à un mois (évolution 54 b) : l’état, le panneau, le point à corriger de « Contrôles » et son bouton ; un mois complet ou en cours, rien');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
