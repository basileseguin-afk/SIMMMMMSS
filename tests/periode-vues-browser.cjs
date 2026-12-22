/* Évolution 39 — la page « Période » refaite : l'en-tête et les quatre vues.
 *
 * Sur l'unité fictive, un programme daté fictif d'un mois puis de deux (tests/periode-vues-fictif.cjs), et sur la grande
 * unité fictive, à 1 366 × 768, dans les deux thèmes :
 *   1. la phrase de la page dit la période (« Mars 2031 : 31 journées de vols, du 01/03 au 31/03. ») ; à droite, le calage
 *      utilisé, « Simuler / Relancer la période », l'export (une fois simulée), « ? » ;
 *   2. une fois simulée, quatre vues, à la manière de « Liste · Étapes » : « Vue d'ensemble » d'abord ; passer d'une vue à
 *      l'autre ne recalcule rien (le résultat reste le même objet) et répond en moins d'une seconde, à la souris et au
 *      clavier ; la vue vaut pour la visite : quitter la page et y revenir ramène à « Vue d'ensemble » ;
 *   3. « Vue d'ensemble » : les quatre chiffres sont ceux du bilan ; la courbe des personnes (un rond par jour, creux pour
 *      un jour incomplet, un cercle par jour à retards, le jour le plus chargé marqué et nommé, la moyenne, les week-ends)
 *      et les heures sup en barres, sur le même axe ; la bulle d'un jour à la souris et aux flèches ; le calendrier, l'état
 *      et les personnes de chaque jour, la moyenne de chaque jour de la semaine, un lien vers sa journée (à la souris et au
 *      clavier) ; « ‹ » et « › » sur deux mois ; les trois jours à regarder ; « Tous les jours → » ;
 *   4. chaque vue tient le budget de la règle 8, en haut et en bas de sa zone, dans les deux thèmes, sur les deux unités.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { nav, VUES, SECONDE, jourCourt, net, fr, enDeux, lancer, ouvrir, simuler, vue, budget } = require('./periode-vues-page.cjs');

/** Ce que le bilan dit, sans passer par la page : les jours, leur état, les quatre chiffres, les jours à regarder. */
function attendu(b, vols) {
  // Évolution 54 (c) : les commandes jamais finies du jour (le samedi, le « Montage » de l'unité variée en laisse cinq) ;
  // elles l'emportent sur le retard.
  const jours = b.joursTravail.map(w => ({ date: w.date, complet: w.complet, personnes: w.total.personnes, heuresSup: w.total.heuresSup || 0, retards: w.total.commandesEnRetard || 0,
    jamais: w.total.commandesJamaisFinies || 0 }));
  for (const j of jours) j.etat = !j.complet ? 'incomplet' : j.jamais > 0 ? 'jamais-finies' : j.retards > 0 ? 'retards' : j.heuresSup > 0 ? 'heures-sup' : 'sans-souci';
  const c = jours.filter(j => j.complet), p = c.map(j => j.personnes), max = Math.max(...p), pic = c.find(j => j.personnes === max);
  const regarder = c.map((j, i) => ({ j, i })).sort((x, y) => y.j.jamais - x.j.jamais || y.j.retards - x.j.retards || y.j.heuresSup - x.j.heuresSup || y.j.personnes - x.j.personnes || x.i - y.i).slice(0, 3).map(x => x.j);
  return { jours, regarder, pic,
    chiffres: { personnes: [fr(b.periode.moyenne.personnes), Math.min(...p) === max ? 'chaque jour' : 'de ' + Math.min(...p) + ' à ' + max + ' selon le jour'],
      pic: [fr(pic.personnes), jourCourt(pic.date) + (vols.has(pic.date) ? ', ' + vols.get(pic.date) + (vols.get(pic.date) >= 2 ? ' vols' : ' vol') : '')],
      heuresSup: [enDeux(b.periode.total.heuresSup), c.filter(j => j.heuresSup > 0).length],
      retards: [fr(b.periode.total.commandesEnRetard), c.filter(j => j.retards > 0).length],
      jamais: [b.periode.total.commandesJamaisFinies || 0, c.filter(j => j.jamais > 0).length] } };
}
const surJours = n => (n ? 'sur ' + n + (n >= 2 ? ' jours' : ' jour') : 'aucun jour');

