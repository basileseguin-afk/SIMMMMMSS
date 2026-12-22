/* ==========================================================================
 *  LA PAGE « CALAGE » (version 1, évolution 32, seconde moitié)
 *
 *  Dans « Régler », entre « Réglages » et « Contrôles ». Deux listes, chacune
 *  dans un seul cadre : les calages gardés (celui qui est utilisé pour
 *  l'effectif prévu de « Période », ou aucun : le calcul tel quel) et les
 *  mois passés (leurs vols, leurs heures réelles). À côté, un panneau à la
 *  fois (règle 7 de la charte), jamais un panneau dans un panneau : une vue
 *  plus fine remplace son contenu, avec un retour.
 *    - « Ajouter des mois » : un classeur des mois passés, un fichier
 *      d'heures d'avant, ou un export de l'ERP pour les vols ; ce qu'il
 *      apporte, mois par mois, et ses cases écartées, avant d'écrire.
 *    - « Calculer un calage » (évolution 43 c ; avant, « Nouveau calage ») : le calcul, jour après jour (la page reste
 *      vivante, « Arrêter » l'arrête), puis son verdict, à garder ou non.
 *    - Un calage gardé : son nom, s'il est à refaire, ses seuils, ses groupes
 *      de rôles ; un groupe ouvre son détail (calage-vue.js).
 *    - « Rôles et services » : les groupes de rôles (la correspondance).
 *    - Un mois passé : ce qu'il a, ses cases écartées.
 *  Chaque geste se défait : « Annuler » dans sa notification, Ctrl Z.
 *
 *  Les modules du calcul font tout (moteur/apprendre.js, mois-appris.js,
 *  calages-gardes.js, moteur/reel.js) ; ici, la page. Les fonctions pures
 *  (les mots de la page) sont testées en Node. Le détail d'un groupe et
 *  « Rôles et services » sont dans calage-vue.js.
 *
 *  Pourquoi ce fichier dépasse 800 lignes (retouche 50b.1) : la page est un
 *  seul objet (`PageCalage`), qui garde le panneau ouvert, ses gestes à
 *  défaire (« Annuler », Ctrl Z), le clavier et l'apprentissage par
 *  tranches ; ses panneaux (ajouter des mois, un nouveau calage, un calage
 *  gardé, un mois, l'aide) lisent et changent cet état. Les couper en
 *  plusieurs fichiers ferait passer cet état de l'un à l'autre sans rien
 *  rendre plus lisible. Ce qui vit sans lui est déjà à part : les fonctions
 *  pures en tête de ce fichier (testées seules), le détail d'un groupe et
 *  « Rôles et services » (calage-vue.js).
 *
 *  ⚠ Les vols, les heures et les calages d'une unité ne vont jamais dans le
 *  dépôt.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const NODE = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const dep = (nom, chemin) => (NODE ? require(chemin) : root[nom]);
  const A = () => dep('OrlyApprendre', './moteur/apprendre.js');
  const C = () => dep('OrlyCalagePeriode', './moteur/calage-periode.js');
  const MA = () => dep('OrlyMoisAppris', './mois-appris.js');
  const R = () => dep('OrlyReel', './moteur/reel.js');

  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  // Ce que le calcul dit (une formule, une raison) s'affiche avec les mots de la page (évolution 19 a).
  const dire = s => (root.OrlyMotsMoteur ? root.OrlyMotsMoteur.dire(s) : s);
  const esc = s => String(s == null ? '' : dire(s)).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nombre = (x, d = 1) => String(Math.round(x * 10 ** d) / 10 ** d + 0).replace('.', ',');
  const pct = (x, d = 1) => nombre(x * 100, d) + ' %';
  const entier = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);
  const pluriel = (n, un, plusieurs) => entier(n) + ' ' + (n > 1 ? plusieurs : un);

  /* ---- les mots de la page (purs, testés en Node) ---------------------------------- */

  /** « mars 2031 ». */
  const nomDuMois = m => MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  /** Des mois, en mots : « janvier à mai 2027 », « novembre 2026 à février 2027 », « mars 2031 ». */
  function periodeEnMots(mois) {
    if (!mois || !mois.length) return '';
    const p = mois[0], d = mois[mois.length - 1];
    if (p === d) return nomDuMois(p);
    return (p.slice(0, 4) === d.slice(0, 4) ? MOIS[+p.slice(5, 7) - 1] : nomDuMois(p)) + ' à ' + nomDuMois(d);
  }
  /** Le nom proposé d'un calage : « Janvier à juin 2027 ». */
  const nomPropose = mois => majuscule(periodeEnMots(mois)) || 'Calage';
  /** Les jours du calendrier de ces mois : janvier à juin 2027, 181 jours. */
  const joursDesMois = mois => (mois || []).reduce((n, m) => n + new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(), 0);
  /** La colonne « Mois passés » d'un calage gardé : « janvier à mai 2027 · 151 jours ». */
  const moisApprisEnMots = mois => periodeEnMots(mois) + ' · ' + joursDesMois(mois) + ' jours';
  /** Des mois qui ne se suivent pas : leurs blocs, en mots (« janvier à mars 2027, puis mai à juin 2027 »), ou rien. */
  function blocsEnMots(mois) {
    const b = A().blocsDe(mois || []);
    return b.length > 1 ? b.map(periodeEnMots).join(', puis ') : '';
  }

  /** Les seuils du projet (docs/decisions.md, section 2), tels que la page les nomme. */
  const SEUILS = [['ecart', 'Écart moyen par jour', '5 % au plus'], ['biais', 'Biais', '2 % au plus'], ['bande', 'Fourchette', 'de 70 à 90 % des jours']];
  /** Le résultat d'un seuil : « 3,2 % », « +1,1 % », « 82 % des jours » ; « pas mesuré ». */
  function resultatDuSeuil(c) {
    if (!c || c.valeur === undefined) return '—';
    if (c.valeur === null) return 'pas mesuré';
    if (c.code === 'biais') return (c.valeur > 0 ? '+' : '') + pct(c.valeur);
    return c.code === 'bande' ? pct(c.valeur, 0) + ' des jours' : pct(c.valeur);
  }
  /** Les trois seuils d'un verdict : [{ code, nom, resultat, limite, tient }] (un verdict d'avant a aussi « lignes », qui ne juge plus). */
  const seuilsDuVerdict = v => SEUILS.map(([code, nom, limite]) => {
    const c = v && (v.criteres || []).find(x => x.code === code);
    return { code, nom, resultat: resultatDuSeuil(c), limite, tient: c ? !!c.tient : null };
  });
  /** Le calage tient-il les trois seuils du total ? (Un verdict d'avant, à quatre critères, se juge sur les trois.) */
  const tientLesSeuils = v => !!v && v.jours > 0 && seuilsDuVerdict(v).every(s => s.tient);
  /** Pourquoi un calage ne tient pas, en peu de mots : le premier seuil dépassé. */
  function raisonCourte(v) {
    if (!v || !(v.jours > 0)) return 'rien à comparer';
    const c = seuilsDuVerdict(v).find(s => !s.tient), x = c && (v.criteres || []).find(k => k.code === c.code);
    if (!c) return 'tient les seuils';
    if (c.code === 'ecart') return 'écart moyen trop grand';
    if (c.code === 'biais') return 'biais trop grand';
    if (!x || x.valeur === null || x.valeur === undefined) return 'fourchette pas mesurée';
    return x.valeur < 0.7 ? 'fourchette trop étroite' : 'fourchette trop large';
  }
  /** L'état d'un calage dans la liste : à refaire, tient les seuils, ou pourquoi il ne les tient pas. */
  function etatDuCalage(c, refaire) {
    if ((refaire && refaire.aRefaire) || !c.verdict) return { code: 'refaire', texte: 'à refaire' };
    return tientLesSeuils(c.verdict) ? { code: 'tient', texte: 'tient les seuils' } : { code: 'non', texte: raisonCourte(c.verdict) };
  }
  /** L'écart moyen par jour d'un calage, pour la liste : « 3,2 % », « — ». */
  function ecartMoyen(c) {
    const x = c.verdict && (c.verdict.criteres || []).find(k => k.code === 'ecart');
    return x && Number.isFinite(x.valeur) ? pct(x.valeur) : '—';
  }

  /** L'état d'un groupe de rôles d'un calage : celui du verdict ; un calage repris d'avant, d'après sa politique. */
  function etatDuGroupe(calage, nom) {
    const v = calage.verdict && (calage.verdict.lignes || []).find(l => l.nom === nom);
    if (v && v.etat) return v.etat;
    const g = ((calage.correspondance || {}).lignes || []).find(l => l.nom === nom), m = ((calage.politique || {}).lignes || []).find(l => l.nom === nom);
    if (g && g.hors) return 'non-simule';
    if (!m || m.modele === 'moteur' || m.nonCalee) return 'calcul';
    return m.modele === 'constante' ? 'constante' : 'cale';
  }
  /**
   * L'effectif prévu d'un groupe, en mots : « le calcul, réduit de 8 % », « le calcul tel quel », « comme les mois
   * passés », « non simulé ». `ligne` : sa ligne de la politique (le modèle retenu).
   */
  function effectifPrevu(etat, ligne) {
    if (etat === 'non-simule') return 'non simulé';
    if (etat === 'constante') return 'comme les mois passés';
    if (etat !== 'cale' || !ligne) return 'le calcul tel quel';
    if (ligne.applique) return 'le calcul, appliqué aux temps par vol';
    if (ligne.modele === 'x-a') {
      const a = ligne.parametres.a, k = Math.round(Math.abs(a - 1) * 100);
      return k ? 'le calcul, ' + (a < 1 ? 'réduit' : 'augmenté') + ' de ' + k + ' %' : 'le calcul tel quel';
    }
    return 'le calcul, corrigé (' + (C().NOMS[ligne.modele] || ligne.modele) + ')';
  }
  /** Les groupes de rôles d'un calage : [{ nom, etat, prevu, ecart }] — l'écart moyen par jour hors échantillon, en ETP. */
  function groupesDuCalage(calage) {
    const lignes = ((calage.correspondance || {}).lignes || []), pol = (calage.politique || {}).lignes || [];
    return lignes.map(g => {
      const etat = etatDuGroupe(calage, g.nom), v = calage.verdict && (calage.verdict.lignes || []).find(l => l.nom === g.nom);
      return { nom: g.nom, etat, prevu: effectifPrevu(etat, pol.find(l => l.nom === g.nom)), ecart: v && Number.isFinite(v.erreur) ? nombre(v.erreur, 2) + ' ETP' : '—' };
    });
  }

  /** Un rôle du relevé, en mots : « Secteur froid · Préparateur ». */
  const roleEnMots = r => String(r).replace(' / ', ' · ');
  /** Un jour, en mots : « 3 mars 2031 ». */
  const jourEnMots = d => +d.slice(8, 10) + (d.slice(8, 10) === '01' ? 'er' : '') + ' ' + MOIS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
  /** Les vols d'un mois gardé, comptés : « 1 234 vols », « 2 345 livraisons ». */
  const volsEnMots = v => (!v ? '—' : v.vols !== undefined ? pluriel(v.vols, 'vol', 'vols') : pluriel(v.livraisons, 'livraison', 'livraisons'));
  /** Les heures d'un mois gardé : « 9 rôles · 31 jours ». */
  const heuresEnMots = h => (!h ? '—' : pluriel(h.roles, 'rôle', 'rôles') + ' · ' + pluriel(h.jours, 'jour', 'jours'));
  /** L'état d'un mois passé (une rangée de `MA.listerDe`) : « complet », « 2 cases écartées », « vols sans heures »… */
  /**
   * Le refus d'un nom de calage (charte, règle 21 : il dit quoi faire ; retouche 50b.1), ou null s'il convient : vide,
   * « écrivez-en un » ; trop long, « écrivez-en un plus court ».
   */
  function refusDuNom(nom, max) {
    const n = String(nom == null ? '' : nom).trim();
    if (!n) return 'Un nom de 1 à ' + max + ' caractères est attendu : écrivez-en un.';
    return n.length > max ? 'Un nom de 1 à ' + max + ' caractères est attendu : écrivez-en un plus court.' : null;
  }
  function etatDuMois(m) {
    return partiesDeLEtatDuMois(m).map(p => p.texte).join(' · ');
  }
  /** La date du jour, à l'heure du navigateur : « 2031-06-16 ». */
  const jourDuJour = () => { const d = new Date(), deux = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); };
  /** Un jour du mois, en mots : « 1er », « 12 ». */
  const quantieme = d => { const n = +d.slice(8, 10); return n === 1 ? '1er' : String(n); };
  /**
   * Des jours d'un même mois (des dates, dans l'ordre), en mots (évolution 54 b) : « le 12 », « les 12 et 20 », « les 3,
   * 12 et 20 » ; trois jours et plus qui se suivent font une plage : « du 1er au 3 et le 20 ».
   */
  function joursEnMots(dates) {
    const n = dates.map(d => +d.slice(8, 10)), plages = [];
    for (let i = 0; i < n.length; i++) {
      const p = plages[plages.length - 1];
      if (p && n[i] === p[1] + 1) p[1] = n[i]; else plages.push([n[i], n[i]]);
    }
    // Une plage de deux jours se dit jour par jour.
    const morceaux = plages.flatMap(([a, b]) => (b - a >= 2 ? [[a, b]] : b > a ? [[a, a], [b, b]] : [[a, a]]));
    const jour = x => quantieme(dates[n.indexOf(x)]);
    const avecPlage = morceaux.some(([a, b]) => b > a);
    const mots = morceaux.map(([a, b]) => (b > a ? 'du ' + jour(a) + ' au ' + jour(b) : (avecPlage ? 'le ' : '') + jour(a)));
    const liste = mots.length > 1 ? mots.slice(0, -1).join(', ') + ' et ' + mots[mots.length - 1] : mots[0] || '';
    return avecPlage ? liste : (mots.length > 1 ? 'les ' : 'le ') + liste;
  }
  /**
   * L'état d'un mois, partie par partie, chacune avec son état (charte, règle 16 ; retouche 50b.1) : « complet » (ok),
   * « N cases écartées » (refaire, la couleur de « à refaire »), « vols sans heures » ou « heures sans vols » (info).
   * Évolution 54 (b) : « N jours sans vols », « N jours sans heures » (refaire, comme les cases écartées).
   * @returns {{texte:string, etat:'ok'|'refaire'|'info'}[]}
   */
  function partiesDeLEtatDuMois(m) {
    const t = [];
    if (!m.vols) t.push({ texte: 'heures sans vols', etat: 'info' }); else if (!m.heures) t.push({ texte: 'vols sans heures', etat: 'info' });
    if ((m.joursSansVols || []).length) t.push({ texte: pluriel(m.joursSansVols.length, 'jour sans vols', 'jours sans vols'), etat: 'refaire' });
    if ((m.joursSansHeures || []).length) t.push({ texte: pluriel(m.joursSansHeures.length, 'jour sans heures', 'jours sans heures'), etat: 'refaire' });
    if (m.ecartees) t.push({ texte: m.ecartees + (m.ecartees > 1 ? ' cases écartées' : ' case écartée'), etat: 'refaire' });
    return t.length ? t : [{ texte: 'complet', etat: 'ok' }];
  }
  /**
   * Ce qu'un fichier lu apporte, mois par mois, à côté des mois gardés : [{ mois, vols, heures, fait }] — « nouveau »,
   * « remplace ses heures », « remplace ses vols », « remplace ses vols et ses heures », « complète ce mois ».
   */
  function apportsDuFichier(lu, entree) {
    const avant = new Map(((entree && entree.mois) || []).map(m => [m.mois, m]));
    return (lu.mois || []).map(m => {
      const a = avant.get(m.mois), remplace = a ? [m.vols && a.vols && 'ses vols', m.heures && a.heures && 'ses heures'].filter(Boolean) : [];
      const vols = m.vols ? (m.vols.source === 'programme' ? { vols: m.vols.vols.length } : { livraisons: m.vols.livraisons.length }) : null;
      const heures = m.heures ? { roles: m.heures.roles.length, jours: new Set(m.heures.lignes.map(l => l[0])).size } : null;
      return { mois: m.mois, vols: volsEnMots(vols), heures: heuresEnMots(heures),
        fait: !a ? 'nouveau' : remplace.length ? 'remplace ' + remplace.join(' et ') : 'complète ce mois' };
    });
  }
  /** Un fichier choisi est-il un export de l'ERP (l'onglet « Flights », ou une feuille seule qui a « flight_no ») ? */
  function estUnExport(feuilles) {
    const cle = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
    if ((feuilles || []).some(f => cle(f.nom) === 'flights')) return true;
    return (feuilles || []).length === 1 && ((feuilles[0].lignes || [])[0] || []).some(c => cle(c).replace(/\s+/g, '_') === 'flight_no');
  }
  /** Les rôles du relevé d'heures : ceux des mois gardés, chacun une fois, dans l'ordre. */
  const rolesDuReleve = entree => [...new Set(((entree && entree.mois) || []).flatMap(m => (m.heures ? m.heures.roles : [])))].sort();
  /** Ce qu'un groupe de rôles couvre, en mots, et les services qu'il simule. */
  function couvreEnMots(g, nomService) {
    if (g.hors) return 'non simulé';
    if (g.chauffeurs) return g.chauffeurs === 'camion' ? 'les chauffeurs camion' : 'les chauffeurs VL';
    if (g.encadrement !== undefined) return 'l’encadrement de ' + nomService(g.encadrement);
    return (g.services || []).map(nomService).join(', ') || 'aucun service';
  }


  /* ---- ce que « Période » et la Synthèse lisent du calage utilisé (évolution 32, seconde moitié, partie e) ---- */

  /**
   * L'effectif prévu de jours de travail par un calage gardé : sa politique et ses rôles et services
   * (moteur/calage-periode.js, `prevuDesJours`) ; null sans calage, sans politique ou sans jour.
   * @param {object|null} calage  le calage utilisé (calages-gardes.js)
   * @param {Array} jours  des jours de travail d'un bilan (ou la journée affichée, `jourDeLaJournee`)
   */
  function prevuDuCalage(calage, jours) {
    if (!calage || !calage.politique || !jours || !jours.length) return null;
    return C().prevuDesJours(calage.politique, calage.correspondance, jours, R().simuleDe);
  }
  /**
   * Le réel de l'unité, jour par jour, pour la courbe de « Période » : les jours de la période simulée qui ont des heures
   * dans les mois passés, comparés avec les rôles et services et les décisions du moment (moteur/reel.js, `comparer`),
   * comme le réel importé d'avant. [{ date, reel, simule, ecart }], ou null : pas de bilan, pas de groupe, pas d'heures.
   * @param {object|null} bilan  le bilan de la période simulée
   * @param {object|null} entree  les mois passés (mois-appris.js)
   * @param {{correspondance:object, decisions:object}} reglages  « ory-calage-v1 », relu
   * @param {string[]} [services]  les services de l'unité
   */
  function reelDesMois(bilan, entree, reglages, services) {
    const jours = (bilan && bilan.joursTravail) || [];
    if (!jours.length || !entree || !reglages || !reglages.correspondance || !(reglages.correspondance.lignes || []).length) return null;
    const debut = jours[0].date.slice(0, 7), fin = jours[jours.length - 1].date.slice(0, 7);
    const mois = entree.mois.filter(m => m.heures && m.mois >= debut && m.mois <= fin);
    if (!mois.length) return null;
    try {
      const ctrl = R().controler(MA().luDesMois(mois), reglages.decisions);
      const x = R().comparer(bilan, ctrl, reglages.correspondance, services ? { services } : {}).unite.jours;
      return x.length ? x : null;
    } catch (e) { return null; }
  }

  /**
   * Les points de « Contrôles » (évolution 32, seconde moitié), chacun avec le panneau de la page « Calage » qui le règle
   * (`lieu`, que `allerA` ouvre) :
   *   — à corriger : le calage utilisé est à refaire, avec ce qui a changé ;
   *   — à corriger : un mois passé a des jours sans vols ou sans heures (évolution 54 b), un point par mois, avec ses dates ;
   *   — information : un mois passé a des cases écartées (combien, pourquoi) ;
   *   — information : des rôles du relevé ne sont dans aucun groupe ; un mois a ses vols sans ses heures, ou l'inverse.
   * Un mois incomplet ouvre « Ajouter des mois », où il se complète.
   * @param {{utilise?:object|null, refaire?:object|null, mois?:Array, ecartees?:Array, libres?:string[]}} o  le calage
   *   utilisé et ce que `refaire` en dit ; les mois passés (`MA.listerDe`) et leurs cases écartées (`MA.ecarteesDe`) ; les
   *   rôles du relevé dans aucun groupe.
   * @returns {Array<{niveau:string, cle:string, titre:string, detail:string, page:string, lieu:string}>}
   */
  function pointsDeControle(o = {}) {
    const out = [], ici = 'rg-calage';
    const r = o.refaire;
    if (o.utilise && r && r.aRefaire)
      out.push({ niveau: 'corriger', cle: 'calage-a-refaire', page: ici, lieu: 'calage:' + o.utilise.id,
        titre: 'Le calage utilisé, « ' + o.utilise.nom + ' », est à refaire',
        detail: majuscule(r.noms.join(', ')) + (r.parties.length ? ' ont changé' : '') + '.' });
    for (const m of o.mois || []) {
      const sv = m.joursSansVols || [], sh = m.joursSansHeures || [];
      if (!sv.length && !sh.length) continue;
      // Le titre nomme les dates ; `enComptes`, les mêmes jours comptés, quand les dates ne tiennent pas dans un constat.
      const nom = majuscule(nomDuMois(m.mois));
      out.push({ niveau: 'corriger', cle: 'mois-jours:' + m.mois, page: ici, lieu: 'mois:' + m.mois,
        titre: nom + ' : ' + [sv.length ? 'sans vols ' + joursEnMots(sv) : '', sh.length ? 'sans heures ' + joursEnMots(sh) : ''].filter(Boolean).join(', '),
        enComptes: nom + ' : ' + [sv.length ? pluriel(sv.length, 'jour sans vols', 'jours sans vols') : '', sh.length ? pluriel(sh.length, 'jour sans heures', 'jours sans heures') : ''].filter(Boolean).join(', '),
        detail: 'Ajoutez-les au classeur, puis réimportez-le.' });
    }
    for (const m of o.mois || []) {
      if (!m.ecartees) continue;
      // Pourquoi, raison par raison, dans l'ordre où elles viennent : « heures supp titulaires plus grandes… (2) ».
      const parRaison = new Map();
      for (const e of o.ecartees || []) if (e.mois === m.mois) parRaison.set(e.raison, (parRaison.get(e.raison) || 0) + 1);
      const raisons = [...parRaison].map(([x, n]) => x + (n > 1 ? ' (' + n + ')' : ''));
      out.push({ niveau: 'information', cle: 'mois-ecartees:' + m.mois, page: ici, lieu: 'mois:' + m.mois,
        titre: majuscule(nomDuMois(m.mois)) + ' : ' + pluriel(m.ecartees, 'case écartée', 'cases écartées') + ' du relevé d’heures',
        detail: (raisons.length ? majuscule(raisons.join(' ; ')) + '. ' : '') + 'Corrigez le classeur et réimportez-le pour les garder.' });
    }
    const libres = o.libres || [];
    if (libres.length)
      out.push({ niveau: 'information', cle: 'roles-libres', page: ici, lieu: 'roles',
        titre: libres.length > 1 ? libres.length + ' rôles du relevé ne sont dans aucun groupe de rôles' : 'Un rôle du relevé n’est dans aucun groupe de rôles',
        detail: libres.slice(0, 3).map(roleEnMots).join(', ') + (libres.length > 3 ? '…' : '') + (libres.length > 1 ? ' : leurs' : ' : ses') + ' heures n’entrent dans aucun calage.' });
    for (const m of o.mois || []) {
      if (m.vols && m.heures) continue;
      out.push({ niveau: 'information', cle: 'mois-incomplet:' + m.mois, page: ici, lieu: 'ajouter',
        titre: majuscule(nomDuMois(m.mois)) + (m.vols ? ' a ses vols, pas ses heures réelles' : ' a ses heures réelles, pas ses vols'),
        detail: 'Il n’entre pas dans le calcul : ajoutez ' + (m.vols ? 'ses heures' : 'ses vols') + ' avec « Ajouter des mois ».' });
    }
    return out;
  }

  /** Les heures d'un ETP que la page propose quand rien n'est réglé (évolution 15 d) : 7,5 h titulaire, 7 h intérim. */
  const BASE_PROPOSEE = Object.freeze({ titulaires: 7.5, interim: 7 });
  /**
   * Les réglages du calage lus de « ory-calage-v1 » (l'entrée lue, ou null) : la correspondance, les décisions, les facteurs
   * appliqués. Rien de réglé : la base proposée, qui ne s'écrit pas d'elle-même. Une entrée qui ne se lit pas : rien de réglé.
   */
  function reglagesDe(brut) {
    try {
      const r = R().validerReglages(brut);
      if (brut === null) r.correspondance.bases.defaut = { ...BASE_PROPOSEE };
      return r;
    } catch (e) { return R().validerReglages(null); }
  }

  const api = { MOIS, SEUILS, BASE_PROPOSEE, reglagesDe, pointsDeControle, nomDuMois, periodeEnMots, nomPropose, joursDesMois, moisApprisEnMots, blocsEnMots, resultatDuSeuil, seuilsDuVerdict,
    tientLesSeuils, raisonCourte, etatDuCalage, ecartMoyen, etatDuGroupe, effectifPrevu, groupesDuCalage, roleEnMots, jourEnMots, volsEnMots,
    heuresEnMots, etatDuMois, partiesDeLEtatDuMois, joursEnMots, refusDuNom, apportsDuFichier, estUnExport, rolesDuReleve, couvreEnMots, prevuDuCalage, reelDesMois };
  if (NODE) { module.exports = api; return; }

  /* ==========================================================================
   *  LA PAGE, DANS LE NAVIGATEUR
   * ==========================================================================*/

  const d = root.document;
  const CG = () => root.OrlyCalagesGardes, T = () => root.OrlyTableur;
  const CLE_REGLAGES = 'ory-calage-v1';
  const MAX_FICHIER = 50 * 1024 * 1024;
  /** Un pas de l'apprentissage : des jours joués pendant ce temps au plus, puis la page reprend la main. */
  const TRANCHE_MS = 30;
  /** Les gestes gardés pour « Annuler » et Ctrl Z. */
  const PAS_GARDES = 30;
  const plein = (texte, attrs) => `<button type="button" class="btn btn-sm btn-play" data-ca-plein ${attrs}>${texte}</button>`;
  const simple = (texte, attrs) => `<button type="button" class="btn btn-sm" ${attrs}>${texte}</button>`;
  const ETATS_CLASSE = { tient: 'ok', non: 'non', refaire: 'refaire' };

  /**
   * La page. L'adaptateur (sim.js) :
   *   stockage                     — le stockage du navigateur ;
   *   sauvegarde()                 — la sauvegarde de l'unité, sans les vols ni les mois appris (ce que le calage suppose) ;
   *   options()                    — les options de la période (délai de chargement, décalage) ;
   *   services()                   — [{ id, nom }] ;
   *   verrou()                     — la lecture seule ;
   *   notifier(texte, o)           — une notification ; marquer() — un geste vient d'entrer dans l'historique « calage » ;
   *   changement()                 — un calage, un mois, un groupe a changé : « Période », la Synthèse, « Contrôles » suivent ;
   *   unGeste(fn)                  — un geste qui touche plusieurs historiques (« Appliquer au barème ») ;
   *   appliquerTravail(services, k), annulerTravail(avant), verifierTravail(services, k) — le barème (calage-vue.js) ;
   *   ateliers()                   — les équipes (pour lire un planning) ;
   *   journee()                    — la journée affichée en jour de travail (moteur/calage-periode.js, `jourDeLaJournee`), ou null.
   */
  class PageCalage {
    constructor(a) {
      this.a = a;
      this.panneau = null;        // { genre: 'ajouter'|'nouveau'|'calage'|'mois'|'roles'|'aide', … }
      this.calcul = null;         // l'apprentissage en cours : { genre, app, mois, remplace?, id? }
      this.verdict = null;        // le calage appris, pas encore gardé : { r, nom, utiliser, remplace? }
      this.resultats = new Map(); // id d'un calage → { cle, r } : l'apprentissage refait pour le détail de ses groupes
      this.histoire = { version: 0, faits: [], refaits: [] };
      this.jetonMois = 0;         // l'état des mois passés : il change à chaque geste qui les change
      this.jetonsDonnes = 0;
      this.cacheMois = { brut: null, entree: null, erreur: null, signatures: new Map() };
      // Le détail d'un groupe d'un calage gardé, et « Rôles et services » : calage-vue.js.
      this.groupe = new root.OrlyCalageVue.DetailGroupe(this);
      this.roles = new root.OrlyCalageVue.RolesEtServices(this);
      this.lier();
    }

    hote() { return d.getElementById('rg-calage'); }
    st() { return this.a.stockage; }
    verrouille() { return !!(this.a.verrou && this.a.verrou()); }

    /* ---- ce que la page lit ---------------------------------------------------------- */

    /** Les calages gardés : l'entrée, ou l'erreur d'une entrée abîmée. */
    calages() { return CG().lire(this.st()); }
    /**
     * Les mois passés : l'entrée relue une fois tant que le stockage ne change pas (elle peut peser des Mo). Évolution 54
     * (b) : leur liste sait la date du jour (un mois en cours ne compte que ses jours déjà remplis) ; elle se refait quand
     * la date change.
     */
    mois() {
      let brut = null;
      try { brut = this.st().getItem(MA().CLE); } catch (e) { brut = null; }
      const c = this.cacheMois, aujourdhui = jourDuJour();
      if (brut !== c.brut || (!c.entree && !c.erreur)) {
        const l = MA().lire(this.st());
        Object.assign(c, { brut, entree: l.entree, erreur: l.erreur, signatures: new Map(), liste: [], aujourdhui: null });
      }
      if (c.entree && c.aujourdhui !== aujourdhui) Object.assign(c, { aujourdhui, liste: MA().listerDe(c.entree, { aujourdhui }) });
      return c;
    }
    /** Les réglages du calage (« ory-calage-v1 ») : la correspondance, les décisions, les facteurs appliqués. Rien de réglé : la base proposée. */
    reglages() {
      let brut = null;
      try { brut = JSON.parse(this.st().getItem(CLE_REGLAGES) || 'null'); } catch (e) { brut = null; }
      return reglagesDe(brut);
    }
    services() { return (this.a.services && this.a.services()) || []; }
    nomService(id) { return (this.services().find(s => s.id === id) || {}).nom || id; }
    /** Les mois gardés de ces mois-là (tous, sans liste). */
    moisDe(liste) {
      const e = this.mois().entree, set = liste ? new Set(liste) : null;
      return e ? e.mois.filter(m => !set || set.has(m.mois)) : [];
    }

    /**
     * Ce que suppose maintenant un calage de ces mois (moteur/apprendre.js, `signatureDuCalage`, celle de l'apprentissage) :
     * les réglages de l'unité et ses règles d'import, la correspondance et les décisions d'aujourd'hui, les mois gardés. La
     * part des mois (des Mo à résumer) se garde tant que les mois passés ne changent pas.
     */
    signatureDe(listeMois) {
      const sauvegarde = this.a.sauvegarde(), r = this.reglages(), options = this.a.options ? this.a.options() : {};
      const o = { correspondance: r.correspondance, decisions: r.decisions, options }, c = this.mois(), cle = (listeMois || []).join(',');
      if (!c.signatures.has(cle)) c.signatures.set(cle, A().signatureDuCalage(sauvegarde, this.moisDe(listeMois), o).parties.mois);
      return A().signatureDuCalage(sauvegarde, [], { ...o, partDesMois: c.signatures.get(cle) });
    }
    /** Un calage gardé est-il à refaire ? ({ aRefaire, parties, noms, texte }) */
    refaire(c) {
      if (!c.signature.parties) return { aRefaire: true, parties: [], noms: ['ce qu’il suppose n’est pas connu'], texte: 'à refaire : repris d’avant' };
      // Ce qu'il suppose ne se relit pas (une entrée abîmée) : on ne peut pas dire qu'il est à jour.
      try { return A().aRefaire(c.signature, this.signatureDe(c.mois)); } catch (e) { return { aRefaire: true, parties: [], noms: ['ce qu’il suppose ne se relit pas'], texte: 'à refaire' }; }
    }

    /* ---- ce que « Période » et la Synthèse lisent (partie e) ---------------------------- */

    /** Le calage utilisé, ou null (aucun, ou une entrée abîmée). */
    utilise() {
      const { entree } = this.calages();
      return entree && entree.utilise ? entree.calages.find(c => c.id === entree.utilise) || null : null;
    }
    /** Les points de « Contrôles » (`pointsDeControle`) : le calage utilisé à refaire ; les mois et les rôles à regarder. */
    points() {
      try {
        const c = this.utilise(), m = this.mois(), r = this.reglages();
        const dans = new Set(r.correspondance.lignes.flatMap(l => l.roles));
        return pointsDeControle({ utilise: c, refaire: c ? this.refaire(c) : null, mois: m.liste || [],
          ecartees: m.entree ? MA().ecarteesDe(m.entree) : [], libres: rolesDuReleve(m.entree).filter(x => !dans.has(x)) });
      } catch (e) { return []; }
    }
    /**
     * La ligne de « Période » : { nom, aRefaire, id, date, verdict, services } du calage utilisé ; null : aucun calage, le
     * calcul tel quel. Évolution 39 : son identifiant et sa date disent à « Période » quand relire son prévu. RETOUCHE 51.1 :
     * `verdict`, son état dans la liste des calages (`etatDuCalage` : « tient », « non », « refaire ») ; `services`, les
     * services que ses groupes de rôles relient (sa correspondance).
     */
    ligneDuCalage() {
      const c = this.utilise(); if (!c) return null;
      const r = this.refaire(c), services = ((c.correspondance || {}).lignes || []).flatMap(l => l.services || []);
      return { nom: c.nom, aRefaire: r.aRefaire, id: c.id, date: c.date, verdict: etatDuCalage(c, r).code, services };
    }
    /**
     * « Période », vue « Avant et après calage » (évolution 39 f) : le calage utilisé, son verdict (ses trois critères), ses
     * groupes en mots (`groupesDuCalage`), et s'il est à refaire, pourquoi ; null : aucun calage utilisé.
     */
    detailDuCalage() {
      const c = this.utilise(); if (!c) return null;
      const r = this.refaire(c);
      return { id: c.id, nom: c.nom, aRefaire: r.aRefaire, refaire: r.texte, verdict: c.verdict || null, groupes: groupesDuCalage(c) };
    }
    /** L'effectif prévu de ces jours de travail par le calage utilisé (sa politique, ses rôles et services), ou null. */
    prevuDesJours(jours) { return prevuDuCalage(this.utilise(), jours); }
    /** Le prévu de la journée affichée (la Synthèse) : null sans calage utilisé, sans journée calculée ou sans groupe. */
    prevuDuJour() {
      if (!this.utilise() || !this.a.journee) return null;
      const j = this.a.journee(), x = j ? this.prevuDesJours([j]) : null;
      return x && x.lignes.length ? x : null;
    }
    /** Le réel de l'unité des jours simulés qui ont des heures dans les mois passés : le même tant que rien ne change. */
    reelDeLUnite(bilan) {
      let brut = null;
      try { brut = this.st().getItem(CLE_REGLAGES); } catch (e) { brut = null; }
      const c = this.mois(), k = this.cacheReel;
      if (k && k.bilan === bilan && k.brut === c.brut && k.reglages === brut) return k.x;
      const x = c.entree ? reelDesMois(bilan, c.entree, this.reglages(), this.services().map(s => s.id)) : null;
      this.cacheReel = { bilan, brut: c.brut, reglages: brut, x };
      return x;
    }

    /* ---- l'historique : « Annuler » et Ctrl Z ----------------------------------------- */

    /** Ce que gardent les entrées du calage, à un instant : les calages et les réglages (petits), et l'état des mois passés. */
    instantane() {
      const lire = k => { try { return this.st().getItem(k); } catch (e) { return null; } };
      return { calages: lire(CG().CLE), reglages: lire(CLE_REGLAGES), mois: this.jetonMois };
    }
    jeton(x) { return [x.calages, x.reglages, x.mois].join('\u0001'); }
    etat() { return this.jeton(this.instantane()); }
    /**
     * Un geste : `faire()` écrit (et rend { ok, raison?, defaireMois? }) ; fait, il entre dans l'historique, la
     * notification le dit avec « Annuler ». Refusé : rien ne change, la raison se dit.
     */
    geste(texte, faire, o = {}) {
      if (this.verrouille()) return false;
      const avant = this.instantane();
      let r;
      try { r = faire(); } catch (e) { r = { ok: false, raison: e.message }; }
      if (!r || !r.ok) { if (r && r.raison) this.a.notifier('Refusé : ' + r.raison); this.rendre(); return false; }
      if (r.defaireMois) this.jetonMois = ++this.jetonsDonnes;
      const h = this.histoire;
      h.faits.push({ avant, apres: this.instantane(), defaireMois: r.defaireMois || null });
      if (h.faits.length > PAS_GARDES) h.faits.shift();
      h.refaits.length = 0; h.version++;
      if (this.a.marquer) this.a.marquer();
      if (texte) this.a.notifier(texte, o);
      this.apres();
      return true;
    }
    /** Défait (ou refait) le dernier geste : les entrées reviennent à leur état d'avant (d'après). */
    jouer(refaire) {
      const h = this.histoire, de = refaire ? h.refaits : h.faits, vers = refaire ? h.faits : h.refaits;
      const pas = de.pop(); if (!pas) return;
      const cible = refaire ? pas.apres : pas.avant;
      const poser = (k, v) => { try { if (v === null) this.st().removeItem(k); else this.st().setItem(k, v); } catch (e) { /* stockage indisponible */ } };
      poser(CG().CLE, cible.calages); poser(CLE_REGLAGES, cible.reglages);
      if (pas.defaireMois) {
        const m = MA().remettre(this.st(), pas.defaireMois);
        if (m.ok) pas.defaireMois = m.defaire; else this.a.notifier('Refusé : ' + m.raison);
      }
      this.jetonMois = cible.mois;
      vers.push(pas); h.version++;
      this.apres();
    }
    /** Après un geste : la page se redessine, les pages qui lisent le calage suivent. */
    apres() {
      if (this.panneau && this.panneau.genre === 'calage' && !this.calages().entree.calages.some(c => c.id === this.panneau.id)) this.panneau = null;
      this.rendre();
      if (this.a.changement) this.a.changement();
    }

    /* ---- les gestes sur les calages gardés -------------------------------------------- */

    /** Un geste sur l'entrée des calages gardés : `f(entree)` rend l'entrée nouvelle. */
    changerCalages(texte, f, o) {
      return this.geste(texte, () => {
        const { entree, erreur } = this.calages();
        if (erreur) return { ok: false, raison: erreur };
        return CG().ecrire(this.st(), f(entree));
      }, o);
    }
    utiliser(id) {
      const e = this.calages().entree; if (!e) return;
      const c = id ? e.calages.find(x => x.id === id) : null;
      if ((e.utilise || null) === (id || null)) return;
      this.changerCalages(c ? '« ' + c.nom + ' » est utilisé pour l’effectif prévu de « Période ».' : 'Aucun calage : l’effectif prévu est le calcul tel quel.',
        x => CG().utiliserDans(x, id || null).entree);
    }
    supprimer(id) {
      const c = (this.calages().entree || { calages: [] }).calages.find(x => x.id === id); if (!c) return;
      if (this.panneau && this.panneau.genre === 'calage' && this.panneau.id === id) this.panneau = null;
      this.changerCalages('Calage « ' + c.nom + ' » supprimé.', x => CG().supprimerDans(x, id).entree);
    }
    renommer(id, champ) {
      const nom = String(champ.value || '').trim(), c = (this.calages().entree || { calages: [] }).calages.find(x => x.id === id);
      if (!c) return;
      const refus = refusDuNom(nom, CG().MAX_NOM);
      if (refus) { this.panneau.refus = refus; return this.rendre(); }
      this.panneau.refus = null;
      if (nom === c.nom) return this.rendre();
      this.changerCalages('Calage renommé « ' + nom + ' ».', x => CG().renommerDans(x, id, nom).entree);
    }

    /* ---- les gestes sur les mois passés --------------------------------------------------- */

    retirerMois(mois) {
      if (this.panneau && this.panneau.genre === 'mois' && this.panneau.mois === mois) this.panneau = null;
      this.geste(majuscule(nomDuMois(mois)) + ' retiré des mois passés.', () => {
        const r = MA().retirer(this.st(), mois);
        return r.ok ? { ok: true, defaireMois: r.defaire } : r;
      });
    }
    /** « Ajouter des mois » : le fichier choisi est lu, et ce qu'il apporte se montre ; rien n'est écrit. */
    async lireFichier(fichier) {
      const p = this.panneau; if (!p || p.genre !== 'ajouter' || !fichier) return;
      p.lecture = true; p.erreur = null; p.lu = null; p.export = false; p.fichier = fichier.name; this.rendre();
      try {
        const feuilles = await T().lireFichier(fichier, MAX_FICHIER), o = { fichier: fichier.name, importeLe: new Date().toISOString() };
        const sauvegarde = this.a.sauvegarde();
        // Un export de vols n'est pas un classeur : la légende de ce qu'il apporte le dit (évolution 46 e).
        p.export = estUnExport(feuilles);
        p.lu = p.export ? MA().lireExport(feuilles, { ...o, regles: root.OrlyWinrest.reglesDeLaSauvegarde(sauvegarde) }) : MA().lireClasseur(feuilles, o);
        if (!p.lu.mois.length) { p.erreur = 'Ce fichier n’apporte aucun mois : ni vol daté, ni heure.'; p.lu = null; }
      } catch (e) { p.erreur = 'Fichier refusé : ' + String(e.message || e).replace(/[.\s]*$/, '') + '. Rien n’a été ajouté.'; p.lu = null; }
      p.lecture = false;
      if (this.panneau === p) this.rendre();
    }
    ajouterMois() {
      const p = this.panneau; if (!p || p.genre !== 'ajouter' || !p.lu) return;
      const n = p.lu.mois.length;
      const fait = this.geste(n > 1 ? n + ' mois ajoutés aux mois passés.' : majuscule(nomDuMois(p.lu.mois[0].mois)) + ' ajouté aux mois passés.', () => {
        const r = MA().ajouter(this.st(), p.lu);
        return r.ok ? { ok: true, defaireMois: r.defaire } : r;
      });
      if (fait) { this.panneau = null; this.rendre(); this.focus('[data-ca-action="ajouter"]'); }
    }
    // Évolution 45 (d) : « Classeur des mois passés » (avant, « classeur-apprentissage.xlsx ») ; l'ancien se lit toujours.
    telechargerModele() { T().telecharger('classeur-mois-passes.xlsx', T().ecrireClasseur(MA().modele())); }

    /* ---- les gestes sur les réglages : les groupes de rôles, les décisions -------------------- */

    /** Un changement des réglages du calage (`f(brouillon)`), relu par le validateur : refusé, rien ne change, la raison se lit. */
    changerReglages(texte, f, o) {
      return this.geste(texte, () => {
        let brut = null;
        try { brut = JSON.parse(this.st().getItem(CLE_REGLAGES) || 'null'); } catch (e) { brut = null; }
        const r = JSON.parse(JSON.stringify(brut || {})), courants = this.reglages();
        r.correspondance = JSON.parse(JSON.stringify(courants.correspondance)); r.decisions = JSON.parse(JSON.stringify(courants.decisions));
        f(r);
        r.correspondance = R().validerCorrespondance(r.correspondance, { services: this.services().map(s => s.id) });
        r.decisions = R().validerDecisions(r.decisions);
        R().validerReglages(r);
        try { this.st().setItem(CLE_REGLAGES, JSON.stringify(r)); } catch (e) { return { ok: false, raison: 'le navigateur n’a plus de place. Rien n’a changé.' }; }
        return { ok: true };
      }, o);
    }

    /* ---- l'apprentissage : « Nouveau calage », « Refaire avec les mêmes mois » ---------------- */

    /** Lance l'apprentissage sur ces mois (tous les mois passés, ou ceux d'un calage à refaire), jour après jour. */
    apprendre(o = {}) {
      if (this.verrouille()) return;
      this.arreterCalcul();
      const mois = this.moisDe(o.mois), r = this.reglages();
      this.verdict = null;
      this.panneau = { genre: 'nouveau', remplace: o.remplace || null, erreur: null };
      if (!mois.some(m => m.vols && m.heures)) { this.panneau.erreur = 'aucun-mois'; return this.rendre(); }
      if (!r.correspondance.lignes.length) { this.panneau.erreur = 'aucun-groupe'; return this.rendre(); }
      let app;
      try { app = A().creerApprentissage(this.a.sauvegarde(), mois, { correspondance: r.correspondance, decisions: r.decisions, options: this.a.options() }); }
      catch (e) { this.panneau.erreur = String(e.message || e); return this.rendre(); }
      this.calcul = { genre: 'nouveau', app, mois: A().moisQuiApprennent(mois).map(m => m.mois) };
      this.rendre();
      this.jouerJours(this.calcul, () => {
        let res;
        try { res = app.resultat(); } catch (e) { this.panneau.erreur = String(e.message || e); return this.rendre(); }
        const avant = o.remplace ? this.calages().entree.calages.find(c => c.id === o.remplace) : null;
        this.verdict = { r: res, nom: avant ? avant.nom : nomPropose(res.mois), utiliser: avant ? this.calages().entree.utilise === avant.id : true };
        this.rendre();
        this.focus('[data-ca-champ="nom-verdict"]');
      });
    }
    /** Joue les jours d'un apprentissage par tranches : la page répond entre deux ; la progression se lit. */
    jouerJours(c, fin) {
      const pas = () => {
        if (this.calcul !== c) return;
        const t0 = Date.now();
        try { while (!c.app.fini && Date.now() - t0 < TRANCHE_MS) c.app.suivant(); }
        catch (e) { this.calcul = null; if (this.panneau) this.panneau.erreur = 'Calcul arrêté : ' + e.message; return this.rendre(); }
        this.majProgression();
        if (!c.app.fini) { root.setTimeout(pas, 0); return; }
        this.calcul = null;
        fin();
      };
      root.setTimeout(pas, 0);
    }
    majProgression() {
      const c = this.calcul, box = this.hote(); if (!c || !box) return;
      const p = box.querySelector('[data-ca-progression]'), t = box.querySelector('[data-ca-progression-texte]');
      if (p) { p.max = c.app.total; p.value = c.app.fait; }
      if (t) t.textContent = c.app.fait + ' jours sur ' + c.app.total;
    }
    /** « Arrêter » : l'apprentissage s'arrête ; ce qui est joué est perdu, rien n'est gardé. */
    arreterCalcul(dire) {
      const c = this.calcul; if (!c) return;
      this.calcul = null;
      if (dire && this.panneau) { this.panneau.arrete = { fait: c.app.fait, total: c.app.total }; this.rendre(); this.focus('[data-ca-action="apprendre"]'); }
    }
    /** « Garder ce calage » : il entre dans la liste (à la place du calage refait), utilisé si la case est cochée. */
    garder() {
      const v = this.verdict, p = this.panneau; if (!v || !p) return;
      const champ = this.hote().querySelector('[data-ca-champ="nom-verdict"]'), nom = String(champ ? champ.value : v.nom).trim();
      const refus = refusDuNom(nom, CG().MAX_NOM);
      if (refus) { p.refus = refus; v.nom = nom; return this.rendre(); }
      const c = A().calageDe(v.r, { nom }), remplace = p.remplace;
      const fait = this.changerCalages('Calage « ' + nom + ' » gardé' + (v.utiliser ? ' : il est utilisé pour l’effectif prévu de « Période ».' : '.'), e => {
        let x = e, rang = x.calages.length;
        if (remplace && x.calages.some(k => k.id === remplace) && remplace !== c.id) { rang = x.calages.findIndex(k => k.id === remplace); x = CG().supprimerDans(x, remplace).entree; }
        if (!x.calages.some(k => k.id === c.id)) {
          x = CG().garderDans(x, c).entree;
          const l = x.calages.slice(), dernier = l.pop(); l.splice(rang, 0, dernier);
          x = CG().valider({ ...x, calages: l });
        }
        return v.utiliser ? CG().utiliserDans(x, c.id).entree : x;
      });
      if (!fait) return;
      this.resultats.set(c.id, { cle: this.cleDuResultat(c), r: v.r });
      this.verdict = null; this.panneau = { genre: 'calage', id: c.id, vue: 'calage' };
      this.rendre();
    }
    /** La clé d'un apprentissage refait pour le détail d'un calage : ce qu'il suppose maintenant, et les décisions. */
    cleDuResultat(c) {
      try { return JSON.stringify(this.signatureDe(c.mois).parties); } catch (e) { return null; }
    }
    /**
     * L'apprentissage d'un calage gardé, pour le détail de ses groupes : en mémoire s'il est à jour ; sinon, il se refait
     * à la demande, jour après jour (rend null tant qu'il se fait). Ses mois, sa correspondance, les décisions d'aujourd'hui.
     */
    resultatDe(c) {
      const cle = this.cleDuResultat(c), x = this.resultats.get(c.id);
      if (x && x.cle === cle) return x.r;
      if (this.calcul && this.calcul.genre === 'groupe' && this.calcul.id === c.id && this.calcul.cle === cle) return null;
      if (this.calcul && this.calcul.genre === 'groupe') this.calcul = null;
      if (this.calcul) return null;
      const mois = this.moisDe(c.mois), r = this.reglages();
      let app;
      try { app = A().creerApprentissage(this.a.sauvegarde(), mois, { correspondance: c.correspondance, decisions: r.decisions, options: this.a.options() }); }
      catch (e) { this.erreurGroupe = String(e.message || e); return null; }
      this.erreurGroupe = null;
      const calcul = this.calcul = { genre: 'groupe', id: c.id, cle, app };
      this.jouerJours(calcul, () => {
        try { this.resultats.set(c.id, { cle, r: app.resultat() }); } catch (e) { this.erreurGroupe = String(e.message || e); }
        this.rendre();
      });
      return null;
    }

    /* ---- les panneaux --------------------------------------------------------------------- */

    ouvrir(panneau, focus) {
      if (this.calcul && this.calcul.genre !== 'groupe') this.arreterCalcul();
      if (this.calcul && this.calcul.genre === 'groupe' && !(panneau.genre === 'calage' && panneau.id === this.calcul.id)) this.calcul = null;
      this.panneau = panneau; this.verdict = null;
      this.rendre();
      this.focus(focus || '#ca-p-titre');
    }
    fermer() {
      const p = this.panneau; if (!p) return;
      if (this.calcul) this.arreterCalcul();
      this.panneau = null; this.verdict = null; this.rendre();
      const retour = p.genre === 'calage' ? '[data-ca-calage="' + CSS.escape(p.id) + '"]' : p.genre === 'mois' ? '[data-ca-mois="' + p.mois + '"]'
        : p.genre === 'nouveau' ? '[data-ca-action="nouveau"]' : p.genre === 'roles' ? '[data-ca-action="roles"]' : p.genre === 'aide' ? '[data-ca-action="aide"]' : '[data-ca-action="ajouter"]';
      this.focus(retour);
    }
    /** Le clavier va sur cet élément du panneau ou des listes ; rend faux s'il n'est pas là. */
    focus(sel) {
      const el = sel && this.hote() && this.hote().querySelector(sel);
      if (!el) return false;
      if (el.matches('h3,h4')) el.tabIndex = -1;
      el.focus({ preventScroll: true });
      return true;
    }
    /** Depuis « Contrôles » ou « Fichiers » : un endroit de la page (« ajouter », « roles », « calage:<id> », « mois:<AAAA-MM> »). */
    allerA(lieu) {
      if (!lieu) return;
      const [k, v] = String(lieu).split(':');
      if (k === 'ajouter') return this.ouvrir({ genre: 'ajouter' });
      if (k === 'roles') return this.ouvrir({ genre: 'roles', vue: 'liste' });
      if (k === 'calage' && v) return this.ouvrir({ genre: 'calage', id: v, vue: 'calage' });
      if (k === 'mois' && v) return this.ouvrir({ genre: 'mois', mois: v });
    }

    /* ---- le dessin ---------------------------------------------------------------------- */

    rendre() {
      const box = this.hote(); if (!box) return;
      const actif = box.contains(d.activeElement) ? d.activeElement : null, cle = cleDuChamp(actif);
      const sel = actif && typeof actif.selectionStart === 'number' ? [actif.selectionStart, actif.selectionEnd, actif.value] : null;
      const panneau = this.panneau ? this.htmlPanneau() : '';
      const avecAction = /data-ca-plein/.test(panneau);
      box.innerHTML = `<div class="ca-cadre${this.panneau ? ' avec-panneau' : ''}"><div class="ca-principal">
        <div class="ca-entete">${(avecAction ? simple : plein)('Calculer un calage', 'data-ca-action="nouveau"' + (this.verrouille() ? ' disabled' : ''))}
          <button type="button" class="btn btn-sm ca-aide" data-ca-action="aide" aria-pressed="${this.panneau && this.panneau.genre === 'aide'}" aria-label="Le calage : ce qu’il calcule, ce qu’il change" title="Le calage : ce qu’il calcule, ce qu’il change">?</button></div>
        ${this.htmlCalages()}${this.htmlMois()}</div>${panneau}</div>`;
      // La page garde la place des zones qui défilent quand elle se redessine (rendu.js) : un autre panneau, ou une autre
      // vue du même, part du haut.
      const p = this.panneau, vue = p ? [p.genre, p.id, p.mois, p.vue, p.groupe, p.sous, p.i].join('|') : '';
      if (vue !== this.vueRendue) { const a = box.querySelector('.ca-panneau'); if (a) a.scrollTop = 0; this.vueRendue = vue; }
      const ici = cle && box.querySelector(cle);
      if (ici) {
        if (sel && ici.value === sel[2]) { ici.focus({ preventScroll: true }); try { ici.setSelectionRange(sel[0], sel[1]); } catch (e) { /* sans sélection */ } }
        else if (!sel) ici.focus({ preventScroll: true });
      }
      this.groupe.apresRendu(box);
    }

    htmlCalages() {
      const { entree, erreur } = this.calages(), ouvert = this.panneau && this.panneau.genre === 'calage' ? this.panneau.id : null;
      if (erreur) return `<section class="ca-carte ca-calages" aria-labelledby="ca-t-calages"><div class="ca-carte-tete"><h3 id="ca-t-calages">Calages gardés</h3></div>
        <p class="ca-refus" role="alert">${esc(erreur)}</p></section>`;
      const verrou = this.verrouille() ? ' disabled' : '';
      const rangee = c => {
        const e = etatDuCalage(c, this.refaire(c)), utilise = entree.utilise === c.id;
        return `<tr data-ca-calage="${esc(c.id)}" tabindex="0" class="${utilise ? 'utilise' : ''}"${ouvert === c.id ? ' aria-current="true"' : ''} aria-label="Ouvrir le calage « ${esc(c.nom)} »">
          <td class="ca-radio"><input type="radio" name="ca-utilise" value="${esc(c.id)}"${utilise ? ' checked' : ''}${verrou} aria-label="Utiliser « ${esc(c.nom)} » pour l’effectif prévu"></td>
          <th scope="row">${esc(c.nom)}</th><td class="ca-large">${esc(moisApprisEnMots(c.mois))}</td><td class="ca-large ca-n">${ecartMoyen(c)}</td>
          <td><span class="ca-etat ${ETATS_CLASSE[e.code]}">${esc(e.texte)}</span></td>
          <td class="ca-large ca-geste"><button type="button" class="btn btn-sm ca-discret" data-ca-supprimer="${esc(c.id)}"${verrou} aria-label="Supprimer « ${esc(c.nom)} »">Supprimer</button></td></tr>`;
      };
      const aucun = `<tr class="ca-aucun${entree.utilise ? '' : ' utilise'}"><td class="ca-radio"><input type="radio" name="ca-utilise" value=""${entree.utilise ? '' : ' checked'}${verrou} aria-label="N’en utiliser aucun : le calcul tel quel"></td>
          <th scope="row" colspan="5">Aucun : le calcul tel quel</th></tr>`;
      return `<section class="ca-carte ca-calages" aria-labelledby="ca-t-calages"><div class="ca-carte-tete"><h3 id="ca-t-calages">Calages gardés</h3></div>
        <div class="ca-liste"><table class="ca-table"><thead><tr><th scope="col">Utilisé</th><th scope="col">Calage</th><th scope="col" class="ca-large">Mois passés</th>
          <th scope="col" class="ca-large">Écart moyen par jour</th><th scope="col">État</th><th scope="col" class="ca-large"><span class="sr-only">Supprimer</span></th></tr></thead>
        <tbody>${entree.calages.map(rangee).join('')}${aucun}</tbody></table></div></section>`;
    }

    htmlMois() {
      const c = this.mois(), ouvert = this.panneau && this.panneau.genre === 'mois' ? this.panneau.mois : null, verrou = this.verrouille() ? ' disabled' : '';
      const corps = c.erreur ? `<p class="ca-refus" role="alert">${esc(c.erreur)}</p>`
        : `<div class="ca-liste"><table class="ca-table"><thead><tr><th scope="col">Mois</th><th scope="col" class="ca-large">Vols</th><th scope="col" class="ca-large">Heures réelles</th>
          <th scope="col">État</th><th scope="col" class="ca-large"><span class="sr-only">Retirer</span></th></tr></thead><tbody>${c.liste.length ? c.liste.map(m => `<tr data-ca-mois="${m.mois}" tabindex="0"${ouvert === m.mois ? ' aria-current="true"' : ''} aria-label="Ouvrir ${esc(nomDuMois(m.mois))}">
          <th scope="row">${esc(majuscule(nomDuMois(m.mois)))}</th><td class="ca-large ca-n">${volsEnMots(m.vols)}</td><td class="ca-large">${heuresEnMots(m.heures)}</td>
          <td><span class="ca-etat">${partiesDeLEtatDuMois(m).map(p => `<span class="${p.etat}">${esc(p.texte)}</span>`).join(' · ')}</span></td>
          <td class="ca-large ca-geste"><button type="button" class="btn btn-sm ca-discret" data-ca-retirer="${m.mois}"${verrou} aria-label="Retirer ${esc(nomDuMois(m.mois))}">Retirer</button></td></tr>`).join('')
          : '<tr class="ca-aucun"><td colspan="5">Aucun mois passé : ajoutez-en avec « Ajouter des mois ».</td></tr>'}</tbody></table></div>`;
      return `<section class="ca-carte ca-mois" aria-labelledby="ca-t-mois"><div class="ca-carte-tete"><h3 id="ca-t-mois">Mois passés</h3>
          <button type="button" class="lien-discret" data-ca-action="roles"${this.panneau && this.panneau.genre === 'roles' ? ' aria-current="true"' : ''}>Rôles et services</button>
          <span class="ca-pousse"></span>${simple('Ajouter des mois', 'data-ca-action="ajouter"' + verrou)}${simple('Classeur vide', 'data-ca-action="modele" title="Le classeur des mois passés, vide, avec sa feuille « Lisez-moi »"')}</div>
        ${corps}</section>`;
    }

    /** Le panneau ouvert, à côté des listes. */
    htmlPanneau() {
      const p = this.panneau;
      const corps = p.genre === 'ajouter' ? this.htmlAjouter(p) : p.genre === 'nouveau' ? this.htmlNouveau(p) : p.genre === 'calage' ? this.htmlCalage(p)
        : p.genre === 'mois' ? this.htmlUnMois(p) : p.genre === 'roles' ? this.roles.html(p) : this.htmlAide();
      return `<aside class="ca-panneau" aria-labelledby="ca-p-titre">${corps}</aside>`;
    }
    tete(titre, retour) {
      return `<div class="ca-p-tete">${retour ? `<button type="button" class="lien-discret ca-retour" data-ca-retour="${esc(retour[0])}">← ${esc(retour[1])}</button>` : ''}
        <h3 id="ca-p-titre" class="ca-p-titre" tabindex="-1">${esc(titre)}</h3>
        <button type="button" class="btn btn-sm ca-fermer" data-ca-action="fermer" aria-label="Fermer le panneau" title="Fermer (Échap)">×</button></div>`;
    }

    htmlAide() {
      return this.tete('Le calage') + `<div class="ca-p-corps ca-aide-corps">
        <p>Le calcul compte le travail des vols aux temps par vol. Vos mois passés disent les heures vraiment faites.</p>
        <p>Un calage compare les deux, groupe de rôles par groupe. Il calcule un écart pour chacun. Le calage utilisé ajuste l’effectif prévu de « Période ».</p>
        <p>Son verdict se juge sur des jours laissés hors de son calcul. Trois seuils : l’écart moyen par jour, le biais, la fourchette.</p></div>`;
    }

    htmlAjouter(p) {
      const choisir = (texte, full) => (full ? plein : simple)(texte, 'data-ca-action="choisir"')
        + '<input type="file" id="ca-fichier" accept=".xlsx,.csv,.txt" hidden aria-label="Le fichier des mois passés">';
      if (!p.lu) return this.tete('Ajouter des mois') + `<div class="ca-p-corps">
        <p>Un classeur des mois passés, un fichier d’heures d’avant ou un export de l’ERP pour les vols.</p>
        ${p.lecture ? `<p role="status">Lecture de ${esc(p.fichier)}…</p>` : ''}
        ${p.erreur ? `<p class="ca-refus" role="alert">${esc(p.erreur)}</p>` : ''}
        <div class="ca-actions">${choisir(p.erreur ? 'Choisir un autre fichier' : 'Choisir un fichier', true)}</div></div>`;
      const ec = MA().ecarteesDe(p.lu), apports = apportsDuFichier(p.lu, this.mois().entree);
      return this.tete('Ajouter des mois') + `<div class="ca-p-corps">
        <p class="ca-fichier"><b>${esc(p.fichier)}</b> ${choisir('Choisir un autre fichier', false)}</p>
        <div class="ca-p-liste"><table class="ca-table ca-petite"><caption>${p.export ? 'Ce fichier apporte' : 'Ce classeur apporte'}</caption><thead><tr><th scope="col">Mois</th><th scope="col">Vols</th><th scope="col">Heures réelles</th><th scope="col">Ce qu’il fait</th></tr></thead>
          <tbody>${apports.map(x => `<tr><th scope="row">${esc(majuscule(nomDuMois(x.mois)))}</th><td>${x.vols}</td><td>${x.heures}</td><td>${esc(x.fait)}</td></tr>`).join('')}</tbody></table></div>
        ${ec.length ? `<div class="ca-p-liste"><table class="ca-table ca-petite" data-ca-ecartees><caption>${pluriel(ec.length, 'case écartée', 'cases écartées')}</caption>
          <thead><tr><th scope="col">Jour</th><th scope="col">Secteur · rôle</th><th scope="col">Pourquoi</th></tr></thead>
          <tbody>${ec.map(x => `<tr><td>${esc(jourEnMots(x.date))}</td><td>${esc(roleEnMots(x.role))}</td><td>${esc(x.raison)}</td></tr>`).join('')}</tbody></table></div>
          <p class="ca-note">Corrigez le classeur et réimportez-le pour les garder.</p>` : ''}
        <div class="ca-actions">${plein('Ajouter ces mois', 'data-ca-action="ajouter-mois"')}${simple('Annuler', 'data-ca-action="fermer"')}</div></div>`;
    }

    htmlNouveau(p) {
      const titre = p.remplace ? 'Refaire le calage' : 'Calculer un calage';
      if (p.erreur) {
        const msg = p.erreur === 'aucun-mois' ? 'Aucun mois passé n’a ses vols et ses heures : ajoutez-en d’abord.'
          : p.erreur === 'aucun-groupe' ? 'Aucun groupe de rôles : créez-en un dans « Rôles et services ».' : 'Calcul impossible : ' + p.erreur;
        const geste = p.erreur === 'aucun-mois' ? plein('Ajouter des mois', 'data-ca-action="ajouter"') : p.erreur === 'aucun-groupe' ? plein('Rôles et services', 'data-ca-action="roles"') : '';
        return this.tete(titre) + `<div class="ca-p-corps"><p class="ca-refus" role="alert">${esc(msg)}</p><div class="ca-actions">${geste}</div></div>`;
      }
      const c = this.calcul && this.calcul.genre === 'nouveau' ? this.calcul : null;
      if (c) return this.tete(titre) + `<div class="ca-p-corps">
        <p>Calcule sur ${esc(periodeEnMots(c.mois))}${blocsEnMots(c.mois) ? ' (' + esc(blocsEnMots(c.mois)) + ')' : ''}.</p>
        <div class="ca-progression"><progress data-ca-progression max="${c.app.total}" value="${c.app.fait}" aria-label="Le calcul du calage"></progress>
          <span data-ca-progression-texte role="status">${c.app.fait} jours sur ${c.app.total}</span></div>
        <div class="ca-actions">${simple('Arrêter', 'data-ca-action="arreter"')}</div></div>`;
      if (!this.verdict) return this.tete(titre) + `<div class="ca-p-corps">
        ${p.arrete ? `<p role="status">Arrêté à ${p.arrete.fait} jours sur ${p.arrete.total} : rien n’est gardé.</p>` : ''}
        <div class="ca-actions">${plein('Recommencer', 'data-ca-action="apprendre"')}</div></div>`;
      const v = this.verdict, r = v.r, c2 = A().calageDe(r, { nom: v.nom || 'Calage' });
      const blocs = blocsEnMots(r.mois);
      return this.tete(titre) + `<div class="ca-p-corps">
        <label class="ca-champ">Nom<input type="text" data-ca-champ="nom-verdict" value="${esc(v.nom)}" maxlength="120" autocomplete="off"></label>
        ${p.refus ? `<p class="ca-refus" role="alert">${esc(p.refus)}</p>` : ''}
        <p>Calculé sur ${joursDesMois(r.mois)} jours, ${r.mois.length > 1 ? 'de ' : 'en '}${esc(periodeEnMots(r.mois))}${blocs ? ' (' + esc(blocs) + ')' : ''} : <b class="ca-etat ${tientLesSeuils(c2.verdict) ? 'ok' : 'non'}">${tientLesSeuils(c2.verdict) ? 'il tient les seuils' : 'il ne tient pas les seuils'}</b>.</p>
        ${htmlSeuils(c2.verdict)}${htmlGroupes(c2, false)}
        <label class="ca-coche"><input type="checkbox" data-ca-champ="utiliser"${v.utiliser ? ' checked' : ''}> L’utiliser pour l’effectif prévu de « Période »</label>
        <div class="ca-actions">${plein('Garder ce calage', 'data-ca-action="garder"')}${simple('Ne pas le garder', 'data-ca-action="fermer"')}</div></div>`;
    }

    htmlCalage(p) {
      const { entree } = this.calages(), c = entree && entree.calages.find(x => x.id === p.id);
      if (!c) return this.tete('Calage') + '<div class="ca-p-corps"><p>Ce calage n’est plus là.</p></div>';
      if (p.vue === 'groupe') return this.groupe.html(c, p);
      const refaire = this.refaire(c), utilise = entree.utilise === c.id, verrou = this.verrouille() ? ' disabled' : '';
      const date = new Date(c.date), garde = jourEnMots(date.toISOString().slice(0, 10));
      return this.tete(c.nom) + `<div class="ca-p-corps">
        <div class="ca-champ"><label for="ca-nom">Nom</label><div class="ca-saisie"><input type="text" id="ca-nom" data-ca-champ="nom" value="${esc(c.nom)}" maxlength="120" autocomplete="off"${verrou}>
          ${simple('Renommer', 'data-ca-action="renommer"' + verrou)}</div></div>
        ${p.refus ? `<p class="ca-refus" role="alert">${esc(p.refus)}</p>` : ''}
        ${refaire.aRefaire ? `<p class="ca-refaire"><b class="ca-etat refaire">À refaire :</b> ${esc(refaire.noms.join(', '))}${refaire.parties.length ? ' ont changé' : ''}.</p>
          <div class="ca-actions ca-gauche">${plein('Refaire avec les mêmes mois', 'data-ca-action="refaire"' + verrou)}</div>` : ''}
        <p class="ca-info">Gardé le ${esc(garde)} · calculé sur ${joursDesMois(c.mois)} jours, ${c.mois.length > 1 ? 'de ' : 'en '}${esc(periodeEnMots(c.mois))} · ${utilise ? 'utilisé' : 'pas utilisé'}</p>
        ${c.verdict ? htmlSeuils(c.verdict) : '<p>Repris d’avant : pas de verdict.</p>'}${htmlGroupes(c, true)}
        <div class="ca-actions ca-bas">${simple('Supprimer ce calage', 'data-ca-supprimer="' + esc(c.id) + '"' + verrou)}</div></div>`;
    }

    htmlUnMois(p) {
      const c = this.mois(), m = c.liste.find(x => x.mois === p.mois), e = c.entree && c.entree.mois.find(x => x.mois === p.mois);
      if (!m || !e) return this.tete(majuscule(nomDuMois(p.mois))) + '<div class="ca-p-corps"><p>Ce mois n’est plus là.</p></div>';
      const ec = MA().ecarteesDe({ mois: [e] });
      return this.tete(majuscule(nomDuMois(p.mois))) + `<div class="ca-p-corps">
        <p>Vols : ${m.vols ? esc(volsEnMots(m.vols)) + ', de « ' + esc(m.vols.fichier) + ' »' : 'aucun'}.</p>
        <p>Heures réelles : ${m.heures ? esc(heuresEnMots(m.heures)) + ', de « ' + esc(m.heures.fichier) + ' »' : 'aucune'}.</p>
        ${m.manque ? `<p class="ca-note">${esc(majuscule(m.manque))}.</p>` : ''}
        ${this.htmlJoursManquants(m)}
        ${ec.length ? `<div class="ca-p-liste"><table class="ca-table ca-petite" data-ca-ecartees><caption>${pluriel(ec.length, 'case écartée', 'cases écartées')}</caption>
          <thead><tr><th scope="col">Jour</th><th scope="col">Secteur · rôle</th><th scope="col">Pourquoi</th></tr></thead>
          <tbody>${ec.map(x => `<tr><td>${esc(jourEnMots(x.date))}</td><td>${esc(roleEnMots(x.role))}</td><td>${esc(x.raison)}</td></tr>`).join('')}</tbody></table></div>
          <p class="ca-note">Corrigez le classeur et réimportez-le pour les garder.</p>` : ''}
        <div class="ca-actions ca-bas">${simple('Retirer ce mois', 'data-ca-retirer="' + p.mois + '"' + (this.verrouille() ? ' disabled' : ''))}</div></div>`;
    }

    /** Évolution 54 (b) : les jours sans vols et sans heures d'un mois, leurs dates, et quoi faire ; rien s'il n'en manque pas. */
    htmlJoursManquants(m) {
      const sv = m.joursSansVols || [], sh = m.joursSansHeures || [];
      if (!sv.length && !sh.length) return '';
      const ligne = (genre, jours, un, plusieurs) => (jours.length ? `<p data-ca-jours="${genre}"><b class="ca-etat refaire">${esc(pluriel(jours.length, un, plusieurs))}</b> : ${esc(joursEnMots(jours))}.</p>` : '');
      return `<div class="ca-manquent">${ligne('vols', sv, 'jour sans vols', 'jours sans vols')}${ligne('heures', sh, 'jour sans heures', 'jours sans heures')}
          <p class="ca-note">Ajoutez-les au classeur, puis réimportez-le.</p></div>`;
    }

    /* ---- les événements ------------------------------------------------------------------- */

    lier() {
      const dans = e => e.target.closest && e.target.closest('#rg-calage');
      d.addEventListener('click', e => {
        if (!dans(e)) return;
        if (e.target.closest('[data-cg]')) return this.groupe.clic(e.target.closest('[data-cg]'));
        const sup = e.target.closest('[data-ca-supprimer]');
        if (sup) return void (!sup.disabled && this.supprimer(sup.dataset.caSupprimer));
        const ret = e.target.closest('[data-ca-retirer]');
        if (ret) return void (!ret.disabled && this.retirerMois(ret.dataset.caRetirer));
        const rr = e.target.closest('[data-ca-retirer-role]');
        if (rr) return void (!rr.disabled && this.roles.retirerRole(rr.dataset.caRetirerRole));
        const retour = e.target.closest('[data-ca-retour]');
        if (retour) return this.retour(retour.dataset.caRetour);
        const b = e.target.closest('[data-ca-action]');
        if (b) return b.disabled ? undefined : this.action(b.dataset.caAction);
        if (e.target.closest('a,button,input,select,label,textarea')) return;
        const cal = e.target.closest('tr[data-ca-calage]');
        if (cal) return this.basculer({ genre: 'calage', id: cal.dataset.caCalage, vue: 'calage' });
        const m = e.target.closest('tr[data-ca-mois]');
        if (m) return this.basculer({ genre: 'mois', mois: m.dataset.caMois });
        const g = e.target.closest('tr[data-ca-groupe-roles]');
        if (g) return this.ouvrir({ genre: 'roles', vue: 'groupe', i: +g.dataset.caGroupeRoles }, '[data-ca-champ="nom-groupe"]');
        const cg = e.target.closest('tr[data-ca-groupe]');
        if (cg && this.panneau && this.panneau.genre === 'calage') return this.ouvrirGroupe(cg.dataset.caGroupe);
      });
      d.addEventListener('change', e => {
        if (!dans(e)) return;
        const el = e.target;
        if (el.closest('[data-cg-zone]')) return this.groupe.choix(el);
        if (el.name === 'ca-utilise') return this.utiliser(el.value || null);
        if (el.id === 'ca-fichier') { const f = el.files[0]; el.value = ''; return this.lireFichier(f); }
        if (el.id === 'ca-groupes') { const f = el.files[0]; el.value = ''; return this.roles.importerGroupes(f); }
        if (el.dataset.caChamp === 'utiliser' && this.verdict) { this.verdict.utiliser = el.checked; return; }
        if (el.dataset.caChamp === 'nom-verdict' && this.verdict) { this.verdict.nom = el.value; return; }
        if (this.panneau && this.panneau.genre === 'roles' && this.panneau.vue === 'groupe' && el.dataset.caChamp) return this.roles.choixGroupe(el);
      });
      d.addEventListener('keydown', e => {
        if (!dans(e)) return;
        if (e.key === 'Escape' && this.panneau && !e.target.matches('input, select, textarea')) { e.preventDefault(); e.stopPropagation(); return this.fermer(); }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-ca-calage], tr[data-ca-mois], tr[data-ca-groupe-roles], tr[data-ca-groupe]')) { e.preventDefault(); return e.target.click(); }
        if (e.key === 'Enter' && e.target.dataset.caChamp === 'nom') { e.preventDefault(); return this.renommer(this.panneau.id, e.target); }
        if (e.key === 'Enter' && e.target.dataset.caChamp === 'nom-verdict') { e.preventDefault(); return this.garder(); }
      });
    }
    /** Un clic sur une rangée : son panneau s'ouvre ; un second clic le ferme. */
    basculer(p) {
      const q = this.panneau;
      if (q && q.genre === p.genre && (q.id || q.mois) === (p.id || p.mois) && (q.vue || 'calage') === 'calage') return this.fermer();
      this.ouvrir(p);
    }
    retour(vers) {
      const p = this.panneau; if (!p) return;
      if (vers === 'roles') { const i = p.i; this.panneau = { genre: 'roles', vue: 'liste' }; this.rendre(); return this.focus('[data-ca-groupe-roles="' + i + '"]') || this.focus('#ca-p-titre'); }
      if (vers === 'calage') { const nom = p.groupe; if (this.calcul && this.calcul.genre === 'groupe') this.calcul = null; this.panneau = { genre: 'calage', id: p.id, vue: 'calage' }; this.rendre(); return this.focus('[data-ca-groupe="' + CSS.escape(nom || '') + '"]'); }
      if (vers === 'groupe') { p.sous = null; this.rendre(); return this.focus('#ca-p-titre'); }
    }
    ouvrirGroupe(nom) {
      const p = this.panneau; if (!p || p.genre !== 'calage') return;
      this.panneau = { genre: 'calage', id: p.id, vue: 'groupe', groupe: nom, sous: null };
      this.rendre(); this.focus('#ca-p-titre');
    }
    action(quoi) {
      const p = this.panneau;
      if (quoi === 'nouveau') return this.apprendre();
      if (quoi === 'apprendre') return this.apprendre({ mois: p && p.remplace ? (this.calages().entree.calages.find(c => c.id === p.remplace) || {}).mois : undefined, remplace: p && p.remplace });
      if (quoi === 'aide') return p && p.genre === 'aide' ? this.fermer() : this.ouvrir({ genre: 'aide' });
      if (quoi === 'fermer') return this.fermer();
      if (quoi === 'ajouter') return this.ouvrir({ genre: 'ajouter' });
      if (quoi === 'roles') return p && p.genre === 'roles' ? this.fermer() : this.ouvrir({ genre: 'roles', vue: 'liste' });
      if (quoi === 'modele') return this.telechargerModele();
      if (quoi === 'choisir') { const f = d.getElementById('ca-fichier'); if (f) f.click(); return; }
      if (quoi === 'ajouter-mois') return this.ajouterMois();
      if (quoi === 'arreter') return this.arreterCalcul(true);
      if (quoi === 'garder') return this.garder();
      if (quoi === 'renommer' && p) return this.renommer(p.id, this.hote().querySelector('[data-ca-champ="nom"]'));
      if (quoi === 'refaire' && p) { const c = this.calages().entree.calages.find(x => x.id === p.id); return c && this.apprendre({ mois: c.mois, remplace: c.id }); }
      if (['nouveau-groupe', 'groupes-libres', 'exporter-groupes', 'choisir-groupes', 'supprimer-groupe'].includes(quoi)) return this.roles.action(quoi);
    }
  }

  /** Les trois seuils d'un verdict : le seuil du projet, le résultat, la limite, l'état (un mot, jamais la couleur seule). */
  function htmlSeuils(v) {
    return `<div class="ca-p-liste"><table class="ca-table ca-petite" data-ca-seuils><thead><tr><th scope="col">Seuil du projet</th><th scope="col">Résultat</th><th scope="col">Limite</th><th scope="col">État</th></tr></thead>
      <tbody>${seuilsDuVerdict(v).map(s => `<tr data-ca-seuil="${s.code}"><th scope="row">${s.nom}</th><td class="ca-n">${esc(s.resultat)}</td><td>${s.limite}</td>
        <td><span class="ca-etat ${s.tient ? 'ok' : 'non'}">${s.tient === null ? '—' : s.tient ? '✓ tient' : '✗ dépasse'}</span></td></tr>`).join('')}</tbody></table></div>`;
  }
  /** Les groupes de rôles d'un calage : l'effectif prévu, en mots ; l'écart moyen par jour. Gardé : un groupe ouvre son détail. */
  function htmlGroupes(c, ouvrables) {
    return `<div class="ca-p-liste"><table class="ca-table ca-petite" data-ca-groupes><thead><tr><th scope="col">Groupe de rôles</th><th scope="col">Effectif prévu</th><th scope="col">Écart moyen par jour</th></tr></thead>
      <tbody>${groupesDuCalage(c).map(g => `<tr${ouvrables ? ` data-ca-groupe="${esc(g.nom)}" tabindex="0" aria-label="Le détail du groupe « ${esc(g.nom)} »"` : ''}>
        <th scope="row">${esc(g.nom)}</th><td>${esc(g.prevu)}</td><td class="ca-n">${g.ecart}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /** Le champ qu'avait le clavier, retrouvé après un nouveau dessin : les attributs `data-…` qui le désignent. */
  function cleDuChamp(actif) {
    if (!actif) return null;
    const x = actif.dataset, q = v => CSS.escape(v);
    if (actif.id) return '#' + q(actif.id);
    if (x.caChamp) return '[data-ca-champ="' + x.caChamp + '"]' + (x.caRole ? '[data-ca-role="' + q(x.caRole) + '"]' : '')
      + (actif.type === 'checkbox' || actif.type === 'radio' ? '[value="' + q(actif.value) + '"]' : '');
    if (x.caAction) return '[data-ca-action="' + x.caAction + '"]';
    if (actif.name === 'ca-utilise') return '[name="ca-utilise"][value="' + q(actif.value) + '"]';
    for (const k of ['caCalage', 'caMois', 'caGroupe', 'caGroupeRoles', 'caSupprimer', 'caRetirer', 'caRetour', 'cg']) {
      if (x[k] !== undefined) return '[data-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()) + '="' + q(x[k]) + '"]';
    }
    return null;
  }

  root.OrlyCalagePage = { ...api, PageCalage, htmlSeuils, htmlGroupes };
})(typeof window !== 'undefined' ? window : globalThis);
