/* Retouche 40.1 (c) — les services par compagnie, tous. Sur l'unité fictive à deux services par compagnie : l'armement,
 * et un second, « Bar », créé ici (au duty free, sur les deux chemins, avant les quais ; une équipe à une case par
 * compagnie, comme l'armement).
 *   (1) « Comme une autre » reprend chaque case « MODÈLE/@… » des équipes, quel que soit le service : l'équipe du modèle,
 *       ses minutes et ses réglages. Dans la journée, chaque case de la compagnie neuve a son équipe.
 *   (2) Avec une liste, une compagnie qui n'y est pas n'a de lot dans aucun service par compagnie ; ses réglages restent.
 *   (3) Une compagnie qui n'a qu'une case « @ », sans vol : « En faire ma liste » la garde, et la période est la même (sans
 *       départ, sa case ne se calcule pas : évolution 27 a).
 * Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const A = require('../ateliers.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const { simulerPeriode, ecrireJson } = require('../outils/simuler-periode.cjs');

const clone = x => JSON.parse(JSON.stringify(x));
const CSV = F.volsDatesCsv(3, '2031-03-03');
const etatDe = s => A.valider(s.contenu['ory-ateliers-v1']);
const avecEtat = (s, etat) => { const x = clone(s); x.contenu['ory-ateliers-v1'] = etat; return x; };
const lotsDe = (etat, eq) => etat.ateliers.find(a => a.id === eq).lots.map(l => [].concat(l).join('+'));

/** L'unité fictive, avec un second service par compagnie : « Bar », au duty free. */
function deuxServices(o) {
  const s = F.sauvegardeFictive(o), st = s.contenu['ory-ateliers-v1'];
  st.categories.bobduty = [{ id: 'BAR', nom: 'Bar', minutes: { '*': 6, SUD: 11 } }];
  const ar = st.ateliers.find(a => a.id === 'ar');
  ar.minutes = { 'SUD/@ARM': 9 };
  st.ateliers.push({ ...clone(ar), id: 'bar', nom: 'Bar', service: 'bobduty', debut: '04:00',
    lots: [['NORD/@BAR', 'SUD/@BAR'], ['EST/@BAR', 'OUEST/@BAR']], minutes: { 'SUD/@BAR': 4 } });
  for (const p of st.parcours) { p.noeuds.push('bobduty'); p.liens.push({ de: 'bobduty', vers: 'quais' }); }
  return s;
}

/** La période rejouée par outils/simuler-periode.cjs, telle qu'elle s'écrit (le même nom de fichier pour chaque sauvegarde). */
async function periode(sauvegarde, csv = CSV) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-services-'));
  try {
    const fs1 = path.join(dossier, 'unite.json'), fv = path.join(dossier, 'vols.csv');
    fs.writeFileSync(fs1, JSON.stringify(sauvegarde)); fs.writeFileSync(fv, csv);
    let texte = '';
    ecrireJson(await simulerPeriode(fs1, fv, null), { write: x => { texte += x; } });
    return texte;
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}
/** Le résultat d'une journée, par le chemin des outils : préparer, puis le moteur. */
function journee(sauvegarde, csv) {
  const vols = UI.parseFlights(csv, { eta: true, spmlParCabine: true, date: true });
  const p = C.preparerSauvegarde(sauvegarde, vols);
  return J.jouer(J.argumentsDeLaJournee(p.sauvegarde, p.vols));
}
const casesDe = (r, cie) => Object.keys(r.parClasse).filter(id => id.startsWith(cie + '/@')).sort();
const preparees = (r, cie) => [...new Set(r.lots.flatMap(l => (l.classes || []).filter(id => id.startsWith(cie + '/@'))))].sort();

test('(1) « comme une autre » : chaque case « MODÈLE/@… », dans chaque service par compagnie — l’équipe, ses minutes, ses réglages', () => {
  const s = deuxServices(), etat = etatDe(s), bareme = clone(s.contenu['ory-modele-v1'].bareme);
  const avant = JSON.stringify(etat);
  const r = G.copier(etat, bareme, { modele: 'SUD', nom: 'NEUVE', cabines: ['BC', 'YC', 'CREW', 'SPML'], classesModele: ['BC', 'YC', 'CREW', 'SPML'] });
  for (const [eq, cat] of [['ar', 'ARM'], ['bar', 'BAR']]) {
    const lots = lotsDe(r.etat, eq), a = r.etat.ateliers.find(x => x.id === eq);
    assert.equal(lots[lots.indexOf('NORD/@' + cat + '+SUD/@' + cat) + 1], 'NEUVE/@' + cat, cat + ' : un lot à part, juste après celui du modèle');
    assert.equal(a.minutes['NEUVE/@' + cat], a.minutes['SUD/@' + cat], cat + ' : ses heures propres');
  }
  assert.equal(r.etat.categories.bobduty[0].minutes.NEUVE, 11, 'ses minutes par compagnie');
  assert.equal(JSON.stringify(etat), avant, 'rien n’est modifié en place');

  // Dans la journée : la compagnie neuve, avec ses vols, a une équipe pour chaque case.
  const liste = avecEtat(s, A.valider(G.ajouterALaListe(r.etat, [], { nom: 'NEUVE', cabines: ['BC', 'YC', 'CREW', 'SPML'] })));
  const csv = F.volsCsv() + F.volsCsv().split('\n').filter(l => /^SU\d+,SUD,/.test(l)).map(l => l.replace(/^SU(\d+),SUD,/, 'NE$1,NEUVE,')).join('\n') + '\n';
  const j = journee(liste, csv);
  assert.deepEqual(casesDe(j, 'NEUVE'), ['NEUVE/@ARM', 'NEUVE/@BAR']);
  assert.deepEqual(preparees(j, 'NEUVE'), casesDe(j, 'NEUVE'), 'chaque case a son équipe');
});

