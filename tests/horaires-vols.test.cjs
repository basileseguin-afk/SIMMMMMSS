/* Les horaires des vols se gardent (version 1, évolution 38 — PROMPT 45f), sans navigateur : l'entrée
 * « ory-horaires-vols-v1 », sa validation, sa lecture (une entrée abîmée rend les défauts et dit pourquoi), son écriture
 * (aux défauts, l'entrée part) et le point de « Contrôles » d'un décalage qui n'est pas nul. */
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../horaires-vols.js');

/** Un stockage en mémoire, comme localStorage. */
function stockage(depart = {}) {
  const m = new Map(Object.entries(depart));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
}

test('l’entrée, son schéma et ses défauts : aucun décalage, repas prêts 45 min avant le départ', () => {
  assert.equal(H.CLE, 'ory-horaires-vols-v1');
  assert.equal(H.SCHEMA, 'ory-horaires-vols');
  assert.equal(H.VERSION, 1);
  assert.deepEqual(H.DEFAUTS, { decalage: 0, delaiChargement: 45 });
  assert.ok(H.estDefaut({ decalage: 0, delaiChargement: 45 }));
  assert.ok(!H.estDefaut({ decalage: 5, delaiChargement: 45 }));
  assert.ok(!H.estDefaut({ decalage: 0, delaiChargement: 50 }));
});

test('valider : un décalage de −60 à +60 min par pas de 5, un délai entier de 10 à 720 min (évolution 52 a) ; sinon l’erreur dit quoi corriger', () => {
  assert.deepEqual(H.valider({ decalage: -60, delaiChargement: 10 }), { decalage: -60, delaiChargement: 10 });
  assert.deepEqual(H.valider({ decalage: 60, delaiChargement: 120 }), { decalage: 60, delaiChargement: 120 });
  assert.deepEqual(H.valider({ decalage: 0, delaiChargement: 300 }), { decalage: 0, delaiChargement: 300 }, 'plusieurs heures avant le départ');
  assert.deepEqual(H.valider({ decalage: 0, delaiChargement: 720 }), { decalage: 0, delaiChargement: 720 }, '12 heures au plus');
  for (const d of [-65, 65, 3, 2.5, '10', null, NaN])
    assert.throws(() => H.valider({ decalage: d, delaiChargement: 45 }), /horaires des vols : le décalage doit aller de −60 min à \+60 min, par pas de 5 min\./, String(d));
  for (const l of [9, 5, 721, 45.5, '45', null])
    assert.throws(() => H.valider({ decalage: 0, delaiChargement: l }), /horaires des vols : les repas doivent être prêts de 10 à 720 minutes avant le départ, en minutes entières\./, String(l));
  assert.throws(() => H.valider(null), /les horaires manquent/);
  assert.throws(() => H.valider([0, 45]), /les horaires manquent/);
});

test('enveloppe et lireEnveloppe : l’aller-retour ; un schéma, une version ou un champ inconnus refusent l’entrée', () => {
  const env = H.enveloppe({ decalage: 10, delaiChargement: 50 });
  assert.deepEqual(env, { schema: 'ory-horaires-vols', version: 1, decalage: 10, delaiChargement: 50 });
  assert.deepEqual(H.lireEnveloppe(JSON.parse(JSON.stringify(env))), { decalage: 10, delaiChargement: 50 });
  assert.throws(() => H.lireEnveloppe({ ...env, schema: 'ory-seuils' }), /ce n’est pas un réglage « ory-horaires-vols »/);
  assert.throws(() => H.lireEnveloppe({ ...env, version: 2 }), /version 2 inconnue \(1 attendue\)/);
  assert.throws(() => H.lireEnveloppe({ ...env, autre: 1 }), /champ inconnu « autre »/);
  assert.throws(() => H.lireEnveloppe({ ...env, decalage: 7 }), /par pas de 5 min/);
  assert.throws(() => H.lireEnveloppe('texte'), /ce n’est pas un réglage/);
  assert.throws(() => H.lireEnveloppe([env]), /ce n’est pas un réglage/);
});

