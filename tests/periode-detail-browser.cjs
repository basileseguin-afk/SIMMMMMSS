'use strict';
/* Évolution 44 (e) — le détail d'un jour de « Période » : le service en groupe de rangées, sept colonnes au plus.
 *
 * Sur l'unité fictive et sur la grande unité fictive, chacune dans les deux thèmes, un programme daté fictif d'un mois
 * (tests/periode-vues-fictif.cjs), à 1 366 × 768, dans « Jour par jour », le détail d'un jour ouvert à côté :
 *   1. « Par équipe » : six colonnes (Équipe, Vols du, Personnes, Homme-heures, Heures sup, Retard) ; ni « Service », ni
 *      « Besoin exact », ni « Charge (ETP) » ; un groupe de rangées par service (un `tbody`, son nom sur toute la largeur
 *      en `th scope="rowgroup"`), ses équipes dessous, chacune avec les valeurs du bilan ; « Retard » réunit les lots en
 *      retard et le plus long retard, « — » sans retard ;
 *   2. « Par compagnie » : la même forme, le service en groupe de rangées, six colonnes ;
 *   3. les deux tableaux tiennent dans le panneau, sans défiler sur le côté, ni le panneau, ni la page, ce jour-là et
 *      chaque jour de la période ;
 *   4. « Besoin exact » et « Charge (ETP) » se lisent encore : dans le choix « Mesure » de « Par service ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { lancer, ouvrir, simuler, vue } = require('./periode-vues-page.cjs');

const EQUIPES = ['Équipe', 'Vols du', 'Personnes', 'Homme-heures', 'Heures sup (heures × personnes) indicatif', 'Retard'];
const COMPAGNIES = ['Compagnie', 'Commandes', 'Vols', 'Passagers', 'Homme-heures', 'Retard max'];

/** Le panneau d'un jour, lu dans la page : ses deux tableaux, groupe par groupe ; ce qui déborde sur le côté. */
const LU = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), a = document.getElementById('pv-panneau');
  const tab = t => ({ colonnes: [...t.tHead.rows[0].cells].map(c => n(c.textContent)),
    groupes: [...t.tBodies].map(tb => { const g = tb.rows[0].cells[0];
      return { service: tb.dataset.pvService, tete: [g.tagName, g.getAttribute('scope'), +g.colSpan, n(g.textContent), tb.rows[0].className],
        rangs: [...tb.rows].slice(1).map(tr => ({ cle: tr.dataset.pvEquipe || tr.dataset.pvCie, tete: tr.cells[0].tagName + ':' + tr.cells[0].getAttribute('scope'),
          cases: [...tr.cells].map(c => n(c.textContent)) })) }; }),
    deborde: t.parentElement.scrollWidth - t.parentElement.clientWidth, large: t.getBoundingClientRect().right - a.getBoundingClientRect().right });
  return { equipes: tab(a.querySelector('table.pv-equipes')), compagnies: tab(a.querySelector('table.pv-compagnies')), panneau: a.scrollWidth - a.clientWidth,
    page: document.documentElement.scrollWidth - innerWidth };
};
/** Ce que le bilan dit du jour : les équipes et les compagnies, par service, dans l'ordre du tableau. */
const ATTENDU = date => {
  const b = Sim.periode.resultat.bilan, w = b.joursTravail.find(x => x.date === date), ns = new Map(b.services.map(s => [s.id, s.nom])), ne = new Map(b.equipes.map(e => [e.id, e.nom]));
  const cle = s => ns.get(s) || '';
  const eq = Object.entries(w.equipes).map(([id, x]) => ({ id, service: x.service, nom: ne.get(id) || id, personnes: x.personnes, lots: x.lotsEnRetard || 0, max: x.retardMax }))
    .sort((x, y) => cle(x.service).localeCompare(cle(y.service)) || x.nom.localeCompare(y.nom));
  const cies = Object.entries(w.services).flatMap(([s, x]) => Object.entries(x.compagnies || {}).map(([c, v]) => ({ service: s, cie: c, commandes: v.commandes })))
    .sort((x, y) => cle(x.service).localeCompare(cle(y.service)) || x.cie.localeCompare(y.cie));
  const par = l => l.reduce((r, x) => { const g = r[r.length - 1]; if (g && g.service === x.service) g.l.push(x); else r.push({ service: x.service, nom: ns.get(x.service) || x.service, l: [x] }); return r; }, []);
  return { equipes: par(eq), compagnies: par(cies), dureeLisible: Object.fromEntries(eq.filter(x => Number.isFinite(x.max) && x.max > 0).map(x => [x.id, MoteurProduction.dureeLisible(x.max)])) };
};

