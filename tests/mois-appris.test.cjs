/* Évolution 32 (c) — l'entrée des mois appris, « ory-apprentissage-v1 » (mois-appris.js) : par mois, ses vols (la forme
 * compacte de l'évolution 30) et ses heures (une ligne par jour et par rôle, les nombres lus), rien d'autre. Les gestes
 * sans écran : ajouter (qui dit d'abord ce qu'il remplacerait), retirer un mois (qui rend de quoi le remettre),
 * remettre, lister ; la place de chaque entrée ; une entrée abîmée ou une écriture refusée ne changent rien. Tout est
 * inventé : vols, compagnies, secteurs, rôles, heures. */
const test = require('node:test');
const assert = require('node:assert/strict');
const MA = require('../mois-appris.js');
const V = require('../vols-enregistres.js');
const EX = require('./export-fictif.cjs');
const AF = require('./apprentissage-fictif.cjs');

const LE = '2031-06-01T08:00:00.000Z';
/** Un stockage du navigateur, en mémoire ; `plein` : il refuse toute écriture, faute de place. */
function nouveau(plein = false) {
  const m = new Map();
  const st = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (st.plein) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, m, plein };
  return st;
}
const VOLS = [['date', 'vol_id', 'compagnie', 'type_avion', 'sens', 'heure_std', 'heure_sta', 'nb_BC', 'nb_PC', 'nb_YC', 'nb_CREW', 'nb_SPML'],
  ['2031-03-02', 'ZX101', 'Compagnie fictive', 'A320', 'DEP', '07:10', '', 0, 0, 150, 6, 2],
  ['2031-04-02', 'ZX101', 'Compagnie fictive', 'A320', 'DEP', '07:10', '', 0, 0, 120, 6, 1]];
const classeur = (heures, vols = VOLS, fichier = 'classeur.xlsx') => MA.lireClasseur([{ nom: 'Vols', lignes: vols }, { nom: 'Heures', lignes: heures }],
  { fichier, importeLe: LE });
const HEURES = AF.heures({ mois: 2, debut: '2031-03', roles: 3 });

test('ajouter un classeur : ses mois se rangent dans l’ordre ; un second dit d’abord ce qu’il remplacerait, partie par partie', () => {
  const st = nouveau();
  assert.deepEqual(MA.lister(st), { ok: true, mois: [] }, 'sans entrée : aucun mois');
  const r = MA.ajouter(st, classeur(HEURES));
  assert.equal(r.ok, true);
  assert.deepEqual(r.remplaces, []);
  const liste = MA.lister(st).mois;
  assert.deepEqual(liste.map(m => [m.mois, m.vols.vols, m.heures.roles, m.heures.lignes, m.heures.jours, m.jours, m.apprend]),
    [['2031-03', 1, 3, 93, 31, 1, true], ['2031-04', 1, 3, 90, 30, 1, true]]);
  assert.ok(liste.every(m => m.place > 0 && m.manque === null));
  // Un classeur des seules heures de mars : il remplacerait les heures de mars, pas ses vols.
  const mars = classeur(AF.heures({ mois: 1, debut: '2031-03', roles: 2, graine: 5 }), [VOLS[0]], 'mars.xlsx');
  assert.deepEqual(MA.remplacerait(st, mars), { ok: true, mois: [{ mois: '2031-03', vols: false, heures: true }], ecartees: [] });
  const avant = st.m.get(MA.CLE);
  assert.equal(st.m.get(MA.CLE), avant, 'demander ce qu’il remplacerait ne change rien');
  const r2 = MA.ajouter(st, mars);
  assert.deepEqual(r2.remplaces, [{ mois: '2031-03', vols: false, heures: true }]);
  const m3 = MA.lister(st).mois[0];
  assert.deepEqual([m3.heures.fichier, m3.heures.roles, m3.vols.fichier], ['mars.xlsx', 2, 'classeur.xlsx'], 'les vols de mars restent');
  // ↶ : ce que l'ajout a changé revient tel quel.
  assert.equal(MA.remettre(st, r2.defaire).ok, true);
  assert.equal(st.m.get(MA.CLE), avant);
});

