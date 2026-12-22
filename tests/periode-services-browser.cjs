/* Évolution 39 (d) — la vue « Par service » de la page « Période ».
 *
 * Sur l'unité fictive, un programme daté fictif d'un mois puis de deux (tests/periode-vues-fictif.cjs), et sur la grande
 * unité fictive, à 1 366 × 768, dans les deux thèmes :
 *   1. un tableau, la rangée « Unité » d'abord, puis une rangée par service dans l'ordre d'aujourd'hui (celui des chemins) ;
 *      ses colonnes : Service, Jour par jour, Moyenne par jour, (Total, pour une mesure qui n'est pas en personnes), Jour le
 *      plus chargé, Heures sup, Commandes en retard ; chaque nombre est celui du bilan (la moyenne et le total du mois ou de
 *      la période, le plus haut des jours complets, les heures sup et les commandes en retard) ;
 *   2. la liste « Mesure » garde toutes les mesures d'avant ; elle change la petite courbe, la moyenne et le jour le plus
 *      chargé ; le focus reste sur elle ;
 *   3. deux mois : le choix « Mois » (« Toute la période », puis chaque mois) donne les totaux et les moyennes du mois ;
 *   4. la petite courbe : un point par jour du mois ou de la période, le jour le plus chargé marqué ; au focus, sa bulle dit
 *      ce jour et sa valeur, les flèches lisent les autres ; à la souris aussi ; la bulle passe au-dessus de la rangée ;
 *   5. le nom d'un service mène à sa fiche, à la souris et au clavier ;
 *   6. la vue tient le budget de la règle 8, en haut et en bas de sa zone, avec les deux sortes de mesures.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { nav, jourCourt, net, fr, heures, lancer, ouvrir, simuler, vue, budget } = require('./periode-vues-page.cjs');

/** Ce que le bilan donne pour une mesure et un mois (null : la période), sans passer par la lecture de la vue. */
const ATTENDU = ({ mesure, mois }) => {
  const b = Sim.periode.resultat.bilan, PV = OrlyPeriodeVue, m = PV.MESURES.find(x => x.id === mesure);
  const fini = x => typeof x === 'number' && Number.isFinite(x), e = x => (fini(x) ? m.ecrire(x) : '—');
  const bloc = mois ? b.mois.find(x => x.mois === mois) : b.periode;
  const jours = b.joursTravail.filter(w => !mois || w.date.startsWith(mois)), complets = jours.filter(w => w.complet);
  const valeur = (w, id) => (id ? (w.services[id] || {})[m.id] : w.total[m.id]);
  const rang = (id, nom) => {
    let pic = null;
    for (const w of complets) { const v = valeur(w, id); if (fini(v) && v > 0 && (!pic || v > pic.v)) pic = { date: w.date, v }; }
    const t = id ? bloc.total.services[id] || {} : bloc.total;
    return { id: id || '', nom, moyenne: e(id ? (bloc.moyenne.services[id] || {})[m.id] : bloc.moyenne[m.id]),
      total: m.personnes ? null : e(id ? (bloc.total.services[id] || {})[m.id] : bloc.total[m.id]),
      pic: pic && { date: pic.date, v: e(pic.v) }, heuresSup: t.heuresSup || 0, retards: t.commandesEnRetard || 0, jamais: t.commandesJamaisFinies || 0, n: jours.length };
  };
  const office = b.joursTravail.some(w => w.total && (w.total.heuresSupOffice > 0 || w.total.heuresSupOfficeEncadrement > 0));
  return { personnes: !!m.personnes, complets: complets.length, mesures: PV.MESURES.filter(x => !x.office || office).map(x => x.nom),
    rangs: [rang(null, 'Unité'), ...PV.servicesOrdonnes(b, Sim.periode.a.ordre).map(s => rang(s.id, s.nom))] };
};
/** Le tableau de la vue, lu dans la page. */
const LU = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), q = (r, s) => r.querySelector(s);
  const sel = document.getElementById('periode-mesure'), mois = document.getElementById('pv-mois-service');
  return { mesure: sel && sel.value, mesures: sel ? [...sel.options].map(o => n(o.textContent)) : [], mois: mois ? [...mois.options].map(o => n(o.textContent)) : null,
    caption: n((document.querySelector('#pv-periode .pv-services caption') || {}).textContent),
    colonnes: [...document.querySelectorAll('#pv-periode .pv-services thead th')].map(th => n(th.textContent)),
    rangs: [...document.querySelectorAll('#pv-periode .pv-services tbody tr')].map(tr => ({ id: tr.dataset.pvService, nom: n(q(tr, 'th').textContent),
      lien: !!q(tr, 'th a[data-pv="service"]'), moyenne: n(q(tr, '[data-col="moyenne"]').textContent), total: q(tr, '[data-col="total"]') ? n(q(tr, '[data-col="total"]').textContent) : null,
      pic: n(q(tr, '[data-col="pic"]').textContent), heuresSup: n(q(tr, '[data-col="heures-sup"]').textContent), retards: n(q(tr, '[data-col="retards"]').textContent),
      n: +q(tr, 'svg.pvg-mini').dataset.n, ronds: tr.querySelectorAll('svg.pvg-mini .pvg-pic').length, nomCourbe: q(tr, '.pv-mini').getAttribute('aria-label') })) };
};

