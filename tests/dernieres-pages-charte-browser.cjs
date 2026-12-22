/* Évolution 35 (PROMPT 45c) — les dernières pages qui avaient une dette tiennent le budget de la charte : « Services et
 * équipes » et ses deux fiches, « Chemins », « Réglages », « Contrôles », « Fichiers » ; rien de ce qui se repliait ne
 * se perd.
 *
 * Sur l'unité fictive et sur la grande unité fictive, un programme daté fictif de trois jours, à 1 366 × 768, dans les
 * deux thèmes :
 *   1. chaque page, chaque fiche, chaque onglet et chaque vue tient le budget de la règle 8 (la mesure de
 *      tests/charte-budget-browser.cjs), sans dette ; la fenêtre ne défile pas ;
 *   2. chaque page s'utilise : tout ce qui se clique ou se remplit, à l'écran, s'atteint à la souris (au besoin en
 *      faisant défiler sa zone), et rien n'a 0 px de haut ;
 *   3. « Services et équipes » : la liste est plate, « + Ajouter un service » ouvre ses champs à la place de la fiche ;
 *      la fiche a trois onglets, « Équipes · Temps par vol · Réglages avancés », plus rien ne se replie ; « Effectif de
 *      ses équipes » tient sur une ligne ; chaque chose qui se repliait se retrouve (un onglet, une liste de choix, le
 *      « ? ») ; les alertes tiennent sur une ligne ; l'onglet vaut pour la visite ; un lien venu d'ailleurs (Chemins,
 *      Contrôles, « Aller à… », une ancienne page) ouvre le bon onglet ;
 *   4. la fiche d'une équipe : la grille « Ce qu'elle prépare » reste, une case à la fois (les noms des compagnies et
 *      des classes, en tête, sont des étiquettes) ; « Dans l'ordre : » est une ligne de texte, sans rien à cliquer ; plus
 *      rien ne se replie (« Plus de réglages », « Arrêt programmé », « n réglages ne jouent pas ici ») ; ce qui en sort
 *      est derrière le « ? » ;
 *   5. « Chemins » : la phrase de la page ; « Points à regarder ici » ne se déplie plus — une ligne « N points à
 *      regarder sur les chemins. » et « Les voir dans Contrôles → » ; chacun de ses points est dans « Contrôles », avec
 *      un bouton qui ramène au bon endroit (règle 4) ; sans point, pas de ligne ; « + Ajouter un chemin » est un bouton,
 *      qui ouvre ses champs à la place de la fiche ; la liste est plate ; la fiche a trois vues, « Schéma · Qui le suit ·
 *      Commandes retirées » ; les deux phrases sous le schéma sont derrière le « ? » ; un lien venu d'ailleurs ouvre la
 *      bonne vue ;
 *   6. « Réglages » : la phrase de la page tient en moins de douze mots, celles d'avant sont derrière le « ? » ; les dix
 *      sections tiennent le budget, sans écart, réglages éteints puis allumés (PROMPT 45d : plus
 *      aucune borne à part ; ce que disaient les sections, la souris et la règle 19 : tests/reglages-sections-browser.cjs) ;
 *      « Contrôles » : la phrase de la page tient en moins de douze mots, celle d'avant est derrière le « ? » ; « N autres
 *      informations » ne se déplie plus, tous les points se lisent, chaque colonne défile dans sa zone ; leurs textes
 *      sont ceux du registre ; sans point bloquant, la page tient encore le budget ;
 *   7. « Fichiers » : la phrase de la page ; deux vues, « Sauvegarde » et « Classeurs Excel » ; « Sauvegarde » : les quatre
 *      boutons, trois rangées (la dernière sauvegarde, la place prise, ce que l'outil garde), une ligne d'alerte de moins
 *      de douze mots, la version servie ; un seul « ? », de 150 mots au plus (PROMPT 62 b : de quoi choisir entre les
 *      quatre boutons et les classeurs, l'avertissement sur le plan réel ; le reste est dans docs/TRACER_L_UNITE.md,
 *      section 9) ; « Classeurs Excel » : le même tableau, un classeur vide est un lien, « Importer »
 *      et « Exporter » des boutons de rangée, une phrase de moins de douze mots ; un lien venu d'ailleurs ouvre les
 *      classeurs ; la vue vaut pour la visite ;
 *   9. tests/charte-dette.json ne porte plus aucune page (`pages` est vide) ;
 *  10. le résultat d'une journée est celui de la base du prompt (9950d91), à l'octet près.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), crypto = require('node:crypto'), fs = require('node:fs');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const nMots = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;

/** Les pages du prompt, et les fiches qui avaient leur dette. */
const PAGES = ['mu-services', 'mu-flux', 'rg-simulation', 'mu-pas', 'u-sauvegarde', 'fiche-service', 'fiche-equipe'];
/** Le résultat d'une journée (Sim.ateliers.resultat) à la base du prompt, 9950d91 : l'unité fictive, la grande. */
const BASE_9950D91 = {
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

/** Les notifications du coin ne couvrent rien pendant qu'on mesure. */
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif-fermer').forEach(b => b.click()));

/** Mesurer `id` : rien ne dépasse ; la fenêtre ne défile pas. */
async function auBudget(page, id, ou) {
  const m = await L.mesurer(page, id);
  assert.deepEqual(m.ecart, {}, ou + ' : ' + L.dire(id, m));
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1), true, ou + ' : la fenêtre ne défile pas');
  return m;
}

/**
 * 2. Tout ce qui se clique ou se remplit, dans `zone` et à l'écran, s'atteint à la souris : sa zone défile jusqu'à lui,
 * il a une taille, et le point au milieu de lui est à lui (ou à son libellé). Rend ce qui ne s'atteint pas.
 */
async function atteignable(page, zone, ou) {
  const r = await page.evaluate(zone => {
    const z = document.querySelector(zone); if (!z) return { n: 0, rate: ['zone introuvable : ' + zone] };
    const gestes = [...z.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary')]
      .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert], #notifs'));
    const rate = [];
    for (const e of gestes) {
      e.scrollIntoView({ block: 'center', inline: 'center' });
      const b = e.getBoundingClientRect();
      if (b.height < 1 || b.width < 1) { rate.push('0 px : ' + (e.textContent || e.name || e.outerHTML.slice(0, 60)).trim().slice(0, 60)); continue; }
      const x = Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
      const h = document.elementFromPoint(x, y);
      const a = h && (e.contains(h) || h.contains(e) || (e.closest('label') && e.closest('label') === h.closest('label')) || (e.labels && [...e.labels].some(l => l.contains(h))));
      if (!a) rate.push('couvert : ' + (e.textContent || e.name || e.outerHTML.slice(0, 60)).trim().slice(0, 60) + ' par ' + (h ? h.tagName + '.' + String(h.className).slice(0, 40) : 'rien'));
    }
    return { n: gestes.length, rate };
  }, zone);
  assert.deepEqual(r.rate, [], ou + ' : tout s’atteint à la souris (' + r.n + ' gestes)');
  return r.n;
}

/** Le texte du « ? » de la page, ouvert puis refermé. */
async function aide(page) {
  await page.locator('#page-aide-btn').click(); await attendre(page, 200);
  const t = L.net(await page.locator('#page-aide').innerText());
  await page.locator('#page-aide-btn').click(); await attendre(page, 100);
  return t;
}

/* ---- « Services et équipes » --------------------------------------------------------------------------------------- */

const ONGLETS_SERVICE = [['equipes', 'Équipes'], ['temps', 'Temps par vol'], ['avance', 'Réglages avancés']];
const onglets = page => page.locator('#mu-services .se-fiche [data-se-onglet]').evaluateAll(bs => bs.map(b => [b.dataset.seOnglet, b.textContent.trim(), b.getAttribute('aria-pressed')]));
const choisir = async (page, k) => { await page.locator(`#mu-services [data-se-onglet="${k}"]`).click(); await attendre(page, 200); };

