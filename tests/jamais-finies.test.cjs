/* Évolution 54 (c) — une commande jamais finie se voit : la donnée (moteur/reponses.js, `jamaisFinies`, une seule règle),
 * le bilan de « Période » (une clé qui ne paraît que quand il y en a une), ce que lisent « Période », la Synthèse et
 * « Contrôles », et le mot « jamais » partout (règle 24). L'unité de tests/jamais-finies-fictif.cjs : le robot fictif coupe
 * EST · Économie, ses deux vols attendent ; les unités fictives d'avant n'ont rien de plus. Aucune donnée de l'unité. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const JF = require('./jamais-finies-fictif.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const T = require('./periode-vues-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');
const J = require('../moteur/journee.js');
const P = require('../moteur/production.js');
const REP = require('../moteur/reponses.js');
const PL = require('../periode-lecture.js');
const PV = require('../periode-vues.js');
const PVU = require('../periode-vue.js');
const PG = require('../periode-graphiques.js');
const SV = require('../synthese-vue.js');
const AV = require('../avis.js');
const CC = require('../controles-constats.js');
const CP = require('../controles-page.js');

/** La journée de vols du premier jour, telle que la page la calcule. */
function journee(s = JF.sauvegarde(), texte = JF.csv(1)) {
  const pret = JF.preparer(s, texte), args = J.argumentsDeLaJournee(pret.sauvegarde, pret.vols), r = P.simuler(args);
  return { r, args };
}
const PERIODE = JF.periode();
const B = PERIODE.bilan;

test('la donnée : une commande suivie, jamais finie à la fin de la journée, va à l’équipe qui la laisse ; l’équipe d’après est citée', () => {
  const { r } = journee();
  assert.equal(r.indicateurs.pasFinies, 1, 'le moteur la compte');
  const l = REP.jamaisFinies(r);
  assert.equal(l.length, 1, 'un seul point : ' + JSON.stringify(l));
  assert.deepEqual([l[0].equipe, l[0].nom, l[0].commandes, l[0].vols], [JF.EQUIPE, 'Robot', [JF.COMMANDE], JF.VOLS]);
  assert.deepEqual(l[0].dit.map(x => x.code), ['poste'], 'le calcul : son poste finit avant');
  assert.deepEqual(l[0].attendent.map(x => [x.equipe, x.code]), [['h', 'handling-bloque']], 'le handling qui attend son vol est cité');
  assert.deepEqual(REP.jamaisFinies(journee(F.sauvegardeFictive(), F.volsDatesCsv(1, '2031-03-03')).r), [], 'l’unité fictive d’avant : rien');
});

test('la donnée : une équipe d’après qui attend la même commande n’a pas de point à elle ; ce qu’aucune ne laisse va à celle qui l’attend', () => {
  const r = {
    parClasse: { 'A/YC': { id: 'A/YC', fin: null }, 'A/BC': { id: 'A/BC', fin: null }, 'B/YC': { id: 'B/YC', fin: 120 }, 'C/YC': { id: 'C/YC', fin: null, absente: true } },
    classes: [{ id: 'A/YC', vols: [{ id: 'A2', depart: 600 }, { id: 'A1', depart: 400 }] }, { id: 'A/BC', vols: [{ id: 'A1', depart: 400 }] }],
    anomalies: [
      { code: 'poste', atelier: 'cu', case: 'Cuisine', classes: ['A/YC', 'B/YC'], message: 'A/YC + B/YC dans « Cuisine » : le poste se termine avant la fin.' },
      { code: 'inacheve', atelier: 'mo', case: 'Montage', classes: ['A/YC', 'A/BC'], cause: 'amont', message: 'Montage ne prépare jamais A/YC, A/BC : l’équipe attend toujours A/YC.' },
      { code: 'poste', atelier: 'pl', case: 'Plonge', classes: [], message: 'Vol A1 dans « Plonge » : le poste se termine avant la fin.' }
    ]
  };
  const l = REP.jamaisFinies(r);
  assert.deepEqual(l.map(p => [p.equipe, p.commandes, p.vols, p.attendent.map(x => x.equipe)]), [['cu', ['A/YC'], ['A1', 'A2'], ['mo']], ['mo', ['A/BC'], ['A1'], []]]);
  assert.deepEqual(REP.jamaisFinies({ ...r, parClasse: { 'A/YC': { id: 'A/YC', fin: 90 } } }), [], 'tout est fini : rien');
  // Deux équipes qui laissent la même commande : elle reste à la première (l'ordre du calcul), la seconde est citée ; une
  // commande ne compte qu'une fois.
  const deux = REP.jamaisFinies({ ...r, anomalies: [r.anomalies[0], { code: 'poste', atelier: 'mo', case: 'Montage', classes: ['A/YC', 'A/BC'], message: 'A/YC + A/BC dans « Montage » : le poste se termine avant la fin.' }] });
  assert.deepEqual(deux.map(p => [p.equipe, p.commandes, p.attendent.map(x => x.equipe)]), [['cu', ['A/YC'], ['mo']], ['mo', ['A/BC'], []]]);
});

