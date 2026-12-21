/* Évolution 52 (b), PROMPT 61 — le délai d'une compagnie, dans la page.
 *
 * Sur l'unité fictive (tests/plan-rejoue-fictif.cjs), son handling passé en 24 h/24 : il charge NORD et SUD ; EST n'est
 * pas chargée. À 1 366 × 768 :
 *   3. le panneau d'EST, dans « Commandes », prend « Repas prêts combien de minutes avant le départ ? » : vide, il montre
 *      « comme les Réglages (45) », repris (règle 14) ; à 0, l'échéance de chaque vol d'EST est son départ ; la
 *      notification dit le geste, en moins de 12 mots ; « Annuler » rend le vide et le délai des Réglages ;
 *   4. les refus : -1, 721 et du texte ; l'ancienne valeur revient, avec « De 0 à 720 minutes, ou vide. » sous le champ ;
 *      rien n'entre dans l'historique ;
 *   la saisie se garde (`ory-ateliers-v1`) et se relit après un rechargement ; « Réglages › Horaires des vols » dit sous
 *   le champ combien de compagnies ont leur propre délai, avec un lien vers « Commandes » (règle 3) ; « Contrôles » n'a
 *   pas de point de plus ; le champ suit le délai des Réglages (« comme les Réglages (300) ») ; Entrée le valide aussi,
 *   en un seul pas.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const net = L.net;
const mots = s => net(s).split(' ').filter(Boolean).length;

/** L'unité fictive, son handling 24 h/24 : il charge NORD et SUD, pas EST. */
function unite() {
  const s = F.sauvegardeFictive(), h = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.type === 'handling');
  Object.assign(h, { handling24h: true, compagnies: ['NORD', 'SUD'] });
  return s;
}

