/* Évolution 49 (a) — la fiche d'une équipe, allégée (fiche-equipe.js), sans navigateur : ce qu'elle montre et ce que la
 * ligne « Différent des Réglages pour cette équipe : » propose, selon les valeurs de l'équipe ; ce qu'efface « revenir
 * aux Réglages » (les clés d'avant, rien de plus) ; la notification, courte. Équipes fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const FE = require('../fiche-equipe.js');

const equipe = (x = {}) => ({ id: 'e1', nom: 'Équipe fictive', type: 'manuel', regime: { actif: true }, ...x });

test('(a) sans valeur propre : aucun champ, trois liens dans l’ordre de la ligne', () => {
  assert.deepEqual(FE.etat(equipe(), []), { montres: [], liens: ['presence', 'pauses', 'ordre'] });
  assert.equal(FE.EXCEPTIONS.map(x => x.lien).join(' · '), '+ sa présence · + ses pauses · + l’ordre de ses lots');
  const html = FE.ligneHTML(['presence', 'pauses', 'ordre']);
  assert.match(html, /^<p class="se-exceptions">Différent des Réglages pour cette équipe : <a /);
  assert.equal((html.match(/data-se-exception=/g) || []).length, 3);
  assert.equal(FE.ligneHTML([]), '', 'tout est montré : pas de ligne');
});

test('(a) une valeur propre montre son champ ; la ligne ne nomme que les autres', () => {
  assert.deepEqual(FE.etat(equipe({ regime: { actif: true, presence: 600 } }), []), { montres: ['presence'], liens: ['pauses', 'ordre'] });
  assert.deepEqual(FE.etat(equipe({ ordreSouple: false }), []), { montres: ['ordre'], liens: ['presence', 'pauses'] });
  assert.deepEqual(FE.etat(equipe({ ordreSouple: true }), []), { montres: ['ordre'], liens: ['presence', 'pauses'] });
  // Des pauses coupées : leur case ; la présence ne joue pas (le moteur l'ignore), elle n'est ni montrée ni proposée.
  assert.deepEqual(FE.etat(equipe({ regime: { actif: false, presence: 600 } }), []), { montres: ['pauses'], liens: ['ordre'] });
});

test('(a) un champ ouvert par un lien reste montré pendant la visite', () => {
  assert.deepEqual(FE.etat(equipe(), new Set(['pauses'])), { montres: ['pauses'], liens: ['presence', 'ordre'] });
  assert.deepEqual(FE.etat(equipe(), ['presence', 'ordre']), { montres: ['presence', 'ordre'], liens: ['pauses'] });
});

test('(a) selon le type : l’ordre des lots pour une équipe qui prépare ou un robot ; rien pour une mise à disposition', () => {
  assert.deepEqual(FE.etat(equipe({ type: 'robot' }), []).liens, ['presence', 'pauses', 'ordre']);
  assert.deepEqual(FE.etat(equipe({ type: 'lavage' }), []).liens, ['presence', 'pauses']);
  assert.deepEqual(FE.etat(equipe({ type: 'appui' }), []).liens, ['presence', 'pauses']);
  assert.deepEqual(FE.etat(equipe({ type: 'dispo' }), []), { montres: [], liens: [] });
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
