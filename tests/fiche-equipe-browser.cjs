/* Évolution 49 (a) — dans « Services et équipes », la présence, les pauses et l'ordre des lots d'une équipe ne se montrent
 * qu'en exception (fiche-equipe.js). L'unité fictive, à 1 366 × 768 :
 *   1. Une équipe sans exception (« Cuisine froide nuit ») : aucun des trois champs ; la ligne « Différent des Réglages pour
 *      cette équipe : » et ses trois liens soulignés. Un lien montre son champ, à la valeur des Réglages, sans rien changer
 *      (l'état, l'historique, le résultat de la journée à l'octet) ; le clavier va sur le champ ; il reste montré quand la
 *      fiche se redessine, jusqu'à ce qu'on la quitte.
 *   2. Une présence propre (« Montage », 600 min) : son champ, avec « revenir aux Réglages » ; le lien efface la présence de
 *      l'équipe (la clé d'avant) ; la notification courte porte « Annuler », qui la remet, son champ avec.
 *   3. Des pauses coupées (« Prépa ») : leur case, avec « revenir aux Réglages » ; pas de présence à proposer. Un ordre
 *      choisi (« Armement », une sauvegarde fictive) : « Ordre de ses lots », avec « revenir aux Réglages ».
 *   4. Le résultat de la journée reste celui de la base (32c070f), à l'octet.
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), crypto = require('node:crypto'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
/** Le résultat de la journée de l'unité fictive, à la base du PROMPT 58 (32c070f) : celui de 9950d91, inchangé depuis. */
const BASE_JOUR = '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d';
const FICHE = '#mu-services .se-fiche';

/** L'unité fictive ; son « Armement » a choisi l'ordre souple. */
function unite() {
  const s = F.sauvegardeFictive();
  s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'ar').ordreSouple = true;
  return { sauvegarde: s, csv: F.volsCsv() };
}

/** Ce que la fiche affichée montre de (a) : les champs visibles, la ligne, ses liens, les « revenir aux Réglages ». */
function lire() {
  const f = document.querySelector('#mu-services .se-fiche');
  const vu = e => !!e && e.getClientRects().length > 0;
  const champ = c => [...f.querySelectorAll(`[data-at-champ="${c}"]`)].some(e => vu(e) && !e.closest('.se-shifts'));
  const ligne = f.querySelector('.se-exceptions');
  return { presence: champ('presence'), pauses: champ('regime'), ordre: champ('ordreSouple'),
    ligne: ligne ? ligne.textContent.replace(/\s+/g, ' ').trim() : '',
    liens: [...f.querySelectorAll('[data-se-exception]')].map(a => a.dataset.seException),
    soulignes: [...f.querySelectorAll('[data-se-exception], [data-se-revenir]')].every(a => getComputedStyle(a).textDecorationLine.includes('underline')),
    revenir: [...f.querySelectorAll('[data-se-revenir]')].filter(vu).map(a => a.dataset.seRevenir) };
}
const etatDe = page => page.evaluate(() => ({ etat: JSON.stringify(Sim.ateliers.state), annuler: Sim.ateliers.undo.length, version: Sim.ateliers.version }));
const resultat = async page => empreinte(JSON.parse(await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat))));
const derniereNotif = page => page.evaluate(() => {
  const l = [...document.querySelectorAll('#notifs .notif')].filter(n => !n.classList.contains('sort'));
  const n = l.filter(x => x.querySelector('.notif-annuler')).pop() || l.pop();
  return n ? { texte: n.querySelector('.notif-texte').textContent.replace(/\s+/g, ' ').trim(), annuler: !!n.querySelector('.notif-annuler') } : null;
});
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
const attendre = (page, ms = 200) => page.waitForTimeout(ms);
const equipeDe = (page, id) => page.evaluate(i => JSON.parse(JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === i))), id);