/** Ce que la page garde et calcule : la table, et pour EST l'écart de chaque vol entre son départ et son échéance. */
const lire = page => page.evaluate(() => {
  const r = Sim.ateliers.resultat, garde = JSON.parse(localStorage.getItem('ory-ateliers-v1') || '{}');
  const ecarts = cie => [...new Set(r.classes.filter(c => c.cie === cie && !c.categorie).flatMap(c => c.vols.map(v => v.depart - v.echeance)))];
  return { etat: Sim.ateliers.state.delaisCompagnies || null, garde: garde.delaisCompagnies || null, est: ecarts('EST'), ok: r.ok,
    points: Sim.problemes.liste.filter(p => /^Repas prêts/.test(p.titre || '')).map(p => p.titre) };
});
const champ = page => page.locator('#mu-commandes [data-co-panneau="compagnie"] [data-co-champ="delai"]');
/** Le champ du délai : sa valeur, son texte d'attente, s'il est vide (repris) ; son allure ; le message sous lui. */
const lireChamp = page => champ(page).evaluate(el => {
  const s = getComputedStyle(el), m = el.closest('label').nextElementSibling;
  // Le texte d'attente se lit en entier : sa largeur, dans la police du champ, en italique, tient dans le champ.
  const t = document.createElement('span'); t.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:' + ['italic', s.fontWeight, s.fontSize, s.fontFamily].join(' ');
  t.textContent = el.placeholder; document.body.appendChild(t); const large = t.getBoundingClientRect().width; t.remove();
  return { valeur: el.value, attente: el.placeholder, repris: el.matches(':placeholder-shown'), gras: +s.fontWeight >= 600,
    tient: large <= el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 0.5, label: el.closest('label').textContent.trim(),
    message: m && m.classList.contains('champ-erreur') ? m.textContent : null, invalide: el.getAttribute('aria-invalid') };
});
const ouvrir = async (page, nom) => {
  await nav.aller(page, 'mu-commandes'); await attendre(page, 200);
  // Un clic sur la compagnie déjà ouverte fermerait son panneau.
  if (await page.locator('#mu-commandes [data-co-panneau="compagnie"][data-co-nom="' + nom + '"]').count()) return;
  await page.locator('#mu-commandes [data-co-ouvrir="' + nom + '"]').click(); await attendre(page, 200);
};
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
async function saisir(page, valeur) {
  const c = champ(page);
  await c.click(); await c.fill(String(valeur)); await c.press('Tab'); await attendre(page, 700);
}
const choisirHoraires = async page => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="horaires"]').click(); await attendre(page, 200); };

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  let site = null;
  try {
    site = await F.charger(page, nav, URL_V1, { sauvegarde: unite(), csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'mu-commandes' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);

    /* ==== 3. EST à 0 ==== */
    const avant = await lire(page);
    assert.deepEqual([avant.etat, avant.garde, avant.est, avant.points], [null, null, [45], []], 'aux défauts : EST à départ − 45, aucun point');
    await ouvrir(page, 'EST');
    const vide = await lireChamp(page);
    assert.equal(vide.label, 'Repas prêts combien de minutes avant le départ ?', 'la question du champ');
    assert.deepEqual([vide.valeur, vide.attente, vide.repris, vide.gras, vide.tient], ['', 'comme les Réglages (45)', true, false, true], 'vide : repris, en entier');
    await sansNotifs(page);
    await saisir(page, '0');
    const a0 = await lire(page);
    assert.deepEqual([a0.etat, a0.garde, a0.est, a0.ok], [{ EST: 0 }, { EST: 0 }, [0], true], 'à 0 : chaque échéance d’EST est son départ ; la saisie se garde');
    assert.deepEqual(a0.points, [], '« Contrôles » : pas de point pour le délai d’une compagnie');
    const note = net(await page.locator('#notifs .notif').last().innerText());
    assert.match(note, /^EST : repas prêts 0 min avant le départ\./, 'la notification dit le geste');
    assert.ok(mots(note.replace(/Annuler$/, '')) < 12, 'en moins de 12 mots : ' + note);
    const saisi = await lireChamp(page);
    assert.deepEqual([saisi.valeur, saisi.repris, saisi.gras], ['0', false, true], 'saisi : au fond du saisi, en gras');

    /* ==== 4. les refus ==== */
    for (const faux of ['-1', '721', 'abc']) {
      await saisir(page, faux);
      const apres = await lireChamp(page), l = await lire(page);
      assert.deepEqual([apres.valeur, apres.message, apres.invalide], ['0', 'De 0 à 720 minutes, ou vide.', 'true'], faux + ' : l’ancienne valeur revient, avec le message');
      assert.deepEqual([l.etat, l.est], [{ EST: 0 }, [0]], faux + ' : rien ne change');
    }

    /* ==== « Réglages › Horaires des vols » : combien, et le lien vers « Commandes » ==== */
    await choisirHoraires(page);
    const ligne = page.locator('#rg-modele #delais-compagnies');
    assert.equal(await ligne.isVisible(), true, 'la ligne sous le champ');
    assert.equal(net(await ligne.innerText()), '1 compagnie a son propre délai, réglé dans Commandes.');
    assert.equal(await page.evaluate(() => { const d = document.getElementById('loadDelay').closest('.champ'), p = document.getElementById('delais-compagnies');
      return d.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING ? 'après' : 'avant'; }), 'après', 'sous le champ du délai');
    await ligne.locator('button').click(); await attendre(page, 300);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-commandes', 'le lien mène à « Commandes »');

    /* ==== « Annuler » rend le vide et le délai des Réglages ; les refus n'ont pas fait de pas ==== */
    await page.locator('#btn-annuler').click(); await attendre(page, 700);
    const defait = await lire(page);
    assert.deepEqual([defait.etat, defait.garde, defait.est], [null, null, [45]], '↶ : le vide, et le délai des Réglages');
    await ouvrir(page, 'EST');
    assert.deepEqual(await lireChamp(page).then(c => [c.valeur, c.repris]), ['', true], 'le champ, vide');
    await choisirHoraires(page);
    assert.equal(await page.locator('#rg-modele #delais-compagnies').isVisible(), false, 'aucune compagnie : pas de ligne');

    /* ==== la notification « Annuler », la relecture ==== */
    await ouvrir(page, 'EST'); await sansNotifs(page); await saisir(page, '0');
    await page.locator('#notifs .notif-annuler').last().click(); await attendre(page, 700);
    assert.deepEqual(await lire(page).then(l => [l.etat, l.est]), [null, [45]], '« Annuler » de la notification : le vide');
    await ouvrir(page, 'EST'); await saisir(page, '0');
    await nav.recharger(page);
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    const relu = await lire(page);
    assert.deepEqual([relu.etat, relu.est], [{ EST: 0 }, [0]], 'relu après un rechargement');
    await ouvrir(page, 'EST');
    assert.equal((await lireChamp(page)).valeur, '0', 'le champ, relu');

    /* ==== le champ suit le délai des Réglages ==== */
    await choisirHoraires(page);
    const d = page.locator('#rg-modele #loadDelay');
    await d.click(); await d.fill('300'); await d.press('Tab'); await attendre(page, 700);
    const a300 = await lire(page);
    assert.deepEqual(a300.est, [0], 'EST garde le sien');
    assert.equal(a300.points.length, 1, '« Contrôles » : le seul point du délai des Réglages');
    await ouvrir(page, 'NORD');
    const nord = await lireChamp(page);
    assert.deepEqual([nord.valeur, nord.attente, nord.tient], ['', 'comme les Réglages (300)', true], 'NORD, sans délai : celui des Réglages');

    /* ==== Entrée valide le champ, une seule fois ==== */
    const entree = async v => { const c = champ(page); await c.click(); await c.fill(v); await c.press('Enter'); await attendre(page, 700); };
    await entree('30');
    assert.deepEqual((await lire(page)).etat, { EST: 0, NORD: 30 }, 'Entrée : NORD à 30');
    await entree('721');
    assert.deepEqual([(await lireChamp(page)).valeur, (await lireChamp(page)).message, (await lire(page)).etat], ['30', 'De 0 à 720 minutes, ou vide.', { EST: 0, NORD: 30 }],
      'Entrée sur un refus : l’ancienne valeur revient, avec le message');
    await page.locator('#btn-annuler').click(); await attendre(page, 700);
    assert.deepEqual((await lire(page)).etat, { EST: 0 }, '↶ : un seul pas pour l’Entrée');
    assert.deepEqual(erreurs, [], 'aucune erreur de la page');
    console.log('OK délai d’une compagnie (évolution 52 b) : EST à 0, défait, relu ; refus -1, 721, texte ; la ligne des Réglages ; pas de point de plus');
  } finally {
    if (site) site.effacer();
    await browser.close();
  }
}

principal().catch(e => { console.error(e); process.exit(1); });
