/* Évolution 33 (PROMPT 45a, partie b) — les fournisseurs se règlent commande par commande.
 *
 * Au départ, une commande se fournit, à chaque étape de son chemin, chez les fournisseurs que ses liens disent. Cocher ou
 * décocher dans sa fiche vaut pour elle seule : une exception à son chemin, gardée avec l'unité
 * (`fournisseursCommandes = { commande: { étape: { fournisseur: vrai | faux } } }`). Le calcul la lit en assemblant ses
 * arguments (moteur/journee.js) : la commande qui s'écarte reçoit son chemin à elle, dans les arguments seulement.
 * Ce fichier relit :
 *   - sans exception, le résultat de la base, champ par champ (l'unité fictive, une exception égale au chemin) ;
 *   - une commande qui retire un fournisseur à une étape : elle seule change, pas les autres commandes du même chemin ;
 *   - le même choix deux fois, le même résultat ;
 *   - une sauvegarde d'avant, avec un client « en partie » : relue comme avant ;
 *   - la copie d'une compagnie, son renommage, son retrait ; « Copier d'une autre commande » ;
 *   - « Faire pareil pour toutes les commandes d'un service » : ce qu'il écrit, et combien de commandes il change.
 * Services, équipes, vols et compagnies fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const P = require('../moteur/production.js');
const J = require('../moteur/journee.js');
const A = require('../ateliers.js');
const F = require('../fournisseurs.js');
const CG = require('../compagnies-gestes.js');
const CF = require('../commande-fiche.js');
const OJ = require('../outils/simuler-journee.cjs');
const FIC = require('./plan-rejoue-fictif.cjs');

const copie = x => JSON.parse(JSON.stringify(x));
const etatDe = s => s.contenu['ory-ateliers-v1'];

/**
 * L'unité fictive (tests/plan-rejoue-fictif.cjs), le magasin ouvert plus tard (05:00) : le lien « magasin → montage » y
 * fait attendre les commandes. EST/YC est seule dans son lot (le robot) ; NORD/YC, SUD/YC et OUEST/YC suivent le même
 * chemin (« Sans cuisine »).
 */
function sauvegarde(fc) {
  const s = FIC.sauvegardeFictive();
  etatDe(s).ateliers.find(a => a.id === 'mag').ouverture.de = '05:00';
  if (fc !== undefined) etatDe(s).fournisseursCommandes = fc;
  return s;
}

