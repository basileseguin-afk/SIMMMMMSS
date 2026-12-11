/* ==========================================================================
 *  LA PAGE DES VOLS MONTRE LES VOLS (version 1, évolution 19 e)
 *
 *  « Vols › Programme des vols » avait deux boutons d'import (les vols, en
 *  Excel ou en CSV ; l'export de l'ERP) et ne montrait aucun vol. Ici :
 *    - un seul bouton, « Importer des vols » : le format du fichier se
 *      reconnaît à ses en-têtes (le modèle CSV, le CSV daté, l'export de
 *      l'ERP, le classeur des vols), la page dit lequel, et refuse un format
 *      inconnu en disant ce qu'elle a lu ;
 *    - le tableau des vols du jour : vol, compagnie, heure de départ,
 *      passagers par classe, trié par heure, avec une recherche.
 *
 *  Ce module ne lit aucun vol : il reconnaît, et il affiche. La lecture reste
 *  celle de la page et des outils (moteur/journee.js pour le programme,
 *  moteur/import-flights.js pour l'export de l'ERP), qui disent eux-mêmes une
 *  colonne manquante ou une valeur illisible.
 *
 *  Tout est pur (testé en Node) ; la page pose le résultat.
 * ==========================================================================*/
(function (root) {
  'use strict';

  /* Les formats reconnus, avec leurs mots. */
  const FORMATS = {
    // Le prompt 45b (e) : une phrase courte (moins de 12 mots) ; l'ERP se nomme « l'export de l'ERP », sans le nom du logiciel.
    modele: { id: 'modele', nom: 'modèle CSV', dit: 'le modèle CSV (les vols d’une journée)',
      excel: 'le modèle CSV, dans un classeur Excel (une journée)' },
    date: { id: 'date', nom: 'CSV daté', dit: 'le CSV daté (un programme sur plusieurs jours)',
      excel: 'le CSV daté, dans un classeur Excel (plusieurs jours)' },
    erp: { id: 'erp', nom: 'export de l’ERP', dit: 'l’export de l’ERP, en CSV', excel: 'l’export de l’ERP, onglet « Flights »' },
    classeur: { id: 'classeur', nom: 'classeur des vols', dit: 'le classeur des vols (feuilles « Départs » et « Retours »)',
      excel: 'le classeur des vols (feuilles « Départs » et « Retours »)' }
  };

  /** Un en-tête ou un nom de feuille, comme les lecteurs le comparent : sans accent, en minuscules, les espaces réunis. */
  const cle = v => String(v ?? '').replace(/^﻿/, '').trim().replace(/^"(.*)"$/, '$1').trim()
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');

  /** Un en-tête tel qu'il est écrit dans le fichier : sans ses espaces autour ni ses guillemets de CSV. */
  const tel = v => String(v ?? '').replace(/^﻿/, '').trim().replace(/^"(.*)"$/, '$1').trim();
  /** Les en-têtes d'un CSV, tels qu'ils sont écrits : sa première ligne non vide, découpée au séparateur que la page lit
   *  (« ; » s'il domine, sinon « , »). */
  function nomsDuCsv(texte) {
    const ligne = String(texte ?? '').replace(/^﻿/, '').split(/\r?\n/).find(l => l.trim()) || '';
    const separateur = (ligne.match(/;/g) || []).length > (ligne.match(/,/g) || []).length ? ';' : ',';
    return ligne.split(separateur).map(tel).filter(Boolean);
  }
  /** Les en-têtes d'une feuille, tels qu'ils sont écrits : sa première ligne non vide. */
  function nomsDeLaFeuille(f) {
    const ligne = ((f && f.lignes) || []).find(l => (l || []).some(c => String(c ?? '').trim())) || [];
    return ligne.map(tel).filter(Boolean);
  }
  /** Le format d'une table d'après ses en-têtes : « Flight No » signe l'export de l'ERP ; « Vol » (ou vol_id, l'ancien
   *  mot, évolution 43 a), le programme — daté s'il a une date. */
  function formatDesEntetes(entetes) {
    const e = new Set(entetes);
    if (e.has('flight no')) return 'erp';
    if (e.has('vol') || e.has('vol_id')) return e.has('date') ? 'date' : 'modele';
    return null;
  }
  /** Ce qui a été lu d'une table : son format, ses en-têtes comparables (`entetes`) et tels qu'ils sont écrits (`noms`). */
  const vuDe = (noms, excel) => { const entetes = noms.map(cle); return { format: formatDesEntetes(entetes), entetes, noms, excel }; };

  /**
   * Le format d'un fichier de vols.
   * @param {{nom:string, texte?:string, feuilles?:Array<{nom:string, lignes:Array}>}} fichier
   *   `texte` pour un CSV, `feuilles` pour un classeur (telles que tableur.js les lit).
   * @returns {{format:string|null, entetes:string[], noms:string[], excel:boolean}}
   *   format : `modele`, `date`, `erp`, `classeur`, ou null s'il n'est pas reconnu ; entetes : ce qui a été lu, comparable
   *   (sans accent ni casse) ; noms : les mêmes, tels qu'ils sont écrits dans le fichier.
   */
  function reconnaitre(fichier) {
    const f = fichier || {};
    if (!Array.isArray(f.feuilles)) return vuDe(nomsDuCsv(f.texte), false);
    const nom = x => cle(x && x.nom);
    // L'export de l'ERP : son onglet « Flights ». Le classeur des vols : ses feuilles « Départs » et « Retours ».
    const flights = f.feuilles.find(x => nom(x) === 'flights');
    if (flights) return { ...vuDe(nomsDeLaFeuille(flights), true), format: 'erp' };
    const programme = f.feuilles.find(x => ['departs', 'retours'].includes(nom(x)));
    if (programme) return { ...vuDe(nomsDeLaFeuille(programme), true), format: 'classeur' };
    // Sinon une seule table, lue comme un CSV : la feuille « Vols », ou la première.
    return vuDe(nomsDeLaFeuille(f.feuilles.find(x => nom(x) === 'vols') || f.feuilles[0]), true);
  }

  /** Le format reconnu, en une phrase. */
  function phrase(vu) {
    const f = FORMATS[vu && vu.format];
    return f ? 'Format reconnu : ' + (vu.excel ? f.excel : f.dit) + '.' : '';
  }
  const MAX_CITES = 8;
  /** Le refus d'un format inconnu : ce que le fichier n'est pas, et ce qu'on y a lu ; une colonne se nomme telle qu'elle est
   *  dans le fichier, entre guillemets (évolution 43 a). */
  function refus(nom, vu) {
    const e = (vu && (vu.noms || vu.entetes)) || [];
    const lu = !e.length ? 'Le fichier est vide.'
      : 'Colonnes lues : ' + e.slice(0, MAX_CITES).map(c => '« ' + c + ' »').join(', ') + (e.length > MAX_CITES ? '… (' + e.length + ' colonnes)' : '') + '.';
    return 'Format non reconnu : « ' + nom + ' » n’est ni le ' + FORMATS.modele.nom + ', ni le ' + FORMATS.date.nom + ', ni l’' + FORMATS.erp.nom
      + '. ' + lu + ' Aucune donnée remplacée.';
  }

  /* ---- le compte rendu d'un import (évolution 23 f) --------------------------- */

  const dateCourte = d => String(d).slice(8, 10) + '/' + String(d).slice(5, 7);
  const dateLongue = d => dateCourte(d) + '/' + String(d).slice(0, 4);
  const pl = (n, un, plusieurs) => n + ' ' + (n > 1 ? (plusieurs || un + 's') : un);
  /** Au-delà, les jours sans vol sont comptés, plus nommés. */
  const MAX_JOURS_CITES = 3;

  /**
   * Le compte rendu d'un import, en deux lignes : le fichier et son format ; puis ce qu'il porte. Pour un programme daté,
   * une ligne de moins de 12 mots qui ne grandit pas avec la période (prompt 45b e) : « 3 jours, du 03/03 au 05/03 : 66
   * vols, 22 par jour. » ; quand le nombre change d'un jour à l'autre, une seconde phrase courte : « 3 jours, du 03/03 au
   * 05/03 : 64 vols. De 20 à 24 par jour. » Les départs et les retours se lisent dans le tableau, vue « Jour par jour »
   * (`parJour`, `tableauParJour`).
   * @param {{fichier:string, reconnu?:string, lignes:number, departs:number, retours:number, periode:?object}} o
   *   periode — ce que `OrlyPeriode.decrire` rend d'un programme daté ({debut, fin, jours, parJour, sansVol}), ou rien.
   *   rattachement — avec une liste des compagnies (évolution 26 e) : { rattaches, nonRattaches, fixes? } (des vols ;
   *   fixes : les lignes des commandes fixes, non comptées — évolution 28 b). Quand des
   *   vols ne sont pas rattachés, le compte rendu le dit sur une ligne de plus (`rattachement`), qui mène à « Contrôles ».
   *   Quand tout est rattaché mais que des lignes sont celles d'une compagnie « Fixe, sans vol », la même ligne les compte
   *   à part, sans mener à « Contrôles », qui n'en dit rien (`sansPoint`). Sinon (tout est rattaché, aucune ligne fixe, ou
   *   sans liste), le compte rendu d'avant, en deux lignes.
   * @returns {{lignes:string[], alerte:string}}  `alerte` : les jours sans vol, dits sans rien déplier.
   */
  function compteRendu(o) {
    const ra = o.rattachement, r = ra && (ra.nonRattaches > 0 || ra.fixes > 0)
      ? { rattachement: phraseRattachement(ra) + '.', ...(ra.nonRattaches > 0 ? {} : { sansPoint: true }) } : {};
    return { ...compteRenduDAvant(o), ...r };
  }
  /**
   * L'import qui rattache (évolution 26 e) : « 960 vols rattachés à votre liste, 12 non rattachés ». Les lignes de départ
   * d'une compagnie « Fixe, sans vol » sont comptées à part (évolution 28 b) : « · 12 lignes de commandes fixes, non
   * comptées ».
   */
  function phraseRattachement(x) {
    const f = x.fixes || 0;
    return pl(x.rattaches, 'vol rattaché', 'vols rattachés') + ' à votre liste' + (x.nonRattaches ? ', ' + pl(x.nonRattaches, 'non rattaché', 'non rattachés') : '')
      + (f ? ' · ' + (f > 1 ? f + ' lignes de commandes fixes, non comptées' : '1 ligne de commande fixe, non comptée') : '');
  }
  /** Une date de la période, courte (« 03/03 ») quand la période tient dans une année, sinon avec l'année. */
  const dateDeLaPeriode = d => (String(d.debut).slice(0, 4) === String(d.fin).slice(0, 4) ? dateCourte : dateLongue);
  function compteRenduDAvant(o) {
    const d = o.periode, premiere = '« ' + o.fichier + ' ».' + (o.reconnu ? ' ' + o.reconnu : '');
    if (!d) return { lignes: [premiere, o.lignes + ' lignes importées. ' + o.departs + ' départs et ' + o.retours + ' retours.'], alerte: '' };
    const n = j => j.departs + j.retours, avec = d.parJour.filter(j => n(j) > 0);
    const min = Math.min(...avec.map(n)), max = Math.max(...avec.map(n)), jour = dateDeLaPeriode(d);
    const quand = d.debut === d.fin ? 'le ' + jour(d.debut) : 'du ' + jour(d.debut) + ' au ' + jour(d.fin);
    const vols = pl(o.departs + o.retours, 'vol'), sans = d.sansVol || [], cites = sans.slice(0, MAX_JOURS_CITES).map(dateCourte).join(', ');
    return {
      lignes: [premiere, pl(d.jours, 'jour') + ', ' + quand + ' : ' + vols + (d.jours < 2 ? '.' : min === max ? ', ' + max + ' par jour.' : '. De ' + min + ' à ' + max + ' par jour.')],
      alerte: sans.length ? pl(sans.length, 'jour') + ' sans vol : ' + cites + (sans.length > MAX_JOURS_CITES ? ' et ' + pl(sans.length - MAX_JOURS_CITES, 'autre') : '') + '.' : ''
    };
  }

  /** Ce compte rendu, pour la page : deux lignes (trois avec le rattachement). Tout texte est échappé. */
  function compteRenduHTML(cr) {
    const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const [une, deux] = cr.lignes;
    return '<p class="vp-cr-ligne">' + e(une) + '</p><p class="vp-cr-ligne">' + e(deux) + (cr.alerte ? ' <span class="vp-cr-alerte">' + e(cr.alerte) + '</span>' : '') + '</p>'
      // L'import qui rattache (évolution 26 e) : une ligne de plus, et ce qui n'est pas rattaché mène à « Contrôles ». Des
      // lignes de commandes fixes seules (évolution 28 b) : la ligne, sans le lien.
      + (cr.rattachement ? '<p class="vp-cr-ligne">' + e(cr.rattachement)
        + (cr.sansPoint ? '' : ' <button type="button" class="lien-discret" data-page="mu-pas">Voir dans « Contrôles » →</button>') + '</p>' : '');
  }

  /* ---- ce qui est chargé (évolution 30 a) -------------------------------------- */

  /**
   * Ce que « Programme des vols » dit des vols chargés, en morceaux courts qui se lisent d'un trait : « 960 vols, du
   * 01/03 au 31/03, » puis « importés le 12/03 à 09:40 ». Les vols d'exemple se disent : « 18 vols d’exemple, »
   * « chargés le 12/03 à 09:40 ».
   * @param {{source:string, vols:number, periode:?{debut:string, fin:string}, importeLe:?string, maintenant?:Date}} o
   *   source — « programme », « export » ou « exemple » (vols-enregistres.js) ; vols — le nombre de vols du programme ;
   *   periode — son premier et son dernier jour, s'il est daté ; importeLe — l'instant de l'import (ISO).
   * @returns {string[]}
   */
  function charges(o) {
    const n = o.vols || 0, exemple = o.source === 'exemple', p = o.periode, deux = x => String(x).padStart(2, '0');
    const jour = p && String(p.debut).slice(0, 4) === String(p.fin).slice(0, 4) ? dateCourte : dateLongue;
    const quoi = pl(n, exemple ? 'vol d’exemple' : 'vol', exemple ? 'vols d’exemple' : 'vols')
      + (p ? ', ' + (p.debut === p.fin ? 'le ' + jour(p.debut) : 'du ' + jour(p.debut) + ' au ' + jour(p.fin)) : '');
    const t = o.importeLe ? new Date(o.importeLe) : null;
    if (!t || !Number.isFinite(t.getTime())) return [quoi];
    const annee = t.getFullYear() === (o.maintenant || new Date()).getFullYear() ? '' : '/' + t.getFullYear();
    return [quoi + ',', (exemple ? 'chargé' : 'importé') + (n > 1 ? 's' : '') + ' le ' + deux(t.getDate()) + '/' + deux(t.getMonth() + 1) + annee
      + ' à ' + deux(t.getHours()) + ':' + deux(t.getMinutes())];
  }

  /**
   * D'où vient la journée, en quelques mots, pour la barre du haut (évolution 30 d) : « aucun vol », « vols d’exemple »
   * ou « vols importés le 12/03 » (avec l'année si ce n'est pas celle en cours). `mot` et `quand` : le mot, puis la date,
   * qu'une barre étroite retire ; `titre` : la phrase entière de « Programme des vols », pour l'infobulle.
   * À 0 vol, une commande fixe se lit (retouche 44.1) : si la journée a au moins un départ fixe, le mot est « commandes
   * fixes seules » ; sans départ fixe, « aucun vol », comme avant.
   * @param {?{source:string, vols:number, periode:?{debut:string, fin:string}, importeLe:?string, maintenant?:Date}} o
   *   ce qui est chargé, comme pour `charges` ; null : aucun vol.
   * @param {{fixes?:number}} [jour] le nombre de départs fixes de la journée calculée (il ne compte qu'à 0 vol).
   * @returns {{etat:string, mot:string, quand:string, texte:string, titre:string}}
   */
  function origine(o, { fixes = 0 } = {}) {
    const GESTE = ' Ouvrir « Programme des vols ».', dire = (etat, mot, quand, titre) => ({ etat, mot, quand, texte: mot + quand, titre: titre + GESTE });
    if (!o && fixes > 0) return dire('fixes', 'commandes fixes seules', '', 'Aucun vol importé : la journée ne montre que les commandes fixes.');
    if (!o) return dire('aucun', 'aucun vol', '', 'Aucun vol n’est chargé : importez votre programme.');
    const phrase = charges(o).join(' '), titre = phrase.charAt(0).toUpperCase() + phrase.slice(1) + '.';
    if (o.source === 'exemple') return dire('exemple', 'vols d’exemple', '', titre);
    const t = o.importeLe ? new Date(o.importeLe) : null, deux = x => String(x).padStart(2, '0');
    if (!t || !Number.isFinite(t.getTime())) return dire('importe', 'vols importés', '', titre);
    const annee = t.getFullYear() === (o.maintenant || new Date()).getFullYear() ? '' : '/' + t.getFullYear();
    return dire('importe', 'vols importés', ' le ' + deux(t.getDate()) + '/' + deux(t.getMonth() + 1) + annee, titre);
  }

  /* ---- le tableau des vols du jour ------------------------------------------- */

  const chercher = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const hhmm = m => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
  const nombre = v => (Number.isFinite(+v) ? +v : 0);

  /**
   * Les vols du jour à montrer : les départs, triés par heure de départ puis par numéro de vol ; `recherche` garde ceux
   * dont le numéro ou la compagnie contient ce texte. Un départ d'une commande fixe (`fixes`, ses identifiants, évolution
   * 27 c) garde sa ligne, marquée `fixe` ; `total` ne compte que les vols, `fixes` les départs fixes.
   * @param {Array} vols  les vols du jour, tels que la page les tient ({id, cie, sens, std, bc, pc, yc, crew})
   * @param {string} [recherche]
   * @param {Set<string>} [fixes]  les identifiants des départs fixes (compagnies.js, `idsDesDepartsFixes`)
   * @returns {{total:number, fixes:number, recherche:string, lignes:Array<{id, cie, heure, minutes, bc, pc, yc, crew, fixe?}>}}
   */
  function lignes(vols, recherche, fixes) {
    const q = chercher(recherche).trim(), estFixe = v => !!fixes && fixes.has(String(v.id ?? ''));
    const departs = (vols || []).filter(v => v && v.sens === 'DEP');
    const liste = departs.filter(v => !q || chercher(v.id).includes(q) || chercher(v.cie).includes(q))
      .map(v => ({ id: String(v.id ?? ''), cie: String(v.cie ?? ''), heure: hhmm(v.std), minutes: v.std, bc: nombre(v.bc), pc: nombre(v.pc), yc: nombre(v.yc), crew: nombre(v.crew),
        ...(estFixe(v) ? { fixe: true } : {}) }))
      .sort((a, b) => a.minutes - b.minutes || a.id.localeCompare(b.id));
    const nFixes = departs.filter(estFixe).length;
    return { total: departs.length - nFixes, fixes: nFixes, recherche: String(recherche ?? '').trim(), lignes: liste };
  }

  /** Le compte, au-dessus du tableau : « 12 départs », « 3 départs sur 12 » quand on cherche ; les départs fixes, à part
   *  (évolution 27 c : le nombre de vols ne les compte pas). */
  function compte(r) {
    const departs = n => n + (n > 1 ? ' départs' : ' départ'), f = r.fixes || 0;
    if (!r.total && !f) return 'aucun départ';
    const vols = r.recherche ? departs(r.lignes.filter(l => !l.fixe).length) + ' sur ' + r.total : departs(r.total);
    return vols + (f ? ' · ' + f + (f > 1 ? ' départs fixes' : ' départ fixe') : '');
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CLASSES = [['bc', 'Business'], ['pc', 'Premium'], ['yc', 'Économie'], ['crew', 'Équipage']];

  /** Le tableau des vols du jour ; une phrase quand il n'a rien à montrer. Le texte venu du fichier est échappé. */
  function tableau(r) {
    if (!r.total && !r.fixes) return '<p class="vp-vide">Aucun vol : importez votre programme.</p>';
    if (!r.lignes.length) return '<p class="vp-vide">Aucun vol ne correspond à « ' + esc(r.recherche) + ' ».</p>';
    return '<div class="table-scroll vp-cadre"><table class="flight-table vp-table"><caption class="sr-only">Les vols du jour, par heure de départ : le vol, sa compagnie, ses passagers par classe</caption>'
      + '<thead><tr><th scope="col">Départ</th><th scope="col">Vol</th><th scope="col">Compagnie</th>'
      + CLASSES.map(([, nom]) => '<th scope="col" class="num">' + nom + '</th>').join('') + '</tr></thead><tbody>'
      + r.lignes.map(l => '<tr data-vol="' + esc(l.id) + '"><td class="vp-heure">' + l.heure + '</td><th scope="row">' + esc(l.id) + (l.fixe ? ' <small class="vp-fixe">fixe</small>' : '') + '</th><td>' + esc(l.cie) + '</td>'
        + CLASSES.map(([k]) => '<td class="num">' + l[k] + '</td>').join('') + '</tr>').join('')
      + '</tbody></table></div>';
  }

  /* ---- la seconde vue du tableau : jour par jour (prompt 45b e) ------------------- */

  const JOURS_SEMAINE = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  /** « lun. 03/03/2031 » : le jour de la semaine, puis la date. */
  const jourEtDate = d => JOURS_SEMAINE[new Date(String(d) + 'T12:00:00Z').getUTCDay()] + ' ' + dateLongue(d);

  /**
   * Les vols jour par jour : une ligne par jour du programme daté, du premier au dernier (un jour sans vol compris), avec
   * ses départs et ses retours. Ce que « Le détail jour par jour » du compte rendu disait (évolution 23 f), dans le tableau.
   * `recherche` ne compte que les vols dont le numéro ou la compagnie contient ce texte, comme la vue « Par heure » ; un
   * départ fixe (`fixes`) se compte à part, comme elle.
   * @param {?{parJour:Array<{date:string}>}} d  ce que `OrlyPeriode.decrire` rend du programme, ou null (pas daté)
   * @param {Array<{date:string, sens:string, id, cie}>} vols  le programme daté
   * @param {string} [recherche]
   * @param {Set<string>} [fixes]  les identifiants des départs fixes
   * @param {string} [choisi]  la journée que la page montre
   * @returns {?{recherche:string, jours:Array<{date, departs, retours, fixes, choisi?}>, departs:number, retours:number, fixes:number}}
   */
  function parJour(d, vols, recherche, fixes, choisi) {
    if (!d) return null;
    const q = chercher(recherche).trim(), garde = v => !q || chercher(v.id).includes(q) || chercher(v.cie).includes(q);
    const jours = new Map(d.parJour.map(j => [j.date, { date: j.date, departs: 0, retours: 0, fixes: 0, ...(j.date === choisi ? { choisi: true } : {}) }]));
    for (const v of vols || []) {
      const j = v && garde(v) ? jours.get(v.date) : null;
      if (!j) continue;
      if (v.sens !== 'DEP') j.retours++;
      else if (fixes && fixes.has(String(v.id ?? ''))) j.fixes++;
      else j.departs++;
    }
    const l = [...jours.values()], somme = k => l.reduce((s, j) => s + j[k], 0);
    return { recherche: String(recherche ?? '').trim(), jours: l, departs: somme('departs'), retours: somme('retours'), fixes: somme('fixes') };
  }

  /** Le compte, au-dessus du tableau jour par jour : « 3 jours · 48 départs · 18 retours » (les départs fixes, à part). */
  function compteParJour(r) {
    const f = r.fixes;
    return pl(r.jours.length, 'jour') + ' · ' + pl(r.departs, 'départ') + ' · ' + pl(r.retours, 'retour') + (f ? ' · ' + pl(f, 'départ fixe', 'départs fixes') : '');
  }

  /** Le tableau jour par jour : le jour, ses départs, ses retours, ses vols. La journée que la page montre est marquée. */
  function tableauParJour(r) {
    if (!r || !r.jours.length) return '<p class="vp-vide">Aucun vol : importez votre programme.</p>';
    if (r.recherche && !r.departs && !r.retours && !r.fixes) return '<p class="vp-vide">Aucun vol ne correspond à « ' + esc(r.recherche) + ' ».</p>';
    const fixes = r.fixes > 0;
    return '<div class="table-scroll vp-cadre"><table class="flight-table vp-table vp-jours"><caption class="sr-only">Les vols jour par jour : les départs, les retours et les vols de chaque jour du programme</caption>'
      + '<thead><tr><th scope="col">Jour</th><th scope="col" class="num">Départs</th>' + (fixes ? '<th scope="col" class="num">Départs fixes</th>' : '')
      + '<th scope="col" class="num">Retours</th><th scope="col" class="num">Vols</th></tr></thead><tbody>'
      + r.jours.map(j => {
        const n = j.departs + j.retours;
        return '<tr data-jour="' + esc(j.date) + '"' + (j.choisi ? ' aria-current="date" class="vp-jour-choisi"' : '') + '><th scope="row">' + jourEtDate(j.date)
          + (j.choisi ? ' <small class="vp-fixe">journée montrée</small>' : '') + (n || j.fixes ? '' : ' <small class="vp-fixe">sans vol</small>') + '</th>'
          + '<td class="num">' + j.departs + '</td>' + (fixes ? '<td class="num">' + j.fixes + '</td>' : '') + '<td class="num">' + j.retours + '</td><td class="num">' + n + '</td></tr>';
      }).join('')
      + '</tbody></table></div>';
  }

  const api = { FORMATS, reconnaitre, phrase, refus, compteRendu, phraseRattachement, compteRenduHTML, charges, origine, lignes, compte, tableau,
    parJour, compteParJour, tableauParJour };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyVolsPage = api;
})(typeof window !== 'undefined' ? window : globalThis);
