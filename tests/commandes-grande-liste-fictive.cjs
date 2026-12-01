/* Retouche 42.1 (h) — une grande liste de compagnies, pour « Commandes » et la fiche d'une commande : l'unité fictive
 * (tests/plan-rejoue-fictif.cjs) et sa liste, plus huit compagnies fictives, soit treize compagnies et plus de trente
 * commandes. Leurs noms ont la longueur la plus grande qu'une liste montre ici ; leurs classes, toutes celles d'un vol ;
 * ce qu'elles valent le jour affiché, chacun des trois cas : des vols (« 4 vols »), aucun vol (« aucun vol ce jour »), et
 * des commandes fixes (« fixe »). Le programme daté fictif de l'unité, plus leurs vols. Aucune donnée de l'unité. */
const F = require('./plan-rejoue-fictif.cjs');

const TOUTES = ['BC', 'PC', 'YC', 'CREW', 'SPML'];
/** Les compagnies ajoutées : celles qui ont des vols (quatre départs par jour), celle qui n'en a aucun, celle qui est fixe. */
const AVEC_VOLS = ['AURORE', 'BOREALE', 'CORAIL', 'ESTUAIRE', 'FALAISE', 'MERIDIENNE'];
const SANS_VOL = 'GRANDLARGE';
const FIXE = 'REFECTOIRE';

/** La sauvegarde : la liste de l'unité fictive, puis les huit compagnies, dans cet ordre. */
function sauvegarde() {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  st.compagnies = [...st.compagnies, ...AVEC_VOLS.map(nom => ({ nom, classes: TOUTES.slice() })), { nom: SANS_VOL, classes: ['BC', 'YC', 'CREW'] },
    { nom: FIXE, classes: ['YC', 'CREW'], fixe: { YC: { quantite: 60, jours: [1, 2, 3, 4, 5, 6, 7], heure: '11:30' }, CREW: { quantite: 4, jours: [1, 2, 3, 4, 5, 6, 7], heure: '11:30' } } }];
  return s;
}

/** Le programme daté fictif de l'unité, `jours` jours depuis `debut`, plus quatre départs par jour de chaque compagnie qui a des vols. */
function volsDatesCsv(jours = 3, debut = '2031-03-03') {
  const [a, m, j] = debut.split('-').map(Number), lignes = [];
  for (let i = 0; i < jours; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10);
    AVEC_VOLS.forEach((cie, k) => {
      for (let n = 0; n < 4; n++) {
        const h = 6 + n * 4, mn = (k * 7) % 60, heure = String(h).padStart(2, '0') + ':' + String(mn).padStart(2, '0');
        lignes.push([d, cie.slice(0, 2) + (100 + k * 10 + n), cie, 'A320', 'DEP', heure, '', 12, 20, 140, 5, 4].join(','));
      }
    });
  }
  return F.volsDatesCsv(jours, debut) + lignes.join('\n') + '\n';
}

module.exports = { sauvegarde, volsDatesCsv, AVEC_VOLS, SANS_VOL, FIXE };
