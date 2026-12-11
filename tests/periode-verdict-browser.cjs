'use strict';
/* RETOUCHE 51.1 (b) — l'en-tête de « Période » dit ce que vaut le calage utilisé.
 *
 * Sur l'unité fictive, un programme daté fictif d'un mois et des mois passés fabriqués d'après sa propre période
 * (tests/periode-vues-page.cjs, utiliserUnCalage), à 1 366 × 768, dans les deux thèmes :
 *   1. sans calage : « Aucun calage : le calcul tel quel → », sans verdict ;
 *   2. un calage qui tient les seuils : « Calage utilisé : <nom> → tient les seuils » ;
 *   3. un temps par vol changé : « … → à refaire » ;
 *   4. un calage appris sur des heures sans rapport avec le travail : « … → ne tient pas les seuils » ;
 * chaque fois avec les mots de la liste des calages de la page « Calage » et sa marque (la même couleur d'état, lue sur
 * cette liste) ; le lien mène toujours à la page « Calage » ; l'en-tête reste au budget de la règle 8.
 * Évolution 44 (c) : dans « Avant et après calage », le verdict de chaque critère (« tient », « ne tient pas ») prend la
 * couleur d'état de cette même liste, dans les deux thèmes ; sa marque (✓, ✗) reste ; le repère des barres garde sa
 * couleur.
 * Unité, vols, compagnies, équipes, rôles et heures fictifs. */
const assert = require('node:assert/strict');
const { nav, net, lancer, ouvrir, simuler, vue, budget, utiliserUnCalage } = require('./periode-vues-page.cjs');
const CP = require('../calage-page.js');

/** L'en-tête : l'état, le verdict, le texte, la couleur du verdict. */
const ENTETE = () => {
  const e = document.querySelector('#pv-periode [data-pv-calage]'), v = e.querySelector('.pv-verdict');
  return { etat: e.dataset.pvCalage, verdict: e.dataset.verdict || null, texte: e.textContent.replace(/\s+/g, ' ').trim(), couleur: v ? getComputedStyle(v).color : null,
    classe: v ? v.className : null };
};
/** La couleur de l'état d'un calage dans la liste de la page « Calage » (la rangée du calage utilisé). */
const DANS_LA_LISTE = () => {
  const e = document.querySelector('#rg-calage tr.utilise .ca-etat');
  return e ? { texte: e.textContent.trim(), couleur: getComputedStyle(e).color, classe: e.className } : null;
};

/** Les verdicts des critères d'« Avant et après calage » : les mots, la classe, la couleur ; la marque ; le repère. */
const CRITERES = () => [...document.querySelectorAll('#pv-periode .pv-critere')].map(li => {
  const v = li.querySelector('.pv-c-verdict .ca-etat'), m = li.querySelector('.pv-c-verdict .pv-marque'), r = li.querySelector('svg.pvg-critere .pvg-repere');
  const p = document.createElement('span'); document.body.appendChild(p); p.style.color = 'var(--ds-texte-1)'; const texte1 = getComputedStyle(p).color; p.remove();
  return { code: li.dataset.critere, tient: li.dataset.tient, mots: v ? v.textContent.trim() : null, classe: v ? v.className : null, couleur: v ? getComputedStyle(v).color : null,
    marque: m ? m.className : null, repere: r ? getComputedStyle(r).stroke : null, texte1 };
});
/** Les couleurs d'état de la liste des calages, par classe (« ok », « non », « refaire »), lues dans la page, par thème. */
const COULEURS = { clair: {}, sombre: {} };

/** Évolution 44 (c) : chaque verdict de critère, à la couleur de la liste des calages pour son état. */
async function criteres(page, U, theme, bilan) {
  await vue(page, 'calage');
  const l = await page.evaluate(CRITERES), C = COULEURS[theme];
  assert.equal(l.length, 3, U + 'trois critères');
  for (const c of l) {
    const k = c.tient === 'true' ? 'ok' : 'non', T = U + 'le critère « ' + c.code + ' » : ';
    assert.deepEqual([c.mots, c.classe, c.marque], [k === 'ok' ? 'tient' : 'ne tient pas', 'ca-etat ' + k, 'pv-marque pv-m-' + (k === 'ok' ? 'tient' : 'tient-pas')], T + 'ses mots, la classe de « Calage », sa marque');
    assert.ok(C[k], T + 'la couleur « ' + k + ' » de la liste des calages est lue');
    assert.equal(c.couleur, C[k], T + 'la couleur de la liste des calages');
    assert.equal(c.repere, c.texte1, T + 'le repère de la barre garde sa couleur');
  }
  await vue(page, 'ensemble');
  bilan.push(U + 'les critères : ' + l.map(c => c.code + ' ' + c.mots + ' (' + c.couleur + ')').join(', '));
  return l;
}

