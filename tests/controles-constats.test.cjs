/* Évolution 43 (b) — « Contrôles » : le constat à l'écran, le conseil derrière « ? » (controles-constats.js), sans
 * navigateur. Chaque sorte de point : un constat de moins de douze mots, sans conseil ; un conseil qui dit quoi faire et
 * pourquoi. Un point par constat : les avis de même sorte et de même niveau n'en font qu'un, avec leur nombre ; un groupe
 * d'un seul objet le nomme. Aucun avis ne se perd, l'ordre et les niveaux ne changent pas. Services, équipes, compagnies
 * et vols fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../avis.js');
const K = require('../controles-constats.js');
const C = require('../controles-page.js');
const H = require('../horaires-vols.js');

/** Un mot qui donne un ordre (« Ajoutez », « Cochez »…) : un conseil, pas un constat. */
const ORDRE = /\b\p{L}+ez\b|\b(Dites|Refaites|Faites)\b/u;
const noms = { nomEquipe: id => ({ mo: 'Montage', h1: 'Quais', dr: 'Dressage', p1: 'Plonge soir' }[id] || id),
  nomService: id => ({ dotation: 'Dotation', prepa: 'Prépa', dressage: 'Dressage', quais: 'Quais', montage: 'Montage', cuisine: 'Cuisine' }[id] || id),
  libelle: id => id.replace('/', ' · ') };

test('chaque sorte de point : un constat de moins de douze mots, sans conseil ; un conseil qui dit quoi faire', () => {
  const p = { titre: 'Les vols sont décalés de +10 min.', niveau: 'corriger', classes: ['ZX/BC'] };
  for (const [g, s] of Object.entries(K.SORTES)) {
    const constats = s.fixe ? [s.fixe({ ...p, niveau: 'bloquant' }), s.fixe({ ...p, niveau: 'information' })]
      : [s.un('Cuisine froide', p), s.un('ZX · Business', { ...p, classes: ['a', 'b'] }), s.compte(1), s.compte(2), s.compte(12)];
    for (const t of constats) {
      assert.ok(K.nMots(t) <= K.MOTS_DU_CONSTAT, g + ' : « ' + t + ' » a ' + K.nMots(t) + ' mots');
      assert.match(t, /^[«A-ZÀ-Ý0-9]/u, g + ' : une phrase commence par une majuscule');
      assert.match(t, /[.…]$/, g + ' : une phrase finit par un point');
      assert.doesNotMatch(t, ORDRE, g + ' : « ' + t + ' » ne conseille pas');
    }
    const conseil = typeof s.conseil === 'function' ? s.conseil(p) : s.conseil;
    assert.ok(conseil && conseil.length > 20, g + ' : un conseil');
    assert.ok(ORDRE.test(conseil) || /rien n’est demandé|Rien à faire/.test(conseil), g + ' : le conseil dit quoi faire (« ' + conseil + ' »)');
  }
  // Un code que le calcul ne laisse pas passer : le champ sur lequel il s'arrête.
  for (const code of Object.keys(K.CHAMPS_BLOQUANTS).concat('inconnu')) {
    const s = K.sorte({ code, niveau: 'bloquant' });
    for (const t of [s.un('Montage bis', {}), s.compte(1), s.compte(3)]) assert.ok(K.nMots(t) <= K.MOTS_DU_CONSTAT && !ORDRE.test(t), code + ' : ' + t);
  }
});

