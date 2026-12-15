/* ==========================================================================
 *  APPRENDRE UN CALAGE SUR LES MOIS APPRIS (version 1, évolution 32 d)
 *
 *  À partir de l'unité (une sauvegarde complète), des mois appris
 *  (mois-appris.js : chaque mois, ses vols et ses heures réelles), de la
 *  correspondance et des décisions (jours et cellules écartés) : chaque mois
 *  se joue avec moteur/periode.js, puis se compare (moteur/reel.js,
 *  comparer), se cale (moteur/calage-periode.js, caler) et rend sa
 *  politique (politiqueDe), avec ce qu'il faut pour la garder.
 *
 *  Des mois qui se suivent se jouent d'un seul tenant : la veille compte. Un
 *  mois qui manque (sans vols, ou sans heures) coupe la période : le mois
 *  d'après repart sans veille. On avance pas à pas, comme creerPeriode :
 *  `suivant()` joue le jour suivant et dit où il en est.
 *
 *  Le verdict, contre les seuils de docs/decisions.md (section 2), se juge
 *  hors échantillon : chaque jour, le prévu d'un modèle qui ne l'a pas
 *  appris. Il juge le total de l'unité sur trois seuils : son écart moyen
 *  par jour (5 % du réel au plus), son biais (2 % au plus), la part des jours
 *  où le réel tombe dans la bande P10–P90 (de 70 à 90 %). Le calage « tient »
 *  quand les trois tiennent (évolution 32, seconde moitié : décision du
 *  2026-12-04 ; « chaque ligne fait mieux que la constante et que le calcul
 *  seul » n'est plus un critère). Chaque groupe de rôles garde ses mesures
 *  hors échantillon et dit son état : calé, le calcul tel quel, comme les mois
 *  passés, ou non simulé.
 *
 *  Un seul chemin de calcul : la page et outils/apprendre-calage.cjs
 *  appellent ce module ; il appelle ceux de la chaîne d'aujourd'hui
 *  (outils/simuler-periode.cjs puis outils/caler-periode.cjs).
 *
 *  ⚠ Les vols, les heures et le résultat d'une unité ne vont jamais dans le
 *  dépôt.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const dep = (nom, chemin) => (enNode ? require(chemin) : root[nom]);
  const J = () => dep('OrlyJournee', './journee.js');
  const PE = () => dep('OrlyPeriode', './periode.js');
  const R = () => dep('OrlyReel', './reel.js');
  const C = () => dep('OrlyCalagePeriode', './calage-periode.js');
  const W = () => dep('OrlyWinrest', './import-flights.js');
  const CO = () => dep('OrlyCompagnies', '../compagnies.js');
  const MA = () => dep('OrlyMoisAppris', '../mois-appris.js');

  /** Les seuils du terme (docs/decisions.md, section 2) : écart moyen et biais du total de l'unité, part des jours dans la bande. */
  const SEUILS = { ecart: 0.05, biais: 0.02, bande: [0.7, 0.9] };
  /** Ce qu'un calage gardé admet (calages-gardes.js) : un nom de 80 caractères, un texte de 2000. */
  const MAX_NOM = 80, MAX_TEXTE = 2000;
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const moyenne = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
  const pct = (x, d = 1) => String(Math.round(x * 100 * 10 ** d) / 10 ** d).replace('.', ',') + ' %';
  const fr = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d + 0).replace('.', ',');
  const moisSuivant = m => { const a = +m.slice(0, 4), n = +m.slice(5, 7); return n === 12 ? (a + 1) + '-01' : a + '-' + String(n + 1).padStart(2, '0'); };
  /** « mars 2031 ». */
  const nomDuMois = m => MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);

  /* ---- les mois appris, en blocs ------------------------------------------------- */

  /** Les mois qui apprennent : ceux qui ont leurs vols et leurs heures, dans l'ordre. */
  const moisQuiApprennent = mois => (mois || []).filter(m => m && m.vols && m.heures).slice().sort((a, b) => (a.mois < b.mois ? -1 : 1));

  /** Les blocs de mois qui se suivent : [['2031-03', '2031-04'], ['2031-06']]. Un mois qui manque coupe la période. */
  function blocsDe(mois) {
    const out = [];
    for (const m of mois) {
      const b = out[out.length - 1];
      if (b && moisSuivant(b[b.length - 1]) === m) b.push(m); else out.push([m]);
    }
    return out;
  }

  /** Le nom d'une période apprise : « Calage de mars 2031 », « Calage de mars 2031 à mai 2031 (2 mois) » quand des mois manquent. */
  function nomDesMois(mois) {
    if (!mois.length) return 'Calage';
    const premier = mois[0], dernier = mois[mois.length - 1], n = blocsDe(mois).length > 1 ? ' (' + mois.length + ' mois)' : '';
    const de = /^[aeiouyéè]/i.test(nomDuMois(premier)) ? 'd’' : 'de ';
    return 'Calage ' + de + nomDuMois(premier) + (premier === dernier ? '' : ' à ' + nomDuMois(dernier)) + n;
  }

  /* ---- la signature : ce que suppose un calage ------------------------------------- */

  /**
   * Ce que suppose un calage, partie par partie, chacune avec son empreinte : les réglages de l'unité qui changent le
   * calcul (le barème et ses règles, les flux, les services du plan sans leur dessin, les équipes et la liste des
   * compagnies, les options de la période — délai de chargement, décalage, et celles qui changent l'unité — et la
   * règle d'enchaînement, jouée ou coupée), la correspondance et ses décisions, les règles d'import, les
   * mois appris. Une préférence d'affichage (couleurs, graphiques, seuils de couleur) n'y est pas ; l'effectif qu'un
   * calcul écrit dans une équipe non plus, seul compte le nombre saisi, ni la présence au contrat (comme la signature
   * d'aujourd'hui, sim.js).
   * Les réglages de l'unité ont aussi leur détail : les temps par vol (le barème), les équipes, le reste (les flux, les
   * services, les options) ; un calage gardé avant ce détail n'a que leur empreinte d'ensemble.
   * Elle signe ce qu'on lui donne, les règles d'import comprises : pour un calage, `signatureDuCalage` lui donne celles de
   * l'unité. `partDesMois` : la part des mois déjà signée (la page la garde tant que ses mois passés ne changent pas).
   * @returns {{empreinte:string, parties:{unite:string, temps:string, equipes:string, autres:string, correspondance:string, regles:string, mois:string}}}
   */
  function signatureDe({ sauvegarde, correspondance, decisions, regles, mois, options, enchainer, partDesMois }) {
    const c = (sauvegarde && sauvegarde.contenu) || {}, E = C().empreinte, o = options || {};
    const { delaiChargement, decalage, ...autres } = o;
    const at = c['ory-ateliers-v1'] && typeof c['ory-ateliers-v1'] === 'object' ? c['ory-ateliers-v1'] : {};
    const equipes = (Array.isArray(at.ateliers) ? at.ateliers : []).map(a => {
      if (!a || typeof a !== 'object') return a;
      const { personnes, personnesSaisies, lots, presenceContrat, ...x } = a;
      return { ...x, ...(x.parCompagnie ? {} : { lots }), personnes: Number.isInteger(personnesSaisies) ? personnesSaisies : personnes };
    });
    // L'encadrement : ses personnes et sa présence ; la présence au contrat ne change pas la charge (comme sim.js).
    const encadrement = at.encadrement && typeof at.encadrement === 'object'
      ? Object.fromEntries(Object.entries(at.encadrement).map(([k, x]) => [k, x && typeof x === 'object' ? { personnes: x.personnes, presence: x.presence } : x])) : undefined;
    const plan = c['orly-plan-v3'] && Array.isArray(c['orly-plan-v3'].zones)
      ? c['orly-plan-v3'].zones.map(z => (z && typeof z === 'object' ? { id: z.id, nom: z.nom, kind: z.kind, retire: !!z.retire, parent: z.parent ?? null } : z)) : null;
    // Les shifts des équipes Robot (évolution 47) comptent avec les équipes ; sans leur entrée, la signature d'avant.
    const entree = c['ory-shifts-v1'] && typeof c['ory-shifts-v1'] === 'object' ? c['ory-shifts-v1'].equipes : null;
    const shifts = entree && typeof entree === 'object' && Object.keys(entree).length ? entree : null;
    const unite = { modele: c['ory-modele-v1'] ?? null, flux: c['orly-flows-v1'] ?? null, plan,
      ateliers: { ...at, ateliers: equipes, ...(encadrement ? { encadrement } : {}), ...(shifts ? { shifts } : {}) },
      options: { delaiChargement: J().delaiDe(o), decalage: +o.decalage || 0, enchainer: enchainer !== false, ...(Object.keys(autres).length ? { autres } : {}) } };
    const { modele, ateliers, ...reste } = unite;
    const parties = {
      unite: E(JSON.stringify(unite)),
      // Le détail des réglages de l'unité (évolution 32, seconde moitié) : ce qui a changé se dit en mots.
      temps: E(JSON.stringify(modele)), equipes: E(JSON.stringify(ateliers)), autres: E(JSON.stringify(reste)),
      correspondance: E(JSON.stringify({ correspondance: correspondance ?? null, decisions: decisions ?? null })),
      regles: E(JSON.stringify(W().reglesCompletes(regles))),
      mois: partDesMois !== undefined ? partDesMois : E(JSON.stringify((mois || []).map(m => [m.mois, E(JSON.stringify(m))])))
    };
    return { empreinte: E(JSON.stringify(parties)), parties };
  }

  /**
   * Ce que suppose un calage de ces mois, pour cette unité (retouche 50b.1) : la seule fonction qui le dit. L'apprentissage
   * (`creerApprentissage`, donc outils/apprendre-calage.cjs), la page « Calage », « Période » et « Contrôles » s'en servent,
   * si bien qu'un calage qui vient d'être gardé est « à jour » partout.
   * - Les règles d'import : celles de l'unité (sa sauvegarde, `reglesDeLaSauvegarde`), sauf `o.regles`.
   * - La correspondance et les décisions : celles de la sauvegarde (« ory-calage-v1 »), sauf `o.correspondance`, `o.decisions`.
   * - Les mois : ceux qui apprennent (leurs vols et leurs heures), dans l'ordre ; `o.partDesMois`, leur part déjà signée.
   * - Les options de la période (`o.options`) et la règle d'enchaînement (`o.enchainer: false` la coupe).
   * Une sauvegarde ou des règles illisibles lèvent une erreur : rien ne se dit « à jour » sur ce qui ne se relit pas.
   * @param {object} sauvegarde une sauvegarde complète (« Tout sauvegarder »)
   * @param {Array<object>} mois les mois gardés (mois-appris.js)
   * @param {{correspondance?:object, decisions?:object, regles?:object, options?:object, enchainer?:boolean, partDesMois?:string}} [o]
   */
  function signatureDuCalage(sauvegarde, mois, o = {}) {
    const reglages = R().validerReglages(sauvegarde && sauvegarde.contenu ? sauvegarde.contenu['ory-calage-v1'] : undefined);
    const correspondance = o.correspondance !== undefined ? o.correspondance : reglages.correspondance;
    const decisions = R().validerDecisions(o.decisions !== undefined ? o.decisions : reglages.decisions);
    const regles = o.regles !== undefined ? W().reglesCompletes(o.regles) : W().reglesDeLaSauvegarde(sauvegarde);
    return signatureDe({ sauvegarde, correspondance, decisions, regles, mois: moisQuiApprennent(mois), options: o.options || {},
      enchainer: o.enchainer, ...(o.partDesMois !== undefined ? { partDesMois: o.partDesMois } : {}) });
  }

  /** Ce qui a changé, en mots (évolution 32, seconde moitié : les mots de la page « Calage »). */
  const NOMS_PARTIES = { unite: 'les réglages de l’unité', temps: 'les temps par vol', equipes: 'les équipes', autres: 'les autres réglages de l’unité',
    correspondance: 'les rôles et services', regles: 'les règles d’import', mois: 'ses mois' };
  const DETAIL = ['temps', 'equipes', 'autres'];
  /**
   * Un calage est-il à refaire ? Il l'est quand une partie de ce qu'il suppose a changé : la réponse le dit, sans rien
   * empêcher. { aRefaire, parties, noms, texte }. Les réglages de l'unité se disent par leur détail (les temps par vol, les
   * équipes, le reste) quand les deux signatures l'ont ; sinon d'un mot.
   */
  function aRefaire(avant, maintenant) {
    const a = (avant && avant.parties) || {}, b = (maintenant && maintenant.parties) || {};
    const detail = DETAIL.every(k => a[k] && b[k]);
    const parties = ['unite', ...DETAIL, 'correspondance', 'regles', 'mois']
      .filter(k => (DETAIL.includes(k) ? detail : !(k === 'unite' && detail)) && a[k] !== b[k]);
    const noms = parties.map(k => NOMS_PARTIES[k]);
    return { aRefaire: parties.length > 0, parties, noms,
      texte: parties.length ? 'à refaire : ' + noms.join(', ') + ' ont changé' : 'à jour' };
  }

  /* ---- le verdict, hors échantillon ----------------------------------------------- */

  /** Les erreurs hors échantillon d'un modèle d'une ligne du rapport, sur son découpage (le mois, sinon la semaine). */
  const erreurDe = (x, cle) => (x && x.erreurs ? (cle === 'mois' ? x.erreurs.mois : x.erreurs.semaines) : null);

  /**
   * L'état d'un groupe de rôles (une ligne de la correspondance), d'après le modèle que son effectif prévu suit : « calé »
   * (une correction du calcul), « le calcul tel quel » (le calcul seul, ou pas de calage), « comme les mois passés » (la
   * constante : la ligne ne suit pas le travail des vols), « non simulé » (hors simulation).
   */
  const ETATS = { cale: 'calé', calcul: 'le calcul tel quel', constante: 'comme les mois passés', 'non-simule': 'non simulé' };
  const etatDuModele = m => (m === 'constante' ? 'constante' : m === 'moteur' ? 'calcul' : 'cale');

  /**
   * Le verdict d'une ligne : son état, et ses mesures hors échantillon — fait-elle mieux que la constante, et que le calcul
   * seul (le moteur) ? (`tient` : les deux à la fois ; une mesure, plus un critère du calage.)
   */
  function verdictDeLaLigne(l, hors) {
    if (hors) return { nom: l.nom, etat: 'non-simule', tient: true, sansObjet: true, texte: 'non simulé : hors simulation, la constante, sans objet' };
    if (!l.cale) return { nom: l.nom, etat: 'calcul', tient: false, texte: 'le calcul tel quel : pas de calage, ' + l.raison };
    const cle = l.validation === 'semaines et mois' ? 'mois' : 'semaines', refs = l.references || {};
    const retenu = refs[l.retenu.modele] || (l.candidats || []).find(c => c.modele === l.retenu.modele);
    const e = erreurDe(retenu, cle), ec = erreurDe(refs.constante, cle), em = erreurDe(refs.moteur, cle);
    const bat = (x, y) => Number.isFinite(x) && Number.isFinite(y) && x < y;
    const constante = bat(e, ec), calcul = bat(e, em);
    const nombre = x => (Number.isFinite(x) ? fr(x) : '—');
    const dit = (ok, quoi, y) => (ok ? 'mieux que ' : 'pas mieux que ') + quoi + ' (' + nombre(e) + ' contre ' + nombre(y) + ' ETP)';
    const etat = etatDuModele(l.retenu.modele);
    return { nom: l.nom, etat, tient: constante && calcul, modele: l.retenu.modele, decoupage: cle, erreur: e,
      constante: { bat: constante, erreur: ec }, calcul: { bat: calcul, erreur: em },
      texte: ETATS[etat] + ', ' + (refs[l.retenu.modele] ? 'aucune formule retenue, « ' + l.retenu.nom + ' » : ' : '« ' + l.retenu.nom + ' » : ')
        + dit(constante, 'la constante', ec) + ', ' + dit(calcul, 'le calcul seul', em) };
  }

  /**
   * Le total de l'unité, hors échantillon : chaque jour, la somme des prévus de ses lignes, chacun d'un modèle qui ne
   * l'a pas appris. Sa bande P10–P90 : le prévu ± 1,2816 σ, σ mesuré sur les autres parts que celle du jour (le mois
   * laissé de côté, ou la semaine) — la bande d'un jour ne voit pas non plus son réel.
   */
  function verdictDuTotal(jours, decoupage) {
    if (!jours.length) return { jours: 0 };
    const mr = moyenne(jours.map(j => j.reel)), e = jours.map(j => j.prevu - j.reel);
    const partDe = j => (decoupage === 'mois' ? j.date.slice(0, 7) : C().semaineIso(j.date));
    const parPart = new Map();
    jours.forEach((j, i) => { const p = partDe(j); if (!parPart.has(p)) parPart.set(p, []); parPart.get(p).push(i); });
    let dedans = 0, avecBande = 0;
    for (const [p, ici] of parPart) {
      const autres = e.filter((x, i) => partDe(jours[i]) !== p);
      if (!autres.length) continue;
      const s = Math.sqrt(moyenne(autres.map(x => x * x)));
      for (const i of ici) { avecBande++; if (Math.abs(e[i]) <= C().Z_P10_P90 * s) dedans++; }
    }
    return { jours: jours.length, reelMoyen: mr, ecart: mr > 0 ? moyenne(e.map(Math.abs)) / mr : null, biais: mr > 0 ? moyenne(e) / mr : null,
      joursBande: avecBande, bande: avecBande ? dedans / avecBande : null };
  }

  /**
   * Le découpage du jugement : celui des lignes (moteur/calage-periode.js). Une ligne se valide par mois quand elle a
   * au moins deux mois de quatorze jours ou plus, sinon par semaine ; le total se juge par mois quand toutes les lignes
   * qui ont un prévu le sont, sinon par semaine. Sans prévision : un mois laissé de côté dès deux mois appris.
   */
  function decoupageDe(previsions, mois) {
    const d = ((previsions && previsions.lignes) || []).map(l => l.decoupage).filter(Boolean);
    if (!d.length) return mois >= 2 ? 'mois' : 'semaines';
    return d.every(x => x === 'mois') ? 'mois' : 'semaines';
  }

  /**
   * Le verdict d'un calage contre les seuils de docs/decisions.md (section 2), jugé hors échantillon : un mois laissé
   * de côté quand il y a au moins deux mois appris (et que chaque ligne s'y valide), sinon une semaine. Le total de
   * l'unité, seuil par seuil ; le calage « tient » quand les trois tiennent. Chaque ligne à part, avec son état et ses
   * mesures, qui ne jugent pas le calage. Aucune heure réelle : des parts, des écarts en ETP, des nombres de jours.
   */
  function verdictDe(rapport, previsions, { mois = 0, hors = [] } = {}) {
    const decoupage = decoupageDe(previsions, mois), h = new Set(hors);
    const lignes = (rapport.lignes || []).map(l => verdictDeLaLigne(l, h.has(l.nom)));
    const t = verdictDuTotal((previsions && previsions.unite) || [], decoupage), ok = x => x !== null && x !== undefined;
    const criteres = [
      { code: 'ecart', nom: 'écart moyen du total de l’unité, par jour', seuil: '5 % du réel au plus', valeur: t.ecart ?? null,
        tient: ok(t.ecart) && t.ecart <= SEUILS.ecart, texte: ok(t.ecart) ? pct(t.ecart) + ' du réel en moyenne' : 'pas mesuré' },
      { code: 'biais', nom: 'biais du total de l’unité', seuil: '2 % au plus', valeur: t.biais ?? null,
        tient: ok(t.biais) && Math.abs(t.biais) <= SEUILS.biais, texte: ok(t.biais) ? (t.biais > 0 ? '+' : '') + pct(t.biais) : 'pas mesuré' },
      { code: 'bande', nom: 'jours où le réel tombe dans la bande P10–P90', seuil: 'de 70 à 90 % des jours', valeur: t.bande ?? null,
        tient: ok(t.bande) && t.bande >= SEUILS.bande[0] && t.bande <= SEUILS.bande[1], texte: ok(t.bande) ? pct(t.bande, 0) + ' des ' + t.joursBande + ' jours' : 'pas mesuré' }
    ];
    const raisons = [];
    if (!t.jours) raisons.push('aucun jour où chaque ligne a son prévu hors échantillon');
    for (const c of criteres) if (t.jours && !c.tient) raisons.push(c.nom + ' : ' + c.texte + ' (' + c.seuil + ')');
    const tient = t.jours > 0 && criteres.every(c => c.tient);
    return { tient, decoupage, jours: t.jours, criteres, lignes, raisons, texte: tient ? 'tient' : 'ne tient pas : ' + raisons.join(' ; ') };
  }

  /* ---- apprendre, pas à pas ------------------------------------------------------- */

  /** Le bilan de plusieurs blocs : leurs jours de travail, dans l'ordre (ce que la comparaison lit). Un seul bloc : son bilan. */
  function bilanDesBlocs(bilans) {
    if (bilans.length === 1) return bilans[0];
    const parDate = new Map();
    for (const w of bilans.flatMap(b => b.joursTravail)) {
      const avant = parDate.get(w.date);
      // Deux blocs qui se touchent presque : un jour de travail des deux garde celui qui est complet.
      if (!avant || (!avant.complet && w.complet)) parDate.set(w.date, w);
    }
    const joursTravail = [...parDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
    return { debut: bilans[0].debut, fin: bilans[bilans.length - 1].fin, decalages: bilans[0].decalages, services: bilans[0].services, joursTravail };
  }

  /**
   * Prépare l'apprentissage, sans rien jouer : `suivant()` joue le jour suivant, `resultat()` compare, cale et juge
   * quand tout est joué.
   * @param {object} sauvegarde  la sauvegarde complète de l'unité (« Tout sauvegarder »)
   * @param {Array} mois  les mois appris (l'entrée « ory-apprentissage-v1 », `mois`) ; seuls ceux qui ont vols et heures apprennent
   * @param {{correspondance?:object, decisions?:object, regles?:object, options?:object, enchainer?:boolean, date?:string}} [o]
   *   la correspondance et les décisions (sans elles, celles de la sauvegarde) ; les règles d'import (sans elles, celles de
   *   la sauvegarde) ; les options de la période (délai de chargement, décalage) ; `enchainer: false` coupe la règle
   *   d'enchaînement (évolution 31) ; la date du calage (ISO ; maintenant par défaut).
   */
  function creerApprentissage(sauvegarde, mois, o = {}) {
    const appris = moisQuiApprennent(mois);
    if (!appris.length) throw new Error('aucun mois appris n’a ses vols et ses heures : rien à apprendre.');
    const reglages = R().validerReglages(sauvegarde && sauvegarde.contenu ? sauvegarde.contenu['ory-calage-v1'] : undefined);
    const correspondance = o.correspondance !== undefined ? o.correspondance : reglages.correspondance;
    const decisions = R().validerDecisions(o.decisions !== undefined ? o.decisions : reglages.decisions);
    if (!correspondance || !Array.isArray(correspondance.lignes) || !correspondance.lignes.length)
      throw new Error('aucune correspondance des rôles avec la simulation : donnez-la (« Rôles et services » de la page « Calage », ou --correspondance).');
    const regles = o.regles !== undefined ? W().reglesCompletes(o.regles) : W().reglesDeLaSauvegarde(sauvegarde);
    const options = o.options || {};
    // Les vols de tous les mois appris, relus aux règles d'import du moment, préparés d'un coup comme un programme.
    const vols = appris.flatMap(m => MA().volsDuMois(m, { regles }));
    const pret = CO().preparerSauvegarde(sauvegarde, vols);
    const unite = J().uniteDeLaSauvegarde(pret.sauvegarde, options);
    const blocs = blocsDe(appris.map(m => m.mois)).map(b => ({ mois: b, vols: pret.vols.filter(v => v.date && b.includes(v.date.slice(0, 7))) }));
    const vide = blocs.find(b => !b.vols.length);
    if (vide) throw new Error(nomDuMois(vide.mois[0]) + ' : aucun vol aux règles d’import du moment ; rien à jouer.');
    const oPeriode = { delaiChargement: J().delaiDe(options), decalage: options.decalage, ...(o.enchainer === false ? { enchainer: false } : {}) };
    const periodes = blocs.map(b => PE().creerPeriode(unite, b.vols, oPeriode));
    const total = periodes.reduce((n, p) => n + p.total, 0);
    const signature = signatureDuCalage(sauvegarde, appris, { correspondance, decisions, regles, options, enchainer: o.enchainer });
    let resultat = null;
    return {
      blocs: blocs.map((b, i) => ({ mois: b.mois.slice(), du: periodes[i].description.debut, au: periodes[i].description.fin, jours: periodes[i].total })),
      total,
      get fait() { return periodes.reduce((n, p) => n + p.fait, 0); },
      get fini() { return periodes.every(p => p.fini); },
      /** Joue le jour suivant ; rend où l'on en est ({ date, bloc, blocs, fait, total }), ou null quand tout est joué. */
      suivant() {
        const k = periodes.findIndex(p => !p.fini);
        if (k < 0) return null;
        const date = periodes[k].suivant();
        return { date, bloc: k + 1, blocs: periodes.length, fait: this.fait, total };
      },
      /** Quand tout est joué : la comparaison, le rapport, la politique, le verdict, la signature (calculés une fois). */
      resultat() {
        if (!this.fini) throw new Error('l’apprentissage n’est pas fini : ' + this.fait + ' jours joués sur ' + total + '.');
        if (resultat) return resultat;
        const bilans = periodes.map(p => p.resultat().bilan), bilan = bilanDesBlocs(bilans);
        const ctrl = R().controler(MA().luDesMois(appris), decisions);
        const comparaison = R().comparer(bilan, ctrl, correspondance);
        const { rapport, previsions } = C().calerEtPrevoir(comparaison);
        const hors = (correspondance.lignes || []).filter(l => l && l.hors).map(l => l.nom);
        const verdict = verdictDe(rapport, previsions, { mois: appris.length, hors });
        const periode = { debut: periodes[0].description.debut, fin: periodes[periodes.length - 1].description.fin };
        const date = o.date || new Date().toISOString();
        const politique = C().politiqueDe(rapport, { date, periode, signature: signature.empreinte, correspondance });
        resultat = { date, mois: appris.map(m => m.mois), blocs: this.blocs, periode, bilan, controle: ctrl, comparaison, rapport, previsions, verdict,
          politique, correspondance, decisions, signature };
        return resultat;
      }
    };
  }

  /** Tout l'apprentissage d'un coup (l'outil, les tests) : chaque jour joué, puis le résultat. */
  function apprendre(sauvegarde, mois, o) {
    const a = creerApprentissage(sauvegarde, mois, o);
    while (a.suivant()) { /* jour après jour */ }
    return a.resultat();
  }

  /**
   * Le calage tel qu'il se garde (calages-gardes.js) : son identifiant, son nom, sa date, ses mois appris, sa politique,
   * la correspondance utilisée, sa signature, son verdict. Aucune heure réelle. L'identifiant ne dépend ni du nom ni de
   * la date : le même apprentissage, refait, donne le même calage (calages-gardes.js ne le garde pas deux fois).
   */
  function calageDe(r, o = {}) {
    const nom = String(o.nom || nomDesMois(r.mois)).trim().slice(0, MAX_NOM).trim() || nomDesMois(r.mois);
    const corps = { nom, date: r.date, mois: r.mois.slice(), politique: r.politique,
      correspondance: r.correspondance, signature: r.signature, verdict: resumeDuVerdict(r.verdict) };
    const contenu = { mois: corps.mois, politique: { ...corps.politique, date: null }, correspondance: corps.correspondance, signature: corps.signature, verdict: corps.verdict };
    return { id: 'c' + C().empreinte(JSON.stringify(contenu)), ...corps };
  }
  /** Un texte gardé : 2000 caractères au plus (calages-gardes.js), coupé d'une ellipse au-delà. */
  const borne = t => (t.length > MAX_TEXTE ? t.slice(0, MAX_TEXTE - 1) + '…' : t);
  /** Ce que le calage garde de son verdict : ses critères, chaque ligne (son état, son écart hors échantillon en ETP), ses raisons ; aucune heure. */
  function resumeDuVerdict(v) {
    return { tient: v.tient, decoupage: v.decoupage, jours: v.jours, texte: borne(v.texte),
      criteres: v.criteres.map(c => ({ code: c.code, tient: c.tient, ...(c.valeur !== undefined ? { valeur: c.valeur } : {}), texte: borne(c.texte) })),
      lignes: v.lignes.map(l => ({ nom: l.nom, tient: l.tient, ...(l.sansObjet ? { sansObjet: true } : {}), ...(l.etat ? { etat: l.etat } : {}),
        ...(Number.isFinite(l.erreur) ? { erreur: l.erreur } : {}), texte: borne(l.texte) })) };
  }

  const api = { SEUILS, ETATS, MAX_NOM, MAX_TEXTE, blocsDe, decoupageDe, nomDesMois, moisQuiApprennent, signatureDe, signatureDuCalage, aRefaire, verdictDe, creerApprentissage, apprendre, calageDe, resumeDuVerdict };
  if (enNode) module.exports = api;
  else root.OrlyApprendre = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