/** L'en-tête contre la liste des calages de « Calage » ; le lien ; le budget. */
async function verifier(page, U, nom, mots, code, bilan, theme) {
  await nav.aller(page, 'rg-calage');
  const liste = await page.evaluate(DANS_LA_LISTE);
  COULEURS[theme][liste.classe.replace('ca-etat ', '')] = liste.couleur;
  await nav.aller(page, 'j-periode');
  const e = await page.evaluate(ENTETE);
  assert.deepEqual([e.etat, e.verdict, e.texte], [code === 'refaire' ? 'a-refaire' : 'utilise', code, 'Calage utilisé : ' + nom + ' → ' + mots], U + 'l’en-tête : ' + e.texte);
  assert.equal(e.classe, 'ca-etat ' + { tient: 'ok', non: 'non', refaire: 'refaire' }[code] + ' pv-verdict', U + 'la marque de la liste des calages');
  assert.equal(e.couleur, liste.couleur, U + 'la couleur de son état, celle de la liste des calages (« ' + liste.texte + ' »)');
  if (code !== 'non') assert.equal(liste.texte, mots, U + 'les mots de la liste des calages');
  await budget(page, U, 'ensemble, ' + mots, bilan);
  await page.locator('#pv-periode [data-pv-calage] [data-pv="calage"]').click(); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'rg-calage', U + 'le lien mène à la page « Calage »');
  await nav.aller(page, 'j-periode');
  bilan.push(U + '« ' + e.texte + ' » (' + e.couleur + ')');
  return criteres(page, U, theme, bilan);
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const theme of ['clair', 'sombre']) {
      // 1 à 3 : aucun calage, un calage qui tient, puis à refaire.
      {
        const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, theme), U = 'fictive, ' + theme + ' : ';
        try {
          await simuler(page);
          const e = await page.evaluate(ENTETE);
          assert.deepEqual([e.etat, e.verdict, e.texte], ['aucun', null, 'Aucun calage : le calcul tel quel →'], U + 'sans calage');
          const { calage } = await utiliserUnCalage(page, site, 'fictive', 31);
          assert.ok(CP.tientLesSeuils(calage.verdict), U + 'le calage fictif tient les seuils');
          await vue(page, 'ensemble');
          await verifier(page, U, calage.nom, 'tient les seuils', 'tient', bilan, theme);
          await page.evaluate(() => { const b = Sim.reglages.etat.bareme.cuisine, k = Object.keys(b)[0]; Sim.reglages.changer(() => { b[k] = b[k] * 1.1; }, 'Un temps par vol fictif changé.'); });
          await verifier(page, U, calage.nom, 'à refaire', 'refaire', bilan, theme);
          assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
        } finally { await site.effacer(); await ctx.close(); }
      }
      // 4 : un calage qui ne tient pas les seuils.
      {
        const { ctx, page, erreurs, site } = await ouvrir(browser, 'fictive', 31, theme), U = 'fictive, ' + theme + ', sans lien : ';
        try {
          await simuler(page);
          const { calage } = await utiliserUnCalage(page, site, 'fictive', 31, { mode: 'sans lien' });
          assert.ok(!CP.tientLesSeuils(calage.verdict), U + 'le calage ne tient pas les seuils');
          await vue(page, 'ensemble');
          const l = await verifier(page, U, calage.nom, 'ne tient pas les seuils', 'non', bilan, theme);
          assert.ok(l.some(c => c.tient === 'false'), U + 'au moins un critère ne tient pas');
          assert.notEqual(COULEURS[theme].ok, COULEURS[theme].non, U + '« tient » et « ne tient pas » : deux couleurs');
          assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
        } finally { await site.effacer(); await ctx.close(); }
      }
    }
    console.log('periode-verdict-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