test('(2) avec une liste, une compagnie qui n’y est pas n’a de lot dans aucun service par compagnie ; ses réglages restent', async () => {
  const s = deuxServices(), st = s.contenu['ory-ateliers-v1'];
  const avec = journee(s, F.volsCsv());
  assert.deepEqual(preparees(avec, 'SUD'), ['SUD/@ARM', 'SUD/@BAR'], 'dans la liste : ses deux cases');
  st.compagnies = st.compagnies.filter(c => c.nom !== 'SUD');
  const sans = journee(s, F.volsCsv());
  assert.deepEqual(casesDe(sans, 'SUD'), [], 'hors de la liste : aucune case');
  assert.deepEqual(preparees(sans, 'SUD'), [], 'aucun lot');
  assert.deepEqual(lotsDe(etatDe(s), 'ar')[0], 'NORD/@ARM+SUD/@ARM', 'ses réglages restent dans la sauvegarde');
  // La page lit le même état que les outils : l'équipe sans sa case, le lot de NORD gardé.
  const eff = C.etatEffectif(etatDe(s), C.idsDuProgramme(UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true })));
  assert.deepEqual(lotsDe(eff, 'ar'), ['NORD/@ARM', 'EST/@ARM+OUEST/@ARM']);
  assert.deepEqual(lotsDe(eff, 'bar'), ['NORD/@BAR', 'EST/@BAR+OUEST/@BAR']);
  // Sur une période : aucun jour.
  const p = JSON.parse(await periode(s));
  assert.ok(p.journees.every(j => !Object.keys(j.resultat.parClasse).some(id => id.startsWith('SUD/'))), 'aucune commande de SUD');
  assert.ok(p.journees.every(j => !j.resultat.lots.some(l => (l.classes || []).some(id => id.startsWith('SUD/')))), 'aucun lot de SUD');
});

test('une équipe qui n’a plus que des cases hors de la liste : plus rien à préparer, et le calcul le dit', () => {
  const s = deuxServices(), st = s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a => a.id === 'bar').lots = [['SUD/@BAR'], []];
  st.compagnies = st.compagnies.filter(c => c.nom !== 'SUD');
  const eff = C.etatEffectif(etatDe(s), C.idsDuProgramme(UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true })));
  assert.deepEqual(eff.ateliers.find(a => a.id === 'bar').lots, [[]], 'le lot de SUD s’en va ; la ligne encore vide, saisie en cours, reste');
  st.ateliers.find(a => a.id === 'bar').lots = [['SUD/@BAR']];
  const j = journee(s, F.volsCsv());
  assert.equal(j.ok, true, 'le calcul se fait');
  assert.deepEqual(j.anomalies.filter(a => a.atelier === 'bar').map(a => [a.code, a.message]), [['lots', 'Bar : ne fabrique rien pour l’instant.']]);
  // Sans case hors de la liste, l'état lui-même.
  const tous = deuxServices();
  const e = etatDe(tous);
  assert.equal(C.etatEffectif(e, C.idsDuProgramme(UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true }))).ateliers, e.ateliers);
});

test('(3) une compagnie qui n’a qu’une case « @ », sans vol : « En faire ma liste » la garde, et la période est la même', async () => {
  const s = deuxServices({ liste: false }), st = s.contenu['ory-ateliers-v1'];
  st.ateliers.find(a => a.id === 'bar').lots.push(['SOLO/@BAR']);
  // Une autre n'a que des minutes à son nom, dans un service par compagnie.
  st.categories.armement[0].minutes.MINUTE = 7;
  const vols = UI.parseFlights(CSV, { eta: true, spmlParCabine: true, date: true });
  const liste = C.listeDesVols(vols, etatDe(s));
  assert.deepEqual(liste.find(c => c.nom === 'SOLO'), { nom: 'SOLO', classes: [] }, 'la case « @ » d’une équipe');
  assert.deepEqual(liste.find(c => c.nom === 'MINUTE'), { nom: 'MINUTE', classes: [] }, 'des minutes à son nom');
  const avant = await periode(s);
  // Évolution 27 (a) : SOLO ne part aucun jour — sa case ne se calcule pas (avant : chaque jour, à 0 vol).
  assert.ok(JSON.parse(avant).journees.every(j => !j.resultat.parClasse['SOLO/@BAR']), 'sans départ, pas de case');
  assert.equal(await periode(avecEtat(s, A.valider({ ...etatDe(s), compagnies: liste }))), avant, 'avec la liste : la même période, octet pour octet');
});
