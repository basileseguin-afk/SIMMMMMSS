/* Évolution 41 (PROMPT 45g b) — « Mettre en place le handling » se défait en entier.
 *
 * Le geste de la carte du handling (« Détails › Vols ») est un seul pas : « Annuler » de sa notification, ↶ et Ctrl+Z
 * défont tout, le service créé compris ; ↷ (et Ctrl+Maj+Z) refait tout. Sur une unité qui avait déjà son service de
 * handling, rien ne change : le plan n'est pas touché, la notification dit ce qu'elle disait. Règle 23 de la charte : la
 * notification dit que le service a été créé, quand il l'a été, en moins de 12 mots.
 *
 * Sur l'unité fictive, à 1 366 × 768, ses vols fictifs :
 *   1. sans service de handling (son équipe de handling retirée, son service hors des chemins, aucun service au nom de
 *      handling ou de chargement) : le geste crée le service, l'équipe, et les ajoute aux deux chemins ; ↶ : ni service,
 *      ni équipe, les chemins d'avant, le plan d'avant, le résultat du jour d'avant, la carte « Mettre en place le
 *      handling » ; ↷ : tout revient ; Ctrl+Z, Ctrl+Maj+Z, Ctrl+Z, de même ; puis le geste encore et « Annuler » de sa
 *      notification : tout défait ; ↷ : tout revient ;
 *   2. avec un service de handling (un service au nom de chargement, sans équipe) : le plan n'est pas touché, la
 *      notification d'avant ; ↶ : l'état du départ, en un pas.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 500) => page.waitForTimeout(ms);
const MOTS_AU_PLUS = 11;

/** L'unité fictive sans équipe de handling, son service « QUAIS » hors des chemins ; `nomQuais` : le renommer. */
function unite(nomQuais) {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  st.ateliers = st.ateliers.filter(a => a.type !== 'handling');
  for (const p of st.parcours) { p.noeuds = p.noeuds.filter(n => n !== 'quais'); p.liens = p.liens.filter(l => l.de !== 'quais' && l.vers !== 'quais'); }
  if (nomQuais) s.contenu['orly-plan-v3'].zones.find(z => z.id === 'quais').nom = nomQuais;
  return s;
}

/** Où en est l'unité : le plan, les services, les équipes et chemins, la carte du handling, le résultat du jour. */
const lire = page => page.evaluate(() => {
  const at = Sim.ateliers, st = at.state, b = document.querySelector('#vols-handling [data-vh-action="brancher"]');
  at.calculer();
  return {
    plan: JSON.stringify(Sim.editor.state), pasDuPlan: Sim.editor.undoStack.length,
    services: at.a.services().map(s => s.id + ':' + s.nom).join('|'),
    equipes: JSON.stringify(st), handling: st.ateliers.filter(a => a.type === 'handling').map(a => a.service),
    chemins: st.parcours.map(p => p.noeuds.join('>')).join(' | '),
    carte: b ? b.textContent.trim() : '', resultat: JSON.stringify(at.calculer())
  };
});
const memesEquipes = (page, a, b) => page.evaluate(([x, y]) => x === y || !OrlyEtatSauvegarde.compte('ory-ateliers-v1', x, y), [a, b]);
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
const notification = page => page.evaluate(() => {
  const n = [...document.querySelectorAll('#notifs .notif:not(.sort)')].pop();
  return n ? { texte: n.querySelector('.notif-texte').textContent.replace(/\s+/g, ' ').trim(), annuler: !!n.querySelector('.notif-annuler') } : null;
});
async function brancher(page) {
  await sansNotifs(page);
  await page.locator('#vols-handling [data-vh-action="brancher"]').click(); await attendre(page, 600);
}
async function touches(page, k) {
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press(k); await attendre(page);
}
async function bouton(page, id) { await page.locator('#' + id).click(); await attendre(page); }

/** L'unité est-elle comme `x` (plan, services, équipes et chemins, carte, résultat) ? Sinon, ce qui diffère. */
async function comme(page, x, quoi, rate) {
  const y = await lire(page), ecarts = [];
  if (y.plan !== x.plan) ecarts.push('le plan');
  if (y.services !== x.services) ecarts.push('les services (' + y.services.split('|').length + ' au lieu de ' + x.services.split('|').length + ')');
  if (!(await memesEquipes(page, y.equipes, x.equipes))) ecarts.push('les équipes');
  if (y.chemins !== x.chemins) ecarts.push('les chemins');
  if (y.carte !== x.carte) ecarts.push('la carte (« ' + y.carte + ' »)');
  if (y.resultat !== x.resultat) ecarts.push('le résultat du jour');
  if (ecarts.length) rate.push(quoi + ' : ' + ecarts.join(', '));
}

