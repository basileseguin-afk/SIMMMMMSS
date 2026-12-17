/* Évolution 30 (a) — les vols importés s'enregistrent (vols-enregistres.js). L'entrée garde le programme avant le
 * rattachement : un programme au modèle garde ses lignes, un export de l'ERP une fiche par livraison, sans aucune autre
 * colonne du fichier. Relue, elle rend le programme que l'import donnait, à l'octet près ; les règles d'import valent à
 * la lecture. Vols, compagnies, livraisons et prix fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../vols-enregistres.js');
const W = require('../moteur/import-flights.js');
const UI = require('../ui-model.js');
const X = require('./export-fictif.cjs');

const COLONNES = { eta: true, spmlParCabine: true, date: true };
const LE = '2031-03-12T08:40:00.000Z';
/** Le programme que l'import d'un export donnait avant l'évolution 30 : la conversion, puis la lecture du CSV daté. */
const direct = (lignes, regles) => { const r = W.convertir(lignes, regles, { fichier: 'export-fictif.csv' }); return r.vols.length ? UI.parseFlights(W.versCsv(r.vols), COLONNES) : []; };
const identique = (a, b, quoi) => assert.equal(JSON.stringify(a), JSON.stringify(b), quoi);
/** Un stockage de navigateur, en mémoire ; `plein` : il refuse d'écrire. */
function stockage(plein) {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (plein) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, m };
}

const MODELE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n'
  + 'NR101,NORD,A320,DEP,07:30,,8,0,120,6,3\nSU200,SUD,,DEP,12:00,,0,12,90,4,0\nNR900,NORD,A320,RET,,06:10,8,0,120,6,0\n';
const DATE = 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,heure_eta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML,nb_SPML_BC,nb_SPML_YC\n'
  + '2031-03-03,NR101,NORD,A320,DEP,07:30,,05:10,8,0,120,6,,1,2\n2031-03-03,SU200,SUD,A321,DEP,00:20,,23:40,0,12,90,4,0,,\n'
  + '2031-03-04,NR101,NORD,A320,DEP,07:30,,,8,0,110,6,3,0,3\n2031-03-04,NR900,NORD,A320,RET,,06:10,,8,0,120,6,0,,\n';

test('un programme au modèle garde ses lignes : relu, il rend les mêmes vols, champ par champ et dans le même ordre', () => {
  for (const [nom, texte] of [['modele.csv', MODELE], ['dates.csv', DATE]]) {
    const vols = UI.parseFlights(texte, COLONNES), e = V.duProgramme(vols, { fichier: nom, importeLe: LE });
    assert.deepEqual([e.schema, e.version, e.source, e.fichier, e.importeLe], ['ory-vols', 1, 'programme', nom, LE]);
    assert.equal(e.vols.length, vols.length, 'une ligne par vol');
    identique(V.programme(e), vols, nom);
    // Écrite puis relue (le navigateur, un fichier) : la même entrée, les mêmes vols.
    const relue = V.valider(JSON.parse(JSON.stringify(e)));
    assert.deepEqual(relue, e);
    identique(V.programme(relue), vols, nom + ', relue');
  }
  // L'arrivée estimée de la veille (négative), les repas spéciaux d'une classe sur deux : gardés tels quels.
  const d = V.programme(V.duProgramme(UI.parseFlights(DATE, COLONNES), { fichier: 'dates.csv', importeLe: LE }));
  assert.equal(d[1].eta, -20);
  assert.deepEqual(d[0].spmlParCabine, { BC: 1, YC: 2 });
  assert.equal('spmlParCabine' in d[1], false);
});

/** Un petit export, avec ce que l'import sait lire de travers : des lignes qui se contredisent, des cases vides, une
 *  date et une heure d'Excel, une réserve, une ligne de production, un vol deux fois le même jour, un vol annulé. */