/** 1, 2. La page, chaque service, chacun de ses onglets ; « Ajouter un service ». */
async function budgetServices(page, ou, verifierAtteinte) {
  await nav.aller(page, 'mu-services'); await attendre(page, 300); await sansNotifs(page);
  const m = await auBudget(page, 'mu-services', ou + ', Services et équipes');
  assert.ok(m.listes.some(l => /se-liste : \d+ rangées/.test(l)), ou + ' : la liste des services est une liste plate : ' + JSON.stringify(m.listes));
  const ids = await page.locator('#mu-services .se-liste [data-mu-choisir]').evaluateAll(bs => bs.map(b => b.dataset.muChoisir));
  let vus = 0;
  for (const id of ids) {
    await nav.service(page, id);
    const os = await onglets(page);
    assert.ok(os.length >= 1, id + ' : au moins un onglet');
    assert.deepEqual(os.map(o => o[1]), ONGLETS_SERVICE.filter(([k]) => os.some(o => o[0] === k)).map(o => o[1]), id + ' : les onglets, dans l’ordre');
    for (const [k] of os) {
      await choisir(page, k);
      // (Le détail de « n réglages ne jouent pas ici » reste dans la page, caché : le « ? » le lit. Ce qui se voit compte.)
      assert.equal(await page.locator('#mu-services .se-fiche details:visible').count(), 0, id + ' › ' + k + ' : rien ne se replie');
      await auBudget(page, 'fiche-service', ou + ', ' + id + ' › ' + k);
      if (verifierAtteinte) await atteignable(page, '#mu-services', ou + ', ' + id + ' › ' + k);
      vus++;
    }
  }
  assert.ok(vus >= ids.length + 4, vus + ' onglets mesurés');
  await nav.ajouterService(page);
  assert.equal(await page.locator('#mu-services .se-fiche').getAttribute('data-se-vue'), 'ajout');
  await auBudget(page, 'mu-services', ou + ', Ajouter un service');
  if (verifierAtteinte) await atteignable(page, '#mu-services', ou + ', Ajouter un service');
  await page.locator('#mu-services [data-se-retour]').click(); await attendre(page, 200);
}

/** 3. Ce qui se repliait se retrouve ; les alertes tiennent sur une ligne ; l'onglet vaut pour la visite. */
async function services(page) {
  await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'mu-services'); await attendre(page, 300);
  // La phrase de la page ; le lien « Tous les temps par vol : Commandes → », en tête de page, mène au récap des temps.
  assert.equal(L.net(await page.locator('#view-intro').innerText()), 'Chaque service : ses équipes et ce qu’elles préparent.');
  const lien = page.locator('.at-actions .se-vers-temps');
  assert.equal(L.net(await lien.innerText()), 'Tous les temps par vol : Commandes →');
  // « + Ajouter un service » (se dépliait) : un bouton ; les mêmes champs, à la place de la fiche, et « Créer ».
  assert.equal(L.net(await page.locator('#mu-services .se-liste > button:first-child').innerText()), '+ Ajouter un service');
  await nav.ajouterService(page);
  assert.deepEqual(await page.locator('#mu-services .se-fiche [data-mu-nouveau] [name]').evaluateAll(es => es.map(e => e.name)), ['nom', 'parent', 'genre']);
  assert.equal(L.net(await page.locator('#mu-services .se-fiche [data-mu-nouveau] [type=submit]').innerText()), 'Créer');
  // « Ses équipes » (se dépliait) : l'onglet « Équipes », le tableau, « + Ajouter une équipe », et « Effectif de ses
  // équipes » (se dépliait) sur une ligne, avec sa liste de choix.
  await nav.service(page, 'cuisine');
  assert.deepEqual(await onglets(page), [['equipes', 'Équipes', 'true'], ['temps', 'Temps par vol', 'false'], ['avance', 'Réglages avancés', 'false']]);
  assert.equal(await page.locator('#mu-services [data-se-corps=equipes] .se-equipes tbody tr').count() > 0, true, 'le tableau de ses équipes');
  assert.equal(await page.locator('#mu-services [data-se-corps=equipes] [data-mu-action=equipe]').isVisible(), true, '« + Ajouter une équipe »');
  const eff = await page.locator('#mu-services .se-effectif').evaluate(p => { const l = p.querySelector('label'), s = p.querySelector('select');
    const a = l.getBoundingClientRect(), b = s.getBoundingClientRect();
    return { texte: l.firstChild.textContent.trim(), choix: [...s.options].map(o => o.value), uneLigne: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 12 && b.left > a.left }; });
  assert.deepEqual(eff, { texte: 'Effectif de ses équipes', choix: ['calcule', 'fixe', 'impose'], uneLigne: true });
  // Ce que disaient ses cases, derrière le « ? » ; un choix se fait, et se défait d'un « Annuler ». Depuis l'évolution 49 (c),
  // une phrase d'abord : ce que le service choisit, et que l'équipe peut faire autrement (« Personnes », dans sa fiche).
  assert.match(await aide(page), /Effectif de ses équipes Le service choisit pour toutes ses équipes .*« Personnes ».*Calculé : .*Constant : ses équipes gardent le nombre de personnes saisi.*Imposé \(essai\)/);
  const avant = await page.evaluate(() => (Sim.ateliers.state.effectifs || {}).cuisine);
  await nav.choisirEffectif(page, 'cuisine', 'fixe');
  assert.equal(await page.evaluate(() => Sim.ateliers.state.effectifs.cuisine), 'fixe');
  await page.locator('#btn-annuler').click(); await attendre(page, 300);
  assert.equal(await page.evaluate(() => (Sim.ateliers.state.effectifs || {}).cuisine), avant, '« Annuler » le défait');
  // « Ses temps par vol » (se dépliait) : l'onglet « Temps par vol » ; « Réglages avancés » (se dépliait) : le sien.
  await choisir(page, 'temps');
  assert.equal(await page.locator('#mu-services [data-se-corps=temps] [data-rg-champ=heures]').first().isVisible(), true, 'ses temps par vol');
  await choisir(page, 'avance');
  for (const s of ['[data-mu-encadrement]', '.se-rattache', '[data-mu-action=supprimer]', '[data-mu-action=plan]'])
    assert.equal(await page.locator('#mu-services [data-se-corps=avance] ' + s).first().isVisible(), true, 'Réglages avancés : ' + s);
  // Les petites notes de ses champs, derrière le « ? ».
  assert.match(await aide(page), /Superviseurs \/ coordinateurs présents dans le service, hors production/);
  // L'onglet vaut pour la visite : un autre service garde « Réglages avancés » ; une autre page, et l'on revient sur « Équipes ».
  await nav.service(page, 'dotation');
  assert.equal((await onglets(page)).find(o => o[2] === 'true')[0], 'avance', 'un autre service garde l’onglet choisi');
  await nav.aller(page, 'j-chiffres'); await nav.service(page, 'dotation');
  assert.equal((await onglets(page)).find(o => o[2] === 'true')[0], 'equipes', 'une autre visite rouvre sur « Équipes »');
  // L'armement : « n réglages ne jouent pas ici » (se dépliait) devient une ligne ; son détail, derrière le « ? ».
  await nav.service(page, 'armement'); await choisir(page, 'temps');
  assert.match(L.net(await page.locator('#mu-services [data-se-corps=temps] .fa-ligne').innerText()), /^\d+ réglages? ne jou\w+ pas ici\.$/);
  assert.match(await aide(page), /ne jouent pas ici .*Ce service travaille par compagnie : ses temps par classe ne sont pas lus\./);
  // La plonge : « L'arrivée des retours » (se dépliait), derrière le « ? » ; la boucle du matériel, un lien.
  await nav.service(page, 'plonge'); await choisir(page, 'equipes');
  assert.equal(L.net(await page.locator('#mu-services .at-materiel-renvoi').innerText()), 'Boucle du matériel et retours : Réglages →');
  assert.match(await aide(page), /La plonge/);
  // Les alertes, chacune sur une ligne de moins de douze mots, avec leur lien ; leur détail derrière le « ? ».
  for (const id of ['prepa', 'armement', 'appros', 'local-mvez9n7o-42v2y']) {
    if (!(await page.locator(`#mu-services .se-liste [data-mu-choisir="${id}"]`).count())) continue;
    await nav.service(page, id);
    const lignes = await page.locator('#mu-services .se-fiche .se-alerte, #mu-services .se-fiche .mu-afaire li, #mu-services .se-fiche .mu-chaine-bloc > p, #mu-services .se-fiche .mu-hors-flux p')
      .evaluateAll(ls => ls.filter(l => l.getClientRects().length).map(l => l.innerText.replace(/\s+/g, ' ').trim()));
    for (const t of lignes) assert.ok(nMots(t) < 12, id + ' : « ' + t + ' » tient en moins de douze mots');
  }
}

