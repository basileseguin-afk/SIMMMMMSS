/* Le plan rejoué dans les tests (évolution 14) : l'unité fictive de la
 * référence de non-régression (une cuisine à J−1, un montage, un robot, une
 * plonge, une mise à disposition, une équipe d'appui, un handling) et ses vols
 * fictifs. Ses zones, des carrés de 10 unités en rang (le moteur n'en lit que
 * les noms), sont posées ici en une grille lisible, décalée de la vue d'origine
 * du plan : le cadrage ne peut pas tomber juste par hasard. Aucune donnée de
 * l'unité. Partagé par les tests navigateur de l'évolution 14. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const REF = require('./non-regression.attendu.json');
const UI = require('../ui-model.js');
const J = require('../moteur/journee.js');
const P = require('../moteur/production.js');
const I = require('../moteur/indicateurs.js');
const PE = require('../moteur/periode.js');
const CO = require('../compagnies.js');

const S = REF.scenarios.find(s => s.nom === 'unite-vol');
const hh = t => (t == null ? '' : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
const LIGNE = (v, d = 0) => [v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? hh(v.std + d) : '', v.sens === 'RET' ? hh(v.sta + d) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',');
const TETE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
/** Les vols fictifs de l'unité, en CSV ; `decalage` minutes plus tard (un autre programme). */
const volsCsv = (decalage = 0) => TETE + '\n' + S.args.vols.map(v => LIGNE(v, decalage)).join('\n') + '\n';

/**
 * Le même programme fictif, daté (évolution 23) : `jours` jours de suite à partir de `debut` (une date fictive), les
 * mêmes vols chaque jour ; `sauf` : les rangs des jours sans vol (0 pour le premier).
 */
function volsDatesCsv(jours = 3, debut = '2031-03-03', sauf = []) {
  const [a, m, j] = debut.split('-').map(Number), lignes = [];
  for (let i = 0; i < jours; i++) {
    if (sauf.includes(i)) continue;
    const d = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10);
    for (const v of S.args.vols) lignes.push(d + ',' + LIGNE(v));
  }
  return 'date,' + TETE + '\n' + lignes.join('\n') + '\n';
}

/**
 * Une journée sans retard (évolution 15 b) : les mêmes vols, partis 5 h plus tard (23:50 au plus tard), sans la compagnie
 * que personne ne prépare (ZEN) ni le vol qui manquerait de chauffeurs (OU405). Fictive, comme les autres.
 */
function volsSansRetardCsv() {
  const garde = S.args.vols.filter(v => v.cie !== 'ZEN' && v.id !== 'OU405');
  return TETE + '\n' + garde.map(v => LIGNE({ ...v, std: v.sens === 'DEP' ? Math.min(23 * 60 + 50, v.std + 300) : v.std })).join('\n') + '\n';
}

/**
 * La sauvegarde de l'unité fictive, ses zones en grille : `colonnes` par rang, chaque zone `w` × `h` unités, depuis (x0, y0).
 * Évolution 26 (b) : l'unité d'exemple a sa liste des compagnies, celle que « En faire ma liste » écrirait (ses commandes
 * d'aujourd'hui) — le calcul rend le même résultat. `liste: false` : l'unité d'avant, privée de sa liste.
 */
function sauvegardeFictive({ x0 = 900, y0 = 700, colonnes = 6, w = 520, h = 380, ecart = 140, liste = true } = {}) {
  const s = JSON.parse(JSON.stringify(S.sauvegarde));
  if (liste) s.contenu['ory-ateliers-v1'].compagnies = CO.listeDesVols(S.args.vols, s.contenu['ory-ateliers-v1']);
  let i = 0;
  for (const z of s.contenu['orly-plan-v3'].zones) {
    Object.assign(z, { x: x0 + (i % colonnes) * (w + ecart), y: y0 + Math.floor(i / colonnes) * (h + ecart), w, h });
    delete z.pts;
    i++;
  }
  return s;
}

/**
 * L'unité fictive complète (évolution 26 f) : chaque commande a son chemin, ses équipes et ses temps — rien n'est
 * bloquant ni à corriger. On part de l'unité fictive : la compagnie que personne ne prépare (ZEN) quitte la liste avec
 * son équipe ; les deux services de passage que personne n'y tient (« appros », « dotation ») quittent les chemins ; la
 * cuisine et la préparation prennent les commandes qui y passaient sans équipe. Avant tout import, « Contrôles » dit
 * qu'il ne manque que les vols ; avec `volsSansRetardCsv()`, la journée est complète. `liste: []` : une unité vide.
 */
