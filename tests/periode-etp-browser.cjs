'use strict';
/* Évolution 44 (b) — un mot pour une chose dans « Période » : les nombres du calage en ETP ; « calcul tel quel » d'un
 * seul sens.
 *
 * Sur l'unité fictive (thème clair) puis sur la grande unité fictive (thème sombre), un programme daté fictif d'un mois et
 * des mois passés fabriqués d'après leur propre période (tests/periode-vues-page.cjs, utiliserUnCalage), à 1 366 × 768 :
 *   1. un calage utilisé : chaque nombre tiré du calage porte « ETP » — la seconde ligne du premier chiffre (sous 12 mots,
 *      l'unité comprise), la légende et le nom de la courbe des personnes, la bulle de chaque jour de cette courbe ; la
 *      colonne « D'après les heures réelles (ETP) » de « Jour par jour » ; les trois chiffres, le titre, la légende, le nom
 *      et la bulle de chaque jour de la courbe « Avant et après », les colonnes chiffrées des groupes ;
 *   2. des mois passés sans calage utilisé : la bulle de chaque jour de la courbe du calcul et du réel, sa légende, son
 *      nom ; le « ? » dit en une phrase pourquoi les deux courbes ne comptent pas la même chose ;
 *   3. « calcul tel quel » n'a qu'un sens : le calcul sans calage. Il ne se lit, dans les quatre vues, le « ? » et le détail
 *      d'un jour (textes, noms, bulles au survol), qu'à deux places : l'en-tête sans calage (« Aucun calage : le calcul tel
 *      quel → ») et la colonne « Ce que fait le calage » des groupes (les mots de la page « Calage », choix du 2026-12-11).
 * Unité, vols, compagnies, équipes, rôles et heures fictifs. */
const assert = require('node:assert/strict');
const { nav, net, lancer, ouvrir, simuler, vue, utiliserUnCalage } = require('./periode-vues-page.cjs');

/** Les mots d'une phrase, comme la règle 8 les compte (tests/lire-charte.cjs). */
const mots = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;
const N = '[\\d\\s ]+(?:,\\d+)?';
const PHRASE_REEL = 'Le réel des mois passés, en ETP, compte aussi l’encadrement, les chauffeurs et les rôles hors simulation, que « Personnes » ne compte pas ; une part de l’écart entre les deux courbes vient de là.';

/** Toutes les bulles d'un cadre de graphique, jour par jour, au clavier. */
async function bulles(page, sel) {
  const cadre = page.locator('#pv-periode ' + sel), n = +(await cadre.locator('svg[data-n]').first().getAttribute('data-n'));
  await cadre.focus(); await page.keyboard.press('Home'); await page.waitForTimeout(30);
  const l = [];
  for (let i = 0; i < n; i++) { l.push(net(await cadre.locator(':scope > .pvg-bulle').textContent())); await page.keyboard.press('ArrowRight'); }
  await page.evaluate(() => document.activeElement.blur()); await page.mouse.move(1, 1);
  return l;
}
/** Où « tel quel » se lit dans la page « Période » : textes et attributs lus (aria-label, title, data-bulle). */
const TEL_QUEL = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), box = document.getElementById('journee-periode'), r = [];
  const place = e => (e.closest('[data-pv-calage]') ? 'en-tete' : e.closest('td[data-col="fait"]') ? 'groupes-fait' : e.closest('[id]') ? '#' + e.closest('[id]').id : '?');
  const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) if (/tel quel/i.test(t.nodeValue)) r.push({ place: place(t.parentElement), texte: n(t.parentElement.closest('[data-pv-calage], td, p, li, h3, h4, span, button, a').textContent) });
  for (const e of box.querySelectorAll('[aria-label], [title], [data-bulle]')) for (const a of ['aria-label', 'title', 'data-bulle']) {
    const v = e.getAttribute(a); if (v && /tel quel/i.test(v)) r.push({ place: place(e) + ' @' + a, texte: n(v) });
  }
  return r;
};
/** Les places de « tel quel » dans les quatre vues, le « ? » ouvert puis le détail d'un jour ; toutes doivent être `permis`. */
async function unSeulSens(page, U, permis) {
  const vu = [];
  for (const v of ['ensemble', 'services', 'jours', 'calage']) {
    await vue(page, v); vu.push(...await page.evaluate(TEL_QUEL));
    await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await page.waitForTimeout(120);
    vu.push(...await page.evaluate(TEL_QUEL));
    await page.locator('#pv-panneau [data-pv="fermer"]').click(); await page.waitForTimeout(80);
  }
  await vue(page, 'jours'); await page.locator('#pv-periode tr[data-pv-jour] th').first().click(); await page.waitForTimeout(150);
  vu.push(...await page.evaluate(TEL_QUEL));
  await page.locator('#pv-panneau [data-pv="fermer"]').click(); await page.waitForTimeout(80);
  for (const x of vu) assert.ok(permis(x), U + '« tel quel » hors de sa place : ' + JSON.stringify(x));
  return vu;
}

