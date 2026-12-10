/* Évolution 41 (PROMPT 45g c) — les outils en ligne de commande lisent les horaires des vols de la sauvegarde.
 *
 * Pour chacune des deux valeurs (le décalage, le délai de chargement) : celle d'options.json si elle y est ; sinon celle
 * de la sauvegarde (l'entrée « ory-horaires-vols-v1 ») ; sinon le défaut (`J.horairesDeLaSauvegarde`). Une entrée
 * invalide est refusée, avec le message de la page. Les quatre outils : simuler-journee, simuler-periode, caler-periode
 * (--travail), apprendre-calage ; chacun dit sur la sortie d'erreur les deux valeurs jouées et d'où vient chacune. Sans
 * l'entrée, la sortie est celle d'avant.
 * Unités, vols, plannings, rôles et heures fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const J = require('../moteur/journee.js');
const PE = require('../moteur/periode.js');
const PL = require('../moteur/planning.js');
const R = require('../moteur/reel.js');
const A = require('../moteur/apprendre.js');
const CO = require('../compagnies.js');
const T = require('../tableur.js');
const HV = require('../horaires-vols.js');
const F = require('./plan-rejoue-fictif.cjs');
const C17 = require('./calage-17-fictif.cjs');
const AF = require('./apprentissage-fictif.cjs');
const { simulerJournee } = require('../outils/simuler-journee.cjs');
const { simulerPeriode } = require('../outils/simuler-periode.cjs');
const { apprendreCalage } = require('../outils/apprendre-calage.cjs');

const OUTILS = path.join(__dirname, '..', 'outils');
const lancer = (outil, ...args) => spawnSync(process.execPath, [path.join(OUTILS, outil), ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
const entree = (decalage, delaiChargement) => ({ schema: HV.SCHEMA, version: HV.VERSION, decalage, delaiChargement });
/** Une sauvegarde, avec l'entrée des horaires des vols (ou sans, `h` absent). */
const avecHoraires = (s, h) => { const x = JSON.parse(JSON.stringify(s)); if (h) x.contenu[HV.CLE] = h; return x; };
const ligne = (dec, srcDec, delai, srcDelai) => 'Horaires des vols joués : décalage ' + dec + ' (' + srcDec + '), repas prêts ' + delai + ' min avant le départ (' + srcDelai + ').';

function dossierFictif() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-horaires-outils-'));
  return { f: nom => path.join(d, nom), ecrire: (nom, x) => { const f = path.join(d, nom); fs.writeFileSync(f, typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)); return f; },
    effacer: () => fs.rmSync(d, { recursive: true, force: true }) };
}

test('les horaires joués : options, sinon sauvegarde, sinon défaut, valeur par valeur ; une entrée invalide refusée', () => {
  const s = F.sauvegardeFictive(), avec = avecHoraires(s, entree(10, 50));
  const h = (sv, o) => J.horairesDeLaSauvegarde(sv, o);
  // Sans entrée : les options telles quelles (le même objet), et les défauts.
  const o = {};
  assert.equal(h(s, o).options, o, 'sans entrée : les options d’avant');
  assert.deepEqual(h(s, o).horaires, { decalage: { valeur: 0, source: 'défaut' }, delaiChargement: { valeur: 45, source: 'défaut' } });
  // Avec l'entrée : ses deux valeurs, les options complétées.
  assert.deepEqual(h(avec, {}), { options: { decalage: 10, delaiChargement: 50 },
    horaires: { decalage: { valeur: 10, source: 'sauvegarde' }, delaiChargement: { valeur: 50, source: 'sauvegarde' } } });
  // options.json l'emporte, valeur par valeur ; une valeur null ne compte pas.
  assert.deepEqual(h(avec, { delaiChargement: 60 }).horaires, { decalage: { valeur: 10, source: 'sauvegarde' }, delaiChargement: { valeur: 60, source: 'options' } });
  assert.deepEqual(h(avec, { decalage: -5 }).options, { decalage: -5, delaiChargement: 50 });
  assert.deepEqual(h(avec, { decalage: 0, delaiChargement: 45, modele: { rendement: 0.9 } }).options, { decalage: 0, delaiChargement: 45, modele: { rendement: 0.9 } });
  assert.deepEqual(h(avec, { decalage: null }).horaires.decalage, { valeur: 10, source: 'sauvegarde' }, 'null : la valeur de la sauvegarde');
  assert.deepEqual(h(s, { delaiChargement: 30 }).horaires, { decalage: { valeur: 0, source: 'défaut' }, delaiChargement: { valeur: 30, source: 'options' } });
  // Une entrée invalide : refusée, avec le message de la page (« Restaurer » le garde tel quel : il nomme sa partie).
  for (const [x, quoi] of [[entree(7, 50), 'un décalage hors du pas'], [entree(10, 5), 'un délai trop court'], [{ ...entree(10, 50), version: 2 }, 'une autre version'],
    [{ ...entree(10, 50), heure: 1 }, 'un champ inconnu'], ['10', 'pas une entrée']]) {
    let page; try { HV.lireEnveloppe(x); } catch (e) { page = e.message; }
    assert.match(page, /^horaires des vols : /, quoi);
    assert.throws(() => h(avecHoraires(s, x), {}), e => e.message === page, quoi + ' : refusée avec le message de la page');
    assert.throws(() => h(avecHoraires(s, x), { decalage: 0, delaiChargement: 45 }), e => e.message === page, quoi + ' : même quand options.json donne les deux valeurs');
  }
});

