/* Évolution 41 (PROMPT 45g a) — « Retirer du programme » sur une commande déclarée à la main et portée par les vols.
 *
 * Une commande que le programme de vols porte, un jour ou un autre, est exclue par « Retirer du programme », même
 * déclarée à la main ; sa déclaration reste. Elle quitte « Détails › Commandes » et le calcul, sur tous les jours, et se
 * lit dans « Retirées du programme » (« Détails › Commandes », « Chemins »), avec « La remettre au programme », qui la
 * ramène, déclaration comprise. Le tout reste un pas de l'historique (↶, ↷, Ctrl+Z).
 *
 * Sur l'unité fictive, sans puis avec la liste des compagnies, un programme daté fictif de trois jours (le troisième sans
 * les vols de NORD), à 1 366 × 768 :
 *   1. NORD/YC, déclarée à la main (`ajoutees`) et portée par les vols : retirée dans sa fiche ; elle n'est plus dans
 *      « Détails › Commandes » ni dans le calcul, les trois jours ; elle est dans « Retirées du programme » aux deux
 *      endroits, les trois jours ; sa déclaration reste. Remise depuis « Détails › Commandes » : de retour, déclarée.
 *      ↶ la retire, ↷ la remet, Ctrl+Z la retire, Ctrl+Z encore : l'état des équipes et le résultat du jour du départ ;
 *   2. comme avant : SUD/YC (du programme, non déclarée) est exclue ; ZEN/YC (seulement déclarée, aucun vol) perd sa
 *      déclaration, sans entrer dans les retirées ;
 *   3. sans liste, le geste de « Chemins » (« Retirer une commande du programme ») suit la même règle ;
 *   4. avec la liste, « Ôter de la liste » : la commande quitte le calcul et « Détails › Commandes », se lit dans les
 *      retirées les jours où ses vols la portent, ses équipes gardent sa préparation ; remise, puis défaite : l'état du
 *      départ.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 450) => page.waitForTimeout(ms);
const DECLAREE = 'NORD/YC', DU_PROGRAMME = 'SUD/YC', SEULE = 'ZEN/YC';
const JOURS = ['2031-03-03', '2031-03-04', '2031-03-05'];

/** Trois jours fictifs : les vols de l'unité fictive chaque jour ; le troisième, sans ceux de NORD. */
function programme() {
  const [tete, ...lignes] = F.volsDatesCsv(3, JOURS[0]).trim().split('\n');
  return [tete, ...lignes.filter(l => !(l.startsWith(JOURS[2]) && l.split(',')[2] === 'NORD'))].join('\n') + '\n';
}
/** L'unité fictive, avec ou sans sa liste ; NORD/YC déclarée à la main, comme une compagnie à venir. */
function unite(liste) {
  const s = F.sauvegardeFictive({ liste }), st = s.contenu['ory-ateliers-v1'];
  if (!liste) delete st.compagnies;
  st.ajoutees = [...(st.ajoutees || []), { cie: 'NORD', cabine: 'YC' }];
  return s;
}

const etat = page => page.evaluate(() => JSON.stringify(Sim.ateliers.state));
const meme = (page, a, b) => page.evaluate(([x, y]) => x === y || !OrlyEtatSauvegarde.compte('ory-ateliers-v1', x, y), [a, b]);
/** Le résultat du jour, une fois l'effectif calculé reporté dans les équipes (comme tests/journee-browser.cjs). */
const resultat = page => page.evaluate(() => { Sim.ateliers.calculer(); return JSON.stringify(Sim.ateliers.calculer()); });
const lacher = page => page.evaluate(() => document.activeElement && document.activeElement.blur());
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
async function touches(page, k) { await lacher(page); await page.keyboard.press(k); await attendre(page); }
async function jour(page, d) {
  if (await page.evaluate(() => Sim.jourVols) === d) return;
  await page.locator('#periode-jour').selectOption(d); await attendre(page, 500);
}

