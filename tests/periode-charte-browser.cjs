/* Évolution 29 (d), PROMPT 43 — la Période et Comparer tiennent la charte, sans rien à déplier ; rien ne se perd.
 *
 * Sur l'unité fictive et sur la grande unité fictive (49 équipes, 10 compagnies, 37 commandes), un programme daté de trois
 * jours, à 1 366 × 768 :
 *   1. la Période, à l'ouverture, tient le budget de la règle 8 (la mesure de tests/charte-budget-browser.cjs), sans dette :
 *      une phrase, aucune section à déplier ; « ? » ouvre à côté comment les jours sont comptés et ce qu'est un jour
 *      incomplet ; « Réel et calage », qui ouvrait à côté le calage de la base, est devenu la page « Calage » (évolution 32,
 *      seconde moitié) : sous le résumé, « Aucun calage : le calcul tel quel → » y mène ;
 *   2. la période simulée : sa ligne d'état ; chaque vue tient le budget, sans dette (depuis l'évolution 39, plus de colonne
 *      par service) ; le tableau de chaque mesure de la base, valeur pour valeur, se retrouve dans « Par service » : chaque
 *      jour de l'unité et de chaque service dans la bulle de sa petite courbe, la moyenne et le total de la période dans
 *      leurs colonnes ; la note d'une mesure dans l'infobulle du choix et sous « ? » ; dans « Jour par jour », un jour (un
 *      clic, Entrée) ouvre à côté son détail par équipe et par compagnie de la base, et le lien vers sa journée de vols ;
 *      Échap ferme le panneau ; la fenêtre ne défile pas ;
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
/**
 * Évolution 44 (e) : le détail d'un jour de la base, à la forme d'après — le service, un groupe de rangées (sa ligne de
 * tête) ; ni « Besoin exact », ni « Charge (ETP) » ; « Lots en retard » et « Retard max » dans une case, « Retard ».
 * Évolution 54 (d) : l'en-tête des heures sup porte « indicatif ». Toute autre valeur, celle de la base.
 */
function commeApres(t, equipes) {
  const l = t.lignes.map(x => x.split(' | ')), out = [];
  let service = null;
  for (const c of l) {
    if (c[0] !== service) { service = c[0]; out.push(service); }
    if (!equipes) { out.push(c.slice(1).join(' | ')); continue; }
    const [, equipe, vols, personnes, , , hh, hs, lots, max] = c, n = +lots, long = max === '—' ? '' : 'jusqu’à ' + max;
    out.push([equipe, vols, personnes, hh, hs, n > 0 ? n + (n >= 2 ? ' lots' : ' lot') + (long ? ', ' + long : '') : long || '—'].join(' | '));
  }
  const colonnes = equipes ? 'Équipe | Vols du | Personnes | Homme-heures | Heures sup (heures × personnes) indicatif | Retard' : t.colonnes.split(' | ').slice(1).join(' | ');
  return { caption: t.caption, colonnes, lignes: out };
}
/** Le détail d'un jour dans le panneau : ses deux tableaux, la phrase d'un jour incomplet, le lien vers sa journée. */
const JOUR = () => {
  const a = document.getElementById('pv-panneau'), n = s => String(s || '').replace(/\s+/g, ' ').trim();
  const tab = t => t && ({ caption: n(t.caption && t.caption.textContent), colonnes: [...t.tHead.rows[0].cells].map(c => n(c.textContent)).join(' | '),
    lignes: [...t.tBodies].flatMap(tb => [...tb.rows].map(tr => [...tr.cells].map(c => n(c.textContent)).join(' | '))) });
  return { equipes: tab(a.querySelector('table.pv-equipes')), compagnies: tab(a.querySelector('table.pv-compagnies')),
    explique: n((a.querySelector('.pv-explique') || {}).textContent), ouvrir: n((a.querySelector('[data-pv="ouvrir"]') || {}).textContent),
    choisies: [...document.querySelectorAll('#pv-periode tr.pv-choisi')].map(t => t.dataset.pvJour) };
};
/**
 * « Par service », lu dans la page pour la mesure choisie (évolution 39 d) : pour l'unité et chaque service (par son nom),
 * la bulle de sa petite courbe à chaque jour (« Début », puis la flèche droite), sa moyenne et son total ; la légende du
 * tableau ; la note de la mesure (l'infobulle du choix).
 */