test('la donnée : sur les unités fictives, chaque commande jamais finie est dans un point, une seule fois', () => {
  const cas = { fictive: [F.sauvegardeFictive(), F.volsDatesCsv(1, '2031-03-03')], grande: [G.sauvegarde(), G.volsDatesCsv(1, '2031-03-03')],
    variee: [T.sauvegardeVariee(), T.volsVariesCsv(1, '2031-03-01')], robot: [JF.sauvegarde(), JF.csv(1)] };
  const vu = {};
  for (const [nom, [s, csv]] of Object.entries(cas)) {
    const { r } = journee(s, csv), attendu = Object.values(r.parClasse).filter(c => !c.absente && c.fin == null).map(c => c.id).sort();
    const l = REP.jamaisFinies(r).flatMap(p => p.commandes).sort();
    assert.deepEqual(l, attendu, nom);
    assert.equal(l.length, r.indicateurs.pasFinies, nom + ' : le compte du calcul');
    vu[nom] = l.length;
  }
  assert.deepEqual(vu, { fictive: 0, grande: 0, variee: 5, robot: 1 });
});

test('le bilan de « Période » : la clé paraît au jour, au service et à l’équipe qui en ont ; sans elle, le bilan d’avant', () => {
  const avec = B.joursTravail.filter(w => w.total.commandesJamaisFinies);
  assert.deepEqual(avec.map(w => [w.date, w.complet, w.total.commandesJamaisFinies]), [['2031-03-03', true, 1]]);
  assert.deepEqual(Object.entries(avec[0].services).filter(([, s]) => 'commandesJamaisFinies' in s).map(([id, s]) => [id, s.commandesJamaisFinies]), [['prepa', 1]]);
  assert.deepEqual(Object.entries(avec[0].equipes).filter(([, e]) => 'commandesJamaisFinies' in e).map(([id, e]) => [id, e.commandesJamaisFinies]), [[JF.EQUIPE, 1]]);
  assert.equal(B.periode.total.commandesJamaisFinies, 1, 'la période, sur ses jours complets');
  assert.deepEqual(PERIODE.journees.map(j => j.extrait.equipes.filter(e => e.commandesJamaisFinies).map(e => [e.id, e.commandesJamaisFinies])), [[[JF.EQUIPE, [JF.COMMANDE]]], [], []]);
  for (const [nom, p] of [['fictive', JF.periode(F.sauvegardeFictive(), F.volsDatesCsv(3, '2031-03-03'))], ['grande', JF.periode(G.sauvegarde(), G.volsDatesCsv(3, '2031-03-03'))]])
    assert.equal(JSON.stringify(p).includes('JamaisFinies'), false, nom + ' : aucune clé nouvelle');
  // L'unité variée des tests de « Période » en a une : son « Montage » ne finit jamais cinq commandes le samedi.
  const v = T.bilan(T.sauvegardeVariee(), T.volsVariesCsv(7, '2031-03-01'));
  assert.deepEqual(v.joursTravail.filter(w => w.total.commandesJamaisFinies).map(w => [w.date, w.total.commandesJamaisFinies, Object.keys(w.equipes).filter(k => w.equipes[k].commandesJamaisFinies)]), [['2031-03-01', 5, ['mo']]]);
});

