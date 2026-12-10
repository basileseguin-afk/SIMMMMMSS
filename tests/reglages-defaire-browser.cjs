/* Évolution 37 (PROMPT 45e) — tout réglage de « Réglages » se défait (charte, règle 19).
 *
 * Sur l'unité fictive (tests/lire-charte.cjs : un programme daté fictif de trois jours), à 1 366 × 768, chaque geste du
 * relevé (PROMPT 45e a, `GESTES`) — chaque champ, case, liste de choix et bouton des dix sections qui écrit un réglage, et
 * « Remettre les temps par vol d'exemple » — est fait trois fois :
 *   1. le geste, puis sa notification : elle dit ce qui a changé (`dit`), en moins de douze mots, et porte « Annuler »,
 *      qui le défait ;
 *   2. le geste, puis Ctrl+Z, hors d'un champ de saisie, le défait ;
 *   3. le geste, puis ↶ le défait, ↷ le refait, ↶ le défait encore ;
 * et chaque fois, la valeur à l'écran (les champs de la section et son texte), la valeur gardée (les entrées du
 * navigateur, les horaires des vols) et le résultat d'une journée (le calcul, et ce que les seuils d'alerte en lisent)
 * redeviennent ceux d'avant le geste ; ↷ rend ceux d'après lui. L'état de sauvegarde suit : marqué « Sauvegardé » avant
 * le geste, il dit « Non sauvegardé » après lui, et encore après ↶ (le retour en arrière s'écrit). Évolution 38 (PROMPT
 * 45f) : les horaires des vols entrent dans la sauvegarde (« ory-horaires-vols-v1 ») ; leurs deux gestes la changent
 * comme les autres, et la valeur gardée lit leur entrée.
 *   4. Une saisie refusée (règle 21) n'entre pas dans l'historique.
 *   5. Plusieurs frappes dans un même champ font un seul pas, à la sortie du champ ou à la validation ; un glissé du
 *      curseur, un seul pas.
 *   6. La lecture seule verrouille comme avant : la page se ferme, ni Ctrl+Z ni ↶ ne changent rien.
 *   7. Les dix sections restent au budget de la charte ; le résultat d'une journée est celui de la base.
 * Les échecs sont rassemblés, geste par geste, puis dits ensemble : sur la base du prompt (74353c8), ce test échoue pour
 * les gestes que le RAPPORT 45d nomme (question 1), et la liste le montre (RAPPORT 45e). Le tableau de ce qui marche se
 * lit à la fin de la sortie (`RELEVE=1` : une ligne par geste).
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), crypto = require('node:crypto');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 300) => page.waitForTimeout(ms);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const nMots = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;

/** Le résultat d'une journée (Sim.ateliers.resultat) de l'unité fictive, le même depuis 40a9df6 (tests/reglages-sections-browser.cjs). */
const BASE_RESULTAT = '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d';
const SECTIONS = ['horaires', 'retours', 'materiel', 'rythme', 'pauses', 'heures-sup', 'renforts', 'ordre', 'spml', 'seuils'];

