'use strict';
/* RETOUCHE 51.1 (a) — avec un calage, le calcul reste le premier chiffre de la page « Période ».
 *
 * Sur l'unité fictive (thème clair) et la grande unité fictive (thème sombre), un programme daté fictif d'un mois
 * (tests/periode-vues-fictif.cjs) et des mois passés fabriqués d'après leur propre période (tests/periode-vues-page.cjs,
 * utiliserUnCalage), à 1 366 × 768 :
 *   1. sans calage puis avec un calage utilisé, valeur pour valeur, tout ce qui vient du calcul est le même : le premier
 *      chiffre (« Personnes par jour », sa plage), le jour le plus chargé, la ligne des personnes de la courbe (son trait,
 *      son nom, la bulle de chaque jour), le calendrier (chaque jour, ses moyennes), les jours à regarder, la colonne
 *      « Personnes » de « Jour par jour » et ses marques ;
 *   2. avec un calage, la seconde ligne du premier chiffre, la seconde courbe (la bulle de chaque jour) et la colonne
 *      « D'après les heures réelles » valent le prévu de `prevuDesJours`, arrondi, et sa fourchette (la seconde ligne sans
 *      plage, évolution 46 b) ; le calage fictif ne relie que deux services : la seconde ligne le dit (« calage partiel »),
 *      sous 12 mots, le compte au survol ;
 *   3. derrière le « ? », avec un calage, ce que le second nombre compte et que le premier ne compte pas ;
 *   4. chaque vue tient le budget de la règle 8, en haut et en bas : sans calage, avec un calage qui tient les seuils, avec
 *      un calage qui ne les tient pas (des heures sans rapport avec le travail).
 * Unité, vols, compagnies, équipes, rôles et heures fictifs. */
const assert = require('node:assert/strict');
const { VUES, net, fr, lancer, ouvrir, simuler, vue, budget, utiliserUnCalage } = require('./periode-vues-page.cjs');
const R = require('../moteur/reel.js'), C = require('../moteur/calage-periode.js');

/** Tout ce que la page montre du calcul, lu dans la page (la vue d'ensemble, puis « Jour par jour »). */
const DU_CALCUL = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), q = s => document.querySelector('#pv-periode ' + s);
  const chiffre = k => { const e = q('[data-chiffre="' + k + '"]'); return [...e.querySelectorAll('.pv-ch-nom, .pv-ch-valeur, .pv-ch-contexte')].map(p => n(p.textContent)); };
  const svg = q('svg.pvg-personnes');
  return { personnes: chiffre('personnes'), pic: chiffre('pic'), heuresSup: chiffre('heures-sup'), retards: chiffre('retards'),
    trait: svg.querySelector('.pvc-unite.pvg-ligne').getAttribute('d'), points: svg.querySelectorAll('.pvc-point').length,
    nom: svg.getAttribute('aria-label').replace(/ ; d’après les heures réelles, [^;]*? autour de chaque jour/, ''),
    calendrier: [...document.querySelectorAll('#pv-periode .pvm-lien')].map(a => [a.dataset.date, a.dataset.bulle, a.getAttribute('aria-label'), n(a.textContent)]),
    moyennes: n((q('.pvm-moyennes') || {}).textContent), regarder: [...document.querySelectorAll('#pv-periode .pv-regarder li')].map(li => n(li.textContent)) };
};
/** La seconde ligne du premier chiffre, la seconde courbe et sa légende ; null sans calage. */
const DU_CALE = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), q = s => document.querySelector('#pv-periode ' + s), l = q('.pv-ch-cale');
  return { ligne: l && n(l.textContent), titre: l && l.getAttribute('title'), courbe: document.querySelectorAll('#pv-periode svg.pvg-personnes .pvg-cale-ligne').length,
    fourchette: document.querySelectorAll('#pv-periode svg.pvg-personnes .pvg-fourchette').length,
    legende: [...document.querySelectorAll('#pv-periode .pvg-legende span')].map(s => n(s.textContent)) };
};
/** « Jour par jour » : la colonne « Personnes » (et sa marque), celle du prévu calé. */
const DES_JOURS = () => [...document.querySelectorAll('#pv-periode table.pv-jours tbody tr[data-pv-jour]')].map(tr => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), td = k => tr.querySelector('[data-col="' + k + '"]'), m = td('personnes').querySelector('.pv-marque');
  return { date: tr.dataset.pvJour, personnes: n(td('personnes').textContent), marque: m ? m.className : null, cale: td('heures-reelles') ? n(td('heures-reelles').textContent) : null };
});

