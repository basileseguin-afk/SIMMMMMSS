/* ==========================================================================
 *  CE QUE LA PAGE « PÉRIODE » LIT (version 1, évolution 39)
 *  ------------------------------------------------------------------------
 *  La page répond, dans l'ordre : combien de personnes, quel jour, où ça
 *  coince, ce que le calage change. Ce module ne calcule rien de neuf : il
 *  lit le bilan de la période (moteur/periode.js), l'effectif prévu du
 *  calage utilisé (`prevuDesJours`, moteur/calage-periode.js) et son verdict
 *  (moteur/apprendre.js, dont les seuils sont lus, pas recopiés), et les met
 *  en forme pour les quatre vues : « Vue d'ensemble », « Par service »,
 *  « Jour par jour », « Avant et après calage ».
 *  Les jours complets seuls comptent dans les moyennes, les totaux et le
 *  jour le plus chargé, comme dans les lignes de cumul d'avant ; un jour
 *  incomplet se montre, marqué.
 *  Fonctions pures : la page (periode-vue.js) et les tests les appellent.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const PE = () => (enNode ? require('./moteur/periode.js') : root.OrlyPeriode);
  const PV = () => (enNode ? require('./periode-vue.js') : root.OrlyPeriodeVue);
  const AP = () => (enNode ? require('./moteur/apprendre.js') : root.OrlyApprendre);

  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  /** Les jours de la semaine du calendrier, du lundi au dimanche. */
  const SEMAINE = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  /** Moins que ceci (des minutes, des commandes) ne compte pas : un reste de calcul en virgule flottante. */
  const EPS = 1e-9;
  /** Le nombre de « jours à regarder ». */
  const NB_A_REGARDER = 3;

  const jour = d => new Date(d + 'T12:00:00Z');
  const jourDeSemaine = d => JOURS[jour(d).getUTCDay()];
  /** 0 pour un lundi, 6 pour un dimanche. */
  const rangDansLaSemaine = d => (jour(d).getUTCDay() + 6) % 7;
  const estWeekEnd = d => rangDansLaSemaine(d) >= 5;
  const nomDuMois = m => MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
  /** Arrondi comme dans la Synthèse : des personnes entières, jamais moins de zéro. */
  const entier = x => (Number.isFinite(x) ? Math.max(0, Math.round(x)) : null);
  const moyenneDe = l => (l.length ? l.reduce((n, x) => n + x, 0) / l.length : null);
  const fini = x => typeof x === 'number' && Number.isFinite(x);

  /* ---- la phrase de la page ------------------------------------------------ */

  /** Les mois d'une période, en mots : « mars 2031 », « mars à avril 2031 », « décembre 2030 à janvier 2031 ». */
  function moisEnMots(debut, fin) {
    const a = debut.slice(0, 7), b = fin.slice(0, 7);
    if (a === b) return nomDuMois(a);
    if (a.slice(0, 4) === b.slice(0, 4)) return MOIS[+a.slice(5, 7) - 1] + ' à ' + nomDuMois(b);
    return nomDuMois(a) + ' à ' + nomDuMois(b);
  }
  /**
   * La phrase de la page (évolution 39 b) : « Mars 2031 : 31 journées de vols, du 01/03 au 31/03. » — les mots de
   * « Comment les jours sont comptés » (periode-vue.js, `motsDesJours`), en peu de mots. `d` : PE.decrire(vols).
   */
  function phraseDeLaPeriode(d) {
    const quand = d.debut === d.fin ? 'le ' + PE().dateCourte(d.debut) : 'du ' + PE().dateCourte(d.debut) + ' au ' + PE().dateCourte(d.fin);
    return majuscule(moisEnMots(d.debut, d.fin)) + ' : ' + d.jours + (d.jours > 1 ? ' journées' : ' journée') + ' de vols, ' + quand + '.';
  }

  /* ---- les jours ------------------------------------------------------------- */

  /**
   * L'état d'un jour (le calendrier, « Jour par jour ») : « incomplet », sinon le pire l'emporte — « jamais-finies » (une
   * commande jamais finie, évolution 54 c), « retards », puis « heures-sup », sinon « sans-souci » (ni heures sup ni retard).
   */
  function etatDuJour(j) {
    if (!j.complet) return 'incomplet';
    if (j.jamais > EPS) return 'jamais-finies';
    if (j.retards > EPS) return 'retards';
    if (j.heuresSup > EPS) return 'heures-sup';
    return 'sans-souci';
  }

  /**
   * Les jours de la période, prêts à lire : un par jour de travail du bilan, dans son ordre.
   * `o.prevu` : l'effectif prévu du calage utilisé sur `bilan.joursTravail` (`prevuDesJours`), ou null : aucun calage.
   * `o.vols(date)` : les vols de la journée de ce jour (départs, sans les commandes fixes), ou null hors de la période.
   * « personnes » est toujours le calcul : la mesure « Personnes » (le total des services). Avec un calage (RETOUCHE 51.1 a),
   * « cale » est le prévu calé de l'unité, arrondi comme dans la Synthèse, et sa fourchette (p10–p90) l'accompagne ; sans
   * calage, ils sont nuls.
   * `jamais` : les commandes jamais finies du jour (évolution 54 c ; 0 quand le bilan n'en a pas).
   * [{ date, complet, manque, personnes, calcul, cale, p10, p90, simule, prevu, heuresSup, retards, jamais, vols, etat, weekEnd }]
   */
  function joursDe(b, o = {}) {
    const u = o.prevu && o.prevu.unite;
    return (b.joursTravail || []).map((w, i) => {
      const t = w.total || {}, p = u && u[i] && u[i].date === w.date ? u[i] : null;
      const calcul = fini(t.personnes) ? t.personnes : null;
      const j = { date: w.date, complet: !!w.complet, manque: w.manque || [], personnes: calcul, calcul, cale: p ? entier(p.prevu) : null,
        p10: p ? entier(p.p10) : null, p90: p ? entier(p.p90) : null, simule: p ? p.simule : null, prevu: p ? p.prevu : null,
        heuresSup: t.heuresSup || 0, retards: t.commandesEnRetard || 0, jamais: t.commandesJamaisFinies || 0, vols: o.vols ? o.vols(w.date) : null, weekEnd: estWeekEnd(w.date) };
      j.etat = etatDuJour(j);
      return j;
    });
  }

  /** Le jour au plus haut d'une suite (`v(j)`), parmi les jours complets ; à égalité, le premier. null : aucun. */
  function plusHaut(jours, v) {
    let m = null;
    for (const j of jours) if (j.complet && fini(v(j)) && (!m || v(j) > v(m))) m = j;
    return m;
  }

  /** La moyenne, le plus bas et le plus haut d'une suite de nombres de personnes : { moyenne, min, max, jours }. */
  const plage = p => ({ moyenne: moyenneDe(p), min: p.length ? Math.min(...p) : null, max: p.length ? Math.max(...p) : null, jours: p.length });
  /**
   * Les quatre chiffres de la vue d'ensemble (évolution 39 c 1), sur les jours complets :
   * personnes { moyenne, min, max, jours } ; pic { date, personnes, vols } ; heuresSup { total (minutes), jours } ;
   * retards { total, jours } (`jours` : les jours qui en ont) ; jamais { total, jours } : les commandes jamais finies (évolution
   * 54 c), le quatrième chiffre les dit aussi. Tous viennent du calcul. Avec un calage (RETOUCHE 51.1 a),
   * cale { moyenne, min, max, jours } : le prévu calé arrondi, la seconde ligne du premier chiffre ; null sans calage.
   */
  function chiffres(jours) {
    const c = jours.filter(j => j.complet), p = c.map(j => j.personnes).filter(fini), k = c.map(j => j.cale).filter(fini);
    const pic = plusHaut(jours, j => j.personnes);
    return {
      personnes: plage(p), cale: k.length ? plage(k) : null,
      pic: pic ? { date: pic.date, personnes: pic.personnes, vols: pic.vols } : null,
      heuresSup: { total: c.reduce((n, j) => n + j.heuresSup, 0), jours: c.filter(j => j.heuresSup > EPS).length },
      retards: { total: c.reduce((n, j) => n + j.retards, 0), jours: c.filter(j => j.retards > EPS).length },
      jamais: { total: c.reduce((n, j) => n + (j.jamais || 0), 0), jours: c.filter(j => j.jamais > EPS).length }
    };
  }

  /**
   * « Les jours à regarder » (évolution 39 c 5) : les trois jours complets les plus tendus — des commandes jamais finies
   * d'abord (évolution 54 c), puis des retards, puis le plus d'heures sup, puis le plus chargé (à égalité, le premier).
   * `raison` : « jamais-finies », « retards », « heures-sup », « charge ».
   */
  function joursARegarder(jours, n = NB_A_REGARDER) {
    return jours.filter(j => j.complet)
      .map((j, i) => ({ j, i }))
      .sort((x, y) => (y.j.jamais || 0) - (x.j.jamais || 0) || y.j.retards - x.j.retards || y.j.heuresSup - x.j.heuresSup || (y.j.personnes || 0) - (x.j.personnes || 0) || x.i - y.i)
      .slice(0, n)
      .map(({ j }) => ({ ...j, raison: j.jamais > EPS ? 'jamais-finies' : j.retards > EPS ? 'retards' : j.heuresSup > EPS ? 'heures-sup' : 'charge' }));
  }

  /* ---- le calendrier --------------------------------------------------------- */

  /** Les mois des journées de vols de la période, dans l'ordre : ['2031-03', '2031-04']. */
  function moisDeLaPeriode(d) {
    const l = [];
    for (let m = d.debut.slice(0, 7); m <= d.fin.slice(0, 7);) {
      l.push(m);
      const y = +m.slice(0, 4), k = +m.slice(5, 7);
      m = k === 12 ? (y + 1) + '-01' : y + '-' + String(k + 1).padStart(2, '0');
    }
    return l;
  }

  /**
   * Le calendrier d'un mois (évolution 39 c 4) : ses semaines, du lundi au dimanche ; une place par date du mois (`j` : le
   * jour de travail de cette date, ou null s'il n'est pas dans la période), null avant le premier et après le dernier ; la
   * moyenne des personnes de chaque jour de la semaine sur les jours complets du mois (null : aucun).
   * { mois, nom, semaines: [[{ date, numero, j } | null × 7]], moyennes: [7] }
   */
  function calendrier(jours, mois) {
    const parDate = new Map(jours.map(j => [j.date, j]));
    const y = +mois.slice(0, 4), k = +mois.slice(5, 7), n = new Date(Date.UTC(y, k, 0)).getUTCDate();
    const places = [];
    for (let i = 1; i <= n; i++) {
      const date = mois + '-' + String(i).padStart(2, '0');
      places.push({ date, numero: i, j: parDate.get(date) || null });
    }
    const avant = rangDansLaSemaine(places[0].date), cases = Array(avant).fill(null).concat(places);
    while (cases.length % 7) cases.push(null);
    const semaines = [];
    for (let i = 0; i < cases.length; i += 7) semaines.push(cases.slice(i, i + 7));
    const moyennes = SEMAINE.map((_, r) => moyenneDe(places.filter(p => p.j && p.j.complet && fini(p.j.personnes) && rangDansLaSemaine(p.date) === r).map(p => p.j.personnes)));
    return { mois, nom: majuscule(nomDuMois(mois)), semaines, moyennes };
  }

  /* ---- « Par service » ------------------------------------------------------- */

  /**
   * Le bloc d'un choix de mois : le mois du bilan (ses totaux et ses moyennes), ou la période (`mois` null).
   * { bloc, mois, jours (ses jours de travail), complets }
   */
  function blocDe(b, mois) {
    const m = mois ? (b.mois || []).find(x => x.mois === mois) : null;
    const bloc = m || b.periode, jours = (b.joursTravail || []).filter(w => !m || w.date.startsWith(mois));
    return { bloc, mois: m ? mois : null, jours, complets: jours.filter(w => w.complet) };
  }
  /** Les mois qui se choisissent dans « Par service » : ceux du bilan qui ont des jours complets, s'il y en a plusieurs. */
  const moisAuChoix = b => {
    const l = (b.mois || []).filter(m => m.jours > 0).map(m => m.mois);
    return l.length > 1 ? l : [];
  };

  /**
   * Une rangée de « Par service » (évolution 39 d) pour la mesure `m` (periode-vue.js, MESURES) : la petite courbe (une
   * valeur par jour de travail du bloc), la moyenne et le total (une mesure en personnes : la moyenne seule, comme les
   * lignes de cumul d'avant), le jour le plus chargé (le plus haut des jours complets), les heures sup et les commandes en
   * retard du bloc ; `jamais`, s'il y en a : ses commandes jamais finies (évolution 54 c). `id` null : la rangée « Unité ».
   */
  function rangee(m, id, x) {
    const cumul = moyenne => ({ bloc: x.bloc, moyenne });
    const valeur = w => (id ? PV().valeurService(m, id, null, w) : PV().valeurUnite(m, [w]));
    const serie = x.jours.map(w => ({ date: w.date, complet: !!w.complet, v: valeur(w) }));
    const resume = moyenne => (id ? PV().valeurService(m, id, cumul(moyenne)) : PV().valeurUnite(m, x.complets, cumul(moyenne)));
    const pic = plusHaut(serie, p => p.v), t = x.bloc.total, s = id ? (t.services || {})[id] : t;
    // Un jour le plus chargé à 0 (un service sans personne, une mesure nulle partout) ne se nomme pas.
    return { id, serie, moyenne: resume(true), total: m.personnes ? null : resume(false), pic: pic && pic.v > 0 ? { date: pic.date, v: pic.v } : null,
      heuresSup: s ? s.heuresSup || 0 : null, retards: s ? s.commandesEnRetard || 0 : null, ...(s && s.commandesJamaisFinies ? { jamais: s.commandesJamaisFinies } : {}) };
  }
  /** « Par service » : la rangée « Unité », puis une par service, dans l'ordre donné. `services` : [{ id, nom }]. */
  function parService(b, m, services, mois) {
    const x = blocDe(b, mois);
    return { mois: x.mois, complets: x.complets.length, unite: rangee(m, null, x), services: services.map(s => ({ ...rangee(m, s.id, x), nom: s.nom })) };
  }

  /* ---- « Jour par jour » ----------------------------------------------------- */

  /** Les choix « Montrer » de « Jour par jour ». */
  const MONTRER = [['tous', 'Tous les jours'], ['retards', 'Avec des retards'], ['heures-sup', 'Avec des heures sup']];

  /**
   * Les rangées de « Jour par jour » (évolution 39 e) : `montrer` (« tous », « retards », « heures-sup ») et `service`
   * (null : toute l'unité). La marque compare les personnes du jour à la moyenne des jours complets telle qu'elle s'écrit
   * (en personnes entières) : « dessus », « dessous », ou rien à égalité ; un jour incomplet n'en a pas. Pour un service,
   * ses personnes, ses heures sup, ses commandes en retard et jamais finies, sans prévu calé ni fourchette (le calage prévoit
   * l'unité). « Avec des retards » garde aussi un jour qui a une commande jamais finie (évolution 54 c).
   * { moyenne, lignes: [{ date, complet, manque, vols, personnes, marque, cale, p10, p90, heuresSup, retards, jamais, etat }] }
   */
  function jourParJour(b, jours, { montrer = 'tous', service = null } = {}) {
    const par = new Map((b.joursTravail || []).map(w => [w.date, w]));
    const lignes = jours.map(j => {
      if (!service) return { ...j };
      const s = (par.get(j.date).services || {})[service] || {};
      const x = { ...j, personnes: fini(s.personnes) ? s.personnes : null, cale: null, p10: null, p90: null, heuresSup: s.heuresSup || 0, retards: s.commandesEnRetard || 0,
        jamais: s.commandesJamaisFinies || 0 };
      x.etat = etatDuJour(x);
      return x;
    });
    const moyenne = moyenneDe(lignes.filter(l => l.complet && fini(l.personnes)).map(l => l.personnes));
    const repere = moyenne === null ? null : Math.round(moyenne);
    for (const l of lignes) l.marque = !l.complet || repere === null || !fini(l.personnes) || l.personnes === repere ? null : l.personnes > repere ? 'dessus' : 'dessous';
    const garde = montrer === 'retards' ? l => l.retards > EPS || l.jamais > EPS : montrer === 'heures-sup' ? l => l.heuresSup > EPS : () => true;
    return { moyenne, lignes: lignes.filter(garde) };
  }

  /**
   * Ce que couvre le calage utilisé (RETOUCHE 51.1 a 6) : parmi les services de la page (`services` : [{ id, nom }], dans
   * l'ordre des chemins), ceux que ses groupes de rôles relient (`ids` : les services de sa correspondance).
   * { couverts, total, partiel, manquent } ; `manquent` : les noms des services qu'aucun groupe ne relie, dans le même
   * ordre (évolution 44 d) ; null sans calage.
   */
  function couverture(ids, services) {
    if (!Array.isArray(ids)) return null;
    const dans = new Set(ids), couverts = services.filter(s => dans.has(s.id)).length;
    return { couverts, total: services.length, partiel: couverts < services.length, manquent: services.filter(s => !dans.has(s.id)).map(s => s.nom || s.id) };
  }
  /** Les services qui manquent, en mots (évolution 44 d) : trois au plus, puis « et N autres » — « A, B, C et 2 autres ». */
  const PLUS = 3;
  function manquentEnMots(noms) {
    const l = noms || [];
    if (!l.length) return '';
    if (l.length <= PLUS) return l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];
    const reste = l.length - PLUS;
    return l.slice(0, PLUS).join(', ') + ' et ' + reste + (reste > 1 ? ' autres' : ' autre');
  }

  /* ---- « Avant et après calage » ----------------------------------------------- */

  /**
   * « Avant et après calage » sans calage utilisé (RETOUCHE 51.1 c) : le calcul (les personnes de l'unité, `joursDe`) et
   * le réel des mois passés (`reel` : [{ date, reel }], celui de la page « Calage »), jour par jour ; null si aucun jour de
   * la période n'a de réel (sans mois passés, ou des mois passés hors de la période).
   * [{ date, complet, personnes, reel, weekEnd }]
   */
  function calculEtReel(jours, reel) {
    const r = new Map((reel || []).filter(x => x && fini(x.reel)).map(x => [x.date, x.reel]));
    if (!jours.some(j => r.has(j.date))) return null;
    return jours.map(j => ({ date: j.date, complet: j.complet, personnes: j.personnes, reel: r.has(j.date) ? r.get(j.date) : null, weekEnd: j.weekEnd }));
  }

  /**
   * Avant et après le calage (évolution 39 f), sur les jours complets : la moyenne du simulé des groupes, aux temps par vol
   * (`unite[i].simule`), celle du prévu calé (`unite[i].prevu`), leur écart (en ETP et en part du simulé) ; par groupe du calage, les
   * mêmes moyennes ; jour par jour, le calcul, le prévu, sa fourchette et le réel des mois passés s'il y en a.
   * `reel` : [{ date, reel }] ou null. null sans prévu.
   */
  function avantApres(b, prevu, reel) {
    if (!prevu || !prevu.unite) return null;
    const w = b.joursTravail || [], ici = w.map((x, i) => (x.complet ? i : -1)).filter(i => i >= 0);
    const moy = f => moyenneDe(ici.map(f).filter(fini));
    const tel = moy(i => prevu.unite[i].simule), cale = moy(i => prevu.unite[i].prevu);
    const r = new Map((reel || []).map(x => [x.date, x.reel]));
    return {
      tel, cale, ecart: tel === null || cale === null ? null : cale - tel, part: tel ? (cale - tel) / tel : null,
      groupes: (prevu.lignes || []).map(l => {
        const t = moy(i => l.jours[i].simule), c = moy(i => l.jours[i].prevu);
        return { nom: l.nom, tel: t, cale: c, ecart: t === null || c === null ? null : c - t };
      }),
      jours: prevu.unite.map((u, i) => ({ date: u.date, complet: !!(w[i] && w[i].complet), simule: u.simule, prevu: u.prevu, p10: u.p10, p90: u.p90,
        reel: r.has(u.date) ? r.get(u.date) : null }))
    };
  }

  /**
   * Les trois critères du verdict d'un calage (évolution 39 f 2), chacun avec sa zone admise, lue dans les seuils de
   * moteur/apprendre.js : l'écart moyen par jour (de 0 au seuil), le biais (du seuil négatif au seuil), les jours dans la
   * fourchette (entre ses deux bornes). L'échelle de la barre contient la zone et la valeur.
   * [{ code, nom, valeur (null : pas mesuré), tient, zone: [a, b], echelle: [min, max] }]
   */
  function criteres(verdict) {
    const S = AP().SEUILS, k = code => ((verdict && verdict.criteres) || []).find(c => c.code === code) || null;
    const lire = c => (c && fini(c.valeur) ? c.valeur : null);
    const ecart = lire(k('ecart')), biais = lire(k('biais')), bande = lire(k('bande'));
    const haut = Math.max(2 * S.ecart, ecart === null ? 0 : ecart * 1.25), large = Math.max(2 * S.biais, biais === null ? 0 : Math.abs(biais) * 1.25);
    return [
      { code: 'ecart', nom: 'Écart moyen par jour', valeur: ecart, tient: k('ecart') ? !!k('ecart').tient : null, zone: [0, S.ecart], echelle: [0, haut] },
      { code: 'biais', nom: 'Biais', valeur: biais, tient: k('biais') ? !!k('biais').tient : null, zone: [-S.biais, S.biais], echelle: [-large, large] },
      { code: 'bande', nom: 'Jours dans la fourchette', valeur: bande, tient: k('bande') ? !!k('bande').tient : null, zone: S.bande.slice(), echelle: [0, 1] }
    ];
  }

  const api = { MOIS, JOURS, SEMAINE, MONTRER, NB_A_REGARDER, jourDeSemaine, rangDansLaSemaine, estWeekEnd, nomDuMois, moisEnMots, phraseDeLaPeriode,
    entier, etatDuJour, joursDe, plusHaut, chiffres, joursARegarder, moisDeLaPeriode, calendrier, blocDe, moisAuChoix, parService, jourParJour,
    avantApres, criteres, couverture, manquentEnMots, calculEtReel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyPeriodeLecture = api;
})(typeof window !== 'undefined' ? window : globalThis);
