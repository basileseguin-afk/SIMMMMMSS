/* Évolution 46 (a) — une notification fait moins de 12 mots (charte, règle 19 ; décision du 2026-12-14).
 * Le relevé (outils/releve-notifications.cjs) lit chaque appel qui notifie dans les scripts que charge index.html ; ce
 * test échoue dès qu'un appel atteint 12 mots, sous sa forme la plus longue (une valeur comptée pour un mot). Il garde
 * aussi la méthode du relevé, sur de petites sources : ce qu'elle compte, ce qu'elle laisse. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const R = require('../outils/releve-notifications.cjs');

const RACINE = path.join(__dirname, '..');

/** Le relevé d'une petite source, écrite dans un dossier à part. */
function releverSource(source, nom = 'essai.js') {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'releve-'));
  try {
    fs.writeFileSync(path.join(dossier, nom), source);
    return R.releverFichier(dossier, nom);
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}

test('aucune notification de la page n’atteint 12 mots', () => {
  const l = R.releve(RACINE);
  assert.ok(l.length > 250, 'le relevé lit les appels de la page : ' + l.length);
  const longues = l.filter(x => x.mots >= R.SEUIL).map(x => `${x.ou} (${x.mots} mots) : ${x.texte}`);
  assert.deepEqual(longues, [], 'des notifications de 12 mots ou plus :\n' + longues.join('\n'));
});

test('le relevé lit les scripts que charge la page, et la copie de notifications.js', () => {
  const s = R.scriptsDeLaPage(RACINE);
  for (const f of ['sim.js', 'ateliers.js', 'mots/unite.js', 'mots/parcours.js', 'mots/notifications.js']) assert.ok(s.includes(f), f);
  assert.ok(!s.includes('notifications.js'), 'le jumeau notifications.js n’est plus chargé tel quel');
  assert.ok(!s.some(f => f.startsWith('moteur/')), 'le moteur ne notifie pas');
});

test('la forme la plus longue d’un appel : chaînes, « + », « ?: », une valeur pour un mot', () => {
  const [a] = releverSource("at.changer(() => {}, nom + (n > 1 ? ' équipes ajoutées à la suite de leurs commandes' : ' équipe ajoutée') + '.');");
  assert.equal(a.texte, '… équipes ajoutées à la suite de leurs commandes.');
  assert.equal(a.mots, 9);
  assert.equal(a.appel, 'at.changer');
});

test('un message lu dans sa déclaration, une constante, une fonction qui écrit une phrase', () => {
  const source = [
    "const GARDES = 'Vols chargés gardés : la sauvegarde n’en a pas, rien ne change ici, voyez plutôt la page.';",
    'const dire = n => n + \' réglages hors classeur gardés, à reprendre à la main dans chaque fiche.\';',
    'const heure = t => (t > 1440 ? \'J+\' : \'\') + t;',
    "function f() { const msg = 'Équipe ajoutée : donnez son heure et ses personnes, puis cochez ce qu’elle prépare.'; toast(msg); }",
    'function g() { toast(GARDES); }',
    "function h() { toast('Équipes importées.' + dire(2)); }",
    "function k() { toast('Plonge ajoutée, de ' + heure(1) + ' à ' + heure(2) + '.'); }"
  ].join('\n');
  const [f, g, h, k] = releverSource(source);
  assert.equal(f.mots, 13, 'le message d’une variable');
  assert.ok(g.mots >= 12, 'une constante en capitales : ' + g.texte);
  assert.match(h.texte, /réglages hors classeur gardés/, 'une fonction qui écrit une phrase se lit à travers elle');
  assert.equal(k.texte, 'Plonge ajoutée, de … à ….', 'une fonction qui fait une valeur (une heure) compte pour un mot');
});

test('une consigne n’est pas une notification ; une définition de méthode n’est pas un appel', () => {
  const source = [
    "this.dire('Relier un service à un autre : cliquez le service qui le reçoit, ou Échap pour annuler.', { consigne: true });",
    "class A { toast(texte) { return texte; } changer(fn, message) { return message; } }"
  ].join('\n');
  assert.deepEqual(releverSource(source), []);
});

test('les gestes qui passent leur message à une notification sont relevés', () => {
  const source = [
    "this.changerFlux(x => {}, nom + ' entre dans « ' + t + ' », à sa place ; ajustez les flèches si besoin, puis vérifiez.');",
    "this.page.changerReglages('Groupe renommé : les calages sont à refaire, tous, un par un, depuis la liste.', x => x);"
  ].join('\n');
  const l = releverSource(source);
  assert.deepEqual(l.map(x => x.appel), ['this.changerFlux', 'page.changerReglages']);
  assert.ok(l.every(x => x.mots >= 12));
});

test('le « rendre » des équipes appelé d’ailleurs, et un nom affecté plusieurs fois avant l’appel', () => {
  // Trouvés par la batterie (partage-browser) : `at.rendre(…)` hors de ateliers.js, et `let alerte = ''` puis
  // « alerte = … » à plusieurs endroits, avant `this.rendre(alerte)`.
  const source = [
    "function migrer() { at.rendre('QR et DL retirées de la simulation : leurs équipes cochées et leurs réglages sont partis.'); }",
    "class B { m() { this.at.rendre(nom + ' travaille en même temps que ' + x + ' ; l’étape d’après attend les deux, toujours.'); } }",
    "function c() { let alerte = ''; if (a) alerte = 'Court.'; if (b) alerte = r + ' : ' + n + ' équipes deviennent une par poste, aux mêmes heures. « Annuler » revient en arrière.'; this.rendre(alerte); }",
    "function d() { this.rendre(); boite.rendre('Un texte qui n’est pas une notification mais un rendu, très long, oui, vraiment.'); }"
  ].join('\n');
  const l = releverSource(source, 'sim.js');
  assert.deepEqual(l.map(x => x.appel), ['at.rendre', 'at.rendre'], 'le « rendre » des équipes, pas un autre');
  assert.ok(l.every(x => x.mots >= 12), JSON.stringify(l));
  const [e] = releverSource(source.split('\n')[2], 'ateliers.js');
  assert.equal(e.texte, '… : … équipes deviennent une par poste, aux mêmes heures. « Annuler » revient en arrière.', 'la plus longue des valeurs affectées');
  assert.equal(e.mots, 14);
});