/** Un calage appris sur les mois passés déjà ajoutés, gardé et utilisé ; la période simulée de nouveau. */
async function apprendreEtUtiliser(page) {
  await nav.aller(page, 'rg-calage');
  await page.locator('#rg-calage [data-ca-action="nouveau"]').click();
  await page.waitForSelector('#rg-calage [data-ca-action="garder"]', { timeout: 300000 });
  await page.locator('#rg-calage [data-ca-action="garder"]').click();
  await nav.aller(page, 'j-periode'); await simuler(page);
}

/** 1. Avec un calage utilisé : chaque nombre du calage, en ETP. */
async function avecCalage(page, U, bilan) {
  await vue(page, 'ensemble');
  const E = await page.evaluate(() => { const n = s => String(s || '').replace(/\s+/g, ' ').trim();
    return { ligne: n(document.querySelector('#pv-periode .pv-ch-cale').textContent), legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(s => n(s.textContent)),
      nom: document.querySelector('#pv-periode svg.pvg-personnes').getAttribute('aria-label') }; });
  assert.match(E.ligne, new RegExp('^d’après les heures réelles : \\d+ ETP \\((\\d+ à \\d+|chaque jour)\\)(, calage partiel)?$'), U + 'la seconde ligne, en ETP : ' + E.ligne);
  assert.ok(mots(E.ligne) < 12, U + 'la seconde ligne, sous 12 mots l’unité comprise : ' + mots(E.ligne));
  assert.ok(E.legende.includes('d’après les heures réelles (ETP)'), U + 'la légende de la courbe des personnes : ' + E.legende.join(' | '));
  assert.match(E.nom, / ; d’après les heures réelles, \d+ ETP en moyenne, fourchette/, U + 'le nom de la courbe des personnes');
  const be = (await bulles(page, '.pvg-cadre[data-graphique="ensemble"]')).filter(t => / d’après les heures réelles /.test(t));
  assert.ok(be.length >= 20, U + be.length + ' bulles de la vue d’ensemble avec le prévu calé');
  for (const t of be) assert.match(t, / · d’après les heures réelles \d+ ETP( \(fourchette \d+ à \d+\))? · /, U + 'la bulle d’un jour : ' + t);
  await vue(page, 'jours');
  const th = await page.evaluate(() => [...document.querySelectorAll('#pv-periode table.pv-jours thead th')].map(t => t.textContent.replace(/\s+/g, ' ').trim()));
  assert.ok(th.includes('D’après les heures réelles (ETP)'), U + 'la colonne de « Jour par jour » : ' + th.join(' | '));
  await vue(page, 'calage');
  const A = await page.evaluate(() => { const n = s => String(s || '').replace(/\s+/g, ' ').trim();
    return { unites: [...document.querySelectorAll('#pv-periode .pv-chiffres-3 .pv-ch-unite')].map(e => n(e.textContent)),
      noms: [...document.querySelectorAll('#pv-periode .pv-chiffres-3 .pv-ch-nom')].map(e => n(e.textContent)),
      titre: n(document.getElementById('pv-t-avant-apres').textContent), nom: document.querySelector('#pv-periode svg.pvg-avant-apres').getAttribute('aria-label'),
      legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(s => n(s.textContent)),
      colonnes: [...document.querySelectorAll('#pv-periode .pv-groupes thead th')].map(t => n(t.textContent)) }; });
  assert.deepEqual([A.noms, A.unites], [['Aux temps par vol', 'Avec le calage', 'Écart du calage'], ['ETP', 'ETP', 'ETP']], U + 'les trois chiffres, en ETP');
  assert.equal(A.titre, 'Avant et après, jour par jour, en ETP', U + 'le titre de la courbe');
  assert.match(A.nom, new RegExp('^Avant et après, jour par jour, en ETP, du .* : aux temps par vol, ' + N + ' ETP en moyenne, et le résultat calé, ' + N + ' ETP en moyenne'), U + 'son nom');
  assert.deepEqual(A.legende.slice(0, 2), ['aux temps par vol', 'avec le calage'], U + 'sa légende');
  assert.deepEqual(A.colonnes, ['Groupe', 'Avant et après', 'Avant → après (ETP)', 'Écart (ETP)', 'Ce que fait le calage'], U + 'les colonnes chiffrées des groupes');
  const ba = await bulles(page, '.pvg-cadre[data-graphique="avant-apres"]');
  for (const t of ba) assert.match(t, new RegExp('^\\S+ \\d\\d/\\d\\d : aux temps par vol ' + N + ' ETP · avec le calage ' + N + ' ETP( \\(fourchette \\d+ à \\d+\\))?( · réel ' + N + ' ETP)?( \\(jour incomplet, hors des totaux\\))?$'),
    U + 'la bulle d’un jour d’« Avant et après » : ' + t);
  bilan.push(U + 'en ETP : « ' + E.ligne + ' » (' + mots(E.ligne) + ' mots) ; ' + be.length + ' bulles de la vue d’ensemble ; la colonne de « Jour par jour » ; trois chiffres, titre, nom, '
    + ba.length + ' bulles d’« Avant et après » ; les groupes');
}

