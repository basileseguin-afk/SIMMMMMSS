/* Évolution 32 (e) — les calages gardés (calages-gardes.js), l'entrée « ory-calages-v1 » : garder un calage appris, le
 * renommer, le supprimer et le remettre, utiliser l'un d'eux ou aucun ; vingt au plus ; la signature de ce qu'un calage
 * suppose (moteur/apprendre.js) ; la reprise de la politique d'avant (« ory-calage-v1 ») ; une entrée abîmée. L'unité
 * fictive de l'évolution 17 (tests/calage-17-fictif.cjs) et des heures fabriquées (tests/apprentissage-fictif.cjs) :
 * tout est inventé. */
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../tableur.js');
const PE = require('../moteur/periode.js');
const CO = require('../compagnies.js');
const W = require('../moteur/import-flights.js');
const MA = require('../mois-appris.js');
const A = require('../moteur/apprendre.js');
const CG = require('../calages-gardes.js');
const F = require('./calage-17-fictif.cjs');
const AF = require('./apprentissage-fictif.cjs');

const LE = '2026-12-01T08:00:00.000Z';
/** Un stockage de navigateur en mémoire ; `plein` : il refuse d'écrire, comme un navigateur sans place. */
function nouveau() {
  const m = new Map();
  const st = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (st.plein) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, m, plein: false };
  return st;
}
const copie = x => JSON.parse(JSON.stringify(x));

/** Un apprentissage sur l'unité fictive (trois mois appris), fait une fois : le calage appris et ce qu'il a supposé. */
let appris;
function apprentissage() {
  if (appris) return appris;
  const pret = CO.preparerSauvegarde(F.sauvegarde(), F.vols()), bilan = PE.depuisSauvegarde(pret.sauvegarde, pret.vols, {}, {}).bilan;
  const mois = MA.lireClasseur([{ nom: 'Vols', lignes: T.lireCsv(F.volsCsv()) }, { nom: 'Heures', lignes: AF.heuresDuBilan(bilan) }],
    { fichier: 'classeur.xlsx', importeLe: LE }).mois;
  const r = A.apprendre(F.sauvegarde(), mois, { correspondance: AF.CORRESPONDANCE, date: LE });
  appris = { r, mois, calage: A.calageDe(r) };
  return appris;
}
/** Le calage appris, sous un autre nom (et donc un autre identifiant, comme le serait un autre apprentissage). */
const autre = (c, k) => ({ ...copie(c), id: 'c' + String(k).padStart(8, '0'), nom: 'Calage ' + k });

test('garder un calage appris : il se relit tel quel, sans aucune heure réelle ; le même calage ne se garde pas deux fois', () => {
  const { calage, r } = apprentissage();
  assert.deepEqual(Object.keys(calage), ['id', 'nom', 'date', 'mois', 'politique', 'correspondance', 'signature', 'verdict']);
  const st = nouveau();
  assert.deepEqual(CG.lister(st), { ok: true, calages: [], utilise: null }, 'sans entrée : aucun calage');
  assert.deepEqual(CG.garder(st, calage), { ok: true, id: calage.id });
  const e = JSON.parse(st.getItem(CG.CLE));
  assert.deepEqual(e, { schema: 'ory-calages', version: 1, utilise: null, calages: [calage] }, 'gardé tel quel');
  assert.equal(CG.utilise(st), null, 'gardé, pas utilisé');
  // Aucune heure : pas d'autre jour que ceux de la période apprise et de la date du calage.
  const jours = new Set(JSON.stringify(e).match(/\d{4}-\d{2}-\d{2}/g));
  assert.deepEqual([...jours].sort(), [r.politique.periode.debut, r.politique.periode.fin, LE.slice(0, 10)].sort());
  assert.ok(!/heures|reel"|titulaires":\d+\.\d/.test(JSON.stringify(e.calages[0].verdict)), 'le verdict ne garde que des parts et des textes');
  const avant = st.getItem(CG.CLE);
  assert.deepEqual(CG.garder(st, calage), { ok: false, raison: 'calages gardés : ce calage est déjà gardé (« Calage de septembre 2026 à novembre 2026 »).' });
  assert.equal(st.getItem(CG.CLE), avant, 'refusé : rien ne bouge');
  assert.deepEqual(CG.lister(st, r.signature).calages, [{ id: calage.id, nom: 'Calage de septembre 2026 à novembre 2026', date: LE, mois: ['2026-09', '2026-10', '2026-11'],
    utilise: false, tient: true, verdict: 'tient', refaire: { aRefaire: false, parties: [], noms: [], texte: 'à jour' } }]);
});

