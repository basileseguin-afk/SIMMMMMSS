/* Évolution 27 (a) et (b) — les unités fictives des tests des services par compagnie (tests/services-par-compagnie-depart.test.cjs)
 * et des deux cases d'une commande fixe (tests/commande-fixe-camion-plonge.test.cjs, tests/commande-fixe-depart-browser.cjs).
 * Les mêmes fonctions se jouent sur un autre arbre (`racine`) : sur d5d2883, elles ont donné les empreintes que le test
 * attend. Unité, vols et compagnies fictifs. */
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const F = require('./plan-rejoue-fictif.cjs');

const clone = x => JSON.parse(JSON.stringify(x));
const empreinte = x => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
const RACINE = path.join(__dirname, '..');

/** L'unité fictive où chaque compagnie qui a une case part chaque jour : sans ZEN, ajoutée à la main sans vol, ni son équipe. */
function tousPartent() {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  st.compagnies = st.compagnies.filter(c => c.nom !== 'ZEN');
  st.ajoutees = (st.ajoutees || []).filter(c => c.cie !== 'ZEN');
  st.ateliers = st.ateliers.filter(a => a.id !== 'mob');
  return s;
}

/** Un second service par compagnie, créé ici : « Bar », au duty free, sur les deux chemins, avant les quais ; une équipe à
 *  une case par compagnie, comme l'armement (celle de tests/compagnies-services.test.cjs). */
function avecUnBar(s) {
  const x = clone(s), st = x.contenu['ory-ateliers-v1'];
  st.categories.bobduty = [{ id: 'BAR', nom: 'Bar', minutes: { '*': 6, SUD: 11 } }];
  const ar = st.ateliers.find(a => a.id === 'ar');
  st.ateliers.push({ ...clone(ar), id: 'bar', nom: 'Bar', service: 'bobduty', debut: '04:00', lots: [['NORD/@BAR', 'SUD/@BAR'], ['EST/@BAR', 'OUEST/@BAR']] });
  for (const p of st.parcours) { p.noeuds.push('bobduty'); p.liens.push({ de: 'bobduty', vers: 'quais' }); }
  return x;
}

/**
 * Évolution 27 (b) — une compagnie « Fixe, sans vol », CANTINE : 80 en Économie du lundi au vendredi, à 11:30, que l'équipe
 * du montage prépare ; `o` : ses deux cases (`{ camion: false }`, `{ plonge: false }`) ; `f(etat)` : un réglage de plus.
 */
function cantine(o = {}, f) {
  const s = tousPartent(), st = s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a => a.id === 'mo').lots.push(['CANTINE/YC']);
  st.compagnies = [...st.compagnies, { nom: 'CANTINE', classes: ['YC'], fixe: { YC: { quantite: 80, jours: [1, 2, 3, 4, 5], heure: '11:30' } }, ...o }];
  if (f) f(st);
  return s;
}
/** Le handling de l'unité fictive, 24 h/24 : des tournées qui chargent, et déchargent les avions (escale de 90 min). */
const en24h = st => Object.assign(st.ateliers.find(a => a.id === 'h'), { handling24h: true, escale: { '*': 90 }, margeDepart: 45 });

/** Le programme daté fictif de `jours` jours, sans les départs de `cie` le jour de rang `rang` (0 pour le premier). */
function sansDepart(jours, cie, rang, debut = '2031-03-03') {
  const [a, m, j] = debut.split('-').map(Number), d = new Date(Date.UTC(a, m - 1, j + rang)).toISOString().slice(0, 10);
  const [tete, ...lignes] = F.volsDatesCsv(jours, debut).trim().split('\n');
  const col = tete.split(','), iCie = col.indexOf('compagnie'), iSens = col.indexOf('sens');
  return [tete, ...lignes.filter(l => { const c = l.split(','); return !(c[0] === d && c[iCie] === cie && c[iSens] === 'DEP'); })].join('\n') + '\n';
}

/** La période rejouée par outils/simuler-periode.cjs de `racine` : son texte (le même nom de fichier pour chaque
 *  sauvegarde) et ses journées. Depuis l'évolution 31, une équipe enchaîne les commandes d'une même compagnie, par défaut ;
 *  les empreintes que ces tests attendent datent d'avant la règle : la période se rejoue règle coupée (`sansEnchainer`, le
 *  `--sans-enchainer` de l'outil), et reste celle d'avant, octet pour octet. Un arbre d'avant la règle ne connaît pas
 *  l'option : il joue sa période. */
async function periode(sauvegarde, csv, racine = RACINE) {
  const { simulerPeriode, ecrireJson } = require(path.join(racine, 'outils/simuler-periode.cjs'));
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-depart-'));
  try {
    const fs1 = path.join(dossier, 'unite.json'), fv = path.join(dossier, 'vols.csv');
    fs.writeFileSync(fs1, JSON.stringify(sauvegarde)); fs.writeFileSync(fv, csv);
    const o = await simulerPeriode(fs1, fv, null, { sansEnchainer: true });
    let texte = '';
    ecrireJson(o, { write: x => { texte += x; } });
    return { texte, journees: o.journees.map(j => j.resultat) };
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}

/** Les empreintes que le test attend, calculées avec les modules de `racine`. */
async function empreintes(racine = RACINE) {
  const tous = await periode(tousPartent(), F.volsDatesCsv(3), racine);
  const deux = await periode(avecUnBar(tousPartent()), F.volsDatesCsv(3), racine);
  const est = await periode(tousPartent(), sansDepart(2, 'EST', 0), racine);
  const estBar = await periode(avecUnBar(tousPartent()), sansDepart(2, 'EST', 0), racine);
  const fixe = await periode(cantine(), F.volsDatesCsv(2), racine), fixe24 = await periode(cantine({}, en24h), F.volsDatesCsv(2), racine);
  return { tousPartent: empreinte(tous.texte), deuxServices: empreinte(deux.texte),
    lendemain: empreinte(est.journees[1]), lendemainDeuxServices: empreinte(estBar.journees[1]),
    fixe: empreinte(fixe.texte), fixe24h: empreinte(fixe24.texte) };
}

/**
 * La référence de tests/non-regression.attendu.json, relevée avant l'évolution 27, a la case « NOM/@… » d'une compagnie qui
 * ne part pas ce jour-là, à 0 vol (ZEN/@ARM dans « unite-vol »). Depuis l'évolution 27 (a), cette case n'est plus dans la
 * journée : on la retire du résultat attendu, avec ce qui la nommait — la liste des commandes, leur suivi, les lots qui la
 * citaient, et le nombre de commandes que personne ne prépare. Tout le reste se compare tel quel, champ par champ.
 */
function sansLesCasesSansDepart(resultat) {
  const ids = new Set((resultat.classes || []).filter(c => c.categorie && !(c.vols || []).length).map(c => c.id));
  if (!ids.size) return resultat;
  const x = clone(resultat), garder = l => l.filter(id => !ids.has(id));
  const absentes = [...ids].filter(id => x.parClasse[id] && x.parClasse[id].absente).length;
  x.classes = x.classes.filter(c => !ids.has(c.id));
  for (const id of ids) delete x.parClasse[id];
  for (const l of x.lots || []) if (Array.isArray(l.classes)) l.classes = garder(l.classes);
  for (const a of x.ateliers || []) for (const l of a.lots || []) if (Array.isArray(l.classes)) l.classes = garder(l.classes);
  if (x.indicateurs) x.indicateurs.classesAbsentes -= absentes;
  return x;
}

module.exports = { tousPartent, avecUnBar, cantine, en24h, sansDepart, periode, empreintes, empreinte, clone, sansLesCasesSansDepart };