/** 2. Des mois passés sans calage utilisé : le réel en ETP ; la phrase du « ? ». */
async function sansCalage(page, U, bilan) {
  await vue(page, 'calage');
  const C = await page.evaluate(() => ({ legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(s => s.textContent.replace(/\s+/g, ' ').trim()),
    nom: document.querySelector('#pv-periode svg.pvg-reel').getAttribute('aria-label') }));
  assert.ok(C.legende.includes('réel des mois passés (ETP)') && C.legende.includes('personnes de l’unité'), U + 'la légende : les deux unités, sur un seul axe : ' + C.legende.join(' | '));
  assert.match(C.nom, new RegExp(' ; le réel des mois passés sur \\d+ jours, ' + N + ' ETP en moyenne\\.$'), U + 'le nom de la courbe');
  const b = await bulles(page, '.pvg-cadre[data-graphique="calcul-reel"]'), avecReel = b.filter(t => / · réel /.test(t));
  assert.ok(avecReel.length >= 20, U + avecReel.length + ' bulles avec du réel');
  for (const t of avecReel) assert.match(t, new RegExp(' · réel ' + N + ' ETP( \\(jour incomplet, hors des totaux\\))?$'), U + 'la bulle d’un jour : ' + t);
  assert.equal(await page.locator('#pv-periode svg.pvg-reel .pvg-axe-droit, #pv-periode svg.pvg-reel [data-axe="2"]').count(), 0, U + 'un seul axe');
  await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await page.waitForTimeout(150);
  const aide = await page.evaluate(() => [...document.querySelectorAll('#pv-panneau .pv-p-bloc')].map(s => [s.querySelector('h4').textContent, [...s.querySelectorAll('p')].map(p => p.textContent.replace(/\s+/g, ' ').trim())]));
  const bloc = aide.find(([t]) => t === 'Le calcul et le réel des mois passés');
  assert.deepEqual(bloc && bloc[1], [PHRASE_REEL], U + 'le « ? » : une phrase');
  assert.ok(!aide.some(([t]) => t === 'Les deux nombres de personnes'), U + 'sans calage, pas de « Les deux nombres de personnes »');
  await page.locator('#pv-panneau [data-pv="fermer"]').click(); await page.waitForTimeout(80);
  bilan.push(U + 'sans calage, des mois passés : ' + avecReel.length + ' bulles « réel … ETP », la légende, le nom ; la phrase du « ? »');
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const [unite, theme] of [['fictive', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', ' + theme + ' : ';
      try {
        // 3, sans rien : « calcul tel quel » dans l'en-tête seulement ; le « ? » sans la phrase du réel.
        await simuler(page);
        let vu = await unSeulSens(page, U + 'sans calage, ', x => x.place === 'en-tete' && x.texte === 'Aucun calage : le calcul tel quel →');
        assert.ok(vu.length >= 1, U + 'l’en-tête sans calage le dit');
        await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await page.waitForTimeout(120);
        assert.equal(await page.locator('#pv-panneau .pv-p-bloc h4', { hasText: 'Le calcul et le réel des mois passés' }).count(), 0, U + 'sans mois passés, pas de phrase du réel');
        await page.locator('#pv-panneau [data-pv="fermer"]').click(); await page.waitForTimeout(80);
        // 2. Des mois passés, aucun calage utilisé.
        if (unite === 'fictive') {
          await utiliserUnCalage(page, site, unite, 31, { moisSeuls: true });
          await sansCalage(page, U, bilan);
          await unSeulSens(page, U + 'des mois passés, ', x => x.place === 'en-tete' && x.texte === 'Aucun calage : le calcul tel quel →');
        }
        // 1. Un calage utilisé (sur l'unité fictive, appris sur les mois passés déjà ajoutés).
        if (unite === 'fictive') await apprendreEtUtiliser(page); else await utiliserUnCalage(page, site, unite, 31);
        await avecCalage(page, U, bilan);
        vu = await unSeulSens(page, U + 'un calage, ', x => x.place === 'groupes-fait');
        bilan.push(U + '« tel quel » : l’en-tête sans calage ; ' + vu.length + ' fois dans « Ce que fait le calage », nulle part ailleurs');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-etp-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
