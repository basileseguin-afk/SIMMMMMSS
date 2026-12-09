/* Évolution 34 (PROMPT 45b) — « Détails » (Commandes, Vols, Stocks et retours), « Programme des vols », « Planche
 * retour » et « En direct » tiennent le budget de la charte ; rien de ce qui se repliait ne se perd.
 *
 * Sur l'unité fictive (et, pour le budget, la grande unité fictive), un programme daté fictif de trois jours, à
 * 1 366 × 768, dans les deux thèmes :
 *   1. chaque page tient le budget de la règle 8 (la mesure de tests/charte-budget-browser.cjs), sans dette ; la vue
 *      « Étapes » de « Détails › Commandes » (une colonne par service, son exception) et « Planche retour » à trois
 *      lignes le tiennent : le bouton de chaque étape, le ✕ de chaque ligne sont les gestes d'une rangée de tableau, qui
 *      ne comptent pas (règle 8 du PROMPT 45c a) ;
 *   2. « Détails › Commandes » : deux vues, « Liste · Étapes » ; « Trier par » (marge, prête avant, prête à, commande),
 *      les exceptions toujours d'abord ; 7 colonnes, plus de menu « … » ; le nom d'une commande ouvre sa fiche ;
 *      « Retirer du programme » se trouve dans la fiche (à côté de « Ôter de la liste ») et dans « Chemins » ; le « ? » de la page dit
 *      comment lire la vue « Étapes » (son ancien « ? ») ;
 *   3. « Détails › Vols » : rien à déplier ; les trois compteurs choisissent ce que montre la liste (« en retard » par
 *      défaut s'il y en a) ; « Chercher un vol » cherche dans tous ; « Que veut dire « prêts avant » ? » est derrière le
 *      « ? » de la page ; la ligne du handling garde ses chiffres ;
 *   4. « Détails › Stocks et retours » : « Ce qu'une équipe a fini… » est derrière le « ? » de la page, plus sur la page ;
 *   5. « Programme des vols » : rien à déplier ; « Formats reconnus » derrière le « ? » ; le compte rendu en moins de 12
 *      mots ; deux vues du tableau, « Par heure · Jour par jour », et la recherche dans les deux ; « Règles d'import »
 *      s'ouvrent dans un panneau à côté, leurs gestes se défont (« Annuler », ↶) ; « Winrest » ne se lit plus ;
 *   6. « Planche retour » : 6 colonnes ; « Classes ramenées », une case par classe avec son étiquette ; une case cochée ou
 *      décochée se défait (« Annuler », ↶) ; la ligne d'état en moins de 12 mots ; « Classes : facultatif… » derrière le « ? » ;
 *   7. « En direct » : « Légende » ne se déplie plus ; la légende, la phrase et les gestes de la caméra sont derrière le « ? »
 *      de la page, à côté de la vue en relief, qui ne change pas ;
 *   8. tests/charte-dette.json ne porte plus aucune des six pages ;
 *   9. le résultat d'une journée est celui de la base du prompt (80b61d5), à l'octet près ;
 *  10. « Programme des vols » juste après l'import d'un export fictif de l'ERP qui écarte des livraisons pour chaque raison
 *      (retouche 45b.1 d) : le budget tenu ; du rapport, la page ne garde qu'une ligne de moins de 12 mots et « Voir le
 *      rapport », qui l'ouvre dans un panneau à côté, où rien ne se replie ; un seul panneau à la fois ; la ligne reste
 *      quand on revient sur la page ; un import sans rien d'écarté le dit ; ↶ retire la ligne ;
 *  11. « Détails › Commandes » avec cinq commandes retirées du programme (PROMPT 45d d), retirées à la souris dans
 *      « Chemins › Commandes retirées » : la liste plate de « Chemins » (un titre « Retirées du programme », une rangée par
 *      commande, « La remettre au programme » au bout), plus de pastilles « ↺ » ; la page tient le budget, la fenêtre ne
 *      défile pas, le tableau reste lisible, la liste longue défile dans sa zone ; le geste écrit ce qu'il écrivait (la
 *      commande revient au programme) et se défait (« Annuler ») ; en lecture seule, la liste se lit, son geste se cache.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), crypto = require('node:crypto');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

const T = require('../tableur.js'), Z = require('../classeur-compresse.js');
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const nMots = t => t.split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length;

/** Les pages du prompt. */
const PAGES = ['at-repas', 'v-departs', 'j-stocks', 'v-programme', 'v-planche', 'j-plan'];
/** Le résultat d'une journée (Sim.ateliers.resultat) à la base du prompt, 80b61d5 : l'unité fictive, la grande. */
const BASE_80B61D5 = {
  fictive: '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d',
  grande: 'ee96048cbd651802e61389aa56c58ca95ebd075fe26c17c79ca18acc4d7119f5'
};

async function ouvrir(browser, unite, theme) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
  await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
  if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
  return { page, erreurs, site };
}

/** 1. Le budget de chaque page, sans dette ; et celui de la vue « Étapes » de « Détails › Commandes », avec son exception
 *  (une colonne par service) ; le bouton de chaque étape est le geste d'une rangée de tableau (PROMPT 45c a). */
async function budget(page, theme, unite) {
  for (const id of PAGES) {
    await nav.aller(page, id, { relief: true, panneau: false }); await attendre(page, id === 'j-plan' ? 1200 : 450);
    const m = await L.mesurer(page, id);
    assert.deepEqual(m.ecart, {}, theme + ', ' + unite + ' : ' + L.dire(id, m));
    assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, id + ' : la fenêtre ne défile pas');
  }
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  const vue = v => page.locator('#at-repas-barre [data-at-action="repas-vue"][data-vue="' + v + '"]');
  await vue('etapes').click(); await attendre(page, 500);
  const m = await L.mesurer(page, 'at-repas-etapes');
  assert.deepEqual(m.ecart, {}, theme + ', ' + unite + ', vue « Étapes » : ' + L.dire('at-repas-etapes', m));
  assert.ok(m.gestes.tableau > 0, 'les boutons des étapes, à l’écran, sont des gestes de rangée : ' + JSON.stringify(m.gestes));
  assert.ok(m.mesures.colonnes > 7, 'une colonne par service : ' + m.mesures.colonnes);
  await vue('liste').click(); await attendre(page, 300);
}

