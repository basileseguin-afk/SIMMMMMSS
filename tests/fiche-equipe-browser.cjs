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
 * Évolution 49 (b) — la présence au contrat ne se montre que si la sauvegarde lui donne une valeur :
 *   5. Sans valeur : ni le champ d'une équipe, ni celui de l'encadrement. Une sauvegarde fictive en donne une à « Cuisine
 *      froide nuit » et à l'encadrement de la cuisine, une présence à celui du montage : les champs se montrent, avec
 *      « revenir aux Réglages » ; le résultat de la journée et la période (trois jours) sont ceux de la base, à l'octet.
 *   6. L'encadrement sans présence propre : « Leur présence : comme les équipes · 8 h · changer » ; « changer » montre
 *      le champ, à la présence des Réglages, sans rien changer. « revenir aux Réglages » efface (les clés d'avant) ;
 *      « Annuler » remet.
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
/** (b) La sauvegarde aux présences au contrat, trois jours datés : la période de la base (32c070f, outil hors dépôt
 *  prompt-58/outils/octet-58.cjs, unité « contrats ») ; sa journée est celle de l'unité fictive. */
const BASE_PERIODE_CONTRATS = '828e86170928c73152fa03a67e0ed14f09ae41a695ac1dac9f6ae9ce9f728b08';

/** L'unité fictive ; son « Armement » a choisi l'ordre souple. */
function unite() {
  const s = F.sauvegardeFictive();
  s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'ar').ordreSouple = true;
  return { sauvegarde: s, csv: F.volsCsv() };
}

/** (b) L'unité fictive, une présence au contrat sur une équipe et sur l'encadrement de deux services ; trois jours datés. */
function avecContrats() {
  const s = F.sauvegardeFictive(), at = s.contenu['ory-ateliers-v1'];
  at.ateliers.find(a => a.id === 'cu1').presenceContrat = 420;
  at.encadrement = { cuisine: { personnes: 2, presenceContrat: 450 }, prepa: { personnes: 1, presence: 600 } };
  return { sauvegarde: s, csv: F.volsDatesCsv(3, '2031-03-03') };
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

/** Dans la page : l'encadrement de la fiche affichée (« Réglages avancés »). */
function lireEncadrement() {
  const f = document.querySelector('#mu-services .se-fiche'), vu = e => !!e && e.getClientRects().length > 0;
  const ligne = f.querySelector('.se-encadrement-ligne');
  const p = f.querySelector('[data-mu-encadrement-presence]'), c = f.querySelector('[data-mu-encadrement-contrat]');
  return { ligne: vu(ligne) ? ligne.textContent.replace(/\s+/g, ' ').trim() : '', presence: vu(p) ? p.value : null,
    indication: p ? p.placeholder : null, contrat: vu(c) ? c.value : null,
    revenir: [...f.querySelectorAll('[data-se-revenir]')].filter(vu).map(a => a.dataset.seRevenir) };
}
const avance = async (page, service) => { await nav.service(page, service); await nav.section(page, 'avance'); await attendre(page, 150); };

/** 5. Sans valeur, rien ; avec une valeur dans la sauvegarde, les champs ; le résultat de la base. */
async function sansContrat(page) {
  await nav.equipe(page, 'cu1');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="presence-contrat"]`).count(), 0, 'sans valeur, pas de « Présence au contrat »');
  // Un encadrement sans présence ni contrat : la ligne, et pas de contrat.
  await page.evaluate(() => Sim.ateliers.regleEncadrement('cuisine', 2)); await attendre(page);
  await avance(page, 'cuisine');
  const e = await page.evaluate(lireEncadrement);
  assert.equal(e.contrat, null, 'ni celle de l’encadrement');
  assert.equal(e.presence, null);
  assert.match(e.ligne, /^Leur présence : comme les équipes · \d+ h( \d\d)? · changer$/);
  await page.locator('#btn-annuler').click(); await attendre(page, 300);
}
async function contrats(page) {
  await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
  assert.equal(await resultat(page), BASE_JOUR, '(b) le résultat de la journée est celui de la base');
  await nav.equipe(page, 'cu1');
  let v = await page.evaluate(() => { const c = document.querySelector('#mu-services .se-fiche [data-at-champ="presence-contrat"]');
    return { valeur: c && c.getClientRects().length ? c.value : null, revenir: !!(c && c.closest('.se-exception') && c.closest('.se-exception').querySelector('[data-se-revenir="contrat"]')) }; });
  assert.deepEqual(v, { valeur: '07:00', revenir: true }, '« Présence au contrat » se montre, avec « revenir aux Réglages »');
  await nav.equipe(page, 'cu2');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="presence-contrat"]`).count(), 0, 'l’autre équipe n’en a pas');
  await avance(page, 'cuisine');
  let e = await page.evaluate(lireEncadrement);
  assert.equal(e.contrat, '07:30', 'le contrat de l’encadrement se montre');
  assert.equal(e.presence, null, 'sa présence suit les Réglages : une ligne');
  const general = (e.ligne.match(/· (\d+ h(?: \d\d)?) ·/) || [])[1];
  assert.ok(general, e.ligne);
  assert.deepEqual(e.revenir, ['enc-contrat']);
  await avance(page, 'prepa');
  e = await page.evaluate(lireEncadrement);
  assert.deepEqual([e.presence, e.contrat, e.ligne, e.revenir], ['10:00', null, '', ['enc-presence']], 'la présence propre du montage, sans contrat');
  // La période : celle de la base.
  await nav.aller(page, 'j-periode');
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(() => Sim.periode.etat() === 'a-jour', null, { timeout: 120000 });
  assert.equal(empreinte(JSON.parse(await page.evaluate(() => JSON.stringify(Sim.periode.resultat)))), BASE_PERIODE_CONTRATS, 'la période est celle de la base');
  return general;
}