/** 3. Un lien venu d'ailleurs ouvre le bon onglet. */
async function liensVersServices(page) {
  // Depuis « Chemins » : « Ses temps par vol → », sur l'étape d'un service.
  await nav.aller(page, 'mu-flux'); await attendre(page, 300);
  await page.locator('#mu-flux .ch-liste [data-mu-flux-choisir]').first().click(); await nav.sectionChemin(page, 'schema'); await attendre(page, 300);
  await page.locator('#mu-flux [data-mu-graphe] [data-noeud="cuisine"]').first().click(); await attendre(page, 300);
  const t = page.locator('#mu-flux [data-ch-temps]').first();
  const svc = await t.getAttribute('data-ch-temps');
  await t.click(); await attendre(page, 400);
  assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, Sim.unite.choisi]), ['mu-services', svc]);
  assert.equal((await onglets(page)).find(o => o[2] === 'true')[0], 'temps', 'depuis Chemins : l’onglet « Temps par vol »');
  // Depuis « Contrôles » : « Vos services et leurs équipes » ouvre la fiche d'un service, sur « Équipes ».
  await nav.aller(page, 'mu-pas'); await attendre(page, 300);
  const b = page.locator('#mu-pas [data-ct-aller][data-ct-page="mu-services"]').first();
  await b.click(); await attendre(page, 400);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-services');
  const vue = await page.locator('#mu-services .se-fiche').getAttribute('data-se-vue');
  if (vue === 'service') assert.equal((await onglets(page)).find(o => o[2] === 'true')[0], 'equipes', 'depuis Contrôles : l’onglet « Équipes »');
  else assert.equal(vue, 'equipe', 'depuis Contrôles : la fiche de l’équipe');
  // Une ancienne page (« Horaires des équipes ») : l'onglet « Équipes ».
  await nav.service(page, 'cuisine'); await choisir(page, 'avance');
  await nav.aller(page, 'j-chiffres');
  await page.evaluate(() => { const x = document.createElement('button'); x.id = 'dp-vieux'; x.dataset.page = 'at-recap'; x.textContent = 'Horaires'; document.querySelector('#view-title').after(x); });
  await page.locator('#dp-vieux').click(); await attendre(page, 300);
  await page.evaluate(() => document.getElementById('dp-vieux').remove());
  assert.equal((await onglets(page)).find(o => o[2] === 'true')[0], 'equipes', 'une ancienne page : l’onglet « Équipes »');
  // « Aller à… » : une équipe ouvre sa fiche ; un service, sa fiche.
  await nav.aller(page, 'j-chiffres');
  await page.keyboard.press('Control+k'); await page.waitForSelector('dialog.palette [role=option]');
  await page.keyboard.type('Plonge soir'); await attendre(page, 200);
  await page.locator('dialog.palette [role=option]').filter({ hasText: 'Plonge soir' }).first().click(); await attendre(page, 300);
  assert.equal(await page.locator('#mu-services .se-fiche').getAttribute('data-se-vue'), 'equipe', '« Aller à… » ouvre la fiche de l’équipe');
}

/* ---- la fiche d'une équipe ----------------------------------------------------------------------------------------- */

/** 1, 2. La fiche de chaque équipe, comme elle s'ouvre. */
async function budgetEquipes(page, ou, verifierAtteinte) {
  const ids = await page.evaluate(() => Sim.ateliers.state.ateliers.map(a => a.id));
  let vues = 0;
  for (const id of ids) {
    await nav.equipe(page, id); await sansNotifs(page);
    if (await page.locator('#mu-services .se-fiche').getAttribute('data-se-vue') !== 'equipe') continue;
    assert.equal(await page.locator('#mu-services .se-fiche details:visible').count(), 0, ou + ', ' + id + ' : rien ne se replie');
    await auBudget(page, 'fiche-equipe', ou + ', équipe ' + id);
    if (verifierAtteinte) await atteignable(page, '#mu-services', ou + ', équipe ' + id);
    vues++;
  }
  assert.ok(vues >= Math.min(ids.length, 10), vues + ' fiches d’équipe mesurées');
}

/** 4. La fiche d'une équipe : la grille reste, case par case ; « Dans l'ordre » est une ligne de texte ; ce qui se
 *  repliait se retrouve (« Plus de réglages », « Arrêt programmé », « n réglages ne jouent pas ici », le « ? » du
 *  handling). */
async function equipes(page) {
  await nav.aller(page, 'j-chiffres');
  await nav.equipe(page, 'cu1');
  const f = '#mu-services .se-equipe';
  assert.equal(L.net(await page.locator(f + ' .mu-question').innerText()), 'Ce qu’elle prépare : cochez ses commandes.');
  assert.equal(await page.locator(f + ' table.mu-grille [data-mu-cocher]').count() > 5, true, 'la grille « Ce qu’elle prépare » reste');
  assert.equal(await page.locator(f + ' .mu-grille button, ' + f + ' [data-mu-ligne], ' + f + ' [data-mu-col]').count(), 0, 'plus de bouton qui coche toute une rangée ou une colonne');
  assert.deepEqual(await page.locator(f + ' .mu-grille thead .se-etiquette').evaluateAll(es => es.map(e => e.textContent.trim())), ['BC', 'PC', 'YC', 'CREW', 'SPML'], 'les classes : des étiquettes');
  assert.ok(await page.locator(f + ' .mu-grille tbody .se-etiquette').count() >= 4, 'les compagnies : des étiquettes');
  // Une case se coche, une seule ; « Annuler » la défait.
  const libre = page.locator(f + ' td.mu-c:not(.ailleurs) [data-mu-cocher]:not(:disabled):not(:checked)').first();
  const cmd = await libre.getAttribute('data-mu-cocher');
  const avant = await page.evaluate(() => JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === 'cu1').lots));
  await page.locator(f + ` [data-mu-cocher="${cmd}"]`).click(); await attendre(page, 300);
  const apres = await page.evaluate(() => Sim.ateliers.state.ateliers.find(a => a.id === 'cu1').lots.flat());
  assert.ok(apres.includes(cmd) && apres.length === JSON.parse(avant).flat().length + 1, 'une case coche une commande, une seule');
  await page.locator('#btn-annuler').click(); await attendre(page, 300);
  assert.equal(await page.evaluate(() => JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === 'cu1').lots)), avant, '« Annuler » la défait');
  // « Dans l'ordre : » : une ligne de texte, rien à cliquer ; « cliquez une commande pour voir son chemin » est partie.
  const ordre = page.locator(f + ' .mu-ordre');
  assert.match(L.net(await ordre.innerText()), /^Dans l’ordre : .+\.$/);
  assert.equal(await ordre.locator('button, a, [data-mu-chemin]').count(), 0, 'rien à cliquer');
  assert.ok(nMots(await ordre.innerText()) < 12, 'une ligne de moins de douze mots');
  assert.doesNotMatch(await page.locator('#mu-services .se-fiche').innerText(), /cliquez une commande pour voir son chemin/);
  // Ce qui se repliait : « Plus de réglages » et « Arrêt programmé », des titres, leurs réglages dessous.
  assert.match(L.net(await page.locator(f + ' section.mu-plus > h3').innerText()), /^Plus de réglages/);
  // (Évolution 49 b : « Présence au contrat » ne se montre qu'avec une valeur ; la ligne « Différent des Réglages » à sa place.)
  for (const s of ['[data-at-action=cond-ajouter]', '.se-exceptions', '[data-at-action=pause-ajouter]'])
    assert.equal(await page.locator(f + ' ' + s).first().isVisible(), true, 'Plus de réglages : ' + s);
  assert.match(L.net(await page.locator(f + ' section.at-arrets > h4').innerText()), /^Arrêt programmé/);
  // Le « ? » de la page dit ce qui est sorti de la fiche : comment se fait l'ordre, ce qu'est un arrêt programmé.
  const a1 = await aide(page);
  assert.match(a1, /La fiche de « Cuisine froide nuit »/);
  assert.match(a1, /Ce qu’elle prépare Cochez ses commandes une à une ; l’ordre suit les départs, la plus pressée d’abord\./);
  assert.match(a1, /Arrêt programmé Les pauses de l’équipe sont déjà prises en compte plus haut\./);
  // La plonge : « n réglages ne jouent pas ici » (se dépliait), une ligne ; chaque réglage et sa raison, derrière le « ? ».
  await nav.equipe(page, 'pl1');
  const nj = L.net(await page.locator(f + ' .nj-ligne').innerText());
  assert.match(nj, /^\d+ réglages? ne jou\w+ pas ici\.$/);
  assert.ok((await aide(page)).includes(nj.replace(/\.$/, '')), 'son détail, derrière le « ? »');
  // Le handling : son « ? » (comment il charge les vols) est derrière celui de la page.
  await nav.equipe(page, 'h');
  assert.match(await aide(page), /strictement dans l’ordre des départs/);
}

/* ---- « Chemins » --------------------------------------------------------------------------------------------------- */

const VUES_CHEMIN = [['schema', 'Schéma'], ['suivi', 'Qui le suit'], ['retirees', 'Commandes retirées']];
const vuesChemin = page => page.locator('#mu-flux .ch-fiche [data-ch-onglet]').evaluateAll(bs => bs.map(b => [b.dataset.chOnglet, b.textContent.trim(), b.getAttribute('aria-pressed')]));