/** 1. Sans service de handling : le service est créé ; un seul pas. */
async function sansService(page) {
  const rate = [], depart = await lire(page);
  assert.equal(depart.carte, 'Mettre en place le handling', 'sans handling, la carte propose de le mettre en place');
  assert.ok(!depart.services.split('|').some(s => /handling|chargement/i.test(s.split(':')[1])), 'aucun service au nom de handling au départ');
  await brancher(page);
  const apres = await lire(page), n = await notification(page);
  const cree = apres.services.split('|').find(s => !depart.services.split('|').includes(s)) || '';
  assert.ok(/:Handling$/.test(cree), 'le geste crée le service Handling (' + cree + ')');
  assert.equal(apres.pasDuPlan, depart.pasDuPlan + 1, 'le service créé est un pas du plan');
  assert.deepEqual(apres.handling, [cree.split(':')[0]], 'une équipe de handling, dans le service créé');
  assert.ok(apres.chemins.split(' | ').every(c => c.endsWith('>' + cree.split(':')[0])), 'au bout de chaque chemin');
  if (!n || n.texte !== 'Service et équipe Handling créés, ajoutés à 2 chemins.') rate.push('notification : ' + JSON.stringify(n));
  if (n && n.texte.split(' ').length > MOTS_AU_PLUS) rate.push('notification : plus de ' + MOTS_AU_PLUS + ' mots');
  if (n && !n.annuler) rate.push('notification : sans « Annuler »');

  await bouton(page, 'btn-annuler'); await comme(page, depart, '↶', rate);
  await bouton(page, 'btn-retablir'); await comme(page, apres, '↷', rate);
  await touches(page, 'Control+z'); await comme(page, depart, 'Ctrl+Z', rate);
  await touches(page, 'Control+Shift+z'); await comme(page, apres, 'Ctrl+Maj+Z', rate);
  await touches(page, 'Control+z'); await comme(page, depart, 'Ctrl+Z, encore', rate);

  // « Annuler » de la notification : le même geste, refait, se défait en entier ; ↷ le refait en entier.
  await brancher(page);
  const encore = await lire(page);
  const b = page.locator('#notifs .notif:not(.sort) .notif-annuler');
  if (await b.count()) { await b.last().click(); await attendre(page, 600); await comme(page, depart, '« Annuler » de la notification', rate); }
  else rate.push('le geste refait : sa notification n’a pas « Annuler »');
  await bouton(page, 'btn-retablir'); await comme(page, encore, '↷ après « Annuler »', rate);
  await bouton(page, 'btn-annuler'); await comme(page, depart, '↶ après ↷', rate);
  return rate;
}

/** 2. Avec un service de handling : le plan n'est pas touché ; la notification et le pas, comme avant. */
async function avecService(page) {
  const rate = [], depart = await lire(page);
  assert.equal(depart.carte, 'Mettre en place le handling', 'sans équipe de handling, la carte propose de le mettre en place');
  await brancher(page);
  const apres = await lire(page), n = await notification(page);
  if (apres.plan !== depart.plan || apres.pasDuPlan !== depart.pasDuPlan || apres.services !== depart.services) rate.push('avec son service : le plan a changé');
  if (apres.handling.join() !== 'quais') rate.push('avec son service : l’équipe n’est pas dans son service (' + apres.handling.join() + ')');
  // Évolution 43 (PROMPT 46a d 1) : une phrase juste (avant : « Équipe Handling créée ajouté à 2 chemins. »).
  if (!n || n.texte !== 'Équipe Handling créée, ajoutée à 2 chemins.') rate.push('avec son service, notification : ' + JSON.stringify(n));
  await bouton(page, 'btn-annuler'); await comme(page, depart, 'avec son service, ↶', rate);
  await bouton(page, 'btn-retablir'); await comme(page, apres, 'avec son service, ↷', rate);
  return rate;
}

/** 3. La notification, dans chaque cas que rend `brancherHandling` : une phrase juste, en moins de 12 mots (évolution 43,
 *  PROMPT 46a d 1). */
const PHRASES = [
  [{ converties: 2, chemins: 3 }, '2 anciennes équipes deviennent une équipe Handling, ajoutée à 3 chemins.'],
  [{ converties: 1, chemins: 1 }, '1 ancienne équipe devient une équipe Handling, ajoutée à 1 chemin.'],
  [{ converties: 2, chemins: 0 }, '2 anciennes équipes deviennent une équipe Handling par vol.'],
  [{ serviceCree: true, cree: true, chemins: 2 }, 'Service et équipe Handling créés, ajoutés à 2 chemins.'],
  [{ serviceCree: true, cree: true, chemins: 0 }, 'Service et équipe Handling créés.'],
  [{ cree: true, chemins: 1 }, 'Équipe Handling créée, ajoutée à 1 chemin.'],
  [{ cree: true, chemins: 0 }, 'Équipe Handling créée.'],
  [{ cree: false, chemins: 4 }, 'Handling ajouté à 4 chemins.'],
  [{ cree: false, chemins: 0 }, 'Le handling est déjà sur chaque chemin.']];
async function phrases(page) {
  const rate = [], dites = await page.evaluate(l => l.map(r => Sim.phraseDuHandling(r)), PHRASES.map(x => x[0]));
  PHRASES.forEach(([r, attendue], i) => {
    if (dites[i] !== attendue) rate.push('notification ' + JSON.stringify(r) + ' : « ' + dites[i] + ' »');
    if (dites[i].split(' ').length > MOTS_AU_PLUS) rate.push('notification ' + JSON.stringify(r) + ' : plus de ' + MOTS_AU_PLUS + ' mots');
  });
  return rate;
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const rate = [];
  try {
    for (const [nomQuais, essai] of [[null, sansService], ['QUAIS · CHARGEMENT', avecService]]) {
      const site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(nomQuais), csv: F.volsCsv(), pageId: 'v-departs' });
      try {
        await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.editor);
        await page.waitForSelector('#vols-handling [data-vh-action="brancher"]');
        rate.push(...await essai(page));
        if (essai === sansService) rate.push(...await phrases(page));
      } finally { await site.effacer(); }
    }
    if (rate.length) console.log('ÉCHECS (' + rate.length + ')\n- ' + rate.join('\n- '));
    assert.deepEqual(rate, [], '« Mettre en place le handling » se défait en entier, service créé compris');
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('handling-defaire-browser : ok (service créé : ↶, ↷, Ctrl+Z, Ctrl+Maj+Z, « Annuler » ; notification juste, en moins de 12 mots, dans chaque cas ; avec son service, le plan n’est pas touché)');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e.message.split('\n')[0] + (process.env.PILE ? '\n' + e.stack : '')); process.exit(1); });
