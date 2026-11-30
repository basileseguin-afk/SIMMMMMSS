/* Évolution 27 (b) — une commande fixe ne passe pas forcément au handling, au camion et à la plonge. Une compagnie « Fixe,
 * sans vol » a deux cases, cochées au départ : « Part en camion » et « Revient à la plonge ». Décochée, « Part en camion » :
 * ses départs fixes ne passent ni au handling ni au camion (une cantine sur place) ; leur préparation ne change pas.
 * Décochée, « Revient à la plonge » : ils ne ramènent rien à la plonge. Les départs fixes portent ces réglages depuis la
 * préparation des vols (compagnies.js) ; le moteur les lit. Les deux cochées : le résultat de d5d2883, relevé par
 * tests/depart-par-compagnie-fictif.cjs sur ce commit. Évolution 28 (c) : « Part en camion » se range dans
 * `sansChargement` (tests/camion-sans-chargement.test.cjs). Unité, vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../ateliers.js');
const C = require('../compagnies.js');
const G = require('../compagnies-gestes.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');
const H = require('./depart-par-compagnie-fictif.cjs');

const D5D2883 = {
  fixe: 'e62779e54817eab9fa6e857492d0f842a05c67ce54a47b8a255cfdf19d8a46fb',
  fixe24h: '095ef727c3c73d5aae217a53de67ce29cb5cd9fc9fa28aa4265861202c96fcb8'
};
const CSV = F.volsDatesCsv(2, '2031-03-03');
const json = x => JSON.parse(JSON.stringify(x));
const etatDe = s => A.valider(s.contenu['ory-ateliers-v1']);
/** Les lots d'une journée qui parlent de CANTINE : sa préparation, son chargement, son retour à la plonge. */
const deCantine = r => r.lots.filter(l => /CANTINE/.test([l.nom, l.vol, l.retourVol, ...(l.classes || [])].join(' ')));
const preparation = r => ({ commande: r.parClasse['CANTINE/YC'], lots: deCantine(r).filter(l => !l.handling && !l.retourVol) });
const aLaPlonge = r => ((r.plonge && r.plonge.retours) || []).filter(x => /CANTINE/.test(x.vol)).map(x => x.vol);

test('une compagnie fixe, les deux cases cochées : le résultat de d5d2883, octet pour octet', async () => {
  assert.equal(H.empreinte((await H.periode(H.cantine(), CSV)).texte), D5D2883.fixe, 'handling par créneaux et camions');
  assert.equal(H.empreinte((await H.periode(H.cantine({}, H.en24h), CSV)).texte), D5D2883.fixe24h, 'handling 24 h/24');
  // Cochées à la main dans un fichier (`true`) : la même chose qu'absentes.
  assert.equal((await H.periode(H.cantine({ camion: true, plonge: true }), CSV)).texte, (await H.periode(H.cantine(), CSV)).texte);
});

