/* Évolution 54 (a) — la molette ne change plus un nombre (molette.js).
 *
 * Constat, dans Chrome : un champ `type="number"` qui a le clavier monte ou descend d'un cran à chaque cran de molette,
 * le pointeur dessus, et la page ne défile pas ; la valeur s'enregistre à la sortie du champ. Sur l'unité fictive
 * (tests/plan-rejoue-fictif.cjs), trois champs :
 *   1. un champ de « Réglages » (« Matériel », les unités par vol des Économie), la fenêtre à 1 366 × 480 pour que la section
 *      défile ;
 *   2. un champ de la fiche d'une équipe (« Personnes » de « Montage matin »), à 1 366 × 768 ;
 *   3. un champ d'un tableau (le temps par vol des Business de « Montage », onglet « Temps par vol » : une heure tout rond), à 1 366 × 768.
 * Pour chacun : le clavier dessus, dix crans vers le bas puis dix vers le haut, le pointeur sur le champ. La valeur, la
 * sauvegarde (tout ce que le navigateur garde) et le calcul ne bougent pas ; la zone a défilé dans les deux sens ; le
 * champ garde le clavier et revient à la saisie. Une valeur tapée et pas encore enregistrée reste, et s'enregistre à la
 * sortie du champ. Les flèches ↑ et ↓ du clavier changent toujours la valeur. Tout se défait ensuite.
 * Un curseur (`type="range"`) : Chrome ne le change pas à la molette (vérifié à part, hors de l'outil, qui n'en a pas
 * de visible ici).
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const CRANS = 10, PAS = 40;

/** Ce que le navigateur garde (toutes les entrées, sauf l'heure de la dernière visite), et le calcul de la journée. */
const etat = page => page.evaluate(() => {
  const garde = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); garde[k] = localStorage.getItem(k); }
  const r = Sim.ateliers.resultat;
  return { garde: JSON.stringify(garde), calcul: JSON.stringify({ ind: r.indicateurs, lots: r.lots.map(l => [l.atelier, l.debut, l.fin]), eff: r.effectifs }) };
});

/** La zone qui défile sous un champ : la première qui le contient et déborde. */
const zoneDe = (page, sel) => page.evaluate(s => {
  const el = document.querySelector(s);
  for (let p = el.parentElement; p; p = p.parentElement) {
    const c = getComputedStyle(p);
    if (/(auto|scroll)/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 2) { p.setAttribute('data-test-zone', '1'); return { haut: p.scrollTop, max: p.scrollHeight - p.clientHeight }; }
  }
  return null;
}, sel);
const defilement = page => page.evaluate(() => document.querySelector('[data-test-zone]').scrollTop);
/** Les entrées gardées qui diffèrent entre deux états (pour un message d'échec lisible). */
const ecart = (a, b) => {
  const x = JSON.parse(a), y = JSON.parse(b), autour = (u, v) => { u = String(u); v = String(v); let i = 0; while (i < u.length && u[i] === v[i]) i++; return '…' + u.slice(Math.max(0, i - 60), i + 60) + ' ≠ …' + v.slice(Math.max(0, i - 60), i + 60); };
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => x[k] !== y[k]).map(k => k + ' : ' + autour(x[k], y[k])).join(' | ');
};
const memeGarde = (a, b, msg) => assert.ok(a === b, msg + ' — ' + ecart(a, b));
/** Les données seules : sans le compteur des écritures (« ory-revision ») ni les traces de l'interface (« ory-ui-… »),
 *  qu'un geste défait fait avancer. */
const donnees = g => { const x = JSON.parse(g); return JSON.stringify(Object.fromEntries(Object.keys(x).filter(k => k !== 'ory-revision' && !k.startsWith('ory-ui-')).map(k => [k, x[k]]))); };
const champ = (page, sel) => page.evaluate(s => { const el = document.querySelector(s); return { valeur: el.value, clavier: document.activeElement === el, lecture: el.readOnly }; }, sel);