const L = (date, liv, vol, icao, etd, statut, type, qte) => [date, liv, vol, icao, etd, statut, type, qte, 'Plateau', '12.77', '456.33', 'remarque fictive'];
const PETIT = [X.TETE,
  L('02/03/2031', 'L1', 'NR 101', 'NRD', '08:15', 'Delivered', 'ECONOMY', 20), L('02/03/2031', 'L1', 'NR 101', 'NRD', '07:40', 'Delivered', 'economy', 21),
  L('', 'L1', 'NR 102', 'NRD', '', 'Delivered', 'BUSINESS', ''), L('02/03/2031', 'L1', 'NR 101', 'NRD', '09:00', 'Delivered', 'BUSINESS', 4),
  L('', 'L2', 'SU 200', 'SDX', '12:00', 'Delivered', 'ECONOMY', 90), L('02/03/2031', 'L2', 'SU 200', 'SDX', '12:00', 'Delivered', 'CREW', 4),
  L(47909, 'L3', 'SU 200', 'SDX', 0.75, 'Delivered', 'PREMIUM', 12), L('02/03/2031', 'L4', 'NR 300', 'NRD', '10:00', 'Cancelled', 'ECONOMY', 50),
  L('02/03/2031', 'L5', 'RESERVE NR', 'NRD', '', 'Delivered', 'ECONOMY', 5), L('02/03/2031', 'L6', 'PROD QUOTIDIENNE', 'ESQ', '', 'Delivered', 'ARTICLE DU JOUR', 40),
  L('02/03/2031', 'L7', 'ES 500 CREW', 'ESQ', '06:00', 'Delivered', 'PNC', 5), L('02/03/2031', 'L8', 'OU 700', 'OUX', '15:30', 'Delivered', 'INCONNU', 9),
  L('03/03/2031', 12345, 'OU 700', 'OUX', '15:30:59', 'Delivered', ' eco   spml ', 2), L('03/03/2031', 12345, 'OU 700', 'OUX', '15:30', 'Delivered', 'ECONOMY', 70)];
const REGLES = [undefined,
  { compagnies: { NRD: 'NORD', SDX: 'SUD' } },
  { icaoExclus: ['OUX'], statutsExclus: [] },
  { compagnies: { ESQ: 'EST' }, flightNoExclus: ['NR 300'], fictifs: [{ flightNo: 'PROD QUOTIDIENNE', compagnie: 'EST', volId: 'EST-JOUR', heure: '11:00', types: ['ARTICLE DU JOUR'] }] },
  { types: { ECONOMY: 'YC', BUSINESS: 'ignoré', INCONNU: 'PC', 'ECO SPML': 'SPML YC', PNC: 'CREW', CREW: 'CREW', PREMIUM: 'PC' }, motReserve: 'RESERVE' }];

test('un export de l’ERP garde une fiche par livraison : relu, il rend le programme que l’import donnait, à l’octet près, quelles que soient les règles', () => {
  const e = V.deLExport(PETIT, { fichier: 'export-fictif.csv', importeLe: LE });
  assert.equal(e.source, 'export');
  assert.equal(e.livraisons.length, 9, 'neuf livraisons, une fiche chacune');
  assert.equal(e.lignes, PETIT.length - 1, 'le nombre de lignes du fichier est gardé');
  for (const regles of REGLES) identique(V.programme(e, { regles }), direct(PETIT, regles), JSON.stringify(regles || 'défauts'));
  // La fiche : la date, le vol, le code et le statut de la première ligne ; la plus tôt des heures ; la première quantité écrite par type.
  const l1 = e.livraisons[0];
  assert.deepEqual([l1[0], e.jours[l1[1]], l1[2], e.icaos[l1[3]], l1[4], e.statuts[l1[5]]], ['L1', '2031-03-02', 'NR 101', 'NRD', 7 * 60 + 40, 'Delivered']);
  assert.deepEqual(l1.slice(6).map((v, i) => (i % 2 ? v : e.types[v])), ['ECONOMY', 20, 'BUSINESS', 4]);
  // Une date et une heure d'Excel : le jour et les minutes.
  assert.deepEqual([e.jours[e.livraisons[2][1]], e.livraisons[2][4]], ['2031-03-02', 18 * 60]);
  // Écrite puis relue : la même entrée, le même programme.
  const relue = V.valider(JSON.parse(JSON.stringify(e)));
  assert.deepEqual(relue, e);
  identique(V.programme(relue, { regles: REGLES[1] }), direct(PETIT, REGLES[1]));
});

test('une règle changée après l’import vaut à la lecture, sans réimporter', () => {
  const e = V.deLExport(PETIT, { fichier: 'export-fictif.csv', importeLe: LE });
  const avant = V.programme(e, { regles: {} }), apres = V.programme(e, { regles: { compagnies: { NRD: 'NORD' } } });
  assert.ok(avant.some(v => v.cie === 'NRD') && !avant.some(v => v.cie === 'NORD'));
  assert.ok(apres.some(v => v.cie === 'NORD') && !apres.some(v => v.cie === 'NRD'), 'le code suit la règle écrite après l’import');
  // Des règles qui écartent tout : aucun vol, sans erreur.
  assert.deepEqual(V.programme(e, { regles: { icaoExclus: ['NRD', 'SDX', 'ESQ', 'OUX'] } }), []);
});

