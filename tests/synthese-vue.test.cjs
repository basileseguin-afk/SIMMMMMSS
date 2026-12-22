/* Évolution 15 (b) — la Synthèse, sans navigateur (synthese-vue.js) : les deux
 * phrases en tête ; le tableau « Les services » dans l'ordre du chemin, une
 * ligne par service et jour de travail, ses tons (seulement au-delà d'un seuil,
 * jamais le rouge) ; la courbe de la journée (les créneaux de l'unité, les
 * départs) ; les trois cartes, celle de l'essai seulement avec deux essais.
 * Rien n'est calculé ici : on lit les réponses. Données fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../moteur/production.js');
const I = require('../moteur/indicateurs.js');
const R = require('../moteur/reponses.js');
const SV = require('../synthese-vue.js');
const F = require('./plan-rejoue-fictif.cjs');

const h = s => P.minutes(s);
const fictive = (csv = F.volsCsv()) => { const p = F.heureDuPicAttendue(F.sauvegardeFictive(), csv); return { ...p, rep: R.reponses(p.resultat, p.args, { k: p.k }) }; };

test('en tête, deux phrases : combien de personnes ; où ça coince et ce qui part en retard', () => {
  const rep = (goulot, exceptions, autres = []) => ({ personnes: { total: { besoin: 42, presents: 45, ecart: 3 } }, coince: { goulot, goulots: goulot ? [goulot, ...autres] : [] }, exceptions });
  // Le goulot dit ce qui en fait un goulot (correction 18 a) : son dépassement, ce qu'il fait partir en retard.
  assert.deepEqual(SV.phrases(rep({ service: 'prepa', nom: 'Montage', jour: 0, depasse: 40, enRetard: 0 }, [])),
    ['Il faut 42 personnes, 45 sont présentes.', 'Montage coince : il finit 40 min après son horaire ; rien ne part en retard.']);
  // Le goulot dit son jour de travail (correction 17 a) : toujours hors du jour des vols.
  assert.equal(SV.phrases(rep({ service: 'cuisine', nom: 'Cuisine', jour: -1, depasse: 150, enRetard: 2 }, []))[1],
    'Cuisine (veille) coince : il finit 2 h 30 après son horaire et fait partir 2 commandes ou vols en retard ; rien ne part en retard.');
  assert.equal(SV.phrases(rep({ service: 'cuisine', nom: 'Cuisine', jour: 0, depasse: 5, enRetard: 1 }, [], [{}, {}]))[1],
    'Cuisine coince : 1 commande ou vol part en retard par ses lots (et 2 autres services) ; rien ne part en retard.');
  const ex = [{ type: 'vol-en-retard', id: 'NO1' }, { type: 'commande-en-retard', id: 'NORD/YC' }, { type: 'sans-equipe', id: 'NO1' }, { type: 'vol-pas-charge', id: 'SU2' }];
  // Évolution 54 (c) : un vol jamais chargé ne part pas en retard, il ne part jamais chargé ; la phrase le dit à part.
  assert.deepEqual(SV.phrases(rep(null, ex))[1], 'Rien ne coince ; 1 vol et 1 commande partent en retard ; 1 vol n’est jamais chargé.', 'un vol compté une fois');
  assert.deepEqual(SV.phrases(rep(null, [ex[1]]))[1], 'Rien ne coince ; 1 commande part en retard.');
  assert.deepEqual(SV.phrases({ personnes: { total: { besoin: 1, presents: 1.5 } }, coince: { goulot: null }, exceptions: [] })[0], 'Il faut 1 personne, 1,5 est présente.');
  assert.deepEqual(SV.phrases({ personnes: { total: { besoin: 1, presents: 2 } }, coince: { goulot: null }, exceptions: [] })[0], 'Il faut 1 personne, 2 sont présentes.');
});

test('une politique d’effectif gardée (évolution 17 c) : une troisième phrase, ce que l’unité mettrait d’après les heures réelles', () => {
  const rep = { personnes: { total: { besoin: 80, presents: 85 } }, coince: { goulot: null }, exceptions: [] };
  // Sans politique : les deux phrases d'avant, rien de plus.
  assert.deepEqual(SV.phrases(rep), ['Il faut 80 personnes, 85 sont présentes.', 'Rien ne coince ; rien ne part en retard.']);
  assert.deepEqual(SV.phrases(rep, null), SV.phrases(rep));
  // Avec : le prévu du total de l'unité et sa bande P10–P90, en personnes entières.
  assert.deepEqual(SV.phrases(rep, { prevu: 87.4, p10: 82.2, p90: 92.6 }),
    ['Il faut 80 personnes, 85 sont présentes.', 'Rien ne coince ; rien ne part en retard.', 'D’après les heures réelles, l’unité mettrait 87 personnes (de 82 à 93).']);
  assert.equal(SV.phrases(rep, { prevu: 1.2, p10: -0.4, p90: 2.8 })[2], 'D’après les heures réelles, l’unité mettrait 1 personne (de 0 à 3).', 'jamais sous zéro');
  // Un prévu qui n'est pas un nombre : pas de phrase.
  assert.equal(SV.phrases(rep, { prevu: NaN, p10: 1, p90: 2 }).length, 2);
});

test('« Les services » : dans l’ordre du chemin, une ligne par service et jour, chacune avec sa file, sa fin et ses heures sup', () => {
  const { resultat: r, rep } = fictive(), ordre = require('../planning-vue.js').ordreDesServices(r);
  const l = SV.lignes(rep, ordre), rang = id => ordre.indexOf(id);
  for (let i = 1; i < l.length; i++) assert.ok(rang(l[i - 1].service) <= rang(l[i].service), 'de l’amont vers l’aval');
  // Un service sans personne ni besoin ni travail ne s'affiche pas (l'équipe à 0 personne de l'unité fictive).
  assert.ok(!l.some(x => x.presents === 0 && x.besoin === 0 && !(x.fin && x.fin.fin != null)));
  // Chaque ligne porte les chiffres du module, tels quels.
  for (const x of l) {
    const s = rep.personnes.services.find(y => y.service === x.service && y.jour === x.jour);
    assert.deepEqual([x.besoin, x.presents, x.ecart], [s.besoin, s.presents, s.ecart], x.service);
    // La file, la fin et les heures sup : celles de la ligne (service, jour), pas du service entier (correction 17 a).
    assert.equal(x.fin, rep.fins.services.find(y => y.service === x.service && y.jour === x.jour));
    assert.equal(x.coince, rep.coince.services.find(y => y.service === x.service && y.jour === x.jour));
  }
  // Un service à deux jours de travail : deux lignes, chacune dit son jour.
  const deux = { ...rep, personnes: { ...rep.personnes, services: [{ ...rep.personnes.services[0], service: 'x', jour: -1 }, { ...rep.personnes.services[0], service: 'x', jour: 0 }] } };
  assert.deepEqual(SV.lignes(deux, ['x']).map(y => [y.jour, y.mot]), [[-1, 'veille'], [0, 'jour des vols']]);
});

test('les tons : seulement au-delà du seuil, et jamais le rouge (il est aux retards)', () => {
  const S = R.SEUILS_DEFAUT, l = x => ({ signale: false, occupation: 0.5, coince: { attenteMax: { minutes: 30 } }, ...x });
  assert.deepEqual(SV.tons(l(), S), { ecart: null, attente: null, occupation: null, fin: null });
  assert.deepEqual(SV.tons(l({ signale: true, occupation: 0.96, coince: { attenteMax: { minutes: S.attenteLot + 1 } }, fin: { depasse: 15 } }), S),
    { ecart: 'attente', attente: 'attente', occupation: 'attente', fin: 'attente' });
  assert.deepEqual(SV.tons(l({ occupation: 0.95, coince: { attenteMax: { minutes: S.attenteLot } }, fin: { depasse: 14 } }), S), { ecart: null, attente: null, occupation: null, fin: null },
    'au seuil : rien ; la fin, sous le quart d’heure : rien');
  const { rep } = fictive();
  assert.doesNotMatch(SV.tableau(rep, []), /data-ton="retard"/);
});

test('la courbe : les créneaux de l’unité (tous ses services, à leur jour), les départs des vols', () => {
  const { resultat: r, k } = fictive(), c = SV.creneauxDeLUnite(k), somme = (x, m) => (x[m] ? x[m].valeurs.reduce((n, v) => n + v, 0) : 0);
  for (const m of ['presents', 'auTravail', 'enFile']) assert.ok(Math.abs(somme(c, m) - k.services.reduce((n, s) => n + somme(s.creneaux, m), 0)) < 1e-6, m);
  const vols = SV.departs(r);
  assert.equal(vols.length, new Set(r.classes.flatMap(x => x.vols.map(v => v.id))).size);
  const svg = SV.courbe(r, k, 1000);
  assert.match(svg, /role="img" aria-label="La journée de l’unité : \d+ présents au plus/);
  assert.equal((svg.match(/class="sy-depart"/g) || []).length, vols.length, 'un repère par départ');
  assert.match(SV.bulle(r, k, h('06:50')), /^06:45–07:00 : \d+ présents?, [\d,]+ au travail, \d+ lots? à faire ; départ : ES301$/);
});

test('les cartes : rien ne coince, rien ne part en retard ; et l’essai seulement avec deux essais', () => {
  const sans = fictive(F.volsSansRetardCsv());
  const r1 = SV.carteRetard(sans.rep);
  assert.equal(r1.ton, 'ok'); assert.match(r1.corps, /Rien\./);
  assert.match(r1.corps, /Commandes de repas à l’heure<\/dt><dd>\d+ sur \d+/);
  // Sans retard ni dépassement, rien ne coince (correction 18 a : sur les conséquences). La plonge de l'unité fictive laisse
  // 5 vols à laver le lendemain (3 h de lavage), que l'équipe du matin lave pendant sa présence : un reste normal, affiché sur
  // sa ligne sans alerte (correction 19 b). Avec l'évolution 18, elle en coinçait (goulot « plonge », { vols: 5, minutes: 180 }
  // après la correction 19 a ; 6 vols et 200 min avant elle).
  assert.deepEqual(sans.rep.coince.goulots, []);
  assert.deepEqual(sans.rep.plonge.lendemain, { vols: 5, minutes: 180, absorbe: true });
  const libre = SV.carteCoince(sans.rep);
  assert.equal(libre.ton, 'ok'); assert.match(libre.corps, /Rien ne coince\./);
  const ligne = SV.tableau(sans.rep, []).split('<tr data-service="plonge"')[1].split('</tr>')[0];
  assert.match(ligne, /<td class="sy-fin">/);
  assert.match(ligne, /reste à laver le lendemain : 5 vols \(3 h 00 de lavage\)<\/small>/);
  const avec = fictive(), r2 = SV.carteRetard(avec.rep);
  assert.equal(r2.ton, 'retard'); assert.match(r2.corps, /Et \d+ autres\./);
  // Avec des départs en retard, des services coincent, à n'importe quel seuil d'attente ; la carte en montre trois au plus, et dit pourquoi.
  assert.ok(avec.rep.coince.goulots.length > 3);
  const c = SV.carteCoince(avec.rep);
  assert.equal(c.ton, 'attente'); assert.match(c.corps, /part(ent)? en retard/);
  assert.equal((c.corps.match(/<li>/g) || []).length, 2, 'le goulot, et deux autres');
  assert.match(c.corps, /Et \d+ autres? services?\./);
  const p = F.heureDuPicAttendue(F.sauvegardeFictive(), F.volsCsv()), une = R.reponses(p.resultat, p.args, { k: p.k, seuils: { attenteLot: 60 } });
  assert.deepEqual(une.coince.goulots, avec.rep.coince.goulots, 'le seuil d’attente n’y change rien');
  assert.equal(SV.carteEssai(null), null); assert.equal(SV.carteEssai({ A: avec.rep, B: null }), null);
  const e = SV.carteEssai({ A: avec.rep, B: sans.rep });
  assert.match(e.corps, /En retard : \d+ → <b>0<\/b>/); assert.equal(e.page, 'j-comparer');
});

test('les comptes en mots (évolution 15 c) : chacun dit son périmètre ; les mêmes nombres que les indicateurs', () => {
  const { resultat: r, rep } = fictive(), k = r.indicateurs, mots = SV.motsDesComptes(rep.comptes), v = q => (mots.find(x => x.q === q) || {}).v;
  assert.equal(v('Vols chargés à l’heure'), k.volsAHeure + ' sur ' + k.volsSuivis);
  const c = rep.comptes;
  assert.equal(v('Commandes de repas à l’heure'), c.repas.aHeure + ' sur ' + c.repas.suivies);
  assert.equal(v('Commandes d’équipement à l’heure'), c.equipement.aHeure + ' sur ' + c.equipement.suivies);
  assert.equal(c.repas.aHeure + c.equipement.aHeure, k.aHeure);
  assert.ok(mots.every(x => x.sujet === 'vols' || x.sujet === 'commandes'));
  assert.equal(SV.listeDesComptes(rep.comptes, 'vols').includes('Commandes de repas'), false, 'les vols seuls');
  assert.deepEqual(SV.motsDesComptes(null), []);
});

test('« Détails › Vols » (évolution 48 c) : un handling partiel, la ligne dit aussi les vols sans handling ; sinon rien ne s’ajoute', () => {
  const c = { vols: { suivis: 4, charges: 4, aHeure: 2 }, sansAvion: 0, repas: { suivies: 0 }, equipement: { suivies: 0 } };
  const v = o => SV.motsDesComptes(c, o).find(x => x.q === 'Vols chargés à l’heure').v;
  assert.equal(v({ sansHandling: 12 }), '2 sur 4 ; 12 vols sans handling');
  assert.equal(v({ sansHandling: 1 }), '2 sur 4 ; 1 vol sans handling');
  // Le handling charge tout : rien ne s'ajoute ; sans le nombre (la Synthèse), la ligne d'avant.
  for (const o of [{ sansHandling: 0 }, undefined, {}]) assert.equal(v(o), '2 sur 4');
  assert.match(SV.listeDesComptes(c, 'vols', { sansHandling: 12 }), /<dt>Vols chargés à l’heure<\/dt><dd>2 sur 4 ; 12 vols sans handling<\/dd>/);
  assert.equal(SV.listeDesComptes(c, 'vols'), SV.listeDesComptes(c, 'vols', { sansHandling: 0 }));
  // Aucun vol suivi par le handling : pas de ligne, rien à ajouter.
  assert.deepEqual(SV.motsDesComptes({ ...c, vols: { suivis: 0, charges: 0, aHeure: 0 } }, { sansHandling: 12 }), []);
});

/* ---- Évolution 29 (a) : quatre chiffres, huit colonnes, le reste dans le panneau -------------------------------- */

