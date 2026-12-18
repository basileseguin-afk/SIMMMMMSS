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
 *   (c) 6. En 24 h/24, « Temps par compagnie » a deux vues, « Chargement » et « Déchargement et quai », de 7 colonnes
 *          chacune ; la ligne de toutes en tête ; « ↳ en VL » sous une compagnie en VL ou « VL à partir de », pas sous une
 *          compagnie en gros camion sans valeur en VL ; la passer en VL ouvre sa ligne ; « ↳ par vol en plus » quand une
 *          tournée sert plusieurs vols ; chaque clé se saisit une fois (la liste) ; la vue vaut pour la visite. Dans
 *          l'ordre des départs, une vue de 7 colonnes, sans choix (2).
 *       7. Un point de « Contrôles » qui mène à un champ d'une vue cachée l'ouvre.
 *   (d) 8. « Vérifications au plus » ne se montre qu'avec une valeur de la sauvegarde, dans « Réglages avancés », avec
 *          « revenir à la valeur par défaut » (qui s'annule) ; la présence au contrat suit la règle du PROMPT 58.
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
    assert.deepEqual(await page.evaluate(f => document.querySelectorAll(f + ' [data-fh-corps="temps"] table.at-cies').length, FICHE), 2, 'la grille, ses deux vues, dans « Temps par compagnie »');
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
    // (c) Une seule vue, sans choix, 7 colonnes.
    assert.equal(await page.locator(`${FICHE} [data-fh-vue]`).count(), 0, 'pas de choix de vue');
    assert.deepEqual(await page.locator(`${FICHE} table.at-cies thead th`).allTextContents(), ['Compagnie', 'Courrier', 'Vols / camion', 'Aller', 'Charger', 'Retour', 'Trajet']);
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

  /* ---- 6. (c) « Temps par compagnie » en 24 h/24 : deux vues de 7 colonnes, les lignes « ↳ » ------------------------ */
  {
    const s = await ouvrir(EN_24H), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    await s.cliquerOnglet('temps');
    const vues = () => page.evaluate(f => [...document.querySelectorAll(f + ' [data-fh-vue]')].map(b => [b.dataset.fhVue, b.textContent.trim(), b.getAttribute('aria-pressed') === 'true']), FICHE);
    assert.deepEqual(await vues(), [['chargement', 'Chargement', true], ['dechargement', 'Déchargement et quai', false]]);
    assert.equal(await page.locator(`${FICHE} .fh-phrase`).textContent(), 'En minutes. Vide : le temps de toutes les compagnies.');
    /** La vue montrée : ses colonnes (la somme des colSpan de l'en-tête), leurs titres, et ses lignes (« ↳ en VL : SUD »…). */
    const vue = () => page.evaluate(f => {
      const t = [...document.querySelectorAll(f + ' table.at-cies')].filter(x => x.getClientRects().length);
      return t.map(x => ({ n: [...x.tHead.rows[0].cells].reduce((k, c) => k + c.colSpan, 0), tete: [...x.tHead.rows[0].cells].map(c => c.textContent.trim()),
        lignes: [...x.tBodies[0].rows].map(r => (r.querySelector('th .fh-cie') || r.cells[0]).textContent.replace(/\s+/g, ' ').trim()) }));
    }, FICHE);
    const ch = await vue();
    assert.equal(ch.length, 1, 'une table montrée');
    assert.deepEqual([ch[0].n, ch[0].tete], [7, ['Compagnie', 'Courrier', 'Véhicule', 'Aller', 'Charger', 'Retour', 'Trajet']]);
    assert.equal(ch[0].lignes[0], 'Toutes les compagnies', 'la ligne de toutes, en tête');
    // « ↳ en VL » sous SUD (VL) et EST (« VL à partir de »), pas sous une compagnie en gros camion sans valeur en VL.
    const sousDe = (l, cie, quoi) => l[l.indexOf(cie) + 1] && l[l.indexOf(cie) + 1].startsWith('↳ ' + quoi);
    assert.ok(sousDe(ch[0].lignes, 'SUD', 'en VL') && sousDe(ch[0].lignes, 'EST', 'en VL'), JSON.stringify(ch[0].lignes));
    assert.ok(!sousDe(ch[0].lignes, 'LAC', 'en VL'), 'LAC, en gros camion : pas de ligne « ↳ en VL »');
    assert.equal(await page.locator(`${FICHE} [data-cie="LAC"][data-map="volsVL"], ${FICHE} [data-cie="LAC"][data-map="dureesVL"], ${FICHE} [data-cie="LAC"][data-map="dechargementVL"]`).count(), 0);
    assert.match(await page.locator(`${FICHE} table[data-fh-table="chargement"] tr:has(.fh-cie:text-is("NORD"))`).innerText(), /75 min/, 'le trajet, calculé : 20 + 40 + 15');
    assert.match(await page.locator(`${FICHE} table[data-fh-table="chargement"] tr:has(.fh-cie:text-is("NORD")) th`).innerText(), /· \d+ vols?/, '« · N vols » sous le nom');
    await page.locator(`${FICHE} [data-fh-vue="dechargement"]`).click(); await attendre(150);
    const de = await vue();
    assert.deepEqual([de[0].n, de[0].tete], [7, ['Compagnie', 'Escale', 'Échange', 'Décharger', 'Quai départ', 'Quai retour', 'Vols / camion']]);
    assert.ok(sousDe(de[0].lignes, 'SUD', 'en VL') && de[0].lignes.includes('↳ par vol en plus : LAC'), JSON.stringify(de[0].lignes));
    assert.ok(!(await page.locator(`${FICHE} table.at-cies thead th`).allTextContents()).includes('Chauff.'), 'plus de « Chauff. »');
    // Chaque clé d'aujourd'hui se saisit une fois, dans une seule vue : la liste, par compagnie.
    const cles = await page.evaluate(f => [...document.querySelectorAll(f + ' table.at-cies [data-at-champ]')].map(e => [
      e.closest('[data-fh-vue-corps]').dataset.fhVueCorps, (e.dataset.map || e.dataset.atChamp) + '@' + e.dataset.cie]), FICHE);
    const vus = cles.map(x => x[1]);
    assert.deepEqual(vus.filter((k, i) => vus.indexOf(k) !== i), [], 'aucune clé deux fois');
    const de_ = cie => cles.filter(x => x[1].endsWith('@' + cie)).map(x => x[0] + ':' + x[1].split('@')[0]).sort();
    assert.deepEqual(de_('*'), ['chargement:allers', 'chargement:duree', 'chargement:dureesVL', 'chargement:retours', 'chargement:volsVL',
      'dechargement:dechargement', 'dechargement:dechargementVL', 'dechargement:escale', 'dechargement:quaiDepart', 'dechargement:quaiParVol', 'dechargement:quaiRetour', 'dechargement:volsCamion']);
    assert.deepEqual(de_('EST'), ['chargement:allers', 'chargement:categorie', 'chargement:duree', 'chargement:dureesVL', 'chargement:retours', 'chargement:vehicule', 'chargement:vl-des', 'chargement:volsVL',
      'dechargement:dechargement', 'dechargement:dechargementVL', 'dechargement:echange', 'dechargement:escale', 'dechargement:quaiDepart', 'dechargement:quaiParVol', 'dechargement:quaiRetour', 'dechargement:volsCamion']);
    assert.deepEqual(de_('LAC'), ['chargement:allers', 'chargement:categorie', 'chargement:duree', 'chargement:retours', 'chargement:vehicule',
      'dechargement:dechargement', 'dechargement:echange', 'dechargement:escale', 'dechargement:quaiDepart', 'dechargement:quaiParVol', 'dechargement:quaiRetour', 'dechargement:volsCamion']);
    // La vue vaut pour la visite : un réglage redessine la fiche, elle reste.
    await page.locator(`${FICHE} [data-map="escale"][data-cie="LAC"]`).fill('45');
    await page.locator(`${FICHE} [data-map="escale"][data-cie="LAC"]`).press('Tab'); await attendre();
    assert.deepEqual((await s.equipe()).escale, { '*': 60, LAC: 45 });
    assert.deepEqual((await vues()).map(x => x[2]), [false, true], 'redessinée : toujours « Déchargement et quai »');
    // LAC passe en VL : sa ligne « ↳ en VL » s'ouvre, dans les deux vues.
    await page.locator(`${FICHE} [data-fh-vue="chargement"]`).click(); await attendre(150);
    await page.locator(`${FICHE} select[data-at-champ="vehicule"][data-cie="LAC"]`).selectOption('vl'); await attendre(500);
    assert.deepEqual((await s.equipe()).vl, ['LAC', 'SUD']);
    assert.ok(sousDe((await vue())[0].lignes, 'LAC', 'en VL'), 'LAC en VL : « ↳ en VL » sous elle');
    assert.equal(await page.locator(`${FICHE} [data-cie="LAC"][data-map="dechargementVL"]`).count(), 1, 'et « Décharger en VL » dans l’autre vue');
    assert.match(await nav.aidePage(page), /« ↳ en VL »/, 'ce que disent les lignes, derrière le « ? »');
    // Quitter la page, revenir : le premier onglet, la première vue.
    await page.locator(`${FICHE} [data-fh-vue="dechargement"]`).click(); await attendre(150);
    await nav.aller(page, 'j-chiffres'); await attendre();
    await nav.equipe(page, 'h'); await attendre();
    assert.deepEqual((await vues()).map(x => x[2]), [true, false], 'une autre visite : « Chargement »');
    await s.site.effacer(); await s.ctx.close();
  }

  /* ---- 7. (c) un point de « Contrôles » mène à un champ d'une vue cachée : la vue s'ouvre ---------------------------- */
  {
    const s = await ouvrir(h => { EN_24H(h); h.durees = { NORD: 40 }; h.creneaux = []; }), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    await s.cliquerOnglet('temps');
    await page.locator(`${FICHE} [data-fh-vue="dechargement"]`).click(); await attendre(150);
    await nav.aller(page, 'mu-pas'); await attendre();
    const i = await page.evaluate(() => (Sim.unite.avisMontres || []).findIndex(p => p.code === 'handling-duree' && p.equipe === 'h'));
    assert.ok(i >= 0, 'un point : « Quais » n’a pas de durée pour certaines compagnies');
    await page.evaluate(i => { const pt = Sim.unite.pointsMontres.find(p => p.avis.includes(i)); if (Sim.unite.panneauOuvert !== pt.cle) Sim.unite.ouvrirPanneau(pt.cle); }, i);
    await page.locator(`#ct-panneau .ct-objet[data-ct-avis="${i}"] [data-ct-aller]`).first().click(); await attendre(500);
    assert.deepEqual(await page.evaluate(() => { const a = document.activeElement; return [a.dataset.atChamp, a.getClientRects().length > 0, (a.closest('[data-fh-vue-corps]') || {}).dataset?.fhVueCorps]; }),
      ['duree', true, 'chargement'], 'la vue « Chargement » s’ouvre, la durée a le clavier');
    await s.site.effacer(); await s.ctx.close();
  }

  /* ---- 8. (d) « Vérifications au plus » seulement avec une valeur ; la présence au contrat aussi (PROMPT 58) ---------- */
  {
    const CALCULES = h => { EN_24H(h); h.chauffeurs = { long: 2, court: 1, mode: 'calcules' }; };
    let s = await ouvrir(CALCULES), { page, attendre } = s;
    await nav.equipe(page, 'h'); await attendre();
    assert.equal(await page.locator(`${FICHE} [data-cle="iterationsMax"]`).count(), 0, 'sans valeur : pas de « Vérifications au plus »');
    assert.equal(await page.locator(`${FICHE} [data-cle="pasDebut"]`).count(), 1, 'les autres réglages des vacations restent');
    assert.equal(await page.locator(`${FICHE} [data-at-champ="presence-contrat"]`).count(), 0, 'sans valeur : pas de présence au contrat');
    await s.site.effacer(); await s.ctx.close();
    ({ page, attendre } = s = await ouvrir(h => { CALCULES(h); h.chauffeurs.iterationsMax = 6; h.presenceContrat = 420; }));
    await nav.equipe(page, 'h'); await attendre();
    const champ = page.locator(`${FICHE} input[data-cle="iterationsMax"]`);
    assert.equal(await champ.count(), 1, 'avec une valeur : le champ se montre');
    assert.equal(await champ.evaluate(e => e.closest('[data-fh-corps]').dataset.fhCorps), 'avance', 'dans « Réglages avancés »');
    await s.cliquerOnglet('avance');
    assert.deepEqual([await champ.inputValue(), (await champ.evaluate(e => e.closest('label').textContent)).trim()], ['6', 'Vérifications au plus']);
    assert.match(await nav.aidePage(page), /Combien de fois la journée se rejoue pour ajouter une vacation/, 'ce qu’il fait, derrière le « ? »');
    // La présence au contrat : avec sa valeur, dans « Réglages avancés », « revenir aux Réglages » à côté (PROMPT 58).
    const contrat = page.locator(`${FICHE} [data-at-champ="presence-contrat"]`);
    assert.equal(await contrat.evaluate(e => e.closest('[data-fh-corps]').dataset.fhCorps), 'avance');
    assert.equal(await page.locator(`${FICHE} [data-se-revenir="contrat"]`).count(), 1);
    // « revenir à la valeur par défaut » : la clé s'efface, le champ part ; « Annuler » la rend.
    await page.locator(`${FICHE} [data-at-action="ch-defaut"][data-cle="iterationsMax"]`).click(); await attendre(500);
    assert.equal('iterationsMax' in (await s.equipe()).chauffeurs, false);
    assert.equal(await page.locator(`${FICHE} [data-cle="iterationsMax"]`).count(), 0, 'le champ ne se montre plus');
    const notif = page.locator('#notifs .notif', { hasText: '« Quais » : vérifications au plus, la valeur par défaut.' }).last();
    assert.equal(await notif.count(), 1, 'la notification le dit');
    await notif.locator('button', { hasText: 'Annuler' }).click(); await attendre(500);
    assert.equal((await s.equipe()).chauffeurs.iterationsMax, 6, 'annulé : la valeur revient');
    assert.equal(await champ.count(), 1);
    await s.site.effacer(); await s.ctx.close();
  }

  assert.deepEqual(erreurs, [], 'aucune erreur de page');
  await browser.close();
  console.log('fiche-handling-browser : OK');
})().catch(e => { console.error(e); process.exit(1); });