/** Où en est une commande : l'état des équipes, le calcul, « Détails › Commandes » (le jour affiché). */
const lire = (page, id) => page.evaluate(id => {
  const at = Sim.ateliers, st = at.state, q = s => document.querySelector(s), e = CSS.escape(id);
  return {
    declaree: (st.ajoutees || []).some(c => c.cie + '/' + c.cabine === id),
    exclue: (at.etatPourLeCalcul().exclues || []).includes(id),
    calculee: at.classesCalculees.some(c => c.id === id),
    retiree: at.retirees.some(c => c.id === id),
    preparee: st.ateliers.some(a => (a.lots || []).some(l => l.includes(id))),
    ligne: !!q('#at-classes th[data-classe="' + e + '"]'),
    remettre: !!q('#at-classes .at-retirees [data-at-action="classe-retablir"][data-classe="' + e + '"]')
  };
}, id);
/** « Chemins › Commandes retirées » : la rangée de la commande, avec « La remettre au programme ». */
async function dansChemins(page, id) {
  await nav.aller(page, 'mu-flux'); await attendre(page, 300); await nav.sectionChemin(page, 'retirees'); await attendre(page, 250);
  const n = await page.locator(`#mu-flux [data-ch-corps=retirees] [data-at-action=classe-retablir][data-classe="${id}"]`).count();
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  return n === 1;
}
/** Le geste d'une fiche (« Retirer du programme », « Ôter de la liste ») : ouverte depuis « Détails › Commandes ». */
async function gesteDeLaFiche(page, id, action) {
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  await page.locator(`#at-classes th[data-classe="${id}"] a.at-vers-fiche`).click(); await attendre(page, 350);
  await page.locator(`#mu-commandes .cf[data-cf="${id}"] [data-cf-action="${action}"]`).click(); await attendre(page, 500);
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
}
/** « La remettre au programme », dans « Détails › Commandes ». */
async function remettre(page, id) {
  await page.locator(`#at-classes .at-retirees [data-at-action="classe-retablir"][data-classe="${id}"]`).click(); await attendre(page, 500);
}
/** Les jours donnés (les trois par défaut) : hors de « Détails › Commandes » et du calcul, dans les retirées, avec son geste. */
async function retireeLesJours(page, id, quoi, rate, jours = JOURS) {
  for (const d of jours) {
    await jour(page, d);
    const x = await lire(page, id);
    if (x.ligne || x.calculee) rate.push(quoi + ', ' + d + ' : encore dans « Détails › Commandes » ou dans le calcul');
    if (!x.retiree || !x.remettre) rate.push(quoi + ', ' + d + ' : absente de « Retirées du programme » (« Détails › Commandes »)');
  }
  await jour(page, JOURS[0]);
}

/** 1. NORD/YC, déclarée et portée par les vols : « Retirer du programme », la remise, ↶, ↷, Ctrl+Z ; et 4. avec la liste. */
async function declaree(page, liste) {
  const rate = [], u = liste ? 'avec la liste' : 'sans liste';
  await nav.aller(page, 'at-repas'); await attendre(page, 300); await jour(page, JOURS[0]);
  const depart = { etat: await etat(page), resultat: await resultat(page) };
  const x0 = await lire(page, DECLAREE);
  assert.deepEqual([x0.declaree, x0.calculee, x0.ligne, x0.preparee, x0.retiree], [true, true, true, true, false], u + ' : NORD/YC déclarée, calculée, préparée');
  await jour(page, JOURS[2]);
  assert.equal((await lire(page, DECLAREE)).ligne, true, u + ' : le troisième jour, sans vol de NORD, NORD/YC se lit, déclarée');
  await jour(page, JOURS[0]);

  await gesteDeLaFiche(page, DECLAREE, 'retirer-programme');
  const retiree = await etat(page), x1 = await lire(page, DECLAREE);
  if (!x1.declaree) rate.push(u + ', retirée : sa déclaration à la main a disparu');
  if (!x1.exclue) rate.push(u + ', retirée : elle n’est pas exclue du programme');
  if (x1.preparee) rate.push(u + ', retirée : une équipe la prépare encore');
  await retireeLesJours(page, DECLAREE, u + ', retirée', rate);
  if (!(await dansChemins(page, DECLAREE))) rate.push(u + ', retirée : absente de « Chemins › Commandes retirées »');

  await sansNotifs(page);
  if (x1.remettre) await remettre(page, DECLAREE);
  const remise = await etat(page), x2 = await lire(page, DECLAREE);
  if (!(x2.calculee && x2.ligne && !x2.retiree && !x2.exclue)) rate.push(u + ', remise : elle ne revient pas au programme (' + JSON.stringify(x2) + ')');
  if (!x2.declaree) rate.push(u + ', remise : sans sa déclaration à la main');
  /** Où en est la page : `retiree` (défaite) ou `remise` (refaite). */
  const est = async (attendu, quoi) => {
    const ok = await meme(page, await etat(page), attendu === 'retiree' ? retiree : remise), x = await lire(page, DECLAREE);
    if (!ok || x.retiree !== (attendu === 'retiree') || x.ligne === (attendu === 'retiree')) rate.push(u + ', ' + quoi + ' : attendu « ' + attendu + ' »');
  };
  await page.locator('#btn-annuler').click(); await attendre(page); await est('retiree', '↶');
  await page.locator('#btn-retablir').click(); await attendre(page); await est('remise', '↷');
  await touches(page, 'Control+z'); await est('retiree', 'Ctrl+Z');
  await touches(page, 'Control+z');
  if (!(await meme(page, await etat(page), depart.etat))) rate.push(u + ', tout défait : l’état des équipes n’est pas celui du départ');
  if (await resultat(page) !== depart.resultat) rate.push(u + ', tout défait : le résultat du jour n’est pas celui du départ');

  // 4. Avec la liste, « Ôter de la liste » : sa classe quitte la liste ; ses équipes gardent sa préparation.
  if (liste) {
    await gesteDeLaFiche(page, DECLAREE, 'retirer');
    const x3 = await lire(page, DECLAREE);
    if (!x3.preparee) rate.push('« Ôter de la liste » : ses équipes ne la préparent plus');
    // Les jours où ses vols la portent : sa déclaration ne la suit pas hors de la liste (`aligner`, compagnies-gestes.js),
    // et le troisième jour, sans vol de NORD, elle ne se lit plus (RAPPORT PROMPT 45g, ce que fait « Ôter de la liste »).
    await retireeLesJours(page, DECLAREE, '« Ôter de la liste »', rate, JOURS.slice(0, 2));
    if (!(await dansChemins(page, DECLAREE))) rate.push('« Ôter de la liste » : absente de « Chemins › Commandes retirées »');
    if (x3.remettre) await remettre(page, DECLAREE);
    const x4 = await lire(page, DECLAREE);
    if (!(x4.calculee && x4.ligne && x4.preparee && !x4.retiree)) rate.push('« Ôter de la liste », remise : ' + JSON.stringify(x4));
    await touches(page, 'Control+z'); await touches(page, 'Control+z');
    if (!(await meme(page, await etat(page), depart.etat))) rate.push('« Ôter de la liste », tout défait : l’état des équipes n’est pas celui du départ');
    if (await resultat(page) !== depart.resultat) rate.push('« Ôter de la liste », tout défait : le résultat du jour n’est pas celui du départ');
  }
  return rate;
}