/** 1. Une équipe sans exception ; un lien montre son champ sans rien changer. */
async function sansException(page) {
  await nav.equipe(page, 'cu1');
  let v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.pauses, v.ordre], [false, false, false], 'aucun des trois champs');
  assert.equal(v.ligne, 'Différent des Réglages pour cette équipe : + sa présence · + ses pauses · + l’ordre de ses lots');
  assert.deepEqual(v.liens, ['presence', 'pauses', 'ordre']);
  assert.ok(v.soulignes, 'les liens sont soulignés (règle 13)');
  assert.deepEqual(v.revenir, [], 'rien à effacer');
  const avant = await etatDe(page), r0 = await resultat(page);
  await page.locator(`${FICHE} [data-se-exception="presence"]`).click(); await attendre(page);
  v = await page.evaluate(lire);
  assert.equal(v.presence, true, '« + sa présence » montre le champ');
  assert.deepEqual(v.liens, ['pauses', 'ordre'], 'la ligne ne nomme plus que les autres');
  assert.deepEqual(v.revenir, [], 'le champ est à la valeur des Réglages : rien à effacer');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.atChamp), 'presence', 'le clavier va sur le champ');
  const p = await page.locator(`${FICHE} [data-at-champ="presence"]`).evaluate(e => ({ v: e.value, ph: e.placeholder,
    note: e.closest('.se-exception').querySelector('.mini-note').textContent.replace(/\s+/g, ' ').trim() }));
  assert.equal(p.v, '', 'vide : la présence des Réglages');
  assert.match(p.ph, /^\d+$/, 'en indication');
  assert.ok(p.note.startsWith('réglage général · ' + p.ph + ' min'), p.note);
  assert.deepEqual(await etatDe(page), avant, 'rien ne change : ni l’état, ni l’historique');
  assert.equal(await resultat(page), r0, 'ni le résultat');
  // Les deux autres, puis la fiche redessinée (un autre lien) : le champ ouvert reste là.
  await page.locator(`${FICHE} [data-se-exception="ordre"]`).click(); await attendre(page);
  await page.locator(`${FICHE} [data-se-exception="pauses"]`).click(); await attendre(page);
  v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.pauses, v.ordre, v.ligne], [true, true, true, ''], 'tout est montré : plus de ligne');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="ordreSouple"]`).evaluate(e => e.value), '', '« le réglage général »');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="regime"]`).evaluate(e => e.checked), true, 'les pauses des Réglages');
  assert.deepEqual(await etatDe(page), avant, 'trois liens, rien de changé');
  // Quitter la fiche finit la visite : au retour, les champs sont repartis.
  await page.locator(`${FICHE} [data-se-retour]`).click(); await attendre(page);
  await nav.equipe(page, 'cu1');
  v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.pauses, v.ordre], [false, false, false], 'une autre visite : les champs ne se montrent plus');
}

/** 2. Une présence propre : « revenir aux Réglages » l'efface ; « Annuler » la remet. */
async function presencePropre(page) {
  await nav.equipe(page, 'mo');
  let v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.pauses, v.ordre], [true, false, false], 'sa présence, seule');
  assert.deepEqual(v.liens, ['pauses', 'ordre']);
  assert.deepEqual(v.revenir, ['presence']);
  assert.equal(await page.locator(`${FICHE} [data-at-champ="presence"]`).inputValue(), '600');
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-revenir="presence"]`).click(); await attendre(page, 300);
  assert.deepEqual((await equipeDe(page, 'mo')).regime, { actif: true }, 'la présence de l’équipe est effacée');
  v = await page.evaluate(lire);
  assert.equal(v.presence, false, 'le champ repart');
  assert.deepEqual(v.liens, ['presence', 'pauses', 'ordre']);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.seException), 'presence', 'le clavier va sur « + sa présence »');
  const n = await derniereNotif(page);
  assert.deepEqual(n, { texte: '« Montage » : sa présence revient aux Réglages.', annuler: true }, 'une notification, avec « Annuler »');
  await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 400);
  assert.deepEqual((await equipeDe(page, 'mo')).regime, { actif: true, presence: 600 }, '« Annuler » la remet');
  v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.revenir], [true, ['presence']], 'son champ revient');
}

/** 3. Des pauses coupées ; un ordre choisi. */
async function pausesEtOrdre(page) {
  await nav.equipe(page, 'pr');
  let v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.pauses, v.ordre], [false, true, false], 'la case des pauses, décochée');
  assert.deepEqual(v.liens, ['ordre'], 'sans pauses, la présence ne joue pas : elle n’est pas proposée');
  assert.deepEqual(v.revenir, ['pauses']);
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-revenir="pauses"]`).click(); await attendre(page, 300);
  assert.equal((await equipeDe(page, 'pr')).regime.actif, true, 'ses pauses reviennent aux Réglages');
  assert.deepEqual(await derniereNotif(page), { texte: '« Prépa » : ses pauses reviennent aux Réglages.', annuler: true });
  await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 400);
  assert.equal((await equipeDe(page, 'pr')).regime.actif, false, '« Annuler » les recoupe');
  await nav.equipe(page, 'ar');
  v = await page.evaluate(lire);
  assert.deepEqual([v.presence, v.pauses, v.ordre, v.revenir], [false, false, true, ['ordre']], 'l’ordre choisi, avec « revenir aux Réglages »');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="ordreSouple"]`).inputValue(), 'souple');
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-revenir="ordre"]`).click(); await attendre(page, 300);
  assert.ok(!('ordreSouple' in (await equipeDe(page, 'ar'))), 'la clé part, comme « le réglage général »');
  assert.deepEqual(await derniereNotif(page), { texte: '« Armement » : l’ordre de ses lots revient aux Réglages.', annuler: true });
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
    assert.equal(await resultat(page), BASE_JOUR, 'le résultat de la journée est celui de la base');
    await sansException(page);
    await presencePropre(page);
    assert.equal(await resultat(page), BASE_JOUR, 'après « revenir aux Réglages » puis « Annuler » : le résultat de la base');
    site.effacer();
    site = await F.charger(page, nav, URL_V1, { ...unite(), pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    await pausesEtOrdre(page);
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('fiche-equipe-browser : OK');
  } finally {
    if (site) try { site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
