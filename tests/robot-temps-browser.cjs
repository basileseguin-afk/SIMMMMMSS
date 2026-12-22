/* Évolution 54 (e) — l'onglet « Temps par vol » d'un service Robot, dans la page, dans les deux thèmes, à 1 366 × 768.
 *
 * L'unité de tests/robot-temps-fictif.cjs : « Montage bis » n'a qu'une ligne robot, « Ligne » (300 plateaux par heure,
 * de 3 à 5 personnes, 2 h par vol d'Économie, 4 personnes calculées) ; NORD · Économie (240 plateaux par vol) et EST ·
 * Économie (180) y passent.
 *   1. Le tableau de la maquette : deux titres au-dessus, cinq colonnes, « 240 · 300 · 48 min » et « 180 · 300 ·
 *      36 min », le débit vide en italique (repris), un seul champ de temps pour la classe ; la phrase, la note, le choix
 *      de saisie ; la règle 8 tient.
 *   2. Le débit de NORD · Économie à 400 : la durée affichée passe à 36 min, sa barre du Planning raccourcit, les
 *      personnes restent 4 ; la valeur se lit dans la fiche du robot ; Ctrl+Z la défait.
 *   3. Le temps par vol à 3 h : les personnes passent à 5, la ligne ne bouge pas (ni la durée affichée, ni le Planning) ;
 *      la valeur se lit dans la fiche de la commande, avec ses mots ; Ctrl+Z la défait.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const W = require('./periode-vues-page.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const RF = require('./robot-temps-fictif.cjs');
const { nav, LC, net } = W;
const attendre = (page, ms = 350) => page.waitForTimeout(ms);

/** Une page sur l'unité du robot, dans un thème, ouverte sur l'onglet « Temps par vol » de son service. */
async function ouvrir(browser, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await F.charger(page, nav, W.URL_V1, { sauvegarde: RF.sauvegarde(), csv: RF.csv(), pageId: 'mu-services' });
  if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; localStorage.setItem('ory-ui-theme', 'sombre'); });
  await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat);
  await onglet(page);
  return { ctx, page, erreurs, site };
}
async function onglet(page) { await nav.service(page, RF.SERVICE); await nav.section(page, 'temps'); await attendre(page); }