test('simuler-journee : la sauvegarde aux horaires réglés joue ses horaires ; options.json l’emporte ; sans l’entrée, la sortie d’avant', async () => {
  const d = dossierFictif();
  try {
    const s = F.sauvegardeFictive(), vols = d.ecrire('vols.csv', F.volsCsv());
    const sans = d.ecrire('sans.json', s), avec = d.ecrire('avec.json', avecHoraires(s, entree(10, 50)));
    const pret = CO.preparerSauvegarde(s, (await J.volsDuFichier(new File([fs.readFileSync(vols)], 'vols.csv'))));
    const jouee = o => JSON.stringify(J.jouer(J.argumentsDeLaJournee(pret.sauvegarde, pret.vols, o)));
    // Avec l'entrée : la journée de ses horaires, celle que joue la page réglée ainsi.
    const a = await simulerJournee(avec, vols, null);
    assert.equal(JSON.stringify(a.resultat), jouee({ decalage: 10, delaiChargement: 50 }), 'la journée aux horaires de la sauvegarde');
    assert.notEqual(JSON.stringify(a.resultat), jouee({}), 'pas celle des défauts');
    assert.deepEqual(a.journee.options, { decalage: 10, delaiChargement: 50 }, 'les options jouées');
    // options.json l'emporte, valeur par valeur.
    const b = await simulerJournee(avec, vols, d.ecrire('options.json', { delaiChargement: 60 }));
    assert.equal(JSON.stringify(b.resultat), jouee({ decalage: 10, delaiChargement: 60 }));
    assert.deepEqual(b.journee.options, { delaiChargement: 60, decalage: 10 });
    // Sans l'entrée : la sortie d'avant (les options lues, les défauts).
    const c = await simulerJournee(sans, vols, null);
    assert.equal(JSON.stringify(c.resultat), jouee({}));
    assert.deepEqual(c.journee.options, {});
    // La ligne écrite, et le JSON de la sortie standard.
    const r = lancer('simuler-journee.cjs', avec, vols, d.f('options.json'));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stderr.trim(), ligne('+10 min', 'sauvegarde', 60, 'options.json'));
    assert.equal(JSON.stringify(JSON.parse(r.stdout).resultat), JSON.stringify(b.resultat));
    assert.equal(lancer('simuler-journee.cjs', sans, vols).stderr.trim(), ligne('0 min', 'par défaut', 45, 'par défaut'));
    assert.match(lancer('simuler-journee.cjs', '--arguments', avec, vols).stderr, /décalage \+10 min \(sauvegarde\), repas prêts 50 min/);
    // Une entrée invalide : la journée n'est pas jouée, le message de la page.
    const faux = d.ecrire('faux.json', avecHoraires(s, entree(-65, 50)));
    const k = lancer('simuler-journee.cjs', faux, vols);
    assert.equal(k.status, 1);
    assert.equal(k.stdout, '');
    assert.equal(k.stderr.trim(), 'Journée non jouée : horaires des vols : le décalage doit aller de −60 min à +60 min, par pas de 5 min.');
  } finally { d.effacer(); }
});

