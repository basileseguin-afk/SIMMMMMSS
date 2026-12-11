/* Évolution 38 (PROMPT 45f a) — les horaires des vols entrent dans la sauvegarde.
 *
 * Sur l'unité fictive (tests/lire-charte.cjs : un programme daté fictif de trois jours), à 1 366 × 768, les deux réglages
 * de « Réglages › Horaires des vols » (le décalage de tous les vols, « Repas prêts combien de minutes avant le départ ? ») :
 *   1. aux défauts, rien n'est gardé (aucune entrée « ory-horaires-vols-v1 ») et la journée est celle de la base ;
 *   2. changés : l'écran, l'entrée gardée et le calcul suivent ; l'état de sauvegarde dit « Non sauvegardé » ; défaits
 *      par ↶, ils redeviennent ceux d'avant, et l'état le dit encore ; refaits par ↷, ceux d'après ;
 *   3. après un rechargement : l'écran, le calcul et l'état de sauvegarde suivent les valeurs gardées ;
 *   4. « Contrôles » : un décalage qui n'est pas nul s'y lit, une information (il ne compte pas parmi les points à
 *      corriger), dont le bouton mène à « Réglages › Horaires des vols », le clavier sur le curseur ; la page reste au
 *      budget de la charte ; sans décalage, rien ;
 *   5. « Tout sauvegarder » et « Exporter sans les vols » portent l'entrée ;
 *   6. « Ce que l'outil garde » et la place prise la comptent ; « Remettre l'outil à zéro » le dit et revient aux défauts ;
 *   7. restaurer le fichier de 5 rend les valeurs (écran, calcul, état de sauvegarde) ;
 *   8. restaurer un fichier d'avant (la sauvegarde de l'unité fictive, tests/non-regression.attendu.json, sans l'entrée)
 *      rend les défauts — la question le dit — et la journée de la base ;
 *   9. une entrée abîmée dans le navigateur : les défauts, et une notification ; dans un fichier : la restauration est
 *      refusée en entier.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), os = require('node:os'), crypto = require('node:crypto');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const CLE = 'ory-horaires-vols-v1';
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
/** Le résultat d'une journée de l'unité fictive, le même depuis 40a9df6 (tests/reglages-defaire-browser.cjs). */
const BASE_RESULTAT = '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d';
const net = L.net;

/** Ce que la page montre, garde et calcule des horaires des vols. */
async function lire(page) {
  const l = await page.evaluate(c => {
    const v = id => { const e = document.getElementById(id); return e ? e.value : null; };
    return { decalage: v('shift'), dit: (document.getElementById('shift-val') || {}).textContent || null, delai: v('loadDelay'),
      cfg: [Sim.cfg.shift, Sim.cfg.loadDelay], entree: localStorage.getItem(c), resultat: JSON.stringify(Sim.ateliers.resultat),
      sauvegarde: OrlyEtatSauvegarde.lireEtat().etat };
  }, CLE);
  return { ...l, entree: l.entree === null ? null : JSON.parse(l.entree), resultat: empreinte(JSON.parse(l.resultat)) };
}
const choisirHoraires = async page => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="horaires"]').click(); await attendre(page, 200); };
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
const sauvegarder = page => page.evaluate(() => { OrlyEtatSauvegarde.sauvegarde(); if (OrlyEtatSauvegarde.maj) OrlyEtatSauvegarde.maj(); });

/** Les colonnes de « Contrôles » : le nombre de points de chacune, et les titres de l'information. */
async function controles(page) {
  await nav.aller(page, 'mu-pas'); await attendre(page, 300);
  return page.evaluate(() => {
    const n = id => +(document.querySelector('#mu-pas .ct-niveau.' + id + ' .ct-n') || { textContent: 'NaN' }).textContent;
    const titres = sel => [...document.querySelectorAll('#mu-pas ' + sel + ' .ct-point b')].map(b => b.textContent);
    return { bloquant: n('bloquant'), corriger: n('corriger'), information: n('information'),
      titres: titres('.ct-niveau.information'), autres: titres('.ct-niveau.bloquant').concat(titres('.ct-niveau.corriger')) };
  });
}

