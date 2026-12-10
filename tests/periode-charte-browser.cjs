/* Évolution 29 (d), PROMPT 43 — la Période et Comparer tiennent la charte, sans rien à déplier ; rien ne se perd.
 *
 * Sur l'unité fictive et sur la grande unité fictive (49 équipes, 10 compagnies, 37 commandes), un programme daté de trois
 * jours, à 1 366 × 768 :
 *   1. la Période, à l'ouverture, tient le budget de la règle 8 (la mesure de tests/charte-budget-browser.cjs), sans dette :
 *      une phrase, aucune section à déplier ; « ? » ouvre à côté comment les jours sont comptés et ce qu'est un jour
 *      incomplet ; « Réel et calage », qui ouvrait à côté le calage de la base, est devenu la page « Calage » (évolution 32,
 *      seconde moitié) : sous le résumé, « Aucun calage : le calcul tel quel → » y mène ;
 *   2. la période simulée : sa ligne d'état, le tableau de chaque mesure, valeur pour valeur, comme à la base ; une phrase,
 *      rien à déplier, 12 boutons au plus ; la note d'une mesure dans l'infobulle du choix et sous « ? » ; un jour (un clic,
 *      Entrée) ouvre à côté son détail par équipe et par compagnie de la base, et le lien vers sa journée de vols ; Échap
 *      ferme le panneau ; la fenêtre ne défile pas ;
 *   3. Comparer tient le budget sans dette ; son « ? » ouvre à côté du tableau le texte de la base ; les notes et le tableau
 *      A contre B sont ceux de la base.
 * Le relevé de la base : tests/lire-base.attendu.json (periode, comparer). Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
/** Une rangée de tableau en une ligne, comme le relevé l'écrit ; le « ▸ » de la base (le bouton qui dépliait le jour) ôté. */
const rangee = cases => cases.join(' | ').replace(/^▸ /, '');

/** Le panneau de la Période : ouvert, à côté du tableau ; son genre, son titre, ses blocs « ? ». */
const PANNEAU = () => {
  const a = document.getElementById('pv-panneau'), box = document.getElementById('pv-periode'), n = s => String(s || '').replace(/\s+/g, ' ').trim();
  if (!a) return { ouvert: false };
  const ra = a.getBoundingClientRect(), rb = box.getBoundingClientRect();
  const blocs = Object.fromEntries([...a.querySelectorAll('.pv-p-corps .pv-p-bloc')].map(b => [n(b.querySelector('h4').textContent),
    [...b.querySelectorAll('.pv-p-texte')].map(p => n(p.textContent)).join(' ')]));
  return { ouvert: !a.hidden && ra.width > 250, genre: a.dataset.genre, aCote: ra.left >= rb.right - 1 && rb.width > 300, titre: n(a.querySelector('.pv-p-titre').textContent),
    sous: n(a.querySelector('.pv-p-sous').textContent), blocs,
    fenetre: document.documentElement.scrollHeight > innerHeight + 1 || scrollY > 0,
    presses: [...box.querySelectorAll('[data-pv="panneau"]')].map(b => b.dataset.genre + ':' + b.getAttribute('aria-pressed')).join(' ') };
};
/** Le détail d'un jour dans le panneau : ses deux tableaux, la phrase d'un jour incomplet, le lien vers sa journée. */
const JOUR = () => {
  const a = document.getElementById('pv-panneau'), n = s => String(s || '').replace(/\s+/g, ' ').trim();
  const tab = t => t && ({ caption: n(t.caption && t.caption.textContent), colonnes: [...t.tHead.rows[0].cells].map(c => n(c.textContent)).join(' | '),
    lignes: [...t.tBodies[0].rows].map(tr => [...tr.cells].map(c => n(c.textContent)).join(' | ')) });
  return { equipes: tab(a.querySelector('table.pv-equipes')), compagnies: tab(a.querySelector('table.pv-compagnies')),
    explique: n((a.querySelector('.pv-explique') || {}).textContent), ouvrir: n((a.querySelector('[data-pv="ouvrir"]') || {}).textContent),
    choisies: [...document.querySelectorAll('#pv-periode tr.pv-choisi')].map(t => t.dataset.pvJour) };
};
/** Le tableau de la période : ses colonnes et ses rangées. */
const TABLEAU = () => {
  const t = document.querySelector('#pv-periode table.pv-table'), n = s => String(s || '').replace(/\s+/g, ' ').trim();
  return { colonnes: [...t.tHead.rows[0].cells].map(c => n(c.textContent)), lignes: [...t.tBodies[0].rows].map(tr => [...tr.cells].map(c => n(c.textContent))),
    titre: document.getElementById('periode-mesure').title, notes: [...document.querySelectorAll('#pv-periode .pv-note-mesure,#pv-periode .pv-outils .mini-note')].filter(e => e.checkVisibility()).length };
};

