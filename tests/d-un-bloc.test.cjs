/* Évolution 45 (c) (PROMPT 55) — « d’un bloc » : un mot pour une chose (décision du 11/12). Deux étapes qu'une même équipe
 * fait ensemble se disent « d’un bloc », plus « à la chaîne » ; « chaîne » ne garde que le sens de la chaîne manuelle. La
 * valeur `fusion` ne change pas.
 *   1. aucun texte de la version 1 (les chaînes des scripts que charge index.html, et la page elle-même) ne dit « à la
 *      chaîne », « bout de chaîne » ni « Toute la chaîne » ; « chaîne » n'y a que le sens de la chaîne manuelle ;
 *   2. le classeur des équipes écrit « D’un bloc avec » ; un classeur d'avant (« À la chaîne avec ») se relit pareil.
 * Le champ de la fiche d'une équipe (« Fait aussi l’étape d’avant ? ») : tests/fusion-browser.cjs.
 * Compagnies, vols, équipes et quantités fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const V = require('../outils/vocabulaire.cjs');
const T = require('../tableur.js');
const CA = require('../classeurs-anciens.js');
CA.envelopper(T);                                      // comme dans la page de la version 1
const E0 = require('../echanges.js'), E1 = require('../mots/echanges.js');
const P = require('../moteur/production.js'), PC = require('../parcours.js');
const { VOLS } = require('./vols-fixture.cjs');

const RACINE = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');
const INDEX = lire('index.html');
const SCRIPTS = [...INDEX.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
/** Le texte des chaînes d'un script (ses littéraux), morceau par morceau. */
const chainesDe = f => V.decouper(lire(f)).filter(m => m.genre === 'chaine').map(m => m.texte);

const BANNIS = /à la chaîne|bout de chaîne|toute la chaîne/i;
// Le seul endroit qui garde l'ancien en-tête : la table qui relit les classeurs d'avant.
const ANCIENS = new Map([['classeurs-anciens.js', ['À la chaîne avec']]]);
// « chaîne » au sens de la chaîne manuelle : le genre, son minimum, ses deux points de « Contrôles ».
const CHAINE_MANUELLE = [/chaînes? manuelles?/i, /la chaîne ne tourne pas/, /^La chaîne $/, /^chaîne n’a$/, /^chaînes n’ont$/,
  /^chaîne ne tourne$/, /^chaînes ne tournent$/];

test('les scripts de la page sont bien relevés (index.html en charge plusieurs dizaines, dont les copies de mots/)', () => {
  assert.ok(SCRIPTS.length > 40, SCRIPTS.length + ' scripts');
  for (const f of ['mots/unite.js', 'mots/parcours.js', 'mots/echanges.js', 'mots/reglages.js', 'mots/flow-center.js', 'services-page.js',
    'chemins-page.js', 'commande-fiche.js', 'planning-vue.js', 'ateliers.js', 'sim.js', 'controles-constats.js']) assert.ok(SCRIPTS.includes(f), f);
});

test('aucun texte de la version 1 ne dit « à la chaîne », « bout de chaîne » ni « Toute la chaîne »', () => {
  const trouves = [];
  for (const f of SCRIPTS) for (const t of chainesDe(f)) {
    if (!BANNIS.test(t) || (ANCIENS.get(f) || []).includes(t)) continue;
    trouves.push(f + ' : ' + t.replace(/\s+/g, ' ').slice(0, 120));
  }
  assert.deepEqual(trouves, []);
  // La page elle-même, hors de ses scripts : son aide, ses titres.
  assert.doesNotMatch(INDEX.replace(/<script[\s\S]*?<\/script>/g, ''), BANNIS);
});

test('« chaîne » n’a plus que le sens de la chaîne manuelle', () => {
  const autres = [];
  for (const f of SCRIPTS) for (const t of chainesDe(f)) {
    if (!/(?<![\wÀ-ÿ-])chaînes?(?![\wÀ-ÿ-])/i.test(t) || (ANCIENS.get(f) || []).includes(t)) continue;
    if (!CHAINE_MANUELLE.some(r => r.test(t))) autres.push(f + ' : ' + t.replace(/\s+/g, ' ').slice(0, 120));
  }
  assert.deepEqual(autres, []);
});

