/* ==========================================================================
 *  LES MOIS APPRIS (version 1, évolution 32 — première moitié)
 *
 *  Le calage apprend sur ses propres entrées : des mois passés, chacun avec
 *  ses vols et ses heures réelles, gardés dans l'outil mois par mois.
 *  « Programme des vols » ne sert qu'à la période à simuler.
 *
 *  (b) Le classeur standard d'apprentissage : une feuille « Vols » (le
 *      programme daté, comme « Programme des vols » le lit) et une feuille
 *      « Heures » (une ligne par jour et par rôle : les heures réalisées,
 *      heures supp comprises, et les heures supp à part, titulaires et
 *      intérim ; moteur/reel.js les lit). Les vols peuvent aussi venir d'un
 *      export de l'ERP, en fichier à part. Ce qui est lu se range par mois :
 *      les vols d'un mois dans la forme compacte de l'évolution 30
 *      (vols-enregistres.js : une fiche par vol ou par livraison, aucun
 *      prix), ses heures en une ligne par jour et par rôle, les nombres lus
 *      et rien d'autre : ni nom de personne, ni prix.
 *
 *  Un seul module lit le classeur, en Node (outils/apprendre-calage.cjs) et
 *  dans le navigateur ; tout est pur, testé en Node.
 *
 *  ⚠ Les vols et les heures d'une unité ne vont jamais dans le dépôt.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const dep = (nom, chemin) => (enNode ? require(chemin) : root[nom]);
  const T = () => dep('OrlyTableur', './tableur.js');
  const R = () => dep('OrlyReel', './moteur/reel.js');
  const V = () => dep('OrlyVolsEnregistres', './vols-enregistres.js');
  const W = () => dep('OrlyWinrest', './moteur/import-flights.js');
  const UI = () => dep('OrlyUI', './ui-model.js');

  /** Les colonnes lues des vols : celles du programme daté, avec l'arrivée estimée et les repas spéciaux par cabine. */
  const COLONNES_LUES = { eta: true, spmlParCabine: true, date: true };
  /** Les en-têtes de la feuille « Vols » du modèle : le CSV daté de « Programme des vols ». */
  const COLONNES_VOLS = ['date', 'vol_id', 'compagnie', 'type_avion', 'sens', 'heure_std', 'heure_sta', 'nb_BC', 'nb_PC', 'nb_YC', 'nb_CREW', 'nb_SPML'];
  const MAX_TEXTE = 200;
  const texte = v => (v === null || v === undefined ? '' : String(v)).trim();
  const moisDe = date => date.slice(0, 7);
  /** Un refus, précédé de la feuille qui le porte ; la phrase de fin de « Programme des vols » n'a pas lieu d'être ici. */
  const prefixer = (quoi, e) => new Error(quoi + ' : ' + String(e.message || e).replace(/\nAucune donnée remplacée\.$/, ''));

  /* ---- le modèle vide ------------------------------------------------------ */

  /** La feuille « Lisez-moi » du modèle : ce que dit chaque colonne, un exemple inventé, la règle de la case vide. */
  const LISEZ_MOI = [
    'Classeur standard d’apprentissage : des mois passés, pour le calage',
    'Il apprend au calage un ou plusieurs mois passés : les vols de chaque jour et les heures réellement faites. Il ne porte aucun nom de personne.',
    '',
    'Feuille « Vols » : le programme daté, une ligne par vol (un départ ou un retour), comme « Programme des vols » le lit.',
    '   date : le jour du vol (AAAA-MM-JJ, JJ/MM/AAAA ou une date Excel), celui de son départ, ou de son arrivée pour un retour.',
    '   vol_id, compagnie, type_avion, sens (DEP ou RET), heure_std (départ), heure_sta (arrivée), nb_BC, nb_PC, nb_YC, nb_CREW, nb_SPML : comme dans « Programme des vols ».',
    '   Les vols peuvent aussi venir de l’export de l’ERP, en fichier à part, lu avec vos règles d’import : laissez alors cette feuille vide.',
    '',
    'Feuille « Heures » : une ligne par jour et par rôle.',
    '   date : le jour de travail.',
    '   secteur : le secteur où le rôle est pointé, tel que le logiciel de pointage le nomme ; ce n’est pas un service de la simulation, la correspondance les relie. Il peut rester vide.',
    '   rôle : le rôle dans ce secteur.',
    '   heures réalisées titulaires : toutes les heures faites ce jour-là par les titulaires de ce rôle, heures supp comprises.',
    '   heures réalisées intérim : de même pour l’intérim.',
    '   heures supp titulaires : la part des heures réalisées titulaires faite en heures supp.',
    '   heures supp intérim : de même pour l’intérim.',
    '   Les heures s’écrivent en nombre (7,5) ou en heures et minutes (7:30).',
    '',
    'Une cellule vide n’est pas un zéro : écrivez 0 quand il n’y a pas d’heures supp.',
    '   Sans heures supp écrites, les heures standard du rôle ce jour-là sont inconnues, et ce jour ne compte pas pour lui.',
    'Les heures standard se calculent : heures réalisées moins heures supp, pour les titulaires et pour l’intérim. Le calage apprend sur elles ; les heures supp se gardent à part.',
    '',
    'Refusé, avec la ligne et ce qu’il faut corriger : des heures supp plus grandes que les heures réalisées, une heure négative, une date illisible,',
    '   une colonne manquante, ou ces colonnes mêlées à celles du format d’avant (heures_titulaires, heures_interim, heures_supp).',
    '',
    'Un exemple, inventé ; il n’est pas à recopier dans les feuilles, qui s’importeraient avec lui :',
    '   date | secteur | rôle | heures réalisées titulaires | heures réalisées intérim | heures supp titulaires | heures supp intérim',
    '   2031-03-04 | Secteur froid | Préparateur | 56 | 14 | 2,5 | 0',
    '   2031-03-04 | Secteur quai | Chauffeur | 21 | 7 | 0 | 0',
    '   Le préparateur a fait ce jour-là 53,5 heures standard de titulaires, 14 heures standard d’intérim et 2,5 heures supp.',
    '',
    'Un classeur peut porter plusieurs mois : ils se rangent mois par mois. Un mois apprend quand il a ses vols et ses heures.'
  ];

  /** Le modèle vide : la feuille « Lisez-moi », puis « Vols » et « Heures » avec leurs seuls en-têtes (tableur.js l'écrit). */
  function modele() {
    return [{ nom: 'Lisez-moi', largeurs: [150], lignes: LISEZ_MOI.map(l => [l]) },
      { nom: 'Vols', lignes: [COLONNES_VOLS.slice()] },
      { nom: 'Heures', lignes: [R().COLONNES_HEURES.slice()] }];
  }

  /* ---- les heures d'un mois : une ligne par jour et par rôle -------------------- */

  /**
   * Les heures lues, rangées par mois : { mois → { format, avecSupp?, roles, lignes } }. Une ligne : [jour du mois,
   * rang du rôle, puis les nombres lus] — au classeur standard, les quatre (réalisées titulaires, réalisées intérim,
   * supp titulaires, supp intérim) ; au format d'aujourd'hui, les trois (titulaires, intérim, supp). null : une case vide.
   */
  function heuresParMois(lu, format) {
    const parMois = new Map();
    for (const l of lu.lignes) {
      const m = moisDe(l.date);
      if (!parMois.has(m)) parMois.set(m, { format, ...(format === 'ancien' ? { avecSupp: !!lu.avecSupp } : {}), roles: [], rang: new Map(), lignes: [] });
      const x = parMois.get(m);
      if (!x.rang.has(l.role)) { x.rang.set(l.role, x.roles.length); x.roles.push(l.role); }
      const nombres = format === 'standard' ? l.lus : l.vide ? [null, null, l.supp] : [l.titulaires, l.interim, l.supp];
      x.lignes.push([+l.date.slice(8, 10), x.rang.get(l.role), ...nombres]);
    }
    return new Map([...parMois].map(([m, { rang, ...x }]) => [m, x]));
  }

  /**
   * Le réel d'heures gardées (un ou plusieurs mois), tel que moteur/reel.js le contrôle et le compare : une ligne par
   * jour et par rôle, ses heures standard. Le numéro d'une ligne est son rang dans son mois (le fichier n'est plus là).
   * @param {Array<{mois:string, heures:object}>} liste
   */
  function luDesMois(liste) {
    const lignes = [];
    let avecSupp = false;
    for (const { mois, heures: h } of liste) {
      if (!h) continue;
      avecSupp = avecSupp || h.format === 'standard' || !!h.avecSupp;
      h.lignes.forEach((l, i) => {
        const date = mois + '-' + String(l[0]).padStart(2, '0'), role = h.roles[l[1]];
        lignes.push({ ligne: i + 2, date, role, ...ligneDesNombres(h, l.slice(2)) });
      });
    }
    return { lignes, avecSupp, avecService: true };
  }
  /** Les heures d'une ligne gardée : au classeur standard, réalisées moins supp (moteur/reel.js) ; au format d'aujourd'hui, comme il se lit. */
  function ligneDesNombres(h, n) {
    if (h.format === 'standard') return R().heuresStandard(n);
    const [t, i, s] = n;
    return { titulaires: t ?? 0, interim: i ?? 0, supp: h.avecSupp ? s : null, ...(t === null && i === null ? { vide: true } : {}) };
  }

  /* ---- les vols d'un mois -------------------------------------------------------- */

  /** Les vols de la feuille « Vols » : le programme daté de « Programme des vols » ; aucun vol si elle n'a que ses en-têtes. */
  function volsDeLaFeuille(lignes) {
    if (!T().enObjets(lignes).objets.length) return [];
    const vols = UI().parseFlightRows(lignes, COLONNES_LUES);
    if (vols.some(v => !v.date)) throw new Error('le programme n’est pas daté : chaque vol a sa date (colonne date).');
    return vols;
  }

  /** Les vols rangés par mois, chaque mois dans la forme compacte de l'évolution 30 (une ligne par vol). */
  function volsParMois(vols, o) {
    const parMois = new Map();
    for (const v of vols) { const m = moisDe(v.date); if (!parMois.has(m)) parMois.set(m, []); parMois.get(m).push(v); }
    return new Map([...parMois].map(([m, l]) => [m, V().duProgramme(l, o)]));
  }

  /* ---- le classeur standard, et l'export de l'ERP --------------------------------- */

  /** L'en-tête d'un fichier lu : son nom, l'instant de la lecture (ISO). */
  const quand = o => ({ fichier: texte(o && o.fichier).slice(0, MAX_TEXTE) || 'classeur', importeLe: (o && o.importeLe) || new Date().toISOString() });

  /** Les feuilles de vols et d'heures d'un classeur : par leur nom ; un fichier d'une seule feuille (un CSV), par ses en-têtes. */
  function feuillesDuClasseur(feuilles) {
    const fv = T().feuille(feuilles, 'Vols'), fh = T().feuille(feuilles, 'Heures', 'Réel', 'Réel par jour');
    if (fv || fh) return { fv, fh };
    if ((feuilles || []).length === 1) {
      const e = new Set(T().enObjets(feuilles[0].lignes).entetes);
      if (e.has('flight_no')) throw new Error('c’est un export de l’ERP : ajoutez-le comme export, pour les vols.');
      return e.has('vol_id') ? { fv: feuilles[0], fh: null } : { fv: null, fh: feuilles[0] };
    }
    throw new Error('ni feuille « Vols », ni feuille « Heures » (feuilles : ' + (feuilles || []).map(f => f.nom).join(', ') + ').');
  }

  /**
   * Lit un classeur standard d'apprentissage (ses feuilles, comme tableur.js les rend) : { fichier, importeLe, mois }
   * — chaque mois { mois, vols?, heures? }, rangés dans l'ordre. Une valeur fausse refuse le fichier entier, en
   * nommant la feuille et la ligne. Un classeur vide (le modèle) se lit sans erreur : aucun mois.
   * @param {{fichier?:string, importeLe?:string}} [o]
   */
  function lireClasseur(feuilles, o) {
    const meta = quand(o), { fv, fh } = feuillesDuClasseur(feuilles);
    let vols = new Map(), heures = new Map();
    if (fv) { try { vols = volsParMois(volsDeLaFeuille(fv.lignes), meta); } catch (e) { throw prefixer('feuille « ' + fv.nom + ' »', e); } }
    if (fh) {
      let x;
      try { x = R().lireHeures(fh.lignes); } catch (e) { throw prefixer('feuille « ' + fh.nom + ' »', e); }
      if (x.lu) heures = heuresParMois(x.lu, x.format);
    }
    const mois = [...new Set([...vols.keys(), ...heures.keys()])].sort();
    return { ...meta, mois: mois.map(m => ({ mois: m, ...(vols.has(m) ? { vols: vols.get(m) } : {}),
      ...(heures.has(m) ? { heures: { ...meta, ...heures.get(m) } } : {}) })) };
  }

  /**
   * Lit un export de l'ERP pour les vols (l'onglet « Flights », ou un CSV), avec les règles d'import de l'unité :
   * { fichier, importeLe, mois, vols, sansDate } — chaque mois { mois, vols } garde ses livraisons dans la forme
   * compacte de l'évolution 30, sans aucune autre colonne. L'export doit se lire avec ces règles (le message de
   * moteur/import-flights.js dit sinon quoi corriger). Une livraison sans aucune date ne donne aucun vol : elle
   * n'est rangée dans aucun mois, et se compte (`sansDate`).
   * @param {{fichier?:string, importeLe?:string, regles?:object}} [o]
   */
  function lireExport(feuilles, o = {}) {
    const meta = quand(o), lignes = W().lignesDeLExport(feuilles);
    const r = W().convertir(lignes, o.regles, { fichier: meta.fichier });
    const tout = V().deLExport(lignes, meta), jourDe = new Map(tout.livraisons.map(f => [f[0], f[1] === null ? null : tout.jours[f[1]]]));
    const col = lignes[0].map(c => texte(c).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' '))
      .indexOf(W().ENTETES.livraison.toLowerCase());
    const parMois = new Map();
    for (let n = 1; n < lignes.length; n++) {
      const l = lignes[n] || [], j = jourDe.get(texte(l[col]));
      if (!j) continue;
      if (!parMois.has(moisDe(j))) parMois.set(moisDe(j), [lignes[0]]);
      parMois.get(moisDe(j)).push(l);
    }
    const mois = [...parMois.keys()].sort();
    return { ...meta, vols: r.vols.length, sansDate: tout.livraisons.filter(f => f[1] === null).length,
      mois: mois.map(m => ({ mois: m, vols: V().deLExport(parMois.get(m), meta) })) };
  }

  /** Les vols d'un mois gardé, tels que la période les lit : relus aux règles d'import du moment (évolution 30). */
  const volsDuMois = (m, o = {}) => (m && m.vols ? V().programme(m.vols, { regles: o.regles }) : []);

  const api = { COLONNES_VOLS, LISEZ_MOI, modele, lireClasseur, lireExport, luDesMois, volsDuMois };
  if (enNode) module.exports = api;
  else root.OrlyMoisAppris = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
