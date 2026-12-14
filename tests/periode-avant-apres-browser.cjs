/* Évolution 39 (f) — la vue « Avant et après calage » de la page « Période » ; ce que le calage change ailleurs dans la page.
 *
 * Sur l'unité fictive et la grande unité fictive, un programme daté fictif d'un mois, et des mois passés fabriqués d'après
 * leur propre période (tests/periode-vues-page.cjs, utiliserUnCalage), à 1 366 × 768, dans les deux thèmes :
 *   1. sans calage utilisé : une ligne, « Aucun calage utilisé. », et un lien vers « Calage » ; sans mois passés, la
 *      phrase seule ; quand des mois passés couvrent la période, la courbe d'avant dessous, le calcul et le réel des mois
 *      passés, jour par jour, avec leur légende (RETOUCHE 51.1 c) ;
 *   2. un calage utilisé : trois chiffres, en ETP (évolution 44 b), la moyenne du simulé des groupes, « Aux temps par
 *      vol » (`unite[i].simule`), et du résultat calé (`unite[i].prevu`) sur les jours complets, leur écart en ETP et en
 *      part du simulé, ceux de `prevuDesJours` ;
 *   3. « Ce calage, jugé sur vos mois passés » : ses trois critères, chacun avec sa zone admise (les seuils lus dans
 *      moteur/apprendre.js), sa valeur et « tient » ou « ne tient pas », ceux de son verdict ; « Voir ce calage → » ouvre
 *      ce calage dans la page « Calage » ; un calage à refaire le dit ici ;
 *   4. la courbe « Avant et après, jour par jour, en ETP » : aux temps par vol, le résultat calé, l'espace entre les deux ; le
 *      réel des mois passés, un point par jour qui en a ; la bulle d'un jour, au clavier et à la souris ;
 *   5. le tableau des groupes du calage : avant → après et l'écart en ETP, le sens de l'écart, « Ce que fait le calage »
 *      avec les mots de la page « Calage » ;
 *   6. la vue d'ensemble avec un calage : le premier chiffre reste le calcul ; sa seconde ligne, le prévu calé de l'unité,
 *      arrondi, en ETP, sans plage (évolution 46 b) ; la fourchette, « d'après les heures réelles (ETP) » dans la légende
 *      (RETOUCHE 51.1 a ; évolution 44 b) ;
 *   7. les vues tiennent le budget de la règle 8.
 * Unité, vols, compagnies, équipes, rôles et heures fictifs. */
const assert = require('node:assert/strict');
const { nav, T, jourCourt, net, fr, lancer, ouvrir, simuler, vue, budget, utiliserUnCalage } = require('./periode-vues-page.cjs');
const R = require('../moteur/reel.js'), C = require('../moteur/calage-periode.js'), AP = require('../moteur/apprendre.js'), CP = require('../calage-page.js');

const moyenne = l => l.reduce((a, x) => a + x, 0) / l.length;
const signe = (x, k = 1) => (Math.round(x * 10 ** k) === 0 ? '' : x > 0 ? '+' : '−') + fr(Math.abs(x), k);
const pct = (x, k = 1, s = false) => (s ? signe(x * 100, k) : fr(x * 100, k)) + ' %';

/** La vue « Avant et après calage », lue dans la page. */
const LU = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), q = s => document.querySelector('#pv-periode ' + s);
  const chiffre = k => { const e = q('[data-chiffre="' + k + '"]'); return e ? [...e.querySelectorAll('p')].map(p => n(p.textContent)) : null; };
  const svg = q('svg.pvg-avant-apres');
  return { aucun: q('[data-pv-aucun]') ? n(q('[data-pv-aucun]').textContent) : null,
    chiffres: { tel: chiffre('tel-quel'), cale: chiffre('cale'), ecart: chiffre('ecart') },
    titre: n((q('#pv-t-verdict') || {}).textContent), refaire: q('.pv-refaire') ? n(q('.pv-refaire').textContent) : null,
    criteres: [...document.querySelectorAll('#pv-periode .pv-critere')].map(li => ({ code: li.dataset.critere, nom: n(li.querySelector('.pv-c-nom').textContent),
      valeur: n(li.querySelector('.pv-c-valeur').textContent), zone: n(li.querySelector('.pv-c-zone').textContent), verdict: n(li.querySelector('.pv-c-verdict').textContent),
      barre: !!li.querySelector('svg.pvg-critere .pvg-zone'), repere: !!li.querySelector('svg.pvg-critere .pvg-repere'), nomBarre: li.querySelector('.pv-c-barre').getAttribute('aria-label') })),
    courbe: svg && { nom: svg.getAttribute('aria-label'), tel: svg.querySelectorAll('.pvg-tel-quel').length, cale: svg.querySelectorAll('.pvg-cale').length,
      entre: svg.querySelectorAll('.pvg-entre').length, reel: svg.querySelectorAll('.pvc-reel').length, points: svg.querySelectorAll('.pvc-reel-point').length, n: +svg.dataset.n },
    legende: [...document.querySelectorAll('#pv-periode .pv-corps .pvg-legende span')].map(s => n(s.textContent)),
    groupes: [...document.querySelectorAll('#pv-periode .pv-groupes tbody tr')].map(tr => [n(tr.querySelector('th').textContent), !!tr.querySelector('svg.pvg-haltere'),
      n(tr.querySelector('[data-col="avant-apres"]').textContent), n(tr.querySelector('[data-col="ecart"]').textContent), n(tr.querySelector('[data-col="fait"]').textContent)]),
    colonnes: [...document.querySelectorAll('#pv-periode .pv-groupes thead th')].map(th => n(th.textContent)) };
};