/* ---- ce qui prépare un geste : des gestes eux aussi, à la souris, qu'on ne refait pas s'ils sont faits -------------- */
const choisir = async (page, id) => { await page.locator(`#view-reglages [data-rs-choisir="${id}"]`).click(); await attendre(page, 150); };
async function cocher(page, s, sel, oui = true) {
  await choisir(page, s);
  const c = page.locator('#rg-modele ' + sel).first();
  if ((await c.isChecked()) !== oui) { await c.click(); await attendre(page, 400); }
}
const heuresSup = page => cocher(page, 'heures-sup', '[data-hs-actif]');
const renforts = page => cocher(page, 'renforts', '[data-rf-actif]');
/** Un service qui en aide un autre que le sien : « Revenir au défaut » se montre sur sa ligne. */
async function polyvalence(page) {
  await renforts(page);
  if (await page.locator('#rg-modele [data-rf-defaut]').count()) return;
  await page.locator('#rg-modele [data-rf-cible]:not([disabled])').first().click(); await attendre(page, 400);
}
/** Un seuil qui n'est pas à son défaut : « Revenir aux défauts » se montre. */
async function unSeuil(page) {
  await choisir(page, 'seuils');
  if (await page.locator('#rg-modele [data-seuils-defaut]').count()) return;
  const c = page.locator('#rg-modele [data-seuil="ecartPersonnes"]'); await c.click(); await c.fill('4'); await c.press('Tab'); await attendre(page, 400);
}
/** Des temps par vol qui ne sont pas ceux d'exemple : « Remettre les temps par vol d'exemple » les remplace. */
async function tempsAMoi(page) {
  await page.evaluate(() => {
    const P = MoteurProduction, e = Sim.reglages.etat, demo = JSON.stringify(P.BAREME_DEMO);
    if (JSON.stringify(e.bareme) !== demo) return;
    const s = Object.keys(e.bareme)[0], k = Object.keys(e.bareme[s])[0];
    Sim.reglages.changer(() => { Sim.reglages.etat.bareme[s][k] = (+Sim.reglages.etat.bareme[s][k] || 0) + 7; }, '');
  });
  await attendre(page, 300);
}

/**
 * Le relevé (PROMPT 45e a) : chaque geste qui écrit un réglage, dans sa section. `sel` : l'élément, dans la fiche ; `dans` :
 * ailleurs dans la page ; `remplir` (puis Tab), `choisir`, `touche` (le clavier sur l'élément) ou un clic ; `avant` : ce
 * qui doit être en place pour qu'il se montre ; `dit` : ce que sa notification doit dire ; `horsSauvegarde` : la
 * sauvegarde ne le garde pas (aucun depuis l'évolution 38 : les horaires des vols s'y gardent). Les boutons qui ne règlent rien (le choix d'une section, « ? », un lien vers une autre page,
 * « Comparer J+1 et planche retour », qui retient deux essais) ne sont pas des réglages : RAPPORT 45e, tableau de (a).
 */