test('« Période » lit le jour, le chiffre et « Jour par jour » ; un jour qui en a prend l’état « jamais-finies »', () => {
  const jours = PL.joursDe(B), j = jours.find(x => x.date === '2031-03-03');
  assert.deepEqual([j.jamais, j.etat], [1, 'jamais-finies']);
  assert.ok(jours.filter(x => x.date !== '2031-03-03').every(x => x.jamais === 0 && x.etat !== 'jamais-finies'));
  const ch = PL.chiffres(jours);
  assert.deepEqual(ch.jamais, { total: 1, jours: 1 });
  assert.equal(PL.joursARegarder(jours)[0].raison, 'jamais-finies', 'le premier jour à regarder');
  const jp = PL.jourParJour(B, jours, { montrer: 'retards' });
  assert.deepEqual(jp.lignes.map(l => l.date), ['2031-03-03'], '« Avec des retards » le garde');
  assert.deepEqual(PL.jourParJour(B, jours, { service: 'prepa' }).lignes.filter(l => l.jamais).map(l => [l.date, l.jamais, l.etat]), [['2031-03-03', 1, 'jamais-finies']]);
  assert.deepEqual(PL.jourParJour(B, jours, { service: 'cuisine' }).lignes.filter(l => l.jamais), [], 'un autre service : rien');
});

test('« Période » écrit le quatrième chiffre en deux, la marque de la courbe, le mot du calendrier et de « Jour par jour »', () => {
  const jours = PL.joursDe(B), ch = PL.chiffres(jours), html = PV.chiffres(ch);
  const quatre = /<div class="pv-chiffre" data-chiffre="retards">[\s\S]*?<\/div>/.exec(html)[0];
  assert.match(quatre, /<p class="pv-ch-nom">.*<\/span>Commandes<\/p>/);
  assert.match(quatre, /<b class="pv-ch-nombre">0<\/b> <span class="pv-ch-unite">en retard<\/span>/);
  assert.match(quatre, /<p class="pv-ch-jamais"><span class="pv-marque pv-m-jamais-finies" aria-hidden="true"><\/span><b>1<\/b> jamais finie, sur 1 jour<\/p>/);
  assert.match(PV.chiffres({ ...ch, retards: { total: 5, jours: 3 }, jamais: { total: 3, jours: 2 } }), /<b class="pv-ch-nombre">5<\/b> <span class="pv-ch-unite">en retard<\/span>[\s\S]*<b>3<\/b> jamais finies, sur 2 jours/);
  const svg = PG.courbeDesPersonnes(jours, { largeur: 1000, moyenne: ch.personnes.moyenne, pic: ch.pic });
  assert.equal((svg.match(/class="pvg-jamais"/g) || []).length, 1, 'un losange, autour du seul jour');
  assert.match(PG.decrirePersonnes(jours, { moyenne: ch.personnes.moyenne, pic: ch.pic }), /des commandes jamais finies un jour/);
  const rangee = PV.vueJours({ jp: PL.jourParJour(B, jours, {}), montrer: 'tous', service: null, services: [] });
  assert.match(rangee, /<tr data-pv-jour="2031-03-03" data-etat="jamais-finies"[\s\S]*?<td data-col="commandes"><span class="pv-marque pv-m-jamais-finies" aria-hidden="true"><\/span>1 jamais finie<\/td>/);
  assert.match(PV.bulleDuJour(jours.find(x => x.date === '2031-03-03'), false), / · 1 commande jamais finie$|· 1 commande jamais finie · /);
  // « Par service » : le service qui la laisse le dit à côté de ses commandes en retard ; les autres, rien de plus.
  const m = PVU.MESURES[0], ps = PL.parService(B, m, PVU.servicesOrdonnes(B), null);
  assert.deepEqual(ps.services.filter(x => 'jamais' in x).map(x => [x.id, x.retards, x.jamais]), [['prepa', 0, 1]]);
  assert.equal('jamais' in ps.unite, true);
  const tableau = PV.vueServices({ ps, m, mesures: PVU.MESURES, mois: [], choisi: null });
  assert.match(tableau, /<tr data-pv-service="prepa">[\s\S]*?<td class="pv-n" data-col="retards">0 <span class="pv-quand"><span class="pv-marque pv-m-jamais-finies" aria-hidden="true"><\/span>1 jamais finie<\/span><\/td>/);
  assert.equal((tableau.match(/jamais finie/g) || []).length, 2, 'l’unité et le service');
});

