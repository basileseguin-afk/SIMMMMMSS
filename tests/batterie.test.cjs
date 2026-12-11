/* Banc d'essai, correction 15 — la batterie complète dans un clone propre
 * (outils/batterie.cjs). Avant chaque commit, la batterie se joue dans une
 * copie du dépôt sans les fichiers que .gitignore refuse (le plan privé, les
 * sauvegardes, le réel…) : un test qui en dépendrait échoue là, comme dans
 * tout clone du dépôt public. Ici, sur un petit dépôt Git fictif créé par le
 * test : ses tests Node, deux tests navigateur factices (l'un réussit, l'autre
 * échoue), un fichier ignoré qui ne doit pas suivre. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const B = require('../outils/batterie.cjs');

/** Les journaux d'une batterie jouée par le test : il les efface. */
const sansJournaux = j => { if (j) fs.rmSync(j, { recursive: true, force: true }); };
const journauxDe = sortie => (sortie.match(/journaux : (.+)$/m) || [])[1];

/** Un dépôt fictif : tests, fichiers ignorés, un fichier nouveau non suivi. */
function depot() {
  const r = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-batterie-test-'));
  const ecrire = (f, t) => { fs.mkdirSync(path.dirname(path.join(r, f)), { recursive: true }); fs.writeFileSync(path.join(r, f), t); };
  // Un Git à part : ni signature, ni crochets de la configuration de la personne.
  const git = (...a) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false',
    '-c', 'core.hooksPath=/dev/null', ...a], { cwd: r, stdio: 'pipe' });
  ecrire('.gitignore', 'plan-prive/\nreel*.csv\n');
  ecrire('page.js', 'module.exports = 1;\n');
  // Un test qui se sert d'un fichier ignoré échouerait : la copie n'en a aucun.
  const sansIgnores = "if (require('fs').existsSync('plan-prive') || require('fs').existsSync('reel-essai.csv')) process.exit(3);\n";
  ecrire('tests/a.test.cjs', "require('node:test')('a', () => {});\n" + sansIgnores);
  ecrire('tests/v2/b.test.cjs', "require('node:test')('b', () => {});\n");
  ecrire('tests/ok-browser.cjs', sansIgnores + "console.log('ok');\n");
  ecrire('tests/ko-browser.cjs', "console.error('échec voulu');process.exitCode = 1;\n");
  ecrire('tests/aide.cjs', 'module.exports = {};\n');
  ecrire('plan-prive/tuile1.png', 'fictif');
  ecrire('reel-essai.csv', 'date;role\n');
  fs.symlinkSync('page.js', path.join(r, 'lien.js'));
  git('init', '-q'); git('add', '.'); git('commit', '-q', '-m', 'départ');
  ecrire('tests/nouveau-browser.cjs', sansIgnores);
  // Un lien vers un dossier, nouveau : il suit comme un lien, sans casser la copie.
  fs.symlinkSync(os.tmpdir(), path.join(r, 'ailleurs'));
  return r;
}