test('simuler-periode : la période et chacune de ses journées jouent les horaires de la sauvegarde', async () => {
  const d = dossierFictif();
  try {
    const s = F.sauvegardeFictive(), csv = d.ecrire('vols-dates.csv', F.volsDatesCsv(3));
    const avec = d.ecrire('avec.json', avecHoraires(s, entree(-5, 30)));
    const p = await simulerPeriode(avec, csv, null, {});
    assert.deepEqual(p.periode.options, { decalage: -5, delaiChargement: 30 });
    const vols = await J.volsDuFichier(new File([fs.readFileSync(csv)], 'vols-dates.csv'));
    const pret = CO.preparerSauvegarde(s, vols);
    const attendue = PE.depuisSauvegarde(pret.sauvegarde, pret.vols, { decalage: -5, delaiChargement: 30 }, {});
    assert.equal(JSON.stringify(p.bilan), JSON.stringify(attendue.bilan), 'le bilan aux horaires de la sauvegarde');
    assert.ok(p.journees.every(j => j.options.decalage === -5 && j.options.delaiChargement === 30), 'chaque journée se rejoue seule avec les mêmes');
    const r = lancer('simuler-periode.cjs', avec, csv, d.ecrire('options.json', { decalage: 15 }), '--sans-detail');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stderr.split('\n')[0], ligne('+15 min', 'options.json', 30, 'sauvegarde'));
    assert.deepEqual(JSON.parse(r.stdout).periode.options, { decalage: 15, delaiChargement: 30 });
    // Sans l'entrée : les options lues, telles quelles.
    const sans = await simulerPeriode(d.ecrire('sans.json', s), csv, null, {});
    assert.deepEqual(sans.periode.options, {});
    assert.equal(JSON.stringify(sans.bilan), JSON.stringify(PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {}).bilan));
  } finally { d.effacer(); }
});

/** Quatre semaines fictives de l'unité de non-régression, le Montage au planning chaque jour ; un réel fabriqué. */
function rejeuFictif() {
  const S = F.S, unite = J.uniteDeLaSauvegarde(S.sauvegarde, S.options), noms = J.argumentsDeLUnite(unite, S.args.vols, {}).noms;
  const pourLire = { services: Object.entries(noms).map(([id, nom]) => ({ id, nom })), ateliers: unite.etat.ateliers };
  const jours = PE.joursEntre('2026-09-07', '2026-10-04');
  const v = jours.flatMap((d, i) => S.args.vols.filter((x, k) => x.sens !== 'DEP' || (k + i) % 4 !== 0).map(x => ({ ...x, date: d })));
  const planning = 'date;service;equipe;debut;fin;personnes;jour\n' + jours.flatMap((d, i) => [d + ';Montage;Montage;03:00;10:00;' + (6 + (i % 3)) + ';0',
    d + ';Montage;Montage EST;06:00;12:00;2;0', d + ';Montage;Robot;03:00;11:00;2;0']).join('\n') + '\n';
  const pl = PL.lireFichier('planning.csv', planning, pourLire);
  const vrai = PE.simulerPeriode(unite, v, { delaiChargement: 45, planning: pl, facteurs: { prepa: 1.3 } }).bilan;
  const reel = 'date;role;heures_titulaires;heures_interim;heures_supp\n' + vrai.joursTravail.filter(w => w.complet)
    .map(w => [w.date, 'Monteur', 56, 0, (((w.services.prepa || {}).heuresSup || 0) + ((w.services.prepa || {}).heuresSupOffice || 0)) / 60].join(';')).join('\n') + '\n';
  return { v, planning, reel, correspondance: { lignes: [{ nom: 'Montage', roles: ['Monteur'], services: ['prepa'] }] } };
}

