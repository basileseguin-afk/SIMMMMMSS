/* Évolution 29 (b), PROMPT 43 — « En direct » tient la charte ; rien ne se perd.
 *
 * Sur l'unité fictive et sur la grande unité fictive (49 équipes, 10 compagnies, 37 commandes), un programme daté de trois
 * jours, en relief, à 1 366 × 768 :
 *   1. la page tient le budget de la règle 8 (la mesure de tests/charte-budget-browser.cjs) : 12 boutons au plus, et rien
 *      à déplier — la légende du coin de la vue (la dette de j-plan, décision du 30/11) est derrière le « ? » de la page
 *      depuis le prompt 45b (g) ; la fenêtre ne défile pas ;
 *   2. « En ce moment » est fermé à l'ouverture ; « En ce moment › » l'ouvre à côté de la vue (la scène reste visible), le
 *      même bouton le ferme, à la souris et au clavier ; le choix tient tant qu'on reste sur la page, et la page rouverte
 *      le ferme ;
 *   3. sous la vue, à côté des commandes du temps (lecture, heure, choix du jour, vitesse), une ligne de résumé à l'heure
 *      rejouée : les vols prêts (ou chargés) sur ceux du jour, les personnes au travail, les équipes qui attendent ; elle
 *      suit l'heure rejouée ;
 *   4. le panneau montre ce que la page montrait à la base, à quatre heures de la journée (tests/lire-base.attendu.json) :
 *      le vol suivi, les chiffres cumulés, le corps du panneau, l'horloge ;
 *   5. les boutons partis de la page sont dans le panneau et y servent : « Pas à pas », « Point suivant », « Recommencer »,
 *      « Disposer les zones » ; « ‹ », « › » et « La période → » ne sont plus sur la vue en relief, le choix du jour reste.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
/** Les heures du relevé de la base (min, jour J). */
const HEURES = [240, 420, 600, 900];
const GESTES = ['Pas à pas', 'Point suivant', 'Recommencer', 'Disposer les zones'];
const PARTIS = ['‹', '›', 'La période →'];
const attendre = (page, ms = 250) => page.waitForTimeout(ms);

/** L'état de « En ce moment » : ouvert, le bouton, le panneau à l'écran, à côté de la scène. */
const ETAT = () => {
  const b = document.getElementById('btn-en-ce-moment'), a = document.getElementById('en-ce-moment'), t = document.getElementById('direct-toile');
  const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
  return { ouvert: !document.body.classList.contains('sans-en-ce-moment'), pressed: b.getAttribute('aria-pressed'), expanded: b.getAttribute('aria-expanded'),
    libelle: b.textContent.replace(/\s+/g, ' ').trim(), panneau: a.checkVisibility() && ra.width > 200, aCote: ra.left >= rt.right - 1, scene: rt.width > 400 && rt.height > 300 };
};
/** Ce que montre le panneau, comme le relevé de la base. */
const PANNEAU = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim(), c = document.getElementById('direct-panneau-corps');
  return { suivi: n(c.querySelector('.dp-zone-suivi').innerText), cumul: n(c.querySelector('.dp-zone-cumul').innerText), corps: n(c.querySelector('.dp-zone-corps').innerText),
    horloge: n(document.getElementById('horloge').textContent) };
};
/** La ligne de résumé : ses morceaux, et sa place à côté des commandes du temps. */
const RESUME = () => {
  const p = document.getElementById('direct-resume'), r = p.getBoundingClientRect(), lecteur = document.getElementById('lecteur');
  const vu = e => !!e && e.checkVisibility() && e.getBoundingClientRect().width > 0, rang = e => { const q = e.getBoundingClientRect(); return q.top < r.bottom && q.bottom > r.top; };
  const lecture = lecteur.querySelector('#btn-play'), heure = lecteur.querySelector('.pr-heure'), vitesse = lecteur.querySelector('.vitesse-box'), jour = document.getElementById('periode-jour');
  return { morceaux: [...p.querySelectorAll('.dr-morceau')].map(m => m.textContent), vue: vu(p), dansLeLecteur: lecteur.contains(p),
    aCote: [lecture, heure, vitesse].every(e => vu(e) && rang(e)) && heure.getBoundingClientRect().right <= r.left + 1 && r.right <= vitesse.getBoundingClientRect().left + 1,
    jour: vu(jour), sousLaVue: r.top >= document.getElementById('direct-toile').getBoundingClientRect().bottom - 1 };
};
/** Les chiffres d'une ligne de résumé. */
function lireResume(m) {
  const v = /^(\d+) vols? (prêts?|chargés?) sur (\d+)(?:, (tous à l’heure|à l’heure|dont (\d+) en retard))?$/.exec(m[0]) || /^aucun vol ce jour-là$/.exec(m[0]);
  const p = /^(\d+) personnes? au travail$/.exec(m[1]) || (m[1] === 'personne au travail' ? [m[1], '0'] : null);
  const e = /^(\d+) équipes? attend(?:ent)?$/.exec(m[2]) || (m[2] === 'aucune équipe n’attend' ? [m[2], '0'] : null);
  assert.ok(v && p && e, 'la ligne de résumé : ' + JSON.stringify(m));
  return { prets: +(v[1] || 0), total: +(v[3] || 0), enRetard: +(v[5] || 0), auTravail: +p[1], attendent: +e[1] };
}

