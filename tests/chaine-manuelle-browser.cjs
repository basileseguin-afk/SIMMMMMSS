/* Évolution 42 (PROMPT 54) — la chaîne manuelle dans la fiche d'une équipe, dans « Contrôles » et dans le classeur des
 * équipes. Sur l'unité fictive, l'équipe « Montage » (`mo`) :
 *   1. le genre « Chaîne manuelle » se choisit après « Équipe qui prépare » ; le choisir pose la marque, sans minimum
 *      pour tourner ; ses deux bornes ont les mots du robot, en tête de sa fiche, le minimum vide et marqué « à saisir » ;
 *      chaque aide dit, en moins de douze mots, ce que la borne fait à la chaîne ; la marque ne se lit nulle part ;
 *   2. sans minimum, un point « à corriger » dans « Contrôles », dont le bouton met le clavier sur le champ ;
 *   3. les refus : un minimum vide, nul ou négatif (1 au moins, évolution 45 a), des postes de travail sous le minimum, un
 *      minimum au-dessus des postes ;
 *   4. sous son minimum (effectif saisi), elle ne tourne pas : un point à corriger, et « à l'arrêt » dans sa fiche ;
 *   5. tout se défait, par ↶ et par Ctrl+Z, et se refait par ↷ : les bornes, l'entrée dans le genre, la sortie du genre
 *      (qui retire la marque et le minimum, en un geste) ;
 *   6. le classeur des équipes, exporté puis relu, rend la même équipe ; il écrit « chaîne manuelle » et ses deux bornes ;
 *   7. évolution 45 (a) : une sauvegarde qui porte un minimum de 0 se lit sans erreur ; la chaîne est à compléter, comme
 *      sans minimum (le point de « Contrôles », son bouton vers le champ), la journée se calcule, rien n'est écrit ;
 *   8. évolution 45 (b) : ses renforts comptent dans son minimum. « Montage EST » (`mo2`), 3 personnes dès 09:30, chaîne
 *      de minimum 4, les renforts de l'unité actifs : elle tourne grâce à eux, sans point ni « à l'arrêt » ; ses postes
 *      de travail et son minimum changent sa journée, et ↶ et Ctrl+Z les défont.
 * Compagnies, vols, équipes et quantités fictifs. */
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const T = require('../tableur.js');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
let ID = 'mo';
const mots = s => String(s).trim().split(/\s+/).filter(m => !/^[:;—–]$/.test(m)).length;

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-chaine-'));
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, acceptDownloads: true }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const attendre = (ms = 350) => page.waitForTimeout(ms);
  const equipe = () => page.evaluate(id => JSON.parse(JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === id))), ID);
  const champ = nom => page.locator(`#mu-services [data-at="${ID}"] [data-at-champ=${nom}]:visible`).first();
  const ouvrir = async () => { await nav.reglagesEquipe(page, ID); await champ('debut').waitFor(); };
  const lacher = () => page.evaluate(() => document.activeElement && document.activeElement.blur());
  /** Saisit une valeur et attend qu'elle soit gardée (vide : le champ ôté de l'équipe). */
  const saisir = async (nom, valeur) => {
    const f = champ(nom); await f.fill(valeur); await f.press('Tab');
    await page.waitForFunction(([id, nom, v]) => { const a = Sim.ateliers.state.ateliers.find(x => x.id === id); return v === '' ? !(nom in a) : String(a[nom]) === v; }, [ID, nom, valeur]);
    await attendre();
  };
  /** … ou son refus : la raison sous le champ, qui est marqué ; rien n'est gardé. */
  const refuser = async (nom, valeur, raison) => {
    const avant = await equipe(), f = champ(nom); await f.fill(valeur); await f.press('Tab');
    const message = await page.waitForFunction(([id, nom]) => {
      const e = [...document.querySelectorAll(`#mu-services [data-at="${id}"] [data-at-champ=${nom}]`)].find(x => x.getClientRects().length);
      const p = e && e.getAttribute('aria-invalid') === 'true' && document.getElementById(e.getAttribute('aria-describedby') || '');
      return p ? p.textContent : false;
    }, [ID, nom]);
    assert.match(await message.jsonValue(), raison);
    assert.deepEqual(await equipe(), avant, nom + ' « ' + valeur + ' » : rien n’est gardé');
    await attendre();
  };
  const genre = async v => { await champ('type').selectOption(v); await page.waitForFunction(([id, v]) => { const a = Sim.ateliers.state.ateliers.find(x => x.id === id); return v === 'chaine-manuelle' ? a.tapis === true : a.type === v && !a.tapis; }, [ID, v]); await attendre(); };
  const notification = () => page.evaluate(() => {
    const l = [...document.querySelectorAll('#notifs .notif')].filter(n => !n.classList.contains('sort'));
    const n = l.filter(x => x.querySelector('.notif-annuler')).pop();
    return n ? n.querySelector('.notif-texte').textContent.replace(/\s+/g, ' ').trim() : null;
  });
  const points = () => page.evaluate(() => Sim.problemes.liste.filter(p => /^chaine-/.test(p.code || '')).map(p => [p.code, p.niveau, p.equipe, p.titre]));
  const fleche = async id => { await lacher(); await page.locator(id).click(); await attendre(450); };
  const ctrlZ = async (touche = 'Control+z') => { await lacher(); await page.keyboard.press(touche); await attendre(450); };
  const bornes = async () => { const a = await equipe(); return [a.type, a.tapis === true, a.personnesMin ?? null, a.personnesMax ?? null]; };
  try {
    await F.charger(page, nav, URL_V1, { pageId: 'mu-services' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.problemes);
    const montage = await equipe();
    assert.deepEqual([montage.type, montage.tapis, montage.personnesMin, montage.personnes], ['manuel', undefined, undefined, 8], 'une équipe qui prépare, 8 personnes saisies');

    /* ---- 1. le genre, ses deux bornes, leurs aides --------------------------------------------------------------- */
    await ouvrir();
    const options = await champ('type').evaluate(e => [...e.options].map(o => o.textContent.trim()));
    assert.deepEqual(options.slice(0, 3), ['Équipe qui prépare', 'Chaîne manuelle', 'Robot'], 'après « Équipe qui prépare »');
    assert.equal(await page.locator(`#mu-services [data-at="${ID}"] [data-at-champ=personnesMin]`).count(), 0, 'une équipe qui prépare n’a pas de minimum');
    await genre('chaine-manuelle');
    assert.deepEqual(await bornes(), ['manuel', true, null, null], 'la marque, sans minimum ni postes de travail');
    assert.equal(await notification(), 'Type : chaîne manuelle. Son minimum pour tourner est à saisir.');
    await ouvrir();
    assert.equal(await champ('type').evaluate(e => e.selectedOptions[0].textContent.trim()), 'Chaîne manuelle');
    const min = champ('personnesMin'), postes = champ('personnesMax');
    assert.deepEqual([await min.inputValue(), await min.getAttribute('placeholder'), await min.evaluate(e => e.classList.contains('at-a-saisir'))], ['', 'à saisir', true], 'vide, marqué « à saisir »');
    assert.deepEqual([await postes.inputValue(), await postes.getAttribute('placeholder')], ['', 'sans limite']);
    const etiquette = l => l.evaluate(e => { const x = e.closest('label'); return [x.firstChild.textContent.trim(), x.title, !!x.closest('.mu-equipe-tete')]; });
    const [eMin, eMax] = [await etiquette(min), await etiquette(postes)];
    assert.deepEqual([eMin[0], eMax[0]], ['Minimum pour tourner', 'Postes de travail'], 'les mots du robot');
    assert.deepEqual([eMin[2], eMax[2]], [true, true], 'en tête de la fiche, avec ses personnes');
    // Évolution 45 (b) : ses renforts comptent (avant : « Sous ce nombre de personnes, la chaîne ne tourne pas. »).
    assert.equal(eMin[1], 'Sous ce nombre, renforts compris, la chaîne ne tourne pas.');
    assert.equal(eMax[1], 'L’effectif calculé et les renforts s’arrêtent là ; vide : aucune limite.');
    for (const t of [eMin[1], eMax[1]]) assert.ok(mots(t) < 12, '« ' + t + ' » : ' + mots(t) + ' mots');
    assert.match(await page.locator(`#mu-services [data-at="${ID}"] .at-carte-nom span`).first().innerText(), /· chaîne manuelle/, 'son sous-titre dit son genre');
    assert.equal(await page.evaluate(() => /tapis/i.test(document.body.innerText)), false, 'la marque ne se lit pas');

    /* ---- 2. sans minimum : un point à corriger, son bouton mène au champ ---------------------------------------- */
    assert.deepEqual(await points(), [['chaine-minimum', 'corriger', ID, 'Montage : chaîne manuelle sans minimum pour tourner : saisissez-le. D’ici là, aucun minimum ne l’arrête.']]);
    await nav.aller(page, 'mu-pas'); await attendre();
    await page.evaluate(() => { const d = document.querySelector('#mu-pas details.ct-plus'); if (d) d.open = true; });
    // Évolution 43 (b) : le constat à l'écran (avant : « Montage : chaîne manuelle sans minimum pour tourner : saisissez-le… »).
    const point = page.locator('#mu-pas .ct-point').filter({ hasText: 'La chaîne Montage n’a pas de minimum pour tourner.' }).first();
    assert.equal(await point.locator('[data-ct-aller]').innerText(), 'Régler dans Services et équipes →');
    await point.locator('[data-ct-aller]').click(); await attendre(500);
    assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.activeElement.dataset.atChamp, !!document.activeElement.closest('[data-at="mo"]')]),
      ['mu-services', 'personnesMin', true], 'le clavier sur son minimum pour tourner');

    /* ---- 3. les refus, et les deux bornes saisies ---------------------------------------------------------------- */
    // Évolution 45 (a) : 1 au moins (avant : « 0 ou plus », et 0 passait).
    await refuser('personnesMin', '-1', /^Minimum pour tourner : un nombre entier de personnes, 1 ou plus\.$/);
    await refuser('personnesMin', '0', /^Minimum pour tourner : un nombre entier de personnes, 1 ou plus\.$/);
    assert.equal(await champ('personnesMin').getAttribute('min'), '1');
    await saisir('personnesMin', '3');
    assert.deepEqual(await points(), [], 'saisi : plus de point');
    assert.equal(await champ('personnesMin').evaluate(e => e.classList.contains('at-a-saisir')), false);
    // Saisi, il ne se vide plus : il est obligatoire.
    await refuser('personnesMin', '', /^Minimum pour tourner : à saisir, un nombre entier de personnes\.$/);
    await refuser('personnesMax', '2', /^Postes de travail : au moins son minimum pour tourner \(3\), ou vide\.$/);
    await refuser('personnesMax', '0', /^Postes de travail : un nombre entier de 1 à 999, ou vide\.$/);
    await saisir('personnesMax', '10');
    await refuser('personnesMin', '11', /^Minimum pour tourner : au plus ses postes de travail \(10\)\. Augmentez-les d’abord, ou videz-les\.$/);
    assert.deepEqual(await bornes(), ['manuel', true, 3, 10]);

    /* ---- 4. sous son minimum : elle ne tourne pas ------------------------------------------------------------------ */
    // Le Montage a l'effectif que son service impose : 10 personnes dans la journée (8 saisies). Le minimum se juge sur lui.
    await saisir('personnesMin', '9');
    assert.deepEqual(await points(), [], 'à 10 personnes, un minimum de 9 : elle tourne');
    assert.equal(await page.locator(`#mu-services [data-at="${ID}"] .mu-equipe-tete .mu-badge`).count(), 0);
    await saisir('personnesMax', '');
    await saisir('personnesMin', '11');
    assert.deepEqual(await points(), [['chaine-arret', 'corriger', ID, 'Montage : 10 personnes pour un minimum de 11 : la chaîne ne tourne pas, ses commandes ne se font pas.']]);
    const lots = await page.evaluate(id => Sim.ateliers.resultat.lots.filter(l => l.atelier === id).map(l => !!l.impossible), ID);
    assert.ok(lots.length && lots.every(Boolean), 'ses lots ne se font pas');
    assert.match(await page.locator(`#mu-services [data-at="${ID}"] .mu-equipe-tete .mu-badge`).innerText(), /à l’arrêt : 10 pers\. pour un minimum de 11/);
    await saisir('personnesMin', '3'); await saisir('personnesMax', '10');
    assert.deepEqual(await points(), []);

    /* ---- 5. tout se défait ----------------------------------------------------------------------------------------- */
    await ctrlZ();
    assert.deepEqual(await bornes(), ['manuel', true, 3, null], 'Ctrl+Z : sans postes de travail');
    await fleche('#btn-annuler');
    assert.deepEqual(await bornes(), ['manuel', true, 11, null], '↶ : le minimum d’avant');
    await fleche('#btn-retablir'); await fleche('#btn-retablir');
    assert.deepEqual(await bornes(), ['manuel', true, 3, 10], '↷ ↷');
    // Quitter le genre retire la marque et le minimum, et garde ses postes de travail ; un seul geste, qui se défait.
    await ouvrir();
    await genre('manuel');
    assert.deepEqual(await bornes(), ['manuel', false, null, 10]);
    assert.equal(await notification(), 'Type : équipe qui prépare. Son minimum pour tourner est retiré.');
    await ctrlZ();
    assert.deepEqual(await bornes(), ['manuel', true, 3, 10], 'Ctrl+Z : la chaîne revient, avec son minimum');
    await fleche('#btn-retablir');
    assert.deepEqual(await bornes(), ['manuel', false, null, 10], '↷ : de nouveau une équipe qui prépare');
    await fleche('#btn-annuler');
    assert.deepEqual(await bornes(), ['manuel', true, 3, 10], '↶');
    // L'entrée dans le genre se défait aussi : la journée d'avant le premier geste.
    for (let k = 0; k < 8 && (await equipe()).tapis; k++) await ctrlZ();
    assert.deepEqual(await equipe(), montage, 'Ctrl+Z jusqu’au début : l’équipe d’avant, champ pour champ');
    for (let k = 0; k < 8 && !((await bornes())[2] === 3 && (await bornes())[3] === 10); k++) await ctrlZ('Control+Shift+z');
    assert.deepEqual(await bornes(), ['manuel', true, 3, 10], 'Ctrl+Maj+Z : refaite');

    /* ---- 6. le classeur des équipes, exporté puis relu ------------------------------------------------------------- */
    const avant = await equipe();
    await nav.versFichiers(page, '#at-export');
    const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#at-export').click()]);
    const fichier = path.join(dossier, 'equipes.xlsx'); await d.saveAs(fichier);
    const feuilles = await T.lireClasseur(fs.readFileSync(fichier)), eq = T.feuille(feuilles, 'Équipes'), [tete] = eq.lignes;
    const ligne = eq.lignes.find(l => l[tete.indexOf('Identifiant')] === ID);
    assert.deepEqual(['Type', 'Effectif mini robot', 'Postes de travail'].map(c => ligne[tete.indexOf(c)]), ['chaîne manuelle', 3, 10], 'le classeur écrit son genre et ses deux bornes');
    assert.ok(T.feuille(feuilles, 'Lisez-moi').lignes.some(l => /^\s*Chaîne manuelle : une équipe qui prépare/.test(l[0] || '')), 'le Lisez-moi dit ce genre');
    assert.equal(JSON.stringify(feuilles).includes('tapis'), false, 'la marque ne s’écrit pas');
    // Relu : la même équipe. (Changée entre-temps, pour voir le classeur la rendre.)
    await page.evaluate(id => Sim.ateliers.changer(() => { const a = Sim.ateliers.state.ateliers.find(x => x.id === id); delete a.tapis; delete a.personnesMin; }, ''), ID);
    assert.deepEqual((await bornes()).slice(1, 3), [false, null]);
    await nav.versFichiers(page, '#at-import');
    await page.locator('#at-import').setInputFiles(fichier); await attendre(800);
    assert.deepEqual(await equipe(), avant, 'exporté puis relu : la même équipe');

    /* ---- 7. évolution 45 (a) : une sauvegarde qui porte un minimum de 0 ------------------------------------------------ */
    const zero = F.sauvegardeFictive();
    Object.assign(zero.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === ID), { tapis: true, personnesMin: 0 });
    await F.charger(page, nav, URL_V1, { sauvegarde: zero, pageId: 'mu-services' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.problemes);
    assert.equal(await page.evaluate(() => Sim.ateliers.resultat.ok), true, 'la journée se calcule');
    assert.deepEqual(await bornes(), ['manuel', true, 0, null], 'le 0 lu tel quel : rien n’est écrit à sa place');
    assert.deepEqual(await points(), [['chaine-minimum', 'corriger', ID, 'Montage : chaîne manuelle avec un minimum de 0 pour tourner : saisissez-en un, 1 au moins. D’ici là, aucun minimum ne l’arrête.']]);
    await nav.aller(page, 'mu-pas'); await attendre();
    const point0 = page.locator('#mu-pas .ct-point').filter({ hasText: 'La chaîne Montage n’a pas de minimum pour tourner.' }).first();
    await point0.locator('[data-ct-aller]').click(); await attendre(500);
    assert.deepEqual(await page.evaluate(() => [document.body.dataset.sous, document.activeElement.dataset.atChamp, document.activeElement.value, document.activeElement.classList.contains('at-a-saisir')]),
      ['mu-services', 'personnesMin', '0', true], 'son bouton met le clavier sur le champ, qui montre 0, marqué « à saisir »');
    assert.deepEqual(await bornes(), ['manuel', true, 0, null], 'ouvrir la fiche n’écrit rien');
    await saisir('personnesMin', '2');
    assert.deepEqual(await points(), [], 'saisi : plus de point');
    await ctrlZ();
    assert.deepEqual(await bornes(), ['manuel', true, 0, null], 'Ctrl+Z : le 0 d’avant');

    /* ---- 8. évolution 45 (b) : ses renforts comptent dans son minimum -------------------------------------------------- */
    const aidee = F.sauvegardeFictive();
    const est = aidee.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo2');
    delete est.condition;
    Object.assign(est, { personnes: 3, debut: '09:30', tapis: true, personnesMin: 4 });
    aidee.contenu['ory-modele-v1'].renforts = { actif: true };
    await F.charger(page, nav, URL_V1, { sauvegarde: aidee, pageId: 'mu-services' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.problemes);
    ID = 'mo2';
    /** Sa commande : faite ou non, son début et sa fin (hh:mm), ses aides. */
    const journee = () => page.evaluate(() => {
      const r = Sim.ateliers.resultat, l = r.lots.find(x => x.atelier === 'mo2'), v = r.ateliers.find(a => a.id === 'mo2'), P = MoteurProduction;
      return [!l.impossible, P.hhmm(l.debut), l.fin == null ? null : P.hhmm(l.fin), ((v.renforts || {}).de || []).map(x => x.id).sort().join(' ')];
    });
    const badges = () => page.locator(`#mu-services [data-at="mo2"] .mu-equipe-tete .mu-badge`).count();
    assert.deepEqual(await journee(), [true, '10:00', '11:15', 'mo rb'], 'elle tourne dès que ses renforts l’amènent à 4');
    assert.deepEqual(await points(), [], 'elle a atteint son minimum : pas de point');
    await ouvrir();
    assert.equal(await badges(), 0, 'pas « à l’arrêt »');
    // 4 postes de travail : un renfort à la fois, elle finit plus tard. Ctrl+Z les défait.
    await saisir('personnesMax', '4');
    assert.deepEqual(await journee(), [true, '10:00', '11:21', 'mo rb']);
    await ctrlZ();
    assert.deepEqual([await bornes(), await journee()], [['manuel', true, 4, null], [true, '10:00', '11:15', 'mo rb']], 'Ctrl+Z : sans postes de travail');
    // Un minimum de 5 : ↶ le défait.
    await ouvrir();
    await saisir('personnesMin', '5');
    assert.deepEqual(await journee(), [true, '10:00', '11:12', 'mo rb']);
    await fleche('#btn-annuler');
    assert.deepEqual([await bornes(), await journee()], [['manuel', true, 4, null], [true, '10:00', '11:15', 'mo rb']], '↶ : le minimum d’avant');

    assert.deepEqual(erreurs, [], 'aucune erreur dans la page');
    console.log('chaine-manuelle-browser : ok — le genre « Chaîne manuelle » après « Équipe qui prépare », ses deux bornes en tête de la fiche (minimum « à saisir »), leurs aides en moins de douze mots ; le point de « Contrôles » et son bouton ; les refus (dont 0) ; « à l’arrêt » sous le minimum ; ↶, ↷, Ctrl+Z, Ctrl+Maj+Z ; le classeur exporté puis relu ; une sauvegarde au minimum de 0, à compléter ; aidée par ses renforts, elle tourne, sans point');
  } finally { await browser.close(); fs.rmSync(dossier, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