/** Restaurer un fichier, en lisant la question : rend son texte. */
async function restaurer(page, fichier) {
  await nav.aller(page, 'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier);
  const q = page.locator('dialog.question[open]'); await q.waitFor({ state: 'visible', timeout: 5000 });
  const texte = net(await q.innerText());
  const recharge = page.waitForEvent('load'); await nav.repondre(page); await recharge; await nav.pret(page);
  await page.waitForFunction(() => Sim.ateliers && Sim.ateliers.resultat); await attendre(page, 500);
  return texte;
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', acceptDownloads: true }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-horaires-'));
  let site = null;
  try {
    site = await L.charger(page, nav, URL_V1, 'fictive', 'j-chiffres');
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);

    /* ==== 1. aux défauts ==== */
    await choisirHoraires(page);
    const defaut = await lire(page);
    assert.deepEqual([defaut.decalage, defaut.dit, defaut.delai, defaut.cfg, defaut.entree], ['0', '0 min', '45', [0, 45], null], 'aux défauts, rien n’est gardé');
    assert.equal(defaut.resultat, BASE_RESULTAT, 'aux défauts, la journée est celle de la base');
    const ctDefaut = await controles(page);
    assert.ok(!ctDefaut.titres.some(t => /décalés/.test(t)), 'sans décalage, aucun point');

    /* ==== 2. changés, défaits, refaits ==== */
    await sauvegarder(page);
    await choisirHoraires(page); await sansNotifs(page);
    const curseur = page.locator('#rg-modele #shift');
    await curseur.focus(); await curseur.press('ArrowRight'); await curseur.press('ArrowRight'); await attendre(page, 450);
    const delai = page.locator('#rg-modele #loadDelay');
    await delai.click(); await delai.fill('50'); await delai.press('Tab'); await attendre(page, 600);
    const change = await lire(page);
    assert.deepEqual([change.decalage, change.dit, change.delai, change.cfg], ['10', '+10 min', '50', [10, 50]], 'l’écran suit');
    assert.deepEqual(change.entree, { schema: 'ory-horaires-vols', version: 1, decalage: 10, delaiChargement: 50 }, 'l’entrée gardée suit');
    assert.notEqual(change.resultat, BASE_RESULTAT, 'le calcul suit');
    assert.equal(change.sauvegarde, 'non-sauvegarde', 'un changement à sauvegarder');
    await page.locator('#btn-annuler').click(); await attendre(page, 500);
    const unPas = await lire(page);
    assert.deepEqual([unPas.delai, unPas.cfg, unPas.entree && unPas.entree.delaiChargement, unPas.sauvegarde], ['45', [10, 45], 45, 'non-sauvegarde'], '↶ défait le délai');
    // Chaque flèche du clavier sur le curseur est un pas (évolution 37) : deux ↶ encore.
    await page.locator('#btn-annuler').click(); await attendre(page, 500);
    await page.locator('#btn-annuler').click(); await attendre(page, 500);
    const defait = await lire(page);
    assert.deepEqual([defait.decalage, defait.delai, defait.cfg, defait.entree], ['0', '45', [0, 45], null], '↶ encore : les défauts, l’entrée part');
    assert.equal(defait.resultat, BASE_RESULTAT, 'défaits, la journée de la base');
    assert.equal(defait.sauvegarde, 'non-sauvegarde', 'défaits, l’état de sauvegarde le dit');
    for (let i = 0; i < 3; i++) { await page.locator('#btn-retablir').click(); await attendre(page, 500); }
    const refait = await lire(page);
    assert.deepEqual([refait.decalage, refait.delai, refait.cfg, refait.entree, refait.resultat], [change.decalage, change.delai, change.cfg, change.entree, change.resultat], '↷ ↷ ↷ : ceux d’après');

    /* ==== 3. après un rechargement ==== */
    await nav.recharger(page); await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok); await attendre(page, 400);
    await choisirHoraires(page);
    const recharge = await lire(page);
    assert.deepEqual([recharge.decalage, recharge.dit, recharge.delai, recharge.cfg, recharge.entree], [change.decalage, change.dit, change.delai, change.cfg, change.entree], 'rechargé : l’écran et l’entrée');
    assert.equal(recharge.resultat, change.resultat, 'rechargé : le calcul suit les valeurs gardées');
    assert.equal(recharge.sauvegarde, 'non-sauvegarde', 'rechargé : l’état de sauvegarde aussi');

    /* ==== 4. « Contrôles » ==== */
    const ct = await controles(page);
    assert.ok(ct.titres.includes('Les vols sont décalés de +10 min.'), 'le point se lit : ' + JSON.stringify(ct.titres));
    // Une information, en tête de sa colonne ; ni bloquante, ni à corriger (le calcul décalé peut, lui, changer les autres points).
    assert.equal(ct.titres[0], 'Les vols sont décalés de +10 min.', 'en tête de l’information');
    assert.deepEqual(ct.autres.filter(t => /décalés/.test(t)), [], 'ni bloquant, ni à corriger');
    const m = await L.mesurer(page, 'mu-pas');
    assert.deepEqual(m.ecart, {}, L.dire('mu-pas', m));
    // Évolution 43 (b) 9 : « Repas prêts … avant le départ » réglé à autre chose que 45 min est un point d'information, lui aussi,
    // avec les mots du champ ; son bouton mène au champ.
    assert.equal(ct.titres[1], 'Repas prêts 50 min avant le départ, au lieu de 45.', 'le délai, après le décalage : ' + JSON.stringify(ct.titres));
    const b = page.locator('#mu-pas .ct-niveau.information .ct-point', { hasText: 'décalés' }).locator('button[data-ct-page="rg-simulation"]');
    assert.equal(net(await b.innerText()), 'Voir dans Réglages › Horaires des vols →');
    assert.equal(await b.evaluate(e => e.classList.contains('btn-play')), false, 'pas un bouton plein');
    await b.click(); await attendre(page, 400);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), 'rg-simulation', 'le bouton mène à « Réglages »');
    assert.equal(await page.locator('#view-reglages [data-rs-choisir="horaires"]').getAttribute('aria-current'), 'true', 'sur « Horaires des vols »');
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'shift', 'le clavier sur le curseur');
    assert.ok(await page.locator('#rg-modele #shift').isVisible());
    await controles(page);
    const bd = page.locator('#mu-pas .ct-niveau.information .ct-point', { hasText: 'Repas prêts' }).locator('button[data-ct-page="rg-simulation"]');
    assert.equal(net(await bd.innerText()), 'Voir dans Réglages › Horaires des vols →');
    await bd.click(); await attendre(page, 400);
    assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.activeElement && document.activeElement.id]), ['rg-simulation', 'loadDelay'], 'le clavier sur « Repas prêts … avant le départ »');

    /* ==== 5. les deux fichiers portent l'entrée ==== */
    await nav.aller(page, 'u-sauvegarde');
    const telecharger = async id => { const [t] = await Promise.all([page.waitForEvent('download'), page.locator(id).click()]);
      const f = path.join(dossier, id.slice(1) + '.json'); await t.saveAs(f); await attendre(page, 300); return { f, s: JSON.parse(fs.readFileSync(f, 'utf8')) }; };
    const tout = await telecharger('#sauvegarde-export');
    assert.deepEqual(tout.s.contenu[CLE], change.entree, '« Tout sauvegarder » porte les horaires');
    assert.ok(tout.s.contenu['ory-vols-v1'], 'avec les vols');
    assert.equal((await lire(page)).sauvegarde, 'sauvegarde', 'sauvegardé');
    const site_ = await telecharger('#sauvegarde-export-site');
    assert.deepEqual(site_.s.contenu[CLE], change.entree, '« Exporter sans les vols » porte les horaires');
    assert.equal(site_.s.contenu['ory-vols-v1'], undefined, 'sans les vols');

    /* ==== 6. ce que l'outil garde, la place prise, la remise à zéro ==== */
    await page.evaluate(() => OrlyEtatSauvegarde.maj && OrlyEtatSauvegarde.maj());
    await nav.aller(page, 'u-sauvegarde'); await attendre(page, 200);
    assert.match(net(await page.locator('#sauvegarde-garde').innerText()), /^Ce que l’outil garde dans ce navigateur : l’unité, les horaires des vols et les vols chargés\.$/);
    assert.ok(await page.evaluate(c => OrlyMoisAppris.place(localStorage).entrees.some(e => e.cle === c), CLE), 'la place prise compte l’entrée');
    await page.locator('#sauvegarde-zero').click();
    const Q = 'dialog#question-remise';
    await page.locator(Q + '[open]').waitFor();
    assert.match(net(await page.locator(Q + ' #remise-efface').innerText()), /^Tout ce que ce navigateur garde sera effacé : l’unité, les horaires des vols et les vols chargés\./);
    let r = page.waitForEvent('load'); await page.locator(Q + ' [value=effacer]').click(); await r; await nav.pret(page); await attendre(page, 300);
    await choisirHoraires(page);
    const zero = await lire(page);
    assert.deepEqual([zero.entree, zero.cfg], [null, [0, 45]], 'remis à zéro : les défauts');
    assert.deepEqual(await page.evaluate(() => [document.getElementById('shift').value, document.getElementById('loadDelay').value]), ['0', '45']);

    /* ==== 7. restaurer le fichier de 5 ==== */
    await restaurer(page, tout.f);
    await choisirHoraires(page);
    const restaure = await lire(page);
    assert.deepEqual([restaure.decalage, restaure.dit, restaure.delai, restaure.cfg, restaure.entree], [change.decalage, change.dit, change.delai, change.cfg, change.entree], 'restauré : l’écran et l’entrée');
    assert.equal(restaure.resultat, change.resultat, 'restauré : le calcul');
    assert.equal(restaure.sauvegarde, 'sauvegarde', 'restauré : rien à sauvegarder');
    assert.ok((await controles(page)).titres.includes('Les vols sont décalés de +10 min.'), 'restauré : « Contrôles » le dit');

    /* ==== 8. un fichier d'avant ==== */
    const ancien = path.join(dossier, 'unite-fictive.json');
    fs.writeFileSync(ancien, JSON.stringify(F.sauvegardeFictive()));
    assert.equal(F.sauvegardeFictive().contenu[CLE], undefined, 'le fichier d’avant n’a pas d’horaires');
    const question = await restaurer(page, ancien);
    assert.match(question, /Elle n’a pas d’horaires des vols : les vols reprennent leur heure, repas prêts 45 min avant le départ\./, 'la question le dit : ' + question);
    await F.importerVols(page, nav, (nom, texte) => { const f = path.join(dossier, nom); fs.writeFileSync(f, texte); return f; }, 'vols-fictifs.csv', F.volsDatesCsv(3, '2031-03-03'));
    await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok); await attendre(page, 500);
    await choisirHoraires(page);
    const avant = await lire(page);
    assert.deepEqual([avant.decalage, avant.delai, avant.cfg, avant.entree], ['0', '45', [0, 45], null], 'un fichier d’avant : les défauts');
    assert.equal(avant.resultat, BASE_RESULTAT, 'un fichier d’avant : la journée de la base');
    assert.ok(!(await controles(page)).titres.some(t => /décalés/.test(t)), 'un fichier d’avant : aucun point');

    /* ==== 9. une entrée abîmée ==== */
    await page.evaluate(c => localStorage.setItem(c, '{"schema":"ory-horaires-vols","version":1,"decalage":7,"delaiChargement":45}'), CLE);
    await sansNotifs(page); await nav.recharger(page); await attendre(page, 500);
    assert.deepEqual(await page.evaluate(c => [localStorage.getItem(c), Sim.cfg.shift, Sim.cfg.loadDelay], CLE), [null, 0, 45], 'abîmée : les défauts, l’entrée part');
    assert.match(net(await page.locator('#notifs').innerText()), /Horaires des vols illisibles : les défauts reviennent/, 'une notification le dit');
    const casse = JSON.parse(JSON.stringify(tout.s)); casse.contenu[CLE].decalage = 90;
    const fCasse = path.join(dossier, 'casse.json'); fs.writeFileSync(fCasse, JSON.stringify(casse));
    await nav.aller(page, 'u-sauvegarde');
    const garde = await page.evaluate(() => localStorage.getItem('ory-ateliers-v1'));
    await page.locator('#sauvegarde-import').setInputFiles(fCasse);
    await page.waitForFunction(() => document.getElementById('sauvegarde-etat').classList.contains('error'));
    assert.match(net(await page.locator('#sauvegarde-etat').textContent()), /Restauration refusée : horaires des vols : le décalage doit aller de −60 min à \+60 min, par pas de 5 min\. Rien n’a été remplacé\./);
    assert.equal(await page.evaluate(() => localStorage.getItem('ory-ateliers-v1')), garde, 'rien n’est remplacé');

    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('horaires-vols-browser : ok (défauts, changés, défaits, rechargés, « Contrôles », deux fichiers, remise à zéro, restaurés, fichier d’avant, entrée abîmée)');
  } finally {
    if (site) await site.effacer();
    fs.rmSync(dossier, { recursive: true, force: true });
    await browser.close();
  }
}
principal().catch(e => { console.error(e); process.exit(1); });