/** 6. « changer », « revenir aux Réglages », « Annuler ». */
async function encadrementAuxReglages(page, general) {
  await avance(page, 'cuisine');
  const avant = await etatDe(page);
  await page.locator(`${FICHE} [data-se-exception="enc-presence"]`).click(); await attendre(page);
  let e = await page.evaluate(lireEncadrement);
  const [h, m] = general.replace(' h', '').split(' ').concat('00');
  assert.deepEqual([e.presence, e.indication, e.ligne], ['', h.padStart(2, '0') + ':' + m, ''], '« changer » montre le champ, à la présence des Réglages');
  assert.equal(await page.evaluate(() => document.activeElement && 'muEncadrementPresence' in document.activeElement.dataset), true, 'le clavier va sur le champ');
  assert.deepEqual(await etatDe(page), avant, 'rien ne change');
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-revenir="enc-contrat"]`).click(); await attendre(page, 300);
  assert.equal(await page.evaluate(() => JSON.stringify(Sim.ateliers.state.encadrement.cuisine)), '2', 'le contrat de l’encadrement est effacé : la forme d’avant');
  e = await page.evaluate(lireEncadrement);
  assert.equal(e.contrat, null, 'son champ repart');
  const nom = await page.evaluate(() => Sim.unite.nom('cuisine'));
  assert.deepEqual(await derniereNotif(page), { texte: nom + ' : présence au contrat de l’encadrement effacée.', annuler: true });
  await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 400);
  assert.deepEqual(await page.evaluate(() => Sim.ateliers.state.encadrement.cuisine), { personnes: 2, presenceContrat: 450 }, '« Annuler » le remet');
  await avance(page, 'prepa');
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-revenir="enc-presence"]`).click(); await attendre(page, 300);
  assert.equal(await page.evaluate(() => JSON.stringify(Sim.ateliers.state.encadrement.prepa)), '1', 'sa présence revient aux Réglages');
  e = await page.evaluate(lireEncadrement);
  assert.match(e.ligne, /^Leur présence : comme les équipes · /);
  assert.deepEqual(await derniereNotif(page), { texte: (await page.evaluate(() => Sim.unite.nom('prepa'))) + ' : présence de l’encadrement des Réglages.', annuler: true });
  await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 400);
  assert.deepEqual(await page.evaluate(() => Sim.ateliers.state.encadrement.prepa), { personnes: 1, presence: 600 });
  // L'équipe : « revenir aux Réglages » efface sa présence au contrat.
  await nav.equipe(page, 'cu1');
  await sansNotifs(page);
  await page.locator(`${FICHE} [data-se-revenir="contrat"]`).click(); await attendre(page, 300);
  assert.ok(!('presenceContrat' in (await equipeDe(page, 'cu1'))), 'la clé part');
  assert.equal(await page.locator(`${FICHE} [data-at-champ="presence-contrat"]`).count(), 0, 'son champ aussi');
  assert.deepEqual(await derniereNotif(page), { texte: '« Cuisine froide nuit » : sa présence au contrat est effacée.', annuler: true });
  await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 400);
  assert.equal((await equipeDe(page, 'cu1')).presenceContrat, 420, '« Annuler » la remet');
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
    await sansContrat(page);
    assert.equal(await resultat(page), BASE_JOUR, 'après « revenir aux Réglages » puis « Annuler » : le résultat de la base');
    site.effacer();
    site = await F.charger(page, nav, URL_V1, { ...unite(), pageId: 'j-chiffres' });
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    await pausesEtOrdre(page);
    site.effacer();
    await page.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
    site = await F.charger(page, nav, URL_V1, { ...avecContrats(), pageId: 'j-chiffres' });
    const general = await contrats(page);
    await encadrementAuxReglages(page, general);
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('fiche-equipe-browser : OK');
  } finally {
    if (site) try { site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