/** 1, 2. Chaque chemin, chacune de ses vues, une étape choisie ; « Ajouter un chemin ». */
async function budgetChemins(page, ou, verifierAtteinte) {
  await nav.aller(page, 'mu-flux'); await attendre(page, 300); await sansNotifs(page);
  const m = await auBudget(page, 'mu-flux', ou + ', Chemins');
  assert.ok(m.listes.some(l => /ch-liste : \d+ rangées/.test(l)), ou + ' : la liste des chemins est une liste plate : ' + JSON.stringify(m.listes));
  const ids = await page.locator('#mu-flux .ch-liste [data-mu-flux-choisir]').evaluateAll(bs => bs.map(b => b.dataset.muFluxChoisir));
  let vues = 0;
  for (const id of ids) {
    await page.locator(`#mu-flux .ch-liste [data-mu-flux-choisir="${id}"]`).click(); await attendre(page, 300);
    for (const [k] of VUES_CHEMIN) {
      await nav.sectionChemin(page, k); await sansNotifs(page);
      assert.equal(await page.locator('#mu-flux details:visible').count(), 0, id + ' › ' + k + ' : rien ne se replie');
      await auBudget(page, 'mu-flux', ou + ', chemin ' + id + ' › ' + k);
      if (verifierAtteinte) await atteignable(page, '#mu-flux', ou + ', chemin ' + id + ' › ' + k);
      vues++;
    }
    // Une étape choisie : son tableau, sous le schéma.
    await nav.sectionChemin(page, 'schema');
    await page.locator('#mu-flux [data-mu-graphe] [data-noeud]').first().click(); await attendre(page, 300);
    await auBudget(page, 'mu-flux', ou + ', chemin ' + id + ' › une étape');
    if (verifierAtteinte) await atteignable(page, '#mu-flux', ou + ', chemin ' + id + ' › une étape');
  }
  assert.ok(vues >= 6, vues + ' vues mesurées');
  await nav.ajouterChemin(page);
  assert.equal(await page.locator('#mu-flux .ch-fiche').getAttribute('data-ch-vue'), 'ajout');
  await auBudget(page, 'mu-flux', ou + ', Ajouter un chemin');
  if (verifierAtteinte) await atteignable(page, '#mu-flux', ou + ', Ajouter un chemin');
  await page.locator('#mu-flux [data-ch-retour]').click(); await attendre(page, 200);
}

/** 5. « Chemins » : la phrase, la ligne des points (et chacun dans « Contrôles »), l'ajout, la liste, les trois vues. */
async function chemins(page) {
  await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'mu-flux'); await attendre(page, 300);
  assert.equal(L.net(await page.locator('#view-intro').innerText()), 'Chaque chemin : ses étapes et les commandes qui le suivent.');
  // « Points à regarder ici » (se dépliait) : une ligne, sans repli, et son lien vers « Contrôles ».
  const ligne = page.locator('#at-anomalies');
  assert.equal(await ligne.evaluate(e => e.tagName), 'P', 'une ligne, pas une section à déplier');
  const n = await page.evaluate(() => { const r = Sim.ateliers.resultat, an = r.anomalies || [];
    return an.filter(a => a.code !== 'parcours-trou').length + (an.some(a => a.code === 'parcours-trou') ? 1 : 0) + (Sim.ateliers.a.fantomes ? Sim.ateliers.a.fantomes() : []).length + Sim.ateliers.pointsAnciens().length; });
  assert.ok(n > 0, 'l’unité fictive a des points à regarder');
  assert.equal(L.net(await ligne.innerText()), n + ' points à regarder sur les chemins. Les voir dans Contrôles →');
  // Chacun de ces points est dans « Contrôles » : ce que dit le calcul (les étapes sans équipe, regroupées), chacun avec
  // son bouton.
  const messages = await page.evaluate(() => (Sim.ateliers.resultat.anomalies || []).filter(a => a.code !== 'parcours-trou').map(a => MoteurProduction.enClair(a.message)));
  await ligne.locator('a[data-page="mu-pas"]').click(); await attendre(page, 300);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'mu-pas', 'le lien mène à « Contrôles »');
  const ct = await nav.pointsAnciens(page);
  for (const t of messages) assert.ok(ct.includes(L.net(t)), 'dans « Contrôles » : ' + t);
  const trous = await page.evaluate(() => Sim.problemes.liste.filter(p => p.groupe || p.code === 'parcours-trou'));
  assert.ok(trous.length > 0 && trous.every(p => p.page === 'mu-flux' || p.groupe), 'les étapes sans équipe : des points qui ramènent au chemin');
  // Sans point, pas de ligne.
  await page.evaluate(() => { const b = document.getElementById('at-anomalies'); Sim.ateliers.rendreAnomalies({ anomalies: [], classes: [] }); });
  if (!(await page.evaluate(() => (Sim.ateliers.a.fantomes ? Sim.ateliers.a.fantomes() : []).length + Sim.ateliers.pointsAnciens().length)))
    assert.equal(await ligne.evaluate(e => e.hidden), true, 'sans point, pas de ligne');
  await page.evaluate(() => Sim.ateliers.rendreAnomalies(Sim.ateliers.resultat));
  // « + Ajouter un chemin » (se dépliait) : un bouton ; ses champs à la place de la fiche, et « Créer ».
  await nav.aller(page, 'mu-flux'); await attendre(page, 200);
  assert.equal(await page.locator('#mu-flux .ch-liste details, #mu-flux .ch-liste .mu-groupe').count(), 0, 'une liste plate');
  assert.equal(L.net(await page.locator('#mu-flux .ch-liste > button:first-child').innerText()), '+ Ajouter un chemin');
  await nav.ajouterChemin(page);
  assert.deepEqual(await page.locator('#mu-flux .ch-fiche [data-mu-flux-nouveau] [name]').evaluateAll(es => es.map(e => e.name)), ['nom', 'source']);
  assert.equal(L.net(await page.locator('#mu-flux .ch-fiche [data-mu-flux-nouveau] label:nth-of-type(2)').innerText()).startsWith('Partir de'), true);
  assert.equal(L.net(await page.locator('#mu-flux .ch-fiche [data-mu-flux-nouveau] [type=submit]').innerText()), 'Créer');
  await page.locator('#mu-flux [data-ch-retour]').click(); await attendre(page, 200);
  // Les trois vues : « Qui le suit » et « Commandes exclues et ajoutées » se dépliaient ; le schéma, sans ses deux phrases.
  assert.deepEqual(await vuesChemin(page), VUES_CHEMIN.map(([k, t], i) => [k, t, String(!i)]));
  const aideC = L.net(await (async () => { await page.locator('#page-aide-btn').click(); await attendre(page, 200);
    const t = await page.locator('#page-aide').innerText(); await page.locator('#page-aide-btn').click(); await attendre(page, 100); return t; })());
  assert.match(aideC, /Cliquez une étape : le tableau dit, dessous, quelle équipe y prépare chaque commande\. Tirez le rond d’une étape jusqu’à une autre pour dire qu’elle la livre\./);
  assert.equal(await page.locator('#mu-flux .ch-fiche').innerText().then(t => /Cliquez une étape/.test(t)), false, 'plus sous le schéma');
  await nav.sectionChemin(page, 'suivi');
  assert.deepEqual(await page.locator('#mu-flux .ch-chacune thead th').allInnerTexts(), ['Commande', 'Son chemin', 'Pourquoi']);
  assert.match(await page.locator('#mu-flux [data-ch-corps=suivi]').innerText(), /Les classes qui le suivent[\s\S]*Les exceptions[\s\S]*Une autre commande suit ce chemin/);
  await nav.sectionChemin(page, 'retirees');
  for (const s of ['.at-vers-commandes', '[data-ch-exclure]']) assert.equal(await page.locator('#mu-flux [data-ch-corps=retirees] ' + s).count(), 1, 'Commandes retirées : ' + s);
  // La vue vaut pour la visite : un autre chemin la garde ; une autre page, et l'on revient sur « Schéma ».
  const autre = await page.locator('#mu-flux .ch-liste [data-mu-flux-choisir]:not(.actif)').first();
  await autre.click(); await attendre(page, 300);
  assert.equal((await vuesChemin(page)).find(v => v[2] === 'true')[0], 'retirees', 'un autre chemin garde la vue choisie');
  await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'mu-flux'); await attendre(page, 300);
  assert.equal((await vuesChemin(page)).find(v => v[2] === 'true')[0], 'schema', 'une autre visite rouvre sur « Schéma »');
  // Un lien venu d'ailleurs ouvre la bonne vue : « Contrôles », « Lui donner un autre chemin » → « Qui le suit » ; le
  // chemin d'une commande sur une étape → « Schéma » ; une ancienne page (« Étapes de chaque commande ») → « Schéma ».
  await nav.sectionChemin(page, 'retirees');
  await page.evaluate(() => Sim.unite.chemin('NORD/BC', 'cuisine')); await attendre(page, 300);
  assert.equal((await vuesChemin(page)).find(v => v[2] === 'true')[0], 'schema', 'le chemin d’une commande, sur une étape : « Schéma »');
  assert.equal(await page.locator('#mu-flux .ch-etape').getAttribute('data-ch-etape'), 'cuisine');
  await page.evaluate(() => Sim.unite.ouvrirSuivi(Sim.unite.fluxChoisi, 'NORD/BC')); await attendre(page, 300);
  assert.equal((await vuesChemin(page)).find(v => v[2] === 'true')[0], 'suivi', '« Lui donner un autre chemin » : « Qui le suit »');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.muCmdChemin), 'NORD/BC', 'le clavier sur son chemin');
  await nav.aller(page, 'j-chiffres');
  await page.evaluate(() => { const x = document.createElement('button'); x.id = 'ch-vieux'; x.dataset.page = 'at-grille'; x.textContent = 'Étapes'; document.querySelector('#view-title').after(x); });
  await page.locator('#ch-vieux').click(); await attendre(page, 300);
  await page.evaluate(() => document.getElementById('ch-vieux').remove());
  assert.equal((await vuesChemin(page)).find(v => v[2] === 'true')[0], 'schema', 'une ancienne page : « Schéma »');
  assert.equal(await page.locator('#mu-flux .ch-etape').count(), 1, 'une étape ouverte');
}

