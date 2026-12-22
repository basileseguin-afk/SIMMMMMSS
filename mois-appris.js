/* ==========================================================================
 *  LES MOIS APPRIS (version 1, évolution 32 — première moitié)
 *
 *  Le calage apprend sur ses propres entrées : des mois passés, chacun avec
 *  ses vols et ses heures réelles, gardés dans l'outil mois par mois.
 *  « Programme des vols » ne sert qu'à la période à simuler.
 *
 *  (b) Le classeur des mois passés (évolution 45 d ; avant, « classeur standard d'apprentissage ») : une feuille « Vols » (le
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
 *  (c) L'entrée « ory-apprentissage-v1 » : les mois appris, gardés dans le
 *      navigateur ; ajouter (en disant d'abord ce qui serait remplacé),
 *      retirer un mois (de quoi le remettre), remettre, lister ; la place
 *      de chaque entrée de l'outil, et le total.
 *
 *  (f) Dans le fichier de « Tout sauvegarder » : l'entrée s'écrit la
 *      dernière, chaque mois sur une ligne ; « Exporter sans les vols » la
 *      laisse de côté (sim.js).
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

  /** Les colonnes lues des vols : celles du programme daté, avec l'arrivée estimée et les repas spéciaux par cabine. */
  const COLONNES_LUES = { eta: true, spmlParCabine: true, date: true };
  const VM = () => dep('OrlyVolsMots', './vols-mots.js');
  /** Les en-têtes de la feuille « Vols » du modèle : le CSV daté de « Programme des vols », aux mots du métier (évolution 43 a). */
  const COLONNES_VOLS = VM().ENTETES_DATES.slice();
  /** Un en-tête de la feuille « Heures » du modèle : celui de moteur/reel.js, une majuscule en tête (évolution 43 a). */
  const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);
  const MAX_TEXTE = 200;
  const texte = v => (v === null || v === undefined ? '' : String(v)).trim();
  const moisDe = date => date.slice(0, 7);
  /** Un refus, précédé de la feuille qui le porte ; la phrase de fin de « Programme des vols » n'a pas lieu d'être ici. */
  const prefixer = (quoi, e) => new Error(quoi + ' : ' + String(e.message || e).replace(/\nAucune donnée remplacée\.$/, ''));

  /* ---- le modèle vide ------------------------------------------------------ */

  /** La feuille « Lisez-moi » du modèle : ce que dit chaque colonne, un exemple inventé, la règle de la case vide. */
  const LISEZ_MOI = [
    'Classeur des mois passés : leurs vols et leurs heures, pour le calage',
    'Il donne au calage un ou plusieurs mois passés : les vols de chaque jour et les heures réellement faites. Il ne porte aucun nom de personne.',
    '',
    'Feuille « Vols » : le programme daté, une ligne par vol (un départ ou un retour), comme « Programme des vols » le lit.',
    '   Date : le jour du vol (AAAA-MM-JJ, JJ/MM/AAAA ou une date Excel), celui de son départ, ou de son arrivée pour un retour.',
    '   Vol, Compagnie, Avion, Départ ou retour (départ ou retour), Heure de départ, Heure d’arrivée, Business, Premium, Économie, Équipage, Repas spéciaux :',
    '   comme dans « Programme des vols ». Les anciens en-têtes (vol_id, compagnie, type_avion, sens, heure_std, heure_sta, nb_BC…) se lisent encore.',
    '   Les vols peuvent aussi venir de l’export de l’ERP, en fichier à part, lu avec vos règles d’import : laissez alors cette feuille vide.',
    '',
    'Feuille « Heures » : une ligne par jour et par rôle.',
    '   Date : le jour de travail.',
    '   Secteur : le secteur où le rôle est pointé, tel que le logiciel de pointage le nomme ; ce n’est pas un service de la simulation, la correspondance les relie. Il peut rester vide.',
    '   Rôle : le rôle dans ce secteur.',
    '   Heures réalisées titulaires : toutes les heures faites ce jour-là par les titulaires de ce rôle, heures supp comprises.',
    '   Heures réalisées intérim : de même pour l’intérim.',
    '   Heures supp titulaires : la part des heures réalisées titulaires faite en heures supp.',
    '   Heures supp intérim : de même pour l’intérim.',
    '   Les en-têtes écrits en minuscules, comme avant, se lisent encore.',
    '   Les heures s’écrivent en nombre (7,5) ou en heures et minutes (7:30).',
    '',
    'Une cellule vide n’est pas un zéro : écrivez 0 quand il n’y a pas d’heures supp.',
    '   Sans heures supp écrites, les heures standard du rôle ce jour-là sont inconnues, et ce jour ne compte pas pour lui.',
    'Les heures standard se calculent : heures réalisées moins heures supp, pour les titulaires et pour l’intérim. Le calage se calcule sur elles ; les heures supp se gardent à part.',
    '',
    'Écartée, sans refuser le fichier : une case incohérente, c’est-à-dire les heures réalisées et les heures supp des titulaires, ou celles de l’intérim,',
    '   quand les heures supp sont plus grandes que les heures réalisées, qu’une heure est négative, ou que des heures supp sont écrites sans heures réalisées.',
    '   Ses heures sont inconnues : ce jour ne compte pas pour ce rôle. L’autre paire de la ligne reste. Corrigez le classeur et réimportez-le pour la garder.',
    'Refusé, avec la ligne et ce qu’il faut corriger : une date illisible, une colonne manquante,',
    '   ou ces colonnes mêlées à celles du format d’avant (heures_titulaires, heures_interim, heures_supp).',
    '',
    'Un exemple, inventé ; il n’est pas à recopier dans les feuilles, qui s’importeraient avec lui :',
    '   Date | Secteur | Rôle | Heures réalisées titulaires | Heures réalisées intérim | Heures supp titulaires | Heures supp intérim',
    '   2031-03-04 | Secteur froid | Préparateur | 56 | 14 | 2,5 | 0',
    '   2031-03-04 | Secteur quai | Chauffeur | 21 | 7 | 0 | 0',
    '   Le préparateur a fait ce jour-là 53,5 heures standard de titulaires, 14 heures standard d’intérim et 2,5 heures supp.',
    '',
    'Un classeur peut porter plusieurs mois : ils se rangent mois par mois. Un mois entre dans le calcul quand il a ses vols et ses heures.'
  ];

  /** Le modèle vide : la feuille « Lisez-moi », puis « Vols » et « Heures » avec leurs seuls en-têtes (tableur.js l'écrit). */
  function modele() {
    return [{ nom: 'Lisez-moi', largeurs: [150], lignes: LISEZ_MOI.map(l => [l]) },
      { nom: 'Vols', lignes: [COLONNES_VOLS.slice()] },
      { nom: 'Heures', lignes: [R().COLONNES_HEURES.map(majuscule)] }];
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
      if (!parMois.has(m)) parMois.set(m, { format, ...(format === 'ancien' ? { avecSupp: !!lu.avecSupp } : {}), roles: [], rang: new Map(), lignes: [], ecartees: [] });
      const x = parMois.get(m);
      if (!x.rang.has(l.role)) { x.rang.set(l.role, x.roles.length); x.roles.push(l.role); }
      const nombres = format === 'standard' ? l.lus : l.vide ? [null, null, l.supp] : [l.titulaires, l.interim, l.supp];
      x.lignes.push([+l.date.slice(8, 10), x.rang.get(l.role), ...nombres]);
      // Les cases écartées (évolution 32, seconde moitié) : le jour, le rang du rôle, la paire, la raison (un code) ; aucun nombre.
      for (const e of l.ecartees || []) x.ecartees.push([+l.date.slice(8, 10), x.rang.get(l.role), CATEGORIE_COURTE[e.categorie], e.code]);
    }
    return new Map([...parMois].map(([m, { rang, ecartees, ...x }]) => [m, { ...x, ...(ecartees.length ? { ecartees } : {}) }]));
  }
  /** Une paire d'une case écartée, en une lettre : t (titulaires), i (intérim). */
  const CATEGORIE_COURTE = { titulaires: 't', interim: 'i' }, CATEGORIE_LONGUE = { t: 'titulaires', i: 'interim' };
  /** Les raisons d'une case écartée (moteur/reel.js, ecarterLus). */
  const CODES_ECARTEES = ['supp', 'negatif', 'sans-realisees'];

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
      const ec = ecarteesParLigne(h);
      h.lignes.forEach((l, i) => {
        const date = mois + '-' + String(l[0]).padStart(2, '0'), role = h.roles[l[1]], e = ec[i];
        lignes.push({ ligne: i + 2, date, role, ...ligneDesNombres(h, l.slice(2), e), ...(e ? { ecartees: e } : {}) });
      });
    }
    return { lignes, avecSupp, avecService: true };
  }
  /**
   * Les cases écartées d'un mois, rendues à leurs lignes : par numéro de ligne, [{ categorie, code, raison }], comme
   * moteur/reel.js les lit. Une case va à une ligne de son jour et de son rôle dont la paire est vide, dans l'ordre des
   * lignes : deux lignes du même jour et du même rôle (un double) gardent chacune la leur.
   */
  function ecarteesParLigne(h) {
    const file = new Map(), parLigne = [];
    for (const [jour, rang, c, code] of h.ecartees || []) {
      const k = jour + '|' + rang + '|' + c;
      if (!file.has(k)) file.set(k, []);
      file.get(k).push({ categorie: CATEGORIE_LONGUE[c], code, raison: R().raisonEcartee(code, CATEGORIE_LONGUE[c]) });
    }
    if (!file.size) return parLigne;
    h.lignes.forEach((l, i) => {
      for (const c of pairesVides(l)) {
        const x = (file.get(l[0] + '|' + l[1] + '|' + c) || []).shift();
        if (x) (parLigne[i] = parLigne[i] || []).push(x);
      }
    });
    return parLigne;
  }
  /** Les paires vides d'une ligne du classeur standard (réalisées et supp vides) : « t », « i ». */
  const pairesVides = l => ['t', 'i'].filter((c, k) => l[2 + k] === null && l[4 + k] === null);
  /**
   * Les heures d'une ligne gardée : au classeur standard, réalisées moins supp (moteur/reel.js), une case écartée
   * inconnue ; au format d'aujourd'hui, comme il se lit.
   */
  function ligneDesNombres(h, n, ecartees) {
    if (h.format === 'standard') return R().heuresStandard(n, ecartees);
    const [t, i, s] = n;
    return { titulaires: t ?? 0, interim: i ?? 0, supp: h.avecSupp ? s : null, ...(t === null && i === null ? { vide: true } : {}) };
  }

  /* ---- les vols d'un mois -------------------------------------------------------- */

  /** Les vols de la feuille « Vols » : le programme daté de « Programme des vols » ; aucun vol si elle n'a que ses en-têtes. */
  function volsDeLaFeuille(lignes) {
    if (!T().enObjets(lignes).objets.length) return [];
    const vols = VM().parseFlightRows(lignes, COLONNES_LUES);
    if (vols.some(v => !v.date)) throw new Error('le programme n’est pas daté : chaque vol a sa date (colonne « Date »).');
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
      return e.has('vol_id') || e.has('vol') ? { fv: feuilles[0], fh: null } : { fv: null, fh: feuilles[0] };
    }
    throw new Error('ni feuille « Vols », ni feuille « Heures » (feuilles : ' + (feuilles || []).map(f => f.nom).join(', ') + ').');
  }

  /**
   * Lit un classeur des mois passés (ses feuilles, comme tableur.js les rend ; son titre et son nom de fichier ne comptent pas) : { fichier, importeLe, mois }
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

  /* ==========================================================================
   *  (c) L'ENTRÉE DES MOIS APPRIS : « ory-apprentissage-v1 »
   *
   *  Dans le navigateur, une entrée à elle, versionnée : par mois, ses vols
   *  (une entrée « ory-vols » de l'évolution 30, programme ou export, sans
   *  jour affiché) et ses heures (une ligne par jour et par rôle, les nombres
   *  lus). Rien d'autre : ni nom de personne, ni prix. Un mois peut avoir ses
   *  vols sans ses heures, ou l'inverse : il le dit, et n'apprend qu'avec les
   *  deux. Les gestes, sans écran : ajouter (qui dit d'abord ce qu'il
   *  remplacerait), retirer un mois (qui rend de quoi le remettre), remettre,
   *  lister ; et la place de chaque entrée de l'outil.
   * ==========================================================================*/

  const SCHEMA = 'ory-apprentissage', VERSION = 1;
  const CLE = 'ory-apprentissage-v1';
  // Évolution 43 (c) : « mois passés », le mot de la page (avant, « mois appris »).
  const NOM = 'mois passés';
  const LIMITE = { mois: 60, roles: 500, lignes: 20000 };
  /** Une ligne d'heures gardée : le jour, le rang du rôle, puis les nombres lus (quatre au classeur standard, trois au format d'aujourd'hui). */
  const NOMBRES = { standard: 4, ancien: 3 };
  const refus = quoi => new Error(NOM + ' : ' + quoi);
  const objet = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const entier = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const chaine = (v, max = MAX_TEXTE) => typeof v === 'string' && v.length <= max;
  const estMois = v => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  const estInstant = v => typeof v === 'string' && Number.isFinite(Date.parse(v)) && new Date(Date.parse(v)).toISOString() === v;
  const joursDuMois = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
  const copie = x => JSON.parse(JSON.stringify(x));

  /** Les vols d'un mois : une entrée de l'évolution 30 (programme daté ou export), dont chaque jour est de ce mois. */
  function validerVols(x, mois) {
    let e;
    try { e = V().valider(x); } catch (err) { throw refus(mois + ', vols : ' + err.message); }
    if (e.source === 'exemple' || e.jour !== undefined) throw refus(mois + ', vols : un programme daté ou un export, sans jour affiché.');
    const jours = e.source === 'programme' ? e.vols.map(l => l[0]) : e.jours.concat(e.livraisons.some(f => f[1] === null) ? [null] : []);
    if (!jours.length || !jours.every(j => typeof j === 'string' && j.startsWith(mois)))
      throw refus(mois + ', vols : chaque vol est daté, de ce mois.');
    return e;
  }

  /** Les heures d'un mois : les rôles, et une ligne par jour et par rôle (le jour, le rang du rôle, les nombres lus). */
  function validerHeures(h, mois) {
    const ou = mois + ', heures : ';
    if (!objet(h)) throw refus(ou + 'un objet est attendu.');
    const connues = ['fichier', 'importeLe', 'format', 'roles', 'lignes', ...(h.format === 'ancien' ? ['avecSupp'] : ['ecartees'])];
    for (const k of Object.keys(h)) if (!connues.includes(k)) throw refus(ou + 'champ inconnu « ' + k + ' ».');
    if (!chaine(h.fichier) || !h.fichier.trim()) throw refus(ou + 'le nom du fichier manque.');
    if (!estInstant(h.importeLe)) throw refus(ou + 'la date de l’import est illisible.');
    if (!NOMBRES[h.format]) throw refus(ou + 'format inconnu « ' + h.format + ' » (standard, ancien).');
    if (h.format === 'ancien' && typeof h.avecSupp !== 'boolean') throw refus(ou + '« avecSupp » : vrai ou faux.');
    const roles = h.roles;
    if (!Array.isArray(roles) || !roles.length || roles.length > LIMITE.roles
      || !roles.every(r => chaine(r, 160) && r.trim() === r && r && !r.includes('|')) || new Set(roles).size !== roles.length)
      throw refus(ou + 'la liste des rôles est invalide.');
    if (!Array.isArray(h.lignes) || !h.lignes.length || h.lignes.length > LIMITE.lignes) throw refus(ou + 'la liste des lignes est invalide.');
    const n = NOMBRES[h.format], fin = joursDuMois(mois);
    h.lignes.forEach((l, i) => {
      const ici = ou + 'ligne ' + (i + 1) + ' : ';
      if (!Array.isArray(l) || l.length !== 2 + n) throw refus(ici + (2 + n) + ' valeurs sont attendues.');
      if (!entier(l[0], 1, fin)) throw refus(ici + 'jour du mois invalide.');
      if (!entier(l[1], 0, roles.length - 1)) throw refus(ici + 'rôle inconnu.');
      const nombres = l.slice(2);
      if (!nombres.every(v => v === null || (typeof v === 'number' && Number.isFinite(v)))) throw refus(ici + 'des heures en nombre, ou vides.');
      if (h.format === 'standard') { try { R().verifierLus(nombres); } catch (err) { throw refus(ici + err.message); } }
      else if (!h.avecSupp && nombres[2] !== null) throw refus(ici + 'des heures supp sans leur colonne.');
    });
    const ecartees = h.ecartees === undefined ? null : validerEcartees(h, mois, ou);
    return { fichier: h.fichier, importeLe: h.importeLe, format: h.format, ...(h.format === 'ancien' ? { avecSupp: h.avecSupp } : {}),
      roles: roles.slice(), lignes: h.lignes.map(l => l.slice()), ...(ecartees ? { ecartees } : {}) };
  }

  /**
   * Les cases écartées d'un mois (évolution 32, seconde moitié) : chacune [jour, rang du rôle, « t » ou « i », raison] —
   * une ligne du mois, dont la paire (réalisées, supp) est vide ; pour un jour et un rôle, autant de cases au plus que de
   * lignes à cette paire vide (un double en a deux). Aucun nombre, aucun nom.
   */
  function validerEcartees(h, mois, ou) {
    if (!Array.isArray(h.ecartees) || !h.ecartees.length || h.ecartees.length > 2 * h.lignes.length) throw refus(ou + 'la liste des cases écartées est invalide.');
    const lignes = new Set(), vides = new Map();
    for (const l of h.lignes) {
      lignes.add(l[0] + '|' + l[1]);
      for (const c of pairesVides(l)) vides.set(l[0] + '|' + l[1] + '|' + c, (vides.get(l[0] + '|' + l[1] + '|' + c) || 0) + 1);
    }
    return h.ecartees.map((e, i) => {
      const ici = ou + 'case écartée ' + (i + 1) + ' : ';
      if (!Array.isArray(e) || e.length !== 4 || !Number.isSafeInteger(e[0]) || !Number.isSafeInteger(e[1]) || !CATEGORIE_LONGUE[e[2]] || !CODES_ECARTEES.includes(e[3]))
        throw refus(ici + '[jour, rang du rôle, t ou i, raison] est attendu.');
      const k = e[0] + '|' + e[1] + '|' + e[2], reste = vides.get(k);
      if (!lignes.has(e[0] + '|' + e[1])) throw refus(ici + 'aucune ligne ce jour-là pour ce rôle.');
      if (reste === undefined) throw refus(ici + 'ses heures sont écrites : une case écartée est vide.');
      if (!reste) throw refus(ici + 'écartée plus de fois que ce rôle n’a de lignes ce jour-là.');
      vides.set(k, reste - 1);
      return e.slice();
    });
  }

  /**
   * Les cases écartées d'un fichier lu (`lireClasseur`), avant de l'ajouter : chacune son jour, son rôle (« secteur /
   * rôle »), sa paire (titulaires, interim) et sa raison, en mots. Aucun nombre.
   * @returns {Array<{mois:string, date:string, role:string, categorie:string, code:string, raison:string}>}
   */
  function ecarteesDe(lu) {
    if (!objet(lu) || !Array.isArray(lu.mois)) return [];
    return lu.mois.flatMap(m => (m.heures && m.heures.ecartees ? m.heures.ecartees.map(([jour, rang, c, code]) => ({ mois: m.mois,
      date: m.mois + '-' + String(jour).padStart(2, '0'), role: m.heures.roles[rang], categorie: CATEGORIE_LONGUE[c], code,
      raison: R().raisonEcartee(code, CATEGORIE_LONGUE[c]) })) : []));
  }

  /** Un mois gardé : { mois, vols?, heures? }, l'un des deux au moins. */
  function validerMois(m) {
    if (!objet(m) || !estMois(m.mois)) throw refus('un mois (AAAA-MM) est attendu.');
    for (const k of Object.keys(m)) if (!['mois', 'vols', 'heures'].includes(k)) throw refus(m.mois + ' : champ inconnu « ' + k + ' ».');
    if (m.vols === undefined && m.heures === undefined) throw refus(m.mois + ' : ni vols, ni heures.');
    return { mois: m.mois, ...(m.vols === undefined ? {} : { vols: validerVols(m.vols, m.mois) }),
      ...(m.heures === undefined ? {} : { heures: validerHeures(m.heures, m.mois) }) };
  }

  /**
   * L'entrée relue (le navigateur, un fichier de sauvegarde) → l'entrée, validée et recopiée : les mois dans l'ordre,
   * chacun une fois. Un autre schéma, une autre version, un champ inconnu, une valeur fausse : refusée, en disant quoi.
   */
  function valider(x) {
    if (!objet(x) || x.schema !== SCHEMA) throw refus('ce ne sont pas des mois passés (« ' + SCHEMA + ' »).');
    if (x.version !== VERSION) throw refus('version ' + x.version + ' inconnue (' + VERSION + ' attendue).');
    for (const k of Object.keys(x)) if (!['schema', 'version', 'mois'].includes(k)) throw refus('champ inconnu « ' + k + ' ».');
    if (!Array.isArray(x.mois) || x.mois.length > LIMITE.mois) throw refus('la liste des mois est invalide (' + LIMITE.mois + ' au plus).');
    const mois = x.mois.map(validerMois);
    mois.forEach((m, i) => { if (i && m.mois <= mois[i - 1].mois) throw refus('les mois se suivent dans l’ordre, chacun une fois (' + m.mois + ').'); });
    return { schema: SCHEMA, version: VERSION, mois };
  }

  /** Une entrée sans aucun mois. */
  const vide = () => ({ schema: SCHEMA, version: VERSION, mois: [] });

  /* ---- les gestes, sur une entrée ------------------------------------------------- */

  /** Ce qu'apporte un fichier lu (`lireClasseur`, `lireExport`), mois par mois : { mois, vols?, heures? }, validé. */
  function apports(lu) {
    if (!objet(lu) || !Array.isArray(lu.mois)) throw refus('rien à ajouter.');
    return lu.mois.map(m => validerMois({ mois: m.mois, ...(m.vols ? { vols: m.vols } : {}), ...(m.heures ? { heures: m.heures } : {}) }));
  }

  /**
   * Ce qu'un fichier lu remplacerait : les mois qui ont déjà la partie qu'il apporte (ses vols, ses heures). Un mois
   * se remplace partie par partie : un classeur sans vols garde les vols d'un mois, et l'inverse.
   * @returns {Array<{mois:string, vols:boolean, heures:boolean}>}
   */
  function remplaceraitDans(entree, lu) {
    const avant = new Map(entree.mois.map(m => [m.mois, m]));
    return apports(lu).filter(m => avant.has(m.mois)).map(m => ({ mois: m.mois, vols: !!(m.vols && avant.get(m.mois).vols),
      heures: !!(m.heures && avant.get(m.mois).heures) })).filter(x => x.vols || x.heures);
  }

  /**
   * Ajoute un fichier lu : chaque mois qu'il apporte prend ses parties, les autres restent. Rend l'entrée nouvelle,
   * ce qui a été remplacé, et de quoi défaire (chaque mois touché, tel qu'il était ; null s'il n'existait pas).
   */
  function ajouterA(entree, lu) {
    const remplaces = remplaceraitDans(entree, lu), par = new Map(entree.mois.map(m => [m.mois, m])), defaire = [];
    for (const m of apports(lu)) {
      const avant = par.get(m.mois) || null;
      defaire.push({ mois: m.mois, avant: avant && copie(avant) });
      par.set(m.mois, { ...(avant || {}), ...m });
    }
    const mois = [...par.values()].sort((a, b) => (a.mois < b.mois ? -1 : 1));
    return { entree: valider({ schema: SCHEMA, version: VERSION, mois }), remplaces, ecartees: ecarteesDe(lu), defaire: { mois: defaire } };
  }

  /** Retire un mois : l'entrée sans lui, et de quoi le remettre. */
  function retirerDe(entree, mois) {
    const m = entree.mois.find(x => x.mois === mois);
    if (!m) throw refus('aucun mois passé ' + mois + '.');
    return { entree: valider({ ...entree, mois: entree.mois.filter(x => x !== m) }), defaire: { mois: [{ mois, avant: copie(m) }] } };
  }

  /** Remet ce qu'un geste a changé (`defaire`) : chaque mois redevient ce qu'il était, ou s'en va. Rend aussi de quoi refaire. */
  function remettreDans(entree, defaire) {
    if (!objet(defaire) || !Array.isArray(defaire.mois) || !defaire.mois.length) throw refus('rien à remettre.');
    const par = new Map(entree.mois.map(m => [m.mois, m])), refaire = [];
    for (const x of defaire.mois) {
      if (!objet(x) || !estMois(x.mois)) throw refus('rien à remettre.');
      refaire.push({ mois: x.mois, avant: par.has(x.mois) ? copie(par.get(x.mois)) : null });
      if (x.avant === null) par.delete(x.mois);
      else if (objet(x.avant) && x.avant.mois === x.mois) par.set(x.mois, validerMois(x.avant));
      else throw refus(x.mois + ' : rien à remettre.');
    }
    const mois = [...par.values()].sort((a, b) => (a.mois < b.mois ? -1 : 1));
    return { entree: valider({ schema: SCHEMA, version: VERSION, mois }), defaire: { mois: refaire } };
  }

  /** Les jours d'une partie : ceux de ses vols (des dates), ceux de ses heures (des jours du mois). */
  const joursDesVols = v => new Set(v.source === 'programme' ? v.vols.map(l => l[0]) : v.livraisons.map(f => v.jours[f[1]]));
  const joursDesHeures = (mois, h) => new Set(h.lignes.map(l => mois + '-' + String(l[0]).padStart(2, '0')));

  /**
   * Évolution 54 (b) : les jours du calendrier qu'un mois doit avoir (des dates), du 1er au dernier ; un mois encore en
   * cours (celui d'`aujourdhui`, ou plus tard) s'arrête à son dernier jour de vols ou d'heures. Sans `aujourdhui`, tout le
   * calendrier.
   */
  function joursAttendus(mois, jv, jh, aujourdhui) {
    const enCours = typeof aujourdhui === 'string' && mois >= aujourdhui.slice(0, 7);
    const dernier = enCours ? Math.max(0, ...[...jv, ...jh].map(j => +j.slice(8, 10))) : joursDuMois(mois);
    return Array.from({ length: Math.min(dernier, joursDuMois(mois)) }, (_, i) => mois + '-' + String(i + 1).padStart(2, '0'));
  }
  /**
   * Les jours qui manquent à un mois qui a ses vols et ses heures (évolution 54 b) : `joursSansVols`, chaque jour attendu
   * sans aucun vol ; `joursSansHeures`, chaque jour attendu sans aucune heure. Une clé ne paraît que si un jour manque : un
   * mois complet garde la rangée d'avant, champ par champ.
   */
  function manquentA(m, jv, jh, aujourdhui) {
    if (!m.vols || !m.heures) return {};
    const attendus = joursAttendus(m.mois, jv, jh, aujourdhui);
    const sansVols = attendus.filter(j => !jv.has(j)), sansHeures = attendus.filter(j => !jh.has(j));
    return { ...(sansVols.length ? { joursSansVols: sansVols } : {}), ...(sansHeures.length ? { joursSansHeures: sansHeures } : {}) };
  }

  /**
   * Les mois gardés, pour une liste : leurs vols (d'où, combien, sur combien de jours), leurs heures (d'où, combien de
   * rôles et de lignes, sur combien de jours), les jours qui ont les deux, la place prise (en caractères), et s'ils
   * apprennent : un mois apprend quand il a ses vols et ses heures ; sinon, `manque` le dit. Évolution 54 (b) : les jours
   * du calendrier sans vols ou sans heures, quand il en manque (`manquentA`).
   * @param {object} entree  l'entrée des mois appris
   * @param {{aujourdhui?:string}} [o]  la date du jour (AAAA-MM-JJ) : un mois encore en cours ne compte que ses jours déjà
   *   remplis ; sans elle, tout le calendrier
   */
  function listerDe(entree, o = {}) {
    return entree.mois.map(m => {
      const jv = m.vols ? joursDesVols(m.vols) : new Set(), jh = m.heures ? joursDesHeures(m.mois, m.heures) : new Set();
      return { mois: m.mois,
        vols: m.vols ? { source: m.vols.source, fichier: m.vols.fichier, importeLe: m.vols.importeLe,
          ...(m.vols.source === 'programme' ? { vols: m.vols.vols.length } : { livraisons: m.vols.livraisons.length }), jours: jv.size } : null,
        heures: m.heures ? { format: m.heures.format, fichier: m.heures.fichier, importeLe: m.heures.importeLe, roles: m.heures.roles.length,
          lignes: m.heures.lignes.length, jours: jh.size } : null,
        // Les cases écartées (évolution 32, seconde moitié) : combien, et combien par raison.
        ecartees: m.heures && m.heures.ecartees ? m.heures.ecartees.length : 0,
        ...(m.heures && m.heures.ecartees ? { raisonsEcartees: m.heures.ecartees.reduce((o, e) => ({ ...o, [e[3]]: (o[e[3]] || 0) + 1 }), {}) } : {}),
        jours: [...jh].filter(j => jv.has(j)).length, place: JSON.stringify(m).length, apprend: !!(m.vols && m.heures),
        manque: m.vols && m.heures ? null : m.vols ? 'ce mois a ses vols, pas ses heures : il n’entre pas dans le calcul' : 'ce mois a ses heures, pas ses vols : il n’entre pas dans le calcul',
        ...manquentA(m, jv, jh, o.aujourdhui) };
    });
  }

  /* ---- dans le navigateur : lire, écrire, la place --------------------------------- */

  /** L'entrée gardée : { entree, erreur }. Absente : une entrée vide. Abîmée : pas d'entrée, l'erreur dit pourquoi ; rien n'y touche. */
  function lire(stockage) {
    let brut = null;
    try { brut = stockage.getItem(CLE); } catch (e) { return { entree: vide(), erreur: null }; }
    if (brut === null || brut === '') return { entree: vide(), erreur: null };
    try { return { entree: valider(JSON.parse(brut)), erreur: null }; }
    catch (err) { return { entree: null, erreur: err instanceof SyntaxError ? NOM + ' : l’entrée ne se lit pas.' : err.message }; }
  }

  const MO = 1024 * 1024;
  /** Des caractères, en Mo (un caractère gardé compte pour un), à la virgule. */
  const enMo = n => String(Math.round(n / MO * 100) / 100).replace('.', ',') + ' Mo';

  /**
   * La place prise dans le navigateur par chaque entrée de l'outil (sa clé et sa valeur, en caractères : ce que le
   * navigateur compte), de la plus grosse à la plus petite, et le total.
   * @returns {{entrees: Array<{cle:string, caracteres:number}>, total:number}}
   */
  function place(stockage) {
    const entrees = [];
    try {
      for (let i = 0; i < stockage.length; i++) {
        const cle = stockage.key(i), v = cle === null ? null : stockage.getItem(cle);
        if (v !== null) entrees.push({ cle, caracteres: cle.length + v.length });
      }
    } catch (e) { /* un stockage illisible ne prend aucune place connue */ }
    entrees.sort((a, b) => b.caracteres - a.caracteres || (a.cle < b.cle ? -1 : 1));
    return { entrees, total: entrees.reduce((n, e) => n + e.caracteres, 0) };
  }

  /**
   * Garde l'entrée (sans mois : elle s'en va). Le navigateur refuse, faute de place : rien n'est écrit à moitié,
   * l'entrée reste celle d'avant, et la raison dit ce qu'il faut retirer.
   * @returns {{ok:true, taille:number}|{ok:false, raison:string}}
   */
  function ecrire(stockage, entree) {
    let texteEntree;
    try { texteEntree = JSON.stringify(valider(entree)); } catch (err) { return { ok: false, raison: err.message }; }
    try {
      if (!entree.mois.length) stockage.removeItem(CLE); else stockage.setItem(CLE, texteEntree);
      return { ok: true, taille: entree.mois.length ? texteEntree.length : 0 };
    } catch (err) {
      const autres = place(stockage).entrees.filter(e => e.cle !== CLE).slice(0, 2).map(e => '« ' + e.cle + ' » (' + enMo(e.caracteres) + ')');
      return { ok: false, raison: NOM + ' : le navigateur n’a plus de place pour ces ' + entree.mois.length + ' mois (' + enMo(texteEntree.length)
        + '). Retirez des mois passés' + (autres.length ? ', ou ce qui prend le plus de place : ' + autres.join(', ') : '')
        + ', puis recommencez. Rien n’a changé.' };
    }
  }

  /** Un geste sur l'entrée gardée : lue (abîmée : refusé, rien ne bouge), changée, écrite (refusée : rien ne bouge). */
  function geste(stockage, faire) {
    const { entree, erreur } = lire(stockage);
    if (erreur) return { ok: false, raison: erreur };
    let r;
    try { r = faire(entree); } catch (err) { return { ok: false, raison: err.message }; }
    const e = ecrire(stockage, r.entree);
    if (!e.ok) return e;
    const { entree: _, ...reste } = r;
    return { ok: true, ...reste };
  }

  /** Ce qu'ajouter ce fichier lu remplacerait, avant de l'ajouter, et ses cases écartées : { ok, mois, ecartees }. */
  function remplacerait(stockage, lu) {
    const { entree, erreur } = lire(stockage);
    if (erreur) return { ok: false, raison: erreur };
    try { return { ok: true, mois: remplaceraitDans(entree, lu), ecartees: ecarteesDe(lu) }; } catch (err) { return { ok: false, raison: err.message }; }
  }
  /** Ajoute un classeur lu, ou un export de l'ERP lu : { ok, remplaces, ecartees, defaire }. */
  const ajouter = (stockage, lu) => geste(stockage, e => ajouterA(e, lu));
  /** Retire un mois : { ok, defaire } — `defaire` le remet. */
  const retirer = (stockage, mois) => geste(stockage, e => retirerDe(e, mois));
  /** Remet ce qu'un geste a changé : { ok, defaire } — `defaire` refait le geste. */
  const remettre = (stockage, defaire) => geste(stockage, e => remettreDans(e, defaire));
  /** Les mois gardés : { ok, mois } ; une entrée abîmée : { ok:false, raison }. `o.aujourdhui` : voir `listerDe`. */
  function lister(stockage, o = {}) {
    const { entree, erreur } = lire(stockage);
    return erreur ? { ok: false, raison: erreur } : { ok: true, mois: listerDe(entree, o) };
  }

  /* ---- (f) dans le fichier de sauvegarde ------------------------------------------- */

  /**
   * L'entrée écrite dans le fichier de sauvegarde : un champ par ligne, et chaque mois sur une ligne à lui (ses vols et
   * ses heures, compacts) — un fichier qui reste lisible, sans une ligne par nombre. `retrait` : l'indentation de l'entrée.
   */
  function texteDeLEntree(entree, retrait = '') {
    const e = valider(entree);
    const valeur = (k, v) => (k !== 'mois' || !v.length ? JSON.stringify(v)
      : '[\n' + v.map(m => retrait + '    ' + JSON.stringify(m)).join(',\n') + '\n' + retrait + '  ]');
    return '{\n' + Object.entries(e).map(([k, v]) => retrait + '  ' + JSON.stringify(k) + ': ' + valeur(k, v)).join(',\n') + '\n' + retrait + '}';
  }

  /**
   * Le texte d'un fichier de sauvegarde (« Tout sauvegarder », sim.js), les mois appris en plus : leur entrée s'ajoute, la
   * dernière de `contenu`. Sans mois appris, le texte reste tel quel, à l'octet près.
   * @param {string} texte  le fichier, tel que sim.js l'écrit (du JSON indenté de deux espaces ; les vols, s'il y en a, à la fin)
   * @param {object|null} entree  l'entrée des mois appris
   */
  function texteDeLaSauvegarde(texte, entree) {
    if (!entree || !entree.mois || !entree.mois.length) return texte;
    const mois = JSON.stringify(CLE) + ': ' + texteDeLEntree(entree, '    ');
    const fin = '\n  }\n}', vide = '"contenu": {}\n}';
    if (texte.endsWith(vide)) return texte.slice(0, texte.length - vide.length) + '"contenu": {\n    ' + mois + fin;
    if (!texte.endsWith(fin)) throw refus('la sauvegarde ne finit pas par son contenu.');
    return texte.slice(0, texte.length - fin.length) + ',\n    ' + mois + fin;
  }

  /** Les mois appris que porte une sauvegarde complète (la restauration) : l'entrée validée, ou null si elle n'en porte pas. */
  function deLaSauvegarde(sauvegarde) {
    const contenu = sauvegarde && sauvegarde.contenu;
    if (!objet(contenu) || !Object.prototype.hasOwnProperty.call(contenu, CLE)) return null;
    return valider(contenu[CLE]);
  }

  const api = { COLONNES_VOLS, LISEZ_MOI, modele, lireClasseur, lireExport, luDesMois, volsDuMois, ecarteesDe,
    // (c) l'entrée des mois appris
    CLE, SCHEMA, VERSION, valider, vide, remplaceraitDans, ajouterA, retirerDe, remettreDans, listerDe,
    lire, ecrire, place, remplacerait, ajouter, retirer, remettre, lister,
    // (f) le fichier de sauvegarde
    texteDeLEntree, texteDeLaSauvegarde, deLaSauvegarde };
  if (enNode) module.exports = api;
  else root.OrlyMoisAppris = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
