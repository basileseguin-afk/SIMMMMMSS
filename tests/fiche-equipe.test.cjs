/* Évolution 49 (a) — la fiche d'une équipe, allégée (fiche-equipe.js), sans navigateur : ce qu'elle montre et ce que la
 * ligne « Différent des Réglages pour cette équipe : » propose, selon les valeurs de l'équipe ; ce qu'efface « revenir
 * aux Réglages » (les clés d'avant, rien de plus) ; la notification, courte. (b) la présence au contrat et l'encadrement ;
 * (e) 2 l'aide d'« Emporte du matériel propre » ; (e) 5 la compagnie proposée par « ⚡ ». Équipes fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const FE = require('../fiche-equipe.js');

const equipe = (x = {}) => ({ id: 'e1', nom: 'Équipe fictive', type: 'manuel', regime: { actif: true }, ...x });
/** Ce que (a) montre et propose (l'état dit aussi la présence au contrat, de b). */
const etatA = (a, o) => { const { montres, liens } = FE.etat(a, o); return { montres, liens }; };

test('(a) sans valeur propre : aucun champ, trois liens dans l’ordre de la ligne', () => {
  assert.deepEqual(etatA(equipe(), []), { montres: [], liens: ['presence', 'pauses', 'ordre'] });
  assert.equal(FE.EXCEPTIONS.map(x => x.lien).join(' · '), '+ sa présence · + ses pauses · + l’ordre de ses lots');
  const html = FE.ligneHTML(['presence', 'pauses', 'ordre']);
  assert.match(html, /^<p class="se-exceptions">Différent des Réglages pour cette équipe : <a /);
  assert.equal((html.match(/data-se-exception=/g) || []).length, 3);
  assert.equal(FE.ligneHTML([]), '', 'tout est montré : pas de ligne');
});

test('(a) une valeur propre montre son champ ; la ligne ne nomme que les autres', () => {
  assert.deepEqual(etatA(equipe({ regime: { actif: true, presence: 600 } }), []), { montres: ['presence'], liens: ['pauses', 'ordre'] });
  assert.deepEqual(etatA(equipe({ ordreSouple: false }), []), { montres: ['ordre'], liens: ['presence', 'pauses'] });
  assert.deepEqual(etatA(equipe({ ordreSouple: true }), []), { montres: ['ordre'], liens: ['presence', 'pauses'] });
  // Des pauses coupées : leur case ; la présence ne joue pas (le moteur l'ignore), elle n'est ni montrée ni proposée.
  assert.deepEqual(etatA(equipe({ regime: { actif: false, presence: 600 } }), []), { montres: ['pauses'], liens: ['ordre'] });
});

test('(a) un champ ouvert par un lien reste montré pendant la visite', () => {
  assert.deepEqual(etatA(equipe(), new Set(['pauses'])), { montres: ['pauses'], liens: ['presence', 'ordre'] });
  assert.deepEqual(etatA(equipe(), ['presence', 'ordre']), { montres: ['presence', 'ordre'], liens: ['pauses'] });
});

test('(a) selon le type : l’ordre des lots pour une équipe qui prépare ou un robot ; rien pour une mise à disposition', () => {
  assert.deepEqual(FE.etat(equipe({ type: 'robot' }), []).liens, ['presence', 'pauses', 'ordre']);
  assert.deepEqual(FE.etat(equipe({ type: 'lavage' }), []).liens, ['presence', 'pauses']);
  assert.deepEqual(FE.etat(equipe({ type: 'appui' }), []).liens, ['presence', 'pauses']);
  assert.deepEqual(etatA(equipe({ type: 'dispo' }), []), { montres: [], liens: [] });
});

test('(a) « revenir aux Réglages » efface la valeur de l’équipe, avec les clés d’avant', () => {
  const p = FE.revenir(equipe({ regime: { actif: true, presence: 600 } }), 'presence');
  assert.deepEqual(p.regime, { actif: true });
  assert.ok(!('presence' in p.regime));
  assert.deepEqual(FE.revenir(equipe({ regime: { actif: false } }), 'pauses').regime, { actif: true });
  const o = FE.revenir(equipe({ ordreSouple: false, lots: [['x']] }), 'ordre');
  assert.ok(!('ordreSouple' in o));
  assert.deepEqual(o.lots, [['x']], 'le reste ne bouge pas');
});

test('(a) revenirAuxReglages passe par `changer` (un geste qui s’annule) ; sans valeur propre, rien ne bouge', () => {
  const gestes = [];
  const centre = { state: { ateliers: [equipe({ regime: { actif: true, presence: 600 } }), equipe({ id: 'e2' })] },
    changer(fn, message) { fn(); gestes.push(message); return true; } };
  assert.equal(FE.revenirAuxReglages(centre, 'e2', 'presence'), false);
  assert.equal(FE.revenirAuxReglages(centre, 'e1', 'presence'), true);
  assert.deepEqual(centre.state.ateliers[0].regime, { actif: true });
  assert.deepEqual(gestes, ['« Équipe fictive » : sa présence revient aux Réglages.']);
});

test('(a) les notifications de « revenir aux Réglages » ont moins de douze mots (règle 19)', () => {
  // Le nom de l'équipe compte pour un mot, comme une variable dans tests/notifications-courtes.test.cjs.
  for (const x of FE.EXCEPTIONS) assert.ok(FE.message('X', x.cle).split(/\s+/).filter(Boolean).length < 12, FE.message('X', x.cle));
});

