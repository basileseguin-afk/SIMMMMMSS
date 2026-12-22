'use strict';
/* Évolution 39 (e) — la vue « Jour par jour » de la page « Période ».
 *
 * Sur l'unité fictive, un programme daté fictif d'un mois (tests/periode-vues-fictif.cjs), puis sur la grande unité fictive,
 * à 1 366 × 768, dans les deux thèmes, sans calage puis avec un calage utilisé :
 *   1. un tableau de six colonnes (sept avec un calage) : Jour, Vols, Personnes, (D'après les heures réelles (ETP)), Heures
 *      sup, Commandes, « Ouvrir → » ; une rangée par jour de travail ; chaque nombre est celui du bilan (les vols du jour
 *      sans les départs des commandes fixes ; « Personnes », toujours le calcul ; avec un calage, une colonne de plus, le
 *      prévu calé et sa fourchette de `prevuDesJours`, en personnes entières, dans la même case — RETOUCHE 51.1 a 3) ;
 *   2. la marque des personnes : au-dessus ou en dessous de la moyenne des jours complets telle qu'elle s'écrit (rien à
 *      égalité, rien sur un jour incomplet) ; une forme, un nom ; la légende dit la moyenne ;
 *   3. « Montrer » : tous les jours, ceux qui ont des retards, ceux qui ont des heures sup ; « Service » : les personnes,
 *      les heures sup et les commandes en retard d'un service, sans prévu calé ; le focus reste sur le choix ; un choix vide
 *      le dit en une ligne ;
 *   4. un clic sur une rangée, ou Entrée, ouvre à côté le détail du jour (par équipe et par compagnie) ; la même rangée le
 *      referme ; le tableau se resserre et tient à côté, sans défiler sur le côté, même avec la colonne du prévu calé ;
 *      « Ouvrir → » ouvre la journée dans la Synthèse ;
 *   5. la vue tient le budget de la règle 8, en haut et en bas de sa zone.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { jourCourt, net, heures, lancer, ouvrir, simuler, vue, budget, utiliserUnCalage } = require('./periode-vues-page.cjs');

/** Ce que le bilan (et le prévu du calage utilisé) dit de chaque jour, pour l'unité ou un service. */
const ATTENDU = ({ service, calage }) => {
  const b = Sim.periode.resultat.bilan, d = Sim.periode.description(), f = Sim.periode.a.departsFixes ? Sim.periode.a.departsFixes() : new Map();
  const vols = new Map(d.parJour.map(j => [j.date, j.departs - (f.get(j.date) || 0)]));
  const u = calage && !service ? Sim.calagePage.prevuDesJours(b.joursTravail).unite : null;
  const rond = x => (Number.isFinite(x) ? Math.max(0, Math.round(x)) : null);
  const jours = b.joursTravail.map((w, i) => {
    const x = service ? w.services[service] || {} : w.total, p = u ? u[i] : null;
    return { date: w.date, complet: !!w.complet, vols: vols.has(w.date) ? vols.get(w.date) : null,
      personnes: Number.isFinite(x.personnes) ? x.personnes : null, cale: p ? rond(p.prevu) : null, p10: p ? rond(p.p10) : null, p90: p ? rond(p.p90) : null,
      heuresSup: x.heuresSup || 0, retards: x.commandesEnRetard || 0, jamais: x.commandesJamaisFinies || 0 };
  });
  const c = jours.filter(j => j.complet && j.personnes !== null), moyenne = c.length ? Math.round(c.reduce((s, j) => s + j.personnes, 0) / c.length) : null;
  for (const j of jours) j.marque = !j.complet || moyenne === null || j.personnes === null || j.personnes === moyenne ? null : j.personnes > moyenne ? 'dessus' : 'dessous';
  return { jours, moyenne };
};
/** Le tableau de la vue, lu dans la page. */
const LU = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), t = document.querySelector('#pv-periode table.pv-jours');
  const col = (tr, k) => { const td = tr.querySelector('[data-col="' + k + '"]'); return td ? n(td.textContent) : null; };
  return { colonnes: [...t.tHead.rows[0].cells].map(c => n(c.textContent)), cale: t.hasAttribute('data-cale'),
    legende: n((document.querySelector('#pv-periode .pv-legende-jours') || {}).textContent),
    vide: n((t.querySelector('tr.pv-vide') || {}).textContent),
    rangs: [...t.querySelectorAll('tbody tr[data-pv-jour]')].map(tr => {
      const m = tr.querySelector('[data-col="personnes"] .pv-marque');
      return { date: tr.dataset.pvJour, etat: tr.dataset.etat, jour: n(tr.querySelector('th').textContent), vols: col(tr, 'vols'), personnes: col(tr, 'personnes'),
        marque: m ? [m.classList.contains('pv-m-dessus') ? 'dessus' : 'dessous', m.getAttribute('role'), m.getAttribute('aria-label')] : null,
        cale: col(tr, 'heures-reelles'), heuresSup: col(tr, 'heures-sup'), commandes: col(tr, 'commandes'),
        ouvrir: n((tr.querySelector('[data-pv="journee"]') || {}).textContent), tab: tr.tabIndex };
    }) };
};
const fr0 = x => net((x + 0).toLocaleString('fr-FR'));
const NOMS = { dessus: 'au-dessus de la moyenne', dessous: 'en dessous de la moyenne' };

