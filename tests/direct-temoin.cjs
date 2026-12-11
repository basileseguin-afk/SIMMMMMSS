/* PROMPT 52 (évolution 40) — le témoin de la scène : ce que la vue en relief montre, relevé avant son nouveau dessin.
 *
 * La vue change de dessin, pas de contenu : les mêmes objets, aux mêmes places, en même nombre, dans les mêmes états, à
 * chaque heure. Ce module relève, avec les modules d'un arbre donné (`racine`), sur l'unité fictive et sur la grande
 * unité fictive, à dix heures de la journée, ce que rendent `personnages` et `circulation` (direct-scene.js), et le
 * résultat de la journée. Joué sur le commit de départ (34ddf9d), il a donné `tests/direct-temoin.attendu.json` ;
 * `tests/direct-temoin.test.cjs` le rejoue sur l'arbre courant. Chaque relevé porte ses comptes, lisibles, et une
 * empreinte (SHA-256) du JSON entier, les nombres arrondis au millionième : un écart d'un objet, d'une place ou d'un
 * état change l'empreinte. Aucune donnée de l'unité : tout est fictif.
 *
 *   node tests/direct-temoin.cjs [racine]   # écrit le relevé de l'arbre `racine` (par défaut, celui-ci)
 */
const crypto = require('node:crypto'), path = require('node:path');

/** Les dix heures (min depuis minuit, jour J) : la veille au soir, le matin, des heures où l'on marche (un pas après le
 *  début d'un créneau, un pas avant sa fin), l'après-midi, le soir. */
const HEURES = [-150, 0, 120, 255, 361, 450, 600, 719, 840, 1080];
const arrondi = (k, v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : v);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x, arrondi)).digest('hex');
const compter = (l, f) => l.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
/** Un objet aux clés triées : deux relevés égaux s'écrivent pareil. */
const trie = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/**
 * Les scènes des deux unités fictives, avec les modules de `racine` : pour chacune { etat, site, ilots, journee, places,
 * aire, res }, ce que la page donne à la vue. Aussi pour les tests des bulles (évolution 40).
 */
function scenes(racine) {
  const r = f => require(path.join(racine, f));
  const D = r('direct-scene.js'), E = r('direct-etat.js'), S = r('moteur/site.js'), P = r('moteur/production.js'), I = r('moteur/indicateurs.js'), J = r('moteur/journee.js');
  const UI = r('ui-model.js'), F = r('tests/plan-rejoue-fictif.cjs'), G = r('tests/grande-unite-fictive.cjs');
  const unites = { fictive: { sauvegarde: F.sauvegardeFictive(), csv: F.volsCsv() }, grande: { sauvegarde: G.sauvegarde(), csv: G.volsCsv() } };
  const out = {};
  for (const [nom, u] of Object.entries(unites)) {
    const vols = UI.parseFlights(u.csv, { eta: true, spmlParCabine: true, date: true });
    const args = J.argumentsDeLaJournee(u.sauvegarde, vols), res = P.simuler(args), k = I.journee(res, args);
    const st = u.sauvegarde.contenu['ory-ateliers-v1'], etat = typeof st === 'string' ? JSON.parse(st) : st;
    const site = S.generer({ ateliers: etat.ateliers, parcours: etat.parcours, surfaces: etat.surfaces, regime: args.regime, partages: etat.partages || null,
      disposition: etat.disposition || null, attentes: etat.attentes || null, rayonnages: etat.rayonnages || null });
    const personnes = new Map(res.ateliers.map(e => [e.id, e.personnes])), ilots = D.ilots(site, D.avecPostes(etat.ateliers, etat.postes), id => personnes.get(id));
    const places = E.placesDesVols(res), aire = D.aireDe(site, places.nombre), journee = { r: res, k };
    out[nom] = { etat, site, ilots, journee, places, aire, res };
  }
  return out;
}

/** Le relevé, avec les modules de `racine`. */
function releve(racine) {
  const D = require(path.join(racine, 'direct-scene.js')), E = require(path.join(racine, 'direct-etat.js'));
  const out = {};
  for (const [nom, u] of Object.entries(scenes(racine))) {
    const { etat, site, ilots, journee, places, aire, res } = u;
    const heures = {};
    for (const t of HEURES) {
      const ps = D.personnages({ site, ilots }, journee, t), c = D.circulation({ site, ilots, aire, places, tranche: E.tranche(res) }, journee, t);
      heures[t] = {
        personnages: { n: ps.length, etats: trie(compter(ps, p => p.etat)), empreinte: empreinte(ps) },
        circulation: { chariots: c.chariots.length, etats: trie(compter(c.chariots, x => x.etat + ':' + x.ton)), pousseurs: c.pousseurs.length, vehicules: c.vehicules.length,
          avions: c.avions.length, tunnels: c.tunnels.length, lignes: c.lignes.length, marques: c.marques.length, tranche: c.tranche, empreinte: empreinte(c) }
      };
    }
    out[nom] = { equipes: etat.ateliers.length, zones: site.zones.length, ilots: ilots.length, resultat: empreinte(res), heures };
  }
  return { heures: HEURES, unites: out };
}

module.exports = { HEURES, empreinte, scenes, releve };
if (require.main === module) console.log(JSON.stringify(releve(path.resolve(process.argv[2] || path.join(__dirname, '..'))), null, 1));