/** La vue d'ensemble, lue dans la page. */
const ENSEMBLE = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), q = s => document.querySelector('#pv-periode ' + s);
  const chiffre = k => { const e = q('[data-chiffre="' + k + '"]'); return e && [n(e.querySelector('.pv-ch-nom').textContent), n(e.querySelector('.pv-ch-nombre').textContent), n(e.querySelector('.pv-ch-unite').textContent), n(e.querySelector('.pv-ch-contexte').textContent)]; };
  const svg = q('svg.pvg-personnes'), barres = q('svg.pvg-heures-sup');
  return { chiffres: Object.fromEntries(['personnes', 'pic', 'heures-sup', 'retards'].map(k => [k, chiffre(k)])), jamais: n((q('[data-chiffre="retards"] .pv-ch-jamais') || {}).textContent),
    titre: n((q('#pv-t-courbe') || {}).textContent),
    courbe: svg && { nom: svg.getAttribute('aria-label'), points: svg.querySelectorAll('circle.pvg-point').length, creux: svg.querySelectorAll('circle.pvg-point.pvc-incomplet').length,
      retards: svg.querySelectorAll('circle.pvg-retard').length, jamais: svg.querySelectorAll('.pvg-jamais').length, pic: svg.querySelectorAll('circle.pvg-pic').length, picMot: n((svg.querySelector('.pvg-pic-mot') || {}).textContent),
      moyenne: !!svg.querySelector('.pvg-moyenne'), weekends: svg.querySelectorAll('.pvg-weekend').length, n: +svg.dataset.n, largeur: svg.getBoundingClientRect().width },
    barres: barres && { nom: barres.getAttribute('aria-label'), n: barres.querySelectorAll('.pvg-barre').length, memeAxe: barres.dataset.n === (svg && svg.dataset.n) && barres.getAttribute('width') === (svg && svg.getAttribute('width')) },
    legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(e => n(e.textContent)),
    mois: n((q('.pvm-nom') || {}).textContent),
    places: [...document.querySelectorAll('#pv-periode .pvm-jour')].map(td => ({ etat: td.dataset.etat, date: td.querySelector('a').dataset.date, pers: n(td.querySelector('.pvm-pers').textContent), mot: n(td.querySelector('.pvm-mot').textContent),
      fond: getComputedStyle(td).backgroundColor, cadre: getComputedStyle(td).boxShadow, texte: getComputedStyle(td.querySelector('.pvm-pers')).color })),
    colonnes: [...document.querySelectorAll('#pv-periode .pvm-table thead th')].map(th => n(th.textContent)),
    moyennes: [...document.querySelectorAll('#pv-periode .pvm-moyennes td')].map(td => n(td.textContent)),
    legendeMois: [...document.querySelectorAll('#pv-periode .pvm-legende .pvm-l')].map(e => e.dataset.etat + ':' + n(e.textContent)),
    regarder: [...document.querySelectorAll('#pv-periode .pv-regarder .pv-rangee')].map(li => ({ date: li.dataset.pvRegarder, raison: li.dataset.raison, texte: n(li.textContent) })) };
};

