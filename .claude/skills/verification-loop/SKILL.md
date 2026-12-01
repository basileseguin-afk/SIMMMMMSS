---
name: verification-loop
description: Run a six-phase verification of a Claude Code session's work — build, type check, lint, tests with coverage, security grep, and diff review — then produce a PASS/FAIL verification report. Use when verifying work after completing a feature or refactor, before creating a PR, or when quality gates must pass.
license: MIT
metadata:
  origin: ECC
---
<!--
  Version adaptée du skill « verification-loop » d'ECC (https://github.com/affaan-m/ECC,
  commit 25278e7), sous licence MIT : voir .claude/ECC-LICENSE.
  Adaptations à ce dépôt (SIMMS) :
  - chaque phase lance les commandes de ce dépôt : pas d'étape de build (les empreintes
    à la place), pas de vérificateur de types (node --check à la place), pas de linter,
    les tests par node --test ;
  - la couverture se lit sans seuil (.claude/rules/ecc/common/testing.md) ;
  - les renvois à la commande /verify et aux hooks d'ECC, absents de ce dépôt, sont retirés ;
  - la batterie complète se joue aussi dans un clone propre, sans les fichiers ignorés
    (outils/batterie.cjs, banc d'essai, correction 15) ;
  - les tests à lancer, batterie comprise, dépendent de la catégorie de la livraison
    (.claude/rules/simms.md, section « Les tests », retouche 00.2) ;
  - la batterie complète joue plusieurs tests navigateur à la fois (--a-la-fois auto,
    retouche 48.1).
-->

# Verification Loop Skill

A comprehensive verification system for Claude Code sessions.

## When to Use

Invoke this skill:
- After completing a feature or significant code change
- Before creating a PR
- When you want to ensure quality gates pass
- After refactoring

## Verification Phases

### Phase 1: Build Verification
This repository has no build step: the pages load their scripts and stylesheets directly.
Check instead that each one carries the fingerprint of its content:
```bash
node outils/empreinte.cjs
git diff --stat -- index.html v2/index.html
```

A changed `index.html` means the fingerprints were stale: commit it with the change.
If the fingerprint tool fails, STOP and fix before continuing.

### Phase 2: Type Check
Plain JavaScript, no type checker: check the syntax of every script instead.
```bash
for f in *.js moteur/*.js v2/*.js v2/moteur/*.js outils/*.cjs; do node --check "$f" || echo "KO $f"; done
```

Report all syntax errors. Fix them before continuing.

### Phase 3: Lint Check

No linter in this repository: skip this phase.

### Phase 4: Test Suite
Which tests to run depends on the category of the delivery, read from its diff (section
« Les tests » of `.claude/rules/simms.md`). A documents-only delivery runs no test: skip
Phases 4 and 4b.

```bash
set -o pipefail
# Run the Node tests (add --experimental-test-coverage for a coverage report: no threshold)
node --test tests/*.test.cjs tests/v2/*.test.cjs 2>&1 | tail -20

# Then the browser tests the change touches, one by one
node tests/<name>-browser.cjs
```

Report:
- Total tests: X
- Passed: X
- Failed: X
- Coverage: X% (only if the report was run; no threshold)

### Phase 4b: Full Battery in a Clean Clone
Only when the category of the delivery calls for it (section « Les tests » of
`.claude/rules/simms.md`): once per delivery, on the head of the branch, after its last
commit (`node outils/batterie.cjs --commit HEAD --a-la-fois auto`); never at each part or before each
commit. Otherwise skip this phase and report `Battery: not run (category)`.

The repository is public: a clone has no `plan-prive/`, no saves, no real data — nothing
that `.gitignore` refuses. A test that depends on such a file passes here and fails in
every clone. Run the whole battery (Node tests, then every browser test) in a clean copy,
outside the repository:
```bash
# The working tree, without the ignored files (before the commit)
node outils/batterie.cjs --a-la-fois auto
# Or a commit, in a git worktree (after the commit)
node outils/batterie.cjs --commit HEAD --a-la-fois auto
```

`--a-la-fois auto` runs several browser tests at once, each in its own process and browser:
one and a half times the number of cores, rounded, between 1 and 8. The lines stay in the
order of the list. A test that fails among others is replayed alone, once, at the end:
`OK, rejoué seul : …` if it passes alone (it counts OK), `ÉCHEC, rejoué seul : …` if not.
`--tranche K/N` also exists, to share a battery between several threads: an occasional tool.

It prints one line per test and ends with `FIN n OK, m ÉCHEC` (at several at once, followed
by the number of tests replayed alone); exit code 1 if any test
fails, 2 if the battery cannot run, 130 if interrupted. The logs stay in a temporary
folder. A test that needs a background plan uses the fictive tile of
`tests/plan-fictif.cjs`, never `plan-prive/`. Before the commit, the working-tree copy
also carries new files that are not ignored; after it, `--commit HEAD` reveals a file
forgotten at `git add`. Playwright comes from the environment (global install or
`NODE_PATH`): a `node_modules/` in the repository is ignored, so the copy lacks it. The
battery takes about 20 minutes on 4 cores with `--a-la-fois auto` (about an hour and a half one
by one): run it in the background while reviewing the diff.

Report:
- Battery: X OK, Y failed (with the failing tests); how many tests at once, the duration, the
  final line, and the list of the tests replayed alone (a test replayed alone is a fragile
  test, even if it passed: report it)

### Phase 5: Security Scan
```bash
# Check for secrets
grep -rn "sk-" --include="*.js" --include="*.cjs" . 2>/dev/null | head -10
grep -rn "api_key" --include="*.js" --include="*.cjs" . 2>/dev/null | head -10

# Check for console.log (the tests and the tools may print; the pages should not)
grep -rn "console.log" --include="*.js" --exclude-dir=tests . 2>/dev/null | head -10
```

### Phase 6: Diff Review
```bash
# Show what changed
git diff --stat
git diff HEAD~1 --name-only
```

Review each changed file for:
- Unintended changes
- Missing error handling
- Potential edge cases

## Output Format

After running all phases, produce a verification report:

```
VERIFICATION REPORT
==================

Build:     [PASS/FAIL] (fingerprints)
Types:     [PASS/FAIL] (X syntax errors)
Lint:      n/a (no linter)
Tests:     [PASS/FAIL/not run] (X/Y passed; not run for documents only)
Battery:   [PASS/FAIL/not run] (clean clone, N at once: X OK, Y failed, R replayed alone; not run when the category does not call for it)
Security:  [PASS/FAIL] (X issues)
Diff:      [X files changed]

Overall:   [READY/NOT READY] for PR

Issues to Fix:
1. ...
2. ...
```

## Continuous Mode

For long sessions, run verification every 15 minutes or after major changes:

```markdown
Set a mental checkpoint:
- After completing each function
- After finishing a component
- Before moving to next task

Run this skill again (verification-loop).
```