test('renommer, utiliser, supprimer et remettre : chaque geste rend de quoi le défaire ; supprimer celui qui est utilisé, plus aucun ne l’est', () => {
  const { calage } = apprentissage(), st = nouveau(), b = autre(calage, 2);
  CG.garder(st, calage); CG.garder(st, b);
  // Renommer : le nom d'avant revient avec le geste ; un nom vide ou trop long est refusé.
  assert.deepEqual(CG.renommer(st, b.id, '  Calage d’essai  '), { ok: true, defaire: { id: b.id, nom: 'Calage 2' } });
  assert.equal(CG.lister(st).calages[1].nom, 'Calage d’essai');
  assert.deepEqual(CG.renommer(st, b.id, '   '), { ok: false, raison: 'calages gardés : un nom de 1 à 80 caractères est attendu.' });
  assert.deepEqual(CG.renommer(st, b.id, 'x'.repeat(81)), { ok: false, raison: 'calages gardés : un nom de 1 à 80 caractères est attendu.' });
  assert.deepEqual(CG.renommer(st, 'c-inconnu', 'Un nom'), { ok: false, raison: 'calages gardés : aucun calage « c-inconnu ».' });
  assert.equal(CG.renommer(st, b.id, 'x'.repeat(80)).ok, true, '80 caractères : accepté');
  CG.renommer(st, b.id, 'Calage 2');
  // Utiliser l'un, puis un autre, puis aucun : chaque geste rend celui d'avant.
  assert.deepEqual(CG.utiliser(st, calage.id), { ok: true, avant: null });
  assert.equal(CG.utilise(st).id, calage.id);
  assert.deepEqual(CG.utiliser(st, b.id), { ok: true, avant: calage.id });
  assert.deepEqual(CG.utiliser(st, null), { ok: true, avant: b.id });
  assert.equal(CG.utilise(st), null);
  assert.deepEqual(CG.utiliser(st, 'c-inconnu'), { ok: false, raison: 'calages gardés : aucun calage « c-inconnu ».' });
  // Supprimer celui qui est utilisé : plus aucun ne l'est ; le remettre le rend à sa place, utilisé.
  CG.utiliser(st, calage.id);
  const plein = st.getItem(CG.CLE);
  const s = CG.supprimer(st, calage.id);
  assert.deepEqual(s, { ok: true, defaire: { calage, rang: 0, utilise: true } });
  assert.deepEqual(CG.lister(st).calages.map(c => c.id), [b.id]);
  assert.equal(CG.utilise(st), null, 'supprimé : plus aucun calage utilisé');
  assert.deepEqual(CG.remettre(st, s.defaire), { ok: true, id: calage.id, utilise: true });
  assert.equal(st.getItem(CG.CLE), plein, 'remis : l’entrée d’avant, octet pour octet');
  assert.deepEqual(CG.remettre(st, s.defaire), { ok: false, raison: 'calages gardés : ce calage est déjà là (« Calage de septembre 2026 à novembre 2026 »).' });
  // Supprimé, puis un autre choisi : le remettre ne défait pas ce choix.
  const s3 = CG.supprimer(st, calage.id);
  CG.utiliser(st, b.id);
  assert.deepEqual(CG.remettre(st, s3.defaire), { ok: true, id: calage.id, utilise: false });
  assert.equal(CG.utilise(st).id, b.id, 'le calage choisi depuis reste utilisé');
  CG.utiliser(st, calage.id);
  // Supprimer celui qui n'est pas utilisé : l'utilisé le reste.
  const s2 = CG.supprimer(st, b.id);
  assert.deepEqual(s2.defaire, { calage: b, rang: 1, utilise: false });
  assert.equal(CG.utilise(st).id, calage.id);
  // Le dernier supprimé : l'entrée s'en va.
  CG.supprimer(st, calage.id);
  assert.equal(st.getItem(CG.CLE), null, 'plus aucun calage : plus d’entrée');
  assert.deepEqual(CG.remettre(st, null), { ok: false, raison: 'calages gardés : rien à remettre.' });
});

