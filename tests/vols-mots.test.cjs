/* Évolution 43 (a) — les fichiers de vols parlent le métier (vols-mots.js). Le programme s'écrit avec « Vol »,
 * « Départ ou retour » (« départ », « retour »), « Heure de départ », « Business »… et se relit encore avec les anciens
 * mots (vol_id, sens, DEP, RET, heure_std, nb_BC…), sans avertissement ; la casse, les accents et les espaces en trop ne
 * comptent pas. Un fichier aux anciens mots donne ce que la base en lisait ; un fichier écrit aux nouveaux se relit en
 * ce qui a été écrit. Vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const VM = require('../vols-mots.js');
const UI = require('../ui-model.js');
const E = require('../echanges.js');
const T = require('../tableur.js');
const W = require('../moteur/import-flights.js');
const MA = require('../mois-appris.js');

const O = { eta: true, spmlParCabine: true, date: true };
// Les fonctions d'origine, gardées avant toute enveloppe : ce que lit la base.
const BASE = { parseFlights: UI.parseFlights, parseFlightRows: UI.parseFlightRows, classeurVersVols: E.classeurVersVols, volsVersClasseur: E.volsVersClasseur };
const ANCIEN = 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,heure_eta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML,nb_SPML_BC,nb_SPML_PC,nb_SPML_YC\n'
  + '2031-03-03,ZX101,Compagnie fictive,A320,DEP,07:10,,06:20,2,0,150,6,,1,0,2\n'
  + '2031-03-03,ZX102,"Compagnie, fictive",A321,ret,,12:40,,0,4,140,6,0,,,\n'
  + '2031-03-04,ZX101,Compagnie fictive,A320,dep,07:15,,23:50,0,0,120,6,1,,,\n';
const erreur = f => { try { f(); } catch (e) { return e.message; } return null; };
const lireClasseur = async feuilles => T.lireClasseur(T.ecrireClasseur(feuilles));
// Un texte en Windows-1252, comme Excel enregistre un CSV : ’ s'écrit 0x92, les lettres accentuées sur un octet.
const cp1252 = s => Buffer.from([...s].map(c => (c === '’' ? 0x92 : c.charCodeAt(0))));

test('la table des mots : chaque ancien en-tête a son mot du métier ; heure_eta garde le sien (décision du 11/12)', () => {
  assert.deepEqual(VM.COLONNES.map(c => [c[1], c[2]]), [['date', 'Date'], ['vol_id', 'Vol'], ['compagnie', 'Compagnie'], ['type_avion', 'Avion'],
    ['sens', 'Départ ou retour'], ['heure_std', 'Heure de départ'], ['heure_sta', 'Heure d’arrivée'], ['heure_eta', 'heure_eta'],
    ['nb_BC', 'Business'], ['nb_PC', 'Premium'], ['nb_YC', 'Économie'], ['nb_CREW', 'Équipage'], ['nb_SPML', 'Repas spéciaux'],
    ['nb_SPML_BC', 'Repas spéciaux Business'], ['nb_SPML_PC', 'Repas spéciaux Premium'], ['nb_SPML_YC', 'Repas spéciaux Économie']]);
  assert.deepEqual(VM.SENS, { DEP: 'départ', RET: 'retour' });
});

test('un CSV aux anciens mots se lit comme la base le lit, au champ près (et ses refus de découpage aussi)', () => {
  const textes = [ANCIEN, ANCIEN.replace(/,/g, ';'), '﻿' + ANCIEN.replace(/\n/g, '\r\n'), ANCIEN + '\n\n\n', '\n\n' + ANCIEN,
    'vol_id,compagnie,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC\nZX1,"Comp ""fictive""",DEP,05:00,,0,0,1\n'];
  for (const t of textes) assert.deepEqual(VM.parseFlights(t, O), BASE.parseFlights(t, O));
  for (const t of ['vol_id,"compagnie"x\n', 'vol_id,"compagnie\nZX1,A\n', 'vol_id,c"ompagnie"\n'])
    assert.equal(erreur(() => VM.parseFlights(t, O)), erreur(() => BASE.parseFlights(t, O)));
});

test('les mots du métier se lisent : la casse, les accents, les espaces en trop et ’ ou \' ne comptent pas', () => {
  const neuf = 'DATE ;  vol ; Compagnie;avion;DEPART OU RETOUR ; heure de depart;Heure d\'arrivée;heure_eta;BUSINESS;premium;Economie;équipage;repas  spéciaux;Repas spéciaux business;Repas spéciaux Premium;REPAS SPECIAUX ECONOMIE\n'
    + '2031-03-03;ZX101;Compagnie fictive;A320;départ;07:10;;06:20;2;0;150;6;;1;0;2\n'
    + '2031-03-03;ZX102;Compagnie, fictive;A321;Retour;;12:40;;0;4;140;6;0;;;\n'
    + '2031-03-04;ZX101;Compagnie fictive;A320;DÉPART;07:15;;23:50;0;0;120;6;1;;;\n';
  const ancien = ANCIEN.replace('"Compagnie, fictive"', 'Compagnie, fictive').replace(/,/g, ';').replace('Compagnie; fictive', 'Compagnie, fictive');
  assert.deepEqual(VM.parseFlights(neuf, O), BASE.parseFlights(ancien, O));
});

test('« DEP », « RET », « départ », « retour », avec et sans majuscule, avec et sans accent', () => {
  const lire = sens => VM.parseFlights('Vol,Compagnie,Départ ou retour,Heure de départ,Heure d’arrivée,Business,Premium,Économie\nZX1,ZX,' + sens + ',07:00,08:00,0,0,1\n', O)[0].sens;
  for (const s of ['DEP', 'dep', 'Dep', 'départ', 'Départ', 'DÉPART', 'depart', ' départ ']) assert.equal(lire(s), 'DEP', s);
  for (const s of ['RET', 'ret', 'Ret', 'retour', 'Retour', 'RETOUR']) assert.equal(lire(s), 'RET', s);
  assert.match(erreur(() => lire('aller')), /Ligne 2 : « Départ ou retour » attendu : départ ou retour/);
});

test('un refus nomme la colonne telle qu’elle est dans le fichier, entre guillemets ; une colonne qui manque, par son mot', () => {
  const m = t => erreur(() => VM.parseFlights(t, O));
  assert.equal(m('Vol,Compagnie,Avion\nZX1,ZX,A320\n'),
    'Colonnes manquantes : « Départ ou retour », « Heure de départ », « Heure d’arrivée », « Business », « Premium », « Économie ». Téléchargez le modèle CSV.');
  assert.equal(m('vol_id,compagnie,sens,heure_std,heure_sta,nb_BC,nb_PC\nZX1,ZX,DEP,07:00,,0,0\n'),
    'Colonnes manquantes : « Économie ». Téléchargez le modèle CSV.');
  const tete = 'VOL,compagnie,Sens,Heure de départ,heure_sta,Business,nb_pc,Économie\n';
  assert.equal(m(tete + ',ZX,DEP,07:00,,0,0,1\n'), 'Ligne 2 : « VOL » et « compagnie » obligatoires\nAucune donnée remplacée.');
  assert.equal(m(tete + 'ZX1,ZX,DEP,7h,,0,0,1\n'), 'Ligne 2 : « Heure de départ » : horaire HH:MM requis (00:00 à 23:59)\nAucune donnée remplacée.');
  assert.equal(m(tete + 'ZX1,ZX,DEP,07:00,,0,x,1\n'), 'Ligne 2 : « nb_pc » : entier positif ou nul requis\nAucune donnée remplacée.');
  assert.equal(m(tete + 'ZX1,ZX,DEP,07:00,,0,0,1\nZX1,ZX,départ,07:00,,0,0,1\n'), 'Ligne 3 : doublon ZX1 (départ)\nAucune donnée remplacée.');
  // Le classeur à deux feuilles : la colonne de l'heure qui manque.
  assert.match(erreur(() => VM.classeurVersVols([{ nom: 'Départs', lignes: [['Vol', 'Compagnie', 'Économie'], ['ZX1', 'ZX', 1]] }], O)),
    /^Départs, colonne « Heure de départ » manquante\./);
});

test('le classeur des vols : écrit aux mots du métier, relu en ce qui a été écrit ; celui de la base se relit comme avant', async () => {
  const vols = BASE.parseFlights(ANCIEN, O);
  const neuf = VM.volsVersClasseur(vols);
  assert.deepEqual(neuf.map(f => [f.nom, f.lignes[0]]).slice(0, 2), [
    ['Départs', ['Date', 'Vol', 'Compagnie', 'Avion', 'Heure de départ', 'heure_eta', 'Business', 'Premium', 'Économie', 'Équipage', 'Repas spéciaux',
      'Repas spéciaux Business', 'Repas spéciaux Premium', 'Repas spéciaux Économie']],
    ['Retours', ['Date', 'Vol', 'Compagnie', 'Avion', 'Heure d’arrivée', 'Business', 'Premium', 'Économie', 'Équipage', 'Repas spéciaux',
      'Repas spéciaux Business', 'Repas spéciaux Premium', 'Repas spéciaux Économie']]]);
  // Le classeur d'aujourd'hui relu par la base, et celui d'après relu ici : les mêmes vols.
  const parLaBase = BASE.classeurVersVols(await lireClasseur(BASE.volsVersClasseur(vols)), O);
  assert.deepEqual(VM.classeurVersVols(await lireClasseur(neuf), O), parLaBase);
  assert.deepEqual(VM.classeurVersVols(await lireClasseur(BASE.volsVersClasseur(vols)), O), parLaBase);
  // Seuls les en-têtes et l'explication changent : les lignes sont celles de la base.
  BASE.volsVersClasseur(vols).forEach((f, i) => { if (f.nom !== 'Lisez-moi') assert.deepEqual(neuf[i].lignes.slice(1), f.lignes.slice(1)); });
});

test('l’explication du classeur dit les mots nouveaux, et que les anciens se lisent encore ; aucun code de compagnie réel', () => {
  const texte = VM.volsVersClasseur(BASE.parseFlights(ANCIEN, O)).find(f => f.nom === 'Lisez-moi').lignes.map(l => l[0]).join('\n');
  for (const mot of ['« Heure de départ »', '« Heure d’arrivée »', 'Colonne « Date »', 'Business, Premium, Économie', 'Équipage et Repas spéciaux',
    'Repas spéciaux Business', '« Départ ou retour »', 'heure_eta (facultative)'])
    assert.ok(texte.includes(mot), mot);
  assert.match(texte, /Les anciens en-têtes se lisent encore : vol_id, compagnie, type_avion, sens \(DEP ou RET\), heure_std, heure_sta,/);
  assert.doesNotMatch(texte, /\bAF\b/);
  // Sans date, sans arrivée estimée, sans repas spéciaux par cabine : leurs lignes n'y sont pas.
  const court = VM.volsVersClasseur(BASE.parseFlights('vol_id,compagnie,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC\nZX1,ZX,DEP,07:00,,0,0,1\n', O))
    .find(f => f.nom === 'Lisez-moi').lignes.map(l => l[0]).join('\n');
  assert.doesNotMatch(court, /heure_eta|Colonne « Date »|Repas spéciaux Business/);
});

test('une feuille unique aux mots du métier (le format CSV dans un classeur) se lit ; la feuille « Vols » d’abord', async () => {
  const feuilles = await lireClasseur([{ nom: 'Autre', lignes: [['x']] },
    { nom: 'Vols', lignes: [VM.ENTETES_DATES, ['2031-03-03', 'ZX1', 'ZX', 'A320', 'Départ', '07:00', '', 0, 0, 10, 2, 0]] }]);
  assert.deepEqual(VM.classeurVersVols(feuilles, O).map(v => [v.date, v.id, v.sens, v.std, v.yc]), [['2031-03-03', 'ZX1', 'DEP', 420, 10]]);
});

test('les modèles CSV : les mots du métier, la marque d’ordre des octets ; ils se relisent', () => {
  const m = VM.modeleCsv(false), d = VM.modeleCsv(true);
  assert.equal(m, '﻿Vol,Compagnie,Avion,Départ ou retour,Heure de départ,Heure d’arrivée,Business,Premium,Économie,Équipage,Repas spéciaux\n'
    + 'DEMO001,DEMO,A320,départ,12:00,,0,0,100,4,3\nDEMO-RET001,DEMO,A320,retour,,08:00,0,0,100,4,0\n');
  // Les mêmes vols que les modèles d'avant (évolution 10).
  assert.deepEqual(VM.parseFlights(m, O), BASE.parseFlights('vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n'
    + 'DEMO001,DEMO,A320,DEP,12:00,,0,0,100,4,3\nDEMO-RET001,DEMO,A320,RET,,08:00,0,0,100,4,0\n', O));
  assert.deepEqual(VM.parseFlights(d, O), BASE.parseFlights('date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n'
    + '2026-11-02,DEMO001,DEMO,A320,DEP,12:00,,0,0,100,4,3\n2026-11-02,DEMO-RET001,DEMO,A320,RET,,08:00,0,0,100,4,0\n'
    + '2026-11-03,DEMO001,DEMO,A320,DEP,12:00,,0,0,90,4,2\n2026-11-03,DEMO-RET001,DEMO,A320,RET,,08:00,0,0,100,4,0\n', O));
});

test('le programme daté de l’outil d’import : aux mots du métier, relu comme celui du module', () => {
  const q = { nb_BC: 0, nb_PC: 0, nb_YC: 0, nb_CREW: 0, nb_SPML: '', nb_SPML_BC: '', nb_SPML_PC: '', nb_SPML_YC: '' };
  const vols = [{ ...q, date: '2031-03-03', vol_id: 'ZX 1', compagnie: 'Compagnie, fictive', sens: 'DEP', heure_std: '07:00', nb_YC: 3, nb_SPML_YC: 1 },
    { ...q, date: '2031-03-04', vol_id: 'ZX 2', compagnie: 'Compagnie "fictive"', sens: 'DEP', heure_std: '23:50', nb_BC: 2 }];
  const csv = VM.csvDuMetier(W.versCsv(vols));
  assert.equal(csv.split('\n')[0], 'Date,Vol,Compagnie,Avion,Départ ou retour,Heure de départ,Heure d’arrivée,Business,Premium,Économie,Équipage,'
    + 'Repas spéciaux,Repas spéciaux Business,Repas spéciaux Premium,Repas spéciaux Économie');
  assert.equal(csv.split('\n')[1], '2031-03-03,ZX 1,"Compagnie, fictive",,départ,07:00,,0,0,3,0,,,,1');
  assert.deepEqual(VM.parseFlights(csv, O), BASE.parseFlights(W.versCsv(vols), O));
});

test('le classeur des mois passés : ses feuilles « Vols » et « Heures » aux mots du métier ; il se relit, l’ancien aussi', async () => {
  const modele = await lireClasseur(MA.modele());
  assert.deepEqual(modele[1].lignes[0], ['Date', 'Vol', 'Compagnie', 'Avion', 'Départ ou retour', 'Heure de départ', 'Heure d’arrivée', 'Business', 'Premium',
    'Économie', 'Équipage', 'Repas spéciaux']);
  assert.deepEqual(modele[2].lignes[0], ['Date', 'Secteur', 'Rôle', 'Heures réalisées titulaires', 'Heures réalisées intérim', 'Heures supp titulaires', 'Heures supp intérim']);
  const vols = [['2031-03-02', 'ZX101', 'Compagnie fictive', 'A320', 'départ', '07:10', '', 0, 0, 150, 6, 2],
    ['2031-03-02', 'ZX102', 'Compagnie fictive', 'A320', 'retour', '', '12:40', 0, 0, 140, 6, 0]];
  const heures = [['2031-03-02', 'Secteur froid', 'Préparateur', 56, 14, 2.5, 0]];
  const avec = (tv, th, sens) => [{ nom: 'Vols', lignes: [tv, ...vols.map(l => l.map((c, i) => (i === 4 ? sens[c] : c)))] }, { nom: 'Heures', lignes: [th, ...heures] }];
  const neuf = MA.lireClasseur(await lireClasseur(avec(modele[1].lignes[0], modele[2].lignes[0], { départ: 'départ', retour: 'retour' })), { fichier: 'neuf.xlsx', importeLe: '2031-05-01T00:00:00.000Z' });
  const ancien = MA.lireClasseur(await lireClasseur(avec(['date', 'vol_id', 'compagnie', 'type_avion', 'sens', 'heure_std', 'heure_sta', 'nb_BC', 'nb_PC', 'nb_YC', 'nb_CREW', 'nb_SPML'],
    ['date', 'secteur', 'rôle', 'heures réalisées titulaires', 'heures réalisées intérim', 'heures supp titulaires', 'heures supp intérim'], { départ: 'DEP', retour: 'RET' })),
  { fichier: 'neuf.xlsx', importeLe: '2031-05-01T00:00:00.000Z' });
  assert.deepEqual(neuf, ancien);
  assert.deepEqual(MA.volsDuMois(neuf.mois[0]).map(v => [v.id, v.sens, v.yc]), [['ZX101', 'DEP', 150], ['ZX102', 'RET', 140]]);
  // Une seule feuille de vols, sans son nom : reconnue à sa colonne « Vol ».
  assert.equal(MA.lireClasseur([{ nom: 'Feuil1', lignes: [modele[1].lignes[0], vols[0]] }], { fichier: 'x.csv' }).mois.length, 1);
});

test('le texte d’un CSV : en UTF-8, sinon en Windows-1252, ce qu’Excel écrit', async () => {
  const texte = 'Vol;Départ ou retour;Économie\n';
  assert.equal(await VM.lireTexte(new Blob([Buffer.from(texte, 'utf8')])), texte);
  assert.equal(await VM.lireTexte(new Blob([Buffer.from('﻿' + texte, 'utf8')])), texte, 'la marque d’ordre des octets est ôtée, comme FileReader le fait');
  assert.equal(await VM.lireTexte(new Blob([cp1252(texte)])), texte);
  assert.equal(await VM.lireTexte(new Blob([cp1252('Heure d’arrivée')])), 'Heure d’arrivée');
});

test('installer enveloppe la lecture et l’écriture une fois ; moteur/journee.js lit alors les mots du métier', async () => {
  const J = require('../moteur/journee.js');
  VM.installer(); VM.installer();
  assert.notEqual(UI.parseFlights, BASE.parseFlights);
  assert.equal(UI.parseFlights.__orlyVolsMots, BASE.parseFlights, 'une seule enveloppe');
  assert.equal(E.classeurVersVols.__orlyVolsMots, BASE.classeurVersVols);
  const csv = VM.modeleCsv(true);
  assert.deepEqual(await J.volsDuFichier(new File([cp1252(csv.slice(1))], 'vols.csv'), VM.lireTexte), VM.parseFlights(csv, O));
  const xlsx = T.ecrireClasseur(E.volsVersClasseur(VM.parseFlights(csv, O)));
  assert.equal((await T.lireClasseur(xlsx))[0].lignes[0][1], 'Vol');
  assert.deepEqual(await J.volsDuFichier(new File([xlsx], 'vols.xlsx')), BASE.classeurVersVols(await lireClasseur(BASE.volsVersClasseur(VM.parseFlights(csv, O))), O));
  // Un refus du classeur ne se traduit qu'une fois : la colonne, telle qu'elle est dans le fichier.
  await assert.rejects(J.volsDuFichier(new File([T.ecrireClasseur([{ nom: 'Vols', lignes: [['Vol', 'Compagnie', 'Sens', 'Heure de départ', 'Heure d’arrivée', 'Business', 'Premium', 'Économie'],
    ['ZX1', 'ZX', 'aller', '07:00', '', 0, 0, 1]] }])], 'v.xlsx')), { message: 'Ligne 2 : « Sens » attendu : départ ou retour\nAucune donnée remplacée.' });
});