async function periodeALOuverture(page, U, B, bilan) {
  await nav.aller(page, 'j-periode'); await page.waitForSelector('#pv-periode .pv-etat'); await attendre(page, 400);
  const m = await L.mesurer(page, 'j-periode');
  assert.deepEqual(m.ecart, {}, L.dire(U + 'j-periode', m));
  assert.equal(m.mesures.deplier, 0, U + 'aucune section à déplier');
  assert.ok(m.mesures.phrases <= 1, U + 'une phrase d’explication au plus');
  assert.equal(await page.evaluate(() => document.querySelectorAll('#journee-periode details').length), 0, U + 'plus de « Comment les jours sont comptés » à déplier');
  // Évolution 39 (b) : l'état en peu de mots ; la ligne d'état de la base reste l'infobulle de l'étiquette de la barre.
  assert.equal(L.net(await page.locator('#pv-periode .pv-etat').textContent()), 'Pas encore simulée.', U + 'l’état en peu de mots');
  assert.equal(await page.locator('#periode-bandeau .pj-mot').getAttribute('title'), B.avant.etat, U + 'la ligne d’état de la base, dans l’infobulle de la barre');
  // « ? » : comment les jours sont comptés, ce qu'est un jour incomplet, à côté.
  await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await attendre(page, 300);
  let p = await page.evaluate(PANNEAU);
  assert.ok(p.ouvert && p.aCote && p.genre === 'aide' && p.titre === 'Lire la période', U + '« ? » ouvre « Lire la période » à côté : ' + JSON.stringify(p));
  assert.equal(p.blocs['Comment les jours sont comptés'], B.avant.comment, U + '« Comment les jours sont comptés », mot pour mot');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pv-panneau', U + 'le focus va au panneau');
  assert.ok(p.presses === 'aide:true' && !p.fenetre, U + '« ? » seul, pressé ; la fenêtre ne défile pas (règle 10) : ' + JSON.stringify(p));
  await page.keyboard.press('Escape'); await attendre(page, 200);
  assert.deepEqual([(await page.evaluate(PANNEAU)).ouvert, await page.evaluate(() => document.activeElement.dataset.genre)], [false, 'aide'], U + 'Échap ferme ; le focus revient au bouton');
  // Évolution 32 (seconde moitié) : plus de « Réel et calage » ; sous le résumé, la ligne du calage, qui mène à la page Calage.
  assert.equal(await page.locator('#journee-periode [data-genre="reel"], #pv-reel').count(), 0, U + 'plus de « Réel et calage »');
  assert.equal(L.net(await page.locator('#pv-periode [data-pv-calage]').textContent()), 'Aucun calage : le calcul tel quel →', U + 'sans calage gardé, la ligne du calage');
  bilan.push(U + 'Période à l’ouverture : ' + JSON.stringify(m.mesures) + ' ; « ? » à côté, le texte de la base ; « Aucun calage : le calcul tel quel → »');
}

