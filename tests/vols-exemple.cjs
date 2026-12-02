/* Évolution 30 (b) — l'outil ne charge plus de vols d'exemple de lui-même : sans programme enregistré, il s'ouvre avec
 * 0 vol. Les tests qui comptaient sur les vols d'exemple à l'ouverture les chargent eux-mêmes, par ce seul utilitaire :
 * l'entrée « vols d'exemple » (celle que pose le geste « Charger des vols d'exemple », vols-enregistres.js) est mise
 * dans le navigateur avant chaque ouverture de la page, tant qu'aucun programme n'y est enregistré. Un programme importé
 * par le test, ou restauré d'une sauvegarde, reste : il n'est jamais remplacé. */
const V = require('../vols-enregistres.js');

/** L'entrée des vols d'exemple, telle que le navigateur la garde ; chargée un jour fictif. */
const ENTREE = JSON.stringify(V.dExemple({ importeLe: '2031-01-06T08:00:00.000Z' }));

/**
 * À appeler avant d'ouvrir la page : à chaque chargement, sans programme enregistré, les vols d'exemple sont chargés.
 * @param cible  la page ou le contexte de Playwright
 */
async function charger(cible) {
  await cible.addInitScript(([cle, entree]) => {
    try {
      // Comme la page (stockage.js) : attendre que le navigateur ait installé le stockage avant d'y toucher.
      void document.cookie;
      if (localStorage.getItem(cle) === null) localStorage.setItem(cle, entree);
    } catch (e) { /* stockage indisponible : la page s'ouvre sans vols */ }
  }, [V.CLE, ENTREE]);
}

module.exports = { ENTREE, CLE: V.CLE, charger };