/** Le tableau contre le bilan, pour la mesure et le mois choisis. */
async function contre(page, U, mesure, mois) {
  const A = await page.evaluate(ATTENDU, { mesure, mois }), L = await page.evaluate(LU);
  const cols = ['Service', 'Jour par jour', 'Moyenne par jour', ...(A.personnes ? [] : ['Total']), 'Jour le plus chargé', 'Heures sup indicatif', 'Commandes en retard'];
  assert.deepEqual(L.colonnes, cols, U + mesure + ' : les colonnes');
  assert.ok(cols.length <= 7, U + 'sept colonnes au plus');
  assert.equal(L.mesure, mesure, U + 'la mesure choisie');
  assert.deepEqual(L.mesures, A.mesures, U + 'la liste « Mesure » : toutes les mesures d’avant');
  assert.match(L.caption, new RegExp('^' + (mois ? '\\S+ 2031' : 'La période') + ' : ' + A.complets + ' jours? complets? ;'), U + 'la légende du tableau dit les jours complets');
  assert.deepEqual(L.rangs.map(r => [r.id, r.nom, r.lien]), A.rangs.map(r => [r.id, r.nom, !!r.id]), U + 'la rangée « Unité », puis les services dans l’ordre d’aujourd’hui');
  for (const [i, a] of A.rangs.entries()) {
    const l = L.rangs[i], T = U + mesure + (mois ? ', ' + mois : '') + ', ' + a.nom + ' : ';
    assert.equal(l.moyenne, net(a.moyenne), T + 'la moyenne par jour');
    assert.equal(l.total, a.total === null ? null : net(a.total), T + 'le total');
    assert.equal(l.pic, a.pic ? net(a.pic.v) + ' ' + jourCourt(a.pic.date) : '—', T + 'le jour le plus chargé');
    assert.equal(l.heuresSup, heures(a.heuresSup), T + 'les heures sup');
    // Évolution 54 (c) : à côté, avec sa marque, les commandes jamais finies, quand il y en a.
    assert.equal(l.retards, fr(a.retards) + (a.jamais ? ' ' + (a.jamais >= 2 ? fr(a.jamais) + ' jamais finies' : '1 jamais finie') : ''), T + 'les commandes en retard');
    assert.equal(l.n, a.n, T + 'la petite courbe : un point par jour');
    assert.equal(l.ronds, a.pic ? 1 : 0, T + 'le jour le plus chargé, marqué dans la petite courbe');
    assert.ok(l.nomCourbe.startsWith(a.nom + ', '), T + 'la petite courbe a un nom : ' + l.nomCourbe);
  }
  return A;
}

