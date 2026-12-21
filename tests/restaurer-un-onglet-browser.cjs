/* Évolution 53 (PROMPT 62 a) — après « Restaurer un fichier », dans un seul onglet : pas de bandeau, et la première
 * modification est écrite (stockage.js ; docs/BANC_ESSAI.md § 11, « Le document rechargé reçoit les événements du
 * document d'avant »).
 *
 * La course. La restauration écrit la sauvegarde, puis recharge la page (sim.js, restaurerSauvegarde). Chrome envoie
 * l'événement `storage` d'une écriture à chaque document du site ouvert dans le navigateur, sauf à celui qui a écrit,
 * quand son stockage lui confirme l'écriture. Le document rechargé est un autre document que celui qui a écrit : si la
 * confirmation des dernières écritures arrive après qu'il a ouvert son stockage, il reçoit leurs événements. Avant
 * l'évolution 53, le garde les prenait pour l'écriture d'un autre onglet : le bandeau, et plus rien d'écrit.
 *
 * Dans le navigateur des tests, la confirmation arrive toujours avant le rechargement : la course ne se voit pas d'elle-même.
 * Le test la rend visible : le document qui restaure relève ses écritures (la clé, l'ancienne et la nouvelle valeur) ; le
 * document rechargé reçoit leurs événements `storage`, tels que Chrome les envoie (avec l'adresse et le stockage), à un
 * moment de son ouverture qui change d'un essai à l'autre : avant que la page n'écoute (l'événement se perd, comme dans
 * les essais où le bandeau ne paraissait pas), quand son contenu est lu, à son chargement, un peu après.
 *
 * 20 essais, chacun dans un navigateur neuf (un profil vide) : ouvrir la page, restaurer la sauvegarde fictive, puis
 * « Réglages › Horaires des vols », le délai à 50. Pour chaque essai : pas de bandeau ; l'entrée « ory-horaires-vols-v1 »
 * écrite, la révision avancée ; 50 relu après un rechargement. Puis 4 essais de « Remettre l'outil à zéro » : la même
 * course, la même attente. Un essai en échec est dit, avec son moment ; le test compte les échecs sur chaque série.
 * Unité, vols et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const nav = require('./nav.cjs');
const F = require('./plan-rejoue-fictif.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const CLE = 'ory-horaires-vols-v1', BANDEAU = '.donnees-changees';
const ESSAIS_RESTAURATION = 20, ESSAIS_REMISE = 4;
/** Quand le document rechargé reçoit les événements : avant que la page n'écoute, au contenu lu, au chargement, après. */
const MOMENTS = ['avant', 'contenu', 'charge', 'apres'];
/** « Un peu après » le chargement, en millisecondes. */
const APRES = 300;

/**
 * Dans chaque document : relever les écritures du document qui restaure (ou remet à zéro), et les rendre au document
 * rechargé en événements `storage`. Le relevé passe d'un document à l'autre par `window.name`, qui reste dans l'onglet.
 * Le stockage n'est jamais touché au début du document (correction 22) : son accesseur est gardé, sans être appelé.
 */
function echos() {
  const MARQUE = 'ory-essai-echos:';
  const acces = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const reel = () => (acces && acces.get ? acces.get.call(window) : null);
  const S = Storage.prototype, ecrire = S.setItem, retirer = S.removeItem;
  /** Une écriture du stockage du site, pendant le relevé : gardée avec sa valeur d'avant et d'après. */
  const noter = (s, k, avant, apres) => {
    const r = window.__releve;
    if (!r || avant === apres || s !== reel()) return;
    r.ecritures.push([String(k), avant, apres]);
    window.name = MARQUE + JSON.stringify(r);
  };
  S.setItem = function (k, v) {
    const avant = window.__releve ? this.getItem(k) : null, retour = ecrire.apply(this, arguments);
    if (window.__releve) noter(this, k, avant, this.getItem(k));
    return retour;
  };
  S.removeItem = function (k) {
    const avant = window.__releve ? this.getItem(k) : null, retour = retirer.apply(this, arguments);
    if (window.__releve && avant !== null) noter(this, k, avant, null);
    return retour;
  };
  if (window.name.indexOf(MARQUE) !== 0) return;
  const releve = JSON.parse(window.name.slice(MARQUE.length));
  window.name = '';
  // Avant que la page n'écoute, le stockage n'est pas encore ouvert : l'événement part sans lui, personne ne l'entend.
  const envoyer = sans => {
    const zone = sans ? null : reel();
    for (const [key, oldValue, newValue] of releve.ecritures)
      window.dispatchEvent(new StorageEvent('storage', { key, oldValue, newValue, url: releve.url, storageArea: zone }));
    window.__echos = releve.ecritures.length;
  };
  if (releve.moment === 'avant') envoyer(true);
  else if (releve.moment === 'contenu') document.addEventListener('DOMContentLoaded', () => envoyer(false));
  else if (releve.moment === 'charge') window.addEventListener('load', () => envoyer(false));
  else window.addEventListener('load', () => setTimeout(() => envoyer(false), releve.apres));
}