const PAR_SERVICE = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), t = document.querySelector('#pv-periode table.pv-services'), r = {};
  for (const tr of t.tBodies[0].rows) {
    const cadre = tr.querySelector('.pv-mini'), bulle = cadre.querySelector(':scope > .pvg-bulle'), jours = [];
    cadre.focus();
    const n0 = +cadre.querySelector('svg').dataset.n;
    for (let i = 0; i < n0; i++) { cadre.dispatchEvent(new KeyboardEvent('keydown', { key: i ? 'ArrowRight' : 'Home', bubbles: true })); jours.push(n(bulle.textContent)); }
    cadre.blur();
    const c = k => { const td = tr.querySelector('[data-col="' + k + '"]'); return td ? n(td.textContent) : null; };
    r[n(tr.querySelector('th').textContent)] = { jours, moyenne: c('moyenne'), total: c('total') };
  }
  return { rangs: r, caption: n(t.caption.textContent), titre: document.getElementById('periode-mesure').title,
    notes: [...document.querySelectorAll('#pv-periode .pv-note-mesure,#pv-periode .mini-note')].filter(e => e.checkVisibility()).length };
};
/**
 * Le tableau d'une mesure de la base (« Jour de travail | Unité | services… », une rangée par jour, puis les rangées de
 * cumul), écrit comme « Par service » le montre : pour chaque colonne, la bulle de chaque jour, la moyenne, le total.
 */
/** La note d'une mesure de la base, dite pour la page d'aujourd'hui : plus de colonne « Unité », plus de lignes de cumul
 *  (évolution 39 : la rangée « Unité » de « Par service », ses colonnes « Moyenne par jour » et « Total »). */
const noteDuJour = t => t.replace('sur une ligne Moyenne', 'en moyenne').replace('sur un Total ou une Moyenne', 'sur un total ou une moyenne')
  .replace('dans la colonne Unité', 'dans la rangée « Unité »');
function attenduDeLaBase(x) {
  const cols = x.colonnes.split(' | ').slice(1), r = Object.fromEntries(cols.map(c => [c, { jours: [], moyenne: null, total: null }]));
  let complets = null;
  for (const l of x.lignes) {
    const [tete, ...v] = l.replace(/^▸ /, '').split(' | ');
    const jour = /^(\S+ \d\d\/\d\d)( incomplet)?$/.exec(tete), cumul = /^(Moyenne par jour|Total) sur la période|^Total de la période/.exec(tete);
    const k = /\((\d+) jours? complets?\)/.exec(tete); if (k) complets = +k[1];
    cols.forEach((c, i) => {
      if (jour) r[c].jours.push(jour[1] + ' : ' + v[i] + (jour[2] ? ' (jour incomplet, hors des totaux)' : ''));
      else if (cumul && /^Total/.test(tete)) r[c].total = v[i];
      else if (cumul) r[c].moyenne = v[i];
    });
  }
  return { rangs: r, complets };
}