test('un point par constat : les avis de même sorte et de même niveau n’en font qu’un, avec leur nombre', () => {
  const l = A.lister({ anomalies: [
    { code: 'bareme', message: 'Dressage : aucun barème pour « Dressage ».', service: 'dressage', atelier: 'dr' },
    { code: 'parcours-trou', message: '« Dotation » est sur le chemin de 2 commandes…', service: 'dotation', classes: ['NO/BC', 'SU/BC'] },
    { code: 'parcours-trou', message: '« Prépa » est sur le chemin de 1 commande…', service: 'prepa', classes: ['EST/YC'] },
    { code: 'commande-absente', message: 'Montage : SUD/YC, SUD/BC n’ont aucun vol ce jour-là.', service: 'montage', atelier: 'mo', classes: ['SUD/YC', 'SUD/BC'] },
    { code: 'commande-absente', message: 'Cuisine : NO/PC n’a aucun vol ce jour-là.', service: 'cuisine', atelier: 'cu', classes: ['NO/PC'] },
    { code: 'poste', message: 'Vol ZX101 dans « Montage » : le poste se termine avant la fin.', service: 'montage', atelier: 'mo' },
    { code: 'poste', message: 'Vol ZX103 dans « Montage » : le poste se termine avant la fin.', service: 'montage', atelier: 'mo' }
  ] });
  const pts = K.points(l, noms);
  assert.deepEqual(pts.map(pt => [pt.niveau, pt.constat, pt.n]), [
    ['corriger', '« Dressage » n’a pas de temps par vol.', 1],
    ['corriger', '2 étapes de chemin n’ont aucune équipe.', 2],
    // L'exemple du prompt : les commandes, comptées une à une.
    ['information', '3 commandes n’ont aucun vol ce jour-là.', 3],
    ['information', '2 tâches s’arrêtent à la fin du poste, avant d’être finies.', 2]
  ]);
  // Évolution 55 (d) : la tâche n'est pas finie, elle s'arrête avec le poste (« finissent après la fin du poste » avant) ;
  // « pas finie » ne se dit plus (évolution 54 c).
  assert.equal(K.SORTES.poste.compte(1), '1 tâche s’arrête à la fin du poste, avant d’être finie.');
  assert.equal(K.SORTES.poste.un('Montage'), 'Montage s’arrête à la fin du poste, avant d’être finie.');
  // Aucun avis ne se perd : chacun est dans un point, une fois ; les niveaux et l'ordre de leur premier avis ne changent pas.
  assert.deepEqual(pts.flatMap(pt => pt.avis).sort((a, b) => a - b), l.map((_, i) => i));
  assert.deepEqual(pts.map(pt => pt.avis[0]), [...pts.map(pt => pt.avis[0])].sort((a, b) => a - b));
  for (const pt of pts) for (const i of pt.avis) assert.equal(l[i].niveau, pt.niveau);
  assert.ok(K.estGroupe(pts[1]) && !K.estGroupe(pts[0]));
  // La liste du panneau : un objet par avis, avec le texte d'avant.
  assert.deepEqual(pts[1].rangees.map(r => r.texte), ['« Dotation » est sur le chemin de 2 commandes…', '« Prépa » est sur le chemin de 1 commande…']);
  // Le compteur du menu : les points à corriger, pas les avis.
  assert.equal(A.compte(l), 3);
  assert.equal(A.compte(pts), 2);
});

test('un groupe d’un seul objet le nomme ; un nom trop long pour la phrase, il le compte', () => {
  const un = A.lister({ anomalies: [{ code: 'commande-absente', message: 'Montage : SUD/YC…', service: 'montage', atelier: 'mo', classes: ['SUD/YC'] }] });
  assert.equal(K.points(un, noms)[0].constat, 'SUD · YC n’a aucun vol ce jour-là.');
  const long = A.lister({ anomalies: [{ code: 'bareme', message: 'x', service: 'tres-long', atelier: 'x' }] });
  const pt = K.points(long, { nomService: () => 'Le très grand service du soir et du matin réunis' })[0];
  assert.equal(pt.constat, '1 service n’a pas de temps par vol.');
  // Le même objet deux fois (deux équipes d'un même service) : un seul nom, donc nommé.
  const deux = A.lister({ anomalies: [{ code: 'bareme', message: 'a', service: 'dressage', atelier: 'd1' }, { code: 'bareme', message: 'b', service: 'dressage', atelier: 'd2' }] });
  assert.equal(K.points(deux, noms)[0].constat, '« Dressage » n’a pas de temps par vol.');
});

test('une commande sans équipe à plusieurs étapes : son constat dit combien', () => {
  const trou = (service, classes) => ({ code: 'parcours-trou', service, classes, message: service });
  const chemin = { id: 'complet', nom: 'Complet', defaut: true };
  const trois = A.lister({ anomalies: ['cuisine', 'prepa', 'dotation'].map(s => trou(s, ['NEUF/YC'])), cheminDe: () => chemin });
  assert.equal(K.points(trois, noms)[0].constat, 'NEUF · YC n’a pas d’équipe à 3 étapes.');
  const deux = A.lister({ anomalies: ['cuisine', 'prepa', 'dotation'].map(s => trou(s, ['a/YC', 'b/YC'])), cheminDe: () => chemin });
  assert.equal(K.points(deux, noms)[0].constat, '2 commandes n’ont pas d’équipe à plusieurs étapes.');
});