/** La bulle de chaque jour de la courbe des personnes, au clavier. */
async function bulles(page) {
  const cadre = page.locator('#pv-periode .pvg-cadre[data-graphique="ensemble"]'), n = await page.locator('#pv-periode svg.pvg-personnes .pvc-point').count(), r = [];
  await cadre.focus(); await page.keyboard.press('Home');
  for (let i = 0; i < n; i++) { if (i) await page.keyboard.press('ArrowRight'); r.push(net(await cadre.locator('.pvg-bulle').first().textContent())); }
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  return r;
}
/** Ce que la page montre du calcul et du prévu calé : la vue d'ensemble, ses bulles, « Jour par jour ». */
async function lire(page) {
  await vue(page, 'ensemble');
  const calcul = await page.evaluate(DU_CALCUL), cale = await page.evaluate(DU_CALE), b = await bulles(page);
  await vue(page, 'jours');
  const jours = await page.evaluate(DES_JOURS);
  await vue(page, 'ensemble');
  return { calcul, cale, bulles: b, jours };
}
/** Chaque vue au budget, en haut et en bas. */
async function auBudget(page, U, bilan) { for (const v of VUES) { await vue(page, v); await budget(page, U, v, bilan); } await vue(page, 'ensemble'); }

/** Le prévu calé de `prevuDesJours`, arrondi comme la Synthèse, jour par jour ; sa fourchette ; sa plage sur les jours complets. */
function attendu(calage, b) {
  const u = C.prevuDesJours(calage.politique, calage.correspondance, b.joursTravail, R.simuleDe).unite, rond = x => Math.max(0, Math.round(x));
  const jours = b.joursTravail.map((w, i) => ({ date: w.date, complet: w.complet, cale: rond(u[i].prevu), p10: rond(u[i].p10), p90: rond(u[i].p90) }));
  const k = jours.filter(j => j.complet).map(j => j.cale);
  return { jours, moyenne: k.reduce((a, x) => a + x, 0) / k.length, min: Math.min(...k), max: Math.max(...k) };
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const [unite, theme] of [['fictive', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', ' + theme + ' : ';
      try {
        // ---- Sans calage. ----
        await simuler(page);
        const sans = await lire(page);
        assert.equal(sans.cale.ligne, null, U + 'sans calage, pas de seconde ligne');
        assert.equal(sans.cale.courbe + sans.cale.fourchette, 0, U + 'sans calage, pas de seconde courbe');
        assert.ok(sans.jours.every(j => j.cale === null), U + 'sans calage, pas de colonne du prévu calé');
        assert.equal(sans.calcul.personnes[0], 'Personnes par jour', U + 'le premier chiffre');
        await auBudget(page, U + 'sans calage, ', bilan);
        // ---- Un calage qui tient les seuils. ----
        const { calage, bilan: b } = await utiliserUnCalage(page, site, unite, 31);
        const avec = await lire(page), A = attendu(calage, b);
        // 1. Le calcul, valeur pour valeur.
        assert.deepEqual(avec.calcul, sans.calcul, U + 'tout ce qui vient du calcul est le même avec un calage');
        assert.deepEqual(avec.jours.map(({ date, personnes, marque }) => ({ date, personnes, marque })), sans.jours.map(({ date, personnes, marque }) => ({ date, personnes, marque })),
          U + '« Personnes » de « Jour par jour » et ses marques : les mêmes');
        assert.deepEqual(avec.bulles.map(t => t.replace(/ · d’après les heures réelles \d+ ETP( \(fourchette \d+ à \d+\))?/, '')), sans.bulles, U + 'la bulle de chaque jour : les personnes du calcul, les mêmes');
        // 2. Le prévu calé, contre `prevuDesJours`.
        // Évolution 44 (b) 3 : en ETP, sous 12 mots, l'unité comprise ; évolution 46 (b) : sans plage, la fourchette reste
        // dans la bulle d'un jour.
        assert.equal(avec.cale.ligne, 'd’après les heures réelles : ' + fr(A.moyenne) + ' ETP, calage partiel', U + 'la seconde ligne : le prévu calé en ETP, la couverture, sans plage');
        // Évolution 44 (d) : au survol, le compte et les services qu'aucun groupe du calage ne relie, trois au plus.
        const M = await page.evaluate(c => { const ids = new Set(c.correspondance.lignes.flatMap(l => l.services || []));
          return OrlyPeriodeVue.servicesOrdonnes(Sim.periode.resultat.bilan, Sim.periode.a.ordre).filter(s => !ids.has(s.id)).map(s => s.nom); }, calage);
        const enMots = l => (l.length <= 3 ? (l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1]) : l.slice(0, 3).join(', ') + ' et ' + (l.length - 3) + (l.length - 3 > 1 ? ' autres' : ' autre'));
        assert.ok(M.length >= 1, U + 'des services que le calage ne relie pas : ' + M.join(', '));
        assert.equal(avec.cale.titre, 'Le calage couvre 2 services sur ' + (M.length + 2) + ' ; aucun de ses groupes ne relie ' + enMots(M) + '.', U + 'au survol, le compte et les services qui manquent');
        assert.ok(avec.cale.ligne.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu).length < 12, U + 'la seconde ligne, sous 12 mots');
        assert.ok(avec.cale.courbe === 1 && avec.cale.fourchette === 1, U + 'la seconde courbe et sa fourchette');
        assert.deepEqual(avec.cale.legende.slice(0, 3), ['personnes de l’unité', 'd’après les heures réelles (ETP)', 'fourchette (8 jours sur 10)'], U + 'la légende nomme la seconde ligne');
        assert.deepEqual(avec.bulles.map(t => (t.match(/ · d’après les heures réelles (\d+) ETP \(fourchette (\d+) à (\d+)\)/) || []).slice(1).map(Number)),
          A.jours.map(j => [j.cale, j.p10, j.p90]), U + 'la bulle de chaque jour : le prévu calé et sa fourchette');
        assert.deepEqual(avec.jours.map(j => j.cale), A.jours.map(j => j.cale + ' (' + j.p10 + ' à ' + j.p90 + ')'), U + '« D’après les heures réelles » : le prévu calé et sa fourchette, dans la même case');
        // 3. Derrière le « ? » : ce que le second nombre compte, et que le premier ne compte pas.
        await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await page.waitForTimeout(150);
        const aide = await page.evaluate(() => [...document.querySelectorAll('#pv-panneau .pv-p-bloc')].filter(s => s.querySelector('h4').textContent === 'Les deux nombres de personnes')
          .map(s => [...s.querySelectorAll('p')].map(p => p.textContent.replace(/\s+/g, ' ').trim())));
        assert.equal(aide.length, 1, U + 'le « ? » a son bloc « Les deux nombres de personnes »');
        assert.match(aide[0][0], /^« D’après les heures réelles » compte ce que « Personnes » ne compte pas : .*formule apprise sur les heures réelles.*hors simulation/, U + 'la phrase : ' + aide[0][0]);
        assert.equal(aide[0][1], 'Il ne compte pas, lui, les services qu’aucun groupe ne relie (ici : ' + enMots(M) + '), ni ce que les personnes des équipes ajoutent à leur charge en ETP.',
          U + 'le « ? » nomme les services qui manquent (évolution 44 d)');
        bilan.push(U + 'calage partiel : « ' + avec.cale.titre + ' »');
        await page.locator('#pv-panneau [data-pv="fermer"]').click(); await page.waitForTimeout(100);
        bilan.push(U + 'avec un calage qui tient : le calcul identique (' + sans.bulles.length + ' bulles, ' + sans.calcul.calendrier.length + ' jours du calendrier, ' + sans.jours.length
          + ' rangées) ; la seconde ligne « ' + avec.cale.ligne + ' » ; la seconde courbe et la colonne = prevuDesJours');
        await auBudget(page, U + 'un calage qui tient, ', bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    // ---- Un calage qui ne tient pas les seuils : le calcul reste, chaque vue au budget. ----
    {
      const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, 'sombre'), U = 'fictive, sombre, un calage qui ne tient pas : ';
      try {
        await simuler(page);
        const sans = await lire(page);
        const { calage, bilan: b } = await utiliserUnCalage(page, site, 'fictive', 31, { mode: 'sans lien' });
        assert.ok(calage.verdict && !calage.verdict.criteres.every(c => c.tient), U + 'le calage ne tient pas les seuils');
        const avec = await lire(page), A = attendu(calage, b);
        assert.deepEqual(avec.calcul, sans.calcul, U + 'tout ce qui vient du calcul est le même');
        assert.deepEqual(avec.jours.map(j => j.cale), A.jours.map(j => j.cale + ' (' + j.p10 + ' à ' + j.p90 + ')'), U + 'la colonne du prévu calé');
        await auBudget(page, U, bilan);
        bilan.push(U + 'le calcul identique ; la seconde ligne « ' + avec.cale.ligne + ' »');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-calcul-d-abord-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