/** 2. « Détails › Commandes ». */
async function commandes(page, theme) {
  await nav.aller(page, 'at-repas'); await attendre(page, 400);
  const vue = v => page.locator('#at-repas-barre [data-at-action="repas-vue"][data-vue="' + v + '"]');
  assert.equal(await vue('liste').getAttribute('aria-pressed'), 'true', 'la liste, d’abord');
  assert.equal(await page.locator('#at-classes thead th').count(), 7, '7 colonnes');
  assert.deepEqual(await page.locator('#at-classes thead th').allTextContents().then(t => t.map(L.net)),
    ['Commande', 'Passagers', 'Vols', 'Prête avant', 'Prête à', 'Marge', 'Où elle en est']);
  assert.equal(await page.locator('#at-classes details, #at-classes [aria-expanded], #at-classes .at-menu').count(), 0, 'ni menu « … » ni repli');
  // Les exceptions d'abord, puis les commandes à l'heure, à la vue.
  const etats = await page.locator('#at-classes tbody tr').evaluateAll(trs => trs.map(t => (t.classList.contains('at-groupe') ? '|' : (t.querySelector('.at-etat') || {}).className || '')));
  const coupe = etats.indexOf('|');
  assert.ok(coupe > 0 && etats.slice(0, coupe).every(c => !/\bok\b/.test(c)) && etats.slice(coupe + 1).some(c => /\bok\b/.test(c)), 'les exceptions d’abord : ' + etats.join(' '));
  // « Trier par » : une liste, quatre clés ; l'en-tête trié le dit.
  const tri = page.locator('#at-repas-barre select[data-at-tri]');
  assert.deepEqual(await tri.locator('option').allTextContents(), ['marge', 'prête avant', 'prête à', 'commande']);
  assert.equal(await tri.inputValue(), 'marge');
  const ordre = () => page.locator('#at-classes tbody tr:has(th[data-classe])').evaluateAll(trs => trs.map(t => t.querySelector('th').dataset.classe));
  const avant = await ordre();
  for (const [cle, mot] of [['avant', 'Prête avant'], ['a', 'Prête à'], ['nom', 'Commande'], ['marge', 'Marge']]) {
    await tri.selectOption(cle); await attendre(page, 200);
    assert.equal(L.net(await page.locator('#at-classes th[aria-sort="ascending"]').textContent()), mot, cle);
    const o = await ordre(), groupe = await page.locator('#at-classes tbody tr').evaluateAll(trs => trs.findIndex(t => t.classList.contains('at-groupe')));
    assert.deepEqual(new Set(o.slice(0, groupe)), new Set(avant.slice(0, groupe)), cle + ' : les exceptions restent en tête');
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-at-tri]')), true, cle + ' : le clavier reste sur la liste');
  }
  assert.deepEqual(await ordre(), avant, 'revenu à la marge : l’ordre d’avant');
  // Le nom d'une commande : un lien (pas un bouton), sa pastille et son étiquette ; il ouvre sa fiche.
  const premier = avant[0], lien = page.locator(`#at-classes th[data-classe="${premier}"] a.at-vers-fiche`);
  assert.equal(await lien.count(), 1, 'le nom est un lien');
  assert.equal(await lien.locator('.pa-cie').count(), 1, 'la pastille de la compagnie (règle 15)');
  assert.equal(await lien.locator('.pa-classe').count(), 1, 'l’étiquette de la classe');
  await lien.click(); await attendre(page, 400);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-commandes', 'le lien mène à « Commandes »');
  assert.equal(await page.evaluate(() => Sim.commandes.fiche && Sim.commandes.fiche.id), premier, 'sur la fiche de la commande');
  assert.equal(await page.evaluate(() => location.hash), '', 'l’adresse ne change pas');
  // « Retirer du programme » : dans la fiche, sur toute unité (retouche 45b.1 c ; tests/commande-retirer-browser.cjs), à
  // côté de « Ôter de la liste » (avec la liste des compagnies), et dans « Chemins ».
  assert.equal(L.net(await page.locator('#mu-commandes .co-fiche [data-cf-action="retirer-programme"]').textContent()), 'Retirer du programme', 'la fiche porte « Retirer du programme »');
  assert.equal(L.net(await page.locator('#mu-commandes .co-fiche [data-cf-action="retirer"]').textContent()), 'Ôter de la liste', 'et « Ôter de la liste »');
  await nav.aller(page, 'mu-flux'); await attendre(page, 300);
  await nav.sectionChemin(page, 'commandes');   // (PROMPT 45c e : la vue « Commandes retirées »)
  assert.ok((await page.locator('#mu-flux [data-ch-exclure] option').allTextContents()).length > 1, '« Chemins » : « Retirer une commande du programme »');
  // La vue « Étapes » : le tableau d'avant, sans son « ? » ; « Trier par » ne vaut que pour la liste.
  await nav.aller(page, 'at-repas'); await attendre(page, 300);
  await vue('etapes').click(); await attendre(page, 400);
  assert.equal(await vue('etapes').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#at-etapes .qf-table tbody tr[data-classe]').count() > 5, true, 'une ligne par commande');
  assert.equal(await page.locator('#at-classes').isVisible(), false, 'la liste se cache');
  assert.equal(await tri.isVisible(), false, '« Trier par » se cache');
  assert.equal(await page.locator('#at-etapes details').count(), 0, 'aucune section à déplier');
  // Le « ? » de la page : un bouton, un panneau à côté ; il dit comment lire le tableau des étapes.
  const aide = page.locator('#page-aide-btn');
  assert.equal(await aide.getAttribute('aria-pressed'), 'false');
  await aide.click(); await attendre(page, 200);
  assert.equal(await aide.getAttribute('aria-pressed'), 'true');
  const panneau = page.locator('#page-aide');
  assert.equal(await panneau.isVisible(), true);
  assert.match(L.net(await panneau.innerText()), /Ce tableau se calcule à partir des chemins/, 'l’ancien « ? » du tableau des étapes');
  const cote = await page.evaluate(() => { const p = document.getElementById('page-aide').getBoundingClientRect(), v = document.getElementById('view-ateliers').getBoundingClientRect(); return p.left >= v.right - 1 && v.width > 500; });
  assert.equal(cote, true, 'à côté de la page, qui reste visible (règle 7)');
  await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), false, 'Échap le ferme, depuis le « ? »');
  await aide.press('Enter'); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), true, 'au clavier, il se rouvre');
  await panneau.locator('#page-aide-fermer').focus(); await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), false, 'Échap le ferme, depuis le panneau');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'page-aide-btn', 'le clavier revient au « ? »');
  await vue('liste').click(); await attendre(page, 300);
  assert.equal(await page.locator('#at-etapes .qf').count(), 0, 'sous « Liste », les étapes ne se dessinent pas');
  void theme;
}

