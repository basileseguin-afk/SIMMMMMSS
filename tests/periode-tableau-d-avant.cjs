'use strict';
/**
 * Évolution 39, le temps des parties c à f : la vue d'ensemble de la page « Période » est neuve, la mesure, la courbe et le
 * tableau d'avant restent dans les trois autres vues jusqu'à ce que celles-ci soient refaites. Les tests qui les lisent
 * encore ouvrent la page sur « Jour par jour » : `garder(page)` avant le chargement de la page, et la vue reste celle-là.
 * Ce module part avec le tableau d'avant.
 */
const SCRIPT = `(() => {
  let api;
  Object.defineProperty(window, 'OrlyPeriodeVue', { configurable: true, get() { return api; }, set(x) {
    api = x;
    if (x && x.VuePeriode) Object.defineProperty(x.VuePeriode.prototype, 'vue', { configurable: true, get() { return 'jours'; }, set() {} });
  } });
})();`;

async function garder(page) { await page.addInitScript(SCRIPT); }

module.exports = { garder };
