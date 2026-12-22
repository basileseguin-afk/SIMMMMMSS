/* Évolution 54 (c) — une unité fictive qui laisse une commande jamais finie : l'unité fictive (tests/plan-rejoue-fictif.cjs),
 * son robot présent 30 min et des heures sup plafonnées à 10 min. Le premier jour de vols, ses deux derniers départs sont
 * ceux d'une même compagnie (EST) : le robot coupe sa commande EST · Économie à la fin de ses heures sup, ses deux vols
 * attendent, et le handling, qui charge dans l'ordre des départs, les attend jusqu'au soir (aucun autre vol derrière eux).
 * Les jours d'après n'ont pas de départ EST : rien n'y reste. Aucune donnée de l'unité : des vols, des compagnies et des
 * équipes fictifs. Partagé par les tests de l'évolution 54 (c). */
const F = require('./plan-rejoue-fictif.cjs');
const UI = require('../ui-model.js');
const CO = require('../compagnies.js');
const PE = require('../moteur/periode.js');

const TETE = 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const ligne = (d, v) => d + ',' + [v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? F.hh(v.std) : '', v.sens === 'RET' ? F.hh(v.sta) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',');
/** Les départs du premier jour, puis ceux des jours d'après. */
const PREMIER = ['NO101', 'SU201', 'ES307', 'ES309'], APRES = ['NO101', 'SU201'];
/** La commande jamais finie, son équipe, ses vols. */
const COMMANDE = 'EST/YC', EQUIPE = 'rb', VOLS = ['ES307', 'ES309'];

/** Le programme daté : `jours` jours à partir de `debut` (une date fictive), sans la compagnie que personne ne prépare. */
function csv(jours = 3, debut = '2031-03-03') {
  const [a, m, j] = debut.split('-').map(Number), l = [];
  for (let i = 0; i < jours; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10), garde = new Set(i ? APRES : PREMIER);
    for (const v of F.S.args.vols) if (v.cie !== 'ZEN' && (v.sens !== 'DEP' || garde.has(v.id))) l.push(ligne(d, v));
  }
  return TETE + '\n' + l.join('\n') + '\n';
}

/** La sauvegarde : l'unité fictive, le robot présent 30 min, les heures sup permises, 10 min au plus. */
function sauvegarde() {
  const s = F.sauvegardeFictive();
  s.contenu['ory-modele-v1'].heuresSup = { actif: true, plafond: 10 };
  const rb = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === EQUIPE);
  rb.regime = { ...rb.regime, actif: true, presence: 30 };
  return s;
}

/** Les vols lus comme la page les lit, rattachés à la liste des compagnies, et la sauvegarde prête. */
function preparer(s, texte) {
  const p = UI.parseFlights(texte, { eta: true, spmlParCabine: true, date: true });
  return CO.preparerSauvegarde(s, p.flights || p);
}

/** La période en Node, comme la page la calcule. */
function periode(s = sauvegarde(), texte = csv()) {
  const pret = preparer(s, texte);
  return PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {});
}

module.exports = { csv, sauvegarde, preparer, periode, COMMANDE, EQUIPE, VOLS, PREMIER, APRES };
