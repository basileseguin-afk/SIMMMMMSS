/* Évolution 49 (d) — « Comment se compte le lavage ? » se règle dans la fiche du service de lavage (onglet « Équipes »),
 * sur une ligne comme « Effectif de ses équipes ». L'unité fictive, à 1 366 × 768 : sa plonge a deux équipes, qui lavent
 * par vol.
 *   1. La ligne dit « par vol » ; choisir « par débit » écrit la même clé (`parVol`, retirée) dans les deux équipes, en un
 *      seul geste : une notification courte, avec « Annuler », qui défait tout.
 *   2. La fiche d'une équipe de plonge n'a plus la liste : « Lavage : par vol · se règle dans la fiche du service → » ; le
 *      lien ouvre la fiche du service, onglet « Équipes », le clavier sur la ligne.
 *   3. Une sauvegarde mélangée (une équipe par vol, l'autre au débit) : la liste dit « les deux : à choisir » ; le point
 *      de « Contrôles » reste le même, son bouton mène à la ligne ; choisir range les deux équipes.
 *   4. Le résultat de la journée de l'unité fictive reste celui de la base (32c070f), à l'octet.
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), crypto = require('node:crypto'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const BASE_JOUR = '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d';
const FICHE = '#mu-services .se-fiche';
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
const parVol = page => page.evaluate(() => Sim.ateliers.state.ateliers.filter(a => a.service === 'plonge' && a.type === 'lavage').map(a => a.parVol === true));
const ligne = page => page.evaluate(() => {
  const s = document.querySelector('#mu-services .se-fiche [data-se-lavage]');
  return s && s.getClientRects().length ? { valeur: s.value, dit: s.options[s.selectedIndex].text, choix: [...s.options].map(o => o.value),
    titre: s.closest('label').firstChild.textContent.trim(), focus: document.activeElement === s } : null;
});
const derniereNotif = page => page.evaluate(() => {
  const l = [...document.querySelectorAll('#notifs .notif')].filter(n => !n.classList.contains('sort'));
  const n = l.filter(x => x.querySelector('.notif-annuler')).pop() || l.pop();
  return n ? { texte: n.querySelector('.notif-texte').textContent.replace(/\s+/g, ' ').trim(), annuler: !!n.querySelector('.notif-annuler') } : null;
});
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));

/** 1. Un choix, toutes les équipes de lavage ; « Annuler » défait tout. */
async function unChoix(page) {
  await nav.service(page, 'plonge'); await nav.section(page, 'equipes');
  let l = await ligne(page);
  assert.deepEqual([l.titre, l.valeur, l.choix], ['Comment se compte le lavage ?', 'vol', ['vol', 'debit']], 'la ligne, dans l’onglet « Équipes »');
  assert.deepEqual(await parVol(page), [true, true]);
  const annuler = await page.evaluate(() => Sim.ateliers.undo.length), nom = await page.evaluate(() => Sim.unite.nom('plonge'));
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-lavage]`).selectOption('debit'); await attendre(page, 400);
  assert.deepEqual(await parVol(page), [false, false], 'les deux équipes lavent au débit');
  assert.ok(await page.evaluate(() => Sim.ateliers.state.ateliers.filter(a => a.type === 'lavage').every(a => !('parVol' in a))), 'la clé d’avant : `parVol` retirée');
  assert.equal(await page.evaluate(() => Sim.ateliers.undo.length), annuler + 1, 'un seul geste');
  assert.deepEqual(await derniereNotif(page), { texte: '« ' + nom + ' » : ses 2 équipes lavent maintenant au débit.', annuler: true });
  l = await ligne(page);
  assert.equal(l.valeur, 'debit');
  await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 400);
  assert.deepEqual(await parVol(page), [true, true], '« Annuler » défait tout');
}

/** 2. La fiche d'une équipe de plonge : une ligne, un lien vers la fiche du service. */
async function ficheEquipe(page) {
  await nav.equipe(page, 'pl1');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="plonge-mode"]`).count(), 0, 'plus de liste dans la fiche de l’équipe');
  const r = page.locator(`${FICHE} .se-lavage-renvoi`);
  assert.equal((await r.innerText()).replace(/\s+/g, ' ').trim(), 'Lavage : par vol · se règle dans la fiche du service →');
  await r.locator('a').click(); await attendre(page, 300);
  assert.equal(await page.locator(FICHE).getAttribute('data-se-vue'), 'service', 'la fiche du service');
  const l = await ligne(page);
  assert.ok(l && l.focus, 'onglet « Équipes », le clavier sur la ligne');
}

/** 3. Une sauvegarde mélangée : « les deux : à choisir » ; « Contrôles » mène à la ligne. */
async function melangee(page) {
  await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok !== undefined);
  assert.deepEqual(await parVol(page), [true, false]);
  await nav.service(page, 'plonge'); await nav.section(page, 'equipes');
  let l = await ligne(page);
  assert.deepEqual([l.valeur, l.dit], ['', 'les deux : à choisir']);
  assert.equal(await page.locator(`${FICHE} [data-se-lavage] option[value=""]`).evaluate(o => o.disabled), true, 'un choix qui ne se reprend pas');
  // « Contrôles » : le même point ; son bouton mène à la ligne.
  await nav.aller(page, 'mu-pas'); await attendre(page);
  const nom = await page.evaluate(() => Sim.unite.nom('plonge'));
  const point = page.locator('#mu-pas .ct-point').filter({ has: page.locator('.ct-corps>b', { hasText: 'lave de deux façons à la fois' }) }).first();
  assert.equal((await point.locator('.ct-corps>b').innerText()).trim(), '« ' + nom + ' » lave de deux façons à la fois.', 'le point d’avant');
  await point.locator('[data-ct-aller]').click(); await attendre(page, 400);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-services');
  l = await ligne(page);
  assert.ok(l && l.focus, 'le bouton mène à la ligne, le clavier dessus');
  await page.locator(`${FICHE} [data-se-lavage]`).selectOption('vol'); await attendre(page, 400);
  assert.deepEqual(await parVol(page), [true, true], 'choisir range les deux équipes');
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('dialog', d => d.accept());
  let site;
  try {
    site = await F.charger(page, nav, URL_V1, { pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    assert.equal(empreinte(JSON.parse(await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat)))), BASE_JOUR, 'le résultat de la base');
    await unChoix(page);
    await ficheEquipe(page);
    assert.equal(empreinte(JSON.parse(await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat)))), BASE_JOUR, 'après « Annuler » : le résultat de la base');
    site.effacer();
    const s = F.sauvegardeFictive();
    delete s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'pl2').parVol;
    site = await F.charger(page, nav, URL_V1, { sauvegarde: s, csv: F.volsCsv(), pageId: 'j-chiffres' });
    await melangee(page);
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('lavage-service-browser : OK');
  } finally {
    if (site) try { site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