/* Évolution 32, seconde moitié : le verdict n'a plus que les trois seuils du total, chaque ligne son état ; un calage gardé
 * avant (quatre critères, des lignes sans état, une signature sans détail) se relit tel quel. */
test('un calage gardé d’avant, au verdict de quatre critères, se relit tel quel ; un calage d’aujourd’hui a trois critères et l’état de chaque ligne', () => {
  const { calage } = apprentissage();
  assert.deepEqual(calage.verdict.criteres.map(c => c.code), ['ecart', 'biais', 'bande']);
  assert.ok(calage.verdict.lignes.every(l => ['cale', 'calcul', 'constante', 'non-simule'].includes(l.etat)));
  const { temps, equipes, autres, ...parties } = calage.signature.parties;
  const avant = { ...copie(calage), id: 'c00000077', signature: { empreinte: calage.signature.empreinte, parties },
    verdict: { ...copie(calage.verdict), criteres: [...copie(calage.verdict.criteres), { code: 'lignes', tient: true, texte: 'toutes' }],
      lignes: calage.verdict.lignes.map(({ etat, erreur, ...l }) => l) } };
  const e = { schema: 'ory-calages', version: 1, utilise: null, calages: [avant] };
  assert.deepEqual(CG.valider(e), e, 'relu tel quel, champ par champ');
  // Ce qui ne se relit pas : un état inconnu, un écart qui n'est pas un nombre, des critères d'aucune des deux sortes.
  const faux = changer => { const x = copie(e); changer(x.calages[0]); return () => CG.valider(x); };
  assert.throws(faux(c => { c.verdict.lignes[0].etat = 'inconnu'; }), /une ligne du verdict est illisible/);
  assert.throws(faux(c => { c.verdict.lignes[0].erreur = 'beaucoup'; }), /une ligne du verdict est illisible/);
  assert.throws(faux(c => { c.verdict.criteres = c.verdict.criteres.slice(0, 2); }), /les critères du verdict sont illisibles/);
  assert.throws(faux(c => { c.signature.parties.temps = '0badc0de'; }), /signature illisible/, 'un détail à moitié');
});

test('vingt calages au plus : le vingt et unième est refusé, avec son message, et rien ne bouge', () => {
  const { calage } = apprentissage(), st = nouveau();
  for (let k = 1; k <= CG.MAX_CALAGES; k++) assert.equal(CG.garder(st, autre(calage, k)).ok, true, 'calage ' + k);
  assert.equal(CG.lister(st).calages.length, 20);
  const avant = st.getItem(CG.CLE);
  assert.deepEqual(CG.garder(st, calage), { ok: false, raison: 'calages gardés : 20 calages au plus : supprimez-en un avant d’en garder un autre.' });
  assert.equal(st.getItem(CG.CLE), avant);
  // Un supprimé, le vingt et unième entre ; le supprimé ne se remet plus (vingt de nouveau).
  const s = CG.supprimer(st, autre(calage, 1).id);
  assert.equal(CG.garder(st, calage).ok, true);
  assert.deepEqual(CG.remettre(st, s.defaire), { ok: false, raison: 'calages gardés : 20 calages au plus : supprimez-en un avant d’en remettre un.' });
  // Une entrée de vingt et un calages ne se relit pas.
  const e = JSON.parse(st.getItem(CG.CLE));
  e.calages.push(autre(calage, 99));
  assert.throws(() => CG.valider(e), /la liste des calages est invalide \(20 au plus\)/);
});

