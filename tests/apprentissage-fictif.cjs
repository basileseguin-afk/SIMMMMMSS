/* Des mois passés fictifs pour le calage (évolution 32) : la feuille « Heures » du classeur standard d'apprentissage, une
 * ligne par jour et par rôle, d'une taille réaliste (quarante rôles, une taille inventée), et les vols de chaque mois tirés
 * de l'export fictif (tests/export-fictif.cjs). Tout est inventé : secteurs, rôles, heures, vols. Le même appel rend
 * toujours les mêmes lignes (un tirage à graine fixe). */
const EX = require('./export-fictif.cjs');

/** Les en-têtes de la feuille « Heures », dans l'ordre du modèle. */
const ENTETES = ['date', 'secteur', 'rôle', 'heures réalisées titulaires', 'heures réalisées intérim', 'heures supp titulaires', 'heures supp intérim'];
const SECTEURS = ['Secteur froid', 'Secteur chaud', 'Secteur quai', 'Secteur plonge', 'Secteur magasin'];
const ROLES = ['Préparateur', 'Chef d’équipe', 'Agent', 'Chauffeur', 'Plongeur', 'Magasinier', 'Cuisinier', 'Conducteur'];

/** Un tirage reproductible (mulberry32). */
function tirage(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const deux = n => String(n).padStart(2, '0');
/** Le mois `n` mois après `debut` (AAAA-MM). */
const moisApres = (debut, n) => { const a = +debut.slice(0, 4), m = +debut.slice(5, 7) - 1 + n; return (a + Math.floor(m / 12)) + '-' + deux(m % 12 + 1); };
const joursDuMois = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
/** Des heures au quart d'heure. */
const quart = x => Math.round(x * 4) / 4;

/** Les rôles fictifs : un secteur et un rôle, chaque paire une fois. */
const rolesFictifs = n => Array.from({ length: n }, (_, i) => [SECTEURS[i % SECTEURS.length],
  ROLES[Math.floor(i / SECTEURS.length) % ROLES.length] + (i >= SECTEURS.length * ROLES.length ? ' ' + (1 + Math.floor(i / (SECTEURS.length * ROLES.length))) : '')]);

/**
 * La feuille « Heures » de `mois` mois entiers à partir de `debut` (AAAA-MM), en-têtes en première ligne : chaque jour,
 * chaque rôle, ses heures réalisées (heures supp comprises) et ses heures supp, titulaires et intérim.
 * @param {{mois?:number, debut?:string, roles?:number, graine?:number}} [o]
 */
function heures({ mois = 1, debut = '2031-03', roles = 40, graine = 11 } = {}) {
  const h = tirage(graine), out = [ENTETES.slice()], rs = rolesFictifs(roles);
  for (let k = 0; k < mois; k++) {
    const m = moisApres(debut, k);
    for (let j = 1; j <= joursDuMois(m); j++) for (const [secteur, role] of rs) {
      const rt = quart(20 + 140 * h()), ri = quart(60 * h() * h());
      out.push([m + '-' + deux(j), secteur, role, rt, ri, quart(rt * 0.1 * h()), quart(ri * 0.05 * h())]);
    }
  }
  return out;
}

/** Un tirage de loi normale centrée réduite (Box-Muller), à partir d'un tirage uniforme. */
const normale = h => Math.sqrt(-2 * Math.log(Math.max(h(), 1e-12))) * Math.cos(2 * Math.PI * h());
const r2 = x => Math.round(x * 100) / 100;

/** La correspondance de l'unité fictive de l'évolution 17 (tests/calage-17-fictif.cjs), avec les secteurs du classeur standard. */
const CORRESPONDANCE = { bases: { defaut: { titulaires: 7, interim: 7 } }, lignes: [
  { nom: 'Cuisine', roles: ['Secteur chaud / Cuisinier'], services: ['cuisine'] }, { nom: 'Plonge', roles: ['Secteur plonge / Plongeur'], services: ['plonge'] },
  { nom: 'Bureau', roles: ['Secteur bureau / Agent de bureau'], hors: true }] };
/** Les facteurs connus du réel fabriqué : les heures standard valent ce facteur × le travail simulé (7 h par ETP). */
const FACTEURS = { cuisine: 1.3, plonge: 0.8 };

/**
 * La feuille « Heures » d'un réel fabriqué d'après le bilan d'une période (ses jours de travail complets), au classeur
 * standard : « facteur », les heures standard de la cuisine et de la plonge valent leur facteur connu × leur travail
 * simulé, à un bruit tiré près (4 %) ; « sans lien », des heures tirées au hasard, sans rapport avec le travail. Le
 * bureau, hors simulation, fait deux personnes. Des heures supp en cuisine : réalisées = standard + supp.
 */
function heuresDuBilan(bilan, { mode = 'facteur', graine = 17 } = {}) {
  const h = tirage(graine), out = [ENTETES.slice()];
  for (const w of bilan.joursTravail.filter(x => x.complet)) {
    const c = w.services.cuisine.charge, p = w.services.plonge.charge;
    const cuisine = mode === 'facteur' ? 7 * FACTEURS.cuisine * c * (1 + 0.04 * normale(h)) : 7 * (8 + 6 * h());
    const plonge = mode === 'facteur' ? 7 * FACTEURS.plonge * p * (1 + 0.04 * normale(h)) : 7 * (4 + 3 * h());
    const supp = r2(cuisine * 0.08 * h());
    out.push([w.date, 'Secteur chaud', 'Cuisinier', r2(cuisine + supp), 0, supp, 0],
      [w.date, 'Secteur plonge', 'Plongeur', r2(plonge * 0.7), r2(plonge * 0.3), 0, 0],
      [w.date, 'Secteur bureau', 'Agent de bureau', r2(14 * (1 + 0.02 * normale(h))), 0, 0, 0]);
  }
  return out;
}

/** Les lignes d'un export fictif d'un mois (trente jours à partir du premier), de `parMois` lignes. */
const exportDuMois = (m, parMois = 20000, graine = 7) => EX.lignes({ mois: 1, parMois, debut: m + '-01', graine });

module.exports = { ENTETES, CORRESPONDANCE, FACTEURS, heures, heuresDuBilan, exportDuMois, moisApres, rolesFictifs };