/**
 * Dix crans, le pointeur remis sur le champ avant chacun (la zone défile : le champ bouge). Quand le champ est sorti de la
 * zone visible, le pointeur reste au bord de la zone, à sa hauteur. Rend le nombre de crans donnés le pointeur sur le champ.
 */
async function crans(page, sel, sens) {
  let surLeChamp = 0;
  for (let i = 0; i < CRANS; i++) {
    const b = await page.locator(sel).boundingBox();
    const r = await page.evaluate(() => { const z = document.querySelector('[data-test-zone]').getBoundingClientRect(); return { haut: z.top, bas: z.bottom }; });
    const x = b.x + Math.min(12, b.width / 2), y = Math.min(Math.max(b.y + b.height / 2, r.haut + 4), r.bas - 4);
    await page.mouse.move(x, y);
    if (await page.evaluate(([px, py, s]) => document.elementFromPoint(px, py) === document.querySelector(s), [x, y, sel])) surLeChamp++;
    await page.mouse.wheel(0, sens * PAS);
    await attendre(page, 40);
  }
  await attendre(page, 200);
  return surLeChamp;
}

/**
 * Le geste sur un champ : le clavier dessus (une valeur tapée, pas encore enregistrée, quand `taper` est donné), dix
 * crans dans chaque sens, puis les flèches. `defait` : remet la donnée d'avant.
 */
