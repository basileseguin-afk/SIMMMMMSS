/* Évolution 37 (PROMPT 45e) — reglages-defaire.js : l'historique des horaires des vols et des seuils d'alerte (`Pile`), et
 * ce que dit une notification de « Réglages » qu'un geste ne disait que par « … enregistré(e). » (charte, règle 19).
 * Valeurs fictives. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../reglages-defaire.js');

const nMots = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;

/** Un réglage tenu dans une variable, et ce que la pile en fait. */
function reglage(depart) {
  const r = { etat: depart, ecrits: [], apres: [] };
  r.pile = new D.Pile('essai', { lire: () => r.etat, ecrire: e => { r.etat = e; r.ecrits.push(e); }, apres: refaire => r.apres.push(refaire) });
  r.faire = v => { const avant = r.etat; r.etat = v; return r.pile.pas(avant); };
  return r;
}

test('un geste est un pas : défait, l’état d’avant revient ; refait, celui d’après', () => {
  const r = reglage({ shift: 0, loadDelay: 45 });
  assert.equal(r.faire({ shift: 0, loadDelay: 50 }), true);
  assert.equal(r.faire({ shift: 10, loadDelay: 50 }), true);
  assert.equal(r.pile.faits.length, 2);
  assert.equal(r.pile.jouer(false), true);
  assert.deepEqual(r.etat, { shift: 0, loadDelay: 50 });
  assert.equal(r.pile.jouer(false), true);
  assert.deepEqual(r.etat, { shift: 0, loadDelay: 45 });
  assert.equal(r.pile.jouer(false), false, 'plus rien à défaire');
  assert.equal(r.pile.jouer(true), true);
  assert.deepEqual(r.etat, { shift: 0, loadDelay: 50 });
  assert.deepEqual(r.apres, [false, false, true], 'chaque pas joué se dit');
});

test('un geste qui ne change rien n’est pas un pas ; un geste neuf oublie ce qui était à refaire', () => {
  const r = reglage('{"retard":2}');
  assert.equal(r.faire('{"retard":2}'), false);
  assert.equal(r.pile.faits.length, 0);
  r.faire('{"retard":5}'); r.pile.jouer(false);
  assert.equal(r.pile.refaits.length, 1);
  r.faire(null);
  assert.equal(r.pile.refaits.length, 0);
  assert.equal(r.pile.jouer(false), true);
  assert.equal(r.etat, '{"retard":2}', 'null (les défauts) se défait comme une valeur');
});

test('la version avance à chaque pas, fait ou joué ; au-delà de PAS_GARDES, le plus ancien s’oublie', () => {
  const r = reglage(0);
  for (let i = 1; i <= D.PAS_GARDES + 5; i++) r.faire(i);
  assert.equal(r.pile.faits.length, D.PAS_GARDES);
  assert.equal(r.pile.version, D.PAS_GARDES + 5);
  r.pile.jouer(false);
  assert.equal(r.pile.version, D.PAS_GARDES + 6);
});

test('notifications.js présent : la pile s’y inscrit, marque chaque pas, et « Annuler » défait le dernier', () => {
  const vus = { inscrits: {}, marques: [], bouges: 0 };
  globalThis.OrlyNotif = { inscrire: (n, o) => { vus.inscrits[n] = o; }, marquer: n => vus.marques.push(n), bouger: () => { vus.bouges++; } };
  try {
    let etat = 1;
    const p = new D.Pile('seuils', { lire: () => etat, ecrire: e => { etat = e; } });
    assert.ok(vus.inscrits.seuils);
    etat = 2; p.pas(1);
    assert.deepEqual(vus.marques, ['seuils']);
    assert.equal(vus.inscrits.seuils.version(), 1);
    vus.inscrits.seuils.defaire();
    assert.equal(etat, 1);
    assert.equal(vus.bouges, 1);
  } finally { delete globalThis.OrlyNotif; }
});

test('direBareme : le rythme, la présence, une pause — en moins de douze mots ; autre chose : rien', () => {
  const e = { rendement: 0.95, regime: { presence: 450, seuils: [{ apres: 180, duree: 15 }, { apres: 360, duree: 30 }] }, bareme: {} };
  const avec = f => { const x = structuredClone(e); f(x); return x; };
  const dits = [
    [avec(x => { x.rendement = 0.9; }), 'Rythme de travail : 0,9.'],
    [avec(x => { x.regime.presence = 480; }), 'Temps de présence d’une équipe : 480 min.'],
    [avec(x => { x.regime.seuils[0].apres = 200; }), 'Pause 1 : 15 min, après 200 min de travail.'],
    [avec(x => { x.regime.seuils[1].duree = 20; }), 'Pause 2 : 20 min, après 360 min de travail.']
  ];
  for (const [apres, dit] of dits) {
    assert.equal(D.direBareme(e, apres), dit);
    assert.ok(nMots(dit) < 12, dit);
  }
  assert.equal(D.direBareme(e, avec(x => { x.bareme.cuisine = { BC: 30 }; })), null, 'les temps par vol se disent ailleurs');
  assert.equal(D.direBareme(e, avec(x => { x.regime.seuils.pop(); })), null, 'une pause retirée se dit déjà');
  assert.equal(D.direBareme(null, e), null);
});

test('direHoraires : le délai de chargement, le décalage — en moins de douze mots', () => {
  const dits = [
    [{ shift: 0, loadDelay: 45 }, { shift: 0, loadDelay: 50 }, 'Repas prêts 50 min avant le départ.'],
    [{ shift: 0, loadDelay: 45 }, { shift: 15, loadDelay: 45 }, 'Tous les vols décalés de +15 min.'],
    [{ shift: 0, loadDelay: 45 }, { shift: -30, loadDelay: 45 }, 'Tous les vols décalés de -30 min.'],
    [{ shift: 15, loadDelay: 45 }, { shift: 0, loadDelay: 45 }, 'Vols à leur heure, sans décalage.']
  ];
  for (const [avant, apres, dit] of dits) {
    assert.equal(D.direHoraires(avant, apres), dit);
    assert.ok(nMots(dit) < 12, dit);
  }
});