test('« Période » sans commande jamais finie : rien de plus qu’avant', () => {
  const b = T.bilan(G.sauvegarde(), G.volsDatesCsv(14, '2031-03-01')), jours = PL.joursDe(b), ch = PL.chiffres(jours);
  assert.deepEqual(ch.jamais, { total: 0, jours: 0 });
  const html = PV.chiffres(ch);
  assert.equal(/jamais/.test(html), false);
  assert.match(html, /<\/span>Commandes en retard<\/p>[\s\S]*<span class="pv-ch-unite">commandes?<\/span>/);
  const svg = PG.courbeDesPersonnes(jours, { largeur: 1000, moyenne: ch.personnes.moyenne, pic: ch.pic });
  assert.equal(/pvg-jamais|jamais/.test(svg + PG.decrirePersonnes(jours, { moyenne: ch.personnes.moyenne, pic: ch.pic })), false);
  assert.equal(/jamais/.test(PV.vueJours({ jp: PL.jourParJour(b, jours, {}), montrer: 'tous', service: null, services: [] })), false);
  assert.ok(jours.every(j => j.etat !== 'jamais-finies'));
});

test('la Synthèse : « Vols chargés à l’heure » distingue les vols en retard et les vols jamais chargés, à la couleur du pire', () => {
  const { r, args } = journee(), rep = REP.reponses(r, args), c = SV.chiffres(rep, r)[0];
  assert.deepEqual([c.valeur, c.precision, c.ton], ['2 sur 4', '2 vols jamais chargés', 'retard']);
  // Évolution 55 (d) : la case « Heures supplémentaires » n'est pas verte dès une commande jamais finie ; elle les compte,
  // comme « Période » (chaque commande d'une équipe, une fois par jour).
  const hs = SV.chiffres(rep, r).find(x => x.cle === 'heures-sup');
  assert.deepEqual([hs.precision, hs.ton], ['1 commande jamais finie', 'retard']);
  assert.equal(SV.chiffres(rep).find(x => x.cle === 'heures-sup').ton !== 'retard', true, 'sans la journée : les mots d’avant');
  assert.equal(SV.enRetardEtJamais({ vols: 3, commandes: 1, jamais: 1 }), '2 vols et 1 commande en retard, 1 vol jamais chargé');
  assert.equal(SV.enRetardEtJamais({ vols: 2, commandes: 0, jamais: 0 }), '2 vols en retard', 'sans vol jamais chargé : les mots d’avant');
  assert.equal(SV.enRetardEtJamais({ vols: 0, commandes: 0, jamais: 0 }), null);
  // Sans handling pour ce vol, sa commande jamais finie : « jamais prêt », à part aussi.
  assert.equal(SV.enRetardEtJamais({ vols: 2, commandes: 0, jamais: 0, jamaisPrets: 1 }), '1 vol en retard, 1 vol jamais prêt');
  assert.deepEqual(SV.compteRetards([{ type: 'vol-pas-pret', id: 'X1' }, { type: 'vol-en-retard', id: 'X2' }]), { vols: 2, commandes: 0, jamais: 0, jamaisPrets: 1 });
  assert.equal(SV.motsDeLException({ type: 'vol-pas-pret', id: 'X1', cause: { mot: 'jamais prêt', phrase: 'jamais finie : X · Économie' } }).quoi, 'jamais prêt');
  // « Ce qui part en retard » (la Synthèse, la question 4 d'« En direct ») : les mêmes mots.
  assert.match(SV.carteRetard(rep).corps, /<p class="sy-grand">2 vols jamais chargés<\/p>/);
  assert.match(SV.carteRetard({ ...rep, exceptions: [{ type: 'vol-en-retard', id: 'NO1', retard: 40 }] }).corps, /<p class="sy-grand">1 vol<\/p>/, 'sans : les mots d’avant');
  assert.match(SV.phrases(rep, r).join(' '), /2 vols ne sont jamais chargés/);
  assert.equal(SV.motsDeLException(rep.exceptions[0]).quoi, 'jamais chargé');
});

