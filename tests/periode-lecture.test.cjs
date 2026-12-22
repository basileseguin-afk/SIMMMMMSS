/* Évolution 39 — ce que la page « Période » lit (periode-lecture.js) : la phrase de la page, les jours prêts à lire et leur
 * état, les quatre chiffres, les jours à regarder, le calendrier, « Par service », « Jour par jour », « Avant et après
 * calage ». Chaque nombre est celui du bilan de la période ou de `prevuDesJours` : la page ne calcule rien de neuf.
 * Une période fictive (tests/periode-vues-fictif.cjs) : l'unité fictive, des vols fictifs ; aucune donnée de l'unité. */
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../periode-lecture.js');
const PV = require('../periode-vue.js');
const AP = require('../moteur/apprendre.js');
const T = require('./periode-vues-fictif.cjs');

const B = T.bilan(T.sauvegardeVariee(), T.volsVariesCsv(31, '2031-03-01'));
const DEUX = T.bilan(T.sauvegardeVariee(), T.volsVariesCsv(45, '2031-03-01'));
const complets = b => b.joursTravail.filter(w => w.complet);
const moyenne = l => l.reduce((n, x) => n + x, 0) / l.length;

test('la phrase de la page dit la période, en moins de douze mots', () => {
  assert.equal(L.phraseDeLaPeriode({ debut: '2031-03-01', fin: '2031-03-31', jours: 31 }), 'Mars 2031 : 31 journées de vols, du 01/03 au 31/03.');
  assert.equal(L.phraseDeLaPeriode({ debut: '2031-03-01', fin: '2031-04-14', jours: 45 }), 'Mars à avril 2031 : 45 journées de vols, du 01/03 au 14/04.');
  assert.equal(L.phraseDeLaPeriode({ debut: '2030-12-20', fin: '2031-01-14', jours: 26 }), 'Décembre 2030 à janvier 2031 : 26 journées de vols, du 20/12 au 14/01.');
  assert.equal(L.phraseDeLaPeriode({ debut: '2031-03-03', fin: '2031-03-03', jours: 1 }), 'Mars 2031 : 1 journée de vols, le 03/03.');
  assert.ok(L.phraseDeLaPeriode({ debut: '2031-03-01', fin: '2031-03-31', jours: 31 }).split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length < 12);
});

test('les jours : un par jour de travail, ses personnes et son état ; le pire l’emporte', () => {
  const j = L.joursDe(B, { vols: d => (d === '2031-03-04' ? 7 : null) });
  assert.equal(j.length, B.joursTravail.length);
  j.forEach((x, i) => {
    const w = B.joursTravail[i];
    assert.deepEqual([x.date, x.complet, x.personnes, x.heuresSup, x.retards], [w.date, w.complet, w.total.personnes, w.total.heuresSup || 0, w.total.commandesEnRetard || 0]);
  });
  // Évolution 54 (c) : le samedi, le « Montage » de l'unité variée ne finit jamais cinq commandes ; ces jours prennent l'état « jamais-finies ».
  assert.deepEqual(new Set(j.map(x => x.etat)), new Set(['incomplet', 'retards', 'heures-sup', 'sans-souci', 'jamais-finies']), 'la période fictive a les cinq états');
  assert.equal(j.find(x => x.date === '2031-03-04').vols, 7);
  assert.equal(L.etatDuJour({ complet: true, jamais: 1, retards: 2, heuresSup: 90 }), 'jamais-finies');
  assert.equal(L.etatDuJour({ complet: true, retards: 2, heuresSup: 90 }), 'retards');
  assert.equal(L.etatDuJour({ complet: true, retards: 0, heuresSup: 90 }), 'heures-sup');
  assert.equal(L.etatDuJour({ complet: true, retards: 0, heuresSup: 0 }), 'sans-souci');
  assert.equal(L.etatDuJour({ complet: false, retards: 3, heuresSup: 0 }), 'incomplet');
  assert.deepEqual(j.filter(x => x.weekEnd).map(x => x.date).slice(0, 3), ['2031-03-01', '2031-03-02', '2031-03-08']);
});