/** 11. « Détails › Commandes » avec cinq commandes retirées du programme (PROMPT 45d d). */
async function cinqRetirees(page, theme, unite) {
  const ou = theme + ', ' + unite + ', cinq commandes retirées';
  const exclues = () => page.evaluate(() => [...(Sim.ateliers.state.exclues || [])]);
  const avant = await exclues();
  // Retirées à la souris, dans « Chemins › Commandes retirées » : « Retirer une commande du programme ».
  await nav.aller(page, 'mu-flux'); await attendre(page, 300);
  await nav.sectionChemin(page, 'commandes');
  for (let i = 0; i < 5; i++) { await page.locator('#mu-flux [data-ch-exclure]').selectOption({ index: 1 }); await attendre(page, 400); }
  const ids = (await exclues()).filter(x => !avant.includes(x));
  assert.equal(ids.length, 5, ou + ' : cinq commandes retirées à la souris');
  await nav.aller(page, 'at-repas', { panneau: false }); await attendre(page, 450);
  // La liste plate : un titre, une rangée par commande, le geste écrit au bout ; plus de pastilles.
  const bloc = page.locator('#at-classes .at-retirees');
  assert.equal(L.net(await bloc.locator('.mu-sous-titre').innerText()), 'Retirées du programme', ou + ' : le titre');
  const lignes = await bloc.locator('.at-retirees-liste > li').evaluateAll(ls => ls.map(l => {
    const b = l.querySelector('button'); return [b && b.dataset.classe, b && b.textContent.trim(), !!l.querySelector('.puce-classe')];
  }));
  assert.equal(lignes.length, await page.evaluate(() => Sim.ateliers.retirees.length), ou + ' : une rangée par commande retirée');
  for (const id of ids) assert.ok(lignes.some(([c]) => c === id), ou + ' : une rangée pour la commande retirée');
  assert.ok(lignes.every(([, t, puce]) => t === 'La remettre au programme' && puce), ou + ' : « La remettre au programme » au bout de chaque rangée');
  assert.equal(await page.locator('#at-classes .at-chip, .at-exclues').count(), 0, ou + ' : plus de pastilles « ↺ »');
  // Le budget : la liste est une liste plate (ses rangées et leurs gestes ne comptent pas) ; la fenêtre ne défile pas.
  const m = await L.mesurer(page, 'at-repas');
  assert.deepEqual(m.ecart, {}, ou + ' : ' + L.dire('at-repas', m));
  assert.ok(m.listes.includes('.at-retirees-liste : ' + lignes.length + ' rangées'), ou + ' : la mesure la lit en liste plate : ' + JSON.stringify(m.listes));
  assert.ok(m.gestes.liste > 0 && !m.detail.boutons.some(b => /remettre/i.test(b)), ou + ' : ses gestes sont ceux d’une rangée : ' + JSON.stringify(m.gestes));
  // Longue, la liste défile dans sa zone (le tableau garde la sienne) : sa dernière rangée s'atteint à la molette, la
  // fenêtre ne bouge pas, et la page tient encore le budget.
  const ul = bloc.locator('.at-retirees-liste');
  const z = await ul.evaluate(u => ({ defile: getComputedStyle(u).overflowY, deborde: u.scrollHeight > u.clientHeight + 1 }));
  assert.equal(z.defile, 'auto', ou + ' : la liste défile dans sa zone');
  if (z.deborde) {
    await ul.hover(); await page.mouse.wheel(0, 2000); await attendre(page, 300);
    const fin = await ul.evaluate(u => { const r = u.lastElementChild.querySelector('button').getBoundingClientRect(), z = u.getBoundingClientRect();
      return { vue: r.top >= z.top - 1 && r.bottom <= z.bottom + 1, fenetre: document.scrollingElement.scrollTop }; });
    assert.deepEqual(fin, { vue: true, fenetre: 0 }, ou + ' : la molette atteint la dernière rangée, la fenêtre ne bouge pas');
    const m2 = await L.mesurer(page, 'at-repas');
    assert.deepEqual(m2.ecart, {}, ou + ', la liste au bas de sa zone : ' + L.dire('at-repas', m2));
    await ul.evaluate(u => { u.scrollTop = 0; });
  }
  const tailles = await page.evaluate(() => ({ fenetre: document.scrollingElement.scrollHeight <= innerHeight + 1,
    tableau: document.querySelector('#at-classes .at-cadre').getBoundingClientRect().height }));
  assert.equal(tailles.fenetre, true, ou + ' : la fenêtre ne défile pas');
  assert.ok(tailles.tableau > 150, ou + ' : le tableau des commandes reste lisible sous la liste : ' + tailles.tableau);
  // Le geste écrit ce qu'il écrivait : la commande revient au programme ; « Annuler » la retire de nouveau (sur
  // « Détails », ↶ n'a rien à annuler, comme avant).
  const avantGeste = await exclues();
  await bloc.locator(`[data-at-action="classe-retablir"][data-classe="${ids[0]}"]`).click(); await attendre(page, 400);
  assert.deepEqual(await exclues(), avantGeste.filter(x => x !== ids[0]), ou + ' : la commande revient au programme');
  assert.equal(await bloc.locator('.at-retirees-liste > li').count(), lignes.length - 1, ou + ' : sa rangée s’en va');
  await page.locator('#notifs .notif .notif-annuler').last().click(); await attendre(page, 400);
  assert.deepEqual((await exclues()).slice().sort(), avantGeste.slice().sort(), ou + ' : « Annuler », dans sa notification, la retire de nouveau');
  // En lecture seule, la liste se lit ; son geste ne se montre plus.
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 400);
  assert.equal(await page.evaluate(() => document.body.dataset.lecture), 'seule');
  assert.equal(await bloc.locator('.at-retirees-liste > li').first().isVisible(), true, ou + ' : en lecture seule, la liste se lit');
  assert.equal(await bloc.locator('[data-at-action="classe-retablir"]:visible').count(), 0, ou + ' : en lecture seule, le geste ne se montre plus');
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 400);
  // Toutes reviennent au programme, par leur geste.
  for (const id of ids) { await bloc.locator(`[data-at-action="classe-retablir"][data-classe="${id}"]`).click(); await attendre(page, 350); }
  assert.deepEqual((await exclues()).slice().sort(), avant.slice().sort(), ou + ' : toutes reviennent');
}