async function periodeSimulee(page, U, B, bilan) {
  await page.locator('#journee-periode [data-pv=lancer]').click();
  await page.waitForFunction(() => Sim.periode.etat() === 'a-jour', null, { timeout: 180000 }); await attendre(page, 500);
  await page.evaluate(() => document.querySelectorAll('.notif .notif-fermer').forEach(b => b.click()));
  assert.equal(L.net(await page.locator('#pv-periode .pv-etat').textContent()), B.apres.etat.replace(/^Période simulée : .* ; /, 'Simulée : '), U + 'l’état en peu de mots');
  assert.ok((await page.locator('#periode-bandeau .pj-mot').getAttribute('title')).startsWith(B.apres.etat), U + 'la ligne d’état de la base, dans l’infobulle de la barre');
  const m = await L.mesurer(page, 'j-periode');
  // Le tableau a une colonne par service, comme à la base : son nombre de colonnes est une question au chef de projet.
  const base = B.mesures.personnes.colonnes.split(' | ').length;
  assert.deepEqual(Object.keys(m.ecart).filter(k => k !== 'colonnes'), [], L.dire(U + 'j-periode simulée', m));
  assert.equal(m.mesures.colonnes, base, U + 'le tableau garde ses colonnes : une par service, comme à la base');
  assert.ok(m.mesures.deplier === 0 && m.mesures.phrases <= 1, U + 'une phrase, rien à déplier : ' + JSON.stringify(m.mesures));
  bilan.push(U + 'Période simulée : ' + JSON.stringify(m.mesures) + ' (le tableau : ' + base + ' colonnes, comme à la base)');

  // Chaque mesure : le tableau de la base, valeur pour valeur ; sa note dans l'infobulle du choix et sous « ? ».
  const mesures = await page.evaluate(() => [...document.querySelectorAll('#periode-mesure option')].map(o => o.value));
  assert.deepEqual(mesures, Object.keys(B.mesures), U + 'les mesures de la base');
  await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await attendre(page, 300);
  for (const id of mesures) {
    await page.locator('#periode-mesure').selectOption(id); await attendre(page, 100);
    const t = await page.evaluate(TABLEAU), x = B.mesures[id], p = await page.evaluate(PANNEAU);
    assert.equal(t.colonnes.join(' | '), x.colonnes, U + id + ' : les colonnes de la base');
    assert.deepEqual(t.lignes.map(rangee), x.lignes.map(l => l.replace(/^▸ /, '')), U + id + ' : chaque jour, chaque cumul, la valeur de la base');
    assert.equal(t.notes, 0, U + id + ' : plus de note sous le tableau');
    const sousAide = Object.entries(p.blocs).find(([h]) => h.startsWith('La mesure : '));
    if (x.note) {
      assert.equal(t.titre, x.note, U + id + ' : sa note, dans l’infobulle du choix');
      assert.equal(sousAide && sousAide[1], x.note, U + id + ' : sa note, sous « ? »');
    } else assert.ok(sousAide, U + id + ' : « ? » nomme la mesure');
  }
  await page.locator('#periode-mesure').selectOption('personnes'); await attendre(page, 100);
  const p = await page.evaluate(PANNEAU);
  assert.equal(p.blocs['Comment les jours sont comptés'], B.apres.comment, U + '« Comment les jours sont comptés », mot pour mot');
  assert.equal(p.blocs['Les jours incomplets'], B.apres.explique, U + 'ce qu’est un jour incomplet, mot pour mot');
  assert.ok(p.blocs['Le tableau et la courbe'].includes(B.apres.defile), U + 'la note du défilement : « ' + B.apres.defile + ' »');
  assert.match(p.blocs['Le tableau et la courbe'], /^Un clic sur un jour, ou Entrée, ouvre son détail ici : par équipe et par compagnie, et sa journée de vols/, U + 'ce que fait un clic sur un jour');
  bilan.push(U + mesures.length + ' mesures : le tableau de la base, valeur pour valeur ; leurs notes dans l’infobulle et sous « ? »');

  // Chaque jour : son détail de la base, à côté.
  for (const j of B.jours) {
    await page.locator(`#pv-periode tr[data-pv-jour="${j.date}"] th`).click(); await attendre(page, 200);
    const q = await page.evaluate(PANNEAU), d = await page.evaluate(JOUR);
    assert.ok(q.ouvert && q.aCote && q.genre === 'jour' && !q.fenetre, U + j.date + ' : un clic ouvre son détail à côté, la fenêtre ne défile pas : ' + JSON.stringify(q));
    assert.deepEqual(d.choisies, [j.date], U + j.date + ' : la ligne choisie se voit');
    assert.deepEqual([d.equipes.caption, d.equipes.colonnes, d.equipes.lignes], [j.equipes.caption, j.equipes.colonnes, j.equipes.lignes], U + j.date + ' : par équipe, comme à la base');
    assert.deepEqual([d.compagnies.caption, d.compagnies.colonnes, d.compagnies.lignes], [j.compagnies.caption, j.compagnies.colonnes, j.compagnies.lignes], U + j.date + ' : par compagnie, comme à la base');
    assert.equal(d.ouvrir, 'Ouvrir sa journée de vols →', U + j.date + ' : le lien vers sa journée de vols');
    if (/^Incomplet/.test(j.titre)) assert.deepEqual([q.sous, d.explique], [j.titre, B.apres.explique], U + j.date + ' : ce qui manque, et ce qu’est un jour incomplet');
  }
  // La même ligne referme ; au clavier, Entrée ouvre, Échap ferme et rend le focus à la ligne.
  const dernier = B.jours[B.jours.length - 1].date, premier = B.jours[1].date;
  await page.locator(`#pv-periode tr[data-pv-jour="${dernier}"] th`).click(); await attendre(page, 200);
  assert.equal((await page.evaluate(PANNEAU)).ouvert, false, U + 'la même ligne referme le panneau');
  await page.locator(`#pv-periode tr[data-pv-jour="${premier}"]`).focus(); await page.keyboard.press('Enter'); await attendre(page, 200);
  assert.deepEqual((await page.evaluate(JOUR)).choisies, [premier], U + 'Entrée ouvre le détail du jour');
  await page.keyboard.press('Escape'); await attendre(page, 200);
  assert.deepEqual([(await page.evaluate(PANNEAU)).ouvert, await page.evaluate(() => document.activeElement.dataset.pvJour)], [false, premier], U + 'Échap ferme ; le focus revient à la ligne');
  // Évolution 32 (seconde moitié) : la période simulée, sans calage gardé ; la ligne du calage, et rien d'autre de plus.
  assert.equal(L.net(await page.locator('#pv-periode [data-pv-calage]').textContent()), 'Aucun calage : le calcul tel quel →', U + 'la ligne du calage');
  // « Ouvrir sa journée de vols » : la journée, dans la Synthèse.
  await page.locator(`#pv-periode tr[data-pv-jour="${premier}"] th`).click(); await attendre(page, 200);
  await page.locator('#pv-panneau [data-pv="ouvrir"]').click(); await attendre(page, 600);
  assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.getElementById('periode-jour').value]), ['j-chiffres', premier], U + '« Ouvrir sa journée de vols » mène à sa journée');
  bilan.push(U + B.jours.length + ' jours : leur détail de la base à côté (un clic, Entrée), Échap le ferme ; « Ouvrir sa journée de vols » y mène');
}