test('les quatre chiffres sont ceux du bilan, sur les jours complets', () => {
  const c = L.chiffres(L.joursDe(B));
  const p = complets(B).map(w => w.total.personnes);
  assert.ok(Math.abs(c.personnes.moyenne - B.periode.moyenne.personnes) < 1e-9, 'la moyenne : celle de la période du bilan');
  assert.deepEqual([c.personnes.min, c.personnes.max, c.personnes.jours], [Math.min(...p), Math.max(...p), p.length]);
  const pic = complets(B).find(w => w.total.personnes === Math.max(...p));
  assert.deepEqual([c.pic.date, c.pic.personnes], [pic.date, pic.total.personnes], 'le jour le plus chargé : le premier au plus haut');
  assert.ok(Math.abs(c.heuresSup.total - B.periode.total.heuresSup) < 1e-6, 'les heures sup : le total de la période');
  assert.equal(c.retards.total, B.periode.total.commandesEnRetard, 'les commandes en retard : le total de la période');
  assert.equal(c.heuresSup.jours, complets(B).filter(w => w.total.heuresSup > 0).length);
  assert.equal(c.retards.jours, complets(B).filter(w => w.total.commandesEnRetard > 0).length);
});

test('les jours à regarder : des commandes jamais finies d’abord, puis des retards, puis le plus d’heures sup, puis le plus chargé', () => {
  const r = L.joursARegarder(L.joursDe(B));
  assert.equal(r.length, 3);
  const tri = complets(B).slice().sort((x, y) => (y.total.commandesJamaisFinies || 0) - (x.total.commandesJamaisFinies || 0)
    || y.total.commandesEnRetard - x.total.commandesEnRetard || y.total.heuresSup - x.total.heuresSup
    || y.total.personnes - x.total.personnes || x.date.localeCompare(y.date));
  assert.deepEqual(r.map(x => x.date), tri.slice(0, 3).map(w => w.date));
  // Évolution 54 (c) : les samedis de l'unité variée ont des commandes jamais finies ; ils passent devant.
  assert.deepEqual(r.map(x => x.raison), ['jamais-finies', 'jamais-finies', 'jamais-finies']);
  assert.ok(L.joursARegarder(L.joursDe(B).map(x => ({ ...x, jamais: 0 }))).every(x => x.raison === 'retards'), 'sans elles : des retards');
  const sans = [{ date: 'a', complet: true, retards: 0, heuresSup: 0, personnes: 3 }, { date: 'b', complet: true, retards: 0, heuresSup: 30, personnes: 2 },
    { date: 'c', complet: false, retards: 9, heuresSup: 0, personnes: 9 }, { date: 'd', complet: true, retards: 0, heuresSup: 0, personnes: 5 }];
  assert.deepEqual(L.joursARegarder(sans).map(x => x.date + ':' + x.raison), ['b:heures-sup', 'd:charge', 'a:charge'], 'un jour incomplet n’y entre pas');
});

test('le calendrier : des semaines du lundi au dimanche, la moyenne de chaque jour de la semaine', () => {
  const j = L.joursDe(B), c = L.calendrier(j, '2031-03');
  assert.equal(c.nom, 'Mars 2031');
  assert.ok(c.semaines.every(s => s.length === 7));
  assert.deepEqual(c.semaines[0].map(p => p && p.numero), [null, null, null, null, null, 1, 2], 'le 1er mars 2031 est un samedi');
  assert.equal(c.semaines.flat().filter(Boolean).length, 31);
  for (let r = 0; r < 7; r++) {
    const l = j.filter(x => x.complet && x.date.startsWith('2031-03') && L.rangDansLaSemaine(x.date) === r).map(x => x.personnes);
    assert.ok(Math.abs(c.moyennes[r] - moyenne(l)) < 1e-9, L.SEMAINE[r]);
  }
  assert.deepEqual(L.moisDeLaPeriode({ debut: '2031-03-01', fin: '2031-04-14' }), ['2031-03', '2031-04']);
  assert.deepEqual(L.moisDeLaPeriode({ debut: '2030-12-20', fin: '2031-01-14' }), ['2030-12', '2031-01']);
});