test('un export de vingt mille lignes : une entrée de moins de 400 Ko, sans aucun champ de prix, qui rend le même programme', () => {
  const lignes = X.lignes(), e = V.deLExport(lignes, { fichier: 'export-fictif-mois.csv', importeLe: LE });
  assert.equal(lignes.length - 1, 20000, 'vingt mille lignes');
  assert.equal(e.lignes, 20000);
  const parLivraison = 20000 / e.livraisons.length;
  assert.ok(parLivraison >= 20 && parLivraison <= 30, 'un vol revient sur vingt à trente lignes : ' + parLivraison.toFixed(1));
  const ecrite = JSON.stringify(e);
  assert.ok(V.taille(e) === ecrite.length && ecrite.length < 400000, 'moins de 400 Ko : ' + ecrite.length);
  assert.ok(!X.INTERDITS.test(ecrite), 'ni article, ni prix, ni montant, ni remarque dans l’entrée');
  for (const regles of [undefined, { compagnies: { NRD: 'NORD', SDX: 'SUD', ESQ: 'EST', OUX: 'OUEST' } }]) identique(V.programme(e, { regles }), direct(lignes, regles));
  assert.ok(V.programme(e).length > 600, 'plusieurs centaines de vols');
});

test('la marque des prix ne prend pas les millisecondes de l’import, et trouve encore chaque prix, chaque montant (évolution 48 a)', () => {
  // La marque d'avant trouvait « 3.77 » dans « …:23.774Z » : 20 instants sur 1 000, ceux de 330 à 339 et de 770 à 779 ms.
  const AVANT = /unit price|amount|remark|article|remarque|\d\.77|\d\.33/i;
  const lignes = X.lignes({ parMois: 60 }), entree = ms => V.deLExport(lignes, { fichier: 'export-fictif.csv', importeLe: '2031-03-17T10:12:23.' + String(ms).padStart(3, '0') + 'Z' });
  const trouves = marque => Array.from({ length: 1000 }, (_, ms) => ms).filter(ms => marque.test(JSON.stringify(entree(ms))));
  assert.deepEqual(trouves(AVANT), [...Array(10).keys()].map(k => 330 + k).concat([...Array(10).keys()].map(k => 770 + k)), 'la marque d’avant : 2 instants sur 100');
  assert.deepEqual(trouves(X.INTERDITS), [], 'la marque corrigée : aucun des 1 000 instants');
  // Elle garde ce qu'elle gardait : chaque prix et chaque montant de l'export, en nombre ou en texte, où qu'il entre.
  const e = entree(774), prix = new Set(X.lignes().slice(1).flatMap(r => [r[9], r[10]]));
  assert.ok(prix.size > 1000, 'les prix et les montants de vingt mille lignes : ' + prix.size);
  const rates = [];
  for (const p of prix) {
    for (const ecrite of [JSON.stringify({ ...e, prix: +p }), JSON.stringify({ ...e, livraisons: [{ ...e.livraisons[0], montant: p }].concat(e.livraisons.slice(1)) }),
      JSON.stringify({ ...e, notes: [p] }), JSON.stringify(e).replace('"lignes":60', '"lignes":60,"p":' + p)]) if (!X.INTERDITS.test(ecrite)) rates.push(p);
  }
  assert.deepEqual(rates, [], 'un prix fictif dans l’entrée est trouvé');
  for (const nom of X.TETE.slice(8)) assert.match(JSON.stringify({ ...e, [nom]: 1 }), X.INTERDITS, 'la colonne « ' + nom + ' »');
});

test('trois mois, douze mois : l’entrée grandit avec les livraisons, pas avec les lignes', () => {
  const un = V.taille(V.deLExport(X.lignes(), { fichier: 'm.csv', importeLe: LE }));
  const trois = V.taille(V.deLExport(X.lignes({ mois: 3 }), { fichier: 'm.csv', importeLe: LE }));
  const douze = V.taille(V.deLExport(X.lignes({ mois: 12 }), { fichier: 'm.csv', importeLe: LE }));
  assert.ok(trois < 3.2 * un && douze < 12.5 * un, [un, trois, douze].join(', '));
  assert.ok(douze < 1500000, 'douze mois tiennent bien en dessous de ce qu’un navigateur accepte : ' + douze);
});

test('les vols d’exemple : l’entrée n’en porte que la marque', () => {
  const e = V.dExemple({ importeLe: LE }), demo = [{ id: 'X' }];
  assert.deepEqual(e, { schema: 'ory-vols', version: 1, source: 'exemple', importeLe: LE });
  assert.equal(V.programme(e, { exemple: demo }), demo);
});