/** Le « ? » de la page ouverte : il s'ouvre à côté ; son texte ; Échap le referme. */
async function aide(page) {
  const b = page.locator('#page-aide-btn'); await b.click(); await attendre(page, 150);
  assert.equal(await b.getAttribute('aria-pressed'), 'true');
  const t = L.net(await page.locator('#page-aide').innerText());
  await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.equal(await page.locator('#page-aide').isVisible(), false);
  return t;
}

/** 3. « Détails › Vols ». */
async function vols(page) {
  await nav.aller(page, 'v-departs'); await attendre(page, 400);
  assert.equal(await page.locator('#view-vols details:visible, #view-vols [aria-expanded]:visible').count(), 0, 'rien à déplier');
  assert.equal(await page.locator('#flight-filter').count(), 0, 'la liste « Afficher » est partie : les compteurs la remplacent');
  const compteur = g => page.locator('#vols-frise [data-vf-filtre="' + g + '"]');
  const nb = async g => +(await compteur(g).locator('b').textContent());
  const lignes = () => page.locator('#flight-rows tr[class^="vol-"]').evaluateAll(trs => trs.map(t => t.className));
  // « en retard » par défaut s'il y en a, sinon « à l'heure ».
  const defaut = (await nb('late')) ? 'late' : 'ontime';
  assert.equal(await compteur(defaut).getAttribute('aria-pressed'), 'true', 'le compteur choisi par défaut : ' + defaut);
  const attendu = { late: ['vol-late'], ontime: ['vol-ready'], pending: ['vol-pending', 'vol-overdue', 'vol-orphan'] };
  let total = 0;
  for (const g of ['ontime', 'late', 'pending']) {
    await compteur(g).click(); await attendre(page, 200);
    assert.equal(await compteur(g).getAttribute('aria-pressed'), 'true', g);
    assert.equal(await page.locator('#vols-frise [aria-pressed="true"]').count(), 1, 'un seul compteur choisi');
    const l = await lignes(); total += l.length;
    assert.ok(l.every(c => attendu[g].includes(c)), g + ' : ' + l.join(' '));
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.vfFiltre), g, 'le clavier reste sur le compteur');
  }
  const departs = await page.locator('#vols-frise .vf-vol').count();
  assert.equal(total, departs, 'les trois compteurs, ensemble : tous les vols');
  // « Chercher un vol » cherche dans tous les vols, quel que soit le compteur.
  const un = await page.locator('#vols-frise .vf-vol').first().getAttribute('data-vol');
  await compteur('pending').click(); await page.locator('#flight-search').fill(un); await attendre(page, 200);
  assert.ok((await page.locator('#flight-rows').innerText()).includes(un), 'la recherche trouve ' + un);
  assert.equal(await page.locator('#vols-frise [aria-pressed="true"]').count(), 0, 'pendant une recherche, aucun compteur');
  await compteur('late').click(); await attendre(page, 150);
  assert.equal(await page.locator('#flight-search').inputValue(), '', 'un compteur vide la recherche');
  // La ligne du handling : ses chiffres, sans phrase longue.
  const h = L.net(await page.locator('#vols-handling .vh-ligne').innerText());
  assert.match(h, /^Handling « .+ » dès \d\d:\d\d \(jour J\) · \d+ vols? à la fois · pas avant départ − [\d,]+ h$/, h);
  // « Que veut dire « prêts avant » ? », derrière le « ? ».
  assert.match(await aide(page), /Que veut dire « prêts avant » \? Les repas doivent être prêts avant d’être chargés dans l’avion/);
}

/** 4. « Détails › Stocks et retours ». */
async function stocks(page) {
  await nav.aller(page, 'j-stocks'); await attendre(page, 400);
  const texte = L.net(await page.locator('#journee-stocks').innerText());
  assert.doesNotMatch(texte, /a fini et que la suivante ne prend que plus tard/, 'la phrase n’est plus sur la page');
  assert.match(texte, /Les stocks entre les équipes/, 'son titre reste');
  assert.ok(await page.locator('#journee-stocks .tp-table tbody tr').count() > 0, 'son tableau reste');
  assert.match(await aide(page), /Ce qu’une équipe a fini et que la suivante ne prend que plus tard attend en stock, comme ce qui est prêt avant le chargement de l’avion\./, 'derrière le « ? »');
}