/** 5. Les points de l'organisation d'avant (une équipe de handling par commande, une légumerie commande par commande…) :
 *  dans « Contrôles », avec leur geste et le bouton qui ramène au chemin ; la ligne de « Chemins » les compte. */
async function pointsAnciens(page) {
  const avant = await page.evaluate(() => JSON.stringify(Sim.ateliers.state));
  await page.evaluate(() => Sim.ateliers.changer(() => { const st = Sim.ateliers.state, h = st.ateliers.find(a => a.type === 'handling');
    st.ateliers.push({ id: 'vieux-h', nom: 'Handling d’avant', service: h.service, type: 'manuel', debut: '05:00', jour: 0, personnes: 2, pauses: [], lots: [['NORD/BC']], regime: { actif: true } }); }, ''));
  await attendre(page, 300);
  const t = await nav.pointsAnciens(page);
  assert.match(t, /Handling : 1 équipe le prépare commande par commande \(ancienne logique\)\./);
  const pt = page.locator('#mu-pas .ct-point:has([data-ct-action="handling-convertir"])');
  assert.equal(L.net(await pt.locator('[data-ct-action]').innerText()), 'Passer au handling par vol');
  assert.equal(L.net(await pt.locator('[data-ct-aller]').innerText()), 'Régler dans Chemins →');
  await pt.locator('[data-ct-aller]').click(); await attendre(page, 400);
  const h = await page.evaluate(() => Sim.ateliers.state.ateliers.find(a => a.type === 'handling').service);
  assert.deepEqual([await page.evaluate(() => document.body.dataset.sous), await page.locator('#mu-flux .ch-etape').getAttribute('data-ch-etape')], ['mu-flux', h], 'le bouton ramène au bon chemin, sur l’étape');
  await nav.gesteAncien(page, 'handling-convertir');
  assert.equal(await page.evaluate(() => Sim.ateliers.state.ateliers.some(a => a.id === 'vieux-h' && a.type === 'manuel')), false, 'le geste se fait dans « Contrôles »');
  // Tout réglage se défait.
  await page.locator('#btn-annuler').click(); await attendre(page, 300);
  assert.equal(await page.evaluate(() => Sim.ateliers.state.ateliers.some(a => a.id === 'vieux-h')), true, '« Annuler » le défait');
  await page.evaluate(a => Sim.ateliers.changer(() => { Sim.ateliers.state = JSON.parse(a); }, ''), avant); await attendre(page, 300);
}

/* ---- « Réglages » et « Contrôles » --------------------------------------------------------------------------------- */

/** La phrase de « Réglages » qui passe derrière le « ? » (reglages.js, commun avec la version 2). */
const AILLEURS = 'Ce qui est propre à une équipe (ses tunnels, ses chauffeurs, ses horaires) se règle dans la fiche de son service, L’unité › Services et équipes. Les vols et la planche retour sont dans Vols.';
/** Les trois réglages qu'on allume et qu'on éteint dans « Réglages » : leur section, leur case. */
const ALLUMABLES = [['heures-sup', '[data-hs-actif]'], ['renforts', '[data-rf-actif]'], ['ordre', '[data-os-actif]']];
/** Coche (ou décoche) à la souris chacun des trois réglages, dans sa section ; `etats` : un booléen pour les trois, ou
 *  une liste, un par réglage. Rend ce qu'ils étaient. */
async function allumer(page, etats) {
  const avant = [];
  for (const [i, [id, sel]] of ALLUMABLES.entries()) {
    await page.locator(`#view-reglages [data-rs-choisir="${id}"]`).click(); await attendre(page, 200);
    const c = page.locator('#rg-modele ' + sel), voulu = Array.isArray(etats) ? etats[i] : etats;
    avant.push(await c.isChecked());
    if (avant[i] !== voulu) { await c.click(); await attendre(page, 350); }
    assert.equal(await c.isChecked(), voulu, id + ' : ' + (voulu ? 'coché' : 'décoché'));
  }
  await sansNotifs(page);
  return avant;
}

/**
 * 1, 2, 6. Les dix sections de « Réglages » au budget, sans écart (PROMPT 45d : plus aucune borne à part), réglages
 * éteints puis allumés (heures supplémentaires, renforts, ordre des lots : décochés, puis cochés), en haut comme en bas
 * de leur zone ; la fenêtre ne défile pas. Les trois réglages reviennent ensuite à ce qu'ils étaient.
 */
async function budgetReglages(page, ou, verifierAtteinte) {
  await nav.aller(page, 'rg-simulation'); await attendre(page, 300); await sansNotifs(page);
  const ids = await page.locator('#view-reglages [data-rs-choisir]').evaluateAll(bs => bs.map(b => b.dataset.rsChoisir));
  assert.equal(ids.length, 10, ou + ' : les dix sections');
  let debut = null;
  for (const allumes of [false, true]) {
    const avant = await allumer(page, allumes); if (!debut) debut = avant;
    for (const id of ids) {
      const ici = ou + ', ' + (allumes ? 'réglages allumés' : 'réglages éteints') + ', Réglages › ' + id;
      await page.locator(`#view-reglages [data-rs-choisir="${id}"]`).click(); await attendre(page, 200);
      for (const bout of ['haut', 'bas']) {
        await page.locator('#rg-modele').evaluate((f, b) => { f.scrollTop = b === 'haut' ? 0 : f.scrollHeight; }, bout); await attendre(page, 100);
        const m = await auBudget(page, 'rg-simulation', ici + ' (' + bout + ' de sa zone)');
        assert.equal(m.detail.longues.some(p => /Ce qui est propre à une équipe/.test(p)), false, ici + ' : la phrase d’ailleurs est derrière le « ? »');
      }
      await page.locator('#rg-modele').evaluate(f => { f.scrollTop = 0; });
      if (verifierAtteinte) await atteignable(page, '#view-reglages', ici);
    }
  }
  await allumer(page, debut);
  await page.locator('#view-reglages [data-rs-choisir="' + ids[0] + '"]').click(); await attendre(page, 200);
  await auBudget(page, 'rg-simulation', ou + ', Réglages');
}

/** 6. « Réglages » : la phrase de la page, en moins de douze mots (PROMPT 45d) ; celles d'avant derrière le « ? » ;
 *  « Remettre… » reste sous la liste. */
async function reglages(page) {
  await nav.aller(page, 'rg-simulation'); await attendre(page, 300);
  const phrase = L.net(await page.locator('#view-intro').innerText());
  assert.equal(phrase, 'Une section à la fois : choisissez-la à gauche.');
  assert.ok(nMots(phrase) < 12, 'la phrase de la page n’est pas une explication');
  const t = await aide(page);
  assert.ok(t.includes('Les réglages de la simulation, une section à la fois : choisissez-la à gauche.'), 'la phrase d’avant est derrière le « ? »');
  assert.ok(t.includes(AILLEURS), 'l’autre aussi');
  assert.deepEqual(await page.locator('#view-reglages .rs-pied').evaluate(p => [!!p.querySelector('.rg-ailleurs'), !!p.querySelector('#rg-reset')]), [false, true]);
}

