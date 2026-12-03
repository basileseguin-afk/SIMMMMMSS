/* Évolution 19 (e) — la page des vols montre les vols. Le module vols-page.js
 * reconnaît le format d'un fichier de vols (le modèle CSV, le CSV daté,
 * l'export de l'ERP, le classeur des vols) d'après ses en-têtes, dit lequel,
 * et refuse un format inconnu en le disant ; il dresse le tableau des vols du
 * jour (vol, compagnie, heure de départ, passagers par classe), trié par
 * heure, avec une recherche. Il ne lit ni ne change aucun vol : la lecture
 * reste celle de la page et des outils.
 * Aucune donnée de l'unité : des vols et des compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../vols-page.js');
const UI = require('../ui-model.js');
const W = require('../moteur/import-flights.js');

const MODELE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n'
  + 'SU2,SUD,MOYEN,DEP,14:30,,4,0,90,5,1\nNO1,NORD,MOYEN,DEP,06:15,,0,12,100,4,0\nNO2,NORD,GROS,DEP,14:30,,8,20,180,9,2\n'
  + 'ES1,EST,MOYEN,DEP,09:00,,0,0,80,4,0\nNO-R1,NORD,MOYEN,RET,,08:00,0,0,100,4,0\n';
const DATE = 'date;vol_id;compagnie;type_avion;sens;heure_std;heure_sta;nb_BC;nb_PC;nb_YC;nb_CREW\n'
  + '2031-03-03;NO1;NORD;MOYEN;DEP;06:15;;0;12;100;4\n2031-03-04;NO1;NORD;MOYEN;DEP;06:15;;0;10;90;4\n';
const ERP = [Object.values(W.ENTETES), ['03/03/2031', 'L1', 'NO 101', 'NOR', '06:15', 'Confirmed', 'ECO', 100]];

test('les formats que « Importer des vols » reconnaît, avec leurs mots', () => {
  assert.deepEqual(Object.values(V.FORMATS).map(f => [f.id, f.nom]),
    [['modele', 'modèle CSV'], ['date', 'CSV daté'], ['erp', 'export de l’ERP'], ['classeur', 'classeur des vols']]);
});

test('un CSV se reconnaît à ses en-têtes : le modèle, le CSV daté, l’export de l’ERP', () => {
  assert.equal(V.reconnaitre({ nom: 'vols.csv', texte: MODELE }).format, 'modele');
  assert.equal(V.reconnaitre({ nom: 'programme.csv', texte: DATE }).format, 'date');
  const erp = Object.values(W.ENTETES).join(',') + '\n03/03/2031,L1,NO 101,NOR,06:15,Confirmed,ECO,100\n';
  assert.equal(V.reconnaitre({ nom: 'export.csv', texte: erp }).format, 'erp');
  // Les en-têtes se lisent comme la page les lit : une marque d'ordre en tête, des guillemets, des majuscules, des espaces, un « ; ».
  assert.equal(V.reconnaitre({ nom: 'a.csv', texte: '﻿"Vol_ID" ; "Compagnie";SENS\nX1;NORD;DEP\n' }).format, 'modele');
  assert.equal(V.reconnaitre({ nom: 'a.csv', texte: '\n\nDATE,VOL_ID,sens\n' }).format, 'date');
  assert.equal(V.reconnaitre({ nom: 'a.csv', texte: 'Flight  No,Delivery No\n' }).format, 'erp');
  // Ce que la reconnaissance a lu : les en-têtes, pour le dire dans un refus.
  assert.deepEqual(V.reconnaitre({ nom: 'vols.csv', texte: MODELE }).entetes.slice(0, 4), ['vol_id', 'compagnie', 'type_avion', 'sens']);
});

test('ce que la reconnaissance annonce, le lecteur de la page le lit', () => {
  // Le modèle et le CSV daté reconnus se lisent par le lecteur des vols ; l'export reconnu porte les colonnes que la conversion attend.
  assert.equal(UI.parseFlights(MODELE, { eta: true, spmlParCabine: true, date: true }).length, 5);
  assert.equal(UI.parseFlights(DATE, { eta: true, spmlParCabine: true, date: true }).length, 2);
  assert.equal(V.reconnaitre({ nom: 'export.xlsx', feuilles: [{ nom: 'Flights', lignes: ERP }] }).format, 'erp');
  assert.equal(W.lignesDeLExport([{ nom: 'Flights', lignes: ERP }]), ERP);
});

test('un classeur : l’onglet « Flights » de l’export, les feuilles « Départs » et « Retours », ou une seule table', () => {
  const tete = MODELE.split('\n')[0].split(',');
  assert.equal(V.reconnaitre({ nom: 'export.xlsx', feuilles: [{ nom: 'Lisez-moi', lignes: [['x']] }, { nom: 'FLIGHTS', lignes: ERP }] }).format, 'erp');
  assert.equal(V.reconnaitre({ nom: 'vols.xlsx', feuilles: [{ nom: 'Départs', lignes: [tete] }, { nom: 'Retours', lignes: [tete] }] }).format, 'classeur');
  assert.equal(V.reconnaitre({ nom: 'vols.xlsx', feuilles: [{ nom: 'Departs', lignes: [tete] }] }).format, 'classeur');
  // Une seule table : ses en-têtes décident, comme pour un CSV.
  assert.equal(V.reconnaitre({ nom: 'vols.xlsx', feuilles: [{ nom: 'Feuil1', lignes: [tete, ['NO1']] }] }).format, 'modele');
  assert.equal(V.reconnaitre({ nom: 'vols.xlsx', feuilles: [{ nom: 'Feuil1', lignes: [['date'].concat(tete)] }] }).format, 'date');
  assert.equal(V.reconnaitre({ nom: 'export.xlsx', feuilles: [{ nom: 'Feuil1', lignes: ERP }] }).format, 'erp');
  assert.equal(V.reconnaitre({ nom: 'vols.xlsx', feuilles: [{ nom: 'Vols', lignes: [tete] }, { nom: 'Notes', lignes: [['x']] }] }).format, 'modele');
  assert.equal(V.reconnaitre({ nom: 'vols.xlsx', feuilles: [{ nom: 'Feuil1', lignes: [tete] }] }).excel, true);
  assert.equal(V.reconnaitre({ nom: 'vols.csv', texte: MODELE }).excel, false);
});

test('le format reconnu se dit en une phrase', () => {
  const dit = (o) => V.phrase(V.reconnaitre(o));
  assert.equal(dit({ nom: 'vols.csv', texte: MODELE }), 'Format reconnu : le modèle CSV (les vols d’une journée).');
  assert.equal(dit({ nom: 'programme.csv', texte: DATE }), 'Format reconnu : le CSV daté (un programme sur plusieurs jours).');
  assert.equal(dit({ nom: 'export.xlsx', feuilles: [{ nom: 'Flights', lignes: ERP }] }), 'Format reconnu : l’export de l’ERP (Winrest, onglet « Flights »).');
  assert.equal(dit({ nom: 'export.csv', texte: 'Flight No,Delivery No\n' }), 'Format reconnu : l’export de l’ERP (Winrest), en CSV.');
  assert.equal(dit({ nom: 'vols.xlsx', feuilles: [{ nom: 'Départs', lignes: [['vol_id']] }] }), 'Format reconnu : le classeur des vols (feuilles « Départs » et « Retours »).');
  // Les colonnes du modèle dans un classeur Excel : le même format, dit sans « CSV ».
  assert.equal(dit({ nom: 'vols.xlsx', feuilles: [{ nom: 'Feuil1', lignes: [['vol_id', 'sens']] }] }), 'Format reconnu : les colonnes du modèle, dans un classeur Excel (les vols d’une journée).');
  assert.equal(dit({ nom: 'vols.xlsx', feuilles: [{ nom: 'Feuil1', lignes: [['date', 'vol_id']] }] }), 'Format reconnu : les colonnes du modèle daté, dans un classeur Excel (un programme sur plusieurs jours).');
});

test('un format inconnu est refusé, et le refus dit ce qui a été lu', () => {
  const vu = V.reconnaitre({ nom: 'inventaire.csv', texte: 'article;quantite;date\nplateau;40;2031-03-03\n' });
  assert.equal(vu.format, null);
  assert.equal(V.refus('inventaire.csv', vu), 'Format non reconnu : « inventaire.csv » n’est ni le modèle CSV, ni le CSV daté, ni l’export de l’ERP. '
    + 'Colonnes lues : article, quantite, date. Aucune donnée remplacée.');
  // Un fichier vide, un classeur sans table.
  assert.equal(V.refus('vide.csv', V.reconnaitre({ nom: 'vide.csv', texte: '\n\n' })),
    'Format non reconnu : « vide.csv » n’est ni le modèle CSV, ni le CSV daté, ni l’export de l’ERP. Le fichier est vide. Aucune donnée remplacée.');
  assert.equal(V.reconnaitre({ nom: 'x.xlsx', feuilles: [] }).format, null);
  assert.equal(V.reconnaitre({ nom: 'x.xlsx', feuilles: [{ nom: 'A', lignes: [['article', 'quantite']] }] }).format, null);
  // Beaucoup de colonnes : le refus n'en cite que les premières.
  const large = V.reconnaitre({ nom: 'large.csv', texte: Array.from({ length: 30 }, (_, i) => 'c' + i).join(',') + '\n' });
  assert.match(V.refus('large.csv', large), /Colonnes lues : c0, c1, c2, c3, c4, c5, c6, c7… \(30 colonnes\)\. Aucune donnée remplacée\.$/);
});

const vols = () => UI.parseFlights(MODELE, { eta: true, spmlParCabine: true, date: true });

test('les vols du jour : les départs, triés par heure (puis par vol), avec leurs passagers par classe', () => {
  const r = V.lignes(vols());
  assert.equal(r.total, 4, 'les départs ; un retour n’est pas un vol à préparer');
  assert.deepEqual(r.lignes.map(l => [l.heure, l.id, l.cie]), [['06:15', 'NO1', 'NORD'], ['09:00', 'ES1', 'EST'], ['14:30', 'NO2', 'NORD'], ['14:30', 'SU2', 'SUD']]);
  assert.deepEqual(r.lignes[2], { id: 'NO2', cie: 'NORD', heure: '14:30', minutes: 870, bc: 8, pc: 20, yc: 180, crew: 9 });
  // La liste d'origine n'est pas modifiée.
  const l = vols(), avant = JSON.stringify(l);
  V.lignes(l, 'nord');
  assert.equal(JSON.stringify(l), avant);
});

test('la recherche : un numéro de vol ou une compagnie, sans tenir compte des majuscules ni des accents', () => {
  const de = q => V.lignes(vols(), q).lignes.map(l => l.id);
  assert.deepEqual(de('nord'), ['NO1', 'NO2']);
  assert.deepEqual(de('  SU2 '), ['SU2']);
  assert.deepEqual(de('o'), ['NO1', 'NO2'], 'un morceau du numéro ou de la compagnie');
  assert.deepEqual(de('ouest'), []);
  assert.deepEqual(de(''), ['NO1', 'ES1', 'NO2', 'SU2']);
  assert.equal(V.lignes(vols(), 'nord').total, 4, 'le total reste celui du jour');
  const accent = [{ id: 'ÉT1', cie: 'ÉTOILE', sens: 'DEP', std: 600, bc: 0, pc: 0, yc: 10, crew: 2 }];
  assert.deepEqual(V.lignes(accent, 'etoile').lignes.map(l => l.id), ['ÉT1']);
});

test('le tableau : vol, compagnie, heure de départ, passagers par classe ; le texte importé est échappé', () => {
  const html = V.tableau(V.lignes(vols()));
  assert.match(html, /<table class="flight-table vp-table">/);
  assert.deepEqual([...html.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map(m => m[1]), ['Départ', 'Vol', 'Compagnie', 'Business', 'Premium', 'Économie', 'Équipage']);
  assert.equal((html.match(/<tr data-vol=/g) || []).length, 4);
  assert.match(html, /<tr data-vol="NO2"><td class="vp-heure">14:30<\/td><th scope="row">NO2<\/th><td>NORD<\/td><td class="num">8<\/td><td class="num">20<\/td><td class="num">180<\/td><td class="num">9<\/td><\/tr>/);
  const mechant = V.tableau(V.lignes([{ id: '<img src=x onerror=alert(1)>', cie: 'A&B"', sens: 'DEP', std: 60, bc: 0, pc: 0, yc: 1, crew: 0 }]));
  assert.doesNotMatch(mechant, /<img/);
  assert.match(mechant, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(mechant, /A&amp;B&quot;/);
});

test('le tableau dit quand il n’a rien à montrer', () => {
  assert.match(V.tableau(V.lignes([])), /<p class="vp-vide">Aucun vol : importez votre programme\.<\/p>/);
  assert.match(V.tableau(V.lignes(vols(), 'ouest')), /<p class="vp-vide">Aucun vol ne correspond à « ouest »\.<\/p>/);
  assert.doesNotMatch(V.tableau(V.lignes(vols(), 'ouest')), /<table/);
  // Le compte, au-dessus du tableau.
  assert.equal(V.compte(V.lignes(vols())), '4 départs');
  assert.equal(V.compte(V.lignes(vols(), 'nord')), '2 départs sur 4');
  assert.equal(V.compte(V.lignes(vols().slice(0, 1))), '1 départ');
  assert.equal(V.compte(V.lignes([])), 'aucun départ');
});

/* ---- évolution 23 (f) : le compte rendu d'un import, en deux lignes ---------------------------------------------------- */
const PER = require('../moteur/periode.js');
/** Un programme daté fictif : `n` jours à partir du 3 mars 2031, `parJour` vols chaque jour (sauf les jours de `sans`). */
const programme = (n, parJour = [3, 2], sans = []) => {
  const vols = [];
  for (let j = 0; j < n; j++) {
    const date = PER.jourDecale('2031-03-03', j);
    if (sans.includes(date)) continue;
    for (let k = 0; k < parJour[0]; k++) vols.push({ date, sens: 'DEP', id: 'NO' + j + k });
    for (let k = 0; k < parJour[1]; k++) vols.push({ date, sens: 'RET', id: 'RE' + j + k });
  }
  return vols;
};
const rendu = (vols, fichier = 'vols-dates.csv') => {
  const periode = PER.decrire(vols), departs = vols.filter(v => v.sens === 'DEP').length, retours = vols.length - departs;
  const avant = [vols.length + ' lignes importées. ' + departs + ' départs et ' + retours + ' retours.', ...PER.texteDuProgramme(periode)];
  return V.compteRendu({ fichier, reconnu: 'Format reconnu : le CSV daté (un programme sur plusieurs jours).', lignes: vols.length, departs, retours, periode, detail: avant });
};