/** 5. « Programme des vols ». */
async function programme(page) {
  await nav.aller(page, 'v-programme'); await attendre(page, 400);
  const vue = page.locator('#view-vols');
  assert.equal(await page.locator('#view-vols details:visible, #view-vols [aria-expanded]:visible').count(), 0, 'rien à déplier');
  assert.doesNotMatch(await page.locator('#workspace').innerText(), /Winrest/, '« Winrest » ne se lit pas sur la page');
  // Le compte rendu : la période en moins de 12 mots (une date « 03/03 » est un mot).
  const ligne = L.net(await page.locator('#import-report .vp-cr-ligne').nth(1).textContent());
  assert.match(ligne, /^\d+ jours, du \d\d\/\d\d au \d\d\/\d\d : \d+ vols, \d+ par jour\.$/, ligne);
  assert.ok(ligne.split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length < 12, ligne + ' : moins de 12 mots');
  // « Formats reconnus », derrière le « ? ».
  const a = await aide(page);
  assert.match(a, /Formats reconnus Le format du fichier se reconnaît à ses en-têtes/);
  assert.match(a, /L’export de l’ERP : l’onglet « Flights »/);
  assert.doesNotMatch(a, /Winrest/);
  // Les deux vues du tableau : « Par heure », d'abord ; « Jour par jour », un jour par ligne ; la recherche vaut pour les deux.
  const choix = v => page.locator('#vp-vues [data-vp-vue="' + v + '"]');
  assert.equal(await choix('heure').getAttribute('aria-pressed'), 'true', '« Par heure », d’abord');
  assert.equal(await page.locator('#vp-tableau thead th').count(), 7);
  const parHeure = await page.locator('#vp-tableau tbody tr').count();
  await choix('jours').click(); await attendre(page, 200);
  assert.equal(await choix('jours').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.vpVue), 'jours', 'le clavier reste sur le choix');
  assert.deepEqual(await page.locator('#vp-tableau thead th').allTextContents(), ['Jour', 'Départs', 'Retours', 'Vols']);
  const jours = await page.locator('#vp-tableau tbody tr').evaluateAll(t => t.map(r => [r.dataset.jour, r.getAttribute('aria-current'), ...[...r.cells].slice(1).map(c => +c.textContent)]));
  assert.equal(jours.length, 3, 'les trois jours du programme');
  const jour = await page.evaluate(() => Sim.jourVols);
  assert.deepEqual(jours.filter(j => j[1] === 'date').map(j => j[0]), [jour], 'la journée montrée est marquée');
  assert.equal(jours.find(j => j[0] === jour)[2], parHeure, 'ses départs sont ceux de « Par heure »');
  assert.match(await page.locator('#vp-compte').textContent(), /^3 jours · \d+ départs · \d+ retours$/);
  assert.equal(L.net(await page.locator('#vp-titre').textContent()), 'Les vols, jour par jour');
  const un = await page.evaluate(() => Sim.dataCourante.find(v => v.sens === 'DEP').id);
  await page.locator('#vp-recherche').fill(un); await attendre(page, 200);
  const trouves = await page.locator('#vp-tableau tbody tr').evaluateAll(t => t.map(r => +r.cells[1].textContent));
  assert.ok(trouves.reduce((x, y) => x + y, 0) >= 1 && trouves.reduce((x, y) => x + y, 0) <= 3, 'la recherche compte ' + un + ' jour par jour');
  await choix('heure').click(); await attendre(page, 200);
  assert.ok(await page.locator('#vp-tableau tbody tr').count() >= 1, '« Par heure » garde la recherche');
  await page.locator('#vp-recherche').fill(''); await attendre(page, 200);
  assert.equal(await page.locator('#vp-tableau tbody tr').count(), parHeure);
  // « Règles d'import » : un bouton ; le panneau s'ouvre à côté de la page, qui reste visible.
  const bouton = page.locator('#vp-regles-btn'), regles = page.locator('#winrest-regles');
  assert.equal(L.net(await bouton.textContent()), 'Règles d’import');
  assert.equal(await regles.isVisible(), false);
  await bouton.click(); await attendre(page, 200);
  assert.equal(await bouton.getAttribute('aria-pressed'), 'true');
  assert.equal(await regles.isVisible(), true);
  const cote = await page.evaluate(() => { const p = document.getElementById('winrest-regles').getBoundingClientRect(), v = document.getElementById('view-vols').getBoundingClientRect(); return p.left >= v.right - 1 && v.width > 400; });
  assert.equal(cote, true, 'à côté de la page, qui reste visible (règle 7)');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'winrest-regles-titre', 'le clavier entre dans le panneau');
  assert.doesNotMatch(await regles.innerText(), /Winrest/);
  // Un geste : un ICAO exclu. Il s'enregistre ; la notification porte « Annuler », qui le défait.
  const exclus = () => page.evaluate(() => Sim.winrest.regles().regles.icaoExclus);
  const avant = await exclus(), champ = '#winrest-regles [data-wr-liste=icaoExclus]';
  await page.fill(champ, 'ZZX'); await page.dispatchEvent(champ, 'change'); await attendre(page, 200);
  assert.deepEqual(await exclus(), ['ZZX'], 'la règle s’enregistre');
  const notif = page.locator('#notifs .notif').filter({ hasText: 'Règles d’import modifiées.' });
  await notif.locator('.notif-annuler').click(); await attendre(page, 200);
  assert.deepEqual(await exclus(), avant, '« Annuler » la défait');
  assert.equal(await page.inputValue(champ), avant.join('\n'), 'le panneau la montre défaite');
  // Un autre geste, défait par ↶ en haut, refait par ↷.
  await page.fill(champ, 'ZZY'); await page.dispatchEvent(champ, 'change'); await attendre(page, 200);
  await page.locator('#btn-annuler').click(); await attendre(page, 200);
  assert.deepEqual(await exclus(), avant, '↶ la défait');
  await page.locator('#btn-retablir').click(); await attendre(page, 200);
  assert.deepEqual(await exclus(), ['ZZY'], '↷ la refait');
  await page.locator('#btn-annuler').click(); await attendre(page, 200);
  // Échap (hors d'un champ) ou « Fermer » ferment le panneau ; le clavier revient au bouton.
  await page.locator('#winrest-regles-titre').focus(); await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.equal(await regles.isVisible(), false, 'Échap le ferme');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'vp-regles-btn');
  await bouton.click(); await page.locator('#winrest-regles-fermer').click(); await attendre(page, 100);
  assert.equal(await regles.isVisible(), false, '« Fermer » le ferme');
  // Le « ? » et les règles : un seul panneau à la fois ; changer de page le ferme.
  await bouton.click(); await page.locator('#page-aide-btn').click(); await attendre(page, 100);
  assert.deepEqual([await regles.isVisible(), await page.locator('#page-aide').isVisible()], [false, true], 'un seul panneau à côté');
  await page.locator('#page-aide-fermer').click();
  await bouton.click(); await nav.aller(page, 'v-planche'); await attendre(page, 200);
  assert.equal(await regles.isVisible(), false, 'une autre page le ferme');
  void vue;
}

