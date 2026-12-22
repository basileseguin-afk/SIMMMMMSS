/* Évolution 54 (a) — la molette ne change plus un nombre (molette.js).
 * Le champ que l'événement de la molette ferait tourner : un champ numérique qui a le clavier, et qu'on peut changer.
 * La règle est à un seul endroit : un seul module la porte, que la page charge une fois, juste après les champs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../molette.js');

/** Un champ, tel que le navigateur le donne. */
const champ = (o = {}) => ({ tagName: 'INPUT', type: 'number', readOnly: false, disabled: false, ...o });

test('un champ numérique qui a le clavier est retenu', () => {
  const n = champ();
  assert.equal(M.aRetenir(n, n), true);
  // La casse du type ou de la balise n'y change rien.
  const N = champ({ tagName: 'input', type: 'NUMBER' });
  assert.equal(M.aRetenir(N, N), true);
});

test('un champ sans le clavier, en lecture seule ou désactivé ne l’est pas : le navigateur ne le fait pas tourner', () => {
  const n = champ(), autre = champ();
  assert.equal(M.aRetenir(n, autre), false, 'le clavier est ailleurs');
  assert.equal(M.aRetenir(n, null), false, 'personne n’a le clavier');
  const ro = champ({ readOnly: true }), off = champ({ disabled: true });
  assert.equal(M.aRetenir(ro, ro), false, 'déjà en lecture seule (la molette le retient peut-être déjà)');
  assert.equal(M.aRetenir(off, off), false, 'désactivé (lecture seule de l’outil)');
});

test('ni un curseur, ni un champ de texte, ni une heure, ni une liste ne sont retenus', () => {
  for (const o of [{ type: 'range' }, { type: 'text' }, { type: 'search' }, { type: 'checkbox' }, { tagName: 'SELECT', type: 'select-one' }, { tagName: 'TEXTAREA', type: 'textarea' }]) {
    const el = champ(o);
    assert.equal(M.aRetenir(el, el), false, JSON.stringify(o));
  }
  assert.equal(M.aRetenir(null, null), false);
});

test('le champ revient à la saisie au plus tard après un dixième de seconde', () => {
  assert.equal(M.RETOUR_MAX_MS, 100);
});

test('une seule règle, à un seul endroit : la page charge molette.js une fois, après champs.js ; aucune autre ne retient la molette', () => {
  const racine = path.join(__dirname, '..'), page = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');
  const scripts = [...page.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  assert.equal(scripts.filter(s => s === 'molette.js').length, 1, 'chargé une fois');
  assert.equal(scripts.indexOf('molette.js'), scripts.indexOf('champs.js') + 1, 'juste après les champs');
  // Aucun autre script de la version 1 ne touche à la molette d'un champ numérique.
  const fichiers = fs.readdirSync(racine).filter(f => f.endsWith('.js') && f !== 'molette.js');
  for (const f of fichiers) {
    const t = fs.readFileSync(path.join(racine, f), 'utf8');
    assert.ok(!(/['"]wheel['"]/.test(t) && /type="?number/.test(t) && /readOnly\s*=\s*true/.test(t)), f + ' ne doit pas avoir sa propre règle de la molette');
  }
  // La version 2 n'est pas touchée.
  assert.ok(!fs.existsSync(path.join(racine, 'v2', 'molette.js')));
  assert.ok(!/molette\.js/.test(fs.readFileSync(path.join(racine, 'v2', 'index.html'), 'utf8')));
});
