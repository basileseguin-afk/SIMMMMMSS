/* Évolution 30 (c) — la sauvegarde porte les vols (vols-enregistres.js, les outils).
 *   - le texte du fichier : sans vols, celui d'avant à l'octet près ; avec des vols, leur entrée s'ajoute, la dernière,
 *     une ligne par vol ou par livraison, avec le jour affiché ; il se relit tel quel ;
 *   - les vols d'une sauvegarde : un programme, un export de l'ERP relu aux règles d'import de la sauvegarde, les vols
 *     d'exemple de l'unité ; une entrée fausse est refusée en disant quoi corriger ;
 *   - les outils : sans fichier de vols, ils prennent ceux de la sauvegarde, et rendent ce qu'ils rendent avec la
 *     sauvegarde et le fichier des mêmes vols ; avec un fichier, c'est lui qui compte ; sans l'un ni l'autre, ils le
 *     disent et s'arrêtent.
 * Unité, vols, compagnies, livraisons et prix fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const V = require('../vols-enregistres.js');
const W = require('../moteur/import-flights.js');
const UI = require('../ui-model.js');
const D = require('../vols-demo.js');
const X = require('./export-fictif.cjs');
const REF = require('./non-regression.attendu.json');
const { fichiersDeLOutil } = require('../outils/simuler-journee.cjs');

const S = REF.scenarios.find(s => s.nom === 'unite-vol');
const COLONNES = { eta: true, spmlParCabine: true, date: true };
const hh = t => (t == null ? '' : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
const ligne = (d, v) => [d, v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? hh(v.std) : '', v.sens === 'RET' ? hh(v.sta) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',');
const TETE = 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n';
/** Un programme fictif de 3 jours : les vols de l'unité fictive, sans NO101 le deuxième jour. */
const JOURS = ['2031-03-03', '2031-03-04', '2031-03-05'];
const csvDe = jours => TETE + jours.flatMap(d => S.args.vols.filter(v => !(d === JOURS[1] && v.id === 'NO101')).map(v => ligne(d, v))).join('\n') + '\n';
const CSV = csvDe(JOURS);
const LE = '2031-03-12T09:40:00.000Z';
/** La sauvegarde de l'unité fictive, telle que la page l'exporte : son contenu en dernier. */
const sauvegarde = (contenu = S.sauvegarde.contenu) => ({ schema: 'ory-sauvegarde', version: 1, date: '2031-03-12T10:00:00.000Z', contenu: JSON.parse(JSON.stringify(contenu)) });
const programme = (csv = CSV, fichier = 'vols-dates.csv') => V.duProgramme(UI.parseFlights(csv, COLONNES), { fichier, importeLe: LE });
/** La même sauvegarde, avec les vols : le fichier que la page écrit, relu. */
const avecVols = (entree, jour, contenu) => JSON.parse(V.texteDeLaSauvegarde(sauvegarde(contenu), entree, jour));

test('le texte du fichier : sans vols, celui d’avant à l’octet près', () => {
  const s = sauvegarde();
  assert.equal(V.texteDeLaSauvegarde(s, null), JSON.stringify(s, null, 2));
  assert.equal(V.texteDeLaSauvegarde(s), JSON.stringify(s, null, 2));
});