test('l’export de l’ERP s’ajoute pour les vols ; un mois sans heures le dit, et n’apprend pas', () => {
  const st = nouveau();
  MA.ajouter(st, classeur(AF.heures({ mois: 1, debut: '2031-03', roles: 2 }), VOLS.slice(0, 2)));
  const ex = MA.lireExport([{ nom: 'Flights', lignes: EX.lignes({ mois: 2, parMois: 400, debut: '2031-03-01' }) }], { fichier: 'export.xlsx', importeLe: LE });
  assert.deepEqual(MA.remplacerait(st, ex).mois, [{ mois: '2031-03', vols: true, heures: false }]);
  assert.equal(MA.ajouter(st, ex).ok, true);
  const [mars, avril] = MA.lister(st).mois;
  assert.deepEqual([mars.vols.source, mars.vols.fichier, mars.heures.fichier, mars.apprend], ['export', 'export.xlsx', 'classeur.xlsx', true]);
  assert.deepEqual([avril.mois, avril.heures, avril.apprend, avril.manque, avril.jours], ['2031-04', null, false, 'ce mois a ses vols, pas ses heures : il n’entre pas dans le calcul', 0]);
  // Et l'inverse : des heures sans vols.
  const st2 = nouveau();
  MA.ajouter(st2, MA.lireClasseur([{ nom: 'Heures', lignes: AF.heures({ mois: 1, debut: '2031-05', roles: 2 }) }], { importeLe: LE }));
  assert.deepEqual(MA.lister(st2).mois.map(m => [m.mois, m.vols, m.apprend, m.manque]), [['2031-05', null, false, 'ce mois a ses heures, pas ses vols : il n’entre pas dans le calcul']]);
});

test('retirer un mois rend de quoi le remettre ; le remettre rend l’entrée d’avant, à l’octet près', () => {
  const st = nouveau();
  MA.ajouter(st, classeur(HEURES));
  const avant = st.m.get(MA.CLE);
  const r = MA.retirer(st, '2031-03');
  assert.equal(r.ok, true);
  assert.deepEqual(MA.lister(st).mois.map(m => m.mois), ['2031-04']);
  assert.equal(r.defaire.mois[0].mois, '2031-03');
  const remis = MA.remettre(st, r.defaire);
  assert.equal(remis.ok, true);
  assert.equal(st.m.get(MA.CLE), avant);
  // ↷ : le retirer de nouveau.
  assert.equal(MA.remettre(st, remis.defaire).ok, true);
  assert.deepEqual(MA.lister(st).mois.map(m => m.mois), ['2031-04']);
  assert.deepEqual(MA.retirer(st, '2031-09'), { ok: false, raison: 'mois passés : aucun mois passé 2031-09.' });
  // Le dernier mois retiré : l'entrée s'en va.
  MA.retirer(st, '2031-04');
  assert.equal(st.m.has(MA.CLE), false);
});