/** La vue, contre `prevuDesJours`, le verdict du calage et les seuils de moteur/apprendre.js. */
async function contre(page, U, calage, bilan, o = {}) {
  await vue(page, 'calage');
  const L = await page.evaluate(LU), w = bilan.joursTravail;
  const prevu = C.prevuDesJours(calage.politique, calage.correspondance, w, R.simuleDe), ici = w.map((x, i) => (x.complet ? i : -1)).filter(i => i >= 0);
  const tel = moyenne(ici.map(i => prevu.unite[i].simule)), cale = moyenne(ici.map(i => prevu.unite[i].prevu));
  // 1. Les trois chiffres.
  // Évolution 44 (b) : en ETP ; le simulé des groupes s'appelle « Aux temps par vol » (« Calcul tel quel » avant).
  assert.deepEqual(L.chiffres.tel, ['Aux temps par vol', fr(tel, 1) + ' ETP', 'moyenne de ' + ici.length + ' jours complets'], U + 'aux temps par vol');
  assert.deepEqual(L.chiffres.cale, ['Avec le calage', fr(cale, 1) + ' ETP', 'd’après les heures réelles'], U + 'avec le calage');
  assert.deepEqual(L.chiffres.ecart, ['Écart du calage', signe(cale - tel) + ' ETP', pct((cale - tel) / tel, 1, true) + ' par rapport aux temps par vol'], U + 'l’écart du calage');
  // 2. Le verdict : les seuils lus, les valeurs et l'état du verdict gardé.
  assert.equal(L.titre, 'Ce calage, jugé sur vos mois passés');
  const S = AP.SEUILS, k = c => calage.verdict.criteres.find(x => x.code === c);
  const zones = { ecart: pct(S.ecart, 0) + ' au plus', biais: 'de ' + pct(-S.biais, 0, true) + ' à ' + pct(S.biais, 0, true), bande: 'de ' + fr(S.bande[0] * 100) + ' à ' + pct(S.bande[1], 0) + ' des jours' };
  const valeurs = { ecart: pct(k('ecart').valeur), biais: pct(k('biais').valeur, 1, true), bande: pct(k('bande').valeur, 0) + ' des jours' };
  assert.deepEqual(L.criteres.map(c => [c.code, c.nom, c.valeur, c.zone, c.verdict, c.barre, c.repere]),
    ['ecart', 'biais', 'bande'].map((c, i) => [c, ['Écart moyen par jour', 'Biais', 'Jours dans la fourchette'][i], valeurs[c], 'admis : ' + zones[c], k(c).tient ? 'tient' : 'ne tient pas', true, true]),
    U + 'les trois critères : la zone admise (les seuils lus), la valeur, « tient » ou non');
  for (const c of L.criteres) assert.ok(c.nomBarre.startsWith(c.nom + ' : '), U + 'chaque barre a un nom : ' + c.nomBarre);
  assert.equal(L.refaire, o.refaire || null, U + 'à refaire ou non');
  // 3. La courbe et le réel des mois passés.
  const reel = o.reel || [];
  assert.ok(L.courbe && L.courbe.tel === 1 && L.courbe.cale === 1 && L.courbe.n === w.length, U + 'la courbe : aux temps par vol, le résultat calé, ' + w.length + ' jours : ' + JSON.stringify(L.courbe));
  assert.equal(L.courbe.reel, reel.length ? 1 : 0, U + 'le trait du réel');
  assert.equal(L.courbe.points, reel.length, U + 'un point par jour qui a des heures dans les mois passés');
  assert.ok(L.courbe.nom.startsWith('Avant et après, jour par jour, en ETP, du ' + w[0].date.slice(8, 10) + '/' + w[0].date.slice(5, 7) + ' au '), U + 'la courbe a un nom : ' + L.courbe.nom);
  assert.match(L.courbe.nom, / : aux temps par vol, [\d,]+ ETP en moyenne, et le résultat calé, [\d,]+ ETP en moyenne/, U + 'son nom dit les ETP');
  assert.deepEqual(L.legende.slice(0, 2), ['aux temps par vol', 'avec le calage'], U + 'la légende');
  assert.equal(L.legende.includes('réel des mois passés'), reel.length > 0, U + 'la légende dit le réel quand il y en a');
  // 4. Les groupes, avec les mots de la page « Calage ».
  assert.deepEqual(L.colonnes, ['Groupe', 'Avant et après', 'Avant → après (ETP)', 'Écart (ETP)', 'Ce que fait le calage'], U + 'cinq colonnes');
  const mots = new Map(CP.groupesDuCalage(calage).map(g => [g.nom, g.prevu]));
  assert.deepEqual(L.groupes, prevu.lignes.map(l => {
    const t = moyenne(ici.map(i => l.jours[i].simule)), c = moyenne(ici.map(i => l.jours[i].prevu));
    return [l.nom, true, fr(t, 1) + ' → ' + fr(c, 1), signe(c - t), mots.get(l.nom)];
  }), U + 'une rangée par groupe : avant → après, l’écart, ce que fait le calage');
  return { tel, cale, prevu };
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    // ---- Sans calage utilisé : une ligne et un lien. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, 'sombre'), U = 'fictive, sans calage, sombre : ';
      try {
        await simuler(page); await vue(page, 'calage');
        assert.equal((await page.evaluate(LU)).aucun, 'Aucun calage utilisé. Calage →', U + 'une ligne et un lien');
        assert.equal(await page.locator('#pv-periode svg.pvg-reel, #pv-periode .pvg-cadre').count(), 0, U + 'sans mois passés : la phrase seule (RETOUCHE 51.1 c)');
        await budget(page, U, 'calage', bilan);
        await page.locator('#pv-periode [data-pv-aucun] [data-pv="calage"]').click(); await page.waitForTimeout(200);
        assert.equal(await page.evaluate(() => document.body.dataset.sous), 'rg-calage', U + 'le lien mène à la page « Calage »');
        bilan.push(U + '« Aucun calage utilisé. », un lien vers « Calage »');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- RETOUCHE 51.1 (c) : sans calage utilisé, des mois passés qui couvrent la période : le calcul et le réel. ----
    for (const [unite, theme] of [['fictive', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', des mois passés sans calage, ' + theme + ' : ';
      try {
        await simuler(page);
        const { bilan: b } = await utiliserUnCalage(page, site, unite, 31, { moisSeuls: true });
        assert.equal(await page.evaluate(() => (JSON.parse(localStorage.getItem('ory-calages-v1') || 'null') || {}).utilise || null), null, U + 'aucun calage utilisé');
        const reel = await page.evaluate(() => JSON.parse(JSON.stringify(Sim.calagePage.reelDeLUnite(Sim.periode.resultat.bilan) || [])));
        const dates = new Set(b.joursTravail.map(w => w.date)), dans = reel.filter(r => dates.has(r.date) && Number.isFinite(r.reel));
        assert.ok(dans.length >= 25, U + dans.length + ' jours de réel dans la période');
        await vue(page, 'calage');
        const C = await page.evaluate(() => { const n = s => String(s || '').replace(/\s+/g, ' ').trim(), svg = document.querySelector('#pv-periode svg.pvg-reel');
          return { aucun: n((document.querySelector('#pv-periode [data-pv-aucun]') || {}).textContent), titre: n((document.querySelector('#pv-t-calcul-reel') || {}).textContent),
            legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(s => n(s.textContent)), nom: svg && svg.getAttribute('aria-label'),
            calcul: svg ? svg.querySelectorAll('.pvc-unite').length : 0, ronds: svg ? svg.querySelectorAll('.pvc-point').length : 0,
            reel: svg ? svg.querySelectorAll('.pvc-reel').length : 0, carres: svg ? svg.querySelectorAll('.pvc-reel-point').length : 0, n: svg ? +svg.dataset.n : 0,
            couleurs: svg ? [getComputedStyle(svg.querySelector('.pvc-unite')).stroke, getComputedStyle(svg.querySelector('.pvc-reel-point')).fill] : [] }; });
        assert.equal(C.aucun, 'Aucun calage utilisé. Calage →', U + 'la phrase, puis la courbe');
        assert.equal(C.titre, 'Le calcul et le réel des mois passés, jour par jour', U + 'son titre');
        assert.deepEqual(C.legende.filter(t => t !== 'jour incomplet'), ['personnes de l’unité', 'réel des mois passés (ETP)'], U + 'sa légende');
        assert.equal(C.legende.includes('jour incomplet'), b.joursTravail.some(w => !w.complet), U + 'la légende dit les jours incomplets');
        assert.deepEqual([C.calcul, C.ronds, C.reel, C.carres, C.n], [1, b.joursTravail.length, 1, dans.length, b.joursTravail.length], U + 'le calcul, un rond par jour ; le réel, un carré par jour qui en a');
        assert.match(C.nom, /^Le calcul et le réel des mois passés, jour par jour, du .* ; le réel des mois passés sur \d+ jours, [\d,]+ ETP en moyenne\.$/, U + 'la courbe a un nom ; le réel en ETP');
        const J = await page.evaluate(() => { const p = document.createElement('span'); document.body.appendChild(p); const r = {};
          for (const k of ['d1', 'texte-1']) { p.style.color = 'var(--ds-' + k + ')'; r[k] = getComputedStyle(p).color; } p.remove(); return r; });
        assert.deepEqual(C.couleurs, [J.d1, J['texte-1']], U + 'le calcul au bleu du calcul, le réel en couleur de texte');
        // La bulle d'un jour qui a du réel : les personnes du calcul, le réel.
        const cadre = page.locator('#pv-periode .pvg-cadre[data-graphique="calcul-reel"]'), i = b.joursTravail.findIndex(w => w.date === dans[0].date), w = b.joursTravail[i];
        await cadre.focus(); await page.keyboard.press('Home'); for (let k = 0; k < i; k++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60);
        const texte = net(await cadre.locator('.pvg-bulle').textContent());
        assert.equal(texte.replace(/ \(jour incomplet, hors des totaux\)$/, ''), jourCourt(w.date) + ' : ' + fr(w.total.personnes) + ' personne' + (w.total.personnes >= 2 ? 's' : '') + ' · réel ' + fr(dans[0].reel, 1) + ' ETP',
          U + 'la bulle d’un jour : ' + texte);
        for (const v of ['ensemble', 'services', 'jours', 'calage']) { await vue(page, v); await budget(page, U, v, bilan); }
        bilan.push(U + 'la phrase, puis le calcul (' + C.ronds + ' jours) et le réel (' + C.carres + ' jours), leur légende');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- L'unité fictive, un calage utilisé, thème clair. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, 'clair'), U = 'fictive, un calage, clair : ';
      try {
        const { calage, bilan: b } = await utiliserUnCalage(page, site, 'fictive', 31);
        const reel = await page.evaluate(() => JSON.parse(JSON.stringify(Sim.calagePage.reelDeLUnite(Sim.periode.resultat.bilan) || [])));
        assert.ok(reel.length >= 25, U + reel.length + ' jours de réel');
        const { tel, cale, prevu } = await contre(page, U, calage, b, { reel });
        // La bulle d'un jour : au focus, puis « → ».
        const cadre = page.locator('#pv-periode .pvg-cadre[data-graphique="avant-apres"]');
        await cadre.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60);
        const j = prevu.unite[1], texte = net(await cadre.locator('.pvg-bulle').textContent());
        assert.ok(!(await cadre.locator('.pvg-bulle').isHidden()) && texte.startsWith(jourCourt(j.date) + ' : aux temps par vol ' + fr(j.simule, 1) + ' ETP · avec le calage ' + fr(j.prevu, 1) + ' ETP'), U + 'la bulle d’un jour : ' + texte);
        assert.match(texte, / · réel [\d,]+ ETP$/, U + 'le réel de la bulle, en ETP : ' + texte);
        const box = await cadre.locator('svg').boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + 40); await page.waitForTimeout(60);
        assert.ok(!(await cadre.locator('.pvg-bulle').isHidden()), U + 'la bulle à la souris');
        await budget(page, U, 'calage', bilan);
        // « Voir ce calage → » : ce calage, dans la page « Calage ».
        await page.locator('#pv-periode [data-pv="voir-calage"]').click(); await page.waitForTimeout(250);
        assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, Sim.calagePage.panneau && Sim.calagePage.panneau.id]), ['rg-calage', calage.id], U + '« Voir ce calage → »');
        // La vue d'ensemble (RETOUCHE 51.1 a) : le premier chiffre reste le calcul ; sa seconde ligne, le prévu calé de
        // l'unité, arrondi ; sa fourchette ; « d'après les heures réelles ».
        await nav.aller(page, 'j-periode'); await vue(page, 'ensemble');
        const ici = b.joursTravail.map((x, i) => (x.complet ? i : -1)).filter(i => i >= 0), arrondi = ici.map(i => Math.max(0, Math.round(prevu.unite[i].prevu)));
        const E = await page.evaluate(() => { const n = s => String(s || '').replace(/\s+/g, ' ').trim(), e = document.querySelector('#pv-periode [data-chiffre="personnes"]');
          return { nom: n(e.querySelector('.pv-ch-nom').textContent), valeur: n(e.querySelector('.pv-ch-nombre').textContent), cale: n((e.querySelector('.pv-ch-cale') || {}).textContent),
            legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(s => n(s.textContent)),
            fourchette: document.querySelectorAll('#pv-periode svg.pvg-personnes .pvg-fourchette').length }; });
        assert.deepEqual([E.nom, E.valeur], ['Personnes par jour', fr(moyenne(ici.map(i => b.joursTravail[i].total.personnes)))], U + 'le premier chiffre : le calcul');
        // Évolution 46 (b) : sans plage ; « , calage partiel » s'il l'est.
        assert.match(E.cale, new RegExp('^d’après les heures réelles : ' + fr(moyenne(arrondi)) + ' ETP(, calage partiel)?$'), U + 'sa seconde ligne : le prévu calé, arrondi comme la Synthèse, en ETP, sans plage : ' + E.cale);
        assert.ok(E.legende.includes('d’après les heures réelles (ETP)') && E.legende.includes('fourchette (8 jours sur 10)') && E.fourchette === 1, U + 'la seconde ligne et sa fourchette, dites dans la légende');
        await budget(page, U, 'ensemble, un calage', bilan);
        // Les trois moyennes de (c) 3, pour le rapport.
        bilan.push(U + 'moyennes sur ' + ici.length + ' jours complets : Personnes ' + fr(b.periode.moyenne.personnes, 2) + ', simulé du calage ' + fr(tel, 2) + ', prévu calé ' + fr(cale, 2)
          + ' (arrondi jour par jour : ' + fr(moyenne(arrondi), 2) + ')');
        // Un temps par vol changé : le calage est à refaire, la vue le dit.
        await page.evaluate(() => { const b = Sim.reglages.etat.bareme.cuisine, k = Object.keys(b)[0]; Sim.reglages.changer(() => { b[k] = b[k] * 1.1; }, 'Un temps par vol fictif changé.'); });
        await nav.aller(page, 'rg-calage'); await nav.aller(page, 'j-periode'); await vue(page, 'calage');
        const refaire = (await page.evaluate(LU)).refaire;
        assert.match(refaire || '', /^À refaire : .+\.$/, U + 'un calage à refaire le dit ici : ' + refaire);
        await budget(page, U, 'calage, à refaire', bilan);
        bilan.push(U + 'trois chiffres, trois critères, la courbe et ' + reel.length + ' jours de réel, les groupes, « Voir ce calage → », « À refaire »');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- La grande unité fictive, un calage utilisé, thème sombre. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'grande', 31, 'sombre'), U = 'grande, un calage, sombre : ';
      try {
        const { calage, bilan: b } = await utiliserUnCalage(page, site, 'grande', 31);
        const reel = await page.evaluate(() => JSON.parse(JSON.stringify(Sim.calagePage.reelDeLUnite(Sim.periode.resultat.bilan) || [])));
        await contre(page, U, calage, b, { reel });
        await budget(page, U, 'calage', bilan);
        await vue(page, 'ensemble'); await budget(page, U, 'ensemble, un calage', bilan);
        await vue(page, 'services'); await budget(page, U, 'services, un calage', bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-avant-apres-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