test('« Par service » : les moyennes et les totaux des lignes de cumul d’avant, par mois et sur la période', () => {
  const services = PV.servicesOrdonnes(B);
  for (const m of PV.MESURES.filter(x => !x.office)) {
    const ps = L.parService(B, m, services, null), cumuls = PV.lignesDeCumul(B, m).filter(l => !l.mois);
    const moy = cumuls.find(l => l.moyenne), tot = cumuls.find(l => !l.moyenne);
    assert.equal(ps.unite.moyenne, PV.valeurUnite(m, moy.jours, moy), m.id + ' : la moyenne de l’unité');
    for (const s of ps.services) assert.equal(s.moyenne, PV.valeurService(m, s.id, moy), m.id + ' : ' + s.nom);
    if (m.personnes) assert.equal(ps.unite.total, null, m.id + ' : des personnes ne s’additionnent pas');
    else assert.equal(ps.unite.total, PV.valeurUnite(m, tot.jours, tot), m.id + ' : le total de l’unité');
    assert.equal(ps.unite.serie.length, B.joursTravail.length);
  }
  const m = PV.MESURES[0], ps = L.parService(B, m, services, null);
  assert.equal(ps.unite.heuresSup, B.periode.total.heuresSup);
  assert.equal(ps.unite.retards, B.periode.total.commandesEnRetard);
  for (const s of ps.services) assert.equal(s.retards, (B.periode.total.services[s.id] || {}).commandesEnRetard || 0, s.nom);
  // Deux mois : le choix d'un mois prend son bloc du bilan.
  assert.deepEqual(L.moisAuChoix(DEUX), ['2031-03', '2031-04']);
  assert.deepEqual(L.moisAuChoix(B), [], 'un seul mois : pas de choix');
  const avril = L.parService(DEUX, m, PV.servicesOrdonnes(DEUX), '2031-04'), bloc = DEUX.mois.find(x => x.mois === '2031-04');
  assert.equal(avril.unite.moyenne, bloc.moyenne.personnes);
  assert.ok(avril.unite.serie.every(p => p.date.startsWith('2031-04')));
});

test('« Jour par jour » : les choix « Montrer » et « Service », la marque au-dessus ou en dessous de la moyenne', () => {
  const j = L.joursDe(B), tous = L.jourParJour(B, j);
  assert.equal(tous.lignes.length, j.length);
  const repere = Math.round(tous.moyenne);
  for (const l of tous.lignes) assert.equal(l.marque, !l.complet || l.personnes === repere ? null : l.personnes > repere ? 'dessus' : 'dessous', l.date);
  assert.ok(L.jourParJour(B, j, { montrer: 'retards' }).lignes.every(l => l.retards > 0));
  assert.ok(L.jourParJour(B, j, { montrer: 'heures-sup' }).lignes.every(l => l.heuresSup > 0));
  const s = PV.servicesOrdonnes(B).find(x => x.nom === 'Montage'), m = L.jourParJour(B, j, { service: s.id });
  m.lignes.forEach(l => {
    const w = B.joursTravail.find(x => x.date === l.date).services[s.id] || {};
    assert.deepEqual([l.personnes, l.heuresSup, l.retards, l.p10], [w.personnes ?? null, w.heuresSup || 0, w.commandesEnRetard || 0, null], l.date);
  });
});

test('« Avant et après calage » : les moyennes de `prevuDesJours` sur les jours complets, et les critères lus dans les seuils du moteur', () => {
  const prevu = { unite: B.joursTravail.map((w, i) => ({ date: w.date, simule: 30 + (i % 3), prevu: 28 + (i % 2), p10: 26, p90: 31 })),
    lignes: [{ nom: 'Groupe A', jours: B.joursTravail.map(w => ({ date: w.date, simule: 10, prevu: 9 })) }, { nom: 'Groupe B', jours: B.joursTravail.map(w => ({ date: w.date, simule: 20, prevu: 21 })) }] };
  const x = L.avantApres(B, prevu, [{ date: '2031-03-04', reel: 33 }]), ici = B.joursTravail.map((w, i) => (w.complet ? i : -1)).filter(i => i >= 0);
  assert.ok(Math.abs(x.tel - moyenne(ici.map(i => prevu.unite[i].simule))) < 1e-9);
  assert.ok(Math.abs(x.cale - moyenne(ici.map(i => prevu.unite[i].prevu))) < 1e-9);
  assert.ok(Math.abs(x.ecart - (x.cale - x.tel)) < 1e-9 && Math.abs(x.part - x.ecart / x.tel) < 1e-9);
  assert.deepEqual(x.groupes.map(g => [g.nom, g.tel, g.cale, g.ecart]), [['Groupe A', 10, 9, -1], ['Groupe B', 20, 21, 1]]);
  assert.equal(x.jours.find(d => d.date === '2031-03-04').reel, 33);
  const j = L.joursDe(B, { prevu });
  assert.equal(j[3].cale, 28 + (3 % 2), 'avec un calage : le prévu calé, arrondi comme dans la Synthèse');
  assert.deepEqual([j[3].p10, j[3].p90], [26, 31]);
  const c = L.criteres({ criteres: [{ code: 'ecart', valeur: 0.031, tient: true }, { code: 'biais', valeur: -0.05, tient: false }, { code: 'bande', valeur: 0.8, tient: true }] });
  assert.deepEqual(c.map(k => k.zone), [[0, AP.SEUILS.ecart], [-AP.SEUILS.biais, AP.SEUILS.biais], AP.SEUILS.bande], 'les zones admises : les seuils du moteur');
  assert.deepEqual(c.map(k => [k.code, k.valeur, k.tient]), [['ecart', 0.031, true], ['biais', -0.05, false], ['bande', 0.8, true]]);
  assert.ok(c.every(k => k.echelle[0] <= Math.min(k.zone[0], k.valeur) && k.echelle[1] >= Math.max(k.zone[1], k.valeur)), 'l’échelle contient la zone et la valeur');
  assert.equal(L.avantApres(B, null), null);
  assert.deepEqual(L.criteres(null).map(k => k.valeur), [null, null, null], 'un verdict absent : rien de mesuré');
});