test('les quatre chiffres : leur ordre, leurs valeurs tirées des réponses, une précision de moins de douze mots', () => {
  const { rep } = fictive(), c = SV.chiffres(rep), mots = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;
  assert.deepEqual(c.map(x => x.titre), ['Vols chargés à l’heure', 'Personnes dans la journée', 'Heures supplémentaires', 'Où ça coince']);
  assert.equal(c[0].valeur, rep.comptes.vols.aHeure + ' sur ' + rep.comptes.vols.suivis);
  assert.equal(c[1].valeur, SV.nombre(rep.personnes.total.presents));
  assert.ok(c[1].precision.startsWith('il en faut ' + SV.nombre(rep.personnes.total.besoin)));
  const hs = rep.fins.services.reduce((t, s) => t + (s.heuresSup.total || 0), 0);
  assert.equal(SV.heuresSup(rep).total, hs, 'les heures sup : la somme des lignes');
  for (const x of c) assert.ok(mots(x.precision) < 12, x.titre + ' : ' + x.precision);
  // Où ça coince : parmi les goulots, celui dont un arrivage attend le plus ; à égalité, le premier.
  const g = (service, attenteMax) => ({ service, nom: service, jour: 0, depasse: 30, enRetard: 0, attenteMax });
  const r2 = { ...rep, coince: { ...rep.coince, goulots: [g('a', 10), g('b', 50), g('c', 50)], goulot: g('a', 10) } };
  assert.equal(SV.ouCaCoince(r2).g.service, 'b');
  assert.equal(SV.ouCaCoince(r2).autres, 2);
  assert.match(SV.chiffres(r2)[3].precision, /^attente la plus longue : 50 min ; 2 autres services$/);
  const sans = { ...rep, coince: { ...rep.coince, goulots: [], goulot: null } };
  assert.equal(SV.ouCaCoince(sans), null);
  assert.deepEqual([SV.chiffres(sans)[3].valeur, SV.chiffres(sans)[3].precision], ['rien ne coince', 'ni retard ni dépassement d’horaire']);
});