/* ---- le classeur des équipes ------------------------------------------------------------------------------------------ */

const SERVICES = [{ id: 'appros', nom: 'RÉCEPTION' }, { id: 'decontam', nom: 'LÉGUMERIE' }, { id: 'cuisine', nom: 'CUISINE' },
  { id: 'preparation', nom: 'PRÉPA' }, { id: 'prepa', nom: 'MONTAGE' }, { id: 'plonge', nom: 'PLONGE' }, { id: 'dotation', nom: 'DOTATION' },
  { id: 'magasin', nom: 'MAGASIN' }];
const PROGRAMME = P.classesDeVols(VOLS, { delaiChargement: 45 });
const ETAT = () => ({
  schema: 'ory-ateliers', version: 1,
  ateliers: [
    { id: 'cu', nom: 'Cuisine matin', service: 'cuisine', type: 'manuel', debut: '04:30', jour: 0, personnes: 4, pauses: [], lots: [['AF/YC']], regime: { actif: true } },
    { id: 'mo', nom: 'Montage AF', service: 'prepa', type: 'manuel', debut: '06:00', jour: 0, personnes: 2, pauses: [], lots: [['AF/YC']],
      regime: { actif: true }, fusion: 'preparation' }
  ],
  ...PC.parcoursTypes()
});
const ctx = () => ({ services: SERVICES, programme: PROGRAMME, classes: PROGRAMME.map(c => ({ ...c, origine: 'programme' })) });
const parFichier = feuilles => T.lireClasseur(T.ecrireClasseur(feuilles));
const enTete = f => T.feuille(f, 'Équipes').lignes[0];
const fusions = etat => etat.ateliers.map(a => [a.id, a.fusion]);

test('le classeur des équipes écrit « D’un bloc avec » ; relu, l’équipe fait toujours l’étape d’avant (`fusion`)', async () => {
  const f = await parFichier(E1.ateliersVersClasseur(ETAT(), ctx()));
  const i = enTete(f).indexOf('D’un bloc avec');
  assert.ok(i > 0, 'la colonne');
  assert.equal(enTete(f).includes('À la chaîne avec'), false);
  assert.equal(T.feuille(f, 'Équipes').lignes.find(l => l[0] === 'Montage AF')[i], 'PRÉPA', 'le nom du service');
  const lisezMoi = T.feuille(f, 'Lisez-moi').lignes.map(l => l[0] || '').join('\n');
  assert.match(lisezMoi, /D’un bloc avec : une équipe qui fait AUSSI l’étape d’avant/);
  assert.doesNotMatch(lisezMoi, BANNIS);
  assert.deepEqual(fusions(E1.classeurVersAteliers(f, ETAT(), ctx()).etat), [['cu', undefined], ['mo', 'preparation']]);
  // Un service inconnu se refuse, et le message dit le nouvel en-tête.
  const faux = f.map(x => (x.nom !== 'Équipes' ? x : { ...x, lignes: x.lignes.map(l => (l[0] === 'Montage AF' ? Object.assign(l.slice(), { [i]: 'NULLE PART' }) : l)) }));
  assert.throws(() => E1.classeurVersAteliers(faux, ETAT(), ctx()), /« d’un bloc avec » : service inconnu « NULLE PART »/);
});

test('un classeur d’avant (« À la chaîne avec ») se relit pareil', async () => {
  const neuf = await parFichier(E1.ateliersVersClasseur(ETAT(), ctx()));
  const ref = fusions(E1.classeurVersAteliers(neuf, ETAT(), ctx()).etat);
  // Le classeur d'avant : écrit par le module commun (la version 2, et la version 1 avant l'évolution 45 pour cette colonne).
  const avant = await parFichier(E0.ateliersVersClasseur(ETAT(), ctx()));
  assert.ok(T.feuille(avant, 'Équipes').lignes[0].includes('À la chaîne avec'), 'il porte l’ancien en-tête');
  assert.deepEqual(fusions(E1.classeurVersAteliers(avant, ETAT(), ctx()).etat), ref, 'lu par la version 1');
  assert.equal(CA.EN_TETES['À la chaîne avec'], 'D’un bloc avec');
});