/** Le tableau, lu dans la page : ses titres, ses rangées, son champ de temps, la phrase et la note. */
const LU = page => page.evaluate(() => {
  const n = s => String(s || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim(), t = document.querySelector('#mu-services .rt-table');
  if (!t) return null;
  const champ = i => (i ? { valeur: i.value, attente: i.placeholder, italique: getComputedStyle(i, '::placeholder').fontStyle } : null);
  return {
    groupes: [...t.querySelectorAll('thead .rt-groupes th')].map(th => [n(th.textContent), th.colSpan]),
    colonnes: [...t.querySelectorAll('thead tr:last-child th')].map(th => n(th.textContent)),
    rangees: [...t.querySelectorAll('tbody tr[data-rt-commande]')].map(tr => ({ commande: n(tr.querySelector('th').textContent),
      plateaux: n(tr.querySelector('[data-rt="plateaux"]').textContent), champsCalcules: tr.querySelectorAll('[data-rt="plateaux"] input, [data-rt="duree"] input').length,
      debit: champ(tr.querySelector('[data-rt="debit"] input')), duree: n(tr.querySelector('[data-rt="duree"]').textContent) })),
    temps: [...t.querySelectorAll('[data-rt="temps"]')].map(td => ({ ...champ(td.querySelector('input')), rangs: td.rowSpan, cle: td.querySelector('input').dataset.cle })),
    phrase: n((document.querySelector('#mu-services .rt-phrase') || {}).textContent),
    note: n((document.querySelector('#mu-services .rt-note') || {}).textContent),
    modes: [...document.querySelectorAll('#mu-services .rt-mode [data-rg-action="mode"]')].map(b => [n(b.textContent), b.getAttribute('aria-pressed')])
  };
});
/** Le calcul : les personnes du robot, la durée de chacune de ses lignes (minutes), et ses barres du Planning. */
const calcul = page => page.evaluate(id => ({ personnes: (Sim.ateliers.resultat.effectifs[id] || {}).personnes,
  lignes: Sim.ateliers.resultat.lots.filter(l => l.atelier === id).map(l => Math.round(l.duree)) }), RF.EQUIPE);
async function planning(page) {
  await nav.aller(page, 'at-planning'); await attendre(page, 500);
  const barres = await page.$$eval('#workspace g.pg-lot.robot', l => l.map(g => +g.dataset.fin - +g.dataset.debut));
  await onglet(page);
  return barres;
}
async function changer(page, sel, valeur) {
  await page.fill(sel, valeur); await page.dispatchEvent(sel, 'change'); await attendre(page, 600);
}
async function defaire(page) {
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Control+z'); await attendre(page, 600);
}

(async () => {
  const browser = await W.lancer(), bilan = [];
  try {
    for (const theme of ['clair', 'sombre']) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, theme);
      try {
        const T = theme + ' — ';
        /* 1. Le tableau de la maquette. */
        const L = await LU(page);
        assert.ok(L, T + 'l’onglet du robot montre son tableau');
        assert.deepEqual(L.groupes, [['La ligne : combien de temps', 3], ['Autour : combien de personnes', 1]], T + 'les deux titres au-dessus');
        assert.deepEqual(L.colonnes, ['Commande', 'Plateaux par vol', 'Débit, plateaux / h', 'Durée d’un vol', 'Temps par vol des personnes, en heures'], T + 'les cinq colonnes');
        assert.deepEqual(L.rangees.map(r => [r.commande, r.plateaux, r.debit.valeur, r.debit.attente, r.debit.italique, r.duree, r.champsCalcules]),
          [['NORD · Économie', '240', '', '300', 'italic', '48 min', 0], ['EST · Économie', '180', '', '300', 'italic', '36 min', 0]], T + 'la maquette : 240 à 300 par heure, 48 min');
        assert.deepEqual(L.temps.map(x => [x.valeur, x.rangs, x.cle]), [['2', 2, '*/YC']], T + 'un seul champ de temps pour la classe, sur ses deux rangées');
        assert.equal(L.phrase, 'Le débit donne la durée de la ligne ; le temps par vol des personnes donne leur nombre.', T + 'la phrase');
        assert.equal(L.note, 'Débit vide : celui du robot (300). Personnes : de 3 à 5, réglé dans la fiche du robot →', T + 'la note sous le tableau');
        assert.deepEqual(L.modes, [['Une valeur par classe', 'true'], ['Une valeur par compagnie et par classe', 'false']], T + 'le choix de saisie du temps reste');
        const ms = await LC.mesurer(page, 'mu-services');
        assert.deepEqual(ms.ecart, {}, LC.dire(T + 'l’onglet du robot', ms));
        bilan.push(T + 'onglet au budget : ' + JSON.stringify(ms.mesures));
        const c0 = await calcul(page), p0 = await planning(page);
        assert.equal(c0.personnes, 4, T + '2 h par vol : 4 personnes');
        assert.equal(p0.length, 2, T + 'deux barres du robot au Planning');

        /* 2. Le débit : la durée change, et la ligne du Planning ; les personnes non. */
        const debit = '#mu-services .rt-table tr[data-rt-commande="NORD/YC"] input[data-rg-champ="recap-debit"]';
        await changer(page, debit, '400');
        let l = await LU(page);
        assert.deepEqual(l.rangees.map(r => [r.debit.valeur, r.duree]), [['400', '36 min'], ['', '36 min']], T + '240 à 400 par heure : 36 min');
        const c1 = await calcul(page), p1 = await planning(page);
        assert.deepEqual([c1.lignes[0] < c0.lignes[0], c1.lignes[1] === c0.lignes[1], c1.personnes], [true, true, 4], T + 'la ligne de NORD raccourcit ; les personnes restent 4');
        assert.ok(p1[0] < p0[0], T + 'sa barre du Planning raccourcit : ' + p0[0] + ' → ' + p1[0]);
        await nav.reglagesEquipe(page, RF.EQUIPE); await attendre(page);
        assert.equal(await page.locator('#mu-services [data-at-champ="debit-cmd"][data-classe="NORD/YC"]').first().inputValue(), '400', T + 'la fiche du robot le dit');
        await onglet(page);
        await defaire(page);
        l = await LU(page);
        assert.deepEqual(l.rangees.map(r => [r.debit.valeur, r.duree]), [['', '48 min'], ['', '36 min']], T + 'Ctrl+Z le défait');
        assert.deepEqual(await page.evaluate(id => Sim.ateliers.state.ateliers.find(a => a.id === id).debits || null, RF.EQUIPE), null, T + 'plus de débit propre');

        /* 3. Le temps par vol des personnes : les personnes changent ; la ligne non. */
        const temps = '#mu-services .rt-table input[data-rg-champ="heures"][data-cle="*/YC"]';
        await changer(page, temps, '3');
        l = await LU(page);
        assert.deepEqual([l.temps[0].valeur, ...l.rangees.map(r => r.duree)], ['3', '48 min', '36 min'], T + '3 h : la durée affichée ne bouge pas');
        const c2 = await calcul(page), p2 = await planning(page);
        assert.deepEqual([c2.personnes, c2.lignes], [5, c0.lignes], T + '3 h par vol : 5 personnes, la ligne ne bouge pas');
        assert.deepEqual(p2, p0, T + 'le Planning ne bouge pas');
        await nav.aller(page, 'at-repas'); await attendre(page, 250);
        await page.locator('#at-classes th[data-classe="NORD/YC"] a.at-vers-fiche').click(); await attendre(page);
        const repris = page.locator(`#mu-commandes .cf[data-cf="NORD/YC"] tr[data-cf-etape="${RF.SERVICE}"] .cf-repris`);
        assert.deepEqual([net(await repris.innerText()), await repris.getAttribute('title')], ['3 h', 'le temps par vol des personnes donne leur nombre'],
          T + 'la fiche de la commande le dit, avec ses mots');
        await onglet(page);
        await defaire(page);
        l = await LU(page);
        assert.equal(l.temps[0].valeur, '2', T + 'Ctrl+Z le défait');
        assert.equal((await calcul(page)).personnes, 4, T + 'les personnes reviennent à 4');
        assert.deepEqual(erreurs, [], T + 'aucune erreur dans la page');
        bilan.push(T + 'débit, temps, Planning, fiches, Ctrl+Z');
      } finally { site.effacer(); await ctx.close(); }
    }
    console.log(bilan.join('\n') + '\nrobot-temps-browser : OK');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