/** La vue d'ensemble, contre le bilan : les chiffres, la courbe, les barres, le calendrier, les jours à regarder. */
async function ensemble(page, U, bilan, o = {}) {
  await vue(page, 'ensemble');
  const r = await page.evaluate(() => { const d = Sim.periode.description(), f = Sim.periode.a.departsFixes ? Sim.periode.a.departsFixes() : new Map();
    return { b: JSON.parse(JSON.stringify(Sim.periode.resultat.bilan)), vols: d.parJour.map(j => [j.date, j.departs - (f.get(j.date) || 0)]), mois: [d.debut.slice(0, 7), d.fin.slice(0, 7)] }; });
  const A = attendu(r.b, new Map(r.vols)), e = await page.evaluate(ENSEMBLE);
  // 1. Les quatre chiffres.
  assert.deepEqual(e.chiffres.personnes, ['Personnes par jour', A.chiffres.personnes[0], 'personnes', A.chiffres.personnes[1]], U + 'personnes par jour');
  assert.deepEqual(e.chiffres.pic, ['Jour le plus chargé', A.chiffres.pic[0], 'personnes', A.chiffres.pic[1]], U + 'le jour le plus chargé');
  assert.deepEqual(e.chiffres['heures-sup'], ['Heures sup', ...A.chiffres.heuresSup[0], surJours(A.chiffres.heuresSup[1])], U + 'les heures sup');
  const [jamais, joursJamais] = A.chiffres.jamais;
  if (!jamais) {
    assert.deepEqual(e.chiffres.retards, ['Commandes en retard', A.chiffres.retards[0], +r.b.periode.total.commandesEnRetard >= 2 ? 'commandes' : 'commande', surJours(A.chiffres.retards[1])], U + 'les commandes en retard');
    assert.equal(e.jamais, '', U + 'sans commande jamais finie : le chiffre d’avant');
  } else {
    // Évolution 54 (c) : le quatrième chiffre dit les deux, « N en retard » et « N jamais finies, sur N jours ».
    assert.deepEqual(e.chiffres.retards, ['Commandes', A.chiffres.retards[0], 'en retard', surJours(A.chiffres.retards[1])], U + 'les commandes en retard');
    assert.equal(e.jamais, fr(jamais) + (jamais >= 2 ? ' jamais finies, ' : ' jamais finie, ') + surJours(joursJamais), U + 'les commandes jamais finies');
  }
  // 2. La courbe et les barres, sur le même axe des jours.
  const n = A.jours.length;
  assert.equal(e.titre, 'Personnes de l’unité, jour par jour');
  assert.deepEqual([e.courbe.n, e.courbe.points, e.courbe.creux, e.courbe.retards, e.courbe.pic, e.courbe.moyenne],
    [n, n, A.jours.filter(j => !j.complet).length, A.jours.filter(j => j.complet && j.retards > 0).length, 1, true], U + 'la courbe : ' + JSON.stringify(e.courbe));
  assert.equal(e.courbe.jamais, A.jours.filter(j => j.complet && j.jamais > 0).length, U + 'un losange par jour qui a une commande jamais finie');
  assert.equal(e.courbe.picMot, 'le plus chargé : ' + jourCourt(A.pic.date) + ', ' + A.pic.personnes, U + 'le jour le plus chargé, nommé');
  assert.equal(e.courbe.weekends, A.jours.filter(j => [0, 6].includes(new Date(j.date + 'T12:00:00Z').getUTCDay())).length, U + 'les week-ends');
  assert.match(e.courbe.nom, /^Personnes de l’unité, jour par jour, du \d\d\/\d\d au \d\d\/\d\d : /, U + 'la courbe a un nom');
  assert.ok(e.barres.memeAxe && e.barres.n === A.jours.filter(j => j.heuresSup > 0).length, U + 'les barres des heures sup, sur le même axe : ' + JSON.stringify(e.barres));
  assert.match(e.barres.nom, /^Heures sup, jour par jour : /);
  for (const k of ['personnes de l’unité', 'moyenne', 'jour le plus chargé', 'week-end']) assert.ok(e.legende.includes(k), U + 'la légende dit « ' + k + ' »');
  // La bulle : au focus, le jour le plus chargé ; la flèche droite, le jour suivant.
  await page.locator('#pv-periode .pvg-cadre').focus(); await page.waitForTimeout(80);
  const bulle = () => page.evaluate(() => { const b = document.querySelector('#pv-periode .pvg-cadre > .pvg-bulle'); return b.hidden ? null : b.textContent; });
  const k = A.jours.findIndex(j => j.date === A.pic.date);
  assert.match(await bulle(), new RegExp('^' + jourCourt(A.pic.date) + ' : ' + A.pic.personnes + ' personnes'), U + 'au focus, la bulle du jour le plus chargé');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60);
  if (k + 1 < n) assert.match(await bulle(), new RegExp('^' + jourCourt(A.jours[k + 1].date) + ' : '), U + 'la flèche droite lit le jour suivant');
  const svgBox = await page.locator('#pv-periode svg.pvg-personnes').boundingBox();
  await page.mouse.move(svgBox.x + svgBox.width - 20, svgBox.y + 60); await page.waitForTimeout(60);
  assert.match(await bulle(), new RegExp('^' + jourCourt(A.jours[n - 1].date) + ' : '), U + 'à la souris, la bulle du jour survolé');
  // 3. Le calendrier du premier mois : chaque jour, son état, ses personnes ; la moyenne de chaque jour de la semaine.
  const premier = r.mois[0], duMois = A.jours.filter(j => j.date.startsWith(premier));
  const lirePlaces = p => p.map(x => x.date + ':' + x.etat + ':' + x.pers + ':' + x.mot);
  const ETAT = { 'sans-souci': 'sans souci', 'heures-sup': 'heures sup', retards: 'retards', 'jamais-finies': 'jamais finies', incomplet: 'incomplet' };
  assert.deepEqual(e.colonnes, ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'], U + 'sept colonnes, du lundi au dimanche');
  assert.deepEqual(lirePlaces(e.places), duMois.map(j => j.date + ':' + j.etat + ':' + fr(j.personnes) + ':' + ETAT[j.etat]), U + 'chaque jour du mois : son état, ses personnes');
  const moy = [1, 2, 3, 4, 5, 6, 0].map(d => { const l = duMois.filter(j => j.complet && new Date(j.date + 'T12:00:00Z').getUTCDay() === d).map(j => j.personnes); return 'moy. ' + (l.length ? fr(l.reduce((a, x) => a + x, 0) / l.length) : '—'); });
  assert.deepEqual(e.moyennes, moy, U + 'la moyenne de chaque jour de la semaine');
  assert.deepEqual(e.legendeMois, ['sans-souci:sans souci', 'heures-sup:heures sup', 'retards:retards', ...(A.jours.some(j => j.etat === 'jamais-finies') ? ['jamais-finies:jamais finies'] : []),
    'incomplet:incomplet'], U + 'la légende dit les états en mots');
  const fonds = new Map(); for (const x of e.places) { if (!fonds.has(x.etat)) fonds.set(x.etat, new Set()); fonds.get(x.etat).add(x.fond); }
  for (const [etat, f] of fonds) assert.equal(f.size, 1, U + 'une teinte par état : ' + etat);
  // Évolution 54 (c) : « jamais finies » garde la teinte du retard (le pire des deux, aucun jeton de plus), avec un cadre à elle.
  const teintes = [...fonds].filter(([etat]) => etat !== 'jamais-finies');
  assert.equal(new Set(teintes.map(([, f]) => [...f][0])).size, teintes.length, U + 'des teintes différentes d’un état à l’autre');
  for (const x of e.places.filter(p => p.etat === 'jamais-finies')) {
    assert.ok(x.cadre && x.cadre !== 'none' && (!fonds.has('retards') || [...fonds.get('retards')][0] === x.fond), U + 'jamais finies : la teinte du retard, et son cadre — ' + JSON.stringify(x));
    assert.equal(e.places.filter(p => p.etat === 'retards').some(p => p.cadre === x.cadre), false, U + 'le cadre la distingue du retard');
  }
  // La bulle d'un jour du calendrier, au survol.
  const un = duMois.find(j => j.complet);
  await page.locator(`#pv-periode .pvm-lien[data-date="${un.date}"]`).hover(); await page.waitForTimeout(60);
  assert.match(await page.evaluate(() => { const b = document.querySelector('#pv-periode .pvm-cadre > .pvg-bulle'); return b.hidden ? '' : b.textContent; }), new RegExp('^' + jourCourt(un.date) + ' : '), U + 'la bulle d’un jour du calendrier');
  // 4. Les jours à regarder.
  assert.deepEqual(e.regarder.map(x => x.date + ':' + x.raison), A.regarder.map(j => j.date + ':' + (j.jamais > 0 ? 'jamais-finies' : j.retards > 0 ? 'retards' : j.heuresSup > 0 ? 'heures-sup' : 'charge')), U + 'les trois jours à regarder');
  for (const [i, x] of e.regarder.entries()) {
    const j = A.regarder[i], tard = j.retards > 0 ? j.retards + (j.retards >= 2 ? ' commandes en retard' : ' commande en retard') : 'commandes à l’heure';
    const dit = j.jamais > 0 ? j.jamais + (j.jamais >= 2 ? ' commandes jamais finies' : ' commande jamais finie') + (j.retards > 0 ? ', ' + tard : '') : tard;
    assert.ok(x.texte.startsWith(jourCourt(j.date)) && x.texte.includes('Ouvrir la journée →') && x.texte.includes(dit), U + 'jour à regarder : ' + x.texte + ' — ' + dit);
  }
  // Plusieurs mois : « › » passe au mois suivant, « ‹ » revient.
  if (r.mois[0] !== r.mois[1]) {
    assert.equal(await page.locator('#pv-periode [data-pv="mois"][data-pas="-1"]').isDisabled(), true, U + '« ‹ » éteint au premier mois');
    await page.locator('#pv-periode [data-pv="mois"][data-pas="1"]').click(); await page.waitForTimeout(150);
    const e2 = await page.evaluate(ENSEMBLE), suivant = A.jours.filter(j => j.date.startsWith(r.mois[1]));
    assert.deepEqual(lirePlaces(e2.places), suivant.map(j => j.date + ':' + j.etat + ':' + fr(j.personnes) + ':' + ETAT[j.etat]), U + '« › » : le mois suivant');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.pv), 'mois', U + 'le focus reste sur les flèches');
    await page.locator('#pv-periode [data-pv="mois"][data-pas="-1"]').click(); await page.waitForTimeout(150);
    assert.equal(net((await page.evaluate(ENSEMBLE)).mois), e.mois, U + '« ‹ » revient');
    bilan.push(U + 'deux mois : « › » et « ‹ » changent de mois');
  }
  // Une journée s'ouvre depuis le calendrier (souris, puis clavier) et depuis les jours à regarder : sa Synthèse.
  if (!o.sansNavigation) {
    await page.locator(`#pv-periode .pvm-lien[data-date="${un.date}"]`).click(); await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.getElementById('periode-jour').value]), ['j-chiffres', un.date], U + 'le calendrier mène à la journée');
    await nav.aller(page, 'j-periode'); await page.waitForTimeout(200);
    const autre = duMois.filter(j => j.complet)[2];
    await page.locator(`#pv-periode .pvm-lien[data-date="${autre.date}"]`).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.getElementById('periode-jour').value]), ['j-chiffres', autre.date], U + 'au clavier aussi');
    await nav.aller(page, 'j-periode'); await page.waitForTimeout(200);
    await page.locator(`#pv-periode .pv-regarder [data-pv="journee"][data-date="${A.regarder[0].date}"]`).click(); await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.getElementById('periode-jour').value]), ['j-chiffres', A.regarder[0].date], U + '« Ouvrir la journée → »');
    await nav.aller(page, 'j-periode'); await page.waitForTimeout(200);
    await page.locator('#pv-periode .pv-tous').click(); await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.querySelector('#pv-periode .pv-corps').dataset.vue), 'jours', U + '« Tous les jours → » mène à « Jour par jour »');
    await vue(page, 'ensemble');
  }
  bilan.push(U + 'vue d’ensemble : les quatre chiffres du bilan, la courbe (' + n + ' jours), les heures sup sur le même axe, le mois (' + duMois.length + ' jours), les trois jours à regarder');
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    // ---- L'unité fictive, un mois, thème clair : l'en-tête, les quatre vues, la vue d'ensemble. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, 'clair'), U = 'fictive, un mois, clair : ';
      try {
        // 1. L'en-tête : la phrase de la page, les gestes à droite.
        assert.equal(await page.locator('#view-intro').innerText(), 'Mars 2031 : 31 journées de vols, du 01/03 au 31/03.', 'la phrase de la page dit la période');
        assert.equal(await page.locator('#pv-periode .pv-etat').innerText(), 'Pas encore simulée.');
        assert.equal(await page.locator('#pv-periode .pv-vues [data-pv="vue"]').count(), 0, 'pas de vue avant la période simulée');
        const ordre = () => page.evaluate(() => [...document.querySelectorAll('#pv-periode .pv-actions > :is(button,span)')].filter(e => e.getClientRects().length && !e.matches('.pv-espace'))
          .map(e => e.matches('[data-pv-calage]') ? 'calage' : e.dataset.pv || (e.matches('.vers-fichiers') ? 'export' : e.textContent.trim())));
        assert.deepEqual(await ordre(), ['calage', 'lancer', 'panneau'], 'à droite : le calage utilisé, « Simuler la période », « ? »');
        await simuler(page);
        assert.deepEqual(await ordre(), ['calage', 'lancer', 'export', 'panneau'], 'simulée : le calage utilisé, « Relancer la période », l’export, « ? »');
        assert.equal(await page.locator('#pv-periode [data-pv=lancer]').innerText(), 'Relancer la période');
        assert.match(await page.locator('#pv-periode .pv-etat').innerText(), /^Simulée : \d+ jours complets, \d+ incomplets?\.$/);
        bilan.push('l’en-tête : la phrase de la page, l’état, le calage utilisé, « Relancer la période », l’export, « ? »');

        // 2. Les quatre vues : « Vue d'ensemble » d'abord ; chacune en moins d'une seconde, sans recalcul.
        const vues = () => page.evaluate(() => [...document.querySelectorAll('#pv-periode .pv-vues [data-pv="vue"]')].map(b => b.dataset.vue + ':' + b.getAttribute('aria-pressed') + ':' + b.textContent));
        assert.deepEqual(await vues(), ['ensemble:true:Vue d’ensemble', 'services:false:Par service', 'jours:false:Jour par jour', 'calage:false:Avant et après calage']);
        await page.evaluate(() => { window.__resultat = Sim.periode.resultat; });
        const temps = {};
        for (const v of [...VUES.slice(1), 'ensemble']) {
          const t = await page.evaluate(v => {
            const t0 = performance.now(); document.querySelector('#pv-periode .pv-vues [data-pv="vue"][data-vue="' + v + '"]').click();
            return { ms: performance.now() - t0, vue: document.querySelector('#pv-periode .pv-corps').dataset.vue, meme: Sim.periode.resultat === window.__resultat };
          }, v);
          assert.ok(t.ms < SECONDE && t.vue === v && t.meme, v + ' : en moins d’une seconde, sans recalcul : ' + JSON.stringify(t));
          temps[v] = Math.round(t.ms);
        }
        // Au clavier : le bouton d'une vue se choisit par Entrée ; le focus reste sur lui.
        await page.locator('#pv-periode .pv-vues [data-pv="vue"][data-vue="jours"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
        assert.deepEqual(await page.evaluate(() => [document.querySelector('#pv-periode .pv-corps').dataset.vue, document.activeElement.dataset.vue]), ['jours', 'jours'], 'au clavier');
        // La vue vaut pour la visite.
        await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'j-periode'); await page.waitForTimeout(200);
        assert.equal(await page.evaluate(() => document.querySelector('#pv-periode .pv-corps').dataset.vue), 'ensemble', 'revenir sur la page : « Vue d’ensemble »');
        bilan.push('quatre vues, « Vue d’ensemble » d’abord ; changer de vue : ' + JSON.stringify(temps) + ' ms, sans recalcul ; au clavier ; la vue vaut pour la visite');

        // 3. La vue d'ensemble ; 4. au budget.
        await ensemble(page, U, bilan);
        await budget(page, U, 'ensemble', bilan);
        assert.deepEqual(erreurs, [], 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- L'unité fictive, deux mois, thème sombre. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 45, 'sombre'), U = 'fictive, deux mois, sombre : ';
      try {
        assert.equal(await page.locator('#view-intro').innerText(), 'Mars à avril 2031 : 45 journées de vols, du 01/03 au 14/04.');
        await simuler(page);
        await ensemble(page, U, bilan, { sansNavigation: true });
        await budget(page, U, 'ensemble', bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- La grande unité fictive, un mois, dans les deux thèmes. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'grande', 31, 'clair'), U = 'grande, un mois, ';
      try {
        await simuler(page);
        await ensemble(page, U + 'clair : ', bilan, { sansNavigation: true });
        await budget(page, U + 'clair : ', 'ensemble', bilan);
        await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; }); await page.waitForTimeout(150);
        await budget(page, U + 'sombre : ', 'ensemble', bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-vues-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
