/* ============================================================================
 *  Newrest Orly — Simulation des flux de production (interface + rendu)
 *  Les positions et libellés des zones proviennent du plan réel de l'unité.
 *  Le plan lui-même est CONFIDENTIEL et n'est pas dans ce dépôt public :
 *  déposez ses tuiles dans `plan-prive/` en local (dossier non suivi par Git).
 *
 *  Le calcul est fait par `moteur/production.js` (modèle par ateliers de
 *  travail, sur le noyau à événements discrets `moteur/noyau.js`) ; la vue
 *  Simulation le relit avec `replay.js` et `simulation.js`. Ce fichier tient
 *  l'interface, le plan et la glue entre les centres.
 *  ==========================================================================*/
(function () {
'use strict';
const {escapeHTML} = window.OrlyUI;
let activeView = 'plan', dataSource = 'Aucun vol';

/* ==========================================================================
 *  1. PARAMÈTRES DES HORAIRES — les seuls qui ne vivent pas dans un centre
 *  `loadDelay` : minutes entre l'échéance de production et le départ.
 *  `shift` : décalage appliqué à tous les départs, pour éprouver un programme
 *  avancé ou retardé sans réimporter.
 *  Évolution 38 (PROMPT 45f) : ils se gardent dans le navigateur et dans la
 *  sauvegarde (horaires-vols.js, l'entrée « ory-horaires-vols-v1 ») ; la page
 *  les reprend au démarrage (`chargerHoraires`), avant la première journée.
 * ==========================================================================*/
const CFG = { loadDelay: 45, shift: 0 };

/* ==========================================================================
 *  2. PLAN RÉEL D'ORLY
 *     Le fond est le plan d'architecte, découpé en 12 tuiles, chargé depuis
 *     `plan-prive/` — absent du dépôt. Sans lui, l'application fonctionne :
 *     seules les zones sont dessinées.
 *     Les coordonnées ci-dessous sont en pixels du plan d'origine :
 *     elles proviennent des ancrages du fichier (colonne = 82 px,
 *     ligne = 14,4 pt = 19,2 px), donc zones et fond sont alignés par
 *     construction.
 * ==========================================================================*/
// Le plan est confidentiel : il n'est pas versionné. Déposez ses tuiles ici.
const DOSSIER_PLAN = 'plan-prive';

const TILES = [
  { n: 1, x:    0.0, y:   14.7, w:1833.9, h:792.6 }, { n: 2, x:1826.7, y:   0.0, w:1625.9, h:821.5 },
  { n: 3, x: 3437.2, y:   21.9, w:1884.1, h:794.5 }, { n: 4, x:  24.0, y: 799.2, w:1606.0, h:741.4 },
  { n: 5, x: 1630.0, y:  803.2, w:1843.3, h:757.2 }, { n: 6, x:3470.7, y: 793.2, w:1607.3, h:763.1 },
  { n: 7, x:   12.0, y: 1548.0, w:1613.5, h:765.1 }, { n: 8, x:1578.0, y:1545.6, w:1848.0, h:762.5 },
  { n: 9, x: 3434.0, y: 1557.2, w:1882.0, h:754.9 }, { n:10, x:   0.0, y:2310.0, w:1622.0, h:763.1 },
  { n:11, x: 1570.0, y: 2302.8, w:1866.0, h:769.3 }, { n:12, x:3426.0, y:2304.0, w:1894.0, h:750.9 }
];
// Cadrage sur le bâtiment
const VUE = { x:300, y:320, w:4340, h:2140 };

/* Les services du plan de base, ses stockages et ses liens d'origine : dans
 * plan-base.js, que le calcul hors du navigateur relit aussi (moteur/journee.js).
 * `approx:true` => emplacement estimé, à confirmer. `sous` : sous-titres. */
const ZONES = window.OrlyPlanBase.zones();
/* Stockages, chambres froides et locaux : repris tels quels du plan. */
const STORAGES = window.OrlyPlanBase.stockages();
/* Flux fonctionnels (graphe de précédences §3), entre ateliers. */
const FLUX = window.OrlyPlanBase.flux();
const FLUX_RETOUR = window.OrlyPlanBase.fluxRetour();

/* Les coordonnées sont déjà en pixels du plan : pas de transformation.
 * Une zone est soit un rectangle (x,y,w,h), soit un polygone libre (pts).
 * Dans les deux cas, boite() renvoie la boîte englobante, qui sert au
 * placement des libellés, des jauges et des arêtes de flux. */
function estPoly(z) { return !!(z.pts && z.pts.length >= 3); }
function boite(z) {
  if (estPoly(z)) {
    const xs = z.pts.map(p => p[0]), ys = z.pts.map(p => p[1]);
    const x = Math.min.apply(null, xs), y = Math.min.apply(null, ys);
    return { x, y, w:Math.max.apply(null, xs) - x, h:Math.max.apply(null, ys) - y };
  }
  return { x:z.x, y:z.y, w:z.w, h:z.h };
}
/* Maintient x/y/w/h en phase avec les points d'un polygone. */
function syncBoite(z) { const b = boite(z); z.x = b.x; z.y = b.y; z.w = b.w; z.h = b.h; }
/* Tracé SVG de la zone. */
function dZone(z) {
  if (estPoly(z)) return 'M ' + z.pts.map(pt => pt[0] + ' ' + pt[1]).join(' L ') + ' Z';
  const b = boite(z);
  return 'M ' + b.x + ' ' + b.y + ' L ' + (b.x+b.w) + ' ' + b.y +
         ' L ' + (b.x+b.w) + ' ' + (b.y+b.h) + ' L ' + b.x + ' ' + (b.y+b.h) + ' Z';
}
/* La géométrie derrière un identifiant : un atelier du moteur, ou une zone
 * tracée dans l'éditeur — une annexe comme « Armement 2 ». Sans cela une
 * liaison vers une annexe ne saurait où aller. */
function zoneParId(id) {
  if (ZONES[id]) return ZONES[id];
  const e = Sim.editor;
  return (e && e.state.zones.find(z => z.id === id)) || null;
}
function centre(id) { const b = boite(zoneParId(id)); return { x:b.x + b.w/2, y:b.y + b.h/2 }; }
// Point sur le bord de la boîte englobante en direction d'une cible
function bord(id, cible) {
  const b = boite(zoneParId(id)), cx = b.x + b.w/2, cy = b.y + b.h/2;
  const dx = cible.x - cx, dy = cible.y - cy;
  if (dx === 0 && dy === 0) return { x:cx, y:cy };
  const sx = dx !== 0 ? (b.w/2) / Math.abs(dx) : Infinity;
  const sy = dy !== 0 ? (b.h/2) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x:cx + dx*s, y:cy + dy*s };
}

/* ==========================================================================
 *  3. PROGRAMME DE VOLS
 *  Le programme importé, relu à l'ouverture (évolution 30 a) ; sans lui,
 *  0 vol : les vols d'exemple (`vols-demo.js`) ne se chargent que sur demande
 *  (évolution 30 b). Le décalage global s'applique ici, une fois pour toutes : le
 *  modèle par ateliers reçoit des horaires déjà décalés.
 * ==========================================================================*/
const SAMPLE = window.OrlyDemo.VOLS;
let flights = [];

/* Un programme daté (banc d'essai, évolution 10) couvre une période : la page
 * montre une de ses journées de vols (`Sim.jourVols`), la première tant qu'on
 * n'en choisit pas une autre. Sans date, rien ne change. */
let descProgramme = { data: null, d: null };
/* Le numéro du programme de vols en place (correction 23 a) : il change à chaque import. Ce que l'utilisateur a choisi
 * pour comparer une journée à l'autre (le jour de travail du Planning) ne vaut que pour un programme. */
let numeroProgramme = 0;
const descriptionDuProgramme = data => (descProgramme.data === data ? descProgramme.d : (descProgramme = { data, d: OrlyPeriode.decrire(data) }).d);
function chargerVols(data) {
  // Le programme que le calcul lit (évolution 26) : sans liste des compagnies, le programme lui-même.
  data = volsCharges = programmePrepare(data);
  const d = descriptionDuProgramme(data);
  if (!d) Sim.jourVols = null;
  else if (!(Sim.jourVols >= d.debut && Sim.jourVols <= d.fin)) Sim.jourVols = d.debut;
  garderJourVols();
  flights = OrlyJournee.volsDecales(d ? OrlyPeriode.volsDuJour(data, Sim.jourVols) : data, CFG.shift);
  if (document.getElementById('source-count')) updateSource();
}
/* LA LISTE DES COMPAGNIES (évolution 26, compagnies.js). Le programme importé reste tel quel (`Sim.dataCourante`) ; le
 * calcul lit le programme préparé d'après la liste (`OrlyCompagnies.preparerVols`), refait quand la liste change. Sans
 * liste, c'est le même objet : rien ne change. `idsDuProgramme` : les commandes que porte le programme entier, tous ses jours — la liste s'y traduit.
 * L'import rattache (évolution 26 e) : la préparation lit aussi les règles d'import (« Règles d'import Winrest ») ; elle
 * se refait quand elles changent. `ra` : ce que le rattachement a gardé, ignoré, et ce qu'il n'a pas su rattacher. */
let prepare = { brut: null, sig: null, regles: null, lues: null, vols: null, ids: null, ra: null };
// Le programme préparé d'où viennent les vols de la journée (`flights`) : le calcul peut avoir refait la préparation
// (`idsDuProgramme`) avant que la page ne recharge ses vols.
let volsCharges = null;
// La liste elle-même : chaque geste la remplace par une liste neuve (`valider`), une liste inchangée garde la même.
const signaturePreparation = () => { const st = Sim.ateliers && Sim.ateliers.state; return st && Array.isArray(st.compagnies) ? st.compagnies : null; };
/** Les règles d'import gardées, telles qu'écrites : la préparation se refait quand elles changent. */
const reglesImportBrutes = () => { try { return localStorage.getItem(CLE_WINREST); } catch (e) { return null; } };
function programmePrepare(data) {
  data = data || Sim.dataCourante || [];
  const sig = signaturePreparation(), regles = sig ? reglesImportBrutes() : null;
  if (prepare.brut !== data || prepare.sig !== sig || prepare.regles !== regles) {
    const st = Sim.ateliers ? Sim.ateliers.state : null;
    // Des règles illisibles se lisent comme les règles par défaut (« Règles d'import Winrest » le dit).
    const lues = sig && window.OrlyWinrest ? reglesWinrest().regles : null;
    prepare = { brut: data, sig, regles, lues, vols: window.OrlyCompagnies && st ? OrlyCompagnies.preparerVols(data, st, lues) : data, ids: null, ra: null };
  }
  return prepare.vols;
}
/** Le rattachement du programme à la liste (évolution 26 e) ; rien sans liste. */
function rattachementCourant() {
  const at = Sim.ateliers;
  if (!at || !window.OrlyCompagnies || !Array.isArray(at.state.compagnies)) return null;
  programmePrepare();
  if (!prepare.ra) prepare.ra = OrlyCompagnies.rattacher(prepare.brut, at.state.compagnies, prepare.lues);
  return prepare.ra;
}
/** Le rattachement d'un programme importé : les vols d'exemple ne sont pas une importation — ceux des compagnies hors
 *  de la liste ne comptent pas non plus, mais « Contrôles » n'en fait pas des points. */
const rattachementDeLImport = () => (origineVols === 'importe' ? rattachementCourant() : null);
/** Les vols de l'import qu'aucune compagnie de la liste ne prend. */
const volsNonRattaches = ra => (ra ? ra.nonRattaches.reduce((k, n) => k + n.vols, 0) : 0);
function idsDuProgramme() {
  const vols = programmePrepare();
  if (!prepare.ids) prepare.ids = OrlyCompagnies.idsDuProgramme(vols);
  return prepare.ids;
}
/** Les départs des commandes fixes du programme chargé (évolution 27 c) : leurs identifiants. Le nombre de vols affiché
 *  ne les compte pas ; une page qui liste les départs leur garde leur ligne, avec le mot « fixe ». */
function departsFixesDuJour(){
  return window.OrlyCompagnies&&Sim.ateliers?OrlyCompagnies.idsDesDepartsFixes(flights,Sim.ateliers.compagnies):new Set();
}
/** Le nombre de vols au départ du programme chargé, sans les départs fixes. */
function nombreDeDeparts(){const f=departsFixesDuJour();return flights.filter(v=>v.sens==='DEP'&&!f.has(String(v.id))).length;}
/** Les comptes de la journée (moteur/reponses.js), sans les départs fixes (synthese-vue.js) : ceux de la Synthèse. */
function comptesDuJour(r){
  const c=OrlyReponses.comptes(r);
  return window.OrlySyntheseVue&&OrlySyntheseVue.sansDepartsFixes?OrlySyntheseVue.sansDepartsFixes({comptes:c,exceptions:[]},r,departsFixesDuJour()).comptes:c;
}
/** Après un changement de la liste : si le programme préparé n'est plus celui des vols chargés, la journée se recharge. */
function suivrePreparation() {
  if (!window.OrlyCompagnies || !Sim.ateliers) return false;
  // Un export enregistré suit les règles d'import à la lecture (évolution 30 a).
  relireLExport();
  const brut = Sim.dataCourante || [];
  if (programmePrepare(brut) === volsCharges) return false;
  chargerVols(brut);
  return true;
}

/* ==========================================================================
 *  LES VOLS RESTENT (évolution 30 a, vols-enregistres.js)
 *  Le programme importé s'enregistre dans le navigateur, sous son entrée
 *  (`ory-vols-v1`), avant le rattachement : à l'ouverture de la page, il est
 *  relu, et la journée affichée est la sienne. Les règles d'import, la liste
 *  des compagnies et les commandes fixes s'appliquent à la lecture. Le jour
 *  choisi est gardé à part, comme une préférence d'affichage : en changer
 *  n'est pas un réglage à sauvegarder, et ne gêne pas un autre onglet.
 *  Un import, « Retirer les vols » : un pas de l'historique `vols`, que ↶
 *  défait sur « Programme des vols » et sur « Fichiers ».
 * ==========================================================================*/
const CLE_VOLS = window.OrlyVolsEnregistres ? OrlyVolsEnregistres.CLE : 'ory-vols-v1';
const CLE_JOUR_VOLS = 'ory-ui-jour-vols';   // une préférence d'affichage (`ory-ui-…`), hors des données
/* L'entrée du programme chargé (null : aucun programme enregistré) ; d'où viennent les vols à l'écran — « aucun » (0 vol :
 * rien n'est chargé, ou les vols sont retirés), « exemple » (les vols d'exemple, chargés sur demande), « importe » (un
 * programme importé) ; les règles d'import avec lesquelles un export a été relu ; l'écriture refusée par le navigateur ;
 * l'entrée gardée qui ne se lit pas. */
let entreeVols = null, origineVols = 'aucun', reglesDeLaLecture = null, volsNonEnregistres = false, erreurVols = null;
/** Le programme chargé est celui d'exemple : chargé sur demande, jamais d'office (évolution 30 b). */
function programmeDExemple() { return origineVols === 'exemple'; }
/** Aucun vol n'est chargé : 0 vol. Le calcul se fait — une commande fixe donne ses départs, le reste est vide. */
function aucunVol() { return origineVols === 'aucun'; }
/** À 0 vol, la journée calculée a au moins un départ fixe (retouche 44.1) : elle ne montre que les commandes fixes, et
 *  les pages de « Lire » la montrent. Le nombre de vols affiché reste 0. */
function commandesFixesSeules() { return aucunVol() && departsFixesDuJour().size > 0; }
/** Le programme d'une entrée, aux règles d'import du moment (des règles illisibles se lisent comme les règles par défaut). */
function programmeDeLEntree(e) {
  reglesDeLaLecture = reglesImportBrutes();
  return OrlyVolsEnregistres.programme(e, { regles: reglesWinrest().regles, exemple: SAMPLE });
}
/** À l'ouverture de la page : le programme enregistré est relu, avec le jour choisi. Sans lui, 0 vol. */
function ouvrirVols() {
  if (!window.OrlyVolsEnregistres) return;
  const { entree, erreur } = OrlyVolsEnregistres.lire(localStorage, CLE_VOLS);
  erreurVols = erreur;
  if (!entree) return;
  try { Sim.dataCourante = programmeDeLEntree(entree); }
  catch (err) { erreurVols = 'Les vols enregistrés ne se lisent plus avec les règles d’import : ' + err.message; return; }
  entreeVols = entree; origineVols = entree.source === 'exemple' ? 'exemple' : 'importe'; dataSource = nomDesVols(entree);
  try { Sim.jourVols = localStorage.getItem(CLE_JOUR_VOLS) || null; } catch (e) { Sim.jourVols = null; }
}
/** Le nom des vols chargés, tel que les exports le disent : les vols d'exemple y gardent leur nom d'avant. */
// Les vols d'exemple se nomment ainsi dans les exports aussi (évolution 43 a : « Jeu de démonstration » avant).
function nomDesVols(entree) { return !entree ? 'Aucun vol' : entree.source === 'exemple' ? 'Vols d’exemple' : entree.fichier; }
/** Le même, tel que la page le dit : « Vols d'exemple » (évolution 30 b). */
function titreDesVols() { return programmeDExemple() ? 'Vols d’exemple' : dataSource; }
/** Le jour affiché se garde : à l'ouverture suivante, la page le reprend s'il est encore dans le programme. */
let jourGarde;
function garderJourVols() {
  const jour = entreeVols && Sim.jourVols ? Sim.jourVols : null;
  if (jour === jourGarde) return;
  jourGarde = jour;
  try { if (jour) localStorage.setItem(CLE_JOUR_VOLS, jour); else localStorage.removeItem(CLE_JOUR_VOLS); } catch (e) { /* stockage indisponible */ }
}
/** Les vols en place changent (un import, un retrait, ↶, ↷) : la page les relit. Rien ne s'écrit ici. */
function poserVols(pas) {
  entreeVols = pas.entree; origineVols = pas.origine; erreurVols = null;
  numeroProgramme++;
  dataSource = nomDesVols(pas.entree); Sim.jourVols = pas.jour || null; snaps = {}; majCompare();
  // Les vols d'exemple : avec les vols d'essai des compagnies de l'unité (`suivreDemo`).
  if (pas.origine === 'exemple') { cleDemo = ''; Sim.dataCourante = SAMPLE; suivreDemo(); }
  else Sim.dataCourante = pas.data || (pas.entree ? programmeDeLEntree(pas.entree) : []);
  reset(Sim.dataCourante); updateSource();
}
/** Le programme en place s'enregistre ; sans programme, l'entrée s'en va. Le navigateur refuse, faute de place : les vols
 *  restent en mémoire, une notification le dit, et l'entrée d'avant s'en va — elle ne reviendrait pas à leur place. */
function enregistrerVols() {
  if (!window.OrlyVolsEnregistres) return;
  const r = entreeVols ? OrlyVolsEnregistres.ecrire(localStorage, CLE_VOLS, entreeVols) : OrlyVolsEnregistres.retirer(localStorage, CLE_VOLS);
  volsNonEnregistres = !r.ok;
  direVolsCharges();
  if (r.ok) { if (window.OrlyNotif) OrlyNotif.fermer('vols-non-enregistres'); return; }
  OrlyVolsEnregistres.retirer(localStorage, CLE_VOLS);
  toast('Vols non enregistrés, perdus à la fermeture : exportez une sauvegarde.', { cle: 'vols-non-enregistres', ton: 'retard', annulable: false });
}
/* L'historique des vols : ce qui était en place avant chaque pas (l'entrée, d'où venaient les vols, le jour affiché). */
const PAS_DE_VOLS_GARDES = 10;
const histoireVols = { version: 0, avant: [], apres: [] };
const pasCourant = () => ({ entree: entreeVols, origine: origineVols, jour: Sim.jourVols });
/** Un geste sur les vols : un seul pas de l'historique, puis l'enregistrement. */
function changerVols(pas) {
  histoireVols.avant.push(pasCourant()); if (histoireVols.avant.length > PAS_DE_VOLS_GARDES) histoireVols.avant.shift();
  histoireVols.apres.length = 0; histoireVols.version++;
  if (window.OrlyNotif) OrlyNotif.marquer('vols');
  poserVols(pas); enregistrerVols();
}
function rejouerVols(refaire) {
  const de = refaire ? histoireVols.apres : histoireVols.avant, vers = refaire ? histoireVols.avant : histoireVols.apres;
  if (!de.length) return;
  const pas = de.pop(); vers.push(pasCourant()); histoireVols.version++;
  try { poserVols(pas); }
  catch (err) { toast('Refusé : ' + err.message); return; }
  enregistrerVols();
  direVolsRevenus(refaire);
  if (refaire && window.OrlyNotif) OrlyNotif.bouger();
}
/** Sous l'import, après ↶ ou ↷ : le compte rendu d'un import défait ne dit plus vrai. */
function direVolsRevenus(refaire) {
  const report = document.getElementById('import-report');
  cacherRapportImport();
  if (report) { report.classList.remove('error'); report.textContent = refaire ? 'Rétabli : les vols d’après sont revenus.' : 'Annulé : les vols d’avant sont revenus.'; }
}
/** Un export enregistré suit les règles d'import : quand elles ont changé, son programme se relit. */
function relireLExport() {
  if (!entreeVols || entreeVols.source !== 'export' || reglesImportBrutes() === reglesDeLaLecture) return;
  try { Sim.dataCourante = programmeDeLEntree(entreeVols); erreurVols = null; }
  catch (err) {
    erreurVols = 'Avec ces règles d’import, les vols enregistrés ne se lisent plus : ' + err.message + ' Les vols affichés sont ceux d’avant ce changement.';
    // La page dit la raison (`erreurVols`) ; la notification, en moins de 12 mots (évolution 46 a), ce qui vient d'arriver.
    toast('Vols enregistrés illisibles avec ces règles : ceux d’avant restent.');
  }
}
/** « Retirer les vols » : 0 vol ; ↶ les rend. Rien ne charge les vols d'exemple à leur place. */
function retirerLesVols() {
  if (lectureSeule || aucunVol()) return;
  changerVols({ entree: null, origine: 'aucun', jour: null, data: [] });
  const report = document.getElementById('import-report');
  cacherRapportImport();
  if (report) { report.classList.remove('error'); report.textContent = 'Vols retirés.'; }
  toast('Vols retirés : 0 vol.');
}
/** « Charger des vols d'exemple » (évolution 30 b) : sur demande, à 0 vol seulement ; ils s'enregistrent comme les autres,
 *  sous leur marque, et ↶ les retire. */
function chargerLesVolsDExemple() {
  if (lectureSeule || !aucunVol() || !window.OrlyVolsEnregistres) return;
  changerVols({ entree: OrlyVolsEnregistres.dExemple(), origine: 'exemple', jour: null });
  const report = document.getElementById('import-report');
  cacherRapportImport();
  if (report) { report.classList.remove('error'); report.textContent = 'Vols d’exemple chargés.'; }
  toast(OrlyVolsPage.charges({ source: 'exemple', vols: Sim.dataCourante.length })[0] + ' chargés.');
}

/* ==========================================================================
 *  7. RENDU DU PLAN
 * ==========================================================================*/
const SVGNS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('plan');
const zoneEls = {};
let editMode = false;
function svgEl(t, a) { const e = document.createElementNS(SVGNS, t); for (const k in a) e.setAttribute(k, a[k]); return e; }

function construirePlan() {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', VUE.x + ' ' + VUE.y + ' ' + VUE.w + ' ' + VUE.h);

  // Conteneur zoomable/déplaçable
  const gVue = svgEl('g', { id:'viewport' }); svg.appendChild(gVue); Sim._gVue = gVue;

  // Fond : le plan d'architecte réel (12 tuiles)
  const gFond = svgEl('g', { id:'plan-fond' }); gVue.appendChild(gFond);
  TILES.forEach(t => {
    gFond.appendChild(svgEl('image', { href:DOSSIER_PLAN + '/tuile' + t.n + '.png',
      x:t.x, y:t.y, width:t.w, height:t.h, preserveAspectRatio:'none' }));
  });
  verifierPlan();

  // Arêtes de flux : celles du Centre des flux, redessinées à chaque changement.
  gVue.appendChild(svgEl('g', { id:'flow-edges' }));

  // Ateliers (au-dessus)
  const gZones = svgEl('g', {}); gVue.appendChild(gZones);
  Object.keys(ZONES).forEach(id => {
    const z = ZONES[id];
    const g = svgEl('g', { class:'zone', 'data-id':id });
    const rect = svgEl('path', { class:'fond' }); g.appendChild(rect);
    const ti = svgEl('title', {}); g.appendChild(ti);
    const titre = svgEl('text', { class:'titre' }); titre.textContent = nomLisible(z.nom); g.appendChild(titre);
    const sous = (z.sous || []).map(s => {
      const st = svgEl('text', { class:'sous' }); st.textContent = s; g.appendChild(st); return st;
    });
    // Le pictogramme du service, au centre : on reconnaît la cuisine sans lire.
    let ico = null;
    if (window.OrlyIcones) {
      ico = svgEl('g', { class:'zone-ico', 'aria-hidden':'true' });
      ico.innerHTML = '<circle cx="12" cy="12" r="13.5"/><g class="zone-ico-trait">'
        + OrlyIcones.TRAITS[OrlyIcones.icoService(id, z.nom)] + '</g>';
      g.insertBefore(ico, titre);
    }
    // Ce qui attend devant le service à l'heure rejouée : repas en stock, ou sale à laver.
    const stockG = svgEl('g', { class:'zone-stock', 'aria-hidden':'true' });
    const stockR = svgEl('rect', { rx:22 }), stockT = svgEl('text', {});
    stockG.appendChild(stockR); stockG.appendChild(stockT); stockG.style.display='none'; g.appendChild(stockG);
    zoneEls[id] = { g, rect, titre, sous, ico, tip:ti, b:boite(z), stock:{ g:stockG, r:stockR, t:stockT } };
    g.setAttribute('role','button'); g.setAttribute('tabindex','0'); g.setAttribute('aria-label',nomLisible(z.nom));
    g.addEventListener('keydown', e => { if(e.key==='Enter'||e.key===' '){e.preventDefault();selectionner(id);} });
    g.addEventListener('click', e => { e.stopPropagation(); selectionner(id); });
    gZones.appendChild(g);
    positionnerZone(id);
  });
  // Évolution 14 (b) : ce qui circule entre les services, et les véhicules du handling, au-dessus des zones.
  gVue.appendChild(svgEl('g', { id:'plan-circule', 'aria-hidden':'true' }));
  gVue.appendChild(svgEl('g', { id:'plan-vehicules', 'aria-hidden':'true' }));

  initInteractions();
}

/* Place tous les éléments d'une zone d'après sa géométrie courante. */
function positionnerZone(id) {
  const z = ZONES[id], e = zoneEls[id]; if (!e) return;
  const b = boite(z); e.b = b;
  const s = (el, a) => { for (const k in a) el.setAttribute(k, a[k]); };
  e.rect.setAttribute('d', dZone(z));
  e.g.classList.toggle('approx', !!z.approx);
  e.tip.textContent = nomLisible(z.nom) + (z.approx ? ' (emplacement à confirmer)' : '');
  s(e.titre, { x:b.x + 14, y:b.y + 56 });
  e.sous.forEach((st, i) => s(st, { x:b.x + 14, y:b.y + 96 + i*38 }));
  if (e.ico) {
    const taille = Math.max(56, Math.min(150, Math.min(b.w, b.h) * 0.5));
    const k = taille / 27, cx = b.x + b.w / 2, cy = b.y + b.h / 2 + (b.h > 200 ? 24 : 0);
    e.ico.setAttribute('transform', 'translate(' + (cx - 12 * k) + ',' + (cy - 12 * k) + ') scale(' + k + ')');
  }
}

/* Redessine les arêtes : celles du Centre des flux, dès qu'il existe. */
function redessinerEdges() { if (Sim.flows) dessinerFluxConfigures(); oublierTraces(); peindrePlanFlux(); }

function dessinerFluxConfigures(){
  const group=document.getElementById('flow-edges');group.replaceChildren();
  const points=Sim.flows.points,pairs=new Map();
  document.getElementById('fc-map-scope').textContent=Sim.flows.mapOwner?' · '+nomLisible(zoneParId(Sim.flows.mapOwner)?.nom||'Service absent'):'';
  for(const flow of Sim.flows.mapFlows()){
    const a=points.find(p=>p.id===flow.from),b=points.find(p=>p.id===flow.to);
    // Une zone supprimée depuis la saisie du flux n'a plus de géométrie : on
    // ne dessine pas plutôt que de faire tomber tout le tracé.
    if(!a||!b||!zoneParId(a.owner)||!zoneParId(b.owner))continue;
    if(a.owner===b.owner)continue; // les échanges internes se lisent dans la liste
    const key=JSON.stringify([a.owner,b.owner]);const offset=pairs.get(key)||0;pairs.set(key,offset+1);
    const pa=bord(a.owner,centre(b.owner)),pb=bord(b.owner,centre(a.owner));
    const dx=pb.x-pa.x,dy=pb.y-pa.y,len=Math.hypot(dx,dy)||1;
    const cx=(pa.x+pb.x)/2-dy/len*(130+offset*65),cy=(pa.y+pb.y)/2+dx/len*(130+offset*65);
    const path=svgEl('path',{d:`M ${pa.x} ${pa.y} Q ${cx} ${cy} ${pb.x} ${pb.y}`,class:'edge','data-flow-id':flow.id});
    path.style.stroke=OrlyFlows.TYPES[flow.type].color;if(flow.type==='unclassified')path.style.strokeDasharray='20 14';
    const title=svgEl('title',{});title.textContent=OrlyFlows.TYPES[flow.type].label+' : '+a.label+' → '+b.label;path.appendChild(title);group.appendChild(path);
    const ang=Math.atan2(pb.y-cy,pb.x-cx),F=42;
    const arrow=svgEl('path',{d:`M ${pb.x-F*Math.cos(ang-.4)} ${pb.y-F*Math.sin(ang-.4)} L ${pb.x} ${pb.y} L ${pb.x-F*Math.cos(ang+.4)} ${pb.y-F*Math.sin(ang+.4)}`,class:'edge'});arrow.style.stroke=OrlyFlows.TYPES[flow.type].color;group.appendChild(arrow);
  }
}
function zoomService(z){const b=boite(z);return Math.max(.5,Math.min(VUE.w/(b.w+80),VUE.h/(b.h+80))*.93);}
/* ==========================================================================
 *  CENTRE DES ATELIERS DE TRAVAIL
 *  L'onglet « Ateliers » ne sert plus à dessiner des tables : il décrit QUI
 *  fabrique QUOI, QUAND et À COMBIEN. Le calcul est dans moteur/production.js.
 * ==========================================================================*/
/* Le nom d'un service tel qu'on l'affiche : lisible, même s'il est enregistré en capitales. */
const nomLisible=n=>window.OrlyIcones?OrlyIcones.nomLisible(n):n;
/* Stocks et retours : ce qui attend entre deux ateliers, et devant la plonge. */
/* Les trois règles d'une page (évolution 23 g, lisible.css) : la page ne défile pas ; ce qui dépasse défile dans une zone,
 * une par colonne. Une page faite d'une seule fiche reçoit sa zone : `zonePage` rend l'élément où elle se dessine. Créée
 * une fois ; ce que la page portait déjà y entre, sauf ce qui reste au-dessus d'elle (`sauf` : des identifiants). */
function zonePage(vue,sauf){
  const v=typeof vue==='string'?document.getElementById(vue):vue;if(!v)return null;
  let z=[...v.children].find(c=>c.classList.contains('page-zone'));
  if(z)return z;
  z=document.createElement('div');z.className='page-zone';
  const dehors=new Set(sauf||[]),dedans=[...v.children].filter(c=>!dehors.has(c.id));
  v.appendChild(z);for(const c of dedans)z.appendChild(c);
  return z;
}
function majStocks(){
  if(!window.OrlyTemps)return;
  const noms=Object.fromEntries(servicesDisponibles().map(s=>[s.id,s.nom]));
  const stocks=zonePage('journee-stocks');
  OrlyTemps.rendre(stocks,Sim.ateliers&&Sim.ateliers.resultat,id=>noms[id]);
  // Évolution 14 (d) : le plus en stock d'abord, l'échelle des petites courbes, plus de 24 h signalé (resultats-vue.js).
  // Évolution 15 (c) : une alerte de stock, ou un bouchon, seulement au-delà des seuils d'alerte.
  // Correction 18 (a) : le bouchon suit l'attente d'un arrivage (à une plonge par vol, un vol revenu qui attend son tunnel).
  if(window.OrlyResultatsVue)OrlyResultatsVue.completerStocks(stocks,Sim.ateliers&&Sim.ateliers.resultat,seuilsAlerte().seuils,
    ((typeof reponsesDuJour==='function'&&reponsesDuJour())||{}).plonge);
  // Prompt 45b (d) : la phrase qui dit ce qu'est un stock (temps.js, commun avec la version 2) passe derrière le « ? » de
  // la page ; la page garde son titre, son tableau et ses courbes.
  const sec=stocks&&stocks.querySelector('.tp-sec'),intro=sec&&sec.querySelector(':scope>.tp-titre+p.mini-note');
  const aide=document.getElementById('page-aide-stocks');
  if(intro){if(aide)aide.textContent=intro.textContent;intro.remove();}
}
/* Un service du plan d'origine retiré de l'unité (Organisation › Services) :
 * il sort de toutes les listes, des liens et du plan, sans être effacé. */
/* Ces lectures du plan et des liens sont celles du calcul (moteur/journee.js) :
 * ce que la page montre est ce que le moteur reçoit. */
const zonesDuPlan=()=>(Sim.editor?Sim.editor.state.zones:[]);
function estRetire(id){return OrlyJournee.estRetire(zonesDuPlan(),id);}
const servicesDuPlan=()=>Object.keys(ZONES).filter(id=>!estRetire(id));
function servicesDisponibles(){return OrlyJournee.servicesDeLUnite(zonesDuPlan(),ZONES);}
/* Le parcours des compagnies × classes se lit dans le graphe du Centre des
 * flux : on n'en retient que les couples de services, en ignorant le détail
 * des stockages et les liaisons désactivées. */
function liaisonsServices(){
  // Une annexe hérite des liens de son atelier ; un service retiré ne compte plus.
  return OrlyJournee.liaisonsDeLUnite(Sim.flows?Sim.flows.state:null,zonesDuPlan(),FLUX);
}
/* ==========================================================================
 *  CE QUE LE MODÈLE LIT DU CENTRE DES FLUX
 *  Depuis les ateliers de travail, ce graphe n'est plus décoratif : il donne
 *  le parcours des compagnies × classes. Un service ne travaille une classe
 *  que lorsque TOUS ses fournisseurs la lui ont livrée. Cette lecture rend
 *  visible ce que le moteur en retient — et ce qui, dans le graphe, ne
 *  produira rien.
 * ==========================================================================*/
/* ==========================================================================
 *  LES SERVICES DE L'UNITÉ — L'unité › Services et équipes
 *  « Liste des services » n'est plus une page (évolution 22 b) : le nom d'un
 *  service, son rattachement, sa place sur le plan, ses équipes et « Supprimer »
 *  sont dans sa fiche (services-page.js) ; les services supprimés et les zones
 *  du plan qui n'en sont pas, au bas de sa liste. Il reste ici ce que la page
 *  appelle : le choix du rattachement, ces sections, et leurs gestes.
 * ==========================================================================*/
/** Un service a changé (nom, rattachement, suppression…) : « Services et équipes » se redessine, si elle est ouverte. */
function renderServices(){
  if(Sim.unite&&Sim.unite.rendreServices&&document.body.dataset.sous==='mu-services')Sim.unite.rendreServices();
}
/* Le choix « rattaché à » d'un service ajouté au plan (une salle de plus d'un service, ou un service à part entière). */
function choixRattachement(annexe){
  return '<select data-svc-reparent="'+escapeHTML(annexe.id)+'"><option value=""'+(annexe.autonome?' selected':'')+'>aucun — service à part entière</option>'
    // Son service de rattachement a pu être supprimé : on le montre tel
    // quel, sans quoi la liste afficherait un autre service que le sien.
    +(estRetire(annexe.parent)&&ZONES[annexe.parent]?'<option value="'+escapeHTML(annexe.parent)+'" selected>'+escapeHTML(nomDeService(annexe.parent))+'</option>':'')
    +servicesDuPlan().map(id=>'<option value="'+escapeHTML(id)+'"'+(!annexe.autonome&&id===annexe.parent?' selected':'')+'>'+escapeHTML(nomLisible(ZONES[id].nom))+'</option>').join('')+'</select>';
}
/* Le rattachement d'un service, dans ses réglages avancés (« Services et équipes », évolution 22 b). */
function rattachementService(id){
  const annexe=!ZONES[id]?annexes().find(a=>a.id===id):null;
  if(!annexe)return '<p class="se-rattache mini-note">Un service du plan d’origine : il n’est rattaché à aucun autre.</p>';
  return '<label class="svc-parent se-rattache">Rattaché à '+choixRattachement(annexe)
    +'<small>À part entière : ses propres temps par vol et ses propres liens. Rattaché : une salle de plus de ce service, qui en reprend les liens.</small></label>';
}
/* Les services supprimés (à remettre), ceux que des équipes ou des chemins citent encore, les équipes sans service et
 * les zones du plan qui ne sont pas des services : ce que « Services et équipes » ouvre depuis le bas de sa liste. */
function servicesSupprimes(){
  return {n:Object.keys(ZONES).filter(estRetire).length,html:sectionFantomes()+sectionOrphelines()+sectionLocaux()+sectionRetires()};
}
/* « Voir ce service dans les résultats » : la Synthèse, sur sa ligne. */
function voirDansLesResultats(service){
  allerPage('j-chiffres');
  const l=document.querySelector('#bilan-journee tr[data-service="'+CSS.escape(service)+'"]');
  if(!l)return;
  l.scrollIntoView({block:'center'});
  const b=l.querySelector('button');if(b)b.focus({preventScroll:true});
  l.classList.add('pal-trouvee');setTimeout(()=>l.classList.remove('pal-trouvee'),1600);
}
/* Les services du plan d'origine supprimés de l'unité : on peut les remettre. */
function sectionRetires(){
  const r=Object.keys(ZONES).filter(estRetire);if(!r.length)return '';
  return '<section class="svc-bloc"><h3>Services supprimés de l’unité</h3><p class="mini-note">Ils ne figurent plus dans les listes, les liens ni le plan. On peut les y remettre.</p><ul class="svc-liste">'
    +r.map(id=>'<li><b>'+escapeHTML(nomLisible(ZONES[id].nom))+'</b><button class="btn btn-sm" type="button" data-svc-remettre="'+escapeHTML(id)+'">Remettre dans l’unité</button></li>').join('')+'</ul></section>';
}
/* Le nom d'un service, même supprimé : « Armement (supprimé) » se comprend,
 * « armement » tout court se cherche en vain dans les listes. */
function nomDeService(id){return OrlyJournee.nomDeService(id,servicesDisponibles(),zonesDuPlan(),ZONES);}
/* Les services supprimés (de l'unité ou du plan) que des cases ou des chemins
 * citent encore — après un « Annuler » des cases, un vieil import… Ils font
 * des alertes qu'aucune liste ne permet de retrouver : on les montre ici. */
function servicesFantomes(){
  const at=Sim.ateliers;if(!at||!window.MoteurProduction)return [];
  return OrlyJournee.fantomesDeLUnite(at.state,servicesDisponibles(),zonesDuPlan(),ZONES);
}
function sectionFantomes(){
  const f=servicesFantomes();if(!f.length)return '';
  const pl=(n,s,p)=>n+' '+(n>1?p:s);
  return '<section class="svc-bloc svc-alerte" data-svc-fantomes><h3>'+(f.length>1?f.length+' services supprimés sont encore utilisés':'Un service supprimé est encore utilisé')+'</h3>'
    +'<p class="mini-note">Ils ne sont plus dans l’unité, mais des équipes ou des chemins y passent encore : ce sont eux qui font les alertes. '
    +'Effacez-les partout, ou faites passer leur travail dans un autre service.</p><ul class="svc-liste">'
    +f.map(x=>'<li><b>'+escapeHTML(x.nom)+'</b><span>'+[x.cases?pl(x.cases,'équipe','équipes'):'',x.chemins?pl(x.chemins,'chemin','chemins'):''].filter(Boolean).join(' · ')+'</span>'
      +'<button class="btn btn-sm svc-danger" type="button" data-svc-effacer="'+escapeHTML(x.id)+'">Effacer partout</button>'
      +'<label>ou passer dans <select data-svc-vers="'+escapeHTML(x.id)+'">'+optionsServices(null)+'</select></label>'
      +'<button class="btn btn-sm" type="button" data-svc-remplacer="'+escapeHTML(x.id)+'">Passer</button>'
      +(x.retire?'<button class="btn btn-sm" type="button" data-svc-remettre="'+escapeHTML(x.id)+'">Remettre dans l’unité</button>':'')+'</li>').join('')
    +'</ul></section>';
}
const optionsServices=(choisi)=>servicesDisponibles().map(x=>'<option value="'+escapeHTML(x.id)+'"'+(x.id===choisi?' selected':'')+'>'+escapeHTML(x.nom)+'</option>').join('');
/* Des équipes rattachées à un service qui n'existe plus : on les rattache ailleurs. */
function sectionOrphelines(){
  const o=equipesOrphelines();if(!o.length)return '';
  return '<section class="svc-bloc svc-alerte"><h3>'+(o.length>1?o.length+' équipes n’ont plus de service':'Une équipe n’a plus de service')+'</h3>'
    +'<p class="mini-note">Leur service a disparu du plan. Choisissez où elles travaillent.</p><ul class="svc-liste">'
    +o.map(a=>'<li><b>'+escapeHTML(a.nom)+'</b><label>Rattacher à <select data-svc-orpheline="'+escapeHTML(a.id)+'">'+optionsServices(null)+'</select></label>'
      +'<button class="btn btn-sm" type="button" data-svc-rattacher="'+escapeHTML(a.id)+'">Rattacher</button></li>').join('')+'</ul></section>';
}
/* Les zones dessinées qui ne sont pas des services : on peut en faire un service. */
function sectionLocaux(){
  const l=locauxDuPlan();if(!l.length)return '';
  const racines=servicesDuPlan().map(id=>'<option value="'+escapeHTML(id)+'">'+escapeHTML(nomLisible(ZONES[id].nom))+'</option>').join('');
  return '<section class="svc-bloc"><h3>Zones du plan qui ne sont pas des services</h3>'
    +'<p class="mini-note">Un <b>local</b> dessiné sur le plan est une annotation : il n’apparaît ni dans les chemins ni dans les équipes. '
    +'Pour y faire travailler une équipe, faites-en un service (une zone de production, rattachée à un service du plan dont elle reprend les liens).</p><ul class="svc-liste">'
    +l.map(z=>{const pere=parentProbable(z.nom);return '<li><b>'+escapeHTML(z.nom)+'</b><label>Rattachée à <select data-svc-parent="'+escapeHTML(z.id)+'">'
      +racines.replace('value="'+escapeHTML(pere)+'"','value="'+escapeHTML(pere)+'" selected')+'</select></label>'
      +'<button class="btn btn-sm btn-play" type="button" data-svc-convertir="'+escapeHTML(z.id)+'">En faire un service</button></li>';}).join('')+'</ul></section>';
}
/* Les gestes d'un service, d'où qu'ils viennent (sa page, le plan, les contrôles). */
function actionService(action,id){
  if(editMode&&action!=='plan')return;
  if(action==='equipe'){
    // La fiche du service : l'équipe y naît, avec sa grille à cocher.
    if(Sim.unite){Sim.unite.ouvrir(id);Sim.unite.ajouterEquipe(id);}
  } else if(action==='voir'){
    if(Sim.onglets)Sim.onglets.choisir('j-plan');
    selection=null;selectionner(id);
    // Le service choisi se lit dans « En ce moment » : replié, il s'ouvre.
    if(selection)ouvrirEnCeMoment();
  } else if(action==='plan'){
    if(!editMode)basculerEdition();
    if(id&&Sim.editor){Sim.editor.select(id);selectionner(id);}
  } else if(action==='supprimer'&&id&&Sim.editor){
    // Depuis une alerte : un service qui n'existe pas dans l'unité se supprime
    // là où on le voit (un service du plan d'origine se retire, et se remet).
    const z=Sim.editor.state.zones.find(v=>v.id===id);if(!z)return;
    Promise.resolve(z.kind==='service'?Sim.editor.retirer(id,true):Sim.editor.supprimer(id)).then(fait=>{
      if(fait)toast('« '+nomLisible(z.nom)+' » supprimé'+(z.kind==='service'?' : il se remet depuis « Services et équipes ».':'.'),{parDefaut:true});
      renderServices();});
  }
}
/* Un service supprimé encore cité : ses cases et ses étapes de chemin passent
 * dans un autre service, ou disparaissent. Annuler (dans les cases) les rend. */
function effacerService(id,vers){
  const nom=nomDeService(id);
  const f=servicesFantomes().find(x=>x.id===id)||{cases:0,chemins:0};
  const cible=vers?nomDeService(vers):'';
  const quoi=[f.cases?f.cases+(f.cases>1?' équipes':' équipe'):'',f.chemins?f.chemins+(f.chemins>1?' chemins':' chemin'):''].filter(Boolean).join(' et ');
  // Tout de suite : la notification porte « Annuler » (08/10).
  reaffecterService(id,vers,nom.replace(/ \(supprimé\)$/,''));
  const detail=quoi?' ('+quoi+')':'';
  toast(vers?'« '+nom+' » : son travail'+detail+' passe dans « '+cible+' ».':'« '+nom+' » est effacé partout'+detail+'.');
  renderServices();
}
/* Un service renommé (page Services, édition du plan, Annuler…) : ses cases
 * qui portent son nom le suivent — « Montage », « Montage TX BC » deviennent
 * « Montage Nord », « Montage Nord TX BC ». Sans cela, le service et ses cases
 * portaient deux noms, et l'on ne savait plus de quoi l'on parlait. Un nom
 * choisi à la main, qui ne commence pas par celui du service, reste. */
let nomsServices=null;
function suivreNomsServices(){
  const actuels=new Map(servicesDisponibles().map(s=>[s.id,s.nom]));
  const avant=nomsServices;nomsServices=actuels;
  if(!avant||!Sim.ateliers)return;
  const change=[...actuels].filter(([id,n])=>avant.has(id)&&avant.get(id)!==n);
  if(!change.length)return;
  const suivre=(nom,de,vers)=>{const N=String(nom).toUpperCase(),D=String(de).toUpperCase();
    return N===D?vers:N.startsWith(D+' ')?vers+String(nom).slice(de.length):null;};
  const touchees=[];
  for(const [id,vers] of change){const de=avant.get(id);
    for(const a of Sim.ateliers.state.ateliers){if(a.service!==id)continue;const n=suivre(a.nom,de,vers);if(n&&n!==a.nom)touchees.push([a.id,n]);}}
  if(!touchees.length)return;
  Sim.ateliers.changer(()=>{for(const [aid,n] of touchees){const a=Sim.ateliers.state.ateliers.find(x=>x.id===aid);
    if(a)a.nom=OrlyParcours.nomLibre({ateliers:Sim.ateliers.state.ateliers.filter(x=>x!==a)},n);}},
    touchees.length+(touchees.length>1?' équipes suivent':' équipe suit')+' le nouveau nom de leur service.');
}
/* Un refus de saisie se lit sous son champ, tel qu'il est à l'écran (étape 7) ; sans lui, en notification. */
function refuserAuChamp(el,raison){const C=window.OrlyChamps,ici=C&&el?C.retrouver(el):null;if(ici)C.refuser(ici,raison);else toast(raison);}
function renommerService(id,valeur,champ){
  const v=String(valeur||'').trim();
  if(!v||!Sim.editor){
    // Vide : refusé ; le champ reprend le nom gardé, et la raison se lit sous lui.
    const garde=champ?champ.defaultValue:'';renderServices();
    if(champ){if(champ.isConnected)champ.value=garde;refuserAuChamp(champ,'Un service a besoin d’un nom : il garde « '+garde+' ».');}
    else toast('Le nom ne peut pas être vide.');
    return;}
  Sim.editor.change(()=>{const z=Sim.editor.state.zones.find(x=>x.id===id);if(z)z.nom=v;},'Nom enregistré.');
  toast('Service renommé : '+v+'.');
  renderServices();
}
function initServices(){
  const surChange=e=>{
    const rp=e.target.closest('[data-svc-reparent]');
    if(rp){const id=rp.dataset.svcReparent;Sim.editor.change(()=>{const z=Sim.editor.state.zones.find(v=>v.id===id);if(!z)return;
        if(rp.value){z.parent=rp.value;delete z.autonome;}else{z.autonome=true;delete z.parent;}},'Rattachement enregistré.');
      toast(rp.value?'Rattaché à « '+nomLisible(ZONES[rp.value].nom)+' » : il en reprend les liens.':'Service à part entière : ses propres minutes et ses propres liens.');renderServices();}
  };
  const surClic=(e,box)=>{
    const sp=e.target.closest('[data-svc-supprimer]');
    if(sp){Promise.resolve(Sim.editor.supprimer(sp.dataset.svcSupprimer)).then(fait=>{if(fait)toast('Service supprimé.',{parDefaut:true});renderServices();});return;}
    const rt=e.target.closest('[data-svc-retirer]');
    if(rt){Promise.resolve(Sim.editor.retirer(rt.dataset.svcRetirer,true)).then(fait=>{if(fait)toast('Service retiré de l’unité : « Remettre » en bas de la page.');renderServices();});return;}
    const rm=e.target.closest('[data-svc-remettre]');
    if(rm){Sim.editor.retirer(rm.dataset.svcRemettre,false);toast('Service remis dans l’unité.');renderServices();return;}
    const ef=e.target.closest('[data-svc-effacer]');
    if(ef){effacerService(ef.dataset.svcEffacer,null);return;}
    const rp=e.target.closest('[data-svc-remplacer]');
    if(rp){const sel=box.querySelector('[data-svc-vers="'+CSS.escape(rp.dataset.svcRemplacer)+'"]');if(sel&&sel.value)effacerService(rp.dataset.svcRemplacer,sel.value);return;}
    const cv=e.target.closest('[data-svc-convertir]');
    if(cv){const id=cv.dataset.svcConvertir,sel=box.querySelector('[data-svc-parent="'+CSS.escape(id)+'"]');
      if(Sim.editor.convertir(id,sel?sel.value:null)){toast('« '+Sim.editor.state.zones.find(z=>z.id===id).nom+' » est maintenant un service, dans les chemins et les équipes.');renderServices();}
      return;}
    const ra=e.target.closest('[data-svc-rattacher]');
    if(ra){const id=ra.dataset.svcRattacher,sel=box.querySelector('[data-svc-orpheline="'+CSS.escape(id)+'"]');
      const a=Sim.ateliers.state.ateliers.find(x=>x.id===id);if(!a||!sel)return;
      const vieux=a.service;reaffecterEquipe(id,sel.value,vieux);renderServices();return;}
  };
  // Dans « Services et équipes » (évolution 22 b) : le rattachement d'un service, dans ses réglages avancés ; les
  // services supprimés et les zones du plan, depuis le bas de sa liste.
  document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#mu-services [data-svc-reparent]'))surChange(e);});
  document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('#mu-services [data-svc-hote]');if(h)surClic(e,h);});
  // Les boutons d'un service peuvent vivre ailleurs : le panneau du plan, les contrôles.
  document.addEventListener('click',e=>{const b=e.target.closest('[data-svc-action]');if(b)actionService(b.dataset.svcAction,b.dataset.svc||null);});
}

/* Un service disparu (zone supprimée) : ses équipes et les étapes des chemins
 * passent dans le service qui le remplace, ou sont retirées s'il n'y en a pas. */
function reaffecterService(de,vers,nomDe){
  const at=Sim.ateliers;if(!at)return;
  const st=at.state;
  const touche=st.ateliers.some(a=>a.service===de)||(st.parcours||[]).some(p=>MoteurProduction.servicesDuParcours(p).includes(de));
  if(!touche)return;
  const nomVers=vers?((servicesDisponibles().find(x=>x.id===vers)||{}).nom||vers):'';
  // Un service remplacé par un autre garde ses liens tels quels, ceux de ses fournisseurs compris (évolution 24 a) ; retiré
  // sans remplaçant, c'est un geste comme un autre : ses fournisseurs ne passent pas à ceux qu'il livrait.
  (vers?at.migrer:at.changer).call(at,()=>{
    if(vers)for(const a of st.ateliers){if(a.service===de)a.service=vers;}
    else st.ateliers=st.ateliers.filter(a=>a.service!==de);
    for(const p of st.parcours||[]){
      if(!Array.isArray(p.noeuds))continue;
      if(!p.noeuds.includes(de))continue;
      // Sans service qui le remplace : ceux qui le livraient livrent ceux qu'il
      // livrait (le chemin ne se coupe pas en deux).
      if(!vers){OrlyParcours.retirerService(p,de);continue;}
      if(!p.noeuds.includes(vers))p.noeuds=p.noeuds.map(x=>x===de?vers:x);
      else p.noeuds=p.noeuds.filter(x=>x!==de);
      const vus=new Set();
      p.liens=(p.liens||[]).map(l=>({de:l.de===de?vers:l.de,vers:l.vers===de?vers:l.vers}))
        .filter(l=>l.de&&l.vers&&l.de!==l.vers&&!vus.has(l.de+'>'+l.vers)&&vus.add(l.de+'>'+l.vers));
    }
  },vers?'« '+(nomDe||de)+' » supprimé : ses équipes et ses étapes de chemin passent dans « '+nomVers+' ».'
       :'« '+(nomDe||de)+' » supprimé : ses équipes et ses étapes de chemin sont retirées.');
}
/* Une équipe orpheline rattachée à un service : ses étapes de chemin suivent. */
function reaffecterEquipe(id,vers,de){
  const at=Sim.ateliers;const a=at.state.ateliers.find(x=>x.id===id);if(!a)return;
  const reste=at.state.ateliers.filter(x=>x.service===de&&x.id!==id).length;
  if(reste){at.changer(()=>{a.service=vers;},a.nom+' rattachée à « '+((servicesDisponibles().find(x=>x.id===vers)||{}).nom||vers)+' ».');return;}
  // La dernière équipe du service disparu : les chemins qui y passaient suivent aussi.
  at.changer(()=>{a.service=vers;},'');reaffecterService(de,vers,de);
}
/* Des équipes dont le service n'existe plus (d'anciennes sauvegardes). */
function equipesOrphelines(){
  const ids=new Set(servicesDisponibles().map(s=>s.id));
  return ((Sim.ateliers&&Sim.ateliers.state.ateliers)||[]).filter(a=>!ids.has(a.service));
}
/* Les zones dessinées qui ne sont pas des services : des locaux, des équipements. */
function locauxDuPlan(){
  return ((Sim.editor&&Sim.editor.state.zones)||[]).filter(z=>z.kind!=='service'&&z.kind!=='annexe');
}
/* Le service dont un local dépend le plus probablement : celui dont le nom
 * commence le sien (« Armement EZY/AF » → Armement), sinon le premier. */
function parentProbable(nom){
  const n=String(nom||'').toLowerCase();
  const s=servicesDuPlan().map(id=>({id,nom:nomLisible(ZONES[id].nom).toLowerCase()}))
    .filter(x=>n.startsWith(x.nom.split(/[ ·/]/)[0])).sort((a,b)=>b.nom.length-a.nom.length)[0];
  return s?s.id:servicesDuPlan()[0];
}

function lectureDuGraphe(){
  const liens=liaisonsServices();
  const noms=new Map(servicesDisponibles().map(s=>[s.id,s.nom]));
  const nom=id=>noms.get(id)||nomDeService(id);
  const ateliers=(Sim.ateliers&&Sim.ateliers.state.ateliers)||[];

  const equipes=new Map();
  for(const a of ateliers){
    const e=equipes.get(a.service)||{n:0,dispo:false,fabrique:false};
    // Une plonge lave pour tout le monde : elle n'a pas de liste de commandes,
    // et ce n'est pas un oubli.
    e.n++; if(a.type==='dispo'||a.type==='lavage'||a.type==='handling')e.dispo=true; if((a.lots||[]).some(l=>l.length))e.fabrique=true;
    equipes.set(a.service,e);
  }
  // Un service ne compte dans le parcours que s'il porte une équipe : c'est
  // l'atelier qui met un service sur le chemin d'une classe, pas la liaison.
  const concernes=new Set([...equipes.keys()]);
  for(const l of liens){ if(concernes.has(l.to))concernes.add(l.from); }

  const lignes=[...concernes].map(id=>{
    const e=equipes.get(id)||{n:0,dispo:false,fabrique:false};
    return { id, nom:nom(id), equipes:e.n, dispo:e.dispo, produit:e.dispo||e.fabrique,
      amonts:[...new Set(liens.filter(l=>l.to===id).map(l=>l.from))],
      avals:[...new Set(liens.filter(l=>l.from===id).map(l=>l.to))] };
  }).sort((a,b)=>a.amonts.length-b.amonts.length||a.nom.localeCompare(b.nom));

  // Une alerte par NATURE de problème, pas par service : cinq fois la même
  // phrase ne se lit plus, et ce qu'il y a à faire est le même pour tous.
  const alertes=[];
  // Chaque alerte garde les services qu'elle nomme : on doit pouvoir agir
  // dessus d'un clic (ajouter l'équipe qui manque, ouvrir le service).
  const grouper=(liste,grave,texte,geste)=>{ if(liste.length) alertes.push({grave,texte:texte(liste.map(l=>nom(l.id))),
    services:liste.map(l=>({id:l.id,nom:nom(l.id)})),geste:geste||null}); };
  // Un service dont le travail se fait dans ses propres salles (« Armement »,
  // quand tout se prépare dans « Armement AF Équipage ») n'a pas à avoir
  // d'équipe : ses salles reprennent ses liens. Ce n'est pas un point à
  // corriger, et s'il n'existe plus comme salle, on le supprime d'ici.
  const salles=id=>annexes().filter(a=>a.parent===id&&equipes.has(a.id));
  grouper(lignes.filter(l=>!l.equipes&&!salles(l.id).length), true, noms2=>
    noms2.join(', ')+(noms2.length>1?' fournissent':' fournit')+' sans avoir d’équipe : '
    +'rien n’en sort, et personne ne '+(noms2.length>1?'les':'l’')+' attend. '
    +'Donnez-'+(noms2.length>1?'leur':'lui')+' une équipe — une « mise à disposition » '
    +'suffit pour un magasin, des appros ou tout ce qui ne fait que sortir du matériel. '
    +'S’'+(noms2.length>1?'ils n’existent':'il n’existe')+' pas dans votre unité, '+(noms2.length>1?'supprimez-les':'supprimez-le')+'.','equipe');
  for(const l of lignes.filter(l=>!l.equipes&&salles(l.id).length))
    alertes.push({grave:false,geste:'supprimer',services:[{id:l.id,nom:l.nom}],
      texte:l.nom+' n’a pas d’équipe : son travail se fait dans '+salles(l.id).map(a=>nomLisible(a.nom)).join(', ')
        +', qui en reprennent les liens. S’il n’existe plus comme salle, supprimez-le : elles les garderont.'});
  grouper(lignes.filter(l=>l.equipes&&!l.produit), true, noms2=>
    noms2.join(', ')+' : une équipe est décrite mais ne prépare rien. Dites ce qu’elle prépare.');
  grouper(lignes.filter(l=>l.produit&&!l.amonts.length&&!l.avals.length), false, noms2=>
    noms2.join(', ')+' n’est relié à personne : ce qui y est préparé ne sert à aucun autre service.');
  grouper(lignes.filter(l=>l.produit&&l.avals.length===0&&l.amonts.length), false, noms2=>
    noms2.join(', ')+' ne livre à personne. Normal en fin de chemin.');
  const orphelines=equipesOrphelines();
  if(orphelines.length)alertes.push({grave:true,orphelines:true,
    texte:orphelines.map(a=>a.nom).join(', ')+(orphelines.length>1?' travaillent':' travaille')+' dans un service qui n’existe plus sur le plan. '
      +'Rattachez '+(orphelines.length>1?'ces équipes':'cette équipe')+' à un service (L’unité › Services et équipes, en bas de la liste).'});
  // Un service supprimé qui reste une étape de chemins : l'étape est sautée,
  // et l'alerte du calcul le nomme sans qu'on puisse le retrouver nulle part.
  const fantomes=servicesFantomes().filter(f=>f.chemins);
  const nChemins=fantomes.reduce((n,f)=>n+f.chemins,0);
  if(fantomes.length)alertes.push({grave:true,fantomes:true,
    texte:fantomes.map(f=>f.nom).join(', ')+(fantomes.length>1?' restent des étapes':' reste une étape')+' de '
      +nChemins+(nChemins>1?' chemins':' chemin')+'. Effacez-'+(fantomes.length>1?'les':'le')+' partout, ou faites passer '
      +(fantomes.length>1?'leur':'son')+' travail dans un autre service (L’unité › Services et équipes, en bas de la liste).'});
  // Un cycle bloquerait la fabrication sans jamais rien dire.
  const fourn=MoteurProduction.fournisseurs(liens);
  for(const c of MoteurProduction.cycles(fourn,new Set(lignes.filter(l=>l.produit).map(l=>l.id))))
    alertes.push({ service:c[0], grave:true,
      texte:'Boucle sans fin : '+c.map(nom).join(' → ')+'. Le modèle refusera de tourner.' });

  return { lignes, alertes, liens, noms:Object.fromEntries(noms) };
}
function initAteliers(){
  Sim.ateliers=new OrlyAteliers.CentreAteliers({
    // Évolution 55 (b) : rien ne s'écrit avant la fin du démarrage (Sim.ateliers.finirOuverture, plus bas).
    ouverture:true,
    hote:()=>document.getElementById('view-ateliers'),
    services:servicesDisponibles,
    vols:()=>flights,
    // Le programme de vols en place (correction 23 a) : son numéro change à chaque import.
    programme:()=>numeroProgramme,
    // Le handling a son service à lui, dans la zone CF départ food (où il charge).
    creerHandling:()=>Sim.editor?Sim.editor.nouveauService('Handling','handling',!ZONES.handling):null,
    // Le délai propre d'une compagnie (évolution 52 b) vaut pour elle, comme dans le calcul.
    classes:()=>MoteurProduction.classesDeVols(flights,{delaiChargement:CFG.loadDelay,...delaisDesCompagnies()}),
    // Les commandes que porte le programme entier (évolution 26 b) : la liste des compagnies s'y traduit.
    idsDuProgramme,
    liaisons:liaisonsServices,
    reglages:()=>(Sim.reglages?Sim.reglages.pourMoteur():{delaiChargement:CFG.loadDelay}),
    // Ce que le calcul lit de l'unité (moteur/journee.js) : le plan, ses services
    // d'origine, les liens et le barème ; le délai de chargement des Horaires.
    unite:()=>({zones:zonesDuPlan(),base:ZONES,flux:Sim.flows?Sim.flows.state:null,modele:Sim.reglages?Sim.reglages.etat:null}),
    delaiChargement:()=>CFG.loadDelay,
    // Une journée d'une période simulée et à jour part de ce que la veille lui a laissé dans la période (évolution 10).
    journeePeriode:entreeDeLaJournee,
    // Le classeur de la charge (banc d'essai, évolution 12 d) : la journée de vols affichée, et le nom des vols.
    jourVols:()=>Sim.jourVols||null, sourceVols:()=>dataSource,
    // À 0 vol (évolution 30 c), l'unité garde ce que la sauvegarde disait : ni cases ni effectifs recalculés sur une journée vide.
    aucunVol:()=>aucunVol(),
    // Le plan dit « aménagé » d'après les ateliers : il doit suivre leur saisie.
    // La liste du barème marque les services qui portent une équipe : elle doit
    // donc se redessiner quand les ateliers bougent. « Détails › Vols » aussi, quand elle est ouverte (évolution 38) : un
    // geste de sa carte du handling s'y défait par ↶ et Ctrl+Z, et la carte suit.
    change:r=>{suivreGestes();if(suivreDemo()||suivrePreparation()){Sim.ateliers.rendre();return;}majEtatPlan();majDemarrage();if(Sim.periode)Sim.periode.rendre();if(Sim.reglages)Sim.reglages.rendre();if(Sim.vue)Sim.vue.recalculer();majStocks();renderPlanche();renderLectureLiens();if(Sim.unite)Sim.unite.rendre();if(Sim.commandes&&document.body.dataset.sous==='mu-commandes')Sim.commandes.rendre();if(document.body.dataset.sous==='v-departs')renderFlights();renderHeuresSup(r);renderRenforts(r);majDetails();renderReglageRenforts();renderReglageOrdre();renderReglageSeuils();renderReglageSpml();rendreJourCale();majDisposer();majSiteReglages();majDelaisCompagnies();},
    // Une case se règle dans le chemin d'une commande : l'ouvrir d'ailleurs y mène.
    onglet:id=>{if(Sim.onglets)Sim.onglets.choisir(id);},
    // Le chemin d'une commande mène à son flux (Chemins) et à ses services (Équipes).
    flux:id=>{if(Sim.unite)Sim.unite.ouvrirFlux(id);},
    // Le chemin d'une commande, sur un service : dans « Chemins » (évolution 22 c), le tableau de cette étape.
    chemin:(cmd,s)=>{if(Sim.unite)Sim.unite.chemin(cmd,s);},
    // Prompt 45b (b) : le nom d'une commande, dans « Détails › Commandes », ouvre sa fiche (fermée en lecture seule).
    commande:id=>{if(Sim.onglets)Sim.onglets.choisir('mu-commandes');if(Sim.commandes&&document.body.dataset.sous==='mu-commandes')Sim.commandes.ouvrirFiche(id);},
    ouvrirService:id=>{if(Sim.unite)Sim.unite.ouvrir(id);},
    // Un service supprimé encore cité : son nom, pour que les alertes le
    // disent lisiblement, et le geste qui l'efface.
    fantomes:servicesFantomes,
    effacerService:(id,vers)=>effacerService(id,vers),
    notify:toast
  });
}
/* ==========================================================================
 *  DONNÉES › PLANCHE RETOUR (retour d'usage du 29/09)
 *  La planche retour du handling : quand chaque vol revient à l'unité, pour la
 *  plonge. C'est une donnée : elle se saisit ici ou s'importe en Excel. La
 *  simulation ne la lit que si « D'où viennent les retours ? » (Réglages de la
 *  simulation) le dit. Elle vit dans l'état des ateliers (materiel.planche).
 * ==========================================================================*/
const CLASSES_PLANCHE=[['bc','BC'],['pc','PC'],['yc','YC'],['crew','CREW'],['spml','SPML']];
/* « Classes ramenées » (prompt 45b f) : une colonne, une case par classe, avec son étiquette (règle 15 de la charte), au lieu
 * de cinq colonnes de nombres. Le calcul ne lit d'une classe que « plus de 0 » (moteur/production.js, `retoursDeVols`) :
 * une case cochée garde le nombre saisi ou importé, ou en écrit 1 ; décochée, elle l'efface. Le résultat ne change pas. */
const nomClassePlanche=c=>(MoteurProduction.NOM_CABINE&&MoteurProduction.NOM_CABINE[c])||c;
function classesDeLaLigne(l,i){
  return '<div class="pl-classes" role="group" aria-label="Classes ramenées, ligne '+(i+1)+'">'+CLASSES_PLANCHE.map(([k,c])=>{
    const nom=nomClassePlanche(c);
    return '<label class="pl-classe"><input type="checkbox" data-pl-classe="'+k+'"'+(+l[k]>0?' checked':'')+' aria-label="'+escapeHTML(nom+', ligne '+(i+1))+'">'
      +'<span class="pa-classe" data-cab="'+c+'">'+escapeHTML(nom)+'</span></label>';}).join('')+'</div>';
}
function renderPlanche(){
  const box=document.getElementById('vols-planche');if(!box||!Sim.ateliers)return;
  // Un champ en cours de saisie n'est pas redessiné ; une case de « Classes ramenées » l'est (« Annuler », ↶ la changent
  // pendant qu'elle a le clavier), et le clavier y revient.
  const actif=document.activeElement,cas=box.contains(actif)&&actif.matches('[data-pl-classe]')
    ?'tr[data-index="'+actif.closest('tr').dataset.index+'"] [data-pl-classe="'+actif.dataset.plClasse+'"]':null;
  if(!cas&&box.contains(actif)&&actif.matches('input'))return;
  const m=Sim.ateliers.state.materiel,planche=m.planche||[],src=MoteurProduction.sourceRetours(m);
  // Un vol qui revient après minuit arrive le lendemain (J+1).
  const jours=j=>[-1,0,1].map(k=>'<option value="'+k+'"'+(k===(j||0)?' selected':'')+'>'+(k>0?'J+'+k:k?'J'+k:'J')+'</option>').join('');
  const lignes=planche.map((l,i)=>'<tr data-index="'+i+'">'
    +'<td><input data-pl-champ="vol" value="'+escapeHTML(l.vol||'')+'" maxlength="40" aria-label="Vol, ligne '+(i+1)+'"></td>'
    +'<td><input data-pl-champ="cie" value="'+escapeHTML(l.cie||'')+'" maxlength="40" aria-label="Compagnie, ligne '+(i+1)+'"></td>'
    +'<td><input type="text" data-heure inputmode="numeric" maxlength="8" placeholder="hh:mm" autocomplete="off" spellcheck="false" data-pl-champ="heure" value="'+escapeHTML(l.heure)+'" aria-label="Arrivée à l’unité, ligne '+(i+1)+'"></td>'
    +'<td><select data-pl-champ="jour" aria-label="Jour, ligne '+(i+1)+'">'+jours(l.jour)+'</select></td>'
    +'<td>'+classesDeLaLigne(l,i)+'</td>'
    +'<td><button class="lien-discret" data-pl-action="retirer" aria-label="Retirer la ligne '+(i+1)+'">'+pic('croix')+'</button></td></tr>').join('');
  box.innerHTML='<div class="panneau planche">'
    +'<div class="planche-tete"><h3>Planche retour du handling</h3><span class="planche-fin"></span>'
    +'<button class="btn btn-sm" data-pl-action="ajouter">+ Ligne</button>'
    // (Évolution 22 e : importer et exporter la planche se font dans « Fichiers » ; le champ de fichier, caché, reste ici.)
    +'<input type="file" accept=".xlsx,.csv" hidden data-pl-fichier>'
    +'<button type="button" class="lien-discret vers-fichiers" data-page="u-sauvegarde" data-lieu="classeurs">Importer ou exporter : Fichiers →</button>'
    +(planche.length?'<button class="btn btn-sm svc-danger" data-pl-action="vider">Vider</button>':'')+'</div>'
    // Une ligne d'état de moins de 12 mots (prompt 45b f) ; le reste est derrière le « ? » de la page.
    +(src==='planche'?'<p class="mini-note planche-etat ok">Planche utilisée : chaque vol revient à la plonge à son heure.</p>'
      :'<p class="mini-note planche-etat">Planche non utilisée : la simulation prend '+(src==='j1'?'les départs de la veille':'les retours du programme')
        +'. <button class="btn btn-sm btn-play" data-pl-action="utiliser">Utiliser la planche retour</button> <button class="lien-discret" data-page="rg-simulation">Réglages de la simulation →</button></p>')
    +(planche.length?'<p class="mini-note planche-comparer">Laquelle donne la meilleure journée ? <button class="btn btn-sm" data-comparer-retours>'+pic('echanger')+'Comparer J+1 et planche retour</button></p>':'')
    +'<div class="table-scroll"><table class="planche-table" data-clavier><thead><tr><th>Vol</th><th>Compagnie</th><th>Arrivée à l’unité</th><th>Jour</th>'
    +'<th class="pl-classes-tete">Classes ramenées</th><th><span class="sr-only">Retirer</span></th></tr></thead><tbody>'
    +(lignes||'<tr><td colspan="6" class="mini-note">Aucune ligne. « + Ligne » pour saisir ; un classeur s’importe dans « Fichiers ».</td></tr>')
    +'</tbody></table></div>'
    // « Classes : facultatif… » est derrière le « ? » de la page (prompt 45b f) ; le nombre de lignes reste.
    +'<p class="mini-note">'+planche.length+(planche.length>1?' lignes.':' ligne.')+'</p></div>';
  const revenir=cas&&box.querySelector(cas);if(revenir)revenir.focus({preventScroll:true});
}
function changerPlanche(fn,message){if(Sim.ateliers)Sim.ateliers.changer(()=>{const m=Sim.ateliers.state.materiel;m.planche=(m.planche||[]).slice();fn(m);},message);renderPlanche();}
function initPlanche(){
  const box=document.getElementById('vols-planche');if(!box)return;
  box.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('[data-pl-fichier]'))return importerPlanche(el);
    if(el.matches('[data-pl-classe]'))return cocherClassePlanche(el);
    const champ=el.dataset.plChamp;if(!champ)return;
    const i=+el.closest('tr').dataset.index,v=el.value;
    setTimeout(()=>changerPlanche(m=>{const l={...m.planche[i]};
      if(champ==='jour')l.jour=parseInt(v,10)||0;
      else if(CLASSES_PLANCHE.some(([k])=>k===champ)){if(v===''||!(+v>0))delete l[champ];else l[champ]=Math.round(+v);}
      else l[champ]=champ==='cie'?v.trim().toUpperCase():v.trim();
      m.planche[i]=l;},'Planche retour enregistrée.'),0);
  });
  box.addEventListener('click',e=>{
    const b=e.target.closest('[data-pl-action]');if(!b)return;
    const a=b.dataset.plAction;
    if(a==='ajouter'){const d=(Sim.ateliers.state.materiel.planche||[]).slice(-1)[0];changerPlanche(m=>m.planche.push({vol:'',cie:d?d.cie:'',heure:d?d.heure:'12:00',jour:0}),'Ligne ajoutée.');}
    else if(a==='retirer'){const i=+b.closest('tr').dataset.index;changerPlanche(m=>m.planche.splice(i,1),'Ligne retirée.');}
    else if(a==='vider'){const n=(Sim.ateliers.state.materiel.planche||[]).length;changerPlanche(m=>{m.planche=[];},'Planche retour vidée'+(n?' : '+n+(n>1?' lignes retirées.':' ligne retirée.'):'.'));}
    else if(a==='utiliser'){changerPlanche(m=>{m.retours='planche';},'La simulation lit maintenant la planche retour.');}
  });
}
/** Une case de « Classes ramenées » : cochée, la classe garde son nombre (ou 1) ; décochée, il s'efface. Un pas de l'historique,
 *  que la notification dit (avec « Annuler ») et que ↶ défait. */
function cocherClassePlanche(el){
  const i=+el.closest('tr').dataset.index,k=el.dataset.plClasse,oui=el.checked;
  const c=(CLASSES_PLANCHE.find(([x])=>x===k)||[])[1],l=(Sim.ateliers.state.materiel.planche||[])[i];if(!c||!l)return;
  const qui=String(l.vol||'').trim()||'La ligne '+(i+1),nom=nomClassePlanche(c);
  setTimeout(()=>changerPlanche(m=>{const x={...m.planche[i]};if(oui)x[k]=+x[k]>0?x[k]:1;else delete x[k];m.planche[i]=x;},
    qui+(oui?' ramène ':' ne ramène plus ')+nom+'.'),0);
}
/* La planche retour, en classeur (évolution 22 e) : les gestes de « Fichiers ». Le classeur vide est celui d'une planche vide. */
function exporterPlanche(vide){
  OrlyTableur.telecharger(vide?'ory-planche-retour-vide.xlsx':'ory-planche-retour.xlsx',
    OrlyTableur.ecrireClasseur(OrlyEchanges.plancheVersClasseur(vide?[]:(Sim.ateliers.state.materiel.planche||[]))));
}
function choisirPlanche(){const champ=document.querySelector('[data-pl-fichier]');if(champ)champ.click();}
async function importerPlanche(input){
  const f=input.files[0];if(!f)return;
  try{
    const lignes=OrlyEchanges.classeurVersPlanche(await OrlyTableur.lireFichier(f,4*1024*1024));
    changerPlanche(m=>{m.planche=lignes;},'Planche retour importée : '+lignes.length+(lignes.length>1?' lignes':' ligne')+', à la place des précédentes.');
  }catch(err){toast('Import refusé — '+err.message);}
  finally{input.value='';}
}

/* ==========================================================================
 *  PAR OÙ COMMENCER
 *  Ce que le fil de mise en route relit. Rien n'est calculé ici : chaque
 *  chiffre vient de celui qui le tient déjà. L'état de départ le plus utile
 *  est celui qu'on n'a pas eu à saisir deux fois.
 * ==========================================================================*/
function etatDemarrage(){
  const zones=(Sim.editor&&Sim.editor.state.zones)||[];
  const lu=Sim.flows?lectureDuGraphe():{lignes:[],alertes:[]};
  const r=(Sim.ateliers&&Sim.ateliers.resultat)||{};
  const ats=(Sim.ateliers&&Sim.ateliers.state.ateliers)||[];
  const fabriquent=ats.filter(a=>a.type==='dispo'||a.type==='lavage'||a.type==='handling'||(a.lots||[]).some(l=>l.length)).length;
  // « Calibré » ne veut pas dire « juste » : seulement que ce ne sont plus les
  // valeurs de démonstration. C'est tout ce qu'on peut honnêtement constater.
  let calibre=false;
  try{ calibre=Sim.reglages
    ? JSON.stringify(Sim.reglages.etat.bareme)!==JSON.stringify(MoteurProduction.BAREME_DEMO)
    : false; }catch(e){ calibre=false; }
  // Évolution 26 (f) : les compagnies et leurs commandes (la liste, ou, sans liste, celles des vols), et ce que
  // « Contrôles » compte — l'accueil guide dans l'ordre du travail.
  const at=Sim.ateliers,liste=at&&at.compagnies,pb=Sim.problemes?Sim.problemes.liste:[];
  const duJour=at?at.classes.filter(c=>!String(c.id).includes('/@')):[];
  return {
    compagnies:liste?{liste:true,n:liste.length,commandes:liste.reduce((k,c)=>k+(c.classes||[]).length,0)}
      :{liste:false,n:new Set(duJour.map(c=>c.cie)).size,commandes:duJour.length},
    controles:{bloquants:pb.filter(p=>p.niveau==='bloquant').length,corriger:pb.filter(p=>p.niveau==='corriger').length,
      pret:pb.some(p=>p.cle==='pret')},
    // Évolution 27 (c) : sans les départs fixes.
    // À 0 vol (évolution 30 b), l'étape des vols est « à faire », même si une commande fixe donne des départs.
    vols:{ total:aucunVol()?0:flights.length, departs:nombreDeDeparts(),
           source:origineVols==='importe'?'importe':'demo' },
    plan:{ services:servicesDuPlan().length+annexes().length,
           approx:zones.filter(z=>z.approx&&z.visible!==false).length },
    flux:{ liaisons:Sim.flows?Sim.flows.state.flows.filter(f=>f.enabled).length:0,
           alertes:sansChemin()?lu.alertes.filter(a=>a.grave).length:0 },
    ateliers:{ total:ats.length, fabriquent,
               absentes:(r.indicateurs||{}).classesAbsentes||0 },
    // Les chemins (refonte du 05/10) : combien de flux, et les commandes sans chemin.
    chemins:{ flux:Sim.ateliers&&window.OrlyParcours?OrlyParcours.types(Sim.ateliers.state).filter(t=>!t.auto).length:0,
              variantes:Sim.ateliers&&window.OrlyParcours?OrlyParcours.types(Sim.ateliers.state).filter(t=>t.auto).length:0,
              sansChemin:sansChemin() },
    bareme:{ calibre },
    reglages:{ delai:CFG.loadDelay, decalage:CFG.shift,
               rendement:Sim.reglages?Sim.reglages.etat.rendement:1,
               pauses:Sim.reglages?((Sim.reglages.etat.regime||{}).seuils||[]).length:0 },
    journee:{ calculee:!!(r.lots&&r.lots.length), suivies:(r.indicateurs||{}).classesSuivies||0,
              aHeure:(r.indicateurs||{}).aHeure||0,
              fin:Number.isFinite((r.indicateurs||{}).finDerniere)?MoteurProduction.hhmm(r.indicateurs.finDerniere):null }
  };
}
/* Le registre des problèmes se refait juste après un changement, pas pendant :
 * ce qu'on vient de modifier s'affiche d'abord, le compte suit aussitôt après
 * (refonte, étape 10 : un changement ne coûte pas plus qu'avant la refonte).
 * Plusieurs changements de suite n'en font qu'une mise à jour. */
let problemesPrevus=0;
function majProblemes(){
  if(problemesPrevus||!Sim.problemes)return;
  problemesPrevus=setTimeout(()=>{problemesPrevus=0;Sim.problemes.maj();
    // Les nombres des onglets se lisent dans le registre : ils le suivent. « Contrôles », ouverte, aussi (évolution 22 d).
    if(Sim.onglets)Sim.onglets.rendre();
    if(Sim.unite&&document.body.dataset.sous==='mu-pas')Sim.unite.rendrePas();
    // « Commandes », ouverte, dit l'état de chaque commande dans les mots de « Contrôles » (évolution 26 c).
    if(Sim.commandes&&document.body.dataset.sous==='mu-commandes')Sim.commandes.rendre();
    // « Fichiers », ouverte, suit aussi (évolution 22 e) : une planche importée d'ici s'exporte aussitôt.
    if(document.body.dataset.sous==='u-sauvegarde')majFichiers();
    // L'accueil, ouvert, compte les points de « Contrôles » (évolution 26 f) : il suit le registre.
    if(Sim.demarrage&&activeView==='accueil')Sim.demarrage.rendre();},0);
}
function majDemarrage(){ majCalcul(); majProblemes(); if(Sim.onglets)Sim.onglets.rendre(); if(Sim.demarrage)Sim.demarrage.rendre(); afficherTitre(); }
/* Un nombre sur un onglet dit qu'il y a quelque chose à y faire, sans l'ouvrir. */
/* Les contrôles du calcul (audit du 29/09) : la page Contrôles ne parlait que
 * des liens entre services, qui ne servent plus quand chaque commande a son
 * chemin — et taisait ce que le calcul signale. On sépare ce qui est à
 * CORRIGER dans l'organisation de ce que la journée MONTRE (des résultats). */
const CODES_JOURNEE=new Set(OrlyAvis.JOURNEE);
function controlesDuCalcul(){
  const an=((Sim.ateliers&&Sim.ateliers.resultat)||{}).anomalies||[];
  return {corriger:an.filter(a=>!CODES_JOURNEE.has(a.code))};
}
function sansChemin(){
  return Sim.ateliers&&window.OrlyParcours?Sim.ateliers.classes.filter(c=>!OrlyParcours.fluxDe(Sim.ateliers.state,c)).length:0;
}
/* « Contrôles détaillés » a rejoint « Contrôles » (évolution 22 d) : ce que le calcul dit s'y lit, par niveau. Ce qu'il lit
 * des liens entre services reste avec eux, sous le diagramme de « Liens entre services » : ici, la phrase qui dit s'ils servent. */
function renderLectureLiens(){
  const box=document.getElementById('fc-calcul');if(!box)return;
  const n=sansChemin();
  // Ces liens servent au calcul (une commande sans chemin) : leur lecture s'ouvre d'elle-même.
  const repli=document.getElementById('fc-lecture-repli');if(repli&&n)repli.open=true;
  box.innerHTML='<p class="mini-note fc-liens-note">'+(n?'<b>'+n+(n>1?' commandes n’ont pas':' commande n’a pas')+' de chemin</b> : pour elles, le calcul suit les liens entre services.'
      :'Toutes les commandes ont leur chemin : ces liens ne servent pas au calcul, ils décrivent l’unité.')+'</p>';
}
/* La pastille du menu (évolution 22 a) : une seule, sur l'entrée « Contrôles » — le nombre des problèmes (bloquants et à
 * corriger) de toute l'unité. Il dérive du registre (avis.js) : un seul compte, partout (refonte du 08/10) ; une
 * information n'y compte pas (évolution 19 d). Les autres entrées n'en portent plus. */
/* Évolution 43 (b) : elle compte les points que « Contrôles » montre en « Bloquant » et « À corriger » — un point par
 * constat (controles-constats.js) ; les autres pages comptent toujours le registre. */
function badgeOnglet(cle){
  if(cle!=='mu-pas'||!Sim.problemes)return null;
  const pb=pointsDeControles().filter(OrlyAvis.estProbleme);
  return pb.length?{n:pb.length,ton:OrlyAvis.ton(pb),titre:OrlyAvis.resume(pb)}:null;
}
/** Les points que « Contrôles » montre (évolution 43 b) : le registre, un point par constat. */
function pointsDeControles(){
  const l=Sim.problemes?Sim.problemes.liste:[];
  return window.OrlyConstats?OrlyConstats.points(l,nomsDesControles()):l;
}
/** De quoi nommer l'objet d'un point de « Contrôles » : une équipe, un service, une commande (évolution 43 b). */
function nomsDesControles(){
  const ats=(Sim.ateliers&&Sim.ateliers.state.ateliers)||[];
  return {nomEquipe:id=>(ats.find(a=>a.id===id)||{}).nom||id,nomService:id=>nomDeService(id),libelle:id=>MoteurProduction.libelleClasse(id)};
}
/* Les sources du registre des problèmes : celles que le site montre déjà
 * ailleurs (contrôles du calcul, services supprimés encore cités, liens de
 * l'unité quand ils servent, étapes de « Prêt à simuler ? ») ; rien de plus.
 * avis.js les range en trois niveaux : « bloquant », « à corriger »,
 * « information » (évolution 19 d). */
/* Les commandes que personne ne prépare (correction 23 c) : leurs noms, les compagnies sans personne à un service par
 * compagnie, et les services où elles se cochent — ceux dont une équipe les attend. Rien n'est calculé de plus : le
 * résultat dit lesquelles sont absentes, le bilan de chaque service (unite.js) dit lesquelles il attend. */
function commandesAbsentes(){
  const P=MoteurProduction,at=Sim.ateliers,r=at.resultat||{},u=Sim.unite;
  const ids=Object.values(r.parClasse||{}).filter(c=>c.absente).map(c=>c.id),absentes=new Set(ids);
  const parService=new Map();
  for(const id of ids.filter(x=>String(x).includes('/@'))){
    const [cie,nom='service par compagnie']=P.libelleClasse(id).split(' · ');
    if(!parService.has(nom))parService.set(nom,[]);
    parService.get(nom).push(cie);
  }
  const services=u.ordre(u.a.services()).filter(s=>u.bilanDuCalcul(s.id,at.classes,r).attendues.some(c=>absentes.has(c))).map(s=>({id:s.id,nom:s.nom}));
  return {absentes:{commandes:ids.filter(x=>!String(x).includes('/@')).map(id=>P.libelleClasse(id)),parService:[...parService].map(([nom,compagnies])=>({nom,compagnies}))},services};
}
function sourcesProblemes(){
  const {corriger}=controlesDuCalcul();
  const duCalcul=((Sim.ateliers&&Sim.ateliers.resultat)||{}).anomalies||[];
  const anomalies=new Set(corriger.map(a=>a.message));
  const serviceDe=a=>a.service||((Sim.ateliers.state.ateliers.find(x=>x.id===a.atelier)||{}).service);
  const etapes=[];
  for(const e of (Sim.unite?Sim.unite.etapes():[])){
    // Les vols d'exemple (« Prêt à simuler ? » le disait, à l'état « exemple ») : une information, dans « Contrôles » (évolution 22 d).
    if(e.etat==='exemple'){etapes.push({id:e.id,titre:e.titre,texte:e.texte,page:(e.geste||{}).page,information:true});continue;}
    if(e.etat!=='afaire'||e.id==='corriger')continue;
    let services;
    if(e.id==='services'&&e.services&&e.services.length){
      // Un service « à faire » pour les seuls points du calcul est déjà à corriger.
      services=e.services.filter(x=>x.etat==='afaire'&&x.points.some(p=>!anomalies.has(p)));
      if(!services.length)continue;
    }
    // Le point bloquant nomme les commandes et les compagnies que personne ne prépare, et dit ses services (correction 23 c).
    const absentes=e.id==='commandes'?commandesAbsentes():null;
    etapes.push({id:e.id,titre:e.titre,texte:e.texte,page:(e.geste||{}).page,services:absentes?absentes.services:services,...(absentes?{absentes:absentes.absentes}:{})});
  }
  // Les liens de l'unité ne comptent que s'ils servent au calcul (une commande sans chemin) : un service qui fournit
  // sans équipe est à corriger, un service en fin de chemin est une information.
  // Une compagnie qu'aucun handling ne charge se règle dans l'équipe du handling : son avis y mène (évolution 22 d).
  const handling=(Sim.ateliers.state.ateliers.find(x=>x.type==='handling')||{}).id;
  const situer=a=>(a.code==='handling-sans'&&!a.atelier&&handling?{...a,atelier:handling}:a);
  // Les fournisseurs (évolution 24 a) : un fournisseur sans équipe, sur le chemin de ses clients, se règle dans la fiche
  // d'une de ses commandes (évolution 33 ; avant, « Chemins › Fournisseurs »). Un client « en partie » n'est plus un point.
  const U=Sim.unite&&window.OrlyFournisseurs&&Sim.unite.estFournisseur?Sim.unite:null;
  const fourni=a=>(U&&a.code==='parcours-trou'&&a.service&&U.estFournisseur(a.service)?{...a,fournisseur:true}:a);
  // PROMPT 45c (e) : ce qui reste de l'organisation d'avant (handling commande par commande, postes de mise à disposition…),
  // qui se lisait dans « Points à regarder ici » sur « Chemins » : des points, chacun avec son geste (ateliers.js).
  const anciens=Sim.ateliers&&Sim.ateliers.pointsAnciens?Sim.ateliers.pointsAnciens():[];
  // Évolution 38 (PROMPT 45f) : un décalage des vols qui n'est pas nul se lit dans « Contrôles » (une information).
  // Évolution 43 (b) : « Repas prêts … avant le départ » qui ne vaut pas 45 min se lit aussi (une information).
  const horaires=window.OrlyHorairesVols?[OrlyHorairesVols.point({decalage:CFG.shift}),
    OrlyHorairesVols.pointDelai?OrlyHorairesVols.pointDelai({delaiChargement:CFG.loadDelay}):null].filter(Boolean):[];
  // Évolution 54 (c) : les commandes jamais finies, à l'équipe qui les laisse (moteur/reponses.js) : un point « à corriger » chacune.
  const resultat=Sim.ateliers&&Sim.ateliers.resultat;
  const jamaisFinies=resultat&&window.OrlyReponses&&OrlyReponses.jamaisFinies?OrlyReponses.jamaisFinies(resultat).map(p=>({...p,service:serviceDe({atelier:p.equipe})})):[];
  return avecSitePret({points:pointsDesCompagnies().concat(anciens,horaires),anomalies:duCalcul.map(situer).map(a=>({...a,service:serviceDe(a)})).map(fourni),fantomes:servicesFantomes(),
    jamaisFinies,
    liens:sansChemin()?lectureDuGraphe().alertes.filter(a=>!a.fantomes):[],
    etapes,enClair:MoteurProduction.enClair,
    // Correction 23 (c) : de quoi regrouper les étapes sans équipe d'une même commande, et nommer ce qui est en cause.
    cheminDe:c=>{const PC=window.OrlyParcours,st=Sim.ateliers.state,p=PC?PC.fluxDe(st,Sim.ateliers.classes.find(x=>x.id===c)||c):null;
      return p?{id:p.id,nom:p.nom,defaut:!PC.cheminDe(st,c)}:null;},
    libelle:c=>MoteurProduction.libelleClasse(c),nomService:nomDeService});
}
/* « Il ne manque que les vols » (évolution 26 f). Avant tout import (0 vol, ou les vols d'exemple), une unité qui a sa liste de
 * compagnies et dont rien n'est bloquant ni à corriger est prête : chaque commande a son chemin, ses équipes et ses
 * temps. Un point le dit, en tête des informations, avec son bouton vers « Programme des vols » ; il prend la place de
 * l'étape des vols d'exemple, qui disait la même chose. Sinon, les sources telles quelles. */
function avecSitePret(src){
  const at=Sim.ateliers;
  if(origineVols==='importe'||!at||!at.compagnies||!at.classes.length)return src;
  // À 0 vol (évolution 30 b), l'étape des vols est « à faire » : c'est elle que le point remplace, elle ne compte pas ici.
  const sansVols={...src,etapes:src.etapes.filter(e=>e.id!=='vols')};
  if(OrlyAvis.lister(aucunVol()?sansVols:src).some(OrlyAvis.estProbleme))return src;
  return {...sansVols,
    points:[{niveau:'information',cle:'pret',titre:'Le site est prêt : il ne manque que les vols',
      detail:'Chaque commande a son chemin, ses équipes et ses temps.',page:'v-programme'},...src.points]};
}
/* Les points de la liste des compagnies (évolution 26), en tête de « Contrôles ». Une unité sans liste : sa liste n'est pas
 * encore faite — une information, et le geste « En faire ma liste », qui la fait sur ses réglages (retouche 42.1 g). */
/** Le programme importé chargé, ou null : le programme d'exemple n'entre jamais dans la liste (retouche 42.1 g). */
function programmeImporte(){return origineVols==='importe'?(Sim.dataCourante||null):null;}
/** La liste que fait « En faire ma liste » (retouche 42.1 g) : sur les réglages de l'unité — ses équipes, ses chemins, ses
 *  temps par vol —, sans attendre aucun vol ; plus le programme importé, s'il y en a un (compagnies.js). */
function listeDesReglages(){
  return OrlyCompagnies.listeDesReglages(Sim.ateliers.state,Sim.reglages?Sim.reglages.etat.bareme:null,programmeImporte());
}
function pointsDesCompagnies(){
  const at=Sim.ateliers;if(!at||!window.OrlyCompagnies)return [];
  // Évolution 32 (seconde moitié) : les points de la page « Calage » (calage-page.js, `pointsDeControle`), chacun avec le
  // panneau qui le règle.
  const out=Sim.calagePage?Sim.calagePage.points():[];
  if(!at.compagnies){
    // Retouche 42.1 (g) : le point ne parle plus des vols ; il compte les compagnies de la liste que le geste fera.
    const n=listeDesReglages().length;
    if(n)out.push({niveau:'information',cle:'liste',titre:'Votre liste des compagnies n’est pas encore faite : '+n+(n>1?' compagnies trouvées':' compagnie trouvée')+' dans vos réglages.',
      page:'mu-pas',gestes:[{action:'faire-liste',texte:'En faire ma liste'}]});
  }
  // Une classe créée « comme une autre » que le modèle n'avait pas (évolution 26 c) : à compléter, dans son chemin.
  const PC=window.OrlyParcours,P=window.MoteurProduction;
  for(const c of at.compagnies||[])for(const cab of c.aCompleter||[]){
    const id=P.idClasse(c.nom,cab),classe=at.classes.find(x=>x.id===id)||{id,cie:c.nom,cabine:cab};
    const ch=PC?PC.fluxDe(at.state,classe):null,etape=ch?P.servicesDuParcours(ch)[0]:null;
    out.push({niveau:'corriger',cle:'completer:'+id,aCompleter:true,commande:id,classes:[id],...(etape?{service:etape}:{}),
      titre:P.libelleClasse(id)+' est à compléter',
      detail:'Sa compagnie modèle n’a pas cette classe : elle suit le chemin habituel'+(ch?' (« '+ch.nom+' »)':'')+', sans équipe ni temps propres. Choisissez ses équipes, puis « C’est complet ».',
      page:'mu-flux',gestes:[{action:'complete',valeur:id,texte:'C’est complet'}]});
  }
  // Une commande fixe qui ne pèse sur aucun jour (évolution 26 d) : sans quantité ou sans jour coché (une ligne au
  // programme ne compte plus pour elle — évolution 28 b). Le bouton ouvre le panneau de sa compagnie, dans « Commandes ».
  const ids=at.compagnies&&at.compagnies.some(c=>c.fixe)?idsDuProgramme():null;
  for(const c of ids?at.compagnies:[])if(c.fixe)for(const cab of c.classes){
    const id=P.idClasse(c.nom,cab);if(ids.has(id))continue;
    out.push({niveau:'corriger',cle:'fixe:'+id,commande:id,classes:[id],compagnie:c.nom,
      titre:P.libelleClasse(id)+' ne pèse sur aucun jour',
      detail:'C’est une commande fixe : donnez-lui une quantité par jour et au moins un jour coché.',
      page:'mu-commandes'});
  }
  // Évolution 55 (f) : les repas d'une classe que sa compagnie n'a pas cochée (un vol importé, ce jour-là) : un point par
  // compagnie, « À corriger » ; son bouton ouvre la fiche de la compagnie, où la classe se coche ; « C'est voulu ».
  for(const x of nonCocheesDuJour()){
    const repas=x.classes.map(k=>k.repas+' repas '+(k.cabine==='SPML'?'spéciaux':P.NOM_CABINE[k.cabine])).join(' et ');
    out.push({niveau:'corriger',cle:'non-cochee:'+x.cie,compagnie:x.cie,repas:x.repas,classes:x.classes.map(k=>P.idClasse(x.cie,k.cabine)),
      titre:x.cie+' : '+repas+(x.repas>1?' ne comptent pas':' ne compte pas')+' ('+x.vols+(x.vols>1?' vols)':' vol)'),
      detail:(x.classes.length>1?'Ces classes ne sont pas cochées':'Cette classe n’est pas cochée')+' dans la fiche de la compagnie : cochez-'+(x.classes.length>1?'les':'la')+' dans « Commandes », ou dites que c’est voulu.',
      page:'mu-commandes',gestes:[{action:'voulu-classes',valeur:x.cie,texte:'C’est voulu'}]});
  }
  // Les vols de l'import qu'aucune compagnie de la liste ne prend (évolution 26 e) : un point par code, trois gestes.
  // « La rattacher à… » et « L'ignorer » écrivent une règle de tri, que la notification montre.
  const ra=rattachementDeLImport(),noms=(at.compagnies||[]).map(c=>c.nom);
  for(const n of ra?ra.nonRattaches:[]){
    const un=n.vols===1;
    out.push({niveau:'corriger',cle:'import:'+n.code,importCode:n.code,
      titre:n.code+' : '+n.vols+(un?' vol de l’import n’est':' vols de l’import ne sont')+' dans aucune compagnie de votre liste',
      detail:un?'Il ne compte pas.':'Ils ne comptent pas.',
      gestes:[{action:'ajouter-cie',valeur:n.code,texte:'L’ajouter'},
        ...(noms.length?[{action:'rattacher',texte:'La rattacher à…',choix:noms.map(x=>({valeur:x,texte:x}))}]:[]),
        {action:'ignorer',valeur:n.code,texte:'L’ignorer'}]});
  }
  return out;
}
/** Évolution 55 (f) : les repas du jour d'une classe non cochée, par compagnie (compagnies.js, `classesNonCochees`) : un
 *  programme importé seulement (les vols d'exemple ne sont pas un fichier) ; ni les départs des commandes fixes, ni les
 *  vols fictifs de l'import (leurs repas se comptent ailleurs). Sans liste, aucun. */
function nonCocheesDuJour(){
  const at=Sim.ateliers;
  if(!at||!window.OrlyCompagnies||!Array.isArray(at.state.compagnies)||origineVols!=='importe')return [];
  const lues=window.OrlyWinrest?reglesWinrest().regles:null,fictifs=((lues&&lues.fictifs)||[]).map(f=>f.volId);
  return OrlyCompagnies.classesNonCochees(at.state,flights,{ignores:[...fictifs,...departsFixesDuJour()]});
}
/** « C'est voulu » : les classes non cochées d'une compagnie restent hors du calcul (ateliers.js, `classesVoulues`). */
function classesVoulues(cie){
  const x=nonCocheesDuJour().find(y=>y.cie===cie);
  return !!(x&&Sim.ateliers&&!lectureSeule&&Sim.ateliers.classesVoulues(cie,x.classes.map(k=>MoteurProduction.idClasse(cie,k.cabine))));
}
/** Un geste fait dans « Contrôles » (évolution 26). Rend vrai s'il a été fait. */
function gesteControles(action,valeur,p){return unGeste(()=>gesteControlesSeul(action,valeur,p));}
function gesteControlesSeul(action,valeur,p){
  if(action==='faire-liste')return faireMaListe();
  if(action==='complete')return completerCommande(valeur);
  if(action==='ajouter-cie')return ajouterDepuisLImport(valeur);
  if(action==='rattacher')return rattacherCode(p&&p.importCode,valeur);
  if(action==='ignorer')return ignorerCode(valeur);
  if(action==='voulu-classes')return classesVoulues(valeur);
  // PROMPT 45c (e) : les gestes des points de l'organisation d'avant, ceux de « Points à regarder ici » (ateliers.js).
  if(GESTES_ANCIENS.has(action)&&Sim.ateliers&&!lectureSeule){Sim.ateliers.action(action,null,{service:valeur});return true;}
  return false;
}
// Évolution 47 (e) : « Réunir en une équipe », deux équipes de robot sur la même ligne (robots-reunir.js).
const GESTES_ANCIENS=new Set(['handling-convertir','dispo-partager','separer','boutiques','avant-fonte','oublier-copie','robots-reunir']);
/* L'IMPORT RATTACHE (évolution 26 e) : les gestes d'un code que l'import n'a pas su rattacher. */
/** « L'ajouter » : le panneau d'ajout de « Commandes », le nom rempli, et les classes de ses vols cochées. */
function ajouterDepuisLImport(code){
  if(!code||!Sim.commandes||lectureSeule)return false;
  const ra=rattachementCourant(),n=ra&&ra.nonRattaches.find(x=>x.code===code);
  if(Sim.onglets)Sim.onglets.choisir('mu-commandes');
  Sim.commandes.ouvrirAjout({nom:code,cabines:n?n.classes:[]});
  return true;
}
const QUI_REGLE='« Règles d’import » (Programme des vols)';
/** « La rattacher à… » : la règle « code = compagnie » s'écrit dans les codes compagnie des règles d'import, et se montre. */
function rattacherCode(code,nom){
  if(!code||!nom||lectureSeule)return false;
  const r=reglesWinrest().regles,compagnies={};
  for(const [k,v] of Object.entries(r.compagnies))if(OrlyCompagnies.normaliser(k)!==code)compagnies[k]=v;
  compagnies[code]=nom;
  return ecrireReglesImport({...r,compagnies},code+' rattachée à '+nom+' : la règle « '+code+' = '+nom+' » est écrite dans les codes compagnie de '+QUI_REGLE+'.');
}
/** « L'ignorer » : le code s'écrit parmi les ICAO exclus des règles d'import, et se montre ; ses vols ne comptent pas. */
function ignorerCode(code){
  if(!code||lectureSeule)return false;
  const r=reglesWinrest().regles;
  return ecrireReglesImport({...r,icaoExclus:[...r.icaoExclus,code]},code+' ignorée : « '+code+' » est écrit parmi les ICAO exclus de '+QUI_REGLE+'. Ses vols ne comptent pas.');
}
/* Les règles d'import qu'un geste écrit (« La rattacher à… », « L'ignorer », un nom qui change) se défont par « Annuler » :
 * leur historique, `regles-import`, rejoint ceux d'un même geste (notifications.js). On garde les règles d'avant, telles
 * qu'écrites (rien : les règles par défaut). La section des règles se redessine, et le calcul suit. */
const histoireRegles={version:0,avant:[],apres:[]};
function inscrireHistoireRegles(){
  if(window.OrlyNotif)OrlyNotif.inscrire('regles-import',{version:()=>histoireRegles.version,defaire:defaireReglesImport});
  // Les vols (évolution 30 a) : un import, « Retirer les vols » se défont de la même façon.
  if(window.OrlyNotif)OrlyNotif.inscrire('vols',{version:()=>histoireVols.version,defaire:()=>rejouerVols(false)});
}
/** Écrit des règles d'import (validées : un refus se dit, rien n'est écrit), puis la phrase. `suivre` : le calcul suit tout de
 *  suite (un geste qui change aussi la liste le laisse à la liste). Rend vrai si c'est fait. */
function ecrireReglesImport(regles,phrase,suivre=true){
  const avant=reglesImportBrutes();
  try{enregistrerReglesWinrest(regles);}
  catch(err){toast('Refusé : '+(window.OrlyWinrestVue?OrlyWinrestVue.raison(err.message):err.message));return false;}
  garderPasRegles(avant);
  if(suivre)suivreReglesImport(true);else redessinerReglesImport();
  if(phrase)toast(phrase);
  return true;
}
/** Les règles changées à la main, dans leur panneau (prompt 45b e) : un pas de l'historique, comme un geste de « Contrôles » —
 *  « Annuler » de sa notification, ↶ et ↷ en haut de « Programme des vols » le défont et le refont (règle 19 de la charte).
 *  `avant` : les règles telles qu'écrites avant la modification. Jusqu'ici (retouche 40.1 d), elles ne se défaisaient pas. */
function garderPasRegles(avant){
  histoireRegles.avant.push({brut:avant});histoireRegles.apres.length=0;histoireRegles.version++;
  if(window.OrlyNotif)OrlyNotif.marquer('regles-import');
}
/** Des règles écrites, remises telles quelles (rien : les règles par défaut). */
function poserReglesImport(brut){try{if(brut===null)localStorage.removeItem(CLE_WINREST);else localStorage.setItem(CLE_WINREST,brut);}catch(e){/* stockage indisponible */}}
function defaireReglesImport(){
  if(!histoireRegles.avant.length)return;
  const e=histoireRegles.avant.pop();histoireRegles.apres.push({brut:reglesImportBrutes()});histoireRegles.version++;
  poserReglesImport(e.brut);
  suivreReglesImport(true);
}
/** ↷ : les règles qu'un « Annuler » avait défaites (retouche 40.1 d). */
function refaireReglesImport(){
  if(!histoireRegles.apres.length)return;
  const e=histoireRegles.apres.pop();histoireRegles.avant.push({brut:reglesImportBrutes()});histoireRegles.version++;
  poserReglesImport(e.brut);
  if(window.OrlyNotif)OrlyNotif.bouger();
  suivreReglesImport(true);
}
/** Les règles d'import ont changé : la section se redessine (`redessiner`), le programme préparé se refait, le calcul suit. */
function suivreReglesImport(redessiner){
  if(redessiner)redessinerReglesImport();
  if(suivrePreparation()&&Sim.ateliers)Sim.ateliers.rendre();else majProblemes();
}
function redessinerReglesImport(){ if(window.OrlyWinrestVue&&document.getElementById('winrest-regles-corps'))rendreReglesWinrest(); }
/** « C'est complet » : la classe n'est plus à compléter. */
function completerCommande(id){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes;if(!at||!G||!id)return false;
  const i=String(id).lastIndexOf('/'),nom=id.slice(0,i),cab=id.slice(i+1);
  return at.changer(()=>{at.state=G.complete(at.state,nom,cab);},MoteurProduction.libelleClasse(id)+' est complète.');
}
/** « En faire ma liste » : la liste des compagnies, faite sur les réglages de l'unité (retouche 42.1 g, compagnies.js). Avec un
 *  programme importé, le résultat ne change pas ; sur le programme d'exemple, seules ses commandes y comptent. */
function faireMaListe(){
  const at=Sim.ateliers;if(!at||at.compagnies||!window.OrlyCompagnies)return false;
  const liste=listeDesReglages(),n=liste.reduce((k,c)=>k+c.classes.length,0);
  return at.changer(()=>{at.state.compagnies=liste;},'Liste faite : '+liste.length+(liste.length>1?' compagnies, ':' compagnie, ')
    +n+(n>1?' commandes':' commande')+(programmeDExemple()?'. Vols d’exemple : seules elles comptent.':'. Le résultat ne change pas.'));
}
/* Le dernier réglage changé, et son heure (évolution 22 d) : « Contrôles » le dit. Un historique qui avance (les équipes et
 * les chemins, les temps par vol, les liens, le plan) est un réglage changé ; ce que la page annonce dans le même geste dit
 * lequel. Gardé dans ce navigateur, hors de la sauvegarde. notifications.js, commun, n'est pas modifié. */
// Une préférence d'affichage (`ory-ui-…`) : le garde des onglets (stockage.js) ne la compte pas parmi les données.
const CLE_DERNIER_REGLAGE='ory-ui-dernier-reglage';
let dernierReglage=null;
function initDernierReglage(){
  try{const d=JSON.parse(localStorage.getItem(CLE_DERNIER_REGLAGE)||'null');if(d&&Number.isFinite(d.a))dernierReglage={a:d.a,domaine:String(d.domaine||''),texte:String(d.texte||'')};}catch(e){dernierReglage=null;}
  const N=window.OrlyNotif;if(!N||N.marquer.suivi)return;
  const marquer=N.marquer,notifier=N.notifier;let enCours=null;
  const garder=()=>{try{localStorage.setItem(CLE_DERNIER_REGLAGE,JSON.stringify(dernierReglage));}catch(e){/* stockage indisponible */}};
  // Les vols ne sont pas un réglage (évolution 30 a) : leur historique avance sans changer ce que « Contrôles » dit.
  N.marquer=nom=>{
    if(nom!=='vols'){dernierReglage=enCours={a:Date.now(),domaine:nom,texte:''};setTimeout(()=>{enCours=null;},0);garder();}
    entreeFaite(nom);return marquer(nom);};
  N.marquer.suivi=true;
  N.notifier=(texte,o={})=>{
    if(enCours&&texte&&!o.consigne&&!N.REFUS.test(String(texte))){enCours.texte=String(texte).trim();garder();}
    return notifier(texte,o);};
}
function initProblemes(){
  if(!window.OrlyAvis)return;
  // Le registre des avis (évolution 22 d : le panneau « Problèmes » a rejoint la page « Contrôles », qui le lit).
  Sim.problemes=new OrlyAvis.Registre({sources:sourcesProblemes});
  Sim.problemes.maj();
  // Les alertes des liens (flow-center.js, commun) : sous « Information », un geste proposé dit « Facultatif » (évolution 19, retouche).
  const liens=document.getElementById('fc-alertes');
  if(liens&&window.MutationObserver){
    const marquer=()=>OrlyAvis.marquerFacultatifs(liens,'details.avis-information .fc-gestes');
    new MutationObserver(marquer).observe(liens,{childList:true});marquer();
  }
}
/* ==========================================================================
 *  MON UNITÉ (unite.js) — tout le paramétrage, service par service
 * ==========================================================================*/
/* Supprimer un service depuis sa fiche (Équipes › Services et équipes) : ses
 * équipes partent avec lui. Une question seulement s'il en porte, ou s'il est
 * dans des chemins : la suppression touche alors le plan ET les équipes, et
 * Annuler, en haut, n'en défait qu'un (la notification, elle, défait les deux).
 * Sans eux, il est supprimé, et la notification porte « Annuler ». */
async function supprimerServiceUnite(id){
  const z=Sim.editor&&Sim.editor.state.zones.find(v=>v.id===id);if(!z)return false;
  const nom=nomLisible(z.nom),cases=Sim.ateliers.state.ateliers.filter(a=>a.service===id).length;
  const dansChemins=(Sim.ateliers.state.parcours||[]).some(p=>MoteurProduction.servicesDuParcours(p).includes(id));
  if(cases||dansChemins){
    const oui=await OrlyNotif.demander((cases?'Ses '+cases+(cases>1?' équipes sont supprimées':' équipe est supprimée')+(dansChemins?', et ses étapes de chemin retirées.':'.'):'Ses étapes de chemin sont retirées.')
      +(z.kind==='service'?' Le service, lui, se remet depuis le bas de la liste des services.':''),
      {titre:'Supprimer le service « '+nom+' » ?',oui:'Supprimer le service',danger:true});
    if(!oui)return false;
    reaffecterService(id,null,nom);
  }
  const fait=z.kind==='service'?Sim.editor.retirer(id,true,true):Sim.editor.supprimer(id,true);
  if(fait)toast('« '+nom+' » supprimé.',{parDefaut:true});
  return !!fait;
}
/* « COMMANDES » (évolution 26 c, commandes-page.js) : les commandes par compagnie, et les gestes sur une compagnie
 * (compagnies-gestes.js). Un geste touche d'un coup les équipes, les temps par vol et les couleurs : une notification,
 * dont « Annuler » défait le tout (notifications.js réunit les historiques d'un même geste). Une unité d'avant reçoit
 * d'abord sa liste d'aujourd'hui (« En faire ma liste ») ; les couleurs du moment des autres compagnies sont gardées,
 * pour qu'aucune ne change quand une compagnie arrive, part ou change de nom. */
const deLaListe=()=>(Sim.ateliers.compagnies||listeDesReglages());
/** L'état des équipes avec sa liste : la sienne, ou, pour une unité d'avant, celle de « En faire ma liste » (retouche 42.1 g). */
const avecLaListe=()=>(Sim.ateliers.compagnies?Sim.ateliers.state:{...Sim.ateliers.state,compagnies:listeDesReglages()});
/** Les classes d'une compagnie : celles de la liste ; sans liste, ses commandes de la journée. */
function classesDeLaCompagnie(nom){
  const c=deLaListe().find(x=>x.nom===nom);
  return c?c.classes.slice():[];
}
const plCmd=n=>n+(n>1?' commandes':' commande');
/** Les couleurs : celles du moment de chaque compagnie sont gardées ; `f` les retouche (un nom qui change). */
function garderLesCouleurs(f){
  const PA=window.OrlyPastilles;if(!PA||!PA.reecrire)return;
  PA.reecrire((choix,noms)=>{const g=PA.garder(noms,choix);return f?f(g):g;},'');
}
/** Les commandes du programme importé, tel quel : les classes retirées et ajoutées que l'état garde sont pour le code
 *  d'avant, qui lit ce programme sans le préparer (ni commandes fixes — évolution 26 d —, ni rattachement). Le calcul,
 *  lui, les retire et les ajoute d'après le programme préparé (`idsDuProgramme`). */
const idsDuBrut=()=>OrlyCompagnies.idsDuProgramme(Sim.dataCourante||[]);
/** Un geste sur la liste : les temps par vol d'abord (s'ils changent), les couleurs, puis les équipes, qui disent la phrase. */
function gesteSurLaListe(etat,bareme,phrase,couleurs){
  const rg=Sim.reglages;
  if(bareme&&rg&&JSON.stringify(bareme)!==JSON.stringify(rg.etat.bareme))rg.changer(()=>{rg.etat.bareme=bareme;},'');
  garderLesCouleurs(couleurs);
  // Évolution 55 (f) : l'état d'avant le geste dit les classes que ce geste ôte de la liste (les seules retirées).
  const avant=avecLaListe();
  Sim.ateliers.changer(()=>{Sim.ateliers.state=OrlyCompagniesGestes.aligner(etat,idsDuBrut(),avant);},phrase);
  return '';
}
/** « Ajouter les 3 commandes » : une phrase d'erreur quand le geste est refusé, sinon rien. */
function ajouterCompagnie(b){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes,P=MoteurProduction;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  const noms=deLaListe().map(c=>c.nom);let nom;
  try{nom=G.nomNeuf(b.nom,noms);}catch(e){return e.message;}
  const cabines=P.CABINES.filter(c=>(b.cabines||[]).includes(c));
  if(!cabines.length)return 'Cochez au moins une classe.';
  const modele=b.modele&&noms.includes(b.modele)?b.modele:null;
  let etat=avecLaListe(),bareme=null,aCompleter=[];
  if(modele){const r=G.copier(etat,Sim.reglages?Sim.reglages.etat.bareme:{},{modele,nom,cabines,classesModele:classesDeLaCompagnie(modele)});etat=r.etat;bareme=r.bareme;aCompleter=r.aCompleter;}
  etat=G.ajouterALaListe(etat,programmeImporte(),{nom,cabines,fixe:!!b.fixe,aCompleter});
  const nomsCab=aCompleter.map(c=>(P.NOM_CABINE||{})[c]||c);
  return gesteSurLaListe(etat,bareme,nom+' ajoutée : '+plCmd(cabines.length)+(modele?', comme '+modele:', à partir de zéro')+'.'
    +(nomsCab.length?' '+nomsCab.join(', ')+(nomsCab.length>1?' sont':' est')+' à compléter : voir « Contrôles ».':''));
}
/** Renommer une compagnie : ses réglages, ses temps par vol et sa couleur la suivent. */
function renommerCompagnie(ancien,neufBrut){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  const noms=deLaListe().map(c=>c.nom);let neuf;
  try{neuf=G.nomNeuf(neufBrut,noms,ancien);}catch(e){return e.message;}
  if(neuf===ancien)return '';
  const r=G.renommer({...at.state,compagnies:deLaListe()},Sim.reglages?Sim.reglages.etat.bareme:{},ancien,neuf);
  const aDesVols=(Sim.dataCourante||[]).some(v=>OrlyCompagnies.normaliser(v.cie)===ancien);
  // Avec une liste, l'import rattache (évolution 26 e) : ses vols la suivent par une règle de tri, écrite et montrée.
  const regle=at.compagnies?regleDuNouveauNom(ancien,neuf,aDesVols):null;
  if(regle&&!ecrireReglesImport(regle.regles,'',false))return 'Les règles d’import n’ont pas pu suivre : le nom ne change pas.';
  return gesteSurLaListe(r.etat,r.bareme,ancien+' s’appelle maintenant '+neuf+' : ses réglages et sa couleur suivent.'
    +(regle&&aDesVols?' Ses vols aussi : la règle « '+ancien+' = '+neuf+' » est écrite dans les codes compagnie de '+QUI_REGLE+'.'
      :regle?' Les règles de tri qui menaient à '+ancien+' mènent à '+neuf+' ('+QUI_REGLE+').'
      :aDesVols?' Ses vols portent encore le nom '+ancien+'.':''),
    g=>{const rang=g[ancien];const {[ancien]:_,...reste}=g;return rang?{...reste,[neuf]:rang}:reste;});
}
/** Les règles d'import après un changement de nom : celles qui menaient à l'ancien nom mènent au nouveau ; les vols qui
 *  portent l'ancien nom (`aDesVols`) y sont menés ; une règle qui mène un nom à lui-même part. Rien à écrire : null. */
function regleDuNouveauNom(ancien,neuf,aDesVols){
  const N=OrlyCompagnies.normaliser,r=reglesWinrest().regles,compagnies={};
  for(const [k,v] of Object.entries(r.compagnies))if(N(k)!==ancien||!aDesVols)compagnies[k]=N(v)===ancien?neuf:v;
  if(aDesVols)compagnies[ancien]=neuf;
  for(const k of Object.keys(compagnies))if(N(k)===N(compagnies[k]))delete compagnies[k];
  return JSON.stringify(compagnies)===JSON.stringify(r.compagnies)?null:{regles:{...r,compagnies}};
}
/** Retirer une compagnie de la liste : ses commandes partent ; ses réglages restent, « Annuler » la rend. */
function retirerCompagnie(nom){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  const n=classesDeLaCompagnie(nom).length;
  // Avec une liste, ses vols de l'import ne se rattachent plus à rien (évolution 26 e) : « Contrôles » le dit.
  const aDesVols=!!at.compagnies&&(programmePrepare()||[]).some(v=>OrlyCompagnies.normaliser(v.cie)===nom);
  return gesteSurLaListe(G.retirerDeLaListe(avecLaListe(),programmeImporte(),nom),null,nom+' retirée de la liste'+(n?', avec '+(n>1?'ses ':'sa ')+plCmd(n):'')+'.'
    +(aDesVols?' Ses vols de l’import ne comptent plus : voir « Contrôles ».':''));
}
/** Ajouter ou ôter une classe d'une compagnie de la liste. */
function classeCompagnie(nom,cabine,dedans){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes,P=MoteurProduction;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  const lib=P.libelleClasse(P.idClasse(nom,cabine));
  const avant=avecLaListe(),etat=G.classe(avant,programmeImporte(),nom,cabine,dedans);
  Sim.ateliers.changer(()=>{Sim.ateliers.state=G.aligner(etat,idsDuBrut(),avant);},lib+(dedans?' ajoutée.':' ôtée de la liste.'));
  return '';
}
/** « Avec des vols » ou « Fixe, sans vol » (évolution 26 d). */
function typeCompagnie(nom,fixe){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  return gesteSurLaListe(G.typeDeCommandes(avecLaListe(),programmeImporte(),nom,fixe),null,
    nom+(fixe?' : des commandes fixes, sans vol. Pour chaque classe, sa quantité par jour, ses jours et son heure de départ.'
      :' : des commandes avec des vols. Ses commandes fixes sont retirées.'));
}
const NOMS_DES_JOURS=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
/** La commande fixe d'une classe (évolution 26 d) : une phrase d'erreur quand la valeur est refusée, sinon rien. */
function fixeCompagnie(nom,cabine,o){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes,P=MoteurProduction;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  let etat;try{etat=G.reglerFixe(avecLaListe(),programmeImporte(),nom,cabine,o);}catch(e){return e.message;}
  const n=OrlyCompagnies.normaliser(nom),f=G.fixeDe(etat.compagnies.find(c=>c.nom===n),cabine),j=NOMS_DES_JOURS[o.jour-1];
  const quoi='quantite' in o?f.quantite+' par jour':'heure' in o?'départ à '+f.heure:(o.coche?'le '+j+' aussi':'plus le '+j);
  return gesteSurLaListe(etat,null,P.libelleClasse(P.idClasse(n,cabine))+', commande fixe : '+quoi+'.');
}
/** Les délais propres des compagnies (évolution 52 b), pour les options du moteur : `{ delaisCompagnies }`, ou rien. */
function delaisDesCompagnies(){
  const t=Sim.ateliers&&Sim.ateliers.state&&Sim.ateliers.state.delaisCompagnies;
  return t&&Object.keys(t).length?{delaisCompagnies:t}:{};
}
/** Le délai propre d'une compagnie (évolution 52 b), ou null : elle suit celui des Réglages. */
function delaiDeLaCompagnie(nom){
  const t=(Sim.ateliers&&Sim.ateliers.state&&Sim.ateliers.state.delaisCompagnies)||{},d=t[nom];
  return Number.isInteger(d)?d:null;
}
/** « Repas prêts combien de minutes avant le départ ? » d'une compagnie (évolution 52 b) : une phrase d'erreur quand la
 *  valeur est refusée, sinon rien. Vide : elle suit le délai des Réglages. Sur toute unité, avec ou sans liste : le délai
 *  se garde à part (`delaisCompagnies`), la liste ne change pas. */
function delaiCompagnie(nom,valeur){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  let etat;try{etat=G.reglerDelai(at.state,nom,valeur);}catch(e){return e.message;}
  const n=OrlyCompagnies.normaliser(nom),d=(etat.delaisCompagnies||{})[n];
  at.changer(()=>{at.state=etat;},n+' : repas prêts '+(d===undefined?'comme les Réglages ('+CFG.loadDelay+' min).':d+' min avant le départ.'));
  return '';
}
/** Sous « Repas prêts … » des Réglages (évolution 52 b) : combien de compagnies de « Commandes » ont leur propre délai,
 *  avec le lien vers « Commandes », où il se règle (règle 3). Aucune : rien. */
function majDelaisCompagnies(){
  const p=document.getElementById('delais-compagnies'),at=Sim.ateliers;if(!p||!at)return;
  const t=at.state.delaisCompagnies||{},noms=new Set(at.compagnies?at.compagnies.map(c=>c.nom):(at.classes||[]).map(c=>c.cie));
  const n=Object.keys(t).filter(c=>noms.has(c)).length;
  p.hidden=!n;
  p.innerHTML=n?(n>1?n+' compagnies ont leur propre délai':'1 compagnie a son propre délai')
    +', réglé dans <button type="button" class="lien-discret" data-aller="ateliers" data-onglet="mu-commandes">Commandes</button>.':'';
}
/** « Part en camion », « Revient à la plonge » d'une compagnie fixe (évolution 27 b) : une phrase d'erreur, sinon rien. */
function departCompagnie(nom,o){
  const at=Sim.ateliers,G=window.OrlyCompagniesGestes;
  if(!at||!G||lectureSeule)return 'Paramétrage verrouillé.';
  let etat;try{etat=G.reglerDepart(avecLaListe(),programmeImporte(),nom,o);}catch(e){return e.message;}
  const n=OrlyCompagnies.normaliser(nom);
  const quoi='camion' in o?(o.camion?'ses départs partent en camion (handling, camion).':'ses départs ne partent pas en camion : ni handling, ni camion.')
    :(o.plonge?'ses départs reviennent à la plonge.':'rien ne revient à la plonge.');
  return gesteSurLaListe(etat,null,n+' : '+quoi);
}
/* La fiche d'une commande (évolution 28 d, commande-fiche.js) : ses valeurs viennent du récap des temps ; ses gestes
 * sont ceux de « Chemins » (le chemin, l'équipe d'une étape) et « Copier d'une autre commande ». */
/** Les commandes du récap : celles de la liste, avec leurs vols du jour affiché, ou aucun (zéro vol) ; sans liste, celles
 *  de la journée. Une commande de la journée hors de la liste n'a pas de rangée (évolution 28 e). */
function classesDuRecap(){
  const at=Sim.ateliers,P=MoteurProduction,jour=(at&&at.classes)||[];
  if(!at||!at.compagnies)return jour;
  const ids=new Set(),plus=[];
  for(const c of at.compagnies)for(const cab of P.CABINES)if((c.classes||[]).includes(cab))ids.add(P.idClasse(c.nom,cab));
  const ont=new Set(jour.map(c=>c.id));
  for(const id of ids)if(!ont.has(id)){const i=id.lastIndexOf('/');plus.push({id,cie:id.slice(0,i),cabine:id.slice(i+1),vols:[],pax:0});}
  return jour.filter(c=>ids.has(c.id)).concat(plus);
}
/** Le récap des temps des commandes de la liste : le calcul du tableau de tous les temps (`recapManMinutes`), le même contexte. */
function recapDeLaListe(){
  const rg=Sim.reglages;if(!rg||!rg.contexteRecap||!window.OrlyEchanges||!Sim.ateliers)return null;
  const classes=classesDuRecap();
  return OrlyEchanges.recapManMinutes({...rg.contexteRecap(),classes,routes:MoteurProduction.routesDesClasses(classes,Sim.ateliers.state)});
}
/** Le chemin d'une commande, choisi dans sa fiche : le geste et la phrase de « Chemins » (« Qui suit ce chemin »). */
function cheminDeLaCommande(cmd,pid){
  const at=Sim.ateliers,PC=window.OrlyParcours;
  if(!at||!PC||lectureSeule)return 'Paramétrage verrouillé.';
  const q=(at.state.parcours||[]).find(x=>x.id===pid),avec=q&&!q.type?PC.commandeDu(at.state,q.id):null;
  at.changer(()=>{PC.choisirChemin(at.state,cmd,pid);},
    PC.etiquette(cmd)+(q?' suit maintenant « '+q.nom+' ».':' reprend le chemin de sa classe.')
    +(avec&&avec!==cmd?' Chemin partagé avec '+PC.etiquette(avec)+'.':''));
  return '';
}
/**
 * « Se fournit chez », dans la fiche d'une commande (évolution 33) : `f` fournit l'étape `s` (ou non), pour cette commande
 * seule. La notification le dit, avec « Annuler » ; s'il y a d'autres commandes de la liste (`ids`) dont le chemin a cette
 * étape, elle propose aussi « Faire pareil pour les N autres commandes de <service> » — un second geste, qui dit combien
 * il en a changé.
 */
function fournisseurDeLaCommande(cmd,s,f,oui,ids){
  const at=Sim.ateliers,F=window.OrlyFournisseurs;
  if(!at||!F||!F.reglerCommande||lectureSeule)return 'Paramétrage verrouillé.';
  // Un choix qui ne change rien (déjà le sien, ou une boucle refusée) n'est pas un geste.
  if(!F.reglerCommande(JSON.parse(JSON.stringify(at.state)),cmd,s,f,oui))return '';
  const noms=nomsDesServices(),nom=x=>noms[x]||x;
  at.changer(()=>{F.reglerCommande(at.state,cmd,s,f,oui);},
    MoteurProduction.libelleClasse(cmd)+(oui?' seule se fournit chez « ':' seule ne se fournit plus chez « ')+nom(f)+' » à l’étape « '+nom(s)+' ».');
  const autres=F.commandesDe(at.state,s,ids||[]).filter(x=>x!==cmd),n=autres.length;
  const notif=n&&document.querySelector('#notifs .notif[data-cle="cases"]'),fermer=notif&&notif.querySelector('.notif-fermer');
  if(!fermer)return '';
  const b=document.createElement('button');
  b.type='button';b.className='notif-aller';b.dataset.cfPareil=s;
  b.textContent='Faire pareil pour '+(n>1?'les '+n+' autres commandes':'l’autre commande')+' de '+nom(s);
  b.addEventListener('click',()=>{fermer.click();unGeste(()=>fournisseurPourToutes(s,f,oui,ids));});
  fermer.before(b);
  return '';
}
/** « Faire pareil » : `f` fournit l'étape `s` (ou non) dans chaque commande dont le chemin l'a ; la notification dit combien
 *  de commandes de la liste ont changé, avec « Annuler ». */
function fournisseurPourToutes(s,f,oui,ids){
  const at=Sim.ateliers,F=window.OrlyFournisseurs;
  if(!at||!F||!F.reglerPourToutes||lectureSeule)return 'Paramétrage verrouillé.';
  const noms=nomsDesServices(),nom=x=>noms[x]||x;
  const n=F.reglerPourToutes(JSON.parse(JSON.stringify(at.state)),s,f,oui,ids||[]).changees.length;
  const qui=n>1?n+' commandes de « '+nom(s)+' »':'1 commande de « '+nom(s)+' »',verbe=n>1?' se fournissent':' se fournit';
  at.changer(()=>{F.reglerPourToutes(at.state,s,f,oui,ids||[]);},
    !n?'Aucune commande de « '+nom(s)+' » ne change : c’était déjà fait.'
      :qui+(oui?verbe+' maintenant chez « ':' ne'+verbe+' plus chez « ')+nom(f)+' ».');
  return '';
}
/** L'équipe d'une étape « à compléter » : le geste de « Chemins » (la commande rejoint l'équipe, à la suite de ses commandes). */
function equipeDeLaCommande(service,cmd,v){
  if(!Sim.unite||!Sim.unite.choisirEquipe||lectureSeule)return 'Paramétrage verrouillé.';
  Sim.unite.choisirEquipe(service,cmd,v);
  return '';
}
/** « Copier d'une autre commande » : son chemin, ses équipes à chaque étape, ses temps par vol (les temps d'abord). */
function copierUneCommande(source,cible){
  const at=Sim.ateliers,rg=Sim.reglages,CF=window.OrlyCommandeFiche,P=MoteurProduction;
  if(!at||!rg||!CF||lectureSeule)return 'Paramétrage verrouillé.';
  const r=CF.copier({etat:at.state,bareme:rg.etat.bareme,complet:rg.baremeComplet(),detail:rg.etat.detail},source,cible);
  if(JSON.stringify([r.bareme,r.detail])!==JSON.stringify([rg.etat.bareme,rg.etat.detail]))rg.changer(()=>{rg.etat.bareme=r.bareme;rg.etat.detail=r.detail;},'');
  at.changer(()=>{at.state=r.etat;},P.libelleClasse(cible)+' copie '+P.libelleClasse(source)+' : chemin, équipes, temps par vol.');
  return '';
}
/** Les commandes que montre « Commandes » : celles de la journée ; sans liste, sur le programme d'exemple, seulement celles
 *  de la liste que fera « En faire ma liste » (retouche 42.1 g) — le programme d'exemple n'y entre jamais, et aucun geste
 *  ne porte sur une compagnie que la liste n'aura pas. */
function commandesDeLaPage(){
  const at=Sim.ateliers;
  if(at.compagnies||!programmeDExemple()||!window.OrlyCompagnies)return at.classes;
  const P=MoteurProduction,ids=new Set(listeDesReglages().flatMap(c=>c.classes.map(cab=>P.idClasse(c.nom,cab))));
  return at.classes.filter(c=>ids.has(c.id));
}
function initCommandes(){
  if(!window.OrlyCommandesPage||!OrlyCommandesPage.PageCommandes||!Sim.ateliers||!window.OrlyCompagniesGestes)return;
  const at=()=>Sim.ateliers,PC=window.OrlyParcours,nomDuChemin=p=>(p?{id:p.id,nom:p.nom}:null);
  Sim.commandes=new OrlyCommandesPage.PageCommandes({
    liste:()=>at().compagnies,
    classes:commandesDeLaPage,
    avis:()=>(Sim.problemes?Sim.problemes.liste:[]),
    cheminDe:id=>{const c=at().classes.find(x=>x.id===id)||id;return nomDuChemin(PC?PC.fluxDe(at().state,c):null);},
    cheminHabituel:cab=>{const st=at().state,id=(st.parcoursCabine||{})[cab];return nomDuChemin((st.parcours||[]).find(x=>x.id===id));},
    classesDe:classesDeLaCompagnie,
    // L'état d'une commande de la liste se lit dans les réglages, quel que soit le jour (évolution 28 a).
    etat:()=>at().state, nomsDesServices:()=>nomsDesServices(),
    verrou:()=>lectureSeule,
    // Chaque geste est un seul pas de l'historique, quels que soient les historiques qu'il touche (retouche 40.1 d). Sur
    // une unité sans liste, le premier fait la liste, sur ses réglages (retouche 42.1 g) : il n'attend aucun vol.
    ajouter:b=>unGeste(()=>ajouterCompagnie(b)), renommer:(a,n)=>unGeste(()=>renommerCompagnie(a,n)),
    retirer:n=>unGeste(()=>retirerCompagnie(n)), classe:(n,c,d)=>unGeste(()=>classeCompagnie(n,c,d)),
    couleur:(nom,rang)=>unGeste(()=>{if(window.OrlyPastilles)OrlyPastilles.choisirCouleur(nom,rang);}),
    // Les commandes fixes (évolution 26 d).
    fixeDe:(nom,cab)=>OrlyCompagniesGestes.fixeDe((at().compagnies||[]).find(c=>c.nom===nom),cab),
    type:(n,f)=>unGeste(()=>typeCompagnie(n,f)), fixe:(n,c,o)=>unGeste(()=>fixeCompagnie(n,c,o)),
    // « Part en camion », « Revient à la plonge » (évolution 27 b). « Part en camion » se lit dans la liste des compagnies
    // que le handling ne charge pas, la même que la ligne « Compagnies sans chargement » du handling (évolution 28 c).
    depart:(n,o)=>unGeste(()=>departCompagnie(n,o)), sansChargement:()=>at().sansChargement(),
    // « Repas prêts combien de minutes avant le départ ? » (évolution 52 b) : le sien, sinon celui des Réglages.
    delai:(n,v)=>unGeste(()=>delaiCompagnie(n,v)), delaiDe:delaiDeLaCompagnie, delaiCommun:()=>CFG.loadDelay,
    // La fiche d'une commande (évolution 28 d) : ses valeurs, ses gestes (chacun un seul pas), où mènent ses liens.
    recap:recapDeLaListe, constantes:()=>at().constantes(), fournisseurs:()=>(Sim.unite&&Sim.unite.optionsFournisseurs?Sim.unite.optionsFournisseurs():null),
    chemin:(id,pid)=>unGeste(()=>cheminDeLaCommande(id,pid)), equipe:(s,id,v)=>unGeste(()=>equipeDeLaCommande(s,id,v)),
    copier:(source,cible)=>unGeste(()=>copierUneCommande(source,cible)),
    // « Se fournit chez » (évolution 33) : un fournisseur coché ou décoché à une étape, pour cette commande seule.
    fournisseur:(id,s,f,oui,ids)=>unGeste(()=>fournisseurDeLaCommande(id,s,f,oui,ids)),
    ouvrirEquipe:id=>{const a=(at().state.ateliers||[]).find(x=>x.id===id);if(a)ouvrirEquipe(a);},
    voirChemin:id=>{const p=PC?PC.fluxDe(at().state,id):null;if(p&&Sim.unite&&Sim.unite.ouvrirFlux)Sim.unite.ouvrirFlux(p.id);},
    // Le récap des temps (évolution 28 e) : le panneau du tableau de tous les temps, que la page pose dans sa vue.
    recapPanneau:()=>Sim.tousLesTemps||null, rendreRecap:()=>{if(Sim.reglages)Sim.reglages.rendreRecap();}
  });
  // Le temps par vol d'une étape, dans la fiche d'une commande, et le récap : les champs du tableau de tous les temps,
  // écoutés comme lui.
  const box=document.getElementById('mu-commandes');
  if(box&&Sim.reglages)Sim.reglages.ecouter(box);
  // Le tableau de tous les temps se dessine par commande de la liste (commandes-recap.js) : le même panneau, les mêmes champs.
  if(window.OrlyCommandesRecap&&Sim.reglages)OrlyCommandesRecap.installer(Sim.reglages,{recap:recapDeLaListe,
    ordre:()=>(Sim.commandes?Sim.commandes.ordre():[]),choisie:()=>(Sim.commandes?Sim.commandes.recapChoisie:null),verrou:()=>lectureSeule,
    icone:sv=>(window.OrlyIcones?OrlyIcones.ico(OrlyIcones.icoService(sv.id,sv.nom)):'')});
}
function initUnite(){
  if(!window.OrlyUnite||!Sim.ateliers)return;
  // « Services et équipes » (évolution 22 b) : la page de la version 1 hérite de celle de unite.js, commun aux deux versions.
  const Page=(window.OrlyControlesPage&&OrlyControlesPage.PageControles)||(window.OrlyCheminsPage&&OrlyCheminsPage.PageChemins)||(window.OrlyServicesPage&&OrlyServicesPage.PageServices)||OrlyUnite.MonUnite;
  Sim.unite=new Page({
    resultats:voirDansLesResultats, rattachement:rattachementService, supprimes:servicesSupprimes, jouent:()=>window.OrlyJouent||null,
    // Le tableau de tous les temps par vol (correction 23 g) : depuis l'évolution 28 (e), le récap des temps de
    // « Commandes » ; l'entrée de la page y mène.
    versTousLesTemps:()=>allerPage('mu-commandes','recap'),
    at:()=>Sim.ateliers, rg:()=>Sim.reglages,
    services:servicesDisponibles,
    parent:id=>{const a=annexes().find(z=>z.id===id);return a?a.parent:null;},
    racines:()=>servicesDuPlan().map(id=>({id,nom:nomLisible(ZONES[id].nom)})),
    // Les retours des vols (quais → plonge) ne placent aucun service : ils
    // refermeraient la boucle du chemin.
    liaisons:()=>liaisonsServices().filter(l=>l.from!=='quais'),
    brut:id=>{const z=((Sim.editor&&Sim.editor.state.zones)||[]).find(x=>x.id===id);return z?z.nom:nomDeService(id);},
    renommer:renommerService,
    creer:(nom,parent,autonome)=>Sim.editor?Sim.editor.nouveauService(nom,parent,autonome):null,
    supprimer:supprimerServiceUnite,
    voir:id=>actionService('voir',id),
    plan:id=>actionService('plan',id),
    vols:()=>({departs:nombreDeDeparts(),importes:origineVols==='importe'}),
    page:id=>{if(Sim.onglets)Sim.onglets.choisir(id);},
    // « Contrôles » (évolution 22 d) : le registre des avis, le dernier réglage changé, « C'est voulu », et où mène un avis.
    avis:()=>(Sim.problemes?Sim.problemes.liste:[]),
    dernierReglage:()=>dernierReglage,
    voulu:cie=>!!(Sim.ateliers&&Sim.ateliers.regleSansChargement(cie,true)),
    // Un geste qui se fait dans « Contrôles » même (évolution 26) : « En faire ma liste »…
    geste:(action,valeur,p)=>gesteControles(action,valeur,p),
    nomPage:id=>(OrlyOnglets.page(id)||{}).nom||id,
    aller:(page,lieu)=>allerPage(page,lieu),
    // « Commandes », le panneau d'une compagnie ouvert (évolution 26 d).
    compagnie:nom=>{if(Sim.onglets)Sim.onglets.choisir('mu-commandes');if(Sim.commandes)Sim.commandes.ouvrirCompagnie(nom,true);},
    // « Commandes », la fiche d'une commande ouverte : là où ses fournisseurs se règlent (évolution 33).
    commande:(id,vise)=>{if(Sim.onglets)Sim.onglets.choisir('mu-commandes');if(Sim.commandes)Sim.commandes.ouvrirFiche(id,vise);},
    // En lecture seule (évolution 23 d), « Contrôles » se lit : ses boutons vers un réglage sont grisés, avec leur raison.
    verrou:()=>lectureSeule, ferme:id=>pageFermee(id), motFerme:window.OrlyLectureSeule?OrlyLectureSeule.MOT:undefined,
    // Évolution 43 (b) : de quoi nommer l'objet d'un point ; son panneau à côté ferme le « ? » de la page (un seul panneau).
    noms:nomsDesControles, fermerAutres:()=>ouvrirPageAide(false),
    notify:toast
  });
  // Le temps de travail d'un service se règle aussi dans sa fiche.
  const box=document.getElementById('mu-services');
  if(box&&Sim.reglages)Sim.reglages.ecouter(box);
  // Évolution 16 (a) : la part de surface du service dans la vue en direct, dans la section « Avancé » de sa fiche. La
  // fiche est dessinée par unite.js, commun aux deux versions : un module de la version 1 y ajoute son champ.
  if(box&&window.OrlySiteReglages)OrlySiteReglages.ecouter(box,()=>Sim.ateliers,()=>(Sim.reglages&&Sim.reglages.etat?Sim.reglages.etat.regime:undefined));
}
/* Les champs de la vue en direct dans la fiche d'un service (la part de surface, la zone partagée, les rayonnages) disent
   ce qui est gardé : après un changement fait ailleurs — « Annuler », « Rétablir » —, ils se remettent à jour. */
function majSiteReglages(){
  const box=document.getElementById('mu-services');
  if(box&&window.OrlySiteReglages&&Sim.ateliers)OrlySiteReglages.actualiser(box,()=>Sim.ateliers,()=>(Sim.reglages&&Sim.reglages.etat?Sim.reglages.etat.regime:undefined));
}
/* La hauteur de l'en-tête (la barre du haut et le titre de la page, avec ses
 * outils) : les listes collées en haut d'une vue (services, commandes) s'y
 * ajustent pour tenir dans l'écran. Le titre change de hauteur avec la largeur
 * de la fenêtre et d'une page à l'autre. */
/** Un pictogramme de icones.js (exporter, importer, comparer…), au lieu d'un caractère. */
function pic(nom){return window.OrlyIcones?OrlyIcones.ico(nom):'';}
/* Le thème : clair par défaut, sombre au choix (refonte du 08/10). C'est une
 * préférence d'affichage, retenue dans ce navigateur : elle ne touche à aucune
 * donnée. Le <head> l'applique avant le premier dessin ; les couleurs du plan
 * et des diagrammes suivent d'elles-mêmes (elles viennent des jetons). */
const CLE_THEME='ory-ui-theme';
function appliquerTheme(sombre){
  if(sombre)document.documentElement.dataset.theme='sombre';else delete document.documentElement.dataset.theme;
  const b=document.getElementById('btn-theme');if(!b)return;
  b.setAttribute('aria-pressed',String(sombre));
  b.title=sombre?'Revenir au thème clair':'Passer au thème sombre';
  b.innerHTML='<span>'+pic(sombre?'soleil':'lune')+'</span><span>'+(sombre?'Thème clair':'Thème sombre')+'</span>';
}
function initTheme(){
  const b=document.getElementById('btn-theme');if(!b)return;
  appliquerTheme(document.documentElement.dataset.theme==='sombre');
  b.addEventListener('click',()=>{
    const sombre=document.documentElement.dataset.theme!=='sombre';appliquerTheme(sombre);
    try{if(sombre)localStorage.setItem(CLE_THEME,'sombre');else localStorage.removeItem(CLE_THEME);}catch(e){/* stockage indisponible : le choix vaut pour la visite */}
  });
}
/* ==========================================================================
 *  « LECTURE SEULE » (évolution 22 f, lecture-seule.js)
 *  Un interrupteur, en bas du menu : les résultats se lisent, le paramétrage est verrouillé. Une préférence de ce
 *  navigateur, gardée comme le thème (`ory-ui-lecture-seule`) : hors des données, hors de la sauvegarde.
 *  En marche : le bloc « Régler » du menu se replie et ses pages ne s'ouvrent pas (onglets.js le demande : `pageFermee`) ;
 *  dans « Fichiers », « Restaurer » et « Importer » sont grisés ; les gestes qui changent un réglage depuis une page de
 *  résultats ne se montrent plus (lecture-seule.css) et, appelés quand même, ne font rien (`garder`).
 * ==========================================================================*/
let lectureSeule=!!(window.OrlyLectureSeule&&OrlyLectureSeule.lire(window.localStorage));
if(lectureSeule)document.body.dataset.lecture='seule';
/** La page ne s'ouvre pas : en lecture seule, celles du bloc « Régler » — sauf « Contrôles », qui se lit (évolution 23 d). */
const pageFermee=id=>lectureSeule&&!!window.OrlyLectureSeule&&OrlyLectureSeule.fermee(window.OrlyOnglets,id);
/** La partie sous laquelle une page se range à l'écran : la sienne ; en lecture seule, « Lire » pour une page de « Régler »
 *  qui se lit (« Contrôles ») — le fil d'Ariane, le surtitre et « Aller à… » suivent le menu. */
function partieAffichee(pg){
  const O=window.OrlyOnglets;if(!pg||!O)return null;
  return (lectureSeule&&pg.lisible&&O.PARTIES.find(p=>p.bloc==='lire'))||O.PARTIES.find(p=>p.id===pg.partie)||null;
}
/** Le groupe du menu d'une partie (évolution 46 e) : son bloc (« Lire », « Régler ») et la première page du bloc ; une
 *  partie hors des blocs (« Fichiers ») est son propre groupe. Le fil d'Ariane, le surtitre et « Aller à… » ne nomment que
 *  ce que le menu montre (décision du PROMPT 40.1) : pas « L'unité », « Simulation », qui ne sont pas au menu. */
function groupeDuMenu(partie){
  const O=window.OrlyOnglets;if(!partie||!O)return null;
  const bloc=partie.bloc&&(O.BLOCS||[]).find(b=>b.id===partie.bloc);
  if(!bloc)return {nom:partie.nom,premiere:O.pagesDe(partie.id)[0]||null};
  return {nom:bloc.nom,premiere:O.PARTIES.filter(p=>p.bloc===bloc.id).flatMap(p=>O.pagesDe(p.id)).find(Boolean)||null};
}
/** On demande une page fermée, ou un geste verrouillé : la page le dit. */
function direVerrou(id){
  const pg=id&&window.OrlyOnglets?OrlyOnglets.page(id):null;
  toast(OrlyLectureSeule.MOT+(pg?' : « '+pg.nom+' » ne s’ouvre pas en lecture seule.':' : rien ne se règle en lecture seule.'));
}
/** L'interrupteur dit son état : coché ou non, son cadenas, son infobulle. */
function majInterrupteurLecture(){
  const b=document.getElementById('btn-lecture-seule');if(!b)return;
  const i=OrlyLectureSeule.interrupteur(lectureSeule);b.setAttribute('aria-checked',String(i.coche));b.title=i.titre;
  b.innerHTML='<span>'+pic(i.ico)+'</span><span>'+escapeHTML(i.nom)+'</span><span class="ls-temoin" aria-hidden="true"></span>';
}
function appliquerLectureSeule(oui){
  lectureSeule=!!oui;
  if(lectureSeule)document.body.dataset.lecture='seule';else delete document.body.dataset.lecture;
  majInterrupteurLecture();
  // « Disposer les zones » règle la disposition : son panneau se referme. (Le calage sur le réel, dans « Période » jusqu'à
  // l'évolution 32, est la page « Calage » : en lecture seule, elle est fermée comme les autres pages de « Régler ».)
  if(lectureSeule)disposerLesZones(false);
  // Une page fermée, ouverte à l'instant : on la quitte — pour la Synthèse si la journée se calcule, sinon pour l'accueil.
  if(lectureSeule&&activeView!=='accueil'&&pageFermee(document.body.dataset.sous)){
    if(journeeCalculee()&&Sim.onglets)Sim.onglets.choisir('j-chiffres');else showView('accueil');
  }
  majFichiers();
  if(Sim.onglets)Sim.onglets.rendre();
  if(Sim.demarrage)Sim.demarrage.rendre();
  // « Contrôles » se lit (évolution 23 d) : ses boutons se grisent ou reviennent, et son titre suit le menu.
  if(Sim.unite&&Sim.unite.rendrePas)Sim.unite.rendrePas();
  afficherTitre();
  majAnnuler();
}
function initLectureSeule(){
  const L=window.OrlyLectureSeule,b=document.getElementById('btn-lecture-seule');if(!L||!b)return;
  // Un lien vers une page fermée, où qu'il soit, le dit (une règle par page : rien à redessiner).
  if(!document.getElementById('lecture-seule-regles')){const st=document.createElement('style');st.id='lecture-seule-regles';
    st.textContent=L.regles(window.OrlyOnglets);document.head.appendChild(st);}
  // Les réglages changent par ces deux portes (les équipes, les chemins, les retours ; les temps par vol, les règles) :
  // en lecture seule, elles restent fermées, même à un geste qu'une page de résultats montrerait encore.
  for(const o of [Sim.ateliers,Sim.reglages])L.garder(o,'changer',()=>lectureSeule,()=>direVerrou());
  b.addEventListener('click',()=>{
    appliquerLectureSeule(!lectureSeule);L.ecrire(window.localStorage,lectureSeule);
    toast(lectureSeule?'Lecture seule : le paramétrage est verrouillé.':'Lecture seule arrêtée : le paramétrage se règle de nouveau.');
  });
  // À l'ouverture : en marche, tout se met en place ; arrêtée, la page est celle d'avant — seul l'interrupteur se dessine.
  if(lectureSeule)appliquerLectureSeule(true);else majInterrupteurLecture();
}
/* « En ce moment » se replie : le plan rejoué prend alors toute la largeur.
 * Une préférence d'affichage, retenue dans ce navigateur, comme le thème. Sans
 * choix retenu, il s'ouvre sur un écran large et se replie sur un écran
 * étroit : le plan d'abord — sous 1 200 px ; sous 1 500 px pour la scène en
 * relief de « En direct », qui passe d'abord (évolution 16, retouches). */
const CLE_EN_CE_MOMENT='ory-ui-en-ce-moment';
const LARGEUR_EN_CE_MOMENT={plan:1200,relief:1500};
/* Le choix de la visite : « ouvert », « replie », ou rien (selon l'écran). Le bouton le retient dans ce navigateur ;
 * choisir un service l'ouvre pour la visite, sans rien retenir. */
let choixEnCeMoment=null;
function enCeMomentParDefaut(){
  const relief=document.body.dataset.direct==='relief'&&document.body.dataset.sous==='j-plan';
  return !window.matchMedia||matchMedia('(min-width: '+(relief?LARGEUR_EN_CE_MOMENT.relief:LARGEUR_EN_CE_MOMENT.plan)+'px)').matches;
}
function majEnCeMoment(){appliquerEnCeMoment(choixEnCeMoment?choixEnCeMoment!=='replie':enCeMomentParDefaut());}
/* Ouvre « En ce moment » pour la visite (un service vient d'être choisi : son détail doit se voir). */
function ouvrirEnCeMoment(){fermerAideDuDirect();choixEnCeMoment='ouvert';appliquerEnCeMoment(true);}
/* Un seul panneau à côté (prompt 45b g) : sur « En direct », un geste qui ouvre « En ce moment » ou « Disposer les zones »
 * referme l'aide de la page, qui le cachait. */
function fermerAideDuDirect(){if(document.body.classList.contains('avec-page-aide')&&document.body.dataset.sous==='j-plan')ouvrirPageAide(false);}
function appliquerEnCeMoment(ouvert){
  document.body.classList.toggle('sans-en-ce-moment',!ouvert);
  const b=document.getElementById('btn-en-ce-moment');if(!b)return;
  b.setAttribute('aria-expanded',String(ouvert));
  b.title=ouvert?'Replier « En ce moment » : le plan prend toute la largeur':'Déplier « En ce moment » : ce que fait chaque service à cette heure';
}
function initEnCeMoment(){
  const b=document.getElementById('btn-en-ce-moment');if(!b)return;
  try{const c=localStorage.getItem(CLE_EN_CE_MOMENT);choixEnCeMoment=c==='ouvert'||c==='replie'?c:null;}catch(e){/* stockage indisponible : selon l'écran */}
  majEnCeMoment();
  b.addEventListener('click',()=>{
    // L'aide ouverte cache le panneau : le bouton le rouvre (et referme l'aide) au lieu de le replier.
    const o=document.body.classList.contains('sans-en-ce-moment')||document.body.classList.contains('avec-page-aide');fermerAideDuDirect();
    choixEnCeMoment=o?'ouvert':'replie';appliquerEnCeMoment(o);
    try{localStorage.setItem(CLE_EN_CE_MOMENT,choixEnCeMoment);}catch(e){/* le choix vaut pour la visite */}
  });
  // Sans choix, l'état suit la page et sa vue : la scène en relief demande plus de place que le plan dessiné.
  if(typeof MutationObserver==='function')new MutationObserver(()=>{if(!choixEnCeMoment)majEnCeMoment();}).observe(document.body,{attributes:true,attributeFilter:['data-sous','data-direct']});
}
/* Le « ? » d'une page (prompt 45b) : ce qui s'explique sort de la page, derrière un bouton, dans un panneau à côté
 * (règles 7 et 8 de la charte) ; la page reste visible. Une page a son aide quand #page-aide porte sa section
 * (`data-sous`) : le bouton, lui aussi, ne se montre que sur ces pages. Le panneau se referme quand la page change. */
function pageAAide(sous){const p=document.getElementById('page-aide');return !!(p&&sous&&p.querySelector('.page-aide-corps[data-sous~="'+sous+'"]'));}
function ouvrirPageAide(oui){
  const p=document.getElementById('page-aide'),b=document.getElementById('page-aide-btn');if(!p||!b)return;
  const sous=document.body.dataset.sous,o=!!oui&&pageAAide(sous);
  // Le « ? » de « Détails › Commandes » dit aussi comment lire la vue « Étapes » : son texte vient du tableau des étapes.
  const etapes=document.getElementById('page-aide-etapes');
  if(o&&etapes&&!etapes.innerHTML&&Sim.ateliers&&Sim.ateliers.aideEtapes)etapes.innerHTML=Sim.ateliers.aideEtapes();
  if(o&&typeof ouvrirReglesImport==='function'){ouvrirReglesImport(false);ouvrirRapportImport(false);}
  // Évolution 43 (b) : le panneau d'un point de « Contrôles » se ferme aussi.
  if(o&&Sim.unite&&Sim.unite.panneauOuvert&&Sim.unite.fermerPanneau)Sim.unite.fermerPanneau(false);
  // Sur « En direct », l'aide prend la place de « En ce moment » et de « Disposer les zones » : un seul panneau à côté
  // (le bouton « En ce moment › » le dit, direct-panneau.js).
  if(o&&document.body.classList.contains('direct-dispose')&&typeof disposerLesZones==='function')disposerLesZones(false);
  p.hidden=!o;document.body.classList.toggle('avec-page-aide',o);b.setAttribute('aria-pressed',String(o));
  // La page, plus étroite, peut avoir un en-tête plus haut : la hauteur mesurée suit (PROMPT 45c, « Services et équipes »).
  majHauteurEntete();
  if(o)majPageAide();
}
/* PROMPT 45c : ce qu'une page sort d'elle-même (les explications d'une fiche, le détail d'une alerte) se lit dans son
 * « ? » : la page le donne (`AIDES_DE_PAGE`), et le panneau ouvert le suit quand la page se redessine (`majPageAide`). */
/* PROMPT 45d : « Réglages » y range l'aide de la section choisie (reglages-page.js, `aidePage`). */
/* Évolution 37 (PROMPT 45e) : « Contrôles » y donne le texte entier du dernier réglage changé, que sa ligne d'état coupe. */
const AIDES_DE_PAGE={services:()=>Sim.unite&&Sim.unite.aidePage?Sim.unite.aidePage():'',
  reglages:()=>Sim.reglagesPage&&Sim.reglagesPage.aidePage?Sim.reglagesPage.aidePage():'',
  controles:()=>Sim.unite&&Sim.unite.aideDernier?Sim.unite.aideDernier():''};
function majPageAide(){
  const p=document.getElementById('page-aide'),sous=document.body.dataset.sous;if(!p||p.hidden||!sous)return;
  for(const el of p.querySelectorAll('.page-aide-corps[data-sous~="'+sous+'"] [data-aide-de]')){
    const f=AIDES_DE_PAGE[el.dataset.aideDe];let h='';
    try{h=f?f():'';}catch(e){console.error(e);}
    if(el.innerHTML!==h)el.innerHTML=h;
  }
}
window.majPageAide=majPageAide;
function initPageAide(){
  const b=document.getElementById('page-aide-btn'),p=document.getElementById('page-aide');if(!b||!p)return;
  b.addEventListener('click',()=>ouvrirPageAide(p.hidden));
  const fermer=()=>{ouvrirPageAide(false);b.focus({preventScroll:true});};
  document.getElementById('page-aide-fermer').addEventListener('click',fermer);
  // Échap le ferme, depuis le panneau ou depuis le « ? ».
  for(const el of [p,b])el.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden){e.stopPropagation();fermer();}});
  if(typeof MutationObserver==='function')new MutationObserver(r=>{if(!p.hidden&&pageChangee(r))ouvrirPageAide(false);}).observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-sous','data-vue','data-direct']});
}
/** La page a changé : un attribut de la page (`data-sous`, `data-vue`) a pris une autre valeur — le même posé à nouveau,
 *  comme le fait « Annuler », ne compte pas. */
const pageChangee=r=>r.some(x=>x.oldValue!==document.body.getAttribute(x.attributeName));
function majHauteurEntete(){
  const t=document.getElementById('tete-page');
  if(!t||!t.offsetParent)return;
  document.documentElement.style.setProperty('--haut-entete',Math.round(t.getBoundingClientRect().bottom)+'px');
}
window.addEventListener('resize',()=>requestAnimationFrame(majHauteurEntete));
function initOnglets(){
  if(!window.OrlyOnglets)return;
  Sim.onglets=new OrlyOnglets.SousOnglets({
    hote:()=>document.getElementById('sous-onglets'),
    // Les onglets internes d'un groupe (« Détails », évolution 15 c), en tête de page.
    interne:()=>document.getElementById('onglets-internes'),
    vue:()=>activeView,
    badge:badgeOnglet,
    // Pendant la modification du plan, le menu attend : ses entrées sont grisées.
    verrou:()=>editMode,
    // En lecture seule (évolution 22 f), les pages du bloc « Régler » ne s'ouvrent pas : le bloc se replie, la page le dit.
    ferme:pageFermee,refus:direVerrou,motFerme:window.OrlyLectureSeule?OrlyLectureSeule.MOT:undefined,
    // L'accueil, en tête du menu, au-dessus de « Lire » (évolution 26 f).
    accueil:'Accueil',
    // Une fois la page ouverte : son titre (le menu, lui, marque déjà son entrée).
    // Arrivé par le nom ou le lien d'une page d'avant (évolution 22 b) : la page qui l'a reprise s'ouvre au bon endroit.
    lieu:(id,lieu)=>{
      // « En direct, à plat » (évolution 23 a) : la vue à plat ne s'ouvre plus que par son nom, dans « Aller à… ».
      // « Terminer » le plan ramène alors à elle.
      if(id==='j-plan'&&lieu==='plat'){choisirVueDirect('plat');Sim.pageAvantPlan='j-plan:plat';return;}
      if(id==='at-repas'&&lieu==='etapes'&&Sim.ateliers&&Sim.ateliers.ouvrirEtapes)return Sim.ateliers.ouvrirEtapes();
      // PROMPT 45c (g) : « Importer ou exporter : Fichiers → » ouvre la vue « Classeurs Excel » (avant : le tableau, plus bas).
      if(id==='u-sauvegarde'){if(window.OrlyFichiers&&OrlyFichiers.montrerVue)OrlyFichiers.montrerVue(document.getElementById('panel-donnees'),lieu);return;}
      // « Ajouter une première compagnie » (l'accueil d'une unité vide, évolution 26 f) : le panneau d'ajout, ouvert.
      if(id==='mu-commandes'&&lieu==='ajout'&&Sim.commandes&&!lectureSeule){Sim.commandes.ouvrirAjout();return;}
      // Le récap des temps (évolution 28 e) : « Temps par vol », « Temps par vol par service », l'entrée de « Services ».
      if(id==='mu-commandes'&&lieu==='recap'&&Sim.commandes){Sim.commandes.voir('recap');return;}
      // « Calage » (évolution 32, seconde moitié) : « ajouter », « roles », « calage:<id> », « mois:<AAAA-MM> ».
      if(id==='rg-calage'&&Sim.calagePage){Sim.calagePage.allerA(lieu);return;}
      // « Réglages » (évolution 38) : une section, par son identifiant (« horaires » : le point d'un décalage des vols).
      if(id==='rg-simulation'&&Sim.reglagesPage){Sim.reglagesPage.choisir(lieu);return;}
      if(!Sim.unite)return;
      if(id==='mu-services'&&Sim.unite.allerA)Sim.unite.allerA(lieu);
      if(id==='mu-flux'&&Sim.unite.allerChemins)Sim.unite.allerChemins(lieu);},
    apres:id=>{afficherTitre();majHauteurEntete();
      // Le plan de l'unité (refonte, étape 5) : y arriver ouvre l'édition ;
      // ailleurs, on retient la page, pour que « Terminer » y ramène.
      if(id==='u-plan'){if(!editMode)basculerEdition();}else Sim.pageAvantPlan=id;},
    change:(vue,id)=>{
      if(vue!==activeView)showView(vue);
      // « En direct » s'ouvre toujours en relief (évolution 23 a), même après une visite de sa vue à plat.
      if(id==='j-plan'&&document.body.dataset.direct==='plat')choisirVueDirect('relief');
      if(id==='v-departs')renderFlights();
      if(id==='v-planche')renderPlanche();
      if(id==='rg-simulation'&&Sim.ateliers)Sim.ateliers.rendreMateriel(Sim.ateliers.resultat);
      if(id==='rg-simulation'&&Sim.reglagesPage)Sim.reglagesPage.rendre();
      if(id==='u-liens'&&Sim.flows){Sim.flows.refresh();renderLectureLiens();}
      if(id==='u-sauvegarde')majFichiers();
      // Un onglet des ateliers se dessine à son ouverture, s'il a changé depuis.
      if(vue==='ateliers'&&Sim.ateliers)Sim.ateliers.surOnglet(id);
      if((id==='mu-services'||id==='mu-pas'||id==='mu-flux')&&Sim.unite)Sim.unite.rendre();
      if(id==='mu-commandes'&&Sim.commandes)Sim.commandes.rendre();
      if(id==='rg-calage'&&Sim.calagePage)Sim.calagePage.rendre();
      // La ligne du calage utilisé se relit à l'arrivée sur « Période » (évolution 32, seconde moitié).
      if(id==='j-periode'&&Sim.periode)Sim.periode.rendreVue();
    }
  });
  // Les outils d'une vue (annuler, Excel, importer) montent sur la barre des
  // onglets : ils valent pour toute la vue, ils n'ont pas à prendre une ligne.
  const outils=document.getElementById('so-outils');
  // Ceux des liens ne valent que pour les liens : ils ne suivent pas dans la sauvegarde.
  // Ceux des cases et des chemins ne suivent pas dans les résultats (planning, commandes).
  for(const [vue,sel,onglet] of [['ateliers','#view-ateliers .at-actions','mu-services mu-flux'],
                                 ['reglages','#rg-bareme-panneau .rg-actions','rg-simulation'],
                                 ['flux','#view-flux .fc-actions','u-liens']]){
    const e=document.querySelector(sel);if(!e||!outils)continue;
    e.dataset.vueOutils=vue;if(onglet)e.dataset.sous=onglet;outils.appendChild(e);
  }
  // « Contrôles détaillés » a rejoint « Contrôles » (évolution 22 d) : ce que le calcul lit des liens entre services se lit
  // avec eux, sous le diagramme, dans un repli (flow-center.js, commun avec la version 2, n'est pas modifié).
  const lecture=document.getElementById('fc-lecture');
  if(lecture&&!document.getElementById('fc-lecture-repli')){
    const repli=document.createElement('details');repli.id='fc-lecture-repli';repli.className='fc-lecture-repli';repli.dataset.sous='u-liens';
    repli.innerHTML='<summary>Ce que le calcul lit de ces liens</summary>';
    lecture.parentNode.appendChild(repli);lecture.dataset.sous='u-liens';repli.appendChild(lecture);
  }
  Sim.onglets.rendre();
}
/* « Fichiers » (évolution 22 b) : les classeurs Excel des deux vues d'ensemble qui ont quitté l'écran (« Horaires des
 * équipes », « Temps par vol ») y sont, avec leurs boutons d'avant. Ce qui reste de leurs pages, et de « Temps par vol
 * par service », sort du document : reglages.js (commun avec la version 2, laissé tel quel) ne dessine un tableau que
 * si sa boîte existe. « Remettre les chiffres d'exemple » rejoint « Réglages de la simulation ». */
/* Les gestes que « Fichiers » fournit à son tableau (évolution 22 e) : ceux qui n'ont pas de bouton à eux dans la page. */
function gestesFichiers(){
  const journee=()=>{const r=Sim.ateliers&&Sim.ateliers.resultat;
    return r&&r.ok&&(r.lots||[]).length?{ok:true}:{ok:false,raison:'Rien à exporter : la journée ne se calcule pas encore.'};};
  return {
    'planche-importer':{faire:choisirPlanche},
    'planche-exporter':{faire:()=>exporterPlanche(false),etat:()=>((Sim.ateliers.state.materiel.planche||[]).length?{ok:true}:{ok:false,raison:'La planche est vide.'})},
    'planche-vide':{faire:()=>exporterPlanche(true)},
    'journee-classeur':{faire:()=>Sim.ateliers.exporterCharge(),etat:journee},
    'journee-json':{faire:exporter},
    'periode':{faire:exporterPeriode,etat:()=>{const pe=Sim.periode;
      if(!pe||!pe.resultat||!pe.description())return {ok:false,raison:'Aucune période simulée.'};
      return pe.aJour()?{ok:true}:{ok:false,raison:'À relancer d’abord : un réglage ou les vols ont changé depuis le calcul.'};}},
    // Évolution 32 (seconde moitié) : le classeur des mois passés, vide (le même que la page « Calage »).
    'apprentissage-vide':{faire:()=>{if(Sim.calagePage)Sim.calagePage.telechargerModele();}}
  };
}
const CLE_DERNIERE_SAUVEGARDE='ory-ui-derniere-sauvegarde';   // une préférence d'affichage (`ory-ui-…`), hors des données
/* « Fichiers », à l'ouverture et après un calcul : l'état de ses gestes, la date de la dernière sauvegarde. */
function majFichiers(){
  const hote=document.getElementById('fi-classeurs');
  if(hote&&window.OrlyFichiers)OrlyFichiers.maj(hote,gestesFichiers());
  // En lecture seule (évolution 22 f) : « Restaurer » et « Importer » sont grisés, avec la raison ; les exports marchent.
  if(window.OrlyFichiers&&OrlyFichiers.verrouiller)OrlyFichiers.verrouiller(document,hote,lectureSeule,window.OrlyLectureSeule?OrlyLectureSeule.RAISON:'',window.OrlyLectureSeule?OrlyLectureSeule.MOT:'');
  const d=document.getElementById('sauvegarde-date');
  if(d&&window.OrlyFichiers){let iso=null;try{iso=localStorage.getItem(CLE_DERNIERE_SAUVEGARDE);}catch(e){iso=null;}d.textContent=OrlyFichiers.direSauvegarde(iso);}
  // La place que l'outil prend dans ce navigateur (retouche 50b.1), relue à chaque ouverture de la page.
  const place=document.getElementById('sauvegarde-place');
  if(place&&window.OrlyFichiers&&window.OrlyMoisAppris)place.textContent=OrlyFichiers.direPlace({caracteres:OrlyMoisAppris.place(localStorage).total});
  // Ce que l'outil garde dans ce navigateur (PROMPT 45c g) : une rangée de la vue « Sauvegarde ».
  const garde=document.getElementById('sauvegarde-garde');
  if(garde&&window.OrlyFichiers&&OrlyFichiers.direGarde)garde.textContent=OrlyFichiers.direGarde(ceQueGardeLeNavigateur());
}
/* Ce que l'outil garde dans ce navigateur (retouche 50b.1) : les vols chargés, les mois passés, les calages (la question de la
 * remise) ; et, depuis l'évolution 38, les horaires des vols quand ils ne sont pas à leurs défauts (leur entrée existe). */
function ceQueGardeLeNavigateur(){
  let vols=false,horaires=false;try{vols=localStorage.getItem(CLE_VOLS)!==null;horaires=localStorage.getItem(CLE_HORAIRES)!==null;}catch(e){vols=false;}
  const mois=moisAppris(),cg=window.OrlyCalagesGardes?OrlyCalagesGardes.lire(localStorage).entree:null;
  return {vols,mois:mois?mois.mois.length:0,calages:cg?cg.calages.length:0,...(horaires?{horaires}:{})};
}
/* « Remettre l'outil à zéro » (retouche 50b.1) : une question ; puis chaque entrée de l'outil dans ce
 * navigateur (« ory-… », « orly-… », préférences comprises ; pas le tiroir de la version 2) est effacée, et la page se
 * recharge, vide, comme au premier jour. En deux temps (PROMPT 45a f) : « Tout sauvegarder » télécharge le fichier, la
 * question reste ouverte et dit l'heure ; « Remettre à zéro » efface ensuite. Avant, l'outil s'effaçait 600 ms après le
 * début du téléchargement, sans savoir si le fichier était enregistré. */
async function remettreAZero(){
  if(lectureSeule||!window.OrlyFichiers)return;
  let iso=null;try{iso=localStorage.getItem(CLE_DERNIERE_SAUVEGARDE);}catch(e){iso=null;}
  const choix=await OrlyFichiers.demanderRemise(document,OrlyFichiers.questionRemise({...ceQueGardeLeNavigateur(),derniere:iso}),
    {sauvegarder:()=>sauvegardeComplete()===true});
  if(!choix)return;
  // Le rechargement ne pose pas de question : ce qui reste à sauvegarder a été proposé juste avant.
  if(window.OrlyEtatSauvegarde)OrlyEtatSauvegarde.sansQuestion();
  const effacer=()=>{
    // La révision part en dernier (entreesAEffacer). Deux passes : une préférence réécrite pendant la première part à la seconde.
    for(let passe=0;passe<2;passe++){
      const cles=[];try{for(let i=0;i<localStorage.length;i++)cles.push(localStorage.key(i));}catch(e){/* stockage indisponible */}
      for(const k of OrlyFichiers.entreesAEffacer(cles))try{localStorage.removeItem(k);}catch(e){/* déjà partie */}
    }
    location.reload();
  };
  effacer();
}
/* « Réglages » (évolution 23 e, reglages-page.js) : une liste de sections à gauche, la section choisie à droite. Les
 * panneaux restent ceux d'avant ; le module pose la liste à côté d'eux. */
/* Les pages qui ne sont pas dessinées d'un bloc reçoivent leur zone une fois, au démarrage (évolution 23 g). */
function initZonesDesPages(){
  // « Période » : son tableau et le calage sur le réel, dans une zone.
  zonePage('journee-periode');
  // « Détails › Vols » : toute la page dans une zone, qui défile (retouche 45b.1 b) — les comptes, les compteurs, la
  // recherche et la liste des vols d'abord, la carte du handling ensuite (son plan des chauffeurs peut être long). Plus de
  // zone propre à la liste, qui tombait à 0 px quand le handling, au-dessus, prenait toute la hauteur.
  const vols=document.getElementById('view-vols'),comptes=document.getElementById('vols-comptes');
  if(vols&&comptes&&!document.getElementById('vols-zone')){
    const zone=document.createElement('div');zone.id='vols-zone';zone.className='page-zone';zone.dataset.sous='v-departs';
    const dedans=[...vols.children].filter(c=>(c.dataset.sous||'').split(' ').includes('v-departs'));
    comptes.before(zone);for(const c of dedans)zone.appendChild(c);
  }
}
function initReglagesPage(){
  const hote=document.getElementById('view-reglages');
  if(!window.OrlyReglagesPage||!hote||!hote.querySelector('#rg-modele'))return;
  Sim.reglagesPage=new OrlyReglagesPage.PageReglages({hote:()=>hote,stockage:()=>window.localStorage});
}
function initFichiers(){
  const hote=document.getElementById('fi-classeurs');
  if(hote&&window.OrlyFichiers)OrlyFichiers.poser(hote,document,OrlyFichiers.CLASSEURS,gestesFichiers());
  // PROMPT 45c (g) : deux vues, « Sauvegarde » et « Classeurs Excel ». La vue choisie vaut pour la visite : quitter la page
  // ramène la sauvegarde.
  const donnees=document.getElementById('panel-donnees');
  if(donnees&&window.OrlyFichiers&&OrlyFichiers.poserVues){
    OrlyFichiers.poserVues(donnees,document);
    if(typeof MutationObserver==='function')new MutationObserver(r=>{
      if(r.some(x=>x.oldValue==='u-sauvegarde')&&document.body.dataset.sous!=='u-sauvegarde')OrlyFichiers.montrerVue(donnees,'sauvegarde');
    }).observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-sous']});
  }
  // Les boutons d'import et d'export ont quitté la tête des pages (évolution 22 e) : chacune garde un lien vers « Fichiers ».
  const liens=document.querySelector('#so-outils [data-vue-outils=flux], #view-flux .fc-actions');
  if(liens&&!liens.querySelector('.vers-fichiers'))liens.insertAdjacentHTML('beforeend','<button type="button" class="lien-discret vers-fichiers" data-page="u-sauvegarde" data-lieu="classeurs">Importer ou exporter : Fichiers →</button>');
  majFichiers();
  const remise=document.querySelector('#rg-bareme-panneau .rg-reset-ligne'),ailleurs=document.querySelector('#rg-modele .rg-ailleurs');
  if(remise&&ailleurs){remise.dataset.sous='rg-simulation';ailleurs.before(remise);}
  // Correction 23 (g) : le tableau de tous les temps par vol revient. Son panneau (reglages.js, commun avec la version 2,
  // non modifié) est gardé hors de la page ; « Commandes » le pose dans sa vue « Récap des temps » (évolution 28 e). L'import
  // et l'export du classeur restent dans « Fichiers » : le panneau ne les porte plus, ni la phrase d'aide qui en parlait.
  const tous=document.getElementById('rg-recap-panneau');
  if(tous){
    tous.remove();tous.removeAttribute('data-sous');
    for(const e of tous.querySelectorAll('#rg-recap-export,#rg-recap-import-btn,#rg-recap-import'))e.remove();
    const aide=[...tous.querySelectorAll('.aide-corps > p')].pop();if(aide&&/Importer/.test(aide.textContent))aide.remove();
    Sim.tousLesTemps=tous;
  }
  for(const sel of ['#rg-bareme-panneau','#rg-modele > .titre-aide[data-sous="rg-minutes"]','#rc-classeur']){
    const e=document.querySelector(sel);if(e)e.remove();
  }
}
function initDemarrage(){
  // Les pictogrammes posés dans la page : un par indicateur, un par panneau.
  if(window.OrlyIcones)document.querySelectorAll('[data-ico]').forEach(e=>{if(!e.firstChild)e.innerHTML=OrlyIcones.ico(e.dataset.ico);});
  if(!window.OrlyDemarrage)return;
  Sim.demarrage=new OrlyDemarrage.Accueil({
    accueil:()=>document.getElementById('view-accueil'),
    etat:etatDemarrage,
    // En lecture seule (évolution 22 f), le bloc « Régler » se replie aussi sur l'accueil.
    ferme:pageFermee,motFerme:window.OrlyLectureSeule?OrlyLectureSeule.MOT:undefined
  });
  // L'application s'ouvre sur la Synthèse quand une journée se calcule (évolution 22 a) ; sinon sur l'accueil :
  // l'état de chaque espace, et ce qu'il y a à faire.
  showView('accueil');
  // Ce n'est pas un choix : la dernière page ouverte de chaque espace reste celle qu'on avait choisie.
  if(journeeCalculee()&&Sim.onglets)Sim.onglets.choisir('j-chiffres',null,true);
}
/** Une journée se calcule : le calcul va au bout, et au moins une commande est préparée (comme « Calcul à jour »). */
function journeeCalculee(){
  const r=Sim.ateliers&&Sim.ateliers.resultat;
  return !!r&&r.ok!==false&&(r.lots||[]).length>0;
}
/* Le menu : ouvrir une page, une partie, ou revenir à l'accueil. Pendant
 * l'édition du plan, on ne s'en va pas : il faut d'abord la terminer. */
function allerPage(id,lieu){
  if(editMode)return;
  if(Sim.onglets)Sim.onglets.choisir(id,undefined,false,lieu);
}
function allerPartie(p){
  if(editMode)return;
  if(p==='accueil'){showView('accueil');return;}
  if(Sim.onglets)Sim.onglets.ouvrir(p);
}
/* Où l'on est (refonte du 08/10) : le fil d'Ariane de la barre du haut — le
 * groupe du menu (« Lire », « Régler », évolution 46 e), qui mène à sa première
 * page, puis le nom de la page — et, sous lui, une phrase qui dit ce qu'on voit.
 * Sur l'accueil, le titre suffit. */
function afficherTitre(){
  const O=window.OrlyOnglets, accueil=activeView==='accueil', id=document.body.dataset.sous;
  const pg=!accueil&&O&&id?O.page(id):null, partie=partieAffichee(pg), groupe=groupeDuMenu(partie);
  // Une page d'un groupe (« Détails », évolution 15 c) : le groupe en titre ; ses onglets internes disent laquelle.
  // « En direct », ouverte à plat par son nom (évolution 23 a) : le titre le dit.
  const aPlat=!!pg&&pg.id==='j-plan'&&document.body.dataset.direct==='plat'&&O.PAR_NOM&&O.PAR_NOM['j-plan:plat'];
  const titre=aPlat?aPlat.nom:pg&&pg.groupe&&O.GROUPES?O.GROUPES[pg.groupe].nom:pg?pg.nom:'';
  document.getElementById('view-title').textContent=accueil?'Accueil':titre;
  // Au-dessus de la page (15/10) : le groupe du menu en surtitre, comme le fil, le nom de la page en grand.
  const surtitre=document.getElementById('tete-partie'),grand=document.getElementById('tete-titre');
  if(surtitre)surtitre.textContent=groupe?groupe.nom:'';
  if(grand)grand.textContent=titre;
  const lien=document.getElementById('ariane-partie'),sep=document.querySelector('#ariane .ariane-sep');
  const premiere=groupe?groupe.premiere:null;
  if(lien){
    // Il ne répète pas un mot (correction 24 f) : « Fichiers », pas « Fichiers › Fichiers ».
    const redit=!!premiere&&!accueil&&groupe.nom===titre;
    lien.hidden=!premiere||redit;if(sep)sep.hidden=!premiere||redit;
    if(premiere){lien.textContent=groupe.nom;lien.dataset.page=premiere.id;lien.title='Aller à la première page de '+groupe.nom+' : '+premiere.nom;}
  }
  // « Période » (évolution 39 b) : sa phrase dit la période — « Mars 2031 : 31 journées de vols, du 01/03 au 31/03. »
  const phrase=pg&&pg.id==='j-periode'&&Sim.periode?Sim.periode.phrase():null;
  const intro=document.getElementById('view-intro');if(intro)intro.textContent=pg&&!pg.sansIntro?phrase||pg.intro:'';
  // « Fichiers », en bas du menu : son bouton dit qu'on y est. L'accueil, c'est son entrée en tête du menu qui le dit
  // (évolution 26 f, onglets.js) : la marque y mène toujours, sans le dire une seconde fois.
  const sv=document.getElementById('btn-sauvegarde');
  if(sv){const ici=!!partie&&partie.id==='fichier';sv.classList.toggle('actif',ici);if(ici)sv.setAttribute('aria-current','page');else sv.removeAttribute('aria-current');}
  majAnnuler();
}

/* ==========================================================================
 *  ANNULER / RÉTABLIR — un seul bouton, dans la barre du haut (08/10)
 *  Chaque partie garde son historique : les cases, chemins et équipes ; le
 *  barème ; les heures de travail (barème et cases mêlés) ; les liens ; le
 *  plan en édition. Le bouton du haut actionne celui de la page ouverte — les
 *  boutons de chaque zone restent dans la page, cachés — et suit son état.
 *  Ctrl Z (⌘ Z) annule, Ctrl Maj Z ou Ctrl Y rétablit, hors d'un champ de
 *  saisie : un champ garde sa propre annulation, lettre à lettre.
 * ==========================================================================*/
const HISTOIRES=[
  [['mu-flux','v-planche'],'at-undo','at-redo'],
  [['rg-simulation'],'rg-undo','rg-redo'],
  [['u-liens'],'fc-undo','fc-redo']
];
/* Dans « Services et équipes », on règle les équipes (une histoire) et les temps par vol (une autre) : depuis l'évolution
 * 22 (b), ceux-ci ne se règlent plus que là. « Annuler » y défait le dernier geste, quelle que soit son histoire ;
 * « Rétablir », le dernier annulé. On retient donc l'ordre des gestes des historiques, recalé à chaque changement sur
 * la longueur de leurs piles (un geste de plus s'ajoute au bout, un geste de moins retire le dernier de son histoire).
 * « Commandes » et « Contrôles » (retouche 40.1 d) : les gestes sur les compagnies touchent aussi les couleurs et les
 * règles d'import ; ces deux pages défont et refont les quatre historiques.
 * « Réglages » (évolution 37, PROMPT 45e) : tout réglage s'y défait. Ses sections règlent le barème (les règles de poste),
 * les cases (le matériel, qui aide qui, les repas spéciaux), et deux choses qui n'avaient pas d'historique : les horaires
 * des vols et les seuils d'alerte. Les leurs sont des piles de reglages-defaire.js (`pileHoraires`, `pileSeuils`). */
let pileHoraires=null,pileSeuils=null;
const PILES={
  ri:{pile:()=>({faits:histoireRegles.avant,refaits:histoireRegles.apres}),etat:()=>String(reglesImportBrutes()),entree:e=>String(e.brut),
    jouer:r=>(r?refaireReglesImport:defaireReglesImport)()},
  rg:{pile:()=>(Sim.reglages?{faits:Sim.reglages.undo,refaits:Sim.reglages.redo}:null),etat:()=>JSON.stringify(Sim.reglages.etat),entree:e=>JSON.stringify(e),
    jouer:r=>Sim.reglages.histoire(r)},
  co:{pile:()=>(window.OrlyPastilles&&OrlyPastilles.pile?OrlyPastilles.pile():null),etat:()=>JSON.stringify(OrlyPastilles.choix()),entree:e=>JSON.stringify(e.choix),
    jouer:r=>{(r?OrlyPastilles.refaire:OrlyPastilles.defaire)();if(window.OrlyNotif)OrlyNotif.bouger();}},
  at:{pile:()=>(Sim.ateliers?{faits:Sim.ateliers.undo,refaits:Sim.ateliers.redo}:null),etat:()=>JSON.stringify(Sim.ateliers.state),entree:e=>JSON.stringify(e),
    jouer:r=>Sim.ateliers.histoire(r)},
  // Les vols (évolution 30 a) : un import, « Retirer les vols ». Un pas se reconnaît à son entrée.
  vo:{pile:()=>({faits:histoireVols.avant,refaits:histoireVols.apres}),etat:()=>jetonDesVols(pasCourant()),entree:pas=>jetonDesVols(pas),jouer:r=>rejouerVols(r)},
  // La page « Calage » (évolution 32, seconde moitié) : un calage gardé, utilisé, renommé, supprimé ; un mois ajouté ou
  // retiré ; un groupe de rôles changé. Un pas se reconnaît à l'état qu'il laisse (calage-page.js).
  ca:{pile:()=>(Sim.calagePage?{faits:Sim.calagePage.histoire.faits,refaits:Sim.calagePage.histoire.refaits}:null),etat:()=>Sim.calagePage.etat(),
    entree:pas=>Sim.calagePage.jeton(pas.apres),jouer:r=>{Sim.calagePage.jouer(r);if(window.OrlyNotif)OrlyNotif.bouger();}},
  // Les horaires des vols et les seuils d'alerte (évolution 37) : une entrée est l'état d'avant un geste, comme ailleurs.
  ho:{pile:()=>(pileHoraires?{faits:pileHoraires.faits,refaits:pileHoraires.refaits}:null),etat:()=>JSON.stringify(lireHoraires()),entree:e=>JSON.stringify(e),
    jouer:r=>pileHoraires.jouer(r)},
  se:{pile:()=>(pileSeuils?{faits:pileSeuils.faits,refaits:pileSeuils.refaits}:null),etat:()=>String(seuilsGardes()),entree:e=>String(e),
    jouer:r=>pileSeuils.jouer(r)},
  // Le plan (évolution 41, PROMPT 45g b) : « Mettre en place le handling » y crée un service, quand l'unité n'en a pas. Ce
  // service est une part de son geste : ↶ et ↷ le jouent avec lui (`unGeste`). Aucune page ne défait le plan seul par ↶ :
  // en édition du plan, l'éditeur a ses propres boutons (`boutonsAnnuler`).
  pl:{pile:()=>(Sim.editor?{faits:Sim.editor.undoStack,refaits:Sim.editor.redoStack}:null),etat:()=>JSON.stringify(Sim.editor.state),
    entree:e=>JSON.stringify(e),jouer:r=>(r?Sim.editor.redo():Sim.editor.undo())}
};
function jetonDesVols(pas){return pas.origine+'|'+(pas.entree?pas.entree.importeLe+'|'+(pas.entree.fichier||''):'');}
/** Le nom qu'un historique donne à notifications.js, et sa clé ici. */
const CLE_DE_L_HISTOIRE={'regles-import':'ri',bareme:'rg',couleurs:'co',cases:'at',vols:'vo',calage:'ca',horaires:'ho',seuils:'se',plan:'pl'};
/** Les historiques que ↶ et ↷ défont et refont, page par page ; ailleurs, les boutons de la zone (`HISTOIRES`). */
const HISTOIRES_DES_PAGES={'mu-services':['rg','at'],'mu-commandes':['ri','rg','co','at'],'mu-pas':['ri','rg','co','at'],
  // « Programme des vols » : les vols, et les règles d'import de son panneau (prompt 45b e).
  'mu-flux':['at'],'v-planche':['at'],'v-programme':['vo','ri'],'u-sauvegarde':['vo'],
  // « Réglages » (évolution 37) : ses quatre historiques ; avant, le barème seul.
  'rg-simulation':['rg','at','ho','se'],
  // Les pages « Détails » (évolution 38, PROMPT 45f b) : l'historique des équipes, comme « Réglages ». Leurs gestes qui
  // écrivent un réglage l'écrivent là : « La remettre au programme » (« Commandes »), la carte du handling (« Vols »).
  // Comme sur « Réglages », ↶ y défait aussi le dernier geste sur les équipes fait ailleurs.
  'at-repas':['at'],'v-departs':['at'],'j-stocks':['at'],'j-details':['at'],
  // « Appliquer au barème » (page « Calage ») touche aussi les temps par vol et les cases : un seul pas.
  'rg-calage':['ca','rg','at']};
const ordreGestes={faits:[],defaits:[]};
const longueurPile=(k,refaire)=>{const p=PILES[k].pile();return p?(refaire?p.refaits:p.faits).length:0;};
const dessusPile=(k,refaire)=>{const p=PILES[k].pile(),l=p?(refaire?p.refaits:p.faits):[];return l[l.length-1];};
function suivreGestes(){
  const caler=(liste,refaire)=>{for(const k of Object.keys(PILES)){
    let ecart=longueurPile(k,refaire)-liste.filter(x=>x===k).length;
    for(;ecart>0;ecart--)liste.push(k);
    for(;ecart<0;ecart++)liste.splice(liste.lastIndexOf(k),1);}};
  caler(ordreGestes.faits,false);
  caler(ordreGestes.defaits,true);
}
/* UN GESTE, UN PAS (retouche 40.1 d). Un geste qui touche plusieurs historiques — ajouter une compagnie « comme une autre » :
 * ses temps par vol, ses couleurs, ses équipes — est un seul pas : ↶ le défait en entier, ↷ le refait en entier. Chaque
 * geste retient ses entrées, historique par historique, dans l'ordre où elles se sont faites ; l'entrée du dessus de chacun,
 * pour savoir qu'il est encore le dernier fait ; et l'état de chacun après sa première entrée, pour savoir, une fois défait
 * (par ↶, ou par le « Annuler » de sa notification), qu'il est le dernier défait. */
const GESTES_GARDES=80;
const gestesComposes=[];let gesteEnCours=null;
/** Fait `fn`, un geste de l'utilisateur ; s'il touche plusieurs historiques (ou plusieurs fois le même), il est retenu. */
function unGeste(fn){
  if(gesteEnCours)return fn();
  const g=gesteEnCours={parts:[],apres:{}};
  try{return fn();}
  finally{
    gesteEnCours=null;
    if(g.parts.length>1||g.parts.some(p=>p[1]>1)){
      g.haut=Object.fromEntries(g.parts.map(([k])=>[k,dessusPile(k,false)]));
      gestesComposes.push(g);if(gestesComposes.length>GESTES_GARDES)gestesComposes.shift();
    }
    majAnnuler();
  }
}
/** Une entrée vient d'entrer dans un historique (`OrlyNotif.marquer`) : l'ordre des gestes, et le geste en cours. */
function entreeFaite(nom){
  const k=CLE_DE_L_HISTOIRE[nom];if(!k)return;
  ordreGestes.faits.push(k);
  if(!gesteEnCours)return;
  const p=gesteEnCours.parts.find(x=>x[0]===k);
  if(p)p[1]++;else{gesteEnCours.parts.push([k,1]);gesteEnCours.apres[k]=PILES[k].etat();}
}
const gesteFait=g=>!!g.haut&&g.parts.every(([k,n])=>longueurPile(k,false)>=n&&dessusPile(k,false)===g.haut[k]);
// L'effectif calculé, que la page reporte dans les équipes après le calcul sans entrée d'historique, ne fait pas oublier
// un geste défait (évolution 27 d, où le modèle proposé peut avoir des équipes à effectif calculé). Défait par ↶
// (`jouerPas`), un geste retient le dessus de chaque pile « à refaire » (`g.bas`) ; défait par le « Annuler » de sa
// notification, l'état d'après sa première entrée, les équipes lues sans ce que le calcul y écrit (etat-sauvegarde.js).
const memeEtat=(k,a,b)=>a===b||(k==='at'&&!!window.OrlyEtatSauvegarde&&!OrlyEtatSauvegarde.compte('ory-ateliers-v1',a,b));
const gesteDefait=g=>!gesteFait(g)&&g.parts.every(([k,n])=>longueurPile(k,true)>=n
  &&(g.bas?dessusPile(k,true)===g.bas[k]:memeEtat(k,PILES[k].entree(dessusPile(k,true)),g.apres[k])));
/** Le pas que ↶ (ou ↷, `refaire`) ferait ici : un geste entier, ou la dernière entrée de l'un des historiques `cles`. */
function pasDuHaut(cles,refaire){
  suivreGestes();
  const liste=(refaire?ordreGestes.defaits:ordreGestes.faits).filter(k=>cles.includes(k)),k=liste[liste.length-1];
  if(!k||!longueurPile(k,refaire))return null;
  for(let i=gestesComposes.length-1;i>=0;i--){
    const g=gestesComposes[i];
    if(g.parts.some(p=>p[0]===k)&&(refaire?gesteDefait(g):gesteFait(g)))return {geste:g};
  }
  return {cle:k};
}
function jouerPas(p,refaire){
  if(p.cle){PILES[p.cle].jouer(refaire);return;}
  const g=p.geste;
  for(const [k,n] of refaire?g.parts:[...g.parts].reverse())for(let i=0;i<n;i++)PILES[k].jouer(refaire);
  g.haut=refaire?Object.fromEntries(g.parts.map(([k])=>[k,dessusPile(k,false)])):null;
  g.bas=refaire?null:Object.fromEntries(g.parts.map(([k])=>[k,dessusPile(k,true)]));
}
/** Les boutons Annuler et Rétablir de la zone que la page ouverte modifie, les historiques qu'elle défait (`{cles}`), ou rien. */
function boutonsAnnuler(){
  if(editMode)return ['pe-undo','pe-redo'];
  // En lecture seule (évolution 22 f), rien ne se défait ni ne se refait : ce serait changer un réglage.
  if(lectureSeule)return null;
  if(activeView==='accueil')return null;
  // « Disposer les zones » (évolution 20 b) règle la disposition, gardée avec les équipes : tant que son panneau est
  // ouvert, dans « En direct », le bouton du haut annule et rétablit ses gestes — et eux seuls (`gesteDeDisposition`).
  if(document.body.classList.contains('direct-dispose'))return ['at-undo','at-redo'];
  const cles=HISTOIRES_DES_PAGES[document.body.dataset.sous];
  if(cles)return {cles};
  const h=HISTOIRES.find(([pages])=>pages.includes(document.body.dataset.sous));
  return h?[h[1],h[2]]:null;
}
/** Dans « Disposer les zones » : le dernier geste à annuler (ou à rétablir) n'a-t-il changé que la disposition ? Hors du
 *  panneau, la question ne se pose pas. Un changement d'équipes fait avant d'ouvrir le panneau ne s'y défait pas. */
function gesteDeDisposition(refaire){
  if(!document.body.classList.contains('direct-dispose'))return true;
  const cles=Sim.ateliers&&Sim.ateliers.clesDuDernierGeste(refaire);
  return !!cles&&cles.length===1&&cles[0]==='disposition';
}
function majAnnuler(){
  const ids=boutonsAnnuler();
  [['btn-annuler','Annuler (Ctrl Z)','Rien à annuler sur cette page'],['btn-retablir','Rétablir (Ctrl Maj Z)','Rien à rétablir sur cette page']].forEach(([id,titre,rien],k)=>{
    const b=document.getElementById(id);if(!b)return;
    const c=ids&&!ids.cles&&document.getElementById(ids[k]),t=ids?titre:rien;
    const off=ids&&ids.cles?!pasDuHaut(ids.cles,k===1):!c||c.disabled||!gesteDeDisposition(k===1);
    // Seulement ce qui change : le bouton du haut observe les « disabled » de la page, et lui-même en est un.
    if(b.disabled!==off)b.disabled=off;
    if(b.title!==t)b.title=t;
  });
}
function annulerOuRetablir(refaire){
  const ids=boutonsAnnuler();
  if(ids&&ids.cles){const p=pasDuHaut(ids.cles,refaire);if(p){jouerPas(p,refaire);suivreGestes();}majAnnuler();return;}
  const c=ids&&document.getElementById(ids[refaire?1:0]);
  if(c&&!c.disabled&&gesteDeDisposition(refaire))c.click();
  majAnnuler();
}
/** Un champ où l'on tape du texte : Ctrl Z y reste celui du navigateur. */
const saisieTexte=el=>!!(el&&el.closest)&&(el.isContentEditable||el.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=color])'));
function initAnnuler(){
  const un=document.getElementById('btn-annuler'),re=document.getElementById('btn-retablir');
  if(!un||!re)return;
  un.addEventListener('click',()=>annulerOuRetablir(false));
  re.addEventListener('click',()=>annulerOuRetablir(true));
  // Un historique qui se vide ou se remplit change le bouton de sa zone : celui du haut suit.
  let prevu=0;
  new MutationObserver(()=>{if(!prevu)prevu=requestAnimationFrame(()=>{prevu=0;majAnnuler();});})
    .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled']});
  document.addEventListener('keydown',e=>{
    // Pendant l'édition du plan, l'éditeur a ses propres raccourcis.
    if(!(e.ctrlKey||e.metaKey)||e.altKey||editMode)return;
    const k=e.key.toLowerCase();if((k!=='z'&&k!=='y')||saisieTexte(e.target))return;
    e.preventDefault();
    annulerOuRetablir(k==='y'||e.shiftKey);
  });
  majAnnuler();
}
/* ==========================================================================
 *  LA PALETTE, LES RACCOURCIS, L'ÉTAT DU CALCUL (refonte du 08/10, étape 10)
 *  La palette (palette.js, Ctrl K) propose ce que le site connaît à
 *  l'instant : les gestes, les pages, les services, les équipes, les
 *  commandes. La barre du haut dit que le calcul est à jour — il se refait à
 *  chaque changement — et son point bat une fois quand il vient de suivre.
 * ==========================================================================*/
/** Une équipe : la fiche de son service, l'équipe à l'écran, marquée un instant. */
function ouvrirEquipe(a){
  if(!Sim.unite)return;
  // « Services et équipes » (évolution 22 b) : la fiche de l'équipe s'ouvre, à la place de celle de son service.
  if(Sim.unite.ouvrirEquipe){
    Sim.unite.ouvrirEquipe(a.id);
    const f=document.querySelector('#mu-services .se-equipe [data-at="'+CSS.escape(a.id)+'"]');
    if(f){f.tabIndex=-1;f.focus({preventScroll:true});f.classList.add('pal-trouvee');setTimeout(()=>f.classList.remove('pal-trouvee'),1600);}
    return;
  }
  Sim.unite.ouvrir(a.service);
  const art=document.querySelector('#mu-services .mu-equipe[data-at="'+CSS.escape(a.id)+'"]');
  if(!art)return;
  for(let d=art.closest('details');d;d=d.parentElement&&d.parentElement.closest('details'))d.open=true;
  art.scrollIntoView({block:'center'});
  art.tabIndex=-1;art.focus({preventScroll:true});
  art.classList.add('pal-trouvee');setTimeout(()=>art.classList.remove('pal-trouvee'),1600);
}
/** Ce que la palette propose maintenant. */
function elementsPalette(){
  const O=window.OrlyOnglets,out=[];
  // Après un saut de page, le focus va à la page : au clavier, on reprend en haut de ce qu'on voit.
  const ici=()=>{const w=document.getElementById(activeView==='accueil'?'view-accueil':'workspace');if(w)w.focus({preventScroll:true});};
  const vers=id=>{allerPage(id);ici();};
  const geste=(nom,faire,o)=>out.push({groupe:'Gestes',nom,faire,...o});
  geste('Rejouer la journée',()=>{vers('j-plan');if(Sim.vue)Sim.vue.lancer();},{ico:'lecture',indice:'En direct',mots:'lire lecture lancer plan rejoué'});
  const un=document.getElementById('btn-annuler'),re=document.getElementById('btn-retablir');
  if(un&&!un.disabled)geste('Annuler',()=>annulerOuRetablir(false),{ico:'annuler',indice:OrlyPalette.MOD+' Z'});
  if(re&&!re.disabled)geste('Rétablir',()=>annulerOuRetablir(true),{ico:'retablir',indice:OrlyPalette.MOD+' Maj Z'});
  // (Évolution 22 d : « Problèmes » n'est plus un panneau ; son nom mène à « Contrôles », avec les pages d'avant.)
  const sombre=document.documentElement.dataset.theme==='sombre';
  geste(sombre?'Thème clair':'Thème sombre',()=>{const b=document.getElementById('btn-theme');if(b)b.click();},{ico:sombre?'soleil':'lune',mots:'theme couleurs affichage'});
  geste('Exporter les résultats',()=>allerPage('u-sauvegarde','classeurs'),{ico:'telecharger',indice:'Fichiers',mots:'json fichier excel période'});
  geste('Raccourcis clavier',()=>OrlyPalette.raccourcis(),{ico:'clavier',indice:'?',mots:'touches aide'});
  out.push({groupe:'Pages',nom:'Accueil',ico:'maison',mots:'guide commencer démarrer',faire:()=>{allerPartie('accueil');ici();}});
  // Une page d'un groupe se dit avec lui (« Détails › Commandes ») ; son ancien nom se cherche toujours (évolution 15 c).
  // Le nom court de son entrée au menu (« Retours ») et le nom de sa partie d'avant (« Résultats ») se cherchent aussi (évolution 22 a).
  // À côté, le groupe du menu (« Lire », « Régler », évolution 46 e) ; le nom de sa partie (« L'unité ») se cherche encore.
  if(O)for(const p of O.PARTIES)for(const pg of O.pagesDe(p.id))if(pg)out.push({groupe:'Pages',nom:(pg.groupe&&O.GROUPES?O.GROUPES[pg.groupe].nom+' › ':'')+pg.nom,
    indice:pageFermee(pg.id)?OrlyLectureSeule.MOT:groupeDuMenu(partieAffichee(pg)||p).nom,ico:pg.ico,mots:[pg.court,pg.ancien,p.ancien,p.nom].filter(Boolean).join(' '),faire:()=>vers(pg.id)});
  // Une page qu'une autre a reprise (évolution 22 b) se cherche toujours par son nom, et par celui d'encore avant : elle
  // mène à la page qui l'a reprise, au bon endroit dedans.
  if(O&&O.ANCIENNES)for(const [id,a] of Object.entries(O.ANCIENNES)){const pg=O.page(a.vers);if(!pg)continue;
    out.push({groupe:'Pages',nom:a.nom,indice:pageFermee(id)?OrlyLectureSeule.MOT:'dans '+pg.nom,ico:pg.ico,mots:[a.ancien,'ancienne page'].filter(Boolean).join(' '),faire:()=>vers(id)});}
  // Une vue qui ne s'ouvre que par son nom (évolution 23 a) : « En direct, à plat », le plan dessiné de l'unité.
  if(O&&O.PAR_NOM)for(const [id,a] of Object.entries(O.PAR_NOM)){const pg=O.page(a.vers);if(!pg)continue;
    out.push({groupe:'Pages',nom:a.nom,indice:'dans '+pg.nom,ico:'grille',mots:a.ancien||'',faire:()=>vers(id)});}
  const svcs=servicesDisponibles(),noms=Object.fromEntries(svcs.map(s=>[s.id,s.nom]));
  for(const s of svcs)out.push({groupe:'Services',nom:s.nom,indice:'Service',ico:'service',faire:()=>{if(Sim.unite)Sim.unite.ouvrir(s.id);ici();}});
  for(const a of ((Sim.ateliers&&Sim.ateliers.state.ateliers)||[]))
    out.push({groupe:'Équipes',nom:a.nom,indice:noms[a.service]||a.service,ico:'equipe',faire:()=>ouvrirEquipe(a)});
  for(const c of ((Sim.ateliers&&Sim.ateliers.classes)||[]))
    out.push({groupe:'Commandes',nom:MoteurProduction.libelleClasse(c.id),indice:c.id,ico:'plateau',
      faire:()=>{if(Sim.unite)Sim.unite.chemin(c.id);ici();}});
  return out;
}
/** L'état du calcul, dans la barre du haut. */
function majCalcul(){
  const b=document.getElementById('calcul-etat');if(!b)return;
  const r=Sim.ateliers&&Sim.ateliers.resultat;
  const etat=!r?'vide':r.ok===false?'arret':(r.lots||[]).length?'ok':'vide';
  if(b.dataset.etat!==etat){
    b.dataset.etat=etat;
    b.querySelector('.calcul-mot').textContent={ok:'Calcul à jour',vide:'Rien à calculer',arret:'Calcul arrêté'}[etat];
    b.title={ok:'La journée se recalcule à chaque changement : voir la synthèse',
      vide:'Aucune équipe ne prépare encore de commande : décrire votre unité',
      arret:'Le calcul s’arrête sur un point bloquant : voir les contrôles'}[etat];
  }
  // Le point bat une fois : le calcul vient de suivre ce qu'on a changé. Le battement repart deux
  // images plus tard, sans forcer de mise en page au milieu du calcul (la latence d'un changement).
  b.classList.remove('bat');
  cancelAnimationFrame(majCalcul.image);
  majCalcul.image=requestAnimationFrame(()=>{majCalcul.image=requestAnimationFrame(()=>b.classList.add('bat'));});
}
function initPalette(){
  if(!window.OrlyPalette)return;
  OrlyPalette.brancher({elements:elementsPalette,groupes:['Gestes','Pages','Services','Équipes','Commandes'],sansTexte:['Gestes','Pages'],
    // Le plan en modification se termine d'abord, comme pour le menu.
    peutOuvrir:()=>!editMode});
  const b=document.getElementById('btn-palette');
  if(b){b.addEventListener('click',()=>OrlyPalette.ouvrir());const k=b.querySelector('kbd');if(k)k.textContent=OrlyPalette.MOD+' K';
    b.title='Aller à une page, un service, une équipe, une commande ('+OrlyPalette.MOD+' K)';}
  const c=document.getElementById('calcul-etat');
  if(c)c.addEventListener('click',()=>{const e=c.dataset.etat;
    allerPage(e==='ok'?'j-chiffres':'mu-pas');});
  // Le plan rejoué : Espace lit la journée, ou la met en pause — hors d'un champ, d'un bouton, d'une fenêtre.
  document.addEventListener('keydown',e=>{
    if(e.code!=='Space'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||editMode||activeView==='accueil'||document.body.dataset.sous!=='j-plan')return;
    const t=e.target;
    if(saisieTexte(t)||(t.closest&&t.closest('button,a[href],summary,select,input,textarea,[role=button],[role=tab],[role=option],[contenteditable=true]'))||document.querySelector('dialog[open]'))return;
    e.preventDefault();
    if(Sim.vue)Sim.vue.basculer();
  });
  majCalcul();
}
function initFlux(){
  Sim.flows=new OrlyFlows.FlowCenter({zones:()=>Sim.editor.state.zones.filter(z=>!z.retire).map(z=>({...z,nom:nomLisible(z.nom)})),legacy:FLUX.concat(FLUX_RETOUR),
    lecture:lectureDuGraphe,
    // Deux étapes faites à la chaîne par une même équipe : le diagramme les montre d'un bloc.
    chaines:()=>Sim.ateliers&&window.OrlyParcours?OrlyParcours.chaines(Sim.ateliers.state,null,null).map(g=>({id:g.id,avant:g.avant,service:g.service,equipes:g.equipes.map(a=>a.nom),commandes:g.commandes.length})):[],
    // Les liens ne servent au calcul que pour une commande sans chemin.
    liensUtiles:()=>sansChemin()>0,
    changed:()=>{if(Sim.flows)redessinerEdges();if(Sim.ateliers)Sim.ateliers.rendre();majDemarrage();},
    // « Voir sur le plan » montrait les liens sur le plan dessiné, donc dans la vue à plat (évolution 16 b). Le bouton
    // n'est plus montré (évolution 23 a, direct.css) : la vue à plat ne s'ouvre que par « Aller à… ».
    showMap:()=>{if(Sim.onglets)Sim.onglets.choisir('j-plan:plat');},notify:toast});
  redessinerEdges();
}

/* Le fond de plan est facultatif : s'il n'est pas présent en local, on le
 * signale et on désactive la case, au lieu d'afficher un cadre vide. */
let planVerifie = false;
function verifierPlan() {
  if (planVerifie) return; planVerifie = true;
  const img = new Image();
  // Évolution 14 (a) : la case ne s'affiche que s'il y a un fond, et s'appelle « Fond de plan ».
  img.onload = function () { const c = document.getElementById('fond-plan'), l = c && c.closest('label'); if (l) l.hidden = false; };
  img.onerror = function () {
    svg.classList.add('sans-fond');
    const c = document.getElementById('fond-plan');
    if (c) {
      c.checked = false; c.disabled = true;
      const l = c.closest('label');
      if (l && l.classList.contains('chk-fond')) { l.hidden = true; l.title = 'Plan confidentiel, absent de ce dépôt public.'; }
      else if (l) {
        l.title = 'Plan confidentiel, absent de ce dépôt public. Placez ses tuiles ' +
                  'dans le dossier ' + DOSSIER_PLAN + '/ en local pour l\'afficher.';
        // La mention prend la place du nom au lieu de l'allonger : le premier mot seul (« Dessin
        // (absent) »), l'en-tête du plan garde sa ligne et le plan sa hauteur (correction 15). Le nom
        // entier reste celui que lit un lecteur d'écran.
        l.childNodes.forEach(t => {
          const nom = t.nodeType === 3 && t.textContent.trim();
          if (nom) { c.setAttribute('aria-label', nom + ' (absent)'); t.textContent = ' ' + nom.split(' ')[0]; }
        });
        const n = l.querySelector('.sans-plan') || document.createElement('span');
        n.className = 'sans-plan'; n.textContent = ' (absent)';
        n.style.color = 'var(--txt3)';
        if (!l.querySelector('.sans-plan')) l.appendChild(n);
      }
    }
  };
  img.src = DOSSIER_PLAN + '/tuile1.png';
}

/* --- Zoom / déplacement --------------------------------------------------- */
let vk = 1, vtx = 0, vty = 0;
let ZOOM_MIN = 0.5;
const ZOOM_MAX = 16;
/* Évolution 14 (a) : le plan entier, c'est ce qui est dessiné — les zones visibles et, s'il est affiché, le fond.
 * « Tout voir » et l'ouverture le font tenir dans la zone visible, à 24 px des bords (plan-rejoue.js).
 * Évolution 16 (b) : toutes les zones dessinées comptent — les services, mais aussi les zones de production, les locaux,
 * les chambres froides, les équipements et les circulations que l'éditeur du plan dessine. Elles n'entraient pas dans le
 * cadrage : placées à l'écart des services (à des coordonnées négatives, à gauche), elles restaient coupées. */
function bornesDuPlan() {
  const zones = Object.keys(zoneEls).filter(id => zoneEls[id].g.style.display !== 'none' && ZONES[id]).map(id => boite(ZONES[id]));
  const dessinees = Sim.editor && Sim.editor.state && Array.isArray(Sim.editor.state.zones) ? Sim.editor.state.zones.filter(z => z && z.visible && z.kind !== 'service').map(boite) : [];
  const c = document.getElementById('fond-plan');
  const fond = c && c.checked && !c.disabled && !svg.classList.contains('sans-fond') ? TILES.map(t => ({ x:t.x, y:t.y, w:t.w, h:t.h })) : [];
  return OrlyPlanRejoue.bornes(zones.concat(dessinees, fond)) || { x:VUE.x, y:VUE.y, w:VUE.w, h:VUE.h };
}
const ecranDuPlan = () => ({ w:svg.clientWidth, h:svg.clientHeight });
/** Pixels d'écran par unité du plan, au zoom courant. */
const pxParUnite = () => vk * OrlyPlanRejoue.echelle(VUE, ecranDuPlan());
/* Le centre de l'écran reste toujours à portée du plan : sans cela on dériverait jusqu'à l'écran vide. */
function brider() {
  const m = 0.35, B = bornesDuPlan();
  const cx = (VUE.x + VUE.w/2 - vtx) / vk, cy = (VUE.y + VUE.h/2 - vty) / vk;
  const bx = Math.min(Math.max(cx, B.x - B.w*m), B.x + B.w*(1+m));
  const by = Math.min(Math.max(cy, B.y - B.h*m), B.y + B.h*(1+m));
  vtx = VUE.x + VUE.w/2 - bx*vk; vty = VUE.y + VUE.h/2 - by*vk;
}
/* Fait tenir la boîte `b` (unités du plan) à 24 px des bords de la zone visible ; un plan caché attend d'être montré.
 * `auto` : un cadrage « Tout voir », que la page refait quand la zone visible change, tant qu'on n'a pas zoomé. */
let cadreAuto = true;
function cadrerBoite(b, auto) {
  const c = OrlyPlanRejoue.cadrage(b, VUE, ecranDuPlan());
  cadreAuto = !!auto;
  if (!c) { appliquerVue(); return; }
  ZOOM_MIN = Math.min(0.5, c.k * 0.8);
  vk = Math.min(ZOOM_MAX, c.k); vtx = c.tx; vty = c.ty;
  appliquerVue();
}
/* Cadre une zone : elle tient à 24 px des bords. On peut toujours s'approcher davantage pour tracer au carreau. */
function cadrerZone(z) { cadrerBoite(boite(z), false); }
function vueEnsemble() { cadrerBoite(bornesDuPlan(), true); }
function appliquerVue() {
  brider();
  Sim._gVue.setAttribute('transform', 'translate(' + vtx + ' ' + vty + ') scale(' + vk + ')');
  svg.classList.toggle('zoomed', vk >= 1.7);
  const z = document.getElementById('zoom-val'); if (z) z.textContent = Math.round(vk*100) + '%';
  ajusterTextesPlan();
  peindrePlanFlux();
  if(Sim.editor)Sim.editor.renderCanvas();
}
/* Un nom plus large que sa zone s'arrête avant le bord, d'un « … » : il ne mord plus sur la zone voisine. `place`, en
 * unités du plan, comme la longueur mesurée. Le nom entier reste dans l'infobulle et pour les lecteurs d'écran.
 * Mesuré seulement quand la place change. */
function tenirNom(e, place) {
  const nom = nomLisible(ZONES[e.g.dataset.id] ? ZONES[e.g.dataset.id].nom : e.titre.textContent);
  const cle = nom + '|' + Math.round(place) + '|' + e.titre.style.fontSize;
  if (e.nomTenu === cle) return;
  e.nomTenu = cle;
  e.titre.textContent = nom;
  if (!(place > 0) || !e.titre.getComputedTextLength || e.g.style.display === 'none') return;
  let n = nom.length;
  while (n > 1 && e.titre.getComputedTextLength() > place) { n--; e.titre.textContent = nom.slice(0, n).trimEnd() + '…'; }
}
/* Les noms des services gardent leur taille à l'écran à tout zoom ; les sous-titres n'apparaissent que lisibles. Leur
 * halo aussi garde son épaisseur (évolution 14 b) : 3 px, pas un aplat qui grossit avec le zoom. */
const HALO_PX = 3;
function ajusterTextesPlan() {
  const px = pxParUnite(); if (!(px > 0)) return;
  const T = OrlyPlanRejoue.tailles(px), halo = HALO_PX / px + 'px';
  for (const id of Object.keys(zoneEls)) {
    const e = zoneEls[id], b = e.b; if (!b) continue;
    e.titre.style.fontSize = T.nom + 'px'; e.titre.style.strokeWidth = halo;
    e.titre.setAttribute('x', b.x + T.retrait); e.titre.setAttribute('y', b.y + T.retrait + T.nom);
    tenirNom(e, b.w - 2 * T.retrait);
    e.sous.forEach((st, i) => {
      st.style.display = T.sousVisibles ? '' : 'none';
      st.style.fontSize = T.sous + 'px'; st.style.strokeWidth = halo;
      st.setAttribute('x', b.x + T.retrait); st.setAttribute('y', b.y + T.retrait + T.nom + (i + 1) * T.sous * 1.3);
    });
    if (e.stock && e.stock.texte) placerStock(e, px);
  }
}
function ptSvg(e) {
  const m = svg.getScreenCTM(); if (!m) return { x:0, y:0 };
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(m.inverse());
}
function zoomer(f, p) {
  cadreAuto = false;
  // Le cadrage du service servait de plafond en vue Ateliers : on ne pouvait
  // pas s'approcher d'un carreau de 50 cm pour le tracer. Même borne partout.
  const nk = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, vk * f));
  if (!p) p = { x:VUE.x + VUE.w/2, y:VUE.y + VUE.h/2 };
  const wx = (p.x - vtx) / vk, wy = (p.y - vty) / vk;
  vk = nk; vtx = p.x - wx*vk; vty = p.y - wy*vk;
  appliquerVue();
}

function initInteractions() {
  // Un cran fixe saute trop sur un pavé tactile, qui envoie beaucoup de petits
  // événements ; le pincement arrive en molette avec ctrlKey. D'où un facteur
  // proportionnel à la distance parcourue plutôt qu'un pas constant.
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomer(Math.exp(-d * (e.ctrlKey ? 0.012 : 0.0035)), ptSvg(e));
  }, { passive:false });

  // Double-clic : cadrer l'atelier visé, ou revenir à l'ensemble ailleurs.
  svg.addEventListener('dblclick', e => {
    if (editMode) return;
    const gz = e.target.closest && e.target.closest('.zone');
    if (gz && ZONES[gz.dataset.id]) { selectionner(gz.dataset.id); cadrerZone(ZONES[gz.dataset.id]); }
    else vueEnsemble();
  });

  // Clavier : le plan est focalisable, il doit se piloter sans souris.
  svg.addEventListener('keydown', e => {
    const pas = 90;
    const gestes = {
      '+':()=>zoomer(1.25), '=':()=>zoomer(1.25), '-':()=>zoomer(1/1.25), '_':()=>zoomer(1/1.25),
      '0':()=>vueEnsemble(),
      ArrowLeft:()=>{cadreAuto = false; vtx += pas; appliquerVue();}, ArrowRight:()=>{cadreAuto = false; vtx -= pas; appliquerVue();},
      ArrowUp:()=>{cadreAuto = false; vty += pas; appliquerVue();},   ArrowDown:()=>{cadreAuto = false; vty -= pas; appliquerVue();}
    };
    const g = gestes[e.key]; if (g) { e.preventDefault(); g(); }
  });

  // Glisser déplace la vue. Toute retouche de géométrie passe par l'éditeur
  // du plan (plan-editor.js), qui a sa propre couche au-dessus des zones.
  let act = null;
  svg.addEventListener('pointerdown', e => {
    const p = ptSvg(e);
    act = { p0:p, cx:e.clientX, cy:e.clientY, tx:vtx, ty:vty }; svg.style.cursor = 'grabbing';
  });
  svg.addEventListener('pointermove', e => {
    if (!act) return;
    if (!act.bouge && Math.hypot(e.clientX - act.cx, e.clientY - act.cy) < 4) return;
    act.bouge = true; cadreAuto = false; svg.setPointerCapture(e.pointerId);
    const p = ptSvg(e);
    vtx = act.tx + (p.x - act.p0.x); vty = act.ty + (p.y - act.p0.y); appliquerVue();
  });
  const fin = () => { act = null; svg.style.cursor = ''; };
  svg.addEventListener('pointerup', fin);
  svg.addEventListener('pointercancel', fin);

  // La zone visible change (l'ouverture de la page, « En ce moment » qui se replie, la fenêtre) : tant qu'on n'a
  // ni zoomé ni déplacé, le plan entier y tient encore ; sinon, seuls les textes se remettent à leur taille.
  if (window.ResizeObserver) new ResizeObserver(() => { if (cadreAuto) vueEnsemble(); else ajusterTextesPlan(); }).observe(svg);
  vueEnsemble();
}

let selection = null;
function selectionner(id) {
  selection = (!editMode && activeView!=='ateliers' && selection === id) ? null : id;
  Object.keys(zoneEls).forEach(k => zoneEls[k].g.classList.toggle('selection', k === selection));
  Object.keys(zoneEls).forEach(k => zoneEls[k].g.setAttribute('aria-pressed',String(k===selection)));
  document.getElementById('zone-picker').value = selection || '';
  if(Sim.editor)Sim.editor.showService(selection);
  document.querySelectorAll('#stats-ateliers button').forEach(b=>{const active=b.dataset.station===selection;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  majGoulotInfo();
  rendreDirect();
}

/* ==========================================================================
 *  7 bis. MODE ÉDITION DES ZONES
 *  L'édition elle-même est dans plan-editor.js, qui enregistre le plan
 *  (`orly-plan-v3`). Il ne reste ici que la relecture des positions
 *  enregistrées par les toutes premières versions (`orly-zones`).
 * ==========================================================================*/
function chargerZones() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem('orly-zones') || 'null'); } catch (e) { return; }
  if (o) {try{appliquerGeom(o, true);}catch(e){toast('Zones enregistrées invalides : positions par défaut chargées');}}
}
function appliquerGeom(o, silencieux) {
  if(!o || typeof o!=='object' || Array.isArray(o))throw new Error('Objet de zones attendu.');
  const ids=Object.keys(o).filter(id=>Object.hasOwn(ZONES,id));
  if(!ids.length)throw new Error('Aucune zone reconnue.');
  // Validate every entry before changing any geometry.
  ids.forEach(id=>{
    const v=o[id];
    if(!v || !['x','y','w','h'].every(k=>typeof v[k]==='number' && Number.isFinite(v[k])) || v.w<=0 || v.h<=0)throw new Error('Géométrie invalide : '+id);
    if(v.pts!==undefined && (!Array.isArray(v.pts) || v.pts.length<3 || !v.pts.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(n=>typeof n==='number'&&Number.isFinite(n)))))throw new Error('Polygone invalide : '+id);
    if(v.pts){const xs=v.pts.map(p=>p[0]),ys=v.pts.map(p=>p[1]);if(Math.max(...xs)<=Math.min(...xs)||Math.max(...ys)<=Math.min(...ys))throw new Error('Polygone sans surface : '+id);}
  });
  ids.forEach(id=>{
    const z=ZONES[id],v=o[id];['x','y','w','h'].forEach(k=>z[k]=v[k]);
    if(v.pts){z.pts=v.pts.map(pt=>pt.slice());syncBoite(z);}else delete z.pts;
    if(typeof v.approx==='boolean')z.approx=v.approx;
  });
  if(zoneEls[Object.keys(ZONES)[0]]){Object.keys(ZONES).forEach(positionnerZone);redessinerEdges();}
  if(!silencieux)toast(ids.length+' zones appliquées');
  return ids.length;
}

/* Le plan de l'unité a sa page (refonte, étape 5) : l'édition s'y ouvre, d'où
 * qu'on vienne (« Modifier le plan », la fiche d'un service, le menu), et
 * « Terminer » ramène à la page d'où l'on venait. */
function basculerEdition() {
  // En lecture seule (évolution 22 f), le plan ne se modifie pas.
  if(!editMode&&lectureSeule){direVerrou('u-plan');return;}
  editMode=!editMode;
  if(editMode){pause();showView('plan');if(Sim.onglets&&document.body.dataset.sous!=='u-plan')Sim.onglets.choisir('u-plan');}
  svg.classList.toggle('edition',editMode);
  document.body.classList.toggle('editing',editMode);
  // Le panneau de droite devient l'inspecteur de la zone choisie.
  const panneau=document.getElementById('en-ce-moment');if(panneau)panneau.setAttribute('aria-label',editMode?'La zone choisie':'En ce moment');
  // Le bouton de lecture appartient à la vue ; l'édition le masque déjà.
  Sim.editor.setActive(editMode);updateRunState();
  if(!editMode&&Sim.onglets)Sim.onglets.choisir(Sim.pageAvantPlan||'j-plan');
}

/* Les stockages vides non rattachés du plan (évolution 19 c, plan-menage.js) : aucun calcul ne les lit. Le panneau ne les
 * liste plus — ils quittent l'état de l'éditeur dès la lecture, sans rien écrire ; la prochaine sauvegarde part sans eux. */
const CLE_PLAN='orly-plan-v3';
function retirerStockagesVides(){
  const ed=Sim.editor;if(!ed||!ed.state||!window.OrlyPlanMenage)return 0;
  const r=OrlyPlanMenage.sansStockagesVides(ed.state);
  if(r.retires){ed.state=r.plan;if(ed.renderStoragePanels)ed.renderStoragePanels();}
  return r.retires;
}
function initEdition() {
  Sim.editor=new window.OrlyPlan.PlanEditor({
    svg,viewport:Sim._gVue,zones:ZONES,storages:STORAGES,notify:toast,
    update(id,visible){
      positionnerZone(id);
      const e=zoneEls[id];if(!e)return;
      e.titre.textContent=nomLisible(ZONES[id].nom);e.g.setAttribute('aria-label',nomLisible(ZONES[id].nom));e.nomTenu=null;
      e.g.style.display=visible?'':'none';
      // Couleur choisie dans l'éditeur : elle tient le fond, l'état de
      // paramétrage passe dans le contour. Rien de choisi, rien ne change.
      const c=ZONES[id].couleur;
      e.g.classList.toggle('couleur-perso',!!c);
      if(c)e.g.style.setProperty('--zone-perso',c);else e.g.style.removeProperty('--zone-perso');
    },
    refresh(){retirerStockagesVides();ajusterTextesPlan();suivreNomsServices();if(Sim.flows)Sim.flows.refresh();redessinerEdges();majPicker();if(Sim.ateliers)Sim.ateliers.rendre();
      if(Sim.reglages)Sim.reglages.rendre();majDemarrage();},
    pick(id){selectionner(id);},
    // Une zone de production supprimée ne laisse pas d'équipes orphelines : on
    // prévient, puis ses équipes et ses étapes de chemin passent dans son parent.
    avantSuppression(z,mode){
      const n=((Sim.ateliers&&Sim.ateliers.state.ateliers)||[]).filter(a=>a.service===z.id).length;
      const pere=z.kind==='annexe'&&ZONES[z.parent]&&!estRetire(z.parent)?z.parent:null;
      const dansChemins=((Sim.ateliers&&Sim.ateliers.state.parcours)||[]).some(p=>MoteurProduction.servicesDuParcours(p).includes(z.id));
      // Rien ne dépend de lui : il part, et la notification porte « Annuler ».
      // Sinon, une question (une promesse) : la suppression touche aussi les équipes.
      if(!n&&!dansChemins)return true;
      const nomPere=pere?nomLisible(ZONES[pere].nom):'';
      return OrlyNotif.demander('Il porte '+(n?n+(n>1?' équipes':' équipe')+(dansChemins?' et des étapes de chemins':''):'des étapes de chemins')+' : '
        +(pere?'elles passeront dans « '+nomPere+' ».':'elles seront retirées.'),
        {titre:(mode==='retirer'?'Retirer « '+nomLisible(z.nom)+' » de l’unité ?':'Supprimer « '+nomLisible(z.nom)+' » ?'),
         oui:mode==='retirer'?'Retirer de l’unité':'Supprimer',danger:true});
    },
    apresSuppression(z){reaffecterService(z.id,z.kind==='annexe'&&ZONES[z.parent]&&!estRetire(z.parent)?z.parent:null,z.nom);},
    getView(){return {vk,vtx,vty};},
    pan(v,dx,dy){const m=svg.getScreenCTM();vtx=v.vtx+dx/m.a;vty=v.vty+dy/m.d;vk=v.vk;appliquerVue();},
    focus(b){vk=Math.min(8,Math.max(.5,Math.min(VUE.w/(b.w+150),VUE.h/(b.h+150))*.8));vtx=VUE.x+VUE.w/2-(b.x+b.w/2)*vk;vty=VUE.y+VUE.h/2-(b.y+b.h/2)*vk;appliquerVue();}
  });
  document.getElementById('btn-edit').addEventListener('click',basculerEdition);
  retirerStockagesVides();   // le plan enregistré peut porter d'anciens stockages vides, à rattacher : le panneau ne les liste plus
  majPicker();   // le plan enregistré peut contenir des annexes
}

function majPlan() {
  if (Sim.vue) Sim.vue.rendre(); else majEtatPlan();
}

/* ==========================================================================
 *  ÉTAT DE PARAMÉTRAGE — ce que le plan dit AVANT de relire
 *  Deux langages de couleur, jamais affichés en même temps : la progression
 *  de la saisie tant qu'on n'a pas commencé à relire, l'activité ensuite.
 * ==========================================================================*/
const ETATS_PARAM = {
  vide:    { lib:'Aucune équipe',  aide:'Personne ne travaille dans ce service : il ne préparera rien.' },
  partiel: { lib:'Équipe sans travail',    aide:'Une équipe existe, mais aucune commande ne lui est confiée.' },
  pret:    { lib:'Équipe au travail',  aide:'Une équipe y prépare au moins une commande.' }
};

/* Les zones de production : des services à part entière. « Masquer » une zone
 * ne vaut que pour le dessin du plan — elle reste un service partout ailleurs,
 * sinon ses équipes tourneraient sans qu'aucune liste ne les montre. */
function annexes() {
  const e = Sim.editor; if (!e) return [];
  return e.state.zones.filter(z => z.kind === 'annexe');
}
/* La liste des services suit le plan : les annexes y figurent sous leur parent. */
function majPicker() {
  const picker = document.getElementById('zone-picker'); if (!picker) return;
  const garde = picker.value;
  picker.innerHTML = '<option value="">Vue d\u2019ensemble</option>';
  const ajoute = (id, nom, decale) => {
    const o = document.createElement('option');
    o.value = id; o.textContent = (decale ? '\u2514 ' : '') + nom; picker.appendChild(o);
  };
  servicesDuPlan().forEach(id => {
    ajoute(id, nomLisible(ZONES[id].nom), false);
    annexes().filter(a => a.parent === id).forEach(a => ajoute(a.id, nomLisible(a.nom), true));
  });
  // Une annexe dont l'atelier a disparu resterait invisible : on la remonte.
  annexes().filter(a => !ZONES[a.parent]).forEach(a => ajoute(a.id, a.nom, false));
  picker.value = garde;
  if (picker.value !== garde) picker.value = '';
}

/* Ce qui est décrit dans « Ateliers de travail », service par service.
 * Un service est « aménagé » dès qu'un atelier y fabrique quelque chose. */
function amenagementParService() {
  const c = Sim.ateliers, par = {};
  if (!c) return par;
  for (const a of c.state.ateliers) {
    const e = par[a.service] || (par[a.service] = { ateliers: 0, lots: 0, personnes: 0 });
    e.ateliers++; e.lots += a.lots.filter(l => l.length).length; e.personnes += a.personnes;
    // Une plonge et une mise à disposition ne portent pas de lots, et pourtant
    // elles produisent : les compter comme « rien à fabriquer » serait faux.
    if (a.type === 'lavage' || a.type === 'dispo' || a.type === 'handling') e.sansLots = true;
  }
  return par;
}

/* L'état d'un service avant de relire la journée. Il se lit désormais dans les
 * ateliers de travail, et plus dans les curseurs : c'est là qu'on décrit
 * l'unité, et le plan doit dire ce qu'il reste à y décrire.
 *
 * Il n'y a plus de service « hors calcul » : tout service peut porter une
 * équipe, une mise à disposition ou une plonge. Un service vide n'est pas hors
 * du modèle, il est juste vide — et c'est une information, pas une exclusion.
 */
function etatParametrage(id, amenagement) {
  const e = amenagement[id];
  if (!e || !e.ateliers) return 'vide';
  return e.lots || e.sansLots ? 'pret' : 'partiel';
}

let _legendeCle = null;
function majEtatPlan() {
  // « Avant » ne veut plus dire « avant d'avoir lancé » : il n'y a plus rien à
  // lancer. C'est « avant d'avoir commencé à relire » — tant qu'on est au début
  // de la journée, le plan répond à l'autre question : que reste-t-il à décrire ?
  const avant = !Sim.vue || Sim.vue.t <= Sim.vue.debut;
  document.body.classList.toggle('avant-lancement', avant);
  const compte = { vide:0, partiel:0, pret:0 };
  if (avant) {
    const amenagement = amenagementParService();
    Object.keys(ZONES).forEach(id => {
      const els = zoneEls[id]; if (!els) return;
      const etat = etatParametrage(id, amenagement);
      els.g.classList.remove('p-vide', 'p-partiel', 'p-pret', 'p-hors');
      els.g.classList.add('p-' + etat);
      compte[etat]++;
    });
  }
  majLegende(avant, compte);
}

/* La légende change de sens avec le plan : on la réécrit plutôt que d'en
 * afficher deux, pour qu'il n'y ait jamais deux grilles de lecture à l'écran. */
function majLegende(avant, compte) {
  const box = document.getElementById('legende-plan'), etat = document.getElementById('plan-etat');
  if (!box) return;
  const cle = avant ? 'param:' + compte.vide + '/' + compte.partiel + '/' + compte.pret : 'lecture';
  if (cle === _legendeCle) return;
  _legendeCle = cle;
  // Évolution 14 (a) : dans la bande au-dessus du plan, un libellé court quand elle est étroite ; le long reste en titre.
  const COURT = { 'Attend le service d’avant':'attend', 'Pas commencé':'pas commencé', 'Au travail':'au travail', 'A fini':'a fini' };
  const puce = (coul, texte, titre, cls) => '<span title="' + escapeHTML(titre) + '"><span class="pastille' + (cls ? ' ' + cls : '') + '" style="background:' + coul + '"></span>'
    + (COURT[texte] ? '<span class="lg-long">' + escapeHTML(texte) + '</span><span class="lg-court" aria-hidden="true">' + escapeHTML(COURT[texte]) + '</span>' : escapeHTML(texte)) + '</span>';
  if (avant) {
    box.setAttribute('aria-label', 'Ce que dit la couleur des services');
    box.innerHTML = puce('var(--txt3)', ETATS_PARAM.vide.lib, ETATS_PARAM.vide.aide)
      + puce('var(--bordure2)', ETATS_PARAM.partiel.lib, ETATS_PARAM.partiel.aide)
      + puce('var(--ds-travail)', ETATS_PARAM.pret.lib, ETATS_PARAM.pret.aide);
    if (etat) {
      const n = compte.vide + compte.partiel;
      etat.textContent = n
        ? n + (n > 1 ? ' services' : ' service') + ' sans travail — voir Équipes'
        : 'Chaque service a une équipe au travail.';
      etat.className = 'plan-etat' + (n ? '' : ' complet');
    }
  } else {
    // Pendant la relecture : les quatre états de `replay.js`, et eux seuls.
    // L'attente est aussi en pointillé, pour ne pas dépendre de la couleur.
    box.setAttribute('aria-label', 'État des services à cet instant');
    // Évolution 14 (b) : la pastille a la couleur du remplissage de la zone ; « pas commencé », son contour pointillé.
    box.innerHTML = puce('var(--ds-travail)', 'Au travail', 'Une équipe prépare des commandes à cette heure.')
      + puce('var(--ds-attente)', 'Attend le service d’avant', 'L’équipe est là, mais ce qu’elle doit recevoir n’est pas encore arrivé.')
      + puce('var(--ds-texte-4)', 'A fini', 'Tout ce que ce service avait à faire est prêt.')
      + puce('var(--ds-survol)', 'Pas commencé', 'Le service n’a pas encore ouvert.', 'pc-avenir');
    if (etat) { etat.textContent = ''; etat.className = 'plan-etat'; }
  }
}

/* ==========================================================================
 *  8. DASHBOARD
 * ==========================================================================*/
/* Les quatre chiffres et la liste des services sont tenus par la vue ; il
 * reste à rafraîchir ce qui dépend de la sélection et des vols. */
function majDashboard() {
  if (Sim.vue) Sim.vue.rendre();
  majGoulotInfo(); renderFlights(); updateRunState();
}

/* Le point d'attention se lit dans la journée relue : pour un service choisi,
 * ce qu'il fait et ce qu'il a à faire ; sinon, le poste qui attend depuis le
 * plus longtemps. Rien n'y est estimé : tout vient du journal des lots. */
function majGoulotInfo() {
  const el=document.getElementById('goulot-info');
  if(!el.querySelector('[data-detail-body]'))el.innerHTML='<div class="detail-title"><strong></strong><button class="btn" data-clear-selection>Fermer</button></div><div data-detail-body></div>';
  el.querySelector('.detail-title').hidden=!selection;
  const noms=Object.fromEntries(servicesDisponibles().map(s=>[s.id,s.nom]));
  el.querySelector('strong').textContent=selection?(noms[selection]||selection):'';
  const r=(Sim.ateliers&&Sim.ateliers.resultat)||{lots:[]};
  const lots=r.lots||[];
  const t=Sim.vue?Sim.vue.t:0, hh=MoteurProduction.hhmm;
  const services=OrlyReplay.servicesA(r,t);
  let html='';
  if(selection){
    const id=selection,z=ZONES[id];
    if(z&&z.approx)html+='<p>Emplacement sur le plan à confirmer.</p>';
    const annexe=!z?annexes().find(a=>a.id===id):null;
    if(annexe){const pere=ZONES[annexe.parent];html+='<p>Annexe de <strong>'+escapeHTML(pere?nomLisible(pere.nom):annexe.parent)+'</strong>.</p>';}
    const equipes=((Sim.ateliers&&Sim.ateliers.state.ateliers)||[]).filter(a=>a.service===id);
    if(!equipes.length)html+='<p>Aucune équipe ici.</p><p class="row-btns"><button class="btn btn-play" data-svc-action="equipe" data-svc="'+escapeHTML(id)+'">+ Ajouter une équipe</button><button class="btn" data-mu-ouvrir="'+escapeHTML(id)+'">Le service →</button></p>';
    else html+='<p>'+equipes.map(a=>'<strong>'+escapeHTML(a.nom)+'</strong>'
      +(a.type==='dispo'?' · mise à disposition'+(+a.personnes>0?' · '+a.personnes+' pers.':''):a.type==='lavage'?' · plonge':a.type==='handling'?' · charge les vols':' · '+a.personnes+' pers.')).join('<br>')+'</p>';
    const e=services[id];
    if(e&&!Sim.vue.vide)html+='<p>À '+hh(t)+' : <strong>'+escapeHTML(OrlySimulation.LIBELLE[e.etat])+'</strong>'
      +(e.etat!=='avenir'&&e.nom?' — '+escapeHTML(MoteurProduction.enClair(e.nom)):'')+'.</p>';
    const ici=lots.filter(l=>l.service===id);
    if(ici.length){
      html+='<ul class="detail-jobs">'+ici.slice(0,8).map(l=>{
        const encours=t>=l.debut&&(l.fin==null||t<l.fin);
        return '<li'+(encours?' class="en-cours"':'')+'>'+hh(l.debut)+(l.dispo?'':'–'+(l.fin==null?'?':hh(l.fin)))
          +' · '+escapeHTML(MoteurProduction.enClair(l.nom||''))+(l.attente>=1?' · attend '+MoteurProduction.dureeLisible(l.attente):'')
          +(l.impossible?' · <strong>ne tient pas dans le poste</strong>':'')+'</li>';
      }).join('')+'</ul>';
      if(ici.length>8)html+='<p>Et '+(ici.length-8)+(ici.length-8>1?' autres préparations':' autre préparation')+'.</p>';
    }
  } else if(!lots.length){
    html='<div class="vide-carte">'+(window.OrlyIcones?OrlyIcones.ico('equipe'):'')
      +'<b>Pas encore de journée à rejouer</b><p>Donnez une équipe aux commandes : la journée se calcule toute seule.</p>'
      +'<button class="btn btn-play" data-page="mu-pas">Décrire votre unité →</button></div>';
  } else {
    // Qui attend depuis le plus longtemps, à cet instant ?
    let pire=null;
    for(const [id,e] of Object.entries(services)){
      if(e.etat!=='attente'||!e.lot)continue;
      const depuis=t-(e.lot.debut-(e.lot.attente||0));
      if(!pire||depuis>pire.depuis)pire={id,depuis,lot:e.lot};
    }
    const I=window.OrlyIcones;
    if(pire)html='<div class="goulot-tete attente">'+(I?I.ico('sablier'):'')+'<strong>'+escapeHTML(noms[pire.id]||pire.id)+'</strong></div><p>attend le service d’avant'
      +(pire.depuis>=1?' depuis '+MoteurProduction.dureeLisible(pire.depuis):'')+' pour « '+escapeHTML(MoteurProduction.enClair(pire.lot.nom||''))+' » ; il se met au travail à '+hh(pire.lot.debut)+'.</p>';
    // Évolution 15 (c) : rien à dire (personne n'attend), rien d'écrit ; le panneau se masque plus bas.
    // Et sur toute la journée (correction 18 a) : le service dont les arrivages attendent le plus — un arrivage, les lots
    // livrés ensemble ; seulement si l'un d'eux attend plus que le seuil d'attente. Les mêmes chiffres que la Synthèse.
    const rep=typeof reponsesDuJour==='function'?reponsesDuJour():null;
    const top=rep?rep.coince.services.filter(x=>x.attenteMax&&x.attenteMax.minutes>rep.seuils.attenteLot).sort((x,y)=>y.cumul-x.cumul)[0]:null;
    if(top)html+='<p class="mini-note">Sur toute la journée, ce sont les arrivages de <strong>'+escapeHTML(top.nom)+'</strong> qui attendent le plus : '
      +MoteurProduction.dureeLisible(top.cumul)+' en tout.</p>';
    // Évolution 18 : la plonge par vol qui laisse des vols à laver le lendemain — la même conséquence que dans la Synthèse.
    // Correction 19 (b) : seulement si la première équipe du lendemain ne peut pas les absorber pendant sa présence — un reste
    // qu'elle lave pendant sa présence est le fonctionnement ordinaire : le panneau n'a rien à en dire.
    const reste=rep?rep.coince.services.filter(x=>x.lendemain&&x.lendemain.vols>0&&!x.lendemain.absorbe):[];
    for(const x of reste)html+='<p class="mini-note" data-reste-lendemain="'+escapeHTML(x.service)+'">À la fin de la journée, <strong>'+escapeHTML(x.nom)+'</strong> laisse '
      +x.lendemain.vols+(x.lendemain.vols>1?' vols':' vol')+' à laver le lendemain ('+MoteurProduction.dureeLisible(x.lendemain.minutes)+' de lavage), plus que l’équipe du matin ne peut en laver pendant sa présence.</p>';
  }
  // Ce qui attend à cette heure : les repas en stock, le sale à laver.
  if(window.OrlyTemps&&lots.length&&Sim.vue&&t>Sim.vue.debut){
    const ids=selection?[selection]:Object.keys(noms);
    const bouts=ids.map(id=>{
      const sale=r.plonge&&r.plonge.services.includes(id)?OrlyTemps.saleA(r,t):0, n=OrlyTemps.enStockA(r,id,t);
      return sale>=1?'<strong>'+escapeHTML(noms[id]||id)+'</strong> '+Math.round(sale)+' u à laver'
        :n>=1?'<strong>'+escapeHTML(noms[id]||id)+'</strong> '+Math.round(n)+' repas en stock':'';
    }).filter(Boolean);
    const avion=((r.stocks&&r.stocks.sejours)||[]).filter(x=>x.vers==='chargement'&&x.entree<=t&&t<x.sortie).reduce((n,x)=>n+x.repas,0);
    if(avion)bouts.push('<strong>prêts pour l’avion</strong> '+avion+' repas');
    if(bouts.length)html+='<p class="stock-instant">'+(window.OrlyIcones?OrlyIcones.ico('boite'):'')+'<span>À '+hh(t)+', en attente : '+bouts.join(' · ')+'.</span></p>';
  }
  if(el._detailHTML!==html){el.querySelector('[data-detail-body]').innerHTML=html;el._detailHTML=html;}
  // « À regarder » ne s'affiche que s'il a quelque chose à dire (évolution 15 c).
  const panneau=el.closest('.panneau');if(panneau)panneau.hidden=!html;
  document.body.classList.toggle('journee-vide',!lots.length);
  majChiffresVide();
}

/* Évolution 55 (e) : la carte de la Synthèse sans journée (index.html, `.chiffres-vide`). Le calcul s'est arrêté sur un
 * point bloquant alors que l'unité a des équipes : elle ne dit plus qu'aucune équipe ne prépare de commande, elle dit que
 * le calcul s'est arrêté, et mène à « Contrôles ». Sinon, ses mots d'avant. */
const CHIFFRES_ARRET='<b>Rien à compter : le calcul est arrêté</b><p>Un point bloquant l’arrête : « Contrôles » dit lequel, et où le régler.</p>'
  +'<button class="btn" data-page="mu-pas">Voir les contrôles →</button>';
/** Le calcul s'est arrêté (un point bloquant), et l'unité a des équipes. */
function calculArrete(){const at=Sim.ateliers,r=at&&at.resultat;return !!(r&&r.ok===false&&((at.state&&at.state.ateliers)||[]).length);}
function majChiffresVide(){
  const c=document.querySelector('#journee-chiffres .chiffres-vide');if(!c)return;
  const arret=calculArrete();
  if(c.dataset.arret===String(arret))return;
  if(c._avant==null)c._avant=c.innerHTML;
  c.dataset.arret=String(arret);
  c.innerHTML=arret?(window.OrlyIcones?OrlyIcones.ico('alerte'):'')+CHIFFRES_ARRET:c._avant;
  // Gardée avant que l'ouverture ne dessine ses icônes, la carte d'avant reprend la sienne.
  if(!arret&&window.OrlyIcones)c.querySelectorAll('[data-ico]').forEach(e=>{if(!e.firstChild)e.innerHTML=OrlyIcones.ico(e.dataset.ico);});
}

/* ==========================================================================
 *  9. LECTURE DE LA JOURNÉE
 *  Il n'y a plus de boucle de simulation : `moteur/production.js` a déjà
 *  calculé la journée. Ces fonctions ne sont plus que des relais vers
 *  `simulation.js`, qui la relit. Les appelants d'hier restent valides.
 * ==========================================================================*/
function majHorloge() { if (Sim.vue) Sim.vue.rendreHorloge(); }
function pause()      { if (Sim.vue) Sim.vue.pause(); }
/* Un nouveau programme de vols (import, jeu de démonstration) ou un nouveau
 * délai de chargement change les classes à fabriquer : on relit les vols, on
 * recalcule la journée des ateliers, et la relecture repart de là. */
function reset(data) {
  chargerVols(data || Sim.dataCourante || []);
  if (Sim.ateliers) Sim.ateliers.rendre();
  if (Sim.vue) Sim.vue.recalculer();
  majDemarrage(); renderFlights();
}

/* Colorer le plan à l'instant relu. Quatre états, jamais mélangés avec les
 * couleurs de paramétrage : celles-ci disent ce qui reste à renseigner AVANT
 * de lire, celles-là ce qui se passe PENDANT. */
/* La pastille de stock d'une zone : cachée à zéro, sinon « 120 repas en stock ». */
function peindreStock(id, texte, sale) {
  const e = zoneEls[id]; if (!e || !e.stock) return;
  const st = e.stock;
  st.texte = texte || '';
  if (!texte) { st.g.style.display = 'none'; return; }
  st.g.style.display = ''; st.g.classList.toggle('sale', !!sale);
  if (st.t.textContent !== texte) st.t.textContent = texte;
  placerStock(e, pxParUnite());
}
/* Au-dessus de la zone, calée à droite : elle ne cache ni le nom ni le pictogramme. Son texte fait 12 px à l'écran. */
function placerStock(e, px) {
  if (!(px > 0)) return;
  const st = e.stock, u = 1 / px, b = e.b, w = (st.texte.length * 6.6 + 16) * u, h = 20 * u, y = b.y - h - 4 * u;
  // Calée à droite de la zone, sans jamais dépasser son bord gauche (le plan cadré ne la couperait pas).
  const x = Math.max(b.x, b.x + b.w - w);
  st.r.setAttribute('x', x); st.r.setAttribute('y', y);
  st.r.setAttribute('width', w); st.r.setAttribute('height', h); st.r.setAttribute('rx', h / 2);
  st.t.style.fontSize = (12 * u) + 'px';
  st.t.setAttribute('x', x + 8 * u); st.t.setAttribute('y', y + 14 * u);
}
function peindreInstant(i) {
  const enLecture = Sim.vue ? Sim.vue.t > Sim.vue.debut : false;
  document.body.classList.toggle('en-lecture', enLecture);
  // Le planning, la frise et les stocks marquent l'heure rejouée d'un trait.
  if (window.OrlyDS) OrlyDS.maintenant(enLecture ? i.t : null);
  if (window.OrlyPlanningVue) OrlyPlanningVue.maintenant(enLecture ? i.t : null);
  const r = Sim.ateliers && Sim.ateliers.resultat;
  if (window.OrlyTemps && r) for (const s of servicesDisponibles()) {
    const n = OrlyTemps.enStockA(r, s.id, i.t);
    const sale = r.plonge && r.plonge.services.includes(s.id) ? OrlyTemps.saleA(r, i.t) : 0;
    peindreStock(s.id, sale >= 1 ? Math.round(sale) + ' u à laver' : n >= 1 ? Math.round(n) + ' repas en stock' : '', sale >= 1);
  }
  for (const s of servicesDisponibles()) {
    const els = zoneEls[s.id]; if (!els) continue;
    const e = i.services[s.id];
    els.g.classList.remove('s-travail', 's-attente', 's-fini', 's-avenir');
    if (e) els.g.classList.add('s-' + e.etat);
    // Ce que fait le service se lit dans la liste de droite et dans l'infobulle.
    if (els.tip) els.tip.textContent = s.nom + (e ? ' — ' + OrlySimulation.LIBELLE[e.etat] + (e.etat !== 'avenir' && e.nom ? ' : ' + e.nom : '') : '');
  }
  majEtatPlan();
  majGoulotInfo();
  peindreBande(i);
  peindrePlanFlux(i.t);
  rendreDirect();
}
/* Évolution 14 (a) : la bande au-dessus du plan (les chiffres cumulés jusqu'à l'heure rejouée) et les repères du
 * curseur du temps (les jours, les départs des vols du jour relu). */
function peindreBande(i) {
  const r = Sim.ateliers && Sim.ateliers.resultat, v = Sim.vue; if (!r || !v || !window.OrlyPlanRejoue) return;
  const quand = (v.debut < 0 && i.t >= 0 ? 'J ' : '') + MoteurProduction.hhmm(i.t);
  OrlyPlanRejoue.rendreBande(document.getElementById('plan-bande-texte'), quand, OrlyPlanRejoue.chiffresCumules(r, i.t));
  const departs = (flights || []).filter(f => f.sens === 'DEP' && Number.isFinite(f.std)).map(f => f.std);
  OrlyPlanRejoue.rendreReperes(document.getElementById('pr-reperes'), OrlyPlanRejoue.reperes(v.debut, v.fin, departs), MoteurProduction.hhmm);
}

/* ==========================================================================
 *  Évolution 14 (b) : CE QUI SE PASSE À L'HEURE REJOUÉE (plan-flux.js)
 *  « 4 au travail / 6 présents » au centre de chaque service (les créneaux de
 *  15 min des indicateurs de charge), « Ce qui circule » (les séjours que le
 *  moteur rend déjà, resultat.stocks.sejours), les véhicules du handling.
 *  Rien n'est recalculé : on lit le résultat et ses indicateurs.
 * ==========================================================================*/
const flux = { r:null, k:null, charges:new Map(), cleZones:'', ref:0, tranche:null, traces:new Map(), cleTraits:'', mesures:new Map() };
const mouvementReduit = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const repasFr = n => Math.round(n).toLocaleString('fr-FR');
/** Les indicateurs de charge de la journée relue, et les créneaux de chaque service : une fois par résultat. */
function fluxDuResultat(r) {
  if (flux.r === r) return flux;
  Object.assign(flux, { r, k:null, charges:new Map(), cleZones:'', traces:new Map(), cleTraits:'' });
  if (r && r.ok && window.OrlyIndicateurs && window.OrlyChargeVue) {
    flux.k = OrlyIndicateurs.journee(r, (Sim.ateliers && Sim.ateliers.args) || {});
    const par = new Map();
    for (const g of flux.k.services) { if (!par.has(g.service)) par.set(g.service, []); par.get(g.service).push(g); }
    for (const [id, gs] of par) flux.charges.set(id, OrlyChargeVue.creneauxDuService(gs));
  }
  return flux;
}
/** Une zone a bougé, est apparue ou a disparu : les tracés se refont. */
function oublierTraces() {
  flux.traces.clear(); flux.cleTraits = ''; flux.cleZones = '';
  const g = document.getElementById('plan-vehicules'); if (g) delete g.dataset.cle;
}
/** Les services dessinés sur le plan : un trait ne relie que ceux-là. */
const zonesDessinees = () => Object.keys(zoneEls).filter(id => ZONES[id] && zoneEls[id].g.style.display !== 'none' && !estRetire(id));
function peindrePlanFlux(t) {
  const v = Sim.vue; if (!window.OrlyPlanFlux) return;
  if (t == null) t = v ? v.t : 0;
  const r = Sim.ateliers && Sim.ateliers.resultat, lu = !!(v && !v.vide && r && r.ok);
  const px = pxParUnite(); if (!(px > 0)) return;
  peindreCharges(lu ? fluxDuResultat(r) : null, t, px);
  peindreCirculation(lu ? r : null, t, px);
  peindreVehicules(lu ? r : null, t, px);
}

/* ---- au travail / présents ---------------------------------------------------------------- */
/** Les éléments du centre d'une zone, créés à la première lecture. */
function elsCharge(e) {
  if (e.charge) return e.charge;
  const t = svgEl('text', { class:'zone-charge' }), g = svgEl('g', { class:'zone-file' }), r = svgEl('rect', {}), f = svgEl('text', {});
  g.append(r, f); e.g.append(t, g);
  e.charge = { t, g, r, f, cle:'' };
  return e.charge;
}
function peindreCharges(f, t, px) {
  for (const id of Object.keys(zoneEls)) {
    const e = zoneEls[id], c = f && f.k ? f.charges.get(id) : null;
    const n = c ? OrlyPlanFlux.chargeA(c, t, f.k.pas) : null;
    poserCharge(e, n && (n.presents > 0 || n.auTravail > 0 || n.enFile > 0) ? n : null, px);
  }
}
/* Au centre de la zone, sous le nom : « 4 au travail / 6 présents » sur une ligne, sinon sur deux, sinon « 4 / 6 » ;
 * dessous, « 3 en file ». Textes de 12 px à l'écran ; rien quand rien ne tient. */
function poserCharge(e, n, px) {
  const b = e.b, el = n || e.charge ? elsCharge(e) : null; if (!el) return;
  const cle = n ? [n.auTravail, n.presents, n.enFile, px, b.x, b.y, b.w, b.h].join('|') : '';
  if (cle === el.cle) return;
  el.cle = cle;
  const u = 1 / px, cache = () => { el.t.style.display = 'none'; el.g.style.display = 'none'; e.g.classList.remove('avec-charge'); };
  if (!n) { cache(); delete e.g.dataset.auTravail; delete e.g.dataset.presents; delete e.g.dataset.enFile; return; }
  Object.assign(e.g.dataset, { auTravail:n.auTravail, presents:n.presents, enFile:n.enFile });
  const a = n.auTravail + ' au travail', p = n.presents + (n.presents > 1 ? ' présents' : ' présent'), long = a + ' / ' + p;
  el.t.style.display = ''; el.t.style.fontSize = (12 * u) + 'px'; el.t.style.strokeWidth = (3 * u) + 'px';
  const place = b.w * px - 16, haut = b.h * px, titre = 8 + 13 + 6;
  const file = n.enFile > 0 ? n.enFile + ' en file' : '';
  const lignes = [[long], [a, p], [n.auTravail + ' / ' + n.presents]].find(ls => ls.every(x => mesurer(el.t, x) <= place)) || null;
  const hLignes = lignes ? lignes.length * 16 : 0, hFile = file ? 24 : 0, hTout = hLignes + hFile;
  if (!lignes || haut - titre - 6 < hTout) { cache(); return; }
  e.g.classList.add('avec-charge');
  // Centré dans la zone, jamais sur le nom.
  const cx = b.x + b.w / 2, haut0 = Math.max(b.y + titre * u, b.y + b.h / 2 - hTout / 2 * u);
  el.t.replaceChildren(...lignes.map((x, i) => { const s = svgEl('tspan', { x:cx, y:haut0 + (12 + i * 16) * u }); s.textContent = x; return s; }));
  el.t.setAttribute('aria-label', long);
  if (!file) { el.g.style.display = 'none'; return; }
  el.g.style.display = ''; el.f.style.fontSize = (12 * u) + 'px';
  const w = mesurer(el.f, file) + 16;
  el.f.textContent = file;
  const y = haut0 + (hLignes + 4) * u;
  el.r.setAttribute('x', cx - w / 2 * u); el.r.setAttribute('y', y); el.r.setAttribute('width', w * u); el.r.setAttribute('height', 18 * u); el.r.setAttribute('rx', 9 * u);
  el.f.setAttribute('x', cx); el.f.setAttribute('y', y + 13 * u);
}
/** La largeur (px d'écran, à 12 px) d'un texte, mesurée une fois sur l'élément qui le portera ; en attendant, estimée. */
function mesurer(el, texte) {
  if (flux.mesures.has(texte)) return flux.mesures.get(texte);
  const avant = el.textContent; el.textContent = texte;
  const n = el.getComputedTextLength ? el.getComputedTextLength() : 0, fs = parseFloat(el.style.fontSize) || 0;
  el.textContent = avant;
  if (!(n > 0 && fs > 0)) return texte.length * 7.2;
  flux.mesures.set(texte, n / fs * 12);
  return n / fs * 12;
}

/* ---- ce qui circule ----------------------------------------------------------------------- */
function peindreCirculation(r, t, px) {
  const g = document.getElementById('plan-circule'), note = document.getElementById('plan-circule-note'); if (!g) return;
  if (!r || !Sim.flows || Sim.flows.mapFilter !== 'circule') {
    if (g.firstChild) g.replaceChildren();
    flux.cleTraits = ''; noteCirculation(note, [], null);
    return;
  }
  const f = fluxDuResultat(r), ids = zonesDessinees(), sejours = (r.stocks && r.stocks.sejours) || [];
  const connus = new Set(ids), cleZones = ids.map(id => id + ':' + [e => e.x, e => e.y, e => e.w, e => e.h].map(k => Math.round(k(zoneEls[id].b))).join(',')).join('|');
  if (f.cleZones !== cleZones) { f.cleZones = cleZones; f.traces.clear(); f.cleTraits = ''; f.ref = OrlyPlanFlux.reference(sejours, connus); f.tranche = OrlyPlanFlux.tranche(f.ref); }
  const paires = OrlyPlanFlux.circulation(sejours, t, connus), { traits } = OrlyPlanFlux.traits(paires, f.ref);
  const cle = traits.map(x => x.de + '>' + x.vers + ':' + x.repas).join(',') + '|' + px;
  if (cle !== f.cleTraits) { f.cleTraits = cle; dessinerTraits(g, traits, ids, px); }
  const points = !!(Sim.vue && Sim.vue.enMarche) && !mouvementReduit() && traits.length > 0;
  placerPoints(g, points ? traits : [], f.tranche, t, px);
  noteCirculation(note, paires.slice(traits.length), points ? f.tranche : null);
}
function dessinerTraits(g, traits, ids, px) {
  const u = 1 / px, boites = ids.map(id => zoneEls[id].b), noms = Object.fromEntries(servicesDisponibles().map(s => [s.id, nomLisible(s.nom)]));
  const posees = [];
  const tout = traits.map(x => {
    const k = x.de + '>' + x.vers;
    if (!flux.traces.has(k)) flux.traces.set(k, OrlyPlanFlux.trace(zoneEls[x.de].b, zoneEls[x.vers].b, boites));
    const tr = flux.traces.get(k), ch = OrlyPlanFlux.chemin(tr, (6 + 1.5 * x.epaisseur) * u);
    const tg = svgEl('g', { class:'pc-trait', 'data-de':x.de, 'data-vers':x.vers, 'data-repas':x.repas, 'data-epaisseur':x.epaisseur.toFixed(2) });
    const ligne = svgEl('path', { class:'pc-ligne', d:ch.d }); ligne.style.strokeWidth = x.epaisseur + 'px';
    const titre = svgEl('title', {}); titre.textContent = (noms[x.de] || x.de) + ' → ' + (noms[x.vers] || x.vers) + ' : ' + repasFr(x.repas) + ' repas';
    tg.append(titre, ligne, svgEl('path', { class:'pc-pointe', d:ch.pointe }));
    if (x.etiquette) {
      // Au milieu du trait, sinon un peu à côté : deux étiquettes ne se chevauchent pas.
      const texte = repasFr(x.repas) + ' repas', ou = OrlyPlanFlux.etiquetteSur(tr, (texte.length * 7 + 6) * u, 15 * u, (x.epaisseur / 2 + 4) * u, posees);
      posees.push(ou.boite);
      const e = svgEl('text', { class:'pc-etiquette', x:ou.x, y:ou.y - 3 * u });
      e.style.fontSize = (12 * u) + 'px'; e.style.strokeWidth = (3 * u) + 'px';
      e.textContent = texte;
      tg.appendChild(e);
    }
    return tg;
  });
  g.replaceChildren(...tout, svgEl('g', { class:'pc-points' }));
}
/** Les points de chaque trait, à l'heure rejouée : un par tranche de repas ; ils avancent avec la lecture. */
function placerPoints(g, traits, tranche, t, px) {
  const box = g.querySelector('.pc-points'); if (!box) return;
  const pos = [];
  for (const x of traits) {
    const tr = flux.traces.get(x.de + '>' + x.vers); if (!tr) continue;
    for (const s of OrlyPlanFlux.points(x.repas, tranche, t)) pos.push(OrlyPlanFlux.sur(tr.p0, tr.c, tr.p1, s));
  }
  while (box.childNodes.length > pos.length) box.lastChild.remove();
  while (box.childNodes.length < pos.length) box.appendChild(svgEl('circle', { class:'pc-point' }));
  const rayon = 4 / px;
  pos.forEach((p, i) => { const c = box.childNodes[i]; c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', rayon); });
}
/** Dans la bande : « + n liens » (les plus petits, repliés) et la tranche des points. */
function noteCirculation(note, replies, tranche) {
  if (!note) return;
  const noms = Object.fromEntries(servicesDisponibles().map(s => [s.id, nomLisible(s.nom)]));
  const html = (replies.length ? '<span class="pc-plus" title="' + escapeHTML(replies.map(x => (noms[x.de] || x.de) + ' → ' + (noms[x.vers] || x.vers) + ' : ' + repasFr(x.repas) + ' repas').join(' ; ')) + '">+ ' + replies.length + (replies.length > 1 ? ' liens' : ' lien') + '</span>' : '')
    + (tranche ? '<span class="pc-echelle">un point = ' + repasFr(tranche) + ' repas</span>' : '');
  if (note.dataset.html !== html) { note.innerHTML = html; note.dataset.html = html; }
}

/* ---- le handling ---------------------------------------------------------------------------- */
/* Pendant chaque trajet, un camion (ou un VL) va du quai vers le bord du plan, du côté des avions, puis revient. */
function peindreVehicules(r, t, px) {
  const g = document.getElementById('plan-vehicules'); if (!g) return;
  const vs = r ? OrlyPlanFlux.vehiculesA(r.lots, t).filter(x => zoneEls[x.service] && zoneEls[x.service].g.style.display !== 'none') : [];
  const cle = vs.map(x => x.cle + ':' + x.vehicule + ':' + x.avance.toFixed(3)).join(',') + '|' + px;
  if (g.dataset.cle === cle) return;
  g.dataset.cle = cle;
  const plan = bornesDuPlan(), u = 1 / px, taille = 24 * u, rang = new Map();
  g.replaceChildren(...vs.map(x => {
    const quai = zoneEls[x.service].b, s = OrlyPlanFlux.versLesAvions(quai, plan, 48 * u), i = rang.get(x.service) || 0;
    rang.set(x.service, i + 1);
    // Plusieurs véhicules d'un même quai roulent côte à côte, pas l'un sur l'autre.
    const lat = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 28 * u, horiz = s.cote === 'gauche' || s.cote === 'droite';
    const cx = s.depart.x + (s.arrivee.x - s.depart.x) * x.avance + (horiz ? 0 : lat), cy = s.depart.y + (s.arrivee.y - s.depart.y) * x.avance + (horiz ? lat : 0);
    const v = svgEl('g', { class:'pv-vehicule', 'data-vehicule':x.vehicule, 'data-camion':x.camion == null ? '' : x.camion, 'data-avance':x.avance.toFixed(3) });
    v.append(svgEl('circle', { class:'pv-fond', cx, cy, r:taille / 2 + 2 * u }));
    const ico = svgEl('g', { class:'pv-trait', transform:'translate(' + (cx - taille / 2 * 0.75) + ',' + (cy - taille / 2 * 0.75) + ') scale(' + (taille * 0.75 / 24) + ')' });
    ico.innerHTML = OrlyPlanFlux.VEHICULES[x.vehicule];
    v.appendChild(ico);
    return v;
  }));
}

/* ==========================================================================
 *  LA PÉRIODE (banc d'essai, évolution 10 — docs/BANC_ESSAI.md, § 9)
 *  Un programme daté : le bandeau en tête de page (la journée de vols
 *  affichée, « Simuler la période ») et la page Résultats › Période
 *  (periode-vue.js). La période ne se recalcule pas à chaque frappe : elle
 *  devient « à relancer » quand sa signature change — les versions des cases,
 *  du barème, des liens et du plan, le programme importé, le délai de
 *  chargement et le décalage.
 * ==========================================================================*/
let programmeVu=null,programmes=0;
function signaturePeriode(){
  if(Sim.dataCourante!==programmeVu){programmeVu=Sim.dataCourante;programmes++;}
  const v=x=>(x?x.version:0);
  return [v(Sim.ateliers),v(Sim.reglages),v(Sim.flows),v(Sim.editor),programmes,CFG.loadDelay,CFG.shift].join('|');
}
const programmeDate=()=>(descriptionDuProgramme(Sim.dataCourante)?programmePrepare(Sim.dataCourante):null);
/** Ce que la veille laisse à la journée affichée dans la période (ses vols de la veille décalés comme les siens), ou null. */
function entreeDeLaJournee(){
  const e=Sim.periode?Sim.periode.entreeDuJour(Sim.jourVols):null;
  if(!e||!e.saleInitial)return null;
  return e.volsVeille?{...e,volsVeille:OrlyJournee.volsDecales(e.volsVeille,CFG.shift)}:e;
}
/* Un réglage qui ne joue pas ne s'affiche pas (évolution 19 b) : les fiches des équipes et « Temps par vol par service »
 * sont repassées à chaque rendu (jouent-vue.js) ; « Liens entre services » ne sert qu'aux commandes sans chemin — la page
 * n'est au menu que s'il y en a une (elle reste ouverte à « Aller à… »). Rien n'est calculé ici, aucune valeur ne change. */
function initJouent(){
  if(!window.OrlyJouent||!Sim.ateliers)return;
  if(window.OrlyOnglets)OrlyOnglets.conditions.liens=()=>{const at=Sim.ateliers,commandes=(at.classes||[]).filter(c=>!c.categorie);
    return OrlyJouent.liensUtiles(commandes,MoteurProduction.routesDesClasses(commandes,at.state));};
  if(window.OrlyJouentVue)Sim.jouent=OrlyJouentVue.brancher({
    etat:()=>Sim.ateliers?Sim.ateliers.state:null,
    bareme:()=>(Sim.reglages&&Sim.reglages.etat&&Sim.reglages.etat.bareme)||{},
    heures:m=>MoteurProduction.heuresFr(m),
    ouvrirService:id=>{if(Sim.unite)Sim.unite.ouvrir(id);},
    nomService:id=>(servicesDisponibles().find(s=>s.id===id)||{}).nom||null,
    racines:()=>['view-ateliers','view-reglages'].map(id=>document.getElementById(id)).filter(Boolean)
  });
}
function initPeriode(){
  if(!window.OrlyPeriodeVue||!Sim.ateliers)return;
  if(window.OrlyOnglets)OrlyOnglets.conditions.periode=()=>!!programmeDate();
  // La barre « Journée de vols » ne s'affiche que là où le jour compte (évolution 23 b) : les pages du bloc « Lire »,
  // « Programme », « Retours » et « Contrôles ». Ailleurs, la règle des pages la masque ; le jour choisi reste.
  const bandeau=document.getElementById('periode-bandeau');
  if(bandeau&&window.OrlyOnglets&&OrlyOnglets.pagesDuJour)bandeau.dataset.sous=OrlyOnglets.pagesDuJour().join(' ');
  Sim.periode=new OrlyPeriodeVue.VuePeriode({
    programme:programmeDate,
    // Évolution 27 (c) : les départs fixes de chaque jour, que le nombre de vols ne compte pas.
    departsFixes:()=>{
      const p=programmeDate()||[],ids=window.OrlyCompagnies&&Sim.ateliers?OrlyCompagnies.idsDesDepartsFixes(p,Sim.ateliers.compagnies):new Set(),m=new Map();
      for(const v of p)if(v.sens==='DEP'&&ids.has(String(v.id)))m.set(v.date,(m.get(v.date)||0)+1);
      return m;
    },
    // Une copie : ce qu'on modifie pendant le calcul ne s'y mêle pas (la période devient « à relancer »).
    unite:()=>{Sim.ateliers.synchroniserAteliers();return JSON.parse(JSON.stringify({...Sim.ateliers.a.unite(),etat:Sim.ateliers.etatPourLeCalcul()}));},
    options:()=>({delaiChargement:CFG.loadDelay,decalage:CFG.shift}),
    signature:signaturePeriode,
    jour:()=>Sim.jourVols,
    choisirJour:d=>{if(d!==Sim.jourVols){Sim.jourVols=d;reset();}},
    recalculer:()=>{Sim.ateliers.rendre();if(Sim.vue)Sim.vue.recalculer();},
    allerPage,
    mesurer:majHauteurEntete,
    exporter:exporterPeriode,
    notifier:toast,
    // Le réel de l'unité jour par jour, pour la courbe (évolution 15 d) : depuis l'évolution 32, celui des mois passés.
    reel:bilan=>(Sim.calagePage?Sim.calagePage.reelDeLUnite(bilan):null),
    // La ligne du calage utilisé, sous le résumé (évolution 32, seconde moitié) : son nom, « à refaire » ; ou aucun.
    calage:()=>(Sim.calagePage?Sim.calagePage.ligneDuCalage():null),
    // Évolution 39 : l'effectif prévu de la période par le calage utilisé, comme le classeur de la période (prevuDesJours).
    prevu:jours=>(Sim.calagePage?Sim.calagePage.prevuDesJours(jours):null),
    // Évolution 39 (d) : « Par service », le nom d'un service mène à sa fiche.
    ouvrirService:id=>{if(Sim.unite)Sim.unite.ouvrir(id);},
    // Évolution 39 (f) : « Avant et après calage », le calage utilisé, son verdict et ses groupes en mots.
    detailDuCalage:()=>(Sim.calagePage?Sim.calagePage.detailDuCalage():null),
    // Les colonnes des services dans l'ordre des chemins (correction 17 b), comme la Synthèse et le planning ; sans chemin, l'ordre du bilan.
    ordre:ids=>{const p=((Sim.ateliers&&Sim.ateliers.args)||{}).parcours;
      return window.OrlyOrdreServices&&OrlyOrdreServices.avecCases(p)?OrlyOrdreServices.ordreDesServices(p,ids):ids;}
  });
  Sim.periode.rendre();
}

/* ==========================================================================
 *  LE CALAGE (banc d'essai, évolution 11 ; depuis l'évolution 32, la page
 *  « Calage », calage-page.js). « ory-calage-v1 » garde les rôles et services
 *  (la correspondance), les décisions et les facteurs appliqués ; les calages
 *  gardés et les mois passés ont leurs entrées (calages-gardes.js,
 *  mois-appris.js). Le panneau « Réel et calage » de la page Période n'est plus.
 * ==========================================================================*/
const CLE_CALAGE='ory-calage-v1';
/** Le travail des services × k au barème (évolution 11 d) : vérifier, appliquer (rend de quoi revenir), revenir. */
function gestesDuTravail(){
  return{
    verifierTravail:(services,k)=>facteurDesServices(services,k).refus,
    appliquerTravail:(services,k)=>{
      const r=facteurDesServices(services,k);if(r.refus)return{refus:r.refus};
      changerTravail(r,services.join(', ')+' : travail × '+String(Math.round(k*1000)/1000).replace('.',',')+' aux temps par vol.');
      return{avant:r.avant};
    },
    annulerTravail:avant=>changerTravail(OrlyCalagePeriode.annulerFacteur(etatDuTravail(),avant),'Les temps par vol d’avant le calage sont rétablis.')
  };
}
/* ==========================================================================
 *  LA PAGE « CALAGE » (évolution 32, seconde moitié — calage-page.js)
 *  Les calages gardés et les mois passés ; un panneau à côté. La page lit la
 *  sauvegarde de l'unité telle que le navigateur la garde (sans les vols ni
 *  les mois passés) : ce que suppose un calage, ce qu'il apprend.
 * ==========================================================================*/
/** La sauvegarde de l'unité, en mémoire, sans les vols ni les mois appris (comme « Tout sauvegarder » l'écrirait). */
function sauvegardeDeLUnite(){
  const contenu={};
  PARTIES.forEach(p=>{
    if(p.activite)return;
    let brut=null;
    try{brut=localStorage.getItem(p.cle);}catch(e){/* stockage indisponible */}
    if(!brut)return;
    try{contenu[p.cle]=JSON.parse(brut);}catch(e){return;}
    if(p.cle===CLE_PLAN&&window.OrlyPlanMenage)contenu[p.cle]=OrlyPlanMenage.sansStockagesVides(contenu[p.cle]).plan;
  });
  return{schema:'ory-sauvegarde',version:1,date:new Date().toISOString(),contenu};
}
function initCalagePage(){
  if(!window.OrlyCalagePage||!OrlyCalagePage.PageCalage||!window.OrlyCalagesGardes||!window.OrlyMoisAppris)return;
  reprendreLeCalageDAvant();
  Sim.calagePage=new OrlyCalagePage.PageCalage({
    stockage:localStorage,
    sauvegarde:sauvegardeDeLUnite,
    options:()=>({delaiChargement:CFG.loadDelay,decalage:CFG.shift}),
    services:servicesDisponibles,
    verrou:()=>lectureSeule,
    notifier:toast,
    marquer:()=>{if(window.OrlyNotif)OrlyNotif.marquer('calage');},
    changement:calageChange,
    unGeste,
    ...gestesDuTravail(),
    ateliers:()=>(Sim.ateliers?Sim.ateliers.state.ateliers:[]),
    journee:journeeCalee
  });
  if(window.OrlyNotif)OrlyNotif.inscrire('calage',{version:()=>Sim.calagePage.histoire.version,defaire:()=>Sim.calagePage.jouer(false)});
  Sim.calagePage.rendre();
  // « Période » et la Synthèse se sont dessinées avant la page : elles lisent maintenant le calage utilisé.
  calageChange();
}
/** Un calage, un mois, un groupe de rôles a changé : la ligne et la courbe de « Période », la Synthèse et « Contrôles » suivent. */
function calageChange(){
  if(Sim.periode)Sim.periode.rendreVue();
  if(Sim.vue&&Sim.vue.rendreBilan)Sim.vue.rendreBilan();
  rendreJourCale();
  if(Sim.problemes)Sim.problemes.maj();
}
/**
 * La reprise (évolution 32, seconde moitié), à la première ouverture : la politique d'effectif gardée dans « ory-calage-v1 »
 * devient un calage gardé, utilisé et « à refaire » (calages-gardes.js, `reprendreDuStockage`), puis elle quitte
 * « ory-calage-v1 » ; la correspondance, les décisions et les facteurs appliqués y restent. Une notification le dit, une
 * fois : la politique partie, rien ne revient, même après la suppression du calage repris. En lecture seule, rien ne
 * s'écrit : la reprise attend la prochaine ouverture. Refusée (une politique illisible, plus de place), rien ne bouge.
 */
function reprendreLeCalageDAvant(){
  if(lectureSeule)return;
  let ancien=null;
  try{ancien=JSON.parse(localStorage.getItem(CLE_CALAGE)||'null');}catch(e){return;}
  if(!ancien||typeof ancien!=='object'||Array.isArray(ancien)||ancien.politique===undefined||ancien.politique===null)return;
  const r=OrlyCalagesGardes.reprendreDuStockage(localStorage);
  if(!r.ok){toast('Le calage d’avant n’est pas repris : '+r.raison);return;}
  const {politique,...reste}=ancien;
  try{
    if(Object.keys(reste).length)localStorage.setItem(CLE_CALAGE,JSON.stringify(reste));else localStorage.removeItem(CLE_CALAGE);
  }catch(e){return;}
  const c=r.id?OrlyCalagesGardes.utilise(localStorage):null;
  // Sa propre clé : la notification d'une restauration, qui suit au même chargement, ne la remplace pas.
  if(c)toast('Calage d’avant gardé sous « '+c.nom+' » : à refaire pour son verdict.',{cle:'calage-reprise',annulable:false});
}
/** Le prévu de la journée affichée par le calage utilisé (la Synthèse), ou null : aucun calage, ou rien à prévoir. */
function prevuDuJourCale(){return Sim.calagePage?Sim.calagePage.prevuDuJour():null;}
/** Le bloc « Politique d'effectif » de la Synthèse d'une journée : celui du calage utilisé (calage-vue.js, `rendreJour`). */
function rendreJourCale(){
  const box=document.getElementById('bilan-cale');
  if(!box||!window.OrlyCalageVue||!OrlyCalageVue.rendreJour)return;
  const c=Sim.calagePage?Sim.calagePage.utilise():null;
  OrlyCalageVue.rendreJour(box,c?prevuDuJourCale():null,c?c.politique:null);
}
/** Le travail tel que le barème et les cases le portent. */
function etatDuTravail(){
  return{bareme:Sim.reglages.etat.bareme,complet:Sim.reglages.baremeComplet(),ateliers:Sim.ateliers.state.ateliers,categories:Sim.ateliers.state.categories||{}};
}
/** Le travail des services × k (moteur/calage-periode.js), sans rien changer : les annexes qui reprennent leur barème, les équipes calculées. */
function facteurDesServices(services,k){
  const parents=Object.fromEntries(servicesDisponibles().map(s=>[s.id,Sim.reglages.a.parent?Sim.reglages.a.parent(s.id):null]).filter(([,p])=>p));
  return OrlyCalagePeriode.appliquerFacteur(etatDuTravail(),services,k,{parents,suitLeBareme:a=>!!Sim.ateliers.effectifCalcule(a)});
}
/** Le travail changé, d'un geste dans le barème et dans les cases (chacun peut se défaire). */
function changerTravail(r,message){
  Sim.reglages.changer(()=>{Sim.reglages.etat.bareme=r.bareme;},message);
  Sim.ateliers.changer(()=>{Sim.ateliers.state.ateliers=r.ateliers;if(Object.keys(r.categories||{}).length)Sim.ateliers.state.categories=r.categories;},message);
}
/** La journée affichée, en jour de travail : la charge de ses services, l'encadrement, les chauffeurs (le prévu calé de la Synthèse). */
function journeeCalee(){
  const r=Sim.ateliers&&Sim.ateliers.resultat;if(!r||!r.ok)return null;
  const unite={...Sim.ateliers.a.unite(),etat:Sim.ateliers.etatPourLeCalcul()};
  const args=OrlyJournee.argumentsDeLUnite(unite,Sim.ateliers.a.vols(),{delaiChargement:CFG.loadDelay});
  // L'encadrement compté comme dans la période : ses personnes × sa présence ÷ la présence générale (évolution 11 e).
  const encadrement=Object.fromEntries(Object.entries(Sim.ateliers.state.encadrement||{}).map(([id,x])=>[id,OrlyPeriode.encadrementDuJour(x,args.regime).charge]));
  return OrlyCalagePeriode.jourDeLaJournee(OrlyPeriode.extraire(r,args,Sim.jourVols||'jour'),encadrement);
}

function initVueSimulation() {
  if (!window.OrlySimulation) return;
  Sim.vue = new OrlySimulation.VueSimulation({
    resultat: () => (Sim.ateliers && Sim.ateliers.resultat) || null,
    services: servicesDisponibles,
    selection: () => selection,
    selectionner: id => selectionner(id),
    surInstant: peindreInstant
  });
  // Évolution 14 (a) : à l'ouverture, l'heure rejouée est le créneau où le plus de personnes sont au travail. Elle reste
  // celle choisie tant que la journée relue ne change pas (un autre programme de vols, un autre jour du programme).
  // Correction 23 (a) : d'un jour du programme à l'autre, l'heure que l'utilisateur a choisie se garde (voir placerAuPic).
  const recalculer = Sim.vue.recalculer.bind(Sim.vue);
  Sim.vue.recalculer = () => { const regardee = Sim.vue.t; recalculer(); placerAuPic(regardee); };
  // Les points de « Ce qui circule » n'avancent que pendant la lecture : la pause les retire.
  const pauseVue = Sim.vue.pause.bind(Sim.vue);
  Sim.vue.pause = () => { pauseVue(); peindrePlanFlux(); };
  // Évolution 14 (d) : la Synthèse de la version 1 (resultats-vue.js) — la couleur suit l'état, une phrase de résumé.
  // simulation.js, commun aux deux versions, garde la sienne pour la version 2.
  // Évolution 15 b : elle répond aux cinq questions (synthese-vue.js), d'après les réponses de la journée (moteur/reponses.js).
  if (window.OrlySyntheseVue) {
    Sim.vue.rendreBilan = () => {
      const j = Sim.vue.vide ? null : journeeLue(), box = document.getElementById('bilan-journee');
      // Une politique d'effectif gardée (évolution 17 c) : la phrase de tête dit ce que l'unité mettrait, d'après les heures réelles.
      const cale = j ? prevuDuJourCale() : null;
      const ra = rattachementDeLImport();
      OrlySyntheseVue.rendre(box, j ? { reponses: j.reponses, resultat: j.r, k: j.k, essais: essaisRetenus(), prevuCale: cale ? cale.unite[0] : null,
        // Évolution 27 (c) : le nombre de vols ne compte pas les départs fixes.
        fixes: departsFixesDuJour(),
        // L'import qui rattache (évolution 26 e) : le bandeau compte les compagnies hors de la liste (les points de « Contrôles »).
        ...(ra && ra.nonRattaches.length ? { horsListe: ra.nonRattaches.length } : {}),
        // L'ordre des services, tiré de tous les chemins (correction 17 b) : le même que le planning et la page Période.
        ordre: window.OrlyPlanningVue ? OrlyPlanningVue.ordreDesServices(j.r, (j.args || {}).parcours) : [] } : calculArrete() ? { arret: true } : null);
    };
    Sim.vue.rendreBilan();
  } else if (window.OrlyResultatsVue) {
    const titreDe = id => (window.OrlyOnglets && OrlyOnglets.page && (OrlyOnglets.page(id) || {}).nom) || '';
    Sim.vue.rendreBilan = () => OrlyResultatsVue.rendreSynthese(document.getElementById('bilan-journee'),
      Sim.vue.vide ? null : (Sim.vue.resultat && Sim.vue.resultat.indicateurs) || null, { titreDe });
    Sim.vue.rendreBilan();
  }
  placerAuPic();
}
/* Évolution 14 (a) : « Liens » en haut à gauche, avec « Voir un service » ; le zoom rejoint la barre du bas sur la page
 * du plan rejoué (une seule barre de commandes), et revient sur le plan ailleurs (le plan de l'unité). */
function installerPlanRejoue() {
  const liens = document.querySelector('.plan-tete .fc-map-filter');
  if (liens) for (const n of liens.childNodes) if (n.nodeType === 3 && /Liens dessinés/.test(n.textContent)) n.textContent = 'Liens ';
  // Évolution 14 (b) : « Ce qui circule », le défaut ; les choix d'avant restent, et dessinent comme avant.
  const choix = document.getElementById('fc-map-filter');
  if (choix && Sim.flows && !choix.querySelector('option[value="circule"]')) {
    const o = document.createElement('option'); o.value = 'circule'; o.textContent = 'Ce qui circule';
    choix.insertBefore(o, choix.firstChild);
    Sim.flows.mapFilter = 'circule'; choix.value = 'circule';
    redessinerEdges();
  }
  const zoom = document.querySelector('.zoom-ctrl.plan-zoom'), lecteur = document.getElementById('lecteur'), toile = document.getElementById('view-plan');
  if (!zoom || !lecteur || !toile) return;
  const placer = () => {
    const dans = document.body.dataset.sous === 'j-plan' ? lecteur : toile;
    if (zoom.parentElement !== dans) dans.appendChild(zoom);
  };
  new MutationObserver(placer).observe(document.body, { attributes:true, attributeFilter:['data-sous'] });
  placer();
}
/* ==========================================================================
 *  LA VUE EN DIRECT, EN RELIEF (évolution 16 b)
 *  La page « En direct » (« Le plan rejoué » jusqu'à l'évolution 16 g) montre la journée de deux façons, avec les
 *  mêmes données : « En relief », le site généré d'après les réglages
 *  (moteur/site.js), dessiné dans un canvas qu'on parcourt avec une caméra
 *  (direct-vue.js) ; « À plat », le plan dessiné de l'unité. La scène lit la
 *  journée (journeeLue) à l'heure rejouée : elle ne calcule rien.
 * ==========================================================================*/
/* « Plein écran » (évolution 19, retouche) : la scène prend toute la fenêtre — le menu et l'en-tête sont masqués ; le
 * bouton reste avec les commandes de la caméra, et Échap en sort. Ce n'est pas le plein écran du navigateur : la page
 * reste dans sa fenêtre. Quitter la page « En direct », ou passer « À plat », en sort aussi. */
function pleinEcran(actif) {
  const b = document.getElementById('direct-plein'), oui = !!actif && document.body.dataset.direct === 'relief' && document.body.dataset.sous === 'j-plan';
  if (document.body.classList.contains('direct-plein') === oui) return;
  document.body.classList.toggle('direct-plein', oui);
  if (b) { b.setAttribute('aria-pressed', String(oui)); b.textContent = oui ? 'Quitter le plein écran' : 'Plein écran';
    b.title = oui ? 'Quitter le plein écran : retrouver le menu et l’en-tête (Échap)' : 'Plein écran : masquer le menu et l’en-tête (Échap pour en sortir)'; }
  if (Sim.direct) Sim.direct.demander();
}
function initPleinEcran() {
  const b = document.getElementById('direct-plein'); if (!b) return;
  b.addEventListener('click', () => pleinEcran(!document.body.classList.contains('direct-plein')));
  // Échap sort du plein écran, avant tout autre effet (annuler un choix, fermer un panneau).
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !document.body.classList.contains('direct-plein') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); e.stopPropagation(); pleinEcran(false); b.focus();
  }, true);
  if (typeof MutationObserver === 'function') new MutationObserver(() => { if (document.body.classList.contains('direct-plein')) pleinEcran(true); })
    .observe(document.body, { attributes: true, attributeFilter: ['data-sous', 'data-direct'] });
}
/* « Disposer les zones » (évolution 20 b) : le panneau qui dit où va chaque zone, à la place de « En ce moment » tant qu'il
 * est ouvert. Il règle la disposition gardée avec les équipes : « Annuler » et « Rétablir » le suivent ; la scène se
 * redessine à chaque geste. Le bouton porte le nombre de choses que le site a à dire (une zone oubliée, en double…). */
function disposerLesZones(ouvert) {
  const b = document.getElementById('direct-disposer-btn'), oui = !!ouvert && document.body.dataset.direct === 'relief' && document.body.dataset.sous === 'j-plan';
  if (!b || document.body.classList.contains('direct-dispose') === oui) return;
  document.body.classList.toggle('direct-dispose', oui);
  b.setAttribute('aria-expanded', String(oui));
  // Le volet s'ouvre pour le panneau, le temps qu'il sert ; refermé, « En ce moment » retrouve son état.
  if (oui) { fermerAideDuDirect(); appliquerEnCeMoment(true); if (Sim.disposer) Sim.disposer.rendre(); } else majEnCeMoment();
  // « Annuler » et « Rétablir » suivent le panneau : ouverts sur ses gestes, refermés avec lui.
  majAnnuler();
}
function majDisposer() {
  const site = siteDeLaVue(), n = site && site.notes ? site.notes.length : 0, p = document.getElementById('dd-pastille'), b = document.getElementById('direct-disposer-btn');
  if (p) { p.hidden = !n; p.textContent = n ? String(n) : ''; }
  if (b) b.title = 'Disposer les zones : dire où va chaque zone, à côté de quoi' + (n ? ' — ' + n + (n > 1 ? ' choses à lire' : ' chose à lire') : '');
  if (Sim.disposer && document.body.classList.contains('direct-dispose')) Sim.disposer.rendre();
}
function initDisposer() {
  const b = document.getElementById('direct-disposer-btn'), hote = document.getElementById('dd-corps'), fermer = document.getElementById('dd-fermer');
  if (!b || !hote || !window.OrlyDirectDisposer || !window.OrlyDisposition) return;
  // Une zone porte le nom de son service ; la production, « FOOD ».
  const nom = id => (id === 'food' ? 'FOOD' : nomDeService(id));
  Sim.disposer = OrlyDirectDisposer.installer(hote, {
    site: siteDeLaVue, siteAuto: () => { const r = reglagesDuSite(); return r ? OrlySite.generer({ ...r, disposition: null }) : null; },
    reglee: () => !!(Sim.ateliers && Sim.ateliers.state.disposition),
    regler: (d, dit) => { if (Sim.ateliers) Sim.ateliers.regleDisposition(d, dit); }, nom });
  b.addEventListener('click', () => {
    const ouvrir = !document.body.classList.contains('direct-dispose');
    disposerLesZones(ouvrir);
    if (ouvrir) { const t = document.getElementById('dd-titre'); if (t) t.focus(); }
  });
  if (fermer) fermer.addEventListener('click', () => { disposerLesZones(false); b.focus(); });
  // Quitter la vue en relief, ou replier le volet, referme le panneau.
  if (typeof MutationObserver === 'function') new MutationObserver(() => {
    if (!document.body.classList.contains('direct-dispose')) return;
    if (document.body.dataset.direct !== 'relief' || document.body.dataset.sous !== 'j-plan' || document.body.classList.contains('sans-en-ce-moment')) disposerLesZones(false);
  }).observe(document.body, { attributes: true, attributeFilter: ['data-sous', 'data-direct', 'class'] });
  majDisposer();
}
/** Ce que le site lit des réglages (moteur/site.js) : les équipes, les chemins, les noms, les parts, qui partage la zone de qui, la disposition, où attend le chargement, qui a des rayonnages. */
function reglagesDuSite() {
  const at = Sim.ateliers; if (!at || !window.OrlySite) return null;
  const noms = Object.fromEntries(servicesDisponibles().map(x => [x.id, nomLisible(x.nom)]));
  const regime = Sim.reglages && Sim.reglages.etat ? Sim.reglages.etat.regime : undefined;
  // Qui partage la zone de qui (évolution 20 a) : les annexes rattachées, d'après le plan, et le réglage des fiches.
  return { ateliers: at.state.ateliers, parcours: at.state.parcours, noms, surfaces: at.state.surfaces, regime, parents: at.parentsDuSite(), partages: at.state.partages || null,
    disposition: at.state.disposition || null, attentes: at.state.attentes || null, rayonnages: at.state.rayonnages || null };
}
let siteGarde = null;
/** Le site généré d'après les réglages : le même objet tant que ni la journée, ni les noms, ni la règle de poste, ni les zones partagées, ni la disposition, ni la zone d'attente du chargement ne changent. */
function siteDeLaVue() {
  const at = Sim.ateliers, r = reglagesDuSite(); if (!r) return null;
  const cle = JSON.stringify([r.noms, r.regime || null, r.surfaces || null, r.ateliers.length, r.parents, r.partages, r.disposition, r.attentes, r.rayonnages]);
  if (siteGarde && siteGarde.r === at.resultat && siteGarde.cle === cle) return siteGarde.site;
  siteGarde = { r: at.resultat, cle, site: OrlySite.generer(r) };
  return siteGarde.site;
}
/** « En relief » ou « À plat ». Depuis l'évolution 23 (a), la page n'offre plus le choix : « En direct » s'ouvre toujours
 *  en relief ; la vue à plat (le plan dessiné de l'unité) ne s'ouvre que par son nom, dans « Aller à… ». */
function choisirVueDirect(mode) {
  const relief = mode !== 'plat';
  document.body.dataset.direct = relief ? 'relief' : 'plat';
  if (document.body.dataset.sous === 'j-plan') afficherTitre();
  if (relief) rendreDirect();
  // Caché pendant la vue en relief, le plan dessiné ne se repeint pas. Quand il revient, il se trace à l'heure courante
  // avant d'être montré (évolution 21 f) : jamais les chiffres de l'heure où on l'a quitté.
  else retracerLePlan();
}
/** Le plan dessiné, remis à l'écran : cadré s'il l'était, et tracé à l'heure rejouée du moment. */
function retracerLePlan() {
  if (cadreAuto) vueEnsemble();
  else { ajusterTextesPlan(); peindrePlanFlux(); }
}
function initDirect() {
  const hote = document.getElementById('direct');
  if (!hote || !window.OrlyDirectVue || !window.OrlySite) return;
  // La légende de la scène (prompt 45b g) n'est plus un coin à déplier sur la toile : elle est derrière le « ? » de la page,
  // dans son panneau à côté (#page-aide, section « j-plan »). Ses id restent : la tranche d'un chariot s'y écrit (`dire`).
  initPleinEcran();
  initDisposer();
  Sim.direct = OrlyDirectVue.creer(hote, {
    lire: () => { const x = lectureDirecte(), m = journeeMontree(); return { site: m.site, journee: m.j, t: Sim.vue && !Sim.vue.vide ? Sim.vue.t : null, selection,
      // Les ateliers réglés (leurs îlots, leur poste de travail) ; la lecture en cours (les personnes au travail bougent).
      ateliers: m.ateliers, lecture: !!(Sim.vue && Sim.vue.enMarche),
      // Ce que la journée dit à cette heure (la teinte des zones, le goulot du moment) ; le vol suivi.
      lu: x ? x.lu : null, suivi: suiviDirect() }; },
    choisir: id => choisirServiceDirect(id), suivre: vol => suivreVol(vol), annuler: () => annulerDirect(), revenue: () => rendreDirect(),
    // Ce qui travaille s'anime pendant la lecture ; la légende dit la tranche d'un chariot (50 repas, plus si la journée en compterait trop).
    enLecture: () => !!(Sim.vue && Sim.vue.enMarche),
    dire: x => { const el = document.getElementById('direct-tranche'); if (el) el.textContent = 'un chariot = ' + (x.tranche || OrlyDirectEtat.TRANCHE) + ' repas'; }
  });
  initLireDirect();
  choisirVueDirect('relief');
}

/* ---- La vue en direct : lire et agir (évolution 16 e) ----------------------------------------------------------
 *  La page ne calcule rien : direct-lire.js lit la journée (le résultat, les indicateurs, les réponses) ; la scène, la
 *  barre du temps et le panneau montrent la même lecture, à la même heure.
 * ---------------------------------------------------------------------------------------------------------------- */
let lectureGardee = null, volSuivi = null, annonceDirecte = null, essaiMontre = null;
/** Le nom de chaque service, comme la page l'écrit. */
const nomsDesServices = () => Object.fromEntries(servicesDisponibles().map(z => [z.id, nomLisible(z.nom)]));
/**
 * La journée que rejoue la scène (évolution 16 f) : la journée en cours ; ou, quand on a choisi « Référence » ou « Essai »,
 * celle de l'essai retenu — sa journée lue, son site, ses ateliers, tels qu'ils étaient quand on l'a retenu.
 * Rend { j, site, ateliers, noms, essai } (`essai` : « A », « B », ou null).
 */
function journeeMontree() {
  const d = essaiMontre && snaps[essaiMontre] && snaps[essaiMontre].direct;
  if (d) return { ...d, essai: essaiMontre };
  if (essaiMontre) essaiMontre = null;
  return { j: journeeLue(), site: siteDeLaVue(), ateliers: ateliersDeLaVue(), noms: nomsDesServices(), essai: null };
}
let ateliersGardes = null;
/**
 * Les équipes telles que la vue en direct les dessine : chacune avec son poste de travail — le sien, sinon celui que son
 * service donne à ses équipes (correction 21 c). La même liste tant que ni la journée ni les équipes ne changent : la vue
 * ne refait ses îlots que si elle change.
 */
function ateliersDeLaVue() {
  const at = Sim.ateliers; if (!at) return null;
  if (!at.state.postes || !at.ateliersDeLaVue) return at.state.ateliers;
  if (ateliersGardes && ateliersGardes.r === at.resultat && ateliersGardes.source === at.state.ateliers && ateliersGardes.cle === JSON.stringify(at.state.postes)) return ateliersGardes.liste;
  ateliersGardes = { r: at.resultat, source: at.state.ateliers, cle: JSON.stringify(at.state.postes), liste: at.ateliersDeLaVue() };
  return ateliersGardes.liste;
}
/** « Référence » (l'essai A) ou « Essai » (l'essai B) : la scène rejoue l'un ou l'autre, à la même heure ; le même choix revient à la journée en cours. */
function montrerEssai(cle) {
  essaiMontre = cle && cle !== essaiMontre && snaps[cle] && snaps[cle].direct ? cle : null;
  volSuivi = null;
  rendreDirect();
}
/** La lecture de la journée rejouée pour la vue en direct : gardée tant que la journée et les bornes du rejeu ne changent pas. */
function lectureDirecte() {
  const j = journeeMontree().j, v = Sim.vue;
  if (!j || !v || v.vide || !window.OrlyDirectLire) return null;
  if (lectureGardee && lectureGardee.j === j && lectureGardee.de === v.debut && lectureGardee.a === v.fin) return lectureGardee;
  const lu = OrlyDirectLire.lire(j, { de: v.debut, a: v.fin });
  lectureGardee = { j, de: v.debut, a: v.fin, lu, frise: OrlyDirectLire.frise(j, lu, v.debut, v.fin), suivis: new Map() };
  return lectureGardee;
}
/** Le vol suivi, lu dans la journée ; un vol qui n'y est plus n'est plus suivi. */
function suiviDirect() {
  const x = lectureDirecte();
  if (!x || volSuivi == null) return null;
  if (!x.suivis.has(volSuivi)) x.suivis.set(volSuivi, OrlyDirectLire.suivi(x.j, volSuivi));
  const s = x.suivis.get(volSuivi);
  if (!s) volSuivi = null;
  return s;
}
/** Un clic sur un chariot ou un avion suit son vol ; un second clic sur le même ne le suit plus. */
function suivreVol(vol) { volSuivi = vol === volSuivi ? null : vol; rendreDirect(); }
/** Un clic sur un service ouvre son détail dans le panneau : replié, le panneau se déplie. */
/** Le service choisi, s'il n'a aucune équipe ({ service, nom }) : il n'est pas dans la scène. Sinon null. */
function serviceSansEquipe() {
  if (!selection || ((Sim.ateliers && Sim.ateliers.state.ateliers) || []).some(a => a.service === selection)) return null;
  const z = servicesDisponibles().find(s => s.id === selection);
  return { service: selection, nom: z ? nomLisible(z.nom) : selection };
}
function choisirServiceDirect(id) {
  selectionner(id);
  if (selection) ouvrirEnCeMoment();
}
/** Échap : ne plus suivre le vol ; sinon, fermer le détail du service. Dit si quelque chose a été annulé. */
function annulerDirect() {
  if (volSuivi != null) { volSuivi = null; rendreDirect(); return true; }
  if (selection) { selectionner(selection); return true; }
  return false;
}
/** « Point suivant » : le prochain moment à regarder après l'heure rejouée — le début d'un goulot, un chargement en retard. */
function allerAuPointSuivant() {
  const x = lectureDirecte(), v = Sim.vue; if (!x || !v) return;
  const p = OrlyDirectLire.pointSuivant(x.lu, v.t); if (!p) return;
  v.pause(); v.allerA(p.t);
  const tous = [p, ...p.avec];
  annonceDirecte = { t: v.t, texte: OrlyDirectTemps.quand(p.t) + ' — ' + tous.slice(0, 2).map(q => q.texte).join(' ; ') + (tous.length > 2 ? ' ; et ' + (tous.length - 2) + (tous.length > 3 ? ' autres' : ' autre') : '') };
  rendreDirect();
}
/** La scène, la barre du temps, le panneau, le vol suivi et « Point suivant » : tous à l'heure rejouée. */
function rendreDirect() {
  if (Sim.direct) Sim.direct.rendre();
  if (document.body.dataset.direct !== 'relief') return;
  if (Sim.directTemps) Sim.directTemps.rendre();
  if (Sim.directPanneau) Sim.directPanneau.rendre();
  const x = lectureDirecte(), v = Sim.vue, t = v && !v.vide ? v.t : null;
  // « Point suivant » : sans moment à regarder après cette heure, le bouton se grise et le dit.
  const b = document.getElementById('direct-point');
  if (b) {
    const p = x && t != null ? OrlyDirectLire.pointSuivant(x.lu, t) : null, titre = p ? 'Aller à ' + OrlyDirectTemps.quand(p.t) + ' : ' + p.texte : 'Plus de moment à regarder après cette heure';
    if (b.disabled !== !p) b.disabled = !p;
    if (b.title !== titre) b.title = titre;
  }
  // L'annonce du point où l'on vient d'arriver : elle s'efface dès que l'heure bouge.
  const a = document.getElementById('direct-annonce');
  if (a) { if (annonceDirecte && annonceDirecte.t !== t) annonceDirecte = null; const texte = annonceDirecte ? annonceDirecte.texte : ''; if (a.textContent !== texte) a.textContent = texte; }
  // L'essai que rejoue la scène : dit sur la scène, avec de quoi revenir à la journée en cours.
  const essai = document.getElementById('direct-essai'), montre = journeeMontree().essai;
  if (essai && essai.dataset.essai !== String(montre)) {
    essai.dataset.essai = String(montre); essai.hidden = !montre;
    essai.innerHTML = montre ? '<span>La scène rejoue ' + (montre === 'A' ? 'la référence (l’essai A)' : 'l’essai (l’essai B)') + '.</span><button type="button" class="btn btn-mini" data-direct-essai="">Journée en cours</button>' : '';
  }
  // Le vol suivi : sa phrase reste sur la scène, même panneau replié.
  const bandeau = document.getElementById('direct-suivi'), suivi = suiviDirect();
  if (bandeau) {
    const html = suivi ? '<b>Vol suivi : ' + escDirect(suivi.vol) + '</b><span>' + escDirect(suivi.phrase) + '</span><button type="button" class="btn btn-mini" data-direct-nesuivre>Ne plus suivre (Échap)</button>' : '';
    if (bandeau.dataset.html !== html) { bandeau.dataset.html = html; bandeau.innerHTML = html; bandeau.hidden = !suivi; bandeau.classList.toggle('dp-critique', !!(suivi && suivi.enRetard)); }
  }
}
/** Un texte venu de l'unité (un numéro de vol, un nom de service), échappé avant d'entrer dans la page. */
const escDirect = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function initLireDirect() {
  const temps = document.getElementById('direct-temps'), panneau = document.getElementById('direct-panneau-corps'), point = document.getElementById('direct-point'), bandeau = document.getElementById('direct-suivi');
  const heure = () => (Sim.vue && !Sim.vue.vide ? Sim.vue.t : null);
  if (temps && window.OrlyDirectTemps) Sim.directTemps = OrlyDirectTemps.creer(temps, {
    lire: () => { const x = lectureDirecte(); return { frise: x ? x.frise : null, t: heure() }; },
    allerA: t => { if (Sim.vue) { Sim.vue.pause(); Sim.vue.allerA(t); } }
  });
  if (panneau && window.OrlyDirectPanneau) Sim.directPanneau = OrlyDirectPanneau.creer(panneau, {
    lire: () => {
      // Un service choisi sans aucune équipe n'est pas dans la scène : le panneau le dit, même sans journée à rejouer.
      const x = lectureDirecte(), t = heure(), sansEquipe = serviceSansEquipe(); if (!x || t == null) return sansEquipe ? { sansEquipe } : null;
      const m = journeeMontree(), noms = m.noms, etat = OrlyDirectEtat.etatA(x.j, t), tons = OrlyDirectLire.tonsA(x.lu, x.j, t);
      const detail = selection ? OrlyDirectLire.detail(x.lu, { ...x.j, args: { ...x.j.args, noms: { ...(x.j.args.noms || {}), ...noms } } }, selection, t) : null;
      // Sans service choisi : les cinq réponses, à l'heure rejouée (évolution 16 f).
      const questions = !detail && window.OrlyDirectQuestions
        ? OrlyDirectQuestions.rendu({ site: m.site, noms, etat, tons, selection, t, lu: x.lu, reponses: x.j.reponses, essais: essaisRetenus(), montre: m.essai }) : null;
      // Les chiffres cumulés jusqu'à cette heure (correction 23 h) : ceux de la bande de la vue à plat, avec ses mots —
      // lus dans la journée que rejoue la scène.
      const v = Sim.vue, cumul = window.OrlyPlanRejoue && x.j.r ? { quand: (v && v.debut < 0 && t >= 0 ? 'J ' : '') + MoteurProduction.hhmm(t),
        morceaux: OrlyPlanRejoue.morceaux(OrlyPlanRejoue.chiffresCumules(x.j.r, t)) } : null;
      return { site: m.site, etat, tons, noms, selection, detail, sansEquipe, questions, suivi: suiviDirect(), cumul };
    },
    choisir: id => choisirServiceDirect(id), retour: () => { if (selection) selectionner(selection); }, neSuivrePlus: () => { volSuivi = null; rendreDirect(); },
    essai: cle => montrerEssai(cle),
    enLecture: () => !!(Sim.vue && Sim.vue.enMarche)
  });
  if (point) point.addEventListener('click', allerAuPointSuivant);
  // La fiche des raccourcis (palette.js, commune avec la version 2, n'est pas touchée) : ici, sa rubrique « Le plan rejoué »
  // devient « En direct », avec les touches de la scène et de la barre du temps (évolution 16 g).
  const touche = k => '<kbd>' + escDirect(k) + '</kbd>', ou = '<span class="rac-ou">ou</span>';
  const RACCOURCIS_DIRECT = [[['Espace'], 'Lire la journée, ou la mettre en pause'], [['← → ↑ ↓', 'Z Q S D'], 'Sur la scène : déplacer la caméra'], [['A', 'E'], 'Sur la scène : tourner'],
    [['+', '−'], 'Zoomer, dézoomer'], [['0'], 'Tout voir'], [['← →'], 'Sur la barre du temps : déplacer l’heure d’un quart d’heure (Maj : une heure)'], [['Échap'], 'Ne plus suivre le vol ; fermer le détail du service']];
  if (typeof MutationObserver === 'function') new MutationObserver(l => {
    for (const m of l) for (const n of m.addedNodes) {
      if (!(n.nodeType === 1 && n.matches && n.matches('dialog.raccourcis'))) continue;
      const h = [...n.querySelectorAll('.rac-corps section > h3')].find(x => x.textContent === 'Le plan rejoué'), dl = h && h.parentNode.querySelector('dl');
      if (!h || !dl) continue;
      h.textContent = 'En direct';
      dl.innerHTML = RACCOURCIS_DIRECT.map(([k, quoi]) => '<div><dt>' + k.map(touche).join(ou) + '</dt><dd>' + escDirect(quoi) + '</dd></div>').join('');
    }
  }).observe(document.body, { childList: true });
  if (bandeau) bandeau.addEventListener('click', e => { if (e.target.closest('[data-direct-nesuivre]')) { volSuivi = null; rendreDirect(); } });
  const essai = document.getElementById('direct-essai');
  if (essai) essai.addEventListener('click', e => { if (e.target.closest('[data-direct-essai]')) montrerEssai(null); });
  // Échap annule : le vol suivi d'abord, puis le détail du service — hors d'un champ, d'une fenêtre.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || document.body.dataset.sous !== 'j-plan' || document.body.dataset.direct !== 'relief' || editMode || saisieTexte(e.target) || document.querySelector('dialog[open]')) return;
    if (annulerDirect()) e.preventDefault();
  });
}

/* Correction 23 (a) : quand la journée de vols change, l'heure rejouée revenait à son départ. Elle garde maintenant
 * l'heure que l'utilisateur a choisie (`heureVoulue` : celle qu'il regardait, si ce n'est pas celle que la page avait
 * placée, `heurePlacee`), tant que la nouvelle journée la contient ; sinon — ou sans choix — l'heure d'ouverture, comme
 * avant, et le choix revient dès qu'une journée le contient. Un autre programme importé repart de zéro. */
let journeeRelue = null, heurePlacee = null, heureVoulue = null;
function placerAuPic(regardee) {
  const v = Sim.vue, r = Sim.ateliers && Sim.ateliers.resultat, DL = window.OrlyDirectLire;
  const cle = [Sim.dataCourante, Sim.jourVols];
  if (journeeRelue && journeeRelue[0] === cle[0] && journeeRelue[1] === cle[1]) return;
  heureVoulue = !DL || !DL.heureChoisie || !journeeRelue || journeeRelue[0] !== cle[0] ? null : DL.heureChoisie(heureVoulue, regardee, heurePlacee);
  journeeRelue = cle;
  if (!v || v.vide || !r || !r.ok || !window.OrlyIndicateurs || !window.OrlyChargeVue) return;
  // À l'ouverture : le moment où le premier goulot du jour commence à coincer ; sans goulot, le pic de travail (évolution 16 e).
  const lue = journeeLue(), goulot = lue && window.OrlyDirectLire ? OrlyDirectLire.lire(lue, { de: v.debut, a: v.fin }).ouverture : null;
  const ouverture = goulot != null && goulot >= v.debut && goulot <= v.fin ? goulot : OrlyPlanRejoue.heureDuPic(fluxDuResultat(r).k, OrlyChargeVue.creneauxDuService, OrlyIndicateurs.pic);
  const t = DL && DL.heureAMontrer ? DL.heureAMontrer(heureVoulue, { debut: v.debut, fin: v.fin }, ouverture) : ouverture;
  if (t != null && t >= v.debut && t <= v.fin) { v.allerA(t); heurePlacee = v.t; }
}

/* ==========================================================================
 *  HEURES SUPPLÉMENTAIRES (banc d'essai, évolution 2 — docs/BANC_ESSAI.md)
 *  Une règle de calcul, rangée avec le barème (ory-modele-v1) : une équipe qui
 *  n'a pas fini à la fin de sa présence reste, jusqu'au plafond par personne.
 *  Elle se règle dans « Réglages de la simulation » ; ce qu'elle coûte se lit
 *  dans la Synthèse, par service et par équipe. Désactivée, rien ne se montre.
 * ==========================================================================*/
const HEURES_SUP_DEFAUT={actif:false,plafond:180};
/* Évolution 55 (c), décision du chef de projet : une équipe finit le lot qu'elle a commencé, dans la limite de 3 h de plus
 * par personne. Une unité neuve naît avec ce réglage coché (`naissanceDuModele`) ; une sauvegarde qui ne l'a pas, ou l'a
 * décoché, se relit telle quelle : décoché (HEURES_SUP_DEFAUT, reglages.js inchangé). */
const HEURES_SUP_NEUVE={actif:true,plafond:180};
/** Le modèle d'une unité neuve, tel qu'il s'écrit (ory-modele-v1) : les défauts, et les heures sup permises. */
const modeleNe=()=>window.OrlyReglages?OrlyReglages.valider({heuresSup:{...HEURES_SUP_NEUVE}}):null;
const heuresSup=()=>(Sim.reglages&&Sim.reglages.etat.heuresSup)||HEURES_SUP_DEFAUT;
/** « 3 », « 2,5 » : des heures écrites à la française, sans zéro inutile. */
const heuresFr=m=>String(Math.round(m/60*100)/100).replace('.',',');
function reglerHeuresSup(e){
  const t=e.target;if(!Sim.reglages)return;
  if(t.matches('[data-hs-actif]')){
    Sim.reglages.changer(()=>{Sim.reglages.etat.heuresSup={...heuresSup(),actif:t.checked};},
      // Évolution 37 : une notification dit ce qui a changé en moins de douze mots.
      t.checked?'Heures supplémentaires permises, jusqu’à '+heuresFr(heuresSup().plafond)+' h par personne.':'Heures supplémentaires désactivées : chaque équipe part à son heure.');
  }else if(t.matches('[data-hs-plafond]')){
    const v=+String(t.value).replace(',','.');
    if(t.value===''||!Number.isFinite(v)||v<0||v>12){refuserAuChamp(t,'Plafond attendu : de 0 à 12 h par personne.');renderReglageHeuresSup(true);return;}
    Sim.reglages.changer(()=>{Sim.reglages.etat.heuresSup={...heuresSup(),plafond:Math.round(v*60)};},
      'Plafond des heures supplémentaires : '+heuresFr(Math.round(v*60))+' h par personne.');
  }
}
/* Le réglage, dans « Réglages de la simulation », après le matériel. */
function renderReglageHeuresSup(force){
  const apres=document.getElementById('rg-sim-materiel');if(!apres||!Sim.reglages)return;
  let box=document.getElementById('rg-sim-heures-sup');
  if(!box){
    box=document.createElement('div');box.className='panneau rg-sim-heures-sup';box.id='rg-sim-heures-sup';box.dataset.sous='rg-simulation';
    apres.after(box);box.addEventListener('change',reglerHeuresSup);
  }
  // On ne redessine pas sous les doigts de quelqu'un qui tape le plafond.
  if(!force&&box.contains(document.activeElement)&&document.activeElement.matches('input[type=number]'))return;
  const hs=heuresSup();
  box.innerHTML='<div class="titre-aide"><h3>Heures supplémentaires</h3><details class="aide">'
    +'<summary aria-label="Comment les heures supplémentaires sont comptées">?</summary>'
    +'<span class="aide-corps">Une équipe dont le travail n’est pas fini à la fin de sa présence reste, au plus le plafond par personne, '
    +'au lieu de laisser ses commandes hors poste. On ne la paie pas à attendre : elle finit le lot commencé, puis ne fait que les lots '
    +'déjà prêts, et part dès qu’elle devrait attendre (son amont, une mise à disposition, du matériel). Une plonge finit les vols déjà '
    +'dans un tunnel et n’en commence pas d’autre. Ni une mise à disposition ni une équipe hors tunnel n’en font. L’effectif calculé ne '
    +'change pas : il se calcule sur la présence, jamais sur la présence et le plafond.</span></details></div>'
    +'<label class="chk chk-mini"><input type="checkbox" data-hs-actif'+(hs.actif?' checked':'')+'><span>Une équipe qui n’a pas fini reste en heures supplémentaires</span></label>'
    +'<label class="at-inline-champ">Plafond par personne et par jour <span class="champ-unite"><input type="number" min="0" max="12" step="0.25" value="'+(hs.plafond/60)+'"'
    +' data-hs-plafond aria-label="Plafond des heures supplémentaires, en heures par personne"'+(hs.actif?'':' disabled')+'><span class="unite">h</span></span></label>'
    // PROMPT 45d : dans « Réglages » (reglages-page.js), une phrase d'état garde moins de douze mots (`data-rs-coupe` : ceux
    // qui restent ; négatif, les derniers) ; la phrase entière passe derrière le « ? » de la page. Sans ce module, rien ne change.
    +(hs.actif?'<p class="mini-note"><span data-rs-coupe="-7">Avec la présence par défaut ('+heuresFr(Sim.reglages.etat.regime.presence)+' h, pauses comprises), une personne travaille au plus '
      +heuresFr(Sim.reglages.etat.regime.presence+hs.plafond)+' h.</span> Ce que chaque service fait en plus se lit dans la Synthèse.</p>'
      :'<p class="mini-note" data-rs-coupe="10">Désactivées : une équipe part à la fin de sa présence, et ce qu’elle n’a pas fini reste hors poste.</p>');
}
/* Dans « Détails » : les heures sup de la journée, par service et par équipe, en heures × personnes (heuresSupPersonnes).
 * Une plonge par vol n'en fait plus (évolution 18 : elle passe le relais, ou s'arrête) : elle n'y est pas. */
function renderHeuresSup(r){
  // Évolution 15 b : le détail des heures sup quitte la Synthèse pour « Détails ».
  const sec=zonePage('journee-details');if(!sec)return;
  let box=document.getElementById('bilan-heures-sup');
  if(!heuresSup().actif||!r||!r.ok){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.className='panneau panneau-heures-sup';box.id='bilan-heures-sup';sec.appendChild(box);}
  const noms=Object.fromEntries(servicesDisponibles().map(x=>[x.id,x.nom]));
  const hsp=a=>Number.isFinite(a.heuresSupPersonnes)?a.heuresSupPersonnes:(+a.personnes||0)*a.heuresSup;
  const equipes=(r.ateliers||[]).filter(a=>a.heuresSup>0);
  const parService=new Map();
  for(const a of equipes){const l=parService.get(a.service)||{total:0,equipes:[]};l.total+=hsp(a);l.equipes.push(a);parService.set(a.service,l);}
  // Toute l'équipe reste (personnes × heures sup) ; ou seulement les personnes de certains tunnels (une plonge).
  const detail=a=>Math.abs(hsp(a)-(+a.personnes||0)*a.heuresSup)<1e-6?(+a.personnes||0)+' pers. × '+escapeHTML(dl(a.heuresSup))
    :escapeHTML(dl(hsp(a)))+' (les personnes des tunnels qui finissent un vol ; la dernière part '+escapeHTML(dl(a.heuresSup))+' après sa présence)';
  const lignes=[...parService].sort((x,y)=>y[1].total-x[1].total);
  const total=lignes.reduce((n,[,l])=>n+l.total,0),dl=MoteurProduction.dureeLisible;
  box.innerHTML='<h3>Heures supplémentaires</h3>'
    +(lignes.length?'<p class="mini-note">'+escapeHTML(dl(total))+' en tout, plafond '+heuresFr(heuresSup().plafond)+' h par personne. Par service : les heures sup de chaque personne restée, additionnées.</p>'
      +'<div class="table-scroll"><table class="svc-table hs-table"><thead><tr><th scope="col">Service</th><th scope="col" class="num">Heures sup</th><th scope="col">Équipes</th></tr></thead><tbody>'
      +lignes.map(([id,l])=>'<tr data-hs-service="'+escapeHTML(id)+'"><th scope="row">'+escapeHTML(noms[id]||nomDeService(id))+'</th><td class="num">'+escapeHTML(dl(l.total))+'</td><td>'
        +l.equipes.map(a=>escapeHTML(a.nom)+' : '+detail(a)).join('<br>')+'</td></tr>').join('')
      +'</tbody></table></div>'
    :'<p class="mini-note">Aucune : chaque équipe finit dans sa présence.</p>');
}

/* ==========================================================================
 *  ORDRE SOUPLE (banc d'essai, correction 6 — docs/BANC_ESSAI.md § 8)
 *  Une règle de calcul, rangée avec le barème (ory-modele-v1), désactivée par
 *  défaut : quand le lot suivant d'une équipe n'est pas prêt, elle prend le
 *  premier lot prêt de sa liste. Une équipe peut avoir la sienne (sa fiche,
 *  `ordreSouple` dans ory-ateliers-v1).
 * ==========================================================================*/
const ordreSouple=()=>!!(Sim.reglages&&Sim.reglages.etat.ordreSouple&&Sim.reglages.etat.ordreSouple.actif);
function reglerOrdreSouple(e){
  const t=e.target;if(!Sim.reglages||!t.matches('[data-os-actif]'))return;
  Sim.reglages.changer(()=>{Sim.reglages.etat.ordreSouple={actif:t.checked};},
    t.checked?'Ordre souple : un lot prêt n’attend plus un lot en retard.':'Ordre strict : chaque équipe suit l’ordre de sa liste.');
}
/* Le réglage, dans « Réglages de la simulation », après les heures supplémentaires et les renforts. */
function renderReglageOrdre(){
  const apres=document.getElementById('rg-sim-renforts')||document.getElementById('rg-sim-heures-sup');if(!apres||!Sim.reglages||!Sim.ateliers)return;
  let box=document.getElementById('rg-sim-ordre');
  if(!box){
    box=document.createElement('div');box.className='panneau rg-sim-ordre';box.id='rg-sim-ordre';box.dataset.sous='rg-simulation';
    apres.after(box);box.addEventListener('change',reglerOrdreSouple);
  }
  const on=ordreSouple(),propres=(Sim.ateliers.state.ateliers||[]).filter(a=>typeof a.ordreSouple==='boolean');
  const autres=propres.filter(a=>a.ordreSouple!==on);
  box.innerHTML='<div class="titre-aide"><h3>Ordre des lots</h3><details class="aide">'
    +'<summary aria-label="Comment l’ordre souple choisit le lot suivant">?</summary>'
    +'<span class="aide-corps">Une équipe fait ses lots dans l’ordre de sa liste. Si le lot suivant attend son amont (ou une mise à disposition), '
    +'les suivants attendent aussi, même prêts. En ordre souple, elle prend le premier lot prêt de sa liste, puis revient aux autres quand ils le sont ; '
    +'l’ordre de la liste reste la priorité entre lots prêts, et les commandes réunies par « + » restent ensemble. Aucun lot prêt : elle attend '
    +'le premier qui le devient.</span></details></div>'
    +'<label class="chk chk-mini"><input type="checkbox" data-os-actif'+(on?' checked':'')+'><span>Un lot prêt n’attend pas un lot en retard (ordre souple)</span></label>'
    // PROMPT 45d : une phrase d'état garde moins de douze mots dans « Réglages » (`data-rs-coupe`, reglages-page.js).
    +'<p class="mini-note">'+(on?'Toutes les équipes, sauf celles réglées autrement dans leur fiche.':'<span data-rs-coupe="11">Désactivé : chaque équipe fait ses lots dans l’ordre de sa liste, sauf celles réglées autrement dans leur fiche.</span>')
    +(autres.length?' <span data-rs-coupe="11">Réglée'+(autres.length>1?'s':'')+' autrement : '+autres.map(a=>escapeHTML(a.nom)).join(', ')+'.</span>':'')+'</p>';
}

/* ==========================================================================
 *  RENFORTS (banc d'essai, évolution 5 — docs/BANC_ESSAI.md)
 *  Une équipe qui a fini tous ses lots avant la fin de sa présence prête ses
 *  personnes à une équipe encore au travail. La règle de calcul se range avec
 *  le barème (ory-modele-v1) ; qui peut aider qui, service par service, avec
 *  les cases (ory-ateliers-v1, `polyvalence`). Ce qui a été prêté se lit dans
 *  la Synthèse. Désactivés, rien ne se montre.
 * ==========================================================================*/
const RENFORTS_DEFAUT={actif:false,efficacite:0.8,efficaciteAutreService:0.6,delai:10,versHeuresSup:false};
const renforts=()=>({...RENFORTS_DEFAUT,...((Sim.reglages&&Sim.reglages.etat.renforts)||{})});
const nombreFr=x=>String(Math.round(x*100)/100).replace('.',',');
const RENFORTS_CHAMPS={
  efficacite:{min:0,max:2,texte:'Efficacité d’un renfort du même service',unite:'pers.'},
  efficaciteAutreService:{min:0,max:2,texte:'Efficacité d’un renfort d’un autre service',unite:'pers.'},
  delai:{min:0,max:240,texte:'Délai d’arrivée d’un renfort',unite:'min'}
};
const renfortsOuverts=new Set();   // les services dont on règle la polyvalence (dépliés)
/** Les services qui prêtent (une équipe à la main ou au robot) et ceux qui peuvent recevoir (et le handling 24 h/24). */
function servicesRenforts(){
  const at=(Sim.ateliers&&Sim.ateliers.state.ateliers)||[];
  const preparent=new Set(at.filter(a=>a.type==='manuel'||a.type==='robot').map(a=>a.service));
  const recoivent=new Set([...preparent,...at.filter(a=>a.type==='handling'&&a.handling24h===true).map(a=>a.service)]);
  const ordre=servicesDisponibles().map(s=>s.id),rang=id=>{const i=ordre.indexOf(id);return i<0?999:i;};
  const trier=l=>[...l].sort((x,y)=>rang(x)-rang(y)||String(x).localeCompare(String(y)));
  // Un robot ou un handling 24 h/24 ne reçoit de renfort que si son service est coché, même le sien ou une annexe.
  const genres=new Map();
  for(const a of at){const g=a.type==='robot'?'robot':a.type==='handling'&&a.handling24h===true?'handling 24 h/24':null;
    if(g){if(!genres.has(a.service))genres.set(a.service,[]);if(!genres.get(a.service).includes(g))genres.get(a.service).push(g);}}
  return {preteurs:trier(preparent),cibles:trier(recoivent),manuels:new Set(at.filter(a=>a.type==='manuel').map(a=>a.service)),
    machines:new Set(genres.keys()),genres};
}
/** Ce qu'un service aide toujours, coché et grisé : lui-même et ses annexes, quand il n'y a rien d'autre à y ouvrir (ni robot, ni handling).
 *  Avec un robot ou un handling 24 h/24, leurs équipes à la main restent toujours aidées ; la case ouvre aussi les machines. */
function aideToujours(s,c,machines){return polyvalenceParDefaut(s).includes(c)&&!machines.has(c);}
/** Le nom d'un service dans la liste de ceux qu'on aide : le sien ou une annexe, ce sont ses machines qu'on ouvre. */
function nomAide(s,c,genres){return polyvalenceParDefaut(s).includes(c)&&genres.has(c)?nomDeService(c)+' ('+genres.get(c).join(', ')+')':nomDeService(c);}
/** Ce qu'un service peut aider sans choix saisi : le sien et ses annexes. */
function polyvalenceParDefaut(service){
  const f=OrlyJournee.famillesDeLUnite(servicesDisponibles(),zonesDuPlan());
  return [service,...(f[service]||[])];
}
function reglerRenforts(e){
  const t=e.target;if(!Sim.reglages)return;
  if(t.matches('[data-rf-actif]')){
    Sim.reglages.changer(()=>{Sim.reglages.etat.renforts={...renforts(),actif:t.checked};},
      t.checked?'Renforts permis : une équipe qui a fini va aider.':'Renforts désactivés : une équipe qui a fini reste à son poste.');
  }else if(t.matches('[data-rf-sup]')){
    Sim.reglages.changer(()=>{Sim.reglages.etat.renforts={...renforts(),versHeuresSup:t.checked};},
      t.checked?'Un renfort peut rester en heures supplémentaires.':'Un renfort repart à la fin de sa présence.');
  }else if(t.matches('[data-rf]')){
    const k=t.dataset.rf,c=RENFORTS_CHAMPS[k],v=+String(t.value).replace(',','.');
    if(t.value===''||!Number.isFinite(v)||v<c.min||v>c.max){refuserAuChamp(t,c.texte+' : de '+c.min+' à '+c.max+' '+c.unite);renderReglageRenforts(true);return;}
    Sim.reglages.changer(()=>{Sim.reglages.etat.renforts={...renforts(),[k]:k==='delai'?Math.round(v):Math.round(v*100)/100};},
      c.texte+' : '+(k==='delai'?Math.round(v)+' min.':nombreFr(v)+' personne.'));
  }else if(t.matches('[data-rf-cible]')){
    // Son propre service (et ses annexes sans robot ni handling) est toujours aidé : la liste ne garde que les autres,
    // plus ce qu'une sauvegarde d'avant y avait coché.
    const tr=t.closest('[data-rf-service]'),s=tr.dataset.rfService,cases=[...tr.querySelectorAll('[data-rf-cible]')],{genres}=servicesRenforts();
    const grises=new Set(cases.filter(x=>x.disabled).map(x=>x.dataset.rfCible));
    const avant=((Sim.ateliers.state.polyvalence||{})[s]||[]).filter(x=>grises.has(x));
    const liste=avant.concat(cases.filter(x=>x.checked&&!x.disabled).map(x=>x.dataset.rfCible));
    // Évolution 37 : la notification dit la case qui a changé (moins de douze mots) ; les autres se lisent cochées.
    Sim.ateliers.changer(()=>{const st=Sim.ateliers.state,p={...(st.polyvalence||{})};
      if(liste.length)p[s]=liste;else delete p[s];
      if(Object.keys(p).length)st.polyvalence=p;else delete st.polyvalence;},
      '« '+nomDeService(s)+' » '+(t.checked?'aide aussi ':'n’aide plus ')+nomAide(s,t.dataset.rfCible,genres)+'.');
  }
}
function revenirPolyvalence(e){
  const b=e.target.closest('[data-rf-defaut]');if(!b||!Sim.ateliers)return;
  const s=b.closest('[data-rf-service]').dataset.rfService;
  Sim.ateliers.changer(()=>{const st=Sim.ateliers.state,p={...(st.polyvalence||{})};delete p[s];
    if(Object.keys(p).length)st.polyvalence=p;else delete st.polyvalence;},'Renforts de « '+nomDeService(s)+' » : son service et ses annexes.');
}
/* Le réglage, dans « Réglages de la simulation », après les heures supplémentaires. */
function renderReglageRenforts(force){
  const apres=document.getElementById('rg-sim-heures-sup');if(!apres||!Sim.reglages||!Sim.ateliers)return;
  let box=document.getElementById('rg-sim-renforts');
  if(!box){
    box=document.createElement('div');box.className='panneau rg-sim-renforts';box.id='rg-sim-renforts';box.dataset.sous='rg-simulation';
    apres.after(box);box.addEventListener('change',reglerRenforts);box.addEventListener('click',revenirPolyvalence);
    box.addEventListener('toggle',e=>{const tr=e.target.closest&&e.target.closest('[data-rf-service]');if(!tr)return;
      if(e.target.open)renfortsOuverts.add(tr.dataset.rfService);else renfortsOuverts.delete(tr.dataset.rfService);},true);
  }
  // On ne redessine pas sous les doigts de quelqu'un qui tape une valeur.
  if(!force&&box.contains(document.activeElement)&&document.activeElement.matches('input[type=number]'))return;
  const rf=renforts(),poly=(Sim.ateliers.state.polyvalence)||{},{preteurs,cibles,machines,manuels,genres}=servicesRenforts();
  const champ=k=>{const c=RENFORTS_CHAMPS[k];return '<div><label class="at-inline-champ">'+escapeHTML(c.texte)+' <span class="champ-unite"><input type="number" min="'+c.min+'" max="'+c.max+'" step="'+(k==='delai'?1:0.05)+'" value="'+rf[k]+'"'
    +' data-rf="'+k+'" aria-label="'+escapeHTML(c.texte+', en '+(k==='delai'?'minutes':'personne'))+'"'+(rf.actif?'':' disabled')+'><span class="unite">'+c.unite+'</span></span></label></div>';};
  const range=window.OrlyReglagesPage||null;   // « Réglages » en liste et fiche (évolution 23 e, PROMPT 45d)
  const ligne=s=>{
    // Toujours : son propre service, et ses annexes (pour leurs équipes à la main) ; la liste en ajoute d'autres. Le sien
    // ou une annexe qui a un robot ou un handling 24 h/24 : ses équipes à la main cochées et grisées, et une case pour ses machines.
    const saisie=Array.isArray(poly[s])?poly[s]:[],famille=polyvalenceParDefaut(s),toujours=c=>aideToujours(s,c,machines);
    const autres=saisie.filter(c=>!famille.includes(c)||machines.has(c));
    const resume=(famille.length>1?'Son service et ses annexes':'Son service')+(autres.length?', et : '+autres.map(c=>nomAide(s,c,genres)).join(', '):'');
    const titre=c=>(toujours(c)?(c===s?'Toujours : son propre service':'Toujours : une annexe de son service')
      :famille.includes(c)?(c===s?'Son propre service':'Une annexe')+' : cochée, ses renforts vont aussi à '+(genres.get(c)||[]).join(' et à ')+' ; décochée, à ses équipes à la main seulement':'');
    const coche=(attrs,lib,t,oui,gris)=>'<label class="chk chk-mini"'+(t?' title="'+escapeHTML(t)+'"':'')+'><input type="checkbox" '+attrs+(oui?' checked':'')+(gris?' disabled':'')+'><span>'+escapeHTML(lib)+'</span></label>';
    const cases=c=>famille.includes(c)&&machines.has(c)
      ?(manuels.has(c)?coche('data-rf-main="'+escapeHTML(c)+'"',nomDeService(c)+' · à la main',c===s?'Toujours : les équipes à la main de son propre service':'Toujours : les équipes à la main d’une annexe',true,true):'')
        +coche('data-rf-cible="'+escapeHTML(c)+'"',nomDeService(c)+' · '+genres.get(c).join(', '),titre(c),saisie.includes(c),false)
      :coche('data-rf-cible="'+escapeHTML(c)+'"',nomDeService(c),titre(c),toujours(c)||saisie.includes(c),toujours(c));
    const corps='<div class="rf-cibles">'+cibles.map(cases).join('')+'</div>'
      +(saisie.length?'<button type="button" class="btn btn-sm" data-rf-defaut>Revenir au défaut</button>':'');
    // Dans « Réglages » (PROMPT 45d), rien ne se replie : les cases de la rangée se lisent tout de suite ; ce que disait
    // la ligne repliée (`resume`) — les cases cochées le montrent — reste écrit pour un lecteur d'écran. Sans ce module, le
    // repli d'avant.
    return '<tr data-rf-service="'+escapeHTML(s)+'"><th scope="row">'+escapeHTML(nomDeService(s))+'</th><td>'
      +(range?'<span class="sr-only rf-resume">'+escapeHTML(resume)+'</span>'+corps:'<details'+(renfortsOuverts.has(s)?' open':'')+'><summary>'+escapeHTML(resume)+'</summary>'+corps+'</details>')+'</td></tr>';
  };
  // Les efficacités, le délai et les heures supplémentaires d'un renfort sont des réglages rares : dans « Réglages » en
  // liste et fiche (évolution 23 e), ils viennent à la fin, sous « Réglages avancés » ; sinon à leur place d'avant.
  const rares='<div class="rf-champs">'+champ('efficacite')+champ('efficaciteAutreService')+champ('delai')
    +'<label class="chk chk-mini"><input type="checkbox" data-rf-sup'+(rf.versHeuresSup?' checked':'')+(rf.actif?'':' disabled')+'><span>Un renfort peut rester en heures supplémentaires'
    +(heuresSup().actif?'':' (quand elles sont permises)')+'</span></label></div>';
  box.innerHTML='<div class="titre-aide"><h3>Renforts</h3><details class="aide">'
    +'<summary aria-label="Comment les renforts sont comptés">?</summary>'
    +'<span class="aide-corps">Une équipe qui a fini tous ses lots avant la fin de sa présence ne reste pas inactive : ses personnes vont aider l’équipe '
    +'qui risque de dépasser sa présence et dont les commandes partent le plus tôt, jusqu’à la fin de leur propre présence. Une équipe qui attend un lot '
    +'en amont ne prête personne. Un renfort compte pour une fraction de personne, commence après son délai d’arrivée, garde ses pauses ; vers un robot, '
    +'il compte pour le minimum qui le fait tourner ; vers le handling 24 h/24, c’est un chauffeur de plus. Une équipe ne reçoit pas plus de renforts '
    +'que ses postes de travail (dans sa fiche). Jamais vers une mise à disposition.</span></details></div>'
    +'<label class="chk chk-mini"><input type="checkbox" data-rf-actif'+(rf.actif?' checked':'')+'><span>Une équipe qui a fini va aider une équipe qui n’a pas fini</span></label>'
    +(range?'':rares)
    // PROMPT 45d : dans « Réglages » (reglages-page.js), une phrase d'explication de douze mots ou plus au plus par section,
    // une phrase d'état de moins de douze mots (`data-rs-coupe`) ; le reste passe derrière le « ? » de la page.
    +(rf.actif?'<h4>Qui peut aider qui</h4><p class="mini-note">Un service aide toujours le sien et ses annexes, pour leurs équipes à la main (cochés et grisés). '
      +'<span data-rs-coupe="6">Cochez pour ajouter un autre service, un robot — le sien compris —, ou le handling (permis de conduire) ; une plonge ne va vers une zone alimentaire que cochée ici.</span></p>'
      +(preteurs.length?'<div class="table-scroll"><table class="svc-table rf-table"><thead><tr><th scope="col">Service</th><th scope="col">Peut aider</th></tr></thead><tbody>'
        +preteurs.map(ligne).join('')+'</tbody></table></div>':'<p class="mini-note">Aucune équipe qui prépare : personne à prêter.</p>')
      :'<p class="mini-note" data-rs-coupe="10">Désactivés : une équipe qui a fini reste à son poste jusqu’à la fin de sa présence.</p>')
    +(range?range.avance('renforts',rares):'');
}
/* Dans la Synthèse : qui a aidé qui, et combien de temps (minutes-personne, délai d'arrivée compris). */
function renderRenforts(r){
  // Évolution 15 b : le détail des renforts quitte la Synthèse pour « Détails ».
  const sec=zonePage('journee-details');if(!sec)return;
  let box=document.getElementById('bilan-renforts');
  if(!renforts().actif||!r||!r.ok||!Array.isArray(r.renforts)){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.className='panneau panneau-renforts';box.id='bilan-renforts';sec.appendChild(box);}
  const eq=new Map((r.ateliers||[]).map(a=>[a.id,a])),dl=MoteurProduction.dureeLisible;
  const total=r.renforts.reduce((n,p)=>n+p.minutes,0),sup=(r.ateliers||[]).reduce((n,a)=>n+(a.renfortsHeuresSup||0),0);
  const cellule=id=>{const a=eq.get(id)||{};return escapeHTML(a.nom||id)+'<br><span class="mini-note">'+escapeHTML(nomDeService(a.service||''))+'</span>';};
  box.innerHTML='<h3>Renforts</h3>'
    +(r.renforts.length?'<p class="mini-note">Temps prêté en tout : '+escapeHTML(dl(total))+(sup>0?', dont '+escapeHTML(dl(sup))+' en heures supplémentaires':'')
      +'. En minutes-personne, du départ du renfort à son retour, hors de ses pauses.</p>'
      +'<div class="table-scroll"><table class="svc-table rf-bilan"><thead><tr><th scope="col">Équipe qui aide</th><th scope="col">Équipe aidée</th><th scope="col" class="num">Temps prêté</th></tr></thead><tbody>'
      +r.renforts.map(p=>'<tr data-rf-de="'+escapeHTML(p.de)+'" data-rf-vers="'+escapeHTML(p.vers)+'"><td>'+cellule(p.de)+'</td><td>'+cellule(p.vers)+'</td><td class="num">'+escapeHTML(dl(p.minutes))+'</td></tr>').join('')
      +'</tbody></table></div>'
    :'<p class="mini-note">Aucun : aucune équipe qui a fini ne peut aider une équipe en retard.</p>');
}

/* ==========================================================================
 *  REPAS SPÉCIAUX PAR CABINE (banc d'essai, évolution 7 — docs/BANC_ESSAI.md)
 *  Pour un service, les cabines dont il prépare les SPML (`spmlCabines`,
 *  rangé avec les cases, ory-ateliers-v1) : un vol n'entre dans sa commande
 *  X/SPML que s'il a un repas spécial de l'une d'elles. Sans réglage, toutes.
 * ==========================================================================*/
const CABINES_SPML=['BC','PC','YC'];
/** Les services qui préparent une commande de repas spéciaux, et ceux déjà réglés. */
function servicesSpml(){
  const st=(Sim.ateliers&&Sim.ateliers.state)||{},ids=new Set(Object.keys(st.spmlCabines||{}));
  for(const a of (st.ateliers||[]))if((a.type==='manuel'||a.type==='robot')&&(a.lots||[]).some(l=>(Array.isArray(l)?l:(l&&l.classes)||[]).some(c=>/\/SPML$/.test(c))))ids.add(a.service);
  const ordre=servicesDisponibles().map(s=>s.id),rang=id=>{const i=ordre.indexOf(id);return i<0?999:i;};
  return [...ids].sort((x,y)=>rang(x)-rang(y)||String(x).localeCompare(String(y)));
}
function reglerSpml(e){
  const t=e.target;if(!t.matches('[data-spml-cabine]')||!Sim.ateliers)return;
  const tr=t.closest('[data-spml-service]'),s=tr.dataset.spmlService;
  const liste=CABINES_SPML.filter(c=>tr.querySelector('[data-spml-cabine='+c+']').checked);
  Sim.ateliers.changer(()=>{const st=Sim.ateliers.state,m={...(st.spmlCabines||{})};
    if(liste.length===CABINES_SPML.length)delete m[s];else m[s]=liste;
    if(Object.keys(m).length)st.spmlCabines=m;else delete st.spmlCabines;},
    '« '+nomDeService(s)+' » prépare les repas spéciaux '+(liste.length===CABINES_SPML.length?'de toutes les cabines.':liste.length?'de : '+liste.join(', ')+'.':'d’aucune cabine.'));
}
/* Le réglage, dans « Réglages de la simulation », après les renforts. */
function renderReglageSpml(){
  const apres=document.getElementById('rg-sim-renforts');if(!apres||!Sim.ateliers)return;
  let box=document.getElementById('rg-sim-spml');
  if(!box){box=document.createElement('div');box.className='panneau rg-sim-spml';box.id='rg-sim-spml';box.dataset.sous='rg-simulation';
    apres.after(box);box.addEventListener('change',reglerSpml);}
  const reglage=Sim.ateliers.state.spmlCabines||{},services=servicesSpml();
  const detailles=(Sim.dataCourante||[]).filter(v=>v.spmlParCabine).length;
  box.innerHTML='<div class="titre-aide"><h3>Repas spéciaux par cabine</h3><details class="aide">'
    +'<summary aria-label="Comment les repas spéciaux se comptent par cabine">?</summary>'
    +'<span class="aide-corps">Le travail des repas spéciaux se compte par vol, comme le reste : un vol entre dans la commande SPML d’un service '
    +'s’il a au moins un repas spécial d’une cabine que ce service prépare. Les cabines viennent du programme de vols (colonnes nb_SPML_BC, '
    +'nb_SPML_PC, nb_SPML_YC) ; un vol qui n’a que nb_SPML compte pour tous les services. Les temps restent comptés par vol.</span></details></div>'
    // PROMPT 45d : une phrase d'état garde moins de douze mots dans « Réglages » (`data-rs-coupe`, reglages-page.js).
    +'<p class="mini-note"'+(detailles?'':' data-rs-coupe="-8"')+'>'+(detailles?detailles+(detailles>1?' vols du programme détaillent leurs':' vol du programme détaille ses')+' repas spéciaux par cabine.'
      :'Le programme de vols ne détaille pas les repas spéciaux par cabine : tous les vols comptent pour tous les services.')+'</p>'
    +(services.length?'<div class="table-scroll"><table class="svc-table spml-table"><thead><tr><th scope="col">Service</th>'
      +CABINES_SPML.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'
      +services.map(s=>{const l=Array.isArray(reglage[s])?reglage[s]:CABINES_SPML;
        return '<tr data-spml-service="'+escapeHTML(s)+'"><th scope="row">'+escapeHTML(nomDeService(s))+'</th>'
          +CABINES_SPML.map(c=>'<td><label class="chk chk-mini"><input type="checkbox" data-spml-cabine="'+c+'"'+(l.includes(c)?' checked':'')
            +' aria-label="'+escapeHTML(nomDeService(s))+' prépare les repas spéciaux '+c+'"></label></td>').join('')+'</tr>';}).join('')
      +'</tbody></table></div>'
    :'<p class="mini-note">Aucune équipe ne prépare de commande de repas spéciaux.</p>');
}

/* Un message passager : une notification (notifications.js), avec « Annuler »
 * quand il suit un geste qui se défait. `o.parDefaut` : seulement si le geste
 * n'a pas déjà dit, plus précisément, ce qu'il a fait. */
function toast(msg,o) {
  OrlyNotif.notifier(msg,{cle:'general',...o});
}

/* LES HORAIRES DES VOLS (« Réglages › Horaires des vols ») : le décalage de tous les vols, et « Repas prêts combien de
 * minutes avant le départ ? ». La page les tient dans CFG. Évolution 37 (PROMPT 45e) : chaque geste est un pas de leur
 * pile (reglages-defaire.js), dit par une notification qui porte « Annuler » ; un glissé du curseur est un seul pas, à sa
 * fin (`change`) ; une valeur refusée n'en est pas un. Évolution 38 (PROMPT 45f) : ils se gardent (horaires-vols.js,
 * l'entrée « ory-horaires-vols-v1 », absente à leurs défauts) : chaque geste, et chaque pas défait ou refait, les écrit
 * — un changement à sauvegarder, comme tout réglage ; la page les reprend au démarrage. */
const lireHoraires=()=>({shift:CFG.shift,loadDelay:CFG.loadDelay});
const direDecalage=()=>{document.getElementById('shift-val').textContent=(CFG.shift>0?'+':'')+CFG.shift+' min';};
/** Les champs montrent les horaires en place (CFG). */
function montrerHoraires(){
  const s=document.getElementById('shift'),d=document.getElementById('loadDelay');
  if(s)s.value=CFG.shift;if(d)d.value=CFG.loadDelay;
  if(document.getElementById('shift-val'))direDecalage();
}
/** Les horaires en place (CFG) se gardent dans le navigateur : aux défauts, l'entrée se retire (horaires-vols.js). */
function garderHoraires(){
  if(!window.OrlyHorairesVols)return;
  try{OrlyHorairesVols.ecrire(localStorage,{decalage:CFG.shift,delaiChargement:CFG.loadDelay});}
  catch(err){toast('Horaires des vols non gardés : '+err.message);}
}
/** Au démarrage, avant la première journée : les horaires gardés dans ce navigateur. Une entrée abîmée se retire, les
 *  défauts restent, et une notification le dit. */
function chargerHoraires(){
  if(!window.OrlyHorairesVols)return;
  const l=OrlyHorairesVols.lire(localStorage);
  CFG.shift=l.horaires.decalage;CFG.loadDelay=l.horaires.delaiChargement;
  montrerHoraires();
  if(!l.abimee)return;
  try{localStorage.removeItem(OrlyHorairesVols.CLE);}catch(e){/* stockage indisponible */}
  setTimeout(()=>toast('Horaires des vols illisibles : les défauts reviennent ('+l.erreur+')',{annulable:false}),0);
}
/** Remettre des horaires (défaire, refaire) : les champs les montrent, ils se gardent, la journée se recalcule. */
function poserHoraires(e){
  CFG.shift=e.shift;CFG.loadDelay=e.loadDelay;
  montrerHoraires();garderHoraires();reset();
}
/** Un geste sur les horaires vient de se faire (`avant` : les horaires qu'il a remplacés) : ils se gardent ; un pas, et sa
 *  notification. */
function horairesChanges(avant){
  garderHoraires();
  if(!pileHoraires||!pileHoraires.pas(avant))return;
  toast(OrlyReglagesDefaire.direHoraires(avant,lireHoraires()),{cle:'horaires'});
  majAnnuler();
}
/** Les seuils d'alerte tels que le navigateur les garde (le texte de leur entrée, ou null) : leur pile les retient tels quels. */
const seuilsGardes=()=>{try{return localStorage.getItem(CLE_SEUILS);}catch(e){return null;}};
/** Remettre des seuils gardés (défaire, refaire) : le panneau les montre, ce qui en dépend se redessine. */
function poserSeuils(brut){
  try{if(brut==null)localStorage.removeItem(CLE_SEUILS);else localStorage.setItem(CLE_SEUILS,brut);}
  catch(err){toast('Seuils non remis : '+err.message);}
  renderReglageSeuils(true);apresSeuils();
}
function initControles() {
  const bind = (id, fn) => document.getElementById(id).addEventListener('input', fn);
  // Les piles des horaires et des seuils (évolution 37) : ↶ et ↷ les jouent sur « Réglages » (`PILES`), comme le barème.
  if(window.OrlyReglagesDefaire){
    const D=OrlyReglagesDefaire,dit=cle=>refaire=>toast(refaire?'Rétabli.':'Annulé.',{cle,annulable:false});
    pileHoraires=new D.Pile('horaires',{lire:lireHoraires,ecrire:poserHoraires,apres:dit('horaires')});
    pileSeuils=new D.Pile('seuils',{lire:seuilsGardes,ecrire:poserSeuils,apres:dit('seuils')});
  }
  let decalageAvant=null;   // les horaires d'avant le glissé en cours du curseur
  bind('shift', e => { if(!decalageAvant)decalageAvant=lireHoraires(); CFG.shift = +e.target.value; direDecalage(); reset(); });
  document.getElementById('shift').addEventListener('change',()=>{const a=decalageAvant;decalageAvant=null;if(a)horairesChanges(a);});
  document.getElementById('loadDelay').addEventListener('change',e=>{if(!e.target.checkValidity() || !e.target.value){e.target.value=CFG.loadDelay;toast('Refusé : de 10 à 720 minutes avant le départ.');return;}const a=lireHoraires();CFG.loadDelay=+e.target.value;reset();horairesChanges(a);});
  document.getElementById('snap-a').addEventListener('click', () => capturer('A'));
  document.getElementById('snap-b').addEventListener('click', () => capturer('B'));
  document.getElementById('snap-clear').addEventListener('click', () => { snaps = {}; majCompare(); rendreDirect(); });
  // « Comparer J+1 et planche retour » : ici, dans les réglages et sur la planche.
  document.addEventListener('click', e => { if (e.target.closest('[data-comparer-retours]')) comparerRetours(); });
  document.getElementById('imp-vols').addEventListener('change', importVols);
  { const q=document.getElementById('vp-recherche'); if(q)q.addEventListener('input', renderVolsDuJour); }
  { const v=document.getElementById('vp-vues'); if(v)v.addEventListener('click',e=>{const b=e.target.closest('[data-vp-vue]');if(b)choisirVueDesVols(b.dataset.vpVue);}); }
  // (Le menu des modèles — évolution 19 e — a rejoint « Fichiers », colonne « Classeur vide à remplir » : évolution 22 e.)
  installerWinrest();
  document.getElementById('exp-vols').addEventListener('click', exporterVols);
  document.getElementById('sauvegarde-export').addEventListener('click', () => sauvegardeComplete());
  document.getElementById('sauvegarde-export-site').addEventListener('click', () => sauvegardeComplete({ sansVols: true }));
  document.getElementById('sauvegarde-import-btn').addEventListener('click', () => document.getElementById('sauvegarde-import').click());
  document.getElementById('sauvegarde-import').addEventListener('change', restaurerSauvegarde);
  { const z=document.getElementById('sauvegarde-zero'); if(z)z.addEventListener('click',()=>{if(!z.disabled)remettreAZero();}); }
  // zoom / fond de plan
  document.getElementById('zoom-in').addEventListener('click', () => zoomer(1.25));
  document.getElementById('zoom-out').addEventListener('click', () => zoomer(1/1.25));
  document.getElementById('zoom-reset').addEventListener('click', vueEnsemble);
  document.getElementById('zoom-fit').addEventListener('click', () => {
    const id = selection;
    if (id && ZONES[id]) cadrerZone(ZONES[id]); else toast('Choisissez d’abord un service.');
  });
  document.getElementById('fond-plan').addEventListener('change', e => {
    svg.classList.toggle('sans-fond', !e.target.checked);
  });
}

/* --- Scénarios A / B ----------------------------------------------------
 *  La journée des ateliers est recalculée à chaque frappe : capturer ne
 *  relance rien, cela fige ce qu'on a sous les yeux (`comparaison.js`).
 * ------------------------------------------------------------------------- */
let snaps = {};
function capturer(slot, silencieux) {
  const r = Sim.ateliers && Sim.ateliers.resultat;
  if (!r) { toast('Aucune journée à photographier.'); return; }
  snaps[slot] = OrlyComparaison.capturer(r, {
    source: titreDesVols(),
    ateliers: JSON.parse(JSON.stringify(Sim.ateliers.state.ateliers)),
    // L'état que le calcul lit (évolution 26 b) : avec une liste des compagnies, ses classes retirées et ajoutées ; et les
    // fournisseurs propres à une commande (évolution 33) — sans eux, la même empreinte qu'avant.
    etat: (({parcours,parcoursCabine,parcoursClasse,materiel,exclues,ajoutees,fournisseursCommandes})=>JSON.parse(JSON.stringify({parcours,parcoursCabine,parcoursClasse,materiel,exclues,ajoutees,fournisseursCommandes})))(Sim.ateliers.etatPourLeCalcul()),
    vols: JSON.parse(JSON.stringify(flights)),
    reglages: Sim.reglages ? Sim.reglages.pourMoteur() : { delaiChargement: CFG.loadDelay },
    liaisons: liaisonsServices(),
    decalage: CFG.shift
  });
  // Évolution 27 (c) : « Vols chargés à l'heure » ne compte pas les départs fixes (les comptes de la Synthèse).
  const fixes = departsFixesDuJour();
  if ((r.vols || []).some(v => fixes.has(String(v.id)))) {
    const cv = comptesDuJour(r).vols;
    Object.assign(snaps[slot], { vols: cv.suivis, volsAHeure: cv.aHeure, partVols: cv.suivis ? Math.round(cv.aHeure / cv.suivis * 100) : null });
  }
  // Évolution 15 b : les réponses de l'essai, pour « Ce que change l'essai » dans la Synthèse.
  snaps[slot].reponses = reponsesDuJour();
  // Évolution 16 f : de quoi rejouer l'essai dans la vue en direct — sa journée lue, son site, ses ateliers, les noms.
  const lue = journeeLue();
  snaps[slot].direct = lue ? { j: lue, site: siteDeLaVue(), ateliers: JSON.parse(JSON.stringify(ateliersDeLaVue())), noms: nomsDesServices() } : null;
  if (silencieux) return;
  majCompare();
  toast('Scénario ' + slot + ' capturé');
}
/* J+1 contre planche retour, d'un geste (retour d'usage du 29/09) : la même
 * journée calculée deux fois, A avec les retours du lendemain, B avec la
 * planche. Le réglage choisi n'est pas touché : rien à annuler après. */
function comparerRetours() {
  const sa = Sim.ateliers; if (!sa) return;
  const m = sa.state.materiel;
  if (!(m.planche || []).length) { toast('La planche retour est vide : saisissez-la ou importez-la d’abord (Vols › Retours).'); allerPage('v-planche'); return; }
  try {
    for (const [slot, src] of [['A', 'j1'], ['B', 'planche']]) { sa.state.materiel = { ...m, retours: src }; sa.calculer(); capturer(slot, true); }
  } finally { sa.state.materiel = m; sa.calculer(); }
  majCompare();
  allerPage('j-comparer');
  toast(m.actif ? 'Essai A : retours J+1 · essai B : planche retour' : 'Essais retenus : cochez « Matériel en boucle » pour suivre la plonge.');
}
/** Les réponses des deux essais retenus, ou null s'il en manque un (la carte « Ce que change l'essai » de la Synthèse). */
function essaisRetenus() {
  return snaps.A && snaps.B && snaps.A.reponses && snaps.B.reponses ? { A: snaps.A.reponses, B: snaps.B.reponses } : null;
}
function majCompare() {
  if (Sim.vue && Sim.vue.rendreBilan) Sim.vue.rendreBilan();
  // Évolution 15 (c) : rangé selon les cinq questions (comparer-vue.js), les durées en heures au-delà d'une heure.
  const lignes = window.OrlyComparerVue ? OrlyComparerVue.rubriques(snaps.A, snaps.B).flatMap(g => g.lignes.map(l => ({ ...l, groupe: g.titre })))
    : OrlyComparaison.lignes(snaps.A, snaps.B);
  // L'écart en face de chaque résultat (étape 9) : signé, fléché, coloré — et le mot.
  let groupe = '', html = '<thead><tr><th scope="col">Indicateur</th><th scope="col">A</th><th scope="col">B</th><th scope="col">Écart</th></tr></thead><tbody>';
  for (const l of lignes) {
    if (l.groupe !== groupe) { groupe = l.groupe; html += '<tr class="compare-groupe"><th colspan="4" scope="colgroup">' + escapeHTML(groupe) + '</th></tr>'; }
    const sens = l.verdict === 'mieux' ? 'mieux' : l.verdict ? 'moins-bien' : '';
    const cls = [l.diff ? 'diff' : '', sens].filter(Boolean).join(' ');
    // Évolution 54 (d) : un chiffre indicatif (les heures sup) le dit dans la case de son intitulé, pas dans celles des valeurs.
    html += '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + escapeHTML(l.lib) + (l.indicatif ? ' <span class="cmp-indicatif">indicatif</span>' : '') + '</td><td>' + escapeHTML(l.a)
      + '</td><td>' + escapeHTML(l.b) + '</td><td class="compare-ecart">'
      + (l.ecart ? '<span class="ecart' + (sens ? ' ' + sens : '') + '"><span aria-hidden="true">' + l.ecart.fleche + '</span> ' + escapeHTML(l.ecart.texte) + '</span>' : '')
      + (l.verdict ? ' <small>' + escapeHTML(l.verdict) + '</small>' : '') + '</td></tr>';
  }
  document.getElementById('compare').innerHTML = html + '</tbody>';
  document.getElementById('compare-note').textContent = OrlyComparaison.note(snaps.A, snaps.B);
  // Tant que rien n'est retenu, un tableau de tirets ne dit rien : un seul bouton suffit.
  const rien=!snaps.A&&!snaps.B;
  document.getElementById('compare').hidden=rien;
  document.getElementById('snap-clear').hidden=rien;
  document.getElementById('snap-b').hidden=!snaps.A;
}

/* ==========================================================================
 *  SAUVEGARDE COMPLÈTE
 *  Le tracé de l'unité vit dans le navigateur, réparti sur quatre clés et
 *  quatre boutons d'export. Quatre fichiers à ne pas perdre, c'est trois de
 *  trop. Un seul fichier les réunit, et il se relit en entier ou pas du tout.
 *
 *  ⚠ Ce fichier CONTIENT LE PLAN RÉEL de l'unité : il ne doit jamais être
 *  commité. `.gitignore` refuse `ory-sauvegarde*.json`.
 * ==========================================================================*/
const PARTIES = [
  { cle:'orly-plan-v3',     nom:'plan et zones',           valider:r => window.OrlyPlan.validatePlan(r, Sim.editor.originals) },
  { cle:'ory-ateliers-v1',  nom:'équipes',                 valider:r => window.OrlyAteliers.valider(r) },
  { cle:'orly-flows-v1',    nom:'liens entre services',    valider:r => window.OrlyFlows.validate(r) },
  // Le barème est une étude à part entière : une sauvegarde qui l'oublierait
  // ramènerait les valeurs de démonstration sans le dire.
  { cle:'ory-modele-v1',    nom:'temps par vol et règles de poste', valider:r => window.OrlyReglages.valider(r) },
  // Où l'on a posé les services dans les diagrammes : une préférence, mais un
  // tracé soigné qu'on ne veut pas refaire.
  { cle:'ory-graphes-v1',   nom:'disposition des diagrammes', valider:r => window.OrlyGraphe.validerPositions(r) },
  // Le calage sur le réel (banc d'essai, évolution 11) : des réglages seulement — la correspondance, les décisions —,
  // jamais les heures réelles, qui restent en mémoire le temps de la page.
  { cle:'ory-calage-v1',    nom:'calage sur le réel',      valider:r => window.OrlyReel.validerReglages(r) },
  // Les règles d'import de l'export Winrest (évolution 13 b) : absentes d'une sauvegarde (une sauvegarde d'avant), elles
  // sont retirées à la restauration, et les règles par défaut reviennent.
  { cle:'ory-import-winrest-v1', nom:'règles d’import', valider:r => window.OrlyWinrest.lireEnveloppe(r), siAbsente:'retirer' },
  // Les seuils d'alerte des résultats (évolution 15 a) : absents d'une sauvegarde d'avant, ils sont retirés, et les défauts reviennent.
  { cle:'ory-seuils-v1',    nom:'seuils d’alerte',         valider:r => window.OrlyReponses.lireEnveloppe(r), siAbsente:'retirer' },
  // Les couleurs choisies pour les compagnies (évolution 25 d) : un rang de couleur par compagnie, que le calcul ne lit pas.
  // Absentes d'une sauvegarde (aucun choix, ou une sauvegarde d'avant), elles sont retirées : les couleurs automatiques reviennent.
  { cle:'ory-couleurs-compagnies-v1', nom:'couleurs des compagnies', valider:r => window.OrlyPastilles.lireEnveloppe(r), siAbsente:'retirer' },
  // Les horaires des vols (évolution 38, PROMPT 45f) : le décalage de tous les vols et « Repas prêts … avant le départ ».
  // L'entrée n'existe qu'à des horaires qui ne sont pas les défauts ; absente d'une sauvegarde (une sauvegarde d'avant, ou
  // des horaires par défaut), elle est retirée à la restauration : les défauts reviennent. « Exporter sans les vols » la garde.
  { cle:'ory-horaires-vols-v1', nom:'horaires des vols',        valider:r => window.OrlyHorairesVols.lireEnveloppe(r), siAbsente:'retirer' },
  // Les shifts des équipes Robot (évolution 47, PROMPT 56) : le premier shift reste dans les champs de l'équipe, les suivants
  // ici. L'entrée n'existe que si une équipe a des shifts ; absente d'une sauvegarde (une sauvegarde d'avant), elle est
  // retirée à la restauration : chaque équipe a un seul shift, elle-même.
  { cle:'ory-shifts-v1',    nom:'shifts des équipes',      valider:r => window.OrlyShifts.lireEnveloppe(r), siAbsente:'retirer' },
  // Les calages gardés (évolution 32 e) : des paramètres, aucune donnée d'activité ; « Exporter sans les vols » les garde.
  // Absents d'une sauvegarde, ils sont retirés : ils ont été appris sur une autre unité.
  { cle:'ory-calages-v1',   nom:'calages gardés',          valider:r => window.OrlyCalagesGardes.valider(r), siAbsente:'retirer' },
  // Les mois appris (évolution 32 c) : les vols et les heures de mois passés, des données d'activité, comme les vols. Écrits
  // à la fin du fichier, un mois par ligne ; « Exporter sans les vols » les laisse de côté ; absents d'une sauvegarde, ceux
  // du navigateur sont gardés, comme les vols.
  { cle:'ory-apprentissage-v1', nom:'mois passés',         valider:r => window.OrlyMoisAppris.valider(r), activite:true }
];
const CLE_CALAGES = 'ory-calages-v1', CLE_MOIS = 'ory-apprentissage-v1', CLE_HORAIRES = 'ory-horaires-vols-v1';
/** Les mois appris gardés dans ce navigateur (mois-appris.js) : l'entrée, ou null s'il n'y en a pas (ou si elle ne se lit pas). */
function moisAppris() {
  if (!window.OrlyMoisAppris) return null;
  const { entree } = OrlyMoisAppris.lire(localStorage);
  return entree && entree.mois.length ? entree : null;
}

/* Évolution 30 (c) — le fichier porte aussi les vols enregistrés (vols-enregistres.js) : leur entrée, la dernière, avec le
 * jour affiché. Sans vols, elle n'y est pas : le fichier est celui d'avant, à l'octet près. `sansVols` (« Exporter sans les
 * vols ») : le site seul, c'est-à-dire ce fichier d'avant, même avec des vols chargés.
 * Évolution 32 (f) — les mois appris s'écrivent après les vols, comme eux à part des autres parties ; « Exporter sans les
 * vols » les laisse aussi de côté, et garde les calages gardés (des paramètres). Sans eux, le fichier d'avant.
 * Rend `true` quand un fichier est parti (PROMPT 45a f) ; rien sinon. */
function sauvegardeComplete({ sansVols = false } = {}) {
  const contenu = {}; let parties = 0;
  PARTIES.forEach(p => {
    if (p.activite) return;   // les mois appris : à part, plus bas
    let brut = null;
    try { brut = localStorage.getItem(p.cle); } catch (e) { /* stockage indisponible */ }
    if (!brut) return;
    try { contenu[p.cle] = JSON.parse(brut); parties++; } catch (e) { /* clé illisible : ignorée */ }
    // Le plan part sans ses stockages vides non rattachés (évolution 19 c).
    if (p.cle === CLE_PLAN && contenu[p.cle] && window.OrlyPlanMenage) contenu[p.cle] = OrlyPlanMenage.sansStockagesVides(contenu[p.cle]).plan;
  });
  const charges = window.OrlyVolsEnregistres ? entreeVols : null, vols = sansVols ? null : charges;
  const moisCharges = moisAppris(), mois = sansVols ? null : moisCharges;
  if (!parties && !vols && !mois) { toast('Rien à sauvegarder pour l’instant.'); return; }
  const jour = new Date().toISOString().slice(0, 10);
  const sauvegarde = { schema:'ory-sauvegarde', version:1, date:new Date().toISOString(), contenu };
  const texte = vols ? OrlyVolsEnregistres.texteDeLaSauvegarde(sauvegarde, vols, Sim.jourVols) : JSON.stringify(sauvegarde, null, 2);
  const blob = new Blob([mois ? OrlyMoisAppris.texteDeLaSauvegarde(texte, mois) : texte], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'ory-sauvegarde-' + (sansVols ? 'sans-vols-' : '') + jour + '.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  const r = document.getElementById('sauvegarde-etat');
  r.classList.remove('error');
  // « Mois passés » : le mot de la page « Calage » (charte, règle 24 ; retouche 50b.1, avant « mois appris »).
  const avec = [vols && 'les vols', mois && 'les mois passés'].filter(Boolean), sans = [charges && !vols && 'les vols', moisCharges && !mois && 'les mois passés'].filter(Boolean);
  r.textContent = parties + (parties > 1 ? ' parties enregistrées' : ' partie enregistrée') + (avec.length ? ', avec ' + avec.join(' et ') : '')
    + (sans.length ? ', sans ' + sans.join(' ni ') : '') + '. Ce fichier contient le plan réel : gardez-le hors du dépôt.';
  // Le site seul, alors que des vols ou des mois appris sont chargés : ils ne sont pas dans ce fichier, et l'état de
  // sauvegarde ne bouge pas.
  if (sans.length) { toast('Sauvegarde sans ' + sans.join(' ni ') + ' téléchargée'); return true; }
  // La date de la dernière sauvegarde (évolution 22 e) : une préférence de ce navigateur, hors de la sauvegarde.
  try{localStorage.setItem(CLE_DERNIERE_SAUVEGARDE,new Date().toISOString());}catch(e){/* stockage indisponible */}
  // L'état de sauvegarde, dans la barre du haut (correction 24 b) : il ne reste plus de changement à sauvegarder.
  if(window.OrlyEtatSauvegarde)OrlyEtatSauvegarde.sauvegarde();
  majFichiers();
  toast('Sauvegarde complète téléchargée');
  return true;   // le fichier est parti (« Remettre l'outil à zéro » le demande, PROMPT 45a f)
}

/** Après la restauration d'une sauvegarde sans vols par-dessus des vols chargés : ce que la notification dit (moins de 12
 *  mots, évolution 46 a ; la question de la restauration dit la même phrase). */
const VOLS_GARDES = 'Vols chargés gardés : la sauvegarde n’en a pas.';
const CLE_VOLS_GARDES = 'ory-ui-vols-gardes';   // une préférence d'affichage (`ory-ui-…`), le temps du rechargement
/** Ce qu'une sauvegarde sans vols ni mois appris laisse au navigateur (évolution 32 f) : une phrase, pour les uns, les autres, ou les deux. */
function phraseGardes(vols, mois) {
  if (vols && mois) return 'Vols chargés et mois passés gardés : la sauvegarde n’en a pas.';
  if (mois) return 'Mois passés gardés : la sauvegarde n’en a pas.';
  return vols ? VOLS_GARDES : '';
}
/** Au démarrage, après une telle restauration : la notification, une fois (« 1 » : les vols, comme avant ; « mois » ; « vols-mois »). */
function direVolsGardes() {
  let dit = null;
  try { dit = localStorage.getItem(CLE_VOLS_GARDES); if (dit) localStorage.removeItem(CLE_VOLS_GARDES); } catch (e) { /* stockage indisponible */ }
  if (!dit) return;
  const phrase = phraseGardes(dit !== 'mois' && !!entreeVols, dit !== '1' && !!moisAppris());
  if (phrase) toast(phrase, { annulable: false });
}
async function restaurerSauvegarde(e) {
  const file = e.target.files[0]; if (!file) return;
  const r = document.getElementById('sauvegarde-etat');
  const refuser = m => { r.classList.add('error'); r.textContent = 'Restauration refusée : ' + m + ' Rien n’a été remplacé.'; };
  // Un onglet en retard n'écrit plus rien (correction 14, stockage.js) : on le dit plutôt que de recharger sans avoir restauré.
  const enRetard = () => !!(window.OrlyStockage && OrlyStockage.enRetard());
  const RETARD = 'les données ont changé dans un autre onglet. Rechargez cette page, puis restaurez.';
  try {
    if (enRetard()) throw new Error(RETARD);
    if (file.size > 20 * 1024 * 1024) throw new Error('fichier trop volumineux (maximum 20 Mo).');
    const brut = JSON.parse(await file.text());
    if (!brut || brut.schema !== 'ory-sauvegarde' || brut.version !== 1 || !brut.contenu || typeof brut.contenu !== 'object') {
      throw new Error('ce n’est pas une sauvegarde complète.');
    }
    // TOUT valider avant d'écrire QUOI QUE CE SOIT : une sauvegarde à moitié
    // restaurée serait pire qu'un refus.
    const aEcrire = [], aRetirer = [];
    let stockagesRetires = 0;
    for (const p of PARTIES) {
      const part = brut.contenu[p.cle];
      if (part === undefined) {
        if (p.siAbsente === 'retirer') aRetirer.push(p.cle);
        // Une sauvegarde sans modèle, restaurée dans une unité neuve (évolution 55 c) : le modèle né ici s'en va, et la
        // sauvegarde se relit telle quelle — heures sup décochées. Un modèle réglé ici reste, comme avant.
        else if (p.cle === 'ory-modele-v1' && modeleNe() && localStorage.getItem(p.cle) === JSON.stringify(modeleNe())) aRetirer.push(p.cle);
        continue;
      }
      if (p.activite) continue;   // les mois appris : à part, plus bas
      try { p.valider(JSON.parse(JSON.stringify(part))); }
      // Un message qui nomme déjà sa partie (« règles d’import, … ») ne la répète pas. Le module des règles (moteur/, que le
      // prompt 45b ne touche pas) nomme l'ERP de son nom : l'écran dit « règles d’import », sans lui.
      catch (err) { const m = err.message.replace(/^règles d’import Winrest/, 'règles d’import'); throw new Error(m.startsWith(p.nom) ? m : p.nom + ' — ' + m); }
      // Les stockages vides non rattachés du plan ne sont pas restaurés (évolution 19 c) : l'avis le dit.
      const menage = p.cle === CLE_PLAN && window.OrlyPlanMenage ? OrlyPlanMenage.sansStockagesVides(part) : { plan: part, retires: 0 };
      stockagesRetires += menage.retires;
      aEcrire.push([p.cle, JSON.stringify(menage.plan)]);
    }
    // Les vols (évolution 30 c) : validés comme les autres parties, et relus aux règles d'import du fichier. Le fichier en
    // porte : ils remplacent ceux du navigateur. Il n'en porte pas : les vols du navigateur restent.
    const portes = OrlyVolsEnregistres.deLaSauvegarde(brut);
    // Les mois appris (évolution 32 f) : comme les vols. Le fichier en porte : ils remplacent ceux du navigateur ; il n'en
    // porte pas : ceux du navigateur restent.
    const moisPortes = OrlyMoisAppris.deLaSauvegarde(brut), moisIci = moisAppris();
    if (!aEcrire.length && !portes && !moisPortes) throw new Error('la sauvegarde ne contient aucune partie connue.');
    const volsGardes = !portes && !!entreeVols, moisGardes = !moisPortes && !!moisIci;
    // Une vraie question : la restauration remplace tout, et ne se défait pas.
    if (!await OrlyNotif.demander('Le plan, les équipes, les chemins et les réglages enregistrés dans ce navigateur seront remplacés par ceux de la sauvegarde ('
      + aEcrire.length + (aEcrire.length > 1 ? ' parties' : ' partie') + ').'
      // Une sauvegarde d'avant, sans les règles d'import : elles reviennent aux défauts, et la question le dit.
      + (aRetirer.includes(CLE_WINREST) ? ' Elle n’a pas de règles d’import : les règles d’import par défaut reviennent.' : '')
      + (aRetirer.includes(CLE_SEUILS) ? ' Elle n’a pas de seuils d’alerte : les seuils par défaut reviennent.' : '')
      // Des couleurs de compagnies choisies ici, et aucune dans la sauvegarde : elles s'effacent, et la question le dit.
      + (aRetirer.includes(CLE_COULEURS) && localStorage.getItem(CLE_COULEURS) ? ' Elle n’a pas de couleurs de compagnies : les couleurs automatiques reviennent.' : '')
      // Des horaires des vols réglés ici, et aucun dans la sauvegarde (évolution 38) : les défauts reviennent, et la question le dit.
      + (aRetirer.includes(CLE_HORAIRES) && localStorage.getItem(CLE_HORAIRES) ? ' Elle n’a pas d’horaires des vols : les vols reprennent leur heure, repas prêts 45 min avant le départ.' : '')
      // Des calages gardés ici, et aucun dans la sauvegarde : ils ont été appris sur une autre unité, ils s'en vont.
      + (aRetirer.includes(CLE_CALAGES) && localStorage.getItem(CLE_CALAGES) ? ' Elle n’a pas de calages gardés : ceux de ce navigateur, calculés sur une autre unité, seront retirés.' : '')
      + (stockagesRetires ? ' ' + OrlyPlanMenage.phrase(stockagesRetires) + ' : rattachés à aucune zone, ils ne disaient rien.' : '')
      + (portes ? (entreeVols ? ' Les vols chargés seront remplacés par ceux de la sauvegarde.' : ' Les vols de la sauvegarde seront chargés.') : '')
      + (moisPortes ? (moisIci ? ' Les mois passés seront remplacés par ceux de la sauvegarde.' : ' Les mois passés de la sauvegarde seront chargés.') : '')
      + (volsGardes || moisGardes ? ' ' + phraseGardes(volsGardes, moisGardes) : '')
      + ' La page se rechargera. Les autres onglets ouverts du site devront être rechargés.',
      { titre: 'Restaurer cette sauvegarde ?', oui: 'Restaurer la sauvegarde', danger: true })) { e.target.value = ''; return; }
    if (enRetard()) throw new Error(RETARD);
    // Les vols d'abord, eux qui pèsent le plus : si le navigateur les refuse, faute de place, rien n'a encore été remplacé.
    const volsAvant = moisPortes && portes ? [localStorage.getItem(CLE_VOLS), localStorage.getItem(CLE_JOUR_VOLS)] : null;
    if (portes) {
      const ecrit = OrlyVolsEnregistres.ecrire(localStorage, CLE_VOLS, portes.entree);
      if (!ecrit.ok) throw new Error(OrlyVolsEnregistres.NOM + ' : le navigateur refuse de les enregistrer, faute de place (' + ecrit.raison + ').');
      try { if (portes.jour) localStorage.setItem(CLE_JOUR_VOLS, portes.jour); else localStorage.removeItem(CLE_JOUR_VOLS); } catch (err) { /* une préférence */ }
    }
    // Les mois appris ensuite, avant les autres parties : refusés faute de place, les vols d'avant reviennent, et rien n'a été remplacé.
    if (moisPortes) {
      const ecrit = OrlyMoisAppris.ecrire(localStorage, moisPortes);
      if (!ecrit.ok) {
        if (volsAvant) volsAvant.forEach((v, i) => { const k = i ? CLE_JOUR_VOLS : CLE_VOLS; try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (err) { /* déjà là */ } });
        throw new Error(ecrit.raison.replace(/ Rien n’a changé\.$/, ''));
      }
    }
    aEcrire.forEach(([cle, valeur]) => localStorage.setItem(cle, valeur));
    aRetirer.forEach(cle => localStorage.removeItem(cle));
    // Les vols et les mois appris gardés se disent après le rechargement (une préférence d'affichage, le temps de recharger).
    const gardes = volsGardes && moisGardes ? 'vols-mois' : volsGardes ? '1' : moisGardes ? 'mois' : null;
    try { if (gardes) localStorage.setItem(CLE_VOLS_GARDES, gardes); else localStorage.removeItem(CLE_VOLS_GARDES); } catch (err) { /* une préférence */ }
    // Ce qui est dans le navigateur est ce que le fichier porte : rien à sauvegarder, et le rechargement ne pose pas de
    // question (correction 24 b).
    if (window.OrlyEtatSauvegarde) OrlyEtatSauvegarde.restauration();
    location.reload();
  } catch (err) { refuser(err.message); }
  finally { e.target.value = ''; }
}

/* ==========================================================================
 *  LES RÈGLES D'IMPORT DE L'EXPORT WINREST (banc d'essai, évolution 13 b —
 *  docs/BANC_ESSAI.md, § 14). Gardées dans « ory-import-winrest-v1 », dans
 *  leur enveloppe (schéma, version), et dans « Tout sauvegarder ». Validées à
 *  la lecture : une clé abîmée se lit comme les règles par défaut, et l'erreur
 *  se dit. Une règle invalide ne s'enregistre pas.
 * ==========================================================================*/
const CLE_WINREST='ory-import-winrest-v1';
/** Les règles gardées : { regles (complètes), erreur (null, ou pourquoi les défauts) }. */
function reglesWinrest(){
  let brut=null;
  try{brut=localStorage.getItem(CLE_WINREST);}catch(e){/* stockage indisponible : les défauts */}
  if(!brut)return{regles:OrlyWinrest.reglesCompletes(),erreur:null};
  try{return{regles:OrlyWinrest.lireEnveloppe(JSON.parse(brut)),erreur:null};}
  catch(err){return{regles:OrlyWinrest.reglesCompletes(),erreur:err.message};}
}
/** Enregistrer des règles : validées d'abord (une erreur remonte, rien n'est écrit) ; rend les règles complètes gardées. */
function enregistrerReglesWinrest(regles){
  const env=OrlyWinrest.enveloppe(regles);
  localStorage.setItem(CLE_WINREST,JSON.stringify(env));
  return env.regles;
}

/* ==========================================================================
 *  LES SEUILS D'ALERTE DES RÉSULTATS (évolution 15 a — docs/CAHIER_DES_CHARGES.md,
 *  « Contrat des résultats »). Gardés dans « ory-seuils-v1 », dans leur
 *  enveloppe, et dans « Tout sauvegarder ». Lus validés : une clé abîmée se lit
 *  comme les défauts, et l'erreur se dit. Une valeur invalide ne s'enregistre
 *  pas. Réglés dans « Réglages de la simulation » (seuils-vue.js).
 * ==========================================================================*/
const CLE_SEUILS='ory-seuils-v1';
/* Les couleurs des compagnies (évolution 25 d, pastilles.js) : la page dit ses compagnies — celles du programme chargé et
 * celles des réglages —, ses classes telles qu'elle les écrit, et quand elles changent. Le calcul ne lit pas ces couleurs. */
/* L'état de sauvegarde, dans la barre du haut (correction 24 b, etat-sauvegarde.js) : il reste, ou non, des changements
 * depuis le dernier « Tout sauvegarder » ou la dernière restauration ; un clic fait ce que fait « Tout sauvegarder ». */
function initEtatSauvegarde(){
  if(!window.OrlyEtatSauvegarde)return;
  // Les vols sont une entrée de la sauvegarde (évolution 30 c) : un import, un retrait, des vols d'exemple chargés comptent
  // comme un changement à sauvegarder (évolution 30 d).
  OrlyEtatSauvegarde.brancher({parties:[...PARTIES.map(p=>p.cle),CLE_VOLS],bouton:document.getElementById('etat-sauvegarde'),
    sauvegarder:()=>sauvegardeComplete(),lectureSeule:()=>lectureSeule});
  direVolsGardes();
}
const CLE_COULEURS='ory-couleurs-compagnies-v1';
function initPastilles(){
  if(!window.OrlyPastilles||!OrlyPastilles.brancher)return;
  const P=window.MoteurProduction;
  OrlyPastilles.brancher({
    signature:signaturePeriode,
    compagnies:()=>OrlyPastilles.compagnies({vols:Sim.dataCourante,classes:Sim.ateliers&&Sim.ateliers.classes,
      etat:Sim.ateliers&&Sim.ateliers.state,bareme:Sim.reglages&&Sim.reglages.etat&&Sim.reglages.etat.bareme}),
    classes:()=>['BC','PC','YC','CREW','SPML'].map(cabine=>({cabine,nom:P.libelleClasse('_/'+cabine).slice(4)}))
  });
  // La carte « Couleurs des compagnies » a quitté « Programme des vols » (évolution 26 c) : la couleur d'une compagnie se
  // choisit dans son panneau, dans « Commandes ».
}
/** Les seuils gardés : { seuils (complets), erreur (null, ou pourquoi les défauts) }. */
function seuilsAlerte(){
  const R=window.OrlyReponses;if(!R)return{seuils:null,erreur:null};
  let brut=null;
  try{brut=localStorage.getItem(CLE_SEUILS);}catch(e){/* stockage indisponible : les défauts */}
  if(!brut)return{seuils:R.seuilsComplets(),erreur:null};
  try{return{seuils:R.lireEnveloppe(JSON.parse(brut)),erreur:null};}
  catch(err){return{seuils:R.seuilsComplets(),erreur:err.message};}
}
/** Enregistrer des seuils : validés d'abord (une erreur remonte, rien n'est écrit) ; rend les seuils complets gardés. */
function enregistrerSeuils(seuils){
  const env=OrlyReponses.enveloppe(seuils);
  localStorage.setItem(CLE_SEUILS,JSON.stringify(env));
  return env.seuils;
}
/** La journée calculée, lue une fois : { r, args, k (les indicateurs), reponses } ; null sans journée. */
let journeeGardee=null;
function journeeLue(){
  const at=Sim.ateliers,r=at&&at.resultat;
  if(!r||!r.ok||!window.OrlyReponses||!window.OrlyIndicateurs)return null;
  const args=at.args||{},seuils=seuilsAlerte().seuils,cle=JSON.stringify(seuils);
  // Le même résultat, les mêmes arguments, les mêmes seuils : la même lecture, gardée (le plan rejoué la relit à chaque pas).
  if(journeeGardee&&journeeGardee.r===r&&journeeGardee.args===at.args&&journeeGardee.cle===cle)return journeeGardee.j;
  const k=OrlyIndicateurs.journee(r,args),j={r,args,k,reponses:OrlyReponses.reponses(r,args,{seuils,k})};
  journeeGardee={r,args:at.args,cle,j};
  return j;
}
/** Les réponses de la journée calculée (moteur/reponses.js), aux seuils gardés : le seul chemin de la page. */
function reponsesDuJour(){const j=journeeLue();return j?j.reponses:null;}
/** « Détails » (évolution 15 b) : sans heures sup ni renforts à montrer, une phrase le dit. */
function majDetails(){
  const vide=document.getElementById('details-vide');if(!vide)return;
  vide.hidden=!!(document.getElementById('bilan-heures-sup')||document.getElementById('bilan-renforts'));
}
function reglerSeuils(e){
  const t=e.target;if(!t.matches('[data-seuil]')||!window.OrlyReponses)return;
  const k=t.dataset.seuil,s=OrlyReponses.SEUILS.find(x=>x.cle===k),avant=seuilsGardes();
  let n;
  try{n=enregistrerSeuils({...seuilsAlerte().seuils,[k]:OrlySeuilsVue.lire(t.value)});}
  // Le champ reprend la valeur gardée, puis la raison se lit sous lui (retrouvé par son seuil). Refusée, elle n'est pas
  // un pas de l'historique (évolution 37).
  catch(err){renderReglageSeuils(true);refuserAuChamp(t,err.message.replace(/^seuils d’alerte : /,''));return;}
  // Un pas de la pile des seuils (évolution 37), avant la notification : elle porte « Annuler ».
  if(pileSeuils)pileSeuils.pas(avant);
  toast(s.nom+' : '+(n[k]===null?'vide, aucune alerte':nombreFr(n[k])+' '+s.unite)+'.',{cle:'seuils'});
  renderReglageSeuils(true);apresSeuils();majAnnuler();
}
function revenirSeuils(e){
  if(!e.target.closest('[data-seuils-defaut]'))return;
  const avant=seuilsGardes();
  try{localStorage.removeItem(CLE_SEUILS);}catch(err){toast('Seuils non remis : '+err.message);return;}
  if(pileSeuils)pileSeuils.pas(avant);
  toast('Seuils d’alerte : les défauts.',{cle:'seuils'});renderReglageSeuils(true);apresSeuils();majAnnuler();
}
/** Après un changement de seuil : ce qui en dépend se redessine (la Synthèse, les stocks, les commandes, les vols). */
function apresSeuils(){
  if(Sim.vue&&Sim.vue.rendreBilan)Sim.vue.rendreBilan();
  majStocks();renderFlights();if(Sim.ateliers&&Sim.ateliers.resultat)Sim.ateliers.rendreClasses(Sim.ateliers.resultat);
}
/* Le réglage, dans « Réglages de la simulation », après l'ordre des lots. */
function renderReglageSeuils(force){
  const apres=document.getElementById('rg-sim-ordre');if(!apres||!window.OrlySeuilsVue||!window.OrlyReponses)return;
  let box=document.getElementById('rg-sim-seuils');
  if(!box){
    box=document.createElement('div');box.className='panneau rg-sim-seuils';box.id='rg-sim-seuils';box.dataset.sous='rg-simulation';
    apres.after(box);box.addEventListener('change',reglerSeuils);box.addEventListener('click',revenirSeuils);
  }
  // On ne redessine pas sous les doigts de quelqu'un qui tape une valeur.
  if(!force&&box.contains(document.activeElement)&&document.activeElement.matches('input'))return;
  const {seuils,erreur}=seuilsAlerte();
  // Dans « Réglages » en liste et fiche (évolution 23 e), les seuils rares viennent sous « Réglages avancés » ; ce qui
  // explique un seuil passe derrière le « ? » de la page, sous son nom, et son défaut reste sous lui (PROMPT 45d).
  const R=window.OrlyReglagesPage;
  box.innerHTML=OrlySeuilsVue.html(seuils,erreur,R?{rares:R.RARES.seuils,plier:h=>R.avance('seuils',h),aide:(h,nom,id)=>R.aideBloc(h,nom,2,id)}:undefined);
}

/* Le programme de vols s'importe en Excel (feuilles « Départs » et
 * « Retours ») ou en CSV (une table, colonne « sens »). */
/* « Importer des vols » (évolution 19 e) : un seul bouton. Le format du fichier se reconnaît à ses en-têtes
 * (vols-page.js) : le modèle CSV, le CSV daté, le classeur des vols, ou l'export de l'ERP ; le compte rendu dit
 * lequel, et un format inconnu est refusé en le disant. La lecture reste celle d'avant : moteur/journee.js pour
 * le programme, moteur/import-flights.js pour l'export. */
// Le texte d'un CSV : en UTF-8, sinon (un caractère illisible) en Windows-1252, ce qu'Excel écrit d'un CSV ; comme
// OrlyVolsMots.lireTexte pour les outils (évolution 43 a : les en-têtes du métier ont des accents).
const lireTexteDuFichier=f=>new Promise((ok,ko)=>{
  const lire=(codage,suite)=>{const rd=new FileReader();rd.onload=()=>suite(rd.result);
    rd.onerror=()=>ko(new Error('Lecture du fichier impossible. Aucune donnée remplacée.'));rd.readAsText(f,codage);};
  lire('utf-8',t=>(t.includes('\uFFFD')?lire('windows-1252',ok):ok(t)));});
async function importVols(e) {
  const file=e.target.files[0];if(!file)return;
  const report=document.getElementById('import-report');
  const fail=message=>{report.classList.add('error');report.textContent=message;};
  cacherRapportImport();
  try {
    // Le plus gros fichier qu'on sache lire est l'export de l'ERP (30 Mo) ; le programme, lui, tient en 4 Mo.
    if(file.size>MAX_WINREST)throw new Error('Fichier trop volumineux (30 Mo maximum). Aucune donnée remplacée.');
    const csv=/\.(csv|txt)$/i.test(file.name);
    const lu=csv?{texte:await lireTexteDuFichier(file)}:{feuilles:await OrlyTableur.lireFichier(file,MAX_WINREST)};
    const vu=OrlyVolsPage.reconnaitre({nom:file.name,...lu});
    if(!vu.format)throw new Error(OrlyVolsPage.refus(file.name,vu));
    const reconnu=OrlyVolsPage.phrase(vu);
    if(vu.format==='erp'){await importWinrest(file,lu.feuilles||await OrlyTableur.lireFichier(file,MAX_WINREST),reconnu);return;}
    // CSV ou classeur Excel (4 Mo au plus), lus comme le banc d'essai les lit (moteur/journee.js).
    const lus=await OrlyJournee.volsDuFichier(file,lireTexteDuFichier);
    // Le programme s'enregistre tel qu'il est lu, une ligne par vol (évolution 30 a) ; la page lit ce qu'elle a enregistré.
    const entree=OrlyVolsEnregistres.duProgramme(lus,{fichier:file.name});
    direImport(report,reconnu,entree,OrlyVolsEnregistres.programme(entree));
  } catch(err){fail(err.message);}
  // BUG-005 : un échec de lecture doit vider le champ, sinon resélectionner
  // le même fichier ne déclenche plus `change`.
  finally{e.target.value='';}
}
/**
 * Le compte rendu d'un import de vols réussi (évolution 23 f, vols-page.js) : deux lignes — le fichier et son format ; la
 * période, les jours, les vols, combien par jour. Le détail jour par jour est la seconde vue du tableau (prompt 45b e).
 */
function direImport(report,reconnu,entree,data){
  const nom=entree.fichier,texte=remplacerProgramme(entree,data);
  report.classList.remove('error');
  // Avec une liste, l'import rattache (évolution 26 e) : combien de vols sont rattachés, combien ne le sont pas.
  // Les lignes d'une compagnie « Fixe, sans vol » sont comptées à part, non comptées (évolution 28 b).
  const ra=rattachementDeLImport(),rattachement=ra?{rattaches:ra.rattaches,nonRattaches:volsNonRattaches(ra),...(ra.fixes?{fixes:ra.fixes}:{})}:null;
  if(!window.OrlyVolsPage||!OrlyVolsPage.compteRendu){report.textContent=reconnu+'\n'+texte;return;}
  if(ra)direRattachement(rattachement);
  report.innerHTML=OrlyVolsPage.compteRenduHTML(OrlyVolsPage.compteRendu({fichier:nom,reconnu,lignes:data.length,departs:data.filter(f=>f.sens==='DEP').length,
    retours:data.filter(f=>f.sens==='RET').length,periode:OrlyPeriode.decrire(data),...(rattachement?{rattachement}:{})}));
}
/** La notification de l'import qui rattache : « 960 vols rattachés, 12 non rattachés », et un bouton vers « Contrôles ».
 *  notifications.js, commun avec la version 2, ne porte pas de lien : le bouton s'ajoute ici, à la notification. */
function direRattachement(x){
  toast(OrlyVolsPage.phraseRattachement(x)+(x.nonRattaches?' : voir « Contrôles ».':'.'),{cle:'import-rattache'});
  const n=x.nonRattaches&&document.querySelector('#notifs .notif[data-cle="import-rattache"]'),fermer=n&&n.querySelector('.notif-fermer');
  if(!fermer)return;
  const b=document.createElement('button');
  b.type='button';b.className='notif-aller';b.dataset.page='mu-pas';b.textContent='Voir « Contrôles »';
  b.addEventListener('click',()=>fermer.click());
  fermer.before(b);
}
/** Le programme de vols remplacé (un import de vols, l'export Winrest) : un pas de l'historique, et il s'enregistre
 *  (évolution 30 a) ; rend le texte du compte rendu. */
function remplacerProgramme(entree,data){
  changerVols({entree,origine:'importe',jour:null,data});
  // Un programme daté (évolution 10) : la période qu'il couvre, les vols de chaque jour, un jour sans vol signalé.
  const periode=OrlyPeriode.decrire(data);
  return data.length+' lignes importées. '+data.filter(f=>f.sens==='DEP').length+' départs et '+data.filter(f=>f.sens==='RET').length+' retours.'
    +(periode?'\n'+OrlyPeriode.texteDuProgramme(periode).join('\n'):'');
}

/* ==========================================================================
 *  L'EXPORT WINREST DANS LA PAGE (banc d'essai, évolution 13 c —
 *  docs/BANC_ESSAI.md, § 14). Vols › Programme des vols : « Export Winrest
 *  (Flights) », à côté de l'import des vols ; le rapport sous l'import (les
 *  totaux, puis les listes repliées, le classeur) ; la section repliée
 *  « Règles d'import Winrest ». Le calcul est celui de l'outil
 *  (moteur/import-flights.js) ; le programme obtenu remplace le programme daté
 *  comme un import de CSV daté.
 *  Depuis le prompt 45b (e), l'écran dit « l'export de l'ERP », sans le nom du
 *  logiciel, et les règles s'ouvrent dans un panneau à côté de la page, par le
 *  bouton « Règles d'import ».
 * ==========================================================================*/
/** Ce seul import lit jusqu'à 30 Mo. */
const MAX_WINREST=30*1024*1024;
let rapportWinrest=null;
function installerWinrest(){
  // Les règles qu'un geste de « Contrôles » ou de « Commandes » écrit se défont, même sans leur section (évolution 26 e).
  inscrireHistoireRegles();
  const corps=document.getElementById('winrest-regles-corps');
  if(!corps||!window.OrlyWinrestVue)return;
  rendreReglesWinrest();
  corps.addEventListener('change',e=>changerRegleWinrest(e.target));
  corps.addEventListener('click',e=>{const b=e.target.closest('[data-wr-action]');if(b)agirRegleWinrest(b);});
  document.getElementById('winrest-rapport').addEventListener('click',e=>{if(e.target.closest('[data-wr-action=rapport-classeur]'))telechargerRapportWinrest();});
  installerPanneauRegles();
  installerPanneauRapport();
}
/* « Règles d'import » (prompt 45b e) : un bouton de « Programme des vols » ouvre les règles dans un panneau à côté (règle 7
 * de la charte) ; la page reste visible, son « ? » se ferme. « Fermer » ou Échap le referment, et il se ferme quand la
 * page change. Un geste du panneau est un pas de l'historique (`garderPasRegles`). */
function ouvrirReglesImport(oui){
  const p=document.getElementById('winrest-regles'),b=document.getElementById('vp-regles-btn');if(!p)return;
  const o=!!oui&&document.body.dataset.sous==='v-programme';
  if(o){ouvrirPageAide(false);ouvrirRapportImport(false);}
  p.hidden=!o;document.body.classList.toggle('avec-regles-import',o);if(b)b.setAttribute('aria-pressed',String(o));
  if(o)document.getElementById('winrest-regles-titre').focus({preventScroll:true});
}
function installerPanneauRegles(){
  const p=document.getElementById('winrest-regles'),b=document.getElementById('vp-regles-btn');if(!p||!b)return;
  b.addEventListener('click',()=>ouvrirReglesImport(p.hidden));
  const fermer=()=>{ouvrirReglesImport(false);b.focus({preventScroll:true});};
  document.getElementById('winrest-regles-fermer').addEventListener('click',fermer);
  // Échap le ferme, depuis le panneau ou depuis son bouton ; pas depuis un champ, qui garde son Échap.
  for(const el of [p,b])el.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden&&!e.target.closest('input,textarea,select')){e.stopPropagation();fermer();}});
  if(typeof MutationObserver==='function')new MutationObserver(r=>{if(!p.hidden&&pageChangee(r))ouvrirReglesImport(false);}).observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-sous','data-vue']});
}
/* Le rapport d'import (retouche 45b.1 d) : la page n'en garde qu'une ligne, « Rapport d'import : 64 vols gardés, 12
 * livraisons écartées. », et « Voir le rapport », qui l'ouvre dans un panneau à côté, comme « Règles d'import » : un seul
 * panneau à la fois (règle 7 de la charte), et rien ne s'y replie. La ligne reste jusqu'au prochain import, à « Annuler »,
 * « Retirer les vols » ou « Charger des vols d'exemple », comme le rapport avant elle ; le panneau se ferme quand la page
 * change, et « Voir le rapport » le rouvre. */
function montrerRapportImport(r){
  rapportWinrest=r;
  const box=document.getElementById('winrest-rapport');
  box.innerHTML=OrlyWinrestVue.rapportHTML(r);
  if(window.OrlyIcones)box.querySelectorAll('[data-ico]').forEach(x=>{if(!x.firstChild)x.innerHTML=OrlyIcones.ico(x.dataset.ico);});
  document.getElementById('winrest-ligne-texte').textContent=OrlyWinrestVue.ligne(r)+' ';
  document.getElementById('winrest-ligne').hidden=false;
}
function cacherRapportImport(){
  const l=document.getElementById('winrest-ligne');if(l)l.hidden=true;
  ouvrirRapportImport(false);
}
function ouvrirRapportImport(oui){
  const p=document.getElementById('winrest-rapport-panneau'),b=document.getElementById('vp-rapport-btn'),l=document.getElementById('winrest-ligne');if(!p)return;
  const o=!!oui&&document.body.dataset.sous==='v-programme'&&!!l&&!l.hidden;
  if(o){ouvrirPageAide(false);ouvrirReglesImport(false);}
  p.hidden=!o;document.body.classList.toggle('avec-rapport-import',o);if(b)b.setAttribute('aria-pressed',String(o));
  if(o)document.getElementById('winrest-rapport-titre').focus({preventScroll:true});
}
function installerPanneauRapport(){
  const p=document.getElementById('winrest-rapport-panneau'),b=document.getElementById('vp-rapport-btn');if(!p||!b)return;
  b.addEventListener('click',()=>ouvrirRapportImport(p.hidden));
  const fermer=()=>{ouvrirRapportImport(false);b.focus({preventScroll:true});};
  document.getElementById('winrest-rapport-fermer').addEventListener('click',fermer);
  // Échap le ferme, depuis le panneau ou depuis son bouton.
  for(const el of [p,b])el.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden){e.stopPropagation();fermer();}});
  if(typeof MutationObserver==='function')new MutationObserver(r=>{if(!p.hidden&&pageChangee(r))ouvrirRapportImport(false);}).observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-sous','data-vue']});
}
/** L'export de l'ERP, reconnu par « Importer des vols » : `feuilles` est déjà lu, `reconnu` dit le format. */
async function importWinrest(file,feuilles,reconnu){
  const report=document.getElementById('import-report');
  const fail=message=>{report.classList.add('error');report.textContent=message;};
  cacherRapportImport();
  try{
    const {regles,erreur}=reglesWinrest();
    if(erreur)throw new Error('Les règles d’import gardées sont illisibles ('+OrlyWinrestVue.raison(erreur)+') : corrigez-les dans « Règles d’import ». Aucune donnée remplacée.');
    const r=OrlyWinrest.convertir(OrlyWinrest.lignesDeLExport(feuilles),regles,{fichier:file.name});
    // Le rapport se lit même quand rien n'est gardé : il dit pourquoi.
    montrerRapportImport(r.rapport);
    if(!r.vols.length)throw new Error('Aucun vol gardé dans « '+file.name+' » : le rapport dit pourquoi. Aucune donnée remplacée.');
    // Le programme daté, lu par le même code qu'un CSV daté.
    const direct=OrlyUI.parseFlights(OrlyWinrest.versCsv(r.vols),{eta:true,spmlParCabine:true,date:true});
    // L'export s'enregistre en fiches, une par livraison, sans ses autres colonnes (évolution 30 a) ; la page lit ce
    // qu'elle a enregistré, qui doit être le programme que la conversion vient de donner.
    const entree=OrlyVolsEnregistres.deLExport(OrlyWinrest.lignesDeLExport(feuilles),{fichier:file.name});
    const data=OrlyVolsEnregistres.programme(entree,{regles});
    if(JSON.stringify(data)!==JSON.stringify(direct))throw new Error('l’enregistrement de cet export ne rend pas le même programme. Aucune donnée remplacée.');
    // La question d'avant de remplacer des vols importés (« Revenir aux vols d'exemple » la pose aussi).
    if(origineVols==='importe'&&!await OrlyNotif.demander('Les vols importés et les scénarios capturés seront remplacés par le programme tiré de l’export de l’ERP ('
      +r.vols.length+' vols).',{titre:'Remplacer le programme de vols ?',oui:'Remplacer le programme',danger:true})){
      report.classList.remove('error');report.textContent='Import annulé : le programme de vols n’a pas changé.';return;
    }
    reglesDeLaLecture=reglesImportBrutes();
    direImport(report,reconnu,entree,data);
  }catch(err){fail(reconnu+'\nExport de l’ERP non importé : '+(window.OrlyWinrestVue?OrlyWinrestVue.motsDuMetier(err.message):err.message));}
}
async function telechargerRapportWinrest(){
  if(!rapportWinrest)return;
  const p=rapportWinrest.periode,octets=OrlyEchangesWinrest.classeurDuRapport(rapportWinrest);
  // Compressé comme les classeurs de la correction 16 (c).
  OrlyTableur.telecharger('ory-import-winrest'+(p?'-'+p.debut+'-au-'+p.fin:'')+'.xlsx',window.OrlyClasseurCompresse?await OrlyClasseurCompresse.compresser(octets):octets);
}
function rendreReglesWinrest(){
  const {regles,erreur}=reglesWinrest();
  document.getElementById('winrest-regles-corps').innerHTML=OrlyWinrestVue.reglesHTML(regles,erreur);
}
/** Le refus d'une règle : la section reprend les règles gardées, et la raison se lit sous le champ (ou celui que le refus nomme). */
function refuserRegleWinrest(el,err,redessiner=true){
  const motif=OrlyWinrestVue.raison(err.message),fictif=el.closest('[data-wr-fictif]');
  const sel=OrlyWinrestVue.selecteur(el,fictif?OrlyWinrestVue.champNomme(err.message):null);
  if(redessiner)rendreReglesWinrest();
  const cible=redessiner?(sel&&document.querySelector('#winrest-regles-corps '+sel)):el;
  if(cible)OrlyChamps.refuser(cible,motif);else toast('Refusé : '+motif);
}
/** Ce que dit la notification d'une règle changée (prompt 45b e) : pas une phrase de routine, que la page tairait — elle
 *  porte « Annuler ». */
const PHRASE_REGLES='Règles d’import modifiées.';
/** Un champ des règles changé : validé, enregistré ; refusé, il reprend la valeur gardée. La ligne « nouveau » attend « Ajouter ». */
function changerRegleWinrest(el){
  if(el.closest('.wr-nouveau'))return;
  const alerte=!!document.querySelector('#winrest-regles-corps .wr-alerte'),avant=reglesImportBrutes();
  try{const x=OrlyWinrestVue.modifier(reglesWinrest().regles,el);if(!x)return;enregistrerReglesWinrest(x);}
  catch(err){refuserRegleWinrest(el,err);return;}
  if(alerte)rendreReglesWinrest();
  // Une valeur reprise telle quelle (le champ quitté sans changement réel) n'écrit rien : pas de pas dans l'historique.
  if(reglesImportBrutes()===avant)return;
  garderPasRegles(avant);
  suivreReglesImport(false);
  toast(PHRASE_REGLES);
}
/** Un bouton des règles : ajouter ou retirer un Guest type, un vol fictif. Un ajout refusé garde ce qui est tapé. */
function agirRegleWinrest(b){
  const ajout=/-ajouter$/.test(b.dataset.wrAction),tr=b.closest('tr'),avant=reglesImportBrutes();
  try{const x=OrlyWinrestVue.agir(reglesWinrest().regles,b);if(!x)return;enregistrerReglesWinrest(x);}
  catch(err){
    const champ=b.dataset.wrAction==='fictif-ajouter'?OrlyWinrestVue.champDuRefus(tr,err.message,'data-wr-nouveau-champ'):tr.querySelector('[data-wr-type-nouveau]');
    if(ajout&&champ)refuserRegleWinrest(champ,err,false);else toast('Refusé : '+OrlyWinrestVue.raison(err.message));
    return;
  }
  rendreReglesWinrest();
  if(reglesImportBrutes()===avant)return;
  garderPasRegles(avant);
  suivreReglesImport(false);
  toast(PHRASE_REGLES);
}
function exporterVols() {
  const octets=OrlyTableur.ecrireClasseur(OrlyEchanges.volsVersClasseur(Sim.dataCourante||[]));
  const nom=dataSource.replace(/\.[a-z]+$/i,'').replace(/[^\w.-]+/g,'-').slice(0,40)||'vols';
  OrlyTableur.telecharger('ory-vols-'+nom+'.xlsx',octets);
  toast('Programme de vols exporté');
}
/* L'export suit ce qu'on regarde : la journée du modèle par ateliers, telle
 * qu'elle est calculée. Il se fait en local, par téléchargement — rien ne part
 * ailleurs. On y met les départs, les classes et le journal des lots : de quoi
 * refaire les comptes dans un tableur sans relancer le site. */
/* (Évolution 22 e : « Exporter les résultats » a quitté la tête de la Synthèse ; la journée et la période s'exportent
 * dans « Fichiers », chacune sur sa ligne.) */
/** Le classeur de la période simulée : le même que `node outils/simuler-periode.cjs … --xlsx`. */
async function exporterPeriode(){
  const pe=Sim.periode;if(!pe||!pe.resultat||!pe.aJour())return;
  const r=pe.resultat,d=r.periode;
  // Avec une politique d'effectif (évolution 11 d) : le prévu calé de chaque ligne, sa bande P10–P90 ; depuis l'évolution
  // 32, celui du calage utilisé (sa politique, ses rôles et services).
  const prevu=Sim.calagePage?Sim.calagePage.prevuDesJours(r.bilan.joursTravail):null;
  // Les feuilles « Charge » et « Créneaux » (évolution 12 d) : echanges-charge.js, comme l'outil.
  const classeur=OrlyEchanges.periodeVersClasseur(r,{sauvegarde:'l’unité enregistrée dans ce navigateur',vols:dataSource,
    calculeLe:pe.calculeLe,reglages:{...(pe.reglages||{delaiChargement:CFG.loadDelay,decalage:CFG.shift}),...delaisDesCompagnies()},...(prevu?{prevu}:{})});
  // Avec un prévu calé : d'où vient le σ de la bande du total (correction 16), dans le Lisez-moi ; le statut et le besoin
  // « au plus » de chaque ligne, deux colonnes de plus dans la feuille Période (évolution 17 c).
  const avecPrevu=prevu&&window.OrlyEchangesCalage?OrlyEchangesCalage.avecPrevuCale(classeur,prevu):classeur;
  const octets=OrlyTableur.ecrireClasseur(window.OrlyEchangesCharge?OrlyEchangesCharge.avecCharge(avecPrevu,r):avecPrevu);
  // Compressé (correction 16 c), quand le navigateur le sait ; sinon tel quel, comme avant.
  OrlyTableur.telecharger('ory-periode-'+d.debut+'-au-'+d.fin+'.xlsx',window.OrlyClasseurCompresse?await OrlyClasseurCompresse.compresser(octets):octets);
  toast('Période exportée : du '+OrlyPeriode.dateLongue(d.debut)+' au '+OrlyPeriode.dateLongue(d.fin)+', en Excel.');
}
function exporter() {
  const r = (Sim.ateliers && Sim.ateliers.resultat) || null;
  const hh = t => t == null || !Number.isFinite(t) ? null : MoteurProduction.hhmm(t);
  const noms = {};
  for (const a of ((Sim.ateliers && Sim.ateliers.state.ateliers) || [])) noms[a.id] = a.nom;
  const data = {
    avertissement: 'PROTOTYPE — barème non calibré : résultats à lire comme un ordre de grandeur.',
    schemaVersion: '0.5', modele: 'ateliers', source: dataSource,
    instant: Sim.vue && !Sim.vue.vide ? hh(Sim.vue.t) : null,
    indicateurs: r && r.indicateurs ? r.indicateurs : null,
    // Les anomalies telles que le moteur les rend (évolution 19 a) : l'export ne change pas, la page les affiche avec ses mots.
    anomalies: r ? (r.anomalies || []).map(OrlyMotsMoteur.duMoteur) : [],
    departs: departsSuivis().map(d => ({
      id: d.id, compagnie: d.cie, depart: hh(d.depart), echeance: hh(d.echeance),
      fin: hh(d.fin), retard: d.retard,
      classes: d.classes.map(c => ({ id: c.id, pax: c.pax, fin: hh(c.etat.fin), absente: !!c.etat.absente }))
    })),
    classes: r ? Object.entries(r.parClasse || {}).map(([id, c]) => ({
      id, fin: hh(c.fin), echeance: hh(c.echeance), retard: c.retard ?? null, absente: !!c.absente })) : [],
    journal: r ? (r.lots || []).map(l => ({
      service: l.service, atelier: noms[l.atelier] || l.atelier || '', lot: l.nom || '', classes: l.classes || [],
      attente: Math.round(l.attente || 0), debut: hh(l.debut), fin: hh(l.fin),
      hommeMinutes: l.hommeMinutes == null ? null : Math.round(l.hommeMinutes),
      dispo: !!l.dispo })) : [],
    materiel: r ? r.materiel || null : null
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'newrest-orly-journee.json'; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Journée exportée');
}


/* Le rythme de travail, le temps de présence et une pause : reglages.js (commun avec la version 2) ne les dit que par
 * « … enregistré(e). », une routine que notifications.js tait. Évolution 37 (PROMPT 45e ; charte, règle 19) : quand un tel
 * geste a fait un pas, une notification dit ce qui a changé ; elle porte « Annuler », qui défait ce pas. */
function direLeBareme(R){
  if(!R||!window.OrlyReglagesDefaire||!window.OrlyNotif)return;
  const changer=R.changer;
  R.changer=function(fn,message,champ){
    const v=this.version,r=changer.call(this,fn,message,champ);
    if(this.version!==v&&OrlyNotif.ROUTINE.test(String(message||''))){
      const t=OrlyReglagesDefaire.direBareme(this.undo[this.undo.length-1],this.etat);
      if(t)OrlyNotif.notifier(t,{cle:'bareme'});
    }
    return r;
  };
}

/* Les réglages sortent du panneau étroit de droite pour occuper toute la
 * largeur, comme le Centre des flux. On DÉPLACE le nœud existant : toutes les
 * liaisons se font par identifiant, elles continuent de fonctionner telles quelles. */
function installerCentreReglages() {
  const hote=document.getElementById('view-reglages'),bloc=document.getElementById('panel-reglages'),
        donnees=document.getElementById('panel-donnees');
  if(!hote||!bloc)return;
  bloc.hidden=false;bloc.classList.remove('panel-content');bloc.classList.add('reglages-grille');
  Sim.reglages=new OrlyReglages.CentreReglages({
    hote:()=>hote,
    services:servicesDisponibles,
    parent:id=>{const a=annexes().find(z=>z.id===id);return a?a.parent:null;},
    // Les services qui portent une équipe : ce sont leurs lignes de barème qui
    // comptent d'abord, et il faut pouvoir les repérer dans la liste.
    occupes:()=>[...new Set(((Sim.ateliers&&Sim.ateliers.state.ateliers)||[]).map(a=>a.service))],
    // Les cases : une man-minute fixée dans une case prime, le récap le montre.
    ateliers:()=>(Sim.ateliers&&Sim.ateliers.state.ateliers)||[],
    // L'effectif d'une case, réglé depuis le récap des heures de travail.
    // L'effectif calculé d'une équipe (homme-minutes ÷ poste), ou null s'il se saisit.
    effectifCalcule:id=>{const at=Sim.ateliers;return at?at.effectifCalcule(at.state.ateliers.find(x=>x.id===id)):null;},
    personnes:(id,n)=>{const a=Sim.ateliers&&Sim.ateliers.state.ateliers.find(x=>x.id===id);if(!a)return false;
      return Sim.ateliers.changer(()=>{a.personnes=n;},'« '+a.nom+' » : '+n+(n>1?' personnes.':' personne.'));},
    // Le débit d'une commande sur un robot ; vide (null) : celui du robot.
    debitRobot:(id,cls,n)=>{const a=Sim.ateliers&&Sim.ateliers.state.ateliers.find(x=>x.id===id);if(!a)return false;
      return Sim.ateliers.changer(()=>{const d={...(a.debits||{})};if(n==null)delete d[cls];else d[cls]=n;if(Object.keys(d).length)a.debits=d;else delete a.debits;},
        '« '+a.nom+' » : '+MoteurProduction.libelleClasse(cls)+(n==null?' reprend le débit du robot.':' à '+n+' plateaux/h.'));},
    casesImportees:(par,debits)=>Sim.ateliers&&Sim.ateliers.changer(()=>{for(const a of Sim.ateliers.state.ateliers){
      if(par[a.id]!=null)a.personnes=par[a.id];
      if(debits[a.id]){a.debit=debits[a.id].debit;if(Object.keys(debits[a.id].debits).length)a.debits=debits[a.id].debits;else delete a.debits;}}},'Équipes mises à jour d’après le fichier.'),
    histoireCases:refaire=>Sim.ateliers&&Sim.ateliers.histoire(refaire),
    // Les compagnies × classes du moment, et le parcours de chacune : c'est ce
    // que le classeur du barème propose de renseigner, service par service.
    classes:()=>Sim.ateliers?Sim.ateliers.classes:[],
    // Les services par compagnie (l'armement) : leurs cases « AF/@ARM », et leur réglage.
    parCompagnie:()=>Sim.ateliers?Object.keys(Sim.ateliers.state.categories||{}).flatMap(s=>Sim.ateliers.classesDe(s)||[]):[],
    categories:()=>(Sim.ateliers&&Sim.ateliers.state.categories)||{},
    minutesCompagnie:(service,cie,n)=>{const at=Sim.ateliers,k=at&&((at.state.categories||{})[service]||[])[0];if(!k)return false;
      return at.changer(()=>{const x=at.state.categories[service][0],m={...(x.minutes||{})},commun=m['*'];
        // Saisie en heures (08/10) : égale à celle de toutes les compagnies, à l'affichage près, elle la suit.
        if(n==null||(commun!=null&&commun!==''&&MoteurProduction.versHeures(+commun)===MoteurProduction.versHeures(n)))delete m[cie];else m[cie]=n;x.minutes=m;},
        cie+' · '+k.nom+' : '+(n==null?'reprend la valeur de toutes les compagnies.':MoteurProduction.heuresFr(n)+' h par vol.'));},
    routes:cls=>MoteurProduction.routesDesClasses(cls,Sim.ateliers?Sim.ateliers.state:{}),
    routesSignature:()=>{const e=(Sim.ateliers&&Sim.ateliers.state)||{};return JSON.stringify([e.parcours,e.parcoursCabine,e.parcoursClasse]);},
    // Un service dont toutes les équipes sont des plonges, des mises à
    // disposition ou des robots ne lit pas le barème : inutile de le proposer.
    // Les équipes à la main constantes : leurs cellules du récap n'ont pas de minutes.
    constantes:()=>Sim.ateliers?Sim.ateliers.constantes():[],
    // Les robots que le calcul fait d'après le barème (banc d'essai, évolution 9) : leurs heures par vol au récap.
    robotsCalcules:()=>Sim.ateliers?Sim.ateliers.state.ateliers.filter(a=>a.type==='robot'&&Sim.ateliers.effectifCalcule(a)).map(a=>a.id):[],
    sansBareme:()=>{
      const par=new Map();
      for(const a of ((Sim.ateliers&&Sim.ateliers.state.ateliers)||[]))
        // Un poste qui ne dépend pas des vols n'a pas de minutes par vol (06/10).
        // Un robot calculé d'après le barème (banc d'essai, évolution 9) le lit aussi.
        par.set(a.service,(par.get(a.service)||false)||(a.type==='manuel'&&Sim.ateliers.dependDesVols(a))||Sim.ateliers.robotCalcule(a));
      // Un service par compagnie (l'armement) a ses minutes dans sa fiche, pas dans le barème.
      const parCompagnie=Object.keys((Sim.ateliers&&Sim.ateliers.state.categories)||{});
      return [...new Set([...par].filter(([,manuel])=>!manuel).map(([s])=>s).concat(parCompagnie))];
    },
    delaiChargement:()=>CFG.loadDelay,
    change:()=>{suivreGestes();if(Sim.ateliers)Sim.ateliers.rendre();majDemarrage();if(Sim.vue)Sim.vue.recalculer();renderReglageHeuresSup();renderReglageRenforts();renderReglageOrdre();renderReglageSeuils();},
    notify:toast
  });
  direLeBareme(Sim.reglages);
  // Les vols s'importent dans « Données › Vols » ; leurs horaires (décalage,
  // délai de chargement) se règlent dans « Simulation › Réglages de la simulation ».
  const volsDonnees=document.getElementById('vols-donnees');
  const horaires=document.getElementById('panneau-horaires');

  // Comparer deux essais : c'est un regard sur la journée, il en est un onglet.
  const comparer=document.getElementById('view-comparer');
  if(comparer)comparer.appendChild(bloc);
  // Le programme de vols rejoint « Données › Vols » ; la sauvegarde et les limites du
  // calcul, qui valent pour tout le travail, un onglet de « L'unité ».
  if(donnees){
    donnees.hidden=false;donnees.classList.remove('panel-content');donnees.classList.add('reglages-grille');
    const programme=donnees.querySelector('.panneau');
    if(volsDonnees&&programme)volsDonnees.appendChild(programme);
    donnees.dataset.sous='u-sauvegarde';
    const unite=document.getElementById('view-flux');
    if(unite)unite.appendChild(donnees);
  }
  // « Calage » (évolution 32, seconde moitié) : sa page, dans la vue des équipes, comme en version 2 ; calage-page.js la dessine.
  const vueEquipes=document.getElementById('view-ateliers');
  if(vueEquipes&&!document.getElementById('rg-calage')){
    const ca=document.createElement('section');ca.id='rg-calage';ca.className='ca-page';ca.dataset.sous='rg-calage';ca.setAttribute('aria-label','Calage');
    vueEquipes.appendChild(ca);
  }
  // Les horaires des vols (délai de chargement, décalage) sont un réglage de la
  // simulation : ils rejoignent « Simulation › Réglages de la simulation ».
  const simHoraires=document.getElementById('rg-sim-horaires');
  if(simHoraires&&horaires)simHoraires.appendChild(horaires);
  // La version servie aide à diagnostiquer un cache périmé : elle n'a rien à
  // faire au milieu des réglages. PROMPT 45c (g) : elle finit la vue « Sauvegarde » de « Fichiers » (avant : les limites
  // du calcul, qui sont derrière le « ? »).
  const version=document.getElementById('rg-version'),sauvegarde=document.getElementById('fi-sauvegarde');
  if(version&&sauvegarde){delete version.dataset.sous;sauvegarde.appendChild(version);}
}
function showView(name) {
  if(editMode && name!=='plan')return;
  activeView=name;
  document.body.dataset.vue=name;
  const accueil=document.getElementById('view-accueil');
  if(accueil)accueil.hidden=name!=='accueil';
  if(name==='accueil'){pause();window.scrollTo(0,0);}
  if(name==='ateliers'){pause();if(Sim.ateliers)Sim.ateliers.rendre();}
  document.body.classList.toggle('ateliers-open',name==='ateliers');
  document.getElementById('view-ateliers').hidden=name!=='ateliers';
  document.body.classList.toggle('flows-open',name==='flux');
  document.getElementById('view-flux').hidden=name!=='flux';
  document.getElementById('view-reglages').hidden=name!=='reglages';
  if(name==='flux'&&Sim.flows)Sim.flows.refresh();
  document.body.classList.toggle('reglages-open',name==='reglages');
  document.getElementById('view-plan').hidden=name!=='plan';
  document.getElementById('view-vols').hidden=name!=='vols';
  document.querySelector('.plan-tete').hidden=name!=='plan';
  document.getElementById('plan-bande').hidden=name!=='plan';
  majDemarrage();
  if(name==='vols')renderFlights();
  // La vue est affichée, son onglet connu : on dessine ce qu'il montre, et la
  // fenêtre d'une case peut mesurer où se caler.
  if(name==='ateliers'&&Sim.ateliers)Sim.ateliers.surOnglet(document.body.dataset.sous);
}
/* Les vols du jour, sous l'import (évolution 19 e) : les départs que la journée simule, triés par heure, avec une
 * recherche. Le tableau est celui de vols-page.js ; rien n'est calculé ici.
 * Un programme daté a une seconde vue du tableau (prompt 45b e) : « Jour par jour », ce que disait « Le détail jour par
 * jour » du compte rendu — chaque jour du programme, ses départs, ses retours. La recherche vaut pour les deux vues. */
function renderVolsDuJour(){
  const box=document.getElementById('vp-tableau');if(!box||!window.OrlyVolsPage)return;
  const champ=document.getElementById('vp-recherche'),cherche=champ?champ.value:'',compte=document.getElementById('vp-compte');
  const programme=programmeDate(),vues=document.getElementById('vp-vues'),jours=!!programme&&Sim.volsVue==='jours';
  if(vues){
    vues.hidden=!programme;
    for(const b of vues.querySelectorAll('[data-vp-vue]'))b.setAttribute('aria-pressed',String(b.dataset.vpVue===(jours?'jours':'heure')));
  }
  const titre=document.getElementById('vp-titre');
  if(titre)titre.textContent=jours?'Les vols, jour par jour':'Les vols du jour';
  if(jours){
    const ids=window.OrlyCompagnies&&Sim.ateliers?OrlyCompagnies.idsDesDepartsFixes(programme,Sim.ateliers.compagnies):new Set();
    const r=OrlyVolsPage.parJour(descriptionDuProgramme(programme),programme,cherche,ids,Sim.jourVols);
    box.innerHTML=OrlyVolsPage.tableauParJour(r);
    if(compte)compte.textContent=OrlyVolsPage.compteParJour(r);
    return;
  }
  const r=OrlyVolsPage.lignes(flights,cherche,departsFixesDuJour());
  box.innerHTML=OrlyVolsPage.tableau(r);
  if(compte)compte.textContent=OrlyVolsPage.compte(r)+(Sim.jourVols?' · journée du '+OrlyPeriode.dateLongue(Sim.jourVols):'')
    +(CFG.shift?' · heures décalées de '+(CFG.shift>0?'+':'−')+Math.abs(CFG.shift)+' min (Réglages de la simulation)':'');
}
/** « Par heure · Jour par jour » : la vue choisie vaut pour la visite ; le focus reste sur le bouton. */
function choisirVueDesVols(vue){
  Sim.volsVue=vue==='jours'?'jours':'heure';
  renderVolsDuJour();
}
function updateSource() {
  majDemarrage();
  renderVolsDuJour();
  // Les vols d'exemple disent quelles compagnies ont reçu des vols d'essai.
  const essai=[...new Set(flights.filter(f=>f.essai).map(f=>f.cie))];
  document.getElementById('source-label').textContent=titreDesVols()+(essai.length?' + vols d’essai : '+essai.join(', '):'');
  direVolsCharges();
  // Évolution 27 (c) : les départs fixes, à part.
  const fixes=departsFixesDuJour().size;
  document.getElementById('source-count').textContent=nombreDeDeparts()+' départs · '+flights.filter(f=>f.sens==='RET').length+' retours'
    +(fixes?' · '+fixes+(fixes>1?' départs fixes':' départ fixe'):'')
    +(Sim.jourVols?' · journée du '+OrlyPeriode.dateLongue(Sim.jourVols):'');
}
/** « Programme des vols » dit ce qui est chargé (évolution 30 a) : « 960 vols, du 01/03 au 31/03, importés le 12/03 à
 *  09:40 » ; le geste « Retirer les vols » n'existe qu'avec des vols importés ; une écriture refusée reste dite. */
function direVolsCharges(){
  const box=document.getElementById('vols-charges'),retirer=document.getElementById('vols-retirer'),exemple=document.getElementById('vols-exemple');
  // « Retirer les vols » : tant qu'il y en a ; « Charger des vols d'exemple » : à 0 vol seulement (évolution 30 b).
  if(retirer)retirer.hidden=aucunVol();
  if(exemple)exemple.hidden=!aucunVol();
  direAucunVol();
  direOrigineDesVols();
  if(!box||!window.OrlyVolsPage||!OrlyVolsPage.charges)return;
  const data=Sim.dataCourante||[],d=entreeVols?descriptionDuProgramme(data):null;
  const morceaux=entreeVols?OrlyVolsPage.charges({source:entreeVols.source,vols:data.length,periode:d?{debut:d.debut,fin:d.fin}:null,importeLe:entreeVols.importeLe}):[];
  box.innerHTML=morceaux.map(m=>'<span>'+escapeHTML(m)+'</span>').join(' ')
    +(volsNonEnregistres?' <span class="vols-non-enregistres">Non enregistrés : exportez une sauvegarde.</span>':'');
  box.hidden=!box.firstChild;
  const report=document.getElementById('import-report');
  if(report&&erreurVols&&!report.classList.contains('error')){report.classList.add('error');report.textContent=erreurVols;}
}
/* La barre du haut dit d'où vient la journée (évolution 30 d), à côté de l'état de sauvegarde : « vols importés le 12/03 »,
 * « vols d'exemple » ou « aucun vol » — à 0 vol avec un départ fixe, « commandes fixes seules » (retouche 44.1) ; un clic
 * mène à « Programme des vols » (`data-page`). La date se retire sur une barre étroite ; l'infobulle dit la phrase entière. */
function direOrigineDesVols(){
  const b=document.getElementById('vols-origine');
  if(!b||!window.OrlyVolsPage||!OrlyVolsPage.origine)return;
  const data=Sim.dataCourante||[],d=entreeVols?descriptionDuProgramme(data):null;
  const o=OrlyVolsPage.origine(entreeVols?{source:entreeVols.source,vols:data.length,periode:d?{debut:d.debut,fin:d.fin}:null,importeLe:entreeVols.importeLe}:null,
    {fixes:aucunVol()?departsFixesDuJour().size:0});
  const mot=b.querySelector('.vols-origine-mot');
  if(b.dataset.etat!==o.etat)b.dataset.etat=o.etat;
  if(mot&&mot.textContent!==o.texte){
    const quand=document.createElement('span');
    quand.className='vols-origine-quand';quand.textContent=o.quand;
    mot.textContent=o.mot;mot.appendChild(quand);
  }
  if(b.title!==o.titre)b.title=o.titre;
}
/* À 0 vol (évolution 30 b), chaque page de « Lire » dit une seule chose à la place de son contenu : « Aucun vol. Importez
 * votre programme pour lire cette page. », avec le bouton « Programme des vols ». La page le sait par `data-aucun-vol`, sur
 * `body` ; la règle qui cache le contenu de ces pages, et d'elles seules, est écrite une fois, d'après le menu.
 * Une commande fixe se lit (retouche 44.1) : si la journée calculée a au moins un départ fixe, les pages de « Lire »
 * montrent leur contenu, comme avec des vols ; la barre du haut dit « commandes fixes seules ». */
function direAucunVol(){
  document.body.toggleAttribute('data-aucun-vol',aucunVol()&&!commandesFixesSeules());
  if(document.getElementById('regle-aucun-vol')||!window.OrlyOnglets)return;
  const lire=OrlyOnglets.PARTIES.filter(p=>p.bloc==='lire').flatMap(p=>OrlyOnglets.pagesDe(p.id)).filter(Boolean).map(pg=>pg.id);
  if(!lire.length)return;
  const ici=':is('+lire.map(id=>'[data-sous="'+id+'"]').join(',')+')',style=document.createElement('style');
  style.id='regle-aucun-vol';
  style.textContent='body[data-aucun-vol]'+ici+' #workspace>.col-plan>:not(#tete-page):not(#aucun-vol),'
    +'body[data-aucun-vol]'+ici+' #workspace>aside,body[data-aucun-vol]'+ici+' #tete-page .view-intro,body[data-aucun-vol]'+ici+' #so-outils{display:none!important}'
    +'body[data-aucun-vol]'+ici+' #aucun-vol{display:flex}';
  document.head.appendChild(style);
}
/* L'état de lecture appartient désormais à la vue. Il ne reste ici que ce qui
 * concerne l'édition du plan : pendant qu'on déplace des zones, on ne change
 * pas d'onglet. Les réglages, eux, ne se verrouillent plus — la journée est
 * recalculée à chaque frappe, il n'y a plus d'« essai en cours » à protéger. */
function updateRunState() {
  if (editMode) {
    const e = document.getElementById('run-state');
    if (e) e.textContent = 'Édition du plan';
  } else if (Sim.vue) Sim.vue.rendreTransport();
  // Pendant l'édition du plan, le menu attend : on termine d'abord l'édition.
  document.querySelectorAll('[data-vers-partie],#menu [data-page],#ariane [data-page],#btn-sauvegarde,#btn-lecture-seule').forEach(b => b.disabled = editMode);
  if (Sim.onglets) Sim.onglets.rendre();
  majAnnuler();
}

/* ==========================================================================
 *  SUIVI DES DÉPARTS
 *  Le modèle par ateliers ne fabrique pas des vols, il fabrique des
 *  **compagnies × classes** — un vol en emporte plusieurs, et une classe sert
 *  plusieurs vols. Un départ est donc prêt quand **toutes** ses classes sont
 *  sorties, et c'est la dernière qui fixe son heure. C'est elle qu'on nomme :
 *  à elle seule, elle explique le retard.
 * ==========================================================================*/
function departsSuivis() {
  const r = (Sim.ateliers && Sim.ateliers.resultat) || null;
  if (!r || !r.classes) return [];
  const par = r.parClasse || {};
  const out = new Map();
  for (const c of r.classes) {
    for (const v of (c.vols || [])) {
      let d = out.get(v.id);
      if (!d) { d = { id: v.id, cie: c.cie, depart: v.depart, echeance: v.echeance, classes: [] }; out.set(v.id, d); }
      d.depart = Math.min(d.depart, v.depart);
      d.echeance = Math.min(d.echeance, v.echeance);
      d.classes.push({ id: c.id, cabine: c.cabine, pax: v.pax, etat: par[c.id] || {} });
    }
  }
  // Avec un handling, un vol est prêt quand il est CHARGÉ, et il doit l'être
  // à son départ ; ses classes, elles, devaient être au handling avant.
  const charges = new Map((r.vols || []).map(v => [v.id, v]));
  // Un départ d'une commande fixe (évolution 27 c) garde sa ligne, marquée : le nombre de vols ne le compte pas.
  const fixes = departsFixesDuJour();
  for (const d of out.values()) {
    if (fixes.has(String(d.id))) d.fixe = true;
    const fins = d.classes.map(c => c.etat.fin);
    d.fin = fins.every(f => f != null) ? Math.max(...fins) : null;
    const h = charges.get(d.id);
    if (h) {
      // Un handling 24 h/24 doit avoir chargé le vol avant sa limite (départ − marge), pas seulement à son départ.
      d.handling = h; d.complet = d.fin;
      d.fin = h.fin; d.echeance = h.limite ?? d.depart;
      d.dernier = h.fin == null ? d.classes.find(c => c.etat.fin == null) || null : d.classes.find(c => c.etat.fin === d.complet) || null;
      d.retard = h.fin == null ? null : Math.max(0, Math.round(h.fin - d.echeance));
      continue;
    }
    // La dernière classe fixe l'heure du vol : c'est elle qu'il faut regarder.
    d.dernier = d.fin == null
      ? d.classes.find(c => c.etat.fin == null)
      : d.classes.find(c => c.etat.fin === d.fin);
    d.retard = d.fin == null ? null : Math.max(0, Math.round(d.fin - d.echeance));
  }
  return [...out.values()].sort((a, b) => a.echeance - b.echeance);
}

/* Prompt 45b (c) : « Détails › Vols » ne replie plus rien. Les trois compteurs du haut choisissent ce que montre la
 * liste : les vols à l'heure, en retard, ou jamais chargés (ou sans équipe) ; « en retard » par défaut s'il y en a, sinon
 * « à l'heure ». Le choix tient pour la visite (`Sim.volsGroupe`). Une recherche cherche dans tous les vols. */
const GROUPES_DES_VOLS={ontime:['ready'],late:['late'],pending:['pending','overdue','orphan']};
/** « 12 vols et 1 départ fixe chargés à l'heure » : ce que montre la liste, quand elle porte des départs fixes (les
 *  compteurs ne les comptent pas, évolution 27 c ; le nombre de vols non plus). */
function direGroupeDesVols(liste,charge,groupe){
  const n=liste.filter(d=>!d.fixe).length,f=liste.length-n,pl=n+f>1;
  const qui=[n?n+(n>1?' vols':' vol'):'',f?f+(f>1?' départs fixes':' départ fixe'):''].filter(Boolean).join(' et ');
  const etat=groupe==='pending'?(charge?(pl?'jamais chargés':'jamais chargé'):(pl?'pas prêts':'pas prêt'))+' ou sans équipe'
    :(charge?(pl?'chargés':'chargé'):(pl?'prêts':'prêt'))+(groupe==='late'?' en retard':' à l’heure');
  return qui+' '+etat;
}
/** Le handling charge-t-il chacun de ces départs (évolution 46 e) ? Alors ils sont « chargés » ; sinon, « prêts » : un vol
 *  que personne ne charge n'est pas dit chargé (règle 24). La ligne du haut, elle, ne compte que les vols du handling. */
const chargesParLeHandling=liste=>liste.length>0&&liste.every(d=>!!d.handling);
/** Le groupe que montre la liste : celui qu'on a choisi, sinon « en retard » s'il y en a, sinon « à l'heure » ; et, quand
 *  aucun vol n'est à l'heure non plus, « jamais chargés » (une liste vide ne dirait rien). Les compteurs ne comptent pas les
 *  départs fixes (évolution 27 c) : le choix non plus. */
function groupeDesVols(tous,etatDe){
  if(Sim.volsGroupe&&GROUPES_DES_VOLS[Sim.volsGroupe])return Sim.volsGroupe;
  const a=g=>tous.some(d=>!d.fixe&&GROUPES_DES_VOLS[g].includes(etatDe(d)));
  return a('late')?'late':a('ontime')||!a('pending')?'ontime':'pending';
}
function renderFlights() {
  if (activeView !== 'vols') return;
  // Le tableau des vols est le bilan de la journée entière : il ne suit pas
  // l'heure rejouée dans « La journée ».
  const t = Infinity;
  const search = document.getElementById('flight-search').value.trim().toLowerCase();
  // Une classe que personne ne fabrique ne sera jamais prête : ce n'est pas un
  // retard à attendre, c'est un atelier à décrire. On le dit tel quel.
  const orphelines = d => d.classes.filter(c => c.etat.absente);
  // Un vol que le handling charge est à l'heure comme le compte la ligne du haut (évolution 46 e) : le verdict du calcul
  // (`aHeure`), pas son retard arrondi à la minute.
  const etatDe = d => orphelines(d).length ? 'orphan'
    : d.fin == null || d.fin > t ? (t > d.echeance ? 'overdue' : 'pending')
    : (d.handling ? !d.handling.aHeure : d.retard > 0) ? 'late' : 'ready';
  const mot = { ready: 'Prêt à l’heure', late: 'Prêt en retard', overdue: 'En retard',
    pending: 'Pas encore prêt', orphan: 'Commandes sans équipe' };
  const tous = departsSuivis(), groupe = search ? null : groupeDesVols(tous, etatDe);
  const lignes = tous.filter(d => (search ? (d.id + ' ' + d.cie).toLowerCase().includes(search) : GROUPES_DES_VOLS[groupe].includes(etatDe(d))));
  // En tête, les comptes, les mêmes mots que la Synthèse (évolution 15 c). Un handling qui ne charge qu'une partie des vols :
  // la ligne dit aussi les vols que personne ne charge (évolution 48 c) ; les départs fixes n'y comptent pas.
  const r15 = (Sim.ateliers && Sim.ateliers.resultat) || null, comptes = document.getElementById('vols-comptes');
  const sansHandling = tous.filter(d => !d.fixe && !d.handling).length;
  if (comptes) comptes.innerHTML = r15 && r15.ok && window.OrlyReponses && window.OrlySyntheseVue ? OrlySyntheseVue.listeDesComptes(comptesDuJour(r15), 'vols', { sansHandling }) : '';

  const I = window.OrlyIcones, hh = MoteurProduction.hhmm;
  const icoEtat = { ready: 'check', late: 'sablier', overdue: 'alerte', pending: 'chrono', orphan: 'equipe' };
  const nomCab = k => (MoteurProduction.NOM_CABINE || {})[k] || k;
  // Chaque repas du vol : une pastille de la couleur de sa classe, et son état.
  const pastille = c => {
    const k = c.cabine || c.id.slice(c.id.lastIndexOf('/') + 1), e = c.etat;
    const etat = e.absente ? 'sans' : e.fin == null ? 'attente' : e.aHeure === false || (e.retard > 0) ? 'tard' : 'ok';
    const dit = e.absente ? 'pas encore d’équipe' : e.fin == null ? 'pas prête'
      : 'prête à ' + hh(e.fin) + (e.retard > 0 ? ' (+' + MoteurProduction.dureeLisible(e.retard) + ')' : '');
    return '<span class="rc ' + etat + '" title="' + escapeHTML(nomCab(k) + ' : ' + dit) + '">'
      + '<span class="puce-classe" data-cab="' + escapeHTML(k) + '"></span>' + escapeHTML(nomCab(k))
      + (etat === 'sans' ? '<span class="sr-only"> : pas encore d’équipe</span>' : '') + '</span>';
  };
  const fixes = groupe && lignes.some(d => d.fixe) ? '<tr class="vol-groupe"><td colspan="5">' + direGroupeDesVols(lignes, chargesParLeHandling(lignes), groupe) + '</td></tr>' : '';
  const html = fixes + lignes.map(d => {
    const e = etatDe(d);
    return '<tr class="vol-' + e + '"><td class="vol-heure">' + hh(d.depart) + '</td>'
      + '<td><strong>' + escapeHTML(d.id) + '</strong><small>' + escapeHTML(d.cie)
      + ' · ' + d.classes.length + ' classe' + (d.classes.length > 1 ? 's' : '') + (d.fixe ? ' · fixe' : '') + '</small></td>'
      + '<td class="vol-avant">' + hh(d.echeance) + '</td>'
      + '<td><span class="status ' + e + '">' + (I ? I.ico(icoEtat[e]) : '') + mot[e] + '</span>'
      + (d.fin != null && d.fin <= t ? '<small>' + (d.handling ? 'chargé à ' : 'prêt à ') + hh(d.fin)
          + (d.retard ? ' · +' + MoteurProduction.dureeLisible(d.retard) : '')
          + (d.handling && d.handling.chauffeurs ? ' · ' + d.handling.chauffeurs + (d.handling.chauffeurs > 1 ? ' chauffeurs' : ' chauffeur')
            + (d.handling.attenteChauffeurs >= 1 ? ' (attendus ' + MoteurProduction.dureeLisible(d.handling.attenteChauffeurs) + ')' : '') : '') + '</small>'
        : d.handling && d.handling.etat === 'chauffeurs' ? '<small>pas assez de chauffeurs (' + d.handling.chauffeurs + ' pour un ' + (d.handling.categorie === 'long' ? 'long' : 'court') + ' courrier)</small>'
        : d.handling && d.handling.etat === 'bloque' ? '<small>le handling attend ' + escapeHTML((d.handling.attendu || []).map(x => MoteurProduction.libelleClasse(x.classe)).join(', ') || 'un vol précédent') + '</small>'
        : d.handling && d.handling.etat === 'poste' ? '<small>poste du handling fini</small>'
        : d.handling && d.handling.etat === 'vehicule' ? '<small>pas de véhicule libre (' + (d.handling.vehicule === 'vl' ? 'VL' : 'gros camion') + ')</small>'
        : d.handling && d.handling.etat === 'fenetre' ? '<small>pas le temps de le charger avant ' + hh(d.handling.limite) + '</small>' : '')
      + (d.handling && d.handling.cause && d.fin != null ? '<small>en retard : ' + { commande: 'commande pas prête', chauffeur: 'faute de chauffeur', vehicule: 'faute de véhicule', fenetre: 'fenêtre trop courte' }[d.handling.cause] + '</small>' : '')
      + '</td><td><div class="vol-repas">' + d.classes.map(pastille).join('') + '</div></td></tr>';
  }).join('') || '<tr><td colspan="5" class="empty-state">' + (search ? 'Aucun départ ne correspond à cette recherche.' : 'Aucun vol à montrer ici.') + '</td></tr>';
  renderFriseVols(tous, etatDe, mot, icoEtat, groupe);
  renderHandlingVols();

  const body = document.getElementById('flight-rows');
  if (body.innerHTML !== html) body.innerHTML = html;
}

/* Le Robot (28/09) : un service à part, rattaché au Montage, qui remplace le
 * Montage sur le chemin de TX, CRL et FBU Économie. Fait une fois : l'état
 * des cases le retient (« robot-eco »), et « Annuler » le défait. */
const ROBOT_ECO=['TX/YC','CRL/YC','FBU/YC'];
/* Évolution 55 (a) : une unité ouverte depuis le 02/10 porte « sans-qr-dl » — la page le marque à la première ouverture
 * de toute unité, et elle savait déjà faire le Robot, l'armement et « le handling seul ». Une unité créée depuis (une unité
 * neuve, ou sa sauvegarde) n'a donc rien d'ancien à reprendre : ces mises à niveau-là ne valent que pour une sauvegarde
 * d'avant, à sa première ouverture, avant « sans-qr-dl ». Une unité neuve naît avec toutes (ateliers.js, MISES_A_NIVEAU). */
const ouverteDepuisLe0210=at=>(at.state.migrations||[]).includes('sans-qr-dl');
function migrerRobot(){
  const at=Sim.ateliers;if(!at||!Sim.editor)return;
  if((at.state.migrations||[]).includes('robot-eco')||ouverteDepuisLe0210(at))return;
  const presentes=ROBOT_ECO.filter(c=>at.classes.some(k=>k.id===c));
  // Seulement une organisation décrite : l'une de ces commandes a déjà son
  // chemin, par le Montage. Sinon (première visite, chiffres d'exemple), rien.
  const decrite=presentes.some(c=>{const p=OrlyParcours.cheminDe(at.state,c);return p&&MoteurProduction.servicesDuParcours(p).includes('prepa');});
  if(!decrite)return;
  let z=Sim.editor.state.zones.find(v=>!v.retire&&/^robot$/i.test(nomLisible(v.nom).trim()));
  if(!z){const id=Sim.editor.nouveauService('Robot','prepa');z=Sim.editor.state.zones.find(v=>v.id===id);}
  if(!z)return;
  let faites=[];
  at.migrer(()=>{faites=OrlyParcours.remplacerEtape(at.state,'prepa',z.id,presentes,at.classes,nomLisible(z.nom),nomDeService);
    at.state.migrations=[...(at.state.migrations||[]),'robot-eco'];},'');
  // (Évolution 46 a : moins de 12 mots ; la notification porte « Annuler », la fiche du Robot dit ce qu'il reste à régler.)
  if(faites.length)at.rendre('Robot : il remplace le Montage sur le chemin de '+faites.map(MoteurProduction.libelleClasse).join(', ')+'.');
}


/* LE JEU D'ESSAI SUIT L'UNITÉ (retour d'usage du 02/10 : « supprime QR et DL
 * de la simulation et rajoute des vols des compagnies que j'utilise pour la
 * prépa »). Tant que le programme est celui de démonstration, chaque compagnie
 * que vos équipes préparent ou que vous avez ajoutée, sans départ, y reçoit
 * des vols d'essai (OrlyDemo.completer) ; il se relit quand cette liste change.
 * Un programme importé n'est jamais complété. Depuis l'évolution 30 (b), les
 * vols d'exemple ne se chargent que sur demande : à 0 vol, aucun vol d'essai
 * ne s'ajoute — ils ont disparu avec les vols d'exemple chargés d'office. */
let cleDemo='';
function suivreDemo(){
  if(!programmeDExemple()||!Sim.ateliers)return false;
  // Les vols d'exemple de l'unité (vols-enregistres.js, que les outils appellent aussi) : avec la liste des compagnies
  // (évolution 26 b), chaque compagnie de la liste compte comme une compagnie ajoutée ; une compagnie « Fixe, sans vol »
  // (évolution 26 d) ne reçoit pas de vols d'essai — ses départs sont ses commandes fixes.
  const data=OrlyVolsEnregistres.exemplePour(Sim.ateliers.state);
  const cle=data.map(v=>v.id).join(',');
  if(cle===cleDemo)return false;
  cleDemo=cle;Sim.dataCourante=data;chargerVols(data);
  return true;
}

/* QR et DL sortent de la simulation (même retour d'usage) : leurs cases
 * cochées, leurs chemins à elles, leurs réglages s'en vont, une fois. */
function migrerSansQrDl(){
  const at=Sim.ateliers;if(!at||(at.state.migrations||[]).includes('sans-qr-dl'))return;
  const sort=x=>/^(QR|DL)$/i.test(String(x).trim());
  const deCie=id=>sort(String(id).slice(0,String(id).lastIndexOf('/')));
  let n=0;
  at.migrer(()=>{
    const st=at.state,avant=JSON.stringify(st);
    for(const a of st.ateliers){
      if(Array.isArray(a.lots))a.lots=a.lots.map(l=>[].concat(l).filter(id=>!deCie(id))).filter(l=>l.length);
      if(Array.isArray(a.compagnies))a.compagnies=a.compagnies.filter(c=>!sort(c));
      if(a.durees)for(const k of Object.keys(a.durees))if(sort(k))delete a.durees[k];
    }
    st.exclues=(st.exclues||[]).filter(id=>!deCie(id));
    st.ajoutees=(st.ajoutees||[]).filter(c=>!sort(c.cie));
    const pc=st.parcoursClasse||{},orphelins=new Set();
    for(const k of Object.keys(pc))if(deCie(k)){orphelins.add(pc[k]);delete pc[k];}
    // Le chemin à elle d'une commande retirée part avec elle (pas un flux partagé).
    st.parcours=(st.parcours||[]).filter(p=>!(orphelins.has(p.id)&&!p.type&&!Object.values(pc).includes(p.id)));
    for(const l of Object.values(st.categories||{}))for(const k of l)for(const c of Object.keys(k.minutes||{}))if(sort(c))delete k.minutes[c];
    n=avant!==JSON.stringify(st);
    st.migrations=[...(st.migrations||[]),'sans-qr-dl'];
  },'');
  if(n)at.rendre('QR et DL retirées de la simulation, avec leurs réglages.');
}

/* L'armement (retour d'usage du 02/10 : « intègre pour moi l'armement sur tous
 * les chemins et lie-le uniquement au handling » ; puis « le handling est le
 * handling, CF food c'est juste une zone tampon »). Fait une fois, dès qu'un
 * handling existe : chaque service « Armement » travaille par compagnie (ses
 * cases par classe deviennent des cases par compagnie), et il entre dans tous
 * les chemins en branche à part, avec une seule flèche, vers le handling.
 * L'état le retient (« armement-handling ») ; « Annuler » le défait. */
/* CF départ food n'est pas le handling (retour d'usage du 05/10). La zone
 * « handling » du plan s'appelle CF DÉPART FOOD : des checkeurs y vérifient les
 * trolleys, à heures fixes, avant que le handling les charge. Un handling rangé
 * là passe dans son service à lui (« Handling »), avec ses réglages et sa place
 * dans chaque chemin ; CF départ food redevient un service avec ses équipes. */
function migrerCfDepart(){
  const at=Sim.ateliers;if(!at)return;
  // Une unité neuve (évolution 55 a) : née avec « cf-depart », elle n'a pas de handling d'avant à séparer.
  if((at.state.migrations||[]).includes('cf-depart'))return;
  const zone=(Sim.editor&&Sim.editor.state.zones||[]).find(z=>z.id==='handling');
  if(!zone||/handling|chargement/i.test(zone.nom||''))return;      // la zone EST le handling : rien à séparer
  if(!at.state.ateliers.some(a=>a.service==='handling'&&a.type==='handling'))return;
  const autre=servicesDisponibles().find(s=>s.id!=='handling'&&/handling|chargement/i.test(s.nom));
  const vers=autre?autre.id:Sim.editor.nouveauService('Handling','handling',false);
  if(!vers)return;
  let n=0;
  at.migrer(()=>{n=OrlyParcours.separerHandling(at.state,'handling',vers);},'');
  if(n)at.rendre('Handling : son propre service ; CF départ food reste aux checkeurs.');
}
function migrerArmement(){
  const at=Sim.ateliers;if(!at)return;
  const faites=at.state.migrations||[];
  if(faites.includes('armement-handling')&&faites.includes('handling-seul'))return;
  // Évolution 55 (a) : une unité créée ou ouverte depuis le 02/10 n'a pas d'armement d'avant à intégrer.
  if(ouverteDepuisLe0210(at))return;
  const handlings=[...new Set(at.state.ateliers.filter(a=>a.type==='handling').map(a=>a.service))];
  if(!handlings.length)return;                       // rien à quoi le relier : on attend un handling
  const armements=servicesDisponibles().filter(s=>/armement/i.test(s.nom)&&!handlings.includes(s.id));
  if(!armements.length)return;
  // Déjà intégré par la première version, qui reliait aussi le handling à la fin
  // des chemins des repas (CF food → handling) : on retire ces flèches.
  if(faites.includes('armement-handling')){
    let n=0;
    at.migrer(()=>{n=OrlyParcours.delierHandling(at.state,armements.map(s=>s.id),handlings);
      at.state.migrations=[...(at.state.migrations||[]),'handling-seul'];},'');
    if(n)at.rendre('Handling : '+n+(n>1?' flèches retirées':' flèche retirée')+' ; il n’est relié qu’à l’armement.');
    return;
  }
  let n=0;
  at.migrer(()=>{
    const st=at.state;st.categories=st.categories||{};
    for(const s of armements){
      if(!(st.categories[s.id]||[]).length)st.categories[s.id]=[{id:OrlyEchanges.codeService(s.nom,st),nom:s.nom,minutes:{}}];
      for(const a of st.ateliers)if(a.service===s.id&&a.type!=='manuel')at.typer(a,'manuel');
      OrlyParcours.versParCompagnie(st,s.id,st.categories[s.id][0].id);
    }
    n=OrlyParcours.integrerArmement(st,armements.map(s=>s.id),handlings);
    st.migrations=[...(st.migrations||[]),'armement-handling','handling-seul'];
  },'');
  at.rendre(armements.map(s=>s.nom).join(', ')+' : intégré à '+n+(n>1?' chemins':' chemin')+', relié seulement au handling.');
}

/* Le handling, là où l'on regarde les vols : s'il n'y en a pas, un vol est
 * « prêt » quand ses commandes le sont ; le mettre en place se fait d'un geste. */
function renderHandlingVols() {
  const box = document.getElementById('vols-handling'); if (!box) return;
  const at = Sim.ateliers; if (!at) { box.innerHTML = ''; return; }
  const h = at.state.ateliers.filter(a => a.type === 'handling');
  const r = at.resultat || {}, k = r.indicateurs || {};
  const vieilles = at.anciensHandlings();
  let html;
  if (vieilles.length) {
    // Des cases de handling d'avant : une par commande, qui préparent comme un
    // service. Elles se convertissent en une seule case qui charge les vols.
    html = '<p><b>Vos chemins passent déjà par le handling, mais avec l’ancienne logique</b> : '
      + vieilles.length + (vieilles.length > 1 ? ' équipes le préparent' : ' équipe le prépare') + ' commande par commande ('
      + escapeHTML(vieilles.slice(0, 3).map(a => a.nom).join(', ')) + (vieilles.length > 3 ? '…' : '') + '). '
      + 'Le handling travaille par vol : ' + (vieilles.length > 1 ? 'elles deviennent' : 'elle devient') + ' une seule équipe Handling, '
      + 'qui réunit les classes de chaque vol et le charge, le jour J. Vos chemins ne changent pas.</p>'
      + '<p class="row-btns"><button class="btn btn-play" type="button" data-vh-action="brancher">Passer au handling par vol</button>'
      + '<span class="mini-note">Leurs temps par vol ne servent plus : le handling a une durée par vol et par compagnie. Annuler (Organisation) revient en arrière.</span></p>';
  } else if (!h.length) {
    html = '<p><b>Pas de handling pour l’instant.</b> Un vol est donc « prêt » dès que ses commandes le sont. '
      + 'Le handling réunit les classes d’un même vol et le charge, dans l’ordre des départs, le jour J : '
      + 'le vol doit être chargé à son départ.</p>'
      + '<p class="row-btns"><button class="btn btn-play" type="button" data-vh-action="brancher">Mettre en place le handling</button>'
      + '<span class="mini-note">Crée l’équipe Handling et l’ajoute au bout de chaque chemin. « Annuler » (en haut de page) le retire.</span></p>';
  } else {
    // Évolution 27 (c) : les comptes de la Synthèse, sans les départs fixes.
    const a = h[0], cv = window.OrlyReponses ? comptesDuJour(r).vols : { suivis: (r.vols || []).length, aHeure: k.volsAHeure || 0, charges: k.volsCharges || 0 }, vus = cv.suivis;
    const sans = (at.state.parcours || []).filter(p => Array.isArray(p.noeuds) && !p.noeuds.includes(a.service)).length;
    // Prompt 45b (c) : la phrase du handling devient une ligne de chiffres, chacun en quelques mots ; ce qu'ils veulent dire
    // est derrière le « ? » de la page. Chargés à l'heure et non chargés se lisent dans les comptes et les compteurs,
    // juste dessous.
    const avance = String(Math.round((a.avance ?? 180) / 6) / 10).replace('.', ',') + ' h';
    const faits = a.handling24h ? ['24 h/24, en tournées qui chargent puis déchargent']
      : ['dès ' + a.debut + ' (jour J)', a.simultanes + (a.simultanes > 1 ? ' vols' : ' vol') + ' à la fois'];
    html = '<p class="vh-ligne"><b class="vh-nom">Handling « ' + escapeHTML(a.nom) + ' »' + (h.length > 1 ? ' · ' + h.length + ' équipes' : '') + '</b>'
      + [...faits, 'pas avant départ − ' + avance, ...(vus ? [] : ['aucun vol suivi'])].map((f, i) => '<span>' + (i ? '· ' : '') + escapeHTML(f) + '</span>').join('')
      + '</p><p class="row-btns"><button class="btn btn-sm" type="button" data-vh-action="regler" data-vh-atelier="' + escapeHTML(a.id) + '">Régler le handling →</button>'
      + (sans ? '<button class="btn btn-sm" type="button" data-vh-action="brancher">L’ajouter aux ' + sans + ' chemin' + (sans > 1 ? 's' : '') + ' qui n’y passent pas</button>' : '')
      + '</p>'
      // Ce que le calcul a fait de chaque équipe de handling (évolution 22 b) : ses tournées, le plan de ses chauffeurs. Ces
      // résultats se lisaient dans la fiche de l'équipe ; « Services et équipes » n'en montre plus aucun.
      + h.map(x => { const res = at.resultatsHandling ? at.resultatsHandling(x) : '';
        return res ? '<div class="vh-resultats" data-at="' + escapeHTML(x.id) + '">' + (h.length > 1 ? '<p><b>« ' + escapeHTML(x.nom) + ' »</b></p>' : '') + res + '</div>' : ''; }).join('');
  }
  if (box.innerHTML !== html) box.innerHTML = html;
}
/** « Le handling ↓ » (retouche 45b.1 b) : la carte du handling, sous la liste des vols, dans l'écran et au clavier. */
function allerAuHandling() {
  const box = document.getElementById('vols-handling'); if (!box || !box.firstChild) return;
  box.scrollIntoView({ block: 'start' });
  box.focus({ preventScroll: true });
}
/**
 * La notification du handling mis en place (« Mettre en place le handling », « Passer au handling par vol », « L’ajouter
 * aux N chemins… ») : une phrase juste dans chaque cas, en moins de 12 mots (évolution 43, PROMPT 46a d 1). Avant, une
 * équipe créée dans un service qui existait disait « Équipe Handling créée ajouté à 2 chemins. ». Écrite dans
 * ateliers.js depuis l'évolution 45 (d) : le geste « Passer au handling par vol » de « Contrôles » dit la même phrase.
 * @param {{converties?:number, serviceCree?:boolean, cree?:boolean, chemins?:number}} r ce que rend
 *   `Sim.ateliers.brancherHandling()`
 */
function phraseDuHandling(r) { return window.OrlyAteliers.phraseDuHandling(r); }
function initHandlingVols() {
  const box = document.getElementById('vols-handling'); if (!box) return;
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-vh-action]'); if (!b) return;
    if (b.dataset.vhAction === 'brancher') {
      // Évolution 41 (PROMPT 45g b) : un seul geste, un seul pas, le service créé compris (`unGeste`) ; la notification dit
      // que le service a été créé, quand il l'a été (`phraseDuHandling`).
      const r = unGeste(() => Sim.ateliers.brancherHandling());
      if (r) toast(phraseDuHandling(r));
      renderFlights();
    } else if (b.dataset.vhAction === 'regler') {
      // La fiche de l'équipe, dans « Services et équipes » (évolution 22 b) : elle ne se règle que là.
      const a = Sim.ateliers.state.ateliers.find(x => x.id === b.dataset.vhAtelier);
      if (a) ouvrirEquipe(a);
    }
  });
}

/* La journée des vols en un coup d'œil : trois compteurs qui filtrent, et une
 * frise où chaque avion est posé à son heure de départ, dans la couleur de son
 * état. Personne ne lit douze lignes ; tout le monde voit trois taches rouges. */
function renderFriseVols(tous, etatDe, mot, icoEtat, groupe) {
  const box = document.getElementById('vols-frise'); if (!box) return;
  const I = window.OrlyIcones, hh = MoteurProduction.hhmm;
  if (!tous.length) { box.innerHTML = ''; return; }
  const n = { ready: 0, late: 0, sans: 0 };
  // Les compteurs ne comptent pas les départs fixes (évolution 27 c) ; la frise les pose, comme les vols.
  for (const d of tous) { if (d.fixe) continue; const e = etatDe(d); if (e === 'ready') n.ready++; else if (e === 'late') n.late++; else n.sans++; }
  // Prompt 45b (c) : chaque compteur choisit ce que montre la liste ; un seul est enfoncé (aucun pendant une recherche).
  const compteur = (cle, val, nb, lib, ico) => '<button type="button" class="vf-compte vf-' + cle + (groupe === val ? ' actif' : '')
    + '" data-vf-filtre="' + val + '" aria-pressed="' + (groupe === val) + '">' + (I ? I.ico(ico) : '')
    + '<b>' + nb + '</b><span>' + lib + '</span></button>';
  const t0 = Math.floor((Math.min(...tous.map(d => d.echeance)) - 30) / 60) * 60;
  const t1 = Math.ceil((Math.max(...tous.map(d => d.depart)) + 30) / 60) * 60;
  // Évolution 14 (d) : des points de 10 px, à l'échelle de la page (plus d'avions étirés) ; le numéro au survol, et
  // toujours pour un vol en retard ; des couloirs pour que deux points ne se couvrent pas (resultats-vue.js).
  const RV = window.OrlyResultatsVue, larg = Math.max(640, (box.clientWidth || 0) - 2);
  // Dessinée cachée (une autre page) ou la fenêtre change : elle se redessine à sa largeur.
  box.__larg = box.clientWidth;
  if (!box.__ro && typeof ResizeObserver === 'function') {
    box.__ro = new ResizeObserver(() => { if (box.clientWidth && Math.abs(box.clientWidth - (box.__larg || 0)) > 16) renderFlights(); });
    box.__ro.observe(box);
  }
  const L = larg, G = 24, W = L - 2 * G - 90, x = t => G + (t - t0) / Math.max(1, t1 - t0) * W;
  const points = RV ? RV.couloirs(tous, etatDe, x) : [];
  const nCouloirs = Math.max(1, ...points.map(p => p.c + 1)), PAS_C = 18;
  const H = 18 + nCouloirs * PAS_C + 22;
  const heures = []; if (Number.isFinite(t0) && Number.isFinite(t1)) for (let h = t0; h <= t1 && heures.length < 400; h += 60) heures.push(h);
  const pas = [1, 2, 3, 4, 6, 12].find(k => W / Math.max(1, heures.length - 1) * k >= 44) || 12;
  // Évolution 15 (c) : les mêmes mots que la Synthèse — un vol que le handling charge est « chargé », sinon « prêt ».
  // Évolution 46 (e) : « chargés » seulement si le handling charge chaque vol compté ; leur nombre à l'heure est alors celui
  // de la ligne du haut (« Vols chargés à l'heure N sur M »). Sinon, des vols que personne ne charge : « prêts ».
  const pret = chargesParLeHandling(tous.filter(d => !d.fixe).length ? tous.filter(d => !d.fixe) : tous)
    ? ['vol chargé', 'vols chargés', 'vol jamais chargé', 'vols jamais chargés'] : ['vol prêt', 'vols prêts', 'vol pas prêt', 'vols pas prêts'];
  // Retouche 45b.1 (b) : la carte du handling est sous la liste ; un lien y mène, près des compteurs, s'il y a un handling.
  const handling = !!(Sim.ateliers && Sim.ateliers.state.ateliers.some(a => a.type === 'handling'));
  box.innerHTML = '<div class="vf-comptes">'
    + compteur('ok', 'ontime', n.ready, (n.ready > 1 ? pret[1] : pret[0]) + ' à l’heure', 'check')
    + compteur('tard', 'late', n.late, (n.late > 1 ? pret[1] : pret[0]) + ' en retard', 'sablier')
    + compteur('sans', 'pending', n.sans, (n.sans > 1 ? pret[3] : pret[2]) + ' ou sans équipe', 'chrono')
    + (handling ? '<a class="vf-vers-handling" href="#vols-handling" data-vh-aller>Le handling ↓</a>' : '') + '</div>'
    // L'axe du temps est déclaré : le trait « maintenant » s'y pose, l'heure dessous (ds.js).
    + '<div class="vf-cadre"><svg class="vf-svg vf-points ds-graphique" width="' + L + '" height="' + H + '" style="width:' + L + 'px;height:' + H + 'px" viewBox="0 0 ' + L + ' ' + H + '" role="img" aria-label="Les départs de la journée, par heure et par état"'
    + ' data-axe="' + t0 + ' ' + t1 + ' ' + x(t0) + ' ' + x(t1) + ' 10 ' + (H - 17) + '" data-axe-etiquette="bas">'
    + heures.map((h, i) => '<line class="vf-grille" x1="' + x(h) + '" y1="12" x2="' + x(h) + '" y2="' + (H - 18) + '"/>'
        + (i % pas ? '' : '<text class="vf-heure ds-axe-heure" x="' + x(h) + '" y="' + (H - 4) + '" text-anchor="middle">' + hh(h) + '</text>')).join('')
    + points.map(p => {
        const y = 20 + p.c * PAS_C;
        return '<g class="vf-vol vf-' + p.e + (p.ecrit ? ' ecrit' : '') + '" tabindex="0" data-vol="' + escapeHTML(p.d.id) + '" transform="translate(' + p.x.toFixed(1) + ',' + y + ')"'
          + ' data-info="' + escapeHTML(p.d.id + ' · départ ' + hh(p.d.depart) + '\n' + mot[p.e]) + '" aria-label="' + escapeHTML(p.d.id + ', départ ' + hh(p.d.depart) + ', ' + mot[p.e]) + '">'
          + '<circle class="vf-cible" cx="0" cy="0" r="12"/><circle cx="0" cy="0" r="' + (RV ? RV.RAYON : 5) + '"/>'
          + '<text x="9" y="4">' + escapeHTML(p.d.id) + '</text></g>';
      }).join('')
    + '</svg></div><p class="mini-note ds-legende-maintenant"><i aria-hidden="true"></i>Le trait : l’heure où en est le rejeu.</p>';
  if (window.OrlyDS) OrlyDS.maintenant();
}

function initWorkbench() {
  document.getElementById('edit-done').addEventListener('click',()=>{if(!editMode)return;basculerEdition();
    // De retour sur la page d'avant : le focus va au bouton qui a ouvert le plan, sinon à la page.
    const b=document.getElementById('btn-edit');(b.offsetParent?b:document.getElementById('workspace')).focus({preventScroll:true});});
  const picker=document.getElementById('zone-picker');
  majPicker();
  picker.addEventListener('change',()=>{const id=picker.value;selection=null;selectionner(id||null);});
  document.getElementById('goulot-info').addEventListener('click',e=>{if(e.target.closest('[data-clear-selection]'))selectionner(selection);});
  // Un bouton « aller à l'étape… » posé n'importe où dans la page.
  document.addEventListener('click',e=>{const b=e.target.closest('[data-aller]');if(!b||editMode)return;
    if(b.dataset.onglet&&Sim.onglets)Sim.onglets.choisir(b.dataset.onglet);else showView(b.dataset.aller);});
  // Le menu : une page ([data-page]) ou une partie ([data-vers-partie]), depuis
  // l'en-tête, l'accueil ou n'importe quel lien de la page.
  // Évolution 15 b : une ligne de la Synthèse (ou sa carte) ouvre ce service dans « Planning des équipes ».
  const bilan=document.getElementById('bilan-journee');
  if(bilan)bilan.addEventListener('click',e=>{
    const b=e.target.closest('[data-pg-viser]');
    if(b){if(window.OrlyPlanningVue)OrlyPlanningVue.viser(b.dataset.pgViser,b.dataset.pgViserJour);return;}
    const tr=e.target.closest('tr[data-service]');
    if(tr&&!e.target.closest('button,a,input'))tr.querySelector('[data-pg-viser]').click();
  });
  document.addEventListener('click',e=>{
    const pg=e.target.closest('[data-page]');
    // Un lien (<a href="#">) mène à sa page sans toucher à l'adresse (prompt 45b).
    if(pg&&!pg.disabled){if(pg.tagName==='A')e.preventDefault();allerPage(pg.dataset.page,pg.dataset.lieu);return;}
    const pa=e.target.closest('[data-vers-partie]');
    if(pa&&!pa.disabled)allerPartie(pa.dataset.versPartie);
  });
  document.getElementById('flight-search').addEventListener('input',renderFlights);
  // Prompt 45b (c) : un compteur choisit ce que montre la liste (et vide la recherche) ; le clavier reste sur lui.
  document.getElementById('vols-frise').addEventListener('click',e=>{
    // « Le handling ↓ » : la page défile jusqu'à la carte du handling, qui prend le focus ; l'adresse ne change pas.
    if(e.target.closest('[data-vh-aller]')){e.preventDefault();allerAuHandling();return;}
    const b=e.target.closest('[data-vf-filtre]');if(!b)return;
    Sim.volsGroupe=b.dataset.vfFiltre;document.getElementById('flight-search').value='';renderFlights();
    const n=document.querySelector('#vols-frise [data-vf-filtre="'+Sim.volsGroupe+'"]');if(n)n.focus({preventScroll:true});});
  document.getElementById('csv-template').addEventListener('click',()=>{
    // Les modèles CSV s'écrivent aux mots du métier (évolution 43 a, vols-mots.js).
    const content=OrlyVolsMots.modeleCsv(false);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));a.download='modele-vols-demo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  // Le modèle daté (évolution 10) : deux jours fictifs, la date en première colonne.
  document.getElementById('csv-template-date').addEventListener('click',()=>{
    const content=OrlyVolsMots.modeleCsv(true);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));a.download='modele-vols-dates.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  document.getElementById('vols-exemple').addEventListener('click',chargerLesVolsDExemple);
  document.getElementById('vols-retirer').addEventListener('click',retirerLesVols);
  installerCentreReglages();
  renderReglageHeuresSup();
  renderReglageRenforts();
  renderReglageOrdre();
  renderReglageSeuils();
  renderReglageSpml();
  updateSource();updateRunState();majCompare();
}

/* ==========================================================================
 *  11. DÉMARRAGE
 * ==========================================================================*/
const Sim = { dataCourante:[] };   // 0 vol, tant qu'aucun programme n'est relu ou importé (évolution 30 b)
// Réglages et état courant, publiés pour l'inspection et les parcours de test
// au même titre que Sim.editor et Sim.ateliers : lecture seule côté appelant.
Sim.cfg = CFG;
// Les règles d'import Winrest (évolution 13 b) : lues validées, enregistrées validées.
Sim.winrest = { regles:reglesWinrest, enregistrer:enregistrerReglesWinrest };
// Les seuils d'alerte et les réponses de la journée (évolution 15 a) : lus validés, enregistrés validés.
Sim.seuils = { lire:seuilsAlerte, enregistrer:enregistrerSeuils };
// La notification du handling mis en place (évolution 43 d) : les tests en lisent chaque cas.
Sim.phraseDuHandling = phraseDuHandling;
Sim.reponses = reponsesDuJour;
// Les réponses des deux essais retenus dans « Comparer deux essais » ({ A, B }), ou null : pour la feuille « Réponses » (évolution 15 e).
Sim.essais = essaisRetenus;
// Le plan rejoué (évolution 14 b) : les services dessinés, la boîte de chacun, les bornes du plan.
Sim.planRejoue = { zones:zonesDessinees, boite:id => (zoneEls[id] ? { ...zoneEls[id].b } : null), bornes:bornesDuPlan, existe:id => !!zoneParId(id) };
// Les points de « Contrôles » (évolution 43 b) : le registre, un point par constat ; la pastille du menu les compte.
Sim.pointsDeControles = pointsDeControles;
window.Sim = Sim;
/* Un démarrage qui ne va pas au bout (des données enregistrées que le calcul
 * ne sait pas relire, une boucle sans fin) laisse sa marque : au chargement
 * suivant, on propose la page de secours au lieu de se figer encore. Chaque
 * étape est isolée : une erreur dans l'une n'empêche plus les autres, ni la
 * navigation (retour d'usage : « ça bug encore, je ne peux pas naviguer »). */
const CLE_DEMARRAGE='ory-demarrage-en-cours';
const lireCle=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const continuer=/[?&]continuer=1/.test(location.search);
if(lireCle(CLE_DEMARRAGE)==='1'&&!continuer){location.replace('secours.html?bloque=1');return;}
try{localStorage.setItem(CLE_DEMARRAGE,'1');}catch(e){/* stockage indisponible */}
/* Une unité neuve (évolution 55 c) : ce navigateur ne garde aucune donnée du site à l'ouverture — premier lancement, ou
 * remise à zéro. Une préférence d'affichage ne compte pas (stockage.js, estDonnee). */
const uniteNeuve=(()=>{try{const est=window.OrlyStockage&&OrlyStockage.estDonnee;if(!est)return false;
  for(let i=0;i<localStorage.length;i++)if(est(localStorage.key(i)))return false;return true;}catch(e){return false;}})();
const pannes=[];
const etape=(nom,fn)=>{try{fn();}catch(e){pannes.push(nom+' : '+(e&&e.message||e));console.error('Démarrage — '+nom,e);}};
// Les horaires des vols gardés (évolution 38) : avant les vols, que le décalage déplace, et avant la première journée.
etape('horaires des vols',chargerHoraires);
etape('plan',()=>{chargerZones();construirePlan();});
etape('vols',()=>{ouvrirVols();chargerVols(Sim.dataCourante);});
// Correction 24 (h) : une valeur inhabituelle se dit (inhabituel.js). Avant « dernier réglage », qui enveloppe aussi
// les notifications : l'avis passe par le `notifier` d'origine, et ne change pas ce que « Contrôles » dit du dernier réglage.
etape('valeur inhabituelle',()=>{if(window.OrlyInhabituel)OrlyInhabituel.brancher();});
etape('dernier réglage',initDernierReglage); etape('contrôles',initControles); etape('édition du plan',initEdition); etape('liens',initFlux);
etape('équipes et chemins',initAteliers); etape('réglages',initWorkbench); etape('services',initServices);
// Une unité neuve naît avec les heures sup permises, plafond 3 h (évolution 55 c) : son seul enregistrement à l'ouverture.
etape('unité neuve',()=>{if(uniteNeuve&&Sim.reglages&&window.OrlyReglages){Sim.reglages.etat=modeleNe();Sim.reglages.enregistrer();renderReglageHeuresSup(true);}});
etape('handling',initHandlingVols); etape('CF départ food',migrerCfDepart); etape('robot',migrerRobot); etape('armement',migrerArmement);
// La première journée calculée avec tous les réglages : jusqu'ici, c'est le premier passage des vols d'essai qui la
// déclenchait toujours ; avec un programme enregistré (évolution 30 a), il n'y a pas de vols d'essai, et elle se fait de même.
etape('vols d’essai',()=>{migrerSansQrDl();suivreDemo();if(Sim.ateliers)Sim.ateliers.rendre();});
etape('planche retour',()=>{initPlanche();renderPlanche();});
etape('mon unité',initUnite);
etape('commandes',initCommandes);
// Les retours et le matériel se règlent dans les Réglages : leur panneau existe maintenant.
etape('réglages de la simulation',()=>{if(Sim.ateliers)Sim.ateliers.rendreMateriel(Sim.ateliers.resultat);});
// Le fil de mise en route vient en dernier : il relit les autres, il ne peut
// donc se dresser qu'une fois qu'ils sont là.
etape('simulation',initVueSimulation);
etape('problèmes',initProblemes);
etape('période',initPeriode); etape('page calage',initCalagePage); etape('réglages qui jouent',initJouent);
etape('menu',initOnglets); etape('fichiers',initFichiers); etape('réglages en liste',initReglagesPage); etape('zones des pages',initZonesDesPages); etape('plan rejoué',installerPlanRejoue); etape('vue en relief',initDirect);
etape('accueil',initDemarrage);
etape('annuler',initAnnuler);
etape('palette',initPalette);
etape('thème',initTheme); etape('En ce moment',initEnCeMoment); etape('aide des pages',initPageAide);
// Après les reprises des données d'avant (elles ne sont pas des gestes) : les portes des réglages se gardent ensuite.
etape('lecture seule',initLectureSeule);
etape('couleurs des compagnies',initPastilles);
etape('état de sauvegarde',initEtatSauvegarde);
etape('affichage',()=>{majHorloge();majPlan();majDashboard();majStocks();});
// Évolution 55 (b) : ce que l'ouverture a changé dans les équipes s'écrit maintenant, une fois, et seulement si l'état
// diffère vraiment de celui qui est gardé — ouvrir une unité à jour n'écrit rien, et la révision ne bouge pas.
etape('enregistrement des équipes',()=>{if(Sim.ateliers&&Sim.ateliers.finirOuverture)Sim.ateliers.finirOuverture();});
// Le démarrage est allé au bout : la marque s'efface.
try{localStorage.removeItem(CLE_DEMARRAGE);}catch(e){/* rien */}
// Ce que la page a écrit en s'ouvrant n'était pas un geste : les changements se comptent à partir d'ici (correction 24 b).
if(window.OrlyEtatSauvegarde)OrlyEtatSauvegarde.pret();
if(pannes.length){
  const b=document.createElement('div');b.className='panne-demarrage';b.setAttribute('role','alert');
  b.innerHTML='<b>Une partie du site n’a pas pu se charger</b> ('+escapeHTML(pannes.join(' ; '))+'). Le reste fonctionne. '
    +'<a href="secours.html">Page de secours : récupérer vos données, repartir sans elles</a>';
  // Sur la rangée des bandeaux (stockage.js), sous celui d'un autre onglet qui a enregistré.
  (window.OrlyStockage&&OrlyStockage.bandeaux?OrlyStockage.bandeaux():document.body).append(b);
}


/* La version servie, dans l'en-tête, sur toutes les pages (retour d'usage du
 * 02/10 : « je ne vois pas la version » — elle n'était qu'en bas de Réglages ›
 * Simulation). C'est elle qu'on compare pour savoir si le navigateur sert la
 * dernière mise en ligne. */
(function versionVisible(){
  // Correction 24 (f) : au bas du menu, sous le thème — petit, lisible, copiable ; il n'est plus sous la marque.
  const v=document.querySelector('meta[name="ory-version"]'),t=document.querySelector('.barre-pied')||document.querySelector('.marque-txt');
  if(!t||!v||!/^[0-9a-f]{4,}$/.test(v.content)||t.querySelector('.marque-version'))return;
  const e=document.createElement('p');e.className='marque-version';e.textContent='version '+v.content;
  e.title='La version servie par le site : si elle ne change pas après une mise en ligne, rechargez la page (Ctrl+F5).';
  t.appendChild(e);
})();
})();