test('lire : sans entrée, les défauts ; une entrée valide, ses horaires ; abîmée, les défauts et l’erreur', () => {
  assert.deepEqual(H.lire(stockage()), { horaires: { decalage: 0, delaiChargement: 45 }, erreur: null, abimee: false });
  const bon = stockage({ 'ory-horaires-vols-v1': JSON.stringify(H.enveloppe({ decalage: -15, delaiChargement: 60 })) });
  assert.deepEqual(H.lire(bon), { horaires: { decalage: -15, delaiChargement: 60 }, erreur: null, abimee: false });
  const illisible = H.lire(stockage({ 'ory-horaires-vols-v1': '{pas du json' }));
  assert.deepEqual([illisible.horaires, illisible.abimee], [{ decalage: 0, delaiChargement: 45 }, true]);
  assert.ok(illisible.erreur);
  const invalide = H.lire(stockage({ 'ory-horaires-vols-v1': JSON.stringify({ schema: 'ory-horaires-vols', version: 1, decalage: 90, delaiChargement: 45 }) }));
  assert.deepEqual([invalide.horaires, invalide.abimee], [{ decalage: 0, delaiChargement: 45 }, true]);
  assert.match(invalide.erreur, /le décalage doit aller/);
  // Un stockage qui refuse de lire : les défauts, sans erreur (rien n'a été lu).
  assert.deepEqual(H.lire({ getItem() { throw new Error('refus'); } }).horaires, { decalage: 0, delaiChargement: 45 });
  assert.deepEqual(H.lire(null).horaires, { decalage: 0, delaiChargement: 45 });
});

test('ecrire : hors défauts, l’entrée s’écrit ; aux défauts, elle part ; des horaires invalides n’écrivent rien', () => {
  const s = stockage();
  assert.deepEqual(H.ecrire(s, { decalage: 10, delaiChargement: 45 }), { schema: 'ory-horaires-vols', version: 1, decalage: 10, delaiChargement: 45 });
  assert.equal(s.getItem('ory-horaires-vols-v1'), '{"schema":"ory-horaires-vols","version":1,"decalage":10,"delaiChargement":45}');
  assert.equal(H.ecrire(s, { decalage: 0, delaiChargement: 45 }), null);
  assert.equal(s.getItem('ory-horaires-vols-v1'), null);
  // Revenir aux défauts sans entrée : rien ne s'écrit (un navigateur qui n'y a jamais touché reste celui d'avant).
  assert.equal(H.ecrire(s, { decalage: 0, delaiChargement: 45 }), null);
  assert.equal(s.m.size, 0);
  H.ecrire(s, { decalage: 0, delaiChargement: 30 });
  assert.throws(() => H.ecrire(s, { decalage: 0, delaiChargement: 5 }), /de 10 à 720 minutes/);
  assert.equal(JSON.parse(s.getItem('ory-horaires-vols-v1')).delaiChargement, 30, 'l’entrée d’avant reste');
});

test('direDecalage : signé, avec le signe moins typographique', () => {
  assert.deepEqual([H.direDecalage(10), H.direDecalage(-5), H.direDecalage(0), H.direDecalage(60)], ['+10 min', '−5 min', '0 min', '+60 min']);
});

test('le point de « Contrôles » : un décalage qui n’est pas nul se dit, une information, avec un bouton vers « Réglages › Horaires des vols »', () => {
  assert.equal(H.point({ decalage: 0, delaiChargement: 45 }), null);
  assert.equal(H.point({ decalage: 0, delaiChargement: 90 }), null, 'le délai seul ne fait pas de point');
  assert.equal(H.point(null), null);
  assert.deepEqual(H.point({ decalage: 15 }), { niveau: 'information', cle: 'decalage', titre: 'Les vols sont décalés de +15 min.',
    page: 'rg-simulation', lieu: 'horaires', bouton: 'Voir dans Réglages › Horaires des vols' });
  assert.equal(H.point({ decalage: -20 }).titre, 'Les vols sont décalés de −20 min.');
});

test('évolution 43 (b) 9 : « Repas prêts … avant le départ » autre que 45 min se dit, une information, avec les mots du champ et un bouton vers lui', () => {
  assert.equal(H.pointDelai({ decalage: 15, delaiChargement: 45 }), null, 'à 45 min : rien');
  assert.equal(H.pointDelai(null), null);
  assert.equal(H.pointDelai({ decalage: 0 }), null, 'sans délai : le défaut');
  assert.deepEqual(H.pointDelai({ decalage: 0, delaiChargement: 60 }), { niveau: 'information', cle: 'delai',
    titre: 'Repas prêts 60 min avant le départ, au lieu de 45.', page: 'rg-simulation', lieu: 'horaires', champ: 'delai',
    bouton: 'Voir dans Réglages › Horaires des vols' });
  const mots = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;
  assert.ok(mots(H.pointDelai({ delaiChargement: 30 }).titre) < 12, 'moins de douze mots');
});