/** 6. « Planche retour ». */
async function planche(page) {
  await nav.aller(page, 'v-planche'); await attendre(page, 300);
  await page.evaluate(() => Sim.ateliers.changer(() => { const m = Sim.ateliers.state.materiel;
    m.planche = [{ vol: 'NO101', cie: 'NORD', heure: '09:30', jour: 0, yc: 150 }, { vol: 'SU201', cie: 'SUD', heure: '10:10', jour: 0, bc: 12, yc: 140 }, { vol: 'ES301', cie: 'EST', heure: '11:00', jour: 1 }]; }, 'Une planche fictive.'));
  await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'v-planche'); await attendre(page, 300);
  // Avec des lignes : le budget ; le ✕ de chaque ligne est le geste d'une rangée de tableau (règle 8, PROMPT 45c a).
  const m = await L.mesurer(page, 'v-planche'), croix = await page.locator('#vols-planche [data-pl-action="retirer"]').count();
  assert.equal(croix, 3);
  assert.deepEqual(m.ecart, {}, 'avec trois lignes : ' + L.dire('v-planche', m));
  assert.equal(m.gestes.tableau, croix, 'les ✕ des lignes sont les gestes de leur rangée, et ne comptent pas');
  assert.deepEqual(await page.locator('#vols-planche .planche-table thead th').allTextContents().then(t => t.map(L.net)),
    ['Vol', 'Compagnie', 'Arrivée à l’unité', 'Jour', 'Classes ramenées', 'Retirer'], '6 colonnes');
  // Chaque ligne : cinq cases, chacune avec l'étiquette de sa classe ; cochées là où la classe est ramenée.
  const cases = () => page.locator('#vols-planche tbody tr').evaluateAll(trs => trs.map(t => [...t.querySelectorAll('.pl-classe')].map(l =>
    (l.querySelector('input').checked ? '☑' : '☐') + l.querySelector('.pa-classe[data-cab]').dataset.cab)));
  assert.deepEqual(await cases(), [['☐BC', '☐PC', '☑YC', '☐CREW', '☐SPML'], ['☑BC', '☐PC', '☑YC', '☐CREW', '☐SPML'], ['☐BC', '☐PC', '☐YC', '☐CREW', '☐SPML']]);
  assert.equal(L.net(await page.locator('#vols-planche tbody tr').first().locator('.pa-classe[data-cab="YC"]').textContent()), 'Économie', 'l’étiquette dit la classe');
  const ligne = i => page.evaluate(k => Sim.ateliers.state.materiel.planche[k], i);
  // Décocher : la classe s'efface ; la notification porte « Annuler », qui la rend, avec son nombre.
  await page.locator('#vols-planche tr[data-index="1"] [data-pl-classe="bc"]').uncheck(); await attendre(page, 200);
  assert.equal((await ligne(1)).bc, undefined);
  const notif = page.locator('#notifs .notif').filter({ hasText: 'SU201 ne ramène plus Business.' });
  await notif.locator('.notif-annuler').click(); await attendre(page, 300);
  assert.equal((await ligne(1)).bc, 12, '« Annuler » rend la classe et son nombre');
  assert.equal(await page.locator('#vols-planche tr[data-index="1"] [data-pl-classe="bc"]').isChecked(), true);
  // Cocher : la classe s'écrit (1) ; ↶ le défait.
  await page.locator('#vols-planche tr[data-index="2"] [data-pl-classe="crew"]').check(); await attendre(page, 200);
  assert.equal((await ligne(2)).crew, 1);
  await page.locator('#btn-annuler').click(); await attendre(page, 300);
  assert.equal((await ligne(2)).crew, undefined, '↶ le défait');
  assert.equal(await page.locator('#vols-planche tr[data-index="2"] [data-pl-classe="crew"]').isChecked(), false);
  // La ligne d'état : moins de 12 mots ; « Classes : facultatif… », derrière le « ? ».
  const etat = L.net(await page.locator('#vols-planche .planche-etat').evaluate(p => p.firstChild.textContent));
  assert.equal(etat, 'Planche non utilisée : la simulation prend les départs de la veille.');
  assert.ok(etat.split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length < 12);
  assert.doesNotMatch(await page.locator('#vols-planche').innerText(), /Classes : facultatif/);
  assert.match(await aide(page), /Classes : facultatif\. Vides, le vol ramène le matériel des classes que sa compagnie emporte au départ\./);
  await page.evaluate(() => Sim.ateliers.changer(() => { Sim.ateliers.state.materiel.planche = []; }, 'Planche vidée.'));
}

/** 7. « En direct » : la légende derrière le « ? », à côté de la vue en relief. */
async function direct(page) {
  await nav.aller(page, 'j-plan', { relief: true, panneau: false }); await attendre(page, 1200);
  assert.equal(await page.locator('#direct details, #direct-coin').count(), 0, 'plus de « Légende » à déplier sur la toile');
  assert.equal(await page.locator('#direct-legende').isVisible(), false);
  const b = page.locator('#page-aide-btn'); await b.click(); await attendre(page, 300);
  const lu = await page.evaluate(() => {
    const t = document.getElementById('direct-toile').getBoundingClientRect(), a = document.getElementById('page-aide').getBoundingClientRect();
    return { aCote: a.left >= t.right - 1 && t.width > 400, legende: document.getElementById('direct-legende').checkVisibility(),
      texte: document.getElementById('page-aide').innerText };
  });
  assert.deepEqual([lu.aCote, lu.legende], [true, true], 'la légende, à côté de la vue');
  const t = L.net(lu.texte);
  for (const mot of ['au travail', 'sans travail', 'en pause, en appui ou en chemin', 'repas', 'équipement', 'retour sale', 'un chariot = 50 repas',
    'Les équipes et le nombre de personnes sont ceux de vos réglages', 'Glisser : se déplacer']) assert.ok(t.includes(mot), '« ' + mot + ' » derrière le « ? »');
  await page.keyboard.press('Escape'); await attendre(page, 150);
  assert.equal(await page.locator('#page-aide').isVisible(), false);
}

