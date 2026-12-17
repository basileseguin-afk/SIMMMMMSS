'use strict';
/* Évolution 46 (e) — les petits mots.
 *
 * Sur l'unité fictive et un programme daté fictif de trois jours, à 1 366 × 768 :
 *   1. le fil d'Ariane nomme le groupe du menu, jamais une partie absente du menu : « Lire › … » et « Régler › … » sur
 *      chaque page du menu, « Fichiers » seul ; son lien mène à la première page du groupe (« Synthèse », « Commandes ») ;
 *      « Aller à… » dit le même groupe à côté de chaque page ;
 *   2. la barre du haut : « vols importés le … » (et « commandes fixes seules », « aucun vol ») est soulignée, à l'encre
 *      du texte, comme tout lien (règle 13), dans les deux thèmes ;
 *   3. « Détails › Vols » : la ligne de compte (« Vols chargés à l'heure N sur M ») compte les vols que le handling
 *      charge ; les compteurs, tous les départs de la liste. Un handling qui ne charge qu'une compagnie : les autres vols
 *      ne sont chargés par personne, les compteurs disent « prêts » ; quand le handling charge chaque vol, ils disent
 *      « chargés » et leur nombre à l'heure est celui de la ligne ;
 *   4. « Calage », « Ajouter des mois » : la légende du tableau dit « Ce classeur apporte » pour un classeur des mois
 *      passés, « Ce fichier apporte » pour un export de vols.
 * Évolution 48 (c) :
 *   5. le lien du fil d'Ariane (« Lire », « Régler ») est souligné, à l'encre des liens, dans les deux thèmes (règle 13) ;
 *   6. « Détails › Vols », handling partiel : la ligne de compte dit aussi les vols que personne ne charge (« Vols chargés
 *      à l'heure 2 sur 4 ; 12 vols sans handling ») ; quand le handling charge tout, rien ne s'ajoute ;
 *   7. deux refus disent quoi faire (règle 21) : une condition sans autre équipe dans le service, une présence illisible.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const EX = require('./export-fictif.cjs');
const AF = require('./apprentissage-fictif.cjs');
const T = require('../tableur.js');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const net = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const attendre = (page, ms = 200) => page.waitForTimeout(ms);
/** Le groupe du menu de chaque bloc, et sa première page. */
const GROUPES = { lire: ['Lire', 'j-chiffres'], regler: ['Régler', 'mu-commandes'] };

/** Dans la page : le fil d'Ariane tel qu'il se voit. */
const FIL = () => {
  const vu = e => !!e && !e.hidden && e.getClientRects().length > 0;
  const a = document.getElementById('ariane-partie');
  return { partie: vu(a) ? a.textContent : null, vers: vu(a) ? a.dataset.page : null, titre: document.getElementById('view-title').textContent,
    mots: [...document.querySelectorAll('#ariane > *')].filter(e => vu(e) && e.textContent.trim()).map(e => e.textContent.trim()) };
};
/** Dans la page : le style du lien de la barre du haut. */
const LIEN = () => {
  const b = document.getElementById('vols-origine'), s = getComputedStyle(b), sonde = document.createElement('i');
  sonde.style.color = 'var(--ds-lien)'; document.body.append(sonde); const encre = getComputedStyle(sonde).color; sonde.remove();
  return { texte: net(b.textContent), etat: b.dataset.etat, souligne: s.textDecorationLine, couleur: s.color, encre, page: b.dataset.page };
  function net(x) { return String(x || '').replace(/\s+/g, ' ').trim(); }
};
/** Dans la page : la ligne de compte et les trois compteurs de « Détails › Vols ». */
const VOLS = () => {
  const n = s => String(s || '').replace(/\s+/g, ' ').trim();
  const ligne = [...document.querySelectorAll('#vols-comptes dl > div')].map(e => n(e.querySelector('dt').textContent) + ' ' + n(e.querySelector('dd').textContent)).find(t => /^Vols chargés à l’heure /.test(t)) || '';
  return { ligne, compteurs: [...document.querySelectorAll('#vols-frise .vf-compte')].map(b => [n(b.querySelector('b').textContent), n(b.querySelector('span').textContent)]) };
};

