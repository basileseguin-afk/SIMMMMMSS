/* Évolution 50 (PROMPT 59) — la fiche d'une équipe de handling, dans « Services et équipes » (version 1), sur la grande
 * unité fictive (tests/grande-unite-fictive.cjs), à 1 366 × 768.
 *   (a) 1. Un handling 24 h/24 a ses trois onglets, « Chargement », « Temps par compagnie », « Réglages avancés », dans
 *          cet ordre ; chaque champ est dans le sien, dans l'ordre de la maquette. L'onglet choisi vaut pour la visite :
 *          un réglage qui redessine la fiche le garde ; quitter la page et revenir rouvre le premier.
 *       2. Un handling dans l'ordre des départs n'a pas d'onglet vide : chaque onglet montré porte un champ ou un bouton ;
 *          pas de tournées.
 *       3. « Comment il charge » écrit `handling24h` (« 24 h/24, en tournées ») ou l'efface (« dans l'ordre des départs ») ;
 *          la notification le dit ; « Annuler » le défait, Ctrl+Z aussi.
 *   (b) 5. En 24 h/24, « Camions et chauffeurs » dit « Durée d'une vacation : 7 h 30, comme les Réglages · changer » et
 *          « Avec les pauses des Réglages · changer » ; « changer » montre le champ « Durée d'une vacation », en HH:MM,
 *          sans rien changer ; 08:00 écrit `regime.presence` = 480 ; « revenir aux Réglages » l'efface. Sans pauses, la
 *          ligne dit la durée des Réglages, sans lien. Dans l'ordre des départs, « Présence » garde son nom, dans
 *          « Réglages avancés ». Derrière le « ? », ce que fait une équipe sans pauses, en une phrase.
 *       4. Un point de « Contrôles » (« « Quais » n'a pas de durée pour certaines compagnies ») ouvre l'onglet de la grille,
 *          le champ a le clavier ; par le même chemin (`viser`), la présence de l'équipe, dans « Réglages avancés » :
 *          l'onglet s'ouvre, le champ (qui suit les Réglages) se montre et a le clavier.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs'), G = require('./grande-unite-fictive.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const FICHE = '#mu-services .se-equipe [data-at="h"]';

/** La grande unité fictive, son handling « Quais » (id `h`) réglé par `regler`. */
function sauvegarde(regler) {
  const s = G.sauvegarde(), h = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.type === 'handling');
  if (regler) regler(h);
  return s;
}
/** En 24 h/24, deux compagnies en VL (dont une « VL à partir de »), deux vols par camion. */
const EN_24H = h => Object.assign(h, { handling24h: true, vl: ['SUD'], vlDes: { EST: '14:00' }, volsParCamion: 2, escale: { '*': 60 }, camionsVL: 2, dureesVL: { SUD: 15 } });

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [];
  const ouvrir = async regler => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    const site = await F.charger(page, nav, URL_V1, { sauvegarde: sauvegarde(regler), csv: G.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    const attendre = (ms = 350) => page.waitForTimeout(ms);
    return { ctx, page, site, attendre,
      equipe: () => page.evaluate(() => JSON.parse(JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === 'h')))),
      /** Les onglets de la fiche : [clé, titre, pressé]. */
      onglets: () => page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-onglet]')].map(b => [b.dataset.fhOnglet, b.textContent.trim(), b.getAttribute('aria-pressed') === 'true']), FICHE),
      /** Les champs d'un onglet, dans l'ordre de la page : leur `data-at-champ` (et `data-cle`), les boutons par leur texte. */
      contenu: k => page.evaluate(([f, k]) => {
        const c = document.querySelector(f + ` [data-fh-corps="${k}"]`); if (!c) return null;
        return [...c.querySelectorAll('[data-at-champ], button, a[href]')].filter(e => !e.closest('table'))
          .map(e => e.dataset.atChamp ? e.dataset.atChamp + (e.dataset.cle ? ':' + e.dataset.cle : '') : (e.dataset.seException ? '+' + e.dataset.seException : e.textContent.trim().replace(/\s+/g, ' ')));
      }, [FICHE, k]),
      cliquerOnglet: async k => { await page.locator(`${FICHE} [data-fh-onglet="${k}"]`).click(); await attendre(150); }
    };
  };

  /* ---- 1. un handling 24 h/24 : trois onglets, chaque champ à sa place --------------------------------------------- */
  {
    const s = await ouvrir(EN_24H), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    assert.deepEqual(await s.onglets(), [['chargement', 'Chargement', true], ['temps', 'Temps par compagnie', false], ['avance', 'Réglages avancés', false]]);
    assert.deepEqual(await page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-corps]')].map(c => [c.dataset.fhCorps, c.hidden]), FICHE),
      [['chargement', false], ['temps', true], ['avance', true]], 'les trois corps sont dans la page, deux cachés');
    const ch = await s.contenu('chargement');
    const ordre = ['nom', 'handling24h', 'compagnies', 'camions', 'h24:camionsVL', 'chauffeurs-long', 'chauffeurs-court', 'chauffeurs-mode', 'creneau-de', 'h24:margeDepart', 'avance', 'h24:entreAvions'];
    const pos = ordre.map(c => ch.indexOf(c));
    assert.ok(pos.every(i => i >= 0), 'Chargement : ' + JSON.stringify(ch));
    assert.deepEqual(pos, [...pos].sort((x, y) => x - y), 'Chargement, dans l’ordre de la maquette : ' + JSON.stringify(ch));
    assert.ok(ch.includes('+ Créneau de chauffeurs'));
    for (const c of ['h24:dechargementsParTournee', 'h24:delaiArrivee', 'h24:margeEscaleCourte', 'service', 'type', 'debut', 'poste']) assert.ok(!ch.includes(c), c + ' n’est pas dans « Chargement »');
    const av = await s.contenu('avance');
    for (const c of ['h24:dechargementsParTournee', 'h24:delaiArrivee', 'h24:margeEscaleCourte', 'attente', 'poste', 'service', 'type', 'debut', '+ Arrêt', 'Supprimer l’équipe'])
      assert.ok(av.includes(c), c + ' est dans « Réglages avancés » : ' + JSON.stringify(av));
    assert.deepEqual(await page.evaluate(f => document.querySelectorAll(f + ' [data-fh-corps="temps"] table.at-cies').length, FICHE), 1, 'la grille, dans « Temps par compagnie »');
    assert.equal(await page.locator(`${FICHE} input:disabled:not(.nj-hote *)`).count(), 0, 'plus de « Jour » grisé');
    assert.match(await nav.aidePage(page), /jour J des vols/, 'ce qu’il disait, derrière le « ? »');
    assert.match(await nav.aidePage(page), /se décharge avant d’être rechargé/, 'comment se font les tournées, derrière le « ? »');
    // L'onglet choisi vaut pour la visite : un réglage redessine la fiche, l'onglet reste.
    await s.cliquerOnglet('avance');
    assert.deepEqual((await s.onglets()).map(x => x[2]), [false, false, true]);
    await page.locator(`${FICHE} [data-at-champ="h24"][data-cle="delaiArrivee"]`).fill('5');
    await page.locator(`${FICHE} [data-at-champ="h24"][data-cle="delaiArrivee"]`).press('Tab'); await attendre();
    assert.equal((await s.equipe()).delaiArrivee, 5);
    assert.deepEqual((await s.onglets()).map(x => x[2]), [false, false, true], 'redessinée : toujours « Réglages avancés »');
    // Quitter la page, revenir : le premier onglet.
    await nav.aller(page, 'j-chiffres'); await attendre();
    await nav.equipe(page, 'h'); await attendre();
    assert.deepEqual((await s.onglets()).map(x => x[2]), [true, false, false], 'une autre visite : « Chargement »');
    await s.site.effacer(); await s.ctx.close();
  }

  /* ---- 2. dans l'ordre des départs : pas d'onglet vide, pas de tournées --------------------------------------------- */
  {
    const s = await ouvrir(null), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    const ong = await s.onglets();
    assert.ok(ong.length >= 2, 'des onglets : ' + JSON.stringify(ong));
    for (const [k] of ong) {
      await s.cliquerOnglet(k);
      const n = await page.evaluate(([f, k]) => [...document.querySelectorAll(f + ` [data-fh-corps="${k}"] :is(input, select, button, textarea)`)].filter(e => e.getClientRects().length).length, [FICHE, k]);
      assert.ok(n > 0, 'l’onglet « ' + k + ' » porte un champ ou un bouton');
    }
    assert.equal(await page.locator(`${FICHE} [data-fh="tournees"], ${FICHE} [data-cle="margeDepart"]`).count(), 0, 'pas de tournées');
    const ch = await s.contenu('chargement');
    assert.deepEqual(['nom', 'handling24h', 'compagnies', 'debut', 'avance', 'camions', 'chauffeurs-long'].map(c => ch.indexOf(c) >= 0), Array(7).fill(true), JSON.stringify(ch));
    assert.equal(await page.locator(`${FICHE} [data-at-champ="h24"]`).count(), 0, 'aucun réglage des tournées');
    await s.site.effacer(); await s.ctx.close();
  }

  /* ---- 3. « Comment il charge » écrit `handling24h` ; « Annuler » le défait --------------------------------------- */
  {
    const s = await ouvrir(null), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    const choix = () => page.locator(`${FICHE} select[data-at-champ="handling24h"]`);
    assert.equal(await choix().inputValue(), 'ordre');
    assert.deepEqual(await choix().locator('option').allTextContents(), ['dans l’ordre des départs', '24 h/24, en tournées']);
    assert.equal('handling24h' in (await s.equipe()), false);
    await choix().selectOption('24h'); await attendre(500);
    assert.equal((await s.equipe()).handling24h, true);
    assert.equal(await choix().inputValue(), '24h');
    const notif = page.locator('#notifs .notif', { hasText: '« Quais » charge 24 h/24, en tournées.' }).last();
    assert.equal(await notif.count(), 1, 'la notification dit le choix');
    await notif.locator('button', { hasText: 'Annuler' }).click(); await attendre(500);
    assert.equal('handling24h' in (await s.equipe()), false, 'annulé : dans l’ordre des départs');
    await choix().selectOption('24h'); await attendre(500);
    await choix().selectOption('ordre'); await attendre(500);
    assert.equal('handling24h' in (await s.equipe()), false, 'la clé s’efface, comme la case décochée d’avant');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('Control+z'); await attendre(500);
    assert.equal((await s.equipe()).handling24h, true, 'Ctrl+Z : de nouveau 24 h/24');
    await s.site.effacer(); await s.ctx.close();
  }

  /* ---- 4. un point de « Contrôles » ouvre l'onglet qui porte son champ --------------------------------------------- */
  {
    // Sans durée pour toutes les compagnies, sans créneau de chauffeurs : « Quais » n'a pas de durée pour certaines
    // compagnies (un point de l'équipe) ; son poste finit avant certains vols (ce que la journée montre : la Synthèse).
    const s = await ouvrir(h => { h.durees = { NORD: 40 }; h.creneaux = []; }), { page, attendre } = s;
    await nav.aller(page, 'mu-pas'); await attendre();
    const i = await page.evaluate(() => (Sim.unite.avisMontres || []).findIndex(p => p.code === 'handling-duree' && p.equipe === 'h'));
    assert.ok(i >= 0, 'un point : « Quais » n’a pas de durée pour certaines compagnies');
    await page.evaluate(i => { const pt = Sim.unite.pointsMontres.find(p => p.avis.includes(i)); if (Sim.unite.panneauOuvert !== pt.cle) Sim.unite.ouvrirPanneau(pt.cle); }, i);
    await page.locator(`#ct-panneau .ct-objet[data-ct-avis="${i}"] [data-ct-aller]`).first().click(); await attendre(500);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-services');
    const clavier = () => page.evaluate(() => { const a = document.activeElement; return { champ: a.dataset.atChamp, visible: a.getClientRects().length > 0, onglet: (a.closest('[data-fh-corps]') || {}).dataset?.fhCorps }; });
    assert.deepEqual((await s.onglets()).find(x => x[2]).slice(0, 1), ['temps'], 'l’onglet « Temps par compagnie » est ouvert');
    assert.deepEqual(await clavier(), { champ: 'duree', visible: true, onglet: 'temps' }, 'la durée a le clavier');
    // Un champ de « Réglages avancés », par le même chemin que le bouton d'un point (`viser`, ce qu'appelle « Contrôles ») :
    // la présence de l'équipe, qui suit les Réglages, se montre, et l'onglet s'ouvre.
    await nav.aller(page, 'mu-pas'); await attendre();
    await page.evaluate(() => { const d = { page: 'mu-services', equipe: 'h', champ: 'presence' }; Sim.unite.menerA(d); Sim.unite.clavierDansLaPage(d); }); await attendre(500);
    assert.deepEqual((await s.onglets()).find(x => x[2]).slice(0, 1), ['avance'], 'l’onglet « Réglages avancés » est ouvert');
    assert.deepEqual(await clavier(), { champ: 'presence', visible: true, onglet: 'avance' }, 'la présence de l’équipe a le clavier');
    assert.deepEqual((await s.equipe()).regime, { actif: true }, 'rien n’a changé');
    await s.site.effacer(); await s.ctx.close();
  }

  /* ---- 5. (b) « Durée d'une vacation », en 24 h/24 ; les pauses des Réglages ---------------------------------------- */
  {
    const s = await ouvrir(EN_24H), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    const lignes = () => page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh="camions"] .se-exceptions')].map(p => p.textContent.replace(/\s+/g, ' ').trim()), FICHE);
    assert.deepEqual(await lignes(), ['Durée d’une vacation : 7 h 30, comme les Réglages · changer', 'Avec les pauses des Réglages · changer']);
    assert.match(await nav.aidePage(page), /Sans pauses, l’équipe n’a plus de fin de poste, et des chauffeurs calculés au plus juste gardent la durée et les pauses des Réglages\./);
    await page.locator(`${FICHE} [data-se-exception="presence"]`).click(); await attendre();
    const champ = page.locator(`${FICHE} [data-fh="camions"] [data-at-champ="presence"]`);
    assert.equal(await champ.count(), 1, '« changer » montre le champ, dans « Camions et chauffeurs »');
    assert.deepEqual(await champ.evaluate(e => [e.closest('label').textContent.replace(/\s+/g, ' ').trim(), e.type, e.value, e.placeholder]), ['Durée d’une vacation', 'text', '', '07:30']);
    assert.equal('presence' in (await s.equipe()).regime, false, 'montré : rien ne change');
    await champ.fill('08:00'); await champ.press('Tab'); await attendre(500);
    assert.equal((await s.equipe()).regime.presence, 480, 'HH:MM, gardé en minutes');
    assert.equal(await page.locator(`${FICHE} [data-fh="camions"] [data-at-champ="presence"]`).inputValue(), '08:00');
    await page.locator(`${FICHE} [data-fh="camions"] [data-se-revenir="presence"]`).click(); await attendre(500);
    assert.equal('presence' in (await s.equipe()).regime, false, '« revenir aux Réglages » l’efface');
    // Sans pauses : la durée des Réglages, sans lien.
    await page.locator(`${FICHE} [data-se-exception="pauses"]`).click(); await attendre();
    await page.locator(`${FICHE} [data-fh="camions"] [data-at-champ="regime"]`).uncheck(); await attendre(500);
    assert.equal((await s.equipe()).regime.actif, false);
    assert.deepEqual(await lignes(), ['Durée d’une vacation : 7 h 30, celle des Réglages']);
    // Dans l'ordre des départs : « Présence », dans « Réglages avancés ».
    await page.evaluate(() => Sim.ateliers.changer(() => { const h = Sim.ateliers.state.ateliers.find(a => a.id === 'h'); delete h.handling24h; h.regime = { actif: true }; }, '')); await attendre(500);
    assert.match(await nav.aidePage(page), /Sans pauses, l’équipe n’a plus de fin de poste : sans créneau de chauffeurs, elle charge tous ses vols, même après sa présence\./);
    await s.cliquerOnglet('avance');
    // (La visite a déjà montré sa présence : le champ reste là.)
    assert.match(await page.locator(`${FICHE} [data-fh-corps="avance"] [data-at-champ="presence"]`).evaluate(e => e.closest('label').textContent), /^\s*Présence/);
    await s.site.effacer(); await s.ctx.close();
  }

  assert.deepEqual(erreurs, [], 'aucune erreur de page');
  await browser.close();
  console.log('fiche-handling-browser : OK');
})().catch(e => { console.error(e); process.exit(1); });
