/* ==========================================================================
 *  LES RÉPONSES D'UNE JOURNÉE
 *  (version 1, évolution 15 — docs/CAHIER_DES_CHARGES.md, « Contrat des
 *  résultats »)
 *  ------------------------------------------------------------------------
 *  Les résultats répondent à cinq questions, dans cet ordre ; tout le reste
 *  est du détail :
 *    1. Combien de personnes faut-il, par service ?
 *    2. Où et quand ça coince ?
 *    3. À quelle heure chaque service finit-il, avec combien d'heures sup ?
 *    4. Qu'est-ce qui part en retard ? (les seules exceptions, et leur cause)
 *    5. Que change mon scénario ? (entre deux essais)
 *
 *  Ce module, sans navigateur, LIT le résultat d'une journée (moteur/
 *  production.js) et ses indicateurs de charge (moteur/indicateurs.js) ; il
 *  ne recalcule rien de ce qui existe et ne change rien. La page, les outils
 *  et les exports l'appellent : un seul chemin.
 *
 *  Les heures sont en minutes du jour J (la veille est négative), comme dans
 *  le résultat ; « le matin » se lit sur l'horloge du jour de travail.
 *  Les réponses 1, 2 et 3 se rendent par service ET par jour de travail
 *  (correction 17 a) : un service qui travaille la veille et le jour des vols
 *  a deux lignes, chacune avec ses personnes, sa file, sa fin et ses heures
 *  sup ; les mêmes lignes, dans le même ordre, dans les trois réponses.
 *  Les seuils d'alerte sont réglables et gardés dans « ory-seuils-v1 ».
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const P = () => (enNode ? require('./production.js') : root.MoteurProduction);
  const IND = () => (enNode ? require('./indicateurs.js') : root.OrlyIndicateurs);
  const PARC = () => (enNode ? require('../parcours.js') : root.OrlyParcours);

  const JOUR = 1440, MIDI = 13 * 60, EPS = 1e-9;
  const fini = x => Number.isFinite(x);
  const somme = (l, f) => l.reduce((n, x) => n + (f(x) || 0), 0);
  const net = x => Math.round(x * 1e6) / 1e6;

  /* ----------------------------------------------------------------------
   *  Les seuils d'alerte : réglables, gardés, validés
   * --------------------------------------------------------------------*/

  const CLE_STOCKAGE = 'ory-seuils-v1', SCHEMA = 'ory-seuils', VERSION = 1, PREFIXE = 'seuils d’alerte';
  /**
   * Les défauts, quand rien n'est réglé : un écart de 3 personnes, une attente de 6 h (correction 17 c), une occupation de
   * 95 %, pas de durée de stock, un retard de 1 min. Un réglage enregistré écrit ses cinq seuils : il ne change pas. Depuis
   * la correction 18 (a), l'attente est celle d'un arrivage (les lots livrés ensemble) ; la clé et le défaut ne changent pas.
   */
  const SEUILS_DEFAUT = Object.freeze({ ecartPersonnes: 3, attenteLot: 360, occupation: 95, dureeStockMax: null, retard: 1 });
  /** Chaque seuil : son nom, son unité, ses bornes ; `vide` : il peut rester vide (pas d'alerte). */
  const SEUILS = Object.freeze([
    { cle: 'ecartPersonnes', nom: 'Écart de personnes à signaler', unite: 'personnes', min: 0, max: 100 },
    // Sa clé et son défaut ne changent pas ; depuis la correction 18 (a), il s'applique à l'attente d'un arrivage.
    { cle: 'attenteLot', nom: 'Attente d’un arrivage', unite: 'min', min: 0, max: JOUR },
    { cle: 'occupation', nom: 'Occupation', unite: '%', min: 1, max: 100 },
    { cle: 'dureeStockMax', nom: 'Durée maximale d’un stock', unite: 'min', min: 1, max: 7 * JOUR, vide: true },
    { cle: 'retard', nom: 'Retard', unite: 'min', min: 0, max: JOUR }
  ].map(Object.freeze));

  /** Des seuils complets et validés : les défauts pour ceux qui manquent ; une valeur invalide est refusée, en la nommant. */
  function seuilsComplets(x) {
    if (x === undefined || x === null) return { ...SEUILS_DEFAUT };
    if (typeof x !== 'object' || Array.isArray(x)) throw new Error(PREFIXE + ' : un objet est attendu.');
    for (const k of Object.keys(x)) if (!SEUILS.some(s => s.cle === k)) throw new Error(PREFIXE + ' : seuil inconnu « ' + k + ' ».');
    const out = {};
    for (const s of SEUILS) {
      const v = x[s.cle];
      if (v === undefined) out[s.cle] = SEUILS_DEFAUT[s.cle];
      else if (v === null && s.vide) out[s.cle] = null;
      else if (typeof v !== 'number' || !fini(v) || v < s.min || v > s.max) {
        throw new Error(PREFIXE + ' : « ' + s.nom + ' » refusé (' + (v === null ? 'vide' : JSON.stringify(v)) + ') ; un nombre de ' + s.min + ' à ' + s.max + '\u00a0'
          + s.unite + (s.vide ? ', ou vide' : '') + ' est attendu.');
      } else out[s.cle] = v;
    }
    return out;
  }
  /** Les seuils à garder, complets et validés, dans leur enveloppe (un schéma, une version). */
  function enveloppe(seuils) { return { schema: SCHEMA, version: VERSION, seuils: seuilsComplets(seuils) }; }
  /** Une enveloppe relue (le navigateur, une sauvegarde) → les seuils complets ; refusée en disant pourquoi. */
  function lireEnveloppe(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || x.schema !== SCHEMA) throw new Error(PREFIXE + ' : ce n’est pas un réglage « ' + SCHEMA + ' ».');
    if (x.version !== VERSION) throw new Error(PREFIXE + ' : version ' + x.version + ' inconnue (' + VERSION + ' attendue).');
    for (const k of Object.keys(x)) if (!['schema', 'version', 'seuils'].includes(k)) throw new Error(PREFIXE + ' : champ inconnu « ' + k + ' ».');
    if (!x.seuils || typeof x.seuils !== 'object' || Array.isArray(x.seuils)) throw new Error(PREFIXE + ' : les seuils manquent.');
    return seuilsComplets(x.seuils);
  }
  /** Les seuils d'une sauvegarde complète (« Tout sauvegarder ») ; sans eux (une sauvegarde d'avant), les défauts. */
  function seuilsDeLaSauvegarde(s) {
    if (!s || typeof s !== 'object' || s.schema !== 'ory-sauvegarde' || s.version !== 1 || !s.contenu || typeof s.contenu !== 'object')
      throw new Error('sauvegarde : ce n’est pas une sauvegarde complète (« Tout sauvegarder »).');
    return Object.prototype.hasOwnProperty.call(s.contenu, CLE_STOCKAGE) ? lireEnveloppe(s.contenu[CLE_STOCKAGE]) : { ...SEUILS_DEFAUT };
  }
  /**
   * Le dépassement qui compte (correction 18 a) : un service qui finit après son horaire d'au moins un quart d'heure coince.
   * Une règle fixe, écrite dans le contrat des résultats, pas un réglage : en dessous, le dépassement s'affiche sans compter.
   */
  const DEPASSEMENT_MIN = 15;
  /** Un stock trop long : seulement si une durée maximale est réglée, et dépassée. */
  const stockTropLong = (duree, seuils) => seuils.dureeStockMax !== null && fini(duree) && duree > seuils.dureeStockMax;

  /* ----------------------------------------------------------------------
   *  Le jour de travail d'une ligne (correction 17 a)
   * --------------------------------------------------------------------*/

  /** Le jour de travail, en mots : « J−2 », « veille », « jour des vols », « J+1 ». */
  const motDuJour = j => (j === 0 ? 'jour des vols' : j === -1 ? 'veille' : 'J' + (j > 0 ? '+' : '−') + Math.abs(j));
  /**
   * Le mot du jour d'une ligne (service, jour) parmi les lignes affichées : toujours hors du jour des vols ; le jour des vols,
   * seulement quand le service a d'autres lignes (deux lignes ne portent pas le même nom). Sinon null.
   */
  function motDeLaLigne(l, lignes) {
    if (l.jour) return motDuJour(l.jour);
    return (lignes || []).some(x => x.service === l.service && x.jour !== l.jour) ? motDuJour(0) : null;
  }
  /** Les équipes du résultat d'une ligne (service, jour) des indicateurs : celles du groupe, dans l'ordre du résultat. */
  function equipesDe(r, s) {
    const ids = new Set(s.equipes || []);
    return (r.ateliers || []).filter(v => ids.has(v.id));
  }

  /* ----------------------------------------------------------------------
   *  1. Combien de personnes faut-il, par service ?
   * --------------------------------------------------------------------*/

  /** Les minutes de poste d'une équipe (sa présence moins ses pauses), ou null si son horaire ne se lit pas. */
  function posteDe(def, regime) {
    if (!def) return null;
    try { return P().minutesDuPoste(def, regime); } catch (e) { return null; }
  }
  /**
   * Le besoin d'une équipe, en personnes sur son poste : la charge du jour en homme-minutes ÷ les minutes utiles d'un poste.
   * Calculée : son besoin exact (homme-minutes ÷ poste ÷ rendement, évolution 11 a) ; un robot, une plonge saisis : ce que
   * ses lots occupent ÷ son poste (11 a) ; à la main, saisie : les homme-minutes de ses lots ÷ poste ÷ rendement. Sans
   * charge mesurée (aucun travail, une mise à disposition, une équipe d'appui, le handling) : null.
   */
  function tetesDe(v, def, e, ke, lots, args) {
    if (e) {
      const exact = e.poste > 0 && e.hommeMinutes > 0 ? e.hommeMinutes / e.poste / (e.rendement > 0 ? e.rendement : 1) : null;
      // Un robot dont le calcul atteint ses postes de travail (`plafond`, évolution 21 b) : son besoin s'y arrête.
      return exact !== null && e.plafond > 0 ? Math.min(exact, e.plafond) : exact;
    }
    const poste = posteDe(def, args.regime);
    if (!(poste > 0)) return null;
    if (v.type === 'robot' || v.type === 'lavage') return ke && ke.hommeMinutes > 0 ? ke.hommeMinutes / poste : null;
    if (v.type !== 'manuel') return null;
    const hm = somme(lots, l => l.hommeMinutes), rendement = args.rendement > 0 ? args.rendement : 1;
    return hm > 0 ? hm / poste / rendement : null;
  }
  /** Les équipes qui n'ont pas de besoin calculé depuis une charge : une mise à disposition (permanente), une équipe d'appui saisie, un handling. */
  const TYPES_FIXES = new Set(['dispo', 'appui', 'handling']);
  /**
   * Les équipes : leurs présents (ETP, K8) et leur besoin, rapporté à la présence générale comme les présents.
   * Correction 17 (c) : un **poste fixe** (`fixe`) — une mise à disposition, une équipe d'appui saisie, un handling, sans
   * charge mesurée — n'a pas de besoin ; un handling à chauffeurs (son plan, ou ses créneaux saisis) compte ses chauffeurs,
   * les personnes de ses colonnes Matin et Après-midi : leurs minutes de vacation ÷ la présence générale ; les personnes
   * saisies à l'équipe ne sont alors pas comptées (`horsCompte`).
   */
  function equipesDuJour(r, args, k) {
    const defs = new Map((args.ateliers || []).map(a => [a.id, a])), ke = new Map(k.equipes.map(e => [e.id, e])), lots = new Map();
    for (const l of r.lots || []) if (l.atelier && !l.dispo) { if (!lots.has(l.atelier)) lots.set(l.atelier, []); lots.get(l.atelier).push(l); }
    const generale = P().normaliserRegime(null, args.regime).presence;
    return (r.ateliers || []).map(v => {
      const x = ke.get(v.id) || {}, def = defs.get(v.id);
      const chauffeurs = v.type === 'handling' && generale > 0 ? IND().chauffeursDe(v, def) : null;
      const presents = chauffeurs ? somme(chauffeurs, c => (+c.n || 0) * Math.max(0, c.a - c.de)) / generale : IND().etpDe(v, args.regime);
      const t = tetesDe(v, def, (r.effectifs || {})[v.id], x, lots.get(v.id) || [], args), fixe = t === null && TYPES_FIXES.has(v.type);
      // Une équipe d'un service mesuré dont le besoin ne se mesure pas (correction 18 a) : rangée avec les postes fixes, hors du besoin.
      return { id: v.id, nom: v.nom, service: v.service, jour: fini(x.jour) ? x.jour : 0, presents, mesure: t !== null, fixe, nonMesure: t === null && !fixe,
        chauffeurs: !!chauffeurs, horsCompte: chauffeurs ? +v.personnes || 0 : 0,
        besoin: t === null ? 0 : t * IND().etpDe({ personnes: 1, presence: v.presence }, args.regime) };
    });
  }
  /** Le plus haut d'une série de créneaux sur un intervalle de l'horloge du jour de travail : { valeur, debut }. */
  function maxSur(c, serie, garder) {
    let m = null;
    if (serie) serie.valeurs.forEach((x, i) => { const t = serie.debut + i * IND().PAS; if (garder(t) && (!m || x > m.valeur)) m = { valeur: x, debut: t }; });
    return m;
  }
  /** Le matin (avant 13:00 du jour de travail) ou l'après-midi : les présents et le pic au travail (son heure, en minutes du jour J). */
  function moitie(c, jour, garder) {
    const p = maxSur(c, c.presents, garder), t = maxSur(c, c.auTravail, garder);
    return { presents: p ? p.valeur : null, auTravail: t ? t.valeur : null, a: t && t.valeur > 0 ? t.debut + jour * JOUR : null };
  }
  /**
   * Par service et jour de travail : besoin, présents, écart ; matin, après-midi ; pic et occupation, ceux des indicateurs.
   * Correction 17 (c) : une ligne dont toutes les équipes sont des postes fixes est `fixe` — pas de besoin, pas d'écart ;
   * `fixes` : ses présents en postes fixes, qui ne comptent ni dans le besoin ni dans l'écart ; l'écart ne se signale que
   * s'il **manque** des personnes (un surplus n'est pas une alerte). L'unité : il faut `besoin` personnes (hors postes
   * fixes), `presents` sont présentes, dont `fixes` en postes fixes ; l'écart compare les présents hors postes fixes au besoin.
   */
  function personnes(r, args, k, seuils) {
    const equipes = equipesDuJour(r, args, k), nom = nomDe(args);
    const services = k.services.map(s => {
      const eqs = equipes.filter(e => e.service === s.service && e.jour === s.jour), calculees = eqs.filter(e => e.mesure);
      // Sans équipe mesurée : « fixe » si toutes sont des postes fixes, sinon « non mesuré » ; ni besoin, ni écart.
      const sans = eqs.length > 0 && !calculees.length, fixe = sans && eqs.every(e => e.fixe), nonMesure = sans && !fixe;
      const charge = net(somme(calculees, e => e.besoin));
      const presents = net(somme(eqs, e => e.presents)), fixes = net(somme(eqs.filter(e => !e.mesure), e => e.presents));
      const nonMesures = net(somme(eqs.filter(e => e.nonMesure), e => e.presents));
      const besoin = sans ? null : Math.ceil(charge - EPS) || 0, ecart = sans ? null : net(presents - fixes - besoin);
      const sens = ecart === null ? null : ecart > EPS ? 'sur' : ecart < -EPS ? 'sous' : null;
      return { service: s.service, nom: nom(s.service), jour: s.jour, besoin, charge, presents, fixes, nonMesures, fixe, nonMesure, ecart, sens,
        signale: sens === 'sous' && Math.abs(ecart) >= seuils.ecartPersonnes - EPS,
        chauffeurs: eqs.some(e => e.chauffeurs), horsCompte: somme(eqs, e => e.horsCompte),
        matin: moitie(s.creneaux, s.jour, t => t < MIDI), apresMidi: moitie(s.creneaux, s.jour, t => t >= MIDI),
        pic: s.picAuTravail ? { personnes: s.picAuTravail.personnes, a: s.picAuTravail.debut + s.jour * JOUR } : null,
        occupation: s.occupation,
        equipes: eqs.map(e => ({ id: e.id, nom: e.nom, presents: net(e.presents), besoin: net(e.besoin), mesure: e.mesure, fixe: e.fixe, nonMesure: e.nonMesure })) };
    });
    const total = { besoin: somme(services, s => s.besoin), presents: net(somme(services, s => s.presents)), fixes: net(somme(services, s => s.fixes)),
      nonMesures: net(somme(services, s => s.nonMesures)) };
    return { services, total: { ...total, ecart: net(total.presents - total.fixes - total.besoin) } };
  }

  /* ----------------------------------------------------------------------
   *  2. Où et quand ça coince ?
   * --------------------------------------------------------------------*/

  /** Ce qu'une équipe a attendu de l'amont : de la fin de son lot précédent (ou de son arrivée) à l'instant où le lot suivant est prêt. */
  function attentesAmont(v) {
    if (v.type === 'lavage' || !fini(v.debutPoste)) return [];
    const lots = v.lots.filter(l => !l.dispo && fini(l.debut)).sort((p, q) => p.debut - q.debut), out = [];
    let libre = v.debutPoste;
    for (const l of lots) {
      if (fini(l.pret) && l.pret > libre + EPS) out.push({ de: libre, a: Math.min(l.pret, l.debut) });
      if (!fini(l.fin)) break;
      libre = Math.max(libre, l.fin);
    }
    return out;
  }
  const chevauche = (x, liste) => somme(liste, y => Math.max(0, Math.min(x.a, y.a) - Math.max(x.de, y.de)));

  /**
   * Les arrivages d'une équipe (correction 18 a) : ses lots qui deviennent prêts au même instant — ceux prêts avant son
   * arrivée forment celui de son arrivée ; à une plonge par vol, chaque vol revenu est un arrivage. L'attente d'un arrivage
   * va de son instant au début de son premier lot ; les lots suivants du même arrivage sont « à faire », dans l'ordre de
   * travail : ils n'attendent pas. Les indicateurs (K4) gardent leur file lot par lot ; ici, on les réunit sans rien changer.
   * Rend [{ equipe, de, a, minutes, lots, lot, materiel, amont }] dans l'ordre des instants ; null si la file est sans objet.
   */
  function arrivagesDe(v, x) {
    if (!x || (x.sansObjet && x.sansObjet.enFile)) return null;
    const file = IND().fileDe(v);
    if (!file) return null;
    const amont = attentesAmont(v), groupes = new Map();
    for (const f of file) {
      // À la plonge par vol, chaque vol est son arrivage, même revenu au même instant qu'un autre.
      const cle = v.type === 'lavage' ? groupes.size : Math.round(f.de * 1e6);
      const g = groupes.get(cle);
      if (!g) groupes.set(cle, { equipe: v.id, de: f.de, a: f.a, lots: 1, lot: f.lot });
      else { g.lots++; if (f.a < g.a - EPS) { g.a = f.a; g.lot = f.lot; } }
    }
    return [...groupes.values()].sort((p, q) => p.de - q.de).map(g => {
      const minutes = net(Math.max(0, g.a - g.de));
      return { ...g, minutes, materiel: Math.min(minutes, +g.lot.attenteMateriel || 0), amont: chevauche(g, amont) };
    });
  }
  /**
   * L'occupation d'un service pendant que ses arrivages attendent : au travail ÷ (présents − en pause) des équipes qui
   * tiennent ces arrivages, sur les créneaux où l'un d'eux attend (un robot inoccupé à côté d'une équipe débordée ne la
   * dilue pas).
   */
  function occupationPendant(equipes, attentes) {
    let travail = 0, dispo = 0;
    const PAS = IND().PAS;
    for (const e of equipes) {
      const c = e.creneaux, miennes = attentes.filter(a => a.equipe === e.id);
      if (!miennes.length || !c.auTravail || !c.presents) continue;
      const d = (e.jour || 0) * JOUR, a = (serie, t) => (serie ? serie.valeurs[Math.round((t - serie.debut) / PAS)] || 0 : 0);
      c.auTravail.valeurs.forEach((x, i) => {
        const t = c.auTravail.debut + i * PAS;
        if (!miennes.some(w => w.de < t + d + PAS - EPS && w.a > t + d + EPS)) return;
        travail += x || 0;
        dispo += Math.max(0, a(c.presents, t) - a(c.enPause, t));
      });
    }
    return dispo > EPS ? travail / dispo : null;
  }
  /**
   * La cause de l'attente des arrivages : « matériel » s'ils attendent surtout leur matériel (K9) ; sinon « personnel » si le
   * service est occupé au-delà du seuil pendant qu'ils attendent ; sinon « amont » si ses personnes attendent le service
   * d'avant ; sinon « matériel » s'il en a manqué ; sinon aucune.
   */
  function causeDe(cumul, parts, occupation, seuils) {
    if (!(cumul > EPS)) return null;
    if (parts.materiel > EPS && parts.materiel >= cumul / 2 - EPS) return 'materiel';
    if (occupation !== null && occupation * 100 > seuils.occupation + EPS) return 'personnel';
    if (parts.amont > EPS) return 'amont';
    return parts.materiel > EPS ? 'materiel' : null;
  }
  /**
   * Les lots d'une ligne (ses équipes) par lesquels quelque chose part en retard, un par lot et par ce qu'il porte : une
   * commande prête après sa limite ou pas finie ; au handling, un vol chargé après sa limite ou pas chargé. Rend
   * [{ atelier, lot, debut, fin, quoi: 'commande' | 'vol', id, cle, apres, retard }] dans l'ordre du journal — `apres` : le
   * lot finit lui-même après la limite, ou ne finit pas (sinon, la commande prend son retard en aval) ; `retard` : celui de
   * ce qu'il porte, en minutes (Infinity : pas fini). Le compte de `retardsDe` et le détail de `quand` en sortent tous deux.
   */
  function lotsEnRetard(equipes, r, seuils) {
    const ids = new Set(equipes.map(v => v.id)), par = r.parClasse || {}, out = [];
    const tard = c => c && !c.absente && (c.fin == null || (c.fin > c.echeance + EPS && c.fin - c.echeance >= seuils.retard - EPS));
    const base = l => ({ atelier: l.atelier, lot: l.nom, debut: fini(l.debut) ? l.debut : null, fin: fini(l.fin) ? l.fin : null });
    for (const l of r.lots || []) {
      if (!ids.has(l.atelier) || l.dispo) continue;
      if (l.handling) {
        if (l.fin == null || (l.aHeure === false && (+l.retard || 0) >= seuils.retard - EPS)) {
          out.push({ ...base(l), quoi: 'vol', id: l.vol, cle: 'vol ' + l.vol, apres: true, retard: l.fin == null ? Infinity : +l.retard || 0 });
        }
      } else for (const c of l.classes || []) if (tard(par[c])) {
        out.push({ ...base(l), quoi: 'commande', id: c, cle: c, apres: l.fin == null || l.fin > par[c].echeance + EPS, retard: par[c].fin == null ? Infinity : par[c].fin - par[c].echeance });
      }
    }
    return out;
  }
  /**
   * Ce qui part en retard par les lots d'une ligne (ses équipes) : les commandes prêtes après leur limite ou pas finies
   * qu'ils portent ; au handling, les vols chargés après leur limite ou pas chargés. Rend leur nombre (`n`) ; parmi elles,
   * celles que le lot de la ligne finit lui-même après la limite, ou ne finit pas (`apres` : les autres prennent leur retard
   * en aval) ; et le plus grand de ces retards, en minutes (`retardMax` : Infinity pour une commande pas finie).
   */
  function retardsDe(equipes, r, seuils) {
    const lots = lotsEnRetard(equipes, r, seuils);
    return { n: new Set(lots.map(x => x.cle)).size, apres: new Set(lots.filter(x => x.apres).map(x => x.cle)).size, retardMax: lots.reduce((m, x) => Math.max(m, x.retard), 0) };
  }

  /* ----------------------------------------------------------------------
   *  Les personnes sans travail (correction 18 a)
   * --------------------------------------------------------------------*/

  /** Ce que la journée donne à lire une fois : ses commandes, ses mises à disposition réglées « comme une boutique », ses noms. */
  function contexteDe(r, args) {
    const boutiques = new Map((args.ateliers || []).filter(a => P().ouvertureDe(a)).map(a => [a.service, a]));
    return { classes: new Map((r.classes || []).map(c => [c.id, c])), boutiques, nom: nomDe(args), amonts: new Map() };
  }
  /**
   * Les lots d'une équipe tels qu'elle les a tenus (évolution 18) : d'un lavage passé en relais, ou arrêté à une fin de
   * présence, sa part — son début, sa fin ; tout autre lot, tel quel.
   */
  function lotsTenus(v) {
    return (v.lots || []).filter(l => !l.dispo).map(l => { const p = IND().partDe(l, v); return p === undefined ? l : p ? { ...l, debut: p.debut, fin: p.fin } : null; }).filter(Boolean);
  }
  /** Le premier lot d'une équipe : celui qu'elle commence le premier (une mise à disposition n'en a pas). */
  function premierLot(v) {
    return lotsTenus(v).filter(l => fini(l.debut)).reduce((m, l) => (!m || l.debut < m.debut - EPS ? l : m), null);
  }
  /**
   * Les services qui alimentent une commande dans un service, d'après son chemin : ceux d'avant, en enjambant une case où
   * personne ne la travaille (comme le moteur) ; une mise à disposition « boutique » sur le chemin compte toujours.
   */
  function amontsDe(service, id, r, args, ctx) {
    const cle = service + '|' + id;
    if (ctx.amonts.has(cle)) return ctx.amonts.get(cle);
    const c = ctx.classes.get(id), parcours = c ? PARC().fluxDe(args, c) : null, out = [];
    if (parcours) {
      const arcs = P().arcsDuParcours(parcours), par = new Map(PARC().chronogramme(r, parcours, id).etapes.map(e => [e.service, e]));
      const remonter = (s, vus) => arcs.filter(a => a.to === s && !vus.has(a.from)).forEach(a => {
        vus.add(a.from);
        const e = par.get(a.from);
        if (ctx.boutiques.has(a.from) || (e && !e.absent && !e.commun)) out.push(a.from); else remonter(a.from, vus);
      });
      remonter(service, new Set());
    }
    ctx.amonts.set(cle, out);
    return out;
  }
  /**
   * Ce qu'une équipe attendait avant son premier lot : l'ouverture d'une mise à disposition réglée « comme une boutique »
   * (nommée, avec son heure) ; sinon son amont, le service qui lui livre ce lot le dernier ; sinon son matériel. Rend
   * { quoi: 'ouverture' | 'amont' | 'materiel', service, nom, a } ; null si elle commence dès son arrivée ou sans cause lisible.
   */
  function attenduAvant(v, r, args, ctx) {
    // Un handling attend ses vols, une mise à disposition ou une équipe d'appui n'a pas de lot à elle : sans objet.
    if (TYPES_FIXES.has(v.type)) return null;
    const l = premierLot(v);
    if (!l || !fini(v.debutPoste) || !(l.debut > v.debutPoste + EPS)) return null;
    if (!fini(l.pret) || l.pret <= v.debutPoste + EPS) return (+l.attenteMateriel || 0) > EPS ? { quoi: 'materiel', service: null, nom: null, a: l.debut } : null;
    const amonts = [...new Set((l.classes || []).flatMap(id => amontsDe(v.service, id, r, args, ctx)))];
    const ouverte = amonts.filter(s => ctx.boutiques.has(s)).map(s => ({ s, a: P().prochaineOuverture(ctx.boutiques.get(s), v.debutPoste) }))
      .filter(x => x.a > v.debutPoste + EPS).sort((p, q) => q.a - p.a)[0];
    if (ouverte && ouverte.a >= l.pret - EPS) return { quoi: 'ouverture', service: ouverte.s, nom: ctx.nom(ouverte.s), a: ouverte.a };
    const classes = new Set(l.classes || []);
    const dernier = amonts.map(s => ({ s, fin: Math.max(-Infinity, ...(r.lots || []).filter(x => x.service === s && fini(x.fin) && (x.classes || []).some(id => classes.has(id))).map(x => x.fin)) }))
      .filter(x => fini(x.fin)).sort((p, q) => q.fin - p.fin)[0];
    return { quoi: 'amont', service: dernier ? dernier.s : null, nom: dernier ? ctx.nom(dernier.s) : null, a: l.pret };
  }
  /**
   * Le temps sans travail d'une équipe, lu dans ses créneaux « sans travail » des indicateurs (minutes × personnes), et
   * réparti en trois moments : avant son premier lot, entre deux lots, après son dernier lot. Créneau par créneau, la part
   * d'avant est bornée par ses personnes × le temps du créneau qui précède le premier lot, celle d'après de même : la somme
   * des trois est exactement le total des indicateurs. Sans lot ce jour-là, tout est « avant » (`sansLot`). Null sans objet.
   */
  function sansTravailDe(v, x) {
    const c = x && x.creneaux;
    if (!c || !c.sansTravail || !c.presents) return null;
    const PAS = IND().PAS, d = (x.jour || 0) * JOUR, n = +v.personnes || 0;
    const lots = lotsTenus(v).filter(l => fini(l.debut));
    const t1 = lots.length ? Math.min(...lots.map(l => l.debut)) : null, t2 = lots.length ? Math.max(...lots.map(l => (fini(l.fin) ? l.fin : Infinity))) : null;
    const arrivee = fini(v.debutPoste) ? v.debutPoste : -Infinity;
    let avant = 0, entre = 0, apres = 0;
    c.sansTravail.valeurs.forEach((val, i) => {
      const s = val * PAS;
      if (!(s > 0)) return;
      if (t1 === null) { avant += s; return; }
      const a = c.sansTravail.debut + i * PAS + d, b = a + PAS;
      const av = Math.min(s, n * Math.max(0, Math.min(b, t1) - Math.max(a, arrivee))), ap = Math.min(s - av, n * Math.max(0, b - Math.max(a, t2)));
      avant += av; apres += ap; entre += s - av - ap;
    });
    // Les créneaux des indicateurs sont arrondis : chaque moment l'est au dix-millième de minute, « entre » prend le reste du
    // total ; un reste plus petit que cet arrondi n'est pas un temps entre deux lots, il va au plus grand des deux autres.
    const total = net(avant + entre + apres), fin = y => Math.round(y * 1e4) / 1e4;
    let av = Math.min(total, fin(avant)), ap = Math.min(net(total - av), fin(apres)), en = net(total - av - ap);
    if (en < 1e-4 && (av > 0 || ap > 0)) { if (av >= ap) av = net(av + en); else ap = net(ap + en); en = 0; }
    return { minutes: total, presence: net(somme(c.presents.valeurs, y => y) * PAS), avant: av, entre: en, apres: ap, sansLot: t1 === null };
  }
  /**
   * Les personnes sans travail, par service et jour de travail (les lignes des indicateurs) : les minutes × personnes, leur
   * part de la présence des mêmes équipes, les trois moments, et ce que chaque équipe attendait avant son premier lot
   * (`attendait`, le plus de temps perdu d'abord). Une ligne sans équipe au travail mesurable : `minutes` null.
   */
  function sansTravail(r, args, k, ctx) {
    const ke = new Map(k.equipes.map(e => [e.id, e])), nom = nomDe(args);
    const services = k.services.map(s => {
      const eqs = equipesDe(r, s).map(v => ({ v, t: sansTravailDe(v, ke.get(v.id)) })).filter(x => x.t);
      const base = { service: s.service, nom: nom(s.service), jour: s.jour };
      if (!eqs.length) return { ...base, minutes: null, presence: null, part: null, avant: null, entre: null, apres: null, attendait: [] };
      const m = c => net(somme(eqs, x => x.t[c])), minutes = m('minutes'), presence = m('presence');
      const attendait = eqs.filter(x => x.t.avant > EPS && !x.t.sansLot).map(x => ({ x, quoi: attenduAvant(x.v, r, args, ctx) })).filter(y => y.quoi)
        .map(y => ({ equipe: y.x.v.id, ...y.quoi, minutes: y.x.t.avant })).sort((p, q) => q.minutes - p.minutes);
      return { ...base, minutes, presence, part: presence > EPS ? minutes / presence : null, avant: m('avant'), entre: m('entre'), apres: m('apres'), attendait };
    });
    return { services };
  }

  /* ----------------------------------------------------------------------
   *  2. Où et quand ça coince ? (suite)
   * --------------------------------------------------------------------*/

  /**
   * La cause d'un service qui coince (correction 18 a). Il dépasse son horaire : « ouverture » ou « amont » quand le temps
   * perdu avant le premier lot de l'équipe qui dépasse le plus explique son dépassement (elle aurait fini dans son horaire en
   * commençant à son arrivée) ; « matériel » si ses arrivages attendent surtout leur matériel ; sinon « charge » : la charge du
   * jour ne tient pas dans l'horaire. Il ne dépasse pas, mais un de ses lots fait partir en retard : ce que son équipe
   * attendait avant son premier lot, si ce temps perdu couvre le retard ; le matériel ; sinon « limite » — un de ses lots
   * finit après la limite de la commande — ou « aval » : ses lots finissent à temps, la commande prend son retard après lui.
   * Une plonge par vol qui ne fait que laisser à laver le lendemain plus que la première équipe ne peut en absorber
   * (évolution 18, correction 19 b) : « presences » — ses équipes partent à la fin de leur présence.
   */
  function causeDuGoulot(ligne, fin, eqs, attendus, depasse) {
    const dire = a => (a.quoi === 'materiel' ? { code: 'materiel' } : { code: a.quoi, service: a.service, nom: a.nom, a: a.a });
    if (depasse >= DEPASSEMENT_MIN - EPS) {
      const pire = ((fin && fin.equipes) || []).filter(e => fini(e.depasse)).sort((p, q) => q.depasse - p.depasse)[0];
      const v = pire ? eqs.find(x => x.id === pire.id) : null, a = v ? attendus.get(v.id) : null;
      if (a && a.perdu >= pire.depasse - EPS) return dire(a);
      return ligne.cause === 'materiel' ? { code: 'materiel' } : { code: 'charge' };
    }
    // Une plonge qui ne dépasse pas et ne fait rien partir en retard, mais laisse à laver le lendemain plus que le matin ne
    // peut en absorber (évolution 18, correction 19 b) : ses équipes partent à la fin de leur présence, personne ne reste pour finir.
    if (!(ligne.enRetard > 0) && ligne.lendemain && !ligne.lendemain.absorbe) return { code: 'presences' };
    const a = eqs.map(v => attendus.get(v.id)).filter(Boolean).sort((p, q) => q.perdu - p.perdu)[0];
    if (a && a.perdu >= ligne.retardMax - EPS) return dire(a);
    if (ligne.cause === 'materiel') return { code: 'materiel' };
    return { code: ligne.apresLimite > 0 ? 'limite' : 'aval' };
  }

  /**
   * Par service et jour de travail (les lignes des indicateurs) : ses arrivages du jour, sa file la plus longue (en
   * arrivages qui n'ont pas commencé), l'attente la plus longue d'un arrivage, le cumul ; la cause de cette attente ; ce qui
   * part en retard par ses lots (`enRetard`). Sans objet (un handling, une plonge au débit) : `arrivages` null.
   * « Où ça coince » se juge sur les conséquences, sans seuil réglable (correction 18 a) : un service coince, un jour de
   * travail donné, s'il finit après son horaire d'au moins un quart d'heure (DEPASSEMENT_MIN), ou si un de ses lots fait
   * partir une commande ou un vol en retard. `goulots` : rangés par heures sup du dépassement (minutes × personnes ; un
   * dépassement sous le quart d'heure n'y compte pas), puis par cumul d'attente ; à égalité, ceux dont un lot finit lui-même
   * après la limite d'abord, puis l'ordre des lignes. `goulot` : le premier, ou null — rien ne coince.
   * Une troisième conséquence (évolution 18, correction 19 b) : une plonge par vol coince pour son reste du soir quand la
   * première équipe du lendemain ne peut pas l'absorber pendant sa présence — le jugement de la mesure `absorbable`,
   * qu'il y ait ou non une équipe sous condition (`P.absorptionDuReste`), sans seuil ni réglage. `lendemain` :
   * { vols, minutes, absorbe, equipe, depassement } sur sa ligne dès qu'il reste un vol (`equipe` : { id, nom }, celle qui
   * doit l'absorber, ou null ; `depassement` : les minutes de lavage que le reste pousse au-delà de sa présence) ; sur son
   * goulot, seulement quand il n'est pas absorbé : un reste que le matin lave pendant sa présence est le fonctionnement
   * ordinaire, il ne fait pas coincer. Quand c'est sa seule conséquence, elle est rangée après les services qui dépassent
   * leur horaire ou font partir en retard — les plus grands restes d'abord : le rang des autres goulots ne change pas.
   */
  function coince(r, args, k, seuils, fins, ctx) {
    const ke = new Map(k.equipes.map(e => [e.id, e])), nom = nomDe(args), restes = lendemainParLigne(r, args, k);
    const finDe = new Map(((fins && fins.services) || []).map(f => [f.service + '|' + f.jour, f]));
    const services = k.services.map(s => {
      const membres = new Set(s.equipes || []), eqs = equipesDe(r, s), parEquipe = eqs.map(v => arrivagesDe(v, ke.get(v.id))).filter(Boolean);
      const tous = parEquipe.flat(), attendent = tous.filter(a => a.minutes > EPS), cumul = net(somme(attendent, a => a.minutes));
      const pire = attendent.reduce((m, a) => (!m || a.minutes > m.minutes + EPS ? a : m), null);
      const parts = { materiel: net(somme(attendent, a => a.materiel)), amont: net(somme(attendent, a => a.amont)) };
      const occupationFile = occupationPendant(k.equipes.filter(e => membres.has(e.id) && e.creneaux), attendent);
      const plus = IND().fileMax(attendent), retards = retardsDe(eqs, r, seuils);
      return { service: s.service, nom: nom(s.service), jour: s.jour, arrivages: parEquipe.length ? tous.length : null,
        file: plus.lots ? { arrivages: plus.lots, a: plus.a } : null, cumul, parts, occupationFile,
        cause: causeDe(cumul, parts, occupationFile, seuils), enRetard: retards.n, apresLimite: retards.apres,
        attenteMax: pire ? { minutes: net(pire.minutes), lot: pire.lot.nom, lots: pire.lots, equipe: pire.equipe, de: pire.de, a: pire.a } : null,
        ...(restes.has(s.service + '|' + s.jour) ? { lendemain: restes.get(s.service + '|' + s.jour) } : {}),
        retardMax: retards.retardMax, eqs };
    });
    const depasseDe = s => +((finDe.get(s.service + '|' + s.jour) || {}).depasse) || 0;
    // Les heures sup du dépassement : celles de la ligne, quand son dépassement compte (un quart d'heure au moins).
    const supDe = s => (depasseDe(s) >= DEPASSEMENT_MIN - EPS ? +(((finDe.get(s.service + '|' + s.jour) || {}).heuresSup || {}).total) || 0 : 0);
    const depasse = s => depasseDe(s) >= DEPASSEMENT_MIN - EPS;
    const rangs = services.filter(s => depasse(s) || s.enRetard > 0)
      .sort((p, q) => supDe(q) - supDe(p) || q.cumul - p.cumul || (q.apresLimite > 0) - (p.apresLimite > 0));
    // Une plonge qui laisse au lendemain plus que le matin ne peut en absorber, sans autre conséquence : après les services qui
    // dépassent leur horaire ou font partir en retard — un travail remis au lendemain pèse moins qu'un départ en retard.
    const deborde = s => !!s.lendemain && !s.lendemain.absorbe;
    rangs.push(...services.filter(s => deborde(s) && !depasse(s) && !(s.enRetard > 0)).sort((p, q) => q.lendemain.minutes - p.lendemain.minutes || q.lendemain.vols - p.lendemain.vols));
    const goulots = rangs
      .map(g => {
        // Ce que chaque équipe de la ligne attendait avant son premier lot, et le temps qu'elle y a perdu (sur l'horloge).
        const attendus = new Map(g.eqs.map(v => { const a = attenduAvant(v, r, args, ctx), l = premierLot(v); return [v.id, a ? { ...a, perdu: l.debut - v.debutPoste } : null]; }));
        // Quand il dépasse son horaire (un quart d'heure au moins) : l'équipe qui dépasse, avec sa propre fin et son propre horaire.
        const f = finDe.get(g.service + '|' + g.jour) || {};
        return { service: g.service, nom: g.nom, jour: g.jour, depasse: net(depasseDe(g)), heuresSup: net(supDe(g)), enRetard: g.enRetard, apresLimite: g.apresLimite,
          equipe: depasseDe(g) >= DEPASSEMENT_MIN - EPS && f.equipeQuiDepasse ? { ...f.equipeQuiDepasse } : null,
          cumul: g.cumul, attenteMax: g.attenteMax ? g.attenteMax.minutes : null, ...(deborde(g) ? { lendemain: { ...g.lendemain } } : {}),
          cause: causeDuGoulot(g, finDe.get(g.service + '|' + g.jour), g.eqs, attendus, depasseDe(g)) };
      });
    return { services: services.map(({ retardMax, eqs, ...s }) => s), goulots, goulot: goulots[0] || null };
  }

  /* ----------------------------------------------------------------------
   *  3. À quelle heure chaque service finit-il, avec combien d'heures sup ?
   * --------------------------------------------------------------------*/

  /** Les heures sup d'une équipe, en minutes × personnes : celles que la Synthèse compte (une plonge à tunnels : ses seules personnes restées). */
  const heuresSupDe = v => (v.heuresSup > 0 ? (fini(v.heuresSupPersonnes) ? v.heuresSupPersonnes : (+v.personnes || 0) * v.heuresSup) : 0);
  /** La fin de l'horaire d'une équipe : au handling, celle de ses vacations de chauffeurs ; ailleurs, son début de poste + sa présence.
   *  Évolution 55 (h) : un handling 24 h/24 sans créneaux de chauffeurs n'a pas de fin d'horaire (null) : il ne « dépasse »
   *  pas, aucune « horaire … » ne se dit ; il coince encore s'il fait partir un vol en retard (`coince`, par ses retards). */
  function finHoraireDe(v, def) {
    const chauffeurs = v.type === 'handling' ? IND().chauffeursDe(v, def) : null;
    if (chauffeurs) return Math.max(...chauffeurs.map(x => x.a));
    if (sansFinDHoraire(v, def)) return null;
    return fini(v.debutPoste) && fini(v.presence) ? v.debutPoste + v.presence : null;
  }
  /** Un handling 24 h/24 sans créneaux de chauffeurs (évolution 55 h) : pas de fin d'horaire. */
  const sansFinDHoraire = (v, def) => v.type === 'handling' && !!def && def.handling24h === true && !IND().chauffeursDe(v, def);
  /**
   * Une équipe travaille ce jour-là : elle a des lots à elle. Une équipe dont la commande n'a pas de vol ce jour-là n'a pas
   * d'horaire à tenir : elle ne prête pas le sien à son service. Une équipe d'appui, sans lot à elle, travaille quand elle
   * est là ; une mise à disposition ne compte pas.
   */
  const travailleCeJour = v => v.type !== 'dispo' && (v.type === 'appui' ? (+v.personnes || 0) > 0 : (v.lots || []).some(l => !l.dispo));
  /**
   * Par service et jour de travail (les lignes des indicateurs) : la fin de son dernier lot, la fin de son horaire — celui
   * des équipes qui travaillent ce jour-là (`travailleCeJour`) —, ce qui dépasse — équipe par équipe, le plus grand
   * dépassement (une équipe qui finit tard dans son horaire n'en cache pas une autre qui déborde du sien), et cette équipe
   * (`equipeQuiDepasse` : son nom, sa propre fin, son propre horaire ; null si aucune ne dépasse) ; ses heures sup (équipes,
   * renforts prêtés, chauffeurs). Les équipes de la veille ne prêtent ni leur fin ni leurs heures sup à celles du jour des vols.
   * Une plonge par vol (évolution 18) : la fin d'une équipe est la fin de sa dernière part ; `relais`, seulement s'il y en a,
   * liste ses lavages passés en relais ou arrêtés à une fin de présence — [{ vol, debut, fin (null : arrêté), reste, parts:
   * [{ id, nom, debut, fin, travail }] }], sur la ligne de l'équipe qui a commencé le vol.
   * Une ligne de robot (évolution 21) : la fin d'une équipe est aussi la fin de sa dernière part ; `avances`, seulement
   * s'il y en a, liste les commandes qu'une équipe a avancées pour la suivante — [{ commande, equipe: { id, nom } (celle
   * qui l'a dans sa liste), fin (null : pas finie), parts: [{ id, nom, debut, fin, travail, vols, plateaux, avance }] }].
   */
  function fins(r, args, k) {
    const nom = nomDe(args), defs = new Map((args.ateliers || []).map(a => [a.id, a]));
    const nomEquipe = new Map((r.ateliers || []).map(v => [v.id, v.nom]));
    const relaisDe = eqs => { const ids = new Set(eqs.map(v => v.id)); return (r.lots || []).filter(l => l.retourVol && Array.isArray(l.parts) && l.parts.length && ids.has(l.parts[0].atelier))
      .map(l => ({ vol: l.vol, debut: l.debut, fin: fini(l.fin) ? l.fin : null, reste: +l.reste || 0,
        parts: l.parts.map(p => ({ id: p.atelier, nom: nomEquipe.get(p.atelier) || p.atelier, debut: p.debut, fin: p.fin, travail: p.travail, ...(p.reprise ? { reprise: true } : {}) })) })); };
    const avancesDe = eqs => { const ids = new Set(eqs.map(v => v.id)); return (r.lots || []).filter(l => !l.retourVol && Array.isArray(l.parts) && l.parts.some(p => p.avance) && ids.has(l.atelier))
      .map(l => ({ commande: l.nom, equipe: { id: l.atelier, nom: nomEquipe.get(l.atelier) || l.atelier }, fin: fini(l.fin) ? l.fin : null,
        parts: l.parts.map(p => ({ id: p.atelier, nom: nomEquipe.get(p.atelier) || p.atelier, debut: p.debut, fin: p.fin, travail: p.travail, vols: (p.vols || []).length, plateaux: p.plateaux || 0,
          ...(p.avance ? { avance: true } : {}) })) })); };
    const max = l => (l.length ? Math.max(...l) : null);
    const services = k.services.map(s => {
      const eqs = equipesDe(r, s), travail = eqs.filter(travailleCeJour);
      const parEquipe = travail.map(v => ({ id: v.id, nom: v.nom, fin: fini(v.fin) ? v.fin : null, finHoraire: finHoraireDe(v, defs.get(v.id)) }))
        .map(e => ({ ...e, depasse: e.fin !== null && fini(e.finHoraire) ? net(Math.max(0, e.fin - e.finHoraire)) : null }));
      const hs = { equipes: net(somme(eqs, heuresSupDe)), renforts: net(somme(eqs, v => v.renfortsHeuresSup)), chauffeurs: net(somme(eqs, v => v.heuresSupChauffeurs)) };
      // L'équipe qui dépasse le plus ; à égalité, la première de la liste.
      const pire = parEquipe.reduce((m, e) => (e.depasse > EPS && (!m || e.depasse > m.depasse + EPS) ? e : m), null);
      const relais = relaisDe(eqs), avances = avancesDe(eqs);
      // Évolution 55 (h) : quand l'équipe qui finit la dernière est un handling 24 h/24 sans créneaux, la ligne n'a pas
      // d'horaire (« 23:00, horaire 14:00 » se lirait comme un dépassement) ; l'équipe qui dépasse, s'il y en a une, se dit.
      const derniere = parEquipe.reduce((m, e) => (e.fin !== null && (!m || e.fin > m.fin) ? e : m), null);
      const sansHoraire = !!derniere && sansFinDHoraire(travail.find(v => v.id === derniere.id), defs.get(derniere.id));
      return { service: s.service, nom: nom(s.service), jour: s.jour, fin: max(parEquipe.map(e => e.fin).filter(fini)),
        finHoraire: sansHoraire ? null : max(parEquipe.map(e => e.finHoraire).filter(fini)), depasse: max(parEquipe.map(e => e.depasse).filter(fini)),
        equipeQuiDepasse: pire ? { ...pire } : null, heuresSup: { ...hs, total: net(hs.equipes + hs.renforts + hs.chauffeurs) }, equipes: parEquipe,
        ...(relais.length ? { relais } : {}), ...(avances.length ? { avances } : {}) };
    });
    return { services };
  }

  /* ----------------------------------------------------------------------
   *  4. Qu'est-ce qui part en retard ?
   * --------------------------------------------------------------------*/

  /** Les mots des causes d'un vol, ceux des pages (le tableau des vols, la fiche du handling). */
  const CAUSES_VOL = Object.freeze({ commande: 'commande pas prête', chauffeur: 'faute de chauffeur', vehicule: 'faute de véhicule', fenetre: 'fenêtre trop courte' });
  /** Pourquoi un vol n'est pas chargé : les phrases du tableau des vols, selon l'état que le moteur lui donne. */
  const PAS_CHARGE = Object.freeze({
    chauffeurs: v => 'pas assez de chauffeurs (' + v.chauffeurs + ' pour un ' + (v.categorie === 'long' ? 'long' : 'court') + ' courrier)',
    bloque: v => 'le handling attend ' + ((v.attendu || []).map(x => P().libelleClasse(x.classe)).join(', ') || 'un vol précédent'),
    poste: () => 'poste du handling fini',
    vehicule: v => 'pas de véhicule libre (' + (v.vehicule === 'vl' ? 'VL' : 'gros camion') + ')',
    fenetre: v => 'pas le temps de le charger avant ' + P().hhmm(v.limite)
  });

  /**
   * Pourquoi une commande est prête après sa limite (V7) : l'étape de son chemin qui a le plus attendu, et ce qu'elle
   * attendait ; sans attente, l'étape qui la finit. Le handling n'y compte pas : une commande est prête avant lui.
   */
  function causeCommande(r, args, id) {
    const nom = nomDe(args), dl = P().dureeLisible, c = (r.classes || []).find(x => x.id === id);
    const handling = new Set((r.ateliers || []).filter(v => v.type === 'handling').map(v => v.service));
    const parcours = c ? PARC().fluxDe(args, c) : null;
    const etapes = parcours ? PARC().chronogramme(r, parcours, id).etapes.filter(e => !handling.has(e.service)) : [];
    const g = etapes.filter(e => e.attendu).sort((p, q) => q.attente - p.attente)[0];
    if (g) return { code: 'attente', mot: 'attente de l’amont', phrase: 'Le plus long à attendre : ' + nom(g.service) + ' a attendu ' + dl(g.attente) + ' que ' + nom(g.attendu) + ' finisse.' };
    const l = (r.lots || []).filter(x => !x.handling && !x.dispo && fini(x.fin) && (x.classes || []).includes(id)).sort((p, q) => q.fin - p.fin)[0];
    return { code: 'travail', mot: 'finie trop tard', phrase: l ? nom(l.service) + ' la finit à ' + P().hhmm(l.fin) + ', sans attendre l’amont.' : null };
  }
  /** La cause d'un vol chargé après sa limite : celle du moteur ; au handling classique, la commande, les chauffeurs ou la fenêtre. */
  function causeVol(v, r, args) {
    const code = v.cause || (fini(v.pret) && v.pret + (v.fin - v.debut) > v.depart + EPS ? 'commande' : v.attenteChauffeurs >= 1 ? 'chauffeur' : 'fenetre');
    const derniere = (v.classes || []).map(id => (r.parClasse || {})[id]).filter(c => c && fini(c.fin)).sort((p, q) => q.fin - p.fin)[0];
    return { code, mot: CAUSES_VOL[code], phrase: code === 'commande' && derniere ? causeCommande(r, args, derniere.id).phrase : null };
  }
  /** Les départs : chaque vol, ses commandes, et ce que le handling en a fait. */
  function departs(r) {
    const out = new Map(), charges = new Map((r.vols || []).map(v => [v.id, v]));
    for (const c of r.classes || []) for (const x of c.vols || []) {
      const d = out.get(x.id) || { id: x.id, cie: c.cie, depart: x.depart, classes: [] };
      d.depart = Math.min(d.depart, x.depart); d.classes.push(c.id); out.set(x.id, d);
    }
    for (const v of r.vols || []) if (!out.has(v.id)) out.set(v.id, { id: v.id, cie: v.cie, depart: v.depart, classes: (v.classes || []).slice() });
    return [...out.values()].map(d => ({ ...d, handling: charges.get(d.id) || null }));
  }
  /** Un vol : sans équipe, jamais chargé, jamais prêt (sa commande n'est jamais finie), ou chargé après sa limite ; sinon rien
   *  (évolution 54 c : « jamais », un mot pour une chose). */
  function exceptionVol(d, r, args, seuils) {
    const par = r.parClasse || {}, lib = ids => ids.map(id => P().libelleClasse(id)).join(', '), v = d.handling;
    const base = { id: d.id, cie: d.cie, depart: d.depart, limite: v && fini(v.limite) ? v.limite : d.depart };
    const sans = d.classes.filter(id => par[id] && par[id].absente);
    if (sans.length) return { type: 'sans-equipe', ...base, fin: null, retard: null, cause: { code: 'sans-equipe', mot: 'commandes sans équipe', phrase: 'pas encore d’équipe : ' + lib(sans) } };
    if (v && v.fin == null) {
      const etat = PAS_CHARGE[v.etat] ? v.etat : 'poste';
      return { type: 'vol-pas-charge', ...base, fin: null, retard: null, cause: { code: etat, mot: 'jamais chargé', phrase: PAS_CHARGE[etat](v) } };
    }
    if (v) return !v.aHeure && v.retard >= seuils.retard - EPS ? { type: 'vol-en-retard', ...base, fin: v.fin, retard: net(v.retard), cause: causeVol(v, r, args) } : null;
    const pas = d.classes.filter(id => par[id] && par[id].fin == null);
    return pas.length ? { type: 'vol-pas-pret', ...base, fin: null, retard: null, cause: { code: 'pas-prete', mot: 'jamais prêt', phrase: 'jamais finie : ' + lib(pas) } } : null;
  }
  const RANG = { 'sans-equipe': 0, 'vol-pas-charge': 1, 'vol-pas-pret': 1, 'vol-en-retard': 2, 'commande-en-retard': 3 };
  /** Les seules exceptions : les vols sans équipe, pas chargés ou pas prêts, puis chargés en retard, puis les commandes prêtes en retard. */
  function exceptions(r, args, seuils) {
    const vols = departs(r).map(d => exceptionVol(d, r, args, seuils)).filter(Boolean);
    const commandes = Object.values(r.parClasse || {}).filter(c => !c.absente && fini(c.fin) && c.fin > c.echeance + EPS && c.fin - c.echeance >= seuils.retard - EPS)
      .map(c => ({ type: 'commande-en-retard', id: c.id, cie: c.cie, libelle: P().libelleClasse(c.id), limite: c.echeance, fin: c.fin, retard: net(c.fin - c.echeance),
        cause: causeCommande(r, args, c.id) }));
    return vols.concat(commandes).sort((p, q) => RANG[p.type] - RANG[q.type] || (q.retard || 0) - (p.retard || 0) || p.limite - q.limite || String(p.id).localeCompare(String(q.id)));
  }

  /* ----------------------------------------------------------------------
   *  Les commandes jamais finies (évolution 54 c) : qui les laisse, qui les attend
   * --------------------------------------------------------------------*/

  /** Ce que le calcul dit d'une équipe qui laisse une commande : coupée (son poste finit, son matériel manque), ou jamais préparée. */
  const LAISSE = new Set(['poste', 'materiel', 'inacheve']);
  /** Une équipe d'après, qui attend une commande que son amont ne livre jamais (« … l'équipe attend toujours … »). */
  const attendAmont = a => a.code === 'inacheve' && a.cause === 'amont';
  /**
   * Les commandes jamais finies de la journée, par l'équipe qui les laisse (évolution 54 c). Une commande jamais finie : une
   * commande suivie (elle a une équipe) qui n'est pas finie à la fin de la journée, heures sup comprises — celles que
   * `comptes` compte « pasFinies ». L'équipe qui la laisse : celle dont le calcul dit qu'elle la coupe (son poste finit, son
   * matériel manque) ou ne la prépare jamais, sans attendre personne. Une équipe d'après qui attend la même commande (« ne
   * prépare jamais … : l'équipe attend toujours … », un handling qui attend son vol) n'en fait pas un second point : elle est
   * citée dans le premier. Une commande qu'aucune équipe ne laisse ainsi va à la première équipe qui l'attend. Rien n'est
   * modifié ; sans commande jamais finie, une liste vide.
   * @param {object} r  ce que rend MoteurProduction.simuler
   * @returns {Array<{equipe:string, nom:string, commandes:string[], vols:string[], dit:Array<{code:string, atelier:string,
   *   message:string}>, attendent:Array<{equipe:string, nom:string|null, code:string, message:string}>}>}
   *   un point par équipe qui laisse des commandes, dans l'ordre du calcul : ses commandes jamais finies, les vols qui les
   *   attendent, ce que le calcul en dit (`dit`), et les équipes d'après qui les attendent (`attendent`).
   */
  function jamaisFinies(r) {
    const par = (r && r.parClasse) || {}, jamais = new Set(Object.values(par).filter(c => c && !c.absente && c.fin == null).map(c => c.id));
    if (!jamais.size) return [];
    const an = (r.anomalies || []).filter(a => a && a.atelier), out = [], parEquipe = new Map();
    const lesSiennes = a => (Array.isArray(a.classes) ? a.classes : []).filter(id => jamais.has(id));
    const dit = a => ({ code: a.code, atelier: a.atelier, message: String(a.message || '') });
    const point = a => {
      if (!parEquipe.has(a.atelier)) { const p = { equipe: a.atelier, nom: a.case || a.atelier, commandes: [], vols: [], dit: [], attendent: [] }; parEquipe.set(a.atelier, p); out.push(p); }
      return parEquipe.get(a.atelier);
    };
    const laisser = (a, ids) => { const p = point(a); for (const id of ids) if (!p.commandes.includes(id)) p.commandes.push(id); p.dit.push(dit(a)); };
    const tenue = id => out.find(p => p.commandes.includes(id)) || null;
    const citer = (p, a) => { if (!p.attendent.some(x => x.equipe === a.atelier && x.message === String(a.message || ''))) p.attendent.push({ equipe: a.atelier, nom: a.case || null, ...dit(a) }); };
    // Les équipes qui laissent la commande : elles la coupent, ou ne la préparent jamais sans rien attendre. Une commande
    // reste à la première (l'ordre du calcul) : une autre qui la laisse aussi est citée dans son point, pour ne la compter
    // qu'une fois (« Période », la Synthèse et « Contrôles » disent le même nombre).
    for (const a of an) {
      if (!LAISSE.has(a.code) || attendAmont(a) || !lesSiennes(a).length) continue;
      const ids = lesSiennes(a), autre = ids.map(tenue).find(p => p && p.equipe !== a.atelier);
      const siennes = ids.filter(id => { const p = tenue(id); return !p || p.equipe === a.atelier; });
      if (autre) citer(autre, a);
      if (siennes.length) laisser(a, siennes);
    }
    // Les équipes d'après qui l'attendent : citées dans le point de celle qui la laisse ; ce qu'aucune ne laisse est à elles.
    for (const a of an) {
      if (!attendAmont(a)) continue;
      const ids = lesSiennes(a), cite = ids.map(tenue).find(Boolean), reste = ids.filter(id => !tenue(id));
      if (cite) citer(cite, a);
      if (reste.length) laisser(a, reste);
    }
    // Un handling qui attend toujours un vol dont une commande ne vient jamais : cité dans le point de celle-ci.
    for (const a of an) {
      if (a.code !== 'handling-bloque') continue;
      const v = (r.vols || []).find(x => x.id === a.vol && x.atelier === a.atelier);
      const cite = ((v && v.attendu) || []).map(x => x.classe).filter(id => jamais.has(id)).map(tenue).find(Boolean);
      if (cite) citer(cite, a);
    }
    // Les vols qui attendent ses commandes : ceux du jour, une fois chacun, dans l'ordre des départs.
    const volsDe = new Map((r.classes || []).map(c => [c.id, c.vols || []]));
    for (const p of out) {
      const vols = new Map();
      for (const id of p.commandes) for (const v of volsDe.get(id) || []) if (v && v.id != null && !vols.has(String(v.id))) vols.set(String(v.id), fini(v.depart) ? v.depart : Infinity);
      p.vols = [...vols.entries()].sort((x, y) => x[1] - y[1] || x[0].localeCompare(y[0])).map(x => x[0]);
    }
    return out;
  }

  /* ----------------------------------------------------------------------
   *  Les comptes (évolution 15 c) : chacun dit son périmètre
   * --------------------------------------------------------------------*/

  /** Une commande d'équipement (armement, dotation, roulés couverts) : une catégorie par compagnie, « CIE/@… », sans repas. */
  const equipement = id => /\/@/.test(String(id));
  /**
   * Les comptes de la journée, les mêmes pour la Synthèse et les pages de détail : les vols que le handling charge ; à
   * part, les commandes sans avion (aucun de leurs vols n'est chargé par le handling) ; les commandes de repas et, à part,
   * celles d'équipement ; les commandes que personne ne prépare. Ils réunissent les indicateurs de la journée, sans rien
   * recompter autrement : à l'heure, en retard, pas finies, comme K1 et K2.
   */
  function comptes(r) {
    const toutes = Object.values(r.parClasse || {}), suivies = toutes.filter(c => !c.absente), vols = r.vols || [];
    const groupe = l => ({ suivies: l.length, aHeure: l.filter(c => c.aHeure).length, enRetard: l.filter(c => c.fin != null && !c.aHeure).length,
      pasFinies: l.filter(c => c.fin == null).length });
    const charges = new Set(vols.map(v => v.id)), volsDe = new Map((r.classes || []).map(c => [c.id, (c.vols || []).map(v => v.id)]));
    return {
      vols: { suivis: vols.length, charges: vols.filter(v => v.fin != null).length, aHeure: vols.filter(v => v.aHeure).length },
      sansAvion: charges.size ? suivies.filter(c => !(volsDe.get(c.id) || []).some(id => charges.has(id))).length : 0,
      repas: groupe(suivies.filter(c => !equipement(c.id))), equipement: groupe(suivies.filter(c => equipement(c.id))),
      sansEquipe: toutes.length - suivies.length
    };
  }

  /* ----------------------------------------------------------------------
   *  Les réponses, et 5. ce que change un scénario
   * --------------------------------------------------------------------*/

  /** Le nom d'un service : celui de l'unité, sinon son identifiant. */
  const nomDe = args => id => ((args && args.noms) || {})[id] || id;

  /**
   * Les réponses d'une journée. `r` : ce que rend MoteurProduction.simuler ; `args` : ses arguments ; `o.seuils` : les seuils
   * (sans eux, les défauts) ; `o.k` : les indicateurs de charge déjà calculés (sinon, ils le sont). Rien n'est modifié.
   */
  function reponses(r, args, o = {}) {
    if (!r || r.ok === false) return null;
    const a = args || {}, seuils = seuilsComplets(o.seuils), k = o.k || IND().journee(r, a), ctx = contexteDe(r, a);
    const f = fins(r, a, k), c = coince(r, a, k, seuils, f, ctx);
    return { seuils, personnes: personnes(r, a, k, seuils), coince: c, sansTravail: sansTravail(r, a, k, ctx), fins: f, exceptions: exceptions(r, a, seuils),
      comptes: comptes(r), plonge: plongeDe(r, k, c) };
  }

  /**
   * « Où et quand ça coince », dans le détail (évolution 16 e) : ce que `coince` résume, lu par les mêmes fonctions, sans
   * rien y ajouter — ni règle, ni seuil. Par ligne (service, jour de travail) des indicateurs :
   *  - `arrivages` : les arrivages de ses équipes qui attendent, [{ service, jour, equipe, lot, lots, de, a, minutes }] —
   *    de l'instant où l'arrivage est prêt (`de`) au début de son premier lot (`a`) ;
   *  - `enRetard` : les lots par lesquels une commande ou un vol part en retard, [{ service, jour, atelier, lot, debut, fin,
   *    quoi, id, apres, retard }] (`fin` null : pas fini ; `retard` null : ce qu'il porte n'est pas fini).
   * Mêmes arguments que `reponses` ; rien n'est modifié.
   */
  function quand(r, args, o = {}) {
    if (!r || r.ok === false) return null;
    const a = args || {}, seuils = seuilsComplets(o.seuils), k = o.k || IND().journee(r, a), ke = new Map(k.equipes.map(e => [e.id, e]));
    const arrivages = [], enRetard = [];
    for (const s of k.services) {
      const eqs = equipesDe(r, s);
      for (const v of eqs) for (const x of arrivagesDe(v, ke.get(v.id)) || []) {
        if (x.minutes > EPS) arrivages.push({ service: s.service, jour: s.jour, equipe: x.equipe, lot: x.lot.nom, lots: x.lots, de: x.de, a: x.a, minutes: x.minutes });
      }
      for (const { cle, ...x } of lotsEnRetard(eqs, r, seuils)) enRetard.push({ service: s.service, jour: s.jour, ...x, retard: fini(x.retard) ? net(x.retard) : null });
    }
    return { arrivages, enRetard };
  }

  /**
   * Les vols qu'une plonge par vol laisse à laver le lendemain (évolution 18), lot par lot : ses lots non lavés (un lavage
   * arrêté à une fin de présence, un vol que personne n'a commencé) dont le vol est dans `saleFinal`, chacun avec son temps
   * de lavage, en minutes d'un tunnel normal — la durée restante d'un lavage arrêté ; pour un vol pas commencé, la durée
   * restante que porte `saleFinal` (un reste de la veille que personne n'a repris) s'il n'a qu'un lot, sinon la durée du
   * vol. Deux vols du même nom (celui du jour, celui de la veille) sont deux lots : chacun compte. Rend [{ lot, minutes }].
   */
  function restesDuJour(r) {
    const cle = (vol, cie) => String(vol).replace(/ \(veille\)$/, '') + '|' + cie;
    const sale = new Map(((r && r.saleFinal) || []).filter(x => +x.unites > 0).map(x => [x.vol + '|' + x.cie, x]));
    const lots = ((r && r.lots) || []).filter(l => l.retourVol && l.impossible && sale.has(cle(l.vol, l.cie))), n = new Map();
    for (const l of lots) n.set(cle(l.vol, l.cie), (n.get(cle(l.vol, l.cie)) || 0) + 1);
    return lots.map(l => {
      const x = sale.get(cle(l.vol, l.cie));
      return { lot: l, minutes: l.fait > 0 ? +l.reste || 0 : n.get(cle(l.vol, l.cie)) === 1 && fini(x.reste) ? x.reste : +l.duree || 0 };
    });
  }
  /** L'équipe qui tient un lot en dernier : celle de sa dernière part ; sans parts, la sienne. */
  const tenuPar = l => (Array.isArray(l.parts) && l.parts.length ? l.parts[l.parts.length - 1].atelier : l.atelier);
  /**
   * Ce que chaque plonge par vol laisse à laver le lendemain (évolution 18), par ligne « service|jour » : ses vols non lavés
   * et leur temps de lavage (`restesDuJour`), plus les vols de `saleFinal` qu'aucune équipe n'a reçus (toutes ses équipes
   * fermées), à la durée que leur donne la première équipe par vol. Le reste va à la dernière ligne (le dernier jour de
   * travail) de sa plonge. Une plonge au débit n'y est pas : son sale se compte en unités.
   * Correction 19 (b) : chaque reste dit si la première équipe du lendemain l'absorbe pendant sa présence (`absorbe`),
   * qui elle est (`equipe` : { id, nom }, ou null) et, sinon, de combien de minutes de lavage il déborde (`depassement`) —
   * le jugement du moteur (`P.absorptionDuReste`), celui de la mesure `absorbable`.
   */
  function lendemainParLigne(r, args, k) {
    const out = new Map(), parVol = (args.ateliers || []).filter(x => x.type === 'lavage' && x.parVol);
    if (!parVol.length || !Array.isArray(r.saleFinal)) return out;
    const parService = new Map(), ajouter = (service, minutes) => { const o = parService.get(service) || { vols: 0, minutes: 0 }; parService.set(service, { vols: o.vols + 1, minutes: net(o.minutes + minutes) }); };
    const restes = restesDuJour(r), avecLot = new Set(restes.map(x => String(x.lot.vol).replace(/ \(veille\)$/, '') + '|' + x.lot.cie));
    for (const x of restes) ajouter(x.lot.service, x.minutes);
    for (const x of r.saleFinal) if (+x.unites > 0 && !avecLot.has(x.vol + '|' + x.cie)) ajouter(parVol[0].service, fini(x.reste) ? x.reste : P().dureeLavageVol(parVol[0], x.cie) ?? 0);
    const nomEquipe = new Map((r.ateliers || []).map(v => [v.id, v.nom]));
    for (const [service, o] of parService) {
      const jours = k.services.filter(s => s.service === service).map(s => s.jour);
      if (!jours.length) continue;
      const a = P().absorptionDuReste(r, args, service);
      out.set(service + '|' + Math.max(...jours), { ...o, absorbe: !!(a && a.absorbe), equipe: a && a.equipe != null ? { id: a.equipe, nom: nomEquipe.get(a.equipe) || a.equipe } : null,
        depassement: a && fini(a.depassement) ? net(a.depassement) : null });
    }
    return out;
  }

  /**
   * Ce qu'une équipe de plonge par vol laisse à laver le lendemain (évolution 18) : les vols non lavés qu'elle tient en
   * dernier (`restesDuJour`) et leur temps de lavage ; null si elle n'en laisse aucun. La somme des équipes d'une plonge est
   * le reste de sa ligne.
   */
  function lendemainDeLEquipe(v, r) {
    const siens = restesDuJour(r).filter(x => tenuPar(x.lot) === (v && v.id));
    return siens.length ? { vols: siens.length, minutes: net(somme(siens, x => x.minutes)) } : null;
  }
  /**
   * La plonge, pour son « Bouchon » (correction 18 a) : l'attente la plus longue d'un arrivage — à une plonge par vol, un vol
   * revenu qui attend son tunnel. Au débit, sans arrivage : `attenteMax` null (le moteur garde alors son attente par unité).
   * Évolution 18 : `lendemain`, ce qu'elle laisse à laver le lendemain, toutes ses lignes réunies — seulement s'il y en a ;
   * `absorbe` (correction 19 b) : la première équipe du lendemain l'absorbe pendant sa présence, sur toutes ses lignes.
   */
  function plongeDe(r, k, c) {
    const ke = new Map(k.equipes.map(e => [e.id, e]));
    const l = (r.ateliers || []).filter(v => v.type === 'lavage').map(v => arrivagesDe(v, ke.get(v.id))).filter(Boolean).flat();
    const restes = ((c && c.services) || []).filter(s => s.lendemain).map(s => s.lendemain);
    return { attenteMax: l.length ? net(Math.max(0, ...l.map(a => a.minutes))) : null,
      ...(restes.length ? { lendemain: { vols: somme(restes, x => x.vols), minutes: net(somme(restes, x => x.minutes)), absorbe: restes.every(x => x.absorbe) } } : {}) };
  }

  /** Une différence : la valeur de A, celle de B, et B − A (null si l'une manque). */
  const ecartAB = (a, b) => ({ a: a ?? null, b: b ?? null, d: a != null && b != null ? net(b - a) : null });
  /** Les lignes de deux listes réunies par leur clé, dans l'ordre de A puis celles de B seules. */
  function reunirAB(la, lb, cle) {
    const ma = new Map(la.map(x => [cle(x), x])), mb = new Map(lb.map(x => [cle(x), x]));
    return [...new Set([...ma.keys(), ...mb.keys()])].map(id => [ma.get(id) || null, mb.get(id) || null]);
  }
  /** 5. Ce que change un scénario : B − A sur chacune des quatre réponses ; null s'il manque l'un des deux essais. */
  function comparer(A, B) {
    if (!A || !B) return null;   // un essai qui n'a pas pu se jouer : rien à comparer
    const champ = (x, f) => (x ? f(x) : null), cleEx = x => x.type + '|' + x.id, ligne = s => s.service + '|' + s.jour;
    const services = reunirAB(A.personnes.services, B.personnes.services, ligne).map(([a, b]) => ({ service: (a || b).service, jour: (a || b).jour, nom: (a || b).nom,
      besoin: ecartAB(champ(a, x => x.besoin), champ(b, x => x.besoin)), presents: ecartAB(champ(a, x => x.presents), champ(b, x => x.presents)),
      ecart: ecartAB(champ(a, x => x.ecart), champ(b, x => x.ecart)),
      // Un poste fixe n'a ni besoin ni écart (null) : `fixe` le dit, pour ne pas le lire comme un service absent de l'essai.
      fixe: { a: champ(a, x => !!x.fixe), b: champ(b, x => !!x.fixe) }, nonMesure: { a: champ(a, x => !!x.nonMesure), b: champ(b, x => !!x.nonMesure) } }));
    const t = k => ecartAB(A.personnes.total[k], B.personnes.total[k]), ga = A.coince.goulot, gb = B.coince.goulot;
    const exA = new Set(A.exceptions.map(cleEx)), exB = new Set(B.exceptions.map(cleEx));
    return {
      personnes: { total: { besoin: t('besoin'), presents: t('presents'), ecart: t('ecart') }, services },
      coince: { goulot: { a: ga ? ga.service : null, b: gb ? gb.service : null, jourA: ga ? ga.jour : null, jourB: gb ? gb.jour : null,
        change: (ga ? ligne(ga) : null) !== (gb ? ligne(gb) : null) },
        services: reunirAB(A.coince.services, B.coince.services, ligne).map(([a, b]) => ({ service: (a || b).service, jour: (a || b).jour, nom: (a || b).nom,
          attenteMax: ecartAB(champ(a, x => (x.attenteMax ? x.attenteMax.minutes : 0)), champ(b, x => (x.attenteMax ? x.attenteMax.minutes : 0))),
          cumul: ecartAB(champ(a, x => x.cumul), champ(b, x => x.cumul)) })) },
      fins: { services: reunirAB(A.fins.services, B.fins.services, ligne).map(([a, b]) => ({ service: (a || b).service, jour: (a || b).jour, nom: (a || b).nom,
        fin: ecartAB(champ(a, x => x.fin), champ(b, x => x.fin)), heuresSup: ecartAB(champ(a, x => x.heuresSup.total), champ(b, x => x.heuresSup.total)) })) },
      exceptions: { nombre: ecartAB(A.exceptions.length, B.exceptions.length),
        nouvelles: B.exceptions.filter(x => !exA.has(cleEx(x))), reglees: A.exceptions.filter(x => !exB.has(cleEx(x))) }
    };
  }

  const api = { CLE_STOCKAGE, SEUILS_DEFAUT, SEUILS, DEPASSEMENT_MIN, CAUSES_VOL, seuilsComplets, enveloppe, lireEnveloppe, seuilsDeLaSauvegarde, stockTropLong,
    reponses, quand, comparer, comptes, equipement, motDuJour, motDeLaLigne, lotsTenus, lendemainDeLEquipe, jamaisFinies };
  if (enNode) module.exports = api;
  else root.OrlyReponses = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