/** Le tableau contre le bilan, pour les choix faits. */
async function contre(page, U, o) {
  const A = await page.evaluate(ATTENDU, o), L = await page.evaluate(LU), garde = o.montrer === 'retards' ? j => j.retards > 0 || j.jamais > 0 : o.montrer === 'heures-sup' ? j => j.heuresSup > 0 : () => true;
  const cale = !!o.calage && !o.service, quoi = U + (o.service || 'unité') + ', ' + (o.montrer || 'tous') + ' : ';
  assert.deepEqual(L.colonnes, ['Jour', 'Vols', 'Personnes', ...(cale ? ['D’après les heures réelles (ETP)'] : []), 'Heures sup indicatif', 'Commandes', 'Sa journée'], quoi + 'les colonnes');
  assert.ok(L.colonnes.length <= 7, quoi + 'sept colonnes au plus');
  assert.equal(L.cale, cale, quoi + 'le prévu calé, avec un calage et pour l’unité seulement');
  const jours = A.jours.filter(garde);
  assert.deepEqual(L.rangs.map(r => r.date), jours.map(j => j.date), quoi + 'une rangée par jour gardé');
  if (!jours.length) assert.equal(L.vide, o.montrer === 'retards' ? 'Aucun jour avec des retards.' : 'Aucun jour avec des heures sup.', quoi + 'un choix vide le dit');
  assert.equal(L.legende, A.moyenne === null ? '' : 'au-dessus de la moyenne (' + A.moyenne + ') en dessous' + (cale ? '(… à …) : fourchette, 8 jours sur 10' : ''), quoi + 'la légende des marques');
  for (const [i, j] of jours.entries()) {
    const r = L.rangs[i], T = quoi + j.date + ' : ';
    assert.equal(r.jour, jourCourt(j.date) + (j.complet ? '' : ' incomplet'), T + 'le jour');
    // Évolution 54 (c) : une commande jamais finie l'emporte sur le retard ; la case le dit, avec son mot.
    assert.equal(r.etat, !j.complet ? 'incomplet' : j.jamais > 0 ? 'jamais-finies' : j.retards > 0 ? 'retards' : j.heuresSup > 0 ? 'heures-sup' : 'sans-souci', T + 'son état');
    assert.equal(r.vols, j.vols === null ? '—' : fr0(j.vols), T + 'les vols');
    assert.equal(r.personnes, j.personnes === null ? '—' : fr0(j.personnes), T + 'les personnes');
    assert.deepEqual(r.marque, j.marque ? [j.marque, 'img', NOMS[j.marque]] : null, T + 'la marque des personnes');
    assert.equal(r.cale, cale ? (j.cale === null ? '—' : fr0(j.cale) + (j.p10 === null ? '' : ' (' + j.p10 + ' à ' + j.p90 + ')')) : null, T + 'le prévu calé et sa fourchette, dans la même case');
    assert.equal(r.heuresSup, heures(j.heuresSup), T + 'les heures sup');
    const tard = j.retards > 0 ? fr0(j.retards) + ' en retard' : 'à l’heure';
    assert.equal(r.commandes, j.jamais > 0 ? fr0(j.jamais) + (j.jamais >= 2 ? ' jamais finies' : ' jamais finie') + (j.retards > 0 ? ' · ' + tard : '') : tard, T + 'les commandes');
    assert.equal(r.ouvrir, 'Ouvrir →', T + '« Ouvrir → »');
    assert.equal(r.tab, 0, T + 'la rangée se prend au clavier');
  }
  return A;
}

/** Un choix de la vue : la valeur, puis le focus resté sur lui. */
async function choisir(page, U, id, valeur) {
  await page.locator('#' + id).selectOption(valeur); await page.waitForTimeout(120);
  assert.equal(await page.evaluate(() => document.activeElement.id), id, U + 'le focus reste sur « ' + id + ' »');
}