test('une entrée fausse est refusée, en disant quoi', () => {
  const p = V.duProgramme(UI.parseFlights(DATE, COLONNES), { fichier: 'dates.csv', importeLe: LE });
  const x = V.deLExport(PETIT, { fichier: 'export-fictif.csv', importeLe: LE });
  const faux = (entree, change, motif) => { const c = JSON.parse(JSON.stringify(entree)); change(c); assert.throws(() => V.valider(c), motif); };
  assert.throws(() => V.valider(null), /vols enregistrés : ce n’est pas un programme de vols enregistré/);
  faux(p, c => { c.schema = 'autre'; }, /ce n’est pas un programme de vols enregistré/);
  faux(p, c => { c.version = 2; }, /version 2 inconnue/);
  faux(p, c => { c.source = 'ailleurs'; }, /source inconnue « ailleurs »/);
  faux(p, c => { c.prix = 12; }, /champ inconnu « prix »/);
  faux(p, c => { c.fichier = ''; }, /le nom du fichier manque/);
  faux(p, c => { c.importeLe = 'hier'; }, /la date de l’import est illisible/);
  faux(p, c => { c.jour = '2031-02-30'; }, /le jour affiché est invalide/);
  faux(p, c => { c.vols[1][5] = 1440; }, /vol 2 : heure de départ invalide/);
  faux(p, c => { c.vols[0][3] = 'ALLER'; }, /vol 1 : sens attendu : DEP ou RET/);
  faux(p, c => { c.vols[0][9] = -1; }, /vol 1 : quantités/);
  faux(p, c => { c.vols[2][0] = null; }, /vol 3 : un programme daté donne une date à chaque vol/);
  faux(p, c => { c.vols[0][0] = '2031-13-01'; }, /vol 1 : date invalide/);
  faux(p, c => { c.vols[2] = c.vols[0].slice(); }, /vol 3 : « NR101 » en double/);
  faux(p, c => { c.vols[0].push(1, 2, 3, 4, 5); }, /vol 1 : une ligne de 12 à 16 valeurs/);
  faux(x, c => { c.livraisons[1][0] = 'L1'; }, /livraison 2 : numéro « L1 » en double/);
  faux(x, c => { c.livraisons[0][1] = 99; }, /livraison 1 : jour inconnu/);
  faux(x, c => { c.livraisons[0][3] = -1; }, /livraison 1 : code de compagnie inconnu/);
  faux(x, c => { c.livraisons[0][4] = 2000; }, /livraison 1 : heure de départ invalide/);
  faux(x, c => { c.livraisons[0][7] = 1.5; }, /livraison 1 : quantité invalide/);
  faux(x, c => { c.livraisons[0][8] = c.livraisons[0][6]; }, /livraison 1 : type de convive inconnu ou en double/);
  faux(x, c => { c.livraisons[0].pop(); }, /livraison 1 : une fiche et au moins un type de convive/);
  faux(x, c => { c.jours[0] = '03/03/2031'; }, /la liste des jours est invalide/);
  faux(x, c => { c.vols = []; }, /champ inconnu « vols »/);
  // Le jour affiché n'existe que dans un fichier de sauvegarde : il se valide, et se garde.
  assert.equal(V.valider({ ...p, jour: '2031-03-04' }).jour, '2031-03-04');
});

test('garder, relire, retirer : sous le nom d’entrée donné ; une entrée abîmée se dit ; une écriture refusée ne casse rien', () => {
  const p = V.duProgramme(UI.parseFlights(MODELE, COLONNES), { fichier: 'modele.csv', importeLe: LE }), s = stockage();
  assert.deepEqual(V.lire(s, V.CLE), { entree: null, erreur: null }, 'rien d’enregistré');
  assert.equal(V.ecrire(s, V.CLE, p).ok, true);
  assert.deepEqual(V.lire(s, V.CLE), { entree: p, erreur: null });
  // Un second programme, sous une autre entrée : il ne touche pas le premier.
  const autre = V.duProgramme(UI.parseFlights(DATE, COLONNES), { fichier: 'dates.csv', importeLe: LE });
  assert.equal(V.ecrire(s, 'ory-vols-passes-v1', autre).ok, true);
  assert.deepEqual([...s.m.keys()], [V.CLE, 'ory-vols-passes-v1']);
  assert.deepEqual(V.lire(s, 'ory-vols-passes-v1').entree, autre);
  assert.deepEqual(V.lire(s, V.CLE).entree, p);
  V.retirer(s, 'ory-vols-passes-v1');
  assert.deepEqual([...s.m.keys()], [V.CLE]);
  s.m.set(V.CLE, '{"schema":"ory-vols","version":1,');
  assert.match(V.lire(s, V.CLE).erreur, /vols enregistrés : l’entrée ne se lit pas/);
  s.m.set(V.CLE, JSON.stringify({ ...p, version: 3 }));
  assert.match(V.lire(s, V.CLE).erreur, /version 3 inconnue/);
  const plein = stockage(true), r = V.ecrire(plein, V.CLE, p);
  assert.deepEqual([r.ok, plein.m.size], [false, 0], 'refusé, et rien d’écrit');
  assert.match(r.raison, /QuotaExceededError/);
  assert.equal(V.ecrire(s, V.CLE, { ...p, vols: [] , prix: 1 }).ok, false, 'une entrée fausse ne s’écrit pas');
});