/** 1, 2, 6. « Contrôles » au budget ; tous les points se lisent ; chaque colonne défile dans sa zone. */
async function budgetControles(page, ou, verifierAtteinte) {
  await nav.aller(page, 'mu-pas'); await attendre(page, 300); await sansNotifs(page);
  await auBudget(page, 'mu-pas', ou + ', Contrôles');
  // Évolution 43 (b) : un point par constat ; chaque avis est dans un point (les objets d'un point groupé, dans son panneau).
  const c = await page.evaluate(() => ({ avis: Sim.unite.avisMontres.length, points: document.querySelectorAll('#mu-pas .ct-point').length,
    montres: Sim.unite.pointsMontres.length, dansUnPoint: Sim.unite.pointsMontres.flatMap(p => p.avis).sort((x, y) => x - y).join(','),
    tous: Sim.unite.avisMontres.map((_, i) => i).join(','),
    replis: document.querySelectorAll('#mu-pas details, #mu-pas .ct-plus').length,
    colonnes: [...document.querySelectorAll('#mu-pas .ct-liste')].map(l => [getComputedStyle(l).overflowY, l.clientHeight > 0, l.scrollHeight > l.clientHeight + 1]) }));
  assert.equal(c.replis, 0, ou + ' : plus rien ne se replie');
  assert.equal(c.points, c.montres, ou + ' : tous les points se lisent');
  assert.equal(c.dansUnPoint, c.tous, ou + ' : chaque avis est dans un point');
  assert.deepEqual(c.colonnes.map(x => x.slice(0, 2)), [['auto', true], ['auto', true], ['auto', true]], ou + ' : chaque colonne défile dans sa zone');
  if (verifierAtteinte) {
    assert.ok(c.colonnes.some(x => x[2]), ou + ' : une colonne au moins dépasse sa zone, et défile');
    await atteignable(page, '#mu-pas', ou + ', Contrôles');
  }
}

/** 6. « Contrôles » : la phrase de la page, celle d'avant derrière le « ? » ; les textes des points ; sans point bloquant. */
async function controles(page) {
  await nav.aller(page, 'mu-pas'); await attendre(page, 300);
  const phrase = L.net(await page.locator('#view-intro').innerText());
  assert.equal(phrase, 'Chaque point mène là où il se règle.');
  assert.ok(nMots(phrase) < 12, 'la phrase de la page tient en moins de douze mots');
  const t = await aide(page);
  for (const x of ['Ce qui bloque le calcul, ce qui est à corriger et ce qui se lit : chaque point mène là où il se règle.',
    '« Rien de bloquant » : le calcul se fait, chaque commande a une équipe pour la préparer, et elle est finie.']) assert.ok(t.includes(x), 'derrière le « ? » : ' + x);
  // Évolution 43 (b) : chaque point dit son constat (le texte du registre est dans son panneau, derrière son « ? »).
  const r = await page.evaluate(() => [...document.querySelectorAll('#mu-pas .ct-point')].map(li => ({
    page: li.querySelector('.ct-corps b').textContent, constat: Sim.unite.pointsMontres.find(p => p.cle === li.dataset.ctCle).constat,
    ailleurs: li.querySelectorAll('.ct-corps span').length })));
  assert.ok(r.length > 0, 'des points');
  for (const x of r) {
    assert.equal(x.page, x.constat, 'chaque point dit son constat');
    assert.ok(nMots(x.page) < 12, 'un constat tient en moins de douze mots : ' + x.page);
    assert.equal(x.ailleurs, 0, 'le détail est derrière le « ? » : ' + x.page);
  }
  // Sans point bloquant : la colonne le dit en peu de mots, et la page tient le budget.
  await page.evaluate(() => { const u = Sim.unite, avis = u.a.avis; u.a.avis = () => avis().filter(p => p.niveau !== 'bloquant'); u.rendrePas(); u.a.avis = avis; });
  await attendre(page, 150);
  assert.equal(await page.locator('#mu-pas .ct-niveau.bloquant .ct-vide').innerText(), 'Rien de bloquant.');
  await auBudget(page, 'mu-pas', 'Contrôles sans point bloquant');
  await page.evaluate(() => Sim.unite.rendrePas()); await attendre(page, 150);
}

/* ---- « Fichiers » ----------------------------------------------------------------------------------------------- */

const VUES_FICHIERS = [['sauvegarde', 'Sauvegarde'], ['classeurs', 'Classeurs Excel']];
const vueFichiers = async (page, k) => { await page.locator(`#panel-donnees [data-fi-vue="${k}"]`).click(); await attendre(page, 200); };

/** 1, 2, 7. Les deux vues de « Fichiers » au budget. */
async function budgetFichiers(page, ou, verifierAtteinte) {
  await nav.aller(page, 'u-sauvegarde'); await attendre(page, 300); await sansNotifs(page);
  for (const [k, t] of VUES_FICHIERS) {
    await vueFichiers(page, k);
    await auBudget(page, 'u-sauvegarde', ou + ', Fichiers › ' + t);
    if (verifierAtteinte) await atteignable(page, '#panel-donnees', ou + ', Fichiers › ' + t);
  }
  await vueFichiers(page, 'sauvegarde');
}

/** 7. « Fichiers » : la phrase, les deux vues, ce que porte chacune, le seul « ? », les liens venus d'ailleurs. */
async function fichiers(page) {
  await nav.aller(page, 'u-sauvegarde'); await attendre(page, 300);
  assert.equal(L.net(await page.locator('#view-intro').innerText()), 'Sauvegardez votre travail, ou passez par Excel.');
  assert.deepEqual(await page.locator('#panel-donnees [data-fi-vue]').evaluateAll(bs => bs.map(b => [b.dataset.fiVue, b.textContent.trim(), b.getAttribute('aria-pressed')])),
    [['sauvegarde', 'Sauvegarde', 'true'], ['classeurs', 'Classeurs Excel', 'false']], 'deux vues ; la page s’ouvre sur la sauvegarde');
  // « Sauvegarde » : les quatre boutons, puis trois rangées, la ligne d'alerte, la version servie ; plus rien ne se replie.
  const v = await page.evaluate(() => {
    const z = document.getElementById('fi-sauvegarde'), net = t => t.replace(/\s+/g, ' ').trim();
    return { boutons: [...z.querySelectorAll('.row-btns > button')].map(b => net(b.textContent)),
      rangees: [...z.querySelectorAll('ul.fi-rangees > li')].map(l => l.id),
      alerte: net(z.querySelector('.fi-alerte').textContent), version: net(z.querySelector('#rg-version').textContent),
      replis: document.querySelectorAll('#panel-donnees details').length, ordre: [...z.children].map(c => ['row-btns', 'fi-rangees', 'fi-alerte', 'rg-version'].find(k => c.classList.contains(k)) || c.tagName.toLowerCase()) };
  });
  assert.deepEqual(v.boutons, ['Tout sauvegarder', 'Exporter sans les vols', 'Restaurer un fichier', 'Remettre l’outil à zéro']);
  assert.deepEqual(v.rangees, ['sauvegarde-date', 'sauvegarde-place', 'sauvegarde-garde'], 'la dernière sauvegarde, la place prise, ce que l’outil garde');
  assert.match(await page.locator('#sauvegarde-garde').innerText(), /^Ce que l’outil garde dans ce navigateur : l’unité/);
  assert.equal(v.alerte, 'Ce fichier contient le plan réel : ne le publiez pas.');
  assert.ok(nMots(v.alerte) < 12, 'la ligne d’alerte tient en moins de douze mots');
  assert.match(v.version, /^Version servie : [0-9a-f]{4,}$/);
  assert.equal(v.replis, 0, 'plus rien ne se replie');
  assert.deepEqual(v.ordre.filter(c => ['row-btns', 'fi-rangees', 'fi-alerte', 'rg-version'].includes(c)), ['row-btns', 'fi-rangees', 'fi-alerte', 'rg-version'], 'dans cet ordre');
  // Un seul « ? », de 150 mots au plus (PROMPT 62 b) : de quoi choisir entre les quatre boutons et les classeurs, et
  // l'avertissement sur le plan réel. Le reste (où vivent les données, le site et le fichier local, ce que le calcul ne
  // sait pas faire, les limites connues) est dans docs/TRACER_L_UNITE.md, section 9.
  assert.equal(await page.locator('#page-aide-btn').isVisible(), true, 'le « ? » de la page, seul : rien ne se replie plus');
  const t = await aide(page);
  for (const x of ['Ce que vous réglez reste dans ce navigateur, sur cet appareil : seul un fichier le garde ailleurs.',
    '« Tout sauvegarder » : toute l’unité, vols et mois passés compris.', 'Avant de fermer, et à chaque étape importante.',
    '« Exporter sans les vols » : un fichier sans les vols, ni les mois passés.',
    '« Restaurer un fichier » remplace tout, après une question ; un fichier abîmé est refusé en entier.',
    'Rechargez ensuite vos autres onglets.', '« Remettre l’outil à zéro » efface tout ; la question propose de tout sauvegarder d’abord.',
    'Ce fichier contient le plan réel de l’unité : ne le publiez pas.', 'Classeurs Excel',
    'Un classeur par ligne du tableau : exportez-le, modifiez-le dans Excel, réimportez-le, ou partez d’un classeur vide.',
    'Une équipe ou un temps par vol se règle aussi un par un : Services et équipes →']) assert.ok(t.includes(x), 'derrière le « ? » : ' + x);
  for (const x of ['Où vivent vos données ?', 'Site et fichier local', 'github.io', 'Ce que le calcul ne sait pas faire', 'Les limites connues',
    'dépôt public']) assert.ok(!t.includes(x), 'plus derrière le « ? » (docs/TRACER_L_UNITE.md, section 9) : ' + x);
  await page.locator('#page-aide-btn').click(); await attendre(page, 200);
  const mots = (await L.mesurer(page, 'u-sauvegarde', '#page-aide')).mesures.mots;
  const texte = L.net(await page.locator('#page-aide .page-aide-corps[data-sous~="u-sauvegarde"]').innerText());
  await page.locator('#page-aide-btn').click(); await attendre(page, 100);
  assert.ok(mots <= 150 && nMots(texte) <= 150 && texte.split(' ').length <= 150,
    'le « ? » de « Fichiers » tient en 150 mots : ' + [mots, nMots(texte), texte.split(' ').length].join(', '));
  // « Classeurs Excel » : le même tableau ; un classeur vide est un lien ; une phrase de moins de douze mots.
  await vueFichiers(page, 'classeurs');
  const p = L.net(await page.locator('#fichiers-classeurs > p').innerText());
  assert.equal(p, 'Exportez un classeur, modifiez-le dans Excel, puis réimportez-le.');
  assert.ok(nMots(p) < 12);
  const c = await page.evaluate(() => ({ lignes: [...document.querySelectorAll('#fi-classeurs tbody tr')].map(r => r.dataset.classeur),
    vides: [...document.querySelectorAll('#fi-classeurs td[data-fi-sens="vide"] button')].map(b => b.matches('.lien-discret:not(.btn)')),
    gestes: [...document.querySelectorAll('#fi-classeurs td:is([data-fi-sens="importer"],[data-fi-sens="exporter"]) button:not([data-page])')].map(b => b.matches('.btn')) }));
  assert.deepEqual(c.lignes, ['vols', 'retours', 'equipes-chemins', 'horaires', 'equipes', 'temps', 'etude', 'journee', 'periode', 'liens', 'apprentissage'], 'le même tableau');
  assert.ok(c.vides.length === 4 && c.vides.every(Boolean), 'les classeurs vides sont des liens');
  assert.ok(c.gestes.length >= 15 && c.gestes.every(Boolean), '« Importer » et « Exporter » restent des boutons');
  // La vue vaut pour la visite ; une nouvelle visite s'ouvre sur la sauvegarde.
  await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'u-sauvegarde'); await attendre(page, 200);
  assert.equal(await page.locator('#panel-donnees [data-fi-vue="sauvegarde"]').getAttribute('aria-pressed'), 'true');
  // Un lien venu d'ailleurs ouvre « Classeurs Excel » : « Importer ou exporter : Fichiers → » (Services et équipes, Chemins), la
  // page elle-même (`lieu`).
  for (const depuis of ['mu-services', 'mu-flux']) {
    await nav.aller(page, depuis); await attendre(page, 300);
    const lien = page.locator('.vers-fichiers:visible').first();
    assert.equal(L.net(await lien.innerText()), 'Importer ou exporter : Fichiers →', depuis + ' : son lien');
    await lien.click(); await attendre(page, 300);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), 'u-sauvegarde');
    assert.equal(await page.locator('#panel-donnees [data-fi-vue="classeurs"]').getAttribute('aria-pressed'), 'true', depuis + ' : le lien ouvre « Classeurs Excel »');
    assert.equal(await page.locator('#fichiers-classeurs').isVisible(), true);
  }
  await page.evaluate(() => Sim.onglets.choisir('u-sauvegarde', false, false, 'classeurs')); await attendre(page, 200);
  assert.equal(await page.locator('#panel-donnees [data-fi-vue="classeurs"]').getAttribute('aria-pressed'), 'true');
  await vueFichiers(page, 'sauvegarde');
}