test('la signature change avec un réglage de calcul, la correspondance, une règle d’import, un mois appris ; pas avec une préférence d’affichage', () => {
  const { mois } = apprentissage();
  const base = () => ({ sauvegarde: F.sauvegarde(), correspondance: copie(AF.CORRESPONDANCE), decisions: {}, regles: W.reglesDeLaSauvegarde(F.sauvegarde()), mois, options: {} });
  const s0 = A.signatureDe(base());
  assert.match(s0.empreinte, /^[0-9a-f]{8}$/);
  // (Évolution 32, seconde moitié : le détail des réglages de l'unité — les temps par vol, les équipes, le reste.)
  assert.deepEqual(Object.keys(s0.parties), ['unite', 'temps', 'equipes', 'autres', 'correspondance', 'regles', 'mois']);
  assert.deepEqual(A.signatureDe(base()), s0, 'les mêmes données : la même signature');
  const changee = changer => { const o = base(); changer(o); return A.aRefaire(s0, A.signatureDe(o)); };
  const ateliers = o => o.sauvegarde.contenu['ory-ateliers-v1'].ateliers;
  // Ce qui change le calcul.
  // Ce qui a changé se dit en mots (évolution 32, seconde moitié) : les temps par vol, les équipes, les autres réglages de
  // l'unité, les rôles et services, les règles d'import, ses mois.
  assert.deepEqual(changee(o => { ateliers(o)[0].debut = '19:00'; }), { aRefaire: true, parties: ['equipes'], noms: ['les équipes'], texte: 'à refaire : les équipes ont changé' });
  assert.deepEqual(changee(o => { ateliers(o)[0].personnesSaisies = 3; }).parties, ['equipes'], 'un effectif saisi');
  assert.deepEqual(changee(o => { const b = o.sauvegarde.contenu['ory-modele-v1'].bareme; const k = Object.keys(b)[0]; b[k] = copie(b[k]); b[k].__essai = 1; }),
    { aRefaire: true, parties: ['temps'], noms: ['les temps par vol'], texte: 'à refaire : les temps par vol ont changé' }, 'le barème');
  assert.deepEqual(changee(o => { o.options = { decalage: 30 }; }).parties, ['autres'], 'le décalage des vols');
  assert.deepEqual(changee(o => { o.options = { heuresSup: true }; }).parties, ['autres'], 'une option qui change l’unité');
  assert.deepEqual(changee(o => { o.enchainer = false; }).parties, ['autres'], 'la règle d’enchaînement coupée');
  assert.deepEqual(changee(o => { o.sauvegarde.contenu['ory-ateliers-v1'].encadrement = { cuisine: { personnes: 1, presence: [{ de: '06:00', a: '14:00' }] } }; }).parties,
    ['equipes'], 'un encadrement saisi');
  assert.deepEqual(changee(o => { o.sauvegarde.contenu['orly-plan-v3'].zones[0].nom = 'QUAIS'; }), { aRefaire: true, parties: ['autres'],
    noms: ['les autres réglages de l’unité'], texte: 'à refaire : les autres réglages de l’unité ont changé' }, 'un service du plan renommé');
  assert.deepEqual(changee(o => { o.correspondance.bases.defaut.titulaires = 7.5; }), { aRefaire: true, parties: ['correspondance'], noms: ['les rôles et services'], texte: 'à refaire : les rôles et services ont changé' });
  assert.deepEqual(changee(o => { o.decisions = { joursEcartes: ['2026-10-05'] }; }).parties, ['correspondance'], 'les décisions accompagnent la correspondance');
  assert.deepEqual(changee(o => { o.regles = { ...o.regles, icaoExclus: ['ZZZ'] }; }), { aRefaire: true, parties: ['regles'], noms: ['les règles d’import'], texte: 'à refaire : les règles d’import ont changé' });
  assert.deepEqual(changee(o => { o.mois = o.mois.slice(1); }), { aRefaire: true, parties: ['mois'], noms: ['ses mois'], texte: 'à refaire : ses mois ont changé' });
  assert.deepEqual(changee(o => { o.mois = copie(o.mois); o.mois[0].heures.lignes[0][3] += 1; }).parties, ['mois'], 'une heure d’un mois appris');
  assert.deepEqual(changee(o => { o.correspondance.bases.defaut.titulaires = 7.5; o.mois = o.mois.slice(1); }).texte, 'à refaire : les rôles et services, ses mois ont changé');
  // Un calage gardé avant le détail (sa signature n'a que les quatre parties) : les réglages de l'unité, d'un mot.
  const { temps, equipes, autres, ...avantDetail } = s0.parties;
  const o2 = base(); ateliers(o2)[0].debut = '19:00';
  assert.deepEqual(A.aRefaire({ empreinte: s0.empreinte, parties: avantDetail }, A.signatureDe(o2)),
    { aRefaire: true, parties: ['unite'], noms: ['les réglages de l’unité'], texte: 'à refaire : les réglages de l’unité ont changé' });
  // Ce qui ne change pas le calcul : une préférence d'affichage, l'effectif qu'un calcul écrit, le dessin du plan.
  const pareille = changer => { const o = base(); changer(o); assert.deepEqual(A.signatureDe(o), s0); };
  pareille(o => { o.sauvegarde.contenu['ory-couleurs-compagnies-v1'] = { schema: 'ory-couleurs-compagnies', version: 1, couleurs: { ZX: '#123456' } }; });
  pareille(o => { o.sauvegarde.contenu['ory-graphes-v1'] = { schema: 'ory-graphes', version: 1, seuils: { rouge: 0.9 } }; });
  pareille(o => { const z = o.sauvegarde.contenu['orly-plan-v3'].zones[0]; z.x += 5; z.w += 2; z.color = '#000000'; z.visible = false; });
  pareille(o => { ateliers(o)[0].personnesSaisies = 2; ateliers(o)[0].personnes = 2; });
  const o = base(); ateliers(o)[0].personnesSaisies = 2; ateliers(o)[0].personnes = 9;
  assert.deepEqual(A.signatureDe(o), s0, 'un effectif calculé, l’effectif saisi restant le même');
  assert.deepEqual(A.signatureDe({ ...base(), enchainer: true }), s0, 'la règle d’enchaînement jouée : celle par défaut');
  const enc = presenceContrat => { const x = base(); x.sauvegarde.contenu['ory-ateliers-v1'].encadrement = { cuisine: { personnes: 1, presence: [{ de: '06:00', a: '14:00' }],
    ...(presenceContrat ? { presenceContrat } : {}) } }; return A.signatureDe(x); };
  assert.deepEqual(enc([{ de: '05:00', a: '13:00' }]), enc(null), 'la présence au contrat de l’encadrement ne change pas la charge');
});

