/* Évolution 51 (c) — ce que les pages disent de la passation et d'un shift sans vol (PROMPT 60), à 1 366 × 768.
 *
 * L'unité fictive des tests, son Robot (`rb`) à deux shifts : « Matin » à J-1 05:30 (3 personnes), « Soir » à J-1 13:30 ;
 * 8 h de présence, une pause de 30 min après 4 h de travail (les Réglages), un minimum de 3, 5 postes, 60 plateaux par
 * heure ; trois commandes (NORD, SUD, EST), le dernier vol d'EST fait 75 plateaux ; 60 min d'heures sup permises ; les
 * renforts actifs, le montage peut aider la cuisine (« Qui peut aider qui »).
 *   1. Le jour du test 1 (le Soir saisi à 4) : le Matin laisse la ligne à 13:00, le Soir prend le dernier vol à 13:30.
 *      La fiche du Robot : « 3 pers. · ligne de J-1 05:30 à J-1 13:00 », « 4 pers. · ligne finie à J-1 14:45 ». Le
 *      Planning (J-1) : la part du Matin finit à 13:00, « Reprise par Robot · soir à J-1 13:30 » ; celle du Soir,
 *      « Commencée par Robot · matin (2 vols) » ; pas d'heures sup au Matin. La Synthèse : « matin 3 · soir 4 »,
 *      « ligne finie à J-1 14:45 ».
 *   2. Le jour du test 5 (deux commandes, le Soir calculé) : la ligne finit à 11:00, avant le Soir. Il compte son minimum
 *      et aide : la fiche, « 3 pers. · pas sur la ligne » ; le Planning, sa rangée « 3 pers. » et sa bande d'aide
 *      (« Aide Cuisine froide : 3 personnes, de J-1 20:10 à J-1 21:30 ») ; la Synthèse, « matin 3 · soir 3 » et la cuisine
 *      qui « reçoit 3 pers. ». Nulle part « 0 pers. ».
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const TETE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const L = (id, cie, std, yc) => [id, cie, 'A320', 'DEP', std, '', cie === 'EST' ? 0 : 20, cie === 'EST' ? 0 : 10, yc, cie === 'EST' ? 0 : 4, cie === 'EST' ? 0 : 2].join(',');
const CSV = TETE + '\n' + [L('NO101', 'NORD', '06:00', 90), L('NO103', 'NORD', '06:30', 90), L('SU201', 'SUD', '07:00', 60), L('SU203', 'SUD', '07:30', 60),
  L('ES301', 'EST', '08:00', 60), L('ES303', 'EST', '08:30', 60), L('ES305', 'EST', '09:00', 75), L('OU401', 'OUEST', '10:00', 200)].join('\n') + '\n';

/** L'unité fictive à deux shifts ; le jour du test 1 (`soir` : 4 personnes saisies) ou du test 5 (calculé, sans EST). */
function unite(jour) {
  const s = F.sauvegardeFictive(), at = s.contenu['ory-ateliers-v1'].ateliers;
  const rb = at.find(a => a.id === 'rb'), mo = at.find(a => a.id === 'mo');
  Object.assign(rb, { debut: '05:30', jour: -1, personnes: 3, personnesMin: 3, personnesMax: 5, debit: 60, regime: { actif: true, presence: 480 },
    lots: jour === 5 ? [['NORD/YC'], ['SUD/YC']] : [['NORD/YC'], ['SUD/YC'], ['EST/YC']] });
  delete rb.arretsLigne;
  mo.lots = mo.lots.map(l => l.filter(c => !['NORD/YC', 'SUD/YC', 'EST/YC'].includes(c))).filter(l => l.length);
  s.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Soir', debut: '13:30', jour: -1, personnes: jour === 5 ? null : 4 }] } };
  Object.assign(s.contenu['ory-modele-v1'], { heuresSup: { actif: true, plafond: 60 }, renforts: { actif: true }, regime: { seuils: [{ apres: 240, duree: 30 }], presence: 480 } });
  s.contenu['ory-ateliers-v1'].polyvalence = { prepa: ['cuisine'] };
  return { sauvegarde: s, csv: CSV };
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2031-04-02T08:00:00Z'));
  const attendre = (ms = 400) => page.waitForTimeout(ms);
  const blancs = t => (t || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
  /** La Synthèse : ses petits mots du robot et de l'aide ; la fiche du Robot : « Ce jour-là » ; le Planning à J-1 : ses rangées. */
  const synthese = async () => { await nav.aller(page, 'j-chiffres'); await attendre(500);
    return page.evaluate(() => [...document.querySelectorAll('.sy-table small.sy-shifts, .sy-table small.sy-finie, .sy-table small.sy-aidee')].map(x => x.textContent)); };
  const fiche = async () => { await nav.equipe(page, 'rb'); await page.locator('#mu-services .se-shifts').waitFor(); await attendre();
    return page.evaluate(() => [...document.querySelectorAll('#mu-services .se-shifts tr[data-sh-rangee] .se-sh-jour')].map(t => t.textContent)); };
  const planning = async () => {
    await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await attendre(500);
    await page.locator('#at-planning [data-pg-jour="-1"]').click(); await attendre(500);
    return page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#at-planning .pg-ligne[data-equipe^="rb"]')].map(l => [l.dataset.equipe, {
      personnes: (l.querySelector('.pg-nom') || {}).textContent, lots: [...l.querySelectorAll('.pg-lot')].map(g => g.getAttribute('data-info') || ''),
      aides: [...l.querySelectorAll('.pg-aide')].map(g => g.getAttribute('data-info')), sup: l.querySelectorAll('.pg-sup').length }])));
  };
  const sansZero = async ou => assert.ok(!/(^|\D)0 pers\./.test(blancs(await page.locator('main').first().innerText())), ou + ' : jamais « 0 pers. »');
  let site;
  try {
    /* ---- 1. le jour du test 1 : la passation ---- */
    site = await F.charger(page, nav, URL_V1, { ...unite(1), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    const sy1 = await synthese();
    assert.ok(sy1.includes('matin 3 · soir 4'), JSON.stringify(sy1));
    assert.ok(sy1.includes('ligne finie à J-1 14:45'), JSON.stringify(sy1));
    assert.deepEqual((await fiche()).map(blancs), ['3 pers. · ligne de J-1 05:30 à J-1 13:00', '4 pers. · ligne finie à J-1 14:45']);
    const pl1 = await planning();
    const est = pl1.rb.lots.map(blancs).find(t => /^EST/.test(t));
    assert.match(est, /J-1 11:00 → J-1 13:00/, 'la part du Matin finit à 13:00 : ' + est);
    assert.match(est, /Reprise par Robot · soir à J-1 13:30/, 'le Soir la reprend à son arrivée');
    assert.match(blancs(pl1['rb-s2'].lots[0]), /J-1 13:30 → J-1 14:45 .*Commencée par Robot · matin \(2 vols\)/, pl1['rb-s2'].lots[0]);
    assert.equal(pl1.rb.sup, 0, 'pas d’heures sup au Matin');
    await site.effacer();

    /* ---- 2. le jour du test 5 : un shift sans vol compte son minimum et aide ---- */
    site = await F.charger(page, nav, URL_V1, { ...unite(5), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
    const sy5 = await synthese();
    assert.ok(sy5.includes('matin 3 · soir 3'), JSON.stringify(sy5));
    assert.ok(sy5.some(t => /reçoit 3 pers\. dès J-1 20:10$/.test(t)), JSON.stringify(sy5));
    await sansZero('la Synthèse');
    assert.deepEqual((await fiche()).map(blancs), ['3 pers. · ligne finie à J-1 11:00', '3 pers. · pas sur la ligne']);
    await sansZero('la fiche du Robot');
    const pl5 = await planning();
    assert.match(blancs(pl5['rb-s2'].personnes), /3 pers\.$/, pl5['rb-s2'].personnes);
    assert.deepEqual(pl5['rb-s2'].aides.map(blancs), ['Aide Cuisine froide : 3 personnes, de J-1 20:10 à J-1 21:30']);
    await sansZero('le Planning');
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('robot-shifts-passation-browser : OK');
  } finally {
    if (site) try { await site.effacer(); } catch (e) { /* déjà effacé */ }
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
