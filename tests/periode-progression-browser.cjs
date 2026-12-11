'use strict';
/* Évolution 44 (h) — la barre de progression de « Période » prend le jeton de l'état « au travail ».
 *
 * L'accent est pour l'action et le choix (règle 13) ; une simulation en cours est un état (règle 16) : la barre de
 * progression de l'en-tête de « Période » prend `--ds-travail`, comme celle de « Calage » (évolution 43 c). Sur l'unité
 * fictive et sur la grande unité fictive, un programme daté fictif d'un mois, à 1 366 × 768, dans les deux thèmes :
 *   1. pendant la simulation, la barre de l'en-tête (`.pv-etat progress`) a la couleur de `--ds-travail`, lue dans la
 *      page, et pas celle de l'accent ;
 *   2. la règle de `periode.css` qui la colore (`.pj-etat progress`, `.pv-etat progress`) dit `var(--ds-travail)` ;
 *   3. rien d'autre ne change : le texte de la progression garde sa couleur de texte, « Annuler » reste un bouton.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { lancer, ouvrir } = require('./periode-vues-page.cjs');

/** La couleur calculée d'un jeton, lue dans la page. */
const JETONS = () => {
  const t = document.createElement('i'); document.body.append(t);
  const lire = v => { t.style.color = 'var(' + v + ')'; return getComputedStyle(t).color; };
  const r = { travail: lire('--ds-travail'), accent: lire('--ds-accent'), texte: lire('--ds-texte-1') };
  t.remove(); return r;
};
/** La barre de progression de l'en-tête, saisie pendant la simulation : sa couleur, le texte à côté. */
const PENDANT = () => {
  const p = document.querySelector('#journee-periode .pv-etat progress');
  if (!p || !(p.value < p.max)) return false;
  const t = document.querySelector('#journee-periode .pv-etat .pj-progression');
  return { barre: getComputedStyle(p).accentColor, texte: t ? getComputedStyle(t).color : null, mots: t ? t.textContent : '',
    annuler: !!document.querySelector('#journee-periode [data-pv="annuler"]') };
};
/** La règle de periode.css qui colore les barres de progression de « Période » (lue dans le fichier : une feuille servie
 * en file:// ne laisse pas lire ses règles). */
function regle() {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'periode.css'), 'utf8');
  const m = css.match(/^\.pj-etat progress,\.pv-etat progress\{([^}]*)\}/m);
  const c = m && m[1].match(/accent-color:([^;]+)/);
  return c ? c[1].trim() : null;
}

(async () => {
  const browser = await lancer(), bilan = [];
  try {
    for (const [unite, theme] of [['fictive', 'clair'], ['fictive', 'sombre'], ['grande', 'clair'], ['grande', 'sombre']]) {
      const { ctx, page, erreurs, site } = await ouvrir(browser, unite, 31, theme), U = unite + ', ' + theme + ' : ';
      try {
        const j = await page.evaluate(JETONS);
        assert.notEqual(j.travail, j.accent, U + 'le jeton du travail n’est pas l’accent : ' + JSON.stringify(j));
        await page.locator('#journee-periode [data-pv=lancer]').click();
        const p = await (await page.waitForFunction(PENDANT, null, { timeout: 120000 })).jsonValue();
        assert.equal(p.barre, j.travail, U + 'la barre de progression, à la couleur de --ds-travail : ' + JSON.stringify(p));
        assert.notEqual(p.barre, j.accent, U + 'la barre n’a plus la couleur de l’accent');
        assert.equal(p.texte, j.texte, U + 'le texte de la progression garde la couleur du texte');
        assert.match(p.mots, /^Journée \d+ sur \d+…$/, U + 'le texte de la progression');
        assert.ok(p.annuler, U + '« Annuler » est là pendant la simulation');
        await page.waitForFunction(() => Sim.periode.etat() === 'a-jour', null, { timeout: 300000 });
        assert.equal(regle(), 'var(--ds-travail)', U + 'la règle de periode.css (.pj-etat progress, .pv-etat progress)');
        bilan.push(U + 'la barre ' + p.barre + ' = --ds-travail (l’accent : ' + j.accent + ') ; « ' + p.mots + ' »');
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-progression-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