const lancer = () => chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
const choisirHoraires = async page => { await nav.aller(page, 'rg-simulation'); await page.locator('#view-reglages [data-rs-choisir="horaires"]').click(); await page.waitForTimeout(200); };
/** Le relevé commence : les écritures qui suivent seront rendues au document rechargé, au moment `moment`. */
const releve = (page, moment) => page.evaluate(([m, a]) => { window.__releve = { ecritures: [], url: location.href, moment: m, apres: a }; }, [moment, APRES]);

/** Après le rechargement : les événements rendus, puis le bandeau, la modification, la relecture. */
async function apresRechargement(page) {
  await nav.pret(page);
  await page.waitForFunction(() => typeof window.__echos === 'number', null, { timeout: 10000 });
  await page.waitForTimeout(200);
  const echos = await page.evaluate(() => window.__echos);
  const bandeau = await page.locator(BANDEAU).count();
  const revision = await page.evaluate(() => localStorage.getItem('ory-revision'));
  await choisirHoraires(page);
  const champ = page.locator('#rg-modele #loadDelay');
  await champ.click(); await champ.fill('50'); await champ.press('Tab'); await page.waitForTimeout(500);
  const [entree, revisionApres] = await page.evaluate(c => [localStorage.getItem(c), localStorage.getItem('ory-revision')], CLE);
  await nav.recharger(page); await choisirHoraires(page);
  const relu = await page.locator('#rg-modele #loadDelay').inputValue();
  const ecrite = !!entree && JSON.parse(entree).delaiChargement === 50;
  const avancee = (parseInt(revisionApres, 10) || 0) > (parseInt(revision, 10) || 0);
  return { echos, bandeau, ecrite, avancee, relu, ok: bandeau === 0 && ecrite && avancee && relu === '50' };
}

/** Un essai, dans un navigateur neuf : `geste` mène la page jusqu'au rechargement qu'il provoque. */
async function essai(nom, i, moment, geste, erreurs) {
  const navigateur = await lancer();
  try {
    const ctx = await navigateur.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', acceptDownloads: true });
    await ctx.addInitScript(echos);
    const page = await ctx.newPage();
    page.on('pageerror', e => erreurs.push(nom + ' ' + i + ' : ' + e.message));
    await page.goto(URL_V1); await nav.pret(page);
    await geste(page, moment);
    const r = await apresRechargement(page);
    console.log(nom + ' ' + i + ' (' + moment + ', ' + r.echos + ' événements) : ' + (r.ok ? 'OK' : 'ÉCHEC')
      + ' — bandeau ' + r.bandeau + ', entrée ' + (r.ecrite ? 'écrite' : 'absente') + ', révision ' + (r.avancee ? 'avancée' : 'immobile') + ', relu ' + r.relu);
    return r;
  } finally { await navigateur.close(); }
}

(async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-restaurer-un-onglet-'));
  const fichier = path.join(dossier, 'unite-fictive.json');
  fs.writeFileSync(fichier, JSON.stringify(F.sauvegardeFictive()));
  const erreurs = [];
  /** « Fichiers », « Restaurer un fichier », la sauvegarde fictive, « oui » : la page se recharge. */
  const restaurer = async (page, moment) => {
    await nav.aller(page, 'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(fichier);
    await page.locator('dialog.question[open]').waitFor({ state: 'visible', timeout: 5000 });
    await releve(page, moment);
    const recharge = page.waitForEvent('load'); await nav.repondre(page); await recharge;
  };
  /** La même unité restaurée, sans relevé ; puis « Remettre l'outil à zéro », « Remettre à zéro » : la page se recharge. */
  const remettre = async (page, moment) => {
    await nav.aller(page, 'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(fichier);
    let recharge = page.waitForEvent('load'); await nav.repondre(page); await recharge; await nav.pret(page);
    await nav.aller(page, 'u-sauvegarde');
    await page.locator('#sauvegarde-zero').click();
    await page.locator('dialog#question-remise[open]').waitFor({ state: 'visible', timeout: 5000 });
    await releve(page, moment);
    recharge = page.waitForEvent('load'); await page.locator('dialog#question-remise [value=effacer]').click(); await recharge;
  };
  try {
    const restaures = [];
    for (let i = 1; i <= ESSAIS_RESTAURATION; i++) restaures.push(await essai('Restauration', i, MOMENTS[(i - 1) % MOMENTS.length], restaurer, erreurs));
    const remis = [];
    for (let i = 1; i <= ESSAIS_REMISE; i++) remis.push(await essai('Remise à zéro', i, MOMENTS[(i - 1) % MOMENTS.length], remettre, erreurs));
    const echecs = l => l.filter(r => !r.ok).length;
    console.log('Échecs : restauration ' + echecs(restaures) + ' sur ' + ESSAIS_RESTAURATION + ', remise à zéro ' + echecs(remis) + ' sur ' + ESSAIS_REMISE + '.');
    assert.ok(restaures.every(r => r.echos > 0) && remis.every(r => r.echos > 0), 'chaque document rechargé a reçu les événements du document d’avant');
    assert.equal(echecs(restaures), 0, 'après une restauration : pas de bandeau, la modification écrite et relue');
    assert.equal(echecs(remis), 0, 'après une remise à zéro : pas de bandeau, la modification écrite et relue');
    assert.deepEqual(erreurs, []);
    console.log('Restaurer un onglet browser passed: 20 restores and 4 resets in a single tab, late storage events of the previous document replayed, no banner, the first change written and read back after a reload.');
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