test('le texte du fichier : avec des vols, leur entrée s’ajoute, la dernière, une ligne par vol', () => {
  const s = sauvegarde(), e = programme(), texte = V.texteDeLaSauvegarde(s, e, JOURS[1]), relu = JSON.parse(texte);
  assert.deepEqual(Object.keys(relu), ['schema', 'version', 'date', 'contenu']);
  assert.deepEqual(Object.keys(relu.contenu), [...Object.keys(s.contenu), V.CLE], 'les parties d’avant, puis les vols');
  const { [V.CLE]: vols, ...reste } = relu.contenu;
  assert.deepEqual(reste, s.contenu, 'les autres parties ne changent pas');
  assert.deepEqual(vols, V.valider({ ...e, jour: JOURS[1] }), 'l’entrée, avec le jour affiché');
  assert.deepEqual(Object.keys(vols), ['schema', 'version', 'source', 'fichier', 'importeLe', 'jour', 'vols']);
  // Ce qui précède l'entrée est le fichier d'avant, à sa fin près ; l'entrée tient une ligne par vol.
  const avant = JSON.stringify(s, null, 2);
  assert.ok(texte.startsWith(avant.slice(0, avant.length - '\n  }\n}'.length) + ',\n    "ory-vols-v1": {\n'), 'le début du fichier est celui d’avant');
  assert.ok(texte.endsWith('\n      ]\n    }\n  }\n}'));
  const lignes = texte.slice(texte.indexOf('"ory-vols-v1"')).split('\n');
  assert.equal(lignes.filter(l => /^ {8}\[/.test(l)).length, e.vols.length, 'une ligne par vol');
  assert.ok(lignes.length < e.vols.length + 15, 'et pas une ligne par valeur : ' + lignes.length + ' lignes');
  // Sans jour affiché, l'entrée n'en porte pas ; réécrit depuis ce qu'on relit, le fichier est le même.
  assert.equal('jour' in JSON.parse(V.texteDeLaSauvegarde(s, e)).contenu[V.CLE], false);
  const { jour, ...entree } = vols;
  assert.equal(V.texteDeLaSauvegarde({ ...relu, contenu: reste }, entree, jour), texte, 'restauré puis réexporté : le même fichier');
  // Une sauvegarde sans autre partie : les vols seuls.
  assert.deepEqual(Object.keys(JSON.parse(V.texteDeLaSauvegarde(sauvegarde({}), e)).contenu), [V.CLE]);
});

test('le texte du fichier : un export de l’ERP garde une ligne par livraison, sans aucun champ de prix', () => {
  const e = V.deLExport(X.lignes({ mois: 1 }), { fichier: 'export-fictif.csv', importeLe: LE }), texte = V.texteDeLaSauvegarde(sauvegarde(), e, '2031-03-02');
  assert.deepEqual(JSON.parse(texte).contenu[V.CLE], V.valider({ ...e, jour: '2031-03-02' }));
  const dedans = texte.slice(texte.indexOf('"ory-vols-v1"'));
  assert.equal(dedans.split('\n').filter(l => /^ {8}\[/.test(l)).length, e.livraisons.length, 'une ligne par livraison');
  assert.doesNotMatch(dedans, X.INTERDITS, 'ni prix, ni montant, ni remarque');
  assert.ok(dedans.length < 400 * 1024, 'vingt mille lignes d’export : ' + dedans.length + ' caractères dans le fichier');
});

test('les vols d’une sauvegarde : un programme, son jour ; sans entrée, rien', () => {
  assert.equal(V.deLaSauvegarde(sauvegarde()), null, 'une sauvegarde d’avant ne porte pas de vols');
  const lus = V.deLaSauvegarde(avecVols(programme(), JOURS[2]));
  assert.deepEqual([lus.jour, lus.entree.fichier, 'jour' in lus.entree], [JOURS[2], 'vols-dates.csv', false]);
  assert.deepEqual(lus.vols, UI.parseFlights(CSV, COLONNES), 'les vols du fichier importé, champ par champ');
  assert.equal(V.deLaSauvegarde(avecVols(programme())).jour, null);
});

test('les vols d’une sauvegarde : un export de l’ERP se relit aux règles d’import de la sauvegarde', () => {
  const lignes = X.lignes({ mois: 1, parMois: 3000 }), e = V.deLExport(lignes, { fichier: 'export-fictif.csv', importeLe: LE });
  const codes = { NRD: 'NORD', SDX: 'SUD', ESQ: 'EST', OUX: 'OUEST' };
  const regles = { ...W.reglesCompletes(), compagnies: codes };
  const directs = r => UI.parseFlights(W.versCsv(W.convertir(lignes, r, { fichier: 'export-fictif.csv' }).vols), COLONNES);
  // Sans règles dans la sauvegarde : les règles par défaut.
  assert.deepEqual(V.deLaSauvegarde(avecVols(e)).vols, directs(W.reglesCompletes()));
  // Avec les règles de la sauvegarde : ses codes de compagnie.
  const contenu = { ...S.sauvegarde.contenu, [W.CLE_STOCKAGE]: W.enveloppe(regles) };
  const lus = V.deLaSauvegarde(avecVols(e, null, contenu)).vols;
  assert.deepEqual(lus, directs(regles));
  assert.ok(lus.length > 0 && lus.every(v => Object.values(codes).includes(v.cie)), 'les compagnies de la règle');
});

test('les vols d’une sauvegarde : les vols d’exemple sont ceux de l’unité, avec ses vols d’essai', () => {
  const etat = S.sauvegarde.contenu['ory-ateliers-v1'], lus = V.deLaSauvegarde(avecVols(V.dExemple({ importeLe: LE })));
  assert.deepEqual(lus.vols, V.exemplePour(etat));
  assert.deepEqual(lus.vols.filter(v => !v.essai), D.VOLS, 'les vols d’exemple, puis les vols d’essai');
  assert.deepEqual(V.exemplePour(null), D.VOLS, 'sans unité : les seuls vols d’exemple');
  // Une compagnie de la liste sans départ reçoit des vols d'essai ; une compagnie « Fixe, sans vol » n'en reçoit pas.
  const avecListe = V.exemplePour({ ...etat, compagnies: [{ nom: 'ZEN', classes: ['YC'] }, { nom: 'CANTINE', classes: ['YC'], fixe: { YC: { quantite: 80 } } }] });
  assert.ok(avecListe.some(v => v.essai && v.cie === 'ZEN'));
  assert.equal(avecListe.some(v => v.cie === 'CANTINE'), false);
});

test('une entrée fausse dans la sauvegarde : refusée, en disant quoi corriger', () => {
  const bonne = avecVols(programme(), JOURS[0]);
  const fausse = change => { const s = JSON.parse(JSON.stringify(bonne)); change(s.contenu[V.CLE]); return () => V.deLaSauvegarde(s); };
  assert.throws(fausse(e => { e.vols[1][5] = 'midi'; }), /^Error: vols enregistrés : vol 2 : heure de départ invalide\.$/);
  assert.throws(fausse(e => { e.jour = 'demain'; }), /vols enregistrés : le jour affiché est invalide \(AAAA-MM-JJ attendu\)\./);
  assert.throws(fausse(e => { e.prix = 12; }), /vols enregistrés : champ inconnu « prix »\./);
  assert.throws(fausse(e => { e.version = 2; }), /vols enregistrés : version 2 inconnue \(1 attendue\)\./);
  assert.throws(() => V.deLaSauvegarde({ ...bonne, contenu: { ...bonne.contenu, [V.CLE]: 'des vols' } }), /vols enregistrés : ce n’est pas un programme de vols enregistré/);
});

/* ---- les outils ------------------------------------------------------------------------------------------------- */
let dossier;
test.before(() => {
  dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-vols-sauvegarde-'));
  const ecrire = (nom, texte) => fs.writeFileSync(path.join(dossier, nom), texte);
  ecrire('sauvegarde.json', JSON.stringify(sauvegarde(), null, 2));
  ecrire('avec-vols.json', V.texteDeLaSauvegarde(sauvegarde(), programme(), JOURS[1]));
  ecrire('sans-jour.json', V.texteDeLaSauvegarde(sauvegarde(), programme()));
  ecrire('vols-dates.csv', CSV);
  ecrire('autres-vols.csv', csvDe(JOURS.slice(0, 2)));
  ecrire('jour.csv', csvDe([JOURS[1]]));
  ecrire('options.json', JSON.stringify(S.options));
  const fausse = avecVols(programme()); fausse.contenu[V.CLE].vols[0][1] = '';
  ecrire('fausse.json', JSON.stringify(fausse));
});
test.after(() => fs.rmSync(dossier, { recursive: true, force: true }));
const f = nom => path.join(dossier, nom);
const lancer = (outil, ...args) => spawnSync(process.execPath, [path.join(__dirname, '..', 'outils', outil), ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
/** La sortie d'un outil, relue, sans le nom du fichier de sauvegarde (les deux appels n'ont pas le même). */
const sortie = (r, cle) => { assert.equal(r.status, 0, r.stderr); const o = JSON.parse(r.stdout); delete o[cle].sauvegarde; return o; };

test('les fichiers d’un outil : la sauvegarde, puis les vols et les options, tous deux facultatifs', () => {
  assert.deepEqual(fichiersDeLOutil(['s.json']), { sauvegarde: 's.json', vols: null, options: null });
  assert.deepEqual(fichiersDeLOutil(['s.json', 'o.json']), { sauvegarde: 's.json', vols: null, options: 'o.json' });
  assert.deepEqual(fichiersDeLOutil(['s.json', 'v.csv']), { sauvegarde: 's.json', vols: 'v.csv', options: null });
  assert.deepEqual(fichiersDeLOutil(['s.json', 'v.xlsx', 'o.json']), { sauvegarde: 's.json', vols: 'v.xlsx', options: 'o.json' });
});

test('simuler-periode : avec la seule sauvegarde, le résultat qu’il rend avec la sauvegarde et le fichier des mêmes vols', () => {
  const avecFichier = sortie(lancer('simuler-periode.cjs', f('sauvegarde.json'), f('vols-dates.csv'), f('options.json')), 'periode');
  const seule = lancer('simuler-periode.cjs', f('avec-vols.json'), f('options.json'));
  assert.deepEqual(sortie(seule, 'periode'), avecFichier, 'la période, le bilan et chaque journée, champ par champ');
  assert.equal(avecFichier.periode.vols, 'vols-dates.csv');
  assert.match(seule.stderr, /Période jouée : 3 journées de vols, du 03\/03\/2031 au 05\/03\/2031/);
  // Sans options non plus : la sauvegarde seule.
  assert.deepEqual(sortie(lancer('simuler-periode.cjs', f('avec-vols.json'), '--sans-detail'), 'periode'),
    sortie(lancer('simuler-periode.cjs', f('sauvegarde.json'), f('vols-dates.csv'), '--sans-detail'), 'periode'));
  // Avec un fichier de vols, c'est lui qui compte : les vols de la sauvegarde ne jouent pas.
  const autres = sortie(lancer('simuler-periode.cjs', f('avec-vols.json'), f('autres-vols.csv'), f('options.json'), '--sans-detail'), 'periode');
  assert.deepEqual(autres, sortie(lancer('simuler-periode.cjs', f('sauvegarde.json'), f('autres-vols.csv'), f('options.json'), '--sans-detail'), 'periode'));
  assert.deepEqual([autres.periode.vols, autres.periode.jours], ['autres-vols.csv', 2]);
});

test('simuler-journee : avec la seule sauvegarde, la journée du jour affiché qu’elle garde', () => {
  const duJour = sortie(lancer('simuler-journee.cjs', f('sauvegarde.json'), f('jour.csv'), f('options.json')), 'journee');
  const seule = sortie(lancer('simuler-journee.cjs', f('avec-vols.json'), f('options.json')), 'journee');
  assert.deepEqual([seule.journee.vols, seule.journee.date, duJour.journee.vols], ['vols-dates.csv', JOURS[1], 'jour.csv']);
  seule.journee.vols = duJour.journee.vols;
  assert.deepEqual(seule, duJour, 'la journée du jour gardé, champ par champ');
  // Un programme de plusieurs jours, sans jour gardé : une période, l'outil le dit.
  const r = lancer('simuler-journee.cjs', f('sans-jour.json'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Journée non jouée : vols : programme daté sur 3 jours/);
});

test('les outils, sans fichier de vols ni vols dans la sauvegarde : ils le disent et s’arrêtent', () => {
  for (const [outil, debut] of [['simuler-periode.cjs', 'Période non jouée'], ['simuler-journee.cjs', 'Journée non jouée']]) {
    for (const args of [[f('sauvegarde.json')], [f('sauvegarde.json'), f('options.json')]]) {
      const r = lancer(outil, ...args);
      assert.equal(r.status, 1, outil);
      assert.equal(r.stdout, '', outil + ' ne rend rien');
      assert.match(r.stderr, new RegExp('^' + debut + ' : vols : la sauvegarde ne porte pas de vols, et aucun fichier de vols n’est donné\\.'), outil);
    }
    assert.match(lancer(outil).stderr, /^Usage/, outil + ' : sans sauvegarde, l’usage');
    // Une entrée fausse : refusée, en disant quoi corriger.
    const faux = lancer(outil, f('fausse.json'));
    assert.equal(faux.status, 1);
    assert.match(faux.stderr, /non jouée : sauvegarde, vols enregistrés : vol 1 : /, outil);
  }
});