test('la copie propre : les fichiers suivis et les nouveaux, jamais ceux que .gitignore refuse', () => {
  const r = depot();
  try {
    const f = B.fichiersPropres(r);
    assert.ok(f.includes('tests/nouveau-browser.cjs') && f.includes('page.js') && f.includes('.gitignore'));
    assert.deepEqual(f.filter(x => x.startsWith('plan-prive') || x.startsWith('reel')), []);
    assert.deepEqual(B.testsDe(r), {
      node: ['tests/a.test.cjs', 'tests/v2/b.test.cjs'],
      navigateur: ['tests/ko-browser.cjs', 'tests/nouveau-browser.cjs', 'tests/ok-browser.cjs']
    });
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

test('la batterie dans une copie propre : chaque test, le bilan, et un échec qui se voit', () => {
  const r = depot(), lignes = [];
  try {
    const b = B.lancerBatterie({ racine: r, ecrire: l => lignes.push(l) });
    assert.equal(b.ok, false);
    assert.deepEqual(lignes.filter(l => /^(NODE|OK|ÉCHEC|FIN)/.test(l)).map(l => l.replace(/ \(\d+ s\)/, '').replace(/ — journaux : .*/, '')), [
      'NODE OK (2 réussis, 0 en échec)',
      'ÉCHEC ko-browser.cjs',
      'OK   nouveau-browser.cjs',
      'OK   ok-browser.cjs',
      'FIN 3 OK, 1 ÉCHEC'
    ]);
    assert.match(fs.readFileSync(path.join(b.journaux, 'ko-browser.cjs.log'), 'utf8'), /échec voulu/, 'le journal de l’échec reste');
    assert.equal(fs.existsSync(b.copie), false, 'la copie est effacée');
    assert.ok(!b.copie.startsWith(r) && !b.journaux.startsWith(r), 'hors du dépôt');
    sansJournaux(b.journaux);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

test('un commit : joué dans un worktree Git, sans ce qui n’est pas commité ; le worktree est retiré', () => {
  const r = depot(), lignes = [];
  try {
    const b = B.lancerBatterie({ racine: r, commit: 'HEAD', ecrire: l => lignes.push(l) });
    assert.ok(!lignes.some(l => /nouveau-browser/.test(l)), 'le fichier non commité n’y est pas');
    assert.ok(lignes.some(l => l.startsWith('FIN 2 OK, 1 ÉCHEC')), lignes.join('\n'));
    assert.match(lignes[0], /\(le commit [0-9a-f]+\)$/);
    assert.equal(fs.existsSync(b.copie), false);
    assert.equal(execFileSync('git', ['worktree', 'list'], { cwd: r, encoding: 'utf8' }).includes(b.copie), false, 'le worktree est retiré');
    sansJournaux(b.journaux);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

test('interrompue (Ctrl-C) : elle s’arrête, le dit, et ne compte pas comme réussie ; les liens restent des liens', () => {
  const r = depot(), lignes = [];
  try {
    const b = B.lancerBatterie({ racine: r, garder: true, arreter: () => true, ecrire: l => lignes.push(l) });
    assert.deepEqual([b.ok, b.interrompue, lignes.includes('Interrompue.')], [false, true, true]);
    assert.equal(fs.lstatSync(path.join(b.copie, 'lien.js')).isSymbolicLink(), true);
    assert.equal(fs.lstatSync(path.join(b.copie, 'ailleurs')).isSymbolicLink(), true);
    fs.rmSync(b.copie, { recursive: true, force: true }); sansJournaux(b.journaux);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

test('l’outil en ligne de commande : 1 si un test échoue, 0 si tout passe, 2 si la batterie ne peut pas se jouer', () => {
  const r = depot(), outil = path.join(__dirname, '..', 'outils', 'batterie.cjs');
  const lancer = (...a) => spawnSync(process.execPath, [outil, ...a], { encoding: 'utf8' });
  const autre = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-pas-git-'));
  try {
    const un = lancer('--racine', r);
    assert.equal(un.status, 1, un.stdout + un.stderr);
    assert.match(un.stdout, /^FIN 3 OK, 1 ÉCHEC/m);
    sansJournaux(journauxDe(un.stdout));
    fs.rmSync(path.join(r, 'tests', 'ko-browser.cjs'));
    const zero = lancer('--racine', r);
    assert.equal(zero.status, 0);
    sansJournaux(journauxDe(zero.stdout));
    const mal = lancer('--inconnu');
    assert.deepEqual([mal.status, /Usage/.test(mal.stderr)], [2, true]);
    const horsGit = lancer('--racine', autre);
    assert.deepEqual([horsGit.status, /n’est pas un dépôt Git/.test(horsGit.stderr)], [2, true]);
    assert.equal(lancer('--racine', r, '--commit', 'révision-inconnue').status, 2);
  } finally { fs.rmSync(r, { recursive: true, force: true }); fs.rmSync(autre, { recursive: true, force: true }); }
});

test('les arguments de l’outil', () => {
  assert.deepEqual(B.lireArguments([]), { commit: null, garder: false });
  assert.deepEqual(B.lireArguments(['--commit', 'HEAD', '--garder']), { commit: 'HEAD', garder: true });
  assert.equal(B.lireArguments(['--racine', '.']).racine, process.cwd());
  assert.throws(() => B.lireArguments(['--commit']), /Usage/);
  assert.throws(() => B.lireArguments(['--racine', '--garder']), /Usage/);
  assert.throws(() => B.lireArguments(['--inconnu']), /Usage/);
});

test('« --a-la-fois auto » : une fois et demie le nombre de cœurs, arrondi, au moins 1, au plus 8', () => {
  // Le nombre de cœurs est donné : le cas ne dépend pas de la machine du test.
  assert.deepEqual([1, 2, 4, 6, 16].map(c => B.nombreALaFois('auto', c)), [2, 3, 6, 8, 8]);
  assert.equal(B.lireArguments(['--a-la-fois', 'auto']).aLaFois, 'auto');
  assert.equal(B.nombreALaFois(5, 4), 5, 'un nombre donné ne dépend pas des cœurs');
  assert.equal(B.nombreALaFois(undefined, 4), 1, 'sans l’option, un par un');
});

/** Un test navigateur factice qui note quand il commence et finit (dans $ORY_TRACE_BATTERIE), dure `ms`, et réussit ou
 *  échoue. */
const traceur = (ms, ok) => "const fs = require('fs'), path = require('path'), debut = Date.now();\n"
  + "setTimeout(() => { fs.appendFileSync(process.env.ORY_TRACE_BATTERIE, JSON.stringify({ nom: path.basename(__filename), debut, fin: Date.now() }) + '\\n');"
  + (ok ? '' : " console.error('échec voulu'); process.exitCode = 1;") + ' }, ' + ms + ');\n';

test('les tests joués seuls (retouche 52.3 e) : seuls, après les autres, jamais comptés comme « rejoué seul » ; chacun dans une seule tranche', async () => {
  // Dans le dépôt : la liste contient le test de la vitesse de la vue en relief, et lui seul.
  assert.deepEqual(B.SEULS, ['direct-ips-browser.cjs']);
  const vrai = B.testsDe(path.join(__dirname, '..'));
  assert.ok(vrai.navigateur.includes('tests/direct-ips-browser.cjs'), 'le test est dans la batterie');
  for (const n of [1, 2, 3, 4, 6, 8]) {
    const parts = B.tranches(vrai.navigateur, n, { node: 34 });
    assert.equal(parts.filter(p => p.includes('tests/direct-ips-browser.cjs')).length, 1, n + ' tranches : le test est dans une seule');
  }
  const r = depot(), trace = path.join(r, 'trace.jsonl'), lignes = [], avant = process.env.ORY_TRACE_BATTERIE;
  const ecrire = (f, t) => fs.writeFileSync(path.join(r, 'tests', f), t);
  ecrire('lent-1-browser.cjs', traceur(500, true)); ecrire('lent-2-browser.cjs', traceur(500, true));
  ecrire('vite-browser.cjs', traceur(300, true)); ecrire('seul-ko-browser.cjs', traceur(300, false));
  fs.writeFileSync(path.join(r, '.gitignore'), 'plan-prive/\nreel*.csv\ntrace.jsonl\n');
  process.env.ORY_TRACE_BATTERIE = trace;
  try {
    const seuls = ['vite-browser.cjs', 'seul-ko-browser.cjs'];
    const b = await B.lancerBatterieAPlusieurs({ racine: r, aLaFois: 3, seuls, ecrire: l => lignes.push(l) });
    assert.match(lignes[0], / ; 3 tests navigateur à la fois ; 2 tests joués seuls, après les autres : seul-ko-browser\.cjs, vite-browser\.cjs$/);
    assert.deepEqual(lignes.slice(1).map(l => l.replace(/ \(\d+ s\)/, '').replace(/\(\d+ s, /, '(').replace(/ — journaux : .*/, '')), [
      'NODE OK (2 réussis, 0 en échec)',
      'À REJOUER ko-browser.cjs : en échec à plusieurs, rejoué seul à la fin',
      'OK   lent-1-browser.cjs',
      'OK   lent-2-browser.cjs',
      'OK   nouveau-browser.cjs',
      'OK   ok-browser.cjs',
      'ÉCHEC seul-ko-browser.cjs (joué seul)',
      'OK   vite-browser.cjs (joué seul)',
      'ÉCHEC, rejoué seul : ko-browser.cjs',
      'FIN 6 OK, 2 ÉCHEC, 1 rejoué seul'
    ]);
    assert.deepEqual(b.rejoues.map(x => x.nom), ['ko-browser.cjs'], 'un test joué seul ne compte pas comme rejoué, même en échec');
    assert.deepEqual([b.reussis, b.echecs], [6, 2]);
    // Seuls : aucun autre test ne tourne pendant qu'ils tournent ; les autres, eux, tournent ensemble.
    const t = fs.readFileSync(trace, 'utf8').trim().split('\n').map(l => JSON.parse(l)), de = n => t.find(x => x.nom === n);
    const croise = (a, c) => a.debut < c.fin && c.debut < a.fin;
    for (const s of seuls) assert.deepEqual(t.filter(x => x.nom !== s && croise(x, de(s))).map(x => x.nom), [], s + ' se joue seul');
    assert.ok(croise(de('lent-1-browser.cjs'), de('lent-2-browser.cjs')), 'les autres se jouent ensemble');
    assert.ok(seuls.every(s => de(s).debut >= de('lent-1-browser.cjs').fin), 'après les autres');
    sansJournaux(b.journaux);
    // Les tranches : chaque test joué seul est dans une seule, s'y joue seul, et « --lister » le dit.
    const listes = [1, 2].map(k => B.listerBatterie({ racine: r, tranche: { k, n: 2 }, seuls, ecrire: () => {} }));
    for (const s of seuls) assert.equal(listes.filter(l => l.tests.includes(s)).length, 1, s + ' : dans une seule tranche');
    assert.deepEqual(listes.flatMap(l => l.seuls).sort(), [...seuls].sort());
    const k = listes.findIndex(l => l.tests.includes('vite-browser.cjs')) + 1, dans = [];
    const bt = await B.lancerBatterieAPlusieurs({ racine: r, aLaFois: 3, seuls, tranche: { k, n: 2 }, ecrire: l => dans.push(l) });
    assert.ok(dans.some(l => /^OK {3}vite-browser\.cjs \(\d+ s, joué seul\)$/.test(l)), dans.join('\n'));
    assert.match(dans[dans.length - 1], new RegExp('^FIN tranche ' + k + '/2 : \\d+ OK, \\d+ ÉCHEC, \\d+ rejoués? seuls?'));
    sansJournaux(bt.journaux);
  } finally {
    if (avant === undefined) delete process.env.ORY_TRACE_BATTERIE; else process.env.ORY_TRACE_BATTERIE = avant;
    fs.rmSync(r, { recursive: true, force: true });
  }
});

test('les tests joués seuls : un par un, rien ne change ; l’en-tête n’en dit rien', () => {
  // Un test factice au nom du test de la vitesse : la liste du dépôt, telle quelle.
  const r = depot(), lignes = [];
  fs.writeFileSync(path.join(r, 'tests', 'direct-ips-browser.cjs'), "console.log('ok');\n");
  try {
    const b = B.lancerBatterie({ racine: r, ecrire: l => lignes.push(l) });
    assert.deepEqual(lignes.filter(l => /^(OK|ÉCHEC) /.test(l)).map(l => l.replace(/ \(\d+ s\)$/, '')),
      ['OK   direct-ips-browser.cjs', 'ÉCHEC ko-browser.cjs', 'OK   nouveau-browser.cjs', 'OK   ok-browser.cjs'], 'dans l’ordre de la liste');
    assert.doesNotMatch(lignes[0], /joué seul/);
    sansJournaux(b.journaux);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});