test('le compte rendu d’un import daté tient en deux lignes : le fichier, puis la période, les jours, les vols, la fourchette par jour', () => {
  const cr = rendu(programme(30));
  assert.deepEqual(cr.lignes, [
    '« vols-dates.csv ». Format reconnu : le CSV daté (un programme sur plusieurs jours).',
    'Du 03/03/2031 au 01/04/2031 : 30 jours, 150 vols (90 départs, 60 retours), 5 par jour.'
  ]);
  assert.equal(cr.alerte, '');
  // Le détail jour par jour — le compte rendu d'avant, mot pour mot — est à part : la page le replie.
  assert.equal(cr.detail.length, 3);
  assert.equal(cr.detail[0], '150 lignes importées. 90 départs et 60 retours.');
  assert.match(cr.detail[1], /^Programme daté : du 03\/03\/2031 au 01\/04\/2031, 30 jours\.$/);
  assert.match(cr.detail[2], /^Vols par jour : 5 \(5 en moyenne\) — 03\/03 : 5 · 04\/03 : 5 · /);
  assert.equal((cr.detail[2].match(/\d\d\/\d\d : 5/g) || []).length, 30, 'un nombre par jour');
  // La deuxième ligne ne grandit pas avec la période : la même longueur pour trente jours que pour trois.
  assert.equal(rendu(programme(3)).lignes[1], 'Du 03/03/2031 au 05/03/2031 : 3 jours, 15 vols (9 départs, 6 retours), 5 par jour.');
  assert.ok(cr.lignes[1].length < 100);
});