test('évolution 54 (b) : un mois dit chaque jour du calendrier sans vols et sans heures ; complet, rien de plus ; en cours, jusqu’à son dernier jour', () => {
  const vol = j => ['2031-06-' + String(j).padStart(2, '0'), 'ZX101', 'Compagnie fictive', 'A320', 'DEP', '07:10', '', 0, 0, 150, 6, 2];
  const du1erAu = n => Array.from({ length: n }, (_, i) => i + 1);
  const volsDe = jours => [VOLS[0], ...jours.map(vol)];
  const h = AF.heures({ mois: 1, debut: '2031-06', roles: 2 });
  const heuresDe = garde => [h[0], ...h.slice(1).filter(l => garde(+l[0].slice(8, 10)))];
  // Juin 2031, 30 jours : aucun vol le 12, aucune heure le 20.
  const st = nouveau();
  MA.ajouter(st, classeur(heuresDe(j => j !== 20), volsDe(du1erAu(30).filter(j => j !== 12))));
  const [juin] = MA.lister(st).mois;
  assert.deepEqual([juin.joursSansVols, juin.joursSansHeures, juin.jours, juin.apprend], [['2031-06-12'], ['2031-06-20'], 28, true]);
  assert.deepEqual(MA.listerDe(JSON.parse(st.m.get(MA.CLE))), MA.lister(st).mois, 'lister et listerDe disent la même chose');
  // Un mois complet : aucune clé de plus, la rangée d'avant.
  const st2 = nouveau();
  MA.ajouter(st2, classeur(h, volsDe(du1erAu(30))));
  const [plein] = MA.lister(st2, { aujourdhui: '2031-07-01' }).mois;
  assert.deepEqual(Object.keys(plein), ['mois', 'vols', 'heures', 'ecartees', 'jours', 'place', 'apprend', 'manque']);
  // Un mois encore en cours (celui d'aujourd'hui), rempli jusqu'au 15 : rien ne manque ; passé, ses quinze derniers jours manquent.
  const st3 = nouveau();
  MA.ajouter(st3, classeur(heuresDe(j => j <= 15), volsDe(du1erAu(15))));
  const [enCours] = MA.lister(st3, { aujourdhui: '2031-06-16' }).mois;
  assert.ok(!('joursSansVols' in enCours) && !('joursSansHeures' in enCours), 'en cours, rempli jusqu’au 15 : rien ne manque');
  const [plusTard] = MA.lister(st3, { aujourdhui: '2031-05-20' }).mois;
  assert.ok(!('joursSansVols' in plusTard), 'un mois d’après aujourd’hui se lit comme un mois en cours');
  const [passe] = MA.lister(st3, { aujourdhui: '2031-07-01' }).mois;
  assert.deepEqual([passe.joursSansVols.length, passe.joursSansVols[0], passe.joursSansHeures.length], [15, '2031-06-16', 15]);
  assert.deepEqual(MA.lister(st3).mois[0].joursSansVols, passe.joursSansVols, 'sans aujourd’hui : tout le calendrier');
  // En cours, un trou avant le dernier jour se dit.
  const st4 = nouveau();
  MA.ajouter(st4, classeur(heuresDe(j => j <= 15), volsDe(du1erAu(15).filter(j => j !== 3))));
  assert.deepEqual(MA.lister(st4, { aujourdhui: '2031-06-16' }).mois[0].joursSansVols, ['2031-06-03']);
  // Un mois sans ses heures, ou sans ses vols : pas de liste (« vols sans heures » le dit déjà).
  const st5 = nouveau();
  MA.ajouter(st5, MA.lireClasseur([{ nom: 'Vols', lignes: volsDe([1, 2]) }], { importeLe: LE }));
  const [seul] = MA.lister(st5).mois;
  assert.ok(!('joursSansVols' in seul) && !('joursSansHeures' in seul));
});

test('une entrée abîmée est refusée, sans rien perdre : aucun geste n’y touche', () => {
  const st = nouveau();
  MA.ajouter(st, classeur(HEURES));
  const bonne = JSON.parse(st.m.get(MA.CLE));
  const abimees = [['{"schema":"ory-apprentissage"', /l’entrée ne se lit pas/],
    [JSON.stringify({ ...bonne, version: 2 }), /version 2 inconnue/],
    [JSON.stringify({ ...bonne, mois: [{ ...bonne.mois[0], prix: 3 }] }), /2031-03 : champ inconnu « prix »/],
    [JSON.stringify({ ...bonne, mois: [{ ...bonne.mois[0], heures: { ...bonne.mois[0].heures, nom: 'x' } }] }), /2031-03, heures : champ inconnu « nom »/],
    [JSON.stringify({ ...bonne, mois: [{ ...bonne.mois[0], heures: { ...bonne.mois[0].heures, lignes: [[2, 0, 5, 0, 6, 0]] } }] }),
      /ligne 1 : heures supp titulaires \(6 h\) plus grandes que les heures réalisées titulaires \(5 h\)/],
    [JSON.stringify({ ...bonne, mois: [{ ...bonne.mois[0], heures: { ...bonne.mois[0].heures, lignes: [[32, 0, 5, 0, 0, 0]] } }] }), /ligne 1 : jour du mois invalide/],
    [JSON.stringify({ ...bonne, mois: [bonne.mois[1], bonne.mois[0]] }), /les mois se suivent dans l’ordre/],
    [JSON.stringify({ ...bonne, mois: [{ ...bonne.mois[0], mois: '2031-04' }, bonne.mois[1]] }), /chaque vol est daté, de ce mois/]];
  for (const [texte, raison] of abimees) {
    st.m.set(MA.CLE, texte);
    assert.match(MA.lister(st).raison, raison);
    assert.match(MA.ajouter(st, classeur(HEURES)).raison, raison);
    assert.match(MA.retirer(st, '2031-03').raison, raison);
    assert.equal(MA.remplacerait(st, classeur(HEURES)).ok, false);
    assert.equal(st.m.get(MA.CLE), texte, 'l’entrée abîmée reste telle quelle : rien n’est perdu');
  }
});