test('« Part en camion » décoché : ses départs absents du handling et du camion, sa préparation inchangée, les autres vols chargés', async () => {
  const avec = await H.periode(H.cantine(), CSV), sans = await H.periode(H.cantine({ camion: false }), CSV);
  // Une compagnie qu'aucun handling ne charge, et c'est voulu (évolution 21 e) : le même résultat, champ par champ.
  const voulue = await H.periode(H.cantine({}, st => { st.ateliers.find(a => a.id === 'h').compagnies = ['NORD', 'SUD', 'EST', 'OUEST']; st.sansChargement = ['CANTINE']; }), CSV);
  for (const j of [0, 1]) {
    const a = avec.journees[j], s = sans.journees[j];
    assert.ok(a.lots.some(l => l.handling && l.vol === 'CANTINE-FIXE'), 'cochée : le handling la charge');
    assert.ok(!s.lots.some(l => l.handling && l.vol === 'CANTINE-FIXE'), 'décochée : aucun handling');
    assert.ok(!s.anomalies.some(x => /CANTINE/.test(x.message)), 'et rien à signaler');
    assert.deepEqual(json(preparation(s)), json(preparation(a)), 'sa préparation : la même commande, les mêmes lots, la même échéance');
    const charges = r => new Set(r.lots.filter(l => l.handling).map(l => l.vol));
    assert.deepEqual([...charges(s)].sort(), [...charges(a)].filter(v => v !== 'CANTINE-FIXE').sort(), 'chaque autre vol est chargé');
    assert.equal(JSON.stringify(s), JSON.stringify(voulue.journees[j]), 'comme une compagnie que l’on ne charge pas en camion');
  }
  // Au handling 24 h/24 : ni tournée, ni avion à décharger ; son sale revient par la règle des retours (J+1).
  const a24 = await H.periode(H.cantine({}, H.en24h), CSV), s24 = await H.periode(H.cantine({ camion: false }, H.en24h), CSV);
  assert.deepEqual(a24.journees[0].vols.filter(v => v.id === 'CANTINE-FIXE').map(v => !!v.dechargement), [true]);
  assert.deepEqual(s24.journees[0].vols.filter(v => /CANTINE/.test(v.id)), [], 'aucune tournée ne la prend');
  assert.deepEqual(json(preparation(s24.journees[0])), json(preparation(a24.journees[0])), 'sa préparation, au handling 24 h/24 aussi');
  assert.deepEqual(s24.journees.map(aLaPlonge), [['CANTINE-FIXE (J-1)'], ['CANTINE-FIXE (J-1)']], 'elle revient à la plonge (la case est cochée)');
});

test('« Revient à la plonge » décoché : rien d’elle à la plonge', async () => {
  const avec = await H.periode(H.cantine(), CSV), sans = await H.periode(H.cantine({ plonge: false }), CSV);
  assert.deepEqual(avec.journees.map(aLaPlonge), [['CANTINE-FIXE (J-1)'], ['CANTINE-FIXE (J-1)']], 'cochée : son sale revient (J+1)');
  assert.deepEqual(sans.journees.map(aLaPlonge), [[], []], 'décochée : rien');
  assert.ok(sans.journees.every(r => !deCantine(r).some(l => l.retourVol)), 'aucun lot de plonge');
  assert.ok(sans.journees.every(r => r.lots.some(l => l.handling && l.vol === 'CANTINE-FIXE')), 'elle part toujours en camion');
  // Au handling 24 h/24 : l'avion est déchargé, rien n'en arrive à la plonge.
  const s24 = await H.periode(H.cantine({ plonge: false }, H.en24h), CSV);
  assert.deepEqual(s24.journees[0].vols.filter(v => v.id === 'CANTINE-FIXE').map(v => !!v.dechargement), [true]);
  assert.deepEqual(s24.journees.map(aLaPlonge), [[], []]);
  assert.ok(s24.journees.every(r => !deCantine(r).some(l => l.retourVol)));
});

test('les deux cases décochées : ni handling, ni camion, rien à la plonge ; sa préparation inchangée', async () => {
  for (const f of [undefined, H.en24h]) {
    const avec = await H.periode(H.cantine({}, f), CSV), sans = await H.periode(H.cantine({ camion: false, plonge: false }, f), CSV);
    for (const j of [0, 1]) {
      const a = avec.journees[j], s = sans.journees[j];
      assert.ok(!s.lots.some(l => l.handling && l.vol === 'CANTINE-FIXE'), 'aucun handling');
      assert.deepEqual((s.vols || []).filter(v => /CANTINE/.test(v.id)), [], 'aucune tournée, aucun camion');
      assert.deepEqual(aLaPlonge(s), [], 'rien à la plonge');
      assert.ok(!deCantine(s).some(l => l.retourVol), 'aucun lot de plonge');
      assert.ok(!s.anomalies.some(x => /CANTINE/.test(x.message)), 'rien à signaler');
      assert.deepEqual(json(preparation(s)), json(preparation(a)), 'sa préparation');
    }
  }
});

