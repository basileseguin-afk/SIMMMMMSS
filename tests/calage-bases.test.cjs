/* Évolution 15 (d) — la page du calage propose 7,5 h par ETP titulaire et
 * 7 h par ETP intérimaire, seulement quand rien n'est encore réglé ; un
 * réglage enregistré ne change pas. Depuis l'évolution 32 (seconde moitié),
 * la page « Calage » le fait (calage-page.js, `reglagesDe`) ; que la
 * proposition ne s'enregistre pas d'elle-même se vérifie dans la page
 * (tests/periode-page-browser.cjs). Le moteur (moteur/reel.js) garde ses
 * défauts de 7 h : un fichier de correspondance sans bases se lit comme avant. */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../moteur/reel.js');
const P = require('../calage-page.js');

test('rien de réglé : 7,5 h par ETP titulaire, 7 h par ETP intérimaire, une proposition neuve à chaque lecture', () => {
  const r = P.reglagesDe(null);
  assert.deepEqual(r.correspondance.bases, { defaut: { titulaires: 7.5, interim: 7 } });
  assert.deepEqual(r.correspondance.lignes, []);
  r.correspondance.bases.defaut.titulaires = 9;
  assert.deepEqual(P.reglagesDe(null).correspondance.bases.defaut, { titulaires: 7.5, interim: 7 }, 'la proposition ne se change pas en place');
  assert.deepEqual(P.BASE_PROPOSEE, { titulaires: 7.5, interim: 7 });
});

test('un réglage enregistré ne change pas', () => {
  const sept = { correspondance: { bases: { defaut: { titulaires: 7, interim: 7 } }, lignes: [] }, decisions: { ecartes: [], reintegres: [] } };
  assert.deepEqual(P.reglagesDe(sept).correspondance.bases.defaut, { titulaires: 7, interim: 7 });
  // Un réglage d'avant, sans bases : celles du moteur, 7 h, comme avant.
  const sansBases = { correspondance: { lignes: [{ nom: 'Fictive', roles: ['Rôle fictif'], hors: true }] }, decisions: null };
  assert.deepEqual(P.reglagesDe(sansBases).correspondance.bases.defaut, { titulaires: 7, interim: 7 });
  assert.deepEqual(P.reglagesDe({ correspondance: { bases: { defaut: { titulaires: 8 } }, lignes: [] } }).correspondance.bases.defaut, { titulaires: 8, interim: 7 });
  // Une entrée qui ne se lit pas : rien de réglé, sans proposition (comme avant).
  assert.deepEqual(P.reglagesDe({ correspondance: 'abîmée' }).correspondance.bases.defaut, { titulaires: 7, interim: 7 });
  // Le moteur garde ses défauts.
  assert.deepEqual(R.BASE_DEFAUT, { titulaires: 7, interim: 7 });
  assert.deepEqual(R.validerCorrespondance(null).bases.defaut, { titulaires: 7, interim: 7 });
});