async function verifier(page, U, bilan) {
  await vue(page, 'jours');
  const date = await page.evaluate(() => { const l = Sim.periode.resultat.bilan.joursTravail.filter(w => w.complet);
    return (l.find(w => Object.values(w.equipes).some(e => e.lotsEnRetard > 0)) || l[0]).date; });
  await page.locator(`#pv-periode tr[data-pv-jour="${date}"] th`).click(); await page.waitForTimeout(250);
  const L = await page.evaluate(LU), A = await page.evaluate(ATTENDU, date);
  // 1. « Par équipe ».
  assert.deepEqual(L.equipes.colonnes, EQUIPES, U + 'par équipe : six colonnes');
  assert.ok(L.equipes.colonnes.length <= 7 && L.compagnies.colonnes.length <= 7, U + 'sept colonnes au plus (règle 8)');
  assert.deepEqual(L.equipes.groupes.map(g => [g.service, g.tete]), A.equipes.map(g => [g.service, ['TH', 'rowgroup', 6, g.nom, 'pv-groupe']]), U + 'par équipe : un groupe de rangées par service');
  let retards = 0;
  for (const [i, g] of A.equipes.entries()) {
    assert.deepEqual(L.equipes.groupes[i].rangs.map(r => r.cle), g.l.map(x => x.id), U + g.nom + ' : ses équipes');
    for (const [k, x] of g.l.entries()) {
      const r = L.equipes.groupes[i].rangs[k], T = U + g.nom + ', ' + x.nom + ' : ';
      assert.equal(r.tete, 'TH:row', T + 'l’équipe ouvre sa rangée');
      assert.equal(r.cases.length, 6, T + 'six cases');
      assert.ok(r.cases[0].startsWith(x.nom), T + 'son nom');
      assert.equal(r.cases[2], String(x.personnes), T + 'ses personnes');
      const long = A.dureeLisible[x.id];
      assert.equal(r.cases[5], x.lots > 0 ? x.lots + (x.lots >= 2 ? ' lots' : ' lot') + (long ? ', jusqu’à ' + long : '') : long ? 'jusqu’à ' + long : '—', T + '« Retard », une case');
      if (x.lots > 0) retards++;
    }
  }
  // 2. « Par compagnie ».
  assert.deepEqual(L.compagnies.colonnes, COMPAGNIES, U + 'par compagnie : six colonnes');
  assert.deepEqual(L.compagnies.groupes.map(g => [g.service, g.tete]), A.compagnies.map(g => [g.service, ['TH', 'rowgroup', 6, g.nom, 'pv-groupe']]), U + 'par compagnie : un groupe de rangées par service');
  for (const [i, g] of A.compagnies.entries()) {
    assert.deepEqual(L.compagnies.groupes[i].rangs.map(r => r.cle), g.l.map(x => x.service + '|' + x.cie), U + g.nom + ' : ses compagnies');
    for (const [k, x] of g.l.entries()) assert.deepEqual([L.compagnies.groupes[i].rangs[k].cases[0], L.compagnies.groupes[i].rangs[k].cases[1]], [x.cie, String(x.commandes)], U + g.nom + ', ' + x.cie);
  }
  // 3. Rien ne défile sur le côté.
  assert.ok(L.equipes.deborde <= 1 && L.compagnies.deborde <= 1 && L.equipes.large <= 1 && L.compagnies.large <= 1 && L.panneau <= 1 && L.page <= 0,
    U + 'les tableaux tiennent dans le panneau, sans défiler sur le côté : ' + JSON.stringify([L.equipes.deborde, L.compagnies.deborde, L.equipes.large, L.compagnies.large, L.panneau, L.page]));
  await page.keyboard.press('Escape'); await page.waitForTimeout(120);
  // 3 bis. Chaque jour de la période : son détail tient aussi dans le panneau.
  const jours = await page.evaluate(() => Sim.periode.resultat.bilan.joursTravail.map(w => w.date)), trop = [];
  for (const d of jours) {
    await page.locator(`#pv-periode tr[data-pv-jour="${d}"] th`).click(); await page.waitForTimeout(80);
    const x = await page.evaluate(() => { const a = document.getElementById('pv-panneau');
      return Math.max(a.scrollWidth - a.clientWidth, ...[...a.querySelectorAll('.pv-detail-corps .table-scroll')].map(s => s.scrollWidth - s.clientWidth)); });
    if (x > 1) trop.push(d + ' : ' + x);
    await page.keyboard.press('Escape'); await page.waitForTimeout(60);
  }
  assert.deepEqual(trop, [], U + 'chaque jour, le détail tient dans le panneau');
  // 4. Le besoin exact et la charge : dans « Mesure » de « Par service ».
  await vue(page, 'services');
  const mesures = await page.evaluate(() => [...document.querySelectorAll('#periode-mesure option')].map(o => o.value));
  assert.ok(mesures.includes('besoin') && mesures.includes('charge'), U + '« Besoin exact » et « Charge (ETP) », dans « Mesure » : ' + mesures.join(', '));
  bilan.push(U + date + ' : ' + A.equipes.length + ' services, ' + A.equipes.reduce((s, g) => s + g.l.length, 0) + ' équipes (' + retards + ' en retard), '
    + A.compagnies.reduce((s, g) => s + g.l.length, 0) + ' compagnies ; six colonnes ; rien ne défile sur le côté, ni ce jour ni les ' + jours.length + ' jours');
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const [unite, theme] of [['fictive', 'clair'], ['fictive', 'sombre'], ['grande', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', ' + theme + ' : ';
      try {
        await simuler(page);
        await verifier(page, U, bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-detail-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