async function periodeALOuverture(page, U, B, bilan) {
  await nav.aller(page, 'j-periode'); await page.waitForSelector('#pv-periode .pv-etat'); await attendre(page, 400);
  const m = await L.mesurer(page, 'j-periode');
  assert.deepEqual(m.ecart, {}, L.dire(U + 'j-periode', m));
  assert.equal(m.mesures.deplier, 0, U + 'aucune section à déplier');
  assert.ok(m.mesures.phrases <= 1, U + 'une phrase d’explication au plus');
  assert.equal(await page.evaluate(() => document.querySelectorAll('#journee-periode details').length), 0, U + 'plus de « Comment les jours sont comptés » à déplier');
  // Évolution 39 (b) : l'état en peu de mots ; la ligne d'état de la base reste l'infobulle de l'étiquette de la barre, que
  // « Période » ne porte plus (évolution 44 a) : la même barre, sur les autres pages.
  assert.equal(L.net(await page.locator('#pv-periode .pv-etat').textContent()), 'Pas encore simulée.', U + 'l’état en peu de mots');
  assert.equal(await page.locator('#periode-bandeau').isVisible(), false, U + 'pas de barre « Journée de vols » sur « Période »');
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
  assert.equal(await page.locator('#periode-bandeau').isVisible(), false, U + 'simulée : toujours pas de barre sur « Période »');
  // Chaque vue tient le budget, sans dette (évolution 39 : plus de colonne par service, sept au plus).
  const vue = async k => { await page.locator(`#pv-periode .pv-vues [data-pv="vue"][data-vue="${k}"]`).click(); await attendre(page, 200); };
  for (const k of ['ensemble', 'services', 'jours', 'calage']) {
    await vue(k); await page.mouse.move(1, 1); await page.evaluate(() => document.activeElement && document.activeElement.blur());
    const m = await L.mesurer(page, 'j-periode');
    assert.deepEqual(m.ecart, {}, L.dire(U + 'j-periode simulée, ' + k, m));
    assert.ok(m.mesures.deplier === 0 && m.mesures.phrases <= 1 && m.mesures.colonnes <= 7, U + k + ' : une phrase, rien à déplier, sept colonnes au plus : ' + JSON.stringify(m.mesures));
    bilan.push(U + 'Période simulée, ' + k + ' : ' + JSON.stringify(m.mesures));
  }

  // Chaque mesure : le tableau de la base, valeur pour valeur, dans « Par service » ; sa note dans l'infobulle du choix et
  // sous « ? ».
  await vue('services');
  const mesures = await page.evaluate(() => [...document.querySelectorAll('#periode-mesure option')].map(o => o.value));
  assert.deepEqual(mesures, Object.keys(B.mesures), U + 'les mesures de la base');
  await page.locator('#pv-periode [data-pv="panneau"][data-genre="aide"]').click(); await attendre(page, 300);
  for (const id of mesures) {
    await page.locator('#periode-mesure').selectOption(id); await attendre(page, 100);
    const t = await page.evaluate(PAR_SERVICE), x = B.mesures[id], a = attenduDeLaBase(x), p = await page.evaluate(PANNEAU);
    assert.deepEqual(Object.keys(t.rangs), Object.keys(a.rangs), U + id + ' : l’unité et les services de la base, dans le même ordre');
    for (const [c, v] of Object.entries(a.rangs)) {
      assert.deepEqual(t.rangs[c].jours, v.jours, U + id + ', ' + c + ' : chaque jour, la valeur de la base');
      assert.equal(t.rangs[c].moyenne, v.moyenne, U + id + ', ' + c + ' : la moyenne par jour de la base');
      assert.equal(t.rangs[c].total, v.total, U + id + ', ' + c + ' : le total de la base');
    }
    assert.match(t.caption, new RegExp('^La période : ' + a.complets + ' jours? complets? ;'), U + id + ' : les jours complets de la base');
    assert.equal(t.notes, 0, U + id + ' : pas de note sous le tableau');
    const sousAide = Object.entries(p.blocs).find(([h]) => h.startsWith('La mesure : '));
    if (x.note) {
      assert.equal(t.titre, noteDuJour(x.note), U + id + ' : sa note, dans l’infobulle du choix');
      assert.equal(sousAide && sousAide[1], noteDuJour(x.note), U + id + ' : sa note, sous « ? »');
    } else assert.ok(sousAide, U + id + ' : « ? » nomme la mesure');
  }
  await page.locator('#periode-mesure').selectOption('personnes'); await attendre(page, 100);
  const p = await page.evaluate(PANNEAU);
  assert.equal(p.blocs['Comment les jours sont comptés'], B.apres.comment, U + '« Comment les jours sont comptés », mot pour mot');
  assert.equal(p.blocs['Les jours incomplets'], B.apres.explique, U + 'ce qu’est un jour incomplet, mot pour mot');
  // La note du défilement (« Le tableau défile sur le côté… ») part avec le tableau d'avant : plus rien ne défile sur le côté.
  assert.ok(!Object.values(p.blocs).some(t => t.includes(B.apres.defile)), U + 'plus de note du défilement');
  assert.match(p.blocs['Les quatre vues'], /« Jour par jour » : un clic sur un jour, ou Entrée, ouvre son détail ici : par équipe et par compagnie, et sa journée de vols/, U + 'ce que fait un clic sur un jour');
  await page.keyboard.press('Escape'); await attendre(page, 150);
  bilan.push(U + mesures.length + ' mesures : le tableau de la base, valeur pour valeur, dans « Par service » ; leurs notes dans l’infobulle et sous « ? »');

  await vue('jours');
  // Chaque jour : son détail de la base, à côté.
  for (const j of B.jours) {
    await page.locator(`#pv-periode tr[data-pv-jour="${j.date}"] th`).click(); await attendre(page, 200);
    const q = await page.evaluate(PANNEAU), d = await page.evaluate(JOUR);
    assert.ok(q.ouvert && q.aCote && q.genre === 'jour' && !q.fenetre, U + j.date + ' : un clic ouvre son détail à côté, la fenêtre ne défile pas : ' + JSON.stringify(q));
    assert.deepEqual(d.choisies, [j.date], U + j.date + ' : la ligne choisie se voit');
    const e = commeApres(j.equipes, true), c = commeApres(j.compagnies, false);
    assert.deepEqual([d.equipes.caption, d.equipes.colonnes, d.equipes.lignes], [e.caption, e.colonnes, e.lignes], U + j.date + ' : par équipe, comme à la base, service par service (évolution 44 e)');
    assert.deepEqual([d.compagnies.caption, d.compagnies.colonnes, d.compagnies.lignes], [c.caption, c.colonnes, c.lignes], U + j.date + ' : par compagnie, comme à la base, service par service');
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
