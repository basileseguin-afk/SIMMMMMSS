/* Retouche 42.1 (g) — la liste des compagnies se fait sur les réglages de l'unité, sans aucun vol (compagnies.js,
 * `listeDesReglages`). La page : tests/liste-reglages-browser.cjs.
 *   1. Chaque compagnie × classe qu'une équipe prépare, qui a un chemin ou un temps par vol à elle, ou qui est une classe
 *      ajoutée à la main ; chaque compagnie qui a une case ou des minutes dans un service par compagnie. Les classes
 *      retirées n'y entrent pas ; ni « * », ni une case « NOM/@… », ni une classe inconnue ne font une commande.
 *   2. Un programme importé y ajoute ses compagnies et leurs classes : la liste faite avant l'import et celle faite après
 *      ne diffèrent que par ce que seul le programme porte.
 *   3. Juste après le geste, avec un programme daté importé, la période rejouée par outils/simuler-periode.cjs est la
 *      même, octet pour octet.
 *   4. Les gestes de « Commandes » sur une unité sans liste partent de cette liste (compagnies-gestes.js).
 * Unité, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const A = require('../ateliers.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const H = require('./depart-par-compagnie-fictif.cjs');

const JOURS = 3, DEBUT = '2031-03-03';
const dates = () => Array.from({ length: JOURS }, (_, i) => new Date(Date.UTC(2031, 2, 3 + i)).toISOString().slice(0, 10));
/** Le programme daté fictif, plus une compagnie qui n'a que des retours (LOIN) et une que les réglages ne nomment pas
 *  (AUTRE, un départ en Économie chaque jour). */
const CSV = F.volsDatesCsv(JOURS, DEBUT) + dates().map(d => d + ',LO900,LOIN,PETIT,RET,,09:30,0,0,100,0,0\n'
  + d + ',AU100,AUTRE,PETIT,DEP,10:40,,0,0,90,2,0').join('\n') + '\n';
const VOLS = () => UI.parseFlights(CSV, { eta: true, spmlParCabine: true, date: true });

/**
 * L'unité fictive d'avant, sans liste, et des réglages de plus qui nomment des compagnies sans aucun vol : SOLO, qu'une
 * équipe prépare ; CHEMIN, qui a un chemin à elle ; TEMPS, qui a un temps par vol à elle ; ARMEE, qui n'a qu'une case de
 * l'armement ; MINUTES, qui n'a que des minutes dans l'armement. Une classe retirée (EST/SPML) a un chemin à elle : elle
 * n'entre pas. RETIREE n'est nommée que par une classe retirée.
 */
function unite() {
  const s = F.sauvegardeFictive({ liste: false }), st = s.contenu['ory-ateliers-v1'], b = s.contenu['ory-modele-v1'].bareme;
  st.ateliers.find(a => a.id === 'mo').lots.push(['SOLO/BC', 'RETIREE/YC']);
  st.ateliers.find(a => a.id === 'ar').lots.push(['ARMEE/@ARM']);
  st.categories.armement[0].minutes.MINUTES = 9;
  st.parcoursClasse = { 'CHEMIN/PC': st.parcours[0].id, 'EST/SPML': st.parcours[0].id };
  st.exclues = [...st.exclues, 'RETIREE/YC'];
  b.prepa['TEMPS/SPML'] = 10;
  return s;
}
const etatDe = s => A.valider(s.contenu['ory-ateliers-v1']);
const baremeDe = s => s.contenu['ory-modele-v1'].bareme;
const classesDe = (liste, nom) => (liste.find(c => c.nom === nom) || {}).classes;

test('la liste se fait sur les réglages : les équipes, les chemins, les temps par vol, les classes ajoutées, les services par compagnie', () => {
  const s = unite(), liste = C.listeDesReglages(etatDe(s), baremeDe(s), null);
  assert.deepEqual(liste.map(c => c.nom), ['ARMEE', 'CHEMIN', 'EST', 'MINUTES', 'NORD', 'OUEST', 'SOLO', 'SUD', 'TEMPS', 'ZEN']);
  assert.deepEqual(classesDe(liste, 'SOLO'), ['BC'], 'une équipe la prépare, aucun vol');
  assert.deepEqual(classesDe(liste, 'CHEMIN'), ['PC'], 'un chemin à elle');
  assert.deepEqual(classesDe(liste, 'TEMPS'), ['SPML'], 'un temps par vol à elle');
  assert.deepEqual(classesDe(liste, 'ZEN'), ['YC'], 'une classe ajoutée à la main');
  assert.deepEqual(classesDe(liste, 'ARMEE'), [], 'une case de l’armement : la compagnie, sans classe');
  assert.deepEqual(classesDe(liste, 'MINUTES'), [], 'des minutes dans l’armement : la compagnie, sans classe');
  assert.deepEqual(classesDe(liste, 'EST'), ['YC', 'CREW'], 'une classe retirée n’y entre pas, même avec un chemin à elle');
  assert.equal(classesDe(liste, 'RETIREE'), undefined, 'une compagnie nommée par une classe retirée seulement n’y est pas');
  // Les commandes que nomment les réglages, une par une.
  const ids = C.commandesDesReglages(etatDe(s), baremeDe(s));
  for (const x of ['SOLO/BC', 'CHEMIN/PC', 'TEMPS/SPML', 'ZEN/YC', 'NORD/BC', 'EST/CREW']) assert.ok(ids.has(x), x);
  for (const x of ['EST/SPML', 'RETIREE/YC', 'ARMEE/@ARM', '*/YC']) assert.equal(ids.has(x), false, x);
  // Ni « * », ni une classe inconnue, ni un nom vide : aucune commande.
  assert.deepEqual([...C.commandesDesReglages({ ateliers: [{ lots: [['*/YC', 'NORD/XX', '/YC', ' nord /yc']] }] }, { prepa: { '*/BC': 1, 'SUD/BC': 2 } })], ['NORD/YC', 'SUD/BC']);
  assert.deepEqual(C.listeDesReglages(null, null, null), [], 'aucun réglage : une liste vide');
  assert.deepEqual(C.listeDesReglages(etatDe(s), null, null).map(c => c.nom).includes('TEMPS'), false, 'sans barème, ses temps par vol n’y sont pas');
});