test('la liste dit, avec la signature du moment, quel calage est à refaire ; rien n’est empêché', () => {
  const { calage, r } = apprentissage(), st = nouveau();
  CG.garder(st, calage); CG.utiliser(st, calage.id);
  const maintenant = { ...r.signature, parties: { ...r.signature.parties, regles: '00000000' } };
  const [c] = CG.lister(st, maintenant).calages;
  assert.deepEqual(c.refaire, { aRefaire: true, parties: ['regles'], noms: ['les règles d’import'], texte: 'à refaire : les règles d’import ont changé' });
  assert.equal(c.utilise, true, 'à refaire, il reste utilisé');
  assert.equal(CG.utilise(st).id, calage.id);
  assert.equal(CG.lister(st).calages[0].refaire, undefined, 'sans signature du moment : rien n’en est dit');
});

test('la reprise : la politique d’avant devient un calage gardé et utilisé, nommé d’après sa période ; « ory-calage-v1 » ne change pas', () => {
  const { r } = apprentissage(), st = nouveau();
  const politique = { ...copie(r.politique), date: '2026-11-30T09:00:00.000Z', periode: { debut: '2026-09-28', fin: '2026-11-29' }, signature: '0badc0de' };
  const ancien = JSON.stringify({ correspondance: AF.CORRESPONDANCE, decisions: { joursEcartes: ['2026-10-05'] }, politique });
  st.setItem('ory-calage-v1', ancien);
  const rep = CG.reprendreDuStockage(st);
  assert.equal(rep.ok, true);
  assert.match(rep.id, /^r[0-9a-f]{8}$/);
  assert.equal(st.getItem('ory-calage-v1'), ancien, 'l’entrée d’avant ne change pas');
  const e = JSON.parse(st.getItem(CG.CLE));
  assert.equal(e.utilise, rep.id, 'repris : utilisé');
  const [c] = e.calages;
  assert.equal(c.nom, 'Calage du 28 septembre 2026 au 29 novembre 2026');
  assert.equal(c.date, '2026-11-30T09:00:00.000Z');
  assert.deepEqual(c.mois, ['2026-09', '2026-10', '2026-11']);
  assert.deepEqual(c.politique, politique);
  assert.deepEqual(c.correspondance, AF.CORRESPONDANCE);
  assert.deepEqual(c.signature, { empreinte: '0badc0de', parties: null }, 'la signature d’avant, sans ses parties');
  assert.equal(c.verdict, null, 'pas de verdict');
  assert.deepEqual(CG.lister(st, r.signature).calages[0], { id: rep.id, nom: c.nom, date: c.date, mois: c.mois, utilise: true, tient: null,
    verdict: 'pas de verdict : repris d’avant', refaire: { aRefaire: true, parties: [], texte: 'à refaire : repris d’avant, ce qu’il suppose n’est pas connu' } });
  // Reprise deux fois : rien de plus, pas un second calage ; le choix fait depuis (aucun calage utilisé) reste.
  CG.utiliser(st, null);
  const avant = st.getItem(CG.CLE);
  assert.deepEqual(CG.reprendreDuStockage(st), { ok: true, rien: true });
  assert.equal(st.getItem(CG.CLE), avant);
  // Le 1er du mois s'écrit « 1er » ; une politique sans période ni date se nomme « Calage repris », du mois de la reprise.
  const r1 = CG.reprendre(CG.vide(), { correspondance: AF.CORRESPONDANCE, politique: { ...politique, periode: { debut: '2026-10-01', fin: '2026-10-31' } } });
  assert.equal(r1.entree.calages[0].nom, 'Calage du 1er octobre 2026 au 31 octobre 2026');
  const r2 = CG.reprendre(CG.vide(), { correspondance: AF.CORRESPONDANCE, politique: { ...politique, date: null, periode: null, signature: null } }, { date: LE });
  assert.deepEqual([r2.entree.calages[0].nom, r2.entree.calages[0].mois, r2.entree.calages[0].date, r2.entree.calages[0].signature],
    ['Calage repris', ['2026-12'], LE, { empreinte: null, parties: null }]);
  // Une date de politique qui n'existe pas : l'instant de la reprise ; une période à l'envers est refusée, en le disant.
  const r3 = CG.reprendre(CG.vide(), { correspondance: AF.CORRESPONDANCE, politique: { ...politique, date: '2031-99-99' } }, { date: LE });
  assert.equal(r3.entree.calages[0].date, LE);
  assert.throws(() => CG.reprendre(CG.vide(), { correspondance: AF.CORRESPONDANCE, politique: { ...politique, periode: { debut: '2026-11-29', fin: '2026-09-28' } } }),
    { message: 'calages gardés : reprise : la période calculée (du 2026-11-29 au 2026-09-28) n’est pas une période.' });
  assert.throws(() => CG.reprendre(CG.vide(), { correspondance: AF.CORRESPONDANCE, politique: { ...politique, periode: { debut: '2026-02-30', fin: '2026-03-02' } } }),
    /la période calculée \(du 2026-02-30 au 2026-03-02\) n’est pas une période/);
  // Sans politique, rien ; une entrée d'avant illisible ne touche à rien.
  assert.equal(CG.reprendre(CG.vide(), { correspondance: AF.CORRESPONDANCE, decisions: {} }), null);
  assert.equal(CG.reprendre(CG.vide(), null), null);
  const st2 = nouveau(); st2.setItem('ory-calage-v1', JSON.stringify({ correspondance: AF.CORRESPONDANCE, decisions: {} }));
  assert.deepEqual(CG.reprendreDuStockage(st2), { ok: true, rien: true });
  assert.equal(st2.getItem(CG.CLE), null);
  st2.setItem('ory-calage-v1', '{abîmé');
  assert.deepEqual(CG.reprendreDuStockage(st2), { ok: false, raison: 'calages gardés : reprise, « ory-calage-v1 » ne se lit pas.' });
  st2.setItem('ory-calage-v1', JSON.stringify({ correspondance: AF.CORRESPONDANCE, politique: { lignes: [{ nom: 'Cuisine', modele: 'inconnu' }] } }));
  assert.match(CG.reprendreDuStockage(st2).raison, /^calages gardés : reprise : politique d’effectif, ligne 1 : modèle inconnu « inconnu »/);
  assert.equal(st2.getItem(CG.CLE), null);
});