/** La bulle d'une petite courbe : au focus, le jour le plus chargé ; les flèches ; la souris ; elle passe au-dessus. */
async function bulle(page, U, A, mesure) {
  const r = A.rangs.find(x => x.pic) || A.rangs[0], cadre = page.locator(`#pv-periode .pv-mini[data-service="${r.id}"]`);
  const lire = () => cadre.evaluate(c => { const b = c.querySelector('.pvg-bulle'), k = c.getBoundingClientRect(), x = b.getBoundingClientRect();
    return { vue: !b.hidden, texte: b.textContent.replace(/\s+/g, ' ').trim(), dessus: x.bottom <= k.top + 2, curseur: !c.querySelector('.pvg-curseur').hasAttribute('hidden') }; });
  await cadre.focus(); await page.waitForTimeout(60);
  let b = await lire();
  assert.ok(b.vue && b.curseur, U + 'au focus, la bulle et le trait du jour');
  if (r.pic) assert.equal(b.texte, jourCourt(r.pic.date) + ' : ' + net(r.pic.v), U + 'la bulle dit le jour le plus chargé et sa valeur');
  assert.ok(b.dessus, U + 'la bulle passe au-dessus de la rangée');
  await page.keyboard.press('Home'); b = await lire();
  const premier = await page.evaluate(() => Sim.periode.resultat.bilan.joursTravail[0].date);
  assert.ok(b.texte.startsWith(jourCourt(premier) + ' : '), U + '« Début » : le premier jour : ' + b.texte);
  await page.keyboard.press('ArrowRight'); b = await lire();
  const second = await page.evaluate(() => Sim.periode.resultat.bilan.joursTravail[1].date);
  assert.ok(b.texte.startsWith(jourCourt(second) + ' : '), U + '« → » : le jour suivant : ' + b.texte);
  await page.evaluate(() => document.activeElement.blur()); b = await lire();
  assert.ok(!b.vue, U + 'hors du focus, la bulle s’en va');
  const box = await cadre.locator('svg').boundingBox();
  await page.mouse.move(box.x + box.width - 6, box.y + box.height / 2); await page.waitForTimeout(60); b = await lire();
  assert.ok(b.vue && b.texte.includes(' : '), U + 'à la souris, la bulle du jour survolé : ' + b.texte);
  await page.mouse.move(1, 1); await page.waitForTimeout(60);
  assert.ok(!(await lire()).vue, U + 'la souris partie, la bulle s’en va');
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    // ---- L'unité fictive, un mois, thème clair. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, 'clair'), U = 'fictive, un mois, clair : ';
      try {
        await simuler(page); await vue(page, 'services');
        const A = await contre(page, U, 'personnes', null);
        assert.equal(await page.locator('#pv-mois-service').count(), 0, U + 'un mois : pas de choix du mois');
        await bulle(page, U, A, 'personnes');
        await budget(page, U, 'services, personnes', bilan);
        // La mesure change la petite courbe, la moyenne et le jour le plus chargé ; le focus reste sur la liste.
        for (const m of ['heuresSup', 'commandesEnRetard']) {
          await page.locator('#periode-mesure').selectOption(m); await page.waitForTimeout(120);
          assert.equal(await page.evaluate(() => document.activeElement.id), 'periode-mesure', U + m + ' : le focus reste sur « Mesure »');
          await contre(page, U, m, null);
        }
        await budget(page, U, 'services, heures sup', bilan);
        bilan.push(U + 'les rangées « Unité » et des services, contre le bilan, pour trois mesures ; la bulle des petites courbes');
        // Le nom d'un service mène à sa fiche : à la souris, puis au clavier.
        const id = A.rangs[1].id;
        await page.locator(`#pv-periode a[data-pv="service"][data-service="${id}"]`).click(); await page.waitForTimeout(250);
        assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, Sim.unite.choisi]), ['mu-services', id], U + 'le nom d’un service mène à sa fiche');
        await nav.aller(page, 'j-periode'); await vue(page, 'services');
        assert.equal(await page.locator('#periode-mesure').inputValue(), 'commandesEnRetard', U + 'la mesure reste choisie pendant la session');
        const id2 = A.rangs[2].id;
        await page.locator(`#pv-periode a[data-pv="service"][data-service="${id2}"]`).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
        assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, Sim.unite.choisi]), ['mu-services', id2], U + 'au clavier aussi');
        bilan.push(U + 'le nom d’un service mène à sa fiche, à la souris et au clavier');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- L'unité fictive, deux mois, thème sombre : le choix du mois. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 45, 'sombre'), U = 'fictive, deux mois, sombre : ';
      try {
        await simuler(page); await vue(page, 'services');
        await contre(page, U, 'personnes', null);
        const L = await page.evaluate(LU);
        assert.deepEqual(L.mois, ['Toute la période', 'mars 2031', 'avril 2031'], U + 'le choix du mois');
        for (const mois of ['2031-03', '2031-04']) {
          await page.locator('#pv-mois-service').selectOption(mois); await page.waitForTimeout(120);
          assert.equal(await page.evaluate(() => document.activeElement.id), 'pv-mois-service', U + mois + ' : le focus reste sur « Mois »');
          await contre(page, U, 'personnes', mois);
        }
        await page.locator('#periode-mesure').selectOption('hommeMinutes'); await page.waitForTimeout(120);
        await contre(page, U, 'hommeMinutes', '2031-04');
        await budget(page, U, 'services, un mois choisi', bilan);
        // Le mois choisi vaut pour la visite.
        await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'j-periode'); await vue(page, 'services');
        assert.equal(await page.locator('#pv-mois-service').inputValue(), '', U + 'revenir sur la page : « Toute la période »');
        bilan.push(U + 'le choix du mois : les totaux et les moyennes de chaque mois, puis de la période');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- La grande unité fictive, un mois, dans les deux thèmes. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'grande', 31, 'clair'), U = 'grande, un mois, ';
      try {
        await simuler(page); await vue(page, 'services');
        const A = await contre(page, U + 'clair : ', 'personnes', null);
        await budget(page, U + 'clair : ', 'services', bilan);
        await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; }); await page.waitForTimeout(150);
        await budget(page, U + 'sombre : ', 'services', bilan);
        bilan.push(U + A.rangs.length + ' rangées contre le bilan');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-services-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