test('un programme importé y ajoute ses compagnies et ses classes : avant et après l’import, ne diffère que ce que seul le programme porte', () => {
  const s = unite(), e = etatDe(s), avant = C.listeDesReglages(e, baremeDe(s), null), vols = VOLS(), apres = C.listeDesReglages(e, baremeDe(s), vols);
  const progCies = C.compagniesDuProgramme(vols), progIds = C.idsDuProgramme(vols), X = new Set(e.exclues);
  assert.deepEqual(apres.map(c => c.nom), ['ARMEE', 'AUTRE', 'CHEMIN', 'EST', 'LOIN', 'MINUTES', 'NORD', 'OUEST', 'SOLO', 'SUD', 'TEMPS', 'ZEN']);
  for (const c of apres) {
    const a = avant.find(x => x.nom === c.nom);
    if (!a) { assert.ok(progCies.has(c.nom), c.nom + ' : une compagnie que seul le programme porte'); continue; }
    for (const cab of c.classes) if (!a.classes.includes(cab)) {
      const id = c.nom + '/' + cab;
      assert.ok(progIds.has(id) && !X.has(id), id + ' : une commande que seul le programme porte');
    }
    assert.deepEqual(a.classes.filter(cab => !c.classes.includes(cab)), [], c.nom + ' : rien ne s’en va');
  }
  assert.deepEqual(classesDe(apres, 'AUTRE'), ['YC', 'CREW']);
  assert.deepEqual(classesDe(apres, 'LOIN'), [], 'des retours seulement : la compagnie, sans classe');
  assert.deepEqual(classesDe(apres, 'EST'), ['YC', 'CREW'], 'la classe retirée reste dehors');
  // Juste après le geste, l'état que le calcul lit est l'état lui-même, et le programme préparé est le programme.
  const etat = { ...e, compagnies: apres };
  assert.equal(C.etatEffectif(etat, progIds), etat);
  assert.equal(C.preparerVols(vols, etat, null), vols);
});

test('avec un programme daté importé, la période rejouée est la même avant et après le geste, octet pour octet', async () => {
  const s = unite(), apres = JSON.parse(JSON.stringify(s));
  apres.contenu['ory-ateliers-v1'].compagnies = C.listeDesReglages(etatDe(s), baremeDe(s), VOLS());
  const p0 = await H.periode(s, CSV), p1 = await H.periode(apres, CSV);
  assert.ok(p0.journees.length === JOURS && p0.texte.length > 1000);
  assert.equal(p1.texte, p0.texte);
});

test('les gestes de « Commandes » sur une unité sans liste partent de la liste faite sur ses réglages', () => {
  const s = unite(), e = etatDe(s);
  // Le geste reçoit le programme importé, ou rien (jamais le programme d'exemple) : sans programme, les réglages seuls.
  const sansVol = G.ajouterALaListe(e, null, { nom: 'neuve', cabines: ['YC'] });
  assert.deepEqual(sansVol.compagnies.map(c => c.nom), ['ARMEE', 'CHEMIN', 'EST', 'MINUTES', 'NORD', 'OUEST', 'SOLO', 'SUD', 'ZEN', 'NEUVE'],
    'sans le barème, TEMPS n’y est pas ; la nouvelle compagnie à la suite');
  assert.deepEqual(sansVol.compagnies.at(-1), { nom: 'NEUVE', classes: ['YC'] });
  const avecVols = G.retirerDeLaListe(e, VOLS(), 'AUTRE');
  assert.equal(avecVols.compagnies.some(c => c.nom === 'AUTRE'), false);
  assert.ok(avecVols.compagnies.some(c => c.nom === 'LOIN'), 'le programme importé y entre');
  // La page passe l'état avec sa liste déjà faite, temps par vol compris : le geste la garde.
  const faite = { ...e, compagnies: C.listeDesReglages(e, baremeDe(s), null) };
  assert.ok(G.classe(faite, null, 'TEMPS', 'YC', true).compagnies.find(c => c.nom === 'TEMPS').classes.includes('YC'));
});
