/* Évolution 54 (e) — une unité fictive dont un service n'a qu'un robot, pour l'onglet « Temps par vol » d'un service
 * Robot. On part de l'unité fictive complète (tests/plan-rejoue-fictif.cjs) : le service « Montage bis », vide, prend une
 * ligne robot, « Ligne », à 300 plateaux par heure, de 3 à 5 personnes ; NORD · Économie et EST · Économie y passent
 * (un chemin à elles, celui de l'Économie avec « Montage bis » à la place du montage) et quittent le montage. Les vols :
 * ceux de l'unité fictive, NORD à 240 plateaux d'Économie par vol, EST à 180 — la maquette de l'évolution 54 (e) :
 * 240 ÷ 300 = 48 min, 180 ÷ 300 = 36 min. Ses temps par vol (2 h par vol d'Économie) donnent ses personnes : 4. Aucune donnée de l'unité : des vols, des compagnies et des équipes fictifs. */
const F = require('./plan-rejoue-fictif.cjs');
const P = require('../moteur/production.js');

/** Le service du robot, son équipe, ses commandes, son débit, ses plateaux par vol. */
const SERVICE = 'local-mvez9n7o-42v2y', EQUIPE = 'ln', DEBIT = 300, TEMPS = 120;
const PLATEAUX = { 'NORD/YC': 240, 'EST/YC': 180 };
const COMMANDES = Object.keys(PLATEAUX);

/** La sauvegarde : l'unité complète, « Montage bis » tenu par une ligne robot seule. */
function sauvegarde() {
  const s = F.sauvegardeComplete(), st = s.contenu['ory-ateliers-v1'];
  const yc = st.parcours.find(p => p.id === st.parcoursCabine.YC);
  const ici = n => (n === 'prepa' ? SERVICE : n);
  st.parcours.push({ ...JSON.parse(JSON.stringify(yc)), id: 'par-la-ligne', nom: 'Par la ligne', noeuds: yc.noeuds.map(ici),
    liens: yc.liens.map(l => ({ de: ici(l.de), vers: ici(l.vers) })) });
  st.parcoursClasse = { ...(st.parcoursClasse || {}), ...Object.fromEntries(COMMANDES.map(c => [c, 'par-la-ligne'])) };
  for (const a of st.ateliers) a.lots = (a.lots || []).map(l => l.filter(c => !COMMANDES.includes(c))).filter(l => l.length);
  st.ateliers = st.ateliers.filter(a => a.type !== 'robot' || a.lots.length);
  st.ateliers.push({ id: EQUIPE, nom: 'Ligne', service: SERVICE, type: 'robot', debut: '03:00', jour: 0, personnes: 3, pauses: [],
    lots: COMMANDES.map(c => [c]), regime: { actif: true }, debit: DEBIT, personnesMin: 3, personnesMax: 5 });
  // Ses temps par vol : 2 h par vol d'Économie ; son effectif se calcule (comme son service) : 4 personnes.
  const m = s.contenu['ory-modele-v1'];
  m.bareme = { ...(m.bareme || {}), [SERVICE]: { [P.cleBareme(P.TOUTES, 'YC')]: TEMPS } };
  return s;
}

/** Les vols de l'unité fictive, NORD et EST à leurs plateaux d'Économie par vol. */
function csv() {
  const l = F.volsCsv().trim().split('\n'), tete = l[0].split(','), i = tete.indexOf('nb_YC'), cie = tete.indexOf('compagnie'), sens = tete.indexOf('sens');
  return l.map((x, k) => {
    const c = x.split(',');
    if (k && c[sens] === 'DEP' && PLATEAUX[c[cie] + '/YC']) c[i] = String(PLATEAUX[c[cie] + '/YC']);
    return c.join(',');
  }).filter((x, k) => !k || x.split(',')[cie] !== 'ZEN').join('\n') + '\n';
}

module.exports = { sauvegarde, csv, SERVICE, EQUIPE, DEBIT, TEMPS, PLATEAUX, COMMANDES };