function sauvegardeComplete({ liste } = {}) {
  const s = sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'], hors = ['appros', 'dotation'];
  st.compagnies = liste || st.compagnies.filter(c => c.nom !== 'ZEN');
  st.ateliers = st.ateliers.filter(a => a.id !== 'mob');
  for (const c of st.parcours) { c.noeuds = c.noeuds.filter(n => !hors.includes(n)); c.liens = c.liens.filter(l => !hors.includes(l.de) && !hors.includes(l.vers)); }
  st.ateliers.find(a => a.id === 'cu2').lots.push(['EST/CREW', 'SUD/CREW']);
  st.ateliers.find(a => a.id === 'pr').lots.push(['EST/YC'], ['EST/CREW', 'SUD/CREW']);
  return s;
}

/** Restaurer une sauvegarde dans la page, sans importer de vols : 0 vol (évolution 30 b), ou les vols d'exemple quand le
 *  test les charge lui-même (tests/vols-exemple.cjs). La page s'ouvre sur `pageId`. */
async function restaurer(page, nav, url, sauvegarde, pageId) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-restaurer-'));
  try {
    const f = path.join(dossier, 'unite-fictive.json'); fs.writeFileSync(f, JSON.stringify(sauvegarde));
    await page.goto(url);await page.waitForTimeout(300);
    await page.evaluate(() => localStorage.clear());await page.reload();await page.waitForTimeout(400);
    await nav.aller(page, 'u-sauvegarde');
    await page.locator('#sauvegarde-import').setInputFiles(f);
    const recharge = page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await page.waitForTimeout(500);
    if (pageId) { await nav.aller(page, pageId);await page.waitForTimeout(300); }
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}

/**
 * L'heure du pic de travail que la page doit ouvrir, calculée hors de la page : les mêmes modules, la même journée.
 * `plus` (facultatif) : des arguments du moteur en plus — `{ enchainer: false }`, la règle d'enchaînement coupée
 * (évolution 31), pour une référence relevée avant elle. Sans lui, la journée que la page joue.
 */
function heureDuPicAttendue(sauvegarde, csv, plus) {
  const vols = UI.parseFlights(csv, { eta: true, spmlParCabine: true, date: true });
  const lus = J.argumentsDeLaJournee(sauvegarde, vols), args = plus ? { ...lus, ...plus } : lus, r = P.simuler(args), k = I.journee(r, args);
  const decale = g => {
    const c = g.creneaux; if (c.debut === null) return c;
    const d = g.jour * 1440, out = { debut: c.debut + d };
    for (const m of I.MESURES) out[m] = c[m] ? { debut: c[m].debut + d, valeurs: c[m].valeurs } : null;
    return out;
  };
  const total = PE.sommeDesCreneaux(k.services.map(decale)), p = I.pic(total.auTravail);
  return { t: p.debut, personnes: p.personnes, resultat: r, args, k };
}

/**
 * L'heure que la page doit ouvrir (évolution 16 e), calculée hors de la page : le moment où le premier goulot du jour
 * commence à coincer ; sans goulot, le pic de travail. Rend aussi `pic` (l'heure du pic), `goulot` (le premier, ou null)
 * et `lu` (la lecture de la journée, direct-lire.js).
 */
function heureDOuvertureAttendue(sauvegarde, csv, plus) {
  const R = require('../moteur/reponses.js'), L = require('../direct-lire.js'), p = heureDuPicAttendue(sauvegarde, csv, plus);
  const reponses = R.reponses(p.resultat, p.args, { k: p.k }), lu = L.lire({ r: p.resultat, args: p.args, k: p.k, reponses });
  return { ...p, pic: p.t, t: lu.ouverture ?? p.t, goulot: lu.goulots[0] || null, lu, reponses };
}

