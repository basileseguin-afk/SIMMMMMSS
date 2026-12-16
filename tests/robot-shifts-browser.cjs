/* Évolution 47 (d) — le robot à shifts dans la page, sur l'unité fictive, à 1 366 × 768.
 *   1. La fiche du Robot (`rb`), les renforts de l'unité actifs : « Ses shifts », une rangée (l'équipe elle-même, ses
 *      champs, son choix d'effectif lu en entier) ; « + Ajouter un shift » en pose un second, nommé et calculé ; son nom, ses personnes saisies se règlent ;
 *      « Retirer » l'ôte ; Ctrl+Z défait chaque geste jusqu'à l'équipe d'avant, ↷ refait ; « Ligne finie : ses personnes
 *      vont aider … » et le lien « Qui peut aider qui : Réglages → », qui mène aux renforts.
 *   2. Le Planning, partout (test 4 du prompt) : la chaîne « Montage EST » (`mo2`, 3 personnes dès 09:30, minimum 4, les
 *      renforts actifs) s'arrête sous son minimum : sa barre est coupée de 10:30 à 10:57, comme une pause ; son panneau
 *      dit « Arrêtée de 10:30 à 10:57 : 3 personnes pour un minimum de 4 » et nomme ses renforts ; pas de bande « attend
 *      l'amont » ; un nom d'équipe trop long va à la ligne, entier, jamais « … ».
 *   3. Avec deux shifts : au Planning, un rang par shift (« Robot · matin »), la pause hachurée, l'aide, « ligne finie » ;
 *      à la Synthèse, « matin 2 · après-midi 2 » et « ligne finie à … » ; aucune erreur de page.
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const LONG = 'Montage EST de la grande relève du soir et des commandes du quai';

/** L'unité fictive, les renforts actifs ; `p(s)` la retouche. */
function unite(p) {
  const s = F.sauvegardeFictive();
  s.contenu['ory-modele-v1'].renforts = { actif: true };
  if (p) p(s);
  return { sauvegarde: s, csv: F.volsCsv() };
}
const chaine = s => {
  const mo2 = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo2');
  delete mo2.condition; Object.assign(mo2, { nom: LONG, personnes: 3, debut: '09:30', tapis: true, personnesMin: 4 });
};
const deuxShifts = s => { s.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Après-midi', debut: '05:00', jour: 0, personnes: 2 }] } }; };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
  const attendre = (ms = 350) => page.waitForTimeout(ms);
  const etat = () => page.evaluate(() => JSON.stringify({ rb: Sim.ateliers.state.ateliers.find(a => a.id === 'rb'), shifts: Sim.ateliers.state.shifts || null }));
  const rangees = () => page.locator('#mu-services .se-shifts tr[data-sh-rangee]').count();
  const notification = () => page.evaluate(() => { const l = [...document.querySelectorAll('#notifs .notif')].filter(n => !n.classList.contains('sort')); return l.length ? l[l.length - 1].textContent.replace(/[\u00a0\u202f]/g, ' ') : ''; });
  const annuler = async () => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('Control+z'); await attendre(); };
  let site;
  try {
    /* ---- 1. la fiche du Robot ---- */
    site = await F.charger(page, nav, URL_V1, { ...unite(), pageId: 'j-chiffres' });
    await nav.equipe(page, 'rb');
    await page.locator('#mu-services .se-shifts').waitFor();
    const avant = await etat();
    assert.equal(await rangees(), 1, 'une rangée : l’équipe elle-même');
    assert.equal(await page.locator('#mu-services .se-shifts [data-sh-retirer]').count(), 0, 'rien à retirer');
    assert.equal(await page.locator('#mu-services .se-shifts [data-at-champ="debut"]').count(), 1, 'son heure, dans « Ses shifts »');
    assert.equal(await page.locator('#mu-services .mu-equipe-tete [data-at-champ="debut"]').count(), 0, 'plus dans l’en-tête');
    const phrase = await page.locator('#mu-services .se-sh-aide').textContent();
    assert.match(phrase, /^Ligne finie : ses personnes vont aider .+\. Qui peut aider qui : Réglages →$/, phrase);
    // Le choix d'effectif de l'équipe, dans la première rangée, se lit en entier (rien de coupé).
    const choix = await page.evaluate(() => {
      const sel = document.querySelector('#mu-services .se-sh-p1 select[data-at-champ="effectif"]');
      const cs = getComputedStyle(sel), ctx = document.createElement('canvas').getContext('2d');
      ctx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
      // La place du texte : la largeur du choix, moins ses marges et la flèche du choix (une vingtaine de pixels).
      const texte = sel.options[sel.selectedIndex].text, place = sel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 20;
      return { texte, tient: ctx.measureText(texte).width <= place };
    });
    assert.ok(choix.tient, '« ' + choix.texte + ' » se lit en entier');

    await page.locator('#mu-services [data-sh-ajouter="rb"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#mu-services .se-shifts tr[data-sh-rangee]').length === 2);
    await attendre();
    const nom = await page.evaluate(() => Sim.ateliers.state.shifts.rb[1].nom);
    assert.match(await notification(), new RegExp('Shift « ' + nom + ' » ajouté à « Robot »'));
    assert.equal(await page.evaluate(() => Sim.ateliers.state.shifts.rb[1].personnes), null, 'ses personnes, calculées');
    const jour = await page.locator('#mu-services .se-shifts tr[data-sh-rangee]:nth-child(2) .se-sh-jour').textContent();
    assert.match(jour, /^\d+(,\d)? pers\. · (ligne (de|finie)|pas sur la ligne)/, 'Ce jour-là : ' + jour);
    assert.equal(await page.locator('#mu-services .se-shifts [data-sh-retirer]').count(), 2);

    const second = '#mu-services .se-shifts tr[data-sh-rangee]:nth-child(2)';
    await page.locator(second + ' [data-sh-champ="nom"]').fill('Soir'); await page.locator(second + ' [data-sh-champ="nom"]').press('Tab');
    await page.waitForFunction(() => Sim.ateliers.state.shifts.rb[1].nom === 'Soir'); await attendre();
    await page.locator(second + ' [data-sh-champ="mode"]').selectOption('saisi');
    await page.waitForFunction(() => Number.isInteger(Sim.ateliers.state.shifts.rb[1].personnes)); await attendre();
    await page.locator(second + ' [data-sh-champ="personnes"]').fill('3'); await page.locator(second + ' [data-sh-champ="personnes"]').press('Tab');
    await page.waitForFunction(() => Sim.ateliers.state.shifts.rb[1].personnes === 3); await attendre();
    await page.locator(second + ' [data-sh-retirer]').click();
    await page.waitForFunction(() => document.querySelectorAll('#mu-services .se-shifts tr[data-sh-rangee]').length === 1); await attendre();
    assert.match(await notification(), /Shift « Soir » retiré de « Robot »/);

    // Ctrl+Z, geste par geste : le shift revient, avec ses personnes, son nom, puis plus de shift du tout.
    await annuler(); assert.equal(await rangees(), 2, 'Ctrl+Z : le shift retiré revient');
    assert.deepEqual(await page.evaluate(() => [Sim.ateliers.state.shifts.rb[1].nom, Sim.ateliers.state.shifts.rb[1].personnes]), ['Soir', 3]);
    for (let k = 0; k < 4 && await etat() !== avant; k++) await annuler();
    assert.equal(await etat(), avant, 'tout défait : l’équipe d’avant, champ par champ');
    assert.equal(await rangees(), 1);
    await page.locator('#btn-retablir').click(); await attendre();
    assert.equal(await rangees(), 2, '↷ : le shift revient');

    await page.locator('#mu-services .se-sh-aide a[data-lieu="renforts"]').click(); await attendre(600);
    assert.equal(await page.evaluate(() => Sim.onglets.page), 'rg-simulation', 'le lien mène aux réglages des renforts');
    await site.effacer();

    /* ---- 2. le Planning, partout : l'arrêt sous le minimum, les renforts, le nom long ---- */
    site = await F.charger(page, nav, URL_V1, { ...unite(chaine), pageId: 'j-chiffres' });
    await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await attendre(500);
    const lot = await page.evaluate(() => {
      const l = document.querySelector('#at-planning .pg-ligne[data-equipe="mo2"]'), g = l && l.querySelector('.pg-lot');
      const nom = l && l.querySelector('.pg-nom-texte');
      return g && { troue: g.classList.contains('troue'), segs: g.querySelectorAll('.pg-seg').length, amont: g.querySelectorAll('.at-pl-attente').length, info: g.getAttribute('data-info'),
        nom: nom.textContent, haut: nom.getBoundingClientRect().height, ligne: parseFloat(getComputedStyle(nom).lineHeight) };
    });
    assert.ok(lot, 'la barre de « Montage EST »');
    assert.deepEqual([lot.troue, lot.segs, lot.amont], [true, 2, 0], 'coupée comme une pause, sans bande de l’amont');
    assert.match(lot.info, /Arrêtée de 10:30 à 10:57 : 3 personnes pour un minimum de 4/);
    assert.equal(lot.nom, LONG, 'le nom entier');
    assert.ok(!lot.nom.includes('…'));
    assert.ok(lot.haut > lot.ligne * 1.5, 'le nom long va à la ligne');
    await page.locator('#at-planning .pg-ligne[data-equipe="mo2"] .pg-lot').first().click(); await attendre();
    const panneau = (await page.locator('#pg-panneau').textContent()).replace(/\s+/g, ' ');
    assert.match(panneau, /Arrêtée de 10:30 à 10:57 : 3 personnes pour un minimum de 4/, 'le panneau dit les vraies heures');
    assert.match(panneau, /De 10:00 à 11:15, 3 personnes \+ 3 renforts \(Robot, Montage\)/, 'il nomme ses renforts');
    await site.effacer();

    /* ---- 3. deux shifts : le Planning et la Synthèse ---- */
    site = await F.charger(page, nav, URL_V1, { ...unite(deuxShifts), pageId: 'j-chiffres' });
    await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await attendre(500);
    const pl = await page.evaluate(() => ({ noms: [...document.querySelectorAll('#at-planning .pg-ligne[data-equipe^="rb"] .pg-nom-texte')].map(n => n.textContent),
      pauses: document.querySelectorAll('#at-planning .pg-ligne[data-equipe^="rb"] rect.pg-pause').length,
      aide: [...document.querySelectorAll('#at-planning .pg-ligne[data-equipe^="rb"] .pg-aide-mot')].map(t => t.textContent),
      finie: [...document.querySelectorAll('#at-planning .pg-finie-mot')].map(t => t.textContent),
      recu: [...document.querySelectorAll('#at-planning .pg-recu')].map(t => t.textContent) }));
    assert.deepEqual(pl.noms, ['Robot · matin', 'Robot · après-midi']);
    assert.ok(pl.pauses >= 1, 'la pause hachurée');
    assert.ok(pl.aide.length && pl.aide.every(t => /^aide /.test(t)), JSON.stringify(pl.aide));
    assert.equal(pl.finie.length, 1); assert.match(pl.finie[0], /^ligne finie \d\d:\d\d$/);
    assert.ok(pl.recu.length && pl.recu.every(t => /^\+ \d+ du robot$/.test(t)), JSON.stringify(pl.recu));
    await nav.aller(page, 'j-chiffres'); await attendre(500);
    const sy = await page.evaluate(() => [...document.querySelectorAll('.sy-table small.sy-shifts, .sy-table small.sy-finie')].map(x => x.textContent));
    assert.equal(sy[0], 'matin 2 · après-midi 2');
    assert.match(sy[1], /^ligne finie à \d\d:\d\d$/);
    assert.equal(await page.locator('.sy-table thead th').count(), 8, 'huit colonnes');
    assert.deepEqual(erreurs, []);
    console.log('robot-shifts-browser : OK');
  } finally {
    if (site) try { await site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