test('une entrée abîmée est refusée sans rien perdre : elle se lit avec son erreur, aucun geste ne l’écrase', () => {
  const { calage } = apprentissage();
  const entree = { schema: 'ory-calages', version: 1, utilise: calage.id, calages: [calage] };
  const cas = [
    ['{pas du json', 'calages gardés : l’entrée ne se lit pas.'],
    [JSON.stringify({ ...entree, schema: 'autre' }), 'calages gardés : ce ne sont pas des calages gardés (« ory-calages »).'],
    [JSON.stringify({ ...entree, version: 2 }), 'calages gardés : version 2 inconnue (1 attendue).'],
    [JSON.stringify({ ...entree, utilise: 'c-absent' }), 'calages gardés : le calage utilisé « c-absent » n’est pas dans la liste.'],
    [JSON.stringify({ ...entree, calages: [calage, calage] }), 'calages gardés : deux calages ont l’identifiant « ' + calage.id + ' ».'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, heures: [] }] }), 'calages gardés : calage 1 : champ inconnu « heures ».'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, nom: '' }] }), 'calages gardés : calage 1 : un nom de 1 à 80 caractères est attendu.'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, mois: ['2026-10', '2026-09'] }] }), 'calages gardés : calage 1 : les mois passés sont une liste de mois (AAAA-MM), dans l’ordre.'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, date: 'hier' }] }), 'calages gardés : calage 1 : la date est illisible.'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, signature: { empreinte: 'x' } }] }), 'calages gardés : calage 1 : signature illisible.'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, verdict: { ...calage.verdict, criteres: [] } }] }), 'calages gardés : calage 1 : les critères du verdict sont illisibles.'],
    [JSON.stringify({ ...entree, calages: [{ ...calage, politique: null }] }), 'calages gardés : calage 1 : la politique manque.']
  ];
  for (const [brut, raison] of cas) {
    const st = nouveau(); st.setItem(CG.CLE, brut);
    assert.deepEqual(CG.lire(st), { entree: null, erreur: raison }, raison);
    assert.deepEqual(CG.lister(st), { ok: false, raison });
    for (const r of [CG.garder(st, autre(calage, 3)), CG.utiliser(st, null), CG.supprimer(st, calage.id), CG.renommer(st, calage.id, 'Nom')])
      assert.deepEqual(r, { ok: false, raison });
    assert.equal(CG.utilise(st), null);
    assert.equal(st.getItem(CG.CLE), brut, 'l’entrée abîmée reste telle quelle');
  }
  // Une entrée saine se relit ; un calage d'une entrée relue est recopié, pas partagé.
  const st = nouveau(); st.setItem(CG.CLE, JSON.stringify(entree));
  assert.deepEqual(CG.lire(st), { entree, erreur: null });
});

test('le navigateur sans place : rien n’est écrit, l’entrée reste celle d’avant, le refus dit quoi faire', () => {
  const { calage } = apprentissage(), st = nouveau();
  CG.garder(st, calage);
  const avant = st.getItem(CG.CLE);
  st.plein = true;
  const raison = 'calages gardés : le navigateur n’a plus de place. Supprimez un calage gardé, ou des mois passés, puis recommencez. Rien n’a changé.';
  assert.deepEqual(CG.garder(st, autre(calage, 2)), { ok: false, raison });
  assert.deepEqual(CG.renommer(st, calage.id, 'Autre nom'), { ok: false, raison });
  assert.equal(st.getItem(CG.CLE), avant);
  // Un calage gardé : quelques kilo-octets de paramètres.
  assert.ok(avant.length < 8 * 1024, avant.length + ' caractères');
});
