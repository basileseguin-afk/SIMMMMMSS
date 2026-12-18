/* ==========================================================================
 *  LES SHIFTS D'UNE ÉQUIPE ROBOT (version 1, évolution 47 — PROMPT 56)
 *
 *  Un shift est le passage d'une équipe, à son heure : « Matin », « Après-midi »,
 *  « Nuit ». Une équipe Robot peut en avoir plusieurs ; sa ligne prend alors ses
 *  commandes à la suite, d'un shift au suivant (moteur/production.js, la ligne à
 *  shifts). Le mot ne se confond pas avec « Postes de travail », qui compte les
 *  places autour de la ligne.
 *
 *  Chaque shift a son heure d'arrivée (« Arrive à »), son jour (« Le » : la
 *  veille J−1 ou le jour du vol J) et ses personnes (« calculé », ou un nombre
 *  saisi). Il reste la durée de présence de l'équipe, comme une équipe
 *  aujourd'hui. Les shifts se rangent par heure d'arrivée.
 *
 *  LA SAUVEGARDE. Le premier shift reste dans les champs de l'équipe (son
 *  « Arrive à », son jour, ses personnes : ory-ateliers-v1, rien n'y change) ;
 *  les suivants, et le nom du premier, dans une entrée à eux :
 *
 *      { "schema": "ory-shifts", "version": 1, "equipes": { "rb": [
 *          { "nom": "Matin" },
 *          { "id": "rb-s2", "nom": "Après-midi", "debut": "13:00", "jour": 0, "personnes": null } ] } }
 *
 *  - Le premier élément de chaque liste ne porte que le nom du premier shift ;
 *    chacun des suivants porte son identifiant, son nom, son heure, son jour et
 *    ses personnes : un nombre saisi, ou null pour « calculé ».
 *  - L'entrée n'existe que si une équipe a des shifts : une unité qui n'en a
 *    pas, et son fichier de sauvegarde, restent ceux d'avant, à l'octet près.
 *  - Une sauvegarde d'avant n'a pas l'entrée : chaque équipe a un seul shift,
 *    elle-même, champ par champ. Le code d'avant, qui ne connaît pas l'entrée,
 *    lit d'une sauvegarde d'après chaque équipe telle que ses champs la disent :
 *    son premier shift.
 *  - La forme ne nomme rien du robot : une autre équipe (la plonge, plus tard)
 *    pourra la prendre. Pour l'instant, seules les équipes Robot la gardent.
 *
 *  Le calcul reçoit, sur chaque équipe Robot qui a au moins deux shifts, la
 *  liste telle qu'elle est gardée (`a.shifts`, moteur/journee.js) ; une équipe
 *  d'un seul shift n'en reçoit pas : c'est l'équipe d'aujourd'hui.
 *
 *  Tout est pur, et se teste en Node (tests/shifts.test.cjs).
 * ==========================================================================*/