async function essayer(page, nom, sel, { taper = null, defait } = {}) {
  const z = await zoneDe(page, sel);
  assert.ok(z && z.max > PAS, nom + ' : le champ est dans une zone qui défile');
  // La zone, au milieu : elle peut défiler dans les deux sens.
  await page.evaluate(() => { const p = document.querySelector('[data-test-zone]'); p.scrollTop = 0; });
  await page.locator(sel).scrollIntoViewIfNeeded();
  await page.locator(sel).focus();
  if (taper !== null) await page.locator(sel).fill(String(taper));
  const avant = await champ(page, sel), garde = await etat(page), haut = await defilement(page);
  assert.equal(avant.clavier, true, nom + ' : le champ a le clavier');

  const surBas = await crans(page, sel, 1);
  assert.ok(surBas >= 3, nom + ' : au moins trois crans vers le bas, le pointeur sur le champ (' + surBas + ')');
  const bas = await defilement(page), apresBas = await champ(page, sel);
  assert.equal(apresBas.valeur, avant.valeur, nom + ' : dix crans vers le bas ne changent pas la valeur');
  assert.ok(bas > haut, nom + ' : la zone a défilé vers le bas (' + haut + ' → ' + bas + ')');
  const surHaut = await crans(page, sel, -1);
  assert.ok(surHaut >= 3, nom + ' : au moins trois crans vers le haut, le pointeur sur le champ (' + surHaut + ')');
  const remonte = await defilement(page), apresHaut = await champ(page, sel);
  assert.equal(apresHaut.valeur, avant.valeur, nom + ' : dix crans vers le haut ne changent pas la valeur');
  assert.ok(remonte < bas, nom + ' : la zone a défilé vers le haut (' + bas + ' → ' + remonte + ')');
  assert.deepEqual([apresHaut.clavier, apresHaut.lecture], [true, false], nom + ' : le champ garde le clavier, et revient à la saisie');
  assert.deepEqual(await etat(page), garde, nom + ' : ni la sauvegarde ni le calcul ne bougent');

  // La valeur tapée reste, et s'enregistre à la sortie du champ.
  if (taper !== null) {
    await page.locator(sel).press('Tab'); await attendre(page, 700);
    assert.notEqual(donnees((await etat(page)).garde), donnees(garde.garde), nom + ' : la valeur tapée s’enregistre à la sortie du champ');
    await defait(); await attendre(page, 700);
    memeGarde(donnees((await etat(page)).garde), donnees(garde.garde), nom + ' : défaite, la donnée d’avant');
    await page.locator(sel).scrollIntoViewIfNeeded(); await page.locator(sel).focus();
  }
  // Les flèches du clavier changent toujours la valeur.
  const v0 = await champ(page, sel);
  await page.keyboard.press('ArrowUp');
  const v1 = await champ(page, sel);
  assert.notEqual(v1.valeur, v0.valeur, nom + ' : ↑ change la valeur');
  await page.keyboard.press('ArrowDown');
  // Une saisie d'une équipe s'applique un instant après son « change », puis la fiche se redessine (ateliers.js) : sur une
  // machine chargée, le dessin de la saisie d'avant peut passer entre la flèche et la lecture. On lit la valeur posée.
  const posee = (v, egale) => page.waitForFunction(([s, x, e]) => { const el = document.querySelector(s); return !!el && (el.value === x) === e; },
    [sel, v, egale], { timeout: 5000 }).catch(() => {});
  await posee(v0.valeur, true);
  assert.equal((await champ(page, sel)).valeur, v0.valeur, nom + ' : ↓ la ramène');
  await page.keyboard.press('ArrowUp'); await attendre(page, 150); await posee(v0.valeur, false);
  const v2 = await champ(page, sel);
  await page.keyboard.press('Tab'); await attendre(page, 700);
  assert.notEqual(donnees((await etat(page)).garde), donnees(garde.garde), nom + ' : la valeur des flèches s’enregistre (' + JSON.stringify([v0, v1, v2]) + ')');
  await defait(); await attendre(page, 700);
  memeGarde(donnees((await etat(page)).garde), donnees(garde.garde), nom + ' : défaite');
  await page.evaluate(() => { const p = document.querySelector('[data-test-zone]'); if (p) p.removeAttribute('data-test-zone'); });
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  const annuler = () => page.locator('#btn-annuler').click();
  try {
    site = await F.charger(page, nav, URL_V1, { csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    assert.equal(await page.evaluate(() => typeof OrlyMolette), 'object', 'la règle est chargée');

    /* 1. Réglages › Matériel, la fenêtre basse : la section défile. */
    await page.setViewportSize({ width: 1366, height: 480 });
    await nav.aller(page, 'rg-simulation');
    await page.locator('#view-reglages [data-rs-choisir="materiel"]').click(); await attendre(page, 250);
    await essayer(page, 'Réglages › Matériel', '#rg-modele input[data-at-champ="mat-unite"][aria-label^="YC"]', { taper: 7, defait: annuler });

    /* 2. La fiche d'une équipe : « Personnes » de « Montage matin ». */
    await page.setViewportSize({ width: 1366, height: 768 });
    await nav.aller(page, 'mu-services');
    await page.locator('#mu-services [data-mu-choisir="prepa"]').click(); await attendre(page);
    await page.locator('#mu-services .se-equipes tr[data-se-equipe="mo"]').first().click(); await attendre(page);
    await essayer(page, 'Fiche de l’équipe', '#mu-services .mu-fiche [data-at-champ="personnes"]', { defait: annuler });

    /* 3. Un champ d'un tableau : le temps par vol des Business de « Montage » (une heure : la valeur affichée est exacte). */
    await nav.aller(page, 'mu-services');
    await page.locator('#mu-services [data-mu-choisir="prepa"]').click(); await attendre(page);
    await page.locator('#mu-services [data-se-onglet="temps"]').click(); await attendre(page, 200);
    await essayer(page, 'Tableau des temps par vol', '#mu-services .mu-fiche table[data-clavier] input[data-rg-champ="heures"][data-cle="*/BC"]', { taper: 1.5, defait: annuler });

    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK la molette (évolution 54 a) : trois champs, dix crans dans les deux sens, valeur, sauvegarde et calcul inchangés, la zone défile ; les flèches marchent');
  } finally {
    if (site) await site.effacer();
    await browser.close();
  }
}

principal().catch(e => { console.error(e); process.exit(1); });