// Évolution 55 (d) : le point est « Bloquant » (il était « À corriger », évolution 54 c).
test('« Contrôles » : un point bloquant nomme l’équipe et la commande et mène à sa fiche ; l’équipe d’après n’en a pas', () => {
  const { r } = journee(), jamais = REP.jamaisFinies(r).map(p => ({ ...p, service: 'prepa' }));
  const src = { anomalies: r.anomalies, enClair: P.enClair, libelle: c => P.libelleClasse(c) };
  const avec = AV.lister({ ...src, jamaisFinies: jamais }), sans = AV.lister(src);
  const p = avec.find(x => x.cle === 'jamais-finie:' + JF.EQUIPE);
  assert.ok(p, 'le point');
  assert.deepEqual([p.niveau, p.equipe, p.service, p.classes, p.nomsCommandes, p.vols, p.attendent], ['bloquant', JF.EQUIPE, 'prepa', [JF.COMMANDE], ['EST · Économie'], 2, ['h']]);
  assert.equal(p.titre, 'Robot ne finit jamais EST · Économie (2 vols)');
  assert.match(p.detail, /Attendue aussi : Quais attend toujours le vol ES307/);
  assert.match(p.detail, /n’est jamais chargé\.$/, 'les mots du calcul, avec « jamais »');
  assert.equal(avec.some(x => x.journee === 'handling-bloque' || (x.journee === 'poste' && /EST · Économie/.test(x.titre))), false, 'ni le handling ni le poste du robot n’ont de point');
  assert.equal(sans.some(x => x.cle && x.cle.startsWith('jamais-finie')), false, 'sans la source : le registre d’avant');
  assert.deepEqual(AV.lister({ ...src, jamaisFinies: [] }), sans);
  assert.deepEqual(CP.destination(p), { page: 'mu-services', equipe: JF.EQUIPE, service: 'prepa' });
  const pt = CC.points(avec, { nomEquipe: id => ({ rb: 'Robot', h: 'Quais' })[id] || id }).find(x => x.genre === 'jamais-finie');
  assert.equal(pt.constat, 'Robot ne finit jamais EST · Économie (2 vols).');
  assert.ok(CC.nMots(pt.constat) <= CC.MOTS_DU_CONSTAT);
  for (const quoi of ['Ajoutez du monde', 'confiez-la à une autre équipe', 'vérifiez son débit']) assert.ok(pt.conseil.includes(quoi), 'le conseil dit : ' + quoi);
  assert.equal(CC.SORTES['jamais-finie'].compte(2), '2 équipes ne finissent jamais certaines commandes.');
});

test('un mot pour une chose (règle 24) : « jamais finie », « jamais chargé », plus « pas finie » ni « pas chargé » à l’écran', () => {
  const racine = path.join(__dirname, '..');
  const fichiers = ['ateliers.js', 'avis.js', 'controles-constats.js', 'direct-scene.js', 'echanges-reponses.js', 'resultats-vue.js', 'sim.js', 'synthese-vue.js',
    'periode-vues.js', 'periode-graphiques.js', 'index.html', 'mots/simulation.js', 'mots/echanges.js', 'moteur/reponses.js'];
  // Le texte des chaînes seulement (pas les commentaires) : « pas fini(e)(s) », « pas chargé(s) ».
  const vieux = /(['"`][^'"`\n]*\b(pas finies?|pas fini\b|pas chargés?)[^'"`\n]*['"`])/;
  for (const f of fichiers) {
    const lignes = fs.readFileSync(path.join(racine, f), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l));
    const l = lignes.find(x => vieux.test(x) && !/JAMAIS = \[|n’a pas fini|n’est pas fini à la fin de sa présence/.test(x));
    assert.equal(l, undefined, f + ' : ' + (l || '').trim().slice(0, 160));
  }
  assert.equal(AV.motsDuCalcul('Quais : 2 vols ne sont pas chargés ; 1 vol suivant n’est pas chargé.'), 'Quais : 2 vols ne sont jamais chargés ; 1 vol suivant n’est jamais chargé.');
});