async function fil(page) {
  // 1. Chaque page du menu : le groupe du menu, puis la page.
  const pages = await page.evaluate(() => OrlyOnglets.entrees().flatMap(o => o.pages || [o.id]).map(id => ({ id, bloc: (OrlyOnglets.PARTIES.find(p => p.id === OrlyOnglets.page(id).partie) || {}).bloc || null })));
  assert.ok(pages.length >= 14, 'les pages du menu : ' + pages.map(p => p.id).join(' '));
  const vus = {};
  for (const { id, bloc } of pages) {
    await nav.aller(page, id); await attendre(page, 120);
    const f = await page.evaluate(FIL);
    vus[id] = f.mots.join(' › ');
    if (!bloc) { assert.deepEqual(f.mots, ['Fichiers'], id + ' : « Fichiers » garde sa règle, pas « Fichiers › Fichiers »'); continue; }
    const [nom, premiere] = GROUPES[bloc];
    assert.deepEqual([f.partie, f.vers], [nom, premiere], id + ' : le fil nomme le groupe du menu, son lien mène à sa première page — ' + vus[id]);
    assert.deepEqual(f.mots, [nom, f.titre], id + ' : le groupe, puis la page');
  }
  // Le lien du groupe mène à sa première page.
  for (const [id, attendu] of [['mu-services', 'mu-commandes'], ['mu-pas', 'mu-commandes'], ['v-departs', 'j-chiffres']]) {
    await nav.aller(page, id); await page.locator('#ariane-partie').click(); await attendre(page, 250);
    assert.equal(await page.evaluate(() => document.body.dataset.sous), attendu, id + ' : le groupe mène à « ' + attendu + ' »');
  }
  // « Aller à… » dit le groupe du menu à côté de chaque page.
  await page.locator('#btn-palette').click(); await attendre(page, 200);
  const indices = await page.evaluate(() => [...document.querySelectorAll('#pal-liste [role=group]')].filter(g => g.querySelector('.pal-groupe').textContent === 'Pages')
    .flatMap(g => [...g.querySelectorAll('.pal-option')].map(o => [o.querySelector('.pal-nom').textContent, (o.querySelector('.pal-indice') || {}).textContent || ''])));
  await page.keyboard.press('Escape'); await attendre(page, 150);
  const pagesDites = indices.filter(([nom]) => nom !== 'Accueil' && !/^dans /.test(nom));
  assert.ok(pagesDites.length >= 14, '« Aller à… » propose les pages');
  const autorises = new Set(['Lire', 'Régler', 'Fichiers']);
  for (const [nom, indice] of pagesDites) if (!/^dans /.test(indice)) assert.ok(autorises.has(indice), '« Aller à… », « ' + nom + ' » : ' + indice);
  return vus;
}

async function lien(page, theme) {
  // 2. « vols importés le … » : souligné, à l'encre du texte, comme tout lien ; les autres états aussi.
  const l = await page.evaluate(LIEN);
  assert.match(l.texte, /^vols importés le /, theme + ' : la barre du haut dit d’où vient la journée');
  assert.deepEqual([l.souligne, l.couleur, l.page], ['underline', l.encre, 'v-programme'], theme + ' : « ' + l.texte + ' », souligné, à l’encre des liens — ' + JSON.stringify(l));
  for (const etat of ['fixes', 'aucun']) {
    const e = await page.evaluate(x => { const b = document.getElementById('vols-origine'), avant = b.dataset.etat; b.dataset.etat = x; const s = getComputedStyle(b).textDecorationLine; b.dataset.etat = avant; return s; }, etat);
    assert.equal(e, 'underline', theme + ' : l’état « ' + etat + ' » est souligné aussi');
  }
  return l;
}

/** Dans la page : le lien du fil d'Ariane, tel qu'il se voit, et l'encre des liens. */
const ARIANE = () => {
  const b = document.getElementById('ariane-partie'), s = getComputedStyle(b), sonde = document.createElement('i');
  sonde.style.color = 'var(--ds-lien)'; document.body.append(sonde); const encre = getComputedStyle(sonde).color; sonde.remove();
  return { texte: b.textContent, vu: !b.hidden && b.getClientRects().length > 0, souligne: s.textDecorationLine, couleur: s.color, encre };
};
async function ariane(page, theme) {
  // 5. Le lien du fil d'Ariane, souligné comme tout lien (évolution 48 c).
  const a = await page.evaluate(ARIANE);
  assert.deepEqual([a.vu, a.souligne, a.couleur], [true, 'underline', a.encre], theme + ' : « ' + a.texte + ' », souligné, à l’encre des liens — ' + JSON.stringify(a));
  return a;
}