test('(b) la présence au contrat d’une équipe : montrée avec une valeur seulement, sans lien ; « revenir aux Réglages » l’efface', () => {
  assert.equal(FE.etat(equipe(), []).contrat, false);
  assert.equal(FE.etat(equipe({ presenceContrat: 420 }), []).contrat, true);
  assert.deepEqual(FE.etat(equipe({ presenceContrat: 420 }), []).liens, ['presence', 'pauses', 'ordre'], 'elle n’entre pas dans la ligne');
  const a = FE.revenir(equipe({ presenceContrat: 420 }), 'contrat');
  assert.ok(!('presenceContrat' in a));
  assert.equal(FE.message('X', 'contrat'), '« X » : sa présence au contrat est effacée.');
});

test('(b) l’encadrement d’un service : sa présence en exception, son contrat avec une valeur', () => {
  assert.deepEqual(FE.etatEncadrement({ personnes: 2 }, []), { presence: false, presencePropre: false, contrat: false });
  assert.deepEqual(FE.etatEncadrement({ personnes: 2 }, ['enc-presence']), { presence: true, presencePropre: false, contrat: false });
  assert.deepEqual(FE.etatEncadrement({ personnes: 2, presence: 600, presenceContrat: 450 }, []), { presence: true, presencePropre: true, contrat: true });
  assert.equal(FE.heures(480), '8 h');
  assert.equal(FE.heures(450), '7 h 30');
  assert.equal(FE.hhmm(450), '07:30');
  for (const c of ['enc-presence', 'enc-contrat']) assert.ok(FE.messageEncadrement('X', c).split(/\s+/).length < 12);
});

test('(b) « revenir aux Réglages » de l’encadrement passe par regleEncadrementHoraires : l’autre valeur reste', () => {
  const appels = [];
  const centre = { d: { personnes: 2, presence: 600, presenceContrat: 450 }, encadrementDe() { return this.d; },
    regleEncadrementHoraires(...x) { appels.push(x); return true; } };
  assert.equal(FE.revenirEncadrement(centre, 'svc', 'Service', 'enc-contrat'), true);
  assert.equal(FE.revenirEncadrement(centre, 'svc', 'Service', 'enc-presence'), true);
  assert.deepEqual(appels, [['svc', '10:00', '', null, 'Service : présence au contrat de l’encadrement effacée.'],
    ['svc', '', '07:30', null, 'Service : présence de l’encadrement des Réglages.']]);
  centre.d = { personnes: 2 };
  assert.equal(FE.revenirEncadrement(centre, 'svc', 'Service', 'enc-contrat'), false, 'rien à effacer : rien ne bouge');
  assert.equal(appels.length, 2);
});

test('(e) 2 « Emporte du matériel propre » : une phrase de moins de 25 mots, ce que fait le moteur', () => {
  const mots = FE.MATERIEL.replace(/[;,.]/g, ' ').split(/\s+/).filter(Boolean);
  assert.ok(mots.length < 25, mots.length + ' mots');
  assert.match(FE.MATERIEL, /^Avant chaque lot, .* matériel propre .* attend que la plonge en lave\.$/);
  // La ligne du moteur qu'elle décrit : un lot ne part pas sans son matériel propre (moteur/production.js).
  const moteur = require('node:fs').readFileSync(require('node:path').join(__dirname, '../moteur/production.js'), 'utf8');
  assert.match(moteur, /if \(mat\.actif && a\.materiel === 'consomme'\) \{[\s\S]{0,400}?attenteMat = yield\* prendreMateriel\(besoin,/);
});

test('(e) 5 la compagnie proposée par « ⚡ » est celle qui a le plus de vols : aucun code écrit en dur', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../ateliers.js'), 'utf8');
  const bloc = src.slice(src.indexOf("case 'cond-ajouter':"), src.indexOf("case 'cond-retirer':"));
  assert.ok(bloc.length > 0);
  assert.doesNotMatch(bloc, /cies\.includes\(|'[A-Z0-9]{2}'/, 'pas de code de compagnie écrit en dur');
  assert.match(bloc, /const cie = cies\[0\] \|\| '\*';/);
});

test('évolution 50 (e) 1 une liste montre son choix en entier : deux cases, ou toute la ligne, selon sa longueur', () => {
  // Une case laisse au moins 122 px au texte d'une liste ; un caractère en prend 6,5 au plus.
  assert.ok(FE.LISTE_LARGE * 6.5 <= 122 && FE.LISTE_PLEINE * 6.5 <= 2 * 160 + 12 - 38);
  assert.equal(FE.placeDeListe('Jour du départ'), null);
  assert.equal(FE.placeDeListe('Handling (par vol)'), null);
  assert.equal(FE.placeDeListe('par défaut (des tables)'), 'large');
  assert.equal(FE.placeDeListe('Jour d’arrivée des retours (J)'), 'large');
  assert.equal(FE.placeDeListe('Hors tunnel, hors chemin (ne fait rien attendre)'), 'pleine');
  assert.equal(FE.placeDeListe(''), null);
});

test('évolution 50 (e) 2 l’exemple de « ⚡ » cite la compagnie qui a le plus de vols ce jour-là, aucun code écrit en dur', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../ateliers.js'), 'utf8');
  const bloc = src.slice(src.indexOf('    blocCondition(a) {'), src.indexOf('const cies = this.compagniesDuJour();', src.indexOf('    blocCondition(a) {')));
  assert.ok(bloc.length > 0);
  assert.match(bloc, /exempleCondition\(this\.compagniesDuJour\(\)\[0\]\)/);
  const ex = src.slice(src.indexOf('const exempleCondition'), src.indexOf('montage général\');', src.indexOf('const exempleCondition')));
  assert.doesNotMatch(bloc + ex, /\b(?!VL\b)[A-Z]{2}\b/, 'pas de code de compagnie écrit en dur');
});