test('un mois aux cases écartées se garde, se relit, se compte et se retire ; ajouter les dit d’abord', () => {
  const st = nouveau();
  const E = ['date', 'secteur', 'rôle', 'heures réalisées titulaires', 'heures réalisées intérim', 'heures supp titulaires', 'heures supp intérim'];
  const h = [E, ['2031-03-02', 'Secteur froid', 'Préparateur', 8, 2, 9, 0], ['2031-03-02', 'Secteur quai', 'Chauffeur', 7, -1, 0, 0],
    ['2031-03-03', 'Secteur froid', 'Préparateur', 8, 2, 1, 0]];
  const lu = classeur(h, [VOLS[0]]);
  // Avant d'écrire : ce qu'il remplacerait, et ses cases écartées.
  const avant = MA.remplacerait(st, lu);
  assert.deepEqual(avant.ecartees.map(e => [e.date, e.role, e.categorie, e.code]),
    [['2031-03-02', 'Secteur froid / Préparateur', 'titulaires', 'supp'], ['2031-03-02', 'Secteur quai / Chauffeur', 'interim', 'negatif']]);
  assert.equal(st.m.get(MA.CLE), undefined, 'demander ne change rien');
  const r = MA.ajouter(st, lu);
  assert.deepEqual(r.ecartees, avant.ecartees, 'ajouter rend les mêmes');
  // Gardées, relues : le mois garde ses cases écartées, sans nombre ni nom ; la liste les compte, par raison.
  const e = JSON.parse(st.m.get(MA.CLE));
  assert.deepEqual(e.mois[0].heures.ecartees, [[2, 0, 't', 'supp'], [2, 1, 'i', 'negatif']]);
  assert.deepEqual(MA.lire(st).entree, e, 'relue telle quelle');
  const [m] = MA.lister(st).mois;
  assert.deepEqual([m.mois, m.ecartees, m.raisonsEcartees], ['2031-03', 2, { supp: 1, negatif: 1 }]);
  // Une case écartée relue de travers est refusée, en disant laquelle.
  const abime = x => { const c = JSON.parse(JSON.stringify(e)); c.mois[0].heures.ecartees = x; st.m.set(MA.CLE, JSON.stringify(c)); return MA.lister(st).raison; };
  assert.match(abime([[2, 0, 'x', 'supp']]), /case écartée 1 : \[jour, rang du rôle, t ou i, raison\] est attendu/);
  assert.match(abime([[3, 0, 't', 'supp']]), /case écartée 1 : ses heures sont écrites/);
  assert.match(abime([[2, 0, 't', 'supp'], [2, 0, 't', 'negatif']]), /case écartée 2 : écartée plus de fois que ce rôle n’a de lignes ce jour-là/);
  assert.match(abime([[9, 0, 't', 'supp']]), /case écartée 1 : aucune ligne ce jour-là pour ce rôle/);
  st.m.set(MA.CLE, JSON.stringify(e));
  // Retiré : le mois s'en va avec ses cases écartées ; ↶ les remet.
  const ret = MA.retirer(st, '2031-03');
  assert.equal(st.m.get(MA.CLE), undefined);
  assert.equal(MA.remettre(st, ret.defaire).ok, true);
  assert.deepEqual(JSON.parse(st.m.get(MA.CLE)), e);
  // Un double (deux lignes du même jour et du même rôle) : chaque ligne garde sa case écartée, rien n'est refusé ; relu,
  // le mois se lit comme le fichier, ligne par ligne.
  const R = require('../moteur/reel.js');
  for (const doubles of [[[8, 2, 9, 0], [8, 2, 9, 0]], [[8, 2, 9, 0], [8, 2, 1, 0]], [[8, 2, 1, 0], [8, 2, 9, 0]]]) {
    const st2 = nouveau(), lu2 = classeur([E, ...doubles.map(n => ['2031-03-02', 'Secteur froid', 'Préparateur', ...n])], [VOLS[0]]);
    const a = MA.ajouter(st2, lu2);
    assert.equal(a.ok, true, JSON.stringify(doubles) + ' : ' + a.raison);
    assert.equal(a.ecartees.length, doubles.filter(n => n[2] > n[0]).length);
    const direct = R.lireHeures([E, ...doubles.map(n => ['2031-03-02', 'Secteur froid', 'Préparateur', ...n])]).lu.lignes;
    const relu = MA.luDesMois(MA.lire(st2).entree.mois).lignes;
    const net = l => [l.titulaires, l.interim, l.supp, (l.ecartees || []).map(x => x.categorie + ' ' + x.code)];
    assert.deepEqual(relu.map(net), direct.map(net), JSON.stringify(doubles) + ' : relu comme lu');
    // Contrôlé, le double réintégré dit sa case une fois.
    const ctrl = R.controler(MA.luDesMois(MA.lire(st2).entree.mois), { reintegres: ['2031-03-02|Secteur froid / Préparateur'] });
    assert.deepEqual(ctrl.ecartees.map(x => x.cle), ['2031-03-02|Secteur froid / Préparateur|titulaires']);
  }
  // Un mois sans case écartée : rien de plus qu'avant.
  const sans = MA.ajouterA(MA.vide(), classeur(HEURES)).entree;
  assert.ok(sans.mois.every(x => !('ecartees' in x.heures)));
  assert.ok(MA.listerDe(sans).every(x => x.ecartees === 0 && !('raisonsEcartees' in x)));
});