async function vols(page) {
  // 3. Les deux comptes de « Détails › Vols ».
  await nav.aller(page, 'v-departs'); await attendre(page, 300);
  const tous = await page.evaluate(VOLS);
  assert.match(tous.ligne, /^Vols chargés à l’heure (\d+) sur (\d+)$/, 'la ligne de compte : ' + tous.ligne);
  const [, n] = tous.ligne.match(/^Vols chargés à l’heure (\d+)/);
  assert.deepEqual(tous.compteurs[0], [n, (+n > 1 ? 'vols chargés' : 'vol chargé') + ' à l’heure'], 'le handling charge chaque vol : le compteur dit « chargés », le nombre de la ligne — ' + JSON.stringify(tous));
  // Le handling ne charge plus que la compagnie NORD : les vols des autres ne sont chargés par personne.
  const h = await page.evaluate(() => Sim.ateliers.state.ateliers.find(a => a.type === 'handling').id);
  await page.evaluate(id => Sim.ateliers.changer(() => { Sim.ateliers.state.ateliers.find(a => a.id === id).compagnies = ['NORD']; }, ''), h);
  await attendre(page, 300); await nav.aller(page, 'j-chiffres'); await nav.aller(page, 'v-departs'); await attendre(page, 300);
  const nord = await page.evaluate(VOLS), compte = await page.evaluate(() => ({ handling: (Sim.ateliers.resultat.vols || []).length,
    aHeure: (Sim.ateliers.resultat.vols || []).filter(v => v.aHeure).length }));
  // Évolution 48 (c) : la ligne dit aussi combien de vols ne sont chargés par personne — tous les départs des compteurs,
  // moins ceux du handling.
  const [, n2, m2, k2, mot] = (nord.ligne.match(/^Vols chargés à l’heure (\d+) sur (\d+) ; (\d+) (vols?) sans handling$/) || []);
  assert.ok(n2, 'la ligne dit les vols sans handling : ' + nord.ligne);
  assert.deepEqual([+n2, +m2], [compte.aHeure, compte.handling], 'la ligne : les vols que le handling charge — ' + nord.ligne);
  const tousLesVols = nord.compteurs.reduce((t, c) => t + +c[0], 0);
  assert.deepEqual([+k2, mot], [tousLesVols - compte.handling, +k2 > 1 ? 'vols' : 'vol'], 'les vols que personne ne charge — ' + nord.ligne + ' / ' + JSON.stringify(nord.compteurs));
  assert.ok(+nord.compteurs[0][0] > +n2, 'les compteurs comptent aussi les vols que personne ne charge : ' + JSON.stringify(nord));
  assert.deepEqual(nord.compteurs.map(c => c[1].replace(/^vols? /, '')), [/^1$/.test(nord.compteurs[0][0]) ? 'prêt à l’heure' : 'prêts à l’heure',
    /^[01]$/.test(nord.compteurs[1][0]) ? 'prêt en retard' : 'prêts en retard', /^[01]$/.test(nord.compteurs[2][0]) ? 'pas prêt ou sans équipe' : 'pas prêts ou sans équipe'],
  'un vol que personne ne charge n’est pas dit « chargé » : ' + JSON.stringify(nord));
  return { tous, nord };
}

async function refus(page) {
  // 7. Deux refus disent quoi faire (évolution 48 c, règle 21) ; moins de 12 mots chacun.
  const dit = () => page.locator('#notifs .notif[data-cle="cases"] .notif-texte').innerText().then(net);
  // Une condition ⚡ sur la seule équipe de son service (la Prépa) : aucune autre pour reprendre les jours sans.
  await nav.equipe(page, 'pr'); await attendre(page, 300);
  const avant = await page.evaluate(() => JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === 'pr')));
  await page.locator('#mu-services article.mu-equipe[data-at="pr"] [data-at-action=cond-ajouter]').click(); await attendre(page, 300);
  const condition = await dit();
  assert.equal(condition, 'Refusé : ajoutez d’abord une autre équipe à ce service.');
  assert.equal(await page.evaluate(() => JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === 'pr'))), avant, 'rien ne change');
  // Une présence de l'encadrement illisible, sans champ où le dire : la notification.
  await page.evaluate(() => Sim.ateliers.regleEncadrement('prepa', 1)); await attendre(page, 200);
  const garde = await page.evaluate(() => JSON.stringify(Sim.ateliers.state.encadrement));
  assert.equal(await page.evaluate(() => Sim.ateliers.regleEncadrementHoraires('prepa', '7h', '', null)), false);
  await attendre(page, 200);
  const presence = await dit();
  assert.equal(presence, 'Refusé : présence en HH:MM ou en minutes, de 00:30 à 24:00.');
  assert.equal(await page.evaluate(() => JSON.stringify(Sim.ateliers.state.encadrement)), garde, 'rien ne change');
  // En minutes, comme le dit le refus : acceptée.
  assert.equal(await page.evaluate(() => Sim.ateliers.regleEncadrementHoraires('prepa', '420', '', null)), true, 'des minutes, acceptées');
  await page.locator('#btn-annuler').click(); await attendre(page, 200);
  await page.locator('#btn-annuler').click(); await attendre(page, 200);
  return { condition, presence };
}

