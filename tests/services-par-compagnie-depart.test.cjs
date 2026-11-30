/* Évolution 27 (a) — un service par compagnie ne travaille que pour une compagnie qui part (décision du 30/11). Le travail
 * se fait la veille du départ ; une compagnie sans départ dans la journée n'a de case « NOM/@… » dans aucun service par
 * compagnie ce jour-là : ni lot, ni travail. Un départ d'une commande fixe compte. Le lendemain, avec un départ, la case est
 * celle de d5d2883. Les empreintes attendues ont été calculées par tests/depart-par-compagnie-fictif.cjs sur d5d2883, avec
 * les mêmes unités et les mêmes vols. Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const AV = require('../avis.js');
const F = require('./plan-rejoue-fictif.cjs');
const H = require('./depart-par-compagnie-fictif.cjs');

const D5D2883 = {
  tousPartent: '0f26370b7a46c90ba4433e6a742d5325bf53a1c8c21d7ad4493f46e13ac7044b',
  deuxServices: '2a30daf7c010d180e8141724105e2611db9c79da71745fee58227c3d315ee99d',
  lendemain: '4189a5a78c695f5e8c2d61f9dd4849d9dc9efc6cfe3e4c2eb83184c3e2f71ac2',
  lendemainDeuxServices: '0246237be5fe401bf181eddbadece42b520a589c7a498150cbbe93869396c2f4'
};
/** Les cases « EST/@… » d'une journée : dans les commandes, dans les lots joués, dans les lots des équipes. */
const casesEst = r => ({
  classes: r.classes.filter(c => c.id.startsWith('EST/@')).map(c => c.id),
  parClasse: Object.keys(r.parClasse).filter(id => id.startsWith('EST/@')),
  lots: r.lots.filter(l => (l.classes || []).some(id => id.startsWith('EST/@'))).map(l => l.nom),
  equipes: r.ateliers.filter(a => (a.lots || []).some(l => [].concat(l.classes || l).some(id => String(id).startsWith('EST/@')))).map(a => a.id)
});
const aucune = { classes: [], parClasse: [], lots: [], equipes: [] };

test('une unité où chaque compagnie qui a une case part chaque jour : la période de d5d2883, octet pour octet', async () => {
  const e = await H.empreintes();
  assert.equal(e.tousPartent, D5D2883.tousPartent, 'l’armement');
  assert.equal(e.deuxServices, D5D2883.deuxServices, 'l’armement et un second service par compagnie');
});

test('une compagnie qui a une case « @ARM » et aucun départ un jour : pas de case ce jour-là, ni lot, ni travail ; le lendemain, celle de d5d2883', async () => {
  const { journees: [j1, j2] } = await H.periode(H.tousPartent(), H.sansDepart(2, 'EST', 0));
  assert.deepEqual(casesEst(j1), aucune, 'le premier jour, EST ne part pas');
  // L'équipe d'armement fait la case de OUEST, seule, dans le lot qu'elle partageait avec EST.
  const ar = j1.lots.filter(l => l.atelier === 'ar').map(l => l.nom);
  assert.deepEqual(ar, ['NORD/@ARM + SUD/@ARM', 'OUEST/@ARM']);
  const oue = j1.lots.find(l => l.atelier === 'ar' && l.nom === 'OUEST/@ARM'), vO = j1.parClasse['OUEST/@ARM'].vols;
  assert.equal(oue.hommeMinutes, 12 * vO, 'rien pour EST : 12 min par vol de OUEST');
  // Une information, rien à corriger.
  const avis = j1.anomalies.filter(a => (a.classes || []).includes('EST/@ARM'));
  assert.deepEqual(avis.map(a => [a.code, AV.niveauDuCode(a.code)]), [['commande-absente', 'information']]);
  // Le lendemain, EST part : sa case, ses minutes, son équipe, et toute la journée, comme à d5d2883.
  assert.deepEqual(casesEst(j2).parClasse, ['EST/@ARM']);
  assert.equal(j2.classes.find(c => c.id === 'EST/@ARM').minutes, 12);
  assert.equal(H.empreinte(j2), D5D2883.lendemain, 'le lendemain, champ par champ');
});

test('une équipe qui n’a rien à préparer, seulement parce que ses compagnies ne partent pas : pas un point à corriger', async () => {
  const s = H.tousPartent(), st = s.contenu['ory-ateliers-v1'], ar = st.ateliers.find(a => a.id === 'ar');
  st.ateliers.push({ ...H.clone(ar), id: 'ar2', nom: 'Armement EST', lots: [['EST/@ARM']] });
  ar.lots = [['NORD/@ARM', 'SUD/@ARM'], ['OUEST/@ARM']];
  const { journees: [j1, j2] } = await H.periode(s, H.sansDepart(2, 'EST', 0));
  const deAr2 = j1.anomalies.filter(a => a.atelier === 'ar2');
  assert.deepEqual(deAr2.map(a => a.code), ['commande-absente']);
  assert.ok(deAr2.every(a => AV.niveauDuCode(a.code) === 'information'), 'ni bloquant, ni à corriger');
  assert.ok(!j1.lots.some(l => l.atelier === 'ar2'), 'aucun lot');
  assert.ok(j2.lots.some(l => l.atelier === 'ar2' && l.nom === 'EST/@ARM'), 'le lendemain, elle arme EST');
});

