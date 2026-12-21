/* Une unité fictive pour les tests : celle de tests/plan-rejoue-fictif.cjs, son robot (« rb », service Prépa) en deux
 * shifts, Matin (J-1 05:30) et Soir (J-1 13:30, effectif calculé). Son programme d'un jour : le Matin fait tout ce que le
 * robot prépare (NORD et SUD en Économie), le Soir n'a aucun lot — il aide la Cuisine. Vols, compagnies et équipes
 * fictifs. */
const F = require('./plan-rejoue-fictif.cjs');

/** La sauvegarde : le robot en deux shifts, ses pauses dans les Réglages, les renforts entre Prépa et Cuisine. */
function sauvegarde() {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'], at = st.ateliers;
  const rb = at.find(a => a.id === 'rb'), mo = at.find(a => a.id === 'mo');
  Object.assign(rb, { debut: '05:30', jour: -1, personnes: 3, personnesMin: 3, personnesMax: 5, debit: 60, lots: [['NORD/YC'], ['SUD/YC']],
    regime: { actif: true, presence: 480, seuils: [{ apres: 240, duree: 30 }] } });
  delete rb.arretsLigne;
  mo.lots = mo.lots.map(l => l.filter(c => !['NORD/YC', 'SUD/YC', 'EST/YC'].includes(c))).filter(l => l.length);
  s.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Soir', debut: '13:30', jour: -1, personnes: null }] } };
  const m = s.contenu['ory-modele-v1'];
  m.heuresSup = { actif: true, plafond: 60 };
  m.regime = { seuils: [{ apres: 240, duree: 30 }], presence: 480 };
  m.renforts = { actif: true };
  st.polyvalence = { prepa: ['cuisine'] };
  return s;
}

const TETE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const ligne = (id, cie, std, yc) => [id, cie, 'A320', 'DEP', std, '', cie === 'EST' ? 0 : 20, cie === 'EST' ? 0 : 10, yc, cie === 'EST' ? 0 : 4, cie === 'EST' ? 0 : 2].join(',');
/** Le programme d'un jour, en CSV. */
const CSV = TETE + '\n' + [ligne('NO101', 'NORD', '06:00', 90), ligne('NO103', 'NORD', '06:30', 90), ligne('SU201', 'SUD', '07:00', 60), ligne('SU203', 'SUD', '07:30', 60),
  ligne('ES301', 'EST', '08:00', 60), ligne('ES303', 'EST', '08:30', 60), ligne('ES305', 'EST', '09:00', 75), ligne('OU401', 'OUEST', '10:00', 200)].join('\n') + '\n';

module.exports = { sauvegarde, CSV };