test('« C’est voulu » reste par objet ; le point ne compte que les compagnies qui ne le sont pas', () => {
  const l = A.lister({ anomalies: [
    { code: 'handling-sans', message: '2 vols EST : aucun handling ne charge cette compagnie.', compagnie: 'EST', service: 'quais', atelier: 'h1' },
    { code: 'handling-sans', message: '1 vol OU : aucun handling ne charge cette compagnie.', compagnie: 'OU', service: 'quais', atelier: 'h1' }] });
  const [pt] = K.points(l, noms);
  assert.equal(pt.constat, 'Aucun handling ne charge 2 compagnies.');
  // À l'écran : pas de « C'est voulu » sur un point groupé ; dans la liste du panneau, un par compagnie.
  const page = C.html(l, { etat: 'ok', nomPage: x => x });
  assert.doesNotMatch(page, /data-ct-voulu/);
  const pan = C.panneau(pt, l, { nomPage: x => x });
  assert.deepEqual([...pan.matchAll(/data-ct-voulu="([^"]*)"/g)].map(m => m[1]), ['EST', 'OU']);
  // Une compagnie dite voulue ne lève plus d'avis (le calcul la tait) : le point compte l'autre, et la nomme.
  const reste = K.points([l[1]], noms);
  assert.equal(reste[0].constat, 'Aucun handling ne charge la compagnie OU.');
  assert.match(C.html([l[1]], { etat: 'ok', nomPage: x => x }), /data-ct-voulu="OU"/);
});

test('ce que la journée montre se groupe par sorte ; une étape qui nomme ses services en fait la liste', () => {
  const l = A.lister({ anomalies: [{ code: 'plonge-vol', message: 'Plonge soir : 2 vols revenus ne sont pas lavés.', service: 'plonge', atelier: 'p1' },
    { code: 'bouchon', message: 'Bouchon à la plonge : jusqu’à 40 u sales.', service: 'plonge' }],
    etapes: [{ id: 'commandes', titre: 'Chaque commande a quelqu’un pour la préparer', texte: '…', page: 'mu-services',
      services: [{ id: 'cuisine', nom: 'Cuisine' }, { id: 'prepa', nom: 'Prépa' }], absentes: { commandes: ['ZX · Business'], parService: [{ nom: 'Armement', compagnies: ['ZX', 'YY'] }] } }] });
  assert.deepEqual(l.filter(p => p.journee).map(p => p.journee), ['plonge-vol', 'bouchon']);
  const pts = K.points(l, noms);
  assert.deepEqual(pts.map(pt => pt.constat), ['3 commandes ne sont préparées par aucune équipe.', 'Plonge soir ne lave pas tous les vols à temps.',
    'Du matériel sale attend longtemps à la plonge.']);
  assert.deepEqual(pts[0].rangees.map(r => [r.nom, r.k]), [['Cuisine', 0], ['Prépa', 1]]);
  assert.match(pts[0].precisions[0], /ZX · Business n’est préparée par aucune équipe/);
});

test('évolution 43 (b) : « Repas prêts … avant le départ » qui ne vaut pas 45 min se lit en information, et mène à son champ', () => {
  assert.equal(H.pointDelai({ delaiChargement: 45 }), null);
  assert.equal(H.pointDelai({}), null);
  const p = H.pointDelai({ delaiChargement: 60 });
  assert.deepEqual(p, { niveau: 'information', cle: 'delai', titre: 'Repas prêts 60 min avant le départ, au lieu de 45.', page: 'rg-simulation', lieu: 'horaires',
    champ: 'delai', bouton: 'Voir dans Réglages › Horaires des vols' });
  const l = A.lister({ points: [p, H.point({ decalage: 10 })] });
  assert.ok(l.every(x => !A.estProbleme(x)), 'des informations : elles ne comptent pas');
  const pts = K.points(l, noms);
  assert.deepEqual(pts.map(pt => pt.constat), ['Repas prêts 60 min avant le départ, au lieu de 45.', 'Les vols sont décalés de +10 min.']);
  assert.ok(K.nMots(pts[0].constat) < 12);
  assert.deepEqual(C.destination(l[0]), { page: 'rg-simulation', lieu: 'horaires', champ: 'delai' });
  assert.deepEqual(C.boutons(l[0], x => x).map(b => b.texte), ['Voir dans Réglages › Horaires des vols']);
});

test('évolution 54 (b) : un mois aux jours qui manquent est à corriger ; son point nomme le mois et les dates, et mène au panneau du mois', () => {
  const P = require('../calage-page.js');
  const j = (...n) => n.map(x => '2031-06-' + String(x).padStart(2, '0'));
  const juin = { mois: '2031-06', vols: {}, heures: {}, ecartees: 0, joursSansVols: j(12), joursSansHeures: j(20) };
  const l = A.lister({ points: P.pointsDeControle({ mois: [juin] }) });
  assert.equal(l.length, 1);
  assert.ok(A.estProbleme(l[0]), 'à corriger : il compte');
  const [pt] = K.points(l, noms);
  assert.deepEqual([pt.niveau, pt.constat, pt.n], ['corriger', 'Juin 2031 : sans vols le 12, sans heures le 20.', 1]);
  assert.match(pt.conseil, /Un jour sans vols vide aussi le travail des jours d’avant/);
  assert.match(pt.conseil, /Un jour vraiment sans activité est possible/);
  assert.match(pt.conseil, /Ajoutez ces jours au classeur, puis réimportez-le\./);
  assert.deepEqual(pt.rangees.map(r => r.texte), ['Juin 2031 : sans vols le 12, sans heures le 20. Ajoutez-les au classeur, puis réimportez-le.']);
  assert.deepEqual(C.destination(l[0]), { page: 'rg-calage', lieu: 'mois:2031-06' });
  assert.deepEqual(C.boutons(l[0], x => x).map(b => b.texte), ['Régler dans rg-calage']);
  // Trop de dates pour la phrase : le constat les compte, la liste du panneau les nomme.
  const long = P.pointsDeControle({ mois: [{ ...juin, joursSansVols: j(2, 5, 9, 12, 15) }] });
  const [p2] = K.points(A.lister({ points: long }), noms);
  assert.equal(p2.constat, 'Juin 2031 : 5 jours sans vols, 1 jour sans heures.');
  assert.match(p2.rangees[0].texte, /^Juin 2031 : sans vols les 2, 5, 9, 12 et 15, sans heures le 20\./);
  // Deux mois : un point, compté ; chacun sa rangée, qui mène à son panneau.
  const deux = A.lister({ points: P.pointsDeControle({ mois: [juin, { ...juin, mois: '2031-07', joursSansVols: ['2031-07-04'], joursSansHeures: undefined }] }) });
  const [p3] = K.points(deux, noms);
  assert.deepEqual([p3.constat, p3.n, p3.rangees.length], ['2 mois ont des jours sans vols ou sans heures.', 2, 2]);
  assert.deepEqual(deux.map(x => C.destination(x).lieu), ['mois:2031-06', 'mois:2031-07']);
});

test('un point groupé dont les objets se règlent ici (l’import) : « Régler un par un » ouvre son panneau, où sont leurs gestes', () => {
  const geste = c => [{ action: 'ajouter-cie', valeur: c, texte: 'L’ajouter' }, { action: 'ignorer', valeur: c, texte: 'L’ignorer' }];
  const l = A.lister({ points: [{ niveau: 'corriger', cle: 'import:ZX', importCode: 'ZX', titre: 'ZX : 3 vols de l’import ne sont dans aucune compagnie de votre liste', gestes: geste('ZX') },
    { niveau: 'corriger', cle: 'import:YY', importCode: 'YY', titre: 'YY : 1 vol de l’import n’est dans aucune compagnie de votre liste', gestes: geste('YY') }] });
  const [pt] = K.points(l, noms);
  assert.equal(pt.constat, '2 compagnies de l’import ne sont pas dans votre liste.');
  const page = C.html(l, { etat: 'ok', nomPage: x => x });
  assert.doesNotMatch(page, /data-ct-action/);
  assert.match(page, /data-ct-ouvrir="corriger\|import">Régler un par un →<\/button>/);
  const pan = C.panneau(pt, l, { nomPage: x => x });
  assert.deepEqual([...pan.matchAll(/data-ct-action="([^"]*)" data-ct-point="(\d)" data-ct-valeur="([^"]*)"/g)].map(m => m.slice(1).join(' ')),
    ['ajouter-cie 0 ZX', 'ignorer 0 ZX', 'ajouter-cie 1 YY', 'ignorer 1 YY']);
  // Un seul code : ses gestes restent sur le point.
  assert.match(C.html([l[0]], { etat: 'ok', nomPage: x => x }), /<b>La compagnie ZX de l’import n’est pas dans votre liste\.<\/b>[^]*data-ct-action="ajouter-cie"/);
});

test('le panneau : le constat, le conseil, la liste des objets ; en lecture seule, ses gestes sont grisés avec leur raison', () => {
  const l = A.lister({ anomalies: [
    { code: 'handling-sans', message: '2 vols EST : aucun handling ne charge cette compagnie.', compagnie: 'EST', service: 'quais', atelier: 'h1' },
    { code: 'handling-sans', message: '1 vol OU : aucun handling ne charge cette compagnie.', compagnie: 'OU', service: 'quais', atelier: 'h1' }] });
  const [pt] = K.points(l, noms);
  const pan = C.panneau(pt, l, { nomPage: x => x, verrou: true, ferme: () => true, motFerme: 'Lecture seule' });
  assert.match(pan, /<h2 id="ct-panneau-titre" tabindex="-1">Aucun handling ne charge 2 compagnies\.<\/h2>/);
  assert.match(pan, /<p class="ct-conseil">Leurs vols ne sont chargés par personne/);
  assert.equal((pan.match(/class="ct-objet"/g) || []).length, 2);
  assert.equal((pan.match(/ disabled /g) || []).length, 4, 'deux liens et deux « C’est voulu » grisés');
  assert.equal((pan.match(/class="ct-raison"/g) || []).length, 2, 'une raison par objet');
});