/** La journée de l'unité, jouée par l'outil (le même calcul que la page) : { resultat, args }. */
async function jouer(s, csv = FIC.volsCsv()) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-fournisseurs-commandes-'));
  try {
    const sv = path.join(dir, 'unite-fictive.json'), vols = path.join(dir, 'vols-fictifs.csv');
    fs.writeFileSync(sv, JSON.stringify(s)); fs.writeFileSync(vols, csv);
    const sortie = await OJ.simulerJournee(sv, vols);
    return { resultat: copie(sortie.resultat), args: copie(sortie.args) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** Les lots, par équipe et par commandes : { « rb EST/YC » : { debut, fin, pret, attente } }. */
const lots = r => Object.fromEntries(r.lots.map(l => [l.atelier + ' ' + (l.classes || []).join('+'),
  { debut: l.debut, fin: l.fin, pret: l.pret, attente: l.attente }]));
/** Les étapes d'où une commande reçoit, au Montage, d'après les arguments du calcul. */
const amontsDuMontage = (args, id) => {
  const routes = P.routesDesClasses(args.classes, args), r = routes.get(id);
  return r ? [...(r.amonts.prepa || [])].sort() : null;
};

/* ---- sans exception, le résultat de la base ---------------------------------------------------------------------- */

test('sans exception, les arguments sont ceux de l’état, tels quels', () => {
  const etat = A.valider(etatDe(sauvegarde()));
  assert.equal('fournisseursCommandes' in etat, false);
  assert.equal(J.cheminsDuCalcul(etat), etat, 'l’état lui-même, sans copie');
  assert.equal(J.cheminsDuCalcul({ ...etat, fournisseursCommandes: {} }).parcours, etat.parcours);
  // Une exception égale à son chemin, même non mise au propre : aucun chemin à part.
  const egale = { ...etat, fournisseursCommandes: { 'EST/YC': { prepa: { magasin: true }, cuisine: { magasin: false } } } };
  assert.equal(J.cheminsDuCalcul(egale), egale);
});

test('sans exception, le résultat de la base : aucune liste, une liste vide, une exception égale au chemin', async () => {
  const base = await jouer(sauvegarde());
  for (const fc of [{}, { 'EST/YC': { prepa: { magasin: true } } }, { 'NORD/BC': { cuisine: { magasin: false } } }]) {
    const r = await jouer(sauvegarde(fc));
    assert.deepEqual(r.args, base.args, JSON.stringify(fc));
    assert.deepEqual(r.resultat, base.resultat, JSON.stringify(fc));
  }
});

/* ---- une commande s'écarte de son chemin ---------------------------------------------------------------------------- */

test('une commande qui retire un fournisseur à une étape : elle seule change, pas les autres commandes du même chemin', async () => {
  const base = await jouer(sauvegarde()), r = await jouer(sauvegarde({ 'EST/YC': { prepa: { magasin: false } } }));
  // Les arguments : EST/YC a son chemin à elle ; les autres commandes de « Sans cuisine » gardent le leur.
  assert.deepEqual(r.args.parcoursClasse, { ...base.args.parcoursClasse, 'EST/YC': 'sans-cuisine · EST/YC' });
  assert.deepEqual(r.args.parcours.slice(0, base.args.parcours.length), base.args.parcours, 'les chemins de l’unité, tels quels');
  const propre = r.args.parcours.find(p => p.id === 'sans-cuisine · EST/YC');
  assert.equal(propre.nom, 'Sans cuisine · EST/YC', 'son nom dit la commande');
  assert.equal(propre.liens.some(l => l.de === 'magasin'), false);
  assert.equal(propre.noeuds.includes('magasin'), false, 'sans client dans ce chemin, le magasin en sort');
  assert.deepEqual(amontsDuMontage(base.args, 'EST/YC'), ['dotation', 'magasin', 'preparation']);
  assert.deepEqual(amontsDuMontage(r.args, 'EST/YC'), ['dotation', 'preparation']);
  for (const id of ['NORD/YC', 'SUD/YC', 'OUEST/YC', 'NORD/BC'])
    assert.deepEqual(amontsDuMontage(r.args, id), amontsDuMontage(base.args, id), id);
  // Le résultat : le lot d'EST/YC n'attend plus le magasin ; aucun autre lot ne bouge.
  const a = lots(base.resultat), b = lots(r.resultat);
  assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort());
  assert.equal(a['rb EST/YC'].pret, 5 * 60);
  assert.ok(b['rb EST/YC'].debut < a['rb EST/YC'].debut, 'il commence plus tôt');
  assert.equal(b['rb EST/YC'].attente, 0);
  for (const k of Object.keys(a)) if (k !== 'rb EST/YC') assert.deepEqual(b[k], a[k], k);
  assert.deepEqual(r.resultat.effectifs, base.resultat.effectifs);
});

test('une commande qui ajoute un fournisseur que son chemin n’a pas : le fournisseur entre dans son chemin à elle', () => {
  const etat = A.valider(etatDe(sauvegarde()));
  const sans = etat.parcours.find(p => p.id === 'sans-cuisine');
  sans.liens = sans.liens.filter(l => l.de !== 'magasin'); sans.noeuds = sans.noeuds.filter(n => n !== 'magasin');
  const e = A.valider({ ...etat, fournisseursCommandes: { 'SUD/YC': { prepa: { magasin: true } } } });
  const c = J.cheminDeLaCommande(e, 'SUD/YC');
  assert.equal(c.noeuds.includes('magasin'), true);
  assert.equal(c.liens.some(l => l.de === 'magasin' && l.vers === 'prepa'), true);
  assert.equal(J.cheminDeLaCommande(e, 'NORD/YC'), e.parcours.find(p => p.id === 'sans-cuisine'), 'les autres suivent le chemin');
});

test('le même choix deux fois, le même résultat ; revenu au chemin, il ne se garde plus', async () => {
  const etat = A.valider(etatDe(sauvegarde()));
  assert.equal(F.reglerCommande(etat, 'EST/YC', 'prepa', 'magasin', false), true);
  const une = copie(etat);
  assert.equal(F.reglerCommande(etat, 'EST/YC', 'prepa', 'magasin', false), false, 'rien ne change la seconde fois');
  assert.deepEqual(etat, une);
  assert.deepEqual(etat.fournisseursCommandes, { 'EST/YC': { prepa: { magasin: false } } });
  const s1 = sauvegarde(), s2 = sauvegarde();
  etatDe(s1).fournisseursCommandes = une.fournisseursCommandes; etatDe(s2).fournisseursCommandes = copie(etat.fournisseursCommandes);
  const [r1, r2] = [await jouer(s1), await jouer(s2)];
  assert.deepEqual(r2.resultat, r1.resultat);
  assert.equal(F.reglerCommande(etat, 'EST/YC', 'prepa', 'magasin', true), true);
  assert.equal('fournisseursCommandes' in etat, false, 'égal au chemin, le choix part');
});

test('ce qu’une commande dit d’elle-même : se fournit-elle, et est-elle comme son chemin', () => {
  const etat = A.valider({ ...etatDe(sauvegarde()), fournisseursCommandes: { 'EST/YC': { prepa: { magasin: false } } } });
  assert.equal(F.seFournit(etat, 'EST/YC', 'prepa', 'magasin'), false);
  assert.equal(F.seFournit(etat, 'SUD/YC', 'prepa', 'magasin'), true, 'ce que dit son chemin');
  assert.equal(F.seFournit(etat, 'SUD/YC', 'preparation', 'magasin'), false);
  assert.equal(F.pasCommeSonChemin(etat, 'EST/YC', 'prepa'), true);
  assert.equal(F.pasCommeSonChemin(etat, 'SUD/YC', 'prepa'), false);
  assert.equal(F.pasCommeSonChemin(etat, 'EST/YC', 'preparation'), false);
});

/* ---- la sauvegarde ---------------------------------------------------------------------------------------------- */

test('les exceptions se gardent avec l’unité : relues telles quelles, mises au propre', () => {
  const brut = { ...etatDe(sauvegarde()), fournisseursCommandes: {
    'EST/YC': { prepa: { magasin: false, preparation: 'oui' }, cuisine: { magasin: true } },   // la cuisine n'est pas dans son chemin
    'NORD/BC': { prepa: { magasin: true } },                                                    // égal au chemin : rien à garder
    'pas une commande': { prepa: { magasin: false } },
    'ZZZ/YC': { prepa: { magasin: false } },                                                    // suit le chemin de sa classe
    'SUD/YC': [], 'OUEST/YC': { prepa: { prepa: false } }
  } };
  const e = A.valider(copie(brut));
  assert.deepEqual(e.fournisseursCommandes, { 'EST/YC': { prepa: { magasin: false } }, 'ZZZ/YC': { prepa: { magasin: false } } });
  assert.deepEqual(A.valider(copie(e)), e, 'relue telle quelle');
  assert.deepEqual(JSON.parse(JSON.stringify(e)).fournisseursCommandes, e.fournisseursCommandes);
  // Une commande dont le chemin perd l'étape perd l'exception de cette étape.
  const sans = copie(e); sans.parcoursCabine.YC = 'complet';
  const c = sans.parcours.find(p => p.id === 'complet'); c.liens = c.liens.filter(l => l.vers !== 'prepa'); c.noeuds = c.noeuds.filter(n => n !== 'prepa');
  assert.equal('fournisseursCommandes' in A.valider(sans), false);
});

test('une sauvegarde d’avant, avec un client « en partie » : relue comme avant', async () => {
  // Le magasin fournit le Montage dans « Complet », pas dans « Sans cuisine » : un client en partie.
  const s = sauvegarde(), sc = etatDe(s).parcours.find(p => p.id === 'sans-cuisine');
  sc.liens = sc.liens.filter(l => l.de !== 'magasin'); sc.noeuds = sc.noeuds.filter(n => n !== 'magasin');
  const etat = A.valider(copie(etatDe(s)));
  assert.equal('fournisseursCommandes' in etat, false, 'rien n’est ajouté à la relecture');
  assert.deepEqual(etat.parcours, A.valider(copie(etatDe(s))).parcours);
  assert.equal(F.seFournit(etat, 'NORD/BC', 'prepa', 'magasin'), true);
  assert.equal(F.seFournit(etat, 'NORD/YC', 'prepa', 'magasin'), false);
  for (const id of ['NORD/BC', 'NORD/YC']) assert.equal(F.pasCommeSonChemin(etat, id, 'prepa'), false, id);
  // Le calcul lit les chemins tels quels : aucun chemin à part, et le même résultat qu'avec une liste vide.
  const r = await jouer(s), vide = copie(s); etatDe(vide).fournisseursCommandes = {};
  assert.equal(r.args.parcours.length, 2);
  assert.deepEqual(r.args.parcoursClasse, {});
  assert.deepEqual((await jouer(vide)).resultat, r.resultat);
});

test('une sauvegarde d’après, relue par le code d’avant (la version 2) : il laisse les exceptions et lit les chemins', () => {
  globalThis.MoteurProduction = require('../v2/moteur/production.js');
  globalThis.OrlyParcours = require('../v2/parcours.js');
  const V2 = require('../v2/ateliers.js');
  const e = A.valider({ ...etatDe(sauvegarde()), fournisseursCommandes: { 'EST/YC': { prepa: { magasin: false } } } });
  const relu = V2.valider(copie(e));
  assert.equal('fournisseursCommandes' in relu, false);
  assert.deepEqual(relu.parcours, e.parcours, 'les chemins, tels que la sauvegarde les porte');
});

test('une exception qui ferait boucler son chemin ne se garde pas, et ne se coche pas', () => {
  const etat = A.valider(etatDe(sauvegarde()));
  // Le Montage fournirait la Préparation froide, qui fournit le Montage : une boucle.
  assert.equal(F.reglerCommande(etat, 'SUD/YC', 'preparation', 'prepa', true), false);
  assert.equal('fournisseursCommandes' in etat, false);
  const e = A.valider({ ...etat, fournisseursCommandes: { 'SUD/YC': { preparation: { prepa: true }, prepa: { magasin: false } } } });
  assert.deepEqual(e.fournisseursCommandes, { 'SUD/YC': { prepa: { magasin: false } } });
});

test('une sauvegarde au-delà des plafonds est refusée, et l’erreur dit lequel ; un nom réservé ne passe pas', () => {
  const trop = Object.fromEntries(Array.from({ length: 2001 }, (_, i) => ['C' + i + '/YC', { prepa: { magasin: false } }]));
  assert.throws(() => F.lireCommandes(trop), /au plus 2000 commandes/);
  const fournisseurs = Object.fromEntries(Array.from({ length: 51 }, (_, i) => ['f' + i, false]));
  assert.throws(() => F.lireCommandes({ 'NORD/YC': { prepa: fournisseurs } }), /étape prepa : au plus 50/);
  const brut = JSON.parse('{"NORD/YC":{"__proto__":{"magasin":false},"prepa":{"__proto__":true,"constructor":false,"magasin":false}}}');
  const lu = F.lireCommandes(brut);
  assert.deepEqual(lu, { 'NORD/YC': { prepa: { magasin: false } } });
  assert.equal(Object.getPrototypeOf(lu['NORD/YC']), Object.prototype);
});

/* ---- les gestes sur une compagnie et sur une commande ------------------------------------------------------------- */

const AVEC_EST = () => A.valider({ ...etatDe(sauvegarde()), fournisseursCommandes: { 'EST/YC': { prepa: { magasin: false } } } });

test('« Créer une compagnie comme une autre » copie les fournisseurs de chaque commande', () => {
  const etat = AVEC_EST();
  const r = CG.copier(etat, {}, { modele: 'EST', nom: 'NEUVE', cabines: ['YC', 'CREW'], classesModele: ['YC', 'CREW'] });
  assert.deepEqual(r.etat.fournisseursCommandes, { 'EST/YC': { prepa: { magasin: false } }, 'NEUVE/YC': { prepa: { magasin: false } } });
  assert.notEqual(r.etat.fournisseursCommandes['NEUVE/YC'], r.etat.fournisseursCommandes['EST/YC'], 'une copie, pas le même objet');
  assert.deepEqual(etat.fournisseursCommandes, { 'EST/YC': { prepa: { magasin: false } } }, 'le modèle ne bouge pas');
  assert.equal(F.seFournit(A.valider(r.etat), 'NEUVE/YC', 'prepa', 'magasin'), false);
});

test('renommer une compagnie renomme ses commandes ; la retirer, ou ôter une classe, emporte leurs fournisseurs', () => {
  const etat = AVEC_EST();
  assert.deepEqual(CG.renommer(etat, {}, 'EST', 'LEVANT').etat.fournisseursCommandes, { 'LEVANT/YC': { prepa: { magasin: false } } });
  const sans = CG.retirerDeLaListe(etat, null, 'EST');
  assert.equal('fournisseursCommandes' in sans, false);
  assert.equal(CG.retirerDeLaListe(etat, null, 'NORD').fournisseursCommandes, etat.fournisseursCommandes, 'une autre compagnie : rien ne part');
  assert.equal('fournisseursCommandes' in CG.classe(etat, null, 'EST', 'YC', false), false);
  assert.deepEqual(CG.classe(etat, null, 'EST', 'CREW', false).fournisseursCommandes, etat.fournisseursCommandes);
  assert.deepEqual(CG.classe(etat, null, 'EST', 'BC', true).fournisseursCommandes, etat.fournisseursCommandes);
});

test('« Copier d’une autre commande » : la cible se fournit comme la source', () => {
  const etat = AVEC_EST();
  assert.deepEqual(CF.copier({ etat, bareme: {} }, 'EST/YC', 'SUD/YC').etat.fournisseursCommandes,
    { 'EST/YC': { prepa: { magasin: false } }, 'SUD/YC': { prepa: { magasin: false } } });
  assert.equal('fournisseursCommandes' in CF.copier({ etat, bareme: {} }, 'NORD/YC', 'EST/YC').etat, false, 'la source suit son chemin : la cible aussi');
});

/* ---- « Faire pareil pour les autres commandes du service » -------------------------------------------------------- */

test('pareil pour toutes : le lien s’écrit dans chaque chemin, plus aucune commande ne s’en écarte, et il dit combien ont changé', () => {
  const etat = AVEC_EST(), commandes = ['NORD/BC', 'NORD/YC', 'SUD/YC', 'EST/YC', 'EST/CREW'];
  assert.deepEqual(F.commandesDe(etat, 'prepa', commandes), commandes);
  const r = F.reglerPourToutes(etat, 'prepa', 'magasin', false, commandes);
  assert.deepEqual(r.changees, ['NORD/BC', 'NORD/YC', 'SUD/YC', 'EST/CREW'], 'EST/YC se fournissait déjà ailleurs');
  assert.equal('fournisseursCommandes' in etat, false);
  assert.equal(etat.parcours.some(p => p.liens.some(l => l.de === 'magasin')), false);
  for (const id of commandes) assert.equal(F.seFournit(etat, id, 'prepa', 'magasin'), false, id);
  const retour = F.reglerPourToutes(etat, 'prepa', 'magasin', true, commandes);
  assert.deepEqual(retour.changees, commandes);
  assert.equal(etat.parcours.every(p => p.liens.some(l => l.de === 'magasin' && l.vers === 'prepa')), true);
});