test('les deux cases s’enregistrent ; l’aller-retour de la sauvegarde les garde ; une sauvegarde d’avant les a cochées', () => {
  // Évolution 28 (c) : « Part en camion » décochée se range dans `sansChargement`, plus dans la liste.
  const avec = etatDe(H.cantine({ camion: false, plonge: false }));
  assert.deepEqual(avec.compagnies.find(c => c.nom === 'CANTINE'), { nom: 'CANTINE', classes: ['YC'], fixe: { YC: { quantite: 80, jours: [1, 2, 3, 4, 5], heure: '11:30' } },
    plonge: false });
  assert.deepEqual(avec.sansChargement, ['CANTINE']);
  assert.deepEqual(A.valider(json(avec)), avec, 'l’aller-retour garde les deux cases');
  // Une sauvegarde d'avant : rien d'écrit, les deux cochées ; ses départs fixes, tels qu'avant.
  const avant = etatDe(H.cantine());
  assert.deepEqual(Object.keys(avant.compagnies.find(c => c.nom === 'CANTINE')), ['nom', 'classes', 'fixe']);
  const vols = UI.parseFlights(CSV, { eta: true, spmlParCabine: true, date: true });
  const departs = e => C.preparerVols(vols, e).filter(v => v.cie === 'CANTINE');
  assert.deepEqual(departs(avant).map(v => Object.keys(v).includes('camion') || Object.keys(v).includes('plonge')), [false, false]);
  assert.deepEqual(departs(avec).map(v => [v.id, v.camion, v.plonge]), [['CANTINE-FIXE', false, false], ['CANTINE-FIXE', false, false]]);
  // Une valeur fausse refuse la liste en disant quoi corriger ; une compagnie avec des vols ne les garde pas.
  assert.throws(() => C.lire([{ nom: 'CANTINE', classes: ['YC'], fixe: {}, camion: 'non' }]), /CANTINE : « Part en camion » est cochée ou non/);
  assert.deepEqual(C.lire([{ nom: 'NORD', classes: ['YC'], camion: false }]), [{ nom: 'NORD', classes: ['YC'] }]);
});

test('les gestes : décocher écrit `false` (« Part en camion » : `sansChargement`), recocher l’efface ; « Avec des vols » retire les deux cases', () => {
  const e0 = etatDe(H.cantine()), cie = e => e.compagnies.find(c => c.nom === 'CANTINE');
  const e1 = G.reglerDepart(e0, [], 'cantine', { camion: false });
  assert.deepEqual([cie(e1).camion, e1.sansChargement], [undefined, ['CANTINE']], 'évolution 28 (c) : dans `sansChargement`');
  assert.equal('plonge' in cie(e1), false);
  const e2 = G.reglerDepart(e1, [], 'CANTINE', { plonge: false, camion: true });
  assert.deepEqual([cie(e2).camion, cie(e2).plonge, e2.sansChargement], [undefined, false, undefined]);
  assert.equal(e0.compagnies.find(c => c.nom === 'CANTINE').camion, undefined, 'rien n’est modifié en place');
  assert.equal(e0.sansChargement, undefined);
  assert.throws(() => G.reglerDepart(e0, [], 'NORD', { camion: false }), /NORD n’a pas de commandes fixes/);
  assert.throws(() => G.reglerDepart(e0, [], 'CANTINE', { camion: 'non' }), /se cochent ou se décochent/);
  const vols = G.typeDeCommandes(e2, [], 'CANTINE', false);
  assert.deepEqual(cie(vols), { nom: 'CANTINE', classes: ['YC'] }, '« Avec des vols » : ni commandes fixes, ni les deux cases');
  assert.deepEqual(cie(G.typeDeCommandes(vols, [], 'CANTINE', true)), { nom: 'CANTINE', classes: ['YC'], fixe: {} }, 'de nouveau fixe : cochées');
});