test('une écriture refusée faute de place ne change rien, et dit quoi retirer', () => {
  const st = nouveau();
  MA.ajouter(st, classeur(HEURES));
  st.m.set(V.CLE, 'x'.repeat(5000));
  const avant = st.m.get(MA.CLE);
  st.plein = true;
  const r = MA.ajouter(st, classeur(AF.heures({ mois: 1, debut: '2031-05', roles: 3 }), [VOLS[0]]));
  assert.equal(r.ok, false);
  assert.match(r.raison, /^mois passés : le navigateur n’a plus de place pour ces 3 mois \(0,\d+ Mo\)\. Retirez des mois passés, ou ce qui prend le plus de place : « ory-vols-v1 » \(0 Mo\), puis recommencez\. Rien n’a changé\.$/);
  assert.equal(st.m.get(MA.CLE), avant, 'l’entrée reste celle d’avant');
  assert.equal(MA.retirer(st, '2031-03').ok, false);
  assert.equal(st.m.get(MA.CLE), avant);
});

test('aucune colonne de prix ni de nom ne sort jamais d’une entrée', () => {
  const st = nouveau();
  // Une feuille « Heures » qui porte en plus des noms de personnes et des montants : ni leurs en-têtes ni leurs valeurs ne sont gardés.
  const h = AF.heures({ mois: 1, debut: '2031-03', roles: 2 });
  const plus = h.map((l, i) => l.concat(i ? ['Personne fictive ' + i, 'Matricule-' + i, (i * 1.77).toFixed(2)] : ['nom', 'matricule', 'prix']));
  MA.ajouter(st, classeur(plus, [VOLS[0]]));
  MA.ajouter(st, MA.lireExport([{ nom: 'Flights', lignes: EX.lignes({ mois: 1, parMois: 600, debut: '2031-04-01' }) }], { fichier: 'export.xlsx', importeLe: LE }));
  const texte = st.m.get(MA.CLE);
  assert.doesNotMatch(texte, /Personne fictive|Matricule|nom"|prix|matricule/i);
  assert.doesNotMatch(texte, EX.INTERDITS);
  // L'entrée ne garde que ses champs : le mois, des vols (forme de l'évolution 30), des heures (rôles et nombres).
  const e = JSON.parse(texte);
  assert.deepEqual(Object.keys(e), ['schema', 'version', 'mois']);
  assert.deepEqual(Object.keys(e.mois[0].heures), ['fichier', 'importeLe', 'format', 'roles', 'lignes']);
  assert.ok(e.mois[0].heures.lignes.every(l => l.length === 6 && l.every(v => v === null || typeof v === 'number')));
});

test('les vols d’un mois appris se relisent aux règles d’import du moment', () => {
  const st = nouveau();
  MA.ajouter(st, MA.lireExport([{ nom: 'Flights', lignes: EX.lignes({ mois: 1, parMois: 600, debut: '2031-04-01' }) }], { fichier: 'export.xlsx', importeLe: LE }));
  const m = MA.lire(st).entree.mois[0];
  const tous = MA.volsDuMois(m), sansNord = MA.volsDuMois(m, { regles: { icaoExclus: ['NRD'] } });
  assert.ok(tous.some(v => v.cie === 'NRD') && sansNord.length < tous.length && !sansNord.some(v => v.cie === 'NRD'));
});

test('la place : chaque entrée de l’outil, de la plus grosse à la plus petite, et le total ; douze mois et un programme tiennent sous 4,5 Mo', () => {
  const st = nouveau();
  let entree = MA.vide();
  for (let k = 0; k < 12; k++) {
    const m = AF.moisApres('2031-03', k);
    const ex = MA.lireExport([{ nom: 'Flights', lignes: AF.exportDuMois(m, 20000, 7 + k) }], { fichier: 'export.xlsx', importeLe: LE });
    entree = MA.ajouterA(entree, { mois: ex.mois.filter(x => x.mois === m) }).entree;
    entree = MA.ajouterA(entree, MA.lireClasseur([{ nom: 'Heures', lignes: AF.heures({ mois: 1, debut: m, graine: 11 + k }) }], { importeLe: LE })).entree;
  }
  assert.equal(MA.ecrire(st, entree).ok, true);
  assert.equal(V.ecrire(st, V.CLE, V.deLExport(AF.exportDuMois('2032-03', 20000, 99), { fichier: 'programme.xlsx', importeLe: LE })).ok, true);
  st.m.set('ory-ui-theme', 'clair');
  const p = MA.place(st);
  assert.deepEqual(p.entrees.map(e => e.cle), [MA.CLE, V.CLE, 'ory-ui-theme']);
  assert.equal(p.total, p.entrees.reduce((n, e) => n + e.caracteres, 0));
  assert.equal(p.entrees[0].caracteres, MA.CLE.length + st.m.get(MA.CLE).length);
  assert.ok(p.total < 4.5 * 1024 * 1024, 'douze mois appris et un programme d’un mois : ' + p.total + ' caractères');
  assert.ok(MA.listerDe(entree).every(m => m.apprend && m.heures.roles === 40));
});

test('dans le fichier de sauvegarde : l’entrée s’ajoute la dernière, un mois par ligne ; sans mois appris, le texte ne change pas', () => {
  const entree = MA.ajouterA(MA.vide(), classeur(HEURES)).entree;
  const vide = JSON.stringify({ schema: 'ory-sauvegarde', version: 1, date: LE, contenu: {} }, null, 2);
  const plein = JSON.stringify({ schema: 'ory-sauvegarde', version: 1, date: LE, contenu: { 'ory-graphes-v1': { a: 1 } } }, null, 2);
  for (const base of [vide, plein]) {
    assert.equal(MA.texteDeLaSauvegarde(base, null), base);
    assert.equal(MA.texteDeLaSauvegarde(base, MA.vide()), base, 'aucun mois : le fichier tel quel');
    const texte = MA.texteDeLaSauvegarde(base, entree), lu = JSON.parse(texte);
    assert.deepEqual(lu, { ...JSON.parse(base), contenu: { ...JSON.parse(base).contenu, [MA.CLE]: entree } });
    assert.deepEqual(Object.keys(lu.contenu).slice(-1), [MA.CLE], 'la dernière entrée');
    assert.equal(texte.split('\n').filter(l => /^ {8}\{"mois":"2031-0[34]",/.test(l)).length, 2, 'un mois par ligne');
    assert.deepEqual(MA.deLaSauvegarde(lu), entree);
  }
  assert.throws(() => MA.texteDeLaSauvegarde('{"contenu": {"a": 1}}', entree), /mois passés : la sauvegarde ne finit pas par son contenu\./);
  assert.equal(MA.deLaSauvegarde({ contenu: {} }), null, 'une sauvegarde sans mois appris : rien');
  assert.equal(MA.deLaSauvegarde(null), null);
  assert.throws(() => MA.deLaSauvegarde({ contenu: { [MA.CLE]: { ...entree, version: 2 } } }), /^Error: mois passés : version 2 inconnue/);
});