test('caler-periode --travail : les horaires de la période lue, sinon ceux de la sauvegarde', async () => {
  const d = dossierFictif(), x = rejeuFictif();
  try {
    const volsCsv = d.ecrire('vols.csv', 'date,vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML\n'
      + x.v.map(v => [v.date, v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? F.hh(v.std) : '', v.sens === 'RET' ? F.hh(v.sta) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',')).join('\n') + '\n');
    const sans = d.ecrire('sans.json', F.S.sauvegarde), avec = d.ecrire('avec.json', avecHoraires(F.S.sauvegarde, entree(60, 50)));
    const planning = d.ecrire('planning.csv', x.planning), reel = d.ecrire('reel.csv', x.reel), corr = d.ecrire('correspondance.json', x.correspondance);
    const r = lancer('simuler-periode.cjs', sans, volsCsv, d.ecrire('options.json', F.S.options), '--sans-detail', '--planning', planning);
    assert.equal(r.status, 0, r.stderr);
    const periode = d.ecrire('periode.json', r.stdout);
    assert.deepEqual(JSON.parse(r.stdout).periode.options, { delaiChargement: 45 });
    // Le délai vient de la période lue ; le décalage, de la sauvegarde.
    const c = lancer('caler-periode.cjs', periode, reel, corr, '--travail', avec, volsCsv, planning);
    assert.equal(c.status, 0, c.stderr);
    assert.ok(c.stderr.includes(ligne('+60 min', 'sauvegarde', 45, 'période lue')), c.stderr);
    // Le même calage du travail que celui d'une période qui porte ces horaires, sur la sauvegarde sans l'entrée.
    const p2 = JSON.parse(r.stdout); p2.periode.options = { delaiChargement: 45, decalage: 60 };
    const c2 = lancer('caler-periode.cjs', d.ecrire('periode-2.json', p2), reel, corr, '--travail', sans, volsCsv, planning);
    assert.equal(c2.status, 0, c2.stderr);
    assert.ok(c2.stderr.includes(ligne('+60 min', 'période lue', 45, 'période lue')), c2.stderr);
    assert.deepEqual(JSON.parse(c.stdout).travail, JSON.parse(c2.stdout).travail, 'le même calage du travail');
    // Ce que le calage du travail rejoue : la période à ces horaires (moteur/calage-travail.js, ses options).
    const CT = require('../moteur/calage-travail.js'), { calerLeTravail } = require('../outils/caler-periode.cjs'), vrai = CT.calerTravail, vus = [];
    CT.calerTravail = x => { vus.push(x.options); return vrai(x); };
    try {
      const controle = R.controler(R.lireReel([{ nom: 'Réel', lignes: T.lireCsv(x.reel) }]));
      const t = await calerLeTravail(JSON.parse(r.stdout), { sauvegarde: avec, vols: volsCsv, planning }, controle, x.correspondance);
      assert.deepEqual(vus, [{ delaiChargement: 45, decalage: 60 }]);
      assert.deepEqual(t.horaires, { decalage: { valeur: 60, source: 'sauvegarde' }, delaiChargement: { valeur: 45, source: 'options' } });
    } finally { CT.calerTravail = vrai; }
    // Sans --travail, l'outil ne joue rien : il ne dit pas d'horaires.
    assert.ok(!lancer('caler-periode.cjs', periode, reel, corr).stderr.includes('Horaires des vols joués'));
  } finally { d.effacer(); }
});

test('apprendre-calage : sur une sauvegarde aux horaires réglés, la signature de la page réglée ainsi', async () => {
  const d = dossierFictif();
  try {
    const s = avecHoraires(C17.sauvegarde(), entree(10, 50));
    const pret = CO.preparerSauvegarde(C17.sauvegarde(), C17.vols()), bilan = PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {}).bilan;
    const xlsx = d.ecrire('classeur.xlsx', Buffer.from(T.ecrireClasseur([{ nom: 'Vols', lignes: T.lireCsv(C17.volsCsv()) }, { nom: 'Heures', lignes: AF.heuresDuBilan(bilan) }])));
    const r = await apprendreCalage(d.ecrire('avec.json', s), xlsx, { correspondance: d.ecrire('correspondance.json', AF.CORRESPONDANCE), date: '2026-12-01T08:00:00.000Z' });
    assert.deepEqual(r.horaires, { decalage: { valeur: 10, source: 'sauvegarde' }, delaiChargement: { valeur: 50, source: 'sauvegarde' } });
    // La page signe un calage avec ses horaires (calage-page.js : `options` → { delaiChargement, decalage }).
    const page = o => A.signatureDuCalage(s, [], { correspondance: AF.CORRESPONDANCE, options: o }).parties;
    const outil = r.resultat.signature.parties;
    assert.equal(outil.unite, page({ delaiChargement: 50, decalage: 10 }).unite, 'la signature de la page aux mêmes horaires');
    assert.equal(outil.autres, page({ delaiChargement: 50, decalage: 10 }).autres);
    assert.notEqual(outil.unite, page({ delaiChargement: 45, decalage: 0 }).unite, 'pas celle des défauts');
    assert.equal(r.calage.signature.empreinte, r.resultat.signature.empreinte);
  } finally { d.effacer(); }
});
