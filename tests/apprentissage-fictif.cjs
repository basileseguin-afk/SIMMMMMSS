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

/** Les lignes d'un export fictif d'un mois (trente jours à partir du premier), de `parMois` lignes. */
const exportDuMois = (m, parMois = 20000, graine = 7) => EX.lignes({ mois: 1, parMois, debut: m + '-01', graine });

module.exports = { ENTETES, heures, exportDuMois, moisApres, rolesFictifs };