test('le tableau a huit colonnes ; le panneau d’un service dit son pic, ses personnes sans travail, son attente', () => {
  const { rep } = fictive(), ordre = ['cuisine', 'prepa', 'plonge'], html = SV.tableau(rep, ordre);
  assert.deepEqual([...html.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map(m => m[1]), SV.COLONNES);
  assert.equal(SV.COLONNES.length, 8);
  assert.doesNotMatch(html, /<details|<button/, 'ni section à déplier, ni bouton dans les rangées');
  assert.match(html, /<tr data-service="prepa" data-jour="0" tabindex="0" aria-controls="sy-panneau">/, 'une rangée s’atteint au clavier');
  const l = SV.lignes(rep, ordre).find(x => x.service === 'prepa'), p = SV.panneauService(rep, ordre, 'prepa', 0);
  assert.match(p, /data-sy-mesure="pic"[\s\S]*<span class="sy-v">/);
  assert.ok(p.includes(SV.sansTravail(l).html) && p.includes(SV.arrivage(l, SV.tons(l, rep.seuils).attente).html));
  assert.match(p, /data-page="at-planning" data-pg-viser="prepa" data-pg-viser-jour="0">Voir dans le planning →/);
  assert.equal(SV.panneauService(rep, ordre, 'inconnu', 0), null, 'une ligne qui n’existe plus : pas de panneau');
  // « Tout le détail » : les phrases, les cartes, la courbe, le lien vers « Fichiers ».
  const d = SV.panneauDetail(rep, { ordre });
  for (const ph of SV.phrases(rep)) assert.ok(d.includes(ph), ph);
  assert.match(d, /class="sy-carte"[\s\S]*Où ça coince[\s\S]*Ce qui part en retard/);
  assert.match(d, /class="sy-trace"/);
  assert.match(d, /data-page="u-sauvegarde" data-lieu="classeurs">Exporter les résultats : Fichiers →/);
});