test('le compte rendu : une fourchette quand les jours diffèrent ; les singuliers ; un jour sans vol signalé', () => {
  // Des jours inégaux : « de 2 à 5 par jour ».
  const inegal = [...programme(2), { date: '2031-03-05', sens: 'DEP', id: 'X1' }, { date: '2031-03-05', sens: 'RET', id: 'X2' }];
  assert.equal(rendu(inegal).lignes[1], 'Du 03/03/2031 au 05/03/2031 : 3 jours, 12 vols (7 départs, 5 retours), de 2 à 5 par jour.');
  // Un seul jour, un seul vol.
  assert.equal(rendu([{ date: '2031-03-03', sens: 'DEP', id: 'A' }]).lignes[1], 'Le 03/03/2031 : 1 jour, 1 vol (1 départ, 0 retour), 1 par jour.');
  // Un jour sans vol : dit sur la deuxième ligne (un oubli se voit sans rien déplier), et détaillé dans le repli.
  const troue = rendu(programme(5, [3, 2], ['2031-03-05']));
  assert.equal(troue.lignes[1], 'Du 03/03/2031 au 07/03/2031 : 5 jours, 20 vols (12 départs, 8 retours), 5 par jour.');
  assert.equal(troue.alerte, '1 jour sans vol : 05/03.');
  assert.ok(troue.detail.includes('Aucun vol le 05/03 : jour sans vol ou oubli ?'));
  // Plusieurs : les trois premiers sont nommés, les autres comptés.
  const troues = rendu(programme(9, [1, 0], ['2031-03-04', '2031-03-05', '2031-03-06', '2031-03-07', '2031-03-08']));
  assert.equal(troues.alerte, '5 jours sans vol : 04/03, 05/03, 06/03 et 2 autres.');
});