const GESTES = [
  { id: 'horaires › Décaler tous les vols', s: 'horaires', sel: '#shift', touche: 'ArrowRight', dit: /\+5 min/ },
  { id: 'horaires › Repas prêts combien de minutes avant le départ ?', s: 'horaires', sel: '#loadDelay', remplir: '50', dit: /50 min/ },
  { id: 'retours › D’où viennent les retours ?', s: 'retours', sel: '[data-at-champ="mat-retours"]', choisir: 'programme', dit: /[Rr]etours/ },
  { id: 'retours › Délai après atterrissage', s: 'retours', sel: '[data-at-champ="mat-delai"]', remplir: '40', dit: /40 min/ },
  { id: 'retours › Sale de la veille', s: 'retours', sel: '[data-at-champ="mat-sale"]', remplir: '7', dit: /\b7 u\b/ },
  { id: 'materiel › Matériel en boucle', s: 'materiel', sel: '[data-at-champ="mat-actif"]', dit: /[Mm]atériel/ },
  { id: 'materiel › Propre à l’ouverture', s: 'materiel', sel: '[data-at-champ="mat-stock"]', remplir: '12', dit: /\b12 u\b/ },
  ...['BC', 'PC', 'YC', 'CREW', 'SPML'].map(c => ({ id: 'materiel › ' + c + ' : unités par vol', s: 'materiel', sel: `[data-at-champ="mat-unite"][data-cabine="${c}"]`, remplir: '3', dit: new RegExp(c + '.*\\b3\\b') })),
  { id: 'rythme › Rythme', s: 'rythme', sel: '#rg-rendement', touche: 'ArrowLeft', dit: /[Rr]ythme/ },
  { id: 'pauses › Travail avant la pause 1', s: 'pauses', sel: '[data-rg-champ="seuil-apres"][data-index="0"]', remplir: '200', dit: /[Pp]ause 1.*200 min/ },
  { id: 'pauses › Durée de la pause 1', s: 'pauses', sel: '[data-rg-champ="seuil-duree"][data-index="0"]', remplir: '20', dit: /[Pp]ause 1.*20 min/ },
  { id: 'pauses › Retirer (pause 2)', s: 'pauses', sel: '[data-rg-action="seuil-retirer"][data-index="1"]', dit: /[Pp]ause retirée/ },
  { id: 'pauses › + Pause', s: 'pauses', sel: '#rg-seuil-ajouter', dit: /[Pp]ause ajoutée/ },
  { id: 'pauses › Temps de présence d’une équipe', s: 'pauses', sel: '#rg-presence', remplir: '480', dit: /480 min/ },
  { id: 'heures-sup › Une équipe qui n’a pas fini reste', s: 'heures-sup', sel: '[data-hs-actif]', dit: /[Hh]eures supplémentaires/ },
  { id: 'heures-sup › Plafond par personne et par jour', s: 'heures-sup', sel: '[data-hs-plafond]', remplir: '4', avant: heuresSup, dit: /\b4 h\b/ },
  { id: 'renforts › Une équipe qui a fini va aider', s: 'renforts', sel: '[data-rf-actif]', dit: /[Rr]enforts/ },
  { id: 'renforts › Qui peut aider qui (une case)', s: 'renforts', sel: '[data-rf-cible]:not([disabled])', avant: renforts, dit: /aide/ },
  { id: 'renforts › Revenir au défaut', s: 'renforts', sel: '[data-rf-defaut]', avant: polyvalence, dit: /son service et ses annexes/ },
  { id: 'renforts › Efficacité d’un renfort du même service', s: 'renforts', sel: '[data-rf="efficacite"]', remplir: '0.7', avant: renforts, dit: /0,7/ },
  { id: 'renforts › Efficacité d’un renfort d’un autre service', s: 'renforts', sel: '[data-rf="efficaciteAutreService"]', remplir: '0.5', avant: renforts, dit: /0,5/ },
  { id: 'renforts › Délai d’arrivée d’un renfort', s: 'renforts', sel: '[data-rf="delai"]', remplir: '15', avant: renforts, dit: /15 min/ },
  { id: 'renforts › Un renfort peut rester en heures supplémentaires', s: 'renforts', sel: '[data-rf-sup]', avant: renforts, dit: /[Rr]enfort/ },
  { id: 'ordre › Un lot prêt n’attend pas un lot en retard', s: 'ordre', sel: '[data-os-actif]', dit: /[Oo]rdre souple/ },
  { id: 'spml › Une cabine d’un service', s: 'spml', sel: '[data-spml-cabine]', dit: /repas spéciaux/ },
  { id: 'seuils › Écart de personnes à signaler', s: 'seuils', sel: '[data-seuil="ecartPersonnes"]', remplir: '5', dit: /\b5 personnes\b/ },
  { id: 'seuils › Attente d’un arrivage', s: 'seuils', sel: '[data-seuil="attenteLot"]', remplir: '300', dit: /300 min/ },
  { id: 'seuils › Retard', s: 'seuils', sel: '[data-seuil="retard"]', remplir: '5', dit: /\b5 min\b/ },
  { id: 'seuils › Occupation', s: 'seuils', sel: '[data-seuil="occupation"]', remplir: '90', dit: /90 %/ },
  { id: 'seuils › Durée maximale d’un stock', s: 'seuils', sel: '[data-seuil="dureeStockMax"]', remplir: '120', dit: /120 min/ },
  { id: 'seuils › Revenir aux défauts', s: 'seuils', sel: '[data-seuils-defaut]', avant: unSeuil, dit: /défauts/ },
  { id: 'la page › Remettre les temps par vol d’exemple', s: 'horaires', dans: '#view-reglages .rs-pied', sel: '#rg-reset', avant: tempsAMoi, dit: /exemple|démonstration/ }
];
const MODES = ['notif', 'ctrlZ', 'fleches'];