/** Restaurer la sauvegarde fictive dans la page, puis importer les vols : la page s'ouvre sur `pageId`. */
async function charger(page, nav, url, { sauvegarde = sauvegardeFictive(), csv = volsCsv(), pageId = 'j-plan', relief = false, panneau } = {}) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-plan-rejoue-'));
  const fichier = (nom, texte) => { const f = path.join(dossier, nom); fs.writeFileSync(f, texte); return f; };
  await page.goto(url);await page.waitForTimeout(300);
  await page.evaluate(() => localStorage.clear());await page.reload();await page.waitForTimeout(400);
  await nav.aller(page, 'u-sauvegarde');
  await page.locator('#sauvegarde-import').setInputFiles(fichier('unite-fictive.json', JSON.stringify(sauvegarde)));
  const recharge = page.waitForEvent('load');await nav.repondre(page);await recharge;await page.waitForLoadState('load');await page.waitForTimeout(500);
  await importerVols(page, nav, fichier, 'vols-fictifs.csv', csv);
  // Le plan rejoué : « À plat » (le plan dessiné) par défaut ; `relief` : la vue en relief de l'évolution 16.
  await nav.aller(page, pageId, { relief, panneau });await page.waitForTimeout(400);
  return { fichier, effacer: () => fs.rmSync(dossier, { recursive: true, force: true }) };
}
async function importerVols(page, nav, fichier, nom, csv) {
  await nav.aller(page, 'v-programme');
  await page.locator('#imp-vols').setInputFiles(fichier(nom, csv));
  await page.waitForFunction(n => document.getElementById('source-label').textContent === n, nom);await page.waitForTimeout(200);
}

/**
 * Dans la page : fait dépasser son horaire de `minutes` à une équipe à la main de l'unité fictive (le montage). Sa
 * présence finit `minutes` avant la fin de son dernier lot, commencé avant : avec les heures sup permises, elle le finit
 * après son horaire, sans rien changer aux heures de ses lots. (Une plonge par vol ne dépasse plus le sien : elle passe le
 * relais, ou s'arrête — évolution 18.) Rend son identifiant, son nom, et son poste d'avant pour `retablirEquipe`.
 */
async function faireDepasser(page, minutes = 20, id = 'mo') {
  await page.waitForFunction(i => !!(window.Sim && Sim.ateliers && Sim.ateliers.resultat && (Sim.ateliers.resultat.ateliers || []).some(a => a.id === i && a.fin != null)), id);
  return page.evaluate(([i, m]) => {
    const v = Sim.ateliers.resultat.ateliers.find(a => a.id === i), avant = JSON.parse(JSON.stringify(Sim.ateliers.state.ateliers.find(a => a.id === i).regime || null));
    Sim.ateliers.changer(() => { const e = Sim.ateliers.state.ateliers.find(a => a.id === i); e.regime = { ...(e.regime || {}), actif: true, presence: Math.round(v.fin - m - v.debutPoste) }; }, '');
    return { id: i, nom: v.nom, avant };
  }, [id, minutes]);
}
/** Dans la page : rend à l'équipe son poste d'avant `faireDepasser`. */
async function retablirEquipe(page, x) {
  await page.evaluate(y => Sim.ateliers.changer(() => { const e = Sim.ateliers.state.ateliers.find(a => a.id === y.id); if (y.avant) e.regime = y.avant; else delete e.regime; }, ''), x);
}

/**
 * Dans la page : retire les équipes de plonge de l'unité fictive, et attend la journée recalculée. Sa plonge laisse des vols
 * à laver le lendemain : elle coince (évolution 18) ; sans elle, une journée sans retard ne coince pas. Rend les équipes
 * d'avant, pour `remettreEquipes`.
 */
async function sansPlonge(page) {
  const avant = await page.evaluate(() => { const l = JSON.parse(JSON.stringify(Sim.ateliers.state.ateliers)); Sim.ateliers.changer(() => { const st = Sim.ateliers.state; st.ateliers = st.ateliers.filter(a => a.type !== 'lavage'); }, ''); return l; });
  await page.waitForFunction(() => { const r = Sim.ateliers.resultat; return !!r && !(r.ateliers || []).some(a => a.type === 'lavage'); });
  return avant;
}
/** Dans la page : remet les équipes d'avant `sansPlonge`, et attend la journée recalculée. */
async function remettreEquipes(page, equipes) {
  await page.evaluate(l => Sim.ateliers.changer(() => { Sim.ateliers.state.ateliers = l; }, ''), equipes);
  await page.waitForFunction(() => { const r = Sim.ateliers.resultat; return !!r && (r.ateliers || []).some(a => a.type === 'lavage'); });
}

module.exports = { S, volsCsv, volsDatesCsv, volsSansRetardCsv, sauvegardeFictive, sauvegardeComplete, restaurer, heureDuPicAttendue, heureDOuvertureAttendue, charger, importerVols, faireDepasser, retablirEquipe, sansPlonge, remettreEquipes, hh };