async function comparer(page, U, C, bilan) {
  await nav.aller(page, 'j-comparer'); await page.waitForSelector('.panneau-compare .cmp-aide'); await attendre(page, 300);
  const m = await L.mesurer(page, 'j-comparer');
  assert.deepEqual(m.ecart, {}, L.dire(U + 'j-comparer', m));
  assert.equal(m.mesures.deplier, 0, U + 'aucune section à déplier');
  assert.equal(await page.evaluate(() => document.getElementById('compare-note').textContent), C.note0, U + 'la note avant A');
  const b = page.locator('.panneau-compare .cmp-aide');
  assert.deepEqual([await b.textContent(), await b.getAttribute('aria-label')], ['?', C.resume], U + '« ? », et son nom de la base');
  await b.click(); await attendre(page, 250);
  const a = await page.evaluate(() => {
    const p = document.getElementById('cmp-panneau'), t = document.getElementById('compare'), rp = p.getBoundingClientRect(), rt = t.getBoundingClientRect();
    return { ouvert: !p.hidden && rp.width > 250, aCote: rp.left >= rt.right - 1, titre: p.querySelector('.cmp-p-titre').textContent,
      texte: String(p.querySelector('.cmp-p-corps').textContent).replace(/\s+/g, ' ').trim(), focus: document.activeElement === p, presse: document.querySelector('.cmp-aide').getAttribute('aria-pressed'),
      fenetre: document.documentElement.scrollHeight > innerHeight + 1 || scrollY > 0 };
  });
  assert.deepEqual(a, { ouvert: true, aCote: true, titre: 'Comparer deux essais', texte: C.aide, focus: true, presse: 'true', fenetre: false }, U + '« ? » ouvre à côté du tableau le texte de la base');
  await page.keyboard.press('Escape'); await attendre(page, 200);
  assert.deepEqual(await page.evaluate(() => [document.getElementById('cmp-panneau').hidden, document.activeElement.classList.contains('cmp-aide')]), [true, true], U + 'Échap ferme ; le focus revient à « ? »');
  await b.click(); await attendre(page, 200);
  await page.locator('#cmp-panneau [data-cmp-fermer]').click(); await attendre(page, 200);
  assert.equal(await page.evaluate(() => document.getElementById('cmp-panneau').hidden), true, U + '« Fermer » ferme');
  await page.locator('#snap-a').click(); await attendre(page, 200);
  assert.equal(await page.evaluate(() => document.getElementById('compare-note').textContent), C.note1, U + 'la note après A');
  await page.locator('#snap-b').click(); await attendre(page, 200);
  assert.equal(await page.evaluate(() => document.getElementById('compare-note').textContent), C.note2, U + 'la note après B');
  const lignes = await page.evaluate(() => [...document.querySelectorAll('#compare tr')].map(tr => [...tr.cells].map(c => String(c.textContent).replace(/\s+/g, ' ').trim())));
  assert.deepEqual(lignes.map(l => l.join(' | ')), C.lignes, U + 'le tableau A contre B de la base');
  const m2 = await L.mesurer(page, 'j-comparer');
  assert.deepEqual(m2.ecart, {}, L.dire(U + 'j-comparer, A et B retenus', m2));
  bilan.push(U + 'Comparer : ' + JSON.stringify(m.mesures) + ' ; « ? » à côté, le texte de la base ; A contre B, ' + lignes.length + ' rangées de la base');
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const bilan = [];
  try {
    for (const unite of ['fictive', 'grande']) {
      const U = unite + ' : ';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
      // La référence (tests/lire-base.attendu.json) date d'avant la règle d'enchaînement (évolution 31, qui joue par
      // défaut) : la page la joue coupée.
      await require('./enchainement-fictif.cjs').couperDansLaPage(ctx);
      const page = await ctx.newPage(), erreurs = [];
      await require('./periode-tableau-d-avant.cjs').garder(page); // évolution 39 (c) : le tableau d'avant, dans « Jour par jour »
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
      try {
        await page.evaluate(() => document.querySelectorAll('.notif .notif-fermer').forEach(b => b.click()));
        await periodeALOuverture(page, U, L.BASE.periode[unite], bilan);
        await periodeSimulee(page, U, L.BASE.periode[unite], bilan);
        // Comme le relevé de la base : la journée affichée part de la période simulée.
        await comparer(page, U, L.BASE.comparer[unite], bilan);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('periode-charte-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