/* ---- lire la page ------------------------------------------------------------------------------------------------ */
/** Ce que la page montre et garde : les champs de la section et son texte ; les entrées du navigateur et les horaires des
 *  vols ; le résultat d'une journée et ce que les seuils en lisent ; l'état de sauvegarde. Les grands textes, hachés. */
const lire = page => page.evaluate(() => {
  const h = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const f = document.getElementById('rg-modele'), vu = e => e.getClientRects().length > 0;
  const champs = [...f.querySelectorAll('input, select')].filter(vu)
    .map(e => (e.dataset.atChamp || e.dataset.rgChamp || e.dataset.seuil || e.dataset.rf || e.id || e.type) + '=' + (e.type === 'checkbox' ? e.checked : e.value));
  const garde = ['ory-modele-v1', 'ory-ateliers-v1', 'ory-seuils-v1', 'ory-horaires-vols-v1'].map(k => localStorage.getItem(k));
  return { ecran: h(JSON.stringify(champs) + '|' + f.innerText.replace(/\s+/g, ' ').trim()), champs: champs.join(' '),
    garde: h(JSON.stringify(garde)) + ' · ' + Sim.cfg.shift + ' · ' + Sim.cfg.loadDelay,
    resultat: h(JSON.stringify(Sim.ateliers.resultat)), reponses: h(JSON.stringify(Sim.reponses ? Sim.reponses() : null)),
    sauvegarde: window.OrlyEtatSauvegarde ? OrlyEtatSauvegarde.lireEtat().etat : null };
});
const CLES = ['ecran', 'garde', 'resultat', 'reponses'];
/** Ce qui diffère entre deux lectures (rien : elles se valent). */
const ecart = (a, b) => CLES.filter(k => a[k] !== b[k]);
/** La notification du geste : la dernière qui porte « Annuler », sinon la dernière. */
const notification = page => page.evaluate(() => {
  const l = [...document.querySelectorAll('#notifs .notif')].filter(n => !n.classList.contains('sort'));
  const n = l.filter(x => x.querySelector('.notif-annuler')).pop() || l.pop();
  return n ? { texte: n.querySelector('.notif-texte').textContent.replace(/\s+/g, ' ').trim(), annuler: !!n.querySelector('.notif-annuler') } : null;
});
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif').forEach(n => n.remove()));
const lacher = page => page.evaluate(() => document.activeElement && document.activeElement.blur());
/** ↶ (`#btn-annuler`) ou ↷ (`#btn-retablir`), s'il est allumé ; éteint : rien, et faux. */
async function fleche(page, id) { const b = page.locator(id); if (!(await b.isEnabled())) return false; await b.click(); await attendre(page, 450); return true; }

/** Le geste, comme à la main, dans sa section. */
async function faire(page, g) {
  await choisir(page, g.s);
  const el = page.locator((g.dans || '#rg-modele') + ' ' + g.sel).first();
  await el.scrollIntoViewIfNeeded();
  if (g.remplir !== undefined) { await el.click(); await el.fill(g.remplir); await el.press('Tab'); }
  else if (g.choisir) await el.selectOption(g.choisir);
  else if (g.touche) { await el.focus(); await el.press(g.touche); }
  else await el.click();
  await attendre(page, 450); await lacher(page);
}

/* ---- une page ---------------------------------------------------------------------------------------------------- */
async function ouvrir(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await L.charger(page, nav, URL_V1, 'fictive', 'j-chiffres');
  await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
  await nav.aller(page, 'rg-simulation'); await attendre(page, 400); await sansNotifs(page);
  return { page, erreurs, site, fermer: async () => { await site.effacer(); await page.close(); } };
}