/* ---- RETOUCHE 45c.1 (a) : « Chemins », quand les exceptions sont nombreuses ------------------------------------------ */

/** Les compagnies dont une classe ne fait pas comme les autres, dans un sens ou dans l'autre. */
const SEPT = ['NORD', 'OUEST', 'SUD', 'LAC', 'MONT', 'PIC', 'VAL'];
/**
 * L'unité aux nombreuses exceptions (fictive, comme tout le reste) : la grande unité fictive, où les « Économie » de sept
 * compagnies suivent « Complet » alors que leur classe suit « Sans cuisine », et les « Équipage » des sept mêmes suivent
 * « Sans cuisine » alors que leur classe suit « Complet » ; « RIVE · Business » a son chemin à elle ; un chemin, « Sans
 * commande », n'est suivi par personne ; les « Repas spéciaux » de cinq compagnies sont retirés du programme (ôtés de la
 * liste). « Complet » a ainsi quinze exceptions et vingt et une commandes ; « Sans cuisine », quatorze exceptions.
 */
function uniteExceptions() {
  const s = L.G.sauvegarde(), st = s.contenu['ory-ateliers-v1'], copie = id => JSON.parse(JSON.stringify(st.parcours.find(p => p.id === id)));
  st.parcoursClasse = { ...(st.parcoursClasse || {}) };
  for (const c of SEPT) { st.parcoursClasse[c + '/YC'] = 'complet'; st.parcoursClasse[c + '/CREW'] = 'sans-cuisine'; }
  const aPart = { ...copie('complet'), id: 'a-part-rive', nom: 'RIVE · Business, son chemin' }; delete aPart.type;
  st.parcours.push(aPart, { ...copie('sans-cuisine'), id: 'sans-commande', nom: 'Sans commande', type: true });
  st.parcoursClasse['RIVE/BC'] = aPart.id;
  for (const c of st.compagnies) if (['LAC', 'MONT', 'PIC', 'VAL', 'RIVE'].includes(c.nom)) c.classes = c.classes.filter(k => k !== 'SPML');
  // Évolution 55 (f) : retirées comme la page les retire (ôtées de la liste et écrites parmi les retirées) ; ôtées de la
  // liste seulement, elles ne seraient que « non cochées », pas « Retirées du programme ».
  st.exclues = [...new Set([...(st.exclues || []), ...['LAC', 'MONT', 'PIC', 'VAL', 'RIVE'].map(c => c + '/SPML')])];
  return s;
}

/**
 * Dans la vue ouverte d'un chemin, ce qui se répète une fois par commande, par classe ou par compagnie n'est pas une suite
 * de cadres séparés : trois éléments frères au moins, de la même balise, chacun bordé sur ses quatre côtés et séparés par
 * un espace (la barre des vues et la barre du schéma mises à part). Rend ce qui en est une.
 */
const cadresSepares = page => page.evaluate(() => {
  const corps = document.querySelector('#mu-flux .ch-onglet-corps'); if (!corps) return ['pas de vue'];
  const cadre = e => { const s = getComputedStyle(e); return ['Top', 'Right', 'Bottom', 'Left'].every(c => parseFloat(s['border' + c + 'Width']) >= 1 && s['border' + c + 'Style'] !== 'none'); };
  const vus = new Map();
  for (const e of corps.querySelectorAll('*')) {
    if (!e.getClientRects().length || e.closest('svg, .gr-barre, [role=toolbar], [role=tablist], table, select') || !e.parentElement) continue;
    if (!cadre(e)) continue;
    const k = e.parentElement; if (!vus.has(k)) vus.set(k, []); vus.get(k).push(e);
  }
  const rate = [];
  for (const [parent, es] of vus) {
    const parBalise = {}; for (const e of es) (parBalise[e.tagName] = parBalise[e.tagName] || []).push(e);
    for (const [b, l] of Object.entries(parBalise)) {
      if (l.length < 3) continue;
      const r = l.map(e => e.getBoundingClientRect()), espaces = r.slice(1).some((x, i) => Math.min(Math.abs(x.top - r[i].bottom), Math.abs(x.left - r[i].right)) > 2);
      if (espaces) rate.push(l.length + ' × ' + b.toLowerCase() + (l[0].className ? '.' + String(l[0].className).trim().split(/\s+/)[0] : '') + ' dans ' + parent.tagName.toLowerCase() + '.' + String(parent.className).trim().split(/\s+/)[0]);
    }
  }
  return rate;
});

