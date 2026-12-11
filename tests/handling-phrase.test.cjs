/* Évolution 45 (d) (PROMPT 55) — la notification du handling mis en place, une seule phrase : `phraseDuHandling`, écrite
 * dans ateliers.js, que disent la carte du handling (sim.js) et le geste « Passer au handling par vol » de « Contrôles »
 * (`handling-convertir`). En moins de 12 mots, juste dans chaque cas (évolution 43, PROMPT 46a d 1). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const A = require('../ateliers.js');

const PHRASES = [
  [{ converties: 2, chemins: 3 }, '2 anciennes équipes deviennent une équipe Handling, ajoutée à 3 chemins.'],
  [{ converties: 1, chemins: 1 }, '1 ancienne équipe devient une équipe Handling, ajoutée à 1 chemin.'],
  [{ converties: 2, chemins: 0 }, '2 anciennes équipes deviennent une équipe Handling par vol.'],
  [{ serviceCree: true, cree: true, chemins: 2 }, 'Service et équipe Handling créés, ajoutés à 2 chemins.'],
  [{ cree: true, chemins: 0 }, 'Équipe Handling créée.'],
  [{ cree: false, chemins: 4 }, 'Handling ajouté à 4 chemins.'],
  [{ cree: false, chemins: 0 }, 'Le handling est déjà sur chaque chemin.']];

test('la phrase du handling, dans chaque cas, en moins de 12 mots', () => {
  for (const [r, attendue] of PHRASES) {
    assert.equal(A.phraseDuHandling(r), attendue, JSON.stringify(r));
    assert.ok(attendue.split(' ').length < 12, attendue);
  }
});

test('le geste « Passer au handling par vol » et la carte du handling disent la même phrase', () => {
  const source = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const geste = source('ateliers.js').split("case 'handling-convertir': {")[1].split('return;')[0];
  assert.match(geste, /this\.rendre\(phraseDuHandling\(r\)\)/, 'le geste de « Contrôles »');
  assert.doesNotMatch(geste, /une seule équipe Handling, qui charge les vols/, 'plus la phrase de 18 mots');
  assert.match(source('sim.js'), /function phraseDuHandling\(r\) \{ return window\.OrlyAteliers\.phraseDuHandling\(r\); \}/, 'la carte du handling');
});