/**
 * Un essai d'un geste (`mode` : « notif », « ctrlZ », « fleches ») : ce qui rate, en mots. Rien ne rate : la page est
 * revenue où elle était avant le geste. `releve` reçoit ce qui marche (le tableau de a).
 */
async function essai(page, g, mode, releve) {
  if (g.avant) await g.avant(page);
  await choisir(page, g.s); await sansNotifs(page);
  if (mode === 'fleches') await page.evaluate(() => { if (window.OrlyEtatSauvegarde) { OrlyEtatSauvegarde.sauvegarde(); if (OrlyEtatSauvegarde.maj) OrlyEtatSauvegarde.maj(); } });
  const a = await lire(page);
  await faire(page, g);
  const e = await lire(page), rate = [];
  if (!ecart(a, e).length) return ['le geste ne change rien (' + a.champs + ')'];
  const defait = async quoi => {
    const d = await lire(page), x = ecart(a, d);
    if (x.length) rate.push(quoi + ' ne le défait pas : ' + x.join(', ') + ' (avant : ' + a.champs + ' ; après : ' + d.champs + ')');
    return !x.length;
  };
  if (mode === 'notif') {
    const n = await notification(page);
    releve.notif = n ? n.texte + (n.annuler ? '' : ' [sans « Annuler »]') : 'aucune';
    if (!n) rate.push('aucune notification');
    else {
      if (!n.annuler) rate.push('notification sans « Annuler » : « ' + n.texte + ' »');
      if (nMots(n.texte) >= 12) rate.push('notification de ' + nMots(n.texte) + ' mots : « ' + n.texte + ' »');
      if (g.dit && !g.dit.test(n.texte)) rate.push('la notification ne dit pas ce qui a changé : « ' + n.texte + ' »');
    }
    if (!n || !n.annuler) return rate;
    await page.locator('#notifs .notif:not(.sort) .notif-annuler').last().click(); await attendre(page, 450);
    releve.viaNotif = await defait('« Annuler » de la notification');
    return rate;
  }
  if (mode === 'ctrlZ') {
    await lacher(page); await page.keyboard.press('Control+z'); await attendre(page, 450);
    releve.ctrlZ = await defait('Ctrl+Z');
    return rate;
  }
  const veut = g.horsSauvegarde ? 'sauvegarde' : 'non-sauvegarde';
  if (e.sauvegarde !== veut) rate.push('après le geste, l’état de sauvegarde dit « ' + e.sauvegarde + ' » (attendu : ' + veut + ')');
  const un = page.locator('#btn-annuler'), re = page.locator('#btn-retablir');
  if (!(await un.isEnabled())) { releve.annuler = false; rate.push('↶ éteint après le geste'); return rate; }
  await un.click(); await attendre(page, 450);
  releve.annuler = await defait('↶');
  if (!releve.annuler) return rate;
  const d = await lire(page);
  if (d.sauvegarde !== veut) rate.push('défait par ↶, l’état de sauvegarde dit « ' + d.sauvegarde + ' » (attendu : ' + veut + ')');
  if (!(await re.isEnabled())) { releve.retablir = false; rate.push('↷ éteint après ↶'); return rate; }
  await re.click(); await attendre(page, 450);
  const r = await lire(page), xr = ecart(e, r);
  releve.retablir = !xr.length;
  if (xr.length) { rate.push('↷ ne le refait pas : ' + xr.join(', ') + ' (après le geste : ' + e.champs + ' ; après ↷ : ' + r.champs + ')'); return rate; }
  await un.click(); await attendre(page, 450);
  await defait('↶ après ↷');
  return rate;
}

