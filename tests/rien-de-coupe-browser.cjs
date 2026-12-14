'use strict';
/* Évolution 46 (c) — rien de coupé : la liste des services de « Services et équipes » et la barre « Journée de vols ».
 *
 * Sur l'unité fictive puis sur la grande unité fictive, un programme daté fictif d'un mois (tests/periode-vues-fictif.cjs),
 * à 1 366 × 768, dans le thème clair puis dans le thème sombre :
 *   1. la barre « Journée de vols », sur chaque page qui la porte (`OrlyOnglets.pagesDuJour()`), panneau fermé puis
 *      ouvert — le « ? » de la page quand elle en a un, le panneau d'un point de « Contrôles », « En ce moment »
 *      d'« En direct » — : ses six éléments (le libellé, ‹, la liste, ›, l'étiquette d'état, « La période → ») se
 *      voient, chacun dans la barre ; aucun texte n'est plus large que sa boîte, celui de la liste compris. Avec le
 *      panneau d'un point de « Contrôles », la barre a moins de place : « La période → » passe dessous, à droite ;
 *   2. la liste des services, panneau fermé puis ouvert : aucun texte n'est plus large que sa boîte ; la mention
 *      « Prépa + Montage, d'un bloc » va à la ligne et garde son infobulle.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict');
const { nav, lancer, ouvrir } = require('./periode-vues-page.cjs');

/** Dans la page : ce qui est coupé ou caché dans la barre (une liste vide si rien), et ses lignes. */
const BARRE = () => {
  const b = document.getElementById('periode-bandeau');
  if (!b || b.hidden || !b.getClientRects().length) return { absente: true };
  const B = b.getBoundingClientRect(), cs = getComputedStyle(b);
  const g = B.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), d = B.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
  const nom = e => '« ' + (e.matches('select') ? 'la liste' : e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label')) + ' »';
  const vu = e => { const q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
  const six = ['label', '[data-pv="precedent"]', '#periode-jour', '[data-pv="suivant"]', '.pj-mot', '[data-pv="voir"]'].map(s => b.querySelector(s));
  const defauts = [];
  six.forEach((e, i) => { if (!e || !vu(e)) defauts.push('élément ' + (i + 1) + ' caché'); });
  for (const e of six.filter(x => x && vu(x))) {
    const q = e.getBoundingClientRect();
    if (q.left < g - 1 || q.right > d + 1) defauts.push(nom(e) + ' sort de la barre (' + Math.round(q.left) + '–' + Math.round(q.right) + ' pour ' + Math.round(g) + '–' + Math.round(d) + ')');
    if (q.right > innerWidth + 1) defauts.push(nom(e) + ' sort de l’écran');
    for (const t of [e, ...e.querySelectorAll('*')]) if (t.tagName !== 'SELECT' && vu(t) && t.scrollWidth > t.clientWidth + 1) defauts.push(nom(t) + ' plus large que sa boîte');
  }
  // La liste montre son texte en entier : le texte du jour choisi, mesuré dans sa police, tient dans la liste.
  const s = six[2];
  if (s && vu(s)) {
    const c = getComputedStyle(s), toile = document.createElement('canvas').getContext('2d');
    toile.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;
    const texte = toile.measureText(s.selectedOptions[0].textContent).width, place = s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
    if (texte > place + 1) defauts.push('la liste coupe le jour (' + Math.round(texte) + ' pour ' + Math.round(place) + ')');
  }
  const milieu = e => { const q = e.getBoundingClientRect(); return Math.round((q.top + q.bottom) / 2); };
  const voir = six[5];
  return { defauts, largeur: Math.round(B.width), lignes: new Set(six.filter(x => x && vu(x)).map(milieu)).size,
    voirDessous: voir ? milieu(voir) > milieu(six[0]) + 4 : null, voirADroite: voir ? Math.abs(voir.getBoundingClientRect().right - d) <= 2 : null };
};

/** Dans la page : ce qui est coupé dans la liste des services, et ses mentions « d'un bloc ». */
const LISTE = () => {
  const l = document.querySelector('#mu-services .se-liste');
  if (!l || !l.getClientRects().length) return { absente: true };
  const L = l.getBoundingClientRect();
  const vu = e => { const q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
  const defauts = [];
  if (l.scrollWidth > l.clientWidth + 1) defauts.push('la liste défile sur le côté');
  for (const e of l.querySelectorAll('*')) {
    if (!vu(e) || e.closest('svg')) continue;
    const q = e.getBoundingClientRect(), t = e.textContent.trim().slice(0, 40);
    if (e.scrollWidth > e.clientWidth + 1) defauts.push('« ' + t + ' » plus large que sa boîte (' + e.scrollWidth + ' pour ' + e.clientWidth + ')');
    if (q.left < L.left - 1 || q.right > L.right + 1) defauts.push('« ' + t + ' » sort de la liste');
  }
  const chaines = [...l.querySelectorAll('.mu-svc-chaine')].map(e => ({ texte: e.textContent.replace(/\s+/g, ' ').trim(), titre: e.title,
    lignes: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || '16')) }));
  return { defauts, chaines, services: l.querySelectorAll('.mu-svc').length };
};