/** Le détail d'un jour, à côté : un clic, la même rangée, Entrée, Échap ; le tableau tient à côté. */
async function detail(page, U, date) {
  const panneau = () => page.evaluate(() => { const a = document.getElementById('pv-panneau'), p = document.getElementById('pv-periode');
    return { ouvert: !!a && !a.hidden, genre: a && a.dataset.genre, equipes: !!(a && a.querySelector('table.pv-equipes')), compagnies: !!(a && a.querySelector('table.pv-compagnies')),
      choisies: [...document.querySelectorAll('#pv-periode tr.pv-choisi')].map(t => t.dataset.pvJour), cote: p.scrollWidth - p.clientWidth,
      ouvrir: [...document.querySelectorAll('#pv-periode .pv-jours .pv-ouvrir')].some(e => e.checkVisibility()) }; });
  await page.locator(`#pv-periode tr[data-pv-jour="${date}"] th`).click(); await page.waitForTimeout(200);
  let p = await panneau();
  assert.deepEqual([p.ouvert, p.genre, p.equipes, p.compagnies, p.choisies], [true, 'jour', true, true, [date]], U + 'un clic ouvre le détail du jour, à côté : ' + JSON.stringify(p));
  assert.ok(p.cote <= 1 && !p.ouvrir, U + 'le tableau se resserre et tient à côté, sans défiler sur le côté : ' + JSON.stringify(p));
  await page.locator(`#pv-periode tr[data-pv-jour="${date}"] th`).click(); await page.waitForTimeout(200);
  assert.equal((await panneau()).ouvert, false, U + 'la même rangée le referme');
  await page.locator(`#pv-periode tr[data-pv-jour="${date}"]`).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  assert.deepEqual((await panneau()).choisies, [date], U + 'Entrée l’ouvre');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  assert.deepEqual([(await panneau()).ouvert, await page.evaluate(() => document.activeElement.dataset.pvJour)], [false, date], U + 'Échap le ferme ; le focus revient à la rangée');
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const [unite, theme] of [['fictive', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', ' + theme + ' : ';
      try {
        await simuler(page); await vue(page, 'jours');
        // 1 et 2. L'unité, tous les jours : chaque rangée contre le bilan ; la marque contre la moyenne écrite.
        const A = await contre(page, U, {});
        // (L'unité fictive a des jours au-dessus de la moyenne et des jours incomplets : les marques s'y voient.)
        if (unite === 'fictive') assert.ok(A.jours.some(j => j.marque === 'dessus') && A.jours.some(j => !j.complet), U + 'des jours au-dessus de la moyenne, et des jours incomplets');
        await budget(page, U, 'jours', bilan);
        // 3. « Montrer » et « Service ».
        for (const m of ['retards', 'heures-sup']) { await choisir(page, U, 'pv-montrer', m); await contre(page, U, { montrer: m }); }
        await choisir(page, U, 'pv-montrer', 'tous');
        const services = await page.evaluate(() => [...document.querySelectorAll('#pv-service option')].map(o => o.value).filter(Boolean));
        assert.ok(services.length >= 4, U + 'le choix « Service » : ' + services.join(', '));
        for (const s of services.slice(0, unite === 'fictive' ? services.length : 3)) { await choisir(page, U, 'pv-service', s); await contre(page, U, { service: s }); }
        // Un service sans retard, et « Avec des retards » : un choix vide le dit.
        const sans = await page.evaluate(ids => ids.find(id => Sim.periode.resultat.bilan.joursTravail.every(w => !((w.services[id] || {}).commandesEnRetard > 0))), services);
        if (sans) { await choisir(page, U, 'pv-service', sans); await choisir(page, U, 'pv-montrer', 'retards'); await contre(page, U, { service: sans, montrer: 'retards' }); await choisir(page, U, 'pv-montrer', 'tous'); }
        await choisir(page, U, 'pv-service', '');
        bilan.push(U + A.jours.length + ' jours contre le bilan ; « Montrer » (3 choix) ; « Service » (' + services.length + ' services)' + (sans ? ' ; un choix vide' : ''));
        // 4. Le détail d'un jour, à côté ; « Ouvrir → » ouvre sa journée.
        const jour = A.jours.find(j => j.complet && j.retards > 0) || A.jours.find(j => j.complet);
        await detail(page, U, jour.date);
        await page.locator(`#pv-periode tr[data-pv-jour="${jour.date}"] [data-pv="journee"]`).click(); await page.waitForTimeout(250);
        assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, Sim.jourVols]), ['j-chiffres', jour.date], U + '« Ouvrir → » : la journée, dans la Synthèse');
        bilan.push(U + 'le détail d’un jour à côté (un clic, Entrée, Échap) ; « Ouvrir → »');
        // Avec un calage utilisé (l'unité fictive) : « Personnes » reste le calcul ; le prévu calé et sa fourchette, une
        // colonne de plus ; le détail tient encore à côté.
        if (unite === 'fictive') {
          await utiliserUnCalage(page, site, unite, 31); await vue(page, 'jours');
          const C = await contre(page, U + 'calage, ', { calage: true });
          assert.ok(C.jours.every(j => !j.complet || j.p10 !== null), U + 'avec un calage, une fourchette chaque jour complet');
          await budget(page, U + 'calage, ', 'jours', bilan);
          await choisir(page, U, 'pv-service', services[0]); await contre(page, U + 'calage, ', { calage: true, service: services[0] });
          await choisir(page, U, 'pv-service', '');
          await detail(page, U + 'calage, ', C.jours.find(j => j.complet).date);
          bilan.push(U + 'avec un calage : « Personnes » le calcul, le prévu calé et sa fourchette dans une colonne, sept colonnes ; un service, sans prévu calé ; le détail tient à côté');
        }
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-jours-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