/** 4. Une saisie refusée n'entre pas dans l'historique : après elle, un ↶ défait ce qui la précédait, pas elle. */
async function refusees(page) {
  const rate = [];
  const cas = [
    { id: 'horaires › Repas prêts… : 5 min', s: 'horaires', sel: '#loadDelay', remplir: '5', avant: async p => faire(p, { s: 'horaires', sel: '#loadDelay', remplir: '55' }) },
    { id: 'heures-sup › Plafond : 20 h', s: 'heures-sup', sel: '[data-hs-plafond]', remplir: '20', avant: async p => { await cocher(p, 'heures-sup', '[data-hs-actif]', false); await heuresSup(p); } },
    { id: 'renforts › Efficacité : 9', s: 'renforts', sel: '[data-rf="efficacite"]', remplir: '9', avant: async p => { await cocher(p, 'renforts', '[data-rf-actif]', false); await renforts(p); } },
    { id: 'seuils › Retard : « bientôt »', s: 'seuils', sel: '[data-seuil="retard"]', remplir: 'bientôt', avant: async p => faire(p, { s: 'seuils', sel: '[data-seuil="retard"]', remplir: '3' }) }
  ];
  for (const c of cas) {
    const zero = await lire(page);
    await c.avant(page);
    const a = await lire(page);
    await faire(page, c);
    const e = await lire(page);
    if (ecart(a, e).filter(k => k !== 'ecran').length) rate.push(c.id + ' : refusée, elle change pourtant ' + ecart(a, e).join(', '));
    if (!(await fleche(page, '#btn-annuler'))) { rate.push(c.id + ' : ↶ éteint après le refus : ce qui le précédait ne se défait pas'); continue; }
    const d = await lire(page), x = ecart(zero, d).filter(k => k !== 'ecran');
    if (x.length) rate.push(c.id + ' : un ↶ après le refus ne défait pas ce qui le précédait (' + x.join(', ') + ')');
  }
  return rate;
}

/** 5. Plusieurs frappes dans un champ, un glissé du curseur : un seul pas chacun. */
async function unSeulPas(page) {
  const rate = [];
  const frappes = [
    { id: 'retours › Délai après atterrissage, « 4 », « 5 », Tab', s: 'retours', sel: '[data-at-champ="mat-delai"]', texte: '45', fin: 'Tab' },
    { id: 'seuils › Retard, « 1 », « 2 », Entrée', s: 'seuils', sel: '[data-seuil="retard"]', texte: '12', fin: 'Enter' },
    { id: 'horaires › Repas prêts…, « 6 », « 5 », Tab', s: 'horaires', sel: '#loadDelay', texte: '65', fin: 'Tab' }
  ];
  for (const c of frappes) {
    await choisir(page, c.s); await sansNotifs(page);
    const a = await lire(page), el = page.locator('#rg-modele ' + c.sel);
    await el.click(); await el.fill(''); await el.pressSequentially(c.texte, { delay: 60 }); await el.press(c.fin);
    await attendre(page, 450); await lacher(page);
    const e = await lire(page);
    if (!ecart(a, e).length) { rate.push(c.id + ' : rien n’a changé'); continue; }
    await page.keyboard.press('Control+z'); await attendre(page, 450);
    const x = ecart(a, await lire(page));
    if (x.length) rate.push(c.id + ' : un Ctrl+Z ne revient pas avant la saisie (' + x.join(', ') + ')');
  }
  // Le curseur « Décaler tous les vols », glissé à la souris : un seul pas.
  await choisir(page, 'horaires'); await sansNotifs(page);
  const a = await lire(page), b = await page.locator('#rg-modele #shift').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  for (let i = 1; i <= 6; i++) { await page.mouse.move(b.x + b.width / 2 + i * b.width / 20, b.y + b.height / 2); await attendre(page, 60); }
  await page.mouse.up(); await attendre(page, 450); await lacher(page);
  const e = await lire(page);
  if (!ecart(a, e).length) rate.push('horaires › Décaler tous les vols, glissé : rien n’a changé');
  else if (!(await fleche(page, '#btn-annuler'))) rate.push('horaires › Décaler tous les vols, glissé : ↶ éteint');
  else {
    const x = ecart(a, await lire(page));
    if (x.length) rate.push('horaires › Décaler tous les vols, glissé : un ↶ ne revient pas avant le glissé (' + x.join(', ') + ')');
  }
  return rate;
}