/** 8. La dette de la charte ne porte plus aucune des six pages. */
function dette() {
  const d = require('./charte-dette.json');
  for (const id of PAGES) assert.equal(d.pages[id], undefined, id + ' n’est plus dans tests/charte-dette.json');
}

/** Un export fictif de l'ERP (onglet « Flights ») : trois jours, dix vols par jour ; avec `ecarter`, chaque jour une livraison
 *  écartée pour chaque raison : un statut exclu, un ICAO exclu, un Flight No exclu, sans repas (un seul Guest type, que la
 *  table ignore), une réserve sans vol. Compagnies, vols et livraisons inventés. */
async function exportErp(ecarter) {
  const lignes = [['Date', 'Delivery No', 'Flight No', 'ICAO', 'ETD', 'Statut', 'Guest type', 'Guest qty']];
  ['2031-03-03', '2031-03-04', '2031-03-05'].forEach((jour, j) => {
    let n = 0;
    const L = (vol, icao, etd, statut, ...types) => { n++; for (const [t, q] of types) lignes.push([T.celluleDate(jour), 'L' + (j + 1) + String(n).padStart(2, '0'), vol, icao, etd, statut, t, q]); };
    L('NR 101', 'NRD', '07:30', 'Delivered', ['ECONOMY', 120], ['BUSINESS', 12]); L('NR 103', 'NRD', '10:15', 'Delivered', ['ECONOMY', 140]);
    L('NR 107', 'NRD', '16:40', 'Delivered', ['ECONOMY', 110], ['CREW', 6]); L('SU 200', 'SDX', '09:00', 'Delivered', ['ECONOMY', 80], ['CREW', 6]);
    L('SU 204', 'SDX', '13:30', 'Delivered', ['ECONOMY', 95]); L('ES 300', 'ESX', '11:00', 'Delivered', ['ECONOMY', 130], ['BUSINESS', 8]);
    L('ES 302', 'ESX', '18:20', 'Delivered', ['ECONOMY', 100]); L('OU 400', 'OUX', '06:50', 'Delivered', ['ECONOMY', 150]);
    L('OU 402', 'OUX', '20:10', 'Delivered', ['ECONOMY', 90]); L('NR 109', 'NRD', '19:00', 'Delivered', ['ECONOMY', 90]);
    if (!ecarter) return;
    L('NR 105', 'NRD', '12:00', 'Cancelled', ['ECONOMY', 50]); L('ZZ 900', 'ZZX', '08:00', 'Delivered', ['ECONOMY', 60]);
    L('NR 999', 'NRD', '15:00', 'Delivered', ['ECONOMY', 40]); L('ES 309', 'ESX', '21:00', 'Delivered', ['BÉBÉ', 3]);
    L('OST RESERVE', 'OSX', '05:30', 'Delivered', ['ECONOMY', 5]);
  });
  return Buffer.from(await Z.compresser(T.ecrireClasseur([{ nom: 'Summary', lignes: [['Export fictif']] }, { nom: 'Flights', lignes }])));
}
/** Les règles d'import de l'export fictif : un ICAO et un Flight No exclus, les codes des compagnies fictives. */
const REGLES_ERP = { icaoExclus: ['ZZX'], flightNoExclus: ['NR 999'], compagnies: { NRD: 'NORD', SDX: 'SUD', ESX: 'EST', OUX: 'OUEST' } };