test('le compte rendu d’un programme sans date : le fichier, puis la phrase d’avant ; rien à replier', () => {
  const cr = V.compteRendu({ fichier: 'vols.csv', reconnu: 'Format reconnu : le modèle CSV (une table, colonne « sens »).', lignes: 12, departs: 7, retours: 5, periode: null,
    detail: ['12 lignes importées. 7 départs et 5 retours.'] });
  assert.deepEqual(cr.lignes, ['« vols.csv ». Format reconnu : le modèle CSV (une table, colonne « sens »).', '12 lignes importées. 7 départs et 5 retours.']);
  assert.deepEqual([cr.alerte, cr.detail], ['', []]);
  // Sans format dit (un appel d'avant) : le fichier seul.
  assert.equal(V.compteRendu({ fichier: 'vols.csv', lignes: 1, departs: 1, retours: 0, periode: null }).lignes[0], '« vols.csv ».');
});

test('le compte rendu dans la page : deux lignes, le détail replié ; le texte venu du fichier est échappé', () => {
  const html = V.compteRenduHTML(rendu(programme(5, [3, 2], ['2031-03-05'])));
  assert.equal((html.match(/<p class="vp-cr-ligne">/g) || []).length, 2);
  assert.match(html, /^<p class="vp-cr-ligne">« vols-dates\.csv »\. Format reconnu : [^<]*<\/p><p class="vp-cr-ligne">Du 03\/03\/2031 au 07\/03\/2031 : [^<]*par jour\. <span class="vp-cr-alerte">1 jour sans vol : 05\/03\.<\/span><\/p>/);
  // Le détail jour par jour, replié (pas d'attribut open), avec les phrases d'avant.
  assert.match(html, /<details class="vp-cr-detail"><summary>Le détail jour par jour<\/summary><p>20 lignes importées\. 12 départs et 8 retours\.<\/p><p>Programme daté : [^<]*<\/p><p>Vols par jour : [^<]*<\/p><p>Aucun vol le 05\/03 : jour sans vol ou oubli \?<\/p><\/details>$/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  // Sans détail : pas de repli.
  assert.doesNotMatch(V.compteRenduHTML({ lignes: ['« a.csv ».', '1 lignes importées. 1 départs et 0 retours.'], alerte: '', detail: [] }), /<details/);
  // Un nom de fichier malveillant, des phrases venues d'ailleurs : échappés.
  const mal = V.compteRenduHTML(V.compteRendu({ fichier: '<img src=x onerror=alert(1)>.csv', reconnu: 'Format <b>x</b>.', lignes: 1, departs: 1, retours: 0, periode: null, detail: ['<script>alert(2)</script>'] }));
  assert.doesNotMatch(mal, /<img|<b>|<script/);
  assert.match(mal, /&lt;img src=x onerror=alert\(1\)&gt;\.csv/);
});

test('ce qui est chargé (évolution 30 a) : le nombre de vols, la période, le moment de l’import, en morceaux courts', () => {
  // L'instant est dit à l'heure du navigateur : l'essai le construit de même.
  const le = (a, m, j, h, mn) => new Date(a, m - 1, j, h, mn).toISOString(), maintenant = new Date(2031, 2, 20);
  const dire = o => V.charges({ source: 'programme', maintenant, ...o }).join(' ');
  assert.equal(dire({ vols: 960, periode: { debut: '2031-03-01', fin: '2031-03-31' }, importeLe: le(2031, 3, 12, 9, 40) }), '960 vols, du 01/03 au 31/03, importés le 12/03 à 09:40');
  // Un seul jour ; aucun jour (un programme sans date) ; un seul vol.
  assert.equal(dire({ vols: 22, periode: { debut: '2031-03-03', fin: '2031-03-03' }, importeLe: le(2031, 3, 12, 9, 40) }), '22 vols, le 03/03, importés le 12/03 à 09:40');
  assert.equal(dire({ vols: 18, periode: null, importeLe: le(2031, 3, 2, 17, 5) }), '18 vols, importés le 02/03 à 17:05');
  assert.equal(dire({ vols: 1, periode: null, importeLe: le(2031, 3, 2, 17, 5) }), '1 vol, importé le 02/03 à 17:05');
  // Une période à cheval sur deux années, un import d'une autre année : l'année se dit.
  assert.equal(dire({ vols: 40, periode: { debut: '2030-12-30', fin: '2031-01-02' }, importeLe: le(2030, 12, 29, 8, 0) }), '40 vols, du 30/12/2030 au 02/01/2031, importés le 29/12/2030 à 08:00');
  // Les vols d'exemple se disent ; aucun morceau ne fait une longue phrase.
  assert.deepEqual(V.charges({ source: 'exemple', vols: 18, periode: null, importeLe: le(2031, 3, 12, 9, 40), maintenant }), ['18 vols d’exemple,', 'chargés le 12/03 à 09:40']);
  assert.deepEqual(V.charges({ source: 'programme', vols: 3, periode: null, importeLe: null }), ['3 vols'], 'sans instant : le nombre seul');
});

test('d’où vient la journée (évolution 30 d) : les quelques mots de la barre du haut', () => {
  const le = (a, m, j, h, mn) => new Date(a, m - 1, j, h, mn).toISOString(), maintenant = new Date(2031, 2, 20);
  // Aucun vol.
  assert.deepEqual(V.origine(null), { etat: 'aucun', mot: 'aucun vol', quand: '', texte: 'aucun vol',
    titre: 'Aucun vol n’est chargé : importez votre programme. Ouvrir « Programme des vols ».' });
  // Des vols importés : le mot, puis la date de l'import, qu'une barre étroite retire ; l'infobulle dit la phrase entière.
  const importes = V.origine({ source: 'programme', vols: 960, periode: { debut: '2031-03-01', fin: '2031-03-31' }, importeLe: le(2031, 3, 12, 9, 40), maintenant });
  assert.deepEqual([importes.etat, importes.mot, importes.quand, importes.texte], ['importe', 'vols importés', ' le 12/03', 'vols importés le 12/03']);
  assert.equal(importes.titre, '960 vols, du 01/03 au 31/03, importés le 12/03 à 09:40. Ouvrir « Programme des vols ».');
  // Un export de l'ERP se dit de même ; un import d'une autre année dit l'année ; sans instant, le mot seul.
  assert.equal(V.origine({ source: 'export', vols: 40, periode: null, importeLe: le(2031, 3, 2, 17, 5), maintenant }).texte, 'vols importés le 02/03');
  assert.equal(V.origine({ source: 'programme', vols: 40, periode: null, importeLe: le(2030, 12, 29, 8, 0), maintenant }).texte, 'vols importés le 29/12/2030');
  assert.equal(V.origine({ source: 'programme', vols: 3, periode: null, importeLe: null }).texte, 'vols importés');
  // Les vols d'exemple se disent, sans date.
  const exemple = V.origine({ source: 'exemple', vols: 18, periode: null, importeLe: le(2031, 3, 12, 9, 40), maintenant });
  assert.deepEqual([exemple.etat, exemple.texte], ['exemple', 'vols d’exemple']);
  assert.equal(exemple.titre, '18 vols d’exemple, chargés le 12/03 à 09:40. Ouvrir « Programme des vols ».');
  // Quelques mots : jamais plus de cinq.
  for (const o of [null, { source: 'programme', vols: 1, importeLe: le(2030, 1, 1, 0, 0), maintenant }, { source: 'exemple', vols: 1 }])
    assert.ok(V.origine(o).texte.split(' ').length <= 5);
});

test('d’où vient la journée (retouche 44.1) : à 0 vol, une commande fixe se lit', () => {
  // À 0 vol, avec au moins un départ fixe : la journée ne montre que les commandes fixes, la barre du haut le dit.
  assert.deepEqual(V.origine(null, { fixes: 1 }), { etat: 'fixes', mot: 'commandes fixes seules', quand: '', texte: 'commandes fixes seules',
    titre: 'Aucun vol importé : la journée ne montre que les commandes fixes. Ouvrir « Programme des vols ».' });
  assert.equal(V.origine(null, { fixes: 3 }).texte, 'commandes fixes seules', 'le nombre de départs fixes ne se dit pas');
  // Sans départ fixe, rien ne change : « aucun vol ».
  assert.deepEqual(V.origine(null, { fixes: 0 }), V.origine(null));
  assert.equal(V.origine(null, {}).etat, 'aucun');
  // Avec des vols, les départs fixes ne changent pas le mot.
  const maintenant = new Date(2031, 2, 20), le = new Date(2031, 2, 12, 9, 40).toISOString();
  assert.deepEqual(V.origine({ source: 'programme', vols: 40, periode: null, importeLe: le, maintenant }, { fixes: 2 }),
    V.origine({ source: 'programme', vols: 40, periode: null, importeLe: le, maintenant }));
  assert.equal(V.origine({ source: 'exemple', vols: 18 }, { fixes: 2 }).etat, 'exemple');
  assert.ok(V.origine(null, { fixes: 1 }).texte.split(' ').length <= 5);
});