/** Le « ? » de la page, s'il y en a un : l'ouvrir ou le fermer. */
async function aide(page, ouvert) {
  const b = page.locator('#page-aide-btn');
  if (!(await b.isVisible())) return false;
  const est = await page.evaluate(() => !document.getElementById('page-aide').hidden);
  if (est !== ouvert) { await b.click(); await page.waitForTimeout(150); }
  return true;
}

async function barre(page, U, quoi, bilan) {
  const m = await page.evaluate(BARRE);
  assert.ok(!m.absente, U + quoi + ' : la barre est là');
  assert.deepEqual(m.defauts, [], U + quoi + ' : rien de coupé ni de caché dans la barre');
  bilan.push(U + quoi + ' : barre de ' + m.largeur + ' px, ' + m.lignes + (m.lignes > 1 ? ' lignes' : ' ligne'));
  return m;
}

async function liste(page, U, quoi, bilan) {
  const m = await page.evaluate(LISTE);
  assert.ok(!m.absente && m.services >= 5, U + quoi + ' : la liste des services');
  assert.deepEqual(m.defauts, [], U + quoi + ' : rien de coupé dans la liste des services');
  assert.ok(m.chaines.length >= 2, U + quoi + ' : deux services faits d’un bloc le disent : ' + JSON.stringify(m.chaines));
  for (const c of m.chaines) {
    assert.match(c.texte, /^\S.* \+ .*, d’un bloc$/, U + quoi + ' : la mention entière');
    assert.equal(c.titre, 'Deux étapes faites d’un bloc, par une même équipe', U + quoi + ' : son infobulle reste');
  }
  bilan.push(U + quoi + ' : ' + m.services + ' services ; ' + m.chaines.map(c => '« ' + c.texte + ' » sur ' + c.lignes + (c.lignes > 1 ? ' lignes' : ' ligne')).join(', '));
}

(async () => {
  const browser = await lancer();
  const bilan = [];
  try {
    for (const unite of ['fictive', 'grande']) {
      const { ctx, page, erreurs } = await ouvrir(browser, unite, 31, 'clair');
      try {
        const pages = await page.evaluate(() => OrlyOnglets.pagesDuJour());
        assert.ok(pages.length >= 10 && pages.includes('mu-pas'), unite + ' : les pages de la barre : ' + pages.join(' '));
        for (const theme of ['clair', 'sombre']) {
          await page.evaluate(s => { if (s) document.documentElement.dataset.theme = 'sombre'; else delete document.documentElement.dataset.theme; }, theme === 'sombre'); await page.waitForTimeout(100);
          const U = unite + ', ' + theme + ' : ';
          // 1. La barre, sur chaque page qui la porte : panneau fermé, puis ouvert.
          for (const id of pages) {
            await nav.aller(page, id); await page.waitForTimeout(150);
            if (id === 'j-plan') {
              const ouvert = await page.evaluate(() => !document.body.classList.contains('sans-en-ce-moment'));
              await barre(page, U, id + (ouvert ? ', « En ce moment » ouvert' : ''), bilan);
              await page.locator('#btn-en-ce-moment').click(); await page.waitForTimeout(200);
              await barre(page, U, id + (ouvert ? ', « En ce moment » fermé' : ', « En ce moment » ouvert'), bilan);
              await page.locator('#btn-en-ce-moment').click(); await page.waitForTimeout(200);
              continue;
            }
            await barre(page, U, id, bilan);
            if (await aide(page, true)) { await barre(page, U, id + ', le « ? » ouvert', bilan); await aide(page, false); }
          }
          // Le panneau d'un point de « Contrôles » : la barre a moins de place ; « La période → » passe dessous, à droite.
          await nav.aller(page, 'mu-pas'); await page.waitForTimeout(200);
          await page.locator('#mu-pas [data-ct-aide]').first().click(); await page.waitForTimeout(250);
          assert.ok(await page.locator('#ct-panneau').isVisible(), U + 'le panneau d’un point est ouvert');
          const m = await barre(page, U, 'mu-pas, le panneau d’un point ouvert', bilan);
          assert.ok(m.voirDessous && m.voirADroite, U + '« La période → » passe dessous, à droite : ' + JSON.stringify(m));
          await page.locator('#ct-panneau [data-ct-fermer]').click(); await page.waitForTimeout(200);
          const f = await barre(page, U, 'mu-pas, le panneau refermé', bilan);
          assert.equal(f.lignes, 1, U + 'le panneau refermé, la barre revient sur une ligne');
          // 2. La liste des services, panneau fermé puis ouvert.
          await nav.aller(page, 'mu-services'); await page.waitForTimeout(250);
          await liste(page, U, 'la liste des services', bilan);
          if (await aide(page, true)) { await liste(page, U, 'la liste des services, le « ? » ouvert', bilan); await aide(page, false); }
        }
        assert.deepEqual(erreurs, [], unite + ' : aucune erreur dans la page');
      } finally { await ctx.close(); }
    }
    for (const l of bilan) console.log('  ' + l);
    console.log('OK rien-de-coupe-browser');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