/** 6. La lecture seule : la page « Réglages » se ferme ; ni Ctrl+Z ni ↶ ne changent rien. */
async function lectureSeule(page) {
  const rate = [];
  await faire(page, { s: 'ordre', sel: '[data-os-actif]' });
  const a = await lire(page);
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 400);
  if (await page.evaluate(() => document.body.dataset.sous) === 'rg-simulation') rate.push('lecture seule : la page « Réglages » reste ouverte');
  await page.keyboard.press('Control+z'); await attendre(page, 400);
  if (await page.locator('#btn-annuler').isEnabled()) rate.push('lecture seule : ↶ allumé');
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 300);
  await nav.aller(page, 'rg-simulation'); await attendre(page, 300); await choisir(page, 'ordre');
  const x = ecart(a, await lire(page)).filter(k => k !== 'ecran');
  if (x.length) rate.push('lecture seule : Ctrl+Z a changé ' + x.join(', '));
  await fleche(page, '#btn-annuler');
  return rate;
}

/** 7. Les dix sections au budget de la charte, en haut de leur zone. */
async function budget(page) {
  const rate = [];
  for (const s of SECTIONS) {
    await choisir(page, s); await sansNotifs(page);
    const m = await L.mesurer(page, 'rg-simulation');
    if (Object.keys(m.ecart).length) rate.push(s + ' : ' + L.dire('rg-simulation', m));
  }
  return rate;
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const echecs = {}, releve = [], dire = (id, l) => { if (l.length) (echecs[id] = echecs[id] || []).push(...l); };
  try {
    let o = await ouvrir(browser);
    // 7. Le résultat d'une journée est celui de la base.
    assert.equal(empreinte(JSON.parse(await o.page.evaluate(() => JSON.stringify(Sim.ateliers.resultat)))), BASE_RESULTAT, 'le résultat de la journée est celui de la base');
    // 4, 5, 6 et 7, sur une page neuve.
    dire('saisies refusées', await refusees(o.page));
    dire('un seul pas', await unSeulPas(o.page));
    dire('lecture seule', await lectureSeule(o.page));
    dire('budget', await budget(o.page));
    dire('erreurs de page', o.erreurs.splice(0));
    await o.fermer(); o = await ouvrir(browser);
    // 1, 2, 3 : chaque geste, trois fois. Un essai qui rate laisse la page ailleurs : le suivant part d'une page neuve.
    for (const g of GESTES) {
      const r = { id: g.id };
      for (const mode of MODES) {
        let rate;
        try { rate = await essai(o.page, g, mode, r); } catch (e) { rate = ['le test n’a pas pu le faire : ' + e.message.split('\n')[0]]; }
        dire(g.id + ' [' + mode + ']', rate);
        if (o.erreurs.length) dire(g.id + ' [' + mode + '] erreurs de page', o.erreurs.splice(0));
        if (rate.length) { await o.fermer(); o = await ouvrir(browser); }
      }
      releve.push(r);
    }
    await o.fermer();
    if (process.env.RELEVE) for (const r of releve) console.log('RELEVE ' + JSON.stringify(r));
    const n = Object.keys(echecs).length;
    if (n) console.log('ÉCHECS (' + n + ')\n' + Object.entries(echecs).map(([k, l]) => '- ' + k + '\n    ' + l.join('\n    ')).join('\n'));
    assert.deepEqual(echecs, {}, 'tout réglage de « Réglages » se défait');
    console.log('reglages-defaire-browser : ok (' + GESTES.length + ' gestes, chacun par sa notification, Ctrl+Z, ↶ et ↷ ; refus, frappes, lecture seule, budget)');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e.message.split('\n')[0]); process.exit(1); });