test('deux services par compagnie (l’armement et un second, créé par le test) suivent la même règle', async () => {
  const { journees: [j1, j2] } = await H.periode(H.avecUnBar(H.tousPartent()), H.sansDepart(2, 'EST', 0));
  assert.deepEqual(casesEst(j1), aucune, 'ni « EST/@ARM », ni « EST/@BAR »');
  assert.ok(j1.lots.some(l => l.atelier === 'bar' && l.nom === 'OUEST/@BAR'), 'le Bar fait OUEST, seule');
  assert.deepEqual(casesEst(j2).parClasse.sort(), ['EST/@ARM', 'EST/@BAR']);
  assert.deepEqual(['EST/@ARM', 'EST/@BAR'].map(id => j2.classes.find(c => c.id === id).minutes), [12, 6]);
  assert.equal(H.empreinte(j2), D5D2883.lendemainDeuxServices, 'le lendemain, champ par champ');
});

test('une compagnie qui n’a qu’un départ fixe : sa case existe ; un jour sans départ fixe, elle n’en a pas', async () => {
  const s = H.tousPartent(), st = s.contenu['ory-ateliers-v1'];
  // Du lundi au vendredi, 80 en Économie à 11:30 ; une Affaires sans quantité, gardée chaque jour, sans départ.
  st.compagnies = [...st.compagnies, { nom: 'CANTINE', classes: ['BC', 'YC'], fixe: {
    YC: { quantite: 80, jours: [1, 2, 3, 4, 5], heure: '11:30' }, BC: { quantite: 0, jours: [1, 2, 3, 4, 5, 6, 7], heure: '12:00' } } }];
  const { journees } = await H.periode(s, F.volsDatesCsv(7, '2031-03-03'));
  const cases = journees.map(j => j.classes.find(c => c.id === 'CANTINE/@ARM'));
  assert.deepEqual(cases.map(c => (c ? c.vols.map(v => v.id) : null)), [...Array(5).fill(['CANTINE-FIXE']), null, null], 'du lundi au vendredi');
  assert.deepEqual([cases[0].minutes, cases[0].echeance], [12, P.minutes('11:30') - 45]);
  assert.ok(journees.every(j => j.parClasse['CANTINE/BC']), 'sa classe sans départ reste ajoutée, sans vol');
});

test('la page propose la case d’une compagnie qui ne part pas ce jour-là, sans la calculer (`toutes`)', () => {
  const vols = [{ id: 'NO1', cie: 'NORD', sens: 'DEP', std: 600, yc: 10 }];
  const categories = { armement: [{ id: 'ARM', nom: 'Armement', minutes: { '*': 12 } }] }, compagnies = () => ['NORD', 'EST'];
  assert.deepEqual(P.classesCategories(vols, categories, { compagnies }).map(c => c.id), ['NORD/@ARM'], 'le calcul');
  assert.deepEqual(P.classesCategories(vols, categories, { compagnies, toutes: true }).map(c => [c.id, c.vols.length, c.echeance]),
    [['NORD/@ARM', 1, 555], ['EST/@ARM', 0, 1440]], 'la page');
});

test('un robot à effectif calculé, dans un service par compagnie, dont aucune compagnie ne part : 0 personne, comme à d5d2883', () => {
  const vols = [{ id: 'NO1', cie: 'NORD', sens: 'DEP', std: P.minutes('12:00'), bc: 0, pc: 0, yc: 100, crew: 0 }];
  const robot = lots => ({ id: 'rb', nom: 'Robot', service: 'armement', type: 'robot', debut: '06:00', jour: 0, personnes: 2, personnesMin: 1, debit: 300,
    pauses: [], lots, regime: { actif: true, seuils: [], presence: 420 } });
  const jouer = lots => P.simuler({ vols, liaisons: [], bareme: {}, rendement: 1, parcours: [{ id: 'c', nom: 'Armement', noeuds: ['armement'], liens: [] }],
    parcoursCabine: { YC: 'c' }, categories: { armement: [{ id: 'ARM', nom: 'Armement', minutes: { '*': 12 } }] }, ateliers: [robot(lots)],
    effectifCalcule: ['armement'], servicesRobot: ['armement'] });
  // SUD ne part pas : sa case n'est pas dans la journée ; le robot suit toujours le barème de sa catégorie, sans travail.
  const seul = jouer([['SUD/@ARM']]);
  assert.deepEqual([seul.effectifs.rb && seul.effectifs.rb.personnes, seul.effectifs.rb && seul.effectifs.rb.hommeMinutes], [0, 0]);
  assert.deepEqual(seul.anomalies.map(a => a.code), ['commande-absente']);
  // NORD part : 12 min pour son vol, 1 personne.
  const deux = jouer([['SUD/@ARM'], ['NORD/@ARM']]);
  assert.deepEqual([deux.effectifs.rb.personnes, deux.effectifs.rb.hommeMinutes], [1, 12]);
});