/** Chaque chemin, chaque vue : ce qui se répète est une liste plate (ou un tableau) ; rend ce que compte la vue. */
async function listesDesChemins(page, ou) {
  await nav.aller(page, 'mu-flux'); await attendre(page, 300); await sansNotifs(page);
  const ids = await page.locator('#mu-flux .ch-liste [data-mu-flux-choisir]').evaluateAll(bs => bs.map(b => b.dataset.muFluxChoisir));
  const vu = {};
  for (const id of ids) {
    await page.locator(`#mu-flux .ch-liste [data-mu-flux-choisir="${id}"]`).click(); await attendre(page, 300);
    for (const [k] of VUES_CHEMIN) {
      await nav.sectionChemin(page, k); await sansNotifs(page);
      const o = ou + ', chemin ' + id + ' › ' + k, m = await L.mesurer(page, 'mu-flux');
      assert.deepEqual(await cadresSepares(page), [], o + ' : aucune suite de cadres séparés');
      // Une phrase d'explication au plus dans la vue entière, pas seulement dans ce qui tient à l'écran : une fenêtre assez
      // haute pour la vue entière.
      await page.setViewportSize({ width: 1366, height: 4000 }); await attendre(page, 250);
      const toute = await L.mesurer(page, 'mu-flux');
      await page.setViewportSize({ width: 1366, height: 768 }); await attendre(page, 250);
      assert.ok(toute.mesures.phrases <= 1, o + ' : une phrase d’explication au plus, sur la vue entière : ' + JSON.stringify(toute.detail.longues));
      const n = await page.evaluate(() => ({
        exceptions: document.querySelectorAll('#mu-flux .mu-exceptions > li').length,
        classes: document.querySelectorAll('#mu-flux .mu-classes > .mu-classe').length,
        retirees: document.querySelectorAll('#mu-flux .ch-retirees > li').length,
        commandes: document.querySelectorAll('#mu-flux .ch-chacune tbody tr').length }));
      if (n.exceptions) assert.ok(m.listes.some(l => /mu-exceptions : \d+ rangée/.test(l)), o + ' : les exceptions sont une liste plate : ' + JSON.stringify(m.listes));
      if (n.classes > 1) assert.ok(m.listes.some(l => /mu-classes : \d+ rangées/.test(l)), o + ' : les classes sont une liste plate : ' + JSON.stringify(m.listes));
      if (n.retirees) assert.ok(m.listes.some(l => /ch-retirees : \d+ rangée/.test(l)), o + ' : les commandes retirées sont une liste plate : ' + JSON.stringify(m.listes));
      vu[id + ' › ' + k] = n;
    }
  }
  return vu;
}

/**
 * RETOUCHE 45c.1 (a). Sur l'unité aux nombreuses exceptions, avec ses vols puis sans vols, dans les deux thèmes : chaque
 * vue de chaque chemin tient le budget (une phrase d'explication au plus, quel que soit l'état), tout s'y atteint à la
 * souris, et rien ne s'y répète en cadres séparés ; les deux gestes d'une exception restent, et se font.
 */
async function cheminsCharges(browser, theme) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await F.charger(page, nav, URL_V1, { sauvegarde: uniteExceptions(), csv: L.G.volsDatesCsv(3, '2031-03-03'), pageId: 'mu-flux' });
  await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok && Sim.unite);
  if (theme === 'sombre') await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
  for (const quand of ['avec vols', 'sans vols']) {
    if (quand === 'sans vols') {
      await nav.aller(page, 'v-programme'); await page.locator('#vols-retirer').click(); await attendre(page, 600);
      assert.equal(await page.evaluate(() => Sim.dataCourante.length), 0, 'sans vols : 0 vol');
    }
    else assert.ok(await page.evaluate(() => Sim.dataCourante.length) > 0, 'avec vols : un programme chargé');
    const ou = theme + ', unité aux exceptions, ' + quand, vu = await listesDesChemins(page, ou);
    // L'unité est bien celle qu'il faut : un chemin à douze exceptions et vingt commandes au moins ; un chemin à part, un
    // chemin sans commande.
    assert.ok(vu['complet › suivi'].exceptions >= 12 && vu['complet › suivi'].commandes >= 20, ou + ' : « Complet » ' + JSON.stringify(vu['complet › suivi']));
    assert.ok(vu['sans-commande › suivi'] && vu['sans-commande › suivi'].commandes === 0, ou + ' : un chemin sans commande');
    assert.ok(vu['a-part-rive › suivi'], ou + ' : un chemin à part');
    // Des commandes retirées du programme (ôtées de la liste) : à 0 vol, aucune ne l'est (rien n'est au programme).
    if (quand === 'avec vols') assert.ok(vu['complet › retirees'].retirees >= 5, ou + ' : des commandes retirées');
    await budgetChemins(page, ou, true);
  }
  // Les deux gestes d'une exception restent, en gestes de rangée, et se font : « La remettre sur ce chemin », puis
  // « Annuler » ; « Voir ce chemin ».
  await nav.aller(page, 'mu-flux'); await page.locator('#mu-flux .ch-liste [data-mu-flux-choisir="complet"]').click(); await attendre(page, 300);
  await nav.sectionChemin(page, 'suivi');
  const exceptions = () => page.locator('#mu-flux .mu-exceptions > li').count(), avant = await exceptions();
  assert.ok(await page.locator('#mu-flux .mu-exceptions > li [data-mu-flux-suivre]').count() >= 7, '« La remettre sur ce chemin », sur chaque rangée qui part');
  assert.ok(await page.locator('#mu-flux .mu-exceptions > li [data-mu-flux-choisir]').count() >= 7, '« Voir ce chemin », sur chaque rangée qui part');
  await page.locator('#mu-flux .mu-exceptions > li [data-mu-flux-suivre]').first().click(); await attendre(page, 400);
  assert.equal(await exceptions(), avant - 1, 'une exception de moins');
  await page.locator('#btn-annuler').click(); await attendre(page, 400);
  await nav.sectionChemin(page, 'suivi');
  assert.equal(await exceptions(), avant, '« Annuler » la rend');
  await page.locator('#mu-flux .mu-exceptions > li [data-mu-flux-choisir]').first().click(); await attendre(page, 400);
  assert.equal(await page.locator('#mu-flux .ch-liste [data-mu-flux-choisir="sans-cuisine"]').getAttribute('aria-current'), 'true', '« Voir ce chemin » ouvre l’autre chemin');
  assert.deepEqual(erreurs, [], 'aucune erreur de page');
  await site.effacer(); await page.close();
}

/* ---- la dette, le résultat ----------------------------------------------------------------------------------------- */

/** 9. La dette ne porte plus les pages du prompt. */
function dette() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'charte-dette.json'), 'utf8'));
  assert.deepEqual(PAGES.filter(p => d.pages[p]), [], 'la dette ne porte plus les pages du prompt');
  assert.deepEqual(d.pages, {}, '« pages » est vide');
}

/** 10. Le résultat d'une journée : celui de la base, à l'octet près. */
async function resultat(page, unite) {
  const r = await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat));
  assert.equal(empreinte(JSON.parse(r)), BASE_9950D91[unite], unite + ' : le résultat de la journée est celui de 9950d91');
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    dette();
    // RETOUCHE 45c.1 (a) : « Chemins », quand les exceptions sont nombreuses.
    for (const theme of ['clair', 'sombre']) await cheminsCharges(browser, theme);
    for (const theme of ['clair', 'sombre']) {
      const { page, erreurs, site } = await ouvrir(browser, 'fictive', theme);
      await resultat(page, 'fictive');
      await budgetServices(page, theme + ', fictive', false);
      await budgetEquipes(page, theme + ', fictive', false);
      await budgetChemins(page, theme + ', fictive', false);
      await budgetControles(page, theme + ', fictive', false);
      await budgetFichiers(page, theme + ', fictive', false);
      if (theme === 'clair') {
        await services(page); await liensVersServices(page); await equipes(page); await chemins(page); await pointsAnciens(page);
        await reglages(page); await controles(page); await fichiers(page);
      }
      // En dernier : « Contrôles » dit le dernier réglage changé, avec le texte de sa notification (sim.js,
      // initDernierReglage) ; les réglages cochés et décochés ici en seraient un.
      await budgetReglages(page, theme + ', fictive', false);
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    // La grande unité, dans les deux thèmes ; tout s'atteint à la souris (vérifié dans le thème clair : le thème ne
    // change ni les tailles ni les places).
    for (const theme of ['clair', 'sombre']) {
      const { page, erreurs, site } = await ouvrir(browser, 'grande', theme), ou = theme + ', grande', atteinte = theme === 'clair';
      if (theme === 'clair') await resultat(page, 'grande');
      await budgetServices(page, ou, atteinte);
      await budgetEquipes(page, ou, atteinte);
      await budgetChemins(page, ou, atteinte);
      await budgetControles(page, ou, atteinte);
      await budgetFichiers(page, ou, atteinte);
      await budgetReglages(page, ou, atteinte);
      assert.deepEqual(erreurs, [], 'aucune erreur de page');
      await site.effacer(); await page.close();
    }
    console.log('dernieres-pages-charte-browser : ok');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e); process.exit(1); });