async function legende(page, dossier) {
  // 4. « Ajouter des mois » : un classeur des mois passés, puis un export de vols.
  const classeur = path.join(dossier, 'mois-passes-fictif.xlsx');
  fs.writeFileSync(classeur, Buffer.from(T.ecrireClasseur([{ nom: 'Vols', lignes: T.lireCsv(F.volsDatesCsv(3, '2031-03-03')) },
    { nom: 'Heures', lignes: [AF.ENTETES, ['2031-03-03', 'Secteur fictif', 'Rôle fictif', 7, 0, 0, 0]] }])));
  const exportCsv = path.join(dossier, 'export-fictif.csv');
  fs.writeFileSync(exportCsv, EX.csv(EX.lignes({ mois: 1, parMois: 400, debut: '2031-03-01' })));
  const dits = {};
  for (const [quoi, f] of [['classeur', classeur], ['export', exportCsv]]) {
    await nav.aller(page, 'rg-calage'); await attendre(page, 200);
    await page.locator('#rg-calage [data-ca-action="ajouter"]').click(); await attendre(page, 150);
    await page.locator('#ca-fichier').setInputFiles(f);
    await page.waitForSelector('#rg-calage .ca-panneau table caption, #rg-calage .ca-refus', { timeout: 60000 });
    const refus = await page.locator('#rg-calage .ca-refus').count() ? net(await page.locator('#rg-calage .ca-refus').first().textContent()) : '';
    assert.equal(refus, '', quoi + ' : le fichier se lit');
    dits[quoi] = net(await page.locator('#rg-calage .ca-panneau table:not([data-ca-ecartees]) caption').first().textContent());
    await page.locator('#rg-calage .ca-panneau [data-ca-action="fermer"]').first().click(); await attendre(page, 150);
  }
  assert.deepEqual(dits, { classeur: 'Ce classeur apporte', export: 'Ce fichier apporte' }, 'la légende du tableau');
  return dits;
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-petits-mots-'));
  const bilan = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
    await F.charger(page, nav, URL_V1, { csv: F.volsDatesCsv(3, '2031-03-03'), pageId: 'j-chiffres' });
    await page.waitForFunction(() => window.Sim && Sim.ateliers && Sim.ateliers.resultat && Sim.onglets);
    await attendre(page, 400);
    const vus = await fil(page);
    bilan.push('le fil : ' + ['mu-services', 'mu-pas', 'v-departs', 'u-sauvegarde'].map(id => vus[id]).join(' ; '));
    for (const theme of ['clair', 'sombre']) {
      await page.evaluate(s => { if (s) document.documentElement.dataset.theme = 'sombre'; else delete document.documentElement.dataset.theme; }, theme === 'sombre');
      await attendre(page, 100);
      const l = await lien(page, theme);
      bilan.push(theme + ' : « ' + l.texte + ' » ' + l.souligne + ', ' + l.couleur);
      const a = await ariane(page, theme);
      bilan.push(theme + ' : le fil d’Ariane, « ' + a.texte + ' » ' + a.souligne + ', ' + a.couleur);
    }
    await page.evaluate(() => { delete document.documentElement.dataset.theme; });
    const v = await vols(page);
    bilan.push('« Détails › Vols », le handling charge tout : « ' + v.tous.ligne + ' » / ' + v.tous.compteurs.map(c => c.join(' ')).join(', '));
    bilan.push('« Détails › Vols », le handling ne charge que NORD : « ' + v.nord.ligne + ' » / ' + v.nord.compteurs.map(c => c.join(' ')).join(', '));
    const r = await refus(page);
    bilan.push('les refus : « ' + r.condition + ' » ; « ' + r.presence + ' »');
    const d = await legende(page, dossier);
    bilan.push('« Ajouter des mois » : ' + d.classeur + ' (classeur), ' + d.export + ' (export)');
    assert.deepEqual(erreurs, [], 'aucune erreur dans la page');
    await ctx.close();
    for (const l of bilan) console.log('  ' + l);
    console.log('OK petits-mots-browser');
  } finally { await browser.close(); fs.rmSync(dossier, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