/* RETOUCHE 51.1 (a) — avec un calage, le calcul reste le premier chiffre ; le prévu calé vient en second. */
test('RETOUCHE 51.1 (a) : avec un calage, les personnes restent le calcul ; le prévu calé, arrondi, et sa fourchette à côté', () => {
  const prevu = { unite: B.joursTravail.map((w, i) => ({ date: w.date, simule: 1 + (i % 3) / 10, prevu: 3.4 + (i % 4) / 3, p10: 2.6, p90: 5.2 })), lignes: [] };
  const sans = L.joursDe(B), avec = L.joursDe(B, { prevu });
  const calcul = x => [x.date, x.complet, x.personnes, x.calcul, x.heuresSup, x.retards, x.etat];
  assert.deepEqual(avec.map(calcul), sans.map(calcul), 'les personnes, l’état, les heures sup, les retards : ceux du calcul, avec ou sans calage');
  avec.forEach((x, i) => {
    assert.equal(x.personnes, B.joursTravail[i].total.personnes, x.date);
    assert.deepEqual([x.cale, x.p10, x.p90], [Math.round(prevu.unite[i].prevu), 3, 5], x.date + ' : le prévu calé et sa fourchette, en personnes entières');
  });
  assert.ok(sans.every(x => x.cale === null && x.p10 === null && x.p90 === null), 'sans calage, pas de prévu calé');
  // Les quatre chiffres : ceux du calcul, avec ou sans calage ; avec un calage, le prévu calé en plus.
  const cs = L.chiffres(sans), ca = L.chiffres(avec);
  assert.deepEqual([ca.personnes, ca.pic, ca.heuresSup, ca.retards], [cs.personnes, cs.pic, cs.heuresSup, cs.retards]);
  assert.equal(cs.cale, null);
  const ici = B.joursTravail.map((w, i) => (w.complet ? i : -1)).filter(i => i >= 0), r = ici.map(i => Math.round(prevu.unite[i].prevu));
  assert.ok(Math.abs(ca.cale.moyenne - moyenne(r)) < 1e-9, 'la moyenne du prévu calé arrondi, sur les jours complets');
  assert.deepEqual([ca.cale.min, ca.cale.max, ca.cale.jours], [Math.min(...r), Math.max(...r), r.length]);
  // Les jours à regarder et le calendrier ne bougent pas.
  assert.deepEqual(L.joursARegarder(avec).map(calcul), L.joursARegarder(sans).map(calcul));
  assert.deepEqual(L.calendrier(avec, '2031-03').moyennes, L.calendrier(sans, '2031-03').moyennes);
  // « Jour par jour » : les personnes du calcul, leur marque ; le prévu calé et sa fourchette pour l'unité, pas pour un service.
  const jp = L.jourParJour(B, avec), js = L.jourParJour(B, sans);
  assert.deepEqual(jp.lignes.map(l => [l.personnes, l.marque]), js.lignes.map(l => [l.personnes, l.marque]));
  assert.deepEqual(jp.lignes.map(l => l.cale), avec.map(x => x.cale));
  const s = PV.servicesOrdonnes(B)[0];
  assert.ok(L.jourParJour(B, avec, { service: s.id }).lignes.every(l => l.cale === null && l.p10 === null), 'un service : pas de prévu calé');
});

/* Évolution 46 (b) — la seconde ligne du premier chiffre perd sa plage : « d'après les heures réelles : N ETP », suivie de
 * « , calage partiel » si le calage ne couvre qu'une partie des services ; la fourchette ne se lit que dans la bulle d'un jour. */
