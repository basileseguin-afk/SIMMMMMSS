/* Évolution 15 (e) — les empreintes des résultats et des classeurs, pour la
 * non-régression : ce que rendent les outils d'une journée et d'une période
 * (leur JSON, leurs classeurs relus feuille par feuille), sur l'unité fictive
 * de la référence et ses vols fictifs, avec une date de calcul fixe. La même
 * fonction se joue sur un autre arbre (`racine`) : sur le commit d'avant
 * l'évolution 15, elle a donné les empreintes que tests/non-regression-15.test.cjs
 * attend. Aucune donnée de l'unité : tout est fictif. */
const crypto = require('node:crypto'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const REF = require('./non-regression.attendu.json');

const S = REF.scenarios.find(s => s.nom === 'unite-vol');
const LE = new Date(2026, 10, 2, 10, 0);
const hh = t => (t == null ? '' : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
const LIGNE = v => [v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? hh(v.std) : '', v.sens === 'RET' ? hh(v.sta) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',');
const TETE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const JOURS = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06'];
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

/**
 * Évolution 19 (a) — un seul mot par chose : les classeurs écrivent les nouveaux mots. Quatre phrases ont changé (deux dans
 * « Lisez-moi », deux remarques dans « Réponses ») ; aucun chiffre. Pour comparer une feuille à son empreinte d'avant, ces
 * phrases reprennent leurs mots d'avant ; tout le reste est comparé tel quel, cellule par cellule. Évolution 54 (c) : la
 * feuille « Jours » du classeur de la période dit « Commandes jamais finies » (un mot pour une chose) : un en-tête, aucun
 * chiffre.
 */
const MOTS_D_AVANT = Object.freeze([
  ['cellule vide, raison dans la colonne', 'case vide, raison dans la colonne'],
  ['PROTOTYPE — temps par vol non calibrés', 'PROTOTYPE — barème non calibré'],
  ['aucun temps par vol pour ses équipes', 'aucun travail au barème pour ses équipes'],
  ['mises à disposition, appui, handling : sans besoin calculé', 'permanents, appui, handling : sans besoin calculé'],
  ['Commandes jamais finies', 'Commandes pas finies']
]);
const avecLesMotsDAvant = lignes => lignes.map(l => l.map(c => (typeof c === 'string' ? MOTS_D_AVANT.reduce((t, [de, vers]) => t.split(de).join(vers), c) : c)));

/**
 * Évolution 31 — une équipe enchaîne les commandes d'une même compagnie : la règle joue par défaut, sans réglage. Ces
 * empreintes datent d'avant elle : elles se rejouent règle coupée (`--sans-enchainer` des outils, `enchainer: false` du
 * moteur), et restent celles d'avant, octet pour octet. Un arbre d'avant la règle ne connaît pas l'option : il joue sa journée.
 */
const SANS_ENCHAINER = Object.freeze({ sansEnchainer: true });

/**
 * Les empreintes, avec les modules de `racine` : { journee (le JSON de simuler-journee), classeurJournee (chaque feuille du
 * classeur de la journée, relue), periode (le JSON de simuler-periode), classeurPeriode (chaque feuille, relue) }.
 * `retouche` (facultatif) : ce qu'on fait des lignes d'une feuille avant son empreinte (`avecLesMotsDAvant`).
 * `sauvegarde` (facultatif) : la sauvegarde à jouer, à la place de celle de la référence (la même, avec des réglages de plus).
 */
async function empreintes(racine, retouche = lignes => lignes, sauvegarde = S.sauvegarde) {
  const OJ = require(path.join(racine, 'outils/simuler-journee.cjs')), OP = require(path.join(racine, 'outils/simuler-periode.cjs'));
  const T = require(path.join(racine, 'tableur.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-empreintes-'));
  try {
    const f = (nom, texte) => { const x = path.join(dir, nom); fs.writeFileSync(x, texte); return x; };
    const sv = f('unite-fictive.json', JSON.stringify(sauvegarde));
    const jour = f('vols-fictifs.csv', TETE + '\n' + S.args.vols.map(LIGNE).join('\n') + '\n');
    const semaine = f('semaine-fictive.csv', 'date,' + TETE + '\n' + JOURS.flatMap((d, i) => S.args.vols.filter(v => !(i % 2 && v.id === 'NO101')).map(v => d + ',' + LIGNE(v))).join('\n') + '\n');
    const j = await OJ.simulerJournee(sv, jour, undefined, SANS_ENCHAINER);
    const cj = await T.lireClasseur(OJ.classeurDeLaJournee(j, LE));
    const p = await OP.simulerPeriode(sv, semaine, undefined, SANS_ENCHAINER);
    const { _journees, _vols, ...json } = p;
    const cp = await T.lireClasseur(OP.classeurDeLaPeriode(p, LE));
    return { journee: empreinte(j), classeurJournee: Object.fromEntries(cj.map(x => [x.nom, empreinte(retouche(x.lignes))])),
      periode: empreinte(json), classeurPeriode: Object.fromEntries(cp.map(x => [x.nom, empreinte(retouche(x.lignes))])) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/**
 * Évolution 16 (g) — les empreintes de la journée fictive du plan rejoué (tests/plan-rejoue-fictif.cjs : des goulots, des
 * vols chargés en retard), avec les modules de `racine` : pour ses vols et pour ses vols sans retard, le résultat du moteur,
 * les indicateurs de charge, et les réponses du module (moteur/reponses.js) aux seuils par défaut puis à d'autres seuils.
 */
function empreintesDuDirect(racine) {
  const F = require(path.join(racine, 'tests/plan-rejoue-fictif.cjs')), R = require(path.join(racine, 'moteur/reponses.js'));
  const out = {};
  for (const [nom, csv] of [['retards', F.volsCsv()], ['sansRetard', F.volsSansRetardCsv()]]) {
    const p = F.heureDuPicAttendue(F.sauvegardeFictive(), csv, { enchainer: false });   // la règle d'enchaînement coupée (évolution 31)
    out[nom] = { resultat: empreinte(p.resultat), indicateurs: empreinte(p.k), reponses: empreinte(R.reponses(p.resultat, p.args, { k: p.k })),
      reponsesAutresSeuils: empreinte(R.reponses(p.resultat, p.args, { k: p.k, seuils: { attenteLot: 60, retard: 30 } })) };
  }
  return out;
}

module.exports = { empreintes, empreintesDuDirect, LE, MOTS_D_AVANT, avecLesMotsDAvant, SAUVEGARDE: S.sauvegarde };

if (require.main === module) empreintes(path.resolve(process.argv[2] || path.join(__dirname, '..'))).then(e => console.log(JSON.stringify(e, null, 2)));
