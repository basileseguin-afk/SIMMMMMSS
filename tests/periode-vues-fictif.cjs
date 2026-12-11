/* Évolution 39 — des périodes fictives pour la page « Période » refaite : l'unité fictive (tests/plan-rejoue-fictif.cjs),
 * ses heures sup permises et le montage présent peu de temps, et un programme daté qui varie d'un jour à l'autre (des
 * départs en plus ou en moins selon le jour de la semaine). Les jours y ont les trois états du calendrier : « retards »,
 * « heures sup », « sans souci ». La grande unité fictive (tests/grande-unite-fictive.cjs) garde ses jours tous pareils.
 * Aucune donnée de l'unité : des vols, des compagnies et des équipes fictifs. Partagé par les tests de l'évolution 39. */
const F = require('./plan-rejoue-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');
const UI = require('../ui-model.js');
const PE = require('../moteur/periode.js');
const CO = require('../compagnies.js');

const S = F.S;
/** Les départs gardés chaque jour de la semaine (le premier jour de la période, puis les suivants) : les N premiers. */
const PATRON = [15, 4, 2, 4, 10, 3, 2];
const DEP = S.args.vols.filter(v => v.sens === 'DEP');
const TETE = 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const ligne = (d, v) => d + ',' + [v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? F.hh(v.std) : '', v.sens === 'RET' ? F.hh(v.sta) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',');

/** Le programme daté qui varie : `jours` jours à partir de `debut`, sans la compagnie que personne ne prépare ni le vol sans chauffeur. */
function volsVariesCsv(jours = 31, debut = '2031-03-01') {
  const [a, m, j] = debut.split('-').map(Number), l = [];
  for (let i = 0; i < jours; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10);
    for (const v of S.args.vols) {
      if (v.cie === 'ZEN' || v.id === 'OU405') continue;
      if (v.sens === 'DEP' && DEP.indexOf(v) >= PATRON[i % 7]) continue;
      l.push(ligne(d, v));
    }
  }
  return TETE + '\n' + l.join('\n') + '\n';
}

/** L'unité fictive, heures sup permises (3 h au plus) et le montage présent 1 h 30 : des jours à heures sup, sans retard. */
function sauvegardeVariee() {
  const s = F.sauvegardeFictive();
  s.contenu['ory-modele-v1'].heuresSup = { actif: true, plafond: 180 };
  const mo = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo');
  mo.regime = { ...mo.regime, presence: 90 };
  return s;
}

/** Les deux unités des tests : { nom, sauvegarde(), csv(jours, debut) }. */
const UNITES = {
  fictive: { nom: 'fictive', sauvegarde: sauvegardeVariee, csv: volsVariesCsv },
  grande: { nom: 'grande', sauvegarde: G.sauvegarde, csv: (jours = 31, debut = '2031-03-01') => G.volsDatesCsv(jours, debut) }
};

/** Le bilan de la période, en Node, comme la page le calcule (le programme rattaché à la liste des compagnies). */
function bilan(sauvegarde, csv) {
  const p = UI.parseFlights(csv, { eta: true, spmlParCabine: true, date: true });
  const pret = CO.preparerSauvegarde(sauvegarde, p.flights || p);
  return PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {}).bilan;
}

module.exports = { PATRON, volsVariesCsv, sauvegardeVariee, UNITES, bilan };
