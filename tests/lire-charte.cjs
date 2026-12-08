/* Évolution 29 (PROMPT 43) — ce que partagent les tests navigateur des pages « Lire » qui tiennent la charte : la mesure
 * du budget de la règle 8, celle de `tests/charte-budget-browser.cjs` (sa fonction `mesurer`, lue dans ce fichier : une
 * seule mesure), sur l'unité fictive et sur la grande unité fictive (`tests/grande-unite-fictive.cjs`), un programme daté
 * fictif de trois jours ; et le relevé des pages à la base (`tests/lire-base.attendu.json`). Aucune donnée de l'unité. */
const fs = require('node:fs'), path = require('node:path');
const F = require('./plan-rejoue-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');
const C = require('./charte-budget-browser.cjs');

/** Le budget de la règle 8 et ses trois exceptions décidées, ceux du test de la charte : la Synthèse, à huit colonnes ;
 *  une colonne par service pour le récap des temps et la vue « Étapes » de « Détails › Commandes » (écran
 *  `at-repas-etapes`). Les gestes d'une rangée de tableau ou de liste et les étapes d'un schéma ne comptent pas parmi les
 *  boutons (PROMPT 45c a) : la mesure le lit elle-même, sans liste de boutons mis à part. */
const { BUDGET, EXCEPTIONS } = C;
/** Le relevé de la base (f61e58e) : ce que les pages montraient avant le PROMPT 43. */
const BASE = require('./lire-base.attendu.json');

/** La fonction de mesure du test de la charte, telle quelle. */
const SOURCE = (() => {
  const s = fs.readFileSync(path.join(__dirname, 'charte-budget-browser.cjs'), 'utf8');
  const m = /\nfunction mesurer\(selZone\)\{[\s\S]*?\n\}\n/.exec(s);
  if (!m) throw new Error('charte-budget-browser.cjs : la fonction « mesurer » est introuvable');
  return m[0].trim();
})();

/** Les cinq mesures de la page ouverte (dans `#workspace`, à l'écran), et ce qui dépasse le budget de `id`. `gestes` :
 *  les boutons qui ne comptent pas (ceux d'une rangée de liste, d'une rangée de tableau, les étapes d'un schéma) ;
 *  `listes` : les listes que la mesure reconnaît. */
async function mesurer(page, id, zone = '#workspace') {
  const r = await page.evaluate(([src, x]) => (0, eval)('(' + src + ')')(x), [SOURCE, zone]);
  if (!r) throw new Error(id + ' : la page ne se mesure pas');
  const lim = { ...BUDGET, ...(EXCEPTIONS[id] || {}) }, ecart = {};
  for (const k of Object.keys(BUDGET)) if (r.mesures[k] > lim[k]) ecart[k] = r.mesures[k] - lim[k];
  return { ...r, ecart, gestes: r.detail.gestes, listes: r.detail.listes };
}
/** Le message d'un écart : ce qui dépasse, et le détail qui le dit. */
const dire = (id, m) => id + ' dépasse le budget : ' + JSON.stringify(m.ecart) + ' — ' + JSON.stringify(m.mesures) + ' ' + JSON.stringify(m.detail);

/** Les deux unités : l'unité fictive, et la grande (au moins 40 équipes, 10 compagnies, 30 commandes). */
const UNITES = {
  fictive: () => ({ csv: F.volsDatesCsv(3, '2031-03-03') }),
  grande: () => ({ sauvegarde: G.sauvegarde(), csv: G.volsDatesCsv(3, '2031-03-03') })
};
/** Charger une unité dans la page, ouverte sur `pageId`. */
async function charger(page, nav, url, unite, pageId) {
  const site = await F.charger(page, nav, url, { ...UNITES[unite](), pageId });
  await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.onglets && Sim.unite);
  await page.waitForTimeout(400);
  return site;
}
/** Un texte, ses blancs ramenés à un. */
const net = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

module.exports = { BUDGET, EXCEPTIONS, BASE, SOURCE, mesurer, dire, UNITES, charger, net, G };