/** 2. Comme avant : une commande du programme non déclarée ; une commande seulement déclarée. */
async function commeAvant(page, liste) {
  const rate = [], u = liste ? 'avec la liste' : 'sans liste', depart = await etat(page);
  await gesteDeLaFiche(page, DU_PROGRAMME, 'retirer-programme');
  const p = await lire(page, DU_PROGRAMME);
  if (!(p.exclue && p.retiree && p.remettre && !p.ligne && !p.declaree && !p.preparee)) rate.push(u + ', ' + DU_PROGRAMME + ' : ' + JSON.stringify(p));
  await touches(page, 'Control+z');
  await gesteDeLaFiche(page, SEULE, 'retirer-programme');
  const s = await lire(page, SEULE);
  if (!(!s.declaree && !s.exclue && !s.retiree && !s.calculee && !s.ligne && !s.preparee)) rate.push(u + ', ' + SEULE + ' : ' + JSON.stringify(s));
  await touches(page, 'Control+z');
  if (!(await meme(page, await etat(page), depart))) rate.push(u + ', comme avant : défaits, l’état du départ');
  return rate;
}

/** 3. Sans liste, « Chemins » : « Retirer une commande du programme » suit la même règle. */
async function chemins(page) {
  const rate = [], depart = await etat(page);
  await nav.aller(page, 'mu-flux'); await attendre(page, 300); await nav.sectionChemin(page, 'retirees'); await attendre(page, 250);
  await page.locator('#mu-flux [data-ch-exclure]').selectOption(DECLAREE); await attendre(page, 500);
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  const x = await lire(page, DECLAREE);
  if (!(x.declaree && x.exclue && x.retiree && x.remettre && !x.ligne && !x.calculee)) rate.push('« Chemins » : ' + JSON.stringify(x));
  await touches(page, 'Control+z');
  if (!(await meme(page, await etat(page), depart))) rate.push('« Chemins », défait : l’état du départ');
  return rate;
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const rate = [];
  try {
    for (const liste of [false, true]) {
      const site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(liste), csv: programme(), pageId: 'at-repas' });
      try {
        await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.commandes);
        assert.equal(await page.evaluate(() => Array.isArray(Sim.ateliers.state.compagnies)), liste, liste ? 'avec la liste' : 'sans liste');
        rate.push(...await declaree(page, liste), ...await commeAvant(page, liste), ...(liste ? [] : await chemins(page)));
      } finally { await site.effacer(); }
    }
    if (rate.length) console.log('ÉCHECS (' + rate.length + ')\n- ' + rate.join('\n- '));
    assert.deepEqual(rate, [], '« Retirer du programme » exclut une commande du programme déclarée à la main, et la remise la ramène');
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('retirer-declaree-browser : ok (sans liste, avec la liste : retirée les trois jours, dans les retirées, déclaration gardée ; remise ; ↶, ↷, Ctrl+Z ; comme avant ; « Chemins » ; « Ôter de la liste »)');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e.message.split('\n')[0] + (process.env.PILE ? '\n' + e.stack : '')); process.exit(1); });