test('évolution 46 (b) : la seconde ligne dit le prévu calé en ETP, sans plage, et « calage partiel » s’il l’est', () => {
  const PVS = require('../periode-vues.js');
  const prevu = { unite: B.joursTravail.map((w, i) => ({ date: w.date, simule: 1 + (i % 3) / 10, prevu: 3.4 + (i % 4) / 3, p10: 2.6, p90: 5.2 })), lignes: [] };
  const jours = L.joursDe(B, { prevu }), ch = L.chiffres(jours), services = PV.servicesOrdonnes(B);
  assert.ok(ch.cale.min < ch.cale.max, 'le prévu calé varie d’un jour à l’autre : une plage existerait');
  const ligne = html => { const m = html.match(/<p class="pv-ch-cale"[^>]*>([\s\S]*?)<\/p>/); return m && m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
  const mots = t => t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu).length;
  const N = Math.round(ch.cale.moyenne);
  const complet = ligne(PVS.chiffres(ch, { calage: true, couverture: L.couverture(services.map(s => s.id), services) }));
  assert.equal(complet, 'd’après les heures réelles : ' + N + ' ETP', 'un calage complet : le prévu calé, sans plage');
  const partiel = ligne(PVS.chiffres(ch, { calage: true, couverture: L.couverture(['cuisine', 'plonge'], services) }));
  assert.equal(partiel, 'd’après les heures réelles : ' + N + ' ETP, calage partiel', 'un calage partiel le dit, sans plage');
  assert.ok(mots(partiel) < 12, 'sous 12 mots');
  assert.equal(ligne(PVS.chiffres(ch, { calage: false })), null, 'sans calage, pas de seconde ligne');
  // La fourchette reste dans la bulle d'un jour.
  assert.match(PVS.bulleDuJour(jours.find(j => j.complet), true), / · d’après les heures réelles \d+ ETP \(fourchette 3 à 5\) · /);
});

test('RETOUCHE 51.1 (a) 6 : un calage qui ne couvre qu’une partie des services', () => {
  const services = PV.servicesOrdonnes(B);
  // Évolution 44 (d) : `manquent`, les noms des services qu'aucun groupe ne relie, dans l'ordre de la page.
  const manquent = services.filter(s => s.id !== 'cuisine' && s.id !== 'plonge').map(s => s.nom);
  assert.deepEqual(L.couverture(['cuisine', 'plonge', 'inconnu'], services), { couverts: 2, total: services.length, partiel: true, manquent });
  assert.deepEqual(L.couverture(services.map(s => s.id), services), { couverts: services.length, total: services.length, partiel: false, manquent: [] });
  assert.equal(L.couverture(null, services), null, 'rien à dire sans calage');
});

test('évolution 44 (d) : les services qui manquent, en mots : trois au plus, puis « et N autres »', () => {
  assert.equal(L.manquentEnMots([]), '');
  assert.equal(L.manquentEnMots(['Plonge']), 'Plonge');
  assert.equal(L.manquentEnMots(['Plonge', 'Froid']), 'Plonge et Froid');
  assert.equal(L.manquentEnMots(['Plonge', 'Froid', 'Montage']), 'Plonge, Froid et Montage');
  assert.equal(L.manquentEnMots(['Plonge', 'Froid', 'Montage', 'Armement']), 'Plonge, Froid, Montage et 1 autre');
  assert.equal(L.manquentEnMots(['Plonge', 'Froid', 'Montage', 'Armement', 'Dotation', 'Quai']), 'Plonge, Froid, Montage et 3 autres');
});


test('RETOUCHE 51.1 (c) : sans calage utilisé, le calcul et le réel des mois passés, jour par jour', () => {
  const jours = L.joursDe(B);
  const reel = jours.slice(2, 9).map((j, i) => ({ date: j.date, reel: 3 + i / 10 })).concat([{ date: '2030-01-01', reel: 9 }, { date: jours[10].date, reel: null }]);
  const cr = L.calculEtReel(jours, reel);
  assert.equal(cr.length, jours.length, 'un point par jour de la période');
  assert.deepEqual(cr.map(j => j.personnes), jours.map(j => j.personnes), 'le calcul : les personnes de l’unité');
  assert.deepEqual(cr.map(j => j.reel), jours.map((j, i) => (i >= 2 && i < 9 ? 3 + (i - 2) / 10 : null)), 'le réel des jours qui en ont, rien ailleurs');
  assert.deepEqual(cr.map(j => [j.date, j.complet, j.weekEnd]), jours.map(j => [j.date, j.complet, j.weekEnd]));
  assert.equal(L.calculEtReel(jours, [{ date: '2030-01-01', reel: 9 }]), null, 'des mois passés hors de la période : rien à tracer');
  assert.equal(L.calculEtReel(jours, []), null, 'sans mois passés : rien');
  assert.equal(L.calculEtReel(jours, null), null);
});