(function (root) {
  'use strict';

  const CLE = 'ory-shifts-v1', SCHEMA = 'ory-shifts', VERSION = 1;
  /** Le nom de l'entrée, tel que la restauration le dit. */
  const NOM = 'shifts des équipes';
  /** Les noms par défaut, selon l'heure d'arrivée seule : le matin, l'après-midi, la nuit ; le jour ne compte pas. */
  const NOMS = Object.freeze(['Matin', 'Après-midi', 'Nuit']);
  /** Au plus six shifts par équipe ; le jour d'un shift suivant : la veille (−1) ou le jour du vol (0). */
  const MAX = 6, JOURS = Object.freeze([-1, 0]);
  /**
   * Le nom d'un shift saisi : 30 caractères au plus (évolution 48 b) ; au-delà, « Ses shifts » défilerait de côté. Une
   * sauvegarde en garde jusqu'à 40, comme avant : un nom plus long d'une sauvegarde d'avant se relit tel quel, sans erreur,
   * et ne se raccourcit que si l'utilisateur le change.
   */
  const NOM_MAX = 30, NOM_GARDE = 40;
  const MINUTES_PAR_JOUR = 1440;

  const refus = m => new Error(NOM + ' : ' + m);
  const objet = x => !!x && typeof x === 'object' && !Array.isArray(x);

  /** « 06:30 » → 390 ; null si l'heure ne se lit pas (de 00:00 à 47:59, comme le moteur). */
  function minutes(h) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(h == null ? '' : h).trim());
    if (!m || +m[1] > 47 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }
  /** L'heure d'arrivée d'un shift dans l'horloge du jour de travail : son heure, et son jour. */
  const arrivee = s => (minutes(s.debut) ?? 0) + (s.jour || 0) * MINUTES_PAR_JOUR;

  /** Un nom de shift gardé : du texte, 1 à 40 caractères. */
  function nomValide(n, ou) {
    const t = String(n == null ? '' : n).trim();
    if (!t) throw refus(ou + ' : un nom de shift, « Matin » par exemple.');
    return t.slice(0, NOM_GARDE);
  }
  /** Un nom de shift que l'utilisateur écrit : 30 caractères au plus, sans espace au bout. */
  const nomSaisi = (n, ou) => nomValide(n, ou).slice(0, NOM_MAX).trim();

  /** Un shift suivant valide, ou une erreur qui dit quoi corriger. */
  function shiftValide(x, ou) {
    if (!objet(x)) throw refus(ou + ' : un shift attendu.');
    for (const k of Object.keys(x)) if (!['id', 'nom', 'debut', 'jour', 'personnes'].includes(k)) throw refus(ou + ' : champ inconnu « ' + k + ' ».');
    const id = typeof x.id === 'string' ? x.id.trim() : '';
    if (!id || id.length > 160) throw refus(ou + ' : un identifiant de shift attendu.');
    const nom = nomValide(x.nom, ou);
    if (minutes(x.debut) === null) throw refus(ou + ' (« ' + nom + ' ») : « Arrive à » au format HH:MM.');
    if (!JOURS.includes(x.jour)) throw refus(ou + ' (« ' + nom + ' ») : « Le » vaut J−1 ou J.');
    if (!(x.personnes === null || (Number.isInteger(x.personnes) && x.personnes >= 0 && x.personnes <= 999)))
      throw refus(ou + ' (« ' + nom + ' ») : des personnes de 0 à 999, ou « calculé ».');
    return { id, nom, debut: String(x.debut).trim(), jour: x.jour, personnes: x.personnes };
  }

  /**
   * Les shifts de chaque équipe, validés : { équipe: [{ nom }, { id, nom, debut, jour, personnes }…] }. Une erreur dit
   * quoi corriger : une liste vide ou trop longue, un champ faux, un identifiant en double.
   */
  function valider(equipes) {
    if (!objet(equipes)) throw refus('les équipes manquent.');
    const ids = new Set(), out = {};
    for (const [eq, liste] of Object.entries(equipes)) {
      if (!eq || eq.length > 160) throw refus('un identifiant d’équipe attendu.');
      if (!Array.isArray(liste) || !liste.length || liste.length > MAX) throw refus('l’équipe « ' + eq + ' » : de 1 à ' + MAX + ' shifts.');
      const premier = liste[0];
      if (!objet(premier) || Object.keys(premier).some(k => k !== 'nom')) throw refus('l’équipe « ' + eq + ' » : son premier shift ne porte que son nom.');
      const suivants = liste.slice(1).map((x, i) => shiftValide(x, 'l’équipe « ' + eq + ' », shift ' + (i + 2)));
      for (const s of suivants) {
        if (ids.has(s.id) || s.id === eq) throw refus('identifiant de shift en double : « ' + s.id + ' ».');
        ids.add(s.id);
      }
      out[eq] = [{ nom: nomValide(premier.nom, 'l’équipe « ' + eq + ' », shift 1') }].concat(suivants);
    }
    for (const eq of Object.keys(out)) if (ids.has(eq)) throw refus('« ' + eq + ' » est à la fois une équipe et un shift.');
    return out;
  }

  /** L'entrée gardée : les shifts validés, dans leur enveloppe. */
  function enveloppe(equipes) {
    return { schema: SCHEMA, version: VERSION, equipes: valider(equipes) };
  }

  /** Les shifts d'une entrée (celle du navigateur, ou celle d'un fichier de sauvegarde) ; une entrée invalide lève une erreur. */
  function lireEnveloppe(x) {
    if (!objet(x) || x.schema !== SCHEMA) throw refus('ce n’est pas un réglage « ' + SCHEMA + ' ».');
    if (x.version !== VERSION) throw refus('version ' + x.version + ' inconnue (' + VERSION + ' attendue).');
    for (const k of Object.keys(x)) if (!['schema', 'version', 'equipes'].includes(k)) throw refus('champ inconnu « ' + k + ' ».');
    return valider(x.equipes);
  }

  /**
   * Les shifts gardés dans ce navigateur : { equipes, erreur, abimee }. Sans entrée : aucun ({}). Une entrée illisible ou
   * invalide : aucun aussi, `erreur` dit pourquoi, `abimee` est vrai.
   */
  function lire(stockage) {
    let brut = null;
    try { brut = stockage ? stockage.getItem(CLE) : null; } catch (e) { brut = null; }
    if (brut === null || brut === undefined) return { equipes: {}, erreur: null, abimee: false };
    try { return { equipes: lireEnveloppe(JSON.parse(brut)), erreur: null, abimee: false }; }
    catch (err) { return { equipes: {}, erreur: err.message, abimee: true }; }
  }

  /** Garde les shifts : sans aucun, l'entrée est retirée ; sinon, elle est écrite. Rend l'entrée écrite, ou null. */
  function ecrire(stockage, equipes) {
    const v = valider(equipes || {});
    if (!Object.keys(v).length) { stockage.removeItem(CLE); return null; }
    const env = { schema: SCHEMA, version: VERSION, equipes: v };
    stockage.setItem(CLE, JSON.stringify(env));
    return env;
  }

  /**
   * Les shifts que l'état des équipes garde (ory-ateliers-v1, `shifts`), relus avec ses équipes : seules celles qui
   * existent et sont des robots les gardent ; un identifiant de shift qui est aussi celui d'une équipe est refusé. Rend
   * {} quand il n'y en a pas.
   */
  function desEquipes(brut, ateliers) {
    if (brut === undefined || brut === null) return {};
    const v = valider(brut), robots = new Set((ateliers || []).filter(a => a && a.type === 'robot').map(a => a.id));
    const equipes = new Set((ateliers || []).map(a => a && a.id));
    const out = {};
    for (const [eq, liste] of Object.entries(v)) {
      if (!robots.has(eq)) continue;
      for (const s of liste.slice(1)) if (equipes.has(s.id)) throw refus('« ' + s.id + ' » est à la fois une équipe et un shift.');
      out[eq] = liste;
    }
    return out;
  }

  /**
   * Le nom par défaut d'un shift qui arrive à `debut` : le matin (04:00–11:59), l'après-midi (12:00–19:59), la nuit. Seule
   * l'heure compte : un shift de la veille à 06:00 est un matin (retouche 56.1 a). `jour` reste dans la signature, sans effet.
   */
  function nomParDefaut(debut, jour, pris) {
    const m = minutes(debut) ?? 0, h = ((m % MINUTES_PAR_JOUR) + MINUTES_PAR_JOUR) % MINUTES_PAR_JOUR;
    const base = h >= 4 * 60 && h < 12 * 60 ? NOMS[0] : h >= 12 * 60 && h < 20 * 60 ? NOMS[1] : NOMS[2];
    const deja = new Set((pris || []).map(n => String(n).toLowerCase()));
    if (!deja.has(base.toLowerCase())) return base;
    for (let k = 2; k < 100; k++) if (!deja.has((base + ' ' + k).toLowerCase())) return base + ' ' + k;
    return base;
  }

  /**
   * Les shifts d'une équipe, dans l'ordre d'arrivée : le premier lu dans ses champs, les suivants dans `etat.shifts`.
   * [{ id, nom, debut, jour, personnes (null : calculé), premier }]. `calcule(a)` dit si les personnes de l'équipe se
   * calculent (la page le sait : son service, son choix) ; sans lui, ses personnes saisies.
   */
  function shiftsDe(etat, a, calcule) {
    if (!a) return [];
    const liste = ((etat && etat.shifts) || {})[a.id] || [];
    const personnes = calcule && calcule(a) ? null : Number.isInteger(a.personnesSaisies) ? a.personnesSaisies : a.personnes;
    const premier = { id: a.id, nom: liste.length ? liste[0].nom : nomParDefaut(a.debut, a.jour), debut: a.debut, jour: a.jour || 0, personnes, premier: true };
    return [premier].concat(liste.slice(1).map(s => ({ ...s, premier: false })));
  }

  /** L'équipe a-t-elle plusieurs shifts (sa ligne à shifts joue) ? */
  const aDesShifts = (etat, id) => (((etat && etat.shifts) || {})[id] || []).length > 1;

  /** Un identifiant de shift neuf : « équipe-s2 », « équipe-s3 »…, qui n'est ni celui d'une équipe ni celui d'un shift. */
  function idNeuf(etat, eq) {
    const pris = new Set((etat.ateliers || []).map(a => a.id));
    for (const l of Object.values(etat.shifts || {})) for (const s of l.slice(1)) pris.add(s.id);
    for (let k = 2; k < 1000; k++) if (!pris.has(eq + '-s' + k)) return eq + '-s' + k;
    throw refus('trop de shifts.');
  }

  /**
   * Les champs du premier shift posés dans l'équipe : son heure, son jour, ses personnes (null : calculé — l'effectif de
   * l'équipe devient « calcule » ; un nombre : « fixe », ce nombre).
   */
  function poserDansLEquipe(a, s) {
    a.debut = s.debut; a.jour = s.jour;
    if (s.personnes === null) { a.effectif = 'calcule'; return; }
    a.effectif = 'fixe'; a.personnes = s.personnes; delete a.personnesSaisies;
  }

  /**
   * Range les shifts d'une équipe par heure d'arrivée (règle de l'évolution 47 a) : celui qui arrive le premier prend les
   * champs de l'équipe, les autres restent dans `etat.shifts`, dans l'ordre. Change `etat` ; rend vrai s'il a fallu
   * échanger le premier.
   */
  function ranger(etat, eq, calcule) {
    const a = (etat.ateliers || []).find(x => x.id === eq);
    if (!a || !etat.shifts || !etat.shifts[eq]) return false;
    const tous = shiftsDe(etat, a, calcule);
    const tries = tous.map((s, i) => ({ s, i })).sort((x, y) => arrivee(x.s) - arrivee(y.s) || x.i - y.i).map(x => x.s);
    const echange = tries[0] !== tous[0];
    if (echange) {
      // Le premier par l'heure prend les champs de l'équipe ; l'ancien premier devient un shift suivant, avec l'identifiant
      // que le nouveau laisse.
      const neuf = tries[0], ancien = tous[0];
      const ancienChamps = { id: neuf.id, nom: ancien.nom, debut: ancien.debut, jour: Math.max(-1, Math.min(0, ancien.jour)), personnes: ancien.personnes };
      poserDansLEquipe(a, neuf);
      const reste = tries.slice(1).map(s => (s === ancien ? ancienChamps : s));
      etat.shifts[eq] = [{ nom: neuf.nom }].concat(reste.map(s => ({ id: s.id, nom: s.nom, debut: s.debut, jour: s.jour, personnes: s.personnes })));
    } else {
      etat.shifts[eq] = [etat.shifts[eq][0]].concat(tries.slice(1).map(s => ({ id: s.id, nom: s.nom, debut: s.debut, jour: s.jour, personnes: s.personnes })));
    }
    return echange;
  }

  /**
   * Ajoute un shift à l'équipe `eq` (« + Ajouter un shift ») : il arrive à la fin de la présence du dernier (`presence`,
   * en minutes ; 8 h sans elle), le jour du vol, ses personnes calculées ; son nom, celui de son heure. Rend le shift ajouté.
   */
  function ajouter(etat, eq, presence, calcule) {
    const a = (etat.ateliers || []).find(x => x.id === eq);
    if (!a || a.type !== 'robot') throw refus('seule une équipe Robot a des shifts.');
    const tous = shiftsDe(etat, a, calcule);
    if (tous.length >= MAX) throw refus('au plus ' + MAX + ' shifts par équipe.');
    const dernier = tous.reduce((m, s) => (arrivee(s) > arrivee(m) ? s : m), tous[0]);
    // Pas plus tard que 23:59 le jour du vol ; avant minuit, la veille.
    const t = Math.min(MINUTES_PAR_JOUR - 1, arrivee(dernier) + (Number.isFinite(presence) && presence > 0 ? presence : 480));
    const jour = t < 0 ? -1 : 0, vers = t < 0 ? t + MINUTES_PAR_JOUR : t;
    const debut = String(Math.floor(vers / 60)).padStart(2, '0') + ':' + String(Math.round(vers % 60)).padStart(2, '0');
    const s = { id: idNeuf(etat, eq), nom: nomParDefaut(debut, jour, tous.map(x => x.nom)), debut, jour, personnes: null };
    etat.shifts = { ...(etat.shifts || {}) };
    etat.shifts[eq] = (etat.shifts[eq] || [{ nom: tous[0].nom }]).concat([s]);
    ranger(etat, eq, calcule);
    return s;
  }

  /**
   * Retire un shift. Le premier ne se retire pas tant qu'il en reste d'autres : le suivant prend alors sa place dans les
   * champs de l'équipe. Une équipe qui revient à un seul shift n'a plus d'entrée : elle est l'équipe d'aujourd'hui.
   */
  function retirer(etat, eq, id, calcule) {
    const a = (etat.ateliers || []).find(x => x.id === eq);
    const liste = ((etat.shifts || {})[eq]) || [];
    if (!a || liste.length < 2) throw refus('une équipe garde au moins un shift.');
    if (id === eq) {
      const suivant = liste[1];
      poserDansLEquipe(a, suivant);
      etat.shifts[eq] = [{ nom: suivant.nom }].concat(liste.slice(2));
    } else {
      if (!liste.slice(1).some(s => s.id === id)) throw refus('shift inconnu.');
      etat.shifts[eq] = liste.filter((s, i) => i === 0 || s.id !== id);
    }
    if (etat.shifts[eq].length < 2) delete etat.shifts[eq];
    if (!Object.keys(etat.shifts).length) delete etat.shifts;
    return true;
  }

  /**
   * Règle un champ d'un shift suivant (`nom`, `debut`, `jour`, `personnes` : null pour « calculé ») ou le nom du premier.
   * Les autres champs du premier sont ceux de l'équipe : la fiche les règle comme avant. Range ensuite par heure d'arrivée.
   * Un nom écrit prend 30 caractères au plus (`NOM_MAX`) ; régler un autre champ laisse le nom tel qu'il est.
   */
  function regler(etat, eq, id, champ, valeur, calcule) {
    const liste = ((etat.shifts || {})[eq]) || null;
    if (id === eq) {
      if (champ !== 'nom') throw refus('les heures et les personnes du premier shift sont celles de l’équipe.');
      const a = (etat.ateliers || []).find(x => x.id === eq);
      const nom = nomSaisi(valeur, 'le nom');
      etat.shifts = { ...(etat.shifts || {}) };
      etat.shifts[eq] = [{ nom }].concat(liste ? liste.slice(1) : []);
      if (!a) throw refus('équipe inconnue.');
      return true;
    }
    if (!liste) throw refus('shift inconnu.');
    const i = liste.findIndex((s, k) => k > 0 && s.id === id);
    if (i < 0) throw refus('shift inconnu.');
    const s = { ...liste[i], [champ]: champ === 'nom' ? nomSaisi(valeur, 'le nom') : valeur };
    shiftValide(s, 'ce shift');
    etat.shifts[eq] = liste.map((x, k) => (k === i ? s : x));
    ranger(etat, eq, calcule);
    return true;
  }

  /** Les shifts pour le calcul : { équipe: liste gardée }, pour les équipes qui en ont au moins deux. */
  function pourLeCalcul(etat) {
    const out = {};
    for (const [eq, l] of Object.entries((etat && etat.shifts) || {})) if (Array.isArray(l) && l.length > 1) out[eq] = JSON.parse(JSON.stringify(l));
    return out;
  }

  const api = { CLE, SCHEMA, VERSION, NOM, NOMS, MAX, JOURS, NOM_MAX, minutes, arrivee, valider, enveloppe, lireEnveloppe, lire, ecrire,
    desEquipes, nomParDefaut, shiftsDe, aDesShifts, idNeuf, ranger, ajouter, retirer, regler, pourLeCalcul };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyShifts = api;
})(typeof window !== 'undefined' ? window : globalThis);