/** 10. « Programme des vols » juste après l'import d'un export de l'ERP (retouche 45b.1 d). */
async function rapportImport(page, theme) {
  await nav.aller(page, 'v-programme'); await attendre(page, 300);
  await page.evaluate(r => Sim.winrest.enregistrer({ ...Sim.winrest.regles().regles, ...r }), REGLES_ERP);
  const importer = async (nom, ecarter) => {
    await page.locator('#imp-vols').setInputFiles({ name: nom, mimeType: XLSX, buffer: await exportErp(ecarter) });
    if (await page.locator('dialog.question[open]').waitFor({ timeout: 3000 }).then(() => true, () => false)) await nav.repondre(page);
    await page.waitForFunction(n => document.getElementById('source-label').textContent === n, nom); await attendre(page, 400);
  };
  const ligne = async () => L.net(await page.locator('#winrest-ligne-texte').textContent());
  const bouton = page.locator('#vp-rapport-btn'), panneau = page.locator('#winrest-rapport-panneau');
  const ouverts = async () => [await panneau.isVisible(), await page.locator('#winrest-regles').isVisible(), await page.locator('#page-aide').isVisible()];
  await importer('export-erp-fictif.xlsx', true);
  // Le budget, juste après l'import ; la fenêtre ne défile pas.
  const m = await L.mesurer(page, 'v-programme');
  assert.deepEqual(m.ecart, {}, theme + ', juste après l’import de l’ERP : ' + L.dire('v-programme', m));
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, 'la fenêtre ne défile pas');
  // Du rapport, la page garde une ligne de moins de 12 mots, et « Voir le rapport ».
  assert.equal(await ligne(), 'Rapport d’import : 30 vols gardés, 15 livraisons écartées.');
  assert.ok(nMots(await ligne()) < 12, 'moins de 12 mots');
  assert.equal(L.net(await bouton.textContent()), 'Voir le rapport');
  assert.equal(await bouton.isVisible(), true);
  assert.equal(await page.locator('#view-vols .wr-totaux, #view-vols .wr-bloc, #view-vols details').count(), 0, 'le rapport n’est plus dans la page');
  assert.deepEqual(await ouverts(), [false, false, false]);
  // « Voir le rapport » : le panneau à côté ; la page reste visible ; le clavier y entre.
  await bouton.click(); await attendre(page, 200);
  assert.equal(await bouton.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await ouverts(), [true, false, false]);
  const cote = await page.evaluate(() => { const p = document.getElementById('winrest-rapport-panneau').getBoundingClientRect(), v = document.getElementById('view-vols').getBoundingClientRect(); return p.left >= v.right - 1 && v.width > 400; });
  assert.equal(cote, true, 'à côté de la page, qui reste visible (règle 7)');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'winrest-rapport-titre', 'le clavier entre dans le panneau');
  // Rien ne s'y replie : chaque liste a son titre, et le panneau se lit en défilant.
  assert.equal(await panneau.locator('details, summary, [aria-expanded]').count(), 0, 'rien ne se replie');
  assert.deepEqual(await panneau.locator('[data-wr-liste-rapport] > h3').allTextContents().then(t => t.map(L.net)),
    ['Vols gardés par jour et par compagnie (12)', 'Livraisons écartées (15)', 'Points à vérifier (0)', 'Guest types ignorés (1)',
      'Réserves fondues (0)', 'vol_id suffixés (0)', 'Vols fictifs créés (0)']);
  assert.ok(await panneau.evaluate(p => p.scrollHeight > p.clientHeight), 'le panneau défile');
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, 'la fenêtre, non');
  assert.ok(await panneau.locator('table').evaluateAll(t => t.every(x => x.rows[0].cells.length <= 7)), 'sept colonnes au plus');
  // Chaque raison d'écarter, dans sa liste ; le classeur du rapport, dans le panneau.
  assert.deepEqual(await panneau.locator('[data-wr-liste-rapport="ecartees"] tbody tr').evaluateAll(t => [...new Set(t.map(r => r.cells[3].textContent))].sort()),
    ['Flight No exclu', 'ICAO exclu', 'réserve sans vol', 'sans repas', 'statut « Cancelled »']);
  assert.equal(L.net(await panneau.locator('[data-wr-action="rapport-classeur"]').textContent()), 'Télécharger le rapport (Excel)');
  // Un seul panneau à la fois : « Règles d'import », puis le « ? », le ferment ; « Voir le rapport » les ferme.
  await page.locator('#vp-regles-btn').click(); await attendre(page, 150);
  assert.deepEqual(await ouverts(), [false, true, false], '« Règles d’import » ferme le rapport');
  assert.equal(await bouton.getAttribute('aria-pressed'), 'false');
  await bouton.click(); await attendre(page, 150);
  assert.deepEqual(await ouverts(), [true, false, false], '« Voir le rapport » ferme les règles');
  await page.locator('#page-aide-btn').click(); await attendre(page, 150);
  assert.deepEqual(await ouverts(), [false, false, true], 'le « ? » ferme le rapport');
  await bouton.click(); await attendre(page, 150);
  assert.deepEqual(await ouverts(), [true, false, false], '« Voir le rapport » ferme le « ? »');
  // Échap ou « Fermer » le ferment ; le clavier revient au bouton.
  await page.keyboard.press('Escape'); await attendre(page, 100);
  assert.deepEqual(await ouverts(), [false, false, false], 'Échap le ferme');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'vp-rapport-btn');
  await bouton.click(); await page.locator('#winrest-rapport-fermer').click(); await attendre(page, 100);
  assert.equal(await panneau.isVisible(), false, '« Fermer » le ferme');
  // Aussi longtemps qu'avant : une autre page ferme le panneau ; au retour, la ligne est là, et le bouton le rouvre.
  await bouton.click(); await nav.aller(page, 'v-planche'); await attendre(page, 200);
  assert.equal(await panneau.isVisible(), false, 'une autre page le ferme');
  await nav.aller(page, 'v-programme'); await attendre(page, 300);
  assert.equal(await ligne(), 'Rapport d’import : 30 vols gardés, 15 livraisons écartées.', 'la ligne reste');
  await bouton.click(); await attendre(page, 150);
  assert.equal(await panneau.isVisible(), true);
  await page.locator('#winrest-rapport-fermer').click();
  // Un import sans rien d'écarté : la ligne le dit, « Voir le rapport » reste ; le budget tient.
  await importer('export-erp-sans-ecart.xlsx', false);
  assert.equal(await ligne(), 'Rapport d’import : 30 vols gardés, aucune livraison écartée.');
  assert.equal(await bouton.isVisible(), true, '« Voir le rapport » reste');
  const m2 = await L.mesurer(page, 'v-programme');
  assert.deepEqual(m2.ecart, {}, theme + ', après un import sans écart : ' + L.dire('v-programme', m2));
  // ↶ défait l'import : le rapport ne dit plus vrai, la ligne s'en va.
  await page.locator('#btn-annuler').click(); await attendre(page, 300);
  assert.equal(await page.locator('#winrest-ligne').isVisible(), false, '↶ retire la ligne');
  assert.equal(await page.locator('#source-label').textContent(), 'export-erp-fictif.xlsx', 'les vols d’avant sont revenus');
}

/** 9. Le résultat d'une journée : celui de la base, à l'octet près. */
async function resultat(page, unite) {
  const r = await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat));
  assert.equal(empreinte(JSON.parse(r)), BASE_80B61D5[unite], unite + ' : le résultat de la journée est celui de 80b61d5');
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    dette();
    for (const theme of ['clair', 'sombre']) {
      const { page, erreurs, site } = await ouvrir(browser, 'fictive', theme);
      await resultat(page, 'fictive');
      await budget(page, theme, 'fictive');
      await commandes(page, theme);
      await vols(page);
      await stocks(page);
      await programme(page);
      await planche(page);
      await direct(page);
      await rapportImport(page, theme);
      await cinqRetirees(page, theme, 'fictive');
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    {
      const { page, erreurs, site } = await ouvrir(browser, 'grande', 'clair');
      await resultat(page, 'grande');
      await budget(page, 'clair', 'grande');
      await cinqRetirees(page, 'clair', 'grande');
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    console.log('six-pages-charte-browser : ok');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e); process.exit(1); });