async function verifierUnite(page, unite) {
  const U = ' (' + unite + ')', base = L.BASE.direct[unite];
  await nav.aller(page, 'j-plan', { relief: true, panneau: false });
  await page.waitForFunction(() => Sim.direct && Sim.directPanneau && Sim.direct.etatVue().images > 0 && document.querySelector('#direct-resume .dr-morceau'));
  await attendre(page, 400);
  // 1. Le budget : 12 boutons au plus ; plus rien à déplier — la légende est derrière le « ? » de la page (prompt 45b g ;
  //    jusque-là, la dette de j-plan) ; la fenêtre ne défile pas.
  const m = await L.mesurer(page, 'j-plan');
  assert.deepEqual(m.ecart, {}, L.dire('j-plan' + U, m));
  assert.deepEqual(m.detail.deplier, [], 'plus rien à déplier' + U);
  assert.ok(m.detail.boutons.includes('?') && !m.detail.boutons.includes('Légende'), 'le « ? » de la page à la place de « Légende »' + U);
  assert.ok(m.mesures.boutons <= 12 && m.mesures.mots <= 150 && m.mesures.phrases <= 1, L.dire('j-plan' + U, m));
  for (const b of [...GESTES, ...PARTIS]) assert.ok(!m.detail.boutons.includes(b), b + ' a quitté la page' + U);
  assert.ok(base && L.BASE.direct.boutons.length === 19, 'le relevé de la base : 19 boutons');
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), true, 'la fenêtre ne défile pas' + U);
  // 2. Fermé à l'ouverture.
  let e = await page.evaluate(ETAT);
  assert.deepEqual([e.ouvert, e.pressed, e.expanded, e.libelle, e.panneau, e.scene], [false, 'false', null, 'En ce moment ›', false, true], '« En ce moment » fermé à l’ouverture' + U);
  // 3. La ligne de résumé, sous la vue, à côté des commandes du temps.
  const r0 = await page.evaluate(RESUME);
  assert.deepEqual([r0.vue, r0.dansLeLecteur, r0.aCote, r0.jour, r0.sousLaVue, r0.morceaux.length], [true, true, true, true, true, 3], 'la ligne de résumé, à côté des commandes du temps' + U);
  // Le bouton ouvre, à côté de la vue ; le même bouton ferme.
  await page.locator('#btn-en-ce-moment').click(); await attendre(page, 200);
  e = await page.evaluate(ETAT);
  assert.deepEqual([e.ouvert, e.pressed, e.panneau, e.aCote, e.scene], [true, 'true', true, true, true], 'le bouton ouvre le panneau à côté, la scène reste visible' + U);
  await page.locator('#btn-en-ce-moment').click(); await attendre(page, 200);
  e = await page.evaluate(ETAT);
  assert.deepEqual([e.ouvert, e.pressed, e.panneau], [false, 'false', false], 'le même bouton le ferme' + U);
  // Au clavier : Entrée ouvre, Espace ferme, Entrée rouvre.
  await page.locator('#btn-en-ce-moment').focus();
  for (const [touche, ouvert] of [['Enter', true], ['Space', false], ['Enter', true]]) {
    await page.keyboard.press(touche); await attendre(page, 200);
    assert.equal((await page.evaluate(ETAT)).ouvert, ouvert, touche + ' : ' + (ouvert ? 'ouvert' : 'fermé') + U);
  }
  // 4. Le panneau, à quatre heures : ce que la page montrait à la base ; la ligne de résumé suit l'heure rejouée.
  const lus = [];
  for (const t of HEURES) {
    await page.evaluate(t => { Sim.vue.pause(); Sim.vue.allerA(t); }, t); await attendre(page, 350);
    assert.deepEqual(await page.evaluate(PANNEAU), base.heures[t], 'à ' + t + ' min, le panneau montre ce qu’il montrait à la base' + U);
    const r = lireResume((await page.evaluate(RESUME)).morceaux);
    // Les personnes au travail et les présents sans travail : ceux de la ligne « Unité » du panneau d'avant.
    const unite = / Unité (\d+) (\d+) (\d+) (\d+) /.exec(' ' + base.heures[t].corps + ' ');
    assert.ok(unite, 'la ligne « Unité » du relevé à ' + t + U);
    assert.equal(r.auTravail, +unite[1], 'à ' + t + ' min, les personnes au travail' + U);
    assert.equal(r.attendent > 0, +unite[3] > 0, 'à ' + t + ' min, une équipe attend s’il y a des présents sans travail' + U);
    lus.push(r);
  }
  // Le nombre de vols : celui du choix du jour (sans les départs fixes) ; les vols prêts ne font que croître.
  const departs = await page.evaluate(() => +/— (\d+) départ/.exec(document.getElementById('periode-jour').selectedOptions[0].textContent)[1]);
  assert.ok(lus.every(r => r.total === departs), 'les vols du jour : ' + departs + U);
  assert.ok(lus.every((r, i) => !i || r.prets >= lus[i - 1].prets) && lus.some((r, i) => i && r.prets > lus[i - 1].prets), 'les vols prêts suivent l’heure rejouée' + U);
  assert.ok(new Set(lus.map(r => JSON.stringify(r))).size > 1, 'la ligne change avec l’heure' + U);
  // Le choix tient pendant la visite : l'heure qui change, la lecture, laissent le panneau ouvert.
  await page.locator('#btn-play').click(); await attendre(page, 300); await page.evaluate(() => Sim.vue.pause());
  assert.equal((await page.evaluate(ETAT)).ouvert, true, 'le panneau reste ouvert pendant la visite' + U);
  // 5. Les gestes partis de la page, en tête du panneau, et ce qu'ils font.
  assert.deepEqual(await page.locator('#direct-panneau-corps .dp-gestes > button').evaluateAll(bs => bs.map(b => b.textContent.replace(/\s+/g, ' ').trim())), GESTES, 'les gestes, dans le panneau' + U);
  const t0 = await page.evaluate(() => { Sim.vue.pause(); Sim.vue.allerA(300); return Sim.vue.t; });
  await page.locator('#direct-panneau-corps .dp-gestes > button', { hasText: 'Pas à pas' }).click(); await attendre(page, 150);
  assert.ok(await page.evaluate(t => Sim.vue.t > t, t0), '« Pas à pas » avance l’heure' + U);
  const t1 = await page.evaluate(() => Sim.vue.t);
  await page.locator('#direct-point').click(); await attendre(page, 150);
  assert.ok(await page.evaluate(t => Sim.vue.t > t, t1), '« Point suivant » va au moment suivant' + U);
  await page.locator('#direct-panneau-corps .dp-gestes > button', { hasText: 'Recommencer' }).click(); await attendre(page, 150);
  assert.ok(await page.evaluate(() => Sim.vue.t === Sim.vue.debut && !Sim.vue.enMarche), '« Recommencer » revient au début' + U);
  await page.locator('#direct-disposer-btn').click(); await attendre(page, 250);
  assert.ok(await page.evaluate(() => document.body.classList.contains('direct-dispose') && document.getElementById('direct-disposer').checkVisibility()), '« Disposer les zones » ouvre son panneau' + U);
  await page.locator('#dd-fermer').click(); await attendre(page, 250);
  e = await page.evaluate(ETAT);
  assert.deepEqual([await page.evaluate(() => document.body.classList.contains('direct-dispose')), e.ouvert], [false, true], '« Fermer » revient à « En ce moment », ouvert' + U);
  // Le choix du jour reste sur la page ; « ‹ », « › » et « La période → » n'y sont plus.
  const bandeau = await page.evaluate(() => ({ jour: document.getElementById('periode-jour').checkVisibility(),
    partis: [...document.querySelectorAll('#periode-bandeau [data-pv="precedent"], #periode-bandeau [data-pv="suivant"], #periode-bandeau [data-pv="voir"]')].filter(b => b.checkVisibility()).length }));
  assert.deepEqual(bandeau, { jour: true, partis: 0 }, 'le choix du jour reste, sans « ‹ », « › » ni « La période → »' + U);
  // Panneau ouvert, la page à côté garde ses boutons (le panneau porte ceux de la base : un par service, les gestes).
  const horsPanneau = await page.evaluate(() => [...document.querySelectorAll('#workspace button, #workspace summary')]
    .filter(b => !b.closest('#en-ce-moment') && b.checkVisibility() && b.getBoundingClientRect().width > 0).length);
  assert.ok(horsPanneau <= 12, 'panneau ouvert : la page à côté garde 12 boutons au plus (' + horsPanneau + ')' + U);
  // Une autre page, puis « En direct » : fermé de nouveau.
  await nav.aller(page, 'j-chiffres'); await attendre(page, 200);
  await nav.aller(page, 'j-plan', { relief: true, panneau: false }); await attendre(page, 400);
  e = await page.evaluate(ETAT);
  assert.deepEqual([e.ouvert, e.pressed], [false, 'false'], 'rouverte, la page ferme « En ce moment »' + U);
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    // La référence (tests/lire-base.attendu.json) date d'avant la règle d'enchaînement (évolution 31, qui joue par
    // défaut) : la page la joue coupée.
    await require('./enchainement-fictif.cjs').couperDansLaPage(ctx);
    const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    for (const unite of ['fictive', 'grande']) {
      const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
      if (unite === 'grande') assert.deepEqual(L.G.taille(), { equipes: 49, compagnies: 10, commandes: 37 }, 'la grande unité : au moins 40 équipes, 10 compagnies, 30 commandes');
      await verifierUnite(page, unite);
      await site.effacer();
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('direct-charte-browser : ok — sur l’unité fictive et la grande unité fictive : 12 boutons, rien à déplier (la légende derrière le « ? »), « En ce moment » fermé à l’ouverture et ouvert à côté par son bouton (souris, clavier), la ligne de résumé à l’heure rejouée, le panneau égal à la base à quatre heures, les gestes partis dans le panneau.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
